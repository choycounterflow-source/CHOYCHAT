import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Clock, Coins, Gift } from 'lucide-react';

const CHECKIN_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const STREAK_WINDOW_MS = 48 * 60 * 60 * 1000;

interface MysteryRewardOption {
  amount: number;
  tier: 'Standard' | 'Bonus' | 'Rare' | 'Jackpot';
  weight: number;
}

const MYSTERY_REWARD_POOL: MysteryRewardOption[] = [
  { amount: 25, tier: 'Standard', weight: 30 },
  { amount: 50, tier: 'Standard', weight: 28 },
  { amount: 75, tier: 'Bonus', weight: 18 },
  { amount: 100, tier: 'Bonus', weight: 12 },
  { amount: 150, tier: 'Rare', weight: 7 },
  { amount: 250, tier: 'Rare', weight: 3.5 },
  { amount: 500, tier: 'Jackpot', weight: 1.5 },
];

interface CheckInMeta {
  lastBonus: number;
  lastTier: MysteryRewardOption['tier'];
  streak: number;
  totalCoinsWon: number;
}

interface GamesDailyCheckInCardProps {
  userId: string;
  theme: {
    cardBg: string;
    cardBorder: string;
    textMain: string;
    textMuted: string;
  };
  onAwardCoins: (coins: number, tier: MysteryRewardOption['tier']) => void;
}

function getTimestampStorageKey(userId: string): string {
  return `choy_games_daily_checkin_ts_${userId}`;
}

function getMetaStorageKey(userId: string): string {
  return `choy_games_daily_checkin_meta_${userId}`;
}

