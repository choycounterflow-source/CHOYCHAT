import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Delete,
  Fingerprint,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import {
  authenticateWalletBiometricPasskey,
  checkWalletBiometricSupport,
  type WalletActionResponse,
} from '../utils/walletBiometrics';

interface WalletPinLockGateProps {
  walletLabel: 'Wallet' | 'Choy Wallet' | 'Choy Coins';
  userName: string;
  hasWalletPin: boolean;
  hasWalletBiometric?: boolean;
  walletBiometricEnabled?: boolean;
  walletBiometricCredentialId?: string;
  walletBiometricDeviceLabel?: string;
  onSubmitAction: (payload: Record<string, unknown>) => Promise<WalletActionResponse>;
  onUnlocked: () => void;
  onBack: () => void;
}

const PIN_MAX_LENGTH = 6;
const PIN_MIN_LENGTH = 4;

export const WalletPinLockGate: React.FC<WalletPinLockGateProps> = ({
  walletLabel,
  userName,
  hasWalletPin,
  hasWalletBiometric = false,
  walletBiometricEnabled = false,
  walletBiometricCredentialId,
  walletBiometricDeviceLabel,
  onSubmitAction,
  onUnlocked,
  onBack,
}) => {
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [setupStage, setSetupStage] = useState<'create' | 'confirm'>('create');
  const [submitting, setSubmitting] = useState(false);
  const [biometricBusy, setBiometricBusy] = useState(false);
  const [biometricBrowserSupported, setBiometricBrowserSupported] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [cooldownSec, setCooldownSec] = useState(0);

  const canUseBiometric = Boolean(
    hasWalletPin &&
      hasWalletBiometric &&
      walletBiometricEnabled &&
      walletBiometricCredentialId &&
      biometricBrowserSupported
  );

  useEffect(() => {
    let cancelled = false;
    if (!hasWalletBiometric || !walletBiometricEnabled) return;
    void checkWalletBiometricSupport().then((info) => {
      if (!cancelled) {
        setBiometricBrowserSupported(info.supported);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [hasWalletBiometric, walletBiometricEnabled]);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSec((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSec]);

  const activeValue = !hasWalletPin && setupStage === 'confirm' ? confirmPin : pin;

  const setActiveValue = useCallback(
    (updater: (prev: string) => string) => {
      if (!hasWalletPin && setupStage === 'confirm') {
        setConfirmPin(updater);
      } else {
        setPin(updater);
      }
    },
    [hasWalletPin, setupStage]
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (submitting || cooldownSec > 0) return;
      setErrorMsg('');
      setActiveValue((prev) => (prev.length >= PIN_MAX_LENGTH ? prev : `${prev}${digit}`));
    },
    [submitting, cooldownSec, setActiveValue]
  );

  const handleBackspace = useCallback(() => {
    if (submitting) return;
    setErrorMsg('');
    setActiveValue((prev) => prev.slice(0, -1));
  }, [submitting, setActiveValue]);

  const handleClear = useCallback(() => {
    if (submitting) return;
    setErrorMsg('');
    setActiveValue(() => '');
  }, [submitting, setActiveValue]);

  const handleConfirmSubmit = useCallback(async () => {
    if (submitting || cooldownSec > 0) return;
    setErrorMsg('');

    if (!hasWalletPin) {
      if (setupStage === 'create') {
        if (pin.length < PIN_MIN_LENGTH) {
          setErrorMsg('Enter a 4 to 6 digit Wallet PIN.');
          return;
        }
        setConfirmPin('');
        setSetupStage('confirm');
        return;
      }

      if (confirmPin !== pin) {
        setErrorMsg('PINs do not match. Try confirming again.');
        setConfirmPin('');
        return;
      }

      setSubmitting(true);
      try {
        const res = await onSubmitAction({
          action: 'set_wallet_pin',
          walletPin: pin,
        });
        if (res.ok) {
          setPin('');
          setConfirmPin('');
          onUnlocked();
        } else {
          setErrorMsg(res.error || 'Could not save Wallet PIN.');
          if (res.retryAfterSec && res.retryAfterSec > 0) {
            setCooldownSec(res.retryAfterSec);
          }
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (pin.length < PIN_MIN_LENGTH) {
      setErrorMsg('Enter your 4 to 6 digit Wallet PIN.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await onSubmitAction({
        action: 'verify_wallet_pin',
        walletPin: pin,
      });
      if (res.ok) {
        setPin('');
        onUnlocked();
      } else {
        setPin('');
        setErrorMsg(res.error || 'Incorrect Wallet PIN.');
        if (res.retryAfterSec && res.retryAfterSec > 0) {
          setCooldownSec(res.retryAfterSec);
        }
      }
    } finally {
      setSubmitting(false);
    }
  }, [submitting, cooldownSec, hasWalletPin, setupStage, pin, confirmPin, onSubmitAction, onUnlocked]);

  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
      if (/^[0-9]$/.test(ev.key)) {
        ev.preventDefault();
        handleDigit(ev.key);
      } else if (ev.key === 'Backspace') {
        ev.preventDefault();
        handleBackspace();
      } else if (ev.key === 'Enter') {
        ev.preventDefault();
        void handleConfirmSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDigit, handleBackspace, handleConfirmSubmit]);

  const handleBiometricUnlock = useCallback(async () => {
    if (biometricBusy || submitting || cooldownSec > 0 || !walletBiometricCredentialId) return;
    setErrorMsg('');
    setBiometricBusy(true);
    try {
      const challengeRes = await onSubmitAction({
        action: 'wallet_biometric_challenge',
        purpose: 'unlock',
      });
      if (!challengeRes.ok || !challengeRes.challenge) {
        setErrorMsg(challengeRes.error || 'Could not start biometric unlock.');
        if (challengeRes.retryAfterSec && challengeRes.retryAfterSec > 0) {
          setCooldownSec(challengeRes.retryAfterSec);
        }
        return;
      }

      const authRes = await authenticateWalletBiometricPasskey({
        challenge: challengeRes.challenge,
        credentialId: challengeRes.credentialId || walletBiometricCredentialId,
      });

      if (!authRes.ok) {
        setErrorMsg(authRes.error);
        return;
      }

      const verifyRes = await onSubmitAction({
        action: 'wallet_biometric_verify',
        credentialId: authRes.credentialId,
        clientDataJSON: authRes.clientDataJSON,
        authenticatorData: authRes.authenticatorData,
        signature: authRes.signature,
      });

      if (verifyRes.ok) {
        setPin('');
        onUnlocked();
      } else {
        setErrorMsg(verifyRes.error || 'Biometric verification failed. Enter your Wallet PIN.');
        if (verifyRes.retryAfterSec && verifyRes.retryAfterSec > 0) {
          setCooldownSec(verifyRes.retryAfterSec);
        }
      }
    } finally {
      setBiometricBusy(false);
    }
  }, [biometricBusy, submitting, cooldownSec, walletBiometricCredentialId, onSubmitAction, onUnlocked]);

  const title = hasWalletPin
    ? `Unlock ${walletLabel}`
    : setupStage === 'create'
    ? 'Create Wallet PIN Lock'
    : 'Confirm Your Wallet PIN';

  const subtitle = hasWalletPin
    ? canUseBiometric
      ? `Unlock with ${walletBiometricDeviceLabel || 'Fingerprint / Face ID'} or enter your 4–6 digit Wallet PIN for ${userName}.`
      : `Enter your 4–6 digit Wallet PIN to view balances and transactions for ${userName}.`
    : setupStage === 'create'
    ? 'Protect your Choy Wallet and Choy Coins with a 4–6 digit PIN required each time you open them.'
    : 'Re-enter your new Wallet PIN to confirm and unlock your wallet.';

  return (
    <div className="max-w-md mx-auto py-4 sm:py-8">
      <div className="rounded-2xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-slate-800 shadow-xl p-6 sm:p-7 space-y-6">
        {/* Top Row */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white transition whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Back</span>
          </button>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-sky-400">
            <Wallet className="w-3.5 h-3.5 shrink-0" />
            <span>{walletLabel}</span>
          </div>
        </div>

        {/* Shield Icon & Heading */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#1E3A8A] text-white flex items-center justify-center shadow-lg">
            {hasWalletPin ? <Lock className="w-6 h-6" /> : <KeyRound className="w-6 h-6" />}
          </div>
          <h2 className="text-xl font-bold tracking-tight text-slate-950 dark:text-white">
            {title}
          </h2>
          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 max-w-xs mx-auto">
            {subtitle}
          </p>
        </div>

        {/* One-Tap Biometric Unlock when enrolled & active */}
        {canUseBiometric && (
          <div className="space-y-3">
            <button
              type="button"
              disabled={biometricBusy || submitting || cooldownSec > 0}
              onClick={() => void handleBiometricUnlock()}
              className="w-full min-h-[48px] py-3 px-4 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] hover:from-[#1D4ED8] hover:to-[#1E40AF] text-white text-sm font-bold flex items-center justify-center gap-2.5 shadow-md transition active:scale-[0.99] disabled:opacity-50"
            >
              {biometricBusy ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                  <span>Verifying {walletBiometricDeviceLabel || 'Biometrics'}...</span>
                </>
              ) : (
                <>
                  <Fingerprint className="w-5 h-5 shrink-0" />
                  <span>Unlock with {walletBiometricDeviceLabel || 'Fingerprint / Face ID'}</span>
                </>
              )}
            </button>
            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                or enter Wallet PIN
              </span>
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            </div>
          </div>
        )}

        {/* Masked PIN Dots */}
        <div className="space-y-2.5">
          <div
            className="flex items-center justify-center gap-3 py-2"
            aria-label={`${activeValue.length} digits entered`}
          >
            {Array.from({ length: PIN_MAX_LENGTH }).map((_, idx) => {
              const filled = idx < activeValue.length;
              const isRequiredSlot = idx < PIN_MIN_LENGTH;
              return (
                <div
                  key={idx}
                  className={`w-10 h-11 rounded-xl border flex items-center justify-center transition-all duration-150 ${
                    filled
                      ? 'bg-[#2563EB]/12 dark:bg-[#2563EB]/25 border-[#2563EB] dark:border-sky-400'
                      : isRequiredSlot
                      ? 'bg-slate-50 dark:bg-slate-900/90 border-slate-300 dark:border-slate-700'
                      : 'bg-slate-50/50 dark:bg-slate-900/40 border-dashed border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <span
                    className={`w-3 h-3 rounded-full transition-transform duration-150 ${
                      filled
                        ? 'bg-[#2563EB] dark:bg-sky-300 scale-100'
                        : 'bg-transparent scale-0'
                    }`}
                  />
                </div>
              );
            })}
          </div>
          <div className="text-center text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {activeValue.length} / {PIN_MIN_LENGTH}–{PIN_MAX_LENGTH} digits
          </div>
        </div>

        {/* Error / Cooldown Message */}
        {(errorMsg || cooldownSec > 0) && (
          <div
            role="alert"
            className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-200 text-center"
          >
            {cooldownSec > 0
              ? `Too many incorrect attempts. Try again in ${cooldownSec}s.`
              : errorMsg}
          </div>
        )}

        {/* Tactile Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
            <button
              key={d}
              type="button"
              disabled={submitting || cooldownSec > 0}
              onClick={() => handleDigit(d)}
              className="h-12 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-lg font-mono font-bold tabular-nums text-slate-900 dark:text-white active:scale-95 transition disabled:opacity-45"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            disabled={submitting || activeValue.length === 0}
            onClick={handleClear}
            className="h-12 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 active:scale-95 transition disabled:opacity-40"
          >
            Clear
          </button>
          <button
            type="button"
            disabled={submitting || cooldownSec > 0}
            onClick={() => handleDigit('0')}
            className="h-12 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-lg font-mono font-bold tabular-nums text-slate-900 dark:text-white active:scale-95 transition disabled:opacity-45"
          >
            0
          </button>
          <button
            type="button"
            disabled={submitting || activeValue.length === 0}
            onClick={handleBackspace}
            aria-label="Backspace"
            className="h-12 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center active:scale-95 transition disabled:opacity-40"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        {/* Primary Action */}
        <div className="space-y-2.5">
          <button
            type="button"
            disabled={submitting || cooldownSec > 0 || activeValue.length < PIN_MIN_LENGTH}
            onClick={() => void handleConfirmSubmit()}
            className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md transition active:scale-[0.99] disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{hasWalletPin ? 'Verifying PIN...' : 'Saving Wallet PIN...'}</span>
              </>
            ) : hasWalletPin ? (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Unlock {walletLabel}</span>
              </>
            ) : setupStage === 'create' ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Continue</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Save PIN &amp; Open {walletLabel}</span>
              </>
            )}
          </button>

          {!hasWalletPin && setupStage === 'confirm' && (
            <button
              type="button"
              onClick={() => {
                setSetupStage('create');
                setPin('');
                setConfirmPin('');
                setErrorMsg('');
              }}
              className="w-full py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition"
            >
              Start over with a different PIN
            </button>
          )}
        </div>

        <p className="text-[11px] text-center text-slate-500 dark:text-slate-400">
          Your Wallet PIN is encrypted on the server and automatically re-locks when you leave the wallet.
        </p>
      </div>
    </div>
  );
};
