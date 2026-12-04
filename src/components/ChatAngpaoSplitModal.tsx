import React, { useState } from 'react';
import { Gift, Split, Sparkles, Check, Users, X, Coins, Wallet } from 'lucide-react';

export interface ChatAngpaoData {
  id: string;
  roomId: string;
  creatorId: string;
  creatorName: string;
  currency: 'wallet' | 'choy_wallet';
  totalAmount: number;
  remainingAmount: number;
  maxClaims: number;
  splitMode: 'lucky' | 'equal';
  note: string;
  claims: Array<{ userId: string; userName: string; amount: number; claimedAt: string }>;
  status: 'active' | 'claimed_out';
  createdAt: string;
}

export interface ChatSplitBillData {
  id: string;
  roomId: string;
  creatorId: string;
  creatorName: string;
  title: string;
  note?: string;
  currency: 'wallet' | 'choy_wallet';
  totalAmount: number;
  perPersonAmount: number;
  participantCount: number;
  payments: Array<{ userId: string; userName: string; amount: number; paidAt: string }>;
  status: 'open' | 'settled';
  createdAt: string;
}

interface ChatAngpaoSplitModalProps {
  open: boolean;
  initialMode?: 'angpao' | 'split';
  roomLabel: string;
  roomId: string;
  walletBalance: number;
  choyWalletBalance: number;
  onClose: () => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  apiFetch: (url: string, opts?: any) => Promise<any>;
  onCreated: (payload: {
    angpao?: ChatAngpaoData;
    splitBill?: ChatSplitBillData;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    userDashboard?: any;
    feedback: string;
  }) => void;
}