function readLastCheckInTimestamp(userId: string): number | null {
  try {
    const raw = localStorage.getItem(getTimestampStorageKey(userId));
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

function readCheckInMeta(userId: string): CheckInMeta | null {
  try {
    const raw = localStorage.getItem(getMetaStorageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CheckInMeta>;
    if (typeof parsed.lastBonus !== 'number' || !Number.isFinite(parsed.lastBonus)) return null;
    return {
      lastBonus: parsed.lastBonus,
      lastTier:
        parsed.lastTier === 'Jackpot' ||
        parsed.lastTier === 'Rare' ||
        parsed.lastTier === 'Bonus' ||
        parsed.lastTier === 'Standard'
          ? parsed.lastTier
          : 'Standard',
      streak: typeof parsed.streak === 'number' && parsed.streak > 0 ? Math.floor(parsed.streak) : 1,
      totalCoinsWon:
        typeof parsed.totalCoinsWon === 'number' && parsed.totalCoinsWon >= 0
          ? parsed.totalCoinsWon
          : parsed.lastBonus,
    };
  } catch {
    return null;
  }
}

function pickMysteryReward(): MysteryRewardOption {
  const totalWeight = MYSTERY_REWARD_POOL.reduce((sum, item) => sum + item.weight, 0);
  let roll = Math.random() * totalWeight;
  for (const option of MYSTERY_REWARD_POOL) {
    roll -= option.weight;
    if (roll <= 0) return option;
  }
  return MYSTERY_REWARD_POOL[0];
}

function formatCountdown(msRemaining: number): string {
  const totalSec = Math.max(0, Math.ceil(msRemaining / 1000));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function playCoinChime(isHighTier: boolean): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = isHighTier ? [587.33, 783.99, 1046.5] : [523.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.25);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 600);
  } catch {
    // Ignore audio errors when autoplay is blocked
  }
}

export const GamesDailyCheckInCard: React.FC<GamesDailyCheckInCardProps> = ({
  userId,
  theme,
  onAwardCoins,
}) => {
  const [lastCheckInTs, setLastCheckInTs] = useState<number | null>(() =>
    readLastCheckInTimestamp(userId)
  );
  const [meta, setMeta] = useState<CheckInMeta | null>(() => readCheckInMeta(userId));
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [revealing, setRevealing] = useState<boolean>(false);
  const [justClaimed, setJustClaimed] = useState<MysteryRewardOption | null>(null);
  const revealTimeoutRef = useRef<number | null>(null);

  // Reload persisted state whenever the active user changes
  useEffect(() => {
    setLastCheckInTs(readLastCheckInTimestamp(userId));
    setMeta(readCheckInMeta(userId));
    setJustClaimed(null);
    setRevealing(false);
    setNowMs(Date.now());
  }, [userId]);

  // 1-second live clock while on cooldown
  useEffect(() => {
    if (!lastCheckInTs) return;
    const remaining = lastCheckInTs + CHECKIN_COOLDOWN_MS - Date.now();
    if (remaining <= 0) return;

    const interval = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (lastCheckInTs + CHECKIN_COOLDOWN_MS - current <= 0) {
        window.clearInterval(interval);
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [lastCheckInTs]);

  useEffect(() => {
    return () => {
      if (revealTimeoutRef.current !== null) {
        window.clearTimeout(revealTimeoutRef.current);
      }
    };
  }, []);

  const msRemaining =
    lastCheckInTs !== null ? Math.max(0, lastCheckInTs + CHECKIN_COOLDOWN_MS - nowMs) : 0;
  const canClaim = msRemaining === 0 && !revealing;

  const handleClaim = useCallback(() => {
    const currentNow = Date.now();
    const persistedTs = readLastCheckInTimestamp(userId);
    if (persistedTs !== null && currentNow - persistedTs < CHECKIN_COOLDOWN_MS) {
      setLastCheckInTs(persistedTs);
      setNowMs(currentNow);
      return;
    }

    setRevealing(true);
    const reward = pickMysteryReward();
    const prevMeta = readCheckInMeta(userId);
    const nextStreak =
      persistedTs !== null && currentNow - persistedTs <= STREAK_WINDOW_MS
        ? (prevMeta?.streak || 1) + 1
        : 1;
    const nextMeta: CheckInMeta = {
      lastBonus: reward.amount,
      lastTier: reward.tier,
      streak: nextStreak,
      totalCoinsWon: (prevMeta?.totalCoinsWon || 0) + reward.amount,
    };

    try {
      localStorage.setItem(getTimestampStorageKey(userId), String(currentNow));
      localStorage.setItem(getMetaStorageKey(userId), JSON.stringify(nextMeta));
    } catch {
      // Ignore storage quota errors
    }

    revealTimeoutRef.current = window.setTimeout(() => {
      setLastCheckInTs(currentNow);
      setMeta(nextMeta);
      setNowMs(Date.now());
      setJustClaimed(reward);
      setRevealing(false);
      playCoinChime(reward.tier === 'Rare' || reward.tier === 'Jackpot');
      onAwardCoins(reward.amount, reward.tier);
    }, 320);
  }, [userId, onAwardCoins]);

  const nextAvailableLabel =
    lastCheckInTs !== null && msRemaining > 0
      ? new Date(lastCheckInTs + CHECKIN_COOLDOWN_MS).toLocaleTimeString([], {
          hour: 'numeric',
          minute: '2-digit',
        })
      : null;

  return (
    <section
      aria-label="Daily Mystery Coin Check-In"
      className={`p-5 rounded-2xl border ${theme.cardBg} ${theme.cardBorder} shadow-sm transition-colors`}
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 ${
              revealing ? 'scale-95' : 'scale-100'
            } ${
              canClaim
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {canClaim || revealing ? (
              <Gift className="w-6 h-6" />
            ) : (
              <CheckCircle2 className="w-6 h-6" />
            )}
          </div>

          <div className="min-w-0 space-y-1">
            <h2 className={`text-base font-bold tracking-tight ${theme.textMain}`}>
              Daily Games Check-In
            </h2>

            {justClaimed ? (
              <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                Mystery Box opened: +{justClaimed.amount} Choy Coins ({justClaimed.tier} Bonus) added to your balance.
              </p>
            ) : canClaim ? (
              <p className={`text-sm ${theme.textMuted}`}>
                Tap once every 24 hours to open a mystery chest and win 25 to 500 Choy Coins.
              </p>
            ) : (
              <p className={`text-sm ${theme.textMuted}`}>
                Today&apos;s mystery coin bonus is claimed. Come back at{' '}
                <span className={`font-semibold ${theme.textMain}`}>{nextAvailableLabel}</span> for your next drop.
              </p>
            )}

            <div className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs ${theme.textMuted} tabular-nums`}>
              <span>24-hour cycle</span>
              {meta && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    Streak: <strong className={theme.textMain}>{meta.streak} {meta.streak === 1 ? 'day' : 'days'}</strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Last bonus: <strong className={theme.textMain}>+{meta.lastBonus} Coins</strong> ({meta.lastTier})
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Total earned: <strong className={theme.textMain}>{meta.totalCoinsWon.toLocaleString()} Coins</strong>
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {canClaim || revealing ? (
            <button
              type="button"
              disabled={revealing}
              onClick={handleClaim}
              className="w-full md:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 disabled:opacity-70 cursor-pointer"
            >
              <Coins className="w-4 h-4 shrink-0" />
              <span>{revealing ? 'Opening Mystery Box...' : 'Claim Mystery Bonus'}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled
              aria-live="polite"
              className="w-full md:w-auto min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-semibold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-not-allowed font-mono tabular-nums"
            >
              <Clock className="w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400" />
              <span>Next bonus in {formatCountdown(msRemaining)}</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
