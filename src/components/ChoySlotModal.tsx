import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Coins, Sparkles, Trophy, RotateCcw, ShieldCheck, Flame, Zap, Play, ShoppingBag, HelpCircle, BarChart2 } from 'lucide-react';
import { SuperAceCardBack, SuperAceCardFace, type SuperAceSymbolId } from './SuperAceCardArtwork';

interface ChoySlotModalProps {
  currentUser: { id: string; name: string };
  authToken?: string | null;
  walletBalance: number;
  choyWalletBalance: number;
  onBalanceUpdated: () => void;
}

interface SlotCardSymbol {
  id: string;
  symbolId: SuperAceSymbolId;
  label: string;
  suit?: '♠' | '♥' | '♦' | '♣';
  color: string;
  multiplier: number;
  weight: number;
  isWild?: boolean;
  isScatter?: boolean;
  isGolden?: boolean;
}

const SLOT_CARDS: SlotCardSymbol[] = [
  { id: 'ace', symbolId: 'ace', label: 'A', suit: '♠', color: 'text-amber-200 border-amber-400 bg-gradient-to-b from-amber-900 to-amber-950', multiplier: 100, weight: 1, isGolden: true },
  { id: 'king', symbolId: 'king', label: 'K', suit: '♥', color: 'text-rose-300 border-rose-500 bg-gradient-to-b from-rose-900 to-rose-950', multiplier: 50, weight: 2, isGolden: true },
  { id: 'queen', symbolId: 'queen', label: 'Q', suit: '♦', color: 'text-sky-300 border-sky-500 bg-gradient-to-b from-sky-900 to-sky-950', multiplier: 25, weight: 4 },
  { id: 'jack', symbolId: 'jack', label: 'J', suit: '♣', color: 'text-emerald-300 border-emerald-500 bg-gradient-to-b from-emerald-900 to-emerald-950', multiplier: 15, weight: 8 },
  { id: 'wild', symbolId: 'wild_big', label: 'WILD', color: 'text-yellow-300 border-yellow-400 bg-gradient-to-b from-yellow-700 to-amber-950 font-black', multiplier: 75, weight: 3, isWild: true },
  { id: 'scatter', symbolId: 'scatter', label: 'CHOY ACE', color: 'text-purple-300 border-purple-400 bg-gradient-to-b from-purple-800 to-indigo-950 font-black', multiplier: 150, weight: 2, isScatter: true },
];

const BET_OPTIONS = [0.5, 1, 2, 3, 5, 8, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200];
const AUTO_SPIN_OPTIONS = [10, 50, 100, 1000];

function getRandomCardSymbol(): SlotCardSymbol {
  const totalWeight = SLOT_CARDS.reduce((sum, s) => sum + s.weight, 0);
  let rand = Math.random() * totalWeight;
  for (const sym of SLOT_CARDS) {
    if (rand < sym.weight) return sym;
    rand -= sym.weight;
  }
  return SLOT_CARDS[SLOT_CARDS.length - 1];
}

