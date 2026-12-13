import { Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { File, Paths } from 'expo-file-system';

export const GITHUB_LATEST_RELEASE_API =
  'https://api.github.com/repos/DarkNebulaX28/mobile-player/releases/latest';
export const GITHUB_RELEASES_URL = 'https://github.com/DarkNebulaX28/mobile-player/releases/latest';

const APK_MIME_TYPE = 'application/vnd.android.package-archive';
const SKIPPED_UPDATE_KEY = '@skipped_update_version';
const CHECK_TIMEOUT_MS = 8000;
const MIN_VALID_APK_BYTES = 1_000_000;

export interface AppUpdateInfo {
  currentVersion: string;
  latestVersion: string;
  tagName: string;
  title: string;
  releaseNotes: string;
  releaseUrl: string;
  apkDownloadUrl: string | null;
  apkName: string | null;
  apkSizeBytes: number;
}

export interface ApkDownloadProgress {
  percent: number;
  bytesWritten: number;
  totalBytes: number;
}

interface GitHubReleaseAsset {
  name?: string;
  size?: number;
  browser_download_url?: string;
}

interface GitHubReleasePayload {
  tag_name?: string;
  name?: string;
  body?: string;
  html_url?: string;
  draft?: boolean;
  prerelease?: boolean;
  assets?: GitHubReleaseAsset[];
}

export function getCurrentAppVersion(): string {
  return Constants.expoConfig?.version?.trim() || '1.0.3';
}

function normalizeVersionParts(version: string): number[] {
  return version
    .trim()
    .replace(/^v/i, '')
    .split('-')[0]
    .split('.')
    .map((part) => {
      const parsed = Number.parseInt(part, 10);
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
    });
}

export function compareSemver(a: string, b: string): number {
  const partsA = normalizeVersionParts(a);
  const partsB = normalizeVersionParts(b);
  const maxLen = Math.max(partsA.length, partsB.length, 3);

  for (let i = 0; i < maxLen; i += 1) {
    const valA = partsA[i] ?? 0;
    const valB = partsB[i] ?? 0;
    if (valA > valB) return 1;
    if (valA < valB) return -1;
  }
  return 0;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0.0 MB';
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function cleanReleaseNotes(markdown?: string | null): string {
  if (!markdown) {
    return 'Mejoras generales de rendimiento, estabilidad y experiencia de juego.';
  }

  const cleaned = markdown
    .replace(/\r\n/g, '\n')
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!cleaned) {
    return 'Mejoras generales de rendimiento, estabilidad y experiencia de juego.';
  }

  return cleaned.length > 700 ? `${cleaned.slice(0, 697).trimEnd()}...` : cleaned;
}

export async function skipUpdateVersion(version: string): Promise<void> {
  try {
    await AsyncStorage.setItem(SKIPPED_UPDATE_KEY, version.replace(/^v/i, '').trim());
  } catch {
    // Ignore storage errors
  }
}

export async function clearSkippedUpdateVersion(): Promise<void> {
  try {
    await AsyncStorage.removeItem(SKIPPED_UPDATE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export async function checkForAppUpdate(options?: {
  ignoreSkipped?: boolean;
}): Promise<AppUpdateInfo | null> {
  const currentVersion = getCurrentAppVersion();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);

  try {
    const response = await fetch(GITHUB_LATEST_RELEASE_API, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'NebulaX-EncuentraElNumero-Mobile',
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as GitHubReleasePayload;
    if (payload.draft || payload.prerelease || !payload.tag_name) {
      return null;
    }

    const latestVersion = payload.tag_name.replace(/^v/i, '').trim();
    if (!latestVersion || compareSemver(latestVersion, currentVersion) <= 0) {
      return null;
    }

    if (!options?.ignoreSkipped) {
      try {
        const skipped = await AsyncStorage.getItem(SKIPPED_UPDATE_KEY);
        if (skipped && compareSemver(latestVersion, skipped) <= 0) {
          return null;
        }
      } catch {
        // Ignore storage errors
      }
    }

    const apkAsset = payload.assets?.find((asset) => asset.name?.toLowerCase().endsWith('.apk'));

    return {
      currentVersion,
      latestVersion,
      tagName: payload.tag_name,
      title: payload.name?.trim() || `Versión ${payload.tag_name}`,
      releaseNotes: cleanReleaseNotes(payload.body),
      releaseUrl: payload.html_url || GITHUB_RELEASES_URL,
      apkDownloadUrl: apkAsset?.browser_download_url || null,
      apkName: apkAsset?.name || null,
      apkSizeBytes: apkAsset?.size || 0,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

export function downloadApkUpdate(
  update: AppUpdateInfo,
  onProgress: (progress: ApkDownloadProgress) => void
): { promise: Promise<File>; cancel: () => void } {
  if (!update.apkDownloadUrl) {
    return {
      promise: Promise.reject(
        new Error('Este lanzamiento no incluye un archivo APK descargable directamente.')
      ),
      cancel: () => {},
    };
  }

  const destination = new File(Paths.cache, 'EncuentraElNumero-update.apk');
  try {
    if (destination.exists) {
      destination.delete();
    }
  } catch {
    // Ignore stale file cleanup failure
  }

  const task = File.createDownloadTask(update.apkDownloadUrl, destination, {
    headers: {
      'User-Agent': 'NebulaX-EncuentraElNumero-Mobile',
    },
    onProgress: ({ bytesWritten, totalBytes }) => {
      const effectiveTotal = totalBytes > 0 ? totalBytes : update.apkSizeBytes;
      const percent =
        effectiveTotal > 0
          ? Math.min(100, Math.max(0, Math.round((bytesWritten / effectiveTotal) * 100)))
          : 0;
      onProgress({
        percent,
        bytesWritten,
        totalBytes: effectiveTotal,
      });
    },
  });

  const promise = (async () => {
    const downloadedFile = await task.downloadAsync();
    if (!downloadedFile || !downloadedFile.exists) {
      throw new Error('La descarga se interrumpió antes de completarse.');
    }

    if (downloadedFile.size < MIN_VALID_APK_BYTES) {
      try {
        downloadedFile.delete();
      } catch {
        // Ignore cleanup failure
      }
      throw new Error(
        'El archivo descargado está incompleto o no es un APK válido. Intenta abrir GitHub Releases.'
      );
    }

    return downloadedFile;
  })();

  return {
    promise,
    cancel: () => {
      try {
        task.cancel();
      } catch {
        // Ignore cancel failure if already finished
      }
      try {
        if (destination.exists) {
          destination.delete();
        }
      } catch {
        // Ignore cleanup failure
      }
    },
  };
}

export async function installDownloadedApk(file: File, title?: string): Promise<void> {
  await file.preview({
    mimeType: APK_MIME_TYPE,
    title: title || 'Actualizar Encuentra el Número',
  });
}

export async function openReleaseInBrowser(url?: string): Promise<void> {
  await Linking.openURL(url || GITHUB_RELEASES_URL);
}
