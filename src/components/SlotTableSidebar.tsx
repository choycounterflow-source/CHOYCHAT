import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeftRight,
  ChevronLeft,
  Coins,
  Gift,
  History,
  Layers,
  LogOut,
  RotateCw,
  Sparkles,
  User as UserIcon,
  Wallet,
} from 'lucide-react';
import type { UserDashboardData } from './UserDashboardPanels';

export interface SlotPlayerUser {
  id: string;
  name: string;
  avatar?: string;
  role?: 'admin' | 'member';
}

export interface SlotSidebarSpinItem {
  id: number;
  bet: number;
  win: number;
  maxCombo?: number;
  wasFree?: boolean;
  time: string;
}

interface SlotTableSidebarProps {
  open: boolean;
  onClose: () => void;
  gameTitle: string;
  currentUser: SlotPlayerUser;
  authToken?: string | null;
  walletBalance: number;
  choyCoinsBalance: number;
  playerLevel: number;
  totalSpins: number;
  totalWonSession: number;
  freeSpinsLeft: number;
  canClaimFreeCard: boolean;
  onClaimFreeCard: () => void;
  onQuickSpin: () => void;
  isSpinning: boolean;
  spinHistory: SlotSidebarSpinItem[];
  onDashboardUpdated?: (next: UserDashboardData) => void;
  onExit: () => void;
  // Optional CHOY ACE grid layout toggle
  boardRows?: 4 | 6;
  onSwitchBoardRows?: (rows: 4 | 6) => void;
}

