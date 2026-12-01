import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Trophy, RotateCcw, Coins, Flame, Star, Zap } from 'lucide-react';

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
  suit?: '♠' | '♥' | '♦' | '♣' | '★';
  color: string;
  baseMultiplier: number;
  isWild?: boolean;
  isScatter?: boolean;
  isGolden?: boolean;
}

const CARD_DECK: CardSymbol[] = [
  { id: 'ace', label: 'A', suit: '♠', color: 'text-amber-300 border-amber-500 bg-amber-950/80', baseMultiplier: 20 },
  { id: 'king', label: 'K', suit: '♥', color: 'text-rose-400 border-rose-500 bg-rose-950/80', baseMultiplier: 15 },
  { id: 'queen', label: 'Q', suit: '♦', color: 'text-blue-400 border-blue-500 bg-blue-950/80', baseMultiplier: 12 },
  { id: 'jack', label: 'J', suit: '♣', color: 'text-emerald-400 border-emerald-500 bg-emerald-950/80', baseMultiplier: 10 },
  { id: 'ten', label: '10', suit: '★', color: 'text-purple-400 border-purple-500 bg-purple-950/80', baseMultiplier: 8 },
  { id: 'wild', label: 'WILD', color: 'text-yellow-300 border-yellow-400 bg-yellow-950/90 font-black', baseMultiplier: 50, isWild: true },
  { id: 'scatter', label: '🪙', color: 'text-amber-200 border-amber-300 bg-amber-900/90 font-black', baseMultiplier: 100, isScatter: true },
];

