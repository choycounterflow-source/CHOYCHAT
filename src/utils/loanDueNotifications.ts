export interface LoanDueAlertItem {
  loanId: string;
  loanCode: string;
  loanAmount: number;
  remainingBalance: number;
  remainingInterest: number;
  dueDateIso: string;
  reminderStartIso: string;
  daysUntilDue: number;
  urgency: 'overdue' | 'due_today' | 'due_soon' | 'upcoming';
}

export interface LoanDueReminderPrefs {
  enabled: boolean;
  leadDays: number;
  repeatIntervalHours: number;
  lastNotifiedByLoan: Record<string, number>;
}

const PREFS_KEY_PREFIX = 'choy_loan_due_reminders_v1:';
const CACHE_KEY_PREFIX = 'choy_loan_due_cache_v1:';
const DAY_MS = 24 * 60 * 60 * 1000;

export const DEFAULT_LOAN_REMINDER_PREFS: LoanDueReminderPrefs = {
  enabled: false,
  leadDays: 3,
  repeatIntervalHours: 24,
  lastNotifiedByLoan: {},
};

export function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function loadLoanReminderPrefs(userId: string): LoanDueReminderPrefs {
  if (typeof window === 'undefined' || !userId) {
    return { ...DEFAULT_LOAN_REMINDER_PREFS, lastNotifiedByLoan: {} };
  }
  try {
    const raw = window.localStorage.getItem(`${PREFS_KEY_PREFIX}${userId}`);
    if (!raw) return { ...DEFAULT_LOAN_REMINDER_PREFS, lastNotifiedByLoan: {} };
    const parsed = JSON.parse(raw) as Partial<LoanDueReminderPrefs>;
    const repeatHours = Number(parsed.repeatIntervalHours);
    const leadDays = Number(parsed.leadDays);
    return {
      enabled: Boolean(parsed.enabled),
      leadDays: Number.isFinite(leadDays) && leadDays >= 1 && leadDays <= 14 ? Math.round(leadDays) : 3,
      repeatIntervalHours:
        repeatHours === 6 || repeatHours === 12 || repeatHours === 24 ? repeatHours : 24,
      lastNotifiedByLoan:
        parsed.lastNotifiedByLoan && typeof parsed.lastNotifiedByLoan === 'object'
          ? { ...parsed.lastNotifiedByLoan }
          : {},
    };
  } catch {
    return { ...DEFAULT_LOAN_REMINDER_PREFS, lastNotifiedByLoan: {} };
  }
}

