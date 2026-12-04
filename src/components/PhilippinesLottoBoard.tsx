import React, { useState } from 'react';
import {
  RefreshCw,
  Calendar,
  Trophy,
  Clock,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react';
import { SwertresBallRow, type SwertresDrawWindowInfo } from './SwertresBallRow';

export interface SwertresDayHistory {
  date: string;
  isoDate: string;
  draw2pm: string | null;
  draw5pm: string | null;
  draw9pm: string | null;
}

export interface Ez2DayHistory {
  date: string;
  isoDate: string;
  draw2pm: string | null;
  draw5pm: string | null;
  draw9pm: string | null;
}

export interface MajorLottoDrawResult {
  game: string;
  shortCode: string;
  drawDate: string;
  combination: string;
  numbers: string[];
  jackpot: string;
  winners: string;
  pending: boolean;
}

export interface PcsoDailyBundle {
  date: string;
  isoDate: string;
  swertres: {
    draw2pm: string | null;
    draw5pm: string | null;
    draw9pm: string | null;
  };
  ez2: {
    draw2pm: string | null;
    draw5pm: string | null;
    draw9pm: string | null;
  };
  majorLotto: MajorLottoDrawResult[];
}

export interface PcsoLiveSnapshot {
  fetchedAt: string;
  source: string;
  swertresLatest: {
    drawTime: string;
    digits: [number, number, number];
    combination: string;
    drawDate: string;
    publishedAt: string;
    publishedIso: string;
    isLive: boolean;
  };
  ez2Latest: {
    drawTime: string;
    numbers: [string, string];
    combination: string;
    drawDate: string;
    publishedAt: string;
  };
  majorLottoLatest: MajorLottoDrawResult[];
  swertresLast5Days: SwertresDayHistory[];
  ez2Last5Days: Ez2DayHistory[];
  last5DaysCombined: PcsoDailyBundle[];
}

interface PhilippinesLottoBoardProps {
  pcso: PcsoLiveSnapshot | null;
  loading?: boolean;
  refreshing?: boolean;
  error?: string | null;
  drawWindow?: SwertresDrawWindowInfo;
  variant?: 'newsfeed' | 'full';
  onRefresh?: () => void;
  onPlaySwertres?: () => void;
}

const MAJOR_BALL_PALETTE: Record<string, string> = {
  '6/58': 'from-amber-400 via-orange-500 to-amber-700 ring-amber-300/60',
  '6/55': 'from-sky-400 via-blue-600 to-indigo-800 ring-sky-300/60',
  '6/49': 'from-emerald-400 via-emerald-600 to-teal-800 ring-emerald-300/60',
  '6/45': 'from-rose-400 via-red-600 to-rose-900 ring-rose-300/60',
  '6/42': 'from-violet-400 via-purple-600 to-indigo-900 ring-violet-300/60',
  '6D': 'from-cyan-400 via-teal-600 to-slate-800 ring-cyan-300/60',
  '4D': 'from-fuchsia-400 via-pink-600 to-purple-900 ring-pink-300/60',
};

const Ez2Ball: React.FC<{ value: string; size?: 'sm' | 'md' | 'lg' }> = ({
  value,
  size = 'md',
}) => {
  const sizeCls =
    size === 'lg'
      ? 'w-12 h-12 sm:w-14 sm:h-14 text-base sm:text-lg'
      : size === 'sm'
      ? 'w-8 h-8 text-xs'
      : 'w-10 h-10 text-sm';

  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-full shrink-0 select-none font-black tabular-nums text-white bg-gradient-to-br from-sky-400 via-blue-600 to-indigo-900 ring-1 ring-sky-300/70 shadow-[0_5px_12px_rgba(0,0,0,0.4),inset_0_-3px_6px_rgba(0,0,0,0.35)] ${sizeCls}`}
      aria-label={`2D Lotto ball ${value}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1 left-2 w-3.5 h-2 rounded-full bg-white/45 blur-[1px] -rotate-20"
      />
      <span className="relative z-10 inline-flex items-center justify-center rounded-full bg-white text-slate-950 w-[64%] h-[64%] leading-none shadow-inner">
        {value}
      </span>
    </span>
  );
};

