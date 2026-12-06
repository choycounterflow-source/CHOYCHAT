import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Coins,
  HelpCircle,
  Maximize2,
  Menu,
  Minimize2,
  Minus,
  Plus,
  RotateCw,
  Square,
  Volume2,
  VolumeX,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import type { UserDashboardData } from './UserDashboardPanels';
import {
  SlotWinCelebrationOverlay,
  announceSlotWinTier,
  classifySlotWinTier,
  type SlotWinTier,
} from './SlotWinCelebrationOverlay';
import { SlotTableSidebar, type SlotPlayerUser, type SlotSidebarSpinItem } from './SlotTableSidebar';

interface ChoySlotModalProps {
  currentUser: SlotPlayerUser;
  authToken?: string | null;
  walletBalance: number;
  choyWalletBalance: number;
  onBalanceUpdated: () => void;
  onDashboardUpdated?: (next: UserDashboardData) => void;
  onExit?: () => void;
}

type SlotSymbolId =
  | 'seven'
  | 'diamond'
  | 'crown'
  | 'bar'
  | 'bell'
  | 'cherry'
  | 'wild'
  | 'scatter';

interface SlotSymbolDef {
  id: SlotSymbolId;
  label: string;
  weight: number;
  // Total-bet multiplier for 3, 4, 5 on an active payline
  payouts: [number, number, number];
  cellBg: string;
  accent: string;
}

const COLS = 5;
const ROWS = 3;
const BET_OPTIONS = [1, 2, 3, 5, 10, 20, 30, 50, 100, 200];

const SYMBOLS: Record<SlotSymbolId, SlotSymbolDef> = {
  seven: {
    id: 'seven',
    label: 'TRIPLE 7',
    weight: 7,
    payouts: [6, 18, 52],
    cellBg: 'linear-gradient(180deg, #450a0a 0%, #1c0505 100%)',
    accent: '#f87171',
  },
  diamond: {
    id: 'diamond',
    label: 'DIAMOND',
    weight: 9,
    payouts: [4, 14, 36],
    cellBg: 'linear-gradient(180deg, #0c2340 0%, #061224 100%)',
    accent: '#38bdf8',
  },
  crown: {
    id: 'crown',
    label: 'CROWN',
    weight: 11,
    payouts: [3, 10, 26],
    cellBg: 'linear-gradient(180deg, #3b1d06 0%, #1c0d02 100%)',
    accent: '#fbbf24',
  },
  bar: {
    id: 'bar',
    label: 'GOLD BAR',
    weight: 14,
    payouts: [2, 6, 16],
    cellBg: 'linear-gradient(180deg, #27272a 0%, #121215 100%)',
    accent: '#facc15',
  },
  bell: {
    id: 'bell',
    label: 'BELL',
    weight: 17,
    payouts: [1.5, 4, 12],
    cellBg: 'linear-gradient(180deg, #2e1f08 0%, #140d03 100%)',
    accent: '#fde047',
  },
  cherry: {
    id: 'cherry',
    label: 'CHERRY',
    weight: 20,
    payouts: [1, 3, 8],
    cellBg: 'linear-gradient(180deg, #2f0915 0%, #14040a 100%)',
    accent: '#fb7185',
  },
  wild: {
    id: 'wild',
    label: 'WILD',
    weight: 6.5,
    payouts: [8, 24, 60],
    cellBg: 'linear-gradient(180deg, #4c1d95 0%, #1e0a3c 100%)',
    accent: '#e879f9',
  },
  scatter: {
    id: 'scatter',
    label: 'FREE CARD',
    weight: 4.5,
    payouts: [0, 0, 0],
    cellBg: 'linear-gradient(180deg, #064e3b 0%, #022019 100%)',
    accent: '#34d399',
  },
};

const SYMBOL_LIST = Object.values(SYMBOLS);

// 20 Classic Vegas 5x3 Paylines (row index per column 0..4)
const PAYLINES: number[][] = [
  [1, 1, 1, 1, 1], // 1: Middle straight
  [0, 0, 0, 0, 0], // 2: Top straight
  [2, 2, 2, 2, 2], // 3: Bottom straight
  [0, 1, 2, 1, 0], // 4: V shape
  [2, 1, 0, 1, 2], // 5: Inverted V
  [0, 0, 1, 2, 2], // 6: Diagonal down
  [2, 2, 1, 0, 0], // 7: Diagonal up
  [1, 0, 0, 0, 1], // 8: Top arch
  [1, 2, 2, 2, 1], // 9: Bottom arch
  [0, 1, 1, 1, 0], // 10: Shallow V
  [2, 1, 1, 1, 2], // 11: Shallow dome
  [1, 0, 1, 2, 1], // 12: Wave up-down
  [1, 2, 1, 0, 1], // 13: Wave down-up
  [0, 1, 0, 1, 0], // 14: Zigzag top
  [2, 1, 2, 1, 2], // 15: Zigzag bottom
  [0, 0, 1, 0, 0], // 16: Top dip
  [2, 2, 1, 2, 2], // 17: Bottom peak
  [1, 1, 0, 1, 1], // 18: Center peak
  [1, 1, 2, 1, 1], // 19: Center dip
  [0, 2, 0, 2, 0], // 20: Deep zigzag
];

function drawWeightedSymbol(): SlotSymbolId {
  const total = SYMBOL_LIST.reduce((acc, s) => acc + s.weight, 0);
  let r = Math.random() * total;
  for (const s of SYMBOL_LIST) {
    if (r <= s.weight) return s.id;
    r -= s.weight;
  }
  return 'cherry';
}