export function saveLoanReminderPrefs(userId: string, prefs: LoanDueReminderPrefs): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    window.localStorage.setItem(`${PREFS_KEY_PREFIX}${userId}`, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export function cacheUserActiveLoanDueItems(userId: string, items: LoanDueAlertItem[]): void {
  if (typeof window === 'undefined' || !userId) return;
  try {
    window.localStorage.setItem(`${CACHE_KEY_PREFIX}${userId}`, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function readCachedLoanDueItems(userId: string): LoanDueAlertItem[] {
  if (typeof window === 'undefined' || !userId) return [];
  try {
    const raw = window.localStorage.getItem(`${CACHE_KEY_PREFIX}${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LoanDueAlertItem[]) : [];
  } catch {
    return [];
  }
}

export function computeLoanDueItem(
  loan: {
    id: string;
    loanAmount: number;
    termDays: number;
    createdAt: string;
  },
  remainingBalance: number,
  remainingInterest: number,
  leadDays = 3,
  nowMs = Date.now()
): LoanDueAlertItem {
  const createdMs = new Date(loan.createdAt).getTime();
  const baseMs = Number.isFinite(createdMs) ? createdMs : nowMs;
  const termDays = Math.max(1, Number(loan.termDays) || 30);
  const dueMs = baseMs + termDays * DAY_MS;
  const reminderStartMs = dueMs - leadDays * DAY_MS;
  const daysUntilDue = Math.ceil((dueMs - nowMs) / DAY_MS);

  let urgency: LoanDueAlertItem['urgency'] = 'upcoming';
  if (daysUntilDue < 0) urgency = 'overdue';
  else if (daysUntilDue === 0) urgency = 'due_today';
  else if (daysUntilDue <= leadDays) urgency = 'due_soon';

  return {
    loanId: loan.id,
    loanCode: loan.id.slice(-6).toUpperCase(),
    loanAmount: Number(loan.loanAmount || 0),
    remainingBalance: Number(remainingBalance.toFixed(2)),
    remainingInterest: Number(remainingInterest.toFixed(2)),
    dueDateIso: new Date(dueMs).toISOString(),
    reminderStartIso: new Date(reminderStartMs).toISOString(),
    daysUntilDue,
    urgency,
  };
}

function formatPhpSimple(val: number): string {
  return `₱${Number(val || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function describeDueCountdown(daysUntilDue: number): string {
  if (daysUntilDue < -1) return `Overdue by ${Math.abs(daysUntilDue)} days`;
  if (daysUntilDue === -1) return 'Overdue by 1 day';
  if (daysUntilDue === 0) return 'Due today';
  if (daysUntilDue === 1) return 'Due tomorrow';
  return `Due in ${daysUntilDue} days`;
}

export function fireLoanDueBrowserNotification(
  item: LoanDueAlertItem,
  onClick?: (loanId: string) => void
): boolean {
  if (getBrowserNotificationPermission() !== 'granted') return false;

  const dueLabel = new Date(item.dueDateIso).toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const countdown = describeDueCountdown(item.daysUntilDue);
  const title =
    item.urgency === 'overdue'
      ? `Choy Loan Overdue · #${item.loanCode}`
      : `Loan Payment Reminder · #${item.loanCode} (${countdown})`;
  const body = `Remaining balance: ${formatPhpSimple(item.remainingBalance)} (incl. ${formatPhpSimple(
    item.remainingInterest
  )} interest). Due ${dueLabel}. Open Choy Loan to record your repayment.`;

  try {
    const notif = new Notification(title, {
      body,
      tag: `choy-loan-due-${item.loanId}`,
      icon: '/favicon.ico',
    });
    notif.onclick = () => {
      try {
        window.focus();
      } catch {
        // Ignore focus restriction
      }
      onClick?.(item.loanId);
      notif.close();
    };
    return true;
  } catch {
    return false;
  }
}

export function fireTestLoanBrowserNotification(
  nextLoan?: LoanDueAlertItem,
  onClick?: (loanId?: string) => void
): boolean {
  if (getBrowserNotificationPermission() !== 'granted') return false;

  const title = nextLoan
    ? `Choy Loan Reminder Test · #${nextLoan.loanCode}`
    : 'Choy Loan 3-Day Due Alerts Active';
  const body = nextLoan
    ? `Alerts are enabled! You will be notified 3 days before Loan #${nextLoan.loanCode} (${formatPhpSimple(
        nextLoan.remainingBalance
      )}) is due on ${new Date(nextLoan.dueDateIso).toLocaleDateString('en-PH', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })}.`
    : 'Browser notifications are active. Choy Loan will automatically remind you 3 days before any active loan repayment is due.';

  try {
    const notif = new Notification(title, {
      body,
      tag: 'choy-loan-reminder-test',
      icon: '/favicon.ico',
    });
    notif.onclick = () => {
      try {
        window.focus();
      } catch {
        // Ignore
      }
      onClick?.(nextLoan?.loanId);
      notif.close();
    };
    return true;
  } catch {
    return false;
  }
}

export function runRecurringLoanDueCheck(
  userId: string,
  items: LoanDueAlertItem[],
  prefs: LoanDueReminderPrefs,
  onNotificationClick?: (loanId: string) => void,
  nowMs = Date.now()
): { notifiedLoanIds: string[]; updatedPrefs: LoanDueReminderPrefs } {
  if (!prefs.enabled || getBrowserNotificationPermission() !== 'granted') {
    return { notifiedLoanIds: [], updatedPrefs: prefs };
  }

  const repeatMs = Math.max(1, prefs.repeatIntervalHours) * 60 * 60 * 1000;
  const nextLastNotified = { ...prefs.lastNotifiedByLoan };
  const notifiedLoanIds: string[] = [];

  for (const item of items) {
    if (item.remainingBalance <= 0) continue;
    if (item.daysUntilDue > prefs.leadDays) continue;

    const lastSent = Number(nextLastNotified[item.loanId] || 0);
    if (nowMs - lastSent < repeatMs) continue;

    const sent = fireLoanDueBrowserNotification(item, onNotificationClick);
    if (sent) {
      nextLastNotified[item.loanId] = nowMs;
      notifiedLoanIds.push(item.loanId);
    }
  }

  if (notifiedLoanIds.length === 0) {
    return { notifiedLoanIds, updatedPrefs: prefs };
  }

  const updatedPrefs: LoanDueReminderPrefs = {
    ...prefs,
    lastNotifiedByLoan: nextLastNotified,
  };
  saveLoanReminderPrefs(userId, updatedPrefs);
  return { notifiedLoanIds, updatedPrefs };
}
