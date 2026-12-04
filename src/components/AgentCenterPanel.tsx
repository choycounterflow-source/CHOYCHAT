import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit3,
  FileCheck2,
  Lock,
  Percent,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { copyCsvToClipboard, exportAndLogCsv } from '../utils/adminCsvDiary';

export interface AgentPermissionsDTO {
  canAcceptProfileKyc: boolean;
  canAcceptCashIn: boolean;
  canAcceptCashOut: boolean;
  canEditTransactions: boolean;
}

export interface AgentProfileDTO {
  id: string;
  userId: string;
  userName: string;
  userPhone: string;
  active: boolean;
  onDuty: boolean;
  dutyStartTime: string;
  dutyEndTime: string;
  dutyDays: string;
  dutyHoursNote: string;
  commissionRatePercent: number;
  permissions: AgentPermissionsDTO;
  totalAcceptedCashInPhp: number;
  totalCommissionPhp: number;
  acceptedCashInCount: number;
  acceptedCashOutCount: number;
  acceptedKycCount: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

interface AgentCommissionDTO {
  id: string;
  agentId: string;
  agentUserId: string;
  agentName: string;
  txType: 'cash_in' | 'cash_out' | 'profile_kyc';
  txId: string;
  memberUserId: string;
  memberName: string;
  amountPhp: number;
  commissionRatePercent: number;
  commissionPhp: number;
  status: 'recorded' | 'paid';
  dutyWindow: string;
  note: string;
  paidAt?: string;
  paidBy?: string;
  createdAt: string;
}

interface AgentCashOutAlertDTO {
  id: string;
  agentId: string;
  agentUserId: string;
  agentName: string;
  memberUserId: string;
  memberName: string;
  withdrawalId: string;
  amountPhp: number;
  walletType: string;
  accountNumber: string;
  receiverName: string;
  message: string;
  status: 'open' | 'acknowledged';
  createdAt: string;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
}

interface AdminReceivingAccountsDTO {
  merchantName: string;
  terminalId: string;
  gcashEnabled: boolean;
  gcashName: string;
  gcashNumber: string;
  mayaEnabled: boolean;
  mayaName: string;
  mayaNumber: string;
  bankEnabled: boolean;
  bankName: string;
  bankAccountName: string;
  bankAccountNumber: string;
  instructions: string;
  adminOnlyPolicy: string;
}

interface KycQueueItemDTO {
  userId: string;
  userName: string;
  userPhone: string;
  kycCompleteName: string;
  kycAddress: string;
  kycAge: number | null;
  kycSex: string;
  kycValidIdType: string;
  kycValidIdName: string;
  kycValidIdImageUrl: string;
  kycStatus: string;
  kycSubmittedAt: string;
  kycReviewedBy: string | null;
  kycReviewedAt: string | null;
  kycRejectionReason: string | null;
}

interface CashInTxDTO {
  id: string;
  referenceCode: string;
  userId: string;
  userName: string;
  userPhone?: string;
  purpose: string;
  channel: string;
  amountPhp: number;
  feePhp: number;
  totalPhp: number;
  payerReference: string;
  note: string;
  receiptImageUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
}

interface CashOutItemDTO {
  withdrawalId: string;
  userId: string;
  userName: string;
  userPhone: string;
  receiverName: string;
  walletType: string;
  accountNumber: string;
  amount: number;
  status: 'pending' | 'completed' | 'rejected';
  note?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  editedBy?: string;
  editedAt?: string;
  adminContactedAt?: string;
  adminContactedBy?: string;
  createdAt: string;
}

interface AgentCenterPanelProps {
  mode: 'admin' | 'agent';
  authToken?: string;
  isAdmin: boolean;
  isDarkMode?: boolean;
  syncTick?: number;
}

const phpFmt = (n: number) => `₱${Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const AgentCenterPanel: React.FC<AgentCenterPanelProps> = ({
  mode,
  authToken,
  isAdmin,
  isDarkMode = true,
  syncTick = 0,
}) => {
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedCsv, setCopiedCsv] = useState(false);

  // Admin mode states
  const [agents, setAgents] = useState<AgentProfileDTO[]>([]);
  const [selectableUsers, setSelectableUsers] = useState<Array<{ id: string; name: string; phone: string; status: string }>>([]);
  const [commissions, setCommissions] = useState<AgentCommissionDTO[]>([]);
  const [cashOutAlerts, setCashOutAlerts] = useState<AgentCashOutAlertDTO[]>([]);
  const [adminReceiving, setAdminReceiving] = useState<AdminReceivingAccountsDTO | null>(null);

  // Create Agent Form
  const [createMode, setCreateMode] = useState<'existing' | 'new'>('existing');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPin, setNewPin] = useState('');
  const [dutyStartTime, setDutyStartTime] = useState('08:00');
  const [dutyEndTime, setDutyEndTime] = useState('17:00');
  const [dutyDays, setDutyDays] = useState('Mon–Sun');
  const [dutyHoursNote, setDutyHoursNote] = useState('');
  const [onDutyNew, setOnDutyNew] = useState(true);
  const [permKyc, setPermKyc] = useState(true);
  const [permCi, setPermCi] = useState(true);
  const [permCo, setPermCo] = useState(true);
  const [permEdit, setPermEdit] = useState(false);

  // Agent Desk states
  const [myAgentProfile, setMyAgentProfile] = useState<AgentProfileDTO | null>(null);
  const [myPermissions, setMyPermissions] = useState<AgentPermissionsDTO>({
    canAcceptProfileKyc: false,
    canAcceptCashIn: false,
    canAcceptCashOut: false,
    canEditTransactions: false,
  });
  const [deskTab, setDeskTab] = useState<'cash_in' | 'cash_out' | 'kyc' | 'commissions'>('cash_in');
  const [kycQueue, setKycQueue] = useState<KycQueueItemDTO[]>([]);
  const [cashInQueue, setCashInQueue] = useState<CashInTxDTO[]>([]);
  const [cashOutQueue, setCashOutQueue] = useState<CashOutItemDTO[]>([]);

  // Edit transaction modal (strictly requires Admin authorization)
  const [editTarget, setEditTarget] = useState<
    | { kind: 'cash_in'; tx: CashInTxDTO; amount: string; payerReference: string; note: string }
    | { kind: 'cash_out'; tx: CashOutItemDTO; amount: string; receiverName: string; walletType: string; accountNumber: string; note: string }
    | null
  >(null);

  const authHeaders = useMemo<Record<string, string>>(() => {
    const h: Record<string, string> = {};
    if (authToken) h.Authorization = `Bearer ${authToken}`;
    return h;
  }, [authToken]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      if (mode === 'admin') {
        const res = await fetch('/api/choy/admin/agents', { credentials: 'include', headers: authHeaders });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load Agent Setup.');
        setAgents(data.agents || []);
        setSelectableUsers(data.selectableUsers || []);
        setCommissions(data.commissions || []);
        setCashOutAlerts(data.cashOutAlerts || []);
        setAdminReceiving(data.adminReceivingAccounts || null);
      } else {
        const res = await fetch('/api/choy/agent/workspace', { credentials: 'include', headers: authHeaders });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load Agent Duty Desk.');
        setMyAgentProfile(data.agentProfile || null);
        setMyPermissions(
          data.permissions || {
            canAcceptProfileKyc: false,
            canAcceptCashIn: false,
            canAcceptCashOut: false,
            canEditTransactions: false,
          }
        );
        setAdminReceiving(data.adminReceivingAccounts || null);
        setKycQueue(data.kycQueue || []);
        setCashInQueue(data.cashInQueue || []);
        setCashOutQueue(data.cashOutQueue || []);
        setCommissions(data.commissions || []);
        setCashOutAlerts(data.cashOutAlerts || []);
      }
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Failed to load data.' });
    } finally {
      setLoading(false);
    }
  }, [mode, authHeaders]);

  useEffect(() => {
    void fetchData();
  }, [fetchData, syncTick]);

  // Admin: Create Agent
  const handleCreateAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyId('create_agent');
    setFeedback(null);
    try {
      const res = await fetch('/api/choy/admin/agents', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({
          mode: createMode,
          userId: createMode === 'existing' ? selectedUserId : undefined,
          name: createMode === 'new' ? newName : undefined,
          phone: createMode === 'new' ? newPhone : undefined,
          pin: createMode === 'new' ? newPin : undefined,
          dutyStartTime,
          dutyEndTime,
          dutyDays,
          dutyHoursNote,
          onDuty: onDutyNew,
          permissions: {
            canAcceptProfileKyc: permKyc,
            canAcceptCashIn: permCi,
            canAcceptCashOut: permCo,
            canEditTransactions: permEdit,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create Agent.');
      setSelectedUserId('');
      setNewName('');
      setNewPhone('');
      setNewPin('');
      setDutyHoursNote('');
      setFeedback({ type: 'ok', text: `Agent ${data.agent?.userName || ''} created with 25% Cash-In duty commission.` });
      await fetchData();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Create Agent failed.' });
    } finally {
      setBusyId(null);
    }
  };

  // Admin: Update Agent inline
  const handleUpdateAgent = async (agent: AgentProfileDTO, patch: Partial<AgentProfileDTO>) => {
    setBusyId(agent.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/choy/admin/agents/${encodeURIComponent(agent.id)}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update Agent.');
      setAgents(data.agents || []);
      setFeedback({ type: 'ok', text: `Updated settings for Agent ${agent.userName}.` });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Update failed.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteAgent = async (agent: AgentProfileDTO) => {
    setBusyId(agent.id);
    setFeedback(null);
    try {
      const res = await fetch(`/api/choy/admin/agents/${encodeURIComponent(agent.id)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authHeaders,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to remove Agent.');
      setAgents(data.agents || []);
      setFeedback({ type: 'ok', text: `Removed Agent access from ${agent.userName}.` });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Delete failed.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkCommissionPaid = async (id: string) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/choy/admin/agents/commissions/${encodeURIComponent(id)}/mark-paid`, {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to mark paid.');
      setCommissions(data.commissions || []);
      setFeedback({ type: 'ok', text: '25% Agent duty commission marked as PAID.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Action failed.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleAckAlert = async (id: string) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/choy/admin/agents/cashout-alerts/${encodeURIComponent(id)}/ack`, {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to acknowledge alert.');
      setCashOutAlerts(data.cashOutAlerts || []);
      setFeedback({ type: 'ok', text: 'Cash-Out alert acknowledged.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Action failed.' });
    } finally {
      setBusyId(null);
    }
  };

