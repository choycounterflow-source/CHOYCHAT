import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  Bell,
  BellOff,
  BellRing,
  Building2,
  CalendarClock,
  Camera,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileBadge2,
  HeartHandshake,
  History,
  IdCard,
  Landmark,
  Loader2,
  Lock,
  Percent,
  Phone,
  PlusCircle,
  Power,
  Receipt,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingDown,
  Upload,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnimatePresence, motion } from 'motion/react';
import { jsPDF } from 'jspdf';
import {
  cacheUserActiveLoanDueItems,
  computeLoanDueItem,
  describeDueCountdown,
  ensureLoanWebPushSubscription,
  fireTestLoanBrowserNotification,
  getBrowserNotificationPermission,
  loadLoanReminderPrefs,
  requestBrowserNotificationPermission,
  runRecurringLoanDueCheck,
  saveLoanReminderPrefs,
  type LoanDueAlertItem,
  type LoanDueReminderPrefs,
} from '../utils/loanDueNotifications';
import { LoanAmortizationTableCard } from './LoanAmortizationTableCard';
import { LoanCalculatorCard } from './LoanCalculatorCard';
import { LoanInstallmentBreakdownChartCard } from './LoanInstallmentBreakdownChartCard';

const CHOYCHAT_OFFICIAL_GCASH_QR_URL = '/assets/aistudio/GCash-MyQR-29112026141024.PNG_5de21dc0.jpg';

export interface LoanEmergencyContact {
  completeName: string;
  relation: string;
  mobileNumber?: string;
}

export interface LoanConfigData {
  enabled: boolean;
  comingSoonMessage: string;
  minAmount: number;
  maxAmount: number;
  presetAmounts: number[];
  interestRatePer5DaysPercent: number;
  extendedRatePer5DaysPercent?: number;
  termDays: number;
  minTermDays?: number;
  maxTermDays?: number;
  bankOptions: string[];
  accountTypes: string[];
  updatedAt: string;
}

