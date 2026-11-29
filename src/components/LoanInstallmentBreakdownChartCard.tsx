import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  Brush,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnimatePresence, motion } from 'motion/react';
import { BarChart3, Layers, TrendingUp } from 'lucide-react';
import type { LoanApplicationItem, LoanPaymentItem } from './LoanPanel';
import type { LoanProgressSnapshot } from './LoanAmortizationTableCard';

interface LoanInstallmentBreakdownChartCardProps {
  loans: LoanApplicationItem[];
  payments: LoanPaymentItem[];
  loanProgressMap: Map<string, LoanProgressSnapshot>;
  selectedLoanId: string;
  onSelectLoanId: (loanId: string) => void;
  includePending: boolean;
  onToggleIncludePending: () => void;
  isLoading?: boolean;
  theme: {
    cardBg: string;
    cardBorder: string;
    textMain: string;
    textMuted: string;
  };
}

type BreakdownChartMode = 'line' | 'stacked_bar' | 'grouped_bar';
type BreakdownDataSource = 'scheduled' | 'recorded';
type BreakdownPlotMetric = 'per_installment' | 'cumulative';
type ScheduleCadence = '5day' | 'weekly' | 'biweekly';

interface BreakdownPoint {
  key: string;
  label: string;
  axisDateLabel: string;
  fullTitle: string;
  dateLabel: string;
  timestampMs: number;
  principal: number;
  interest: number;
  total: number;
  cumulativePrincipal: number;
  cumulativeInterest: number;
  cumulativeTotal: number;
  plotPrincipal: number;
  plotInterest: number;
  plotTotal: number;
  principalPct: number;
  interestPct: number;
  statusLabel: string;
  statusTone: 'cobalt' | 'amber' | 'rose' | 'slate';
  metaLine?: string;
  endingBalance?: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const PRINCIPAL_COLOR = '#2563EB';
const INTEREST_COLOR = '#F59E0B';
const TOTAL_COLOR = '#0EA5E9';

function formatPhp(val: number): string {
  return `₱${Number(val || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatCompactPhp(val: number): string {
  const num = Number(val || 0);
  if (Math.abs(num) >= 1_000_000) return `₱${(num / 1_000_000).toFixed(1)}M`;
  if (Math.abs(num) >= 1_000) return `₱${(num / 1_000).toFixed(num % 1_000 === 0 ? 0 : 1)}k`;
  return `₱${Math.round(num)}`;
}

function formatShortDate(iso: string): string {
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return '—';
  return new Date(ts).toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatAxisDate(iso: string): string {
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return '—';
  return new Date(ts).toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
  });
}

export const LoanInstallmentBreakdownChartCard: React.FC<LoanInstallmentBreakdownChartCardProps> = ({
  loans,
  payments,
  loanProgressMap,
  selectedLoanId,
  onSelectLoanId,
  includePending,
  onToggleIncludePending,
  isLoading = false,
  theme,
}) => {
  const [chartMode, setChartMode] = useState<BreakdownChartMode>('line');
  const [plotMetric, setPlotMetric] = useState<BreakdownPlotMetric>('per_installment');
  const [userSelectedSource, setUserSelectedSource] = useState<BreakdownDataSource | null>(null);
  const [cadence, setCadence] = useState<ScheduleCadence>('5day');
  const [showPrincipal, setShowPrincipal] = useState(true);
  const [showInterest, setShowInterest] = useState(true);
  const [showTotalLine, setShowTotalLine] = useState(false);

  const loansById = useMemo(() => {
    const map = new Map<string, LoanApplicationItem>();
    for (const loan of loans) {
      map.set(loan.id, loan);
    }
    return map;
  }, [loans]);

  // Target loan for Scheduled Installments mode
  const targetScheduledLoan = useMemo<LoanApplicationItem | null>(() => {
    if (loans.length === 0) return null;
    if (selectedLoanId !== 'all') {
      const exact = loans.find((l) => l.id === selectedLoanId);
      if (exact) return exact;
    }
    const active = loans.find((l) => l.status === 'approved' || l.status === 'disbursed');
    if (active) return active;
    const nonRejected = loans.find((l) => l.status !== 'rejected');
    return nonRejected || loans[0];
  }, [loans, selectedLoanId]);

  // Pending count in scope for Recorded Payments mode
  const pendingRecordedCount = useMemo(() => {
    return payments.filter((p) => {
      if (p.status !== 'pending') return false;
      if (selectedLoanId !== 'all' && p.loanId !== selectedLoanId) return false;
      return true;
    }).length;
  }, [payments, selectedLoanId]);

  // Recorded Payments dataset (chronological)
  const recordedPoints = useMemo<BreakdownPoint[]>(() => {
    const scoped = payments
      .filter((p) => {
        if (selectedLoanId !== 'all' && p.loanId !== selectedLoanId) return false;
        if (p.status === 'rejected') return false;
        if (p.status === 'pending' && !includePending) return false;
        return true;
      })
      .sort((a, b) => {
        const ta = new Date(a.paidAt || a.createdAt).getTime() || 0;
        const tb = new Date(b.paidAt || b.createdAt).getTime() || 0;
        return ta - tb;
      });

    let runningPrincipal = 0;
    let runningInterest = 0;

    return scoped.map((p, idx) => {
      const principal = Math.max(0, Number(p.principalPaidPhp || 0));
      const interest = Math.max(0, Number(p.interestPaidPhp || 0));
      const computedTotal = Number((principal + interest).toFixed(2));
      const total = computedTotal > 0 ? computedTotal : Math.max(0, Number(p.amountPhp || 0));
      runningPrincipal = Number((runningPrincipal + principal).toFixed(2));
      runningInterest = Number((runningInterest + interest).toFixed(2));
      const cumulativeTotal = Number((runningPrincipal + runningInterest).toFixed(2));
      const principalPct = total > 0 ? Math.round((principal / total) * 100) : 0;
      const interestPct = total > 0 ? Math.max(0, 100 - principalPct) : 0;
      const loan = loansById.get(p.loanId);
      const loanTag = loan ? `Loan #${loan.id.slice(-6).toUpperCase()}` : `Loan #${p.loanId.slice(-6).toUpperCase()}`;
      const rawDateIso = p.paidAt || p.createdAt;
      const timestampMs = new Date(rawDateIso).getTime() || 0;

      return {
        key: p.id,
        label: `Pay #${idx + 1}`,
        axisDateLabel: `${formatAxisDate(rawDateIso)} (#${idx + 1})`,
        fullTitle: `Installment #${idx + 1} · ${loanTag}`,
        dateLabel: formatShortDate(rawDateIso),
        timestampMs,
        principal,
        interest,
        total,
        cumulativePrincipal: runningPrincipal,
        cumulativeInterest: runningInterest,
        cumulativeTotal,
        plotPrincipal: principal,
        plotInterest: interest,
        plotTotal: total,
        principalPct,
        interestPct,
        statusLabel: p.status === 'verified' ? 'Verified' : 'Pending Verification',
        statusTone: p.status === 'verified' ? 'cobalt' : 'amber',
        metaLine: [p.paymentMethod, p.referenceNumber ? `Ref: ${p.referenceNumber}` : '']
          .filter(Boolean)
          .join(' · '),
      };
    });
  }, [payments, selectedLoanId, includePending, loansById]);

  // Scheduled Installments dataset (chronological schedule over loan term)
  const scheduledPoints = useMemo<BreakdownPoint[]>(() => {
    if (!targetScheduledLoan) return [];

    const stats = loanProgressMap.get(targetScheduledLoan.id);
    const verifiedPaid = stats?.verifiedPaidTotal ?? 0;

    const nowMs = Date.now();
    const createdMs = new Date(targetScheduledLoan.createdAt).getTime();
    const startMs = Number.isFinite(createdMs) ? createdMs : nowMs;
    const termDays = Math.max(5, Number(targetScheduledLoan.termDays) || 30);
    const maturityMs = startMs + termDays * DAY_MS;

    const stepDays = cadence === '5day' ? 5 : cadence === 'weekly' ? 7 : 15;
    const principalPool = Math.max(0, Number(targetScheduledLoan.loanAmount || 0));
    const interestPool = Math.max(0, Number(targetScheduledLoan.totalInterestPhp || 0));
    const totalPool = Number((principalPool + interestPool).toFixed(2));
    if (totalPool <= 0) return [];

    const periods = Math.max(1, Math.ceil(termDays / stepDays));
    const basePrincipalPerPeriod = Number((principalPool / periods).toFixed(2));
    const baseRate = Number(targetScheduledLoan.interestRatePer5DaysPercent) || 2;
    const extendedRate = Number(targetScheduledLoan.extendedRatePer5DaysPercent) || 3;

    const periodWeights = Array.from({ length: periods }, (_, idx) => {
      const elapsedDays = (idx + 1) * stepDays;
      return elapsedDays > 30 ? extendedRate : baseRate;
    });
    const weightTotal = periodWeights.reduce((acc, w) => acc + w, 0) || periods;

    const shortPrefix = cadence === '5day' ? 'Inst ' : cadence === 'weekly' ? 'Wk ' : 'Inst ';
    const fullPrefix = cadence === '5day' ? 'Installment' : cadence === 'weekly' ? 'Week' : 'Installment';

    let runningBalance = totalPool;
    let allocatedPrincipal = 0;
    let allocatedInterest = 0;
    let cumulativeTarget = 0;
    let assignedNextDue = false;

    const points: BreakdownPoint[] = [];

    for (let i = 1; i <= periods; i += 1) {
      const isLast = i === periods;
      const principal = isLast
        ? Math.max(0, Number((principalPool - allocatedPrincipal).toFixed(2)))
        : basePrincipalPerPeriod;
      const weightedInterest = Number(((interestPool * periodWeights[i - 1]) / weightTotal).toFixed(2));
      const interest = isLast
        ? Math.max(0, Number((interestPool - allocatedInterest).toFixed(2)))
        : weightedInterest;

      allocatedPrincipal = Number((allocatedPrincipal + principal).toFixed(2));
      allocatedInterest = Number((allocatedInterest + interest).toFixed(2));

      const total = Number((principal + interest).toFixed(2));
      const endingBalance = isLast ? 0 : Math.max(0, Number((runningBalance - total).toFixed(2)));
      runningBalance = endingBalance;
      cumulativeTarget = Number((cumulativeTarget + total).toFixed(2));

      const dueMs = isLast ? maturityMs : Math.min(maturityMs, startMs + i * stepDays * DAY_MS);
      const dueIso = new Date(dueMs).toISOString();
      const elapsedDays = i * stepDays;

      let statusLabel = 'Projected';
      let statusTone: BreakdownPoint['statusTone'] = 'slate';
      if (targetScheduledLoan.status === 'paid') {
        statusLabel = 'Paid';
        statusTone = 'cobalt';
      } else {
        const prevTarget = Number((cumulativeTarget - total).toFixed(2));
        if (verifiedPaid >= cumulativeTarget - 0.01) {
          statusLabel = 'Paid';
          statusTone = 'cobalt';
        } else if (verifiedPaid > prevTarget + 0.01) {
          statusLabel = 'Partial';
          statusTone = 'amber';
          assignedNextDue = true;
        } else if (!assignedNextDue) {
          statusLabel = dueMs < nowMs ? 'Overdue' : 'Next Due';
          statusTone = dueMs < nowMs ? 'rose' : 'amber';
          assignedNextDue = true;
        } else if (dueMs < nowMs) {
          statusLabel = 'Overdue';
          statusTone = 'rose';
        }
      }

      const principalPct = total > 0 ? Math.round((principal / total) * 100) : 0;
      const interestPct = total > 0 ? Math.max(0, 100 - principalPct) : 0;

      points.push({
        key: `${targetScheduledLoan.id}-${cadence}-${i}`,
        label: `${shortPrefix}${i}`,
        axisDateLabel: formatAxisDate(dueIso),
        fullTitle: `${fullPrefix} ${i} of ${periods} · Loan #${targetScheduledLoan.id.slice(-6).toUpperCase()}`,
        dateLabel: `Due ${formatShortDate(dueIso)}`,
        timestampMs: dueMs,
        principal,
        interest,
        total,
        cumulativePrincipal: allocatedPrincipal,
        cumulativeInterest: allocatedInterest,
        cumulativeTotal: cumulativeTarget,
        plotPrincipal: principal,
        plotInterest: interest,
        plotTotal: total,
        principalPct,
        interestPct,
        statusLabel,
        statusTone,
        metaLine: `Day ${Math.min(termDays, elapsedDays)} of ${termDays}`,
        endingBalance,
      });
    }

    return points;
  }, [targetScheduledLoan, loanProgressMap, cadence]);

  // Auto-resolve initial source: prefer recorded payments if available, otherwise scheduled installments
  const activeSource: BreakdownDataSource =
    userSelectedSource ?? (recordedPoints.length > 0 ? 'recorded' : 'scheduled');

  const rawActivePoints = activeSource === 'recorded' ? recordedPoints : scheduledPoints;

  // Map plotted values according to Per-Installment vs Cumulative over time
  const activePoints = useMemo<BreakdownPoint[]>(() => {
    if (plotMetric === 'per_installment') return rawActivePoints;
    return rawActivePoints.map((pt) => {
      const cumTotal = pt.cumulativeTotal;
      const cumPrincipalPct = cumTotal > 0 ? Math.round((pt.cumulativePrincipal / cumTotal) * 100) : 0;
      return {
        ...pt,
        plotPrincipal: pt.cumulativePrincipal,
        plotInterest: pt.cumulativeInterest,
        plotTotal: pt.cumulativeTotal,
        principalPct: cumPrincipalPct,
        interestPct: cumTotal > 0 ? Math.max(0, 100 - cumPrincipalPct) : 0,
      };
    });
  }, [rawActivePoints, plotMetric]);

  // Unique transition key so Recharts & Framer Motion smoothly animate when data loads or filters change
  const chartTransitionKey = `${activeSource}-${chartMode}-${plotMetric}-${selectedLoanId}-${cadence}-${includePending ? 'p' : 'v'}-${activePoints.length}-${showPrincipal ? '1' : '0'}-${showInterest ? '1' : '0'}-${showTotalLine ? '1' : '0'}`;

  const summary = useMemo(() => {
    const totalPrincipal = rawActivePoints.reduce((acc, pt) => acc + pt.principal, 0);
    const totalInterest = rawActivePoints.reduce((acc, pt) => acc + pt.interest, 0);
    const grandTotal = totalPrincipal + totalInterest;
    const principalShare = grandTotal > 0 ? Math.round((totalPrincipal / grandTotal) * 100) : 0;
    const interestShare = grandTotal > 0 ? Math.max(0, 100 - principalShare) : 0;
    return {
      totalPrincipal: Number(totalPrincipal.toFixed(2)),
      totalInterest: Number(totalInterest.toFixed(2)),
      grandTotal: Number(grandTotal.toFixed(2)),
      principalShare,
      interestShare,
    };
  }, [rawActivePoints]);

  const toggleSeries = (series: 'principal' | 'interest' | 'total') => {
    if (series === 'total') {
      setShowTotalLine((v) => !v);
      return;
    }
    if (series === 'principal') {
      if (showPrincipal && !showInterest && !showTotalLine) return;
      setShowPrincipal((v) => !v);
    } else {
      if (showInterest && !showPrincipal && !showTotalLine) return;
      setShowInterest((v) => !v);
    }
  };

  const renderTooltipContent = ({
    active,
    payload,
  }: {
    active?: boolean;
    payload?: ReadonlyArray<{ payload?: BreakdownPoint }>;
  }) => {
    if (!active || !payload || payload.length === 0) return null;
    const pt = payload[0]?.payload;
    if (!pt) return null;

    const statusColorClass =
      pt.statusTone === 'cobalt'
        ? 'text-blue-600 dark:text-sky-400'
        : pt.statusTone === 'amber'
          ? 'text-amber-600 dark:text-amber-400'
          : pt.statusTone === 'rose'
            ? 'text-rose-600 dark:text-rose-400'
            : 'text-slate-500 dark:text-slate-400';

    return (
      <motion.div
        initial={{ opacity: 0, y: 4, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.16, ease: 'easeOut' }}
        className="rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md text-slate-900 dark:text-slate-100 p-3.5 shadow-2xl text-xs min-w-[260px] space-y-2.5"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-2.5">
          <div>
            <div className="font-black text-slate-900 dark:text-white leading-snug">{pt.fullTitle}</div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">{pt.dateLabel}</div>
          </div>
          <span className={`text-[10px] font-bold uppercase tracking-wide whitespace-nowrap ${statusColorClass}`}>
            {pt.statusLabel}
          </span>
        </div>

        {/* Animated Proportional Principal vs. Interest Split Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
            <span>Principal {pt.principalPct}%</span>
            <span>Interest {pt.interestPct}%</span>
          </div>
          <div className="w-full h-2 rounded-full overflow-hidden bg-slate-100 dark:bg-slate-800 flex">
            <motion.div
              className="h-full"
              initial={false}
              animate={{ width: `${pt.principalPct}%` }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              style={{ backgroundColor: PRINCIPAL_COLOR }}
            />
            <motion.div
              className="h-full"
              initial={false}
              animate={{ width: `${pt.interestPct}%` }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              style={{ backgroundColor: INTEREST_COLOR }}
            />
          </div>
        </div>

        {/* Exact Side-by-Side Principal vs. Interest Breakdown */}
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-blue-200/80 dark:border-blue-800/60 bg-blue-50/70 dark:bg-blue-950/40 px-2.5 py-2">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-blue-700 dark:text-sky-300">
              <span className="w-2 h-2 rounded-sm shrink-0" style={{ backgroundColor: PRINCIPAL_COLOR }} />
              {plotMetric === 'cumulative' ? 'Cumul. Principal' : 'Principal'}
            </div>
            <div className="text-sm font-black tabular-nums text-blue-700 dark:text-sky-300 mt-0.5">
              {formatPhp(pt.plotPrincipal)}
            </div>
            {plotMetric === 'cumulative' && (
              <div className="text-[10px] tabular-nums text-blue-700/75 dark:text-sky-300/75 mt-0.5">
                This inst: {formatPhp(pt.principal)}
              </div>
            )}
          </div>
          <div className="rounded-lg border border-amber-200/80 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/40 px-2.5 py-2">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-300">
              <span className="w-2 h-2 rounded-sm shrink-0" style={{ backgroundColor: INTEREST_COLOR }} />
              {plotMetric === 'cumulative' ? 'Cumul. Interest' : 'Interest'}
            </div>
            <div className="text-sm font-black tabular-nums text-amber-700 dark:text-amber-300 mt-0.5">
              {formatPhp(pt.plotInterest)}
            </div>
            {plotMetric === 'cumulative' && (
              <div className="text-[10px] tabular-nums text-amber-700/75 dark:text-amber-300/75 mt-0.5">
                This inst: {formatPhp(pt.interest)}
              </div>
            )}
          </div>
        </div>

        {/* Total Installment & Metadata */}
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1">
          <div className="flex items-center justify-between gap-4">
            <span className="font-bold text-slate-700 dark:text-slate-200">
              {plotMetric === 'cumulative' ? 'Cumulative Total Paid' : 'Total Installment'}
            </span>
            <span className="font-black tabular-nums text-slate-900 dark:text-white">
              {formatPhp(pt.plotTotal)}
            </span>
          </div>

          {typeof pt.endingBalance === 'number' && (
            <div className="flex items-center justify-between gap-4 text-[11px] text-slate-500 dark:text-slate-400">
              <span>Remaining Balance After</span>
              <span className="font-bold tabular-nums text-slate-700 dark:text-slate-300">
                {formatPhp(pt.endingBalance)}
              </span>
            </div>
          )}

          {pt.metaLine && (
            <div className="text-[10px] text-slate-500 dark:text-slate-400 pt-0.5 truncate max-w-[250px]">
              {pt.metaLine}
            </div>
          )}
        </div>
      </motion.div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className={`rounded-2xl border ${theme.cardBorder} ${theme.cardBg} p-5 shadow-lg space-y-4`}
    >
      {/* Header & Inline Metrics */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
        <div>
          <h2 className={`text-base sm:text-lg font-black ${theme.textMain} flex items-center gap-2`}>
            <TrendingUp className="w-5 h-5 text-blue-600 dark:text-sky-400 shrink-0" />
            Principal &amp; Interest Over Time per Installment
          </h2>
          <div className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs mt-1 ${theme.textMuted}`}>
            <span>
              Principal:{' '}
              <strong className="tabular-nums text-blue-600 dark:text-sky-400">
                {formatPhp(summary.totalPrincipal)} ({summary.principalShare}%)
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Interest:{' '}
              <strong className="tabular-nums text-amber-600 dark:text-amber-400">
                {formatPhp(summary.totalInterest)} ({summary.interestShare}%)
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Installments:{' '}
              <strong className={`tabular-nums ${theme.textMain}`}>{activePoints.length}</strong>
            </span>
          </div>
        </div>

        {/* Chart Mode Switcher: Line Chart (Default) | Stacked Bar | Grouped Bar */}
        <div
          role="group"
          aria-label="Chart visualization type"
          className={`inline-flex items-center p-1 rounded-xl border ${theme.cardBorder} bg-slate-100/80 dark:bg-slate-900/70 self-start`}
        >
          <button
            type="button"
            onClick={() => setChartMode('line')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
              chartMode === 'line'
                ? 'bg-blue-600 text-white shadow-sm'
                : `${theme.textMuted} hover:text-blue-600 dark:hover:text-sky-400`
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5 shrink-0" />
            Line Chart
          </button>
          <button
            type="button"
            onClick={() => setChartMode('stacked_bar')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
              chartMode === 'stacked_bar'
                ? 'bg-blue-600 text-white shadow-sm'
                : `${theme.textMuted} hover:text-blue-600 dark:hover:text-sky-400`
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            Stacked Bar
          </button>
          <button
            type="button"
            onClick={() => setChartMode('grouped_bar')}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 ${
              chartMode === 'grouped_bar'
                ? 'bg-blue-600 text-white shadow-sm'
                : `${theme.textMuted} hover:text-blue-600 dark:hover:text-sky-400`
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 shrink-0" />
            Grouped Bar
          </button>
        </div>
      </div>

      {/* Filter, Metric Mode & Data Source Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          {/* Data Source Toggle */}
          <div
            role="group"
            aria-label="Installment data source"
            className={`inline-flex items-center p-1 rounded-xl border ${theme.cardBorder} bg-slate-100/70 dark:bg-slate-900/60`}
          >
            <button
              type="button"
              onClick={() => setUserSelectedSource('scheduled')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap shrink-0 ${
                activeSource === 'scheduled'
                  ? 'bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950 shadow-sm'
                  : `${theme.textMuted} hover:text-slate-900 dark:hover:text-white`
              }`}
            >
              Scheduled ({scheduledPoints.length})
            </button>
            <button
              type="button"
              onClick={() => setUserSelectedSource('recorded')}
              className={`px-3 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap shrink-0 ${
                activeSource === 'recorded'
                  ? 'bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950 shadow-sm'
                  : `${theme.textMuted} hover:text-slate-900 dark:hover:text-white`
              }`}
            >
              Recorded ({recordedPoints.length})
            </button>
          </div>

          {/* Per-Installment vs Cumulative Toggle */}
          <div
            role="group"
            aria-label="Plot metric mode"
            className={`inline-flex items-center p-1 rounded-xl border ${theme.cardBorder} bg-slate-100/70 dark:bg-slate-900/60`}
          >
            <button
              type="button"
              onClick={() => setPlotMetric('per_installment')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap shrink-0 ${
                plotMetric === 'per_installment'
                  ? 'bg-blue-600/15 text-blue-700 dark:bg-sky-500/20 dark:text-sky-300'
                  : `${theme.textMuted} hover:text-blue-600 dark:hover:text-sky-300`
              }`}
            >
              Per Installment
            </button>
            <button
              type="button"
              onClick={() => setPlotMetric('cumulative')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition whitespace-nowrap shrink-0 ${
                plotMetric === 'cumulative'
                  ? 'bg-blue-600/15 text-blue-700 dark:bg-sky-500/20 dark:text-sky-300'
                  : `${theme.textMuted} hover:text-blue-600 dark:hover:text-sky-300`
              }`}
            >
              Cumulative
            </button>
          </div>
        </div>

        {/* Context Controls (Loan selector + Cadence or Pending toggle) */}
        <div className="flex flex-wrap items-center gap-2">
          {loans.length > 0 && (
            <select
              aria-label="Filter installment breakdown by loan"
              value={selectedLoanId}
              onChange={(e) => onSelectLoanId(e.target.value)}
              className={`px-3 py-1.5 rounded-xl border ${theme.cardBorder} bg-white/90 dark:bg-slate-900/90 ${theme.textMain} text-xs font-bold whitespace-nowrap`}
            >
              <option value="all">
                {activeSource === 'scheduled' && targetScheduledLoan
                  ? `Active Loan (#${targetScheduledLoan.id.slice(-6).toUpperCase()})`
                  : 'All Loans'}
              </option>
              {loans.map((a) => (
                <option key={a.id} value={a.id}>
                  Loan #{a.id.slice(-6).toUpperCase()} (₱{a.loanAmount.toLocaleString()})
                </option>
              ))}
            </select>
          )}

          {activeSource === 'scheduled' && (
            <div
              role="group"
              aria-label="Installment cadence"
              className={`inline-flex items-center p-0.5 rounded-xl border ${theme.cardBorder} bg-white/80 dark:bg-slate-900/80`}
            >
              {(
                [
                  { id: '5day', label: '5-Day' },
                  { id: 'weekly', label: 'Weekly' },
                  { id: 'biweekly', label: 'Bi-Weekly' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCadence(opt.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition whitespace-nowrap shrink-0 ${
                    cadence === opt.id
                      ? 'bg-blue-600/15 text-blue-700 dark:bg-sky-500/20 dark:text-sky-300'
                      : `${theme.textMuted} hover:text-blue-600 dark:hover:text-sky-300`
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {activeSource === 'recorded' && pendingRecordedCount > 0 && (
            <button
              type="button"
              onClick={onToggleIncludePending}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition whitespace-nowrap shrink-0 ${
                includePending
                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-700 dark:text-amber-300'
                  : `${theme.cardBorder} ${theme.textMuted} hover:text-amber-500`
              }`}
            >
              {includePending ? 'Showing Pending' : `Include Pending (${pendingRecordedCount})`}
            </button>
          )}
        </div>
      </div>

      {/* Animated Loading Skeleton, Empty State, or Interactive Chart */}
      <AnimatePresence mode="wait">
        {isLoading && activePoints.length === 0 ? (
          <motion.div
            key="breakdown-loading-skeleton"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className={`rounded-xl border ${theme.cardBorder} p-6 h-[300px] flex flex-col justify-end gap-4`}
          >
            <div className="flex items-end justify-around gap-3 h-[210px] px-2">
              {[58, 72, 66, 84, 76, 92].map((pct, idx) => (
                <motion.div
                  key={idx}
                  initial={{ scaleY: 0.15, opacity: 0.35 }}
                  animate={{ scaleY: [0.35, 1, 0.55], opacity: [0.4, 0.85, 0.4] }}
                  transition={{
                    duration: 1.25,
                    repeat: Infinity,
                    delay: idx * 0.1,
                    ease: 'easeInOut',
                  }}
                  style={{ height: `${pct}%`, transformOrigin: 'bottom' }}
                  className="flex-1 max-w-[40px] rounded-t-lg bg-gradient-to-t from-blue-500/30 via-blue-500/20 to-amber-500/35"
                />
              ))}
            </div>
            <div className={`text-center text-xs font-semibold ${theme.textMuted}`}>
              Loading installment principal &amp; interest data...
            </div>
          </motion.div>
        ) : activePoints.length === 0 ? (
          <motion.div
            key="breakdown-empty"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25 }}
            className={`rounded-xl border border-dashed ${theme.cardBorder} p-8 text-center space-y-2.5`}
          >
            <BarChart3 className="w-8 h-8 text-blue-500/50 mx-auto" />
            <div className={`text-sm font-black ${theme.textMain}`}>
              {activeSource === 'recorded'
                ? 'No Recorded Installment Payments Yet'
                : 'No Scheduled Installments Available'}
            </div>
            <p className={`text-xs max-w-md mx-auto ${theme.textMuted}`}>
              {activeSource === 'recorded'
                ? 'Once you record repayments on your loan, each payment will appear here split into exact Principal and Interest portions.'
                : 'Submit or activate a loan to inspect the per-installment Principal vs. Interest breakdown across your repayment term.'}
            </p>
            {activeSource === 'recorded' && scheduledPoints.length > 0 && (
              <button
                type="button"
                onClick={() => setUserSelectedSource('scheduled')}
                className="mt-1 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition whitespace-nowrap"
              >
                View Scheduled Installments ({scheduledPoints.length})
              </button>
            )}
          </motion.div>
        ) : (
          <motion.div
            key={chartTransitionKey}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-3"
          >
            {/* Interactive Legend (click to isolate/toggle series) */}
            <div className={`flex flex-wrap items-center justify-between gap-2 text-xs ${theme.textMuted}`}>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => toggleSeries('principal')}
                  className={`inline-flex items-center gap-2 font-bold transition whitespace-nowrap ${
                    showPrincipal ? theme.textMain : 'opacity-40 line-through'
                  }`}
                  title="Click to toggle Principal series"
                >
                  <span
                    className="inline-block w-3 h-3 rounded-sm shrink-0"
                    style={{ backgroundColor: PRINCIPAL_COLOR }}
                  />
                  {plotMetric === 'cumulative' ? 'Cumulative Principal' : 'Principal'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleSeries('interest')}
                  className={`inline-flex items-center gap-2 font-bold transition whitespace-nowrap ${
                    showInterest ? theme.textMain : 'opacity-40 line-through'
                  }`}
                  title="Click to toggle Interest series"
                >
                  <span
                    className="inline-block w-3 h-3 rounded-sm shrink-0"
                    style={{ backgroundColor: INTEREST_COLOR }}
                  />
                  {plotMetric === 'cumulative' ? 'Cumulative Interest' : 'Interest'}
                </button>
                {chartMode === 'line' && (
                  <button
                    type="button"
                    onClick={() => toggleSeries('total')}
                    className={`inline-flex items-center gap-2 font-bold transition whitespace-nowrap ${
                      showTotalLine ? theme.textMain : 'opacity-50 hover:opacity-80'
                    }`}
                    title="Click to overlay Total Installment trendline"
                  >
                    <span
                      className="inline-block w-3 h-0.5 rounded-full shrink-0"
                      style={{ backgroundColor: TOTAL_COLOR }}
                    />
                    {plotMetric === 'cumulative' ? 'Cumulative Total' : 'Total Payment'}
                  </button>
                )}
              </div>
              <span className="text-[11px]">
                Hover any date for exact Principal &amp; Interest · Click legend to toggle lines
              </span>
            </div>

            <div className={`w-full h-[285px] sm:h-[320px] ${theme.textMuted}`}>
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                {chartMode === 'line' ? (
                  <LineChart data={activePoints} margin={{ top: 10, right: 16, left: 4, bottom: 8 }}>
                    <CartesianGrid
                      stroke="currentColor"
                      strokeOpacity={0.14}
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="axisDateLabel"
                      stroke="currentColor"
                      strokeOpacity={0.35}
                      tick={{ fill: 'currentColor', fontSize: 11 }}
                      tickMargin={8}
                      minTickGap={18}
                    />
                    <YAxis
                      stroke="currentColor"
                      strokeOpacity={0.35}
                      tick={{ fill: 'currentColor', fontSize: 11 }}
                      tickFormatter={formatCompactPhp}
                      width={66}
                      domain={[0, 'auto']}
                    />
                    <Tooltip
                      animationDuration={160}
                      cursor={{ stroke: PRINCIPAL_COLOR, strokeWidth: 1.5, strokeDasharray: '4 4' }}
                      content={renderTooltipContent}
                    />
                    {showPrincipal && (
                      <Line
                        type="monotone"
                        dataKey="plotPrincipal"
                        name={plotMetric === 'cumulative' ? 'Cumulative Principal' : 'Principal'}
                        stroke={PRINCIPAL_COLOR}
                        strokeWidth={2.75}
                        dot={{ r: 4, fill: PRINCIPAL_COLOR, strokeWidth: 2, stroke: '#ffffff' }}
                        activeDot={{ r: 7, fill: PRINCIPAL_COLOR, strokeWidth: 2.5, stroke: '#ffffff' }}
                        isAnimationActive={true}
                        animationBegin={40}
                        animationDuration={680}
                        animationEasing="ease-out"
                      />
                    )}
                    {showInterest && (
                      <Line
                        type="monotone"
                        dataKey="plotInterest"
                        name={plotMetric === 'cumulative' ? 'Cumulative Interest' : 'Interest'}
                        stroke={INTEREST_COLOR}
                        strokeWidth={2.5}
                        strokeDasharray="5 3"
                        dot={{ r: 4, fill: INTEREST_COLOR, strokeWidth: 2, stroke: '#ffffff' }}
                        activeDot={{ r: 7, fill: INTEREST_COLOR, strokeWidth: 2.5, stroke: '#ffffff' }}
                        isAnimationActive={true}
                        animationBegin={140}
                        animationDuration={680}
                        animationEasing="ease-out"
                      />
                    )}
                    {showTotalLine && (
                      <Line
                        type="monotone"
                        dataKey="plotTotal"
                        name={plotMetric === 'cumulative' ? 'Cumulative Total' : 'Total Payment'}
                        stroke={TOTAL_COLOR}
                        strokeWidth={2}
                        strokeOpacity={0.85}
                        dot={{ r: 3, fill: TOTAL_COLOR, strokeWidth: 1.5, stroke: '#ffffff' }}
                        activeDot={{ r: 6, fill: TOTAL_COLOR, strokeWidth: 2, stroke: '#ffffff' }}
                        isAnimationActive={true}
                        animationBegin={200}
                        animationDuration={680}
                        animationEasing="ease-out"
                      />
                    )}
                    {activePoints.length > 6 && (
                      <Brush
                        dataKey="axisDateLabel"
                        height={22}
                        stroke={PRINCIPAL_COLOR}
                        travellerWidth={8}
                      />
                    )}
                  </LineChart>
                ) : (
                  <BarChart
                    data={activePoints}
                    margin={{ top: 10, right: 16, left: 4, bottom: 8 }}
                    barCategoryGap={activePoints.length > 10 ? '18%' : '26%'}
                  >
                    <CartesianGrid
                      stroke="currentColor"
                      strokeOpacity={0.14}
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="axisDateLabel"
                      stroke="currentColor"
                      strokeOpacity={0.35}
                      tick={{ fill: 'currentColor', fontSize: 11 }}
                      tickMargin={8}
                      minTickGap={14}
                    />
                    <YAxis
                      stroke="currentColor"
                      strokeOpacity={0.35}
                      tick={{ fill: 'currentColor', fontSize: 11 }}
                      tickFormatter={formatCompactPhp}
                      width={66}
                      domain={[0, 'auto']}
                    />
                    <Tooltip
                      animationDuration={160}
                      cursor={{ fill: 'currentColor', fillOpacity: 0.08 }}
                      content={renderTooltipContent}
                    />
                    {showPrincipal && (
                      <Bar
                        dataKey="plotPrincipal"
                        name={plotMetric === 'cumulative' ? 'Cumulative Principal' : 'Principal'}
                        stackId={chartMode === 'stacked_bar' ? 'installment' : undefined}
                        fill={PRINCIPAL_COLOR}
                        activeBar={{ fill: '#1D4ED8', stroke: '#93C5FD', strokeWidth: 1.5 }}
                        radius={
                          chartMode === 'stacked_bar' && showInterest
                            ? [0, 0, 4, 4]
                            : [5, 5, 0, 0]
                        }
                        maxBarSize={44}
                        isAnimationActive={true}
                        animationBegin={40}
                        animationDuration={650}
                        animationEasing="ease-out"
                      />
                    )}
                    {showInterest && (
                      <Bar
                        dataKey="plotInterest"
                        name={plotMetric === 'cumulative' ? 'Cumulative Interest' : 'Interest'}
                        stackId={chartMode === 'stacked_bar' ? 'installment' : undefined}
                        fill={INTEREST_COLOR}
                        activeBar={{ fill: '#D97706', stroke: '#FDE68A', strokeWidth: 1.5 }}
                        radius={[5, 5, 0, 0]}
                        maxBarSize={44}
                        isAnimationActive={true}
                        animationBegin={140}
                        animationDuration={650}
                        animationEasing="ease-out"
                      />
                    )}
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
