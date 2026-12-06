export interface BiometricSupportStatus {
  supported: boolean;
  platformAvailable: boolean;
  deviceLabel: string;
  reason?: string;
}

export interface WalletActionResponse {
  ok: boolean;
  error?: string;
  retryAfterSec?: number;
  challenge?: string;
  credentialId?: string;
  unlocked?: boolean;
  user?: { id: string; name: string };
}

export function toBase64Url(input: ArrayBuffer | Uint8Array): string {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function fromBase64Url(base64url: string): Uint8Array<ArrayBuffer> {
  const padded = base64url.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (base64url.length % 4)) % 4);
  const binary = atob(padded);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function detectBiometricDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Device Biometrics';
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua)) return 'Face ID / Touch ID';
  if (/Macintosh|Mac OS X/i.test(ua)) return 'Touch ID (Mac)';
  if (/Android/i.test(ua)) return 'Fingerprint / Face Unlock';
  if (/Windows/i.test(ua)) return 'Windows Hello';
  return 'Fingerprint / Face ID';
}

export async function checkWalletBiometricSupport(): Promise<BiometricSupportStatus> {
  const deviceLabel = detectBiometricDeviceLabel();

  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      supported: false,
      platformAvailable: false,
      deviceLabel,
      reason: 'Biometric authentication is only available in a browser.',
    };
  }

  if (!window.isSecureContext) {
    return {
      supported: false,
      platformAvailable: false,
      deviceLabel,
      reason: 'Biometric unlock requires a secure HTTPS connection.',
    };
  }

  if (typeof window.PublicKeyCredential === 'undefined' || !navigator.credentials) {
    return {
      supported: false,
      platformAvailable: false,
      deviceLabel,
      reason: 'This browser does not support WebAuthn Fingerprint or Face ID.',
    };
  }

  try {
    const platformAvailable =
      typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function'
        ? await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
        : false;

    if (!platformAvailable) {
      return {
        supported: true,
        platformAvailable: false,
        deviceLabel,
        reason: 'No built-in Fingerprint, Face ID, or device biometric sensor was detected.',
      };
    }

    return {
      supported: true,
      platformAvailable: true,
      deviceLabel,
    };
  } catch {
    return {
      supported: true,
      platformAvailable: false,
      deviceLabel,
      reason: 'Unable to verify biometric hardware availability in this window.',
    };
  }
}

function explainWebAuthnError(err: unknown, mode: 'register' | 'unlock'): string {
  const fallback =
    mode === 'register'
      ? 'Could not complete Fingerprint / Face ID setup. Try again or keep using your Wallet PIN.'
      : 'Biometric verification was not completed. Try again or enter your Wallet PIN.';

  if (!(err instanceof Error)) return fallback;
  const msg = err.message || '';
  const name = err.name || '';

  if (
    /publickey-credentials|permissions policy|not allowed in this document|third-party|iframe/i.test(msg) ||
    name === 'SecurityError'
  ) {
    return 'Biometric prompts are restricted inside embedded preview frames. Open the app directly in its own browser tab to use Fingerprint / Face ID, or unlock with your Wallet PIN.';
  }

  if (name === 'NotAllowedError') {
    return mode === 'register'
      ? 'Biometric setup was cancelled or timed out. Confirm the Fingerprint / Face ID prompt when it appears.'
      : 'Biometric unlock was cancelled or timed out. Tap again or enter your Wallet PIN.';
  }

  if (name === 'InvalidStateError') {
    return 'This device is already registered for Biometric Unlock.';
  }

  if (name === 'NotSupportedError') {
    return 'This browser or device does not support platform Fingerprint / Face ID keys.';
  }

  return msg || fallback;
}

export async function enrollWalletBiometricPasskey(params: {
  challenge: string;
  userId: string;
  userName: string;
}): Promise<
  | {
      ok: true;
      credentialId: string;
      clientDataJSON: string;
      publicKeySpki: string;
      algorithm: number;
      deviceLabel: string;
    }
  | { ok: false; error: string }
