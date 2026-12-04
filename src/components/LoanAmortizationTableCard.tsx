import React, { useMemo, useState } from 'react';
import { CalendarDays, CreditCard, Table2 } from 'lucide-react';
import type { LoanApplicationItem } from './LoanPanel';

export interface LoanProgressSnapshot {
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

interface LoanAmortizationTableCardProps {
  loans: LoanApplicationItem[];
  loanProgressMap: Map<string, LoanProgressSnapshot>;
  selectedLoanId: string;
  onSelectLoanId: (loanId: string) => void;
  onOpenRecordPayment: (loan: LoanApplicationItem) => void;
  onGoToLoanForm: () => void;
  theme: {
    cardBg: string;
    cardBorder: string;
    textMain: string;
    textMuted: string;
  };
}

type ScheduleCadence = '5day' | 'weekly' | 'biweekly';
type ScheduleBasis = 'original' | 'remaining';

interface AmortizationRow {
  period: number;
  label: string;
  dueDateIso: string;
  startingBalance: number;
  scheduledPayment: number;
  principalPortion: number;
  interestPortion: number;
  endingBalance: number;
  cumulativePaidTarget: number;
  status: 'paid' | 'partial' | 'next_due' | 'overdue' | 'projected';
}

const DAY_MS = 24 * 60 * 60 * 1000;

function formatPhp(val: number): string {
  return `₱${Number(val || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const LoanAmortizationTableCard: React.FC<LoanAmortizationTableCardProps> = ({
  loans,
  loanProgressMap,
  selectedLoanId,
  onSelectLoanId,
  onOpenRecordPayment,
  onGoToLoanForm,
  theme,
}) => {
  const [cadence, setCadence] = useState<ScheduleCadence>('5day');
  const [basis, setBasis] = useState<ScheduleBasis>('original');

  // Choose the target loan: explicit filter match -> first active loan -> first non-rejected loan
  const targetLoan = useMemo<LoanApplicationItem | null>(() => {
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

  const targetStats = useMemo<LoanProgressSnapshot | null>(() => {
    if (!targetLoan) return null;
    return (
      loanProgressMap.get(targetLoan.id) || {
        verifiedPaidTotal: 0,
        pendingPaidTotal: 0,
        verifiedInterestPaid: 0,
        verifiedPrincipalPaid: 0,
        remainingBalance: targetLoan.status === 'paid' ? 0 : targetLoan.totalPayablePhp,
        remainingInterest: targetLoan.status === 'paid' ? 0 : targetLoan.totalInterestPhp,
        remainingPrincipal: targetLoan.status === 'paid' ? 0 : targetLoan.loanAmount,
        progressPercent: targetLoan.status === 'paid' ? 100 : 0,
        paymentCount: 0,
      }
    );
  }, [targetLoan, loanProgressMap]);

  const scheduleData = useMemo(() => {
    if (!targetLoan || !targetStats) {
      return {
        rows: [] as AmortizationRow[],
        totalScheduled: 0,
        totalPrincipal: 0,
        totalInterest: 0,
        nextInstallmentRow: null as AmortizationRow | null,
      };
    }

    const nowMs = Date.now();
    const createdMs = new Date(targetLoan.createdAt).getTime();
    const startMs = Number.isFinite(createdMs) ? createdMs : nowMs;
    const termDays = Math.max(5, Number(targetLoan.termDays) || 30);
    const maturityMs = startMs + termDays * DAY_MS;

    const stepDays = cadence === '5day' ? 5 : cadence === 'weekly' ? 7 : 15;
    const isRemainingMode = basis === 'remaining' && targetLoan.status !== 'paid';

    const principalPool = isRemainingMode
      ? Math.max(0, targetStats.remainingPrincipal)
      : Math.max(0, Number(targetLoan.loanAmount || 0));
    const interestPool = isRemainingMode
      ? Math.max(0, targetStats.remainingInterest)
      : Math.max(0, Number(targetLoan.totalInterestPhp || 0));
    const totalPool = Number((principalPool + interestPool).toFixed(2));

    if (totalPool <= 0) {
      return {
        rows: [] as AmortizationRow[],
        totalScheduled: 0,
        totalPrincipal: 0,
        totalInterest: 0,
        nextInstallmentRow: null as AmortizationRow | null,
      };
    }

    const remainingDaysFromNow = Math.max(1, Math.ceil((maturityMs - nowMs) / DAY_MS));
    const spanDays = isRemainingMode ? Math.min(termDays, remainingDaysFromNow) : termDays;
    const periods = Math.max(1, Math.ceil(spanDays / stepDays));
    const anchorMs = isRemainingMode ? nowMs : startMs;

    const basePrincipalPerPeriod = Number((principalPool / periods).toFixed(2));
    const baseRate = Number(targetLoan.interestRatePer5DaysPercent) || 2;
    const extendedRate = Number(targetLoan.extendedRatePer5DaysPercent) || 3;
    const periodWeights = Array.from({ length: periods }, (_, idx) => {
      const elapsedDays = (idx + 1) * stepDays;
      return elapsedDays > 30 ? extendedRate : baseRate;
    });
    const weightTotal = periodWeights.reduce((acc, w) => acc + w, 0) || periods;

    const rows: AmortizationRow[] = [];
    let runningBalance = totalPool;
    let allocatedPrincipal = 0;
    let allocatedInterest = 0;
    let cumulativeTarget = 0;
    let assignedNextDue = false;

    const verifiedPaid = targetStats.verifiedPaidTotal;

    for (let i = 1; i <= periods; i += 1) {
      const isLast = i === periods;
      const principalPortion = isLast
        ? Math.max(0, Number((principalPool - allocatedPrincipal).toFixed(2)))
        : basePrincipalPerPeriod;
      const weightedInterest = Number(((interestPool * periodWeights[i - 1]) / weightTotal).toFixed(2));
      const interestPortion = isLast
        ? Math.max(0, Number((interestPool - allocatedInterest).toFixed(2)))
        : weightedInterest;

      allocatedPrincipal = Number((allocatedPrincipal + principalPortion).toFixed(2));
      allocatedInterest = Number((allocatedInterest + interestPortion).toFixed(2));

      const scheduledPayment = Number((principalPortion + interestPortion).toFixed(2));
      const startingBalance = Number(runningBalance.toFixed(2));
      const endingBalance = isLast ? 0 : Math.max(0, Number((startingBalance - scheduledPayment).toFixed(2)));
      cumulativeTarget = Number((cumulativeTarget + scheduledPayment).toFixed(2));

      const dueMs = isLast
        ? isRemainingMode && nowMs > maturityMs
          ? nowMs + stepDays * DAY_MS
          : maturityMs
        : Math.min(maturityMs, anchorMs + i * stepDays * DAY_MS);

      let status: AmortizationRow['status'] = 'projected';
      if (targetLoan.status === 'paid') {
        status = 'paid';
      } else if (!isRemainingMode) {
        const prevTarget = Number((cumulativeTarget - scheduledPayment).toFixed(2));
        if (verifiedPaid >= cumulativeTarget - 0.01) {
          status = 'paid';
        } else if (verifiedPaid > prevTarget + 0.01) {
          status = 'partial';
          assignedNextDue = true;
        } else if (!assignedNextDue) {
          status = dueMs < nowMs ? 'overdue' : 'next_due';
          assignedNextDue = true;
        } else {
          status = dueMs < nowMs ? 'overdue' : 'projected';
        }
      } else {
        if (!assignedNextDue) {
          status = dueMs < nowMs ? 'overdue' : 'next_due';
          assignedNextDue = true;
        } else {
          status = 'projected';
        }
      }

      const periodPrefix =
        cadence === '5day' ? 'Cycle' : cadence === 'weekly' ? 'Week' : 'Installment';

      rows.push({
        period: i,
        label: `${periodPrefix} ${i}`,
        dueDateIso: new Date(dueMs).toISOString(),
        startingBalance,
        scheduledPayment,
        principalPortion,
        interestPortion,
        endingBalance,
        cumulativePaidTarget: cumulativeTarget,
        status,
      });

      runningBalance = endingBalance;
    }

    const nextInstallmentRow =
      rows.find((r) => r.status === 'partial' || r.status === 'next_due' || r.status === 'overdue') || null;

    return {
      rows,
      totalScheduled: Number(rows.reduce((s, r) => s + r.scheduledPayment, 0).toFixed(2)),
      totalPrincipal: Number(rows.reduce((s, r) => s + r.principalPortion, 0).toFixed(2)),
      totalInterest: Number(rows.reduce((s, r) => s + r.interestPortion, 0).toFixed(2)),
      nextInstallmentRow,
    };
  }, [targetLoan, targetStats, cadence, basis]);

  const canRecordPayment =
    targetLoan &&
    targetStats &&
    (targetLoan.status === 'approved' || targetLoan.status === 'disbursed') &&
    targetStats.remainingBalance > 0;

  return (
    <div className={`rounded-2xl border ${theme.cardBorder} ${theme.cardBg} p-5 shadow-lg space-y-4`}>
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
        <div>
          <h2 className={`text-base sm:text-lg font-black ${theme.textMain} flex items-center gap-2`}>
            <Table2 className="w-5 h-5 text-indigo-500 shrink-0" />
            Projected Amortization Schedule
          </h2>
          {targetLoan && targetStats ? (
            <div className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs mt-1 ${theme.textMuted}`}>
              <span>
                Loan <strong className={`font-mono ${theme.textMain}`}>#{targetLoan.id.slice(-6).toUpperCase()}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {targetLoan.interestRatePer5DaysPercent}% / 5 days
                {targetLoan.termDays > 30
                  ? ` (${targetLoan.extendedRatePer5DaysPercent || 3}% / 5d past 30d)`
                  : ''}{' '}
                · {targetLoan.termDays} days
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                Remaining:{' '}
                <strong className="text-rose-600 dark:text-rose-400">
                  {formatPhp(targetStats.remainingBalance)}
                </strong>
              </span>
            </div>
          ) : (
            <p className={`text-xs mt-1 ${theme.textMuted}`}>
              View projected future installments, principal and interest allocations, and declining balances for your active loan.
            </p>
          )}
        </div>

        {loans.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Select loan for amortization schedule"
              value={targetLoan?.id || ''}
              onChange={(e) => onSelectLoanId(e.target.value)}
              className={`px-3 py-1.5 rounded-xl border ${theme.cardBorder} bg-white/80 dark:bg-emerald-950/80 ${theme.textMain} text-xs font-bold whitespace-nowrap`}
            >
              {loans.map((l) => (
                <option key={l.id} value={l.id}>
                  Loan #{l.id.slice(-6).toUpperCase()} · ₱{l.loanAmount.toLocaleString()} ({l.status})
                </option>
              ))}
            </select>

            <div className="inline-flex rounded-xl border border-emerald-500/25 p-0.5 bg-black/5 dark:bg-black/30">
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
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition whitespace-nowrap ${
                    cadence === opt.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : `${theme.textMuted} hover:text-indigo-500`
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-xl border border-emerald-500/25 p-0.5 bg-black/5 dark:bg-black/30">
              <button
                type="button"
                onClick={() => setBasis('original')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition whitespace-nowrap ${
                  basis === 'original'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : `${theme.textMuted} hover:text-emerald-500`
                }`}
              >
                Full Term
              </button>
              <button
                type="button"
                onClick={() => setBasis('remaining')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition whitespace-nowrap ${
                  basis === 'remaining'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : `${theme.textMuted} hover:text-emerald-500`
                }`}
              >
                Remaining Only
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Empty State */}
      {!targetLoan || !targetStats ? (
        <div className={`rounded-xl border border-dashed ${theme.cardBorder} p-8 text-center space-y-2.5`}>
          <CalendarDays className="w-8 h-8 text-indigo-500/60 mx-auto" />
          <div className={`text-sm font-black ${theme.textMain}`}>No Loan Schedule Available Yet</div>
          <p className={`text-xs max-w-md mx-auto ${theme.textMuted}`}>
            Submit and activate a loan to automatically generate your projected amortization table with future payment dates, principal/interest splits, and ending balances.
          </p>
          <button
            type="button"
            onClick={onGoToLoanForm}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold shadow-sm"
          >
            Go to Loan Form
          </button>
        </div>
      ) : scheduleData.rows.length === 0 ? (
        <div className={`rounded-xl border border-dashed ${theme.cardBorder} p-6 text-center space-y-1.5`}>
          <div className="text-sm font-black text-emerald-600 dark:text-emerald-400">
            Loan #{targetLoan.id.slice(-6).toUpperCase()} Fully Paid
          </div>
          <p className={`text-xs ${theme.textMuted}`}>
            There is no remaining balance left to amortize on this loan. Switch to Full Term to review the completed payment schedule.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Next Projected Payment Callout Bar */}
          {scheduleData.nextInstallmentRow && canRecordPayment && (
            <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/5 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="text-xs">
                <span className={`font-black ${theme.textMain}`}>
                  Next Scheduled: {scheduleData.nextInstallmentRow.label}
                </span>
                <span className={`mx-1.5 ${theme.textMuted}`} aria-hidden="true">·</span>
                <span className="font-mono font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {formatPhp(scheduleData.nextInstallmentRow.scheduledPayment)}
                </span>
                <span className={`mx-1.5 ${theme.textMuted}`} aria-hidden="true">·</span>
                <span className={theme.textMuted}>
                  Due{' '}
                  {new Date(scheduleData.nextInstallmentRow.dueDateIso).toLocaleDateString('en-PH', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenRecordPayment(targetLoan)}
                className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-center shadow-sm"
              >
                <CreditCard className="w-3.5 h-3.5" />
                Record Payment
              </button>
            </div>
          )}

          {/* Amortization Schedule Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse tabular-nums">
              <thead>
                <tr className={`border-b ${theme.cardBorder} ${theme.textMuted} uppercase text-[10px] tracking-wider`}>
                  <th className="py-2.5 px-3">Period</th>
                  <th className="py-2.5 px-3">Projected Date</th>
                  <th className="py-2.5 px-3 text-right">Start Balance</th>
                  <th className="py-2.5 px-3 text-right">Scheduled Pay</th>
                  <th className="py-2.5 px-3 text-right">Principal</th>
                  <th className="py-2.5 px-3 text-right">Interest</th>
                  <th className="py-2.5 px-3 text-right">Ending Balance</th>
                  <th className="py-2.5 px-3 text-right">Projection</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-500/15">
                {scheduleData.rows.map((row) => {
                  const statusLabel =
                    row.status === 'paid'
                      ? 'Paid'
                      : row.status === 'partial'
                      ? 'Partial'
                      : row.status === 'next_due'
                      ? 'Next Due'
                      : row.status === 'overdue'
                      ? 'Overdue'
                      : 'Projected';
                  const statusClass =
                    row.status === 'paid'
                      ? 'text-emerald-600 dark:text-emerald-400 font-extrabold'
                      : row.status === 'partial'
                      ? 'text-sky-600 dark:text-sky-400 font-extrabold'
                      : row.status === 'next_due'
                      ? 'text-amber-600 dark:text-amber-400 font-extrabold'
                      : row.status === 'overdue'
                      ? 'text-rose-600 dark:text-rose-400 font-extrabold'
                      : `${theme.textMuted} font-semibold`;

                  return (
                    <tr
                      key={`${targetLoan.id}-${cadence}-${basis}-${row.period}`}
                      className={`transition ${
                        row.status === 'next_due' || row.status === 'partial'
                          ? 'bg-amber-500/5 hover:bg-amber-500/10'
                          : row.status === 'overdue'
                          ? 'bg-rose-500/5 hover:bg-rose-500/10'
                          : 'hover:bg-emerald-500/5'
                      }`}
                    >
                      <td className={`py-2.5 px-3 font-bold whitespace-nowrap ${theme.textMain}`}>
                        {row.label}
                      </td>
                      <td className={`py-2.5 px-3 whitespace-nowrap ${theme.textMuted}`}>
                        {new Date(row.dueDateIso).toLocaleDateString('en-PH', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>
                      <td className={`py-2.5 px-3 text-right font-mono whitespace-nowrap ${theme.textMuted}`}>
                        {formatPhp(row.startingBalance)}
                      </td>
                      <td className={`py-2.5 px-3 text-right font-mono font-black whitespace-nowrap ${theme.textMain}`}>
                        {formatPhp(row.scheduledPayment)}
                      </td>
                      <td className={`py-2.5 px-3 text-right font-mono whitespace-nowrap ${theme.textMain}`}>
                        {formatPhp(row.principalPortion)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-amber-600 dark:text-amber-400 whitespace-nowrap">
                        {formatPhp(row.interestPortion)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-black text-rose-600 dark:text-rose-400 whitespace-nowrap">
                        {formatPhp(row.endingBalance)}
                      </td>
                      <td className={`py-2.5 px-3 text-right whitespace-nowrap ${statusClass}`}>
                        {statusLabel}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className={`border-t-2 ${theme.cardBorder} bg-emerald-500/5 font-black`}>
                  <td colSpan={3} className={`py-3 px-3 text-xs uppercase tracking-wide ${theme.textMain}`}>
                    Schedule Totals ({scheduleData.rows.length} periods)
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                    {formatPhp(scheduleData.totalScheduled)}
                  </td>
                  <td className={`py-3 px-3 text-right font-mono whitespace-nowrap ${theme.textMain}`}>
                    {formatPhp(scheduleData.totalPrincipal)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-amber-600 dark:text-amber-400 whitespace-nowrap">
                    {formatPhp(scheduleData.totalInterest)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-emerald-600 dark:text-emerald-400 whitespace-nowrap">
                    {formatPhp(0)}
                  </td>
                  <td className={`py-3 px-3 text-right text-[11px] ${theme.textMuted}`}>
                    Settled
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