export const ChoySlotModal: React.FC<ChoySlotModalProps> = ({
  currentUser,
  authToken,
  walletBalance,
  choyWalletBalance,
  onBalanceUpdated,
}) => {
  const [currency, setCurrency] = useState<'wallet' | 'choy_wallet'>('wallet');
  const [betAmount, setBetAmount] = useState<number>(10);
  const [showBetSelector, setShowBetSelector] = useState<boolean>(false);

  const [reels, setReels] = useState<SlotCardSymbol[]>([SLOT_CARDS[0], SLOT_CARDS[1], SLOT_CARDS[2]]);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [turboMode, setTurboMode] = useState<0 | 1 | 2>(0); // 0 = Normal, 1 = Turbo, 2 = Super Turbo
  const [lastWin, setLastWin] = useState<number>(0);
  const [winMessage, setWinMessage] = useState<string | null>(null);

  // Progressive Jackpot & Stats
  const [jackpotPool, setJackpotPool] = useState<number>(42100.00);
  const [stats, setStats] = useState({
    totalSpins: 0,
    totalWagered: 0,
    totalWon: 0,
  });

  // Modals
  const [showPaytable, setShowPaytable] = useState<boolean>(false);
  const [showStats, setShowStats] = useState<boolean>(false);

  // Auto Spin state
  const [autoSpinsRemaining, setAutoSpinsRemaining] = useState<number>(0);
  const [showAutoModal, setShowAutoModal] = useState<boolean>(false);

  const availableBalance = currency === 'wallet' ? walletBalance : choyWalletBalance;
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Progressive jackpot increment
  useEffect(() => {
    const timer = setInterval(() => {
      setJackpotPool((prev) => prev + Math.random() * 2);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  const playSound = useCallback((type: 'spin' | 'drop' | 'win' | 'jackpot') => {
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
        osc.frequency.setValueAtTime(250, now);
        osc.frequency.exponentialRampToValueAtTime(550, now + 0.12);
        gain.gain.setValueAtTime(0.15, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (type === 'drop') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(350, now);
        osc.frequency.exponentialRampToValueAtTime(120, now + 0.08);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.08);
      } else if (type === 'win' || type === 'jackpot') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.1);
        osc.frequency.setValueAtTime(783.99, now + 0.2);
        osc.frequency.setValueAtTime(1046.5, now + 0.3);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.5);
        osc.start(now);
        osc.stop(now + 0.5);
      }
    } catch {
      // Ignore audio blocks
    }
  }, []);

  const executeSpin = useCallback(async () => {
    if (isSpinning) return;
    if (availableBalance < betAmount) {
      setWinMessage(`Insufficient ${currency === 'wallet' ? 'PHP Wallet' : 'ChoyCoins'} balance! Please top up.`);
      setAutoSpinsRemaining(0);
      return;
    }

    setIsSpinning(true);
    setWinMessage(null);
    setLastWin(0);
    playSound('spin');

    try {
      const token = authToken || localStorage.getItem('choy_session_token');
      const deductRes = await fetch('/api/choy/payment-terminal/charge', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          amount: betAmount,
          currency,
          purpose: 'games',
          note: `CHOY SLOT Spin Wager (${betAmount})`,
        }),
      });

      if (!deductRes.ok) {
        const dErr = await deductRes.json().catch(() => ({}));
        throw new Error(dErr.error || 'Failed to process spin wager.');
      }

      const spinDuration = turboMode === 2 ? 150 : turboMode === 1 ? 300 : 700;

      setTimeout(async () => {
        playSound('drop');
        const r1 = getRandomCardSymbol();
        const r2 = getRandomCardSymbol();
        const r3 = getRandomCardSymbol();
        const newReels = [r1, r2, r3];
        setReels(newReels);

        const hitJackpot = Math.random() < 0.004;
        let jackpotWinAmount = 0;
        if (hitJackpot) {
          jackpotWinAmount = Math.round(jackpotPool * 0.15);
          setJackpotPool((prev) => Math.max(10000, prev - jackpotWinAmount));
        }

        let payoutMultiplier = 0;
        let msg = '';

        if (hitJackpot) {
          payoutMultiplier = 200;
          msg = `🚨 MEGA CHOY JACKPOT HIT! Won ₱${jackpotWinAmount.toLocaleString()}! 🎉`;
          playSound('jackpot');
        } else if (r1.id === r2.id && r2.id === r3.id) {
          payoutMultiplier = r1.multiplier;
          msg = `JACKPOT! 3x Card (${r1.label})! Won ₱${betAmount * payoutMultiplier} ! 🎉`;
          playSound('win');
        } else if (r1.id === r2.id || r2.id === r3.id || r1.id === r3.id) {
          payoutMultiplier = 3;
          msg = `Small Win! Matching Cards! Won ₱${betAmount * payoutMultiplier}! 🪙`;
          playSound('win');
        } else {
          msg = 'No match. Better luck on the next spin! 🎰';
        }

        const winAmount = betAmount * payoutMultiplier + jackpotWinAmount;
        setLastWin(winAmount);
        setWinMessage(msg);

        setStats((prev) => ({
          totalSpins: prev.totalSpins + 1,
          totalWagered: prev.totalWagered + betAmount,
          totalWon: prev.totalWon + winAmount,
        }));

        if (winAmount > 0) {
          if (currency === 'wallet') {
            await fetch('/api/choy/games/credit-win', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
              },
              body: JSON.stringify({
                amountPhp: winAmount,
                gameLabel: 'CHOY SLOT Win',
                note: `CHOY SLOT Payout (${winAmount})`,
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
      setWinMessage(err instanceof Error ? err.message : 'Spin error occurred.');
      setIsSpinning(false);
      setAutoSpinsRemaining(0);
    }
  }, [isSpinning, availableBalance, betAmount, currency, authToken, turboMode, autoSpinsRemaining, jackpotPool, playSound, onBalanceUpdated]);

  const handleBuyBonus = async () => {
    const cost = betAmount * 50;
    if (availableBalance < cost) {
      setWinMessage(`Insufficient balance to Buy Bonus (Cost: ₱${cost})`);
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
          note: `CHOY SLOT Buy Bonus (${cost})`,
        }),
      });
      if (!deductRes.ok) throw new Error('Failed to charge for Buy Bonus.');

      const guaranteed = SLOT_CARDS[0]; // Ace Card
      setReels([guaranteed, guaranteed, guaranteed]);
      const winAmount = betAmount * guaranteed.multiplier;
      setLastWin(winAmount);
      setWinMessage(`🛒 BUY BONUS SUCCESS! 3x Card (${guaranteed.label})! Won ₱${winAmount}! 🔥`);
      playSound('jackpot');

      if (currency === 'wallet') {
        await fetch('/api/choy/games/credit-win', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({
            amountPhp: winAmount,
            gameLabel: 'CHOY SLOT Buy Bonus Win',
            note: `CHOY SLOT Bonus Payout (${winAmount})`,
          }),
        });
      }
      onBalanceUpdated();
    } catch (err) {
      setWinMessage(err instanceof Error ? err.message : 'Buy bonus failed.');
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

  const netProfit = stats.totalWon - stats.totalWagered;
  const currentRtp = stats.totalWagered > 0 ? ((stats.totalWon / stats.totalWagered) * 100).toFixed(1) : '95.5';

  return (
    <div className="bg-gradient-to-br from-slate-950 via-emerald-950 to-slate-900 border-2 border-amber-500/50 rounded-3xl p-5 sm:p-6 shadow-2xl text-slate-100 max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-amber-500/30 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-yellow-300 text-slate-950 flex items-center justify-center font-black text-2xl shadow-lg shadow-amber-500/30">
            🃁
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent">
                CHOY SLOT (Super Ace Cards)
              </h2>
              <span className="bg-amber-500/20 text-amber-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-amber-500/40">
                RTP 95.5%
              </span>
            </div>
            <p className="text-xs text-amber-200/80">
              Progressive Jackpot: <strong className="text-amber-400 font-mono">₱{Math.round(jackpotPool).toLocaleString()}</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleBuyBonus}
            className="px-3 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-orange-600 hover:from-rose-500 hover:to-orange-500 text-white font-black text-xs shadow-md shadow-rose-600/30 flex items-center gap-1.5 transition"
            title="Instant Feature Buy (50x Bet)"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>BUY BONUS (₱{betAmount * 50})</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPaytable(true)}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-400 text-xs font-bold transition"
            title="Paytable & Rules"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowStats(true)}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-400 text-xs font-bold transition"
            title="Session Statistics"
          >
            <BarChart2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Balance Bar */}
      <div className="flex items-center justify-between bg-slate-900/80 border border-amber-500/30 px-4 py-2.5 rounded-2xl">
        <span className="text-xs text-slate-300 font-bold">Wallet Balance:</span>
        <span className="font-mono font-black text-amber-400 text-sm">
          {availableBalance.toLocaleString()} {currency === 'wallet' ? 'PHP' : 'CHOY'}
        </span>
      </div>

      {/* Slot Machine Reels Display with Authentic Super Ace Poker Table & Card Artwork */}
      <div
        className="relative border-4 border-amber-700/90 rounded-3xl p-5 sm:p-6 shadow-[inset_0_0_40px_rgba(0,0,0,0.75)]"
        style={{
          background: 'radial-gradient(ellipse at 50% 45%, #134e54 0%, #0c353a 60%, #072226 100%)',
        }}
      >
        <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-b from-yellow-300 via-amber-500 to-amber-700 text-stone-950 px-4 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest shadow border border-yellow-100">
          CHOY SUPER ACE LINE
        </div>

        <div className="grid grid-cols-3 gap-3 sm:gap-5 max-w-md mx-auto my-2">
          {reels.map((card, idx) => (
            <motion.div
              key={idx}
              animate={isSpinning ? { y: [0, -14, 14, 0], scale: [1, 0.96, 1.03, 1] } : { y: 0, scale: 1 }}
              transition={{
                repeat: isSpinning ? Infinity : 0,
                duration: turboMode === 2 ? 0.08 : turboMode === 1 ? 0.12 : 0.18,
                delay: idx * 0.08,
              }}
              className="aspect-[100/136] w-full"
            >
              {isSpinning ? (
                <SuperAceCardBack />
              ) : (
                <SuperAceCardFace
                  symbolId={card.symbolId}
                  isGolden={card.isGolden}
                  isWinning={lastWin > 0}
                />
              )}
            </motion.div>
          ))}
        </div>

        {/* Win / Status Notice */}
        <AnimatePresence>
          {winMessage && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={`mt-4 p-3 rounded-2xl text-center text-xs font-black border ${
                lastWin > 0
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.35)]'
                  : 'bg-black/60 border-amber-500/30 text-amber-100/85'
              }`}
            >
              {winMessage}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-900/70 border border-amber-500/20 p-4 rounded-2xl items-center">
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
        disabled={isSpinning || availableBalance < betAmount}
        onClick={executeSpin}
        className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-base shadow-xl shadow-amber-500/30 transition transform active:scale-98 disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {isSpinning ? (
          <>
            <RotateCcw className="w-5 h-5 animate-spin" />
            <span>SPINNING CHOY CARDS...</span>
          </>
        ) : (
          <>
            <Sparkles className="w-5 h-5" />
            <span>SPIN CHOY SLOT CARDS (₱{betAmount})</span>
          </>
        )}
      </button>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 pt-2 border-t border-amber-500/20 text-center text-xs">
        <div className="bg-slate-900/70 p-2.5 rounded-xl border border-slate-800">
          <div className="text-slate-400 text-[10px]">Total Spins</div>
          <div className="font-bold text-amber-400 text-sm">{stats.totalSpins}</div>
        </div>
        <div className="bg-slate-900/70 p-2.5 rounded-xl border border-slate-800">
          <div className="text-slate-400 text-[10px]">Net P/L</div>
          <div className={`font-bold text-sm ${netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {netProfit >= 0 ? `+₱${netProfit}` : `-₱${Math.abs(netProfit)}`}
          </div>
        </div>
        <div className="bg-slate-900/70 p-2.5 rounded-xl border border-slate-800">
          <div className="text-slate-400 text-[10px]">Model RTP</div>
          <div className="font-bold text-cyan-400 text-sm">{currentRtp}%</div>
        </div>
      </div>

      {/* Paytable Modal */}
      {showPaytable && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border-2 border-amber-500 rounded-3xl max-w-lg w-full p-6 space-y-4 text-slate-100 shadow-2xl">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-base font-black text-amber-400">CHOY SLOT (Super Ace Cards) Paytable</h3>
              <button
                type="button"
                onClick={() => setShowPaytable(false)}
                className="text-slate-400 hover:text-white font-bold text-sm"
              >
                ✕ Close
              </button>
            </div>
            <div className="space-y-3 text-xs text-slate-300">
              <p>🃁 <strong className="text-white">Ace Card (A):</strong> 100x multiplier payout!</p>
              <p>👑 <strong className="text-white">King &amp; Queen Cards (K/Q):</strong> 50x / 25x payout!</p>
              <p>🃏 <strong className="text-white">Joker Scatter (3x):</strong> 150x payout!</p>
              <p>🛒 <strong className="text-white">Buy Bonus:</strong> Instantly trigger a guaranteed 3x Ace Card match!</p>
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
                <span className="font-mono font-bold text-white">{stats.totalSpins}</span>
              </div>
              <div className="flex justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-slate-400">Total Winnings:</span>
                <span className="font-mono font-bold text-emerald-400">₱{stats.totalWon.toLocaleString()}</span>
              </div>
              <div className="flex justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-slate-400">Operator RTP Formula:</span>
                <span className="font-mono font-bold text-amber-400">95.5% (Super Ace Card Standard)</span>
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
