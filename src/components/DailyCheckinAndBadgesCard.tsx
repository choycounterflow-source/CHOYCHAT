import React, { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Coins,
  Flame,
  Gift,
  Award,
  Sparkles,
  ShieldCheck,
  Star,
  ChevronRight,
  Trophy,
  KeyRound,
  Lock,
  ShoppingBag,
  TrendingUp,
  Banknote,
  Music,
  Crown,
} from 'lucide-react';
import type { UserDashboardData } from './UserDashboardPanels';
import { isSubscriptionActive } from './SubscriptionCrownBadge';

interface DailyCheckinCardProps {
  dashboard: UserDashboardData;
  onDashboardAction: (payload: Record<string, unknown>) => Promise<boolean>;
  actionError?: string;
}

const LEVEL_PASS_REWARDS = [
  { level: 1, reward: 25 },
  { level: 2, reward: 50 },
  { level: 3, reward: 75 },
  { level: 4, reward: 100 },
  { level: 5, reward: 125 },
  { level: 6, reward: 150 },
  { level: 7, reward: 200 },
  { level: 8, reward: 250 },
  { level: 9, reward: 350 },
  { level: 10, reward: 450 },
  { level: 11, reward: 500 },
  { level: 12, reward: 750 },
  { level: 13, reward: 10000 },
];

const DAILY_REWARDS = [
  { day: 1, coins: 10, symbol: 'C' },
  { day: 2, coins: 5, symbol: 'H' },
  { day: 3, coins: 10, symbol: 'O' },
  { day: 4, coins: 5, symbol: 'Y' },
  { day: 5, coins: 20, symbol: '7' },
  { day: 6, coins: 15, symbol: 'X' },
  { day: 7, coins: 50, symbol: '9' },
];

