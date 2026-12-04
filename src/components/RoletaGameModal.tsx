import React, { useState, useEffect } from 'react';
import {
  Gamepad2,
  Sparkles,
  Trophy,
  Clock,
  Ticket,
  Send,
  RefreshCcw,
  Award,
  DollarSign,
  PartyPopper,
} from 'lucide-react';

interface RoletaGameProps {
  userName: string;
  isAdmin: boolean;
  onPostToNewsfeed?: (content: string) => void;
}

export const RoletaGameModal: React.FC<RoletaGameProps> = ({
  userName,
  isAdmin,
  onPostToNewsfeed,
}) => {
  const [participants, setParticipants] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('choy_roleta_participants');
      return saved ? JSON.parse(saved) : ['Choy Admin', 'Mika', 'Lito', 'Junjun', 'Maria', 'Ramil', 'Sarah', 'Ben'];
    } catch {
      return ['Choy Admin', 'Mika', 'Lito', 'Junjun', 'Maria'];
    }
  });

  const [newParticipant, setNewParticipant] = useState('');
  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [slotPrice, setSlotPrice] = useState(50);
  const [userSlots, setUserSlots] = useState<string[]>([]);
  const [countdownMinutes, setCountdownMinutes] = useState(15);

  const priceList = [
    { rank: '1st Place (Grand Prize)', prize: '₱5,000 Cash + 500 CHOY Coins', bonus: 'Monthly Bonus Eligible' },
    { rank: '2nd Place', prize: '₱2,000 Cash + 200 CHOY Coins', bonus: 'Weekly Spin Ticket' },
    { rank: '3rd Place', prize: '₱1,000 Cash + 100 CHOY Coins', bonus: 'Free Slot Next Week' },
    { rank: 'Consolation', prize: '50 CHOY Coins', bonus: 'Loyalty Reward' },
  ];

  useEffect(() => {
    localStorage.setItem('choy_roleta_participants', JSON.stringify(participants));
  }, [participants]);

  const handleAddParticipant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newParticipant.trim()) return;
    const clean = newParticipant.trim();
    if (!participants.includes(clean)) {
      setParticipants([...participants, clean]);
    }
    setNewParticipant('');
  };

  const handleBuySlot = () => {
    if (!participants.includes(userName)) {
      setParticipants([...participants, userName]);
    }
    setUserSlots([...userSlots, `Slot #${Date.now().toString().slice(-4)}`]);
    alert(`Successfully bought a spin slot for ₱${slotPrice}! You are now entered in Sunday 10 AM Roleta.`);
  };

  const handleSpinWheel = () => {
    if (participants.length === 0) {
      alert('No participants in the Roleta wheel yet.');
      return;
    }
    setIsSpinning(true);
    setWinner(null);
    setShowCelebration(false);

    let counter = 0;
    const interval = setInterval(() => {
      const randomIdx = Math.floor(Math.random() * participants.length);
      setWinner(participants[randomIdx]);
      counter++;
      if (counter > 25) {
        clearInterval(interval);
        const finalWinner = participants[Math.floor(Math.random() * participants.length)];
        setWinner(finalWinner);
        setIsSpinning(false);
        setShowCelebration(true);
      }
    }, 100);
  };

  const handlePostResult = () => {
    if (!winner) return;
    const text = `🎉 ROLETA LUCKY SPIN WINNER! 🎉\nCongratulations ${winner} for winning the Sunday 10AM Grand Draw! Claim your ₱5,000 cash and 500 CHOY Coins reward now! 🏆`;
    onPostToNewsfeed?.(text);
    alert('Roleta result posted to Newsfeed successfully!');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 border border-purple-500/40 rounded-3xl p-6 shadow-2xl text-white flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-pink-500 to-amber-400 text-slate-950 flex items-center justify-center shadow-lg font-black">
            <Gamepad2 className="w-8 h-8" />
          </div>
          <div>
            <div className="inline-block px-2.5 py-0.5 rounded-full bg-pink-500/30 border border-pink-400/50 text-pink-300 text-[10px] font-black uppercase tracking-wider mb-1">
              Wheel of Fortune • Sunday 10 AM Draw
            </div>
            <h2 className="text-2xl font-black tracking-tight">Choy Roleta Jackpot Spin</h2>
            <p className="text-xs text-purple-200 mt-0.5">Buy a slot, spin the wheel, win cash &amp; CHOY Coins every week!</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleBuySlot}
            className="px-5 py-2.5 rounded-xl bg-pink-500 hover:bg-pink-400 text-white text-xs font-black shadow-lg inline-flex items-center gap-2 transition"
          >
            <Ticket className="w-4 h-4" />
            <span>Buy Slot (₱{slotPrice})</span>
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Wheel & Spinner Section */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl text-center space-y-6 flex flex-col items-center justify-center">
          <div className="w-full flex justify-between items-center text-xs font-bold text-slate-600 dark:text-slate-400 px-2">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-pink-500 animate-pulse" /> Next Spin Countdown: {countdownMinutes}m remaining
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-black">
              {participants.length} Active Participants
            </span>
          </div>

          {/* Wheel Graphic */}
          <div className="relative w-64 h-64 sm:w-80 sm:h-80 rounded-full bg-gradient-to-tr from-purple-600 via-pink-600 to-amber-500 p-2 shadow-2xl flex items-center justify-center mx-auto">
            <div className="absolute top-0 w-4 h-6 bg-amber-300 clip-triangle z-20 -translate-y-2" />
            <div className="w-full h-full rounded-full bg-slate-950 flex flex-col items-center justify-center p-6 text-center shadow-inner border-4 border-white/20">
              <Sparkles className="w-8 h-8 text-amber-400 animate-bounce mb-2" />
              <div className="text-xs uppercase tracking-wider text-purple-300 font-bold">Current Target</div>
              <div className="text-xl sm:text-2xl font-black text-white truncate max-w-[220px]">
                {winner || 'Ready to Spin!'}
              </div>
              {showCelebration && (
                <div className="mt-2 text-xs font-black text-amber-400 animate-pulse inline-flex items-center gap-1">
                  <PartyPopper className="w-4 h-4" /> WINNER! 🎺 Torotot!
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
            {isAdmin && (
              <button
                type="button"
                disabled={isSpinning}
                onClick={handleSpinWheel}
                className="px-8 py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-black text-sm shadow-xl inline-flex items-center gap-2 transition disabled:opacity-50"
              >
                <RefreshCcw className={`w-4 h-4 ${isSpinning ? 'animate-spin' : ''}`} />
                <span>{isSpinning ? 'Spinning Wheel...' : 'Spin Roleta Now'}</span>
              </button>
            )}

            {winner && isAdmin && (
              <button
                type="button"
                onClick={handlePostResult}
                className="px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm shadow-xl inline-flex items-center gap-2 transition"
              >
                <Send className="w-4 h-4" />
                <span>Post Result to Newsfeed</span>
              </button>
            )}
          </div>
        </div>

        {/* Participants & Admin Setup */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-950 dark:text-white flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-500" />
              <span>Participants Pool</span>
            </h3>
            <span className="text-xs font-bold text-slate-500">{participants.length} users</span>
          </div>

          {isAdmin && (
            <form onSubmit={handleAddParticipant} className="flex gap-2">
              <input
                type="text"
                value={newParticipant}
                onChange={(e) => setNewParticipant(e.target.value)}
                placeholder="Add player name..."
                className="flex-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-950 dark:text-white focus:outline-none focus:border-purple-500"
              />
              <button
                type="submit"
                className="px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs"
              >
                Add
              </button>
            </form>
          )}

          <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
            {participants.map((p, idx) => (
              <div key={idx} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
                <span className="font-bold text-slate-900 dark:text-white">{idx + 1}. {p}</span>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setParticipants(participants.filter((_, i) => i !== idx))}
                    className="text-rose-500 hover:underline text-[10px]"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Price List Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <h3 className="text-sm font-black text-slate-950 dark:text-white flex items-center gap-2">
          <Award className="w-5 h-5 text-amber-500" />
          <span>Roleta Prize List &amp; Monthly Winner Bonus</span>
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                <th className="p-3">Rank / Category</th>
                <th className="p-3">Prize Breakdown</th>
                <th className="p-3">Bonus Perk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {priceList.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="p-3 font-bold text-purple-600 dark:text-purple-400">{item.rank}</td>
                  <td className="p-3 font-extrabold text-slate-950 dark:text-white">{item.prize}</td>
                  <td className="p-3 text-slate-600 dark:text-slate-300">{item.bonus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
