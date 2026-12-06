import React, { useCallback, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Coins,
  Loader2,
  QrCode,
  Send,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import type { UserDashboardData } from './UserDashboardPanels';
import type { WalletQrRequestDTO } from './WalletQrPaymentSection';
import { WalletQrCameraScanner, parseStrictWalletQrPayload } from './WalletQrCameraScanner';

interface WalletQrVisualScannerViewProps {
  currentUser: {
    id: string;
    name: string;
    phone?: string;
    role: 'admin' | 'member';
  };
  dashboard: UserDashboardData;
  getAuthHeaders: (includeJson?: boolean) => Record<string, string>;
  onOwnDashboardUpdated?: (next: UserDashboardData) => void;
  onOpenReceiveQr: () => void;
  onNotify?: (msg: string) => void;
}

function formatWalletValue(amount: number, walletType: 'wallet' | 'choy_wallet'): string {
  if (walletType === 'choy_wallet') {
    return `${Number(amount || 0).toLocaleString('en-PH', { maximumFractionDigits: 2 })} CHOY`;
  }
  return `₱${Number(amount || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const WalletQrVisualScannerView: React.FC<WalletQrVisualScannerViewProps> = ({
  currentUser,
  dashboard,
  getAuthHeaders,
  onOwnDashboardUpdated,
  onOpenReceiveQr,
  onNotify,
}) => {
  const [rescanSignal, setRescanSignal] = useState(0);
  const [manualInput, setManualInput] = useState('');
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [targetReq, setTargetReq] = useState<WalletQrRequestDTO | null>(null);
  const [targetIsSelf, setTargetIsSelf] = useState(false);
  const [openPayAmount, setOpenPayAmount] = useState('');
  const [paying, setPaying] = useState(false);
  const [paidReceipt, setPaidReceipt] = useState<{
    code: string;
    recipientName: string;
    amount: number;
    walletType: 'wallet' | 'choy_wallet';
    txId: string;
    paidAt: string;
    note?: string;
  } | null>(null);

  const lookupCode = useCallback(
    async (rawInput: string) => {
      const code = parseStrictWalletQrPayload(rawInput);
      setLookupError(null);
      setPaidReceipt(null);
      if (!code) {
        setLookupError('Enter a valid Choy Chat Wallet QR code (e.g. WQR-8F3K9A2M) or payment link.');
        return;
      }

      setLookingUp(true);
      try {
        const res = await fetch(
          `/api/choy/payment-terminal/wallet-qr/${encodeURIComponent(code)}`,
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
        setManualInput(fetched.code);
        setOpenPayAmount(fetched.amountMode === 'open' ? '' : String(fetched.amount));
      } catch (err: unknown) {
        setLookupError(err instanceof Error ? err.message : 'Unable to look up Wallet QR code.');
      } finally {
        setLookingUp(false);
      }
    },
    [currentUser.id, getAuthHeaders]
  );

  const handleCameraDetected = useCallback(
    (code: string) => {
      setManualInput(code);
      onNotify?.(`Scanned Wallet QR ${code} — verifying recipient details...`);
      void lookupCode(code);
    },
    [lookupCode, onNotify]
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

  const handleConfirmPay = async () => {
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
          body: JSON.stringify({ amount: effectivePayAmount }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Wallet QR transfer failed.');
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
        )} to ${settled.recipientName}!`
      );
    } catch (err: unknown) {
      setLookupError(err instanceof Error ? err.message : 'Failed to complete wallet transfer.');
    } finally {
      setPaying(false);
    }
  };

  const handleScanNext = () => {
    setPaidReceipt(null);
    setTargetReq(null);
    setLookupError(null);
    setManualInput('');
    setRescanSignal((n) => n + 1);
  };

  return (
    <div className="space-y-4">
      {/* Header Strip */}
      <div className="rounded-2xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-slate-800 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#2563EB] to-[#1E3A8A] text-white flex items-center justify-center shrink-0 shadow-sm">
            <Camera className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-black text-slate-950 dark:text-white tracking-tight">
              Scan User Wallet QR
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Point the live camera preview at another member&apos;s Wallet QR code for an instant Cash or CHOY transfer.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenReceiveQr}
          className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:border-[#2563EB] text-xs font-bold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 self-start sm:self-center"
        >
          <QrCode className="w-3.5 h-3.5 text-[#2563EB] dark:text-sky-400 shrink-0" />
          <span>Show My Receive QR</span>
        </button>
      </div>

      {/* Main 2-Column Visual Scanner Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Live Camera Preview Area */}
        <div className="lg:col-span-7">
          <WalletQrCameraScanner
            keepPreviewAfterDetect
            rescanSignal={rescanSignal}
            onDetected={handleCameraDetected}
          />
        </div>

        {/* Right: Scanned Recipient & Instant Transfer Confirmation */}
        <div className="lg:col-span-5 space-y-4">
          {/* Live Balance Reference Bar */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-slate-800 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                <Wallet className="w-3.5 h-3.5 text-[#2563EB] dark:text-sky-400 shrink-0" />
                <span>Cash Wallet</span>
              </div>
              <div className="font-mono tabular-nums text-sm font-black text-slate-950 dark:text-white mt-1">
                {formatWalletValue(dashboard.walletBalance, 'wallet')}
              </div>
            </div>
            <div className="rounded-xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-slate-800 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                <Coins className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>CHOY Wallet</span>
              </div>
              <div className="font-mono tabular-nums text-sm font-black text-slate-950 dark:text-white mt-1">
                {formatWalletValue(dashboard.choyWalletBalance, 'choy_wallet')}
              </div>
            </div>
          </div>

          {/* Transfer Result / Active Scanned Recipient / Waiting State */}
          {paidReceipt ? (
            <div className="rounded-2xl bg-white dark:bg-[#0A1124] border border-blue-500/40 p-5 shadow-md text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#2563EB] text-white flex items-center justify-center mx-auto shadow-lg">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#2563EB] dark:text-sky-400">
                  Wallet Transfer Completed
                </div>
                <div className="font-mono tabular-nums text-2xl font-black text-slate-950 dark:text-white mt-1">
                  {formatWalletValue(paidReceipt.amount, paidReceipt.walletType)}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  Sent to <strong className="text-slate-950 dark:text-white">{paidReceipt.recipientName}</strong>
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3 text-xs space-y-1.5 text-left">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">QR Code</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{paidReceipt.code}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500 dark:text-slate-400">Reference</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{paidReceipt.txId}</span>
                </div>
                {paidReceipt.note && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Memo</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{paidReceipt.note}</span>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={handleScanNext}
                className="w-full py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow transition whitespace-nowrap"
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span>Scan Next Wallet QR</span>
              </button>
            </div>
          ) : targetReq ? (
            <div className="rounded-2xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-slate-800 p-5 shadow-md space-y-4">
              <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="min-w-0">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#2563EB] dark:text-sky-400">
                    Scanned Recipient
                  </div>
                  <div className="text-lg font-black text-slate-950 dark:text-white truncate mt-0.5">
                    {targetReq.recipientName}
                  </div>
                  <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {targetReq.code} · {targetReq.walletType === 'choy_wallet' ? 'CHOY Wallet' : 'Cash Wallet'}
                  </div>
                </div>
                <span
                  className={`text-[11px] font-extrabold uppercase shrink-0 ${
                    targetReq.status === 'pending'
                      ? 'text-[#2563EB] dark:text-sky-400'
                      : targetReq.status === 'paid'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {targetReq.status}
                </span>
              </div>

              {targetReq.note && (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs text-slate-700 dark:text-slate-200">
                  <span className="font-bold text-slate-500 dark:text-slate-400">Memo: </span>
                  {targetReq.note}
                </div>
              )}

              {targetReq.amountMode === 'fixed' ? (
                <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/60 p-3.5 text-center">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-sky-300">
                    Amount Due
                  </div>
                  <div className="font-mono tabular-nums text-2xl font-black text-slate-950 dark:text-white mt-0.5">
                    {formatWalletValue(targetReq.amount, targetReq.walletType)}
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                    Enter Transfer Amount ({targetReq.walletType === 'choy_wallet' ? 'CHOY' : '₱ PHP'})
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    step="0.01"
                    value={openPayAmount}
                    onChange={(e) => setOpenPayAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono tabular-nums text-lg font-black text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/40"
                  />
                </div>
              )}

              {targetIsSelf ? (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/35 px-3 py-2.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                  This is your own Wallet QR code. Ask another member to scan it instead.
                </div>
              ) : targetReq.status !== 'pending' ? (
                <div className="rounded-xl bg-slate-100 dark:bg-slate-800 px-3 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {targetReq.status === 'paid'
                    ? 'This Wallet QR has already been paid.'
                    : 'This Wallet QR has expired. Ask the recipient to generate a fresh QR.'}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={paying || !hasSufficientBalance}
                  onClick={() => void handleConfirmPay()}
                  className="w-full py-3 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-extrabold shadow-md inline-flex items-center justify-center gap-2 transition disabled:opacity-50 whitespace-nowrap"
                >
                  {paying ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending Transfer...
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

              <button
                type="button"
                onClick={handleScanNext}
                className="w-full py-2 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition"
              >
                Clear &amp; Scan Another QR
              </button>
            </div>
          ) : (
            <div className="rounded-2xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
              <div className="space-y-1.5">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#2563EB] dark:text-sky-400">
                  Waiting for Wallet QR
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Hold another user&apos;s Choy Chat Wallet QR code inside the camera preview frame on the left. Once detected, recipient details load here automatically.
                </p>
              </div>

              {/* Quick Manual Fallback Code Entry */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void lookupCode(manualInput);
                }}
                className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2"
              >
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Or Enter Code Manually
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={manualInput}
                    onChange={(e) => setManualInput(e.target.value)}
                    placeholder="WQR-8F3K9A2M"
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 font-mono text-xs text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/40"
                  />
                  <button
                    type="submit"
                    disabled={lookingUp || !manualInput.trim()}
                    className="px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold inline-flex items-center gap-1 transition disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    {lookingUp ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ArrowRight className="w-3.5 h-3.5" />}
                    <span>Load</span>
                  </button>
                </div>
              </form>

              <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB] dark:text-sky-400 shrink-0" />
                <span>Server-verified recipient lookup before any funds move</span>
              </div>
            </div>
          )}

          {lookupError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-300 dark:border-rose-700/70 bg-rose-50 dark:bg-rose-950/60 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:text-rose-200 flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{lookupError}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