export function ChatAngpaoSplitModal({
  open,
  initialMode = 'angpao',
  roomLabel,
  roomId,
  walletBalance,
  choyWalletBalance,
  onClose,
  apiFetch,
  onCreated,
}: ChatAngpaoSplitModalProps) {
  const [mode, setMode] = useState<'angpao' | 'split'>(initialMode);
  const [currency, setCurrency] = useState<'choy_wallet' | 'wallet'>('choy_wallet');
  const [totalAmount, setTotalAmount] = useState<string>('100');
  const [maxClaims, setMaxClaims] = useState<string>('5');
  const [splitMode, setSplitMode] = useState<'lucky' | 'equal'>('lucky');
  const [note, setNote] = useState<string>('Pa-angpao sa barkada!');
  const [splitTitle, setSplitTitle] = useState<string>('Barkada Food / Drinks');
  const [participantCount, setParticipantCount] = useState<string>('4');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const parsedTotal = Number(totalAmount) || 0;
  const parsedCount = Math.max(2, Math.min(30, Math.floor(Number(participantCount) || 2)));
  const perPerson = parsedTotal > 0 ? Math.max(1, Math.round((parsedTotal / parsedCount) * 100) / 100) : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'angpao') {
        const res = await apiFetch('/api/choy/angpao', {
          method: 'POST',
          body: JSON.stringify({
            roomId,
            currency,
            totalAmount: Number(totalAmount),
            maxClaims: Number(maxClaims),
            splitMode,
            note: note.trim(),
          }),
        });
        onCreated({
          angpao: res.angpao,
          userDashboard: res.userDashboard,
          feedback: `Angpao sent to ${roomLabel}!`,
        });
      } else {
        const res = await apiFetch('/api/choy/split-bill', {
          method: 'POST',
          body: JSON.stringify({
            roomId,
            title: splitTitle.trim(),
            note: note.trim(),
            currency,
            totalAmount: Number(totalAmount),
            participantCount: parsedCount,
          }),
        });
        onCreated({
          splitBill: res.splitBill,
          feedback: `Split-Bill "${splitTitle.trim()}" posted in ${roomLabel}!`,
        });
      }
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        <div className="px-5 py-4 bg-gradient-to-r from-rose-600 via-amber-600 to-emerald-600 text-white flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-sm font-black tracking-tight truncate">
              {mode === 'angpao' ? 'Send Choy Angpao' : 'Split-Bill sa Group Chat'}
            </h3>
            <p className="text-[11px] text-white/90 truncate">Room: {roomLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => {
                setMode('angpao');
                setError(null);
              }}
              className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition ${
                mode === 'angpao'
                  ? 'bg-rose-600 text-white shadow'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700/60'
              }`}
            >
              <Gift className="w-3.5 h-3.5" />
              <span>Choy Angpao</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('split');
                setError(null);
              }}
              className={`py-2 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition ${
                mode === 'split'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-700/60'
              }`}
            >
              <Split className="w-3.5 h-3.5" />
              <span>Split-Bill</span>
            </button>
          </div>

          {/* Currency Selector */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setCurrency('choy_wallet')}
              className={`p-2.5 rounded-xl border text-left transition ${
                currency === 'choy_wallet'
                  ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/30 ring-1 ring-amber-500/40'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                <Coins className="w-3.5 h-3.5" />
                <span>Choy Coins</span>
              </div>
              <div className="text-xs font-black text-slate-900 dark:text-white mt-0.5 tabular-nums">
                {choyWalletBalance.toLocaleString()} CHOY
              </div>
            </button>
            <button
              type="button"
              onClick={() => setCurrency('wallet')}
              className={`p-2.5 rounded-xl border text-left transition ${
                currency === 'wallet'
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 ring-1 ring-emerald-500/40'
                  : 'border-slate-200 dark:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                <Wallet className="w-3.5 h-3.5" />
                <span>Cash Wallet (₱)</span>
              </div>
              <div className="text-xs font-black text-slate-900 dark:text-white mt-0.5 tabular-nums">
                ₱{walletBalance.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </button>
          </div>

          {mode === 'split' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                Bill Title
              </label>
              <input
                type="text"
                value={splitTitle}
                onChange={(e) => setSplitTitle(e.target.value)}
                maxLength={80}
                placeholder="e.g. Barkada Dinner / Groceries"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          )}

          {/* Amount + Quick chips */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                Total Amount ({currency === 'wallet' ? '₱' : 'CHOY'})
              </label>
              <div className="flex items-center gap-1">
                {['50', '100', '250', '500'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTotalAmount(preset)}
                    className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-[10px] font-bold text-slate-700 dark:text-slate-200 tabular-nums"
                  >
                    {currency === 'wallet' ? `₱${preset}` : preset}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="number"
              min="5"
              max={mode === 'angpao' ? 50000 : 100000}
              step="any"
              value={totalAmount}
              onChange={(e) => setTotalAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-black text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>

          {mode === 'angpao' ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Recipients (1–50)
                </label>
                <input
                  type="number"
                  min="1"
                  max="50"
                  value={maxClaims}
                  onChange={(e) => setMaxClaims(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Split Style
                </label>
                <select
                  value={splitMode}
                  onChange={(e) => setSplitMode(e.target.value === 'equal' ? 'equal' : 'lucky')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                >
                  <option value="lucky">Lucky Random</option>
                  <option value="equal">Equal Split</option>
                </select>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 p-3 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <label className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">
                  Total Barkada Splitting (incl. You)
                </label>
                <input
                  type="number"
                  min="2"
                  max="30"
                  value={participantCount}
                  onChange={(e) => setParticipantCount(e.target.value)}
                  className="w-20 px-2.5 py-1 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 text-xs font-black text-center tabular-nums"
                />
              </div>
              <div className="flex items-center justify-between text-xs font-bold text-emerald-800 dark:text-emerald-300">
                <span>Each member pays:</span>
                <span className="text-sm font-black tabular-nums">
                  {currency === 'wallet' ? `₱${perPerson.toFixed(2)}` : `${perPerson.toLocaleString()} CHOY`}
                </span>
              </div>
              <p className="text-[10px] text-emerald-700/80 dark:text-emerald-300/80">
                Collects {parsedCount - 1} member share{parsedCount - 1 > 1 ? 's' : ''} directly to your wallet.
              </p>
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              Message Note
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={100}
              placeholder="Optional greeting or memo..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
            />
          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold text-white shadow-md whitespace-nowrap shrink-0 disabled:opacity-50 ${
                mode === 'angpao'
                  ? 'bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400'
                  : 'bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400'
              }`}
            >
              {submitting
                ? 'Sending...'
                : mode === 'angpao'
                ? 'Drop Angpao in Chat'
                : 'Post Split-Bill'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ChatAngpaoCard({
  angpao,
  currentUserId,
  claiming,
  onClaim,
}: {
  angpao: ChatAngpaoData;
  currentUserId: string;
  claiming: boolean;
  onClaim: (id: string) => void;
}) {
  const myClaim = angpao.claims.find((c) => c.userId === currentUserId);
  const isFinished = angpao.status === 'claimed_out' || angpao.claims.length >= angpao.maxClaims || angpao.remainingAmount <= 0;
  const pct = Math.min(100, Math.round((angpao.claims.length / Math.max(1, angpao.maxClaims)) * 100));
  const unitLabel = (v: number) => (angpao.currency === 'wallet' ? `₱${v.toLocaleString('en-PH', { maximumFractionDigits: 2 })}` : `${v.toLocaleString()} CHOY`);

  return (
    <div className="w-64 sm:w-72 rounded-2xl overflow-hidden border border-amber-400/50 bg-gradient-to-br from-rose-700 via-red-700 to-amber-700 text-white shadow-lg">
      <div className="p-3.5 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shrink-0">
              <Gift className="w-4 h-4 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-200">
                Choy {angpao.splitMode === 'lucky' ? 'Lucky' : 'Equal'} Angpao
              </div>
              <div className="text-xs font-black truncate">{angpao.note}</div>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-md bg-black/25 text-[10px] font-extrabold text-amber-200 shrink-0 tabular-nums">
            {unitLabel(angpao.totalAmount)}
          </span>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] text-amber-100/90 font-semibold">
            <span>From {angpao.creatorName}</span>
            <span className="tabular-nums">
              {angpao.claims.length}/{angpao.maxClaims} claimed
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-black/25 overflow-hidden">
            <div className="h-full bg-amber-300 transition-all duration-300" style={{ width: `${pct}%` }} />
          </div>
        </div>

        {angpao.claims.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-0.5">
            {angpao.claims.slice(-4).map((c) => (
              <span
                key={c.userId}
                className="px-1.5 py-0.5 rounded-md bg-black/20 text-[10px] font-semibold text-amber-100 tabular-nums"
              >
                {c.userName.split(' ')[0]}: +{unitLabel(c.amount)}
              </span>
            ))}
          </div>
        )}

        {myClaim ? (
          <div className="w-full py-2 px-3 rounded-xl bg-emerald-500/25 border border-emerald-300/40 text-center text-xs font-extrabold text-emerald-100 flex items-center justify-center gap-1.5">
            <Check className="w-3.5 h-3.5" />
            <span>Claimed {unitLabel(myClaim.amount)}</span>
          </div>
        ) : isFinished ? (
          <div className="w-full py-2 px-3 rounded-xl bg-black/30 text-center text-xs font-bold text-amber-200/80">
            All Packets Claimed
          </div>
        ) : (
          <button
            type="button"
            disabled={claiming}
            onClick={() => onClaim(angpao.id)}
            className="w-full py-2 px-3 rounded-xl bg-amber-300 hover:bg-amber-200 text-rose-950 font-black text-xs shadow transition flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-60"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{claiming ? 'Opening...' : 'Open Angpao Now'}</span>
          </button>
        )}
      </div>
    </div>
  );
}

