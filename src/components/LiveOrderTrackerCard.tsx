import React from 'react';
import { MapPin, MessageSquare, Clock, CheckCircle2, Bike, Package, Store } from 'lucide-react';

export interface LiveTrackerProps {
  orderId: string;
  orderLabel: string;
  mode: 'marketplace' | 'store';
  status: string;
  destinationText?: string;
  riderName?: string;
  riderPhone?: string;
  riderNote?: string;
  etaMinutes?: number;
  statusUpdatedAt?: string;
  onChatRiderSupport?: (orderRef: string) => void;
}

export function LiveOrderTrackerCard({
  orderId,
  orderLabel,
  mode,
  status,
  destinationText,
  riderName,
  riderPhone,
  riderNote,
  etaMinutes,
  onChatRiderSupport,
}: LiveTrackerProps) {
  const isCancelled = status === 'cancelled';

  const stages =
    mode === 'marketplace'
      ? [
          { key: 'pending', label: 'Placed' },
          { key: 'preparing', label: 'Preparing' },
          { key: 'out_for_delivery', label: 'On the Way' },
          { key: 'completed', label: 'Delivered' },
        ]
      : [
          { key: 'pending', label: 'Queued' },
          { key: 'processing', label: 'Dispatching' },
          { key: 'in_transit', label: 'En Route' },
          { key: 'fulfilled', label: 'Fulfilled' },
        ];

  let activeIdx = 0;
  if (mode === 'marketplace') {
    if (status === 'preparing') activeIdx = 1;
    else if (status === 'out_for_delivery') activeIdx = 2;
    else if (status === 'completed') activeIdx = 3;
  } else {
    if (status === 'processing') activeIdx = 2;
    else if (status === 'fulfilled') activeIdx = 3;
  }

  const riderProgressPct = isCancelled ? 0 : activeIdx === 0 ? 12 : activeIdx === 1 ? 38 : activeIdx === 2 ? 72 : 100;
  const computedEta =
    isCancelled
      ? 'Cancelled'
      : activeIdx === 3
      ? 'Completed'
      : typeof etaMinutes === 'number' && etaMinutes > 0
      ? `~${etaMinutes} mins`
      : activeIdx === 2
      ? '~10 mins'
      : activeIdx === 1
      ? '~20 mins'
      : '~28 mins';

  const shortOrderId = orderId.slice(-8).toUpperCase();

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-900/70 p-3.5 space-y-3">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
              isCancelled
                ? 'bg-rose-500/15 text-rose-500'
                : activeIdx === 3
                ? 'bg-emerald-500/15 text-emerald-500'
                : 'bg-amber-500/15 text-amber-500'
            }`}
          >
            {activeIdx >= 2 && !isCancelled ? <Bike className="w-4 h-4" /> : <Package className="w-4 h-4" />}
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-black text-slate-900 dark:text-white truncate">
              Live Order Tracker · #{shortOrderId}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{orderLabel}</div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold inline-flex items-center gap-1 tabular-nums ${
              isCancelled
                ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                : activeIdx === 3
                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
            }`}
          >
            <Clock className="w-3 h-3" />
            <span>ETA: {computedEta}</span>
          </span>
        </div>
      </div>

      {/* 4-Stage Stepper */}
      {!isCancelled && (
        <div className="grid grid-cols-4 gap-1.5">
          {stages.map((st, idx) => {
            const done = idx <= activeIdx;
            const current = idx === activeIdx;
            return (
              <div key={st.key} className="space-y-1">
                <div
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    done
                      ? current && activeIdx < 3
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                      : 'bg-slate-200 dark:bg-slate-700'
                  }`}
                />
                <div
                  className={`text-[10px] font-bold text-center truncate ${
                    done
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {st.label}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Visual Kitchen/Store -> Buyer Route Map */}
      {!isCancelled && (
        <div className="relative rounded-xl bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 p-3 border border-slate-700/70 overflow-hidden">
          <svg
            viewBox="0 0 320 46"
            className="w-full h-11 block"
            aria-label="Delivery route progress map"
          >
            <defs>
              <linearGradient id={`routeGrad-${shortOrderId}`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#10b981" />
                <stop offset="100%" stopColor="#f59e0b" />
              </linearGradient>
            </defs>
            {/* Dashed background track */}
            <path
              d="M 24 28 Q 95 10 160 26 T 296 22"
              fill="none"
              stroke="rgba(148,163,184,0.35)"
              strokeWidth="3"
              strokeDasharray="5 5"
              strokeLinecap="round"
            />
            {/* Active progress path */}
            <path
              d="M 24 28 Q 95 10 160 26 T 296 22"
              fill="none"
              stroke={`url(#routeGrad-${shortOrderId})`}
              strokeWidth="3.5"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={`${riderProgressPct} 100`}
            />
            {/* Store / Origin Node */}
            <circle cx="24" cy="28" r="6" fill="#10b981" />
            <circle cx="24" cy="28" r="3" fill="#ffffff" />
            {/* Destination Node */}
            <circle cx="296" cy="22" r="6" fill={activeIdx === 3 ? '#10b981' : '#38bdf8'} />
            <circle cx="296" cy="22" r="3" fill="#ffffff" />
          </svg>

          <div className="flex items-center justify-between text-[10px] text-slate-300 mt-0.5 px-1 gap-2">
            <span className="inline-flex items-center gap-1 font-semibold truncate">
              <Store className="w-3 h-3 text-emerald-400 shrink-0" />
              <span>Choy Hub</span>
            </span>
            <span className="inline-flex items-center gap-1 font-bold text-amber-300 shrink-0">
              {activeIdx === 3 ? (
                <>
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  <span>Arrived</span>
                </>
              ) : (
                <>
                  <Bike className="w-3 h-3" />
                  <span>{riderName || (activeIdx >= 2 ? 'Kuya Marco (Choy Rider)' : 'Assigning Rider')}</span>
                </>
              )}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold truncate max-w-[110px]">
              <MapPin className="w-3 h-3 text-sky-400 shrink-0" />
              <span className="truncate">{destinationText || 'Drop-off'}</span>
            </span>
          </div>
        </div>
      )}

      {/* Rider Details + 1-Tap Chat */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="text-[11px] text-slate-600 dark:text-slate-300 min-w-0 space-y-0.5">
          {(riderName || riderPhone) && (
            <div className="font-bold text-slate-800 dark:text-slate-100 truncate">
              Rider: {riderName || 'Choy Rider'} {riderPhone ? `· ${riderPhone}` : ''}
            </div>
          )}
          {riderNote && (
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
              Note: {riderNote}
            </div>
          )}
          {!riderName && !riderNote && (
            <div className="text-[10px] text-slate-500 dark:text-slate-400">
              Tap support to message dispatch or rider about this order.
            </div>
          )}
        </div>

        {onChatRiderSupport && (
          <button
            type="button"
            onClick={() => onChatRiderSupport(`Order #${shortOrderId} (${orderLabel})`)}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-extrabold shadow-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Chat Rider / Support</span>
          </button>
        )}
      </div>
    </div>
  );
}
