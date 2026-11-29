import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Fingerprint,
  KeyRound,
  Loader2,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import {
  checkWalletBiometricSupport,
  enrollWalletBiometricPasskey,
  type BiometricSupportStatus,
  type WalletActionResponse,
} from '../utils/walletBiometrics';

interface WalletBiometricSettingsCardProps {
  hasWalletPin: boolean;
  walletPinLockEnabled: boolean;
  hasWalletBiometric: boolean;
  walletBiometricEnabled: boolean;
  walletBiometricDeviceLabel?: string;
  walletBiometricEnrolledAt?: string;
  userName: string;
  userId: string;
  onWalletSecurityAction: (payload: Record<string, unknown>) => Promise<WalletActionResponse>;
  compact?: boolean;
}

export const WalletBiometricSettingsCard: React.FC<WalletBiometricSettingsCardProps> = ({
  hasWalletPin,
  walletPinLockEnabled,
  hasWalletBiometric,
  walletBiometricEnabled,
  walletBiometricDeviceLabel,
  walletBiometricEnrolledAt,
  userName,
  userId,
  onWalletSecurityAction,
  compact = false,
}) => {
  const [support, setSupport] = useState<BiometricSupportStatus | null>(null);
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmNewPin, setConfirmNewPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void checkWalletBiometricSupport().then((res) => {
      if (!cancelled) setSupport(res);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const formatEnrolledDate = (iso?: string) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const handleQuickCreatePin = async () => {
    setFeedback(null);
    if (!/^\d{4,6}$/.test(newPin)) {
      setFeedback({ type: 'err', text: 'Enter a 4 to 6 digit Wallet PIN first.' });
      return;
    }
    if (newPin !== confirmNewPin) {
      setFeedback({ type: 'err', text: 'Wallet PINs do not match.' });
      return;
    }
    setBusy(true);
    try {
      const res = await onWalletSecurityAction({
        action: 'set_wallet_pin',
        walletPin: newPin,
      });
      if (res.ok) {
        setCurrentPin(newPin);
        setNewPin('');
        setConfirmNewPin('');
        setFeedback({
          type: 'ok',
          text: 'Wallet PIN saved. You can now enroll Fingerprint or Face ID below.',
        });
      } else {
        setFeedback({ type: 'err', text: res.error || 'Could not save Wallet PIN.' });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleEnrollBiometric = async () => {
    setFeedback(null);
    if (!/^\d{4,6}$/.test(currentPin.trim())) {
      setFeedback({
        type: 'err',
        text: 'Enter your current 4–6 digit Wallet PIN to authorize biometric enrollment.',
      });
      return;
    }

    setBusy(true);
    try {
      const challengeRes = await onWalletSecurityAction({
        action: 'wallet_biometric_challenge',
        purpose: 'register',
        currentWalletPin: currentPin.trim(),
      });
      if (!challengeRes.ok || !challengeRes.challenge) {
        setFeedback({
          type: 'err',
          text: challengeRes.error || 'Could not start biometric enrollment.',
        });
        return;
      }

      const enrollRes = await enrollWalletBiometricPasskey({
        challenge: challengeRes.challenge,
        userId: challengeRes.user?.id || userId,
        userName: challengeRes.user?.name || userName,
      });

      if (!enrollRes.ok) {
        setFeedback({ type: 'err', text: enrollRes.error });
        return;
      }

      const saveRes = await onWalletSecurityAction({
        action: 'wallet_biometric_register',
        currentWalletPin: currentPin.trim(),
        credentialId: enrollRes.credentialId,
        clientDataJSON: enrollRes.clientDataJSON,
        publicKeySpki: enrollRes.publicKeySpki,
        algorithm: enrollRes.algorithm,
        deviceLabel: enrollRes.deviceLabel,
      });

      if (saveRes.ok) {
        setCurrentPin('');
        setConfirmRemove(false);
        setFeedback({
          type: 'ok',
          text: `Biometric Unlock enabled with ${enrollRes.deviceLabel}. You can now unlock your wallet without typing your PIN.`,
        });
      } else {
        setFeedback({
          type: 'err',
          text: saveRes.error || 'Server could not verify biometric enrollment.',
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleToggleBiometric = async () => {
    setFeedback(null);
    setBusy(true);
    try {
      const nextEnabled = !walletBiometricEnabled;
      const res = await onWalletSecurityAction({
        action: 'wallet_biometric_toggle',
        enabled: nextEnabled,
      });
      if (res.ok) {
        setFeedback({
          type: 'ok',
          text: nextEnabled
            ? 'Biometric Unlock resumed for Wallet and Choy Wallet.'
            : 'Biometric Unlock paused. Your Wallet PIN will be required to unlock.',
        });
      } else {
        setFeedback({ type: 'err', text: res.error || 'Could not update Biometric Unlock.' });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveBiometric = async () => {
    setFeedback(null);
    setBusy(true);
    try {
      const res = await onWalletSecurityAction({
        action: 'wallet_biometric_remove',
      });
      if (res.ok) {
        setConfirmRemove(false);
        setFeedback({
          type: 'ok',
          text: 'Enrolled biometric device removed. Your Wallet PIN remains active.',
        });
      } else {
        setFeedback({ type: 'err', text: res.error || 'Could not remove biometric device.' });
      }
    } finally {
      setBusy(false);
    }
  };

  const biometricActive = hasWalletBiometric && walletBiometricEnabled;
  const deviceDisplay = walletBiometricDeviceLabel || support?.deviceLabel || 'Fingerprint / Face ID';
  const enrolledDate = formatEnrolledDate(walletBiometricEnrolledAt);

  return (
    <div
      className={
        compact
          ? 'pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3.5'
          : 'rounded-2xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-4 shadow-sm'
      }
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#1E3A8A] text-white flex items-center justify-center shrink-0 shadow-sm">
            <Fingerprint className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-950 dark:text-white tracking-tight">
              {compact ? 'Biometric Unlock (Fingerprint / Face ID)' : 'Security Settings — Biometric Wallet Unlock'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              Unlock Wallet and Choy Wallet with {deviceDisplay} instead of manually typing your Wallet PIN.
            </p>
            <div className="mt-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              Status:{' '}
              <span
                className={
                  biometricActive
                    ? 'font-bold text-[#2563EB] dark:text-sky-400'
                    : hasWalletBiometric
                    ? 'font-bold text-amber-600 dark:text-amber-400'
                    : 'font-semibold text-slate-700 dark:text-slate-300'
                }
              >
                {biometricActive ? 'Active' : hasWalletBiometric ? 'Paused' : 'Not enrolled'}
              </span>
              {' · '}
              <span>PIN Lock: {walletPinLockEnabled ? 'On' : 'Paused'}</span>
              {enrolledDate ? (
                <>
                  {' · '}
                  <span>Enrolled {enrolledDate}</span>
                </>
              ) : null}
            </div>
          </div>
        </div>

        {/* Toggle Switch when already enrolled */}
        {hasWalletBiometric && (
          <button
            type="button"
            role="switch"
            aria-checked={walletBiometricEnabled}
            disabled={busy}
            onClick={() => void handleToggleBiometric()}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus:outline-none disabled:opacity-50 ${
              walletBiometricEnabled ? 'bg-[#2563EB]' : 'bg-slate-300 dark:bg-slate-700'
            }`}
            title={walletBiometricEnabled ? 'Pause Biometric Unlock' : 'Enable Biometric Unlock'}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                walletBiometricEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        )}
      </div>

      {/* Hardware Availability Notice */}
      {support && !support.platformAvailable && (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <div className="leading-relaxed">
            {support.reason ||
              'Fingerprint or Face ID hardware was not detected in this browser. Your Wallet PIN remains available.'}
          </div>
        </div>
      )}

      {/* Case 1: User has NOT set a Wallet PIN yet */}
      {!hasWalletPin && (
        <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
            <KeyRound className="w-3.5 h-3.5 text-[#2563EB] dark:text-sky-400 shrink-0" />
            <span>Step 1: Create a 4–6 digit Wallet PIN (required fallback)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="New 4–6 digit PIN"
              className="min-h-[38px] px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#2563EB]"
            />
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={confirmNewPin}
              onChange={(e) => setConfirmNewPin(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="Confirm Wallet PIN"
              className="min-h-[38px] px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#2563EB]"
            />
          </div>
          <button
            type="button"
            disabled={busy || newPin.length < 4 || newPin !== confirmNewPin}
            onClick={() => void handleQuickCreatePin()}
            className="px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
            <span>Save Wallet PIN</span>
          </button>
        </div>
      )}

      {/* Case 2: User has Wallet PIN, not yet enrolled in Biometric Unlock */}
      {hasWalletPin && !hasWalletBiometric && (
        <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3.5 space-y-3">
          <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Confirm your current Wallet PIN, then verify your Fingerprint or Face ID to link this device securely.
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={currentPin}
              onChange={(e) => setCurrentPin(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="Enter current Wallet PIN"
              className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:border-[#2563EB]"
            />
            <button
              type="button"
              disabled={busy || currentPin.length < 4 || (support !== null && !support.supported)}
              onClick={() => void handleEnrollBiometric()}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Fingerprint className="w-4 h-4" />}
              <span>{busy ? 'Waiting for Sensor...' : `Enable ${support?.deviceLabel || 'Fingerprint / Face ID'}`}</span>
            </button>
          </div>
        </div>
      )}

      {/* Case 3: Biometric Unlock is Enrolled */}
      {hasWalletPin && hasWalletBiometric && (
        <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#2563EB]/12 dark:bg-[#2563EB]/25 text-[#2563EB] dark:text-sky-300 flex items-center justify-center shrink-0">
              <Smartphone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{deviceDisplay}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {walletBiometricEnabled
                  ? 'Verified hardware passkey active for wallet unlock.'
                  : 'Paused — toggle switch above to re-enable without re-enrolling.'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!confirmRemove ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmRemove(true)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-rose-400 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-300 inline-flex items-center gap-1.5 transition whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span>Remove Device</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleRemoveBiometric()}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap disabled:opacity-50"
                >
                  {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                  <span>Confirm Remove</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmRemove(false)}
                  className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 transition whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          role={feedback.type === 'err' ? 'alert' : 'status'}
          className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold flex items-start gap-2 ${
            feedback.type === 'ok'
              ? 'bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-sky-200'
              : 'bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <span className="leading-relaxed">{feedback.text}</span>
        </div>
      )}
    </div>
  );
};