  // Agent Desk Actions
  const handleAcceptCashIn = async (txId: string, status: 'approved' | 'rejected') => {
    setBusyId(txId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/choy/agent/cash-in/${encodeURIComponent(txId)}/accept`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to process Cash-In.');
      const commMsg = data.commissionRecord
        ? ` (+${phpFmt(data.commissionRecord.commissionPhp)} 25% duty commission recorded)`
        : '';
      setFeedback({
        type: 'ok',
        text: `Cash-In ${status === 'approved' ? 'APPROVED' : 'REJECTED'}.${commMsg}`,
      });
      await fetchData();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Cash-In action failed.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleCashOutAction = async (
    item: CashOutItemDTO,
    action: 'contact_admin' | 'complete' | 'reject'
  ) => {
    setBusyId(`${item.withdrawalId}_${action}`);
    setFeedback(null);
    try {
      const res = await fetch(
        `/api/choy/agent/cash-out/${encodeURIComponent(item.userId)}/${encodeURIComponent(item.withdrawalId)}/action`,
        {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json', ...authHeaders },
          body: JSON.stringify({ action }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Cash-Out action failed.');
      setFeedback({
        type: 'ok',
        text:
          action === 'contact_admin'
            ? `Admin contacted for ${item.userName}'s Cash-Out (${phpFmt(item.amount)}). Alert sent to Admin Desk & Choy Admin chat.`
            : action === 'complete'
            ? `Cash-Out for ${item.userName} marked COMPLETED.`
            : `Cash-Out rejected and ${phpFmt(item.amount)} refunded to member Wallet.`,
      });
      await fetchData();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Cash-Out action failed.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleKycAction = async (userId: string, status: 'approved' | 'rejected') => {
    setBusyId(`kyc_${userId}`);
    setFeedback(null);
    try {
      const res = await fetch(`/api/choy/agent/kyc/${encodeURIComponent(userId)}/status`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update Profile KYC.');
      setFeedback({ type: 'ok', text: `Member Profile KYC marked ${status.toUpperCase()}.` });
      await fetchData();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'KYC update failed.' });
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveEditTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setBusyId('save_edit_tx');
    setFeedback(null);
    try {
      const txId = editTarget.kind === 'cash_in' ? editTarget.tx.id : editTarget.tx.withdrawalId;
      const body =
        editTarget.kind === 'cash_in'
          ? {
              amountPhp: Number(editTarget.amount),
              payerReference: editTarget.payerReference,
              note: editTarget.note,
            }
          : {
              userId: editTarget.tx.userId,
              amount: Number(editTarget.amount),
              receiverName: editTarget.receiverName,
              walletType: editTarget.walletType,
              accountNumber: editTarget.accountNumber,
              note: editTarget.note,
            };
      const res = await fetch(`/api/choy/agent/transactions/${editTarget.kind}/${encodeURIComponent(txId)}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Edit blocked or failed.');
      setEditTarget(null);
      setFeedback({ type: 'ok', text: 'Transaction updated successfully.' });
      await fetchData();
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Failed to edit transaction.' });
    } finally {
      setBusyId(null);
    }
  };

  const buildCommissionsCsv = () => {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [
      ['Date', 'Agent', 'Member', 'TxID', 'CashInPHP', 'Rate%', 'CommissionPHP', 'DutyWindow', 'Status'].join(','),
      ...commissions.map((c) =>
        [
          esc(new Date(c.createdAt).toLocaleString()),
          esc(c.agentName),
          esc(c.memberName),
          esc(c.txId),
          c.amountPhp.toFixed(2),
          c.commissionRatePercent,
          c.commissionPhp.toFixed(2),
          esc(c.dutyWindow),
          esc(c.status),
        ].join(',')
      ),
    ];
    return rows.join('\n');
  };

  const handleExportCommissionsCsv = async () => {
    const csv = buildCommissionsCsv();
    await exportAndLogCsv({
      title: 'Agent 25% Cash-In Duty Commission Ledger',
      fileName: `choychat-agent-commissions-${new Date().toISOString().slice(0, 10)}.csv`,
      source: 'Admin Agent Setup',
      csvContent: csv,
      rowCount: commissions.length,
      authToken,
      isAdmin,
    });
    setFeedback({ type: 'ok', text: 'Commission CSV exported and logged to Admin CSV Diary.' });
  };

  const handleCopyCommissionsCsv = async () => {
    const ok = await copyCsvToClipboard(buildCommissionsCsv());
    if (ok) {
      setCopiedCsv(true);
      window.setTimeout(() => setCopiedCsv(false), 2000);
    }
  };

  const cardBg = isDarkMode
    ? 'bg-slate-900/90 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';
  const subBg = isDarkMode ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50 border-slate-200';
  const inputCls = isDarkMode
    ? 'border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500 focus:border-emerald-500'
    : 'border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:border-emerald-500';
  const muted = isDarkMode ? 'text-slate-400' : 'text-slate-500';

  const openAlerts = cashOutAlerts.filter((a) => a.status === 'open');
  const totalCommPhp = commissions.reduce((s, c) => s + Number(c.commissionPhp || 0), 0);
  const unpaidCommPhp = commissions.filter((c) => c.status !== 'paid').reduce((s, c) => s + Number(c.commissionPhp || 0), 0);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className={`rounded-2xl border p-4 sm:p-5 ${cardBg}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-500" />
              <h2 className="text-lg font-extrabold tracking-tight">
                {mode === 'admin' ? 'Admin Setup: Create & Manage Agents' : 'Agent Duty Desk (KYC · Cash-In · Cash-Out)'}
              </h2>
            </div>
            <p className={`mt-1 text-xs ${muted}`}>
              {mode === 'admin'
                ? 'Assign Agent access, control duty hours, enforce Admin-only Cash-In receiving accounts, authorize CI/CO edits, and track 25% Cash-In duty commissions.'
                : myAgentProfile
                ? `Shift: ${myAgentProfile.dutyStartTime}–${myAgentProfile.dutyEndTime} (${myAgentProfile.dutyDays}) · Status: ${
                    myAgentProfile.onDuty ? 'ON DUTY' : 'OFF DUTY'
                  } · 25% Commission on accepted Cash-In.`
                : 'Admin preview of Agent Duty Desk.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void fetchData()}
            disabled={loading}
            className={`inline-flex items-center gap-1.5 self-start rounded-xl border px-3 py-2 text-xs font-bold ${
              isDarkMode
                ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Admin-Only Cash-In Receiving Account Rule Banner */}
        {adminReceiving && (
          <div
            className={`mt-4 rounded-xl border p-3.5 text-xs ${
              isDarkMode
                ? 'border-amber-500/35 bg-amber-950/25 text-amber-100'
                : 'border-amber-300 bg-amber-50 text-amber-950'
            }`}
          >
            <div className="flex items-center gap-2 font-extrabold">
              <ShieldAlert className="h-4 w-4 text-amber-500 shrink-0" />
              <span>Admin-Only Cash-In Receiving Account Policy</span>
            </div>
            <p className="mt-1 opacity-90">{adminReceiving.adminOnlyPolicy}</p>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {adminReceiving.gcashEnabled && (
                <div className={`rounded-lg border px-2.5 py-1.5 ${subBg}`}>
                  <div className="text-[10px] font-bold uppercase text-sky-500">Admin GCash</div>
                  <div className="font-bold">{adminReceiving.gcashName}</div>
                  <div className="font-mono text-[11px]">{adminReceiving.gcashNumber}</div>
                </div>
              )}
              {adminReceiving.mayaEnabled && (
                <div className={`rounded-lg border px-2.5 py-1.5 ${subBg}`}>
                  <div className="text-[10px] font-bold uppercase text-emerald-500">Admin Maya</div>
                  <div className="font-bold">{adminReceiving.mayaName}</div>
                  <div className="font-mono text-[11px]">{adminReceiving.mayaNumber}</div>
                </div>
              )}
              {adminReceiving.bankEnabled && (
                <div className={`rounded-lg border px-2.5 py-1.5 ${subBg}`}>
                  <div className="text-[10px] font-bold uppercase text-amber-500">Admin Bank ({adminReceiving.bankName})</div>
                  <div className="font-bold">{adminReceiving.bankAccountName}</div>
                  <div className="font-mono text-[11px]">{adminReceiving.bankAccountNumber}</div>
                </div>
              )}
            </div>
          </div>
        )}

        {feedback && (
          <div
            className={`mt-3 rounded-xl border px-3.5 py-2 text-xs font-semibold ${
              feedback.type === 'ok'
                ? isDarkMode
                  ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
                  : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : isDarkMode
                ? 'border-rose-500/40 bg-rose-950/40 text-rose-200'
                : 'border-rose-300 bg-rose-50 text-rose-800'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </div>

      {/* ======================== ADMIN SETUP MODE ======================== */}
      {mode === 'admin' && (
        <>
          {/* Incoming Cash-Out Alerts from Agents */}
          {openAlerts.length > 0 && (
            <div className={`rounded-2xl border p-4 ${isDarkMode ? 'border-rose-500/40 bg-rose-950/25' : 'border-rose-300 bg-rose-50'}`}>
              <div className="flex items-center gap-2 text-sm font-extrabold text-rose-500">
                <BellRing className="h-4 w-4" />
                Agent Cash-Out Payout Alerts ({openAlerts.length} Open)
              </div>
              <div className="mt-3 space-y-2">
                {openAlerts.map((al) => (
                  <div
                    key={al.id}
                    className={`flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between ${cardBg}`}
                  >
                    <div className="text-xs">
                      <div className="font-bold">
                        Agent {al.agentName} → Member {al.memberName} ({phpFmt(al.amountPhp)})
                      </div>
                      <div className={`mt-0.5 ${muted}`}>
                        {al.walletType} · {al.accountNumber} · Receiver: {al.receiverName}
                      </div>
                      <p className="mt-1">{al.message}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busyId === al.id}
                      onClick={() => void handleAckAlert(al.id)}
                      className="inline-flex items-center gap-1 self-start rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Acknowledge
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Create Agent Card */}
          <form onSubmit={handleCreateAgent} className={`rounded-2xl border p-4 sm:p-5 ${cardBg}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-emerald-500" />
                <h3 className="text-sm font-extrabold">Create / Assign Agent Access</h3>
              </div>
              <div className="flex rounded-xl border p-0.5 text-xs font-bold border-slate-700/50">
                <button
                  type="button"
                  onClick={() => setCreateMode('existing')}
                  className={`rounded-lg px-3 py-1 ${createMode === 'existing' ? 'bg-emerald-600 text-white' : muted}`}
                >
                  Existing User
                </button>
                <button
                  type="button"
                  onClick={() => setCreateMode('new')}
                  className={`rounded-lg px-3 py-1 ${createMode === 'new' ? 'bg-emerald-600 text-white' : muted}`}
                >
                  New Account
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {createMode === 'existing' ? (
                <div className="sm:col-span-3">
                  <label className={`block text-[11px] font-bold mb-1 ${muted}`}>Select Registered Member</label>
                  <select
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    required
                    className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${inputCls}`}
                  >
                    <option value="">-- Choose Member Account --</option>
                    {selectableUsers
                      .filter((u) => !agents.some((a) => a.userId === u.id))
                      .map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.phone})
                        </option>
                      ))}
                  </select>
                </div>
              ) : (
                <>
                  <div>
                    <label className={`block text-[11px] font-bold mb-1 ${muted}`}>Agent Full Name</label>
                    <input
                      type="text"
                      required
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="e.g. Maria Santos"
                      className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className={`block text-[11px] font-bold mb-1 ${muted}`}>Mobile Number</label>
                    <input
                      type="text"
                      required
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      placeholder="09XXXXXXXXX"
                      className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${inputCls}`}
                    />
                  </div>
                  <div>
                    <label className={`block text-[11px] font-bold mb-1 ${muted}`}>4–6 Digit Login PIN</label>
                    <input
                      type="password"
                      required
                      inputMode="numeric"
                      maxLength={6}
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="1234"
                      className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${inputCls}`}
                    />
                  </div>
                </>
              )}

              <div>
                <label className={`block text-[11px] font-bold mb-1 ${muted}`}>Duty Start Time</label>
                <input
                  type="time"
                  value={dutyStartTime}
                  onChange={(e) => setDutyStartTime(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${inputCls}`}
                />
              </div>
              <div>
                <label className={`block text-[11px] font-bold mb-1 ${muted}`}>Duty End Time</label>
                <input
                  type="time"
                  value={dutyEndTime}
                  onChange={(e) => setDutyEndTime(e.target.value)}
                  className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${inputCls}`}
                />
              </div>
              <div>
                <label className={`block text-[11px] font-bold mb-1 ${muted}`}>Duty Days</label>
                <input
                  type="text"
                  value={dutyDays}
                  onChange={(e) => setDutyDays(e.target.value)}
                  placeholder="Mon–Sun"
                  className={`w-full rounded-xl border px-3 py-2 text-xs outline-none ${inputCls}`}
                />
              </div>
            </div>

            {/* Agent Access Permissions */}
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
              <label className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${subBg}`}>
                <input type="checkbox" checked={onDutyNew} onChange={(e) => setOnDutyNew(e.target.checked)} className="accent-emerald-500" />
                <span>Start On Duty Now</span>
              </label>
              <label className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${subBg}`}>
                <input type="checkbox" checked={permKyc} onChange={(e) => setPermKyc(e.target.checked)} className="accent-emerald-500" />
                <span>Accept User Profile KYC</span>
              </label>
              <label className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${subBg}`}>
                <input type="checkbox" checked={permCi} onChange={(e) => setPermCi(e.target.checked)} className="accent-emerald-500" />
                <span>Accept User Cash-In (CI)</span>
              </label>
              <label className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${subBg}`}>
                <input type="checkbox" checked={permCo} onChange={(e) => setPermCo(e.target.checked)} className="accent-emerald-500" />
                <span>Accept User Cash-Out (CO)</span>
              </label>
              <label className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${subBg}`}>
                <input type="checkbox" checked={permEdit} onChange={(e) => setPermEdit(e.target.checked)} className="accent-amber-500" />
                <span>Authorize Edit CI/CO</span>
              </label>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <span className={`text-[11px] font-semibold ${muted}`}>
                Commission Rate: <strong className="text-emerald-500">25%</strong> of accepted Cash-In amount during duty (Admin-controlled duty hours).
              </span>
              <button
                type="submit"
                disabled={busyId === 'create_agent'}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-60"
              >
                <UserPlus className="h-3.5 w-3.5" />
                {busyId === 'create_agent' ? 'Saving...' : 'Create Agent'}
              </button>
            </div>
          </form>

          {/* Active Agents Roster */}
          <div className={`rounded-2xl border p-4 sm:p-5 ${cardBg}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-emerald-500" />
                <h3 className="text-sm font-extrabold">Registered Agents ({agents.length})</h3>
              </div>
              <span className={`text-xs font-semibold tabular-nums ${muted}`}>
                On Duty: {agents.filter((a) => a.active && a.onDuty).length}
              </span>
            </div>

            {agents.length === 0 ? (
              <div className={`mt-3 rounded-xl border border-dashed py-8 text-center text-xs ${muted} ${isDarkMode ? 'border-slate-800' : 'border-slate-300'}`}>
                No agents created yet. Use the form above to grant Agent access.
              </div>
            ) : (
              <div className="mt-3 space-y-3">
                {agents.map((ag) => (
                  <div key={ag.id} className={`rounded-xl border p-3.5 ${subBg}`}>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-extrabold">{ag.userName}</span>
                          <span className={`font-mono text-[11px] ${muted}`}>{ag.userPhone}</span>
                          <span
                            className={`text-[11px] font-bold uppercase ${
                              ag.active && ag.onDuty ? 'text-emerald-500' : 'text-slate-400'
                            }`}
                          >
                            {ag.active && ag.onDuty ? '● ON DUTY' : '○ OFF DUTY'}
                          </span>
                        </div>
                        <div className={`mt-1 flex flex-wrap items-center gap-3 text-[11px] ${muted}`}>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {ag.dutyStartTime}–{ag.dutyEndTime} ({ag.dutyDays})
                          </span>
                          <span className="tabular-nums">
                            Accepted CI: <strong className={isDarkMode ? 'text-slate-200' : 'text-slate-800'}>{phpFmt(ag.totalAcceptedCashInPhp)}</strong> ({ag.acceptedCashInCount})
                          </span>
                          <span className="tabular-nums text-emerald-500 font-bold">
                            25% Earned: {phpFmt(ag.totalCommissionPhp)}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyId === ag.id}
                          onClick={() => void handleUpdateAgent(ag, { onDuty: !ag.onDuty })}
                          className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-white transition ${
                            ag.onDuty ? 'bg-amber-600 hover:bg-amber-500' : 'bg-emerald-600 hover:bg-emerald-500'
                          }`}
                        >
                          {ag.onDuty ? 'Set Off Duty' : 'Set On Duty'}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === ag.id}
                          onClick={() => void handleDeleteAgent(ag)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-bold text-rose-500 hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3 w-3" />
                          Remove
                        </button>
                      </div>
                    </div>

                    {/* Granular Permission Toggles */}
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {(
                        [
                          ['canAcceptProfileKyc', 'Accept Profile KYC'],
                          ['canAcceptCashIn', 'Accept Cash-In (CI)'],
                          ['canAcceptCashOut', 'Accept Cash-Out (CO)'],
                          ['canEditTransactions', 'Admin Auth: Edit CI/CO'],
                        ] as const
                      ).map(([key, label]) => (
                        <label
                          key={key}
                          className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${cardBg}`}
                        >
                          <input
                            type="checkbox"
                            checked={ag.permissions[key]}
                            disabled={busyId === ag.id}
                            onChange={(e) =>
                              void handleUpdateAgent(ag, {
                                permissions: { ...ag.permissions, [key]: e.target.checked },
                              })
                            }
                            className={key === 'canEditTransactions' ? 'accent-amber-500' : 'accent-emerald-500'}
                          />
                          <span>{label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 25% Cash-In Commission Ledger */}
          <div className={`rounded-2xl border p-4 sm:p-5 ${cardBg}`}>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <Percent className="h-4 w-4 text-emerald-500" />
                  <h3 className="text-sm font-extrabold">Agent 25% Cash-In Duty Commission Ledger</h3>
                </div>
                <p className={`text-xs mt-0.5 tabular-nums ${muted}`}>
                  Total Recorded: <strong>{phpFmt(totalCommPhp)}</strong> · Unpaid Balance: <strong className="text-amber-500">{phpFmt(unpaidCommPhp)}</strong>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyCommissionsCsv()}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                    isDarkMode
                      ? 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {copiedCsv ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedCsv ? 'Copied CSV' : 'Copy CSV'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleExportCommissionsCsv()}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>
              </div>
            </div>

            {commissions.length === 0 ? (
              <div className={`mt-3 text-center py-6 text-xs ${muted}`}>
                No 25% Cash-In duty commissions recorded yet.
              </div>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className={`border-b text-[11px] uppercase tracking-wider ${isDarkMode ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                      <th className="py-2 pr-3">Agent</th>
                      <th className="py-2 px-3">Member / CI</th>
                      <th className="py-2 px-3">CI Amount</th>
                      <th className="py-2 px-3">25% Comm.</th>
                      <th className="py-2 px-3">Status</th>
                      <th className="py-2 pl-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDarkMode ? 'divide-slate-800' : 'divide-slate-200'}`}>
                    {commissions.map((c) => (
                      <tr key={c.id}>
                        <td className="py-2 pr-3">
                          <div className="font-bold">{c.agentName}</div>
                          <div className={`text-[10px] ${muted}`}>{c.dutyWindow}</div>
                        </td>
                        <td className="py-2 px-3">
                          <div className="font-semibold">{c.memberName}</div>
                          <div className={`text-[10px] ${muted}`}>{new Date(c.createdAt).toLocaleString()}</div>
                        </td>
                        <td className="py-2 px-3 tabular-nums font-semibold">{phpFmt(c.amountPhp)}</td>
                        <td className="py-2 px-3 tabular-nums font-extrabold text-emerald-500">{phpFmt(c.commissionPhp)}</td>
                        <td className="py-2 px-3 font-bold uppercase text-[11px]">
                          <span className={c.status === 'paid' ? 'text-emerald-500' : 'text-amber-500'}>{c.status}</span>
                        </td>
                        <td className="py-2 pl-3 text-right">
                          {c.status !== 'paid' && (
                            <button
                              type="button"
                              disabled={busyId === c.id}
                              onClick={() => void handleMarkCommissionPaid(c.id)}
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-500"
                            >
                              Mark Paid
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* ======================== AGENT DUTY DESK MODE ======================== */}
      {mode === 'agent' && (
        <>
          {/* Agent Stats Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className={`rounded-2xl border p-3.5 ${cardBg}`}>
              <div className={`text-[11px] font-semibold uppercase ${muted}`}>Pending Cash-In</div>
              <div className="mt-1 text-xl font-black tabular-nums text-emerald-500">
                {cashInQueue.filter((t) => t.status === 'pending').length}
              </div>
            </div>
            <div className={`rounded-2xl border p-3.5 ${cardBg}`}>
              <div className={`text-[11px] font-semibold uppercase ${muted}`}>Pending Cash-Out</div>
              <div className="mt-1 text-xl font-black tabular-nums text-amber-500">
                {cashOutQueue.filter((w) => w.status === 'pending').length}
              </div>
            </div>
            <div className={`rounded-2xl border p-3.5 ${cardBg}`}>
              <div className={`text-[11px] font-semibold uppercase ${muted}`}>Pending Profile KYC</div>
              <div className="mt-1 text-xl font-black tabular-nums text-sky-500">
                {kycQueue.filter((k) => k.kycStatus === 'pending').length}
              </div>
            </div>
            <div className={`rounded-2xl border p-3.5 ${cardBg}`}>
              <div className={`text-[11px] font-semibold uppercase ${muted}`}>My 25% CI Commission</div>
              <div className="mt-1 text-xl font-black tabular-nums text-emerald-500">
                {phpFmt(totalCommPhp)}
              </div>
            </div>
          </div>

          {/* Authorization Notice for Editing Transactions */}
          {!myPermissions.canEditTransactions && (
            <div
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                isDarkMode
                  ? 'border-slate-700 bg-slate-900 text-slate-300'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              <Lock className="h-4 w-4 text-amber-500 shrink-0" />
              <span>
                Transaction Edit is locked. Only Admin — or an Agent explicitly authorized by Admin — can edit Cash-In or Cash-Out transaction details.
              </span>
            </div>
          )}

          {/* Desk Tabs */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['cash_in', 'Cash-In (CI)', ArrowDownCircle, myPermissions.canAcceptCashIn],
                ['cash_out', 'Cash-Out (CO)', ArrowUpCircle, myPermissions.canAcceptCashOut],
                ['kyc', 'Profile KYC', FileCheck2, myPermissions.canAcceptProfileKyc],
                ['commissions', '25% Duty Commission', Percent, true],
              ] as const
            )
              .filter(([, , , allowed]) => allowed)
              .map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setDeskTab(id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                    deskTab === id
                      ? 'border-emerald-500 bg-emerald-600 text-white'
                      : isDarkMode
                      ? 'border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
          </div>

          {/* CASH-IN QUEUE */}
          {deskTab === 'cash_in' && (
            <div className={`rounded-2xl border p-4 ${cardBg}`}>
              <h3 className="text-sm font-extrabold">User Cash-In (CI) Transactions</h3>
              <p className={`text-xs mt-0.5 ${muted}`}>
                Verify payment arrived in Admin official receiving account before accepting. Approved Cash-In records your 25% duty commission automatically.
              </p>
              <div className="mt-3 space-y-2.5">
                {cashInQueue.length === 0 ? (
                  <div className={`py-8 text-center text-xs ${muted}`}>No Cash-In transactions found.</div>
                ) : (
                  cashInQueue.map((tx) => (
                    <div key={tx.id} className={`rounded-xl border p-3 ${subBg}`}>
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-extrabold">{tx.userName}</span>
                            <span className="font-mono text-[11px] font-bold text-emerald-500">{phpFmt(tx.amountPhp)}</span>
                            <span className={`uppercase text-[10px] font-bold ${muted}`}>{tx.channel} · {tx.referenceCode}</span>
                            <span
                              className={`text-[10px] font-extrabold uppercase ${
                                tx.status === 'approved'
                                  ? 'text-emerald-500'
                                  : tx.status === 'rejected'
                                  ? 'text-rose-500'
                                  : 'text-amber-500'
                              }`}
                            >
                              {tx.status}
                            </span>
                          </div>
                          <div className={`mt-0.5 text-[11px] ${muted}`}>
                            Payer Ref: <strong>{tx.payerReference || '—'}</strong> · Est. 25% Comm:{' '}
                            <strong className="text-emerald-500">{phpFmt(tx.amountPhp * 0.25)}</strong>
                          </div>
                          {tx.note && <div className={`mt-0.5 text-[11px] ${muted}`}>Note: {tx.note}</div>}
                        </div>
                        {tx.status === 'pending' && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {myPermissions.canEditTransactions && (
                              <button
                                type="button"
                                onClick={() =>
                                  setEditTarget({
                                    kind: 'cash_in',
                                    tx,
                                    amount: String(tx.amountPhp),
                                    payerReference: tx.payerReference || '',
                                    note: tx.note || '',
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-bold text-amber-500 hover:bg-amber-500/25"
                              >
                                <Edit3 className="h-3 w-3" />
                                Edit
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busyId === tx.id}
                              onClick={() => void handleAcceptCashIn(tx.id, 'approved')}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Accept CI (+25%)
                            </button>
                            <button
                              type="button"
                              disabled={busyId === tx.id}
                              onClick={() => void handleAcceptCashIn(tx.id, 'rejected')}
                              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-rose-500"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* CASH-OUT QUEUE */}
          {deskTab === 'cash_out' && (
            <div className={`rounded-2xl border p-4 ${cardBg}`}>
              <h3 className="text-sm font-extrabold">User Cash-Out (CO) Requests</h3>
              <p className={`text-xs mt-0.5 ${muted}`}>
                Because all Cash-In funds go strictly to Admin&apos;s account, click <strong>Contact Admin</strong> to notify Admin for payout disbursement whenever a user requests Cash-Out.
              </p>
              <div className="mt-3 space-y-2.5">
                {cashOutQueue.length === 0 ? (
                  <div className={`py-8 text-center text-xs ${muted}`}>No Cash-Out requests found.</div>
                ) : (
                  cashOutQueue.map((w) => (
                    <div key={`${w.userId}_${w.withdrawalId}`} className={`rounded-xl border p-3 ${subBg}`}>
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-extrabold">{w.userName}</span>
                            <span className="font-mono text-[11px] font-bold text-amber-500">{phpFmt(w.amount)}</span>
                            <span className={`text-[10px] font-extrabold uppercase ${w.status === 'completed' ? 'text-emerald-500' : w.status === 'rejected' ? 'text-rose-500' : 'text-amber-500'}`}>
                              {w.status}
                            </span>
                          </div>
                          <div className={`mt-0.5 text-[11px] ${muted}`}>
                            {w.walletType} · {w.accountNumber} · Receiver: <strong>{w.receiverName}</strong>
                          </div>
                          {w.adminContactedAt && (
                            <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-sky-500">
                              <AlertTriangle className="h-3 w-3" />
                              Admin contacted by {w.adminContactedBy} ({new Date(w.adminContactedAt).toLocaleString()})
                            </div>
                          )}
                        </div>
                        {w.status === 'pending' && (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busyId === `${w.withdrawalId}_contact_admin`}
                              onClick={() => void handleCashOutAction(w, 'contact_admin')}
                              className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-sky-500"
                            >
                              <Send className="h-3 w-3" />
                              Contact Admin
                            </button>
                            {myPermissions.canEditTransactions && (
                              <button
                                type="button"
                                onClick={() =>
                                  setEditTarget({
                                    kind: 'cash_out',
                                    tx: w,
                                    amount: String(w.amount),
                                    receiverName: w.receiverName,
                                    walletType: w.walletType,
                                    accountNumber: w.accountNumber,
                                    note: w.note || '',
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-bold text-amber-500 hover:bg-amber-500/25"
                              >
                                <Edit3 className="h-3 w-3" />
                                Edit
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busyId === `${w.withdrawalId}_complete`}
                              onClick={() => void handleCashOutAction(w, 'complete')}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Accept CO
                            </button>
                            <button
                              type="button"
                              disabled={busyId === `${w.withdrawalId}_reject`}
                              onClick={() => void handleCashOutAction(w, 'reject')}
                              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-rose-500"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* PROFILE KYC QUEUE */}
          {deskTab === 'kyc' && (
            <div className={`rounded-2xl border p-4 ${cardBg}`}>
              <h3 className="text-sm font-extrabold">User File Profile & KYC Verification Queue</h3>
              <div className="mt-3 space-y-2.5">
                {kycQueue.length === 0 ? (
                  <div className={`py-8 text-center text-xs ${muted}`}>No Profile KYC submissions found.</div>
                ) : (
                  kycQueue.map((k) => (
                    <div key={k.userId} className={`rounded-xl border p-3 ${subBg}`}>
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-extrabold">{k.kycCompleteName}</span>
                            <span className={`font-mono text-[11px] ${muted}`}>{k.userPhone}</span>
                            <span
                              className={`text-[10px] font-extrabold uppercase ${
                                k.kycStatus === 'approved'
                                  ? 'text-emerald-500'
                                  : k.kycStatus === 'rejected'
                                  ? 'text-rose-500'
                                  : 'text-amber-500'
                              }`}
                            >
                              {k.kycStatus}
                            </span>
                          </div>
                          <div className={`mt-0.5 text-[11px] ${muted}`}>
                            ID Type: <strong>{k.kycValidIdType || 'Valid ID'}</strong> · Address: {k.kycAddress || '—'}
                          </div>
                        </div>
                        {k.kycStatus === 'pending' && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busyId === `kyc_${k.userId}`}
                              onClick={() => void handleKycAction(k.userId, 'approved')}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Accept Profile
                            </button>
                            <button
                              type="button"
                              disabled={busyId === `kyc_${k.userId}`}
                              onClick={() => void handleKycAction(k.userId, 'rejected')}
                              className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-rose-500"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* AGENT 25% COMMISSION TAB */}
          {deskTab === 'commissions' && (
            <div className={`rounded-2xl border p-4 ${cardBg}`}>
              <h3 className="text-sm font-extrabold">My 25% Cash-In Duty Commission Record</h3>
              <p className={`text-xs mt-0.5 ${muted}`}>
                Every Cash-In accepted during your Admin-scheduled duty earns 25% recorded commission.
              </p>
              {commissions.length === 0 ? (
                <div className={`py-8 text-center text-xs ${muted}`}>No accepted Cash-In commissions yet.</div>
              ) : (
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className={`border-b text-[11px] uppercase ${isDarkMode ? 'border-slate-800 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                        <th className="py-2 pr-3">Date</th>
                        <th className="py-2 px-3">Member</th>
                        <th className="py-2 px-3">Cash-In</th>
                        <th className="py-2 px-3">25% Commission</th>
                        <th className="py-2 pl-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${isDarkMode ? 'divide-slate-800' : 'divide-slate-200'}`}>
                      {commissions.map((c) => (
                        <tr key={c.id}>
                          <td className="py-2 pr-3 text-[11px]">{new Date(c.createdAt).toLocaleString()}</td>
                          <td className="py-2 px-3 font-semibold">{c.memberName}</td>
                          <td className="py-2 px-3 tabular-nums">{phpFmt(c.amountPhp)}</td>
                          <td className="py-2 px-3 tabular-nums font-extrabold text-emerald-500">{phpFmt(c.commissionPhp)}</td>
                          <td className="py-2 pl-3 uppercase text-[11px] font-bold">
                            <span className={c.status === 'paid' ? 'text-emerald-500' : 'text-amber-500'}>{c.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Edit Transaction Modal (Authorized Only) */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form onSubmit={handleSaveEditTransaction} className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl ${cardBg}`}>
            <div className="flex items-center justify-between border-b pb-3 border-slate-700/40">
              <h3 className="text-sm font-extrabold">
                Edit {editTarget.kind === 'cash_in' ? 'Cash-In (CI)' : 'Cash-Out (CO)'} Transaction
              </h3>
              <button type="button" onClick={() => setEditTarget(null)} className="p-1">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className={`block font-bold mb-1 ${muted}`}>Amount (PHP)</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={editTarget.amount}
                  onChange={(e) => setEditTarget({ ...editTarget, amount: e.target.value })}
                  className={`w-full rounded-xl border px-3 py-2 outline-none ${inputCls}`}
                />
              </div>
              {editTarget.kind === 'cash_in' ? (
                <div>
                  <label className={`block font-bold mb-1 ${muted}`}>Payer Reference</label>
                  <input
                    type="text"
                    value={editTarget.payerReference}
                    onChange={(e) => setEditTarget({ ...editTarget, payerReference: e.target.value })}
                    className={`w-full rounded-xl border px-3 py-2 outline-none ${inputCls}`}
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label className={`block font-bold mb-1 ${muted}`}>Receiver Name</label>
                    <input
                      type="text"
                      value={editTarget.receiverName}
                      onChange={(e) => setEditTarget({ ...editTarget, receiverName: e.target.value })}
                      className={`w-full rounded-xl border px-3 py-2 outline-none ${inputCls}`}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={`block font-bold mb-1 ${muted}`}>Wallet / Bank</label>
                      <input
                        type="text"
                        value={editTarget.walletType}
                        onChange={(e) => setEditTarget({ ...editTarget, walletType: e.target.value })}
                        className={`w-full rounded-xl border px-3 py-2 outline-none ${inputCls}`}
                      />
                    </div>
                    <div>
                      <label className={`block font-bold mb-1 ${muted}`}>Account Number</label>
                      <input
                        type="text"
                        value={editTarget.accountNumber}
                        onChange={(e) => setEditTarget({ ...editTarget, accountNumber: e.target.value })}
                        className={`w-full rounded-xl border px-3 py-2 outline-none ${inputCls}`}
                      />
                    </div>
                  </div>
                </>
              )}
              <div>
                <label className={`block font-bold mb-1 ${muted}`}>Edit Note</label>
                <input
                  type="text"
                  value={editTarget.note}
                  onChange={(e) => setEditTarget({ ...editTarget, note: e.target.value })}
                  placeholder="Reason for adjustment..."
                  className={`w-full rounded-xl border px-3 py-2 outline-none ${inputCls}`}
                />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === 'save_edit_tx'}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
              >
                {busyId === 'save_edit_tx' ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
