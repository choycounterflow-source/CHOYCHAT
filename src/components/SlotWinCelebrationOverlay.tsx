import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Coins, Crown, Flame, Sparkles, Trophy } from 'lucide-react';

export type SlotWinTier = 'win' | 'big' | 'super' | 'mega' | 'ultra';

export interface SlotWinTierMeta {
  tier: SlotWinTier;
  title: string;
  spokenLabel: string;
  minMultiplier: number;
  gradientBg: string;
  borderColor: string;
  titleGradient: string;
  glowShadow: string;
  accentText: string;
  coinCount: number;
  autoDismissMs: number;
}

export const SLOT_WIN_TIERS: Record<SlotWinTier, SlotWinTierMeta> = {
  win: {
    tier: 'win',
    title: 'YOU WIN!',
    spokenLabel: 'You Win',
    minMultiplier: 0,
    gradientBg: 'radial-gradient(circle at 50% 35%, #1e3a8a 0%, #0f172a 60%, #020617 100%)',
    borderColor: '#fde047',
    titleGradient: 'linear-gradient(180deg, #ffffff 0%, #fde047 55%, #f59e0b 100%)',
    glowShadow: '0 0 55px rgba(250, 204, 21, 0.72)',
    accentText: 'text-amber-200',
    coinCount: 12,
    autoDismissMs: 2500,
  },
  big: {
    tier: 'big',
    title: 'BIG WIN',
    spokenLabel: 'Big Win',
    minMultiplier: 6,
    gradientBg: 'radial-gradient(circle at 50% 35%, #92400e 0%, #451a03 55%, #1c0a00 100%)',
    borderColor: '#facc15',
    titleGradient: 'linear-gradient(180deg, #fffbeb 0%, #fde047 45%, #f59e0b 90%)',
    glowShadow: '0 0 75px rgba(250, 204, 21, 0.85)',
    accentText: 'text-amber-300',
    coinCount: 22,
    autoDismissMs: 3900,
  },
  super: {
    tier: 'super',
    title: 'SUPER WIN',
    spokenLabel: 'Super Win',
    minMultiplier: 12,
    gradientBg: 'radial-gradient(circle at 50% 35%, #065f46 0%, #022c22 55%, #01140f 100%)',
    borderColor: '#34d399',
    titleGradient: 'linear-gradient(180deg, #ecfdf5 0%, #6ee7b7 45%, #10b981 90%)',
    glowShadow: '0 0 85px rgba(52, 211, 153, 0.88)',
    accentText: 'text-emerald-300',
    coinCount: 28,
    autoDismissMs: 4200,
  },
  mega: {
    tier: 'mega',
    title: 'MEGA WIN',
    spokenLabel: 'Mega Win',
    minMultiplier: 24,
    gradientBg: 'radial-gradient(circle at 50% 35%, #991b1b 0%, #450a0a 55%, #190303 100%)',
    borderColor: '#fb7185',
    titleGradient: 'linear-gradient(180deg, #fff1f2 0%, #fda4af 38%, #f43f5e 75%, #fbbf24 100%)',
    glowShadow: '0 0 95px rgba(244, 63, 94, 0.92)',
    accentText: 'text-rose-300',
    coinCount: 34,
    autoDismissMs: 4600,
  },
  ultra: {
    tier: 'ultra',
    title: 'ULTRA WIN',
    spokenLabel: 'Ultra Win',
    minMultiplier: 48,
    gradientBg: 'radial-gradient(circle at 50% 35%, #581c87 0%, #2e1065 50%, #0f0524 100%)',
    borderColor: '#fde047',
    titleGradient: 'linear-gradient(180deg, #ffffff 0%, #fde047 35%, #f97316 70%, #e879f9 100%)',
    glowShadow: '0 0 110px rgba(232, 121, 249, 0.95)',
    accentText: 'text-fuchsia-200',
    coinCount: 42,
    autoDismissMs: 5200,
  },
};

/**
 * Formats peso readout cleanly for display & excitement (e.g. "6 PESOS", "12 PESOS", "2.50 PESOS").
 */
