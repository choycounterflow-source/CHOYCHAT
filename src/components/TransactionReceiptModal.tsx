import React, { useState } from 'react';
import { Check, Copy, Download, ReceiptText, ShieldCheck, X } from 'lucide-react';

export interface TransactionReceiptData {
  id: string;
  createdAt: string;
  walletType: 'cash' | 'choy_coins';
  kind: string;
  amount: number;
  feeApplied?: number;
  totalAmount?: number;
  vipPerkApplied?: string;
  senderName?: string;
  counterparty?: string;
  note?: string;
}

interface TransactionReceiptModalProps {
  receipt: TransactionReceiptData | null;
  onClose: () => void;
}

export const TransactionReceiptModal: React.FC<TransactionReceiptModalProps> = ({ receipt, onClose }) => {
  const [copied, setCopied] = useState(false);

  if (!receipt) return null;

  const isCoins = receipt.walletType === 'choy_coins';
  const formatAmount = (val: number) =>
    isCoins
      ? `${Number(val || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} CHOY`
      : `₱${Number(val || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const totalDisplay = receipt.totalAmount ?? receipt.amount;

  const handleCopy = async () => {
    const lines = [
      'CHOYCHAT OFFICIAL E-RECEIPT',
      `Reference ID: ${receipt.id}`,
      `Date: ${new Date(receipt.createdAt).toLocaleString()}`,
      `Wallet: ${isCoins ? 'CHOY Coins Wallet' : 'Cash Wallet (PHP)'}`,
      `Type: ${receipt.kind}`,
      `Amount: ${formatAmount(receipt.amount)}`,
      receipt.feeApplied ? `Fee: ${formatAmount(receipt.feeApplied)}` : null,
      `Total: ${formatAmount(totalDisplay)}`,
      receipt.senderName ? `From: ${receipt.senderName}` : null,
      receipt.counterparty ? `Counterparty: ${receipt.counterparty}` : null,
      receipt.note ? `Note: ${receipt.note}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 920;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Card surface
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(40, 40, 640, 840, 28);
    ctx.fill();

    // Header gradient band
    const grad = ctx.createLinearGradient(40, 40, 680, 210);
    grad.addColorStop(0, '#059669');
    grad.addColorStop(1, '#0284c7');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.roundRect(40, 40, 640, 175, [28, 28, 0, 0]);
    ctx.fill();

    ctx.fillStyle = '#ecfdf5';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('CHOYCHAT VERIFIED E-RECEIPT', 76, 92);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(formatAmount(totalDisplay), 76, 154);

    ctx.fillStyle = '#d1fae5';
    ctx.font = '16px sans-serif';
    ctx.fillText(
      `${isCoins ? 'CHOY Coins Wallet' : 'Cash Wallet (PHP)'} · ${new Date(receipt.createdAt).toLocaleString()}`,
      76,
      190
    );

    const rows: Array<[string, string]> = [
      ['Reference ID', receipt.id],
      ['Transaction', receipt.kind],
      ['Principal Amount', formatAmount(receipt.amount)],
      ['Transaction Fee', receipt.feeApplied ? formatAmount(receipt.feeApplied) : isCoins ? '0.00 CHOY (Free)' : '₱0.00 (Free)'],
      ['Sender', receipt.senderName || 'Verified Member'],
      ['Counterparty', receipt.counterparty || 'ChoyChat Network'],
      ['Note / Details', receipt.note || '—'],
      ['Security', 'PIN-Authorized · Ledger Recorded'],
    ];

    let y = 272;
    for (const [label, value] of rows) {
      ctx.fillStyle = '#64748b';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(label.toUpperCase(), 76, y);

      ctx.fillStyle = '#0f172a';
      ctx.font = '19px sans-serif';
      const trimmed = value.length > 46 ? `${value.slice(0, 43)}...` : value;
      ctx.fillText(trimmed, 76, y + 26);

      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(76, y + 42);
      ctx.lineTo(644, y + 42);
      ctx.stroke();

      y += 66;
    }

    ctx.fillStyle = '#059669';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('Keep this receipt for your personal records · ChoyChat', 76, 836);

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `choychat-receipt-${receipt.id.replace(/[^a-zA-Z0-9_-]/g, '')}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="fixed inset-0 z-[85] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-md w-full shadow-2xl overflow-hidden">
        <div className="px-6 py-5 bg-gradient-to-br from-emerald-600 to-teal-700 text-white">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                <ReceiptText className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-100">
                  Official E-Receipt
                </p>
                <h3 className="text-base font-black">
                  {isCoins ? 'CHOY Coins Wallet' : 'Cash Wallet (PHP)'}
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition min-h-[40px] min-w-[40px] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-4 pt-4 border-t border-white/20">
            <div className="text-[11px] text-emerald-100 font-semibold">{receipt.kind}</div>
            <div className="text-3xl font-black tracking-tight tabular-nums mt-0.5">
              {formatAmount(totalDisplay)}
            </div>
            <div className="text-[11px] text-emerald-100/90 mt-1">
              {new Date(receipt.createdAt).toLocaleString()}
            </div>
          </div>
        </div>

        <div className="p-6 space-y-3 text-xs">
          <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 gap-3">
            <span className="text-slate-500 dark:text-slate-400 font-semibold">Reference ID</span>
            <span className="font-mono font-bold text-slate-900 dark:text-white text-right break-all">
              {receipt.id}
            </span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 gap-3">
            <span className="text-slate-500 dark:text-slate-400 font-semibold">Amount</span>
            <span className="font-bold text-slate-900 dark:text-white tabular-nums">
              {formatAmount(receipt.amount)}
            </span>
          </div>
          {typeof receipt.feeApplied === 'number' && receipt.feeApplied > 0 && (
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 gap-3">
              <span className="text-slate-500 dark:text-slate-400 font-semibold">Fee</span>
              <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                {formatAmount(receipt.feeApplied)}
              </span>
            </div>
          )}
          {receipt.senderName && (
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 gap-3">
              <span className="text-slate-500 dark:text-slate-400 font-semibold">From</span>
              <span className="font-bold text-slate-900 dark:text-white text-right">{receipt.senderName}</span>
            </div>
          )}
          {receipt.counterparty && (
            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 gap-3">
              <span className="text-slate-500 dark:text-slate-400 font-semibold">Counterparty</span>
              <span className="font-bold text-slate-900 dark:text-white text-right">{receipt.counterparty}</span>
            </div>
          )}
          {receipt.note && (
            <div className="flex items-start justify-between py-2 border-b border-slate-100 dark:border-slate-800 gap-3">
              <span className="text-slate-500 dark:text-slate-400 font-semibold shrink-0">Note</span>
              <span className="text-slate-800 dark:text-slate-200 text-right">{receipt.note}</span>
            </div>
          )}
          {receipt.vipPerkApplied && (
            <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              Perk: {receipt.vipPerkApplied}
            </div>
          )}

          <div className="pt-1 flex items-center gap-1.5 text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Verified &amp; archived in your ChoyChat cloud ledger</span>
          </div>

          <div className="pt-3 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center justify-center gap-1.5 transition"
            >
              <Download className="w-4 h-4" />
              <span>Save PNG</span>
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white font-bold inline-flex items-center justify-center gap-1.5 transition"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied' : 'Copy Text'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
