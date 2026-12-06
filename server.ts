import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'crypto';
import os from 'os';
import path from 'path';
import fs from 'fs';
import { Readable } from 'stream';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
import type WebPushType from 'web-push';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const require = createRequire(import.meta.url);
const webpush = require('web-push') as typeof WebPushType;
import { getLivePcsoResults } from './src/server/pcsoLottoService.ts';
import {
  ChoyStore,
  ALLOWED_CHAT_ROOMS,
  normalizeUserNewsfeed,
  normalizePostNewsfeed,
  normalizeAnnouncementTarget,
  normalizeAnnouncementBadge,
  normalizeAnnouncementTone,
  signSessionToken,
  verifySessionToken,
  hashPin,
  verifyPin,
  timingSafeStringEqual,
  normalizePhone,
  sanitizeMediaUrl,
  sanitizeWebsiteUrl,
  sanitizePaymentTerminalConfig,
  clampNum,
  decryptSensitiveField,
  type StoredUser,
  type NewsfeedChannel,
  type StoredAnnouncement,
  type StoredChatGroup,
  type WalletTxItem,
  type StoredChoyStoreItem,
  type StoredChoyStoreOrder,
  type ChoyStoreCategory,
  type ChoyStoreFulfillmentKind,
  type ChoyStoreImageKey,
  REFERRAL_MILESTONES,
  type StoredReferralAchievementState,
  type StoredReferralRecord,
  type StoredAchievementRecord,
  type StoredCrownCoupon,
  type PaymentTerminalChannelId,
  type PaymentTerminalPurpose,
  type StoredPaymentTerminalTx,
  type StoredMusicTrack,
  type StoredLongVideo,
  type StoredInvestProduct,
  type StoredUserInvestment,
  type StoredPrivateKycAsset,
  type StoredBlogPost,
  type StoredUserDiary,
  type StoredDiaryFileItem,
  type StoredAppStarRating,
  type StoredProfileNote,
  type StoredAdminCsvDiaryEntry,
  type StoredAgentProfile,
  type StoredChatAngpao,
  type StoredChatSplitBill,
  type MessageReplyRef,
  type StoredPinnedRoomMessage,
  type StoredUserNotification,
  type StoredAgentCommissionRecord,
  type StoredAgentCashOutAlert,
  type StoredUserDashboard,
} from './src/server/choyStore.ts';
import {
  getSupabaseStorageStatus,
  getSupabasePrivateKycStatus,
  getSanitizedPrivateKycBucket,
  normalizeMediaMime,
  uploadToSupabaseStorage,
  uploadToSupabasePrivateKycBucket,
  downloadFromSupabasePrivateKycBucket,
  type PrivateKycSubfolder,
} from './src/server/supabaseStorage.ts';
import {
  deleteDiaryFileFromR2,
  fetchDiaryFileFromR2,
  fetchR2MediaStream,
  getR2DiaryBucket,
  getR2StorageStatus,
  getR2VaultBackupStatus,
  inferMediaContentTypeFromPath,
  isR2DiaryConfigured,
  isR2VaultAuthSuspended,
  isR2VaultConfigured,
  loadEncryptedDiaryFromR2,
  loadEncryptedVaultFromR2,
  resolveDiaryFileSpec,
  rewriteBrokenR2MediaUrl,
  runR2Diagnostic,
  saveEncryptedDiaryToR2,
  saveEncryptedVaultToR2,
  uploadDiaryFileToR2,
  uploadToR2Storage,
} from './src/server/r2Storage.ts';

dotenv.config();
if (fs.existsSync('/etc/secrets/.env')) {
  dotenv.config({ path: '/etc/secrets/.env', override: false });
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const store = new ChoyStore();
interface SseClient {
  res: Response;
  userId: string;
  userName: string;
  role: 'admin' | 'member';
}

const DEFAULT_PROFILE_ICON = '/assets/aistudio/image_20261121_145253_f477cbfa.webp';

function getSafePushIcon(avatar?: string): string {
  const clean = typeof avatar === 'string' ? avatar.trim() : '';
  if (clean && (clean.startsWith('https://') || clean.startsWith('/assets/'))) {
    return clean;
  }
  return DEFAULT_PROFILE_ICON;
}

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
const sseClients = new Set<SseClient>();
const userLastSeenMap = new Map<string, number>();

function getChannelsForNewsfeed(nf?: string): Set<'a' | 'b' | 'c'> {
  const v = (nf || '').trim().toLowerCase();
  if (v === 'feed_b') return new Set(['b']);
  if (v === 'feed_c') return new Set(['c']);
  if (v === 'feed_bc') return new Set(['b', 'c']);
  if (v === 'both') return new Set(['a', 'b', 'c']);
  return new Set(['a']);
}

function hasNewsfeedOverlap(nfA?: string, nfB?: string): boolean {
  const setA = getChannelsForNewsfeed(nfA);
  const setB = getChannelsForNewsfeed(nfB);
  for (const ch of setA) {
    if (setB.has(ch)) return true;
  }
  return false;
}

function canViewerSeeUser(
  viewer: { id: string; role: 'admin' | 'member'; newsfeed?: string },
  candidate: { id: string; role: 'admin' | 'member'; newsfeed?: string }
): boolean {
  if (viewer.role === 'admin') return true;
  if (candidate.id === viewer.id) return true;
  if (candidate.role === 'admin') return true;
  return hasNewsfeedOverlap(normalizeUserNewsfeed(viewer.newsfeed), normalizeUserNewsfeed(candidate.newsfeed));
}

function canViewerSeePost(
  viewer: { id: string; role: 'admin' | 'member'; newsfeed?: string },
  post: { authorId: string; newsfeed?: string }
): boolean {
  if (viewer.role === 'admin') return true;
  if (post.authorId === viewer.id) return true;
  if ((post.newsfeed || '').trim().toLowerCase() === 'both') return true;
  return hasNewsfeedOverlap(normalizeUserNewsfeed(viewer.newsfeed), normalizePostNewsfeed(post.newsfeed));
}

function canViewerSeeAnnouncement(
  viewer: { role: 'admin' | 'member'; newsfeed?: string },
  ann: StoredAnnouncement
): boolean {
  if (viewer.role === 'admin') return true;
  if (!ann.active) return false;
  if (ann.target === 'all') return true;
  return hasNewsfeedOverlap(normalizeUserNewsfeed(viewer.newsfeed), normalizeAnnouncementTarget(ann.target));
}

function verifyCookieCsrf(req: AuthedRequest): boolean {
  const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
  if (hasBearer) return true;
  const origin = req.headers.origin;
  const expectedHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
  const hasRequestedWith = req.headers['x-requested-with'] === 'XMLHttpRequest';
  let originMatches = false;
  if (typeof origin === 'string' && expectedHost) {
    try {
      originMatches = new URL(origin).host === expectedHost;
    } catch {
      originMatches = false;
    }
  }
  return originMatches || hasRequestedWith;
}

let vapidReadyPromise: Promise<string> | null = null;
async function ensureWebPushConfigured(): Promise<string> {
  if (!vapidReadyPromise) {
    vapidReadyPromise = (async () => {
      const keys = await store.getOrCreateVapidKeys(() => webpush.generateVAPIDKeys());
      const subject = (process.env.VAPID_SUBJECT || 'mailto:choyjiez07@gmail.com').trim();
      webpush.setVapidDetails(subject, keys.publicKey, keys.privateKey);
      return keys.publicKey;
    })().catch((err) => {
      vapidReadyPromise = null;
      throw err;
    });
  }
  return vapidReadyPromise;
}

async function sendWebPushToTarget(
  targetName: string,
  excludeUserId: string,
  payload: Record<string, unknown>,
  urgency: 'normal' | 'high' = 'normal',
  targetUserIds?: string[]
): Promise<number> {
  try {
    await ensureWebPushConfigured();
    const subs =
      Array.isArray(targetUserIds) && targetUserIds.length > 0
        ? await store.listPushSubscriptionsForUserIds(targetUserIds, excludeUserId)
        : await store.listPushSubscriptionsForTarget(targetName, excludeUserId);
    if (subs.length === 0) return 0;

    const body = JSON.stringify(payload);
    const ttl = urgency === 'high' ? 90 : 86400; // 24h TTL for messages so turning mobile data ON delivers queued alerts
    let sent = 0;

    await Promise.allSettled(
      subs.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
            },
            body,
            { TTL: ttl, urgency }
          );
          sent += 1;
        } catch (err: unknown) {
          const statusCode =
            typeof err === 'object' && err !== null && 'statusCode' in err
              ? Number((err as { statusCode?: number }).statusCode)
              : 0;
          if (statusCode === 404 || statusCode === 410) {
            await store.removePushSubscription(sub.endpoint).catch(() => {});
          }
        }
      })
    );
    return sent;
  } catch (err) {
    console.warn('[WebPush] Dispatch skipped:', err instanceof Error ? err.message : err);
    return 0;
  }
}

async function sendWebPushToUser(
  userId: string,
  payload: Record<string, unknown>,
  urgency: 'normal' | 'high' = 'normal'
): Promise<{ deliveredCount: number; subscriptionCount: number }> {
  try {
    await ensureWebPushConfigured();
    const subs = await store.listPushSubscriptionsForUserIds([userId], '');
    if (subs.length === 0) {
      return { deliveredCount: 0, subscriptionCount: 0 };
    }

    const body = JSON.stringify(payload);
    const ttl = urgency === 'high' ? 300 : 86400;
    let deliveredCount = 0;

    await Promise.allSettled(
      subs.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
            },
            body,
            { TTL: ttl, urgency }
          );
          deliveredCount += 1;
        } catch (err: unknown) {
          const statusCode =
            typeof err === 'object' && err !== null && 'statusCode' in err
              ? Number((err as { statusCode?: number }).statusCode)
              : 0;
          if (statusCode === 404 || statusCode === 410) {
            await store.removePushSubscription(sub.endpoint).catch(() => {});
          }
        }
      })
    );

    return { deliveredCount, subscriptionCount: subs.length };
  } catch (err) {
    console.warn('[WebPush] User push dispatch skipped:', err instanceof Error ? err.message : err);
    return { deliveredCount: 0, subscriptionCount: 0 };
  }
}

const LOAN_DAY_MS = 24 * 60 * 60 * 1000;
const testLoanPushCooldownByUser = new Map<string, number>();

function formatPhpForPush(val: number): string {
  return `₱${Number(val || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function describeLoanDueCountdownServer(daysUntilDue: number): string {
  if (daysUntilDue < -1) return `Overdue by ${Math.abs(daysUntilDue)} days`;
  if (daysUntilDue === -1) return 'Overdue by 1 day';
  if (daysUntilDue === 0) return 'Due today';
  if (daysUntilDue === 1) return 'Due tomorrow';
  return `Due in ${daysUntilDue} days`;
}

let loanDuePushSweepRunning = false;

async function runAutomatedLoanDuePushSweep(targetUserId?: string): Promise<{
  checkedLoans: number;
  sentCount: number;
}> {
  if (!targetUserId && loanDuePushSweepRunning) {
    return { checkedLoans: 0, sentCount: 0 };
  }
  if (!targetUserId) {
    loanDuePushSweepRunning = true;
  }

  try {
    const [allApps, allPayments] = await Promise.all([
      store.listLoanApplications(),
      store.listLoanPayments(),
    ]);

    const activeApps = allApps.filter(
      (loan) =>
        (loan.status === 'approved' || loan.status === 'disbursed') &&
        (!targetUserId || loan.userId === targetUserId)
    );
    if (activeApps.length === 0) {
      return { checkedLoans: 0, sentCount: 0 };
    }

    const verifiedPaidByLoan = new Map<string, { total: number; interest: number }>();
    for (const payment of allPayments) {
      if (payment.status !== 'verified') continue;
      const prev = verifiedPaidByLoan.get(payment.loanId) || { total: 0, interest: 0 };
      prev.total += Number(payment.amountPhp || 0);
      prev.interest += Number(payment.interestPaidPhp || 0);
      verifiedPaidByLoan.set(payment.loanId, prev);
    }

    const loansByUser = new Map<string, typeof activeApps>();
    for (const loan of activeApps) {
      const list = loansByUser.get(loan.userId) || [];
      list.push(loan);
      loansByUser.set(loan.userId, list);
    }

    const nowMs = Date.now();
    let checkedLoans = 0;
    let sentCount = 0;

    for (const [userId, userLoans] of loansByUser.entries()) {
      const dash = await store.getUserDashboard(userId);
      const prefs = dash.loanReminderPrefs;
      if (!prefs || !prefs.enabled || !prefs.pushEnabled) continue;

      const leadDays = Math.min(14, Math.max(1, Number(prefs.leadDays) || 3));
      const repeatMs = Math.max(1, Number(prefs.repeatIntervalHours) || 24) * 60 * 60 * 1000;
      const nextSentMap: Record<string, number> = { ...(prefs.lastPushSentByLoan || {}) };
      let updatedUserPrefs = false;

      for (const loan of userLoans) {
        checkedLoans += 1;
        const paid = verifiedPaidByLoan.get(loan.id) || { total: 0, interest: 0 };
        const remainingBalance = Math.max(0, Number((loan.totalPayablePhp - paid.total).toFixed(2)));
        const remainingInterest = Math.max(0, Number((loan.totalInterestPhp - paid.interest).toFixed(2)));
        if (remainingBalance <= 0) continue;

        const createdMs = new Date(loan.createdAt).getTime();
        const baseMs = Number.isFinite(createdMs) ? createdMs : nowMs;
        const termDays = Math.max(1, Number(loan.termDays) || 30);
        const dueMs = baseMs + termDays * LOAN_DAY_MS;
        const daysUntilDue = Math.ceil((dueMs - nowMs) / LOAN_DAY_MS);

        if (daysUntilDue > leadDays) continue;

        const lastSentMs = Number(nextSentMap[loan.id] || 0);
        if (nowMs - lastSentMs < repeatMs) continue;

        const loanCode = loan.id.slice(-6).toUpperCase();
        const dueLabel = new Date(dueMs).toLocaleDateString('en-PH', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
        const countdown = describeLoanDueCountdownServer(daysUntilDue);
        const isOverdue = daysUntilDue < 0;

        const title = isOverdue
          ? `Choy Loan Overdue · #${loanCode}`
          : `Loan Due Reminder · #${loanCode} (${countdown})`;
        const body = `Remaining balance: ${formatPhpForPush(remainingBalance)} (incl. ${formatPhpForPush(
          remainingInterest
        )} interest). Due ${dueLabel}. Open Choy Loan to record your repayment.`;

        const result = await sendWebPushToUser(
          userId,
          {
            kind: 'loan_due',
            title,
            body,
            loanId: loan.id,
            tag: `choy-loan-due-${loan.id}`,
            url: `/?openLoan=history&loanId=${encodeURIComponent(loan.id)}`,
          },
          isOverdue || daysUntilDue <= 1 ? 'high' : 'normal'
        );

        if (result.deliveredCount > 0) {
          nextSentMap[loan.id] = nowMs;
          updatedUserPrefs = true;
          sentCount += 1;
        }
      }

      if (updatedUserPrefs) {
        dash.loanReminderPrefs = {
          ...prefs,
          lastPushSentByLoan: nextSentMap,
          updatedAt: new Date(nowMs).toISOString(),
        };
        await store.saveUserDashboard(dash);
      }
    }

    return { checkedLoans, sentCount };
  } catch (err) {
    console.warn('[LoanPushScheduler] Sweep failed:', err instanceof Error ? err.message : err);
    return { checkedLoans: 0, sentCount: 0 };
  } finally {
    if (!targetUserId) {
      loanDuePushSweepRunning = false;
    }
  }
}

interface QueuedRtcSignal {
  seq: number;
  signalId: string;
  targetNameLower: string;
  targetUserId?: string;
  targetMemberIds?: string[];
  senderUserId: string;
  createdAtMs: number;
  payload: Record<string, unknown>;
}

const rtcSignalQueue: QueuedRtcSignal[] = [];
let rtcSignalSeq = 0;

interface ActiveGroupCallRoom {
  callId: string;
  roomId: string;
  groupName: string;
  hostUserId: string;
  hostUserName: string;
  startedAtMs: number;
  participants: Map<string, { userId: string; userName: string; lastSeenMs: number }>;
}

const activeGroupCallsMap = new Map<string, ActiveGroupCallRoom>();

function pruneActiveGroupCalls(now = Date.now()) {
  const maxParticipantIdleMs = 2 * 60 * 60 * 1000; // 2h safety cap
  for (const [roomKey, roomCall] of activeGroupCallsMap.entries()) {
    for (const [uid, p] of roomCall.participants.entries()) {
      if (now - p.lastSeenMs > maxParticipantIdleMs) {
        roomCall.participants.delete(uid);
      }
    }
    if (roomCall.participants.size === 0 || now - roomCall.startedAtMs > 6 * 60 * 60 * 1000) {
      activeGroupCallsMap.delete(roomKey);
    }
  }
}

function getActiveGroupCallsSnapshot(now = Date.now()) {
  pruneActiveGroupCalls(now);
  return Array.from(activeGroupCallsMap.values()).map((c) => ({
    callId: c.callId,
    roomId: c.roomId,
    groupName: c.groupName,
    hostUserId: c.hostUserId,
    hostUserName: c.hostUserName,
    startedAtMs: c.startedAtMs,
    participantIds: Array.from(c.participants.keys()),
    participantNames: Array.from(c.participants.values()).map((p) => p.userName),
    participantCount: c.participants.size,
  }));
}

function pruneRtcQueue(now = Date.now()) {
  const cutoff = now - 90_000;
  while (rtcSignalQueue.length > 0 && rtcSignalQueue[0].createdAtMs < cutoff) {
    rtcSignalQueue.shift();
  }
  if (rtcSignalQueue.length > 500) {
    rtcSignalQueue.splice(0, rtcSignalQueue.length - 500);
  }
}

function touchUserPresence(userName: string) {
  const key = userName.trim().toLowerCase();
  if (key) {
    userLastSeenMap.set(key, Date.now());
  }
}

function getOnlineUserNames(now = Date.now()): string[] {
  const online = new Set<string>();
  for (const client of sseClients) {
    const key = client.userName.trim().toLowerCase();
    if (key) online.add(key);
  }
  for (const [key, lastSeen] of userLastSeenMap.entries()) {
    if (now - lastSeen <= 20_000) {
      online.add(key);
    }
  }
  return Array.from(online);
}

let r2VaultBackupTimer: ReturnType<typeof setTimeout> | null = null;
let r2VaultBackupInFlight = false;
let r2VaultLastAutoSavedAt: string | null = null;

function scheduleR2VaultAutoBackup(reason: string) {
  if (!isR2VaultConfigured() || isR2VaultAuthSuspended()) return;
  if (r2VaultBackupTimer) {
    clearTimeout(r2VaultBackupTimer);
  }
  r2VaultBackupTimer = setTimeout(async () => {
    r2VaultBackupTimer = null;
    if (r2VaultBackupInFlight || isR2VaultAuthSuspended()) return;
    r2VaultBackupInFlight = true;
    try {
      const snapshot = await store.exportCloudBackup();
      const saved = await saveEncryptedVaultToR2(snapshot);
      r2VaultLastAutoSavedAt = saved.savedAt;
      console.log(
        `[R2Vault] Auto-backed up ${snapshot.users.length} account(s) to encrypted R2 vault (${reason}, ${saved.sizeBytes} bytes).`
      );
    } catch (err: unknown) {
      if (!isR2VaultAuthSuspended()) {
        console.warn('[R2Vault] Auto-backup skipped/failed:', err instanceof Error ? err.message : err);
      }
    } finally {
      r2VaultBackupInFlight = false;
    }
  }, 2500);
}

const typingByRoom = new Map<string, Map<string, { userId: string; userName: string; expiresAt: number }>>();

const R2_VAULT_AUTO_TOPICS = new Set(['users', 'settings', 'ledger', 'knowledge', 'announcements', 'newsfeed_config', 'groups', 'marketplace']);

function broadcastSync(topic: string) {
  const payload = `event: sync\ndata: ${JSON.stringify({ topic, ts: Date.now() })}\n\n`;
  for (const client of sseClients) {
    try {
      client.res.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
  if (R2_VAULT_AUTO_TOPICS.has(topic)) {
    scheduleR2VaultAutoBackup(topic);
  }
}

function broadcastGpsToAdmins(userId: string) {
  const payload = `event: gps\ndata: ${JSON.stringify({ userId, ts: Date.now() })}\n\n`;
  for (const client of sseClients) {
    if (client.role !== 'admin') continue;
    try {
      client.res.write(payload);
    } catch {
      sseClients.delete(client);
    }
  }
}

function sendRtcSignal(
  targetName: string,
  senderUserId: string,
  eventPayload: Record<string, unknown>,
  options?: {
    targetUserId?: string;
    targetMemberIds?: string[];
  }
): { delivered: number; targetOnline: boolean; signalId: string; seq: number } {
  const now = Date.now();
  pruneRtcQueue(now);
  rtcSignalSeq += 1;
  const seq = rtcSignalSeq;
  const signalId = `sig_${seq}_${now}`;
  const enrichedPayload: Record<string, unknown> = {
    ...eventPayload,
    signalId,
    seq,
  };

  const normalizedTarget = targetName.trim().toLowerCase();
  const targetUserId = options?.targetUserId?.trim() || undefined;
  const targetMemberIds =
    Array.isArray(options?.targetMemberIds) && options.targetMemberIds.length > 0
      ? Array.from(new Set(options.targetMemberIds.map((id) => id.trim()).filter(Boolean)))
      : undefined;
  const targetMemberIdSet = targetMemberIds ? new Set(targetMemberIds) : null;
  const isBroadcastAll = !targetUserId && !targetMemberIdSet && (normalizedTarget === 'vip group' || normalizedTarget === '');

  rtcSignalQueue.push({
    seq,
    signalId,
    targetNameLower: isBroadcastAll ? 'vip group' : normalizedTarget,
    targetUserId,
    targetMemberIds,
    senderUserId,
    createdAtMs: now,
    payload: enrichedPayload,
  });

  const payload = `event: rtc\ndata: ${JSON.stringify(enrichedPayload)}\n\n`;
  let delivered = 0;

  for (const client of sseClients) {
    if (client.userId === senderUserId) continue;
    let isMatch = false;
    if (targetUserId) {
      isMatch = client.userId === targetUserId;
    } else if (targetMemberIdSet) {
      isMatch = targetMemberIdSet.has(client.userId);
    } else {
      isMatch = isBroadcastAll || client.userName.trim().toLowerCase() === normalizedTarget;
    }
    if (!isMatch) continue;
    try {
      client.res.write(payload);
      delivered += 1;
    } catch {
      sseClients.delete(client);
    }
  }

  let targetOnline = delivered > 0;
  if (!targetOnline) {
    if (isBroadcastAll || targetMemberIdSet) {
      for (const [, lastSeen] of userLastSeenMap.entries()) {
        if (now - lastSeen <= 15_000) {
          targetOnline = true;
          break;
        }
      }
    } else {
      const lastSeen = userLastSeenMap.get(normalizedTarget) || 0;
      targetOnline = now - lastSeen <= 15_000;
    }
  }

  return { delivered, targetOnline, signalId, seq };
}

const SESSION_COOKIE_NAME = 'choy_session';

function readSessionCookie(req: Request): string {
  const raw = req.headers.cookie || '';
  if (!raw) return '';
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === SESSION_COOKIE_NAME) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return '';
}

function setSessionCookie(req: Request, res: Response, token: string) {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production';
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
    `Max-Age=${60 * 60 * 24 * 7}`,
  ];
  if (isHttps) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(req: Request, res: Response) {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production';
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
    'Max-Age=0',
  ];
  if (isHttps) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function stripOuterQuotes(val: string): string {
  const t = val.replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '').trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1).trim();
  }
  return t;
}

interface AuthedRequest extends Request {
  choyUser?: StoredUser;
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const token = bearerToken || readSessionCookie(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const session = verifySessionToken(token);
  if (!session) {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
  try {
    const user = await store.getUserById(session.uid);
    if (!user) {
      return res.status(401).json({ error: 'Account not found' });
    }
    req.choyUser = user;
    next();
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Session lookup failed' });
  }
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.choyUser || req.choyUser.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
}

const app = express();
app.set('trust proxy', 1);
app.use(
  express.json({
    limit: '15mb',
    verify: (req, _res, buf) => {
      (req as Request & { rawBody?: Buffer }).rawBody = buf;
    },
  })
);
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

// Health check endpoint (immediate 200 response for AI Studio / Cloud / Docker hosting)
app.get('/api/health', (_req, res) => {
  const hostEnv = process.env.SPACE_ID
    ? 'huggingface'
    : process.env.RENDER
    ? 'render'
    : process.env.K_SERVICE
    ? 'cloud-run'
    : 'ai-studio';
  res.status(200).json({
    status: 'ok',
    host: hostEnv,
    storageMode: store.storageMode,
    storageStatus: store.storageStatus,
    timestamp: new Date().toISOString(),
  });
});

// ---- CHOY CHAT AUTH & CROSS-DEVICE SYNC API ----
app.get('/api/auth/status', async (_req, res) => {
  await store.ready();
  const hasAdmin = await store.hasAnyAdmin();
  res.json({
    needsAdminSetup: !hasAdmin,
    storageMode: store.storageMode,
    storageStatus: store.storageStatus,
  });
});

app.get('/api/admin/env-status', requireAuth, requireAdmin, async (_req, res) => {
  await store.ready();
  const mediaStorage = getSupabaseStorageStatus();
  const r2Storage = getR2StorageStatus();
  const mediaStorageMode =
    r2Storage.configured && mediaStorage.configured
      ? 'r2+supabase'
      : r2Storage.configured
      ? 'r2'
      : mediaStorage.configured
      ? 'supabase'
      : 'inline';
  res.json({
    storageMode: store.storageMode,
    connectionPool: store.getPoolStats(),
    mediaStorageMode,
    r2Storage: {
      configured: r2Storage.configured,
      bucket: r2Storage.bucket,
      hasAccountId: r2Storage.hasAccountId,
      hasAccessKeyId: r2Storage.hasAccessKeyId,
      hasSecretAccessKey: r2Storage.hasSecretAccessKey,
      hasPublicUrl: r2Storage.hasPublicUrl,
      publicUrlOrigin: r2Storage.publicUrlOrigin,
    },
    defaults: {
      APP_URL: (process.env.APP_URL || 'https://choychat.onrender.com').trim(),
      ADMIN_PHONE: (process.env.ADMIN_PHONE || '09361223978').trim(),
      SUPABASE_URL: (process.env.SUPABASE_URL || '').trim(),
      SUPABASE_BUCKET: mediaStorage.bucket,
      R2_BUCKET: r2Storage.bucket,
    },
    configured: {
      DATABASE_URL: Boolean((process.env.DATABASE_URL || '').trim()),
      DATABASE_POOL_URL: Boolean((process.env.DATABASE_POOL_URL || '').trim()),
      ADMIN_PHONE: Boolean((process.env.ADMIN_PHONE || '').trim()),
      ADMIN_PIN: Boolean((process.env.ADMIN_PIN || '').trim()),
      APP_URL: Boolean((process.env.APP_URL || 'https://choychat.onrender.com').trim()),
      GEMINI_API_KEY: Boolean((process.env.GEMINI_API_KEY || '').trim()),
      R2_ACCOUNT_ID: r2Storage.hasAccountId,
      R2_ACCESS_KEY_ID: r2Storage.hasAccessKeyId,
      R2_SECRET_ACCESS_KEY: r2Storage.hasSecretAccessKey,
      R2_BUCKET: Boolean(r2Storage.bucket),
      R2_PUBLIC_URL: r2Storage.hasPublicUrl,
      GITHUB_CLIENT_ID: Boolean((process.env.GITHUB_CLIENT_ID || process.env.OAUTH_CLIENT_ID || '').trim()),
      GITHUB_CLIENT_SECRET: Boolean((process.env.GITHUB_CLIENT_SECRET || process.env.OAUTH_CLIENT_SECRET || '').trim()),
      GITHUB_TOKEN: Boolean((process.env.GITHUB_TOKEN || '').trim()),
      SUPABASE_URL: mediaStorage.hasUrl,
      SUPABASE_ANON_KEY: Boolean((process.env.SUPABASE_ANON_KEY || '').trim()),
      SUPABASE_SERVICE_ROLE_KEY: mediaStorage.hasServiceKey,
      SUPABASE_BUCKET: Boolean(mediaStorage.bucket),
    },
  });
});

// ---- ADMIN CLOUDFLARE R2 BUCKET DIAGNOSTIC ENDPOINT ----
app.post('/api/admin/r2-diagnostic', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    // CSRF protection when authenticated via session cookie
    const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
    if (!hasBearer) {
      const origin = req.headers.origin;
      const expectedHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
      const hasRequestedWith = req.headers['x-requested-with'] === 'XMLHttpRequest';
      let originMatches = false;
      if (typeof origin === 'string' && expectedHost) {
        try {
          originMatches = new URL(origin).host === expectedHost;
        } catch {
          originMatches = false;
        }
      }
      if (!originMatches && !hasRequestedWith) {
        return res.status(403).json({ error: 'Cross-origin diagnostic blocked' });
      }
    }

    const report = await runR2Diagnostic();
    return res.json(report);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'R2 diagnostic failed';
    return res.status(500).json({ error: message });
  }
});

// ---- SAME-ORIGIN CLOUDFLARE R2 MEDIA STREAMING (206 PARTIAL CONTENT RANGE SUPPORT) ----
app.get('/api/media/r2/:folder/:ym/:filename', async (req: Request, res: Response) => {
  try {
    const folder = String(req.params.folder || '');
    const ym = String(req.params.ym || '');
    const filename = String(req.params.filename || '');
    const objectPath = `${folder}/${ym}/${filename}`;

    const upstream = await fetchR2MediaStream(objectPath, req.headers.range);
    if (!upstream) {
      return res.status(404).json({ error: 'Media file not found' });
    }
    if (!upstream.ok && upstream.status !== 206) {
      return res.status(upstream.status === 404 ? 404 : 502).json({
        error: `Media stream error (HTTP ${upstream.status})`,
      });
    }

    const upstreamCt = upstream.headers.get('content-type');
    const contentType =
      upstreamCt && upstreamCt !== 'application/octet-stream' && upstreamCt !== 'video/quicktime'
        ? upstreamCt
        : inferMediaContentTypeFromPath(objectPath);

    res.status(upstream.status);
    res.setHeader('Content-Type', contentType);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    const contentLength = upstream.headers.get('content-length');
    if (contentLength) res.setHeader('Content-Length', contentLength);
    const contentRange = upstream.headers.get('content-range');
    if (contentRange) res.setHeader('Content-Range', contentRange);
    const etag = upstream.headers.get('etag');
    if (etag) res.setHeader('ETag', etag);

    if (!upstream.body) {
      return res.end();
    }
    const nodeStream = Readable.fromWeb(upstream.body as unknown as Parameters<typeof Readable.fromWeb>[0]);
    nodeStream.on('error', () => {
      if (!res.headersSent) {
        res.status(502).end();
      } else {
        res.end();
      }
    });
    req.on('close', () => {
      nodeStream.destroy();
    });
    nodeStream.pipe(res);
  } catch (err: unknown) {
    if (!res.headersSent) {
      return res.status(502).json({ error: err instanceof Error ? err.message : 'Failed to stream media' });
    }
    res.end();
  }
});

// ---- LOCAL DISK MEDIA STORAGE (CHUNKED UP TO 500MB FOR 25-30+ MIN VIDEOS & MP3s + HTTP 206 RANGE STREAMING) ----
const LOCAL_MEDIA_ROOT = path.resolve(process.cwd(), '.choychat-media');
const LOCAL_MEDIA_TMP_ROOT = path.resolve(LOCAL_MEDIA_ROOT, '.tmp');
const ALLOWED_LOCAL_MEDIA_FOLDERS = new Set([
  'posts',
  'messages',
  'voice',
  'avatars',
  'music',
  'videos',
  'kyc',
  'marketplace',
  'receipts',
]);

const MAX_VIDEO_UPLOAD_BYTES = 500 * 1024 * 1024; // 500 MB (25-30+ minute videos)
const MAX_AUDIO_UPLOAD_BYTES = 60 * 1024 * 1024;  // 60 MB (MP3/audio)
const MAX_IMAGE_UPLOAD_BYTES = 20 * 1024 * 1024;  // 20 MB

function resolveMediaExtAndKind(
  mimeType: string,
  originalFileName?: string
): { ext: string; mediaType: 'image' | 'video' | 'audio'; maxBytes: number } | null {
  const mime = normalizeMediaMime(mimeType || '').toLowerCase();
  const extFromName = (originalFileName || '').split('.').pop()?.toLowerCase() || '';

  if (mime.startsWith('video/') || ['mp4', 'webm', 'mov', 'm4v', 'mkv', '3gp', 'ogv'].includes(extFromName)) {
    const extMap: Record<string, string> = {
      'video/mp4': 'mp4',
      'video/webm': 'webm',
      'video/quicktime': 'mp4',
      'video/x-m4v': 'm4v',
      'video/x-matroska': 'mkv',
      'video/3gpp': '3gp',
      'video/ogg': 'ogv',
    };
    const safeExt =
      ['mp4', 'webm', 'mov', 'm4v', 'mkv', '3gp', 'ogv'].includes(extFromName)
        ? extFromName
        : extMap[mime] || 'mp4';
    return { ext: safeExt, mediaType: 'video', maxBytes: MAX_VIDEO_UPLOAD_BYTES };
  }

  if (mime.startsWith('audio/') || ['mp3', 'm4a', 'wav', 'ogg', 'aac', 'flac'].includes(extFromName)) {
    const extMap: Record<string, string> = {
      'audio/mpeg': 'mp3',
      'audio/mp3': 'mp3',
      'audio/mp4': 'm4a',
      'audio/x-m4a': 'm4a',
      'audio/wav': 'wav',
      'audio/x-wav': 'wav',
      'audio/ogg': 'ogg',
      'audio/aac': 'aac',
      'audio/flac': 'flac',
    };
    const safeExt =
      ['mp3', 'm4a', 'wav', 'ogg', 'aac', 'flac'].includes(extFromName)
        ? extFromName
        : extMap[mime] || 'mp3';
    return { ext: safeExt, mediaType: 'audio', maxBytes: MAX_AUDIO_UPLOAD_BYTES };
  }

  if (mime.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(extFromName)) {
    const extMap: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/gif': 'gif',
    };
    const safeExt =
      ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(extFromName)
        ? extFromName === 'jpeg'
          ? 'jpg'
          : extFromName
        : extMap[mime] || 'jpg';
    return { ext: safeExt, mediaType: 'image', maxBytes: MAX_IMAGE_UPLOAD_BYTES };
  }

  return null;
}

function sanitizeLocalFolder(raw: unknown): string {
  const clean = String(raw || 'posts').trim().toLowerCase();
  return ALLOWED_LOCAL_MEDIA_FOLDERS.has(clean) ? clean : 'posts';
}

function resolveConfinedLocalMediaPath(folder: string, filename: string): string | null {
  if (!ALLOWED_LOCAL_MEDIA_FOLDERS.has(folder)) return null;
  if (!/^[a-zA-Z0-9._-]{1,120}$/.test(filename) || filename.includes('..')) return null;
  const resolved = path.resolve(LOCAL_MEDIA_ROOT, folder, filename);
  if (!resolved.startsWith(LOCAL_MEDIA_ROOT + path.sep)) return null;
  return resolved;
}

function sanitizeDownloadFileName(raw: unknown, fallback: string): string {
  const cleaned = String(raw || '')
    .replace(/[\r\n"\\/:*?<>|]/g, '_')
    .replace(/[^a-zA-Z0-9 ._-]/g, '')
    .trim()
    .slice(0, 100);
  return cleaned || fallback;
}

interface ChunkedUploadSession {
  uploadId: string;
  userId: string;
  folder: string;
  ext: string;
  mediaType: 'image' | 'video' | 'audio';
  totalSize: number;
  receivedBytes: number;
  tmpPath: string;
  createdAtMs: number;
}

const activeChunkedUploads = new Map<string, ChunkedUploadSession>();

function cleanupExpiredChunkedUploads() {
  const cutoff = Date.now() - 30 * 60 * 1000;
  for (const [id, sess] of activeChunkedUploads.entries()) {
    if (sess.createdAtMs < cutoff) {
      activeChunkedUploads.delete(id);
      void fs.promises.unlink(sess.tmpPath).catch(() => {});
    }
  }
}

app.get('/api/media/local/:folder/:filename', async (req: Request, res: Response) => {
  try {
    const folder = String(req.params.folder || '').trim().toLowerCase();
    // STRICT SECURITY RULE: Valid IDs & Real Profile Pictures are PRIVATE — never readable via public media URLs
    if (folder === 'kyc' || folder === 'private_kyc' || folder === 'valid-ids' || folder === 'real-avatars') {
      return res.status(403).json({
        error: 'Access denied. Valid IDs and private profile photos are restricted to Admin review only.',
      });
    }
    const filename = String(req.params.filename || '').trim();
    const fullPath = resolveConfinedLocalMediaPath(folder, filename);
    if (!fullPath) {
      return res.status(400).json({ error: 'Invalid media path' });
    }

    let stat: fs.Stats;
    try {
      stat = await fs.promises.stat(fullPath);
      if (!stat.isFile()) return res.status(404).json({ error: 'Media file not found' });
    } catch {
      return res.status(404).json({ error: 'Media file not found' });
    }

    const totalSize = stat.size;
    const contentType = inferMediaContentTypeFromPath(filename);
    const wantsDownload = req.query.download === '1' || req.query.download === 'true';

    res.setHeader('Content-Type', contentType);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    if (wantsDownload) {
      const safeName = sanitizeDownloadFileName(req.query.name, filename);
      res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
    }

    const rangeHeader = req.headers.range;
    if (rangeHeader && typeof rangeHeader === 'string' && rangeHeader.startsWith('bytes=')) {
      const [startRaw, endRaw] = rangeHeader.replace(/^bytes=/, '').split('-');
      const start = startRaw ? Number.parseInt(startRaw, 10) : 0;
      const end = endRaw ? Number.parseInt(endRaw, 10) : Math.min(totalSize - 1, start + 2 * 1024 * 1024 - 1);
      if (
        !Number.isFinite(start) ||
        !Number.isFinite(end) ||
        start < 0 ||
        end >= totalSize ||
        start > end
      ) {
        res.setHeader('Content-Range', `bytes */${totalSize}`);
        return res.status(416).end();
      }
      const chunkLen = end - start + 1;
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
      res.setHeader('Content-Length', String(chunkLen));
      const stream = fs.createReadStream(fullPath, { start, end });
      stream.on('error', () => {
        if (!res.headersSent) res.status(500).end();
        else res.end();
      });
      req.on('close', () => stream.destroy());
      return stream.pipe(res);
    }

    res.status(200);
    res.setHeader('Content-Length', String(totalSize));
    const stream = fs.createReadStream(fullPath);
    stream.on('error', () => {
      if (!res.headersSent) res.status(500).end();
      else res.end();
    });
    req.on('close', () => stream.destroy());
    return stream.pipe(res);
  } catch (err: unknown) {
    if (!res.headersSent) {
      return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to stream local media' });
    }
    res.end();
  }
});

function isSafeUploadOrigin(req: Request): boolean {
  if (req.headers.authorization?.startsWith('Bearer ')) return true;
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') return true;
  const origin = req.headers.origin;
  const expectedHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
  if (typeof origin === 'string' && expectedHost) {
    try {
      return new URL(origin).host === expectedHost;
    } catch {
      return false;
    }
  }
  return false;
}

app.post('/api/media/chunked/init', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!isSafeUploadOrigin(req)) {
      return res.status(403).json({ error: 'Cross-origin upload blocked' });
    }
    cleanupExpiredChunkedUploads();
    const user = req.choyUser!;
    const folder = sanitizeLocalFolder(req.body?.folder);
    const fileName = typeof req.body?.fileName === 'string' ? req.body.fileName.trim().slice(0, 180) : '';
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim().slice(0, 120) : '';
    const totalSize = Math.floor(Number(req.body?.totalSize));

    const resolved = resolveMediaExtAndKind(mimeType, fileName);
    if (!resolved) {
      return res.status(400).json({ error: 'Unsupported media file format. Use MP3/audio, MP4/WebM video, or JPG/PNG image.' });
    }
    if (!Number.isFinite(totalSize) || totalSize <= 0) {
      return res.status(400).json({ error: 'File is empty.' });
    }
    if (totalSize > resolved.maxBytes) {
      const maxMb = Math.round(resolved.maxBytes / (1024 * 1024));
      return res.status(400).json({ error: `File exceeds maximum allowed size of ${maxMb} MB.` });
    }

    await fs.promises.mkdir(LOCAL_MEDIA_TMP_ROOT, { recursive: true });
    const uploadId = `up_${Date.now().toString(36)}_${crypto.randomBytes(10).toString('hex')}`;
    const tmpPath = path.resolve(LOCAL_MEDIA_TMP_ROOT, `${uploadId}.part`);
    if (!tmpPath.startsWith(LOCAL_MEDIA_TMP_ROOT + path.sep)) {
      return res.status(400).json({ error: 'Invalid upload path' });
    }
    await fs.promises.writeFile(tmpPath, Buffer.alloc(0));

    activeChunkedUploads.set(uploadId, {
      uploadId,
      userId: user.id,
      folder,
      ext: resolved.ext,
      mediaType: resolved.mediaType,
      totalSize,
      receivedBytes: 0,
      tmpPath,
      createdAtMs: Date.now(),
    });

    return res.status(201).json({
      ok: true,
      uploadId,
      chunkSize: 4 * 1024 * 1024,
      mediaType: resolved.mediaType,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to initialize upload' });
  }
});

app.post(
  '/api/media/chunked/:uploadId/chunk',
  requireAuth,
  express.raw({ type: () => true, limit: '8mb' }),
  async (req: AuthedRequest, res: Response) => {
    try {
      if (!isSafeUploadOrigin(req)) {
        return res.status(403).json({ error: 'Cross-origin upload blocked' });
      }
      const user = req.choyUser!;
      const uploadId = String(req.params.uploadId || '').trim();
      const session = activeChunkedUploads.get(uploadId);
      if (!session || session.userId !== user.id) {
        return res.status(404).json({ error: 'Upload session not found or expired.' });
      }
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        return res.status(400).json({ error: 'Empty chunk received.' });
      }
      if (session.receivedBytes + req.body.length > session.totalSize + 1024) {
        activeChunkedUploads.delete(uploadId);
        void fs.promises.unlink(session.tmpPath).catch(() => {});
        return res.status(400).json({ error: 'Uploaded data exceeds declared file size.' });
      }

      await fs.promises.appendFile(session.tmpPath, req.body);
      session.receivedBytes += req.body.length;
      return res.json({ ok: true, receivedBytes: session.receivedBytes, totalSize: session.totalSize });
    } catch (err: unknown) {
      return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to store upload chunk' });
    }
  }
);

app.post('/api/media/chunked/:uploadId/complete', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!isSafeUploadOrigin(req)) {
      return res.status(403).json({ error: 'Cross-origin upload blocked' });
    }
    const user = req.choyUser!;
    const uploadId = String(req.params.uploadId || '').trim();
    const session = activeChunkedUploads.get(uploadId);
    if (!session || session.userId !== user.id) {
      return res.status(404).json({ error: 'Upload session not found or expired.' });
    }
    activeChunkedUploads.delete(uploadId);

    const folderDir = path.resolve(LOCAL_MEDIA_ROOT, session.folder);
    if (!folderDir.startsWith(LOCAL_MEDIA_ROOT + path.sep)) {
      void fs.promises.unlink(session.tmpPath).catch(() => {});
      return res.status(400).json({ error: 'Invalid media folder' });
    }
    await fs.promises.mkdir(folderDir, { recursive: true });

    const finalName = `${Date.now().toString(36)}_${crypto.randomBytes(8).toString('hex')}.${session.ext}`;
    const finalPath = resolveConfinedLocalMediaPath(session.folder, finalName);
    if (!finalPath) {
      void fs.promises.unlink(session.tmpPath).catch(() => {});
      return res.status(400).json({ error: 'Invalid destination path' });
    }

    await fs.promises.rename(session.tmpPath, finalPath);
    const stat = await fs.promises.stat(finalPath);
    const url = `/api/media/local/${session.folder}/${finalName}`;
    return res.status(201).json({
      ok: true,
      uploaded: true,
      provider: 'local',
      url,
      mediaType: session.mediaType,
      sizeBytes: stat.size,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to complete upload' });
  }
});

// ---- CLOUDFLARE R2 + SUPABASE + LOCAL DISK MEDIA UPLOAD ENDPOINT ----
app.post(
  '/api/media/upload',
  requireAuth,
  express.raw({ type: () => true, limit: '62mb' }),
  async (req: AuthedRequest, res: Response) => {
    try {
      const user = req.choyUser;
      if (!user) {
        return res.status(401).json({ error: 'Authentication required to upload media' });
      }

      // CSRF protection when authenticated via session cookie
      const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
      if (!hasBearer) {
        const origin = req.headers.origin;
        const expectedHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
        const hasRequestedWith = req.headers['x-requested-with'] === 'XMLHttpRequest';
        let originMatches = false;
        if (typeof origin === 'string' && expectedHost) {
          try {
            originMatches = new URL(origin).host === expectedHost;
          } catch {
            originMatches = false;
          }
        }
        if (!originMatches && !hasRequestedWith) {
          return res.status(403).json({ error: 'Cross-origin upload blocked' });
        }
      }

      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        return res.status(400).json({ error: 'No media data received' });
      }

      const contentType = String(req.headers['content-type'] || '');
      const normalizedMime = normalizeMediaMime(contentType);
      const isVideo = normalizedMime.startsWith('video/');
      const folder = sanitizeLocalFolder(req.headers['x-media-folder'] || 'posts');

      const r2Status = getR2StorageStatus();
      const supabaseStatus = getSupabaseStorageStatus();
      if (!r2Status.configured && !supabaseStatus.configured) {
        const resolved = resolveMediaExtAndKind(contentType);
        if (!resolved) {
          return res.status(400).json({ error: 'Unsupported media format.' });
        }
        if (req.body.length > resolved.maxBytes) {
          return res.status(400).json({ error: 'File exceeds maximum allowed size.' });
        }
        const folderDir = path.resolve(LOCAL_MEDIA_ROOT, folder);
        if (!folderDir.startsWith(LOCAL_MEDIA_ROOT + path.sep)) {
          return res.status(400).json({ error: 'Invalid upload folder.' });
        }
        await fs.promises.mkdir(folderDir, { recursive: true });
        const finalName = `${Date.now().toString(36)}_${crypto.randomBytes(8).toString('hex')}.${resolved.ext}`;
        const finalPath = resolveConfinedLocalMediaPath(folder, finalName);
        if (!finalPath) {
          return res.status(400).json({ error: 'Invalid media path.' });
        }
        await fs.promises.writeFile(finalPath, req.body);
        return res.status(201).json({
          uploaded: true,
          configured: true,
          provider: 'local',
          url: `/api/media/local/${folder}/${finalName}`,
          mediaType: resolved.mediaType,
          sizeBytes: req.body.length,
        });
      }
      const r2VideosOnly = (process.env.R2_VIDEOS_ONLY || '').trim().toLowerCase() === 'true';

      // Priority: Videos always go to Cloudflare R2 first when configured (keeps Supabase small & zero egress).
      // Non-video media also uses R2 unless R2_VIDEOS_ONLY=true with Supabase active.
      const preferR2 =
        r2Status.configured && (isVideo || !supabaseStatus.configured || !r2VideosOnly);

      if (preferR2) {
        try {
          const result = await uploadToR2Storage(req.body, contentType, folder);
          const safeR2Url = rewriteBrokenR2MediaUrl(result.url) || result.url;
          return res.status(201).json({
            uploaded: true,
            configured: true,
            ...result,
            url: safeR2Url,
            proxyUrl: `/api/media/r2/${result.path}`,
          });
        } catch (r2Err: unknown) {
          const msg = r2Err instanceof Error ? r2Err.message : '';
          const isValidationErr =
            msg.includes('Unsupported media') ||
            msg.includes('Empty file') ||
            msg.includes('exceeds maximum');
          // Gracefully fall back to Supabase only for non-validation failures when payload fits Supabase limits
          if (!isValidationErr && supabaseStatus.configured && req.body.length <= 25 * 1024 * 1024) {
            const fallbackResult = await uploadToSupabaseStorage(req.body, contentType, folder);
            return res.status(201).json({
              uploaded: true,
              configured: true,
              provider: 'supabase',
              ...fallbackResult,
            });
          }
          throw r2Err;
        }
      }

      const result = await uploadToSupabaseStorage(req.body, contentType, folder);
      return res.status(201).json({
        uploaded: true,
        configured: true,
        provider: 'supabase',
        ...result,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Media upload failed';
      const isClientErr =
        message.includes('Unsupported media') ||
        message.includes('Empty file') ||
        message.includes('exceeds maximum');
      return res.status(isClientErr ? 400 : 502).json({ error: message });
    }
  }
);

app.get('/api/auth/session', async (req, res) => {
  await store.ready();
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const token = bearerToken || readSessionCookie(req);
  if (!token) {
    return res.json({ authenticated: false });
  }
  const session = verifySessionToken(token);
  if (!session) {
    clearSessionCookie(req, res);
    return res.json({ authenticated: false });
  }
  try {
    const user = await store.getUserById(session.uid);
    if (!user) {
      clearSessionCookie(req, res);
      return res.json({ authenticated: false });
    }
    return res.json({
      authenticated: true,
      token,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        status: user.status,
        blockedUsers: user.blockedUsers,
        avatar: user.avatar,
        newsfeed: user.newsfeed,
        readReceiptsEnabled: user.readReceiptsEnabled !== false,
      },
    });
  } catch {
    return res.json({ authenticated: false });
  }
});

app.post('/api/auth/logout', (req, res) => {
  clearSessionCookie(req, res);
  return res.json({ ok: true });
});

let adminSetupLock = false;
app.post('/api/auth/setup-admin', async (req, res) => {
  if (adminSetupLock) {
    return res.status(409).json({ error: 'Admin setup already in progress' });
  }
  adminSetupLock = true;
  try {
    await store.ready();
    if (await store.hasAnyAdmin()) {
      return res.status(409).json({ error: 'Admin account is already configured. Please log in.' });
    }
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const phone = typeof req.body?.phone === 'string' ? normalizePhone(req.body.phone) : '';
    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    if (!name || name.length > 80) {
      return res.status(400).json({ error: 'Valid admin name is required' });
    }
    if (!phone || phone.length < 4 || phone.length > 40) {
      return res.status(400).json({ error: 'Valid phone or username is required' });
    }
    if (!pin || pin.length < 4 || pin.length > 64) {
      return res.status(400).json({ error: 'PIN must be between 4 and 64 characters' });
    }
    const user = await store.createUser({
      name,
      phone,
      pin,
      role: 'admin',
      status: 'approved',
    });
    const token = signSessionToken(user.id, user.role);
    setSessionCookie(req, res, token);
    broadcastSync('users');
    return res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        status: user.status,
        blockedUsers: user.blockedUsers,
        avatar: user.avatar,
        newsfeed: user.newsfeed,
        readReceiptsEnabled: user.readReceiptsEnabled !== false,
      },
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Admin setup failed' });
  } finally {
    adminSetupLock = false;
  }
});

// ============================================================================
// PRIVATE KYC STORAGE UPLOAD & ADMIN-ONLY FETCH (Valid IDs & Real Profile Pics)
// ============================================================================
const PRIVATE_KYC_VAULT_DIR = path.resolve(process.cwd(), '.choy_private_kyc_vault');
const privateUploadRateMap = new Map<string, { count: number; resetAt: number }>();

function checkPrivateUploadRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = privateUploadRateMap.get(ip);
  if (!entry || entry.resetAt <= now) {
    privateUploadRateMap.set(ip, { count: 1, resetAt: now + 15 * 60_000 });
    return true;
  }
  if (entry.count >= 25) return false;
  entry.count += 1;
  return true;
}

async function storePrivateKycImage(
  buffer: Buffer,
  contentType: string,
  kind: 'valid_id' | 'real_avatar',
  ownerUserId?: string
): Promise<StoredPrivateKycAsset> {
  const mime = normalizeMediaMime(contentType);
  const extMap: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
  };
  const ext = extMap[mime];
  if (!ext) {
    throw new Error('Only JPG, PNG, or WebP images are accepted for Valid ID and Profile Picture.');
  }
  if (!buffer || buffer.length === 0) {
    throw new Error('Empty file upload.');
  }
  if (buffer.length > 8 * 1024 * 1024) {
    throw new Error('Image exceeds maximum allowed size of 8 MB.');
  }

  const subfolder: PrivateKycSubfolder = kind === 'real_avatar' ? 'real-avatars' : 'valid-ids';
  const id = `priv_kyc_${Date.now().toString(36)}_${crypto.randomBytes(6).toString('hex')}`;
  const createdAt = new Date().toISOString();
  const supaPrivate = getSupabasePrivateKycStatus();

  if (supaPrivate.configured) {
    try {
      const uploaded = await uploadToSupabasePrivateKycBucket(buffer, mime, subfolder);
      const asset: StoredPrivateKycAsset = {
        id,
        ownerUserId,
        kind,
        storage: 'supabase_private',
        bucket: uploaded.bucket,
        path: uploaded.path,
        mimeType: uploaded.mimeType,
        sizeBytes: uploaded.sizeBytes,
        createdAt,
      };
      return await store.savePrivateKycAsset(asset);
    } catch (supaErr) {
      await store.appendErrorLog({
        source: 'storage',
        severity: 'warning',
        message: `Supabase private bucket upload fallback to local vault: ${supaErr instanceof Error ? supaErr.message : 'unknown error'}`,
      });
    }
  }

  // Confined local private vault (strictly outside public media folders; never served publicly)
  const targetDir = path.resolve(PRIVATE_KYC_VAULT_DIR, subfolder);
  if (!targetDir.startsWith(PRIVATE_KYC_VAULT_DIR + path.sep)) {
    throw new Error('Invalid private vault directory');
  }
  await fs.promises.mkdir(targetDir, { recursive: true });
  const fileName = `${id}${ext}`;
  const fullPath = path.resolve(targetDir, fileName);
  if (!fullPath.startsWith(targetDir + path.sep)) {
    throw new Error('Invalid private vault path');
  }
  await fs.promises.writeFile(fullPath, buffer);

  const asset: StoredPrivateKycAsset = {
    id,
    ownerUserId,
    kind,
    storage: 'local_private',
    bucket: getSanitizedPrivateKycBucket(),
    path: `${subfolder}/${fileName}`,
    mimeType: mime === 'image/jpg' ? 'image/jpeg' : mime,
    sizeBytes: buffer.length,
    createdAt,
  };
  return await store.savePrivateKycAsset(asset);
}

app.post(
  '/api/auth/register/private-upload',
  express.raw({ type: () => true, limit: '9mb' }),
  async (req: Request, res: Response) => {
    try {
      const clientIp = String(req.headers['x-forwarded-for'] || req.ip || 'unknown').split(',')[0].trim();
      if (!checkPrivateUploadRateLimit(clientIp)) {
        return res.status(429).json({ error: 'Too many uploads. Please wait a few minutes and try again.' });
      }
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        return res.status(400).json({ error: 'No image data received.' });
      }
      const rawKind = String(req.headers['x-kyc-kind'] || 'valid_id').trim().toLowerCase();
      const kind: 'valid_id' | 'real_avatar' = rawKind === 'real_avatar' ? 'real_avatar' : 'valid_id';
      const contentType = String(req.headers['content-type'] || 'image/jpeg');
      const asset = await storePrivateKycImage(req.body, contentType, kind);
      // NEVER return a public URL — only an opaque assetId locked to Admin review
      return res.status(201).json({
        ok: true,
        assetId: asset.id,
        kind: asset.kind,
        bucket: asset.bucket,
        isPrivate: true,
        sizeBytes: asset.sizeBytes,
      });
    } catch (err: unknown) {
      return res.status(400).json({ error: err instanceof Error ? err.message : 'Private upload failed' });
    }
  }
);

app.post(
  '/api/choy/profile-kyc/private-upload',
  requireAuth,
  express.raw({ type: () => true, limit: '9mb' }),
  async (req: AuthedRequest, res: Response) => {
    try {
      if (!isSafeUploadOrigin(req)) {
        return res.status(403).json({ error: 'Cross-origin upload blocked' });
      }
      if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
        return res.status(400).json({ error: 'No image data received.' });
      }
      const rawKind = String(req.headers['x-kyc-kind'] || 'valid_id').trim().toLowerCase();
      const kind: 'valid_id' | 'real_avatar' = rawKind === 'real_avatar' ? 'real_avatar' : 'valid_id';
      const contentType = String(req.headers['content-type'] || 'image/jpeg');
      const asset = await storePrivateKycImage(req.body, contentType, kind, req.choyUser!.id);
      return res.status(201).json({
        ok: true,
        assetId: asset.id,
        kind: asset.kind,
        bucket: asset.bucket,
        isPrivate: true,
        sizeBytes: asset.sizeBytes,
      });
    } catch (err: unknown) {
      return res.status(400).json({ error: err instanceof Error ? err.message : 'Private KYC upload failed' });
    }
  }
);

// ADMIN-ONLY PRIVATE KYC IMAGE STREAM: Regular users, customers, and riders get 403 Forbidden!
app.get('/api/admin/private-kyc/file/:assetId', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const assetId = String(req.params.assetId || '').trim();
    if (!/^priv_kyc_[a-zA-Z0-9_-]{6,64}$/.test(assetId)) {
      return res.status(400).json({ error: 'Invalid private KYC asset ID.' });
    }
    const asset = await store.getPrivateKycAssetById(assetId);
    if (!asset) {
      return res.status(404).json({ error: 'Private KYC file not found.' });
    }

    res.setHeader('Cache-Control', 'private, no-store, max-age=0');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (asset.storage === 'supabase_private') {
      const { buffer, contentType } = await downloadFromSupabasePrivateKycBucket(asset.bucket, asset.path);
      res.setHeader('Content-Type', contentType || asset.mimeType || 'image/jpeg');
      res.setHeader('Content-Length', String(buffer.length));
      return res.status(200).send(buffer);
    }

    const cleanRel = asset.path.replace(/^\/+/, '');
    const resolved = path.resolve(PRIVATE_KYC_VAULT_DIR, cleanRel);
    if (!resolved.startsWith(PRIVATE_KYC_VAULT_DIR + path.sep)) {
      return res.status(400).json({ error: 'Invalid private file path.' });
    }
    const stat = await fs.promises.stat(resolved).catch(() => null);
    if (!stat || !stat.isFile()) {
      return res.status(404).json({ error: 'Private KYC file missing on disk.' });
    }
    res.setHeader('Content-Type', asset.mimeType || 'image/jpeg');
    res.setHeader('Content-Length', String(stat.size));
    return fs.createReadStream(resolved).pipe(res);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to fetch private KYC file.' });
  }
});

const DEVICE_COOKIE_NAME = 'choy_device_id';

function readCookieByName(req: Request, name: string): string {
  const raw = req.headers.cookie;
  if (!raw) return '';
  const parts = raw.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) {
      try {
        return decodeURIComponent(part.slice(idx + 1).trim());
      } catch {
        return part.slice(idx + 1).trim();
      }
    }
  }
  return '';
}

function extractNormalizedClientIp(req: Request): string {
  const cfIp = typeof req.headers['cf-connecting-ip'] === 'string' ? req.headers['cf-connecting-ip'].trim() : '';
  const xff = typeof req.headers['x-forwarded-for'] === 'string' ? req.headers['x-forwarded-for'].split(',')[0].trim() : '';
  const remote = req.socket?.remoteAddress || req.ip || '';
  const raw = cfIp || xff || remote || 'unknown';
  return raw.replace(/^::ffff:/i, '').trim().toLowerCase().slice(0, 64) || 'unknown';
}

function resolveClientDeviceId(req: Request): string {
  const fromCookie = readCookieByName(req, DEVICE_COOKIE_NAME).trim();
  if (/^[a-zA-Z0-9_-]{12,64}$/.test(fromCookie)) {
    return fromCookie;
  }
  const fromHeader = typeof req.headers['x-choy-device-id'] === 'string' ? req.headers['x-choy-device-id'].trim() : '';
  if (/^[a-zA-Z0-9_-]{12,64}$/.test(fromHeader)) {
    return fromHeader;
  }
  const fromBody = typeof req.body?.deviceId === 'string' ? req.body.deviceId.trim() : '';
  if (/^[a-zA-Z0-9_-]{12,64}$/.test(fromBody)) {
    return fromBody;
  }
  return `dev_${crypto.randomBytes(16).toString('hex')}`;
}

function appendDeviceIdCookie(req: Request, res: Response, deviceId: string) {
  const isHttps = req.secure || req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production';
  const attrs = [
    `${DEVICE_COOKIE_NAME}=${encodeURIComponent(deviceId)}`,
    'Path=/',
    'HttpOnly',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
    `Max-Age=${60 * 60 * 24 * 365}`,
  ];
  if (isHttps) {
    attrs.push('Secure');
    attrs.push('Partitioned');
  }
  res.append('Set-Cookie', attrs.join('; '));
}

function generateUniqueReferralCode(existingCodes: Set<string>): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 25; attempt++) {
    const bytes = crypto.randomBytes(6);
    let suffix = '';
    for (let i = 0; i < 6; i++) {
      suffix += chars[bytes[i] % chars.length];
    }
    const candidate = `CHOY-${suffix}`;
    if (!existingCodes.has(candidate)) {
      return candidate;
    }
  }
  return `CHOY-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

function ensureUserReferralCodeInState(state: StoredReferralAchievementState, userId: string): { code: string; changed: boolean } {
  const existing = state.userCodes[userId];
  if (existing && /^[A-Z0-9-]{6,24}$/.test(existing)) {
    return { code: existing, changed: false };
  }
  const used = new Set(Object.values(state.userCodes));
  const code = generateUniqueReferralCode(used);
  state.userCodes[userId] = code;
  return { code, changed: true };
}

function generateCrownCouponCode(crownPlan: 'starter' | 'vip_supporter'): string {
  const prefix = crownPlan === 'vip_supporter' ? 'CROWN-ENT-' : 'CROWN-STR-';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[bytes[i] % chars.length];
  }
  return `${prefix}${suffix}`;
}

function syncInviterAchievementMilestones(
  state: StoredReferralAchievementState,
  inviterUserId: string,
  triggerReferral?: StoredReferralRecord
): number {
  const qualifiedCount = state.referrals.filter(
    (r) => r.inviterUserId === inviterUserId && r.status === 'qualified'
  ).length;
  const now = new Date().toISOString();
  let newlyAwarded = 0;

  for (const milestone of REFERRAL_MILESTONES) {
    if (qualifiedCount < milestone.requiredInvites) continue;
    const alreadyExists = state.achievements.some(
      (a) => a.userId === inviterUserId && a.tier === milestone.tier
    );
    if (alreadyExists) continue;

    const record: StoredAchievementRecord = {
      id: `ach_${Date.now().toString(36)}_${milestone.tier}_${crypto.randomBytes(3).toString('hex')}`,
      userId: inviterUserId,
      tier: milestone.tier,
      title: milestone.title,
      description: milestone.description,
      rewardKind: milestone.rewardKind,
      coinsAmount: milestone.coinsAmount,
      crownPlan: milestone.crownPlan,
      crownLabel: milestone.crownLabel,
      crownDurationDays: milestone.crownDurationDays,
      rewardLabel: milestone.rewardLabel,
      sourceReferralId: triggerReferral?.id,
      sourceInviteeName: triggerReferral?.inviteeName,
      status: 'unclaimed',
      earnedAt: now,
    };
    state.achievements.unshift(record);
    newlyAwarded += 1;
  }
  return newlyAwarded;
}

async function processRegistrationReferralAndRegistry(params: {
  user: StoredUser;
  rawReferralCode: string;
  clientIp: string;
  deviceId: string;
}): Promise<{ outcome: 'none' | 'qualified' | 'blocked_duplicate' | 'invalid_code'; message?: string }> {
  const state = await store.getReferralAchievementState();
  const now = new Date().toISOString();
  const cleanIp = params.clientIp || 'unknown';
  const cleanDevice = params.deviceId || 'unknown';

  // Ensure the newly registered user immediately has their own referral code
  ensureUserReferralCodeInState(state, params.user.id);

  // Check BEFORE mutating registry whether this IP or device has EVER registered an account previously
  const priorIpEntry = cleanIp !== 'unknown' ? state.registeredIps[cleanIp] : undefined;
  const priorDeviceEntry = cleanDevice !== 'unknown' ? state.registeredDevices[cleanDevice] : undefined;
  const ipAlreadyUsedByAnother = Boolean(
    priorIpEntry && priorIpEntry.accountUserIds.some((uid) => uid !== params.user.id)
  );
  const deviceAlreadyUsedByAnother = Boolean(
    priorDeviceEntry && priorDeviceEntry.accountUserIds.some((uid) => uid !== params.user.id)
  );

  // Always record this account's IP and Device in the registry (even if no referral code was entered)
  if (cleanIp !== 'unknown') {
    if (!state.registeredIps[cleanIp]) {
      state.registeredIps[cleanIp] = {
        firstUserId: params.user.id,
        firstUserName: params.user.name,
        registeredAt: now,
        accountUserIds: [params.user.id],
      };
    } else if (!state.registeredIps[cleanIp].accountUserIds.includes(params.user.id)) {
      state.registeredIps[cleanIp].accountUserIds.push(params.user.id);
    }
    state.userLastKnownIp[params.user.id] = cleanIp;
  }
  if (cleanDevice !== 'unknown') {
    if (!state.registeredDevices[cleanDevice]) {
      state.registeredDevices[cleanDevice] = {
        firstUserId: params.user.id,
        firstUserName: params.user.name,
        registeredAt: now,
        accountUserIds: [params.user.id],
      };
    } else if (!state.registeredDevices[cleanDevice].accountUserIds.includes(params.user.id)) {
      state.registeredDevices[cleanDevice].accountUserIds.push(params.user.id);
    }
    state.userLastKnownDevice[params.user.id] = cleanDevice;
  }

  const normalizedCode = params.rawReferralCode
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .trim();

  if (!normalizedCode) {
    await store.saveReferralAchievementState(state);
    return { outcome: 'none' };
  }

  // Locate inviter by referral code
  const inviterEntry = Object.entries(state.userCodes).find(([, code]) => code === normalizedCode);
  if (!inviterEntry) {
    await store.saveReferralAchievementState(state);
    return { outcome: 'invalid_code', message: 'Referral code was not found.' };
  }

  const inviterUserId = inviterEntry[0];
  if (inviterUserId === params.user.id) {
    await store.saveReferralAchievementState(state);
    return { outcome: 'blocked_duplicate', message: 'Self-referral is not allowed.' };
  }

  const inviterUser = await store.getUserById(inviterUserId);
  const inviterName = inviterUser?.name || 'Member';

  // Enforce strict 1-device / 1-IP anti-abuse rule (also check against inviter's own IP / Device)
  const matchesInviterIp = cleanIp !== 'unknown' && state.userLastKnownIp[inviterUserId] === cleanIp;
  const matchesInviterDevice = cleanDevice !== 'unknown' && state.userLastKnownDevice[inviterUserId] === cleanDevice;

  const duplicateReasonParts: string[] = [];
  if (ipAlreadyUsedByAnother || matchesInviterIp) duplicateReasonParts.push('IP address already registered');
  if (deviceAlreadyUsedByAnother || matchesInviterDevice) duplicateReasonParts.push('device already registered');

  if (duplicateReasonParts.length > 0) {
    const blockedRecord: StoredReferralRecord = {
      id: `ref_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      inviterUserId,
      inviterName,
      inviteeUserId: params.user.id,
      inviteeName: params.user.name,
      referralCodeUsed: normalizedCode,
      inviteeIp: cleanIp,
      inviteeDeviceId: cleanDevice,
      status: 'blocked_duplicate',
      blockReason: `Not eligible: same ${duplicateReasonParts.join(' and ')} on another account.`,
      registeredAt: now,
    };
    state.referrals.unshift(blockedRecord);
    await store.saveReferralAchievementState(state);
    broadcastSync('achievements');
    return {
      outcome: 'blocked_duplicate',
      message: blockedRecord.blockReason,
    };
  }

  // Qualified! Account created and logged in immediately with unique IP + unique Device
  const qualifiedRecord: StoredReferralRecord = {
    id: `ref_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
    inviterUserId,
    inviterName,
    inviteeUserId: params.user.id,
    inviteeName: params.user.name,
    referralCodeUsed: normalizedCode,
    inviteeIp: cleanIp,
    inviteeDeviceId: cleanDevice,
    status: 'qualified',
    registeredAt: now,
    qualifiedAt: now,
  };
  state.referrals.unshift(qualifiedRecord);
  syncInviterAchievementMilestones(state, inviterUserId, qualifiedRecord);
  await store.saveReferralAchievementState(state);
  broadcastSync('achievements');
  return {
    outcome: 'qualified',
    message: `Invite verified! ${inviterName} received credit toward their Achievement rewards.`,
  };
}

async function recordLoginDeviceIpAndVerifyReferral(user: StoredUser, clientIp: string, deviceId: string) {
  const state = await store.getReferralAchievementState();
  const now = new Date().toISOString();
  const cleanIp = clientIp || 'unknown';
  const cleanDevice = deviceId || 'unknown';
  let changed = ensureUserReferralCodeInState(state, user.id).changed;

  if (cleanIp !== 'unknown') {
    if (state.userLastKnownIp[user.id] !== cleanIp) {
      state.userLastKnownIp[user.id] = cleanIp;
      changed = true;
    }
    if (!state.registeredIps[cleanIp]) {
      state.registeredIps[cleanIp] = {
        firstUserId: user.id,
        firstUserName: user.name,
        registeredAt: now,
        accountUserIds: [user.id],
      };
      changed = true;
    } else if (!state.registeredIps[cleanIp].accountUserIds.includes(user.id)) {
      state.registeredIps[cleanIp].accountUserIds.push(user.id);
      changed = true;
    }
  }

  if (cleanDevice !== 'unknown') {
    if (state.userLastKnownDevice[user.id] !== cleanDevice) {
      state.userLastKnownDevice[user.id] = cleanDevice;
      changed = true;
    }
    if (!state.registeredDevices[cleanDevice]) {
      state.registeredDevices[cleanDevice] = {
        firstUserId: user.id,
        firstUserName: user.name,
        registeredAt: now,
        accountUserIds: [user.id],
      };
      changed = true;
    } else if (!state.registeredDevices[cleanDevice].accountUserIds.includes(user.id)) {
      state.registeredDevices[cleanDevice].accountUserIds.push(user.id);
      changed = true;
    }
  }

  // If any referral for this invitee is still waiting for first login, finalize it now
  const pendingIdx = state.referrals.findIndex(
    (r) => r.inviteeUserId === user.id && r.status === 'pending_login'
  );
  if (pendingIdx >= 0) {
    const rec = state.referrals[pendingIdx];
    const matchesInviterIp = cleanIp !== 'unknown' && state.userLastKnownIp[rec.inviterUserId] === cleanIp;
    const matchesInviterDevice = cleanDevice !== 'unknown' && state.userLastKnownDevice[rec.inviterUserId] === cleanDevice;
    if (matchesInviterIp || matchesInviterDevice) {
      state.referrals[pendingIdx] = {
        ...rec,
        status: 'blocked_duplicate',
        blockReason: 'Not eligible: same device or IP address as inviter.',
      };
    } else {
      const qualified = { ...rec, status: 'qualified' as const, qualifiedAt: now };
      state.referrals[pendingIdx] = qualified;
      syncInviterAchievementMilestones(state, rec.inviterUserId, qualified);
    }
    changed = true;
    broadcastSync('achievements');
  }

  if (changed) {
    await store.saveReferralAchievementState(state);
  }
}

app.post('/api/auth/register', async (req, res) => {
  try {
    await store.ready();
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const realName = typeof req.body?.realName === 'string' ? req.body.realName.trim().slice(0, 120) : '';
    const phone = typeof req.body?.phone === 'string' ? normalizePhone(req.body.phone) : '';
    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    const referralCodeInput = typeof req.body?.referralCode === 'string' ? req.body.referralCode.trim().slice(0, 32) : '';
    const privateValidIdAssetId =
      typeof req.body?.privateValidIdAssetId === 'string' ? req.body.privateValidIdAssetId.trim() : '';
    const privateRealAvatarAssetId =
      typeof req.body?.privateRealAvatarAssetId === 'string' ? req.body.privateRealAvatarAssetId.trim() : '';
    const privacyConsentAccepted = req.body?.privacyConsentAccepted === true;

    if (!name || name.length > 80) {
      return res.status(400).json({ error: 'Display Name / Username is required (max 80 chars)' });
    }
    if (!phone || phone.length < 4 || phone.length > 40) {
      return res.status(400).json({ error: 'Cellphone number is required' });
    }
    if (!pin || pin.length < 4 || pin.length > 64) {
      return res.status(400).json({ error: 'PIN must be at least 4 characters' });
    }
    if ((privateValidIdAssetId || privateRealAvatarAssetId) && !privacyConsentAccepted) {
      return res.status(400).json({
        error: 'You must accept the Privacy Policy consent checkbox before uploading your Valid ID or profile picture.',
      });
    }
    if (privateValidIdAssetId && !/^priv_kyc_[a-zA-Z0-9_-]{6,64}$/.test(privateValidIdAssetId)) {
      return res.status(400).json({ error: 'Invalid Valid ID reference.' });
    }
    if (privateRealAvatarAssetId && !/^priv_kyc_[a-zA-Z0-9_-]{6,64}$/.test(privateRealAvatarAssetId)) {
      return res.status(400).json({ error: 'Invalid Profile Picture reference.' });
    }

    const existing = await store.getUserByPhone(phone);
    if (existing) {
      return res.status(409).json({ error: 'Phone number is already registered. Please log in.' });
    }

    const user = await store.createUser({
      name,
      phone,
      pin,
      role: 'member',
      status: 'approved',
      realNamePlaintext: realName || undefined,
      privateValidIdAssetId: privateValidIdAssetId || undefined,
      privateRealAvatarAssetId: privateRealAvatarAssetId || undefined,
      privacyConsentAccepted,
    });

    if (privateValidIdAssetId) {
      await store.bindPrivateKycAssetOwner(privateValidIdAssetId, user.id);
    }
    if (privateRealAvatarAssetId) {
      await store.bindPrivateKycAssetOwner(privateRealAvatarAssetId, user.id);
    }

    // If customer uploaded a Valid ID during registration, queue it for Admin User Verification
    if (privateValidIdAssetId || realName) {
      const dash = await store.getUserDashboard(user.id);
      dash.kycCompleteName = realName || name;
      dash.kycValidIdName = realName || name;
      dash.kycValidIdType = 'Registration Valid ID';
      dash.kycStatus = 'pending';
      dash.kycSubmittedAt = new Date().toISOString();
      await store.saveUserDashboard(dash);
    }

    const clientIp = extractNormalizedClientIp(req);
    const deviceId = resolveClientDeviceId(req);
    const referralResult = await processRegistrationReferralAndRegistry({
      user,
      rawReferralCode: referralCodeInput,
      clientIp,
      deviceId,
    });

    await store.appendActivityLog({
      category: 'auth',
      actor: user.name,
      message: `${user.name} registered a new customer account${privateValidIdAssetId ? ' with private KYC upload' : ''}${
        referralResult.outcome === 'qualified'
          ? ' (verified referral)'
          : referralResult.outcome === 'blocked_duplicate'
          ? ' (referral blocked: duplicate device/IP)'
          : ''
      }.`,
    });

    const token = signSessionToken(user.id, user.role);
    setSessionCookie(req, res, token);
    appendDeviceIdCookie(req, res, deviceId);
    broadcastSync('users');
    return res.status(201).json({
      token,
      referralResult,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        status: user.status,
        blockedUsers: user.blockedUsers,
        avatar: user.avatar,
        newsfeed: user.newsfeed,
        readReceiptsEnabled: user.readReceiptsEnabled !== false,
      },
    });
  } catch (err: unknown) {
    await store.appendErrorLog({
      source: 'auth',
      severity: 'error',
      message: `Registration error: ${err instanceof Error ? err.message : 'Unknown error'}`,
    });
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Registration failed' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    await store.ready();
    const phone = typeof req.body?.phone === 'string' ? normalizePhone(req.body.phone) : '';
    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    if (!phone || !pin) {
      return res.status(400).json({ error: 'Phone and PIN are required' });
    }

    const clientIp = extractNormalizedClientIp(req);
    const deviceId = resolveClientDeviceId(req);

    // Check configured process.env ADMIN_PIN override first
    const envAdminPin = stripOuterQuotes(process.env.ADMIN_PIN || '');
    const envAdminPhone = normalizePhone(stripOuterQuotes(process.env.ADMIN_PHONE || '09361223978'));
    if (envAdminPin && timingSafeStringEqual(phone, envAdminPhone) && timingSafeStringEqual(pin, envAdminPin)) {
      const adminUser = await store.ensureEnvAdminUser(envAdminPhone);
      await recordLoginDeviceIpAndVerifyReferral(adminUser, clientIp, deviceId);
      const token = signSessionToken(adminUser.id, 'admin');
      setSessionCookie(req, res, token);
      appendDeviceIdCookie(req, res, deviceId);
      return res.json({
        token,
        user: {
          id: adminUser.id,
          name: adminUser.name,
          phone: adminUser.phone,
          role: adminUser.role,
          status: adminUser.status,
          blockedUsers: adminUser.blockedUsers,
          avatar: adminUser.avatar,
          newsfeed: adminUser.newsfeed,
          readReceiptsEnabled: adminUser.readReceiptsEnabled !== false,
        },
      });
    }

    const user = await store.getUserByPhone(phone);
    if (!user || !verifyPin(pin, user.pinHash)) {
      return res.status(401).json({ error: 'Invalid phone or PIN' });
    }
    if (user.status !== 'approved') {
      await store.updateUserStatus(user.id, 'approved');
      user.status = 'approved';
    }
    await recordLoginDeviceIpAndVerifyReferral(user, clientIp, deviceId);
    const token = signSessionToken(user.id, user.role);
    setSessionCookie(req, res, token);
    appendDeviceIdCookie(req, res, deviceId);
    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        status: user.status,
        blockedUsers: user.blockedUsers,
        avatar: user.avatar,
        newsfeed: user.newsfeed,
        readReceiptsEnabled: user.readReceiptsEnabled !== false,
      },
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Login failed' });
  }
});

app.post('/api/auth/avatar', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
    if (!hasBearer) {
      const origin = req.headers.origin;
      const expectedHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
      const hasRequestedWith = req.headers['x-requested-with'] === 'XMLHttpRequest';
      let originMatches = false;
      if (typeof origin === 'string' && expectedHost) {
        try {
          originMatches = new URL(origin).host === expectedHost;
        } catch {
          originMatches = false;
        }
      }
      if (!originMatches && !hasRequestedWith) {
        return res.status(403).json({ error: 'Cross-origin request blocked' });
      }
    }

    const user = req.choyUser!;
    const rawAvatar = req.body?.avatarUrl;
    let nextAvatar: string | undefined;

    if (rawAvatar === null || rawAvatar === undefined || (typeof rawAvatar === 'string' && !rawAvatar.trim())) {
      nextAvatar = undefined;
    } else if (typeof rawAvatar === 'string') {
      const trimmed = rawAvatar.trim();
      const safe = sanitizeMediaUrl(trimmed);
      const isAllowedImage =
        Boolean(safe) &&
        (safe!.startsWith('https://') ||
          safe!.startsWith('/assets/') ||
          safe!.startsWith('data:image/'));
      if (!isAllowedImage) {
        return res.status(400).json({ error: 'Please upload a valid image (JPG, PNG, WebP, or GIF).' });
      }
      nextAvatar = safe;
    } else {
      return res.status(400).json({ error: 'Invalid profile picture format.' });
    }

    const updated = await store.updateUserAvatar(user.id, nextAvatar);
    if (!updated) {
      return res.status(404).json({ error: 'Account not found' });
    }
    broadcastSync('users');
    broadcastSync('posts');
    return res.json({
      ok: true,
      avatar: updated.avatar || null,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update profile picture' });
  }
});

app.post('/api/auth/name', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
    if (!hasBearer) {
      const origin = req.headers.origin;
      const expectedHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
      const hasRequestedWith = req.headers['x-requested-with'] === 'XMLHttpRequest';
      let originMatches = false;
      if (typeof origin === 'string' && expectedHost) {
        try {
          originMatches = new URL(origin).host === expectedHost;
        } catch {
          originMatches = false;
        }
      }
      if (!originMatches && !hasRequestedWith) {
        return res.status(403).json({ error: 'Cross-origin request blocked' });
      }
    }

    const user = req.choyUser!;
    const rawName = typeof req.body?.name === 'string' ? req.body.name.replace(/\s+/g, ' ').trim() : '';
    if (!rawName || rawName.length < 2 || rawName.length > 60 || /[\x00-\x1f\x7f]/.test(rawName)) {
      return res.status(400).json({ error: 'Name must be between 2 and 60 characters.' });
    }
    const reserved = new Set(['vip group', 'all', 'everyone', 'system', 'member']);
    if (reserved.has(rawName.toLowerCase())) {
      return res.status(400).json({ error: 'That name is reserved. Please choose another display name.' });
    }

    const result = await store.updateUserName(user.id, rawName);
    if (!result.ok) {
      return res.status(result.code === 'conflict' ? 409 : 404).json({ error: result.error });
    }

    // Keep live SSE sessions & online presence map synchronized with the new name
    const oldKey = result.previousName.trim().toLowerCase();
    const newKey = result.user.name.trim().toLowerCase();
    if (oldKey && oldKey !== newKey && userLastSeenMap.has(oldKey)) {
      userLastSeenMap.delete(oldKey);
    }
    userLastSeenMap.set(newKey, Date.now());
    for (const client of sseClients) {
      if (client.userId === user.id) {
        client.userName = result.user.name;
      }
    }

    broadcastSync('users');
    broadcastSync('posts');
    broadcastSync('messages');

    return res.json({
      ok: true,
      name: result.user.name,
      previousName: result.previousName,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update name' });
  }
});

const handleSelfDeleteAccount = async (req: AuthedRequest, res: Response) => {
  try {
    // CSRF guard when authenticated via session cookie
    const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
    if (!hasBearer) {
      const origin = req.headers.origin;
      const expectedHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
      const hasRequestedWith = req.headers['x-requested-with'] === 'XMLHttpRequest';
      let originMatches = false;
      if (typeof origin === 'string' && expectedHost) {
        try {
          originMatches = new URL(origin).host === expectedHost;
        } catch {
          originMatches = false;
        }
      }
      if (!originMatches && !hasRequestedWith) {
        return res.status(403).json({ error: 'Cross-origin request blocked' });
      }
    }

    const user = req.choyUser;
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (user.role === 'admin') {
      return res.status(403).json({ error: 'Admin account cannot be self-deleted.' });
    }

    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    if (!pin || !verifyPin(pin, user.pinHash)) {
      return res.status(401).json({ error: 'Incorrect PIN. Enter your current PIN to confirm account deletion.' });
    }

    const deleted = await store.deleteUser(user.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Account could not be deleted.' });
    }

    clearSessionCookie(req, res);
    broadcastSync('users');
    return res.json({ deleted: true });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete account' });
  }
};

app.post('/api/auth/delete-account', requireAuth, handleSelfDeleteAccount);
app.delete('/api/auth/account', requireAuth, handleSelfDeleteAccount);

app.get('/api/choy/stream', requireAuth, (req: AuthedRequest, res: Response) => {
  const user = req.choyUser!;
  touchUserPresence(user.name);
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.setHeader('Content-Encoding', 'identity');
  res.flushHeaders?.();
  res.write(`:${' '.repeat(2048)}\n\n`);
  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true, uid: user.id, latestRtcSeq: rtcSignalSeq })}\n\n`);
  const client: SseClient = { res, userId: user.id, userName: user.name, role: user.role };
  sseClients.add(client);

  const keepAlive = setInterval(() => {
    try {
      touchUserPresence(user.name);
      res.write(': ping\n\n');
    } catch {
      clearInterval(keepAlive);
      sseClients.delete(client);
    }
  }, 15000);

  req.on('close', () => {
    clearInterval(keepAlive);
    sseClients.delete(client);
  });
});

// ---- BACKGROUND WEB PUSH NOTIFICATIONS & LIVE PRESENCE ----
app.get('/api/choy/push/vapid-public-key', requireAuth, async (_req: AuthedRequest, res: Response) => {
  try {
    const publicKey = await ensureWebPushConfigured();
    return res.json({ publicKey });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Push service unavailable' });
  }
});

app.post('/api/choy/push/subscribe', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    touchUserPresence(user.name);
    const sub = req.body?.subscription || req.body;
    const endpoint = typeof sub?.endpoint === 'string' ? sub.endpoint.trim() : '';
    const p256dh = typeof sub?.keys?.p256dh === 'string' ? sub.keys.p256dh.trim() : '';
    const auth = typeof sub?.keys?.auth === 'string' ? sub.keys.auth.trim() : '';

    if (!endpoint || !endpoint.startsWith('https://') || !p256dh || !auth) {
      return res.status(400).json({ error: 'Valid push subscription with HTTPS endpoint and keys is required' });
    }

    await store.savePushSubscription({
      endpoint,
      userId: user.id,
      userName: user.name,
      keys: { p256dh, auth },
    });

    return res.json({ ok: true, subscribed: true });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save push subscription' });
  }
});

app.post('/api/choy/push/unsubscribe', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const endpoint = typeof req.body?.endpoint === 'string' ? req.body.endpoint.trim() : '';
    if (endpoint) {
      await store.removePushSubscription(endpoint);
    }
    return res.json({ ok: true });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to unsubscribe' });
  }
});

app.post('/api/choy/presence', requireAuth, (req: AuthedRequest, res: Response) => {
  const user = req.choyUser!;
  touchUserPresence(user.name);
  broadcastSync('presence');
  return res.json({ ok: true, onlineUsers: getOnlineUserNames() });
});

// ---- REAL-TIME WEBRTC VIDEO CALL SIGNALING (SSE + RELIABLE POLL FALLBACK) ----
app.get('/api/choy/rtc/poll', requireAuth, (req: AuthedRequest, res: Response) => {
  const user = req.choyUser!;
  const now = Date.now();
  touchUserPresence(user.name);
  pruneRtcQueue(now);

  const rawSince = Number(req.query.since);
  const since = Number.isFinite(rawSince) && rawSince > 0 ? rawSince : 0;
  const myNameLower = user.name.trim().toLowerCase();
  const minFreshTs = since === 0 ? now - 75_000 : 0;

  const matched = rtcSignalQueue.filter((item) => {
    if (item.seq <= since) return false;
    if (since === 0 && item.createdAtMs < minFreshTs) return false;
    if (item.senderUserId === user.id) return false;
    if (item.targetUserId) {
      return item.targetUserId === user.id;
    }
    if (item.targetMemberIds && item.targetMemberIds.length > 0) {
      return item.targetMemberIds.includes(user.id);
    }
    return (
      item.targetNameLower === 'vip group' ||
      item.targetNameLower === '' ||
      item.targetNameLower === myNameLower
    );
  });

  return res.json({
    signals: matched.map((m) => m.payload),
    latestSeq: rtcSignalSeq,
  });
});

const ipGeoCache = new Map<
  string,
  { lat: number; lng: number; label: string; fetchedAt: number }
>();

function isPrivateOrLocalIp(ip: string): boolean {
  const clean = ip.trim().toLowerCase();
  if (!clean) return true;
  if (
    clean === '::1' ||
    clean === 'localhost' ||
    clean.startsWith('127.') ||
    clean.startsWith('10.') ||
    clean.startsWith('192.168.') ||
    clean.startsWith('169.254.') ||
    clean.startsWith('0.') ||
    clean.startsWith('fc') ||
    clean.startsWith('fd') ||
    clean.startsWith('fe80:')
  ) {
    return true;
  }
  const m172 = clean.match(/^172\.(\d+)\./);
  if (m172) {
    const second = Number(m172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  return false;
}

function extractClientPublicIp(req: Request): string | null {
  const candidates: string[] = [];
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string') {
    for (const part of xff.split(',')) {
      candidates.push(part.trim());
    }
  } else if (Array.isArray(xff)) {
    for (const entry of xff) {
      for (const part of entry.split(',')) {
        candidates.push(part.trim());
      }
    }
  }
  const cfIp = req.headers['cf-connecting-ip'];
  if (typeof cfIp === 'string') candidates.push(cfIp.trim());
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string') candidates.push(realIp.trim());
  if (req.socket?.remoteAddress) candidates.push(req.socket.remoteAddress.trim());

  for (const raw of candidates) {
    const cleaned = raw.replace(/^::ffff:/i, '').replace(/^\[|\]$/g, '').trim();
    if (!cleaned || isPrivateOrLocalIp(cleaned)) continue;
    if (/^[0-9a-fA-F:.]{3,45}$/.test(cleaned)) {
      return cleaned;
    }
  }
  return null;
}

async function resolveIpGeolocation(
  ip: string
): Promise<{ lat: number; lng: number; label: string } | null> {
  const cached = ipGeoCache.get(ip);
  if (cached && Date.now() - cached.fetchedAt < 30 * 60 * 1000) {
    return { lat: cached.lat, lng: cached.lng, label: cached.label };
  }

  const fetchWithTimeout = async (url: string): Promise<Record<string, unknown> | null> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const resp = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: 'application/json', 'User-Agent': 'ChoyChat/2.6' },
      });
      if (!resp.ok) return null;
      return (await resp.json()) as Record<string, unknown>;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  };

  // Provider 1: ipwho.is (HTTPS, free, no API key)
  const p1 = await fetchWithTimeout(`https://ipwho.is/${encodeURIComponent(ip)}`);
  if (
    p1 &&
    p1.success !== false &&
    typeof p1.latitude === 'number' &&
    typeof p1.longitude === 'number' &&
    Number.isFinite(p1.latitude) &&
    Number.isFinite(p1.longitude)
  ) {
    const label = [p1.city, p1.region, p1.country_code]
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      .slice(0, 2)
      .join(', ') || 'IP Approx';
    const result = { lat: p1.latitude, lng: p1.longitude, label };
    ipGeoCache.set(ip, { ...result, fetchedAt: Date.now() });
    return result;
  }

  // Provider 2 fallback: ipapi.co (HTTPS, free, no API key)
  const p2 = await fetchWithTimeout(`https://ipapi.co/${encodeURIComponent(ip)}/json/`);
  if (
    p2 &&
    !p2.error &&
    typeof p2.latitude === 'number' &&
    typeof p2.longitude === 'number' &&
    Number.isFinite(p2.latitude) &&
    Number.isFinite(p2.longitude)
  ) {
    const label = [p2.city, p2.region, p2.country_code]
      .filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
      .slice(0, 2)
      .join(', ') || 'IP Approx';
    const result = { lat: p2.latitude, lng: p2.longitude, label };
    ipGeoCache.set(ip, { ...result, fetchedAt: Date.now() });
    return result;
  }

  return null;
}

app.post('/api/choy/gps/ping', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const { lat, lng, accuracy, speed, heading } = req.body || {};
    if (
      typeof lat !== 'number' ||
      typeof lng !== 'number' ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return res.status(400).json({ error: 'Valid lat and lng required' });
    }
    const safeAcc = typeof accuracy === 'number' && Number.isFinite(accuracy) && accuracy >= 0 ? accuracy : undefined;
    const safeSpeed = typeof speed === 'number' && Number.isFinite(speed) && speed >= 0 ? speed : undefined;
    const safeHeading =
      typeof heading === 'number' && Number.isFinite(heading) && heading >= 0 && heading <= 360 ? heading : undefined;
    await store.upsertLocation(user.id, user.name, lat, lng, safeAcc, safeSpeed, safeHeading, 'gps');
    broadcastGpsToAdmins(user.id);
    res.json({ success: true, source: 'gps' });
  } catch (err) {
    console.error('[GPS Ping Error]:', err);
    res.status(500).json({ error: 'Failed to record location' });
  }
});

app.post('/api/choy/gps/ip-ping', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const clientIp = extractClientPublicIp(req);
    if (!clientIp) {
      return res.json({ success: false, skipped: 'local_ip' });
    }
    const geo = await resolveIpGeolocation(clientIp);
    if (!geo) {
      return res.json({ success: false, skipped: 'ip_lookup_unavailable' });
    }
    const updated = await store.upsertLocation(
      user.id,
      user.name,
      geo.lat,
      geo.lng,
      5000,
      undefined,
      undefined,
      'ip',
      geo.label
    );
    if (updated) {
      broadcastGpsToAdmins(user.id);
    }
    return res.json({ success: updated, source: 'ip', label: geo.label });
  } catch (err) {
    console.error('[IP Fallback GPS Error]:', err);
    return res.status(500).json({ error: 'Failed to record IP location fallback' });
  }
});

app.get('/api/admin/gps/locations', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    const [locations, users] = await Promise.all([store.getAllLocations(), store.listUsers(true)]);
    const avatarById = new Map<string, string | undefined>();
    for (const u of users) {
      avatarById.set(u.id, u.avatar);
    }
    res.json({
      locations: locations.map((l) => ({
        ...l,
        avatar: avatarById.get(l.userId),
      })),
    });
  } catch (err) {
    console.error('[Get GPS Locations Error]:', err);
    res.status(500).json({ error: 'Failed to fetch locations' });
  }
});

// Emoji Link Vault & App Icon Auto-Sync Endpoints
app.get('/api/choy/emoji-links', requireAuth, async (_req: AuthedRequest, res: Response) => {
  try {
    const emojiLinks = await store.listEmojiLinks();
    const activeEmojiLink = emojiLinks.find((l) => l.pinnedToAppIcon) || emojiLinks[0] || null;
    return res.json({ emojiLinks, activeEmojiLink });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load emoji links' });
  }
});

app.post('/api/choy/emoji-links', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const rawEmoji = typeof req.body?.emojiCode === 'string' ? req.body.emojiCode.trim() : '';
    const safeUrl = sanitizeWebsiteUrl(req.body?.targetUrl);
    if (!rawEmoji || rawEmoji.length > 64) {
      return res.status(400).json({ error: 'Valid emoji code (1–64 chars) is required' });
    }
    if (!safeUrl) {
      return res.status(400).json({ error: 'Valid http:// or https:// live website URL is required' });
    }
    const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const title = (rawTitle || 'Choy Chat Live').slice(0, 80);
    const iconUrl = sanitizeMediaUrl(req.body?.iconUrl) || DEFAULT_PROFILE_ICON;
    const pinnedToAppIcon = req.body?.pinnedToAppIcon !== false;
    const autoPush = req.body?.autoPush !== false;

    const saved = await store.createEmojiLink({
      emojiCode: rawEmoji,
      targetUrl: safeUrl,
      title,
      iconUrl,
      pinnedToAppIcon,
      createdBy: user.name,
    });
    const emojiLinks = await store.listEmojiLinks();
    const activeEmojiLink = emojiLinks.find((l) => l.pinnedToAppIcon) || emojiLinks[0] || null;

    broadcastSync('emoji-links');
    if (autoPush) {
      sendWebPushToTarget('VIP Group', user.id, {
        title: `${saved.emojiCode} ${saved.title}`,
        body: 'Live app emoji link updated & synced to App Icon!',
        url: `/go?e=${encodeURIComponent(saved.emojiCode)}`,
        icon: getSafePushIcon(saved.iconUrl),
        tag: 'choy-emoji-link',
      }).catch(() => {});
    }

    return res.status(201).json({ link: saved, emojiLinks, activeEmojiLink });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save emoji link' });
  }
});

app.post('/api/choy/emoji-links/:id/pin', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const pinned = await store.pinEmojiLink(req.params.id);
    if (!pinned) {
      return res.status(404).json({ error: 'Emoji link not found' });
    }
    const emojiLinks = await store.listEmojiLinks();
    broadcastSync('emoji-links');
    if (req.body?.autoPush !== false) {
      sendWebPushToTarget('VIP Group', user.id, {
        title: `${pinned.emojiCode} ${pinned.title}`,
        body: 'App Icon Emoji Link pinned & synced across devices!',
        url: `/go?e=${encodeURIComponent(pinned.emojiCode)}`,
        icon: getSafePushIcon(pinned.iconUrl),
        tag: 'choy-emoji-link',
      }).catch(() => {});
    }
    return res.json({ link: pinned, emojiLinks, activeEmojiLink: pinned });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to pin emoji link' });
  }
});

app.delete('/api/choy/emoji-links/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const ok = await store.deleteEmojiLink(req.params.id);
    if (!ok) {
      return res.status(404).json({ error: 'Emoji link not found' });
    }
    const emojiLinks = await store.listEmojiLinks();
    const activeEmojiLink = emojiLinks.find((l) => l.pinnedToAppIcon) || emojiLinks[0] || null;
    broadcastSync('emoji-links');
    return res.json({ deleted: true, emojiLinks, activeEmojiLink });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete emoji link' });
  }
});

// Public Rich Preview & Redirect for Shared Emoji Links (/go?e=...)
app.get('/go', async (req: Request, res: Response) => {
  try {
    const codeParam = typeof req.query?.e === 'string' ? req.query.e.trim() : '';
    const resolved = await store.resolveEmojiLink(codeParam);
    const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
    const host = String(req.headers['x-forwarded-host'] || req.get('host') || 'choychat.onrender.com').split(',')[0].trim();
    const baseOrigin = `${proto}://${host}`;

    const safeTargetUrl = sanitizeWebsiteUrl(resolved?.targetUrl) || baseOrigin;
    const emojiCode = resolved?.emojiCode || codeParam || '🔐🟢💬✨🚀';
    const title = resolved?.title || 'Choy Chat Live App';
    const rawIcon = resolved?.iconUrl || DEFAULT_PROFILE_ICON;
    const absoluteIconUrl =
      rawIcon.startsWith('http://') || rawIcon.startsWith('https://')
        ? rawIcon
        : `${baseOrigin}${rawIcon.startsWith('/') ? rawIcon : '/' + rawIcon}`;

    const escapedTitle = escapeHtml(`${emojiCode} ${title}`);
    const escapedDesc = escapeHtml(`Tap to open ${title} (${emojiCode}) • Live App Link`);
    const escapedIcon = escapeHtml(absoluteIconUrl);
    const escapedTarget = escapeHtml(safeTargetUrl);
    const escapedEmoji = escapeHtml(emojiCode);

    return res
      .status(200)
      .setHeader('Content-Type', 'text/html; charset=utf-8')
      .send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapedTitle}</title>
    <meta name="description" content="${escapedDesc}" />
    <meta property="og:title" content="${escapedTitle}" />
    <meta property="og:description" content="${escapedDesc}" />
    <meta property="og:image" content="${escapedIcon}" />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapedTitle}" />
    <meta name="twitter:description" content="${escapedDesc}" />
    <meta name="twitter:image" content="${escapedIcon}" />
  </head>
  <body style="margin:0;min-height:100vh;background:#022c22;color:#ecfdf5;font-family:system-ui,-apple-system,sans-serif;display:flex;align-items:center;justify-content:center;padding:24px;">
    <div style="max-width:380px;width:100%;background:#064e3b;border:1px solid rgba(52,211,153,0.45);border-radius:24px;padding:28px;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,0.45);">
      <div style="position:relative;display:inline-block;margin-bottom:16px;">
        <img src="${escapedIcon}" alt="" style="width:128px;height:160px;object-fit:contain;border-radius:18px;border:2px solid #34d399;background:#022c22;padding:4px;" />
        <div style="margin-top:-18px;display:inline-block;background:#022c22;border:2px solid #fbbf24;border-radius:999px;padding:6px 14px;font-size:22px;letter-spacing:2px;box-shadow:0 6px 18px rgba(0,0,0,0.4);">
          ${escapedEmoji}
        </div>
      </div>
      <h1 style="margin:8px 0 6px;font-size:18px;font-weight:800;color:#ffffff;">${escapeHtml(title)}</h1>
      <p style="margin:0 0 18px;font-size:12px;color:#a7f3d0;">Redirecting to live website...</p>
      <a href="${escapedTarget}" rel="noopener noreferrer" style="display:inline-block;width:100%;box-sizing:border-box;padding:12px 18px;border-radius:14px;background:#34d399;color:#022c22;font-weight:800;font-size:14px;text-decoration:none;">
        Open Live Website →
      </a>
    </div>
    <script>
      setTimeout(function () {
        window.location.replace(${JSON.stringify(safeTargetUrl)});
      }, 450);
    </script>
  </body>
</html>`);
  } catch {
    return res.redirect('/');
  }
});

app.post('/api/choy/rtc/signal', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    touchUserPresence(user.name);
    const type = typeof req.body?.type === 'string' ? req.body.type.trim() : '';
    const allowedTypes = [
      'offer',
      'answer',
      'ice',
      'hangup',
      'decline',
      'group_invite',
      'group_join',
      'group_here',
      'group_leave',
    ];
    if (!allowedTypes.includes(type)) {
      return res.status(400).json({ error: 'Invalid signaling event type' });
    }
    const callId = typeof req.body?.callId === 'string' ? req.body.callId.trim().slice(0, 80) : '';
    const roomId = typeof req.body?.roomId === 'string' ? req.body.roomId.trim().slice(0, 80) : 'VIP Group';
    const targetUserId =
      typeof req.body?.targetUserId === 'string' && req.body.targetUserId.trim()
        ? req.body.targetUserId.trim().slice(0, 128)
        : undefined;
    const targetName =
      typeof req.body?.targetName === 'string' && req.body.targetName.trim()
        ? req.body.targetName.trim().slice(0, 80)
        : roomId;
    const callMode: 'direct' | 'group' =
      req.body?.callMode === 'group' ||
      type.startsWith('group_') ||
      roomId.trim().toLowerCase() === 'vip group' ||
      roomId.startsWith('grp_')
        ? 'group'
        : 'direct';

    if (!callId) {
      return res.status(400).json({ error: 'callId is required' });
    }

    let customGroup: StoredChatGroup | null = null;
    if (roomId.startsWith('grp_')) {
      customGroup = await store.getChatGroupById(roomId);
      if (!customGroup) {
        return res.status(404).json({ error: 'Group chat not found' });
      }
      const isMember =
        user.role === 'admin' ||
        customGroup.createdById === user.id ||
        (customGroup.adminId || customGroup.createdById) === user.id ||
        customGroup.memberIds.includes(user.id);
      if (!isMember) {
        return res.status(403).json({ error: 'You are not a member of this group.' });
      }
    }

    const resolvedGroupName =
      typeof req.body?.groupName === 'string' && req.body.groupName.trim()
        ? req.body.groupName.trim().slice(0, 80)
        : customGroup?.name || (roomId.trim().toLowerCase() === 'vip group' ? 'VIP Group' : targetName);

    if (type === 'offer' && !targetUserId && user.role !== 'admin' && !customGroup) {
      const targetLower = targetName.toLowerCase();
      if (targetLower !== 'vip group' && targetLower !== 'choy admin') {
        const allUsers = await store.listUsers(false);
        const targetUser = allUsers.find((u) => u.name.trim().toLowerCase() === targetLower);
        if (targetUser && !canViewerSeeUser(user, targetUser)) {
          return res.status(403).json({ error: 'User is outside your assigned newsfeed channel.' });
        }
      }
    }

    // Track active group calls on server so late joiners see a Join Call banner
    const now = Date.now();
    if (callMode === 'group') {
      const roomKey = roomId.trim();
      if (type === 'group_invite' || type === 'group_join' || type === 'group_here') {
        let entry = activeGroupCallsMap.get(roomKey);
        if (!entry || entry.callId !== callId) {
          if (type === 'group_invite' || !entry) {
            entry = {
              callId,
              roomId: roomKey,
              groupName: resolvedGroupName,
              hostUserId: user.id,
              hostUserName: user.name,
              startedAtMs: now,
              participants: new Map(),
            };
            activeGroupCallsMap.set(roomKey, entry);
          }
        }
        if (entry && entry.callId === callId) {
          entry.participants.set(user.id, { userId: user.id, userName: user.name, lastSeenMs: now });
          if (type === 'group_invite' || type === 'group_join') {
            broadcastSync('calls');
          }
        }
      } else if (type === 'group_leave' || type === 'hangup') {
        const entry = activeGroupCallsMap.get(roomKey);
        if (entry && entry.callId === callId) {
          entry.participants.delete(user.id);
          if (entry.participants.size === 0) {
            activeGroupCallsMap.delete(roomKey);
          }
          broadcastSync('calls');
        }
      }
    }

    const groupMemberIds =
      customGroup && !targetUserId
        ? Array.from(
            new Set([...customGroup.memberIds, customGroup.createdById, customGroup.adminId || customGroup.createdById])
          )
        : undefined;

    const result = sendRtcSignal(
      targetName,
      user.id,
      {
        type,
        callId,
        roomId,
        callMode,
        groupName: callMode === 'group' ? resolvedGroupName : undefined,
        targetUserId,
        targetName,
        fromUserId: user.id,
        fromUserName: user.name,
        sdp: req.body?.sdp ?? undefined,
        candidate: req.body?.candidate ?? undefined,
        ts: now,
      },
      {
        targetUserId,
        targetMemberIds: groupMemberIds,
      }
    );

    // Wake closed/backgrounded devices on mobile data with Caller Profile Icon alert
    if (type === 'offer' && callMode === 'direct') {
      void sendWebPushToTarget(
        targetName,
        user.id,
        {
          kind: 'call',
          title: `Incoming Video Call · ${user.name}`,
          body: `${user.name} is calling you on Choy Chat. Tap Answer to join live video.`,
          icon: getSafePushIcon(user.avatar),
          badge: '/pwa-192x192.png',
          tag: `choy-call-${callId}`,
          callId,
          roomId,
          callerName: user.name,
          url: `/?incomingCall=${encodeURIComponent(callId)}&caller=${encodeURIComponent(
            user.name
          )}&room=${encodeURIComponent(roomId)}`,
        },
        'high'
      );
    } else if (type === 'group_invite') {
      void sendWebPushToTarget(
        customGroup ? '' : 'VIP Group',
        user.id,
        {
          kind: 'call',
          title: `Group Video Call · ${resolvedGroupName}`,
          body: `${user.name} started a group video call in ${resolvedGroupName}. Tap Answer to join!`,
          icon: getSafePushIcon(user.avatar),
          badge: '/pwa-192x192.png',
          tag: `choy-call-${callId}`,
          callId,
          roomId,
          groupName: resolvedGroupName,
          callMode: 'group',
          callerName: user.name,
          url: `/?incomingCall=${encodeURIComponent(callId)}&caller=${encodeURIComponent(
            user.name
          )}&room=${encodeURIComponent(roomId)}&callMode=group`,
        },
        'high',
        groupMemberIds
      );
    } else if (type === 'hangup' || type === 'decline' || (type === 'group_leave' && !activeGroupCallsMap.has(roomId.trim()))) {
      void sendWebPushToTarget(
        targetName,
        user.id,
        {
          kind: 'call_ended',
          callId,
          callerName: user.name,
        },
        'high',
        groupMemberIds
      );
    }

    return res.json({ ok: true, ...result });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Signaling failed' });
  }
});

app.get('/api/choy/state', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    touchUserPresence(user.name);
    const isAdmin = user.role === 'admin';
    const [posts, allMessages, allUsers, knowledge, leaderboard, emojiLinks, newsfeedConfig, allAnnouncements, rawChatGroups, userDashboard, userDashboardMeta, choyProgramsConfig, musicTracks, longVideos, rawProfileNotes, allAngpaos, allSplitBills] = await Promise.all([
      store.listPosts(),
      store.listMessages(),
      store.listUsers(isAdmin),
      store.listKnowledge(),
      store.getPublicLeaderboard(),
      store.listEmojiLinks(),
      store.getNewsfeedConfig(),
      store.listAnnouncements(),
      store.listChatGroupsForUser(user.id, isAdmin),
      processDueTrialAutoDeduct(user.id),
      store.listUserDashboardMeta(),
      store.getChoyProgramsConfig(),
      store.listMusicTracks(),
      store.listLongVideos(),
      store.listActiveProfileNotes(),
      store.listChatAngpaos(),
      store.listChatSplitBills(),
    ]);
    const activeEmojiLink = emojiLinks.find((l) => l.pinnedToAppIcon) || emojiLinks[0] || null;

    const visibleUsers = isAdmin
      ? allUsers
      : allUsers.filter((candidate) => canViewerSeeUser(user, candidate));
    const visibleUserIds = new Set(visibleUsers.map((u) => u.id));
    const visibleUserNamesLower = new Set(visibleUsers.map((u) => u.name.trim().toLowerCase()));
    const allUsersById = new Map(allUsers.map((u) => [u.id, u]));

    const chatGroups = rawChatGroups.map((g) => ({
      ...g,
      members: g.memberIds
        .map((id) => allUsersById.get(id))
        .filter((u): u is NonNullable<typeof u> => Boolean(u))
        .map((u) => ({ id: u.id, name: u.name, avatar: u.avatar })),
    }));
    const memberGroupIdSet = new Set(chatGroups.map((g) => g.id));

    const myNameLower = user.name.trim().toLowerCase();
    const messages = isAdmin
      ? allMessages
      : allMessages.filter((m) => {
          if (memberGroupIdSet.has(m.roomId)) {
            return true;
          }
          const roomLower = m.roomId.trim().toLowerCase();
          const senderLower = m.senderName.trim().toLowerCase();
          const isSenderVisible =
            m.senderId === 'system' ||
            m.senderId === user.id ||
            visibleUserIds.has(m.senderId) ||
            visibleUserNamesLower.has(senderLower);
          if (roomLower === 'vip group') {
            return isSenderVisible;
          }
          if (m.senderId === user.id || senderLower === myNameLower) {
            return roomLower === 'choy admin' || visibleUserNamesLower.has(roomLower);
          }
          if (roomLower === myNameLower) {
            return isSenderVisible;
          }
          return false;
        });

    const filteredPosts = isAdmin
      ? posts
      : posts.filter((p) => canViewerSeePost(user, p));

    const visibleAnnouncements = isAdmin
      ? allAnnouncements
      : allAnnouncements.filter((a) => canViewerSeeAnnouncement(user, a));

    const activeGroupCalls = getActiveGroupCallsSnapshot().filter(
      (c) => isAdmin || c.roomId.toLowerCase() === 'vip group' || memberGroupIdSet.has(c.roomId)
    );

    let ledger = undefined;
    let settings = undefined;
    if (isAdmin) {
      [ledger, settings] = await Promise.all([store.listLedger(), store.getSettings()]);
    }

    const canAccessRoomExtra = (roomId: string) => {
      if (isAdmin) return true;
      if (memberGroupIdSet.has(roomId)) return true;
      const roomLower = roomId.trim().toLowerCase();
      if (roomLower === 'vip group' || roomLower === 'choy admin') return true;
      if (roomLower === myNameLower) return true;
      if (visibleUserNamesLower.has(roomLower)) return true;
      return false;
    };
    const chatAngpaos = allAngpaos.filter((a) => canAccessRoomExtra(a.roomId) || a.creatorId === user.id);
    const chatSplitBills = allSplitBills.filter((s) => canAccessRoomExtra(s.roomId) || s.creatorId === user.id);

    return res.json({
      storageMode: store.storageMode,
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        role: user.role,
        status: user.status,
        blockedUsers: user.blockedUsers,
        avatar: user.avatar,
        newsfeed: normalizeUserNewsfeed(user.newsfeed),
        readReceiptsEnabled: user.readReceiptsEnabled !== false,
      },
      posts: filteredPosts.map((p) =>
        p.mediaUrl ? { ...p, mediaUrl: rewriteBrokenR2MediaUrl(p.mediaUrl) } : p
      ),
      messages: messages.map((m) => ({
        ...m,
        seenBy: Array.isArray(m.seenBy) ? m.seenBy : [],
        ...(m.mediaUrl ? { mediaUrl: rewriteBrokenR2MediaUrl(m.mediaUrl) } : {}),
      })),
      chatGroups,
      chatAngpaos,
      chatSplitBills,
      activeGroupCalls,
      users: visibleUsers,
      knowledge,
      leaderboard,
      emojiLinks,
      activeEmojiLink,
      newsfeedConfig,
      choyProgramsConfig,
      announcements: visibleAnnouncements,
      onlineUsers: getOnlineUserNames(),
      userDashboard: sanitizeUserDashboardForClient(userDashboard),
      userDashboardMeta,
      musicTracks,
      longVideos,
      profileNotes: Object.fromEntries(
        Object.entries(rawProfileNotes).filter(([uid]) => isAdmin || visibleUserIds.has(uid) || uid === user.id)
      ),
      ...(isAdmin ? { ledger, settings } : {}),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load synced state' });
  }
});

app.post('/api/choy/posts', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
    const safeUrl = sanitizeMediaUrl(req.body?.mediaUrl);
    if ((!content && !safeUrl) || content.length > 2000) {
      return res.status(400).json({ error: 'Post text or an image/video is required (max 2000 chars)' });
    }
    const rawType = req.body?.mediaType;
    const mediaType: 'text' | 'image' | 'video' =
      rawType === 'image' || rawType === 'video' ? rawType : 'text';
    const rawCat = req.body?.category;
    const category: 'feed' | 'myday' | 'video' | 'reel' =
      rawCat === 'myday' || rawCat === 'video' || rawCat === 'reel' ? rawCat : 'feed';
    const userNf = normalizeUserNewsfeed(user.newsfeed);
    let postNewsfeed: NewsfeedChannel = userNf;
    if (user.role === 'admin') {
      const rawNf = typeof req.body?.newsfeed === 'string' ? req.body.newsfeed.trim().toLowerCase() : '';
      if (rawNf === 'feed_a' || rawNf === 'feed_b' || rawNf === 'feed_c' || rawNf === 'feed_bc' || rawNf === 'both') {
        postNewsfeed = rawNf;
      }
    } else {
      postNewsfeed = userNf;
    }

    const musicUrl = typeof req.body?.musicUrl === 'string' ? req.body.musicUrl.trim() : undefined;
    const musicTitle = typeof req.body?.musicTitle === 'string' ? req.body.musicTitle.trim() : undefined;
    const safeHandle = user.name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 18) || 'member';
    const post = await store.createPost({
      authorId: user.id,
      authorName: user.name,
      authorHandle: `@${safeHandle}`,
      authorAvatar: user.avatar || DEFAULT_PROFILE_ICON,
      content,
      mediaUrl: safeUrl,
      mediaType: safeUrl ? mediaType : 'text',
      musicUrl: musicUrl || undefined,
      musicTitle: musicTitle || undefined,
      category,
      newsfeed: postNewsfeed,
    });
    broadcastSync('posts');
    return res.status(201).json(post);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create post' });
  }
});

app.delete('/api/choy/posts/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const ok = await store.deletePost(req.params.id, user.id, user.role === 'admin');
    if (!ok) return res.status(404).json({ error: 'Post not found or not authorized' });
    broadcastSync('posts');
    return res.json({ deleted: true });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete post' });
  }
});

app.post('/api/choy/posts/views', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const postIds = Array.isArray(req.body?.postIds) ? req.body.postIds.map(String) : [];
    if (postIds.length === 0) {
      return res.json({ recorded: 0 });
    }
    const recorded = await store.recordPostViews(postIds, user.id);
    if (recorded > 0) {
      broadcastSync('posts');
    }
    return res.json({ recorded });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to record post views' });
  }
});

app.post('/api/choy/posts/:id/like', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const updated = await store.togglePostLike(req.params.id, user.id);
    if (!updated) return res.status(404).json({ error: 'Post not found' });
    broadcastSync('posts');
    return res.json(updated);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to toggle like' });
  }
});

app.post('/api/choy/posts/:id/comments', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!text || text.length > 500) {
      return res.status(400).json({ error: 'Comment text is required (max 500 characters)' });
    }
    const updated = await store.addPostComment(
      req.params.id,
      { id: user.id, name: user.name, avatar: user.avatar || DEFAULT_PROFILE_ICON },
      text
    );
    if (!updated) return res.status(404).json({ error: 'Post not found' });
    broadcastSync('posts');
    return res.status(201).json(updated);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to add comment' });
  }
});

app.delete('/api/choy/posts/:id/comments/:commentId', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const updated = await store.deletePostComment(
      req.params.id,
      req.params.commentId,
      user.id,
      user.role === 'admin'
    );
    if (!updated) return res.status(404).json({ error: 'Comment not found or not authorized' });
    broadcastSync('posts');
    return res.json(updated);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete comment' });
  }
});

app.post('/api/choy/posts/:id/share', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const updated = await store.incrementPostShare(req.params.id);
    if (!updated) return res.status(404).json({ error: 'Post not found' });
    broadcastSync('posts');
    return res.json(updated);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to record share' });
  }
});

const STORY_REACTION_EMOJIS = new Set(['❤️', '🔥', '😂', '👏', '🤩', '😍', '🙌']);

app.post('/api/choy/posts/:id/story-react', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const postId = String(req.params.id || '').trim();
    const rawEmoji = typeof req.body?.emoji === 'string' ? req.body.emoji.trim() : '❤️';
    const emoji = STORY_REACTION_EMOJIS.has(rawEmoji) ? rawEmoji : '❤️';

    const posts = await store.listPosts();
    const targetPost = posts.find((p) => p.id === postId);
    if (!targetPost) {
      return res.status(404).json({ error: 'Story post not found.' });
    }
    if (user.role !== 'admin' && !canViewerSeePost(user, targetPost)) {
      return res.status(403).json({ error: 'You cannot react to this story.' });
    }

    const now = new Date().toISOString();
    const updatedPost = await store.savePostStoryReaction(postId, {
      userId: user.id,
      userName: user.name,
      emoji,
      createdAt: now,
    });
    if (!updatedPost) {
      return res.status(404).json({ error: 'Story post not found.' });
    }

    const rewardResult = await runWithLock(`user:${user.id}`, async () => {
      const dash = await store.getUserDashboard(user.id);
      const todayUtc = now.slice(0, 10);
      const countToday = dash.storyReactionDate === todayUtc ? Number(dash.storyReactionCount || 0) : 0;
      const rewardedIds = Array.isArray(dash.storyRewardedPostIds) ? dash.storyRewardedPostIds : [];
      const alreadyRewarded = rewardedIds.includes(postId);
      const isOwnPost = targetPost.authorId === user.id;

      let coinsAwarded = 0;
      const vipDoubled = isVipCrownActive(dash);
      if (!isOwnPost && !alreadyRewarded && countToday < 5) {
        coinsAwarded = vipDoubled ? 4 : 2;
        dash.choyWalletBalance = Math.round((Number(dash.choyWalletBalance || 0) + coinsAwarded) * 100) / 100;
        dash.storyReactionDate = todayUtc;
        dash.storyReactionCount = countToday + 1;
        dash.storyRewardedPostIds = [...rewardedIds, postId].slice(-200);
        dash.transactions = [
          {
            id: `tx_sr_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
            walletType: 'choy_wallet' as const,
            kind: 'reward' as const,
            amount: coinsAwarded,
            note: `Story Reaction (${emoji}) on ${targetPost.authorName}'s MyDay${vipDoubled ? ' · 2× VIP Crown Bonus' : ''}`,
            createdAt: now,
          },
          ...dash.transactions,
        ].slice(0, 60);
        await store.saveUserDashboard(dash);
        await store.recordChoyBankFlow({
          asset: 'coins',
          direction: 'user_in',
          amount: coinsAwarded,
          userId: user.id,
          userName: user.name,
          source: 'story_reaction_reward',
          note: `Story Reaction Reward (+${coinsAwarded} CHOY${vipDoubled ? ' VIP 2x' : ''})`,
        });
      }
      return {
        coinsAwarded,
        vipDoubled,
        remainingRewardsToday: Math.max(0, 5 - (dash.storyReactionDate === todayUtc ? Number(dash.storyReactionCount || 0) : 0)),
        userDashboard: sanitizeUserDashboardForClient(dash),
      };
    });

    broadcastSync('posts');
    if (rewardResult.coinsAwarded > 0) {
      broadcastSync('users');
    }
    return res.json({
      ok: true,
      post: updatedPost,
      ...rewardResult,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to react to story.' });
  }
});

app.post('/api/choy/groups', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const rawName = typeof req.body?.name === 'string' ? req.body.name.replace(/[\x00-\x1f\x7f]/g, '').trim() : '';
    if (rawName.length < 2 || rawName.length > 60) {
      return res.status(400).json({ error: 'Group name must be between 2 and 60 characters.' });
    }
    const rawMemberIds = Array.isArray(req.body?.memberIds) ? req.body.memberIds.map(String) : [];
    const allUsers = await store.listUsers(true);
    const allUsersById = new Map(allUsers.map((u) => [u.id, u]));

    const validMemberIds = new Set<string>([user.id]);
    for (const id of rawMemberIds) {
      const candidate = allUsersById.get(id.trim());
      if (!candidate) continue;
      if (user.role !== 'admin' && !canViewerSeeUser(user, candidate)) continue;
      validMemberIds.add(candidate.id);
    }

    if (validMemberIds.size < 2) {
      return res.status(400).json({ error: 'Please select at least 1 other member for the group chat.' });
    }

    const group = await store.createChatGroup({
      name: rawName,
      memberIds: Array.from(validMemberIds),
      createdById: user.id,
      createdByName: user.name,
    });

    await store.createMessage({
      senderId: 'system',
      senderName: 'Choy System',
      roomId: group.id,
      text: `${user.name} created group "${group.name}" with ${group.memberIds.length} members.`,
      mediaType: 'text',
    });

    broadcastSync('groups');
    broadcastSync('messages');

    const members = group.memberIds
      .map((id) => allUsersById.get(id))
      .filter((u): u is NonNullable<typeof u> => Boolean(u))
      .map((u) => ({ id: u.id, name: u.name, avatar: u.avatar }));

    return res.status(201).json({ group: { ...group, members } });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create group chat' });
  }
});

app.patch('/api/choy/groups/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const groupId = String(req.params.id || '').trim();
    const existing = await store.getChatGroupById(groupId);
    if (!existing) {
      return res.status(404).json({ error: 'Group chat not found' });
    }
    const currentAdminId = existing.adminId || existing.createdById;
    const canManage = user.role === 'admin' || currentAdminId === user.id;
    if (!canManage) {
      return res.status(403).json({ error: 'Only the group admin can update group settings.' });
    }

    const hasNameUpdate = req.body?.name !== undefined;
    const hasAdminUpdate = req.body?.adminId !== undefined;
    if (!hasNameUpdate && !hasAdminUpdate) {
      return res.status(400).json({ error: 'No group changes were provided.' });
    }

    const patch: { name?: string; adminId?: string; adminName?: string } = {};
    if (hasNameUpdate) {
      const rawName = typeof req.body.name === 'string' ? req.body.name.replace(/[\x00-\x1f\x7f]/g, '').trim() : '';
      if (rawName.length < 2 || rawName.length > 60) {
        return res.status(400).json({ error: 'Group name must be between 2 and 60 characters.' });
      }
      patch.name = rawName;
    }

    const allUsers = await store.listUsers(true);
    const allUsersById = new Map(allUsers.map((u) => [u.id, u]));

    if (hasAdminUpdate) {
      const nextAdminId = typeof req.body.adminId === 'string' ? req.body.adminId.trim() : '';
      if (!nextAdminId || !existing.memberIds.includes(nextAdminId)) {
        return res.status(400).json({ error: 'Selected admin must be a current member of this group.' });
      }
      const targetAdmin = allUsersById.get(nextAdminId);
      if (!targetAdmin || (user.role !== 'admin' && !canViewerSeeUser(user, targetAdmin))) {
        return res.status(404).json({ error: 'Selected member account was not found.' });
      }
      patch.adminId = targetAdmin.id;
      patch.adminName = targetAdmin.name;
    }

    const updated = await store.updateChatGroupDetails(groupId, patch);
    if (!updated) {
      return res.status(404).json({ error: 'Group chat not found' });
    }

    const notices: string[] = [];
    if (patch.name && updated.name !== existing.name) {
      notices.push(`${user.name} renamed the group to "${updated.name}".`);
      const activeCall = activeGroupCallsMap.get(groupId);
      if (activeCall) {
        activeCall.groupName = updated.name;
        broadcastSync('calls');
      }
    }
    if (patch.adminId && updated.adminId !== currentAdminId) {
      notices.push(`${user.name} transferred group admin to ${updated.adminName || 'a member'}.`);
    }

    for (const notice of notices) {
      await store.createMessage({
        senderId: 'system',
        senderName: 'Choy System',
        roomId: updated.id,
        text: notice,
        mediaType: 'text',
      });
    }

    broadcastSync('groups');
    if (notices.length > 0) {
      broadcastSync('messages');
    }

    const members = updated.memberIds
      .map((id) => allUsersById.get(id))
      .filter((u): u is NonNullable<typeof u> => Boolean(u))
      .map((u) => ({ id: u.id, name: u.name, avatar: u.avatar }));

    return res.json({ group: { ...updated, members } });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update group' });
  }
});

app.patch('/api/choy/groups/:id/members', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const groupId = String(req.params.id || '').trim();
    const existing = await store.getChatGroupById(groupId);
    if (!existing) {
      return res.status(404).json({ error: 'Group chat not found' });
    }
    const groupAdminId = existing.adminId || existing.createdById;
    const isCreatorOrAdmin = user.role === 'admin' || groupAdminId === user.id;
    const isCurrentMember = existing.memberIds.includes(user.id);
    if (!isCreatorOrAdmin && !isCurrentMember) {
      return res.status(403).json({ error: 'Not authorized to update this group.' });
    }

    const addMemberIds = Array.isArray(req.body?.addMemberIds) ? req.body.addMemberIds.map(String) : [];
    const removeMemberId = typeof req.body?.removeMemberId === 'string' ? req.body.removeMemberId.trim() : '';

    const allUsers = await store.listUsers(true);
    const allUsersById = new Map(allUsers.map((u) => [u.id, u]));

    const nextSet = new Set(existing.memberIds);
    if (addMemberIds.length > 0) {
      for (const id of addMemberIds) {
        const candidate = allUsersById.get(id.trim());
        if (!candidate) continue;
        if (user.role !== 'admin' && !canViewerSeeUser(user, candidate)) continue;
        nextSet.add(candidate.id);
      }
    }
    if (removeMemberId) {
      if (removeMemberId !== user.id && !isCreatorOrAdmin) {
        return res.status(403).json({ error: 'Only the group admin can remove other members.' });
      }
      if (removeMemberId === groupAdminId && existing.memberIds.length > 1) {
        return res.status(400).json({ error: 'Transfer group admin to another member before removing or leaving.' });
      }
      nextSet.delete(removeMemberId);
    }

    const updated = await store.updateChatGroupMembers(groupId, Array.from(nextSet));
    if (!updated) {
      return res.status(404).json({ error: 'Group chat not found' });
    }
    broadcastSync('groups');
    const members = updated.memberIds
      .map((id) => allUsersById.get(id))
      .filter((u): u is NonNullable<typeof u> => Boolean(u))
      .map((u) => ({ id: u.id, name: u.name, avatar: u.avatar }));
    return res.json({ group: { ...updated, members } });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update group members' });
  }
});

app.delete('/api/choy/groups/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const groupId = String(req.params.id || '').trim();
    const existing = await store.getChatGroupById(groupId);
    if (!existing) {
      return res.status(404).json({ error: 'Group chat not found' });
    }
    const groupAdminId = existing.adminId || existing.createdById;
    if (user.role !== 'admin' && groupAdminId !== user.id) {
      return res.status(403).json({ error: 'Only the group admin can delete this group.' });
    }
    const deleted = await store.deleteChatGroup(groupId);
    if (!deleted) {
      return res.status(404).json({ error: 'Group chat not found' });
    }
    activeGroupCallsMap.delete(groupId);
    broadcastSync('groups');
    broadcastSync('messages');
    return res.json({ ok: true, deletedId: groupId });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete group chat' });
  }
});

app.post('/api/choy/messages', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const rawRoomId = typeof req.body?.roomId === 'string' ? req.body.roomId.trim() : '';
    if (!rawRoomId || rawRoomId.length > 80 || /[\x00-\x1f\x7f]/.test(rawRoomId)) {
      return res.status(400).json({ error: 'Invalid chat room' });
    }

    let resolvedGroup: StoredChatGroup | null = null;
    let resolvedRoomId = (ALLOWED_CHAT_ROOMS as readonly string[]).find(
      (r) => r.toLowerCase() === rawRoomId.toLowerCase()
    );
    if (!resolvedRoomId && rawRoomId.startsWith('grp_')) {
      const group = await store.getChatGroupById(rawRoomId);
      if (group) {
        const isMember =
          user.role === 'admin' ||
          group.createdById === user.id ||
          (group.adminId || group.createdById) === user.id ||
          group.memberIds.includes(user.id);
        if (!isMember) {
          return res.status(403).json({ error: 'You are not a member of this group chat.' });
        }
        resolvedGroup = group;
        resolvedRoomId = group.id;
      }
    }
    if (!resolvedRoomId) {
      const allUsers = await store.listUsers(true);
      const matchedUser = allUsers.find((u) => u.name.trim().toLowerCase() === rawRoomId.toLowerCase());
      if (matchedUser) {
        if (!canViewerSeeUser(user, matchedUser)) {
          return res.status(403).json({ error: 'You can only message users in your assigned newsfeed channel.' });
        }
        resolvedRoomId = matchedUser.name.trim();
      }
    }
    if (!resolvedRoomId) {
      return res.status(400).json({ error: 'Chat recipient not found' });
    }

    const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 2000) : '';
    const safeUrl = sanitizeMediaUrl(req.body?.mediaUrl);
    if (!text && !safeUrl) {
      return res.status(400).json({ error: 'Message text or valid media is required' });
    }
    const rawType = req.body?.mediaType;
    const mediaType: 'text' | 'image' | 'video' | 'audio' | 'file' =
      rawType === 'image' || rawType === 'video' || rawType === 'audio' || rawType === 'file' ? rawType : 'text';
    const transcript = typeof req.body?.transcript === 'string' ? req.body.transcript.trim().slice(0, 2000) : undefined;
    let replyTo: MessageReplyRef | undefined;
    if (req.body?.replyTo && typeof req.body.replyTo === 'object') {
      const rId = typeof req.body.replyTo.id === 'string' ? req.body.replyTo.id.trim().slice(0, 80) : '';
      const rSender = typeof req.body.replyTo.senderName === 'string' ? req.body.replyTo.senderName.trim().slice(0, 80) : '';
      const rText = typeof req.body.replyTo.text === 'string' ? req.body.replyTo.text.trim().slice(0, 240) : '';
      const rMediaType = req.body.replyTo.mediaType;
      if (rId && rSender) {
        replyTo = {
          id: rId,
          senderName: rSender,
          text: rText || 'Media message',
          mediaType:
            rMediaType === 'image' || rMediaType === 'video' || rMediaType === 'audio' || rMediaType === 'file'
              ? rMediaType
              : 'text',
        };
      }
    }

    const msg = await store.createMessage({
      senderId: user.id,
      senderName: user.name,
      roomId: resolvedRoomId,
      text,
      mediaUrl: safeUrl,
      mediaType: safeUrl ? mediaType : 'text',
      transcript,
      replyTo,
    });
    const roomTypingMap = typingByRoom.get(resolvedRoomId.trim().toLowerCase());
    if (roomTypingMap) {
      roomTypingMap.delete(user.id);
    }
    broadcastSync('messages');

    // Dispatch background Web Push Notification (delivers on home screen even when app is closed)
    const isVipGroupRoom = resolvedRoomId.trim().toLowerCase() === 'vip group';
    const openRoom = resolvedGroup ? resolvedGroup.id : isVipGroupRoom ? 'VIP Group' : user.name;
    const roomTitleLabel = resolvedGroup ? resolvedGroup.name : 'VIP Group';
    const previewBody =
      text ||
      (mediaType === 'image'
        ? 'Sent you a photo'
        : mediaType === 'video'
        ? 'Sent you a video'
        : mediaType === 'audio'
        ? transcript || 'Sent you a voice message'
        : 'Sent you a file');
    void sendWebPushToTarget(
      resolvedRoomId,
      user.id,
      {
        kind: 'message',
        title: resolvedGroup || isVipGroupRoom ? `${user.name} · ${roomTitleLabel}` : user.name,
        body: previewBody.slice(0, 180),
        icon: getSafePushIcon(user.avatar),
        badge: '/pwa-192x192.png',
        tag: `choy-msg-${openRoom.toLowerCase()}`,
        roomId: openRoom,
        url: `/?openChat=${encodeURIComponent(openRoom)}`,
      },
      'normal',
      resolvedGroup ? resolvedGroup.memberIds : undefined
    );

    return res.status(201).json(msg);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to send message' });
  }
});

app.delete('/api/choy/messages/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const messageId = String(req.params.id || '').trim();
    if (!messageId) {
      return res.status(400).json({ error: 'Message ID required' });
    }
    const isAdminUser = user.role === 'admin' || user.phone === '09361223978' || user.phone === 'choycounterflow@gmail.com' || user.phone === 'choyjiez07@gmail.com';
    const success = await store.deleteMessage(messageId, user.id, isAdminUser);
    if (!success) {
      return res.status(403).json({ error: 'Message not found or unauthorized to delete' });
    }
    broadcastSync('messages');
    return res.json({ success: true, deletedId: messageId });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete message' });
  }
});

app.delete('/api/choy/messages/room/:room', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const room = decodeURIComponent(String(req.params.room || '')).trim();
    if (!room) {
      return res.status(400).json({ error: 'Conversation room is required' });
    }
    const isAdminUser =
      user.role === 'admin' || user.phone === '09361223978' || user.phone === 'choycounterflow@gmail.com' || user.phone === 'choyjiez07@gmail.com';
    const result = await store.deleteRoomConversation(room, user.id, user.name, isAdminUser);
    if (!result.allowed) {
      return res.status(403).json({ error: 'You are not allowed to clear this group conversation' });
    }
    broadcastSync('messages');
    return res.json({ ok: true, room, deletedCount: result.deletedCount });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete conversation' });
  }
});

// ============================================================
// GROUP CHAT ANGPAO & SPLIT-BILL ROUTES
// ============================================================
async function resolveAccessibleChatRoom(
  user: StoredUser,
  rawRoomId: string
): Promise<{ ok: true; roomId: string; group: StoredChatGroup | null } | { ok: false; status: number; error: string }> {
  const cleaned = rawRoomId.trim();
  if (!cleaned || cleaned.length > 80 || /[\x00-\x1f\x7f]/.test(cleaned)) {
    return { ok: false, status: 400, error: 'Invalid chat room' };
  }
  const builtIn = (ALLOWED_CHAT_ROOMS as readonly string[]).find((r) => r.toLowerCase() === cleaned.toLowerCase());
  if (builtIn) {
    return { ok: true, roomId: builtIn, group: null };
  }
  if (cleaned.startsWith('grp_')) {
    const group = await store.getChatGroupById(cleaned);
    if (!group) {
      return { ok: false, status: 404, error: 'Group chat not found.' };
    }
    const isMember =
      user.role === 'admin' ||
      group.createdById === user.id ||
      (group.adminId || group.createdById) === user.id ||
      group.memberIds.includes(user.id);
    if (!isMember) {
      return { ok: false, status: 403, error: 'You are not a member of this group chat.' };
    }
    return { ok: true, roomId: group.id, group };
  }
  const allUsers = await store.listUsers(true);
  const matchedUser = allUsers.find((u) => u.name.trim().toLowerCase() === cleaned.toLowerCase());
  if (matchedUser) {
    if (!canViewerSeeUser(user, matchedUser)) {
      return { ok: false, status: 403, error: 'You cannot access this direct chat room.' };
    }
    return { ok: true, roomId: matchedUser.name.trim(), group: null };
  }
  return { ok: false, status: 404, error: 'Chat room not found.' };
}

app.get('/api/choy/chat-extras', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const isAdmin = user.role === 'admin';
    const [angpaos, splitBills, rawChatGroups, allUsers, allPinned] = await Promise.all([
      store.listChatAngpaos(),
      store.listChatSplitBills(),
      store.listChatGroupsForUser(user.id, isAdmin),
      store.listUsers(isAdmin),
      store.listPinnedRoomMessages(),
    ]);
    const memberGroupIds = new Set(rawChatGroups.map((g) => g.id));
    const visibleUserNames = new Set(
      allUsers.filter((u) => isAdmin || canViewerSeeUser(user, u)).map((u) => u.name.trim().toLowerCase())
    );
    const myNameLower = user.name.trim().toLowerCase();
    const canSeeRoom = (roomId: string) => {
      if (isAdmin) return true;
      if (memberGroupIds.has(roomId)) return true;
      const lower = roomId.trim().toLowerCase();
      return lower === 'vip group' || lower === 'choy admin' || lower === myNameLower || visibleUserNames.has(lower);
    };
    const pinnedMessages: Record<string, StoredPinnedRoomMessage> = {};
    for (const [key, pinObj] of Object.entries(allPinned)) {
      if (pinObj && canSeeRoom(pinObj.roomId || key)) {
        pinnedMessages[key] = pinObj;
      }
    }
    const nowMs = Date.now();
    const typingRooms: Record<string, Array<{ userId: string; userName: string }>> = {};
    for (const [roomKey, usersMap] of typingByRoom.entries()) {
      const activeTypers: Array<{ userId: string; userName: string }> = [];
      for (const [uid, entry] of usersMap.entries()) {
        if (entry.expiresAt <= nowMs) {
          usersMap.delete(uid);
        } else if (uid !== user.id) {
          activeTypers.push({ userId: entry.userId, userName: entry.userName });
        }
      }
      if (activeTypers.length > 0 && canSeeRoom(roomKey)) {
        typingRooms[roomKey] = activeTypers;
      }
    }
    return res.json({
      ok: true,
      angpaos: angpaos.filter((a) => canSeeRoom(a.roomId) || a.creatorId === user.id),
      splitBills: splitBills.filter((s) => canSeeRoom(s.roomId) || s.creatorId === user.id),
      pinnedMessages,
      typingByRoom: typingRooms,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load chat extras' });
  }
});

app.post('/api/choy/messages/typing', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const rawRoomId = typeof req.body?.roomId === 'string' ? req.body.roomId : '';
    const roomAccess = await resolveAccessibleChatRoom(user, rawRoomId);
    if (!roomAccess.ok) {
      return res.status(roomAccess.status).json({ error: roomAccess.error });
    }
    const key = roomAccess.roomId.trim().toLowerCase();
    const isTyping = Boolean(req.body?.isTyping);
    let roomMap = typingByRoom.get(key);
    if (!roomMap) {
      roomMap = new Map();
      typingByRoom.set(key, roomMap);
    }
    if (isTyping) {
      roomMap.set(user.id, { userId: user.id, userName: user.name, expiresAt: Date.now() + 6000 });
    } else {
      roomMap.delete(user.id);
    }
    broadcastSync('typing');
    return res.json({ ok: true });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update typing state' });
  }
});

app.post('/api/choy/messages/:id/reactions', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const msgId = String(req.params.id || '').trim();
    const emoji = typeof req.body?.emoji === 'string' ? req.body.emoji.trim().slice(0, 16) : '';
    if (!msgId) {
      return res.status(400).json({ error: 'Message ID is required.' });
    }
    if (!emoji) {
      return res.status(400).json({ error: 'Reaction emoji is required.' });
    }
    const messages = await store.listMessages();
    const target = messages.find((m) => m.id === msgId);
    if (!target) {
      return res.status(404).json({ error: 'Message not found.' });
    }
    const roomAccess = await resolveAccessibleChatRoom(user, target.roomId);
    if (!roomAccess.ok) {
      return res.status(roomAccess.status).json({ error: roomAccess.error });
    }
    const updated = await store.addMessageReaction(msgId, emoji);
    if (!updated) {
      return res.status(404).json({ error: 'Message not found.' });
    }
    broadcastSync('messages');
    return res.json({ ok: true, message: updated, reactions: updated.reactions });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save message reaction.' });
  }
});

app.post('/api/choy/messages/:id/pin', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const msgId = String(req.params.id || '').trim();
    const unpin = req.body?.action === 'unpin';
    if (unpin) {
      const rawRoomId = typeof req.body?.roomId === 'string' ? req.body.roomId : '';
      const roomAccess = await resolveAccessibleChatRoom(user, rawRoomId);
      if (!roomAccess.ok) {
        return res.status(roomAccess.status).json({ error: roomAccess.error });
      }
      const nextPins = await store.setPinnedRoomMessage(roomAccess.roomId, null);
      broadcastSync('messages');
      return res.json({ ok: true, pinnedMessages: nextPins });
    }
    const messages = await store.listMessages();
    const target = messages.find((m) => m.id === msgId);
    if (!target) {
      return res.status(404).json({ error: 'Message not found.' });
    }
    const roomAccess = await resolveAccessibleChatRoom(user, target.roomId);
    if (!roomAccess.ok) {
      return res.status(roomAccess.status).json({ error: roomAccess.error });
    }
    const canPin =
      user.role === 'admin' ||
      (roomAccess.group && (roomAccess.group.adminId === user.id || roomAccess.group.createdById === user.id)) ||
      target.senderId === user.id ||
      target.roomId.trim().toLowerCase() === user.name.trim().toLowerCase();
    if (!canPin) {
      return res.status(403).json({ error: 'Only Admin or Group owner can pin messages here.' });
    }
    const pinText =
      (target.text || '').trim() ||
      (target.mediaType === 'audio'
        ? 'Voice message'
        : target.mediaType === 'image'
        ? 'Photo'
        : target.mediaType === 'video'
        ? 'Video'
        : 'Pinned attachment');
    const nextPins = await store.setPinnedRoomMessage(target.roomId, {
      roomId: target.roomId,
      messageId: target.id,
      senderName: target.senderName,
      text: pinText.slice(0, 180),
      pinnedBy: user.name,
      pinnedAt: new Date().toISOString(),
    });
    broadcastSync('messages');
    return res.json({ ok: true, pinnedMessages: nextPins });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to pin message' });
  }
});

app.get('/api/choy/notifications', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const notifications = await store.listUserNotifications(user.id);
    return res.json({ ok: true, notifications });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load notifications' });
  }
});

app.post('/api/choy/notifications/read', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const current = await store.listUserNotifications(user.id);
    const markAll = Boolean(req.body?.all);
    const id = typeof req.body?.id === 'string' ? req.body.id.trim() : '';
    const isRead = req.body?.isRead !== false;
    const next = markAll
      ? current.map((n) => ({ ...n, isRead: true }))
      : current.map((n) => (n.id === id ? { ...n, isRead } : n));
    const saved = await store.saveUserNotifications(user.id, next);
    return res.json({ ok: true, notifications: saved });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update notification' });
  }
});

app.delete('/api/choy/notifications/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const targetId = String(req.params.id || '').trim();
    const current = await store.listUserNotifications(user.id);
    const next = targetId === 'all' ? [] : current.filter((n) => n.id !== targetId);
    const saved = await store.saveUserNotifications(user.id, next);
    return res.json({ ok: true, notifications: saved });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete notification' });
  }
});

app.post('/api/choy/angpao', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const rawRoomId = typeof req.body?.roomId === 'string' ? req.body.roomId : '';
    const roomAccess = await resolveAccessibleChatRoom(user, rawRoomId);
    if (!roomAccess.ok) {
      return res.status(roomAccess.status).json({ error: roomAccess.error });
    }
    const currency: 'wallet' | 'choy_wallet' = req.body?.currency === 'wallet' ? 'wallet' : 'choy_wallet';
    const totalAmount = Math.round(Number(req.body?.totalAmount) * 100) / 100;
    const maxClaims = Math.floor(Number(req.body?.maxClaims) || 0);
    const splitMode: 'lucky' | 'equal' = req.body?.splitMode === 'equal' ? 'equal' : 'lucky';
    const note = typeof req.body?.note === 'string' && req.body.note.trim()
      ? req.body.note.trim().slice(0, 100)
      : 'Happy Barkada Angpao!';

    if (!Number.isFinite(totalAmount) || totalAmount < 5 || totalAmount > 50000) {
      return res.status(400).json({ error: 'Angpao amount must be between 5 and 50,000.' });
    }
    if (!Number.isFinite(maxClaims) || maxClaims < 1 || maxClaims > 50) {
      return res.status(400).json({ error: 'Max recipients must be between 1 and 50.' });
    }
    if (totalAmount < maxClaims) {
      return res.status(400).json({ error: 'Total Angpao amount must be at least 1 per recipient.' });
    }

    const result = await runWithLock(`user:${user.id}`, async () => {
      const dash = await store.getUserDashboard(user.id);
      if (currency === 'wallet') {
        if (dash.walletBalance < totalAmount) {
          return { error: 'Insufficient Cash Wallet balance for this Angpao.', status: 400 as const };
        }
        dash.walletBalance = Math.round((dash.walletBalance - totalAmount) * 100) / 100;
      } else {
        if (dash.choyWalletBalance < totalAmount) {
          return { error: 'Insufficient Choy Coins balance for this Angpao.', status: 400 as const };
        }
        dash.choyWalletBalance = Math.round((dash.choyWalletBalance - totalAmount) * 100) / 100;
      }

      const now = new Date().toISOString();
      const angpaoId = `ang_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
      const newAngpao: StoredChatAngpao = {
        id: angpaoId,
        roomId: roomAccess.roomId,
        creatorId: user.id,
        creatorName: user.name,
        currency,
        totalAmount,
        remainingAmount: totalAmount,
        maxClaims,
        splitMode,
        note,
        claims: [],
        status: 'active',
        createdAt: now,
      };

      dash.transactions = [
        {
          id: `tx_ang_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
          walletType: currency,
          kind: 'transfer_out' as const,
          amount: -totalAmount,
          note: `Sent ${currency === 'wallet' ? `₱${totalAmount}` : `${totalAmount} CHOY`} Angpao (${maxClaims} slots): ${note}`,
          createdAt: now,
        },
        ...dash.transactions,
      ].slice(0, 60);

      const savedDash = await store.saveUserDashboard(dash);
      const existing = await store.listChatAngpaos();
      await store.saveChatAngpaos([newAngpao, ...existing]);
      const msg = await store.createMessage({
        senderId: user.id,
        senderName: user.name,
        roomId: roomAccess.roomId,
        text: `[CHOY_ANGPAO::${angpaoId}] ${note}`,
        mediaType: 'text',
      });
      return { ok: true as const, angpao: newAngpao, message: msg, savedDash };
    });

    if ('error' in result) {
      return res.status(result.status ?? 400).json({ error: result.error });
    }
    broadcastSync('messages');
    broadcastSync('users');
    return res.status(201).json({
      ok: true,
      angpao: result.angpao,
      message: result.message,
      userDashboard: sanitizeUserDashboardForClient(result.savedDash),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create Angpao.' });
  }
});

app.post('/api/choy/angpao/:id/claim', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const angpaoId = String(req.params.id || '').trim();
    const result = await runWithLock(`angpao:${angpaoId}`, async () => {
      const list = await store.listChatAngpaos();
      const idx = list.findIndex((a) => a.id === angpaoId);
      if (idx === -1) {
        return { error: 'Angpao packet not found.', status: 404 as const };
      }
      const target = list[idx];
      const roomAccess = await resolveAccessibleChatRoom(user, target.roomId);
      if (!roomAccess.ok) {
        return { error: roomAccess.error, status: roomAccess.status as 403 | 400 | 404 };
      }
      if (target.claims.some((c) => c.userId === user.id)) {
        return { error: 'You already claimed from this Angpao.', status: 400 as const };
      }
      if (target.status === 'claimed_out' || target.claims.length >= target.maxClaims || target.remainingAmount <= 0) {
        return { error: 'This Angpao is already fully claimed!', status: 400 as const };
      }

      const slotsLeft = Math.max(1, target.maxClaims - target.claims.length);
      let claimedAmount = 0;
      if (slotsLeft === 1) {
        claimedAmount = Math.round(target.remainingAmount * 100) / 100;
      } else if (target.splitMode === 'equal') {
        claimedAmount = Math.round((target.remainingAmount / slotsLeft) * 100) / 100;
      } else {
        const minPerSlot = 1;
        const maxAllowed = Math.max(minPerSlot, target.remainingAmount - (slotsLeft - 1) * minPerSlot);
        const avg = target.remainingAmount / slotsLeft;
        const upper = Math.min(maxAllowed, Math.max(minPerSlot, avg * 1.8));
        const raw = minPerSlot + Math.random() * Math.max(0, upper - minPerSlot);
        claimedAmount = target.currency === 'choy_wallet'
          ? Math.max(1, Math.min(Math.floor(maxAllowed), Math.round(raw)))
          : Math.max(1, Math.min(maxAllowed, Math.round(raw * 100) / 100));
      }
      claimedAmount = Math.min(target.remainingAmount, Math.max(0.01, Math.round(claimedAmount * 100) / 100));

      const now = new Date().toISOString();
      const nextRemaining = Math.max(0, Math.round((target.remainingAmount - claimedAmount) * 100) / 100);
      const nextClaims = [...target.claims, { userId: user.id, userName: user.name, amount: claimedAmount, claimedAt: now }];
      const nextAngpao: StoredChatAngpao = {
        ...target,
        remainingAmount: nextRemaining,
        claims: nextClaims,
        status: nextClaims.length >= target.maxClaims || nextRemaining <= 0 ? 'claimed_out' : 'active',
      };

      const nextList = [...list];
      nextList[idx] = nextAngpao;
      await store.saveChatAngpaos(nextList);

      const savedDash = await runWithLock(`user:${user.id}`, async () => {
        const dash = await store.getUserDashboard(user.id);
        if (target.currency === 'wallet') {
          dash.walletBalance = Math.round((dash.walletBalance + claimedAmount) * 100) / 100;
        } else {
          dash.choyWalletBalance = Math.round((dash.choyWalletBalance + claimedAmount) * 100) / 100;
        }
        dash.transactions = [
          {
            id: `tx_angc_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
            walletType: target.currency,
            kind: 'transfer_in' as const,
            amount: claimedAmount,
            note: `Claimed Angpao from ${target.creatorName}: ${target.note}`,
            counterparty: target.creatorName,
            createdAt: now,
          },
          ...dash.transactions,
        ].slice(0, 60);
        return store.saveUserDashboard(dash);
      });

      return { ok: true as const, claimedAmount, angpao: nextAngpao, savedDash };
    });

    if ('error' in result) {
      return res.status(result.status ?? 400).json({ error: result.error });
    }
    if (result.angpao.creatorId !== user.id) {
      void store.addUserNotification(result.angpao.creatorId, {
        title: 'Angpao Claimed!',
        message: `${user.name} claimed ${
          result.angpao.currency === 'choy_wallet'
            ? `${result.claimedAmount} CHOY`
            : `₱${result.claimedAmount.toFixed(2)}`
        } from your Angpao (${result.angpao.claims.length}/${result.angpao.maxClaims}).`,
        category: 'wallet',
        linkTab: 'messages',
        linkRoomId: result.angpao.roomId,
      });
    }
    broadcastSync('messages');
    broadcastSync('users');
    return res.json({
      ok: true,
      claimedAmount: result.claimedAmount,
      angpao: result.angpao,
      userDashboard: sanitizeUserDashboardForClient(result.savedDash),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to claim Angpao.' });
  }
});

app.post('/api/choy/split-bill', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const rawRoomId = typeof req.body?.roomId === 'string' ? req.body.roomId : '';
    const roomAccess = await resolveAccessibleChatRoom(user, rawRoomId);
    if (!roomAccess.ok) {
      return res.status(roomAccess.status).json({ error: roomAccess.error });
    }
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 80) : '';
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 140) : '';
    const currency: 'wallet' | 'choy_wallet' = req.body?.currency === 'choy_wallet' ? 'choy_wallet' : 'wallet';
    const totalAmount = Math.round(Number(req.body?.totalAmount) * 100) / 100;
    const participantCount = Math.floor(Number(req.body?.participantCount) || 0);

    if (!title || title.length < 2) {
      return res.status(400).json({ error: 'Enter a short bill title (e.g. Barkada Samgyup).' });
    }
    if (!Number.isFinite(totalAmount) || totalAmount < 10 || totalAmount > 100000) {
      return res.status(400).json({ error: 'Split bill amount must be between 10 and 100,000.' });
    }
    if (!Number.isFinite(participantCount) || participantCount < 2 || participantCount > 30) {
      return res.status(400).json({ error: 'Participants must be between 2 and 30.' });
    }

    const perPersonAmount = Math.max(1, Math.round((totalAmount / participantCount) * 100) / 100);
    const now = new Date().toISOString();
    const splitId = `spl_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
    const newSplit: StoredChatSplitBill = {
      id: splitId,
      roomId: roomAccess.roomId,
      creatorId: user.id,
      creatorName: user.name,
      title,
      note: note || undefined,
      currency,
      totalAmount,
      perPersonAmount,
      participantCount,
      payments: [],
      status: 'open',
      createdAt: now,
    };

    const existing = await store.listChatSplitBills();
    await store.saveChatSplitBills([newSplit, ...existing]);
    const msg = await store.createMessage({
      senderId: user.id,
      senderName: user.name,
      roomId: roomAccess.roomId,
      text: `[CHOY_SPLIT::${splitId}] ${title}`,
      mediaType: 'text',
    });
    broadcastSync('messages');
    return res.status(201).json({ ok: true, splitBill: newSplit, message: msg });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create split bill.' });
  }
});

app.post('/api/choy/split-bill/:id/pay', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const splitId = String(req.params.id || '').trim();
    const result = await runWithLock(`split:${splitId}`, async () => {
      const list = await store.listChatSplitBills();
      const idx = list.findIndex((s) => s.id === splitId);
      if (idx === -1) {
        return { error: 'Split bill not found.', status: 404 as const };
      }
      const target = list[idx];
      const roomAccess = await resolveAccessibleChatRoom(user, target.roomId);
      if (!roomAccess.ok) {
        return { error: roomAccess.error, status: roomAccess.status as 403 | 400 | 404 };
      }
      if (target.creatorId === user.id) {
        return { error: 'You created this split bill — other chat members pay their share.', status: 400 as const };
      }
      if (target.payments.some((p) => p.userId === user.id)) {
        return { error: 'You already paid your share of this bill.', status: 400 as const };
      }
      const maxMemberPayments = Math.max(1, target.participantCount - 1);
      if (target.status === 'settled' || target.payments.length >= maxMemberPayments) {
        return { error: 'This split bill is already fully settled!', status: 400 as const };
      }

      const share = target.perPersonAmount;
      const now = new Date().toISOString();

      const payerRes = await runWithLock(`user:${user.id}`, async () => {
        const dash = await store.getUserDashboard(user.id);
        if (target.currency === 'wallet') {
          if (dash.walletBalance < share) {
            return { error: `Insufficient Cash Wallet balance (Need ₱${share.toFixed(2)}).` };
          }
          dash.walletBalance = Math.round((dash.walletBalance - share) * 100) / 100;
        } else {
          if (dash.choyWalletBalance < share) {
            return { error: `Insufficient Choy Coins (Need ${share.toLocaleString()} CHOY).` };
          }
          dash.choyWalletBalance = Math.round((dash.choyWalletBalance - share) * 100) / 100;
        }
        dash.transactions = [
          {
            id: `tx_spl_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
            walletType: target.currency,
            kind: 'transfer_out' as const,
            amount: -share,
            note: `Split-Bill Share: ${target.title} → ${target.creatorName}`,
            counterparty: target.creatorName,
            createdAt: now,
          },
          ...dash.transactions,
        ].slice(0, 60);
        const saved = await store.saveUserDashboard(dash);
        return { saved };
      });
      if ('error' in payerRes) {
        return { error: payerRes.error, status: 400 as const };
      }

      await runWithLock(`user:${target.creatorId}`, async () => {
        const hostDash = await store.getUserDashboard(target.creatorId);
        if (target.currency === 'wallet') {
          hostDash.walletBalance = Math.round((hostDash.walletBalance + share) * 100) / 100;
        } else {
          hostDash.choyWalletBalance = Math.round((hostDash.choyWalletBalance + share) * 100) / 100;
        }
        hostDash.transactions = [
          {
            id: `tx_splh_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
            walletType: target.currency,
            kind: 'transfer_in' as const,
            amount: share,
            note: `Split-Bill Paid by ${user.name}: ${target.title}`,
            counterparty: user.name,
            createdAt: now,
          },
          ...hostDash.transactions,
        ].slice(0, 60);
        await store.saveUserDashboard(hostDash);
      });

      const nextPayments = [...target.payments, { userId: user.id, userName: user.name, amount: share, paidAt: now }];
      const nextSplit: StoredChatSplitBill = {
        ...target,
        payments: nextPayments,
        status: nextPayments.length >= maxMemberPayments ? 'settled' : 'open',
      };
      const nextList = [...list];
      nextList[idx] = nextSplit;
      await store.saveChatSplitBills(nextList);

      return { ok: true as const, paidAmount: share, splitBill: nextSplit, savedDash: payerRes.saved };
    });

    if ('error' in result) {
      return res.status(result.status ?? 400).json({ error: result.error });
    }
    void store.addUserNotification(result.splitBill.creatorId, {
      title: result.splitBill.status === 'settled' ? 'Split-Bill Fully Settled!' : 'Split-Bill Share Paid',
      message: `${user.name} paid their ${
        result.splitBill.currency === 'choy_wallet'
          ? `${result.paidAmount} CHOY`
          : `₱${result.paidAmount.toFixed(2)}`
      } share for "${result.splitBill.title}".`,
      category: 'wallet',
      linkTab: 'messages',
      linkRoomId: result.splitBill.roomId,
    });
    broadcastSync('messages');
    broadcastSync('users');
    return res.json({
      ok: true,
      paidAmount: result.paidAmount,
      splitBill: result.splitBill,
      userDashboard: sanitizeUserDashboardForClient(result.savedDash),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to pay split share.' });
  }
});

app.post('/api/choy/messages/seen', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    if (user.readReceiptsEnabled === false) {
      return res.json({
        ok: true,
        updatedCount: 0,
        updatedIds: [],
        seenAt: new Date().toISOString(),
        skippedByPrivacy: true,
      });
    }
    const rawRoomId = typeof req.body?.roomId === 'string' ? req.body.roomId.trim() : '';
    if (!rawRoomId || rawRoomId.length > 80 || /[\x00-\x1f\x7f]/.test(rawRoomId)) {
      return res.status(400).json({ error: 'Invalid chat room' });
    }

    let roomType: 'dm' | 'group' | 'vip' = 'dm';
    let resolvedRoomId = '';

    const matchedAllowed = (ALLOWED_CHAT_ROOMS as readonly string[]).find(
      (r) => r.toLowerCase() === rawRoomId.toLowerCase()
    );
    if (matchedAllowed) {
      roomType = 'vip';
      resolvedRoomId = matchedAllowed;
    } else if (rawRoomId.startsWith('grp_')) {
      const group = await store.getChatGroupById(rawRoomId);
      if (!group) {
        return res.status(404).json({ error: 'Group chat not found' });
      }
      const isMember =
        user.role === 'admin' ||
        group.createdById === user.id ||
        (group.adminId || group.createdById) === user.id ||
        group.memberIds.includes(user.id);
      if (!isMember) {
        return res.status(403).json({ error: 'You are not a member of this group chat.' });
      }
      roomType = 'group';
      resolvedRoomId = group.id;
    } else {
      const allUsers = await store.listUsers(true);
      const matchedUser = allUsers.find((u) => u.name.trim().toLowerCase() === rawRoomId.toLowerCase());
      if (!matchedUser) {
        return res.status(404).json({ error: 'Chat user not found' });
      }
      if (!canViewerSeeUser(user, matchedUser)) {
        return res.status(403).json({ error: 'Access denied for this conversation.' });
      }
      roomType = 'dm';
      resolvedRoomId = matchedUser.name.trim();
    }

    const result = await store.markMessagesSeen({
      roomId: resolvedRoomId,
      roomType,
      readerUserId: user.id,
      readerUserName: user.name,
    });

    if (result.updatedCount > 0) {
      broadcastSync('messages');
    }

    return res.json({
      ok: true,
      updatedCount: result.updatedCount,
      updatedIds: result.updatedIds,
      seenAt: result.seenAt,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to mark messages as seen' });
  }
});

app.put('/api/choy/blocked-users', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const list = Array.isArray(req.body?.blockedUsers) ? req.body.blockedUsers : [];
    const updated = await store.updateBlockedUsers(user.id, list);
    broadcastSync('users');
    return res.json({ blockedUsers: updated });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update blocked users' });
  }
});

app.put('/api/choy/privacy/read-receipts', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    if (typeof req.body?.enabled !== 'boolean') {
      return res.status(400).json({ error: 'enabled must be a boolean' });
    }
    const saved = await store.updateReadReceiptsEnabled(user.id, req.body.enabled);
    broadcastSync('users');
    return res.json({ ok: true, readReceiptsEnabled: saved });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update read receipts setting' });
  }
});

const WALLET_PIN_MAX_ATTEMPTS = 5;
const WALLET_PIN_LOCKOUT_MS = 60 * 1000;
const walletPinAttemptsByUser = new Map<string, { failures: number; lockedUntilMs: number }>();

function checkWalletPinRateLimit(userId: string): { allowed: boolean; retryAfterSec: number } {
  const state = walletPinAttemptsByUser.get(userId);
  if (!state) return { allowed: true, retryAfterSec: 0 };
  const nowMs = Date.now();
  if (state.lockedUntilMs > nowMs) {
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((state.lockedUntilMs - nowMs) / 1000)) };
  }
  if (state.lockedUntilMs > 0 && state.lockedUntilMs <= nowMs) {
    walletPinAttemptsByUser.delete(userId);
  }
  return { allowed: true, retryAfterSec: 0 };
}

function recordWalletPinFailure(userId: string): { remainingAttempts: number; retryAfterSec: number } {
  const nowMs = Date.now();
  const prev = walletPinAttemptsByUser.get(userId);
  const failures = (prev && prev.lockedUntilMs <= nowMs ? prev.failures : 0) + 1;
  if (failures >= WALLET_PIN_MAX_ATTEMPTS) {
    walletPinAttemptsByUser.set(userId, { failures, lockedUntilMs: nowMs + WALLET_PIN_LOCKOUT_MS });
    return { remainingAttempts: 0, retryAfterSec: Math.ceil(WALLET_PIN_LOCKOUT_MS / 1000) };
  }
  walletPinAttemptsByUser.set(userId, { failures, lockedUntilMs: 0 });
  return { remainingAttempts: Math.max(0, WALLET_PIN_MAX_ATTEMPTS - failures), retryAfterSec: 0 };
}

function clearWalletPinFailures(userId: string) {
  walletPinAttemptsByUser.delete(userId);
}

const WALLET_BIOMETRIC_CHALLENGE_TTL_MS = 2 * 60 * 1000;
const walletBiometricChallenges = new Map<
  string,
  { challenge: string; purpose: 'register' | 'unlock'; expiresAtMs: number }
>();

function fromBase64UrlStrict(input: unknown, maxBytes = 4096): Buffer | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed || !/^[A-Za-z0-9_-]+$/.test(trimmed)) return null;
  const padded = trimmed.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (trimmed.length % 4)) % 4);
  try {
    const buf = Buffer.from(padded, 'base64');
    if (buf.length === 0 || buf.length > maxBytes) return null;
    return buf;
  } catch {
    return null;
  }
}

function verifyWebAuthnOrigin(clientOrigin: unknown, req: Request): { ok: boolean; hostname: string } {
  if (typeof clientOrigin !== 'string' || !clientOrigin.trim()) {
    return { ok: false, hostname: '' };
  }
  let parsed: URL;
  try {
    parsed = new URL(clientOrigin);
  } catch {
    return { ok: false, hostname: '' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, hostname: '' };
  }
  const reqOriginHeader = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
  if (reqOriginHeader) {
    try {
      const reqOriginUrl = new URL(reqOriginHeader);
      if (parsed.origin === reqOriginUrl.origin) {
        return { ok: true, hostname: parsed.hostname };
      }
      return { ok: false, hostname: '' };
    } catch {
      return { ok: false, hostname: '' };
    }
  }
  const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  if (!rawHost) return { ok: false, hostname: '' };
  if (parsed.host.toLowerCase() === rawHost) {
    return { ok: true, hostname: parsed.hostname };
  }
  return { ok: false, hostname: '' };
}

function verifyWebAuthnAuthenticatorData(authData: Buffer, expectedRpId: string): boolean {
  if (authData.length < 37 || !expectedRpId) return false;
  const expectedRpHash = crypto.createHash('sha256').update(expectedRpId).digest();
  const actualRpHash = authData.subarray(0, 32);
  if (!crypto.timingSafeEqual(expectedRpHash, actualRpHash)) return false;
  const flags = authData[32];
  const userPresent = (flags & 0x01) !== 0;
  const userVerified = (flags & 0x04) !== 0;
  return userPresent && userVerified;
}

function consumeBiometricChallenge(
  userId: string,
  expectedPurpose: 'register' | 'unlock'
): { ok: true; challenge: string } | { ok: false; error: string } {
  const entry = walletBiometricChallenges.get(userId);
  walletBiometricChallenges.delete(userId);
  if (!entry || entry.purpose !== expectedPurpose) {
    return { ok: false, error: 'Biometric verification challenge is missing or already used. Please try again.' };
  }
  if (Date.now() > entry.expiresAtMs) {
    return { ok: false, error: 'Biometric verification challenge expired. Please try again.' };
  }
  return { ok: true, challenge: entry.challenge };
}

const actionLocks = new Map<string, Promise<unknown>>();
function runWithLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = actionLocks.get(key) || Promise.resolve();
  const next = prev.catch(() => undefined).then(fn);
  const cleanup = next.finally(() => {
    if (actionLocks.get(key) === cleanup) {
      actionLocks.delete(key);
    }
  });
  actionLocks.set(key, cleanup);
  return next;
}

function isVipCrownActive(dash: Partial<Awaited<ReturnType<typeof store.getUserDashboard>>>): boolean {
  return Boolean(
    dash.choyProActive ||
      (dash.subscriptionPlan &&
        dash.subscriptionPlan !== 'free' &&
        dash.subscriptionStatus !== 'cancelled' &&
        dash.subscriptionStatus !== 'inactive')
  );
}

function calcTransferFee(amount: number, walletType: 'wallet' | 'choy_wallet', isVip: boolean): number {
  if (isVip || !Number.isFinite(amount) || amount < 20) return 0;
  if (walletType === 'wallet') {
    return Math.min(15, Math.max(1, Math.round(amount * 0.02 * 100) / 100));
  }
  return Math.min(20, Math.max(1, Math.round(amount * 0.02)));
}

function getEffectiveFlashPrice(
  basePrice: number,
  flashDealPercent?: number,
  flashDealEndsAt?: string,
  roundInt = false
): { finalPrice: number; flashActive: boolean; discountPercent: number } {
  const pct = Number(flashDealPercent || 0);
  const endMs = flashDealEndsAt ? Date.parse(flashDealEndsAt) : 0;
  const flashActive = Number.isFinite(pct) && pct > 0 && pct <= 85 && Number.isFinite(endMs) && endMs > Date.now();
  if (!flashActive) {
    return { finalPrice: basePrice, flashActive: false, discountPercent: 0 };
  }
  const raw = basePrice * (1 - pct / 100);
  const finalPrice = roundInt ? Math.max(1, Math.round(raw)) : Math.max(1, Math.round(raw * 100) / 100);
  return { finalPrice, flashActive: true, discountPercent: Math.round(pct) };
}

type ClientSafeUserDashboard = Omit<
  Awaited<ReturnType<typeof store.getUserDashboard>>,
  'withdrawalPinHash' | 'walletPinHash' | 'walletBiometricPublicKeySpki'
>;

function sanitizeUserDashboardForClient(
  dash: Awaited<ReturnType<typeof store.getUserDashboard>>
): ClientSafeUserDashboard {
  const { withdrawalPinHash, walletPinHash, walletBiometricPublicKeySpki, ...rest } = dash;
  const hasBiometric = Boolean(dash.walletBiometricCredentialId && walletBiometricPublicKeySpki);
  return {
    ...rest,
    hasWithdrawalPin: Boolean(withdrawalPinHash),
    hasWalletPin: Boolean(walletPinHash),
    walletPinLockEnabled: dash.walletPinLockEnabled !== false,
    hasWalletBiometric: hasBiometric,
    walletBiometricEnabled: Boolean(dash.walletBiometricEnabled && hasBiometric),
    bookmarkedPostIds: Array.isArray(dash.bookmarkedPostIds) ? dash.bookmarkedPostIds : [],
    storyReactionDate: dash.storyReactionDate,
    storyReactionCount: Number(dash.storyReactionCount || 0),
    storyRewardedPostIds: Array.isArray(dash.storyRewardedPostIds) ? dash.storyRewardedPostIds : [],
  };
}

type PaidSubscriptionPlan = 'starter' | 'choy_pro_monthly' | 'choy_pro_annual' | 'vip_supporter';
type AnySubscriptionPlan = 'free' | PaidSubscriptionPlan;

interface PendingStripeSubscriptionRecord {
  subTxId: string;
  userId: string;
  plan: PaidSubscriptionPlan;
  expectedCentavos: number;
  promoCode?: string;
  createdAtMs: number;
}

const pendingStripeSubscriptions = new Map<string, PendingStripeSubscriptionRecord>();

function prunePendingStripeSubscriptions(): void {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  for (const [k, rec] of pendingStripeSubscriptions.entries()) {
    if (rec.createdAtMs < cutoff) pendingStripeSubscriptions.delete(k);
  }
}

function getSubscriptionPlanCatalog(
  programsCfg: Awaited<ReturnType<typeof store.getChoyProgramsConfig>>
): Record<AnySubscriptionPlan, { php: number; choy: number; days: number; label: string }> {
  return {
    free: { php: 0, choy: 0, days: 0, label: 'Free Starter' },
    starter: {
      php: programsCfg.choyPro.starterPhp,
      choy: programsCfg.choyPro.starterChoy,
      days: 30,
      label: 'Starter Plan',
    },
    choy_pro_monthly: {
      php: programsCfg.choyPro.monthlyPhp,
      choy: programsCfg.choyPro.monthlyChoy,
      days: 30,
      label: 'Pro Plan',
    },
    choy_pro_annual: {
      php: programsCfg.choyPro.annualPhp,
      choy: programsCfg.choyPro.annualChoy,
      days: 365,
      label: 'Pro Annual',
    },
    vip_supporter: {
      php: programsCfg.choyPro.vipPhp,
      choy: programsCfg.choyPro.vipChoy,
      days: 30,
      label: 'Enterprise Plan',
    },
  };
}

function resolvePromoDiscount(
  promos: Array<{
    code: string;
    discountType: 'percent' | 'fixed';
    discountValue: number;
    appliesTo: 'all' | 'marketplace' | 'subscription';
    minSpend: number;
    active: boolean;
    expiresAt?: string;
  }>,
  rawCode: unknown,
  scope: 'marketplace' | 'subscription',
  baseAmount: number
): { code?: string; discount: number; finalAmount: number; error?: string } {
  const code = typeof rawCode === 'string' ? rawCode.trim().toUpperCase() : '';
  if (!code) return { discount: 0, finalAmount: baseAmount };
  const promo = promos.find((p) => p.code.toUpperCase() === code && p.active);
  if (!promo) return { discount: 0, finalAmount: baseAmount, error: `Promo code "${code}" is invalid or inactive.` };
  if (promo.appliesTo !== 'all' && promo.appliesTo !== scope) {
    return { discount: 0, finalAmount: baseAmount, error: `Promo code "${code}" does not apply to ${scope}.` };
  }
  if (promo.expiresAt) {
    const expMs = Date.parse(promo.expiresAt);
    if (Number.isFinite(expMs) && expMs < Date.now()) {
      return { discount: 0, finalAmount: baseAmount, error: `Promo code "${code}" has expired.` };
    }
  }
  if (baseAmount < promo.minSpend) {
    return {
      discount: 0,
      finalAmount: baseAmount,
      error: `Promo "${code}" requires minimum spend of ${promo.minSpend}.`,
    };
  }
  const rawDiscount =
    promo.discountType === 'percent' ? (baseAmount * promo.discountValue) / 100 : promo.discountValue;
  const discount = Math.min(baseAmount, Math.max(0, Math.round(rawDiscount * 100) / 100));
  const finalAmount = Math.max(0, Math.round((baseAmount - discount) * 100) / 100);
  return { code: promo.code, discount, finalAmount };
}

async function applyStripeSubscriptionActivation(params: {
  userId: string;
  plan: PaidSubscriptionPlan;
  sessionId: string;
  paidCentavos: number;
  promoCode?: string;
  actorLabel: string;
}): Promise<{
  alreadyProcessed: boolean;
  dash: Awaited<ReturnType<typeof store.getUserDashboard>>;
}> {
  const [dash, programsCfg] = await Promise.all([
    store.getUserDashboard(params.userId),
    store.getChoyProgramsConfig(),
  ]);
  if (dash.transactions.some((t) => t.note.includes(params.sessionId))) {
    return { alreadyProcessed: true, dash };
  }
  const planMeta = getSubscriptionPlanCatalog(programsCfg)[params.plan];
  const now = new Date().toISOString();
  const paidPhp = Math.round(params.paidCentavos) / 100;

  dash.choyProActive = true;
  if (!dash.choyProActivatedAt) dash.choyProActivatedAt = now;
  dash.subscriptionPlan = params.plan;
  dash.subscriptionStatus = 'active';
  dash.subscriptionAutoRenew = false;
  dash.subscriptionPaymentMethod = 'stripe_card';
  dash.subscriptionPaymentLabel = `${params.actorLabel} (₱${paidPhp.toFixed(2)})`;
  dash.subscriptionRenewAt = new Date(Date.now() + planMeta.days * 24 * 60 * 60 * 1000).toISOString();
  dash.transactions = [
    {
      id: `tx_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      walletType: 'wallet' as const,
      kind: 'subscription' as const,
      amount: -paidPhp,
      note: params.promoCode
        ? `Subscribed via ${params.actorLabel}: ${planMeta.label} (Promo ${params.promoCode} • ${params.sessionId})`
        : `Subscribed via ${params.actorLabel}: ${planMeta.label} (${params.sessionId})`,
      createdAt: now,
    },
    ...dash.transactions,
  ].slice(0, 60);

  const saved = await store.saveUserDashboard(dash);
  await store.appendActivityLog({
    category: 'payment',
    actor: params.actorLabel,
    message: `Activated ${planMeta.label} (₱${paidPhp.toFixed(2)}) for user ${params.userId} via Stripe Checkout.`,
  });
  broadcastSync('users');
  return { alreadyProcessed: false, dash: saved };
}

app.post('/api/choy/subscription/stripe-checkout', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyCookieCsrf(req)) {
      return res.status(403).json({ error: 'Invalid request origin.' });
    }
    const user = req.choyUser!;
    const rawPlan = String(req.body?.plan || 'choy_pro_monthly').trim();
    if (
      rawPlan !== 'starter' &&
      rawPlan !== 'choy_pro_monthly' &&
      rawPlan !== 'choy_pro_annual' &&
      rawPlan !== 'vip_supporter'
    ) {
      return res.status(400).json({ error: 'Select a valid paid subscription plan for Stripe Checkout.' });
    }
    const plan: PaidSubscriptionPlan = rawPlan;
    const stripeKey = (process.env.STRIPE_SECRET_KEY || '').trim();
    if (!stripeKey) {
      return res.status(503).json({
        error: 'STRIPE_SECRET_KEY is not configured on the server yet. Use Wallet/CHOY Coins or configure Stripe in Environment Variables.',
      });
    }

    const programsCfg = await store.getChoyProgramsConfig();
    if (!programsCfg.choyPro.enabled && user.role !== 'admin') {
      return res.status(403).json({ error: 'Paid subscriptions are currently paused by Admin.' });
    }

    const planMeta = getSubscriptionPlanCatalog(programsCfg)[plan];
    const promoRes = resolvePromoDiscount(programsCfg.promos, req.body?.promoCode, 'subscription', planMeta.php);
    if (promoRes.error) {
      return res.status(400).json({ error: promoRes.error });
    }
    const chargePhp = promoRes.finalAmount;
    const expectedCentavos = Math.round(chargePhp * 100);
    if (expectedCentavos < 2500) {
      return res.status(400).json({
        error: 'Discounted amount is below Stripe minimum card charge (₱25.00). Activate using Cash Wallet or CHOY Coins instead.',
      });
    }

    prunePendingStripeSubscriptions();
    const subTxId = `sub_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
    const appUrl = resolveTrustedAppBaseUrl(req);
    const stripeConfigId = (process.env.STRIPE_CONFIG_ID || '').trim();

    const params = new URLSearchParams();
    params.set('mode', 'payment');
    params.set('client_reference_id', subTxId);
    params.set(
      'success_url',
      `${appUrl}/?stripe_sub=${encodeURIComponent(subTxId)}&stripe_session_id={CHECKOUT_SESSION_ID}`
    );
    params.set('cancel_url', `${appUrl}/?stripe_sub_cancelled=1`);
    params.set('line_items[0][price_data][currency]', 'php');
    params.set('line_items[0][price_data][unit_amount]', String(expectedCentavos));
    params.set('line_items[0][price_data][product_data][name]', `Choy Chat — ${planMeta.label}`);
    params.set(
      'line_items[0][price_data][product_data][description]',
      promoRes.code
        ? `${planMeta.days}-day subscription • Promo ${promoRes.code} applied (₱${chargePhp.toFixed(2)})`
        : `${planMeta.days}-day Choy Chat subscription plan`
    );
    params.set('line_items[0][quantity]', '1');
    params.set('metadata[kind]', 'choy_subscription');
    params.set('metadata[subTxId]', subTxId);
    params.set('metadata[userId]', user.id);
    params.set('metadata[plan]', plan);
    params.set('metadata[expectedCentavos]', String(expectedCentavos));
    if (promoRes.code) {
      params.set('metadata[promoCode]', promoRes.code);
    }

    if (stripeConfigId.startsWith('pmc_')) {
      params.set('payment_method_configuration', stripeConfigId);
    } else {
      params.set('payment_method_types[0]', 'card');
    }

    const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });
    const stripeData = (await stripeRes.json().catch(() => ({}))) as {
      id?: string;
      url?: string;
      error?: { message?: string };
    };

    if (!stripeRes.ok || typeof stripeData.url !== 'string' || !stripeData.url.startsWith('https://')) {
      return res.status(502).json({
        error: stripeData.error?.message || `Stripe Checkout failed (HTTP ${stripeRes.status}).`,
      });
    }

    pendingStripeSubscriptions.set(subTxId, {
      subTxId,
      userId: user.id,
      plan,
      expectedCentavos,
      promoCode: promoRes.code,
      createdAtMs: Date.now(),
    });

    return res.json({
      ok: true,
      checkoutUrl: stripeData.url,
      sessionId: stripeData.id || '',
      subTxId,
      amountPhp: chargePhp,
    });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to start Stripe Subscription Checkout.',
    });
  }
});

app.post('/api/choy/subscription/verify-stripe', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyCookieCsrf(req)) {
      return res.status(403).json({ error: 'Invalid request origin.' });
    }
    const user = req.choyUser!;
    const sessionId = String(req.body?.sessionId || '').trim();
    const requestedSubTxId = String(req.body?.subTxId || '').trim();
    if (!/^cs_(test|live)_[a-zA-Z0-9_]+$/.test(sessionId)) {
      return res.status(400).json({ error: 'Valid Stripe Checkout Session ID is required.' });
    }
    const stripeKey = (process.env.STRIPE_SECRET_KEY || '').trim();
    if (!stripeKey) {
      return res.status(503).json({ error: 'Stripe is not configured on the server.' });
    }

    const stripeRes = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
      {
        method: 'GET',
        headers: { Authorization: `Bearer ${stripeKey}` },
      }
    );
    const sessionData = (await stripeRes.json().catch(() => ({}))) as {
      id?: string;
      payment_status?: string;
      status?: string;
      amount_total?: number;
      currency?: string;
      metadata?: Record<string, string>;
      error?: { message?: string };
    };

    if (!stripeRes.ok) {
      return res.status(502).json({
        error: sessionData.error?.message || 'Could not retrieve Stripe Checkout Session status.',
      });
    }

    const metaKind = String(sessionData.metadata?.kind || '').trim();
    const metaSubTxId = String(sessionData.metadata?.subTxId || '').trim();
    const metaUserId = String(sessionData.metadata?.userId || '').trim();
    const metaPlan = String(sessionData.metadata?.plan || '').trim() as PaidSubscriptionPlan;
    const metaExpectedCentavos = Number(sessionData.metadata?.expectedCentavos || -1);
    const metaPromoCode = String(sessionData.metadata?.promoCode || '').trim() || undefined;
    const currencyOk = String(sessionData.currency || '').toLowerCase() === 'php';

    if (
      metaKind !== 'choy_subscription' ||
      metaUserId !== user.id ||
      !currencyOk ||
      (requestedSubTxId && metaSubTxId !== requestedSubTxId) ||
      (metaPlan !== 'starter' &&
        metaPlan !== 'choy_pro_monthly' &&
        metaPlan !== 'choy_pro_annual' &&
        metaPlan !== 'vip_supporter')
    ) {
      return res.status(400).json({ error: 'Stripe Checkout Session does not match your subscription.' });
    }

    const pending = metaSubTxId ? pendingStripeSubscriptions.get(metaSubTxId) : undefined;
    if (pending && (pending.userId !== user.id || pending.plan !== metaPlan)) {
      return res.status(403).json({ error: 'Subscription verification mismatch.' });
    }
    const expectedCentavos = pending ? pending.expectedCentavos : metaExpectedCentavos;

    if (
      sessionData.payment_status === 'paid' &&
      Number.isFinite(expectedCentavos) &&
      expectedCentavos > 0 &&
      Number(sessionData.amount_total) === expectedCentavos
    ) {
      const result = await applyStripeSubscriptionActivation({
        userId: user.id,
        plan: metaPlan,
        sessionId: sessionData.id || sessionId,
        paidCentavos: expectedCentavos,
        promoCode: pending?.promoCode || metaPromoCode,
        actorLabel: 'Stripe Checkout',
      });
      if (metaSubTxId) pendingStripeSubscriptions.delete(metaSubTxId);
      return res.json({
        ok: true,
        paid: true,
        alreadyProcessed: result.alreadyProcessed,
        userDashboard: sanitizeUserDashboardForClient(result.dash),
      });
    }

    return res.json({
      ok: true,
      paid: false,
      paymentStatus: sessionData.payment_status || sessionData.status || 'unpaid',
    });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to verify Stripe subscription payment.',
    });
  }
});

app.post('/api/choy/user-dashboard/action', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const action = typeof req.body?.action === 'string' ? req.body.action.trim() : '';
    const dash = await store.getUserDashboard(user.id);
    const now = new Date().toISOString();
    const makeTxId = () => `tx_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const prependTx = (list: WalletTxItem[], item: WalletTxItem): WalletTxItem[] => [item, ...list].slice(0, 60);

    if (
      action === 'daily_claim' ||
      action === 'claim_daily' ||
      action === 'choy_wallet_daily' ||
      action === 'choy_wallet_daily_claim' ||
      action === 'claim_daily_coins' ||
      action === 'free_daily_coins'
    ) {
      return res.status(400).json({ error: 'Daily free coins have been permanently removed.' });
    }

    if (action === 'toggle_public_name') {
      dash.publicShowName = Boolean(req.body?.publicShowName);
      const saved = await store.saveUserDashboard(dash);
      broadcastSync('users');
      return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved) });
    }

    if (action === 'toggle_bookmark_post') {
      const mode = req.body?.mode === 'clear_all' ? 'clear_all' : req.body?.mode === 'remove' ? 'remove' : 'toggle';
      const existing = Array.isArray(dash.bookmarkedPostIds) ? [...dash.bookmarkedPostIds] : [];

      if (mode === 'clear_all') {
        dash.bookmarkedPostIds = [];
        const saved = await store.saveUserDashboard(dash);
        return res.json({
          ok: true,
          bookmarked: false,
          bookmarkedPostIds: [],
          userDashboard: sanitizeUserDashboardForClient(saved),
        });
      }

      const postId = typeof req.body?.postId === 'string' ? req.body.postId.trim().slice(0, 80) : '';
      if (!postId) {
        return res.status(400).json({ error: 'Valid post ID is required.' });
      }

      const alreadySaved = existing.includes(postId);
      let nextList: string[];
      let bookmarked: boolean;

      if (alreadySaved || mode === 'remove') {
        nextList = existing.filter((id) => id !== postId);
        bookmarked = false;
      } else {
        const allPosts = await store.listPosts();
        const targetPost = allPosts.find((p) => p.id === postId);
        if (!targetPost) {
          return res.status(404).json({ error: 'Post not found.' });
        }
        nextList = [postId, ...existing.filter((id) => id !== postId)].slice(0, 200);
        bookmarked = true;
      }

      dash.bookmarkedPostIds = nextList;
      const saved = await store.saveUserDashboard(dash);
      return res.json({
        ok: true,
        bookmarked,
        bookmarkedPostIds: saved.bookmarkedPostIds || [],
        userDashboard: sanitizeUserDashboardForClient(saved),
      });
    }

    if (action === 'set_wallet_pin') {
      const newPin = String(req.body?.walletPin || '').trim();
      const currentPin = String(req.body?.currentWalletPin || '').trim();
      if (!/^\d{4,6}$/.test(newPin)) {
        return res.status(400).json({ error: 'Wallet PIN must be 4 to 6 numeric digits.' });
      }
      if (dash.walletPinHash) {
        const lockCheck = checkWalletPinRateLimit(user.id);
        if (!lockCheck.allowed) {
          return res.status(429).json({
            error: `Too many incorrect PIN attempts. Try again in ${lockCheck.retryAfterSec}s.`,
            retryAfterSec: lockCheck.retryAfterSec,
          });
        }
        if (!currentPin || !verifyPin(currentPin, dash.walletPinHash)) {
          const failState = recordWalletPinFailure(user.id);
          return res.status(403).json({
            error:
              failState.retryAfterSec > 0
                ? `Too many incorrect PIN attempts. Try again in ${failState.retryAfterSec}s.`
                : `Current Wallet PIN is incorrect. ${failState.remainingAttempts} attempt${failState.remainingAttempts === 1 ? '' : 's'} remaining.`,
            retryAfterSec: failState.retryAfterSec,
          });
        }
        clearWalletPinFailures(user.id);
      }
      dash.walletPinHash = hashPin(newPin);
      dash.hasWalletPin = true;
      dash.walletPinLockEnabled = true;
      const saved = await store.saveUserDashboard(dash);
      return res.json({
        ok: true,
        unlocked: true,
        userDashboard: sanitizeUserDashboardForClient(saved),
      });
    }

    if (action === 'verify_wallet_pin') {
      const candidatePin = String(req.body?.walletPin || '').trim();
      if (!dash.walletPinHash) {
        return res.status(400).json({ error: 'No Wallet PIN has been set yet. Create a 4–6 digit PIN first.' });
      }
      const lockCheck = checkWalletPinRateLimit(user.id);
      if (!lockCheck.allowed) {
        return res.status(429).json({
          error: `Too many incorrect PIN attempts. Please wait ${lockCheck.retryAfterSec}s before trying again.`,
          retryAfterSec: lockCheck.retryAfterSec,
        });
      }
      if (!/^\d{4,6}$/.test(candidatePin) || !verifyPin(candidatePin, dash.walletPinHash)) {
        const failState = recordWalletPinFailure(user.id);
        return res.status(403).json({
          error:
            failState.retryAfterSec > 0
              ? `Too many incorrect PIN attempts. Wallet locked for ${failState.retryAfterSec}s.`
              : `Incorrect Wallet PIN. ${failState.remainingAttempts} attempt${failState.remainingAttempts === 1 ? '' : 's'} remaining.`,
          retryAfterSec: failState.retryAfterSec,
        });
      }
      clearWalletPinFailures(user.id);
      return res.json({
        ok: true,
        unlocked: true,
        userDashboard: sanitizeUserDashboardForClient(dash),
      });
    }

    if (action === 'toggle_wallet_pin_lock') {
      const nextEnabled = Boolean(req.body?.enabled);
      const currentPin = String(req.body?.walletPin || '').trim();
      if (!nextEnabled && dash.walletPinHash) {
        const lockCheck = checkWalletPinRateLimit(user.id);
        if (!lockCheck.allowed) {
          return res.status(429).json({
            error: `Too many incorrect PIN attempts. Try again in ${lockCheck.retryAfterSec}s.`,
            retryAfterSec: lockCheck.retryAfterSec,
          });
        }
        if (!currentPin || !verifyPin(currentPin, dash.walletPinHash)) {
          const failState = recordWalletPinFailure(user.id);
          return res.status(403).json({
            error:
              failState.retryAfterSec > 0
                ? `Too many incorrect PIN attempts. Try again in ${failState.retryAfterSec}s.`
                : `Enter your current Wallet PIN to disable Wallet PIN Lock.`,
            retryAfterSec: failState.retryAfterSec,
          });
        }
        clearWalletPinFailures(user.id);
      }
      dash.walletPinLockEnabled = nextEnabled;
      const saved = await store.saveUserDashboard(dash);
      return res.json({
        ok: true,
        userDashboard: sanitizeUserDashboardForClient(saved),
      });
    }

    if (action === 'wallet_biometric_challenge') {
      const purpose = req.body?.purpose === 'register' ? 'register' : req.body?.purpose === 'unlock' ? 'unlock' : '';
      if (!purpose) {
        return res.status(400).json({ error: 'Invalid biometric challenge purpose.' });
      }
      if (!dash.walletPinHash) {
        return res.status(400).json({ error: 'Set a 4–6 digit Wallet PIN first before using Biometric Unlock.' });
      }
      const lockCheck = checkWalletPinRateLimit(user.id);
      if (!lockCheck.allowed) {
        return res.status(429).json({
          error: `Too many failed unlock attempts. Please wait ${lockCheck.retryAfterSec}s.`,
          retryAfterSec: lockCheck.retryAfterSec,
        });
      }
      if (purpose === 'register') {
        const currentPin = String(req.body?.currentWalletPin || '').trim();
        if (!/^\d{4,6}$/.test(currentPin) || !verifyPin(currentPin, dash.walletPinHash)) {
          const failState = recordWalletPinFailure(user.id);
          return res.status(403).json({
            error:
              failState.retryAfterSec > 0
                ? `Too many incorrect PIN attempts. Try again in ${failState.retryAfterSec}s.`
                : `Incorrect Wallet PIN. ${failState.remainingAttempts} attempt${failState.remainingAttempts === 1 ? '' : 's'} remaining.`,
            retryAfterSec: failState.retryAfterSec,
          });
        }
      }
      if (
        purpose === 'unlock' &&
        (!dash.walletBiometricEnabled || !dash.walletBiometricCredentialId || !dash.walletBiometricPublicKeySpki)
      ) {
        return res.status(400).json({ error: 'Biometric Unlock is not currently enabled on this account.' });
      }
      const challenge = crypto.randomBytes(32).toString('base64url');
      walletBiometricChallenges.set(user.id, {
        challenge,
        purpose,
        expiresAtMs: Date.now() + WALLET_BIOMETRIC_CHALLENGE_TTL_MS,
      });
      return res.json({
        ok: true,
        challenge,
        credentialId: purpose === 'unlock' ? dash.walletBiometricCredentialId : undefined,
        user: { id: user.id, name: user.name },
      });
    }

    if (action === 'wallet_biometric_register') {
      if (!dash.walletPinHash) {
        return res.status(400).json({ error: 'Create a 4–6 digit Wallet PIN before enabling Biometric Unlock.' });
      }
      const lockCheck = checkWalletPinRateLimit(user.id);
      if (!lockCheck.allowed) {
        return res.status(429).json({
          error: `Too many incorrect attempts. Try again in ${lockCheck.retryAfterSec}s.`,
          retryAfterSec: lockCheck.retryAfterSec,
        });
      }
      const currentPin = String(req.body?.currentWalletPin || '').trim();
      if (!/^\d{4,6}$/.test(currentPin) || !verifyPin(currentPin, dash.walletPinHash)) {
        const failState = recordWalletPinFailure(user.id);
        return res.status(403).json({
          error:
            failState.retryAfterSec > 0
              ? `Too many incorrect PIN attempts. Try again in ${failState.retryAfterSec}s.`
              : `Enter your current Wallet PIN to enroll Biometric Unlock. ${failState.remainingAttempts} attempt${failState.remainingAttempts === 1 ? '' : 's'} remaining.`,
          retryAfterSec: failState.retryAfterSec,
        });
      }

      const challengeCheck = consumeBiometricChallenge(user.id, 'register');
      if (!challengeCheck.ok) {
        return res.status(400).json({ error: challengeCheck.error });
      }

      const credentialId = typeof req.body?.credentialId === 'string' ? req.body.credentialId.trim() : '';
      const clientDataBuf = fromBase64UrlStrict(req.body?.clientDataJSON, 8192);
      const spkiBuf = fromBase64UrlStrict(req.body?.publicKeySpki, 2048);
      const algorithm = Number(req.body?.algorithm);
      const deviceLabel =
        typeof req.body?.deviceLabel === 'string' && req.body.deviceLabel.trim()
          ? req.body.deviceLabel.trim().slice(0, 60)
          : 'Device Biometrics';

      if (!credentialId || credentialId.length < 16 || credentialId.length > 512 || !/^[A-Za-z0-9_-]+$/.test(credentialId)) {
        return res.status(400).json({ error: 'Invalid biometric credential identifier.' });
      }
      if (!clientDataBuf || !spkiBuf || (algorithm !== -7 && algorithm !== -257)) {
        return res.status(400).json({ error: 'Unsupported or malformed biometric public key payload.' });
      }

      let clientData: { type?: string; challenge?: string; origin?: string };
      try {
        clientData = JSON.parse(clientDataBuf.toString('utf8')) as {
          type?: string;
          challenge?: string;
          origin?: string;
        };
      } catch {
        return res.status(400).json({ error: 'Invalid biometric clientDataJSON.' });
      }

      const originCheck = verifyWebAuthnOrigin(clientData.origin, req);
      if (
        clientData.type !== 'webauthn.create' ||
        typeof clientData.challenge !== 'string' ||
        !timingSafeStringEqual(clientData.challenge, challengeCheck.challenge) ||
        !originCheck.ok
      ) {
        return res.status(403).json({ error: 'Biometric enrollment challenge or origin verification failed.' });
      }

      try {
        const pubKey = crypto.createPublicKey({ key: spkiBuf, format: 'der', type: 'spki' });
        if (algorithm === -7 && pubKey.asymmetricKeyType !== 'ec') {
          return res.status(400).json({ error: 'Biometric key algorithm mismatch (expected EC key).' });
        }
        if (algorithm === -257 && pubKey.asymmetricKeyType !== 'rsa') {
          return res.status(400).json({ error: 'Biometric key algorithm mismatch (expected RSA key).' });
        }
      } catch {
        return res.status(400).json({ error: 'Could not validate biometric public key.' });
      }

      clearWalletPinFailures(user.id);
      dash.walletBiometricCredentialId = credentialId;
      dash.walletBiometricPublicKeySpki = spkiBuf.toString('base64url');
      dash.walletBiometricAlgorithm = algorithm;
      dash.walletBiometricDeviceLabel = deviceLabel;
      dash.walletBiometricEnrolledAt = now;
      dash.walletBiometricEnabled = true;
      dash.hasWalletBiometric = true;
      dash.walletPinLockEnabled = true;

      const saved = await store.saveUserDashboard(dash);
      return res.json({
        ok: true,
        userDashboard: sanitizeUserDashboardForClient(saved),
      });
    }

    if (action === 'wallet_biometric_verify') {
      const lockCheck = checkWalletPinRateLimit(user.id);
      if (!lockCheck.allowed) {
        return res.status(429).json({
          error: `Too many failed unlock attempts. Wallet locked for ${lockCheck.retryAfterSec}s.`,
          retryAfterSec: lockCheck.retryAfterSec,
        });
      }
      if (!dash.walletBiometricEnabled || !dash.walletBiometricCredentialId || !dash.walletBiometricPublicKeySpki) {
        return res.status(400).json({ error: 'Biometric Unlock is not enabled. Use your Wallet PIN instead.' });
      }

      const challengeCheck = consumeBiometricChallenge(user.id, 'unlock');
      if (!challengeCheck.ok) {
        return res.status(400).json({ error: challengeCheck.error });
      }

      const credentialId = typeof req.body?.credentialId === 'string' ? req.body.credentialId.trim() : '';
      const clientDataBuf = fromBase64UrlStrict(req.body?.clientDataJSON, 8192);
      const authDataBuf = fromBase64UrlStrict(req.body?.authenticatorData, 4096);
      const signatureBuf = fromBase64UrlStrict(req.body?.signature, 1024);

      if (
        !credentialId ||
        !timingSafeStringEqual(credentialId, dash.walletBiometricCredentialId) ||
        !clientDataBuf ||
        !authDataBuf ||
        !signatureBuf
      ) {
        const failState = recordWalletPinFailure(user.id);
        return res.status(403).json({
          error: 'Biometric verification failed. Please try again or enter your Wallet PIN.',
          retryAfterSec: failState.retryAfterSec,
        });
      }

      let clientData: { type?: string; challenge?: string; origin?: string };
      try {
        clientData = JSON.parse(clientDataBuf.toString('utf8')) as {
          type?: string;
          challenge?: string;
          origin?: string;
        };
      } catch {
        const failState = recordWalletPinFailure(user.id);
        return res.status(403).json({
          error: 'Malformed biometric assertion data.',
          retryAfterSec: failState.retryAfterSec,
        });
      }

      const originCheck = verifyWebAuthnOrigin(clientData.origin, req);
      if (
        clientData.type !== 'webauthn.get' ||
        typeof clientData.challenge !== 'string' ||
        !timingSafeStringEqual(clientData.challenge, challengeCheck.challenge) ||
        !originCheck.ok ||
        !verifyWebAuthnAuthenticatorData(authDataBuf, originCheck.hostname)
      ) {
        const failState = recordWalletPinFailure(user.id);
        return res.status(403).json({
          error: 'Biometric verification could not be confirmed on this device. Use your Wallet PIN instead.',
          retryAfterSec: failState.retryAfterSec,
        });
      }

      let signatureValid = false;
      try {
        const spkiBuf = fromBase64UrlStrict(dash.walletBiometricPublicKeySpki, 2048);
        if (spkiBuf) {
          const publicKey = crypto.createPublicKey({ key: spkiBuf, format: 'der', type: 'spki' });
          const clientDataHash = crypto.createHash('sha256').update(clientDataBuf).digest();
          const signedPayload = Buffer.concat([authDataBuf, clientDataHash]);
          signatureValid = crypto.verify('sha256', signedPayload, publicKey, signatureBuf);
        }
      } catch {
        signatureValid = false;
      }

      if (!signatureValid) {
        const failState = recordWalletPinFailure(user.id);
        return res.status(403).json({
          error:
            failState.retryAfterSec > 0
              ? `Too many failed unlock attempts. Wallet locked for ${failState.retryAfterSec}s.`
              : 'Biometric signature verification failed. Enter your Wallet PIN to unlock.',
          retryAfterSec: failState.retryAfterSec,
        });
      }

      clearWalletPinFailures(user.id);
      return res.json({
        ok: true,
        unlocked: true,
        userDashboard: sanitizeUserDashboardForClient(dash),
      });
    }

    if (action === 'wallet_biometric_toggle') {
      if (!dash.walletBiometricCredentialId || !dash.walletBiometricPublicKeySpki) {
        return res.status(400).json({ error: 'Enroll Fingerprint or Face ID first before toggling Biometric Unlock.' });
      }
      dash.walletBiometricEnabled = Boolean(req.body?.enabled);
      const saved = await store.saveUserDashboard(dash);
      return res.json({
        ok: true,
        userDashboard: sanitizeUserDashboardForClient(saved),
      });
    }

    if (action === 'wallet_biometric_remove') {
      dash.walletBiometricEnabled = false;
      dash.hasWalletBiometric = false;
      dash.walletBiometricCredentialId = undefined;
      dash.walletBiometricPublicKeySpki = undefined;
      dash.walletBiometricAlgorithm = undefined;
      dash.walletBiometricDeviceLabel = undefined;
      dash.walletBiometricEnrolledAt = undefined;
      walletBiometricChallenges.delete(user.id);
      const saved = await store.saveUserDashboard(dash);
      return res.json({
        ok: true,
        userDashboard: sanitizeUserDashboardForClient(saved),
      });
    }

    if (action === 'wallet_topup') {
      const amount = Math.round(Number(req.body?.amount) * 100) / 100;
      const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 120) : '';
      if (!Number.isFinite(amount) || amount <= 0 || amount > 100000) {
        return res.status(400).json({ error: 'Enter a valid cash-in amount (₱1 – ₱100,000).' });
      }
      dash.walletBalance = Math.round((dash.walletBalance + amount) * 100) / 100;
      dash.transactions = prependTx(dash.transactions, {
        id: makeTxId(),
        walletType: 'wallet',
        kind: 'topup',
        amount,
        note: note || 'Wallet Cash-In Deposit',
        createdAt: now,
      });
      const saved = await store.saveUserDashboard(dash);
      await store.recordChoyBankFlow({
        asset: 'wallet',
        direction: 'user_in',
        amount,
        userId: user.id,
        userName: user.name,
        source: 'wallet_topup',
        note: note || `User Choy Wallet Cash-In by ${user.name}`,
      });
      return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved) });
    }

    if (action === 'set_withdrawal_pin') {
      const newPin = String(req.body?.withdrawalPin || '').trim();
      if (!/^\d{4,6}$/.test(newPin)) {
        return res.status(400).json({ error: 'Withdrawal PIN must be 4 to 6 numeric digits.' });
      }
      dash.withdrawalPinHash = hashPin(newPin);
      dash.hasWithdrawalPin = true;
      const saved = await store.saveUserDashboard(dash);
      return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved) });
    }

    if (action === 'update_cover_photo') {
      const rawCover = typeof req.body?.coverPhotoUrl === 'string' ? req.body.coverPhotoUrl.trim() : '';
      const cleanCover = rawCover ? sanitizeMediaUrl(rawCover) : '';
      dash.coverPhotoUrl = cleanCover || undefined;
      const saved = await store.saveUserDashboard(dash);
      broadcastSync('users');
      return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved) });
    }

    if (action === 'confirm_age_18') {
      // Irreversible 18+ authorization lock: once confirmed, cannot be unchecked.
      if (!dash.age18ConfirmedAt) {
        dash.age18ConfirmedAt = now;
        const saved = await store.saveUserDashboard(dash);
        return res.json({ ok: true, age18ConfirmedAt: saved.age18ConfirmedAt, userDashboard: sanitizeUserDashboardForClient(saved) });
      }
      return res.json({ ok: true, age18ConfirmedAt: dash.age18ConfirmedAt, userDashboard: sanitizeUserDashboardForClient(dash) });
    }

    if (action === 'save_media_folders') {
      const rawFolders = Array.isArray(req.body?.mediaFolders) ? req.body.mediaFolders : [];
      const sanitizedFolders = rawFolders.slice(0, 50).map((f: Record<string, unknown>, idx: number) => {
        const cat = f?.category === 'video' || f?.category === 'music' ? f.category : 'photo';
        const items = Array.isArray(f?.items)
          ? (f.items as Array<Record<string, unknown>>)
              .slice(0, 60)
              .map((it, iIdx) => ({
                id: String(it?.id || `item_${Date.now()}_${iIdx}`).slice(0, 64),
                title: String(it?.title || 'Untitled File').trim().slice(0, 100),
                url: sanitizeMediaUrl(String(it?.url || '')) || '',
                createdAt: typeof it?.createdAt === 'string' ? it.createdAt : now,
              }))
              .filter((it) => Boolean(it.url))
          : [];
        return {
          id: String(f?.id || `fld_${Date.now()}_${idx}`).slice(0, 64),
          name: String(f?.name || 'My Folder').trim().slice(0, 80),
          category: cat as 'photo' | 'video' | 'music',
          items,
          createdAt: typeof f?.createdAt === 'string' ? f.createdAt : now,
        };
      });
      dash.mediaFolders = sanitizedFolders;
      const saved = await store.saveUserDashboard(dash);
      return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved) });
    }

    if (action === 'wallet_withdraw') {
      const amount = Math.round(Number(req.body?.amount) * 100) / 100;
      const receiverName =
        typeof req.body?.receiverName === 'string' && req.body.receiverName.trim()
          ? req.body.receiverName.trim().slice(0, 100)
          : user.name;
      const walletType =
        typeof req.body?.walletType === 'string' && req.body.walletType.trim()
          ? req.body.walletType.trim().slice(0, 50)
          : 'GCash';
      const rawAccountNum =
        typeof req.body?.accountNumber === 'string' && req.body.accountNumber.trim()
          ? req.body.accountNumber
          : typeof req.body?.withdrawalNumber === 'string'
          ? req.body.withdrawalNumber
          : '';
      const accountNumber = rawAccountNum.trim().slice(0, 60);
      const withdrawalPin = String(req.body?.withdrawalPin || '').trim();
      const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 160) : '';

      if (!Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({ error: 'Enter a valid cash-out amount.' });
      }
      if (!receiverName || !accountNumber) {
        return res.status(400).json({ error: 'Enter Receiver Name and Withdrawal Number / Account Number.' });
      }
      if (!withdrawalPin) {
        return res.status(400).json({ error: 'Enter your Withdrawal PIN to confirm cash-out.' });
      }
      if (dash.withdrawalPinHash) {
        if (!verifyPin(withdrawalPin, dash.withdrawalPinHash)) {
          return res.status(403).json({ error: 'Incorrect Withdrawal PIN. Please try again.' });
        }
      } else {
        const storedUser = await store.getUserById(user.id);
        if (!storedUser || !verifyPin(withdrawalPin, storedUser.pinHash)) {
          return res.status(403).json({
            error: 'Incorrect PIN. Use your account login PIN or set a custom Withdrawal PIN first.',
          });
        }
      }
      if (dash.walletBalance < amount) {
        return res.status(400).json({ error: 'Insufficient Wallet balance.' });
      }
      const withdrawOtpCheck = await verifyAndConsumePaymentOtp(user.id, 'withdrawal', req.body?.otpToken);
      if (!withdrawOtpCheck.ok) {
        return res.status(403).json({ error: withdrawOtpCheck.error });
      }
      const balanceBefore = dash.walletBalance;
      dash.walletBalance = Math.round((dash.walletBalance - amount) * 100) / 100;
      const reqId = `wd_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
      dash.withdrawalRequests = [
        {
          id: reqId,
          receiverName,
          walletType,
          accountNumber,
          walletBalanceBefore: balanceBefore,
          amount,
          status: 'pending' as const,
          createdAt: now,
        },
        ...(dash.withdrawalRequests || []),
      ].slice(0, 40);
      dash.transactions = prependTx(dash.transactions, {
        id: makeTxId(),
        walletType: 'wallet',
        kind: 'withdraw',
        amount: -amount,
        note:
          note ||
          `Cash-Out (${walletType} • ${accountNumber} • Receiver: ${receiverName}) — Est. 10 mins to 1 hr`,
        createdAt: now,
      });
      const saved = await store.saveUserDashboard(dash);
      await store.recordChoyBankFlow({
        asset: 'wallet',
        direction: 'user_out',
        amount,
        userId: user.id,
        userName: user.name,
        source: 'wallet_withdraw',
        note: `User Choy Wallet Cash-Out (${walletType} • ${accountNumber} • ${receiverName})`,
      });
      broadcastSync('users');
      return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved), withdrawalId: reqId });
    }

    if (action === 'wallet_transfer') {
      const walletType: 'wallet' | 'choy_wallet' =
        req.body?.walletType === 'choy_wallet' ? 'choy_wallet' : 'wallet';
      const recipientId = typeof req.body?.recipientId === 'string' ? req.body.recipientId.trim() : '';
      const amount = Math.round(Number(req.body?.amount) * 100) / 100;
      const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 120) : '';
      const transactionPin = typeof req.body?.transactionPin === 'string' ? req.body.transactionPin.trim() : '';
      if (!recipientId || recipientId === user.id) {
        return res.status(400).json({ error: 'Select a valid member to transfer to.' });
      }
      if (!Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({ error: 'Enter a valid transfer amount.' });
      }
      const allUsers = await store.listUsers(true);
      const recipient = allUsers.find((u) => u.id === recipientId);
      if (!recipient) {
        return res.status(404).json({ error: 'Recipient user not found.' });
      }
      const senderRecord = await store.getUserById(user.id);

      const transferOutcome = await runWithLock(`user:${user.id}`, async () => {
        const freshDash = await store.getUserDashboard(user.id);
        if (freshDash.walletPinLockEnabled !== false) {
          if (!transactionPin) {
            return {
              error: 'Enter your 4-6 digit Wallet PIN (or Login PIN) to confirm this transfer.',
              status: 403 as const,
            };
          }
          const expectedHash = freshDash.walletPinHash || freshDash.withdrawalPinHash || senderRecord?.pinHash;
          if (!expectedHash || !verifyPin(transactionPin, expectedHash)) {
            return {
              error: 'Incorrect Transaction PIN. Transfer cancelled to protect your wallet.',
              status: 403 as const,
            };
          }
        }
        const vipPerkApplied = isVipCrownActive(freshDash);
        const feeApplied = calcTransferFee(amount, walletType, vipPerkApplied);
        const totalDebit = Math.round((amount + feeApplied) * 100) / 100;

        if (walletType === 'wallet') {
          if (freshDash.walletBalance < totalDebit) {
            return {
              error: feeApplied > 0
                ? `Insufficient Cash Wallet balance (Need ₱${totalDebit.toFixed(2)} including ₱${feeApplied.toFixed(2)} fee).`
                : 'Insufficient Wallet balance.',
              status: 400 as const,
            };
          }
          freshDash.walletBalance = Math.round((freshDash.walletBalance - totalDebit) * 100) / 100;
        } else {
          const programsCfg = await store.getChoyProgramsConfig();
          if (!programsCfg.choyWallet.allowTransfers && user.role !== 'admin') {
            return { error: 'CHOY Coin transfers are currently paused by Admin.', status: 403 as const };
          }
          if (freshDash.choyWalletBalance < totalDebit) {
            return {
              error: feeApplied > 0
                ? `Insufficient Choy Wallet balance (Need ${totalDebit.toLocaleString()} CHOY including ${feeApplied} CHOY fee).`
                : 'Insufficient Choy Wallet balance.',
              status: 400 as const,
            };
          }
          freshDash.choyWalletBalance = Math.round((freshDash.choyWalletBalance - totalDebit) * 100) / 100;
        }
        const feeLabel =
          feeApplied > 0
            ? ` (incl. ${walletType === 'wallet' ? `₱${feeApplied.toFixed(2)}` : `${feeApplied} CHOY`} transfer fee)`
            : vipPerkApplied
            ? ' (VIP Crown ₱0 Fee ✓)'
            : '';
        const txId = makeTxId();
        freshDash.transactions = prependTx(freshDash.transactions, {
          id: txId,
          walletType,
          kind: 'transfer_out',
          amount: -totalDebit,
          note: `${note || `Sent to ${recipient.name}`}${feeLabel}`,
          counterparty: recipient.name,
          createdAt: now,
        });
        const saved = await store.saveUserDashboard(freshDash);
        return { saved, feeApplied, vipPerkApplied, totalDebit, txId };
      });

      if ('error' in transferOutcome) {
        return res.status(transferOutcome.status ?? 400).json({ error: transferOutcome.error });
      }

      await runWithLock(`user:${recipient.id}`, async () => {
        const recipientDash = await store.getUserDashboard(recipient.id);
        if (walletType === 'wallet') {
          recipientDash.walletBalance = Math.round((recipientDash.walletBalance + amount) * 100) / 100;
        } else {
          recipientDash.choyWalletBalance = Math.round((recipientDash.choyWalletBalance + amount) * 100) / 100;
        }
        recipientDash.transactions = prependTx(recipientDash.transactions, {
          id: makeTxId(),
          walletType,
          kind: 'transfer_in',
          amount,
          note: note || `Received from ${user.name}`,
          counterparty: user.name,
          createdAt: now,
        });
        await store.saveUserDashboard(recipientDash);
      });
      void store.addUserNotification(recipient.id, {
        title: walletType === 'choy_wallet' ? 'Choy Coins Received' : 'Cash Received',
        message: `${user.name} sent you ${
          walletType === 'choy_wallet' ? `${amount.toLocaleString()} CHOY` : `₱${amount.toFixed(2)}`
        }${note ? ` — "${note}"` : ''}.`,
        category: 'wallet',
        linkTab: 'dashboard',
      });
      broadcastSync('users');
      return res.json({
        ok: true,
        feeApplied: transferOutcome.feeApplied,
        vipPerkApplied: transferOutcome.vipPerkApplied,
        receipt: {
          id: transferOutcome.txId,
          createdAt: now,
          walletType,
          kind: 'transfer_out',
          amount,
          feeApplied: transferOutcome.feeApplied,
          totalAmount: transferOutcome.totalDebit,
          vipPerkApplied: transferOutcome.vipPerkApplied,
          senderName: user.name,
          counterparty: recipient.name,
          note: note || `Transfer to ${recipient.name}`,
        },
        userDashboard: sanitizeUserDashboardForClient(transferOutcome.saved),
      });
    }

    if (action === 'choy_wallet_convert') {
      const programsCfg = await store.getChoyProgramsConfig();
      if (!programsCfg.choyWallet.allowConvert && user.role !== 'admin') {
        return res.status(403).json({ error: 'Wallet-to-CHOY conversion is currently paused by Admin.' });
      }
      const phpAmount = Math.round(Number(req.body?.amount) * 100) / 100;
      if (!Number.isFinite(phpAmount) || phpAmount <= 0) {
        return res.status(400).json({ error: 'Enter a valid Wallet amount to convert.' });
      }
      if (phpAmount < programsCfg.choyWallet.minConvertPhp) {
        return res.status(400).json({ error: `Minimum conversion amount is ₱${programsCfg.choyWallet.minConvertPhp}.` });
      }
      if (phpAmount > programsCfg.choyWallet.maxConvertPhp) {
        return res.status(400).json({ error: `Maximum conversion amount is ₱${programsCfg.choyWallet.maxConvertPhp}.` });
      }
      if (dash.walletBalance < phpAmount) {
        return res.status(400).json({ error: 'Insufficient Cash Wallet balance.' });
      }
      const rate = programsCfg.choyWallet.conversionRate;
      const choyCoins = Math.round(phpAmount * rate * 100) / 100;
      dash.walletBalance = Math.round((dash.walletBalance - phpAmount) * 100) / 100;
      dash.choyWalletBalance = Math.round((dash.choyWalletBalance + choyCoins) * 100) / 100;
      dash.transactions = [
        {
          id: makeTxId(),
          walletType: 'choy_wallet' as const,
          kind: 'convert' as const,
          amount: choyCoins,
          note: `Converted ₱${phpAmount.toFixed(2)} → +${choyCoins} CHOY (Rate ₱1=${rate})`,
          createdAt: now,
        },
        {
          id: makeTxId(),
          walletType: 'wallet' as const,
          kind: 'convert' as const,
          amount: -phpAmount,
          note: `Converted to ${choyCoins} CHOY`,
          createdAt: now,
        },
        ...dash.transactions,
      ].slice(0, 60);
      const saved = await store.saveUserDashboard(dash);
      await store.recordChoyBankFlow({
        asset: 'wallet',
        direction: 'user_out',
        amount: phpAmount,
        userId: user.id,
        userName: user.name,
        source: 'convert_to_coins',
        note: `Converted ₱${phpAmount.toFixed(2)} Choy Wallet → ${choyCoins} Choy Coins`,
      });
      await store.recordChoyBankFlow({
        asset: 'coins',
        direction: 'user_in',
        amount: choyCoins,
        userId: user.id,
        userName: user.name,
        source: 'convert_to_coins',
        note: `Issued ${choyCoins} Choy Coins from ₱${phpAmount.toFixed(2)} Choy Wallet`,
      });
      return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved) });
    }

    if (action === 'choy_wallet_redeem') {
      const programsCfg = await store.getChoyProgramsConfig();
      const rate = programsCfg.choyWallet.conversionRate || 10;
      const mode = req.body?.mode === 'catalog' ? 'catalog' : 'to_wallet';

      if (mode === 'to_wallet') {
        if (!programsCfg.choyWallet.allowConvert && user.role !== 'admin') {
          return res.status(403).json({ error: 'CHOY Wallet conversion/redemption is currently paused by Admin.' });
        }
        const choyAmount = Math.round(Number(req.body?.choyAmount ?? req.body?.amount) * 100) / 100;
        if (!Number.isFinite(choyAmount) || choyAmount <= 0) {
          return res.status(400).json({ error: 'Enter a valid CHOY Coin amount to redeem.' });
        }
        const phpAmount = Math.round((choyAmount / rate) * 100) / 100;
        if (!Number.isFinite(phpAmount) || phpAmount < 1) {
          return res.status(400).json({ error: `Minimum redemption is ${rate} CHOY (₱1.00).` });
        }
        if (phpAmount > programsCfg.choyWallet.maxConvertPhp) {
          return res.status(400).json({ error: `Maximum single redemption is ₱${programsCfg.choyWallet.maxConvertPhp.toLocaleString()} (${(programsCfg.choyWallet.maxConvertPhp * rate).toLocaleString()} CHOY).` });
        }
        if (dash.choyWalletBalance < choyAmount) {
          return res.status(400).json({ error: `Insufficient Choy Wallet balance (Need ${choyAmount.toLocaleString()} CHOY).` });
        }
        dash.choyWalletBalance = Math.round((dash.choyWalletBalance - choyAmount) * 100) / 100;
        dash.walletBalance = Math.round((dash.walletBalance + phpAmount) * 100) / 100;
        dash.transactions = [
          {
            id: makeTxId(),
            walletType: 'choy_wallet' as const,
            kind: 'convert' as const,
            amount: -choyAmount,
            note: `Redeemed ${choyAmount} CHOY → ₱${phpAmount.toFixed(2)} Cash Wallet (${rate} CHOY = ₱1)`,
            createdAt: now,
          },
          {
            id: makeTxId(),
            walletType: 'wallet' as const,
            kind: 'convert' as const,
            amount: phpAmount,
            note: `Redeemed from ${choyAmount} CHOY Coins`,
            createdAt: now,
          },
          ...dash.transactions,
        ].slice(0, 60);
        const saved = await store.saveUserDashboard(dash);
        await store.recordChoyBankFlow({
          asset: 'coins',
          direction: 'user_out',
          amount: choyAmount,
          userId: user.id,
          userName: user.name,
          source: 'redeem_coins',
          note: `Redeemed ${choyAmount} Choy Coins → ₱${phpAmount.toFixed(2)} Choy Wallet`,
        });
        await store.recordChoyBankFlow({
          asset: 'wallet',
          direction: 'user_in',
          amount: phpAmount,
          userId: user.id,
          userName: user.name,
          source: 'redeem_coins',
          note: `Credited ₱${phpAmount.toFixed(2)} Choy Wallet from ${choyAmount} Choy Coins`,
        });
        return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved) });
      }

      const itemId = typeof req.body?.itemId === 'string' ? req.body.itemId.trim() : '';
      const redeemCatalog: Record<
        string,
        | { kind: 'wallet_credit'; title: string; costChoy: number; creditPhp: number }
        | { kind: 'plan_pass'; title: string; costChoy: number; plan: 'starter' | 'choy_pro_monthly' | 'vip_supporter' }
      > = {
        voucher_50: {
          kind: 'wallet_credit',
          title: '₱50 GCash / Wallet Reload Voucher',
          costChoy: Math.round(50 * rate),
          creditPhp: 50,
        },
        voucher_100: {
          kind: 'wallet_credit',
          title: '₱100 Shopping Store Voucher',
          costChoy: Math.round(100 * rate),
          creditPhp: 100,
        },
        pass_starter: {
          kind: 'plan_pass',
          title: 'Starter Plan Pass (30 Days)',
          costChoy: programsCfg.choyPro.starterChoy,
          plan: 'starter',
        },
        pass_pro: {
          kind: 'plan_pass',
          title: 'Pro Plan Pass (30 Days)',
          costChoy: programsCfg.choyPro.monthlyChoy,
          plan: 'choy_pro_monthly',
        },
        pass_enterprise: {
          kind: 'plan_pass',
          title: 'Enterprise VIP Pass (30 Days)',
          costChoy: programsCfg.choyPro.vipChoy,
          plan: 'vip_supporter',
        },
        voucher_500: {
          kind: 'wallet_credit',
          title: '₱500 Cash Wallet Bonus Voucher',
          costChoy: Math.round(500 * rate),
          creditPhp: 500,
        },
      };

      const rewardItem = redeemCatalog[itemId];
      if (!rewardItem) {
        return res.status(400).json({ error: 'Invalid redemption catalog reward selected.' });
      }
      if (dash.choyWalletBalance < rewardItem.costChoy) {
        return res.status(400).json({
          error: `Insufficient CHOY Wallet balance (Need ${rewardItem.costChoy.toLocaleString()} CHOY for ${rewardItem.title}).`,
        });
      }

      dash.choyWalletBalance = Math.round((dash.choyWalletBalance - rewardItem.costChoy) * 100) / 100;
      const newTxs: WalletTxItem[] = [
        {
          id: makeTxId(),
          walletType: 'choy_wallet',
          kind: 'reward',
          amount: -rewardItem.costChoy,
          note: `Redeemed: ${rewardItem.title} (-${rewardItem.costChoy.toLocaleString()} CHOY)`,
          createdAt: now,
        },
      ];

      if (rewardItem.kind === 'wallet_credit') {
        dash.walletBalance = Math.round((dash.walletBalance + rewardItem.creditPhp) * 100) / 100;
        newTxs.unshift({
          id: makeTxId(),
          walletType: 'wallet',
          kind: 'reward',
          amount: rewardItem.creditPhp,
          note: `Redeemed Voucher Credit: ${rewardItem.title} (+₱${rewardItem.creditPhp.toFixed(2)})`,
          createdAt: now,
        });
      } else {
        dash.choyProActive = true;
        if (!dash.choyProActivatedAt) dash.choyProActivatedAt = now;
        dash.subscriptionPlan = rewardItem.plan;
        dash.subscriptionStatus = 'active';
        dash.subscriptionAutoRenew = false;
        dash.subscriptionRenewAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      }

      dash.transactions = [...newTxs, ...dash.transactions].slice(0, 60);
      const saved = await store.saveUserDashboard(dash);
      broadcastSync('users');
      return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved) });
    }

    if (action === 'activate_choy_pro') {
      const programsCfg = await store.getChoyProgramsConfig();
      if (!programsCfg.choyPro.enabled && user.role !== 'admin') {
        return res.status(403).json({ error: 'Choy Pro upgrades are currently paused by Admin.' });
      }
      const paymentMethod: 'wallet' | 'choy_wallet' =
        req.body?.paymentMethod === 'choy_wallet' ? 'choy_wallet' : 'wallet';
      if (dash.choyProActive) {
        return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(dash) });
      }
      const proOtpCheck = await verifyAndConsumePaymentOtp(user.id, 'subscription', req.body?.otpToken);
      if (!proOtpCheck.ok) {
        return res.status(400).json({ error: proOtpCheck.error });
      }
      if (paymentMethod === 'wallet') {
        const baseFee = programsCfg.choyPro.monthlyPhp;
        const promoRes = resolvePromoDiscount(programsCfg.promos, req.body?.promoCode, 'subscription', baseFee);
        if (promoRes.error) return res.status(400).json({ error: promoRes.error });
        const fee = promoRes.finalAmount;
        if (dash.walletBalance < fee) {
          return res.status(400).json({ error: `Need ₱${fee.toFixed(2)} in Cash Wallet (or pay with ${programsCfg.choyPro.monthlyChoy} CHOY).` });
        }
        dash.walletBalance = Math.round((dash.walletBalance - fee) * 100) / 100;
        dash.transactions = prependTx(dash.transactions, {
          id: makeTxId(),
          walletType: 'wallet',
          kind: 'choy_pro',
          amount: -fee,
          note: promoRes.code
            ? `Activated Choy Pro Membership (Promo ${promoRes.code}: -₱${promoRes.discount.toFixed(2)})`
            : 'Activated Choy Pro Membership',
          createdAt: now,
        });
      } else {
        const baseFee = programsCfg.choyPro.monthlyChoy;
        const promoRes = resolvePromoDiscount(programsCfg.promos, req.body?.promoCode, 'subscription', baseFee);
        if (promoRes.error) return res.status(400).json({ error: promoRes.error });
        const fee = promoRes.finalAmount;
        if (dash.choyWalletBalance < fee) {
          return res.status(400).json({ error: `Need ${fee} CHOY in Choy Wallet (or pay ₱${programsCfg.choyPro.monthlyPhp} via Wallet).` });
        }
        dash.choyWalletBalance = Math.round((dash.choyWalletBalance - fee) * 100) / 100;
        dash.transactions = prependTx(dash.transactions, {
          id: makeTxId(),
          walletType: 'choy_wallet',
          kind: 'choy_pro',
          amount: -fee,
          note: promoRes.code
            ? `Activated Choy Pro with CHOY Coins (Promo ${promoRes.code}: -${promoRes.discount} CHOY)`
            : 'Activated Choy Pro with CHOY Coins',
          createdAt: now,
        });
      }
      dash.choyProActive = true;
      dash.choyProActivatedAt = now;
      if (dash.subscriptionPlan === 'free') {
        dash.subscriptionPlan = 'choy_pro_monthly';
        dash.subscriptionStatus = 'active';
        dash.subscriptionRenewAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      }
      const saved = await store.saveUserDashboard(dash);
      broadcastSync('users');
      return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved) });
    }

    if (action === 'update_subscription') {
      const subAction = req.body?.subAction;
      if (subAction === 'toggle_renew') {
        dash.subscriptionAutoRenew = !dash.subscriptionAutoRenew;
        const saved = await store.saveUserDashboard(dash);
        return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved) });
      }
      if (subAction === 'cancel') {
        dash.subscriptionStatus = 'cancelled';
        dash.subscriptionAutoRenew = false;
        dash.choyProActive = false;
        const saved = await store.saveUserDashboard(dash);
        broadcastSync('users');
        return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved) });
      }
      if (subAction === 'start_trial') {
        const rawTrialPlan = req.body?.plan;
        const trialPlan: 'starter' | 'choy_pro_monthly' | 'choy_pro_annual' | 'vip_supporter' =
          rawTrialPlan === 'starter' ||
          rawTrialPlan === 'choy_pro_annual' ||
          rawTrialPlan === 'vip_supporter'
            ? rawTrialPlan
            : 'choy_pro_monthly';
        const pm: 'stripe_card' | 'gcash' = req.body?.paymentMethod === 'gcash' ? 'gcash' : 'stripe_card';
        const paymentLabel = String(req.body?.paymentLabel || '').trim().slice(0, 80);
        if (!paymentLabel) {
          return res.status(400).json({
            error: 'Please enter your Stripe Card holder/last-4 or GCash number to start your free trial.',
          });
        }
        const trialOtpCheck = await verifyAndConsumePaymentOtp(user.id, 'subscription', req.body?.otpToken);
        if (!trialOtpCheck.ok) {
          return res.status(403).json({ error: trialOtpCheck.error });
        }
        const trialEndIso = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
        dash.subscriptionPlan = trialPlan;
        dash.subscriptionStatus = 'trialing';
        dash.subscriptionAutoRenew = true;
        dash.subscriptionPaymentMethod = pm;
        dash.subscriptionPaymentLabel = paymentLabel;
        dash.subscriptionTrialEndsAt = trialEndIso;
        dash.subscriptionRenewAt = trialEndIso;
        dash.choyProActive = true;
        if (!dash.choyProActivatedAt) dash.choyProActivatedAt = now;
        dash.transactions = prependTx(dash.transactions, {
          id: makeTxId(),
          walletType: 'wallet',
          kind: 'subscription',
          amount: 0,
          note: `Started 14-Day Free Trial (${trialPlan}, Due Today ₱0, Auto-Deduct via ${pm === 'gcash' ? 'GCash' : 'Stripe Card'})`,
          createdAt: now,
        });
        const saved = await store.saveUserDashboard(dash);
        broadcastSync('users');
        return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved) });
      }
      const programsCfg = await store.getChoyProgramsConfig();
      type SubPlan = 'free' | 'starter' | 'choy_pro_monthly' | 'choy_pro_annual' | 'vip_supporter';
      const rawPlan = req.body?.plan;
      const plan: SubPlan =
        rawPlan === 'starter' ||
        rawPlan === 'choy_pro_monthly' ||
        rawPlan === 'choy_pro_annual' ||
        rawPlan === 'vip_supporter'
          ? rawPlan
          : 'free';
      if (plan !== 'free' && !programsCfg.choyPro.enabled && user.role !== 'admin') {
        return res.status(403).json({ error: 'Paid subscriptions are currently paused by Admin.' });
      }
      const paymentMethod: 'wallet' | 'choy_wallet' =
        req.body?.paymentMethod === 'choy_wallet' ? 'choy_wallet' : 'wallet';
      const planTable = getSubscriptionPlanCatalog(programsCfg);
      const planMeta = planTable[plan];

      if (plan !== 'free') {
        const subOtpCheck = await verifyAndConsumePaymentOtp(user.id, 'subscription', req.body?.otpToken);
        if (!subOtpCheck.ok) {
          return res.status(403).json({ error: subOtpCheck.error });
        }
        if (paymentMethod === 'wallet') {
          const promoRes = resolvePromoDiscount(programsCfg.promos, req.body?.promoCode, 'subscription', planMeta.php);
          if (promoRes.error) return res.status(400).json({ error: promoRes.error });
          const chargePhp = promoRes.finalAmount;
          if (dash.walletBalance < chargePhp) {
            return res.status(400).json({ error: `Need ₱${chargePhp.toFixed(2)} in Cash Wallet for ${planMeta.label}.` });
          }
          dash.walletBalance = Math.round((dash.walletBalance - chargePhp) * 100) / 100;
          dash.transactions = prependTx(dash.transactions, {
            id: makeTxId(),
            walletType: 'wallet',
            kind: 'subscription',
            amount: -chargePhp,
            note: promoRes.code
              ? `Subscribed: ${planMeta.label} (Promo ${promoRes.code}: -₱${promoRes.discount.toFixed(2)})`
              : `Subscribed: ${planMeta.label}`,
            createdAt: now,
          });
        } else {
          const promoRes = resolvePromoDiscount(programsCfg.promos, req.body?.promoCode, 'subscription', planMeta.choy);
          if (promoRes.error) return res.status(400).json({ error: promoRes.error });
          const chargeChoy = promoRes.finalAmount;
          if (dash.choyWalletBalance < chargeChoy) {
            return res.status(400).json({ error: `Need ${chargeChoy} CHOY in Choy Wallet for ${planMeta.label}.` });
          }
          dash.choyWalletBalance = Math.round((dash.choyWalletBalance - chargeChoy) * 100) / 100;
          dash.transactions = prependTx(dash.transactions, {
            id: makeTxId(),
            walletType: 'choy_wallet',
            kind: 'subscription',
            amount: -chargeChoy,
            note: promoRes.code
              ? `Subscribed: ${planMeta.label} (Promo ${promoRes.code}: -${promoRes.discount} CHOY)`
              : `Subscribed: ${planMeta.label}`,
            createdAt: now,
          });
        }
        dash.choyProActive = true;
        if (!dash.choyProActivatedAt) dash.choyProActivatedAt = now;
        dash.subscriptionRenewAt = new Date(Date.now() + planMeta.days * 24 * 60 * 60 * 1000).toISOString();
      } else {
        dash.choyProActive = false;
        dash.subscriptionRenewAt = undefined;
      }

      dash.subscriptionPlan = plan;
      dash.subscriptionStatus = 'active';
      dash.subscriptionAutoRenew = plan !== 'free';
      const saved = await store.saveUserDashboard(dash);
      broadcastSync('users');
      return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved) });
    }

    if (action === 'accept_rules') {
      dash.rulesAcceptedAt = now;
      const saved = await store.saveUserDashboard(dash);
      return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved) });
    }

    if (action === 'sign_acknowledgment') {
      const signedName =
        typeof req.body?.signedName === 'string' && req.body.signedName.trim()
          ? req.body.signedName.trim().slice(0, 80)
          : user.name;
      dash.acknowledgmentSignedName = signedName;
      dash.acknowledgmentSignedAt = now;
      const saved = await store.saveUserDashboard(dash);
      return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved) });
    }

    if (action === 'claim_daily_checkin') {
      const checkinDate = new Date().toISOString().slice(0, 10);
      if (dash.lastCheckinDate === checkinDate) {
        return res.status(400).json({ error: 'Already claimed today!' });
      }
      const DAILY_REWARD_SCHEDULE = [10, 5, 10, 5, 20, 15, 50];
      const currentDay = Math.max(1, Math.min(7, Number(dash.dailyCheckinDay) || 1));
      const baseCoins = DAILY_REWARD_SCHEDULE[currentDay - 1] ?? 10;
      const vipDoubled = isVipCrownActive(dash);
      const addCoins = vipDoubled ? baseCoins * 2 : baseCoins;
      const nextDay = currentDay >= 7 ? 1 : currentDay + 1;
      const newSymbols = Array.isArray(req.body?.claimedSymbols) ? req.body.claimedSymbols.filter((s: unknown) => typeof s === 'string').slice(0, 12) : [];
      dash.choyWalletBalance = Math.round((dash.choyWalletBalance + addCoins) * 100) / 100;
      dash.dailyCheckinDay = nextDay;
      dash.lastCheckinDate = checkinDate;
      dash.claimedSymbols = newSymbols;
      dash.transactions = prependTx(dash.transactions, {
        id: makeTxId(),
        walletType: 'choy_wallet',
        kind: 'reward',
        amount: addCoins,
        note: `Daily Login Streak Day ${currentDay} (+${addCoins} Choy Coins${vipDoubled ? ' · 2× VIP Crown' : ''})`,
        createdAt: now,
      });
      const saved = await store.saveUserDashboard(dash);
      await store.recordChoyBankFlow({
        asset: 'coins',
        direction: 'user_in',
        amount: addCoins,
        userId: user.id,
        userName: user.name,
        source: 'daily_checkin',
        note: `Daily Check-in Reward (+${addCoins} Choy Coins${vipDoubled ? ' VIP 2x' : ''})`,
      });
      broadcastSync('users');
      return res.json({
        ok: true,
        coinsAwarded: addCoins,
        vipDoubled,
        userDashboard: sanitizeUserDashboardForClient(saved),
      });
    }

    if (action === 'claim_mystery_bonus') {
      if (dash.mysteryBonusClaimed) {
        return res.status(400).json({ error: 'Mystery bonus already claimed.' });
      }
      const symbols = Array.isArray(dash.claimedSymbols) ? dash.claimedSymbols : [];
      if (symbols.length < 7) {
        return res.status(400).json({ error: 'You must collect all 7 daily mystery symbols first.' });
      }
      const addCoins = 500;
      dash.choyWalletBalance = Math.round((dash.choyWalletBalance + addCoins) * 100) / 100;
      dash.mysteryBonusClaimed = true;
      dash.transactions = prependTx(dash.transactions, {
        id: makeTxId(),
        walletType: 'choy_wallet',
        kind: 'reward',
        amount: addCoins,
        note: '7-Day Mystery Code Puzzle Bonus (+500 Choy Coins)',
        createdAt: now,
      });
      const saved = await store.saveUserDashboard(dash);
      await store.recordChoyBankFlow({
        asset: 'coins',
        direction: 'user_in',
        amount: addCoins,
        userId: user.id,
        userName: user.name,
        source: 'mystery_bonus',
        note: '7-Day Mystery Code Bonus (+500 Choy Coins)',
      });
      return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved) });
    }

    if (action === 'claim_profile_reward') {
      if (dash.profileRewardClaimed) {
        return res.status(400).json({ error: 'Profile reward already claimed.' });
      }
      const isFilled = Boolean(dash.kycCompleteName && dash.kycAddress && dash.kycValidIdType);
      if (!isFilled) {
        return res.status(400).json({ error: 'Please complete your profile info first.' });
      }
      const addCoins = 75;
      dash.choyWalletBalance = Math.round((dash.choyWalletBalance + addCoins) * 100) / 100;
      dash.profileRewardClaimed = true;
      dash.transactions = prependTx(dash.transactions, {
        id: makeTxId(),
        walletType: 'choy_wallet',
        kind: 'reward',
        amount: addCoins,
        note: 'Profile Information Completion Reward (+75 Choy Coins)',
        createdAt: now,
      });
      const saved = await store.saveUserDashboard(dash);
      await store.recordChoyBankFlow({
        asset: 'coins',
        direction: 'user_in',
        amount: addCoins,
        userId: user.id,
        userName: user.name,
        source: 'profile_reward',
        note: 'Profile Completion Reward (+75 Choy Coins)',
      });
      return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved) });
    }

    if (action === 'claim_level_pass') {
      const LEVEL_PASS_REWARDS_MAP: Record<number, number> = {
        1: 25,
        2: 50,
        3: 75,
        4: 100,
        5: 125,
        6: 150,
        7: 200,
        8: 250,
        9: 350,
        10: 450,
        11: 500,
        12: 750,
        13: 10000,
      };
      const levelNum = Math.round(Number(req.body?.level) || 1);
      const addCoins = LEVEL_PASS_REWARDS_MAP[levelNum];
      if (!addCoins) {
        return res.status(400).json({ error: 'Invalid level pass tier.' });
      }
      const claimedList = Array.isArray(dash.claimedLevelPasses) ? dash.claimedLevelPasses : [];
      if (claimedList.includes(levelNum)) {
        return res.status(400).json({ error: 'Level pass reward already claimed.' });
      }
      // Compute user level using exact 1:L (Cash) & 1:10L (Coins) progression starting from 0 each level
      const txs = Array.isArray(dash.transactions) ? dash.transactions : [];
      let cashReceivedFromTxs = 0;
      let coinsReceivedFromTxs = 0;
      for (const tx of txs) {
        const amt = Number(tx.amount || 0);
        if (amt <= 0) continue;
        if (tx.walletType === 'wallet' && ['topup', 'transfer_in', 'reward', 'convert'].includes(tx.kind)) {
          cashReceivedFromTxs += amt;
        } else if (tx.walletType === 'choy_wallet' && ['topup', 'transfer_in', 'reward', 'convert'].includes(tx.kind)) {
          coinsReceivedFromTxs += amt;
        }
      }
      const effectiveCashReceived = Math.max(cashReceivedFromTxs, Number(dash.walletBalance || 0));
      const effectiveCoinsReceived = Math.max(coinsReceivedFromTxs, Number(dash.choyWalletBalance || 0));
      let remainingCashEquiv = effectiveCashReceived + effectiveCoinsReceived / 10;
      let unlockedLevel = 1;
      while (unlockedLevel < 13) {
        const needed = unlockedLevel * 100;
        if (remainingCashEquiv >= needed) {
          remainingCashEquiv -= needed;
          unlockedLevel += 1;
        } else {
          break;
        }
      }
      if (unlockedLevel < levelNum) {
        return res.status(400).json({ error: `Reach Level ${levelNum} first before claiming this Level Pass.` });
      }
      dash.choyWalletBalance = Math.round((dash.choyWalletBalance + addCoins) * 100) / 100;
      dash.claimedLevelPasses = [...claimedList, levelNum];
      dash.transactions = prependTx(dash.transactions, {
        id: makeTxId(),
        walletType: 'choy_wallet',
        kind: 'reward',
        amount: addCoins,
        note: `Level ${levelNum} Pass Reward (+${addCoins} Choy Coins)`,
        createdAt: now,
      });
      const saved = await store.saveUserDashboard(dash);
      await store.recordChoyBankFlow({
        asset: 'coins',
        direction: 'user_in',
        amount: addCoins,
        userId: user.id,
        userName: user.name,
        source: 'level_pass',
        note: `Level ${levelNum} Pass Reward (+${addCoins} Choy Coins)`,
      });
      return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved) });
    }

    if (action === 'first_food_order') {
      if (dash.firstFoodOrderClaimed) {
        return res.status(400).json({ error: 'First food order bonus already claimed.' });
      }
      const orders = await store.listMarketplaceOrders();
      const hasOrder = orders.some((o) => o.userId === user.id && o.status !== 'cancelled');
      if (!hasOrder) {
        return res.status(400).json({ error: 'Place your first food order in Marketplace first to claim +250 Choy Coins.' });
      }
      const addCoins = 250;
      dash.choyWalletBalance = Math.round((dash.choyWalletBalance + addCoins) * 100) / 100;
      dash.firstFoodOrderClaimed = true;
      dash.transactions = prependTx(dash.transactions, {
        id: makeTxId(),
        walletType: 'choy_wallet',
        kind: 'reward',
        amount: addCoins,
        note: 'First Food Order Milestone Bonus (+250 Choy Coins)',
        createdAt: now,
      });
      const saved = await store.saveUserDashboard(dash);
      await store.recordChoyBankFlow({
        asset: 'coins',
        direction: 'user_in',
        amount: addCoins,
        userId: user.id,
        userName: user.name,
        source: 'first_food_order',
        note: 'First Food Order Bonus (+250 Choy Coins)',
      });
      return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved) });
    }

    if (action === 'first_invest') {
      if (dash.firstInvestClaimed) {
        return res.status(400).json({ error: 'First investment bonus already claimed.' });
      }
      const investments = await store.listUserInvestments();
      const hasInvest = investments.some((inv) => inv.userId === user.id);
      if (!hasInvest) {
        return res.status(400).json({ error: 'Make your first investment in Invest Hub first to claim +350 Choy Coins.' });
      }
      const addCoins = 350;
      dash.choyWalletBalance = Math.round((dash.choyWalletBalance + addCoins) * 100) / 100;
      dash.firstInvestClaimed = true;
      dash.transactions = prependTx(dash.transactions, {
        id: makeTxId(),
        walletType: 'choy_wallet',
        kind: 'reward',
        amount: addCoins,
        note: 'First Investment Milestone Bonus (+350 Choy Coins)',
        createdAt: now,
      });
      const saved = await store.saveUserDashboard(dash);
      await store.recordChoyBankFlow({
        asset: 'coins',
        direction: 'user_in',
        amount: addCoins,
        userId: user.id,
        userName: user.name,
        source: 'first_invest',
        note: 'First Investment Bonus (+350 Choy Coins)',
      });
      return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved) });
    }

    if (action === 'first_loan') {
      if (dash.firstLoanClaimed) {
        return res.status(400).json({ error: 'First loan bonus already claimed.' });
      }
      const loans = await store.listLoanApplications();
      const hasLoan = loans.some((l) => l.userId === user.id);
      if (!hasLoan) {
        return res.status(400).json({ error: 'Submit your first community loan application first to claim +200 Choy Coins.' });
      }
      const addCoins = 200;
      dash.choyWalletBalance = Math.round((dash.choyWalletBalance + addCoins) * 100) / 100;
      dash.firstLoanClaimed = true;
      dash.transactions = prependTx(dash.transactions, {
        id: makeTxId(),
        walletType: 'choy_wallet',
        kind: 'reward',
        amount: addCoins,
        note: 'First Community Loan Milestone Bonus (+200 Choy Coins)',
        createdAt: now,
      });
      const saved = await store.saveUserDashboard(dash);
      await store.recordChoyBankFlow({
        asset: 'coins',
        direction: 'user_in',
        amount: addCoins,
        userId: user.id,
        userName: user.name,
        source: 'first_loan',
        note: 'First Loan Bonus (+200 Choy Coins)',
      });
      return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved) });
    }

    if (action === 'first_add_music') {
      if (dash.firstAddMusicClaimed) {
        return res.status(400).json({ error: 'First add music reward already claimed.' });
      }
      const tracks = await store.listMusicTracks();
      const hasTrack = tracks.some((t) => t.uploadedById === user.id);
      if (!hasTrack) {
        return res.status(400).json({ error: 'Add or upload your first MP3 music track first to claim +20 Choy Coins.' });
      }
      const addCoins = 20;
      dash.choyWalletBalance = Math.round((dash.choyWalletBalance + addCoins) * 100) / 100;
      dash.firstAddMusicClaimed = true;
      dash.transactions = prependTx(dash.transactions, {
        id: makeTxId(),
        walletType: 'choy_wallet',
        kind: 'reward',
        amount: addCoins,
        note: 'First Add Music Milestone Bonus (+20 Choy Coins)',
        createdAt: now,
      });
      const saved = await store.saveUserDashboard(dash);
      await store.recordChoyBankFlow({
        asset: 'coins',
        direction: 'user_in',
        amount: addCoins,
        userId: user.id,
        userName: user.name,
        source: 'first_add_music',
        note: 'First Add Music Bonus (+20 Choy Coins)',
      });
      return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(saved) });
    }

    return res.status(400).json({ error: 'Unknown dashboard action.' });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update user dashboard' });
  }
});

// ---- 5-STAR APP RATING (30-MIN AUTO PROMPT & ADMIN ANALYTICS) ----
app.get('/api/choy/app-rating/my', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const allRatings = await store.listAppRatings();
    const myRating = allRatings.find((r) => r.userId === user.id) || null;
    return res.json({ ok: true, myRating });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to check rating status' });
  }
});

app.post('/api/choy/app-rating', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!isAdminMutationCsrfSafe(req)) {
      return res.status(403).json({ error: 'Cross-origin rating request blocked' });
    }
    const user = req.choyUser!;
    const rawRating = Math.round(Number(req.body?.rating));
    if (!Number.isInteger(rawRating) || rawRating < 1 || rawRating > 5) {
      return res.status(400).json({ error: 'Please select a star rating between 1 and 5.' });
    }
    const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim().slice(0, 400) : '';
    const sessionMinutes = Math.max(0, Math.min(1440, Math.round(Number(req.body?.sessionMinutes) || 0)));
    const allRatings = await store.listAppRatings();
    const prev = allRatings.find((r) => r.userId === user.id);
    const now = new Date().toISOString();
    const entry: StoredAppStarRating = {
      id: prev?.id || `rate_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      rating: rawRating as 1 | 2 | 3 | 4 | 5,
      comment,
      sessionMinutes,
      createdAt: prev?.createdAt || now,
      updatedAt: now,
    };
    await store.saveAppRating(entry);
    await store.appendActivityLog({
      category: 'system',
      actor: user.name,
      message: `Submitted ${rawRating}-star app rating${comment ? `: "${comment.slice(0, 80)}"` : ''}`,
    });
    return res.json({ ok: true, myRating: entry });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save app rating' });
  }
});

// ---- 24-HOUR EXPIRING PROFILE ICON NOTES (SAME AS MY DAY) ----
app.post('/api/choy/profile-note', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!isAdminMutationCsrfSafe(req)) {
      return res.status(403).json({ error: 'Cross-origin request blocked' });
    }
    const user = req.choyUser!;
    const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 100) : '';
    const emoji = typeof req.body?.emoji === 'string' ? req.body.emoji.trim().slice(0, 12) : '';
    if (!text) {
      return res.status(400).json({ error: 'Please write a short note for your profile icon.' });
    }
    const createdAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const note: StoredProfileNote = {
      userId: user.id,
      userName: user.name,
      text,
      emoji: emoji || '💬',
      createdAt,
      expiresAt,
    };
    const profileNotes = await store.setUserProfileNote(note);
    broadcastSync('users');
    return res.json({ ok: true, note, profileNotes });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save profile note' });
  }
});

app.delete('/api/choy/profile-note', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!isAdminMutationCsrfSafe(req)) {
      return res.status(403).json({ error: 'Cross-origin request blocked' });
    }
    const user = req.choyUser!;
    const profileNotes = await store.clearUserProfileNote(user.id);
    broadcastSync('users');
    return res.json({ ok: true, profileNotes });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to clear profile note' });
  }
});

// ---- USER DIARY & OFFICE SUITE (BACKEND + CLOUDFLARE R2 CLOUD SYNC) ----
const DIARY_LOCAL_DIR = path.resolve(LOCAL_MEDIA_ROOT, 'diary_files');
const DIARY_UNLOCK_SECRET = crypto.randomBytes(32);

function createDiaryUnlockToken(userId: string, pinHash: string): string {
  const exp = Date.now() + 2 * 60 * 60 * 1000;
  const ver = pinHash.slice(0, 12);
  const payload = `${userId}.${ver}.${exp}`;
  const sig = crypto.createHmac('sha256', DIARY_UNLOCK_SECRET).update(payload, 'utf8').digest('hex');
  return Buffer.from(`${payload}.${sig}`, 'utf8').toString('base64url');
}

function verifyDiaryUnlockToken(token: string | undefined, userId: string, pinHash?: string): boolean {
  if (!pinHash) return true;
  if (!token || typeof token !== 'string') return false;
  try {
    const decoded = Buffer.from(token.trim(), 'base64url').toString('utf8');
    const parts = decoded.split('.');
    if (parts.length !== 4) return false;
    const [tokUid, tokVer, tokExpStr, tokSig] = parts;
    if (tokUid !== userId || tokVer !== pinHash.slice(0, 12)) return false;
    const exp = Number(tokExpStr);
    if (!Number.isFinite(exp) || Date.now() > exp) return false;
    const payload = `${tokUid}.${tokVer}.${tokExpStr}`;
    const expectedSig = crypto.createHmac('sha256', DIARY_UNLOCK_SECRET).update(payload, 'utf8').digest('hex');
    return timingSafeStringEqual(tokSig, expectedSig);
  } catch {
    return false;
  }
}

function sanitizeDiaryForClient(diary: StoredUserDiary) {
  const { pinHash, ...rest } = diary;
  return {
    ...rest,
    hasPin: Boolean(pinHash),
    r2Configured: isR2DiaryConfigured(),
    bucketName: getR2DiaryBucket(),
  };
}

function resolveConfinedLocalDiaryFilePath(userId: string, fileName: string): string | null {
  const safeUserDir = userId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 140);
  if (!safeUserDir || !safeName || safeName.includes('..')) return null;
  const userBase = path.resolve(DIARY_LOCAL_DIR, safeUserDir);
  if (!userBase.startsWith(DIARY_LOCAL_DIR + path.sep)) return null;
  const resolved = path.resolve(userBase, safeName);
  if (!resolved.startsWith(userBase + path.sep)) return null;
  return resolved;
}

async function persistDiaryWithOptionalR2Sync(diary: StoredUserDiary): Promise<{
  diary: StoredUserDiary;
  r2Error?: string;
}> {
  let working = store.normalizeUserDiary(diary.userId, diary);
  let r2Error: string | undefined;
  if (isR2DiaryConfigured()) {
    try {
      const r2Res = await saveEncryptedDiaryToR2(working.userId, working);
      working = {
        ...working,
        lastR2SyncedAt: r2Res.savedAt,
        r2Bucket: r2Res.bucket,
      };
    } catch (err: unknown) {
      r2Error = err instanceof Error ? err.message : 'Cloudflare R2 sync failed';
    }
  }
  const saved = await store.saveUserDiary(working);
  return { diary: saved, r2Error };
}

async function hydrateDiaryFromR2IfNeeded(userId: string): Promise<StoredUserDiary> {
  let localDiary = await store.getUserDiary(userId);
  if (isR2DiaryConfigured()) {
    try {
      const r2Loaded = await loadEncryptedDiaryFromR2<StoredUserDiary>(userId);
      if (r2Loaded && r2Loaded.snapshot) {
        const remote = store.normalizeUserDiary(userId, r2Loaded.snapshot);
        const localTs = Date.parse(localDiary.updatedAt || '') || 0;
        const remoteTs = Date.parse(remote.updatedAt || '') || 0;
        const isLocalFreshEmpty =
          !localDiary.pinHash &&
          localDiary.files.length === 0 &&
          localDiary.keyValuePairs.length === 0 &&
          localDiary.notes.length <= 1;
        if (isLocalFreshEmpty || remoteTs > localTs) {
          localDiary = await store.saveUserDiary({
            ...remote,
            lastR2SyncedAt: r2Loaded.savedAt,
            r2Bucket: r2Loaded.bucket,
          });
        }
      }
    } catch {
      // Keep local/DB copy if R2 read temporarily fails
    }
  }
  return localDiary;
}

app.get('/api/choy/diary', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const diary = await hydrateDiaryFromR2IfNeeded(user.id);
    const diaryToken = String(req.headers['x-diary-token'] || '');
    const unlocked = verifyDiaryUnlockToken(diaryToken, user.id, diary.pinHash);
    if (!unlocked) {
      return res.json({
        ok: true,
        locked: true,
        hasPin: true,
        r2Configured: isR2DiaryConfigured(),
        bucketName: getR2DiaryBucket(),
        lastR2SyncedAt: diary.lastR2SyncedAt || null,
      });
    }
    return res.json({
      ok: true,
      locked: false,
      diary: sanitizeDiaryForClient(diary),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load diary' });
  }
});

app.post('/api/choy/diary/verify-pin', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const diary = await hydrateDiaryFromR2IfNeeded(user.id);
    if (!diary.pinHash) {
      return res.json({ ok: true, unlocked: true, diary: sanitizeDiaryForClient(diary) });
    }
    const rateKey = `diary_pin:${user.id}`;
    const lockCheck = checkWalletPinRateLimit(rateKey);
    if (!lockCheck.allowed) {
      return res.status(429).json({
        error: `Too many incorrect Diary PIN attempts. Try again in ${lockCheck.retryAfterSec}s.`,
      });
    }
    const candidate = String(req.body?.pin || '').trim();
    if (!candidate || !verifyPin(candidate, diary.pinHash)) {
      const failState = recordWalletPinFailure(rateKey);
      return res.status(403).json({
        error:
          failState.retryAfterSec > 0
            ? `Too many incorrect PIN attempts. Locked for ${failState.retryAfterSec}s.`
            : `Incorrect Diary PIN. ${failState.remainingAttempts} attempt${failState.remainingAttempts === 1 ? '' : 's'} remaining.`,
      });
    }
    clearWalletPinFailures(rateKey);
    const diaryToken = createDiaryUnlockToken(user.id, diary.pinHash);
    return res.json({
      ok: true,
      unlocked: true,
      diaryToken,
      diary: sanitizeDiaryForClient(diary),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'PIN verification failed' });
  }
});

app.post('/api/choy/diary/pin', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!isAdminMutationCsrfSafe(req)) {
      return res.status(403).json({ error: 'Cross-origin request blocked' });
    }
    const user = req.choyUser!;
    const diary = await store.getUserDiary(user.id);
    const newPin = String(req.body?.newPin || '').trim();
    const removePin = Boolean(req.body?.removePin);
    const diaryToken = String(req.headers['x-diary-token'] || '');
    const currentPin = String(req.body?.currentPin || '').trim();

    if (diary.pinHash) {
      const hasToken = verifyDiaryUnlockToken(diaryToken, user.id, diary.pinHash);
      const hasValidCurrentPin = Boolean(currentPin && verifyPin(currentPin, diary.pinHash));
      if (!hasToken && !hasValidCurrentPin) {
        return res.status(403).json({ error: 'Unlock your diary or provide your current PIN first.' });
      }
    }

    let nextPinHash: string | undefined;
    if (!removePin) {
      if (newPin.length < 4 || newPin.length > 12) {
        return res.status(400).json({ error: 'Diary PIN must be 4 to 12 characters.' });
      }
      nextPinHash = hashPin(newPin);
    }

    const updated = { ...diary, pinHash: nextPinHash };
    const { diary: saved, r2Error } = await persistDiaryWithOptionalR2Sync(updated);
    const nextToken = saved.pinHash ? createDiaryUnlockToken(user.id, saved.pinHash) : undefined;
    return res.json({
      ok: true,
      diaryToken: nextToken,
      diary: sanitizeDiaryForClient(saved),
      r2Warning: r2Error,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update Diary PIN' });
  }
});

app.post('/api/choy/diary/save', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!isAdminMutationCsrfSafe(req)) {
      return res.status(403).json({ error: 'Cross-origin request blocked' });
    }
    const user = req.choyUser!;
    const current = await store.getUserDiary(user.id);
    const diaryToken = String(req.headers['x-diary-token'] || '');
    if (!verifyDiaryUnlockToken(diaryToken, user.id, current.pinHash)) {
      return res.status(403).json({ error: 'Diary is locked. Unlock with your PIN first.' });
    }

    const nextDiary = store.normalizeUserDiary(user.id, {
      ...current,
      notes: req.body?.notes !== undefined ? req.body.notes : current.notes,
      keyValuePairs: req.body?.keyValuePairs !== undefined ? req.body.keyValuePairs : current.keyValuePairs,
      officeDocs: req.body?.officeDocs !== undefined ? req.body.officeDocs : current.officeDocs,
      pinHash: current.pinHash,
      files: current.files,
    });

    const { diary: saved, r2Error } = await persistDiaryWithOptionalR2Sync(nextDiary);
    return res.json({
      ok: true,
      diary: sanitizeDiaryForClient(saved),
      r2Synced: !r2Error && isR2DiaryConfigured(),
      r2Warning: r2Error,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save diary' });
  }
});

app.post('/api/choy/diary/sync-r2', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!isAdminMutationCsrfSafe(req)) {
      return res.status(403).json({ error: 'Cross-origin request blocked' });
    }
    const user = req.choyUser!;
    const current = await store.getUserDiary(user.id);
    const diaryToken = String(req.headers['x-diary-token'] || '');
    if (!verifyDiaryUnlockToken(diaryToken, user.id, current.pinHash)) {
      return res.status(403).json({ error: 'Diary is locked. Unlock with your PIN first.' });
    }
    if (!isR2DiaryConfigured()) {
      return res.status(400).json({ error: 'Cloudflare R2 credentials are not configured on the server yet.' });
    }
    const r2Res = await saveEncryptedDiaryToR2(user.id, current);
    const saved = await store.saveUserDiary({
      ...current,
      lastR2SyncedAt: r2Res.savedAt,
      r2Bucket: r2Res.bucket,
    });
    return res.json({
      ok: true,
      syncedAt: r2Res.savedAt,
      bucket: r2Res.bucket,
      sizeBytes: r2Res.sizeBytes,
      diary: sanitizeDiaryForClient(saved),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to sync diary to R2' });
  }
});

app.post(
  '/api/choy/diary/files',
  requireAuth,
  express.raw({ type: () => true, limit: '26mb' }),
  async (req: AuthedRequest, res: Response) => {
    try {
      if (!isAdminMutationCsrfSafe(req)) {
        return res.status(403).json({ error: 'Cross-origin upload blocked' });
      }
      const user = req.choyUser!;
      const current = await store.getUserDiary(user.id);
      const diaryToken = String(req.headers['x-diary-token'] || '');
      if (!verifyDiaryUnlockToken(diaryToken, user.id, current.pinHash)) {
        return res.status(403).json({ error: 'Diary is locked. Unlock with your PIN first.' });
      }

      const contentTypeHeader = String(req.headers['content-type'] || '');
      let fileBuffer: Buffer;
      let originalFileName: string;
      let fileMimeType: string;
      let category: StoredDiaryFileItem['category'] = 'upload';

      if (contentTypeHeader.includes('application/json') && Buffer.isBuffer(req.body)) {
        const parsed = JSON.parse(req.body.toString('utf8')) as {
          fileName?: string;
          content?: string;
          mimeType?: string;
          category?: StoredDiaryFileItem['category'];
        };
        const rawText = typeof parsed.content === 'string' ? parsed.content : '';
        if (!rawText) {
          return res.status(400).json({ error: 'Document content cannot be empty.' });
        }
        originalFileName = sanitizeDownloadFileName(parsed.fileName, 'diary-document.txt');
        fileMimeType = String(parsed.mimeType || 'text/plain; charset=utf-8');
        if (parsed.category && ['word', 'sheet', 'excel', 'ppt', 'note', 'upload'].includes(parsed.category)) {
          category = parsed.category;
        }
        fileBuffer = Buffer.from(rawText, 'utf8');
      } else {
        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
          return res.status(400).json({ error: 'No diary file data received.' });
        }
        fileBuffer = req.body;
        const rawHeaderName = req.headers['x-diary-filename']
          ? decodeURIComponent(String(req.headers['x-diary-filename']))
          : 'diary-file';
        originalFileName = sanitizeDownloadFileName(rawHeaderName, 'diary-file');
        fileMimeType = contentTypeHeader || 'application/octet-stream';
        const rawCat = String(req.headers['x-diary-category'] || 'upload');
        if (['word', 'sheet', 'excel', 'ppt', 'note', 'upload'].includes(rawCat)) {
          category = rawCat as StoredDiaryFileItem['category'];
        }
      }

      const spec = resolveDiaryFileSpec(fileMimeType, originalFileName);
      if (!spec) {
        return res.status(400).json({
          error:
            'Unsupported diary file format. Allowed: TXT, MD, CSV, JSON, HTML, PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX, RTF, ZIP, images, audio, and MP4/WebM.',
        });
      }
      if (!originalFileName.includes('.')) {
        originalFileName = `${originalFileName}${spec.ext}`;
      }

      let newFileEntry: StoredDiaryFileItem;
      if (isR2DiaryConfigured()) {
        const uploaded = await uploadDiaryFileToR2(user.id, fileBuffer, fileMimeType, originalFileName);
        newFileEntry = {
          id: uploaded.fileId,
          userId: user.id,
          fileName: originalFileName,
          category,
          mimeType: uploaded.mimeType,
          sizeBytes: uploaded.sizeBytes,
          storageProvider: 'r2',
          storageKey: uploaded.objectKey,
          r2Bucket: uploaded.bucket,
          createdAt: new Date().toISOString(),
        };
      } else {
        const fileId = `df_${Date.now().toString(36)}_${crypto.randomBytes(6).toString('hex')}`;
        const localName = `${fileId}${spec.ext}`;
        const localPath = resolveConfinedLocalDiaryFilePath(user.id, localName);
        if (!localPath) {
          return res.status(400).json({ error: 'Invalid diary storage path.' });
        }
        await fs.promises.mkdir(path.dirname(localPath), { recursive: true });
        await fs.promises.writeFile(localPath, fileBuffer);
        newFileEntry = {
          id: fileId,
          userId: user.id,
          fileName: originalFileName,
          category,
          mimeType: spec.mime,
          sizeBytes: fileBuffer.length,
          storageProvider: 'local',
          storageKey: localName,
          createdAt: new Date().toISOString(),
        };
      }

      const updated = {
        ...current,
        files: [newFileEntry, ...current.files].slice(0, 300),
      };
      const { diary: saved, r2Error } = await persistDiaryWithOptionalR2Sync(updated);
      return res.status(201).json({
        ok: true,
        file: newFileEntry,
        diary: sanitizeDiaryForClient(saved),
        r2Warning: r2Error,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save diary file';
      return res.status(500).json({ error: msg });
    }
  }
);

app.get('/api/choy/diary/files/:fileId', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const fileId = String(req.params.fileId || '').trim();
    const diary = await hydrateDiaryFromR2IfNeeded(user.id);
    const diaryToken = String(req.headers['x-diary-token'] || req.query.dt || '');
    if (!verifyDiaryUnlockToken(diaryToken, user.id, diary.pinHash)) {
      return res.status(403).json({ error: 'Diary is locked. Unlock with your PIN first.' });
    }

    const fileEntry = diary.files.find((f) => f.id === fileId && f.userId === user.id);
    if (!fileEntry) {
      return res.status(404).json({ error: 'Diary file not found.' });
    }

    const downloadName = sanitizeDownloadFileName(fileEntry.fileName, 'diary-file');
    res.setHeader('Content-Type', fileEntry.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
    res.setHeader('Cache-Control', 'private, no-store');

    if (fileEntry.storageProvider === 'r2') {
      const upstream = await fetchDiaryFileFromR2(fileEntry.storageKey);
      if (!upstream || !upstream.ok || !upstream.body) {
        return res.status(404).json({ error: 'Diary file could not be fetched from Cloudflare R2.' });
      }
      const nodeStream = Readable.fromWeb(upstream.body as unknown as Parameters<typeof Readable.fromWeb>[0]);
      nodeStream.pipe(res);
      return;
    }

    const localPath = resolveConfinedLocalDiaryFilePath(user.id, fileEntry.storageKey);
    if (!localPath || !fs.existsSync(localPath)) {
      return res.status(404).json({ error: 'Local diary file not found.' });
    }
    return res.sendFile(localPath);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to download diary file' });
  }
});

app.delete('/api/choy/diary/files/:fileId', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!isAdminMutationCsrfSafe(req)) {
      return res.status(403).json({ error: 'Cross-origin delete blocked' });
    }
    const user = req.choyUser!;
    const fileId = String(req.params.fileId || '').trim();
    const current = await store.getUserDiary(user.id);
    const diaryToken = String(req.headers['x-diary-token'] || '');
    if (!verifyDiaryUnlockToken(diaryToken, user.id, current.pinHash)) {
      return res.status(403).json({ error: 'Diary is locked. Unlock with your PIN first.' });
    }

    const target = current.files.find((f) => f.id === fileId && f.userId === user.id);
    if (!target) {
      return res.status(404).json({ error: 'Diary file not found.' });
    }

    if (target.storageProvider === 'r2') {
      await deleteDiaryFileFromR2(target.storageKey).catch(() => false);
    } else {
      const localPath = resolveConfinedLocalDiaryFilePath(user.id, target.storageKey);
      if (localPath && fs.existsSync(localPath)) {
        await fs.promises.unlink(localPath).catch(() => undefined);
      }
    }

    const updated = {
      ...current,
      files: current.files.filter((f) => f.id !== fileId),
    };
    const { diary: saved, r2Error } = await persistDiaryWithOptionalR2Sync(updated);
    return res.json({
      ok: true,
      diary: sanitizeDiaryForClient(saved),
      r2Warning: r2Error,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete diary file' });
  }
});

app.get('/api/choy/programs-config', requireAuth, async (_req: AuthedRequest, res: Response) => {
  try {
    const config = await store.getChoyProgramsConfig();
    return res.json({ ok: true, choyProgramsConfig: config });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load Choy Programs setup.' });
  }
});

app.put('/api/choy/programs-config', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const saved = await store.saveChoyProgramsConfig(req.body || {});
    if (saved.featureToggles && typeof saved.featureToggles.loan === 'boolean') {
      await store.saveLoanConfig({ enabled: saved.featureToggles.loan });
      broadcastSync('loan');
    }
    broadcastSync('settings');
    return res.json({ ok: true, choyProgramsConfig: saved });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save Choy Programs setup.' });
  }
});

app.post('/api/choy/admin/wallet-topup', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const adminUser = req.choyUser!;
    const targetUserId = typeof req.body?.targetUserId === 'string' ? req.body.targetUserId.trim() : '';
    const walletType: 'wallet' | 'choy_wallet' = req.body?.walletType === 'wallet' ? 'wallet' : 'choy_wallet';
    const mode: 'credit' | 'debit' = req.body?.mode === 'debit' ? 'debit' : 'credit';
    const amount = Math.round(Number(req.body?.amount) * 100) / 100;
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 140) : '';

    if (!targetUserId) {
      return res.status(400).json({ error: 'Please select a member.' });
    }
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000) {
      return res.status(400).json({ error: 'Enter a valid amount between 1 and 1,000,000.' });
    }

    const allUsers = await store.listUsers(true);
    const targetUser = allUsers.find((u) => u.id === targetUserId);
    if (!targetUser) {
      return res.status(404).json({ error: 'Member not found.' });
    }

    const targetDash = await store.getUserDashboard(targetUser.id);
    const delta = mode === 'debit' ? -amount : amount;
    if (walletType === 'wallet') {
      if (targetDash.walletBalance + delta < 0) {
        return res.status(400).json({ error: `Cannot debit ₱${amount.toFixed(2)} — member only has ₱${targetDash.walletBalance.toFixed(2)}.` });
      }
      targetDash.walletBalance = Math.round((targetDash.walletBalance + delta) * 100) / 100;
    } else {
      if (targetDash.choyWalletBalance + delta < 0) {
        return res.status(400).json({ error: `Cannot debit ${amount} CHOY — member only has ${targetDash.choyWalletBalance} CHOY.` });
      }
      targetDash.choyWalletBalance = Math.round((targetDash.choyWalletBalance + delta) * 100) / 100;
    }

    const now = new Date().toISOString();
    const tx: WalletTxItem = {
      id: `tx_adm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      walletType,
      kind: mode === 'debit' ? 'withdraw' : 'topup',
      amount: delta,
      note: note || (mode === 'debit' ? `Admin adjustment by ${adminUser.name}` : `Admin verified top-up by ${adminUser.name}`),
      counterparty: adminUser.name,
      createdAt: now,
    };
    targetDash.transactions = [tx, ...targetDash.transactions].slice(0, 60);
    const savedTarget = await store.saveUserDashboard(targetDash);
    await store.recordChoyBankFlow({
      asset: walletType === 'choy_wallet' ? 'coins' : 'wallet',
      direction: mode === 'debit' ? 'user_out' : 'user_in',
      amount,
      userId: targetUser.id,
      userName: targetUser.name,
      source: mode === 'debit' ? 'admin_member_debit' : 'admin_member_credit',
      note:
        note ||
        (mode === 'debit'
          ? `Admin ${adminUser.name} deducted ${amount} from ${targetUser.name}`
          : `Admin ${adminUser.name} issued ${amount} to ${targetUser.name}`),
    });
    broadcastSync('users');

    const safeTarget = sanitizeUserDashboardForClient(savedTarget);
    return res.json({
      ok: true,
      targetUserName: targetUser.name,
      targetDashboard: safeTarget,
      ...(targetUser.id === adminUser.id ? { userDashboard: safeTarget } : {}),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to adjust member wallet.' });
  }
});

app.get('/api/choy/admin/member-balances', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
  try {
    const [allUsers, allDashboards] = await Promise.all([
      store.listUsers(true),
      store.listAllUserDashboards(),
    ]);
    const dashByUserId = new Map(allDashboards.map((d) => [d.userId, d]));
    const members = allUsers.map((u) => {
      const dash = dashByUserId.get(u.id);
      return {
        id: u.id,
        name: u.name,
        phone: u.phone,
        role: u.role,
        status: u.status,
        walletBalance: Math.max(0, Number(dash?.walletBalance || 0)),
        choyWalletBalance: Math.max(0, Number(dash?.choyWalletBalance || 0)),
        updatedAt: dash?.updatedAt || new Date().toISOString(),
      };
    });
    const totalChoyCoins = Math.round(members.reduce((sum, m) => sum + m.choyWalletBalance, 0) * 100) / 100;
    const totalWalletPhp = Math.round(members.reduce((sum, m) => sum + m.walletBalance, 0) * 100) / 100;
    const nonZeroCoinUsers = members.filter((m) => m.choyWalletBalance > 0).length;
    const nonZeroWalletUsers = members.filter((m) => m.walletBalance > 0).length;

    return res.json({
      ok: true,
      members,
      summary: {
        totalUsers: members.length,
        totalChoyCoins,
        totalWalletPhp,
        nonZeroCoinUsers,
        nonZeroWalletUsers,
      },
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load member balances.' });
  }
});

app.post('/api/choy/admin/reset-all-coins', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const adminUser = req.choyUser!;
    const includeCashWallet = req.body?.includeCashWallet !== false;
    const result = await store.resetAllUserCoinsAndBalances({ includeCashWallet });
    await store.appendActivityLog({
      category: 'payment',
      actor: adminUser.name,
      message: includeCashWallet
        ? `Reset ALL users' CHOY Coins (${result.totalChoyCleared} CHOY) and Cash Wallet (₱${result.totalWalletCleared.toFixed(2)}) to 0 across ${result.affectedUsers} account(s).`
        : `Reset ALL users' CHOY Coins (${result.totalChoyCleared} CHOY) to 0 across ${result.affectedUsers} account(s).`,
    });
    const ownDashboard = await store.getUserDashboard(adminUser.id);
    broadcastSync('users');
    return res.json({
      ok: true,
      ...result,
      includeCashWallet,
      userDashboard: sanitizeUserDashboardForClient(ownDashboard),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to reset user coin balances.' });
  }
});

app.patch('/api/admin/users/:id/newsfeed', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const userId = req.params.id;
    const rawNf = typeof req.body?.newsfeed === 'string' ? req.body.newsfeed.trim().toLowerCase() : '';
    if (rawNf !== 'feed_a' && rawNf !== 'feed_b' && rawNf !== 'feed_c' && rawNf !== 'feed_bc') {
      return res.status(400).json({ error: 'Newsfeed must be feed_a, feed_b, feed_c, or feed_bc' });
    }
    const updated = await store.updateUserNewsfeed(userId, rawNf);
    if (!updated) {
      return res.status(404).json({ error: 'User not found' });
    }
    broadcastSync('users');
    broadcastSync('posts');
    return res.json({
      ok: true,
      user: {
        id: updated.id,
        name: updated.name,
        phone: updated.phone,
        role: updated.role,
        status: updated.status,
        blockedUsers: updated.blockedUsers,
        avatar: updated.avatar,
        newsfeed: updated.newsfeed,
        readReceiptsEnabled: updated.readReceiptsEnabled !== false,
      },
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update user newsfeed' });
  }
});

app.patch('/api/admin/users/:id/pin', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
    if (!hasBearer) {
      const origin = req.headers.origin;
      const expectedHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
      const hasRequestedWith = req.headers['x-requested-with'] === 'XMLHttpRequest';
      let originMatches = false;
      if (typeof origin === 'string' && expectedHost) {
        try {
          originMatches = new URL(origin).host === expectedHost;
        } catch {
          originMatches = false;
        }
      }
      if (!originMatches && !hasRequestedWith) {
        return res.status(403).json({ error: 'Cross-origin request blocked' });
      }
    }

    const userId = String(req.params.id || '').trim();
    const newPin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
    if (!userId) {
      return res.status(400).json({ error: 'User ID is required' });
    }
    if (!newPin || newPin.length < 4 || newPin.length > 64) {
      return res.status(400).json({ error: 'PIN must be between 4 and 64 characters' });
    }

    const updated = await store.updateUserPin(userId, newPin);
    if (!updated) {
      return res.status(404).json({ error: 'User not found' });
    }
    broadcastSync('users');
    return res.json({
      ok: true,
      user: {
        id: updated.id,
        name: updated.name,
        role: updated.role,
      },
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update user PIN' });
  }
});

app.put('/api/admin/newsfeed-config', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const feedATitle = typeof req.body?.feedATitle === 'string' ? req.body.feedATitle : '';
    const feedBTitle = typeof req.body?.feedBTitle === 'string' ? req.body.feedBTitle : '';
    const feedCTitle = typeof req.body?.feedCTitle === 'string' ? req.body.feedCTitle : '';
    const saved = await store.saveNewsfeedConfig({ feedATitle, feedBTitle, feedCTitle });
    broadcastSync('settings');
    return res.json({ ok: true, newsfeedConfig: saved });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save newsfeed titles' });
  }
});

app.post('/api/choy/ledger', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!name || name.length > 100) {
      return res.status(400).json({ error: 'Valid ledger row name is required' });
    }
    const row = await store.createLedgerRow(name, {
      fiveH: req.body?.fiveH !== undefined ? clampNum(req.body.fiveH, -1000000, 1000000) : undefined,
      fiveHType: req.body?.fiveHType === 'red' ? 'red' : 'blue',
      bulig: req.body?.bulig !== undefined ? clampNum(req.body.bulig, -1000000, 1000000) : undefined,
      point5: req.body?.point5 !== undefined ? clampNum(req.body.point5, -1000000, 1000000) : undefined,
      halfSack: req.body?.halfSack !== undefined ? clampNum(req.body.halfSack, -1000000, 1000000) : undefined,
      oneSack: req.body?.oneSack !== undefined ? clampNum(req.body.oneSack, -1000000, 1000000) : undefined,
      bal: req.body?.bal !== undefined ? clampNum(req.body.bal, -100000000, 100000000) : undefined,
    });
    broadcastSync('ledger');
    return res.status(201).json(row);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to add ledger row' });
  }
});

app.patch('/api/choy/ledger/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const updated = await store.updateLedgerRow(req.params.id, {
      fiveH: req.body?.fiveH !== undefined ? clampNum(req.body.fiveH, -1000000, 1000000) : undefined,
      fiveHType: req.body?.fiveHType === 'red' ? 'red' : req.body?.fiveHType === 'blue' ? 'blue' : undefined,
      bulig: req.body?.bulig !== undefined ? clampNum(req.body.bulig, -1000000, 1000000) : undefined,
      point5: req.body?.point5 !== undefined ? clampNum(req.body.point5, -1000000, 1000000) : undefined,
      halfSack: req.body?.halfSack !== undefined ? clampNum(req.body.halfSack, -1000000, 1000000) : undefined,
      oneSack: req.body?.oneSack !== undefined ? clampNum(req.body.oneSack, -1000000, 1000000) : undefined,
      bal: req.body?.bal !== undefined ? clampNum(req.body.bal, -100000000, 100000000) : undefined,
    });
    if (!updated) return res.status(404).json({ error: 'Ledger row not found' });
    broadcastSync('ledger');
    return res.json(updated);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update ledger row' });
  }
});

app.delete('/api/choy/ledger/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const ok = await store.deleteLedgerRow(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Ledger row not found' });
    broadcastSync('ledger');
    return res.json({ deleted: true });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete ledger row' });
  }
});

app.put('/api/choy/settings', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const current = await store.getSettings();
    const saved = await store.saveSettings({
      fiveH: req.body?.fiveH !== undefined ? clampNum(req.body.fiveH, 0, 1000000) : current.fiveH,
      bulig: req.body?.bulig !== undefined ? clampNum(req.body.bulig, 0, 1000000) : current.bulig,
      point5: req.body?.point5 !== undefined ? clampNum(req.body.point5, 0, 1000000) : current.point5,
      halfSack: req.body?.halfSack !== undefined ? clampNum(req.body.halfSack, 0, 1000000) : current.halfSack,
      oneSack: req.body?.oneSack !== undefined ? clampNum(req.body.oneSack, 0, 1000000) : current.oneSack,
      defFiveH: req.body?.defFiveH !== undefined ? clampNum(req.body.defFiveH, 0, 1000000) : current.defFiveH,
      defBulig: req.body?.defBulig !== undefined ? clampNum(req.body.defBulig, 0, 1000000) : current.defBulig,
      defPoint5: req.body?.defPoint5 !== undefined ? clampNum(req.body.defPoint5, 0, 1000000) : current.defPoint5,
      defHalfSack: req.body?.defHalfSack !== undefined ? clampNum(req.body.defHalfSack, 0, 1000000) : current.defHalfSack,
      defOneSack: req.body?.defOneSack !== undefined ? clampNum(req.body.defOneSack, 0, 1000000) : current.defOneSack,
    });
    if (req.body?.applyQuantitiesToAll === true) {
      await store.applyDefaultQuantitiesToAll({
        defFiveH: saved.defFiveH,
        defBulig: saved.defBulig,
        defPoint5: saved.defPoint5,
        defHalfSack: saved.defHalfSack,
        defOneSack: saved.defOneSack,
      });
    }
    broadcastSync('settings');
    return res.json(saved);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save settings' });
  }
});

app.post('/api/choy/knowledge', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    const answer = typeof req.body?.answer === 'string' ? req.body.answer.trim() : '';
    if (!question || !answer) {
      return res.status(400).json({ error: 'Question and answer are required' });
    }
    const item = await store.createKnowledge(question, answer);
    broadcastSync('knowledge');
    return res.status(201).json(item);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to add knowledge' });
  }
});

app.delete('/api/choy/knowledge/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const ok = await store.deleteKnowledge(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Knowledge entry not found' });
    broadcastSync('knowledge');
    return res.json({ deleted: true });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete knowledge' });
  }
});

app.post('/api/choy/users', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const pin =
      typeof req.body?.pin === 'string' && req.body.pin.trim().length >= 4
        ? req.body.pin.trim()
        : crypto.randomBytes(12).toString('hex');
    if (!name || !phone) {
      return res.status(400).json({ error: 'Name and phone are required' });
    }
    const existing = await store.getUserByPhone(phone);
    if (existing) {
      return res.status(409).json({ error: 'Phone number already exists' });
    }
    const user = await store.createUser({
      name,
      phone,
      pin,
      role: 'member',
      status: 'approved',
    });
    broadcastSync('users');
    return res.status(201).json({
      id: user.id,
      name: user.name,
      phone: user.phone,
      role: user.role,
      status: user.status,
      loginDate: user.updatedAt.slice(0, 16).replace('T', ' '),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to add user' });
  }
});

const handleUpdateUserStatusRoute = async (req: AuthedRequest, res: Response) => {
  try {
    const rawStatus = typeof req.body?.status === 'string' ? req.body.status.trim().toLowerCase() : '';
    if (rawStatus !== 'approved' && rawStatus !== 'pending') {
      return res.status(400).json({ error: 'Status must be either "approved" or "pending"' });
    }
    const status: 'approved' | 'pending' = rawStatus;
    const ok = await store.updateUserStatus(req.params.id, status);
    if (!ok) {
      return res.status(404).json({ error: 'User not found or admin status cannot be set to pending' });
    }
    broadcastSync('users');
    return res.json({ id: req.params.id, status });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update status' });
  }
};

app.patch('/api/choy/users/:id/status', requireAuth, requireAdmin, handleUpdateUserStatusRoute);
app.post('/api/choy/users/:id/status', requireAuth, requireAdmin, handleUpdateUserStatusRoute);

app.post('/api/choy/users/approve-all', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
  try {
    const approvedCount = await store.approveAllPendingUsers();
    broadcastSync('users');
    return res.json({ approvedCount });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to approve pending users' });
  }
});

app.delete('/api/choy/users/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const ok = await store.deleteUser(req.params.id);
    if (!ok) return res.status(404).json({ error: 'User not found or cannot delete admin' });
    broadcastSync('users');
    return res.json({ deleted: true });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete user' });
  }
});

app.get('/api/admin/cloud-backup', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
  try {
    const snapshot = await store.exportCloudBackup();
    return res.json(snapshot);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to export backup' });
  }
});

app.post('/api/admin/cloud-restore', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const payload = req.body && typeof req.body === 'object' ? req.body : {};
    const result = await store.restoreCloudBackup({
      users: Array.isArray(payload.users) ? payload.users : undefined,
      settings: payload.settings && typeof payload.settings === 'object' ? payload.settings : undefined,
      newsfeedConfig:
        payload.newsfeedConfig && typeof payload.newsfeedConfig === 'object' ? payload.newsfeedConfig : undefined,
      ledger: Array.isArray(payload.ledger) ? payload.ledger : undefined,
      knowledge: Array.isArray(payload.knowledge) ? payload.knowledge : undefined,
      announcements: Array.isArray(payload.announcements) ? payload.announcements : undefined,
    });
    if (
      result.restoredUsersCount > 0 ||
      result.restoredLedgerCount > 0 ||
      result.restoredKnowledgeCount > 0 ||
      result.restoredAnnouncementsCount > 0
    ) {
      broadcastSync('all');
    }
    return res.json(result);
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to restore backup' });
  }
});

// ---- ENCRYPTED CLOUDFLARE R2 ACCOUNT VAULT (NO GOOGLE / NO 2FA NEEDED) ----
function isAdminMutationCsrfSafe(req: Request): boolean {
  const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
  if (hasBearer) return true;
  const origin = req.headers.origin;
  const expectedHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
  const hasRequestedWith = req.headers['x-requested-with'] === 'XMLHttpRequest';
  if (hasRequestedWith) return true;
  if (typeof origin === 'string' && expectedHost) {
    try {
      return new URL(origin).host === expectedHost;
    } catch {
      return false;
    }
  }
  return false;
}

app.get('/api/admin/r2-vault/status', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
  try {
    const status = await getR2VaultBackupStatus();
    return res.json({
      ...status,
      lastAutoSavedAt: r2VaultLastAutoSavedAt,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to check R2 Vault status' });
  }
});

app.post('/api/admin/r2-vault/backup', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    if (!isAdminMutationCsrfSafe(req)) {
      return res.status(403).json({ error: 'Cross-origin vault backup blocked' });
    }
    if (!isR2VaultConfigured()) {
      return res.status(400).json({ error: 'Cloudflare R2 is not configured on this server.' });
    }
    const snapshot = await store.exportCloudBackup();
    const saved = await saveEncryptedVaultToR2(snapshot);
    r2VaultLastAutoSavedAt = saved.savedAt;
    return res.json({
      ok: true,
      ...saved,
      accountsSynced: snapshot.users.length,
      announcementsSynced: snapshot.announcements.length,
      ledgerSynced: snapshot.ledger.length,
      knowledgeSynced: snapshot.knowledge.length,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save encrypted R2 Vault backup' });
  }
});

app.post('/api/admin/r2-vault/restore', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    if (!isAdminMutationCsrfSafe(req)) {
      return res.status(403).json({ error: 'Cross-origin vault restore blocked' });
    }
    if (!isR2VaultConfigured()) {
      return res.status(400).json({ error: 'Cloudflare R2 is not configured on this server.' });
    }
    const loaded = await loadEncryptedVaultFromR2<Awaited<ReturnType<typeof store.exportCloudBackup>>>();
    if (!loaded || !loaded.snapshot) {
      return res.status(404).json({ error: 'No encrypted account backup found in Cloudflare R2 yet.' });
    }
    const s = loaded.snapshot;
    const result = await store.restoreCloudBackup({
      users: Array.isArray(s.users) ? s.users : undefined,
      settings: s.settings && typeof s.settings === 'object' ? s.settings : undefined,
      newsfeedConfig: s.newsfeedConfig && typeof s.newsfeedConfig === 'object' ? s.newsfeedConfig : undefined,
      ledger: Array.isArray(s.ledger) ? s.ledger : undefined,
      knowledge: Array.isArray(s.knowledge) ? s.knowledge : undefined,
      announcements: Array.isArray(s.announcements) ? s.announcements : undefined,
      chatGroups: Array.isArray(s.chatGroups) ? s.chatGroups : undefined,
      userDashboards: Array.isArray(s.userDashboards) ? s.userDashboards : undefined,
      marketplaceItems: Array.isArray(s.marketplaceItems) ? s.marketplaceItems : undefined,
      marketplaceOrders: Array.isArray(s.marketplaceOrders) ? s.marketplaceOrders : undefined,
      chatAngpaos: Array.isArray(s.chatAngpaos) ? s.chatAngpaos : undefined,
      chatSplitBills: Array.isArray(s.chatSplitBills) ? s.chatSplitBills : undefined,
      pinnedMessages: s.pinnedMessages && typeof s.pinnedMessages === 'object' ? s.pinnedMessages : undefined,
    });
    if (
      result.restoredUsersCount > 0 ||
      result.restoredLedgerCount > 0 ||
      result.restoredKnowledgeCount > 0 ||
      result.restoredAnnouncementsCount > 0 ||
      result.restoredDashboardsCount > 0 ||
      result.restoredOrdersCount > 0
    ) {
      broadcastSync('all');
    }
    return res.json({
      ok: true,
      savedAt: loaded.savedAt,
      sizeBytes: loaded.sizeBytes,
      ...result,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to restore from encrypted R2 Vault' });
  }
});

app.get('/api/admin/full-backup/export', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
  try {
    const snapshot = await store.exportCloudBackup();
    return res.json({
      ok: true,
      app: 'ChoyChat',
      storageMode: store.storageMode,
      r2Configured: isR2VaultConfigured(),
      snapshot,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to export backup' });
  }
});

app.post('/api/admin/full-backup/import', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    if (!isAdminMutationCsrfSafe(req)) {
      return res.status(403).json({ error: 'Cross-origin backup import blocked' });
    }
    const raw = (req.body?.snapshot && typeof req.body.snapshot === 'object' ? req.body.snapshot : req.body) as Partial<
      Awaited<ReturnType<typeof store.exportCloudBackup>>
    >;
    if (!raw || typeof raw !== 'object' || (!Array.isArray(raw.users) && !Array.isArray(raw.userDashboards))) {
      return res.status(400).json({ error: 'Invalid ChoyChat backup JSON payload.' });
    }
    const result = await store.restoreCloudBackup({
      users: Array.isArray(raw.users) ? raw.users : undefined,
      settings: raw.settings && typeof raw.settings === 'object' ? raw.settings : undefined,
      newsfeedConfig: raw.newsfeedConfig && typeof raw.newsfeedConfig === 'object' ? raw.newsfeedConfig : undefined,
      ledger: Array.isArray(raw.ledger) ? raw.ledger : undefined,
      knowledge: Array.isArray(raw.knowledge) ? raw.knowledge : undefined,
      announcements: Array.isArray(raw.announcements) ? raw.announcements : undefined,
      chatGroups: Array.isArray(raw.chatGroups) ? raw.chatGroups : undefined,
      userDashboards: Array.isArray(raw.userDashboards) ? raw.userDashboards : undefined,
      marketplaceItems: Array.isArray(raw.marketplaceItems) ? raw.marketplaceItems : undefined,
      marketplaceOrders: Array.isArray(raw.marketplaceOrders) ? raw.marketplaceOrders : undefined,
      chatAngpaos: Array.isArray(raw.chatAngpaos) ? raw.chatAngpaos : undefined,
      chatSplitBills: Array.isArray(raw.chatSplitBills) ? raw.chatSplitBills : undefined,
      pinnedMessages: raw.pinnedMessages && typeof raw.pinnedMessages === 'object' ? raw.pinnedMessages : undefined,
    });
    broadcastSync('all');
    return res.json({ ok: true, ...result });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to import backup JSON' });
  }
});

// Initialize GoogleGenAI client server-side with live env lookup helper
function getGeminiApiKey(): string {
  return (process.env.GEMINI_API_KEY || process.env.API_KEY || '').trim();
}

function createGeminiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

let cachedGeminiClient: GoogleGenAI | null = null;
let cachedGeminiClientKey = '';

function getGeminiClient(): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  if (!cachedGeminiClient || cachedGeminiClientKey !== apiKey) {
    cachedGeminiClient = createGeminiClient(apiKey);
    cachedGeminiClientKey = apiKey;
  }
  return cachedGeminiClient;
}

const CHOY_APP_USAGE_GUIDE = `
CHOY CHAT APP FEATURES & HOW TO USE GUIDE:
1. Messages & Chats (Messages tab):
   - Send text messages, photos (tap the Camera/Photo button or attach image), videos, and voice messages in VIP Group or 1-on-1 direct chats with any user.
   - Read Receipts & Privacy: Messages show a "Seen" / "Sent" indicator when opened; users can toggle Read Receipts on or off in the Messages toolbar or inside Settings for extra privacy.
   - Voice-to-Text Transcription: Record a voice message using the Mic button; spoken words are transcribed automatically below the audio player.
   - Reactions & Forward: Tap emoji reactions (❤️ 👍 🔥 😄) or tap the "Forward" button under any message to open the Forward dialog, search a user or room, and re-send the message content.
   - Photo Editor & Zoom: Tap any sent photo to zoom in/out; draw or crop attached images before sending.
   - Message Notifications & Tune: Incoming messages trigger a popup notification with sender avatar and a notification sound tune.
2. Live Video Calls (Messages tab):
   - Open a chat with a user (or VIP Group) and tap the Video Call button to start a real live WebRTC video call.
   - Controls during a call: Mute/unmute mic, turn camera on/off, flip front/back camera, and Hang Up.
   - Incoming calls ring continuously with an audible ringtone, vibration, and caller profile picture banner until accepted or declined.
3. Choy Loan & Loan Payment History (Loan tab):
   - Apply for flexible community loans (30–60 days) and open "Loan Payment History" to inspect interactive Recharts visualizations of Loan Balance Paydown and Principal vs. Interest Breakdown Over Time (Stacked Area, Stacked Bar, Grouped Bar, Line, Composition Donut, Daily/Weekly/Monthly grouping, and PDF receipts).
4. Payment Terminal & Wallet (Wallet / Payments):
   - Supports Biometric Wallet Unlock (Fingerprint / Face ID) and Camera QR Scanner with high-contrast frame markers, flashlight toggle, 3-second auto-focus, haptic vibration, and audio chime feedback.
5. Philippines Live PCSO Lotto Results (Games & Newsfeed):
   - Displays live PCSO 3D Swertres, 2D EZ2, Major Lotto (6/58, 6/55, 6/49, 6/45, 6/42, 6D, 4D), and the last 5 days of dated results.
6. GitHub Intelligence (GitHub tab):
   - Inspect repositories, run Gemini AI security/performance reviews, sync organization repos, and use the Clone button for HTTPS/SSH/GitHub CLI commands, ZIP downloads, or cloning into your GitHub account.
7. Home-Screen Push Notifications & PWA:
   - Tap "Enable Alerts" in Messages or inside the 3-dots (⋮) Menu Drawer for background push notifications and install as a PWA via "Add to Home Screen".
8. Profile Picture, Change Name & Settings:
   - Open Account (My Account) to update your profile photo or display name, or tap the 3-dots (⋮) menu for Theme (Light / Dark / System), Font Size, Reduce Motion, Read Receipts privacy, and Logout.
`.trim();

app.post('/api/choy/ai/chat', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    if (!question || question.length > 1500) {
      return res.status(400).json({ error: 'Please enter a question (max 1500 characters).' });
    }

    const apiKey = getGeminiApiKey();
    if (!apiKey) {
      return res.status(503).json({
        error: 'Choy AI is missing GEMINI_API_KEY on the server. Please add your Gemini API key in Settings > Secrets and restart.',
      });
    }

    const isAdminUser = user.role === 'admin';
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];
    const safeHistoryText = rawHistory
      .map((item: unknown) => {
        if (!item || typeof item !== 'object') return '';
        const rec = item as { sender?: unknown; text?: unknown; isError?: unknown };
        if (rec.isError) return '';
        const role = rec.sender === 'user' ? 'User' : 'Choy AI';
        const txt = typeof rec.text === 'string' ? rec.text.trim().slice(0, 400) : '';
        return txt ? `${role}: ${txt}` : '';
      })
      .filter(Boolean)
      .join('\n');

    const knowledge = await store.listKnowledge();
    const knowledgeBlock =
      knowledge.length > 0
        ? knowledge
            .slice(0, 40)
            .map((k, idx) => `${idx + 1}. Q: ${k.question}\n   A: ${k.answer}`)
            .join('\n')
        : 'No custom Q&A entries yet.';

    let systemInstruction = '';

    if (isAdminUser) {
      // ADMIN-ONLY SYNCED CONTEXT: Milestone Ledger + All Users' Messages (for moderation/safety checks) + Users + Prices
      const [ledger, settings, allMessages, allUsers] = await Promise.all([
        store.listLedger(),
        store.getSettings(),
        store.listMessages(),
        store.listUsers(false),
      ]);

      const ledgerSummary =
        ledger.length > 0
          ? ledger
              .map((row) => {
                const total =
                  row.fiveH * settings.fiveH +
                  row.bulig * settings.bulig +
                  row.point5 * settings.point5 +
                  row.halfSack * settings.halfSack +
                  row.oneSack * settings.oneSack +
                  row.bal;
                return `- ${row.name}: 5H=${row.fiveH} (${row.fiveHType}), Bulig=${row.bulig}, .5=${row.point5}, 1/2Sack=${row.halfSack}, 1Sack=${row.oneSack}, Bal=₱${row.bal} | Computed Total=₱${total.toLocaleString()} (Updated: ${row.updatedAt.slice(0, 16).replace('T', ' ')})`;
              })
              .join('\n')
          : 'No milestone ledger rows yet.';

      const recentMessages = allMessages
        .slice(-80)
        .map((m) => {
          const ts = m.createdAt.slice(0, 16).replace('T', ' ');
          const mediaTag = m.mediaType !== 'text' ? ` [${m.mediaType.toUpperCase()}]` : '';
          const transcriptTag = m.transcript ? ` (Transcript: "${m.transcript.slice(0, 140)}")` : '';
          const body = m.text ? m.text.slice(0, 220) : '(media only)';
          return `[${ts}] Room="${m.roomId}" | From="${m.senderName}"${mediaTag}: ${body}${transcriptTag}`;
        })
        .join('\n');

      const usersSummary =
        allUsers.length > 0
          ? allUsers
              .map((u) => `- ${u.name} (${u.role}, status: ${u.status}, lastActive: ${u.loginDate})`)
              .join('\n')
          : 'No registered users.';

      systemInstruction = `You are Choy AI (ADMIN MODE) inside the Choy Chat app, speaking to the verified Admin (${user.name}).

LANGUAGE RULE (CRITICAL):
- Detect the user's language (Bisaya/Cebuano, Tagalog/Filipino, English, Hiligaynon, Ilocano, or ANY other language) and ALWAYS reply naturally in that exact same language!

ADMIN CAPABILITIES & LIVE SYNCED DATA:
- You have full Admin-only access to:
  1. App Usage Instructions & Synced AI Brain Q&A.
  2. Live Synced Milestone Ledger & Unit Prices (to calculate totals, balances, Blue/Red 5H, top entries, and answer any Milestone question accurately).
  3. All Users' Messages across VIP Group and Direct Messages ONLY for Admin moderation, safety checks, spotting conflicts/issues ("not going good"), or reviewing specific user messages when Admin asks.
  4. Registered user list (names, roles, last active status).
- Keep answers clear, well-structured, concise, and factual based ONLY on the synced data below (never invent fake messages or ledger numbers).
- When checking messages for things "not going good" (conflicts, rude/harmful language, suspicious behavior, complaints, or urgent issues), clearly list any concerning messages with sender, room, and timestamp, or clearly confirm if everything looks peaceful/normal.

--- UNIT PRICES ---
5H: ₱${settings.fiveH}, Bulig: ₱${settings.bulig}, .5: ₱${settings.point5}, 1/2 Sack: ₱${settings.halfSack}, 1 Sack: ₱${settings.oneSack}

--- SYNCED MILESTONE LEDGER (${ledger.length} rows) ---
${ledgerSummary}

--- REGISTERED USERS (${allUsers.length}) ---
${usersSummary}

--- ALL USERS' RECENT MESSAGES (ADMIN-ONLY MODERATION SYNC, ${Math.min(allMessages.length, 80)} of ${allMessages.length}) ---
${recentMessages || 'No messages yet.'}

--- SYNCED AI BRAIN Q&A ---
${knowledgeBlock}

--- APP USAGE GUIDE ---
${CHOY_APP_USAGE_GUIDE}`;
    } else {
      // REGULAR MEMBER MODE: STRICT PRIVACY — APP INSTRUCTIONS ONLY (ZERO ACCESS TO MESSAGES, USER PROFILES, OR MILESTONE)
      systemInstruction = `You are Choy AI, the friendly App Guide Assistant inside Choy Chat, helping a regular member.

LANGUAGE RULE (CRITICAL):
- Detect the user's language (Bisaya/Cebuano, Tagalog/Filipino, English, Hiligaynon, Ilocano, or ANY other language) and ALWAYS reply naturally in that exact same language!

STRICT ACCESS & PRIVACY RULES (NON-NEGOTIABLE):
1. ALLOWED ONLY:
   - Explaining HOW TO USE the Choy Chat app and what buttons/features to use (messaging, read receipts, forwarding, voice transcription, video calls, notifications/ringtones, profile picture upload, changing display name, Loan Payment History charts, Payment Terminal QR scanner, PCSO Lotto results, GitHub Intelligence, Newsfeed posts, People/blocking, theme/menu settings, PWA install).
   - Answering general public questions from the Synced AI Brain Q&A below.
2. STRICTLY NOT ALLOWED (MUST POLITELY REFUSE IN THE USER'S LANGUAGE):
   - Private Messages / Chats: You do NOT have access to any user's messages or chat history. If asked to read, check, summarize, or search anyone's messages, politely explain that messages are private and only accessible to the Admin.
   - User Profile Information: You do NOT have access to any user's profile information, phone numbers, account list, personal details, or online activity. If asked about any user's profile/info, politely explain that user profile information is restricted and you can only help with how to use the app.
   - Milestone Ledger / Admin Records: You do NOT have access to Milestone ledger records, balances, or Admin-only data. If asked, politely explain that Milestone records are Admin-only.
   - Never guess, fabricate, or pretend to look up private messages, user profiles, or Milestone records.
3. Keep instructions short, clear, friendly, and easy to follow step-by-step.

--- SYNCED AI BRAIN Q&A ---
${knowledgeBlock}

--- APP USAGE GUIDE ---
${CHOY_APP_USAGE_GUIDE}`;
    }

    const promptContents = safeHistoryText
      ? `Recent conversation:\n${safeHistoryText}\n\nLatest question from ${isAdminUser ? 'Admin' : 'Member'}:\n${question}`
      : question;

    const gemini = createGeminiClient(apiKey);
    let responseText = '';
    let lastErr: unknown = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await gemini.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: promptContents,
          config: {
            systemInstruction,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.LOW,
            },
          },
        });
        responseText = (response.text || '').trim();
        if (responseText) break;
      } catch (err) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : String(err);
        if (
          msg.includes('API_KEY_INVALID') ||
          msg.includes('PERMISSION_DENIED') ||
          msg.includes('RESOURCE_EXHAUSTED') ||
          msg.includes('400') ||
          msg.includes('403') ||
          msg.includes('404') ||
          msg.includes('429')
        ) {
          break;
        }
        await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
      }
    }

    if (!responseText) {
      const rawMsg = lastErr instanceof Error ? lastErr.message : '';
      if (rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('403')) {
        return res.status(403).json({
          error: 'Gemini API authentication failed. Please check your GEMINI_API_KEY in Settings > Secrets.',
        });
      }
      if (rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')) {
        return res.status(429).json({
          error: 'Gemini API quota limit reached. Please wait a moment and try again, or select a billing-enabled API key in Settings > Secrets.',
        });
      }
      return res.status(502).json({
        error: rawMsg || 'Choy AI could not generate a response right now. Please try again.',
      });
    }

    return res.json({
      answer: responseText,
      scope: isAdminUser ? 'admin_full_sync' : 'member_app_guide',
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Choy AI request failed' });
  }
});

// Helper: Organize & summarise Studio Feature Notes into a clean AI Studio prompt
function buildStructuredFallbackPrompt(
  title: string,
  category: string,
  entries: Array<{ id: string; rawText: string; createdAt: string }>
): string {
  if (entries.length === 0) {
    return `Feature File: ${title} [${category}]\n\n(No notes added yet. Type a feature update below and save to auto-organize.)`;
  }
  const cleanLines = entries
    .map((entry, idx) => {
      const cleaned = entry.rawText
        .replace(/\s+/g, ' ')
        .trim();
      return `${idx + 1}. ${cleaned}`;
    })
    .filter(Boolean);

  return [
    `Feature Update Request: ${title}`,
    `Category: ${category}`,
    ``,
    `Summary:`,
    `Implement and connect the ${entries.length} feature update${entries.length > 1 ? 's' : ''} below cleanly in Choy Chat while maintaining existing design, dark/light mode contrast, and real-time cloud sync.`,
    ``,
    `Organized Requirements:`,
    ...cleanLines,
    ``,
    `Technical & UX Checklist:`,
    `- Integrate smoothly with existing components and database/SSE sync.`,
    `- Ensure responsive layout on both mobile and desktop.`,
    `- Verify TypeScript build and lint checks pass cleanly.`,
  ].join('\n');
}

async function summarizeAndOrganizeStudioNote(
  title: string,
  category: string,
  entries: Array<{ id: string; rawText: string; createdAt: string }>
): Promise<{ organizedPrompt: string; usedAi: boolean }> {
  const fallback = buildStructuredFallbackPrompt(title, category, entries);
  if (!entries.length) {
    return { organizedPrompt: fallback, usedAi: false };
  }
  if (!(process.env.GEMINI_API_KEY || '').trim()) {
    return { organizedPrompt: fallback, usedAi: false };
  }
  try {
    const entriesText = entries
      .map((e, i) => `Note #${i + 1} (${e.createdAt.slice(0, 16).replace('T', ' ')}):\n${e.rawText}`)
      .join('\n\n---\n\n');

    const response = await getGeminiClient().models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Feature File Title: ${title}\nCategory: ${category}\n\nAll Connected Notes (chronological order):\n${entriesText}`,
      config: {
        systemInstruction:
          'You are an expert AI Studio prompt organizer. The app owner writes rough feature ideas in English, Bisaya (Cebuano), or Tagalog. Combine and connect ALL chronological notes into ONE clean, polished, ready-to-copy-and-paste specification prompt for Google AI Studio. Preserve every requirement from earlier and new notes, resolve duplicates, organize clearly with: Title, Short Summary, Numbered Feature Requirements, and UI/Sync Notes. Output ONLY the clean formatted prompt in clear English.',
      },
    });
    const text = (response.text || '').trim();
    if (text) {
      return { organizedPrompt: text, usedAi: true };
    }
  } catch (err) {
    console.warn('[Studio Notes Summarize fallback]:', err instanceof Error ? err.message : err);
  }
  return { organizedPrompt: fallback, usedAi: false };
}

// Studio Type Notes Routes (Admin Only, Auto-Synced)
app.get('/api/admin/studio-notes', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
  try {
    const notes = await store.listStudioNotes();
    return res.json({ notes });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load studio notes' });
  }
});

app.post('/api/admin/studio-notes', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 100) : '';
    const category = typeof req.body?.category === 'string' ? req.body.category.trim().slice(0, 50) : 'App Features';
    const initialText = typeof req.body?.initialText === 'string' ? req.body.initialText.trim().slice(0, 6000) : '';
    const autoSummarize = req.body?.autoSummarize !== false;

    if (!title) {
      return res.status(400).json({ error: 'Note file name/title is required' });
    }

    const entries = initialText
      ? [{ id: 'ne_' + crypto.randomUUID().slice(0, 10), rawText: initialText, createdAt: new Date().toISOString() }]
      : [];

    let organizedPrompt = '';
    let usedAi = false;
    if (entries.length > 0 && autoSummarize) {
      const resSum = await summarizeAndOrganizeStudioNote(title, category || 'App Features', entries);
      organizedPrompt = resSum.organizedPrompt;
      usedAi = resSum.usedAi;
    } else if (entries.length > 0) {
      organizedPrompt = buildStructuredFallbackPrompt(title, category || 'App Features', entries);
    }

    const created = await store.createStudioNoteFile({
      title,
      category: category || 'App Features',
      entries,
      organizedPrompt,
    });
    const notes = await store.listStudioNotes();
    broadcastSync('studio-notes');
    return res.status(201).json({ note: created, notes, usedAi });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create note file' });
  }
});

app.post('/api/admin/studio-notes/:id/append', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const existing = await store.getStudioNoteById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Note file not found' });
    }
    const rawText = typeof req.body?.rawText === 'string' ? req.body.rawText.trim().slice(0, 6000) : '';
    const autoSummarize = req.body?.autoSummarize !== false;

    const nextEntries = rawText
      ? [
          ...existing.entries,
          { id: 'ne_' + crypto.randomUUID().slice(0, 10), rawText, createdAt: new Date().toISOString() },
        ]
      : existing.entries;

    let organizedPrompt = existing.organizedPrompt;
    let usedAi = false;
    if (autoSummarize || !organizedPrompt.trim()) {
      const resSum = await summarizeAndOrganizeStudioNote(existing.title, existing.category, nextEntries);
      organizedPrompt = resSum.organizedPrompt;
      usedAi = resSum.usedAi;
    } else if (rawText) {
      organizedPrompt = `${organizedPrompt.trim()}\n\n${nextEntries.length}. ${rawText}`;
    }

    const updated = await store.updateStudioNoteFile(existing.id, {
      entries: nextEntries,
      organizedPrompt,
    });
    const notes = await store.listStudioNotes();
    broadcastSync('studio-notes');
    return res.json({ note: updated, notes, usedAi });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to connect note entry' });
  }
});

app.patch('/api/admin/studio-notes/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const existing = await store.getStudioNoteById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Note file not found' });
    }
    const title = typeof req.body?.title === 'string' && req.body.title.trim() ? req.body.title.trim().slice(0, 100) : existing.title;
    const category = typeof req.body?.category === 'string' && req.body.category.trim() ? req.body.category.trim().slice(0, 50) : existing.category;
    const entries = Array.isArray(req.body?.entries) ? req.body.entries : existing.entries;
    let organizedPrompt = typeof req.body?.organizedPrompt === 'string' ? req.body.organizedPrompt : existing.organizedPrompt;
    let usedAi = false;

    if (req.body?.reSummarize === true) {
      const resSum = await summarizeAndOrganizeStudioNote(title, category, entries);
      organizedPrompt = resSum.organizedPrompt;
      usedAi = resSum.usedAi;
    }

    const updated = await store.updateStudioNoteFile(existing.id, {
      title,
      category,
      entries,
      organizedPrompt,
    });
    const notes = await store.listStudioNotes();
    broadcastSync('studio-notes');
    return res.json({ note: updated, notes, usedAi });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save note file' });
  }
});

app.delete('/api/admin/studio-notes/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const ok = await store.deleteStudioNoteFile(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Note file not found' });
    const notes = await store.listStudioNotes();
    broadcastSync('studio-notes');
    return res.json({ deleted: true, notes });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete note file' });
  }
});

// Categorized .env & All Code Config Vault Routes (Admin Only, Auto-Synced)
app.get('/api/admin/env-vault', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
  try {
    const entries = await store.listEnvVault();
    return res.json({ entries });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load env vault' });
  }
});

app.post('/api/admin/env-vault', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const category = typeof req.body?.category === 'string' && req.body.category.trim() ? req.body.category.trim().slice(0, 60) : 'Code & Custom';
    const keyName = typeof req.body?.keyName === 'string' ? req.body.keyName.trim().slice(0, 100) : '';
    const value = typeof req.body?.value === 'string' ? req.body.value.slice(0, 12000) : '';
    const secret = Boolean(req.body?.secret);
    const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 500) : undefined;
    const id = typeof req.body?.id === 'string' ? req.body.id.trim() : undefined;

    if (!keyName) {
      return res.status(400).json({ error: 'Key / Config name is required' });
    }

    const saved = await store.upsertEnvVaultEntry({ id, category, keyName, value, secret, notes });
    const entries = await store.listEnvVault();
    broadcastSync('env-vault');
    return res.status(201).json({ entry: saved, entries });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save env entry' });
  }
});

app.post('/api/admin/env-vault/sync-all', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const rawItems = Array.isArray(req.body?.entries) ? req.body.entries : [];
    for (const item of rawItems.slice(0, 100)) {
      const keyName = typeof item?.keyName === 'string' ? item.keyName.trim().slice(0, 100) : '';
      if (!keyName) continue;
      await store.upsertEnvVaultEntry({
        id: typeof item?.id === 'string' ? item.id : undefined,
        category: typeof item?.category === 'string' && item.category.trim() ? item.category.trim().slice(0, 60) : 'Code & Custom',
        keyName,
        value: typeof item?.value === 'string' ? item.value.slice(0, 12000) : '',
        secret: Boolean(item?.secret),
        notes: typeof item?.notes === 'string' ? item.notes.trim().slice(0, 500) : undefined,
      });
    }
    const entries = await store.listEnvVault();
    broadcastSync('env-vault');
    return res.json({ entries, synced: true });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to sync env vault' });
  }
});

app.delete('/api/admin/env-vault/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const ok = await store.deleteEnvVaultEntry(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Env entry not found' });
    const entries = await store.listEnvVault();
    broadcastSync('env-vault');
    return res.json({ deleted: true, entries });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete env entry' });
  }
});

// Newsfeed Moving Slide Banner Announcements (Admin Setup Routes)
app.get('/api/admin/announcements', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
  try {
    const announcements = await store.listAnnouncements();
    return res.json({ announcements });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load announcements' });
  }
});

app.post('/api/admin/announcements', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyCookieCsrf(req)) {
      return res.status(403).json({ error: 'Cross-origin request blocked' });
    }
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 120) : '';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 500) : '';
    if (!title || !message) {
      return res.status(400).json({ error: 'Title and announcement message are required' });
    }
    const target = normalizeAnnouncementTarget(req.body?.target);
    const badge = normalizeAnnouncementBadge(req.body?.badge);
    const tone = normalizeAnnouncementTone(req.body?.tone);
    const active = req.body?.active !== false;

    const created = await store.createAnnouncement({
      title,
      message,
      badge,
      tone,
      target,
      active,
      createdBy: req.choyUser?.name || 'Admin',
    });
    const announcements = await store.listAnnouncements();
    broadcastSync('announcements');
    return res.status(201).json({ announcement: created, announcements });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create announcement slide' });
  }
});

app.patch('/api/admin/announcements/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyCookieCsrf(req)) {
      return res.status(403).json({ error: 'Cross-origin request blocked' });
    }
    const id = String(req.params.id || '').trim();
    if (!id) {
      return res.status(400).json({ error: 'Announcement ID is required' });
    }
    const patch: {
      title?: string;
      message?: string;
      badge?: 'announcement' | 'reminder' | 'urgent';
      tone?: 'emerald' | 'amber' | 'sky' | 'rose';
      target?: 'all' | 'feed_a' | 'feed_b' | 'feed_c' | 'feed_bc';
      active?: boolean;
    } = {};

    if (req.body?.title !== undefined) {
      const t = typeof req.body.title === 'string' ? req.body.title.trim().slice(0, 120) : '';
      if (!t) return res.status(400).json({ error: 'Title cannot be empty' });
      patch.title = t;
    }
    if (req.body?.message !== undefined) {
      const m = typeof req.body.message === 'string' ? req.body.message.trim().slice(0, 500) : '';
      if (!m) return res.status(400).json({ error: 'Message cannot be empty' });
      patch.message = m;
    }
    if (req.body?.badge !== undefined) {
      patch.badge = normalizeAnnouncementBadge(req.body.badge);
    }
    if (req.body?.tone !== undefined) {
      patch.tone = normalizeAnnouncementTone(req.body.tone);
    }
    if (req.body?.target !== undefined) {
      patch.target = normalizeAnnouncementTarget(req.body.target);
    }
    if (typeof req.body?.active === 'boolean') {
      patch.active = req.body.active;
    }

    const updated = await store.updateAnnouncement(id, patch);
    if (!updated) {
      return res.status(404).json({ error: 'Announcement slide not found' });
    }
    const announcements = await store.listAnnouncements();
    broadcastSync('announcements');
    return res.json({ announcement: updated, announcements });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update announcement slide' });
  }
});

app.delete('/api/admin/announcements/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyCookieCsrf(req)) {
      return res.status(403).json({ error: 'Cross-origin request blocked' });
    }
    const ok = await store.deleteAnnouncement(req.params.id);
    if (!ok) {
      return res.status(404).json({ error: 'Announcement slide not found' });
    }
    const announcements = await store.listAnnouncements();
    broadcastSync('announcements');
    return res.json({ deleted: true, announcements });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete announcement slide' });
  }
});

// Helper for GitHub headers
function getGitHubHeaders(token: string) {
  return {
    'Authorization': `Bearer ${token}`,
    'Accept': 'application/vnd.github.v3+json',
    'User-Agent': 'GitPulse-AI-App',
  };
}

// 1. Get GitHub OAuth Auth URL
app.get('/api/auth/github/url', (req, res) => {
  const clientId = process.env.GITHUB_CLIENT_ID || process.env.OAUTH_CLIENT_ID || '';
  const protocol = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers['x-forwarded-host'] || req.get('host');
  const redirectUri = `${protocol}://${host}/auth/callback`;

  if (!clientId) {
    return res.status(400).json({ 
      error: 'GitHub Client ID not configured. Please set GITHUB_CLIENT_ID in secrets or use a Personal Access Token.' 
    });
  }

  const scopes = 'repo user read:org';
  const authUrl = `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${encodeURIComponent(scopes)}`;
  
  res.json({ url: authUrl, redirectUri });
});

// 2. OAuth Callback Handler
app.get(['/auth/callback', '/auth/callback/'], async (req, res) => {
  const { code } = req.query;
  const clientId = process.env.GITHUB_CLIENT_ID || process.env.OAUTH_CLIENT_ID || '';
  const clientSecret = process.env.GITHUB_CLIENT_SECRET || process.env.OAUTH_CLIENT_SECRET || '';

  if (!code) {
    return res.send(`<html><body><h3>Authentication failed: No code provided</h3><script>setTimeout(() => window.close(), 2000);</script></body></html>`);
  }

  try {
    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
      }),
    });

    const tokenData = await tokenRes.json() as { access_token?: string; error?: string };

    if (tokenData.error || !tokenData.access_token) {
      throw new Error(tokenData.error || 'Failed to obtain access token from GitHub');
    }

    const accessToken = tokenData.access_token;

    // Send success message to opener window via postMessage and close popup
    res.send(`
      <html>
        <body style="background: #0f172a; color: #f8fafc; font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0;">
          <div style="text-align: center;">
            <div style="font-size: 24px; font-weight: bold; margin-bottom: 12px; color: #38bdf8;">Successfully Connected to GitHub!</div>
            <p style="color: #94a3b8;">Closing window and returning to GitPulse AI...</p>
          </div>
          <script>
            if (window.opener) {
              window.opener.postMessage({ type: 'GITHUB_AUTH_SUCCESS', token: '${accessToken}' }, '*');
              setTimeout(() => window.close(), 1000);
            } else {
              window.location.href = '/?token=${accessToken}';
            }
          </script>
        </body>
      </html>
    `);
  } catch (err: any) {
    res.send(`<html><body style="background:#0f172a;color:#ef4444;font-family:sans-serif;padding:40px;"><h3>Authentication Error</h3><p>${err.message}</p></body></html>`);
  }
});

// 3. Get GitHub User Profile
app.get('/api/github/user', async (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '') || req.query.token as string;
  if (!token) {
    return res.status(401).json({ error: 'Not authenticated with GitHub' });
  }

  try {
    const userRes = await fetch('https://api.github.com/user', {
      headers: getGitHubHeaders(token),
    });
    if (!userRes.ok) {
      throw new Error(`GitHub API error: ${userRes.statusText}`);
    }
    const userData = await userRes.json();
    res.json(userData);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Get User Repositories
app.get('/api/github/repos', async (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '') || req.query.token as string;
  const search = req.query.search as string;

  try {
    const reposRes = await fetch('https://api.github.com/user/repos?sort=updated&per_page=100', {
      headers: token ? getGitHubHeaders(token) : { 'User-Agent': 'GitPulse-AI' },
    });

    if (!reposRes.ok) {
      const pubRes = await fetch('https://api.github.com/repositories?per_page=50', {
        headers: { 'User-Agent': 'GitPulse-AI' },
      });
      const pubData = await pubRes.json();
      const filtered = search ? pubData.filter((r: any) => r.full_name.toLowerCase().includes(search.toLowerCase()) || r.name.toLowerCase().includes(search.toLowerCase())) : pubData;
      return res.json(filtered);
    }

    const data = await reposRes.json();
    const repoList = Array.isArray(data) ? data : [];
    if (search) {
      const query = search.toLowerCase();
      const filtered = repoList.filter((r: any) => 
        r.name.toLowerCase().includes(query) || 
        r.full_name.toLowerCase().includes(query) || 
        (r.description && r.description.toLowerCase().includes(query))
      );
      return res.json(filtered);
    }

    res.json(repoList);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Get Repo Details, Issues, PRs, Branches
app.get('/api/github/repo/:owner/:repo', async (req, res) => {
  const { owner, repo } = req.params;
  const token = req.headers.authorization?.replace('Bearer ', '') || '';

  try {
    const headers = token ? getGitHubHeaders(token) : { 'User-Agent': 'GitPulse-AI' };

    const [repoRes, issuesRes, prsRes, branchesRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers }),
      fetch(`https://api.github.com/repos/${owner}/${repo}/issues?state=open&per_page=10`, { headers }),
      fetch(`https://api.github.com/repos/${owner}/${repo}/pulls?state=open&per_page=10`, { headers }),
      fetch(`https://api.github.com/repos/${owner}/${repo}/branches?per_page=10`, { headers }),
    ]);

    const repoData = await repoRes.json();
    const issuesData = await issuesRes.ok ? await issuesRes.json() : [];
    const prsData = await prsRes.ok ? await prsRes.json() : [];
    const branchesData = await branchesRes.ok ? await branchesRes.json() : [];

    if (!repoRes.ok) {
      return res.status(repoRes.status).json({ error: repoData.message || 'Failed to fetch repository' });
    }

    res.json({
      repo: repoData,
      issues: issuesData,
      pullRequests: prsData,
      branches: branchesData,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5b. GitHub Intelligence — Secure Repo Structure & Latest Commit Activity Proxy
function parseGitHubRepoInput(rawInput: string): { owner: string; repo: string; branchFromUrl?: string } | null {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 300) return null;

  let owner = '';
  let repo = '';
  let branchFromUrl: string | undefined;

  if (/^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(trimmed)) {
    const parts = trimmed.split('/');
    owner = parts[0];
    repo = parts[1].replace(/\.git$/i, '');
  } else {
    let normalized = trimmed;
    if (/^github\.com\//i.test(normalized)) {
      normalized = `https://${normalized}`;
    }
    try {
      const parsed = new URL(normalized);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
      const host = parsed.hostname.toLowerCase();
      if (host !== 'github.com' && host !== 'www.github.com') return null;
      const segments = parsed.pathname.split('/').filter(Boolean);
      if (segments.length < 2) return null;
      owner = segments[0];
      repo = segments[1].replace(/\.git$/i, '');
      if (segments[2] === 'tree' && segments[3]) {
        branchFromUrl = decodeURIComponent(segments.slice(3).join('/'));
      }
    } catch {
      return null;
    }
  }

  const validOwner = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(owner);
  const validRepo = /^[A-Za-z0-9._-]{1,100}$/.test(repo) && repo !== '.' && repo !== '..';
  if (!validOwner || !validRepo) return null;

  if (branchFromUrl && (!/^[A-Za-z0-9._/-]{1,120}$/.test(branchFromUrl) || branchFromUrl.includes('..'))) {
    branchFromUrl = undefined;
  }

  return { owner, repo, branchFromUrl };
}

function safeGitHubExternalUrl(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' && (parsed.hostname === 'github.com' || parsed.hostname === 'avatars.githubusercontent.com')) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

app.post('/api/github/intelligence', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    // CSRF guard when authenticated via session cookie
    const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
    if (!hasBearer) {
      const origin = req.headers.origin;
      const expectedHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
      const hasRequestedWith = req.headers['x-requested-with'] === 'XMLHttpRequest';
      let originMatches = false;
      if (typeof origin === 'string' && expectedHost) {
        try {
          originMatches = new URL(origin).host === expectedHost;
        } catch {
          originMatches = false;
        }
      }
      if (!originMatches && !hasRequestedWith) {
        return res.status(403).json({ error: 'Cross-origin request blocked' });
      }
    }

    const repoUrl = typeof req.body?.repoUrl === 'string' ? req.body.repoUrl : '';
    const userPat = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const requestedBranch = typeof req.body?.branch === 'string' ? req.body.branch.trim() : '';
    const rawCommitLimit = Number(req.body?.commitLimit);
    const commitLimit =
      Number.isInteger(rawCommitLimit) && rawCommitLimit >= 1 && rawCommitLimit <= 50 ? rawCommitLimit : 30;

    const parsedRepo = parseGitHubRepoInput(repoUrl);
    if (!parsedRepo) {
      return res.status(400).json({
        error: 'Please enter a valid GitHub repository URL (for example: https://github.com/owner/repo or owner/repo).',
      });
    }

    if (requestedBranch && (!/^[A-Za-z0-9._/-]{1,120}$/.test(requestedBranch) || requestedBranch.includes('..'))) {
      return res.status(400).json({ error: 'Invalid branch name.' });
    }

    const effectiveToken = userPat || (process.env.GITHUB_TOKEN || '').trim();
    const ghHeaders: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ChoyChat-GitHub-Intelligence',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    if (effectiveToken) {
      ghHeaders.Authorization = `Bearer ${effectiveToken}`;
    }

    const baseApi = `https://api.github.com/repos/${encodeURIComponent(parsedRepo.owner)}/${encodeURIComponent(parsedRepo.repo)}`;
    const repoRes = await fetch(baseApi, { headers: ghHeaders });
    const repoJson: any = await repoRes.json().catch(() => ({}));

    if (!repoRes.ok) {
      const ghMsg = typeof repoJson?.message === 'string' ? repoJson.message : 'GitHub API error';
      if (repoRes.status === 401) {
        return res.status(401).json({ error: 'GitHub rejected the personal access token. Please verify the token and its scopes.' });
      }
      if (repoRes.status === 404) {
        return res.status(404).json({
          error: 'Repository not found. If it is private, provide a Personal Access Token with repo read access.',
        });
      }
      if (repoRes.status === 403) {
        return res.status(403).json({
          error: ghMsg.toLowerCase().includes('rate limit')
            ? 'GitHub API rate limit reached. Add a Personal Access Token to increase your limit.'
            : `Access denied by GitHub: ${ghMsg}`,
        });
      }
      return res.status(repoRes.status).json({ error: ghMsg });
    }

    const defaultBranch = typeof repoJson.default_branch === 'string' ? repoJson.default_branch : 'main';
    const targetBranch = requestedBranch || parsedRepo.branchFromUrl || defaultBranch;

    const nowUtc = new Date();
    const todayMidnightUtcMs = Date.UTC(nowUtc.getUTCFullYear(), nowUtc.getUTCMonth(), nowUtc.getUTCDate());
    const current30dStartMs = todayMidnightUtcMs - 29 * 86_400_000;
    const prev30dStartMs = todayMidnightUtcMs - 59 * 86_400_000;
    const prevSinceIso = new Date(prev30dStartMs).toISOString();
    const prevUntilIso = new Date(current30dStartMs - 1).toISOString();

    const commitFetchCount = Math.max(commitLimit, 100);
    const [branchesRes, langsRes, treeRes, commitsRes, commitsPrevRes, readmeRes, repoContributorsRes] = await Promise.all([
      fetch(`${baseApi}/branches?per_page=25`, { headers: ghHeaders }),
      fetch(`${baseApi}/languages`, { headers: ghHeaders }),
      fetch(`${baseApi}/git/trees/${encodeURIComponent(targetBranch)}?recursive=1`, { headers: ghHeaders }),
      fetch(`${baseApi}/commits?sha=${encodeURIComponent(targetBranch)}&per_page=${commitFetchCount}`, { headers: ghHeaders }),
      fetch(
        `${baseApi}/commits?sha=${encodeURIComponent(targetBranch)}&since=${encodeURIComponent(prevSinceIso)}&until=${encodeURIComponent(prevUntilIso)}&per_page=100`,
        { headers: ghHeaders }
      ),
      fetch(`${baseApi}/readme?ref=${encodeURIComponent(targetBranch)}`, { headers: ghHeaders }),
      fetch(`${baseApi}/contributors?per_page=15`, { headers: ghHeaders }),
    ]);

    const branchesRaw: any = branchesRes.ok ? await branchesRes.json().catch(() => []) : [];
    const langsRaw: any = langsRes.ok ? await langsRes.json().catch(() => ({})) : {};
    const treeRaw: any = treeRes.ok ? await treeRes.json().catch(() => ({ tree: [] })) : { tree: [] };
    const commitsRaw: any = commitsRes.ok ? await commitsRes.json().catch(() => []) : [];
    const commitsPrevRaw: any = commitsPrevRes.ok ? await commitsPrevRes.json().catch(() => []) : [];
    const readmeRaw: any = readmeRes.ok ? await readmeRes.json().catch(() => null) : null;
    const repoContributorsRaw: any = repoContributorsRes.ok ? await repoContributorsRes.json().catch(() => []) : [];

    let readme: {
      name: string;
      path: string;
      size: number;
      htmlUrl: string | null;
      content: string;
      truncated: boolean;
    } | null = null;
    if (readmeRaw && typeof readmeRaw.content === 'string') {
      const MAX_README_CHARS = 120_000;
      const decoded =
        readmeRaw.encoding === 'base64'
          ? Buffer.from(readmeRaw.content.replace(/\s+/g, ''), 'base64').toString('utf8')
          : readmeRaw.content;
      const truncated = decoded.length > MAX_README_CHARS;
      readme = {
        name: typeof readmeRaw.name === 'string' && readmeRaw.name ? readmeRaw.name : 'README.md',
        path: typeof readmeRaw.path === 'string' && readmeRaw.path ? readmeRaw.path : 'README.md',
        size: typeof readmeRaw.size === 'number' && readmeRaw.size >= 0 ? readmeRaw.size : Buffer.byteLength(decoded, 'utf8'),
        htmlUrl: safeGitHubExternalUrl(readmeRaw.html_url),
        content: truncated ? decoded.slice(0, MAX_README_CHARS) : decoded,
        truncated,
      };
    }

    const branches: string[] = Array.isArray(branchesRaw)
      ? branchesRaw
          .map((b: any) => (typeof b?.name === 'string' ? b.name : ''))
          .filter(Boolean)
      : [targetBranch];
    if (!branches.includes(targetBranch)) {
      branches.unshift(targetBranch);
    }

    // Language breakdown
    const langEntries =
      langsRaw && typeof langsRaw === 'object'
        ? Object.entries(langsRaw).filter(([, val]) => typeof val === 'number' && val > 0)
        : [];
    const totalLangBytes = langEntries.reduce((sum, [, val]) => sum + Number(val), 0);
    const languages = langEntries
      .sort((a, b) => Number(b[1]) - Number(a[1]))
      .map(([name, val]) => ({
        name,
        bytes: Number(val),
        percent: totalLangBytes > 0 ? Number(((Number(val) / totalLangBytes) * 100).toFixed(1)) : 0,
      }));

    // Repository structure summary
    const rawTreeItems: any[] = Array.isArray(treeRaw?.tree) ? treeRaw.tree : [];
    let totalFiles = 0;
    let totalDirectories = 0;
    let totalBytes = 0;
    const folderMap = new Map<string, { fileCount: number; totalBytes: number }>();
    const extMap = new Map<string, { count: number; totalBytes: number }>();
    const keyManifestNames = new Set([
      'package.json',
      'tsconfig.json',
      'dockerfile',
      'render.yaml',
      'docker-compose.yml',
      'docker-compose.yaml',
      'readme.md',
      'vite.config.ts',
      'vite.config.js',
      'next.config.js',
      'next.config.mjs',
      'next.config.ts',
      'cargo.toml',
      'go.mod',
      'requirements.txt',
      'pyproject.toml',
      'prisma/schema.prisma',
    ]);
    const keyFiles: string[] = [];
    const tree: Array<{ path: string; type: 'blob' | 'tree'; size: number }> = [];

    for (const item of rawTreeItems) {
      const itemPath = typeof item?.path === 'string' ? item.path : '';
      const itemType = item?.type === 'tree' ? 'tree' : item?.type === 'blob' ? 'blob' : null;
      if (!itemPath || !itemType) continue;
      const size = typeof item?.size === 'number' && item.size > 0 ? item.size : 0;

      if (tree.length < 1500) {
        tree.push({ path: itemPath, type: itemType, size });
      }

      if (itemType === 'tree') {
        totalDirectories += 1;
      } else {
        totalFiles += 1;
        totalBytes += size;
        const slashIdx = itemPath.indexOf('/');
        const topFolder = slashIdx === -1 ? '(root)' : itemPath.slice(0, slashIdx);
        const existingFolder = folderMap.get(topFolder) || { fileCount: 0, totalBytes: 0 };
        existingFolder.fileCount += 1;
        existingFolder.totalBytes += size;
        folderMap.set(topFolder, existingFolder);

        const baseName = itemPath.slice(itemPath.lastIndexOf('/') + 1);
        const dotIdx = baseName.lastIndexOf('.');
        const ext = dotIdx > 0 ? baseName.slice(dotIdx).toLowerCase() : '(no ext)';
        const existingExt = extMap.get(ext) || { count: 0, totalBytes: 0 };
        existingExt.count += 1;
        existingExt.totalBytes += size;
        extMap.set(ext, existingExt);

        if (keyManifestNames.has(itemPath.toLowerCase()) || (!itemPath.includes('/') && keyManifestNames.has(baseName.toLowerCase()))) {
          keyFiles.push(itemPath);
        }
      }
    }

    const topLevelFolders = Array.from(folderMap.entries())
      .map(([name, info]) => ({ name, fileCount: info.fileCount, totalBytes: info.totalBytes }))
      .sort((a, b) => b.fileCount - a.fileCount);

    const extensions = Array.from(extMap.entries())
      .map(([ext, info]) => ({ ext, count: info.count, totalBytes: info.totalBytes }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    // Commits & active contributor summary
    const contributorMap = new Map<
      string,
      { name: string; login: string | null; avatar: string | null; commitCount: number; latestDate: string | null }
    >();

    const commits = (Array.isArray(commitsRaw) ? commitsRaw : []).slice(0, commitLimit).map((c: any) => {
      const fullMessage = typeof c?.commit?.message === 'string' ? c.commit.message : '';
      const [firstLine, ...restLines] = fullMessage.split('\n');
      const authorName =
        (typeof c?.commit?.author?.name === 'string' && c.commit.author.name) ||
        (typeof c?.author?.login === 'string' && c.author.login) ||
        'Unknown Author';
      const authorLogin = typeof c?.author?.login === 'string' ? c.author.login : null;
      const authorAvatar = safeGitHubExternalUrl(c?.author?.avatar_url);
      const date = typeof c?.commit?.author?.date === 'string' ? c.commit.author.date : null;
      const sha = typeof c?.sha === 'string' ? c.sha : '';

      const contribKey = authorLogin || authorName;
      const existingContrib = contributorMap.get(contribKey);
      if (existingContrib) {
        existingContrib.commitCount += 1;
      } else {
        contributorMap.set(contribKey, {
          name: authorName,
          login: authorLogin,
          avatar: authorAvatar,
          commitCount: 1,
          latestDate: date,
        });
      }

      return {
        sha,
        shortSha: sha.slice(0, 7),
        message: fullMessage.trim() || '(no commit message)',
        title: firstLine.trim() || '(no commit message)',
        body: restLines.join('\n').trim(),
        authorName,
        authorLogin,
        authorAvatar,
        date,
        htmlUrl: safeGitHubExternalUrl(c?.html_url),
        verified: Boolean(c?.commit?.verification?.verified),
      };
    });

    const contributors = Array.from(contributorMap.values()).sort((a, b) => b.commitCount - a.commitCount);

    // Group commits chronologically by day for repository commit history charting
    const dailyCommitMap = new Map<string, { date: string; commits: number; authors: Set<string> }>();
    for (const commit of commits) {
      if (!commit.date) continue;
      const parsedDate = new Date(commit.date);
      if (Number.isNaN(parsedDate.getTime())) continue;
      const dayKey = parsedDate.toISOString().slice(0, 10);
      const bucket = dailyCommitMap.get(dayKey) || { date: dayKey, commits: 0, authors: new Set<string>() };
      bucket.commits += 1;
      bucket.authors.add(commit.authorLogin || commit.authorName);
      dailyCommitMap.set(dayKey, bucket);
    }
    const commitHistory = Array.from(dailyCommitMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((entry) => {
        const parsed = new Date(`${entry.date}T00:00:00Z`);
        const label = parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
        return {
          date: entry.date,
          label,
          commits: entry.commits,
          uniqueAuthors: entry.authors.size,
        };
      });

    // Build continuous 30-day daily commit frequency series & compare against previous 30-day window
    const seenShaDates = new Map<string, number>();
    const collectCommitWindow = (list: any[]) => {
      list.forEach((rawCommit, idx) => {
        const rawDate = typeof rawCommit?.commit?.author?.date === 'string' ? rawCommit.commit.author.date : null;
        if (!rawDate) return;
        const ms = Date.parse(rawDate);
        if (Number.isNaN(ms)) return;
        const sha = typeof rawCommit?.sha === 'string' && rawCommit.sha ? rawCommit.sha : `anon_${rawDate}_${idx}`;
        if (!seenShaDates.has(sha)) {
          seenShaDates.set(sha, ms);
        }
      });
    };
    collectCommitWindow(Array.isArray(commitsRaw) ? commitsRaw : []);
    collectCommitWindow(Array.isArray(commitsPrevRaw) ? commitsPrevRaw : []);

    const countsByDay30d = new Map<string, number>();
    let current30dCommits = 0;
    let previous30dCommits = 0;
    for (const ms of seenShaDates.values()) {
      if (ms >= current30dStartMs) {
        current30dCommits += 1;
        const dayKey = new Date(ms).toISOString().slice(0, 10);
        countsByDay30d.set(dayKey, (countsByDay30d.get(dayKey) || 0) + 1);
      } else if (ms >= prev30dStartMs && ms < current30dStartMs) {
        previous30dCommits += 1;
      }
    }

    const commitActivity30d: Array<{ date: string; label: string; commits: number }> = [];
    for (let offset = 29; offset >= 0; offset -= 1) {
      const dayDate = new Date(todayMidnightUtcMs - offset * 86_400_000);
      const dayKey = dayDate.toISOString().slice(0, 10);
      const label = dayDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
      commitActivity30d.push({
        date: dayKey,
        label,
        commits: countsByDay30d.get(dayKey) || 0,
      });
    }

    const deltaCommits = current30dCommits - previous30dCommits;
    const percentChange =
      previous30dCommits > 0
        ? Math.round((deltaCommits / previous30dCommits) * 100)
        : current30dCommits > 0
          ? 100
          : 0;
    const commitTrend30d = {
      currentCommits: current30dCommits,
      previousCommits: previous30dCommits,
      deltaCommits,
      percentChange,
      direction: deltaCommits > 0 ? ('up' as const) : deltaCommits < 0 ? ('down' as const) : ('flat' as const),
    };

    const repoContributors = (Array.isArray(repoContributorsRaw) ? repoContributorsRaw : [])
      .filter((c: any) => c && typeof c?.login === 'string' && typeof c?.contributions === 'number')
      .slice(0, 12)
      .map((c: any) => ({
        login: String(c.login),
        avatar: safeGitHubExternalUrl(c.avatar_url),
        contributions: Number(c.contributions) || 0,
        htmlUrl: safeGitHubExternalUrl(c.html_url),
      }));

    return res.json({
      repo: {
        name: String(repoJson.name || parsedRepo.repo),
        fullName: String(repoJson.full_name || `${parsedRepo.owner}/${parsedRepo.repo}`),
        description: typeof repoJson.description === 'string' ? repoJson.description : '',
        visibility: typeof repoJson.visibility === 'string' ? repoJson.visibility : repoJson.private ? 'private' : 'public',
        isPrivate: Boolean(repoJson.private),
        defaultBranch,
        selectedBranch: targetBranch,
        htmlUrl: safeGitHubExternalUrl(repoJson.html_url) || '',
        stars: Number(repoJson.stargazers_count) || 0,
        forks: Number(repoJson.forks_count) || 0,
        openIssues: Number(repoJson.open_issues_count) || 0,
        watchers: Number(repoJson.subscribers_count ?? repoJson.watchers_count) || 0,
        sizeKb: Number(repoJson.size) || 0,
        license: typeof repoJson?.license?.name === 'string' ? repoJson.license.name : null,
        pushedAt: typeof repoJson.pushed_at === 'string' ? repoJson.pushed_at : null,
        updatedAt: typeof repoJson.updated_at === 'string' ? repoJson.updated_at : null,
        ownerLogin: typeof repoJson?.owner?.login === 'string' ? repoJson.owner.login : parsedRepo.owner,
        ownerAvatar: safeGitHubExternalUrl(repoJson?.owner?.avatar_url),
      },
      branches,
      languages,
      structure: {
        totalFiles,
        totalDirectories,
        totalBytes,
        truncated: Boolean(treeRaw?.truncated),
        topLevelFolders,
        keyFiles,
        extensions,
        tree,
      },
      commits,
      commitHistory,
      commitActivity30d,
      commitTrend30d,
      contributors,
      repoContributors,
      readme,
      authenticatedWithToken: Boolean(effectiveToken),
    });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to inspect GitHub repository',
    });
  }
});

app.post('/api/github/file', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    // CSRF guard when authenticated via session cookie
    const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
    if (!hasBearer) {
      const origin = req.headers.origin;
      const expectedHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
      const hasRequestedWith = req.headers['x-requested-with'] === 'XMLHttpRequest';
      let originMatches = false;
      if (typeof origin === 'string' && expectedHost) {
        try {
          originMatches = new URL(origin).host === expectedHost;
        } catch {
          originMatches = false;
        }
      }
      if (!originMatches && !hasRequestedWith) {
        return res.status(403).json({ error: 'Cross-origin request blocked' });
      }
    }

    const repoUrl = typeof req.body?.repoUrl === 'string' ? req.body.repoUrl : '';
    const userPat = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const requestedBranch = typeof req.body?.branch === 'string' ? req.body.branch.trim() : '';
    const rawFilePath = typeof req.body?.path === 'string' ? req.body.path.trim().replace(/^\/+/, '') : '';

    const parsedRepo = parseGitHubRepoInput(repoUrl);
    if (!parsedRepo) {
      return res.status(400).json({ error: 'Invalid GitHub repository URL.' });
    }

    if (requestedBranch && (!/^[A-Za-z0-9._/-]{1,120}$/.test(requestedBranch) || requestedBranch.includes('..'))) {
      return res.status(400).json({ error: 'Invalid branch name.' });
    }

    if (
      !rawFilePath ||
      rawFilePath.length > 500 ||
      rawFilePath.includes('\0') ||
      rawFilePath.includes('\\') ||
      rawFilePath.split('/').some((seg: string) => seg === '' || seg === '.' || seg === '..')
    ) {
      return res.status(400).json({ error: 'Invalid repository file path.' });
    }

    const effectiveToken = userPat || (process.env.GITHUB_TOKEN || '').trim();
    const ghHeaders: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ChoyChat-GitHub-Intelligence',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    if (effectiveToken) {
      ghHeaders.Authorization = `Bearer ${effectiveToken}`;
    }

    const encodedFilePath = rawFilePath
      .split('/')
      .map((segment: string) => encodeURIComponent(segment))
      .join('/');
    const baseApi = `https://api.github.com/repos/${encodeURIComponent(parsedRepo.owner)}/${encodeURIComponent(parsedRepo.repo)}`;
    const queryRef = requestedBranch ? `?ref=${encodeURIComponent(requestedBranch)}` : '';
    const fileRes = await fetch(`${baseApi}/contents/${encodedFilePath}${queryRef}`, { headers: ghHeaders });
    const fileJson: any = await fileRes.json().catch(() => ({}));

    if (!fileRes.ok) {
      const ghMsg = typeof fileJson?.message === 'string' ? fileJson.message : 'GitHub API error';
      if (fileRes.status === 401) {
        return res.status(401).json({ error: 'GitHub rejected the personal access token.' });
      }
      if (fileRes.status === 404) {
        return res.status(404).json({ error: 'File not found on this branch.' });
      }
      if (fileRes.status === 403 && ghMsg.toLowerCase().includes('rate limit')) {
        return res.status(403).json({
          error: 'GitHub API rate limit reached. Add a Personal Access Token to preview more files.',
        });
      }
      return res.status(fileRes.status).json({ error: ghMsg });
    }

    if (Array.isArray(fileJson) || fileJson?.type !== 'file') {
      return res.status(400).json({ error: 'Selected path is not a previewable file.' });
    }

    const fileName = typeof fileJson.name === 'string' ? fileJson.name : rawFilePath.split('/').pop() || rawFilePath;
    const filePath = typeof fileJson.path === 'string' ? fileJson.path : rawFilePath;
    const fileSize = typeof fileJson.size === 'number' && fileJson.size >= 0 ? fileJson.size : 0;
    const htmlUrl = safeGitHubExternalUrl(fileJson.html_url);
    const sha = typeof fileJson.sha === 'string' ? fileJson.sha : '';

    const BINARY_EXTENSIONS = new Set([
      '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.bmp', '.tiff',
      '.pdf', '.zip', '.tar', '.gz', '.7z', '.rar',
      '.woff', '.woff2', '.ttf', '.otf', '.eot',
      '.mp4', '.webm', '.mov', '.mp3', '.wav', '.ogg',
      '.exe', '.dll', '.so', '.dylib', '.bin', '.wasm', '.pyc', '.class', '.jar',
    ]);
    const dotIdx = fileName.lastIndexOf('.');
    const ext = dotIdx > 0 ? fileName.slice(dotIdx).toLowerCase() : '';

    if (BINARY_EXTENSIONS.has(ext)) {
      return res.json({
        name: fileName,
        path: filePath,
        size: fileSize,
        sha,
        htmlUrl,
        content: '',
        lineCount: 0,
        truncated: false,
        isBinary: true,
        tooLarge: false,
      });
    }

    const MAX_PREVIEW_BYTES = 512 * 1024;
    if (fileSize > MAX_PREVIEW_BYTES || typeof fileJson.content !== 'string') {
      return res.json({
        name: fileName,
        path: filePath,
        size: fileSize,
        sha,
        htmlUrl,
        content: '',
        lineCount: 0,
        truncated: false,
        isBinary: false,
        tooLarge: true,
      });
    }

    const rawBuffer =
      fileJson.encoding === 'base64'
        ? Buffer.from(fileJson.content.replace(/\s+/g, ''), 'base64')
        : Buffer.from(fileJson.content, 'utf8');

    // Detect binary content via NUL byte check in the first 8KB
    const sampleSlice = rawBuffer.subarray(0, Math.min(rawBuffer.length, 8192));
    if (sampleSlice.includes(0)) {
      return res.json({
        name: fileName,
        path: filePath,
        size: fileSize,
        sha,
        htmlUrl,
        content: '',
        lineCount: 0,
        truncated: false,
        isBinary: true,
        tooLarge: false,
      });
    }

    const MAX_PREVIEW_CHARS = 150_000;
    const decodedText = rawBuffer.toString('utf8');
    const truncated = decodedText.length > MAX_PREVIEW_CHARS;
    const finalContent = truncated ? decodedText.slice(0, MAX_PREVIEW_CHARS) : decodedText;
    const lineCount = finalContent === '' ? 0 : finalContent.split(/\r?\n/).length;

    return res.json({
      name: fileName,
      path: filePath,
      size: fileSize,
      sha,
      htmlUrl,
      content: finalContent,
      lineCount,
      truncated,
      isBinary: false,
      tooLarge: false,
    });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to fetch repository file contents',
    });
  }
});

// 5c. Gemini AI File Performance & Security Review
app.post('/api/github/file-review', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    // CSRF guard when authenticated via session cookie
    const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
    if (!hasBearer) {
      const origin = req.headers.origin;
      const expectedHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
      const hasRequestedWith = req.headers['x-requested-with'] === 'XMLHttpRequest';
      let originMatches = false;
      if (typeof origin === 'string' && expectedHost) {
        try {
          originMatches = new URL(origin).host === expectedHost;
        } catch {
          originMatches = false;
        }
      }
      if (!originMatches && !hasRequestedWith) {
        return res.status(403).json({ error: 'Cross-origin request blocked' });
      }
    }

    const geminiApiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!geminiApiKey) {
      return res.status(503).json({
        error: 'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets to use AI Code Review.',
      });
    }

    const repoUrl = typeof req.body?.repoUrl === 'string' ? req.body.repoUrl : '';
    const userPat = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const requestedBranch = typeof req.body?.branch === 'string' ? req.body.branch.trim() : '';
    const rawFilePath = typeof req.body?.path === 'string' ? req.body.path.trim().replace(/^\/+/, '') : '';
    const reviewType = req.body?.reviewType === 'security' ? 'security' : req.body?.reviewType === 'performance' ? 'performance' : null;
    const providedContent = typeof req.body?.content === 'string' ? req.body.content : null;

    if (!reviewType) {
      return res.status(400).json({ error: 'Review type must be "performance" or "security".' });
    }

    const parsedRepo = parseGitHubRepoInput(repoUrl);
    if (!parsedRepo) {
      return res.status(400).json({ error: 'Invalid GitHub repository URL.' });
    }

    if (requestedBranch && (!/^[A-Za-z0-9._/-]{1,120}$/.test(requestedBranch) || requestedBranch.includes('..'))) {
      return res.status(400).json({ error: 'Invalid branch name.' });
    }

    if (
      !rawFilePath ||
      rawFilePath.length > 500 ||
      rawFilePath.includes('\0') ||
      rawFilePath.includes('\\') ||
      rawFilePath.split('/').some((seg: string) => seg === '' || seg === '.' || seg === '..')
    ) {
      return res.status(400).json({ error: 'Invalid repository file path.' });
    }

    const fileName = rawFilePath.split('/').pop() || rawFilePath;
    const BINARY_EXTENSIONS = new Set([
      '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.bmp', '.tiff',
      '.pdf', '.zip', '.tar', '.gz', '.7z', '.rar',
      '.woff', '.woff2', '.ttf', '.otf', '.eot',
      '.mp4', '.webm', '.mov', '.mp3', '.wav', '.ogg',
      '.exe', '.dll', '.so', '.dylib', '.bin', '.wasm', '.pyc', '.class', '.jar',
    ]);
    const dotIdx = fileName.lastIndexOf('.');
    const ext = dotIdx > 0 ? fileName.slice(dotIdx).toLowerCase() : '';
    if (BINARY_EXTENSIONS.has(ext)) {
      return res.status(400).json({ error: 'Binary files cannot be analyzed by AI Code Review.' });
    }

    let sourceCode = '';
    if (providedContent !== null) {
      sourceCode = providedContent;
    } else {
      const effectiveToken = userPat || (process.env.GITHUB_TOKEN || '').trim();
      const ghHeaders: Record<string, string> = {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'ChoyChat-GitHub-Intelligence',
        'X-GitHub-Api-Version': '2022-11-28',
      };
      if (effectiveToken) {
        ghHeaders.Authorization = `Bearer ${effectiveToken}`;
      }

      const encodedFilePath = rawFilePath
        .split('/')
        .map((segment: string) => encodeURIComponent(segment))
        .join('/');
      const baseApi = `https://api.github.com/repos/${encodeURIComponent(parsedRepo.owner)}/${encodeURIComponent(parsedRepo.repo)}`;
      const queryRef = requestedBranch ? `?ref=${encodeURIComponent(requestedBranch)}` : '';
      const fileRes = await fetch(`${baseApi}/contents/${encodedFilePath}${queryRef}`, { headers: ghHeaders });
      const fileJson: any = await fileRes.json().catch(() => ({}));

      if (!fileRes.ok) {
        const ghMsg = typeof fileJson?.message === 'string' ? fileJson.message : 'GitHub API error';
        if (fileRes.status === 401) {
          return res.status(401).json({ error: 'GitHub rejected the personal access token.' });
        }
        if (fileRes.status === 404) {
          return res.status(404).json({ error: 'File not found on this branch.' });
        }
        if (fileRes.status === 403 && ghMsg.toLowerCase().includes('rate limit')) {
          return res.status(403).json({
            error: 'GitHub API rate limit reached. Add a Personal Access Token to review files.',
          });
        }
        return res.status(fileRes.status).json({ error: ghMsg });
      }

      if (Array.isArray(fileJson) || fileJson?.type !== 'file') {
        return res.status(400).json({ error: 'Selected path is not a reviewable file.' });
      }
      const fileSize = typeof fileJson.size === 'number' && fileJson.size >= 0 ? fileJson.size : 0;
      if (fileSize > 512 * 1024 || typeof fileJson.content !== 'string') {
        return res.status(400).json({ error: 'File is too large (> 512 KB) for AI Code Review.' });
      }
      const rawBuffer =
        fileJson.encoding === 'base64'
          ? Buffer.from(fileJson.content.replace(/\s+/g, ''), 'base64')
          : Buffer.from(fileJson.content, 'utf8');
      const sampleSlice = rawBuffer.subarray(0, Math.min(rawBuffer.length, 8192));
      if (sampleSlice.includes(0)) {
        return res.status(400).json({ error: 'Binary files cannot be analyzed by AI Code Review.' });
      }
      sourceCode = rawBuffer.toString('utf8');
    }

    if (!sourceCode.trim()) {
      return res.status(400).json({ error: 'The selected file is empty and has no code to review.' });
    }

    const MAX_REVIEW_CHARS = 55_000;
    const codeTruncated = sourceCode.length > MAX_REVIEW_CHARS;
    const codeForModel = codeTruncated ? sourceCode.slice(0, MAX_REVIEW_CHARS) : sourceCode;

    // Add 1-based line numbers so Gemini references accurate line ranges
    const numberedLines = codeForModel
      .split(/\r?\n/)
      .map((line, idx) => `${idx + 1}: ${line}`)
      .join('\n');

    const focusPrompt =
      reviewType === 'security'
        ? 'Focus strictly on APPLICATION SECURITY: injection risks (SQL/NoSQL/command/XSS), authentication/authorization flaws, SSRF, path traversal, hardcoded secrets or credential leaks, unsafe deserialization/HTML rendering, weak cryptography, CSRF, and insecure error handling.'
        : 'Focus strictly on RUNTIME & ARCHITECTURAL PERFORMANCE: algorithmic/Big-O bottlenecks, unnecessary loops or N+1 I/O calls, memory leaks, missing cleanup/memoization, excessive React re-renders, blocking main-thread/event-loop operations, unindexed lookups, and payload/bundle bloat.';

    const systemInstruction = `You are a Principal Software Engineer conducting an accurate, high-signal ${reviewType.toUpperCase()} code review of a single repository file.
${focusPrompt}
Rules:
- Only report real, verifiable issues grounded in the provided numbered source lines. Do not invent non-existent APIs or hallucinate line numbers.
- Cite approximate line numbers (e.g., "Line 42" or "Lines 88-104") when referencing specific code.
- Keep descriptions concise, concrete, and actionable.
- Provide up to 8 prioritized findings ordered from highest severity to lowest. If the file has no significant issues in this category, return an empty findings array and explain why in the summary.`;

    const prompt = `Repository: ${parsedRepo.owner}/${parsedRepo.repo}
Branch: ${requestedBranch || 'default'}
File Path: ${rawFilePath}
Review Focus: ${reviewType.toUpperCase()}
${codeTruncated ? `(Note: File content truncated to first ${MAX_REVIEW_CHARS} characters for analysis.)\n` : ''}
Numbered File Contents:
\`\`\`
${numberedLines}
\`\`\``;

    const response = await getGeminiClient().models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: {
              type: Type.INTEGER,
              description: 'Overall readiness score from 0 to 100 for the selected review focus.',
            },
            rating: {
              type: Type.STRING,
              description: 'One of: Excellent, Good, Needs Attention, Critical Risk',
            },
            summary: {
              type: Type.STRING,
              description: '2-3 sentence executive summary of findings and overall file quality.',
            },
            findings: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  severity: {
                    type: Type.STRING,
                    description: 'One of: critical, high, medium, low, info',
                  },
                  title: { type: Type.STRING },
                  lineHint: { type: Type.STRING },
                  impact: { type: Type.STRING },
                  recommendation: { type: Type.STRING },
                  codeExample: { type: Type.STRING },
                },
                required: ['severity', 'title', 'lineHint', 'impact', 'recommendation'],
              },
            },
            strengths: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            quickWins: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['score', 'rating', 'summary', 'findings', 'strengths', 'quickWins'],
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText);

    const scoreNum = Number(parsed?.score);
    const score = Number.isFinite(scoreNum) ? Math.max(0, Math.min(100, Math.round(scoreNum))) : 75;
    const validRatings = new Set(['Excellent', 'Good', 'Needs Attention', 'Critical Risk']);
    const rating = validRatings.has(parsed?.rating)
      ? parsed.rating
      : score >= 88
      ? 'Excellent'
      : score >= 70
      ? 'Good'
      : score >= 45
      ? 'Needs Attention'
      : 'Critical Risk';
    const validSeverities = new Set(['critical', 'high', 'medium', 'low', 'info']);
    const findings = Array.isArray(parsed?.findings)
      ? parsed.findings.slice(0, 10).map((f: any) => ({
          severity: validSeverities.has(String(f?.severity || '').toLowerCase())
            ? String(f.severity).toLowerCase()
            : 'medium',
          title: String(f?.title || 'Code finding').slice(0, 180),
          lineHint: String(f?.lineHint || 'General').slice(0, 60),
          impact: String(f?.impact || '').slice(0, 600),
          recommendation: String(f?.recommendation || '').slice(0, 800),
          codeExample: typeof f?.codeExample === 'string' && f.codeExample.trim() ? f.codeExample.slice(0, 1200) : undefined,
        }))
      : [];
    const strengths = Array.isArray(parsed?.strengths)
      ? parsed.strengths.filter((s: unknown): s is string => typeof s === 'string' && s.trim().length > 0).slice(0, 6)
      : [];
    const quickWins = Array.isArray(parsed?.quickWins)
      ? parsed.quickWins.filter((q: unknown): q is string => typeof q === 'string' && q.trim().length > 0).slice(0, 6)
      : [];

    return res.json({
      reviewType,
      filePath: rawFilePath,
      branch: requestedBranch || 'default',
      repoFullName: `${parsedRepo.owner}/${parsedRepo.repo}`,
      model: 'gemini-4-hydrogen',
      analyzedChars: codeForModel.length,
      truncated: codeTruncated,
      generatedAt: new Date().toISOString(),
      score,
      rating,
      summary: String(parsed?.summary || 'Review completed.').slice(0, 1200),
      findings,
      strengths,
      quickWins,
    });
  } catch (err: unknown) {
    const rawMsg = err instanceof Error ? err.message : 'Failed to run Gemini code review';
    const lower = rawMsg.toLowerCase();
    if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('api key')) {
      return res.status(403).json({
        error: 'Gemini API authentication failed. Please check GEMINI_API_KEY in Settings > Secrets.',
      });
    }
    if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
      return res.status(429).json({
        error: 'Gemini API quota reached. Please try again shortly or upgrade your API key in Settings > Secrets.',
      });
    }
    return res.status(500).json({ error: rawMsg });
  }
});

// 6. Gemini AI Code Review on PR or Code
app.post('/api/github/ai-review', async (req, res) => {
  const { owner, repo, prNumber, codeSnippet, title } = req.body;
  const token = req.headers.authorization?.replace('Bearer ', '') || '';

  try {
    let diffContent = codeSnippet || '';

    // If prNumber is provided, fetch PR diff from GitHub
    if (prNumber && owner && repo) {
      const headers = {
        ...(token ? getGitHubHeaders(token) : { 'User-Agent': 'GitPulse-AI' }),
        'Accept': 'application/vnd.github.v3.diff',
      };
      const diffRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}`, { headers });
      if (diffRes.ok) {
        diffContent = await diffRes.text();
      }
    }

    const prompt = `You are an expert Principal Software Engineer and Security Auditor performing an AI Code Review for a GitHub ${prNumber ? `Pull Request #${prNumber}` : 'code snippet'}: ${title || ''}

Here is the code diff / content to review:
\`\`\`
${diffContent.slice(0, 15000)}
\`\`\`

Provide a comprehensive, professional code review in JSON format with the following structure:
{
  "summary": "1-2 sentence executive summary of the changes and overall quality.",
  "score": 88, // integer score out of 100
  "strengths": ["strength 1", "strength 2"],
  "issues": [
    {
      "severity": "critical" | "warning" | "suggestion",
      "file": "filename or general",
      "line": "approx line number or range",
      "title": "Short title of issue",
      "description": "Detailed explanation and recommendation.",
      "suggestedFix": "Code snippet or advice for fix"
    }
  ],
  "securityNotes": "Any security vulnerability check summary."
}
`;

    const response = await getGeminiClient().models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const resultJson = JSON.parse(response.text || '{}');
    res.json(resultJson);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Gemini AI Repository Chat Assistant
app.post('/api/github/ai-chat', async (req, res) => {
  const { question, repoName, description, language } = req.body;

  try {
    const prompt = `You are GitPulse AI, an expert GitHub repository assistant.
Repository: ${repoName || 'Unknown'}
Description: ${description || 'No description'}
Primary Language: ${language || 'Unknown'}

User Question: ${question}

Provide a clear, concise, and highly accurate technical answer with code examples if helpful.`;

    const response = await getGeminiClient().models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
    });

    res.json({ answer: response.text });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 8. Gemini AI Documentation & Release Notes Generator
app.post('/api/github/generate-docs', async (req, res) => {
  const { repoName, description, type, recentCommits } = req.body; // type: 'readme' | 'changelog'

  try {
    const prompt = type === 'readme' 
      ? `Generate a professional, production-grade GitHub README.md markdown for repository "${repoName}". Description: "${description}". Include badges, installation instructions, quick start, features, and license section.`
      : `Generate professional GitHub release notes / changelog for repository "${repoName}". Recent Context: "${recentCommits || description}". Group into Features, Bug Fixes, and Performance Improvements with clean Markdown.`;

    const response = await getGeminiClient().models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
    });

    res.json({ content: response.text });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 8b. README AI Setup & Goals Summary Generator
app.post('/api/github/readme-summary', async (req, res) => {
  const { repoFullName, readmeContent } = req.body;
  if (!readmeContent) {
    return res.status(400).json({ error: 'README content is required' });
  }

  try {
    const prompt = `Analyze the following README.md content for GitHub repository "${repoFullName || 'Repository'}". Generate a clear, structured summary covering:
1. Project Goals & Core Purpose
2. Setup & Installation Instructions
3. Quick Start / Usage Guidelines
4. Key Dependencies or Prerequisites

Format using clean Markdown with bullet points.

README Content:
${String(readmeContent).slice(0, 40000)}`;

    const response = await getGeminiClient().models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
    });

    res.json({ summary: response.text });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});


async function hydrateStoreAndVaultInBackground() {
  try {
    await store.ready();
    if (store.storageMode !== 'postgres' && isR2VaultConfigured()) {
      const current = await store.exportCloudBackup();
      if (current.users.length <= 1) {
        const loaded = await loadEncryptedVaultFromR2<Awaited<ReturnType<typeof store.exportCloudBackup>>>({
          silentOnAuthError: true,
        });
        if (loaded?.snapshot && Array.isArray(loaded.snapshot.users) && loaded.snapshot.users.length > 0) {
          const restored = await store.restoreCloudBackup({
            users: loaded.snapshot.users,
            settings: loaded.snapshot.settings,
            newsfeedConfig: loaded.snapshot.newsfeedConfig,
            ledger: loaded.snapshot.ledger,
            knowledge: loaded.snapshot.knowledge,
            announcements: loaded.snapshot.announcements,
            chatGroups: loaded.snapshot.chatGroups,
            userDashboards: loaded.snapshot.userDashboards,
            marketplaceItems: loaded.snapshot.marketplaceItems,
            marketplaceOrders: loaded.snapshot.marketplaceOrders,
            chatAngpaos: loaded.snapshot.chatAngpaos,
            chatSplitBills: loaded.snapshot.chatSplitBills,
            pinnedMessages: loaded.snapshot.pinnedMessages,
          });
          console.log(
            `[R2Vault] Auto-restored ${restored.restoredUsersCount} user account(s), ${restored.restoredDashboardsCount} wallets, ${restored.restoredOrdersCount} orders from encrypted Cloudflare R2 vault (saved ${loaded.savedAt}).`
          );
        } else if (isR2VaultAuthSuspended()) {
          console.log(
            '[R2Vault] Cloud auto-restore paused (R2 credentials not accepted by endpoint); continuing with local storage.'
          );
        }
      }
    }
  } catch (err: unknown) {
    console.log('[R2Vault] Startup auto-restore check skipped:', err instanceof Error ? err.message : err);
  }
}

function resolveListenPortAndHost(isDevMode: boolean): { port: number; host: string } {
  let cliPort: number | null = null;
  let cliHost: string | null = null;
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--port' || arg === '-p') {
      const nextVal = Number(argv[i + 1]);
      if (Number.isFinite(nextVal) && nextVal > 0) cliPort = nextVal;
    } else if (arg.startsWith('--port=')) {
      const nextVal = Number(arg.slice('--port='.length));
      if (Number.isFinite(nextVal) && nextVal > 0) cliPort = nextVal;
    } else if (arg === '--host') {
      const nextHost = argv[i + 1];
      if (nextHost && !nextHost.startsWith('-')) cliHost = nextHost;
    } else if (arg.startsWith('--host=')) {
      const nextHost = arg.slice('--host='.length).trim();
      if (nextHost) cliHost = nextHost;
    }
  }
  const envPort = Number(process.env.PORT);
  const port =
    cliPort ??
    (Number.isFinite(envPort) && envPort > 0 ? envPort : isDevMode ? 3000 : 3000);
  const host = cliHost || process.env.HOST || '0.0.0.0';
  return { port, host };
}

async function startServer() {
  const candidateDistPaths = [
    path.resolve(process.cwd(), 'dist'),
    path.resolve(__dirname, 'dist'),
    path.resolve(__dirname, '../dist'),
    path.resolve(__dirname),
  ];
  const distPath = candidateDistPaths.find((p) => fs.existsSync(path.join(p, 'index.html'))) || candidateDistPaths[0];
  const hasBuiltDist = fs.existsSync(path.join(distPath, 'index.html'));
  const isDevMode =
    process.env.NODE_ENV === 'development' ||
    process.env.npm_lifecycle_event === 'dev' ||
    process.argv.some((a) => a === '--port' || a.startsWith('--port='));
  const isProd =
    process.env.NODE_ENV === 'production' ||
    (!isDevMode && hasBuiltDist);

  if (isProd) {
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json');
            res.setHeader('Cache-Control', 'no-cache');
          } else if (
            filePath.endsWith('sw.js') ||
            filePath.endsWith('registerSW.js') ||
            filePath.endsWith('index.html')
          ) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          }
        },
      })
    );

    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        return next();
      }
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    let vitePromise: Promise<import('vite').ViteDevServer> | null = null;
    const getVite = () => {
      if (!vitePromise) {
        vitePromise = import('vite').then(({ createServer: createViteServer }) =>
          createViteServer({
            server: { middlewareMode: true, hmr: false, ws: false },
            appType: 'spa',
            plugins: [
              {
                name: 'disable-hmr-websocket-connect',
                transform(code, id) {
                  if (id.includes('vite/dist/client/client.mjs')) {
                    return code
                      .replace(
                        'transport.connect(createHMRHandler(handleMessage));',
                        '/* HMR WebSocket disabled in middleware mode */'
                      )
                      .replace(
                        'throw new SendBeforeConnectError("send was called before connect");',
                        'return;'
                      )
                      .replace(
                        'throw new SendBeforeConnectError("invoke was called before connect");',
                        'return;'
                      );
                  }
                },
              },
            ],
          })
        );
      }
      return vitePromise;
    };

    // Start preparing Vite immediately without blocking TCP port binding
    void getVite().catch((err) => {
      console.error('[Vite] Failed to initialize dev middleware:', err);
    });

    app.get('/manifest.webmanifest', (_req, res, next) => {
      const publicManifest = path.resolve(process.cwd(), 'public', 'manifest.webmanifest');
      if (fs.existsSync(publicManifest)) {
        res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        return res.sendFile(publicManifest);
      }
      return next();
    });

    app.use((req, res, next) => {
      getVite()
        .then((vite) => vite.middlewares(req, res, next))
        .catch(next);
    });
  }

  // Bind HTTP port immediately so dev server & Cloud Run startup health probes succeed without waiting on Vite/DB/R2
  const { port: PORT, host: HOST } = resolveListenPortAndHost(isDevMode);
  const server = app.listen(PORT, HOST, () => {
    console.log(`Server running on http://localhost:${PORT} (mode=${isProd ? 'production' : 'development'})`);
  });
  // Prevent Cloud Run / reverse-proxy 5s keep-alive race causing ERR_CONNECTION_RESET / Failed to fetch
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;

  process.on('unhandledRejection', (reason) => {
    console.error('[Server] Unhandled promise rejection:', reason instanceof Error ? reason.message : reason);
  });

  const gracefulShutdown = () => {
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGTERM', gracefulShutdown);
  process.on('SIGINT', gracefulShutdown);

  void hydrateStoreAndVaultInBackground();

  // Automated Loan Due Push Reminder Scheduler (initial check 20s after boot, then every 15 minutes)
  setTimeout(() => {
    void runAutomatedLoanDuePushSweep();
  }, 20_000);
  setInterval(() => {
    void runAutomatedLoanDuePushSweep();
  }, 15 * 60 * 1000);
}

// 5d. Sync all repositories from a GitHub organization or user
app.post('/api/github/org-sync', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
    if (!hasBearer) {
      const origin = req.headers.origin;
      const expectedHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
      const hasRequestedWith = req.headers['x-requested-with'] === 'XMLHttpRequest';
      let originMatches = false;
      if (typeof origin === 'string' && expectedHost) {
        try {
          originMatches = new URL(origin).host === expectedHost;
        } catch {
          originMatches = false;
        }
      }
      if (!originMatches && !hasRequestedWith) {
        return res.status(403).json({ error: 'Cross-origin request blocked' });
      }
    }

    const orgInput = typeof req.body?.org === 'string' ? req.body.org.trim() : '';
    const userPat = typeof req.body?.token === 'string' ? req.body.token.trim() : '';

    if (!orgInput || orgInput.length > 80 || !/^[a-zA-Z0-9_\-]+$/.test(orgInput)) {
      return res.status(400).json({ error: 'Please provide a valid GitHub organization or username.' });
    }

    const effectiveToken = userPat || (process.env.GITHUB_TOKEN || '').trim();
    const ghHeaders: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ChoyChat-GitHub-Intelligence',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    if (effectiveToken) {
      ghHeaders.Authorization = `Bearer ${effectiveToken}`;
    }

    // Try org endpoint first, fallback to user endpoint if 404 or empty
    let reposUrl = `https://api.github.com/orgs/${encodeURIComponent(orgInput)}/repos?per_page=50&sort=updated`;
    let orgRes = await fetch(reposUrl, { headers: ghHeaders });
    
    if (orgRes.status === 404) {
      reposUrl = `https://api.github.com/users/${encodeURIComponent(orgInput)}/repos?per_page=50&sort=updated`;
      orgRes = await fetch(reposUrl, { headers: ghHeaders });
    }

    const orgJson: any = orgRes.ok ? await orgRes.json().catch(() => []) : [];
    if (!orgRes.ok) {
      const ghMsg = typeof orgJson?.message === 'string' ? orgJson.message : 'GitHub API error';
      if (orgRes.status === 401) {
        return res.status(401).json({ error: 'GitHub rejected the personal access token.' });
      }
      if (orgRes.status === 404) {
        return res.status(404).json({ error: `Organization or user "${orgInput}" not found on GitHub.` });
      }
      return res.status(orgRes.status).json({ error: ghMsg });
    }

    if (!Array.isArray(orgJson) || orgJson.length === 0) {
      return res.json({ org: orgInput, repositories: [] });
    }

    const repositories = orgJson.map((r: any) => ({
      name: String(r?.name || ''),
      fullName: String(r?.full_name || ''),
      description: typeof r?.description === 'string' ? r?.description : '',
      visibility: typeof r?.visibility === 'string' ? r?.visibility : r?.private ? 'private' : 'public',
      isPrivate: Boolean(r?.private),
      defaultBranch: typeof r?.default_branch === 'string' ? r?.default_branch : 'main',
      htmlUrl: r?.html_url || '',
      stars: Number(r?.stargazers_count) || 0,
      forks: Number(r?.forks_count) || 0,
      openIssues: Number(r?.open_issues_count) || 0,
      sizeKb: Number(r?.size) || 0,
      language: typeof r?.language === 'string' ? r?.language : null,
      updatedAt: typeof r?.updated_at === 'string' ? r?.updated_at : null,
    }));

    return res.json({
      org: orgInput,
      count: repositories.length,
      repositories,
    });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to sync GitHub organization repositories',
    });
  }
});
// 5e. Export AI Code Review summary as a GitHub Issue
app.post('/api/github/export-issue', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
    if (!hasBearer) {
      const origin = req.headers.origin;
      const expectedHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
      const hasRequestedWith = req.headers['x-requested-with'] === 'XMLHttpRequest';
      let originMatches = false;
      if (typeof origin === 'string' && expectedHost) {
        try {
          originMatches = new URL(origin).host === expectedHost;
        } catch {
          originMatches = false;
        }
      }
      if (!originMatches && !hasRequestedWith) {
        return res.status(403).json({ error: 'Cross-origin request blocked' });
      }
    }

    const repoUrl = typeof req.body?.repoUrl === 'string' ? req.body.repoUrl : '';
    const userPat = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const issueTitle = typeof req.body?.title === 'string' && req.body.title.trim() ? req.body.title.trim() : 'Choy Chat Security Audit';
    const issueBody = typeof req.body?.body === 'string' ? req.body.body : '';

    const parsedRepo = parseGitHubRepoInput(repoUrl);
    if (!parsedRepo) {
      return res.status(400).json({ error: 'Invalid GitHub repository URL.' });
    }

    const effectiveToken = userPat || (process.env.GITHUB_TOKEN || '').trim();
    if (!effectiveToken) {
      return res.status(401).json({
        error: 'A GitHub Personal Access Token with repo (issues) write access is required to export issues.',
      });
    }

    const ghHeaders: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${effectiveToken}`,
      'User-Agent': 'ChoyChat-GitHub-Intelligence',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
    };

    const baseApi = `https://api.github.com/repos/${encodeURIComponent(parsedRepo.owner)}/${encodeURIComponent(parsedRepo.repo)}/issues`;
    const issueRes = await fetch(baseApi, {
      method: 'POST',
      headers: ghHeaders,
      body: JSON.stringify({
        title: issueTitle,
        body: issueBody,
        labels: ['security', 'ai-review', 'choy-chat'],
      }),
    });

    const issueJson: any = await issueRes.json().catch(() => ({}));
    if (!issueRes.ok) {
      const ghMsg = typeof issueJson?.message === 'string' ? issueJson.message : 'GitHub API error';
      if (issueRes.status === 401 || issueRes.status === 403) {
        return res.status(403).json({
          error: 'GitHub denied issue creation. Ensure your Personal Access Token has "repo" (Full control of private repositories) or "public_repo" scope.',
        });
      }
      return res.status(issueRes.status).json({ error: ghMsg });
    }

    return res.json({
      success: true,
      issueUrl: safeGitHubExternalUrl(issueJson?.html_url) || `https://github.com/${parsedRepo.owner}/${parsedRepo.repo}/issues`,
      issueNumber: Number(issueJson?.number) || 0,
    });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to export issue to GitHub',
    });
  }
});

// 5f. Clone / Fork a GitHub repository into the authenticated user's GitHub account
app.post('/api/github/fork', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
    if (!hasBearer) {
      const origin = req.headers.origin;
      const expectedHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
      const hasRequestedWith = req.headers['x-requested-with'] === 'XMLHttpRequest';
      let originMatches = false;
      if (typeof origin === 'string' && expectedHost) {
        try {
          originMatches = new URL(origin).host === expectedHost;
        } catch {
          originMatches = false;
        }
      }
      if (!originMatches && !hasRequestedWith) {
        return res.status(403).json({ error: 'Cross-origin request blocked' });
      }
    }

    const repoUrl = typeof req.body?.repoUrl === 'string' ? req.body.repoUrl : '';
    const userPat = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const rawNewName = typeof req.body?.newRepoName === 'string' ? req.body.newRepoName.trim() : '';
    const defaultBranchOnly = Boolean(req.body?.defaultBranchOnly);

    const parsedRepo = parseGitHubRepoInput(repoUrl);
    if (!parsedRepo) {
      return res.status(400).json({ error: 'Invalid GitHub repository URL.' });
    }

    if (rawNewName && !/^[a-zA-Z0-9._-]{1,100}$/.test(rawNewName)) {
      return res.status(400).json({ error: 'Invalid repository name. Use letters, numbers, dots, underscores, or hyphens.' });
    }

    const effectiveToken = userPat || (process.env.GITHUB_TOKEN || '').trim();
    if (!effectiveToken) {
      return res.status(401).json({
        error: 'A GitHub Personal Access Token with "repo" or "public_repo" scope is required to clone a repository to your GitHub account.',
      });
    }

    const ghHeaders: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${effectiveToken}`,
      'User-Agent': 'ChoyChat-GitHub-Intelligence',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
    };

    const forkPayload: Record<string, unknown> = {
      default_branch_only: defaultBranchOnly,
    };
    if (rawNewName) {
      forkPayload.name = rawNewName;
    }

    const forkApi = `https://api.github.com/repos/${encodeURIComponent(parsedRepo.owner)}/${encodeURIComponent(parsedRepo.repo)}/forks`;
    const forkRes = await fetch(forkApi, {
      method: 'POST',
      headers: ghHeaders,
      body: JSON.stringify(forkPayload),
    });

    const forkJson: any = await forkRes.json().catch(() => ({}));
    if (!forkRes.ok) {
      const ghMsg = typeof forkJson?.message === 'string' ? forkJson.message : 'GitHub API error';
      if (forkRes.status === 401 || forkRes.status === 403) {
        return res.status(403).json({
          error: 'GitHub denied repository cloning. Ensure your Personal Access Token has "public_repo" or "repo" scope.',
        });
      }
      if (forkRes.status === 404) {
        return res.status(404).json({ error: 'Repository not found or inaccessible with the provided token.' });
      }
      return res.status(forkRes.status).json({ error: ghMsg });
    }

    const clonedFullName = typeof forkJson?.full_name === 'string' ? forkJson.full_name : `${parsedRepo.owner}/${parsedRepo.repo}`;
    return res.json({
      success: true,
      fullName: clonedFullName,
      htmlUrl: safeGitHubExternalUrl(forkJson?.html_url) || `https://github.com/${clonedFullName}`,
      cloneUrl: typeof forkJson?.clone_url === 'string' ? forkJson.clone_url : `https://github.com/${clonedFullName}.git`,
      sshUrl: typeof forkJson?.ssh_url === 'string' ? forkJson.ssh_url : `git@github.com:${clonedFullName}.git`,
      defaultBranch: typeof forkJson?.default_branch === 'string' ? forkJson.default_branch : 'main',
    });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to clone repository on GitHub',
    });
  }
});

// 5g. Download repository ZIP archive securely via backend proxy (supports private repos with PAT)
app.post('/api/github/archive', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
    if (!hasBearer) {
      const origin = req.headers.origin;
      const expectedHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
      const hasRequestedWith = req.headers['x-requested-with'] === 'XMLHttpRequest';
      let originMatches = false;
      if (typeof origin === 'string' && expectedHost) {
        try {
          originMatches = new URL(origin).host === expectedHost;
        } catch {
          originMatches = false;
        }
      }
      if (!originMatches && !hasRequestedWith) {
        return res.status(403).json({ error: 'Cross-origin request blocked' });
      }
    }

    const repoUrl = typeof req.body?.repoUrl === 'string' ? req.body.repoUrl : '';
    const rawBranch = typeof req.body?.branch === 'string' ? req.body.branch.trim() : '';
    const userPat = typeof req.body?.token === 'string' ? req.body.token.trim() : '';

    const parsedRepo = parseGitHubRepoInput(repoUrl);
    if (!parsedRepo) {
      return res.status(400).json({ error: 'Invalid GitHub repository URL.' });
    }

    if (rawBranch && !/^[a-zA-Z0-9._\/-]{1,120}$/.test(rawBranch)) {
      return res.status(400).json({ error: 'Invalid branch or ref name.' });
    }

    const effectiveToken = userPat || (process.env.GITHUB_TOKEN || '').trim();
    const ghHeaders: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ChoyChat-GitHub-Intelligence',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    if (effectiveToken) {
      ghHeaders.Authorization = `Bearer ${effectiveToken}`;
    }

    const refSegment = rawBranch ? `/${encodeURIComponent(rawBranch)}` : '';
    const archiveUrl = `https://api.github.com/repos/${encodeURIComponent(parsedRepo.owner)}/${encodeURIComponent(parsedRepo.repo)}/zipball${refSegment}`;
    const archiveRes = await fetch(archiveUrl, {
      method: 'GET',
      headers: ghHeaders,
      redirect: 'follow',
    });

    if (!archiveRes.ok) {
      if (archiveRes.status === 401 || archiveRes.status === 403) {
        return res.status(403).json({
          error: 'Access denied downloading archive. Provide a valid Personal Access Token for private repositories.',
        });
      }
      if (archiveRes.status === 404) {
        return res.status(404).json({ error: 'Repository or branch archive not found on GitHub.' });
      }
      return res.status(archiveRes.status).json({ error: `GitHub archive download failed (${archiveRes.status}).` });
    }

    const arrayBuf = await archiveRes.arrayBuffer();
    const buffer = Buffer.from(arrayBuf);
    const safeRepo = parsedRepo.repo.replace(/[^a-zA-Z0-9._-]/g, '_');
    const safeRef = (rawBranch || 'default').replace(/[^a-zA-Z0-9._-]/g, '_');

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${safeRepo}-${safeRef}.zip"`);
    res.setHeader('Content-Length', String(buffer.length));
    return res.send(buffer);
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to download repository archive',
    });
  }
});

// Shared helpers for AI Draft PR automation routes
const DRAFT_PR_BINARY_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.bmp', '.tiff',
  '.pdf', '.zip', '.tar', '.gz', '.7z', '.rar',
  '.woff', '.woff2', '.ttf', '.otf', '.eot',
  '.mp4', '.webm', '.mov', '.mp3', '.wav', '.ogg',
  '.exe', '.dll', '.so', '.dylib', '.bin', '.wasm', '.pyc', '.class', '.jar',
]);

function isSafeRepoFilePath(rawPath: string): boolean {
  const cleaned = rawPath.trim().replace(/^\/+/, '');
  if (!cleaned || cleaned.length > 500 || cleaned.includes('\0') || cleaned.includes('\\')) {
    return false;
  }
  const segments = cleaned.split('/');
  if (segments.some((seg) => seg === '' || seg === '.' || seg === '..')) {
    return false;
  }
  const fileName = segments[segments.length - 1] || cleaned;
  const dotIdx = fileName.lastIndexOf('.');
  const ext = dotIdx > 0 ? fileName.slice(dotIdx).toLowerCase() : '';
  return !DRAFT_PR_BINARY_EXTENSIONS.has(ext);
}

function isSafeGitBranchName(branch: string): boolean {
  const trimmed = branch.trim();
  if (!trimmed || trimmed.length > 120) return false;
  if (!/^[A-Za-z0-9._/-]+$/.test(trimmed)) return false;
  if (trimmed.startsWith('/') || trimmed.endsWith('/') || trimmed.startsWith('.') || trimmed.endsWith('.')) return false;
  if (trimmed.includes('..') || trimmed.includes('//') || trimmed.endsWith('.lock')) return false;
  return true;
}

function verifyGitHubCsrf(req: AuthedRequest): boolean {
  const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
  if (hasBearer) return true;
  const origin = req.headers.origin;
  const expectedHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
  const hasRequestedWith = req.headers['x-requested-with'] === 'XMLHttpRequest';
  let originMatches = false;
  if (typeof origin === 'string' && expectedHost) {
    try {
      originMatches = new URL(origin).host === expectedHost;
    } catch {
      originMatches = false;
    }
  }
  return originMatches || hasRequestedWith;
}

// 5h. AI Code Analysis & Draft PR Proposal Generator (analyzes up to 4 repo files and proposes edits + PR metadata)
app.post('/api/github/analyze-for-pr', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyGitHubCsrf(req)) {
      return res.status(403).json({ error: 'Cross-origin request blocked' });
    }

    const geminiApiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!geminiApiKey) {
      return res.status(503).json({
        error: 'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets to run AI PR analysis.',
      });
    }

    const repoUrl = typeof req.body?.repoUrl === 'string' ? req.body.repoUrl : '';
    const userPat = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const requestedBranch = typeof req.body?.branch === 'string' ? req.body.branch.trim() : '';
    const mode =
      req.body?.mode === 'feature'
        ? 'feature'
        : req.body?.mode === 'review_findings'
          ? 'review_findings'
          : 'issues';
    const goalPrompt = typeof req.body?.goalPrompt === 'string' ? req.body.goalPrompt.trim().slice(0, 3000) : '';
    const rawFilePaths: unknown[] = Array.isArray(req.body?.filePaths) ? req.body.filePaths : [];
    const reviewFindingsContext =
      typeof req.body?.reviewFindings === 'string' ? req.body.reviewFindings.trim().slice(0, 6000) : '';

    const parsedRepo = parseGitHubRepoInput(repoUrl);
    if (!parsedRepo) {
      return res.status(400).json({ error: 'Invalid GitHub repository URL.' });
    }

    if (requestedBranch && !isSafeGitBranchName(requestedBranch)) {
      return res.status(400).json({ error: 'Invalid branch name.' });
    }

    const uniqueFilePaths = Array.from(
      new Set(
        rawFilePaths
          .filter((p): p is string => typeof p === 'string')
          .map((p) => p.trim().replace(/^\/+/, ''))
          .filter((p) => isSafeRepoFilePath(p))
      )
    ).slice(0, 4);

    if (uniqueFilePaths.length === 0) {
      return res.status(400).json({ error: 'Select 1 to 4 text source files from the repository to analyze.' });
    }

    if (mode === 'feature' && goalPrompt.length < 6) {
      return res.status(400).json({ error: 'Describe the feature or enhancement you want the AI to implement.' });
    }

    const effectiveToken = userPat || (process.env.GITHUB_TOKEN || '').trim();
    const ghHeaders: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ChoyChat-GitHub-Intelligence',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    if (effectiveToken) {
      ghHeaders.Authorization = `Bearer ${effectiveToken}`;
    }

    const baseApi = `https://api.github.com/repos/${encodeURIComponent(parsedRepo.owner)}/${encodeURIComponent(parsedRepo.repo)}`;
    const queryRef = requestedBranch ? `?ref=${encodeURIComponent(requestedBranch)}` : '';

    const fetchedFiles: Array<{ path: string; content: string; sha: string }> = [];
    let totalChars = 0;
    const MAX_TOTAL_CHARS = 65_000;

    for (const filePath of uniqueFilePaths) {
      const encodedFilePath = filePath
        .split('/')
        .map((segment) => encodeURIComponent(segment))
        .join('/');
      const fileRes = await fetch(`${baseApi}/contents/${encodedFilePath}${queryRef}`, { headers: ghHeaders });
      const fileJson: any = await fileRes.json().catch(() => ({}));
      if (!fileRes.ok) {
        const ghMsg = typeof fileJson?.message === 'string' ? fileJson.message : 'GitHub API error';
        if (fileRes.status === 401) {
          return res.status(401).json({ error: 'GitHub rejected the Personal Access Token.' });
        }
        if (fileRes.status === 404) {
          return res.status(404).json({ error: `File not found on branch: ${filePath}` });
        }
        if (fileRes.status === 403 && ghMsg.toLowerCase().includes('rate limit')) {
          return res.status(403).json({
            error: 'GitHub API rate limit reached. Add a Personal Access Token to continue.',
          });
        }
        return res.status(fileRes.status).json({ error: `Failed to fetch ${filePath}: ${ghMsg}` });
      }
      if (Array.isArray(fileJson) || fileJson?.type !== 'file' || typeof fileJson.content !== 'string') {
        return res.status(400).json({ error: `Path is not a readable source file: ${filePath}` });
      }
      const fileSize = typeof fileJson.size === 'number' ? fileJson.size : 0;
      if (fileSize > 256 * 1024) {
        return res.status(400).json({ error: `File exceeds 256 KB limit for automated PR generation: ${filePath}` });
      }
      const rawBuffer =
        fileJson.encoding === 'base64'
          ? Buffer.from(fileJson.content.replace(/\s+/g, ''), 'base64')
          : Buffer.from(fileJson.content, 'utf8');
      if (rawBuffer.subarray(0, Math.min(rawBuffer.length, 4096)).includes(0)) {
        return res.status(400).json({ error: `Binary file cannot be edited in automated PR workflow: ${filePath}` });
      }
      const textContent = rawBuffer.toString('utf8');
      if (totalChars + textContent.length > MAX_TOTAL_CHARS) {
        return res.status(400).json({
          error: `Selected files exceed ${MAX_TOTAL_CHARS.toLocaleString()} characters combined. Select fewer or smaller files.`,
        });
      }
      totalChars += textContent.length;
      fetchedFiles.push({
        path: filePath,
        content: textContent,
        sha: typeof fileJson.sha === 'string' ? fileJson.sha : '',
      });
    }

    const fileBundlePrompt = fetchedFiles
      .map(
        (f) =>
          `=== FILE: ${f.path} ===\n\`\`\`\n${f.content}\n\`\`\``
      )
      .join('\n\n');

    const modeDirective =
      mode === 'feature'
        ? `MODE: FEATURE IMPLEMENTATION
Requested Feature:
${goalPrompt}
Implement this feature cleanly inside the provided files (and optionally propose at most 1 new helper file if truly required) while preserving existing behavior, types, imports, and code style.`
        : mode === 'review_findings'
          ? `MODE: RESOLVE CODE REVIEW FINDINGS
Address the verified security/performance findings below cleanly and conservatively without breaking existing behavior:
${reviewFindingsContext || goalPrompt || 'Fix the highest-priority bugs, security issues, and performance issues in the provided files.'}`
          : `MODE: AUTOMATED ISSUE DETECTION & FIX
Analyze the provided files for real bugs, security flaws, edge-case crashes, race conditions, or performance bottlenecks.${goalPrompt ? `\nAdditional Focus from Developer:\n${goalPrompt}` : ''}
Fix the highest-impact verified issues cleanly without rewriting unrelated working code.`;

    const systemInstruction = `You are a Staff Software Engineer preparing an automated GitHub Draft Pull Request.
${modeDirective}

STRICT RULES:
1. Return the COMPLETE, valid, ready-to-commit file contents for every modified or created file in "fileChanges". NEVER use placeholder comments like "// ... rest of file unchanged" or "... existing code ...".
2. Only include files in "fileChanges" that actually have concrete, meaningful changes.
3. Preserve existing formatting, imports, exports, and TypeScript/language validity.
4. Keep "branchSlug" lowercase kebab-case starting with "ai/" (e.g., "ai/fix-input-validation" or "ai/feat-rate-limit"), max 48 characters.
5. Write a clear, concise GitHub Markdown "prBody" with sections: ## Summary, ## Issues / Feature Scope, ## Key Changes, and ## Verification Checklist.`;

    const response = await getGeminiClient().models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Repository: ${parsedRepo.owner}/${parsedRepo.repo}\nBase Branch: ${requestedBranch || 'default'}\n\n${fileBundlePrompt}`,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            branchSlug: {
              type: Type.STRING,
              description: 'Lowercase kebab-case git branch name starting with ai/',
            },
            prTitle: {
              type: Type.STRING,
              description: 'Conventional Pull Request title under 80 characters',
            },
            prSummary: {
              type: Type.STRING,
              description: '2-3 sentence overview of the analysis and proposed PR',
            },
            prBody: {
              type: Type.STRING,
              description: 'Markdown pull request description',
            },
            commitMessage: {
              type: Type.STRING,
              description: 'Single-line conventional git commit message',
            },
            identifiedIssues: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  severity: {
                    type: Type.STRING,
                    description: 'One of: critical, high, medium, low, feature',
                  },
                  filePath: { type: Type.STRING },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                },
                required: ['severity', 'filePath', 'title', 'description'],
              },
            },
            fileChanges: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  path: { type: Type.STRING },
                  action: {
                    type: Type.STRING,
                    description: 'Either "update" or "create"',
                  },
                  changeSummary: { type: Type.STRING },
                  newContent: {
                    type: Type.STRING,
                    description: 'Complete updated file content with zero omissions',
                  },
                },
                required: ['path', 'action', 'changeSummary', 'newContent'],
              },
            },
          },
          required: ['branchSlug', 'prTitle', 'prSummary', 'prBody', 'commitMessage', 'identifiedIssues', 'fileChanges'],
        },
      },
    });

    const rawText = (response.text ?? '{}').trim();
    const parsed = JSON.parse(rawText);

    const originalMap = new Map(fetchedFiles.map((f) => [f.path, f.content]));

    const rawSlug = typeof parsed?.branchSlug === 'string' ? parsed.branchSlug.toLowerCase() : 'ai/automated-update';
    const cleanedSlugBody = rawSlug
      .replace(/^ai\//, '')
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 44);
    const branchSlug = `ai/${cleanedSlugBody || 'automated-update'}`;

    const sanitizedChanges = (Array.isArray(parsed?.fileChanges) ? parsed.fileChanges : [])
      .filter((item: any) => item && typeof item.path === 'string' && typeof item.newContent === 'string')
      .map((item: any) => {
        const cleanPath = item.path.trim().replace(/^\/+/, '');
        return {
          path: cleanPath,
          action: originalMap.has(cleanPath) ? ('update' as const) : ('create' as const),
          changeSummary: typeof item.changeSummary === 'string' ? item.changeSummary.trim() : 'Automated update',
          originalContent: originalMap.get(cleanPath) ?? '',
          newContent: item.newContent,
        };
      })
      .filter((item: any) => isSafeRepoFilePath(item.path) && item.newContent !== item.originalContent)
      .slice(0, 5)
      .map((item: any) => {
        const oldLines = item.originalContent ? item.originalContent.split(/\r?\n/) : [];
        const newLines = item.newContent ? item.newContent.split(/\r?\n/) : [];
        const oldSet = new Map<string, number>();
        for (const l of oldLines) oldSet.set(l, (oldSet.get(l) || 0) + 1);
        let additions = 0;
        for (const l of newLines) {
          const count = oldSet.get(l) || 0;
          if (count > 0) {
            oldSet.set(l, count - 1);
          } else {
            additions += 1;
          }
        }
        let deletions = 0;
        for (const rem of oldSet.values()) deletions += rem;
        return {
          ...item,
          additions,
          deletions,
        };
      });

    const identifiedIssues = (Array.isArray(parsed?.identifiedIssues) ? parsed.identifiedIssues : [])
      .filter((it: any) => it && typeof it.title === 'string')
      .slice(0, 12)
      .map((it: any) => ({
        severity: ['critical', 'high', 'medium', 'low', 'feature'].includes(String(it.severity).toLowerCase())
          ? String(it.severity).toLowerCase()
          : 'medium',
        filePath: typeof it.filePath === 'string' ? it.filePath : uniqueFilePaths[0],
        title: String(it.title).slice(0, 140),
        description: typeof it.description === 'string' ? it.description.slice(0, 400) : '',
      }));

    return res.json({
      ok: true,
      repoFullName: `${parsedRepo.owner}/${parsedRepo.repo}`,
      baseBranch: requestedBranch || 'main',
      mode,
      model: 'gemini-4-hydrogen',
      generatedAt: new Date().toISOString(),
      branchSlug,
      prTitle: typeof parsed?.prTitle === 'string' && parsed.prTitle.trim() ? parsed.prTitle.trim().slice(0, 120) : 'chore: automated AI code improvements',
      prSummary: typeof parsed?.prSummary === 'string' ? parsed.prSummary.trim() : '',
      prBody: typeof parsed?.prBody === 'string' ? parsed.prBody.trim() : '',
      commitMessage:
        typeof parsed?.commitMessage === 'string' && parsed.commitMessage.trim()
          ? parsed.commitMessage.trim().slice(0, 120)
          : 'chore: apply AI-generated code improvements',
      identifiedIssues,
      fileChanges: sanitizedChanges,
    });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to analyze repository files for Draft PR',
    });
  }
});

// 5i. Create Branch, Commit AI Changes, and Open a Draft Pull Request on GitHub
app.post('/api/github/create-draft-pr', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyGitHubCsrf(req)) {
      return res.status(403).json({ error: 'Cross-origin request blocked' });
    }

    const repoUrl = typeof req.body?.repoUrl === 'string' ? req.body.repoUrl : '';
    const userPat = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const requestedBaseBranch = typeof req.body?.baseBranch === 'string' ? req.body.baseBranch.trim() : '';
    const requestedBranchName = typeof req.body?.branchName === 'string' ? req.body.branchName.trim() : '';
    const prTitle = typeof req.body?.prTitle === 'string' ? req.body.prTitle.trim().slice(0, 140) : '';
    const prBody = typeof req.body?.prBody === 'string' ? req.body.prBody.trim().slice(0, 15000) : '';
    const commitMessage =
      typeof req.body?.commitMessage === 'string' && req.body.commitMessage.trim()
        ? req.body.commitMessage.trim().slice(0, 160)
        : prTitle || 'chore: automated AI changes';
    const isDraft = req.body?.draft !== false;
    const rawFileChanges: unknown[] = Array.isArray(req.body?.fileChanges) ? req.body.fileChanges : [];

    const parsedRepo = parseGitHubRepoInput(repoUrl);
    if (!parsedRepo) {
      return res.status(400).json({ error: 'Invalid GitHub repository URL.' });
    }

    if (!prTitle) {
      return res.status(400).json({ error: 'Pull request title is required.' });
    }

    if (requestedBaseBranch && !isSafeGitBranchName(requestedBaseBranch)) {
      return res.status(400).json({ error: 'Invalid base branch name.' });
    }

    const effectiveToken = userPat || (process.env.GITHUB_TOKEN || '').trim();
    if (!effectiveToken) {
      return res.status(401).json({
        error: 'A GitHub Personal Access Token with Contents (read/write) and Pull Requests (write) access is required to create a Draft PR.',
      });
    }

    const fileChanges = rawFileChanges
      .filter(
        (f): f is { path: string; newContent: string } =>
          Boolean(f && typeof f === 'object' && typeof (f as any).path === 'string' && typeof (f as any).newContent === 'string')
      )
      .map((f) => ({
        path: f.path.trim().replace(/^\/+/, ''),
        newContent: f.newContent,
      }))
      .filter((f) => isSafeRepoFilePath(f.path) && f.newContent.length <= 350_000)
      .slice(0, 6);

    if (fileChanges.length === 0) {
      return res.status(400).json({ error: 'At least one valid file change is required to create a Draft PR.' });
    }

    const ghHeaders: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${effectiveToken}`,
      'User-Agent': 'ChoyChat-GitHub-Intelligence',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
    };

    const baseApi = `https://api.github.com/repos/${encodeURIComponent(parsedRepo.owner)}/${encodeURIComponent(parsedRepo.repo)}`;

    // 1. Resolve base branch and check repo info
    let baseBranch = requestedBaseBranch;
    if (!baseBranch) {
      const repoRes = await fetch(baseApi, { headers: ghHeaders });
      const repoJson: any = await repoRes.json().catch(() => ({}));
      if (!repoRes.ok) {
        return res.status(repoRes.status).json({
          error: typeof repoJson?.message === 'string' ? repoJson.message : 'Unable to access repository metadata on GitHub.',
        });
      }
      baseBranch = typeof repoJson?.default_branch === 'string' ? repoJson.default_branch : 'main';
    }

    // 2. Get base branch tip SHA
    const encodedBaseRef = baseBranch.split('/').map(encodeURIComponent).join('/');
    const baseRefRes = await fetch(`${baseApi}/git/ref/heads/${encodedBaseRef}`, { headers: ghHeaders });
    const baseRefJson: any = await baseRefRes.json().catch(() => ({}));
    if (!baseRefRes.ok || typeof baseRefJson?.object?.sha !== 'string') {
      const ghMsg = typeof baseRefJson?.message === 'string' ? baseRefJson.message : 'Base branch not found';
      return res.status(baseRefRes.status === 404 ? 404 : 400).json({
        error: `Could not resolve base branch "${baseBranch}": ${ghMsg}`,
      });
    }
    const baseSha: string = baseRefJson.object.sha;

    // 3. Create unique feature branch from base SHA
    let candidateBranch = requestedBranchName
      .toLowerCase()
      .replace(/[^a-z0-9/_-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^\/+|\/+$/g, '')
      .slice(0, 64);
    if (!candidateBranch || !isSafeGitBranchName(candidateBranch) || candidateBranch === baseBranch) {
      candidateBranch = `ai/draft-pr-${Date.now().toString(36)}`;
    }

    let createdBranchName = candidateBranch;
    let createRefRes = await fetch(`${baseApi}/git/refs`, {
      method: 'POST',
      headers: ghHeaders,
      body: JSON.stringify({
        ref: `refs/heads/${createdBranchName}`,
        sha: baseSha,
      }),
    });
    let createRefJson: any = await createRefRes.json().catch(() => ({}));

    // Retry once with unique suffix if branch already exists (HTTP 422 Reference already exists)
    if (createRefRes.status === 422) {
      createdBranchName = `${candidateBranch.slice(0, 52)}-${Date.now().toString(36).slice(-4)}`;
      createRefRes = await fetch(`${baseApi}/git/refs`, {
        method: 'POST',
        headers: ghHeaders,
        body: JSON.stringify({
          ref: `refs/heads/${createdBranchName}`,
          sha: baseSha,
        }),
      });
      createRefJson = await createRefRes.json().catch(() => ({}));
    }

    if (!createRefRes.ok) {
      const ghMsg = typeof createRefJson?.message === 'string' ? createRefJson.message : 'GitHub refused branch creation';
      if (createRefRes.status === 401 || createRefRes.status === 403) {
        return res.status(403).json({
          error: 'GitHub denied creating a branch. Ensure your Personal Access Token has "repo" (or fine-grained Contents: Read & Write + Pull requests: Read & Write) permission.',
        });
      }
      return res.status(createRefRes.status).json({ error: `Branch creation failed: ${ghMsg}` });
    }

    // 4. Commit each file change to the newly created branch
    const committedFiles: Array<{ path: string; commitSha: string }> = [];
    for (const change of fileChanges) {
      const encodedPath = change.path.split('/').map(encodeURIComponent).join('/');
      let existingSha: string | undefined;
      const existingRes = await fetch(
        `${baseApi}/contents/${encodedPath}?ref=${encodeURIComponent(createdBranchName)}`,
        { headers: ghHeaders }
      );
      if (existingRes.ok) {
        const existingJson: any = await existingRes.json().catch(() => ({}));
        if (!Array.isArray(existingJson) && typeof existingJson?.sha === 'string') {
          existingSha = existingJson.sha;
        }
      }

      const putBody: Record<string, unknown> = {
        message: `${commitMessage} (${change.path})`,
        content: Buffer.from(change.newContent, 'utf8').toString('base64'),
        branch: createdBranchName,
      };
      if (existingSha) {
        putBody.sha = existingSha;
      }

      const putRes = await fetch(`${baseApi}/contents/${encodedPath}`, {
        method: 'PUT',
        headers: ghHeaders,
        body: JSON.stringify(putBody),
      });
      const putJson: any = await putRes.json().catch(() => ({}));
      if (!putRes.ok) {
        const ghMsg = typeof putJson?.message === 'string' ? putJson.message : 'Commit failed';
        return res.status(putRes.status).json({
          error: `Failed to commit ${change.path} on branch ${createdBranchName}: ${ghMsg}`,
        });
      }
      committedFiles.push({
        path: change.path,
        commitSha: typeof putJson?.commit?.sha === 'string' ? putJson.commit.sha : '',
      });
    }

    // 5. Open the Draft Pull Request
    const prRes = await fetch(`${baseApi}/pulls`, {
      method: 'POST',
      headers: ghHeaders,
      body: JSON.stringify({
        title: prTitle,
        head: createdBranchName,
        base: baseBranch,
        body: prBody || 'Automated Draft Pull Request generated via AI Code Analysis.',
        draft: isDraft,
      }),
    });
    const prJson: any = await prRes.json().catch(() => ({}));
    if (!prRes.ok) {
      const ghMsg = typeof prJson?.message === 'string' ? prJson.message : 'Pull Request creation failed';
      return res.status(prRes.status).json({
        error: `Branch "${createdBranchName}" was committed, but opening the Draft PR failed: ${ghMsg}`,
        branchName: createdBranchName,
      });
    }

    return res.json({
      ok: true,
      success: true,
      prNumber: Number(prJson?.number) || 0,
      prUrl:
        safeGitHubExternalUrl(prJson?.html_url) ||
        `https://github.com/${parsedRepo.owner}/${parsedRepo.repo}/pulls`,
      branchName: createdBranchName,
      baseBranch,
      draft: Boolean(prJson?.draft ?? isDraft),
      committedFiles,
    });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to create Draft Pull Request on GitHub',
    });
  }
});

// 5j. List open Pull Requests (including Draft PRs) for the linked repository
app.post('/api/github/draft-prs', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyGitHubCsrf(req)) {
      return res.status(403).json({ error: 'Cross-origin request blocked' });
    }

    const repoUrl = typeof req.body?.repoUrl === 'string' ? req.body.repoUrl : '';
    const userPat = typeof req.body?.token === 'string' ? req.body.token.trim() : '';

    const parsedRepo = parseGitHubRepoInput(repoUrl);
    if (!parsedRepo) {
      return res.status(400).json({ error: 'Invalid GitHub repository URL.' });
    }

    const effectiveToken = userPat || (process.env.GITHUB_TOKEN || '').trim();
    const ghHeaders: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ChoyChat-GitHub-Intelligence',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    if (effectiveToken) {
      ghHeaders.Authorization = `Bearer ${effectiveToken}`;
    }

    const baseApi = `https://api.github.com/repos/${encodeURIComponent(parsedRepo.owner)}/${encodeURIComponent(parsedRepo.repo)}`;
    const prsRes = await fetch(`${baseApi}/pulls?state=open&sort=updated&direction=desc&per_page=20`, {
      headers: ghHeaders,
    });
    const prsJson: any = await prsRes.json().catch(() => []);
    if (!prsRes.ok) {
      const ghMsg = typeof prsJson?.message === 'string' ? prsJson.message : 'Failed to fetch pull requests';
      return res.status(prsRes.status).json({ error: ghMsg });
    }

    const pulls = (Array.isArray(prsJson) ? prsJson : []).map((pr: any) => ({
      number: Number(pr?.number) || 0,
      title: typeof pr?.title === 'string' ? pr.title : 'Untitled PR',
      draft: Boolean(pr?.draft),
      headBranch: typeof pr?.head?.ref === 'string' ? pr.head.ref : '',
      baseBranch: typeof pr?.base?.ref === 'string' ? pr.base.ref : '',
      htmlUrl:
        safeGitHubExternalUrl(pr?.html_url) ||
        `https://github.com/${parsedRepo.owner}/${parsedRepo.repo}/pulls`,
      createdAt: typeof pr?.created_at === 'string' ? pr.created_at : null,
      updatedAt: typeof pr?.updated_at === 'string' ? pr.updated_at : null,
      userLogin: typeof pr?.user?.login === 'string' ? pr.user.login : 'unknown',
    }));

    return res.json({ ok: true, pulls });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load pull requests',
    });
  }
});

// 5k. List open GitHub Issues (excluding PRs) for automated Issue-to-Draft-PR workflows
app.post('/api/github/issues', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyGitHubCsrf(req)) {
      return res.status(403).json({ error: 'Cross-origin request blocked' });
    }

    const repoUrl = typeof req.body?.repoUrl === 'string' ? req.body.repoUrl : '';
    const userPat = typeof req.body?.token === 'string' ? req.body.token.trim() : '';

    const parsedRepo = parseGitHubRepoInput(repoUrl);
    if (!parsedRepo) {
      return res.status(400).json({ error: 'Invalid GitHub repository URL.' });
    }

    const effectiveToken = userPat || (process.env.GITHUB_TOKEN || '').trim();
    const ghHeaders: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ChoyChat-GitHub-Intelligence',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    if (effectiveToken) {
      ghHeaders.Authorization = `Bearer ${effectiveToken}`;
    }

    const baseApi = `https://api.github.com/repos/${encodeURIComponent(parsedRepo.owner)}/${encodeURIComponent(parsedRepo.repo)}`;
    const issuesRes = await fetch(`${baseApi}/issues?state=open&sort=updated&direction=desc&per_page=30`, {
      headers: ghHeaders,
    });
    const issuesJson: any = await issuesRes.json().catch(() => []);
    if (!issuesRes.ok) {
      const ghMsg = typeof issuesJson?.message === 'string' ? issuesJson.message : 'Failed to fetch repository issues';
      return res.status(issuesRes.status).json({ error: ghMsg });
    }

    const issues = (Array.isArray(issuesJson) ? issuesJson : [])
      .filter((item: any) => !item?.pull_request)
      .slice(0, 20)
      .map((item: any) => ({
        number: Number(item?.number) || 0,
        title: typeof item?.title === 'string' ? item.title : 'Untitled issue',
        body: typeof item?.body === 'string' ? item.body.slice(0, 4000) : '',
        labels: Array.isArray(item?.labels)
          ? item.labels
              .map((l: any) => (typeof l === 'string' ? l : typeof l?.name === 'string' ? l.name : ''))
              .filter(Boolean)
              .slice(0, 8)
          : [],
        htmlUrl:
          safeGitHubExternalUrl(item?.html_url) ||
          `https://github.com/${parsedRepo.owner}/${parsedRepo.repo}/issues`,
        updatedAt: typeof item?.updated_at === 'string' ? item.updated_at : null,
        userLogin: typeof item?.user?.login === 'string' ? item.user.login : 'unknown',
        comments: Number(item?.comments) || 0,
      }));

    return res.json({ ok: true, issues });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load repository issues',
    });
  }
});

// 5l. AI auto-selects the 1-4 most relevant repository files for an issue or feature prompt
app.post('/api/github/suggest-files', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyGitHubCsrf(req)) {
      return res.status(403).json({ error: 'Cross-origin request blocked' });
    }

    const goalPrompt = typeof req.body?.goalPrompt === 'string' ? req.body.goalPrompt.trim().slice(0, 4000) : '';
    const issueTitle = typeof req.body?.issueTitle === 'string' ? req.body.issueTitle.trim().slice(0, 300) : '';
    const issueBody = typeof req.body?.issueBody === 'string' ? req.body.issueBody.trim().slice(0, 3000) : '';
    const rawFiles: unknown[] = Array.isArray(req.body?.availableFiles) ? req.body.availableFiles : [];

    const validFiles = Array.from(
      new Set(
        rawFiles
          .map((f) => (typeof f === 'string' ? f.trim().replace(/^\/+/, '') : ''))
          .filter((p) => isSafeRepoFilePath(p))
      )
    ).slice(0, 350);

    if (validFiles.length === 0) {
      return res.status(400).json({ error: 'No repository files available for matching.' });
    }

    const taskDescription = [issueTitle, issueBody, goalPrompt].filter(Boolean).join('\n\n').trim();
    if (taskDescription.length < 4) {
      return res.status(400).json({ error: 'Provide an issue or task description so the AI can choose relevant files.' });
    }

    const ai = getGeminiClient();
    const prompt = [
      'You are a senior software engineer triaging a GitHub repository task.',
      'Select between 1 and 4 files from the EXACT repository file list below that are most likely to need changes to resolve the issue or implement the requested feature.',
      'Only return paths that appear verbatim in the list.',
      '',
      '=== TASK / ISSUE ===',
      taskDescription,
      '',
      '=== REPOSITORY FILES ===',
      validFiles.join('\n'),
    ].join('\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            selectedFiles: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  path: { type: Type.STRING },
                  reason: { type: Type.STRING },
                },
                required: ['path', 'reason'],
              },
            },
          },
          required: ['selectedFiles'],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    const validSet = new Set(validFiles);
    const suggestions = (Array.isArray(parsed?.selectedFiles) ? parsed.selectedFiles : [])
      .map((item: any) => ({
        path: typeof item?.path === 'string' ? item.path.trim().replace(/^\/+/, '') : '',
        reason: typeof item?.reason === 'string' ? item.reason.trim().slice(0, 220) : '',
      }))
      .filter((item: { path: string; reason: string }) => validSet.has(item.path))
      .slice(0, 4);

    return res.json({
      ok: true,
      suggestions,
      selectedPaths: suggestions.map((s: { path: string }) => s.path),
    });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to suggest relevant repository files',
    });
  }
});

// 5m. Manage Pull Request status directly (Mark Draft Ready for Review or Close PR)
app.post('/api/github/pr-action', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyGitHubCsrf(req)) {
      return res.status(403).json({ error: 'Cross-origin request blocked' });
    }

    const repoUrl = typeof req.body?.repoUrl === 'string' ? req.body.repoUrl : '';
    const userPat = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const prNumber = Number(req.body?.prNumber);
    const action = req.body?.action === 'ready_for_review' || req.body?.action === 'close' ? req.body.action : null;

    const parsedRepo = parseGitHubRepoInput(repoUrl);
    if (!parsedRepo) {
      return res.status(400).json({ error: 'Invalid GitHub repository URL.' });
    }
    if (!Number.isInteger(prNumber) || prNumber <= 0) {
      return res.status(400).json({ error: 'Invalid pull request number.' });
    }
    if (!action) {
      return res.status(400).json({ error: 'Unsupported PR action.' });
    }

    const effectiveToken = userPat || (process.env.GITHUB_TOKEN || '').trim();
    if (!effectiveToken) {
      return res.status(400).json({
        error: 'A GitHub Personal Access Token with Pull Requests write permission is required for this action.',
      });
    }

    const ghHeaders: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${effectiveToken}`,
      'User-Agent': 'ChoyChat-GitHub-Intelligence',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
    };

    const baseApi = `https://api.github.com/repos/${encodeURIComponent(parsedRepo.owner)}/${encodeURIComponent(parsedRepo.repo)}`;

    if (action === 'close') {
      const closeRes = await fetch(`${baseApi}/pulls/${prNumber}`, {
        method: 'PATCH',
        headers: ghHeaders,
        body: JSON.stringify({ state: 'closed' }),
      });
      const closeJson: any = await closeRes.json().catch(() => ({}));
      if (!closeRes.ok) {
        return res.status(closeRes.status).json({
          error: typeof closeJson?.message === 'string' ? closeJson.message : 'Failed to close pull request',
        });
      }
      return res.json({ ok: true, prNumber, action, state: 'closed' });
    }

    // Fetch PR server-side to obtain authoritative node_id scoped strictly to parsedRepo
    const prLookupRes = await fetch(`${baseApi}/pulls/${prNumber}`, { headers: ghHeaders });
    const prLookupJson: any = await prLookupRes.json().catch(() => ({}));
    if (!prLookupRes.ok || typeof prLookupJson?.node_id !== 'string') {
      return res.status(prLookupRes.ok ? 404 : prLookupRes.status).json({
        error: typeof prLookupJson?.message === 'string' ? prLookupJson.message : 'Unable to locate pull request',
      });
    }

    const gqlRes = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${effectiveToken}`,
        'User-Agent': 'ChoyChat-GitHub-Intelligence',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query:
          'mutation($pullRequestId: ID!) { markPullRequestReadyForReview(input: { pullRequestId: $pullRequestId }) { pullRequest { number isDraft } } }',
        variables: { pullRequestId: prLookupJson.node_id },
      }),
    });
    const gqlJson: any = await gqlRes.json().catch(() => ({}));
    if (!gqlRes.ok || (Array.isArray(gqlJson?.errors) && gqlJson.errors.length > 0)) {
      const msg =
        gqlJson?.errors?.[0]?.message ||
        gqlJson?.message ||
        'Failed to mark draft pull request ready for review';
      return res.status(400).json({ error: msg });
    }

    return res.json({
      ok: true,
      prNumber,
      action,
      draft: Boolean(gqlJson?.data?.markPullRequestReadyForReview?.pullRequest?.isDraft),
    });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to update pull request status',
    });
  }
});

// Marketplace Endpoints (Food, Groceries, Medicines, Appliances)
app.get('/api/marketplace/items', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const items = await store.listMarketplaceItems();
    return res.json({ ok: true, items });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load marketplace items' });
  }
});

function calcMarketplaceDeliveryFee(distanceKm: number): number {
  if (distanceKm <= 2) return 25;
  if (distanceKm <= 5) return 40;
  if (distanceKm <= 8) return 65;
  return 90;
}

app.get('/api/marketplace/orders', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const orders = await store.listMarketplaceOrders();
    const user = req.choyUser!;
    const filtered =
      user.role === 'admin'
        ? orders
        : orders.filter((o) => o.userId === user.id || o.sellerUserId === user.id);
    return res.json({ ok: true, orders: filtered });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load orders' });
  }
});

app.post('/api/marketplace/orders/status', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const orderId = typeof req.body?.orderId === 'string' ? req.body.orderId.trim() : '';
    const nextStatus = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
    const allowedStatuses = ['pending', 'preparing', 'out_for_delivery', 'completed', 'cancelled'] as const;
    if (!orderId || !allowedStatuses.includes(nextStatus as (typeof allowedStatuses)[number])) {
      return res.status(400).json({ error: 'Invalid order ID or status.' });
    }
    const orders = await store.listMarketplaceOrders();
    const existing = orders.find((o) => o.id === orderId);
    if (!existing) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    const isSellerOwner = Boolean(existing.sellerUserId && existing.sellerUserId === user.id);
    if (user.role !== 'admin' && !isSellerOwner) {
      return res.status(403).json({ error: 'Only Admin or this order’s Seller can update order status.' });
    }
    if (
      user.role !== 'admin' &&
      isSellerOwner &&
      nextStatus === 'completed' &&
      existing.escrowStatus === 'held'
    ) {
      return res.status(403).json({
        error: 'Escrow protection active: Buyer must tap "Order Received" to mark complete and release funds.',
      });
    }

    const riderName =
      typeof req.body?.riderName === 'string' && req.body.riderName.trim()
        ? req.body.riderName.trim().slice(0, 80)
        : existing.riderName || (nextStatus === 'out_for_delivery' ? 'Kuya Marco (Choy Rider)' : undefined);
    const riderPhone =
      typeof req.body?.riderPhone === 'string' && req.body.riderPhone.trim()
        ? req.body.riderPhone.trim().slice(0, 32)
        : existing.riderPhone;
    const riderNote =
      typeof req.body?.riderNote === 'string' && req.body.riderNote.trim()
        ? req.body.riderNote.trim().slice(0, 180)
        : existing.riderNote;
    const rawEta = req.body?.etaMinutes !== undefined ? Number(req.body.etaMinutes) : undefined;
    const defaultEta =
      nextStatus === 'pending' ? 28 : nextStatus === 'preparing' ? 20 : nextStatus === 'out_for_delivery' ? 10 : 0;
    const etaMinutes =
      rawEta !== undefined && Number.isFinite(rawEta)
        ? Math.max(0, Math.min(240, Math.round(rawEta)))
        : nextStatus === 'completed' || nextStatus === 'cancelled'
        ? 0
        : existing.etaMinutes ?? defaultEta;

    let nextEscrowStatus = existing.escrowStatus;
    const now = new Date().toISOString();
    if (nextStatus === 'cancelled' && existing.escrowStatus === 'held' && existing.status !== 'cancelled') {
      const programsCfg = await store.getChoyProgramsConfig();
      const rate = programsCfg.choyWallet?.conversionRate || 10;
      const refundAmount =
        existing.paymentMethod === 'choy_wallet'
          ? Math.round(existing.totalAmount * rate * 100) / 100
          : existing.totalAmount;
      await runWithLock(`user:${existing.userId}`, async () => {
        const bDash = await store.getUserDashboard(existing.userId);
        if (existing.paymentMethod === 'choy_wallet') {
          bDash.choyWalletBalance = Math.round((bDash.choyWalletBalance + refundAmount) * 100) / 100;
        } else {
          bDash.walletBalance = Math.round((bDash.walletBalance + refundAmount) * 100) / 100;
        }
        bDash.transactions = [
          {
            id: `tx_escr_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
            walletType: existing.paymentMethod,
            kind: 'topup' as const,
            amount: refundAmount,
            note: `Escrow Refund: Cancelled Order #${existing.id.slice(-6)}`,
            createdAt: now,
          },
          ...(bDash.transactions || []),
        ].slice(0, 60);
        await store.saveUserDashboard(bDash);
      });
      nextEscrowStatus = 'refunded';
    }

    const updatedOrders = await store.saveMarketplaceOrder({
      ...existing,
      status: nextStatus as (typeof allowedStatuses)[number],
      escrowStatus: nextEscrowStatus,
      riderName,
      riderPhone,
      riderNote,
      etaMinutes,
      statusUpdatedAt: now,
    });
    const statusLabels: Record<string, string> = {
      pending: 'Order Placed',
      preparing: 'Preparing / Packing',
      out_for_delivery: 'Out for Delivery',
      completed: 'Delivered / Completed',
      cancelled: nextEscrowStatus === 'refunded' ? 'Cancelled & Escrow Refunded' : 'Cancelled',
    };
    void store.addUserNotification(existing.userId, {
      title: `Order #${existing.id.slice(-6)}: ${statusLabels[nextStatus] || nextStatus}`,
      message: `${existing.items.map((i) => `${i.quantity}x ${i.title}`).join(', ')}${riderName ? ` · Rider: ${riderName}` : ''}`,
      category: 'order',
      linkTab: 'marketplace',
      linkOrderId: existing.id,
    });
    const visibleOrders =
      user.role === 'admin'
        ? updatedOrders
        : updatedOrders.filter((o) => o.userId === user.id || o.sellerUserId === user.id);
    broadcastSync('marketplace');
    broadcastSync('users');
    return res.json({ ok: true, orders: visibleOrders });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update order status' });
  }
});

app.post('/api/marketplace/orders/confirm-receipt', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const orderId = typeof req.body?.orderId === 'string' ? req.body.orderId.trim() : '';
    if (!orderId) {
      return res.status(400).json({ error: 'Order ID is required.' });
    }
    const outcome = await runWithLock(`escrow:${orderId}`, async () => {
      const orders = await store.listMarketplaceOrders();
      const target = orders.find((o) => o.id === orderId);
      if (!target) {
        return { error: 'Order not found.', status: 404 as const };
      }
      if (target.userId !== user.id && user.role !== 'admin') {
        return { error: 'Only the Buyer can confirm delivery receipt.', status: 403 as const };
      }
      if (target.status === 'cancelled') {
        return { error: 'Cancelled orders cannot be confirmed.', status: 400 as const };
      }
      if (target.escrowStatus !== 'held' || !target.sellerUserId) {
        const updatedOrders = await store.saveMarketplaceOrder({
          ...target,
          status: 'completed',
          buyerConfirmedAt: new Date().toISOString(),
          etaMinutes: 0,
          statusUpdatedAt: new Date().toISOString(),
        });
        return { ok: true as const, releasedAmount: 0, orders: updatedOrders, target };
      }

      const escrowGross = Number(target.escrowAmount ?? target.totalAmount);
      const sellerPayout = Math.max(0, Math.round(escrowGross * 0.95 * 100) / 100);
      const now = new Date().toISOString();

      await runWithLock(`user:${target.sellerUserId}`, async () => {
        const sellerDash = await store.getUserDashboard(target.sellerUserId!);
        if (target.paymentMethod === 'choy_wallet') {
          sellerDash.choyWalletBalance = Math.round((sellerDash.choyWalletBalance + sellerPayout) * 100) / 100;
        } else {
          sellerDash.walletBalance = Math.round((sellerDash.walletBalance + sellerPayout) * 100) / 100;
        }
        sellerDash.transactions = [
          {
            id: `tx_escp_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
            walletType: target.paymentMethod,
            kind: 'transfer_in' as const,
            amount: sellerPayout,
            note: `Escrow Released (95%): Order #${target.id.slice(-6)} confirmed by ${target.userName}`,
            counterparty: target.userName,
            createdAt: now,
          },
          ...(sellerDash.transactions || []),
        ].slice(0, 60);
        await store.saveUserDashboard(sellerDash);
      });

      const updatedOrders = await store.saveMarketplaceOrder({
        ...target,
        status: 'completed',
        escrowStatus: 'released',
        buyerConfirmedAt: now,
        etaMinutes: 0,
        statusUpdatedAt: now,
      });

      void store.addUserNotification(target.sellerUserId, {
        title: 'Escrow Released!',
        message: `${user.name} confirmed receipt of Order #${target.id.slice(-6)}. ${
          target.paymentMethod === 'choy_wallet'
            ? `${sellerPayout.toLocaleString()} CHOY`
            : `₱${sellerPayout.toFixed(2)}`
        } has been credited to your wallet.`,
        category: 'order',
        linkTab: 'marketplace',
        linkOrderId: target.id,
      });

      return { ok: true as const, releasedAmount: sellerPayout, orders: updatedOrders, target };
    });

    if ('error' in outcome) {
      return res.status(outcome.status ?? 400).json({ error: outcome.error });
    }
    const visibleOrders =
      user.role === 'admin'
        ? outcome.orders
        : outcome.orders.filter((o) => o.userId === user.id || o.sellerUserId === user.id);
    broadcastSync('marketplace');
    broadcastSync('users');
    return res.json({
      ok: true,
      releasedAmount: outcome.releasedAmount,
      orders: visibleOrders,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to confirm receipt' });
  }
});

app.post('/api/marketplace/checkout', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const now = new Date().toISOString();
    const dash = await store.getUserDashboard(user.id);
    if (user.role !== 'admin' && dash.kycStatus !== 'approved') {
      return res.status(403).json({
        error:
          dash.kycStatus === 'pending'
            ? 'Your Profile Verification is still pending Admin approval. You can place orders once Admin approves it.'
            : 'Please complete your Profile Verification (Complete Name, Address, Age, Sex & 1 Valid ID) in the Profile tab and wait for Admin approval before placing orders.',
      });
    }
    const paymentMethod = req.body?.paymentMethod === 'choy_wallet' ? 'choy_wallet' : 'wallet';
    const cartItems = Array.isArray(req.body?.items) ? req.body.items : [];
    if (cartItems.length === 0) {
      return res.status(400).json({ error: 'Shopping cart is empty.' });
    }

    const customerName = typeof req.body?.customerName === 'string' ? req.body.customerName.trim().slice(0, 100) : '';
    const customerPhone = typeof req.body?.customerPhone === 'string' ? req.body.customerPhone.trim().slice(0, 40) : '';
    const deliveryAddress = typeof req.body?.deliveryAddress === 'string' ? req.body.deliveryAddress.trim().slice(0, 250) : '';
    const deliveryNotes = typeof req.body?.deliveryNotes === 'string' ? req.body.deliveryNotes.trim().slice(0, 300) : '';

    if (!customerName || !customerPhone || !deliveryAddress) {
      return res.status(400).json({ error: 'Please fill in Full Name, Contact Number, and Delivery Address.' });
    }

    const marketItems = await store.listMarketplaceItems();
    let subtotalCost = 0;
    const orderItems: Array<{
      itemId: string;
      title: string;
      category: 'food' | 'groceries' | 'medicines' | 'appliances';
      price: number;
      quantity: number;
      imageUrl?: string;
    }> = [];
    const itemsToUpdate: Array<{ item: (typeof marketItems)[number]; qty: number }> = [];
    const p2pSellers = new Set<string>();
    let p2pSellerName = '';
    let hasStoreAdminItems = false;

    for (const ci of cartItems) {
      const itemId = String(ci.itemId || ci.id || '');
      const qty = Math.max(1, Math.floor(Number(ci.quantity) || 1));
      const mItem = marketItems.find((i) => i.id === itemId);
      if (!mItem) {
        return res.status(400).json({ error: 'Item not found or unavailable.' });
      }
      if (mItem.isMemberListing && mItem.sellerUserId === user.id) {
        return res.status(400).json({ error: `You cannot buy your own P2P listing (${mItem.title}).` });
      }
      if (mItem.isMemberListing && mItem.sellerUserId) {
        p2pSellers.add(mItem.sellerUserId);
        p2pSellerName = mItem.sellerName;
      } else {
        hasStoreAdminItems = true;
      }
      if (mItem.stock < qty) {
        return res.status(400).json({ error: `Insufficient stock for ${mItem.title} (Available: ${mItem.stock}).` });
      }
      const effectiveUnitPrice = getEffectiveFlashPrice(
        mItem.price,
        mItem.flashDealPercent,
        mItem.flashDealEndsAt
      ).finalPrice;
      subtotalCost += Math.round(effectiveUnitPrice * qty * 100) / 100;
      orderItems.push({
        itemId: mItem.id,
        title: mItem.title,
        category: mItem.category,
        price: effectiveUnitPrice,
        quantity: qty,
        imageUrl: mItem.imageUrl,
      });
      itemsToUpdate.push({ item: mItem, qty });
    }

    if (p2pSellers.size > 1 || (p2pSellers.size === 1 && hasStoreAdminItems)) {
      return res.status(400).json({
        error: 'Please checkout P2P member listings one seller at a time so each order gets dedicated Buyer Escrow Protection.',
      });
    }
    const escrowSellerId = p2pSellers.size === 1 ? Array.from(p2pSellers)[0] : undefined;

    const deliveryDistanceKm = Math.max(1, Number(req.body?.deliveryDistanceKm) || 2);
    const deliveryFee = calcMarketplaceDeliveryFee(deliveryDistanceKm);
    let promoDiscount = 0;
    let appliedPromoCode = '';
    const programsCfg = await store.getChoyProgramsConfig();
    const rawPromo = typeof req.body?.promoCode === 'string' ? req.body.promoCode.trim().toUpperCase() : '';
    if (rawPromo) {
      const promo = programsCfg.promos.find((p) => p.code.toUpperCase() === rawPromo && p.active);
      if (!promo) {
        return res.status(400).json({ error: `Promo code "${rawPromo}" is invalid or inactive.` });
      }
      if (promo.appliesTo !== 'all' && promo.appliesTo !== 'marketplace') {
        return res.status(400).json({ error: `Promo code "${rawPromo}" does not apply to Marketplace orders.` });
      }
      if (promo.expiresAt) {
        const expMs = Date.parse(promo.expiresAt);
        if (Number.isFinite(expMs) && expMs < Date.now()) {
          return res.status(400).json({ error: `Promo code "${rawPromo}" has expired.` });
        }
      }
      if (subtotalCost < promo.minSpend) {
        return res.status(400).json({ error: `Promo "${rawPromo}" requires a minimum items subtotal of ₱${promo.minSpend}.` });
      }
      const rawDisc = promo.discountType === 'percent' ? (subtotalCost * promo.discountValue) / 100 : promo.discountValue;
      promoDiscount = Math.min(subtotalCost, Math.max(0, Math.round(rawDisc * 100) / 100));
      appliedPromoCode = promo.code;
    }
    const totalCost = Math.max(0, Math.round((subtotalCost - promoDiscount + deliveryFee) * 100) / 100);
    const rate = programsCfg.choyWallet?.conversionRate || 10;

    const makeTxId = () => `tx_order_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const prependTx = (list: WalletTxItem[], item: WalletTxItem): WalletTxItem[] => [item, ...list].slice(0, 60);

    if (paymentMethod === 'wallet') {
      if (dash.walletBalance < totalCost) {
        return res.status(400).json({ error: `Insufficient Cash Wallet balance (Need ₱${totalCost.toFixed(2)} including ₱${deliveryFee} delivery).` });
      }
      dash.walletBalance = Math.round((dash.walletBalance - totalCost) * 100) / 100;
      dash.transactions = prependTx(dash.transactions, {
        id: makeTxId(),
        walletType: 'wallet',
        kind: 'topup',
        amount: -totalCost,
        note: `Checkout ${orderItems.length} item(s) + ₱${deliveryFee} Delivery Fee${escrowSellerId ? ' · Escrow Protected' : ''}${appliedPromoCode ? ` · Promo ${appliedPromoCode} (-₱${promoDiscount.toFixed(2)})` : ''}`,
        createdAt: now,
      });
    } else {
      const totalChoyCost = Math.round(totalCost * rate * 100) / 100;
      if (dash.choyWalletBalance < totalChoyCost) {
        return res.status(400).json({
          error: `Insufficient Choy Wallet balance (Need ${totalChoyCost.toLocaleString()} CHOY for ₱${totalCost.toFixed(2)} incl. delivery).`,
        });
      }
      dash.choyWalletBalance = Math.round((dash.choyWalletBalance - totalChoyCost) * 100) / 100;
      dash.transactions = prependTx(dash.transactions, {
        id: makeTxId(),
        walletType: 'choy_wallet',
        kind: 'reward',
        amount: -totalChoyCost,
        note: `Checkout ${orderItems.length} item(s) + ₱${deliveryFee} delivery (${totalChoyCost.toLocaleString()} CHOY @ ₱1=${rate})${escrowSellerId ? ' · Escrow Protected' : ''}${appliedPromoCode ? ` · Promo ${appliedPromoCode} (-₱${promoDiscount.toFixed(2)})` : ''}`,
        createdAt: now,
      });
    }

    let latestItems = marketItems;
    for (const entry of itemsToUpdate) {
      entry.item.stock = Math.max(0, entry.item.stock - entry.qty);
      latestItems = await store.saveMarketplaceItem(entry.item);
    }

    const savedDash = await store.saveUserDashboard(dash);
    const orderId = `ord_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const escrowAmount =
      escrowSellerId
        ? paymentMethod === 'choy_wallet'
          ? Math.round(totalCost * rate * 100) / 100
          : totalCost
        : undefined;

    const newOrder = {
      id: orderId,
      userId: user.id,
      userName: user.name,
      customerName,
      customerPhone,
      deliveryAddress,
      deliveryNotes,
      deliveryDistanceKm,
      deliveryFee,
      items: orderItems,
      totalAmount: totalCost,
      paymentMethod: paymentMethod as 'wallet' | 'choy_wallet',
      status: 'pending' as const,
      sellerUserId: escrowSellerId,
      sellerName: escrowSellerId ? p2pSellerName : undefined,
      escrowStatus: (escrowSellerId ? 'held' : 'none') as 'held' | 'none',
      escrowAmount,
      trackingCode: `TRK-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      etaMinutes: 28,
      statusUpdatedAt: now,
      createdAt: now,
    };

    const allOrders = await store.saveMarketplaceOrder(newOrder);
    if (escrowSellerId) {
      void store.addUserNotification(escrowSellerId, {
        title: 'New P2P Order (Escrow Held)',
        message: `${user.name} ordered ${orderItems.map((i) => `${i.quantity}x ${i.title}`).join(', ')}. Ship it and mark "Out for Delivery" so Buyer can release your escrow payout.`,
        category: 'order',
        linkTab: 'marketplace',
        linkOrderId: orderId,
      });
    }
    const visibleOrders =
      user.role === 'admin'
        ? allOrders
        : allOrders.filter((o) => o.userId === user.id || o.sellerUserId === user.id);
    broadcastSync('marketplace');
    broadcastSync('users');

    return res.json({ ok: true, order: newOrder, items: latestItems, orders: visibleOrders, userDashboard: sanitizeUserDashboardForClient(savedDash) });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Checkout failed.' });
  }
});

app.post('/api/marketplace/items', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const now = new Date().toISOString();
    const action = typeof req.body?.action === 'string' ? req.body.action.trim() : 'save';

    if (action === 'delete' || action === 'member_delete') {
      const itemId = typeof req.body?.id === 'string' ? req.body.id.trim() : '';
      if (!itemId) {
        return res.status(400).json({ error: 'Invalid item ID.' });
      }
      const existingItems = await store.listMarketplaceItems();
      const target = existingItems.find((i) => i.id === itemId);
      if (!target) {
        return res.status(404).json({ error: 'Listing not found.' });
      }
      const canDelete = user.role === 'admin' || (target.isMemberListing && target.sellerUserId === user.id);
      if (!canDelete) {
        return res.status(403).json({ error: 'You can only delete your own member listings.' });
      }
      const items = await store.deleteMarketplaceItem(itemId);
      broadcastSync('marketplace');
      return res.json({ ok: true, items });
    }

    if (action === 'buy') {
      const dash = await store.getUserDashboard(user.id);
      if (user.role !== 'admin' && dash.kycStatus !== 'approved') {
        return res.status(403).json({
          error:
            dash.kycStatus === 'pending'
              ? 'Your Profile Verification is still pending Admin approval. You can place orders once Admin approves it.'
              : 'Please complete your Profile Verification (Complete Name, Address, Age, Sex & 1 Valid ID) in the Profile tab and wait for Admin approval before placing orders.',
        });
      }
      const itemId = typeof req.body?.itemId === 'string' ? req.body.itemId.trim() : '';
      const paymentMethod = req.body?.paymentMethod === 'choy_wallet' ? 'choy_wallet' : 'wallet';
      const quantity = Math.max(1, Math.floor(Number(req.body?.quantity) || 1));
      const customerName = typeof req.body?.customerName === 'string' ? req.body.customerName.trim().slice(0, 100) : '';
      const customerPhone = typeof req.body?.customerPhone === 'string' ? req.body.customerPhone.trim().slice(0, 40) : '';
      const deliveryAddress = typeof req.body?.deliveryAddress === 'string' ? req.body.deliveryAddress.trim().slice(0, 250) : '';
      const deliveryNotes = typeof req.body?.deliveryNotes === 'string' ? req.body.deliveryNotes.trim().slice(0, 300) : '';

      if (!customerName || !customerPhone || !deliveryAddress) {
        return res.status(400).json({ error: 'Please fill in Full Name, Contact Number, and Delivery Address.' });
      }

      const items = await store.listMarketplaceItems();
      const targetItem = items.find((i) => i.id === itemId);
      if (!targetItem) {
        return res.status(404).json({ error: 'Marketplace item not found.' });
      }
      if (targetItem.isMemberListing && targetItem.sellerUserId === user.id) {
        return res.status(400).json({ error: 'You cannot purchase your own P2P listing.' });
      }
      if (targetItem.stock < quantity) {
        return res.status(400).json({ error: `Insufficient stock (Available: ${targetItem.stock}).` });
      }

      const deliveryDistanceKm = Math.max(1, Number(req.body?.deliveryDistanceKm) || 2);
      const deliveryFee = calcMarketplaceDeliveryFee(deliveryDistanceKm);
      const effectiveUnitPrice = getEffectiveFlashPrice(
        targetItem.price,
        targetItem.flashDealPercent,
        targetItem.flashDealEndsAt
      ).finalPrice;
      const itemSubtotal = Math.round(effectiveUnitPrice * quantity * 100) / 100;
      let promoDiscount = 0;
      const programsCfg = await store.getChoyProgramsConfig();
      const rawPromo = typeof req.body?.promoCode === 'string' ? req.body.promoCode.trim().toUpperCase() : '';
      if (rawPromo) {
        const promo = programsCfg.promos.find((p) => p.code.toUpperCase() === rawPromo && p.active);
        if (!promo) {
          return res.status(400).json({ error: `Promo code "${rawPromo}" is invalid or inactive.` });
        }
        if (promo.appliesTo !== 'all' && promo.appliesTo !== 'marketplace') {
          return res.status(400).json({ error: `Promo code "${rawPromo}" does not apply to Marketplace orders.` });
        }
        if (promo.expiresAt) {
          const expMs = Date.parse(promo.expiresAt);
          if (Number.isFinite(expMs) && expMs < Date.now()) {
            return res.status(400).json({ error: `Promo code "${rawPromo}" has expired.` });
          }
        }
        if (itemSubtotal < promo.minSpend) {
          return res.status(400).json({ error: `Promo "${rawPromo}" requires a minimum subtotal of ₱${promo.minSpend}.` });
        }
        const rawDisc = promo.discountType === 'percent' ? (itemSubtotal * promo.discountValue) / 100 : promo.discountValue;
        promoDiscount = Math.min(itemSubtotal, Math.max(0, Math.round(rawDisc * 100) / 100));
      }
      const totalCost = Math.max(0, Math.round((itemSubtotal - promoDiscount + deliveryFee) * 100) / 100);
      const rate = programsCfg.choyWallet?.conversionRate || 10;
      const isEscrowed = Boolean(targetItem.isMemberListing && targetItem.sellerUserId);

      const makeTxId = () => `tx_buy_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const prependTx = (list: WalletTxItem[], item: WalletTxItem): WalletTxItem[] => [item, ...list].slice(0, 60);

      if (paymentMethod === 'wallet') {
        if (dash.walletBalance < totalCost) {
          return res.status(400).json({ error: `Insufficient Cash Wallet balance (Need ₱${totalCost.toFixed(2)} including ₱${deliveryFee} delivery).` });
        }
        dash.walletBalance = Math.round((dash.walletBalance - totalCost) * 100) / 100;
        dash.transactions = prependTx(dash.transactions, {
          id: makeTxId(),
          walletType: 'wallet',
          kind: 'topup',
          amount: -totalCost,
          note: `Purchased ${quantity}x ${targetItem.title} + ₱${deliveryFee} Delivery Fee${isEscrowed ? ' · Escrow Protected' : ''}`,
          createdAt: now,
        });
      } else {
        const totalChoyCost = Math.round(totalCost * rate * 100) / 100;
        if (dash.choyWalletBalance < totalChoyCost) {
          return res.status(400).json({
            error: `Insufficient Choy Wallet balance (Need ${totalChoyCost.toLocaleString()} CHOY for ₱${totalCost.toFixed(2)} incl. delivery).`,
          });
        }
        dash.choyWalletBalance = Math.round((dash.choyWalletBalance - totalChoyCost) * 100) / 100;
        dash.transactions = prependTx(dash.transactions, {
          id: makeTxId(),
          walletType: 'choy_wallet',
          kind: 'reward',
          amount: -totalChoyCost,
          note: `Purchased ${quantity}x ${targetItem.title} + ₱${deliveryFee} delivery (${totalChoyCost.toLocaleString()} CHOY @ ₱1=${rate})${isEscrowed ? ' · Escrow Protected' : ''}`,
          createdAt: now,
        });
      }

      targetItem.stock = Math.max(0, targetItem.stock - quantity);
      const latestItems = await store.saveMarketplaceItem(targetItem);

      const orderId = `ord_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const escrowAmount = isEscrowed
        ? paymentMethod === 'choy_wallet'
          ? Math.round(totalCost * rate * 100) / 100
          : totalCost
        : undefined;

      const newOrder = {
        id: orderId,
        userId: user.id,
        userName: user.name,
        customerName,
        customerPhone,
        deliveryAddress,
        deliveryNotes,
        deliveryDistanceKm,
        deliveryFee,
        items: [{
          itemId: targetItem.id,
          title: targetItem.title,
          category: targetItem.category,
          price: effectiveUnitPrice,
          quantity,
          imageUrl: targetItem.imageUrl,
        }],
        totalAmount: totalCost,
        paymentMethod: paymentMethod as 'wallet' | 'choy_wallet',
        status: 'pending' as const,
        sellerUserId: isEscrowed ? targetItem.sellerUserId : undefined,
        sellerName: isEscrowed ? targetItem.sellerName : undefined,
        escrowStatus: (isEscrowed ? 'held' : 'none') as 'held' | 'none',
        escrowAmount,
        trackingCode: `TRK-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        etaMinutes: 28,
        statusUpdatedAt: now,
        createdAt: now,
      };
      const allOrders = await store.saveMarketplaceOrder(newOrder);
      if (isEscrowed && targetItem.sellerUserId) {
        void store.addUserNotification(targetItem.sellerUserId, {
          title: 'New P2P Order (Escrow Held)',
          message: `${user.name} ordered ${quantity}x ${targetItem.title}. Update order status & delivery when shipped so Buyer can confirm receipt.`,
          category: 'order',
          linkTab: 'marketplace',
          linkOrderId: orderId,
        });
      }
      const visibleOrders =
        user.role === 'admin'
          ? allOrders
          : allOrders.filter((o) => o.userId === user.id || o.sellerUserId === user.id);

      const savedDash = await store.saveUserDashboard(dash);
      broadcastSync('marketplace');
      broadcastSync('users');
      return res.json({ ok: true, order: newOrder, items: latestItems, orders: visibleOrders, userDashboard: sanitizeUserDashboardForClient(savedDash) });
    }

    const isMemberSave = action === 'member_save';
    if (!isMemberSave && user.role !== 'admin') {
      return res.status(403).json({ error: 'Only admins or KYC-verified P2P sellers can post marketplace items.' });
    }
    if (isMemberSave && user.role !== 'admin') {
      const dash = await store.getUserDashboard(user.id);
      if (dash.kycStatus !== 'approved') {
        return res.status(403).json({
          error: 'Complete Profile Verification (KYC) in your Profile tab before posting a P2P Seller listing.',
        });
      }
    }

    const rawId = typeof req.body?.id === 'string' ? req.body.id.trim() : '';
    const category = ['food', 'groceries', 'medicines', 'appliances'].includes(req.body?.category) ? req.body.category : 'food';
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 120) : '';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 500) : '';
    const price = Math.max(1, Math.min(250000, Number(req.body?.price) || 0));
    const rawImageUrl = typeof req.body?.imageUrl === 'string' ? req.body.imageUrl.trim() : '';
    const imageUrl = sanitizeMediaUrl(rawImageUrl) || (rawImageUrl.startsWith('https://') ? rawImageUrl.slice(0, 1000) : undefined);
    const stock = Math.max(0, Math.min(9999, Math.floor(Number(req.body?.stock) || 0)));
    const sellerName = isMemberSave
      ? user.name
      : typeof req.body?.sellerName === 'string' && req.body.sellerName.trim()
      ? req.body.sellerName.trim().slice(0, 80)
      : 'Choy Store';

    if (!title) {
      return res.status(400).json({ error: 'Item title is required.' });
    }

    const itemId =
      rawId ||
      `item_${isMemberSave ? 'p2p' : category}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    const existingItems = await store.listMarketplaceItems();
    const existing = existingItems.find((i) => i.id === itemId);
    if (existing && isMemberSave && user.role !== 'admin' && existing.sellerUserId !== user.id) {
      return res.status(403).json({ error: 'You can only edit your own P2P listing.' });
    }

    const rawFlashPct =
      !isMemberSave && req.body?.flashDealPercent !== undefined ? Number(req.body.flashDealPercent) : existing?.flashDealPercent;
    const flashDealPercent =
      rawFlashPct !== undefined && Number.isFinite(rawFlashPct) && rawFlashPct > 0
        ? Math.min(85, Math.max(5, Math.round(rawFlashPct)))
        : undefined;
    const flashDealHours = Math.max(1, Math.min(168, Number(req.body?.flashDealHours) || 12));
    const flashDealEndsAt = flashDealPercent
      ? typeof req.body?.flashDealEndsAt === 'string' && req.body.flashDealEndsAt
        ? req.body.flashDealEndsAt
        : new Date(Date.now() + flashDealHours * 3600 * 1000).toISOString()
      : undefined;

    const updatedItem = {
      id: itemId,
      category,
      title,
      description,
      price,
      imageUrl: imageUrl || existing?.imageUrl || undefined,
      stock,
      sellerName,
      sellerUserId: isMemberSave ? user.id : existing?.sellerUserId,
      isMemberListing: isMemberSave ? user.role !== 'admin' || Boolean(existing?.isMemberListing) : Boolean(existing?.isMemberListing),
      flashDealPercent,
      flashDealEndsAt,
      createdBy: existing?.createdBy || user.name,
      createdAt: existing?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const updatedList = await store.saveMarketplaceItem(updatedItem);
    broadcastSync('marketplace');
    return res.json({ ok: true, items: updatedList });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save marketplace item' });
  }
});

app.post('/api/choy/flash-deals/toggle', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const target: 'marketplace' | 'store' = req.body?.target === 'store' ? 'store' : 'marketplace';
    const itemId = typeof req.body?.itemId === 'string' ? req.body.itemId.trim() : '';
    const pctRaw = Number(req.body?.flashDealPercent ?? 0);
    const hoursRaw = Math.max(1, Math.min(168, Number(req.body?.durationHours ?? 12)));
    const pct = Number.isFinite(pctRaw) && pctRaw > 0 ? Math.min(85, Math.max(5, Math.round(pctRaw))) : 0;
    const endsAt = pct > 0 ? new Date(Date.now() + hoursRaw * 3600 * 1000).toISOString() : undefined;

    if (!itemId) {
      return res.status(400).json({ error: 'Item ID is required.' });
    }

    if (target === 'marketplace') {
      const items = await store.listMarketplaceItems();
      const found = items.find((i) => i.id === itemId);
      if (!found) return res.status(404).json({ error: 'Marketplace item not found.' });
      const updated = await store.saveMarketplaceItem({
        ...found,
        flashDealPercent: pct > 0 ? pct : undefined,
        flashDealEndsAt: endsAt,
      });
      broadcastSync('marketplace');
      return res.json({ ok: true, target, items: updated });
    }

    const items = await store.listChoyStoreItems();
    const idx = items.findIndex((i) => i.id === itemId);
    if (idx === -1) return res.status(404).json({ error: 'Store item not found.' });
    const nextList = [...items];
    nextList[idx] = {
      ...nextList[idx],
      flashDealPercent: pct > 0 ? pct : undefined,
      flashDealEndsAt: endsAt,
      updatedAt: new Date().toISOString(),
    };
    const saved = await store.saveChoyStoreItems(nextList);
    broadcastSync('store');
    return res.json({ ok: true, target, items: saved });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to toggle Flash Deal.' });
  }
});

// ============================================================
// ONLINE PAYMENT TERMINAL ROUTES
// ============================================================
const terminalReviewInFlight = new Set<string>();

function sanitizeTerminalReceiptUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/api/media/')) {
    return trimmed.slice(0, 1000);
  }
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return trimmed.length <= 2_500_000 ? trimmed : undefined;
  }
  return sanitizeMediaUrl(trimmed);
}

// ============================================================
// PROFILE VERIFICATION (KYC) & ADMIN APPROVAL ROUTES
// ============================================================
function normalizeKycNameForMatch(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

app.post('/api/choy/profile-kyc', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const completeName = typeof req.body?.completeName === 'string' ? req.body.completeName.trim().slice(0, 120) : '';
    const address = typeof req.body?.address === 'string' ? req.body.address.trim().slice(0, 260) : '';
    const age = Math.floor(Number(req.body?.age));
    const rawSex = req.body?.sex;
    const sex: 'Male' | 'Female' | 'Other' | null =
      rawSex === 'Male' || rawSex === 'Female' || rawSex === 'Other' ? rawSex : null;
    const validIdType = typeof req.body?.validIdType === 'string' ? req.body.validIdType.trim().slice(0, 80) : '';
    const validIdName = typeof req.body?.validIdName === 'string' ? req.body.validIdName.trim().slice(0, 120) : '';
    const privateValidIdAssetId =
      typeof req.body?.privateValidIdAssetId === 'string'
        ? req.body.privateValidIdAssetId.trim().slice(0, 120)
        : '';
    const legacyValidIdImageUrl = sanitizeTerminalReceiptUrl(req.body?.validIdImageUrl);

    if (completeName.length < 2) {
      return res.status(400).json({ error: 'Complete Name is required (at least 2 characters).' });
    }
    if (address.length < 5) {
      return res.status(400).json({ error: 'Complete Address is required.' });
    }
    if (!Number.isInteger(age) || age < 13 || age > 120) {
      return res.status(400).json({ error: 'Age must be a valid number between 13 and 120.' });
    }
    if (!sex) {
      return res.status(400).json({ error: 'Sex must be Male, Female, or Other.' });
    }
    if (!validIdType) {
      return res.status(400).json({ error: 'Please select a Valid ID Type.' });
    }
    if (!validIdName) {
      return res.status(400).json({ error: 'Name printed on Valid ID is required.' });
    }
    if (normalizeKycNameForMatch(completeName) !== normalizeKycNameForMatch(validIdName)) {
      return res.status(400).json({ error: 'Complete Name and Name on Valid ID must be the exact same.' });
    }

    let verifiedPrivateAssetId = user.privateValidIdAssetId || '';
    if (privateValidIdAssetId) {
      const asset = await store.getPrivateKycAssetById(privateValidIdAssetId);
      if (!asset || (asset.ownerUserId && asset.ownerUserId !== user.id)) {
        return res.status(400).json({ error: 'Uploaded private Valid ID reference is invalid. Please re-upload.' });
      }
      await store.bindPrivateKycAssetOwner(asset.id, user.id);
      verifiedPrivateAssetId = asset.id;
    }

    if (!verifiedPrivateAssetId && !legacyValidIdImageUrl) {
      return res.status(400).json({ error: 'A valid photo of your Valid ID is required.' });
    }

    const now = new Date().toISOString();

    // Encrypt the legal real name into the admin-only column and bind the private bucket ID asset
    await store.updateUserPrivateKyc(user.id, {
      realNamePlaintext: completeName,
      privateValidIdAssetId: verifiedPrivateAssetId || undefined,
      privacyConsentAccepted: true,
    });

    const dash = await store.getUserDashboard(user.id);
    dash.kycCompleteName = completeName;
    dash.kycAddress = address;
    dash.kycAge = age;
    dash.kycSex = sex;
    dash.kycValidIdType = validIdType;
    dash.kycValidIdName = validIdName;
    // Never expose raw private IDs in non-admin fields; Admin endpoint resolves via /api/admin/private-kyc/file/:assetId
    dash.kycValidIdImageUrl = verifiedPrivateAssetId ? '' : legacyValidIdImageUrl;
    // Never allow self-approval: every submission goes to Admin review as pending
    dash.kycStatus = 'pending';
    dash.kycSubmittedAt = now;
    dash.kycReviewedBy = undefined;
    dash.kycReviewedAt = undefined;
    dash.kycRejectionReason = undefined;

    const savedDash = await store.saveUserDashboard(dash);

    await store.appendActivityLog({
      category: 'kyc',
      actor: user.name,
      message: `${user.name} submitted encrypted KYC & Private Bucket Valid ID for Admin review`,
    });

    // Notify Choy Admin chat without exposing the raw Valid ID image outside the Admin-only private viewer
    try {
      const summaryLines = [
        'PROFILE VERIFICATION SUBMITTED (PRIVATE VAULT · ADMIN APPROVAL REQUIRED)',
        `Public Display Name: ${user.name} (${user.phone})`,
        `Valid ID Type: ${validIdType} (Exact Name Match Verified)`,
        'Real Name & Valid ID are stored in the Admin-Only Private Bucket.',
        'Open Admin Panel -> Accounts & ID Approvals to decrypt and review.',
      ].join('\n');
      await store.createMessage({
        senderId: user.id,
        senderName: user.name,
        roomId: 'Choy Admin',
        text: summaryLines,
        mediaType: 'text',
      });
      broadcastSync('messages');
    } catch (msgErr) {
      console.error('Failed to mirror KYC submission notice to Choy Admin chat:', msgErr);
    }

    broadcastSync('users');
    return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(savedDash), privateBucketStored: Boolean(verifiedPrivateAssetId) });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save profile verification' });
  }
});

app.get('/api/choy/admin/profile-kyc', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
  try {
    const [allUsers, allDashboards] = await Promise.all([
      store.listAllStoredUsersForAdmin(),
      store.listAllUserDashboards(),
    ]);
    const userMap = new Map(allUsers.map((u) => [u.id, u]));
    const dashMap = new Map(allDashboards.map((d) => [d.userId, d]));

    // Combine dashboard KYC submissions + users who uploaded private IDs during registration
    const candidateUserIds = new Set<string>();
    for (const d of allDashboards) {
      if (d.kycStatus && d.kycStatus !== 'unsubmitted') candidateUserIds.add(d.userId);
    }
    for (const u of allUsers) {
      if (u.privateValidIdAssetId || u.privateRealAvatarAssetId || u.encryptedRealName) {
        candidateUserIds.add(u.id);
      }
    }

    const submissions = Array.from(candidateUserIds)
      .map((userId) => {
        const u = userMap.get(userId);
        const d = dashMap.get(userId);
        const decryptedRealName = u?.encryptedRealName ? decryptSensitiveField(u.encryptedRealName) : '';
        const privateValidIdProxyUrl = u?.privateValidIdAssetId
          ? `/api/admin/private-kyc/file/${encodeURIComponent(u.privateValidIdAssetId)}`
          : undefined;
        const privateRealAvatarProxyUrl = u?.privateRealAvatarAssetId
          ? `/api/admin/private-kyc/file/${encodeURIComponent(u.privateRealAvatarAssetId)}`
          : undefined;

        return {
          userId,
          accountName: u?.name || 'Member',
          decryptedRealName: decryptedRealName || d?.kycCompleteName || '',
          hasEncryptedRealName: Boolean(u?.encryptedRealName),
          privacyConsentAccepted: Boolean(u?.privacyConsentAccepted),
          privacyConsentAt: u?.privacyConsentAt,
          phone: u?.phone || '',
          role: u?.role || 'member',
          kycStatus: d?.kycStatus || 'pending',
          kycCompleteName: decryptedRealName || d?.kycCompleteName || '',
          kycAddress: d?.kycAddress || '',
          kycAge: d?.kycAge,
          kycSex: d?.kycSex,
          kycValidIdType: d?.kycValidIdType || (u?.privateValidIdAssetId ? 'Private Registration Valid ID' : ''),
          kycValidIdName: d?.kycValidIdName || decryptedRealName || '',
          kycValidIdImageUrl: privateValidIdProxyUrl || d?.kycValidIdImageUrl,
          privateRealAvatarUrl: privateRealAvatarProxyUrl,
          isPrivateBucketProtected: Boolean(privateValidIdProxyUrl || privateRealAvatarProxyUrl),
          kycSubmittedAt: d?.kycSubmittedAt || u?.createdAt,
          kycReviewedBy: d?.kycReviewedBy,
          kycReviewedAt: d?.kycReviewedAt,
          kycRejectionReason: d?.kycRejectionReason,
        };
      })
      .sort((a, b) => {
        if (a.kycStatus === 'pending' && b.kycStatus !== 'pending') return -1;
        if (a.kycStatus !== 'pending' && b.kycStatus === 'pending') return 1;
        return String(b.kycSubmittedAt || '').localeCompare(String(a.kycSubmittedAt || ''));
      });
    return res.json({ ok: true, submissions });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load profile verifications' });
  }
});

app.get('/api/admin/export-all-values', async (req: Request, res: Response) => {
  try {
    const rawToken = String(req.query.token || req.headers.authorization?.replace(/^Bearer\s+/i, '') || '').trim();
    const payload = rawToken ? verifySessionToken(rawToken) : null;
    if (!payload || !payload.uid) {
      return res.status(401).json({ error: 'Unauthorized. Admin token required.' });
    }
    const adminUser = await store.getUserById(payload.uid);
    if (!adminUser || adminUser.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden. Admin privileges required.' });
    }

    const [users, dashboards, ledger, messages, marketplaceItems, marketplaceOrders, investProducts, userInvestments, blogPosts, visitorStats, settings] = await Promise.all([
      store.listAllStoredUsersForAdmin(),
      store.listAllUserDashboards(),
      store.listLedger(),
      store.listMessages(),
      store.listMarketplaceItems(),
      store.listMarketplaceOrders(),
      store.listInvestProducts(),
      store.listUserInvestments(),
      store.listBlogPosts(),
      store.getVisitorStats(),
      store.getSettings(),
    ]);
    const exportBundle = {
      exportedAt: new Date().toISOString(),
      platform: 'Choy Chat',
      summary: {
        totalUsers: users.length,
        totalDashboards: dashboards.length,
        totalLedgerRows: ledger.length,
        totalMessages: messages.length,
        totalMarketplaceItems: marketplaceItems.length,
        totalMarketplaceOrders: marketplaceOrders.length,
        totalInvestProducts: investProducts.length,
        totalUserInvestments: userInvestments.length,
        totalBlogPosts: blogPosts.length,
      },
      users,
      dashboards,
      ledger,
      messages,
      marketplaceItems,
      marketplaceOrders,
      investProducts,
      userInvestments,
      blogPosts,
      visitorStats,
      settings,
    };
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename=choychat_all_values_export_${new Date().toISOString().slice(0, 10)}.json`);
    return res.send(JSON.stringify(exportBundle, null, 2));
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to export all values' });
  }
});

// ============================================================================
// ADMIN COMMAND DASHBOARD ANALYTICS, SYSTEM MONITOR, CLEANER & STRIPE WEBHOOK
// ============================================================================
async function computeDirectoryBytes(dirPath: string): Promise<{ bytes: number; fileCount: number }> {
  let bytes = 0;
  let fileCount = 0;
  const walk = async (curr: string) => {
    const entries = await fs.promises.readdir(curr, { withFileTypes: true }).catch(() => []);
    for (const entry of entries) {
      const full = path.join(curr, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
      } else if (entry.isFile()) {
        const st = await fs.promises.stat(full).catch(() => null);
        if (st) {
          bytes += st.size;
          fileCount += 1;
        }
      }
    }
  };
  await walk(dirPath);
  return { bytes, fileCount };
}

app.get('/api/admin/command-dashboard', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
  try {
    const dbPingStart = Date.now();
    const [
      allUsers,
      allDashboards,
      allOrders,
      allPosts,
      allPaymentTxs,
      allInvestments,
      privateKycAssets,
      activityLogs,
      errorLogs,
      visitorStats,
      blogPosts,
      contactMessages,
      appRatings,
    ] = await Promise.all([
      store.listUsers(true),
      store.listAllUserDashboards(),
      store.listMarketplaceOrders(),
      store.listPosts(),
      store.listPaymentTerminalTransactions(),
      store.listUserInvestments(),
      store.listPrivateKycAssets(),
      store.listActivityLogs(),
      store.listErrorLogs(),
      store.getVisitorStats(),
      store.listBlogPosts(),
      store.listContactMessages(),
      store.listAppRatings(),
    ]);
    const dbLatencyMs = Math.max(1, Date.now() - dbPingStart);

    // 1. Lifetime Earnings (Stripe / Payment Terminal + Completed Marketplace Orders + Investments)
    const approvedTerminalPhp = allPaymentTxs
      .filter((t) => t.status === 'approved')
      .reduce((acc, t) => acc + (Number(t.totalPhp) || 0), 0);
    const completedOrders = allOrders.filter(
      (o) => o.status !== 'cancelled'
    );
    const completedOrderRevenuePhp = completedOrders.reduce(
      (acc, o) => acc + (Number(o.totalAmount) || 0),
      0
    );
    const investVolumePhp = allInvestments.reduce(
      (acc, inv) => acc + (Number(inv.principalAmount) || 0),
      0
    );
    const totalEarningsPhp = Math.round((approvedTerminalPhp + completedOrderRevenuePhp + investVolumePhp) * 100) / 100;

    // 2. Successful Buys (completed food delivery / marketplace orders)
    const successfulBuys = completedOrders.length;

    // 3. Visitor Counter (today + total + live SSE connected clients)
    const todayKey = new Date().toISOString().slice(0, 10);
    const todayVisits = Number(visitorStats.dailyCounts?.[todayKey] || 0);
    const liveActiveTraffic = Math.max(1, sseClients.size);

    // 4. Total Likes (customer likes across posts & dish features)
    const totalLikes = allPosts.reduce(
      (acc, p) => acc + (Array.isArray(p.likes) ? p.likes.length : 0),
      0
    );

    // 5. Pending KYC count for direct link to User Verification
    const pendingKycCount = allDashboards.filter((d) => d.kycStatus === 'pending').length;

    // 6. System & Backend Monitor Telemetry
    const memUsage = process.memoryUsage();
    const totalMemBytes = os.totalmem();
    const freeMemBytes = os.freemem();
    const usedMemBytes = Math.max(0, totalMemBytes - freeMemBytes);
    const loadAvg = os.loadavg();
    const cpuCount = Math.max(1, os.cpus().length);
    const cpuUsagePct = Math.min(100, Math.round(((loadAvg[0] || 0) / cpuCount) * 100));
    const ramUsagePct = totalMemBytes > 0 ? Math.round((usedMemBytes / totalMemBytes) * 100) : 0;

    // 7. Storage Monitor (Private Bucket KYC + Food Images + Media)
    const privateKycBytesFromRegistry = privateKycAssets.reduce((acc, a) => acc + (Number(a.sizeBytes) || 0), 0);
    const [privateDiskStats, foodDiskStats, allMediaDiskStats] = await Promise.all([
      computeDirectoryBytes(PRIVATE_KYC_VAULT_DIR),
      computeDirectoryBytes(path.resolve(LOCAL_MEDIA_ROOT, 'marketplace')),
      computeDirectoryBytes(LOCAL_MEDIA_ROOT),
    ]);
    const privateBucketBytes = Math.max(privateKycBytesFromRegistry, privateDiskStats.bytes);
    const foodImagesBytes = foodDiskStats.bytes;
    const otherMediaBytes = Math.max(0, allMediaDiskStats.bytes - foodImagesBytes);
    const totalStorageBytes = privateBucketBytes + foodImagesBytes + otherMediaBytes;

    const poolStats = store.getPoolStats();
    const supaStatus = getSupabaseStorageStatus();
    const supaPrivate = getSupabasePrivateKycStatus();
    const stripeConfigured = Boolean((process.env.STRIPE_SECRET_KEY || '').trim());
    const persistedBank = await store.getChoyBank();

    let memberCoinsHeld = 0;
    let memberWalletHeld = 0;
    for (const d of allDashboards) {
      memberCoinsHeld += Number(d.choyWalletBalance || 0);
      memberWalletHeld += Number(d.walletBalance || 0);
    }

    return res.json({
      ok: true,
      generatedAt: new Date().toISOString(),
      choyBank: {
        coinsAvailable: Math.round(persistedBank.coinsAvailable * 100) / 100,
        walletAvailable: Math.round(persistedBank.walletAvailable * 100) / 100,
        totalCoinsIn: Math.round(persistedBank.totalCoinsIn * 100) / 100,
        totalCoinsOut: Math.round(persistedBank.totalCoinsOut * 100) / 100,
        totalWalletIn: Math.round(persistedBank.totalWalletIn * 100) / 100,
        totalWalletOut: Math.round(persistedBank.totalWalletOut * 100) / 100,
        memberCoinsHeld: Math.round(memberCoinsHeld * 100) / 100,
        memberWalletHeld: Math.round(memberWalletHeld * 100) / 100,
        ledger: persistedBank.ledger.slice(0, 50),
        updatedAt: persistedBank.updatedAt,
      },
      analytics: {
        totalEarningsPhp,
        approvedTerminalPhp: Math.round(approvedTerminalPhp * 100) / 100,
        completedOrderRevenuePhp: Math.round(completedOrderRevenuePhp * 100) / 100,
        stripeConfigured,
        successfulBuys,
        totalOrdersCount: allOrders.length,
        visitorCounter: {
          todayVisits,
          totalVisits: Number(visitorStats.totalVisits || 0),
          liveActiveTraffic,
          lastVisitAt: visitorStats.lastVisitAt,
        },
        totalLikes,
        totalUsersCount: allUsers.length,
        pendingKycCount,
        blogPostsCount: blogPosts.length,
        contactMessagesCount: contactMessages.length,
        activityLogs: activityLogs.slice(0, 40),
        errorLogs: errorLogs.slice(0, 40),
        unresolvedErrorCount: errorLogs.filter((e) => !e.resolved).length,
        ratingAnalytics: (() => {
          const breakdown: Record<1 | 2 | 3 | 4 | 5, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
          let sum = 0;
          for (const r of appRatings) {
            const star = Math.max(1, Math.min(5, Math.round(Number(r.rating) || 5))) as 1 | 2 | 3 | 4 | 5;
            breakdown[star] += 1;
            sum += star;
          }
          const totalRatings = appRatings.length;
          const averageRating = totalRatings > 0 ? Math.round((sum / totalRatings) * 100) / 100 : 0;
          return {
            totalRatings,
            averageRating,
            breakdown,
            recentRatings: appRatings.slice(0, 30),
          };
        })(),
      },
      system: {
        database: {
          status: store.storageMode === 'postgres' ? 'connected' : 'fallback_local',
          storageMode: store.storageMode,
          storageStatus: store.storageStatus,
          latencyMs: dbLatencyMs,
          pool: poolStats,
          cpuUsagePct,
          ramUsagePct,
          ramUsedMb: Math.round(usedMemBytes / (1024 * 1024)),
          ramTotalMb: Math.round(totalMemBytes / (1024 * 1024)),
        },
        backendServer: {
          status: 'operational',
          nodeVersion: process.version,
          uptimeSeconds: Math.floor(process.uptime()),
          processRssMb: Math.round(memUsage.rss / (1024 * 1024)),
          heapUsedMb: Math.round(memUsage.heapUsed / (1024 * 1024)),
          heapTotalMb: Math.round(memUsage.heapTotal / (1024 * 1024)),
          platform: os.platform(),
        },
        storageMonitor: {
          privateBucketName: supaPrivate.bucket,
          privateBucketConfigured: supaPrivate.configured,
          publicBucketConfigured: supaStatus.configured,
          privateBucketBytes,
          privateBucketFiles: privateKycAssets.length,
          foodImagesBytes,
          otherMediaBytes,
          totalStorageBytes,
          totalStorageGb: Number((totalStorageBytes / (1024 ** 3)).toFixed(4)),
          quotaGb: 5,
        },
      },
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load Admin Dashboard.' });
  }
});

app.get('/api/admin/choy-bank', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
  try {
    const [bank, allDashboards] = await Promise.all([
      store.getChoyBank(),
      store.listAllUserDashboards(),
    ]);
    let memberCoinsHeld = 0;
    let memberWalletHeld = 0;
    for (const d of allDashboards) {
      memberCoinsHeld += Number(d.choyWalletBalance || 0);
      memberWalletHeld += Number(d.walletBalance || 0);
    }
    return res.json({
      ok: true,
      choyBank: {
        ...bank,
        memberCoinsHeld: Math.round(memberCoinsHeld * 100) / 100,
        memberWalletHeld: Math.round(memberWalletHeld * 100) / 100,
      },
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load Choy Bank.' });
  }
});

app.post('/api/admin/choy-bank/adjust', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    if (!isAdminMutationCsrfSafe(req)) {
      return res.status(403).json({ error: 'Cross-origin request blocked.' });
    }
    const admin = req.choyUser!;
    const asset: 'coins' | 'wallet' = req.body?.asset === 'coins' ? 'coins' : 'wallet';
    const mode: 'deposit' | 'withdraw' = req.body?.mode === 'withdraw' ? 'withdraw' : 'deposit';
    const amount = Math.round(Number(req.body?.amount) * 100) / 100;
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 180) : '';

    if (!Number.isFinite(amount) || amount <= 0 || amount > 100_000_000) {
      return res.status(400).json({ error: 'Enter a valid positive amount.' });
    }

    const updated = await store.recordChoyBankFlow({
      asset,
      direction: mode === 'withdraw' ? 'admin_withdraw' : 'admin_deposit',
      amount,
      userId: admin.id,
      userName: admin.name,
      source: mode === 'withdraw' ? 'admin_bank_withdraw' : 'admin_bank_deposit',
      note:
        note ||
        (mode === 'withdraw'
          ? `Admin ${admin.name} deducted ${asset === 'coins' ? `${amount} CHOY` : `₱${amount.toFixed(2)}`} from Choy Bank`
          : `Admin ${admin.name} deposited ${asset === 'coins' ? `${amount} CHOY` : `₱${amount.toFixed(2)}`} stock into Choy Bank`),
    });

    await store.appendActivityLog({
      category: 'payment',
      actor: admin.name,
      message: `Choy Bank ${mode === 'withdraw' ? 'deducted' : 'deposited'} ${
        asset === 'coins' ? `${amount.toLocaleString()} CHOY Coins` : `₱${amount.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`
      }${note ? ` (${note})` : ''}`,
    });

    return res.json({ ok: true, choyBank: updated });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update Choy Bank.' });
  }
});

app.post('/api/admin/system/cleaner', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const admin = req.choyUser!;
    cleanupExpiredChunkedUploads();
    const cleaned = await store.runSystemCleaner();

    // Remove stale temporary chunk files older than 30 days (or orphaned .tmp files)
    let purgedTempFiles = 0;
    let reclaimedBytes = 0;
    const tmpDir = path.resolve(LOCAL_MEDIA_ROOT, '_tmp');
    const entries = await fs.promises.readdir(tmpDir, { withFileTypes: true }).catch(() => []);
    const now = Date.now();
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const full = path.join(tmpDir, entry.name);
      const st = await fs.promises.stat(full).catch(() => null);
      if (st && now - st.mtimeMs > 60 * 60_000) {
        await fs.promises.unlink(full).catch(() => {});
        purgedTempFiles += 1;
        reclaimedBytes += st.size;
      }
    }

    // Clear stale rate-limit cookie/IP buckets
    let purgedExpiredRateEntries = 0;
    for (const [k, v] of privateUploadRateMap.entries()) {
      if (v.resetAt <= now) {
        privateUploadRateMap.delete(k);
        purgedExpiredRateEntries += 1;
      }
    }

    await store.appendActivityLog({
      category: 'system',
      actor: admin.name,
      message: `System Cleaner ran: purged ${cleaned.purgedErrorLogs} old error logs, ${cleaned.purgedActivityLogs} old activity logs, ${cleaned.purgedAbandonedCarts} abandoned carts, ${purgedTempFiles} temp files.`,
    });

    return res.json({
      ok: true,
      ...cleaned,
      purgedTempFiles,
      purgedExpiredCookiesAndSessions: cleaned.purgedExpiredSessions + purgedExpiredRateEntries,
      reclaimedBytes,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'System cleaner failed.' });
  }
});

app.post('/api/admin/error-logs/:id/resolve', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const id = String(req.params.id || '').trim();
    const logs = await store.resolveErrorLog(id);
    return res.json({ ok: true, errorLogs: logs });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to resolve error log.' });
  }
});

// Stripe Webhook endpoint — strictly verifies HMAC-SHA256 signature & timestamp freshness when STRIPE_WEBHOOK_SECRET is configured,
// logs failures to Admin Error Log, and auto-credits verified Stripe Checkout Terminal transactions.
app.post('/api/webhooks/stripe', express.raw({ type: 'application/json', limit: '2mb' }), async (req: Request, res: Response) => {
  try {
    const webhookSecret = (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
    const sigHeader = String(req.headers['stripe-signature'] || '');
    const rawBuf = (req as Request & { rawBody?: Buffer }).rawBody || (Buffer.isBuffer(req.body) ? req.body : null);
    const rawBody = rawBuf ? rawBuf.toString('utf8') : typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});

    if (!webhookSecret) {
      await store.appendErrorLog({
        source: 'stripe_webhook',
        severity: 'warning',
        message: 'Stripe webhook received while STRIPE_WEBHOOK_SECRET is not configured; ignoring unverified payload.',
      });
      return res.status(503).json({ error: 'Stripe webhook secret is not configured.' });
    }

    const segments = sigHeader.split(',').map((s) => s.trim()).filter(Boolean);
    let timestamp = '';
    const v1Signatures: string[] = [];
    for (const seg of segments) {
      const idx = seg.indexOf('=');
      if (idx <= 0) continue;
      const key = seg.slice(0, idx).trim();
      const val = seg.slice(idx + 1).trim();
      if (key === 't') timestamp = val;
      if (key === 'v1' && val) v1Signatures.push(val);
    }

    const tsNum = Number(timestamp);
    const nowSec = Math.floor(Date.now() / 1000);
    const timestampValid = Number.isFinite(tsNum) && Math.abs(nowSec - tsNum) <= 300;
    const computed = timestamp
      ? crypto.createHmac('sha256', webhookSecret).update(`${timestamp}.${rawBody}`).digest('hex')
      : '';
    const sigValid =
      timestampValid &&
      v1Signatures.length > 0 &&
      v1Signatures.some((sig) => timingSafeStringEqual(computed, sig));

    if (!sigValid) {
      await store.appendErrorLog({
        source: 'stripe_webhook',
        severity: 'critical',
        message: 'Stripe webhook signature verification failed (possible spoofing, expired timestamp, or mismatched STRIPE_WEBHOOK_SECRET).',
      });
      return res.status(400).json({ error: 'Invalid Stripe signature.' });
    }

    const evt = JSON.parse(rawBody || '{}') as {
      type?: string;
      id?: string;
      data?: {
        object?: {
          id?: string;
          payment_status?: string;
          amount_total?: number;
          currency?: string;
          metadata?: Record<string, string>;
        };
      };
    };

    if (
      (evt.type === 'checkout.session.completed' || evt.type === 'checkout.session.async_payment_succeeded') &&
      evt.data?.object?.payment_status === 'paid'
    ) {
      const sessionObj = evt.data.object;
      const metaKind = String(sessionObj.metadata?.kind || '').trim();
      const metaTxId = String(sessionObj.metadata?.txId || '').trim();
      const metaUserId = String(sessionObj.metadata?.userId || '').trim();
      const paidAmount = Number(sessionObj.amount_total ?? -1);
      const currencyOk = String(sessionObj.currency || '').toLowerCase() === 'php';

      if (metaKind === 'choy_subscription' && metaUserId && currencyOk) {
        const metaPlan = String(sessionObj.metadata?.plan || '').trim() as PaidSubscriptionPlan;
        const expectedCentavos = Number(sessionObj.metadata?.expectedCentavos || -1);
        const metaSubTxId = String(sessionObj.metadata?.subTxId || '').trim();
        const metaPromo = String(sessionObj.metadata?.promoCode || '').trim() || undefined;
        if (
          (metaPlan === 'starter' ||
            metaPlan === 'choy_pro_monthly' ||
            metaPlan === 'choy_pro_annual' ||
            metaPlan === 'vip_supporter') &&
          expectedCentavos > 0 &&
          paidAmount === expectedCentavos
        ) {
          await applyStripeSubscriptionActivation({
            userId: metaUserId,
            plan: metaPlan,
            sessionId: String(sessionObj.id || metaSubTxId || evt.id || Date.now()),
            paidCentavos: expectedCentavos,
            promoCode: metaPromo,
            actorLabel: 'Stripe Webhook',
          });
          if (metaSubTxId) pendingStripeSubscriptions.delete(metaSubTxId);
        }
      } else if (metaTxId) {
        const existing = await store.getPaymentTerminalTransactionById(metaTxId);
        const expectedAmountCentavos = existing ? Math.round(existing.totalPhp * 100) : -1;
        if (
          existing &&
          existing.status === 'pending' &&
          !existing.creditedAt &&
          metaUserId === existing.userId &&
          currencyOk &&
          paidAmount === expectedAmountCentavos
        ) {
          await finalizePaymentTerminalTransaction(existing.id, 'approved', 'Stripe Webhook');
        }
      }
    }

    await store.appendActivityLog({
      category: 'payment',
      actor: 'Stripe Webhook',
      message: `Processed verified Stripe event ${evt.type || 'unknown'} (${evt.id || 'no-id'}).`,
    });
    return res.json({ received: true });
  } catch (err: unknown) {
    await store.appendErrorLog({
      source: 'stripe_webhook',
      severity: 'error',
      message: `Stripe webhook processing error: ${err instanceof Error ? err.message : 'Malformed payload'}`,
    });
    return res.status(400).json({ error: 'Invalid Stripe webhook payload.' });
  }
});

// ============================================================================
// PUBLIC SEO LANDING, BLOG, CONTACT & VISITOR APIs (No Login Required)
// ============================================================================
const publicVisitRateMap = new Map<string, number>();

app.post('/api/public/visit', async (req: Request, res: Response) => {
  try {
    const ip = String(req.headers['x-forwarded-for'] || req.ip || 'visitor').split(',')[0].trim();
    const last = publicVisitRateMap.get(ip) || 0;
    const now = Date.now();
    if (now - last > 30_000) {
      publicVisitRateMap.set(ip, now);
      const stats = await store.recordSiteVisit();
      return res.json({ ok: true, totalVisits: stats.totalVisits });
    }
    const stats = await store.getVisitorStats();
    return res.json({ ok: true, totalVisits: stats.totalVisits });
  } catch {
    return res.json({ ok: false });
  }
});

app.get('/api/public/blog', async (_req: Request, res: Response) => {
  try {
    const [posts, marketplaceItems] = await Promise.all([
      store.listBlogPosts(),
      store.listMarketplaceItems(),
    ]);
    const featuredFood = marketplaceItems
      .filter((item) => item.category === 'food' && item.stock > 0)
      .slice(0, 6)
      .map((item) => ({
        id: item.id,
        title: item.title,
        description: item.description,
        price: item.price,
        imageUrl: item.imageUrl || '/assets/images/hero_local_food_delivery_1795763680017.jpg',
        sellerName: item.sellerName,
        stock: item.stock,
      }));
    return res.json({ ok: true, posts, featuredFood });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load blog posts.' });
  }
});

app.post('/api/admin/blog', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const admin = req.choyUser!;
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 140) : '';
    const excerpt = typeof req.body?.excerpt === 'string' ? req.body.excerpt.trim().slice(0, 320) : '';
    const rawBody = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
    const categoryRaw = typeof req.body?.category === 'string' ? req.body.category.trim() : 'CHOY CHAT';
    const allowedCategories: StoredBlogPost['category'][] = [
      'CHOY CHAT',
      'CHOYFOOD',
      'CHOY INVEST',
      'CHOY DTR COMPUTE',
      'CHOY LOAN',
      'CHOY GAMES',
    ];
    const category = allowedCategories.includes(categoryRaw as StoredBlogPost['category'])
      ? (categoryRaw as StoredBlogPost['category'])
      : 'CHOY CHAT';
    const rawCover = typeof req.body?.coverImage === 'string' ? req.body.coverImage.trim() : '';
    const coverImage =
      rawCover.startsWith('/assets/images/') || rawCover.startsWith('/src/assets/images/')
        ? rawCover.replace(/^\/src\/assets\/images\//, '/assets/images/')
        : '/assets/images/blog_choy_chat_1795933733557.jpg';

    if (title.length < 5 || rawBody.length < 20) {
      return res.status(400).json({ error: 'Article title (min 5 chars) and body content (min 20 chars) are required.' });
    }

    const paragraphs = rawBody
      .split(/\n{2,}/)
      .map((p: string) => p.trim())
      .filter(Boolean)
      .slice(0, 20);
    const wordCount = rawBody.split(/\s+/).filter(Boolean).length;
    const readTimeMin = Math.max(1, Math.min(20, Math.ceil(wordCount / 180)));
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 80);
    const now = new Date().toISOString();

    const newPost: StoredBlogPost = {
      id: `blog_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      slug: `${slug || 'article'}-${Date.now().toString(36)}`,
      title,
      excerpt: excerpt || (paragraphs[0] || '').slice(0, 180),
      content: paragraphs,
      category,
      author: admin.name,
      readTimeMin,
      coverImage,
      publishedAt: now,
      updatedAt: now,
    };

    const existing = await store.listBlogPosts();
    const posts = await store.saveBlogPosts([newPost, ...existing]);
    await store.appendActivityLog({
      category: 'blog',
      actor: admin.name,
      message: `Published blog article: "${newPost.title}"`,
    });
    return res.status(201).json({ ok: true, post: newPost, posts });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to publish blog article.' });
  }
});

app.delete('/api/admin/blog/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const id = String(req.params.id || '').trim();
    const existing = await store.listBlogPosts();
    const next = existing.filter((p) => p.id !== id);
    const posts = await store.saveBlogPosts(next);
    return res.json({ ok: true, posts });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete blog article.' });
  }
});

app.post('/api/public/contact', async (req: Request, res: Response) => {
  try {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 100) : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().slice(0, 140) : '';
    const subject = typeof req.body?.subject === 'string' ? req.body.subject.trim().slice(0, 140) : 'General Inquiry';
    const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 1500) : '';

    if (name.length < 2) {
      return res.status(400).json({ error: 'Please enter your name.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    if (message.length < 10) {
      return res.status(400).json({ error: 'Please enter a message of at least 10 characters.' });
    }

    const saved = await store.saveContactMessage({ name, email, subject, message });
    await store.appendActivityLog({
      category: 'contact',
      actor: name,
      message: `Contact Us inquiry submitted: "${subject}"`,
    });
    return res.status(201).json({ ok: true, inquiry: saved });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to submit contact form.' });
  }
});

app.post(
  '/api/choy/admin/profile-kyc/:userId/status',
  requireAuth,
  requireAdmin,
  async (req: AuthedRequest, res: Response) => {
    try {
      const adminUser = req.choyUser!;
      const targetUserId = typeof req.params.userId === 'string' ? req.params.userId.trim() : '';
      const nextStatus = req.body?.status === 'approved' ? 'approved' : req.body?.status === 'rejected' ? 'rejected' : null;
      const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 260) : '';

      if (!targetUserId || !nextStatus) {
        return res.status(400).json({ error: 'Valid userId and status (approved or rejected) are required.' });
      }
      const allUsers = await store.listUsers(true);
      const targetUser = allUsers.find((u) => u.id === targetUserId);
      if (!targetUser) {
        return res.status(404).json({ error: 'User account not found.' });
      }

      const dash = await store.getUserDashboard(targetUserId);
      if (!dash.kycCompleteName) {
        dash.kycCompleteName = targetUser.name;
      }
      if (!dash.kycValidIdImageUrl) {
        dash.kycValidIdImageUrl = targetUser.avatar || DEFAULT_PROFILE_ICON;
      }

      const now = new Date().toISOString();
      dash.kycStatus = nextStatus;
      dash.kycReviewedBy = adminUser.name;
      dash.kycReviewedAt = now;
      dash.kycRejectionReason = nextStatus === 'rejected' ? reason || 'Please re-check your details and Valid ID.' : undefined;

      const savedDash = await store.saveUserDashboard(dash);
      if (nextStatus === 'approved') {
        await store.updateUserStatus(targetUserId, 'approved');
      }
      broadcastSync('users');
      return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(savedDash) });
    } catch (err: unknown) {
      return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update profile verification status' });
    }
  }
);

// ============================================================
// MP3 MUSIC LIBRARY & LONG VIDEO LIBRARY ROUTES
// ============================================================
app.get('/api/choy/media-library', requireAuth, async (_req: AuthedRequest, res: Response) => {
  try {
    const [tracks, videos] = await Promise.all([store.listMusicTracks(), store.listLongVideos()]);
    return res.json({ ok: true, tracks, videos });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load media library' });
  }
});

app.post('/api/choy/media-library/music', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 120) : '';
    const artist = typeof req.body?.artist === 'string' ? req.body.artist.trim().slice(0, 80) : user.name;
    const audioUrl = sanitizeMediaUrl(req.body?.audioUrl);
    const fileName = sanitizeDownloadFileName(req.body?.fileName, `${title || 'track'}.mp3`);
    const durationSec = Math.max(0, Math.min(7200, Math.floor(Number(req.body?.durationSec) || 0)));
    const sizeBytes = Math.max(0, Math.min(MAX_AUDIO_UPLOAD_BYTES, Math.floor(Number(req.body?.sizeBytes) || 0)));

    if (!title || !audioUrl) {
      return res.status(400).json({ error: 'Song title and valid MP3 audio file are required.' });
    }

    const existing = await store.listMusicTracks();
    const newTrack: StoredMusicTrack = {
      id: `mp3_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`,
      title,
      artist: artist || user.name,
      audioUrl,
      fileName,
      durationSec,
      sizeBytes,
      uploadedById: user.id,
      uploadedByName: user.name,
      createdAt: new Date().toISOString(),
    };

    const tracks = await store.saveMusicTracks([newTrack, ...existing]);
    broadcastSync('media');
    return res.status(201).json({ ok: true, track: newTrack, tracks });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save MP3 track' });
  }
});

app.delete('/api/choy/media-library/music/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const id = String(req.params.id || '').trim();
    const existing = await store.listMusicTracks();
    const target = existing.find((t) => t.id === id);
    if (!target) {
      return res.status(404).json({ error: 'MP3 track not found.' });
    }
    if (user.role !== 'admin' && target.uploadedById !== user.id) {
      return res.status(403).json({ error: 'Only the uploader or Admin can delete this MP3 track.' });
    }

    const next = existing.filter((t) => t.id !== id);
    const tracks = await store.saveMusicTracks(next);

    // Clean up local disk file if hosted locally
    const match = target.audioUrl.match(/^\/api\/media\/local\/([a-z0-9_-]+)\/([a-zA-Z0-9._-]+)$/);
    if (match) {
      const localPath = resolveConfinedLocalMediaPath(match[1], match[2]);
      if (localPath) void fs.promises.unlink(localPath).catch(() => {});
    }

    broadcastSync('media');
    return res.json({ ok: true, tracks });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete MP3 track' });
  }
});

app.post('/api/choy/media-library/videos', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 140) : '';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 260) : '';
    const videoUrl = sanitizeMediaUrl(req.body?.videoUrl);
    const fileName = sanitizeDownloadFileName(req.body?.fileName, `${title || 'video'}.mp4`);
    const durationSec = Math.max(0, Math.min(18000, Math.floor(Number(req.body?.durationSec) || 0)));
    const isExternalDriveOrCloudVideo = Boolean(videoUrl && /^https:\/\//i.test(videoUrl));
    const maxMetaBytes = isExternalDriveOrCloudVideo
      ? 50 * 1024 * 1024 * 1024 // 50 GB metadata cap for 5TB Google Drive / cloud videos
      : MAX_VIDEO_UPLOAD_BYTES;
    const sizeBytes = Math.max(0, Math.min(maxMetaBytes, Math.floor(Number(req.body?.sizeBytes) || 0)));

    if (!title || !videoUrl) {
      return res.status(400).json({ error: 'Video title and valid video file are required.' });
    }

    const existing = await store.listLongVideos();
    const newVideo: StoredLongVideo = {
      id: `vid_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`,
      title,
      description,
      videoUrl,
      fileName,
      durationSec,
      sizeBytes,
      uploadedById: user.id,
      uploadedByName: user.name,
      createdAt: new Date().toISOString(),
    };

    const videos = await store.saveLongVideos([newVideo, ...existing]);
    broadcastSync('media');
    return res.status(201).json({ ok: true, video: newVideo, videos });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save video' });
  }
});

app.delete('/api/choy/media-library/videos/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const id = String(req.params.id || '').trim();
    const existing = await store.listLongVideos();
    const target = existing.find((v) => v.id === id);
    if (!target) {
      return res.status(404).json({ error: 'Video not found.' });
    }
    if (user.role !== 'admin' && target.uploadedById !== user.id) {
      return res.status(403).json({ error: 'Only the uploader or Admin can delete this video.' });
    }

    const next = existing.filter((v) => v.id !== id);
    const videos = await store.saveLongVideos(next);

    const match = target.videoUrl.match(/^\/api\/media\/local\/([a-z0-9_-]+)\/([a-zA-Z0-9._-]+)$/);
    if (match) {
      const localPath = resolveConfinedLocalMediaPath(match[1], match[2]);
      if (localPath) void fs.promises.unlink(localPath).catch(() => {});
    }

    broadcastSync('media');
    return res.json({ ok: true, videos });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete video' });
  }
});

// ============================================================
// INVEST SYSTEM (5% per day x 30 days Simple Interest, live per-minute counting)
// ============================================================
const investBuyInFlight = new Set<string>();
const investClaimInFlight = new Set<string>();

function computeInvestmentLiveMetrics(inv: StoredUserInvestment, nowMs: number) {
  const startedMs = Date.parse(inv.startedAt) || nowMs;
  const durationDays = Math.max(1, Math.min(365, Math.floor(Number(inv.durationDays) || 30)));
  const totalMinutes = durationDays * 1440;
  const elapsedMs = Math.max(0, nowMs - startedMs);
  const completedMinutes = Math.min(totalMinutes, Math.floor(elapsedMs / 60_000));
  const dailyEarning = Math.round(Number(inv.dailyEarning || 0) * 100) / 100;
  const totalTargetEarnings = Math.round(Number(inv.totalTargetEarnings || dailyEarning * durationDays) * 100) / 100;
  const perMinuteEarning = totalMinutes > 0 ? totalTargetEarnings / totalMinutes : 0;
  const earnedSoFar =
    completedMinutes >= totalMinutes
      ? totalTargetEarnings
      : Math.min(totalTargetEarnings, Math.round(((completedMinutes / totalMinutes) * totalTargetEarnings) * 10000) / 10000);
  const claimedEarnings = Math.max(0, Math.round(Number(inv.claimedEarnings || 0) * 100) / 100);
  const unclaimedEarnings = Math.max(0, Math.round((earnedSoFar - claimedEarnings) * 10000) / 10000);
  const claimableNow = Math.max(0, Math.floor((earnedSoFar - claimedEarnings) * 100) / 100);
  const isCompleted = completedMinutes >= totalMinutes;
  const nextTickInSeconds = isCompleted ? 0 : Math.max(1, 60 - Math.floor((elapsedMs % 60_000) / 1000));

  return {
    totalMinutes,
    completedMinutes,
    perMinuteEarning,
    earnedSoFar,
    claimedEarnings,
    unclaimedEarnings,
    claimableNow,
    isCompleted,
    nextTickInSeconds,
  };
}

function serializeUserInvestmentForMember(inv: StoredUserInvestment, nowMs: number) {
  const metrics = computeInvestmentLiveMetrics(inv, nowMs);
  // Deliberately omit principalAmount from member payloads so user dashboard displays All Earnings only
  return {
    id: inv.id,
    userId: inv.userId,
    userName: inv.userName,
    productId: inv.productId,
    productTitle: inv.productTitle,
    dailyRatePercent: inv.dailyRatePercent,
    durationDays: inv.durationDays,
    dailyEarning: inv.dailyEarning,
    totalTargetEarnings: inv.totalTargetEarnings,
    startedAt: inv.startedAt,
    endsAt: inv.endsAt,
    ...metrics,
  };
}

app.get('/api/choy/invest/state', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const programsConfig = await store.getChoyProgramsConfig();
    const investEnabled = programsConfig.featureToggles?.invest !== false;
    const allProducts = await store.listInvestProducts();
    const visibleProducts = user.role === 'admin' ? allProducts : allProducts.filter((p) => p.active);
    const allInvestments = await store.listUserInvestments();
    const nowMs = Date.now();
    const myInvestments = allInvestments
      .filter((inv) => inv.userId === user.id)
      .map((inv) => serializeUserInvestmentForMember(inv, nowMs));

    return res.json({
      ok: true,
      investEnabled,
      serverTime: new Date(nowMs).toISOString(),
      products: visibleProducts,
      investments: myInvestments,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load Invest dashboard.' });
  }
});

app.post('/api/choy/invest/buy', requireAuth, async (req: AuthedRequest, res: Response) => {
  const user = req.choyUser!;
  if (investBuyInFlight.has(user.id)) {
    return res.status(409).json({ error: 'Another investment purchase is already processing. Please wait a moment.' });
  }
  investBuyInFlight.add(user.id);
  try {
    const programsConfig = await store.getChoyProgramsConfig();
    const investEnabled = programsConfig.featureToggles?.invest !== false;
    if (!investEnabled && user.role !== 'admin') {
      return res.status(403).json({ error: 'Invest is currently disabled by Admin (Coming Soon).' });
    }

    const productId = typeof req.body?.productId === 'string' ? req.body.productId.trim() : '';
    if (!productId) {
      return res.status(400).json({ error: 'Please select an investment product.' });
    }

    const products = await store.listInvestProducts();
    const product = products.find((p) => p.id === productId && p.active);
    if (!product) {
      return res.status(404).json({ error: 'Selected investment product is no longer available.' });
    }

    const price = Math.round(Number(product.price) * 100) / 100;
    const dailyRatePercent = Math.max(0.1, Math.min(50, Number(product.dailyRatePercent) || 5));
    const durationDays = Math.max(1, Math.min(365, Math.floor(Number(product.durationDays) || 30)));
    if (!Number.isFinite(price) || price <= 0) {
      return res.status(400).json({ error: 'Invalid product price configuration.' });
    }

    const dash = await store.getUserDashboard(user.id);
    if (dash.walletBalance < price) {
      return res.status(400).json({
        error: `Insufficient Cash Wallet balance. Need ₱${price.toLocaleString('en-PH', { minimumFractionDigits: 2 })}, available ₱${dash.walletBalance.toLocaleString('en-PH', { minimumFractionDigits: 2 })}.`,
      });
    }

    const nowMs = Date.now();
    const startedAt = new Date(nowMs).toISOString();
    const endsAt = new Date(nowMs + durationDays * 24 * 60 * 60 * 1000).toISOString();
    const dailyEarning = Math.round(price * (dailyRatePercent / 100) * 100) / 100;
    const totalTargetEarnings = Math.round(dailyEarning * durationDays * 100) / 100;

    dash.walletBalance = Math.round((dash.walletBalance - price) * 100) / 100;
    const tx: WalletTxItem = {
      id: `tx_inv_buy_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      walletType: 'wallet',
      kind: 'withdraw',
      amount: -price,
      note: `Invest plan activated: ${product.title} (${dailyRatePercent}%/day × ${durationDays}d)`,
      counterparty: 'Choy Invest',
      createdAt: startedAt,
    };
    dash.transactions = [tx, ...dash.transactions].slice(0, 60);
    const savedDash = await store.saveUserDashboard(dash);

    const newInvestment: StoredUserInvestment = {
      id: `inv_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`,
      userId: user.id,
      userName: user.name,
      productId: product.id,
      productTitle: product.title,
      principalAmount: price,
      dailyRatePercent,
      durationDays,
      dailyEarning,
      totalTargetEarnings,
      claimedEarnings: 0,
      startedAt,
      endsAt,
    };

    const existing = await store.listUserInvestments();
    const allSaved = await store.saveUserInvestments([newInvestment, ...existing]);
    const myInvestments = allSaved
      .filter((inv) => inv.userId === user.id)
      .map((inv) => serializeUserInvestmentForMember(inv, nowMs));

    broadcastSync('invest');
    broadcastSync('users');

    return res.status(201).json({
      ok: true,
      serverTime: startedAt,
      investment: serializeUserInvestmentForMember(newInvestment, nowMs),
      investments: myInvestments,
      userDashboard: sanitizeUserDashboardForClient(savedDash),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to activate investment plan.' });
  } finally {
    investBuyInFlight.delete(user.id);
  }
});

app.post('/api/choy/invest/claim', requireAuth, async (req: AuthedRequest, res: Response) => {
  const user = req.choyUser!;
  if (investClaimInFlight.has(user.id)) {
    return res.status(409).json({ error: 'Earnings claim is already in progress. Please wait.' });
  }
  investClaimInFlight.add(user.id);
  try {
    const programsConfig = await store.getChoyProgramsConfig();
    const investEnabled = programsConfig.featureToggles?.invest !== false;
    if (!investEnabled && user.role !== 'admin') {
      return res.status(403).json({ error: 'Invest is currently disabled by Admin (Coming Soon).' });
    }

    const targetInvestmentId = typeof req.body?.investmentId === 'string' ? req.body.investmentId.trim() : '';
    const allInvestments = await store.listUserInvestments();
    const nowMs = Date.now();
    let totalClaimedNow = 0;
    let claimedCount = 0;

    const updatedAll = allInvestments.map((inv) => {
      if (inv.userId !== user.id) return inv;
      if (targetInvestmentId && inv.id !== targetInvestmentId) return inv;
      const metrics = computeInvestmentLiveMetrics(inv, nowMs);
      if (metrics.claimableNow >= 0.01) {
        totalClaimedNow = Math.round((totalClaimedNow + metrics.claimableNow) * 100) / 100;
        claimedCount += 1;
        return {
          ...inv,
          claimedEarnings: Math.min(
            inv.totalTargetEarnings,
            Math.round((inv.claimedEarnings + metrics.claimableNow) * 100) / 100
          ),
        };
      }
      return inv;
    });

    if (totalClaimedNow < 0.01 || claimedCount === 0) {
      return res.status(400).json({
        error: 'Wait for at least ₱0.01 in live per-minute earnings to accumulate before claiming.',
      });
    }

    const dash = await store.getUserDashboard(user.id);
    dash.walletBalance = Math.round((dash.walletBalance + totalClaimedNow) * 100) / 100;
    const nowIso = new Date(nowMs).toISOString();
    const tx: WalletTxItem = {
      id: `tx_inv_clm_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      walletType: 'wallet',
      kind: 'reward',
      amount: totalClaimedNow,
      note:
        claimedCount === 1
          ? `Invest live earnings claimed (+₱${totalClaimedNow.toFixed(2)})`
          : `Invest live earnings claimed across ${claimedCount} plans (+₱${totalClaimedNow.toFixed(2)})`,
      counterparty: 'Choy Invest',
      createdAt: nowIso,
    };
    dash.transactions = [tx, ...dash.transactions].slice(0, 60);

    const savedAll = await store.saveUserInvestments(updatedAll);
    const savedDash = await store.saveUserDashboard(dash);

    const myInvestments = savedAll
      .filter((inv) => inv.userId === user.id)
      .map((inv) => serializeUserInvestmentForMember(inv, nowMs));

    broadcastSync('invest');
    broadcastSync('users');

    return res.json({
      ok: true,
      claimedAmount: totalClaimedNow,
      serverTime: nowIso,
      investments: myInvestments,
      userDashboard: sanitizeUserDashboardForClient(savedDash),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to claim live earnings.' });
  } finally {
    investClaimInFlight.delete(user.id);
  }
});

app.get('/api/choy/admin/invest/overview', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
  try {
    const programsConfig = await store.getChoyProgramsConfig();
    const products = await store.listInvestProducts();
    const allInvestments = await store.listUserInvestments();
    const nowMs = Date.now();
    const investments = allInvestments.map((inv) => ({
      ...inv,
      ...computeInvestmentLiveMetrics(inv, nowMs),
    }));

    return res.json({
      ok: true,
      investEnabled: programsConfig.featureToggles?.invest !== false,
      serverTime: new Date(nowMs).toISOString(),
      products,
      investments,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load Admin Invest overview.' });
  }
});

app.post('/api/choy/admin/invest/products', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const idRaw = typeof req.body?.id === 'string' ? req.body.id.trim().slice(0, 80) : '';
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 100) : '';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 260) : '';
    const badge = typeof req.body?.badge === 'string' ? req.body.badge.trim().slice(0, 40) : '';
    const price = Math.round(Number(req.body?.price) * 100) / 100;
    const dailyRatePercent =
      req.body?.dailyRatePercent === undefined || req.body?.dailyRatePercent === ''
        ? 5
        : Math.round(Number(req.body?.dailyRatePercent) * 100) / 100;
    const durationDays =
      req.body?.durationDays === undefined || req.body?.durationDays === ''
        ? 30
        : Math.floor(Number(req.body?.durationDays));
    const active = req.body?.active !== false;

    if (!title) {
      return res.status(400).json({ error: 'Product title is required.' });
    }
    if (!Number.isFinite(price) || price < 10 || price > 10_000_000) {
      return res.status(400).json({ error: 'Price must be between ₱10 and ₱10,000,000.' });
    }
    if (!Number.isFinite(dailyRatePercent) || dailyRatePercent < 0.1 || dailyRatePercent > 50) {
      return res.status(400).json({ error: 'Daily rate must be between 0.1% and 50%.' });
    }
    if (!Number.isFinite(durationDays) || durationDays < 1 || durationDays > 365) {
      return res.status(400).json({ error: 'Duration must be between 1 and 365 days.' });
    }

    const now = new Date().toISOString();
    const existing = await store.listInvestProducts();
    const existingIdx = idRaw ? existing.findIndex((p) => p.id === idRaw) : -1;

    let nextProducts: StoredInvestProduct[];
    let savedProduct: StoredInvestProduct;

    if (existingIdx >= 0) {
      savedProduct = {
        ...existing[existingIdx],
        title,
        description: description || `${dailyRatePercent}% daily simple interest for ${durationDays} days.`,
        price,
        dailyRatePercent,
        durationDays,
        badge: badge || undefined,
        active,
        updatedAt: now,
      };
      nextProducts = existing.map((p, idx) => (idx === existingIdx ? savedProduct : p));
    } else {
      savedProduct = {
        id: `inv_prod_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
        title,
        description: description || `${dailyRatePercent}% daily simple interest for ${durationDays} days.`,
        price,
        dailyRatePercent,
        durationDays,
        badge: badge || undefined,
        active,
        createdAt: now,
        updatedAt: now,
      };
      nextProducts = [...existing, savedProduct];
    }

    const products = await store.saveInvestProducts(nextProducts);
    broadcastSync('invest');
    return res.status(existingIdx >= 0 ? 200 : 201).json({ ok: true, product: savedProduct, products });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save investment product.' });
  }
});

app.delete('/api/choy/admin/invest/products/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const id = String(req.params.id || '').trim();
    const existing = await store.listInvestProducts();
    if (!existing.some((p) => p.id === id)) {
      return res.status(404).json({ error: 'Investment product not found.' });
    }
    const products = await store.saveInvestProducts(existing.filter((p) => p.id !== id));
    broadcastSync('invest');
    return res.json({ ok: true, products });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete investment product.' });
  }
});

// ---- SWERTRES & PHILIPPINES PCSO LIVE LOTTO RESULTS (3D, 2D EZ2, MAJOR LOTTO + LAST 5 DAYS) ----
app.get('/api/choy/pcso/live', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    const pcso = await getLivePcsoResults(forceRefresh);
    return res.json({ ok: true, pcso });
  } catch (err: unknown) {
    return res.status(502).json({
      error: err instanceof Error ? err.message : 'Unable to fetch live PCSO lotto results right now.',
    });
  }
});

app.get('/api/choy/swertres/latest', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const forceRefresh = req.query.refresh === '1' || req.query.refresh === 'true';
    try {
      const pcso = await getLivePcsoResults(forceRefresh);
      return res.json({
        ok: true,
        latest: {
          drawTime: pcso.swertresLatest.drawTime,
          digits: pcso.swertresLatest.digits,
          drawDate: pcso.swertresLatest.drawDate,
          publishedAt: pcso.swertresLatest.publishedAt,
          publishedIso: pcso.swertresLatest.publishedIso,
          source: pcso.source,
          isLive: true,
        },
        pcso,
      });
    } catch {
      const fallbackStored = await store.getSwertresOfficialResult();
      return res.json({ ok: true, latest: fallbackStored, pcso: null });
    }
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load Swertres result.' });
  }
});

app.post('/api/choy/admin/swertres/publish', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const admin = req.choyUser!;
    const drawTime = typeof req.body?.drawTime === 'string' ? req.body.drawTime.trim().slice(0, 32) : '9:00 PM';
    const rawDigits = Array.isArray(req.body?.digits) ? req.body.digits : [];
    if (rawDigits.length !== 3) {
      return res.status(400).json({ error: 'Exactly 3 digits are required.' });
    }
    const digits: [number, number, number] = [
      Math.abs(Math.floor(Number(rawDigits[0]))) % 10,
      Math.abs(Math.floor(Number(rawDigits[1]))) % 10,
      Math.abs(Math.floor(Number(rawDigits[2]))) % 10,
    ];
    if (digits.some((d) => !Number.isFinite(d))) {
      return res.status(400).json({ error: 'Digits must be valid numbers 0–9.' });
    }
    const now = new Date();
    const drawDate =
      typeof req.body?.drawDate === 'string' && req.body.drawDate.trim()
        ? req.body.drawDate.trim().slice(0, 48)
        : now.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
    const publishedAt =
      typeof req.body?.publishedAt === 'string' && req.body.publishedAt.trim()
        ? req.body.publishedAt.trim().slice(0, 48)
        : now.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });
    const saved = await store.saveSwertresOfficialResult({
      drawTime,
      digits,
      drawDate,
      publishedAt,
      publishedIso: now.toISOString(),
      publishedBy: admin.name,
    });
    broadcastSync('posts');
    broadcastSync('swertres');
    return res.status(201).json({ ok: true, latest: saved });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to publish Swertres result.' });
  }
});

// ---- CHOY LOAN & ADMIN LOAN SETUP ----
const sanitizeLoanImageField = (val: unknown): string => {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed) return '';
  if (trimmed.length > 2_800_000) return ''; // cap at ~2.8MB data URI/URL
  if (
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }
  return '';
};

app.get('/api/choy/loan/state', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const [config, programs, allApps, allPayments, dash, pushSubs] = await Promise.all([
      store.getLoanConfig(),
      store.getChoyProgramsConfig(),
      store.listLoanApplications(),
      store.listLoanPayments(),
      store.getUserDashboard(user.id),
      store.listPushSubscriptionsForUserIds([user.id], ''),
    ]);
    const loanEnabled = programs.featureToggles?.loan !== false;
    const syncedConfig = { ...config, enabled: loanEnabled };
    const myApplications = allApps.filter((a) => a.userId === user.id);
    const myLoanIds = new Set(myApplications.map((a) => a.id));
    const myPayments = allPayments.filter((p) => p.userId === user.id || myLoanIds.has(p.loanId));
    return res.json({
      ok: true,
      loanEnabled,
      config: syncedConfig,
      myApplications,
      myPayments,
      reminderPrefs: dash.loanReminderPrefs,
      pushSubscriptionCount: pushSubs.length,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load loan state.' });
  }
});

app.get('/api/choy/loan/reminder-settings', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const [dash, pushSubs] = await Promise.all([
      store.getUserDashboard(user.id),
      store.listPushSubscriptionsForUserIds([user.id], ''),
    ]);
    return res.json({
      ok: true,
      reminderPrefs: dash.loanReminderPrefs,
      pushSubscriptionCount: pushSubs.length,
    });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load loan reminder settings.',
    });
  }
});

app.put('/api/choy/loan/reminder-settings', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const dash = await store.getUserDashboard(user.id);
    const current = dash.loanReminderPrefs || {
      enabled: false,
      pushEnabled: true,
      leadDays: 3,
      repeatIntervalHours: 24 as const,
      lastPushSentByLoan: {},
    };

    const nextEnabled = typeof body.enabled === 'boolean' ? body.enabled : current.enabled;
    const nextPushEnabled =
      typeof body.pushEnabled === 'boolean' ? body.pushEnabled : current.pushEnabled;

    const rawLead = Number(body.leadDays);
    const nextLeadDays =
      Number.isFinite(rawLead) && rawLead >= 1 && rawLead <= 14
        ? Math.round(rawLead)
        : current.leadDays;

    const rawRepeat = Number(body.repeatIntervalHours);
    const nextRepeatHours: 6 | 12 | 24 =
      rawRepeat === 6 || rawRepeat === 12 || rawRepeat === 24
        ? rawRepeat
        : current.repeatIntervalHours;

    dash.loanReminderPrefs = {
      enabled: nextEnabled,
      pushEnabled: nextPushEnabled,
      leadDays: nextLeadDays,
      repeatIntervalHours: nextRepeatHours,
      lastPushSentByLoan: { ...(current.lastPushSentByLoan || {}) },
      updatedAt: new Date().toISOString(),
    };

    const saved = await store.saveUserDashboard(dash);
    const pushSubs = await store.listPushSubscriptionsForUserIds([user.id], '');

    let sentNowCount = 0;
    if (saved.loanReminderPrefs?.enabled && saved.loanReminderPrefs?.pushEnabled && pushSubs.length > 0) {
      const sweep = await runAutomatedLoanDuePushSweep(user.id);
      sentNowCount = sweep.sentCount;
    }

    const latestDash = sentNowCount > 0 ? await store.getUserDashboard(user.id) : saved;

    return res.json({
      ok: true,
      reminderPrefs: latestDash.loanReminderPrefs,
      pushSubscriptionCount: pushSubs.length,
      sentNowCount,
    });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to save loan reminder settings.',
    });
  }
});

app.post('/api/choy/loan/reminder-test-push', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const now = Date.now();
    const lastSent = testLoanPushCooldownByUser.get(user.id) || 0;
    if (now - lastSent < 5000) {
      return res.status(429).json({ error: 'Please wait a few seconds before sending another test push.' });
    }
    testLoanPushCooldownByUser.set(user.id, now);

    const [dash, allApps, allPayments] = await Promise.all([
      store.getUserDashboard(user.id),
      store.listLoanApplications(),
      store.listLoanPayments(),
    ]);

    const leadDays = dash.loanReminderPrefs?.leadDays || 3;
    const activeLoans = allApps.filter(
      (a) => a.userId === user.id && (a.status === 'approved' || a.status === 'disbursed')
    );

    let nextLoanInfo: { loanId: string; loanCode: string; remainingBalance: number; dueLabel: string } | null = null;
    if (activeLoans.length > 0) {
      const verifiedPaid = new Map<string, number>();
      for (const p of allPayments) {
        if (p.status === 'verified') {
          verifiedPaid.set(p.loanId, (verifiedPaid.get(p.loanId) || 0) + Number(p.amountPhp || 0));
        }
      }
      const candidates = activeLoans
        .map((loan) => {
          const paid = verifiedPaid.get(loan.id) || 0;
          const remainingBalance = Math.max(0, Number((loan.totalPayablePhp - paid).toFixed(2)));
          const createdMs = new Date(loan.createdAt).getTime();
          const dueMs = (Number.isFinite(createdMs) ? createdMs : now) + Math.max(1, Number(loan.termDays) || 30) * LOAN_DAY_MS;
          return {
            loanId: loan.id,
            loanCode: loan.id.slice(-6).toUpperCase(),
            remainingBalance,
            dueMs,
          };
        })
        .filter((item) => item.remainingBalance > 0)
        .sort((a, b) => a.dueMs - b.dueMs);

      if (candidates[0]) {
        nextLoanInfo = {
          loanId: candidates[0].loanId,
          loanCode: candidates[0].loanCode,
          remainingBalance: candidates[0].remainingBalance,
          dueLabel: new Date(candidates[0].dueMs).toLocaleDateString('en-PH', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
        };
      }
    }

    const title = nextLoanInfo
      ? `Choy Loan Push Test · #${nextLoanInfo.loanCode}`
      : `Choy Loan Automated Reminders (${leadDays}-Day Alert)`;
    const body = nextLoanInfo
      ? `Automated push alerts are connected! You will be reminded ${leadDays} day${leadDays === 1 ? '' : 's'} before Loan #${nextLoanInfo.loanCode} (${formatPhpForPush(nextLoanInfo.remainingBalance)}) is due on ${nextLoanInfo.dueLabel}.`
      : `Automated push reminders are active! You will receive push alerts ${leadDays} day${leadDays === 1 ? '' : 's'} before any active loan due date.`;

    const pushResult = await sendWebPushToUser(
      user.id,
      {
        kind: 'loan_due',
        title,
        body,
        loanId: nextLoanInfo?.loanId || '',
        tag: 'choy-loan-reminder-test',
        url: nextLoanInfo
          ? `/?openLoan=history&loanId=${encodeURIComponent(nextLoanInfo.loanId)}`
          : '/?openLoan=history',
      },
      'high'
    );

    return res.json({
      ok: true,
      deliveredCount: pushResult.deliveredCount,
      subscriptionCount: pushResult.subscriptionCount,
    });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to send test push notification.',
    });
  }
});

app.post('/api/choy/loan/apply', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const [config, programs] = await Promise.all([store.getLoanConfig(), store.getChoyProgramsConfig()]);
    const isAdminUser =
      user.role === 'admin' || user.phone === '09361223978' || user.phone === 'choycounterflow@gmail.com' || user.phone === 'choyjiez07@gmail.com';
    const loanEnabled = programs.featureToggles?.loan !== false;
    if (!loanEnabled && !isAdminUser) {
      return res.status(403).json({
        error: config.comingSoonMessage || 'Choy Loan is Coming Soon. Applications will open once enabled by Admin.',
      });
    }

    const body = req.body || {};
    const completeName = typeof body.completeName === 'string' ? body.completeName.trim().slice(0, 120) : '';
    const addressBefore = typeof body.addressBefore === 'string' ? body.addressBefore.trim().slice(0, 240) : '';
    const currentAddress = typeof body.currentAddress === 'string' ? body.currentAddress.trim().slice(0, 240) : '';
    const mobileNumber1 = typeof body.mobileNumber1 === 'string' ? body.mobileNumber1.trim().slice(0, 32) : '';
    const mobileNumber2 = typeof body.mobileNumber2 === 'string' ? body.mobileNumber2.trim().slice(0, 32) : '';
    const age = Math.floor(Number(body.age));
    const sex = typeof body.sex === 'string' ? body.sex.trim().slice(0, 32) : '';
    const civilStatus = typeof body.civilStatus === 'string' ? body.civilStatus.trim().slice(0, 32) : '';
    const validIdCategory = typeof body.validIdCategory === 'string' ? body.validIdCategory.trim().slice(0, 80) : '';
    const validIdFrontUrl = sanitizeLoanImageField(body.validIdFrontUrl);
    const validIdBackUrl = sanitizeLoanImageField(body.validIdBackUrl);
    const selfieUrl = sanitizeLoanImageField(body.selfieUrl);
    const selfieWithIdUrl = sanitizeLoanImageField(body.selfieWithIdUrl);
    const receivingBankName = typeof body.receivingBankName === 'string' ? body.receivingBankName.trim().slice(0, 80) : '';
    const receivingBankAccount = typeof body.receivingBankAccount === 'string' ? body.receivingBankAccount.trim().slice(0, 80) : '';
    const accountType = typeof body.accountType === 'string' ? body.accountType.trim().slice(0, 60) : '';
    const loanAmount = Math.round(Number(body.loanAmount));

    const rawContacts = Array.isArray(body.emergencyContacts) ? body.emergencyContacts : [];
    const emergencyContacts = [0, 1, 2].map((idx) => {
      const c = rawContacts[idx] && typeof rawContacts[idx] === 'object' ? rawContacts[idx] : {};
      return {
        completeName: typeof c.completeName === 'string' ? c.completeName.trim().slice(0, 120) : '',
        relation: typeof c.relation === 'string' ? c.relation.trim().slice(0, 60) : '',
        mobileNumber: typeof c.mobileNumber === 'string' ? c.mobileNumber.trim().slice(0, 32) : '',
      };
    }) as [
      { completeName: string; relation: string; mobileNumber?: string },
      { completeName: string; relation: string; mobileNumber?: string },
      { completeName: string; relation: string; mobileNumber?: string },
    ];

    if (!completeName || !addressBefore || !currentAddress) {
      return res.status(400).json({ error: 'Complete name, previous address, and current address are required.' });
    }
    if (!mobileNumber1 || !mobileNumber2) {
      return res.status(400).json({ error: 'Both Mobile #1 and Mobile #2 registered in your name are required.' });
    }
    if (!Number.isFinite(age) || age < 18 || age > 100) {
      return res.status(400).json({ error: 'Valid age (18–100) is required.' });
    }
    if (!sex || !civilStatus || !validIdCategory) {
      return res.status(400).json({ error: 'Sex, civil status, and Philippine Valid ID category are required.' });
    }
    if (!validIdFrontUrl || !validIdBackUrl || !selfieUrl || !selfieWithIdUrl) {
      return res.status(400).json({ error: 'Please upload Valid ID (front & back), Selfie, and Selfie with ID.' });
    }
    if (!receivingBankName || !receivingBankAccount || !accountType) {
      return res.status(400).json({ error: 'Receiving bank, account number, and account type are required.' });
    }
    if (!Number.isFinite(loanAmount) || loanAmount < config.minAmount || loanAmount > config.maxAmount) {
      return res.status(400).json({
        error: `Loan amount must be between ₱${config.minAmount.toLocaleString()} and ₱${config.maxAmount.toLocaleString()}.`,
      });
    }
    for (let i = 0; i < 3; i++) {
      if (!emergencyContacts[i].completeName || !emergencyContacts[i].relation) {
        return res.status(400).json({
          error: `Emergency Contact Person #${i + 1} complete name and relation are required.`,
        });
      }
    }

    const rate = Number(config.interestRatePer5DaysPercent) || 2;
    const extendedRate = Number(config.extendedRatePer5DaysPercent) || 3;
    const minTerm = Number(config.minTermDays) || 30;
    const maxTerm = Math.max(minTerm, Number(config.maxTermDays) || 60);
    const requestedTerm = Number(body.termDays);
    const termDays = Number.isFinite(requestedTerm)
      ? Math.min(maxTerm, Math.max(minTerm, Math.round(requestedTerm)))
      : Math.min(maxTerm, Math.max(minTerm, Number(config.termDays) || 30));
    const baseDays = Math.min(termDays, 30);
    const extraDays = Math.max(0, termDays - 30);
    const basePeriods = Math.max(1, Math.round(baseDays / 5));
    const extraPeriods = extraDays > 0 ? Math.ceil(extraDays / 5) : 0;
    const fiveDayPeriods = basePeriods + extraPeriods;
    const interestPer5DaysPhp = Number(((loanAmount * rate) / 100).toFixed(2));
    const extendedInterestPer5DaysPhp = Number(((loanAmount * extendedRate) / 100).toFixed(2));
    const totalInterestPhp = Number(
      (interestPer5DaysPhp * basePeriods + extendedInterestPer5DaysPhp * extraPeriods).toFixed(2)
    );
    const totalPayablePhp = Number((loanAmount + totalInterestPhp).toFixed(2));
    const now = new Date().toISOString();

    const application = {
      id: `loan_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      userId: user.id,
      userName: user.name,
      userPhone: user.phone,
      completeName,
      addressBefore,
      currentAddress,
      mobileNumber1,
      mobileNumber2,
      age,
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
      loanAmount,
      interestRatePer5DaysPercent: rate,
      extendedRatePer5DaysPercent: extendedRate,
      termDays,
      fiveDayPeriods,
      interestPer5DaysPhp,
      totalInterestPhp,
      totalPayablePhp,
      emergencyContacts,
      status: 'pending' as const,
      createdAt: now,
      updatedAt: now,
    };

    const allApps = await store.listLoanApplications();
    const updated = await store.saveLoanApplications([application, ...allApps]);
    broadcastSync('loan');
    return res.status(201).json({
      ok: true,
      application,
      myApplications: updated.filter((a) => a.userId === user.id),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to submit loan application.' });
  }
});

app.get('/api/choy/admin/loan/overview', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
  try {
    const [config, programs, applications, payments] = await Promise.all([
      store.getLoanConfig(),
      store.getChoyProgramsConfig(),
      store.listLoanApplications(),
      store.listLoanPayments(),
    ]);
    const loanEnabled = programs.featureToggles?.loan !== false;
    return res.json({ ok: true, loanEnabled, config: { ...config, enabled: loanEnabled }, applications, payments });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load admin loan overview.' });
  }
});

app.put('/api/choy/admin/loan/config', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const body = req.body || {};
    const savedConfig = await store.saveLoanConfig({
      enabled: typeof body.enabled === 'boolean' ? body.enabled : undefined,
      comingSoonMessage: typeof body.comingSoonMessage === 'string' ? body.comingSoonMessage : undefined,
      minAmount: body.minAmount !== undefined ? Number(body.minAmount) : undefined,
      maxAmount: body.maxAmount !== undefined ? Number(body.maxAmount) : undefined,
      presetAmounts: Array.isArray(body.presetAmounts) ? body.presetAmounts : undefined,
      interestRatePer5DaysPercent:
        body.interestRatePer5DaysPercent !== undefined ? Number(body.interestRatePer5DaysPercent) : undefined,
      extendedRatePer5DaysPercent:
        body.extendedRatePer5DaysPercent !== undefined ? Number(body.extendedRatePer5DaysPercent) : undefined,
      termDays: body.termDays !== undefined ? Number(body.termDays) : undefined,
      minTermDays: body.minTermDays !== undefined ? Number(body.minTermDays) : undefined,
      maxTermDays: body.maxTermDays !== undefined ? Number(body.maxTermDays) : undefined,
      bankOptions: Array.isArray(body.bankOptions) ? body.bankOptions : undefined,
      accountTypes: Array.isArray(body.accountTypes) ? body.accountTypes : undefined,
    });
    // Sync featureToggles.loan cleanly when enabled flag is provided
    if (typeof body.enabled === 'boolean') {
      const programs = await store.getChoyProgramsConfig();
      await store.saveChoyProgramsConfig({
        ...programs,
        featureToggles: {
          ...programs.featureToggles,
          loan: body.enabled,
        },
      });
      broadcastSync('settings');
    }
    broadcastSync('loan');
    return res.json({ ok: true, config: savedConfig, loanEnabled: savedConfig.enabled });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save loan setup.' });
  }
});

app.patch('/api/choy/admin/loan/applications/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const admin = req.choyUser!;
    const appId = String(req.params.id || '').trim();
    const rawStatus = String(req.body?.status || '').trim();
    const validStatuses = new Set(['pending', 'approved', 'rejected', 'disbursed', 'paid']);
    if (!appId || !validStatuses.has(rawStatus)) {
      return res.status(400).json({ error: 'Valid application ID and status are required.' });
    }
    const adminNote = typeof req.body?.adminNote === 'string' ? req.body.adminNote.trim().slice(0, 300) : '';
    const allApps = await store.listLoanApplications();
    const idx = allApps.findIndex((a) => a.id === appId);
    if (idx === -1) {
      return res.status(404).json({ error: 'Loan application not found.' });
    }
    const now = new Date().toISOString();
    const nextItem = {
      ...allApps[idx],
      status: rawStatus as 'pending' | 'approved' | 'rejected' | 'disbursed' | 'paid',
      adminNote: adminNote || allApps[idx].adminNote,
      reviewedBy: admin.name,
      reviewedAt: now,
      updatedAt: now,
    };
    const nextList = [...allApps];
    nextList[idx] = nextItem;
    await store.saveLoanApplications(nextList);
    broadcastSync('loan');
    return res.json({ ok: true, application: nextItem, applications: nextList });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update loan application.' });
  }
});

// Record a loan repayment (borrower submits proof -> pending; admin direct entry -> verified)
app.post('/api/choy/loan/payments', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const isAdminUser =
      user.role === 'admin' || user.phone === '09361223978' || user.phone === 'choycounterflow@gmail.com' || user.phone === 'choyjiez07@gmail.com';
    const body = req.body || {};
    const loanId = typeof body.loanId === 'string' ? body.loanId.trim().slice(0, 80) : '';
    const amountPhp = Number(Number(body.amountPhp).toFixed(2));
    const paymentMethod = typeof body.paymentMethod === 'string' ? body.paymentMethod.trim().slice(0, 60) : '';
    const referenceNumber = typeof body.referenceNumber === 'string' ? body.referenceNumber.trim().slice(0, 80) : '';
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 260) : '';
    const receiptImageUrl = sanitizeLoanImageField(body.receiptImageUrl);

    if (!loanId) {
      return res.status(400).json({ error: 'Loan ID is required.' });
    }
    if (!Number.isFinite(amountPhp) || amountPhp <= 0 || amountPhp > 10_000_000) {
      return res.status(400).json({ error: 'Payment amount must be a valid positive PHP amount.' });
    }
    if (!paymentMethod || !referenceNumber) {
      return res.status(400).json({ error: 'Payment method and reference number are required.' });
    }

    const [allApps, allPayments] = await Promise.all([store.listLoanApplications(), store.listLoanPayments()]);
    const loanIdx = allApps.findIndex((a) => a.id === loanId);
    if (loanIdx === -1) {
      return res.status(404).json({ error: 'Loan record not found.' });
    }
    const loan = allApps[loanIdx];
    if (!isAdminUser && loan.userId !== user.id) {
      return res.status(403).json({ error: 'You are not allowed to submit payments for this loan.' });
    }
    if (loan.status !== 'approved' && loan.status !== 'disbursed') {
      return res.status(400).json({ error: 'Payments can only be recorded for active (approved or disbursed) loans.' });
    }

    // Compute remaining interest & balance from verified payments so interest-first split is accurate
    const verifiedForLoan = allPayments.filter((p) => p.loanId === loan.id && p.status === 'verified');
    const verifiedInterestPaid = verifiedForLoan.reduce((sum, p) => sum + Number(p.interestPaidPhp || 0), 0);
    const verifiedTotalPaid = verifiedForLoan.reduce((sum, p) => sum + Number(p.amountPhp || 0), 0);
    const remainingTotal = Math.max(0, Number((loan.totalPayablePhp - verifiedTotalPaid).toFixed(2)));
    if (remainingTotal <= 0) {
      return res.status(400).json({ error: 'This loan is already fully paid.' });
    }
    if (amountPhp > remainingTotal + 0.01) {
      return res.status(400).json({
        error: `Payment exceeds remaining balance of ₱${remainingTotal.toLocaleString(undefined, {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}.`,
      });
    }

    const remainingInterest = Math.max(0, Number((loan.totalInterestPhp - verifiedInterestPaid).toFixed(2)));
    const interestPaidPhp = Number(Math.min(amountPhp, remainingInterest).toFixed(2));
    const principalPaidPhp = Number(Math.max(0, amountPhp - interestPaidPhp).toFixed(2));
    const now = new Date().toISOString();

    const payment = {
      id: `lpay_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      loanId: loan.id,
      userId: loan.userId,
      userName: loan.userName,
      amountPhp,
      principalPaidPhp,
      interestPaidPhp,
      paymentMethod,
      referenceNumber,
      receiptImageUrl: receiptImageUrl || undefined,
      note: note || undefined,
      status: isAdminUser ? ('verified' as const) : ('pending' as const),
      paidAt: now,
      verifiedBy: isAdminUser ? user.name : undefined,
      verifiedAt: isAdminUser ? now : undefined,
      createdAt: now,
    };

    const nextPayments = await store.saveLoanPayments([payment, ...allPayments]);
    let nextApps = allApps;
    if (payment.status === 'verified') {
      const newVerifiedTotal = verifiedTotalPaid + amountPhp;
      if (newVerifiedTotal + 0.01 >= loan.totalPayablePhp) {
        nextApps = [...allApps];
        nextApps[loanIdx] = {
          ...loan,
          status: 'paid',
          updatedAt: now,
        };
        await store.saveLoanApplications(nextApps);
      }
    }

    broadcastSync('loan');
    const myApplications = nextApps.filter((a) => a.userId === user.id);
    const myLoanIds = new Set(myApplications.map((a) => a.id));
    const myPayments = nextPayments.filter((p) => p.userId === user.id || myLoanIds.has(p.loanId));
    return res.status(201).json({
      ok: true,
      payment,
      myApplications,
      myPayments,
      applications: isAdminUser ? nextApps : undefined,
      payments: isAdminUser ? nextPayments : undefined,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to record loan payment.' });
  }
});

// Admin verify or reject a submitted loan repayment
app.patch('/api/choy/admin/loan/payments/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const admin = req.choyUser!;
    const payId = String(req.params.id || '').trim();
    const rawStatus = String(req.body?.status || '').trim();
    if (!payId || (rawStatus !== 'verified' && rawStatus !== 'rejected')) {
      return res.status(400).json({ error: 'Valid payment ID and status (verified or rejected) are required.' });
    }
    const rejectionReason =
      typeof req.body?.rejectionReason === 'string' ? req.body.rejectionReason.trim().slice(0, 240) : '';

    const [allPayments, allApps] = await Promise.all([store.listLoanPayments(), store.listLoanApplications()]);
    const idx = allPayments.findIndex((p) => p.id === payId);
    if (idx === -1) {
      return res.status(404).json({ error: 'Loan payment record not found.' });
    }
    const existing = allPayments[idx];
    const now = new Date().toISOString();

    const loanIdx = allApps.findIndex((a) => a.id === existing.loanId);
    const loan = loanIdx >= 0 ? allApps[loanIdx] : null;

    // Recompute interest/principal allocation accurately upon verification
    let interestPaidPhp = existing.interestPaidPhp;
    let principalPaidPhp = existing.principalPaidPhp;
    if (rawStatus === 'verified' && loan) {
      const otherVerified = allPayments.filter(
        (p) => p.loanId === loan.id && p.id !== existing.id && p.status === 'verified'
      );
      const alreadyIntPaid = otherVerified.reduce((s, p) => s + Number(p.interestPaidPhp || 0), 0);
      const remInt = Math.max(0, Number((loan.totalInterestPhp - alreadyIntPaid).toFixed(2)));
      interestPaidPhp = Number(Math.min(existing.amountPhp, remInt).toFixed(2));
      principalPaidPhp = Number(Math.max(0, existing.amountPhp - interestPaidPhp).toFixed(2));
    }

    const updatedPayment = {
      ...existing,
      interestPaidPhp,
      principalPaidPhp,
      status: rawStatus as 'verified' | 'rejected',
      verifiedBy: admin.name,
      verifiedAt: now,
      rejectionReason: rawStatus === 'rejected' ? rejectionReason || 'Rejected by Admin' : undefined,
    };

    const nextPayments = [...allPayments];
    nextPayments[idx] = updatedPayment;
    await store.saveLoanPayments(nextPayments);

    let nextApps = allApps;
    if (loan && loanIdx >= 0) {
      const totalVerifiedNow = nextPayments
        .filter((p) => p.loanId === loan.id && p.status === 'verified')
        .reduce((sum, p) => sum + Number(p.amountPhp || 0), 0);
      if (totalVerifiedNow + 0.01 >= loan.totalPayablePhp && loan.status !== 'paid') {
        nextApps = [...allApps];
        nextApps[loanIdx] = { ...loan, status: 'paid', updatedAt: now };
        await store.saveLoanApplications(nextApps);
      }
    }

    broadcastSync('loan');
    return res.json({ ok: true, payment: updatedPayment, payments: nextPayments, applications: nextApps });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to review loan payment.' });
  }
});

/* ==================== CHOY STORE (COINS REDEEM) ROUTES ==================== */
const CHOY_STORE_CATEGORIES = new Set<ChoyStoreCategory>(['vouchers', 'merch', 'food', 'perks']);
const CHOY_STORE_FULFILLMENT_KINDS = new Set<ChoyStoreFulfillmentKind>(['manual', 'wallet_credit', 'pro_pass']);
const CHOY_STORE_IMAGE_KEYS = new Set<ChoyStoreImageKey>([
  'gcash_voucher',
  'mobile_load',
  'tumbler',
  'hoodie',
  'coffee_box',
  'vip_pass',
]);

function sanitizeChoyStoreImageUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > 900_000) return undefined;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/src/assets/')) {
    return trimmed.slice(0, 500);
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 1200);
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function generateRedemptionCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(6);
  let code = 'CHOY-';
  for (let i = 0; i < 6; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return code;
}

app.get('/api/choy/store/state', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const [programs, items, allOrders, dash] = await Promise.all([
      store.getChoyProgramsConfig(),
      store.listChoyStoreItems(),
      store.listChoyStoreOrders(),
      store.getUserDashboard(user.id),
    ]);
    const storeEnabled = programs.featureToggles?.choyStore !== false;
    const isAdminUser =
      user.role === 'admin' || user.phone === '09361223978' || user.phone === 'choycounterflow@gmail.com' || user.phone === 'choyjiez07@gmail.com';
    const visibleItems = isAdminUser ? items : items.filter((item) => item.active !== false);
    const myOrders = allOrders.filter((o) => o.userId === user.id);
    return res.json({
      ok: true,
      storeEnabled,
      items: visibleItems,
      myOrders,
      choyWalletBalance: Number(dash.choyWalletBalance || 0),
      walletBalance: Number(dash.walletBalance || 0),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load CHOY STORE.' });
  }
});

app.post('/api/choy/store/redeem', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const isAdminUser =
      user.role === 'admin' || user.phone === '09361223978' || user.phone === 'choycounterflow@gmail.com' || user.phone === 'choyjiez07@gmail.com';
    const [programs, items, allOrders, dash] = await Promise.all([
      store.getChoyProgramsConfig(),
      store.listChoyStoreItems(),
      store.listChoyStoreOrders(),
      store.getUserDashboard(user.id),
    ]);
    const storeEnabled = programs.featureToggles?.choyStore !== false;
    if (!storeEnabled && !isAdminUser) {
      return res.status(403).json({ error: 'CHOY STORE is currently disabled by Admin (Coming Soon).' });
    }

    const body = req.body || {};
    const itemId = typeof body.itemId === 'string' ? body.itemId.trim().slice(0, 80) : '';
    const rawQty = Number(body.quantity ?? 1);
    const quantity = Number.isInteger(rawQty) ? rawQty : Math.floor(rawQty);
    const recipientNote =
      typeof body.recipientNote === 'string' ? body.recipientNote.trim().slice(0, 240) : '';

    if (!itemId) {
      return res.status(400).json({ error: 'Select a CHOY STORE item to redeem.' });
    }
    if (!Number.isFinite(quantity) || quantity < 1 || quantity > 10) {
      return res.status(400).json({ error: 'Quantity must be between 1 and 10.' });
    }

    const itemIdx = items.findIndex((it) => it.id === itemId);
    if (itemIdx === -1) {
      return res.status(404).json({ error: 'Selected store reward was not found.' });
    }
    const item = items[itemIdx];
    if (!item.active && !isAdminUser) {
      return res.status(400).json({ error: 'This reward is currently unavailable.' });
    }
    if (item.stock < quantity) {
      return res.status(400).json({
        error: item.stock <= 0 ? 'This item is currently out of stock.' : `Only ${item.stock} left in stock.`,
      });
    }
    if (item.fulfillmentKind === 'manual' && !recipientNote) {
      return res.status(400).json({
        error: 'Please enter delivery details, mobile number, or pickup instructions.',
      });
    }

    const baseUnitCoins = Math.max(1, Math.round(Number(item.coinCost) || 0));
    const unitCoinCost = getEffectiveFlashPrice(
      baseUnitCoins,
      item.flashDealPercent,
      item.flashDealEndsAt,
      true
    ).finalPrice;
    const totalCoins = Math.round(unitCoinCost * quantity);
    const currentCoins = Number(dash.choyWalletBalance || 0);
    if (currentCoins < totalCoins) {
      return res.status(400).json({
        error: `Insufficient Choy Coins. You need ${totalCoins.toLocaleString()} CHOY (available: ${currentCoins.toLocaleString()} CHOY).`,
      });
    }

    const now = new Date().toISOString();
    const redemptionCode = generateRedemptionCode();
    const makeStoreTxId = () => `tx_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;

    dash.choyWalletBalance = Math.round((currentCoins - totalCoins) * 100) / 100;
    const newTxs: WalletTxItem[] = [
      {
        id: makeStoreTxId(),
        walletType: 'choy_wallet',
        kind: 'reward',
        amount: -totalCoins,
        note: `CHOY STORE Redeem: ${item.title}${quantity > 1 ? ` ×${quantity}` : ''} (${redemptionCode})`,
        createdAt: now,
      },
    ];

    let orderStatus: StoredChoyStoreOrder['status'] = 'pending';
    let creditedPhpTotal: number | undefined;

    if (item.fulfillmentKind === 'wallet_credit' && Number(item.walletCreditPhp) > 0) {
      creditedPhpTotal = Math.round(Number(item.walletCreditPhp) * quantity * 100) / 100;
      dash.walletBalance = Math.round((Number(dash.walletBalance || 0) + creditedPhpTotal) * 100) / 100;
      newTxs.unshift({
        id: makeStoreTxId(),
        walletType: 'wallet',
        kind: 'reward',
        amount: creditedPhpTotal,
        note: `CHOY STORE Voucher Credit: ${item.title} (+₱${creditedPhpTotal.toFixed(2)} · ${redemptionCode})`,
        createdAt: now,
      });
      orderStatus = 'fulfilled';
    } else if (item.fulfillmentKind === 'pro_pass') {
      dash.choyProActive = true;
      if (!dash.choyProActivatedAt) dash.choyProActivatedAt = now;
      dash.subscriptionPlan = 'choy_pro_monthly';
      dash.subscriptionStatus = 'active';
      dash.subscriptionAutoRenew = false;
      const baseMs = Math.max(Date.now(), dash.subscriptionRenewAt ? new Date(dash.subscriptionRenewAt).getTime() || 0 : 0);
      dash.subscriptionRenewAt = new Date(baseMs + 30 * quantity * 24 * 60 * 60 * 1000).toISOString();
      orderStatus = 'fulfilled';
    }

    dash.transactions = [...newTxs, ...dash.transactions].slice(0, 60);

    const updatedItem: StoredChoyStoreItem = {
      ...item,
      stock: Math.max(0, item.stock - quantity),
      redeemedCount: Math.max(0, Number(item.redeemedCount || 0)) + quantity,
      updatedAt: now,
    };
    const nextItems = [...items];
    nextItems[itemIdx] = updatedItem;

    const order: StoredChoyStoreOrder = {
      id: `csord_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      redemptionCode,
      userId: user.id,
      userName: user.name,
      userPhone: user.phone,
      itemId: item.id,
      itemTitle: item.title,
      category: item.category,
      fulfillmentKind: item.fulfillmentKind,
      quantity,
      unitCoinCost,
      totalCoins,
      walletCreditPhp: creditedPhpTotal,
      recipientNote: recipientNote || undefined,
      status: orderStatus,
      adminNote:
        orderStatus === 'fulfilled'
          ? item.fulfillmentKind === 'wallet_credit'
            ? `Credited ₱${creditedPhpTotal?.toFixed(2)} instantly to Choy Wallet.`
            : `Activated ${30 * quantity}-day Choy Pro VIP Pass instantly.`
          : undefined,
      etaMinutes: orderStatus === 'fulfilled' ? 0 : 25,
      statusUpdatedAt: now,
      reviewedBy: orderStatus === 'fulfilled' ? 'Instant Fulfillment' : undefined,
      reviewedAt: orderStatus === 'fulfilled' ? now : undefined,
      createdAt: now,
      updatedAt: now,
    };

    const [savedDash, savedItems, savedOrders] = await Promise.all([
      store.saveUserDashboard(dash),
      store.saveChoyStoreItems(nextItems),
      store.saveChoyStoreOrders([order, ...allOrders]),
    ]);

    await store.recordChoyBankFlow({
      asset: 'coins',
      direction: 'user_out',
      amount: totalCoins,
      userId: user.id,
      userName: user.name,
      source: 'choy_store_redeem',
      note: `CHOY STORE: ${item.title} ×${quantity} (${redemptionCode})`,
    });
    if (creditedPhpTotal && creditedPhpTotal > 0) {
      await store.recordChoyBankFlow({
        asset: 'wallet',
        direction: 'user_in',
        amount: creditedPhpTotal,
        userId: user.id,
        userName: user.name,
        source: 'choy_store_voucher',
        note: `CHOY STORE Voucher Credit: ₱${creditedPhpTotal.toFixed(2)} (${redemptionCode})`,
      });
    }

    broadcastSync('users');
    broadcastSync('store');
    const visibleItems = isAdminUser ? savedItems : savedItems.filter((it) => it.active !== false);
    const myOrders = savedOrders.filter((o) => o.userId === user.id);

    return res.status(201).json({
      ok: true,
      order,
      item: updatedItem,
      items: visibleItems,
      myOrders,
      userDashboard: sanitizeUserDashboardForClient(savedDash),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to redeem item.' });
  }
});

app.get('/api/choy/admin/store/overview', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
  try {
    const [programs, items, orders] = await Promise.all([
      store.getChoyProgramsConfig(),
      store.listChoyStoreItems(),
      store.listChoyStoreOrders(),
    ]);
    return res.json({
      ok: true,
      storeEnabled: programs.featureToggles?.choyStore !== false,
      items,
      orders,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load CHOY STORE admin overview.' });
  }
});

app.post('/api/choy/admin/store/items', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const body = req.body || {};
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 90) : '';
    const description = typeof body.description === 'string' ? body.description.trim().slice(0, 260) : '';
    const category: ChoyStoreCategory = CHOY_STORE_CATEGORIES.has(body.category) ? body.category : 'merch';
    const fulfillmentKind: ChoyStoreFulfillmentKind = CHOY_STORE_FULFILLMENT_KINDS.has(body.fulfillmentKind)
      ? body.fulfillmentKind
      : 'manual';
    const coinCost = Math.round(Number(body.coinCost));
    const stock = Math.max(0, Math.min(100000, Math.round(Number(body.stock ?? 20))));
    const rawCreditPhp = Number(body.walletCreditPhp);
    const walletCreditPhp =
      fulfillmentKind === 'wallet_credit' && Number.isFinite(rawCreditPhp)
        ? Math.max(1, Math.min(100000, Math.round(rawCreditPhp * 100) / 100))
        : undefined;
    const imageKey: ChoyStoreImageKey | undefined = CHOY_STORE_IMAGE_KEYS.has(body.imageKey)
      ? body.imageKey
      : undefined;
    const imageUrl = sanitizeChoyStoreImageUrl(body.imageUrl);

    if (!title || title.length < 2) {
      return res.status(400).json({ error: 'Item title is required.' });
    }
    if (!Number.isFinite(coinCost) || coinCost < 1 || coinCost > 10_000_000) {
      return res.status(400).json({ error: 'Coin cost must be between 1 and 10,000,000 CHOY.' });
    }
    if (fulfillmentKind === 'wallet_credit' && (!walletCreditPhp || walletCreditPhp < 1)) {
      return res.status(400).json({ error: 'Wallet credit amount (PHP) must be at least 1.' });
    }

    const now = new Date().toISOString();
    const newItem: StoredChoyStoreItem = {
      id: `store_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      title,
      description: description || 'Redeemable reward from CHOY STORE.',
      category,
      coinCost,
      stock,
      fulfillmentKind,
      walletCreditPhp,
      imageKey,
      imageUrl,
      featured: Boolean(body.featured),
      active: body.active !== false,
      redeemedCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    const existing = await store.listChoyStoreItems();
    const saved = await store.saveChoyStoreItems([newItem, ...existing]);
    broadcastSync('store');
    return res.status(201).json({ ok: true, item: newItem, items: saved });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create store item.' });
  }
});

app.put('/api/choy/admin/store/items/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const itemId = String(req.params.id || '').trim();
    const items = await store.listChoyStoreItems();
    const idx = items.findIndex((it) => it.id === itemId);
    if (idx === -1) {
      return res.status(404).json({ error: 'Store item not found.' });
    }
    const existing = items[idx];
    const body = req.body || {};

    const nextFulfillment: ChoyStoreFulfillmentKind = CHOY_STORE_FULFILLMENT_KINDS.has(body.fulfillmentKind)
      ? body.fulfillmentKind
      : existing.fulfillmentKind;
    const nextCoinCost =
      body.coinCost !== undefined ? Math.max(1, Math.min(10_000_000, Math.round(Number(body.coinCost)))) : existing.coinCost;
    const nextStock =
      body.stock !== undefined ? Math.max(0, Math.min(100000, Math.round(Number(body.stock)))) : existing.stock;

    const updated: StoredChoyStoreItem = {
      ...existing,
      title: typeof body.title === 'string' && body.title.trim() ? body.title.trim().slice(0, 90) : existing.title,
      description:
        typeof body.description === 'string' && body.description.trim()
          ? body.description.trim().slice(0, 260)
          : existing.description,
      category: CHOY_STORE_CATEGORIES.has(body.category) ? body.category : existing.category,
      fulfillmentKind: nextFulfillment,
      coinCost: Number.isFinite(nextCoinCost) ? nextCoinCost : existing.coinCost,
      stock: Number.isFinite(nextStock) ? nextStock : existing.stock,
      walletCreditPhp:
        nextFulfillment === 'wallet_credit'
          ? (() => {
              const raw = Number(body.walletCreditPhp ?? existing.walletCreditPhp ?? 100);
              return Number.isFinite(raw) ? Math.max(1, Math.min(100000, Math.round(raw * 100) / 100)) : 100;
            })()
          : undefined,
      imageKey: CHOY_STORE_IMAGE_KEYS.has(body.imageKey) ? body.imageKey : existing.imageKey,
      imageUrl: body.imageUrl === '' ? undefined : body.imageUrl !== undefined ? sanitizeChoyStoreImageUrl(body.imageUrl) : existing.imageUrl,
      featured: typeof body.featured === 'boolean' ? body.featured : existing.featured,
      active: typeof body.active === 'boolean' ? body.active : existing.active,
      updatedAt: new Date().toISOString(),
    };

    const nextList = [...items];
    nextList[idx] = updated;
    const saved = await store.saveChoyStoreItems(nextList);
    broadcastSync('store');
    return res.json({ ok: true, item: updated, items: saved });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update store item.' });
  }
});

app.delete('/api/choy/admin/store/items/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const itemId = String(req.params.id || '').trim();
    const items = await store.listChoyStoreItems();
    const nextList = items.filter((it) => it.id !== itemId);
    if (nextList.length === items.length) {
      return res.status(404).json({ error: 'Store item not found.' });
    }
    const saved = await store.saveChoyStoreItems(nextList);
    broadcastSync('store');
    return res.json({ ok: true, items: saved });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete store item.' });
  }
});

app.patch('/api/choy/admin/store/orders/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const adminUser = req.choyUser!;
    const orderId = String(req.params.id || '').trim();
    const rawStatus = String(req.body?.status || '').trim();
    const adminNote = typeof req.body?.adminNote === 'string' ? req.body.adminNote.trim().slice(0, 240) : undefined;
    if (!['pending', 'processing', 'fulfilled', 'cancelled'].includes(rawStatus)) {
      return res.status(400).json({ error: 'Invalid redemption order status.' });
    }

    const [orders, items] = await Promise.all([store.listChoyStoreOrders(), store.listChoyStoreItems()]);
    const idx = orders.findIndex((o) => o.id === orderId);
    if (idx === -1) {
      return res.status(404).json({ error: 'Redemption order not found.' });
    }

    const existing = orders[idx];
    const nextStatus = rawStatus as StoredChoyStoreOrder['status'];
    const now = new Date().toISOString();

    if (existing.status === 'cancelled' && nextStatus !== 'cancelled') {
      return res.status(400).json({ error: 'Cancelled and refunded orders cannot be reopened.' });
    }
    if (nextStatus === 'cancelled' && existing.status === 'fulfilled' && existing.fulfillmentKind !== 'manual') {
      return res.status(400).json({ error: 'Instant fulfilled wallet or VIP redemptions cannot be cancelled after delivery.' });
    }

    if (nextStatus === 'cancelled' && existing.status !== 'cancelled') {
      // Idempotent refund of member's Choy Coins + restore item stock
      const memberDash = await store.getUserDashboard(existing.userId);
      const refundCoins = Math.max(0, Number(existing.totalCoins || 0));
      if (refundCoins > 0) {
        memberDash.choyWalletBalance = Math.round((Number(memberDash.choyWalletBalance || 0) + refundCoins) * 100) / 100;
        memberDash.transactions = [
          {
            id: `tx_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
            walletType: 'choy_wallet' as const,
            kind: 'reward' as const,
            amount: refundCoins,
            note: `CHOY STORE Refund: ${existing.itemTitle} (${existing.redemptionCode})${adminNote ? ` · ${adminNote}` : ''}`,
            createdAt: now,
          },
          ...memberDash.transactions,
        ].slice(0, 60);
        await store.saveUserDashboard(memberDash);
        await store.recordChoyBankFlow({
          asset: 'coins',
          direction: 'user_in',
          amount: refundCoins,
          userId: existing.userId,
          userName: existing.userName,
          source: 'choy_store_refund',
          note: `CHOY STORE Cancelled Refund (${existing.redemptionCode})`,
        });
      }
      const itemIdx = items.findIndex((it) => it.id === existing.itemId);
      if (itemIdx >= 0) {
        const nextItems = [...items];
        nextItems[itemIdx] = {
          ...nextItems[itemIdx],
          stock: nextItems[itemIdx].stock + existing.quantity,
          redeemedCount: Math.max(0, Number(nextItems[itemIdx].redeemedCount || 0) - existing.quantity),
          updatedAt: now,
        };
        await store.saveChoyStoreItems(nextItems);
      }
      broadcastSync('users');
    }

    const riderName =
      typeof req.body?.riderName === 'string' && req.body.riderName.trim()
        ? req.body.riderName.trim().slice(0, 80)
        : existing.riderName || (nextStatus === 'processing' && existing.fulfillmentKind === 'manual' ? 'Kuya Marco (Choy Rider)' : undefined);
    const riderPhone =
      typeof req.body?.riderPhone === 'string' && req.body.riderPhone.trim()
        ? req.body.riderPhone.trim().slice(0, 32)
        : existing.riderPhone;
    const riderNote =
      typeof req.body?.riderNote === 'string' && req.body.riderNote.trim()
        ? req.body.riderNote.trim().slice(0, 180)
        : existing.riderNote;
    const rawEta = req.body?.etaMinutes !== undefined ? Number(req.body.etaMinutes) : undefined;
    const etaMinutes =
      rawEta !== undefined && Number.isFinite(rawEta)
        ? Math.max(0, Math.min(240, Math.round(rawEta)))
        : nextStatus === 'fulfilled' || nextStatus === 'cancelled'
        ? 0
        : nextStatus === 'processing'
        ? existing.etaMinutes ?? 12
        : existing.etaMinutes ?? 25;

    const updatedOrder: StoredChoyStoreOrder = {
      ...existing,
      status: nextStatus,
      adminNote: adminNote !== undefined ? adminNote : existing.adminNote,
      riderName,
      riderPhone,
      riderNote,
      etaMinutes,
      statusUpdatedAt: now,
      reviewedBy: adminUser.name,
      reviewedAt: now,
      updatedAt: now,
    };

    const nextOrders = [...orders];
    nextOrders[idx] = updatedOrder;
    const savedOrders = await store.saveChoyStoreOrders(nextOrders);
    const latestItems = await store.listChoyStoreItems();
    broadcastSync('store');
    return res.json({ ok: true, order: updatedOrder, orders: savedOrders, items: latestItems });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update redemption order.' });
  }
});

/* ==================== USER REFERRALS, ACHIEVEMENTS & CROWN COUPONS ==================== */
function computeUserBadgeAndExp(
  dash: Partial<StoredUserDashboard>,
  qualifiedInviteCount: number,
  claimedAchievementCount: number,
  usedCouponCount: number
) {
  const checkinDay = Math.max(0, Number(dash.dailyCheckinDay || 1) - 1);
  const claimedBadgesCount = Array.isArray(dash.claimedSymbols) ? dash.claimedSymbols.length : 0;
  const kycBonus = dash.kycStatus === 'approved' ? 120 : 0;
  const profileBonus = dash.profileRewardClaimed ? 50 : 0;
  const firstActionsCount =
    (dash.firstFoodOrderClaimed ? 1 : 0) +
    (dash.firstInvestClaimed ? 1 : 0) +
    (dash.firstLoanClaimed ? 1 : 0) +
    (dash.firstAddMusicClaimed ? 1 : 0);

  const inviteExp = qualifiedInviteCount * 100;
  const achievementExp = claimedAchievementCount * 60;
  const checkinExp = checkinDay * 25;
  const badgeExp = claimedBadgesCount * 40;
  const actionExp = firstActionsCount * 45;
  const couponExp = usedCouponCount * 50;

  const totalExp = inviteExp + achievementExp + checkinExp + badgeExp + kycBonus + profileBonus + actionExp + couponExp;

  const BADGE_TIERS = [
    { level: 1, minExp: 0, title: 'Rookie Member', tier: 'starter', icon: 'shield' },
    { level: 2, minExp: 100, title: 'Bronze Scout', tier: 'bronze', icon: 'award' },
    { level: 3, minExp: 250, title: 'Silver Connector', tier: 'silver', icon: 'star' },
    { level: 4, minExp: 450, title: 'Gold Ambassador', tier: 'gold', icon: 'trophy' },
    { level: 5, minExp: 700, title: 'Platinum Champion', tier: 'platinum', icon: 'gem' },
    { level: 6, minExp: 1000, title: 'Diamond Legend', tier: 'diamond', icon: 'crown' },
  ] as const;

  let currentIdx = 0;
  for (let i = 0; i < BADGE_TIERS.length; i++) {
    if (totalExp >= BADGE_TIERS[i].minExp) currentIdx = i;
  }
  const current = BADGE_TIERS[currentIdx];
  const next = BADGE_TIERS[currentIdx + 1] || null;
  const expIntoLevel = totalExp - current.minExp;
  const expSpan = next ? next.minExp - current.minExp : 1;
  const progressPercent = next ? Math.min(100, Math.max(0, Math.round((expIntoLevel / expSpan) * 100))) : 100;

  return {
    totalExp,
    level: current.level,
    badgeTitle: current.title,
    badgeTier: current.tier,
    nextLevel: next ? next.level : null,
    nextBadgeTitle: next ? next.title : null,
    nextLevelExp: next ? next.minExp : current.minExp,
    expToNextLevel: next ? Math.max(0, next.minExp - totalExp) : 0,
    progressPercent,
    expBreakdown: [
      { key: 'invites', label: 'Verified Invites', count: qualifiedInviteCount, exp: inviteExp, rule: '+100 EXP / invite' },
      { key: 'achievements', label: 'Claimed Milestones', count: claimedAchievementCount, exp: achievementExp, rule: '+60 EXP / claim' },
      { key: 'kyc', label: 'Verified KYC Profile', count: kycBonus > 0 ? 1 : 0, exp: kycBonus, rule: '+120 EXP' },
      { key: 'checkins', label: 'Daily Check-In Streak', count: checkinDay, exp: checkinExp, rule: '+25 EXP / day' },
      { key: 'actions', label: 'App First-Actions & Badges', count: firstActionsCount + claimedBadgesCount, exp: actionExp + badgeExp + profileBonus + couponExp, rule: '+40–50 EXP each' },
    ],
    badgeLadder: BADGE_TIERS.map((t) => ({
      level: t.level,
      minExp: t.minExp,
      title: t.title,
      tier: t.tier,
      unlocked: totalExp >= t.minExp,
      isCurrent: t.level === current.level,
    })),
  };
}

function buildClientAchievementPayload(
  state: StoredReferralAchievementState,
  userId: string,
  dash: Partial<StoredUserDashboard>
) {
  const referralCode = state.userCodes[userId] || '';
  const myReferrals = state.referrals
    .filter((r) => r.inviterUserId === userId)
    .sort((a, b) => String(b.registeredAt || '').localeCompare(String(a.registeredAt || '')));
  const qualifiedInviteCount = myReferrals.filter((r) => r.status === 'qualified').length;
  const blockedInviteCount = myReferrals.filter((r) => r.status === 'blocked_duplicate').length;

  const myAchievements = state.achievements.filter((a) => a.userId === userId);
  const myCoupons = state.coupons
    .filter((c) => c.userId === userId)
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'available' ? -1 : 1;
      return String(b.claimedAt || '').localeCompare(String(a.claimedAt || ''));
    });

  const milestones = REFERRAL_MILESTONES.map((def) => {
    const rec = myAchievements.find((a) => a.tier === def.tier) || null;
    const linkedCoupon = rec?.issuedCouponId
      ? myCoupons.find((c) => c.id === rec.issuedCouponId) || null
      : null;
    return {
      tier: def.tier,
      requiredInvites: def.requiredInvites,
      title: def.title,
      description: def.description,
      rewardKind: def.rewardKind,
      coinsAmount: def.coinsAmount,
      crownPlan: def.crownPlan,
      crownLabel: def.crownLabel,
      crownDurationDays: def.crownDurationDays,
      rewardLabel: def.rewardLabel,
      achievementId: rec?.id || null,
      status: rec ? rec.status : ('locked' as const),
      earnedAt: rec?.earnedAt || null,
      claimedAt: rec?.claimedAt || null,
      sourceInviteeName: rec?.sourceInviteeName || null,
      issuedCouponId: rec?.issuedCouponId || null,
      issuedCouponCode: linkedCoupon?.code || null,
      issuedCouponStatus: linkedCoupon?.status || null,
    };
  });

  const unclaimedCount = myAchievements.filter((a) => a.status === 'unclaimed').length;
  const claimedCount = myAchievements.filter((a) => a.status === 'claimed').length;
  const availableCouponCount = myCoupons.filter((c) => c.status === 'available').length;
  const usedCouponCount = myCoupons.filter((c) => c.status === 'used').length;
  const totalCoinsClaimed = myAchievements
    .filter((a) => a.status === 'claimed' && a.rewardKind === 'coins')
    .reduce((sum, a) => sum + Number(a.coinsAmount || 0), 0);

  const expProfile = computeUserBadgeAndExp(dash, qualifiedInviteCount, claimedCount, usedCouponCount);

  // Sanitize referral history (never expose raw IP addresses or full device IDs to client)
  const sanitizedReferrals = myReferrals.map((r) => ({
    id: r.id,
    inviteeName: r.inviteeName,
    status: r.status,
    blockReason: r.blockReason || null,
    registeredAt: r.registeredAt,
    qualifiedAt: r.qualifiedAt || null,
  }));

  return {
    ok: true,
    referralCode,
    qualifiedInviteCount,
    blockedInviteCount,
    unclaimedCount,
    availableCouponCount,
    totalCoinsClaimed,
    expProfile,
    milestones,
    coupons: myCoupons,
    referrals: sanitizedReferrals,
    choyWalletBalance: Number(dash.choyWalletBalance || 0),
    subscriptionPlan: dash.subscriptionPlan || 'free',
    subscriptionStatus: dash.subscriptionStatus || 'active',
    subscriptionRenewAt: dash.subscriptionRenewAt || null,
  };
}

app.get('/api/choy/achievements/state', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const [state, dash] = await Promise.all([
      store.getReferralAchievementState(),
      store.getUserDashboard(user.id),
    ]);
    const ensured = ensureUserReferralCodeInState(state, user.id);
    // Keep milestone achievements synced in case referrals were added
    const newlyAwarded = syncInviterAchievementMilestones(state, user.id);
    if (ensured.changed || newlyAwarded > 0) {
      await store.saveReferralAchievementState(state);
    }
    return res.json(buildClientAchievementPayload(state, user.id, dash));
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load Achievements.' });
  }
});

function verifyCookieMutationOrigin(req: Request): boolean {
  if (req.headers.authorization?.startsWith('Bearer ')) return true;
  if (req.headers['x-requested-with'] === 'XMLHttpRequest') return true;
  const origin = req.headers.origin;
  const expectedHost = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
  if (typeof origin === 'string' && expectedHost) {
    try {
      return new URL(origin).host === expectedHost;
    } catch {
      return false;
    }
  }
  return false;
}

app.post('/api/choy/achievements/:id/claim', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyCookieMutationOrigin(req)) {
      return res.status(403).json({ error: 'Cross-origin request blocked.' });
    }
    const user = req.choyUser!;
    const achievementId = String(req.params.id || '').trim();
    if (!achievementId) {
      return res.status(400).json({ error: 'Achievement ID is required.' });
    }

    const [state, dash] = await Promise.all([
      store.getReferralAchievementState(),
      store.getUserDashboard(user.id),
    ]);

    const idx = state.achievements.findIndex((a) => a.id === achievementId && a.userId === user.id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Achievement reward not found.' });
    }
    const achievement = state.achievements[idx];
    if (achievement.status === 'claimed') {
      return res.status(400).json({ error: 'This achievement reward has already been claimed.' });
    }

    const now = new Date().toISOString();
    let issuedCoupon: StoredCrownCoupon | null = null;
    let savedDash = dash;

    if (achievement.rewardKind === 'coins') {
      const coins = Math.max(0, Math.round(Number(achievement.coinsAmount || 0)));
      if (coins > 0) {
        dash.choyWalletBalance = Math.round((Number(dash.choyWalletBalance || 0) + coins) * 100) / 100;
        dash.transactions = [
          {
            id: `tx_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
            walletType: 'choy_wallet' as const,
            kind: 'reward' as const,
            amount: coins,
            note: `Achievement Claim: ${achievement.title} (+${coins} CHOY)`,
            createdAt: now,
          },
          ...dash.transactions,
        ].slice(0, 60);
        savedDash = await store.saveUserDashboard(dash);
        await store.recordChoyBankFlow({
          asset: 'coins',
          direction: 'user_in',
          amount: coins,
          userId: user.id,
          userName: user.name,
          source: 'referral_achievement',
          note: `Achievement Claim: ${achievement.title} (+${coins} CHOY)`,
        });
      }
      state.achievements[idx] = {
        ...achievement,
        status: 'claimed',
        claimedAt: now,
      };
    } else if (achievement.rewardKind === 'crown_coupon') {
      const crownPlan = achievement.crownPlan === 'vip_supporter' ? 'vip_supporter' : 'starter';
      const crownLabel = crownPlan === 'vip_supporter' ? 'Enterprise Crown' : 'Starter Crown';
      const durationDays = Math.max(1, Number(achievement.crownDurationDays || 30));
      const coupon: StoredCrownCoupon = {
        id: `cpn_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
        code: generateCrownCouponCode(crownPlan),
        userId: user.id,
        achievementId: achievement.id,
        tier: achievement.tier,
        crownPlan,
        title: `1 Month Free ${crownLabel}`,
        crownLabel,
        durationDays,
        status: 'available',
        claimedAt: now,
      };
      issuedCoupon = coupon;
      state.coupons.unshift(coupon);
      state.achievements[idx] = {
        ...achievement,
        status: 'claimed',
        claimedAt: now,
        issuedCouponId: coupon.id,
      };
    }

    await store.saveReferralAchievementState(state);
    broadcastSync('users');
    broadcastSync('achievements');

    return res.json({
      ...buildClientAchievementPayload(state, user.id, savedDash),
      claimedAchievement: state.achievements[idx],
      issuedCoupon,
      userDashboard: sanitizeUserDashboardForClient(savedDash),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to claim achievement.' });
  }
});

app.post('/api/choy/achievements/coupons/:id/use', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyCookieMutationOrigin(req)) {
      return res.status(403).json({ error: 'Cross-origin request blocked.' });
    }
    const user = req.choyUser!;
    const couponId = String(req.params.id || '').trim();
    if (!couponId) {
      return res.status(400).json({ error: 'Coupon ID is required.' });
    }

    const [state, dash] = await Promise.all([
      store.getReferralAchievementState(),
      store.getUserDashboard(user.id),
    ]);

    const idx = state.coupons.findIndex((c) => c.id === couponId && c.userId === user.id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Crown coupon not found in your Card Stock.' });
    }
    const coupon = state.coupons[idx];
    if (coupon.status !== 'available') {
      return res.status(400).json({ error: 'This Crown coupon has already been used.' });
    }

    const now = new Date().toISOString();
    const durationDays = Math.max(1, Number(coupon.durationDays || 30));
    const currentRenewMs = dash.subscriptionRenewAt ? new Date(dash.subscriptionRenewAt).getTime() || 0 : 0;
    const baseMs = Math.max(Date.now(), currentRenewMs);
    const expiresAt = new Date(baseMs + durationDays * 24 * 60 * 60 * 1000).toISOString();

    // Activate crown tier — preserve higher Enterprise tier if already active while adding +30 days
    const targetPlan =
      dash.subscriptionPlan === 'vip_supporter' && dash.subscriptionStatus === 'active' && currentRenewMs > Date.now()
        ? 'vip_supporter'
        : coupon.crownPlan;

    dash.choyProActive = true;
    if (!dash.choyProActivatedAt) dash.choyProActivatedAt = now;
    dash.subscriptionPlan = targetPlan;
    dash.subscriptionStatus = 'active';
    dash.subscriptionAutoRenew = false;
    dash.subscriptionRenewAt = expiresAt;
    dash.transactions = [
      {
        id: `tx_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
        walletType: 'wallet' as const,
        kind: 'subscription' as const,
        amount: 0,
        note: `Crown Coupon Activated: ${coupon.title} (${coupon.code}) · Valid until ${expiresAt.slice(0, 10)}`,
        createdAt: now,
      },
      ...dash.transactions,
    ].slice(0, 60);

    const savedDash = await store.saveUserDashboard(dash);
    const usedCoupon: StoredCrownCoupon = {
      ...coupon,
      status: 'used',
      usedAt: now,
      expiresAt,
    };
    state.coupons[idx] = usedCoupon;
    await store.saveReferralAchievementState(state);

    broadcastSync('users');
    broadcastSync('achievements');

    return res.json({
      ...buildClientAchievementPayload(state, user.id, savedDash),
      activatedCoupon: usedCoupon,
      userDashboard: sanitizeUserDashboardForClient(savedDash),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to activate crown coupon.' });
  }
});

async function finalizePaymentTerminalTransaction(
  txId: string,
  nextStatus: 'approved' | 'rejected',
  actorName: string,
  rejectionReason?: string,
  requestingUserId?: string
): Promise<{
  ok: true;
  transaction: StoredPaymentTerminalTx;
  ownDashboard?: Awaited<ReturnType<typeof store.getUserDashboard>>;
} | {
  ok: false;
  statusCode: number;
  error: string;
}> {
  if (terminalReviewInFlight.has(txId)) {
    return { ok: false, statusCode: 409, error: 'Transaction is currently being processed. Please wait.' };
  }
  terminalReviewInFlight.add(txId);
  try {
    const existing = await store.getPaymentTerminalTransactionById(txId);
    if (!existing) {
      return { ok: false, statusCode: 404, error: 'Payment transaction not found.' };
    }
    if (existing.status !== 'pending' || existing.creditedAt) {
      return { ok: false, statusCode: 400, error: 'This transaction has already been finalized.' };
    }

    const now = new Date().toISOString();
    const updatedTx: StoredPaymentTerminalTx = {
      ...existing,
      status: nextStatus,
      reviewedBy: actorName,
      reviewedAt: now,
      rejectionReason: nextStatus === 'rejected' ? rejectionReason || 'Rejected by Admin' : undefined,
    };

    let updatedOwnDashboard: Awaited<ReturnType<typeof store.getUserDashboard>> | undefined = undefined;

    if (nextStatus === 'approved' && (existing.purpose === 'wallet_topup' || existing.purpose === 'choy_coins')) {
      const targetDash = await store.getUserDashboard(existing.userId);
      const makeWalletTxId = () => `tx_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
      const prependTx = (list: WalletTxItem[], item: WalletTxItem): WalletTxItem[] => [item, ...list].slice(0, 60);

      if (existing.purpose === 'wallet_topup') {
        targetDash.walletBalance = Math.round((targetDash.walletBalance + existing.amountPhp) * 100) / 100;
        targetDash.transactions = prependTx(targetDash.transactions, {
          id: makeWalletTxId(),
          walletType: 'wallet',
          kind: 'topup',
          amount: existing.amountPhp,
          note: `Payment Terminal Top-Up (${existing.referenceCode})`,
          createdAt: now,
        });
      } else if (existing.purpose === 'choy_coins') {
        const programs = await store.getChoyProgramsConfig();
        const coinsToCredit =
          existing.choyCoinsPreview > 0
            ? existing.choyCoinsPreview
            : Math.round(existing.amountPhp * (programs.choyWallet?.conversionRate || 10) * 100) / 100;
        targetDash.choyWalletBalance = Math.round((targetDash.choyWalletBalance + coinsToCredit) * 100) / 100;
        targetDash.transactions = prependTx(targetDash.transactions, {
          id: makeWalletTxId(),
          walletType: 'choy_wallet',
          kind: 'topup',
          amount: coinsToCredit,
          note: `Payment Terminal CHOY Coins (${existing.referenceCode})`,
          createdAt: now,
        });
      }

      const savedDash = await store.saveUserDashboard(targetDash);
      if (existing.purpose === 'wallet_topup') {
        await store.recordChoyBankFlow({
          asset: 'wallet',
          direction: 'user_in',
          amount: existing.amountPhp,
          userId: existing.userId,
          userName: existing.userName,
          source: 'payment_terminal',
          note: `Payment Terminal Choy Wallet Cash-In (${existing.referenceCode})`,
        });
      } else if (existing.purpose === 'choy_coins') {
        const programs = await store.getChoyProgramsConfig();
        const coinsToCredit =
          existing.choyCoinsPreview > 0
            ? existing.choyCoinsPreview
            : Math.round(existing.amountPhp * (programs.choyWallet?.conversionRate || 10) * 100) / 100;
        await store.recordChoyBankFlow({
          asset: 'coins',
          direction: 'user_in',
          amount: coinsToCredit,
          userId: existing.userId,
          userName: existing.userName,
          source: 'payment_terminal',
          note: `Payment Terminal Choy Coins Cash-In (${existing.referenceCode})`,
        });
      }
      updatedTx.creditedAt = now;
      if (requestingUserId && existing.userId === requestingUserId) {
        updatedOwnDashboard = savedDash;
      }
    }

    await store.savePaymentTerminalTransaction(updatedTx);
    broadcastSync('payment_terminal');
    broadcastSync('users');

    return { ok: true, transaction: updatedTx, ownDashboard: updatedOwnDashboard };
  } finally {
    terminalReviewInFlight.delete(txId);
  }
}

function resolveTrustedAppBaseUrl(req: Request): string {
  const configured = (process.env.APP_URL || '').trim().replace(/\/$/, '');
  if (configured.startsWith('https://') || configured.startsWith('http://')) {
    return configured;
  }
  const forwardedHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
    .split(',')[0]
    .trim();
  if (forwardedHost && /^[a-zA-Z0-9.-]+(:\d+)?$/.test(forwardedHost)) {
    const forwardedProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const proto = forwardedProto === 'http' ? 'http' : 'https';
    return `${proto}://${forwardedHost}`;
  }
  return 'http://localhost:3000';
}

app.get('/api/choy/payment-terminal/config', requireAuth, async (_req: AuthedRequest, res: Response) => {
  try {
    const config = await store.getPaymentTerminalConfig();
    const stripeKey = (process.env.STRIPE_SECRET_KEY || '').trim();
    const stripeConfigured = Boolean(stripeKey);
    const stripeConfigIdConfigured = Boolean((process.env.STRIPE_CONFIG_ID || '').trim());
    const stripePublishableKeyConfigured = Boolean(
      (process.env.VITE_STRIPE_PUBLISHABLE_KEY || process.env.STRIPE_PUBLISHABLE_KEY || '').trim()
    );
    const stripeWebhookConfigured = Boolean((process.env.STRIPE_WEBHOOK_SECRET || '').trim());
    const stripeMode = stripeKey.startsWith('sk_live_')
      ? 'live'
      : stripeKey.startsWith('sk_test_')
      ? 'test'
      : stripeConfigured
      ? 'custom'
      : 'unconfigured';
    return res.json({
      config,
      stripeConfigured,
      stripeConfigIdConfigured,
      stripePublishableKeyConfigured,
      stripeWebhookConfigured,
      stripeMode,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load payment terminal config' });
  }
});

app.put('/api/choy/admin/payment-terminal/config', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const sanitized = sanitizePaymentTerminalConfig(req.body);
    const saved = await store.savePaymentTerminalConfig(sanitized);
    broadcastSync('payment_terminal');
    return res.json({ ok: true, config: saved });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save payment terminal config' });
  }
});

app.get('/api/choy/payment-terminal/transactions', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const all = await store.listPaymentTerminalTransactions();
    const transactions = user.role === 'admin' ? all : all.filter((tx) => tx.userId === user.id);
    return res.json({ transactions });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load payment transactions' });
  }
});

interface WalletQrPaymentRequest {
  code: string;
  recipientUserId: string;
  recipientName: string;
  walletType: 'wallet' | 'choy_wallet';
  amountMode: 'fixed' | 'open';
  amount: number;
  note: string;
  status: 'pending' | 'paid' | 'expired';
  createdAtMs: number;
  expiresAtMs: number;
  payerUserId?: string;
  payerName?: string;
  paidAmount?: number;
  paidAt?: string;
  txId?: string;
}

const walletQrRequests = new Map<string, WalletQrPaymentRequest>();
const walletQrProcessingCodes = new Set<string>();
const WALLET_QR_TTL_MS = 15 * 60 * 1000;
const WALLET_QR_CODE_RE = /^WQR-[A-Z0-9]{6,12}$/;

function pruneWalletQrRequests(nowMs = Date.now()) {
  const maxRetentionMs = 24 * 60 * 60 * 1000;
  for (const [code, item] of walletQrRequests.entries()) {
    if (item.status === 'pending' && nowMs > item.expiresAtMs) {
      item.status = 'expired';
    }
    if (nowMs - item.createdAtMs > maxRetentionMs) {
      walletQrRequests.delete(code);
    }
  }
}

function generateWalletQrCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(8);
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `WQR-${suffix}`;
}

app.post('/api/choy/payment-terminal/wallet-qr', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const walletType: 'wallet' | 'choy_wallet' =
      body.walletType === 'choy_wallet' ? 'choy_wallet' : 'wallet';
    const amountMode: 'fixed' | 'open' = body.amountMode === 'open' ? 'open' : 'fixed';
    const rawAmount = Math.round(Number(body.amount) * 100) / 100;
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 120) : '';

    if (amountMode === 'fixed') {
      if (!Number.isFinite(rawAmount) || rawAmount < 1 || rawAmount > 100000) {
        return res.status(400).json({
          error:
            walletType === 'choy_wallet'
              ? 'Enter a valid CHOY Coin amount between 1 and 100,000.'
              : 'Enter a valid amount between ₱1.00 and ₱100,000.00.',
        });
      }
    }

    if (walletType === 'choy_wallet') {
      const programsCfg = await store.getChoyProgramsConfig();
      if (!programsCfg.choyWallet.allowTransfers && user.role !== 'admin') {
        return res.status(403).json({
          error: 'CHOY Coin transfers are currently paused by Admin.',
        });
      }
    }

    const nowMs = Date.now();
    pruneWalletQrRequests(nowMs);

    let code = generateWalletQrCode();
    while (walletQrRequests.has(code)) {
      code = generateWalletQrCode();
    }

    const requestRecord: WalletQrPaymentRequest = {
      code,
      recipientUserId: user.id,
      recipientName: user.name,
      walletType,
      amountMode,
      amount: amountMode === 'fixed' ? rawAmount : 0,
      note,
      status: 'pending',
      createdAtMs: nowMs,
      expiresAtMs: nowMs + WALLET_QR_TTL_MS,
    };

    walletQrRequests.set(code, requestRecord);
    return res.json({ ok: true, request: requestRecord });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to create Wallet QR payment request.',
    });
  }
});

app.get('/api/choy/payment-terminal/wallet-qr/:code', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const rawCode = String(req.params.code || '').trim().toUpperCase();
    if (!WALLET_QR_CODE_RE.test(rawCode)) {
      return res.status(400).json({ error: 'Invalid Wallet QR payment code format.' });
    }

    const nowMs = Date.now();
    pruneWalletQrRequests(nowMs);
    const record = walletQrRequests.get(rawCode);
    if (!record) {
      return res.status(404).json({ error: 'Wallet QR payment request not found or expired.' });
    }

    if (record.status === 'pending' && nowMs > record.expiresAtMs) {
      record.status = 'expired';
    }

    let ownDashboard: ClientSafeUserDashboard | undefined;
    if (record.status === 'paid' && record.recipientUserId === user.id) {
      const latestDash = await store.getUserDashboard(user.id);
      ownDashboard = sanitizeUserDashboardForClient(latestDash);
    }

    const canSeeSettlementDetails =
      user.role === 'admin' ||
      record.recipientUserId === user.id ||
      record.payerUserId === user.id;

    const responseRecord: WalletQrPaymentRequest = canSeeSettlementDetails
      ? record
      : {
          code: record.code,
          recipientUserId: record.recipientUserId,
          recipientName: record.recipientName,
          walletType: record.walletType,
          amountMode: record.amountMode,
          amount: record.amount,
          note: record.note,
          status: record.status,
          createdAtMs: record.createdAtMs,
          expiresAtMs: record.expiresAtMs,
        };

    return res.json({
      ok: true,
      request: responseRecord,
      isSelf: record.recipientUserId === user.id,
      ownDashboard,
    });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to load Wallet QR payment request.',
    });
  }
});

app.post('/api/choy/payment-terminal/wallet-qr/:code/pay', requireAuth, async (req: AuthedRequest, res: Response) => {
  const user = req.choyUser!;
  const rawCode = String(req.params.code || '').trim().toUpperCase();
  if (!WALLET_QR_CODE_RE.test(rawCode)) {
    return res.status(400).json({ error: 'Invalid Wallet QR payment code format.' });
  }

  if (walletQrProcessingCodes.has(rawCode)) {
    return res.status(409).json({ error: 'This QR payment is already being processed.' });
  }

  walletQrProcessingCodes.add(rawCode);
  try {
    const nowMs = Date.now();
    pruneWalletQrRequests(nowMs);
    const record = walletQrRequests.get(rawCode);
    if (!record) {
      return res.status(404).json({ error: 'Wallet QR payment request not found.' });
    }
    if (record.status === 'paid') {
      return res.status(409).json({ error: 'This Wallet QR payment has already been completed.' });
    }
    if (record.status === 'expired' || nowMs > record.expiresAtMs) {
      record.status = 'expired';
      return res.status(410).json({ error: 'This Wallet QR code has expired. Ask the recipient for a fresh QR.' });
    }
    if (record.recipientUserId === user.id) {
      return res.status(400).json({ error: 'You cannot pay your own Wallet QR code.' });
    }

    // Server enforces fixed amount when amountMode === 'fixed'
    const payAmount =
      record.amountMode === 'fixed'
        ? record.amount
        : Math.round(Number(req.body?.amount) * 100) / 100;

    if (!Number.isFinite(payAmount) || payAmount < 1 || payAmount > 100000) {
      return res.status(400).json({
        error:
          record.walletType === 'choy_wallet'
            ? 'Enter a valid CHOY Coin amount between 1 and 100,000.'
            : 'Enter a valid amount between ₱1.00 and ₱100,000.00.',
      });
    }

    const allUsers = await store.listUsers(true);
    const recipient = allUsers.find((u) => u.id === record.recipientUserId);
    if (!recipient) {
      return res.status(404).json({ error: 'Recipient account no longer exists.' });
    }

    const payerDash = await store.getUserDashboard(user.id);
    if (record.walletType === 'wallet') {
      if (payerDash.walletBalance < payAmount) {
        return res.status(400).json({ error: 'Insufficient Cash Wallet balance to complete this QR payment.' });
      }
      payerDash.walletBalance = Math.round((payerDash.walletBalance - payAmount) * 100) / 100;
    } else {
      const programsCfg = await store.getChoyProgramsConfig();
      if (!programsCfg.choyWallet.allowTransfers && user.role !== 'admin') {
        return res.status(403).json({ error: 'CHOY Coin transfers are currently paused by Admin.' });
      }
      if (payerDash.choyWalletBalance < payAmount) {
        return res.status(400).json({ error: 'Insufficient CHOY Wallet balance to complete this QR payment.' });
      }
      payerDash.choyWalletBalance = Math.round((payerDash.choyWalletBalance - payAmount) * 100) / 100;
    }

    const nowIso = new Date(nowMs).toISOString();
    const txId = `tx_wqr_${nowMs.toString(36)}_${crypto.randomBytes(3).toString('hex')}`;
    const prependTx = (list: WalletTxItem[], item: WalletTxItem): WalletTxItem[] => [item, ...list].slice(0, 60);
    const qrNote = record.note ? `QR Pay (${record.code}): ${record.note}` : `QR Pay (${record.code})`;

    payerDash.transactions = prependTx(payerDash.transactions, {
      id: txId,
      walletType: record.walletType,
      kind: 'transfer_out',
      amount: -payAmount,
      note: qrNote,
      counterparty: recipient.name,
      createdAt: nowIso,
    });
    const savedPayerDash = await store.saveUserDashboard(payerDash);

    const recipientDash = await store.getUserDashboard(recipient.id);
    if (record.walletType === 'wallet') {
      recipientDash.walletBalance = Math.round((recipientDash.walletBalance + payAmount) * 100) / 100;
    } else {
      recipientDash.choyWalletBalance = Math.round((recipientDash.choyWalletBalance + payAmount) * 100) / 100;
    }
    recipientDash.transactions = prependTx(recipientDash.transactions, {
      id: `${txId}_rcpt`,
      walletType: record.walletType,
      kind: 'transfer_in',
      amount: payAmount,
      note: qrNote,
      counterparty: user.name,
      createdAt: nowIso,
    });
    await store.saveUserDashboard(recipientDash);

    record.status = 'paid';
    record.payerUserId = user.id;
    record.payerName = user.name;
    record.paidAmount = payAmount;
    record.paidAt = nowIso;
    record.txId = txId;

    broadcastSync('users');

    const safePayerDash = sanitizeUserDashboardForClient(savedPayerDash);
    return res.json({
      ok: true,
      request: record,
      userDashboard: safePayerDash,
      txId,
    });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to process Wallet QR payment.',
    });
  } finally {
    walletQrProcessingCodes.delete(rawCode);
  }
});

app.post('/api/choy/payment-terminal/charge', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const config = await store.getPaymentTerminalConfig();
    if (!config.enabled && user.role !== 'admin') {
      return res.status(503).json({ error: 'Online Payment Terminal is currently paused by Admin.' });
    }

    const rawPurpose = String(req.body?.purpose || 'wallet_topup').trim();
    const validPurposes: PaymentTerminalPurpose[] = ['wallet_topup', 'choy_coins', 'order_payment', 'pos_payment'];
    if (!validPurposes.includes(rawPurpose as PaymentTerminalPurpose)) {
      return res.status(400).json({ error: 'Invalid payment purpose.' });
    }
    const purpose = rawPurpose as PaymentTerminalPurpose;

    const rawChannel = String(req.body?.channel || 'gcash').trim();
    const validChannels: PaymentTerminalChannelId[] = ['gcash', 'maya', 'qrph', 'bank_transfer', 'online_card'];
    if (!validChannels.includes(rawChannel as PaymentTerminalChannelId)) {
      return res.status(400).json({ error: 'Invalid online payment channel.' });
    }
    const channel = rawChannel as PaymentTerminalChannelId;

    const channelEnabledMap: Record<PaymentTerminalChannelId, boolean> = {
      gcash: config.gcashEnabled,
      maya: config.mayaEnabled,
      qrph: config.qrphEnabled,
      bank_transfer: config.bankEnabled,
      online_card: config.onlineCardEnabled,
    };
    if (!channelEnabledMap[channel]) {
      return res.status(400).json({ error: 'Selected payment channel is currently disabled by Admin.' });
    }

    const amountPhp = Math.round(Number(req.body?.amountPhp) * 100) / 100;
    if (!Number.isFinite(amountPhp) || amountPhp < config.minAmountPhp || amountPhp > config.maxAmountPhp) {
      return res.status(400).json({
        error: `Enter an amount between ₱${config.minAmountPhp.toLocaleString()} and ₱${config.maxAmountPhp.toLocaleString()}.`,
      });
    }

    const feePhp = Math.round(((amountPhp * config.convenienceFeePercent) / 100) * 100) / 100;
    const totalPhp = Math.round((amountPhp + feePhp) * 100) / 100;

    const programs = await store.getChoyProgramsConfig();
    const conversionRate = programs.choyWallet?.conversionRate || 10;
    const choyCoinsPreview = purpose === 'choy_coins' ? Math.round(amountPhp * conversionRate * 100) / 100 : 0;

    let payerReference =
      typeof req.body?.payerReference === 'string' ? req.body.payerReference.trim().slice(0, 80) : '';
    const customerName =
      typeof req.body?.customerName === 'string' && req.body.customerName.trim()
        ? req.body.customerName.trim().slice(0, 80)
        : user.name;
    const customerContact =
      typeof req.body?.customerContact === 'string' && req.body.customerContact.trim()
        ? req.body.customerContact.trim().slice(0, 40)
        : user.phone || '';
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 240) : '';
    const receiptImageUrl = sanitizeTerminalReceiptUrl(req.body?.receiptImageUrl);

    if (channel !== 'online_card' && !payerReference && !receiptImageUrl) {
      return res.status(400).json({
        error: 'Please enter your payment Reference Number or upload a payment receipt screenshot.',
      });
    }
    const paymentOtpCheck = await verifyAndConsumePaymentOtp(user.id, 'payment', req.body?.otpToken);
    if (!paymentOtpCheck.ok) {
      return res.status(403).json({ error: paymentOtpCheck.error });
    }

    const now = new Date().toISOString();
    const refSuffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const referenceCode = `CHOY-${Date.now().toString(36).toUpperCase().slice(-6)}-${refSuffix}`;
    const txId = `ptx_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;

    let checkoutUrl: string | undefined;
    let gatewayNotice: string | undefined;
    const stripeKey = (process.env.STRIPE_SECRET_KEY || '').trim();
    const stripeConfigId = (process.env.STRIPE_CONFIG_ID || '').trim();

    if (channel === 'online_card' && stripeKey) {
      try {
        const purposeLabels: Record<PaymentTerminalPurpose, string> = {
          wallet_topup: 'Choy Cash Wallet Top-Up',
          choy_coins: 'Choy Coins Purchase',
          order_payment: 'Choy Marketplace Order Payment',
          pos_payment: 'Choy POS Direct Payment',
        };
        const appUrl = resolveTrustedAppBaseUrl(req);
        const unitAmountCentavos = Math.round(totalPhp * 100);

        const params = new URLSearchParams();
        params.set('mode', 'payment');
        params.set('client_reference_id', referenceCode);
        params.set(
          'success_url',
          `${appUrl}/?stripe_tx=${encodeURIComponent(txId)}&stripe_session_id={CHECKOUT_SESSION_ID}`
        );
        params.set('cancel_url', `${appUrl}/?stripe_cancelled=1&stripe_tx=${encodeURIComponent(txId)}`);
        params.set('line_items[0][price_data][currency]', 'php');
        params.set('line_items[0][price_data][unit_amount]', String(unitAmountCentavos));
        params.set('line_items[0][price_data][product_data][name]', `${purposeLabels[purpose]} (${referenceCode})`);
        params.set(
          'line_items[0][price_data][product_data][description]',
          note ? `${config.merchantName} • ${note}` : `${config.merchantName} • Terminal ${config.terminalId}`
        );
        params.set('line_items[0][quantity]', '1');
        params.set('metadata[txId]', txId);
        params.set('metadata[referenceCode]', referenceCode);
        params.set('metadata[userId]', user.id);
        params.set('metadata[purpose]', purpose);
        params.set('metadata[customerName]', customerName);

        if (stripeConfigId.startsWith('pmc_')) {
          params.set('payment_method_configuration', stripeConfigId);
        } else {
          params.set('payment_method_types[0]', 'card');
        }

        const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${stripeKey}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: params.toString(),
        });

        const stripeData = (await stripeRes.json().catch(() => ({}))) as {
          id?: string;
          url?: string;
          error?: { message?: string };
        };

        if (stripeRes.ok && typeof stripeData.url === 'string' && stripeData.url.startsWith('https://')) {
          checkoutUrl = stripeData.url;
          if (typeof stripeData.id === 'string' && /^cs_(test|live)_[a-zA-Z0-9_]+$/.test(stripeData.id)) {
            payerReference = stripeData.id;
          }
          gatewayNotice = 'Stripe Checkout session ready! Open Stripe Checkout to complete your secure payment.';
        } else {
          const reason = stripeData.error?.message || `HTTP ${stripeRes.status}`;
          await store.appendErrorLog({
            source: 'stripe_webhook',
            severity: 'error',
            message: `Stripe Checkout session creation failed for ${referenceCode}: ${reason}`,
          });
          gatewayNotice = `Stripe Checkout could not be initialized (${reason}); payment logged as pending for verification.`;
        }
      } catch (err: unknown) {
        await store.appendErrorLog({
          source: 'stripe_webhook',
          severity: 'error',
          message: `Stripe API unreachable for ${referenceCode}: ${err instanceof Error ? err.message : 'Network error'}`,
        });
        gatewayNotice = 'Stripe gateway unreachable right now; payment logged as pending for manual verification.';
      }
    }

    const newTx: StoredPaymentTerminalTx = {
      id: txId,
      referenceCode,
      userId: user.id,
      userName: user.name,
      userPhone: user.phone,
      purpose,
      channel,
      amountPhp,
      feePhp,
      totalPhp,
      choyCoinsPreview,
      payerReference,
      customerName,
      customerContact,
      note,
      receiptImageUrl,
      checkoutUrl,
      status: 'pending',
      createdAt: now,
    };

    await store.savePaymentTerminalTransaction(newTx);
    broadcastSync('payment_terminal');

    return res.status(201).json({
      ok: true,
      transaction: newTx,
      gatewayNotice,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create payment transaction' });
  }
});

app.post(
  '/api/choy/payment-terminal/transactions/:id/verify-stripe',
  requireAuth,
  async (req: AuthedRequest, res: Response) => {
    try {
      const user = req.choyUser!;
      const txId = String(req.params.id || '').trim();
      if (!txId) {
        return res.status(400).json({ error: 'Transaction ID is required.' });
      }
      const stripeKey = (process.env.STRIPE_SECRET_KEY || '').trim();
      if (!stripeKey) {
        return res.status(503).json({ error: 'Stripe is not configured on the server.' });
      }

      const existing = await store.getPaymentTerminalTransactionById(txId);
      if (!existing) {
        return res.status(404).json({ error: 'Payment transaction not found.' });
      }
      if (existing.userId !== user.id && user.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized to verify this transaction.' });
      }
      if (existing.status === 'approved') {
        const ownDashboard = existing.userId === user.id ? await store.getUserDashboard(user.id) : undefined;
        return res.json({ ok: true, paid: true, transaction: existing, ownDashboard });
      }
      if (existing.status === 'rejected') {
        return res.status(400).json({ error: 'This transaction was already rejected.' });
      }

      const candidateSessionId = String(existing.payerReference || req.body?.sessionId || '').trim();
      if (!/^cs_(test|live)_[a-zA-Z0-9_]+$/.test(candidateSessionId)) {
        return res.status(400).json({ error: 'No valid Stripe Checkout Session is linked to this transaction.' });
      }

      const stripeRes = await fetch(
        `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(candidateSessionId)}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${stripeKey}`,
          },
        }
      );
      const sessionData = (await stripeRes.json().catch(() => ({}))) as {
        id?: string;
        payment_status?: string;
        status?: string;
        amount_total?: number;
        currency?: string;
        metadata?: Record<string, string>;
        error?: { message?: string };
      };

      if (!stripeRes.ok) {
        return res.status(502).json({
          error: sessionData.error?.message || 'Could not retrieve Stripe Checkout Session status.',
        });
      }

      const metaTxId = String(sessionData.metadata?.txId || '').trim();
      const metaUserId = String(sessionData.metadata?.userId || '').trim();
      const expectedCentavos = Math.round(existing.totalPhp * 100);
      const currencyOk = String(sessionData.currency || '').toLowerCase() === 'php';

      if (metaTxId !== existing.id || metaUserId !== existing.userId || !currencyOk) {
        return res.status(400).json({ error: 'Stripe Checkout Session does not match this payment transaction.' });
      }

      if (sessionData.payment_status === 'paid' && Number(sessionData.amount_total) === expectedCentavos) {
        const result = await finalizePaymentTerminalTransaction(
          existing.id,
          'approved',
          'Stripe Checkout',
          undefined,
          user.id
        );
        if (!result.ok) {
          const refreshed = await store.getPaymentTerminalTransactionById(existing.id);
          if (refreshed?.status === 'approved') {
            const ownDashboard = refreshed.userId === user.id ? await store.getUserDashboard(user.id) : undefined;
            return res.json({ ok: true, paid: true, transaction: refreshed, ownDashboard });
          }
          return res.status(result.statusCode).json({ error: result.error });
        }
        return res.json({
          ok: true,
          paid: true,
          transaction: result.transaction,
          ownDashboard: result.ownDashboard,
        });
      }

      return res.json({
        ok: true,
        paid: false,
        paymentStatus: sessionData.payment_status || sessionData.status || 'unpaid',
        transaction: existing,
      });
    } catch (err: unknown) {
      return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to verify Stripe payment.' });
    }
  }
);

app.post(
  '/api/choy/admin/payment-terminal/transactions/:id/status',
  requireAuth,
  requireAdmin,
  async (req: AuthedRequest, res: Response) => {
    const txId = String(req.params.id || '').trim();
    if (!txId) {
      return res.status(400).json({ error: 'Transaction ID is required.' });
    }
    try {
      const admin = req.choyUser!;
      const nextStatus = req.body?.status === 'approved' ? 'approved' : req.body?.status === 'rejected' ? 'rejected' : '';
      if (!nextStatus) {
        return res.status(400).json({ error: 'Status must be approved or rejected.' });
      }
      const rejectionReason =
        typeof req.body?.rejectionReason === 'string' ? req.body.rejectionReason.trim().slice(0, 200) : '';

      const result = await finalizePaymentTerminalTransaction(
        txId,
        nextStatus,
        admin.name,
        rejectionReason,
        admin.id
      );
      if (!result.ok) {
        return res.status(result.statusCode).json({ error: result.error });
      }

      return res.json({
        ok: true,
        transaction: result.transaction,
        ownDashboard: result.ownDashboard,
      });
    } catch (err: unknown) {
      return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update payment status' });
    }
  }
);

// ============================================================================
// WELCOME GREETING VOICE TTS ("WELCOME TO CHOY CHAT") & PROMO AI VOICEOVER
// ============================================================================
let cachedWelcomeWav: Buffer | null = null;

function ensureWavBuffer(rawBuf: Buffer, mimeType?: string): Buffer {
  if (rawBuf.length >= 12 && rawBuf.subarray(0, 4).toString('ascii') === 'RIFF') {
    return rawBuf;
  }
  const alignedBuf = rawBuf.length % 2 === 1 ? rawBuf.subarray(0, rawBuf.length - 1) : rawBuf;
  const rateMatch = typeof mimeType === 'string' ? mimeType.match(/rate=(\d+)/i) : null;
  const sampleRate = rateMatch ? Math.max(8000, Math.min(96000, Number(rateMatch[1]) || 24000)) : 24000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + alignedBuf.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(alignedBuf.length, 40);
  return Buffer.concat([header, alignedBuf]);
}

let preferredTtsAttemptIdx = 0;

async function synthesizeGeminiSpeechWav(params: {
  apiKey: string;
  text: string;
  voiceName: string;
  styleHint?: string;
}): Promise<Buffer> {
  const attempts: Array<{
    label: string;
    apiVersion: string;
    model: string;
    useSpeechConfig: boolean;
  }> = [
    { label: 'lite-tts-v1alpha-voice', apiVersion: 'v1alpha', model: 'gemini-3.8-flash-lite-tts', useSpeechConfig: true },
    { label: 'flash-tts-v1alpha-voice', apiVersion: 'v1alpha', model: 'gemini-3.8-flash-tts', useSpeechConfig: true },
    { label: '2.5-flash-tts-v1alpha-voice', apiVersion: 'v1alpha', model: 'gemini-2.5-flash-preview-tts', useSpeechConfig: true },
    { label: '2.5-flash-tts-v1beta-voice', apiVersion: 'v1beta', model: 'gemini-2.5-flash-preview-tts', useSpeechConfig: true },
    { label: 'lite-tts-v1alpha-audio', apiVersion: 'v1alpha', model: 'gemini-3.8-flash-lite-tts', useSpeechConfig: false },
    { label: 'flash-tts-v1alpha-audio', apiVersion: 'v1alpha', model: 'gemini-3.8-flash-tts', useSpeechConfig: false },
    { label: '2.5-pro-tts-v1alpha-voice', apiVersion: 'v1alpha', model: 'gemini-2.5-pro-preview-tts', useSpeechConfig: true },
  ];

  const orderedIndices = [
    preferredTtsAttemptIdx % attempts.length,
    ...attempts.map((_, idx) => idx).filter((idx) => idx !== preferredTtsAttemptIdx % attempts.length),
  ];

  const attemptErrors: string[] = [];

  for (const idx of orderedIndices) {
    const attempt = attempts[idx];
    try {
      const ai = new GoogleGenAI({
        apiKey: params.apiKey,
        httpOptions: {
          apiVersion: attempt.apiVersion,
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
      const promptText = params.styleHint
        ? `Speak clearly and smoothly without pauses or stuttering in a ${params.styleHint} voice: ${params.text}`
        : params.text;

      const response = await ai.models.generateContent({
        model: attempt.model,
        contents: [
          {
            role: 'user',
            parts: [{ text: promptText }],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          ...(attempt.useSpeechConfig
            ? {
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: params.voiceName },
                  },
                },
              }
            : {}),
        },
      });
      const parts = response.candidates?.[0]?.content?.parts || [];
      const audioParts = parts
        .map((p) => p?.inlineData)
        .filter((d): d is NonNullable<typeof d> => Boolean(d?.data));
      if (audioParts.length === 0) {
        throw new Error(`Model ${attempt.model} returned empty audio.`);
      }
      preferredTtsAttemptIdx = idx;
      const mimeType = audioParts[0].mimeType;
      const rawBuf =
        audioParts.length === 1
          ? Buffer.from(audioParts[0].data!, 'base64')
          : Buffer.concat(
              audioParts.map((ap) => {
                const b = Buffer.from(ap.data!, 'base64');
                // Strip duplicate RIFF headers if concatenating multiple WAV chunks
                if (b.length > 44 && b.subarray(0, 4).toString('ascii') === 'RIFF') {
                  return b.subarray(44);
                }
                return b;
              })
            );
      return ensureWavBuffer(rawBuf, mimeType);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      attemptErrors.push(`${attempt.label}: ${msg.slice(0, 180)}`);
    }
  }

  throw new Error(attemptErrors.join(' | '));
}

app.get('/api/tts/welcome', requireAuth, async (_req: AuthedRequest, res: Response) => {
  try {
    if (cachedWelcomeWav) {
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'private, max-age=86400');
      return res.send(cachedWelcomeWav);
    }
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return res.status(503).json({ error: 'Voice synthesis API key not configured; use browser speech fallback.' });
    }
    cachedWelcomeWav = await synthesizeGeminiSpeechWav({
      apiKey,
      text: 'Welcome to Choy Chat!',
      voiceName: 'Kore',
      styleHint: 'warm, cheerful, welcoming host',
    });
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    return res.send(cachedWelcomeWav);
  } catch (err: unknown) {
    return res.status(502).json({
      error: err instanceof Error ? err.message : 'Could not synthesize welcome voice.',
    });
  }
});

// ============================================================================
// PROMO AD SCRIPT & VIDEO AI VOICEOVER TTS (CACHED & RATE-LIMITED)
// ============================================================================
const promoTtsCache = new Map<string, Buffer>();
const promoTtsRateMap = new Map<string, number[]>();
const ALLOWED_PROMO_VOICES = new Set(['Kore', 'Puck', 'Zephyr', 'Fenrir', 'Charon']);
const PROMO_TTS_DISK_DIR = path.join(os.tmpdir(), 'choy_promo_tts_cache');
try {
  fs.mkdirSync(PROMO_TTS_DISK_DIR, { recursive: true });
} catch {
  // ignore tmpdir errors
}

app.post('/api/tts/promo-voice', async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyCookieCsrf(req)) {
      return res.status(403).json({ error: 'Forbidden: cross-origin promo voice requests are not allowed.' });
    }

    const clientIp = (
      (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ||
      req.ip ||
      'unknown'
    ).slice(0, 80);
    const nowMs = Date.now();
    const recentHits = (promoTtsRateMap.get(clientIp) || []).filter((ts) => nowMs - ts < 5 * 60 * 1000);
    if (recentHits.length >= 60) {
      return res.status(429).json({ error: 'Too many voiceover requests. Please wait a minute and try again.' });
    }
    recentHits.push(nowMs);
    promoTtsRateMap.set(clientIp, recentHits);

    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const cleanText = rawText
      .replace(/\[[^\]]+\]/g, ' ')
      .replace(/https?:\/\/\S+/gi, 'the link below')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 1000);

    if (!cleanText || cleanText.length < 4) {
      return res.status(400).json({ error: 'Enter at least 4 characters of promo text for voiceover.' });
    }

    const rawVoice = typeof req.body?.voiceName === 'string' ? req.body.voiceName.trim() : 'Kore';
    const voiceName = ALLOWED_PROMO_VOICES.has(rawVoice) ? rawVoice : 'Kore';
    const rawStyle = typeof req.body?.style === 'string' ? req.body.style.trim() : '';
    const style = (rawStyle || 'upbeat, friendly commercial narrator').slice(0, 160);

    const cacheKey = crypto
      .createHash('sha256')
      .update(`${voiceName}|${style}|${cleanText}`)
      .digest('hex');

    const cachedWav = promoTtsCache.get(cacheKey);
    if (cachedWav) {
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'private, max-age=86400');
      return res.send(cachedWav);
    }

    const diskPath = path.join(PROMO_TTS_DISK_DIR, `${cacheKey}.wav`);
    try {
      if (fs.existsSync(diskPath)) {
        const diskBuf = fs.readFileSync(diskPath);
        if (diskBuf.length > 200) {
          promoTtsCache.set(cacheKey, diskBuf);
          res.setHeader('Content-Type', 'audio/wav');
          res.setHeader('Cache-Control', 'private, max-age=86400');
          return res.send(diskBuf);
        }
      }
    } catch {
      // ignore disk read errors
    }

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return res.status(503).json({
        error: 'Server Gemini TTS key is not configured. Using browser voice fallback during preview.',
      });
    }

    const wavBuffer = await synthesizeGeminiSpeechWav({
      apiKey,
      text: cleanText,
      voiceName,
      styleHint: style,
    });

    if (promoTtsCache.size >= 48) {
      const oldestKey = promoTtsCache.keys().next().value;
      if (oldestKey) promoTtsCache.delete(oldestKey);
    }
    promoTtsCache.set(cacheKey, wavBuffer);
    try {
      fs.writeFileSync(diskPath, wavBuffer);
    } catch {
      // ignore disk write errors
    }

    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'private, max-age=86400');
    return res.send(wavBuffer);
  } catch (err: unknown) {
    return res.status(502).json({
      error: err instanceof Error ? err.message : 'Could not generate promo voiceover.',
    });
  }
});

// ============================================================================
// GAMES CHOY WALLET WAGER & AUTO-CREDIT WINNER WALLET SYNC
// ============================================================================
app.post('/api/choy/games/wager', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const actor = req.choyUser!;
    const amountPhp = Math.round(Number(req.body?.amountPhp ?? req.body?.amount) * 100) / 100;
    const gameLabel = String(req.body?.gameLabel || 'Slot Wager').trim().slice(0, 80);
    const note = String(req.body?.note || '').trim().slice(0, 180);

    if (!Number.isFinite(amountPhp) || amountPhp < 0.5 || amountPhp > 50000) {
      return res.status(400).json({ error: 'Invalid wager amount. Bet must be between ₱0.50 and ₱50,000.' });
    }

    const dash = await store.getUserDashboard(actor.id);
    if (!Number.isFinite(dash.walletBalance) || dash.walletBalance < amountPhp) {
      return res.status(400).json({
        error: `Insufficient Choy Wallet balance! You have ₱${Number(dash.walletBalance || 0).toFixed(2)}. Convert Choy Coins or top up your Choy Wallet.`,
      });
    }

    const now = new Date().toISOString();
    dash.walletBalance = Math.round((dash.walletBalance - amountPhp) * 100) / 100;
    dash.transactions = [
      {
        id: `gwag_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
        walletType: 'wallet' as const,
        kind: 'transfer_out' as const,
        amount: -amountPhp,
        note: note || `${gameLabel} Bet (₱${amountPhp.toFixed(2)})`,
        createdAt: now,
      },
      ...dash.transactions,
    ].slice(0, 60);

    const saved = await store.saveUserDashboard(dash);
    const sanitized = sanitizeUserDashboardForClient(saved);
    broadcastSync('users');
    return res.json({
      ok: true,
      userDashboard: sanitized,
      ownDashboard: sanitized,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to place wager.' });
  }
});

app.post('/api/choy/games/credit-win', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const actor = req.choyUser!;
    const requestedTargetId =
      actor.role === 'admin' && typeof req.body?.targetUserId === 'string' && req.body.targetUserId.trim()
        ? req.body.targetUserId.trim()
        : actor.id;
    const amountPhp = Math.round(Number(req.body?.amountPhp) * 100) / 100;
    const gameLabel = String(req.body?.gameLabel || 'Game Win').trim().slice(0, 80);
    const note = String(req.body?.note || '').trim().slice(0, 180);

    if (!Number.isFinite(amountPhp) || amountPhp <= 0 || amountPhp > 500000) {
      return res.status(400).json({ error: 'Invalid payout amount.' });
    }

    const dash = await store.getUserDashboard(requestedTargetId);
    const now = new Date().toISOString();
    dash.walletBalance = Math.round((dash.walletBalance + amountPhp) * 100) / 100;
    dash.transactions = [
      {
        id: `gwin_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
        walletType: 'wallet' as const,
        kind: 'reward' as const,
        amount: amountPhp,
        note: note || `${gameLabel} Auto-Credit Payout`,
        createdAt: now,
      },
      ...dash.transactions,
    ].slice(0, 60);

    const saved = await store.saveUserDashboard(dash);
    const sanitized = requestedTargetId === actor.id ? sanitizeUserDashboardForClient(saved) : undefined;
    broadcastSync('users');
    return res.json({
      ok: true,
      creditedUserId: requestedTargetId,
      ownDashboard: sanitized,
      userDashboard: sanitized,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to credit game payout.' });
  }
});

// ============================================================================
// EMPLOYEE DTR SUBSCRIPTION (30-DAY FREE TRIAL + AUTO-DEDUCT) & WORKSPACE APIs
// ============================================================================
const DTR_PLAN_CATALOG = {
  starter: { label: 'Starter Plan', pricePhp: 299, maxEmployees: 20 },
  pro: { label: 'Pro Plan', pricePhp: 799, maxEmployees: 50 },
  enterprise: { label: 'Enterprise Plan', pricePhp: 1299, maxEmployees: Infinity },
} as const;

async function processDueTrialAutoDeduct(userId: string) {
  const dash = await store.getUserDashboard(userId);
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  let changed = false;

  // Check General Choy Subscription trial auto-deduct
  if (
    dash.subscriptionStatus === 'trialing' &&
    dash.subscriptionAutoRenew &&
    dash.subscriptionTrialEndsAt &&
    Date.parse(dash.subscriptionTrialEndsAt) <= nowMs
  ) {
    const programsCfg = await store.getChoyProgramsConfig();
    const pricePhp =
      dash.subscriptionPlan === 'starter'
        ? programsCfg.choyPro.starterPhp
        : dash.subscriptionPlan === 'choy_pro_annual'
        ? programsCfg.choyPro.annualPhp
        : dash.subscriptionPlan === 'vip_supporter'
        ? programsCfg.choyPro.vipPhp
        : programsCfg.choyPro.monthlyPhp;
    if (dash.walletBalance >= pricePhp) {
      dash.walletBalance = Math.round((dash.walletBalance - pricePhp) * 100) / 100;
      dash.subscriptionStatus = 'active';
      dash.subscriptionRenewAt = new Date(nowMs + 30 * 24 * 60 * 60 * 1000).toISOString();
      dash.transactions = [
        {
          id: `sub_auto_${Date.now().toString(36)}`,
          walletType: 'wallet' as const,
          kind: 'subscription' as const,
          amount: -pricePhp,
          note: `Auto-Deduct after Free Trial (${dash.subscriptionPlan})`,
          createdAt: nowIso,
        },
        ...dash.transactions,
      ].slice(0, 60);
      changed = true;
    }
  }

  // Check Employee DTR 31-day free trial auto-deduct
  const dtrSub = dash.dtrSubscription;
  if (
    dtrSub &&
    dtrSub.status === 'trialing' &&
    dtrSub.autoDeduct &&
    dtrSub.trialEndsAt &&
    Date.parse(dtrSub.trialEndsAt) <= nowMs
  ) {
    const meta = DTR_PLAN_CATALOG[dtrSub.plan] || DTR_PLAN_CATALOG.starter;
    if (dash.walletBalance >= meta.pricePhp) {
      dash.walletBalance = Math.round((dash.walletBalance - meta.pricePhp) * 100) / 100;
      dash.dtrSubscription = {
        ...dtrSub,
        status: 'active',
        lastBilledAt: nowIso,
        nextBillingAt: new Date(nowMs + 31 * 24 * 60 * 60 * 1000).toISOString(),
      };
      dash.transactions = [
        {
          id: `dtr_auto_${Date.now().toString(36)}`,
          walletType: 'wallet' as const,
          kind: 'subscription' as const,
          amount: -meta.pricePhp,
          note: `Employee DTR Auto-Deduct after 31-Day Free Trial (${meta.label})`,
          createdAt: nowIso,
        },
        ...dash.transactions,
      ].slice(0, 60);
      changed = true;
    }
  }

  if (changed) {
    return store.saveUserDashboard(dash);
  }
  return dash;
}

app.get('/api/choy/dtr/state', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const dash = await processDueTrialAutoDeduct(user.id);
    return res.json({
      ok: true,
      dtrSubscription: dash.dtrSubscription || null,
      dtrEmployees: dash.dtrEmployees || [],
      ownDashboard: sanitizeUserDashboardForClient(dash),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load Employee DTR state.' });
  }
});

app.post('/api/choy/dtr/subscription', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const rawPlan = String(req.body?.plan || 'starter').trim();
    const plan: 'starter' | 'pro' | 'enterprise' =
      rawPlan === 'pro' || rawPlan === 'enterprise' ? rawPlan : 'starter';
    const paymentMethod: 'stripe_card' | 'gcash' = req.body?.paymentMethod === 'gcash' ? 'gcash' : 'stripe_card';
    const paymentDetails = String(req.body?.paymentDetails || '').trim().slice(0, 100);
    if (!paymentDetails) {
      return res.status(400).json({
        error: 'Please fill up your Card or GCash payment details before starting your 31-day free trial.',
      });
    }
    const dtrOtpCheck = await verifyAndConsumePaymentOtp(user.id, 'dtr_subscription', req.body?.otpToken);
    if (!dtrOtpCheck.ok) {
      return res.status(403).json({ error: dtrOtpCheck.error });
    }

    const dash = await store.getUserDashboard(user.id);
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const trialEndsIso = new Date(nowMs + 31 * 24 * 60 * 60 * 1000).toISOString();
    const meta = DTR_PLAN_CATALOG[plan];

    dash.dtrSubscription = {
      plan,
      status: 'trialing',
      paymentMethod,
      paymentDetails,
      trialStartedAt: nowIso,
      trialEndsAt: trialEndsIso,
      nextBillingAt: trialEndsIso,
      autoDeduct: true,
    };
    dash.transactions = [
      {
        id: `dtr_trial_${Date.now().toString(36)}`,
        walletType: 'wallet' as const,
        kind: 'subscription' as const,
        amount: 0,
        note: `Employee DTR ${meta.label} 31-Day Free Trial (Due Today ₱0 • ₱${meta.pricePhp}/mo after trial via ${paymentMethod === 'gcash' ? 'GCash' : 'Stripe Card'})`,
        createdAt: nowIso,
      },
      ...dash.transactions,
    ].slice(0, 60);

    const saved = await store.saveUserDashboard(dash);
    return res.json({
      ok: true,
      dtrSubscription: saved.dtrSubscription,
      ownDashboard: sanitizeUserDashboardForClient(saved),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to start DTR trial.' });
  }
});

app.post('/api/choy/dtr/cancel', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const dash = await store.getUserDashboard(user.id);
    const nowIso = new Date().toISOString();
    if (dash.dtrSubscription) {
      dash.dtrSubscription = {
        ...dash.dtrSubscription,
        status: 'cancelled',
        autoDeduct: false,
        cancelledAt: nowIso,
      };
    }
    const saved = await store.saveUserDashboard(dash);
    return res.json({
      ok: true,
      dtrSubscription: saved.dtrSubscription || null,
      ownDashboard: sanitizeUserDashboardForClient(saved),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to cancel DTR subscription.' });
  }
});

app.post('/api/choy/dtr/save', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const dash = await store.getUserDashboard(user.id);
    const sub = dash.dtrSubscription;
    const isAllowed = user.role === 'admin' || (sub && (sub.status === 'trialing' || sub.status === 'active'));
    if (!isAllowed) {
      return res.status(403).json({ error: 'Start your 31-day Employee DTR free trial first to save records.' });
    }
    const rawEmployees = Array.isArray(req.body?.employees) ? req.body.employees : [];
    const maxAllowed =
      user.role === 'admin'
        ? Infinity
        : DTR_PLAN_CATALOG[sub?.plan || 'starter']?.maxEmployees ?? 20;
    if (rawEmployees.length > maxAllowed) {
      return res.status(400).json({
        error: `Your current plan allows up to ${maxAllowed} employees. Upgrade to Pro (50) or Enterprise (Unlimited).`,
      });
    }

    const nowIso = new Date().toISOString();
    const sanitizedEmployees = rawEmployees.slice(0, 500).map((emp: Record<string, unknown>, idx: number) => {
      const completeName = String(emp?.completeName || '').trim().slice(0, 120);
      const dateHired = String(emp?.dateHired || '').trim().slice(0, 30);
      const position = String(emp?.position || '').trim().slice(0, 80);
      const dailyRateRaw = Number(emp?.dailyRate);
      const dailyRate = Number.isFinite(dailyRateRaw) && dailyRateRaw > 0 && dailyRateRaw <= 50000 ? dailyRateRaw : 435;
      const monthsObj =
        emp?.months && typeof emp.months === 'object' && !Array.isArray(emp.months)
          ? (emp.months as Record<string, Record<string, Record<string, number>>>)
          : {};
      return {
        id: String(emp?.id || `emp_${Date.now()}_${idx}`).slice(0, 64),
        completeName: completeName || `Employee ${idx + 1}`,
        dateHired: dateHired || nowIso.slice(0, 10),
        position: position || undefined,
        dailyRate,
        months: monthsObj,
        updatedAt: nowIso,
      };
    });

    dash.dtrEmployees = sanitizedEmployees;
    const saved = await store.saveUserDashboard(dash);
    return res.json({
      ok: true,
      dtrEmployees: saved.dtrEmployees || [],
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save DTR data.' });
  }
});

// ============================================================================
// ADMIN SECURITY STUDIO: AUTO-SYNCED PROJECT CODE EXPLORER & .ENV KEY GUIDE
// ============================================================================
const PROJECT_ROOT_DIR = path.resolve(process.cwd());
const CODE_EXPLORER_DENY_NAMES = new Set([
  '.env',
  '.env.local',
  '.env.production',
  '.env.development',
  '.git',
  'node_modules',
]);

function isSafeProjectRelativePath(relPath: string): boolean {
  const norm = relPath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!norm || norm.includes('..') || norm.includes('\0')) return false;
  const parts = norm.split('/');
  for (const part of parts) {
    if (CODE_EXPLORER_DENY_NAMES.has(part.toLowerCase())) return false;
    if (part.toLowerCase().startsWith('.env') && part.toLowerCase() !== '.env.example') return false;
    if (/\.(pem|key|p12|pfx|crt)$/i.test(part)) return false;
  }
  const resolved = path.resolve(PROJECT_ROOT_DIR, norm);
  return resolved === PROJECT_ROOT_DIR || resolved.startsWith(PROJECT_ROOT_DIR + path.sep);
}

function scanCategoryFiles(dirRel: string, maxFiles = 120): string[] {
  const absDir = path.resolve(PROJECT_ROOT_DIR, dirRel);
  if (!absDir.startsWith(PROJECT_ROOT_DIR + path.sep) && absDir !== PROJECT_ROOT_DIR) return [];
  if (!fs.existsSync(absDir)) return [];
  const results: string[] = [];
  const walk = (currAbs: string, currRel: string, depth: number) => {
    if (depth > 4 || results.length >= maxFiles) return;
    let entries: fs.Dirent[] = [];
    try {
      entries = fs.readdirSync(currAbs, { withFileTypes: true });
    } catch {
      return;
    }
    entries.sort((a, b) => a.name.localeCompare(b.name));
    for (const entry of entries) {
      if (results.length >= maxFiles) break;
      const lower = entry.name.toLowerCase();
      if (CODE_EXPLORER_DENY_NAMES.has(lower)) continue;
      if (lower.startsWith('.env') && lower !== '.env.example') continue;
      const nextRel = currRel ? `${currRel}/${entry.name}` : entry.name;
      const nextAbs = path.join(currAbs, entry.name);
      if (entry.isDirectory()) {
        walk(nextAbs, nextRel, depth + 1);
      } else if (entry.isFile()) {
        results.push(nextRel);
      }
    }
  };
  walk(absDir, dirRel, 0);
  return results;
}

app.get('/api/admin/project-code/tree', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
  try {
    const rootKnownFiles = [
      '.env.example',
      '.gitignore',
      '.npmrc',
      'bun.lock',
      'Dockerfile',
      'eslint.config.js',
      'firebase-applet-config.json',
      'firebase-blueprint.json',
      'firestore.rules',
      'index.html',
      'metadata.json',
      'package-lock.json',
      'package.json',
      'render.yaml',
      'security.spec.md',
      'server.ts',
      'server.js',
      'tsconfig.json',
      'vite.config.ts',
    ];
    const existingRootEntries = fs
      .readdirSync(PROJECT_ROOT_DIR, { withFileTypes: true })
      .filter((e) => e.isFile())
      .map((e) => e.name)
      .filter((name) => isSafeProjectRelativePath(name))
      .sort();

    const srcRootFiles = fs.existsSync(path.join(PROJECT_ROOT_DIR, 'src'))
      ? fs
          .readdirSync(path.join(PROJECT_ROOT_DIR, 'src'), { withFileTypes: true })
          .filter((e) => e.isFile())
          .map((e) => `src/${e.name}`)
          .sort()
      : [];

    const categories = [
      {
        id: 'aistudio',
        label: '.aistudio / Metadata & Specs',
        folderPath: 'metadata.json',
        purpose:
          'Nagkupot sa AI Studio app identity, permissions, security specs, ug Firebase blueprints (para asa: configuration sa AI Studio workspace ug app metadata).',
        files: existingRootEntries.filter((f) =>
          ['metadata.json', 'firebase-applet-config.json', 'firebase-blueprint.json', 'firestore.rules', 'security.spec.md'].includes(f)
        ),
      },
      {
        id: 'dev_dist',
        label: 'dist / Build Output',
        folderPath: 'dist',
        purpose:
          'Compiled production bundle gikan sa `npm run build` (para asa: diri gikuha sa Express server ang optimized HTML/JS/CSS inig deploy sa Render o live server).',
        files: scanCategoryFiles('dist', 40),
      },
      {
        id: 'public',
        label: 'public / Static & PWA Assets',
        folderPath: 'public',
        purpose:
          'Static files nga direkta ma-access sa browser sama sa PWA icons (`pwa-512x512.png`, `pwa-192x192.png`, `apple-touch-icon.png`, `favicon.ico`) ug static images.',
        files: scanCategoryFiles('public', 60),
      },
      {
        id: 'src_root',
        label: 'src / Core App Entry (App.tsx, firebase.ts, sw.ts)',
        folderPath: 'src',
        purpose:
          'Main frontend source files: `App.tsx` (main layout & navigation), `main.tsx` (React bootstrap & PWA register), `index.css` (Tailwind styles), `firebase.ts` (Firebase SDK), `sw.ts` (Service Worker), ug `themePresets.ts` (dark/light themes).',
        files: srcRootFiles,
      },
      {
        id: 'src_assets',
        label: 'src/assets / Generated Visuals',
        folderPath: 'src/assets',
        purpose:
          'High-resolution generated banners, PWA source graphics, table felt textures, ug cover photos nga gi-bundle ug gi-copy ngadto sa `dist/src/assets`.',
        files: scanCategoryFiles('src/assets', 40),
      },
      {
        id: 'src_components',
        label: 'src/components / UI Feature Modules',
        folderPath: 'src/components',
        purpose:
          'Tanan modular screens sa Choy Chat: Newsfeed, Payment Terminal, Games (Swertres/NBA/Tong-its), Employee DTR, User Dashboard, Admin Setup, ug Security Studio.',
        files: scanCategoryFiles('src/components', 80),
      },
      {
        id: 'src_data',
        label: 'src/data / Static Datasets',
        folderPath: 'src/data',
        purpose:
          'Structured reference data lists (episodes, presets, initial catalogs) nga gigamit sa UI components.',
        files: scanCategoryFiles('src/data', 40),
      },
      {
        id: 'src_hooks',
        label: 'src/hooks / Reusable React Hooks',
        folderPath: 'src/hooks',
        purpose:
          'Custom React hooks sama sa `usePWAInstall.ts` (install prompt & standalone detection) ug online/offline monitors.',
        files: scanCategoryFiles('src/hooks', 40),
      },
      {
        id: 'src_server',
        label: 'src/server / Database & Cloud Storage Drivers',
        folderPath: 'src/server',
        purpose:
          'Server-side database store (`choyStore.ts` para sa PostgreSQL/memory sync), Supabase storage (`supabaseStorage.ts`), ug Cloudflare R2 vault drivers.',
        files: scanCategoryFiles('src/server', 40),
      },
      {
        id: 'src_services_utils',
        label: 'src/services & src/utils / Helpers & Sync',
        folderPath: 'src/utils',
        purpose:
          'Helper utilities sama sa Welcome Voice greeting (`welcomeVoice.ts`), Emoji Link Share, ug Firebase Cloud Sync (`src/services`).',
        files: [...scanCategoryFiles('src/utils', 40), ...scanCategoryFiles('src/services', 40)],
      },
      {
        id: 'supabase_drizzle',
        label: 'Supabase / Database & Migrations',
        folderPath: 'supabase',
        purpose:
          'Database schema definitions, SQL migrations, o Supabase project configurations kung gigamit ang Supabase Postgres & Storage.',
        files: [...scanCategoryFiles('supabase', 40), ...scanCategoryFiles('drizzle', 40)],
      },
      {
        id: 'root_config',
        label: 'Root Config & Deployment (server.ts, Dockerfile, render.yaml, package.json)',
        folderPath: '.',
        purpose:
          'Server entry (`server.ts`), build/runtime config (`package.json`, `vite.config.ts`, `tsconfig.json`, `eslint.config.js`), Docker & Render deployment (`Dockerfile`, `render.yaml`), ug `.env.example` template.',
        files: existingRootEntries.filter(
          (f) =>
            rootKnownFiles.includes(f) ||
            /\.(ts|js|json|yaml|yml|md|html)$/i.test(f) ||
            f === '.env.example' ||
            f === '.gitignore' ||
            f === '.npmrc' ||
            f === 'Dockerfile' ||
            f === 'bun.lock'
        ),
      },
    ];

    return res.json({
      ok: true,
      syncedAt: new Date().toISOString(),
      categories,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to scan project code tree.' });
  }
});

app.get('/api/admin/project-code/file', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    const relPath = String(req.query.path || '').trim();
    if (!isSafeProjectRelativePath(relPath)) {
      return res.status(403).json({ error: 'Access to this file path is restricted for security.' });
    }
    const absPath = path.resolve(PROJECT_ROOT_DIR, relPath);
    if (!fs.existsSync(absPath) || !fs.statSync(absPath).isFile()) {
      return res.status(404).json({ error: 'File not found in workspace.' });
    }
    const stat = fs.statSync(absPath);
    if (/\.(png|jpg|jpeg|webp|gif|ico|woff|woff2|mp3|wav|mp4)$/i.test(absPath)) {
      return res.json({
        ok: true,
        path: relPath,
        isBinary: true,
        sizeBytes: stat.size,
        content: `[Binary asset file: ${relPath} (${(stat.size / 1024).toFixed(1)} KB)]`,
      });
    }
    const raw = fs.readFileSync(absPath, 'utf8');
    const truncated = raw.length > 65000;
    return res.json({
      ok: true,
      path: relPath,
      isBinary: false,
      sizeBytes: stat.size,
      truncated,
      content: truncated ? `${raw.slice(0, 65000)}\n\n... [Truncated at 65 KB for fast preview]` : raw,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to read file.' });
  }
});

app.get('/api/admin/project-code/env-guide', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
  try {
    const envGuide = [
      {
        key: 'INTERNAL_DATABASE_URL',
        category: 'Database (Render PostgreSQL)',
        sample: 'postgresql://user:pass@dpg-xxxx-a/choychat_db',
        isSet: Boolean((process.env.INTERNAL_DATABASE_URL || '').trim()),
        purpose:
          'Internal PostgreSQL connection string sulod sa Render network — mas paspas ug libre nga internal traffic tali sa Render Web Service ug Render Postgres DB.',
      },
      {
        key: 'DATABASE_URL',
        category: 'Database (PostgreSQL Primary)',
        sample: 'postgresql://user:pass@host:5432/dbname?sslmode=require',
        isSet: Boolean((process.env.DATABASE_URL || '').trim()),
        purpose:
          'Primary cloud database URI diin gi-save tanan users, chats, newsfeed posts, wallets, DTR records, ug payment transactions para real-time cloud sync.',
      },
      {
        key: 'APP_URL',
        category: 'App Domain & Redirects',
        sample: 'https://choychat.onrender.com',
        isSet: Boolean((process.env.APP_URL || '').trim()),
        purpose:
          'Official public URL sa imong Choy Chat website. Gigamit kini sa Stripe Checkout return URLs (`success_url`/`cancel_url`), share links, ug PWA metadata.',
      },
      {
        key: 'R2_PUBLIC_URL',
        category: 'Cloudflare R2 Storage',
        sample: 'https://pub-xxxxxxxx.r2.dev',
        isSet: Boolean((process.env.R2_PUBLIC_URL || '').trim()),
        purpose:
          'Public CDN domain sa imong Cloudflare R2 bucket para paspas mo-load ang gi-upload nga photos, videos, ug music nga walay egress fee.',
      },
      {
        key: 'R2_ACCOUNT_ID',
        category: 'Cloudflare R2 Storage',
        sample: 'a1b2c3d4e5f6g7h8i9j0...',
        isSet: Boolean((process.env.R2_ACCOUNT_ID || '').trim()),
        purpose:
          'Account ID gikan sa Cloudflare Dashboard -> R2 Overview. Kinahanglan para makakonek ang server sa saktong Cloudflare R2 endpoint.',
      },
      {
        key: 'R2_ACCESS_KEY_ID',
        category: 'Cloudflare R2 Storage',
        sample: 'r2_access_key_id_here',
        isSet: Boolean((process.env.R2_ACCESS_KEY_ID || '').trim()),
        purpose:
          'S3-compatible Access Key ID gikan sa Cloudflare R2 API Tokens para maka-upload ug maka-backup ang Choy Chat ngadto sa R2.',
      },
      {
        key: 'R2_SECRET_ACCESS_KEY',
        category: 'Cloudflare R2 Storage',
        sample: 'r2_secret_access_key_here (Server Secret)',
        isSet: Boolean((process.env.R2_SECRET_ACCESS_KEY || '').trim()),
        purpose:
          'Private secret token kauban sa R2_ACCESS_KEY_ID para sa secure server-side upload ug encrypted vault backup sa Cloudflare R2.',
      },
      {
        key: 'SUPABASE_URL',
        category: 'Supabase Storage & KYC',
        sample: 'https://xxxxx.supabase.co',
        isSet: Boolean((process.env.SUPABASE_URL || '').trim()),
        purpose:
          'Project URL sa imong Supabase workspace (Project Settings -> API). Gigamit para sa media bucket ug private KYC bucket uploads.',
      },
      {
        key: 'SUPABASE_ANON_KEY',
        category: 'Supabase Storage & KYC',
        sample: 'eyJhbGciOiJIUzI1NiIs...',
        isSet: Boolean((process.env.SUPABASE_ANON_KEY || '').trim()),
        purpose:
          'Public anon API key sa Supabase para sa standard authenticated storage operations ug public bucket access.',
      },
      {
        key: 'SUPABASE_SERVICE_ROLE_KEY',
        category: 'Supabase Storage & KYC',
        sample: 'eyJhbGciOiJIUzI1NiIs... (Server Secret)',
        isSet: Boolean((process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()),
        purpose:
          'Admin server-only Supabase key para sa secure upload/download sa private KYC ID photos nga admin ra ang makatan-aw.',
      },
      {
        key: 'SUPABASE_PRIVATE_KYC_BUCKET',
        category: 'Supabase Storage & KYC',
        sample: 'choychat-private-kyc',
        isSet: Boolean((process.env.SUPABASE_PRIVATE_KYC_BUCKET || '').trim()),
        purpose:
          'Ngalan sa private Supabase Storage bucket diin gitipigan ang sensitive Valid ID uploads sa customer verification.',
      },
      {
        key: 'ADMIN_MOBILE / ADMIN_PHONE',
        category: 'Admin Access Control',
        sample: '09XXXXXXXXX',
        isSet: Boolean((process.env.ADMIN_MOBILE || process.env.ADMIN_PHONE || '').trim()),
        purpose:
          'Official mobile number sa Admin account. Kung naka-set kini sa server env, awtomatikong gi-protect ang admin login credentials.',
      },
      {
        key: 'ADMIN_PIN',
        category: 'Admin Access Control',
        sample: '6-digit secret PIN (Server Secret)',
        isSet: Boolean((process.env.ADMIN_PIN || '').trim()),
        purpose:
          'Secret PIN sa Admin login. Gi-verify kini sa server-side lamang ug dili gyud ipakita sa browser code.',
      },
      {
        key: 'STRIPE_SECRET_KEY',
        category: 'Stripe Payment Terminal',
        sample: 'sk_live_... or sk_test_... (Server Secret)',
        isSet: Boolean((process.env.STRIPE_SECRET_KEY || '').trim()),
        purpose:
          'Private Stripe API key sa server para maghimo og secure Stripe Checkout sessions ug mo-verify sa bayad sa Online Payment Terminal ug DTR subscriptions.',
      },
      {
        key: 'VITE_STRIPE_PUBLISHABLE_KEY',
        category: 'Stripe Payment Terminal',
        sample: 'pk_live_... or pk_test_...',
        isSet: Boolean((process.env.VITE_STRIPE_PUBLISHABLE_KEY || '').trim()),
        purpose:
          'Public browser key sa Stripe nga safe ipakita sa frontend para sa Stripe Checkout ug client payment status.',
      },
      {
        key: 'STRIPE_CONFIG_ID',
        category: 'Stripe Payment Terminal',
        sample: 'pmc_xxxxxxxxxxxx',
        isSet: Boolean((process.env.STRIPE_CONFIG_ID || '').trim()),
        purpose:
          'Optional Stripe Payment Method Configuration ID (`pmc_...`) para i-activate ang imong naka-enable nga payment methods sa Stripe Dashboard.',
      },
      {
        key: 'STRIPE_WEBHOOK_SECRET',
        category: 'Stripe Payment Terminal',
        sample: 'whsec_xxxxxxxxxxxx (Server Secret)',
        isSet: Boolean((process.env.STRIPE_WEBHOOK_SECRET || '').trim()),
        purpose:
          'Signing secret para ma-verify sa `/api/webhooks/stripe` nga tinuod gikan sa Stripe ang payment event una i-auto-credit ang wallet.',
      },
      {
        key: 'GEMINI_API_KEY',
        category: 'Choy AI & Welcome Voice',
        sample: 'AIza... (Server Secret)',
        isSet: Boolean((process.env.GEMINI_API_KEY || '').trim()),
        purpose:
          'Server-side Gemini API key para sa Choy AI Assistant ug Welcome Voice greeting synthesis (`WELCOME TO CHOY CHAT`).',
      },
      {
        key: 'KYC_ENCRYPTION_KEY',
        category: 'Privacy & Encryption',
        sample: '32-char high-entropy secret (Server Secret)',
        isSet: Boolean((process.env.KYC_ENCRYPTION_KEY || '').trim()),
        purpose:
          'AES-256 encryption key para i-encrypt ang tinuod nga pangalan ug sensitive KYC details sa database.',
      },
      {
        key: 'SEMAPHORE_API_KEY',
        category: 'Semaphore SMS OTP (Subscriptions & Payments)',
        sample: 'Your Semaphore API key from semaphore.co (Server Secret)',
        isSet: isSemaphoreConfigured(),
        purpose:
          'Server-side Semaphore SMS OTP key nga mo-send og 6-digit SMS verification code para sa Subscriptions, Employee DTR Trial, Payment Terminal, ug Withdrawals (dili gamiton sa Create Account).',
      },
      {
        key: 'SEMAPHORE_SENDER_NAME',
        category: 'Semaphore SMS OTP (Subscriptions & Payments)',
        sample: 'SEMAPHORE (optional approved sender name)',
        isSet: Boolean(getSemaphoreSenderName()),
        purpose:
          'Optional approved Semaphore Sender Name (default kay SEMAPHORE kung blanko).',
      },
      {
        key: 'RESEND_API_KEY / BREVO_API_KEY / SMTP_USER + SMTP_PASS',
        category: 'Email 6-Digit OTP Backup',
        sample: 're_xxxx OR xkeysib-xxxx OR Gmail App Password',
        isSet: isEmailOtpConfigured(),
        purpose:
          'Backup 6-digit Email OTP kung dili mo-function ang Semaphore SMS OTP. Note: Sa Render Free tier, naka-block ang SMTP ports (465/587), maong gamita ang RESEND_API_KEY o BREVO_API_KEY (HTTPS port 443).',
      },
    ];

    return res.json({
      ok: true,
      syncedAt: new Date().toISOString(),
      envGuide,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load env guide.' });
  }
});

// ============================================================================
// SEMAPHORE SMS OTP (SUBSCRIPTIONS, PAYMENTS & WITHDRAWALS — NO CREATE-ACCOUNT OTP)
// ============================================================================
type PaymentOtpPurpose = 'subscription' | 'dtr_subscription' | 'payment' | 'withdrawal';
const ALLOWED_OTP_PURPOSES = new Set<PaymentOtpPurpose>([
  'subscription',
  'dtr_subscription',
  'payment',
  'withdrawal',
]);

type OtpDeliveryChannel = 'sms' | 'email' | 'wallet_pin' | 'biometric';

interface PendingOtpRecord {
  userId: string;
  purpose: PaymentOtpPurpose;
  channel: 'sms' | 'email';
  phone: string;
  codeHashHex: string;
  expiresAt: number;
  attempts: number;
  lastSentAt: number;
}

interface VerifiedOtpTokenRecord {
  userId: string;
  purpose: PaymentOtpPurpose;
  channel: OtpDeliveryChannel;
  phone: string;
  expiresAt: number;
}

const OTP_HMAC_KEY = crypto.randomBytes(32);
const pendingOtpStore = new Map<string, PendingOtpRecord>();
const verifiedOtpTokens = new Map<string, VerifiedOtpTokenRecord>();
const otpSendHistoryByUser = new Map<string, number[]>();

const OTP_EXPIRY_MS = 5 * 60 * 1000;
const OTP_COOLDOWN_MS = 45 * 1000;
const OTP_TOKEN_TTL_MS = 10 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_RATE_WINDOW_MS = 15 * 60 * 1000;
const OTP_MAX_SENDS_PER_WINDOW = 6;

function stripEnvQuotes(val: string | undefined): string {
  const t = String(val || '').trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1).trim();
  }
  return t;
}

function getSemaphoreApiKey(): string {
  return stripEnvQuotes(
    process.env.SEMAPHORE_API_KEY ||
      process.env.SEMAPHORE_KEY ||
      process.env.SEMAPHORE_SECRET_KEY ||
      ''
  );
}

function getSemaphoreSenderName(): string {
  return stripEnvQuotes(process.env.SEMAPHORE_SENDER_NAME || process.env.SEMAPHORE_SENDER || '');
}

function isSemaphoreConfigured(): boolean {
  return Boolean(getSemaphoreApiKey());
}

function normalizePhoneForSemaphore(raw: string): string | null {
  const rawStr = String(raw || '').trim();
  if (!rawStr || rawStr.includes('@')) return null;
  const digits = rawStr.replace(/[^0-9]/g, '');
  if (!digits) return null;
  // Normalize Philippine numbers (+639XXXXXXXXX / 639XXXXXXXXX / 9XXXXXXXXX -> 09XXXXXXXXX)
  if (digits.length === 12 && digits.startsWith('639')) {
    return `0${digits.slice(2)}`;
  }
  if (digits.length === 11 && digits.startsWith('09')) {
    return digits;
  }
  if (digits.length === 10 && digits.startsWith('9')) {
    return `0${digits}`;
  }
  if (digits.length >= 10 && digits.length <= 15) {
    return digits;
  }
  return null;
}

function maskPhoneNumber(phone: string): string {
  if (phone.length <= 6) return phone;
  return `${phone.slice(0, 4)}****${phone.slice(-3)}`;
}

function normalizeEmailForOtp(raw: string): string | null {
  const s = String(raw || '').trim().toLowerCase();
  if (!s || s.length > 160) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) return null;
  return s;
}

function maskEmailAddress(email: string): string {
  const parts = email.split('@');
  if (parts.length !== 2) return email;
  const [local, domain] = parts;
  if (local.length <= 2) return `${local[0] || '*'}***@${domain}`;
  return `${local.slice(0, 2)}***${local.slice(-1)}@${domain}`;
}

function getEmailOtpConfig(): {
  resendApiKey: string;
  brevoApiKey: string;
  emailFrom: string;
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPass: string;
} {
  const resendApiKey = stripEnvQuotes(process.env.RESEND_API_KEY);
  const brevoApiKey = stripEnvQuotes(process.env.BREVO_API_KEY);
  const smtpUser = stripEnvQuotes(process.env.SMTP_USER);
  const rawPass = stripEnvQuotes(process.env.SMTP_PASS);
  const rawHost = stripEnvQuotes(process.env.SMTP_HOST);
  const smtpHost =
    rawHost || (smtpUser.toLowerCase().endsWith('@gmail.com') ? 'smtp.gmail.com' : '');
  const isGmailSmtp =
    smtpHost.toLowerCase().includes('gmail') || smtpUser.toLowerCase().endsWith('@gmail.com');
  const smtpPass = isGmailSmtp ? rawPass.replace(/\s+/g, '') : rawPass;
  const parsedPort = Number(stripEnvQuotes(process.env.SMTP_PORT));
  const smtpPort = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 587;
  const emailFrom =
    stripEnvQuotes(process.env.EMAIL_FROM) ||
    (smtpUser ? `Choy Chat Security <${smtpUser}>` : 'Choy Chat Security <onboarding@resend.dev>');
  return { resendApiKey, brevoApiKey, emailFrom, smtpHost, smtpPort, smtpUser, smtpPass };
}

function getActiveEmailOtpProvider(): 'resend' | 'brevo' | 'smtp' | 'none' {
  const cfg = getEmailOtpConfig();
  if (cfg.resendApiKey) return 'resend';
  if (cfg.brevoApiKey) return 'brevo';
  if (cfg.smtpHost && cfg.smtpUser && cfg.smtpPass) return 'smtp';
  return 'none';
}

function isEmailOtpConfigured(): boolean {
  return getActiveEmailOtpProvider() !== 'none';
}

function explainSmtpError(err: unknown): string {
  const rec = err && typeof err === 'object' ? (err as { code?: unknown; responseCode?: unknown; message?: unknown }) : {};
  const code = String(rec.code || '').toUpperCase();
  const respCode = Number(rec.responseCode || 0);
  const rawMsg = err instanceof Error ? err.message : String(rec.message || 'SMTP connection error');
  const lower = rawMsg.toLowerCase();

  if (code === 'EAUTH' || respCode === 535 || lower.includes('username and password not accepted') || lower.includes('invalid login')) {
    return 'Gmail/SMTP login rejected (535). Make sure SMTP_PASS is a 16-letter Google App Password with 2-Step Verification ON — NOT your regular Gmail password.';
  }
  if (
    code === 'ETIMEDOUT' ||
    code === 'ECONNREFUSED' ||
    code === 'ENETUNREACH' ||
    code === 'ESOCKET' ||
    lower.includes('timeout') ||
    lower.includes('econnrefused')
  ) {
    return 'SMTP port timed out or blocked (Render Free blocks outbound SMTP ports 465/587). Use RESEND_API_KEY or BREVO_API_KEY (HTTPS port 443), or verify using Wallet PIN / Face ID.';
  }
  return `SMTP email error: ${rawMsg}`;
}

function parseDisplayNameAndEmail(rawFrom: string): { name: string; email: string } {
  const m = rawFrom.match(/^(.*)<([^>]+)>$/);
  if (m) {
    return { name: m[1].trim().replace(/^"|"$/g, '') || 'Choy Chat Security', email: m[2].trim() };
  }
  return { name: 'Choy Chat Security', email: rawFrom.trim() };
}

async function dispatchEmailOtpCode(params: {
  toEmail: string;
  purposeTitle: string;
  code: string;
}): Promise<{ ok: true; provider: 'resend' | 'brevo' | 'smtp' } | { ok: false; error: string }> {
  const cfg = getEmailOtpConfig();
  const subject = `${params.code} is your ${params.purposeTitle} Verification Code`;
  const textBody = [
    `Your Choy Chat ${params.purposeTitle} verification code is: ${params.code}`,
    '',
    'This 6-digit code expires in 5 minutes.',
    'Never share this code with anyone.',
  ].join('\n');
  const htmlBody = `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #d1fae5;border-radius:16px;background:#f0fdf4;color:#064e3b;">
      <h2 style="margin:0 0 8px;font-size:18px;">Choy Chat Security Verification</h2>
      <p style="margin:0 0 16px;font-size:14px;">Use this 6-digit code to verify your <strong>${params.purposeTitle}</strong>:</p>
      <div style="font-size:32px;font-weight:800;letter-spacing:8px;padding:16px;text-align:center;background:#ffffff;border:1px solid #a7f3d0;border-radius:12px;color:#065f46;">
        ${params.code}
      </div>
      <p style="margin:16px 0 0;font-size:12px;color:#047857;">Valid for 5 minutes. Never share this code with anyone.</p>
    </div>
  `;

  const providerErrors: string[] = [];

  if (cfg.resendApiKey) {
    try {
      const fromParsed = parseDisplayNameAndEmail(cfg.emailFrom);
      const isPublicWebmail = /@(gmail|yahoo|hotmail|outlook|live)\./i.test(fromParsed.email);
      const resendFrom = isPublicWebmail
        ? 'Choy Chat Security <onboarding@resend.dev>'
        : cfg.emailFrom;

      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cfg.resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [params.toEmail],
          subject,
          text: textBody,
          html: htmlBody,
        }),
        signal: AbortSignal.timeout(15000),
      });
      const body = (await res.json().catch(() => ({}))) as { message?: string; error?: { message?: string } };
      if (res.ok) {
        return { ok: true, provider: 'resend' };
      }
      const errDetail = body.message || body.error?.message || `Resend HTTP ${res.status}`;
      providerErrors.push(`Resend: ${errDetail}`);
    } catch (err: unknown) {
      providerErrors.push(`Resend: ${err instanceof Error ? err.message : 'Network error'}`);
    }
  }

  if (cfg.brevoApiKey) {
    try {
      const sender = parseDisplayNameAndEmail(cfg.emailFrom);
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': cfg.brevoApiKey,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          sender: {
            name: sender.name,
            email: sender.email.includes('@') && sender.email !== 'onboarding@resend.dev' ? sender.email : cfg.smtpUser || 'choyjiez07@gmail.com',
          },
          to: [{ email: params.toEmail }],
          subject,
          textContent: textBody,
          htmlContent: htmlBody,
        }),
        signal: AbortSignal.timeout(15000),
      });
      const body = (await res.json().catch(() => ({}))) as { message?: string };
      if (res.ok) {
        return { ok: true, provider: 'brevo' };
      }
      providerErrors.push(`Brevo: ${body.message || `HTTP ${res.status}`}`);
    } catch (err: unknown) {
      providerErrors.push(`Brevo: ${err instanceof Error ? err.message : 'Network error'}`);
    }
  }

  if (cfg.smtpHost && cfg.smtpUser && cfg.smtpPass) {
    const tryPorts =
      cfg.smtpHost.toLowerCase().includes('gmail') && cfg.smtpPort === 587
        ? [587, 465]
        : [cfg.smtpPort];

    let lastSmtpErr: unknown = null;
    for (const port of tryPorts) {
      try {
        const transporter = nodemailer.createTransport({
          host: cfg.smtpHost,
          port,
          secure: port === 465,
          auth: {
            user: cfg.smtpUser,
            pass: cfg.smtpPass,
          },
          connectionTimeout: 8000,
          greetingTimeout: 8000,
          socketTimeout: 12000,
        });
        await transporter.sendMail({
          from: cfg.emailFrom,
          to: params.toEmail,
          subject,
          text: textBody,
          html: htmlBody,
        });
        return { ok: true, provider: 'smtp' };
      } catch (err: unknown) {
        lastSmtpErr = err;
        const msg = explainSmtpError(err);
        if (msg.includes('(535)')) {
          providerErrors.push(msg);
          break;
        }
      }
    }
    if (lastSmtpErr && !providerErrors.some((e) => e.includes('(535)'))) {
      providerErrors.push(explainSmtpError(lastSmtpErr));
    }
  }

  return {
    ok: false,
    error:
      providerErrors.length > 0
        ? providerErrors.join(' | ')
        : 'Email OTP is not configured on the server. Set RESEND_API_KEY, BREVO_API_KEY, or SMTP_USER + SMTP_PASS.',
  };
}

let cachedEmailProbe: { cfgHash: string; checkedAt: number; warning: string | null } | null = null;

async function probeEmailOtpConfig(): Promise<{ warning: string | null }> {
  const cfg = getEmailOtpConfig();
  if (cfg.resendApiKey || cfg.brevoApiKey) {
    return { warning: null };
  }
  if (!cfg.smtpHost || !cfg.smtpUser || !cfg.smtpPass) {
    return { warning: null };
  }
  const cfgHash = crypto
    .createHash('sha256')
    .update(`${cfg.smtpHost}|${cfg.smtpPort}|${cfg.smtpUser}|${cfg.smtpPass.length}`)
    .digest('hex')
    .slice(0, 16);
  const now = Date.now();
  if (cachedEmailProbe && cachedEmailProbe.cfgHash === cfgHash && now - cachedEmailProbe.checkedAt < 30_000) {
    return { warning: cachedEmailProbe.warning };
  }
  try {
    const transporter = nodemailer.createTransport({
      host: cfg.smtpHost,
      port: cfg.smtpPort,
      secure: cfg.smtpPort === 465,
      auth: {
        user: cfg.smtpUser,
        pass: cfg.smtpPass,
      },
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 6000,
    });
    await transporter.verify();
    cachedEmailProbe = { cfgHash, checkedAt: now, warning: null };
    return { warning: null };
  } catch (err: unknown) {
    const warning = explainSmtpError(err);
    cachedEmailProbe = { cfgHash, checkedAt: now, warning };
    return { warning };
  }
}

function hashOtpCode(userId: string, purpose: PaymentOtpPurpose, target: string, code: string): string {
  return crypto
    .createHmac('sha256', OTP_HMAC_KEY)
    .update(`${userId}|${purpose}|${target}|${code}`)
    .digest('hex');
}

function pruneExpiredOtpEntries(): void {
  const now = Date.now();
  for (const [k, rec] of pendingOtpStore.entries()) {
    if (rec.expiresAt <= now) pendingOtpStore.delete(k);
  }
  for (const [k, tok] of verifiedOtpTokens.entries()) {
    if (tok.expiresAt <= now) verifiedOtpTokens.delete(k);
  }
}

async function verifyAndConsumePaymentOtp(
  userId: string,
  purpose: PaymentOtpPurpose,
  rawToken: unknown
): Promise<{ ok: true; skipped?: boolean } | { ok: false; error: string }> {
  pruneExpiredOtpEntries();
  const programsCfg = await store.getChoyProgramsConfig();
  const otpSettings = programsCfg.otpSettings || {
    semaphoreRequired: true,
    allowEmailOtpFallback: true,
    allowPinBiometricFallback: true,
  };
  if (otpSettings.semaphoreRequired === false) {
    return { ok: true, skipped: true };
  }
  const hasDeliveryChannel =
    isSemaphoreConfigured() || (otpSettings.allowEmailOtpFallback !== false && isEmailOtpConfigured());
  if (!hasDeliveryChannel) {
    return { ok: true, skipped: true };
  }

  const token = typeof rawToken === 'string' ? rawToken.trim() : '';
  if (!token) {
    return {
      ok: false,
      error: 'Please complete OTP, Email OTP, or Wallet PIN / Biometric verification before proceeding.',
    };
  }
  const rec = verifiedOtpTokens.get(token);
  if (!rec || rec.expiresAt <= Date.now()) {
    verifiedOtpTokens.delete(token);
    return {
      ok: false,
      error: 'Your verification token expired. Please verify via SMS OTP, Email OTP, or Wallet PIN again.',
    };
  }
  if (rec.userId !== userId || rec.purpose !== purpose) {
    return {
      ok: false,
      error: 'Verification token does not match this transaction. Please verify again.',
    };
  }
  verifiedOtpTokens.delete(token);
  return { ok: true };
}

function extractSemaphoreErrorDetail(smsText: string, httpStatus: number): string {
  let detail = `Semaphore SMS error (HTTP ${httpStatus}).`;
  try {
    const parsed = JSON.parse(smsText);
    if (typeof parsed === 'string' && parsed.trim()) {
      detail = parsed.trim();
    } else if (Array.isArray(parsed)) {
      const first = parsed[0];
      if (typeof first === 'string' && first.trim()) detail = first.trim();
      else if (first && typeof first === 'object') {
        const obj = first as Record<string, unknown>;
        if (typeof obj.error === 'string' && obj.error.trim()) detail = obj.error.trim();
        else if (typeof obj.message === 'string' && obj.message.trim() && String(obj.status || '').toLowerCase() === 'failed') {
          detail = obj.message.trim();
        }
      }
    } else if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      if (typeof obj.message === 'string' && obj.message.trim()) {
        detail = obj.message.trim();
      } else if (typeof obj.error === 'string' && obj.error.trim()) {
        detail = obj.error.trim();
      } else {
        const parts: string[] = [];
        for (const [k, v] of Object.entries(obj)) {
          if (Array.isArray(v) && v.length > 0) parts.push(`${k}: ${String(v[0])}`);
          else if (typeof v === 'string' && v.trim()) parts.push(`${k}: ${v.trim()}`);
        }
        if (parts.length > 0) detail = parts.join(' | ');
      }
    }
  } catch {
    if (smsText && smsText.trim().length > 0 && smsText.trim().length <= 220) {
      detail = smsText.trim();
    }
  }
  return detail;
}

async function dispatchSemaphoreSmsOtp(params: {
  apiKey: string;
  phone: string;
  purposeTitle: string;
  code: string;
  senderName: string;
}): Promise<{ ok: true; deliveredCode: string; endpoint: 'otp' | 'messages' } | { ok: false; error: string }> {
  const sendRequest = async (
    endpoint: 'otp' | 'messages',
    includeSender: boolean
  ): Promise<{ ok: boolean; status: number; text: string; parsed: unknown }> => {
    const form = new URLSearchParams();
    form.set('apikey', params.apiKey);
    form.set('number', params.phone);
    if (endpoint === 'otp') {
      form.set(
        'message',
        `Your ${params.purposeTitle} OTP is {otp}. Valid for 5 mins. Never share this code.`
      );
      form.set('code', params.code);
    } else {
      form.set(
        'message',
        `Your ${params.purposeTitle} OTP is ${params.code}. Valid for 5 mins. Never share this code.`
      );
    }
    if (includeSender && params.senderName) {
      form.set('sendername', params.senderName);
    }

    const res = await fetch(`https://api.semaphore.co/api/v4/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      signal: AbortSignal.timeout(15000),
    });
    const text = await res.text();
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
    return { ok: res.ok, status: res.status, text, parsed };
  };

  const inspectResult = (
    result: { ok: boolean; status: number; text: string; parsed: unknown },
    endpoint: 'otp' | 'messages'
  ): { ok: true; deliveredCode: string; endpoint: 'otp' | 'messages' } | { ok: false; error: string; isSenderErr: boolean; isOtpEndpointErr: boolean } => {
    const detail = extractSemaphoreErrorDetail(result.text, result.status);
    const lowerDetail = detail.toLowerCase();
    const isSenderErr = lowerDetail.includes('sender');
    const isOtpEndpointErr =
      lowerDetail.includes('credit') ||
      lowerDetail.includes('balance') ||
      lowerDetail.includes('otp') ||
      lowerDetail.includes('not allowed');

    if (!result.ok) {
      return { ok: false, error: detail, isSenderErr, isOtpEndpointErr };
    }

    // Semaphore returns an array of message objects on success: [{ message_id, code, status, ... }]
    if (Array.isArray(result.parsed) && result.parsed.length > 0 && typeof result.parsed[0] === 'object' && result.parsed[0] !== null) {
      const first = result.parsed[0] as Record<string, unknown>;
      const statusStr = String(first.status || '').toLowerCase();
      if (statusStr === 'failed' || statusStr === 'rejected') {
        const failMsg = typeof first.message === 'string' ? first.message : `SMS delivery ${statusStr}`;
        return { ok: false, error: failMsg, isSenderErr: failMsg.toLowerCase().includes('sender'), isOtpEndpointErr: false };
      }
      // CRITICAL: Semaphore /api/v4/otp returns the exact delivered OTP in `first.code`
      const returnedCode =
        first.code !== undefined && first.code !== null
          ? String(first.code).replace(/[^0-9]/g, '').trim()
          : '';
      const deliveredCode = returnedCode.length >= 4 && returnedCode.length <= 8 ? returnedCode : params.code;
      return { ok: true, deliveredCode, endpoint };
    }

    // Some Semaphore error responses arrive with HTTP 200 and an error object/string
    if (result.parsed && typeof result.parsed === 'object' && !Array.isArray(result.parsed)) {
      const obj = result.parsed as Record<string, unknown>;
      if (obj.message_id) {
        const returnedCode =
          obj.code !== undefined && obj.code !== null
            ? String(obj.code).replace(/[^0-9]/g, '').trim()
            : '';
        return {
          ok: true,
          deliveredCode: returnedCode.length >= 4 && returnedCode.length <= 8 ? returnedCode : params.code,
          endpoint,
        };
      }
      return { ok: false, error: detail, isSenderErr, isOtpEndpointErr };
    }

    return { ok: false, error: detail, isSenderErr, isOtpEndpointErr };
  };

  // Attempt 1: Dedicated high-priority Semaphore OTP endpoint
  const firstRaw = await sendRequest('otp', Boolean(params.senderName));
  const firstTry = inspectResult(firstRaw, 'otp');
  if (firstTry.ok) return firstTry;

  // Attempt 2: If custom SEMAPHORE_SENDER_NAME was set and request failed (not 401 bad key), retry with default sender
  if (params.senderName && firstRaw.status !== 401 && (firstTry.isSenderErr || firstRaw.status === 400 || firstRaw.status === 422)) {
    const retryDefaultRaw = await sendRequest('otp', false);
    const retryDefaultSender = inspectResult(retryDefaultRaw, 'otp');
    if (retryDefaultSender.ok) return retryDefaultSender;
    if (retryDefaultSender.isOtpEndpointErr || retryDefaultRaw.status === 400 || retryDefaultRaw.status === 422) {
      const msgFallback = inspectResult(await sendRequest('messages', false), 'messages');
      if (msgFallback.ok) return msgFallback;
    }
    return { ok: false, error: retryDefaultSender.error };
  }

  // Attempt 3: If /api/v4/otp rejected due to 2-credit OTP minimum or OTP route restriction, try standard /api/v4/messages (1 credit)
  if (firstRaw.status !== 401 && (firstTry.isOtpEndpointErr || firstRaw.status === 400 || firstRaw.status === 422)) {
    const msgTry = inspectResult(await sendRequest('messages', Boolean(params.senderName)), 'messages');
    if (msgTry.ok) return msgTry;
    if (params.senderName) {
      const msgDefault = inspectResult(await sendRequest('messages', false), 'messages');
      if (msgDefault.ok) return msgDefault;
    }
  }

  return { ok: false, error: firstTry.error };
}

interface SemaphoreProbeResult {
  checkedAt: number;
  keyValid: boolean;
  accountStatus: string;
  creditBalance: number | null;
  warning: string | null;
}

let cachedSemaphoreProbe: { keyHash: string; result: SemaphoreProbeResult } | null = null;

async function probeSemaphoreAccount(apiKey: string): Promise<SemaphoreProbeResult> {
  const keyHash = crypto.createHash('sha256').update(apiKey).digest('hex').slice(0, 16);
  const now = Date.now();
  if (
    cachedSemaphoreProbe &&
    cachedSemaphoreProbe.keyHash === keyHash &&
    now - cachedSemaphoreProbe.result.checkedAt < 30_000
  ) {
    return cachedSemaphoreProbe.result;
  }

  try {
    const res = await fetch(`https://api.semaphore.co/api/v4/account?apikey=${encodeURIComponent(apiKey)}`, {
      method: 'GET',
      signal: AbortSignal.timeout(8000),
    });
    const text = await res.text();
    let parsed: Record<string, unknown> | null = null;
    try {
      const raw = JSON.parse(text);
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        parsed = raw as Record<string, unknown>;
      }
    } catch {
      parsed = null;
    }

    if (!res.ok || !parsed || (parsed.account_id === undefined && parsed.credit_balance === undefined)) {
      const detail = extractSemaphoreErrorDetail(text, res.status);
      const result: SemaphoreProbeResult = {
        checkedAt: now,
        keyValid: false,
        accountStatus: 'invalid',
        creditBalance: null,
        warning: `Semaphore API key error: ${detail}`,
      };
      cachedSemaphoreProbe = { keyHash, result };
      return result;
    }

    const creditBalance = Number.isFinite(Number(parsed.credit_balance)) ? Number(parsed.credit_balance) : null;
    const accountStatus = String(parsed.status || 'Active');
    let warning: string | null = null;
    if (accountStatus.toLowerCase() !== 'active') {
      warning = `Semaphore account status is "${accountStatus}". Please check your Semaphore dashboard.`;
    } else if (creditBalance !== null && creditBalance < 1) {
      warning = `Semaphore credit balance is ${creditBalance}. Top up SMS credits at semaphore.co to send OTPs.`;
    }

    const result: SemaphoreProbeResult = {
      checkedAt: now,
      keyValid: true,
      accountStatus,
      creditBalance,
      warning,
    };
    cachedSemaphoreProbe = { keyHash, result };
    return result;
  } catch (err: unknown) {
    return {
      checkedAt: now,
      keyValid: false,
      accountStatus: 'unreachable',
      creditBalance: null,
      warning: `Could not reach Semaphore API: ${err instanceof Error ? err.message : 'Network error'}`,
    };
  }
}

app.get('/api/otp/status', async (req: Request, res: Response) => {
  let defaultPhone = '';
  let defaultEmail = '';
  let hasWalletPin = false;
  let hasWalletBiometric = false;
  try {
    const authHeader = req.headers.authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const token = bearerToken || readSessionCookie(req);
    if (token) {
      const session = verifySessionToken(token);
      if (session) {
        const [user, dash] = await Promise.all([
          store.getUserById(session.uid),
          store.getUserDashboard(session.uid),
        ]);
        if (user?.phone) {
          defaultPhone = normalizePhoneForSemaphore(user.phone) || '';
          defaultEmail = normalizeEmailForOtp(user.phone) || '';
        }
        hasWalletPin = Boolean(dash.walletPinHash);
        hasWalletBiometric = Boolean(
          dash.walletBiometricEnabled && dash.walletBiometricCredentialId && dash.walletBiometricPublicKeySpki
        );
      }
    }
  } catch {
    // non-fatal; status still reports server OTP configuration
  }

  const programsCfg = await store.getChoyProgramsConfig();
  const otpSettings = programsCfg.otpSettings || {
    semaphoreRequired: true,
    allowEmailOtpFallback: true,
    allowPinBiometricFallback: true,
  };
  const apiKey = getSemaphoreApiKey();
  const emailConfigured = isEmailOtpConfigured();
  const semaphoreRequired = otpSettings.semaphoreRequired !== false;
  const allowEmailOtpFallback = otpSettings.allowEmailOtpFallback !== false;
  const allowPinBiometricFallback = otpSettings.allowPinBiometricFallback !== false;
  const hasDeliveryChannel = Boolean(apiKey) || (allowEmailOtpFallback && emailConfigured);
  const configured = semaphoreRequired && hasDeliveryChannel;

  const wantsProbe = req.query.probe === '1' || req.query.probe === 'true';
  const [probe, emailProbe] = await Promise.all([
    apiKey && wantsProbe ? probeSemaphoreAccount(apiKey) : Promise.resolve(null),
    emailConfigured && wantsProbe ? probeEmailOtpConfig() : Promise.resolve(null),
  ]);

  return res.json({
    ok: true,
    provider: 'semaphore',
    configured,
    semaphoreRequired,
    semaphoreConfigured: Boolean(apiKey),
    emailConfigured,
    emailProvider: getActiveEmailOtpProvider(),
    allowEmailOtpFallback,
    allowPinBiometricFallback,
    hasWalletPin,
    hasWalletBiometric,
    senderNameConfigured: Boolean(getSemaphoreSenderName()),
    defaultPhone,
    defaultEmail,
    ...(probe
      ? {
          keyValid: probe.keyValid,
          accountStatus: probe.accountStatus,
          creditBalance: probe.creditBalance,
          warning: probe.warning,
        }
      : {}),
    ...(emailProbe?.warning ? { emailWarning: emailProbe.warning } : {}),
  });
});

const OTP_PURPOSE_TITLES: Record<PaymentOtpPurpose, string> = {
  subscription: 'Choy Subscription',
  dtr_subscription: 'Employee DTR Subscription',
  payment: 'Choy Payment',
  withdrawal: 'Choy Cash-Out Withdrawal',
};

app.post('/api/otp/send', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyCookieCsrf(req)) {
      return res.status(403).json({ error: 'Invalid request origin.' });
    }
    pruneExpiredOtpEntries();
    const user = req.choyUser!;
    const apiKey = getSemaphoreApiKey();
    if (!apiKey) {
      return res.status(503).json({
        error: 'SEMAPHORE_API_KEY is not configured yet on the server. Use Email OTP or Wallet PIN / Biometric instead.',
      });
    }

    const rawPurpose = String(req.body?.purpose || '').trim() as PaymentOtpPurpose;
    if (!ALLOWED_OTP_PURPOSES.has(rawPurpose)) {
      return res.status(400).json({ error: 'Invalid OTP purpose.' });
    }

    const normalizedPhone = normalizePhoneForSemaphore(String(req.body?.phone || user.phone || ''));
    if (!normalizedPhone) {
      return res.status(400).json({
        error: 'Enter a valid Philippine mobile number (e.g., 09171234567).',
      });
    }

    const now = Date.now();
    const pendingKey = `${user.id}:${rawPurpose}:sms`;
    const existing = pendingOtpStore.get(pendingKey);
    if (existing && now - existing.lastSentAt < OTP_COOLDOWN_MS) {
      const retryAfterSeconds = Math.ceil((OTP_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
      return res.status(429).json({
        error: `Please wait ${retryAfterSeconds}s before requesting another SMS OTP.`,
        retryAfterSeconds,
      });
    }

    const prevHistory = (otpSendHistoryByUser.get(user.id) || []).filter((ts) => now - ts < OTP_RATE_WINDOW_MS);
    if (prevHistory.length >= OTP_MAX_SENDS_PER_WINDOW) {
      return res.status(429).json({
        error: 'Too many OTP requests in the last 15 minutes. Please wait a few minutes or use Wallet PIN / Biometric.',
      });
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const dispatch = await dispatchSemaphoreSmsOtp({
      apiKey,
      phone: normalizedPhone,
      purposeTitle: OTP_PURPOSE_TITLES[rawPurpose],
      code,
      senderName: getSemaphoreSenderName(),
    });

    if (!dispatch.ok) {
      return res.status(502).json({
        error: `Semaphore could not send OTP: ${dispatch.error}. Try Email OTP or Wallet PIN / Biometric.`,
      });
    }

    pendingOtpStore.set(pendingKey, {
      userId: user.id,
      purpose: rawPurpose,
      channel: 'sms',
      phone: normalizedPhone,
      codeHashHex: hashOtpCode(user.id, rawPurpose, normalizedPhone, dispatch.deliveredCode),
      expiresAt: now + OTP_EXPIRY_MS,
      attempts: 0,
      lastSentAt: now,
    });
    otpSendHistoryByUser.set(user.id, [...prevHistory, now]);

    return res.json({
      ok: true,
      channel: 'sms',
      maskedPhone: maskPhoneNumber(normalizedPhone),
      codeLength: dispatch.deliveredCode.length,
      expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
      cooldownSeconds: Math.floor(OTP_COOLDOWN_MS / 1000),
    });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to send Semaphore SMS OTP.',
    });
  }
});

app.post('/api/otp/send-email', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyCookieCsrf(req)) {
      return res.status(403).json({ error: 'Invalid request origin.' });
    }
    pruneExpiredOtpEntries();
    const user = req.choyUser!;
    const programsCfg = await store.getChoyProgramsConfig();
    if (programsCfg.otpSettings?.allowEmailOtpFallback === false) {
      return res.status(403).json({ error: 'Email OTP backup is currently turned OFF by Admin.' });
    }
    if (!isEmailOtpConfigured()) {
      return res.status(503).json({
        error: 'Email OTP is not configured yet on the server (set RESEND_API_KEY or SMTP_USER + SMTP_PASS). Try Wallet PIN / Biometric instead.',
      });
    }

    const rawPurpose = String(req.body?.purpose || '').trim() as PaymentOtpPurpose;
    if (!ALLOWED_OTP_PURPOSES.has(rawPurpose)) {
      return res.status(400).json({ error: 'Invalid OTP purpose.' });
    }

    const normalizedEmail = normalizeEmailForOtp(String(req.body?.email || user.phone || ''));
    if (!normalizedEmail) {
      return res.status(400).json({
        error: 'Enter a valid email address (e.g., name@gmail.com) to receive the 6-digit OTP.',
      });
    }

    const now = Date.now();
    const pendingKey = `${user.id}:${rawPurpose}:email`;
    const existing = pendingOtpStore.get(pendingKey);
    if (existing && now - existing.lastSentAt < OTP_COOLDOWN_MS) {
      const retryAfterSeconds = Math.ceil((OTP_COOLDOWN_MS - (now - existing.lastSentAt)) / 1000);
      return res.status(429).json({
        error: `Please wait ${retryAfterSeconds}s before requesting another Email OTP.`,
        retryAfterSeconds,
      });
    }

    const prevHistory = (otpSendHistoryByUser.get(user.id) || []).filter((ts) => now - ts < OTP_RATE_WINDOW_MS);
    if (prevHistory.length >= OTP_MAX_SENDS_PER_WINDOW) {
      return res.status(429).json({
        error: 'Too many OTP requests in the last 15 minutes. Please wait a few minutes or use Wallet PIN / Biometric.',
      });
    }

    const code = String(crypto.randomInt(100000, 1000000));
    const dispatch = await dispatchEmailOtpCode({
      toEmail: normalizedEmail,
      purposeTitle: OTP_PURPOSE_TITLES[rawPurpose],
      code,
    });

    if (!dispatch.ok) {
      await store.appendErrorLog({
        source: 'backend',
        severity: 'error',
        message: `Email OTP failed for ${maskEmailAddress(normalizedEmail)} (${rawPurpose}): ${dispatch.error}`,
      });
      return res.status(502).json({ error: dispatch.error });
    }

    pendingOtpStore.set(pendingKey, {
      userId: user.id,
      purpose: rawPurpose,
      channel: 'email',
      phone: normalizedEmail,
      codeHashHex: hashOtpCode(user.id, rawPurpose, normalizedEmail, code),
      expiresAt: now + OTP_EXPIRY_MS,
      attempts: 0,
      lastSentAt: now,
    });
    otpSendHistoryByUser.set(user.id, [...prevHistory, now]);

    return res.json({
      ok: true,
      channel: 'email',
      provider: dispatch.provider,
      maskedTarget: maskEmailAddress(normalizedEmail),
      codeLength: 6,
      expiresInSeconds: Math.floor(OTP_EXPIRY_MS / 1000),
      cooldownSeconds: Math.floor(OTP_COOLDOWN_MS / 1000),
    });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to send Email OTP.',
    });
  }
});

app.post('/api/admin/otp/test-email', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyCookieCsrf(req)) {
      return res.status(403).json({ error: 'Invalid request origin.' });
    }
    if (!isEmailOtpConfigured()) {
      return res.status(503).json({
        error: 'Email OTP is not configured on the server. Set BREVO_API_KEY, RESEND_API_KEY, or SMTP_USER + SMTP_PASS.',
      });
    }
    const targetEmail = normalizeEmailForOtp(String(req.body?.email || ''));
    if (!targetEmail) {
      return res.status(400).json({ error: 'Enter a valid recipient email address (e.g., choyjiez07@gmail.com).' });
    }
    const testCode = String(crypto.randomInt(100000, 1000000));
    const dispatch = await dispatchEmailOtpCode({
      toEmail: targetEmail,
      purposeTitle: 'Choy Chat Admin Email OTP Test',
      code: testCode,
    });
    if (!dispatch.ok) {
      await store.appendErrorLog({
        source: 'backend',
        severity: 'error',
        message: `Admin Email OTP test failed for ${maskEmailAddress(targetEmail)}: ${dispatch.error}`,
      });
      return res.status(502).json({ error: dispatch.error });
    }
    return res.json({
      ok: true,
      provider: dispatch.provider,
      maskedTarget: maskEmailAddress(targetEmail),
    });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to run Email OTP test.',
    });
  }
});

app.post('/api/otp/verify', requireAuth, (req: AuthedRequest, res: Response) => {
  if (!verifyCookieCsrf(req)) {
    return res.status(403).json({ error: 'Invalid request origin.' });
  }
  pruneExpiredOtpEntries();
  const user = req.choyUser!;
  const rawPurpose = String(req.body?.purpose || '').trim() as PaymentOtpPurpose;
  if (!ALLOWED_OTP_PURPOSES.has(rawPurpose)) {
    return res.status(400).json({ error: 'Invalid OTP purpose.' });
  }
  const channel: 'sms' | 'email' = req.body?.channel === 'email' ? 'email' : 'sms';
  const code = String(req.body?.code || '').replace(/[^0-9]/g, '').trim();
  if (code.length < 4 || code.length > 8) {
    return res.status(400).json({
      error: channel === 'email' ? 'Enter the 6-digit OTP sent to your email.' : 'Enter the SMS OTP code sent to your mobile number.',
    });
  }

  const pendingKey = `${user.id}:${rawPurpose}:${channel}`;
  const rec = pendingOtpStore.get(pendingKey);
  if (!rec || rec.expiresAt <= Date.now()) {
    pendingOtpStore.delete(pendingKey);
    return res.status(400).json({
      error: channel === 'email'
        ? 'Email OTP expired or not requested yet. Tap Send Email OTP again.'
        : 'OTP expired or not requested yet. Tap Send SMS OTP again.',
    });
  }

  const submittedTarget =
    channel === 'email'
      ? normalizeEmailForOtp(String(req.body?.email || rec.phone))
      : normalizePhoneForSemaphore(String(req.body?.phone || rec.phone));
  if (!submittedTarget || submittedTarget !== rec.phone) {
    return res.status(400).json({
      error: channel === 'email'
        ? 'Email address changed. Request a new Email OTP for this address.'
        : 'Mobile number changed. Request a new SMS OTP for this number.',
    });
  }

  if (rec.attempts >= OTP_MAX_ATTEMPTS) {
    pendingOtpStore.delete(pendingKey);
    return res.status(429).json({ error: 'Too many wrong attempts. Please request a new OTP.' });
  }

  const candidateHash = Buffer.from(hashOtpCode(user.id, rawPurpose, rec.phone, code), 'hex');
  const expectedHash = Buffer.from(rec.codeHashHex, 'hex');
  const matched =
    candidateHash.length === expectedHash.length && crypto.timingSafeEqual(candidateHash, expectedHash);

  if (!matched) {
    rec.attempts += 1;
    if (rec.attempts >= OTP_MAX_ATTEMPTS) {
      pendingOtpStore.delete(pendingKey);
      return res.status(400).json({ error: 'Too many wrong attempts. Request a new OTP.' });
    }
    return res.status(400).json({
      error: `Incorrect OTP code. ${OTP_MAX_ATTEMPTS - rec.attempts} attempt(s) remaining.`,
    });
  }

  pendingOtpStore.delete(pendingKey);
  const otpToken = `otp_${crypto.randomBytes(24).toString('hex')}`;
  verifiedOtpTokens.set(otpToken, {
    userId: user.id,
    purpose: rawPurpose,
    channel,
    phone: rec.phone,
    expiresAt: Date.now() + OTP_TOKEN_TTL_MS,
  });

  const maskedTarget = channel === 'email' ? maskEmailAddress(rec.phone) : maskPhoneNumber(rec.phone);
  return res.json({
    ok: true,
    channel,
    otpToken,
    maskedPhone: maskedTarget,
    maskedTarget,
    expiresInSeconds: Math.floor(OTP_TOKEN_TTL_MS / 1000),
  });
});

app.post('/api/otp/verify-wallet-fallback', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyCookieCsrf(req)) {
      return res.status(403).json({ error: 'Invalid request origin.' });
    }
    pruneExpiredOtpEntries();
    const user = req.choyUser!;
    const programsCfg = await store.getChoyProgramsConfig();
    if (programsCfg.otpSettings?.allowPinBiometricFallback === false) {
      return res.status(403).json({ error: 'Wallet PIN & Biometric verification fallback is turned OFF by Admin.' });
    }

    const rawPurpose = String(req.body?.purpose || '').trim() as PaymentOtpPurpose;
    if (!ALLOWED_OTP_PURPOSES.has(rawPurpose)) {
      return res.status(400).json({ error: 'Invalid OTP purpose.' });
    }

    const method: 'pin' | 'biometric' = req.body?.method === 'biometric' ? 'biometric' : 'pin';
    const lockCheck = checkWalletPinRateLimit(user.id);
    if (!lockCheck.allowed) {
      return res.status(429).json({
        error: `Too many failed verification attempts. Wait ${lockCheck.retryAfterSec}s.`,
        retryAfterSec: lockCheck.retryAfterSec,
      });
    }

    const dash = await store.getUserDashboard(user.id);

    if (method === 'pin') {
      if (!dash.walletPinHash) {
        return res.status(400).json({
          error: 'No Wallet PIN is set yet. Create a 4–6 digit Wallet PIN inside your Wallet first.',
        });
      }
      const candidatePin = String(req.body?.walletPin || '').trim();
      if (!/^\d{4,6}$/.test(candidatePin) || !verifyPin(candidatePin, dash.walletPinHash)) {
        const failState = recordWalletPinFailure(user.id);
        return res.status(403).json({
          error:
            failState.retryAfterSec > 0
              ? `Too many incorrect Wallet PIN attempts. Locked for ${failState.retryAfterSec}s.`
              : `Incorrect Wallet PIN. ${failState.remainingAttempts} attempt${failState.remainingAttempts === 1 ? '' : 's'} remaining.`,
          retryAfterSec: failState.retryAfterSec,
        });
      }
      clearWalletPinFailures(user.id);
      const otpToken = `otp_${crypto.randomBytes(24).toString('hex')}`;
      verifiedOtpTokens.set(otpToken, {
        userId: user.id,
        purpose: rawPurpose,
        channel: 'wallet_pin',
        phone: 'Wallet PIN',
        expiresAt: Date.now() + OTP_TOKEN_TTL_MS,
      });
      return res.json({
        ok: true,
        channel: 'wallet_pin',
        otpToken,
        maskedTarget: '4–6 Digit Wallet PIN',
        expiresInSeconds: Math.floor(OTP_TOKEN_TTL_MS / 1000),
      });
    }

    if (!dash.walletBiometricEnabled || !dash.walletBiometricCredentialId || !dash.walletBiometricPublicKeySpki) {
      return res.status(400).json({
        error: 'Biometric Unlock is not enabled on this account yet. Use Wallet PIN or enable Fingerprint/Face ID in Wallet.',
      });
    }
    const challengeCheck = consumeBiometricChallenge(user.id, 'unlock');
    if (!challengeCheck.ok) {
      return res.status(400).json({ error: challengeCheck.error });
    }
    const credentialId = typeof req.body?.credentialId === 'string' ? req.body.credentialId.trim() : '';
    const clientDataBuf = fromBase64UrlStrict(req.body?.clientDataJSON, 8192);
    const authDataBuf = fromBase64UrlStrict(req.body?.authenticatorData, 4096);
    const signatureBuf = fromBase64UrlStrict(req.body?.signature, 1024);

    if (
      !credentialId ||
      !timingSafeStringEqual(credentialId, dash.walletBiometricCredentialId) ||
      !clientDataBuf ||
      !authDataBuf ||
      !signatureBuf
    ) {
      const failState = recordWalletPinFailure(user.id);
      return res.status(403).json({
        error: 'Biometric verification failed. Try again or enter your Wallet PIN.',
        retryAfterSec: failState.retryAfterSec,
      });
    }

    let clientData: { type?: string; challenge?: string; origin?: string };
    try {
      clientData = JSON.parse(clientDataBuf.toString('utf8')) as {
        type?: string;
        challenge?: string;
        origin?: string;
      };
    } catch {
      const failState = recordWalletPinFailure(user.id);
      return res.status(403).json({
        error: 'Malformed biometric assertion payload.',
        retryAfterSec: failState.retryAfterSec,
      });
    }

    const originCheck = verifyWebAuthnOrigin(clientData.origin, req);
    if (
      clientData.type !== 'webauthn.get' ||
      typeof clientData.challenge !== 'string' ||
      !timingSafeStringEqual(clientData.challenge, challengeCheck.challenge) ||
      !originCheck.ok ||
      !verifyWebAuthnAuthenticatorData(authDataBuf, originCheck.hostname)
    ) {
      const failState = recordWalletPinFailure(user.id);
      return res.status(403).json({
        error: 'Biometric verification could not be confirmed on this device.',
        retryAfterSec: failState.retryAfterSec,
      });
    }

    let signatureValid = false;
    try {
      const spkiBuf = fromBase64UrlStrict(dash.walletBiometricPublicKeySpki, 2048);
      if (spkiBuf) {
        const publicKey = crypto.createPublicKey({ key: spkiBuf, format: 'der', type: 'spki' });
        const clientDataHash = crypto.createHash('sha256').update(clientDataBuf).digest();
        const signedPayload = Buffer.concat([authDataBuf, clientDataHash]);
        signatureValid = crypto.verify('sha256', signedPayload, publicKey, signatureBuf);
      }
    } catch {
      signatureValid = false;
    }

    if (!signatureValid) {
      const failState = recordWalletPinFailure(user.id);
      return res.status(403).json({
        error:
          failState.retryAfterSec > 0
            ? `Too many failed attempts. Locked for ${failState.retryAfterSec}s.`
            : 'Biometric signature check failed. Use your Wallet PIN instead.',
        retryAfterSec: failState.retryAfterSec,
      });
    }

    clearWalletPinFailures(user.id);
    const otpToken = `otp_${crypto.randomBytes(24).toString('hex')}`;
    verifiedOtpTokens.set(otpToken, {
      userId: user.id,
      purpose: rawPurpose,
      channel: 'biometric',
      phone: dash.walletBiometricDeviceLabel || 'Device Biometrics',
      expiresAt: Date.now() + OTP_TOKEN_TTL_MS,
    });
    return res.json({
      ok: true,
      channel: 'biometric',
      otpToken,
      maskedTarget: dash.walletBiometricDeviceLabel || 'Fingerprint / Face ID',
      expiresInSeconds: Math.floor(OTP_TOKEN_TTL_MS / 1000),
    });
  } catch (err: unknown) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Wallet PIN / Biometric verification failed.',
    });
  }
});

// ============================================================================
// ADMIN CSV EXPORT DIARY & SYNC FILE
// ============================================================================
app.get('/api/admin/csv-diary', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
  try {
    const state = await store.getAdminCsvDiaryState();
    return res.json({
      ok: true,
      diary: state,
      r2Configured: isR2DiaryConfigured(),
      r2Bucket: getR2DiaryBucket(),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load Admin CSV Diary.' });
  }
});

app.post('/api/admin/csv-diary', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyCookieCsrf(req)) {
      return res.status(403).json({ error: 'Invalid request origin.' });
    }
    const admin = req.choyUser!;
    const title = typeof req.body?.title === 'string' && req.body.title.trim() ? req.body.title.trim().slice(0, 140) : 'CSV Export';
    const rawFileName =
      typeof req.body?.fileName === 'string' && req.body.fileName.trim()
        ? req.body.fileName.trim().replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 140)
        : `export_${new Date().toISOString().slice(0, 10)}.csv`;
    const fileName = rawFileName.toLowerCase().endsWith('.csv') ? rawFileName : `${rawFileName}.csv`;
    const source = typeof req.body?.source === 'string' && req.body.source.trim() ? req.body.source.trim().slice(0, 80) : 'App Export';
    const csvContent = typeof req.body?.csvContent === 'string' ? req.body.csvContent.slice(0, 250000) : '';
    if (!csvContent.trim()) {
      return res.status(400).json({ error: 'CSV content is required.' });
    }
    const computedRows = Math.max(0, csvContent.split(/\r?\n/).filter((l: string) => l.trim().length > 0).length - 1);
    const rowCount = Number.isFinite(Number(req.body?.rowCount)) ? Math.max(0, Math.round(Number(req.body.rowCount))) : computedRows;
    const now = new Date().toISOString();

    const state = await store.getAdminCsvDiaryState();
    const entry: StoredAdminCsvDiaryEntry = {
      id: `csv_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      title,
      fileName,
      source,
      csvContent,
      rowCount,
      sizeBytes: Buffer.byteLength(csvContent, 'utf8'),
      exportedBy: admin.name,
      createdAt: now,
      syncStatus: 'pending',
    };
    state.entries = [entry, ...state.entries].slice(0, 120);
    const saved = await store.saveAdminCsvDiaryState(state);
    broadcastSync('admin_csv_diary');
    return res.status(201).json({ ok: true, entry, diary: saved });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to record CSV export.' });
  }
});

app.delete('/api/admin/csv-diary/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyCookieCsrf(req)) {
      return res.status(403).json({ error: 'Invalid request origin.' });
    }
    const id = String(req.params.id || '').trim();
    const state = await store.getAdminCsvDiaryState();
    state.entries = state.entries.filter((e) => e.id !== id);
    const saved = await store.saveAdminCsvDiaryState(state);
    broadcastSync('admin_csv_diary');
    return res.json({ ok: true, diary: saved });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete CSV diary entry.' });
  }
});

app.post('/api/admin/csv-diary/sync', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyCookieCsrf(req)) {
      return res.status(403).json({ error: 'Invalid request origin.' });
    }
    const admin = req.choyUser!;
    const state = await store.getAdminCsvDiaryState();
    const now = new Date().toISOString();
    const stamp = now.replace(/[:.]/g, '-').slice(0, 19);
    const syncFileName = `choychat-admin-csv-diary-sync-${stamp}.csv`;

    // Build consolidated sync CSV bundle containing index + contents metadata
    const escapeSyncCell = (v: unknown) => {
      const s = String(v ?? '');
      const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const syncRows: string[] = [
      ['ID', 'Title', 'FileName', 'Source', 'Rows', 'Bytes', 'ExportedBy', 'CreatedAt', 'CSVContent'].join(','),
      ...state.entries.map((e) =>
        [
          escapeSyncCell(e.id),
          escapeSyncCell(e.title),
          escapeSyncCell(e.fileName),
          escapeSyncCell(e.source),
          escapeSyncCell(e.rowCount),
          escapeSyncCell(e.sizeBytes),
          escapeSyncCell(e.exportedBy),
          escapeSyncCell(e.createdAt),
          escapeSyncCell(e.csvContent),
        ].join(',')
      ),
    ];
    const syncFileContent = syncRows.join('\n');
    const syncBuffer = Buffer.from(syncFileContent, 'utf8');

    let provider: 'r2' | 'database' | 'local' = store.storageStatus === 'postgres_connected' ? 'database' : 'local';
    let r2Key: string | undefined;

    if (isR2DiaryConfigured()) {
      try {
        const uploaded = await uploadDiaryFileToR2(admin.id, syncBuffer, 'text/csv', syncFileName);
        provider = 'r2';
        r2Key = uploaded.objectKey;
      } catch (r2Err) {
        console.warn('[Admin CSV Diary Sync] R2 upload skipped/fallback:', r2Err instanceof Error ? r2Err.message : r2Err);
      }
    }

    state.entries = state.entries.map((e) => ({
      ...e,
      syncedAt: now,
      syncStatus: 'synced' as const,
      r2Key: r2Key || e.r2Key,
    }));
    state.lastSyncedAt = now;
    state.lastSyncProvider = provider;
    state.lastSyncFileKey = r2Key;
    state.lastSyncFileName = syncFileName;

    const saved = await store.saveAdminCsvDiaryState(state);
    broadcastSync('admin_csv_diary');
    return res.json({
      ok: true,
      diary: saved,
      syncFileName,
      syncFileContent,
      provider,
      r2Key: r2Key || null,
      syncedAt: now,
      syncedCount: saved.entries.length,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to sync Admin CSV Diary.' });
  }
});

// ============================================================================
// ADMIN AGENT SETUP, AGENT DUTY DESK, CHOY STORE ON-DUTY & 25% CI COMMISSION
// ============================================================================
function buildAdminOnlyReceivingAccounts(cfg: ReturnType<typeof sanitizePaymentTerminalConfig>) {
  return {
    merchantName: cfg.merchantName,
    terminalId: cfg.terminalId,
    gcashEnabled: cfg.gcashEnabled,
    gcashName: cfg.gcashName,
    gcashNumber: cfg.gcashNumber,
    gcashQrUrl: cfg.gcashQrUrl,
    mayaEnabled: cfg.mayaEnabled,
    mayaName: cfg.mayaName,
    mayaNumber: cfg.mayaNumber,
    mayaQrUrl: cfg.mayaQrUrl,
    qrphEnabled: cfg.qrphEnabled,
    qrphLabel: cfg.qrphLabel,
    qrphQrUrl: cfg.qrphQrUrl,
    bankEnabled: cfg.bankEnabled,
    bankName: cfg.bankName,
    bankAccountName: cfg.bankAccountName,
    bankAccountNumber: cfg.bankAccountNumber,
    instructions: cfg.instructions,
    adminOnlyPolicy:
      'All user Cash-In payments go strictly to Admin official receiving accounts only. No personal agent receiving accounts are permitted.',
  };
}

function getActiveAgentForUserFromState(
  agents: StoredAgentProfile[],
  userId: string
): StoredAgentProfile | null {
  return agents.find((a) => a.userId === userId && a.active) || null;
}

app.get('/api/choy/agents/duty-status', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const [agentState, terminalCfg] = await Promise.all([
      store.getAgentSystemState(),
      store.getPaymentTerminalConfig(),
    ]);
    const activeAgents = agentState.agents.filter((a) => a.active);
    const onDutyAgents = activeAgents
      .filter((a) => a.onDuty)
      .map((a) => ({
        id: a.id,
        userId: a.userId,
        userName: a.userName,
        onDuty: a.onDuty,
        dutyStartTime: a.dutyStartTime,
        dutyEndTime: a.dutyEndTime,
        dutyDays: a.dutyDays,
        dutyHoursNote: a.dutyHoursNote,
        permissions: a.permissions,
      }));
    const myAgentProfile = getActiveAgentForUserFromState(agentState.agents, user.id);
    return res.json({
      ok: true,
      onDutyAgents,
      totalActiveAgents: activeAgents.length,
      myAgentProfile,
      isAgent: Boolean(myAgentProfile),
      adminReceivingAccounts: buildAdminOnlyReceivingAccounts(terminalCfg),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load Agent duty status.' });
  }
});

app.get('/api/choy/admin/agents', requireAuth, requireAdmin, async (_req: AuthedRequest, res: Response) => {
  try {
    const [agentState, users, terminalCfg] = await Promise.all([
      store.getAgentSystemState(),
      store.listUsers(true),
      store.getPaymentTerminalConfig(),
    ]);
    const selectableUsers = users
      .filter((u) => u.role !== 'admin')
      .map((u) => ({
        id: u.id,
        name: u.name,
        phone: u.phone,
        status: u.status,
      }));
    return res.json({
      ok: true,
      agents: agentState.agents,
      commissions: agentState.commissions,
      cashOutAlerts: agentState.cashOutAlerts,
      selectableUsers,
      adminReceivingAccounts: buildAdminOnlyReceivingAccounts(terminalCfg),
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load Admin Agent Setup.' });
  }
});

app.post('/api/choy/admin/agents', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyCookieCsrf(req)) {
      return res.status(403).json({ error: 'Invalid request origin.' });
    }
    const admin = req.choyUser!;
    const mode: 'existing' | 'new' = req.body?.mode === 'new' ? 'new' : 'existing';
    let targetUser: StoredUser | null = null;

    if (mode === 'new') {
      const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 80) : '';
      const rawPhone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
      const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
      const phone = normalizePhone(rawPhone);
      if (name.length < 2) {
        return res.status(400).json({ error: 'Enter an Agent full name (at least 2 characters).' });
      }
      if (!/^09\d{9}$/.test(phone) && !/^\+?\d{10,15}$/.test(phone)) {
        return res.status(400).json({ error: 'Enter a valid mobile number for the new Agent.' });
      }
      if (!/^\d{4,6}$/.test(pin)) {
        return res.status(400).json({ error: 'Agent login PIN must be 4 to 6 digits.' });
      }
      const existingByPhone = await store.getUserByPhone(phone);
      if (existingByPhone) {
        return res.status(409).json({ error: 'That mobile number is already registered. Select it under Existing User instead.' });
      }
      targetUser = await store.createUser({
        name,
        phone,
        pin,
        role: 'member',
        status: 'approved',
      });
    } else {
      const userId = typeof req.body?.userId === 'string' ? req.body.userId.trim() : '';
      if (!userId) {
        return res.status(400).json({ error: 'Select a user account to assign Agent access.' });
      }
      targetUser = await store.getUserById(userId);
      if (!targetUser) {
        return res.status(404).json({ error: 'Selected user account not found.' });
      }
      if (targetUser.status !== 'approved') {
        await store.updateUserStatus(targetUser.id, 'approved');
      }
    }

    const state = await store.getAgentSystemState();
    const existingAgent = state.agents.find((a) => a.userId === targetUser!.id);
    if (existingAgent) {
      return res.status(409).json({ error: `${targetUser.name} is already registered as an Agent.` });
    }

    const dutyStartTime =
      typeof req.body?.dutyStartTime === 'string' && /^\d{2}:\d{2}$/.test(req.body.dutyStartTime.trim())
        ? req.body.dutyStartTime.trim()
        : '08:00';
    const dutyEndTime =
      typeof req.body?.dutyEndTime === 'string' && /^\d{2}:\d{2}$/.test(req.body.dutyEndTime.trim())
        ? req.body.dutyEndTime.trim()
        : '17:00';
    const dutyDays =
      typeof req.body?.dutyDays === 'string' && req.body.dutyDays.trim()
        ? req.body.dutyDays.trim().slice(0, 60)
        : 'Mon–Sun';
    const dutyHoursNote =
      typeof req.body?.dutyHoursNote === 'string' ? req.body.dutyHoursNote.trim().slice(0, 160) : '';
    const onDuty = req.body?.onDuty !== false;
    const perms = req.body?.permissions && typeof req.body.permissions === 'object' ? req.body.permissions : {};

    const now = new Date().toISOString();
    const newAgent: StoredAgentProfile = {
      id: `agt_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      userId: targetUser.id,
      userName: targetUser.name,
      userPhone: targetUser.phone,
      active: true,
      onDuty,
      dutyStartTime,
      dutyEndTime,
      dutyDays,
      dutyHoursNote,
      commissionRatePercent: 25,
      permissions: {
        canAcceptProfileKyc: perms.canAcceptProfileKyc !== false,
        canAcceptCashIn: perms.canAcceptCashIn !== false,
        canAcceptCashOut: perms.canAcceptCashOut !== false,
        canEditTransactions: Boolean(perms.canEditTransactions),
      },
      totalAcceptedCashInPhp: 0,
      totalCommissionPhp: 0,
      acceptedCashInCount: 0,
      acceptedCashOutCount: 0,
      acceptedKycCount: 0,
      createdBy: admin.name,
      createdAt: now,
      updatedAt: now,
    };

    state.agents = [newAgent, ...state.agents];
    const saved = await store.saveAgentSystemState(state);
    broadcastSync('agents');
    broadcastSync('users');
    return res.status(201).json({ ok: true, agent: newAgent, agents: saved.agents });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create Agent.' });
  }
});

app.put('/api/choy/admin/agents/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyCookieCsrf(req)) {
      return res.status(403).json({ error: 'Invalid request origin.' });
    }
    const id = String(req.params.id || '').trim();
    const state = await store.getAgentSystemState();
    const idx = state.agents.findIndex((a) => a.id === id);
    if (idx < 0) {
      return res.status(404).json({ error: 'Agent profile not found.' });
    }
    const current = state.agents[idx];
    const perms = req.body?.permissions && typeof req.body.permissions === 'object' ? req.body.permissions : null;

    const updated: StoredAgentProfile = {
      ...current,
      active: typeof req.body?.active === 'boolean' ? req.body.active : current.active,
      onDuty: typeof req.body?.onDuty === 'boolean' ? req.body.onDuty : current.onDuty,
      dutyStartTime:
        typeof req.body?.dutyStartTime === 'string' && /^\d{2}:\d{2}$/.test(req.body.dutyStartTime.trim())
          ? req.body.dutyStartTime.trim()
          : current.dutyStartTime,
      dutyEndTime:
        typeof req.body?.dutyEndTime === 'string' && /^\d{2}:\d{2}$/.test(req.body.dutyEndTime.trim())
          ? req.body.dutyEndTime.trim()
          : current.dutyEndTime,
      dutyDays:
        typeof req.body?.dutyDays === 'string' && req.body.dutyDays.trim()
          ? req.body.dutyDays.trim().slice(0, 60)
          : current.dutyDays,
      dutyHoursNote:
        typeof req.body?.dutyHoursNote === 'string' ? req.body.dutyHoursNote.trim().slice(0, 160) : current.dutyHoursNote,
      commissionRatePercent: 25,
      permissions: perms
        ? {
            canAcceptProfileKyc: Boolean(perms.canAcceptProfileKyc),
            canAcceptCashIn: Boolean(perms.canAcceptCashIn),
            canAcceptCashOut: Boolean(perms.canAcceptCashOut),
            canEditTransactions: Boolean(perms.canEditTransactions),
          }
        : current.permissions,
      updatedAt: new Date().toISOString(),
    };
    state.agents[idx] = updated;
    const saved = await store.saveAgentSystemState(state);
    broadcastSync('agents');
    return res.json({ ok: true, agent: updated, agents: saved.agents });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update Agent.' });
  }
});

app.delete('/api/choy/admin/agents/:id', requireAuth, requireAdmin, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyCookieCsrf(req)) {
      return res.status(403).json({ error: 'Invalid request origin.' });
    }
    const id = String(req.params.id || '').trim();
    const state = await store.getAgentSystemState();
    state.agents = state.agents.filter((a) => a.id !== id);
    const saved = await store.saveAgentSystemState(state);
    broadcastSync('agents');
    return res.json({ ok: true, agents: saved.agents });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to remove Agent.' });
  }
});

app.post(
  '/api/choy/admin/agents/commissions/:id/mark-paid',
  requireAuth,
  requireAdmin,
  async (req: AuthedRequest, res: Response) => {
    try {
      if (!verifyCookieCsrf(req)) {
        return res.status(403).json({ error: 'Invalid request origin.' });
      }
      const admin = req.choyUser!;
      const id = String(req.params.id || '').trim();
      const state = await store.getAgentSystemState();
      const rec = state.commissions.find((c) => c.id === id);
      if (!rec) {
        return res.status(404).json({ error: 'Commission record not found.' });
      }
      rec.status = 'paid';
      rec.paidAt = new Date().toISOString();
      rec.paidBy = admin.name;
      const saved = await store.saveAgentSystemState(state);
      broadcastSync('agents');
      return res.json({ ok: true, commission: rec, commissions: saved.commissions });
    } catch (err: unknown) {
      return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to mark commission paid.' });
    }
  }
);

app.post(
  '/api/choy/admin/agents/cashout-alerts/:id/ack',
  requireAuth,
  requireAdmin,
  async (req: AuthedRequest, res: Response) => {
    try {
      if (!verifyCookieCsrf(req)) {
        return res.status(403).json({ error: 'Invalid request origin.' });
      }
      const admin = req.choyUser!;
      const id = String(req.params.id || '').trim();
      const state = await store.getAgentSystemState();
      const alert = state.cashOutAlerts.find((a) => a.id === id);
      if (!alert) {
        return res.status(404).json({ error: 'Cash-Out alert not found.' });
      }
      alert.status = 'acknowledged';
      alert.acknowledgedBy = admin.name;
      alert.acknowledgedAt = new Date().toISOString();
      const saved = await store.saveAgentSystemState(state);
      broadcastSync('agents');
      return res.json({ ok: true, alert, cashOutAlerts: saved.cashOutAlerts });
    } catch (err: unknown) {
      return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to acknowledge alert.' });
    }
  }
);

app.get('/api/choy/agent/workspace', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const isAdmin = user.role === 'admin';
    const agentState = await store.getAgentSystemState();
    const myAgent = getActiveAgentForUserFromState(agentState.agents, user.id);

    if (!isAdmin && !myAgent) {
      return res.status(403).json({ error: 'Active Agent access is required.' });
    }

    const canKyc = isAdmin || Boolean(myAgent?.permissions.canAcceptProfileKyc);
    const canCi = isAdmin || Boolean(myAgent?.permissions.canAcceptCashIn);
    const canCo = isAdmin || Boolean(myAgent?.permissions.canAcceptCashOut);
    const canEdit = isAdmin || Boolean(myAgent?.permissions.canEditTransactions);

    const [allUsers, allDashboards, terminalTxs, terminalCfg] = await Promise.all([
      store.listUsers(true),
      store.listAllUserDashboards(),
      canCi ? store.listPaymentTerminalTransactions() : Promise.resolve([]),
      store.getPaymentTerminalConfig(),
    ]);
    const userById = new Map(allUsers.map((u) => [u.id, u]));

    const kycQueue = canKyc
      ? allDashboards
          .filter((d) => d.kycStatus === 'pending' || d.kycStatus === 'approved' || d.kycStatus === 'rejected')
          .map((d) => {
            const u = userById.get(d.userId);
            return {
              userId: d.userId,
              userName: u?.name || d.kycCompleteName || 'Member',
              userPhone: u?.phone || '',
              kycCompleteName: d.kycCompleteName || u?.name || 'Member',
              kycAddress: d.kycAddress || '',
              kycAge: d.kycAge ?? null,
              kycSex: d.kycSex || '',
              kycValidIdType: d.kycValidIdType || '',
              kycValidIdName: d.kycValidIdName || '',
              kycValidIdImageUrl: d.kycValidIdImageUrl || '',
              kycStatus: d.kycStatus || 'unverified',
              kycSubmittedAt: d.kycSubmittedAt || d.updatedAt,
              kycReviewedBy: d.kycReviewedBy || null,
              kycReviewedAt: d.kycReviewedAt || null,
              kycRejectionReason: d.kycRejectionReason || null,
            };
          })
          .sort((a, b) => {
            if (a.kycStatus !== b.kycStatus) return a.kycStatus === 'pending' ? -1 : 1;
            return String(b.kycSubmittedAt || '').localeCompare(String(a.kycSubmittedAt || ''));
          })
          .slice(0, 100)
      : [];

    const cashOutQueue: Array<{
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
    }> = [];

    if (canCo) {
      for (const d of allDashboards) {
        const u = userById.get(d.userId);
        for (const w of d.withdrawalRequests || []) {
          cashOutQueue.push({
            withdrawalId: w.id,
            userId: d.userId,
            userName: u?.name || w.receiverName || 'Member',
            userPhone: u?.phone || '',
            receiverName: w.receiverName,
            walletType: w.walletType,
            accountNumber: w.accountNumber,
            amount: w.amount,
            status: w.status,
            note: w.note,
            reviewedBy: w.reviewedBy,
            reviewedAt: w.reviewedAt,
            editedBy: w.editedBy,
            editedAt: w.editedAt,
            adminContactedAt: w.adminContactedAt,
            adminContactedBy: w.adminContactedBy,
            createdAt: w.createdAt,
          });
        }
      }
      cashOutQueue.sort((a, b) => {
        if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
        return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
      });
    }

    const myCommissions = isAdmin
      ? agentState.commissions.slice(0, 120)
      : agentState.commissions.filter((c) => c.agentUserId === user.id).slice(0, 120);

    const myCashOutAlerts = isAdmin
      ? agentState.cashOutAlerts.slice(0, 80)
      : agentState.cashOutAlerts.filter((a) => a.agentUserId === user.id).slice(0, 80);

    return res.json({
      ok: true,
      isAdmin,
      agentProfile: myAgent,
      permissions: {
        canAcceptProfileKyc: canKyc,
        canAcceptCashIn: canCi,
        canAcceptCashOut: canCo,
        canEditTransactions: canEdit,
      },
      adminReceivingAccounts: buildAdminOnlyReceivingAccounts(terminalCfg),
      kycQueue,
      cashInQueue: canCi ? terminalTxs.slice(0, 120) : [],
      cashOutQueue: cashOutQueue.slice(0, 120),
      commissions: myCommissions,
      cashOutAlerts: myCashOutAlerts,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load Agent Workspace.' });
  }
});

app.post('/api/choy/agent/kyc/:userId/status', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyCookieCsrf(req)) {
      return res.status(403).json({ error: 'Invalid request origin.' });
    }
    const actor = req.choyUser!;
    const isAdmin = actor.role === 'admin';
    const agentState = await store.getAgentSystemState();
    const myAgent = getActiveAgentForUserFromState(agentState.agents, actor.id);

    if (!isAdmin && (!myAgent || !myAgent.permissions.canAcceptProfileKyc)) {
      return res.status(403).json({ error: 'You do not have Agent permission to approve/reject User Profile KYC.' });
    }

    const targetUserId = String(req.params.userId || '').trim();
    const nextStatus = req.body?.status === 'approved' ? 'approved' : req.body?.status === 'rejected' ? 'rejected' : null;
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 260) : '';
    if (!targetUserId || !nextStatus) {
      return res.status(400).json({ error: 'Valid userId and status (approved or rejected) are required.' });
    }

    const targetUser = await store.getUserById(targetUserId);
    if (!targetUser) {
      return res.status(404).json({ error: 'User account not found.' });
    }
    const dash = await store.getUserDashboard(targetUserId);
    const now = new Date().toISOString();
    dash.kycStatus = nextStatus;
    dash.kycReviewedBy = isAdmin ? actor.name : `Agent ${actor.name}`;
    dash.kycReviewedAt = now;
    dash.kycRejectionReason = nextStatus === 'rejected' ? reason || 'Please re-check your details and Valid ID.' : undefined;
    const savedDash = await store.saveUserDashboard(dash);
    if (nextStatus === 'approved') {
      await store.updateUserStatus(targetUserId, 'approved');
    }

    if (myAgent && nextStatus === 'approved') {
      myAgent.acceptedKycCount = (myAgent.acceptedKycCount || 0) + 1;
      myAgent.updatedAt = now;
      await store.saveAgentSystemState(agentState);
      broadcastSync('agents');
    }
    broadcastSync('users');
    return res.json({ ok: true, userDashboard: sanitizeUserDashboardForClient(savedDash) });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update KYC status.' });
  }
});

app.post('/api/choy/agent/cash-in/:txId/accept', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyCookieCsrf(req)) {
      return res.status(403).json({ error: 'Invalid request origin.' });
    }
    const actor = req.choyUser!;
    const isAdmin = actor.role === 'admin';
    const agentState = await store.getAgentSystemState();
    const myAgent = getActiveAgentForUserFromState(agentState.agents, actor.id);

    if (!isAdmin && (!myAgent || !myAgent.permissions.canAcceptCashIn)) {
      return res.status(403).json({ error: 'You do not have Agent permission to accept Cash-In transactions.' });
    }
    if (!isAdmin && myAgent && !myAgent.onDuty) {
      return res.status(403).json({ error: 'Your Agent shift is currently OFF DUTY. Ask Admin to set you On Duty first.' });
    }

    const txId = String(req.params.txId || '').trim();
    const nextStatus = req.body?.status === 'approved' ? 'approved' : req.body?.status === 'rejected' ? 'rejected' : '';
    const rejectionReason = typeof req.body?.rejectionReason === 'string' ? req.body.rejectionReason.trim().slice(0, 200) : '';
    if (!txId || !nextStatus) {
      return res.status(400).json({ error: 'Transaction ID and status (approved or rejected) are required.' });
    }

    const reviewerLabel = isAdmin ? actor.name : `Agent ${actor.name}`;
    const result = await finalizePaymentTerminalTransaction(txId, nextStatus, reviewerLabel, rejectionReason, actor.id);
    if (!result.ok) {
      return res.status(result.statusCode).json({ error: result.error });
    }

    let commissionRecord: StoredAgentCommissionRecord | null = null;
    if (myAgent && nextStatus === 'approved') {
      const tx = result.transaction;
      const amountPhp = Math.round(Number(tx.amountPhp || 0) * 100) / 100;
      const commissionPhp = Math.round(amountPhp * 0.25 * 100) / 100;
      const now = new Date().toISOString();
      const alreadyRecorded = agentState.commissions.some(
        (c) => c.txType === 'cash_in' && c.txId === tx.id && c.agentId === myAgent.id
      );
      if (!alreadyRecorded && amountPhp > 0) {
        commissionRecord = {
          id: `agtc_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
          agentId: myAgent.id,
          agentUserId: myAgent.userId,
          agentName: myAgent.userName,
          txType: 'cash_in',
          txId: tx.id,
          memberUserId: tx.userId,
          memberName: tx.userName,
          amountPhp,
          commissionRatePercent: 25,
          commissionPhp,
          status: 'recorded',
          dutyWindow: `${myAgent.dutyStartTime}–${myAgent.dutyEndTime} (${myAgent.dutyDays})`,
          note: `25% Duty Commission on accepted Cash-In ${tx.referenceCode} (${tx.channel.toUpperCase()})`,
          createdAt: now,
        };
        agentState.commissions = [commissionRecord, ...agentState.commissions].slice(0, 500);
        myAgent.totalAcceptedCashInPhp = Math.round((myAgent.totalAcceptedCashInPhp + amountPhp) * 100) / 100;
        myAgent.totalCommissionPhp = Math.round((myAgent.totalCommissionPhp + commissionPhp) * 100) / 100;
        myAgent.acceptedCashInCount = (myAgent.acceptedCashInCount || 0) + 1;
        myAgent.updatedAt = now;
        await store.saveAgentSystemState(agentState);
        broadcastSync('agents');
      }
    }

    return res.json({
      ok: true,
      transaction: result.transaction,
      commissionRecord,
    });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to process Cash-In transaction.' });
  }
});

app.patch('/api/choy/agent/transactions/:kind/:txId', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyCookieCsrf(req)) {
      return res.status(403).json({ error: 'Invalid request origin.' });
    }
    const actor = req.choyUser!;
    const isAdmin = actor.role === 'admin';
    const agentState = await store.getAgentSystemState();
    const myAgent = getActiveAgentForUserFromState(agentState.agents, actor.id);

    // STRICT RULE: Agent can edit CI/CO transaction ONLY if Admin authorized canEditTransactions
    if (!isAdmin && (!myAgent || !myAgent.permissions.canEditTransactions)) {
      return res.status(403).json({
        error: 'Editing blocked: Admin authorization is required before an Agent can edit Cash-In or Cash-Out transactions.',
      });
    }

    const kind = req.params.kind === 'cash_out' ? 'cash_out' : req.params.kind === 'cash_in' ? 'cash_in' : '';
    const txId = String(req.params.txId || '').trim();
    if (!kind || !txId) {
      return res.status(400).json({ error: 'Valid transaction kind (cash_in or cash_out) and txId are required.' });
    }

    const now = new Date().toISOString();
    const editorLabel = isAdmin ? `Admin ${actor.name}` : `Agent ${actor.name}`;

    if (kind === 'cash_in') {
      const existing = await store.getPaymentTerminalTransactionById(txId);
      if (!existing) {
        return res.status(404).json({ error: 'Cash-In transaction not found.' });
      }
      if (existing.status !== 'pending') {
        return res.status(409).json({ error: 'Only pending Cash-In transactions can be edited.' });
      }
      const nextAmount =
        req.body?.amountPhp !== undefined ? Math.round(Number(req.body.amountPhp) * 100) / 100 : existing.amountPhp;
      if (!Number.isFinite(nextAmount) || nextAmount <= 0 || nextAmount > 500000) {
        return res.status(400).json({ error: 'Enter a valid Cash-In PHP amount.' });
      }
      const nextPayerRef =
        typeof req.body?.payerReference === 'string' && req.body.payerReference.trim()
          ? req.body.payerReference.trim().slice(0, 80)
          : existing.payerReference;
      const nextNote =
        typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 220) : existing.note;

      const programsCfg = await store.getChoyProgramsConfig();
      const conversionRate = Math.max(0.01, Number(programsCfg.choyWallet?.conversionRate || 10));
      const updatedTx: StoredPaymentTerminalTx = {
        ...existing,
        amountPhp: nextAmount,
        totalPhp: Math.round((nextAmount + Number(existing.feePhp || 0)) * 100) / 100,
        choyCoinsPreview:
          existing.purpose === 'choy_coins'
            ? Math.round(nextAmount * conversionRate * 100) / 100
            : existing.choyCoinsPreview,
        payerReference: nextPayerRef,
        note: `${nextNote}${nextNote ? ' · ' : ''}[Edited by ${editorLabel}]`.slice(0, 240),
      };
      const saved = await store.savePaymentTerminalTransaction(updatedTx);
      broadcastSync('payment_terminal');
      return res.json({ ok: true, transaction: saved });
    }

    // cash_out edit
    const memberUserId = typeof req.body?.userId === 'string' ? req.body.userId.trim() : '';
    if (!memberUserId) {
      return res.status(400).json({ error: 'userId is required to edit a Cash-Out request.' });
    }
    const dash = await store.getUserDashboard(memberUserId);
    const list = Array.isArray(dash.withdrawalRequests) ? [...dash.withdrawalRequests] : [];
    const wIdx = list.findIndex((w) => w.id === txId);
    if (wIdx < 0) {
      return res.status(404).json({ error: 'Cash-Out request not found.' });
    }
    const current = list[wIdx];
    if (current.status !== 'pending') {
      return res.status(409).json({ error: 'Only pending Cash-Out requests can be edited.' });
    }
    const nextAmount =
      req.body?.amount !== undefined ? Math.round(Number(req.body.amount) * 100) / 100 : current.amount;
    if (!Number.isFinite(nextAmount) || nextAmount <= 0 || nextAmount > 500000) {
      return res.status(400).json({ error: 'Enter a valid Cash-Out PHP amount.' });
    }
    const delta = Math.round((nextAmount - current.amount) * 100) / 100;
    if (delta > 0 && dash.walletBalance < delta) {
      return res.status(400).json({ error: 'Member wallet balance is insufficient for the increased Cash-Out amount.' });
    }
    if (delta !== 0) {
      dash.walletBalance = Math.round((dash.walletBalance - delta) * 100) / 100;
    }
    const updatedW = {
      ...current,
      amount: nextAmount,
      receiverName:
        typeof req.body?.receiverName === 'string' && req.body.receiverName.trim()
          ? req.body.receiverName.trim().slice(0, 100)
          : current.receiverName,
      walletType:
        typeof req.body?.walletType === 'string' && req.body.walletType.trim()
          ? req.body.walletType.trim().slice(0, 50)
          : current.walletType,
      accountNumber:
        typeof req.body?.accountNumber === 'string' && req.body.accountNumber.trim()
          ? req.body.accountNumber.trim().slice(0, 60)
          : current.accountNumber,
      note:
        typeof req.body?.note === 'string' && req.body.note.trim()
          ? req.body.note.trim().slice(0, 200)
          : current.note,
      editedBy: editorLabel,
      editedAt: now,
    };
    list[wIdx] = updatedW;
    dash.withdrawalRequests = list;
    await store.saveUserDashboard(dash);
    broadcastSync('users');
    broadcastSync('agents');
    return res.json({ ok: true, withdrawal: updatedW });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to edit transaction.' });
  }
});

app.post('/api/choy/agent/cash-out/:userId/:withdrawalId/action', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    if (!verifyCookieCsrf(req)) {
      return res.status(403).json({ error: 'Invalid request origin.' });
    }
    const actor = req.choyUser!;
    const isAdmin = actor.role === 'admin';
    const agentState = await store.getAgentSystemState();
    const myAgent = getActiveAgentForUserFromState(agentState.agents, actor.id);

    if (!isAdmin && (!myAgent || !myAgent.permissions.canAcceptCashOut)) {
      return res.status(403).json({ error: 'You do not have Agent permission to handle Cash-Out requests.' });
    }

    const memberUserId = String(req.params.userId || '').trim();
    const withdrawalId = String(req.params.withdrawalId || '').trim();
    const action = String(req.body?.action || '').trim();
    if (!memberUserId || !withdrawalId || !['contact_admin', 'complete', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'Invalid Cash-Out action.' });
    }

    const [memberUser, dash] = await Promise.all([
      store.getUserById(memberUserId),
      store.getUserDashboard(memberUserId),
    ]);
    if (!memberUser) {
      return res.status(404).json({ error: 'Member account not found.' });
    }
    const list = Array.isArray(dash.withdrawalRequests) ? [...dash.withdrawalRequests] : [];
    const wIdx = list.findIndex((w) => w.id === withdrawalId);
    if (wIdx < 0) {
      return res.status(404).json({ error: 'Cash-Out request not found.' });
    }
    const item = list[wIdx];
    const now = new Date().toISOString();

    if (action === 'contact_admin') {
      const customMsg = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 260) : '';
      const alertMsg =
        customMsg ||
        `CASH-OUT PAYOUT REQUEST: Member ${memberUser.name} requested ₱${item.amount.toLocaleString('en-PH', { minimumFractionDigits: 2 })} via ${item.walletType} (${item.accountNumber} · Receiver: ${item.receiverName}). Please disburse payout from Admin account.`;

      const alert: StoredAgentCashOutAlert = {
        id: `coa_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
        agentId: myAgent?.id || 'admin',
        agentUserId: actor.id,
        agentName: actor.name,
        memberUserId: memberUser.id,
        memberName: memberUser.name,
        withdrawalId: item.id,
        amountPhp: item.amount,
        walletType: item.walletType,
        accountNumber: item.accountNumber,
        receiverName: item.receiverName,
        message: alertMsg,
        status: 'open',
        createdAt: now,
      };
      agentState.cashOutAlerts = [alert, ...agentState.cashOutAlerts].slice(0, 200);
      await store.saveAgentSystemState(agentState);

      list[wIdx] = {
        ...item,
        adminContactedAt: now,
        adminContactedBy: actor.name,
      };
      dash.withdrawalRequests = list;
      await store.saveUserDashboard(dash);

      // Mirror direct alert to Choy Admin chat room so Admin sees it immediately
      try {
        await store.createMessage({
          senderId: actor.id,
          senderName: isAdmin ? actor.name : `Agent ${actor.name}`,
          roomId: 'Choy Admin',
          text: alertMsg,
          mediaType: 'text',
        });
        broadcastSync('messages');
      } catch (msgErr) {
        console.warn('[Agent Cash-Out Contact Admin] Chat mirror failed:', msgErr);
      }

      broadcastSync('agents');
      broadcastSync('users');
      return res.json({ ok: true, alert, withdrawal: list[wIdx] });
    }

    if (item.status !== 'pending') {
      return res.status(409).json({ error: `Cash-Out request is already ${item.status}.` });
    }

    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 200) : '';
    const reviewerLabel = isAdmin ? `Admin ${actor.name}` : `Agent ${actor.name}`;

    if (action === 'complete') {
      list[wIdx] = {
        ...item,
        status: 'completed',
        note: note || item.note,
        reviewedBy: reviewerLabel,
        reviewedAt: now,
      };
      dash.withdrawalRequests = list;
      await store.saveUserDashboard(dash);

      if (myAgent) {
        myAgent.acceptedCashOutCount = (myAgent.acceptedCashOutCount || 0) + 1;
        myAgent.updatedAt = now;
        await store.saveAgentSystemState(agentState);
      }
      broadcastSync('users');
      broadcastSync('agents');
      return res.json({ ok: true, withdrawal: list[wIdx] });
    }

    // reject -> refund wallet balance back to member
    list[wIdx] = {
      ...item,
      status: 'rejected',
      note: note || 'Cash-Out request rejected & refunded to Wallet.',
      reviewedBy: reviewerLabel,
      reviewedAt: now,
    };
    dash.withdrawalRequests = list;
    dash.walletBalance = Math.round((dash.walletBalance + item.amount) * 100) / 100;
    dash.transactions = [
      {
        id: `tx_${crypto.randomUUID().slice(0, 12)}`,
        walletType: 'wallet' as const,
        kind: 'topup' as const,
        amount: item.amount,
        note: `Cash-Out Refund (${item.walletType} ${item.accountNumber}) by ${reviewerLabel}`,
        createdAt: now,
      },
      ...(dash.transactions || []),
    ].slice(0, 60);
    await store.saveUserDashboard(dash);
    await store.recordChoyBankFlow({
      asset: 'wallet',
      direction: 'user_in',
      amount: item.amount,
      userId: memberUser.id,
      userName: memberUser.name,
      source: 'wallet_withdraw_refund',
      note: `Refunded rejected Cash-Out (${item.id}) by ${reviewerLabel}`,
    });
    broadcastSync('users');
    broadcastSync('agents');
    return res.json({ ok: true, withdrawal: list[wIdx] });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to process Cash-Out request.' });
  }
});

// ============================================================================
// CHOYCHAT ADVANCED FEATURES: TIP JAR, SCHEDULED DROPS & AI CONTENT MODERATION
// ============================================================================
function checkContentModeration(text: string): { flagged: boolean; reason?: string } {
  const clean = (text || '').toLowerCase();
  if (!clean) return { flagged: false };
  const scamKeywords = [
    'double your money',
    'guaranteed profit',
    'invest now and get rich',
    'free crypto giveaway',
    'claim your prize now',
    'whatsapp verification scam',
    'phishing login',
    'send us your seed phrase',
    'private key request',
  ];
  for (const kw of scamKeywords) {
    if (clean.includes(kw)) {
      return { flagged: true, reason: `Matched prohibited term or phishing pattern: "${kw}"` };
    }
  }
  return { flagged: false };
}

app.post('/api/choy/ai/moderate', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const text = typeof req.body?.text === 'string' ? req.body.text : '';
    const result = checkContentModeration(text);
    return res.json({ ok: true, ...result });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Moderation check failed' });
  }
});

app.post('/api/choy/tips', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const sender = req.choyUser!;
    const recipientUserId = typeof req.body?.recipientUserId === 'string' ? req.body.recipientUserId.trim() : '';
    const amount = Number(req.body?.amount);
    const currency = req.body?.currency === 'choy_wallet' ? 'choy_wallet' : 'wallet';
    const targetType = ['post', 'message', 'profile'].includes(req.body?.targetType) ? req.body.targetType : 'profile';
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 120) : '';

    if (!recipientUserId || recipientUserId === sender.id) {
      return res.status(400).json({ error: 'Invalid tip recipient.' });
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Tip amount must be greater than 0.' });
    }

    const allUsers = await store.listUsers(true);
    const recipient = allUsers.find((u) => u.id === recipientUserId);
    if (!recipient) {
      return res.status(404).json({ error: 'Recipient user not found.' });
    }

    const senderDash = await store.getUserDashboard(sender.id);
    const recipientDash = await store.getUserDashboard(recipient.id);

    const senderBalance = currency === 'wallet' ? senderDash.walletBalance : senderDash.choyWalletBalance;
    if (senderBalance < amount) {
      return res.status(400).json({
        error: `Insufficient ${currency === 'wallet' ? 'PHP Cash Wallet' : 'ChoyCoins'} balance. You have ${senderBalance}, tried to tip ${amount}.`,
      });
    }

    const now = new Date().toISOString();
    const txId = `tx_tip_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;

    if (currency === 'wallet') {
      senderDash.walletBalance = Math.round((senderDash.walletBalance - amount) * 100) / 100;
    } else {
      senderDash.choyWalletBalance = Math.round((senderDash.choyWalletBalance - amount) * 100) / 100;
    }
    senderDash.transactions = [
      {
        id: txId,
        walletType: currency as 'wallet' | 'choy_wallet',
        kind: 'withdraw' as const,
        amount,
        note: `Tip sent to ${recipient.name} (${targetType})${note ? ` - "${note}"` : ''}`,
        createdAt: now,
      },
      ...(senderDash.transactions || []),
    ].slice(0, 60);
    await store.saveUserDashboard(senderDash);

    if (currency === 'wallet') {
      recipientDash.walletBalance = Math.round((recipientDash.walletBalance + amount) * 100) / 100;
    } else {
      recipientDash.choyWalletBalance = Math.round((recipientDash.choyWalletBalance + amount) * 100) / 100;
    }
    recipientDash.transactions = [
      {
        id: `${txId}_rec`,
        walletType: currency as 'wallet' | 'choy_wallet',
        kind: 'topup' as const,
        amount,
        note: `Tip received from ${sender.name} (${targetType})${note ? ` - "${note}"` : ''}`,
        createdAt: now,
      },
      ...(recipientDash.transactions || []),
    ].slice(0, 60);
    await store.saveUserDashboard(recipientDash);

    await store.addUserNotification(recipient.id, {
      title: `Received Tip of ${amount} ${currency === 'wallet' ? 'PHP' : 'ChoyCoins'}! 🪙`,
      message: `${sender.name} tipped you ${amount} ${currency === 'wallet' ? 'PHP' : 'ChoyCoins'}${note ? ` with note: "${note}"` : ''}`,
      category: 'wallet',
      linkTab: 'wallet',
    });

    broadcastSync('users');
    return res.json({ ok: true, tipId: txId, senderBalance: currency === 'wallet' ? senderDash.walletBalance : senderDash.choyWalletBalance });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to send tip.' });
  }
});

app.get('/api/choy/scheduled-drops', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const drops = await store.listScheduledDrops();
    return res.json({ ok: true, drops });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to list scheduled drops' });
  }
});

app.post('/api/choy/scheduled-drops', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const roomId = typeof req.body?.roomId === 'string' ? req.body.roomId.trim() : '';
    const currency = (req.body?.currency === 'choy_wallet' ? 'choy_wallet' : 'wallet') as 'wallet' | 'choy_wallet';
    const totalAmount = Number(req.body?.totalAmount);
    const count = Number(req.body?.count);
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 100) : 'Angpao Drop';
    const scheduledAtMs = Number(req.body?.scheduledAtMs);

    if (!roomId) return res.status(400).json({ error: 'Room ID is required' });
    if (!Number.isFinite(totalAmount) || totalAmount <= 0) return res.status(400).json({ error: 'Valid total amount required' });
    if (!Number.isFinite(count) || count <= 0 || count > 100) return res.status(400).json({ error: 'Valid claim count (1-100) required' });
    if (!Number.isFinite(scheduledAtMs) || scheduledAtMs <= Date.now()) return res.status(400).json({ error: 'Scheduled time must be in the future' });

    const dash = await store.getUserDashboard(user.id);
    const balance = currency === 'wallet' ? dash.walletBalance : dash.choyWalletBalance;
    if (balance < totalAmount) {
      return res.status(400).json({ error: `Insufficient balance to schedule drop. You have ${balance}.` });
    }

    const drop = {
      id: `drop_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      creatorId: user.id,
      creatorName: user.name,
      roomId,
      currency,
      totalAmount,
      count,
      note,
      scheduledAtMs,
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
    };

    const updatedList = await store.saveScheduledDrop(drop);
    broadcastSync('messages');
    return res.json({ ok: true, drops: updatedList });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create scheduled drop' });
  }
});

app.delete('/api/choy/scheduled-drops/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const dropId = req.params.id;
    const current = await store.listScheduledDrops();
    const target = current.find((d) => d.id === dropId);
    if (!target) return res.status(404).json({ error: 'Scheduled drop not found' });
    if (target.creatorId !== user.id && user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to cancel this drop' });
    }

    const next = current.map((d) => (d.id === dropId ? { ...d, status: 'cancelled' as const } : d));
    for (const d of next) {
      await store.saveScheduledDrop(d);
    }
    const latest = await store.listScheduledDrops();
    broadcastSync('messages');
    return res.json({ ok: true, drops: latest });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to cancel scheduled drop' });
  }
});

setInterval(async () => {
  try {
    const drops = await store.listScheduledDrops();
    const nowMs = Date.now();
    let changed = false;

    for (const drop of drops) {
      if (drop.status === 'pending' && drop.scheduledAtMs <= nowMs) {
        const dash = await store.getUserDashboard(drop.creatorId);
        const balance = drop.currency === 'wallet' ? dash.walletBalance : dash.choyWalletBalance;
        if (balance >= drop.totalAmount) {
          if (drop.currency === 'wallet') {
            dash.walletBalance = Math.round((dash.walletBalance - drop.totalAmount) * 100) / 100;
          } else {
            dash.choyWalletBalance = Math.round((dash.choyWalletBalance - drop.totalAmount) * 100) / 100;
          }
          dash.transactions = [
            {
              id: `tx_drop_${Date.now().toString(36)}`,
              walletType: drop.currency as 'wallet' | 'choy_wallet',
              kind: 'withdraw' as const,
              amount: drop.totalAmount,
              note: `Scheduled Angpao Drop in ${drop.roomId}`,
              createdAt: new Date().toISOString(),
            },
            ...(dash.transactions || []),
          ].slice(0, 60);
          await store.saveUserDashboard(dash);

          const angpaos = await store.listChatAngpaos();
          const newAngpao = {
            id: `angpao_sched_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
            roomId: drop.roomId,
            creatorId: drop.creatorId,
            creatorName: drop.creatorName,
            currency: drop.currency,
            totalAmount: drop.totalAmount,
            remainingAmount: drop.totalAmount,
            maxClaims: drop.count,
            splitMode: 'lucky' as const,
            note: drop.note,
            claims: [],
            status: 'active' as const,
            createdAt: new Date().toISOString(),
          };
          await store.saveChatAngpaos([newAngpao, ...angpaos]);

          await store.createMessage({
            senderId: drop.creatorId,
            senderName: drop.creatorName,
            roomId: drop.roomId,
            text: `🧧 [Scheduled Angpao Drop Released!] ${drop.note} (${drop.totalAmount} ${drop.currency === 'wallet' ? 'PHP' : 'ChoyCoins'})`,
            mediaType: 'text',
          });
        }

        drop.status = 'executed';
        await store.saveScheduledDrop(drop);
        changed = true;
      }
    }

    if (changed) {
      broadcastSync('messages');
      broadcastSync('users');
    }
  } catch (err) {
    console.warn('[ScheduledDrops Background Runner] Error:', err);
  }
}, 10000);

// ============================================================================
// ONLINE BUSINESS INVOICING & PAYMENT LINKS API ROUTES
// ============================================================================
app.get('/api/choy/business/invoices', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const invoices = await store.listBusinessInvoices();
    return res.json({ ok: true, invoices });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to list business invoices' });
  }
});

app.post('/api/choy/business/invoices', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const clientName = typeof req.body?.clientName === 'string' ? req.body.clientName.trim() : '';
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 120) : 'Invoice';
    const currency = (req.body?.currency === 'choy_wallet' ? 'choy_wallet' : 'wallet') as 'wallet' | 'choy_wallet';
    const dueDate = typeof req.body?.dueDate === 'string' ? req.body.dueDate.trim() : new Date().toISOString().split('T')[0];
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];

    if (!clientName) return res.status(400).json({ error: 'Client name is required' });
    if (rawItems.length === 0) return res.status(400).json({ error: 'At least one invoice item is required' });

    const items = rawItems.map((it: any) => ({
      description: String(it?.description || 'Item').trim().slice(0, 160),
      qty: Math.max(1, Number(it?.qty) || 1),
      price: Math.max(0, Number(it?.price) || 0),
    }));

    const totalAmount: number = items.reduce((sum: number, it: any) => sum + (it.qty * it.price), 0);
    if (totalAmount <= 0) return res.status(400).json({ error: 'Invoice total amount must be greater than 0' });

    const invoice = {
      id: `inv_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
      merchantId: user.id,
      merchantName: user.name,
      clientName,
      title,
      items,
      totalAmount,
      currency,
      status: 'pending' as const,
      dueDate,
      createdAt: new Date().toISOString(),
    };

    const current = await store.listBusinessInvoices();
    const updated = await store.saveBusinessInvoices([invoice, ...current]);
    return res.json({ ok: true, invoices: updated });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create business invoice' });
  }
});

app.post('/api/choy/business/invoices/:id/pay', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const invoiceId = req.params.id;
    const current = await store.listBusinessInvoices();
    const inv = current.find((i) => i.id === invoiceId);

    if (!inv) return res.status(404).json({ error: 'Invoice not found' });
    if (inv.status === 'paid') return res.status(400).json({ error: 'Invoice is already paid' });

    const payerDash = await store.getUserDashboard(user.id);
    const merchantDash = await store.getUserDashboard(inv.merchantId);

    const payerBalance = inv.currency === 'wallet' ? payerDash.walletBalance : payerDash.choyWalletBalance;
    if (payerBalance < inv.totalAmount) {
      return res.status(400).json({
        error: `Insufficient ${inv.currency === 'wallet' ? 'PHP Cash' : 'ChoyCoins'} balance. You have ${payerBalance}, needed ${inv.totalAmount}.`,
      });
    }

    const now = new Date().toISOString();
    const txId = `tx_inv_${Date.now().toString(36)}`;

    if (inv.currency === 'wallet') {
      payerDash.walletBalance = Math.round((payerDash.walletBalance - inv.totalAmount) * 100) / 100;
    } else {
      payerDash.choyWalletBalance = Math.round((payerDash.choyWalletBalance - inv.totalAmount) * 100) / 100;
    }
    payerDash.transactions = [
      {
        id: txId,
        walletType: inv.currency as 'wallet' | 'choy_wallet',
        kind: 'withdraw' as const,
        amount: inv.totalAmount,
        note: `Paid Business Invoice #${inv.id} (${inv.title}) to ${inv.merchantName}`,
        createdAt: now,
      },
      ...(payerDash.transactions || []),
    ].slice(0, 60);
    await store.saveUserDashboard(payerDash);

    if (inv.currency === 'wallet') {
      merchantDash.walletBalance = Math.round((merchantDash.walletBalance + inv.totalAmount) * 100) / 100;
    } else {
      merchantDash.choyWalletBalance = Math.round((merchantDash.choyWalletBalance + inv.totalAmount) * 100) / 100;
    }
    merchantDash.transactions = [
      {
        id: `${txId}_rec`,
        walletType: inv.currency as 'wallet' | 'choy_wallet',
        kind: 'topup' as const,
        amount: inv.totalAmount,
        note: `Invoice payment received from ${user.name} for ${inv.title}`,
        createdAt: now,
      },
      ...(merchantDash.transactions || []),
    ].slice(0, 60);
    await store.saveUserDashboard(merchantDash);

    const updatedInvoices = current.map((i) =>
      i.id === invoiceId
        ? { ...i, status: 'paid' as const, paidAt: now, paidByUserId: user.id }
        : i
    );
    const saved = await store.saveBusinessInvoices(updatedInvoices);

    await store.addUserNotification(inv.merchantId, {
      title: `Business Invoice Paid! (${inv.totalAmount} ${inv.currency === 'wallet' ? 'PHP' : 'ChoyCoins'}) 💰`,
      message: `${user.name} paid invoice "${inv.title}". Funds credited to your dashboard!`,
      category: 'wallet',
      linkTab: 'wallet',
    });

    broadcastSync('users');
    return res.json({ ok: true, invoices: saved });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to pay invoice' });
  }
});

app.delete('/api/choy/business/invoices/:id', requireAuth, async (req: AuthedRequest, res: Response) => {
  try {
    const user = req.choyUser!;
    const invoiceId = req.params.id;
    const current = await store.listBusinessInvoices();
    const inv = current.find((i) => i.id === invoiceId);
    if (!inv) return res.status(404).json({ error: 'Invoice not found' });
    if (inv.merchantId !== user.id && user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to delete this invoice' });
    }

    const next = current.filter((i) => i.id !== invoiceId);
    const saved = await store.saveBusinessInvoices(next);
    return res.json({ ok: true, invoices: saved });
  } catch (err: unknown) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete invoice' });
  }
});

startServer();

