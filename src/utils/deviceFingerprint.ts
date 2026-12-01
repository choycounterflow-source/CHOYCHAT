const DEVICE_ID_STORAGE_KEY = 'choy_device_fp_v1';
const PENDING_REF_STORAGE_KEY = 'choy_pending_ref_code_v1';

function generateStableDeviceId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(18);
      crypto.getRandomValues(bytes);
      const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      return `dev_${hex}`;
    }
  } catch {
    // fallback below
  }
  const rand = Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `dev_${rand.replace(/[^a-zA-Z0-9]/g, '').slice(0, 32)}`;
}

export function getOrCreateClientDeviceId(): string {
  if (typeof window === 'undefined') return 'dev_server_render_0000';
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{12,64}$/.test(existing)) {
      return existing;
    }
    const created = generateStableDeviceId();
    window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, created);
    return created;
  } catch {
    return generateStableDeviceId();
  }
}

export function sanitizeReferralCodeInput(raw: string): string {
  return String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 24);
}

export function capturePendingReferralCodeFromUrl(): string {
  if (typeof window === 'undefined') return '';
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = sanitizeReferralCodeInput(params.get('ref') || params.get('invite') || '');
    if (fromUrl.length >= 4) {
      window.sessionStorage.setItem(PENDING_REF_STORAGE_KEY, fromUrl);
      return fromUrl;
    }
    const saved = window.sessionStorage.getItem(PENDING_REF_STORAGE_KEY) || '';
    return sanitizeReferralCodeInput(saved);
  } catch {
    return '';
  }
}

export function clearPendingReferralCode(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(PENDING_REF_STORAGE_KEY);
  } catch {
    // ignore
  }
}
