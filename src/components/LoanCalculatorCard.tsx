import React, { useMemo, useState } from 'react';
import { ArrowDownRight, Calculator, RotateCcw } from 'lucide-react';

interface LoanCalculatorCardProps {
  defaultAmount: number;
  minAllowedAmount: number;
  maxAllowedAmount: number;
  choyRatePer5DaysPercent: number;
  onApplyAmountToForm: (amountPhp: number) => void;
  theme: {
    cardBg: string;
    cardBorder: string;
    textMain: string;
    textMuted: string;
  };
}

type RateBasis = 'monthly' | 'annual';
type CalcMethod = 'amortized' | 'flat';

function formatPhp(val: number): string {
  return `₱${Number(val || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function computeLoanEstimate(
  principal: number,
  ratePercent: number,
  rateBasis: RateBasis,
  termMonths: number,
  method: CalcMethod
) {
  const p = Math.max(0, Number(principal) || 0);
  const n = Math.max(1, Math.min(120, Math.round(Number(termMonths) || 1)));
  const rPct = Math.max(0, Number(ratePercent) || 0);
  const monthlyRate = rateBasis === 'annual' ? rPct / 100 / 12 : rPct / 100;
  const effectiveAnnualPercent = rateBasis === 'annual' ? rPct : rPct * 12;

  if (p <= 0) {
    return {
      monthlyPayment: 0,
      totalInterest: 0,
      totalRepayment: 0,
      principalSharePercent: 100,
      interestSharePercent: 0,
      effectiveAnnualPercent,
      termMonths: n,
    };
  }

  let monthlyPayment = 0;
  let totalRepayment = 0;
  let totalInterest = 0;

  if (monthlyRate === 0) {
    monthlyPayment = p / n;
    totalRepayment = p;
    totalInterest = 0;
  } else if (method === 'flat') {
    totalInterest = p * monthlyRate * n;
    totalRepayment = p + totalInterest;
    monthlyPayment = totalRepayment / n;
  } else {
    const factor = Math.pow(1 + monthlyRate, n);
    monthlyPayment = (p * (monthlyRate * factor)) / (factor - 1);
    totalRepayment = monthlyPayment * n;
    totalInterest = Math.max(0, totalRepayment - p);
  }

  const principalSharePercent = totalRepayment > 0 ? Math.min(100, (p / totalRepayment) * 100) : 100;
  const interestSharePercent = Math.max(0, 100 - principalSharePercent);

  return {
    monthlyPayment: Number(monthlyPayment.toFixed(2)),
    totalInterest: Number(totalInterest.toFixed(2)),
    totalRepayment: Number(totalRepayment.toFixed(2)),
    principalSharePercent: Number(principalSharePercent.toFixed(1)),
    interestSharePercent: Number(interestSharePercent.toFixed(1)),
    effectiveAnnualPercent: Number(effectiveAnnualPercent.toFixed(2)),
    termMonths: n,
  };
}

export const LoanCalculatorCard: React.FC<LoanCalculatorCardProps> = ({
  defaultAmount,
  minAllowedAmount,
  maxAllowedAmount,
  choyRatePer5DaysPercent,
  onApplyAmountToForm,
  theme,
}) => {
  // Active Choy rate per 5 days × 6 periods ≈ 30-day monthly equivalent
  const choyMonthlyEquivalent = useMemo(
    () => Number(((Number(choyRatePer5DaysPercent) || 2) * 6).toFixed(2)),
    [choyRatePer5DaysPercent]
  );

  const [amount, setAmount] = useState<number>(() => Math.max(500, defaultAmount || 5000));
  const [rateBasis, setRateBasis] = useState<RateBasis>('monthly');
  const [interestRate, setInterestRate] = useState<number>(2);
  const [termMonths, setTermMonths] = useState<number>(6);
  const [calcMethod, setCalcMethod] = useState<CalcMethod>('amortized');

  const sliderMaxAmount = Math.max(100000, maxAllowedAmount || 50000);
  const sliderMaxRate = rateBasis === 'monthly' ? Math.max(15, Math.ceil(choyMonthlyEquivalent)) : Math.max(60, Math.ceil(choyMonthlyEquivalent * 12));

  const estimate = useMemo(
    () => computeLoanEstimate(amount, interestRate, rateBasis, termMonths, calcMethod),
    [amount, interestRate, rateBasis, termMonths, calcMethod]
  );

  const termComparisons = useMemo(
    () =>
      [1, 3, 6, 12].map((months) => ({
        months,
        ...computeLoanEstimate(amount, interestRate, rateBasis, months, calcMethod),
      })),
    [amount, interestRate, rateBasis, calcMethod]
  );

  const handleSwitchBasis = (nextBasis: RateBasis) => {
    if (nextBasis === rateBasis) return;
    if (nextBasis === 'annual') {
      setInterestRate((prev) => Number((prev * 12).toFixed(2)));
    } else {
      setInterestRate((prev) => Number((prev / 12).toFixed(2)));
    }
    setRateBasis(nextBasis);
  };

  const handleResetDefaults = () => {
    setAmount(Math.max(500, defaultAmount || 5000));
    setRateBasis('monthly');
    setInterestRate(2);
    setTermMonths(6);
    setCalcMethod('amortized');
  };

  const clampedApplyAmount = Math.min(
    Math.max(minAllowedAmount || 1000, Math.round(amount)),
    maxAllowedAmount || 50000
  );

  const ratePresets =
    rateBasis === 'monthly'
      ? [
          { label: '1.5%', value: 1.5 },
          { label: '2%', value: 2 },
          { label: '3.5%', value: 3.5 },
          { label: `${choyMonthlyEquivalent}% (30d Choy)`, value: choyMonthlyEquivalent },
        ]
      : [
          { label: '12%', value: 12 },
          { label: '18%', value: 18 },
          { label: '24%', value: 24 },
          { label: '36%', value: 36 },
        ];

  return (
    <div className={`rounded-2xl border ${theme.cardBorder} ${theme.cardBg} p-5 shadow-lg space-y-5`}>
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-blue-500/15 pb-3.5">
        <div>
          <h2 className={`text-base sm:text-lg font-black ${theme.textMain} flex items-center gap-2`}>
            <Calculator className="w-5 h-5 text-[#2563EB] dark:text-sky-400 shrink-0" />
            Loan Payment Calculator
          </h2>
          <p className={`text-xs mt-0.5 ${theme.textMuted}`}>
            Estimate your monthly payment, total interest, and total repayment across different interest rates and terms before you apply.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-blue-500/25 p-0.5 bg-slate-100 dark:bg-[#081024]">
            <button
              type="button"
              onClick={() => setCalcMethod('amortized')}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition whitespace-nowrap ${
                calcMethod === 'amortized'
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : `${theme.textMuted} hover:text-[#2563EB] dark:hover:text-sky-300`
              }`}
            >
              Amortized
            </button>
            <button
              type="button"
              onClick={() => setCalcMethod('flat')}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition whitespace-nowrap ${
                calcMethod === 'flat'
                  ? 'bg-[#2563EB] text-white shadow-xs'
                  : `${theme.textMuted} hover:text-[#2563EB] dark:hover:text-sky-300`
              }`}
            >
              Flat Add-On
            </button>
          </div>

          <button
            type="button"
            onClick={handleResetDefaults}
            className={`px-2.5 py-1.5 rounded-xl border ${theme.cardBorder} ${theme.textMuted} hover:text-[#2563EB] dark:hover:text-sky-300 text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition`}
            title="Reset calculator to defaults"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Main 2-Column Split: Controls (Left) + Live Estimate Output (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Interactive Sliders & Inputs */}
        <div className="lg:col-span-7 space-y-4">
          {/* Loan Amount */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="loan-calc-amount" className={`text-xs font-bold ${theme.textMain}`}>
                Loan Amount (₱)
              </label>
              <div className="flex items-center gap-1.5">
                <span className={`text-xs font-bold ${theme.textMuted}`}>₱</span>
                <input
                  id="loan-calc-amount"
                  type="number"
                  min={100}
                  max={1000000}
                  step={500}
                  value={amount}
                  onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
                  className={`w-28 px-2.5 py-1 rounded-lg border ${theme.cardBorder} bg-white dark:bg-[#0A132B] ${theme.textMain} text-right text-sm font-mono font-black tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500`}
                />
              </div>
            </div>
            <input
              type="range"
              aria-label="Loan amount slider"
              min={500}
              max={sliderMaxAmount}
              step={500}
              value={Math.min(sliderMaxAmount, Math.max(500, amount))}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full accent-[#2563EB] cursor-pointer"
            />
            <div className={`flex justify-between text-[11px] font-mono tabular-nums ${theme.textMuted}`}>
              <span>₱500</span>
              <span>₱{Math.round(sliderMaxAmount / 2).toLocaleString()}</span>
              <span>₱{sliderMaxAmount.toLocaleString()}</span>
            </div>
          </div>

          {/* Interest Rate */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label htmlFor="loan-calc-rate" className={`text-xs font-bold ${theme.textMain}`}>
                  Interest Rate
                </label>
                <div className="inline-flex rounded-lg border border-blue-500/25 p-0.5 bg-slate-100 dark:bg-[#081024]">
                  <button
                    type="button"
                    onClick={() => handleSwitchBasis('monthly')}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold transition ${
                      rateBasis === 'monthly'
                        ? 'bg-[#2563EB] text-white'
                        : `${theme.textMuted} hover:text-[#2563EB] dark:hover:text-sky-300`
                    }`}
                  >
                    Monthly %
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchBasis('annual')}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold transition ${
                      rateBasis === 'annual'
                        ? 'bg-[#2563EB] text-white'
                        : `${theme.textMuted} hover:text-[#2563EB] dark:hover:text-sky-300`
                    }`}
                  >
                    Annual APR %
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <input
                  id="loan-calc-rate"
                  type="number"
                  min={0}
                  max={rateBasis === 'monthly' ? 30 : 250}
                  step={0.1}
                  value={interestRate}
                  onChange={(e) => setInterestRate(Math.max(0, Number(e.target.value) || 0))}
                  className={`w-20 px-2.5 py-1 rounded-lg border ${theme.cardBorder} bg-white dark:bg-[#0A132B] ${theme.textMain} text-right text-sm font-mono font-black tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500`}
                />
                <span className={`text-xs font-bold ${theme.textMuted}`}>
                  % / {rateBasis === 'monthly' ? 'mo' : 'yr'}
                </span>
              </div>
            </div>

            <input
              type="range"
              aria-label="Interest rate slider"
              min={0}
              max={sliderMaxRate}
              step={rateBasis === 'monthly' ? 0.1 : 0.5}
              value={Math.min(sliderMaxRate, Math.max(0, interestRate))}
              onChange={(e) => setInterestRate(Number(e.target.value))}
              className="w-full accent-sky-600 cursor-pointer"
            />

            <div className="flex flex-wrap items-center gap-1.5">
              {ratePresets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setInterestRate(preset.value)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition whitespace-nowrap ${
                    Math.abs(interestRate - preset.value) < 0.05
                      ? 'bg-[#2563EB] text-white border-blue-500'
                      : `${theme.cardBorder} ${theme.textMuted} hover:text-[#2563EB] dark:hover:text-sky-300`
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Loan Term (Months) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="loan-calc-term" className={`text-xs font-bold ${theme.textMain}`}>
                Loan Term (Months)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id="loan-calc-term"
                  type="number"
                  min={1}
                  max={60}
                  step={1}
                  value={termMonths}
                  onChange={(e) => setTermMonths(Math.max(1, Math.min(60, Math.round(Number(e.target.value) || 1))))}
                  className={`w-20 px-2.5 py-1 rounded-lg border ${theme.cardBorder} bg-white dark:bg-[#0A132B] ${theme.textMain} text-right text-sm font-mono font-black tabular-nums focus:outline-none focus:ring-2 focus:ring-amber-500`}
                />
                <span className={`text-xs font-bold ${theme.textMuted}`}>
                  month{termMonths === 1 ? '' : 's'}
                </span>
              </div>
            </div>
            <input
              type="range"
              aria-label="Loan term in months slider"
              min={1}
              max={36}
              step={1}
              value={Math.min(36, Math.max(1, termMonths))}
              onChange={(e) => setTermMonths(Number(e.target.value))}
              className="w-full accent-amber-500 cursor-pointer"
            />
            <div className="flex flex-wrap items-center gap-1.5">
              {[1, 2, 3, 6, 12, 24].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTermMonths(m)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition whitespace-nowrap ${
                    termMonths === m
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : `${theme.cardBorder} ${theme.textMuted} hover:text-amber-600 dark:hover:text-amber-400`
                  }`}
                >
                  {m} {m === 1 ? 'Month' : 'Months'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Estimated Payment Summary */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-blue-500/25 bg-gradient-to-br from-blue-50/90 via-slate-50/90 to-white dark:from-[#0E1A3B] dark:via-[#0B142E] dark:to-[#080F24] p-4 sm:p-5 space-y-4">
          <div className="space-y-4">
            <div>
              <div className={`text-xs font-bold ${theme.textMuted}`}>
                Estimated Monthly Payment
              </div>
              <div className="text-3xl sm:text-4xl font-black tracking-tight text-[#1D4ED8] dark:text-sky-400 tabular-nums mt-1">
                {formatPhp(estimate.monthlyPayment)}
              </div>
              <div className={`text-xs mt-1 ${theme.textMuted} tabular-nums`}>
                {estimate.termMonths} payment{estimate.termMonths === 1 ? '' : 's'} ·{' '}
                {calcMethod === 'amortized' ? 'Amortized' : 'Flat Add-On'} · ~{estimate.effectiveAnnualPercent}% APR
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-blue-500/15">
              <div>
                <div className={`text-[11px] font-semibold ${theme.textMuted}`}>Total Interest</div>
                <div className="text-base font-black text-amber-600 dark:text-amber-400 tabular-nums mt-0.5">
                  {formatPhp(estimate.totalInterest)}
                </div>
              </div>
              <div>
                <div className={`text-[11px] font-semibold ${theme.textMuted}`}>Total Repayment</div>
                <div className={`text-base font-black tabular-nums mt-0.5 ${theme.textMain}`}>
                  {formatPhp(estimate.totalRepayment)}
                </div>
              </div>
            </div>

            {/* Principal vs Interest Share Bar */}
            <div className="space-y-1.5">
              <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
                <div
                  className="h-full bg-[#2563EB] transition-all duration-200"
                  style={{ width: `${estimate.principalSharePercent}%` }}
                />
                <div
                  className="h-full bg-amber-500 transition-all duration-200"
                  style={{ width: `${estimate.interestSharePercent}%` }}
                />
              </div>
              <div className={`flex items-center justify-between text-[11px] tabular-nums ${theme.textMuted}`}>
                <span>Principal {estimate.principalSharePercent}%</span>
                <span>Interest {estimate.interestSharePercent}%</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onApplyAmountToForm(clampedApplyAmount)}
            className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-b from-[#2563EB] to-[#1D4ED8] hover:from-[#3B82F6] hover:to-[#2563EB] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow transition whitespace-nowrap"
          >
            <ArrowDownRight className="w-4 h-4 shrink-0" />
            Use ₱{clampedApplyAmount.toLocaleString()} in Loan Form
          </button>
        </div>
      </div>

      {/* Quick Term Comparison Strip */}
      <div className="pt-3 border-t border-blue-500/15 space-y-2">
        <div className={`text-xs font-bold ${theme.textMuted}`}>
          Compare Monthly Payments by Term (at {interestRate}% / {rateBasis === 'monthly' ? 'mo' : 'yr'})
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {termComparisons.map((item) => {
            const active = termMonths === item.months;
            return (
              <button
                key={item.months}
                type="button"
                onClick={() => setTermMonths(item.months)}
                className={`rounded-xl border p-3 text-left transition ${
                  active
                    ? 'border-[#2563EB] bg-blue-500/10 dark:border-sky-400 dark:bg-sky-500/10'
                    : `${theme.cardBorder} hover:bg-blue-500/5`
                }`}
              >
                <div className={`text-xs font-bold ${active ? 'text-[#1D4ED8] dark:text-sky-400' : theme.textMuted}`}>
                  {item.months} {item.months === 1 ? 'Month' : 'Months'}
                </div>
                <div className={`text-sm font-black tabular-nums mt-0.5 ${theme.textMain}`}>
                  {formatPhp(item.monthlyPayment)}/mo
                </div>
                <div className={`text-[11px] tabular-nums ${theme.textMuted}`}>
                  Int: {formatPhp(item.totalInterest)}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