export const SlotTableSidebar: React.FC<SlotTableSidebarProps> = ({
  open,
  onClose,
  gameTitle,
  currentUser,
  authToken,
  walletBalance,
  choyCoinsBalance,
  playerLevel,
  totalSpins,
  totalWonSession,
  freeSpinsLeft,
  canClaimFreeCard,
  onClaimFreeCard,
  onQuickSpin,
  isSpinning,
  spinHistory,
  onDashboardUpdated,
  onExit,
  boardRows,
  onSwitchBoardRows,
}) => {
  const [activeSection, setActiveSection] = useState<'main' | 'converter' | 'history'>('main');
  const [choyInput, setChoyInput] = useState('10');
  const [converting, setConverting] = useState(false);
  const [converterStatus, setConverterStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const conversionRate = 10; // 10 CHOY Coins = ₱1.00 Choy Wallet
  const parsedChoy = Math.max(0, Number(choyInput) || 0);
  const previewPhp = Math.round((parsedChoy / conversionRate) * 100) / 100;

  const handleConvertCoinsToWallet = async () => {
    if (converting) return;
    setConverterStatus(null);
    if (!Number.isFinite(parsedChoy) || parsedChoy < conversionRate) {
      setConverterStatus({ type: 'err', text: `Minimum conversion is ${conversionRate} CHOY (₱1.00).` });
      return;
    }
    if (choyCoinsBalance < parsedChoy) {
      setConverterStatus({ type: 'err', text: `Not enough Choy Coins (Available: ${choyCoinsBalance.toLocaleString()} CHOY).` });
      return;
    }

    setConverting(true);
    try {
      const token = authToken || localStorage.getItem('choy_session_token');
      const res = await fetch('/api/choy/user-dashboard/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          action: 'choy_wallet_redeem',
          mode: 'to_wallet',
          choyAmount: parsedChoy,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not convert Choy Coins right now.');
      }
      if (data?.userDashboard && onDashboardUpdated) {
        onDashboardUpdated(data.userDashboard);
      }
      setConverterStatus({
        type: 'ok',
        text: `Converted ${parsedChoy.toLocaleString()} CHOY → +₱${previewPhp.toFixed(2)} Choy Wallet!`,
      });
      setChoyInput('10');
    } catch (err) {
      setConverterStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'Conversion failed.',
      });
    } finally {
      setConverting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[120] bg-black/65 backdrop-blur-[1px] flex"
          onClick={onClose}
        >
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-[84%] max-w-[320px] h-full bg-[#090e1c]/98 border-r-2 border-amber-500/50 p-4 flex flex-col gap-3 overflow-y-auto shadow-[12px_0_40px_rgba(0,0,0,0.85)] text-white"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-amber-500/25 pb-3">
              <div>
                <div className="text-sm font-black tracking-wide text-amber-300">{gameTitle}</div>
                <div className="text-[11px] text-amber-100/70">Playing Table Sidebar</div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close table sidebar"
                className="w-8 h-8 rounded-lg bg-amber-900/40 hover:bg-amber-800/60 border border-amber-400/40 flex items-center justify-center text-amber-200 transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            {/* 1. PLAYER NAME & CHOY WALLET CARD */}
            <div className="rounded-xl bg-slate-900/90 border border-amber-500/35 p-3 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-400 to-orange-600 flex items-center justify-center text-stone-950 font-black text-sm shrink-0">
                  {currentUser.avatar ? (
                    <img
                      src={currentUser.avatar}
                      alt={currentUser.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <UserIcon className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] font-semibold text-amber-300/80 uppercase tracking-wider">
                    Player Name
                  </div>
                  <div className="text-sm font-extrabold text-white truncate">
                    {currentUser.name || 'Choy Player'}
                  </div>
                  <div className="text-[10px] text-slate-400 tabular-nums">
                    LV {playerLevel} · {totalSpins} spins · Session Won ₱{totalWonSession.toFixed(2)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
                <div className="rounded-lg bg-emerald-950/70 border border-emerald-500/35 px-2.5 py-2">
                  <div className="flex items-center gap-1 text-[10px] text-emerald-300 font-bold">
                    <Wallet className="w-3 h-3" />
                    <span>Choy Wallet</span>
                  </div>
                  <div className="font-mono font-black text-sm text-white tabular-nums mt-0.5">
                    ₱{walletBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </div>
                <div className="rounded-lg bg-amber-950/60 border border-amber-500/35 px-2.5 py-2">
                  <div className="flex items-center gap-1 text-[10px] text-amber-300 font-bold">
                    <Coins className="w-3 h-3" />
                    <span>Choy Coins</span>
                  </div>
                  <div className="font-mono font-black text-sm text-amber-200 tabular-nums mt-0.5">
                    {choyCoinsBalance.toLocaleString()}
                  </div>
                </div>
              </div>
              <div className="text-[10px] text-emerald-300/90 font-medium">
                Betting uses Choy Wallet (₱) only. Convert Choy Coins below anytime.
              </div>
            </div>

            {/* 2. FREE CARDS */}
            <div className="rounded-xl bg-gradient-to-br from-indigo-950/90 to-slate-900/95 border border-indigo-400/40 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-black text-indigo-200">
                  <Gift className="w-4 h-4 text-amber-300" />
                  <span>Free Cards</span>
                </div>
                <span className="font-mono font-black text-sm text-amber-300 tabular-nums">
                  {freeSpinsLeft} Active
                </span>
              </div>
              <p className="text-[11px] text-slate-300 leading-snug">
                {freeSpinsLeft > 0
                  ? `You have ${freeSpinsLeft} Free Card spin${freeSpinsLeft > 1 ? 's' : ''} ready — spins cost ₱0 from your Choy Wallet!`
                  : 'Land 3+ Scatter cards or claim your session Free Card spin bonus.'}
              </p>
              <button
                type="button"
                disabled={!canClaimFreeCard || isSpinning}
                onClick={() => {
                  onClaimFreeCard();
                  onClose();
                }}
                className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 disabled:from-slate-700 disabled:to-slate-800 disabled:text-slate-400 text-stone-950 font-black text-xs transition flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {canClaimFreeCard ? 'Claim +1 Free Card Spin' : 'Session Free Card Claimed'}
              </button>
            </div>

            {/* 3. SPIN CONTROL + OPTIONAL BOARD SIZE */}
            <div className="rounded-xl bg-slate-900/85 border border-amber-500/30 p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-amber-200 flex items-center gap-1.5">
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Spin Controls</span>
                </span>
                <button
                  type="button"
                  onClick={() => setActiveSection(activeSection === 'history' ? 'main' : 'history')}
                  className="text-[11px] font-bold text-amber-300 hover:text-amber-200 flex items-center gap-1"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>{activeSection === 'history' ? 'Hide Log' : 'History'}</span>
                </button>
              </div>

              <button
                type="button"
                disabled={isSpinning}
                onClick={() => {
                  onClose();
                  onQuickSpin();
                }}
                className="w-full py-2.5 rounded-xl bg-gradient-to-b from-yellow-300 via-amber-400 to-orange-500 hover:brightness-105 disabled:opacity-50 text-stone-950 font-black text-xs tracking-wide shadow-md transition flex items-center justify-center gap-2"
              >
                <RotateCw className={`w-4 h-4 ${isSpinning ? 'animate-spin' : ''}`} />
                <span>{isSpinning ? 'Spinning Reels...' : 'Spin Now'}</span>
              </button>

              {boardRows && onSwitchBoardRows && (
                <div className="pt-1 space-y-1.5">
                  <div className="text-[10px] font-bold text-slate-300 flex items-center gap-1">
                    <Layers className="w-3 h-3 text-amber-300" />
                    <span>Card Grid Layout</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={isSpinning}
                      onClick={() => onSwitchBoardRows(4)}
                      className={`py-1.5 rounded-lg text-[11px] font-bold border transition ${
                        boardRows === 4
                          ? 'bg-amber-400 text-stone-950 border-yellow-100'
                          : 'bg-slate-950 text-amber-100 border-amber-500/30 hover:border-amber-400'
                      }`}
                    >
                      5×4 Classic
                    </button>
                    <button
                      type="button"
                      disabled={isSpinning}
                      onClick={() => onSwitchBoardRows(6)}
                      className={`py-1.5 rounded-lg text-[11px] font-bold border transition ${
                        boardRows === 6
                          ? 'bg-amber-400 text-stone-950 border-yellow-100'
                          : 'bg-slate-950 text-amber-100 border-amber-500/30 hover:border-amber-400'
                      }`}
                    >
                      5×6 Extended
                    </button>
                  </div>
                </div>
              )}

              {activeSection === 'history' && (
                <div className="pt-2 border-t border-white/10 space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
                  {spinHistory.length === 0 ? (
                    <div className="text-[11px] text-slate-400 text-center py-2">
                      No spins yet in this session.
                    </div>
                  ) : (
                    spinHistory.map((item) => (
                      <div
                        key={item.id}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-950/90 border border-slate-800 flex items-center justify-between text-[11px]"
                      >
                        <div>
                          <div className="font-mono text-slate-200 tabular-nums">
                            {item.wasFree ? 'FREE' : `₱${item.bet}`}
                            {item.maxCombo ? ` · ×${item.maxCombo}` : ''}
                          </div>
                          <div className="text-[9px] text-slate-400">{item.time}</div>
                        </div>
                        <div className={`font-mono font-bold tabular-nums ${item.win > 0 ? 'text-amber-300' : 'text-slate-500'}`}>
                          {item.win > 0 ? `+₱${item.win.toFixed(2)}` : '₱0.00'}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* 4. COINS CONVERTER (CHOY COINS -> CHOY WALLET ₱) */}
            <div className="rounded-xl bg-slate-900/90 border border-emerald-500/40 p-3 space-y-2.5">
              <button
                type="button"
                onClick={() => setActiveSection(activeSection === 'converter' ? 'main' : 'converter')}
                className="w-full flex items-center justify-between text-left"
              >
                <span className="text-xs font-black text-emerald-300 flex items-center gap-1.5">
                  <ArrowLeftRight className="w-4 h-4" />
                  <span>Coins Converter</span>
                </span>
                <span className="text-[10px] font-bold text-slate-300">
                  10 CHOY = ₱1
                </span>
              </button>

              <div className="space-y-2">
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min={10}
                    step={10}
                    value={choyInput}
                    onChange={(e) => setChoyInput(e.target.value)}
                    placeholder="CHOY Coins"
                    className="flex-1 min-w-0 px-2.5 py-2 rounded-lg bg-slate-950 border border-emerald-500/40 text-xs font-mono text-white tabular-nums focus:outline-none focus:border-emerald-400"
                  />
                  <div className="px-2.5 py-2 rounded-lg bg-emerald-950/80 border border-emerald-500/30 text-xs font-mono font-bold text-emerald-300 tabular-nums whitespace-nowrap">
                    = ₱{previewPhp.toFixed(2)}
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1">
                  {[10, 50, 100, Math.floor(choyCoinsBalance / 10) * 10].map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={preset < 10}
                      onClick={() => setChoyInput(String(Math.max(10, preset)))}
                      className="py-1 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-[10px] font-bold text-amber-200 tabular-nums transition"
                    >
                      {idx === 3 ? 'MAX' : `${preset}`}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={converting || choyCoinsBalance < 10}
                  onClick={handleConvertCoinsToWallet}
                  className="w-full py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 font-black text-xs transition"
                >
                  {converting ? 'Converting...' : 'Convert to Choy Wallet (₱)'}
                </button>

                {converterStatus && (
                  <div
                    className={`text-[11px] font-semibold rounded-lg px-2.5 py-1.5 ${
                      converterStatus.type === 'ok'
                        ? 'bg-emerald-950/90 text-emerald-300 border border-emerald-500/40'
                        : 'bg-rose-950/90 text-rose-300 border border-rose-500/40'
                    }`}
                  >
                    {converterStatus.text}
                  </div>
                )}
              </div>
            </div>

            {/* 5. EXIT PLAYING TABLE */}
            <div className="mt-auto pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onExit();
                }}
                className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs tracking-wide shadow-lg transition flex items-center justify-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Exit Game Table</span>
              </button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
