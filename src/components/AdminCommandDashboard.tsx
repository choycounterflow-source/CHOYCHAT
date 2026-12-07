import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Database,
  DollarSign,
  Download,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  HardDrive,
  Heart,
  Loader2,
  Lock,
  Plus,
  Printer,
  RefreshCw,
  Server,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sliders,
  Star,
  Trash2,
  ArrowDownCircle,
  ArrowUpCircle,
  Banknote,
  Building2,
  Coins,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { copyCsvToClipboard, exportAndLogCsv } from '../utils/adminCsvDiary';
import { ChoyCloudWeatherAnalyticsPanel } from './ChoyCloudWeatherAnalyticsPanel';

interface ActivityLogItem {
  id: string;
  category: string;
  actor: string;
  message: string;
  createdAt: string;
}

interface ErrorLogItem {
  id: string;
  source: string;
  severity: 'warning' | 'error' | 'critical';
  message: string;
  resolved: boolean;
  createdAt: string;
}

interface ChoyBankLedgerItem {
  id: string;
  asset: 'coins' | 'wallet';
  direction: 'user_in' | 'user_out' | 'admin_deposit' | 'admin_withdraw';
  amount: number;
  userId?: string;
  userName?: string;
  source: string;
  note: string;
  balanceAfter: number;
  createdAt: string;
}

interface ChoyBankSummary {
  coinsAvailable: number;
  walletAvailable: number;
  totalCoinsIn: number;
  totalCoinsOut: number;
  totalWalletIn: number;
  totalWalletOut: number;
  memberCoinsHeld: number;
  memberWalletHeld: number;
  ledger: ChoyBankLedgerItem[];
  updatedAt?: string;
}

interface CommandDashboardResponse {
  generatedAt: string;
  choyBank?: ChoyBankSummary;
  analytics: {
    totalEarningsPhp: number;
    approvedTerminalPhp: number;
    completedOrderRevenuePhp: number;
    stripeConfigured: boolean;
    successfulBuys: number;
    totalOrdersCount: number;
    visitorCounter: {
      todayVisits: number;
      totalVisits: number;
      liveActiveTraffic: number;
      lastVisitAt?: string;
    };
    totalLikes: number;
    totalUsersCount: number;
    pendingKycCount: number;
    blogPostsCount: number;
    contactMessagesCount: number;
    activityLogs: ActivityLogItem[];
    errorLogs: ErrorLogItem[];
    unresolvedErrorCount: number;
    ratingAnalytics?: {
      totalRatings: number;
      averageRating: number;
      breakdown: Record<1 | 2 | 3 | 4 | 5, number>;
      recentRatings: Array<{
        id: string;
        userId: string;
        userName: string;
        userRole: string;
        rating: number;
        comment: string;
        sessionMinutes: number;
        createdAt: string;
        updatedAt: string;
      }>;
    };
  };
  system: {
    database: {
      status: 'connected' | 'fallback_local';
      storageMode: 'postgres' | 'memory';
      storageStatus: string;
      latencyMs: number;
      pool: {
        enabled: boolean;
        source: string;
        max: number;
        totalCount: number;
        idleCount: number;
        waitingCount: number;
      };
      cpuUsagePct: number;
      ramUsagePct: number;
      ramUsedMb: number;
      ramTotalMb: number;
    };
    backendServer: {
      status: string;
      nodeVersion: string;
      uptimeSeconds: number;
      processRssMb: number;
      heapUsedMb: number;
      heapTotalMb: number;
      platform: string;
    };
    storageMonitor: {
      privateBucketName: string;
      privateBucketConfigured: boolean;
      publicBucketConfigured: boolean;
      privateBucketBytes: number;
      privateBucketFiles: number;
      foodImagesBytes: number;
      otherMediaBytes: number;
      totalStorageBytes: number;
      totalStorageGb: number;
      quotaGb: number;
    };
  };
}

interface CleanerResult {
  purgedErrorLogs: number;
  purgedActivityLogs: number;
  purgedAbandonedCarts: number;
  purgedTempFiles: number;
  purgedExpiredCookiesAndSessions: number;
  reclaimedBytes: number;
  cleanedAt: string;
}

interface AdminCommandDashboardProps {
  authToken?: string;
  onNavigateUserVerification: () => void;
  onNavigateFeatureToggles: () => void;
  onNavigateInvestSetup: () => void;
  onNavigateSecurityStudio: () => void;
}

function formatPhp(val: number): string {
  return `₱${(Number.isFinite(val) ? val : 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatBytesToGbMb(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0.000 GB (0 KB)';
  const gb = bytes / 1024 ** 3;
  const mb = bytes / 1024 ** 2;
  if (gb >= 0.1) return `${gb.toFixed(3)} GB`;
  if (mb >= 1) return `${gb.toFixed(4)} GB (${mb.toFixed(1)} MB)`;
  return `${gb.toFixed(5)} GB (${Math.max(1, Math.round(bytes / 1024))} KB)`;
}

function formatUptime(sec: number): string {
  const days = Math.floor(sec / 86400);
  const hours = Math.floor((sec % 86400) / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m ${sec % 60}s`;
}

