import React from 'react';

export interface SwertresOfficialResultPayload {
  drawTime: string;
  digits: [number, number, number];
  drawDate?: string;
  publishedAt: string;
  publishedIso?: string;
}

export interface SwertresDrawWindowInfo {
  nextDrawLabel: string;
  secondsUntilDraw: number;
  withinOneHour: boolean;
  formattedCountdown: string;
}

/**
 * Computes time remaining until the next PCSO 3D Swertres draw (2:00 PM, 5:00 PM, 9:00 PM PHT / UTC+8).
 * Returns `withinOneHour: true` ONLY when remaining time is > 0 and <= 3600 seconds (1 hour).
 */
export function getSwertresDrawWindow(nowMs: number = Date.now()): SwertresDrawWindowInfo {
  // Convert current timestamp to Philippine Time (UTC+8)
  const PHT_OFFSET_MS = 8 * 60 * 60 * 1000;
  const pht = new Date(nowMs + PHT_OFFSET_MS);
  const year = pht.getUTCFullYear();
  const month = pht.getUTCMonth();
  const day = pht.getUTCDate();

  const schedule: Array<{ hour: number; label: string }> = [
    { hour: 14, label: '2:00 PM' },
    { hour: 17, label: '5:00 PM' },
    { hour: 21, label: '9:00 PM' },
  ];

  let targetMs: number | null = null;
  let targetLabel = '2:00 PM';

  for (const slot of schedule) {
    const slotUtcMs = Date.UTC(year, month, day, slot.hour, 0, 0) - PHT_OFFSET_MS;
    if (slotUtcMs > nowMs) {
      targetMs = slotUtcMs;
      targetLabel = slot.label;
      break;
    }
  }

  // If past 9:00 PM PHT, next draw is tomorrow 2:00 PM PHT
  if (targetMs === null) {
    targetMs = Date.UTC(year, month, day + 1, 14, 0, 0) - PHT_OFFSET_MS;
    targetLabel = '2:00 PM';
  }

  const secondsUntilDraw = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const withinOneHour = secondsUntilDraw > 0 && secondsUntilDraw <= 3600;
  const mins = Math.floor(secondsUntilDraw / 60);
  const secs = secondsUntilDraw % 60;
  const formattedCountdown = `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;

  return {
    nextDrawLabel: targetLabel,
    secondsUntilDraw,
    withinOneHour,
    formattedCountdown,
  };
}

// Authentic billiard/pool-ball palette mapped to digits 0-9
const BILLIARD_BALL_STYLES: Record<
  number,
  { bg: string; ring: string; stripe?: boolean }
> = {
  0: {
    bg: 'radial-gradient(circle at 32% 28%, #f8fafc 0%, #cbd5e1 32%, #475569 75%, #0f172a 100%)',
    ring: 'ring-slate-300/70',
  },
  1: {
    bg: 'radial-gradient(circle at 32% 28%, #fef08a 0%, #facc15 35%, #ca8a04 78%, #713f12 100%)',
    ring: 'ring-yellow-300/70',
  },
  2: {
    bg: 'radial-gradient(circle at 32% 28%, #93c5fd 0%, #2563eb 38%, #1d4ed8 76%, #172554 100%)',
    ring: 'ring-blue-300/70',
  },
  3: {
    bg: 'radial-gradient(circle at 32% 28%, #fca5a5 0%, #ef4444 38%, #b91c1c 76%, #450a0a 100%)',
    ring: 'ring-red-300/70',
  },
  4: {
    bg: 'radial-gradient(circle at 32% 28%, #d8b4fe 0%, #9333ea 38%, #6b21a8 76%, #2e1065 100%)',
    ring: 'ring-purple-300/70',
  },
  5: {
    bg: 'radial-gradient(circle at 32% 28%, #fdba74 0%, #f97316 38%, #c2410c 76%, #431407 100%)',
    ring: 'ring-orange-300/70',
  },
  6: {
    bg: 'radial-gradient(circle at 32% 28%, #6ee7b7 0%, #10b981 38%, #047857 76%, #022c22 100%)',
    ring: 'ring-emerald-300/70',
  },
  7: {
    bg: 'radial-gradient(circle at 32% 28%, #fda4af 0%, #9f1239 40%, #881337 76%, #3b0718 100%)',
    ring: 'ring-rose-300/70',
  },
  8: {
    bg: 'radial-gradient(circle at 32% 28%, #64748b 0%, #1e293b 35%, #090d16 74%, #000000 100%)',
    ring: 'ring-slate-400/70',
  },
  9: {
    bg: 'radial-gradient(circle at 32% 28%, #fef08a 0%, #eab308 38%, #a16207 76%, #422006 100%)',
    ring: 'ring-amber-300/80',
    stripe: true,
  },
};

export interface SwertresBallProps {
  digit: number | string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  spinning?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<SwertresBallProps['size']>, { outer: string; inner: string; gloss: string }> = {
  xs: {
    outer: 'w-7 h-7',
    inner: 'w-4 h-4 text-[11px]',
    gloss: 'w-2.5 h-1.5 top-0.5 left-1',
  },
  sm: {
    outer: 'w-9 h-9',
    inner: 'w-5 h-5 text-xs',
    gloss: 'w-3 h-2 top-1 left-1.5',
  },
  md: {
    outer: 'w-11 h-11',
    inner: 'w-6 h-6 text-sm',
    gloss: 'w-3.5 h-2 top-1 left-2',
  },
  lg: {
    outer: 'w-14 h-14 sm:w-16 sm:h-16',
    inner: 'w-7 h-7 sm:w-8 sm:h-8 text-base sm:text-lg',
    gloss: 'w-5 h-2.5 top-1.5 left-2.5',
  },
  xl: {
    outer: 'w-16 h-16 sm:w-20 sm:h-20',
    inner: 'w-8 h-8 sm:w-10 sm:h-10 text-xl sm:text-2xl',
    gloss: 'w-6 h-3 top-2 left-3',
  },
};

export const SwertresBilliardBall: React.FC<SwertresBallProps> = ({
  digit,
  size = 'md',
  spinning = false,
  className = '',
}) => {
  const num = Number(digit);
  const safeDigit = Number.isFinite(num) ? Math.abs(Math.floor(num)) % 10 : 0;
  const displayChar = String(digit).trim() === '?' ? '?' : String(safeDigit);
  const styleCfg = BILLIARD_BALL_STYLES[safeDigit] || BILLIARD_BALL_STYLES[0];
  const sz = SIZE_CLASSES[size];

  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-full shrink-0 select-none ring-1 ${styleCfg.ring} shadow-[0_6px_14px_rgba(0,0,0,0.45),inset_0_-4px_8px_rgba(0,0,0,0.45)] overflow-hidden ${
        spinning ? 'animate-bounce' : ''
      } ${sz.outer} ${className}`}
      style={{ background: styleCfg.bg }}
      aria-label={`Swertres ball ${displayChar}`}
    >
      {/* Classic pool-ball 9-ball white band stripe */}
      {styleCfg.stripe && (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[22%] bg-gradient-to-b from-white/95 to-white/75"
        />
      )}
      {styleCfg.stripe && (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[22%] bg-gradient-to-t from-white/90 to-white/65"
        />
      )}

      {/* Glossy specular highlight */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute rounded-full bg-white/55 blur-[1px] -rotate-20 ${sz.gloss}`}
      />

      {/* Crisp white billiard number circle */}
      <span
        className={`relative z-10 inline-flex items-center justify-center rounded-full bg-gradient-to-b from-white via-slate-50 to-slate-200 text-slate-950 font-black tabular-nums leading-none shadow-[inset_0_1px_2px_rgba(0,0,0,0.22),0_1px_2px_rgba(0,0,0,0.35)] ${sz.inner}`}
      >
        {displayChar}
      </span>
    </span>
  );
};

interface SwertresBallRowProps {
  digits: Array<number | string> | string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  spinning?: boolean;
  gapClassName?: string;
  className?: string;
}

export const SwertresBallRow: React.FC<SwertresBallRowProps> = ({
  digits,
  size = 'md',
  spinning = false,
  gapClassName = 'gap-2',
  className = '',
}) => {
  const list: Array<number | string> =
    typeof digits === 'string'
      ? digits.replace(/[^0-9?]/g, '').split('').slice(0, 3)
      : digits.slice(0, 3);
  const padded = list.length > 0 ? list : ['?', '?', '?'];

  return (
    <div className={`inline-flex items-center ${gapClassName} ${className}`}>
      {padded.map((d, idx) => (
        <SwertresBilliardBall key={idx} digit={d} size={size} spinning={spinning} />
      ))}
    </div>
  );
};
