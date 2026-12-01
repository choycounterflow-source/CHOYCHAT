import React, { useEffect, useState } from 'react';
import { Zap, Ticket, Clock, Copy, Check, ArrowRight } from 'lucide-react';

export interface FlashDealDisplayItem {
  id: string;
  title: string;
  basePrice: number;
  flashDealPercent?: number;
  flashDealEndsAt?: string;
  stock: number;
  sellerOrCategory?: string;
}

export interface BarkadaPromoCode {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  appliesTo: 'all' | 'marketplace' | 'subscription';
  minSpend: number;
  active: boolean;
  expiresAt?: string;
}

export function getFlashDiscountedAmount(
  baseAmount: number,
  flashDealPercent?: number,
  flashDealEndsAt?: string,
  roundInt = false
): { finalAmount: number; isFlashActive: boolean; discountPercent: number; msLeft: number } {
  const pct = Number(flashDealPercent || 0);
  const endMs = flashDealEndsAt ? Date.parse(flashDealEndsAt) : 0;
  const msLeft = Number.isFinite(endMs) ? Math.max(0, endMs - Date.now()) : 0;
  const isFlashActive = Number.isFinite(pct) && pct > 0 && pct <= 85 && msLeft > 0;
  if (!isFlashActive) {
    return { finalAmount: baseAmount, isFlashActive: false, discountPercent: 0, msLeft: 0 };
  }
  const raw = baseAmount * (1 - pct / 100);
  const finalAmount = roundInt ? Math.max(1, Math.round(raw)) : Math.max(1, Math.round(raw * 100) / 100);
  return { finalAmount, isFlashActive: true, discountPercent: Math.round(pct), msLeft };
}