export function ChatSplitBillCard({
  splitBill,
  currentUserId,
  paying,
  onPay,
}: {
  splitBill: ChatSplitBillData;
  currentUserId: string;
  paying: boolean;
  onPay: (id: string) => void;
}) {
  const isHost = splitBill.creatorId === currentUserId;
  const myPaid = splitBill.payments.find((p) => p.userId === currentUserId);
  const maxMemberShares = Math.max(1, splitBill.participantCount - 1);
  const isSettled = splitBill.status === 'settled' || splitBill.payments.length >= maxMemberShares;
  const pct = Math.min(100, Math.round((splitBill.payments.length / maxMemberShares) * 100));
  const unitLabel = (v: number) => (splitBill.currency === 'wallet' ? `₱${v.toLocaleString('en-PH', { maximumFractionDigits: 2 })}` : `${v.toLocaleString()} CHOY`);

  return (
    <div className="w-64 sm:w-72 rounded-2xl overflow-hidden border border-emerald-500/40 bg-slate-900 text-white shadow-lg">
      <div className="p-3.5 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center shrink-0">
              <Split className="w-4 h-4 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                Group Split-Bill
              </div>
              <div className="text-xs font-black truncate">{splitBill.title}</div>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-[10px] font-extrabold text-emerald-300 shrink-0 tabular-nums">
            {unitLabel(splitBill.perPersonAmount)}/ea
          </span>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] text-slate-300 font-semibold">
            <span>Host: {splitBill.creatorName}</span>
            <span className="tabular-nums flex items-center gap-1">
              <Users className="w-3 h-3" />
              {splitBill.payments.length}/{maxMemberShares} shares paid
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div className="h-full bg-emerald-400 transition-all duration-300" style={{ width: `${pct}%` }} />
          </div>
        </div>

        {splitBill.payments.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {splitBill.payments.map((p) => (
              <span
                key={p.userId}
                className="px-1.5 py-0.5 rounded-md bg-emerald-950/80 border border-emerald-700/40 text-[10px] font-semibold text-emerald-200"
              >
                {p.userName.split(' ')[0]} ✓
              </span>
            ))}
          </div>
        )}

        {isHost ? (
          <div className="w-full py-1.5 px-3 rounded-xl bg-slate-800 text-center text-[11px] font-bold text-slate-300">
            {isSettled ? 'All Shares Collected ✓' : `Waiting for ${maxMemberShares - splitBill.payments.length} share(s)`}
          </div>
        ) : myPaid ? (
          <div className="w-full py-2 px-3 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-center text-xs font-extrabold text-emerald-300 flex items-center justify-center gap-1.5">
            <Check className="w-3.5 h-3.5" />
            <span>Paid {unitLabel(myPaid.amount)}</span>
          </div>
        ) : isSettled ? (
          <div className="w-full py-1.5 px-3 rounded-xl bg-slate-800 text-center text-[11px] font-bold text-slate-400">
            Bill Settled
          </div>
        ) : (
          <button
            type="button"
            disabled={paying}
            onClick={() => onPay(splitBill.id)}
            className="w-full py-2 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs shadow transition whitespace-nowrap disabled:opacity-60"
          >
            {paying ? 'Paying...' : `Pay Share (${unitLabel(splitBill.perPersonAmount)})`}
          </button>
        )}
      </div>
    </div>
  );
}