export interface LoanApplicationItem {
  id: string;
  userId: string;
  userName: string;
  userPhone?: string;
  completeName: string;
  addressBefore: string;
  currentAddress: string;
  mobileNumber1: string;
  mobileNumber2: string;
  age: number;
  sex: string;
  civilStatus: string;
  validIdCategory: string;
  validIdFrontUrl: string;
  validIdBackUrl: string;
  selfieUrl: string;
  selfieWithIdUrl: string;
  receivingBankName: string;
  receivingBankAccount: string;
  accountType: string;
  loanAmount: number;
  interestRatePer5DaysPercent: number;
  extendedRatePer5DaysPercent?: number;
  termDays: number;
  fiveDayPeriods: number;
  interestPer5DaysPhp: number;
  totalInterestPhp: number;
  totalPayablePhp: number;
  emergencyContacts: [LoanEmergencyContact, LoanEmergencyContact, LoanEmergencyContact];
  status: 'pending' | 'approved' | 'rejected' | 'disbursed' | 'paid';
  adminNote?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LoanPaymentItem {
  id: string;
  loanId: string;
  userId: string;
  userName: string;
  amountPhp: number;
  principalPaidPhp: number;
  interestPaidPhp: number;
  paymentMethod: string;
  referenceNumber: string;
  receiptImageUrl?: string;
  note?: string;
  status: 'pending' | 'verified' | 'rejected';
  paidAt: string;
  verifiedBy?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  createdAt: string;
}

const PHILIPPINE_VALID_ID_CATEGORIES = [
  'PhilSys ID (Philippine National ID)',
  'Philippine Passport (DFA)',
  "LTO Driver's License",
  'UMID (Unified Multi-Purpose ID)',
  'SSS ID',
  'GSIS eCard / ID',
  'PRC Professional ID',
  'Postal ID (PHLPost)',
  'COMELEC Voter’s ID / Voter’s Certificate',
  'BIR TIN ID',
  'PhilHealth ID',
  'Pag-IBIG Loyalty Card Plus',
  'Senior Citizen ID (OSCA)',
  'PWD ID',
  'OFW / OWWA eCard',
  'NBI Clearance / Police Clearance ID',
];

const DEFAULT_LOAN_CFG: LoanConfigData = {
  enabled: true,
  comingSoonMessage: 'Choy Loan is Coming Soon! Please check back later once it is enabled by Admin.',
  minAmount: 1000,
  maxAmount: 50000,
  presetAmounts: [1000, 3000, 5000, 10000, 20000, 50000],
  interestRatePer5DaysPercent: 2,
  extendedRatePer5DaysPercent: 3,
  termDays: 30,
  minTermDays: 30,
  maxTermDays: 60,
  bankOptions: [
    'GCash',
    'Maya',
    'BDO',
    'BPI',
    'Metrobank',
    'LandBank',
    'UnionBank',
    'PNB',
    'RCBC',
    'Chinabank',
    'Security Bank',
    'GoTyme',
    'SeaBank',
  ],
  accountTypes: ['Savings Account', 'Checking Account', 'E-Wallet (GCash / Maya)', 'Payroll Account'],
  updatedAt: '',
};

interface LoanPanelProps {
  currentUser: {
    id: string;
    name: string;
    phone?: string;
    role: 'admin' | 'member';
  };
  authToken?: string | null;
  view?: 'dashboard' | 'history' | 'admin';
  loanFeatureEnabled?: boolean;
  onViewChange?: (next: 'dashboard' | 'history' | 'admin') => void;
  onConfigSynced?: (loanEnabled: boolean) => void;
  theme: {
    cardBg: string;
    cardBorder: string;
    textMain: string;
    textMuted: string;
  };
}

function compressImageFileToDataUrl(file: File, maxDim = 1100, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round((img.width || 1) * scale));
        const h = Math.max(1, Math.round((img.height || 1) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function formatPhp(val: number): string {
  return `₱${Number(val || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatPdfPhp(val: number): string {
  return `PHP ${Number(val || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatCompactPhp(val: number): string {
  const num = Number(val || 0);
  if (Math.abs(num) >= 1_000_000) return `₱${(num / 1_000_000).toFixed(1)}M`;
  if (Math.abs(num) >= 1_000) {
    const k = num / 1_000;
    return `₱${Number.isInteger(k) ? k.toFixed(0) : k.toFixed(1)}k`;
  }
  return `₱${Math.round(num)}`;
}

interface LoanBalanceChartPoint {
  key: string;
  dateLabel: string;
  fullTimestamp: string;
  remainingBalance: number | null;
  cumulativePaid: number | null;
  projectedBalance?: number | null;
  paymentAmount: number;
  interestPaid: number;
  principalPaid: number;
  eventLabel: string;
  eventDetail?: string;
  eventType: 'origination' | 'verified' | 'pending' | 'current' | 'projected';
}

export const LoanPanel: React.FC<LoanPanelProps> = ({
  currentUser,
  authToken,
  view = 'dashboard',
  loanFeatureEnabled,
  onViewChange,
  onConfigSynced,
  theme,
}) => {
  const isAdmin = currentUser.role === 'admin';
  const [activeMode, setActiveMode] = useState<'dashboard' | 'history' | 'admin'>(
    view === 'admin' && !isAdmin ? 'dashboard' : view
  );

  useEffect(() => {
    setActiveMode(view === 'admin' && !isAdmin ? 'dashboard' : view);
  }, [view, isAdmin]);

  const switchMode = (next: 'dashboard' | 'history' | 'admin') => {
    const safe = next === 'admin' && !isAdmin ? 'dashboard' : next;
    setActiveMode(safe);
    onViewChange?.(safe);
  };

  const [loading, setLoading] = useState(true);
  const [loanEnabled, setLoanEnabled] = useState(loanFeatureEnabled !== false);
  const [togglingLoanFeature, setTogglingLoanFeature] = useState(false);

  useEffect(() => {
    if (typeof loanFeatureEnabled === 'boolean') {
      setLoanEnabled(loanFeatureEnabled);
    }
  }, [loanFeatureEnabled]);
  const [config, setConfig] = useState<LoanConfigData>(DEFAULT_LOAN_CFG);
  const [myApplications, setMyApplications] = useState<LoanApplicationItem[]>([]);
  const [myPayments, setMyPayments] = useState<LoanPaymentItem[]>([]);
  const [allApplications, setAllApplications] = useState<LoanApplicationItem[]>([]);
  const [allPayments, setAllPayments] = useState<LoanPaymentItem[]>([]);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [age18Confirmed, setAge18Confirmed] = useState(false);

  // Borrower Form State
  const [completeName, setCompleteName] = useState(currentUser.name || '');
  const [addressBefore, setAddressBefore] = useState('');
  const [currentAddress, setCurrentAddress] = useState('');
  const [mobileNumber1, setMobileNumber1] = useState(currentUser.phone || '');
  const [mobileNumber2, setMobileNumber2] = useState('');
  const [age, setAge] = useState('25');
  const [sex, setSex] = useState('Male');
  const [civilStatus, setCivilStatus] = useState('Single');
  const [validIdCategory, setValidIdCategory] = useState(PHILIPPINE_VALID_ID_CATEGORIES[0]);
  const [validIdFrontUrl, setValidIdFrontUrl] = useState('');
  const [validIdBackUrl, setValidIdBackUrl] = useState('');
  const [selfieUrl, setSelfieUrl] = useState('');
  const [selfieWithIdUrl, setSelfieWithIdUrl] = useState('');
  const [receivingBankName, setReceivingBankName] = useState('GCash');
  const [receivingBankAccount, setReceivingBankAccount] = useState('');
  const [accountType, setAccountType] = useState('E-Wallet (GCash / Maya)');
  const [loanAmount, setLoanAmount] = useState<number>(5000);
  const [selectedTermDays, setSelectedTermDays] = useState<number>(30);
  const [emergencyContacts, setEmergencyContacts] = useState<[LoanEmergencyContact, LoanEmergencyContact, LoanEmergencyContact]>([
    { completeName: '', relation: '', mobileNumber: '' },
    { completeName: '', relation: '', mobileNumber: '' },
    { completeName: '', relation: '', mobileNumber: '' },
  ]);

  // Loan Payment History & Record Repayment State
  const [historyFilterLoanId, setHistoryFilterLoanId] = useState<string>('all');
  const [historyFilterStatus, setHistoryFilterStatus] = useState<'all' | 'verified' | 'pending' | 'rejected'>('all');
  const [includePendingInChart, setIncludePendingInChart] = useState<boolean>(false);
  const [exportingPdf, setExportingPdf] = useState<boolean>(false);
  const [payModalLoanId, setPayModalLoanId] = useState<string | null>(null);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    getBrowserNotificationPermission()
  );
  const [reminderPrefs, setReminderPrefs] = useState<LoanDueReminderPrefs>(() =>
    loadLoanReminderPrefs(currentUser.id)
  );
  const [pushSubscriptionCount, setPushSubscriptionCount] = useState<number>(0);
  const [savingReminderPrefs, setSavingReminderPrefs] = useState<boolean>(false);
  const [sendingTestPush, setSendingTestPush] = useState<boolean>(false);
  const [payAmount, setPayAmount] = useState<string>('');
  const [payMethod, setPayMethod] = useState<string>('GCash');
  const [payRef, setPayRef] = useState<string>('');
  const [payNote, setPayNote] = useState<string>('');
  const [payReceiptUrl, setPayReceiptUrl] = useState<string>('');
  const [submittingPayment, setSubmittingPayment] = useState<boolean>(false);

  // Admin Loan Setup Draft
  const [adminDraft, setAdminDraft] = useState<LoanConfigData>(DEFAULT_LOAN_CFG);
  const [presetText, setPresetText] = useState('1000, 3000, 5000, 10000, 20000, 50000');
  const [banksText, setBanksText] = useState(DEFAULT_LOAN_CFG.bankOptions.join(', '));
  const [accountTypesText, setAccountTypesText] = useState(DEFAULT_LOAN_CFG.accountTypes.join(', '));
  const [savingConfig, setSavingConfig] = useState(false);
  const [reviewingAppId, setReviewingAppId] = useState<string | null>(null);
  const [reviewingPayId, setReviewingPayId] = useState<string | null>(null);
  const [adminNotesById, setAdminNotesById] = useState<Record<string, string>>({});
  const [paymentRejectReasons, setPaymentRejectReasons] = useState<Record<string, string>>({});
  const [previewPhoto, setPreviewPhoto] = useState<{ title: string; url: string } | null>(null);

  const authHeaders = useCallback(() => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;
    return headers;
  }, [authToken]);

  const loadLoanData = useCallback(async () => {
    setLoading(true);
    try {
      const endpoint = isAdmin && activeMode === 'admin' ? '/api/choy/admin/loan/overview' : '/api/choy/loan/state';
      const res = await fetch(endpoint, {
        credentials: 'include',
        headers: authHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to load Loan data.');
      const nextCfg: LoanConfigData = { ...DEFAULT_LOAN_CFG, ...(data.config || {}) };
      setConfig(nextCfg);
      setLoanEnabled(Boolean(data.loanEnabled));
      setAdminDraft(nextCfg);
      setPresetText((nextCfg.presetAmounts || DEFAULT_LOAN_CFG.presetAmounts).join(', '));
      setBanksText((nextCfg.bankOptions || DEFAULT_LOAN_CFG.bankOptions).join(', '));
      setAccountTypesText((nextCfg.accountTypes || DEFAULT_LOAN_CFG.accountTypes).join(', '));
      if (Array.isArray(data.myApplications)) setMyApplications(data.myApplications);
      if (Array.isArray(data.myPayments)) setMyPayments(data.myPayments);
      if (Array.isArray(data.applications)) setAllApplications(data.applications);
      if (Array.isArray(data.payments)) setAllPayments(data.payments);
      if (typeof data.pushSubscriptionCount === 'number') {
        setPushSubscriptionCount(data.pushSubscriptionCount);
      }
      if (data.reminderPrefs && typeof data.reminderPrefs === 'object') {
        const localCurrent = loadLoanReminderPrefs(currentUser.id);
        const serverPrefs = data.reminderPrefs as Partial<LoanDueReminderPrefs>;
        const merged: LoanDueReminderPrefs = {
          enabled: Boolean(serverPrefs.enabled),
          pushEnabled: serverPrefs.pushEnabled !== false,
          leadDays:
            Number.isFinite(Number(serverPrefs.leadDays)) &&
            Number(serverPrefs.leadDays) >= 1 &&
            Number(serverPrefs.leadDays) <= 14
              ? Math.round(Number(serverPrefs.leadDays))
              : localCurrent.leadDays,
          repeatIntervalHours:
            serverPrefs.repeatIntervalHours === 6 ||
            serverPrefs.repeatIntervalHours === 12 ||
            serverPrefs.repeatIntervalHours === 24
              ? serverPrefs.repeatIntervalHours
              : localCurrent.repeatIntervalHours,
          lastNotifiedByLoan: localCurrent.lastNotifiedByLoan,
        };
        setReminderPrefs(merged);
        saveLoanReminderPrefs(currentUser.id, merged);
      }
      if (nextCfg.bankOptions.length > 0 && !nextCfg.bankOptions.includes(receivingBankName)) {
        setReceivingBankName(nextCfg.bankOptions[0]);
      }
      if (nextCfg.accountTypes.length > 0 && !nextCfg.accountTypes.includes(accountType)) {
        setAccountType(nextCfg.accountTypes[0]);
      }
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Unable to load Loan module.' });
    } finally {
      setLoading(false);
    }
  }, [isAdmin, activeMode, authHeaders, currentUser.id, receivingBankName, accountType]);

  useEffect(() => {
    void loadLoanData();
  }, [loadLoanData]);

  // Silent background calculation: 2% per 5 days within 30 days; 3% per 5 days if past 30 days (up to 60 days)
  const calc = useMemo(() => {
    const safeAmt = Math.max(0, Number(loanAmount) || 0);
    const rate = Number(config.interestRatePer5DaysPercent) || 2;
    const extendedRate = Number(config.extendedRatePer5DaysPercent) || 3;
    const minTerm = Number(config.minTermDays) || 30;
    const maxTerm = Math.max(minTerm, Number(config.maxTermDays) || 60);
    const termDays = Math.min(maxTerm, Math.max(minTerm, Number(selectedTermDays) || Number(config.termDays) || 30));
    const baseDays = Math.min(termDays, 30);
    const extraDays = Math.max(0, termDays - 30);
    const basePeriods = Math.max(1, Math.round(baseDays / 5));
    const extraPeriods = extraDays > 0 ? Math.ceil(extraDays / 5) : 0;
    const fiveDayPeriods = basePeriods + extraPeriods;
    const interestPer5Days = Number(((safeAmt * rate) / 100).toFixed(2));
    const extendedInterestPer5Days = Number(((safeAmt * extendedRate) / 100).toFixed(2));
    const totalInterestPercent = Number((rate * basePeriods + extendedRate * extraPeriods).toFixed(2));
    const totalInterestPhp = Number((interestPer5Days * basePeriods + extendedInterestPer5Days * extraPeriods).toFixed(2));
    const totalPayablePhp = Number((safeAmt + totalInterestPhp).toFixed(2));
    return {
      safeAmt,
      rate,
      extendedRate,
      termDays,
      fiveDayPeriods,
      interestPer5Days,
      extendedInterestPer5Days,
      totalInterestPercent,
      totalInterestPhp,
      totalPayablePhp,
    };
  }, [loanAmount, selectedTermDays, config.interestRatePer5DaysPercent, config.extendedRatePer5DaysPercent, config.termDays, config.minTermDays, config.maxTermDays]);

  // Per-loan balance & interest breakdown for Payment History view
  const loanProgressMap = useMemo(() => {
    const map = new Map<
      string,
      {
        verifiedPaidTotal: number;
        pendingPaidTotal: number;
        verifiedInterestPaid: number;
        verifiedPrincipalPaid: number;
        remainingBalance: number;
        remainingInterest: number;
        remainingPrincipal: number;
        progressPercent: number;
        paymentCount: number;
      }
    >();
    for (const loan of myApplications) {
      const loanPays = myPayments.filter((p) => p.loanId === loan.id);
      const verified = loanPays.filter((p) => p.status === 'verified');
      const pending = loanPays.filter((p) => p.status === 'pending');
      const verifiedPaidTotal = Number(verified.reduce((s, p) => s + Number(p.amountPhp || 0), 0).toFixed(2));
      const pendingPaidTotal = Number(pending.reduce((s, p) => s + Number(p.amountPhp || 0), 0).toFixed(2));
      const verifiedInterestPaid = Number(verified.reduce((s, p) => s + Number(p.interestPaidPhp || 0), 0).toFixed(2));
      const verifiedPrincipalPaid = Number(
        verified.reduce((s, p) => s + Number(p.principalPaidPhp || 0), 0).toFixed(2)
      );
      const remainingBalance =
        loan.status === 'paid'
          ? 0
          : Math.max(0, Number((loan.totalPayablePhp - verifiedPaidTotal).toFixed(2)));
      const remainingInterest =
        loan.status === 'paid'
          ? 0
          : Math.max(0, Number((loan.totalInterestPhp - verifiedInterestPaid).toFixed(2)));
      const remainingPrincipal =
        loan.status === 'paid'
          ? 0
          : Math.max(0, Number((loan.loanAmount - verifiedPrincipalPaid).toFixed(2)));
      const progressPercent =
        loan.status === 'paid'
          ? 100
          : loan.totalPayablePhp > 0
          ? Math.min(100, Math.round((verifiedPaidTotal / loan.totalPayablePhp) * 100))
          : 0;
      map.set(loan.id, {
        verifiedPaidTotal,
        pendingPaidTotal,
        verifiedInterestPaid,
        verifiedPrincipalPaid,
        remainingBalance,
        remainingInterest,
        remainingPrincipal,
        progressPercent,
        paymentCount: loanPays.length,
      });
    }
    return map;
  }, [myApplications, myPayments]);

  const historySummary = useMemo(() => {
    const activeLoans = myApplications.filter((a) => a.status === 'approved' || a.status === 'disbursed');
    const paidLoans = myApplications.filter((a) => a.status === 'paid');
    let totalRemainingBalance = 0;
    let totalRemainingInterest = 0;
    for (const loan of activeLoans) {
      const stats = loanProgressMap.get(loan.id);
      if (stats) {
        totalRemainingBalance += stats.remainingBalance;
        totalRemainingInterest += stats.remainingInterest;
      }
    }
    const verifiedPayments = myPayments.filter((p) => p.status === 'verified');
    const pendingPayments = myPayments.filter((p) => p.status === 'pending');
    const totalPaidVerified = verifiedPayments.reduce((s, p) => s + Number(p.amountPhp || 0), 0);
    const totalInterestPaid = verifiedPayments.reduce((s, p) => s + Number(p.interestPaidPhp || 0), 0);
    const totalPendingPhp = pendingPayments.reduce((s, p) => s + Number(p.amountPhp || 0), 0);
    return {
      activeCount: activeLoans.length,
      paidCount: paidLoans.length,
      totalRemainingBalance: Number(totalRemainingBalance.toFixed(2)),
      totalRemainingInterest: Number(totalRemainingInterest.toFixed(2)),
      totalPaidVerified: Number(totalPaidVerified.toFixed(2)),
      totalInterestPaid: Number(totalInterestPaid.toFixed(2)),
      totalPendingPhp: Number(totalPendingPhp.toFixed(2)),
    };
  }, [myApplications, myPayments, loanProgressMap]);

  // Compute due-date schedule for all active loans (3 days before due alert window)
  const activeLoanDueItems = useMemo<LoanDueAlertItem[]>(() => {
    const items: LoanDueAlertItem[] = [];
    for (const loan of myApplications) {
      if (loan.status !== 'approved' && loan.status !== 'disbursed') continue;
      const stats = loanProgressMap.get(loan.id);
      const remBal = stats ? stats.remainingBalance : loan.totalPayablePhp;
      const remInt = stats ? stats.remainingInterest : loan.totalInterestPhp;
      if (remBal <= 0) continue;
      items.push(computeLoanDueItem(loan, remBal, remInt, reminderPrefs.leadDays));
    }
    return items.sort((a, b) => a.daysUntilDue - b.daysUntilDue);
  }, [myApplications, loanProgressMap, reminderPrefs.leadDays]);

  const urgentDueLoans = useMemo(
    () => activeLoanDueItems.filter((item) => item.daysUntilDue <= reminderPrefs.leadDays),
    [activeLoanDueItems, reminderPrefs.leadDays]
  );

  const nextUpcomingLoan = useMemo(
    () => activeLoanDueItems.find((item) => item.daysUntilDue > reminderPrefs.leadDays) || null,
    [activeLoanDueItems, reminderPrefs.leadDays]
  );

  // Sync user prefs on account change & cache active due schedules for background checks
  useEffect(() => {
    setReminderPrefs(loadLoanReminderPrefs(currentUser.id));
    setNotifPermission(getBrowserNotificationPermission());
  }, [currentUser.id]);

  useEffect(() => {
    if (!loading) {
      cacheUserActiveLoanDueItems(currentUser.id, activeLoanDueItems);
    }
  }, [currentUser.id, activeLoanDueItems, loading]);

  // Recurring browser Notification check (on load, every 60s, and on tab focus)
  useEffect(() => {
    if (loading || !reminderPrefs.enabled || notifPermission !== 'granted') return;

    const triggerCheck = () => {
      const latestPrefs = loadLoanReminderPrefs(currentUser.id);
      const { notifiedLoanIds, updatedPrefs } = runRecurringLoanDueCheck(
        currentUser.id,
        activeLoanDueItems,
        latestPrefs,
        (loanId) => {
          setHistoryFilterLoanId(loanId);
          setActiveMode('history');
          onViewChange?.('history');
        }
      );
      if (notifiedLoanIds.length > 0) {
        setReminderPrefs(updatedPrefs);
      }
    };

    triggerCheck();
    const intervalId = window.setInterval(triggerCheck, 60_000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') triggerCheck();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loading, reminderPrefs.enabled, reminderPrefs.repeatIntervalHours, notifPermission, currentUser.id, activeLoanDueItems, onViewChange]);

  const syncReminderPrefsToServer = useCallback(
    async (next: LoanDueReminderPrefs) => {
      try {
        const res = await fetch('/api/choy/loan/reminder-settings', {
          method: 'PUT',
          credentials: 'include',
          headers: authHeaders(),
          body: JSON.stringify({
            enabled: next.enabled,
            pushEnabled: next.pushEnabled,
            leadDays: next.leadDays,
            repeatIntervalHours: next.repeatIntervalHours,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          if (typeof data.pushSubscriptionCount === 'number') {
            setPushSubscriptionCount(data.pushSubscriptionCount);
          }
          return {
            ok: true,
            pushSubscriptionCount: Number(data.pushSubscriptionCount || 0),
            sentNowCount: Number(data.sentNowCount || 0),
          };
        }
        return { ok: false, pushSubscriptionCount: 0, sentNowCount: 0 };
      } catch {
        return { ok: false, pushSubscriptionCount: 0, sentNowCount: 0 };
      }
    },
    [authHeaders]
  );

  const handleToggleLoanReminders = async () => {
    if (savingReminderPrefs) return;
    setNotice(null);

    if (reminderPrefs.enabled) {
      setSavingReminderPrefs(true);
      try {
        const next: LoanDueReminderPrefs = { ...reminderPrefs, enabled: false };
        setReminderPrefs(next);
        saveLoanReminderPrefs(currentUser.id, next);
        await syncReminderPrefsToServer(next);
        setNotice({ type: 'success', text: 'Automated loan due push reminders paused.' });
      } finally {
        setSavingReminderPrefs(false);
      }
      return;
    }

    setSavingReminderPrefs(true);
    try {
      const perm = await requestBrowserNotificationPermission();
      setNotifPermission(perm);

      if (perm === 'unsupported') {
        setNotice({
          type: 'error',
          text: 'This browser does not support push notifications. In-app due date banners remain active here.',
        });
        return;
      }
      if (perm !== 'granted') {
        setNotice({
          type: 'error',
          text: 'Notifications are blocked in your browser settings. Allow notifications for this site to enable automated due reminders.',
        });
        return;
      }

      const subResult = await ensureLoanWebPushSubscription(authToken);
      const next: LoanDueReminderPrefs = {
        ...reminderPrefs,
        enabled: true,
        pushEnabled: true,
        leadDays: reminderPrefs.leadDays || 3,
      };
      setReminderPrefs(next);
      saveLoanReminderPrefs(currentUser.id, next);

      const serverSync = await syncReminderPrefsToServer(next);
      const activePushDevices = serverSync.pushSubscriptionCount || (subResult.subscribed ? 1 : 0);
      if (activePushDevices > 0) {
        setPushSubscriptionCount(activePushDevices);
      }

      // Run an immediate local check if server did not already dispatch a background push
      let localNotifiedCount = 0;
      if (serverSync.sentNowCount === 0) {
        const { notifiedLoanIds, updatedPrefs } = runRecurringLoanDueCheck(
          currentUser.id,
          activeLoanDueItems,
          next,
          (loanId) => {
            setHistoryFilterLoanId(loanId);
            switchMode('history');
          }
        );
        localNotifiedCount = notifiedLoanIds.length;
        if (notifiedLoanIds.length > 0) {
          setReminderPrefs(updatedPrefs);
        }
      }

      const totalSent = serverSync.sentNowCount + localNotifiedCount;
      const dayText = `${next.leadDays} day${next.leadDays === 1 ? '' : 's'}`;
      if (activePushDevices > 0) {
        setNotice({
          type: 'success',
          text:
            totalSent > 0
              ? `Automated push reminders enabled (${dayText} before due) and ${totalSent} urgent alert(s) dispatched!`
              : `Automated push reminders enabled! You will receive background push alerts ${dayText} before any upcoming due date.`,
        });
      } else {
        setNotice({
          type: 'success',
          text:
            totalSent > 0
              ? `Browser due reminders enabled (${dayText} before due) and ${totalSent} urgent alert(s) sent!`
              : `Loan due reminders enabled (${dayText} before due). Background push will activate automatically when opened as an installed app.`,
        });
      }
    } finally {
      setSavingReminderPrefs(false);
    }
  };

  const handleChangeReminderLeadDays = async (days: number) => {
    const safeDays = Math.min(14, Math.max(1, Math.round(days || 3)));
    const next: LoanDueReminderPrefs = {
      ...reminderPrefs,
      leadDays: safeDays,
    };
    setReminderPrefs(next);
    saveLoanReminderPrefs(currentUser.id, next);
    setSavingReminderPrefs(true);
    try {
      await syncReminderPrefsToServer(next);
    } finally {
      setSavingReminderPrefs(false);
    }
  };

  const handleChangeReminderCadence = async (hours: number) => {
    const safeHours = hours === 6 || hours === 12 || hours === 24 ? hours : 24;
    const next: LoanDueReminderPrefs = {
      ...reminderPrefs,
      repeatIntervalHours: safeHours,
    };
    setReminderPrefs(next);
    saveLoanReminderPrefs(currentUser.id, next);
    setSavingReminderPrefs(true);
    try {
      await syncReminderPrefsToServer(next);
    } finally {
      setSavingReminderPrefs(false);
    }
  };

  const handleSendTestLoanAlert = async () => {
    if (sendingTestPush) return;
    setNotice(null);
    setSendingTestPush(true);
    try {
      let perm = getBrowserNotificationPermission();
      if (perm === 'default') {
        perm = await requestBrowserNotificationPermission();
      }
      setNotifPermission(perm);
      if (perm !== 'granted') {
        setNotice({
          type: 'error',
          text:
            perm === 'unsupported'
              ? 'Your browser does not support notifications.'
              : 'Allow browser notifications first to send a test push.',
        });
        return;
      }

      // Ensure push subscription is registered, then dispatch real server Web Push
      await ensureLoanWebPushSubscription(authToken);
      const res = await fetch('/api/choy/loan/reminder-test-push', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 429) {
        setNotice({ type: 'error', text: data.error || 'Please wait a few seconds before testing again.' });
        return;
      }
      if (res.ok && typeof data.subscriptionCount === 'number') {
        setPushSubscriptionCount(data.subscriptionCount);
      }
      if (res.ok && Number(data.deliveredCount || 0) > 0) {
        setNotice({
          type: 'success',
          text: `Test push notification delivered to ${data.deliveredCount} subscribed device${
            Number(data.deliveredCount) === 1 ? '' : 's'
          }!`,
        });
        return;
      }

      // Graceful local browser notification fallback when SW PushManager is unavailable in preview
      const ok = fireTestLoanBrowserNotification(
        activeLoanDueItems[0],
        () => {
          switchMode('history');
        },
        reminderPrefs.leadDays
      );
      if (ok) {
        setNotice({
          type: 'success',
          text: `Test browser notification sent! Alerts will fire ${reminderPrefs.leadDays} day${
            reminderPrefs.leadDays === 1 ? '' : 's'
          } before your due date.`,
        });
      } else {
        setNotice({
          type: 'error',
          text: 'Could not display notification. Check your device Do Not Disturb or site permissions.',
        });
      }
    } finally {
      setSendingTestPush(false);
    }
  };

  const filteredPayments = useMemo(() => {
    return myPayments.filter((p) => {
      if (historyFilterLoanId !== 'all' && p.loanId !== historyFilterLoanId) return false;
      if (historyFilterStatus !== 'all' && p.status !== historyFilterStatus) return false;
      return true;
    });
  }, [myPayments, historyFilterLoanId, historyFilterStatus]);

  // Chronological declining loan balance vs. cumulative payment history series for Recharts LineChart
  const balanceChartMeta = useMemo(() => {
    const eligibleLoans =
      historyFilterLoanId !== 'all'
        ? myApplications.filter((a) => a.id === historyFilterLoanId)
        : (() => {
            const activeOrPaid = myApplications.filter(
              (a) => a.status === 'approved' || a.status === 'disbursed' || a.status === 'paid'
            );
            return activeOrPaid.length > 0
              ? activeOrPaid
              : myApplications.filter((a) => a.status !== 'rejected');
          })();

    if (eligibleLoans.length === 0) {
      return {
        points: [] as LoanBalanceChartPoint[],
        startingTotalPayable: 0,
        latestRemaining: 0,
        latestCumulativePaid: 0,
        pendingPaymentsInScope: 0,
        paidOffPercent: 0,
      };
    }

    const loanIdSet = new Set(eligibleLoans.map((l) => l.id));
    const scopedPayments = myPayments.filter((p) => loanIdSet.has(p.loanId));
    const pendingPaymentsInScope = scopedPayments.filter((p) => p.status === 'pending').length;
    const activeChartPayments = scopedPayments.filter(
      (p) => p.status === 'verified' || (includePendingInChart && p.status === 'pending')
    );

    type TimelineEvent =
      | {
          timestamp: number;
          order: number;
          kind: 'origination';
          loan: LoanApplicationItem;
        }
      | {
          timestamp: number;
          order: number;
          kind: 'payment';
          payment: LoanPaymentItem;
        };

    const events: TimelineEvent[] = [];
    for (const loan of eligibleLoans) {
      const ts = new Date(loan.createdAt).getTime();
      events.push({
        timestamp: Number.isFinite(ts) ? ts : 0,
        order: 0,
        kind: 'origination',
        loan,
      });
    }
    for (const pay of activeChartPayments) {
      const ts = new Date(pay.paidAt || pay.createdAt).getTime();
      events.push({
        timestamp: Number.isFinite(ts) ? ts : Date.now(),
        order: 1,
        kind: 'payment',
        payment: pay,
      });
    }

    events.sort((a, b) => a.timestamp - b.timestamp || a.order - b.order);

    const dayCounts = new Map<string, number>();
    for (const ev of events) {
      const dKey = new Date(ev.timestamp).toLocaleDateString('en-PH', {
        month: 'short',
        day: 'numeric',
      });
      dayCounts.set(dKey, (dayCounts.get(dKey) || 0) + 1);
    }

    let runningBalance = 0;
    let runningPaid = 0;
    const points: LoanBalanceChartPoint[] = [];

    events.forEach((ev, idx) => {
      const dt = new Date(ev.timestamp);
      const shortDate = dt.toLocaleDateString('en-PH', {
        month: 'short',
        day: 'numeric',
      });
      const shortTime = dt.toLocaleTimeString('en-PH', {
        hour: 'numeric',
        minute: '2-digit',
      });
      const fullTimestamp = dt.toLocaleString('en-PH', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
      const dateLabel = (dayCounts.get(shortDate) || 0) > 1 ? `${shortDate}, ${shortTime}` : shortDate;

      if (ev.kind === 'origination') {
        runningBalance = Number((runningBalance + Number(ev.loan.totalPayablePhp || 0)).toFixed(2));
        points.push({
          key: `orig-${ev.loan.id}-${idx}`,
          dateLabel,
          fullTimestamp,
          remainingBalance: Math.max(0, runningBalance),
          cumulativePaid: runningPaid,
          paymentAmount: 0,
          interestPaid: 0,
          principalPaid: 0,
          eventLabel: `Loan #${String(ev.loan.id || '').slice(-6).toUpperCase()} Opened`,
          eventDetail: `${formatPhp(ev.loan.loanAmount)} principal + ${formatPhp(ev.loan.totalInterestPhp)} interest`,
          eventType: 'origination',
        });
      } else {
        const payAmt = Number(ev.payment.amountPhp || 0);
        runningPaid = Number((runningPaid + payAmt).toFixed(2));
        runningBalance = Math.max(0, Number((runningBalance - payAmt).toFixed(2)));
        points.push({
          key: `pay-${ev.payment.id}-${idx}`,
          dateLabel,
          fullTimestamp,
          remainingBalance: runningBalance,
          cumulativePaid: runningPaid,
          paymentAmount: payAmt,
          interestPaid: Number(ev.payment.interestPaidPhp || 0),
          principalPaid: Number(ev.payment.principalPaidPhp || 0),
          eventLabel: `${ev.payment.paymentMethod || 'Payment'} Payment · #${String(ev.payment.loanId || '').slice(-6).toUpperCase()}`,
          eventDetail: `Ref: ${ev.payment.referenceNumber}`,
          eventType: ev.payment.status === 'pending' ? 'pending' : 'verified',
        });
      }
    });

    const startingTotalPayable = Number(
      eligibleLoans.reduce((sum, l) => sum + Number(l.totalPayablePhp || 0), 0).toFixed(2)
    );

    // Ensure loans explicitly marked paid settle at 0 on the plotted curve too
    const allMarkedPaid = eligibleLoans.every((l) => l.status === 'paid');
    if (allMarkedPaid && points.length > 0 && runningBalance > 0) {
      runningBalance = 0;
      runningPaid = Math.max(runningPaid, startingTotalPayable);
      const settledTs = Math.max(
        ...eligibleLoans.map((l) => new Date(l.updatedAt || l.createdAt).getTime() || Date.now())
      );
      const settledDate = new Date(settledTs);
      points.push({
        key: 'settled-paid-off',
        dateLabel: settledDate.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' }),
        fullTimestamp: settledDate.toLocaleString('en-PH', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        }),
        remainingBalance: 0,
        cumulativePaid: runningPaid,
        paymentAmount: 0,
        interestPaid: 0,
        principalPaid: 0,
        eventLabel: 'Loan Fully Paid',
        eventDetail: 'Balance settled to ₱0.00',
        eventType: 'verified',
      });
    }

    // Add a "Current" anchor point if there is only 1 event so a continuous baseline renders cleanly
    if (points.length === 1) {
      const now = new Date();
      points.push({
        key: 'current-anchor',
        dateLabel: 'Current',
        fullTimestamp: now.toLocaleString('en-PH', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        }),
        remainingBalance: runningBalance,
        cumulativePaid: runningPaid,
        paymentAmount: 0,
        interestPaid: 0,
        principalPaid: 0,
        eventLabel: 'Current Remaining Balance',
        eventDetail: 'No verified payments recorded yet',
        eventType: 'current',
      });
    }

    // Extend a projected paydown line to the loan's due date (₱0.00 target) when balance remains
    let hasProjection = false;
    if (points.length > 0 && runningBalance > 0) {
      const latestMaturityMs = Math.max(
        ...eligibleLoans.map((l) => {
          const base = new Date(l.createdAt).getTime();
          const days = Math.max(5, Number(l.termDays) || 30);
          return (Number.isFinite(base) ? base : Date.now()) + days * 24 * 60 * 60 * 1000;
        })
      );
      const dueDate = new Date(latestMaturityMs);
      const lastPoint = points[points.length - 1];
      lastPoint.projectedBalance = runningBalance;
      points.push({
        key: 'projected-maturity',
        dateLabel: `Due ${dueDate.toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })}`,
        fullTimestamp: dueDate.toLocaleDateString('en-PH', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
        remainingBalance: null,
        cumulativePaid: null,
        projectedBalance: 0,
        paymentAmount: 0,
        interestPaid: 0,
        principalPaid: 0,
        eventLabel: 'Projected Full Payoff Target',
        eventDetail: `Scheduled maturity target (${formatPhp(runningBalance)} remaining)`,
        eventType: 'projected',
      });
      hasProjection = true;
    }

    const paidOffPercent =
      startingTotalPayable > 0
        ? Math.min(100, Math.round(((startingTotalPayable - runningBalance) / startingTotalPayable) * 100))
        : 0;

    return {
      points,
      startingTotalPayable,
      latestRemaining: runningBalance,
      latestCumulativePaid: runningPaid,
      pendingPaymentsInScope,
      paidOffPercent,
      hasProjection,
    };
  }, [myApplications, myPayments, historyFilterLoanId, includePendingInChart]);

  const activePayModalLoan = useMemo(
    () => myApplications.find((a) => a.id === payModalLoanId) || null,
    [myApplications, payModalLoanId]
  );

  const payModalPreview = useMemo(() => {
    if (!activePayModalLoan) return null;
    const stats = loanProgressMap.get(activePayModalLoan.id);
    const remBal = stats ? stats.remainingBalance : activePayModalLoan.totalPayablePhp;
    const remInt = stats ? stats.remainingInterest : activePayModalLoan.totalInterestPhp;
    const amt = Math.max(0, Number(payAmount) || 0);
    const interestPortion = Number(Math.min(amt, remInt).toFixed(2));
    const principalPortion = Number(Math.max(0, amt - interestPortion).toFixed(2));
    const nextBalance = Math.max(0, Number((remBal - amt).toFixed(2)));
    return { remBal, remInt, amt, interestPortion, principalPortion, nextBalance };
  }, [activePayModalLoan, loanProgressMap, payAmount]);

  const handlePhotoUpload = async (
    file: File | null | undefined,
    setter: (val: string) => void
  ) => {
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      setter(dataUrl);
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Image upload failed.' });
    }
  };

  const updateEmergencyContact = (
    idx: 0 | 1 | 2,
    field: keyof LoanEmergencyContact,
    value: string
  ) => {
    setEmergencyContacts((prev) => {
      const next: [LoanEmergencyContact, LoanEmergencyContact, LoanEmergencyContact] = [
        { ...prev[0] },
        { ...prev[1] },
        { ...prev[2] },
      ];
      next[idx] = { ...next[idx], [field]: value };
      return next;
    });
  };

  const handleSubmitLoan = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (!loanEnabled && !isAdmin) {
      setNotice({
        type: 'error',
        text: config.comingSoonMessage || 'Choy Loan is Coming Soon. Applications will open once activated by Admin.',
      });
      return;
    }
    const parsedAge = Number(age);
    if (!Number.isFinite(parsedAge) || parsedAge < 18) {
      setNotice({
        type: 'error',
        text: '18+ Age Requirement: Applicants under 18 years old are not eligible to apply for a loan.',
      });
      return;
    }
    if (!age18Confirmed) {
      setNotice({
        type: 'error',
        text: 'Please check the 18+ age reminder box confirming you are at least 18 years old before applying.',
      });
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/choy/loan/apply', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({
          completeName,
          addressBefore,
          currentAddress,
          mobileNumber1,
          mobileNumber2,
          age: Number(age),
          sex,
          civilStatus,
          validIdCategory,
          validIdFrontUrl,
          validIdBackUrl,
          selfieUrl,
          selfieWithIdUrl,
          receivingBankName,
          receivingBankAccount,
          accountType,
          loanAmount: Number(loanAmount),
          termDays: Number(selectedTermDays) || 30,
          emergencyContacts,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to submit loan application.');
      if (Array.isArray(data.myApplications)) setMyApplications(data.myApplications);
      setNotice({
        type: 'success',
        text: `Loan application submitted for ₱${Number(loanAmount).toLocaleString()}! Admin will review your documents shortly.`,
      });
      setValidIdFrontUrl('');
      setValidIdBackUrl('');
      setSelfieUrl('');
      setSelfieWithIdUrl('');
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Submission failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  const openRecordPaymentModal = (loan: LoanApplicationItem) => {
    const stats = loanProgressMap.get(loan.id);
    const defaultAmt = stats ? stats.remainingBalance : loan.totalPayablePhp;
    setPayModalLoanId(loan.id);
    setPayAmount(defaultAmt > 0 ? String(defaultAmt) : '');
    setPayMethod(config.bankOptions?.[0] || 'GCash');
    setPayRef('');
    setPayNote('');
    setPayReceiptUrl('');
  };

  const handleDownloadPaymentHistoryPdf = () => {
    setExportingPdf(true);
    setNotice(null);
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const marginX = 14;
      const contentWidth = pageWidth - marginX * 2;
      const now = new Date();
      const dateSlug = now.toISOString().slice(0, 10);
      const receiptCode = `CL-${dateSlug.replace(/-/g, '')}-${String(now.getTime()).slice(-4)}`;

      const scopedLoans =
        historyFilterLoanId !== 'all'
          ? myApplications.filter((a) => a.id === historyFilterLoanId)
          : myApplications;

      const scopedPayments = filteredPayments;

      // Scoped financial aggregates
      let scopedRemainingBalance = 0;
      let scopedRemainingInterest = 0;
      let scopedRemainingPrincipal = 0;
      let scopedTotalPaidVerified = 0;
      let scopedInterestPaid = 0;
      let scopedPrincipalPaid = 0;
      let scopedPendingTotal = 0;

      for (const loan of scopedLoans) {
        const stats = loanProgressMap.get(loan.id);
        const isActive = loan.status === 'approved' || loan.status === 'disbursed';
        if (stats) {
          if (isActive || historyFilterLoanId !== 'all') {
            scopedRemainingBalance += stats.remainingBalance;
            scopedRemainingInterest += stats.remainingInterest;
            scopedRemainingPrincipal += stats.remainingPrincipal;
          }
          scopedTotalPaidVerified += stats.verifiedPaidTotal;
          scopedInterestPaid += stats.verifiedInterestPaid;
          scopedPrincipalPaid += stats.verifiedPrincipalPaid;
          scopedPendingTotal += stats.pendingPaidTotal;
        }
      }

      const clipText = (text: string, maxWidthMm: number): string => {
        const clean = String(text || '').replace(/\s+/g, ' ').trim();
        if (!clean) return '-';
        if (doc.getTextWidth(clean) <= maxWidthMm) return clean;
        let out = clean;
        while (out.length > 1 && doc.getTextWidth(`${out}...`) > maxWidthMm) {
          out = out.slice(0, -1);
        }
        return `${out}...`;
      };

      // ==================== PAGE 1 HEADER BANNER ====================
      doc.setFillColor(6, 95, 70); // Emerald-800
      doc.rect(0, 0, pageWidth, 34, 'F');
      doc.setFillColor(16, 185, 129); // Emerald-500 accent rule
      doc.rect(0, 34, pageWidth, 1.4, 'F');

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.text('CHOY LOAN', marginX, 15);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(209, 250, 229);
      doc.text('Official Loan Payment History & Balance Receipt', marginX, 22);
      doc.setFontSize(8);
      doc.text(
        `Repayment Statement · ${myApplications.length} Loan Record${myApplications.length === 1 ? '' : 's'}`,
        marginX,
        28
      );

      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.text(`Receipt No: ${receiptCode}`, pageWidth - marginX, 15, { align: 'right' });
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(209, 250, 229);
      doc.text(
        `Generated: ${now.toLocaleString('en-PH', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        })}`,
        pageWidth - marginX,
        21,
        { align: 'right' }
      );
      doc.text(
        `Scope: ${
          historyFilterLoanId === 'all'
            ? 'All Loans'
            : `Loan #${historyFilterLoanId.slice(-6).toUpperCase()}`
        }  |  Status: ${historyFilterStatus.toUpperCase()}`,
        pageWidth - marginX,
        27,
        { align: 'right' }
      );

      let y = 42;

      // ==================== BORROWER INFO CARD ====================
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.3);
      doc.roundedRect(marginX, y, contentWidth, 18, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text('BORROWER NAME', marginX + 4, y + 5.5);
      doc.text('ACCOUNT ID', marginX + 74, y + 5.5);
      doc.text('CONTACT / PHONE', marginX + 126, y + 5.5);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(clipText(currentUser.name || 'Member', 64), marginX + 4, y + 12.5);
      doc.setFont('helvetica', 'normal');
      doc.text(`#${String(currentUser.id || '').slice(-8).toUpperCase()}`, marginX + 74, y + 12.5);
      doc.text(clipText(currentUser.phone || 'Not provided', 50), marginX + 126, y + 12.5);

      y += 24;

      // ==================== 4-CARD SUMMARY STRIP ====================
      const cardGap = 3.5;
      const cardW = (contentWidth - cardGap * 3) / 4;
      const cardH = 22;
      const summaryCards: Array<{
        title: string;
        value: string;
        sub: string;
        valueRgb: [number, number, number];
      }> = [
        {
          title: 'CURRENT BALANCE',
          value: formatPdfPhp(scopedRemainingBalance),
          sub: `${scopedLoans.filter((l) => l.status === 'approved' || l.status === 'disbursed').length} active loan(s)`,
          valueRgb: [190, 18, 60],
        },
        {
          title: 'TOTAL PAID (VERIFIED)',
          value: formatPdfPhp(scopedTotalPaidVerified),
          sub: scopedPendingTotal > 0 ? `+ ${formatPdfPhp(scopedPendingTotal)} pending` : `${scopedPayments.filter((p) => p.status === 'verified').length} verified payment(s)`,
          valueRgb: [5, 150, 105],
        },
        {
          title: 'INTEREST PAID',
          value: formatPdfPhp(scopedInterestPaid),
          sub: `Rem: ${formatPdfPhp(scopedRemainingInterest)}`,
          valueRgb: [180, 83, 9],
        },
        {
          title: 'PRINCIPAL PAID',
          value: formatPdfPhp(scopedPrincipalPaid),
          sub: `Rem: ${formatPdfPhp(scopedRemainingPrincipal)}`,
          valueRgb: [15, 23, 42],
        },
      ];

      summaryCards.forEach((card, idx) => {
        const cx = marginX + idx * (cardW + cardGap);
        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(203, 213, 225);
        doc.roundedRect(cx, y, cardW, cardH, 2, 2, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(6.8);
        doc.setTextColor(100, 116, 139);
        doc.text(card.title, cx + 3, y + 5.5);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(card.valueRgb[0], card.valueRgb[1], card.valueRgb[2]);
        doc.text(clipText(card.value, cardW - 6), cx + 3, y + 12.8);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.8);
        doc.setTextColor(100, 116, 139);
        doc.text(clipText(card.sub, cardW - 6), cx + 3, y + 18.5);
      });

      y += cardH + 9;

      const ensureSpace = (neededMm: number, onNewPage?: () => void) => {
        if (y + neededMm > pageHeight - 20) {
          doc.addPage();
          y = 18;
          onNewPage?.();
        }
      };

      // ==================== SECTION 1: LOAN ACCOUNTS & INTEREST DETAILS ====================
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(`1. Loan Accounts & Interest Breakdown (${scopedLoans.length})`, marginX, y);
      y += 4;

      const drawLoansTableHeader = () => {
        doc.setFillColor(15, 23, 42);
        doc.rect(marginX, y, contentWidth, 7.5, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.2);
        doc.setTextColor(255, 255, 255);
        doc.text('LOAN ID', marginX + 2, y + 5);
        doc.text('STATUS', marginX + 24, y + 5);
        doc.text('PRINCIPAL', marginX + 67, y + 5, { align: 'right' });
        doc.text('INTEREST TERMS', marginX + 101, y + 5, { align: 'right' });
        doc.text('INT. PAID / REM', marginX + 135, y + 5, { align: 'right' });
        doc.text('PAID TOTAL', marginX + 159, y + 5, { align: 'right' });
        doc.text('BALANCE', marginX + contentWidth - 2, y + 5, { align: 'right' });
        y += 7.5;
      };

      drawLoansTableHeader();

      if (scopedLoans.length === 0) {
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(226, 232, 240);
        doc.rect(marginX, y, contentWidth, 10, 'FD');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text('No loan accounts found for this selection.', marginX + 4, y + 6.5);
        y += 14;
      } else {
        scopedLoans.forEach((loan, idx) => {
          ensureSpace(11, drawLoansTableHeader);
          const stats = loanProgressMap.get(loan.id) || {
            verifiedPaidTotal: 0,
            pendingPaidTotal: 0,
            verifiedInterestPaid: 0,
            verifiedPrincipalPaid: 0,
            remainingBalance: loan.status === 'paid' ? 0 : loan.totalPayablePhp,
            remainingInterest: loan.status === 'paid' ? 0 : loan.totalInterestPhp,
            remainingPrincipal: loan.status === 'paid' ? 0 : loan.loanAmount,
            progressPercent: loan.status === 'paid' ? 100 : 0,
            paymentCount: 0,
          };

          const rowH = 10.5;
          if (idx % 2 === 1) {
            doc.setFillColor(248, 250, 252);
            doc.rect(marginX, y, contentWidth, rowH, 'F');
          }
          doc.setDrawColor(226, 232, 240);
          doc.setLineWidth(0.2);
          doc.line(marginX, y + rowH, marginX + contentWidth, y + rowH);

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.8);
          doc.setTextColor(15, 23, 42);
          doc.text(`#${String(loan.id || '').slice(-6).toUpperCase()}`, marginX + 2, y + 4.4);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(6.6);
          doc.setTextColor(100, 116, 139);
          doc.text(
            new Date(loan.createdAt).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: '2-digit' }),
            marginX + 2,
            y + 8.6
          );

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.2);
          doc.setTextColor(
            loan.status === 'paid' || loan.status === 'approved'
              ? 5
              : loan.status === 'rejected'
              ? 190
              : 30,
            loan.status === 'paid' || loan.status === 'approved'
              ? 150
              : loan.status === 'rejected'
              ? 18
              : 64,
            loan.status === 'paid' || loan.status === 'approved'
              ? 105
              : loan.status === 'rejected'
              ? 60
              : 175
          );
          doc.text(String(loan.status || 'pending').toUpperCase(), marginX + 24, y + 6.2);

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.6);
          doc.setTextColor(15, 23, 42);
          doc.text(formatPdfPhp(loan.loanAmount), marginX + 67, y + 6.2, { align: 'right' });

          doc.text(formatPdfPhp(loan.totalInterestPhp), marginX + 101, y + 4.4, { align: 'right' });
          doc.setFontSize(6.4);
          doc.setTextColor(100, 116, 139);
          doc.text(
            `${loan.termDays} days`,
            marginX + 101,
            y + 8.6,
            { align: 'right' }
          );

          doc.setFontSize(7.4);
          doc.setTextColor(180, 83, 9);
          doc.text(formatPdfPhp(stats.verifiedInterestPaid), marginX + 135, y + 4.4, { align: 'right' });
          doc.setFontSize(6.4);
          doc.setTextColor(100, 116, 139);
          doc.text(`Rem: ${formatPdfPhp(stats.remainingInterest)}`, marginX + 135, y + 8.6, { align: 'right' });

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.5);
          doc.setTextColor(5, 150, 105);
          doc.text(formatPdfPhp(stats.verifiedPaidTotal), marginX + 159, y + 6.2, { align: 'right' });

          doc.setTextColor(stats.remainingBalance > 0 ? 190 : 5, stats.remainingBalance > 0 ? 18 : 150, stats.remainingBalance > 0 ? 60 : 105);
          doc.text(formatPdfPhp(stats.remainingBalance), marginX + contentWidth - 2, y + 6.2, { align: 'right' });

          y += rowH;
        });
        y += 8;
      }

      // ==================== SECTION 2: PAYMENT HISTORY LEDGER ====================
      ensureSpace(24);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(15, 23, 42);
      doc.text(`2. Past Payments Ledger (${scopedPayments.length})`, marginX, y);
      y += 4;

      const drawPaymentsTableHeader = () => {
        doc.setFillColor(6, 95, 70);
        doc.rect(marginX, y, contentWidth, 7.5, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.2);
        doc.setTextColor(255, 255, 255);
        doc.text('DATE & TIME', marginX + 2, y + 5);
        doc.text('LOAN', marginX + 31, y + 5);
        doc.text('METHOD & REF #', marginX + 49, y + 5);
        doc.text('INTEREST', marginX + 113, y + 5, { align: 'right' });
        doc.text('PRINCIPAL', marginX + 137, y + 5, { align: 'right' });
        doc.text('TOTAL PAID', marginX + 162, y + 5, { align: 'right' });
        doc.text('STATUS', marginX + contentWidth - 2, y + 5, { align: 'right' });
        y += 7.5;
      };

      drawPaymentsTableHeader();

      if (scopedPayments.length === 0) {
        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(226, 232, 240);
        doc.rect(marginX, y, contentWidth, 11, 'FD');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(100, 116, 139);
        doc.text('No payment transactions recorded for the selected loan or status filter.', marginX + 4, y + 6.8);
        y += 14;
      } else {
        let sumInterest = 0;
        let sumPrincipal = 0;
        let sumTotal = 0;

        scopedPayments.forEach((pay, idx) => {
          ensureSpace(11, drawPaymentsTableHeader);
          const rowH = 10.5;
          if (idx % 2 === 1) {
            doc.setFillColor(248, 250, 252);
            doc.rect(marginX, y, contentWidth, rowH, 'F');
          }
          doc.setDrawColor(226, 232, 240);
          doc.setLineWidth(0.2);
          doc.line(marginX, y + rowH, marginX + contentWidth, y + rowH);

          const dt = new Date(pay.paidAt || pay.createdAt);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.4);
          doc.setTextColor(15, 23, 42);
          doc.text(
            dt.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }),
            marginX + 2,
            y + 4.4
          );
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(6.5);
          doc.setTextColor(100, 116, 139);
          doc.text(
            dt.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' }),
            marginX + 2,
            y + 8.6
          );

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.4);
          doc.setTextColor(6, 95, 70);
          doc.text(`#${String(pay.loanId || '').slice(-6).toUpperCase()}`, marginX + 31, y + 6.2);

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7.4);
          doc.setTextColor(15, 23, 42);
          doc.text(clipText(pay.paymentMethod, 40), marginX + 49, y + 4.4);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(6.4);
          doc.setTextColor(100, 116, 139);
          doc.text(clipText(`Ref: ${pay.referenceNumber || '-'}`, 40), marginX + 49, y + 8.6);

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.5);
          doc.setTextColor(180, 83, 9);
          doc.text(formatPdfPhp(pay.interestPaidPhp), marginX + 113, y + 6.2, { align: 'right' });

          doc.setTextColor(15, 23, 42);
          doc.text(formatPdfPhp(pay.principalPaidPhp), marginX + 137, y + 6.2, { align: 'right' });

          doc.setFont('helvetica', 'bold');
          doc.setTextColor(5, 150, 105);
          doc.text(formatPdfPhp(pay.amountPhp), marginX + 162, y + 6.2, { align: 'right' });

          doc.setFont('helvetica', 'bold');
          doc.setFontSize(7);
          if (pay.status === 'verified') {
            doc.setTextColor(5, 150, 105);
          } else if (pay.status === 'pending') {
            doc.setTextColor(180, 83, 9);
          } else {
            doc.setTextColor(190, 18, 60);
          }
          doc.text(String(pay.status || 'pending').toUpperCase(), marginX + contentWidth - 2, y + 6.2, { align: 'right' });

          if (pay.status !== 'rejected') {
            sumInterest += Number(pay.interestPaidPhp || 0);
            sumPrincipal += Number(pay.principalPaidPhp || 0);
            sumTotal += Number(pay.amountPhp || 0);
          }

          y += rowH;
        });

        // Ledger Totals Row
        ensureSpace(12);
        doc.setFillColor(236, 253, 245);
        doc.setDrawColor(16, 185, 129);
        doc.setLineWidth(0.35);
        doc.rect(marginX, y, contentWidth, 9, 'FD');

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.8);
        doc.setTextColor(6, 95, 70);
        doc.text('LISTED TOTALS (EXCL. REJECTED)', marginX + 2, y + 5.8);
        doc.setTextColor(180, 83, 9);
        doc.text(formatPdfPhp(sumInterest), marginX + 113, y + 5.8, { align: 'right' });
        doc.setTextColor(15, 23, 42);
        doc.text(formatPdfPhp(sumPrincipal), marginX + 137, y + 5.8, { align: 'right' });
        doc.setTextColor(5, 150, 105);
        doc.text(formatPdfPhp(sumTotal), marginX + 162, y + 5.8, { align: 'right' });
        y += 12;
      }

