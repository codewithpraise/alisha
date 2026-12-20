'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Compass, Navigation, Sun, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const KAABA_LAT = 21.422487;
const KAABA_LON = 39.826206;

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/** High-precision great-circle initial bearing to Ka'bah (degrees clockwise from True North) */
export function computeQiblaBearing(lat: number, lon: number): number {
  const phi1 = lat * DEG2RAD;
  const phi2 = KAABA_LAT * DEG2RAD;
  const dLambda = (KAABA_LON - lon) * DEG2RAD;
  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  return ((Math.atan2(y, x) * RAD2DEG) + 360) % 360;
}

/** Haversine great-circle distance to Ka'bah in km */
export function computeDistanceToKaabaKm(lat: number, lon: number): number {
  const R = 6371.0088;
  const dLat = (KAABA_LAT - lat) * DEG2RAD;
  const dLon = (KAABA_LON - lon) * DEG2RAD;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat * DEG2RAD) * Math.cos(KAABA_LAT * DEG2RAD) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Analytical solar azimuth & altitude (NOAA simplified equations, accurate to <0.5°) */
export function computeSolarPosition(
  date: Date,
  lat: number,
  lon: number
): { azimuth: number; altitude: number } {
  const jd = date.getTime() / 86_400_000 + 2440587.5;
  const d = jd - 2451545.0;
  const g = ((357.529 + 0.98560028 * d) % 360 + 360) % 360;
  const q = ((280.459 + 0.98564736 * d) % 360 + 360) % 360;
  const L = q + 1.915 * Math.sin(g * DEG2RAD) + 0.02 * Math.sin(2 * g * DEG2RAD);
  const e = 23.439 - 0.00000036 * d;
  const ra = Math.atan2(Math.cos(e * DEG2RAD) * Math.sin(L * DEG2RAD), Math.cos(L * DEG2RAD)) * RAD2DEG;
  const decl = Math.asin(Math.sin(e * DEG2RAD) * Math.sin(L * DEG2RAD));

  const gmst = (18.697374558 + 24.06570982441908 * d) % 24;
  const lst = ((gmst * 15 + lon) % 360 + 360) % 360;
  const ha = ((lst - ra + 540) % 360) - 180; // hour angle in [-180, 180]
  const haRad = ha * DEG2RAD;
  const latRad = lat * DEG2RAD;

  const sinAlt = Math.sin(latRad) * Math.sin(decl) + Math.cos(latRad) * Math.cos(decl) * Math.cos(haRad);
  const altRad = Math.asin(Math.max(-1, Math.min(1, sinAlt)));

  const y = -Math.sin(haRad) * Math.cos(decl);
  const x = Math.cos(latRad) * Math.sin(decl) - Math.sin(latRad) * Math.cos(decl) * Math.cos(haRad);
  const azimuth = ((Math.atan2(y, x) * RAD2DEG) + 360) % 360;

  return { azimuth, altitude: altRad * RAD2DEG };
}

function cardinalLabel(deg: number): string {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return dirs[Math.round(((deg % 360) + 360) % 360 / 22.5) % 16];
}

