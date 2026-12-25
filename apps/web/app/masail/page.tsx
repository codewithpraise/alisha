'use client';

import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  Bookmark,
  Calculator,
  CheckCircle2,
  Compass,
  Copy,
  Loader2,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { toast } from 'sonner';
import { EditorialHeader } from '@/components/ui/EditorialHeader';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type TabId = 'masail' | 'misconceptions' | 'zakat' | 'guides';

interface MaslahItem {
  id: string;
  cat: string;
  q: string;
  hanafi: string;
  other: string;
  proof: string;
  grade: string;
  tip?: string;
}

interface MisconceptionItem {
  id: string;
  cat: string;
  myth: string;
  ruling: string;
  proof: string;
  grade: string;
}

const BOOKMARK_KEY = 'alisha_masail_saved_v1';

export default function MasailPage() {
  const [tab, setTab] = useState<TabId>('masail');
  const [items, setItems] = useState<MaslahItem[]>([]);
  const [myths, setMyths] = useState<MisconceptionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [cat, setCat] = useState('All');
  const [mythCat, setMythCat] = useState('All');
  const [query, setQuery] = useState('');
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'hanafi' | 'compare'>('compare');

  // Offline Zakat Calculator state (Hanafi default: Silver Nisab 612.36 g)
  const [currency, setCurrency] = useState('PKR');
  const [nisabBase, setNisabBase] = useState<'silver' | 'gold'>('silver');
  const [silverPerGram, setSilverPerGram] = useState('320');
  const [goldPerGram, setGoldPerGram] = useState('25500');
  const [cash, setCash] = useState('');
  const [goldValue, setGoldValue] = useState('');
  const [silverValue, setSilverValue] = useState('');
  const [investments, setInvestments] = useState('');
  const [receivables, setReceivables] = useState('');
  const [debtsDue, setDebtsDue] = useState('');

  useEffect(() => {
    try {
      setSavedIds(JSON.parse(window.localStorage.getItem(BOOKMARK_KEY) || '[]'));
    } catch {
      // ignore
    }
    const sp = new URLSearchParams(window.location.search);
    const qTab = sp.get('tab');
    const qQuery = sp.get('q');
    if (qTab === 'masail' || qTab === 'misconceptions' || qTab === 'zakat' || qTab === 'guides') {
      setTab(qTab);
    }
    if (qQuery) setQuery(qQuery);
    fetch('/data/masail/index.json')
      .then((r) => r.json())
      .then(async (idx: { packs: string[]; misconceptionsPack: string }) => {
        const [packArrays, mythArr] = await Promise.all([
          Promise.all(
            idx.packs.map((p) =>
              fetch(`/data/masail/${p}`)
                .then((r) => (r.ok ? r.json() : []))
                .catch(() => [])
            )
          ),
          fetch(`/data/masail/${idx.misconceptionsPack}`)
            .then((r) => (r.ok ? r.json() : []))
            .catch(() => []),
        ]);
        setItems(packArrays.flat());
        setMyths(mythArr);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const cats = useMemo(
    () => ['All', ...Array.from(new Set(items.map((i) => i.cat)))],
    [items]
  );

  const mythCats = useMemo(
    () => ['All', ...Array.from(new Set(myths.map((i) => i.cat)))],
    [myths]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((it) => {
      if (savedOnly && !savedIds.includes(it.id)) return false;
      if (cat !== 'All' && it.cat !== cat) return false;
      if (!q) return true;
      return (
        it.q.toLowerCase().includes(q) ||
        it.hanafi.toLowerCase().includes(q) ||
        it.other.toLowerCase().includes(q) ||
        it.cat.toLowerCase().includes(q) ||
        it.proof.toLowerCase().includes(q) ||
        (it.tip || '').toLowerCase().includes(q)
      );
    });
  }, [items, cat, query, savedOnly, savedIds]);

  const filteredMyths = useMemo(() => {
    const q = query.trim().toLowerCase();
    return myths.filter((it) => {
      if (mythCat !== 'All' && it.cat !== mythCat) return false;
      if (!q) return true;
      return (
        it.myth.toLowerCase().includes(q) ||
        it.ruling.toLowerCase().includes(q) ||
        it.cat.toLowerCase().includes(q) ||
        it.proof.toLowerCase().includes(q)
      );
    });
  }, [myths, mythCat, query]);

  const toggleSave = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        window.localStorage.setItem(BOOKMARK_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const copyMaslah = async (m: MaslahItem) => {
    try {
      await navigator.clipboard.writeText(
        `${m.q}\n\nHanafi: ${m.hanafi}\n\n4-Madhhab Nuance: ${m.other}\nEvidence: ${m.proof} (${m.grade})`
      );
      toast.success('Copied ruling & citation');
    } catch {
      toast.error('Clipboard unavailable');
    }
  };

  const num = (v: string) => {
    const n = Number(v.replace(/,/g, ''));
    return Number.isFinite(n) && n > 0 ? n : 0;
  };
  const grossAssets = num(cash) + num(goldValue) + num(silverValue) + num(investments) + num(receivables);
  const netAssets = Math.max(0, grossAssets - num(debtsDue));
  const nisabThreshold =
    nisabBase === 'silver' ? 612.36 * num(silverPerGram) : 87.48 * num(goldPerGram);
  const eligible = nisabThreshold > 0 && netAssets >= nisabThreshold;
  const zakatDue = eligible ? netAssets * 0.025 : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-6"
    >
      <EditorialHeader
        title="Masail of Deen"
        arabicWatermark="المسائل"
        rightSlot={
          tab === 'masail' && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setViewMode(viewMode === 'compare' ? 'hanafi' : 'compare')}
                className="rounded-full border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ivory hover:border-brass/60"
              >
                {viewMode === 'compare' ? '4-Madhhab View' : 'Hanafi Summary'}
              </button>
              <button
                type="button"
                onClick={() => setSavedOnly((v) => !v)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium',
                  savedOnly
                    ? 'border-brass bg-brass text-brass-contrast font-semibold'
                    : 'border-hairline bg-surface text-muted hover:text-ivory'
                )}
              >
                <Bookmark className={cn('h-3.5 w-3.5', savedOnly && 'fill-current')} />
                Saved ({savedIds.length})
              </button>
            </div>
          )
        }
      />

      {/* Fatwa Guardrail */}
      <div className="flex items-start gap-3 rounded-2xl border border-warn/40 bg-warn/10 px-4 py-3 text-xs leading-relaxed text-ivory/90">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-warn" />
        <span>
          <strong>Educational Study Guide — Not a Personal Fatwa.</strong>{' '}
          Verified Hanafi &amp; 4-Madhhab summaries with primary citations. Consult a qualified local mufti for personal divorce, inheritance, medical, or complex financial cases.
        </span>
      </div>

      {/* Mode Tabs */}
      <div className="no-scrollbar flex flex-wrap gap-1.5">
        {(
          [
            { id: 'masail', label: `All Masail (${items.length || 61})` },
            { id: 'misconceptions', label: `Misconceptions (${myths.length || 30})` },
            { id: 'zakat', label: 'Zakat Calculator' },
            { id: 'guides', label: 'Sujud as-Sahw & Qasr' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
              tab === t.id
                ? 'border-brass bg-brass text-brass-contrast font-semibold'
                : 'border-hairline bg-surface text-muted hover:text-ivory'
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {(tab === 'masail' || tab === 'misconceptions') && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              id="masail-search"
              name="masail-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                tab === 'masail'
                  ? 'Search Wudu, Isha, Witr, Zakat, Travel, Crypto, Period, Nikah, AI…'
                  : 'Search common myths — midnight Isha, jahez, black cats, nail polish, viral quotes…'
              }
              className="h-11 w-full rounded-2xl border border-hairline bg-surface pl-11 pr-4 text-sm text-ivory placeholder:text-subtle focus:border-brass focus:outline-none"
            />
          </div>
          <div className="no-scrollbar flex flex-wrap gap-1.5">
            {(tab === 'masail' ? cats : mythCats).map((c) => {
              const active = (tab === 'masail' ? cat : mythCat) === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => (tab === 'masail' ? setCat(c) : setMythCat(c))}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                    active
                      ? 'border-brass bg-brass text-brass-contrast font-semibold'
                      : 'border-hairline bg-surface text-muted hover:text-ivory'
                  )}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {loading && (tab === 'masail' || tab === 'misconceptions') && (
        <div className="flex items-center justify-center py-12 text-sm text-muted">
          <Loader2 className="mr-2 h-4 w-4 animate-spin text-brass" /> Loading verified archive…
        </div>
      )}

      {tab === 'masail' && !loading && (
        <div className="space-y-3">
          {filtered.map((m) => {
            const saved = savedIds.includes(m.id);
            return (
              <article key={m.id} className="instrument-card space-y-3 rounded-2xl p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="mb-1.5 flex flex-wrap items-center gap-2 font-mono text-[10.5px] uppercase tracking-wider">
                      <span className="text-brass">{m.cat}</span>
                      <span className="rounded-full border border-sacred/40 bg-sacred/10 px-2 py-0.5 text-sacred">
                        {m.grade}
                      </span>
                    </div>
                    <h2 className="font-serif text-xl leading-snug text-ivory sm:text-2xl">
                      {m.q}
                    </h2>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => copyMaslah(m)}
                      aria-label="Copy ruling"
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-hairline/70 text-muted transition-colors hover:border-brass/60 hover:text-ivory"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSave(m.id)}
                      aria-label="Bookmark maslah"
                      className={cn(
                        'flex h-8 w-8 items-center justify-center rounded-full border border-hairline/70 transition-colors hover:border-brass/60',
                        saved ? 'bg-brass/18 text-brass' : 'text-muted hover:text-ivory'
                      )}
                    >
                      <Bookmark className={cn('h-3.5 w-3.5', saved && 'fill-current')} />
                    </button>
                  </div>
                </div>

                <div className="rounded-xl border border-brass/25 bg-brass/[0.06] p-3.5 text-sm leading-relaxed text-ivory/92">
                  <div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-brass">
                    Hanafi Position (Primary)
                  </div>
                  {m.hanafi}
                </div>

                {viewMode === 'compare' && (
                  <div className="rounded-xl border border-hairline/55 bg-raised/40 p-3.5 text-xs leading-relaxed text-muted">
                    <div className="mb-1 font-mono text-[10px] uppercase tracking-wider text-subtle">
                      Shafi’i · Maliki · Hanbali / Nuance
                    </div>
                    {m.other}
                  </div>
                )}

                {m.tip && (
                  <div className="text-xs leading-relaxed text-sacred">
                    <strong>Practical tip:</strong> {m.tip}
                  </div>
                )}

                <div className="font-mono text-[11px] text-subtle">
                  Evidence: <span className="text-ivory/80">{m.proof}</span>
                </div>
              </article>
            );
          })}
          {filtered.length === 0 && (
            <div className="rounded-2xl border border-hairline/60 bg-surface p-10 text-center text-sm text-muted">
              No matching Masail found. Try clearing your search.
            </div>
          )}
        </div>
      )}

      {tab === 'misconceptions' && !loading && (
        <div className="grid gap-3 md:grid-cols-2">
          {filteredMyths.map((mc) => (
            <article key={mc.id} className="instrument-card flex flex-col gap-3 rounded-2xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider">
                <span className="text-brass">{mc.cat}</span>
                <span className="rounded-full border border-sacred/40 bg-sacred/10 px-2 py-0.5 text-sacred">
                  {mc.grade}
                </span>
              </div>
              <div className="flex items-start gap-2 rounded-xl border border-danger/35 bg-danger/10 p-3 text-xs leading-relaxed text-danger">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span><strong>Myth:</strong> {mc.myth}</span>
              </div>
              <div className="flex items-start gap-2 rounded-xl border border-sacred/35 bg-sacred/10 p-3 text-xs leading-relaxed text-ivory/95">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sacred" />
                <span><strong className="text-sacred">Right Ruling:</strong> {mc.ruling}</span>
              </div>
              <div className="mt-auto font-mono text-[10.5px] text-subtle">
                Source: {mc.proof}
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === 'zakat' && (
        <section className="instrument-card space-y-5 rounded-3xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="inline-flex items-center gap-2 font-serif text-2xl text-ivory">
                <Calculator className="h-5 w-5 text-brass" /> Offline Hanafi Zakat Calculator
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Enter today’s local spot prices per gram. Runs 100% privately on your device.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="Currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="h-9 rounded-full border border-hairline bg-raised px-3 font-mono text-xs text-ivory"
              >
                {['PKR', 'GBP', 'USD', 'EUR', 'CAD', 'SAR', 'AED', 'INR'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <div className="flex rounded-full border border-hairline bg-raised/60 p-0.5 text-xs">
                {(['silver', 'gold'] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setNisabBase(b)}
                    className={cn(
                      'rounded-full px-3 py-1 font-medium capitalize',
                      nisabBase === b ? 'bg-brass text-brass-contrast font-semibold' : 'text-muted'
                    )}
                  >
                    {b === 'silver' ? 'Silver (612.36g)' : 'Gold (87.48g)'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label htmlFor="z-silver-rate" className="text-xs text-muted">
              Silver rate per gram ({currency})
              <input id="z-silver-rate" name="z-silver-rate" type="number" value={silverPerGram} onChange={(e) => setSilverPerGram(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-hairline bg-raised px-3 font-mono text-sm text-ivory" />
            </label>
            <label htmlFor="z-gold-rate" className="text-xs text-muted">
              Gold rate per gram ({currency})
              <input id="z-gold-rate" name="z-gold-rate" type="number" value={goldPerGram} onChange={(e) => setGoldPerGram(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-hairline bg-raised px-3 font-mono text-sm text-ivory" />
            </label>
            <label htmlFor="z-cash" className="text-xs text-muted">
              Cash &amp; Bank Balances
              <input id="z-cash" name="z-cash" type="number" placeholder="0" value={cash} onChange={(e) => setCash(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-hairline bg-raised px-3 font-mono text-sm text-ivory" />
            </label>
            <label htmlFor="z-gold" className="text-xs text-muted">
              Gold Value (incl. worn jewelry in Hanafi)
              <input id="z-gold" name="z-gold" type="number" placeholder="0" value={goldValue} onChange={(e) => setGoldValue(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-hairline bg-raised px-3 font-mono text-sm text-ivory" />
            </label>
            <label htmlFor="z-silver" className="text-xs text-muted">
              Silver Value
              <input id="z-silver" name="z-silver" type="number" placeholder="0" value={silverValue} onChange={(e) => setSilverValue(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-hairline bg-raised px-3 font-mono text-sm text-ivory" />
            </label>
            <label htmlFor="z-inv" className="text-xs text-muted">
              Business Stock, Zakatable Shares &amp; Crypto
              <input id="z-inv" name="z-inv" type="number" placeholder="0" value={investments} onChange={(e) => setInvestments(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-hairline bg-raised px-3 font-mono text-sm text-ivory" />
            </label>
            <label htmlFor="z-rec" className="text-xs text-muted">
              Money Expected Back (Receivables)
              <input id="z-rec" name="z-rec" type="number" placeholder="0" value={receivables} onChange={(e) => setReceivables(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-hairline bg-raised px-3 font-mono text-sm text-ivory" />
            </label>
            <label htmlFor="z-debt" className="text-xs text-muted">
              Immediate / Upcoming Due Debts (Deducted)
              <input id="z-debt" name="z-debt" type="number" placeholder="0" value={debtsDue} onChange={(e) => setDebtsDue(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-hairline bg-raised px-3 font-mono text-sm text-ivory" />
            </label>
          </div>

          <div className="grid gap-3 rounded-2xl border border-brass/35 bg-brass/[0.08] p-5 sm:grid-cols-3">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-muted">Net Zakatable Wealth</div>
              <div className="mt-1 font-mono text-2xl font-semibold text-ivory">
                {currency} {Math.round(netAssets).toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-muted">Nisab Threshold ({nisabBase})</div>
              <div className="mt-1 font-mono text-2xl font-semibold text-ivory">
                {currency} {Math.round(nisabThreshold).toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-brass">Zakat Payable (2.5%)</div>
              <div className={cn('mt-1 font-mono text-2xl font-semibold', eligible ? 'text-sacred' : 'text-muted')}>
                {eligible ? `${currency} ${Math.round(zakatDue).toLocaleString()}` : 'Below Nisab (0)'}
              </div>
            </div>
          </div>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => {
              setCash(''); setGoldValue(''); setSilverValue(''); setInvestments(''); setReceivables(''); setDebtsDue('');
            }}
          >
            Reset Figures
          </Button>
        </section>
      )}

      {tab === 'guides' && (
        <div className="grid gap-4 md:grid-cols-2">
          <section className="instrument-card space-y-3 rounded-3xl p-5 sm:p-6">
            <h2 className="font-serif text-2xl text-ivory">Sujud as-Sahw (Hanafi Step-by-Step)</h2>
            <p className="text-xs text-muted">
              For omitting/delaying a Wajib act (e.g., forgetting middle sitting or Surah after Fatihah).
            </p>
            <ol className="space-y-2 text-sm text-ivory/90">
              <li className="rounded-xl border border-hairline/55 bg-raised/40 px-3.5 py-2.5"><strong>1.</strong> In final sitting, read <strong>At-Tahiyyat (Tashahhud)</strong> only.</li>
              <li className="rounded-xl border border-hairline/55 bg-raised/40 px-3.5 py-2.5"><strong>2.</strong> Turn right and give <strong>ONE salam</strong> only.</li>
              <li className="rounded-xl border border-hairline/55 bg-raised/40 px-3.5 py-2.5"><strong>3.</strong> Say Allahu Akbar and perform <strong>2 full prostrations</strong>.</li>
              <li className="rounded-xl border border-hairline/55 bg-raised/40 px-3.5 py-2.5"><strong>4.</strong> Sit up and read <strong>Tashahhud + Durood Ibrahim + Du’a</strong>.</li>
              <li className="rounded-xl border border-brass/40 bg-brass/10 px-3.5 py-2.5"><strong>5.</strong> Close prayer with <strong>both salams</strong> (right &amp; left).</li>
            </ol>
          </section>

          <section className="instrument-card space-y-3 rounded-3xl p-5 sm:p-6">
            <h2 className="inline-flex items-center gap-2 font-serif text-2xl text-ivory">
              <Compass className="h-5 w-5 text-brass" /> Qasr (Traveler) Quick Decision
            </h2>
            <div className="space-y-2 text-sm text-ivory/90">
              <div className="rounded-xl border border-hairline/55 bg-raised/40 px-3.5 py-2.5">
                <strong>Distance:</strong> Traveling <strong>~48 mi (~77–80 km)</strong> beyond city borders?
              </div>
              <div className="rounded-xl border border-hairline/55 bg-raised/40 px-3.5 py-2.5">
                <strong>Stay Length:</strong> Hanafi &lt; <strong>15 days</strong> · Shafi’i/Maliki/Hanbali &lt; <strong>4 full days</strong>.
              </div>
              <div className="rounded-xl border border-sacred/40 bg-sacred/10 px-3.5 py-2.5">
                <strong>What changes:</strong> Dhuhr, Asr &amp; Isha become <strong>2 rak’ahs</strong> each (alone or leading travelers). Behind a resident Imam → pray full <strong>4</strong>.
              </div>
              <div className="rounded-xl border border-brass/40 bg-brass/10 px-3.5 py-2.5">
                <strong>Unchanged:</strong> Fajr stays <strong>2</strong>, Maghrib stays <strong>3</strong>, Witr stays <strong>3</strong>.
              </div>
            </div>
          </section>
        </div>
      )}
    </motion.div>
  );
}
