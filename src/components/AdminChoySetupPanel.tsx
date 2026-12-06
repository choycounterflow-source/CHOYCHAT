import React, { useEffect, useState } from 'react';
import {
  Banknote,
  BookOpen,
  Bot,
  CheckCircle2,
  Coins,
  CreditCard,
  Crown,
  FileCheck2,
  Gift,
  Loader2,
  Mail,
  MessageSquare,
  Plus,
  Power,
  QrCode,
  RefreshCw,
  Save,
  Settings2,
  ShoppingBag,
  Sliders,
  Sparkles,
  Tag,
  Trash2,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
  Gamepad2,
  Ticket,
  Trophy,
} from 'lucide-react';
import type { UserDashboardData } from './UserDashboardPanels';

export interface ChoyPromoItem {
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

export interface ChoyFeatureToggles {
  marketplace: boolean;
  choyStore: boolean;
  wallet: boolean;
  choyWallet: boolean;
  choyPro: boolean;
  subscription: boolean;
  paymentTerminal: boolean;
  groupchat: boolean;
  messages: boolean;
  choyAi: boolean;
  acknowledgment: boolean;
  rules: boolean;
  invest: boolean;
  loan: boolean;
  games: boolean;
  swertresLive: boolean;
  nbaHub: boolean;
}

export const DEFAULT_FEATURE_TOGGLES: ChoyFeatureToggles = {
  marketplace: true,
  choyStore: true,
  wallet: true,
  choyWallet: true,
  choyPro: true,
  subscription: true,
  paymentTerminal: true,
  groupchat: true,
  messages: true,
  choyAi: true,
  acknowledgment: true,
  rules: true,
  invest: true,
  loan: true,
  games: true,
  swertresLive: true,
  nbaHub: true,
};

export interface ChoyProgramsConfig {
  choyPro: {
    enabled: boolean;
    starterPhp?: number;
    starterChoy?: number;
    monthlyPhp: number;
    monthlyChoy: number;
    annualPhp: number;
    annualChoy: number;
    vipPhp: number;
    vipChoy: number;
    tagline: string;
    perks: string[];
  };
  choyWallet: {
    conversionRate: number;
    minConvertPhp: number;
    maxConvertPhp: number;
    allowConvert: boolean;
    allowTransfers: boolean;
    topUpInstructions: string;
  };
  promos: ChoyPromoItem[];
  featureToggles?: ChoyFeatureToggles;
  otpSettings?: {
    semaphoreRequired: boolean;
    allowEmailOtpFallback: boolean;
    allowPinBiometricFallback: boolean;
  };
  updatedAt: string;
}

export const DEFAULT_CLIENT_CHOY_PROGRAMS_CONFIG: ChoyProgramsConfig = {
  choyPro: {
    enabled: true,
    starterPhp: 99,
    starterChoy: 990,
    monthlyPhp: 199,
    monthlyChoy: 1990,
    annualPhp: 1499,
    annualChoy: 14990,
    vipPhp: 299,
    vipChoy: 2990,
    tagline: 'Unlock Pro member badge, priority features & exclusive Choy perks',
    perks: [
      'Verified Choy Pro Crown Badge beside your Created Name (Public Show)',
      'Priority Choy AI Assistant & GitHub Intelligence access',
      'HD Video Calls with Custom Video Backgrounds & Screen Share',
      'Priority Groupchat & Newsfeed Spotlight highlights',
      'Exclusive Choy Promo discounts in Food Store & Marketplace',
    ],
  },
  choyWallet: {
    conversionRate: 10,
    minConvertPhp: 10,
    maxConvertPhp: 50000,
    allowConvert: true,
    allowTransfers: true,
    topUpInstructions: 'Top up your Cash Wallet or message Admin for verified CHOY Coin top-ups.',
  },
  promos: [],
  featureToggles: { ...DEFAULT_FEATURE_TOGGLES },
  otpSettings: {
    semaphoreRequired: true,
    allowEmailOtpFallback: true,
    allowPinBiometricFallback: true,
  },
  updatedAt: '',
};

export type AdminChoySetupTab = 'feature_toggles' | 'choy_pro' | 'choy_promo' | 'choy_wallet' | 'betting_monitor';

interface AdminChoySetupPanelProps {
  config: ChoyProgramsConfig;
  authToken?: string | null;
  initialTab?: AdminChoySetupTab;
  members: Array<{ id: string; name: string; phone?: string; role?: 'admin' | 'member' }>;
  onConfigSaved: (next: ChoyProgramsConfig) => void;
  onOwnDashboardUpdated?: (next: UserDashboardData) => void;
  onNavigateTab?: (tab: 'choy_pro' | 'subscription' | 'choy_wallet' | 'marketplace') => void;
}

const FEATURE_TOGGLE_CATALOG: Array<{
  key: keyof ChoyFeatureToggles;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    key: 'marketplace',
    label: 'Food Store & Marketplace',
    description: 'Food, Groceries, Medicines, and Appliances ordering store',
    icon: ShoppingBag,
  },
  {
    key: 'choyStore',
    label: 'CHOY STORE',
    description: 'Redeem Choy Coins for vouchers, mobile load, merch, treats, and VIP passes',
    icon: Gift,
  },
  {
    key: 'wallet',
    label: 'Choy Wallet',
    description: 'PHP Choy Wallet balance, cash-in, cash-out, and transfers',
    icon: Wallet,
  },
  {
    key: 'choyWallet',
    label: 'Choy Coins',
    description: 'Choy Coins balance, conversion, rewards, and coin transfers',
    icon: Coins,
  },
  {
    key: 'choyPro',
    label: 'Choy Pro',
    description: 'Choy Pro membership perks and Pro badge upgrades',
    icon: Crown,
  },
  {
    key: 'subscription',
    label: 'Subscription',
    description: 'Monthly, annual, and VIP subscription plans',
    icon: CreditCard,
  },
  {
    key: 'invest',
    label: 'Invest',
    description: 'Investment products dashboard with 5% daily simple interest for 30 days & live per-minute earnings',
    icon: TrendingUp,
  },
  {
    key: 'loan',
    label: 'Loan',
    description: 'Community Loan application with 2% interest per 5 days (30–60 days; 3% per 5 days past 30 days), Valid ID & Emergency Contacts',
    icon: Banknote,
  },
  {
    key: 'games',
    label: 'Games Hub',
    description: 'Arcade mini-games (Tic-Tac-Toe, Spinner, Reflex, Trivia)',
    icon: Gamepad2,
  },
  {
    key: 'swertresLive',
    label: 'Swertres Live',
    description: 'Swertres live 3-digit betting (1 peso win 400)',
    icon: Ticket,
  },
  {
    key: 'nbaHub',
    label: 'NBA Live & Team Topup',
    description: 'Live NBA scores, win probability, & team fan topups',
    icon: Trophy,
  },
  {
    key: 'paymentTerminal',
    label: 'Payment Terminal',
    description: 'Online POS Terminal (GCash, Maya, QRPh, Bank, Card)',
    icon: QrCode,
  },
  {
    key: 'groupchat',
    label: 'Groupchat',
    description: 'Group chat rooms and group video calls',
    icon: Users,
  },
  {
    key: 'messages',
    label: 'Message',
    description: 'Direct messaging and 1-on-1 calls',
    icon: MessageSquare,
  },
  {
    key: 'choyAi',
    label: 'Choy AI',
    description: 'Choy AI assistant panel',
    icon: Bot,
  },
  {
    key: 'acknowledgment',
    label: 'Acknowledgement',
    description: 'Member acknowledgement and agreement screen',
    icon: FileCheck2,
  },
  {
    key: 'rules',
    label: 'Rules and regulations',
    description: 'Community guidelines and terms screen',
    icon: BookOpen,
  },
];

