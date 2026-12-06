import React from 'react';
import { Crown } from 'lucide-react';

export interface SubscriptionMetaLike {
  choyProActive?: boolean;
  subscriptionPlan?: string;
  subscriptionStatus?: string;
}

export function isSubscriptionActive(meta?: SubscriptionMetaLike | null): boolean {
  if (!meta) return false;
  if (meta.subscriptionStatus === 'cancelled' || meta.subscriptionStatus === 'inactive') {
    return false;
  }
  const hasPaidPlan =
    typeof meta.subscriptionPlan === 'string' &&
    meta.subscriptionPlan.trim() !== '' &&
    meta.subscriptionPlan !== 'free';
  return Boolean(meta.choyProActive || hasPaidPlan);
}

export function getSubscriptionCrownLabel(plan?: string): string {
  switch (plan) {
    case 'vip_supporter':
      return 'Enterprise Plan';
    case 'choy_pro_annual':
      return 'Pro Annual';
    case 'choy_pro_monthly':
      return 'Pro Plan';
    case 'starter':
      return 'Starter Plan';
    default:
      return 'Subscribed';
  }
}

interface SubscriptionCrownBadgeProps {
  plan?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export const SubscriptionCrownBadge: React.FC<SubscriptionCrownBadgeProps> = ({
  plan,
  size = 'sm',
  showLabel = false,
  className = '',
}) => {
  const label = getSubscriptionCrownLabel(plan);
  const iconSize =
    size === 'xs'
      ? 'w-3 h-3'
      : size === 'sm'
      ? 'w-3.5 h-3.5'
      : size === 'md'
      ? 'w-4 h-4'
      : 'w-5 h-5';

  if (showLabel) {
    const shortTag =
      plan === 'vip_supporter' ? 'ENTERPRISE' : plan === 'starter' ? 'STARTER' : 'PRO';
    return (
      <span
        title={`${label} Subscriber`}
        aria-label={`${label} Subscriber`}
        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-slate-950 border border-amber-500/80 shadow-[0_1px_4px_rgba(245,158,11,0.45)] font-black uppercase tracking-wide shrink-0 ${
          size === 'xs' ? 'text-[9px]' : size === 'sm' ? 'text-[10px]' : 'text-[11px]'
        } ${className}`}
      >
        <Crown className={`${iconSize} fill-amber-900/20 text-slate-950 shrink-0`} />
        <span>{shortTag}</span>
      </span>
    );
  }

  return (
    <span
      title={`${label} Subscriber`}
      aria-label={`${label} Subscriber`}
      className={`inline-flex items-center justify-center shrink-0 ${className}`}
    >
      <Crown
        className={`${iconSize} fill-amber-400 text-amber-600 dark:text-amber-300 drop-shadow-[0_1px_2px_rgba(245,158,11,0.55)]`}
      />
    </span>
  );
};
