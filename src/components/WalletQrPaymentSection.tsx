import React, { useCallback, useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Download,
  Loader2,
  QrCode,
  RefreshCw,
  ScanLine,
  Send,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import type { UserDashboardData } from './UserDashboardPanels';
import { WalletQrCameraScanner } from './WalletQrCameraScanner';

export interface WalletQrRequestDTO {
  code: string;
  recipientUserId: string;
  recipientName: string;
  walletType: 'wallet' | 'choy_wallet';
  amountMode: 'fixed' | 'open';
  amount: number;
  note: string;
  status: 'pending' | 'paid' | 'expired';
  createdAtMs: number;
  expiresAtMs: number;
  payerUserId?: string;
  payerName?: string;
  paidAmount?: number;
  paidAt?: string;
  txId?: string;
}

interface WalletQrPaymentSectionProps {
  currentUser: {
    id: string;
    name: string;
    phone?: string;
    role: 'admin' | 'member';
  };
  dashboard: UserDashboardData;
  getAuthHeaders: (includeJson?: boolean) => Record<string, string>;
  initialAmount?: number;
  initialPayCode?: string | null;
  openScannerSignal?: number;
  onClearInitialPayCode?: () => void;
  onOwnDashboardUpdated?: (next: UserDashboardData) => void;
  onNotify?: (msg: string) => void;
  onError?: (msg: string) => void;
}

const CASH_PRESETS = [50, 100, 250, 500, 1000, 2500];
const CHOY_PRESETS = [50, 100, 250, 500, 1000, 5000];

function formatWalletValue(amount: number, walletType: 'wallet' | 'choy_wallet'): string {
  if (walletType === 'choy_wallet') {
    return `${Number(amount || 0).toLocaleString('en-PH', {
      maximumFractionDigits: 2,
    })} CHOY`;
  }
  return `₱${Number(amount || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function extractWalletQrCode(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const parsed = new URL(trimmed);
      const fromParam = (parsed.searchParams.get('wallet_qr') || '').trim().toUpperCase();
      if (fromParam) return fromParam;
    }
  } catch {
    // Fall through to regex extraction
  }
  const match = trimmed.toUpperCase().match(/WQR-[A-Z0-9]{6,12}/);
  return match ? match[0] : trimmed.toUpperCase();
}

export const WalletQrPaymentSection: React.FC<WalletQrPaymentSectionProps> = ({
  currentUser,
  dashboard,
  getAuthHeaders,
  initialAmount,
  initialPayCode,
  openScannerSignal = 0,
  onClearInitialPayCode,
  onOwnDashboardUpdated,
  onNotify,
  onError,
}) => {
  const [subMode, setSubMode] = useState<'receive' | 'pay'>(
    initialPayCode || openScannerSignal > 0 ? 'pay' : 'receive'
  );

  // Receive QR Generator state
  const [walletType, setWalletType] = useState<'wallet' | 'choy_wallet'>('wallet');
  const [amountMode, setAmountMode] = useState<'fixed' | 'open'>('fixed');
  const [amountInput, setAmountInput] = useState<string>(() =>
    initialAmount && initialAmount > 0 ? String(initialAmount) : '100'
  );
  const [memo, setMemo] = useState<string>('');
  const [creatingQr, setCreatingQr] = useState<boolean>(false);
  const [activeReceiveReq, setActiveReceiveReq] = useState<WalletQrRequestDTO | null>(null);
  const [receiveQrDataUrl, setReceiveQrDataUrl] = useState<string>('');
  const [receiveQrLink, setReceiveQrLink] = useState<string>('');
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Pay QR lookup, camera scanner & settlement state
  const [scannerOpen, setScannerOpen] = useState<boolean>(openScannerSignal > 0);
  const [lookupInput, setLookupInput] = useState<string>(initialPayCode || '');
  const [lookingUp, setLookingUp] = useState<boolean>(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [targetReq, setTargetReq] = useState<WalletQrRequestDTO | null>(null);
  const [targetIsSelf, setTargetIsSelf] = useState<boolean>(false);
  const [openPayAmount, setOpenPayAmount] = useState<string>('');
  const [paying, setPaying] = useState<boolean>(false);
  const [paidReceipt, setPaidReceipt] = useState<{
    code: string;
    recipientName: string;
    amount: number;
    walletType: 'wallet' | 'choy_wallet';
    txId: string;
    paidAt: string;
    note?: string;
  } | null>(null);

  useEffect(() => {
    if (initialAmount && initialAmount > 0 && !activeReceiveReq) {
      setAmountInput(Number.isInteger(initialAmount) ? String(initialAmount) : initialAmount.toFixed(2));
      setAmountMode('fixed');
    }
  }, [initialAmount, activeReceiveReq]);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1800);
    } catch {
      onNotify?.(`Copied: ${text}`);
    }
  };

  const handleGenerateReceiveQr = async (e?: React.FormEvent) => {
    e?.preventDefault();
    onError?.('');
    const parsedAmt = Math.round(Number(amountInput) * 100) / 100;
    if (amountMode === 'fixed' && (!Number.isFinite(parsedAmt) || parsedAmt < 1 || parsedAmt > 100000)) {
      onError?.(
        walletType === 'choy_wallet'
          ? 'Enter a valid CHOY Coin amount between 1 and 100,000.'
          : 'Enter a valid amount between ₱1.00 and ₱100,000.00.'
      );
      return;
    }

    setCreatingQr(true);
    try {
      const res = await fetch('/api/choy/payment-terminal/wallet-qr', {
        method: 'POST',
        credentials: 'include',
        headers: getAuthHeaders(true),
        body: JSON.stringify({
          walletType,
          amountMode,
          amount: amountMode === 'fixed' ? parsedAmt : 0,
          note: memo.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.request) {
        throw new Error(data.error || 'Could not generate Wallet QR code.');
      }

      const created: WalletQrRequestDTO = data.request;
      const origin =
        typeof window !== 'undefined'
          ? `${window.location.origin}${window.location.pathname}`
          : 'https://choychat.app/';
      const url = new URL(origin);
      url.searchParams.set('wallet_qr', created.code);
      const payloadUrl = url.toString();

      const dataUrl = await QRCode.toDataURL(payloadUrl, {
        width: 340,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#0F172A',
          light: '#FFFFFF',
        },
      });

      setActiveReceiveReq(created);
      setReceiveQrDataUrl(dataUrl);
      setReceiveQrLink(payloadUrl);
      onNotify?.(`App Wallet QR ${created.code} is ready! Ask the payer to scan or enter the code.`);
    } catch (err: unknown) {
      onError?.(err instanceof Error ? err.message : 'Failed to generate Wallet QR code.');
    } finally {
      setCreatingQr(false);
    }
  };

  // Live countdown timer for active Receive QR
  useEffect(() => {
    if (!activeReceiveReq || activeReceiveReq.status !== 'pending') {
      setSecondsLeft(0);
      return;
    }
    const tick = () => {
      const secs = Math.max(0, Math.ceil((activeReceiveReq.expiresAtMs - Date.now()) / 1000));
      setSecondsLeft(secs);
      if (secs === 0) {
        setActiveReceiveReq((prev) => (prev && prev.status === 'pending' ? { ...prev, status: 'expired' } : prev));
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [activeReceiveReq]);

  // Poll server every 3 seconds while Receive QR is pending so receiver gets instant confirmation
  useEffect(() => {
    if (!activeReceiveReq || activeReceiveReq.status !== 'pending') return;
    let cancelled = false;

    const pollStatus = async () => {
      try {
        const res = await fetch(
          `/api/choy/payment-terminal/wallet-qr/${encodeURIComponent(activeReceiveReq.code)}`,
          {
            credentials: 'include',
            headers: getAuthHeaders(),
          }
        );
        if (!res.ok || cancelled) return;
        const data = await res.json().catch(() => ({}));
        if (cancelled || !data.request) return;
        const updated: WalletQrRequestDTO = data.request;
        if (updated.status !== activeReceiveReq.status) {
          setActiveReceiveReq(updated);
          if (updated.status === 'paid') {
            if (data.ownDashboard && onOwnDashboardUpdated) {
              onOwnDashboardUpdated(data.ownDashboard);
            }
            onNotify?.(
              `Received ${formatWalletValue(
                updated.paidAmount || updated.amount,
                updated.walletType
              )} from ${updated.payerName || 'a user'} via App Wallet QR!`
            );
          }
        }
      } catch {
        // Ignore transient poll errors
      }
    };

    const interval = window.setInterval(() => {
      void pollStatus();
    }, 3000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [activeReceiveReq, getAuthHeaders, onOwnDashboardUpdated, onNotify]);

  const handleDownloadQrPng = () => {
    if (!activeReceiveReq || !receiveQrDataUrl) return;
    const link = document.createElement('a');
    link.href = receiveQrDataUrl;
    link.download = `ChoyWalletQR-${activeReceiveReq.code}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Lookup a Wallet QR code to pay
  const handleLookupWalletQr = useCallback(
    async (rawCodeInput?: string) => {
      const candidate = extractWalletQrCode(rawCodeInput ?? lookupInput);
      setLookupError(null);
      setPaidReceipt(null);
      if (!candidate) {
        setLookupError('Enter or paste a Wallet QR code (e.g. WQR-XXXXXXXX) or payment link.');
        return;
      }

      setLookingUp(true);
      try {
        const res = await fetch(
          `/api/choy/payment-terminal/wallet-qr/${encodeURIComponent(candidate)}`,
          {
            credentials: 'include',
            headers: getAuthHeaders(),
          }
        );
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.request) {
          setTargetReq(null);
          throw new Error(data.error || 'Wallet QR request not found.');
        }
        const fetched: WalletQrRequestDTO = data.request;
        setTargetReq(fetched);
        setTargetIsSelf(Boolean(data.isSelf) || fetched.recipientUserId === currentUser.id);
        setLookupInput(fetched.code);
        if (fetched.amountMode === 'open') {
          setOpenPayAmount('');
        } else {
          setOpenPayAmount(String(fetched.amount));
        }
      } catch (err: unknown) {
        setLookupError(err instanceof Error ? err.message : 'Unable to look up Wallet QR code.');
      } finally {
        setLookingUp(false);
      }
    },
    [lookupInput, getAuthHeaders, currentUser.id]
  );

  // Auto-load when opened via scanned QR link (?wallet_qr=WQR-...)
  useEffect(() => {
    if (!initialPayCode) return;
    setSubMode('pay');
    setScannerOpen(false);
    setLookupInput(initialPayCode);
    void handleLookupWalletQr(initialPayCode);
    onClearInitialPayCode?.();
  }, [initialPayCode, handleLookupWalletQr, onClearInitialPayCode]);

  // Open live camera scanner immediately when triggered from PaymentTerminalPanel top bar
  useEffect(() => {
    if (openScannerSignal <= 0) return;
    setSubMode('pay');
    setPaidReceipt(null);
    setLookupError(null);
    setScannerOpen(true);
  }, [openScannerSignal]);

  const handleCameraDetected = useCallback(
    (code: string) => {
      setScannerOpen(false);
      setLookupInput(code);
      setLookupError(null);
      onNotify?.(`Scanned Wallet QR ${code} — loading payment details...`);
      void handleLookupWalletQr(code);
    },
    [handleLookupWalletQr, onNotify]
  );

  const effectivePayAmount = useMemo(() => {
    if (!targetReq) return 0;
    if (targetReq.amountMode === 'fixed') return targetReq.amount;
    const n = Math.round(Number(openPayAmount) * 100) / 100;
    return Number.isFinite(n) && n > 0 ? n : 0;
  }, [targetReq, openPayAmount]);

  const payerAvailableBalance = useMemo(() => {
    if (!targetReq) return Number(dashboard.walletBalance || 0);
    return targetReq.walletType === 'choy_wallet'
      ? Number(dashboard.choyWalletBalance || 0)
      : Number(dashboard.walletBalance || 0);
  }, [targetReq, dashboard.walletBalance, dashboard.choyWalletBalance]);

  const hasSufficientBalance = effectivePayAmount > 0 && payerAvailableBalance >= effectivePayAmount;

  const handleConfirmWalletPay = async () => {
    if (!targetReq || paying) return;
    setLookupError(null);
    if (targetIsSelf) {
      setLookupError('You cannot pay your own Wallet QR code.');
      return;
    }
    if (targetReq.status !== 'pending') {
      setLookupError('This Wallet QR code is no longer active.');
      return;
    }
    if (effectivePayAmount < 1 || effectivePayAmount > 100000) {
      setLookupError(
        targetReq.walletType === 'choy_wallet'
          ? 'Enter a valid CHOY Coin amount between 1 and 100,000.'
          : 'Enter a valid amount between ₱1.00 and ₱100,000.00.'
      );
      return;
    }
    if (!hasSufficientBalance) {
      setLookupError(
        `Insufficient ${targetReq.walletType === 'choy_wallet' ? 'CHOY Wallet' : 'Cash Wallet'} balance.`
      );
      return;
    }

    setPaying(true);
    try {
      const res = await fetch(
        `/api/choy/payment-terminal/wallet-qr/${encodeURIComponent(targetReq.code)}/pay`,
        {
          method: 'POST',
          credentials: 'include',
          headers: getAuthHeaders(true),
          body: JSON.stringify({
            amount: effectivePayAmount,
          }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Wallet QR payment failed.');
      }
      if (data.userDashboard && onOwnDashboardUpdated) {
        onOwnDashboardUpdated(data.userDashboard);
      }
      const settled: WalletQrRequestDTO = data.request || targetReq;
      setTargetReq(settled);
      setPaidReceipt({
        code: settled.code,
        recipientName: settled.recipientName,
        amount: settled.paidAmount || effectivePayAmount,
        walletType: settled.walletType,
        txId: data.txId || settled.txId || '',
        paidAt: settled.paidAt || new Date().toISOString(),
        note: settled.note,
      });
      onNotify?.(
        `Paid ${formatWalletValue(
          settled.paidAmount || effectivePayAmount,
          settled.walletType
        )} to ${settled.recipientName} from your App Wallet!`
      );
    } catch (err: unknown) {
      setLookupError(err instanceof Error ? err.message : 'Failed to complete payment.');
    } finally {
      setPaying(false);
    }
  };

  const presets = walletType === 'choy_wallet' ? CHOY_PRESETS : CASH_PRESETS;

  return (
    <div className="space-y-5">
      {/* Sub-mode Switcher: Receive via Wallet QR | Pay a Wallet QR */}
      <div className="rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
            <QrCode className="w-5 h-5 text-blue-600 dark:text-sky-400 shrink-0" />
            Direct App Wallet QR Payments
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
            Accept instant wallet-to-wallet payments from other Choy Chat users by QR code, or pay another member&apos;s QR code directly.
          </p>
        </div>

        <div
          role="group"
          aria-label="Wallet QR mode"
          className="inline-flex items-center p-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-950/80 self-start sm:self-center shrink-0"
        >
          <button
            type="button"
            onClick={() => {
              setScannerOpen(false);
              setSubMode('receive');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
              subMode === 'receive'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-sky-400'
            }`}
          >
            <QrCode className="w-3.5 h-3.5 shrink-0" />
            Receive QR
          </button>
          <button
            type="button"
            onClick={() => setSubMode('pay')}
            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
              subMode === 'pay'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-sky-400'
            }`}
          >
            <ScanLine className="w-3.5 h-3.5 shrink-0" />
            Scan &amp; Pay QR
          </button>
        </div>
      </div>

      {/* ========================================================
          SUB-MODE 1: RECEIVE PAYMENTS VIA APP WALLET QR
         ======================================================== */}
      {subMode === 'receive' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: QR Configuration Form */}
          <form
            onSubmit={handleGenerateReceiveQr}
            className="lg:col-span-6 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 p-5 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-blue-600 dark:text-sky-400">
                  Accept Payment Into Your Wallet
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  Recipient: <strong className="text-slate-900 dark:text-white">{currentUser.name}</strong>
                </div>
              </div>
              <div className="text-right text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300">
                <div>Cash: {formatWalletValue(dashboard.walletBalance, 'wallet')}</div>
                <div>CHOY: {formatWalletValue(dashboard.choyWalletBalance, 'choy_wallet')}</div>
              </div>
            </div>

            {/* Wallet Type Selector */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                Receiving App Wallet
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setWalletType('wallet')}
                  className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition ${
                    walletType === 'wallet'
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-sky-200 shadow-xs'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      walletType === 'wallet'
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Wallet className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold truncate">Cash Wallet</div>
                    <div className="text-[11px] opacity-75 truncate">PHP (₱)</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setWalletType('choy_wallet')}
                  className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition ${
                    walletType === 'choy_wallet'
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 shadow-xs'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      walletType === 'choy_wallet'
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Coins className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold truncate">CHOY Wallet</div>
                    <div className="text-[11px] opacity-75 truncate">CHOY Coins</div>
                  </div>
                </button>
              </div>
            </div>

            {/* Fixed vs Open Amount Toggle */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                Amount Type
              </label>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setAmountMode('fixed')}
                  className={`py-2 px-3 rounded-lg text-xs font-extrabold transition whitespace-nowrap ${
                    amountMode === 'fixed'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Fixed Amount
                </button>
                <button
                  type="button"
                  onClick={() => setAmountMode('open')}
                  className={`py-2 px-3 rounded-lg text-xs font-extrabold transition whitespace-nowrap ${
                    amountMode === 'open'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Open (Payer Enters)
                </button>
              </div>
            </div>

            {/* Amount Input & Presets */}
            {amountMode === 'fixed' && (
              <div className="space-y-2.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Amount to Request ({walletType === 'choy_wallet' ? 'CHOY' : '₱ PHP'})
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono font-black text-base text-blue-600 dark:text-sky-400">
                    {walletType === 'choy_wallet' ? 'C' : '₱'}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    step="0.01"
                    required
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    placeholder="0.00"
                    className="w-full pl-9 pr-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono tabular-nums text-xl font-black text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  />
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                  {presets.map((val) => {
                    const selected = Number(amountInput) === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setAmountInput(String(val))}
                        className={`py-1.5 px-2 rounded-lg text-xs font-mono font-bold tabular-nums border transition ${
                          selected
                            ? 'bg-blue-600 border-blue-500 text-white shadow-xs'
                            : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400'
                        }`}
                      >
                        {walletType === 'choy_wallet' ? val : `₱${val}`}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Optional Note / Label */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                Payment Memo / Order Label (Optional)
              </label>
              <input
                type="text"
                maxLength={120}
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="e.g., Order #108, Counter Pay, Shared Bill"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>

            <button
              type="submit"
              disabled={creatingQr}
              className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.99] text-white text-xs sm:text-sm font-extrabold shadow-md inline-flex items-center justify-center gap-2 transition disabled:opacity-60 whitespace-nowrap"
            >
              {creatingQr ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Generating Wallet QR...
                </>
              ) : (
                <>
                  <QrCode className="w-4 h-4 shrink-0" />
                  {activeReceiveReq ? 'Generate New Wallet QR' : 'Generate Wallet Payment QR'}
                </>
              )}
            </button>
          </form>

          {/* Right: Live Scannable QR Preview & Live Status */}
          <div className="lg:col-span-6 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 p-5 shadow-sm">
            {!activeReceiveReq ? (
              <div className="py-12 px-4 text-center space-y-3">
                <div className="w-16 h-16 rounded-2xl bg-blue-600/10 dark:bg-sky-500/15 text-blue-600 dark:text-sky-400 flex items-center justify-center mx-auto">
                  <QrCode className="w-8 h-8" />
                </div>
                <div className="text-sm font-black text-slate-900 dark:text-white">
                  Ready to Accept App Wallet Payments
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 max-w-sm mx-auto leading-relaxed">
                  Choose Cash Wallet or CHOY Wallet, set a fixed or open amount, and tap{' '}
                  <strong>Generate Wallet Payment QR</strong>. Other users can scan the QR or enter the code to pay you instantly with zero manual verification wait.
                </p>
              </div>
            ) : activeReceiveReq.status === 'paid' ? (
              <div className="py-8 px-4 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-blue-600 text-white flex items-center justify-center mx-auto shadow-lg">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-blue-600 dark:text-sky-400">
                    App Wallet Payment Received
                  </div>
                  <div className="font-mono tabular-nums text-3xl font-black text-slate-900 dark:text-white mt-1">
                    {formatWalletValue(
                      activeReceiveReq.paidAmount || activeReceiveReq.amount,
                      activeReceiveReq.walletType
                    )}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                    Paid by <strong className="text-slate-900 dark:text-white">{activeReceiveReq.payerName}</strong> · Credited directly to your{' '}
                    {activeReceiveReq.walletType === 'choy_wallet' ? 'CHOY Wallet' : 'Cash Wallet'}.
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 p-3.5 text-xs space-y-1.5 text-left">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">QR Code</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white">{activeReceiveReq.code}</span>
                  </div>
                  {activeReceiveReq.txId && (
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">Transaction ID</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">{activeReceiveReq.txId}</span>
                    </div>
                  )}
                  {activeReceiveReq.note && (
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500 dark:text-slate-400">Memo</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{activeReceiveReq.note}</span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => void handleGenerateReceiveQr()}
                  className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow transition"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Create Another Payment QR
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2 pb-3 border-b border-dashed border-slate-200 dark:border-slate-800">
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-sky-400">
                      Pay {activeReceiveReq.recipientName}
                    </div>
                    <div className="font-mono tabular-nums text-2xl font-black text-slate-900 dark:text-white mt-0.5">
                      {activeReceiveReq.amountMode === 'fixed'
                        ? formatWalletValue(activeReceiveReq.amount, activeReceiveReq.walletType)
                        : `Open ${activeReceiveReq.walletType === 'choy_wallet' ? 'CHOY' : 'PHP'} Amount`}
                    </div>
                    {activeReceiveReq.note && (
                      <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        {activeReceiveReq.note}
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      {activeReceiveReq.walletType === 'choy_wallet' ? 'CHOY Wallet' : 'Cash Wallet'}
                    </div>
                    <div className="font-mono text-xs font-black text-slate-900 dark:text-white mt-0.5">
                      {activeReceiveReq.code}
                    </div>
                  </div>
                </div>

                {/* Scannable QR Image */}
                <div className="flex flex-col items-center">
                  <div className="relative p-3.5 rounded-2xl bg-white border-2 border-blue-500/35 shadow-md">
                    <img
                      src={receiveQrDataUrl}
                      alt={`App Wallet Payment QR ${activeReceiveReq.code}`}
                      className={`w-52 h-52 sm:w-60 sm:h-60 object-contain ${
                        activeReceiveReq.status === 'expired' ? 'opacity-25 blur-[1px]' : ''
                      }`}
                    />
                    {activeReceiveReq.status === 'expired' && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center">
                        <span className="text-xs font-black uppercase text-rose-700 bg-white/95 px-3 py-1 rounded-lg border border-rose-300 shadow">
                          QR Expired
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleGenerateReceiveQr()}
                          className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Refresh QR
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Countdown & Live Listening Status */}
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs">
                    {activeReceiveReq.status === 'pending' ? (
                      <>
                        <span className="inline-flex items-center gap-1.5 font-semibold text-blue-600 dark:text-sky-400">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          Waiting for wallet payment...
                        </span>
                        <span aria-hidden="true" className="text-slate-400">·</span>
                        <span
                          className={`inline-flex items-center gap-1 font-mono tabular-nums ${
                            secondsLeft <= 60
                              ? 'font-bold text-rose-600 dark:text-rose-400'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5" />
                          {String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:
                          {String(secondsLeft % 60).padStart(2, '0')}
                        </span>
                      </>
                    ) : (
                      <span className="font-bold text-rose-600 dark:text-rose-400">
                        This QR code has expired. Generate a fresh QR to accept payment.
                      </span>
                    )}
                  </div>
                </div>

                {/* Action Utility Buttons */}
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopy('wqr_code', activeReceiveReq.code)}
                    className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 hover:border-blue-500 transition whitespace-nowrap shrink-0"
                  >
                    {copiedKey === 'wqr_code' ? (
                      <Check className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedKey === 'wqr_code' ? 'Code Copied' : `Copy ${activeReceiveReq.code}`}
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCopy('wqr_link', receiveQrLink)}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 hover:border-blue-500 transition whitespace-nowrap shrink-0"
                    >
                      {copiedKey === 'wqr_link' ? (
                        <Check className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedKey === 'wqr_link' ? 'Link Copied' : 'Copy Link'}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadQrPng}
                      className="px-3 py-2 rounded-xl bg-slate-900 dark:bg-sky-500 hover:bg-slate-800 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Save PNG
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================
          SUB-MODE 2: PAY ANOTHER USER'S WALLET QR CODE
         ======================================================== */}
      {subMode === 'pay' && (
        <div className="max-w-2xl mx-auto space-y-4">
          {/* Camera QR Scanner Card (Live Viewfinder or One-Tap Launcher) */}
          {scannerOpen ? (
            <WalletQrCameraScanner
              onDetected={handleCameraDetected}
              onClose={() => setScannerOpen(false)}
            />
          ) : (
            <div className="rounded-2xl bg-gradient-to-br from-[#0F2454] via-[#1E3A8A] to-[#2563EB] text-white p-5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                  <Camera className="w-5 h-5 text-sky-200" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-black tracking-tight">
                    Scan Member Wallet QR with Camera
                  </div>
                  <p className="text-xs text-sky-100/90 mt-0.5 leading-relaxed">
                    Point your camera at another user&apos;s App Wallet QR code (or pick a QR screenshot) to prefill the transfer instantly.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLookupError(null);
                  setPaidReceipt(null);
                  setScannerOpen(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-sky-50 text-[#1E3A8A] text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.98] whitespace-nowrap shrink-0"
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>Open QR Scanner</span>
              </button>
            </div>
          )}

          {/* Manual Code / Link Lookup Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleLookupWalletQr();
            }}
            className="rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 p-5 shadow-sm space-y-3"
          >
            <div className="text-xs font-extrabold uppercase tracking-wider text-blue-600 dark:text-sky-400">
              Or Enter / Paste Wallet QR Code
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="e.g., WQR-8F3K9A2M or scanned payment link"
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              <button
                type="submit"
                disabled={lookingUp}
                className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {lookingUp ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ArrowRight className="w-4 h-4" />
                )}
                Load Payment
              </button>
            </div>
            {lookupError && (
              <div className="rounded-xl border border-rose-300 dark:border-rose-700/70 bg-rose-50 dark:bg-rose-950/50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{lookupError}</span>
              </div>
            )}
          </form>

          {/* Payment Confirmation Card or Completed Receipt */}
          {paidReceipt ? (
            <div className="rounded-2xl bg-white dark:bg-slate-900/90 border border-blue-500/40 p-6 shadow-md text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-blue-600 text-white flex items-center justify-center mx-auto shadow-lg">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-blue-600 dark:text-sky-400">
                  Instant App Wallet Payment Sent
                </div>
                <div className="font-mono tabular-nums text-3xl font-black text-slate-900 dark:text-white mt-1">
                  {formatWalletValue(paidReceipt.amount, paidReceipt.walletType)}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                  Sent directly to <strong className="text-slate-900 dark:text-white">{paidReceipt.recipientName}</strong>
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 p-3.5 text-xs space-y-1.5 text-left">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">QR Code</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{paidReceipt.code}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Transaction ID</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{paidReceipt.txId}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Paid At</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {new Date(paidReceipt.paidAt).toLocaleString()}
                  </span>
                </div>
                {paidReceipt.note && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Memo</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{paidReceipt.note}</span>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPaidReceipt(null);
                    setTargetReq(null);
                    setLookupInput('');
                    setScannerOpen(true);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow transition whitespace-nowrap"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Scan Another QR
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaidReceipt(null);
                    setTargetReq(null);
                    setLookupInput('');
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-extrabold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition whitespace-nowrap"
                >
                  Enter Code Manually
                </button>
              </div>
            </div>
          ) : targetReq ? (
            <div className="rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 p-5 shadow-md space-y-4">
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-sky-400">
                    Confirm App Wallet Transfer
                  </div>
                  <div className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                    {targetReq.recipientName}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    {targetReq.code} · {targetReq.walletType === 'choy_wallet' ? 'CHOY Wallet' : 'Cash Wallet'}
                  </div>
                </div>
                <span
                  className={`text-[11px] font-extrabold uppercase ${
                    targetReq.status === 'pending'
                      ? 'text-blue-600 dark:text-sky-400'
                      : targetReq.status === 'paid'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {targetReq.status}
                </span>
              </div>

              {targetReq.note && (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-200">
                  <span className="font-bold text-slate-500 dark:text-slate-400">Memo: </span>
                  {targetReq.note}
                </div>
              )}

              {/* Fixed or Open Amount Display */}
              {targetReq.amountMode === 'fixed' ? (
                <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 p-4 text-center">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-sky-300">
                    Requested Amount
                  </div>
                  <div className="font-mono tabular-nums text-3xl font-black text-slate-900 dark:text-white mt-1">
                    {formatWalletValue(targetReq.amount, targetReq.walletType)}
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    Enter Amount to Pay ({targetReq.walletType === 'choy_wallet' ? 'CHOY' : '₱ PHP'})
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    step="0.01"
                    value={openPayAmount}
                    onChange={(e) => setOpenPayAmount(e.target.value)}
                    placeholder="Enter amount"
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono tabular-nums text-xl font-black text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  />
                </div>
              )}

              {/* Payer Available Balance */}
              <div className="flex items-center justify-between text-xs px-1">
                <span className="text-slate-600 dark:text-slate-400">
                  Your {targetReq.walletType === 'choy_wallet' ? 'CHOY Wallet' : 'Cash Wallet'} Balance
                </span>
                <span
                  className={`font-mono font-black tabular-nums ${
                    effectivePayAmount > 0 && !hasSufficientBalance
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-900 dark:text-white'
                  }`}
                >
                  {formatWalletValue(payerAvailableBalance, targetReq.walletType)}
                </span>
              </div>

              {targetIsSelf ? (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/35 px-3.5 py-2.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                  This is your own Wallet QR code. Share it with another user to receive payment.
                </div>
              ) : targetReq.status !== 'pending' ? (
                <div className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3.5 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {targetReq.status === 'paid'
                    ? 'This Wallet QR code has already been paid.'
                    : 'This Wallet QR code has expired. Ask the recipient for a fresh code.'}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={paying || !hasSufficientBalance}
                  onClick={() => void handleConfirmWalletPay()}
                  className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-extrabold shadow-md inline-flex items-center justify-center gap-2 transition disabled:opacity-50 whitespace-nowrap"
                >
                  {paying ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Processing Instant Wallet Payment...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 shrink-0" />
                      {effectivePayAmount > 0
                        ? `Pay ${formatWalletValue(effectivePayAmount, targetReq.walletType)} Now`
                        : 'Enter Amount to Pay'}
                    </>
                  )}
                </button>
              )}

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0" />
                Instant server-verified wallet transfer · Zero processing delay
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
};