export const AdminChoySetupPanel: React.FC<AdminChoySetupPanelProps> = ({
  config,
  authToken,
  initialTab = 'feature_toggles',
  members,
  onConfigSaved,
  onOwnDashboardUpdated,
  onNavigateTab,
}) => {
  const [subTab, setSubTab] = useState<AdminChoySetupTab>(initialTab);
  const [draft, setDraft] = useState<ChoyProgramsConfig>(config);
  const [perksText, setPerksText] = useState<string>(config.choyPro.perks.join('\n'));
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // New / Edit Promo Draft
  const [promoCode, setPromoCode] = useState('');
  const [promoTitle, setPromoTitle] = useState('');
  const [promoDesc, setPromoDesc] = useState('');
  const [promoDiscountType, setPromoDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [promoDiscountValue, setPromoDiscountValue] = useState('10');
  const [promoAppliesTo, setPromoAppliesTo] = useState<'all' | 'marketplace' | 'subscription'>('all');
  const [promoMinSpend, setPromoMinSpend] = useState('0');
  const [promoExpiresAt, setPromoExpiresAt] = useState('');

  // Admin Member Top-Up / Adjust State
  const [topupMemberId, setTopupMemberId] = useState('');
  const [topupWalletType, setTopupWalletType] = useState<'choy_wallet' | 'wallet'>('choy_wallet');
  const [topupMode, setTopupMode] = useState<'credit' | 'debit'>('credit');
  const [topupAmount, setTopupAmount] = useState('100');
  const [topupNote, setTopupNote] = useState('');
  const [topupBusy, setTopupBusy] = useState(false);

  // All User Balances & Bulk Zero-Reset Audit State
  const [memberBalances, setMemberBalances] = useState<
    Array<{
      id: string;
      name: string;
      phone: string;
      role: 'admin' | 'member';
      status: string;
      walletBalance: number;
      choyWalletBalance: number;
      updatedAt: string;
    }>
  >([]);
  const [balanceSummary, setBalanceSummary] = useState<{
    totalUsers: number;
    totalChoyCoins: number;
    totalWalletPhp: number;
    nonZeroCoinUsers: number;
    nonZeroWalletUsers: number;
  }>({
    totalUsers: 0,
    totalChoyCoins: 0,
    totalWalletPhp: 0,
    nonZeroCoinUsers: 0,
    nonZeroWalletUsers: 0,
  });
  const [loadingBalances, setLoadingBalances] = useState(false);
  const [resetAllBusy, setResetAllBusy] = useState(false);
  const [confirmResetMode, setConfirmResetMode] = useState<null | 'coins_only' | 'all_balances'>(null);

  useEffect(() => {
    setSubTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setDraft({
      ...DEFAULT_CLIENT_CHOY_PROGRAMS_CONFIG,
      ...config,
      choyPro: {
        ...DEFAULT_CLIENT_CHOY_PROGRAMS_CONFIG.choyPro,
        ...(config?.choyPro || {}),
      },
      choyWallet: {
        ...DEFAULT_CLIENT_CHOY_PROGRAMS_CONFIG.choyWallet,
        ...(config?.choyWallet || {}),
      },
      otpSettings: {
        ...DEFAULT_CLIENT_CHOY_PROGRAMS_CONFIG.otpSettings!,
        ...(config?.otpSettings || {}),
      },
    });
    setPerksText((config?.choyPro?.perks || DEFAULT_CLIENT_CHOY_PROGRAMS_CONFIG.choyPro.perks).join('\n'));
  }, [config]);

  const getAuthHeaders = (): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (authToken) h.Authorization = `Bearer ${authToken}`;
    return h;
  };

  const fetchMemberBalances = async () => {
    setLoadingBalances(true);
    try {
      const res = await fetch('/api/choy/admin/member-balances', {
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.members)) {
        setMemberBalances(data.members);
        if (data.summary) setBalanceSummary(data.summary);
      }
    } catch {
      // ignore transient load failure
    } finally {
      setLoadingBalances(false);
    }
  };

  const [otpDiag, setOtpDiag] = useState<{
    loading: boolean;
    semaphoreConfigured: boolean;
    emailConfigured: boolean;
    emailProvider: string;
    warning: string | null;
    emailWarning: string | null;
  }>({
    loading: false,
    semaphoreConfigured: false,
    emailConfigured: false,
    emailProvider: 'none',
    warning: null,
    emailWarning: null,
  });
  const [testEmailAddress, setTestEmailAddress] = useState('');
  const [testEmailBusy, setTestEmailBusy] = useState(false);
  const [testEmailResult, setTestEmailResult] = useState<{ ok: boolean; text: string } | null>(null);

  const fetchOtpDiagnostics = async () => {
    setOtpDiag((prev) => ({ ...prev, loading: true }));
    try {
      const res = await fetch('/api/otp/status?probe=1', {
        headers: getAuthHeaders(),
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      setOtpDiag({
        loading: false,
        semaphoreConfigured: Boolean(data?.semaphoreConfigured),
        emailConfigured: Boolean(data?.emailConfigured),
        emailProvider: typeof data?.emailProvider === 'string' ? data.emailProvider : 'none',
        warning: typeof data?.warning === 'string' ? data.warning : null,
        emailWarning: typeof data?.emailWarning === 'string' ? data.emailWarning : null,
      });
      if (typeof data?.defaultEmail === 'string' && data.defaultEmail) {
        setTestEmailAddress((prev) => prev || data.defaultEmail);
      }
    } catch {
      setOtpDiag((prev) => ({ ...prev, loading: false }));
    }
  };

  const handleSendTestEmailOtp = async () => {
    const email = testEmailAddress.trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      setTestEmailResult({ ok: false, text: 'Enter a valid email address first (e.g., choyjiez07@gmail.com).' });
      return;
    }
    setTestEmailBusy(true);
    setTestEmailResult(null);
    try {
      const res = await fetch('/api/admin/otp/test-email', {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'X-Requested-With': 'XMLHttpRequest',
        },
        credentials: 'include',
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `Test failed (HTTP ${res.status}).`);
      }
      setTestEmailResult({
        ok: true,
        text: `Test 6-digit OTP email sent via ${String(data.provider || 'email').toUpperCase()} to ${data.maskedTarget || email}. Check Inbox / Spam.`,
      });
    } catch (err: unknown) {
      setTestEmailResult({
        ok: false,
        text: err instanceof Error ? err.message : 'Failed to send test Email OTP.',
      });
    } finally {
      setTestEmailBusy(false);
    }
  };

  useEffect(() => {
    if (subTab === 'choy_wallet') {
      void fetchMemberBalances();
    } else if (subTab === 'feature_toggles') {
      void fetchOtpDiagnostics();
    }
  }, [subTab, authToken]);

  const currentToggles: ChoyFeatureToggles = {
    ...DEFAULT_FEATURE_TOGGLES,
    ...(draft.featureToggles || {}),
  };

  const persistConfig = async (nextConfig: ChoyProgramsConfig, successLabel: string) => {
    setSaving(true);
    setErrorMsg(null);
    setNotice(null);
    try {
      const res = await fetch('/api/choy/programs-config', {
        method: 'PUT',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify(nextConfig),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save Admin setup.');
      }
      if (data.choyProgramsConfig) {
        setDraft(data.choyProgramsConfig);
        setPerksText(data.choyProgramsConfig.choyPro.perks.join('\n'));
        onConfigSaved(data.choyProgramsConfig);
      }
      setNotice(successLabel);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save setup.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFeature = async (key: keyof ChoyFeatureToggles, label: string) => {
    const nextValue = !currentToggles[key];
    const nextToggles: ChoyFeatureToggles = {
      ...currentToggles,
      [key]: nextValue,
    };
    const nextConfig: ChoyProgramsConfig = {
      ...draft,
      featureToggles: nextToggles,
    };
    setDraft(nextConfig);
    await persistConfig(
      nextConfig,
      nextValue
        ? `${label} is now ENABLED for all users.`
        : `${label} is now DISABLED — users will see "Coming Soon" on their dashboard.`
    );
  };

  const handleSetAllFeatures = async (enabled: boolean) => {
    const nextToggles: ChoyFeatureToggles = {
      marketplace: enabled,
      wallet: enabled,
      choyWallet: enabled,
      choyStore: enabled,
      choyPro: enabled,
      subscription: enabled,
      paymentTerminal: enabled,
      groupchat: enabled,
      messages: enabled,
      choyAi: enabled,
      acknowledgment: enabled,
      rules: enabled,
      invest: enabled,
      loan: enabled,
      games: enabled,
      swertresLive: enabled,
      nbaHub: enabled,
    };
    const nextConfig: ChoyProgramsConfig = {
      ...draft,
      featureToggles: nextToggles,
    };
    setDraft(nextConfig);
    await persistConfig(
      nextConfig,
      enabled
        ? 'All features are now ENABLED for users.'
        : 'All features set to DISABLED (Coming Soon) for users.'
    );
  };

  const currentOtpSettings = {
    semaphoreRequired: draft.otpSettings?.semaphoreRequired !== false,
    allowEmailOtpFallback: draft.otpSettings?.allowEmailOtpFallback !== false,
    allowPinBiometricFallback: draft.otpSettings?.allowPinBiometricFallback !== false,
  };

  const handleToggleOtpSetting = async (
    key: 'semaphoreRequired' | 'allowEmailOtpFallback' | 'allowPinBiometricFallback',
    label: string
  ) => {
    const nextValue = !currentOtpSettings[key];
    const nextOtp = {
      ...currentOtpSettings,
      [key]: nextValue,
    };
    const nextConfig: ChoyProgramsConfig = {
      ...draft,
      otpSettings: nextOtp,
    };
    setDraft(nextConfig);
    await persistConfig(
      nextConfig,
      `${label} is now ${nextValue ? 'ENABLED' : 'DISABLED'}.`
    );
  };

  const handleSaveProSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPerks = perksText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const nextConfig: ChoyProgramsConfig = {
      ...draft,
      choyPro: {
        ...draft.choyPro,
        perks: cleanedPerks.length > 0 ? cleanedPerks : draft.choyPro.perks,
      },
    };
    await persistConfig(nextConfig, 'Choy Pro Subscription setup saved & synced live!');
  };

  const handleSaveWalletSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistConfig(draft, 'Choy Coins & Wallet setup saved & synced live!');
  };

  const handleAddPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = promoCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (!cleanCode) {
      setErrorMsg('Enter a promo code using letters or numbers (e.g. CHOY20).');
      return;
    }
    if (draft.promos.some((p) => String(p.code || '').toUpperCase() === cleanCode)) {
      setErrorMsg(`Promo code "${cleanCode}" already exists.`);
      return;
    }
    const newPromo: ChoyPromoItem = {
      id: `promo_${Date.now().toString(36)}`,
      code: cleanCode,
      title: promoTitle.trim() || `${cleanCode} Special Promo`,
      description: promoDesc.trim(),
      discountType: promoDiscountType,
      discountValue: Math.max(1, Number(promoDiscountValue) || 10),
      appliesTo: promoAppliesTo,
      minSpend: Math.max(0, Number(promoMinSpend) || 0),
      active: true,
      expiresAt: promoExpiresAt.trim() || undefined,
    };
    const nextConfig: ChoyProgramsConfig = {
      ...draft,
      promos: [newPromo, ...draft.promos],
    };
    await persistConfig(nextConfig, `Choy Promo "${cleanCode}" added & activated!`);
    setPromoCode('');
    setPromoTitle('');
    setPromoDesc('');
    setPromoDiscountValue('10');
    setPromoMinSpend('0');
    setPromoExpiresAt('');
  };

  const handleTogglePromo = async (promoId: string) => {
    const nextPromos = draft.promos.map((p) => (p.id === promoId ? { ...p, active: !p.active } : p));
    await persistConfig({ ...draft, promos: nextPromos }, 'Promo status updated.');
  };

  const handleDeletePromo = async (promoId: string) => {
    const nextPromos = draft.promos.filter((p) => p.id !== promoId);
    await persistConfig({ ...draft, promos: nextPromos }, 'Promo removed.');
  };

  const handleAdminMemberTopup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setNotice(null);
    if (!topupMemberId) {
      setErrorMsg('Select a member to credit or adjust.');
      return;
    }
    const amt = Number(topupAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setErrorMsg('Enter a valid amount greater than 0.');
      return;
    }
    try {
      setTopupBusy(true);
      const res = await fetch('/api/choy/admin/wallet-topup', {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          targetUserId: topupMemberId,
          walletType: topupWalletType,
          mode: topupMode,
          amount: amt,
          note: topupNote.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update member wallet.');
      }
      if (data.userDashboard) {
        onOwnDashboardUpdated?.(data.userDashboard);
      }
      const unitLabel = topupWalletType === 'choy_wallet' ? `${amt} CHOY` : `₱${amt.toFixed(2)}`;
      setNotice(
        `${topupMode === 'credit' ? 'Credited' : 'Deducted'} ${unitLabel} ${
          topupMode === 'credit' ? 'to' : 'from'
        } ${data.targetUserName || 'member'}'s ${topupWalletType === 'choy_wallet' ? 'Choy Coins' : 'Choy Wallet'}.`
      );
      setTopupNote('');
      void fetchMemberBalances();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Wallet update failed.');
    } finally {
      setTopupBusy(false);
    }
  };

  const handleResetAllUserCoins = async (includeCashWallet: boolean) => {
    setErrorMsg(null);
    setNotice(null);
    setResetAllBusy(true);
    try {
      const res = await fetch('/api/choy/admin/reset-all-coins', {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({ includeCashWallet }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to reset all user balances.');
      }
      if (data.userDashboard) {
        onOwnDashboardUpdated?.(data.userDashboard);
      }
      try {
        const keysToReset: string[] = [];
        for (let i = 0; i < localStorage.length; i += 1) {
          const k = localStorage.key(i);
          if (k && k.startsWith('choy_user_coins_')) keysToReset.push(k);
        }
        keysToReset.forEach((k) => localStorage.setItem(k, '0'));
        window.dispatchEvent(new Event('choy:reset-local-coins'));
      } catch {
        // ignore storage errors
      }
      setNotice(
        includeCashWallet
          ? `Reset ${data.affectedUsers || 0} account(s) to 0 CHOY and ₱0.00 (cleared ${Number(data.totalChoyCleared || 0).toLocaleString()} CHOY and ₱${Number(data.totalWalletCleared || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}).`
          : `Reset ${data.affectedUsers || 0} account(s) to 0 CHOY (cleared ${Number(data.totalChoyCleared || 0).toLocaleString()} CHOY).`
      );
      setConfirmResetMode(null);
      await fetchMemberBalances();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to reset balances.');
    } finally {
      setResetAllBusy(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Header Banner */}
      <div className="bg-white dark:bg-emerald-900/60 border border-indigo-200 dark:border-indigo-700/60 rounded-2xl p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow">
            <Settings2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
              Admin Set Up Console
            </div>
            <h2 className="text-lg font-black text-emerald-950 dark:text-white">
              Choy Pro Subscription · Choy Promo · Choy Coins &amp; Wallet
            </h2>
            <p className="text-xs text-emerald-700 dark:text-emerald-300">
              Configure live subscription pricing, promo codes, wallet conversion rates, and member CHOY top-ups.
            </p>
          </div>
        </div>
        {onNavigateTab && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigateTab('choy_pro')}
              className="px-3 py-1.5 rounded-xl bg-amber-100 dark:bg-amber-950 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs font-bold"
            >
              View Choy Pro
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('choy_wallet')}
              className="px-3 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 text-xs font-bold"
            >
              View Choy Coins
            </button>
          </div>
        )}
      </div>

      {/* Sub-Navigation Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => {
            setSubTab('feature_toggles');
            setErrorMsg(null);
            setNotice(null);
          }}
          className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition ${
            subTab === 'feature_toggles'
              ? 'bg-[#FF5A1F] text-white border-[#FF5A1F] shadow-sm'
              : 'bg-white dark:bg-emerald-900/60 border-emerald-200 dark:border-emerald-700/60 text-emerald-950 dark:text-white hover:border-[#FF5A1F]'
          }`}
        >
          <Power className={`w-5 h-5 shrink-0 ${subTab === 'feature_toggles' ? 'text-white' : 'text-[#FF5A1F]'}`} />
          <div className="min-w-0">
            <div className="text-xs font-black">Enable / Disable</div>
            <div className={`text-[11px] truncate ${subTab === 'feature_toggles' ? 'text-white/90' : 'text-emerald-700 dark:text-emerald-300'}`}>
              {Object.values(currentToggles).filter(Boolean).length}/{Object.values(currentToggles).length} Active
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setSubTab('choy_pro');
            setErrorMsg(null);
            setNotice(null);
          }}
          className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition ${
            subTab === 'choy_pro'
              ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
              : 'bg-white dark:bg-emerald-900/60 border-emerald-200 dark:border-emerald-700/60 text-emerald-950 dark:text-white hover:border-indigo-400'
          }`}
        >
          <Crown className={`w-5 h-5 shrink-0 ${subTab === 'choy_pro' ? 'text-amber-300' : 'text-amber-500'}`} />
          <div className="min-w-0">
            <div className="text-xs font-black">Choy Pro Subscription</div>
            <div className={`text-[11px] truncate ${subTab === 'choy_pro' ? 'text-indigo-100' : 'text-emerald-700 dark:text-emerald-300'}`}>
              ₱{draft.choyPro.monthlyPhp}/mo · {draft.choyPro.monthlyChoy} CHOY
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setSubTab('choy_promo');
            setErrorMsg(null);
            setNotice(null);
          }}
          className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition ${
            subTab === 'choy_promo'
              ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
              : 'bg-white dark:bg-emerald-900/60 border-emerald-200 dark:border-emerald-700/60 text-emerald-950 dark:text-white hover:border-indigo-400'
          }`}
        >
          <Tag className={`w-5 h-5 shrink-0 ${subTab === 'choy_promo' ? 'text-orange-300' : 'text-orange-500'}`} />
          <div className="min-w-0">
            <div className="text-xs font-black">Choy Promo</div>
            <div className={`text-[11px] truncate ${subTab === 'choy_promo' ? 'text-indigo-100' : 'text-emerald-700 dark:text-emerald-300'}`}>
              {draft.promos.filter((p) => p.active).length} active · {draft.promos.length} total
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setSubTab('choy_wallet');
            setErrorMsg(null);
            setNotice(null);
          }}
          className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition ${
            subTab === 'choy_wallet'
              ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
              : 'bg-white dark:bg-emerald-900/60 border-emerald-200 dark:border-emerald-700/60 text-emerald-950 dark:text-white hover:border-indigo-400'
          }`}
        >
          <Coins className={`w-5 h-5 shrink-0 ${subTab === 'choy_wallet' ? 'text-amber-300' : 'text-amber-500'}`} />
          <div className="min-w-0">
            <div className="text-xs font-black">Choy Coins &amp; Wallet</div>
            <div className={`text-[11px] truncate ${subTab === 'choy_wallet' ? 'text-indigo-100' : 'text-emerald-700 dark:text-emerald-300'}`}>
              ₱1 = {draft.choyWallet.conversionRate} CHOY · Top-Up Tool
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setSubTab('betting_monitor');
            setErrorMsg(null);
            setNotice(null);
          }}
          className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition ${
            subTab === 'betting_monitor'
              ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm'
              : 'bg-white dark:bg-emerald-900/60 border-emerald-200 dark:border-emerald-700/60 text-emerald-950 dark:text-white hover:border-indigo-400'
          }`}
        >
          <Trophy className={`w-5 h-5 shrink-0 ${subTab === 'betting_monitor' ? 'text-amber-300' : 'text-amber-500'}`} />
          <div className="min-w-0">
            <div className="text-xs font-black">Betting & Winner Monitor</div>
            <div className={`text-[11px] truncate ${subTab === 'betting_monitor' ? 'text-indigo-100' : 'text-emerald-700 dark:text-emerald-300'}`}>
              Monitor bets & declare winners
            </div>
          </div>
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-700 text-xs font-bold text-rose-800 dark:text-rose-200"
        >
          {errorMsg}
        </div>
      )}
      {notice && (
        <div className="p-3 rounded-xl bg-emerald-100 dark:bg-emerald-900/70 border border-emerald-400/70 text-xs font-bold text-emerald-950 dark:text-emerald-100 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
          <span>{notice}</span>
        </div>
      )}

      {/* TAB 0: FEATURE ENABLE / DISABLE (COMING SOON CONTROLS) */}
      {subTab === 'feature_toggles' && (
        <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/60 rounded-2xl p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-200 dark:border-emerald-800 pb-3.5">
            <div>
              <h3 className="text-sm font-black text-emerald-950 dark:text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#FF5A1F]" />
                <span>Feature Enable &amp; Disable Controls</span>
              </h3>
              <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-0.5">
                Turn any module ON or OFF anytime. Disabled features automatically display a <strong>Coming Soon</strong> screen on users&apos; dashboards while Admin keeps full access.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSetAllFeatures(true)}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition disabled:opacity-50"
              >
                Enable All
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSetAllFeatures(false)}
                className="px-3 py-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold transition disabled:opacity-50"
              >
                Disable All
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {FEATURE_TOGGLE_CATALOG.map((item) => {
              const Icon = item.icon;
              const isEnabled = currentToggles[item.key] !== false;
              return (
                <div
                  key={item.key}
                  className={`p-4 rounded-xl border flex items-center justify-between gap-3 transition ${
                    isEnabled
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800'
                      : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800/70'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isEnabled
                          ? 'bg-[#0E4B1D] text-white'
                          : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-black text-emerald-950 dark:text-white truncate">
                          {item.label}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                            isEnabled
                              ? 'bg-emerald-600 text-white'
                              : 'bg-amber-500 text-slate-950'
                          }`}
                        >
                          {isEnabled ? 'Enabled' : 'Coming Soon'}
                        </span>
                      </div>
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-300/90 mt-0.5 leading-snug">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleToggleFeature(item.key, item.label)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 transition disabled:opacity-50 ${
                      isEnabled
                        ? 'bg-rose-600 hover:bg-rose-500 text-white'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    {isEnabled ? 'Disable' : 'Enable'}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-emerald-200 dark:border-emerald-800 space-y-3">
            <div>
              <h4 className="text-xs sm:text-sm font-black text-emerald-950 dark:text-white flex items-center gap-2">
                <Power className="w-4 h-4 text-amber-500" />
                <span>Payment &amp; Subscription Verification Controls (Semaphore OTP ON/OFF &amp; Backups)</span>
              </h4>
              <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">
                Turn Semaphore SMS OTP <strong>OFF</strong> anytime if SMS credits are low or unavailable, or keep Email 6-Digit OTP and Wallet PIN / Biometric (Fingerprint / Face ID) fallbacks enabled so users never get stuck.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                {
                  key: 'semaphoreRequired' as const,
                  label: 'Semaphore SMS OTP Required',
                  desc: 'Require OTP verification before Wallet subscriptions, withdrawals & terminal orders (turn OFF to bypass when SMS is down).',
                },
                {
                  key: 'allowEmailOtpFallback' as const,
                  label: 'Email 6-Digit OTP Backup',
                  desc: 'Allow users to verify using a 6-digit code sent to their email if Semaphore SMS fails.',
                },
                {
                  key: 'allowPinBiometricFallback' as const,
                  label: 'Wallet PIN & Biometric Fallback',
                  desc: 'Allow instant verification using 4–6 digit Wallet PIN or Device Fingerprint / Face ID.',
                },
              ].map((ctrl) => {
                const isOn = currentOtpSettings[ctrl.key];
                return (
                  <div
                    key={ctrl.key}
                    className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 ${
                      isOn
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800'
                        : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800/70'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-emerald-950 dark:text-white">{ctrl.label}</span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                            isOn ? 'bg-emerald-600 text-white' : 'bg-slate-600 text-white'
                          }`}
                        >
                          {isOn ? 'ON' : 'OFF'}
                        </span>
                      </div>
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-300/90 mt-1 leading-snug">
                        {ctrl.desc}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleToggleOtpSetting(ctrl.key, ctrl.label)}
                      className={`w-full py-2 rounded-xl text-xs font-extrabold transition disabled:opacity-50 ${
                        isOn
                          ? 'bg-rose-600 hover:bg-rose-500 text-white'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      }`}
                    >
                      {isOn ? 'Turn OFF' : 'Turn ON'}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Live Email OTP Diagnostic & Test Sender */}
            <div className="p-3.5 rounded-xl bg-sky-50/80 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-black text-sky-950 dark:text-sky-100">
                  <Mail className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>Live Email OTP Status &amp; 1-Click Test</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${
                      otpDiag.emailConfigured && !otpDiag.emailWarning
                        ? 'bg-emerald-600 text-white'
                        : otpDiag.emailConfigured
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-600 text-white'
                    }`}
                  >
                    {otpDiag.loading
                      ? 'Checking...'
                      : otpDiag.emailConfigured
                      ? `Provider: ${String(otpDiag.emailProvider || 'email').toUpperCase()}`
                      : 'Not Configured'}
                  </span>
                  <button
                    type="button"
                    onClick={() => void fetchOtpDiagnostics()}
                    className="p-1 rounded-md bg-sky-200/70 dark:bg-sky-900 hover:bg-sky-300/70 text-sky-900 dark:text-sky-200"
                    title="Recheck live OTP status"
                  >
                    <RefreshCw className={`w-3 h-3 ${otpDiag.loading ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>

              {otpDiag.emailWarning && (
                <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 rounded-lg px-2.5 py-1.5">
                  {otpDiag.emailWarning}
                </div>
              )}
              {otpDiag.warning && (
                <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-lg px-2.5 py-1.5">
                  SMS Notice: {otpDiag.warning}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  value={testEmailAddress}
                  onChange={(e) => setTestEmailAddress(e.target.value)}
                  placeholder="Enter email to test (e.g. choyjiez07@gmail.com)"
                  className="flex-1 min-h-[36px] px-3 py-1.5 rounded-xl bg-white dark:bg-emerald-950 border border-sky-300 dark:border-sky-700 text-xs font-mono text-emerald-950 dark:text-white"
                />
                <button
                  type="button"
                  disabled={testEmailBusy || !otpDiag.emailConfigured}
                  onClick={() => void handleSendTestEmailOtp()}
                  className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
                >
                  {testEmailBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
                  <span>Send Test Email OTP</span>
                </button>
              </div>

              {testEmailResult && (
                <div
                  className={`text-[11px] font-bold rounded-lg px-2.5 py-1.5 border ${
                    testEmailResult.ok
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                      : 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200'
                  }`}
                >
                  {testEmailResult.text}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: CHOY PRO SUBSCRIPTION SETUP */}
      {subTab === 'choy_pro' && (
        <form
          onSubmit={handleSaveProSetup}
          className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/60 rounded-2xl p-5 shadow-xs space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-200 dark:border-emerald-800 pb-3">
            <div>
              <h3 className="text-sm font-black text-emerald-950 dark:text-white flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-500" />
                <span>Choy Pro Subscription Pricing &amp; Perks Setup</span>
              </h3>
              <p className="text-xs text-emerald-700 dark:text-emerald-300">
                Changes apply immediately to Choy Pro and Subscription checkout screens.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.choyPro.enabled}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    choyPro: { ...prev.choyPro, enabled: e.target.checked },
                  }))
                }
                className="accent-indigo-600 w-4 h-4"
              />
              <span className="text-xs font-black text-emerald-950 dark:text-white">
                {draft.choyPro.enabled ? 'Subscriptions Open' : 'Subscriptions Paused'}
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-3 py-2">
            <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-200">
              Current Coin Rate: <strong>₱1.00 = {draft.choyWallet.conversionRate} CHOY</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                const r = draft.choyWallet.conversionRate || 10;
                setDraft((prev) => ({
                  ...prev,
                  choyPro: {
                    ...prev.choyPro,
                    starterChoy: Math.round((prev.choyPro.starterPhp ?? 99) * r),
                    monthlyChoy: Math.round(prev.choyPro.monthlyPhp * r),
                    vipChoy: Math.round(prev.choyPro.vipPhp * r),
                    annualChoy: Math.round(prev.choyPro.annualPhp * r),
                  },
                }));
              }}
              className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black transition"
            >
              Sync CHOY Prices to Rate (₱1 = {draft.choyWallet.conversionRate} CHOY)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Starter Plan */}
            <div className="p-4 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 space-y-2.5">
              <div className="text-xs font-black text-sky-900 dark:text-sky-200 uppercase">Starter Plan</div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">Cash Wallet Price (₱)</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={draft.choyPro.starterPhp ?? 99}
                  onChange={(e) => {
                    const php = Number(e.target.value) || 0;
                    const rate = draft.choyWallet.conversionRate || 10;
                    setDraft((prev) => ({
                      ...prev,
                      choyPro: { ...prev.choyPro, starterPhp: php, starterChoy: Math.round(php * rate) },
                    }));
                  }}
                  className="w-full p-2 rounded-xl bg-white dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-mono font-bold text-emerald-950 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">Choy Wallet Price (CHOY)</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={draft.choyPro.starterChoy ?? 990}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      choyPro: { ...prev.choyPro, starterChoy: Number(e.target.value) || 0 },
                    }))
                  }
                  className="w-full p-2 rounded-xl bg-white dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-mono font-bold text-emerald-950 dark:text-white"
                />
              </div>
            </div>

            {/* Pro Plan */}
            <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-2.5">
              <div className="text-xs font-black text-amber-900 dark:text-amber-200 uppercase">Pro Plan</div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">Cash Wallet Price (₱)</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={draft.choyPro.monthlyPhp}
                  onChange={(e) => {
                    const php = Number(e.target.value) || 0;
                    const rate = draft.choyWallet.conversionRate || 10;
                    setDraft((prev) => ({
                      ...prev,
                      choyPro: { ...prev.choyPro, monthlyPhp: php, monthlyChoy: Math.round(php * rate) },
                    }));
                  }}
                  className="w-full p-2 rounded-xl bg-white dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-mono font-bold text-emerald-950 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">Choy Wallet Price (CHOY)</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={draft.choyPro.monthlyChoy}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      choyPro: { ...prev.choyPro, monthlyChoy: Number(e.target.value) || 0 },
                    }))
                  }
                  className="w-full p-2 rounded-xl bg-white dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-mono font-bold text-emerald-950 dark:text-white"
                />
              </div>
            </div>

            {/* Enterprise Plan */}
            <div className="p-4 rounded-xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800 space-y-2.5">
              <div className="text-xs font-black text-violet-900 dark:text-violet-200 uppercase">Enterprise Plan</div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">Cash Wallet Price (₱)</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={draft.choyPro.vipPhp}
                  onChange={(e) => {
                    const php = Number(e.target.value) || 0;
                    const rate = draft.choyWallet.conversionRate || 10;
                    setDraft((prev) => ({
                      ...prev,
                      choyPro: { ...prev.choyPro, vipPhp: php, vipChoy: Math.round(php * rate) },
                    }));
                  }}
                  className="w-full p-2 rounded-xl bg-white dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-mono font-bold text-emerald-950 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">Choy Wallet Price (CHOY)</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={draft.choyPro.vipChoy}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      choyPro: { ...prev.choyPro, vipChoy: Number(e.target.value) || 0 },
                    }))
                  }
                  className="w-full p-2 rounded-xl bg-white dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-mono font-bold text-emerald-950 dark:text-white"
                />
              </div>
            </div>

            {/* Annual Plan */}
            <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 space-y-2.5">
              <div className="text-xs font-black text-emerald-900 dark:text-emerald-200 uppercase">Pro Annual</div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">Cash Wallet Price (₱)</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={draft.choyPro.annualPhp}
                  onChange={(e) => {
                    const php = Number(e.target.value) || 0;
                    const rate = draft.choyWallet.conversionRate || 10;
                    setDraft((prev) => ({
                      ...prev,
                      choyPro: { ...prev.choyPro, annualPhp: php, annualChoy: Math.round(php * rate) },
                    }));
                  }}
                  className="w-full p-2 rounded-xl bg-white dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-mono font-bold text-emerald-950 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">Choy Wallet Price (CHOY)</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={draft.choyPro.annualChoy}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      choyPro: { ...prev.choyPro, annualChoy: Number(e.target.value) || 0 },
                    }))
                  }
                  className="w-full p-2 rounded-xl bg-white dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-mono font-bold text-emerald-950 dark:text-white"
                />
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-emerald-900 dark:text-emerald-200">Choy Pro Tagline</label>
            <input
              type="text"
              value={draft.choyPro.tagline}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  choyPro: { ...prev.choyPro, tagline: e.target.value },
                }))
              }
              className="w-full p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs text-emerald-950 dark:text-white"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
              Choy Pro Benefits (one perk per line)
            </label>
            <textarea
              rows={5}
              value={perksText}
              onChange={(e) => setPerksText(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs text-emerald-950 dark:text-white"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black inline-flex items-center gap-2 shadow transition disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Save Choy Pro Setup</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: CHOY PROMO SETUP */}
      {subTab === 'choy_promo' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddPromo}
            className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/60 rounded-2xl p-5 shadow-xs space-y-4"
          >
            <div>
              <h3 className="text-sm font-black text-emerald-950 dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-orange-500" />
                <span>Create New Choy Promo</span>
              </h3>
              <p className="text-xs text-emerald-700 dark:text-emerald-300">
                Promos automatically appear for members and can be redeemed in Marketplace checkout, Choy Pro, or Subscriptions.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">Promo Code</label>
                <input
                  type="text"
                  required
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  placeholder="e.g. CHOY20"
                  className="w-full p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-mono font-bold uppercase text-emerald-950 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">Promo Title</label>
                <input
                  type="text"
                  required
                  value={promoTitle}
                  onChange={(e) => setPromoTitle(e.target.value)}
                  placeholder="e.g. Weekend 20% Off Food"
                  className="w-full p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs text-emerald-950 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">Applies To</label>
                <select
                  value={promoAppliesTo}
                  onChange={(e) => setPromoAppliesTo(e.target.value as 'all' | 'marketplace' | 'subscription')}
                  className="w-full p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-950 dark:text-white"
                >
                  <option value="all">All (Store + Subscriptions)</option>
                  <option value="marketplace">Food Store &amp; Marketplace Only</option>
                  <option value="subscription">Choy Pro &amp; Subscriptions Only</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">Discount Type</label>
                <select
                  value={promoDiscountType}
                  onChange={(e) => setPromoDiscountType(e.target.value as 'percent' | 'fixed')}
                  className="w-full p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-950 dark:text-white"
                >
                  <option value="percent">Percentage (% Off)</option>
                  <option value="fixed">Fixed Amount (₱ / CHOY Off)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">
                  Discount Value ({promoDiscountType === 'percent' ? '%' : '₱ / CHOY'})
                </label>
                <input
                  type="number"
                  min="1"
                  max={promoDiscountType === 'percent' ? '95' : '100000'}
                  required
                  value={promoDiscountValue}
                  onChange={(e) => setPromoDiscountValue(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-mono font-bold text-emerald-950 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">Minimum Spend (0 = None)</label>
                <input
                  type="number"
                  min="0"
                  value={promoMinSpend}
                  onChange={(e) => setPromoMinSpend(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-mono text-emerald-950 dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">Description / Mechanics</label>
                <input
                  type="text"
                  value={promoDesc}
                  onChange={(e) => setPromoDesc(e.target.value)}
                  placeholder="e.g. Valid for all orders above ₱200"
                  className="w-full p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs text-emerald-950 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">Expiry Date (Optional)</label>
                <input
                  type="date"
                  value={promoExpiresAt}
                  onChange={(e) => setPromoExpiresAt(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs text-emerald-950 dark:text-white"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 shadow transition disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                <span>Add Choy Promo</span>
              </button>
            </div>
          </form>

          {/* Active & Saved Promos List */}
          <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/60 rounded-2xl p-5 shadow-xs space-y-3">
            <h3 className="text-sm font-black text-emerald-950 dark:text-white flex items-center gap-2">
              <Tag className="w-4 h-4 text-orange-500" />
              <span>Configured Choy Promos ({draft.promos.length})</span>
            </h3>
            {draft.promos.length === 0 ? (
              <p className="text-xs text-emerald-700 dark:text-emerald-300">
                No Choy Promos created yet. Add one above to launch discounts!
              </p>
            ) : (
              <div className="space-y-2">
                {draft.promos.map((promo) => (
                  <div
                    key={promo.id}
                    className="p-3.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg bg-orange-500 text-slate-950 font-mono font-black text-xs">
                          {promo.code}
                        </span>
                        <span className="text-xs font-black text-emerald-950 dark:text-white">{promo.title}</span>
                        <span className="px-2 py-0.5 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-200 text-[10px] font-bold uppercase">
                          {promo.discountType === 'percent' ? `${promo.discountValue}% OFF` : `₱${promo.discountValue} OFF`}
                        </span>
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-200/80 dark:bg-emerald-900 text-emerald-900 dark:text-emerald-100 text-[10px] font-bold uppercase">
                          {promo.appliesTo}
                        </span>
                      </div>
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                        {promo.description || 'Active Choy discount promo'}
                        {promo.minSpend > 0 ? ` · Min spend: ₱${promo.minSpend}` : ''}
                        {promo.expiresAt ? ` · Expires: ${promo.expiresAt}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleTogglePromo(promo.id)}
                        className={`px-3 py-1.5 rounded-xl text-[11px] font-black transition ${
                          promo.active
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-slate-300 dark:bg-slate-700 text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {promo.active ? 'Active' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleDeletePromo(promo.id)}
                        className="p-2 rounded-xl bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-200 hover:bg-rose-200 transition"
                        title="Delete Promo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: CHOY WALLET SETUP + ADMIN MEMBER TOP-UP */}
      {subTab === 'choy_wallet' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <form
            onSubmit={handleSaveWalletSetup}
            className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/60 rounded-2xl p-5 shadow-xs space-y-4"
          >
            <h3 className="text-sm font-black text-emerald-950 dark:text-white flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-amber-500" />
              <span>Choy Coins &amp; Wallet Conversion Setup</span>
            </h3>

            <div className="space-y-1">
              <label className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                Conversion Rate (CHOY Coins per ₱1.00)
              </label>
              <input
                type="number"
                min="0.1"
                step="0.1"
                required
                value={draft.choyWallet.conversionRate}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    choyWallet: { ...prev.choyWallet, conversionRate: Number(e.target.value) || 1 },
                  }))
                }
                className="w-full p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-mono font-bold text-emerald-950 dark:text-white"
              />
              <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                Preview: ₱100 = {Math.round(100 * draft.choyWallet.conversionRate * 100) / 100} CHOY Coins
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-emerald-900 dark:text-emerald-200">Min Convert (₱)</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={draft.choyWallet.minConvertPhp}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      choyWallet: { ...prev.choyWallet, minConvertPhp: Number(e.target.value) || 1 },
                    }))
                  }
                  className="w-full p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-mono text-emerald-950 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-emerald-900 dark:text-emerald-200">Max Convert (₱)</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={draft.choyWallet.maxConvertPhp}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      choyWallet: { ...prev.choyWallet, maxConvertPhp: Number(e.target.value) || 1000 },
                    }))
                  }
                  className="w-full p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-mono text-emerald-950 dark:text-white"
                />
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 text-xs font-bold text-emerald-950 dark:text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.choyWallet.allowConvert}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      choyWallet: { ...prev.choyWallet, allowConvert: e.target.checked },
                    }))
                  }
                  className="accent-indigo-600 w-4 h-4"
                />
                <span>Allow Choy Wallet → Choy Coins Conversion</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-bold text-emerald-950 dark:text-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.choyWallet.allowTransfers}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      choyWallet: { ...prev.choyWallet, allowTransfers: e.target.checked },
                    }))
                  }
                  className="accent-indigo-600 w-4 h-4"
                />
                <span>Allow Member-to-Member CHOY Transfers</span>
              </label>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                Top-Up Instructions (shown to members in Choy Coins)
              </label>
              <textarea
                rows={3}
                value={draft.choyWallet.topUpInstructions}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    choyWallet: { ...prev.choyWallet, topUpInstructions: e.target.value },
                  }))
                }
                placeholder="e.g. Send GCash to 09XX-XXX-XXXX and message Admin with receipt..."
                className="w-full p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs text-emerald-950 dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black inline-flex items-center justify-center gap-2 shadow transition disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Save Choy Coins Setup</span>
            </button>
          </form>

          {/* Admin Verified Member Top-Up / Adjustment */}
          <form
            onSubmit={handleAdminMemberTopup}
            className="bg-white dark:bg-emerald-900/60 border border-amber-300 dark:border-amber-700/70 rounded-2xl p-5 shadow-xs space-y-4"
          >
            <div>
              <h3 className="text-sm font-black text-emerald-950 dark:text-white flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-amber-500" />
                <span>Admin Member Top-Up / Adjust Balance</span>
              </h3>
              <p className="text-xs text-emerald-700 dark:text-emerald-300">
                Credit verified Choy Coins top-ups or Choy Wallet loads directly into any member&apos;s account.
              </p>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-emerald-900 dark:text-emerald-200">Select Member</label>
              <select
                required
                value={topupMemberId}
                onChange={(e) => setTopupMemberId(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-950 dark:text-white"
              >
                <option value="">Choose member...</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} {m.role === 'admin' ? '(Admin)' : ''} {m.phone ? `· ${m.phone}` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-emerald-900 dark:text-emerald-200">Target Account</label>
                <select
                  value={topupWalletType}
                  onChange={(e) => setTopupWalletType(e.target.value as 'choy_wallet' | 'wallet')}
                  className="w-full p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-950 dark:text-white"
                >
                  <option value="choy_wallet">Choy Coins (CHOY)</option>
                  <option value="wallet">Choy Wallet (PHP ₱)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-emerald-900 dark:text-emerald-200">Action</label>
                <select
                  value={topupMode}
                  onChange={(e) => setTopupMode(e.target.value as 'credit' | 'debit')}
                  className="w-full p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-950 dark:text-white"
                >
                  <option value="credit">Credit (+ Top Up)</option>
                  <option value="debit">Debit (- Deduct)</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                Amount ({topupWalletType === 'choy_wallet' ? 'CHOY Coins' : 'PHP ₱'})
              </label>
              <input
                type="number"
                min="1"
                step="1"
                required
                value={topupAmount}
                onChange={(e) => setTopupAmount(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-mono font-bold text-emerald-950 dark:text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-emerald-900 dark:text-emerald-200">Reference / Audit Note</label>
              <input
                type="text"
                value={topupNote}
                onChange={(e) => setTopupNote(e.target.value)}
                placeholder="e.g. GCash Ref #849201 Verified Top-Up"
                className="w-full p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs text-emerald-950 dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={topupBusy || !topupMemberId}
              className={`w-full py-2.5 px-4 rounded-xl text-xs font-black inline-flex items-center justify-center gap-2 shadow transition disabled:opacity-50 ${
                topupMode === 'credit'
                  ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                  : 'bg-rose-600 hover:bg-rose-500 text-white'
              }`}
            >
              {topupBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wallet className="w-4 h-4" />}
              <span>
                {topupMode === 'credit' ? 'Credit Member Wallet' : 'Deduct from Member Wallet'}
              </span>
            </button>
          </form>

          {/* All User Balances & Zero-Balance Audit */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700/70 rounded-2xl p-5 shadow-xs space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-600 dark:text-sky-400" />
                  <span>All User Balances &amp; Zero-Balance Audit</span>
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 tabular-nums">
                  {balanceSummary.totalUsers} account(s) · Total CHOY:{' '}
                  <strong className="text-amber-600 dark:text-amber-400">
                    {balanceSummary.totalChoyCoins.toLocaleString()} CHOY
                  </strong>{' '}
                  · Total Cash:{' '}
                  <strong className="text-blue-600 dark:text-sky-400">
                    ₱{balanceSummary.totalWalletPhp.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </strong>{' '}
                  · Daily free coins: <strong>Disabled</strong>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void fetchMemberBalances()}
                  disabled={loadingBalances}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingBalances ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetMode('coins_only')}
                  disabled={resetAllBusy}
                  className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>Zero All Coins (0 CHOY)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetMode('all_balances')}
                  disabled={resetAllBusy}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Zero All Coins &amp; Cash</span>
                </button>
              </div>
            </div>

            {confirmResetMode && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs font-bold text-rose-900 dark:text-rose-200">
                  {confirmResetMode === 'all_balances'
                    ? `Confirm resetting EVERY user's CHOY Coins AND Cash Wallet balance to 0 across all ${balanceSummary.totalUsers} account(s)?`
                    : `Confirm resetting EVERY user's CHOY Coins balance to 0 across all ${balanceSummary.totalUsers} account(s)?`}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmResetMode(null)}
                    disabled={resetAllBusy}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleResetAllUserCoins(confirmResetMode === 'all_balances')}
                    disabled={resetAllBusy}
                    className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-black inline-flex items-center gap-1.5"
                  >
                    {resetAllBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Confirm Zero Reset</span>
                  </button>
                </div>
              </div>
            )}

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="py-2.5 px-3 font-bold">Member</th>
                    <th className="py-2.5 px-3 font-bold">Role</th>
                    <th className="py-2.5 px-3 font-bold text-right">Choy Coins</th>
                    <th className="py-2.5 px-3 font-bold text-right">Choy Wallet</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {memberBalances.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 text-center text-slate-500 dark:text-slate-400">
                        {loadingBalances ? 'Checking all user accounts...' : 'No registered accounts found yet. All new accounts start at 0 CHOY and ₱0.00.'}
                      </td>
                    </tr>
                  ) : (
                    memberBalances.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-2.5 px-3">
                          <div className="font-bold text-slate-900 dark:text-white">{m.name}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{m.phone}</div>
                        </td>
                        <td className="py-2.5 px-3 capitalize text-slate-600 dark:text-slate-300 font-semibold">
                          {m.role}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono font-black tabular-nums ${
                            m.choyWalletBalance > 0
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {m.choyWalletBalance.toLocaleString()} CHOY
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono font-black tabular-nums ${
                            m.walletBalance > 0
                              ? 'text-blue-600 dark:text-sky-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          ₱{m.walletBalance.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: BETTING & WINNER MONITOR */}
      {subTab === 'betting_monitor' && (
        <AdminBettingMonitorTab
          authToken={authToken}
          onOwnDashboardUpdated={onOwnDashboardUpdated}
        />
      )}
    </div>
  );
};

interface AdminBetRecord {
  id: string;
  userId: string;
  userName: string;
  gameType: 'swertres' | 'nba';
  gameId: string;
  gameTitle: string;
  matchup?: string;
  selection: string;
  stake: number;
  adminTong?: number;
  odds: number;
  potentialWin: number;
  status: 'Pending' | 'Won' | 'Lost';
  createdAt: string;
}

interface AdminTongLedgerEntry {
  id: string;
  source: 'NBA' | 'Tong-its' | 'Swertres' | string;
  amount: number;
  stake?: number;
  detail: string;
  createdAt: string;
}

const AdminBettingMonitorTab: React.FC<{
  authToken?: string | null;
  onOwnDashboardUpdated?: (next: UserDashboardData) => void;
}> = ({ authToken, onOwnDashboardUpdated }) => {
  const [bets, setBets] = useState<AdminBetRecord[]>(() => {
    const saved = localStorage.getItem('choy_real_bets');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [];
      }
    }
    return [];
  });
  const [tongLedger, setTongLedger] = useState<AdminTongLedgerEntry[]>(() => {
    const saved = localStorage.getItem('choy_admin_tong_ledger');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [];
      }
    }
    return [];
  });
  const [declareGameType, setDeclareGameType] = useState<'swertres' | 'nba'>('swertres');
  const [declareGameId, setDeclareGameId] = useState('5:00 PM');
  const [winningSelection, setWinningSelection] = useState('7-4-2');
  const [autoPostBanner, setAutoPostBanner] = useState(true);
  const [declaring, setDeclaring] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const reloadData = () => {
    try {
      const savedBets = localStorage.getItem('choy_real_bets');
      if (savedBets) setBets(JSON.parse(savedBets));
    } catch {
      // ignore
    }
    try {
      const savedTong = localStorage.getItem('choy_admin_tong_ledger');
      if (savedTong) setTongLedger(JSON.parse(savedTong));
    } catch {
      // ignore
    }
  };

  // Compute NBA Kalas/Tong (₱2 per ₱100 = 2%) & Tong-its Tong
  const nbaBets = bets.filter((b) => b.gameType === 'nba');
  const swertresBets = bets.filter((b) => b.gameType === 'swertres');

  const nbaTongFromBets = nbaBets.reduce(
    (sum, b) => sum + (typeof b.adminTong === 'number' ? b.adminTong : Math.round(((b.stake * 2) / 100) * 100) / 100),
    0
  );
  const tongitsTong = tongLedger
    .filter((t) => t.source.toLowerCase().includes('tong'))
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const extraLedgerTong = tongLedger
    .filter((t) => !t.source.toLowerCase().includes('tong') && !t.source.toLowerCase().includes('nba'))
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const grandTotalAdminTong = Math.round((nbaTongFromBets + tongitsTong + extraLedgerTong) * 100) / 100;

  // Group NBA bets by team for Team-vs-Team monitoring
  const nbaTeamTotals = React.useMemo(() => {
    const map = new Map<string, { team: string; totalBet: number; bettors: number; kalas: number; matchup: string }>();
    for (const b of nbaBets) {
      const team = b.selection || b.gameTitle;
      const existing = map.get(team) || {
        team,
        totalBet: 0,
        bettors: 0,
        kalas: 0,
        matchup: b.matchup || b.gameTitle,
      };
      const kalas = typeof b.adminTong === 'number' ? b.adminTong : Math.round(((b.stake * 2) / 100) * 100) / 100;
      existing.totalBet += Number(b.stake || 0);
      existing.bettors += 1;
      existing.kalas = Math.round((existing.kalas + kalas) * 100) / 100;
      map.set(team, existing);
    }
    return Array.from(map.values()).sort((a, b) => b.totalBet - a.totalBet);
  }, [nbaBets]);

  // Pre-defined matchups view comparing Team A vs Team B side-by-side
  const nbaMatchupSummary = React.useMemo(() => {
    const matchups = [
      { id: 'lal-gsw', teamA: 'Los Angeles Lakers', teamB: 'Golden State Warriors' },
      { id: 'bos-mia', teamA: 'Boston Celtics', teamB: 'Miami Heat' },
      { id: 'chi-mil', teamA: 'Chicago Bulls', teamB: 'Milwaukee Bucks' },
      { id: 'den-phx', teamA: 'Denver Nuggets', teamB: 'Phoenix Suns' },
    ];
    return matchups.map((m) => {
      const aBets = nbaBets.filter((b) => b.selection.toLowerCase().includes(m.teamA.toLowerCase()));
      const bBets = nbaBets.filter((b) => b.selection.toLowerCase().includes(m.teamB.toLowerCase()));
      const aTotal = aBets.reduce((s, b) => s + Number(b.stake || 0), 0);
      const bTotal = bBets.reduce((s, b) => s + Number(b.stake || 0), 0);
      const matchKalas = Math.round((((aTotal + bTotal) * 2) / 100) * 100) / 100;
      return {
        ...m,
        aTotal,
        aCount: aBets.length,
        bTotal,
        bCount: bBets.length,
        matchKalas,
      };
    });
  }, [nbaBets]);

  const handleDeclare = async () => {
    if (!declareGameId.trim() || !winningSelection.trim()) return;
    setDeclaring(true);
    setStatusMessage(null);
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;

    let winnersCount = 0;
    let totalCredited = 0;
    const updated: AdminBetRecord[] = [];

    for (const bet of bets) {
      const matchesTarget =
        bet.gameType === declareGameType &&
        bet.status === 'Pending' &&
        (bet.gameId.trim().toLowerCase() === declareGameId.trim().toLowerCase() ||
          bet.gameTitle.toLowerCase().includes(declareGameId.trim().toLowerCase()) ||
          declareGameType === 'nba');

      if (matchesTarget && (declareGameType === 'swertres' || bet.selection.toLowerCase().includes(winningSelection.trim().toLowerCase()) || bet.gameId.toLowerCase() === declareGameId.trim().toLowerCase())) {
        const isWin =
          bet.selection.trim().toLowerCase() === winningSelection.trim().toLowerCase() ||
          (declareGameType === 'nba' && bet.selection.toLowerCase().includes(winningSelection.trim().toLowerCase()));
        if (isWin) {
          winnersCount += 1;
          totalCredited += bet.potentialWin;
          const userCoinsKey = `choy_user_coins_${bet.userId}`;
          const currentCoins = Number(localStorage.getItem(userCoinsKey) || '0');
          localStorage.setItem(userCoinsKey, String(currentCoins + bet.potentialWin));

          try {
            const creditRes = await fetch('/api/choy/games/credit-win', {
              method: 'POST',
              credentials: 'include',
              headers,
              body: JSON.stringify({
                targetUserId: bet.userId,
                amountPhp: bet.potentialWin,
                gameName: declareGameType === 'swertres' ? `Swertres ${declareGameId}` : `NBA ${winningSelection}`,
                reference: `${bet.id}-${winningSelection}`,
              }),
            });
            const creditData = await creditRes.json().catch(() => ({}));
            if (creditRes.ok && creditData.userDashboard && onOwnDashboardUpdated) {
              onOwnDashboardUpdated(creditData.userDashboard);
            }
          } catch {
            // local coins already credited
          }
          updated.push({ ...bet, status: 'Won' });
        } else if (bet.gameId.trim().toLowerCase() === declareGameId.trim().toLowerCase()) {
          updated.push({ ...bet, status: 'Lost' });
        } else {
          updated.push(bet);
        }
      } else {
        updated.push(bet);
      }
    }

    setBets(updated);
    localStorage.setItem('choy_real_bets', JSON.stringify(updated));

    // Auto-post Official Swertres Result Banner to Newsfeed
    if (declareGameType === 'swertres' && autoPostBanner) {
      try {
        await fetch('/api/posts', {
          method: 'POST',
          credentials: 'include',
          headers,
          body: JSON.stringify({
            text: `🎯 OFFICIAL SWERTRES LIVE RESULT (${declareGameId} Draw)\nWinning Combination: ${winningSelection}\nWinners Auto-Credited: ${winnersCount} player(s) · Total Payout: ₱${totalCredited.toLocaleString()}\n#SwertresLive #OfficialResult #ChoyChat`,
            newsfeed: 'both',
          }),
        });
      } catch {
        // non-blocking
      }
    }

    setDeclaring(false);
    setStatusMessage(
      `Declared "${winningSelection}" for ${declareGameType.toUpperCase()} (${declareGameId}). ${winnersCount} winner(s) auto-credited ₱${totalCredited.toLocaleString()} to Wallet${declareGameType === 'swertres' && autoPostBanner ? ' & banner auto-posted to Newsfeed!' : '.'}`
    );
  };

  return (
    <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/60 rounded-2xl p-5 shadow-xs space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-200 dark:border-emerald-800 pb-3">
        <div>
          <h3 className="text-sm font-black text-emerald-950 dark:text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span>Admin Real Betting, NBA Team Pool &amp; Kalas / Tong Monitor</span>
          </h3>
          <p className="text-xs text-emerald-700 dark:text-emerald-300 mt-0.5">
            Track Team A vs Team B NBA wagers, Admin Kalas/Tong (₱2 per ₱100 NBA bet + Tong-its rake), and auto-credit winners.
          </p>
        </div>
        <button
          type="button"
          onClick={reloadData}
          className="px-3 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-800 text-emerald-900 dark:text-emerald-100 text-xs font-bold flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Ledger
        </button>
      </div>

      {statusMessage && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-400/50 text-emerald-900 dark:text-emerald-100 text-xs font-bold">
          {statusMessage}
        </div>
      )}

      {/* Admin Total Earned Kalas / Tong KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-500/15 to-orange-500/10 border border-amber-400/40 space-y-1">
          <div className="text-[10px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-300">
            Admin Total Earned (Kalas / Tong)
          </div>
          <div className="text-2xl font-black font-mono tabular-nums text-amber-700 dark:text-amber-300">
            ₱{grandTotalAdminTong.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-emerald-800 dark:text-emerald-200">
            Combined NBA + Tong-its earnings
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-orange-50 dark:bg-emerald-950/60 border border-orange-200 dark:border-emerald-800 space-y-1">
          <div className="text-[10px] font-black uppercase tracking-wider text-orange-700 dark:text-orange-300">
            NBA Kalas (₱2 / ₱100 Bet)
          </div>
          <div className="text-xl font-black font-mono tabular-nums text-emerald-950 dark:text-white">
            ₱{nbaTongFromBets.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-emerald-700 dark:text-emerald-300">
            From {nbaBets.length} NBA bet(s) (₱{nbaBets.reduce((s, b) => s + b.stake, 0).toLocaleString()} pool)
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 space-y-1">
          <div className="text-[10px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
            Tong-its Table Tong
          </div>
          <div className="text-xl font-black font-mono tabular-nums text-emerald-950 dark:text-white">
            ₱{tongitsTong.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-emerald-700 dark:text-emerald-300">
            ₱0.50 (₱1–₱2) · ₱1.00 (₱3–₱5+)
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-emerald-950/60 border border-indigo-200 dark:border-emerald-800 space-y-1">
          <div className="text-[10px] font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            Swertres Total Bets Pool
          </div>
          <div className="text-xl font-black font-mono tabular-nums text-emerald-950 dark:text-white">
            ₱{swertresBets.reduce((s, b) => s + b.stake, 0).toLocaleString()}
          </div>
          <div className="text-[11px] text-emerald-700 dark:text-emerald-300">
            {swertresBets.length} Swertres ticket(s) placed
          </div>
        </div>
      </div>

      {/* NBA Team-vs-Team Betting Pool Table */}
      <div className="space-y-3">
        <h4 className="text-xs font-black uppercase text-emerald-900 dark:text-emerald-200">
          NBA Matchup Monitor — How Much Bet on Team A vs Team B
        </h4>
        <div className="overflow-x-auto rounded-xl border border-emerald-200 dark:border-emerald-800">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-emerald-50 dark:bg-emerald-950/80 border-b border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-bold">
                <th className="py-2.5 px-3">Team A (Home)</th>
                <th className="py-2.5 px-3">Team A Total Bet</th>
                <th className="py-2.5 px-3">Team B (Away)</th>
                <th className="py-2.5 px-3">Team B Total Bet</th>
                <th className="py-2.5 px-3">Admin Kalas (2%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-100 dark:divide-emerald-900/50">
              {nbaMatchupSummary.map((m) => (
                <tr key={m.id} className="text-emerald-950 dark:text-white">
                  <td className="py-2.5 px-3 font-bold">{m.teamA}</td>
                  <td className="py-2.5 px-3 font-mono font-black text-purple-600 dark:text-purple-300">
                    ₱{m.aTotal.toLocaleString()} <span className="text-[10px] font-normal text-emerald-600 dark:text-emerald-400">({m.aCount})</span>
                  </td>
                  <td className="py-2.5 px-3 font-bold">{m.teamB}</td>
                  <td className="py-2.5 px-3 font-mono font-black text-sky-600 dark:text-sky-300">
                    ₱{m.bTotal.toLocaleString()} <span className="text-[10px] font-normal text-emerald-600 dark:text-emerald-400">({m.bCount})</span>
                  </td>
                  <td className="py-2.5 px-3 font-mono font-black text-amber-600 dark:text-amber-300">
                    ₱{m.matchKalas.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {nbaTeamTotals.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {nbaTeamTotals.map((t) => (
              <div
                key={t.team}
                className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold text-emerald-900 dark:text-emerald-100"
              >
                {t.team}: <span className="text-orange-600 dark:text-orange-300">₱{t.totalBet.toLocaleString()}</span> ({t.bettors} bets · Kalas ₱{t.kalas.toFixed(2)})
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Declare Winner Form */}
      <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-black uppercase text-emerald-900 dark:text-emerald-200">
            Declare Official Winner &amp; Auto-Credit Cash Wallet
          </h4>
          {declareGameType === 'swertres' && (
            <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-200 cursor-pointer">
              <input
                type="checkbox"
                checked={autoPostBanner}
                onChange={(e) => setAutoPostBanner(e.target.checked)}
                className="accent-emerald-600"
              />
              <span>Auto-Post Result Banner to Newsfeed</span>
            </label>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-emerald-800 dark:text-emerald-300 mb-1">Game Type</label>
            <select
              value={declareGameType}
              onChange={(e) => {
                const next = e.target.value as 'swertres' | 'nba';
                setDeclareGameType(next);
                if (next === 'swertres') {
                  setDeclareGameId('5:00 PM');
                  setWinningSelection('7-4-2');
                } else {
                  setDeclareGameId('lal');
                  setWinningSelection('Los Angeles Lakers');
                }
              }}
              className="w-full p-2.5 rounded-xl bg-white dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-950 dark:text-white"
            >
              <option value="swertres">Swertres Live</option>
              <option value="nba">NBA Live</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-emerald-800 dark:text-emerald-300 mb-1">Game / Draw ID</label>
            <input
              type="text"
              value={declareGameId}
              onChange={(e) => setDeclareGameId(e.target.value)}
              placeholder="e.g. 5:00 PM or lal"
              className="w-full p-2.5 rounded-xl bg-white dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-950 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-emerald-800 dark:text-emerald-300 mb-1">Winning Combination / Team</label>
            <input
              type="text"
              value={winningSelection}
              onChange={(e) => setWinningSelection(e.target.value)}
              placeholder="e.g. 7-4-2 or Los Angeles Lakers"
              className="w-full p-2.5 rounded-xl bg-white dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-950 dark:text-white"
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              disabled={declaring}
              onClick={() => void handleDeclare()}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs shadow transition disabled:opacity-50"
            >
              {declaring ? 'Crediting...' : 'Declare & Auto-Credit'}
            </button>
          </div>
        </div>
      </div>

      {/* All Bets Table */}
      <div className="space-y-3">
        <h4 className="text-xs font-black uppercase text-emerald-900 dark:text-emerald-200">
          All Placed Bets Ledger ({bets.length})
        </h4>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300">
                <th className="py-2 px-3">User</th>
                <th className="py-2 px-3">Game / Draw</th>
                <th className="py-2 px-3">Selection</th>
                <th className="py-2 px-3">Stake</th>
                <th className="py-2 px-3">Admin Kalas</th>
                <th className="py-2 px-3">Potential Win</th>
                <th className="py-2 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-100 dark:divide-emerald-900/50">
              {bets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-emerald-600 dark:text-emerald-400">
                    No bets placed yet.
                  </td>
                </tr>
              ) : (
                bets.map((b) => {
                  const kalas =
                    b.gameType === 'nba'
                      ? typeof b.adminTong === 'number'
                        ? b.adminTong
                        : Math.round(((b.stake * 2) / 100) * 100) / 100
                      : 0;
                  return (
                    <tr key={b.id} className="text-emerald-950 dark:text-white">
                      <td className="py-2.5 px-3 font-bold">{b.userName}</td>
                      <td className="py-2.5 px-3 font-semibold">{b.gameTitle}</td>
                      <td className="py-2.5 px-3 font-mono font-bold text-amber-600 dark:text-amber-400">{b.selection}</td>
                      <td className="py-2.5 px-3 font-mono">₱{b.stake.toLocaleString()}</td>
                      <td className="py-2.5 px-3 font-mono font-bold text-amber-600 dark:text-amber-300">
                        {kalas > 0 ? `₱${kalas.toFixed(2)}` : '—'}
                      </td>
                      <td className="py-2.5 px-3 font-extrabold text-emerald-600 dark:text-emerald-400">
                        ₱{b.potentialWin.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${
                            b.status === 'Won'
                              ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
                              : b.status === 'Pending'
                              ? 'bg-amber-500/10 text-amber-600 border border-amber-500/20'
                              : 'bg-rose-500/10 text-rose-600 border border-rose-500/20'
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
