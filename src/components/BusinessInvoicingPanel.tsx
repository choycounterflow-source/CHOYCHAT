import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Receipt, Plus, Trash2, CheckCircle2, Clock, DollarSign, Send, Copy } from 'lucide-react';

interface InvoiceItem {
  description: string;
  qty: number;
  price: number;
}

interface BusinessInvoice {
  id: string;
  merchantId: string;
  merchantName: string;
  clientName: string;
  title: string;
  items: InvoiceItem[];
  totalAmount: number;
  currency: 'wallet' | 'choy_wallet';
  status: 'pending' | 'paid' | 'cancelled';
  dueDate: string;
  createdAt: string;
  paidAt?: string;
  paidByUserId?: string;
}

interface BusinessInvoicingPanelProps {
  currentUser: { id: string; name: string };
  authToken?: string;
}

export const BusinessInvoicingPanel: React.FC<BusinessInvoicingPanelProps> = ({ currentUser, authToken }) => {
  const [invoices, setInvoices] = useState<BusinessInvoice[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // New Invoice Form State
  const [clientName, setClientName] = useState<string>('');
  const [title, setTitle] = useState<string>('Online Store Order / Services');
  const [currency, setCurrency] = useState<'wallet' | 'choy_wallet'>('wallet');
  const [dueDate, setDueDate] = useState<string>(new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]);
  const [items, setItems] = useState<InvoiceItem[]>([{ description: 'Product or Service Item', qty: 1, price: 500 }]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fetchInvoices = async () => {
    try {
      const res = await fetch('/api/choy/business/invoices', {
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setInvoices(Array.isArray(data.invoices) ? data.invoices : []);
      }
    } catch (err) {
      console.warn('Failed to load business invoices:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  const handleAddItem = () => {
    setItems((prev) => [...prev, { description: '', qty: 1, price: 100 }]);
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdateItem = (index: number, field: keyof InvoiceItem, value: string | number) => {
    setItems((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const calculatedTotal = items.reduce((sum, item) => sum + (Number(item.qty) || 0) * (Number(item.price) || 0), 0);

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!clientName.trim()) {
      setError('Please enter client or customer name.');
      return;
    }
    if (items.length === 0 || calculatedTotal <= 0) {
      setError('Please add at least one valid invoice item with price > 0.');
      return;
    }

    try {
      const res = await fetch('/api/choy/business/invoices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          clientName: clientName.trim(),
          title: title.trim() || 'Invoice',
          items: items.map((it) => ({
            description: it.description.trim() || 'Item',
            qty: Number(it.qty) || 1,
            price: Number(it.price) || 0,
          })),
          currency,
          dueDate,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Failed to create business invoice');
      }

      setInvoices(Array.isArray(data.invoices) ? data.invoices : []);
      setClientName('');
      setItems([{ description: 'Product or Service Item', qty: 1, price: 500 }]);
      setSuccess('Business invoice & payment link created successfully! 🎉');
      setTimeout(() => setSuccess(null), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create invoice.');
    }
  };

  const [payingId, setPayingId] = useState<string | null>(null);

  const handlePayInvoice = async (invoiceId: string) => {
    if (payingId) return; // Prevent double tap
    setError(null);
    setPayingId(invoiceId);
    try {
      const res = await fetch(`/api/choy/business/invoices/${invoiceId}/pay`, {
        method: 'POST',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Failed to pay invoice');
      }
      setInvoices(Array.isArray(data.invoices) ? data.invoices : []);
      setSuccess('Invoice paid successfully! Funds transferred to merchant.');
      setTimeout(() => setSuccess(null), 4000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to pay invoice.');
    } finally {
      setPayingId(null);
    }
  };

  const handleDeleteInvoice = async (invoiceId: string) => {
    try {
      const res = await fetch(`/api/choy/business/invoices/${invoiceId}`, {
        method: 'DELETE',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setInvoices(Array.isArray(data.invoices) ? data.invoices : []);
      }
    } catch (err) {
      console.warn('Failed to delete invoice:', err);
    }
  };

  const copyPaymentLink = (invoice: BusinessInvoice) => {
    const link = `${window.location.origin}/#invoice=${invoice.id}`;
    navigator.clipboard.writeText(link);
    setCopiedId(invoice.id);
    setTimeout(() => setCopiedId(null), 2500);
  };

  return (
    <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/60 rounded-2xl p-5 shadow-sm space-y-6 text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-emerald-950 dark:text-white">
              Online Business Invoicing &amp; Payment Links
            </h3>
            <p className="text-xs text-emerald-700 dark:text-emerald-300">
              Create professional billing invoices, send payment links to clients, and track cash-in &amp; stablecoin settlements.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs">
          {error}
        </div>
      )}

      {success && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs">
          {success}
        </div>
      )}

      {/* Invoice Creator Form */}
      <form onSubmit={handleCreateInvoice} className="bg-emerald-50/60 dark:bg-emerald-950/50 p-4 rounded-xl border border-emerald-200 dark:border-emerald-800 space-y-4">
        <h4 className="text-sm font-bold text-emerald-950 dark:text-white flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          <span>Generate New Business Invoice</span>
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-emerald-800 dark:text-emerald-200 mb-1">Customer / Client Name *</label>
            <input
              type="text"
              required
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="e.g. Maria Santos"
              className="w-full bg-white dark:bg-emerald-900 border border-emerald-300 dark:border-emerald-700 rounded-xl px-3 py-2 text-xs text-emerald-950 dark:text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-emerald-800 dark:text-emerald-200 mb-1">Invoice Title / Purpose</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Graphic Design / Catering Service"
              className="w-full bg-white dark:bg-emerald-900 border border-emerald-300 dark:border-emerald-700 rounded-xl px-3 py-2 text-xs text-emerald-950 dark:text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-emerald-800 dark:text-emerald-200 mb-1">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as 'wallet' | 'choy_wallet')}
                className="w-full bg-white dark:bg-emerald-900 border border-emerald-300 dark:border-emerald-700 rounded-xl px-3 py-2 text-xs text-emerald-950 dark:text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="wallet">PHP Cash</option>
                <option value="choy_wallet">ChoyCoins</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-emerald-800 dark:text-emerald-200 mb-1">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full bg-white dark:bg-emerald-900 border border-emerald-300 dark:border-emerald-700 rounded-xl px-2.5 py-2 text-xs text-emerald-950 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* Invoice Items Builder */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-900 dark:text-emerald-200">
            <span>Line Items</span>
            <button
              type="button"
              onClick={handleAddItem}
              className="text-emerald-600 dark:text-emerald-400 hover:underline text-xs flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Add Item
            </button>
          </div>

          {items.map((item, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                value={item.description}
                onChange={(e) => handleUpdateItem(idx, 'description', e.target.value)}
                placeholder="Item description"
                className="flex-1 bg-white dark:bg-emerald-900 border border-emerald-300 dark:border-emerald-700 rounded-xl px-3 py-1.5 text-xs text-emerald-950 dark:text-white"
              />
              <input
                type="number"
                min="1"
                value={item.qty}
                onChange={(e) => handleUpdateItem(idx, 'qty', parseFloat(e.target.value) || 1)}
                className="w-16 bg-white dark:bg-emerald-900 border border-emerald-300 dark:border-emerald-700 rounded-xl px-2 py-1.5 text-xs text-emerald-950 dark:text-white text-center"
                placeholder="Qty"
              />
              <input
                type="number"
                min="0"
                value={item.price}
                onChange={(e) => handleUpdateItem(idx, 'price', parseFloat(e.target.value) || 0)}
                className="w-24 bg-white dark:bg-emerald-900 border border-emerald-300 dark:border-emerald-700 rounded-xl px-2 py-1.5 text-xs text-emerald-950 dark:text-white text-right"
                placeholder="Price"
              />
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveItem(idx)}
                  className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}

          <div className="flex items-center justify-between pt-2 border-t border-emerald-200 dark:border-emerald-800 text-xs font-black">
            <span>Total Calculated:</span>
            <span className="text-emerald-700 dark:text-emerald-300 text-sm">
              {calculatedTotal.toLocaleString()} {currency === 'wallet' ? 'PHP' : 'ChoyCoins'}
            </span>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 py-2.5 rounded-xl text-xs shadow transition flex items-center gap-1.5"
          >
            <Send className="w-4 h-4" />
            <span>Create Invoice &amp; Payment Link</span>
          </button>
        </div>
      </form>

      {/* Invoices List */}
      <div className="space-y-3">
        <h4 className="text-sm font-bold text-emerald-950 dark:text-white">Active Business Invoices &amp; Billing History</h4>
        {loading ? (
          <div className="text-center py-6 text-xs text-emerald-700 dark:text-emerald-300">Loading invoices...</div>
        ) : invoices.length === 0 ? (
          <div className="text-center py-6 text-xs text-emerald-700/70 dark:text-emerald-300/70 bg-emerald-50/40 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-800">
            No business invoices created yet. Create one above!
          </div>
        ) : (
          <div className="space-y-3">
            {invoices.map((inv) => {
              const isPaid = inv.status === 'paid';
              return (
                <div
                  key={inv.id}
                  className="bg-white dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 p-4 rounded-xl space-y-2 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-emerald-950 dark:text-white text-sm">{inv.title}</span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            isPaid
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-amber-400 text-slate-950'
                          }`}
                        >
                          {inv.status.toUpperCase()}
                        </span>
                      </div>
                      <div className="text-xs text-emerald-800 dark:text-emerald-200 mt-0.5">
                        Client: <strong className="text-emerald-950 dark:text-white">{inv.clientName}</strong> • Merchant: {inv.merchantName} • Due: {inv.dueDate}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-base font-black text-emerald-700 dark:text-emerald-300">
                        {inv.totalAmount.toLocaleString()} {inv.currency === 'wallet' ? 'PHP' : 'ChoyCoins'}
                      </div>
                      <div className="text-[10px] text-emerald-600 dark:text-emerald-400">
                        {new Date(inv.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>

                  <div className="text-xs bg-emerald-50/70 dark:bg-emerald-900/40 p-2 rounded-lg space-y-1">
                    {inv.items.map((it, i) => (
                      <div key={i} className="flex justify-between text-emerald-900 dark:text-emerald-200">
                        <span>{it.qty}x {it.description}</span>
                        <span>{(it.qty * it.price).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => copyPaymentLink(inv)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-emerald-900 text-emerald-900 dark:text-emerald-100 text-xs font-semibold inline-flex items-center gap-1 hover:bg-slate-200 transition"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedId === inv.id ? 'Link Copied!' : 'Copy Payment Link'}</span>
                    </button>

                    <div className="flex items-center gap-2">
                      {!isPaid && (
                        <button
                          type="button"
                          disabled={payingId === inv.id}
                          onClick={() => handlePayInvoice(inv.id)}
                          className={`px-3.5 py-1.5 rounded-lg text-white text-xs font-bold shadow-xs transition inline-flex items-center gap-1 ${
                            payingId === inv.id ? 'bg-emerald-400 opacity-70 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-500'
                          }`}
                        >
                          <DollarSign className="w-3.5 h-3.5" />
                          <span>{payingId === inv.id ? 'Processing...' : `Pay Now (${inv.currency === 'wallet' ? 'PHP' : 'ChoyCoins'})`}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeleteInvoice(inv.id)}
                        className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                        title="Delete Invoice"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
