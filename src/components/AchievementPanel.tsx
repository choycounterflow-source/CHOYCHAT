import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Crown,
  Gift,
  Link2,
  Loader2,
  RefreshCw,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Ticket,
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type { UserDashboardData } from './UserDashboardPanels';
import { SubscriptionCrownBadge, isSubscriptionActive, getSubscriptionCrownLabel } from './SubscriptionCrownBadge';
import { PromoAdKitPanel } from './PromoAdKitPanel';

export interface AchievementMilestoneRow {
  tier: number;
  requiredInvites: number;
  title: string;
  description: string;
  rewardKind: 'coins' | 'crown_coupon';
  coinsAmount?: number;
  crownPlan?: 'starter' | 'vip_supporter';
  crownLabel?: string;
  crownDurationDays?: number;
  rewardLabel: string;
  achievementId: string | null;
  status: 'locked' | 'unclaimed' | 'claimed';
  earnedAt: string | null;
  claimedAt: string | null;
  sourceInviteeName: string | null;
  issuedCouponId: string | null;
  issuedCouponCode: string | null;
  issuedCouponStatus: 'available' | 'used' | null;
}

export interface CrownCouponCard {
  id: string;
  code: string;
  userId: string;
  achievementId: string;
  tier: number;
  crownPlan: 'starter' | 'vip_supporter';
  title: string;
  crownLabel: string;
  durationDays: number;
  status: 'available' | 'used';
  claimedAt: string;
  usedAt?: string;
  expiresAt?: string;
}

export interface ReferralLogEntry {
  id: string;
  inviteeName: string;
  status: 'pending_login' | 'qualified' | 'blocked_duplicate';
  blockReason: string | null;
  registeredAt: string;
  qualifiedAt: string | null;
}

export interface UserExpProfileDTO {
  totalExp: number;
  level: number;
  badgeTitle: string;
  badgeTier: 'starter' | 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';
  nextLevel: number | null;
  nextBadgeTitle: string | null;
  nextLevelExp: number;
  expToNextLevel: number;
  progressPercent: number;
  expBreakdown: Array<{ key: string; label: string; count: number; exp: number; rule: string }>;
  badgeLadder: Array<{
    level: number;
    minExp: number;
    title: string;
    tier: string;
    unlocked: boolean;
    isCurrent: boolean;
  }>;
}

interface AchievementStateResponse {
  ok: boolean;
  referralCode: string;
  qualifiedInviteCount: number;
  blockedInviteCount: number;
  unclaimedCount: number;
  availableCouponCount: number;
  totalCoinsClaimed: number;
  expProfile?: UserExpProfileDTO;
  milestones: AchievementMilestoneRow[];
  coupons: CrownCouponCard[];
  referrals: ReferralLogEntry[];
  choyWalletBalance: number;
  subscriptionPlan: string;
  subscriptionStatus: string;
  subscriptionRenewAt: string | null;
  error?: string;
}

interface AchievementPanelProps {
  currentUser: {
    id: string;
    name: string;
    phone?: string;
    role: 'admin' | 'member';
  };
  authToken?: string | null;
  dashboard: UserDashboardData;
  onOwnDashboardUpdated: (next: UserDashboardData) => void;
  onUnclaimedCountChanged?: (count: number) => void;
  onOpenChoyStore?: () => void;
}

function formatShortDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export const AchievementPanel: React.FC<AchievementPanelProps> = ({
  currentUser,
  authToken,
  dashboard,
  onOwnDashboardUpdated,
  onUnclaimedCountChanged,
  onOpenChoyStore,
}) => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [referralCode, setReferralCode] = useState('');
  const [qualifiedInviteCount, setQualifiedInviteCount] = useState(0);
  const [blockedInviteCount, setBlockedInviteCount] = useState(0);
  const [unclaimedCount, setUnclaimedCount] = useState(0);
  const [availableCouponCount, setAvailableCouponCount] = useState(0);
  const [totalCoinsClaimed, setTotalCoinsClaimed] = useState(0);
  const [expProfile, setExpProfile] = useState<UserExpProfileDTO | null>(null);
  const [milestones, setMilestones] = useState<AchievementMilestoneRow[]>([]);
  const [coupons, setCoupons] = useState<CrownCouponCard[]>([]);
  const [referrals, setReferrals] = useState<ReferralLogEntry[]>([]);

  const [copiedKey, setCopiedKey] = useState<'code' | 'link' | string | null>(null);
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [confirmUseCoupon, setConfirmUseCoupon] = useState<CrownCouponCard | null>(null);
  const [usingCouponId, setUsingCouponId] = useState<string | null>(null);

  const authHeaders = useCallback(
    (includeJson = false): Record<string, string> => {
      const h: Record<string, string> = { 'X-Requested-With': 'XMLHttpRequest' };
      if (includeJson) h['Content-Type'] = 'application/json';
      if (authToken) h.Authorization = `Bearer ${authToken}`;
      return h;
    },
    [authToken]
  );

  const applyPayload = useCallback(
    (data: AchievementStateResponse) => {
      setReferralCode(String(data.referralCode || ''));
      setQualifiedInviteCount(Number(data.qualifiedInviteCount || 0));
      setBlockedInviteCount(Number(data.blockedInviteCount || 0));
      const nextUnclaimed = Number(data.unclaimedCount || 0);
      setUnclaimedCount(nextUnclaimed);
      onUnclaimedCountChanged?.(nextUnclaimed);
      setAvailableCouponCount(Number(data.availableCouponCount || 0));
      setTotalCoinsClaimed(Number(data.totalCoinsClaimed || 0));
      if (data.expProfile) setExpProfile(data.expProfile);
      setMilestones(Array.isArray(data.milestones) ? data.milestones : []);
      setCoupons(Array.isArray(data.coupons) ? data.coupons : []);
      setReferrals(Array.isArray(data.referrals) ? data.referrals : []);
    },
    [onUnclaimedCountChanged]
  );

  const loadState = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      else setRefreshing(true);
      setError('');
      try {
        const res = await fetch('/api/choy/achievements/state', {
          credentials: 'include',
          headers: authHeaders(false),
        });
        const data = (await res.json()) as AchievementStateResponse;
        if (!res.ok || !data.ok) {
          throw new Error(data.error || 'Could not load Achievement records.');
        }
        applyPayload(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load Achievement records.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [authHeaders, applyPayload]
  );

  useEffect(() => {
    void loadState(false);
  }, [loadState, currentUser.id]);

  const inviteLink =
    typeof window !== 'undefined' && referralCode
      ? `${window.location.origin}/?ref=${encodeURIComponent(referralCode)}`
      : '';

  const handleCopy = async (text: string, key: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      setError('Unable to copy automatically. Please highlight and copy the code.');
    }
  };

  const handleNativeShare = async () => {
    if (!inviteLink) return;
    const shareText = `Join me on Choy Chat! Register using my invite code ${referralCode}: ${inviteLink}`;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'Choy Chat Invite',
          text: shareText,
          url: inviteLink,
        });
        return;
      } catch {
        // user dismissed or unsupported — fall back to copy
      }
    }
    await handleCopy(inviteLink, 'link');
  };

  const handleClaimAchievement = async (row: AchievementMilestoneRow) => {
    if (!row.achievementId || claimingId) return;
    setClaimingId(row.achievementId);
    setError('');
    setNotice('');
    try {
      const res = await fetch(`/api/choy/achievements/${encodeURIComponent(row.achievementId)}/claim`, {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not claim this achievement reward.');
      }
      applyPayload(data);
      if (data.userDashboard) {
        onOwnDashboardUpdated(data.userDashboard);
      }
      if (row.rewardKind === 'coins') {
        setNotice(`Claimed ${row.rewardLabel}! Added directly to your Choy Coins balance.`);
      } else {
        setNotice(
          `Claimed ${row.rewardLabel}! Saved to your Crown Coupon Card Stock below — click "Use Coupon" whenever you want to activate it.`
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Claim failed.');
    } finally {
      setClaimingId(null);
    }
  };

  const handleUseCrownCoupon = async (coupon: CrownCouponCard) => {
    if (usingCouponId) return;
    setUsingCouponId(coupon.id);
    setError('');
    setNotice('');
    try {
      const res = await fetch(`/api/choy/achievements/coupons/${encodeURIComponent(coupon.id)}/use`, {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(true),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not activate Crown coupon.');
      }
      applyPayload(data);
      if (data.userDashboard) {
        onOwnDashboardUpdated(data.userDashboard);
      }
      setConfirmUseCoupon(null);
      setNotice(
        `${coupon.title} is now active on your account for ${coupon.durationDays} days!`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Coupon activation failed.');
    } finally {
      setUsingCouponId(null);
    }
  };

  const hasActiveCrown = isSubscriptionActive(dashboard);
  const progressPercent = Math.min(100, Math.round((qualifiedInviteCount / 5) * 100));

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-amber-500 shrink-0" />
            <span>Achievement &amp; Invite Rewards</span>
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Share your personal invite code. Rewards post directly to your Achievement table once your invitee creates an account and logs in.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenChoyStore && (
            <button
              type="button"
              onClick={onOpenChoyStore}
              className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition"
            >
              <Gift className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>CHOY STORE</span>
            </button>
          )}
          <button
            type="button"
            disabled={refreshing || loading}
            onClick={() => void loadState(true)}
            className="px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 text-sm text-rose-800 dark:text-rose-200 flex items-center justify-between gap-3"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError('')}
            className="text-rose-600 dark:text-rose-300 hover:underline text-xs font-semibold shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 px-4 py-3 text-sm text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{notice}</span>
          </span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="text-emerald-700 dark:text-emerald-300 hover:underline text-xs font-semibold shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Referral Code Card & Summary Metrics */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-xl">
            <div className="text-xs font-semibold text-amber-700 dark:text-amber-400">
              Your Invite Referral Code
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-2xl sm:text-3xl font-bold font-mono tracking-wider tabular-nums text-slate-900 dark:text-white select-all">
                {loading ? 'CHOY-••••••' : referralCode || '—'}
              </span>
              {hasActiveCrown && (
                <SubscriptionCrownBadge plan={dashboard.subscriptionPlan} size="sm" showLabel />
              )}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              One valid referral per unique device and IP address. Duplicate accounts created from an already registered device or IP do not qualify for rewards.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={!referralCode}
              onClick={() => void handleCopy(referralCode, 'code')}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition disabled:opacity-50"
            >
              {copiedKey === 'code' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedKey === 'code' ? 'Code Copied' : 'Copy Code'}</span>
            </button>
            <button
              type="button"
              disabled={!inviteLink}
              onClick={() => void handleCopy(inviteLink, 'link')}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-900 dark:text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition disabled:opacity-50"
            >
              {copiedKey === 'link' ? <Check className="w-4 h-4 text-emerald-600" /> : <Link2 className="w-4 h-4" />}
              <span>{copiedKey === 'link' ? 'Link Copied' : 'Copy Invite Link'}</span>
            </button>
            <button
              type="button"
              disabled={!inviteLink}
              onClick={() => void handleNativeShare()}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition disabled:opacity-50"
            >
              <Share2 className="w-4 h-4" />
              <span>Share</span>
            </button>
          </div>
        </div>

        {/* Invite Ladder Progress Bar */}
        <div className="px-5 sm:px-6 pb-5">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 mb-1.5">
            <span>Milestone Progress</span>
            <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
              {Math.min(qualifiedInviteCount, 5)} / 5 Verified Invites ({progressPercent}%)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-amber-500 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* 4-Metric Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 border-t border-slate-200 dark:border-slate-800 divide-y lg:divide-y-0 divide-x divide-slate-200 dark:divide-slate-800 bg-slate-50/60 dark:bg-slate-950/40">
          <div className="p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Verified Invites</div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
              {qualifiedInviteCount}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {blockedInviteCount > 0 ? `${blockedInviteCount} blocked duplicate IP/device` : 'Unique device & IP'}
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Ready to Claim</div>
            <div className="text-xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-0.5">
              {unclaimedCount}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Waiting in Achievement table
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Crown Card Stock</div>
            <div className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
              {availableCouponCount}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Unused 1-month Crown coupons
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">Coins Claimed</div>
            <div className="text-xl font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
              {totalCoinsClaimed.toLocaleString()} <span className="text-xs font-semibold">CHOY</span>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Balance: {Number(dashboard.choyWalletBalance || 0).toLocaleString()} CHOY
            </div>
          </div>
        </div>
      </section>

      {/* MAIN SECTION 1: ACHIEVEMENT REWARDS TABLE */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-500" />
              <span>Achievement</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              All referral rewards arrive here automatically. Claim Choy Coins straight to your balance, or claim Crown rewards into your Card Stock to use whenever you choose.
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            5 Reward Tiers
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <th className="py-3 px-4">Milestone</th>
                <th className="py-3 px-4">Requirement</th>
                <th className="py-3 px-4">Reward</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {loading && milestones.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-4 text-center text-slate-500 dark:text-slate-400 text-xs">
                    <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                    Loading Achievement table...
                  </td>
                </tr>
              ) : (
                milestones.map((row) => {
                  const isClaiming = Boolean(row.achievementId && claimingId === row.achievementId);
                  const remaining = Math.max(0, row.requiredInvites - qualifiedInviteCount);
                  return (
                    <tr
                      key={row.tier}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 align-middle">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {row.title}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {row.sourceInviteeName
                            ? `Unlocked by ${row.sourceInviteeName}`
                            : row.description}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 align-middle font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {Math.min(qualifiedInviteCount, row.requiredInvites)} / {row.requiredInvites} invite
                        {row.requiredInvites > 1 ? 's' : ''}
                      </td>

                      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                        {row.rewardKind === 'coins' ? (
                          <div className="inline-flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-300 font-mono tabular-nums">
                            <Coins className="w-4 h-4 text-amber-500 shrink-0" />
                            <span>{row.rewardLabel}</span>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                            <Crown
                              className={`w-4 h-4 shrink-0 ${
                                row.crownPlan === 'vip_supporter'
                                  ? 'text-indigo-600 dark:text-indigo-400'
                                  : 'text-amber-500'
                              }`}
                            />
                            <span>{row.rewardLabel}</span>
                          </div>
                        )}
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {row.rewardKind === 'coins'
                            ? 'Direct to Choy Coins'
                            : 'Saved to Crown Coupon Card Stock'}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 align-middle whitespace-nowrap text-xs">
                        {row.status === 'unclaimed' && (
                          <div className="font-semibold text-amber-700 dark:text-amber-400">
                            Ready to Claim
                            <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                              Earned {formatShortDate(row.earnedAt)}
                            </div>
                          </div>
                        )}
                        {row.status === 'claimed' && (
                          <div className="font-semibold text-emerald-700 dark:text-emerald-400">
                            {row.rewardKind === 'crown_coupon'
                              ? row.issuedCouponStatus === 'used'
                                ? 'Claimed · Coupon Used'
                                : 'Claimed · In Card Stock'
                              : 'Claimed'}
                            <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                              {formatShortDate(row.claimedAt)}
                            </div>
                          </div>
                        )}
                        {row.status === 'locked' && (
                          <div className="text-slate-500 dark:text-slate-400">
                            Locked · Need {remaining} more
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 align-middle text-right whitespace-nowrap">
                        {row.status === 'unclaimed' && row.achievementId ? (
                          <button
                            type="button"
                            disabled={Boolean(claimingId)}
                            onClick={() => void handleClaimAchievement(row)}
                            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition disabled:opacity-50"
                          >
                            {isClaiming ? (
                              <>
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                <span>Claiming...</span>
                              </>
                            ) : (
                              <span>{row.rewardKind === 'crown_coupon' ? 'Claim to Card Stock' : 'Claim Coins'}</span>
                            )}
                          </button>
                        ) : row.status === 'claimed' ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Claimed</span>
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">
                            Locked
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* User Badge & EXP Level Progression inside the Achievement Table */}
        {expProfile && (
          <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-500" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    User Badge &amp; EXP Level
                  </h3>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Current Rank: <strong className="text-slate-900 dark:text-white">Level {expProfile.level} · {expProfile.badgeTitle}</strong>{' '}
                  (<span className="font-mono tabular-nums font-semibold text-amber-600 dark:text-amber-400">{expProfile.totalExp.toLocaleString()} EXP</span>)
                </p>
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                {expProfile.nextBadgeTitle ? (
                  <>
                    Next Badge: <strong className="text-slate-900 dark:text-white">Lv. {expProfile.nextLevel} {expProfile.nextBadgeTitle}</strong>{' '}
                    ({expProfile.expToNextLevel.toLocaleString()} EXP needed)
                  </>
                ) : (
                  <strong className="text-emerald-600 dark:text-emerald-400">Max Badge Level Reached</strong>
                )}
              </div>
            </div>

            {/* EXP Progress Bar */}
            <div>
              <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-300"
                  style={{ width: `${expProfile.progressPercent}%` }}
                />
              </div>
              <div className="mt-2 grid grid-cols-2 sm:grid-cols-5 gap-2">
                {expProfile.expBreakdown.map((src) => (
                  <div
                    key={src.key}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2"
                  >
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">{src.label}</div>
                    <div className="mt-0.5 text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                      +{src.exp.toLocaleString()} EXP
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">{src.rule}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Badge & EXP Tier Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-4">Level</th>
                    <th className="py-2.5 px-4">Badge Rank</th>
                    <th className="py-2.5 px-4">Required EXP</th>
                    <th className="py-2.5 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {expProfile.badgeLadder.map((b) => (
                    <tr
                      key={b.level}
                      className={
                        b.isCurrent
                          ? 'bg-amber-50/70 dark:bg-amber-950/25'
                          : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/30'
                      }
                    >
                      <td className="py-2.5 px-4 font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                        Lv. {b.level}
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-white">
                        <span className="inline-flex items-center gap-1.5">
                          <Award
                            className={`w-3.5 h-3.5 ${
                              b.unlocked ? 'text-amber-500' : 'text-slate-400 dark:text-slate-600'
                            }`}
                          />
                          <span>{b.title}</span>
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {b.minExp.toLocaleString()} EXP
                      </td>
                      <td className="py-2.5 px-4 text-right font-semibold">
                        {b.isCurrent ? (
                          <span className="text-amber-700 dark:text-amber-400">Current Rank</span>
                        ) : b.unlocked ? (
                          <span className="text-emerald-700 dark:text-emerald-400">Unlocked</span>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500">Locked</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* MAIN SECTION 2: CROWN COUPON CARD STOCK */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Ticket className="w-4 h-4 text-amber-500" />
              <span>Crown Coupon Card Stock</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Your claimed Starter Crown and Enterprise Crown cards stay stored here until you click <strong>Use Coupon</strong>.
            </p>
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-400">
            Current Crown:{' '}
            <span className="font-semibold text-slate-900 dark:text-white">
              {hasActiveCrown ? getSubscriptionCrownLabel(dashboard.subscriptionPlan) : 'None Active'}
            </span>
            {hasActiveCrown && dashboard.subscriptionRenewAt && (
              <span className="font-mono text-[11px] ml-1.5 text-slate-500 dark:text-slate-400">
                (until {formatShortDate(dashboard.subscriptionRenewAt)})
              </span>
            )}
          </div>
        </div>

        <div className="p-5">
          {coupons.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-8 px-4 text-center space-y-2">
              <Crown className="w-7 h-7 text-amber-500 mx-auto" />
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                No Crown Coupons in Card Stock yet
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Reach 4 verified invites for a 1-Month Free Starter Crown or 5 verified invites for a 1-Month Free Enterprise Crown, then click Claim in the Achievement table to store your card here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {coupons.map((coupon) => {
                const isEnterprise = coupon.crownPlan === 'vip_supporter';
                const isAvailable = coupon.status === 'available';
                return (
                  <div
                    key={coupon.id}
                    className={`rounded-2xl border p-5 flex flex-col justify-between gap-4 transition ${
                      !isAvailable
                        ? 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 opacity-80'
                        : isEnterprise
                        ? 'border-indigo-300 dark:border-indigo-700/80 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 text-white'
                        : 'border-amber-300 dark:border-amber-600/70 bg-gradient-to-br from-amber-50 via-white to-amber-100/70 dark:from-slate-900 dark:via-slate-900 dark:to-amber-950/40 text-slate-900 dark:text-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div
                          className={`text-[11px] font-semibold ${
                            !isAvailable
                              ? 'text-slate-500 dark:text-slate-400'
                              : isEnterprise
                              ? 'text-amber-300'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {isAvailable ? 'Card Stock · Ready to Activate' : 'Coupon Activated'} · {coupon.durationDays} Days Free
                        </div>
                        <h3 className="text-lg font-bold tracking-tight flex items-center gap-2">
                          <Crown
                            className={`w-5 h-5 shrink-0 ${
                              isEnterprise ? 'text-amber-400' : 'text-amber-500'
                            }`}
                          />
                          <span>{coupon.title}</span>
                        </h3>
                      </div>
                      <SubscriptionCrownBadge plan={coupon.crownPlan} size="sm" showLabel />
                    </div>

                    <div
                      className={`pt-3 border-t flex flex-wrap items-center justify-between gap-3 ${
                        !isAvailable
                          ? 'border-slate-200 dark:border-slate-800'
                          : isEnterprise
                          ? 'border-white/15'
                          : 'border-amber-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div
                          className={`text-[11px] font-mono tabular-nums ${
                            !isAvailable
                              ? 'text-slate-500 dark:text-slate-400'
                              : isEnterprise
                              ? 'text-slate-300'
                              : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          Code: <span className="font-bold">{coupon.code}</span>
                        </div>
                        <div
                          className={`text-[11px] ${
                            !isAvailable
                              ? 'text-slate-500 dark:text-slate-400'
                              : isEnterprise
                              ? 'text-slate-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {isAvailable
                            ? `Claimed ${formatShortDate(coupon.claimedAt)}`
                            : `Used ${formatShortDate(coupon.usedAt)}${
                                coupon.expiresAt ? ` · Valid until ${formatShortDate(coupon.expiresAt)}` : ''
                              }`}
                        </div>
                      </div>

                      {isAvailable ? (
                        <button
                          type="button"
                          onClick={() => setConfirmUseCoupon(coupon)}
                          className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition ${
                            isEnterprise
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                              : 'bg-slate-900 dark:bg-amber-500 hover:bg-slate-800 dark:hover:bg-amber-400 text-white dark:text-slate-950'
                          }`}
                        >
                          <Crown className="w-3.5 h-3.5" />
                          <span>Use Coupon</span>
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Used</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* MAIN SECTION 3: INVITED ACCOUNTS & DEVICE/IP VERIFICATION LOG */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-600 dark:text-sky-400" />
              <span>Invited Accounts</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tracks every registration made with your invite code and confirms unique device &amp; IP eligibility.
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {referrals.length} Total
          </div>
        </div>

        {referrals.length === 0 ? (
          <div className="py-8 px-4 text-center text-xs text-slate-500 dark:text-slate-400">
            No one has registered using your invite code yet. Copy your code or invite link above to start earning Achievement rewards.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <th className="py-2.5 px-4">Invited User</th>
                  <th className="py-2.5 px-4">Date Joined</th>
                  <th className="py-2.5 px-4">Verification</th>
                  <th className="py-2.5 px-4">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {referrals.map((ref) => (
                  <tr key={ref.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                      {ref.inviteeName}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {formatShortDate(ref.registeredAt)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {ref.status === 'qualified' ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Verified &amp; Counted</span>
                        </span>
                      ) : ref.status === 'blocked_duplicate' ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-rose-700 dark:text-rose-400">
                          <ShieldAlert className="w-3.5 h-3.5" />
                          <span>Blocked (Duplicate Device/IP)</span>
                        </span>
                      ) : (
                        <span className="text-amber-700 dark:text-amber-400 font-semibold">
                          Pending Login
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-400">
                      {ref.status === 'qualified'
                        ? 'Unique device and IP verified on account login.'
                        : ref.blockReason || 'Waiting for invitee login.'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Confirmation Modal for Activating Crown Coupon */}
      {confirmUseCoupon && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => !usingCouponId && setConfirmUseCoupon(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-500" />
                <span>Activate Crown Coupon</span>
              </h3>
              <button
                type="button"
                disabled={Boolean(usingCouponId)}
                onClick={() => setConfirmUseCoupon(null)}
                aria-label="Close"
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-sm text-slate-700 dark:text-slate-300">
              <p>
                Are you ready to activate <strong className="text-slate-900 dark:text-white">{confirmUseCoupon.title}</strong> now?
              </p>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3.5 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Coupon Code</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white">{confirmUseCoupon.code}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Crown Tier</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{confirmUseCoupon.crownLabel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Free Duration</span>
                  <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                    +{confirmUseCoupon.durationDays} Days Free
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Once activated, this coupon is marked as used and your Crown badge unlocks immediately across the app.
              </p>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50/70 dark:bg-slate-950/40">
              <button
                type="button"
                disabled={Boolean(usingCouponId)}
                onClick={() => setConfirmUseCoupon(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Keep in Card Stock
              </button>
              <button
                type="button"
                disabled={Boolean(usingCouponId)}
                onClick={() => void handleUseCrownCoupon(confirmUseCoupon)}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition disabled:opacity-50"
              >
                {usingCouponId ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Activating...</span>
                  </>
                ) : (
                  <span>Activate Now</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* SHAREABLE PROMO POSTERS & INVITE AD KIT */}
      <PromoAdKitPanel
        referralCode={referralCode}
        authToken={authToken}
        userName={currentUser.name}
        isAdmin={currentUser.role === 'admin'}
        compact
      />
    </div>
  );
};