function generateOpeningGrid(): SlotSymbolId[][] {
  return [
    ['diamond', 'crown', 'seven', 'crown', 'diamond'],
    ['seven', 'wild', 'seven', 'wild', 'seven'],
    ['bar', 'bell', 'cherry', 'bell', 'bar'],
  ];
}

function generateSpinGrid(): SlotSymbolId[][] {
  return Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => drawWeightedSymbol())
  );
}

interface SpinEvaluation {
  totalWin: number;
  winningCells: Set<string>;
  winningLines: number[];
  scatterCount: number;
  bestSymbolLabel: string | null;
}

function evaluateFiveByThree(grid: SlotSymbolId[][], betAmount: number, isFreeSpin: boolean): SpinEvaluation {
  const winningCells = new Set<string>();
  const winningLines: number[] = [];
  let totalWin = 0;
  let bestSymbolLabel: string | null = null;
  let highestLineWin = 0;

  // Count scatters anywhere on reels
  let scatterCount = 0;
  const scatterCoords: string[] = [];
  for (let r = 0; r < ROWS; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      if (grid[r][c] === 'scatter') {
        scatterCount += 1;
        scatterCoords.push(`${r}-${c}`);
      }
    }
  }
  if (scatterCount >= 3) {
    scatterCoords.forEach((k) => winningCells.add(k));
    // Scatter bonus payout (2x / 6x / 18x for 3/4/5 scatters)
    const scatterBonus = betAmount * (scatterCount >= 5 ? 18 : scatterCount === 4 ? 6 : 2);
    totalWin += scatterBonus;
  }

  // Evaluate each of the 20 paylines left-to-right
  PAYLINES.forEach((line, lineIdx) => {
    const lineSyms = line.map((rowIdx, colIdx) => grid[rowIdx][colIdx]);
    // Find first non-wild symbol
    let targetSym: SlotSymbolId | null = null;
    for (let c = 0; c < COLS; c += 1) {
      const sym = lineSyms[c];
      if (sym === 'scatter') break;
      if (sym !== 'wild') {
        targetSym = sym;
        break;
      }
    }
    if (!targetSym) {
      // Pure wild line starting from col 0
      targetSym = lineSyms[0] === 'wild' ? 'wild' : null;
    }
    if (!targetSym) return;

    let matchCount = 0;
    let hasWildBoost = false;
    for (let c = 0; c < COLS; c += 1) {
      const sym = lineSyms[c];
      if (sym === targetSym || sym === 'wild') {
        if (sym === 'wild' && targetSym !== 'wild') hasWildBoost = true;
        matchCount += 1;
      } else {
        break;
      }
    }

    if (matchCount >= 3) {
      const baseMult = SYMBOLS[targetSym].payouts[matchCount - 3];
      // Scale across 20 paylines while preserving juicy 6x/12x/24x/48x wins
      const freeMult = isFreeSpin ? 2 : 1;
      const wildMult = hasWildBoost ? 1.5 : 1;
      const lineWin = Number(((betAmount * baseMult * wildMult * freeMult) / 2.2).toFixed(2));
      if (lineWin > 0) {
        totalWin = Number((totalWin + lineWin).toFixed(2));
        winningLines.push(lineIdx + 1);
        for (let c = 0; c < matchCount; c += 1) {
          winningCells.add(`${line[c]}-${c}`);
        }
        if (lineWin > highestLineWin) {
          highestLineWin = lineWin;
          bestSymbolLabel = `${matchCount}× ${SYMBOLS[targetSym].label}`;
        }
      }
    }
  });

  return {
    totalWin: Number(totalWin.toFixed(2)),
    winningCells,
    winningLines,
    scatterCount,
    bestSymbolLabel,
  };
}

