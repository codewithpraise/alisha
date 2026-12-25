export const APP_VERSION = '2.2.0';
export const APP_VERSION_CODE = 12;
export const APP_BUILD_DATE = '2026-12-25';
export const UPDATE_MANIFEST_URL = 'https://alisha-deen.vercel.app/version.json';
export const APK_DOWNLOAD_URL = 'https://alisha-deen.vercel.app/downloads/alisha-android.apk';

export interface RemoteVersionManifest {
  version: string;
  versionCode: number;
  buildDate: string;
  apkUrl: string;
  highlights: string[];
}

export async function checkForAppUpdate(): Promise<{
  available: boolean;
  remote: RemoteVersionManifest | null;
  error?: string;
}> {
  try {
    const res = await fetch(`${UPDATE_MANIFEST_URL}?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) return { available: false, remote: null, error: 'Update server unavailable' };
    const remote = (await res.json()) as RemoteVersionManifest;
    const available = Number(remote.versionCode || 0) > APP_VERSION_CODE;
    return { available, remote };
  } catch {
    return { available: false, remote: null, error: 'Offline — connect to check for updates' };
  }
}
