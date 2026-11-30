import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Fingerprint,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  MessageSquareMore,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { authenticateWalletBiometricPasskey } from '../utils/walletBiometrics';

export type PaymentOtpPurpose = 'subscription' | 'dtr_subscription' | 'payment' | 'withdrawal';
type VerifyMethodTab = 'sms' | 'email' | 'wallet_pin';

interface SemaphoreOtpBoxProps {
  purpose: PaymentOtpPurpose;
  authToken?: string | null;
  defaultPhone?: string;
  label?: string;
  resetTrigger?: number;
  onStatusChange?: (status: { configured: boolean; verifiedToken: string | null; phone: string }) => void;
}

const extractValidMobileDefault = (raw?: string): string => {
  const s = String(raw || '').trim();
  if (!s || s.includes('@')) return '';
  const digits = s.replace(/[^0-9]/g, '');
  return digits.length >= 10 && digits.length <= 15 ? s : '';
};

const extractValidEmailDefault = (raw?: string): string => {
  const s = String(raw || '').trim().toLowerCase();
  if (!s || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) return '';
  return s;
};

export const SemaphoreOtpBox: React.FC<SemaphoreOtpBoxProps> = ({
  purpose,
  authToken,
  defaultPhone = '',
  label = 'Payment & Subscription Verification',
  resetTrigger = 0,
  onStatusChange,
}) => {
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [configured, setConfigured] = useState(false);
  const [semaphoreRequired, setSemaphoreRequired] = useState(true);
  const [semaphoreConfigured, setSemaphoreConfigured] = useState(false);
  const [emailConfigured, setEmailConfigured] = useState(false);
  const [allowEmailFallback, setAllowEmailFallback] = useState(true);
  const [allowPinFallback, setAllowPinFallback] = useState(true);
  const [hasWalletPin, setHasWalletPin] = useState(false);
  const [hasWalletBiometric, setHasWalletBiometric] = useState(false);

  const [activeTab, setActiveTab] = useState<VerifyMethodTab>('sms');
  const [phone, setPhone] = useState(() => extractValidMobileDefault(defaultPhone));
  const [email, setEmail] = useState(() => extractValidEmailDefault(defaultPhone));
  const [otpCode, setOtpCode] = useState('');
  const [walletPin, setWalletPin] = useState('');

  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [biometricBusy, setBiometricBusy] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [codeSentChannel, setCodeSentChannel] = useState<'sms' | 'email' | null>(null);
  const [expectedCodeLen, setExpectedCodeLen] = useState(6);
  const [verifiedToken, setVerifiedToken] = useState<string | null>(null);
  const [verifiedChannelLabel, setVerifiedChannelLabel] = useState('');
  const [maskedTarget, setMaskedTarget] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [serverWarning, setServerWarning] = useState<string | null>(null);
  const [emailWarning, setEmailWarning] = useState<string | null>(null);

  const onStatusChangeRef = useRef(onStatusChange);
  useEffect(() => {
    onStatusChangeRef.current = onStatusChange;
  }, [onStatusChange]);

  const buildHeaders = useCallback(
    (json = false): Record<string, string> => {
      const h: Record<string, string> = {
        'X-Requested-With': 'XMLHttpRequest',
      };
      if (json) h['Content-Type'] = 'application/json';
      if (authToken) h.Authorization = `Bearer ${authToken}`;
      return h;
    },
    [authToken]
  );

  useEffect(() => {
    const validPhone = extractValidMobileDefault(defaultPhone);
    if (validPhone && !phone) setPhone(validPhone);
    const validMail = extractValidEmailDefault(defaultPhone);
    if (validMail && !email) setEmail(validMail);
  }, [defaultPhone, phone, email]);

  const fetchOtpStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      const res = await fetch('/api/otp/status?probe=1', {
        credentials: 'include',
        headers: buildHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      const isReq = Boolean(data?.configured);
      const isSemReq = data?.semaphoreRequired !== false;
      const isSemCfg = Boolean(data?.semaphoreConfigured);
      const isEmailCfg = Boolean(data?.emailConfigured);
      const allowEmail = data?.allowEmailOtpFallback !== false;
      const allowPin = data?.allowPinBiometricFallback !== false;
      const hasPin = Boolean(data?.hasWalletPin);
      const hasBio = Boolean(data?.hasWalletBiometric);
      const warn = typeof data?.warning === 'string' && data.warning.trim() ? data.warning.trim() : null;
      const eWarn = typeof data?.emailWarning === 'string' && data.emailWarning.trim() ? data.emailWarning.trim() : null;

      setConfigured(isReq);
      setSemaphoreRequired(isSemReq);
      setSemaphoreConfigured(isSemCfg);
      setEmailConfigured(isEmailCfg);
      setAllowEmailFallback(allowEmail);
      setAllowPinFallback(allowPin);
      setHasWalletPin(hasPin);
      setHasWalletBiometric(hasBio);
      setServerWarning(warn);
      setEmailWarning(eWarn);

      const validServerPhone = extractValidMobileDefault(data?.defaultPhone);
      if (validServerPhone) setPhone((prev) => prev || validServerPhone);
      const validServerEmail = extractValidEmailDefault(data?.defaultEmail);
      if (validServerEmail) setEmail((prev) => prev || validServerEmail);

      // Automatically prefer working fallback tab when Semaphore is unconfigured or reports low credits/warning
      if ((!isSemCfg || warn) && allowEmail && isEmailCfg && !eWarn) {
        setActiveTab((prev) => (prev === 'sms' ? 'email' : prev));
      } else if ((!isSemCfg || warn) && allowPin && (hasPin || hasBio)) {
        setActiveTab((prev) => (prev === 'sms' ? 'wallet_pin' : prev));
      } else if ((!isSemCfg || warn) && allowEmail && isEmailCfg) {
        setActiveTab((prev) => (prev === 'sms' ? 'email' : prev));
      }
    } catch {
      setConfigured(false);
      setServerWarning(null);
      setEmailWarning(null);
    } finally {
      setLoadingStatus(false);
    }
  }, [buildHeaders]);

  useEffect(() => {
    void fetchOtpStatus();
  }, [fetchOtpStatus]);

  useEffect(() => {
    if (resetTrigger > 0) {
      setVerifiedToken(null);
      setVerifiedChannelLabel('');
      setOtpCode('');
      setWalletPin('');
      setCodeSentChannel(null);
      setNotice(null);
      setErrorMsg(null);
    }
  }, [resetTrigger]);

  useEffect(() => {
    onStatusChangeRef.current?.({ configured, verifiedToken, phone });
  }, [configured, verifiedToken, phone]);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const t = window.setInterval(() => {
      setCooldownSec((s) => (s > 1 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(t);
  }, [cooldownSec]);

  const switchTab = (next: VerifyMethodTab) => {
    setActiveTab(next);
    setErrorMsg(null);
    setNotice(null);
    setOtpCode('');
  };

  const handleSendSmsOtp = async () => {
    setErrorMsg(null);
    setNotice(null);
    const cleanPhone = phone.trim();
    if (!cleanPhone || cleanPhone.includes('@')) {
      setErrorMsg('Enter your PH mobile number (e.g., 09171234567) to receive the Semaphore SMS OTP.');
      return;
    }
    setSending(true);
    try {
      const res = await fetch('/api/otp/send', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders(true),
        body: JSON.stringify({ phone: cleanPhone, purpose }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (typeof data?.retryAfterSeconds === 'number' && data.retryAfterSeconds > 0) {
          setCooldownSec(data.retryAfterSeconds);
        }
        throw new Error(data.error || 'Could not send SMS OTP.');
      }
      const nextLen =
        typeof data.codeLength === 'number' && data.codeLength >= 4 && data.codeLength <= 8
          ? data.codeLength
          : 6;
      setExpectedCodeLen(nextLen);
      setCodeSentChannel('sms');
      setVerifiedToken(null);
      setOtpCode('');
      setCooldownSec(typeof data.cooldownSeconds === 'number' ? data.cooldownSeconds : 45);
      setMaskedTarget(data.maskedPhone || cleanPhone);
      setNotice(`${nextLen}-digit OTP sent via Semaphore SMS to ${data.maskedPhone || cleanPhone}. Valid for 5 minutes.`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not send SMS OTP.');
    } finally {
      setSending(false);
    }
  };

  const handleSendEmailOtp = async () => {
    setErrorMsg(null);
    setNotice(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      setErrorMsg('Enter a valid email address (e.g., name@gmail.com) to receive the 6-digit OTP.');
      return;
    }
    setSending(true);
    try {
      const res = await fetch('/api/otp/send-email', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders(true),
        body: JSON.stringify({ email: cleanEmail, purpose }),
      });
      const rawText = await res.text();
      let data: Record<string, unknown> = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        data = {};
      }
      if (!res.ok) {
        if (typeof data?.retryAfterSeconds === 'number' && data.retryAfterSeconds > 0) {
          setCooldownSec(data.retryAfterSeconds);
        }
        throw new Error(
          typeof data?.error === 'string' && data.error
            ? data.error
            : `Email OTP request failed (HTTP ${res.status}). Check server email keys or use Wallet PIN / Face ID.`
        );
      }
      setExpectedCodeLen(6);
      setCodeSentChannel('email');
      setVerifiedToken(null);
      setOtpCode('');
      setCooldownSec(typeof data.cooldownSeconds === 'number' ? data.cooldownSeconds : 45);
      setMaskedTarget(typeof data.maskedTarget === 'string' && data.maskedTarget ? data.maskedTarget : cleanEmail);
      setNotice(
        `6-digit OTP sent to ${typeof data.maskedTarget === 'string' && data.maskedTarget ? data.maskedTarget : cleanEmail}. Check Inbox / Spam. Valid for 5 minutes.`
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not send Email OTP.');
    } finally {
      setSending(false);
    }
  };

  const handleVerifyCode = async (channel: 'sms' | 'email') => {
    setErrorMsg(null);
    setNotice(null);
    const cleanCode = otpCode.replace(/[^0-9]/g, '').trim();
    if (cleanCode.length < 4 || cleanCode.length > 8) {
      setErrorMsg(
        channel === 'email'
          ? 'Enter the 6-digit OTP code sent to your email.'
          : `Enter the exact ${expectedCodeLen}-digit SMS OTP code sent to your mobile number.`
      );
      return;
    }
    setVerifying(true);
    try {
      const res = await fetch('/api/otp/verify', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders(true),
        body: JSON.stringify({
          channel,
          phone: channel === 'sms' ? phone.trim() : undefined,
          email: channel === 'email' ? email.trim().toLowerCase() : undefined,
          purpose,
          code: cleanCode,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Invalid or expired OTP code.');
      }
      const targetDisplay = data.maskedTarget || data.maskedPhone || (channel === 'email' ? email.trim() : phone.trim());
      setVerifiedToken(String(data.otpToken || ''));
      setVerifiedChannelLabel(channel === 'email' ? 'Email OTP' : 'Semaphore SMS');
      setMaskedTarget(targetDisplay);
      setNotice(`Verified via ${channel === 'email' ? 'Email OTP' : 'Semaphore SMS'} (${targetDisplay}). You can now complete this action.`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  const handleVerifyWalletPin = async () => {
    setErrorMsg(null);
    setNotice(null);
    const cleanPin = walletPin.replace(/[^0-9]/g, '').trim();
    if (!/^\d{4,6}$/.test(cleanPin)) {
      setErrorMsg('Enter your 4–6 digit Wallet PIN to verify this transaction.');
      return;
    }
    setVerifying(true);
    try {
      const res = await fetch('/api/otp/verify-wallet-fallback', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders(true),
        body: JSON.stringify({
          method: 'pin',
          purpose,
          walletPin: cleanPin,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Wallet PIN verification failed.');
      }
      setVerifiedToken(String(data.otpToken || ''));
      setVerifiedChannelLabel('Wallet PIN');
      setMaskedTarget(data.maskedTarget || '4–6 Digit Wallet PIN');
      setWalletPin('');
      setNotice('Verified via Wallet PIN. You can now proceed.');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Wallet PIN verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  const handleVerifyBiometric = async () => {
    setErrorMsg(null);
    setNotice(null);
    setBiometricBusy(true);
    try {
      const challengeRes = await fetch('/api/choy/user-dashboard/action', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders(true),
        body: JSON.stringify({ action: 'wallet_biometric_challenge', purpose: 'unlock' }),
      });
      const challengeData = await challengeRes.json().catch(() => ({}));
      if (!challengeRes.ok || !challengeData?.challenge || !challengeData?.credentialId) {
        throw new Error(challengeData?.error || 'Could not start biometric verification.');
      }
      const assertion = await authenticateWalletBiometricPasskey({
        challenge: String(challengeData.challenge),
        credentialId: String(challengeData.credentialId),
      });
      if (!assertion.ok) {
        throw new Error(assertion.error);
      }
      const verifyRes = await fetch('/api/otp/verify-wallet-fallback', {
        method: 'POST',
        credentials: 'include',
        headers: buildHeaders(true),
        body: JSON.stringify({
          method: 'biometric',
          purpose,
          credentialId: assertion.credentialId,
          clientDataJSON: assertion.clientDataJSON,
          authenticatorData: assertion.authenticatorData,
          signature: assertion.signature,
        }),
      });
      const verifyData = await verifyRes.json().catch(() => ({}));
      if (!verifyRes.ok) {
        throw new Error(verifyData.error || 'Biometric verification failed.');
      }
      setVerifiedToken(String(verifyData.otpToken || ''));
      setVerifiedChannelLabel('Fingerprint / Face ID');
      setMaskedTarget(verifyData.maskedTarget || 'Device Biometrics');
      setNotice('Verified via Fingerprint / Face ID. You can now proceed.');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Biometric verification failed.');
    } finally {
      setBiometricBusy(false);
    }
  };

  if (loadingStatus) {
    return (
      <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 p-3 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
        Checking verification options (SMS OTP, Email OTP &amp; Wallet PIN)...
      </div>
    );
  }

  const badgeText = verifiedToken
    ? `${verifiedChannelLabel || 'OTP'} Verified`
    : !semaphoreRequired
    ? 'OTP Optional (Admin OFF)'
    : !configured
    ? 'OTP Optional (No Key Set)'
    : semaphoreConfigured && !serverWarning
    ? 'SMS / Email / PIN Active'
    : 'Email OTP / PIN Ready';

  return (
    <div className="rounded-xl border border-emerald-300/80 dark:border-emerald-700 bg-emerald-50/80 dark:bg-emerald-950/60 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-950 dark:text-white">
          <MessageSquareMore className="w-4 h-4 text-[#FF5A1F]" />
          <span>{label}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
              verifiedToken
                ? 'bg-emerald-600 text-white'
                : !configured
                ? 'bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-200'
                : 'bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200'
            }`}
          >
            {badgeText}
          </span>
          <button
            type="button"
            onClick={() => void fetchOtpStatus()}
            title="Refresh verification status"
            className="p-1 rounded-md hover:bg-emerald-200/70 dark:hover:bg-emerald-800/70 text-emerald-700 dark:text-emerald-300"
          >
            <RefreshCw className="w-3 h-3" />
          </button>
        </div>
      </div>

      {!configured && !verifiedToken && (
        <div className="rounded-lg bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 px-3 py-2 text-[11px] text-sky-900 dark:text-sky-200 leading-relaxed">
          {!semaphoreRequired
            ? 'Admin turned Semaphore SMS OTP OFF — you can proceed directly without OTP, or optionally verify below with Email OTP / Wallet PIN.'
            : 'No SMS or Email OTP key is configured on the server yet — you can proceed directly, or verify with your Wallet PIN / Biometrics below.'}
        </div>
      )}

      {verifiedToken ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-emerald-100/90 dark:bg-emerald-900/60 border border-emerald-300 dark:border-emerald-700 px-3 py-2 text-xs text-emerald-900 dark:text-emerald-100">
          <div className="flex items-center gap-2 font-bold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>
              Verified via {verifiedChannelLabel || 'OTP'} ({maskedTarget || phone || 'Verified'})
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setVerifiedToken(null);
              setVerifiedChannelLabel('');
              setCodeSentChannel(null);
              setOtpCode('');
              setWalletPin('');
              setNotice(null);
            }}
            className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:underline inline-flex items-center gap-1"
          >
            <RefreshCw className="w-3 h-3" />
            Change
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {/* Method Switcher */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => switchTab('sms')}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1.5 border transition ${
                activeTab === 'sms'
                  ? 'bg-[#0E4B1D] text-white border-[#0E4B1D] shadow-xs'
                  : 'bg-white dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100/70'
              }`}
            >
              <MessageSquareMore className="w-3.5 h-3.5" />
              <span>SMS OTP</span>
            </button>

            {allowEmailFallback && (
              <button
                type="button"
                onClick={() => switchTab('email')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1.5 border transition ${
                  activeTab === 'email'
                    ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                    : 'bg-white dark:bg-emerald-950 text-sky-800 dark:text-sky-200 border-sky-200 dark:border-sky-800 hover:bg-sky-50'
                }`}
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email 6-Digit OTP</span>
              </button>
            )}

            {allowPinFallback && (
              <button
                type="button"
                onClick={() => switchTab('wallet_pin')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold inline-flex items-center gap-1.5 border transition ${
                  activeTab === 'wallet_pin'
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                    : 'bg-white dark:bg-emerald-950 text-indigo-800 dark:text-indigo-200 border-indigo-200 dark:border-indigo-800 hover:bg-indigo-50'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Wallet PIN / Face ID</span>
              </button>
            )}
          </div>

          {/* TAB 1: SEMAPHORE SMS OTP */}
          {activeTab === 'sms' && (
            <div className="space-y-2">
              {!semaphoreConfigured && (
                <div className="rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <code className="font-mono font-bold">SEMAPHORE_API_KEY</code> is not set on server. Switch to{' '}
                    <strong>Email 6-Digit OTP</strong> or <strong>Wallet PIN / Face ID</strong> instead.
                  </span>
                  <div className="flex items-center gap-1.5">
                    {allowEmailFallback && (
                      <button
                        type="button"
                        onClick={() => switchTab('email')}
                        className="px-2 py-1 rounded-md bg-sky-600 text-white font-bold text-[10px]"
                      >
                        Use Email OTP
                      </button>
                    )}
                    {allowPinFallback && (
                      <button
                        type="button"
                        onClick={() => switchTab('wallet_pin')}
                        className="px-2 py-1 rounded-md bg-indigo-600 text-white font-bold text-[10px]"
                      >
                        Use Wallet PIN
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Mobile # (e.g. 09171234567)"
                  className="flex-1 min-h-[38px] px-3 py-2 rounded-xl bg-white dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-mono text-emerald-950 dark:text-white"
                />
                <button
                  type="button"
                  disabled={!semaphoreConfigured || sending || cooldownSec > 0 || !phone.trim()}
                  onClick={handleSendSmsOtp}
                  className="px-3.5 py-2 rounded-xl bg-[#0E4B1D] hover:bg-[#145e27] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
                >
                  {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
                  {cooldownSec > 0 ? `Resend in ${cooldownSec}s` : codeSentChannel === 'sms' ? 'Resend SMS' : 'Send SMS OTP'}
                </button>
              </div>

              {codeSentChannel === 'sms' && (
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={8}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 8))}
                    placeholder={`Enter ${expectedCodeLen}-digit SMS OTP`}
                    className="flex-1 min-h-[38px] px-3 py-2 rounded-xl bg-white dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-mono tracking-widest text-emerald-950 dark:text-white"
                  />
                  <button
                    type="button"
                    disabled={verifying || otpCode.replace(/[^0-9]/g, '').length < 4}
                    onClick={() => void handleVerifyCode('sms')}
                    className="px-4 py-2 rounded-xl bg-[#FF5A1F] hover:bg-[#e54f18] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
                  >
                    {verifying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                    Verify SMS OTP
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: EMAIL 6-DIGIT OTP */}
          {activeTab === 'email' && allowEmailFallback && (
            <div className="space-y-2">
              {!emailConfigured && (
                <div className="rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200">
                  Add <code className="font-mono font-bold">RESEND_API_KEY</code>,{' '}
                  <code className="font-mono font-bold">BREVO_API_KEY</code>, or{' '}
                  <code className="font-mono font-bold">SMTP_USER + SMTP_PASS</code> (Gmail App Password) in Environment Variables to send Email OTPs. Meanwhile you can use{' '}
                  <button
                    type="button"
                    onClick={() => switchTab('wallet_pin')}
                    className="underline font-bold"
                  >
                    Wallet PIN / Face ID
                  </button>.
                </div>
              )}

              {emailConfigured && emailWarning && (
                <div className="rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3 py-2 text-[11px] text-rose-800 dark:text-rose-200 flex flex-wrap items-center justify-between gap-2">
                  <span>{emailWarning}</span>
                  {allowPinFallback && (
                    <button
                      type="button"
                      onClick={() => switchTab('wallet_pin')}
                      className="underline font-extrabold shrink-0"
                    >
                      Use Wallet PIN / Face ID →
                    </button>
                  )}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (emailConfigured && !sending && cooldownSec === 0 && email.trim()) {
                        void handleSendEmailOtp();
                      }
                    }
                  }}
                  placeholder="Your email (e.g. name@gmail.com)"
                  className="flex-1 min-h-[38px] px-3 py-2 rounded-xl bg-white dark:bg-emerald-950 border border-sky-300 dark:border-sky-700 text-xs font-mono text-emerald-950 dark:text-white"
                />
                <button
                  type="button"
                  disabled={!emailConfigured || sending || cooldownSec > 0 || !email.trim()}
                  onClick={handleSendEmailOtp}
                  className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
                >
                  {sending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
                  {cooldownSec > 0 ? `Resend in ${cooldownSec}s` : codeSentChannel === 'email' ? 'Resend Email' : 'Send Email OTP'}
                </button>
              </div>

              {codeSentChannel === 'email' && (
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (!verifying && otpCode.replace(/[^0-9]/g, '').length >= 6) {
                          void handleVerifyCode('email');
                        }
                      }
                    }}
                    placeholder="Enter 6-digit Email OTP"
                    className="flex-1 min-h-[38px] px-3 py-2 rounded-xl bg-white dark:bg-emerald-950 border border-sky-300 dark:border-sky-700 text-xs font-mono tracking-widest text-emerald-950 dark:text-white"
                  />
                  <button
                    type="button"
                    disabled={verifying || otpCode.replace(/[^0-9]/g, '').length < 6}
                    onClick={() => void handleVerifyCode('email')}
                    className="px-4 py-2 rounded-xl bg-[#FF5A1F] hover:bg-[#e54f18] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
                  >
                    {verifying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                    Verify Email OTP
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: WALLET PIN & BIOMETRIC PASSKEY */}
          {activeTab === 'wallet_pin' && allowPinFallback && (
            <div className="space-y-2">
              {!hasWalletPin ? (
                <div className="rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200">
                  No Wallet PIN is set on your account yet. Open <strong>Wallet → Wallet PIN Lock</strong> to create a 4–6 digit PIN (and optional Fingerprint / Face ID), then verify here without SMS.
                </div>
              ) : (
                <>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={6}
                      value={walletPin}
                      onChange={(e) => setWalletPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                      placeholder="Enter 4–6 digit Wallet PIN"
                      className="flex-1 min-h-[38px] px-3 py-2 rounded-xl bg-white dark:bg-emerald-950 border border-indigo-300 dark:border-indigo-700 text-xs font-mono tracking-widest text-emerald-950 dark:text-white"
                    />
                    <button
                      type="button"
                      disabled={verifying || walletPin.length < 4}
                      onClick={() => void handleVerifyWalletPin()}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
                    >
                      {verifying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <KeyRound className="w-3.5 h-3.5" />}
                      Verify Wallet PIN
                    </button>
                  </div>

                  {hasWalletBiometric && (
                    <button
                      type="button"
                      disabled={biometricBusy}
                      onClick={() => void handleVerifyBiometric()}
                      className="w-full py-2 px-3 rounded-xl border border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-100 dark:hover:bg-indigo-900 text-indigo-900 dark:text-indigo-100 text-xs font-extrabold inline-flex items-center justify-center gap-2 transition disabled:opacity-50"
                    >
                      {biometricBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Fingerprint className="w-4 h-4 text-indigo-600 dark:text-indigo-300" />}
                      <span>Verify with Fingerprint / Face ID</span>
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'sms' && serverWarning && !errorMsg && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
          <span>{serverWarning}</span>
          {(allowEmailFallback || allowPinFallback) && (
            <button
              type="button"
              onClick={() => switchTab(allowEmailFallback && emailConfigured && !emailWarning ? 'email' : allowPinFallback ? 'wallet_pin' : 'email')}
              className="underline font-extrabold text-amber-900 dark:text-amber-200 shrink-0"
            >
              Switch to Email OTP / Wallet PIN →
            </button>
          )}
        </div>
      )}
      {notice && !errorMsg && (
        <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">{notice}</div>
      )}
      {errorMsg && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-rose-600 dark:text-rose-400">
          <span>{errorMsg}</span>
          {(activeTab === 'sms' || activeTab === 'email') && allowPinFallback && (
            <button
              type="button"
              onClick={() =>
                switchTab(
                  activeTab === 'sms' && allowEmailFallback && emailConfigured && !emailWarning
                    ? 'email'
                    : 'wallet_pin'
                )
              }
              className="underline font-extrabold text-rose-700 dark:text-rose-300 shrink-0"
            >
              {activeTab === 'sms' && allowEmailFallback && emailConfigured && !emailWarning
                ? 'Try Email OTP / Wallet PIN →'
                : 'Try Wallet PIN / Face ID →'}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