function getRandomCard(allowSpecial = true): CardSymbol {
  const rand = Math.random();
  if (allowSpecial && rand < 0.08) return CARD_DECK.find((c) => c.isScatter)!;
  if (allowSpecial && rand < 0.18) return CARD_DECK.find((c) => c.isWild)!;
  const standardCards = CARD_DECK.filter((c) => !c.isWild && !c.isScatter);
  const idx = Math.floor(Math.random() * standardCards.length);
  const card = { ...standardCards[idx] };
  // 15% chance to be a Golden Card on middle reels
  if (allowSpecial && Math.random() < 0.22) {
    card.isGolden = true;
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
  const [betAmount, setBetAmount] = useState<number>(20);
  const [grid, setGrid] = useState<CardSymbol[][]>(() =>
    Array(4).fill(null).map(() => Array(5).fill(null).map(() => getRandomCard(false)))
  );
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [multiplier, setMultiplier] = useState<number>(1);
  const [freeSpinsLeft, setFreeSpinsLeft] = useState<number>(0);
  const [lastWin, setLastWin] = useState<number>(0);
  const [gameMessage, setGameMessage] = useState<string | null>(null);

  const availableBalance = currency === 'wallet' ? walletBalance : choyWalletBalance;

  const handleSpin = async () => {
    if (isSpinning) return;
    const effectiveBet = freeSpinsLeft > 0 ? 0 : betAmount;
    if (effectiveBet > 0 && availableBalance < effectiveBet) {
      setGameMessage(`Insufficient ${currency === 'wallet' ? 'PHP Wallet' : 'ChoyCoins'} balance!`);
      return;
    }

    setIsSpinning(true);
    setGameMessage(null);
    setLastWin(0);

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
            note: `CHOY ACE Spin Wager (${effectiveBet})`,
          }),
        });
        if (!deductRes.ok) {
          const dErr = await deductRes.json().catch(() => ({}));
          throw new Error(dErr.error || 'Failed to process spin wager.');
        }
      }

      setTimeout(async () => {
        // Generate new 4x5 Super Ace Grid
        const newGrid = Array(4).fill(null).map(() => Array(5).fill(null).map(() => getRandomCard(true)));
        setGrid(newGrid);

        // Calculate wins & scatters
        let scatterCount = 0;
        let totalWin = 0;
        let chainMult = freeSpinsLeft > 0 ? 2 : 1;

        newGrid.forEach((row) => {
          row.forEach((card) => {
            if (card.isScatter) scatterCount++;
            if (!card.isScatter) {
              totalWin += (effectiveBet || betAmount) * (card.baseMultiplier / 20) * chainMult;
            }
          });
        });

        // Scatter Free Spins Trigger
        if (scatterCount >= 3) {
          const awarded = 10;
          setFreeSpinsLeft((prev) => prev + awarded);
          setGameMessage(`🎉 3+ CHOYSCOIN SCATTERS! Awarded ${awarded} FREE SPINS with 2x-10x Multipliers!`);
        } else if (totalWin > 0) {
          setGameMessage(`✨ CHOYA ACE COMBO! Won ${Math.round(totalWin)} ${currency === 'wallet' ? 'PHP' : 'CHOY'}!`);
        } else {
          setGameMessage('No winning lines. Spin again!');
        }

        const finalWin = Math.round(totalWin);
        setLastWin(finalWin);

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
      }, 1000);
    } catch (err) {
      setGameMessage(err instanceof Error ? err.message : 'Spin error.');
      setIsSpinning(false);
    }
  };

  return (
    <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 border-2 border-amber-500/50 rounded-3xl p-6 shadow-2xl text-slate-100 max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-amber-500/30 pb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-600 text-slate-950 flex items-center justify-center font-black text-2xl shadow-lg shadow-amber-500/30">
            🃁
          </div>
          <div>
            <h2 className="text-xl font-black bg-gradient-to-r from-amber-300 via-yellow-400 to-orange-400 bg-clip-text text-transparent">
              CHOY ACE (Super Ace Edition)
            </h2>
            <p className="text-xs text-amber-200/80">
              Golden Cards Transformation • Scatter Free Spins • Chain Elimination Multipliers
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {freeSpinsLeft > 0 && (
            <div className="bg-rose-600 text-white font-black px-3.5 py-1.5 rounded-xl text-xs animate-pulse shadow">
              🔥 Free Spins: {freeSpinsLeft}
            </div>
          )}
          <div className="bg-slate-900/80 border border-amber-500/30 px-3.5 py-2 rounded-2xl">
            <span className="text-xs text-slate-400">Balance:</span>
            <span className="font-mono font-black text-amber-400 ml-1">
              {availableBalance.toLocaleString()} {currency === 'wallet' ? 'PHP' : 'CHOY'}
            </span>
          </div>
        </div>
      </div>

      {/* 5x4 Grid Layout */}
      <div className="bg-slate-950 border-4 border-amber-500/80 rounded-3xl p-4 sm:p-6 shadow-[inset_0_0_30px_rgba(245,158,11,0.2)]">
        <div className="grid grid-cols-5 gap-2 sm:gap-3">
          {grid.map((row, rIdx) =>
            row.map((card, cIdx) => (
              <motion.div
                key={`${rIdx}-${cIdx}`}
                animate={isSpinning ? { rotateX: [0, 180, 360], scale: [1, 0.9, 1] } : { rotateX: 0, scale: 1 }}
                transition={{ duration: 0.35, delay: cIdx * 0.05 }}
                className={`h-20 sm:h-28 rounded-2xl border-2 flex flex-col items-center justify-center shadow-lg relative ${card.color} ${
                  card.isGolden ? 'ring-2 ring-amber-400 shadow-[0_0_15px_rgba(250,204,21,0.5)]' : ''
                }`}
              >
                {card.isGolden && (
                  <span className="absolute top-1 right-1 text-[9px] bg-amber-400 text-slate-950 px-1 rounded font-black">
                    GOLD
                  </span>
                )}
                <span className="text-2xl sm:text-3xl font-black">{card.label}</span>
                {card.suit && <span className="text-sm font-bold opacity-90">{card.suit}</span>}
                <span className="text-[9px] uppercase tracking-wider font-bold opacity-75 mt-1">
                  {card.isWild ? 'WILD' : card.isScatter ? 'SCATTER' : 'CARD'}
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

      {/* Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-900/60 border border-amber-500/20 p-4 rounded-2xl">
        <div>
          <label className="block text-[11px] font-bold text-amber-300 mb-1.5">Currency Wallet</label>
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
              PHP Cash Wallet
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
              ChoyCoins Stablecoin
            </button>
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-amber-300 mb-1.5">Bet Amount</label>
          <div className="grid grid-cols-4 gap-1.5">
            {[10, 20, 50, 100].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setBetAmount(amt)}
                className={`py-2 rounded-xl text-xs font-bold border transition ${
                  betAmount === amt
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-800 border-slate-700 text-slate-300'
                }`}
              >
                {amt}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Spin Button */}
      <button
        type="button"
        disabled={isSpinning || (freeSpinsLeft === 0 && availableBalance < betAmount)}
        onClick={handleSpin}
        className="w-full py-4 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-400 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-base shadow-xl shadow-amber-500/30 transition transform active:scale-98 disabled:opacity-50 flex items-center justify-center gap-2"
      >
        {isSpinning ? (
          <>
            <RotateCcw className="w-5 h-5 animate-spin" />
            <span>ELIMINATING CARDS...</span>
          </>
        ) : (
          <>
            <Sparkles className="w-5 h-5" />
            <span>{freeSpinsLeft > 0 ? `FREE SPIN (${freeSpinsLeft} LEFT)` : `SPIN CHOY ACE (${betAmount} ${currency === 'wallet' ? 'PHP' : 'CHOY'})`}</span>
          </>
        )}
      </button>
    </div>
  );
};
