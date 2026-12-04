import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface TipJarModalProps {
  isOpen: boolean;
  onClose: () => void;
  recipientUserId: string;
  recipientName: string;
  targetType: 'post' | 'message' | 'profile';
  targetId?: string;
  onTipSent: () => void;
}

export const TipJarModal: React.FC<TipJarModalProps> = ({
  isOpen,
  onClose,
  recipientUserId,
  recipientName,
  targetType,
  targetId,
  onTipSent,
}) => {
  const [currency, setCurrency] = useState<'wallet' | 'choy_wallet'>('wallet');
  const [amount, setAmount] = useState<number>(50);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [showCoinsAnimation, setShowCoinsAnimation] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSendTip = async () => {
    const finalAmount = customAmount ? parseFloat(customAmount) : amount;
    if (!finalAmount || finalAmount <= 0) {
      setError('Please enter a valid tip amount greater than 0.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('choy_session_token');
      const res = await fetch('/api/choy/tips', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          recipientUserId,
          amount: finalAmount,
          currency,
          targetType,
          targetId,
          note: note.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Failed to send tip');
      }

      setShowCoinsAnimation(true);
      setSuccessMessage(`Successfully tipped ${recipientName} ${finalAmount} ${currency === 'wallet' ? 'PHP' : 'ChoyCoins'}!`);
      setTimeout(() => {
        setShowCoinsAnimation(false);
        onTipSent();
        onClose();
      }, 2200);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send tip.');
    } finally {
      if (!showCoinsAnimation) {
        setLoading(false);
      }
    }
  };

  const presetAmounts = [20, 50, 100, 200, 500];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        className="relative w-full max-w-md bg-slate-900 border border-emerald-500/30 rounded-2xl p-6 shadow-2xl text-slate-100 overflow-hidden"
      >
        {/* Floating coins animation overlay */}
        <AnimatePresence>
          {showCoinsAnimation && (
            <div className="absolute inset-0 z-20 pointer-events-none flex items-center justify-center bg-slate-950/80 backdrop-blur-md">
              <div className="relative flex flex-col items-center">
                {[...Array(12)].map((_, i) => (
                  <motion.div
                    key={i}
                    initial={{ y: 0, x: 0, scale: 0.5, opacity: 1 }}
                    animate={{
                      y: -120 - Math.random() * 80,
                      x: (Math.random() - 0.5) * 160,
                      scale: 1.2 + Math.random() * 0.6,
                      opacity: 0,
                      rotate: Math.random() * 360,
                    }}
                    transition={{ duration: 1.2, ease: 'easeOut', delay: i * 0.05 }}
                    className="absolute text-3xl select-none"
                  >
                    🪙
                  </motion.div>
                ))}
                <motion.div
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-emerald-400 font-bold text-xl drop-shadow-[0_0_15px_rgba(16,185,129,0.5)]"
                >
                  Tip Sent! 🎉
                </motion.div>
                <div className="text-slate-300 text-sm mt-1">Thank you for supporting creators!</div>
              </div>
            </div>
          )}
        </AnimatePresence>

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <span className="text-2xl">🪙</span>
            <h3 className="text-lg font-bold bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
              Send Tip Jar
            </h3>
          </div>
          <button
            onClick={onClose}
            disabled={loading}
            className="text-slate-400 hover:text-slate-200 text-sm font-medium px-2 py-1 rounded-lg hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        <div className="text-sm text-slate-300 mb-4">
          Support <span className="text-emerald-400 font-semibold">{recipientName}</span> with a micro-tip for this {targetType}!
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-sm">
            {error}
          </div>
        )}

        {successMessage && (
          <div className="mb-4 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-300 text-sm">
            {successMessage}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Select Currency</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setCurrency('wallet')}
                className={`py-2 px-3 rounded-xl text-sm font-semibold border transition-all ${
                  currency === 'wallet'
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.2)]'
                    : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                PHP Cash Wallet
              </button>
              <button
                type="button"
                onClick={() => setCurrency('choy_wallet')}
                className={`py-2 px-3 rounded-xl text-sm font-semibold border transition-all ${
                  currency === 'choy_wallet'
                    ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.2)]'
                    : 'bg-slate-800/60 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                ChoyCoins Stablecoin
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Select Tip Amount</label>
            <div className="grid grid-cols-5 gap-2 mb-2">
              {presetAmounts.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => {
                    setAmount(amt);
                    setCustomAmount('');
                  }}
                  className={`py-2 rounded-xl text-sm font-bold border transition-all ${
                    amount === amt && !customAmount
                      ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                      : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-750'
                  }`}
                >
                  {amt}
                </button>
              ))}
            </div>
            <input
              type="number"
              placeholder="Or enter custom amount..."
              value={customAmount}
              onChange={(e) => setCustomAmount(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              min="1"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1">Encouragement Note (Optional)</label>
            <input
              type="text"
              maxLength={120}
              placeholder="e.g. Great post! Keep it up 🚀"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex space-x-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="flex-1 bg-slate-800 hover:bg-slate-750 text-slate-300 font-semibold py-2.5 rounded-xl text-sm transition-all"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSendTip}
              disabled={loading}
              className="flex-1 bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 font-bold py-2.5 rounded-xl text-sm shadow-lg shadow-emerald-500/20 transition-all flex items-center justify-center space-x-2"
            >
              {loading ? (
                <>
                  <span className="animate-spin">⏳</span>
                  <span>Sending Tip...</span>
                </>
              ) : (
                <>
                  <span>✨ Send Tip Now</span>
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