> {
  try {
    if (typeof window === 'undefined' || !window.PublicKeyCredential || !navigator.credentials) {
      return { ok: false, error: 'Biometric enrollment is not supported on this browser.' };
    }

    const userIdBytes = new TextEncoder().encode(params.userId.slice(0, 64));
    const creationOptions: PublicKeyCredentialCreationOptions = {
      challenge: fromBase64Url(params.challenge),
      rp: {
        name: 'Choy Chat Wallet',
        id: window.location.hostname,
      },
      user: {
        id: userIdBytes,
        name: params.userName || 'Choy Chat Member',
        displayName: params.userName || 'Choy Chat Member',
      },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 }, // ES256 (P-256)
        { type: 'public-key', alg: -257 }, // RS256
      ],
      authenticatorSelection: {
        authenticatorAttachment: 'platform',
        userVerification: 'required',
        residentKey: 'preferred',
      },
      timeout: 60000,
      attestation: 'none',
    };

    const cred = (await navigator.credentials.create({
      publicKey: creationOptions,
    })) as PublicKeyCredential | null;

    if (!cred) {
      return { ok: false, error: 'Biometric setup was cancelled.' };
    }

    const response = cred.response as AuthenticatorAttestationResponse & {
      getPublicKey?: () => ArrayBuffer | null;
      getPublicKeyAlgorithm?: () => number;
    };

    if (typeof response.getPublicKey !== 'function') {
      return {
        ok: false,
        error: 'Your browser version does not expose the WebAuthn public key API needed for Biometric Unlock.',
      };
    }

    const spkiBuffer = response.getPublicKey();
    const algorithm = typeof response.getPublicKeyAlgorithm === 'function' ? response.getPublicKeyAlgorithm() : -7;

    if (!spkiBuffer || (algorithm !== -7 && algorithm !== -257)) {
      return {
        ok: false,
        error: 'Unsupported biometric key algorithm returned by device authenticator.',
      };
    }

    return {
      ok: true,
      credentialId: toBase64Url(cred.rawId),
      clientDataJSON: toBase64Url(response.clientDataJSON),
      publicKeySpki: toBase64Url(spkiBuffer),
      algorithm,
      deviceLabel: detectBiometricDeviceLabel(),
    };
  } catch (err) {
    return {
      ok: false,
      error: explainWebAuthnError(err, 'register'),
    };
  }
}

export async function authenticateWalletBiometricPasskey(params: {
  challenge: string;
  credentialId: string;
}): Promise<
  | {
      ok: true;
      credentialId: string;
      clientDataJSON: string;
      authenticatorData: string;
      signature: string;
    }
  | { ok: false; error: string }
> {
  try {
    if (typeof window === 'undefined' || !window.PublicKeyCredential || !navigator.credentials) {
      return { ok: false, error: 'Biometric unlock is not supported on this browser.' };
    }

    const requestOptions: PublicKeyCredentialRequestOptions = {
      challenge: fromBase64Url(params.challenge),
      rpId: window.location.hostname,
      allowCredentials: [
        {
          id: fromBase64Url(params.credentialId),
          type: 'public-key',
          transports: ['internal'],
        },
      ],
      userVerification: 'required',
      timeout: 60000,
    };

    const assertion = (await navigator.credentials.get({
      publicKey: requestOptions,
    })) as PublicKeyCredential | null;

    if (!assertion) {
      return { ok: false, error: 'Biometric verification was cancelled.' };
    }

    const response = assertion.response as AuthenticatorAssertionResponse;
    return {
      ok: true,
      credentialId: toBase64Url(assertion.rawId),
      clientDataJSON: toBase64Url(response.clientDataJSON),
      authenticatorData: toBase64Url(response.authenticatorData),
      signature: toBase64Url(response.signature),
    };
  } catch (err) {
    return {
      ok: false,
      error: explainWebAuthnError(err, 'unlock'),
    };
  }
}