export function formatPesosLabel(amount: number): string {
  const rounded = Math.round(amount * 100) / 100;
  const isWhole = Math.abs(rounded - Math.round(rounded)) < 0.005;
  const numStr = isWhole
    ? Math.round(rounded).toLocaleString()
    : rounded.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${numStr} ${Math.abs(rounded - 1) < 0.005 ? 'PESO' : 'PESOS'}`;
}

/**
 * Classifies ANY winning spin:
 * On a ₱1 bet:
 *  - > ₱0 and < ₱6 → 'win' ("YOU WIN!")
 *  - ₱6+ (6×)  → 'big' ("BIG WIN")
 *  - ₱12+ (12×) → 'super' ("SUPER WIN")
 *  - ₱24+ (24×) → 'mega' ("MEGA WIN")
 *  - ₱48+ (48×) → 'ultra' ("ULTRA WIN")
 */
export function classifySlotWinTier(winAmount: number, betAmount: number): SlotWinTier | null {
  if (!Number.isFinite(winAmount) || winAmount <= 0) return null;
  const baseBet = Math.max(0.5, Number.isFinite(betAmount) && betAmount > 0 ? betAmount : 1);
  const multiplier = winAmount / baseBet;
  if (multiplier >= 48) return 'ultra';
  if (multiplier >= 24) return 'mega';
  if (multiplier >= 12) return 'super';
  if (multiplier >= 6) return 'big';
  return 'win';
}

let sharedAudioCtx: AudioContext | null = null;
const ttsBlobCache = new Map<SlotWinTier, string>();
let activeVoiceAudio: HTMLAudioElement | null = null;

function getWebAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

/**
 * Plays a celebratory casino fanfare + coin cascade + spoken voice announcement
 * ("Big Win!", "Super Win!", "Mega Win!", "Ultra Win!") for tiered wins.
 */
export function announceSlotWinTier(
  tier: SlotWinTier,
  soundEnabled: boolean,
  authToken?: string | null,
  winAmount?: number
): void {
  if (!soundEnabled || typeof window === 'undefined') return;

  // 1. Multi-harmonic casino fanfare + coin chime cascade via Web Audio API
  try {
    const ctx = getWebAudioCtx();
    if (ctx) {
      const now = ctx.currentTime;
      const chordMap: Record<SlotWinTier, number[]> = {
        win: [523.25, 659.25, 783.99],
        big: [523.25, 659.25, 783.99, 1046.5],
        super: [523.25, 659.25, 783.99, 987.77, 1318.51],
        mega: [587.33, 739.99, 880.0, 1174.66, 1479.98, 1760.0],
        ultra: [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093.0],
      };
      const notes = chordMap[tier];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = tier === 'ultra' || tier === 'mega' ? 'sawtooth' : 'triangle';
        overtone.type = 'sine';
        const start = now + idx * 0.072;
        osc.frequency.setValueAtTime(freq, start);
        overtone.frequency.setValueAtTime(freq * 2, start);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2800, start);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(tier === 'win' ? 0.11 : 0.15, start + 0.024);
        gain.gain.exponentialRampToValueAtTime(0.004, start + (tier === 'win' ? 0.34 : 0.5));

        osc.connect(filter);
        overtone.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc.start(start);
        overtone.start(start);
        osc.stop(start + 0.52);
        overtone.stop(start + 0.52);
      });

      // Coin shower metallic pings
      const coinPings = tier === 'ultra' ? 14 : tier === 'mega' ? 10 : tier === 'super' ? 8 : tier === 'big' ? 6 : 3;
      for (let i = 0; i < coinPings; i += 1) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + 0.22 + i * 0.085;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(2200 + (i % 3) * 420, t);
        osc.frequency.exponentialRampToValueAtTime(3400, t + 0.06);
        gain.gain.setValueAtTime(0.065, t);
        gain.gain.exponentialRampToValueAtTime(0.002, t + 0.11);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.12);
      }
    }
  } catch {
    // Ignore audio context restrictions
  }

  // Only speak voiceover on Big / Super / Mega / Ultra wins so regular small wins stay snappy with chimes
  if (tier === 'win') return;

  const meta = SLOT_WIN_TIERS[tier];
  const pesoPhrase =
    typeof winAmount === 'number' && Number.isFinite(winAmount) && winAmount >= 1
      ? `${meta.spokenLabel}! ${formatPesosLabel(winAmount).toLowerCase()}!`
      : `${meta.spokenLabel}!`;

  const speakWithBrowserFallback = () => {
    try {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(pesoPhrase);
      utter.lang = 'en-US';
      utter.rate = tier === 'ultra' ? 0.96 : 1.02;
      utter.pitch = tier === 'ultra' ? 1.18 : tier === 'mega' ? 1.14 : 1.08;
      utter.volume = 1.0;
      const voices = window.speechSynthesis.getVoices();
      const preferred =
        voices.find((v) => /en-US|en-GB/i.test(v.lang) && /Google|Natural|Aria|Guy|Samantha|Daniel/i.test(v.name)) ||
        voices.find((v) => /^en/i.test(v.lang));
      if (preferred) utter.voice = preferred;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore speech synthesis issues
    }
  };

  const cachedUrl = ttsBlobCache.get(tier);
  if (cachedUrl) {
    try {
      if (activeVoiceAudio) {
        activeVoiceAudio.pause();
        activeVoiceAudio.currentTime = 0;
      }
      const audio = new Audio(cachedUrl);
      audio.volume = 1.0;
      activeVoiceAudio = audio;
      audio.play().catch(() => speakWithBrowserFallback());
      return;
    } catch {
      speakWithBrowserFallback();
      return;
    }
  }

  speakWithBrowserFallback();
  const token = authToken || (typeof window !== 'undefined' ? localStorage.getItem('choy_session_token') : null);
  if (token) {
    fetch('/api/tts/promo-voice', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        text: `${meta.spokenLabel}!`,
        voiceName: 'Puck',
        cacheKey: `slot_win_tier_${tier}_v1`,
      }),
    })
      .then((r) => (r.ok ? r.blob() : null))
      .then((blob) => {
        if (blob && blob.size > 1000) {
          ttsBlobCache.set(tier, URL.createObjectURL(blob));
        }
      })
      .catch(() => {});
  }
}

interface SlotWinCelebrationOverlayProps {
  tier: SlotWinTier | null;
  amount: number;
  betAmount: number;
  subtitle?: string;
  onDismiss: () => void;
}

export const SlotWinCelebrationOverlay: React.FC<SlotWinCelebrationOverlayProps> = ({
  tier,
  amount,
  betAmount,
  subtitle,
  onDismiss,
}) => {
  const [displayAmount, setDisplayAmount] = useState(0);

  // Deterministic falling golden coin shower particles per tier
  const coins = useMemo(() => {
    const count = tier ? SLOT_WIN_TIERS[tier].coinCount : 0;
    return Array.from({ length: count }, (_, idx) => ({
      id: idx,
      leftPct: ((idx * 37 + 11) % 94) + 3,
      delaySec: (idx % 7) * 0.14,
      durationSec: 1.55 + (idx % 4) * 0.35,
      sizePx: 22 + (idx % 3) * 8,
      spinDir: idx % 2 === 0 ? 360 : -360,
    }));
  }, [tier]);

  useEffect(() => {
    if (!tier || amount <= 0) {
      setDisplayAmount(0);
      return;
    }

    let rafId = 0;
    const durationMs =
      tier === 'ultra' ? 1500 : tier === 'mega' ? 1250 : tier === 'super' ? 1050 : tier === 'big' ? 880 : 520;
    const startTs = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTs) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayAmount(amount * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplayAmount(amount);
      }
    };
    rafId = requestAnimationFrame(tick);

    const autoCloseTimer = window.setTimeout(() => {
      onDismiss();
    }, SLOT_WIN_TIERS[tier].autoDismissMs);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(autoCloseTimer);
    };
  }, [tier, amount, onDismiss]);

  const meta = tier ? SLOT_WIN_TIERS[tier] : null;
  const multiplierVal = betAmount > 0 ? amount / betAmount : 0;
  const isMajorTier = tier !== null && tier !== 'win';

  return (
    <AnimatePresence>
      {tier && meta && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onDismiss}
          className="fixed inset-0 z-[130] bg-black/75 backdrop-blur-[3px] flex items-center justify-center p-4 cursor-pointer select-none overflow-hidden"
        >
          {/* Full-Screen Falling Golden Coin Shower */}
          <div className="pointer-events-none fixed inset-0 overflow-hidden">
            {coins.map((c) => (
              <motion.div
                key={c.id}
                initial={{ y: -60, opacity: 0, rotate: 0 }}
                animate={{
                  y: ['0vh', '112vh'],
                  opacity: [0, 1, 1, 0],
                  rotate: c.spinDir,
                }}
                transition={{
                  repeat: Infinity,
                  duration: c.durationSec,
                  delay: c.delaySec,
                  ease: 'linear',
                }}
                style={{
                  left: `${c.leftPct}%`,
                  width: c.sizePx,
                  height: c.sizePx,
                  background: 'radial-gradient(circle at 35% 30%, #fef9c3 0%, #facc15 48%, #b45309 100%)',
                }}
                className="absolute -top-10 rounded-full border-2 border-yellow-100 shadow-[0_0_12px_rgba(250,204,21,0.85)] flex items-center justify-center font-black text-amber-950 text-xs"
              >
                ₱
              </motion.div>
            ))}
          </div>

          {/* Radiant Spinning Sunburst Rays Behind Plaque */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: isMajorTier ? 10 : 16, ease: 'linear' }}
            className="pointer-events-none absolute w-[480px] h-[480px] sm:w-[680px] sm:h-[680px] rounded-full opacity-50"
            style={{
              background: isMajorTier
                ? 'repeating-conic-gradient(from 0deg, rgba(250,204,21,0.44) 0deg 12deg, transparent 12deg 28deg)'
                : 'repeating-conic-gradient(from 0deg, rgba(56,189,248,0.28) 0deg 14deg, transparent 14deg 32deg)',
            }}
          />

          {/* Center Dashboard Full-Screen Win Modal Plaque */}
          <motion.div
            initial={{ scale: 0.4, opacity: 0, y: 28 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.78, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 20 }}
            className="relative w-full max-w-[380px] sm:max-w-[460px] rounded-3xl border-[3px] px-6 py-7 text-center overflow-hidden"
            style={{
              background: meta.gradientBg,
              borderColor: meta.borderColor,
              boxShadow: meta.glowShadow,
            }}
          >
            {/* Top Celebratory Icon */}
            <motion.div
              animate={{ y: [0, -5, 0] }}
              transition={{ repeat: Infinity, duration: 1.4, ease: 'easeInOut' }}
              className="flex items-center justify-center gap-2 mb-2"
            >
              {tier === 'ultra' ? (
                <Crown className="w-11 h-11 text-yellow-300 drop-shadow-[0_0_16px_rgba(253,224,71,0.95)]" />
              ) : tier === 'mega' ? (
                <Flame className="w-11 h-11 text-rose-300 drop-shadow-[0_0_16px_rgba(251,113,133,0.95)]" />
              ) : tier === 'super' ? (
                <Sparkles className="w-11 h-11 text-emerald-300 drop-shadow-[0_0_16px_rgba(52,211,153,0.95)]" />
              ) : tier === 'big' ? (
                <Trophy className="w-11 h-11 text-amber-300 drop-shadow-[0_0_16px_rgba(251,191,36,0.95)]" />
              ) : (
                <Coins className="w-10 h-10 text-yellow-300 drop-shadow-[0_0_14px_rgba(250,204,21,0.9)]" />
              )}
            </motion.div>

            {/* Tier Headline: YOU WIN! / BIG WIN / SUPER WIN / MEGA WIN / ULTRA WIN */}
            <motion.h2
              animate={{ scale: [1, 1.07, 1] }}
              transition={{ repeat: Infinity, duration: 1.1, ease: 'easeInOut' }}
              className="text-4xl sm:text-6xl font-black tracking-tight leading-none"
              style={{
                background: meta.titleGradient,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 3px 0 rgba(0,0,0,0.88)) drop-shadow(0 8px 20px rgba(0,0,0,0.7))',
              }}
            >
              {meta.title}
            </motion.h2>

            {/* Multiplier / Payline Context */}
            <div className={`mt-2 text-xs sm:text-sm font-extrabold tracking-widest uppercase ${meta.accentText}`}>
              {subtitle ? `${subtitle} · ` : ''}
              {multiplierVal.toFixed(1)}× BET · CHOY WALLET CREDITED
            </div>

            {/* Center Dashboard Animated Amount Box (₱ + Bold Pesos Label e.g. "6 PESOS", "12 PESOS") */}
            <div className="mt-4 py-4 px-4 rounded-2xl bg-black/60 border-2 border-amber-300/80 shadow-inner space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-widest text-amber-200/85">
                Total Amount Won
              </div>
              <div
                className="text-5xl sm:text-6xl font-black font-mono tabular-nums tracking-tight text-white leading-none"
                style={{
                  textShadow: '0 0 26px rgba(250, 204, 21, 0.9), 0 4px 0 rgba(0,0,0,0.95)',
                }}
              >
                ₱{displayAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-base sm:text-lg font-black tracking-widest text-yellow-300 uppercase pt-0.5">
                {formatPesosLabel(displayAmount)}!
              </div>
            </div>

            <button
              type="button"
              onClick={onDismiss}
              className="mt-4 px-6 py-2 rounded-full bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 text-stone-950 font-black text-xs tracking-wider uppercase shadow-lg hover:brightness-105 transition"
            >
              Collect &amp; Continue
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