      // ==================== OFFICIAL FOOTER ON EVERY PAGE ====================
      const totalPages = doc.getNumberOfPages();
      for (let pageIdx = 1; pageIdx <= totalPages; pageIdx += 1) {
        doc.setPage(pageIdx);
        doc.setDrawColor(203, 213, 225);
        doc.setLineWidth(0.25);
        doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.2);
        doc.setTextColor(100, 116, 139);
        doc.text(
          'Choy Chat - Choy Loan Official Payment Receipt  |  All amounts in Philippine Peso (PHP)',
          marginX,
          pageHeight - 8
        );
        doc.text(`Page ${pageIdx} of ${totalPages}`, pageWidth - marginX, pageHeight - 8, { align: 'right' });
      }

      const scopeSlug =
        historyFilterLoanId === 'all'
          ? 'All-Loans'
          : `Loan-${historyFilterLoanId.slice(-6).toUpperCase()}`;
      doc.save(`ChoyLoan-Payment-Receipt-${scopeSlug}-${dateSlug}.pdf`);
      setNotice({
        type: 'success',
        text: `PDF receipt downloaded (${receiptCode}).`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to generate PDF receipt.',
      });
    } finally {
      setExportingPdf(false);
    }
  };

  const handleSubmitLoanPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalLoanId) return;
    setSubmittingPayment(true);
    setNotice(null);
    try {
      const res = await fetch('/api/choy/loan/payments', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({
          loanId: payModalLoanId,
          amountPhp: Number(payAmount),
          paymentMethod: payMethod,
          referenceNumber: payRef,
          note: payNote,
          receiptImageUrl: payReceiptUrl || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to submit payment.');
      if (Array.isArray(data.myApplications)) setMyApplications(data.myApplications);
      if (Array.isArray(data.myPayments)) setMyPayments(data.myPayments);
      if (Array.isArray(data.applications)) setAllApplications(data.applications);
      if (Array.isArray(data.payments)) setAllPayments(data.payments);
      setPayModalLoanId(null);
      setNotice({
        type: 'success',
        text: isAdmin
          ? `Payment of ${formatPhp(Number(payAmount))} recorded & verified!`
          : `Payment of ${formatPhp(Number(payAmount))} submitted! It will reflect in your verified balance once confirmed by Admin.`,
      });
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Payment submission failed.' });
    } finally {
      setSubmittingPayment(false);
    }
  };

  const handleReviewLoanPayment = async (payId: string, status: 'verified' | 'rejected') => {
    setReviewingPayId(payId);
    setNotice(null);
    try {
      const res = await fetch(`/api/choy/admin/loan/payments/${encodeURIComponent(payId)}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({
          status,
          rejectionReason: paymentRejectReasons[payId] || '',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to update loan payment.');
      if (Array.isArray(data.payments)) setAllPayments(data.payments);
      if (Array.isArray(data.applications)) setAllApplications(data.applications);
      setNotice({
        type: 'success',
        text: `Loan payment marked as ${status.toUpperCase()}.`,
      });
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Payment review failed.' });
    } finally {
      setReviewingPayId(null);
    }
  };

  const handleSaveAdminConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setNotice(null);
    try {
      const parsedPresets = presetText
        .split(/[,\s]+/)
        .map((v) => Math.round(Number(v.replace(/[^0-9.]/g, ''))))
        .filter((n) => Number.isFinite(n) && n > 0);
      const parsedBanks = banksText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const parsedAccountTypes = accountTypesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch('/api/choy/admin/loan/config', {
        method: 'PUT',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({
          enabled: loanEnabled,
          minAmount: Number(adminDraft.minAmount),
          maxAmount: Number(adminDraft.maxAmount),
          presetAmounts: parsedPresets,
          interestRatePer5DaysPercent: Number(adminDraft.interestRatePer5DaysPercent),
          extendedRatePer5DaysPercent: Number(adminDraft.extendedRatePer5DaysPercent ?? 3),
          termDays: Number(adminDraft.termDays),
          minTermDays: 30,
          maxTermDays: 60,
          bankOptions: parsedBanks,
          accountTypes: parsedAccountTypes,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to save Admin Loan Setup.');
      if (data.config) {
        setConfig(data.config);
        setAdminDraft(data.config);
      }
      setLoanEnabled(Boolean(data.loanEnabled));
      onConfigSynced?.(Boolean(data.loanEnabled));
      setNotice({
        type: 'success',
        text: 'Admin Loan Setup saved!',
      });
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Failed to save Loan setup.' });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleToggleLoanFeature = async (nextEnabled: boolean) => {
    setTogglingLoanFeature(true);
    setNotice(null);
    try {
      const res = await fetch('/api/choy/admin/loan/config', {
        method: 'PUT',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({ enabled: nextEnabled }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to update Loan toggle.');
      const resolvedEnabled = Boolean(data.loanEnabled);
      setLoanEnabled(resolvedEnabled);
      setConfig((prev) => ({ ...prev, ...(data.config || {}), enabled: resolvedEnabled }));
      setAdminDraft((prev) => ({ ...prev, ...(data.config || {}), enabled: resolvedEnabled }));
      onConfigSynced?.(resolvedEnabled);
      setNotice({
        type: 'success',
        text: resolvedEnabled
          ? 'Loan is now ENABLED for all members.'
          : 'Loan is now DISABLED — Coming Soon will appear for members.',
      });
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Failed to toggle Loan status.' });
    } finally {
      setTogglingLoanFeature(false);
    }
  };

  const handleUpdateApplicationStatus = async (
    appId: string,
    status: 'pending' | 'approved' | 'rejected' | 'disbursed' | 'paid'
  ) => {
    setReviewingAppId(appId);
    setNotice(null);
    try {
      const res = await fetch(`/api/choy/admin/loan/applications/${encodeURIComponent(appId)}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({
          status,
          adminNote: adminNotesById[appId] || '',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to update loan application.');
      if (Array.isArray(data.applications)) setAllApplications(data.applications);
      setNotice({ type: 'success', text: `Application marked as ${status.toUpperCase()}.` });
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Update failed.' });
    } finally {
      setReviewingAppId(null);
    }
  };

  const renderStatusPill = (status: LoanApplicationItem['status']) => {
    const styles: Record<LoanApplicationItem['status'], string> = {
      pending: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
      approved: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
      disbursed: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/30',
      paid: 'bg-teal-500/15 text-teal-600 dark:text-teal-300 border-teal-500/30',
      rejected: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30',
    };
    return (
      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase border ${styles[status]}`}>
        {status}
      </span>
    );
  };

  const renderPaymentStatusPill = (status: LoanPaymentItem['status']) => {
    const styles: Record<LoanPaymentItem['status'], string> = {
      verified: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
      pending: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30',
      rejected: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30',
    };
    return (
      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${styles[status]}`}>
        {status}
      </span>
    );
  };

  const inputClass = `w-full px-3.5 py-2.5 rounded-xl border ${theme.cardBorder} bg-white/80 dark:bg-emerald-950/70 ${theme.textMain} text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500`;
  const labelClass = `block text-xs font-bold uppercase tracking-wide ${theme.textMuted} mb-1.5`;

  return (
    <div className="max-w-5xl mx-auto p-3 sm:p-6 space-y-5">
      {/* Header Banner + View Switcher */}
      <div className={`rounded-2xl border ${theme.cardBorder} ${theme.cardBg} p-5 shadow-lg bg-gradient-to-r from-amber-500/10 via-emerald-500/10 to-transparent`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-lg shrink-0">
              <Banknote className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className={`text-xl sm:text-2xl font-black tracking-tight ${theme.textMain}`}>Choy Loan</h1>
                {!loanEnabled && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-500/40">
                    <Clock className="w-3 h-3" />
                    Coming Soon
                  </span>
                )}
              </div>
              <p className={`text-xs sm:text-sm mt-1 ${theme.textMuted}`}>
                Flexible community loan · Pay within 30 to 60 days
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-black/5 dark:bg-black/25 px-3 py-1.5 shrink-0">
                <span className={`text-[11px] font-extrabold ${loanEnabled ? 'text-emerald-600 dark:text-emerald-300' : 'text-amber-600 dark:text-amber-300'}`}>
                  {loanEnabled ? 'Loan ON' : 'OFF · Coming Soon'}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={loanEnabled}
                  aria-label="Enable or disable Loan"
                  disabled={togglingLoanFeature}
                  onClick={() => void handleToggleLoanFeature(!loanEnabled)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-50 ${
                    loanEnabled ? 'bg-emerald-600' : 'bg-slate-400 dark:bg-slate-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
                      loanEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            )}
            <div className="inline-flex flex-wrap rounded-xl border border-emerald-500/30 p-1 bg-black/5 dark:bg-black/30 gap-1">
              <button
                type="button"
                onClick={() => switchMode('dashboard')}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                  activeMode === 'dashboard'
                    ? 'bg-emerald-600 text-white shadow'
                    : `${theme.textMuted} hover:text-emerald-500`
                }`}
              >
                Loan Form
              </button>
              <button
                type="button"
                onClick={() => switchMode('history')}
                className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition inline-flex items-center gap-1.5 ${
                  activeMode === 'history'
                    ? 'bg-sky-600 text-white shadow'
                    : `${theme.textMuted} hover:text-sky-500`
                }`}
              >
                <History className="w-3.5 h-3.5" />
                Loan Payment History
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => switchMode('admin')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${
                    activeMode === 'admin'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : `${theme.textMuted} hover:text-amber-400`
                  }`}
                >
                  Admin Loan Setup
                </button>
              )}
            </div>
            {activeMode === 'history' && (
              <button
                type="button"
                disabled={loading || exportingPdf}
                onClick={handleDownloadPaymentHistoryPdf}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow whitespace-nowrap shrink-0 transition"
              >
                {exportingPdf ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                {exportingPdf ? 'Generating...' : 'Download PDF'}
              </button>
            )}
            <button
              type="button"
              onClick={() => void loadLoanData()}
              className={`px-3 py-2 rounded-xl border ${theme.cardBorder} ${theme.textMain} hover:bg-emerald-500/10 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Disabled / Coming Soon notice (visible only when Loan is disabled) */}
      {!loanEnabled && activeMode === 'dashboard' && (
        <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm">
              <div className="font-black text-amber-700 dark:text-amber-300 uppercase tracking-wide">
                Coming Soon
              </div>
              <p className={`mt-0.5 ${theme.textMain}`}>
                Loan is currently disabled. Members see <strong>Coming Soon</strong> until enabled.
              </p>
            </div>
          </div>
          {isAdmin && (
            <button
              type="button"
              disabled={togglingLoanFeature}
              onClick={() => void handleToggleLoanFeature(true)}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow disabled:opacity-50"
            >
              {togglingLoanFeature ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Power className="w-3.5 h-3.5" />}
              Enable Loan
            </button>
          )}
        </div>
      )}

      {/* Automated Push Notification Loan Due Reminder Settings */}
      {!loading && activeMode !== 'admin' && (() => {
        const isRemindersActive = reminderPrefs.enabled && notifPermission === 'granted';
        const isPushConnected = isRemindersActive && pushSubscriptionCount > 0;
        return (
          <div className={`rounded-2xl border ${theme.cardBorder} ${theme.cardBg} p-4 sm:p-5 shadow-sm space-y-3.5`}>
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isRemindersActive
                      ? 'bg-blue-600/15 text-blue-600 dark:bg-sky-500/20 dark:text-sky-400'
                      : urgentDueLoans.length > 0
                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      : 'bg-slate-500/10 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {isRemindersActive ? (
                    <BellRing className="w-5 h-5" />
                  ) : notifPermission === 'denied' ? (
                    <BellOff className="w-5 h-5" />
                  ) : (
                    <Bell className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className={`text-sm sm:text-base font-black ${theme.textMain}`}>
                    Automated Due Date Push Reminders
                  </h2>
                  <div className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs mt-0.5 ${theme.textMuted}`}>
                    <span className="inline-flex items-center gap-1">
                      <Smartphone className="w-3.5 h-3.5 shrink-0 opacity-75" />
                      Status:{' '}
                      <strong
                        className={
                          isRemindersActive
                            ? 'text-blue-600 dark:text-sky-400'
                            : notifPermission === 'denied'
                            ? 'text-rose-600 dark:text-rose-400'
                            : theme.textMain
                        }
                      >
                        {notifPermission === 'unsupported'
                          ? 'Unsupported Browser'
                          : notifPermission === 'denied'
                          ? 'Blocked in Browser'
                          : isPushConnected
                          ? `Push Active (${pushSubscriptionCount} device${pushSubscriptionCount === 1 ? '' : 's'})`
                          : isRemindersActive
                          ? 'Browser Alerts Active'
                          : 'Paused'}
                      </strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      Notify{' '}
                      <strong className={theme.textMain}>
                        {reminderPrefs.leadDays}d before due
                      </strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Repeat:{' '}
                      <strong className={theme.textMain}>
                        {reminderPrefs.repeatIntervalHours === 24
                          ? 'Daily'
                          : `Every ${reminderPrefs.repeatIntervalHours}h`}
                      </strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      Monitoring {activeLoanDueItems.length} active loan{activeLoanDueItems.length === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Settings Switch Toggle */}
              <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                <span className={`text-xs font-bold ${theme.textMain}`}>
                  {isRemindersActive ? 'Push Reminders On' : 'Push Reminders Off'}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isRemindersActive}
                  aria-label="Toggle automated loan due date push notifications"
                  disabled={notifPermission === 'unsupported' || savingReminderPrefs}
                  onClick={() => void handleToggleLoanReminders()}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500/40 disabled:opacity-50 ${
                    isRemindersActive
                      ? 'bg-blue-600 border-blue-500'
                      : 'bg-slate-300 dark:bg-slate-700 border-slate-400/40 dark:border-slate-600'
                  }`}
                >
                  <span
                    className={`inline-flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-sm transition-transform ${
                      isRemindersActive ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  >
                    {savingReminderPrefs && (
                      <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
                    )}
                  </span>
                </button>
              </div>
            </div>

            {/* Reminder Schedule Configuration Bar */}
            <div className={`flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t ${theme.cardBorder}`}>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <span className={theme.textMuted}>Notify:</span>
                  <select
                    aria-label="Notify days before loan due date"
                    value={reminderPrefs.leadDays}
                    disabled={savingReminderPrefs}
                    onChange={(e) => void handleChangeReminderLeadDays(Number(e.target.value))}
                    className={`px-2.5 py-1.5 rounded-xl border ${theme.cardBorder} bg-white/85 dark:bg-slate-900/80 ${theme.textMain} text-xs font-bold whitespace-nowrap`}
                  >
                    <option value={1}>1 day before due</option>
                    <option value={3}>3 days before due</option>
                    <option value={5}>5 days before due</option>
                    <option value={7}>7 days before due</option>
                  </select>
                </label>

                <label className="inline-flex items-center gap-1.5 text-xs font-semibold">
                  <span className={theme.textMuted}>Frequency:</span>
                  <select
                    aria-label="Reminder recurrence interval"
                    value={reminderPrefs.repeatIntervalHours}
                    disabled={savingReminderPrefs}
                    onChange={(e) => void handleChangeReminderCadence(Number(e.target.value))}
                    className={`px-2.5 py-1.5 rounded-xl border ${theme.cardBorder} bg-white/85 dark:bg-slate-900/80 ${theme.textMain} text-xs font-bold whitespace-nowrap`}
                  >
                    <option value={24}>Daily (24h)</option>
                    <option value={12}>Every 12h</option>
                    <option value={6}>Every 6h</option>
                  </select>
                </label>
              </div>

              <button
                type="button"
                onClick={() => void handleSendTestLoanAlert()}
                disabled={notifPermission === 'unsupported' || sendingTestPush}
                className={`px-3 py-1.5 rounded-xl border ${theme.cardBorder} ${theme.textMain} hover:bg-blue-600/10 hover:border-blue-500/40 disabled:opacity-50 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition`}
              >
                {sendingTestPush ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600 dark:text-sky-400" />
                ) : (
                  <Send className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400" />
                )}
                Send Test Push
              </button>
            </div>

            {/* Urgent Loans Within Configured Pre-Due Window or Overdue */}
            {urgentDueLoans.length > 0 && (
              <div className="space-y-2 pt-1">
                {urgentDueLoans.map((item) => {
                  const loanObj = myApplications.find((a) => a.id === item.loanId);
                  const isOverdue = item.urgency === 'overdue';
                  const dueLabel = new Date(item.dueDateIso).toLocaleDateString('en-PH', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  });
                  return (
                    <div
                      key={item.loanId}
                      className={`rounded-xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isOverdue
                          ? 'bg-rose-500/10 border-rose-500/35'
                          : 'bg-amber-500/10 border-amber-500/35'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 text-xs">
                        <CalendarClock
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            isOverdue ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'
                          }`}
                        />
                        <div>
                          <div className={`font-black ${theme.textMain}`}>
                            Loan #{item.loanCode} ·{' '}
                            <span className={isOverdue ? 'text-rose-600 dark:text-rose-400' : 'text-amber-700 dark:text-amber-300'}>
                              {describeDueCountdown(item.daysUntilDue)}
                            </span>
                          </div>
                          <div className={`text-[11px] mt-0.5 tabular-nums ${theme.textMuted}`}>
                            Remaining Balance: <strong className={theme.textMain}>{formatPhp(item.remainingBalance)}</strong> ·
                            Interest Left: <strong className={theme.textMain}>{formatPhp(item.remainingInterest)}</strong> ·
                            Due {dueLabel}
                          </div>
                        </div>
                      </div>

                      {loanObj && (
                        <button
                          type="button"
                          onClick={() => openRecordPaymentModal(loanObj)}
                          className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-center shadow-sm"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          Pay Now
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Scheduled Next Reminder Info when active loans are beyond lead window */}
            {urgentDueLoans.length === 0 && nextUpcomingLoan && (
              <div className={`text-xs flex flex-wrap items-center gap-x-2 gap-y-1 pt-2 border-t ${theme.cardBorder} ${theme.textMuted}`}>
                <CalendarClock className="w-3.5 h-3.5 text-blue-600 dark:text-sky-400 shrink-0" />
                <span>
                  Next automated push reminder starts{' '}
                  <strong className={theme.textMain}>
                    {new Date(nextUpcomingLoan.reminderStartIso).toLocaleDateString('en-PH', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </strong>{' '}
                  ({reminderPrefs.leadDays} day{reminderPrefs.leadDays === 1 ? '' : 's'} before Loan #{nextUpcomingLoan.loanCode} due{' '}
                  {new Date(nextUpcomingLoan.dueDateIso).toLocaleDateString('en-PH', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                  {' · '}
                  <span className="tabular-nums font-bold">{formatPhp(nextUpcomingLoan.remainingBalance)}</span> remaining).
                </span>
              </div>
            )}

            {notifPermission === 'denied' && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                Push notifications are currently blocked for this site. Re-enable notifications in your browser site settings to receive automated due date alerts while in-app banners stay active.
              </p>
            )}
          </div>
        );
      })()}

      {notice && (
        <div
          className={`p-3.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-2.5 ${
            notice.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300'
          }`}
        >
          {notice.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {loading ? (
        <div className={`p-10 rounded-2xl border ${theme.cardBorder} ${theme.cardBg} flex items-center justify-center gap-2 ${theme.textMuted}`}>
          <Loader2 className="w-5 h-5 animate-spin text-emerald-500" />
          <span className="text-sm font-semibold">Loading Choy Loan...</span>
        </div>
      ) : activeMode === 'history' ? (
        /* ==================== LOAN PAYMENT HISTORY VIEW ==================== */
        <div className="space-y-6">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-2xl p-4 bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-md">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-emerald-100">
                <span>Remaining Active Balance</span>
                <Wallet className="w-4 h-4 text-emerald-200" />
              </div>
              <div className="text-2xl font-black mt-1 tabular-nums">
                {formatPhp(historySummary.totalRemainingBalance)}
              </div>
              <div className="text-[11px] text-emerald-100 mt-1">
                Across {historySummary.activeCount} active loan{historySummary.activeCount === 1 ? '' : 's'}
                {historySummary.paidCount > 0 ? ` · ${historySummary.paidCount} paid off` : ''}
              </div>
            </div>

            <div className={`rounded-2xl p-4 border ${theme.cardBorder} ${theme.cardBg} shadow-sm`}>
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                <span>Total Paid (Verified)</span>
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <div className={`text-2xl font-black mt-1 tabular-nums ${theme.textMain}`}>
                {formatPhp(historySummary.totalPaidVerified)}
              </div>
              <div className={`text-[11px] mt-1 ${theme.textMuted}`}>
                {historySummary.totalPendingPhp > 0
                  ? `+ ${formatPhp(historySummary.totalPendingPhp)} pending verification`
                  : 'All recorded payments up to date'}
              </div>
            </div>

            <div className={`rounded-2xl p-4 border ${theme.cardBorder} ${theme.cardBg} shadow-sm`}>
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-amber-600 dark:text-amber-400">
                <span>Interest Paid</span>
                <Percent className="w-4 h-4" />
              </div>
              <div className={`text-2xl font-black mt-1 tabular-nums ${theme.textMain}`}>
                {formatPhp(historySummary.totalInterestPaid)}
              </div>
              <div className={`text-[11px] mt-1 ${theme.textMuted}`}>
                Remaining interest: <strong className={theme.textMain}>{formatPhp(historySummary.totalRemainingInterest)}</strong>
              </div>
            </div>

            <div className={`rounded-2xl p-4 border ${theme.cardBorder} ${theme.cardBg} shadow-sm`}>
              <div className="flex items-center justify-between text-[11px] font-bold uppercase text-sky-600 dark:text-sky-400">
                <span>Payments Recorded</span>
                <Receipt className="w-4 h-4" />
              </div>
              <div className={`text-2xl font-black mt-1 tabular-nums ${theme.textMain}`}>
                {myPayments.length}
              </div>
              <div className={`text-[11px] mt-1 ${theme.textMuted}`}>
                {myPayments.filter((p) => p.status === 'verified').length} verified ·{' '}
                {myPayments.filter((p) => p.status === 'pending').length} pending
              </div>
            </div>
          </div>

          {/* Declining Loan Balance vs. Payment History Line Chart */}
          <div className={`rounded-2xl border ${theme.cardBorder} ${theme.cardBg} p-5 shadow-lg space-y-4`}>
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
              <div>
                <h2 className={`text-base sm:text-lg font-black ${theme.textMain} flex items-center gap-2`}>
                  <TrendingDown className="w-5 h-5 text-emerald-500 shrink-0" />
                  Loan Balance Paydown Over Time
                </h2>
                <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs mt-1 ${theme.textMuted}`}>
                  <span>
                    Total Payable:{' '}
                    <strong className={`tabular-nums ${theme.textMain}`}>
                      {formatPhp(balanceChartMeta.startingTotalPayable)}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Remaining:{' '}
                    <strong className="tabular-nums text-rose-600 dark:text-rose-400">
                      {formatPhp(balanceChartMeta.latestRemaining)}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    Paid Down:{' '}
                    <strong className="tabular-nums text-emerald-600 dark:text-emerald-400">
                      {balanceChartMeta.paidOffPercent}%
                    </strong>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Filter balance chart by loan"
                  value={historyFilterLoanId}
                  onChange={(e) => setHistoryFilterLoanId(e.target.value)}
                  className={`px-3 py-1.5 rounded-xl border ${theme.cardBorder} bg-white/80 dark:bg-emerald-950/80 ${theme.textMain} text-xs font-bold whitespace-nowrap`}
                >
                  <option value="all">All Active &amp; Paid Loans</option>
                  {myApplications.map((a) => (
                    <option key={a.id} value={a.id}>
                      Loan #{a.id.slice(-6).toUpperCase()} (₱{a.loanAmount.toLocaleString()})
                    </option>
                  ))}
                </select>

                {balanceChartMeta.pendingPaymentsInScope > 0 && (
                  <button
                    type="button"
                    onClick={() => setIncludePendingInChart((v) => !v)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition whitespace-nowrap shrink-0 ${
                      includePendingInChart
                        ? 'bg-amber-500/20 border-amber-500/50 text-amber-700 dark:text-amber-300'
                        : `${theme.cardBorder} ${theme.textMuted} hover:text-amber-500`
                    }`}
                  >
                    {includePendingInChart ? 'Showing Pending' : `Include Pending (${balanceChartMeta.pendingPaymentsInScope})`}
                  </button>
                )}
              </div>
            </div>

            <AnimatePresence mode="wait">
              {loading && balanceChartMeta.points.length === 0 ? (
                <motion.div
                  key="paydown-loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className={`rounded-xl border ${theme.cardBorder} p-6 h-[290px] flex flex-col justify-center items-center gap-3`}
                >
                  <div className="w-full max-w-md space-y-3">
                    <motion.div
                      animate={{ opacity: [0.35, 0.85, 0.35] }}
                      transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                      className="h-2.5 w-3/4 rounded-full bg-rose-500/25"
                    />
                    <motion.div
                      animate={{ opacity: [0.35, 0.85, 0.35] }}
                      transition={{ duration: 1.2, repeat: Infinity, delay: 0.15, ease: 'easeInOut' }}
                      className="h-2.5 w-full rounded-full bg-blue-500/25"
                    />
                    <motion.div
                      animate={{ opacity: [0.35, 0.85, 0.35] }}
                      transition={{ duration: 1.2, repeat: Infinity, delay: 0.3, ease: 'easeInOut' }}
                      className="h-2.5 w-5/6 rounded-full bg-amber-500/25"
                    />
                  </div>
                  <span className={`text-xs font-semibold ${theme.textMuted}`}>
                    Loading loan balance paydown timeline...
                  </span>
                </motion.div>
              ) : balanceChartMeta.points.length === 0 ? (
                <motion.div
                  key="paydown-empty"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.25 }}
                  className={`rounded-xl border border-dashed ${theme.cardBorder} p-8 text-center space-y-2`}
                >
                  <TrendingDown className="w-8 h-8 text-emerald-500/50 mx-auto" />
                  <div className={`text-sm font-black ${theme.textMain}`}>No Loan Balance Timeline Yet</div>
                  <p className={`text-xs max-w-md mx-auto ${theme.textMuted}`}>
                    Once you have an active loan and record repayments, this chart will track your declining loan balance against cumulative payments over time.
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key={`paydown-${historyFilterLoanId}-${includePendingInChart ? 'p' : 'v'}-${balanceChartMeta.points.length}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-3"
                >
                  {/* Inline Legend */}
                  <div className={`flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs ${theme.textMuted}`}>
                    <div className="inline-flex items-center gap-2">
                      <span className="inline-block w-5 h-0.5 bg-rose-500 rounded-full" />
                      <span className={`font-bold ${theme.textMain}`}>Remaining Balance</span>
                    </div>
                    <div className="inline-flex items-center gap-2">
                      <span className="inline-block w-5 border-t-2 border-dashed border-emerald-500" />
                      <span className={`font-bold ${theme.textMain}`}>Cumulative Paid</span>
                    </div>
                    {balanceChartMeta.hasProjection && (
                      <div className="inline-flex items-center gap-2">
                        <span className="inline-block w-5 border-t-2 border-dotted border-indigo-500" />
                        <span className={`font-bold ${theme.textMain}`}>Projected Target</span>
                      </div>
                    )}
                    {includePendingInChart && balanceChartMeta.pendingPaymentsInScope > 0 && (
                      <span className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold">
                        Includes unverified pending payments
                      </span>
                    )}
                  </div>

                  <div className={`w-full h-[270px] sm:h-[300px] ${theme.textMuted}`}>
                    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                      <LineChart
                        data={balanceChartMeta.points}
                        margin={{ top: 10, right: 16, left: 4, bottom: 8 }}
                      >
                        <CartesianGrid
                          stroke="currentColor"
                          strokeOpacity={0.14}
                          strokeDasharray="3 3"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="dateLabel"
                          stroke="currentColor"
                          strokeOpacity={0.35}
                          tick={{ fill: 'currentColor', fontSize: 11 }}
                          tickMargin={8}
                          minTickGap={24}
                        />
                        <YAxis
                          stroke="currentColor"
                          strokeOpacity={0.35}
                          tick={{ fill: 'currentColor', fontSize: 11 }}
                          tickFormatter={formatCompactPhp}
                          width={64}
                          domain={[0, 'auto']}
                        />
                        <Tooltip
                          animationDuration={160}
                          cursor={{ stroke: '#2563EB', strokeWidth: 1.5, strokeDasharray: '4 4' }}
                          content={({ active, payload }) => {
                            if (!active || !payload || payload.length === 0) return null;
                            const pt = payload[0]?.payload as LoanBalanceChartPoint | undefined;
                            if (!pt) return null;
                            const totalSplit = Math.max(0, pt.principalPaid + pt.interestPaid);
                            const principalPct =
                              totalSplit > 0 ? Math.round((pt.principalPaid / totalSplit) * 100) : 0;
                            const interestPct = totalSplit > 0 ? Math.max(0, 100 - principalPct) : 0;

                            return (
                              <motion.div
                                initial={{ opacity: 0, y: 4, scale: 0.98 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                transition={{ duration: 0.16, ease: 'easeOut' }}
                                className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md text-slate-900 dark:text-slate-100 p-3.5 shadow-2xl text-xs min-w-[245px] space-y-2.5"
                              >
                                <div>
                                  <div className="font-black text-slate-900 dark:text-white leading-snug">
                                    {pt.eventLabel}
                                  </div>
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {pt.fullTimestamp}
                                  </div>
                                  {pt.eventDetail && (
                                    <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                                      {pt.eventDetail}
                                    </div>
                                  )}
                                </div>

                                <div className="border-t border-slate-200 dark:border-slate-800 pt-2 space-y-1 tabular-nums">
                                  {pt.remainingBalance !== null && (
                                    <div className="flex items-center justify-between gap-4">
                                      <span className="text-slate-600 dark:text-slate-400">Remaining Balance</span>
                                      <span className="font-black text-rose-600 dark:text-rose-400">
                                        {formatPhp(pt.remainingBalance)}
                                      </span>
                                    </div>
                                  )}
                                  {pt.cumulativePaid !== null && (
                                    <div className="flex items-center justify-between gap-4">
                                      <span className="text-slate-600 dark:text-slate-400">Cumulative Paid</span>
                                      <span className="font-black text-emerald-600 dark:text-emerald-400">
                                        {formatPhp(pt.cumulativePaid)}
                                      </span>
                                    </div>
                                  )}
                                  {typeof pt.projectedBalance === 'number' && pt.eventType === 'projected' && (
                                    <div className="flex items-center justify-between gap-4">
                                      <span className="text-slate-600 dark:text-slate-400">Target Balance</span>
                                      <span className="font-black text-indigo-600 dark:text-indigo-400">
                                        {formatPhp(pt.projectedBalance)}
                                      </span>
                                    </div>
                                  )}
                                </div>

                                {pt.paymentAmount > 0 && (
                                  <div className="border-t border-slate-200 dark:border-slate-800 pt-2 space-y-2 tabular-nums">
                                    <div className="flex items-center justify-between gap-4">
                                      <span className="font-bold text-slate-700 dark:text-slate-200">
                                        Installment ({pt.eventType === 'pending' ? 'Pending' : 'Verified'})
                                      </span>
                                      <span className="font-black text-slate-900 dark:text-white">
                                        {formatPhp(pt.paymentAmount)}
                                      </span>
                                    </div>
                                    <div className="w-full h-1.5 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 flex">
                                      <div
                                        className="h-full bg-blue-600"
                                        style={{ width: `${principalPct}%` }}
                                      />
                                      <div
                                        className="h-full bg-amber-500"
                                        style={{ width: `${interestPct}%` }}
                                      />
                                    </div>
                                    <div className="grid grid-cols-2 gap-1.5">
                                      <div className="rounded-lg bg-blue-50/80 dark:bg-blue-950/50 border border-blue-200/70 dark:border-blue-800/60 px-2 py-1.5">
                                        <div className="text-[10px] font-bold text-blue-700 dark:text-sky-300">
                                          Principal ({principalPct}%)
                                        </div>
                                        <div className="font-black text-blue-700 dark:text-sky-300">
                                          {formatPhp(pt.principalPaid)}
                                        </div>
                                      </div>
                                      <div className="rounded-lg bg-amber-50/80 dark:bg-amber-950/50 border border-amber-200/70 dark:border-amber-800/60 px-2 py-1.5">
                                        <div className="text-[10px] font-bold text-amber-700 dark:text-amber-300">
                                          Interest ({interestPct}%)
                                        </div>
                                        <div className="font-black text-amber-700 dark:text-amber-300">
                                          {formatPhp(pt.interestPaid)}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </motion.div>
                            );
                          }}
                        />
                        <Line
                          type="linear"
                          dataKey="remainingBalance"
                          name="Remaining Balance"
                          stroke="#f43f5e"
                          strokeWidth={3}
                          connectNulls={false}
                          dot={{ r: 4, fill: '#f43f5e', strokeWidth: 2, stroke: '#ffffff' }}
                          activeDot={{ r: 7, fill: '#f43f5e', strokeWidth: 2.5, stroke: '#ffffff' }}
                          isAnimationActive={true}
                          animationBegin={40}
                          animationDuration={700}
                          animationEasing="ease-out"
                        />
                        <Line
                          type="linear"
                          dataKey="cumulativePaid"
                          name="Cumulative Paid"
                          stroke="#10b981"
                          strokeWidth={2.5}
                          strokeDasharray="6 4"
                          connectNulls={false}
                          dot={{ r: 3.5, fill: '#10b981', strokeWidth: 2, stroke: '#ffffff' }}
                          activeDot={{ r: 6.5, fill: '#10b981', strokeWidth: 2.5, stroke: '#ffffff' }}
                          isAnimationActive={true}
                          animationBegin={140}
                          animationDuration={700}
                          animationEasing="ease-out"
                        />
                        {balanceChartMeta.hasProjection && (
                          <Line
                            type="linear"
                            dataKey="projectedBalance"
                            name="Projected Target"
                            stroke="#6366f1"
                            strokeWidth={2}
                            strokeDasharray="3 4"
                            connectNulls={true}
                            dot={{ r: 3.5, fill: '#6366f1', strokeWidth: 2, stroke: '#ffffff' }}
                            activeDot={{ r: 6.5, fill: '#6366f1', strokeWidth: 2.5, stroke: '#ffffff' }}
                            isAnimationActive={true}
                            animationBegin={220}
                            animationDuration={700}
                            animationEasing="ease-out"
                          />
                        )}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Interactive Principal vs. Interest Payments Over Time Chart (Recharts) */}
          <LoanInstallmentBreakdownChartCard
            loans={myApplications}
            payments={myPayments}
            loanProgressMap={loanProgressMap}
            selectedLoanId={historyFilterLoanId}
            onSelectLoanId={(loanId) => setHistoryFilterLoanId(loanId)}
            includePending={includePendingInChart}
            onToggleIncludePending={() => setIncludePendingInChart((v) => !v)}
            statusFilter={historyFilterStatus}
            isLoading={loading}
            theme={theme}
          />

          {/* Active & Past Loans Balance + Interest Tracker */}
          <div className={`rounded-2xl border ${theme.cardBorder} ${theme.cardBg} p-5 shadow-lg space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className={`text-base sm:text-lg font-black ${theme.textMain} flex items-center gap-2`}>
                  <Landmark className="w-5 h-5 text-emerald-500" />
                  Active Loans &amp; Remaining Balance Tracker
                </h2>
                <p className={`text-xs ${theme.textMuted}`}>
                  Track your remaining loan balance and submit loan repayments.
                </p>
              </div>
              <button
                type="button"
                onClick={() => switchMode('dashboard')}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                Apply for a Loan
              </button>
            </div>

            {myApplications.length === 0 ? (
              <div className={`rounded-xl border border-dashed ${theme.cardBorder} p-8 text-center space-y-2`}>
                <Banknote className="w-8 h-8 text-emerald-500/60 mx-auto" />
                <div className={`text-sm font-black ${theme.textMain}`}>No Active Loans Yet</div>
                <p className={`text-xs max-w-md mx-auto ${theme.textMuted}`}>
                  Once your loan application is approved or disbursed, your live remaining balance, interest tracker, and repayment history will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {myApplications.map((loan) => {
                  const stats = loanProgressMap.get(loan.id) || {
                    verifiedPaidTotal: 0,
                    pendingPaidTotal: 0,
                    verifiedInterestPaid: 0,
                    verifiedPrincipalPaid: 0,
                    remainingBalance: loan.status === 'paid' ? 0 : loan.totalPayablePhp,
                    remainingInterest: loan.status === 'paid' ? 0 : loan.totalInterestPhp,
                    remainingPrincipal: loan.status === 'paid' ? 0 : loan.loanAmount,
                    progressPercent: loan.status === 'paid' ? 100 : 0,
                    paymentCount: 0,
                  };
                  const canPay =
                    (loan.status === 'approved' || loan.status === 'disbursed') && stats.remainingBalance > 0;
                  const dueDate = new Date(
                    new Date(loan.createdAt).getTime() + (loan.termDays || 30) * 24 * 60 * 60 * 1000
                  );

                  return (
                    <div
                      key={loan.id}
                      className={`rounded-2xl border ${theme.cardBorder} p-4 bg-black/5 dark:bg-black/25 space-y-3.5`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`text-base font-black ${theme.textMain}`}>
                              Loan #{loan.id.slice(-6).toUpperCase()} · {formatPhp(loan.loanAmount)}
                            </span>
                            {renderStatusPill(loan.status)}
                          </div>
                          <div className={`text-xs mt-0.5 ${theme.textMuted}`}>
                            {loan.termDays} days term · Due{' '}
                            {dueDate.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })} ·{' '}
                            {loan.receivingBankName} ({loan.receivingBankAccount})
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setHistoryFilterLoanId((prev) => (prev === loan.id ? 'all' : loan.id))
                            }
                            className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition ${
                              historyFilterLoanId === loan.id
                                ? 'bg-sky-600 text-white border-sky-500'
                                : `${theme.cardBorder} ${theme.textMain} hover:bg-emerald-500/10`
                            }`}
                          >
                            {historyFilterLoanId === loan.id ? 'Showing Ledger' : `Filter Ledger (${stats.paymentCount})`}
                          </button>
                          {canPay && (
                            <button
                              type="button"
                              onClick={() => openRecordPaymentModal(loan)}
                              className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white text-xs font-black inline-flex items-center gap-1.5 shadow"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              Record Payment
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-bold">
                          <span className={theme.textMuted}>
                            Repayment Progress ({stats.progressPercent}%)
                          </span>
                          <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                            {formatPhp(stats.verifiedPaidTotal)} / {formatPhp(loan.totalPayablePhp)} paid
                          </span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-emerald-950 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-sky-400 transition-all duration-500"
                            style={{ width: `${stats.progressPercent}%` }}
                          />
                        </div>
                      </div>

                      {/* Principal & Interest Breakdown */}
                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                        <div className={`rounded-xl p-3 border ${theme.cardBorder} bg-white/60 dark:bg-emerald-950/50`}>
                          <div className={`text-[10px] font-bold uppercase ${theme.textMuted}`}>Remaining Balance</div>
                          <div className="text-base font-black text-rose-600 dark:text-rose-400 tabular-nums mt-0.5">
                            {formatPhp(stats.remainingBalance)}
                          </div>
                        </div>
                        <div className={`rounded-xl p-3 border ${theme.cardBorder} bg-white/60 dark:bg-emerald-950/50`}>
                          <div className={`text-[10px] font-bold uppercase ${theme.textMuted}`}>Principal Remaining</div>
                          <div className={`text-base font-black tabular-nums mt-0.5 ${theme.textMain}`}>
                            {formatPhp(stats.remainingPrincipal)}
                          </div>
                          <div className={`text-[10px] ${theme.textMuted}`}>
                            Paid: {formatPhp(stats.verifiedPrincipalPaid)}
                          </div>
                        </div>
                        <div className={`rounded-xl p-3 border ${theme.cardBorder} bg-white/60 dark:bg-emerald-950/50`}>
                          <div className={`text-[10px] font-bold uppercase ${theme.textMuted}`}>Interest Paid / Total</div>
                          <div className="text-base font-black text-amber-600 dark:text-amber-400 tabular-nums mt-0.5">
                            {formatPhp(stats.verifiedInterestPaid)}
                          </div>
                          <div className={`text-[10px] ${theme.textMuted}`}>
                            Rem: {formatPhp(stats.remainingInterest)} of {formatPhp(loan.totalInterestPhp)}
                          </div>
                        </div>
                        <div className={`rounded-xl p-3 border ${theme.cardBorder} bg-white/60 dark:bg-emerald-950/50`}>
                          <div className={`text-[10px] font-bold uppercase ${theme.textMuted}`}>Total Payable</div>
                          <div className={`text-base font-black tabular-nums mt-0.5 ${theme.textMain}`}>
                            {formatPhp(loan.totalPayablePhp)}
                          </div>
                          <div className={`text-[10px] ${theme.textMuted}`}>
                            {stats.pendingPaidTotal > 0
                              ? `Pending: ${formatPhp(stats.pendingPaidTotal)}`
                              : `Term: ${loan.termDays} days`}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Projected Amortization Schedule Table */}
          <LoanAmortizationTableCard
            loans={myApplications}
            loanProgressMap={loanProgressMap}
            selectedLoanId={historyFilterLoanId}
            onSelectLoanId={(loanId) => setHistoryFilterLoanId(loanId)}
            onOpenRecordPayment={(loan) => openRecordPaymentModal(loan)}
            onGoToLoanForm={() => switchMode('dashboard')}
            theme={theme}
          />

          {/* Past Payments Ledger */}
          <div className={`rounded-2xl border ${theme.cardBorder} ${theme.cardBg} p-5 shadow-lg space-y-4`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className={`text-base sm:text-lg font-black ${theme.textMain} flex items-center gap-2`}>
                  <History className="w-5 h-5 text-sky-500" />
                  Loan Payment History Ledger ({filteredPayments.length})
                </h2>
                <p className={`text-xs ${theme.textMuted}`}>
                  Complete record of past loan payments showing interest paid, principal paid, method, reference, and verification status.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={historyFilterLoanId}
                  onChange={(e) => setHistoryFilterLoanId(e.target.value)}
                  className={`px-3 py-1.5 rounded-xl border ${theme.cardBorder} bg-white/80 dark:bg-emerald-950/80 ${theme.textMain} text-xs font-bold`}
                >
                  <option value="all">All Loans</option>
                  {myApplications.map((a) => (
                    <option key={a.id} value={a.id}>
                      Loan #{a.id.slice(-6).toUpperCase()} (₱{a.loanAmount.toLocaleString()})
                    </option>
                  ))}
                </select>
                <select
                  value={historyFilterStatus}
                  onChange={(e) =>
                    setHistoryFilterStatus(e.target.value as 'all' | 'verified' | 'pending' | 'rejected')
                  }
                  className={`px-3 py-1.5 rounded-xl border ${theme.cardBorder} bg-white/80 dark:bg-emerald-950/80 ${theme.textMain} text-xs font-bold`}
                >
                  <option value="all">All Statuses</option>
                  <option value="verified">Verified</option>
                  <option value="pending">Pending</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>

            {filteredPayments.length === 0 ? (
              <div className={`rounded-xl border border-dashed ${theme.cardBorder} p-8 text-center space-y-1.5`}>
                <Receipt className="w-7 h-7 text-sky-500/60 mx-auto" />
                <div className={`text-sm font-bold ${theme.textMain}`}>No Payment Records Found</div>
                <p className={`text-xs ${theme.textMuted}`}>
                  {myPayments.length === 0
                    ? 'When you record a payment on an active loan, every receipt and interest/principal split will appear in this history.'
                    : 'No payments match the selected loan or status filter.'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className={`border-b ${theme.cardBorder} ${theme.textMuted} uppercase text-[10px] tracking-wider`}>
                      <th className="py-2.5 px-3">Date &amp; Time</th>
                      <th className="py-2.5 px-3">Loan</th>
                      <th className="py-2.5 px-3">Method &amp; Ref #</th>
                      <th className="py-2.5 px-3 text-right">Interest Paid</th>
                      <th className="py-2.5 px-3 text-right">Principal Paid</th>
                      <th className="py-2.5 px-3 text-right">Total Paid</th>
                      <th className="py-2.5 px-3 text-center">Receipt</th>
                      <th className="py-2.5 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-emerald-500/15">
                    {filteredPayments.map((pay) => (
                      <tr key={pay.id} className="hover:bg-emerald-500/5 transition">
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className={`font-bold ${theme.textMain}`}>
                            {new Date(pay.paidAt || pay.createdAt).toLocaleDateString('en-PH', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </div>
                          <div className={`text-[10px] ${theme.textMuted}`}>
                            {new Date(pay.paidAt || pay.createdAt).toLocaleTimeString('en-PH', {
                              hour: 'numeric',
                              minute: '2-digit',
                            })}
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          #{pay.loanId.slice(-6).toUpperCase()}
                        </td>
                        <td className="py-3 px-3">
                          <div className={`font-bold ${theme.textMain}`}>{pay.paymentMethod}</div>
                          <div className={`text-[10px] font-mono ${theme.textMuted}`}>Ref: {pay.referenceNumber}</div>
                          {pay.note && <div className={`text-[10px] italic ${theme.textMuted}`}>{pay.note}</div>}
                          {pay.rejectionReason && (
                            <div className="text-[10px] text-rose-500 font-bold">Reason: {pay.rejectionReason}</div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-bold text-amber-600 dark:text-amber-400 whitespace-nowrap">
                          {formatPhp(pay.interestPaidPhp)}
                        </td>
                        <td className={`py-3 px-3 text-right font-mono font-bold whitespace-nowrap ${theme.textMain}`}>
                          {formatPhp(pay.principalPaidPhp)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono font-black text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                          {formatPhp(pay.amountPhp)}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {pay.receiptImageUrl ? (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewPhoto({
                                  title: `Payment Receipt — ${pay.paymentMethod} (${pay.referenceNumber})`,
                                  url: pay.receiptImageUrl!,
                                })
                              }
                              className="px-2 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-600 dark:text-sky-300 font-bold text-[10px]"
                            >
                              View
                            </button>
                          ) : (
                            <span className={`text-[10px] ${theme.textMuted}`}>—</span>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          {renderPaymentStatusPill(pay.status)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : activeMode === 'admin' && isAdmin ? (
        /* ==================== ADMIN LOAN SETUP ==================== */
        <div className="space-y-6">
          <form onSubmit={handleSaveAdminConfig} className={`rounded-2xl border ${theme.cardBorder} ${theme.cardBg} p-5 sm:p-6 shadow-lg space-y-5`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-500/15 pb-4">
              <div>
                <h2 className={`text-lg font-black ${theme.textMain} flex items-center gap-2`}>
                  <ShieldCheck className="w-5 h-5 text-amber-500" />
                  Admin Loan Setup &amp; Terms
                </h2>
                <p className={`text-xs ${theme.textMuted}`}>
                  Toggle Loan on or off for members and configure loan limits, 2% interest per 5 days (days 1–30), 3% per 5 days past 30 days (up to 60 days), and supported banks.
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0 rounded-xl border border-emerald-500/20 bg-black/5 dark:bg-black/25 px-3.5 py-2">
                <div className="text-right">
                  <div className={`text-xs font-black ${loanEnabled ? 'text-emerald-600 dark:text-emerald-300' : 'text-amber-600 dark:text-amber-300'}`}>
                    {loanEnabled ? 'Enabled' : 'Disabled · Coming Soon'}
                  </div>
                  <div className={`text-[10px] ${theme.textMuted}`}>
                    {loanEnabled ? 'Active for members' : 'Shows Coming Soon'}
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={loanEnabled}
                  aria-label="Toggle Loan feature"
                  disabled={togglingLoanFeature}
                  onClick={() => void handleToggleLoanFeature(!loanEnabled)}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-50 ${
                    loanEnabled ? 'bg-emerald-600' : 'bg-slate-400 dark:bg-slate-600'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform duration-200 ${
                      loanEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Minimum Loan Available (₱)</label>
                <input
                  type="number"
                  min={100}
                  max={500000}
                  value={adminDraft.minAmount}
                  onChange={(e) => setAdminDraft((d) => ({ ...d, minAmount: Number(e.target.value) || 0 }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Maximum Loan Available (₱)</label>
                <input
                  type="number"
                  min={500}
                  max={1000000}
                  value={adminDraft.maxAmount}
                  onChange={(e) => setAdminDraft((d) => ({ ...d, maxAmount: Number(e.target.value) || 0 }))}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Interest Rate per 5 Days — Days 1–30 (%)</label>
                <input
                  type="number"
                  step="0.1"
                  min={0.1}
                  max={25}
                  value={adminDraft.interestRatePer5DaysPercent}
                  onChange={(e) =>
                    setAdminDraft((d) => ({ ...d, interestRatePer5DaysPercent: Number(e.target.value) || 2 }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Extended Rate per 5 Days — Past 30 Days (%)</label>
                <input
                  type="number"
                  step="0.1"
                  min={0.1}
                  max={25}
                  value={adminDraft.extendedRatePer5DaysPercent ?? 3}
                  onChange={(e) =>
                    setAdminDraft((d) => ({ ...d, extendedRatePer5DaysPercent: Number(e.target.value) || 3 }))
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Default Repayment Term (30–60 Days)</label>
                <input
                  type="number"
                  min={30}
                  max={60}
                  value={adminDraft.termDays}
                  onChange={(e) =>
                    setAdminDraft((d) => ({
                      ...d,
                      termDays: Math.min(60, Math.max(30, Number(e.target.value) || 30)),
                    }))
                  }
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Available Quick-Select Loan Amounts (comma-separated)</label>
              <input
                type="text"
                value={presetText}
                onChange={(e) => setPresetText(e.target.value)}
                placeholder="1000, 3000, 5000, 10000, 20000, 50000"
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Receiving Bank / E-Wallet Options (comma-separated)</label>
                <input
                  type="text"
                  value={banksText}
                  onChange={(e) => setBanksText(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Account Types (comma-separated)</label>
                <input
                  type="text"
                  value={accountTypesText}
                  onChange={(e) => setAccountTypesText(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingConfig}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs sm:text-sm inline-flex items-center gap-2 shadow-lg disabled:opacity-50"
              >
                {savingConfig ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Admin Loan Setup
              </button>
            </div>
          </form>

          {/* Admin Principal vs. Interest Payments Over Time Analytics (All Borrowers) */}
          {allPayments.length > 0 && (
            <LoanInstallmentBreakdownChartCard
              title="Portfolio Principal vs. Interest Payments Over Time"
              loans={allApplications}
              payments={allPayments}
              loanProgressMap={loanProgressMap}
              selectedLoanId={historyFilterLoanId}
              onSelectLoanId={(loanId) => setHistoryFilterLoanId(loanId)}
              includePending={includePendingInChart}
              onToggleIncludePending={() => setIncludePendingInChart((v) => !v)}
              isLoading={loading}
              theme={theme}
            />
          )}

          {/* Admin Loan Repayments Verification Queue */}
          <div className={`rounded-2xl border ${theme.cardBorder} ${theme.cardBg} p-5 sm:p-6 shadow-lg space-y-4`}>
            <h3 className={`text-base sm:text-lg font-black ${theme.textMain} flex items-center gap-2`}>
              <Receipt className="w-5 h-5 text-sky-500" />
              Borrower Repayments &amp; Verification Queue ({allPayments.length})
            </h3>
            {allPayments.length === 0 ? (
              <p className={`text-xs sm:text-sm ${theme.textMuted} py-4 text-center`}>
                No borrower loan repayments submitted yet.
              </p>
            ) : (
              <div className="space-y-3">
                {allPayments.map((pay) => (
                  <div
                    key={pay.id}
                    className={`rounded-xl border ${theme.cardBorder} p-3.5 bg-black/5 dark:bg-black/25 space-y-2.5 text-xs`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`font-black text-sm ${theme.textMain}`}>{pay.userName}</span>
                          <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                            Loan #{pay.loanId.slice(-6).toUpperCase()}
                          </span>
                          {renderPaymentStatusPill(pay.status)}
                        </div>
                        <div className={theme.textMuted}>
                          {pay.paymentMethod} · Ref: <strong>{pay.referenceNumber}</strong> ·{' '}
                          {new Date(pay.paidAt || pay.createdAt).toLocaleString()}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-base font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {formatPhp(pay.amountPhp)}
                        </div>
                        <div className={`text-[10px] ${theme.textMuted}`}>
                          Interest: {formatPhp(pay.interestPaidPhp)} · Principal: {formatPhp(pay.principalPaidPhp)}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-500/15">
                      <div className="flex items-center gap-2">
                        {pay.receiptImageUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewPhoto({
                                title: `${pay.userName} — Receipt (${pay.referenceNumber})`,
                                url: pay.receiptImageUrl!,
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-600 dark:text-sky-300 font-bold text-[11px]"
                          >
                            View Receipt
                          </button>
                        )}
                        {pay.note && <span className={`italic ${theme.textMuted}`}>“{pay.note}”</span>}
                      </div>

                      {pay.status === 'pending' && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <input
                            type="text"
                            placeholder="Rejection reason (if rejecting)..."
                            value={paymentRejectReasons[pay.id] || ''}
                            onChange={(e) =>
                              setPaymentRejectReasons((prev) => ({ ...prev, [pay.id]: e.target.value }))
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-emerald-500/25 bg-white/80 dark:bg-emerald-950/70 text-[11px]"
                          />
                          <button
                            type="button"
                            disabled={reviewingPayId === pay.id}
                            onClick={() => void handleReviewLoanPayment(pay.id, 'verified')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-[11px] uppercase disabled:opacity-50"
                          >
                            Verify
                          </button>
                          <button
                            type="button"
                            disabled={reviewingPayId === pay.id}
                            onClick={() => void handleReviewLoanPayment(pay.id, 'rejected')}
                            className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-black text-[11px] uppercase disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Submitted Applications Review Queue */}
          <div className={`rounded-2xl border ${theme.cardBorder} ${theme.cardBg} p-5 sm:p-6 shadow-lg space-y-4`}>
            <div className="flex items-center justify-between">
              <h3 className={`text-base sm:text-lg font-black ${theme.textMain} flex items-center gap-2`}>
                <Users className="w-5 h-5 text-emerald-500" />
                Submitted Loan Applications ({allApplications.length})
              </h3>
            </div>

            {allApplications.length === 0 ? (
              <p className={`text-xs sm:text-sm ${theme.textMuted} py-6 text-center`}>
                No loan applications submitted yet.
              </p>
            ) : (
              <div className="space-y-4">
                {allApplications.map((app) => (
                  <div key={app.id} className={`rounded-2xl border ${theme.cardBorder} p-4 space-y-3 bg-black/5 dark:bg-black/25`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`font-black text-base ${theme.textMain}`}>{app.completeName}</span>
                          {renderStatusPill(app.status)}
                        </div>
                        <div className={`text-xs ${theme.textMuted} mt-0.5`}>
                          Account: {app.userName} · Age {app.age} · {app.sex} · {app.civilStatus} · Applied{' '}
                          {new Date(app.createdAt).toLocaleString()}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-black text-emerald-600 dark:text-emerald-400">
                          ₱{app.loanAmount.toLocaleString()}
                        </div>
                        <div className={`text-[11px] font-semibold ${theme.textMuted}`}>
                          Total Payable ({app.termDays}d): ₱{app.totalPayablePhp.toLocaleString()} (+₱{app.totalInterestPhp.toLocaleString()} interest)
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className={`p-3 rounded-xl border ${theme.cardBorder} space-y-1`}>
                        <div className="font-extrabold uppercase text-[10px] text-emerald-600 dark:text-emerald-400">
                          Personal &amp; Contact Details
                        </div>
                        <div><strong>Address Before:</strong> {app.addressBefore}</div>
                        <div><strong>Current Address:</strong> {app.currentAddress}</div>
                        <div><strong>Mobile #1 (Registered):</strong> {app.mobileNumber1}</div>
                        <div><strong>Mobile #2 (Registered):</strong> {app.mobileNumber2}</div>
                        <div><strong>Valid ID Type:</strong> {app.validIdCategory}</div>
                      </div>
                      <div className={`p-3 rounded-xl border ${theme.cardBorder} space-y-1`}>
                        <div className="font-extrabold uppercase text-[10px] text-amber-600 dark:text-amber-400">
                          Receiving Bank &amp; Emergency Contacts
                        </div>
                        <div><strong>Bank / E-Wallet:</strong> {app.receivingBankName} ({app.accountType})</div>
                        <div><strong>Account Number:</strong> {app.receivingBankAccount}</div>
                        {app.emergencyContacts.map((ec, i) => (
                          <div key={i}>
                            <strong>Emergency #{i + 1}:</strong> {ec.completeName} ({ec.relation})
                            {ec.mobileNumber ? ` · ${ec.mobileNumber}` : ''}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Verification Photos */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { label: 'Valid ID (Front)', url: app.validIdFrontUrl },
                        { label: 'Valid ID (Back)', url: app.validIdBackUrl },
                        { label: 'Selfie Photo', url: app.selfieUrl },
                        { label: 'Selfie with ID', url: app.selfieWithIdUrl },
                      ].map((pic) => (
                        <button
                          key={pic.label}
                          type="button"
                          onClick={() => pic.url && setPreviewPhoto({ title: `${app.completeName} — ${pic.label}`, url: pic.url })}
                          className={`rounded-xl border ${theme.cardBorder} p-2 text-left hover:border-emerald-500 transition`}
                        >
                          <div className="text-[10px] font-bold uppercase mb-1 truncate">{pic.label}</div>
                          {pic.url ? (
                            <img src={pic.url} alt={pic.label} className="w-full h-20 object-cover rounded-lg" />
                          ) : (
                            <div className="w-full h-20 rounded-lg bg-slate-200 dark:bg-slate-800 flex items-center justify-center text-[10px]">
                              No image
                            </div>
                          )}
                        </button>
                      ))}
                    </div>

                    {/* Admin Actions */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-2 border-t border-emerald-500/15">
                      <input
                        type="text"
                        placeholder="Optional admin note / disbursement ref..."
                        value={adminNotesById[app.id] ?? app.adminNote ?? ''}
                        onChange={(e) => setAdminNotesById((prev) => ({ ...prev, [app.id]: e.target.value }))}
                        className="flex-1 px-3 py-2 rounded-xl border border-emerald-500/25 bg-white/80 dark:bg-emerald-950/70 text-xs"
                      />
                      <div className="flex flex-wrap items-center gap-1.5">
                        {(['approved', 'disbursed', 'paid', 'rejected'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            disabled={reviewingAppId === app.id}
                            onClick={() => void handleUpdateApplicationStatus(app.id, st)}
                            className={`px-3 py-2 rounded-xl text-[11px] font-black uppercase transition disabled:opacity-50 ${
                              st === 'approved'
                                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                : st === 'disbursed'
                                ? 'bg-sky-600 hover:bg-sky-500 text-white'
                                : st === 'paid'
                                ? 'bg-teal-600 hover:bg-teal-500 text-white'
                                : 'bg-rose-600 hover:bg-rose-500 text-white'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* ==================== BORROWER LOAN VIEW ==================== */
        <div className="space-y-6">
          {/* Loan Terms & Quick Amount Selection (Calculation runs silently in background — not displayed on dashboard) */}
          <div className={`rounded-2xl border ${theme.cardBorder} ${theme.cardBg} p-5 shadow-lg space-y-4`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className={`text-base sm:text-lg font-black ${theme.textMain} flex items-center gap-2`}>
                <Landmark className="w-5 h-5 text-blue-500 dark:text-sky-400" />
                Loan Available &amp; Terms
              </h2>
              <span className="text-xs font-extrabold text-blue-700 dark:text-sky-400">
                Available Range: ₱{config.minAmount.toLocaleString()} – ₱{config.maxAmount.toLocaleString()}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {(config.presetAmounts || DEFAULT_LOAN_CFG.presetAmounts).map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setLoanAmount(amt)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black transition border ${
                    Number(loanAmount) === amt
                      ? 'bg-[#2563EB] text-white border-blue-400 shadow'
                      : `${theme.cardBorder} ${theme.textMain} hover:bg-blue-500/10`
                  }`}
                >
                  ₱{amt.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Monthly Loan Payment Calculator */}
          <LoanCalculatorCard
            defaultAmount={Number(loanAmount) || config.minAmount}
            minAllowedAmount={config.minAmount}
            maxAllowedAmount={config.maxAmount}
            choyRatePer5DaysPercent={calc.rate}
            onApplyAmountToForm={(amt) => {
              setLoanAmount(amt);
              document
                .getElementById('choy-loan-application-form')
                ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            theme={theme}
          />

          {/* Complete Borrower Application Form */}
          <form
            id="choy-loan-application-form"
            onSubmit={handleSubmitLoan}
            className={`rounded-2xl border ${theme.cardBorder} ${theme.cardBg} p-5 sm:p-6 shadow-lg space-y-6`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-500/15 pb-3">
              <div>
                <h2 className={`text-lg font-black ${theme.textMain} flex items-center gap-2`}>
                  <UserCheck className="w-5 h-5 text-emerald-500" />
                  Loan Application Form
                </h2>
                <p className={`text-xs ${theme.textMuted}`}>
                  Fill in complete, accurate personal, Philippine Valid ID, bank receiving account, and 3 emergency contact details.
                </p>
              </div>
              {!loanEnabled && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-500/40">
                  <Lock className="w-3.5 h-3.5" />
                  Coming Soon
                </span>
              )}
            </div>

            {/* Section 1: Personal Information */}
            <div className="space-y-4">
              <div className="text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                1. Personal Information
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className={labelClass}>Complete Name *</label>
                  <input
                    type="text"
                    required
                    value={completeName}
                    onChange={(e) => setCompleteName(e.target.value)}
                    placeholder="First Name, Middle Name, Last Name"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Address Before (Previous Address) *</label>
                  <input
                    type="text"
                    required
                    value={addressBefore}
                    onChange={(e) => setAddressBefore(e.target.value)}
                    placeholder="Previous street, barangay, city/province"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Current Address *</label>
                  <input
                    type="text"
                    required
                    value={currentAddress}
                    onChange={(e) => setCurrentAddress(e.target.value)}
                    placeholder="Current street, barangay, city/province"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Mobile Number #1 (Registered in your name) *</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-emerald-500 absolute left-3 top-3" />
                    <input
                      type="tel"
                      required
                      value={mobileNumber1}
                      onChange={(e) => setMobileNumber1(e.target.value)}
                      placeholder="09XX XXX XXXX (SIM Registered in your name)"
                      className={`${inputClass} pl-9`}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Mobile Number #2 (Registered in your name) *</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-emerald-500 absolute left-3 top-3" />
                    <input
                      type="tel"
                      required
                      value={mobileNumber2}
                      onChange={(e) => setMobileNumber2(e.target.value)}
                      placeholder="09XX XXX XXXX (Secondary registered SIM)"
                      className={`${inputClass} pl-9`}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>Age *</label>
                  <input
                    type="number"
                    min={18}
                    max={100}
                    required
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Sex *</label>
                  <select value={sex} onChange={(e) => setSex(e.target.value)} className={inputClass}>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Status (Civil Status) *</label>
                  <select value={civilStatus} onChange={(e) => setCivilStatus(e.target.value)} className={inputClass}>
                    <option value="Single">Single</option>
                    <option value="Married">Married</option>
                    <option value="Live-in / Common Law">Live-in / Common Law</option>
                    <option value="Separated">Separated</option>
                    <option value="Widowed">Widowed</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Section 2: Philippine Valid ID & Selfie Verification */}
            <div className="space-y-4 pt-4 border-t border-emerald-500/15">
              <div className="text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <IdCard className="w-4 h-4" />
                2. Valid ID (Philippine Valid ID Category) &amp; Selfie Verification
              </div>

              <div>
                <label className={labelClass}>Philippine Valid ID Category *</label>
                <select
                  value={validIdCategory}
                  onChange={(e) => setValidIdCategory(e.target.value)}
                  className={inputClass}
                >
                  {PHILIPPINE_VALID_ID_CATEGORIES.map((idType) => (
                    <option key={idType} value={idType}>
                      {idType}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                  {
                    label: 'Valid ID — Front *',
                    value: validIdFrontUrl,
                    setter: setValidIdFrontUrl,
                    icon: FileBadge2,
                  },
                  {
                    label: 'Valid ID — Back *',
                    value: validIdBackUrl,
                    setter: setValidIdBackUrl,
                    icon: FileBadge2,
                  },
                  {
                    label: 'Selfie Picture *',
                    value: selfieUrl,
                    setter: setSelfieUrl,
                    icon: Camera,
                  },
                  {
                    label: 'Selfie with Valid ID *',
                    value: selfieWithIdUrl,
                    setter: setSelfieWithIdUrl,
                    icon: ShieldCheck,
                  },
                ].map((slot) => {
                  const Icon = slot.icon;
                  return (
                    <label
                      key={slot.label}
                      className={`cursor-pointer rounded-xl border-2 border-dashed ${
                        slot.value ? 'border-emerald-500 bg-emerald-500/5' : theme.cardBorder
                      } p-3 flex flex-col items-center justify-center gap-2 text-center hover:border-emerald-500 transition`}
                    >
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => void handlePhotoUpload(e.target.files?.[0], slot.setter)}
                      />
                      {slot.value ? (
                        <img src={slot.value} alt={slot.label} className="w-full h-24 object-cover rounded-lg" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                          <Icon className="w-5 h-5" />
                        </div>
                      )}
                      <div className={`text-xs font-extrabold ${theme.textMain}`}>{slot.label}</div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                        <Upload className="w-3 h-3" />
                        {slot.value ? 'Change Photo' : 'Upload Photo'}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Section 3: Receiving Bank Account & Loan Amount */}
            <div className="space-y-4 pt-4 border-t border-emerald-500/15">
              <div className="text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <Building2 className="w-4 h-4" />
                3. Loan Amount &amp; Receiving Bank Account
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>
                    Loan Amount (₱{config.minAmount.toLocaleString()} – ₱{config.maxAmount.toLocaleString()}) *
                  </label>
                  <input
                    type="number"
                    min={config.minAmount}
                    max={config.maxAmount}
                    required
                    value={loanAmount}
                    onChange={(e) => setLoanAmount(Number(e.target.value) || 0)}
                    className={`${inputClass} font-mono font-black`}
                  />
                </div>
                <div>
                  <label className={labelClass}>Repayment Period (30 to 60 Days) *</label>
                  <select
                    value={selectedTermDays}
                    onChange={(e) => setSelectedTermDays(Number(e.target.value) || 30)}
                    className={inputClass}
                  >
                    {[30, 35, 40, 45, 50, 55, 60].map((days) => (
                      <option key={days} value={days}>
                        {days} Days
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Type of Account *</label>
                  <select
                    value={accountType}
                    onChange={(e) => setAccountType(e.target.value)}
                    className={inputClass}
                  >
                    {(config.accountTypes || DEFAULT_LOAN_CFG.accountTypes).map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Receiving Bank / E-Wallet *</label>
                  <select
                    value={receivingBankName}
                    onChange={(e) => setReceivingBankName(e.target.value)}
                    className={inputClass}
                  >
                    {(config.bankOptions || DEFAULT_LOAN_CFG.bankOptions).map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Receiving Bank Account Number *</label>
                  <div className="relative">
                    <CreditCard className="w-4 h-4 text-emerald-500 absolute left-3 top-3" />
                    <input
                      type="text"
                      required
                      value={receivingBankAccount}
                      onChange={(e) => setReceivingBankAccount(e.target.value)}
                      placeholder="Account number / GCash / Maya mobile number"
                      className={`${inputClass} pl-9`}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 4: 3 Emergency Contact Persons */}
            <div className="space-y-4 pt-4 border-t border-emerald-500/15">
              <div className="text-xs font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <HeartHandshake className="w-4 h-4" />
                4. Emergency Contact Persons (#1, #2, #3)
              </div>
              <div className="space-y-3">
                {([0, 1, 2] as const).map((idx) => (
                  <div
                    key={idx}
                    className={`rounded-xl border ${theme.cardBorder} p-3.5 grid grid-cols-1 md:grid-cols-3 gap-3 bg-black/5 dark:bg-black/20`}
                  >
                    <div>
                      <label className={labelClass}>Emergency Contact #{idx + 1} Complete Name *</label>
                      <input
                        type="text"
                        required
                        value={emergencyContacts[idx].completeName}
                        onChange={(e) => updateEmergencyContact(idx, 'completeName', e.target.value)}
                        placeholder={`Contact Person #${idx + 1} Full Name`}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Relation *</label>
                      <input
                        type="text"
                        required
                        value={emergencyContacts[idx].relation}
                        onChange={(e) => updateEmergencyContact(idx, 'relation', e.target.value)}
                        placeholder="e.g., Mother, Spouse, Sibling, Friend"
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Mobile Number (Optional)</label>
                      <input
                        type="tel"
                        value={emergencyContacts[idx].mobileNumber || ''}
                        onChange={(e) => updateEmergencyContact(idx, 'mobileNumber', e.target.value)}
                        placeholder="09XX XXX XXXX"
                        className={inputClass}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 18+ Age Reminder Checkbox */}
            <div className="rounded-2xl border-2 border-amber-400/70 bg-amber-50/90 dark:bg-amber-950/35 p-4 space-y-2">
              <label className="flex items-start gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={age18Confirmed}
                  onChange={(e) => setAge18Confirmed(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded accent-amber-600 shrink-0 cursor-pointer"
                />
                <span className="text-xs leading-relaxed text-amber-950 dark:text-amber-100">
                  <strong className="font-black uppercase tracking-wide text-amber-800 dark:text-amber-300">
                    18+ Age Reminder:
                  </strong>{' '}
                  I confirm that I am at least <strong>18 years old</strong>. If you are below 18 years of age, you are not permitted to apply for a loan.
                </span>
              </label>
              {Number(age) > 0 && Number(age) < 18 && (
                <div className="text-[11px] font-bold text-rose-600 dark:text-rose-300 flex items-center gap-1.5 pl-7">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>Entered age ({age}) is below 18. Applicants under 18 cannot submit a loan application.</span>
                </div>
              )}
            </div>

            {/* Submit Bar */}
            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className={`text-xs ${theme.textMuted}`}>
                Selected Amount: <strong className={theme.textMain}>₱{calc.safeAmt.toLocaleString()}</strong> ·{' '}
                <strong className="text-blue-700 dark:text-sky-400">
                  {calc.termDays} Days Term
                </strong>
              </div>
              <button
                type="submit"
                disabled={submitting || (!loanEnabled && !isAdmin) || !age18Confirmed || (Number(age) > 0 && Number(age) < 18)}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-black text-sm shadow-lg transition disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : !loanEnabled && !isAdmin ? (
                  <Lock className="w-4 h-4" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>
                  {!loanEnabled && !isAdmin
                    ? 'Coming Soon (Applications Not Yet Open)'
                    : submitting
                    ? 'Submitting Application...'
                    : 'Submit Loan Application'}
                </span>
              </button>
            </div>
          </form>

          {/* My Loan Applications */}
          {myApplications.length > 0 && (
            <div className={`rounded-2xl border ${theme.cardBorder} ${theme.cardBg} p-5 shadow-lg space-y-3`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className={`text-base font-black ${theme.textMain}`}>My Loan Applications</h3>
                <button
                  type="button"
                  onClick={() => switchMode('history')}
                  className="px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow"
                >
                  <History className="w-3.5 h-3.5" />
                  Open Payment History
                </button>
              </div>
              <div className="space-y-2.5">
                {myApplications.map((app) => {
                  const stats = loanProgressMap.get(app.id);
                  return (
                    <div
                      key={app.id}
                      className={`rounded-xl border ${theme.cardBorder} p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className={`font-black text-sm ${theme.textMain}`}>
                            ₱{app.loanAmount.toLocaleString()}
                          </span>
                          {renderStatusPill(app.status)}
                        </div>
                        <div className={theme.textMuted}>
                          Payable in {app.termDays} days: {formatPhp(app.totalPayablePhp)} ·{' '}
                          {stats ? `Remaining: ${formatPhp(stats.remainingBalance)}` : app.receivingBankName}
                        </div>
                        {app.adminNote && (
                          <div className="text-amber-600 dark:text-amber-300 font-semibold mt-0.5">
                            Admin Note: {app.adminNote}
                          </div>
                        )}
                      </div>
                      <div className={`text-[11px] ${theme.textMuted}`}>
                        {new Date(app.createdAt).toLocaleString()}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Record Loan Payment Modal */}
      {activePayModalLoan && payModalPreview && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => !submittingPayment && setPayModalLoanId(null)}
        >
          <form
            onSubmit={handleSubmitLoanPayment}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-2xl border ${theme.cardBorder} bg-white dark:bg-emerald-950 p-5 shadow-2xl space-y-4`}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className={`text-base font-black ${theme.textMain} flex items-center gap-2`}>
                  <CreditCard className="w-4 h-4 text-amber-500" />
                  Record Loan Payment
                </h3>
                <p className={`text-[11px] ${theme.textMuted}`}>
                  Loan #{activePayModalLoan.id.slice(-6).toUpperCase()} · Remaining Balance:{' '}
                  <strong className={theme.textMain}>{formatPhp(payModalPreview.remBal)}</strong>
                </p>
              </div>
              <button
                type="button"
                disabled={submittingPayment}
                onClick={() => setPayModalLoanId(null)}
                className="p-1.5 rounded-lg hover:bg-emerald-500/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className={labelClass}>Payment Amount (₱) *</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max={payModalPreview.remBal}
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className={`${inputClass} font-mono font-black`}
                />
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {payModalPreview.remInt > 0 && (
                    <button
                      type="button"
                      onClick={() => setPayAmount(String(payModalPreview.remInt))}
                      className="px-2 py-1 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-bold"
                    >
                      Interest Only ({formatPhp(payModalPreview.remInt)})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPayAmount(String(payModalPreview.remBal))}
                    className="px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold"
                  >
                    Full Balance ({formatPhp(payModalPreview.remBal)})
                  </button>
                </div>
              </div>

              {/* Live Allocation Breakdown */}
              <div className="rounded-xl p-3 bg-emerald-500/10 border border-emerald-500/25 grid grid-cols-3 gap-2 text-center text-[11px]">
                <div>
                  <div className={theme.textMuted}>To Interest</div>
                  <div className="font-black text-amber-600 dark:text-amber-300 tabular-nums">
                    {formatPhp(payModalPreview.interestPortion)}
                  </div>
                </div>
                <div>
                  <div className={theme.textMuted}>To Principal</div>
                  <div className={`font-black tabular-nums ${theme.textMain}`}>
                    {formatPhp(payModalPreview.principalPortion)}
                  </div>
                </div>
                <div>
                  <div className={theme.textMuted}>New Balance</div>
                  <div className="font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {formatPhp(payModalPreview.nextBalance)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelClass}>Payment Method *</label>
                  <select value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className={inputClass}>
                    {(config.bankOptions || DEFAULT_LOAN_CFG.bankOptions).map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                    <option value="Cash">Cash</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Reference Number *</label>
                  <input
                    type="text"
                    required
                    value={payRef}
                    onChange={(e) => setPayRef(e.target.value)}
                    placeholder="e.g., GCash Ref #123456"
                    className={inputClass}
                  />
                </div>
              </div>

              {payMethod.toLowerCase().includes('gcash') && (
                <div className={`rounded-xl border ${theme.cardBorder} bg-sky-500/5 p-3 flex items-center gap-3`}>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewPhoto({
                        title: 'CHOYCHAT Official GCash QR',
                        url: CHOYCHAT_OFFICIAL_GCASH_QR_URL,
                      })
                    }
                    className="shrink-0 rounded-lg overflow-hidden border border-sky-400/40 bg-white p-1 hover:opacity-90 transition"
                    title="Tap to enlarge CHOYCHAT GCash QR"
                  >
                    <img
                      src={CHOYCHAT_OFFICIAL_GCASH_QR_URL}
                      alt="CHOYCHAT Official GCash QR Code"
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 object-cover rounded"
                    />
                  </button>
                  <div className="min-w-0 text-[11px] space-y-0.5">
                    <div className={`font-black ${theme.textMain}`}>Scan CHOYCHAT GCash QR</div>
                    <p className={theme.textMuted}>
                      Tap QR to zoom, pay{' '}
                      <strong className={`tabular-nums ${theme.textMain}`}>
                        {formatPhp(Number(payAmount) || payModalPreview.remBal)}
                      </strong>
                      , then enter your GCash Ref # above.
                    </p>
                  </div>
                </div>
              )}

              <div>
                <label className={labelClass}>Note (Optional)</label>
                <input
                  type="text"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="Optional payment note..."
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Payment Receipt Screenshot (Optional)</label>
                <label className={`cursor-pointer rounded-xl border-2 border-dashed ${theme.cardBorder} p-2.5 flex items-center justify-center gap-2 text-xs font-bold hover:border-emerald-500 transition`}>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => void handlePhotoUpload(e.target.files?.[0], setPayReceiptUrl)}
                  />
                  <Upload className="w-4 h-4 text-emerald-500" />
                  <span className={theme.textMain}>
                    {payReceiptUrl ? 'Receipt Uploaded (Tap to replace)' : 'Upload Receipt Image'}
                  </span>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={submittingPayment}
                onClick={() => setPayModalLoanId(null)}
                className={`px-4 py-2 rounded-xl border ${theme.cardBorder} text-xs font-bold ${theme.textMain}`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingPayment}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {submittingPayment ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                {submittingPayment ? 'Submitting...' : 'Submit Payment'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Photo Lightbox Modal */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="max-w-2xl w-full rounded-2xl bg-slate-950 border border-white/15 p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between text-white">
              <div className="text-sm font-bold truncate">{previewPhoto.title}</div>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img src={previewPhoto.url} alt={previewPhoto.title} className="w-full max-h-[75vh] object-contain rounded-xl" />
          </div>
        </div>
      )}
    </div>
  );
};
