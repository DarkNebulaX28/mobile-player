import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';

export const DEFAULT_BACKEND_URL = (
  process.env.EXPO_PUBLIC_BACKEND_URL || 'https://apijuego.nebulaxstudio.top'
).trim();

const HAPTICS_STORAGE_KEY = '@haptics_enabled';
let hapticsEnabledCache = true;

export const loadHapticsPreference = async (): Promise<boolean> => {
  try {
    const raw = await AsyncStorage.getItem(HAPTICS_STORAGE_KEY);
    hapticsEnabledCache = raw === null ? true : raw === 'true';
  } catch {
    hapticsEnabledCache = true;
  }
  return hapticsEnabledCache;
};

export const setHapticsPreference = async (enabled: boolean): Promise<void> => {
  hapticsEnabledCache = enabled;
  try {
    await AsyncStorage.setItem(HAPTICS_STORAGE_KEY, String(enabled));
  } catch {
    // Ignore storage failure
  }
};

export const triggerHaptic = async (
  kind: 'light' | 'medium' | 'success' | 'error'
): Promise<void> => {
  if (!hapticsEnabledCache) return;
  try {
    if (kind === 'light') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else if (kind === 'medium') {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else if (kind === 'success') {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  } catch {
    // Ignore on web or unsupported devices
  }
};

const isPrivateLanHost = (host: string): boolean => {
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host) ||
    /^192\.168\.\d{1,3}\.\d{1,3}$/.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(host)
  );
};

export const resolveSocketUrl = (rawInput?: string | null): string => {
  const input = (rawInput || '').trim().replace(/\/+$/, '');
  if (!input) return DEFAULT_BACKEND_URL;

  if (/^https?:\/\//i.test(input)) {
    try {
      const parsed = new URL(input);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return `${parsed.protocol}//${parsed.host}`;
      }
    } catch {
      return DEFAULT_BACKEND_URL;
    }
    return DEFAULT_BACKEND_URL;
  }

  // Reject dangerous or non-web schemes (javascript:, file:, ws:, etc.)
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(input)) {
    return DEFAULT_BACKEND_URL;
  }

  const hostOnly = input.split('/')[0];
  if (!hostOnly) return DEFAULT_BACKEND_URL;

  if (hostOnly.includes(':')) {
    const [hostname] = hostOnly.split(':');
    return isPrivateLanHost(hostname) ? `http://${hostOnly}` : `https://${hostOnly}`;
  }

  if (isPrivateLanHost(hostOnly)) {
    return `http://${hostOnly}:3002`;
  }

  return `https://${hostOnly}`;
};

export type QrParseResult =
  { ok: true; pin: string; ip?: string } | { ok: false; reason: 'LOCALHOST' | 'INVALID' };

export const parseScannedQr = (rawData: string): QrParseResult => {
  const trimmed = rawData.trim();
  if (!trimmed) return { ok: false, reason: 'INVALID' };

  // Accept raw 4-character alphanumeric PIN directly
  if (/^[A-Za-z0-9]{4}$/.test(trimmed)) {
    return { ok: true, pin: trimmed.toUpperCase() };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { ok: false, reason: 'INVALID' };
    }

    const pinParam = parsed.searchParams.get('pin')?.trim().toUpperCase();
    if (!pinParam || !/^[A-Z0-9]{4}$/.test(pinParam)) {
      return { ok: false, reason: 'INVALID' };
    }

    const host = parsed.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return { ok: false, reason: 'LOCALHOST' };
    }

    // Only override serverIp automatically for private LAN hosts; web domains use official backend
    return isPrivateLanHost(host)
      ? { ok: true, pin: pinParam, ip: host }
      : { ok: true, pin: pinParam };
  } catch {
    return { ok: false, reason: 'INVALID' };
  }
};