export const DailyCheckinAndBadgesCard: React.FC<DailyCheckinCardProps> = ({
  dashboard,
  onDashboardAction,
  actionError,
}) => {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const todayStr = new Date().toISOString().slice(0, 10);
  const lastCheckin = dashboard.lastCheckinDate || '';
  const hasClaimedToday = lastCheckin === todayStr;
  const currentDaySeq = dashboard.dailyCheckinDay || 1;
  const claimedSymbols = Array.isArray(dashboard.claimedSymbols) ? dashboard.claimedSymbols : [];
  const mysteryBonusClaimed = Boolean(dashboard.mysteryBonusClaimed);
  const vipActive = isSubscriptionActive(dashboard);
  const rewardMultiplier = vipActive ? 2 : 1;

  const handleClaimDailyCheckin = async () => {
    if (hasClaimedToday || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const rewardObj = DAILY_REWARDS[Math.min(6, currentDaySeq - 1)] || DAILY_REWARDS[0];
      const rewardCoins = rewardObj.coins * rewardMultiplier;
      const rewardSymbol = rewardObj.symbol;
      const nextDay = currentDaySeq >= 7 ? 1 : currentDaySeq + 1;
      const updatedSymbols = claimedSymbols.includes(rewardSymbol)
        ? claimedSymbols
        : [...claimedSymbols, rewardSymbol];

      const ok = await onDashboardAction({
        action: 'claim_daily_checkin',
        coins: rewardCoins,
        checkinDay: nextDay,
        checkinDate: todayStr,
        symbol: rewardSymbol,
        claimedSymbols: updatedSymbols,
      });
      if (ok) {
        setNotice(
          `Day ${currentDaySeq} claimed! +${rewardCoins} Coins${vipActive ? ' (2× VIP Crown!)' : ''} & Revealed Mystery Symbol: "${rewardSymbol}"!`
        );
      }
    } catch {
      setNotice('Could not claim daily check-in.');
    } finally {
      setBusy(false);
    }
  };

  const handleClaimMysteryBonus = async () => {
    if (mysteryBonusClaimed || claimedSymbols.length < 7 || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const ok = await onDashboardAction({
        action: 'claim_mystery_bonus',
        coins: 500,
      });
      if (ok) {
        setNotice('Congratulations! Mystery 7-day Code completed! +500 Choy Coins added to your wallet!');
      }
    } catch {
      setNotice('Could not claim mystery bonus.');
    } finally {
      setBusy(false);
    }
  };

  const handleClaimProfileReward = async () => {
    if (dashboard.profileRewardClaimed || busy) return;
    const isProfileFilled = Boolean(
      dashboard.kycCompleteName && dashboard.kycAddress && dashboard.kycValidIdType
    );
    if (!isProfileFilled) {
      setNotice('Please fill out your Complete Profile Information (Name, Address, Valid ID) first to claim your 75 Choy Coins reward!');
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const ok = await onDashboardAction({
        action: 'claim_profile_reward',
        coins: 75,
      });
      if (ok) {
        setNotice('Profile reward claimed! +75 Choy Coins added to your Choy Coins balance.');
      }
    } catch {
      setNotice('Could not claim profile reward.');
    } finally {
      setBusy(false);
    }
  };

  const handleClaimFirstAction = async (
    actionKey: 'first_food_order' | 'first_invest' | 'first_loan' | 'first_add_music',
    coinAmount: number,
    label: string
  ) => {
    setBusy(true);
    setNotice(null);
    try {
      const ok = await onDashboardAction({
        action: actionKey,
        coins: coinAmount,
      });
      if (ok) {
        setNotice(`${label} reward claimed! +${coinAmount} Choy Coins added to your wallet!`);
      }
    } catch {
      setNotice(`Could not claim ${label} reward.`);
    } finally {
      setBusy(false);
    }
  };

  const handleClaimLevelPass = async (level: number, reward: number) => {
    const claimedList = Array.isArray(dashboard.claimedLevelPasses) ? dashboard.claimedLevelPasses : [];
    if (claimedList.includes(level) || busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const ok = await onDashboardAction({
        action: 'claim_level_pass',
        level,
        coins: reward,
      });
      if (ok) {
        setNotice(`Claimed Level ${level} Pass reward: +${reward} Choy Coins!`);
      }
    } catch {
      setNotice('Could not claim level pass reward.');
    } finally {
      setBusy(false);
    }
  };

  // Calculate user level & XP:
  // Level 1: Cash 1:1 (100 cash = 100 XP -> Level 2), Coins 1:10 (1,000 coins = 100 XP)
  // Level 2: Cash 1:2 (200 cash = 100 XP -> Level 3), Coins 1:20 (2,000 coins = 100 XP)
  // Level L: Cash 1:L (100*L cash = 100 XP), Coins 1:(10*L) (1,000*L coins = 100 XP), counting from 0 each level
  const txList = Array.isArray(dashboard.transactions) ? dashboard.transactions : [];
  let cashReceivedFromTxs = 0;
  let coinsReceivedFromTxs = 0;
  for (const tx of txList) {
    const amt = Number(tx.amount || 0);
    if (amt <= 0) continue;
    if (tx.walletType === 'wallet' && ['topup', 'transfer_in', 'reward', 'convert'].includes(tx.kind)) {
      cashReceivedFromTxs += amt;
    } else if (tx.walletType === 'choy_wallet' && ['topup', 'transfer_in', 'reward', 'convert'].includes(tx.kind)) {
      coinsReceivedFromTxs += amt;
    }
  }
  const effectiveCashReceived = Math.max(cashReceivedFromTxs, Number(dashboard.walletBalance || 0));
  const effectiveCoinsReceived = Math.max(coinsReceivedFromTxs, Number(dashboard.choyWalletBalance || 0));
  const totalCashEquivalent = effectiveCashReceived + effectiveCoinsReceived / 10;

  let calculatedLevel = 1;
  let remainingCashEquiv = totalCashEquivalent;
  const maxLevel = 13;
  while (calculatedLevel < maxLevel) {
    const cashNeededToPass = calculatedLevel * 100;
    if (remainingCashEquiv >= cashNeededToPass) {
      remainingCashEquiv -= cashNeededToPass;
      calculatedLevel += 1;
    } else {
      break;
    }
  }
  const currentCashRatio = calculatedLevel; // 1 XP per L Cash
  const currentCoinsRatio = calculatedLevel * 10; // 1 XP per 10*L Coins
  const cashNeededForNextLevel = calculatedLevel * 100;
  const coinsNeededForNextLevel = calculatedLevel * 1000;
  const currentLevelXp =
    calculatedLevel >= maxLevel
      ? 100
      : Math.min(100, Math.floor((remainingCashEquiv / cashNeededForNextLevel) * 100));
  const cashRemainingToNext =
    calculatedLevel >= maxLevel ? 0 : Math.max(0, Math.ceil((cashNeededForNextLevel - remainingCashEquiv) * 100) / 100);
  const coinsRemainingToNext = Math.ceil(cashRemainingToNext * 10);

  const claimedPasses = Array.isArray(dashboard.claimedLevelPasses) ? dashboard.claimedLevelPasses : [];

  return (
    <div className="space-y-6">
      {notice && (
        <div className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-400/50 text-emerald-900 dark:text-emerald-100 text-xs font-bold">
          {notice}
        </div>
      )}
      {actionError && (
        <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-400/50 text-rose-900 dark:text-rose-200 text-xs font-bold">
          {actionError}
        </div>
      )}

      {/* 1. Daily Login Streak Check-in & Mystery Code Puzzle */}
      <div className="bg-gradient-to-br from-indigo-900 via-purple-900 to-slate-900 border border-indigo-500/40 rounded-3xl p-6 text-white shadow-xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center font-black shadow-lg">
              <Flame className="w-6 h-6 animate-bounce" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                  Daily Login Streak &amp; Mystery Code
                </div>
                {vipActive ? (
                  <span className="px-2 py-0.5 rounded-md bg-amber-400/20 border border-amber-300/60 text-amber-200 text-[10px] font-black inline-flex items-center gap-1">
                    <Crown className="w-3 h-3" /> 2× VIP CROWN ACTIVE
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-md bg-white/10 text-indigo-200 text-[10px] font-semibold">
                    VIP Crown gets 2× Coins
                  </span>
                )}
              </div>
              <h3 className="text-lg font-black">Day {currentDaySeq} Check-in &amp; Symbol Reveal</h3>
            </div>
          </div>
          <button
            type="button"
            disabled={hasClaimedToday || busy}
            onClick={() => void handleClaimDailyCheckin()}
            className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shadow-lg transition disabled:opacity-50 inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Gift className="w-4 h-4" />
            <span>
              {hasClaimedToday
                ? 'Claimed Today ✓'
                : `Claim Day ${currentDaySeq} (+${(DAILY_REWARDS[Math.min(6, currentDaySeq - 1)]?.coins || 10) * rewardMultiplier} Coins)`}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {DAILY_REWARDS.map((item) => {
            const isCompleted = item.day < currentDaySeq || (item.day === currentDaySeq && hasClaimedToday);
            const isCurrent = item.day === currentDaySeq && !hasClaimedToday;
            const revealedSymbol = claimedSymbols[item.day - 1] || (isCompleted ? item.symbol : '?');
            const effectiveCoins = item.coins * rewardMultiplier;
            return (
              <div
                key={item.day}
                className={`p-3 rounded-2xl border text-center space-y-1 transition ${
                  isCurrent
                    ? 'bg-amber-500/20 border-amber-400 shadow-md ring-2 ring-amber-400/50'
                    : isCompleted
                    ? 'bg-emerald-950/40 border-emerald-500/30 opacity-90'
                    : 'bg-white/5 border-white/10'
                }`}
              >
                <div className="text-[10px] font-bold text-indigo-200">Day {item.day}</div>
                <div className="text-base font-black text-amber-300 flex items-center justify-center gap-1 font-mono tabular-nums">
                  <Coins className="w-3.5 h-3.5" /> +{effectiveCoins}
                </div>
                <div className="text-xs font-black text-pink-300 bg-black/30 rounded-lg py-0.5 px-1 font-mono">
                  Symbol: {revealedSymbol}
                </div>
                <div className="text-[9px] font-bold">
                  {isCompleted ? 'Claimed ✓' : isCurrent ? 'Available!' : 'Locked'}
                </div>
              </div>
            );
          })}
        </div>

        {/* Mystery Code Puzzle Bar */}
        <div className="p-4 rounded-2xl bg-black/40 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-black text-amber-300 flex items-center gap-1.5">
              <KeyRound className="w-4 h-4" /> 7-Day Mystery Code Puzzle (+500 Bonus Coins)
            </div>
            <div className="flex items-center gap-1.5 font-mono text-sm tracking-widest text-white">
              {DAILY_REWARDS.map((r, i) => (
                <span key={i} className="w-7 h-8 rounded-lg bg-white/10 border border-white/20 flex items-center justify-center font-bold text-amber-400">
                  {claimedSymbols[i] || '_'}
                </span>
              ))}
            </div>
          </div>
          <button
            type="button"
            disabled={mysteryBonusClaimed || claimedSymbols.length < 7 || busy}
            onClick={() => void handleClaimMysteryBonus()}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-pink-500 hover:from-amber-400 hover:to-pink-400 text-slate-950 text-xs font-black shadow-lg transition disabled:opacity-50 shrink-0"
          >
            {mysteryBonusClaimed ? 'Mystery Bonus Claimed ✓' : claimedSymbols.length < 7 ? `Collect Symbols (${claimedSymbols.length}/7)` : 'Claim 500 Coins Mystery Bonus!'}
          </button>
        </div>
      </div>

      {/* 2. Profile Completion Reward & First-Time Action Milestone Rewards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Profile Completion */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xl flex flex-col justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-black shadow-inner">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Milestone Bonus</div>
              <h3 className="text-sm font-black text-slate-950 dark:text-white">Fill Profile Info (+75 Coins)</h3>
              <p className="text-[11px] text-slate-500">Complete Name, Address, Age, Sex &amp; Valid ID.</p>
            </div>
          </div>
          <button
            type="button"
            disabled={dashboard.profileRewardClaimed || busy}
            onClick={() => void handleClaimProfileReward()}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow transition disabled:opacity-50"
          >
            {dashboard.profileRewardClaimed ? 'Claimed ✓' : 'Claim 75 Coins'}
          </button>
        </div>

        {/* First Food Order */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xl flex flex-col justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-orange-500/15 text-orange-600 dark:text-orange-400 flex items-center justify-center font-black shadow-inner">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-orange-600 dark:text-orange-400">Milestone Bonus</div>
              <h3 className="text-sm font-black text-slate-950 dark:text-white">First Food Order (+250 Coins)</h3>
              <p className="text-[11px] text-slate-500">Place your first order in Marketplace.</p>
            </div>
          </div>
          <button
            type="button"
            disabled={dashboard.firstFoodOrderClaimed || busy}
            onClick={() => void handleClaimFirstAction('first_food_order', 250, 'First Food Order')}
            className="w-full py-2.5 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-black shadow transition disabled:opacity-50"
          >
            {dashboard.firstFoodOrderClaimed ? 'Claimed ✓' : 'Claim 250 Coins'}
          </button>
        </div>

        {/* First Invest */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xl flex flex-col justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-black shadow-inner">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-400">Milestone Bonus</div>
              <h3 className="text-sm font-black text-slate-950 dark:text-white">First Invest (+350 Coins)</h3>
              <p className="text-[11px] text-slate-500">Make your first investment in Invest Hub.</p>
            </div>
          </div>
          <button
            type="button"
            disabled={dashboard.firstInvestClaimed || busy}
            onClick={() => void handleClaimFirstAction('first_invest', 350, 'First Invest')}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black shadow transition disabled:opacity-50"
          >
            {dashboard.firstInvestClaimed ? 'Claimed ✓' : 'Claim 350 Coins'}
          </button>
        </div>

        {/* First Loan */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xl flex flex-col justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center font-black shadow-inner">
              <Banknote className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-purple-600 dark:text-purple-400">Milestone Bonus</div>
              <h3 className="text-sm font-black text-slate-950 dark:text-white">First Loan (+200 Coins)</h3>
              <p className="text-[11px] text-slate-500">Apply for your first community loan.</p>
            </div>
          </div>
          <button
            type="button"
            disabled={dashboard.firstLoanClaimed || busy}
            onClick={() => void handleClaimFirstAction('first_loan', 200, 'First Loan')}
            className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-black shadow transition disabled:opacity-50"
          >
            {dashboard.firstLoanClaimed ? 'Claimed ✓' : 'Claim 200 Coins'}
          </button>
        </div>

        {/* First Add Music (20 Coins) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-xl flex flex-col justify-between gap-4 md:col-span-2">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center font-black shadow-inner">
              <Music className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-sky-600 dark:text-sky-400">Milestone Bonus</div>
              <h3 className="text-sm font-black text-slate-950 dark:text-white">First Add Music (+20 Coins)</h3>
              <p className="text-[11px] text-slate-500">Upload or add your first MP3 song to the Music Library.</p>
            </div>
          </div>
          <button
            type="button"
            disabled={dashboard.firstAddMusicClaimed || busy}
            onClick={() => void handleClaimFirstAction('first_add_music', 20, 'First Add Music')}
            className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black shadow transition disabled:opacity-50"
          >
            {dashboard.firstAddMusicClaimed ? 'Claimed ✓' : 'Claim 20 Coins'}
          </button>
        </div>
      </div>

      {/* 3. User Badge & Level Progression (XP / Level Pass) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400 to-orange-500 text-slate-950 flex items-center justify-center font-black shadow-lg">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">Badge Level System</div>
              <h3 className="text-lg font-black text-slate-950 dark:text-white">Level {calculatedLevel} Member Tier</h3>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs font-bold text-slate-500">Level {calculatedLevel} EXP (Resets 0 → 100)</div>
            <div className="text-base font-black font-mono text-emerald-600 dark:text-emerald-400">
              {currentLevelXp} / 100 XP (Lvl {calculatedLevel})
            </div>
          </div>
        </div>

        {/* EXP Progress Bar & Conversion Ratios */}
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-300">
              Rate at Level {calculatedLevel}:{' '}
              <span className="font-mono text-emerald-600 dark:text-emerald-400">Cash 1:{currentCashRatio}</span> ·{' '}
              <span className="font-mono text-amber-600 dark:text-amber-400">Coins 1:{currentCoinsRatio}</span>
            </span>
            <span className="font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400">
              {calculatedLevel >= maxLevel
                ? 'MAX LEVEL REACHED'
                : `Need ₱${cashRemainingToNext.toLocaleString()} Cash or ${coinsRemainingToNext.toLocaleString()} Coins for Level ${calculatedLevel + 1}`}
            </span>
          </div>
          <div className="w-full h-3 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400 rounded-full transition-all duration-500"
              style={{ width: `${currentLevelXp}%` }}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
            <span>
              Pass Level {calculatedLevel}: ₱{cashNeededForNextLevel.toLocaleString()} Cash or {coinsNeededForNextLevel.toLocaleString()} Choy Coins
            </span>
            <span>
              Received: ₱{Math.round(effectiveCashReceived).toLocaleString()} Cash · {Math.round(effectiveCoinsReceived).toLocaleString()} Coins
            </span>
          </div>
        </div>

        {/* Level Pass Rewards Grid */}
        <div className="space-y-3">
          <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 dark:text-slate-300">
            Level Pass Rewards &amp; Milestone Bonuses (Adjusted 50% Rate)
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {LEVEL_PASS_REWARDS.map((item) => {
              const isUnlocked = calculatedLevel >= item.level;
              const isClaimed = claimedPasses.includes(item.level);
              return (
                <div
                  key={item.level}
                  className={`p-3.5 rounded-2xl border flex flex-col justify-between gap-3 transition ${
                    isClaimed
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 opacity-80'
                      : isUnlocked
                      ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-950 dark:text-white">Level {item.level} Pass</span>
                    <span className="text-xs font-black font-mono text-amber-600 dark:text-amber-400">+{item.reward} Coins</span>
                  </div>
                  <button
                    type="button"
                    disabled={!isUnlocked || isClaimed || busy}
                    onClick={() => void handleClaimLevelPass(item.level, item.reward)}
                    className={`w-full py-2 rounded-xl text-xs font-black transition ${
                      isClaimed
                        ? 'bg-emerald-200 dark:bg-emerald-800 text-emerald-950 dark:text-emerald-100 cursor-default'
                        : isUnlocked
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-sm'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {isClaimed ? 'Claimed ✓' : isUnlocked ? 'Claim Pass Reward' : `Locked (Lvl ${item.level})`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