/** Crisp custom casino vector artwork for every reel symbol */
const SlotSymbolArtwork: React.FC<{ symbolId: SlotSymbolId }> = ({ symbolId }) => {
  switch (symbolId) {
    case 'seven':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_3px_5px_rgba(0,0,0,0.85)]">
          <defs>
            <linearGradient id="s7Red" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fecaca" />
              <stop offset="30%" stopColor="#ef4444" />
              <stop offset="85%" stopColor="#991b1b" />
              <stop offset="100%" stopColor="#450a0a" />
            </linearGradient>
            <linearGradient id="s7Gold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
          </defs>
          <text x="14" y="70" fontSize="54" fontWeight="900" fill="url(#s7Gold)" stroke="#2e1003" strokeWidth="3">7</text>
          <text x="50" y="70" fontSize="54" fontWeight="900" fill="url(#s7Gold)" stroke="#2e1003" strokeWidth="3">7</text>
          <text x="27" y="82" fontSize="72" fontWeight="900" fill="url(#s7Red)" stroke="#fef08a" strokeWidth="3.5">7</text>
        </svg>
      );
    case 'diamond':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_3px_6px_rgba(56,189,248,0.6)]">
          <defs>
            <linearGradient id="diaTop" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="50%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
            <linearGradient id="diaBot" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0ea5e9" />
              <stop offset="100%" stopColor="#1e3a8a" />
            </linearGradient>
          </defs>
          <polygon points="28,18 72,18 90,42 50,86 10,42" fill="url(#diaBot)" stroke="#bae6fd" strokeWidth="3" />
          <polygon points="28,18 72,18 90,42 10,42" fill="url(#diaTop)" />
          <polygon points="35,42 65,42 50,86" fill="#7dd3fc" opacity="0.55" />
          <polygon points="40,18 60,18 65,42 35,42" fill="#f0f9ff" opacity="0.7" />
        </svg>
      );
    case 'crown':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_3px_5px_rgba(0,0,0,0.8)]">
          <defs>
            <linearGradient id="crGold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="50%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#b45309" />
            </linearGradient>
          </defs>
          <path d="M14,72 L10,32 L32,48 L50,20 L68,48 L90,32 L86,72 Z" fill="url(#crGold)" stroke="#fef08a" strokeWidth="3" strokeLinejoin="round" />
          <rect x="14" y="72" width="72" height="12" rx="4" fill="#92400e" stroke="#fde047" strokeWidth="2.5" />
          <circle cx="50" cy="54" r="6" fill="#dc2626" stroke="#fef08a" strokeWidth="2" />
          <circle cx="28" cy="59" r="4.5" fill="#2563eb" stroke="#fef08a" strokeWidth="1.5" />
          <circle cx="72" cy="59" r="4.5" fill="#10b981" stroke="#fef08a" strokeWidth="1.5" />
        </svg>
      );
    case 'bar':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_3px_5px_rgba(0,0,0,0.85)]">
          <defs>
            <linearGradient id="barGold" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="45%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#78350f" />
            </linearGradient>
          </defs>
          <rect x="12" y="20" width="76" height="26" rx="5" fill="url(#barGold)" stroke="#fef08a" strokeWidth="2.5" />
          <rect x="12" y="52" width="76" height="28" rx="5" fill="url(#barGold)" stroke="#fef08a" strokeWidth="2.5" />
          <text x="50" y="39" textAnchor="middle" fontSize="18" fontWeight="900" fill="#451a03">GOLD</text>
          <text x="50" y="73" textAnchor="middle" fontSize="22" fontWeight="900" fill="#451a03">BAR</text>
        </svg>
      );
    case 'bell':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_3px_5px_rgba(0,0,0,0.8)]">
          <defs>
            <linearGradient id="bellGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="50%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#a16207" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="18" r="7" fill="#fde047" stroke="#78350f" strokeWidth="2.5" />
          <path d="M50,22 C30,22 24,42 22,58 L14,72 L86,72 L78,58 C76,42 70,22 50,22 Z" fill="url(#bellGrad)" stroke="#fef08a" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="50" cy="79" r="8" fill="#ca8a04" stroke="#fef08a" strokeWidth="2" />
        </svg>
      );
    case 'cherry':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_3px_5px_rgba(0,0,0,0.8)]">
          <path d="M36,56 C38,34 52,22 66,18 C58,32 58,46 66,58" fill="none" stroke="#4ade80" strokeWidth="5" strokeLinecap="round" />
          <ellipse cx="68" cy="24" rx="13" ry="6" transform="rotate(24 68 24)" fill="#22c55e" stroke="#bbf7d0" strokeWidth="1.5" />
          <circle cx="33" cy="68" r="18" fill="#dc2626" stroke="#fca5a5" strokeWidth="2.5" />
          <circle cx="67" cy="71" r="18" fill="#e11d48" stroke="#fda4af" strokeWidth="2.5" />
          <circle cx="27" cy="62" r="4.5" fill="#fff" opacity="0.65" />
          <circle cx="61" cy="65" r="4.5" fill="#fff" opacity="0.65" />
        </svg>
      );
    case 'wild':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_0_8px_rgba(232,121,249,0.75)]">
          <defs>
            <linearGradient id="wildGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fde047" />
              <stop offset="50%" stopColor="#f43f5e" />
              <stop offset="100%" stopColor="#9333ea" />
            </linearGradient>
          </defs>
          <polygon points="50,8 61,32 88,36 68,54 74,82 50,68 26,82 32,54 12,36 39,32" fill="url(#wildGrad)" stroke="#fef08a" strokeWidth="3" />
          <rect x="10" y="54" width="80" height="28" rx="7" fill="#1e0a3c" stroke="#fde047" strokeWidth="2.5" />
          <text x="50" y="75" textAnchor="middle" fontSize="22" fontWeight="900" fill="#fde047">WILD</text>
        </svg>
      );
    case 'scatter':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_0_8px_rgba(52,211,153,0.7)]">
          <rect x="20" y="12" width="60" height="76" rx="9" fill="#065f46" stroke="#6ee7b7" strokeWidth="3.5" />
          <rect x="27" y="19" width="46" height="62" rx="5" fill="#022c22" stroke="#fde047" strokeWidth="2" />
          <text x="50" y="45" textAnchor="middle" fontSize="15" fontWeight="900" fill="#6ee7b7">FREE</text>
          <text x="50" y="65" textAnchor="middle" fontSize="15" fontWeight="900" fill="#fde047">CARD</text>
        </svg>
      );
  }
};