function formatCountdown(ms: number): string {
  if (ms <= 0) return '00:00:00';
  const totalSec = Math.floor(ms / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export function FlashDealsAndVouchersBar({
  unitMode,
  flashItems,
  vouchers,
  activeVoucherCode,
  onSelectFlashItem,
  onApplyVoucher,
}: {
  unitMode: 'php' | 'choy';
  flashItems: FlashDealDisplayItem[];
  vouchers?: BarkadaPromoCode[];
  activeVoucherCode?: string;
  onSelectFlashItem: (itemId: string) => void;
  onApplyVoucher?: (code: string) => void;
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const activeFlashItems = flashItems.filter((it) => {
    const pct = Number(it.flashDealPercent || 0);
    const endMs = it.flashDealEndsAt ? Date.parse(it.flashDealEndsAt) : 0;
    return pct > 0 && Number.isFinite(endMs) && endMs > nowMs && it.stock > 0;
  });

  const activeVouchers = (vouchers || []).filter((v) => {
    if (!v.active) return false;
    if (v.expiresAt) {
      const exp = Date.parse(v.expiresAt);
      if (Number.isFinite(exp) && exp <= nowMs) return false;
    }
    return true;
  });

  if (activeFlashItems.length === 0 && activeVouchers.length === 0) {
    return null;
  }

  const maxEndMs = activeFlashItems.reduce((acc, it) => {
    const end = it.flashDealEndsAt ? Date.parse(it.flashDealEndsAt) : 0;
    return end > acc ? end : acc;
  }, 0);

  const handleCopyOrApply = (code: string) => {
    try {
      if (navigator.clipboard) {
        void navigator.clipboard.writeText(code);
      }
    } catch {
      // ignore clipboard errors
    }
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1800);
    onApplyVoucher?.(code);
  };

  return (
    <div className="space-y-3">
      {/* FLASH DEALS STRIP */}
      {activeFlashItems.length > 0 && (
        <div className="rounded-2xl border border-amber-400/40 bg-gradient-to-r from-amber-50 via-orange-50 to-rose-50 dark:from-amber-950/30 dark:via-orange-950/25 dark:to-rose-950/25 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-amber-500 to-rose-600 text-white flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-black text-slate-900 dark:text-white tracking-tight">
                  Flash Deals Live Now
                </div>
                <div className="text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                  Limited-time price drop · Automatically applied at checkout
                </div>
              </div>
            </div>

            {maxEndMs > nowMs && (
              <div className="px-2.5 py-1 rounded-lg bg-slate-900 text-amber-300 text-[11px] font-black font-mono inline-flex items-center gap-1.5 shrink-0 tabular-nums">
                <Clock className="w-3 h-3 text-rose-400" />
                <span>Ends in {formatCountdown(maxEndMs - nowMs)}</span>
              </div>
            )}
          </div>

          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {activeFlashItems.map((it) => {
              const info = getFlashDiscountedAmount(
                it.basePrice,
                it.flashDealPercent,
                it.flashDealEndsAt,
                unitMode === 'choy'
              );
              const formatAmt = (val: number) =>
                unitMode === 'php'
                  ? `₱${val.toLocaleString('en-PH', { maximumFractionDigits: 2 })}`
                  : `${val.toLocaleString()} CHOY`;
              return (
                <div
                  key={it.id}
                  className="min-w-[205px] max-w-[225px] rounded-xl bg-white dark:bg-slate-900 border border-amber-300/60 dark:border-amber-700/50 p-3 flex flex-col justify-between gap-2 shadow-sm shrink-0"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1.5 mb-1">
                      <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-black tabular-nums">
                        -{info.discountPercent}% OFF
                      </span>
                      <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                        {it.stock} left
                      </span>
                    </div>
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white line-clamp-1">
                      {it.title}
                    </div>
                    <div className="flex items-baseline gap-1.5 mt-1 tabular-nums">
                      <span className="text-sm font-black text-rose-600 dark:text-amber-400">
                        {formatAmt(info.finalAmount)}
                      </span>
                      <span className="text-[11px] line-through text-slate-400">
                        {formatAmt(it.basePrice)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectFlashItem(it.id)}
                    className="w-full py-1.5 px-2.5 rounded-lg bg-gradient-to-r from-amber-500 to-rose-600 hover:from-amber-400 hover:to-rose-500 text-white text-[11px] font-extrabold inline-flex items-center justify-center gap-1 whitespace-nowrap"
                  >
                    <span>Grab Deal</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* BARKADA VOUCHERS STRIP */}
      {activeVouchers.length > 0 && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-950/20 p-3 space-y-2">
          <div className="flex items-center gap-2 text-xs font-black text-emerald-900 dark:text-emerald-200">
            <Ticket className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Barkada Voucher Codes (1-Tap Apply)</span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-0.5">
            {activeVouchers.map((v) => {
              const isApplied = activeVoucherCode?.toUpperCase() === v.code.toUpperCase();
              const isCopied = copiedCode === v.code;
              return (
                <div
                  key={v.id}
                  className={`min-w-[210px] rounded-xl border p-2.5 flex items-center justify-between gap-2.5 shrink-0 ${
                    isApplied
                      ? 'bg-emerald-600 text-white border-emerald-500'
                      : 'bg-white dark:bg-slate-900 border-emerald-200 dark:border-emerald-800'
                  }`}
                >
                  <div className="min-w-0">
                    <div className={`text-xs font-black font-mono tracking-wide ${isApplied ? 'text-white' : 'text-emerald-700 dark:text-emerald-300'}`}>
                      {v.code}
                    </div>
                    <div className={`text-[10px] font-semibold truncate ${isApplied ? 'text-emerald-100' : 'text-slate-600 dark:text-slate-400'}`}>
                      {v.discountType === 'percent' ? `${v.discountValue}% off` : `₱${v.discountValue} off`}
                      {v.minSpend > 0 ? ` · Min ₱${v.minSpend}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyOrApply(v.code)}
                    className={`px-2.5 py-1.5 rounded-lg text-[10px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition ${
                      isApplied
                        ? 'bg-white text-emerald-700'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    {isApplied || isCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{isApplied ? 'Applied' : isCopied ? 'Copied' : onApplyVoucher ? 'Apply' : 'Copy'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
