import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface ScheduledDropItem {
  id: string;
  creatorId: string;
  creatorName: string;
  roomId: string;
  currency: 'wallet' | 'choy_wallet';
  totalAmount: number;
  count: number;
  note: string;
  scheduledAtMs: number;
  status: 'pending' | 'executed' | 'cancelled';
  createdAt: string;
}

interface ScheduledDropsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  rooms: string[];
}

export const ScheduledDropsPanel: React.FC<ScheduledDropsPanelProps> = ({ isOpen, onClose, rooms }) => {
  const [drops, setDrops] = useState<ScheduledDropItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Form state
  const [roomId, setRoomId] = useState<string>(rooms[0] || 'VIP Group');
  const [currency, setCurrency] = useState<'wallet' | 'choy_wallet'>('wallet');
  const [totalAmount, setTotalAmount] = useState<string>('100');
  const [count, setCount] = useState<string>('5');
  const [note, setNote] = useState<string>('Automated Angpao Drop 🧧');
  const [delayMinutes, setDelayMinutes] = useState<string>('60');

  const fetchDrops = async () => {
    try {
      const token = localStorage.getItem('choy_session_token');
      const res = await fetch('/api/choy/scheduled-drops', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setDrops(Array.isArray(data.drops) ? data.drops : []);
      }
    } catch (err: unknown) {
      console.warn('Failed to fetch scheduled drops:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchDrops();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCreateDrop = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const amt = parseFloat(totalAmount);
    const cnt = parseInt(count, 10);
    const mins = parseInt(delayMinutes, 10);

    if (!amt || amt <= 0 || !cnt || cnt <= 0 || isNaN(mins) || mins < 1) {
      setError('Please provide valid amount, count, and scheduled time.');
      return;
    }

    const scheduledAtMs = Date.now() + mins * 60 * 1000;

    try {
      const token = localStorage.getItem('choy_session_token');
      const res = await fetch('/api/choy/scheduled-drops', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          roomId,
          currency,
          totalAmount: amt,
          count: cnt,
          note: note.trim() || 'Automated Angpao Drop',
          scheduledAtMs,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Failed to create scheduled drop');
      }

      setDrops(Array.isArray(data.drops) ? data.drops : []);
      setNote('Automated Angpao Drop 🧧');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to schedule drop.');
    }
  };

  const handleCancelDrop = async (id: string) => {
    try {
      const token = localStorage.getItem('choy_session_token');
      const res = await fetch(`/api/choy/scheduled-drops/${id}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setDrops(Array.isArray(data.drops) ? data.drops : []);
      }
    } catch (err: unknown) {
      console.warn('Failed to cancel drop:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-2xl bg-slate-900 border border-amber-500/30 rounded-2xl p-6 shadow-2xl text-slate-100 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-2">
            <span className="text-2xl">⏰</span>
            <h3 className="text-lg font-bold bg-gradient-to-r from-amber-400 to-rose-400 bg-clip-text text-transparent">
              Scheduled & Recurring Angpao Drops
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-200 text-sm font-medium px-2 py-1 rounded-lg hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleCreateDrop} className="space-y-4 mb-6 bg-slate-950/60 p-4 rounded-xl border border-slate-800">
          <h4 className="text-sm font-semibold text-slate-300">Schedule New Automated Drop</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Target Chat Room</label>
              <select
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
              >
                {rooms.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as 'wallet' | 'choy_wallet')}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
              >
                <option value="wallet">PHP Cash Wallet</option>
                <option value="choy_wallet">ChoyCoins Stablecoin</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Total Amount</label>
              <input
                type="number"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                min="1"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Number of Claims (Angpao splits)</label>
              <input
                type="number"
                value={count}
                onChange={(e) => setCount(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                min="1"
                max="100"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Execute In (Minutes from now)</label>
              <input
                type="number"
                value={delayMinutes}
                onChange={(e) => setDelayMinutes(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                min="1"
                max="10080"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Angpao Note / Greeting</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                maxLength={100}
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 font-bold px-6 py-2.5 rounded-xl text-sm shadow-lg shadow-amber-500/20 transition-all"
            >
              ⏰ Schedule Drop
            </button>
          </div>
        </form>

        <h4 className="text-sm font-semibold text-slate-300 mb-3">Scheduled & Past Drops</h4>
        {loading ? (
          <div className="text-center py-6 text-slate-400 text-sm">Loading scheduled drops...</div>
        ) : drops.length === 0 ? (
          <div className="text-center py-6 text-slate-500 text-sm bg-slate-950/40 rounded-xl border border-slate-800">
            No scheduled drops found. Create one above!
          </div>
        ) : (
          <div className="space-y-3">
            {drops.map((drop) => {
              const isPending = drop.status === 'pending' && drop.scheduledAtMs > Date.now();
              const timeStr = new Date(drop.scheduledAtMs).toLocaleString();
              return (
                <div
                  key={drop.id}
                  className="flex items-center justify-between bg-slate-950/60 border border-slate-800 p-4 rounded-xl"
                >
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-slate-100">{drop.totalAmount} {drop.currency === 'wallet' ? 'PHP' : 'ChoyCoins'}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                        {drop.roomId}
                      </span>
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                          drop.status === 'executed'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : drop.status === 'cancelled'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {drop.status.toUpperCase()}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      "{drop.note}" • {drop.count} splits • Due: {timeStr}
                    </div>
                  </div>

                  {drop.status === 'pending' && (
                    <button
                      onClick={() => handleCancelDrop(drop.id)}
                      className="bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs px-3 py-1.5 rounded-lg font-medium transition-all"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </motion.div>
    </div>
  );
};
