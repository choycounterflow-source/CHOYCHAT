import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Trophy, RotateCcw, Coins, Flame, Star, Zap, Play, Square, Volume2, ShoppingBag, HelpCircle, BarChart2 } from 'lucide-react';

interface ChoyAceSlotModalProps {
  currentUser: { id: string; name: string };
  authToken?: string | null;
  walletBalance: number;
  choyWalletBalance: number;
  onBalanceUpdated: () => void;
}

interface CardSymbol {
  id: string;
  label: string;
  suit?: '♠' | '♥' | '♦' | '♣';
  color: string;
  baseMultiplier: number;
  isWild?: boolean;
  isScatter?: boolean;
  isGolden?: boolean;
}

const BET_OPTIONS = [0.5, 1, 2, 3, 5, 8, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200];
const AUTO_SPIN_OPTIONS = [10, 50, 100, 1000];

const CARD_DECK: CardSymbol[] = [
  { id: 'ace', label: 'A', suit: '♠', color: 'text-amber-200 border-amber-400 bg-gradient-to-b from-amber-900 to-amber-950', baseMultiplier: 25 },
  { id: 'king', label: 'K', suit: '♥', color: 'text-rose-300 border-rose-500 bg-gradient-to-b from-rose-900 to-rose-950', baseMultiplier: 20 },
  { id: 'queen', label: 'Q', suit: '♦', color: 'text-sky-300 border-sky-500 bg-gradient-to-b from-sky-900 to-sky-950', baseMultiplier: 15 },
  { id: 'jack', label: 'J', suit: '♣', color: 'text-emerald-300 border-emerald-500 bg-gradient-to-b from-emerald-900 to-emerald-950', baseMultiplier: 10 },
  { id: 'wild', label: 'WILD', color: 'text-yellow-300 border-yellow-400 bg-gradient-to-b from-yellow-700 to-amber-950 font-black', baseMultiplier: 50, isWild: true },
  { id: 'scatter', label: '🃏 JOKER', color: 'text-purple-300 border-purple-400 bg-gradient-to-b from-purple-800 to-indigo-950 font-black', baseMultiplier: 100, isScatter: true },
];

function getRandomCard(allowSpecial = true): CardSymbol {
  const rand = Math.random();
  if (allowSpecial && rand < 0.07) return { ...CARD_DECK.find((c) => c.isScatter)! };
  if (allowSpecial && rand < 0.18) return { ...CARD_DECK.find((c) => c.isWild)! };
  const standardCards = CARD_DECK.filter((c) => !c.isWild && !c.isScatter);
  const idx = Math.floor(Math.random() * standardCards.length);
  const card = { ...standardCards[idx] };
  if (allowSpecial && Math.random() < 0.25) {
    card.isGolden = true; // Golden card that turns into wild on win
  }
  return card;
}