export const ChoySlotModal: React.FC<ChoySlotModalProps> = ({
  currentUser,
  authToken,
  walletBalance,
  choyWalletBalance,
  onBalanceUpdated,
  onDashboardUpdated,
  onExit,
}) => {
  const [grid, setGrid] = useState<SlotSymbolId[][]>(() => generateOpeningGrid());
  const [spinningCols, setSpinningCols] = useState<boolean[]>([false, false, false, false, false]);
  const [winningCells, setWinningCells] = useState<Set<string>>(() => new Set());
  const [winningLines, setWinningLines] = useState<number[]>([]);
  const [betIndex, setBetIndex] = useState<number>(0); // Default ₱1
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [turbo, setTurbo] = useState<boolean>(false);
  const [autoSpinsLeft, setAutoSpinsLeft] = useState<number>(0);
  const [freeSpinsLeft, setFreeSpinsLeft] = useState<number>(0);
  const [canClaimFreeCard, setCanClaimFreeCard] = useState<boolean>(true);
  const [lastWin, setLastWin] = useState<number>(0);
  const [centerWinFlash, setCenterWinFlash] = useState<{ amount: number; label: string } | null>(null);
  const [winCelebration, setWinCelebration] = useState<{
    tier: SlotWinTier;
    amount: number;
    bet: number;
    subtitle?: string;
  } | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('Bet ₱1+ with Choy Wallet · 20 Paylines · Big/Super/Mega/Ultra Wins!');
  const [localBalanceDelta, setLocalBalanceDelta] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [showSidebar, setShowSidebar] = useState<boolean>(false);
  const [showPaytable, setShowPaytable] = useState<boolean>(false);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState<boolean>(false);

  const [totalSpins, setTotalSpins] = useState<number>(0);
  const [totalWonSession, setTotalWonSession] = useState<number>(0);
  const [spinHistory, setSpinHistory] = useState<SlotSidebarSpinItem[]>([]);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const spinLockRef = useRef<boolean>(false);
  const isMountedRef = useRef<boolean>(true);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const betAmount = BET_OPTIONS[betIndex] ?? 1;
  const displayBalance = Math.max(0, walletBalance + localBalanceDelta);
  const playerLevel = Math.min(99, Math.floor(totalSpins / 10));

  useEffect(() => {
    setLocalBalanceDelta(0);
  }, [walletBalance]);

  useEffect(() => {
    isMountedRef.current = true;
    const onFsChange = () => setIsNativeFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      isMountedRef.current = false;
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  const playReelSfx = useCallback(
    (type: 'spin' | 'stop' | 'win' | 'scatter') => {
      if (!soundEnabled) return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') ctx.resume();
        const now = ctx.currentTime;

        if (type === 'spin') {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(190, now);
          osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
          gain.gain.setValueAtTime(0.13, now);
          gain.gain.linearRampToValueAtTime(0.005, now + 0.15);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.16);
        } else if (type === 'stop') {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(160, now);
          osc.frequency.exponentialRampToValueAtTime(75, now + 0.055);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.linearRampToValueAtTime(0.003, now + 0.06);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.065);
        } else if (type === 'win' || type === 'scatter') {
          const notes = type === 'scatter' ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [440, 554.37, 659.25, 880];
          notes.forEach((f, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, now + idx * 0.07);
            gain.gain.setValueAtTime(0.12, now + idx * 0.07);
            gain.gain.exponentialRampToValueAtTime(0.003, now + idx * 0.07 + 0.22);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + idx * 0.07);
            osc.stop(now + idx * 0.07 + 0.23);
          });
        }
      } catch {
        // ignore Web Audio restriction
      }
    },
    [soundEnabled]
  );

  const handleToggleFullscreen = () => {
    try {
      if (!document.fullscreenElement) {
        const el = rootRef.current || document.documentElement;
        el.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    } catch {
      // fallback CSS fullscreen remains active
    }
  };

  const handleExitTable = () => {
    setAutoSpinsLeft(0);
    try {
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    } catch {
      // ignore
    }
    onExit?.();
  };

  const executeSpin = useCallback(async () => {
    if (spinLockRef.current) return;
    const isFreeSpin = freeSpinsLeft > 0;
    const effectiveBet = isFreeSpin ? 0 : betAmount;

    if (effectiveBet > 0 && displayBalance < effectiveBet) {
      setStatusMessage('Insufficient Choy Wallet (₱) balance! Open sidebar Coins Converter to convert Choy Coins.');
      setAutoSpinsLeft(0);
      return;
    }

    spinLockRef.current = true;
    setIsSpinning(true);
    setWinningCells(new Set());
    setWinningLines([]);
    setCenterWinFlash(null);
    setWinCelebration(null);
    setLastWin(0);
    setTotalSpins((p) => p + 1);
    setStatusMessage(isFreeSpin ? `FREE CARD SPIN (×2 Payouts)!` : `Spinning reels for ₱${betAmount}...`);
    playReelSfx('spin');

    try {
      const token = authToken || localStorage.getItem('choy_session_token');
      if (effectiveBet > 0) {
        const res = await fetch('/api/choy/games/wager', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            amountPhp: effectiveBet,
            gameLabel: 'CHOY SLOT',
            note: `CHOY SLOT 5x3 Bet (₱${effectiveBet.toFixed(2)})`,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Could not place Choy Wallet bet.');
        }
        const updatedDash = data?.userDashboard || data?.ownDashboard;
        if (updatedDash && onDashboardUpdated) {
          onDashboardUpdated(updatedDash);
        } else {
          setLocalBalanceDelta((d) => d - effectiveBet);
        }
      } else {
        setFreeSpinsLeft((prev) => Math.max(0, prev - 1));
      }

      // Engage all 5 reel drums spinning
      setSpinningCols([true, true, true, true, true]);
      const finalGrid = generateSpinGrid();

      const spinCycles = turbo ? 4 : 9;
      for (let step = 0; step < spinCycles; step += 1) {
        if (!isMountedRef.current) return;
        setGrid(generateSpinGrid());
        await new Promise((r) => setTimeout(r, turbo ? 45 : 75));
      }

      // Mechanical staggered stop column-by-column (Col 0 -> 4)
      for (let stopCol = 0; stopCol < COLS; stopCol += 1) {
        if (!isMountedRef.current) return;
        setGrid((prev) =>
          prev.map((row, rIdx) =>
            row.map((cell, cIdx) => (cIdx <= stopCol ? finalGrid[rIdx][cIdx] : drawWeightedSymbol()))
          )
        );
        setSpinningCols((prev) => prev.map((sp, idx) => (idx <= stopCol ? false : sp)));
        playReelSfx('stop');
        await new Promise((r) => setTimeout(r, turbo ? 70 : 145));
      }

      setGrid(finalGrid);
      setSpinningCols([false, false, false, false, false]);

      // Evaluate 20 paylines + scatters
      const evalRes = evaluateFiveByThree(finalGrid, betAmount, isFreeSpin);
      setWinningCells(evalRes.winningCells);
      setWinningLines(evalRes.winningLines);
      setLastWin(evalRes.totalWin);

      if (evalRes.scatterCount >= 3) {
        setFreeSpinsLeft((prev) => prev + 8);
        playReelSfx('scatter');
        setStatusMessage(`3+ FREE CARDS! +8 FREE SPINS UNLOCKED (×2 PAYOUTS)!`);
      }

      const winTier = classifySlotWinTier(evalRes.totalWin, betAmount);
      if (winTier) {
        const winLabel =
          evalRes.bestSymbolLabel ||
          `${evalRes.winningLines.length} Payline${evalRes.winningLines.length === 1 ? '' : 's'}`;
        setWinCelebration({
          tier: winTier,
          amount: evalRes.totalWin,
          bet: betAmount,
          subtitle: winLabel,
        });
        announceSlotWinTier(winTier, soundEnabled, token, evalRes.totalWin);
        if (winTier !== 'win') {
          setStatusMessage(
            `${winTier.toUpperCase()} WIN! +₱${evalRes.totalWin.toFixed(2)} credited to Choy Wallet!`
          );
          setAutoSpinsLeft(0);
        } else {
          setStatusMessage(
            `YOU WIN ₱${evalRes.totalWin.toFixed(2)} (${winLabel}) — credited to Choy Wallet!`
          );
        }
      } else {
        setStatusMessage('No payline hit this spin — tap SPIN to roll again!');
      }

      setTotalWonSession((prev) => Number((prev + evalRes.totalWin).toFixed(2)));
      setSpinHistory((prev) => [
        {
          id: Date.now(),
          bet: effectiveBet,
          win: evalRes.totalWin,
          wasFree: isFreeSpin,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        },
        ...prev.slice(0, 14),
      ]);

      // Credit payout directly to Choy Wallet PHP
      if (evalRes.totalWin > 0) {
        const creditRes = await fetch('/api/choy/games/credit-win', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            amountPhp: evalRes.totalWin,
            gameLabel: 'CHOY SLOT Win',
            note: `CHOY SLOT 5x3 Payout (₱${evalRes.totalWin.toFixed(2)})`,
          }),
        }).catch(() => null);
        const cJson = creditRes ? await creditRes.json().catch(() => ({})) : {};
        const updatedDash = cJson?.userDashboard || cJson?.ownDashboard;
        if (updatedDash && onDashboardUpdated) {
          onDashboardUpdated(updatedDash);
        } else {
          setLocalBalanceDelta((d) => d + evalRes.totalWin);
        }
        onBalanceUpdated();
      }
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Spin error. Try again.');
      setAutoSpinsLeft(0);
    } finally {
      spinLockRef.current = false;
      if (isMountedRef.current) {
        setIsSpinning(false);
        setAutoSpinsLeft((prev) => (prev > 0 ? prev - 1 : 0));
      }
    }
  }, [
    authToken,
    betAmount,
    displayBalance,
    freeSpinsLeft,
    onBalanceUpdated,
    onDashboardUpdated,
    playReelSfx,
    soundEnabled,
    turbo,
  ]);

  // Auto-spin loop
  useEffect(() => {
    if (autoSpinsLeft > 0 && !isSpinning && !winCelebration) {
      const t = window.setTimeout(() => {
        void executeSpin();
      }, turbo ? 350 : 750);
      return () => window.clearTimeout(t);
    }
  }, [autoSpinsLeft, isSpinning, winCelebration, turbo, executeSpin]);

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[100] w-screen h-[100dvh] bg-[#07020a] text-white flex items-center justify-center overflow-hidden select-none"
    >
      {/* Vegas Ambient Floor Glow */}
      <div
        className="pointer-events-none absolute inset-0 opacity-65"
        style={{
          background:
            'radial-gradient(circle at 50% 25%, rgba(180,83,9,0.38) 0%, rgba(127,29,29,0.28) 45%, rgba(7,2,10,1) 85%)',
        }}
      />

      {/* Full-Height Slot Cabinet Container */}
      <div className="relative z-10 w-full max-w-[920px] h-full flex flex-col justify-between bg-gradient-to-b from-[#23060a] via-[#130408] to-[#080205] border-x border-amber-500/35 shadow-[0_0_80px_rgba(0,0,0,0.95)] overflow-hidden">
        {/* Left Vertical CHOY Sidebar Handle */}
        <button
          type="button"
          onClick={() => setShowSidebar(true)}
          aria-label="Open Playing Table Sidebar"
          className="absolute left-0 top-1/2 -translate-y-1/2 z-30 px-1.5 py-4 rounded-r-xl bg-gradient-to-b from-amber-500 via-amber-700 to-stone-950 border-y border-r border-amber-300/80 shadow-lg hover:brightness-110 transition"
        >
          <span className="block text-[10px] font-black tracking-widest text-amber-50 [writing-mode:vertical-rl] rotate-180">
            SIDEBAR
          </span>
        </button>

        {/* ==================== TOP MARQUEE HEADER ==================== */}
        <div className="px-3 sm:px-5 pt-2.5 pb-2 border-b border-amber-500/35 bg-gradient-to-b from-[#3d0a0f] to-[#1e0508] shrink-0">
          <div className="flex items-center justify-between gap-2">
            {/* Left controls: Sidebar + Exit + Fullscreen */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setShowSidebar(true)}
                title="Open Playing Table Sidebar"
                className="w-9 h-9 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/60 flex items-center justify-center text-amber-200 transition"
              >
                <Menu className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleExitTable}
                title="Exit to CHOY SLOT Table"
                className="w-9 h-9 rounded-xl bg-black/45 hover:bg-black/70 border border-white/20 flex items-center justify-center text-slate-200 transition"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleToggleFullscreen}
                title={isNativeFullscreen ? 'Exit Full Screen' : 'Full Screen'}
                className="w-9 h-9 rounded-xl bg-black/45 hover:bg-black/70 border border-white/20 flex items-center justify-center text-slate-200 transition"
              >
                {isNativeFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            </div>

            {/* Center Metallic Vegas Marquee Title */}
            <div className="text-center min-w-0">
              <h1
                className="text-xl sm:text-3xl font-black tracking-wider leading-none"
                style={{
                  background: 'linear-gradient(180deg, #fffbeb 0%, #fde047 45%, #f59e0b 80%, #b45309 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  filter: 'drop-shadow(0 2px 0 #3b0a0a)',
                }}
              >
                CHOY SLOT 777
              </h1>
              <div className="text-[10px] sm:text-[11px] font-bold text-amber-200/80 tracking-wide">
                20 Paylines · Choy Wallet Only · {freeSpinsLeft > 0 ? `${freeSpinsLeft} FREE SPINS ACTIVE` : 'Grand 48× Ultra Win'}
              </div>
            </div>

            {/* Right controls: Sound + Paytable */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setSoundEnabled((s) => !s)}
                aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
                className="w-9 h-9 rounded-xl bg-black/45 hover:bg-black/70 border border-white/20 flex items-center justify-center text-amber-200 transition"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => setShowPaytable(true)}
                aria-label="Paytable and win tiers"
                className="w-9 h-9 rounded-xl bg-black/45 hover:bg-black/70 border border-amber-400/50 flex items-center justify-center text-amber-300 transition"
              >
                <HelpCircle className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 4-Tier Jackpot Marquee Strip (exact ₱6 / ₱12 / ₱24 / ₱48 scale!) */}
          <div className="mt-2 grid grid-cols-4 gap-1.5 sm:gap-2.5 text-center">
            {[
              { label: 'BIG WIN', mult: 6, cls: 'from-amber-700/85 to-amber-950 border-amber-400/70 text-amber-200' },
              { label: 'SUPER WIN', mult: 12, cls: 'from-emerald-700/85 to-emerald-950 border-emerald-400/70 text-emerald-200' },
              { label: 'MEGA WIN', mult: 24, cls: 'from-rose-700/85 to-rose-950 border-rose-400/70 text-rose-200' },
              { label: 'ULTRA WIN', mult: 48, cls: 'from-fuchsia-700/85 to-purple-950 border-yellow-300/80 text-yellow-200' },
            ].map((tier) => (
              <div
                key={tier.label}
                className={`rounded-xl bg-gradient-to-b ${tier.cls} border py-1 px-1.5 shadow-inner`}
              >
                <div className="text-[9px] sm:text-[10px] font-black tracking-wider leading-tight">
                  {tier.label}
                </div>
                <div className="font-mono font-black text-xs sm:text-sm text-white tabular-nums">
                  ₱{(betAmount * tier.mult).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ==================== CENTER 5×3 REALISTIC REEL CABINET ==================== */}
        <div className="relative flex-1 min-h-0 flex flex-col items-center justify-center px-3 sm:px-6 py-2">
          {/* Metallic Gold Bezel Frame */}
          <div
            className="relative w-full max-w-[780px] rounded-2xl p-2 sm:p-3 border-[3px] border-amber-400/90 shadow-[0_14px_45px_rgba(0,0,0,0.9),inset_0_2px_10px_rgba(254,240,138,0.4)]"
            style={{
              background: 'linear-gradient(180deg, #92400e 0%, #451a03 20%, #1c0703 80%, #78350f 100%)',
            }}
          >
            {/* Inner Dark Mechanical Reel Drum Window */}
            <div className="relative rounded-xl bg-[#050307] p-1.5 sm:p-2.5 border-2 border-stone-800 shadow-[inset_0_14px_24px_rgba(0,0,0,0.95),inset_0_-14px_24px_rgba(0,0,0,0.95)] overflow-hidden">
              {/* Top & Bottom Cylindrical Drum Shading */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-black/70 to-transparent z-10" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-black/70 to-transparent z-10" />

              {/* 5 Columns × 3 Rows */}
              <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
                {Array.from({ length: COLS }).map((_, colIdx) => {
                  const colSpinning = spinningCols[colIdx];
                  return (
                    <div
                      key={colIdx}
                      className="rounded-lg bg-gradient-to-b from-stone-900 via-stone-950 to-stone-900 border border-amber-500/25 p-1 sm:p-1.5 flex flex-col gap-1.5 sm:gap-2 overflow-hidden"
                    >
                      {Array.from({ length: ROWS }).map((__, rowIdx) => {
                        const symId = grid[rowIdx][colIdx];
                        const symDef = SYMBOLS[symId];
                        const coordKey = `${rowIdx}-${colIdx}`;
                        const isWinner = winningCells.has(coordKey);
                        return (
                          <motion.div
                            key={`${colIdx}-${rowIdx}`}
                            animate={
                              colSpinning
                                ? { y: [0, 8, -8, 0], filter: 'blur(1.5px)' }
                                : isWinner
                                  ? { scale: [1, 1.07, 1], filter: 'blur(0px)' }
                                  : { y: 0, scale: 1, filter: 'blur(0px)' }
                            }
                            transition={
                              colSpinning
                                ? { repeat: Infinity, duration: 0.14 }
                                : isWinner
                                  ? { repeat: Infinity, duration: 0.85 }
                                  : { type: 'spring', stiffness: 420, damping: 22 }
                            }
                            className={`relative aspect-square rounded-lg p-1.5 sm:p-2 flex flex-col items-center justify-center border transition ${
                              isWinner
                                ? 'border-yellow-300 shadow-[0_0_20px_rgba(250,204,21,0.95)] ring-2 ring-amber-300/80 z-10'
                                : 'border-white/10'
                            }`}
                            style={{ background: symDef.cellBg }}
                          >
                            <div className="w-[82%] h-[82%]">
                              <SlotSymbolArtwork symbolId={symId} />
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {/* Center Regular Win Plaque (for wins below 6x threshold) */}
              <AnimatePresence>
                {centerWinFlash && !winCelebration && (
                  <motion.div
                    initial={{ scale: 0.65, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.8, opacity: 0 }}
                    onClick={() => setCenterWinFlash(null)}
                    className="absolute inset-0 z-20 flex items-center justify-center bg-black/35 cursor-pointer"
                  >
                    <div className="px-6 py-3.5 rounded-2xl bg-gradient-to-b from-amber-900/95 to-stone-950/95 border-2 border-yellow-300 shadow-[0_0_40px_rgba(250,204,21,0.7)] text-center">
                      <div className="text-[11px] font-black uppercase tracking-widest text-amber-300">
                        {centerWinFlash.label}
                      </div>
                      <div className="text-3xl sm:text-4xl font-black font-mono tabular-nums text-white drop-shadow">
                        +₱{centerWinFlash.amount.toFixed(2)}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Live Status Ticker Bar */}
          <div className="mt-2 w-full max-w-[780px] flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-black/55 border border-amber-500/30 text-xs">
            <span className="font-semibold text-amber-100 truncate">{statusMessage}</span>
            {winningLines.length > 0 && (
              <span className="font-mono font-bold text-amber-300 whitespace-nowrap shrink-0">
                Lines: {winningLines.slice(0, 4).join(', ')}{winningLines.length > 4 ? '…' : ''}
              </span>
            )}
          </div>
        </div>

        {/* ==================== BOTTOM CASINO CONTROL CONSOLE ==================== */}
        <div className="px-3 sm:px-5 pt-2.5 pb-3 border-t-2 border-amber-500/60 bg-gradient-to-b from-[#2c090c] via-[#170406] to-[#080203] shrink-0">
          {/* Balance & Center Win Readout Row */}
          <div className="max-w-[780px] mx-auto grid grid-cols-3 gap-2 mb-2.5">
            <button
              type="button"
              onClick={() => setShowSidebar(true)}
              className="rounded-xl bg-black/60 border border-emerald-500/40 px-2.5 py-1.5 text-left hover:border-emerald-400 transition"
            >
              <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-300">
                <Wallet className="w-3 h-3" />
                <span>Choy Wallet</span>
              </div>
              <div className="font-mono font-black text-sm sm:text-base text-white tabular-nums truncate">
                ₱{displayBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </button>

            <div className="rounded-xl bg-black/75 border-2 border-amber-400/75 px-2.5 py-1.5 text-center shadow-[0_0_16px_rgba(250,204,21,0.22)]">
              <div className="text-[10px] font-black tracking-widest text-amber-300 uppercase">
                WIN AMOUNT
              </div>
              <div className="font-mono font-black text-base sm:text-xl text-yellow-300 tabular-nums">
                ₱{lastWin.toFixed(2)}
              </div>
            </div>

            <div className="rounded-xl bg-black/60 border border-amber-500/35 px-2.5 py-1.5 text-right">
              <div className="text-[10px] font-bold text-amber-300">
                BET (20 LINES)
              </div>
              <div className="font-mono font-black text-sm sm:text-base text-white tabular-nums">
                ₱{betAmount.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Primary Action Controls */}
          <div className="max-w-[780px] mx-auto flex items-center justify-between gap-2 sm:gap-4">
            {/* Bet Minus / Plus Stepper */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={isSpinning || betIndex === 0}
                onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
                aria-label="Decrease bet"
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-stone-900 hover:bg-stone-800 border-2 border-amber-500/55 disabled:opacity-40 flex items-center justify-center text-amber-200 transition active:scale-95"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={isSpinning || betIndex === BET_OPTIONS.length - 1}
                onClick={() => setBetIndex((i) => Math.min(BET_OPTIONS.length - 1, i + 1))}
                aria-label="Increase bet"
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-stone-900 hover:bg-stone-800 border-2 border-amber-500/55 disabled:opacity-40 flex items-center justify-center text-amber-200 transition active:scale-95"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* GIANT GOLD SPIN BUTTON */}
            <button
              type="button"
              onClick={() => {
                if (autoSpinsLeft > 0) {
                  setAutoSpinsLeft(0);
                } else {
                  void executeSpin();
                }
              }}
              disabled={isSpinning && autoSpinsLeft === 0}
              className="relative px-7 sm:px-10 h-14 sm:h-16 rounded-full border-[3px] border-yellow-100 shadow-[0_0_28px_rgba(250,204,21,0.75)] flex items-center justify-center gap-2 text-stone-950 font-black text-base sm:text-xl tracking-wider transition active:scale-95 disabled:opacity-75"
              style={{
                background: 'linear-gradient(180deg, #fef08a 0%, #facc15 45%, #d97706 100%)',
              }}
            >
              {autoSpinsLeft > 0 ? (
                <>
                  <Square className="w-5 h-5 fill-stone-950" />
                  <span className="tabular-nums">STOP ({autoSpinsLeft})</span>
                </>
              ) : (
                <>
                  <RotateCw className={`w-6 h-6 ${isSpinning ? 'animate-spin' : ''}`} strokeWidth={2.75} />
                  <span>{freeSpinsLeft > 0 ? `FREE (${freeSpinsLeft})` : 'SPIN'}</span>
                </>
              )}
            </button>

            {/* Auto Spin & Turbo Buttons */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAutoSpinsLeft((prev) => (prev > 0 ? 0 : 20))}
                className={`h-10 sm:h-11 px-3 rounded-xl border-2 text-xs font-black transition ${
                  autoSpinsLeft > 0
                    ? 'bg-amber-400 text-stone-950 border-yellow-100'
                    : 'bg-stone-900 hover:bg-stone-800 text-amber-200 border-amber-500/50'
                }`}
              >
                AUTO
              </button>
              <button
                type="button"
                onClick={() => setTurbo((t) => !t)}
                aria-label="Toggle Turbo spin"
                className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl border-2 flex items-center justify-center transition ${
                  turbo
                    ? 'bg-orange-500 text-stone-950 border-yellow-200 shadow-[0_0_16px_rgba(249,115,22,0.8)]'
                    : 'bg-stone-900 hover:bg-stone-800 text-amber-200 border-amber-500/50'
                }`}
              >
                <Zap className={`w-5 h-5 ${turbo ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== PLAYING TABLE SIDEBAR ==================== */}
      <SlotTableSidebar
        open={showSidebar}
        onClose={() => setShowSidebar(false)}
        gameTitle="CHOY SLOT 777"
        currentUser={currentUser}
        authToken={authToken}
        walletBalance={displayBalance}
        choyCoinsBalance={choyWalletBalance}
        playerLevel={playerLevel}
        totalSpins={totalSpins}
        totalWonSession={totalWonSession}
        freeSpinsLeft={freeSpinsLeft}
        canClaimFreeCard={canClaimFreeCard}
        onClaimFreeCard={() => {
          if (!canClaimFreeCard) return;
          setCanClaimFreeCard(false);
          setFreeSpinsLeft((prev) => prev + 1);
          setStatusMessage('FREE CARD CLAIMED! +1 Free Spin (×2 Payouts) ready!');
          playReelSfx('scatter');
        }}
        onQuickSpin={() => void executeSpin()}
        isSpinning={isSpinning}
        spinHistory={spinHistory}
        onDashboardUpdated={onDashboardUpdated}
        onExit={handleExitTable}
      />

      {/* ==================== FULL-SCREEN WIN CELEBRATION (YOU WIN / BIG / SUPER / MEGA / ULTRA WIN) ==================== */}
      <SlotWinCelebrationOverlay
        tier={winCelebration?.tier ?? null}
        amount={winCelebration?.amount ?? 0}
        betAmount={winCelebration?.bet ?? betAmount}
        subtitle={winCelebration?.subtitle}
        onDismiss={() => setWinCelebration(null)}
      />

      {/* ==================== PAYTABLE & RULES MODAL ==================== */}
      <AnimatePresence>
        {showPaytable && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowPaytable(false)}
            className="fixed inset-0 z-[125] bg-black/80 flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[85vh] overflow-y-auto rounded-2xl bg-[#1a070b] border-2 border-amber-500/70 p-4 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-amber-500/30 pb-2">
                <div className="flex items-center gap-2 text-sm font-black text-amber-300">
                  <Coins className="w-4 h-4" />
                  <span>CHOY SLOT 777 · Paytable &amp; Win Tiers</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPaytable(false)}
                  className="text-amber-200 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-amber-950/70 border border-amber-400/50">
                  <div className="font-black text-amber-300">BIG WIN (6×)</div>
                  <div className="text-amber-100/80">Bet ₱1 → Win ₱6+</div>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-950/70 border border-emerald-400/50">
                  <div className="font-black text-emerald-300">SUPER WIN (12×)</div>
                  <div className="text-emerald-100/80">Bet ₱1 → Win ₱12+</div>
                </div>
                <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-400/50">
                  <div className="font-black text-rose-300">MEGA WIN (24×)</div>
                  <div className="text-rose-100/80">Bet ₱1 → Win ₱24+</div>
                </div>
                <div className="p-2.5 rounded-xl bg-purple-950/70 border border-yellow-300/60">
                  <div className="font-black text-yellow-300">ULTRA WIN (48×)</div>
                  <div className="text-purple-100/80">Bet ₱1 → Win ₱48+</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {SYMBOL_LIST.map((sym) => (
                  <div
                    key={sym.id}
                    className="flex items-center gap-2.5 p-2 rounded-xl bg-black/45 border border-amber-500/25"
                  >
                    <div className="w-11 h-11 shrink-0 rounded-lg p-1" style={{ background: sym.cellBg }}>
                      <SlotSymbolArtwork symbolId={sym.id} />
                    </div>
                    <div className="min-w-0 text-[11px]">
                      <div className="font-black text-amber-200">{sym.label}</div>
                      {sym.id === 'scatter' ? (
                        <div className="text-emerald-300 font-semibold">3+ = 8 Free Spins</div>
                      ) : (
                        <div className="font-mono text-slate-300 tabular-nums">
                          3:{sym.payouts[0]}× · 4:{sym.payouts[1]}× · 5:{sym.payouts[2]}×
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
