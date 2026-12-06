import React, { useEffect, useState } from 'react';
import { Check, Lock, ShieldCheck } from 'lucide-react';

const STORAGE_PREFIX = 'choy_age18_confirmed_v1_';

export function readLocalAge18Confirmed(userId?: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const key = `${STORAGE_PREFIX}${userId || 'anon'}`;
    return window.localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

export function writeLocalAge18Confirmed(userId?: string): void {
  if (typeof window === 'undefined') return;
  try {
    const key = `${STORAGE_PREFIX}${userId || 'anon'}`;
    window.localStorage.setItem(key, '1');
  } catch {
    // ignore storage errors
  }
}

interface Age18ConsentBannerProps {
  userId?: string;
  authToken?: string;
  serverConfirmedAt?: string;
  confirmed: boolean;
  onConfirmed: () => void;
  firstSentence?: string;
  fullDetails: string;
  compact?: boolean;
  isDarkMode?: boolean;
}

/**
 * Irreversible 18+ authorization checkbox:
 * - Unchecked: shows full reminder text and an interactive checkbox.
 * - Checked: permanently locks the checkbox (cannot be unchecked), persists to
 *   localStorage + server UserDashboard.age18ConfirmedAt, and collapses copy
 *   down to only the first sentence.
 */
export const Age18ConsentBanner: React.FC<Age18ConsentBannerProps> = ({
  userId,
  authToken,
  serverConfirmedAt,
  confirmed,
  onConfirmed,
  firstSentence = 'I confirm that I am at least 18 years old.',
  fullDetails,
  compact = false,
  isDarkMode = true,
}) => {
  const [saving, setSaving] = useState(false);

  // Hydrate from server or localStorage so once checked anywhere, it stays locked everywhere
  useEffect(() => {
    if (confirmed) return;
    if (serverConfirmedAt || readLocalAge18Confirmed(userId)) {
      writeLocalAge18Confirmed(userId);
      onConfirmed();
    }
  }, [confirmed, serverConfirmedAt, userId, onConfirmed]);

  const handleConfirm = async () => {
    // Irreversible: once checked, cannot uncheck
    if (confirmed || saving) return;
    writeLocalAge18Confirmed(userId);
    onConfirmed();
    setSaving(true);
    try {
      await fetch('/api/choy/user-dashboard', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({ action: 'confirm_age_18' }),
      });
    } catch {
      // local confirmation remains locked
    } finally {
      setSaving(false);
    }
  };

  if (confirmed) {
    return (
      <div
        className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-xs transition-colors ${
          isDarkMode
            ? 'border-emerald-500/35 bg-emerald-950/35 text-emerald-100'
            : 'border-emerald-300 bg-emerald-50 text-emerald-900'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            aria-checked="true"
            role="checkbox"
            aria-disabled="true"
            title="18+ authorization confirmed and locked"
            className="flex h-4 w-4 shrink-0 items-center justify-center rounded border border-emerald-500 bg-emerald-500 text-white cursor-not-allowed opacity-95"
          >
            <Check className="h-3 w-3 stroke-[3]" />
          </span>
          <span className="font-semibold leading-snug">{firstSentence}</span>
        </div>
        <span
          className={`inline-flex items-center gap-1 shrink-0 text-[10px] font-bold uppercase tracking-wider ${
            isDarkMode ? 'text-emerald-300/80' : 'text-emerald-700'
          }`}
        >
          <Lock className="h-3 w-3" />
          Locked
        </span>
      </div>
    );
  }

  return (
    <label
      className={`flex items-start gap-2.5 rounded-xl border cursor-pointer select-none transition-colors ${
        compact ? 'px-3 py-2 text-[11px]' : 'px-3.5 py-2.5 text-xs'
      } ${
        isDarkMode
          ? 'border-amber-500/35 bg-amber-950/25 text-amber-100 hover:bg-amber-950/35'
          : 'border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100/70'
      }`}
    >
      <input
        type="checkbox"
        checked={false}
        onChange={handleConfirm}
        className="mt-0.5 h-4 w-4 shrink-0 rounded accent-emerald-500 cursor-pointer"
      />
      <span className="leading-relaxed">
        <span className="inline-flex items-center gap-1 font-bold mr-1">
          <ShieldCheck className="h-3.5 w-3.5 inline text-amber-400" />
          {firstSentence}
        </span>
        <span className={isDarkMode ? 'text-amber-100/85' : 'text-amber-900/90'}>
          {fullDetails}
        </span>
      </span>
    </label>
  );
};
