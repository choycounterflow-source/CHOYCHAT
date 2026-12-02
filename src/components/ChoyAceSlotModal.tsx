import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Coins,
  Headphones,
  History,
  Layers,
  RotateCw,
  Settings,
  Square,
  Trophy,
  Volume2,
  VolumeX,
  Wifi,
  X,
  Zap,
} from 'lucide-react';
import {
  MiniWildCrownBadge,
  SuperAceCardBack,
  SuperAceCardFace,
  type SuperAceCardData,
  type SuperAceSymbolId,
} from './SuperAceCardArtwork';

interface ChoyAceSlotModalProps {
  currentUser: { id: string; name: string };
  authToken?: string | null;
  walletBalance: number;
  choyWalletBalance: number;
  onBalanceUpdated: () => void;
  onDashboardUpdated?: (next: any) => void;
}

interface SpinHistoryRecord {
  id: number;
  bet: number;
  win: number;
  maxCombo: number;
  wasFree: boolean;
  time: string;
}

const COLS = 5;
const BET_OPTIONS = [0.5, 1, 2, 3, 5, 8, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200];
const AUTO_SPIN_OPTIONS = [10, 50, 100, 1000];

const REGULAR_SYMBOLS: SuperAceSymbolId[] = [
  'ace',
  'king',
  'queen',
  'jack',
  'spade',
  'heart',
  'diamond',
  'club',
];

// Paytable multipliers (base bet multiplier per way for 3, 4, 5 consecutive columns)
const PAYTABLE: Record<SuperAceSymbolId, [number, number, number]> = {
  ace: [0.5, 1.5, 2.5],
  king: [0.4, 1.2, 2.0],
  queen: [0.3, 0.9, 1.5],
  jack: [0.2, 0.6, 1.0],
  spade: [0.1, 0.3, 0.5],
  heart: [0.1, 0.3, 0.5],
  diamond: [0.05, 0.15, 0.25],
  club: [0.05, 0.15, 0.25],
  wild_small: [0, 0, 0],
  wild_big: [0, 0, 0],
  scatter: [0, 0, 0],
};

// Default RTP weighted table (~96.5% theoretical RTP with cascades & golden wilds)
const WEIGHTED_POOL: Array<{ symbolId: SuperAceSymbolId; weight: number }> = [
  { symbolId: 'ace', weight: 9 },
  { symbolId: 'king', weight: 10 },
  { symbolId: 'queen', weight: 11 },
  { symbolId: 'jack', weight: 12 },
  { symbolId: 'spade', weight: 14 },
  { symbolId: 'heart', weight: 14 },
  { symbolId: 'diamond', weight: 15 },
  { symbolId: 'club', weight: 15 },
  { symbolId: 'scatter', weight: 3.2 },
];

let uidCounter = 1;
function nextUid(prefix = 'c'): string {
  uidCounter += 1;
  return `${prefix}-${uidCounter}-${Math.random().toString(36).slice(2, 6)}`;
}

function drawCard(col: number, allowSpecial = true): SuperAceCardData {
  const totalWeight = WEIGHTED_POOL.reduce((acc, item) => acc + item.weight, 0);
  let r = Math.random() * totalWeight;
  let picked: SuperAceSymbolId = 'spade';
  for (const item of WEIGHTED_POOL) {
    if (!allowSpecial && item.symbolId === 'scatter') continue;
    if (r <= item.weight) {
      picked = item.symbolId;
      break;
    }
    r -= item.weight;
  }

  // Golden cards appear on middle reels (cols 1, 2, 3) just like authentic Super Ace
  const isMiddleCol = col >= 1 && col <= 3;
  const isGolden =
    allowSpecial &&
    picked !== 'scatter' &&
    isMiddleCol &&
    Math.random() < 0.24;

  return {
    uid: nextUid('card'),
    symbolId: picked,
    isGolden,
  };
}

/**
 * Exact iconic opening board from the user's screenshots:
 * Col 0: A, A, A, A | Col 1: Golden K, K, K, K | Col 2: Q, Q, Q, Q | Col 3: J, J, J, J | Col 4: ♠, ♠, ♠, ♠
 */
function buildSignatureOpeningGrid(rows = 4): SuperAceCardData[][] {
  const colSymbols: SuperAceSymbolId[] = ['ace', 'king', 'queen', 'jack', 'spade'];
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: COLS }, (_, col) => ({
      uid: nextUid(`init-${row}-${col}`),
      symbolId: colSymbols[col],
      isGolden: row === 0 && col === 1, // Golden K in Row 1 Col 2 matching Screenshots 2 & 3!
    }))
  );
}

function generateFreshGrid(rows = 4, forceScatterBonus = false): SuperAceCardData[][] {
  const grid = Array.from({ length: rows }, () =>
    Array.from({ length: COLS }, (_, col) => drawCard(col, true))
  );
  if (forceScatterBonus) {
    // Place 3 guaranteed CHOY ACE Joker Scatters across distinct columns
    const cols = [0, 2, 4];
    cols.forEach((c) => {
      const r = Math.floor(Math.random() * rows);
      grid[r][c] = { uid: nextUid('bonus-sc'), symbolId: 'scatter', isGolden: false };
    });
  }
  return grid;
}

interface WaysEvaluation {
  winningCoords: Set<string>;
  basePayout: number;
  winningSymbols: SuperAceSymbolId[];
  scatterCount: number;
}

/**
 * Authentic 1,024-Ways Left-to-Right Evaluator:
 * A symbol wins ONLY if it (or a Wild) appears in Column 0, Column 1, AND Column 2 consecutively
 * (and optionally Col 3 & Col 4). If Column 1 has no match, the chain breaks and cannot win.
 */
function evaluateWays(grid: SuperAceCardData[][], bet: number): WaysEvaluation {
  const rows = grid.length;
  const winningCoords = new Set<string>();
  const winningSymbols: SuperAceSymbolId[] = [];
  let basePayout = 0;
  let scatterCount = 0;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < COLS; c += 1) {
      if (grid[r][c].symbolId === 'scatter') {
        scatterCount += 1;
      }
    }
  }

  for (const sym of REGULAR_SYMBOLS) {
    const colMatches: number[][] = [];
    for (let c = 0; c < COLS; c += 1) {
      const rowsInCol: number[] = [];
      for (let r = 0; r < rows; r += 1) {
        const cell = grid[r][c];
        if (cell.symbolId === sym || cell.symbolId === 'wild_small' || cell.symbolId === 'wild_big') {
          rowsInCol.push(r);
        }
      }
      if (rowsInCol.length === 0) {
        break; // Consecutive chain broken!
      }
      colMatches.push(rowsInCol);
    }

    if (colMatches.length >= 3) {
      const ways = colMatches.reduce((prod, arr) => prod * arr.length, 1);
      const payIndex = Math.min(2, colMatches.length - 3);
      const symbolPay = PAYTABLE[sym][payIndex];
      basePayout += bet * symbolPay * ways;
      winningSymbols.push(sym);
      colMatches.forEach((rowsInCol, c) => {
        rowsInCol.forEach((r) => winningCoords.add(`${r}-${c}`));
      });
    }
  }

  return { winningCoords, basePayout, winningSymbols, scatterCount };
}

function formatMoney(val: number): string {
  return val.toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
}

const INTRO_SLIDES = [
  {
    id: 'combos',
    caption: 'Getting more combos will lead to higher multiplier.',
  },
  {
    id: 'golden',
    caption: 'Eliminate Golden Cards to flip them into Small or Big Joker Wilds!',
  },
  {
    id: 'freespins',
    caption: 'Land 3 CHOY ACE Joker Scatters to win 10 Free Spins with ×2 to ×10 combos!',
  },
];