const MajorLottoBall: React.FC<{ value: string; shortCode: string; compact?: boolean }> = ({
  value,
  shortCode,
  compact = false,
}) => {
  const grad = MAJOR_BALL_PALETTE[shortCode] || 'from-blue-400 via-blue-600 to-indigo-900 ring-blue-300/60';
  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-full shrink-0 select-none font-black tabular-nums bg-gradient-to-br ${grad} ring-1 shadow-[0_4px_10px_rgba(0,0,0,0.32),inset_0_-2px_5px_rgba(0,0,0,0.35)] ${
        compact ? 'w-7 h-7 text-[11px]' : 'w-8 h-8 sm:w-9 sm:h-9 text-xs'
      }`}
    >
      <span className="inline-flex items-center justify-center rounded-full bg-white text-slate-950 w-[70%] h-[70%] leading-none shadow-inner">
        {value}
      </span>
    </span>
  );
};

export const PhilippinesLottoBoard: React.FC<PhilippinesLottoBoardProps> = ({
  pcso,
  loading = false,
  refreshing = false,
  error = null,
  drawWindow,
  variant = 'full',
  onRefresh,
  onPlaySwertres,
}) => {
  const [historyFilter, setHistoryFilter] = useState<'all' | '3d' | '2d' | 'major'>('all');
  const [showExpandedDetails, setShowExpandedDetails] = useState<boolean>(variant === 'full');

  const today3d = pcso?.swertresLast5Days?.[0];
  const today2d = pcso?.ez2Last5Days?.[0];

  if (loading && !pcso) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-5 text-white shadow-lg space-y-4">
        <div className="flex items-center justify-between">
          <div className="h-4 w-56 rounded bg-slate-800 animate-pulse" />
          <div className="h-7 w-24 rounded-lg bg-slate-800 animate-pulse" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="h-24 rounded-xl bg-slate-800/70 animate-pulse" />
          <div className="h-24 rounded-xl bg-slate-800/70 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!pcso) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 text-white shadow-lg flex flex-col sm:flex-row items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black tracking-wide text-white">
            Philippines PCSO Live Lotto Results
          </h3>
          <p className="text-xs text-slate-300 mt-0.5">
            {error || 'Live PCSO results are temporarily unavailable. Tap Refresh to try again.'}
          </p>
        </div>
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs inline-flex items-center gap-1.5 transition disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Syncing...' : 'Retry Live Feed'}</span>
          </button>
        )}
      </div>
    );
  }

  const majorLatestToShow = pcso.majorLottoLatest || [];
  const last5Days = pcso.last5DaysCombined || [];

  return (
    <div className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-950 via-[#0B1730] to-slate-950 text-white shadow-lg overflow-hidden">
      {/* Top Header Bar */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2563EB] to-emerald-500 flex items-center justify-center shadow-sm shrink-0">
            <Trophy className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-black tracking-tight text-white truncate">
                Philippines PCSO Live Lotto Results
              </h3>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 text-[10px] font-bold uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live PCSO
              </span>
            </div>
            <p className="text-[11px] text-slate-300 mt-0.5 truncate">
              3D Swertres · 2D Lotto (EZ2) · Major Jackpots · Last 5 Days · Synced {pcso.swertresLatest.publishedAt} PHT
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {drawWindow?.withinOneHour && (
            <div className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-200 text-[11px] font-bold font-mono tabular-nums inline-flex items-center gap-1">
              <Clock className="w-3 h-3 text-amber-300" />
              <span>
                {drawWindow.nextDrawLabel}: {drawWindow.formattedCountdown}
              </span>
            </div>
          )}
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              title="Refresh live PCSO results"
              className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold text-xs inline-flex items-center gap-1.5 transition disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{refreshing ? 'Syncing' : 'Refresh'}</span>
            </button>
          )}
          {onPlaySwertres && (
            <button
              type="button"
              onClick={onPlaySwertres}
              className="px-3.5 py-1.5 rounded-xl bg-[#EA580C] hover:bg-[#DC4F08] text-white font-black text-xs shadow transition"
            >
              Play Swertres
            </button>
          )}
        </div>
      </div>

      {/* Live 3D Swertres + Live 2D Lotto (EZ2) Hero Grid */}
      <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {/* 3D SWERTRES LIVE CARD */}
        <div className="rounded-xl bg-white/[0.04] border border-emerald-400/25 p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-black uppercase tracking-wider text-emerald-300">
                3D Lotto (Swertres)
              </div>
              <div className="text-xs text-slate-300 font-semibold mt-0.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>
                  {pcso.swertresLatest.drawDate} · {pcso.swertresLatest.drawTime} Draw
                </span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 font-mono text-[11px] font-black">
              {pcso.swertresLatest.combination}
            </span>
          </div>

          <div className="flex items-center justify-center py-1">
            <SwertresBallRow
              digits={pcso.swertresLatest.digits}
              size={variant === 'newsfeed' ? 'md' : 'lg'}
              gapClassName="gap-3"
            />
          </div>

          {today3d && (
            <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-white/10 text-center">
              <div className="rounded-lg bg-slate-900/80 px-2 py-1.5 border border-white/5">
                <div className="text-[9px] uppercase font-bold text-slate-400">2:00 PM</div>
                <div className="text-xs font-mono font-black text-emerald-300 mt-0.5">
                  {today3d.draw2pm || '—'}
                </div>
              </div>
              <div className="rounded-lg bg-slate-900/80 px-2 py-1.5 border border-white/5">
                <div className="text-[9px] uppercase font-bold text-slate-400">5:00 PM</div>
                <div className="text-xs font-mono font-black text-emerald-300 mt-0.5">
                  {today3d.draw5pm || '—'}
                </div>
              </div>
              <div className="rounded-lg bg-slate-900/80 px-2 py-1.5 border border-white/5">
                <div className="text-[9px] uppercase font-bold text-slate-400">9:00 PM</div>
                <div className="text-xs font-mono font-black text-emerald-300 mt-0.5">
                  {today3d.draw9pm || 'Stand by'}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 2D LOTTO (EZ2) LIVE CARD */}
        <div className="rounded-xl bg-white/[0.04] border border-sky-400/25 p-4 flex flex-col justify-between gap-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[11px] font-black uppercase tracking-wider text-sky-300">
                2D Lotto (EZ2 · 2-Digit)
              </div>
              <div className="text-xs text-slate-300 font-semibold mt-0.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span>
                  {pcso.ez2Latest.drawDate} · {pcso.ez2Latest.drawTime} Draw
                </span>
              </div>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-sky-500/20 border border-sky-400/35 text-sky-200 font-mono text-[11px] font-black">
              {pcso.ez2Latest.combination}
            </span>
          </div>

          <div className="flex items-center justify-center gap-3.5 py-1">
            <Ez2Ball value={pcso.ez2Latest.numbers[0]} size={variant === 'newsfeed' ? 'md' : 'lg'} />
            <span className="text-slate-500 font-black text-lg">-</span>
            <Ez2Ball value={pcso.ez2Latest.numbers[1]} size={variant === 'newsfeed' ? 'md' : 'lg'} />
          </div>

          {today2d && (
            <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-white/10 text-center">
              <div className="rounded-lg bg-slate-900/80 px-2 py-1.5 border border-white/5">
                <div className="text-[9px] uppercase font-bold text-slate-400">2:00 PM</div>
                <div className="text-xs font-mono font-black text-sky-300 mt-0.5">
                  {today2d.draw2pm || '—'}
                </div>
              </div>
              <div className="rounded-lg bg-slate-900/80 px-2 py-1.5 border border-white/5">
                <div className="text-[9px] uppercase font-bold text-slate-400">5:00 PM</div>
                <div className="text-xs font-mono font-black text-sky-300 mt-0.5">
                  {today2d.draw5pm || '—'}
                </div>
              </div>
              <div className="rounded-lg bg-slate-900/80 px-2 py-1.5 border border-white/5">
                <div className="text-[9px] uppercase font-bold text-slate-400">9:00 PM</div>
                <div className="text-xs font-mono font-black text-sky-300 mt-0.5">
                  {today2d.draw9pm || 'Stand by'}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Newsfeed Compact Toggle for Major Lotto & Last 5 Days */}
      {variant === 'newsfeed' && (
        <div className="px-4 sm:px-5 pb-3.5">
          <button
            type="button"
            onClick={() => setShowExpandedDetails((prev) => !prev)}
            className="w-full py-2 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-xs font-bold text-sky-200 flex items-center justify-center gap-2 transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>
              {showExpandedDetails
                ? 'Hide Philippines Major Lotto & Last 5 Days History'
                : 'View Philippines Major Lotto (6/58–6/42) & Last 5 Days Results'}
            </span>
            {showExpandedDetails ? (
              <ChevronUp className="w-4 h-4" />
            ) : (
              <ChevronDown className="w-4 h-4" />
            )}
          </button>
        </div>
      )}

      {showExpandedDetails && (
        <div className="px-4 sm:px-5 pb-5 space-y-5">
          {/* PHILIPPINES MAJOR LOTTO RESULTS */}
          {majorLatestToShow.length > 0 && (
            <div className="space-y-2.5 pt-1 border-t border-white/10">
              <div className="flex items-center justify-between gap-2 pt-3">
                <h4 className="text-xs sm:text-sm font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  Philippines Major Lotto Official Results
                </h4>
                <span className="text-[10px] text-slate-400 font-semibold">
                  Latest PCSO Draws
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {majorLatestToShow.map((game) => (
                  <div
                    key={`${game.shortCode}-${game.drawDate}`}
                    className="rounded-xl bg-white/[0.04] border border-white/10 p-3 flex flex-col justify-between gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-black text-white truncate">{game.game}</div>
                        <div className="text-[10px] text-slate-300 font-semibold flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3 text-amber-300 shrink-0" />
                          <span>{game.drawDate}</span>
                        </div>
                      </div>
                      <span className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-black text-slate-200 shrink-0">
                        {game.shortCode}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {game.numbers.length > 0 ? (
                        game.numbers.map((num, idx) => (
                          <MajorLottoBall
                            key={`${game.shortCode}-${idx}`}
                            value={num}
                            shortCode={game.shortCode}
                            compact
                          />
                        ))
                      ) : (
                        <span className="text-xs font-mono text-amber-300 font-bold">
                          {game.combination}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/10 text-[10px]">
                      <span className="font-bold text-amber-300 truncate" title={game.jackpot}>
                        Jackpot: {game.jackpot}
                      </span>
                      <span className="text-slate-300 font-semibold shrink-0">
                        Winners: <strong className="text-white">{game.winners}</strong>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* LAST 5 DAYS COMPLETE RESULTS (WITH EXACT DATES ATTACHED) */}
          <div className="space-y-3 pt-3 border-t border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs sm:text-sm font-black uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-sky-400" />
                Last 5 Days Philippines Lotto Results (With Dates)
              </h4>

              <div className="inline-flex rounded-lg bg-slate-900/90 border border-white/10 p-0.5">
                {(
                  [
                    { id: 'all', label: 'All (5 Days)' },
                    { id: '3d', label: '3D Swertres' },
                    { id: '2d', label: '2D (EZ2)' },
                    { id: 'major', label: 'Major Lotto' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setHistoryFilter(tab.id)}
                    className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition ${
                      historyFilter === tab.id
                        ? 'bg-[#2563EB] text-white shadow-xs'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Table view for 3D or 2D specifically */}
            {(historyFilter === '3d' || historyFilter === '2d') && (
              <div className="overflow-x-auto rounded-xl border border-white/10 bg-slate-950/60">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-slate-400 font-bold text-[11px]">
                      <th className="py-2.5 px-3">Draw Date</th>
                      <th className="py-2.5 px-3">2:00 PM</th>
                      <th className="py-2.5 px-3">5:00 PM</th>
                      <th className="py-2.5 px-3">9:00 PM</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {last5Days.map((day) => {
                      const d = historyFilter === '3d' ? day.swertres : day.ez2;
                      const accent =
                        historyFilter === '3d' ? 'text-emerald-300' : 'text-sky-300';
                      return (
                        <tr key={day.isoDate} className="hover:bg-white/[0.03]">
                          <td className="py-2.5 px-3 font-bold text-white whitespace-nowrap">
                            {day.date}
                          </td>
                          <td className={`py-2.5 px-3 font-mono font-black ${accent}`}>
                            {d.draw2pm || '—'}
                          </td>
                          <td className={`py-2.5 px-3 font-mono font-black ${accent}`}>
                            {d.draw5pm || '—'}
                          </td>
                          <td className={`py-2.5 px-3 font-mono font-black ${accent}`}>
                            {d.draw9pm || 'Stand by'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Day-by-Day Cards for All (5 Days) or Major Lotto */}
            {(historyFilter === 'all' || historyFilter === 'major') && (
              <div className="space-y-2.5">
                {last5Days.map((day) => (
                  <div
                    key={day.isoDate}
                    className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#2563EB]/25 border border-sky-400/35 text-sky-200 text-[11px] font-black">
                          <Calendar className="w-3 h-3" />
                          {day.date}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-400 font-semibold">
                        PCSO Official Draw Date
                      </span>
                    </div>

                    {historyFilter === 'all' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                        <div className="rounded-lg bg-slate-950/70 border border-emerald-500/20 p-2.5">
                          <div className="text-[10px] font-black uppercase tracking-wider text-emerald-300 mb-1.5">
                            3D Swertres · {day.date}
                          </div>
                          <div className="grid grid-cols-3 gap-1.5 text-center">
                            <div>
                              <div className="text-[9px] text-slate-400 font-semibold">2PM</div>
                              <div className="font-mono font-black text-emerald-300">
                                {day.swertres.draw2pm || '—'}
                              </div>
                            </div>
                            <div>
                              <div className="text-[9px] text-slate-400 font-semibold">5PM</div>
                              <div className="font-mono font-black text-emerald-300">
                                {day.swertres.draw5pm || '—'}
                              </div>
                            </div>
                            <div>
                              <div className="text-[9px] text-slate-400 font-semibold">9PM</div>
                              <div className="font-mono font-black text-emerald-300">
                                {day.swertres.draw9pm || 'Stand by'}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="rounded-lg bg-slate-950/70 border border-sky-500/20 p-2.5">
                          <div className="text-[10px] font-black uppercase tracking-wider text-sky-300 mb-1.5">
                            2D Lotto (EZ2) · {day.date}
                          </div>
                          <div className="grid grid-cols-3 gap-1.5 text-center">
                            <div>
                              <div className="text-[9px] text-slate-400 font-semibold">2PM</div>
                              <div className="font-mono font-black text-sky-300">
                                {day.ez2.draw2pm || '—'}
                              </div>
                            </div>
                            <div>
                              <div className="text-[9px] text-slate-400 font-semibold">5PM</div>
                              <div className="font-mono font-black text-sky-300">
                                {day.ez2.draw5pm || '—'}
                              </div>
                            </div>
                            <div>
                              <div className="text-[9px] text-slate-400 font-semibold">9PM</div>
                              <div className="font-mono font-black text-sky-300">
                                {day.ez2.draw9pm || 'Stand by'}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Major Lotto results drawn on this exact date */}
                    {day.majorLotto.length > 0 ? (
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                          Philippines Lotto Draws · {day.date}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                          {day.majorLotto.map((lotto) => (
                            <div
                              key={`${day.isoDate}-${lotto.shortCode}`}
                              className="rounded-lg bg-slate-950/75 border border-white/10 px-2.5 py-2 flex flex-col gap-1"
                            >
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="text-[11px] font-bold text-white truncate">
                                  {lotto.game}
                                </span>
                                <span className="text-[9px] font-bold text-amber-300 shrink-0">
                                  {lotto.jackpot}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono text-xs font-black text-amber-200 tracking-wide">
                                  {lotto.combination}
                                </span>
                                <span className="text-[9px] text-slate-400 shrink-0">
                                  {lotto.pending ? '9PM Draw' : `Winners: ${lotto.winners}`}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-400 italic">
                        Major 9:00 PM draw results for {day.date} are standing by.
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