export const AdminCommandDashboard: React.FC<AdminCommandDashboardProps> = ({
  authToken,
  onNavigateUserVerification,
  onNavigateFeatureToggles,
  onNavigateInvestSetup,
  onNavigateSecurityStudio,
}) => {
  const [data, setData] = useState<CommandDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [cleanerBusy, setCleanerBusy] = useState(false);
  const [cleanerResult, setCleanerResult] = useState<CleanerResult | null>(null);
  const [resolvingErrorId, setResolvingErrorId] = useState<string | null>(null);

  // Quick Blog Publisher state
  const [showBlogComposer, setShowBlogComposer] = useState(false);
  const [blogTitle, setBlogTitle] = useState('');
  const [blogCategory, setBlogCategory] = useState<
    'CHOY CHAT' | 'CHOYFOOD' | 'CHOY INVEST' | 'CHOY DTR COMPUTE' | 'CHOY LOAN' | 'CHOY GAMES'
  >('CHOY CHAT');
  const [blogExcerpt, setBlogExcerpt] = useState('');
  const [blogContent, setBlogContent] = useState('');
  const [blogCover, setBlogCover] = useState('/assets/images/blog_choy_chat_1795933733557.jpg');
  const [blogBusy, setBlogBusy] = useState(false);
  const [blogNotice, setBlogNotice] = useState('');

  // Comprehensive Report Generator state & handlers
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportScope, setReportScope] = useState<'all' | 'activity' | 'verification' | 'financial'>('all');
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  // Choy Bank Reserve Adjust form state
  const [bankAsset, setBankAsset] = useState<'coins' | 'wallet'>('wallet');
  const [bankMode, setBankMode] = useState<'deposit' | 'withdraw'>('deposit');
  const [bankAmount, setBankAmount] = useState('');
  const [bankNote, setBankNote] = useState('');
  const [bankBusy, setBankBusy] = useState(false);
  const [bankNotice, setBankNotice] = useState('');

  const handleDownloadCsvReport = () => {
    if (!data) return;
    setIsGeneratingReport(true);
    try {
      const rows = [
        ['Choy Chat Comprehensive Admin Report', new Date().toISOString()],
        ['Category', 'Metric', 'Value'],
        ['Financial', 'Total Earnings (PHP)', data.analytics.totalEarningsPhp],
        ['Financial', 'Terminal Revenue (PHP)', data.analytics.approvedTerminalPhp],
        ['Financial', 'Order Revenue (PHP)', data.analytics.completedOrderRevenuePhp],
        ['Financial', 'Stripe Configured', data.analytics.stripeConfigured ? 'Yes' : 'No'],
        ['Financial', 'Successful Purchases', data.analytics.successfulBuys],
        ['Financial', 'Total Orders Count', data.analytics.totalOrdersCount],
        ['Choy Bank', 'Coins Available (Bank Reserve)', data.choyBank?.coinsAvailable ?? 0],
        ['Choy Bank', 'Wallet Available (Bank Reserve PHP)', data.choyBank?.walletAvailable ?? 0],
        ['Choy Bank', 'Total Coins In', data.choyBank?.totalCoinsIn ?? 0],
        ['Choy Bank', 'Total Coins Out', data.choyBank?.totalCoinsOut ?? 0],
        ['Choy Bank', 'Total Wallet In (PHP)', data.choyBank?.totalWalletIn ?? 0],
        ['Choy Bank', 'Total Wallet Out (PHP)', data.choyBank?.totalWalletOut ?? 0],
        ['Users & KYC', 'Total Registered Users', data.analytics.totalUsersCount],
        ['Users & KYC', 'Pending KYC / Verifications', data.analytics.pendingKycCount],
        ['Platform Activity', 'Today Visits', data.analytics.visitorCounter.todayVisits],
        ['Platform Activity', 'Total Visits', data.analytics.visitorCounter.totalVisits],
        ['Platform Activity', 'Live Active Traffic', data.analytics.visitorCounter.liveActiveTraffic],
        ['Platform Activity', 'Total Likes', data.analytics.totalLikes],
        ['Platform Activity', 'Blog Posts Published', data.analytics.blogPostsCount],
        ['Platform Activity', 'Contact Messages', data.analytics.contactMessagesCount],
        ['Platform Activity', 'Unresolved Error Logs', data.analytics.unresolvedErrorCount],
        ['Ratings', 'Average App Rating', data.analytics.ratingAnalytics?.averageRating || 0],
        ['Ratings', 'Total Ratings Count', data.analytics.ratingAnalytics?.totalRatings || 0],
      ];

      data.analytics.activityLogs.forEach((log) => {
        rows.push(['Activity Log', `${log.category} - ${log.actor}`, `${log.message} (${log.createdAt})`]);
      });

      const csvBody = rows.map((e) => e.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
      const fileName = `choychat_comprehensive_report_${new Date().toISOString().slice(0, 10)}.csv`;
      void exportAndLogCsv({
        title: 'Comprehensive Admin Report',
        fileName,
        source: 'Admin Command Dashboard',
        csvContent: csvBody,
        rowCount: rows.length,
        authToken: authToken || undefined,
        isAdmin: true,
      });
    } finally {
      setIsGeneratingReport(false);
      setShowReportModal(false);
    }
  };

  const [copiedReportCsv, setCopiedReportCsv] = useState(false);

  const handleCopyCsvReport = async () => {
    if (!data) return;
    const rows = [
      ['Choy Chat Comprehensive Admin Report', new Date().toISOString()],
      ['Category', 'Metric', 'Value'],
      ['Financial', 'Total Earnings (PHP)', data.analytics.totalEarningsPhp],
      ['Financial', 'Terminal Revenue (PHP)', data.analytics.approvedTerminalPhp],
      ['Financial', 'Order Revenue (PHP)', data.analytics.completedOrderRevenuePhp],
      ['Choy Bank', 'Coins Available (Bank Reserve)', data.choyBank?.coinsAvailable ?? 0],
      ['Choy Bank', 'Wallet Available (Bank Reserve PHP)', data.choyBank?.walletAvailable ?? 0],
      ['Users & KYC', 'Total Registered Users', data.analytics.totalUsersCount],
      ['Users & KYC', 'Pending KYC / Verifications', data.analytics.pendingKycCount],
      ['Platform Activity', 'Total Visits', data.analytics.visitorCounter.totalVisits],
      ['Ratings', 'Average App Rating', data.analytics.ratingAnalytics?.averageRating || 0],
      ...data.analytics.activityLogs.map((log) => [
        'Activity Log',
        `${log.category} - ${log.actor}`,
        `${log.message} (${log.createdAt})`,
      ]),
    ];
    const csvBody = rows.map((e) => e.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
    const ok = await copyCsvToClipboard(csvBody);
    if (ok) {
      setCopiedReportCsv(true);
      window.setTimeout(() => setCopiedReportCsv(false), 2000);
    }
  };

  const handleDownloadPdfReport = () => {
    if (!data) return;
    setIsGeneratingReport(true);
    try {
      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        alert('Please allow popups to generate the PDF report view.');
        return;
      }
      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <title>Choy Chat Comprehensive Admin Report</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; padding: 32px; color: #0f172a; background: #ffffff; }
            h1 { font-size: 24px; font-weight: 900; margin-bottom: 4px; color: #065f46; }
            .subtitle { font-size: 12px; color: #64748b; margin-bottom: 24px; }
            section { margin-bottom: 24px; }
            h2 { font-size: 16px; font-weight: 800; border-bottom: 2px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 12px; color: #047857; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 12px; }
            th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; }
            th { background: #f1f5f9; font-weight: 700; }
            .badge { display: inline-block; padding: 2px 6px; background: #d1fae5; color: #065f46; border-radius: 4px; font-weight: 700; font-size: 10px; }
          </style>
        </head>
        <body>
          <h1>Choy Chat — Comprehensive Admin Report</h1>
          <div class="subtitle">Generated on ${new Date().toLocaleString()} | Scope: ${reportScope.toUpperCase()}</div>

          <section>
            <h2>1. Financial Summaries &amp; Revenue</h2>
            <table>
              <tr><th>Metric</th><th>Value</th></tr>
              <tr><td>Total Earnings (PHP)</td><td>₱${data.analytics.totalEarningsPhp.toLocaleString()}</td></tr>
              <tr><td>Terminal Revenue (PHP)</td><td>₱${data.analytics.approvedTerminalPhp.toLocaleString()}</td></tr>
              <tr><td>Order Revenue (PHP)</td><td>₱${data.analytics.completedOrderRevenuePhp.toLocaleString()}</td></tr>
              <tr><td>Stripe Configuration</td><td>${data.analytics.stripeConfigured ? 'Configured & Active' : 'Not Configured'}</td></tr>
              <tr><td>Successful Purchases / Orders</td><td>${data.analytics.successfulBuys} / ${data.analytics.totalOrdersCount}</td></tr>
            </table>
          </section>

          <section>
            <h2>2. User Verification &amp; Activity Statuses</h2>
            <table>
              <tr><th>Metric</th><th>Count</th></tr>
              <tr><td>Total Registered Users</td><td>${data.analytics.totalUsersCount}</td></tr>
              <tr><td>Pending KYC / Verifications</td><td>${data.analytics.pendingKycCount}</td></tr>
              <tr><td>Today Visits</td><td>${data.analytics.visitorCounter.todayVisits}</td></tr>
              <tr><td>Total Historic Visits</td><td>${data.analytics.visitorCounter.totalVisits}</td></tr>
              <tr><td>Live Active Traffic</td><td>${data.analytics.visitorCounter.liveActiveTraffic} online</td></tr>
            </table>
          </section>

          <section>
            <h2>3. Platform Interactions &amp; Engagement</h2>
            <table>
              <tr><th>Metric</th><th>Value</th></tr>
              <tr><td>Total Likes</td><td>${data.analytics.totalLikes}</td></tr>
              <tr><td>Published Blog Articles</td><td>${data.analytics.blogPostsCount}</td></tr>
              <tr><td>Contact Messages</td><td>${data.analytics.contactMessagesCount}</td></tr>
              <tr><td>Unresolved Error Logs</td><td>${data.analytics.unresolvedErrorCount}</td></tr>
              <tr><td>Average Rating</td><td>${data.analytics.ratingAnalytics?.averageRating || 0} / 5.0 (${data.analytics.ratingAnalytics?.totalRatings || 0} reviews)</td></tr>
            </table>
          </section>

          <section>
            <h2>4. Recent Activity Audit Trail</h2>
            <table>
              <tr><th>Time</th><th>Category</th><th>Actor</th><th>Message</th></tr>
              ${data.analytics.activityLogs
                .slice(0, 20)
                .map(
                  (l) => `
                <tr>
                  <td>${new Date(l.createdAt).toLocaleString()}</td>
                  <td><span class="badge">${l.category}</span></td>
                  <td>${l.actor}</td>
                  <td>${l.message}</td>
                </tr>
              `
                )
                .join('')}
            </table>
          </section>

          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
        </html>
      `;
      printWindow.document.write(html);
      printWindow.document.close();
    } finally {
      setIsGeneratingReport(false);
      setShowReportModal(false);
    }
  };

  const buildHeaders = useCallback(
    (json = false): Record<string, string> => {
      const h: Record<string, string> = { 'X-Requested-With': 'XMLHttpRequest' };
      if (json) h['Content-Type'] = 'application/json';
      if (authToken) h.Authorization = `Bearer ${authToken}`;
      return h;
    },
    [authToken]
  );

  const loadDashboard = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      setErrorMsg('');
      try {
        const res = await fetch('/api/admin/command-dashboard', {
          headers: buildHeaders(),
          credentials: 'include',
        });
        const payload = await res.json();
        if (!res.ok) throw new Error(payload?.error || 'Failed to load Admin Dashboard.');
        setData(payload as CommandDashboardResponse);
      } catch (err: unknown) {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to load Admin Dashboard.');
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [buildHeaders]
  );

  useEffect(() => {
    void loadDashboard(false);
    const interval = window.setInterval(() => {
      void loadDashboard(true);
    }, 30_000);
    return () => window.clearInterval(interval);
  }, [loadDashboard]);

  const handleRunCleaner = async () => {
    setCleanerBusy(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/system/cleaner', {
        method: 'POST',
        headers: buildHeaders(true),
        credentials: 'include',
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload?.error || 'System cleaner failed.');
      setCleanerResult(payload as CleanerResult);
      await loadDashboard(true);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'System cleaner failed.');
    } finally {
      setCleanerBusy(false);
    }
  };

  const handleResolveError = async (id: string) => {
    setResolvingErrorId(id);
    try {
      const res = await fetch(`/api/admin/error-logs/${encodeURIComponent(id)}/resolve`, {
        method: 'POST',
        headers: buildHeaders(true),
        credentials: 'include',
      });
      if (res.ok) {
        await loadDashboard(true);
      }
    } finally {
      setResolvingErrorId(null);
    }
  };

  const handlePublishBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    setBlogBusy(true);
    setBlogNotice('');
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/blog', {
        method: 'POST',
        headers: buildHeaders(true),
        credentials: 'include',
        body: JSON.stringify({
          title: blogTitle.trim(),
          category: blogCategory,
          excerpt: blogExcerpt.trim(),
          content: blogContent.trim(),
          coverImage: blogCover,
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload?.error || 'Failed to publish article.');
      setBlogTitle('');
      setBlogExcerpt('');
      setBlogContent('');
      setBlogNotice(`Published "${payload.post?.title}" to the public SEO Blog.`);
      setShowBlogComposer(false);
      await loadDashboard(true);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to publish blog article.');
    } finally {
      setBlogBusy(false);
    }
  };

  const handleChoyBankAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmt = Number(bankAmount);
    if (!Number.isFinite(numericAmt) || numericAmt <= 0) {
      setErrorMsg('Enter a valid positive amount for Choy Bank.');
      return;
    }
    setBankBusy(true);
    setBankNotice('');
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/choy-bank/adjust', {
        method: 'POST',
        headers: buildHeaders(true),
        credentials: 'include',
        body: JSON.stringify({
          asset: bankAsset,
          mode: bankMode,
          amount: numericAmt,
          note: bankNote.trim(),
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload?.error || 'Failed to update Choy Bank reserve.');
      setBankAmount('');
      setBankNote('');
      setBankNotice(
        `Choy Bank updated: ${bankMode === 'deposit' ? '+' : '-'}${
          bankAsset === 'coins' ? `${numericAmt.toLocaleString()} CHOY Coins` : formatPhp(numericAmt)
        }.`
      );
      await loadDashboard(true);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update Choy Bank reserve.');
    } finally {
      setBankBusy(false);
    }
  };

  const storagePercent = data
    ? Math.min(100, (data.system.storageMonitor.totalStorageGb / Math.max(1, data.system.storageMonitor.quotaGb)) * 100)
    : 0;

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-12 text-slate-100">
      {/* Top Bar Contract: Breadcrumb + Primary Actions */}
      <div className="rounded-2xl bg-slate-950 border border-slate-800 px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-slate-400">
            Admin Console / Command Homepage
          </div>
          <h2
            className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-0.5"
            style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
          >
            Platform Operations &amp; Backend Control
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onNavigateUserVerification}
            className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
          >
            <FileCheck2 className="w-4 h-4" />
            <span>
              User Verification{data && data.analytics.pendingKycCount > 0 ? ` (${data.analytics.pendingKycCount})` : ''}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              const token = authToken || '';
              window.open(`/api/admin/export-all-values?token=${encodeURIComponent(token)}`, '_blank');
            }}
            className="px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
            title="Download complete database export of all app values and records"
          >
            <Database className="w-4 h-4" />
            <span>Export All Values (JSON)</span>
          </button>
          <button
            type="button"
            onClick={() => setShowReportModal(true)}
            className="px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
            title="Generate comprehensive CSV or PDF reports of all user activity, verification statuses, and financial summaries"
          >
            <FileText className="w-4 h-4" />
            <span>Generate Reports</span>
          </button>
          <button
            type="button"
            onClick={() => setShowBlogComposer((v) => !v)}
            className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
          >
            <BookOpen className="w-4 h-4 text-emerald-400" />
            <span>Publish Blog Article</span>
          </button>
          <button
            type="button"
            onClick={() => void loadDashboard(false)}
            className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Quick Dark Navigation Bar Linking Core Admin Workflows */}
      <nav
        aria-label="Admin Operations Quick Links"
        className="grid grid-cols-2 md:grid-cols-4 gap-3"
      >
        <button
          type="button"
          onClick={onNavigateUserVerification}
          className="rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 p-3.5 text-left transition flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-white truncate">User Verification (KYC)</div>
              <div className="text-[11px] text-slate-400 truncate">Private IDs &amp; Real Names</div>
            </div>
          </div>
          {data && data.analytics.pendingKycCount > 0 && (
            <span className="text-xs font-mono font-bold text-amber-400 tabular-nums shrink-0">
              {data.analytics.pendingKycCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onNavigateFeatureToggles}
          className="rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 p-3.5 text-left transition flex items-center gap-2.5"
        >
          <Sliders className="w-4 h-4 text-sky-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white truncate">Feature Enable / Disable</div>
            <div className="text-[11px] text-slate-400 truncate">Toggle modules &amp; Coming Soon</div>
          </div>
        </button>

        <button
          type="button"
          onClick={onNavigateInvestSetup}
          className="rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 p-3.5 text-left transition flex items-center gap-2.5"
        >
          <TrendingUp className="w-4 h-4 text-amber-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white truncate">Invest Setup</div>
            <div className="text-[11px] text-slate-400 truncate">5%/day × 30d plans</div>
          </div>
        </button>

        <button
          type="button"
          onClick={onNavigateSecurityStudio}
          className="rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 p-3.5 text-left transition flex items-center gap-2.5"
        >
          <Lock className="w-4 h-4 text-rose-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-white truncate">Security Studio</div>
            <div className="text-[11px] text-slate-400 truncate">Backups, keys &amp; RLS rules</div>
          </div>
        </button>
      </nav>

      <ChoyCloudWeatherAnalyticsPanel
        authToken={authToken}
        databaseMetrics={data?.system.database}
      />

      {errorMsg && (
        <div className="rounded-xl bg-rose-950/70 border border-rose-700/60 px-4 py-3 text-xs font-medium text-rose-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {blogNotice && (
        <div className="rounded-xl bg-emerald-950/80 border border-emerald-700/60 px-4 py-3 text-xs font-medium text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{blogNotice}</span>
        </div>
      )}

      {/* Optional Admin Blog Composer Drawer */}
      {showBlogComposer && (
        <form
          onSubmit={handlePublishBlog}
          className="rounded-2xl bg-slate-900 border border-slate-800 p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-400" />
              Publish New Public Blog Article (SEO &amp; AdSense Friendly)
            </h3>
            <button
              type="button"
              onClick={() => setShowBlogComposer(false)}
              className="text-xs text-slate-400 hover:text-white"
            >
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Article Title</label>
              <input
                type="text"
                required
                value={blogTitle}
                onChange={(e) => setBlogTitle(e.target.value)}
                placeholder="e.g. Top 5 Late-Night Local Eats in Our Neighborhood"
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Category</label>
                <select
                  value={blogCategory}
                  onChange={(e) => setBlogCategory(e.target.value as typeof blogCategory)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="CHOY CHAT">CHOY CHAT</option>
                  <option value="CHOYFOOD">CHOYFOOD</option>
                  <option value="CHOY INVEST">CHOY INVEST</option>
                  <option value="CHOY DTR COMPUTE">CHOY DTR COMPUTE</option>
                  <option value="CHOY LOAN">CHOY LOAN</option>
                  <option value="CHOY GAMES">CHOY GAMES</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Cover Photo</label>
                <select
                  value={blogCover}
                  onChange={(e) => setBlogCover(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="/assets/images/blog_choy_chat_1795933733557.jpg">CHOY CHAT Editorial</option>
                  <option value="/assets/images/blog_choyfood_1795933734372.jpg">CHOYFOOD Feast</option>
                  <option value="/assets/images/blog_choy_invest_1795933736095.jpg">CHOY INVEST Portfolio</option>
                  <option value="/assets/images/blog_choy_dtr_compute_1795933737355.jpg">CHOY DTR COMPUTE Desk</option>
                  <option value="/assets/images/blog_choy_loan_1795933737827.jpg">CHOY LOAN Community</option>
                  <option value="/assets/images/blog_choy_games_1795933738609.jpg">CHOY GAMES Tabletop</option>
                </select>
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1">Short Excerpt (SEO Summary)</label>
              <input
                type="text"
                value={blogExcerpt}
                onChange={(e) => setBlogExcerpt(e.target.value)}
                placeholder="One-sentence summary shown on the homepage and search snippets..."
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Article Body (separate paragraphs with a blank line)
              </label>
              <textarea
                required
                rows={4}
                value={blogContent}
                onChange={(e) => setBlogContent(e.target.value)}
                placeholder="Write helpful tips for local food customers, featured restaurants, or rider community highlights..."
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={blogBusy}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50"
            >
              {blogBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>Publish to Public Blog</span>
            </button>
          </div>
        </form>
      )}

      {loading && !data ? (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-10 flex items-center justify-center gap-3 text-slate-300 text-sm">
          <Loader2 className="w-5 h-5 animate-spin text-emerald-400" />
          <span>Loading platform analytics and system diagnostics...</span>
        </div>
      ) : data ? (
        <>
          {/* ================================================================ */}
          {/* SECTION 1: APP OVERVIEW ANALYTICS                                */}
          {/* ================================================================ */}
          <section aria-labelledby="admin-analytics-heading" className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800 pb-2.5">
              <div>
                <h3
                  id="admin-analytics-heading"
                  className="text-base font-bold text-white"
                  style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                >
                  App Overview Analytics
                </h3>
                <p className="text-xs text-slate-400">
                  Real-time revenue, completed food orders, traffic, likes, activity feed, and webhook alerts.
                </p>
              </div>
              <div className="text-xs text-slate-400 font-mono tabular-nums">
                {data.analytics.totalUsersCount} registered accounts · {data.analytics.blogPostsCount} published articles
              </div>
            </div>

            {/* 4 Primary KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Total Earnings */}
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-400">Total Earnings</span>
                  <DollarSign className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-2xl font-bold text-white font-mono tabular-nums">
                  {formatPhp(data.analytics.totalEarningsPhp)}
                </div>
                <div className="text-[11px] text-slate-400 flex items-center justify-between gap-2">
                  <span>{data.analytics.stripeConfigured ? 'Stripe Connected' : 'Stripe Key Ready'}</span>
                  <span className="font-mono tabular-nums text-emerald-400">
                    Orders {formatPhp(data.analytics.completedOrderRevenuePhp)}
                  </span>
                </div>
              </div>

              {/* Successful Buys */}
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-400">Successful Buys</span>
                  <ShoppingBag className="w-4 h-4 text-sky-400" />
                </div>
                <div className="text-2xl font-bold text-white font-mono tabular-nums">
                  {data.analytics.successfulBuys.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-400">
                  Completed food &amp; marketplace orders out of {data.analytics.totalOrdersCount} total
                </div>
              </div>

              {/* Visitor Counter */}
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-400">Visitor Counter</span>
                  <Eye className="w-4 h-4 text-amber-400" />
                </div>
                <div className="text-2xl font-bold text-white font-mono tabular-nums">
                  {data.analytics.visitorCounter.todayVisits.toLocaleString()}
                  <span className="text-xs font-sans font-normal text-slate-400 ml-1.5">today</span>
                </div>
                <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                  {data.analytics.visitorCounter.totalVisits.toLocaleString()} total · {data.analytics.visitorCounter.liveActiveTraffic} live active
                </div>
              </div>

              {/* Total Likes */}
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-400">Total Likes</span>
                  <Heart className="w-4 h-4 text-rose-400" />
                </div>
                <div className="text-2xl font-bold text-white font-mono tabular-nums">
                  {data.analytics.totalLikes.toLocaleString()}
                </div>
                <div className="text-[11px] text-slate-400">
                  Customer favorites &amp; dish ratings across community posts
                </div>
              </div>
            </div>

            {/* ============================================================== */}
            {/* CHOY BANK — ADMIN TREASURY & CASH-IN / CASH-OUT TERMINAL       */}
            {/* ============================================================== */}
            <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/60 border border-emerald-500/35 p-5 space-y-5 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-emerald-400 shrink-0">
                    <Building2 className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-emerald-400">
                      Admin-Only Treasury Terminal · Separate from User Choy Coins &amp; Choy Wallet
                    </div>
                    <h4
                      className="text-lg font-extrabold text-white tracking-tight"
                      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                    >
                      CHOY BANK — Cash In / Cash Out Monitor
                    </h4>
                  </div>
                </div>
                <div className="text-right text-[11px] text-slate-400 font-mono tabular-nums space-y-0.5">
                  <div>
                    User Circulation: <span className="text-amber-300 font-bold">{(data.choyBank?.memberCoinsHeld ?? 0).toLocaleString()} CHOY</span> ·{' '}
                    <span className="text-emerald-300 font-bold">{formatPhp(data.choyBank?.memberWalletHeld ?? 0)}</span>
                  </div>
                  <div className="text-[10px] text-slate-500">
                    Auto-deducts on User Cash-In · Auto-returns on User Cash-Out
                  </div>
                </div>
              </div>

              {bankNotice && (
                <div className="rounded-xl bg-emerald-950/80 border border-emerald-700/60 px-3.5 py-2.5 text-xs font-semibold text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{bankNotice}</span>
                </div>
              )}

              {/* Primary Bank Vault Availability (2 Large Cards) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl bg-slate-950/85 border border-amber-500/40 p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-amber-400">
                      COINS AVAILABLE
                    </span>
                    <Coins className="w-5 h-5 text-amber-400" />
                  </div>
                  <div className="text-3xl font-black text-white font-mono tabular-nums">
                    {(data.choyBank?.coinsAvailable ?? 0).toLocaleString()}{' '}
                    <span className="text-sm font-bold text-amber-400">CHOY</span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Admin bank coin reserve stock (deducted when users Cash In Coins, returned when users Cash Out / Redeem)
                  </p>
                </div>

                <div className="rounded-xl bg-slate-950/85 border border-emerald-500/40 p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-emerald-400">
                      WALLET AVAILABLE
                    </span>
                    <Wallet className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div className="text-3xl font-black text-white font-mono tabular-nums">
                    {formatPhp(data.choyBank?.walletAvailable ?? 0)}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Admin bank Choy Wallet PHP stock (deducted when users Cash In Wallet, returned on Cash Out / Withdrawal)
                  </p>
                </div>
              </div>

              {/* 4 Flow Totals: Total Coins In / Out, Total Wallet In / Out */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                      TOTAL COINS IN
                    </span>
                    <ArrowDownCircle className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="text-xl font-black text-white font-mono tabular-nums">
                    {(data.choyBank?.totalCoinsIn ?? 0).toLocaleString()} <span className="text-xs text-amber-400">CHOY</span>
                  </div>
                  <div className="text-[10px] text-slate-400">Total Choy Coins cashed in / issued to users</div>
                </div>

                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                      TOTAL COINS OUT
                    </span>
                    <ArrowUpCircle className="w-4 h-4 text-rose-400" />
                  </div>
                  <div className="text-xl font-black text-white font-mono tabular-nums">
                    {(data.choyBank?.totalCoinsOut ?? 0).toLocaleString()} <span className="text-xs text-rose-400">CHOY</span>
                  </div>
                  <div className="text-[10px] text-slate-400">Total Choy Coins cashed out / redeemed by users</div>
                </div>

                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                      TOTAL WALLET IN
                    </span>
                    <ArrowDownCircle className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="text-xl font-black text-white font-mono tabular-nums">
                    {formatPhp(data.choyBank?.totalWalletIn ?? 0)}
                  </div>
                  <div className="text-[10px] text-slate-400">Total Choy Wallet PHP cashed in by users</div>
                </div>

                <div className="rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                      TOTAL WALLET OUT
                    </span>
                    <ArrowUpCircle className="w-4 h-4 text-sky-400" />
                  </div>
                  <div className="text-xl font-black text-white font-mono tabular-nums">
                    {formatPhp(data.choyBank?.totalWalletOut ?? 0)}
                  </div>
                  <div className="text-[10px] text-slate-400">Total Choy Wallet PHP cashed out / withdrawn</div>
                </div>
              </div>

              {/* Admin Stock Management Form + Live Terminal Ledger */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <form
                  onSubmit={handleChoyBankAdjust}
                  className="lg:col-span-5 rounded-xl bg-slate-950/80 border border-slate-800 p-4 space-y-3"
                >
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <Banknote className="w-4 h-4 text-emerald-400" />
                    <span>Manage Choy Bank Reserve Stock</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={bankAsset}
                      onChange={(e) => setBankAsset(e.target.value as 'coins' | 'wallet')}
                      className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="wallet">Choy Wallet (PHP ₱)</option>
                      <option value="coins">Choy Coins (CHOY)</option>
                    </select>
                    <select
                      value={bankMode}
                      onChange={(e) => setBankMode(e.target.value as 'deposit' | 'withdraw')}
                      className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-emerald-500"
                    >
                      <option value="deposit">+ Deposit / Add Stock</option>
                      <option value="withdraw">- Deduct / Withdraw Stock</option>
                    </select>
                  </div>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={bankAmount}
                    onChange={(e) => setBankAmount(e.target.value)}
                    placeholder={bankAsset === 'coins' ? 'Amount in CHOY Coins (e.g. 50000)' : 'Amount in PHP (e.g. 10000)'}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                  />
                  <input
                    type="text"
                    value={bankNote}
                    onChange={(e) => setBankNote(e.target.value)}
                    placeholder="Purchase cost / funding note (optional)"
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    disabled={bankBusy}
                    className={`w-full py-2.5 rounded-lg text-xs font-bold text-white transition flex items-center justify-center gap-1.5 disabled:opacity-50 ${
                      bankMode === 'deposit'
                        ? 'bg-emerald-600 hover:bg-emerald-500'
                        : 'bg-rose-600 hover:bg-rose-500'
                    }`}
                  >
                    {bankBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Building2 className="w-3.5 h-3.5" />}
                    <span>
                      {bankMode === 'deposit'
                        ? `Add to ${bankAsset === 'coins' ? 'Coins Available' : 'Wallet Available'}`
                        : `Deduct from ${bankAsset === 'coins' ? 'Coins Available' : 'Wallet Available'}`}
                    </span>
                  </button>
                </form>

                {/* Live Choy Bank Terminal Ledger */}
                <div className="lg:col-span-7 rounded-xl bg-slate-950/80 border border-slate-800 p-4 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-xs font-bold text-white">Choy Bank Terminal Ledger (Cash In / Cash Out)</span>
                    <span className="text-[11px] font-mono text-slate-400">
                      {(data.choyBank?.ledger || []).length} recent entries
                    </span>
                  </div>
                  <div className="max-h-52 overflow-y-auto divide-y divide-slate-800/80 pr-1">
                    {!data.choyBank?.ledger || data.choyBank.ledger.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-400">
                        No Choy Bank terminal movements yet. Deposit reserve stock or wait for user Cash-In / Cash-Out activity.
                      </p>
                    ) : (
                      data.choyBank.ledger.map((entry) => {
                        const isCoins = entry.asset === 'coins';
                        const isIncrease = entry.direction === 'admin_deposit' || entry.direction === 'user_out';
                        const dirLabel =
                          entry.direction === 'user_in'
                            ? 'USER CASH-IN'
                            : entry.direction === 'user_out'
                            ? 'USER CASH-OUT'
                            : entry.direction === 'admin_deposit'
                            ? 'BANK DEPOSIT'
                            : 'BANK DEDUCT';
                        return (
                          <div key={entry.id} className="py-2 flex items-start justify-between gap-3 text-xs">
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span
                                  className={`text-[10px] font-black px-1.5 py-0.5 rounded font-mono ${
                                    entry.direction === 'user_in'
                                      ? 'bg-amber-500/20 text-amber-300'
                                      : entry.direction === 'user_out'
                                      ? 'bg-sky-500/20 text-sky-300'
                                      : entry.direction === 'admin_deposit'
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : 'bg-rose-500/20 text-rose-300'
                                  }`}
                                >
                                  {dirLabel}
                                </span>
                                <span className="font-semibold text-white truncate">
                                  {entry.userName || 'Admin'}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400 truncate">{entry.note}</p>
                            </div>
                            <div className="text-right font-mono shrink-0">
                              <div className={`font-bold ${isIncrease ? 'text-emerald-400' : 'text-amber-300'}`}>
                                {isIncrease ? '+' : '-'}
                                {isCoins ? `${entry.amount.toLocaleString()} CHOY` : formatPhp(entry.amount)}
                              </div>
                              <div className="text-[10px] text-slate-500">
                                Bal: {isCoins ? `${entry.balanceAfter.toLocaleString()} CHOY` : formatPhp(entry.balanceAfter)}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* 5-Star App Rating Analytics */}
            {data.analytics.ratingAnalytics && (
              <div className="rounded-xl bg-slate-900 border border-amber-500/30 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                      <Star className="w-5 h-5 fill-amber-400" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white">User 5-Star App Rating Analytics</h4>
                      <p className="text-[11px] text-slate-400">
                        Automatic 30-minute logged-in rating prompts &amp; member feedback
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-xl font-black text-amber-400 font-mono tabular-nums">
                        {data.analytics.ratingAnalytics.averageRating.toFixed(2)} / 5.00 ★
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {data.analytics.ratingAnalytics.totalRatings.toLocaleString()} rated user{data.analytics.ratingAnalytics.totalRatings === 1 ? '' : 's'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Star Breakdown Bars */}
                  <div className="space-y-2">
                    {([5, 4, 3, 2, 1] as const).map((star) => {
                      const count = data.analytics.ratingAnalytics?.breakdown?.[star] || 0;
                      const total = data.analytics.ratingAnalytics?.totalRatings || 0;
                      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                      return (
                        <div key={star} className="flex items-center gap-2.5 text-xs">
                          <span className="w-12 font-mono font-bold text-amber-300 shrink-0">{star} ★</span>
                          <div className="flex-1 h-2.5 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 rounded-full transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="w-16 text-right font-mono text-[11px] text-slate-300 tabular-nums shrink-0">
                            {count} ({pct}%)
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Recent Ratings List */}
                  <div className="max-h-44 overflow-y-auto divide-y divide-slate-800/80 pr-1">
                    {data.analytics.ratingAnalytics.recentRatings.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-400">
                        No 5-star ratings submitted yet. Users are prompted automatically after 30 minutes of app usage.
                      </p>
                    ) : (
                      data.analytics.ratingAnalytics.recentRatings.map((item) => (
                        <div key={item.id} className="py-2 flex items-start justify-between gap-2 text-xs">
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-white">{item.userName}</span>
                              <span className="text-amber-400 font-mono text-[11px]">
                                {'★'.repeat(Math.max(1, Math.min(5, item.rating)))}
                                {'☆'.repeat(5 - Math.max(1, Math.min(5, item.rating)))}
                              </span>
                              {item.sessionMinutes > 0 && (
                                <span className="text-[10px] text-slate-500 font-mono">
                                  ({item.sessionMinutes}m session)
                                </span>
                              )}
                            </div>
                            {item.comment && (
                              <p className="text-slate-300 text-[11px] break-words">"{item.comment}"</p>
                            )}
                          </div>
                          <time className="text-[10px] text-slate-500 font-mono shrink-0">
                            {new Date(item.updatedAt || item.createdAt).toLocaleDateString()}
                          </time>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* System Activity Log & Error Log (2-column balanced split) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
              {/* System Activity Log */}
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 flex flex-col">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-emerald-400" />
                    <h4 className="text-sm font-semibold text-white">System Activity Log</h4>
                  </div>
                  <span className="text-xs text-slate-400 font-mono tabular-nums">
                    {data.analytics.activityLogs.length} events
                  </span>
                </div>

                <div className="mt-3 max-h-64 overflow-y-auto divide-y divide-slate-800/80 pr-1">
                  {data.analytics.activityLogs.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-400">
                      No activity logged yet. Registrations, orders, and cleanups appear here.
                    </p>
                  ) : (
                    data.analytics.activityLogs.map((log) => (
                      <div key={log.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <span className="font-semibold text-white">{log.actor}</span>
                          <span className="text-slate-500 mx-1.5">·</span>
                          <span className="text-slate-300">{log.message}</span>
                        </div>
                        <time className="text-[11px] text-slate-500 font-mono tabular-nums whitespace-nowrap shrink-0">
                          {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </time>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Error Log (Backend & Stripe Webhook Failures) */}
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 flex flex-col">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2">
                    <ShieldAlert
                      className={`w-4 h-4 ${
                        data.analytics.unresolvedErrorCount > 0 ? 'text-rose-400' : 'text-emerald-400'
                      }`}
                    />
                    <h4 className="text-sm font-semibold text-white">Error Log &amp; Stripe Webhooks</h4>
                  </div>
                  <span
                    className={`text-xs font-mono font-semibold tabular-nums ${
                      data.analytics.unresolvedErrorCount > 0 ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {data.analytics.unresolvedErrorCount > 0
                      ? `${data.analytics.unresolvedErrorCount} Needs Attention`
                      : '0 Active Errors'}
                  </span>
                </div>

                <div className="mt-3 max-h-64 overflow-y-auto divide-y divide-slate-800/80 pr-1">
                  {data.analytics.errorLogs.length === 0 ? (
                    <div className="py-6 text-center space-y-1">
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 mx-auto" />
                      <p className="text-xs font-medium text-slate-200">
                        No backend errors or Stripe webhook failures recorded.
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Stripe webhook signature mismatches and server exceptions appear here immediately.
                      </p>
                    </div>
                  ) : (
                    data.analytics.errorLogs.map((err) => (
                      <div key={err.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 text-[11px] font-mono">
                            <span
                              className={
                                err.resolved
                                  ? 'text-slate-500'
                                  : err.severity === 'critical'
                                  ? 'text-rose-400 font-bold'
                                  : 'text-amber-400 font-semibold'
                              }
                            >
                              {err.source} · {err.resolved ? 'resolved' : err.severity}
                            </span>
                            <span className="text-slate-500">
                              {new Date(err.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <p className={err.resolved ? 'text-slate-500 line-through' : 'text-slate-200'}>
                            {err.message}
                          </p>
                        </div>
                        {!err.resolved && (
                          <button
                            type="button"
                            disabled={resolvingErrorId === err.id}
                            onClick={() => void handleResolveError(err.id)}
                            className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200 whitespace-nowrap shrink-0"
                          >
                            {resolvingErrorId === err.id ? '...' : 'Resolve'}
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* ================================================================ */}
          {/* SECTION 2: SYSTEM & BACKEND MANAGEMENT TOOLS                     */}
          {/* ================================================================ */}
          <section aria-labelledby="admin-system-heading" className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800 pb-2.5">
              <div>
                <h3
                  id="admin-system-heading"
                  className="text-base font-bold text-white"
                  style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                >
                  System &amp; Backend Management Tools
                </h3>
                <p className="text-xs text-slate-400">
                  Live database connection health, Node.js runtime monitor, private bucket storage quota, and automated cleaner.
                </p>
              </div>
              <div className="text-xs text-slate-400 font-mono">
                Private KYC Bucket: {data.system.storageMonitor.privateBucketName} (PRIVATE)
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Supabase / PostgreSQL Database Status */}
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Database className="w-4 h-4 text-emerald-400" />
                    <h4 className="text-sm font-semibold text-white">Supabase Database Status</h4>
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      data.system.database.status === 'connected' ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {data.system.database.status === 'connected' ? 'Live Connected' : 'Local Fallback'}
                  </span>
                </div>

                <div className="text-xs text-slate-300 space-y-2 font-mono tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-sans">Query Ping</span>
                    <span>{data.system.database.latencyMs} ms</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-sans">Pool Connections</span>
                    <span>
                      {data.system.database.pool.totalCount} / {data.system.database.pool.max}
                    </span>
                  </div>
                </div>

                {/* CPU & RAM Usage Bars */}
                <div className="space-y-2.5 pt-2 border-t border-slate-800">
                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-400 flex items-center gap-1">
                        <Cpu className="w-3 h-3" /> Host CPU Load
                      </span>
                      <span className="font-mono tabular-nums text-slate-200">
                        {data.system.database.cpuUsagePct}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${Math.max(4, data.system.database.cpuUsagePct)}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-slate-400">Host RAM Usage</span>
                      <span className="font-mono tabular-nums text-slate-200">
                        {data.system.database.ramUsedMb} / {data.system.database.ramTotalMb} MB ({data.system.database.ramUsagePct}%)
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-sky-500 rounded-full"
                        style={{ width: `${Math.max(4, data.system.database.ramUsagePct)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Backend Server Monitor */}
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Server className="w-4 h-4 text-sky-400" />
                    <h4 className="text-sm font-semibold text-white">Backend Server Monitor</h4>
                  </div>
                  <span className="text-xs font-semibold text-emerald-400">Operational</span>
                </div>

                <div className="rounded-lg bg-emerald-950/60 border border-emerald-800/60 px-3 py-2 text-xs text-emerald-200 flex items-center justify-between">
                  <span>Node.js {data.system.backendServer.nodeVersion}</span>
                  <span className="font-mono tabular-nums">
                    Uptime {formatUptime(data.system.backendServer.uptimeSeconds)}
                  </span>
                </div>

                <div className="text-xs space-y-2 font-mono tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-sans">Process Memory (RSS)</span>
                    <span className="text-slate-200">{data.system.backendServer.processRssMb} MB</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-sans">V8 Heap Used / Total</span>
                    <span className="text-slate-200">
                      {data.system.backendServer.heapUsedMb} / {data.system.backendServer.heapTotalMb} MB
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-sans">OS Platform</span>
                    <span className="text-slate-200">{data.system.backendServer.platform}</span>
                  </div>
                </div>
              </div>

              {/* Storage Monitor (Private Bucket + Food Images) */}
              <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <HardDrive className="w-4 h-4 text-amber-400" />
                    <h4 className="text-sm font-semibold text-white">Storage Monitor</h4>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-300">
                    {data.system.storageMonitor.totalStorageGb.toFixed(4)} / {data.system.storageMonitor.quotaGb} GB
                  </span>
                </div>

                <div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-amber-400 rounded-full"
                      style={{ width: `${Math.max(2, storagePercent)}%` }}
                    />
                  </div>
                </div>

                <div className="text-xs space-y-2">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Private Bucket (Valid IDs &amp; Real Photos)</span>
                    <span className="font-mono tabular-nums text-emerald-300 text-right">
                      {formatBytesToGbMb(data.system.storageMonitor.privateBucketBytes)} ({data.system.storageMonitor.privateBucketFiles} files)
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Food &amp; Marketplace Images</span>
                    <span className="font-mono tabular-nums text-slate-200 text-right">
                      {formatBytesToGbMb(data.system.storageMonitor.foodImagesBytes)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">Other App Media</span>
                    <span className="font-mono tabular-nums text-slate-200 text-right">
                      {formatBytesToGbMb(data.system.storageMonitor.otherMediaBytes)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Storage & Database Cleaner Tool */}
            <div className="rounded-xl bg-slate-900 border border-slate-800 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Trash2 className="w-4 h-4 text-rose-400" />
                  <h4 className="text-sm font-bold text-white">Storage &amp; Database Cleaner Tool</h4>
                </div>
                <p className="text-xs text-slate-400 max-w-2xl">
                  Runs the scheduled maintenance job now to hard-delete abandoned guest carts, expired temporary cookies/sessions, stale chunked upload temp files, and resolved or expired error logs older than 30 days.
                </p>
                {cleanerResult && (
                  <p className="text-xs font-mono text-emerald-400 pt-1">
                    Last run {new Date(cleanerResult.cleanedAt).toLocaleTimeString()}: purged {cleanerResult.purgedErrorLogs} error logs,{' '}
                    {cleanerResult.purgedActivityLogs} old activity logs, {cleanerResult.purgedAbandonedCarts} abandoned carts,{' '}
                    {cleanerResult.purgedExpiredCookiesAndSessions} expired sessions, {cleanerResult.purgedTempFiles} temp files (
                    {Math.round(cleanerResult.reclaimedBytes / 1024)} KB reclaimed).
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={cleanerBusy}
                onClick={() => void handleRunCleaner()}
                className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition disabled:opacity-50"
              >
                {cleanerBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
                <span>Run System Cleaner / Purge Expired Logs</span>
              </button>
            </div>
          </section>
        </>
      ) : null}

      {/* Comprehensive Report Generator Modal */}
      {showReportModal && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => !isGeneratingReport && setShowReportModal(false)}
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-slate-900 border border-emerald-500/40 p-6 shadow-2xl space-y-5 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Generate Comprehensive Report</h3>
                  <p className="text-xs text-emerald-400">Export user activity, verification statuses, and financial summaries</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">Select Report Scope</label>
                <select
                  value={reportScope}
                  onChange={(e) => setReportScope(e.target.value as 'all' | 'activity' | 'verification' | 'financial')}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white font-medium focus:outline-none focus:border-emerald-500"
                >
                  <option value="all">Complete Overview (All Categories &amp; Logs)</option>
                  <option value="financial">Financial Summaries &amp; Revenue Only</option>
                  <option value="verification">User Verification &amp; KYC Statuses Only</option>
                  <option value="activity">Platform Activity &amp; Interactions Only</option>
                </select>
              </div>

              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                <div className="font-bold text-slate-200">Summary Preview:</div>
                <div className="grid grid-cols-2 gap-2 text-slate-400">
                  <div>Total Users: <strong className="text-white">{data?.analytics.totalUsersCount || 0}</strong></div>
                  <div>Pending KYC: <strong className="text-amber-400">{data?.analytics.pendingKycCount || 0}</strong></div>
                  <div>Total Earnings: <strong className="text-emerald-400">₱{(data?.analytics.totalEarningsPhp || 0).toLocaleString()}</strong></div>
                  <div>Activity Logs: <strong className="text-cyan-400">{data?.analytics.activityLogs.length || 0}</strong></div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
              <button
                type="button"
                disabled={isGeneratingReport}
                onClick={() => setShowReportModal(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-700 text-xs font-bold text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isGeneratingReport || !data}
                onClick={() => void handleCopyCsvReport()}
                className="px-4 py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-950/40 hover:bg-emerald-900/50 text-emerald-200 text-xs font-black inline-flex items-center gap-1.5 shadow disabled:opacity-50"
              >
                {copiedReportCsv ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copiedReportCsv ? 'Copied CSV' : 'Copy CSV'}</span>
              </button>
              <button
                type="button"
                disabled={isGeneratingReport || !data}
                onClick={() => void handleDownloadCsvReport()}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black inline-flex items-center gap-1.5 shadow disabled:opacity-50"
              >
                {isGeneratingReport ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSpreadsheet className="w-4 h-4" />}
                <span>Download CSV Report</span>
              </button>
              <button
                type="button"
                disabled={isGeneratingReport || !data}
                onClick={handleDownloadPdfReport}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black inline-flex items-center gap-1.5 shadow disabled:opacity-50"
              >
                {isGeneratingReport ? <Loader2 className="w-4 h-4 animate-spin" /> : <Printer className="w-4 h-4" />}
                <span>Download / Print PDF Report</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