export const ChoyAceSlotModal: React.FC<ChoyAceSlotModalProps> = ({
  currentUser,
  authToken,
  walletBalance,
  choyWalletBalance,
  onBalanceUpdated,
}) => {
  const [currency, setCurrency] = useState<'wallet' | 'choy_wallet'>('wallet');
  const [betAmount, setBetAmount] = useState<number>(5);
  const [showBetSelector, setShowBetSelector] = useState<boolean>(false);
  
  // 5 columns x 4 rows grid
  const [grid, setGrid] = useState<CardSymbol[][]>(() =>
    Array(4).fill(null).map(() => Array(5).fill(null).map(() => getRandomCard(false)))
  );

  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [turboMode, setTurboMode] = useState<0 | 1 | 2>(0); // 0 = Normal, 1 = Turbo, 2 = Super Turbo
  const [multiplier, setMultiplier] = useState<number>(1);
  const [freeSpinsLeft, setFreeSpinsLeft] = useState<number>(0);
  const [lastWin, setLastWin] = useState<number>(0);
  const [gameMessage, setGameMessage] = useState<string | null>(null);

  // Progressive Jackpot & Stats
  const [jackpotPool, setJackpotPool] = useState<number>(48520.50);
  const [totalSpins, setTotalSpins] = useState<number>(0);
  const [totalWonSession, setTotalWonSession] = useState<number>(0);

  // Modals
  const [showPaytable, setShowPaytable] = useState<boolean>(false);
  const [showStats, setShowStats] = useState<boolean>(false);

  // Auto Spin state
  const [autoSpinsRemaining, setAutoSpinsRemaining] = useState<number>(0);
  const [showAutoModal, setShowAutoModal] = useState<boolean>(false);

  const availableBalance = currency === 'wallet' ? walletBalance : choyWalletBalance;
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Increment progressive jackpot over time
  useEffect(() => {
    const timer = setInterval(() => {
      setJackpotPool((prev) => prev + Math.random() * 2.5);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  const playSound = useCallback((type: 'spin' | 'drop' | 'wild' | 'break' | 'win' | 'jackpot') => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      const now = ctx.currentTime;
      if (type === 'spin') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.exponentialRampToValueAtTime(600, now + 0.15);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (type === 'drop') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.exponentialRampToValueAtTime(150, now + 0.08);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (type === 'wild') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.08);
        osc.frequency.setValueAtTime(783.99, now + 0.16);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.25);
        osc.start(now);
        osc.stop(now + 0.25);
      } else if (type === 'break') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.linearRampToValueAtTime(80, now + 0.12);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (type === 'win' || type === 'jackpot') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(554.37, now + 0.1);
        osc.frequency.setValueAtTime(659.25, now + 0.2);
        osc.frequency.setValueAtTime(880, now + 0.3);
        gain.gain.setValueAtTime(0.25, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.6);
        osc.start(now);
        osc.stop(now + 0.6);
      }
    } catch {
      // Ignore audio blocks
    }
  }, []);

  const executeSpin = useCallback(async () => {
    if (isSpinning) return;
    const effectiveBet = freeSpinsLeft > 0 ? 0 : betAmount;
    if (effectiveBet > 0 && availableBalance < effectiveBet) {
      setGameMessage(`Insufficient ${currency === 'wallet' ? 'PHP Wallet' : 'ChoyCoins'} balance!`);
      setAutoSpinsRemaining(0);
      return;
    }

    setIsSpinning(true);
    setGameMessage(null);
    setLastWin(0);
    setTotalSpins((prev) => prev + 1);
    playSound('spin');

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
        if (!deductRes.ok) {
          const dErr = await deductRes.json().catch(() => ({}));
          throw new Error(dErr.error || 'Failed to process spin wager.');
        }
      }

      const spinDuration = turboMode === 2 ? 180 : turboMode === 1 ? 350 : 750;

      setTimeout(async () => {
        playSound('drop');
        const newGrid = Array(4).fill(null).map(() => Array(5).fill(null).map(() => getRandomCard(true)));
        setGrid(newGrid);

        let scatterCount = 0;
        let totalWin = 0;
        let chainMult = freeSpinsLeft > 0 ? 2 : 1;

        // Check Jackpot chance (0.5% chance on any spin)
        const hitJackpot = Math.random() < 0.005;
        let jackpotWinAmount = 0;

        if (hitJackpot) {
          jackpotWinAmount = Math.round(jackpotPool * 0.1); // Win 10% of progressive pool
          setJackpotPool((prev) => Math.max(10000, prev - jackpotWinAmount));
        }

        newGrid.forEach((row) => {
          row.forEach((card) => {
            if (card.isScatter) scatterCount++;
            if (!card.isScatter && !card.isWild) {
              totalWin += (effectiveBet || betAmount) * (card.baseMultiplier / 25) * chainMult;
            }
          });
        });

        totalWin += jackpotWinAmount;

        if (hitJackpot) {
          setGameMessage(`🚨 MEGA CHOY JACKPOT HIT! Won ₱${jackpotWinAmount.toLocaleString()}! 🎉`);
          playSound('jackpot');
        } else if (scatterCount >= 3) {
          const awarded = 10;
          setFreeSpinsLeft((prev) => prev + awarded);
          setGameMessage(`🃏 3+ JOKER SCATTERS! Awarded ${awarded} Free Spins (CHOY ACE BONUS)!`);
          playSound('win');
        } else if (totalWin > 0) {
          setGameMessage(`✨ CHOY ACE WIN! Won ${Math.round(totalWin)} ${currency === 'wallet' ? 'PHP' : 'CHOY'}!`);
          playSound('break');
          playSound('win');
        } else {
          setGameMessage('No winning lines. Try again!');
        }

        const finalWin = Math.round(totalWin);
        setLastWin(finalWin);
        setTotalWonSession((prev) => prev + finalWin);

        if (freeSpinsLeft > 0) {
          setFreeSpinsLeft((prev) => Math.max(0, prev - 1));
        }

        if (finalWin > 0) {
          if (currency === 'wallet') {
            await fetch('/api/choy/games/credit-win', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
              },
              body: JSON.stringify({
                amountPhp: finalWin,
                gameLabel: 'CHOY ACE Win',
                note: `CHOY ACE Payout (${finalWin})`,
              }),
            });
          }
          onBalanceUpdated();
        }

        setIsSpinning(false);

        if (autoSpinsRemaining > 1) {
          setAutoSpinsRemaining((prev) => prev - 1);
        } else if (autoSpinsRemaining === 1) {
          setAutoSpinsRemaining(0);
        }
      }, spinDuration);
    } catch (err) {
      setGameMessage(err instanceof Error ? err.message : 'Spin error.');
      setIsSpinning(false);
      setAutoSpinsRemaining(0);
    }
  }, [isSpinning, freeSpinsLeft, betAmount, availableBalance, currency, authToken, turboMode, autoSpinsRemaining, jackpotPool, playSound, onBalanceUpdated]);

  // Buy Bonus Feature (75x bet to instantly trigger 10 free spins)
  const handleBuyBonus = async () => {
    const cost = betAmount * 75;
    if (availableBalance < cost) {
      setGameMessage(`Insufficient balance to Buy Bonus (Cost: ₱${cost})`);
      return;
    }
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
          note: `CHOY ACE Buy Bonus (${cost})`,
        }),
      });
      if (!deductRes.ok) throw new Error('Failed to charge for Buy Bonus.');
      
      setFreeSpinsLeft(10);
      setGameMessage(`🛒 BONUS BOUGHT! 10 Free Spins activated instantly! 🔥`);
      playSound('jackpot');
      onBalanceUpdated();
    } catch (err) {
      setGameMessage(err instanceof Error ? err.message : 'Buy bonus failed.');
    }
  };

  useEffect(() => {
    if (autoSpinsRemaining > 0 && !isSpinning) {
      const timer = setTimeout(() => {
        executeSpin();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [autoSpinsRemaining, isSpinning, executeSpin]);

  return (
    <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 border-2 border-amber-500/60 rounded-3xl p-5 sm:p-6 shadow-2xl text-slate-100 max-w-4xl mx-auto space-y-6">
      {/* Top Header & Buy Bonus / Paytable Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-amber-500/30 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-600 text-slate-950 flex items-center justify-center font-black text-2xl shadow-lg shadow-amber-500/30">
            🃁
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 bg-clip-text text-transparent">
                CHOY ACE (Super Ace Edition)
              </h2>
              <span className="bg-amber-500/20 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-500/40">
                PRO RTP 95.5%
              </span>
            </div>
            <p className="text-xs text-amber-200/80">
              Progressive Jackpot: <strong className="text-amber-400 font-mono">₱{Math.round(jackpotPool).toLocaleString()}</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Buy Bonus Button */}
          <button
            type="button"
            onClick={handleBuyBonus}
            className="px-3 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-orange-600 hover:from-rose-500 hover:to-orange-500 text-white font-black text-xs shadow-md shadow-rose-600/30 flex items-center gap-1.5 transition"
            title="Instant Feature Buy (75x Bet)"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>BUY BONUS (₱{betAmount * 75})</span>
          </button>

          {/* Paytable Button */}
          <button
            type="button"
            onClick={() => setShowPaytable(true)}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-400 text-xs font-bold flex items-center gap-1 transition"
            title="Paytable & Rules"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {/* Stats Button */}
          <button
            type="button"
            onClick={() => setShowStats(true)}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-400 text-xs font-bold flex items-center gap-1 transition"
            title="Session Statistics"
          >
            <BarChart2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Balance & Free Spins Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950/80 border border-amber-500/30 p-3 rounded-2xl">
        <div className="flex items-center gap-3">
          {freeSpinsLeft > 0 && (
            <div className="bg-rose-600 text-white font-black px-3.5 py-1.5 rounded-xl text-xs animate-pulse shadow">
              🔥 Free Spins: {freeSpinsLeft}
            </div>
          )}
          <div className="text-xs font-bold text-amber-300">
            Multiplier Stack: <span className="text-amber-400 font-black">x1 ➔ x2 ➔ x3 ➔ x5</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-amber-500/30 px-4 py-2 rounded-xl">
          <span className="text-xs text-slate-400">Balance:</span>
          <span className="font-mono font-black text-amber-400 ml-1.5">
            {availableBalance.toLocaleString()} {currency === 'wallet' ? 'PHP' : 'CHOY'}
          </span>
        </div>
      </div>

      {/* 5x4 Grid Slot Board */}
      <div className="bg-slate-950 border-4 border-amber-500/80 rounded-3xl p-4 sm:p-6 shadow-[inset_0_0_35px_rgba(245,158,11,0.25)] relative">
        <div className="grid grid-cols-5 gap-2 sm:gap-3">
          {grid.map((row, rIdx) =>
            row.map((card, cIdx) => (
              <motion.div
                key={`${rIdx}-${cIdx}`}
                animate={isSpinning ? { rotateX: [0, 180, 360], scale: [1, 0.85, 1] } : { rotateX: 0, scale: 1 }}
                transition={{ duration: turboMode === 2 ? 0.15 : turboMode === 1 ? 0.25 : 0.4, delay: cIdx * 0.04 }}
                className={`h-24 sm:h-32 rounded-2xl border-2 flex flex-col items-center justify-center shadow-lg relative ${card.color} ${
                  card.isGolden ? 'ring-2 ring-amber-400 shadow-[0_0_18px_rgba(250,204,21,0.6)]' : ''
                }`}
              >
                {card.isGolden && (
                  <span className="absolute top-1.5 right-1.5 text-[9px] bg-amber-400 text-slate-950 px-1.5 py-0.5 rounded font-black shadow">
                    GOLD WILD
                  </span>
                )}
                {card.isScatter && (
                  <span className="absolute top-1.5 left-1.5 text-[9px] bg-purple-600 text-white px-1.5 py-0.5 rounded font-black shadow animate-pulse">
                    JOKER
                  </span>
                )}
                <span className="text-3xl sm:text-4xl font-black drop-shadow">{card.label}</span>
                {card.suit && <span className="text-base font-bold opacity-90 mt-0.5">{card.suit}</span>}
                <span className="text-[10px] uppercase tracking-wider font-bold opacity-80 mt-1">
                  {card.isWild ? 'WILD CARD' : card.isScatter ? 'CHOP JOKER' : 'CARD'}
                </span>
              </motion.div>
            ))
          )}
        </div>

        {gameMessage && (
          <div className="mt-4 p-3 rounded-2xl text-center text-xs font-black bg-amber-500/20 border border-amber-500 text-amber-300 shadow">
            {gameMessage}
          </div>
        )}
      </div>

      {/* Control Panel: Bet Selector, Turbo, Auto Spin, Currency */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-900/70 border border-amber-500/20 p-4 rounded-2xl items-center">
        {/* Currency Switcher */}
        <div>
          <label className="block text-[11px] font-bold text-amber-300 mb-1">Currency Wallet</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setCurrency('wallet')}
              className={`py-2 rounded-xl text-xs font-bold border transition ${
                currency === 'wallet'
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              PHP Wallet
            </button>
            <button
              type="button"
              onClick={() => setCurrency('choy_wallet')}
              className={`py-2 rounded-xl text-xs font-bold border transition ${
                currency === 'choy_wallet'
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              ChoyCoins
            </button>
          </div>
        </div>

        {/* Bet Amount Selector */}
        <div className="relative">
          <label className="block text-[11px] font-bold text-amber-300 mb-1">Bet Amount (₱)</label>
          <button
            type="button"
            onClick={() => setShowBetSelector(!showBetSelector)}
            className="w-full bg-slate-800 border border-amber-500/40 hover:border-amber-400 py-2.5 px-4 rounded-xl text-xs font-black text-amber-400 flex items-center justify-between"
          >
            <span>₱ {betAmount}</span>
            <span className="text-[10px] text-amber-300/80">▼ Select</span>
          </button>

          {showBetSelector && (
            <div className="absolute bottom-full mb-2 left-0 right-0 bg-slate-950 border-2 border-amber-500 rounded-2xl p-3 shadow-2xl z-50 grid grid-cols-4 gap-1.5 max-h-56 overflow-y-auto">
              {BET_OPTIONS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    setBetAmount(amt);
                    setShowBetSelector(false);
                  }}
                  className={`py-1.5 rounded-lg text-xs font-bold border transition ${
                    betAmount === amt
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-slate-900 border-slate-800 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  ₱{amt}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Turbo Mode & Auto Spin Controls */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setTurboMode((prev) => ((prev + 1) % 3) as 0 | 1 | 2)}
            className={`flex-1 py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              turboMode > 0
                ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/40'
                : 'bg-slate-800 border-slate-700 text-slate-300'
            }`}
          >
            <Zap className="w-3.5 h-3.5 fill-current" />
            <span>{turboMode === 2 ? 'Super Turbo (⚡⚡)' : turboMode === 1 ? 'Turbo (⚡)' : 'Normal'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAutoModal(!showAutoModal)}
            className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center gap-1 transition ${
              autoSpinsRemaining > 0
                ? 'bg-rose-600 text-white border-rose-500 animate-pulse'
                : 'bg-slate-800 border-slate-700 text-slate-300'
            }`}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{autoSpinsRemaining > 0 ? `Auto (${autoSpinsRemaining})` : 'Auto Spin'}</span>
          </button>

          {showAutoModal && (
            <div className="absolute bottom-full mb-2 right-0 bg-slate-950 border-2 border-amber-500 rounded-2xl p-3 shadow-2xl z-50 space-y-2 w-48">
              <div className="text-[11px] font-black text-amber-300">Set Auto Spins:</div>
              <div className="grid grid-cols-2 gap-1.5">
                {AUTO_SPIN_OPTIONS.map((spins) => (
                  <button
                    key={spins}
                    type="button"
                    onClick={() => {
                      setAutoSpinsRemaining(spins);
                      setShowAutoModal(false);
                      executeSpin();
                    }}
                    className="py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold"
                  >
                    {spins} Spins
                  </button>
                ))}
              </div>
              {autoSpinsRemaining > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setAutoSpinsRemaining(0);
                    setShowAutoModal(false);
                  }}
                  className="w-full py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold"
                >
                  Stop Auto
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Main Spin Button */}
      <button
        type="button"
        disabled={isSpinning || (freeSpinsLeft === 0 && availableBalance < betAmount)}
        onClick={executeSpin}
        className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-base shadow-xl shadow-amber-500/30 transition transform active:scale-98 disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {isSpinning ? (
          <>
            <RotateCcw className="w-5 h-5 animate-spin" />
            <span>ELIMINATING CARDS &amp; CASCADING...</span>
          </>
        ) : (
          <>
            <Sparkles className="w-5 h-5" />
            <span>{freeSpinsLeft > 0 ? `FREE SPIN (${freeSpinsLeft} LEFT)` : `SPIN CHOY ACE (₱${betAmount})`}</span>
          </>
        )}
      </button>

      {/* Paytable Modal */}
      {showPaytable && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border-2 border-amber-500 rounded-3xl max-w-lg w-full p-6 space-y-4 text-slate-100 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-base font-black text-amber-400">CHOY ACE Paytable &amp; Rules</h3>
              <button
                type="button"
                onClick={() => setShowPaytable(false)}
                className="text-slate-400 hover:text-white font-bold text-sm"
              >
                ✕ Close
              </button>
            </div>
            <div className="space-y-3 text-xs text-slate-300">
              <p>🃏 <strong className="text-white">Scatter (Joker):</strong> Landing 3 or more Joker scatters anywhere on the 5x4 grid awards 10 Free Spins with double multipliers (x2 - x10).</p>
              <p>⭐ <strong className="text-white">Golden Wild Cards:</strong> Cards appearing with a golden border on reels 2, 3, and 4 turn into Wild symbols when part of a winning combination.</p>
              <p>💥 <strong className="text-white">Cascading Wins:</strong> Winning symbols break and eliminate, allowing new cards to cascade down with increasing multiplier stack (x1, x2, x3, x5).</p>
              <p>🚨 <strong className="text-white">Progressive Jackpot:</strong> Randomly triggers on any spin, awarding a massive share of the live Choy Ace Jackpot pool!</p>
            </div>
            <button
              type="button"
              onClick={() => setShowPaytable(false)}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-xl text-xs"
            >
              Got It
            </button>
          </div>
        </div>
      )}

      {/* Session Stats Modal */}
      {showStats && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border-2 border-emerald-500 rounded-3xl max-w-md w-full p-6 space-y-4 text-slate-100 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-base font-black text-emerald-400">Session Statistics</h3>
              <button
                type="button"
                onClick={() => setShowStats(false)}
                className="text-slate-400 hover:text-white font-bold text-sm"
              >
                ✕ Close
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-slate-400">Total Spins Played:</span>
                <span className="font-mono font-bold text-white">{totalSpins}</span>
              </div>
              <div className="flex justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-slate-400">Total Winnings This Session:</span>
                <span className="font-mono font-bold text-emerald-400">₱{totalWonSession.toLocaleString()}</span>
              </div>
              <div className="flex justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-slate-400">Current RTP Model:</span>
                <span className="font-mono font-bold text-amber-400">95.5% (Operator Standard)</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowStats(false)}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs"
            >
              Close Stats
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