function signedAngleDiff(target: number, current: number): number {
  let d = (target - current) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

export function QiblaCompass({
  lat,
  lon,
  now,
  locationLabel,
}: {
  lat: number;
  lon: number;
  now: Date;
  locationLabel: string;
}) {
  const [mounted, setMounted] = useState(false);
  const [heading, setHeading] = useState<number | null>(null);
  const [sensorKind, setSensorKind] = useState<'idle' | 'ios_true' | 'android_abs' | 'relative_warn' | 'unavailable'>('idle');
  const [manualBearing, setManualBearing] = useState<number>(0);
  const [mode, setMode] = useState<'compass' | 'sun'>('compass');
  const [aligned, setAligned] = useState(false);

  const smoothSinRef = useRef<number>(0);
  const smoothCosRef = useRef<number>(1);
  const hasReadingRef = useRef<boolean>(false);
  const lastAlignRef = useRef<boolean>(false);
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setMounted(true);
    return () => {
      cleanupRef.current?.();
    };
  }, []);

  const qiblaDeg = useMemo(() => computeQiblaBearing(lat, lon), [lat, lon]);
  const distKm = useMemo(() => computeDistanceToKaabaKm(lat, lon), [lat, lon]);
  const solar = useMemo(() => computeSolarPosition(now, lat, lon), [now, lat]);

  const sunOffset = signedAngleDiff(qiblaDeg, solar.azimuth);
  const sunAboveHorizon = solar.altitude > 1;

  // Determine active alignment delta when live compass is running
  useEffect(() => {
    if (heading === null) {
      setAligned(false);
      return;
    }
    const diff = Math.abs(signedAngleDiff(qiblaDeg, heading));
    const isNowAligned = diff <= 4;
    setAligned(isNowAligned);
    if (isNowAligned && !lastAlignRef.current) {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try { navigator.vibrate(20); } catch {}
      }
    }
    lastAlignRef.current = isNowAligned;
  }, [heading, qiblaDeg]);

  const startCompass = async () => {
    if (typeof window === 'undefined') return;
    cleanupRef.current?.();
    hasReadingRef.current = false;

    const handleReading = (rawHeading: number, kind: 'ios_true' | 'android_abs' | 'relative_warn') => {
      // Compensate for landscape/screen rotation so Top-of-Phone = Heading
      let screenAngle = 0;
      if (window.screen?.orientation?.angle) {
        screenAngle = window.screen.orientation.angle;
      } else if (typeof (window as unknown as { orientation?: number }).orientation === 'number') {
        screenAngle = (window as unknown as { orientation: number }).orientation;
      }
      const corrected = ((rawHeading + screenAngle) % 360 + 360) % 360;

      // Circular exponential low-pass filter (prevents 359° <-> 1° jump jitter!)
      const alpha = hasReadingRef.current ? 0.18 : 1.0;
      const rad = corrected * DEG2RAD;
      smoothSinRef.current = smoothSinRef.current * (1 - alpha) + Math.sin(rad) * alpha;
      smoothCosRef.current = smoothCosRef.current * (1 - alpha) + Math.cos(rad) * alpha;
      hasReadingRef.current = true;
      const smoothed = ((Math.atan2(smoothSinRef.current, smoothCosRef.current) * RAD2DEG) + 360) % 360;

      setHeading(smoothed);
      setSensorKind(kind);
    };

    const devOrd = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (typeof devOrd.requestPermission === 'function') {
      try {
        const res = await devOrd.requestPermission();
        if (res !== 'granted') {
          setSensorKind('unavailable');
          return;
        }
      } catch {
        setSensorKind('unavailable');
        return;
      }
    }

    let gotAbsolute = false;
    const onAbs = (e: Event) => {
      const ev = e as DeviceOrientationEvent;
      if (typeof ev.alpha !== 'number') return;
      gotAbsolute = true;
      // W3C absolute orientation: alpha increases counter-clockwise from North -> compass heading = (360 - alpha)
      handleReading((360 - ev.alpha) % 360, 'android_abs');
    };

    const onStd = (e: Event) => {
      const ev = e as DeviceOrientationEvent & { webkitCompassHeading?: number; webkitCompassAccuracy?: number };
      if (typeof ev.webkitCompassHeading === 'number' && ev.webkitCompassHeading >= 0) {
        gotAbsolute = true;
        handleReading(ev.webkitCompassHeading, 'ios_true');
        return;
      }
      if (gotAbsolute) return;
      if (ev.absolute && typeof ev.alpha === 'number') {
        gotAbsolute = true;
        handleReading((360 - ev.alpha) % 360, 'android_abs');
      } else if (typeof ev.alpha === 'number') {
        // Warn clearly that relative alpha is NOT guaranteed North on this browser/desktop
        handleReading((360 - ev.alpha) % 360, 'relative_warn');
      }
    };

    const hasAbsEvent = 'ondeviceorientationabsolute' in window;
    if (hasAbsEvent) {
      window.addEventListener('deviceorientationabsolute', onAbs);
    }
    window.addEventListener('deviceorientation', onStd);

    const noSensorTimer = window.setTimeout(() => {
      if (!hasReadingRef.current) {
        setSensorKind('unavailable');
      }
    }, 1800);

    cleanupRef.current = () => {
      window.clearTimeout(noSensorTimer);
      if (hasAbsEvent) window.removeEventListener('deviceorientationabsolute', onAbs);
      window.removeEventListener('deviceorientation', onStd);
    };
  };

  // Dial rotation: when live compass active, rose rotates so North points toward real North;
  // when idle, top of dial = True North (0°) so needle points directly at exact bearing!
  const effectiveHeading = heading !== null ? heading : mode === 'sun' ? 0 : manualBearing;
  const roseRotate = -effectiveHeading;
  const needleRotate = qiblaDeg - effectiveHeading;
  const deltaToQibla = heading !== null ? signedAngleDiff(qiblaDeg, heading) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-2xl text-ivory">Qibla Instrument</h2>
          <p className="font-mono text-[11px] text-muted">
            {mounted ? `${qiblaDeg.toFixed(1)}° ${cardinalLabel(qiblaDeg)} · ${Math.round(distKm).toLocaleString()} km to Ka’bah` : 'Calculating bearing…'}
          </p>
        </div>

        <div className="flex gap-1 rounded-full border border-hairline bg-deep p-0.5 text-[11px]">
          <button
            onClick={() => setMode('compass')}
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition-colors',
              mode === 'compass' ? 'bg-brass text-brass-contrast' : 'text-muted hover:text-ivory'
            )}
          >
            <Compass className="h-3 w-3" /> Dial
          </button>
          <button
            onClick={() => setMode('sun')}
            className={cn(
              'inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition-colors',
              mode === 'sun' ? 'bg-brass text-brass-contrast' : 'text-muted hover:text-ivory'
            )}
          >
            <Sun className="h-3 w-3" /> Sun Check
          </button>
        </div>
      </div>

      {/* Engraved Brass Astrolabe Dial */}
      <div className="relative mx-auto flex h-56 w-56 items-center justify-center sm:h-60 sm:w-60">
        {/* Top fixed phone-alignment sight notch */}
        <div
          aria-hidden="true"
          className={cn(
            'absolute -top-1.5 left-1/2 z-30 h-3 w-1 -translate-x-1/2 rounded-full transition-colors',
            aligned ? 'bg-sacred shadow-[0_0_12px_rgb(var(--sacred-rgb))]' : 'bg-brass'
          )}
        />

        <div
          className={cn(
            'relative h-full w-full rounded-full border-2 bg-deep/85 transition-colors duration-300',
            aligned
              ? 'border-sacred shadow-[0_0_40px_-8px_rgb(var(--sacred-rgb)/0.6)]'
              : 'border-hairline shadow-instrument'
          )}
        >
          {/* Rotating Degree Rose */}
          <svg
            viewBox="0 0 240 240"
            className="absolute inset-0 h-full w-full transition-transform duration-150 ease-out"
            style={{ transform: `rotate(${roseRotate}deg)` }}
          >
            <circle cx="120" cy="120" r="106" fill="none" stroke="rgb(var(--border-rgb))" strokeOpacity="0.45" strokeWidth="1" />
            <circle cx="120" cy="120" r="88" fill="none" stroke="rgb(var(--accent-rgb))" strokeOpacity="0.2" strokeWidth="1" strokeDasharray="3 5" />
            {Array.from({ length: 72 }).map((_, i) => {
              const deg = i * 5;
              const major = deg % 30 === 0;
              const mid = deg % 15 === 0;
              const rOuter = 112;
              const rInner = major ? 98 : mid ? 103 : 107;
              const rad = (deg - 90) * DEG2RAD;
              return (
                <line
                  key={deg}
                  x1={120 + Math.cos(rad) * rInner}
                  y1={120 + Math.sin(rad) * rInner}
                  x2={120 + Math.cos(rad) * rOuter}
                  y2={120 + Math.sin(rad) * rOuter}
                  stroke={deg === 0 ? 'rgb(var(--accent-rgb))' : 'rgb(var(--muted-rgb))'}
                  strokeOpacity={deg === 0 ? 1 : major ? 0.65 : 0.25}
                  strokeWidth={major ? 1.6 : 0.8}
                />
              );
            })}
            {/* Cardinal Labels pinned accurately inside rose */}
            <text x="120" y="34" textAnchor="middle" fill="rgb(var(--accent-rgb))" fontSize="12" fontWeight="700" fontFamily="monospace">N</text>
            <text x="120" y="216" textAnchor="middle" fill="rgb(var(--subtle-rgb))" fontSize="10" fontFamily="monospace">S</text>
            <text x="206" y="124" textAnchor="middle" fill="rgb(var(--subtle-rgb))" fontSize="10" fontFamily="monospace">E</text>
            <text x="34" y="124" textAnchor="middle" fill="rgb(var(--subtle-rgb))" fontSize="10" fontFamily="monospace">W</text>
          </svg>

          {/* Live Sun Azimuth Marker (visible in Sun Check mode or daytime!) */}
          {mounted && sunAboveHorizon && (
            <div
              className="pointer-events-none absolute inset-0 transition-transform duration-300"
              style={{ transform: `rotate(${solar.azimuth - effectiveHeading}deg)` }}
            >
              <div className="mx-auto mt-[14px] flex h-5 w-5 items-center justify-center rounded-full border border-warn/80 bg-warn/25 text-warn">
                <Sun className="h-3 w-3" />
              </div>
            </div>
          )}

          {/* Ka'bah Direction Pointer Needle */}
          <div
            className="pointer-events-none absolute inset-0 flex items-center justify-center transition-transform duration-150 ease-out"
            style={{ transform: `rotate(${needleRotate}deg)` }}
          >
            <div className="relative h-full w-full">
              <div className="absolute left-1/2 top-9 -translate-x-1/2 flex flex-col items-center">
                <Navigation
                  className={cn(
                    'h-7 w-7 transition-colors',
                    aligned ? 'fill-sacred text-sacred' : 'fill-brass text-brass'
                  )}
                />
                {/* Upright Ka'bah micro icon (black square with gold band) */}
                <span
                  className="mt-0.5 block h-3 w-3 rounded-[2px] border border-brass bg-void shadow-sm"
                  style={{ transform: `rotate(${-needleRotate}deg)` }}
                  aria-hidden="true"
                />
              </div>
              <div className={cn('absolute bottom-[50%] left-1/2 h-16 w-[2px] -translate-x-1/2 rounded-full', aligned ? 'bg-sacred' : 'bg-brass/75')} />
            </div>
          </div>

          {/* Center Pivot Readout */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div
              className={cn(
                'flex h-16 w-16 flex-col items-center justify-center rounded-full border bg-surface/95 font-mono',
                aligned ? 'border-sacred text-sacred' : 'border-hairline text-ivory'
              )}
            >
              {aligned ? (
                <>
                  <Check className="h-4 w-4" />
                  <span className="text-[9px] font-bold uppercase tracking-wider">Qibla</span>
                </>
              ) : (
                <>
                  <span className="text-xs font-semibold tabular-nums">
                    {mounted ? `${Math.round(deltaToQibla !== null ? Math.abs(deltaToQibla) : qiblaDeg)}°` : '--'}
                  </span>
                  <span className="text-[8.5px] uppercase text-subtle">
                    {deltaToQibla === null ? cardinalLabel(qiblaDeg) : deltaToQibla > 0 ? 'Right' : 'Left'}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mode Details & Precision Controls */}
      {mode === 'compass' ? (
        <div className="space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-muted">
              {sensorKind === 'ios_true' && 'True North active (iOS magnetometer)'}
              {sensorKind === 'android_abs' && 'Absolute North active (Android sensor)'}
              {sensorKind === 'relative_warn' && 'Relative sensor only — use Sun Check to verify!'}
              {sensorKind === 'unavailable' && 'No live compass sensor — use Sun Check below'}
              {sensorKind === 'idle' && `True bearing from North: ${locationLabel.split(',')[0]}`}
            </span>
            <Button variant={heading !== null ? 'sacred' : 'primary'} size="xs" onClick={startCompass}>
              {heading !== null ? 'Recalibrate' : 'Enable Live Compass'}
            </Button>
          </div>

          {sensorKind === 'relative_warn' && (
            <div className="flex items-start gap-2 rounded-xl border border-warn/45 bg-warn/10 px-3 py-2 text-[11px] text-warn">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                This browser does not expose absolute magnetic North. Move phone in a figure-8, remove magnetic cases, or switch to <strong>Sun Check</strong> for exact verification.
              </span>
            </div>
          )}

          {heading === null && (
            <label className="block text-[11px] text-muted">
              Rotate dial manually to match your wall compass ({manualBearing}° facing)
              <input
                type="range"
                min={0}
                max={359}
                value={manualBearing}
                onChange={(e) => setManualBearing(Number(e.target.value))}
                className="mt-1.5 w-full accent-amber-400"
              />
            </label>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-brass/35 bg-brass/10 p-3.5 text-xs space-y-1.5">
          {mounted && sunAboveHorizon ? (
            <>
              <div className="flex items-center justify-between font-semibold text-brass">
                <span>Sun Azimuth Right Now</span>
                <span className="font-mono">{solar.azimuth.toFixed(1)}° {cardinalLabel(solar.azimuth)}</span>
              </div>
              <p className="leading-relaxed text-ivory/90">
                Face the sun directly, then turn{' '}
                <strong className="text-brass">
                  {Math.round(Math.abs(sunOffset))}° {sunOffset >= 0 ? 'to your RIGHT' : 'to your LEFT'}
                </strong>{' '}
                — that exact line points straight toward the Ka’bah (zero magnetometer interference!).
              </p>
              <p className="font-mono text-[10.5px] text-muted">
                Solar altitude: {solar.altitude.toFixed(1)}° · Qibla bearing: {qiblaDeg.toFixed(1)}°
              </p>
            </>
          ) : (
            <p className="text-muted">
              The sun is currently below the horizon ({mounted ? `${solar.altitude.toFixed(1)}°` : '--'}). Sun Check activates automatically during daylight — use the Dial or check your nearest west/east horizon landmark ({qiblaDeg.toFixed(1)}° {cardinalLabel(qiblaDeg)}).
            </p>
          )}
        </div>
      )}
    </div>
  );
}