export const ChoyAceSlotModal: React.FC<ChoyAceSlotModalProps> = ({
  authToken,
  walletBalance,
  choyWalletBalance,
  onBalanceUpdated,
  onDashboardUpdated,
}) => {
  // Screen flow: 'intro' (Screenshot 4) -> 'ready' (Screenshot 1 PLAY) -> 'playing' (Screenshots 2 & 3)
  const [screen, setScreen] = useState<'intro' | 'ready' | 'playing'>(() => {
    try {
      return localStorage.getItem('choy_ace_skip_intro') === '1' ? 'ready' : 'intro';
    } catch {
      return 'intro';
    }
  });
  const [dontShowIntro, setDontShowIntro] = useState<boolean>(false);
  const [introSlideIdx, setIntroSlideIdx] = useState<number>(0);

  const [currency, setCurrency] = useState<'wallet' | 'choy_wallet'>('wallet');
  const [betAmount, setBetAmount] = useState<number>(1);
  const [boardRows, setBoardRows] = useState<4 | 6>(4); // 5x4 Super Ace Classic default; 5x6 Extended selectable
  const [localBalanceDelta, setLocalBalanceDelta] = useState<number>(0);

  // Core poker card board
  const [grid, setGrid] = useState<SuperAceCardData[][]>(() => buildSignatureOpeningGrid(4));
  const [spinSeq, setSpinSeq] = useState<number>(0);
  const [winningKeys, setWinningKeys] = useState<Set<string>>(() => new Set());
  const [breakingKeys, setBreakingKeys] = useState<Set<string>>(() => new Set());
  const [flippingKeys, setFlippingKeys] = useState<Set<string>>(() => new Set());
  const [clonedWildKeys, setClonedWildKeys] = useState<Set<string>>(() => new Set());

  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [turboMode, setTurboMode] = useState<0 | 1 | 2>(0); // 0 = No Flash, 1 = 1 Flash, 2 = 2 Flashes
  const [comboIndex, setComboIndex] = useState<number>(0); // 0..3 -> [1,2,3,5] or [2,4,6,10]
  const [freeSpinsLeft, setFreeSpinsLeft] = useState<number>(0);
  const [freeGameTotalWin, setFreeGameTotalWin] = useState<number>(0);
  const [freeGameBanner, setFreeGameBanner] = useState<{ mode: 'start' | 'summary'; amount?: number; spins?: number } | null>(null);
  const [floatingCascadeWin, setFloatingCascadeWin] = useState<{ id: number; mult: number; amount: number } | null>(null);
  const [lastWin, setLastWin] = useState<number>(0);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const [bigWinOverlay, setBigWinOverlay] = useState<{ title: string; amount: number } | null>(null);

  // Player level, side drawer & spin history
  const [totalSpins, setTotalSpins] = useState<number>(0);
  const [totalWonSession, setTotalWonSession] = useState<number>(0);
  const [spinHistory, setSpinHistory] = useState<SpinHistoryRecord[]>([]);
  const [showSideDrawer, setShowSideDrawer] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  // Popover modals
  const [showBetModal, setShowBetModal] = useState<boolean>(false);
  const [showAutoModal, setShowAutoModal] = useState<boolean>(false);
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [showBuyBonusConfirm, setShowBuyBonusConfirm] = useState<boolean>(false);

  // Auto Spin state + Tap/Hold setting behavior matching Screenshots 2 & 3
  const [autoSpinsRemaining, setAutoSpinsRemaining] = useState<number>(0);
  const [defaultAutoCount, setDefaultAutoCount] = useState<number>(50);
  const [stopOnFreeSpins, setStopOnFreeSpins] = useState<boolean>(true);
  const [stopOnBigWin, setStopOnBigWin] = useState<boolean>(true);
  const [autoHintFlip, setAutoHintFlip] = useState<boolean>(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const spinLockRef = useRef<boolean>(false);
  const holdTimerRef = useRef<number | null>(null);
  const didLongPressRef = useRef<boolean>(false);

  // Alternate "Tap to autoplay" / "Hold for setting" hint subtly matching Screenshots 2 & 3
  useEffect(() => {
    const id = window.setInterval(() => setAutoHintFlip((f) => !f), 3200);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Reset local delta whenever parent pushes fresh balances
  useEffect(() => {
    setLocalBalanceDelta(0);
  }, [walletBalance, choyWalletBalance, currency]);

  const rawAvailable = currency === 'wallet' ? walletBalance : choyWalletBalance;
  const displayBalance = Math.max(0, rawAvailable + localBalanceDelta);
  const playerLevel = Math.min(99, Math.floor(totalSpins / 10));
  const multipliers = freeSpinsLeft > 0 ? [2, 4, 6, 10] : [1, 2, 3, 5];

  const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

  const playSound = useCallback(
    (type: 'spin' | 'drop' | 'wild' | 'break' | 'win' | 'jackpot') => {
      if (!soundEnabled) return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          ctx.resume();
        }
        const now = ctx.currentTime;

        if (type === 'spin') {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(240, now);
          osc.frequency.exponentialRampToValueAtTime(640, now + 0.11);
          gain.gain.setValueAtTime(0.14, now);
          gain.gain.linearRampToValueAtTime(0.005, now + 0.12);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.12);
        } else if (type === 'drop') {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(360, now);
          osc.frequency.exponentialRampToValueAtTime(115, now + 0.065);
          gain.gain.setValueAtTime(0.09, now);
          gain.gain.linearRampToValueAtTime(0.005, now + 0.07);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.07);
        } else if (type === 'wild') {
          [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + idx * 0.055);
            gain.gain.setValueAtTime(0.11, now + idx * 0.055);
            gain.gain.linearRampToValueAtTime(0.005, now + idx * 0.055 + 0.14);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + idx * 0.055);
            osc.stop(now + idx * 0.055 + 0.15);
          });
        } else if (type === 'break') {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(420, now);
          osc.frequency.exponentialRampToValueAtTime(120, now + 0.13);
          gain.gain.setValueAtTime(0.14, now);
          gain.gain.linearRampToValueAtTime(0.005, now + 0.14);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.14);
        } else if (type === 'win' || type === 'jackpot') {
          const notes =
            type === 'jackpot'
              ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
              : [440, 554.37, 659.25, 880];
          notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + idx * 0.08);
            gain.gain.setValueAtTime(0.14, now + idx * 0.08);
            gain.gain.linearRampToValueAtTime(0.005, now + idx * 0.08 + 0.24);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + idx * 0.08);
            osc.stop(now + idx * 0.08 + 0.25);
          });
        }
      } catch {
        // Ignore browser audio autoplay restrictions
      }
    },
    [soundEnabled]
  );

  const executeSpin = useCallback(
    async (options?: { forceBonus?: boolean; skipWager?: boolean }) => {
      if (spinLockRef.current) return;
      const isFreeSpin = freeSpinsLeft > 0 || Boolean(options?.skipWager);
      const effectiveBet = isFreeSpin ? 0 : betAmount;

      if (effectiveBet > 0 && displayBalance < effectiveBet) {
        setBannerMessage(`Insufficient ${currency === 'wallet' ? 'PHP Wallet' : 'ChoyCoins'} balance!`);
        setAutoSpinsRemaining(0);
        return;
      }

      spinLockRef.current = true;
      setIsSpinning(true);
      setBannerMessage(null);
      setBigWinOverlay(null);
      setFreeGameBanner(null);
      setFloatingCascadeWin(null);
      setWinningKeys(new Set());
      setBreakingKeys(new Set());
      setFlippingKeys(new Set());
      setClonedWildKeys(new Set());
      setLastWin(0);
      setComboIndex(0);
      setTotalSpins((prev) => prev + 1);
      playSound('spin');

      const wasLastFreeSpin = freeSpinsLeft === 1 && !options?.skipWager;
      const rowsCount = boardRows;

      try {
        const token = authToken || localStorage.getItem('choy_session_token');
        if (effectiveBet > 0) {
          const deductRes = await fetch('/api/choy/payment-terminal/charge', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify({
              amount: effectiveBet,
              currency,
              purpose: 'games',
              note: `CHOY ACE Wager (${effectiveBet})`,
            }),
          });
          const dJson = await deductRes.json().catch(() => ({}));
          if (!deductRes.ok) {
            throw new Error(dJson.error || 'Failed to process spin wager.');
          }
          if (dJson?.userDashboard && onDashboardUpdated) {
            onDashboardUpdated(dJson.userDashboard);
          } else {
            setLocalBalanceDelta((d) => d - effectiveBet);
          }
        }

        if (freeSpinsLeft > 0 && !options?.skipWager) {
          setFreeSpinsLeft((prev) => Math.max(0, prev - 1));
        }

        // Speed timings for 0 Flash (Normal), 1 Flash (Turbo), 2 Flashes (Super Turbo)
        const colStagger = turboMode === 2 ? 25 : turboMode === 1 ? 55 : 105;
        const winHighlightMs = turboMode === 2 ? 220 : turboMode === 1 ? 380 : 620;
        const breakMs = turboMode === 2 ? 150 : turboMode === 1 ? 240 : 340;

        // Deal fresh board column-by-column
        let workingGrid = generateFreshGrid(rowsCount, Boolean(options?.forceBonus));
        setGrid(workingGrid);
        setSpinSeq((s) => s + 1);

        // Sequential column fall sound ticks (Col 1 -> Col 2 -> Col 3 -> Col 4 -> Col 5)
        for (let c = 0; c < COLS; c += 1) {
          setTimeout(() => {
            if (isMountedRef.current) playSound('drop');
          }, c * colStagger + 60);
        }

        await sleep(COLS * colStagger + 260);
        if (!isMountedRef.current) return;

        // Cascading Combo Evaluation Loop!
        const activeMultLadder = isFreeSpin ? [2, 4, 6, 10] : [1, 2, 3, 5];
        let stepCombo = 0;
        let maxComboMult = activeMultLadder[0];
        let spinTotalWin = 0;
        let bonusTriggered = false;

        for (let cascadePass = 0; cascadePass < 8; cascadePass += 1) {
          const evalResult = evaluateWays(workingGrid, betAmount);

          if (cascadePass === 0 && evalResult.scatterCount >= 3) {
            bonusTriggered = true;
          }

          if (evalResult.winningCoords.size === 0 || evalResult.basePayout <= 0) {
            break;
          }

          const mult = activeMultLadder[Math.min(3, stepCombo)];
          maxComboMult = Math.max(maxComboMult, mult);
          const cascadeWin = Number((evalResult.basePayout * mult).toFixed(3));
          spinTotalWin = Number((spinTotalWin + cascadeWin).toFixed(3));

          setComboIndex(Math.min(3, stepCombo));
          setWinningKeys(new Set(evalResult.winningCoords));
          setLastWin(spinTotalWin);
          setFloatingCascadeWin({ id: Date.now() + cascadePass, mult, amount: cascadeWin });
          setBannerMessage(`COMBO ×${mult}! +₱${formatMoney(cascadeWin)}`);
          playSound('win');

          await sleep(winHighlightMs);
          if (!isMountedRef.current) return;

          // Separate golden winning cards (flip -> Wild) vs normal winning cards (break)
          const goldenCoords: Array<{ r: number; c: number }> = [];
          const breakCoords = new Set<string>();
          evalResult.winningCoords.forEach((key) => {
            const [rStr, cStr] = key.split('-');
            const r = Number(rStr);
            const c = Number(cStr);
            const cell = workingGrid[r][c];
            if (cell.isGolden && cell.symbolId !== 'wild_small' && cell.symbolId !== 'wild_big') {
              goldenCoords.push({ r, c });
            } else {
              breakCoords.add(key);
            }
          });

          // Animate Golden Card 3D flip & regular card shatter
          if (goldenCoords.length > 0) {
            setFlippingKeys(new Set(goldenCoords.map((g) => `${g.r}-${g.c}`)));
            playSound('wild');
          }
          if (breakCoords.size > 0) {
            setBreakingKeys(breakCoords);
            playSound('break');
          }

          await sleep(breakMs);
          if (!isMountedRef.current) return;

          // Build next board: transform golden cards into Joker Wilds, collapse columns, deal from top decks
          const nextGrid: SuperAceCardData[][] = workingGrid.map((row) => row.map((cell) => ({ ...cell })));
          const extraBigWildTargets: Array<{ r: number; c: number }> = [];

          goldenCoords.forEach(({ r, c }) => {
            const isBigJoker = Math.random() < 0.35;
            nextGrid[r][c] = {
              uid: nextUid('wild'),
              symbolId: isBigJoker ? 'wild_big' : 'wild_small',
              isGolden: false,
            };
            if (isBigJoker) {
              // Big Joker clones 1-2 extra wilds onto random positions
              const cloneCount = 1 + Math.floor(Math.random() * 2);
              for (let k = 0; k < cloneCount; k += 1) {
                const rr = Math.floor(Math.random() * rowsCount);
                const cc = 1 + Math.floor(Math.random() * 3);
                if (!breakCoords.has(`${rr}-${cc}`) && nextGrid[rr][cc].symbolId !== 'scatter') {
                  extraBigWildTargets.push({ r: rr, c: cc });
                }
              }
            }
          });

          const clonedSet = new Set<string>();
          extraBigWildTargets.forEach(({ r, c }) => {
            nextGrid[r][c] = {
              uid: nextUid('big-clone'),
              symbolId: 'wild_small',
              isGolden: false,
            };
            clonedSet.add(`${r}-${c}`);
          });

          // Gravity drop per column for broken cells
          for (let c = 0; c < COLS; c += 1) {
            const survivors: SuperAceCardData[] = [];
            for (let r = rowsCount - 1; r >= 0; r -= 1) {
              if (!breakCoords.has(`${r}-${c}`)) {
                survivors.push(nextGrid[r][c]);
              }
            }
            const missing = rowsCount - survivors.length;
            const newCards: SuperAceCardData[] = Array.from({ length: missing }, () => drawCard(c, true));
            const fullCol = [...newCards, ...survivors.reverse()];
            for (let r = 0; r < rowsCount; r += 1) {
              nextGrid[r][c] = fullCol[r];
            }
          }

          workingGrid = nextGrid;
          setWinningKeys(new Set());
          setBreakingKeys(new Set());
          setFlippingKeys(new Set());
          setClonedWildKeys(clonedSet);
          setGrid(workingGrid);
          playSound('drop');

          stepCombo += 1;
          await sleep(turboMode === 2 ? 150 : 280);
          if (!isMountedRef.current) return;
          setClonedWildKeys(new Set());
        }

        setFloatingCascadeWin(null);

        // Track cumulative Free Game winnings
        const updatedFreeWin = isFreeSpin ? Number((freeGameTotalWin + spinTotalWin).toFixed(3)) : freeGameTotalWin;
        if (isFreeSpin) {
          setFreeGameTotalWin(updatedFreeWin);
        }

        // Trigger 10 Free Spins if 3+ CHOY ACE Joker Scatters landed
        if (bonusTriggered) {
          setFreeSpinsLeft((prev) => prev + 10);
          if (!isFreeSpin) setFreeGameTotalWin(0);
          setFreeGameBanner({ mode: 'start', spins: 10 });
          setBannerMessage('CHOY ACE JOKER BONUS! +10 FREE SPINS (×2 → ×10)!');
          playSound('jackpot');
          if (stopOnFreeSpins) setAutoSpinsRemaining(0);
        } else if (wasLastFreeSpin) {
          setFreeGameBanner({ mode: 'summary', amount: updatedFreeWin });
          playSound('jackpot');
        }

        // Big Win Celebration Banner for >= 8x bet
        if (spinTotalWin >= betAmount * 8) {
          setBigWinOverlay({
            title: spinTotalWin >= betAmount * 20 ? 'SUPER ACE MEGA WIN' : 'BIG WIN',
            amount: spinTotalWin,
          });
          playSound('jackpot');
          if (stopOnBigWin) setAutoSpinsRemaining(0);
        }

        setTotalWonSession((prev) => Number((prev + spinTotalWin).toFixed(3)));
        setSpinHistory((prev) => [
          {
            id: Date.now(),
            bet: effectiveBet,
            win: spinTotalWin,
            maxCombo: maxComboMult,
            wasFree: isFreeSpin,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          },
          ...prev.slice(0, 14),
        ]);

        // Credit payout to real wallet backend
        if (spinTotalWin > 0) {
          const roundedCredit = Math.max(0.01, Number(spinTotalWin.toFixed(2)));
          if (currency === 'wallet') {
            const creditRes = await fetch('/api/choy/games/credit-win', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
              },
              body: JSON.stringify({
                amountPhp: roundedCredit,
                gameLabel: 'CHOY ACE Win',
                note: `CHOY ACE Payout (₱${roundedCredit})`,
              }),
            }).catch(() => null);
            const cJson = creditRes ? await creditRes.json().catch(() => ({})) : {};
            if (cJson?.userDashboard && onDashboardUpdated) {
              onDashboardUpdated(cJson.userDashboard);
            } else {
              setLocalBalanceDelta((d) => d + spinTotalWin);
            }
          } else {
            setLocalBalanceDelta((d) => d + spinTotalWin);
          }
          onBalanceUpdated();
        }
      } catch (err) {
        setBannerMessage(err instanceof Error ? err.message : 'Spin failed. Please try again.');
        setAutoSpinsRemaining(0);
      } finally {
        spinLockRef.current = false;
        if (isMountedRef.current) {
          setIsSpinning(false);
          setAutoSpinsRemaining((prev) => (prev > 0 ? prev - 1 : 0));
        }
      }
    },
    [
      authToken,
      betAmount,
      boardRows,
      currency,
      displayBalance,
      freeGameTotalWin,
      freeSpinsLeft,
      onBalanceUpdated,
      onDashboardUpdated,
      playSound,
      stopOnBigWin,
      stopOnFreeSpins,
      turboMode,
    ]
  );

  const handleBuyBonus = async () => {
    const cost = Number((betAmount * 50).toFixed(2));
    if (displayBalance < cost) {
      setBannerMessage(`Insufficient balance for Buy Bonus (Cost: ₱${cost.toLocaleString()})`);
      setShowBuyBonusConfirm(false);
      return;
    }
    setShowBuyBonusConfirm(false);
    try {
      const token = authToken || localStorage.getItem('choy_session_token');
      const deductRes = await fetch('/api/choy/payment-terminal/charge', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          amount: cost,
          currency,
          purpose: 'games',
          note: `CHOY ACE Buy Bonus (₱${cost})`,
        }),
      });
      if (!deductRes.ok) {
        const dErr = await deductRes.json().catch(() => ({}));
        throw new Error(dErr.error || 'Failed to purchase Buy Bonus.');
      }
      setLocalBalanceDelta((d) => d - cost);
      onBalanceUpdated();
      await executeSpin({ forceBonus: true, skipWager: true });
    } catch (err) {
      setBannerMessage(err instanceof Error ? err.message : 'Buy Bonus failed.');
    }
  };

  // Auto-spin loop
  useEffect(() => {
    if (screen === 'playing' && autoSpinsRemaining > 0 && !isSpinning) {
      const delay = turboMode === 2 ? 220 : turboMode === 1 ? 420 : 680;
      const timer = setTimeout(() => {
        void executeSpin();
      }, delay);
      return () => clearTimeout(timer);
    }
  }, [screen, autoSpinsRemaining, isSpinning, turboMode, executeSpin]);

  const handleContinueFromIntro = () => {
    if (dontShowIntro) {
      try {
        localStorage.setItem('choy_ace_skip_intro', '1');
      } catch {
        // ignore storage restrictions
      }
    }
    setScreen('ready');
  };

  const handleCycleTurbo = () => {
    setTurboMode((prev) => ((prev + 1) % 3) as 0 | 1 | 2);
  };

  const handleSwitchBoardRows = (nextRows: 4 | 6) => {
    if (isSpinning || nextRows === boardRows) return;
    setBoardRows(nextRows);
    setGrid(buildSignatureOpeningGrid(nextRows));
    setSpinSeq((s) => s + 1);
    setWinningKeys(new Set());
    setBreakingKeys(new Set());
    setFlippingKeys(new Set());
    setClonedWildKeys(new Set());
  };

  const handleAutoPointerDown = () => {
    didLongPressRef.current = false;
    if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
    holdTimerRef.current = window.setTimeout(() => {
      didLongPressRef.current = true;
      setShowAutoModal(true);
    }, 420);
  };

  const handleAutoPointerUp = () => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (didLongPressRef.current) return;
    if (autoSpinsRemaining > 0) {
      setAutoSpinsRemaining(0);
    } else {
      setAutoSpinsRemaining(defaultAutoCount);
    }
  };

  // ==================== SCREEN A: FEATURE PREVIEW INTRO (SCREENSHOT 4) ====================
  if (screen === 'intro') {
    const activeSlide = INTRO_SLIDES[introSlideIdx];
    return (
      <div className="relative w-full max-w-[430px] mx-auto aspect-[9/16] min-h-[680px] rounded-[28px] overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.85)] border border-emerald-400/40 select-none flex flex-col justify-between text-white"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, #facc15 0%, #84cc16 32%, #15803d 68%, #052e16 100%)',
        }}
      >
        {/* Sunburst rays overlay */}
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            background:
              'repeating-conic-gradient(from 0deg at 50% 44%, rgba(254,240,138,0.45) 0deg 10deg, transparent 10deg 22deg)',
          }}
        />

        {/* Floating golden coins matching Screenshot 4 */}
        <div className="pointer-events-none absolute -top-5 -left-5 w-20 h-20 rounded-full bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-700 border-4 border-yellow-100/80 shadow-xl flex items-center justify-center text-3xl font-black text-amber-900 rotate-[-18deg] opacity-90">
          $
        </div>
        <div className="pointer-events-none absolute -top-4 -right-6 w-24 h-24 rounded-full bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-700 border-4 border-yellow-100/80 shadow-xl flex items-center justify-center text-4xl font-black text-amber-900 rotate-[20deg] opacity-90">
          $
        </div>
        <div className="pointer-events-none absolute bottom-20 -left-6 w-16 h-16 rounded-full bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-700 border-4 border-yellow-100/70 shadow-lg flex items-center justify-center text-2xl font-black text-amber-900 rotate-[14deg] opacity-85">
          $
        </div>
        <div className="pointer-events-none absolute bottom-10 -right-5 w-20 h-20 rounded-full bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-700 border-4 border-yellow-100/70 shadow-lg flex items-center justify-center text-3xl font-black text-amber-900 rotate-[-24deg] opacity-85">
          $
        </div>

        {/* Top Header */}
        <div className="relative z-10 pt-5 px-4 flex flex-col items-center">
          <div className="w-full flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={() => setScreen('playing')}
              aria-label="Skip intro"
              className="w-9 h-9 rounded-xl bg-black/35 hover:bg-black/50 border border-white/20 flex items-center justify-center text-white transition"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              aria-label="Game help"
              className="w-9 h-9 rounded-full bg-black/35 hover:bg-black/50 border border-white/20 flex items-center justify-center text-white transition"
            >
              <Headphones className="w-4 h-4" />
            </button>
          </div>

          {/* SuperAce Metallic Gold Logo */}
          <h2
            className="text-[38px] leading-none font-black tracking-tight"
            style={{
              background: 'linear-gradient(180deg, #fffbeb 0%, #fde047 45%, #d97706 85%, #92400e 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 3px 0 #3b1904) drop-shadow(0 6px 10px rgba(0,0,0,0.65))',
            }}
          >
            ChoyAce
          </h2>

          {/* Volatility Peppers (2 active red, 3 muted) */}
          <div className="mt-2.5 flex items-center gap-2 text-xs font-bold text-white/90 drop-shadow">
            <span>Volatility:</span>
            <span className="inline-flex items-center gap-0.5 text-sm">
              <span>🌶️</span>
              <span>🌶️</span>
              <span className="opacity-35 grayscale">🌶️</span>
              <span className="opacity-35 grayscale">🌶️</span>
              <span className="opacity-35 grayscale">🌶️</span>
            </span>
          </div>
        </div>

        {/* Center Feature Showcase Carousel */}
        <div className="relative z-10 px-4 flex items-center justify-between gap-2 my-auto">
          <button
            type="button"
            onClick={() => setIntroSlideIdx((i) => (i - 1 + INTRO_SLIDES.length) % INTRO_SLIDES.length)}
            aria-label="Previous feature"
            className="p-1.5 text-amber-200 hover:text-white transition"
          >
            <ChevronLeft className="w-7 h-7" />
          </button>

          <div className="flex-1 flex flex-col items-center">
            {/* Miniature 5x3 Card Showcase with Combo Multiplier Overlay matching Screenshot 4 */}
            <div className="relative w-full max-w-[270px] rounded-lg bg-[#0d3b40] border-2 border-emerald-200/40 p-1.5 shadow-2xl">
              <div className="grid grid-cols-5 gap-1">
                {introSlideIdx === 0 && (
                  <>
                    <div className="aspect-[100/136]"><SuperAceCardFace symbolId="spade" /></div>
                    <div className="aspect-[100/136]"><SuperAceCardFace symbolId="ace" /></div>
                    <div className="aspect-[100/136]"><SuperAceCardFace symbolId="king" /></div>
                    <div className="aspect-[100/136]"><SuperAceCardBack /></div>
                    <div className="aspect-[100/136]"><SuperAceCardFace symbolId="jack" /></div>

                    <div className="aspect-[100/136]"><SuperAceCardFace symbolId="spade" /></div>
                    <div className="aspect-[100/136]"><SuperAceCardBack /></div>
                    <div className="aspect-[100/136]"><SuperAceCardFace symbolId="queen" /></div>
                    <div className="aspect-[100/136]"><SuperAceCardFace symbolId="ace" /></div>
                    <div className="aspect-[100/136]"><SuperAceCardFace symbolId="spade" /></div>

                    <div className="aspect-[100/136]"><SuperAceCardFace symbolId="king" isGolden /></div>
                    <div className="aspect-[100/136]"><SuperAceCardFace symbolId="king" /></div>
                    <div className="aspect-[100/136]"><SuperAceCardBack /></div>
                    <div className="aspect-[100/136]"><SuperAceCardFace symbolId="queen" /></div>
                    <div className="aspect-[100/136]"><SuperAceCardBack /></div>
                  </>
                )}
                {introSlideIdx === 1 && (
                  <>
                    <div className="aspect-[100/136]"><SuperAceCardFace symbolId="ace" /></div>
                    <div className="aspect-[100/136]"><SuperAceCardFace symbolId="king" isGolden /></div>
                    <div className="aspect-[100/136]"><SuperAceCardFace symbolId="wild_big" /></div>
                    <div className="aspect-[100/136]"><SuperAceCardFace symbolId="queen" isGolden /></div>
                    <div className="aspect-[100/136]"><SuperAceCardFace symbolId="wild_small" /></div>
                  </>
                )}
                {introSlideIdx === 2 && (
                  <>
                    <div className="aspect-[100/136]"><SuperAceCardFace symbolId="scatter" /></div>
                    <div className="aspect-[100/136]"><SuperAceCardFace symbolId="ace" isGolden /></div>
                    <div className="aspect-[100/136]"><SuperAceCardFace symbolId="scatter" /></div>
                    <div className="aspect-[100/136]"><SuperAceCardFace symbolId="king" isGolden /></div>
                    <div className="aspect-[100/136]"><SuperAceCardFace symbolId="scatter" /></div>
                  </>
                )}
              </div>

              {/* Dramatic Combo Multiplier Overlay matching Screenshot 4 */}
              {introSlideIdx === 0 && (
                <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-2">
                  <div className="flex justify-end items-start pr-1">
                    <div className="text-right leading-none">
                      <div
                        className="text-5xl font-black tracking-tight"
                        style={{
                          color: '#fef08a',
                          WebkitTextStroke: '2px #dc2626',
                          filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.75))',
                        }}
                      >
                        ×10
                      </div>
                      <div className="text-[11px] font-black text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)] -mt-1">
                        combo 4
                      </div>
                    </div>
                  </div>

                  <div className="flex items-end justify-between px-1 pb-1">
                    <div
                      className="text-2xl font-black"
                      style={{ color: '#fef08a', WebkitTextStroke: '1.5px #dc2626' }}
                    >
                      ×2
                    </div>
                    <div className="text-center leading-none">
                      <div
                        className="text-3xl font-black"
                        style={{ color: '#fef08a', WebkitTextStroke: '1.5px #dc2626' }}
                      >
                        ×4
                      </div>
                      <div className="text-[10px] font-black text-white drop-shadow-[0_1px_2px_#000]">
                        combo 1
                      </div>
                    </div>
                    <div className="text-center leading-none">
                      <div
                        className="text-3xl font-black"
                        style={{ color: '#fef08a', WebkitTextStroke: '1.5px #dc2626' }}
                      >
                        ×6
                      </div>
                      <div className="text-[10px] font-black text-white drop-shadow-[0_1px_2px_#000]">
                        combo 2
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <p className="mt-3 text-center text-sm font-semibold text-white drop-shadow max-w-[260px] leading-snug">
              {activeSlide.caption}
            </p>

            {/* Pagination dots */}
            <div className="mt-2.5 flex items-center gap-1.5">
              {INTRO_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setIntroSlideIdx(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className={`w-2 h-2 rounded-full transition ${
                    idx === introSlideIdx ? 'bg-yellow-300 scale-125' : 'bg-white/40'
                  }`}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIntroSlideIdx((i) => (i + 1) % INTRO_SLIDES.length)}
            aria-label="Next feature"
            className="p-1.5 text-amber-200 hover:text-white transition"
          >
            <ChevronRight className="w-7 h-7" />
          </button>
        </div>

        {/* Bottom Continue Button & Certified Footer */}
        <div className="relative z-10 px-6 pb-6 flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={handleContinueFromIntro}
            className="w-48 min-h-[46px] rounded-xl font-bold text-lg tracking-wide text-white shadow-[0_6px_18px_rgba(0,0,0,0.45)] border border-emerald-200/70 transition active:scale-95"
            style={{
              background: 'linear-gradient(180deg, #4ade80 0%, #16a34a 52%, #15803d 100%)',
            }}
          >
            Continue
          </button>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-white/95 cursor-pointer">
            <input
              type="checkbox"
              checked={dontShowIntro}
              onChange={(e) => setDontShowIntro(e.target.checked)}
              className="w-4 h-4 accent-emerald-500 rounded cursor-pointer"
            />
            <span>Don&apos;t show next time</span>
          </label>

          <div className="pt-2 flex flex-col items-center gap-1 text-[10px] text-white/80">
            <div className="flex items-center gap-3 font-black tracking-wider">
              <span className="text-amber-300 text-xs">CHOY</span>
              <span>•</span>
              <span>FAIR RNG</span>
              <span>•</span>
              <span>RTP 96.5%</span>
            </div>
            <span className="opacity-75">CHOY ACE SUPER EDITION • ALL RIGHTS RESERVED</span>
          </div>
        </div>
      </div>
    );
  }

  // ==================== SCREEN B & C: POKER TABLE (SCREENSHOTS 1, 2 & 3) ====================
  return (
    <div
      className="relative w-full max-w-[430px] mx-auto rounded-[28px] overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.88)] border border-amber-500/35 select-none text-white"
      style={{
        background:
          'radial-gradient(circle at 50% 0%, #16183a 0%, #0a0b1c 38%, #04050c 100%)',
      }}
    >
      {/* ==================== TOP BAR (ROYAL DAMASK BACKDROP) ==================== */}
      <div className="relative px-3.5 pt-3 pb-5 flex items-center justify-between bg-[radial-gradient(circle_at_50%_100%,rgba(49,46,129,0.45),transparent_70%)]">
        {/* Top-left Exit / Wallet Switch */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setScreen('intro')}
            title="Feature Guide"
            className="w-9 h-9 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-600/70 flex items-center justify-center text-slate-200 transition"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setCurrency((c) => (c === 'wallet' ? 'choy_wallet' : 'wallet'))}
            className="px-2.5 h-8 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-amber-500/40 text-[11px] font-bold text-amber-300 whitespace-nowrap transition"
          >
            {currency === 'wallet' ? '₱ PHP' : '🪙 CHOY'}
          </button>
        </div>

        {/* Top-right Ruby BUY BONUS Gem Button (exact match to Screenshots 2 & 3!) */}
        <button
          type="button"
          disabled={isSpinning}
          onClick={() => setShowBuyBonusConfirm(true)}
          className="relative w-14 h-14 rounded-full flex flex-col items-center justify-center leading-none border-2 border-amber-300 shadow-[0_0_20px_rgba(239,68,68,0.75)] transition hover:scale-105 active:scale-95 disabled:opacity-50"
          style={{
            background:
              'radial-gradient(circle at 35% 30%, #fca5a5 0%, #dc2626 42%, #7f1d1d 100%)',
          }}
        >
          <span
            className="text-[11px] font-black tracking-tight"
            style={{ color: '#fef08a', textShadow: '0 1.5px 0 #450a0a' }}
          >
            BUY
          </span>
          <span
            className="text-[10px] font-black tracking-tight"
            style={{ color: '#fde047', textShadow: '0 1.5px 0 #450a0a' }}
          >
            BONUS
          </span>
        </button>
      </div>

      {/* ==================== MAHOGANY WOOD TOP POKER RAIL ==================== */}
      <div
        className="relative pt-2.5 pb-2 px-3 border-t-4 border-amber-900/90 shadow-[inset_0_4px_12px_rgba(0,0,0,0.7)]"
        style={{
          background:
            'linear-gradient(180deg, #5c2812 0%, #3d180a 35%, #260d05 100%)',
        }}
      >
        {/* Interactive Left Vertical Gold Edge Tab (opens slide-out CHOY Side Drawer matching Screenshot 3!) */}
        <button
          type="button"
          onClick={() => setShowSideDrawer((v) => !v)}
          aria-label="Open Choy Ace side drawer"
          className="absolute -top-6 left-0 px-1.5 py-2.5 rounded-r-lg bg-gradient-to-b from-amber-600 via-amber-800 to-stone-950 hover:from-amber-500 border-y border-r border-amber-300/80 shadow-lg z-20 transition"
        >
          <span className="block text-[9px] font-black tracking-widest text-amber-100 [writing-mode:vertical-rl] rotate-180">
            CHOY
          </span>
        </button>

        {/* Title Logo + Multiplier Pill Track */}
        <div className="flex flex-col items-center">
          <div className="relative flex items-center justify-center w-full">
            <h1
              className="text-[30px] leading-none font-black tracking-tight"
              style={{
                background:
                  'linear-gradient(180deg, #fffbeb 0%, #fde047 45%, #d97706 85%, #92400e 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 2px 0 #2e1003) drop-shadow(0 4px 8px rgba(0,0,0,0.7))',
              }}
            >
              ChoyAce
            </h1>

            {/* Help / Paytable Icon (right of multiplier bar) */}
            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              aria-label="Paytable and rules"
              className="absolute right-0 top-6 w-8 h-8 rounded-full bg-black/45 hover:bg-black/65 border border-amber-300/35 flex items-center justify-center text-slate-200 transition"
            >
              <Headphones className="w-4 h-4" />
            </button>
          </div>

          {/* Golden Combo Multiplier Bar: ×1 ×2 ×3 ×5 (or ×2 ×4 ×6 ×10 in Free Spins) */}
          <div
            className="mt-1.5 px-3 py-1 rounded-full border border-amber-300/80 shadow-[0_3px_14px_rgba(245,158,11,0.45)] flex items-center gap-3.5"
            style={{
              background:
                freeSpinsLeft > 0
                  ? 'linear-gradient(180deg, #fda4af 0%, #dc2626 48%, #7f1d1d 100%)'
                  : 'linear-gradient(180deg, #fde68a 0%, #d97706 55%, #92400e 100%)',
            }}
          >
            {multipliers.map((mult, idx) => {
              const isActive = idx === comboIndex;
              return (
                <span
                  key={mult}
                  className={`font-black tabular-nums transition-all duration-200 ${
                    isActive
                      ? 'text-[22px] leading-none scale-110'
                      : 'text-[17px] leading-none text-stone-900/75'
                  }`}
                  style={
                    isActive
                      ? {
                          color: '#fffbeb',
                          WebkitTextStroke: '1.2px #b91c1c',
                          filter: 'drop-shadow(0 0 8px rgba(254,240,138,0.95))',
                        }
                      : undefined
                  }
                >
                  ×{mult}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* ==================== TEAL FELT TABLE + 5 CARD SHOES + 5×4 GRID ==================== */}
      <div
        className="relative px-2 pt-0 pb-3"
        style={{
          background:
            'radial-gradient(ellipse at 50% 45%, #134e54 0%, #0c353a 58%, #072226 100%)',
        }}
      >
        {/* 5 Stacked Card Decks peeking out above the 5 columns (exact match to Screenshots 2 & 3!) */}
        <div className="relative grid grid-cols-5 gap-1.5 pt-1 pb-1.5">
          {[0, 1, 2, 3, 4].map((col) => (
            <div key={`deck-${col}`} className="relative h-7 overflow-hidden rounded-b-[4px]">
              {/* Layered deck edges */}
              <div className="absolute inset-x-0 top-0 h-5 rounded-b-[4px] bg-gradient-to-b from-rose-950 via-red-900 to-rose-950 border-x border-b border-slate-300/70 shadow-inner" />
              <div className="absolute inset-x-0.5 bottom-1.5 h-[2px] bg-slate-200/80" />
              <div className="absolute inset-x-0.5 bottom-0.5 h-[2px] bg-slate-300/90" />
            </div>
          ))}

          {/* Ticker Banner across the card shoes (matches Screenshot 3!) */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0.5 flex items-center justify-center px-1">
            {freeSpinsLeft > 0 ? (
              <div className="px-3 py-0.5 rounded-full bg-rose-950/90 border border-amber-300 text-[11px] font-black text-amber-200 tracking-wide shadow-md">
                FREE GAMES LEFT: <span className="text-white tabular-nums">{freeSpinsLeft}</span> (×2–×10)
              </div>
            ) : bannerMessage ? (
              <div className="px-3 py-0.5 rounded-full bg-black/80 border border-amber-400/70 text-[11px] font-bold text-amber-200 shadow-md truncate max-w-full">
                {bannerMessage}
              </div>
            ) : (
              <div className="flex items-center justify-center gap-1 text-[11px] font-bold text-white drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.95)] whitespace-nowrap">
                <span>Eliminate Golden Card to win</span>
                <MiniWildCrownBadge variant="big" className="w-6 h-6" />
                <MiniWildCrownBadge variant="small" className="w-6 h-6" />
              </div>
            )}
          </div>
        </div>

        {/* 5 Columns × 4 (or 6) Rows Poker Card Grid */}
        <div className="relative grid grid-cols-5 gap-1.5">
          {grid.map((row, rIdx) =>
            row.map((card, cIdx) => {
              const coord = `${rIdx}-${cIdx}`;
              const isWin = winningKeys.has(coord);
              const isBreak = breakingKeys.has(coord);
              const isFlip = flippingKeys.has(coord);
              const isClonedWild = clonedWildKeys.has(coord);
              const colDelay =
                turboMode === 2 ? cIdx * 0.02 : turboMode === 1 ? cIdx * 0.045 : cIdx * 0.085;

              return (
                <motion.div
                  key={`${spinSeq}-${card.uid}`}
                  initial={{ y: -28, opacity: 0.25 }}
                  animate={{
                    y: 0,
                    opacity: 1,
                    rotateY: isFlip ? 180 : 0,
                    scale: isClonedWild ? [1.14, 1] : 1,
                  }}
                  transition={{
                    type: 'spring',
                    stiffness: turboMode === 2 ? 480 : 320,
                    damping: 24,
                    delay: colDelay + rIdx * 0.015,
                  }}
                  className={`aspect-[100/136] w-full ${
                    isClonedWild ? 'ring-2 ring-yellow-300 rounded-[8px] shadow-[0_0_20px_rgba(250,204,21,0.95)]' : ''
                  }`}
                >
                  <SuperAceCardFace
                    symbolId={card.symbolId}
                    isGolden={card.isGolden}
                    isWinning={isWin}
                    isBreaking={isBreak}
                    isTransforming={isFlip}
                    showBack={isFlip}
                  />
                </motion.div>
              );
            })
          )}

          {/* Floating Cascade Combo Win Callout */}
          <AnimatePresence>
            {floatingCascadeWin && (
              <motion.div
                key={floatingCascadeWin.id}
                initial={{ opacity: 0, y: 18, scale: 0.8 }}
                animate={{ opacity: 1, y: -6, scale: 1 }}
                exit={{ opacity: 0, y: -28, scale: 0.9 }}
                className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 z-20 flex flex-col items-center"
              >
                <div
                  className="px-4 py-1.5 rounded-2xl bg-black/75 border-2 border-amber-300 shadow-[0_0_24px_rgba(250,204,21,0.75)] text-center"
                >
                  <div className="text-[11px] font-black tracking-wider text-amber-300">
                    COMBO ×{floatingCascadeWin.mult}
                  </div>
                  <div className="text-xl font-black font-mono tabular-nums text-yellow-200 leading-tight">
                    +{currency === 'wallet' ? '₱' : '🪙'} {formatMoney(floatingCascadeWin.amount)}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Free Game Trigger / Completion Celebration Overlay */}
          <AnimatePresence>
            {freeGameBanner && (
              <motion.div
                initial={{ opacity: 0, scale: 0.75 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                onClick={() => setFreeGameBanner(null)}
                className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/75 backdrop-blur-[2px] rounded-xl cursor-pointer p-4 text-center"
              >
                <Trophy className="w-10 h-10 text-yellow-300 mb-1 drop-shadow-[0_0_12px_rgba(250,204,21,0.9)]" />
                {freeGameBanner.mode === 'start' ? (
                  <>
                    <div className="text-xs font-black tracking-widest text-amber-300 uppercase">
                      CHOY ACE JOKER SCATTER
                    </div>
                    <div
                      className="text-3xl font-black tracking-tight mt-0.5"
                      style={{
                        background: 'linear-gradient(180deg, #fffbeb 0%, #fde047 50%, #ea580c 100%)',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                      }}
                    >
                      {freeGameBanner.spins ?? 10} FREE GAMES
                    </div>
                    <div className="mt-1.5 text-xs font-bold text-amber-100">
                      Combo Ladder Boosted: <span className="text-yellow-300">×2 → ×4 → ×6 → ×10</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-xs font-black tracking-widest text-amber-300 uppercase">
                      FREE GAME COMPLETE
                    </div>
                    <div className="mt-1 text-3xl font-black font-mono tabular-nums text-yellow-300 drop-shadow-[0_3px_10px_rgba(250,204,21,0.9)]">
                      {currency === 'wallet' ? '₱' : '🪙'} {formatMoney(freeGameBanner.amount ?? 0)}
                    </div>
                    <div className="mt-1 text-xs text-amber-100/90">Total Bonus Won</div>
                  </>
                )}
                <span className="mt-3 text-[11px] text-amber-200/80">Tap to continue</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Big Win Celebration Overlay */}
          <AnimatePresence>
            {bigWinOverlay && (
              <motion.div
                initial={{ opacity: 0, scale: 0.7 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                onClick={() => setBigWinOverlay(null)}
                className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/65 backdrop-blur-[2px] rounded-xl cursor-pointer p-4 text-center"
              >
                <div
                  className="text-2xl font-black tracking-wide"
                  style={{
                    background: 'linear-gradient(180deg, #fffbeb 0%, #fde047 50%, #ea580c 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    filter: 'drop-shadow(0 3px 0 #450a0a)',
                  }}
                >
                  {bigWinOverlay.title}
                </div>
                <div className="mt-1 text-3xl font-black font-mono tabular-nums text-yellow-300 drop-shadow-[0_3px_10px_rgba(250,204,21,0.9)]">
                  {currency === 'wallet' ? '₱' : '🪙'} {formatMoney(bigWinOverlay.amount)}
                </div>
                <span className="mt-2 text-[11px] text-amber-100/80">Tap to continue</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ==================== CURVED MAHOGANY BOTTOM RAIL & WIN DISPLAY ==================== */}
      <div
        className="relative pt-2.5 pb-3 px-3 border-t-2 border-amber-400/70"
        style={{
          background:
            'radial-gradient(ellipse at 50% -30%, #6b2e14 0%, #3d1709 42%, #180804 75%, #07050c 100%)',
        }}
      >
        {/* WIN ₱ 0.000 centered + TURBO flaming badge on right */}
        <div className="relative flex items-center justify-center mb-3">
          <div className="flex items-baseline gap-2.5">
            <span className="text-sm font-black tracking-wide text-amber-400 drop-shadow">
              WIN
            </span>
            <span className="text-lg font-extrabold font-mono tabular-nums text-white drop-shadow">
              {currency === 'wallet' ? '₱' : '🪙'} {formatMoney(lastWin)}
            </span>
          </div>

          {/* Flaming Gold TURBO button (exact match to Screenshots 2 & 3!) */}
          <button
            type="button"
            onClick={() => setTurboMode((m) => (m === 2 ? 0 : 2))}
            className={`absolute right-0 -top-2 px-2.5 py-1 rounded-xl border font-black italic text-[11px] tracking-wider transition ${
              turboMode === 2
                ? 'bg-gradient-to-r from-orange-500 via-amber-400 to-yellow-300 text-stone-950 border-yellow-200 shadow-[0_0_16px_rgba(251,191,36,0.9)]'
                : 'bg-gradient-to-b from-amber-700/80 to-stone-900/90 text-amber-300 border-amber-500/60 hover:border-amber-300'
            }`}
          >
            TURBO
          </button>
        </div>

        {/* ==================== 5-BUTTON CASINO CONTROL DOCK ==================== */}
        <div className="grid grid-cols-5 items-center gap-1 text-center">
          {/* 1. Settings Gear */}
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={() => setShowSettingsModal(true)}
              aria-label="Settings and paytable"
              className="w-11 h-11 rounded-full bg-gradient-to-b from-rose-950/90 to-stone-950 border-2 border-amber-500/45 hover:border-amber-300 flex items-center justify-center text-amber-200 shadow-md transition active:scale-95"
            >
              <Settings className="w-5 h-5" />
            </button>
            <span className="text-[10px] text-amber-100/70 font-medium">Menu</span>
          </div>

          {/* 2. Bet Coin Stack */}
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              disabled={isSpinning}
              onClick={() => setShowBetModal(true)}
              aria-label="Select bet amount"
              className="w-11 h-11 rounded-full bg-gradient-to-b from-rose-950/90 to-stone-950 border-2 border-amber-500/55 hover:border-amber-300 flex items-center justify-center text-amber-300 shadow-md transition active:scale-95 disabled:opacity-50"
            >
              <Coins className="w-5 h-5" />
            </button>
            <span className="text-[11px] font-bold text-amber-100 tabular-nums whitespace-nowrap">
              Bet {currency === 'wallet' ? '₱' : '🪙'}{betAmount}
            </span>
          </div>

          {/* 3. GIANT GLOWING GOLD SPIN BUTTON (CENTER) */}
          <div className="flex flex-col items-center justify-center -mt-3">
            <button
              type="button"
              onClick={() => {
                if (autoSpinsRemaining > 0) {
                  setAutoSpinsRemaining(0);
                } else {
                  void executeSpin();
                }
              }}
              disabled={isSpinning && autoSpinsRemaining === 0}
              aria-label="Spin"
              className="relative w-[76px] h-[76px] rounded-full border-[3px] border-yellow-100 shadow-[0_0_26px_rgba(250,204,21,0.85),inset_0_3px_8px_rgba(255,255,255,0.65)] flex items-center justify-center transition active:scale-95 disabled:opacity-80"
              style={{
                background:
                  'radial-gradient(circle at 38% 28%, #fef9c3 0%, #facc15 40%, #d97706 78%, #92400e 100%)',
              }}
            >
              {autoSpinsRemaining > 0 ? (
                <div className="flex flex-col items-center justify-center text-stone-950 leading-none">
                  <Square className="w-5 h-5 fill-stone-950 mb-0.5" />
                  <span className="text-[11px] font-black tabular-nums">{autoSpinsRemaining}</span>
                </div>
              ) : (
                <div className="relative flex items-center justify-center">
                  <RotateCw
                    className={`w-12 h-12 text-white drop-shadow-[0_2px_2px_rgba(120,53,15,0.85)] ${
                      isSpinning ? 'animate-spin' : ''
                    }`}
                    strokeWidth={2.75}
                  />
                  <span className="absolute text-[10px] font-black tracking-tighter text-amber-950">
                    CHOY
                  </span>
                </div>
              )}
            </button>
          </div>

          {/* 4. Autoplay Button (Tap to autoplay / Hold for setting matching Screenshots 2 & 3!) */}
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onPointerDown={handleAutoPointerDown}
              onPointerUp={handleAutoPointerUp}
              onPointerLeave={() => {
                if (holdTimerRef.current) {
                  window.clearTimeout(holdTimerRef.current);
                  holdTimerRef.current = null;
                }
              }}
              aria-label="Tap to autoplay, hold for settings"
              className={`w-11 h-11 rounded-full border-2 flex items-center justify-center shadow-md transition active:scale-95 ${
                autoSpinsRemaining > 0
                  ? 'bg-amber-400 text-stone-950 border-yellow-100 shadow-[0_0_16px_rgba(250,204,21,0.8)]'
                  : 'bg-gradient-to-b from-rose-950/90 to-stone-950 border-amber-500/55 hover:border-amber-300 text-amber-200'
              }`}
            >
              <RotateCw className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setShowAutoModal(true)}
              className="text-[9px] leading-tight text-amber-100/80 hover:text-amber-300 font-medium whitespace-nowrap"
            >
              {autoSpinsRemaining > 0
                ? `Auto (${autoSpinsRemaining})`
                : autoHintFlip
                  ? 'Hold for setting'
                  : 'Tap to autoplay'}
            </button>
          </div>

          {/* 5. Speed Flash Button (0 / 1 / 2 Flashes) */}
          <div className="flex flex-col items-center gap-1">
            <button
              type="button"
              onClick={handleCycleTurbo}
              aria-label="Toggle spin speed"
              className={`w-11 h-11 rounded-full border-2 flex items-center justify-center shadow-md transition active:scale-95 ${
                turboMode === 2
                  ? 'bg-gradient-to-b from-yellow-300 to-orange-500 text-stone-950 border-yellow-100 shadow-[0_0_16px_rgba(251,191,36,0.9)]'
                  : turboMode === 1
                    ? 'bg-gradient-to-b from-amber-500 to-amber-700 text-stone-950 border-amber-200'
                    : 'bg-gradient-to-b from-rose-950/90 to-stone-950 border-amber-500/45 text-amber-200/70'
              }`}
            >
              {turboMode === 2 ? (
                <span className="inline-flex items-center -space-x-1.5">
                  <Zap className="w-4 h-4 fill-current" />
                  <Zap className="w-4 h-4 fill-current" />
                </span>
              ) : (
                <Zap className={`w-5 h-5 ${turboMode === 1 ? 'fill-current' : ''}`} />
              )}
            </button>
            <span className="text-[10px] text-amber-100/80 font-medium whitespace-nowrap">
              {turboMode === 0 ? 'Normal' : turboMode === 1 ? '1 Flash' : '2 Flash'}
            </span>
          </div>
        </div>

        {/* ==================== FOOTER BAR (LV 0 | Balance ₱ ... | Wi-Fi) ==================== */}
        <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="px-1.5 py-0.5 rounded bg-slate-700/90 border border-slate-400/50 text-[10px] font-black text-slate-100 tabular-nums shrink-0">
              LV {playerLevel}
            </span>
            <button
              type="button"
              onClick={() => setCurrency((c) => (c === 'wallet' ? 'choy_wallet' : 'wallet'))}
              className="flex items-baseline gap-1.5 min-w-0"
              title="Tap to switch PHP Wallet / ChoyCoins"
            >
              <span className="text-amber-400 font-bold">Balance</span>
              <span className="font-mono font-extrabold text-white tabular-nums truncate">
                {currency === 'wallet' ? '₱' : '🪙'} {formatMoney(displayBalance)}
              </span>
            </button>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
              className="text-slate-300 hover:text-white"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
            <Wifi className="w-4 h-4 text-emerald-400" />
          </div>
        </div>
      </div>

      {/* ==================== SCREEN B: PLAY OVERLAY (SCREENSHOT 1) ==================== */}
      <AnimatePresence>
        {screen === 'ready' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-40 bg-black/72 flex flex-col items-center justify-center p-6 text-center"
          >
            <h2
              className="text-[42px] leading-none font-black tracking-tight mb-5"
              style={{
                background:
                  'linear-gradient(180deg, #fffbeb 0%, #fde047 45%, #d97706 85%, #92400e 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                filter: 'drop-shadow(0 3px 0 #2e1003) drop-shadow(0 6px 14px rgba(0,0,0,0.8))',
              }}
            >
              ChoyAce
            </h2>

            <button
              type="button"
              onClick={() => {
                playSound('spin');
                setScreen('playing');
              }}
              className="w-44 min-h-[48px] rounded-lg border-2 border-amber-200/80 text-white font-black text-xl tracking-[0.18em] shadow-[0_6px_22px_rgba(234,88,12,0.65)] transition hover:scale-105 active:scale-95"
              style={{
                background: 'linear-gradient(180deg, #fbbf24 0%, #ea580c 58%, #c2410c 100%)',
              }}
            >
              PLAY
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== BET SELECTOR MODAL (17 TIERS) ==================== */}
      <AnimatePresence>
        {showBetModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-4"
          >
            <div className="w-full max-w-sm rounded-2xl bg-[#1a0d08] border-2 border-amber-500/70 p-4 space-y-3 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-amber-300">Select Bet Amount</h3>
                <button
                  type="button"
                  onClick={() => setShowBetModal(false)}
                  className="text-amber-200 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {BET_OPTIONS.map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => {
                      setBetAmount(amt);
                      setShowBetModal(false);
                    }}
                    className={`py-2.5 rounded-xl font-mono font-bold text-xs tabular-nums border transition ${
                      betAmount === amt
                        ? 'bg-amber-400 text-stone-950 border-yellow-100 shadow-md'
                        : 'bg-stone-900/90 text-amber-100 border-amber-700/50 hover:border-amber-400'
                    }`}
                  >
                    {currency === 'wallet' ? '₱' : '🪙'}{amt}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== AUTO SPIN MODAL (10 / 50 / 100 / 1000) ==================== */}
      <AnimatePresence>
        {showAutoModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-black/80 flex items-end sm:items-center justify-center p-4"
          >
            <div className="w-full max-w-sm rounded-2xl bg-[#1a0d08] border-2 border-amber-500/70 p-4 space-y-3 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-amber-300">Auto Spin Settings</h3>
                <button
                  type="button"
                  onClick={() => setShowAutoModal(false)}
                  className="text-amber-200 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-amber-100/80">
                Choose the number of consecutive automated spins:
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {AUTO_SPIN_OPTIONS.map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => {
                      setDefaultAutoCount(count);
                      setAutoSpinsRemaining(count);
                      setShowAutoModal(false);
                    }}
                    className="py-3 rounded-xl bg-gradient-to-b from-amber-500 to-amber-700 hover:from-amber-400 hover:to-amber-600 text-stone-950 font-black text-sm tabular-nums shadow transition"
                  >
                    {count} Spins
                  </button>
                ))}
              </div>
              <div className="pt-2 border-t border-amber-500/25 space-y-2 text-xs text-amber-100/90">
                <label className="flex items-center justify-between cursor-pointer">
                  <span>Stop on 10 Free Spins trigger</span>
                  <input
                    type="checkbox"
                    checked={stopOnFreeSpins}
                    onChange={(e) => setStopOnFreeSpins(e.target.checked)}
                    className="accent-amber-400 w-4 h-4"
                  />
                </label>
                <label className="flex items-center justify-between cursor-pointer">
                  <span>Stop on Big Win (8×+ bet)</span>
                  <input
                    type="checkbox"
                    checked={stopOnBigWin}
                    onChange={(e) => setStopOnBigWin(e.target.checked)}
                    className="accent-amber-400 w-4 h-4"
                  />
                </label>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== INTERACTIVE LEFT CHOY SIDE DRAWER (SCREENSHOT 3) ==================== */}
      <AnimatePresence>
        {showSideDrawer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-40 bg-black/55 flex"
            onClick={() => setShowSideDrawer(false)}
          >
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-[78%] max-w-[290px] h-full bg-[#090d1a]/95 border-r border-amber-500/45 p-4 flex flex-col gap-3.5 overflow-y-auto shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-amber-500/25 pb-2.5">
                <div>
                  <div className="text-sm font-black text-amber-300 tracking-wide">CHOY ACE HUB</div>
                  <div className="text-[10px] text-amber-100/70">LV {playerLevel} • {(totalSpins % 10)}/10 spins to next LV</div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSideDrawer(false)}
                  aria-label="Close drawer"
                  className="w-7 h-7 rounded-lg bg-amber-900/50 border border-amber-400/40 flex items-center justify-center text-amber-200"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>

              {/* Level XP Progress Bar */}
              <div className="space-y-1">
                <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-yellow-300 transition-all"
                    style={{ width: `${((totalSpins % 10) / 10) * 100}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] font-mono text-amber-200/80 tabular-nums">
                  <span>Spins: {totalSpins}</span>
                  <span>Won: ₱{formatMoney(totalWonSession)}</span>
                </div>
              </div>

              {/* Board Size Switcher: 5x4 Classic vs 5x6 Extended */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold text-amber-200 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Card Grid Layout</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={isSpinning}
                    onClick={() => handleSwitchBoardRows(4)}
                    className={`py-2 rounded-lg text-[11px] font-bold border transition ${
                      boardRows === 4
                        ? 'bg-amber-400 text-stone-950 border-yellow-100'
                        : 'bg-slate-900 text-amber-100 border-amber-500/30 hover:border-amber-400'
                    }`}
                  >
                    5×4 Classic
                  </button>
                  <button
                    type="button"
                    disabled={isSpinning}
                    onClick={() => handleSwitchBoardRows(6)}
                    className={`py-2 rounded-lg text-[11px] font-bold border transition ${
                      boardRows === 6
                        ? 'bg-amber-400 text-stone-950 border-yellow-100'
                        : 'bg-slate-900 text-amber-100 border-amber-500/30 hover:border-amber-400'
                    }`}
                  >
                    5×6 Extended
                  </button>
                </div>
              </div>

              {/* Recent Spin History */}
              <div className="space-y-1.5 flex-1 min-h-0">
                <div className="text-[11px] font-bold text-amber-200 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5" />
                  <span>Recent Spins</span>
                </div>
                {spinHistory.length === 0 ? (
                  <div className="p-3 rounded-xl border border-dashed border-amber-500/25 text-[11px] text-amber-100/60 text-center">
                    Spin the reels to track your combo multipliers and payouts.
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
                    {spinHistory.map((item) => (
                      <div
                        key={item.id}
                        className="px-2.5 py-2 rounded-lg bg-slate-900/90 border border-slate-700/70 flex items-center justify-between text-[11px]"
                      >
                        <div>
                          <div className="font-mono text-slate-200 tabular-nums">
                            {item.wasFree ? 'FREE' : `₱${item.bet}`} · ×{item.maxCombo}
                          </div>
                          <div className="text-[9px] text-slate-400">{item.time}</div>
                        </div>
                        <div
                          className={`font-mono font-bold tabular-nums ${
                            item.win > 0 ? 'text-amber-300' : 'text-slate-500'
                          }`}
                        >
                          {item.win > 0 ? `+₱${formatMoney(item.win)}` : '₱0.000'}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== BUY BONUS CONFIRMATION MODAL ==================== */}
      <AnimatePresence>
        {showBuyBonusConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-xs rounded-2xl bg-[#240a0a] border-2 border-amber-400 p-5 text-center space-y-3 shadow-2xl">
              <h3 className="text-base font-black text-amber-300">BUY FREE GAME BONUS</h3>
              <p className="text-xs text-amber-100/90 leading-relaxed">
                Guarantee 3+ <strong>CHOY ACE</strong> Joker Scatters and unlock <strong>10 Free Spins</strong> with boosted <strong>×2, ×4, ×6, ×10</strong> combo multipliers!
              </p>
              <div className="py-2 rounded-xl bg-black/45 border border-amber-500/40 font-mono text-lg font-black text-yellow-300 tabular-nums">
                {currency === 'wallet' ? '₱' : '🪙'} {(betAmount * 50).toLocaleString()}
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowBuyBonusConfirm(false)}
                  className="py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-white text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleBuyBonus}
                  className="py-2.5 rounded-xl bg-gradient-to-b from-amber-400 to-orange-600 text-stone-950 text-xs font-black shadow"
                >
                  Buy Now
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== SETTINGS / PAYTABLE / RULES MODAL ==================== */}
      <AnimatePresence>
        {showSettingsModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-sm max-h-[85%] overflow-y-auto rounded-2xl bg-[#102b30] border-2 border-amber-500/70 p-4 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between border-b border-amber-500/30 pb-2">
                <h3 className="text-sm font-black text-amber-300">CHOY ACE • Rules &amp; Paytable</h3>
                <button
                  type="button"
                  onClick={() => setShowSettingsModal(false)}
                  className="text-amber-200 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Quick Stats & Controls */}
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-black/35 border border-emerald-500/30">
                  <div className="text-emerald-200/70">Total Spins</div>
                  <div className="font-mono font-bold text-white tabular-nums">{totalSpins}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-black/35 border border-emerald-500/30">
                  <div className="text-emerald-200/70">Session Won</div>
                  <div className="font-mono font-bold text-amber-300 tabular-nums">
                    ₱ {formatMoney(totalWonSession)}
                  </div>
                </div>
              </div>

              {/* Card Payout Showcase */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-amber-200">
                  1,024 Ways (Consecutive Left-to-Right Cols 1 → 2 → 3+)
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {(['ace', 'king', 'queen', 'jack', 'wild_big', 'wild_small', 'scatter', 'spade'] as SuperAceSymbolId[]).map(
                    (sym) => (
                      <div key={sym} className="flex flex-col items-center gap-1">
                        <div className="w-14 aspect-[100/136]">
                          <SuperAceCardFace symbolId={sym} isGolden={sym === 'king'} />
                        </div>
                        <span className="text-[10px] font-mono text-amber-100/90 text-center">
                          {sym === 'wild_big'
                            ? 'Big Wild'
                            : sym === 'wild_small'
                              ? 'Small Wild'
                              : sym === 'scatter'
                                ? '10 Free'
                                : `×${PAYTABLE[sym][2]}`}
                        </span>
                      </div>
                    )
                  )}
                </div>
              </div>

              <div className="text-[11px] text-emerald-100/85 space-y-1 leading-relaxed">
                <p>• Match 3+ identical cards across consecutive reels starting from Reel 1 to shatter &amp; cascade.</p>
                <p>• Golden Cards on Reels 2–4 flip into Small or Big Joker Wilds when they win.</p>
                <p>• Consecutive cascades step up multipliers: <strong>×1 → ×2 → ×3 → ×5</strong> (Free Spins: <strong>×2 → ×4 → ×6 → ×10</strong>).</p>
              </div>

              {/* Board Layout Toggle inside Settings too */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-amber-500/20 text-xs">
                <span className="font-bold text-amber-200">Grid Size:</span>
                <div className="inline-flex gap-1.5">
                  <button
                    type="button"
                    disabled={isSpinning}
                    onClick={() => handleSwitchBoardRows(4)}
                    className={`px-2.5 py-1 rounded-lg font-bold ${
                      boardRows === 4 ? 'bg-amber-400 text-stone-950' : 'bg-stone-800 text-amber-100'
                    }`}
                  >
                    5×4
                  </button>
                  <button
                    type="button"
                    disabled={isSpinning}
                    onClick={() => handleSwitchBoardRows(6)}
                    className={`px-2.5 py-1 rounded-lg font-bold ${
                      boardRows === 6 ? 'bg-amber-400 text-stone-950' : 'bg-stone-800 text-amber-100'
                    }`}
                  >
                    5×6
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-amber-500/20">
                <button
                  type="button"
                  onClick={() => {
                    setShowSettingsModal(false);
                    setScreen('intro');
                  }}
                  className="px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-xs font-bold text-white"
                >
                  Show Feature Intro
                </button>
                <button
                  type="button"
                  onClick={() => setSoundEnabled((s) => !s)}
                  className="px-3 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-bold text-amber-200"
                >
                  Sound: {soundEnabled ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
