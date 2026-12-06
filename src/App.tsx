/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import messagesIconImg from './assets/images/sidebar_icon_messages_1795937255298.jpg';
import { AnimatePresence, motion } from 'motion/react';
import {
  Home,
  MessageSquare,
  Video,
  Users,
  Share2,
  Download,
  Trash2,
  Award,
  FileSpreadsheet,
  LogOut,
  Bot,
  Plus,
  Image as ImageIcon,
  Mic,
  ShieldCheck,
  Key,
  Sliders,
  Database,
  Search,
  PhoneCall,
  Camera,
  PhoneOff,
  Edit3,
  Sparkles,
  Cloud,
  Link2,
  Loader2,
  UserPlus,
  LogIn,
  ZoomIn,
  Square,
  Send,
  Eye,
  EyeOff,
  GitBranch,
  Sun,
  Moon,
  Monitor,
  Type,
  RotateCcw,
  X,
  User,
  Ban,
  Phone,
  Clock,
  Menu,
  MoreVertical,
  Package,
  Layers,
  Minus,
  MicOff,
  VideoOff,
  RefreshCw,
  Bell,
  BellOff,
  Forward,
  Check,
  CheckCheck,
  ArrowLeft,
  Music,
  MapPin,
  Copy,
  ExternalLink,
  Globe,
  Smile,
  Megaphone,
  Pause,
  Play,
  ChevronLeft,
  ChevronRight,
  Palette,
  Heart,
  MessageCircle,
  BarChart3,
  TrendingUp,
  ScreenShare,
  ScreenShareOff,
  SkipForward,
  Disc3,
  LayoutDashboard,
  Wallet,
  Coins,
  Crown,
  CreditCard,
  BookOpen,
  FileCheck2,
  BadgeCheck,
  ChevronDown,
  ChevronUp,
  ShoppingBag,
  Tag,
  QrCode,
  Gamepad2,
  CalendarClock,
  Trophy,
  Ticket,
  Banknote,
  Bookmark,
  BookmarkCheck,
  Lock,
  Star,
  StickyNote,
  Mail,
  MailOpen,
  Gift,
  Split,
  Clapperboard,
  Zap,
  Reply,
  Pin,
  PinOff,
} from 'lucide-react';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  AdminChoySetupPanel,
  DEFAULT_CLIENT_CHOY_PROGRAMS_CONFIG,
  DEFAULT_FEATURE_TOGGLES,
  type AdminChoySetupTab,
  type ChoyFeatureToggles,
  type ChoyProgramsConfig,
} from './components/AdminChoySetupPanel';
import {
  PaymentTerminalPanel,
  type PaymentTerminalView,
} from './components/PaymentTerminalPanel';
import {
  InvestPanel,
  type InvestPanelView,
} from './components/InvestPanel';
import { LoanPanel } from './components/LoanPanel';
import { ChoyStorePanel } from './components/ChoyStorePanel';
import { AchievementPanel } from './components/AchievementPanel';
import { AdminCsvDiaryPanel } from './components/AdminCsvDiaryPanel';
import { AgentCenterPanel } from './components/AgentCenterPanel';
import { PromoAdKitPanel } from './components/PromoAdKitPanel';
import { copyCsvToClipboard, exportAndLogCsv } from './utils/adminCsvDiary';
import { getOrCreateClientDeviceId, clearPendingReferralCode } from './utils/deviceFingerprint';
import { SidebarRealisticIcon, type SidebarIconId } from './components/SidebarRealisticIcon';
import { getSwertresDrawWindow } from './components/SwertresBallRow';
import {
  PhilippinesLottoBoard,
  type PcsoLiveSnapshot,
} from './components/PhilippinesLottoBoard';
import {
  SecurityStudio,
  type StudioAnnouncementItem,
  type StudioAnnouncementTarget,
} from './components/SecurityStudio';
import { WalletBiometricSettingsCard } from './components/WalletBiometricSettingsCard';
import type { WalletActionResponse } from './utils/walletBiometrics';
import { GitHubIntelligence } from './components/GitHubIntelligence';
import { ChatVideoPlayer } from './components/ChatVideoPlayer';
import { CallDurationTimer, type CallTimeLimitSeconds } from './components/CallDurationTimer';
import { CallSignalIndicator, type CallNetworkQuality } from './components/CallSignalIndicator';
import {
  CreateGroupModal,
  GroupMembersModal,
  type ChatGroupItem,
  type ActiveGroupCallItem,
} from './components/GroupChatModals';
import { GroupVideoCallGrid, type RemoteCallPeer } from './components/GroupVideoCallGrid';
import { VideoBackgroundPicker, VIDEO_BACKGROUND_OPTIONS } from './components/VideoBackgroundPicker';
import {
  createVideoBackgroundProcessor,
  type VideoBackgroundProcessorHandle,
  type VideoBackgroundPresetId,
} from './utils/videoBackgroundProcessor';
import {
  Mp3MusicLibraryPanel,
  LongVideoHubPanel,
  uploadFileChunked,
  type MusicTrackItem,
  type LongVideoItem,
} from './components/MediaLibraryPanels';
import { GoogleDriveVideoBar } from './components/GoogleDriveVideoBar';
import {
  isGoogleDriveBackendReady,
  MAX_GOOGLE_DRIVE_VIDEO_BYTES,
  uploadVideoToGoogleDrive,
} from './services/googleDriveVideoService';
import { ImageZoomModal } from './components/ImageZoomModal';
import { ChatImageMessage, resolveR2ImageProxyUrl } from './components/ChatImageMessage';
import { useThemePreferences } from './hooks/useThemePreferences';
import { COLOR_THEME_LIST, THEME_PRESETS } from './themePresets';
import {
  UserDashboardPanels,
  type UserDashboardData,
  type UserDashboardTabId,
} from './components/UserDashboardPanels';
import {
  ProfileKycVerificationCard,
  AdminKycApprovalsPanel,
} from './components/ProfileKycPanel';
import { PublicLandingPortal } from './components/PublicLandingPortal';
import { AdminCommandDashboard } from './components/AdminCommandDashboard';
import { GamesPanel } from './components/GamesPanel';
import { UserDiaryPanel } from './components/UserDiaryPanel';
import { EmployeeDtrPanel } from './components/EmployeeDtrPanel';
import { ProfileCoverMediaBar } from './components/ProfileCoverMediaBar';
import { playWelcomeToChoyChatVoice } from './utils/welcomeVoice';
import { NbaHubPanel } from './components/NbaHubPanel';
import { SwertresLivePanel } from './components/SwertresLivePanel';
import { jsPDF } from 'jspdf';
import type { CustomerRegistrationPayload } from './components/CustomerRegistrationForm';
import {
  type EmojiLinkItem,
  buildEmojiShareUrl,
  renderAppIconWithEmojiFile,
  shareEmojiLinkWithAppImage,
} from './utils/emojiLinkShare';
import {
  loadLoanReminderPrefs,
  readCachedLoanDueItems,
  runRecurringLoanDueCheck,
} from './utils/loanDueNotifications';
import { NotificationCenterModal, type NotificationItem } from './components/NotificationCenterModal';
import { TransactionReceiptModal, type TransactionReceiptData } from './components/TransactionReceiptModal';
import { SubscriptionCrownBadge, isSubscriptionActive } from './components/SubscriptionCrownBadge';
import { auth as firebaseAuth, type User as FirebaseUser } from './firebase';
import {
  connectFirebaseGoogleAdmin,
  connectFirebaseGoogleRedirect,
  disconnectFirebaseGoogle,
  fetchSnapshotFromFirestore,
  isVerifiedAdminFirebaseUser,
  resolveFirebaseRedirectSignIn,
  subscribeFirebaseAuth,
  syncSnapshotToFirestore,
  type CloudBackupSnapshot,
} from './services/firebaseCloudSync';
import { AppStarRatingModal } from './components/AppStarRatingModal';
import {
  ProfileNotesStrip,
  ProfileNoteComposerModal,
  isProfileNoteActive,
  formatNoteTimeLeft,
  type ProfileNoteRecord,
} from './components/ProfileNoteComponents';
import {
  ChatAngpaoSplitModal,
  ChatAngpaoCard,
  ChatSplitBillCard,
  type ChatAngpaoData,
  type ChatSplitBillData,
} from './components/ChatAngpaoSplitModal';

type SelectableNewsfeed = 'feed_a' | 'feed_b' | 'feed_c' | 'feed_bc';
type PostNewsfeed = SelectableNewsfeed | 'both';

interface CurrentUser {
  id: string;
  name: string;
  phone: string;
  role: 'admin' | 'member';
  status: 'pending' | 'approved';
  blockedUsers: string[];
  avatar?: string;
  newsfeed?: SelectableNewsfeed;
  readReceiptsEnabled?: boolean;
}

interface UserAccount {
  id: string;
  name: string;
  phone: string;
  role?: 'admin' | 'member';
  status: 'pending' | 'approved';
  avatar?: string;
  newsfeed?: SelectableNewsfeed;
  loginDate: string;
}

interface ViewedProfile {
  id?: string;
  name: string;
  role: 'admin' | 'member';
  phone?: string;
  loginDate?: string;
  avatar: string;
  newsfeed?: SelectableNewsfeed;
  isSelf: boolean;
}

interface PostComment {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar?: string;
  text: string;
  createdAt: string;
}

interface PostStoryReaction {
  userId: string;
  userName: string;
  emoji: string;
  createdAt: string;
}

interface Post {
  id: string;
  authorId: string;
  author: { name: string; handle: string; avatar: string };
  content: string;
  mediaUrl?: string;
  mediaType?: 'text' | 'image' | 'video';
  musicUrl?: string;
  musicTitle?: string;
  timestamp: string;
  createdAtIso?: string;
  category: 'feed' | 'myday' | 'video' | 'reel';
  newsfeed?: PostNewsfeed;
  likes: string[];
  comments: PostComment[];
  storyReactions?: PostStoryReaction[];
  shares: number;
  views: number;
  viewedBy: string[];
}

function isStoryWithin24h(post: Pick<Post, 'createdAtIso'>): boolean {
  if (!post.createdAtIso) return true;
  const createdMs = Date.parse(post.createdAtIso);
  if (!Number.isFinite(createdMs)) return true;
  return Date.now() - createdMs <= 24 * 60 * 60 * 1000;
}

function formatStoryTimeLeft(post: Pick<Post, 'createdAtIso'>): string {
  if (!post.createdAtIso) return '24h';
  const createdMs = Date.parse(post.createdAtIso);
  if (!Number.isFinite(createdMs)) return '24h';
  const msLeft = Math.max(0, createdMs + 24 * 60 * 60 * 1000 - Date.now());
  const hrsLeft = Math.ceil(msLeft / (60 * 60 * 1000));
  if (hrsLeft <= 1) {
    const minsLeft = Math.max(1, Math.ceil(msLeft / (60 * 1000)));
    return `${minsLeft}m left`;
  }
  return `${hrsLeft}h left`;
}

interface MessageReadReceipt {
  userId: string;
  userName: string;
  seenAt: string;
}

interface MessageReplyRef {
  id: string;
  senderName: string;
  text: string;
  mediaType?: string;
}

interface Message {
  id: string;
  senderId?: string;
  sender: string;
  receiver: string;
  text?: string;
  mediaUrl?: string;
  mediaType?: 'text' | 'image' | 'video' | 'audio' | 'file';
  transcript?: string;
  replyTo?: MessageReplyRef;
  time: string;
  createdAtMs: number;
  isMe?: boolean;
  reactions?: string[];
  seenBy?: MessageReadReceipt[];
  isLocalOnly?: boolean;
  isQueuedOffline?: boolean;
}

interface QueuedOfflineMessage {
  localId: string;
  userId: string;
  senderName: string;
  roomId: string;
  text: string;
  mediaUrl?: string;
  mediaType: 'text' | 'image' | 'video' | 'audio' | 'file';
  transcript?: string;
  replyTo?: MessageReplyRef;
  time: string;
  createdAtMs: number;
}

const OFFLINE_MSG_QUEUE_KEY = 'choychat_offline_msg_queue_v1';

function readOfflineMsgQueue(): QueuedOfflineMessage[] {
  try {
    const raw = localStorage.getItem(OFFLINE_MSG_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is QueuedOfflineMessage =>
        Boolean(item && typeof item.localId === 'string' && typeof item.userId === 'string' && typeof item.roomId === 'string')
    );
  } catch {
    return [];
  }
}

function writeOfflineMsgQueue(queue: QueuedOfflineMessage[]): void {
  try {
    localStorage.setItem(OFFLINE_MSG_QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // ignore storage quota errors
  }
}

interface LedgerRow {
  id: string;
  name: string;
  fiveH: number;
  fiveHType: 'blue' | 'red';
  bulig: number;
  point5: number;
  halfSack: number;
  oneSack: number;
  bal: number;
}

interface LeaderboardItem {
  id: string;
  name: string;
  total: number;
}

interface KnowledgeQA {
  id: string;
  question: string;
  answer: string;
}

interface IncomingCallPayload {
  callId: string;
  roomId: string;
  callMode?: 'direct' | 'group';
  groupName?: string;
  fromUserId: string;
  fromUserName: string;
  sdp?: RTCSessionDescriptionInit;
}

interface RtcSignalPayload {
  type:
    | 'offer'
    | 'answer'
    | 'ice'
    | 'hangup'
    | 'decline'
    | 'group_invite'
    | 'group_join'
    | 'group_here'
    | 'group_leave';
  callId: string;
  signalId?: string;
  seq?: number;
  roomId?: string;
  callMode?: 'direct' | 'group';
  groupName?: string;
  targetUserId?: string;
  targetName?: string;
  fromUserId?: string;
  fromUserName?: string;
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
  ts?: number;
}

const DEFAULT_AVATAR = '/pwa-512x512.png';
// Clean blank neutral profile canvas so new users decide their own profile photo (never forces app logo)
const BLANK_USER_AVATAR =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'%3E%3Crect width='120' height='120' rx='24' fill='%23e2e8f0'/%3E%3C/svg%3E";
const NAV_PERSIST_KEY = 'choychat_nav_state_v3';
const VALID_PERSISTED_TABS = new Set<string>([
  'dashboard',
  'saved',
  'user_created_name',
  'groupchat',
  'wallet',
  'choy_pro',
  'choy_wallet',
  'choy_store',
  'achievements',
  'subscription',
  'rules',
  'acknowledgment',
  'marketplace',
  'payment_terminal',
  'invest',
  'loan',
  'feed',
  'profile',
  'messages',
  'games',
  'employee_dtr',
  'ledger',
  'analytics',
  'admin_dashboard',
  'admin_approvals',
  'admin_knowledge',
  'admin_prices',
  'admin_newsfeeds',
  'admin_choy_setup',
  'admin_security',
  'admin_agents',
  'admin_csv_diary',
  'agent_desk',
  'promo_kit',
  'choyai',
  'github',
  'people',
  'videos',
  'diary',
]);
const readPersistedNavState = (): Record<string, unknown> => {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(NAV_PERSIST_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};
const CHAT_ROOMS = ['VIP Group', 'Choy Admin'] as const;

function getChannelsForNewsfeedClient(nf?: string): Set<'a' | 'b' | 'c'> {
  const v = (nf || '').trim().toLowerCase();
  if (v === 'feed_b') return new Set(['b']);
  if (v === 'feed_c') return new Set(['c']);
  if (v === 'feed_bc') return new Set(['b', 'c']);
  if (v === 'both') return new Set(['a', 'b', 'c']);
  return new Set(['a']);
}

function canClientUserSeeCandidate(
  viewer: { id: string; role: 'admin' | 'member'; newsfeed?: string } | null,
  candidate: { id: string; role?: 'admin' | 'member'; newsfeed?: string }
): boolean {
  if (!viewer) return false;
  if (viewer.role === 'admin') return true;
  if (candidate.id === viewer.id) return true;
  if (candidate.role === 'admin') return true;
  const vSet = getChannelsForNewsfeedClient(viewer.newsfeed);
  const cSet = getChannelsForNewsfeedClient(candidate.newsfeed);
  for (const ch of vSet) {
    if (cSet.has(ch)) return true;
  }
  return false;
}

const RTC_ICE_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' }
  ],
  iceCandidatePoolSize: 10
};

function isCustomGroupRoomId(room: string): boolean {
  return room.trim().startsWith('grp_');
}

function isGroupRoomId(room: string): boolean {
  const t = room.trim();
  return t.toLowerCase() === 'vip group' || isCustomGroupRoomId(t);
}

function getRoomDisplayName(room: string, chatGroups: ChatGroupItem[] = []): string {
  const t = room.trim();
  if (!t) return 'VIP Group';
  if (isCustomGroupRoomId(t)) {
    return chatGroups.find((g) => g.id === t)?.name || 'Group Chat';
  }
  return t;
}

function messageBelongsToRoom(m: Message, room: string, myName: string): boolean {
  const cleanRoom = room.trim();
  if (isCustomGroupRoomId(cleanRoom)) {
    return (m.receiver || '').trim() === cleanRoom;
  }
  const r = cleanRoom.toLowerCase();
  const me = myName.trim().toLowerCase();
  const sender = (m.sender || '').trim().toLowerCase();
  const receiver = (m.receiver || '').trim().toLowerCase();

  if (r === 'vip group') {
    return receiver === 'vip group';
  }
  if (!me) {
    return receiver === r;
  }
  return (receiver === r && sender === me) || (sender === r && receiver === me);
}

function getMessageRoomTargetId(m: Message, myName: string): string {
  const receiver = (m.receiver || '').trim();
  const sender = (m.sender || '').trim();
  if (isCustomGroupRoomId(receiver)) return receiver;
  if (receiver.toLowerCase() === 'vip group') return 'VIP Group';
  const me = myName.trim().toLowerCase();
  if (me) {
    if (sender.toLowerCase() === me) return receiver || 'VIP Group';
    if (receiver.toLowerCase() === me) return sender || 'VIP Group';
  }
  return receiver || sender || 'VIP Group';
}

function getMessageRoomLabel(m: Message, myName: string, chatGroups: ChatGroupItem[] = []): string {
  const target = getMessageRoomTargetId(m, myName);
  return getRoomDisplayName(target, chatGroups);
}

function messageMatchesFullText(
  m: Message,
  query: string,
  myName: string,
  chatGroups: ChatGroupItem[] = []
): boolean {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return true;
  const terms = trimmed.split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const roomLabel = getMessageRoomLabel(m, myName, chatGroups);
  const haystack = [
    m.text || '',
    m.transcript || '',
    m.sender || '',
    m.receiver || '',
    roomLabel,
    m.mediaType && m.mediaType !== 'text' ? m.mediaType : '',
  ]
    .join(' ')
    .toLowerCase();
  return terms.every((term) => haystack.includes(term));
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function highlightSearchMatches(text: string, query: string): React.ReactNode {
  const trimmed = query.trim();
  if (!text || !trimmed) return text;
  const rawTerms = [trimmed, ...trimmed.split(/\s+/)].filter((t) => t.length > 0);
  const uniqueTerms = Array.from(new Set(rawTerms.map((t) => t.toLowerCase())))
    .sort((a, b) => b.length - a.length)
    .map((t) => escapeRegExp(t));
  if (uniqueTerms.length === 0) return text;
  const regex = new RegExp(`(${uniqueTerms.join('|')})`, 'gi');
  const parts = text.split(regex);
  if (parts.length === 1) return text;
  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark
        key={idx}
        className="bg-amber-300 dark:bg-amber-400 text-slate-950 font-bold rounded px-0.5"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

function formatIsoTime(iso?: string): string {
  if (!iso) return 'Just now';
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return 'Just now';
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export default function App() {
  // Appearance & Theme Preferences (Color Scheme, Light / Dark / System, Text Size, Reduce Motion)
  const {
    themeMode,
    resolvedTheme,
    colorTheme,
    fontScale,
    reducedMotion,
    setThemeMode,
    setColorTheme,
    toggleLightDark,
    setFontScale,
    setReducedMotion,
    resetAppearance
  } = useThemePreferences();

  const theme = THEME_PRESETS[colorTheme];

  const [msgBgMode, setMsgBgMode] = useState<'default' | 'black' | 'white'>(() => {
    try {
      const saved = localStorage.getItem('choychat_msg_bg_mode_v1');
      if (saved === 'black' || saved === 'white' || saved === 'default') return saved;
    } catch {
      // ignore storage errors
    }
    return 'default';
  });

  const selectMsgBgMode = useCallback((mode: 'default' | 'black' | 'white') => {
    setMsgBgMode(mode);
    try {
      localStorage.setItem('choychat_msg_bg_mode_v1', mode);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Auth state (Bearer session token held strictly in JS/React memory)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);
  const [storageMode, setStorageMode] = useState<'postgres' | 'memory'>('memory');
  const [storageStatus, setStorageStatus] = useState<'postgres_connected' | 'no_database_url' | 'auth_failed' | 'connection_failed'>('no_database_url');

  // Auth form fields
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authName, setAuthName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authPin, setAuthPin] = useState('');
  const [showAuthPin, setShowAuthPin] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [syncNotice, setSyncNotice] = useState('');
  const [appPermissions, setAppPermissions] = useState<{
    camera: 'prompt' | 'granted' | 'denied';
    music: 'prompt' | 'granted' | 'denied';
    location: 'prompt' | 'granted' | 'denied';
  }>({
    camera: 'prompt',
    music: 'prompt',
    location: 'prompt',
  });
  const [isRequestingPermissions, setIsRequestingPermissions] = useState(false);
  const [showDashboardPermissionModal, setShowDashboardPermissionModal] = useState(false);
  const [permAttemptedOnce, setPermAttemptedOnce] = useState(false);
  const initialGpsRef = useRef<{ lat: number; lng: number; accuracy?: number } | null>(null);

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [firebaseSyncState, setFirebaseSyncState] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [firebaseLastSyncedAt, setFirebaseLastSyncedAt] = useState<string | null>(null);
  const [firebaseSyncError, setFirebaseSyncError] = useState('');
  const firebaseInitialSyncUidRef = useRef<string | null>(null);

  const isAdmin = currentUser?.role === 'admin';

  const [activeTab, setActiveTab] = useState<
    | 'dashboard'
    | 'saved'
    | 'user_created_name'
    | 'groupchat'
    | 'wallet'
    | 'choy_pro'
    | 'choy_wallet'
    | 'choy_store'
    | 'achievements'
    | 'subscription'
    | 'rules'
    | 'acknowledgment'
    | 'marketplace'
    | 'business_invoices'
    | 'payment_terminal'
    | 'invest'
    | 'loan'
    | 'feed'
    | 'profile'
    | 'messages'
    | 'games'
    | 'employee_dtr'
    | 'ledger'
    | 'analytics'
    | 'admin_dashboard'
    | 'admin_approvals'
    | 'admin_knowledge'
    | 'admin_prices'
    | 'admin_newsfeeds'
    | 'admin_choy_setup'
    | 'admin_security'
    | 'admin_agents'
    | 'admin_csv_diary'
    | 'agent_desk'
    | 'promo_kit'
    | 'choyai'
    | 'github'
    | 'people'
    | 'videos'
    | 'diary'
  >(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.has('stripe_tx') || params.has('choy_pay') || params.has('wallet_qr')) return 'payment_terminal';
      if (params.has('stripe_sub') || params.has('stripe_sub_cancelled')) return 'subscription';
      const saved = readPersistedNavState();
      if (typeof saved.activeTab === 'string' && VALID_PERSISTED_TABS.has(saved.activeTab)) {
        return saved.activeTab as 'feed';
      }
    }
    return 'feed';
  });
  const [adminChoySetupTab, setAdminChoySetupTab] = useState<AdminChoySetupTab>(() => {
    const saved = readPersistedNavState();
    const v = saved.adminChoySetupTab;
    return v === 'feature_toggles' || v === 'choy_pro' || v === 'choy_promo' || v === 'choy_wallet' || v === 'betting_monitor'
      ? v
      : 'choy_pro';
  });
  const [paymentTerminalView, setPaymentTerminalView] = useState<PaymentTerminalView>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.has('wallet_qr')) return 'wallet_qr';
      if (params.has('choy_pay')) return 'terminal';
    }
    const saved = readPersistedNavState();
    return saved.paymentTerminalView === 'admin'
      ? 'admin'
      : saved.paymentTerminalView === 'wallet_qr'
      ? 'wallet_qr'
      : 'terminal';
  });
  const [investView, setInvestView] = useState<InvestPanelView>(() => {
    const saved = readPersistedNavState();
    return saved.investView === 'admin' ? 'admin' : 'dashboard';
  });
  const [loanView, setLoanView] = useState<'dashboard' | 'history' | 'admin'>(() => {
    const saved = readPersistedNavState();
    return saved.loanView === 'admin' ? 'admin' : saved.loanView === 'history' ? 'history' : 'dashboard';
  });
  const [choyStoreView, setChoyStoreView] = useState<'store' | 'orders' | 'admin'>(() => {
    const saved = readPersistedNavState();
    return saved.choyStoreView === 'admin' ? 'admin' : saved.choyStoreView === 'orders' ? 'orders' : 'store';
  });
  const [unclaimedAchievementsCount, setUnclaimedAchievementsCount] = useState(0);
  const [choyProgramsConfig, setChoyProgramsConfig] = useState<ChoyProgramsConfig>(DEFAULT_CLIENT_CHOY_PROGRAMS_CONFIG);
  const [isUserSidebarGroupOpen, setIsUserSidebarGroupOpen] = useState(true);
  const [userDashboardData, setUserDashboardData] = useState<UserDashboardData>({
    userId: '',
    publicShowName: true,
    walletBalance: 0,
    choyWalletBalance: 0,
    choyProActive: false,
    subscriptionPlan: 'free',
    subscriptionStatus: 'active',
    subscriptionAutoRenew: false,
    hasWalletPin: false,
    walletPinLockEnabled: true,
    bookmarkedPostIds: [],
    transactions: [],
    updatedAt: new Date().toISOString(),
  });
  const [isWalletUnlocked, setIsWalletUnlocked] = useState(false);

  const handleSetUserDashboardData = (next: Partial<UserDashboardData>) => {
    setUserDashboardData((prev) => ({
      ...prev,
      ...next,
      walletBalance:
        next.walletBalance !== undefined && Number.isFinite(Number(next.walletBalance))
          ? Math.max(0, Number(next.walletBalance))
          : prev.walletBalance,
      choyWalletBalance:
        next.choyWalletBalance !== undefined && Number.isFinite(Number(next.choyWalletBalance))
          ? Math.max(0, Number(next.choyWalletBalance))
          : prev.choyWalletBalance,
    }));
  };

  useEffect(() => {
    try {
      if (localStorage.getItem('choy_zero_all_coins_v2') !== 'done') {
        const keysToReset: string[] = [];
        for (let i = 0; i < localStorage.length; i += 1) {
          const k = localStorage.key(i);
          if (k && k.startsWith('choy_user_coins_')) keysToReset.push(k);
        }
        keysToReset.forEach((k) => localStorage.setItem(k, '0'));
        localStorage.setItem('choy_zero_all_coins_v2', 'done');
        window.dispatchEvent(new Event('choy:reset-local-coins'));
      }
    } catch {
      // ignore storage errors
    }
  }, []);
  const [userDashboardMeta, setUserDashboardMeta] = useState<
    Record<string, { publicShowName: boolean; choyProActive: boolean; subscriptionPlan: string; subscriptionStatus?: string }>
  >({});
  const [isUserDashboardBusy, setIsUserDashboardBusy] = useState(false);
  const [userDashboardError, setUserDashboardError] = useState('');
  const [userDashboardNotice, setUserDashboardNotice] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMenuDrawerOpen, setIsMenuDrawerOpen] = useState(false);
  const [isDrawerSettingsOpen, setIsDrawerSettingsOpen] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Real Live WebRTC Video Call State & Refs (supports 1-on-1 & Group Video Calls)
  const [isInVideoCall, setIsInVideoCall] = useState(false);
  const [isGroupCallMode, setIsGroupCallMode] = useState(false);
  const [callStatus, setCallStatus] = useState<'idle' | 'calling' | 'ringing' | 'connected' | 'error'>('idle');
  const [callError, setCallError] = useState('');
  const [callPartnerName, setCallPartnerName] = useState('');
  const [callElapsedSec, setCallElapsedSec] = useState(0);
  const [callTimeLimitSec, setCallTimeLimitSec] = useState<CallTimeLimitSeconds>(30 * 60);
  const [callNetworkQuality, setCallNetworkQuality] = useState<CallNetworkQuality>({
    level: 'checking',
    bars: 0,
    rttMs: null,
    packetLossPct: null,
    source: 'browser',
  });
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isBgPickerOpen, setIsBgPickerOpen] = useState(false);
  const [callBgPreset, setCallBgPreset] = useState<VideoBackgroundPresetId>('none');
  const [callBgCustomImageUrl, setCallBgCustomImageUrl] = useState<string | null>(null);
  const [isApplyingCallBg, setIsApplyingCallBg] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'user' | 'environment'>('user');
  const [remotePeers, setRemotePeers] = useState<RemoteCallPeer[]>([]);
  const [callPeerOfflineHint, setCallPeerOfflineHint] = useState(false);
  const [incomingCall, setIncomingCall] = useState<IncomingCallPayload | null>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const cameraTrackBeforeShareRef = useRef<MediaStreamTrack | null>(null);
  const bgProcessorRef = useRef<VideoBackgroundProcessorHandle | null>(null);
  const rawCameraTrackRef = useRef<MediaStreamTrack | null>(null);
  const peerConnectionsMapRef = useRef<
    Map<
      string,
      {
        pc: RTCPeerConnection;
        peerId: string;
        peerName: string;
        avatar?: string;
        stream: MediaStream;
        hasVideo: boolean;
        connectionState: string;
      }
    >
  >(new Map());
  const pendingIceCandidatesRef = useRef<{ callId: string; peerUserId?: string; candidate: RTCIceCandidateInit }[]>([]);
  const processedRtcSignalIdsRef = useRef<Set<string>>(new Set());
  const lastRtcSeqRef = useRef<number>(0);
  const activeCallIdRef = useRef<string | null>(null);
  const callModeRef = useRef<'direct' | 'group'>('direct');
  const callGroupNameRef = useRef<string>('');
  const callTargetNameRef = useRef<string>('');
  const callRoomIdRef = useRef<string>('VIP Group');
  const incomingCallRef = useRef<IncomingCallPayload | null>(null);
  const handleRtcSignalRef = useRef<(payload: RtcSignalPayload) => void>(() => {});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const seenMessageIdsRef = useRef<Set<string>>(new Set());
  const initialMsgSyncDoneRef = useRef<boolean>(false);
  const [liveMsgBanner, setLiveMsgBanner] = useState<{ sender: string; room: string; preview: string } | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [pushPermission, setPushPermission] = useState<'unsupported' | 'default' | 'granted' | 'denied'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) {
      return 'unsupported';
    }
    return Notification.permission as 'default' | 'granted' | 'denied';
  });
  const [isPushSubscribed, setIsPushSubscribed] = useState(false);
  const [isSubscribingPush, setIsSubscribingPush] = useState(false);
  const [pushBannerDismissed, setPushBannerDismissed] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    try {
      const saved = localStorage.getItem('choychat_notifications_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [
      {
        id: 'notif-1',
        title: 'Welcome to Choy Chat v4!',
        message: 'Explore Choy Wallet, Roleta Games, User Diary, Loan, and Invest features.',
        timestamp: new Date().toISOString(),
        isRead: false,
        category: 'system',
      },
      {
        id: 'notif-2',
        title: 'Security Studio Update',
        message: 'PIN lock and PWA security settings are fully active.',
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        isRead: false,
        category: 'announcement',
      },
    ];
  });
  const [isNotificationModalOpen, setIsNotificationModalOpen] = useState(false);
  const [activeTransactionReceipt, setActiveTransactionReceipt] = useState<TransactionReceiptData | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem('choychat_notifications_v1', JSON.stringify(notifications));
    } catch {
      // ignore
    }
  }, [notifications]);

  const unreadNotificationCount = notifications.filter((n) => !n.isRead).length;

  const handleMarkNotificationRead = async (id: string, isRead: boolean) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead } : n))
    );
    if (!authToken) return;
    try {
      const res = await fetch('/api/choy/notifications/read', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        credentials: 'include',
        body: JSON.stringify({ id, isRead }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.notifications)) {
        setNotifications(data.notifications as NotificationItem[]);
      }
    } catch {
      // keep optimistic update
    }
  };

  const handleDeleteNotification = async (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    if (!authToken) return;
    try {
      const res = await fetch(`/api/choy/notifications/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
        credentials: 'include',
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.notifications)) {
        setNotifications(data.notifications as NotificationItem[]);
      }
    } catch {
      // keep optimistic update
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    if (!authToken) return;
    try {
      const res = await fetch('/api/choy/notifications/read', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        credentials: 'include',
        body: JSON.stringify({ all: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.notifications)) {
        setNotifications(data.notifications as NotificationItem[]);
      }
    } catch {
      // keep optimistic update
    }
  };

  const handleClearAllNotifications = async () => {
    setNotifications([]);
    if (!authToken) return;
    try {
      await fetch('/api/choy/notifications/all', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
        credentials: 'include',
      });
    } catch {
      // ignore
    }
  };
  const pendingAutoAnswerCallIdRef = useRef<string | null>(null);
  const [openCommentsByPost, setOpenCommentsByPost] = useState<Record<string, boolean>>({});
  const [commentDraftsByPost, setCommentDraftsByPost] = useState<Record<string, string>>({});
  const [submittingCommentByPost, setSubmittingCommentByPost] = useState<Record<string, boolean>>({});
  const [openAnalyticsByPost, setOpenAnalyticsByPost] = useState<Record<string, boolean>>({});
  const viewedPostIdsRef = useRef<Set<string>>(new Set());

  const [usersList, setUsersList] = useState<UserAccount[]>([]);
  const [knowledgeBase, setKnowledgeBase] = useState<KnowledgeQA[]>([]);
  const [newQ, setNewQ] = useState('');
  const [newA, setNewA] = useState('');

  const [unitPrices, setUnitPrices] = useState({
    fiveH: 50,
    bulig: 100,
    point5: 150,
    halfSack: 200,
    oneSack: 400
  });

  const [defaultQuantities, setDefaultQuantities] = useState({
    fiveH: 0,
    bulig: 0,
    point5: 0,
    halfSack: 0,
    oneSack: 0
  });

  const [pricesSavedMsg, setPricesSavedMsg] = useState(false);
  const [qtySavedMsg, setQtySavedMsg] = useState(false);

  const [aiChatInput, setAiChatInput] = useState('');
  const [isChoyAIThinking, setIsChoyAIThinking] = useState(false);
  const [aiChatMessages, setAiChatMessages] = useState<
    { sender: 'user' | 'ai'; text: string; isError?: boolean; retryQuestion?: string }[]
  >([]);
  const choyAiTabEndRef = useRef<HTMLDivElement>(null);
  const choyAiPopupEndRef = useRef<HTMLDivElement>(null);

  const [isFriend, setIsFriend] = useState(false);
  const [posts, setPosts] = useState<Post[]>([]);
  const [newPostText, setNewPostText] = useState('');
  const [newPostMedia, setNewPostMedia] = useState('');
  const [newPostMediaName, setNewPostMediaName] = useState('');
  const [newPostMusicUrl, setNewPostMusicUrl] = useState('');
  const [newPostMusicTitle, setNewPostMusicTitle] = useState('');
  const [activeStoryModalPost, setActiveStoryModalPost] = useState<Post | null>(null);
  const [storyReactingId, setStoryReactingId] = useState<string | null>(null);
  const [chatAngpaos, setChatAngpaos] = useState<ChatAngpaoData[]>([]);
  const [chatSplitBills, setChatSplitBills] = useState<ChatSplitBillData[]>([]);
  const [angpaoSplitModalMode, setAngpaoSplitModalMode] = useState<'angpao' | 'split' | null>(null);
  const [claimingAngpaoId, setClaimingAngpaoId] = useState<string | null>(null);
  const [payingSplitId, setPayingSplitId] = useState<string | null>(null);
  const [newPostType, setNewPostType] = useState<'text' | 'image' | 'video'>('text');
  const [newPostCategory, setNewPostCategory] = useState<'feed' | 'myday' | 'video' | 'reel'>('feed');
  const [feedCategoryFilter, setFeedCategoryFilter] = useState<'all' | 'image' | 'video' | 'reel' | 'music' | 'people'>(() => {
    const saved = readPersistedNavState();
    const v = saved.feedCategoryFilter;
    return v === 'image' || v === 'video' || v === 'reel' || v === 'music' || v === 'people' ? v : 'all';
  });
  const [mediaMusicTracks, setMediaMusicTracks] = useState<MusicTrackItem[]>([]);
  const [mediaLongVideos, setMediaLongVideos] = useState<LongVideoItem[]>([]);
  const [postUploadProgress, setPostUploadProgress] = useState<number | null>(null);
  const [newPostNewsfeed, setNewPostNewsfeed] = useState<SelectableNewsfeed>('feed_a');
  const [newsfeedConfig, setNewsfeedConfig] = useState<{ feedATitle: string; feedBTitle: string; feedCTitle: string }>(() => ({
    feedATitle: localStorage.getItem('choychat_nf_a_title') || 'Newsfeed A',
    feedBTitle: localStorage.getItem('choychat_nf_b_title') || 'Newsfeed B',
    feedCTitle: localStorage.getItem('choychat_nf_c_title') || 'Newsfeed C',
  }));
  const [adminNewsfeedFilter, setAdminNewsfeedFilter] = useState<'all' | SelectableNewsfeed>('all');
  const [adminNfTitleA, setAdminNfTitleA] = useState(() => localStorage.getItem('choychat_nf_a_title') || 'Newsfeed A');
  const [adminNfTitleB, setAdminNfTitleB] = useState(() => localStorage.getItem('choychat_nf_b_title') || 'Newsfeed B');
  const [adminNfTitleC, setAdminNfTitleC] = useState(() => localStorage.getItem('choychat_nf_c_title') || 'Newsfeed C');
  const [savingAdminNfTitles, setSavingAdminNfTitles] = useState(false);
  const [adminNfSaved, setAdminNfSaved] = useState(false);
  const [adminNfUserSearch, setAdminNfUserSearch] = useState('');
  const [isProcessingPostMedia, setIsProcessingPostMedia] = useState(false);
  const [announcements, setAnnouncements] = useState<StudioAnnouncementItem[]>([]);
  const [bannerSlideIndex, setBannerSlideIndex] = useState(0);
  const [bannerPaused, setBannerPaused] = useState(false);
  const [securityInitialModule, setSecurityInitialModule] = useState<'home' | 'announcements'>('home');

  useEffect(() => {
    setAdminNfTitleA(newsfeedConfig.feedATitle);
    setAdminNfTitleB(newsfeedConfig.feedBTitle);
    setAdminNfTitleC(newsfeedConfig.feedCTitle);
  }, [newsfeedConfig]);
  const postFileInputRef = useRef<HTMLInputElement>(null);

  const [activeChat, setActiveChat] = useState<string>(() => {
    const saved = readPersistedNavState();
    return typeof saved.activeChat === 'string' && saved.activeChat.trim() ? saved.activeChat : 'VIP Group';
  });
  const [activeChatMobileView, setActiveChatMobileView] = useState<boolean>(() => {
    const saved = readPersistedNavState();
    return saved.activeChatMobileView === true;
  });
  const [deleteConvoTarget, setDeleteConvoTarget] = useState<{ room: string; label: string } | null>(null);
  const [isDeletingConvo, setIsDeletingConvo] = useState(false);
  const [pcsoLiveSnapshot, setPcsoLiveSnapshot] = useState<PcsoLiveSnapshot | null>(null);
  const [pcsoLoading, setPcsoLoading] = useState<boolean>(true);
  const [pcsoRefreshing, setPcsoRefreshing] = useState<boolean>(false);
  const [pcsoError, setPcsoError] = useState<string | null>(null);
  const [swertresDrawWindow, setSwertresDrawWindow] = useState(() => getSwertresDrawWindow(Date.now()));
  const [pinnedChatRooms, setPinnedChatRooms] = useState<string[]>([]);
  const [pinnedMessagesByRoom, setPinnedMessagesByRoom] = useState<
    Record<string, { roomId: string; messageId: string; senderName: string; text: string; pinnedBy: string; pinnedAt: string }>
  >({});
  const [typingByRoom, setTypingByRoom] = useState<Record<string, Array<{ userId: string; userName: string }>>>({});
  const [replyingToMessage, setReplyingToMessage] = useState<Message | null>(null);
  const lastTypingPingAtRef = useRef<number>(0);
  const typingIdleTimerRef = useRef<number | null>(null);
  const [chatGroups, setChatGroups] = useState<ChatGroupItem[]>([]);
  const [activeGroupCalls, setActiveGroupCalls] = useState<ActiveGroupCallItem[]>([]);
  const [isCreateGroupModalOpen, setIsCreateGroupModalOpen] = useState(false);
  const [groupMembersModalId, setGroupMembersModalId] = useState<string | null>(null);

  useEffect(() => {
    if (!activeChat) return;
    setPinnedChatRooms((prev) => {
      const filtered = prev.filter((r) => r.toLowerCase() !== activeChat.toLowerCase());
      return [activeChat, ...filtered];
    });
  }, [activeChat]);
  const [galleryFilter, setGalleryFilter] = useState<'all' | 'image' | 'video' | 'audio'>('all');
  const [galleryScope, setGalleryScope] = useState<'chat' | 'all'>('chat');
  const [selectedGalleryVideo, setSelectedGalleryVideo] = useState<Message | null>(null);
  const [cloudMessages, setCloudMessages] = useState<Message[]>([]);
  const [localMessages, setLocalMessages] = useState<Message[]>([]);
  const [offlineQueue, setOfflineQueue] = useState<QueuedOfflineMessage[]>(() => readOfflineMsgQueue());
  const [isOnline, setIsOnline] = useState<boolean>(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [isSyncingOfflineQueue, setIsSyncingOfflineQueue] = useState(false);
  const isFlushingQueueRef = useRef(false);
  const [chatHeadBubbleEnabled, setChatHeadBubbleEnabled] = useState<boolean>(() => {
    return localStorage.getItem('choychat_chat_head_bubble_v1') !== 'false';
  });
  const [activeChatHeadMessage, setActiveChatHeadMessage] = useState<Message | null>(null);
  const [chatHeadPos, setChatHeadPos] = useState<{ x: number; y: number } | null>(() => {
    try {
      const saved = localStorage.getItem('choychat_chat_head_pos_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as { x?: unknown; y?: unknown };
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          return { x: parsed.x, y: parsed.y };
        }
      }
    } catch {
      // ignore invalid saved coordinates
    }
    return null;
  });
  const [isDraggingChatHead, setIsDraggingChatHead] = useState(false);
  const chatHeadRef = useRef<HTMLDivElement | null>(null);
  const chatHeadDragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    originLeft: number;
    originTop: number;
    moved: boolean;
  }>({ active: false, pointerId: -1, startX: 0, startY: 0, originLeft: 0, originTop: 0, moved: false });
  const chatHeadJustDraggedRef = useRef(false);
  const lastSeenMsgIdRef = useRef<string>('');
  const [seenRoomMap, setSeenRoomMap] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem('choychat_seen_rooms_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [manuallyUnreadRooms, setManuallyUnreadRooms] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('choychat_manual_unread_rooms_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [isChatHeaderMenuOpen, setIsChatHeaderMenuOpen] = useState(false);
  const chatHeaderMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isChatHeaderMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (chatHeaderMenuRef.current && !chatHeaderMenuRef.current.contains(e.target as Node)) {
        setIsChatHeaderMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsChatHeaderMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isChatHeaderMenuOpen]);

  useEffect(() => {
    setIsChatHeaderMenuOpen(false);
  }, [activeChat]);

  const queuedMessagesForUi: Message[] = currentUser
    ? offlineQueue
        .filter((q) => q.userId === currentUser.id)
        .map((q) => ({
          id: q.localId,
          senderId: q.userId,
          sender: q.senderName,
          receiver: q.roomId,
          text: q.text,
          mediaUrl: q.mediaUrl,
          mediaType: q.mediaType,
          transcript: q.transcript,
          time: q.time,
          createdAtMs: q.createdAtMs,
          isMe: true,
          reactions: [],
          isLocalOnly: true,
          isQueuedOffline: true,
        }))
    : [];

  const getLatestMessageForRoom = useCallback((room: string) => {
    const roomMsgs = [...cloudMessages, ...localMessages, ...queuedMessagesForUi].filter((m) =>
      messageBelongsToRoom(m, room, currentUser?.name || '')
    );
    if (roomMsgs.length === 0) return null;
    return roomMsgs[roomMsgs.length - 1];
  }, [cloudMessages, localMessages, queuedMessagesForUi, currentUser]);

  const markRoomSeen = useCallback((room: string) => {
    const latest = getLatestMessageForRoom(room);
    if (!latest) return;
    setSeenRoomMap((prev) => {
      if (prev[room] === latest.id) return prev;
      const next = { ...prev, [room]: latest.id };
      try {
        localStorage.setItem('choychat_seen_rooms_v1', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, [getLatestMessageForRoom]);

  const markRoomUnread = useCallback((room: string) => {
    setManuallyUnreadRooms((prev) => {
      if (prev[room]) return prev;
      const next = { ...prev, [room]: true };
      try {
        localStorage.setItem('choychat_manual_unread_rooms_v1', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
    setSeenRoomMap((prev) => {
      if (!(room in prev)) return prev;
      const next = { ...prev };
      delete next[room];
      try {
        localStorage.setItem('choychat_seen_rooms_v1', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, []);

  const markRoomRead = useCallback((room: string) => {
    setManuallyUnreadRooms((prev) => {
      if (!prev[room]) return prev;
      const next = { ...prev };
      delete next[room];
      try {
        localStorage.setItem('choychat_manual_unread_rooms_v1', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
    markRoomSeen(room);
  }, [markRoomSeen]);

  useEffect(() => {
    if (activeChat && !manuallyUnreadRooms[activeChat]) {
      markRoomSeen(activeChat);
    }
  }, [activeChat, manuallyUnreadRooms, markRoomSeen]);

  useEffect(() => {
    const clampToViewport = () => {
      setChatHeadPos((prev) => {
        if (!prev || typeof window === 'undefined') return prev;
        const rect = chatHeadRef.current?.getBoundingClientRect();
        const w = rect?.width || 280;
        const h = rect?.height || 72;
        const clampedX = Math.max(8, Math.min(window.innerWidth - w - 8, prev.x));
        const clampedY = Math.max(8, Math.min(window.innerHeight - h - 8, prev.y));
        if (clampedX === prev.x && clampedY === prev.y) return prev;
        return { x: clampedX, y: clampedY };
      });
    };
    clampToViewport();
    window.addEventListener('resize', clampToViewport);
    return () => window.removeEventListener('resize', clampToViewport);
  }, [activeChatHeadMessage?.id]);

  const [isHeadBubblePipOpen, setIsHeadBubblePipOpen] = useState(false);
  const headBubblePipWinRef = useRef<Window | null>(null);
  const isDocPipSupported =
    typeof window !== 'undefined' && 'documentPictureInPicture' in window;

  const renderHeadBubbleIntoPip = useCallback(
    (pipWin: Window, msg: Message | null) => {
      try {
        const doc = pipWin.document;
        doc.title = 'Choy Chat · Headbubble';
        if (!doc.head.querySelector('#choy-pip-style')) {
          const style = doc.createElement('style');
          style.id = 'choy-pip-style';
          style.textContent = `
            * { box-sizing: border-box; font-family: system-ui, -apple-system, sans-serif; }
            body {
              margin: 0; padding: 10px;
              background: linear-gradient(135deg, #022c22 0%, #064e3b 60%, #0f172a 100%);
              color: #ffffff;
              display: flex; align-items: center; justify-content: center;
              min-height: 100vh;
            }
            .card {
              width: 100%; display: flex; align-items: center; gap: 10px;
              background: rgba(6, 78, 59, 0.9);
              border: 2px solid #fbbf24; border-radius: 16px; padding: 10px 12px;
              box-shadow: 0 10px 25px rgba(0,0,0,0.45);
              cursor: pointer;
            }
            .avatar {
              width: 44px; height: 44px; border-radius: 9999px;
              object-fit: cover; border: 2px solid #fbbf24; flex-shrink: 0;
              background: #022c22;
            }
            .meta { flex: 1; min-width: 0; }
            .sender { font-size: 12px; font-weight: 800; color: #fcd34d; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
            .text { font-size: 11px; color: #ecfdf5; margin-top: 2px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
            .btn {
              background: #34d399; color: #020617; border: 0; border-radius: 10px;
              padding: 7px 10px; font-size: 11px; font-weight: 800; cursor: pointer; flex-shrink: 0;
            }
            .btn:hover { background: #6ee7b7; }
          `;
          doc.head.appendChild(style);
        }

        doc.body.innerHTML = '';
        const card = doc.createElement('div');
        card.className = 'card';

        const img = doc.createElement('img');
        img.className = 'avatar';
        img.src = msg ? getUserAvatar({ name: msg.sender }) : DEFAULT_AVATAR;
        img.alt = '';

        const meta = doc.createElement('div');
        meta.className = 'meta';

        const senderEl = doc.createElement('div');
        senderEl.className = 'sender';
        senderEl.textContent = msg ? msg.sender : 'Choy Chat Headbubble';

        const textEl = doc.createElement('div');
        textEl.className = 'text';
        textEl.textContent = msg
          ? msg.text || 'Sent an attachment'
          : 'Always-on-top active. New messages pop up here.';

        meta.appendChild(senderEl);
        meta.appendChild(textEl);

        const openBtn = doc.createElement('button');
        openBtn.type = 'button';
        openBtn.className = 'btn';
        openBtn.textContent = msg ? 'Reply' : 'Open';
        openBtn.onclick = () => {
          try {
            window.focus();
          } catch {
            // ignore focus restrictions
          }
          if (msg && currentUser) {
            const room =
              msg.receiver.trim().toLowerCase() === 'vip group'
                ? 'VIP Group'
                : msg.sender === currentUser.name
                ? msg.receiver
                : msg.sender;
            setActiveChat(room);
          }
          setActiveTab('messages');
          setActiveChatHeadMessage(null);
        };

        card.onclick = () => openBtn.click();
        card.appendChild(img);
        card.appendChild(meta);
        card.appendChild(openBtn);
        doc.body.appendChild(card);
      } catch {
        // ignore if PiP window was closed
      }
    },
    [currentUser]
  );

  const openFloatingHeadBubbleWindow = useCallback(
    async (initialMsg?: Message | null) => {
      if (headBubblePipWinRef.current && !headBubblePipWinRef.current.closed) {
        renderHeadBubbleIntoPip(headBubblePipWinRef.current, initialMsg ?? activeChatHeadMessage);
        headBubblePipWinRef.current.focus();
        return;
      }
      const pipApi = (
        window as unknown as {
          documentPictureInPicture?: {
            requestWindow: (opts?: { width?: number; height?: number }) => Promise<Window>;
          };
        }
      ).documentPictureInPicture;

      if (!pipApi) {
        showNotice('Floating mini-window is only supported in Chrome/Edge Desktop. Use Enable Home-Screen Alerts for outside-the-app mobile popups.');
        return;
      }
      try {
        const pipWin = await pipApi.requestWindow({ width: 340, height: 120 });
        headBubblePipWinRef.current = pipWin;
        setIsHeadBubblePipOpen(true);
        renderHeadBubbleIntoPip(pipWin, initialMsg ?? activeChatHeadMessage);
        pipWin.addEventListener('pagehide', () => {
          if (headBubblePipWinRef.current === pipWin) {
            headBubblePipWinRef.current = null;
          }
          setIsHeadBubblePipOpen(false);
        });
      } catch {
        showNotice('Could not open floating outside-app window.');
      }
    },
    [activeChatHeadMessage, renderHeadBubbleIntoPip]
  );

  useEffect(() => {
    if (headBubblePipWinRef.current && !headBubblePipWinRef.current.closed) {
      renderHeadBubbleIntoPip(headBubblePipWinRef.current, activeChatHeadMessage);
    }
  }, [activeChatHeadMessage, renderHeadBubbleIntoPip]);

  useEffect(() => {
    if (!chatHeadBubbleEnabled || !currentUser) return;
    const allMsgs = [...cloudMessages, ...localMessages];
    if (allMsgs.length === 0) return;
    const latest = allMsgs[allMsgs.length - 1];
    if (!latest) return;

    const room = latest.receiver.trim().toLowerCase() === 'vip group' ? 'VIP Group' : (latest.sender === currentUser.name ? latest.receiver : latest.sender);
    const isViewingSameRoom =
      !document.hidden &&
      document.hasFocus() &&
      activeTab === 'messages' &&
      activeChat.trim().toLowerCase() === room.trim().toLowerCase();

    if (
      lastSeenMsgIdRef.current &&
      lastSeenMsgIdRef.current !== latest.id &&
      latest.sender !== currentUser.name &&
      !isViewingSameRoom
    ) {
      setActiveChatHeadMessage(latest);
      playMessageNotificationTune();

      if (headBubblePipWinRef.current && !headBubblePipWinRef.current.closed) {
        renderHeadBubbleIntoPip(headBubblePipWinRef.current, latest);
      }

      // Trigger an OS heads-up popup notification when the user is outside the app or tab
      if (
        (document.hidden || !document.hasFocus()) &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        const previewBody = latest.text?.trim() || 'Sent an attachment';
        const senderAvatar = getUserAvatar({ name: latest.sender });
        const notifTitle = room === 'VIP Group' ? `${latest.sender} · VIP Group` : latest.sender;
        const notifTag = `choy-msg-${room}`;
        const openUrl = `/?openChat=${encodeURIComponent(room)}`;

        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.ready
            .then((reg) =>
              reg.showNotification(notifTitle, {
                body: previewBody,
                icon: senderAvatar,
                badge: '/pwa-192x192.png',
                tag: notifTag,
                renotify: true,
                vibrate: [180, 100, 180],
                data: { kind: 'message', roomId: room, url: openUrl },
              } as NotificationOptions)
            )
            .catch(() => {});
        } else {
          try {
            const n = new Notification(notifTitle, {
              body: previewBody,
              icon: senderAvatar,
              tag: notifTag,
            });
            n.onclick = () => {
              window.focus();
              setActiveChat(room);
              setActiveTab('messages');
              n.close();
            };
          } catch {
            // ignore notification fallback errors
          }
        }
      }
    }
    if (!lastSeenMsgIdRef.current) {
      lastSeenMsgIdRef.current = latest.id;
    } else if (latest.id !== lastSeenMsgIdRef.current) {
      lastSeenMsgIdRef.current = latest.id;
    }
  }, [cloudMessages, localMessages, chatHeadBubbleEnabled, currentUser, activeTab, activeChat, renderHeadBubbleIntoPip]);
  const [msgInput, setMsgInput] = useState('');
  const [openReactionPickerMsgId, setOpenReactionPickerMsgId] = useState<string | null>(null);
  const [poppedReactionKey, setPoppedReactionKey] = useState<string | null>(null);
  const reactionPopTimerRef = useRef<number | null>(null);
  const triggerReactionPop = useCallback((msgId: string, index: number) => {
    if (reactionPopTimerRef.current) {
      window.clearTimeout(reactionPopTimerRef.current);
    }
    setPoppedReactionKey(`${msgId}:${index}`);
    reactionPopTimerRef.current = window.setTimeout(() => {
      setPoppedReactionKey(null);
      reactionPopTimerRef.current = null;
    }, 620);
  }, []);
  const [showMsgEmojiPicker, setShowMsgEmojiPicker] = useState(false);
  const [msgMediaType, setMsgMediaType] = useState<'text' | 'image' | 'video' | 'audio' | 'file'>('text');
  const [msgTranscript, setMsgTranscript] = useState('');
  const [msgMediaUrl, setMsgMediaUrl] = useState('');
  const [showMsgLinkInput, setShowMsgLinkInput] = useState(false);
  const [msgLinkDraft, setMsgLinkDraft] = useState('');
  const [msgLinkType, setMsgLinkType] = useState<'video' | 'image' | 'audio'>('video');
  const [msgSearchQuery, setMsgSearchQuery] = useState('');
  const [msgSearchScope, setMsgSearchScope] = useState<'all' | 'room'>('all');
  const [highlightedMsgId, setHighlightedMsgId] = useState<string | null>(null);

  useEffect(() => {
    setOpenReactionPickerMsgId(null);
    setShowMsgEmojiPicker(false);
  }, [activeChat]);

  useEffect(() => {
    if (!openReactionPickerMsgId) return;
    const handleClose = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-emoji-reaction-menu="true"]')) return;
      setOpenReactionPickerMsgId(null);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenReactionPickerMsgId(null);
    };
    document.addEventListener('mousedown', handleClose);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClose);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [openReactionPickerMsgId]);
  const msgFileInputRef = useRef<HTMLInputElement>(null);
  const msgImageInputRef = useRef<HTMLInputElement>(null);
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isProcessingAudio, setIsProcessingAudio] = useState(false);
  const [isUploadingMsgMedia, setIsUploadingMsgMedia] = useState(false);
  const [isSendingMsg, setIsSendingMsg] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingStreamRef = useRef<MediaStream | null>(null);
  const recordingTimerRef = useRef<number | null>(null);
  const recordingActionRef = useRef<'attach' | 'send' | 'cancel'>('attach');

  const [isPhotoEditorOpen, setIsPhotoEditorOpen] = useState(false);
  const [isMediaGalleryOpen, setIsMediaGalleryOpen] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<{ src: string; caption?: string } | null>(null);
  const [blockedUsers, setBlockedUsers] = useState<string[]>([]);
  const [readReceiptsEnabled, setReadReceiptsEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem('choychat_read_receipts_v1') !== 'false';
    } catch {
      return true;
    }
  });
  const [isSavingReadReceipts, setIsSavingReadReceipts] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const lastDrawPointRef = useRef<{ x: number; y: number } | null>(null);
  const [drawColor, setDrawColor] = useState('#10b981');
  const [drawWidth, setDrawWidth] = useState(5);
  const [editorUndoStack, setEditorUndoStack] = useState<string[]>([]);

  const [ledgerRows, setLedgerRows] = useState<LedgerRow[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardItem[]>([]);
  const [newLedgerName, setNewLedgerName] = useState('');
  const [newLedger5H, setNewLedger5H] = useState(0);
  const [newLedger5HType, setNewLedger5HType] = useState<'blue' | 'red'>('blue');
  const [newLedgerBulig, setNewLedgerBulig] = useState(0);
  const [newLedgerPoint5, setNewLedgerPoint5] = useState(0);
  const [newLedgerHalfSack, setNewLedgerHalfSack] = useState(0);
  const [newLedgerOneSack, setNewLedgerOneSack] = useState(0);
  const [newLedgerBal, setNewLedgerBal] = useState(0);
  const [ledgerSearchQuery, setLedgerSearchQuery] = useState('');
  const [ledgerColorFilter, setLedgerColorFilter] = useState<'all' | 'blue' | 'red'>('all');
  const [isAddInventoryExpanded, setIsAddInventoryExpanded] = useState(false);
  const [ledgerFormError, setLedgerFormError] = useState<string | null>(null);

  const [isChoyAIPopupOpen, setIsChoyAIPopupOpen] = useState(false);
  const [askChoyPos, setAskChoyPos] = useState<{ x: number; y: number } | null>(() => {
    try {
      const saved = localStorage.getItem('choychat_ask_choy_pos_v1');
      if (saved) {
        const parsed = JSON.parse(saved) as { x?: unknown; y?: unknown };
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          const clampedX = Math.max(8, Math.min(window.innerWidth - 84, parsed.x));
          const clampedY = Math.max(8, Math.min(window.innerHeight - 96, parsed.y));
          return { x: clampedX, y: clampedY };
        }
      }
    } catch {}
    return null;
  });
  const askChoyDragRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  }>({ active: false, pointerId: -1, startX: 0, startY: 0, originX: 0, originY: 0, moved: false });

  useEffect(() => {
    const handleViewportResize = () => {
      setAskChoyPos((prev) => {
        if (!prev) return null;
        const clampedX = Math.max(8, Math.min(window.innerWidth - 84, prev.x));
        const clampedY = Math.max(8, Math.min(window.innerHeight - 96, prev.y));
        if (clampedX === prev.x && clampedY === prev.y) return prev;
        return { x: clampedX, y: clampedY };
      });
    };
    window.addEventListener('resize', handleViewportResize);
    return () => window.removeEventListener('resize', handleViewportResize);
  }, []);

  const handleAskChoyPointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    const target = e.currentTarget as HTMLElement;
    try {
      target.setPointerCapture(e.pointerId);
    } catch {}
    const rect = target.getBoundingClientRect();
    askChoyDragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: askChoyPos ? askChoyPos.x : rect.left,
      originY: askChoyPos ? askChoyPos.y : rect.top,
      moved: false,
    };
  };

  const handleAskChoyPointerMove = (e: React.PointerEvent) => {
    if (!askChoyDragRef.current.active || e.pointerId !== askChoyDragRef.current.pointerId) return;
    const dx = e.clientX - askChoyDragRef.current.startX;
    const dy = e.clientY - askChoyDragRef.current.startY;
    if (!askChoyDragRef.current.moved && Math.hypot(dx, dy) < 8) {
      return;
    }
    askChoyDragRef.current.moved = true;
    const nextX = Math.max(8, Math.min(window.innerWidth - 84, askChoyDragRef.current.originX + dx));
    const nextY = Math.max(8, Math.min(window.innerHeight - 96, askChoyDragRef.current.originY + dy));
    const nextPos = { x: nextX, y: nextY };
    setAskChoyPos(nextPos);
    try {
      localStorage.setItem('choychat_ask_choy_pos_v1', JSON.stringify(nextPos));
    } catch {}
  };

  const handleAskChoyPointerUp = (e: React.PointerEvent) => {
    if (!askChoyDragRef.current.active || e.pointerId !== askChoyDragRef.current.pointerId) return;
    const wasMoved = askChoyDragRef.current.moved;
    askChoyDragRef.current.active = false;
    askChoyDragRef.current.moved = false;
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {}
    if (!wasMoved) {
      setIsChoyAIPopupOpen(true);
    }
  };
  const [shareCopied, setShareCopied] = useState(false);
  const [emojiLinks, setEmojiLinks] = useState<EmojiLinkItem[]>([]);
  const [activeEmojiLink, setActiveEmojiLink] = useState<EmojiLinkItem | null>(null);
  const [isAppIconShareModalOpen, setIsAppIconShareModalOpen] = useState(false);
  const [appIconShareNotice, setAppIconShareNotice] = useState('');
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);
  const [securitySyncTick, setSecuritySyncTick] = useState(0);
  const [agentSyncTick, setAgentSyncTick] = useState(0);
  const [csvDiarySyncTick, setCsvDiarySyncTick] = useState(0);
  const [isActiveAgent, setIsActiveAgent] = useState(false);
  const [copiedLedgerCsv, setCopiedLedgerCsv] = useState(false);
  const [deletingUserIds, setDeletingUserIds] = useState<string[]>([]);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);
  const [showDeleteAccountSetup, setShowDeleteAccountSetup] = useState(false);
  const [deleteAccountPin, setDeleteAccountPin] = useState('');
  const [deleteAccountError, setDeleteAccountError] = useState('');
  const [deleteAccountConfirmed, setDeleteAccountConfirmed] = useState(false);
  const [deletingMyAccount, setDeletingMyAccount] = useState(false);
  const [selectedProfileUser, setSelectedProfileUser] = useState<ViewedProfile | null>(null);
  const [isUpdatingAvatar, setIsUpdatingAvatar] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [isUpdatingName, setIsUpdatingName] = useState(false);
  const [nameEditError, setNameEditError] = useState('');
  const [forwardingMessage, setForwardingMessage] = useState<Message | null>(null);
  const [activeMessageMenuId, setActiveMessageMenuId] = useState<string | null>(null);
  const [forwardSearch, setForwardSearch] = useState('');
  const [forwardingTarget, setForwardingTarget] = useState<string | null>(null);
  const [forwardedTargets, setForwardedTargets] = useState<string[]>([]);
  const profileAvatarInputRef = useRef<HTMLInputElement | null>(null);
  const [profileNotes, setProfileNotes] = useState<Record<string, ProfileNoteRecord>>({});
  const [showProfileNoteModal, setShowProfileNoteModal] = useState(false);
  const [showStarRatingModal, setShowStarRatingModal] = useState(false);
  const [myAppRating, setMyAppRating] = useState<{ rating: number; comment: string } | null>(null);
  const [ratingDismissedForSession, setRatingDismissedForSession] = useState(false);
  const [sessionMinutesElapsed, setSessionMinutesElapsed] = useState(0);
  const loginSessionStartRef = useRef<number>(Date.now());
  const soundCtxRef = useRef<AudioContext | null>(null);
  const syncSeqRef = useRef(0);
  const syncInFlightRef = useRef(false);
  const syncPendingRef = useRef(false);
  const sseConnectedRef = useRef(false);
  const syncFailureCountRef = useRef(0);
  const syncBackoffUntilRef = useRef(0);

  const [callRingtoneBlocked, setCallRingtoneBlocked] = useState(false);

  const getUnlockedAudioContext = useCallback((): AudioContext | null => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!soundCtxRef.current || soundCtxRef.current.state === 'closed') {
        soundCtxRef.current = new AudioCtx();
      }
      if (soundCtxRef.current.state === 'suspended') {
        void soundCtxRef.current.resume().catch(() => {});
      }
      return soundCtxRef.current;
    } catch {
      return null;
    }
  }, []);

  const ensureAudioContextReady = useCallback(async (): Promise<AudioContext | null> => {
    const ctx = getUnlockedAudioContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Autoplay policy still blocking until user gesture
      }
    }
    if (ctx.state === 'running') {
      setCallRingtoneBlocked(false);
      return ctx;
    }
    return null;
  }, [getUnlockedAudioContext]);

  // Unlock Web Audio on first user interaction so message chimes & call ringtones always play audibly on mobile
  useEffect(() => {
    const unlock = () => {
      void ensureAudioContextReady();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [ensureAudioContextReady]);

  // Classic bright modern phone ringtone melody (two lively rings per cycle)
  const playSingleRingtoneBurst = useCallback(
    async (activeOscs?: Set<OscillatorNode>): Promise<boolean> => {
      try {
        const ctx = await ensureAudioContextReady();
        if (!ctx) {
          setCallRingtoneBlocked(true);
          return false;
        }
        const now = ctx.currentTime + 0.02;
        const pattern = [
          { freq: 784, start: 0.0, dur: 0.14 },
          { freq: 987.77, start: 0.14, dur: 0.14 },
          { freq: 1174.66, start: 0.28, dur: 0.16 },
          { freq: 987.77, start: 0.44, dur: 0.2 },
          { freq: 784, start: 0.78, dur: 0.14 },
          { freq: 987.77, start: 0.92, dur: 0.14 },
          { freq: 1174.66, start: 1.06, dur: 0.16 },
          { freq: 987.77, start: 1.22, dur: 0.24 },
        ];
        for (const step of pattern) {
          const osc = ctx.createOscillator();
          const harmonic = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          harmonic.type = 'triangle';
          osc.frequency.setValueAtTime(step.freq, now + step.start);
          harmonic.frequency.setValueAtTime(step.freq * 1.5, now + step.start);
          gain.gain.setValueAtTime(0.001, now + step.start);
          gain.gain.linearRampToValueAtTime(0.24, now + step.start + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + step.start + step.dur);
          osc.connect(gain);
          harmonic.connect(gain);
          gain.connect(ctx.destination);
          activeOscs?.add(osc);
          activeOscs?.add(harmonic);
          osc.onended = () => activeOscs?.delete(osc);
          harmonic.onended = () => activeOscs?.delete(harmonic);
          osc.start(now + step.start);
          harmonic.start(now + step.start);
          osc.stop(now + step.start + step.dur + 0.02);
          harmonic.stop(now + step.start + step.dur + 0.02);
        }
        return true;
      } catch {
        return false;
      }
    },
    [ensureAudioContextReady]
  );

  // Crisp messenger notification tune when a new message arrives
  const playMessageNotificationTune = useCallback(() => {
    void (async () => {
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate([120, 60, 120]);
        }
        const ctx = await ensureAudioContextReady();
        if (!ctx) return;
        const now = ctx.currentTime + 0.01;
        const notes = [
          { freq: 880, start: 0, dur: 0.14, vol: 0.22 },
          { freq: 1318.5, start: 0.12, dur: 0.24, vol: 0.24 },
        ];
        for (const n of notes) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(n.freq, now + n.start);
          gain.gain.setValueAtTime(0.001, now + n.start);
          gain.gain.linearRampToValueAtTime(n.vol, now + n.start + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + n.start);
          osc.stop(now + n.start + n.dur + 0.02);
        }
      } catch {
        // Audio playback may wait for browser gesture policy
      }
    })();
  }, [ensureAudioContextReady]);

  const showNotice = (msg: string) => {
    setSyncNotice(msg);
    setTimeout(() => setSyncNotice(''), 3500);
  };

  // Persist active dashboard/view so browser refresh stays on the exact same screen
  useEffect(() => {
    try {
      window.localStorage.setItem(
        NAV_PERSIST_KEY,
        JSON.stringify({
          activeTab,
          activeChat,
          activeChatMobileView,
          investView,
          loanView,
          choyStoreView,
          paymentTerminalView,
          adminChoySetupTab,
          feedCategoryFilter,
        })
      );
    } catch {
      // ignore storage errors
    }
  }, [
    activeTab,
    activeChat,
    activeChatMobileView,
    investView,
    loanView,
    choyStoreView,
    paymentTerminalView,
    adminChoySetupTab,
    feedCategoryFilter,
  ]);

  // Live 1-second Swertres 1-hour-window check + server sync for Newsfeed Swertres official result
  useEffect(() => {
    const id = window.setInterval(() => {
      setSwertresDrawWindow(getSwertresDrawWindow(Date.now()));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Recurring background 3-day Loan repayment due-date check (Browser Notification API)
  useEffect(() => {
    if (!currentUser?.id) return;
    const runBgCheck = () => {
      const prefs = loadLoanReminderPrefs(currentUser.id);
      if (!prefs.enabled) return;
      const cachedItems = readCachedLoanDueItems(currentUser.id);
      if (cachedItems.length === 0) return;
      runRecurringLoanDueCheck(currentUser.id, cachedItems, prefs, () => {
        setActiveTab('loan');
        setLoanView('history');
      });
    };
    runBgCheck();
    const intervalId = window.setInterval(runBgCheck, 5 * 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') runBgCheck();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [currentUser?.id]);

  const loadLivePcsoResults = useCallback(
    async (forceRefresh = false) => {
      if (!currentUser) return;
      if (forceRefresh) {
        setPcsoRefreshing(true);
      } else {
        setPcsoLoading((prev) => (pcsoLiveSnapshot ? false : prev));
      }
      try {
        const headers: Record<string, string> = {};
        if (authToken) headers.Authorization = `Bearer ${authToken}`;
        const url = forceRefresh
          ? '/api/choy/pcso/live?refresh=1'
          : '/api/choy/pcso/live';
        const res = await fetch(url, { credentials: 'include', headers });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.pcso) {
          setPcsoError(data?.error || 'Unable to sync live PCSO results right now.');
          return;
        }
        setPcsoLiveSnapshot(data.pcso as PcsoLiveSnapshot);
        setPcsoError(null);
      } catch {
        setPcsoError('Unable to reach live PCSO feed right now.');
      } finally {
        setPcsoLoading(false);
        setPcsoRefreshing(false);
      }
    },
    [currentUser, authToken, pcsoLiveSnapshot]
  );

  useEffect(() => {
    if (!currentUser) return;
    void loadLivePcsoResults(false);
    const poll = window.setInterval(() => {
      void loadLivePcsoResults(false);
    }, 120000);
    return () => {
      window.clearInterval(poll);
    };
  }, [currentUser, authToken]);

  const getUserAvatar = useCallback(
    (target?: { id?: string; name?: string; avatar?: string } | null): string => {
      if (!target) return BLANK_USER_AVATAR;
      const cleanName = (target.name || '').trim().toLowerCase();
      if (
        currentUser &&
        ((target.id && target.id === currentUser.id) ||
          (cleanName && cleanName === currentUser.name.trim().toLowerCase()))
      ) {
        if (currentUser.avatar && currentUser.avatar.trim() && currentUser.avatar.trim() !== DEFAULT_AVATAR) {
          return currentUser.avatar.trim();
        }
      }
      const matched = usersList.find(
        (u) =>
          (target.id && u.id === target.id) ||
          (cleanName && u.name.trim().toLowerCase() === cleanName)
      );
      if (matched?.avatar && matched.avatar.trim() && matched.avatar.trim() !== DEFAULT_AVATAR) {
        return matched.avatar.trim();
      }
      if (target.avatar && target.avatar.trim() && target.avatar.trim() !== DEFAULT_AVATAR) {
        return target.avatar.trim();
      }
      return BLANK_USER_AVATAR;
    },
    [currentUser, usersList]
  );

  const isCustomAvatar = (url?: string | null): boolean =>
    Boolean(url && url.trim() && url.trim() !== DEFAULT_AVATAR && url.trim() !== BLANK_USER_AVATAR);

  const openUserProfile = useCallback(
    (target: {
      id?: string;
      name: string;
      avatar?: string;
      role?: 'admin' | 'member';
      phone?: string;
      loginDate?: string;
    }) => {
      const cleanName = (target.name || '').trim();
      if (!cleanName) return;

      const matched = usersList.find(
        (u) =>
          (target.id && u.id === target.id) ||
          u.name.trim().toLowerCase() === cleanName.toLowerCase()
      );

      const isSelf = Boolean(
        currentUser &&
          ((target.id && target.id === currentUser.id) ||
            (matched?.id && matched.id === currentUser.id) ||
            cleanName.toLowerCase() === currentUser.name.trim().toLowerCase())
      );

      const resolvedRole: 'admin' | 'member' = isSelf
        ? currentUser!.role
        : matched?.role || target.role || (cleanName.toLowerCase() === 'choy admin' ? 'admin' : 'member');

      const rawPhone = isSelf ? currentUser?.phone : matched?.phone || target.phone;
      const safePhone =
        (isSelf || isAdmin) && rawPhone && rawPhone.toLowerCase() !== 'member' ? rawPhone : undefined;

      const resolvedAvatar = getUserAvatar({
        id: isSelf ? currentUser?.id : matched?.id || target.id,
        name: isSelf ? currentUser!.name : matched?.name || cleanName,
        avatar: target.avatar
      });

      setSelectedProfileUser({
        id: isSelf ? currentUser?.id : matched?.id || target.id,
        name: isSelf ? currentUser!.name : matched?.name || cleanName,
        role: resolvedRole,
        phone: safePhone,
        loginDate: matched?.loginDate || target.loginDate || 'Active recently',
        avatar: resolvedAvatar,
        newsfeed: (isSelf
          ? currentUser?.newsfeed || matched?.newsfeed || 'feed_a'
          : matched?.newsfeed || 'feed_a') as SelectableNewsfeed,
        isSelf
      });
    },
    [currentUser, getUserAvatar, isAdmin, usersList]
  );

  const getUserSubscriptionInfo = useCallback(
    (target: { id?: string | null; name?: string | null }) => {
      const cleanId = (target.id || '').trim();
      const cleanNameLower = (target.name || '').trim().toLowerCase();
      if (
        currentUser &&
        ((cleanId && cleanId === currentUser.id) ||
          (cleanNameLower && cleanNameLower === currentUser.name.trim().toLowerCase()))
      ) {
        return {
          isSubscribed: isSubscriptionActive(userDashboardData),
          plan: userDashboardData.subscriptionPlan,
        };
      }
      let resolvedId = cleanId;
      if (!resolvedId && cleanNameLower) {
        const matched = usersList.find((u) => u.name.trim().toLowerCase() === cleanNameLower);
        if (matched?.id) resolvedId = matched.id;
      }
      const meta = resolvedId ? userDashboardMeta[resolvedId] : undefined;
      return {
        isSubscribed: isSubscriptionActive(meta),
        plan: meta?.subscriptionPlan,
      };
    },
    [currentUser, userDashboardData, userDashboardMeta, usersList]
  );

  const handleMessageUser = useCallback((userName: string) => {
    const cleanName = userName.trim();
    if (!cleanName) return;
    setActiveChat(cleanName);
    setSelectedProfileUser(null);
    setActiveChatMobileView(true);
    setActiveTab('messages');
  }, []);

  useEffect(() => {
    if (!isSearchOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsSearchOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [isSearchOpen]);

  useEffect(() => {
    if (!isMenuDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMenuDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isMenuDrawerOpen]);

  useEffect(() => {
    if (!selectedProfileUser) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedProfileUser(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedProfileUser]);

  type AppTabId =
    | 'dashboard'
    | 'saved'
    | 'user_created_name'
    | 'groupchat'
    | 'wallet'
    | 'choy_pro'
    | 'choy_wallet'
    | 'choy_store'
    | 'achievements'
    | 'subscription'
    | 'rules'
    | 'acknowledgment'
    | 'marketplace'
    | 'business_invoices'
    | 'payment_terminal'
    | 'invest'
    | 'loan'
    | 'feed'
    | 'profile'
    | 'messages'
    | 'games'
    | 'employee_dtr'
    | 'ledger'
    | 'analytics'
    | 'admin_dashboard'
    | 'admin_approvals'
    | 'admin_knowledge'
    | 'admin_prices'
    | 'admin_newsfeeds'
    | 'admin_choy_setup'
    | 'admin_security'
    | 'admin_agents'
    | 'admin_csv_diary'
    | 'agent_desk'
    | 'promo_kit'
    | 'choyai'
    | 'github'
    | 'people'
    | 'videos'
    | 'diary';
  type AppNavSnapshot = {
    tab: AppTabId;
    feedFilter: 'all' | 'image' | 'video' | 'reel' | 'music' | 'people';
    chatMobileView: boolean;
  };
  const navHistoryRef = useRef<AppNavSnapshot[]>([]);
  const prevNavSnapRef = useRef<AppNavSnapshot>({
    tab: activeTab,
    feedFilter: feedCategoryFilter,
    chatMobileView: activeChatMobileView,
  });
  const isNavigatingBackRef = useRef(false);
  const [navHistoryCount, setNavHistoryCount] = useState(0);

  useEffect(() => {
    if (!currentUser) {
      navHistoryRef.current = [];
      setNavHistoryCount(0);
      setIsWalletUnlocked(false);
    }
  }, [currentUser]);

  // Automatically re-lock Wallet whenever user navigates away from Wallet / Choy Wallet
  useEffect(() => {
    if (activeTab !== 'wallet' && activeTab !== 'choy_wallet') {
      setIsWalletUnlocked(false);
    }
  }, [activeTab]);

  // Auto-lock Wallet session after 5 minutes for safety
  useEffect(() => {
    if (!isWalletUnlocked) return;
    const timer = window.setTimeout(() => {
      setIsWalletUnlocked(false);
    }, 5 * 60 * 1000);
    return () => window.clearTimeout(timer);
  }, [isWalletUnlocked]);

  useEffect(() => {
    const prev = prevNavSnapRef.current;
    const curr: AppNavSnapshot = {
      tab: activeTab,
      feedFilter: feedCategoryFilter,
      chatMobileView: activeChatMobileView,
    };
    if (
      prev.tab === curr.tab &&
      prev.feedFilter === curr.feedFilter &&
      prev.chatMobileView === curr.chatMobileView
    ) {
      return;
    }
    prevNavSnapRef.current = curr;

    if (isNavigatingBackRef.current) {
      isNavigatingBackRef.current = false;
      setNavHistoryCount(navHistoryRef.current.length);
      return;
    }

    // Exiting a mobile chat thread back to the chat list should not leave the thread on the back stack
    if (prev.tab === 'messages' && curr.tab === 'messages' && prev.chatMobileView && !curr.chatMobileView) {
      navHistoryRef.current = navHistoryRef.current.filter(
        (entry) => !(entry.tab === 'messages' && entry.chatMobileView)
      );
      setNavHistoryCount(navHistoryRef.current.length);
      return;
    }

    const nextHistory = [...navHistoryRef.current, prev].slice(-30);
    navHistoryRef.current = nextHistory;
    setNavHistoryCount(nextHistory.length);
  }, [activeTab, feedCategoryFilter, activeChatMobileView]);

  const hasOpenBackOverlay = Boolean(
    zoomedImage ||
      isPhotoEditorOpen ||
      selectedGalleryVideo ||
      isMediaGalleryOpen ||
      groupMembersModalId ||
      isCreateGroupModalOpen ||
      selectedProfileUser ||
      forwardingMessage ||
      isAppIconShareModalOpen ||
      isPrivacyModalOpen ||
      showProfileNoteModal ||
      showStarRatingModal ||
      isChoyAIPopupOpen ||
      isMenuDrawerOpen ||
      isSearchOpen
  );

  const canGoBack =
    hasOpenBackOverlay ||
    navHistoryCount > 0 ||
    activeChatMobileView ||
    activeTab !== 'feed' ||
    feedCategoryFilter !== 'all';

  const featureToggles: ChoyFeatureToggles = {
    ...DEFAULT_FEATURE_TOGGLES,
    ...(choyProgramsConfig.featureToggles || {}),
  };

  const isTabFeatureDisabled = (tab: AppTabId): boolean => {
    if (tab === 'marketplace') return !featureToggles.marketplace;
    if (tab === 'wallet') return !featureToggles.wallet;
    if (tab === 'choy_wallet') return !featureToggles.choyWallet;
    if (tab === 'choy_store') return !featureToggles.choyStore;
    if (tab === 'choy_pro') return !featureToggles.choyPro;
    if (tab === 'subscription') return !featureToggles.subscription;
    if (tab === 'payment_terminal') return !featureToggles.paymentTerminal;
    if (tab === 'groupchat') return !featureToggles.groupchat;
    if (tab === 'messages') return !featureToggles.messages;
    if (tab === 'choyai') return !featureToggles.choyAi;
    if (tab === 'acknowledgment') return !featureToggles.acknowledgment;
    if (tab === 'rules') return !featureToggles.rules;
    if (tab === 'invest') return !featureToggles.invest;
    if (tab === 'loan') return !featureToggles.loan;
    if (tab === 'games') return !featureToggles.games;
    return false;
  };

  const activeTabBlockedComingSoon = Boolean(
    currentUser && currentUser.role !== 'admin' && isTabFeatureDisabled(activeTab)
  );

  const getTabDisplayName = (tab: AppTabId, feedFilter: AppNavSnapshot['feedFilter']): string => {
    if (tab === 'dashboard') return 'Newsfeed';
    if (tab === 'saved') return 'Saved Posts';
    if (tab === 'user_created_name') return 'Created Name';
    if (tab === 'groupchat') return 'Groupchat';
    if (tab === 'wallet') return 'Choy Wallet';
    if (tab === 'choy_pro') return 'Choy Pro';
    if (tab === 'choy_wallet') return 'Choy Coins';
    if (tab === 'choy_store') return 'CHOY STORE';
    if (tab === 'achievements') return 'Achievement';
    if (tab === 'subscription') return 'Subscription';
    if (tab === 'rules') return 'Rules';
    if (tab === 'acknowledgment') return 'Acknowledgment';
    if (tab === 'marketplace') return 'Food Store & Marketplace';
    if (tab === 'payment_terminal') return 'Payment Terminal';
    if (tab === 'invest') return 'Invest';
    if (tab === 'loan') return 'Loan';
    if (tab === 'feed') {
      if (feedFilter === 'music') return 'Music';
      if (feedFilter === 'reel') return 'Reels';
      if (feedFilter === 'video') return 'Videos';
      if (feedFilter === 'image') return 'Photos';
      if (feedFilter === 'people') return 'People';
      return 'Newsfeed';
    }
    if (tab === 'messages') return 'Messages';
    if (tab === 'people') return 'People';
    if (tab === 'videos') return 'Videos';
    if (tab === 'profile') return 'Profile';
    if (tab === 'games') return 'Games & Entertainment';
    if (tab === 'employee_dtr') return 'Employee DTR';
    if (tab === 'agent_desk') return 'Agent Duty Desk';
    if (tab === 'admin_agents') return 'Set Up: Create Agent';
    if (tab === 'admin_csv_diary') return 'Admin CSV Diary';
    if (tab === 'promo_kit') return 'Promo Ad Kit';
    if (tab === 'ledger') return 'Ledger';
    if (tab === 'analytics') return 'Analytics';
    if (tab === 'admin_dashboard') return 'Admin Dashboard';
    if (tab === 'admin_approvals') return 'User Verification';
    if (tab === 'admin_choy_setup') return 'Admin Set Up';
    if (tab === 'choyai') return 'Choy AI';
    if (tab === 'github') return 'GitHub';
    return 'Dashboard';
  };

  const backDestinationLabel = (() => {
    if (zoomedImage) return 'Close Photo';
    if (isPhotoEditorOpen) return 'Close Editor';
    if (selectedGalleryVideo || isMediaGalleryOpen) return 'Close Gallery';
    if (groupMembersModalId || isCreateGroupModalOpen) return 'Close Group';
    if (selectedProfileUser) return 'Close Profile';
    if (forwardingMessage) return 'Close Forward';
    if (isAppIconShareModalOpen || isPrivacyModalOpen) return 'Close';
    if (showProfileNoteModal) return 'Close Note';
    if (showStarRatingModal) return 'Close Rating';
    if (isChoyAIPopupOpen) return 'Close Choy AI';
    if (isMenuDrawerOpen) return 'Close Menu';
    if (isSearchOpen) return 'Close Search';
    if (activeTab === 'messages' && activeChatMobileView) return 'Chats';
    if (navHistoryCount > 0) {
      const top = navHistoryRef.current[navHistoryRef.current.length - 1];
      if (top) return getTabDisplayName(top.tab, top.feedFilter);
    }
    if (activeTab === 'feed' && feedCategoryFilter !== 'all') return 'Newsfeed';
    if (activeTab !== 'feed') return 'Newsfeed';
    return '';
  })();

  const goBackInApp = useCallback(() => {
    if (zoomedImage) {
      setZoomedImage(null);
      return;
    }
    if (isPhotoEditorOpen) {
      setIsPhotoEditorOpen(false);
      return;
    }
    if (selectedGalleryVideo) {
      setSelectedGalleryVideo(null);
      return;
    }
    if (isMediaGalleryOpen) {
      setIsMediaGalleryOpen(false);
      return;
    }
    if (groupMembersModalId) {
      setGroupMembersModalId(null);
      return;
    }
    if (isCreateGroupModalOpen) {
      setIsCreateGroupModalOpen(false);
      return;
    }
    if (selectedProfileUser) {
      setSelectedProfileUser(null);
      return;
    }
    if (forwardingMessage) {
      setForwardingMessage(null);
      return;
    }
    if (isAppIconShareModalOpen) {
      setIsAppIconShareModalOpen(false);
      return;
    }
    if (isPrivacyModalOpen) {
      setIsPrivacyModalOpen(false);
      return;
    }
    if (showProfileNoteModal) {
      setShowProfileNoteModal(false);
      return;
    }
    if (showStarRatingModal) {
      handleDismissRating();
      return;
    }
    if (isChoyAIPopupOpen) {
      setIsChoyAIPopupOpen(false);
      return;
    }
    if (isMenuDrawerOpen) {
      setIsMenuDrawerOpen(false);
      return;
    }
    if (isSearchOpen) {
      setIsSearchOpen(false);
      return;
    }
    if (activeTab === 'messages' && activeChatMobileView) {
      isNavigatingBackRef.current = true;
      const last = navHistoryRef.current[navHistoryRef.current.length - 1];
      if (last && last.tab === 'messages' && !last.chatMobileView) {
        navHistoryRef.current = navHistoryRef.current.slice(0, -1);
        setNavHistoryCount(navHistoryRef.current.length);
      }
      setActiveChatMobileView(false);
      return;
    }
    if (navHistoryRef.current.length > 0) {
      const target = navHistoryRef.current[navHistoryRef.current.length - 1];
      navHistoryRef.current = navHistoryRef.current.slice(0, -1);
      setNavHistoryCount(navHistoryRef.current.length);
      isNavigatingBackRef.current = true;
      setActiveTab(target.tab);
      setFeedCategoryFilter(target.feedFilter);
      setActiveChatMobileView(target.chatMobileView);
      return;
    }
    if (activeTab === 'feed' && feedCategoryFilter !== 'all') {
      isNavigatingBackRef.current = true;
      setFeedCategoryFilter('all');
      return;
    }
    if (activeTab !== 'feed') {
      isNavigatingBackRef.current = true;
      setActiveTab('feed');
      setFeedCategoryFilter('all');
      setActiveChatMobileView(false);
    }
  }, [
    zoomedImage,
    isPhotoEditorOpen,
    selectedGalleryVideo,
    isMediaGalleryOpen,
    groupMembersModalId,
    isCreateGroupModalOpen,
    selectedProfileUser,
    forwardingMessage,
    isAppIconShareModalOpen,
    isPrivacyModalOpen,
    showProfileNoteModal,
    showStarRatingModal,
    isChoyAIPopupOpen,
    isMenuDrawerOpen,
    isSearchOpen,
    activeTab,
    activeChatMobileView,
    feedCategoryFilter,
  ]);

  const goBackInAppRef = useRef(goBackInApp);
  goBackInAppRef.current = goBackInApp;
  const canGoBackRef = useRef(canGoBack);
  canGoBackRef.current = canGoBack;

  // Sync browser / Android device hardware Back button with in-app navigation stack
  useEffect(() => {
    if (!currentUser || typeof window === 'undefined') return;
    if (canGoBack && (!window.history.state || window.history.state.choyInApp !== true)) {
      window.history.pushState({ choyInApp: true }, '');
    }
  }, [currentUser, canGoBack]);

  useEffect(() => {
    if (!currentUser || typeof window === 'undefined') return;
    const handlePopState = () => {
      if (isInVideoCall) {
        if (isBgPickerOpen) {
          setIsBgPickerOpen(false);
        }
        window.history.pushState({ choyInApp: true }, '');
        return;
      }
      if (canGoBackRef.current) {
        goBackInAppRef.current();
        window.setTimeout(() => {
          if (canGoBackRef.current && (!window.history.state || window.history.state.choyInApp !== true)) {
            window.history.pushState({ choyInApp: true }, '');
          }
        }, 0);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [currentUser, isInVideoCall, isBgPickerOpen]);

  // Authenticated fetch helper using in-memory Bearer token with timeout protection
  const apiFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      const headers: Record<string, string> = {
        ...(options.headers as Record<string, string> | undefined),
      };
      if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
      }
      if (options.body && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
      }
      const controller = options.signal ? null : new AbortController();
      const timeoutId = controller ? window.setTimeout(() => controller.abort(), 15000) : null;
      try {
        const res = await fetch(url, {
          ...options,
          headers,
          credentials: 'same-origin',
          cache: 'no-store',
          signal: options.signal ?? controller?.signal,
        });
        const data = await res.json().catch(() => ({}));
        if (res.status === 401 && authToken) {
          setAuthToken(null);
          setCurrentUser(null);
          setLoginError('Session expired. Please sign in again.');
        }
        if (!res.ok) {
          throw new Error(data.error || `Request failed (${res.status})`);
        }
        return data;
      } finally {
        if (timeoutId !== null) window.clearTimeout(timeoutId);
      }
    },
    [authToken]
  );

  // Native XHR GET fallback for /api/choy/state if window.fetch wrapper rejects transiently
  const xhrGetJson = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (url: string): Promise<any> =>
      new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', url, true);
        xhr.withCredentials = true;
        xhr.timeout = 15000;
        if (authToken) {
          xhr.setRequestHeader('Authorization', `Bearer ${authToken}`);
        }
        xhr.setRequestHeader('Accept', 'application/json');
        xhr.onload = () => {
          let parsed: Record<string, unknown> = {};
          try {
            parsed = xhr.responseText ? (JSON.parse(xhr.responseText) as Record<string, unknown>) : {};
          } catch {
            parsed = {};
          }
          if (xhr.status === 401 && authToken) {
            setAuthToken(null);
            setCurrentUser(null);
            setLoginError('Session expired. Please sign in again.');
          }
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(parsed);
          } else {
            reject(new Error(typeof parsed.error === 'string' ? parsed.error : `Request failed (${xhr.status})`));
          }
        };
        xhr.onerror = () => reject(new Error('Network transport unavailable'));
        xhr.ontimeout = () => reject(new Error('Request timed out'));
        xhr.send();
      }),
    [authToken]
  );

  // 1. Check backend auth/database status & restore verified HttpOnly PWA session on mount
  const checkAuthStatus = useCallback(async () => {
    try {
      const [statusRes, sessionRes] = await Promise.all([
        fetch('/api/auth/status', { credentials: 'same-origin' }),
        fetch('/api/auth/session', { credentials: 'same-origin' })
      ]);
      const data = await statusRes.json().catch(() => ({}));
      setNeedsAdminSetup(Boolean(data.needsAdminSetup));
      if (data.storageMode === 'postgres' || data.storageMode === 'memory') {
        setStorageMode(data.storageMode);
      }
      if (
        data.storageStatus === 'postgres_connected' ||
        data.storageStatus === 'no_database_url' ||
        data.storageStatus === 'auth_failed' ||
        data.storageStatus === 'connection_failed'
      ) {
        setStorageStatus(data.storageStatus);
      }
      if (sessionRes.ok) {
        const sessionData = await sessionRes.json().catch(() => ({}));
        if (sessionData.authenticated && sessionData.token && sessionData.user) {
          setAuthToken(sessionData.token);
          setCurrentUser(sessionData.user);
        }
      }
    } catch {
      // Keep defaults if temporarily offline
    } finally {
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    checkAuthStatus();
  }, [checkAuthStatus]);

  // 2. Sync full state from backend database (SSE-first + XHR fallback + backoff)
  const fetchSyncedState = useCallback(async (force = false) => {
    if (!authToken) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    if (!force && Date.now() < syncBackoffUntilRef.current) return;
    if (syncInFlightRef.current) {
      syncPendingRef.current = true;
      return;
    }
    syncInFlightRef.current = true;
    const seq = ++syncSeqRef.current;
    try {
      const stateUrl = `/api/choy/state?_t=${Date.now()}`;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let data: any;
      try {
        data = await apiFetch(stateUrl);
      } catch (primaryErr) {
        const isFetchTransportErr =
          primaryErr instanceof TypeError ||
          (primaryErr instanceof Error && /failed to fetch|network|load failed/i.test(primaryErr.message));
        if (!isFetchTransportErr) throw primaryErr;
        data = await xhrGetJson(stateUrl);
      }
      syncFailureCountRef.current = 0;
      syncBackoffUntilRef.current = 0;
      // Ignore stale responses if a newer sync or mutation already started
      if (seq !== syncSeqRef.current) return;
      if (data.storageMode) setStorageMode(data.storageMode);
      if (data.user) {
        setCurrentUser(data.user);
        setBlockedUsers(Array.isArray(data.user.blockedUsers) ? data.user.blockedUsers : []);
        if (typeof data.user.readReceiptsEnabled === 'boolean') {
          setReadReceiptsEnabled(data.user.readReceiptsEnabled);
          try {
            localStorage.setItem('choychat_read_receipts_v1', String(data.user.readReceiptsEnabled));
          } catch {
            // ignore storage quota errors
          }
        }
      }
      if (Array.isArray(data.posts)) {
        setPosts(
          data.posts.map((p: Record<string, unknown>) => ({
            id: String(p.id),
            authorId: String(p.authorId || ''),
            author: {
              name: String(p.authorName || 'Choy User'),
              handle: String(p.authorHandle || '@choychat'),
              avatar: String(p.authorAvatar || BLANK_USER_AVATAR)
            },
            content: String(p.content || ''),
            mediaUrl: typeof p.mediaUrl === 'string' ? p.mediaUrl : undefined,
            mediaType: (p.mediaType as 'text' | 'image' | 'video') || 'text',
            musicUrl: typeof p.musicUrl === 'string' ? p.musicUrl : undefined,
            musicTitle: typeof p.musicTitle === 'string' ? p.musicTitle : undefined,
            timestamp: formatIsoTime(typeof p.createdAt === 'string' ? p.createdAt : undefined),
            createdAtIso: typeof p.createdAt === 'string' ? p.createdAt : undefined,
            category: (p.category as 'feed' | 'myday' | 'video' | 'reel') || 'feed',
            newsfeed: (
              p.newsfeed === 'feed_a' ||
              p.newsfeed === 'feed_b' ||
              p.newsfeed === 'feed_c' ||
              p.newsfeed === 'feed_bc' ||
              p.newsfeed === 'both'
                ? p.newsfeed
                : 'feed_a'
            ) as PostNewsfeed,
            likes: Array.isArray(p.likes) ? p.likes.map(String) : [],
            comments: Array.isArray(p.comments)
              ? (p.comments as Array<Record<string, unknown>>).map((c) => ({
                  id: String(c.id || ''),
                  authorId: String(c.authorId || ''),
                  authorName: String(c.authorName || 'Member'),
                  authorAvatar: typeof c.authorAvatar === 'string' ? c.authorAvatar : undefined,
                  text: String(c.text || ''),
                  createdAt: typeof c.createdAt === 'string' ? c.createdAt : new Date().toISOString(),
                })).filter((c) => c.id && c.text)
              : [],
            storyReactions: Array.isArray(p.storyReactions)
              ? (p.storyReactions as Array<Record<string, unknown>>).map((sr) => ({
                  userId: String(sr.userId || ''),
                  userName: String(sr.userName || 'Member'),
                  emoji: String(sr.emoji || '❤️'),
                  createdAt: typeof sr.createdAt === 'string' ? sr.createdAt : new Date().toISOString(),
                })).filter((sr) => sr.userId)
              : [],
            shares: Math.max(0, Number(p.shares) || 0),
            views: Math.max(0, Number(p.views) || 0),
            viewedBy: Array.isArray(p.viewedBy) ? p.viewedBy.map(String) : [],
          }))
        );
      }
      if (Array.isArray(data.chatAngpaos)) {
        setChatAngpaos(data.chatAngpaos as ChatAngpaoData[]);
      }
      if (Array.isArray(data.chatSplitBills)) {
        setChatSplitBills(data.chatSplitBills as ChatSplitBillData[]);
      }
      if (Array.isArray(data.chatGroups)) {
        setChatGroups(data.chatGroups as ChatGroupItem[]);
      }
      if (Array.isArray(data.activeGroupCalls)) {
        setActiveGroupCalls(data.activeGroupCalls as ActiveGroupCallItem[]);
      }
      if (Array.isArray(data.messages)) {
        const myId = data.user?.id;
        const myNameLower = String(data.user?.name || '').trim().toLowerCase();
        const latestGroups = Array.isArray(data.chatGroups) ? (data.chatGroups as ChatGroupItem[]) : [];
        const latestGroupIdSet = new Set(latestGroups.map((g) => g.id));
        const mappedMsgs: Message[] = data.messages.map((m: Record<string, unknown>) => ({
          id: String(m.id),
          senderId: String(m.senderId || ''),
          sender: String(m.senderName || 'Member'),
          receiver: String(m.roomId || 'VIP Group'),
          text: String(m.text || ''),
          mediaUrl: typeof m.mediaUrl === 'string' ? m.mediaUrl : undefined,
          mediaType: (m.mediaType as Message['mediaType']) || 'text',
          transcript: typeof m.transcript === 'string' ? m.transcript : undefined,
          replyTo:
            m.replyTo && typeof m.replyTo === 'object'
              ? {
                  id: String((m.replyTo as Record<string, unknown>).id || ''),
                  senderName: String((m.replyTo as Record<string, unknown>).senderName || 'Member'),
                  text: String((m.replyTo as Record<string, unknown>).text || ''),
                  mediaType:
                    typeof (m.replyTo as Record<string, unknown>).mediaType === 'string'
                      ? String((m.replyTo as Record<string, unknown>).mediaType)
                      : undefined,
                }
              : undefined,
          time: formatIsoTime(typeof m.createdAt === 'string' ? m.createdAt : undefined),
          createdAtMs: typeof m.createdAt === 'string' ? new Date(m.createdAt).getTime() : Date.now(),
          isMe: m.senderId === myId,
          reactions: Array.isArray(m.reactions) ? (m.reactions as string[]) : [],
          seenBy: Array.isArray(m.seenBy)
            ? (m.seenBy as Array<Record<string, unknown>>)
                .map((r) => ({
                  userId: String(r.userId || '').trim(),
                  userName: String(r.userName || 'Member').trim() || 'Member',
                  seenAt: typeof r.seenAt === 'string' ? r.seenAt : '',
                }))
                .filter((r) => Boolean(r.userId))
            : [],
        }));

        if (initialMsgSyncDoneRef.current) {
          const brandNewIncoming = mappedMsgs.filter(
            (m) =>
              !seenMessageIdsRef.current.has(m.id) &&
              !m.isMe &&
              m.senderId !== 'system' &&
              (m.receiver.trim().toLowerCase() === 'vip group' ||
                m.receiver.trim().toLowerCase() === myNameLower ||
                latestGroupIdSet.has(m.receiver.trim()))
          );
          if (brandNewIncoming.length > 0) {
            const latest = brandNewIncoming[brandNewIncoming.length - 1];
            const recvClean = latest.receiver.trim();
            const matchedGroup = latestGroups.find((g) => g.id === recvClean);
            const targetRoom = matchedGroup
              ? matchedGroup.id
              : recvClean.toLowerCase() === 'vip group'
              ? 'VIP Group'
              : latest.sender;
            const preview =
              latest.text ||
              (latest.mediaType === 'image'
                ? 'Sent a photo'
                : latest.mediaType === 'video'
                ? 'Sent a video'
                : latest.mediaType === 'audio'
                ? 'Sent a voice message'
                : 'New message');
            setLiveMsgBanner({
              sender: matchedGroup ? `${latest.sender} · ${matchedGroup.name}` : latest.sender,
              room: targetRoom,
              preview,
            });
            playMessageNotificationTune();
          }
        } else {
          initialMsgSyncDoneRef.current = true;
        }
        mappedMsgs.forEach((m) => seenMessageIdsRef.current.add(m.id));
        setCloudMessages(mappedMsgs);
      }
      if (Array.isArray(data.users)) {
        setUsersList(data.users);
      }
      if (Array.isArray(data.knowledge)) {
        setKnowledgeBase(data.knowledge);
      }
      if (Array.isArray(data.leaderboard)) {
        setLeaderboard(data.leaderboard);
      }
      if (Array.isArray(data.emojiLinks)) {
        setEmojiLinks(data.emojiLinks);
      }
      if (data.activeEmojiLink !== undefined) {
        setActiveEmojiLink(data.activeEmojiLink || null);
      } else if (Array.isArray(data.emojiLinks)) {
        setActiveEmojiLink(
          data.emojiLinks.find((l: EmojiLinkItem) => l.pinnedToAppIcon) || data.emojiLinks[0] || null
        );
      }
      if (Array.isArray(data.onlineUsers)) {
        setOnlineUsers(data.onlineUsers.map((u: unknown) => String(u || '').trim().toLowerCase()));
      }
      if (data.newsfeedConfig) {
        const nextCfg = {
          feedATitle: String(data.newsfeedConfig.feedATitle || '').trim() || 'Newsfeed A',
          feedBTitle: String(data.newsfeedConfig.feedBTitle || '').trim() || 'Newsfeed B',
          feedCTitle: String(data.newsfeedConfig.feedCTitle || '').trim() || 'Newsfeed C',
        };
        setNewsfeedConfig(nextCfg);
        localStorage.setItem('choychat_nf_a_title', nextCfg.feedATitle);
        localStorage.setItem('choychat_nf_b_title', nextCfg.feedBTitle);
        localStorage.setItem('choychat_nf_c_title', nextCfg.feedCTitle);
      }
      if (Array.isArray(data.announcements)) {
        setAnnouncements(data.announcements);
      }
      if (Array.isArray(data.ledger)) {
        setLedgerRows(data.ledger);
      }
      if (data.userDashboard && typeof data.userDashboard === 'object') {
        handleSetUserDashboardData(data.userDashboard as UserDashboardData);
      }
      if (data.userDashboardMeta && typeof data.userDashboardMeta === 'object') {
        setUserDashboardMeta(
          data.userDashboardMeta as Record<
            string,
            { publicShowName: boolean; choyProActive: boolean; subscriptionPlan: string; subscriptionStatus?: string }
          >
        );
      }
      if (data.choyProgramsConfig && typeof data.choyProgramsConfig === 'object') {
        setChoyProgramsConfig(data.choyProgramsConfig as ChoyProgramsConfig);
      }
      if (Array.isArray(data.musicTracks)) {
        setMediaMusicTracks(data.musicTracks as MusicTrackItem[]);
      }
      if (Array.isArray(data.longVideos)) {
        setMediaLongVideos(data.longVideos as LongVideoItem[]);
      }
      if (data.profileNotes && typeof data.profileNotes === 'object') {
        setProfileNotes(data.profileNotes as Record<string, ProfileNoteRecord>);
      }
      if (data.settings) {
        setUnitPrices({
          fiveH: Number(data.settings.fiveH) || 0,
          bulig: Number(data.settings.bulig) || 0,
          point5: Number(data.settings.point5) || 0,
          halfSack: Number(data.settings.halfSack) || 0,
          oneSack: Number(data.settings.oneSack) || 0
        });
        setDefaultQuantities({
          fiveH: Number(data.settings.defFiveH) || 0,
          bulig: Number(data.settings.defBulig) || 0,
          point5: Number(data.settings.defPoint5) || 0,
          halfSack: Number(data.settings.defHalfSack) || 0,
          oneSack: Number(data.settings.defOneSack) || 0
        });
      }
    } catch (err) {
      syncFailureCountRef.current = Math.min(syncFailureCountRef.current + 1, 5);
      const backoffMs = Math.min(30000, 3000 * Math.pow(2, syncFailureCountRef.current - 1));
      syncBackoffUntilRef.current = Date.now() + backoffMs;
      const msg = err instanceof Error ? err.message : String(err || '');
      const isTransientNetwork =
        err instanceof TypeError ||
        (err instanceof Error && err.name === 'AbortError') ||
        /failed to fetch|network|load failed|aborted|timed out/i.test(msg);
      if (!isTransientNetwork) {
        console.warn('Sync refresh notice:', msg);
      }
    } finally {
      syncInFlightRef.current = false;
      if (syncPendingRef.current) {
        syncPendingRef.current = false;
        window.setTimeout(() => {
          if (typeof navigator === 'undefined' || navigator.onLine !== false) {
            void fetchSyncedState(true);
          }
        }, 250);
      }
    }
  }, [authToken, apiFetch, xhrGetJson, playMessageNotificationTune]);

  const fetchChatExtras = useCallback(async () => {
    if (!authToken) return;
    try {
      const data = await apiFetch('/api/choy/chat-extras');
      if (Array.isArray(data?.angpaos)) setChatAngpaos(data.angpaos as ChatAngpaoData[]);
      if (Array.isArray(data?.splitBills)) setChatSplitBills(data.splitBills as ChatSplitBillData[]);
      if (data?.pinnedMessages && typeof data.pinnedMessages === 'object') {
        setPinnedMessagesByRoom(data.pinnedMessages);
      }
      if (data?.typingByRoom && typeof data.typingByRoom === 'object') {
        setTypingByRoom(data.typingByRoom);
      }
    } catch {
      // non-blocking
    }
  }, [authToken, apiFetch]);

  const fetchServerNotifications = useCallback(async () => {
    if (!authToken) return;
    try {
      const data = await apiFetch('/api/choy/notifications');
      if (Array.isArray(data?.notifications)) {
        setNotifications(data.notifications as NotificationItem[]);
      }
    } catch {
      // non-blocking
    }
  }, [authToken, apiFetch]);

  useEffect(() => {
    if (!authToken || activeTab !== 'messages' || Object.keys(typingByRoom).length === 0) return;
    const timer = window.setTimeout(() => {
      void fetchChatExtras();
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [authToken, activeTab, typingByRoom, fetchChatExtras]);

  // 3. Initial sync + Real-Time SSE stream + Adaptive Polling Fallback (Messages + Calls)
  useEffect(() => {
    if (!authToken) {
      initialMsgSyncDoneRef.current = false;
      seenMessageIdsRef.current.clear();
      lastRtcSeqRef.current = 0;
      sseConnectedRef.current = false;
      syncFailureCountRef.current = 0;
      syncBackoffUntilRef.current = 0;
      return;
    }
    fetchSyncedState(true);
    void fetchChatExtras();
    void fetchServerNotifications();

    const abortController = new AbortController();
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let lastFallbackPollMs = Date.now();

    const connectSSE = async () => {
      if (abortController.signal.aborted) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        sseConnectedRef.current = false;
        reconnectTimer = setTimeout(connectSSE, 3000);
        return;
      }
      try {
        const res = await fetch('/api/choy/stream', {
          headers: { Authorization: `Bearer ${authToken}` },
          credentials: 'same-origin',
          cache: 'no-store',
          signal: abortController.signal
        });
        if (!res.ok || !res.body) {
          sseConnectedRef.current = false;
          return;
        }
        sseConnectedRef.current = true;
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop() || '';
          for (const frame of frames) {
            const lines = frame.split('\n');
            let eventName = 'message';
            const dataLines: string[] = [];
            for (const line of lines) {
              if (line.startsWith('event:')) {
                eventName = line.slice(6).trim();
              } else if (line.startsWith('data:')) {
                dataLines.push(line.slice(5).trim());
              }
            }
            if (eventName === 'sync') {
              let syncTopic = '';
              if (dataLines.length > 0) {
                try {
                  const parsed = JSON.parse(dataLines.join('\n')) as { topic?: string };
                  syncTopic = String(parsed?.topic || '');
                } catch {
                  // ignore
                }
              }
              if (syncTopic === 'typing') {
                void fetchChatExtras();
              } else {
                fetchSyncedState(true);
                void fetchChatExtras();
                void fetchServerNotifications();
                setSecuritySyncTick((prev) => prev + 1);
                setAgentSyncTick((prev) => prev + 1);
                setCsvDiarySyncTick((prev) => prev + 1);
              }
            } else if (eventName === 'gps') {
              window.dispatchEvent(new CustomEvent('choy-gps-ping'));
            } else if (eventName === 'rtc' && dataLines.length > 0) {
              try {
                const payload = JSON.parse(dataLines.join('\n')) as RtcSignalPayload;
                handleRtcSignalRef.current(payload);
              } catch {
                // Ignore malformed RTC frame
              }
            }
          }
        }
      } catch {
        // Ignore abort / reconnect cleanly
      } finally {
        sseConnectedRef.current = false;
      }
      if (!abortController.signal.aborted) {
        reconnectTimer = setTimeout(connectSSE, 3000);
      }
    };

    connectSSE();

    // Adaptive fallback polling: 15s safety check when SSE is live, 4s when SSE is disconnected
    const statePollInterval = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      const now = Date.now();
      const targetGapMs = sseConnectedRef.current ? 15000 : 4000;
      if (now - lastFallbackPollMs >= targetGapMs) {
        lastFallbackPollMs = now;
        void fetchSyncedState();
        void fetchChatExtras();
        void fetchServerNotifications();
      }
    }, 2000);

    // Immediate sync when returning to the tab / unlocking phone
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        lastFallbackPollMs = Date.now();
        void fetchSyncedState(true);
        void fetchChatExtras();
        void fetchServerNotifications();
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      abortController.abort();
      if (reconnectTimer) clearTimeout(reconnectTimer);
      window.clearInterval(statePollInterval);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [authToken, fetchSyncedState, fetchChatExtras, fetchServerNotifications]);

  // 2b. Firebase Cloud Sync & Auto-Backup / Auto-Restore (Admin Google Session)
  useEffect(() => {
    let active = true;
    void resolveFirebaseRedirectSignIn().then(({ user, error }) => {
      if (!active) return;
      if (error) {
        setFirebaseSyncState('error');
        setFirebaseSyncError(error);
        showNotice(error);
      } else if (user) {
        setFirebaseUser(user);
      }
    });
    const unsub = subscribeFirebaseAuth((user) => {
      setFirebaseUser(user);
      if (!user) {
        firebaseInitialSyncUidRef.current = null;
        setFirebaseSyncState((prev) => (prev === 'error' ? prev : 'idle'));
      }
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  const pushBackupToFirebase = useCallback(
    async (silent = true, overrideUser?: FirebaseUser | null) => {
      const activeFbUser = overrideUser ?? firebaseUser ?? firebaseAuth.currentUser;
      if (!isAdmin || !authToken || !isVerifiedAdminFirebaseUser(activeFbUser)) return;
      setFirebaseSyncState('syncing');
      setFirebaseSyncError('');
      try {
        const snapshot = (await apiFetch('/api/admin/cloud-backup')) as CloudBackupSnapshot;
        const result = await syncSnapshotToFirestore(snapshot);
        setFirebaseSyncState('synced');
        setFirebaseLastSyncedAt(new Date().toISOString());
        if (!silent) {
          showNotice(`Synced ${result.accountsSynced} user account(s) to Firebase Cloud!`);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Firebase sync failed';
        setFirebaseSyncState('error');
        setFirebaseSyncError(msg);
        if (!silent) showNotice(msg);
      }
    },
    [isAdmin, authToken, firebaseUser, apiFetch]
  );

  const restoreBackupFromFirebase = useCallback(
    async (silent = true, overrideUser?: FirebaseUser | null) => {
      const activeFbUser = overrideUser ?? firebaseUser ?? firebaseAuth.currentUser;
      if (!authToken || !isVerifiedAdminFirebaseUser(activeFbUser)) return;
      setFirebaseSyncState('syncing');
      setFirebaseSyncError('');
      try {
        const cloudData = await fetchSnapshotFromFirestore();
        const result = (await apiFetch('/api/admin/cloud-restore', {
          method: 'POST',
          body: JSON.stringify(cloudData),
        })) as {
          restoredUsersCount: number;
          totalUsersCount: number;
          restoredLedgerCount: number;
          restoredKnowledgeCount: number;
          restoredAnnouncementsCount: number;
        };
        if (
          result.restoredUsersCount > 0 ||
          result.restoredLedgerCount > 0 ||
          result.restoredKnowledgeCount > 0 ||
          result.restoredAnnouncementsCount > 0
        ) {
          await fetchSyncedState(true);
          showNotice(
            `Restored ${result.restoredUsersCount} user account(s) from Firebase Cloud!`
          );
        } else if (!silent) {
          showNotice(`Firebase Cloud checked — all ${result.totalUsersCount} user accounts are already up to date.`);
        }
        setFirebaseSyncState('synced');
        setFirebaseLastSyncedAt(new Date().toISOString());
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Firebase restore failed';
        setFirebaseSyncState('error');
        setFirebaseSyncError(msg);
        if (!silent) showNotice(msg);
      }
    },
    [authToken, firebaseUser, apiFetch, fetchSyncedState]
  );

  const handleConnectFirebaseAdmin = useCallback(async () => {
    setFirebaseSyncError('');
    setFirebaseSyncState('syncing');
    try {
      const user = await connectFirebaseGoogleAdmin();
      if (!user) {
        // Redirect flow initiated on standalone mobile host; page will navigate to Google Sign-In
        return;
      }
      setFirebaseUser(user);
      if (!isVerifiedAdminFirebaseUser(user)) {
        setFirebaseSyncState('error');
        const msg = `Connected ${user.email || 'account'}, but Admin email (choycounterflow@gmail.com or choyjiez07@gmail.com) is required for Firebase Cloud Sync.`;
        setFirebaseSyncError(msg);
        showNotice(msg);
        return;
      }
      firebaseInitialSyncUidRef.current = `${currentUser?.id || 'anon'}:${user.uid}`;
      showNotice(`Connected Firebase Cloud (${user.email})! Syncing user accounts...`);
      await restoreBackupFromFirebase(false, user);
      await pushBackupToFirebase(true, user);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed';
      setFirebaseSyncState('error');
      setFirebaseSyncError(msg);
      showNotice(msg);
    }
  }, [currentUser?.id, restoreBackupFromFirebase, pushBackupToFirebase]);

  const handleConnectFirebaseRedirect = useCallback(async () => {
    setFirebaseSyncError('');
    setFirebaseSyncState('syncing');
    try {
      await connectFirebaseGoogleRedirect();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Mobile redirect Google sign-in failed';
      setFirebaseSyncState('error');
      setFirebaseSyncError(msg);
      showNotice(msg);
    }
  }, []);

  const handleDisconnectFirebaseAdmin = useCallback(async () => {
    await disconnectFirebaseGoogle();
    setFirebaseUser(null);
    firebaseInitialSyncUidRef.current = null;
    setFirebaseSyncState('idle');
    setFirebaseSyncError('');
    showNotice('Disconnected Firebase Cloud Sync.');
  }, []);

  useEffect(() => {
    if (!authToken || !isVerifiedAdminFirebaseUser(firebaseUser) || !firebaseUser) return;
    if (firebaseInitialSyncUidRef.current === `${currentUser?.id || 'anon'}:${firebaseUser.uid}`) return;
    firebaseInitialSyncUidRef.current = `${currentUser?.id || 'anon'}:${firebaseUser.uid}`;
    void (async () => {
      await restoreBackupFromFirebase(true);
      await pushBackupToFirebase(true);
    })();
  }, [authToken, currentUser?.id, firebaseUser, restoreBackupFromFirebase, pushBackupToFirebase]);

  useEffect(() => {
    if (!isAdmin || !authToken || !isVerifiedAdminFirebaseUser(firebaseUser)) return;
    if (!firebaseInitialSyncUidRef.current) return;
    const timer = window.setTimeout(() => {
      void pushBackupToFirebase(true);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [
    isAdmin,
    authToken,
    firebaseUser,
    usersList.length,
    ledgerRows.length,
    knowledgeBase.length,
    announcements.length,
    newsfeedConfig.feedATitle,
    newsfeedConfig.feedBTitle,
    newsfeedConfig.feedCTitle,
    securitySyncTick,
    pushBackupToFirebase,
  ]);

  // Dedicated RTC Signal Polling Fallback (1.2s idle / 0.5s during active call) so calls ALWAYS ring even if SSE is buffered
  useEffect(() => {
    if (!authToken) return;
    let cancelled = false;
    let inFlight = false;

    const pollRtc = async () => {
      if (cancelled || inFlight) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      inFlight = true;
      try {
        const data = await apiFetch(`/api/choy/rtc/poll?since=${lastRtcSeqRef.current}&_t=${Date.now()}`);
        if (cancelled) return;
        if (typeof data.latestSeq === 'number' && data.latestSeq > lastRtcSeqRef.current) {
          lastRtcSeqRef.current = data.latestSeq;
        }
        if (Array.isArray(data.signals)) {
          for (const sig of data.signals) {
            handleRtcSignalRef.current(sig as RtcSignalPayload);
          }
        }
      } catch {
        // Ignore transient poll errors
      } finally {
        inFlight = false;
      }
    };

    void pollRtc();
    const intervalMs =
      isInVideoCall && callStatus === 'connected'
        ? 1400
        : isInVideoCall || Boolean(incomingCall)
        ? 280
        : 650;
    const rtcPollTimer = window.setInterval(pollRtc, intervalMs);
    const handleRtcWake = () => {
      if (document.visibilityState === 'visible') {
        void pollRtc();
      }
    };
    window.addEventListener('focus', handleRtcWake);
    document.addEventListener('visibilitychange', handleRtcWake);
    return () => {
      cancelled = true;
      window.clearInterval(rtcPollTimer);
      window.removeEventListener('focus', handleRtcWake);
      document.removeEventListener('visibilitychange', handleRtcWake);
    };
  }, [authToken, apiFetch, isInVideoCall, incomingCall, callStatus]);

  // ---- BACKGROUND WEB PUSH NOTIFICATIONS (HOME SCREEN MESSAGES & CALL ALERTS) ----
  const subscribeToBackgroundPush = useCallback(
    async (silent = false) => {
      if (!authToken) return false;
      if (
        typeof window === 'undefined' ||
        !('Notification' in window) ||
        !('serviceWorker' in navigator) ||
        !('PushManager' in window)
      ) {
        setPushPermission('unsupported');
        if (!silent) {
          showNotice('Background push requires Chrome/Edge on Android or installed Home Screen PWA on iPhone.');
        }
        return false;
      }

      setIsSubscribingPush(true);
      try {
        let perm: NotificationPermission = Notification.permission;
        if (perm === 'default' && !silent) {
          perm = await Notification.requestPermission();
        }
        setPushPermission(perm);

        if (perm !== 'granted') {
          if (!silent) {
            showNotice(
              perm === 'denied'
                ? 'Notifications are blocked in browser settings. Enable Notifications for Choy Chat to get home-screen alerts.'
                : 'Notification permission was not granted.'
            );
          }
          return false;
        }

        const keyRes = await apiFetch('/api/choy/push/vapid-public-key');
        const publicKey = typeof keyRes?.publicKey === 'string' ? keyRes.publicKey : '';
        if (!publicKey) throw new Error('Push service key unavailable');

        const registration = await navigator.serviceWorker.ready;
        let subscription = await registration.pushManager.getSubscription();
        if (!subscription) {
          subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(publicKey)
          });
        }

        await apiFetch('/api/choy/push/subscribe', {
          method: 'POST',
          body: JSON.stringify({ subscription: subscription.toJSON() })
        });

        setIsPushSubscribed(true);
        if (!silent) {
          showNotice('Home-screen notifications enabled! You will now receive messages & video calls even when the app is closed.');
        }
        return true;
      } catch (err) {
        if (!silent) {
          showNotice(err instanceof Error ? err.message : 'Unable to enable background notifications.');
        }
        return false;
      } finally {
        setIsSubscribingPush(false);
      }
    },
    [authToken, apiFetch]
  );

  const unsubscribeFromBackgroundPush = useCallback(async () => {
    setIsSubscribingPush(true);
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          const endpoint = sub.endpoint;
          await sub.unsubscribe().catch(() => {});
          if (authToken) {
            await apiFetch('/api/choy/push/unsubscribe', {
              method: 'POST',
              body: JSON.stringify({ endpoint })
            }).catch(() => {});
          }
        }
      }
      setIsPushSubscribed(false);
      showNotice('Background push notifications turned off on this device.');
    } finally {
      setIsSubscribingPush(false);
    }
  }, [authToken, apiFetch]);

  // Silently re-register push subscription on login if user already granted permission
  useEffect(() => {
    if (!authToken || !currentUser) return;
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      void subscribeToBackgroundPush(true);
    }
  }, [authToken, currentUser?.id, subscribeToBackgroundPush]);

  const enqueueOfflineMessage = useCallback(
    (payload: {
      roomId: string;
      text: string;
      mediaUrl?: string;
      mediaType: 'text' | 'image' | 'video' | 'audio' | 'file';
      transcript?: string;
      replyTo?: MessageReplyRef;
    }) => {
      if (!currentUser) return null;
      const now = Date.now();
      const item: QueuedOfflineMessage = {
        localId: `offline_${now}_${Math.random().toString(36).slice(2, 7)}`,
        userId: currentUser.id,
        senderName: currentUser.name,
        roomId: payload.roomId,
        text: payload.text,
        mediaUrl: payload.mediaUrl,
        mediaType: payload.mediaType,
        transcript: payload.transcript,
        replyTo: payload.replyTo,
        time: new Date(now).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        createdAtMs: now,
      };
      setOfflineQueue((prev) => {
        const next = [...prev, item];
        writeOfflineMsgQueue(next);
        return next;
      });
      return item;
    },
    [currentUser]
  );

  const flushOfflineQueue = useCallback(async () => {
    if (!authToken || !currentUser || !navigator.onLine || isFlushingQueueRef.current) return 0;
    const allQueued = readOfflineMsgQueue();
    const myQueued = allQueued.filter((q) => q.userId === currentUser.id);
    if (myQueued.length === 0) return 0;

    isFlushingQueueRef.current = true;
    setIsSyncingOfflineQueue(true);
    let sentCount = 0;

    try {
      for (const item of myQueued) {
        if (!navigator.onLine) break;
        try {
          await apiFetch('/api/choy/messages', {
            method: 'POST',
            body: JSON.stringify({
              roomId: item.roomId,
              text: item.text,
              mediaUrl: item.mediaUrl || undefined,
              mediaType: item.mediaUrl ? item.mediaType : 'text',
              transcript: item.mediaType === 'audio' ? item.transcript || 'Voice message transcription' : undefined,
              replyTo: item.replyTo,
            }),
          });
          sentCount += 1;
          setOfflineQueue((prev) => {
            const next = prev.filter((q) => q.localId !== item.localId);
            writeOfflineMsgQueue(next);
            return next;
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message.toLowerCase() : '';
          const isNetworkErr =
            !navigator.onLine ||
            err instanceof TypeError ||
            msg.includes('failed to fetch') ||
            msg.includes('network') ||
            msg.includes('load failed');
          if (isNetworkErr) {
            break;
          }
          setOfflineQueue((prev) => {
            const next = prev.filter((q) => q.localId !== item.localId);
            writeOfflineMsgQueue(next);
            return next;
          });
        }
      }

      if (sentCount > 0) {
        await fetchSyncedState();
        showNotice(`Synced ${sentCount} offline message${sentCount > 1 ? 's' : ''}!`);
      }
      return sentCount;
    } finally {
      isFlushingQueueRef.current = false;
      setIsSyncingOfflineQueue(false);
    }
  }, [authToken, currentUser, apiFetch, fetchSyncedState]);

  // Auto-detect when user turns mobile data / Wi-Fi ON or OFF -> update online status, flush offline queue & sync
  useEffect(() => {
    const updateOnlineState = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', updateOnlineState);
    window.addEventListener('offline', updateOnlineState);
    return () => {
      window.removeEventListener('online', updateOnlineState);
      window.removeEventListener('offline', updateOnlineState);
    };
  }, []);

  useEffect(() => {
    if (!authToken || !currentUser || !isOnline) return;
    const hasMyQueued = offlineQueue.some((q) => q.userId === currentUser.id);
    if (hasMyQueued) {
      void flushOfflineQueue();
    }
  }, [authToken, currentUser, isOnline, offlineQueue, flushOfflineQueue]);

  useEffect(() => {
    if (!authToken) return;
    const handleReconnectOnline = async () => {
      setIsOnline(navigator.onLine);
      if (!navigator.onLine) return;
      try {
        await apiFetch('/api/choy/presence', { method: 'POST', body: JSON.stringify({}) }).catch(() => {});
        await flushOfflineQueue();
        await fetchSyncedState();
        const rtcData = await apiFetch(`/api/choy/rtc/poll?since=${lastRtcSeqRef.current}&_t=${Date.now()}`).catch(
          () => null
        );
        if (rtcData && Array.isArray(rtcData.signals)) {
          if (typeof rtcData.latestSeq === 'number' && rtcData.latestSeq > lastRtcSeqRef.current) {
            lastRtcSeqRef.current = rtcData.latestSeq;
          }
          for (const sig of rtcData.signals) {
            handleRtcSignalRef.current(sig as RtcSignalPayload);
          }
        }
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
          void subscribeToBackgroundPush(true);
        }
        showNotice('Data connected — live messages & calls synced.');
      } catch {
        // Ignore transient reconnect error
      }
    };

    window.addEventListener('online', handleReconnectOnline);
    const navConn = (navigator as unknown as { connection?: EventTarget }).connection;
    const handleConnChange = () => {
      setIsOnline(navigator.onLine);
      if (navigator.onLine) {
        void apiFetch('/api/choy/presence', { method: 'POST', body: JSON.stringify({}) }).catch(() => {});
        void flushOfflineQueue();
        void fetchSyncedState();
      }
    };
    navConn?.addEventListener?.('change', handleConnChange);

    // Send immediate presence ping when logged in
    void apiFetch('/api/choy/presence', { method: 'POST', body: JSON.stringify({}) }).catch(() => {});

    return () => {
      window.removeEventListener('online', handleReconnectOnline);
      navConn?.removeEventListener?.('change', handleConnChange);
    };
  }, [authToken, apiFetch, fetchSyncedState, subscribeToBackgroundPush, flushOfflineQueue]);

  // Continuous real-time GPS movement watch for Admin Live Map tracking (+ automatic IP fallback if GPS is blocked/off)
  useEffect(() => {
    if (!authToken || !currentUser) return;

    let lastSentAt = 0;
    let lastIpPingAt = 0;
    let hasRealGpsFix = false;
    let lastCoords: { lat: number; lng: number } | null = null;
    let inFlight = false;
    let ipInFlight = false;

    const emitIpFallbackPing = () => {
      if (!navigator.onLine || hasRealGpsFix || ipInFlight) return;
      const now = Date.now();
      if (now - lastIpPingAt < 180_000) return; // at most once every 3 minutes
      ipInFlight = true;
      lastIpPingAt = now;
      void apiFetch('/api/choy/gps/ip-ping', {
        method: 'POST',
        body: JSON.stringify({}),
      })
        .catch(() => {})
        .finally(() => {
          ipInFlight = false;
        });
    };

    if (!('geolocation' in navigator)) {
      emitIpFallbackPing();
      const ipOnlyInterval = window.setInterval(emitIpFallbackPing, 180_000);
      return () => {
        window.clearInterval(ipOnlyInterval);
      };
    }

    const approxDistMeters = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
      const toRad = (deg: number) => (deg * Math.PI) / 180;
      const dLat = toRad(b.lat - a.lat);
      const dLng = toRad(b.lng - a.lng);
      const x =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
      return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(x)));
    };

    const emitPosition = (pos: GeolocationPosition, force = false) => {
      hasRealGpsFix = true;
      if (!navigator.onLine || inFlight) return;
      const { latitude, longitude, accuracy, speed, heading } = pos.coords;
      const now = Date.now();
      const movedMeters = lastCoords ? approxDistMeters(lastCoords, { lat: latitude, lng: longitude }) : 999;
      const elapsed = now - lastSentAt;

      if (!force) {
        if (elapsed < 3500) return;
        if (movedMeters < 5 && elapsed < 12000) return;
      }

      inFlight = true;
      lastSentAt = now;
      lastCoords = { lat: latitude, lng: longitude };

      void apiFetch('/api/choy/gps/ping', {
        method: 'POST',
        body: JSON.stringify({
          lat: latitude,
          lng: longitude,
          accuracy,
          speed: typeof speed === 'number' && Number.isFinite(speed) ? speed : undefined,
          heading: typeof heading === 'number' && Number.isFinite(heading) ? heading : undefined,
        }),
      })
        .catch(() => {})
        .finally(() => {
          inFlight = false;
        });
    };

    // Immediate initial real GPS position ping (falls back to IP approx if blocked/off)
    navigator.geolocation.getCurrentPosition(
      (pos) => emitPosition(pos, true),
      () => {
        emitIpFallbackPing();
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
    );

    // If user hasn't accepted GPS within 6s, send IP approx so Admin still sees city/region on map
    const delayedIpFallback = window.setTimeout(() => {
      if (!hasRealGpsFix) {
        emitIpFallbackPing();
      }
    }, 6000);

    // Live movement watcher so pins glide smoothly on Admin's Live Map
    const watchId = navigator.geolocation.watchPosition(
      (pos) => emitPosition(pos, false),
      () => {
        emitIpFallbackPing();
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 3000 }
    );

    // Fallback heartbeat every 15s while online (GPS first, IP fallback if still no GPS fix)
    const gpsInterval = window.setInterval(() => {
      if (navigator.onLine && Date.now() - lastSentAt >= 14000) {
        navigator.geolocation.getCurrentPosition(
          (pos) => emitPosition(pos, true),
          () => {
            emitIpFallbackPing();
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
        );
      }
    }, 15000);

    return () => {
      window.clearTimeout(delayedIpFallback);
      navigator.geolocation.clearWatch(watchId);
      window.clearInterval(gpsInterval);
    };
  }, [authToken, currentUser?.id, apiFetch]);

  // Deep-link handler when user taps a Home-Screen Message or Video Call Notification
  useEffect(() => {
    if (!authToken || !currentUser) return;

    const applyNotificationRoute = (params: {
      kind?: string;
      roomId?: string;
      callId?: string;
      callerName?: string;
      loanId?: string;
      loanViewTarget?: 'dashboard' | 'history';
      action?: string;
    }) => {
      if (params.kind === 'loan_due') {
        setActiveTab('loan');
        setLoanView(params.loanViewTarget === 'dashboard' ? 'dashboard' : 'history');
        return;
      }

      if (params.kind === 'call' && params.callId) {
        const targetRoom = (params.callerName || params.roomId || 'VIP Group').trim();
        setActiveChat(targetRoom);
        setActiveTab('messages');
        if (params.action === 'answer') {
          pendingAutoAnswerCallIdRef.current = params.callId;
        }
        // Immediately fetch queued offer/ICE from server (since=0) in case app just launched from closed state
        void apiFetch(`/api/choy/rtc/poll?since=0&_t=${Date.now()}`)
          .then((data) => {
            if (typeof data?.latestSeq === 'number' && data.latestSeq > lastRtcSeqRef.current) {
              lastRtcSeqRef.current = data.latestSeq;
            }
            if (Array.isArray(data?.signals)) {
              for (const sig of data.signals) {
                handleRtcSignalRef.current(sig as RtcSignalPayload);
              }
            }
          })
          .catch(() => {});
        return;
      }

      if (params.roomId) {
        setActiveChat(params.roomId);
        setActiveTab('messages');
        void fetchSyncedState();
      }
    };

    // 1. Check URL params (when opened from completely closed app)
    const urlParams = new URLSearchParams(window.location.search);
    const openChatParam = urlParams.get('openChat');
    const incomingCallParam = urlParams.get('incomingCall');
    const openLoanParam = urlParams.get('openLoan');
    if (openLoanParam === 'history' || openLoanParam === 'dashboard') {
      applyNotificationRoute({
        kind: 'loan_due',
        loanId: urlParams.get('loanId') || undefined,
        loanViewTarget: openLoanParam,
      });
      window.history.replaceState({}, '', '/');
    } else if (incomingCallParam) {
      applyNotificationRoute({
        kind: 'call',
        callId: incomingCallParam,
        callerName: urlParams.get('caller') || undefined,
        roomId: urlParams.get('room') || undefined,
        action: urlParams.get('action') || 'open'
      });
      window.history.replaceState({}, '', '/');
    } else if (openChatParam) {
      applyNotificationRoute({ kind: 'message', roomId: openChatParam });
      window.history.replaceState({}, '', '/');
    }

    // 2. Listen for Service Worker messages (when app was minimized in background)
    const handleSwMessage = (event: MessageEvent) => {
      const msg = event.data as {
        type?: string;
        kind?: string;
        roomId?: string;
        callId?: string;
        callerName?: string;
        loanId?: string;
        action?: string;
      };
      if (msg && msg.type === 'CHOY_NOTIFICATION_ACTION') {
        applyNotificationRoute(msg);
      }
    };
    navigator.serviceWorker?.addEventListener?.('message', handleSwMessage);
    return () => {
      navigator.serviceWorker?.removeEventListener?.('message', handleSwMessage);
    };
  }, [authToken, currentUser, apiFetch, fetchSyncedState]);

  const visibleUsersList = usersList.filter((u) => canClientUserSeeCandidate(currentUser, u));

  const messages = [...cloudMessages, ...localMessages, ...queuedMessagesForUi].sort(
    (a, b) => a.createdAtMs - b.createdAtMs
  );
  const chatRoomsList = (() => {
    const seen = new Set<string>();
    const rooms: string[] = [];
    const meLower = (currentUser?.name || '').trim().toLowerCase();
    const visibleNameSet = new Set(visibleUsersList.map((u) => u.name.trim().toLowerCase()));
    const groupIdSet = new Set(chatGroups.map((g) => g.id));
    const isAllowedRoom = (name: string) => {
      if (groupIdSet.has(name)) return true;
      const lower = name.trim().toLowerCase();
      if (isAdmin) return true;
      if (lower === 'vip group' || lower === 'choy admin') return true;
      return visibleNameSet.has(lower);
    };
    const addRoom = (name?: string, allowSelf = false) => {
      const clean = (name || '').trim();
      if (!clean) return;
      const lower = clean.toLowerCase();
      if (!allowSelf && meLower && lower === meLower) return;
      if (!isAllowedRoom(clean)) return;
      if (seen.has(lower)) return;
      seen.add(lower);
      rooms.push(clean);
    };

    addRoom('VIP Group', true);
    chatGroups.forEach((g) => addRoom(g.id, true));
    if (activeChat) addRoom(activeChat, true);
    pinnedChatRooms.forEach((r) => addRoom(r, true));
    visibleUsersList.forEach((u) => addRoom(u.name));
    CHAT_ROOMS.forEach((r) => addRoom(r));
    messages.forEach((m) => {
      const recv = (m.receiver || '').trim();
      const snd = (m.sender || '').trim();
      if (recv.toLowerCase() === 'vip group' || isCustomGroupRoomId(recv)) return;
      if (meLower && snd.toLowerCase() === meLower) {
        addRoom(recv);
      } else if (meLower && recv.toLowerCase() === meLower) {
        addRoom(snd);
      }
    });
    return rooms;
  })();

  // ---- REAL LIVE WEBRTC VIDEO CALL ENGINE (1-on-1 & MULTI-PEER GROUP CALLS) ----
  const syncRemotePeersState = useCallback(() => {
    const nextPeers: RemoteCallPeer[] = Array.from(peerConnectionsMapRef.current.values()).map((entry) => {
      const videoTracks = entry.stream.getVideoTracks();
      const hasLiveVideo = videoTracks.some((t) => t.readyState === 'live' && t.enabled !== false);
      return {
        peerId: entry.peerId,
        peerName: entry.peerName,
        avatar: entry.avatar,
        stream: entry.stream,
        hasVideo: entry.hasVideo || hasLiveVideo,
        connectionState: entry.connectionState,
      };
    });
    setRemotePeers(nextPeers);
  }, []);

  const sendRtcSignalToServer = useCallback(
    async (payload: {
      type: RtcSignalPayload['type'];
      callId: string;
      roomId: string;
      callMode?: 'direct' | 'group';
      groupName?: string;
      targetUserId?: string;
      targetName: string;
      sdp?: RTCSessionDescriptionInit;
      candidate?: RTCIceCandidateInit;
    }): Promise<{ ok: boolean; delivered: number; targetOnline: boolean }> => {
      try {
        const data = await apiFetch('/api/choy/rtc/signal', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        return {
          ok: true,
          delivered: Number(data?.delivered) || 0,
          targetOnline: Boolean(data?.targetOnline) || (Number(data?.delivered) || 0) > 0
        };
      } catch {
        return { ok: false, delivered: 0, targetOnline: false };
      }
    },
    [apiFetch]
  );

  const removePeerConnection = useCallback(
    (peerKey: string) => {
      const existing = peerConnectionsMapRef.current.get(peerKey);
      if (!existing) return;
      try {
        existing.pc.onicecandidate = null;
        existing.pc.ontrack = null;
        existing.pc.onconnectionstatechange = null;
        existing.pc.oniceconnectionstatechange = null;
        existing.pc.close();
      } catch {
        // ignore
      }
      existing.stream.getTracks().forEach((t) => t.stop());
      peerConnectionsMapRef.current.delete(peerKey);
      syncRemotePeersState();
    },
    [syncRemotePeersState]
  );

  const cleanupVideoCallResources = useCallback(
    (preservePendingIce = false) => {
      for (const [, entry] of peerConnectionsMapRef.current.entries()) {
        try {
          entry.pc.onicecandidate = null;
          entry.pc.ontrack = null;
          entry.pc.onconnectionstatechange = null;
          entry.pc.oniceconnectionstatechange = null;
          entry.pc.close();
        } catch {
          // ignore
        }
        entry.stream.getTracks().forEach((t) => t.stop());
      }
      peerConnectionsMapRef.current.clear();

      if (bgProcessorRef.current) {
        try {
          bgProcessorRef.current.dispose();
        } catch {
          // ignore
        }
        bgProcessorRef.current = null;
      }
      if (rawCameraTrackRef.current) {
        try {
          rawCameraTrackRef.current.stop();
        } catch {
          // ignore
        }
        rawCameraTrackRef.current = null;
      }
      if (screenStreamRef.current) {
        screenStreamRef.current.getTracks().forEach((t) => {
          t.onended = null;
          t.stop();
        });
        screenStreamRef.current = null;
      }
      if (cameraTrackBeforeShareRef.current) {
        try {
          cameraTrackBeforeShareRef.current.stop();
        } catch {
          // ignore
        }
        cameraTrackBeforeShareRef.current = null;
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = null;
      }
      if (!preservePendingIce) {
        pendingIceCandidatesRef.current = [];
      }
      activeCallIdRef.current = null;
      callModeRef.current = 'direct';
      callGroupNameRef.current = '';
      callTargetNameRef.current = '';
      setRemotePeers([]);
      setIsGroupCallMode(false);
      setCallPeerOfflineHint(false);
      setIsAudioMuted(false);
      setIsVideoMuted(false);
      setIsScreenSharing(false);
      setIsBgPickerOpen(false);
      setCallBgPreset('none');
      setIsApplyingCallBg(false);
      setCallElapsedSec(0);
    },
    []
  );

  const endVideoCall = useCallback(
    (notifyRemote = true) => {
      const currentCallId = activeCallIdRef.current;
      const currentTarget = callTargetNameRef.current;
      const currentRoom = callRoomIdRef.current;
      const currentMode = callModeRef.current;
      if (notifyRemote && currentCallId) {
        if (currentMode === 'group') {
          void sendRtcSignalToServer({
            type: 'group_leave',
            callId: currentCallId,
            roomId: currentRoom,
            callMode: 'group',
            groupName: callGroupNameRef.current || currentTarget,
            targetName: callGroupNameRef.current || currentRoom,
          });
        } else if (currentTarget) {
          void sendRtcSignalToServer({
            type: 'hangup',
            callId: currentCallId,
            roomId: currentRoom,
            callMode: 'direct',
            targetName: currentTarget,
          });
        }
      }
      cleanupVideoCallResources();
      setIsInVideoCall(false);
      setCallStatus('idle');
      setCallError('');
    },
    [cleanupVideoCallResources, sendRtcSignalToServer]
  );

  const acquireCallMedia = useCallback(async (facing: 'user' | 'environment'): Promise<MediaStream> => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      throw new Error('Camera & microphone require HTTPS or a supported browser.');
    }
    try {
      return await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facing }, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24 } },
        audio: { echoCancellation: true, noiseSuppression: true }
      });
    } catch (firstErr) {
      if (firstErr instanceof Error && firstErr.name === 'NotAllowedError') {
        throw new Error('Camera/microphone permission denied. Please allow access in your browser settings.');
      }
      try {
        return await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      } catch {
        const audioOnly = await navigator.mediaDevices.getUserMedia({ audio: true });
        showNotice('Camera not detected — connected with microphone audio only.');
        return audioOnly;
      }
    }
  }, []);

  const flushPendingIceCandidates = useCallback(
    async (pc: RTCPeerConnection, callId: string, peerUserId?: string) => {
      const remaining: typeof pendingIceCandidatesRef.current = [];
      for (const item of pendingIceCandidatesRef.current) {
        const sameCall = item.callId === callId;
        const samePeer = !peerUserId || !item.peerUserId || item.peerUserId === peerUserId;
        if (!sameCall || !samePeer) {
          remaining.push(item);
          continue;
        }
        if (!pc.remoteDescription) {
          remaining.push(item);
          continue;
        }
        await pc.addIceCandidate(new RTCIceCandidate(item.candidate)).catch(() => {});
      }
      pendingIceCandidatesRef.current = remaining;
    },
    []
  );

  const createPeerConnection = useCallback(
    (options: {
      callId: string;
      peerKey: string;
      peerUserId?: string;
      peerName: string;
      roomId: string;
      isGroup: boolean;
      groupName?: string;
    }) => {
      const { callId, peerKey, peerUserId, peerName, roomId, isGroup, groupName } = options;
      const existing = peerConnectionsMapRef.current.get(peerKey);
      if (existing) {
        return existing.pc;
      }

      const pc = new RTCPeerConnection(RTC_ICE_CONFIG);
      const remoteStream = new MediaStream();
      const peerAvatar =
        usersList.find((u) => (peerUserId && u.id === peerUserId) || u.name.trim().toLowerCase() === peerName.trim().toLowerCase())?.avatar ||
        DEFAULT_AVATAR;

      const entry = {
        pc,
        peerId: peerKey,
        peerName,
        avatar: peerAvatar,
        stream: remoteStream,
        hasVideo: false,
        connectionState: 'connecting',
      };
      peerConnectionsMapRef.current.set(peerKey, entry);

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current!);
        });
      }

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          void sendRtcSignalToServer({
            type: 'ice',
            callId,
            roomId,
            callMode: isGroup ? 'group' : 'direct',
            groupName,
            targetUserId: peerUserId,
            targetName: peerName,
            candidate: event.candidate.toJSON(),
          });
        }
      };

      pc.ontrack = (event) => {
        const incomingStream = event.streams[0];
        if (incomingStream) {
          incomingStream.getTracks().forEach((t) => {
            if (!entry.stream.getTracks().some((existingTrack) => existingTrack.id === t.id)) {
              entry.stream.addTrack(t);
            }
          });
        } else if (!entry.stream.getTracks().some((existingTrack) => existingTrack.id === event.track.id)) {
          entry.stream.addTrack(event.track);
        }
        if (event.track.kind === 'video') {
          entry.hasVideo = true;
          event.track.onunmute = () => {
            entry.hasVideo = true;
            syncRemotePeersState();
          };
          event.track.onended = () => {
            entry.hasVideo = entry.stream.getVideoTracks().some((t) => t.readyState === 'live');
            syncRemotePeersState();
          };
        }
        entry.connectionState = 'connected';
        setCallPeerOfflineHint(false);
        setCallStatus('connected');
        syncRemotePeersState();
      };

      pc.onconnectionstatechange = () => {
        entry.connectionState = pc.connectionState;
        if (pc.connectionState === 'connected') {
          setCallStatus('connected');
          setCallPeerOfflineHint(false);
          syncRemotePeersState();
        } else if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          if (isGroup) {
            removePeerConnection(peerKey);
          } else if (pc.connectionState === 'failed') {
            setCallError('Connection lost. Tap Retry Call to reconnect.');
            setCallStatus('error');
          }
        } else {
          syncRemotePeersState();
        }
      };

      pc.oniceconnectionstatechange = () => {
        if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') {
          entry.connectionState = 'connected';
          setCallStatus('connected');
          setCallPeerOfflineHint(false);
          syncRemotePeersState();
        } else if (pc.iceConnectionState === 'disconnected') {
          try {
            pc.restartIce?.();
          } catch {
            // ignore
          }
        } else if (pc.iceConnectionState === 'failed') {
          if (isGroup) {
            removePeerConnection(peerKey);
          } else {
            setCallError('Connection lost. Tap Retry Call to reconnect.');
            setCallStatus('error');
          }
        }
      };

      syncRemotePeersState();
      return pc;
    },
    [removePeerConnection, sendRtcSignalToServer, syncRemotePeersState, usersList]
  );

  const joinGroupVideoCall = useCallback(
    async (callId: string, roomId: string, explicitGroupName?: string) => {
      if (!currentUser) return;
      getUnlockedAudioContext();
      const groupTitle = explicitGroupName || getRoomDisplayName(roomId, chatGroups);
      cleanupVideoCallResources(true);
      activeCallIdRef.current = callId;
      callModeRef.current = 'group';
      callRoomIdRef.current = roomId;
      callGroupNameRef.current = groupTitle;
      callTargetNameRef.current = groupTitle;
      setIsGroupCallMode(true);
      setIsInVideoCall(true);
      setCallPartnerName(groupTitle);
      setCallStatus('ringing');
      setCallError('');
      setCameraFacing('user');

      try {
        const stream = await acquireCallMedia('user');
        if (activeCallIdRef.current !== callId) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
          localVideoRef.current.play().catch(() => {});
        }
        const hasVideoTrack = stream.getVideoTracks().length > 0;
        setIsVideoMuted(!hasVideoTrack);

        await sendRtcSignalToServer({
          type: 'group_join',
          callId,
          roomId,
          callMode: 'group',
          groupName: groupTitle,
          targetName: groupTitle,
        });
      } catch (err) {
        setCallStatus('error');
        setCallError(err instanceof Error ? err.message : 'Unable to join group video call.');
      }
    },
    [acquireCallMedia, chatGroups, cleanupVideoCallResources, currentUser, getUnlockedAudioContext, sendRtcSignalToServer]
  );

  const startVideoCall = useCallback(
    async (explicitTarget?: string) => {
      getUnlockedAudioContext();
      const targetRoom = (explicitTarget || activeChat || 'VIP Group').trim();
      const isGroup = isGroupRoomId(targetRoom);
      const displayTitle = getRoomDisplayName(targetRoom, chatGroups);

      cleanupVideoCallResources();
      setIncomingCall(null);
      setIsGroupCallMode(isGroup);
      setIsInVideoCall(true);
      setCallPartnerName(displayTitle);
      setCallStatus('calling');
      setCallError('');
      setCameraFacing('user');

      try {
        const stream = await acquireCallMedia('user');
        localStreamRef.current = stream;
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
          localVideoRef.current.play().catch(() => {});
        }
        const hasVideoTrack = stream.getVideoTracks().length > 0;
        setIsVideoMuted(!hasVideoTrack);

        if (isGroup) {
          const callId = `gcall_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
          activeCallIdRef.current = callId;
          callModeRef.current = 'group';
          callRoomIdRef.current = targetRoom;
          callGroupNameRef.current = displayTitle;
          callTargetNameRef.current = displayTitle;

          const signalRes = await sendRtcSignalToServer({
            type: 'group_invite',
            callId,
            roomId: targetRoom,
            callMode: 'group',
            groupName: displayTitle,
            targetName: displayTitle,
          });
          if (!signalRes.targetOnline) {
            setCallPeerOfflineHint(true);
          }
          return;
        }

        const callId = `call_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        activeCallIdRef.current = callId;
        callModeRef.current = 'direct';
        callTargetNameRef.current = targetRoom;
        callRoomIdRef.current = targetRoom;

        const targetUserObj = usersList.find(
          (u) => u.name.trim().toLowerCase() === targetRoom.toLowerCase()
        );
        const pc = createPeerConnection({
          callId,
          peerKey: targetUserObj?.id || '__direct__',
          peerUserId: targetUserObj?.id,
          peerName: targetRoom,
          roomId: targetRoom,
          isGroup: false,
        });

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        const signalRes = await sendRtcSignalToServer({
          type: 'offer',
          callId,
          roomId: targetRoom,
          callMode: 'direct',
          targetName: targetRoom,
          sdp: offer
        });

        if (!signalRes.targetOnline) {
          setCallPeerOfflineHint(true);
        }
      } catch (err) {
        setCallStatus('error');
        setCallError(err instanceof Error ? err.message : 'Unable to start video call.');
      }
    },
    [
      activeChat,
      acquireCallMedia,
      chatGroups,
      cleanupVideoCallResources,
      createPeerConnection,
      getUnlockedAudioContext,
      sendRtcSignalToServer,
      usersList,
    ]
  );

  const acceptIncomingCall = useCallback(async () => {
    const callData = incomingCallRef.current || incomingCall;
    if (!callData) return;
    getUnlockedAudioContext();
    incomingCallRef.current = null;
    setIncomingCall(null);

    if (callData.callMode === 'group' || !callData.sdp) {
      await joinGroupVideoCall(
        callData.callId,
        callData.roomId,
        callData.groupName || getRoomDisplayName(callData.roomId, chatGroups)
      );
      return;
    }

    // Direct 1-on-1 video call answer
    cleanupVideoCallResources(true);
    activeCallIdRef.current = callData.callId;
    callModeRef.current = 'direct';
    callTargetNameRef.current = callData.fromUserName;
    callRoomIdRef.current = callData.roomId;
    setIsGroupCallMode(false);
    setIsInVideoCall(true);
    setCallPartnerName(callData.fromUserName);
    setCallStatus('ringing');
    setCallError('');
    setCameraFacing('user');

    try {
      const peerKey = callData.fromUserId || '__direct__';
      const pc = createPeerConnection({
        callId: callData.callId,
        peerKey,
        peerUserId: callData.fromUserId || undefined,
        peerName: callData.fromUserName,
        roomId: callData.roomId,
        isGroup: false,
      });
      await pc.setRemoteDescription(new RTCSessionDescription(callData.sdp));
      await flushPendingIceCandidates(pc, callData.callId, callData.fromUserId);

      const stream = await acquireCallMedia('user');
      if (activeCallIdRef.current !== callData.callId) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
        localVideoRef.current.play().catch(() => {});
      }
      const hasVideoTrack = stream.getVideoTracks().length > 0;
      setIsVideoMuted(!hasVideoTrack);

      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      await sendRtcSignalToServer({
        type: 'answer',
        callId: callData.callId,
        roomId: callData.roomId,
        callMode: 'direct',
        targetName: callData.fromUserName,
        sdp: answer
      });
      await flushPendingIceCandidates(pc, callData.callId, callData.fromUserId);
    } catch (err) {
      setCallStatus('error');
      setCallError(err instanceof Error ? err.message : 'Failed to accept video call.');
    }
  }, [
    incomingCall,
    acquireCallMedia,
    chatGroups,
    cleanupVideoCallResources,
    createPeerConnection,
    flushPendingIceCandidates,
    getUnlockedAudioContext,
    joinGroupVideoCall,
    sendRtcSignalToServer,
  ]);

  const declineIncomingCall = useCallback(() => {
    if (!incomingCall) return;
    if (incomingCall.callMode !== 'group') {
      void sendRtcSignalToServer({
        type: 'decline',
        callId: incomingCall.callId,
        roomId: incomingCall.roomId,
        callMode: 'direct',
        targetName: incomingCall.fromUserName
      });
    }
    incomingCallRef.current = null;
    setIncomingCall(null);
  }, [incomingCall, sendRtcSignalToServer]);

  const toggleCallAudio = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const nextMuted = !isAudioMuted;
    stream.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuted;
    });
    setIsAudioMuted(nextMuted);
  }, [isAudioMuted]);

  const toggleCallVideo = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    const tracks = stream.getVideoTracks();
    if (tracks.length === 0) {
      showNotice('No camera track available on this device.');
      return;
    }
    const nextMuted = !isVideoMuted;
    tracks.forEach((track) => {
      track.enabled = !nextMuted;
    });
    setIsVideoMuted(nextMuted);
  }, [isVideoMuted]);

  const replaceOutgoingVideoTrack = useCallback(async (nextTrack: MediaStreamTrack | null) => {
    const replacePromises: Promise<void>[] = [];
    for (const [, entry] of peerConnectionsMapRef.current.entries()) {
      const sender =
        entry.pc.getSenders().find((s) => s.track && s.track.kind === 'video') ||
        entry.pc.getTransceivers().find((t) => t.receiver?.track?.kind === 'video')?.sender;
      if (sender) {
        replacePromises.push(sender.replaceTrack(nextTrack));
      } else if (nextTrack && localStreamRef.current) {
        entry.pc.addTrack(nextTrack, localStreamRef.current);
      }
    }
    await Promise.allSettled(replacePromises);
  }, []);

  const applyVideoBackground = useCallback(
    async (nextPreset: VideoBackgroundPresetId, customUrl?: string | null) => {
      if (isScreenSharing) {
        showNotice('Stop screen sharing before changing camera background.');
        return;
      }
      const stream = localStreamRef.current;
      if (!stream) {
        showNotice('Camera stream is not ready yet.');
        return;
      }

      if (customUrl !== undefined) {
        setCallBgCustomImageUrl(customUrl);
      }

      if (nextPreset === 'none') {
        setIsApplyingCallBg(true);
        try {
          let restoredTrack: MediaStreamTrack | null = null;
          if (rawCameraTrackRef.current && rawCameraTrackRef.current.readyState === 'live') {
            restoredTrack = rawCameraTrackRef.current;
          }
          rawCameraTrackRef.current = null;

          if (bgProcessorRef.current) {
            const processedTrack = bgProcessorRef.current.outputTrack;
            stream.getVideoTracks().forEach((t) => {
              if (t === processedTrack) {
                stream.removeTrack(t);
              }
            });
            bgProcessorRef.current.dispose();
            bgProcessorRef.current = null;
          }

          if (!restoredTrack && navigator.mediaDevices?.getUserMedia) {
            try {
              const camStream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: { ideal: cameraFacing }, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24 } },
                audio: false,
              });
              restoredTrack = camStream.getVideoTracks()[0] || null;
            } catch {
              restoredTrack = null;
            }
          }

          if (restoredTrack) {
            restoredTrack.enabled = !isVideoMuted;
            stream.getVideoTracks().forEach((t) => {
              if (t !== restoredTrack) {
                stream.removeTrack(t);
                t.stop();
              }
            });
            if (!stream.getVideoTracks().includes(restoredTrack)) {
              stream.addTrack(restoredTrack);
            }
            await replaceOutgoingVideoTrack(restoredTrack);
          }

          if (localVideoRef.current) {
            localVideoRef.current.srcObject = stream;
            localVideoRef.current.play().catch(() => {});
          }
          setCallBgPreset('none');
        } finally {
          setIsApplyingCallBg(false);
        }
        return;
      }

      setIsApplyingCallBg(true);
      try {
        const nextCustomUrl =
          nextPreset === 'custom'
            ? (customUrl !== undefined ? customUrl : callBgCustomImageUrl)
            : null;

        if (bgProcessorRef.current) {
          await bgProcessorRef.current.updateConfig({
            preset: nextPreset,
            customImageUrl: nextCustomUrl,
          });
          setCallBgPreset(nextPreset);
          return;
        }

        let rawTrack =
          rawCameraTrackRef.current && rawCameraTrackRef.current.readyState === 'live'
            ? rawCameraTrackRef.current
            : stream.getVideoTracks().find((t) => t.readyState === 'live') || null;

        if (!rawTrack && navigator.mediaDevices?.getUserMedia) {
          try {
            const camStream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: { ideal: cameraFacing }, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24 } },
              audio: false,
            });
            rawTrack = camStream.getVideoTracks()[0] || null;
          } catch {
            rawTrack = null;
          }
        }

        if (!rawTrack) {
          showNotice('No active camera feed available for background effects.');
          return;
        }

        rawTrack.enabled = true;
        rawCameraTrackRef.current = rawTrack;

        const processor = await createVideoBackgroundProcessor(rawTrack, {
          preset: nextPreset,
          customImageUrl: nextCustomUrl,
        });
        bgProcessorRef.current = processor;

        stream.getVideoTracks().forEach((t) => {
          stream.removeTrack(t);
          if (t !== rawTrack) {
            t.stop();
          }
        });

        processor.outputTrack.enabled = !isVideoMuted;
        stream.addTrack(processor.outputTrack);
        await replaceOutgoingVideoTrack(processor.outputTrack);

        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
          localVideoRef.current.play().catch(() => {});
        }
        setCallBgPreset(nextPreset);
      } catch {
        showNotice('Unable to initialize camera background processor.');
      } finally {
        setIsApplyingCallBg(false);
      }
    },
    [callBgCustomImageUrl, cameraFacing, isScreenSharing, isVideoMuted, replaceOutgoingVideoTrack]
  );

  const stopScreenShare = useCallback(async () => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => {
        t.onended = null;
        t.stop();
      });
      screenStreamRef.current = null;
    }

    const stream = localStreamRef.current;
    if (!stream) {
      cameraTrackBeforeShareRef.current = null;
      setIsScreenSharing(false);
      return;
    }

    stream.getVideoTracks().forEach((t) => {
      t.onended = null;
      t.stop();
      stream.removeTrack(t);
    });

    let restoredTrack: MediaStreamTrack | null = null;
    const savedCameraTrack = cameraTrackBeforeShareRef.current;
    cameraTrackBeforeShareRef.current = null;

    if (savedCameraTrack && savedCameraTrack.readyState === 'live') {
      restoredTrack = savedCameraTrack;
    } else if (navigator.mediaDevices?.getUserMedia) {
      try {
        const camStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: cameraFacing }, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24 } },
          audio: false,
        });
        restoredTrack = camStream.getVideoTracks()[0] || null;
      } catch {
        restoredTrack = null;
      }
    }

    let outgoingTrack: MediaStreamTrack | null = restoredTrack;

    if (restoredTrack && callBgPreset !== 'none') {
      try {
        restoredTrack.enabled = true;
        rawCameraTrackRef.current = restoredTrack;
        const processor = await createVideoBackgroundProcessor(restoredTrack, {
          preset: callBgPreset,
          customImageUrl: callBgCustomImageUrl,
        });
        bgProcessorRef.current = processor;
        processor.outputTrack.enabled = !isVideoMuted;
        outgoingTrack = processor.outputTrack;
      } catch {
        rawCameraTrackRef.current = null;
        setCallBgPreset('none');
        restoredTrack.enabled = !isVideoMuted;
        outgoingTrack = restoredTrack;
      }
    } else if (restoredTrack) {
      restoredTrack.enabled = !isVideoMuted;
    }

    if (outgoingTrack) {
      stream.addTrack(outgoingTrack);
    }

    await replaceOutgoingVideoTrack(outgoingTrack);

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = stream;
      localVideoRef.current.play().catch(() => {});
    }
    setIsScreenSharing(false);
  }, [callBgCustomImageUrl, callBgPreset, cameraFacing, isVideoMuted, replaceOutgoingVideoTrack]);

  const startScreenShare = useCallback(async () => {
    if (!localStreamRef.current) {
      showNotice('Call media is not ready yet.');
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getDisplayMedia) {
      showNotice('Screen sharing is not supported in this browser.');
      return;
    }

    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      const screenTrack = displayStream.getVideoTracks()[0];
      if (!screenTrack) {
        displayStream.getTracks().forEach((t) => t.stop());
        return;
      }

      const stream = localStreamRef.current;
      const existingVideoTracks = stream.getVideoTracks();
      let liveCamTrack: MediaStreamTrack | null = null;

      if (bgProcessorRef.current) {
        if (rawCameraTrackRef.current && rawCameraTrackRef.current.readyState === 'live') {
          liveCamTrack = rawCameraTrackRef.current;
        }
        rawCameraTrackRef.current = null;
        bgProcessorRef.current.dispose();
        bgProcessorRef.current = null;
      } else {
        liveCamTrack = existingVideoTracks.find((t) => t.readyState === 'live') || null;
      }

      if (liveCamTrack) {
        cameraTrackBeforeShareRef.current = liveCamTrack;
      }
      existingVideoTracks.forEach((t) => {
        stream.removeTrack(t);
        if (t !== liveCamTrack) {
          t.stop();
        }
      });

      screenTrack.enabled = true;
      screenStreamRef.current = displayStream;
      stream.addTrack(screenTrack);

      screenTrack.onended = () => {
        void stopScreenShare();
      };

      await replaceOutgoingVideoTrack(screenTrack);

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
        localVideoRef.current.play().catch(() => {});
      }
      setIsBgPickerOpen(false);
      setIsScreenSharing(true);
    } catch (err) {
      if (err instanceof Error && (err.name === 'AbortError' || err.name === 'NotAllowedError')) {
        return;
      }
      showNotice('Unable to start screen sharing.');
    }
  }, [replaceOutgoingVideoTrack, stopScreenShare]);

  const toggleScreenShare = useCallback(() => {
    if (isScreenSharing) {
      void stopScreenShare();
    } else {
      void startScreenShare();
    }
  }, [isScreenSharing, startScreenShare, stopScreenShare]);

  const flipCallCamera = useCallback(async () => {
    if (isScreenSharing) {
      showNotice('Stop screen sharing before switching cameras.');
      return;
    }
    if (!localStreamRef.current || !navigator.mediaDevices?.getUserMedia) return;
    const nextFacing: 'user' | 'environment' = cameraFacing === 'user' ? 'environment' : 'user';
    try {
      const newVideoStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: nextFacing } },
        audio: false
      });
      const newTrack = newVideoStream.getVideoTracks()[0];
      if (!newTrack) return;

      if (bgProcessorRef.current) {
        newTrack.enabled = true;
        if (rawCameraTrackRef.current && rawCameraTrackRef.current !== newTrack) {
          try {
            rawCameraTrackRef.current.stop();
          } catch {
            // ignore
          }
        }
        rawCameraTrackRef.current = newTrack;
        await bgProcessorRef.current.updateInputTrack(newTrack);
        setCameraFacing(nextFacing);
        return;
      }

      newTrack.enabled = !isVideoMuted;

      const oldStream = localStreamRef.current;
      oldStream.getVideoTracks().forEach((oldTrack) => {
        oldTrack.stop();
        oldStream.removeTrack(oldTrack);
      });
      oldStream.addTrack(newTrack);

      await replaceOutgoingVideoTrack(newTrack);

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = oldStream;
        localVideoRef.current.play().catch(() => {});
      }
      setCameraFacing(nextFacing);
    } catch {
      showNotice('Only one camera is available on this device.');
    }
  }, [cameraFacing, isScreenSharing, isVideoMuted, replaceOutgoingVideoTrack]);

  useEffect(() => {
    incomingCallRef.current = incomingCall;
  }, [incomingCall]);

  // Keep SSE + Poll RTC signal handler always up-to-date & deduplicated (1-on-1 + Group Call Mesh)
  useEffect(() => {
    handleRtcSignalRef.current = async (payload: RtcSignalPayload) => {
      if (!payload || !payload.type || !payload.callId) return;

      if (typeof payload.seq === 'number' && payload.seq > lastRtcSeqRef.current) {
        lastRtcSeqRef.current = payload.seq;
      }
      if (payload.signalId) {
        if (processedRtcSignalIdsRef.current.has(payload.signalId)) return;
        processedRtcSignalIdsRef.current.add(payload.signalId);
        if (processedRtcSignalIdsRef.current.size > 400) {
          const oldest = Array.from(processedRtcSignalIdsRef.current).slice(0, 150);
          oldest.forEach((id) => processedRtcSignalIdsRef.current.delete(id));
        }
      }

      const myId = currentUser?.id || '';
      const fromUserId = payload.fromUserId || '';
      const fromUserName = payload.fromUserName || 'Member';
      if (fromUserId && myId && fromUserId === myId) return;

      // 1. Incoming Group Video Call Invitation
      if (payload.type === 'group_invite') {
        if (activeCallIdRef.current === payload.callId) return;
        if (activeCallIdRef.current && activeCallIdRef.current !== payload.callId) return;
        if (incomingCallRef.current?.callId === payload.callId) return;
        const roomId = payload.roomId || 'VIP Group';
        const groupTitle = payload.groupName || getRoomDisplayName(roomId, chatGroups);
        const nextIncoming: IncomingCallPayload = {
          callId: payload.callId,
          roomId,
          callMode: 'group',
          groupName: groupTitle,
          fromUserId,
          fromUserName,
        };
        incomingCallRef.current = nextIncoming;
        setIncomingCall(nextIncoming);
        return;
      }

      // 2. Group Mesh Peer Discovery (glare-free deterministic offerer: smaller userId creates offer)
      if (payload.type === 'group_join' || payload.type === 'group_here') {
        if (activeCallIdRef.current !== payload.callId || callModeRef.current !== 'group' || !fromUserId) {
          return;
        }
        const roomId = payload.roomId || callRoomIdRef.current;
        const groupTitle = payload.groupName || callGroupNameRef.current || getRoomDisplayName(roomId, chatGroups);
        const pc = createPeerConnection({
          callId: payload.callId,
          peerKey: fromUserId,
          peerUserId: fromUserId,
          peerName: fromUserName,
          roomId,
          isGroup: true,
          groupName: groupTitle,
        });

        if (myId < fromUserId) {
          if (pc.signalingState === 'stable' && !pc.remoteDescription) {
            try {
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              await sendRtcSignalToServer({
                type: 'offer',
                callId: payload.callId,
                roomId,
                callMode: 'group',
                groupName: groupTitle,
                targetUserId: fromUserId,
                targetName: fromUserName,
                sdp: offer,
              });
            } catch {
              // ignore offer race
            }
          }
        } else if (payload.type === 'group_join') {
          void sendRtcSignalToServer({
            type: 'group_here',
            callId: payload.callId,
            roomId,
            callMode: 'group',
            groupName: groupTitle,
            targetUserId: fromUserId,
            targetName: fromUserName,
          });
        }
        return;
      }

      // 3. Peer Left Group Call
      if (payload.type === 'group_leave') {
        if (activeCallIdRef.current === payload.callId && fromUserId) {
          removePeerConnection(fromUserId);
          showNotice(`${fromUserName} left the group call.`);
        }
        return;
      }

      // 4. WebRTC Offer (either targeted group mesh offer for an active group call, or incoming 1-on-1 call)
      if (payload.type === 'offer' && payload.sdp) {
        if (payload.callMode === 'group' || isGroupRoomId(payload.roomId || '')) {
          if (activeCallIdRef.current === payload.callId && fromUserId) {
            const roomId = payload.roomId || callRoomIdRef.current;
            const groupTitle = payload.groupName || callGroupNameRef.current || getRoomDisplayName(roomId, chatGroups);
            const pc = createPeerConnection({
              callId: payload.callId,
              peerKey: fromUserId,
              peerUserId: fromUserId,
              peerName: fromUserName,
              roomId,
              isGroup: true,
              groupName: groupTitle,
            });
            try {
              await pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
              await flushPendingIceCandidates(pc, payload.callId, fromUserId);
              const answer = await pc.createAnswer();
              await pc.setLocalDescription(answer);
              await sendRtcSignalToServer({
                type: 'answer',
                callId: payload.callId,
                roomId,
                callMode: 'group',
                groupName: groupTitle,
                targetUserId: fromUserId,
                targetName: fromUserName,
                sdp: answer,
              });
              await flushPendingIceCandidates(pc, payload.callId, fromUserId);
            } catch {
              // ignore stale offer
            }
          }
          return;
        }

        if (activeCallIdRef.current && activeCallIdRef.current !== payload.callId) {
          void sendRtcSignalToServer({
            type: 'decline',
            callId: payload.callId,
            roomId: payload.roomId || 'VIP Group',
            callMode: 'direct',
            targetName: fromUserName
          });
          return;
        }
        if (incomingCallRef.current?.callId === payload.callId) return;
        const nextIncoming: IncomingCallPayload = {
          callId: payload.callId,
          roomId: payload.roomId || 'VIP Group',
          callMode: 'direct',
          fromUserId,
          fromUserName,
          sdp: payload.sdp
        };
        incomingCallRef.current = nextIncoming;
        setIncomingCall(nextIncoming);
        return;
      }

      // 5. WebRTC Answer
      if (payload.type === 'answer' && payload.sdp) {
        if (activeCallIdRef.current !== payload.callId) return;
        const directFallbackEntry = peerConnectionsMapRef.current.get('__direct__');
        const targetEntry =
          (fromUserId ? peerConnectionsMapRef.current.get(fromUserId) : undefined) ||
          directFallbackEntry ||
          Array.from(peerConnectionsMapRef.current.values())[0];
        if (!targetEntry) return;
        if (fromUserId && targetEntry.peerId === '__direct__') {
          peerConnectionsMapRef.current.delete('__direct__');
          targetEntry.peerId = fromUserId;
          targetEntry.peerName = fromUserName;
          peerConnectionsMapRef.current.set(fromUserId, targetEntry);
        }
        try {
          if (callModeRef.current === 'direct' && fromUserName) {
            callTargetNameRef.current = fromUserName;
            setCallPartnerName(fromUserName);
          }
          await targetEntry.pc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
          await flushPendingIceCandidates(targetEntry.pc, payload.callId, fromUserId);
          setCallPeerOfflineHint(false);
          setCallStatus('connected');
          syncRemotePeersState();
        } catch {
          // Ignore stale answer
        }
        return;
      }

      // 6. WebRTC ICE Candidate
      if (payload.type === 'ice' && payload.candidate) {
        const directFallbackEntry = peerConnectionsMapRef.current.get('__direct__');
        const targetEntry =
          (fromUserId ? peerConnectionsMapRef.current.get(fromUserId) : undefined) ||
          (callModeRef.current === 'direct' ? directFallbackEntry || Array.from(peerConnectionsMapRef.current.values())[0] : undefined);
        if (targetEntry && activeCallIdRef.current === payload.callId && targetEntry.pc.remoteDescription) {
          await targetEntry.pc.addIceCandidate(new RTCIceCandidate(payload.candidate)).catch(() => {});
        } else {
          pendingIceCandidatesRef.current.push({
            callId: payload.callId,
            peerUserId: fromUserId || undefined,
            candidate: payload.candidate
          });
        }
        return;
      }

      // 7. Decline / Hangup (1-on-1)
      if (payload.type === 'decline') {
        pendingIceCandidatesRef.current = pendingIceCandidatesRef.current.filter(
          (item) => item.callId !== payload.callId
        );
        if (activeCallIdRef.current === payload.callId && callModeRef.current === 'direct') {
          showNotice(`${fromUserName} declined the video call.`);
          endVideoCall(false);
        }
        return;
      }

      if (payload.type === 'hangup') {
        pendingIceCandidatesRef.current = pendingIceCandidatesRef.current.filter(
          (item) => item.callId !== payload.callId
        );
        if (incomingCallRef.current?.callId === payload.callId) {
          incomingCallRef.current = null;
          setIncomingCall(null);
        }
        if (activeCallIdRef.current === payload.callId) {
          if (callModeRef.current === 'group' && fromUserId) {
            removePeerConnection(fromUserId);
          } else {
            showNotice(`${fromUserName} ended the video call.`);
            endVideoCall(false);
          }
        }
      }
    };
  }, [
    chatGroups,
    createPeerConnection,
    currentUser?.id,
    endVideoCall,
    flushPendingIceCandidates,
    removePeerConnection,
    sendRtcSignalToServer,
    syncRemotePeersState,
  ]);

  // Auto-answer incoming call if user tapped "Answer Call" directly from the home-screen push notification
  useEffect(() => {
    if (
      incomingCall &&
      !isInVideoCall &&
      pendingAutoAnswerCallIdRef.current &&
      pendingAutoAnswerCallIdRef.current === incomingCall.callId
    ) {
      pendingAutoAnswerCallIdRef.current = null;
      void acceptIncomingCall();
    }
  }, [incomingCall, isInVideoCall, acceptIncomingCall]);

  // Continuous audible phone ringtone + strong vibration while an incoming video call is ringing
  useEffect(() => {
    if (!incomingCall || isInVideoCall) {
      setCallRingtoneBlocked(false);
      return;
    }
    let cancelled = false;
    const activeOscs = new Set<OscillatorNode>();

    const triggerRingBurst = () => {
      if (cancelled) return;
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate([450, 200, 450, 200, 450]);
      }
      void playSingleRingtoneBurst(activeOscs);
    };

    triggerRingBurst();
    const ringInterval = window.setInterval(triggerRingBurst, 2100);
    return () => {
      cancelled = true;
      window.clearInterval(ringInterval);
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(0);
      }
      activeOscs.forEach((osc) => {
        try {
          osc.stop();
        } catch {
          // Already stopped
        }
      });
      activeOscs.clear();
    };
  }, [incomingCall, isInVideoCall, playSingleRingtoneBurst]);

  // Audible outgoing caller ringback tone while calling and waiting for peer to answer
  useEffect(() => {
    if (!isInVideoCall || callStatus !== 'calling') return;
    let cancelled = false;
    const activeOscs = new Set<OscillatorNode>();

    const playRingbackBurst = async () => {
      if (cancelled) return;
      try {
        const ctx = await ensureAudioContextReady();
        if (!ctx || cancelled) return;
        const now = ctx.currentTime + 0.02;
        const freqs = [440, 480];
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.11, now + 0.04);
        gain.gain.setValueAtTime(0.11, now + 0.88);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.96);
        gain.connect(ctx.destination);

        for (const freq of freqs) {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now);
          osc.connect(gain);
          activeOscs.add(osc);
          osc.onended = () => activeOscs.delete(osc);
          osc.start(now);
          osc.stop(now + 0.98);
        }
      } catch {
        // Ignore ringback errors
      }
    };

    void playRingbackBurst();
    const ringbackTimer = window.setInterval(() => {
      void playRingbackBurst();
    }, 2800);

    return () => {
      cancelled = true;
      window.clearInterval(ringbackTimer);
      activeOscs.forEach((osc) => {
        try {
          osc.stop();
        } catch {
          // Already stopped
        }
      });
      activeOscs.clear();
    };
  }, [isInVideoCall, callStatus, ensureAudioContextReady]);

  // Auto-dismiss live incoming message banner after 5s
  useEffect(() => {
    if (!liveMsgBanner) return;
    const t = window.setTimeout(() => setLiveMsgBanner(null), 5000);
    return () => window.clearTimeout(t);
  }, [liveMsgBanner]);

  // Auto-scroll active chat to bottom when new messages arrive
  const activeRoomMessageCount = messages.filter((m) =>
    messageBelongsToRoom(m, activeChat, currentUser?.name || '')
  ).length;
  useEffect(() => {
    if (activeTab === 'messages' && !highlightedMsgId && !msgSearchQuery.trim()) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [activeTab, activeChat, activeRoomMessageCount, highlightedMsgId, msgSearchQuery]);

  useEffect(() => {
    if (!highlightedMsgId || activeTab !== 'messages') return;
    const scrollTimer = window.setTimeout(() => {
      const el = document.getElementById(`chat-msg-${highlightedMsgId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 90);
    const clearTimer = window.setTimeout(() => {
      setHighlightedMsgId(null);
    }, 3500);
    return () => {
      window.clearTimeout(scrollTimer);
      window.clearTimeout(clearTimer);
    };
  }, [highlightedMsgId, activeTab, activeChat, activeChatMobileView]);

  const pendingSeenAckIdsRef = useRef<Set<string>>(new Set());
  const acknowledgedSeenIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    pendingSeenAckIdsRef.current.clear();
    acknowledgedSeenIdsRef.current.clear();
  }, [currentUser?.id]);

  const handleToggleReadReceipts = useCallback(async () => {
    if (isSavingReadReceipts) return;
    const prevValue = readReceiptsEnabled;
    const nextValue = !prevValue;

    setReadReceiptsEnabled(nextValue);
    setCurrentUser((prev) => (prev ? { ...prev, readReceiptsEnabled: nextValue } : prev));
    try {
      localStorage.setItem('choychat_read_receipts_v1', String(nextValue));
    } catch {
      // ignore storage errors
    }

    if (!currentUser) {
      showNotice(
        nextValue
          ? 'Read Receipts turned ON'
          : 'Read Receipts turned OFF — your read status is private'
      );
      return;
    }

    setIsSavingReadReceipts(true);
    try {
      const result = await apiFetch('/api/choy/privacy/read-receipts', {
        method: 'PUT',
        body: JSON.stringify({ enabled: nextValue }),
      });
      const confirmed =
        typeof result?.readReceiptsEnabled === 'boolean' ? result.readReceiptsEnabled : nextValue;
      setReadReceiptsEnabled(confirmed);
      setCurrentUser((prev) => (prev ? { ...prev, readReceiptsEnabled: confirmed } : prev));
      try {
        localStorage.setItem('choychat_read_receipts_v1', String(confirmed));
      } catch {
        // ignore storage errors
      }
      showNotice(
        confirmed
          ? 'Read Receipts ON — others can see when you open messages'
          : 'Read Receipts OFF — your read status is now private'
      );
    } catch {
      setReadReceiptsEnabled(prevValue);
      setCurrentUser((prev) => (prev ? { ...prev, readReceiptsEnabled: prevValue } : prev));
      try {
        localStorage.setItem('choychat_read_receipts_v1', String(prevValue));
      } catch {
        // ignore storage errors
      }
      showNotice('Could not update Read Receipts setting. Please try again.');
    } finally {
      setIsSavingReadReceipts(false);
    }
  }, [isSavingReadReceipts, readReceiptsEnabled, currentUser, apiFetch, showNotice]);

  const syncActiveRoomReadReceipts = useCallback(() => {
    if (!currentUser || !readReceiptsEnabled || activeTab !== 'messages') return;
    const room = activeChat.trim();
    if (!room) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    if (typeof window !== 'undefined' && window.innerWidth < 768 && !activeChatMobileView) return;

    const unseenIncoming = cloudMessages.filter((m) => {
      if (m.isMe || m.isLocalOnly || m.isQueuedOffline) return false;
      if (m.senderId === currentUser.id || m.senderId === 'system') return false;
      if (!messageBelongsToRoom(m, room, currentUser.name)) return false;
      if (pendingSeenAckIdsRef.current.has(m.id) || acknowledgedSeenIdsRef.current.has(m.id)) {
        return false;
      }
      return !(m.seenBy || []).some((entry) => entry.userId === currentUser.id);
    });

    if (unseenIncoming.length === 0) return;

    const unseenIdSet = new Set(unseenIncoming.map((m) => m.id));
    unseenIdSet.forEach((id) => pendingSeenAckIdsRef.current.add(id));
    const seenAtIso = new Date().toISOString();

    setCloudMessages((prev) =>
      prev.map((m) => {
        if (!unseenIdSet.has(m.id)) return m;
        const existing = m.seenBy || [];
        if (existing.some((entry) => entry.userId === currentUser.id)) return m;
        return {
          ...m,
          seenBy: [
            ...existing,
            { userId: currentUser.id, userName: currentUser.name, seenAt: seenAtIso },
          ],
        };
      })
    );

    void apiFetch('/api/choy/messages/seen', {
      method: 'POST',
      body: JSON.stringify({ roomId: room }),
    })
      .then((res) => {
        if (res?.ok && !res?.skippedByPrivacy) {
          unseenIdSet.forEach((id) => acknowledgedSeenIdsRef.current.add(id));
        }
      })
      .catch(() => {
        // Retry automatically on next focus, room switch, or sync
      })
      .finally(() => {
        unseenIdSet.forEach((id) => pendingSeenAckIdsRef.current.delete(id));
      });
  }, [
    activeTab,
    activeChat,
    activeChatMobileView,
    cloudMessages,
    currentUser,
    readReceiptsEnabled,
    apiFetch,
  ]);

  useEffect(() => {
    syncActiveRoomReadReceipts();
  }, [syncActiveRoomReadReceipts]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState !== 'hidden') {
        syncActiveRoomReadReceipts();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);
    window.addEventListener('resize', handleVisibilityOrFocus);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('resize', handleVisibilityOrFocus);
    };
  }, [syncActiveRoomReadReceipts]);

  const jumpToSearchResultMessage = useCallback(
    (m: Message) => {
      const targetRoom = getMessageRoomTargetId(m, currentUser?.name || '');
      setActiveChat(targetRoom);
      setActiveChatMobileView(true);
      setMsgSearchScope('room');
      setMsgSearchQuery('');
      setHighlightedMsgId(m.id);
      markRoomSeen(targetRoom);
    },
    [currentUser, markRoomSeen]
  );

  // Bind live local MediaStream whenever the Video Call modal mounts/updates
  useEffect(() => {
    if (!isInVideoCall) return;
    if (localVideoRef.current && localStreamRef.current) {
      if (localVideoRef.current.srcObject !== localStreamRef.current) {
        localVideoRef.current.srcObject = localStreamRef.current;
      }
      localVideoRef.current.play().catch(() => {});
    }
  }, [isInVideoCall, remotePeers.length, callStatus]);

  // Live call duration timer
  useEffect(() => {
    if (!isInVideoCall || callStatus !== 'connected') return;
    const timer = window.setInterval(() => {
      setCallElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isInVideoCall, callStatus]);

  // Live network signal strength & WebRTC connection quality monitor
  useEffect(() => {
    if (!isInVideoCall) {
      setCallNetworkQuality({
        level: 'checking',
        bars: 0,
        rttMs: null,
        packetLossPct: null,
        source: 'browser',
      });
      return;
    }

    let prevPacketsLost = 0;
    let prevPacketsReceived = 0;
    let hasPrevSample = false;

    const getBrowserConnectionInfo = (): { effectiveType?: string; rtt?: number } => {
      const nav = navigator as Navigator & {
        connection?: { effectiveType?: string; rtt?: number };
        mozConnection?: { effectiveType?: string; rtt?: number };
        webkitConnection?: { effectiveType?: string; rtt?: number };
      };
      const conn = nav.connection || nav.mozConnection || nav.webkitConnection;
      return {
        effectiveType: typeof conn?.effectiveType === 'string' ? conn.effectiveType : undefined,
        rtt: typeof conn?.rtt === 'number' && Number.isFinite(conn.rtt) && conn.rtt > 0 ? conn.rtt : undefined,
      };
    };

    const classifyFromMetrics = (
      rttMs: number | null,
      lossPct: number | null,
      effectiveType?: string
    ): { level: CallNetworkQuality['level']; bars: CallNetworkQuality['bars'] } => {
      const loss = lossPct ?? 0;
      if (rttMs !== null) {
        if (rttMs <= 120 && loss < 1.5) return { level: 'excellent', bars: 4 };
        if (rttMs <= 260 && loss < 4) return { level: 'good', bars: 3 };
        if (rttMs <= 450 && loss < 9) return { level: 'fair', bars: 2 };
        return { level: 'poor', bars: 1 };
      }
      if (effectiveType === '4g') return { level: 'excellent', bars: 4 };
      if (effectiveType === '3g') return { level: 'fair', bars: 2 };
      if (effectiveType === '2g' || effectiveType === 'slow-2g') return { level: 'poor', bars: 1 };
      return { level: 'checking', bars: 0 };
    };

    const sampleQuality = async () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setCallNetworkQuality({
          level: 'offline',
          bars: 0,
          rttMs: null,
          packetLossPct: null,
          source: 'offline',
        });
        return;
      }

      const browserInfo = getBrowserConnectionInfo();
      const activeConnections = Array.from(peerConnectionsMapRef.current.values()).map((e) => e.pc);

      if (activeConnections.length > 0 && callStatus === 'connected') {
        try {
          let rttSum = 0;
          let rttCount = 0;
          let totalLost = 0;
          let totalReceived = 0;
          let foundInbound = false;

          for (const pc of activeConnections) {
            if (typeof pc.getStats !== 'function') continue;
            const stats = await pc.getStats();
            let peerRtt: number | null = null;
            stats.forEach((report) => {
              if (
                report.type === 'candidate-pair' &&
                report.state === 'succeeded' &&
                (report.nominated || peerRtt === null) &&
                typeof report.currentRoundTripTime === 'number' &&
                Number.isFinite(report.currentRoundTripTime)
              ) {
                peerRtt = Math.round(report.currentRoundTripTime * 1000);
              }
              if (report.type === 'inbound-rtp' && (report.kind === 'video' || report.kind === 'audio')) {
                foundInbound = true;
                if (typeof report.packetsLost === 'number') totalLost += Math.max(0, report.packetsLost);
                if (typeof report.packetsReceived === 'number') totalReceived += Math.max(0, report.packetsReceived);
              }
            });
            if (peerRtt !== null) {
              rttSum += peerRtt;
              rttCount += 1;
            }
          }

          const rttMs = rttCount > 0 ? Math.round(rttSum / rttCount) : null;
          let lossPct: number | null = null;
          if (foundInbound) {
            if (hasPrevSample) {
              const deltaLost = Math.max(0, totalLost - prevPacketsLost);
              const deltaRecv = Math.max(0, totalReceived - prevPacketsReceived);
              const deltaTotal = deltaLost + deltaRecv;
              lossPct = deltaTotal > 0 ? (deltaLost / deltaTotal) * 100 : 0;
            } else if (totalLost + totalReceived > 0) {
              lossPct = (totalLost / (totalLost + totalReceived)) * 100;
            }
            prevPacketsLost = totalLost;
            prevPacketsReceived = totalReceived;
            hasPrevSample = true;
          }

          if (rttMs !== null || lossPct !== null) {
            const effectiveRtt = rttMs ?? browserInfo.rtt ?? null;
            const { level, bars } = classifyFromMetrics(effectiveRtt, lossPct, browserInfo.effectiveType);
            setCallNetworkQuality({
              level,
              bars,
              rttMs: effectiveRtt,
              packetLossPct: lossPct,
              source: 'webrtc',
              effectiveType: browserInfo.effectiveType,
            });
            return;
          }
        } catch {
          // Fall back to browser connection estimate
        }
      }

      const fallbackRtt = browserInfo.rtt ?? null;
      const { level, bars } = classifyFromMetrics(fallbackRtt, null, browserInfo.effectiveType);
      setCallNetworkQuality({
        level,
        bars,
        rttMs: fallbackRtt,
        packetLossPct: null,
        source: 'browser',
        effectiveType: browserInfo.effectiveType,
      });
    };

    void sampleQuality();
    const interval = window.setInterval(() => {
      void sampleQuality();
    }, 2000);
    const onOffline = () => {
      setCallNetworkQuality({
        level: 'offline',
        bars: 0,
        rttMs: null,
        packetLossPct: null,
        source: 'offline',
      });
    };
    const onOnline = () => {
      void sampleQuality();
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, [isInVideoCall, callStatus]);

  // Stop media tracks cleanly on unmount
  useEffect(() => {
    return () => {
      cleanupVideoCallResources();
    };
  }, [cleanupVideoCallResources]);

  // Photo Editor Canvas Loader (preserves aspect ratio, white backdrop, and safe CORS fallback)
  useEffect(() => {
    if (!isPhotoEditorOpen || !msgMediaUrl || !canvasRef.current) return;
    let cancelled = false;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const drawLoadedImg = (loadedImg: HTMLImageElement) => {
      if (cancelled) return;
      const w = loadedImg.naturalWidth || loadedImg.width || 1;
      const h = loadedImg.naturalHeight || loadedImg.height || 1;
      const maxDim = 900;
      const scale = Math.min(1, maxDim / Math.max(w, h));
      canvas.width = Math.max(1, Math.round(w * scale));
      canvas.height = Math.max(1, Math.round(h * scale));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(loadedImg, 0, 0, canvas.width, canvas.height);
      setEditorUndoStack([]);
    };

    const loadImg = (srcToLoad: string, useCors: boolean, onFail?: () => void) => {
      const img = new Image();
      if (useCors) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => drawLoadedImg(img);
      img.onerror = () => onFail?.();
      img.src = srcToLoad;
    };

    const isInlineOrSameOrigin =
      msgMediaUrl.startsWith('data:') ||
      msgMediaUrl.startsWith('blob:') ||
      msgMediaUrl.startsWith('/');

    if (isInlineOrSameOrigin) {
      loadImg(msgMediaUrl, false);
    } else {
      const proxyUrl = resolveR2ImageProxyUrl(msgMediaUrl);
      loadImg(msgMediaUrl, true, () => {
        if (cancelled) return;
        if (proxyUrl) {
          loadImg(proxyUrl, false, () => {
            if (!cancelled) loadImg(msgMediaUrl, false);
          });
        } else {
          loadImg(msgMediaUrl, false);
        }
      });
    }

    return () => {
      cancelled = true;
    };
  }, [isPhotoEditorOpen, msgMediaUrl]);

  const handleFirstRunAdminSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/auth/setup-admin', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: authName.trim() || 'Choy Admin',
          phone: authPhone.trim(),
          pin: authPin.trim()
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Admin setup failed');
      setNeedsAdminSetup(false);
      setAuthToken(data.token);
      setCurrentUser(data.user);
      setAuthPin('');
      setActiveTab('feed');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Admin setup failed');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const requestRequiredAppPermissions = useCallback(async () => {
    setIsRequestingPermissions(true);
    let camStatus: 'prompt' | 'granted' | 'denied' = 'prompt';
    let musicStatus: 'prompt' | 'granted' | 'denied' = 'prompt';
    let locStatus: 'prompt' | 'granted' | 'denied' = 'prompt';

    // 1. Unlock Audio / Music Playback Context
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        if (!soundCtxRef.current) {
          soundCtxRef.current = new AudioCtx();
        }
        if (soundCtxRef.current.state === 'suspended') {
          await soundCtxRef.current.resume().catch(() => {});
        }
      }
    } catch {
      // ignore audio context init errors
    }

    // 2. Request Camera & Music/Audio (Microphone) permissions together first
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        stream.getTracks().forEach((t) => t.stop());
        camStatus = 'granted';
        musicStatus = 'granted';
      } catch {
        // Probe camera and music/audio individually to accurately detect each permission
        try {
          const vStream = await navigator.mediaDevices.getUserMedia({ video: true });
          vStream.getTracks().forEach((t) => t.stop());
          camStatus = 'granted';
        } catch (vErr) {
          const vName = vErr instanceof DOMException ? vErr.name : '';
          camStatus = vName === 'NotAllowedError' || vName === 'PermissionDeniedError' ? 'denied' : 'granted';
        }
        try {
          const aStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          aStream.getTracks().forEach((t) => t.stop());
          musicStatus = 'granted';
        } catch (aErr) {
          const aName = aErr instanceof DOMException ? aErr.name : '';
          musicStatus = aName === 'NotAllowedError' || aName === 'PermissionDeniedError' ? 'denied' : 'granted';
        }
      }
    } else {
      camStatus = 'granted';
      musicStatus = 'granted';
    }

    // 3. Request Location (GPS) permission
    if (typeof navigator !== 'undefined' && 'geolocation' in navigator) {
      locStatus = await new Promise<'prompt' | 'granted' | 'denied'>((resolve) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            initialGpsRef.current = {
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              accuracy: pos.coords.accuracy,
            };
            resolve('granted');
          },
          async (err) => {
            if (err.code === err.PERMISSION_DENIED) {
              resolve('denied');
            } else {
              try {
                if (navigator.permissions?.query) {
                  const p = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
                  if (p.state === 'granted') {
                    resolve('granted');
                    return;
                  }
                  if (p.state === 'denied') {
                    resolve('denied');
                    return;
                  }
                }
              } catch {
                // ignore permissions query unsupported errors
              }
              resolve(err.code === err.POSITION_UNAVAILABLE ? 'granted' : 'prompt');
            }
          },
          { enableHighAccuracy: false, timeout: 4000, maximumAge: 120000 }
        );
      });
    } else {
      locStatus = 'granted';
    }

    const result = { camera: camStatus, music: musicStatus, location: locStatus };
    setAppPermissions(result);
    setIsRequestingPermissions(false);
    return result;
  }, []);

  useEffect(() => {
    if (!currentUser?.id) {
      setShowDashboardPermissionModal(false);
      setPermAttemptedOnce(false);
      return;
    }
    const storageKey = `choychat_perm_prompt_v1_${currentUser.id}`;
    try {
      if (localStorage.getItem(storageKey) === 'done') {
        setShowDashboardPermissionModal(false);
        return;
      }
    } catch {
      // ignore localStorage read errors
    }

    let cancelled = false;
    (async () => {
      try {
        if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
          const [cam, mic, geo] = await Promise.all([
            navigator.permissions.query({ name: 'camera' as PermissionName }).catch(() => null),
            navigator.permissions.query({ name: 'microphone' as PermissionName }).catch(() => null),
            navigator.permissions.query({ name: 'geolocation' as PermissionName }).catch(() => null),
          ]);
          if (cancelled) return;
          const camState = cam?.state === 'granted' ? 'granted' : cam?.state === 'denied' ? 'denied' : 'prompt';
          const micState = mic?.state === 'granted' ? 'granted' : mic?.state === 'denied' ? 'denied' : 'prompt';
          const geoState = geo?.state === 'granted' ? 'granted' : geo?.state === 'denied' ? 'denied' : 'prompt';
          setAppPermissions({ camera: camState, music: micState, location: geoState });
          if (camState === 'granted' && micState === 'granted' && geoState === 'granted') {
            try {
              localStorage.setItem(storageKey, 'done');
            } catch {
              // ignore storage errors
            }
            setShowDashboardPermissionModal(false);
            return;
          }
        }
      } catch {
        // ignore unsupported browser permission queries
      }
      if (!cancelled) {
        setPermAttemptedOnce(false);
        setShowDashboardPermissionModal(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [currentUser?.id]);

  // Fetch unclaimed Achievement count on sign-in so sidebar counter stays live
  useEffect(() => {
    if (!currentUser?.id) {
      setUnclaimedAchievementsCount(0);
      return;
    }
    let cancelled = false;
    const headers: Record<string, string> = { 'X-Requested-With': 'XMLHttpRequest' };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;
    fetch('/api/choy/achievements/state', { credentials: 'include', headers })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data && typeof data.unclaimedCount === 'number') {
          setUnclaimedAchievementsCount(data.unclaimedCount);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [currentUser?.id, authToken]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setAuthSubmitting(true);
    try {
      const deviceId = getOrCreateClientDeviceId();
      const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const body =
        authMode === 'register'
          ? { name: authName.trim(), phone: authPhone.trim(), pin: authPin.trim(), deviceId }
          : { phone: authPhone.trim(), pin: authPin.trim(), deviceId };
      const res = await fetch(endpoint, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Choy-Device-Id': deviceId,
        },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Authentication failed');
      setAuthToken(data.token);
      setCurrentUser(data.user);
      setAuthPin('');
      setActiveTab(data.user?.role === 'admin' ? 'admin_dashboard' : 'feed');
      void playWelcomeToChoyChatVoice(data.token);
      if (initialGpsRef.current && data.token) {
        fetch('/api/choy/gps/ping', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${data.token}`,
          },
          body: JSON.stringify(initialGpsRef.current),
        }).catch(() => {});
      }
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleCustomerRegister = async (payload: CustomerRegistrationPayload) => {
    setLoginError('');
    setAuthSubmitting(true);
    try {
      const deviceId = payload.deviceId || getOrCreateClientDeviceId();
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          'X-Choy-Device-Id': deviceId,
        },
        body: JSON.stringify({ ...payload, deviceId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Customer registration failed');
      clearPendingReferralCode();
      setAuthToken(data.token);
      setCurrentUser(data.user);
      setAuthPin('');
      setActiveTab(data.user?.role === 'admin' ? 'admin_dashboard' : 'feed');
      void playWelcomeToChoyChatVoice(data.token);
      if (initialGpsRef.current && data.token) {
        fetch('/api/choy/gps/ping', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${data.token}`,
          },
          body: JSON.stringify(initialGpsRef.current),
        }).catch(() => {});
      }
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Customer registration failed');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = () => {
    const logoutUid = currentUser?.id;
    fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
    setAuthToken(null);
    setCurrentUser(null);
    setPosts([]);
    setCloudMessages([]);
    setLocalMessages([]);
    setUsersList([]);
    setKnowledgeBase([]);
    setLedgerRows([]);
    setLeaderboard([]);
    setBlockedUsers([]);
    setProfileNotes({});
    setMyAppRating(null);
    setRatingDismissedForSession(false);
    setSessionMinutesElapsed(0);
    setShowStarRatingModal(false);
    setShowProfileNoteModal(false);
    try {
      window.localStorage.removeItem(NAV_PERSIST_KEY);
      if (logoutUid) {
        window.sessionStorage.removeItem(`choychat_login_ts_${logoutUid}`);
      }
    } catch {
      // ignore
    }
    setActiveTab('feed');
    checkAuthStatus();
  };

  const handleToggleBlockUser = async (targetName: string) => {
    const trimmed = targetName.slice(0, 80);
    const isBlocked = blockedUsers.includes(trimmed);
    const next = isBlocked ? blockedUsers.filter((n) => n !== trimmed) : [...blockedUsers, trimmed].slice(0, 100);
    setBlockedUsers(next);
    try {
      await apiFetch('/api/choy/blocked-users', {
        method: 'PUT',
        body: JSON.stringify({ blockedUsers: next })
      });
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to update blocked users');
    }
  };

  const isImageFile = (file: File) =>
    file.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(file.name || '');

  const isVideoFile = (file: File) =>
    file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogv|3gp|mkv)$/i.test(file.name || '');

  const isAudioFile = (file: File) =>
    file.type.startsWith('audio/') || /\.(mp3|wav|ogg|webm|m4a|aac|flac)$/i.test(file.name || '');

  const readFileAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.onload = () => resolve(String(reader.result || ''));
      reader.readAsDataURL(file);
    });

  const dataUrlToBlob = (dataUrl: string, fallbackMime = 'image/jpeg'): Blob | null => {
    try {
      const commaIdx = dataUrl.indexOf(',');
      if (commaIdx === -1) return null;
      const header = dataUrl.slice(0, commaIdx);
      const base64 = dataUrl.slice(commaIdx + 1);
      const mimeMatch = header.match(/^data:([^;]+)/i);
      const mime = mimeMatch?.[1]?.toLowerCase() || fallbackMime;
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new Blob([bytes], { type: mime });
    } catch {
      return null;
    }
  };

  const isCanvasSolidBlack = (ctx: CanvasRenderingContext2D, width: number, height: number): boolean => {
    try {
      const steps = 7;
      for (let gy = 0; gy < steps; gy++) {
        const y = Math.min(height - 1, Math.max(0, Math.floor(((gy + 0.5) * height) / steps)));
        for (let gx = 0; gx < steps; gx++) {
          const x = Math.min(width - 1, Math.max(0, Math.floor(((gx + 0.5) * width) / steps)));
          const px = ctx.getImageData(x, y, 1, 1).data;
          if (px[0] > 0 || px[1] > 0 || px[2] > 0) {
            return false;
          }
        }
      }
      return true;
    } catch {
      return false;
    }
  };

  const compressImageWithOptions = async (
    file: File,
    opts: { initialMaxDim: number; initialQuality: number; targetDataUrlLength: number; minQuality: number; maxFallbackRawLength: number }
  ): Promise<{ blob: Blob; dataUrl: string }> => {
    const fallbackToRaw = async () => {
      const rawDataUrl = await readFileAsDataUrl(file);
      if (rawDataUrl.startsWith('data:image/') && rawDataUrl.length <= opts.maxFallbackRawLength) {
        return { blob: file, dataUrl: rawDataUrl };
      }
      throw new Error('Unsupported or corrupted image file. Please try JPG, PNG, or WebP.');
    };

    // Prefer createImageBitmap (native EXIF orientation + low mobile RAM) then ObjectURL + img.decode()
    let bitmap: ImageBitmap | null = null;
    let imgEl: HTMLImageElement | null = null;
    let objectUrl: string | null = null;

    try {
      if (typeof createImageBitmap === 'function') {
        try {
          bitmap = await createImageBitmap(file);
        } catch {
          bitmap = null;
        }
      }

      if (!bitmap) {
        objectUrl = URL.createObjectURL(file);
        imgEl = await new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.onload = async () => {
            try {
              if (typeof img.decode === 'function') {
                await img.decode().catch(() => {});
              }
            } catch {
              // ignore decode errors if image already loaded
            }
            resolve(img);
          };
          img.onerror = () => reject(new Error('Image load failed'));
          img.src = objectUrl!;
        });
      }

      const source = bitmap || imgEl;
      const srcWidth = bitmap ? bitmap.width : imgEl?.naturalWidth || imgEl?.width || 0;
      const srcHeight = bitmap ? bitmap.height : imgEl?.naturalHeight || imgEl?.height || 0;
      if (!source || srcWidth <= 0 || srcHeight <= 0) {
        return await fallbackToRaw();
      }

      let maxDim = opts.initialMaxDim;
      let quality = opts.initialQuality;
      let dataUrl = '';
      let finalCanvas: HTMLCanvasElement | null = null;
      let finalCtx: CanvasRenderingContext2D | null = null;

      for (let attempt = 0; attempt < 4; attempt++) {
        let width = srcWidth;
        let height = srcHeight;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.max(1, Math.round((height * maxDim) / width));
            width = maxDim;
          } else {
            width = Math.max(1, Math.round((width * maxDim) / height));
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d', { alpha: false }) || canvas.getContext('2d');
        if (!ctx) {
          return await fallbackToRaw();
        }
        // Always paint solid white before drawing so transparent PNG/WebP images never turn black in JPEG
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(source, 0, 0, width, height);

        dataUrl = canvas.toDataURL('image/jpeg', quality);
        finalCanvas = canvas;
        finalCtx = ctx;
        if (dataUrl.length <= opts.targetDataUrlLength) break;
        maxDim = Math.round(maxDim * 0.72);
        quality = Math.max(opts.minQuality, quality - 0.12);
      }

      if (!finalCanvas || !finalCtx || !dataUrl.startsWith('data:image/')) {
        return await fallbackToRaw();
      }

      // Guard against silent mobile GPU black-frame canvas failures
      if (isCanvasSolidBlack(finalCtx, finalCanvas.width, finalCanvas.height)) {
        const rawDataUrl = await readFileAsDataUrl(file).catch(() => '');
        if (rawDataUrl.startsWith('data:image/') && rawDataUrl.length <= opts.maxFallbackRawLength) {
          return { blob: file, dataUrl: rawDataUrl };
        }
      }

      const blob = await new Promise<Blob | null>((resolve) => {
        finalCanvas!.toBlob((b) => resolve(b), 'image/jpeg', quality);
      });
      const safeBlob = blob || dataUrlToBlob(dataUrl, 'image/jpeg') || file;
      return { blob: safeBlob, dataUrl };
    } catch {
      return await fallbackToRaw();
    } finally {
      if (bitmap && typeof bitmap.close === 'function') {
        try {
          bitmap.close();
        } catch {
          // ignore
        }
      }
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    }
  };

  const compressImageToBlob = (file: File): Promise<{ blob: Blob; dataUrl: string }> =>
    compressImageWithOptions(file, {
      initialMaxDim: 1280,
      initialQuality: 0.84,
      targetDataUrlLength: 1_200_000,
      minQuality: 0.52,
      maxFallbackRawLength: 2_800_000,
    });

  const inferUploadMimeType = (blob: Blob): string => {
    const raw = (blob.type || '').trim().toLowerCase();
    if (raw && raw !== 'application/octet-stream') return raw;
    const fileName = blob instanceof File ? (blob.name || '').toLowerCase() : '';
    if (fileName.endsWith('.mp4') || fileName.endsWith('.m4v')) return 'video/mp4';
    if (fileName.endsWith('.webm')) return 'video/webm';
    if (fileName.endsWith('.mov')) return 'video/quicktime';
    if (fileName.endsWith('.3gp')) return 'video/3gpp';
    if (fileName.endsWith('.mkv')) return 'video/x-matroska';
    if (fileName.endsWith('.ogv')) return 'video/ogg';
    if (fileName.endsWith('.jpg') || fileName.endsWith('.jpeg')) return 'image/jpeg';
    if (fileName.endsWith('.png')) return 'image/png';
    if (fileName.endsWith('.webp')) return 'image/webp';
    if (fileName.endsWith('.gif')) return 'image/gif';
    if (fileName.endsWith('.mp3')) return 'audio/mpeg';
    if (fileName.endsWith('.m4a')) return 'audio/mp4';
    if (fileName.endsWith('.ogg')) return 'audio/ogg';
    if (fileName.endsWith('.wav')) return 'audio/wav';
    if (fileName.endsWith('.aac')) return 'audio/aac';
    return 'application/octet-stream';
  };

  const uploadMediaToCloud = async (
    blob: Blob,
    folder: 'posts' | 'messages' | 'voice' | 'avatars'
  ): Promise<{ url: string; mediaType: 'image' | 'video' | 'audio'; provider?: 'r2' | 'supabase' | 'local' } | null> => {
    const headers: Record<string, string> = {
      'Content-Type': inferUploadMimeType(blob),
      'X-Media-Folder': folder,
      'X-Requested-With': 'XMLHttpRequest',
    };
    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }
    const res = await fetch('/api/media/upload', {
      method: 'POST',
      credentials: 'include',
      headers,
      body: blob,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Upload failed (${res.status})`);
    }
    if (data.uploaded && typeof data.url === 'string') {
      const provider =
        data.provider === 'r2' || data.provider === 'supabase' || data.provider === 'local'
          ? (data.provider as 'r2' | 'supabase' | 'local')
          : undefined;
      return {
        url: data.url,
        mediaType: (data.mediaType as 'image' | 'video' | 'audio') || 'image',
        provider,
      };
    }
    return null;
  };

  const tryUploadMediaToCloud = async (
    blob: Blob,
    folder: 'posts' | 'messages' | 'voice' | 'avatars'
  ): Promise<{ url: string; mediaType: 'image' | 'video' | 'audio'; provider?: 'r2' | 'supabase' | 'local' } | null> => {
    try {
      return await uploadMediaToCloud(blob, folder);
    } catch {
      return null;
    }
  };

  const compressAvatarToBlob = (file: File): Promise<{ blob: Blob; dataUrl: string }> =>
    compressImageWithOptions(file, {
      initialMaxDim: 512,
      initialQuality: 0.85,
      targetDataUrlLength: 240_000,
      minQuality: 0.55,
      maxFallbackRawLength: 800_000,
    });

  const applyLocalAvatarUpdate = (nextAvatar: string | undefined) => {
    if (!currentUser) return;
    const myId = currentUser.id;
    const myLower = currentUser.name.trim().toLowerCase();
    const resolvedDisplay = nextAvatar || BLANK_USER_AVATAR;

    setCurrentUser((prev) => (prev ? { ...prev, avatar: nextAvatar } : prev));
    setUsersList((prev) =>
      prev.map((u) =>
        u.id === myId || u.name.trim().toLowerCase() === myLower ? { ...u, avatar: nextAvatar } : u
      )
    );
    setPosts((prev) =>
      prev.map((p) =>
        p.authorId === myId || p.author.name.trim().toLowerCase() === myLower
          ? { ...p, author: { ...p.author, avatar: resolvedDisplay } }
          : p
      )
    );
    setSelectedProfileUser((prev) =>
      prev && prev.isSelf ? { ...prev, avatar: resolvedDisplay } : prev
    );
  };

  const handleProfileAvatarSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !currentUser) return;
    if (!isImageFile(file)) {
      showNotice('Please choose an image file (JPG, PNG, or WebP) for your profile picture.');
      return;
    }
    setIsUpdatingAvatar(true);
    try {
      const { blob, dataUrl } = await compressAvatarToBlob(file);
      const cloud = await tryUploadMediaToCloud(blob, 'avatars');
      const finalUrl = cloud ? cloud.url : dataUrl;
      const resp = (await apiFetch('/api/auth/avatar', {
        method: 'POST',
        body: JSON.stringify({ avatarUrl: finalUrl }),
      })) as { ok?: boolean; avatar?: string | null };
      const savedAvatar = typeof resp.avatar === 'string' && resp.avatar.trim() ? resp.avatar.trim() : finalUrl;
      applyLocalAvatarUpdate(savedAvatar);
      showNotice('Profile picture updated!');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to update profile picture');
    } finally {
      setIsUpdatingAvatar(false);
    }
  };

  const handleRemoveProfileAvatar = async () => {
    if (!currentUser || isUpdatingAvatar) return;
    setIsUpdatingAvatar(true);
    try {
      await apiFetch('/api/auth/avatar', {
        method: 'POST',
        body: JSON.stringify({ avatarUrl: null }),
      });
      applyLocalAvatarUpdate(undefined);
      showNotice('Profile picture reset to default.');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to reset profile picture');
    } finally {
      setIsUpdatingAvatar(false);
    }
  };

  const openNameEditor = () => {
    if (!currentUser) return;
    setNameDraft(currentUser.name);
    setNameEditError('');
    setIsEditingName(true);
  };

  const cancelNameEditor = () => {
    setIsEditingName(false);
    setNameEditError('');
    setNameDraft('');
  };

  const handleSaveProfileName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || isUpdatingName) return;
    const cleanName = nameDraft.replace(/\s+/g, ' ').trim();
    if (cleanName.length < 2 || cleanName.length > 60) {
      setNameEditError('Name must be between 2 and 60 characters.');
      return;
    }
    if (cleanName === currentUser.name.trim()) {
      cancelNameEditor();
      return;
    }

    setIsUpdatingName(true);
    setNameEditError('');
    try {
      const resp = (await apiFetch('/api/auth/name', {
        method: 'POST',
        body: JSON.stringify({ name: cleanName }),
      })) as { ok?: boolean; name?: string; previousName?: string };

      const savedName = typeof resp.name === 'string' && resp.name.trim() ? resp.name.trim() : cleanName;
      const previousName =
        typeof resp.previousName === 'string' && resp.previousName.trim()
          ? resp.previousName.trim()
          : currentUser.name;
      const prevLower = previousName.trim().toLowerCase();
      const myId = currentUser.id;
      const nextHandle = `@${savedName.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 18) || 'member'}`;

      setCurrentUser((prev) => (prev ? { ...prev, name: savedName } : prev));
      setUsersList((prev) =>
        prev.map((u) =>
          u.id === myId || u.name.trim().toLowerCase() === prevLower ? { ...u, name: savedName } : u
        )
      );
      setPosts((prev) =>
        prev.map((p) =>
          p.authorId === myId || p.author.name.trim().toLowerCase() === prevLower
            ? { ...p, author: { ...p.author, name: savedName, handle: nextHandle } }
            : p
        )
      );
      const renameMsgList = (prev: Message[]) =>
        prev.map((m) => ({
          ...m,
          sender: m.senderId === myId || m.sender.trim().toLowerCase() === prevLower ? savedName : m.sender,
          receiver:
            prevLower !== 'vip group' && m.receiver.trim().toLowerCase() === prevLower
              ? savedName
              : m.receiver,
        }));
      setCloudMessages(renameMsgList);
      setLocalMessages(renameMsgList);
      setSelectedProfileUser((prev) => (prev && prev.isSelf ? { ...prev, name: savedName } : prev));
      setIsEditingName(false);
      setNameDraft('');
      showNotice(`Name changed to ${savedName}!`);
    } catch (err) {
      setNameEditError(err instanceof Error ? err.message : 'Failed to change name');
    } finally {
      setIsUpdatingName(false);
    }
  };

  const handleUserDashboardAction = useCallback(
    async (payload: Record<string, unknown>): Promise<boolean> => {
      if (!currentUser || isUserDashboardBusy) return false;
      setIsUserDashboardBusy(true);
      setUserDashboardError('');
      setUserDashboardNotice('');
      try {
        const res = (await apiFetch('/api/choy/user-dashboard/action', {
          method: 'POST',
          body: JSON.stringify(payload),
        })) as { ok?: boolean; userDashboard?: UserDashboardData; receipt?: TransactionReceiptData };
        if (res.userDashboard) {
          setUserDashboardData(res.userDashboard);
          setUserDashboardMeta((prev) => ({
            ...prev,
            [currentUser.id]: {
              publicShowName: res.userDashboard!.publicShowName,
              choyProActive: res.userDashboard!.choyProActive,
              subscriptionPlan: res.userDashboard!.subscriptionPlan,
              subscriptionStatus: res.userDashboard!.subscriptionStatus,
            },
          }));
        }
        if (res.receipt) {
          setActiveTransactionReceipt(res.receipt);
        }
        void fetchServerNotifications();
        const act = String(payload.action || '');
        if (act === 'toggle_public_name') setUserDashboardNotice('Public Show visibility updated.');
        else if (act === 'wallet_topup') setUserDashboardNotice('Wallet cash-in completed!');
        else if (act === 'wallet_withdraw') setUserDashboardNotice('Wallet cash-out recorded!');
        else if (act === 'wallet_transfer') setUserDashboardNotice('Transfer completed successfully!');
        else if (act === 'choy_wallet_convert') setUserDashboardNotice('Converted to CHOY Coins!');
        else if (act === 'choy_wallet_redeem') setUserDashboardNotice('CHOY Coins redeemed successfully!');
        else if (act === 'activate_choy_pro') setUserDashboardNotice('Choy Pro is now active!');
        else if (act === 'update_subscription') setUserDashboardNotice('Subscription plan updated!');
        else if (act === 'accept_rules') setUserDashboardNotice('Community Rules accepted!');
        else if (act === 'sign_acknowledgment') setUserDashboardNotice('Acknowledgment signed & saved!');
        else if (act === 'claim_daily_checkin') setUserDashboardNotice('Daily check-in claimed & symbol revealed!');
        else if (act === 'claim_mystery_bonus') setUserDashboardNotice('7-Day Mystery Code Bonus (+500 CHOY) claimed!');
        else if (act === 'claim_profile_reward') setUserDashboardNotice('Profile reward (+75 CHOY) claimed!');
        else if (act === 'claim_level_pass') setUserDashboardNotice('Level Pass reward claimed!');
        else if (act === 'first_food_order') setUserDashboardNotice('First Food Order (+250 CHOY) claimed!');
        else if (act === 'first_invest') setUserDashboardNotice('First Investment (+350 CHOY) claimed!');
        else if (act === 'first_loan') setUserDashboardNotice('First Loan (+200 CHOY) claimed!');
        else if (act === 'first_add_music') setUserDashboardNotice('First Add Music (+20 CHOY) claimed!');
        setTimeout(() => setUserDashboardNotice(''), 3500);
        return true;
      } catch (err) {
        setUserDashboardError(err instanceof Error ? err.message : 'Action failed');
        return false;
      } finally {
        setIsUserDashboardBusy(false);
      }
    },
    [currentUser, isUserDashboardBusy, apiFetch, fetchServerNotifications]
  );

  // Direct Stripe Subscription Checkout return verifier
  const handledStripeSubReturnRef = useRef(false);
  useEffect(() => {
    if (handledStripeSubReturnRef.current || !currentUser?.id || !authToken || typeof window === 'undefined') {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const subTxId = params.get('stripe_sub');
    const sessionId = params.get('stripe_session_id');
    const cancelled = params.get('stripe_sub_cancelled');
    if (!subTxId && cancelled !== '1') return;

    handledStripeSubReturnRef.current = true;
    params.delete('stripe_sub');
    params.delete('stripe_session_id');
    params.delete('stripe_sub_cancelled');
    const nextQuery = params.toString();
    const cleanUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', cleanUrl);
    setActiveTab('subscription');

    if (cancelled === '1') {
      setUserDashboardNotice('Stripe subscription checkout was cancelled. You can retry anytime.');
      return;
    }

    if (!sessionId) return;
    let active = true;
    (async () => {
      setIsUserDashboardBusy(true);
      setUserDashboardError('');
      try {
        const res = (await apiFetch('/api/choy/subscription/verify-stripe', {
          method: 'POST',
          body: JSON.stringify({ subTxId, sessionId }),
        })) as { paid?: boolean; paymentStatus?: string; userDashboard?: UserDashboardData };
        if (!active) return;
        if (res.userDashboard) {
          setUserDashboardData(res.userDashboard);
          setUserDashboardMeta((prev) => ({
            ...prev,
            [currentUser.id]: {
              publicShowName: res.userDashboard!.publicShowName,
              choyProActive: res.userDashboard!.choyProActive,
              subscriptionPlan: res.userDashboard!.subscriptionPlan,
              subscriptionStatus: res.userDashboard!.subscriptionStatus,
            },
          }));
        }
        if (res.paid) {
          setUserDashboardNotice('Stripe subscription payment confirmed and plan activated!');
          setTimeout(() => setUserDashboardNotice(''), 4500);
        } else {
          setUserDashboardError(`Stripe payment status: ${res.paymentStatus || 'pending'}. Please check again shortly.`);
        }
      } catch (err) {
        if (!active) return;
        setUserDashboardError(err instanceof Error ? err.message : 'Failed to verify Stripe subscription payment.');
      } finally {
        if (active) setIsUserDashboardBusy(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [currentUser?.id, authToken, apiFetch]);

  // 30-Minute Usage Auto 5-Star Rating Prompt + My Rating Loader
  useEffect(() => {
    if (!currentUser?.id || !authToken) return;
    let cancelled = false;
    const key = `choychat_login_ts_${currentUser.id}`;
    let startTs = Date.now();
    try {
      const savedTs = Number(window.sessionStorage.getItem(key) || 0);
      if (Number.isFinite(savedTs) && savedTs > 0 && savedTs <= Date.now()) {
        startTs = savedTs;
      } else {
        window.sessionStorage.setItem(key, String(startTs));
      }
    } catch {
      // ignore storage errors
    }
    loginSessionStartRef.current = startTs;
    setSessionMinutesElapsed(Math.floor((Date.now() - startTs) / 60000));

    void apiFetch('/api/choy/app-rating/my')
      .then((res: { myRating?: { rating?: number; comment?: string } | null }) => {
        if (cancelled) return;
        if (res?.myRating && typeof res.myRating.rating === 'number') {
          setMyAppRating({
            rating: res.myRating.rating,
            comment: String(res.myRating.comment || ''),
          });
        } else {
          setMyAppRating(null);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [currentUser?.id, authToken, apiFetch]);

  useEffect(() => {
    if (!currentUser?.id) return;
    const checkThirtyMinutes = () => {
      const elapsedMs = Date.now() - loginSessionStartRef.current;
      const mins = Math.max(0, Math.floor(elapsedMs / 60000));
      setSessionMinutesElapsed(mins);
      const alreadyDismissed = currentUser?.id ? window.localStorage.getItem(`choychat_rating_dismissed_${currentUser.id}`) === 'true' : false;
      if (
        !myAppRating &&
        !ratingDismissedForSession &&
        !alreadyDismissed &&
        elapsedMs >= 30 * 60 * 1000
      ) {
        setShowStarRatingModal(true);
      }
    };
    checkThirtyMinutes();
    const timerId = window.setInterval(checkThirtyMinutes, 30000);
    return () => window.clearInterval(timerId);
  }, [currentUser?.id, myAppRating, ratingDismissedForSession]);

  const handleDismissRating = useCallback(() => {
    setRatingDismissedForSession(true);
    if (currentUser?.id) {
      try {
        window.localStorage.setItem(`choychat_rating_dismissed_${currentUser.id}`, 'true');
      } catch {}
    }
    setShowStarRatingModal(false);
  }, [currentUser?.id]);

  const handleSubmitAppRating = useCallback(
    async (rating: number, comment: string) => {
      const mins = Math.max(0, Math.floor((Date.now() - loginSessionStartRef.current) / 60000));
      const res = (await apiFetch('/api/choy/app-rating', {
        method: 'POST',
        body: JSON.stringify({ rating, comment, sessionMinutes: mins }),
      })) as { myRating?: { rating: number; comment: string } };
      setMyAppRating({
        rating: res?.myRating?.rating || rating,
        comment: res?.myRating?.comment ?? comment,
      });
      setRatingDismissedForSession(true);
      if (currentUser?.id) {
        try {
          window.localStorage.setItem(`choychat_rating_dismissed_${currentUser.id}`, 'true');
        } catch {}
      }
      showNotice(`Thank you for your ${rating}-star rating!`);
    },
    [apiFetch, currentUser?.id]
  );

  const handleSaveProfileNote = useCallback(
    async (text: string, emoji: string) => {
      const res = (await apiFetch('/api/choy/profile-note', {
        method: 'POST',
        body: JSON.stringify({ text, emoji }),
      })) as { profileNotes?: Record<string, ProfileNoteRecord> };
      if (res?.profileNotes) {
        setProfileNotes(res.profileNotes);
      }
      showNotice('Profile note saved.');
    },
    [apiFetch]
  );

  const handleClearProfileNote = useCallback(async () => {
    const res = (await apiFetch('/api/choy/profile-note', {
      method: 'DELETE',
    })) as { profileNotes?: Record<string, ProfileNoteRecord> };
    if (res?.profileNotes) {
      setProfileNotes(res.profileNotes);
    }
    showNotice('Profile note cleared.');
  }, [apiFetch]);

  const handleWalletPinAction = useCallback(
    async (payload: Record<string, unknown>): Promise<WalletActionResponse> => {
      if (!currentUser) return { ok: false, error: 'Please sign in first.' };
      try {
        const res = await fetch('/api/choy/user-dashboard/action', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
          },
          body: JSON.stringify(payload),
        });
        const data = (await res.json().catch(() => ({}))) as WalletActionResponse & {
          userDashboard?: UserDashboardData;
        };
        if (!res.ok || !data.ok) {
          return {
            ok: false,
            error: data.error || 'Wallet security request failed.',
            retryAfterSec: typeof data.retryAfterSec === 'number' ? data.retryAfterSec : undefined,
          };
        }
        if (data.userDashboard) {
          setUserDashboardData(data.userDashboard);
        }
        return {
          ok: true,
          challenge: data.challenge,
          credentialId: data.credentialId,
          unlocked: data.unlocked,
          user: data.user,
        };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Network error verifying wallet security.',
        };
      }
    },
    [currentUser, authToken]
  );

  const handleToggleBookmarkPost = useCallback(
    async (postId: string, mode: 'toggle' | 'remove' = 'toggle') => {
      if (!currentUser || !postId) return;
      const prevIds = Array.isArray(userDashboardData.bookmarkedPostIds)
        ? userDashboardData.bookmarkedPostIds
        : [];
      const already = prevIds.includes(postId);
      const optimisticNext =
        already || mode === 'remove'
          ? prevIds.filter((id) => id !== postId)
          : [postId, ...prevIds.filter((id) => id !== postId)].slice(0, 200);

      setUserDashboardData((prev) => ({
        ...prev,
        bookmarkedPostIds: optimisticNext,
      }));

      try {
        const res = (await apiFetch('/api/choy/user-dashboard/action', {
          method: 'POST',
          body: JSON.stringify({
            action: 'toggle_bookmark_post',
            postId,
            mode,
          }),
        })) as {
          ok?: boolean;
          bookmarked?: boolean;
          userDashboard?: UserDashboardData;
        };
        if (res.userDashboard) {
          setUserDashboardData(res.userDashboard);
        }
        showNotice(res.bookmarked ? 'Saved to your Saved posts section.' : 'Removed from Saved posts.');
      } catch (err) {
        setUserDashboardData((prev) => ({
          ...prev,
          bookmarkedPostIds: prevIds,
        }));
        showNotice(err instanceof Error ? err.message : 'Could not update bookmark.');
      }
    },
    [currentUser, userDashboardData.bookmarkedPostIds, apiFetch]
  );

  const handleClearAllBookmarks = useCallback(async () => {
    if (!currentUser) return;
    const prevIds = Array.isArray(userDashboardData.bookmarkedPostIds)
      ? userDashboardData.bookmarkedPostIds
      : [];
    setUserDashboardData((prev) => ({ ...prev, bookmarkedPostIds: [] }));
    try {
      const res = (await apiFetch('/api/choy/user-dashboard/action', {
        method: 'POST',
        body: JSON.stringify({ action: 'toggle_bookmark_post', mode: 'clear_all' }),
      })) as { userDashboard?: UserDashboardData };
      if (res.userDashboard) {
        setUserDashboardData(res.userDashboard);
      }
      showNotice('Cleared all saved posts.');
    } catch (err) {
      setUserDashboardData((prev) => ({ ...prev, bookmarkedPostIds: prevIds }));
      showNotice(err instanceof Error ? err.message : 'Could not clear bookmarks.');
    }
  }, [currentUser, userDashboardData.bookmarkedPostIds, apiFetch]);

  const handleUpdateCreatedNameDirect = useCallback(
    async (newName: string): Promise<{ ok: boolean; error?: string }> => {
      if (!currentUser) return { ok: false, error: 'Not signed in' };
      const cleanName = newName.replace(/\s+/g, ' ').trim();
      if (cleanName.length < 2 || cleanName.length > 60) {
        return { ok: false, error: 'Name must be between 2 and 60 characters.' };
      }
      if (cleanName === currentUser.name.trim()) {
        return { ok: true };
      }
      try {
        const resp = (await apiFetch('/api/auth/name', {
          method: 'POST',
          body: JSON.stringify({ name: cleanName }),
        })) as { ok?: boolean; name?: string; previousName?: string };
        const savedName = typeof resp.name === 'string' && resp.name.trim() ? resp.name.trim() : cleanName;
        const previousName =
          typeof resp.previousName === 'string' && resp.previousName.trim()
            ? resp.previousName.trim()
            : currentUser.name;
        const prevLower = previousName.trim().toLowerCase();
        const myId = currentUser.id;
        const nextHandle = `@${savedName.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 18) || 'member'}`;

        setCurrentUser((prev) => (prev ? { ...prev, name: savedName } : prev));
        setUsersList((prev) =>
          prev.map((u) =>
            u.id === myId || u.name.trim().toLowerCase() === prevLower ? { ...u, name: savedName } : u
          )
        );
        setPosts((prev) =>
          prev.map((p) =>
            p.authorId === myId || p.author.name.trim().toLowerCase() === prevLower
              ? { ...p, author: { ...p.author, name: savedName, handle: nextHandle } }
              : p
          )
        );
        const renameMsgList = (prev: Message[]) =>
          prev.map((m) => ({
            ...m,
            sender: m.senderId === myId || m.sender.trim().toLowerCase() === prevLower ? savedName : m.sender,
            receiver:
              prevLower !== 'vip group' && m.receiver.trim().toLowerCase() === prevLower
                ? savedName
                : m.receiver,
          }));
        setCloudMessages(renameMsgList);
        setLocalMessages(renameMsgList);
        showNotice(`Created Name updated to ${savedName}!`);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Failed to update name' };
      }
    },
    [currentUser, apiFetch]
  );

  const handleSendAdminCopyToAdminChat = useCallback(
    async (copyText: string) => {
      if (!currentUser) return;
      try {
        await apiFetch('/api/choy/messages', {
          method: 'POST',
          body: JSON.stringify({
            roomId: 'Choy Admin',
            text: copyText,
            mediaType: 'text',
          }),
        });
        setActiveChat('Choy Admin');
        setActiveTab('messages');
        showNotice('Admin Profile Copy sent to Choy Admin!');
        void fetchSyncedState();
      } catch {
        setActiveChat('Choy Admin');
        setMsgInput(copyText);
        setActiveTab('messages');
        showNotice('Profile Admin Copy ready in Choy Admin chat — tap Send.');
      }
    },
    [currentUser, apiFetch]
  );

  const handlePostFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsProcessingPostMedia(true);
    setPostUploadProgress(null);
    try {
      if (isImageFile(file)) {
        const { blob, dataUrl } = await compressImageToBlob(file);
        const cloud = await tryUploadMediaToCloud(blob, 'posts');
        setNewPostMedia(cloud ? cloud.url : dataUrl);
        setNewPostType('image');
        setNewPostMediaName(file.name);
      } else if (isVideoFile(file)) {
        const useDrive = isGoogleDriveBackendReady();
        const maxVideoBytes = useDrive ? MAX_GOOGLE_DRIVE_VIDEO_BYTES : 500 * 1024 * 1024;
        if (file.size > maxVideoBytes) {
          showNotice(
            useDrive
              ? 'Maximum Google Drive browser video upload is 5 GB.'
              : 'Video must be 500 MB or smaller on server. Connect your 5TB Google Drive to upload videos up to 5 GB!'
          );
          return;
        }
        setPostUploadProgress(1);
        if (useDrive) {
          const uploadedDrive = await uploadVideoToGoogleDrive({
            file,
            title: file.name,
            onProgress: (pct) => setPostUploadProgress(pct),
          });
          setNewPostMedia(uploadedDrive.previewUrl);
          setNewPostType('video');
          setNewPostMediaName(`${file.name} (Google Drive)`);
          showNotice('Video uploaded to your 5TB Google Drive! Ready to publish to Newsfeed.');
        } else {
          const uploaded = await uploadFileChunked({
            file,
            folder: 'posts',
            authToken: authToken || undefined,
            onProgress: (pct) => setPostUploadProgress(pct),
          });
          setNewPostMedia(uploaded.url);
          setNewPostType('video');
          setNewPostMediaName(file.name);
          showNotice('Video uploaded! Ready to publish to Newsfeed.');
        }
      } else {
        showNotice('Please select an image or video file.');
      }
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to upload selected file');
    } finally {
      setIsProcessingPostMedia(false);
      setPostUploadProgress(null);
      e.target.value = '';
    }
  };

  const handleUpdateUserNewsfeed = async (userId: string, newsfeed: SelectableNewsfeed) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}/newsfeed`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({ newsfeed }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to update newsfeed');
      }
      const data = await res.json();
      setUsersList((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, newsfeed: data.user.newsfeed } : u))
      );
      setCurrentUser((prev) =>
        prev && prev.id === userId ? { ...prev, newsfeed: data.user.newsfeed } : prev
      );
      setSelectedProfileUser((prev) =>
        prev && prev.id === userId ? { ...prev, newsfeed: data.user.newsfeed } : prev
      );
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to update newsfeed');
    }
  };

  const handleSaveAdminNewsfeedTitles = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanA = adminNfTitleA.trim() || 'Newsfeed A';
    const cleanB = adminNfTitleB.trim() || 'Newsfeed B';
    const cleanC = adminNfTitleC.trim() || 'Newsfeed C';
    setAdminNfTitleA(cleanA);
    setAdminNfTitleB(cleanB);
    setAdminNfTitleC(cleanC);
    localStorage.setItem('choychat_nf_a_title', cleanA);
    localStorage.setItem('choychat_nf_b_title', cleanB);
    localStorage.setItem('choychat_nf_c_title', cleanC);
    setSavingAdminNfTitles(true);
    try {
      const data = await apiFetch('/api/admin/newsfeed-config', {
        method: 'PUT',
        body: JSON.stringify({ feedATitle: cleanA, feedBTitle: cleanB, feedCTitle: cleanC }),
      });
      const saved = data.newsfeedConfig || { feedATitle: cleanA, feedBTitle: cleanB, feedCTitle: cleanC };
      setNewsfeedConfig(saved);
      setAdminNfSaved(true);
      setTimeout(() => setAdminNfSaved(false), 2000);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to save newsfeed titles');
    } finally {
      setSavingAdminNfTitles(false);
    }
  };

  const handleDownloadChatBackup = (format: 'json' | 'txt') => {
    const roomMsgs = [...cloudMessages, ...localMessages].filter((m) =>
      messageBelongsToRoom(m, activeChat, currentUser?.name || '')
    );
    const uniqueMsgs = Array.from(new Map(roomMsgs.map((m) => [m.id, m])).values()).sort(
      (a, b) => a.createdAtMs - b.createdAtMs
    );

    const displayRoomName = getRoomDisplayName(activeChat, chatGroups);

    if (uniqueMsgs.length === 0) {
      showNotice(`No messages found in ${displayRoomName} to backup.`);
      return;
    }

    let fileContent = '';
    let filename = `choychat-backup-${displayRoomName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${new Date().toISOString().slice(0, 10)}`;

    if (format === 'json') {
      fileContent = JSON.stringify(
        {
          room: displayRoomName,
          roomId: activeChat,
          exportedAt: new Date().toISOString(),
          totalMessages: uniqueMsgs.length,
          messages: uniqueMsgs,
        },
        null,
        2
      );
      filename += '.json';
    } else {
      fileContent = `=== CHOY CHAT BACKUP ===\nRoom: ${displayRoomName}\nExported At: ${new Date().toISOString()}\nTotal Messages: ${uniqueMsgs.length}\n========================================\n\n` +
        uniqueMsgs
          .map(
            (m) =>
              `[${new Date(m.createdAtMs).toISOString().replace('T', ' ').slice(0, 19)}] ${m.sender}: ${m.text || (m.mediaUrl ? `[Media: ${m.mediaType}]` : '')}${
                m.transcript ? `\n   Voice Transcript: "${m.transcript}"` : ''
              }${m.reactions && m.reactions.length > 0 ? `\n   Reactions: ${m.reactions.join(' ')}` : ''}`
          )
          .join('\n\n');
      filename += '.txt';
    }

    const blob = new Blob([fileContent], { type: format === 'json' ? 'application/json;charset=utf-8' : 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showNotice(`Successfully downloaded ${activeChat} backup (${format.toUpperCase()})!`);
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPostText.trim() && !newPostMedia.trim() && !newPostMusicUrl.trim()) return;
    try {
      await apiFetch('/api/choy/posts', {
        method: 'POST',
        body: JSON.stringify({
          content: newPostText.trim(),
          mediaUrl: newPostMedia.trim() || undefined,
          mediaType: newPostMedia.trim() ? newPostType : 'text',
          musicUrl: newPostMusicUrl.trim() || undefined,
          musicTitle: newPostMusicTitle.trim() || undefined,
          category: newPostCategory,
          ...(isAdmin ? { newsfeed: newPostNewsfeed } : {}),
        }),
      });
      setNewPostText('');
      setNewPostMedia('');
      setNewPostMediaName('');
      setNewPostMusicUrl('');
      setNewPostMusicTitle('');
      setNewPostType('text');
      await fetchSyncedState();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to publish post');
    }
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await apiFetch(`/api/choy/posts/${encodeURIComponent(postId)}`, { method: 'DELETE' });
      await fetchSyncedState();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to delete post');
    }
  };

  const handleStoryReact = async (postId: string, emoji: string) => {
    if (!currentUser || storyReactingId) return;
    setStoryReactingId(postId);
    try {
      const res = await apiFetch(`/api/choy/posts/${encodeURIComponent(postId)}/story-react`, {
        method: 'POST',
        body: JSON.stringify({ emoji }),
      });
      if (res?.post?.storyReactions) {
        const nextReactions = res.post.storyReactions as PostStoryReaction[];
        setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, storyReactions: nextReactions } : p)));
        setActiveStoryModalPost((prev) => (prev && prev.id === postId ? { ...prev, storyReactions: nextReactions } : prev));
      }
      if (res?.userDashboard) {
        handleSetUserDashboardData(res.userDashboard as UserDashboardData);
      }
      if (Number(res?.coinsAwarded) > 0) {
        showNotice(
          `Reacted ${emoji} · Earned +${res.coinsAwarded} CHOY${res.vipDoubled ? ' (VIP Crown 2× Bonus!)' : ''}`
        );
      } else {
        showNotice(`Reacted ${emoji} to story!`);
      }
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to react to story.');
    } finally {
      setStoryReactingId(null);
    }
  };

  const handleClaimAngpao = async (angpaoId: string) => {
    if (!currentUser || claimingAngpaoId) return;
    setClaimingAngpaoId(angpaoId);
    try {
      const res = await apiFetch(`/api/choy/angpao/${encodeURIComponent(angpaoId)}/claim`, {
        method: 'POST',
      });
      if (res?.angpao) {
        const updated = res.angpao as ChatAngpaoData;
        setChatAngpaos((prev) => {
          const exists = prev.some((a) => a.id === updated.id);
          return exists ? prev.map((a) => (a.id === updated.id ? updated : a)) : [updated, ...prev];
        });
      }
      if (res?.userDashboard) {
        handleSetUserDashboardData(res.userDashboard as UserDashboardData);
      }
      const amt = Number(res?.claimedAmount || 0);
      const unit = res?.angpao?.currency === 'wallet' ? `₱${amt.toFixed(2)}` : `${amt} CHOY`;
      showNotice(`Congrats! You opened Angpao and received ${unit}!`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Could not open Angpao.');
    } finally {
      setClaimingAngpaoId(null);
    }
  };

  const handlePaySplitBill = async (splitId: string) => {
    if (!currentUser || payingSplitId) return;
    setPayingSplitId(splitId);
    try {
      const res = await apiFetch(`/api/choy/split-bill/${encodeURIComponent(splitId)}/pay`, {
        method: 'POST',
      });
      if (res?.splitBill) {
        const updated = res.splitBill as ChatSplitBillData;
        setChatSplitBills((prev) => {
          const exists = prev.some((s) => s.id === updated.id);
          return exists ? prev.map((s) => (s.id === updated.id ? updated : s)) : [updated, ...prev];
        });
      }
      if (res?.userDashboard) {
        handleSetUserDashboardData(res.userDashboard as UserDashboardData);
      }
      const paidAmt = Number(res?.paidAmount || 0);
      const unit = res?.splitBill?.currency === 'wallet' ? `₱${paidAmt.toFixed(2)}` : `${paidAmt} CHOY`;
      showNotice(`Paid your Split-Bill share (${unit})!`);
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Could not pay Split-Bill.');
    } finally {
      setPayingSplitId(null);
    }
  };

  const handleOpenOrderSupportChat = useCallback((orderRef: string) => {
    setActiveChat('Choy Admin');
    setActiveTab('messages');
    setActiveChatMobileView(true);
    setMsgInput(`Hi Admin/Rider, follow-up on ${orderRef}: `);
  }, []);

  const handleTogglePostLike = async (postId: string) => {
    if (!currentUser) return;
    const uid = currentUser.id;
    // Optimistic update for instant feedback
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const already = post.likes.includes(uid);
        return {
          ...post,
          likes: already ? post.likes.filter((id) => id !== uid) : [...post.likes, uid],
        };
      })
    );
    try {
      const updated = (await apiFetch(`/api/choy/posts/${encodeURIComponent(postId)}/like`, {
        method: 'POST',
        body: JSON.stringify({}),
      })) as { likes?: string[] };
      if (Array.isArray(updated?.likes)) {
        setPosts((prev) =>
          prev.map((post) => (post.id === postId ? { ...post, likes: updated.likes!.map(String) } : post))
        );
      }
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to like post');
      await fetchSyncedState(true);
    }
  };

  const handleAddPostComment = async (postId: string, e: React.FormEvent) => {
    e.preventDefault();
    const draft = (commentDraftsByPost[postId] || '').trim();
    if (!draft || !currentUser || submittingCommentByPost[postId]) return;
    setSubmittingCommentByPost((prev) => ({ ...prev, [postId]: true }));
    try {
      const updated = (await apiFetch(`/api/choy/posts/${encodeURIComponent(postId)}/comments`, {
        method: 'POST',
        body: JSON.stringify({ text: draft }),
      })) as { comments?: PostComment[] };
      setCommentDraftsByPost((prev) => ({ ...prev, [postId]: '' }));
      setOpenCommentsByPost((prev) => ({ ...prev, [postId]: true }));
      if (Array.isArray(updated?.comments)) {
        setPosts((prev) =>
          prev.map((post) => (post.id === postId ? { ...post, comments: updated.comments! } : post))
        );
      } else {
        await fetchSyncedState(true);
      }
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to add comment');
    } finally {
      setSubmittingCommentByPost((prev) => ({ ...prev, [postId]: false }));
    }
  };

  const handleDeletePostComment = async (postId: string, commentId: string) => {
    try {
      const updated = (await apiFetch(
        `/api/choy/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`,
        { method: 'DELETE' }
      )) as { comments?: PostComment[] };
      if (Array.isArray(updated?.comments)) {
        setPosts((prev) =>
          prev.map((post) => (post.id === postId ? { ...post, comments: updated.comments! } : post))
        );
      } else {
        await fetchSyncedState(true);
      }
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to delete comment');
    }
  };

  const handleSharePost = async (post: Post) => {
    const shareUrl = window.location.origin;
    const shareText = `${post.author.name} on Choy Chat: ${post.content ? post.content.slice(0, 140) : 'Check out this post!'}`;
    let sharedOrCopied = false;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: `${post.author.name} · Choy Chat`,
          text: shareText,
          url: shareUrl,
        });
        sharedOrCopied = true;
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
        sharedOrCopied = true;
        showNotice('Post link & text copied to clipboard!');
      }
    } catch (err) {
      // If user dismissed native share sheet, don't increment share count
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`).catch(() => {});
        sharedOrCopied = true;
        showNotice('Post link copied to clipboard!');
      }
    }
    if (!sharedOrCopied) {
      showNotice('Post shared!');
    }
    setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, shares: p.shares + 1 } : p)));
    try {
      const updated = (await apiFetch(`/api/choy/posts/${encodeURIComponent(post.id)}/share`, {
        method: 'POST',
        body: JSON.stringify({}),
      })) as { shares?: number };
      if (typeof updated?.shares === 'number') {
        setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, shares: updated.shares! } : p)));
      }
    } catch {
      // non-fatal
    }
  };

  const cleanupAudioRecording = useCallback(() => {
    if (recordingTimerRef.current !== null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (recordingStreamRef.current) {
      recordingStreamRef.current.getTracks().forEach((track) => track.stop());
      recordingStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
    setIsRecordingAudio(false);
    setRecordingSeconds(0);
  }, []);

  useEffect(() => {
    return () => {
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          recordingActionRef.current = 'cancel';
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore
      }
      cleanupAudioRecording();
    };
  }, [cleanupAudioRecording]);

  const formatRecordingTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const stopAudioRecording = (action: 'attach' | 'send' | 'cancel') => {
    recordingActionRef.current = action;
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      cleanupAudioRecording();
    }
  };

  const speechRecognitionRef = useRef<any>(null);
  const voiceTranscriptRef = useRef<string>('');

  const startAudioRecording = async () => {
    if (isRecordingAudio || isProcessingAudio) return;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      showNotice('Voice recording is not supported in this browser.');
      return;
    }
    try {
      voiceTranscriptRef.current = '';
      const SpeechRecognitionAPI =
        typeof window !== 'undefined'
          ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
          : null;
      if (SpeechRecognitionAPI) {
        try {
          const recognition = new SpeechRecognitionAPI();
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.lang = navigator.language || 'en-US';
          let finalWords = '';
          recognition.onresult = (event: any) => {
            let interim = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
              if (event.results[i].isFinal) {
                finalWords += event.results[i][0].transcript + ' ';
              } else {
                interim += event.results[i][0].transcript;
              }
            }
            voiceTranscriptRef.current = (finalWords + interim).trim();
          };
          recognition.onerror = () => {};
          recognition.onend = () => {};
          recognition.start();
          speechRecognitionRef.current = recognition;
        } catch {
          // Speech recognition not supported or blocked
        }
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStreamRef.current = stream;

      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
        'audio/ogg'
      ];
      const mimeType =
        typeof MediaRecorder.isTypeSupported === 'function'
          ? preferredTypes.find((t) => MediaRecorder.isTypeSupported(t)) || ''
          : '';

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];
      recordingActionRef.current = 'attach';

      recorder.ondataavailable = (ev: BlobEvent) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const action = recordingActionRef.current;
        const chunks = audioChunksRef.current;
        const finalMime = recorder.mimeType || mimeType || 'audio/webm';
        cleanupAudioRecording();

        if (speechRecognitionRef.current) {
          try {
            speechRecognitionRef.current.stop();
          } catch {}
          speechRecognitionRef.current = null;
        }
        const transcript = voiceTranscriptRef.current.trim();

        if (action === 'cancel' || chunks.length === 0) {
          return;
        }

        const audioBlob = new Blob(chunks, { type: finalMime });
        if (audioBlob.size > 15 * 1024 * 1024) {
          showNotice('Voice snippet is too large (max 15 MB). Please record a shorter clip.');
          return;
        }

        setIsProcessingAudio(true);
        try {
          const cloud = await tryUploadMediaToCloud(audioBlob, 'voice');
          let mediaUrl = cloud ? cloud.url : '';
          if (!mediaUrl) {
            if (audioBlob.size > 3.5 * 1024 * 1024) {
              showNotice('Long voice notes (>3.5 MB) require Cloudflare R2 or Supabase Storage keys in Render.');
              return;
            }
            mediaUrl = await new Promise<string>((resolve, reject) => {
              const reader = new FileReader();
              reader.onerror = () => reject(new Error('Failed to encode voice recording'));
              reader.onload = () => resolve(String(reader.result || ''));
              reader.readAsDataURL(audioBlob);
            });
          }

          if (action === 'send') {
            const replyRef = replyingToMessage
              ? {
                  id: replyingToMessage.id,
                  senderName: replyingToMessage.sender,
                  text:
                    replyingToMessage.text ||
                    (replyingToMessage.mediaType === 'audio'
                      ? 'Voice message'
                      : replyingToMessage.mediaType === 'image'
                      ? 'Photo'
                      : 'Attachment'),
                  mediaType: replyingToMessage.mediaType || 'text',
                }
              : undefined;
            if (!navigator.onLine) {
              enqueueOfflineMessage({
                roomId: activeChat,
                text: msgInput.trim() || 'Voice message',
                mediaUrl,
                mediaType: 'audio',
                transcript: transcript || 'Voice message transcription',
                replyTo: replyRef,
              });
              setMsgInput('');
              setMsgMediaUrl('');
              setMsgTranscript('');
              setMsgMediaType('text');
              setReplyingToMessage(null);
              showNotice('Offline: Voice message queued and will auto-sync when online.');
            } else {
              try {
                await apiFetch('/api/choy/messages', {
                  method: 'POST',
                  body: JSON.stringify({
                    roomId: activeChat,
                    text: msgInput.trim() || 'Voice message',
                    mediaUrl,
                    mediaType: 'audio',
                    transcript: transcript || 'Voice message transcription',
                    replyTo: replyRef,
                  })
                });
                setMsgInput('');
                setMsgMediaUrl('');
                setMsgTranscript('');
                setMsgMediaType('text');
                setReplyingToMessage(null);
                await fetchSyncedState();
              } catch (sendErr) {
                const errMsg = sendErr instanceof Error ? sendErr.message.toLowerCase() : '';
                if (!navigator.onLine || sendErr instanceof TypeError || errMsg.includes('failed to fetch')) {
                  enqueueOfflineMessage({
                    roomId: activeChat,
                    text: msgInput.trim() || 'Voice message',
                    mediaUrl,
                    mediaType: 'audio',
                    transcript: transcript || 'Voice message transcription',
                  });
                  setMsgInput('');
                  setMsgMediaUrl('');
                  setMsgTranscript('');
                  setMsgMediaType('text');
                  showNotice('Connection dropped: Voice message queued for auto-sync.');
                } else {
                  throw sendErr;
                }
              }
            }
          } else {
            setMsgMediaType('audio');
            setMsgMediaUrl(mediaUrl);
            setMsgTranscript(transcript);
          }
        } catch (err) {
          showNotice(err instanceof Error ? err.message : 'Failed to process voice recording');
        } finally {
          setIsProcessingAudio(false);
        }
      };

      recorder.start(250);
      setIsRecordingAudio(true);
      setRecordingSeconds(0);
      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => {
          if (prev + 1 >= 120) {
            stopAudioRecording('attach');
            return 120;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err) {
      cleanupAudioRecording();
      showNotice(
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Microphone permission denied. Please allow microphone access to record voice messages.'
          : 'Unable to access microphone.'
      );
    }
  };

  const handleMsgFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingMsgMedia(true);
    try {
      if (isImageFile(file)) {
        const { blob, dataUrl } = await compressImageToBlob(file);
        const cloud = await tryUploadMediaToCloud(blob, 'messages');
        const useCloudUrl =
          cloud &&
          (cloud.provider === 'r2' || cloud.provider === 'supabase') &&
          Boolean(cloud.url);
        setMsgMediaType('image');
        setMsgMediaUrl(useCloudUrl ? cloud.url : dataUrl);
      } else if (isVideoFile(file)) {
        if (isGoogleDriveBackendReady()) {
          if (file.size > MAX_GOOGLE_DRIVE_VIDEO_BYTES) {
            showNotice('Maximum Google Drive video upload is 5 GB.');
            return;
          }
          const uploadedDrive = await uploadVideoToGoogleDrive({
            file,
            title: file.name,
          });
          setMsgMediaType('video');
          setMsgMediaUrl(uploadedDrive.previewUrl);
          showNotice('Chat video uploaded directly to Google Drive!');
          return;
        }
        if (file.size <= 60 * 1024 * 1024) {
          const cloud = await tryUploadMediaToCloud(file, 'messages');
          if (cloud) {
            setMsgMediaType('video');
            setMsgMediaUrl(cloud.url);
            if (cloud.provider === 'r2') {
              showNotice('Chat video uploaded to Cloudflare R2!');
            }
            return;
          }
        }
        if (file.size <= 6 * 1024 * 1024) {
          const dataUrl = await readFileAsDataUrl(file);
          setMsgMediaType('video');
          setMsgMediaUrl(dataUrl);
        } else {
          const url = URL.createObjectURL(file);
          setMsgMediaType('video');
          setMsgMediaUrl(url);
          showNotice('Connect your 5TB Google Drive (in Video Hub or Newsfeed) to send large videos up to 5 GB.');
        }
      } else if (isAudioFile(file)) {
        if (file.size <= 15 * 1024 * 1024) {
          const cloud = await tryUploadMediaToCloud(file, 'messages');
          if (cloud) {
            setMsgMediaType('audio');
            setMsgMediaUrl(cloud.url);
            return;
          }
        }
        if (file.size <= 3.5 * 1024 * 1024) {
          const dataUrl = await readFileAsDataUrl(file);
          setMsgMediaType('audio');
          setMsgMediaUrl(dataUrl);
        } else {
          const url = URL.createObjectURL(file);
          setMsgMediaType('audio');
          setMsgMediaUrl(url);
        }
      } else {
        const url = URL.createObjectURL(file);
        setMsgMediaType('file');
        setMsgMediaUrl(url);
      }
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to prepare selected image/file');
    } finally {
      setIsUploadingMsgMedia(false);
      e.target.value = '';
    }
  };

  const notifyTyping = useCallback(
    (isTyping: boolean) => {
      if (!authToken || !activeChat) return;
      const now = Date.now();
      if (isTyping && now - lastTypingPingAtRef.current < 2200) return;
      lastTypingPingAtRef.current = isTyping ? now : 0;
      void fetch('/api/choy/messages/typing', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        credentials: 'include',
        body: JSON.stringify({ roomId: activeChat, isTyping }),
      }).catch(() => {});
    },
    [authToken, activeChat]
  );

  const handleTogglePinMessage = async (msg: Message) => {
    if (!authToken || msg.isLocalOnly || msg.isQueuedOffline) return;
    try {
      const data = await apiFetch(`/api/choy/messages/${encodeURIComponent(msg.id)}/pin`, {
        method: 'POST',
        body: JSON.stringify({ action: 'pin' }),
      });
      if (data?.pinnedMessages) {
        setPinnedMessagesByRoom(data.pinnedMessages);
      }
      showNotice('Pinned message to top of chat.');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Unable to pin this message');
    }
  };

  const handleUnpinRoomMessage = async (roomId: string) => {
    if (!authToken) return;
    try {
      const data = await apiFetch(`/api/choy/messages/unpin/pin`, {
        method: 'POST',
        body: JSON.stringify({ action: 'unpin', roomId }),
      });
      if (data?.pinnedMessages) {
        setPinnedMessagesByRoom(data.pinnedMessages);
      }
      showNotice('Pinned message removed.');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Unable to unpin message');
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || isSendingMsg || (!msgInput.trim() && !msgMediaUrl)) return;
    setShowMsgEmojiPicker(false);
    if (typingIdleTimerRef.current) {
      window.clearTimeout(typingIdleTimerRef.current);
      typingIdleTimerRef.current = null;
    }
    notifyTyping(false);

    const replyRef: MessageReplyRef | undefined = replyingToMessage
      ? {
          id: replyingToMessage.id,
          senderName: replyingToMessage.sender,
          text:
            replyingToMessage.text ||
            (replyingToMessage.mediaType === 'audio'
              ? 'Voice message'
              : replyingToMessage.mediaType === 'image'
              ? 'Photo'
              : 'Attachment'),
          mediaType: replyingToMessage.mediaType || 'text',
        }
      : undefined;

    const isLocalBlob = Boolean(msgMediaUrl) && msgMediaUrl.startsWith('blob:');

    if (isLocalBlob) {
      const localMsg: Message = {
        id: 'local_' + Date.now(),
        senderId: currentUser.id,
        sender: currentUser.name,
        receiver: activeChat,
        text: msgInput.trim(),
        mediaType: msgMediaType,
        mediaUrl: msgMediaUrl,
        replyTo: replyRef,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        createdAtMs: Date.now(),
        isMe: true,
        reactions: [],
        isLocalOnly: true
      };
      setLocalMessages((prev) => [...prev, localMsg]);
      showNotice('Large local file sent on this device. Images & short videos (<= 6 MB) auto-sync to all devices.');
      setMsgInput('');
      setMsgMediaUrl('');
      setMsgMediaType('text');
      setReplyingToMessage(null);
      return;
    }

    if (!navigator.onLine) {
      enqueueOfflineMessage({
        roomId: activeChat,
        text: msgInput.trim(),
        mediaUrl: msgMediaUrl || undefined,
        mediaType: msgMediaUrl ? msgMediaType : 'text',
        transcript: msgMediaType === 'audio' ? msgTranscript || 'Voice message transcription' : undefined,
        replyTo: replyRef,
      });
      setMsgInput('');
      setMsgMediaUrl('');
      setMsgTranscript('');
      setMsgMediaType('text');
      setReplyingToMessage(null);
      showNotice('Offline: Message queued locally and will send automatically when back online.');
      return;
    }

    setIsSendingMsg(true);
    try {
      await apiFetch('/api/choy/messages', {
        method: 'POST',
        body: JSON.stringify({
          roomId: activeChat,
          text: msgInput.trim(),
          mediaUrl: msgMediaUrl || undefined,
          mediaType: msgMediaUrl ? msgMediaType : 'text',
          transcript: msgMediaType === 'audio' ? msgTranscript || 'Voice message transcription' : undefined,
          replyTo: replyRef,
        })
      });
      setMsgInput('');
      setMsgMediaUrl('');
      setMsgTranscript('');
      setMsgMediaType('text');
      setReplyingToMessage(null);
      await fetchSyncedState();
    } catch (err) {
      const errMsg = err instanceof Error ? err.message.toLowerCase() : '';
      const isNetworkErr =
        !navigator.onLine ||
        err instanceof TypeError ||
        errMsg.includes('failed to fetch') ||
        errMsg.includes('network') ||
        errMsg.includes('load failed');
      if (isNetworkErr) {
        enqueueOfflineMessage({
          roomId: activeChat,
          text: msgInput.trim(),
          mediaUrl: msgMediaUrl || undefined,
          mediaType: msgMediaUrl ? msgMediaType : 'text',
          transcript: msgMediaType === 'audio' ? msgTranscript || 'Voice message transcription' : undefined,
          replyTo: replyRef,
        });
        setMsgInput('');
        setMsgMediaUrl('');
        setMsgTranscript('');
        setMsgMediaType('text');
        setReplyingToMessage(null);
        showNotice('Offline: Message queued locally and will send automatically when connection is restored.');
      } else {
        showNotice(err instanceof Error ? err.message : 'Failed to send message');
      }
    } finally {
      setIsSendingMsg(false);
    }
  };

  const addReactionToMessage = async (msg: Message, emoji: string) => {
    const currentReactions = msg.reactions || [];
    if (currentReactions.length >= 20) return;

    const nextIdx = currentReactions.length;
    triggerReactionPop(msg.id, nextIdx);

    if (msg.isLocalOnly) {
      setLocalMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, reactions: [...currentReactions, emoji] } : m))
      );
      return;
    }

    // Optimistic update so the emoji bounces onto the message immediately
    setCloudMessages((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, reactions: [...currentReactions, emoji] } : m))
    );

    try {
      const data = (await apiFetch(
        `/api/choy/messages/${encodeURIComponent(msg.id)}/reactions`,
        {
          method: 'POST',
          body: JSON.stringify({ emoji }),
        }
      )) as { ok?: boolean; reactions?: string[] } | null;
      if (Array.isArray(data?.reactions)) {
        setCloudMessages((prev) =>
          prev.map((m) => (m.id === msg.id ? { ...m, reactions: data.reactions } : m))
        );
      } else {
        await fetchSyncedState();
      }
    } catch (err) {
      setCloudMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, reactions: currentReactions } : m))
      );
      showNotice(err instanceof Error ? err.message : 'Failed to add reaction');
    }
  };

  const handleDeleteMessage = async (msg: Message) => {
    if (!currentUser) return;
    if (msg.isLocalOnly) {
      setLocalMessages((prev) => prev.filter((m) => m.id !== msg.id));
      showNotice('Message deleted locally.');
      return;
    }
    try {
      await apiFetch(`/api/choy/messages/${encodeURIComponent(msg.id)}`, {
        method: 'DELETE',
      });
      showNotice('Message deleted successfully.');
      await fetchSyncedState();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to delete message');
    }
  };

  const handleConfirmDeleteConversation = async () => {
    if (!currentUser || !deleteConvoTarget || isDeletingConvo) return;
    setIsDeletingConvo(true);
    const targetRoom = deleteConvoTarget.room;
    const targetLabel = deleteConvoTarget.label;
    try {
      await apiFetch(`/api/choy/messages/room/${encodeURIComponent(targetRoom)}`, {
        method: 'DELETE',
      });
      const meLower = currentUser.name.trim().toLowerCase();
      const targetLower = targetRoom.trim().toLowerCase();
      const isGroup = targetRoom.startsWith('group:');
      setLocalMessages((prev) =>
        prev.filter((m) => {
          if (isGroup) return m.receiver !== targetRoom;
          const r = String(m.receiver || '').trim().toLowerCase();
          const s = String(m.sender || '').trim().toLowerCase();
          const match = (r === targetLower && s === meLower) || (r === meLower && s === targetLower);
          return !match;
        })
      );
      setDeleteConvoTarget(null);
      showNotice(`Conversation with ${targetLabel} deleted.`);
      await fetchSyncedState();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to delete conversation.');
    } finally {
      setIsDeletingConvo(false);
    }
  };

  const openForwardDialog = (msg: Message) => {
    setForwardingMessage(msg);
    setForwardSearch('');
    setForwardingTarget(null);
    setForwardedTargets([]);
  };

  const handleForwardToRoom = async (targetRoom: string) => {
    if (!forwardingMessage || !currentUser || forwardingTarget) return;
    const cleanTarget = targetRoom.trim();
    if (!cleanTarget) return;
    setForwardingTarget(cleanTarget);
    try {
      if (forwardingMessage.isLocalOnly && forwardingMessage.mediaUrl?.startsWith('blob:')) {
        const localCopy: Message = {
          id: `local_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          senderId: currentUser.id,
          sender: currentUser.name,
          receiver: cleanTarget,
          text: forwardingMessage.text || '',
          mediaType: forwardingMessage.mediaType || 'text',
          mediaUrl: forwardingMessage.mediaUrl,
          transcript: forwardingMessage.transcript,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          createdAtMs: Date.now(),
          isMe: true,
          reactions: [],
          isLocalOnly: true,
        };
        setLocalMessages((prev) => [...prev, localCopy]);
        setForwardedTargets((prev) => (prev.includes(cleanTarget) ? prev : [...prev, cleanTarget]));
        showNotice(`Forwarded message to ${getRoomDisplayName(cleanTarget, chatGroups)}!`);
        return;
      }

      await apiFetch('/api/choy/messages', {
        method: 'POST',
        body: JSON.stringify({
          roomId: cleanTarget,
          text: forwardingMessage.text || '',
          mediaUrl: forwardingMessage.mediaUrl || undefined,
          mediaType: forwardingMessage.mediaUrl ? forwardingMessage.mediaType || 'text' : 'text',
          transcript: forwardingMessage.transcript || undefined,
        }),
      });
      setForwardedTargets((prev) => (prev.includes(cleanTarget) ? prev : [...prev, cleanTarget]));
      showNotice(`Forwarded message to ${getRoomDisplayName(cleanTarget, chatGroups)}!`);
      await fetchSyncedState();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to forward message');
    } finally {
      setForwardingTarget(null);
    }
  };

  const handleCreateGroupChat = async (name: string, memberIds: string[]) => {
    const res = await apiFetch('/api/choy/groups', {
      method: 'POST',
      body: JSON.stringify({ name, memberIds }),
    });
    const createdGroup = res?.group as ChatGroupItem | undefined;
    await fetchSyncedState(true);
    if (createdGroup?.id) {
      setActiveChat(createdGroup.id);
      setActiveTab('messages');
      setActiveChatMobileView(true);
      showNotice(`Group "${createdGroup.name}" created!`);
    }
  };

  const handleAddGroupMembers = async (groupId: string, addMemberIds: string[]) => {
    await apiFetch(`/api/choy/groups/${encodeURIComponent(groupId)}/members`, {
      method: 'PATCH',
      body: JSON.stringify({ addMemberIds }),
    });
    await fetchSyncedState(true);
    showNotice('Group members updated!');
  };

  const handleRemoveGroupMember = async (groupId: string, removeMemberId: string) => {
    await apiFetch(`/api/choy/groups/${encodeURIComponent(groupId)}/members`, {
      method: 'PATCH',
      body: JSON.stringify({ removeMemberId }),
    });
    if (currentUser && removeMemberId === currentUser.id && activeChat === groupId) {
      setActiveChat('VIP Group');
    }
    await fetchSyncedState(true);
    showNotice(currentUser && removeMemberId === currentUser.id ? 'You left the group.' : 'Member removed.');
  };

  const handleRenameGroupChat = async (groupId: string, name: string) => {
    const res = await apiFetch(`/api/choy/groups/${encodeURIComponent(groupId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ name }),
    });
    const updatedGroup = res?.group as ChatGroupItem | undefined;
    if (updatedGroup?.id) {
      setChatGroups((prev) => prev.map((g) => (g.id === updatedGroup.id ? { ...g, ...updatedGroup } : g)));
    }
    await fetchSyncedState(true);
    showNotice(`Group renamed to "${updatedGroup?.name || name}".`);
  };

  const handleChangeGroupAdmin = async (groupId: string, adminId: string) => {
    const res = await apiFetch(`/api/choy/groups/${encodeURIComponent(groupId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ adminId }),
    });
    const updatedGroup = res?.group as ChatGroupItem | undefined;
    if (updatedGroup?.id) {
      setChatGroups((prev) => prev.map((g) => (g.id === updatedGroup.id ? { ...g, ...updatedGroup } : g)));
    }
    await fetchSyncedState(true);
    showNotice(`Group admin changed to ${updatedGroup?.adminName || 'selected member'}.`);
  };

  const handleDeleteGroupChat = async (groupId: string) => {
    await apiFetch(`/api/choy/groups/${encodeURIComponent(groupId)}`, {
      method: 'DELETE',
    });
    if (activeChat === groupId) {
      setActiveChat('VIP Group');
    }
    await fetchSyncedState(true);
    showNotice('Group chat deleted.');
  };

  useEffect(() => {
    if (!currentUser) {
      setAiChatMessages([]);
      return;
    }
    setAiChatMessages((prev) => {
      if (prev.length > 0) return prev;
      return [
        {
          sender: 'ai',
          text: isAdmin
            ? `Kumusta Admin ${currentUser.name}! I am Choy AI (Admin Sync Mode). You can ask me in any language about Milestone records, check all users' messages for any issues, or ask how to use any Choy Chat feature.`
            : `Kumusta! I am Choy AI. Ask me in any language (Bisaya, Tagalog, English, etc.) about how to use Choy Chat and its features! (Note: Private messages, user profile info, and Milestone data are strictly Admin-only.)`,
        },
      ];
    });
  }, [currentUser, isAdmin]);

  useEffect(() => {
    if (activeTab === 'choyai') {
      choyAiTabEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
    if (isChoyAIPopupOpen) {
      choyAiPopupEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [aiChatMessages, isChoyAIThinking, activeTab, isChoyAIPopupOpen]);

  const resetChoyAIChat = () => {
    if (!currentUser || isChoyAIThinking) return;
    setAiChatMessages([
      {
        sender: 'ai',
        text: isAdmin
          ? `Kumusta Admin ${currentUser.name}! I am Choy AI (Admin Sync Mode). You can ask me in any language about Milestone records, check all users' messages for any issues, or ask how to use any Choy Chat feature.`
          : `Kumusta! I am Choy AI. Ask me in any language (Bisaya, Tagalog, English, etc.) about how to use Choy Chat and its features! (Note: Private messages, user profile info, and Milestone data are strictly Admin-only.)`,
      },
    ]);
  };

  const sendChoyAIQuestion = async (rawQuestion: string) => {
    const q = rawQuestion.trim();
    if (!q || isChoyAIThinking) return;
    const historySnapshot = aiChatMessages.filter((m) => !m.isError).slice(-6);
    setAiChatMessages((prev) => [...prev, { sender: 'user', text: q }]);
    setAiChatInput('');
    setIsChoyAIThinking(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 45000);
    try {
      const resp = (await apiFetch('/api/choy/ai/chat', {
        method: 'POST',
        signal: controller.signal,
        body: JSON.stringify({
          question: q,
          history: historySnapshot,
        }),
      })) as { answer?: string };
      const reply = (resp?.answer || '').trim();
      setAiChatMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: reply || 'Choy AI returned an empty response. Please try asking again.',
        },
      ]);
    } catch (err) {
      const isAbort =
        (err instanceof DOMException && err.name === 'AbortError') ||
        (err instanceof Error && err.name === 'AbortError');
      const errMsg = isAbort
        ? 'Choy AI took too long to respond. Tap Retry to ask again.'
        : err instanceof Error
          ? err.message
          : 'Unable to reach Choy AI right now.';
      setAiChatMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: errMsg,
          isError: true,
          retryQuestion: q,
        },
      ]);
    } finally {
      window.clearTimeout(timeoutId);
      setIsChoyAIThinking(false);
    }
  };

  const calculateRowTotal = (row: LedgerRow) => {
    return (
      row.fiveH * unitPrices.fiveH +
      row.bulig * unitPrices.bulig +
      row.point5 * unitPrices.point5 +
      row.halfSack * unitPrices.halfSack +
      row.oneSack * unitPrices.oneSack +
      row.bal
    );
  };

  const handleAddLedgerRow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setLedgerFormError(null);
    if (!newLedgerName.trim()) {
      setLedgerFormError('Member or account name cannot be empty.');
      return;
    }
    if (
      newLedger5H < 0 ||
      newLedgerBulig < 0 ||
      newLedgerPoint5 < 0 ||
      newLedgerHalfSack < 0 ||
      newLedgerOneSack < 0 ||
      newLedgerBal < 0
    ) {
      setLedgerFormError('Inventory quantities and balances cannot be negative numbers.');
      return;
    }
    try {
      await apiFetch('/api/choy/ledger', {
        method: 'POST',
        body: JSON.stringify({
          name: newLedgerName.trim(),
          fiveH: newLedger5H,
          fiveHType: newLedger5HType,
          bulig: newLedgerBulig,
          point5: newLedgerPoint5,
          halfSack: newLedgerHalfSack,
          oneSack: newLedgerOneSack,
          bal: newLedgerBal,
        })
      });
      setNewLedgerName('');
      setNewLedger5H(0);
      setNewLedger5HType('blue');
      setNewLedgerBulig(0);
      setNewLedgerPoint5(0);
      setNewLedgerHalfSack(0);
      setNewLedgerOneSack(0);
      setNewLedgerBal(0);
      setLedgerFormError(null);
      await fetchSyncedState();
      showNotice('Added new inventory record!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to add row';
      setLedgerFormError(msg);
      showNotice(msg);
    }
  };

  const handleUpdateLedgerField = async (
    row: LedgerRow,
    patch: Partial<Omit<LedgerRow, 'id' | 'name'>>
  ) => {
    if (!isAdmin) return;
    const optimistic = { ...row, ...patch };
    setLedgerRows((prev) => prev.map((r) => (r.id === row.id ? optimistic : r)));
    try {
      await apiFetch(`/api/choy/ledger/${encodeURIComponent(row.id)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch)
      });
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to update row');
      await fetchSyncedState();
    }
  };

  const handleDeleteLedgerRow = async (rowId: string, rowName?: string) => {
    if (!isAdmin) return;
    const msg = rowName
      ? `Are you sure you want to delete the inventory record for "${rowName}"?`
      : 'Are you sure you want to delete this inventory record?';
    if (!window.confirm(msg)) return;
    try {
      await apiFetch(`/api/choy/ledger/${encodeURIComponent(rowId)}`, { method: 'DELETE' });
      await fetchSyncedState();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to delete row');
    }
  };

  const handleSaveUnitPrices = async () => {
    if (!isAdmin) return;
    try {
      await apiFetch('/api/choy/settings', {
        method: 'PUT',
        body: JSON.stringify({
          fiveH: unitPrices.fiveH,
          bulig: unitPrices.bulig,
          point5: unitPrices.point5,
          halfSack: unitPrices.halfSack,
          oneSack: unitPrices.oneSack,
          defFiveH: defaultQuantities.fiveH,
          defBulig: defaultQuantities.bulig,
          defPoint5: defaultQuantities.point5,
          defHalfSack: defaultQuantities.halfSack,
          defOneSack: defaultQuantities.oneSack,
          applyQuantitiesToAll: false
        })
      });
      setPricesSavedMsg(true);
      setTimeout(() => setPricesSavedMsg(false), 2500);
      await fetchSyncedState();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to save unit prices');
    }
  };

  const handleSaveDefaultQuantities = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    try {
      await apiFetch('/api/choy/settings', {
        method: 'PUT',
        body: JSON.stringify({
          fiveH: unitPrices.fiveH,
          bulig: unitPrices.bulig,
          point5: unitPrices.point5,
          halfSack: unitPrices.halfSack,
          oneSack: unitPrices.oneSack,
          defFiveH: defaultQuantities.fiveH,
          defBulig: defaultQuantities.bulig,
          defPoint5: defaultQuantities.point5,
          defHalfSack: defaultQuantities.halfSack,
          defOneSack: defaultQuantities.oneSack,
          applyQuantitiesToAll: true
        })
      });
      setQtySavedMsg(true);
      setTimeout(() => setQtySavedMsg(false), 2500);
      await fetchSyncedState();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to apply quantities');
    }
  };

  const handleAddKnowledge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !newQ.trim() || !newA.trim()) return;
    try {
      await apiFetch('/api/choy/knowledge', {
        method: 'POST',
        body: JSON.stringify({ question: newQ.trim(), answer: newA.trim() })
      });
      setNewQ('');
      setNewA('');
      await fetchSyncedState();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to add Q&A');
    }
  };

  const handleDeleteKnowledge = async (qaId: string) => {
    if (!isAdmin) return;
    try {
      await apiFetch(`/api/choy/knowledge/${encodeURIComponent(qaId)}`, { method: 'DELETE' });
      await fetchSyncedState();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to delete Q&A');
    }
  };

  const handleAddCloudUser = async (name: string, phone: string, pin?: string) => {
    if (!isAdmin) return;
    try {
      await apiFetch('/api/choy/users', {
        method: 'POST',
        body: JSON.stringify({
          name,
          phone: phone || `member_${Date.now()}`,
          ...(pin && pin.trim().length >= 4 ? { pin: pin.trim() } : {}),
        }),
      });
      showNotice(`Added account for ${name}.`);
      await fetchSyncedState();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to add user');
    }
  };

  const handleDeleteCloudUser = async (userId: string) => {
    if (!isAdmin) return;
    if (deletingUserIds.includes(userId)) return;
    setDeletingUserIds((prev) => [...prev, userId]);
    syncSeqRef.current += 1;
    try {
      await apiFetch(`/api/choy/users/${encodeURIComponent(userId)}`, { method: 'DELETE' });
      setUsersList((prev) => prev.filter((item) => item.id !== userId));
      setConfirmDeleteUserId(null);
      showNotice('Account permanently deleted.');
      await fetchSyncedState();
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to delete user');
    } finally {
      setDeletingUserIds((prev) => prev.filter((id) => id !== userId));
    }
  };

  const handleDeleteMyAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || isAdmin || deletingMyAccount) return;
    const trimmedPin = deleteAccountPin.trim();
    if (!trimmedPin) {
      setDeleteAccountError('Enter your current PIN to confirm account deletion.');
      return;
    }
    setDeletingMyAccount(true);
    setDeleteAccountError('');
    try {
      await apiFetch('/api/auth/delete-account', {
        method: 'POST',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({ pin: trimmedPin }),
      });
      setDeleteAccountPin('');
      setShowDeleteAccountSetup(false);
      setAuthToken(null);
      setCurrentUser(null);
      setPosts([]);
      setCloudMessages([]);
      setLocalMessages([]);
      setUsersList([]);
      setKnowledgeBase([]);
      setLedgerRows([]);
      setLeaderboard([]);
      setBlockedUsers([]);
      setActiveTab('feed');
      setLoginError('Your account has been permanently deleted.');
      checkAuthStatus();
    } catch (err) {
      setDeleteAccountError(err instanceof Error ? err.message : 'Failed to delete account');
    } finally {
      setDeletingMyAccount(false);
    }
  };

  const pushEditorUndoSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const snap = canvas.toDataURL('image/png');
      setEditorUndoStack((prev) => [...prev.slice(-12), snap]);
    } catch {
      // Ignore snapshot error
    }
  };

  const getCanvasPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
      strokeScale: Math.max(scaleX, scaleY),
    };
  };

  const startDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const pt = getCanvasPoint(e.clientX, e.clientY);
    if (!ctx || !pt) return;

    pushEditorUndoSnapshot();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if synthetic/unsupported
    }
    isDrawingRef.current = true;
    lastDrawPointRef.current = { x: pt.x, y: pt.y };

    const effectiveWidth = Math.max(2, drawWidth * pt.strokeScale);
    ctx.beginPath();
    ctx.fillStyle = drawColor;
    ctx.arc(pt.x, pt.y, effectiveWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };

  const stopDrawing = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastDrawPointRef.current = null;
    if (e) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
    }
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    ctx?.beginPath();
  };

  const draw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const pt = getCanvasPoint(e.clientX, e.clientY);
    if (!ctx || !pt) return;

    const from = lastDrawPointRef.current || { x: pt.x, y: pt.y };
    const effectiveWidth = Math.max(2, drawWidth * pt.strokeScale);
    ctx.lineWidth = effectiveWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = drawColor;

    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastDrawPointRef.current = { x: pt.x, y: pt.y };
  };

  const handleUndoEditor = () => {
    const canvas = canvasRef.current;
    if (!canvas || editorUndoStack.length === 0) return;
    const lastSnap = editorUndoStack[editorUndoStack.length - 1];
    setEditorUndoStack((prev) => prev.slice(0, -1));
    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      canvas.getContext('2d')?.drawImage(img, 0, 0);
    };
    img.src = lastSnap;
  };

  const handleCropSquare = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    pushEditorUndoSnapshot();
    const size = Math.min(canvas.width, canvas.height);
    const imgData = ctx.getImageData((canvas.width - size) / 2, (canvas.height - size) / 2, size, size);
    canvas.width = size;
    canvas.height = size;
    ctx.putImageData(imgData, 0, 0);
  };

  const handleApplyFilterGrayscale = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    pushEditorUndoSnapshot();
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const avg = (d[i] + d[i + 1] + d[i + 2]) / 3;
      d[i] = avg;
      d[i + 1] = avg;
      d[i + 2] = avg;
    }
    ctx.putImageData(imgData, 0, 0);
  };

  const handleSaveEditedPhoto = () => {
    const canvas = canvasRef.current;
    if (canvas && canvas.width > 0 && canvas.height > 0) {
      try {
        const outCanvas = document.createElement('canvas');
        outCanvas.width = canvas.width;
        outCanvas.height = canvas.height;
        const outCtx = outCanvas.getContext('2d');
        if (outCtx) {
          outCtx.fillStyle = '#ffffff';
          outCtx.fillRect(0, 0, outCanvas.width, outCanvas.height);
          outCtx.drawImage(canvas, 0, 0);
          const dataUrl = outCanvas.toDataURL('image/jpeg', 0.88);
          if (dataUrl && dataUrl.startsWith('data:image/')) {
            setMsgMediaUrl(dataUrl);
          }
        }
      } catch {
        // Keep existing msgMediaUrl if canvas was tainted by cross-origin image
      }
    }
    setIsPhotoEditorOpen(false);
  };

  const handleShareApp = async () => {
    const emojiCode = activeEmojiLink?.emojiCode || '🔐🟢💬✨🚀';
    const title = activeEmojiLink?.title || 'Choy Chat Live App';
    const targetUrl = activeEmojiLink?.targetUrl || window.location.href;
    const iconUrl = activeEmojiLink?.iconUrl || DEFAULT_AVATAR;
    const result = await shareEmojiLinkWithAppImage({
      emojiCode,
      title,
      targetUrl,
      iconUrl,
    });
    if (result.method === 'clipboard') {
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    }
  };

  useEffect(() => {
    if (!currentUser) {
      setIsActiveAgent(false);
      return;
    }
    let active = true;
    const headers: Record<string, string> = {};
    if (authToken) headers.Authorization = `Bearer ${authToken}`;
    fetch('/api/choy/agents/duty-status', {
      headers,
      credentials: 'same-origin',
      cache: 'no-store',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.ok) return;
        setIsActiveAgent(Boolean(data.isAgent));
      })
      .catch(() => {
        // Ignore transient status lookup errors
      });
    return () => {
      active = false;
    };
  }, [currentUser, authToken, agentSyncTick]);

  const buildLedgerCsvText = () => {
    const headers = ['Name', '5H Qty', '5H Type', 'Bulig', 'Point 5', 'Half Sack', 'One Sack', 'Balance', 'Total'];
    const rows = ledgerRows.map((r) => [
      `"${String(r.name || '').replace(/"/g, '""')}"`,
      r.fiveH,
      r.fiveHType,
      r.bulig,
      r.point5,
      r.halfSack,
      r.oneSack,
      r.bal,
      calculateRowTotal(r),
    ]);
    return [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
  };

  const handleDownloadLedgerCSV = () => {
    const csvText = buildLedgerCsvText();
    const fileName = `choychat_ledger_${new Date().toISOString().slice(0, 10)}.csv`;
    void exportAndLogCsv({
      title: 'Milestone Ledger CSV',
      fileName,
      source: 'Milestone Ledger',
      csvContent: csvText,
      rowCount: ledgerRows.length,
      authToken: authToken || undefined,
    });
    showNotice('Ledger CSV exported & saved to Admin CSV Diary.');
  };

  const handleCopyLedgerCSV = async () => {
    const csvText = buildLedgerCsvText();
    const ok = await copyCsvToClipboard(csvText);
    if (ok) {
      setCopiedLedgerCsv(true);
      showNotice('Ledger CSV copied to clipboard.');
      window.setTimeout(() => setCopiedLedgerCsv(false), 2000);
    } else {
      showNotice('Could not copy CSV to clipboard.');
    }
  };

  const handleExportAccountingLedgerCSV = async () => {
    try {
      await fetchSyncedState(true);
    } catch {}
    const headers = ['Choy Chat Accounting Ledger Report', new Date().toISOString()];
    const colHeaders = ['Record ID', 'Member Name', '5H Qty', '5H Type', 'Bulig Qty', 'Point 5 Qty', 'Half Sack Qty', 'One Sack Qty', 'Balance (PHP)', 'Calculated Total'];
    const rows = ledgerRows.map((r) => [
      r.id,
      `"${String(r.name || '').replace(/"/g, '""')}"`,
      r.fiveH,
      r.fiveHType,
      r.bulig,
      r.point5,
      r.halfSack,
      r.oneSack,
      r.bal,
      calculateRowTotal(r),
    ]);
    const summaryRow = ['TOTALS', '', ledgerRows.reduce((s, r) => s + r.fiveH, 0), '', ledgerRows.reduce((s, r) => s + r.bulig, 0), ledgerRows.reduce((s, r) => s + r.point5, 0), ledgerRows.reduce((s, r) => s + r.halfSack, 0), ledgerRows.reduce((s, r) => s + r.oneSack, 0), ledgerRows.reduce((s, r) => s + r.bal, 0), ledgerRows.reduce((s, r) => s + calculateRowTotal(r), 0)];

    const csvText = [headers.join(','), colHeaders.join(','), ...rows.map((e) => e.join(',')), summaryRow.join(',')].join('\n');
    const fileName = `choychat_accounting_ledger_export_${new Date().toISOString().slice(0, 10)}.csv`;
    void exportAndLogCsv({
      title: 'Accounting Ledger Full Report',
      fileName,
      source: 'Accounting Ledger',
      csvContent: csvText,
      rowCount: ledgerRows.length,
      authToken: authToken || undefined,
    });
    showNotice('Full accounting ledger CSV exported & logged to Admin CSV Diary.');
  };

  const handleDownloadLedgerPDF = () => {
    try {
      const doc = new jsPDF();
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.text('Choy Chat - Milestone Ledger & Inventory Report', 14, 20);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 26);
      doc.text(`Total Records: ${ledgerRows.length}`, 14, 32);

      let startY = 40;
      doc.setFont('helvetica', 'bold');
      doc.text('Name', 14, startY);
      doc.text('5H', 70, startY);
      doc.text('Type', 90, startY);
      doc.text('Bulig', 110, startY);
      doc.text('Pt.5', 130, startY);
      doc.text('Bal', 150, startY);
      doc.text('Total', 175, startY);

      doc.setFont('helvetica', 'normal');
      startY += 6;
      doc.line(14, startY, 195, startY);
      startY += 6;

      ledgerRows.forEach((r) => {
        if (startY > 280) {
          doc.addPage();
          startY = 20;
        }
        const rowTotal = calculateRowTotal(r);
        doc.text(String(r.name || '').substring(0, 25), 14, startY);
        doc.text(String(r.fiveH || 0), 70, startY);
        doc.text(String(r.fiveHType || ''), 90, startY);
        doc.text(String(r.bulig || 0), 110, startY);
        doc.text(String(r.point5 || 0), 130, startY);
        doc.text(String(r.bal || 0), 150, startY);
        doc.text(String(rowTotal || 0), 175, startY);
        startY += 8;
      });

      doc.save(`choychat_ledger_${new Date().toISOString().slice(0, 10)}.pdf`);
    } catch (err) {
      console.error('PDF generation error:', err);
      alert('Could not generate PDF report.');
    }
  };

  const totalBlue = ledgerRows
    .filter((r) => r.fiveHType === 'blue')
    .reduce((sum, r) => sum + calculateRowTotal(r), 0);

  const totalRed = ledgerRows
    .filter((r) => r.fiveHType === 'red')
    .reduce((sum, r) => sum + Math.abs(calculateRowTotal(r)), 0);

  const inventoryMetrics = React.useMemo(() => {
    let sum5H = 0;
    let sum5HBlue = 0;
    let sum5HRed = 0;
    let blueRowCount = 0;
    let redRowCount = 0;
    let blueUnits = 0;
    let redUnits = 0;
    let sumBulig = 0;
    let sumPoint5 = 0;
    let sumHalfSack = 0;
    let sumOneSack = 0;
    let sumBal = 0;
    let grandTotal = 0;

    for (const r of ledgerRows) {
      const q5H = Number(r.fiveH) || 0;
      const qBulig = Number(r.bulig) || 0;
      const qPoint5 = Number(r.point5) || 0;
      const qHalfSack = Number(r.halfSack) || 0;
      const qOneSack = Number(r.oneSack) || 0;
      const rowUnits = q5H + qBulig + qPoint5 + qHalfSack + qOneSack;

      sum5H += q5H;
      if (r.fiveHType === 'blue') {
        sum5HBlue += q5H;
        blueRowCount += 1;
        blueUnits += rowUnits;
      } else {
        sum5HRed += q5H;
        redRowCount += 1;
        redUnits += rowUnits;
      }
      sumBulig += qBulig;
      sumPoint5 += qPoint5;
      sumHalfSack += qHalfSack;
      sumOneSack += qOneSack;
      sumBal += Number(r.bal) || 0;
      grandTotal += calculateRowTotal(r);
    }

    const totalUnits = sum5H + sumBulig + sumPoint5 + sumHalfSack + sumOneSack;
    const value5H = sum5H * unitPrices.fiveH;
    const value5HBlue = sum5HBlue * unitPrices.fiveH;
    const value5HRed = sum5HRed * unitPrices.fiveH;
    const valueBulig = sumBulig * unitPrices.bulig;
    const valuePoint5 = sumPoint5 * unitPrices.point5;
    const valueHalfSack = sumHalfSack * unitPrices.halfSack;
    const valueOneSack = sumOneSack * unitPrices.oneSack;
    const totalInventoryValue = value5H + valueBulig + valuePoint5 + valueHalfSack + valueOneSack;

    return {
      sum5H,
      sum5HBlue,
      sum5HRed,
      blueRowCount,
      redRowCount,
      blueUnits,
      redUnits,
      sumBulig,
      sumPoint5,
      sumHalfSack,
      sumOneSack,
      sumBal,
      totalUnits,
      value5H,
      value5HBlue,
      value5HRed,
      valueBulig,
      valuePoint5,
      valueHalfSack,
      valueOneSack,
      totalInventoryValue,
      grandTotal,
    };
  }, [ledgerRows, unitPrices]);

  const filteredLedgerRows = React.useMemo(() => {
    const q = ledgerSearchQuery.trim().toLowerCase();
    return ledgerRows.filter((r) => {
      if (ledgerColorFilter !== 'all' && r.fiveHType !== ledgerColorFilter) return false;
      if (q && !r.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [ledgerRows, ledgerSearchQuery, ledgerColorFilter]);

  const topLeaderboard: LeaderboardItem[] =
    leaderboard.length > 0
      ? leaderboard
      : [...ledgerRows]
          .map((r) => ({ id: r.id, name: r.name, total: calculateRowTotal(r) }))
          .sort((a, b) => b.total - a.total);

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredUsers = visibleUsersList.filter((u) => {
    if (!normalizedSearch) return true;
    const handle = `@${u.name.toLowerCase().replace(/[^a-z0-9]+/g, '')}`;
    const roleLabel = u.role === 'admin' ? 'admin' : 'member active';
    const canSearchPhone =
      (isAdmin || u.id === currentUser?.id) &&
      Boolean(u.phone) &&
      u.phone.toLowerCase() !== 'member';
    return (
      u.name.toLowerCase().includes(normalizedSearch) ||
      handle.includes(normalizedSearch) ||
      roleLabel.includes(normalizedSearch) ||
      (canSearchPhone && u.phone.toLowerCase().includes(normalizedSearch))
    );
  });

  const getNewsfeedLabel = (nf?: PostNewsfeed) => {
    if (!isAdmin) return 'Newsfeed';
    if (nf === 'feed_b') return newsfeedConfig.feedBTitle;
    if (nf === 'feed_c') return newsfeedConfig.feedCTitle;
    if (nf === 'feed_bc') return `B & C (${newsfeedConfig.feedBTitle} & ${newsfeedConfig.feedCTitle})`;
    if (nf === 'both') return 'All Channels';
    return newsfeedConfig.feedATitle;
  };

  const getAnnouncementTargetLabel = (target: StudioAnnouncementTarget) => {
    if (target === 'feed_a') return newsfeedConfig.feedATitle;
    if (target === 'feed_b') return newsfeedConfig.feedBTitle;
    if (target === 'feed_c') return newsfeedConfig.feedCTitle;
    if (target === 'feed_bc') return `B & C (${newsfeedConfig.feedBTitle} & ${newsfeedConfig.feedCTitle})`;
    return 'All Newsfeeds';
  };

  const doesChannelMatchTarget = (viewerChannel: SelectableNewsfeed, target: StudioAnnouncementTarget) => {
    if (target === 'all') return true;
    const toSet = (val: string) => {
      if (val === 'feed_b') return ['b'];
      if (val === 'feed_c') return ['c'];
      if (val === 'feed_bc') return ['b', 'c'];
      return ['a'];
    };
    const vSet = toSet(viewerChannel);
    const tSet = toSet(target);
    return vSet.some((c) => tSet.includes(c));
  };

  const visibleAnnouncements = announcements
    .filter((a) => a.active)
    .filter((a) => {
      if (isAdmin) {
        if (adminNewsfeedFilter === 'all') return true;
        return doesChannelMatchTarget(adminNewsfeedFilter, a.target);
      }
      const myNf: SelectableNewsfeed = currentUser?.newsfeed || 'feed_a';
      return doesChannelMatchTarget(myNf, a.target);
    });

  useEffect(() => {
    if (bannerPaused || visibleAnnouncements.length <= 1) return;
    const timer = window.setInterval(() => {
      setBannerSlideIndex((prev) => (prev + 1) % visibleAnnouncements.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [bannerPaused, visibleAnnouncements.length]);

  const filteredPosts = posts
    .filter((p) => !blockedUsers.includes(p.author.name))
    .filter((p) => {
      if (!isAdmin || adminNewsfeedFilter === 'all') return true;
      const postNf = p.newsfeed || 'feed_a';
      if (postNf === 'both') return true;
      if (adminNewsfeedFilter === 'feed_b') return postNf === 'feed_b' || postNf === 'feed_bc';
      if (adminNewsfeedFilter === 'feed_c') return postNf === 'feed_c' || postNf === 'feed_bc';
      return postNf === adminNewsfeedFilter;
    })
    .filter((p) => {
      if (!normalizedSearch) return true;
      return (
        p.content.toLowerCase().includes(normalizedSearch) ||
        p.author.name.toLowerCase().includes(normalizedSearch) ||
        p.author.handle.toLowerCase().includes(normalizedSearch)
      );
    });

  const imageFeedPosts = filteredPosts.filter((p) => p.mediaType === 'image' && Boolean(p.mediaUrl));
  const videoFeedPosts = filteredPosts.filter((p) => p.mediaType === 'video' && Boolean(p.mediaUrl));
  const reelFeedPosts = filteredPosts.filter((p) => p.category === 'reel');
  const categoryFilteredPosts =
    feedCategoryFilter === 'image'
      ? imageFeedPosts
      : feedCategoryFilter === 'video'
      ? videoFeedPosts
      : feedCategoryFilter === 'reel'
      ? reelFeedPosts
      : filteredPosts;

  const feedPeopleList = visibleUsersList
    .filter((u) => !blockedUsers.includes(u.name))
    .filter((u) => {
      if (!isAdmin || adminNewsfeedFilter === 'all') return true;
      const uNf = u.newsfeed || 'feed_a';
      if (adminNewsfeedFilter === 'feed_b') return uNf === 'feed_b' || uNf === 'feed_bc';
      if (adminNewsfeedFilter === 'feed_c') return uNf === 'feed_c' || uNf === 'feed_bc';
      return uNf === adminNewsfeedFilter;
    })
    .filter((u) => {
      if (!normalizedSearch) return true;
      return (
        u.name.toLowerCase().includes(normalizedSearch) ||
        u.phone.toLowerCase().includes(normalizedSearch)
      );
    });

  const filteredChatRooms = normalizedSearch
    ? chatRoomsList.filter((room) =>
        getRoomDisplayName(room, chatGroups).toLowerCase().includes(normalizedSearch) ||
        room.toLowerCase().includes(normalizedSearch)
      )
    : chatRoomsList;

  const unreadChatRoomsCount = chatRoomsList.filter((room) => {
    if (manuallyUnreadRooms[room]) return true;
    const latestMsg = getLatestMessageForRoom(room);
    return latestMsg ? seenRoomMap[room] !== latestMsg.id && room !== activeChat : false;
  }).length;

  // Automatically record analytical views for visible Newsfeed posts once per session per post
  const visibleFeedPostIdsKey =
    activeTab === 'feed' && feedCategoryFilter !== 'people' && feedCategoryFilter !== 'music'
      ? categoryFilteredPosts.map((p) => p.id).join(',')
      : '';
  useEffect(() => {
    if (!authToken || !currentUser || activeTab !== 'feed' || !visibleFeedPostIdsKey) return;
    const ids = visibleFeedPostIdsKey.split(',').filter(Boolean);
    const unseen = ids.filter((id) => !viewedPostIdsRef.current.has(id));
    if (unseen.length === 0) return;
    unseen.forEach((id) => viewedPostIdsRef.current.add(id));
    setPosts((prev) =>
      prev.map((post) => {
        if (!unseen.includes(post.id)) return post;
        const alreadyViewer = post.viewedBy.includes(currentUser.id);
        return {
          ...post,
          views: post.views + 1,
          viewedBy: alreadyViewer ? post.viewedBy : [...post.viewedBy, currentUser.id],
        };
      })
    );
    void apiFetch('/api/choy/posts/views', {
      method: 'POST',
      body: JSON.stringify({ postIds: unseen }),
    }).catch(() => {});
  }, [authToken, currentUser?.id, activeTab, visibleFeedPostIdsKey, apiFetch]);

  const postAnalyticsSummary = React.useMemo(() => {
    const visible = posts.filter((p) => !blockedUsers.includes(p.author.name));
    let totalViews = 0;
    let totalLikes = 0;
    let totalComments = 0;
    let totalShares = 0;
    const uniqueViewerSet = new Set<string>();

    const ranked = visible
      .map((p) => {
        const views = Math.max(0, p.views || 0);
        const uniqueReach = p.viewedBy.length;
        const likes = p.likes.length;
        const comments = p.comments.length;
        const shares = Math.max(0, p.shares || 0);
        const interactions = likes + comments + shares;
        const engagementRate = views > 0 ? Math.min(999, Math.round((interactions / views) * 100)) : 0;

        totalViews += views;
        totalLikes += likes;
        totalComments += comments;
        totalShares += shares;
        p.viewedBy.forEach((uid) => uniqueViewerSet.add(uid));

        return {
          post: p,
          views,
          uniqueReach,
          likes,
          comments,
          shares,
          interactions,
          engagementRate,
          score: views + interactions * 3,
        };
      })
      .sort((a, b) => b.score - a.score);

    const totalInteractions = totalLikes + totalComments + totalShares;
    const avgEngagementRate =
      totalViews > 0 ? Math.min(999, Math.round((totalInteractions / totalViews) * 100)) : 0;
    const maxViews = ranked.length > 0 ? Math.max(1, ...ranked.map((r) => r.views)) : 1;

    return {
      totalPosts: visible.length,
      totalViews,
      totalUniqueViewers: uniqueViewerSet.size,
      totalLikes,
      totalComments,
      totalShares,
      totalInteractions,
      avgEngagementRate,
      maxViews,
      ranked,
    };
  }, [posts, blockedUsers]);

  // Loading state while checking server status
  if (!authChecked) {
    return (
      <div className="fixed inset-0 bg-[#F8FAFC] dark:bg-[#040717] text-slate-950 dark:text-slate-100 flex flex-col items-center justify-center gap-3.5 p-4">
        <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-[#1D4ED8] dark:border-blue-500/60 bg-[#0A1124] p-1 shadow-xl">
          <img src={DEFAULT_AVATAR} alt="Choy Chat" className="w-full h-full object-contain rounded-xl" />
        </div>
        <div className="flex items-center gap-2 text-xs text-[#1D4ED8] dark:text-sky-400 font-semibold">
          <Loader2 className="w-4 h-4 animate-spin text-[#2563EB] dark:text-sky-400" /> Connecting to Choy Chat...
        </div>
      </div>
    );
  }

  // Public SEO Landing Page, Blog, Dynamic Pages & Customer Registration / Sign In Portal (Accessible without login)
  if (!authToken || !currentUser) {
    return (
      <PublicLandingPortal
        resolvedTheme={resolvedTheme}
        toggleLightDark={toggleLightDark}
        needsAdminSetup={needsAdminSetup}
        storageMode={storageMode}
        storageStatus={storageStatus}
        authMode={authMode}
        setAuthMode={setAuthMode}
        authName={authName}
        setAuthName={setAuthName}
        authPhone={authPhone}
        setAuthPhone={setAuthPhone}
        authPin={authPin}
        setAuthPin={setAuthPin}
        showAuthPin={showAuthPin}
        setShowAuthPin={setShowAuthPin}
        authSubmitting={authSubmitting}
        loginError={loginError}
        setLoginError={setLoginError}
        onLoginSubmit={handleAuthSubmit}
        onFirstRunAdminSubmit={handleFirstRunAdminSetup}
        onCustomerRegisterSubmit={handleCustomerRegister}
      />
    );
  }

  return (
    <div className={`fixed inset-0 ${theme.appShellBg} flex flex-col md:flex-row overflow-hidden text-sm transition-colors`}>
      <input
        ref={profileAvatarInputRef}
        type="file"
        accept="image/*"
        onChange={handleProfileAvatarSelect}
        className="hidden"
      />
      {/* INCOMING LIVE VIDEO CALL BANNER (1-on-1 & GROUP VIDEO CALL) */}
      {incomingCall && !isInVideoCall && (() => {
        const callerAvatar = getUserAvatar({ id: incomingCall.fromUserId, name: incomingCall.fromUserName });
        const isIncomingGroup = incomingCall.callMode === 'group';
        const callTitle = isIncomingGroup
          ? incomingCall.groupName || getRoomDisplayName(incomingCall.roomId, chatGroups)
          : incomingCall.fromUserName;
        return (
        <div
          onClick={() => {
            if (callRingtoneBlocked) {
              void playSingleRingtoneBurst();
            }
          }}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[60] w-[94%] max-w-md bg-emerald-950/95 border-2 border-emerald-400 rounded-2xl p-4 shadow-2xl text-white backdrop-blur-md"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative w-12 h-12 rounded-full bg-emerald-900 border-2 border-emerald-400 overflow-hidden shrink-0 shadow-md">
                <img
                  src={callerAvatar}
                  alt={incomingCall.fromUserName}
                  className={`w-full h-full ${isCustomAvatar(callerAvatar) ? 'object-cover' : 'object-contain'}`}
                />
                <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-emerald-950 animate-ping" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider font-bold text-emerald-300 flex items-center gap-1">
                  {isIncomingGroup ? <Users className="w-3 h-3" /> : <Video className="w-3 h-3" />}
                  {isIncomingGroup ? 'Incoming Group Video Call' : 'Incoming Video Call'}
                </div>
                <div className="text-sm font-black truncate">{callTitle}</div>
                <div className="text-[10px] text-emerald-200/80 truncate">
                  {callRingtoneBlocked
                    ? 'Tap banner to play ringtone'
                    : isIncomingGroup
                    ? `Started by ${incomingCall.fromUserName} · Tap Join`
                    : 'Tap Accept to join live video'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={declineIncomingCall}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1 shadow"
              >
                <PhoneOff className="w-4 h-4" /> Decline
              </button>
              <button
                type="button"
                onClick={acceptIncomingCall}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black flex items-center gap-1 shadow"
              >
                <PhoneCall className="w-4 h-4" /> {isIncomingGroup ? 'Join Call' : 'Accept'}
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* LIVE INCOMING MESSAGE POPUP NOTIFICATION (WITH SENDER PROFILE PIC & TUNE) */}
      {liveMsgBanner &&
        !incomingCall &&
        !(activeTab === 'messages' && activeChat.trim().toLowerCase() === liveMsgBanner.room.trim().toLowerCase()) && (() => {
          const senderAvatar = getUserAvatar({ name: liveMsgBanner.sender });
          return (
          <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[55] w-[92%] max-w-md bg-white dark:bg-emerald-950/95 border-2 border-emerald-400 rounded-2xl p-3 shadow-2xl backdrop-blur-md flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900 border border-emerald-400/70 overflow-hidden shrink-0 shadow-xs">
                <img
                  src={senderAvatar}
                  alt={liveMsgBanner.sender}
                  className={`w-full h-full ${isCustomAvatar(senderAvatar) ? 'object-cover' : 'object-contain'}`}
                />
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-white dark:border-emerald-950" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-300 flex items-center gap-1">
                  <Bell className="w-3 h-3" /> New Message
                </div>
                <div className="text-xs font-black text-emerald-950 dark:text-white truncate">
                  {liveMsgBanner.sender}
                </div>
                <div className="text-[11px] text-emerald-700 dark:text-emerald-200 truncate">
                  {liveMsgBanner.preview}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setActiveChat(liveMsgBanner.room);
                  setActiveTab('messages');
                  setLiveMsgBanner(null);
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[11px] font-bold"
              >
                Open
              </button>
              <button
                type="button"
                onClick={() => setLiveMsgBanner(null)}
                className="p-1 text-emerald-700 dark:text-emerald-300 hover:text-emerald-950 dark:hover:text-white"
                aria-label="Dismiss"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          );
        })()}

      {/* REAL LIVE WEBRTC VIDEO CALL MODAL (1-on-1 & MULTI-PARTICIPANT GROUP CALL) */}
      {isInVideoCall && (
        <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col items-center justify-center p-3 sm:p-5">
          <div className="relative w-full max-w-5xl flex-1 min-h-0 max-h-[76dvh] bg-slate-900 rounded-3xl overflow-hidden border border-emerald-500/40 flex items-center justify-center shadow-2xl">
            <GroupVideoCallGrid
              peers={remotePeers}
              isGroupCall={isGroupCallMode}
              callTitle={callPartnerName || getRoomDisplayName(activeChat, chatGroups)}
              callStatus={callStatus}
              callError={callError}
              callPeerOfflineHint={callPeerOfflineHint}
              defaultAvatar={DEFAULT_AVATAR}
              onRetry={() => startVideoCall(callRoomIdRef.current || activeChat)}
            />

            {/* Top Call Header, Network Signal Strength & Prominent Duration Timer HUD */}
            <div className="absolute top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-4 flex flex-wrap items-start justify-between gap-2.5 pointer-events-none z-10">
              <div className="flex flex-wrap items-center gap-2 max-w-full">
                <div className="px-3.5 py-2 rounded-2xl bg-slate-950/82 border border-white/15 backdrop-blur-md text-white text-xs sm:text-sm font-semibold flex items-center gap-2.5 shadow-lg max-w-full">
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      callStatus === 'connected'
                        ? 'bg-emerald-400'
                        : callStatus === 'error'
                        ? 'bg-red-500'
                        : 'bg-amber-400 motion-safe:animate-pulse'
                    }`}
                  />
                  {isGroupCallMode && <Users className="w-4 h-4 text-emerald-300 shrink-0" />}
                  <span className="truncate max-w-[140px] sm:max-w-[220px]">
                    {callPartnerName || getRoomDisplayName(activeChat, chatGroups)}
                  </span>
                  <span className="text-[11px] font-medium text-slate-300 shrink-0">
                    {isGroupCallMode
                      ? `${remotePeers.length + 1} in call`
                      : callStatus === 'connected'
                      ? 'Connected'
                      : callStatus === 'error'
                      ? 'Error'
                      : callStatus === 'ringing'
                      ? 'Connecting'
                      : 'Calling'}
                  </span>
                </div>

                <CallSignalIndicator quality={callNetworkQuality} />
              </div>

              <CallDurationTimer
                elapsedSec={callElapsedSec}
                limitSec={callTimeLimitSec}
                isConnected={callStatus === 'connected'}
                onChangeLimit={(next) => setCallTimeLimitSec(next)}
                onExtendFiveMin={() =>
                  setCallTimeLimitSec((prev) => Math.max(prev ?? callElapsedSec, callElapsedSec) + 5 * 60)
                }
              />
            </div>

            {/* Local Self Camera / Shared Screen Live Preview (PiP) */}
            <div className="absolute bottom-4 right-4 w-28 h-40 sm:w-44 sm:h-28 bg-slate-950 rounded-2xl overflow-hidden border-2 border-emerald-400/80 shadow-xl flex items-center justify-center">
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className={`w-full h-full ${isScreenSharing ? 'object-contain' : 'object-cover'} ${
                  !isScreenSharing && cameraFacing === 'user' ? 'scale-x-[-1]' : ''
                } ${isVideoMuted && !isScreenSharing ? 'hidden' : 'block'}`}
              />
              {isVideoMuted && !isScreenSharing && (
                <div className="flex flex-col items-center gap-1 text-[10px] text-slate-300 p-2 text-center">
                  <VideoOff className="w-5 h-5 text-red-400" />
                  <span>Camera Off</span>
                </div>
              )}
              <span className="absolute bottom-1 left-1.5 px-1.5 py-0.5 rounded bg-slate-950/80 text-[9px] font-bold text-emerald-200 max-w-[calc(100%-12px)] truncate">
                {isScreenSharing
                  ? 'Your Screen'
                  : callBgPreset !== 'none'
                  ? `You · ${
                      callBgPreset === 'custom'
                        ? 'Custom BG'
                        : VIDEO_BACKGROUND_OPTIONS.find((o) => o.id === callBgPreset)?.label || 'Effect'
                    }`
                  : 'You'}
              </span>
            </div>
          </div>

          <VideoBackgroundPicker
            isOpen={isBgPickerOpen && !isScreenSharing}
            activePreset={callBgPreset}
            customImageUrl={callBgCustomImageUrl}
            isApplying={isApplyingCallBg}
            onSelectPreset={(preset, url) => void applyVideoBackground(preset, url)}
            onClose={() => setIsBgPickerOpen(false)}
          />

          {/* Live Call Controls */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5 mt-3 sm:mt-4 px-2 shrink-0">
            <button
              type="button"
              onClick={toggleCallAudio}
              className={`min-h-[48px] min-w-[48px] p-3.5 sm:p-4 rounded-full transition shadow-lg ${
                isAudioMuted ? 'bg-red-500 text-white' : 'bg-slate-800 hover:bg-slate-700 text-white'
              }`}
              title={isAudioMuted ? 'Unmute Microphone' : 'Mute Microphone'}
              aria-label={isAudioMuted ? 'Unmute Microphone' : 'Mute Microphone'}
            >
              {isAudioMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={toggleCallVideo}
              disabled={isScreenSharing}
              className={`min-h-[48px] min-w-[48px] p-3.5 sm:p-4 rounded-full transition shadow-lg disabled:opacity-50 ${
                isVideoMuted && !isScreenSharing ? 'bg-red-500 text-white' : 'bg-slate-800 hover:bg-slate-700 text-white'
              }`}
              title={isScreenSharing ? 'Stop screen sharing to toggle camera' : isVideoMuted ? 'Turn Camera On' : 'Turn Camera Off'}
              aria-label={isVideoMuted ? 'Turn Camera On' : 'Turn Camera Off'}
            >
              {isVideoMuted && !isScreenSharing ? <VideoOff className="w-5 h-5" /> : <Camera className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={flipCallCamera}
              disabled={isScreenSharing}
              className="min-h-[48px] min-w-[48px] p-3.5 sm:p-4 rounded-full bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white transition shadow-lg"
              title={isScreenSharing ? 'Stop screen sharing before switching camera' : 'Switch Front / Back Camera'}
              aria-label="Switch Front / Back Camera"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setIsBgPickerOpen((prev) => !prev)}
              disabled={isScreenSharing}
              className={`min-h-[48px] px-4 py-3.5 rounded-full inline-flex items-center gap-2 text-xs font-bold whitespace-nowrap transition shadow-lg disabled:opacity-50 ${
                callBgPreset !== 'none' || isBgPickerOpen
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  : 'bg-slate-800 hover:bg-slate-700 text-white'
              }`}
              title={isScreenSharing ? 'Stop screen sharing to adjust camera background' : 'Blur or Select Camera Background'}
              aria-label="Background Effects"
              aria-expanded={isBgPickerOpen && !isScreenSharing}
            >
              <Layers className="w-5 h-5 shrink-0" />
              <span>Background</span>
            </button>
            <button
              type="button"
              onClick={toggleScreenShare}
              className={`min-h-[48px] px-4 py-3.5 rounded-full inline-flex items-center gap-2 text-xs font-bold whitespace-nowrap transition shadow-lg ${
                isScreenSharing
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  : 'bg-slate-800 hover:bg-slate-700 text-white'
              }`}
              title={isScreenSharing ? 'Stop Sharing Screen' : 'Share Screen (Window or Tab)'}
              aria-label={isScreenSharing ? 'Stop Sharing Screen' : 'Share Screen'}
            >
              {isScreenSharing ? <ScreenShareOff className="w-5 h-5 shrink-0" /> : <ScreenShare className="w-5 h-5 shrink-0" />}
              <span>{isScreenSharing ? 'Stop Sharing' : 'Share Screen'}</span>
            </button>
            <button
              type="button"
              onClick={() => endVideoCall(true)}
              className="min-h-[48px] min-w-[48px] p-4 rounded-full bg-red-600 text-white hover:bg-red-700 shadow-lg transition"
              title="End Call"
              aria-label="End Call"
            >
              <PhoneOff className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}

      {/* PHOTO EDITOR MODAL */}
      {isPhotoEditorOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 flex flex-col items-center justify-center p-4">
          <div className="bg-emerald-50 dark:bg-emerald-950 border border-emerald-500/50 rounded-3xl p-5 max-w-lg w-full space-y-4 shadow-2xl">
            <div className="flex justify-between items-center border-b border-emerald-200 dark:border-emerald-800 pb-3">
              <h3 className="text-sm font-bold text-emerald-950 dark:text-white uppercase flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" /> Photo Editor (Draw & Crop)
              </h3>
              <button type="button" onClick={() => setIsPhotoEditorOpen(false)} className="text-emerald-700/80 dark:text-slate-400 hover:text-emerald-950 dark:hover:text-white">
                ✕
              </button>
            </div>

            <div className="flex items-center justify-center bg-white dark:bg-slate-900 p-2 rounded-2xl border border-emerald-200 dark:border-emerald-800 overflow-hidden">
              <canvas
                ref={canvasRef}
                onPointerDown={startDrawing}
                onPointerMove={draw}
                onPointerUp={stopDrawing}
                onPointerCancel={stopDrawing}
                onPointerLeave={stopDrawing}
                className="block max-w-full max-h-[48vh] w-auto h-auto rounded touch-none select-none cursor-crosshair"
              />
            </div>

            {/* Brush Color & Thickness Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs px-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200 mr-1">Pen:</span>
                {['#10b981', '#ef4444', '#facc15', '#38bdf8', '#ffffff', '#0f172a'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setDrawColor(c)}
                    aria-label={`Select color ${c}`}
                    className={`w-6 h-6 rounded-full border-2 transition ${
                      drawColor === c ? 'border-emerald-400 scale-110 shadow' : 'border-slate-300 dark:border-slate-700'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                {[3, 6, 11].map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setDrawWidth(w)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                      drawWidth === w
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-emerald-100/80 dark:bg-emerald-900 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700'
                    }`}
                  >
                    {w === 3 ? 'Thin' : w === 6 ? 'Med' : 'Bold'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleUndoEditor}
                  disabled={editorUndoStack.length === 0}
                  className="px-3 py-1.5 bg-amber-100 dark:bg-amber-900/40 border border-amber-300 dark:border-amber-600/50 rounded-xl text-amber-900 dark:text-amber-200 hover:bg-amber-200 font-semibold disabled:opacity-40"
                >
                  Undo
                </button>
                <button
                  type="button"
                  onClick={handleCropSquare}
                  className="px-3 py-1.5 bg-emerald-100/80 dark:bg-emerald-900 border border-emerald-300 dark:border-emerald-700 rounded-xl text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-800 font-semibold"
                >
                  Square Crop
                </button>
                <button
                  type="button"
                  onClick={handleApplyFilterGrayscale}
                  className="px-3 py-1.5 bg-emerald-100/80 dark:bg-emerald-900 border border-emerald-300 dark:border-emerald-700 rounded-xl text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-800 font-semibold"
                >
                  Grayscale
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPhotoEditorOpen(false)}
                  className="px-3 py-1.5 bg-slate-800 text-slate-300 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveEditedPhoto}
                  className="px-4 py-1.5 bg-emerald-400 text-slate-950 font-bold rounded-xl shadow"
                >
                  Save & Apply
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SHARED MEDIA GALLERY MODAL */}
      {isMediaGalleryOpen &&
        (() => {
          const scopedMedia = messages.filter(
            (m) =>
              Boolean(m.mediaUrl) &&
              !blockedUsers.includes(m.sender) &&
              (galleryScope === 'all' || messageBelongsToRoom(m, activeChat, currentUser?.name || ''))
          );
          const counts = {
            all: scopedMedia.length,
            image: scopedMedia.filter((m) => m.mediaType === 'image').length,
            video: scopedMedia.filter((m) => m.mediaType === 'video').length,
            audio: scopedMedia.filter((m) => m.mediaType === 'audio').length
          };
          const filteredGallery =
            galleryFilter === 'all' ? scopedMedia : scopedMedia.filter((m) => m.mediaType === galleryFilter);
          return (
            <div className="fixed inset-0 z-50 bg-slate-950/90 flex flex-col items-center justify-center p-4">
              <div className="bg-emerald-50 dark:bg-emerald-950 border border-emerald-500/50 rounded-3xl p-5 max-w-2xl w-full space-y-4 shadow-2xl max-h-[88vh] flex flex-col">
                <div className="flex flex-wrap justify-between items-center gap-2 border-b border-emerald-200 dark:border-emerald-800 pb-3 shrink-0">
                  <h3 className="text-sm font-bold text-emerald-950 dark:text-white uppercase flex items-center gap-2">
                    {galleryFilter === 'video' ? (
                      <Video className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    )}
                    {galleryFilter === 'video' ? 'Shared Videos' : 'Media Gallery'} (
                    {galleryScope === 'all' ? 'All Chats' : activeChat})
                  </h3>
                  <div className="flex items-center gap-2">
                    <div className="flex rounded-lg bg-white dark:bg-emerald-900/80 border border-emerald-300 dark:border-emerald-700 p-0.5 text-[10px]">
                      <button
                        type="button"
                        onClick={() => setGalleryScope('chat')}
                        className={`px-2 py-1 rounded-md font-bold transition ${
                          galleryScope === 'chat' ? 'bg-emerald-400 text-slate-950' : 'text-emerald-200'
                        }`}
                      >
                        {activeChat}
                      </button>
                      <button
                        type="button"
                        onClick={() => setGalleryScope('all')}
                        className={`px-2 py-1 rounded-md font-bold transition ${
                          galleryScope === 'all' ? 'bg-emerald-400 text-slate-950' : 'text-emerald-200'
                        }`}
                      >
                        All Chats
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedGalleryVideo(null);
                        setIsMediaGalleryOpen(false);
                      }}
                      className="text-emerald-800 dark:text-slate-300 hover:text-emerald-950 dark:hover:text-white px-2 py-1 font-bold"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                {/* Switchable Gallery Tabs */}
                <div className="flex flex-wrap gap-2 shrink-0">
                  {(['all', 'video', 'image', 'audio'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => {
                        setGalleryFilter(tab);
                        setSelectedGalleryVideo(null);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition flex items-center gap-1.5 ${
                        galleryFilter === tab
                          ? 'bg-emerald-400 text-slate-950 shadow'
                          : 'bg-emerald-900/70 text-emerald-200 border border-emerald-700 hover:bg-emerald-800'
                      }`}
                    >
                      {tab === 'video' && <Video className="w-3.5 h-3.5" />}
                      <span>{tab === 'all' ? `All (${counts.all})` : `${tab}s (${counts[tab]})`}</span>
                    </button>
                  ))}
                </div>

                {/* Expanded Video Player with Sound Enabled */}
                {selectedGalleryVideo && selectedGalleryVideo.mediaUrl && (
                  <div className="p-3 rounded-2xl bg-white dark:bg-emerald-900/70 border border-emerald-500/50 space-y-2 shrink-0">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-emerald-950 dark:text-white truncate">
                        Playing Video from {selectedGalleryVideo.sender} ({selectedGalleryVideo.receiver})
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedGalleryVideo(null)}
                        className="text-emerald-700 dark:text-emerald-300 hover:text-emerald-950 dark:hover:text-white text-[11px] font-bold"
                      >
                        Close Player
                      </button>
                    </div>
                    <ChatVideoPlayer
                      src={selectedGalleryVideo.mediaUrl}
                      title={selectedGalleryVideo.text || 'Shared Chat Video'}
                      subtitle={`${selectedGalleryVideo.sender} • ${selectedGalleryVideo.time}`}
                      autoPlayWithSound
                    />
                  </div>
                )}

                <div
                  className={`flex-1 overflow-y-auto grid gap-3 p-1 ${
                    galleryFilter === 'video' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2 sm:grid-cols-3'
                  }`}
                >
                  {filteredGallery.length === 0 ? (
                    <div className="col-span-full py-12 text-center text-emerald-700 dark:text-emerald-400 text-xs">
                      No shared {galleryFilter === 'all' ? 'media' : galleryFilter} files in{' '}
                      {galleryScope === 'all' ? 'any chat' : activeChat} yet.
                    </div>
                  ) : (
                    filteredGallery.map((m) => (
                      <div
                        key={m.id}
                        className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-2.5 space-y-2 flex flex-col justify-between"
                      >
                        {m.mediaType === 'image' && (
                          <img src={m.mediaUrl} alt="" className="w-full h-28 object-cover rounded-xl" />
                        )}
                        {m.mediaType === 'video' && m.mediaUrl && (
                          <div className="space-y-1.5">
                            <ChatVideoPlayer
                              src={m.mediaUrl}
                              title={m.text || 'Shared Video'}
                              subtitle={`${m.receiver} • ${m.time}`}
                              compact
                            />
                            <button
                              type="button"
                              onClick={() => setSelectedGalleryVideo(m)}
                              className="w-full py-1.5 rounded-lg bg-emerald-400/20 border border-emerald-400/50 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-400 hover:text-slate-950 font-bold text-[11px] transition"
                            >
                              Expand Video with Sound
                            </button>
                          </div>
                        )}
                        {m.mediaType === 'audio' && <audio src={m.mediaUrl} controls className="w-full h-8 my-auto" />}
                        {m.mediaType === 'file' && (
                          <div className="text-amber-700 dark:text-amber-300 text-xs py-8 text-center">📎 Shared File</div>
                        )}
                        {m.mediaType !== 'video' && (
                          <div className="text-[10px] text-emerald-700 dark:text-emerald-300 truncate w-full text-center">
                            {m.sender} • {m.time}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>

                <div className="flex justify-end pt-2 border-t border-emerald-200 dark:border-emerald-800 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedGalleryVideo(null);
                      setIsMediaGalleryOpen(false);
                    }}
                    className="px-4 py-2 bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl shadow"
                  >
                    Close Gallery
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

      {/* DESKTOP SIDEBAR NAVIGATION — DUAL-THEME ARCHITECTURAL SLATE / OBSIDIAN SAPPHIRE */}
      <aside className="hidden md:flex md:w-64 lg:w-[276px] bg-gradient-to-b from-[#F4F7FC] via-[#EDF2FA] to-[#E5ECF7] dark:from-[#090F22] dark:via-[#0D1630] dark:to-[#070C1B] text-slate-900 dark:text-slate-100 border-r border-slate-300/90 dark:border-[#1E2F59] flex-col shrink-0 overflow-hidden select-none shadow-[4px_0_24px_rgba(15,23,42,0.08)] dark:shadow-[4px_0_24px_rgba(2,6,23,0.45)] transition-colors">
        {/* Top Brand Header */}
        <div className="px-4 py-4 border-b border-slate-200/90 dark:border-[#1E2F59] bg-white/85 dark:bg-[#0B1229]/85 flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setIsAppIconShareModalOpen(true)}
            className="relative w-11 h-11 rounded-xl border-2 border-blue-500/65 dark:border-sky-400/60 bg-gradient-to-b from-[#172852] to-[#0B132B] p-0.5 shrink-0 hover:scale-105 transition shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_10px_rgba(15,23,42,0.25)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_10px_rgba(2,6,23,0.5)] cursor-pointer overflow-hidden"
            title={`Open App Icon Emoji Link (${activeEmojiLink?.emojiCode || '🔐🔵💬✨🚀'})`}
          >
            <img
              src={activeEmojiLink?.iconUrl || DEFAULT_AVATAR}
              alt="Choy Chat App Icon"
              className="w-full h-full object-contain rounded-lg"
            />
          </button>
          <div className="min-w-0 flex-1">
            <div className="text-[17px] font-extrabold text-slate-950 dark:text-white leading-tight tracking-tight truncate">
              Choy Chat
            </div>
            <div className="text-xs font-medium text-[#1D4ED8] dark:text-sky-300 truncate mt-0.5">
              All What You Want
            </div>
          </div>
        </div>

        {/* Scrollable Profile Card + Single-Column Navigation */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-4">
          {/* User / Admin Identity Card */}
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className="w-full rounded-2xl bg-gradient-to-br from-white to-[#EEF3FB] hover:from-white hover:to-[#E2ECFA] dark:from-[#16244A] dark:to-[#0D1631] dark:hover:from-[#1B2D5C] dark:hover:to-[#111E42] border border-slate-200/95 dark:border-[#2A4075] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_2px_8px_rgba(15,23,42,0.06)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_4px_12px_rgba(2,6,23,0.45)] p-3.5 text-left transition space-y-3"
          >
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                {isCustomAvatar(getUserAvatar(currentUser)) ? (
                  <img
                    src={getUserAvatar(currentUser)}
                    alt={currentUser.name}
                    className="w-11 h-11 rounded-full object-cover bg-slate-900 border-2 border-blue-500/50 dark:border-sky-400/55 shadow-md"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#3B82F6] to-[#1D4ED8] text-white font-extrabold text-base flex items-center justify-center border border-blue-300/70 dark:border-sky-300/60 shadow-md">
                    {(currentUser.name || 'U').trim().charAt(0).toUpperCase()}
                  </div>
                )}
                {isProfileNoteActive(profileNotes[currentUser.id]) && (
                  <span
                    title={`${profileNotes[currentUser.id].emoji || '💬'} ${profileNotes[currentUser.id].text} (${formatNoteTimeLeft(profileNotes[currentUser.id].expiresAt)})`}
                    className="absolute -top-2 -right-2 px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black shadow border border-white dark:border-slate-900"
                  >
                    {profileNotes[currentUser.id].emoji || '💬'}
                  </span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[15px] font-bold text-slate-950 dark:text-white truncate leading-tight">
                    {currentUser.name}
                  </span>
                  {isSubscriptionActive(userDashboardData) && (
                    <SubscriptionCrownBadge plan={userDashboardData.subscriptionPlan} size="sm" />
                  )}
                </div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-sky-300 mt-0.5">
                  {isAdmin ? 'ADMIN' : 'CUSTOMER'}
                </div>
                {isProfileNoteActive(profileNotes[currentUser.id]) && (
                  <div className="mt-1 px-2 py-0.5 rounded-lg bg-amber-100/90 dark:bg-amber-500/20 border border-amber-300/70 dark:border-amber-500/40 text-[10px] font-bold text-amber-900 dark:text-amber-200 truncate">
                    {profileNotes[currentUser.id].emoji || '💬'} {profileNotes[currentUser.id].text}
                  </div>
                )}
              </div>
            </div>
            <div className="space-y-1.5 text-[12.5px] text-slate-700 dark:text-slate-200">
              <div className="flex items-center gap-2.5 min-w-0">
                <User className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-sky-300 shrink-0" />
                <span className="truncate font-medium">
                  {currentUser.id}
                </span>
              </div>
              <div className="flex items-center gap-2.5 min-w-0">
                <Phone className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="truncate font-mono text-[12px]">
                  {currentUser.phone || 'No contact number'}
                </span>
              </div>
            </div>
          </button>

          {/* Primary Single-Column Navigation */}
          <nav className="flex flex-col gap-1.5 w-full">
            {(
              [
                { id: 'feed', label: 'Newsfeed', iconId: 'feed' },
                { id: 'saved', label: 'Saved', iconId: 'saved' },
                { id: 'messages', label: 'Message', iconId: 'messages' },
                { id: 'groupchat', label: 'Groupchat', iconId: 'groupchat' },
                { id: 'marketplace', label: 'Food Store & Marketplace', iconId: 'marketplace' },
                { id: 'business_invoices', label: 'Business Invoices', iconId: 'wallet' },
                { id: 'payment_terminal', label: 'Payment Terminal', iconId: 'payment_terminal' },
                { id: 'choy_wallet', label: 'Choy Coins', iconId: 'choy_wallet' },
                { id: 'choy_store', label: 'CHOY STORE', iconId: 'choy_store' },
                { id: 'achievements', label: 'Achievement', iconId: 'achievements' },
                { id: 'choy_pro', label: 'Choy Pro', iconId: 'choy_pro' },
                { id: 'subscription', label: 'Subscription', iconId: 'subscription' },
                { id: 'wallet', label: 'Choy Wallet', iconId: 'wallet' },
                { id: 'invest', label: 'Invest', iconId: 'invest' },
                { id: 'loan', label: 'Loan', iconId: 'loan' },
                { id: 'acknowledgment', label: 'Acknowledgement', iconId: 'acknowledgment' },
                { id: 'profile', label: 'Profile & PIN', iconId: 'profile' },
                { id: 'user_created_name', label: 'Created Name', iconId: 'user_created_name' },
                { id: 'games', label: 'Games & Entertainment', iconId: 'games' },
                { id: 'employee_dtr', label: 'Employee DTR', iconId: 'employee_dtr' },
                { id: 'rules', label: 'Rules and regulations', iconId: 'rules' },
              ] as const
            ).map((item) => {
              const isActive =
                item.id === 'payment_terminal'
                  ? activeTab === 'payment_terminal' && paymentTerminalView !== 'admin'
                  : item.id === 'invest'
                  ? activeTab === 'invest' && investView !== 'admin'
                  : item.id === 'loan'
                  ? activeTab === 'loan' && loanView !== 'admin'
                  : item.id === 'choy_store'
                  ? activeTab === 'choy_store' && choyStoreView !== 'admin'
                  : activeTab === item.id;
              return (
                <button
                  key={`desktop-nav-${item.id}`}
                  type="button"
                  onClick={() => {
                    if (item.id === 'payment_terminal') {
                      setPaymentTerminalView('terminal');
                    }
                    if (item.id === 'invest') {
                      setInvestView('dashboard');
                    }
                    if (item.id === 'loan') {
                      setLoanView('dashboard');
                    }
                    if (item.id === 'choy_store') {
                      setChoyStoreView('store');
                    }
                    setActiveTab(item.id);
                  }}
                  className={`w-full px-2.5 py-2 rounded-xl flex items-center gap-2.5 text-[13px] text-left transition-all duration-150 whitespace-nowrap active:translate-y-[0.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    isActive
                      ? 'bg-gradient-to-b from-[#2563EB] via-[#1D4ED8] to-[#1E40AF] dark:from-[#3B82F6] dark:via-[#2563EB] dark:to-[#1D4ED8] text-white font-bold border border-blue-400/70 dark:border-sky-300/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_6px_14px_rgba(29,78,216,0.32)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.38),0_6px_14px_rgba(37,99,235,0.42)]'
                      : 'bg-gradient-to-b from-white via-[#FAFBFD] to-[#EEF3FA] hover:from-white hover:to-[#E2ECFA] text-slate-800 hover:text-slate-950 border border-slate-200/95 hover:border-blue-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_2px_4px_rgba(15,23,42,0.06)] dark:from-[#162344]/95 dark:via-[#121D3B]/95 dark:to-[#0C152C]/95 dark:hover:from-[#1F315E] dark:hover:to-[#142247] dark:text-slate-100 dark:hover:text-white dark:border-[#243866]/90 dark:hover:border-sky-400/55 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_2px_6px_rgba(2,6,23,0.45)] font-medium'
                  }`}
                >
                  <SidebarRealisticIcon id={item.iconId} active={isActive} size="sm" />
                  <span className="truncate flex-1">{item.label}</span>
                  {(item.id === 'invest' || item.id === 'loan' || item.id === 'games' || item.id === 'employee_dtr') && (
                    <span title="Subscription Exclusive (VIP)" className="shrink-0 inline-flex">
                      <Crown
                        className={`w-3.5 h-3.5 ${
                          isActive ? 'text-amber-200' : 'text-amber-500 dark:text-amber-400'
                        }`}
                      />
                    </span>
                  )}
                  {item.id === 'messages' && unreadChatRoomsCount > 0 && (
                    <span
                      className={`text-[11px] font-mono font-bold tabular-nums shrink-0 ${
                        isActive ? 'text-white/95' : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {unreadChatRoomsCount}
                    </span>
                  )}
                  {item.id === 'achievements' && unclaimedAchievementsCount > 0 && (
                    <span
                      className={`text-[11px] font-mono font-bold tabular-nums shrink-0 ${
                        isActive ? 'text-white/95' : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {unclaimedAchievementsCount}
                    </span>
                  )}
                  {item.id === 'saved' && (userDashboardData.bookmarkedPostIds?.length || 0) > 0 && (
                    <span
                      className={`text-[11px] font-mono font-bold tabular-nums shrink-0 ${
                        isActive ? 'text-white/90' : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {userDashboardData.bookmarkedPostIds?.length}
                    </span>
                  )}
                  {(item.id === 'wallet' || item.id === 'choy_wallet') &&
                    userDashboardData.walletPinLockEnabled !== false &&
                    !isWalletUnlocked && (
                      <Lock
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isActive ? 'text-white/85' : 'text-slate-400 dark:text-slate-400'
                        }`}
                      />
                    )}
                  {isTabFeatureDisabled(item.id) && (
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider shrink-0 ${
                        isActive
                          ? 'bg-white/25 text-white'
                          : isAdmin
                          ? 'bg-rose-600 text-white'
                          : 'bg-amber-400 text-slate-950'
                      }`}
                    >
                      {isAdmin ? 'OFF' : 'Soon'}
                    </span>
                  )}
                </button>
              );
            })}

            {(isAdmin || isActiveAgent) && (
              <button
                type="button"
                onClick={() => setActiveTab('agent_desk')}
                className={`w-full px-2.5 py-2 rounded-xl flex items-center gap-2.5 text-[13px] text-left transition-all duration-150 whitespace-nowrap active:translate-y-[0.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  activeTab === 'agent_desk'
                    ? 'bg-gradient-to-b from-[#2563EB] via-[#1D4ED8] to-[#1E40AF] dark:from-[#3B82F6] dark:via-[#2563EB] dark:to-[#1D4ED8] text-white font-bold border border-blue-400/70 dark:border-sky-300/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_6px_14px_rgba(29,78,216,0.32)]'
                    : 'bg-gradient-to-b from-white via-[#FAFBFD] to-[#EEF3FA] hover:from-white hover:to-[#E2ECFA] text-slate-800 hover:text-slate-950 border border-slate-200/95 hover:border-blue-300 dark:from-[#162344]/95 dark:via-[#121D3B]/95 dark:to-[#0C152C]/95 dark:hover:from-[#1F315E] dark:hover:to-[#142247] dark:text-slate-100 dark:hover:text-white dark:border-[#243866]/90 dark:hover:border-sky-400/55 font-medium'
                }`}
              >
                <SidebarRealisticIcon id="admin_approvals" active={activeTab === 'agent_desk'} size="sm" />
                <span className="truncate flex-1">Agent Duty Desk</span>
              </button>
            )}

            {/* Workspace Section */}
            <div className="border-t border-slate-200/90 dark:border-[#1E2F59] my-2.5 pt-3">
              <div className="px-2.5 pb-2 text-[10px] font-bold uppercase tracking-widest text-[#1D4ED8] dark:text-sky-300/90">
                Workspace
              </div>
              <div className="flex flex-col gap-1.5">
                {(
                  [
                    { id: 'people', label: 'People', iconId: 'people' },
                    { id: 'videos', label: 'Videos', iconId: 'videos' },
                    { id: 'analytics', label: 'Analytics', iconId: 'analytics' },
                    { id: 'choyai', label: 'Choy AI', iconId: 'choyai' },
                    { id: 'promo_kit', label: 'Promo Ad Kit', iconId: 'achievements' },
                    { id: 'github', label: 'GitHub Intelligence', iconId: 'github' },
                  ] as const
                ).map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full px-2.5 py-2 rounded-xl flex items-center gap-2.5 text-[13px] text-left transition-all duration-150 whitespace-nowrap active:translate-y-[0.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                        isActive
                          ? 'bg-gradient-to-b from-[#2563EB] via-[#1D4ED8] to-[#1E40AF] dark:from-[#3B82F6] dark:via-[#2563EB] dark:to-[#1D4ED8] text-white font-bold border border-blue-400/70 dark:border-sky-300/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_6px_14px_rgba(29,78,216,0.32)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.38),0_6px_14px_rgba(37,99,235,0.42)]'
                          : 'bg-gradient-to-b from-white via-[#FAFBFD] to-[#EEF3FA] hover:from-white hover:to-[#E2ECFA] text-slate-800 hover:text-slate-950 border border-slate-200/95 hover:border-blue-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_2px_4px_rgba(15,23,42,0.06)] dark:from-[#162344]/95 dark:via-[#121D3B]/95 dark:to-[#0C152C]/95 dark:hover:from-[#1F315E] dark:hover:to-[#142247] dark:text-slate-100 dark:hover:text-white dark:border-[#243866]/90 dark:hover:border-sky-400/55 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_2px_6px_rgba(2,6,23,0.45)] font-medium'
                      }`}
                    >
                      <SidebarRealisticIcon id={item.iconId} active={isActive} size="sm" />
                      <span className="truncate flex-1">{item.label}</span>
                      {isTabFeatureDisabled(item.id) && (
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider shrink-0 ${
                            isActive
                              ? 'bg-white/25 text-white'
                              : isAdmin
                              ? 'bg-rose-600 text-white'
                              : 'bg-amber-400 text-slate-950'
                          }`}
                        >
                          {isAdmin ? 'OFF' : 'Soon'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Admin Panel Section */}
            {isAdmin && (
              <div className="border-t border-slate-200/90 dark:border-[#1E2F59] my-2.5 pt-3">
                <div className="px-2.5 pb-2 text-[10px] font-bold uppercase tracking-widest text-amber-700 dark:text-amber-300/95">
                  Admin Panel
                </div>
                <div className="flex flex-col gap-1.5">
                  {(
                    [
                      {
                        key: 'admin_dashboard',
                        label: 'Admin Dashboard & Choy Bank',
                        iconId: 'admin_dashboard' as SidebarIconId,
                        isActive: activeTab === 'admin_dashboard',
                        onClick: () => setActiveTab('admin_dashboard'),
                      },
                      {
                        key: 'admin_security',
                        label: 'Security Studio',
                        iconId: 'admin_security' as SidebarIconId,
                        isActive: activeTab === 'admin_security',
                        onClick: () => setActiveTab('admin_security'),
                      },
                      {
                        key: 'admin_agents',
                        label: 'Set Up: Create Agent',
                        iconId: 'admin_approvals' as SidebarIconId,
                        isActive: activeTab === 'admin_agents',
                        onClick: () => setActiveTab('admin_agents'),
                      },
                      {
                        key: 'admin_csv_diary',
                        label: 'Admin CSV Diary',
                        iconId: 'diary' as SidebarIconId,
                        isActive: activeTab === 'admin_csv_diary',
                        onClick: () => setActiveTab('admin_csv_diary'),
                      },
                      {
                        key: 'admin_feature_toggles',
                        label: 'Set Up: Enable / Disable',
                        iconId: 'admin_feature_toggles' as SidebarIconId,
                        isActive: activeTab === 'admin_choy_setup' && adminChoySetupTab === 'feature_toggles',
                        onClick: () => {
                          setAdminChoySetupTab('feature_toggles');
                          setActiveTab('admin_choy_setup');
                        },
                      },
                      {
                        key: 'admin_choy_pro',
                        label: 'Set Up: Choy Pro Sub',
                        iconId: 'admin_choy_pro' as SidebarIconId,
                        isActive: activeTab === 'admin_choy_setup' && adminChoySetupTab === 'choy_pro',
                        onClick: () => {
                          setAdminChoySetupTab('choy_pro');
                          setActiveTab('admin_choy_setup');
                        },
                      },
                      {
                        key: 'admin_choy_promo',
                        label: 'Set Up: Choy Promo',
                        iconId: 'admin_choy_promo' as SidebarIconId,
                        isActive: activeTab === 'admin_choy_setup' && adminChoySetupTab === 'choy_promo',
                        onClick: () => {
                          setAdminChoySetupTab('choy_promo');
                          setActiveTab('admin_choy_setup');
                        },
                      },
                      {
                        key: 'admin_choy_wallet',
                        label: 'Set Up: Choy Coins & Wallet',
                        iconId: 'admin_choy_wallet' as SidebarIconId,
                        isActive: activeTab === 'admin_choy_setup' && adminChoySetupTab === 'choy_wallet',
                        onClick: () => {
                          setAdminChoySetupTab('choy_wallet');
                          setActiveTab('admin_choy_setup');
                        },
                      },
                      {
                        key: 'admin_choy_store',
                        label: 'Set Up: CHOY STORE',
                        iconId: 'admin_choy_store' as SidebarIconId,
                        isActive: activeTab === 'choy_store' && choyStoreView === 'admin',
                        onClick: () => {
                          setChoyStoreView('admin');
                          setActiveTab('choy_store');
                        },
                      },
                      {
                        key: 'admin_payment_terminal',
                        label: 'Set Up: Payment Terminal',
                        iconId: 'admin_payment_terminal' as SidebarIconId,
                        isActive: activeTab === 'payment_terminal' && paymentTerminalView === 'admin',
                        onClick: () => {
                          setPaymentTerminalView('admin');
                          setActiveTab('payment_terminal');
                        },
                      },
                      {
                        key: 'admin_invest',
                        label: 'Set Up: Invest',
                        iconId: 'admin_invest' as SidebarIconId,
                        isActive: activeTab === 'invest' && investView === 'admin',
                        onClick: () => {
                          setInvestView('admin');
                          setActiveTab('invest');
                        },
                      },
                      {
                        key: 'admin_loan',
                        label: 'Set Up: Loan',
                        iconId: 'admin_loan' as SidebarIconId,
                        isActive: activeTab === 'loan' && loanView === 'admin',
                        onClick: () => {
                          setLoanView('admin');
                          setActiveTab('loan');
                        },
                      },
                      {
                        key: 'ledger',
                        label: 'Milestone',
                        iconId: 'ledger' as SidebarIconId,
                        isActive: activeTab === 'ledger',
                        onClick: () => setActiveTab('ledger'),
                      },
                      {
                        key: 'admin_knowledge',
                        label: 'AI Brain',
                        iconId: 'admin_knowledge' as SidebarIconId,
                        isActive: activeTab === 'admin_knowledge',
                        onClick: () => setActiveTab('admin_knowledge'),
                      },
                      {
                        key: 'admin_prices',
                        label: 'Unit Prices',
                        iconId: 'admin_prices' as SidebarIconId,
                        isActive: activeTab === 'admin_prices',
                        onClick: () => setActiveTab('admin_prices'),
                      },
                      {
                        key: 'admin_newsfeeds',
                        label: 'Newsfeed Setup',
                        iconId: 'admin_newsfeeds' as SidebarIconId,
                        isActive: activeTab === 'admin_newsfeeds',
                        onClick: () => setActiveTab('admin_newsfeeds'),
                      },
                      {
                        key: 'admin_approvals',
                        label: 'Accounts & ID Approvals',
                        iconId: 'admin_approvals' as SidebarIconId,
                        isActive: activeTab === 'admin_approvals',
                        onClick: () => setActiveTab('admin_approvals'),
                      },
                    ]
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={item.onClick}
                      className={`w-full px-2.5 py-2 rounded-xl flex items-center gap-2.5 text-[13px] text-left transition-all duration-150 whitespace-nowrap active:translate-y-[0.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                        item.isActive
                          ? 'bg-gradient-to-b from-[#2563EB] via-[#1D4ED8] to-[#1E40AF] dark:from-[#3B82F6] dark:via-[#2563EB] dark:to-[#1D4ED8] text-white font-bold border border-blue-400/70 dark:border-sky-300/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_6px_14px_rgba(29,78,216,0.32)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.38),0_6px_14px_rgba(37,99,235,0.42)]'
                          : 'bg-gradient-to-b from-white via-[#FAFBFD] to-[#EEF3FA] hover:from-white hover:to-[#E2ECFA] text-slate-800 hover:text-slate-950 border border-slate-200/95 hover:border-blue-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_2px_4px_rgba(15,23,42,0.06)] dark:from-[#162344]/95 dark:via-[#121D3B]/95 dark:to-[#0C152C]/95 dark:hover:from-[#1F315E] dark:hover:to-[#142247] dark:text-slate-100 dark:hover:text-white dark:border-[#243866]/90 dark:hover:border-sky-400/55 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_2px_6px_rgba(2,6,23,0.45)] font-medium'
                      }`}
                    >
                      <SidebarRealisticIcon id={item.iconId} active={item.isActive} size="sm" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </nav>
        </div>

        {/* Dual-Theme Footer Controls */}
        <div className="px-3 py-3 border-t border-slate-200/90 dark:border-[#1E2F59] bg-white/80 dark:bg-[#070C1D] space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-b from-white to-[#EEF3FA] dark:from-[#142040] dark:to-[#0D162E] border border-slate-200/95 dark:border-[#243866] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] text-xs">
            <span className="font-semibold flex items-center gap-2 truncate text-slate-800 dark:text-slate-100">
              <MessageSquare className="w-3.5 h-3.5 shrink-0 text-[#1D4ED8] dark:text-sky-400" /> Headbubble
            </span>
            <div className="flex items-center gap-1 shrink-0">
              {isDocPipSupported && (
                <button
                  type="button"
                  onClick={() => openFloatingHeadBubbleWindow()}
                  title="Pop out floating window outside browser"
                  className={`px-2 py-1 rounded-lg text-[10px] font-bold transition ${
                    isHeadBubblePipOpen
                      ? 'bg-[#2563EB] text-white shadow'
                      : 'bg-slate-200/80 hover:bg-slate-300/80 text-slate-800 dark:bg-white/10 dark:hover:bg-white/20 dark:text-white/90'
                  }`}
                >
                  {isHeadBubblePipOpen ? 'Popped' : 'Pop Out'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const next = !chatHeadBubbleEnabled;
                  setChatHeadBubbleEnabled(next);
                  localStorage.setItem('choychat_chat_head_bubble_v1', String(next));
                  if (!next) {
                    setActiveChatHeadMessage(null);
                  } else if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
                    void subscribeToBackgroundPush(false);
                  }
                  showNotice(next ? 'Chat Head Bubbles Enabled' : 'Chat Head Bubbles Disabled');
                }}
                className={`px-2 py-1 rounded-lg text-[10px] font-bold transition ${
                  chatHeadBubbleEnabled
                    ? 'bg-gradient-to-b from-[#3B82F6] to-[#1D4ED8] text-white shadow-sm'
                    : 'bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {chatHeadBubbleEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setIsDrawerSettingsOpen(true);
              setIsMenuDrawerOpen(true);
            }}
            className="w-full px-3 py-2 rounded-xl bg-gradient-to-b from-white to-[#EEF3FA] hover:from-white hover:to-[#E2ECFA] dark:from-[#17254A] dark:to-[#0E1833] dark:hover:from-[#1F315E] dark:hover:to-[#142247] border border-slate-200/95 dark:border-[#273C6E] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_4px_rgba(15,23,42,0.06)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_2px_6px_rgba(2,6,23,0.45)] text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center justify-center gap-2 transition"
          >
            <MoreVertical className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-sky-400" /> Menu &amp; Settings
          </button>
        </div>
      </aside>

      {/* MAIN VIEW */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* TOP BAR — 3-DOTS SIDEBAR ON LEFT, CHOY CHAT CENTERED, BACK BUTTON ON RIGHT */}
        <header className={`relative z-30 flex items-center justify-between px-3 sm:px-5 py-2 border-b ${theme.topHeaderBg} shrink-0 gap-2 transition-colors`}>
          {/* Left: 3-dots Sidebar / Menu Button */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 min-w-[72px] sm:min-w-[96px]">
            <button
              type="button"
              onClick={() => setIsMenuDrawerOpen(true)}
              className={`min-h-[38px] sm:min-h-[40px] p-2 sm:px-3 sm:py-1.5 border rounded-xl transition shadow-xs flex items-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${theme.searchButton}`}
              title="Open Menu & Settings"
              aria-label="Open Menu and Settings"
              aria-expanded={isMenuDrawerOpen}
            >
              <MoreVertical className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline text-[11px] sm:text-xs">Menu</span>
            </button>
          </div>

          {/* Center: Centered Enlarged CHOYCHAT App Name */}
          <div className="flex-1 flex flex-col items-center justify-center text-center min-w-0">
            <h1 className={`font-black uppercase tracking-[0.16em] text-xl sm:text-2xl md:text-3xl leading-none bg-gradient-to-r ${theme.heroWordmark} bg-clip-text text-transparent truncate`}>
              CHOYCHAT
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8] dark:text-sky-400 truncate mt-0.5">
              • {getTabDisplayName(activeTab, feedCategoryFilter)}
            </span>
          </div>

          {/* Right: Quick Dark/Light Toggle & App Back Button */}
          <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0 min-w-[72px] sm:min-w-[96px]">
            <button
              type="button"
              onClick={() => setIsNotificationModalOpen(true)}
              className={`min-h-[38px] sm:min-h-[40px] p-2 sm:px-2.5 sm:py-1.5 border rounded-xl transition shadow-xs flex items-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 relative ${theme.searchButton}`}
              title="Notifications"
              aria-label="Open notifications"
            >
              <Bell className="w-4 h-4 text-blue-600 dark:text-sky-400 shrink-0" />
              {unreadNotificationCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center shadow-xs">
                  {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                </span>
              )}
              <span className="hidden lg:inline text-[11px]">Alerts</span>
            </button>
            <button
              type="button"
              onClick={toggleLightDark}
              className={`min-h-[38px] sm:min-h-[40px] p-2 sm:px-2.5 sm:py-1.5 border rounded-xl transition shadow-xs flex items-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${theme.searchButton}`}
              title={resolvedTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={resolvedTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {resolvedTheme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400 shrink-0" />
              ) : (
                <Moon className="w-4 h-4 text-[#1D4ED8] shrink-0" />
              )}
              <span className="hidden md:inline text-[11px]">
                {resolvedTheme === 'dark' ? 'Dark' : 'Light'}
              </span>
            </button>
            <button
              type="button"
              onClick={goBackInApp}
              disabled={!canGoBack}
              className={`min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3 py-1.5 border rounded-xl transition shadow-xs flex items-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                canGoBack
                  ? `${theme.chatHeaderBackBtn} active:scale-95 cursor-pointer`
                  : `${theme.searchButton} opacity-45 cursor-default`
              }`}
              title={canGoBack && backDestinationLabel ? `Back (${backDestinationLabel})` : 'Back (Already on Newsfeed)'}
              aria-label={canGoBack && backDestinationLabel ? `Go back: ${backDestinationLabel}` : 'App Back'}
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span className="text-[11px] sm:text-xs">Back</span>
            </button>
          </div>
        </header>

        {syncNotice && (
          <div className="mx-4 mt-3 px-3.5 py-2 rounded-xl bg-blue-50 dark:bg-sky-500/20 border border-blue-200 dark:border-sky-400/50 text-blue-900 dark:text-sky-100 text-xs flex items-center justify-between shrink-0">
            <span>{syncNotice}</span>
            <button type="button" onClick={() => setSyncNotice('')} className="font-bold ml-2">
              ✕
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto overscroll-y-contain touch-pan-y [-webkit-overflow-scrolling:touch] p-4 pb-28 md:p-6 md:pb-6 min-w-0">
          {/* SEPARATE FULL-WIDTH NEWSFEED DASHBOARD */}
          {activeTab === 'feed' && (
            <div className="max-w-7xl mx-auto space-y-5">
              {/* Dedicated Newsfeed Dashboard Header Bar */}
              <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => setActiveTab('profile')}
                      className="relative shrink-0 group"
                      title="Open My Profile"
                    >
                      <img
                        src={getUserAvatar(currentUser)}
                        alt={currentUser.name}
                        className={`w-11 h-11 rounded-full bg-slate-100 dark:bg-slate-950 border-2 border-[#1D4ED8]/65 dark:border-sky-400/65 group-hover:border-[#2563EB] transition ${
                          isCustomAvatar(getUserAvatar(currentUser)) ? 'object-cover' : 'object-contain'
                        }`}
                      />
                      {isSubscriptionActive(userDashboardData) && (
                        <span
                          title="Subscribed Member"
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-amber-400 border-2 border-white dark:border-slate-900 flex items-center justify-center shadow-sm"
                        >
                          <Crown className="w-3 h-3 text-slate-950 fill-amber-900/20" />
                        </span>
                      )}
                      {isProfileNoteActive(profileNotes[currentUser.id]) && (
                        <span
                          title={`${profileNotes[currentUser.id].emoji || '💬'} ${profileNotes[currentUser.id].text}`}
                          className="absolute -bottom-1 -left-1.5 px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black border border-white dark:border-slate-900 shadow"
                        >
                          {profileNotes[currentUser.id].emoji || '💬'}
                        </span>
                      )}
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base sm:text-lg font-extrabold text-slate-950 dark:text-white tracking-tight truncate">
                          Newsfeed Dashboard
                        </h2>
                        {isAdmin && (
                          <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-[10px] font-bold text-[#1D4ED8] dark:text-sky-300">
                            {adminNewsfeedFilter === 'all'
                              ? 'All Channels'
                              : getNewsfeedLabel(adminNewsfeedFilter)}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 truncate mt-0.5">
                        {filteredPosts.length} posts · {imageFeedPosts.length} photos · {videoFeedPosts.length + mediaLongVideos.length} videos · {mediaMusicTracks.length} MP3s · {feedPeopleList.length} members
                      </p>
                    </div>
                  </div>

                  {/* Search Newsfeed */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
                    <div className="relative w-full sm:w-64 md:w-72">
                      <Search className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-sky-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search newsfeed posts..."
                        className="w-full min-h-[38px] pl-8 pr-7 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-xs text-slate-950 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="Clear search"
                          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white p-0.5"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Spacious 12-Column Newsfeed Dashboard Body */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* MAIN NEWSFEED STREAM (8 cols on desktop — wide canvas!) */}
                <div className="lg:col-span-8 space-y-4 min-w-0">
              {/* 24-Hour Profile Icon Notes (My Day Style) */}
              <ProfileNotesStrip
                currentUser={{
                  id: currentUser.id,
                  name: currentUser.name,
                  avatar: currentUser.avatar,
                }}
                people={feedPeopleList.map((p) => ({
                  id: p.id,
                  name: p.name,
                  avatar: p.avatar,
                }))}
                profileNotes={profileNotes}
                getAvatar={(u) => getUserAvatar(u)}
                onOpenMyNoteEditor={() => setShowProfileNoteModal(true)}
                onOpenProfile={(u) => openUserProfile(u)}
                onOpenChat={(name) => {
                  setActiveChat(name);
                  setActiveTab('messages');
                  setActiveChatMobileView(true);
                }}
              />

              {/* Real Live Philippines PCSO Lotto Results (3D Swertres, 2D EZ2, Major Lotto + Last 5 Days with Dates) */}
              <PhilippinesLottoBoard
                pcso={pcsoLiveSnapshot}
                loading={pcsoLoading}
                refreshing={pcsoRefreshing}
                error={pcsoError}
                drawWindow={swertresDrawWindow}
                variant="newsfeed"
                onRefresh={() => void loadLivePcsoResults(true)}
                onPlaySwertres={() => setActiveTab('games')}
              />

              {/* NEWSFEED B TRIBAL / BRAVE & STRONG BANNER: MUGI WARA RULES */}
              {((currentUser?.newsfeed === 'feed_b' || currentUser?.newsfeed === 'feed_bc') ||
                (isAdmin && adminNewsfeedFilter === 'feed_b')) && (
                <div className="relative overflow-hidden rounded-2xl border-2 border-amber-500/70 bg-gradient-to-r from-stone-950 via-red-950/95 to-stone-950 px-5 py-6 sm:py-7 text-center shadow-xl">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-20"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(135deg, rgba(251,191,36,0.28) 0px, rgba(251,191,36,0.28) 2px, transparent 2px, transparent 14px)',
                    }}
                  />
                  <div className="relative z-10 flex flex-col items-center justify-center gap-1.5">
                    <div className="w-20 h-0.5 bg-gradient-to-r from-transparent via-amber-400 to-transparent" />
                    <h2
                      className="text-3xl sm:text-5xl font-black tracking-[0.12em] uppercase text-transparent bg-clip-text bg-gradient-to-b from-amber-200 via-amber-400 to-orange-600 drop-shadow-[0_3px_10px_rgba(0,0,0,0.85)]"
                      style={{ fontFamily: "'Pirata One', 'Cinzel Decorative', serif" }}
                    >
                      MUGI WARA RULES
                    </h2>
                    <div className="w-28 h-0.5 bg-gradient-to-r from-transparent via-amber-400 to-transparent" />
                  </div>
                </div>
              )}

              {/* MOVING ANNOUNCEMENT & REMINDER SLIDE BANNER (Clean header — no Setup Banner / Pause words) */}
              {visibleAnnouncements.length > 0 ? (() => {
                const safeIdx = bannerSlideIndex % visibleAnnouncements.length;
                const activeSlide = visibleAnnouncements[safeIdx];
                const toneClasses =
                  activeSlide.tone === 'rose'
                    ? 'border-rose-300 dark:border-rose-500/50 bg-gradient-to-br from-rose-50 via-white to-amber-50/70 dark:from-rose-950/70 dark:via-emerald-950/90 dark:to-slate-950'
                    : activeSlide.tone === 'sky'
                    ? 'border-sky-300 dark:border-sky-500/50 bg-gradient-to-br from-sky-50 via-white to-emerald-50/70 dark:from-sky-950/70 dark:via-emerald-950/90 dark:to-slate-950'
                    : activeSlide.tone === 'amber'
                    ? 'border-amber-300 dark:border-amber-500/50 bg-gradient-to-br from-amber-50 via-white to-emerald-50/70 dark:from-amber-950/60 dark:via-emerald-950/90 dark:to-slate-950'
                    : 'border-emerald-300 dark:border-emerald-500/50 bg-gradient-to-br from-emerald-50 via-white to-teal-50/70 dark:from-emerald-900/70 dark:via-emerald-950/95 dark:to-slate-950';

                return (
                  <div className={`rounded-2xl border shadow-sm overflow-hidden transition-colors ${toneClasses}`}>
                    {/* Header controls (clean minimal icon controls only) */}
                    <div className="px-3.5 py-2 border-b border-emerald-200/70 dark:border-emerald-800/70 flex flex-wrap items-center justify-between gap-2 bg-white/60 dark:bg-slate-950/40">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <Megaphone className="w-3.5 h-3.5 text-amber-500 dark:text-amber-300 shrink-0" />
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${
                            activeSlide.badge === 'urgent'
                              ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-800 dark:text-rose-200'
                              : activeSlide.badge === 'reminder'
                              ? 'bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-200'
                              : 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-200'
                          }`}
                        >
                          {activeSlide.badge}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200">
                          {getAnnouncementTargetLabel(activeSlide.target)}
                        </span>
                        {visibleAnnouncements.length > 1 && (
                          <span className="text-[10px] font-mono font-bold text-emerald-700 dark:text-emerald-300">
                            {safeIdx + 1}/{visibleAnnouncements.length}
                          </span>
                        )}
                      </div>
                      {visibleAnnouncements.length > 1 && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setBannerSlideIndex(
                                (prev) => (prev - 1 + visibleAnnouncements.length) % visibleAnnouncements.length
                              )
                            }
                            className="p-1 rounded-lg bg-white/90 dark:bg-emerald-900/80 border border-emerald-200 dark:border-emerald-700 text-emerald-900 dark:text-emerald-100 hover:bg-emerald-100"
                            aria-label="Previous slide"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setBannerSlideIndex((prev) => (prev + 1) % visibleAnnouncements.length)
                            }
                            className="p-1 rounded-lg bg-white/90 dark:bg-emerald-900/80 border border-emerald-200 dark:border-emerald-700 text-emerald-900 dark:text-emerald-100 hover:bg-emerald-100"
                            aria-label="Next slide"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Sliding Carousel Viewport */}
                    <div
                      className="overflow-hidden"
                      onMouseEnter={() => setBannerPaused(true)}
                      onMouseLeave={() => setBannerPaused(false)}
                    >
                      <div
                        className="flex transition-transform duration-500 ease-out"
                        style={{ transform: `translateX(-${safeIdx * 100}%)` }}
                      >
                        {visibleAnnouncements.map((slide) => (
                          <div key={slide.id} className="w-full shrink-0 px-4 py-3 space-y-1">
                            <h3 className="text-sm font-extrabold text-emerald-950 dark:text-white leading-tight">
                              {slide.title}
                            </h3>
                            <p className="text-xs text-emerald-800 dark:text-emerald-100 leading-relaxed whitespace-pre-wrap">
                              {slide.message}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Slide Dots */}
                    {visibleAnnouncements.length > 1 && (
                      <div className="flex items-center justify-center gap-1.5 pb-2">
                        {visibleAnnouncements.map((s, idx) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setBannerSlideIndex(idx)}
                            aria-label={`Show slide ${idx + 1}`}
                            className={`h-1.5 rounded-full transition-all ${
                              idx === safeIdx
                                ? 'w-5 bg-amber-500 dark:bg-amber-400'
                                : 'w-1.5 bg-emerald-300 dark:bg-emerald-700 hover:bg-emerald-400'
                            }`}
                          />
                        ))}
                      </div>
                    )}

                    {/* Continuous Moving Marquee Ticker Strip */}
                    <div className="choy-ticker-wrapper overflow-hidden border-t border-emerald-200/80 dark:border-emerald-800/80 bg-amber-50/90 dark:bg-slate-950/60 py-1.5">
                      <div
                        className="choy-ticker-track text-[11px] font-bold text-amber-950 dark:text-amber-200 whitespace-nowrap"
                        style={{ animationPlayState: bannerPaused ? 'paused' : 'running' }}
                      >
                        {[...visibleAnnouncements, ...visibleAnnouncements].map((s, idx) => (
                          <span key={`${s.id}_tick_${idx}`} className="inline-flex items-center gap-2 px-4">
                            <Megaphone className="w-3 h-3 text-amber-500 shrink-0" />
                            <span className="uppercase text-[10px] px-1.5 py-0.5 rounded bg-amber-200/80 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200">
                              {s.badge}
                            </span>
                            <span>{s.title} —</span>
                            <span className="font-normal opacity-95">{s.message}</span>
                            <span className="opacity-40">•</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })() : null}

              {/* My Day / Stories Tray */}
              {(() => {
                const storyPosts = filteredPosts.filter((p) => p.category === 'myday' && isStoryWithin24h(p));
                if (storyPosts.length === 0) return null;
                return (
                  <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 shadow-sm space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-[#FF5A1F]" />
                        <span>24h My Day &amp; Stories (React for Coins)</span>
                      </div>
                      <span className="text-[10px] text-slate-500">{storyPosts.length} active</span>
                    </div>
                    <div className="flex items-center gap-3 overflow-x-auto pb-1">
                      {storyPosts.map((sp) => {
                        const authorAvatar = getUserAvatar({ id: sp.authorId, name: sp.author.name, avatar: sp.author.avatar });
                        return (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() => setActiveStoryModalPost(sp)}
                            className="relative group shrink-0 w-20 h-28 rounded-xl overflow-hidden bg-emerald-950 border-2 border-emerald-500 hover:border-[#FF5A1F] shadow transition flex flex-col justify-end p-1.5 text-left"
                          >
                            {sp.mediaType === 'image' && sp.mediaUrl ? (
                              <img src={sp.mediaUrl} alt="Story" className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition" />
                            ) : sp.mediaType === 'video' && sp.mediaUrl ? (
                              <div className="absolute inset-0 w-full h-full bg-black/60 flex items-center justify-center">
                                <Video className="w-6 h-6 text-white animate-pulse" />
                              </div>
                            ) : (
                              <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-emerald-800 to-emerald-950 p-2 text-[10px] text-white font-bold line-clamp-3">
                                {sp.content}
                              </div>
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 pointer-events-none" />
                            <div className="absolute top-1 left-1 z-10 px-1 py-0.5 rounded bg-black/65 text-[9px] font-bold text-amber-300">
                              {formatStoryTimeLeft(sp)}
                            </div>
                            <div className="relative z-10 flex items-center gap-1">
                              <img src={authorAvatar} alt="" className="w-5 h-5 rounded-full border border-white object-cover" />
                              <span className="text-[10px] font-bold text-white truncate">{sp.author.name.split(' ')[0]}</span>
                            </div>
                            {(sp.musicUrl || sp.musicTitle) && (
                              <div className="absolute top-1 right-1 z-10 bg-black/60 backdrop-blur-xs p-1 rounded-full text-emerald-400">
                                <Music className="w-3 h-3" />
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-3 shadow space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 text-xs font-bold">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setNewPostCategory('feed')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition whitespace-nowrap ${
                        newPostCategory === 'feed'
                          ? theme.feedTabActive
                          : 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-950 hover:bg-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Home className="w-3.5 h-3.5" /> Post Feed
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewPostCategory('myday')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition whitespace-nowrap ${
                        newPostCategory === 'myday'
                          ? theme.feedTabActive
                          : 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-950 hover:bg-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" /> 24h Story
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewPostCategory('reel')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition whitespace-nowrap ${
                        newPostCategory === 'reel'
                          ? theme.feedTabActive
                          : 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-950 hover:bg-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Clapperboard className="w-3.5 h-3.5" /> Short Reel
                    </button>
                  </div>

                  {isAdmin && (
                    <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      <span className="whitespace-nowrap">Target Newsfeed:</span>
                      <select
                        value={newPostNewsfeed}
                        onChange={(e) => setNewPostNewsfeed(e.target.value as SelectableNewsfeed)}
                        className="px-2 py-1 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-slate-950 dark:text-white text-[11px] font-bold"
                      >
                        <option value="feed_a">{newsfeedConfig.feedATitle}</option>
                        <option value="feed_b">{newsfeedConfig.feedBTitle}</option>
                        <option value="feed_c">{newsfeedConfig.feedCTitle}</option>
                        <option value="feed_bc">B &amp; C ({newsfeedConfig.feedBTitle} &amp; {newsfeedConfig.feedCTitle})</option>
                      </select>
                    </label>
                  )}
                </div>

                <div className="mb-2">
                  <GoogleDriveVideoBar compact onStatusMessage={showNotice} />
                </div>

                <form onSubmit={handleCreatePost}>
                  <input
                    type="file"
                    ref={postFileInputRef}
                    accept="image/*,video/*"
                    className="hidden"
                    onChange={handlePostFileSelect}
                  />
                  <div className="bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-800 rounded-xl overflow-hidden focus-within:border-[#0D4F2B] dark:focus-within:border-emerald-500 transition">
                    <textarea
                      rows={2}
                      placeholder="Share an update across all devices..."
                      value={newPostText}
                      onChange={(e) => setNewPostText(e.target.value)}
                      className="w-full px-3 pt-2.5 pb-1.5 bg-transparent text-xs text-slate-950 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none resize-none"
                    ></textarea>

                    {newPostMedia && (
                      <div className="relative mx-2.5 mb-2 rounded-lg overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setNewPostMedia('');
                            setNewPostMediaName('');
                            setNewPostType('text');
                          }}
                          className="absolute top-2 right-2 z-10 px-2 py-0.5 rounded-lg bg-white/95 dark:bg-slate-950/85 border border-red-400/60 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:text-white text-[11px] font-bold shadow-sm"
                          title="Remove attachment"
                        >
                          ✕
                        </button>
                        {newPostType === 'image' ? (
                          <img
                            src={newPostMedia}
                            alt="Selected attachment"
                            className="max-h-48 w-full object-contain rounded-lg"
                          />
                        ) : (
                          <ChatVideoPlayer src={newPostMedia} compact />
                        )}
                        {newPostMediaName && (
                          <div className="text-[10px] text-slate-600 dark:text-emerald-400 mt-1 truncate px-1">{newPostMediaName}</div>
                        )}
                      </div>
                    )}

                    {/* Background Music Selector for Story / My Day */}
                    <div className="px-2.5 py-1.5 border-t border-slate-200 dark:border-slate-800 bg-emerald-50/50 dark:bg-emerald-950/30 flex items-center gap-2">
                      <Music className="w-3.5 h-3.5 text-[#0D4F2B] dark:text-emerald-400 shrink-0" />
                      <select
                        value={newPostMusicUrl}
                        onChange={(e) => {
                          const val = e.target.value;
                          setNewPostMusicUrl(val);
                          const found = mediaMusicTracks.find((t) => t.audioUrl === val);
                          setNewPostMusicTitle(found ? found.title : val ? 'Custom Music' : '');
                        }}
                        className="w-full px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-950 dark:text-white text-[11px] font-bold"
                      >
                        <option value="">No Background Music (Optional)</option>
                        {mediaMusicTracks.map((trk) => (
                          <option key={trk.id} value={trk.audioUrl}>
                            ♪ {trk.title} ({trk.artist || 'Unknown Artist'})
                          </option>
                        ))}
                      </select>
                      {newPostMusicUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setNewPostMusicUrl('');
                            setNewPostMusicTitle('');
                          }}
                          className="text-xs text-rose-600 font-bold px-1"
                          title="Remove music"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    <div className="px-2.5 py-1.5 border-t border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        disabled={isProcessingPostMedia}
                        onClick={() => postFileInputRef.current?.click()}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold text-[11px] inline-flex items-center gap-1.5 transition disabled:opacity-60"
                      >
                        <ImageIcon className="w-3.5 h-3.5 text-[#0D4F2B] dark:text-emerald-400" />
                        <Plus className="w-3 h-3 text-[#0D4F2B] dark:text-emerald-400 -ml-1" />
                        <span>
                          {isProcessingPostMedia
                            ? postUploadProgress !== null
                              ? `Uploading ${postUploadProgress}%...`
                              : 'Loading...'
                            : 'Image / Video (Up to 30m)'}
                        </span>
                      </button>
                      <button
                        type="submit"
                        disabled={isProcessingPostMedia || (!newPostText.trim() && !newPostMedia.trim() && !newPostMusicUrl.trim())}
                        className="px-4 py-1.5 bg-[#0D4F2B] hover:bg-[#0A3E22] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-bold text-xs rounded-lg shadow disabled:opacity-50 transition"
                      >
                        Publish
                      </button>
                    </div>
                  </div>
                </form>
              </div>

              {/* Newsfeed Category Buttons: All, Image, Video, Reels, Music, People */}
              <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl p-1.5 shadow-sm flex items-center gap-1.5 overflow-x-auto sm:grid sm:grid-cols-6">
                {[
                  {
                    id: 'all' as const,
                    label: 'All',
                    count: filteredPosts.length,
                    icon: <Home className="w-3.5 h-3.5 shrink-0" />,
                  },
                  {
                    id: 'image' as const,
                    label: 'Image',
                    count: imageFeedPosts.length,
                    icon: <ImageIcon className="w-3.5 h-3.5 shrink-0" />,
                  },
                  {
                    id: 'video' as const,
                    label: 'Video',
                    count: videoFeedPosts.length + mediaLongVideos.length,
                    icon: <Video className="w-3.5 h-3.5 shrink-0" />,
                  },
                  {
                    id: 'reel' as const,
                    label: 'Reels',
                    count: reelFeedPosts.length,
                    icon: <Clapperboard className="w-3.5 h-3.5 shrink-0" />,
                  },
                  {
                    id: 'music' as const,
                    label: 'MP3 Music',
                    count: mediaMusicTracks.length,
                    icon: <Music className="w-3.5 h-3.5 shrink-0" />,
                  },
                  {
                    id: 'people' as const,
                    label: 'People',
                    count: feedPeopleList.length,
                    icon: <Users className="w-3.5 h-3.5 shrink-0" />,
                  },
                ].map((cat) => {
                  const isActive = feedCategoryFilter === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setFeedCategoryFilter(cat.id)}
                      className={`min-h-[44px] flex items-center justify-center gap-1.5 px-3 sm:px-2 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 transition ${
                        isActive
                          ? theme.feedTabActive + ' shadow-sm'
                          : 'text-slate-700 dark:text-slate-300 bg-slate-100/80 dark:bg-slate-950/80 hover:bg-slate-200/80 dark:hover:bg-slate-800'
                      }`}
                    >
                      {cat.icon}
                      <span className="truncate">{cat.label}</span>
                      <span
                        className={`text-[10px] font-mono tabular-nums px-1.5 py-0.5 rounded-md ${
                          isActive
                            ? 'bg-black/20 text-white'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-emerald-400'
                        }`}
                      >
                        {cat.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Public Newsfeed Posts, MP3 Music Library, or People Directory */}
              {feedCategoryFilter === 'music' ? (
                <Mp3MusicLibraryPanel
                  tracks={mediaMusicTracks}
                  currentUser={{
                    id: currentUser.id,
                    name: currentUser.name,
                    role: currentUser.role,
                  }}
                  authToken={authToken || undefined}
                  onTracksChanged={(next) => {
                    setMediaMusicTracks(next);
                    if (
                      currentUser &&
                      !userDashboardData.firstAddMusicClaimed &&
                      next.some((t) => t.uploadedById === currentUser.id)
                    ) {
                      void handleUserDashboardAction({ action: 'first_add_music' });
                    }
                  }}
                />
              ) : feedCategoryFilter === 'people' ? (
                <div className="space-y-3">
                  {feedPeopleList.length === 0 ? (
                    <div className="bg-emerald-50/80 dark:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-8 text-center text-xs text-emerald-700 dark:text-emerald-300">
                      No people found in this Newsfeed.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {feedPeopleList.map((person) => {
                        const isSelf = currentUser?.id === person.id;
                        const isOnlineNow =
                          isSelf ||
                          onlineUsers.some(
                            (n) => n.trim().toLowerCase() === person.name.trim().toLowerCase()
                          );
                        const personAvatar = getUserAvatar({
                          id: person.id,
                          name: person.name,
                          avatar: person.avatar,
                        });
                        const personPostCount = filteredPosts.filter(
                          (post) =>
                            post.authorId === person.id ||
                            post.author.name.trim().toLowerCase() === person.name.trim().toLowerCase()
                        ).length;
                        return (
                          <div
                            key={person.id}
                            className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-3.5 flex items-center justify-between gap-3 shadow-sm"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                openUserProfile({
                                  id: person.id,
                                  name: person.name,
                                  avatar: person.avatar,
                                })
                              }
                              className="flex items-center gap-3 min-w-0 text-left group"
                            >
                              <div className="relative shrink-0">
                                <img
                                  src={personAvatar}
                                  alt={person.name}
                                  className={`w-11 h-11 rounded-full bg-emerald-50 dark:bg-emerald-950 border border-emerald-500/50 group-hover:border-emerald-400 transition ${
                                    isCustomAvatar(personAvatar) ? 'object-cover' : 'object-contain'
                                  }`}
                                />
                                <span
                                  className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white dark:border-emerald-950 ${
                                    isOnlineNow ? 'bg-emerald-400' : 'bg-slate-400'
                                  }`}
                                  title={isOnlineNow ? 'Online' : 'Offline'}
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-xs font-extrabold text-emerald-950 dark:text-white truncate group-hover:underline">
                                    {person.name}
                                  </span>
                                  {(() => {
                                    const sub = getUserSubscriptionInfo({ id: person.id, name: person.name });
                                    return sub.isSubscribed ? <SubscriptionCrownBadge plan={sub.plan} size="xs" /> : null;
                                  })()}
                                  {isSelf && (
                                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-800 text-emerald-800 dark:text-emerald-200">
                                      You
                                    </span>
                                  )}
                                  {person.role === 'admin' && (
                                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/50 text-amber-800 dark:text-amber-200">
                                      Admin
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">
                                  {isOnlineNow ? 'Online now' : 'Member'} · {personPostCount}{' '}
                                  {personPostCount === 1 ? 'post' : 'posts'}
                                </div>
                                {isProfileNoteActive(profileNotes[person.id]) && (
                                  <div className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-500/20 border border-amber-300/70 dark:border-amber-500/40 text-[10px] font-bold text-amber-900 dark:text-amber-200 max-w-full truncate">
                                    <span>{profileNotes[person.id].emoji || '💬'}</span>
                                    <span className="truncate">{profileNotes[person.id].text}</span>
                                    <span className="opacity-70 shrink-0">· {formatNoteTimeLeft(profileNotes[person.id].expiresAt)}</span>
                                  </div>
                                )}
                              </div>
                            </button>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  openUserProfile({
                                    id: person.id,
                                    name: person.name,
                                    avatar: person.avatar,
                                  })
                                }
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-100 hover:bg-emerald-200 dark:hover:bg-emerald-800 text-[11px] font-bold transition"
                              >
                                Profile
                              </button>
                              {!isSelf && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveChat(person.name);
                                    setActiveTab('messages');
                                    setActiveChatMobileView(true);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[11px] font-bold inline-flex items-center gap-1 shadow-sm transition"
                                  title={`Message ${person.name}`}
                                >
                                  <MessageSquare className="w-3 h-3" />
                                  <span>Chat</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {feedCategoryFilter === 'video' && (
                    <LongVideoHubPanel
                      videos={mediaLongVideos}
                      currentUser={{
                        id: currentUser.id,
                        name: currentUser.name,
                        role: currentUser.role,
                      }}
                      authToken={authToken || undefined}
                      onVideosChanged={(next) => setMediaLongVideos(next)}
                    />
                  )}

                  {categoryFilteredPosts.length === 0 ? (
                    feedCategoryFilter === 'video' ? (
                      <div className="bg-white/70 dark:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl px-4 py-3 text-center text-xs text-emerald-700 dark:text-emerald-300">
                        No community video posts yet. Upload a video above to share with members!
                      </div>
                    ) : (
                      <div className="bg-emerald-50/80 dark:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-8 text-center text-xs text-emerald-700 dark:text-emerald-300">
                        {feedCategoryFilter === 'image'
                          ? 'No image posts yet. Upload a photo above to share it here!'
                          : feedCategoryFilter === 'reel'
                          ? 'No Short Reels yet. Switch the composer tab to Short Reel above and publish one!'
                          : 'No posts yet. Publish your first update above to sync across all devices!'}
                      </div>
                    )
                  ) : (
                    categoryFilteredPosts.map((p) => (
                    <div key={p.id} className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-4 space-y-3">
                      <div className="flex justify-between items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            openUserProfile({
                              id: p.authorId,
                              name: p.author.name,
                              avatar: p.author.avatar
                            })
                          }
                          className="group flex items-center gap-2.5 text-left rounded-xl p-1 -m-1 hover:bg-emerald-50 dark:hover:bg-emerald-800/60 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                          title={`View ${p.author.name}'s profile`}
                        >
                          <div className="relative shrink-0">
                            {(() => {
                              const postAvatar = getUserAvatar({
                                id: p.authorId,
                                name: p.author.name,
                                avatar: p.author.avatar
                              });
                              return (
                                <img
                                  src={postAvatar}
                                  alt=""
                                  className={`w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-950 border border-emerald-500/50 group-hover:border-emerald-400 transition ${
                                    isCustomAvatar(postAvatar) ? 'object-cover' : 'object-contain'
                                  }`}
                                />
                              );
                            })()}
                            <span
                              className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-emerald-400 border-2 border-white dark:border-emerald-950 rounded-full"
                              title="Online"
                            ></span>
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-950 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-300 group-hover:underline">
                              <span className="truncate">{p.author.name}</span>
                              {(() => {
                                const sub = getUserSubscriptionInfo({ id: p.authorId, name: p.author.name });
                                return sub.isSubscribed ? <SubscriptionCrownBadge plan={sub.plan} size="xs" /> : null;
                              })()}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-emerald-700 dark:text-emerald-300">
                              <span>{p.timestamp}</span>
                              {p.category === 'reel' && (
                                <span className="px-1.5 py-0.5 rounded-md bg-rose-500/15 border border-rose-400/50 font-black text-rose-600 dark:text-rose-300 inline-flex items-center gap-1">
                                  <Clapperboard className="w-2.5 h-2.5" /> REEL
                                </span>
                              )}
                              {p.category === 'myday' && (
                                <span className="px-1.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/50 font-bold text-amber-700 dark:text-amber-300">
                                  MyDay · {formatStoryTimeLeft(p)}
                                </span>
                              )}
                              {isAdmin && (
                                <>
                                  <span>·</span>
                                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 border border-emerald-300/70 dark:border-emerald-700 font-bold text-emerald-800 dark:text-emerald-200">
                                    {getNewsfeedLabel(p.newsfeed)}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </button>
                        {(p.authorId === currentUser.id || isAdmin) && (
                          <button
                            type="button"
                            onClick={() => handleDeletePost(p.id)}
                            className="text-red-700 dark:text-red-300 hover:text-red-100"
                            title="Delete Post"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      {p.content && <p className="text-xs text-emerald-950 dark:text-slate-100 break-words">{p.content}</p>}
                      {p.mediaUrl && p.mediaType === 'image' && (
                        <button
                          type="button"
                          onClick={() =>
                            setZoomedImage({
                              src: p.mediaUrl!,
                              caption: p.content || `${p.author.name} • ${p.timestamp}`
                            })
                          }
                          className="group relative block w-full rounded-xl overflow-hidden bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-700/50 hover:border-emerald-400/80 transition cursor-zoom-in text-left"
                          title="Tap to zoom in / zoom out"
                        >
                          <img
                            src={p.mediaUrl}
                            alt={p.content || 'Post image'}
                            className="max-h-96 w-full object-contain group-hover:scale-[1.01] transition duration-200"
                          />
                          <span className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-white/95 dark:bg-slate-950/85 border border-emerald-500/50 dark:border-emerald-400/60 text-emerald-800 dark:text-emerald-200 text-[10px] font-bold flex items-center gap-1 shadow">
                            <ZoomIn className="w-3 h-3" /> Tap to Zoom
                          </span>
                        </button>
                      )}
                      {p.mediaUrl && p.mediaType === 'video' && (
                        <ChatVideoPlayer src={p.mediaUrl} title={p.author.name} subtitle={p.timestamp} />
                      )}

                      {/* Post Engagement Counts & Analytical Views Summary Bar */}
                      {(() => {
                        const isLiked = p.likes.includes(currentUser.id);
                        const isBookmarked = (userDashboardData.bookmarkedPostIds || []).includes(p.id);
                        const likesCount = p.likes.length;
                        const commentsCount = p.comments.length;
                        const sharesCount = p.shares || 0;
                        const viewsCount = p.views || 0;
                        const uniqueViewers = p.viewedBy.length;
                        const interactionsTotal = likesCount + commentsCount + sharesCount;
                        const engagementRate =
                          viewsCount > 0 ? Math.min(999, Math.round((interactionsTotal / viewsCount) * 100)) : 0;
                        const isCommentsOpen = Boolean(openCommentsByPost[p.id]);
                        const isAnalyticsOpen = Boolean(openAnalyticsByPost[p.id]);
                        return (
                          <div className="pt-2 border-t border-emerald-100 dark:border-emerald-800/70 space-y-2.5">
                            {/* Counts & Views Strip */}
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-700 dark:text-emerald-300 px-0.5">
                              <div className="flex items-center gap-3">
                                <span className="inline-flex items-center gap-1 font-semibold">
                                  <Heart
                                    className={`w-3.5 h-3.5 ${
                                      likesCount > 0
                                        ? 'text-rose-500 fill-rose-500'
                                        : 'text-emerald-600/70 dark:text-emerald-400/70'
                                    }`}
                                  />
                                  <span>{likesCount.toLocaleString()}</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOpenCommentsByPost((prev) => ({ ...prev, [p.id]: !prev[p.id] }))
                                  }
                                  className="inline-flex items-center gap-1 font-semibold hover:text-emerald-950 dark:hover:text-white transition"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                  <span>
                                    {commentsCount} {commentsCount === 1 ? 'Comment' : 'Comments'}
                                  </span>
                                </button>
                                <span className="inline-flex items-center gap-1 font-semibold">
                                  <Share2 className="w-3.5 h-3.5" />
                                  <span>
                                    {sharesCount} {sharesCount === 1 ? 'Share' : 'Shares'}
                                  </span>
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenAnalyticsByPost((prev) => ({ ...prev, [p.id]: !prev[p.id] }))
                                }
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-bold transition ${
                                  isAnalyticsOpen
                                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-xs'
                                    : 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-200 dark:border-emerald-700/80 text-emerald-800 dark:text-emerald-200 hover:border-indigo-400'
                                }`}
                                title="View Post Analytical Insights"
                              >
                                <Eye className="w-3 h-3" />
                                <span>{viewsCount.toLocaleString()} {viewsCount === 1 ? 'view' : 'views'}</span>
                                <BarChart3 className="w-3 h-3 ml-0.5" />
                              </button>
                            </div>

                            {/* Action Buttons: Like, Comment, Share, Save */}
                            <div className="grid grid-cols-4 gap-1.5 pt-1 border-t border-emerald-100/80 dark:border-emerald-800/60">
                              <button
                                type="button"
                                onClick={() => handleTogglePostLike(p.id)}
                                className={`py-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95 whitespace-nowrap ${
                                  isLiked
                                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-400/50'
                                    : 'bg-emerald-50/70 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-800/70 border border-transparent'
                                }`}
                              >
                                <Heart className={`w-4 h-4 shrink-0 ${isLiked ? 'fill-rose-500 text-rose-500' : ''}`} />
                                <span className="truncate">{isLiked ? 'Liked' : 'Like'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenCommentsByPost((prev) => ({ ...prev, [p.id]: !prev[p.id] }))
                                }
                                className={`py-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95 whitespace-nowrap ${
                                  isCommentsOpen
                                    ? 'bg-emerald-500/20 text-emerald-950 dark:text-white border border-emerald-400/50'
                                    : 'bg-emerald-50/70 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-800/70 border border-transparent'
                                }`}
                              >
                                <MessageCircle className="w-4 h-4 shrink-0" />
                                <span className="truncate">Comment</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSharePost(p)}
                                className="py-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-emerald-50/70 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-800/70 transition active:scale-95 whitespace-nowrap"
                              >
                                <Share2 className="w-4 h-4 shrink-0" />
                                <span className="truncate">Share</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleToggleBookmarkPost(p.id)}
                                aria-pressed={isBookmarked}
                                title={isBookmarked ? 'Remove from Saved posts' : 'Save post to Saved section'}
                                className={`py-1.5 px-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition active:scale-95 whitespace-nowrap ${
                                  isBookmarked
                                    ? 'bg-amber-500/18 text-amber-700 dark:text-amber-300 border border-amber-400/60'
                                    : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-amber-500/10 hover:text-amber-700 dark:hover:text-amber-300 border border-transparent'
                                }`}
                              >
                                {isBookmarked ? (
                                  <BookmarkCheck className="w-4 h-4 shrink-0 fill-amber-500 text-amber-500" />
                                ) : (
                                  <Bookmark className="w-4 h-4 shrink-0" />
                                )}
                                <span className="truncate">{isBookmarked ? 'Saved' : 'Save'}</span>
                              </button>
                            </div>

                            {/* Inline Analytical Views Drawer */}
                            {isAnalyticsOpen && (
                              <div className="p-3 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-700/70 space-y-2.5 text-[11px]">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-1.5 font-black text-indigo-900 dark:text-indigo-200 uppercase text-[10px] tracking-wider">
                                    <BarChart3 className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                                    <span>Post Analytical Views &amp; Insights</span>
                                  </div>
                                  <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[9px] font-black">
                                    {engagementRate}% Engagement
                                  </span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                                  <div className="p-2 rounded-lg bg-white dark:bg-slate-900/80 border border-indigo-200/70 dark:border-indigo-800">
                                    <div className="text-[9px] font-bold uppercase text-indigo-700 dark:text-indigo-300">Total Views</div>
                                    <div className="text-sm font-black font-mono text-indigo-950 dark:text-white">{viewsCount.toLocaleString()}</div>
                                  </div>
                                  <div className="p-2 rounded-lg bg-white dark:bg-slate-900/80 border border-indigo-200/70 dark:border-indigo-800">
                                    <div className="text-[9px] font-bold uppercase text-indigo-700 dark:text-indigo-300">Unique Reach</div>
                                    <div className="text-sm font-black font-mono text-indigo-950 dark:text-white">{uniqueViewers.toLocaleString()}</div>
                                  </div>
                                  <div className="p-2 rounded-lg bg-white dark:bg-slate-900/80 border border-rose-200/70 dark:border-rose-800/60">
                                    <div className="text-[9px] font-bold uppercase text-rose-600 dark:text-rose-300">Likes</div>
                                    <div className="text-sm font-black font-mono text-rose-700 dark:text-rose-200">{likesCount.toLocaleString()}</div>
                                  </div>
                                  <div className="p-2 rounded-lg bg-white dark:bg-slate-900/80 border border-emerald-200/70 dark:border-emerald-800/60">
                                    <div className="text-[9px] font-bold uppercase text-emerald-700 dark:text-emerald-300">Comments</div>
                                    <div className="text-sm font-black font-mono text-emerald-900 dark:text-emerald-200">{commentsCount.toLocaleString()}</div>
                                  </div>
                                  <div className="p-2 rounded-lg bg-white dark:bg-slate-900/80 border border-sky-200/70 dark:border-sky-800/60">
                                    <div className="text-[9px] font-bold uppercase text-sky-700 dark:text-sky-300">Shares</div>
                                    <div className="text-sm font-black font-mono text-sky-900 dark:text-sky-200">{sharesCount.toLocaleString()}</div>
                                  </div>
                                </div>
                                {interactionsTotal > 0 && (
                                  <div className="space-y-1">
                                    <div className="h-2 w-full rounded-full bg-indigo-100 dark:bg-slate-900 overflow-hidden flex">
                                      {likesCount > 0 && (
                                        <div
                                          style={{ width: `${(likesCount / interactionsTotal) * 100}%` }}
                                          className="bg-rose-500 h-full"
                                          title={`Likes: ${likesCount}`}
                                        />
                                      )}
                                      {commentsCount > 0 && (
                                        <div
                                          style={{ width: `${(commentsCount / interactionsTotal) * 100}%` }}
                                          className="bg-emerald-500 h-full"
                                          title={`Comments: ${commentsCount}`}
                                        />
                                      )}
                                      {sharesCount > 0 && (
                                        <div
                                          style={{ width: `${(sharesCount / interactionsTotal) * 100}%` }}
                                          className="bg-sky-500 h-full"
                                          title={`Shares: ${sharesCount}`}
                                        />
                                      )}
                                    </div>
                                    <div className="flex flex-wrap gap-3 text-[9px] font-bold text-indigo-800 dark:text-indigo-200">
                                      <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500" /> Likes ({Math.round((likesCount / interactionsTotal) * 100)}%)</span>
                                      <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Comments ({Math.round((commentsCount / interactionsTotal) * 100)}%)</span>
                                      <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-sky-500" /> Shares ({Math.round((sharesCount / interactionsTotal) * 100)}%)</span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Inline Comments Section */}
                            {isCommentsOpen && (
                              <div className="pt-2 border-t border-emerald-100 dark:border-emerald-800/60 space-y-2.5">
                                {p.comments.length === 0 ? (
                                  <div className="text-[11px] text-emerald-700/80 dark:text-emerald-300/80 italic text-center py-2">
                                    No comments yet. Be the first to comment!
                                  </div>
                                ) : (
                                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                                    {p.comments.map((c) => {
                                      const commentAvatar = getUserAvatar({
                                        id: c.authorId,
                                        name: c.authorName,
                                        avatar: c.authorAvatar,
                                      });
                                      const canDeleteComment =
                                        isAdmin || c.authorId === currentUser.id || p.authorId === currentUser.id;
                                      return (
                                        <div
                                          key={c.id}
                                          className="flex items-start gap-2 bg-emerald-50/80 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/70 rounded-xl p-2"
                                        >
                                          <img
                                            src={commentAvatar}
                                            alt=""
                                            className={`w-7 h-7 rounded-lg bg-white dark:bg-slate-900 border border-emerald-400/50 shrink-0 ${
                                              isCustomAvatar(commentAvatar) ? 'object-cover' : 'object-contain'
                                            }`}
                                          />
                                          <div className="min-w-0 flex-1">
                                            <div className="flex items-center justify-between gap-2">
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  openUserProfile({
                                                    id: c.authorId,
                                                    name: c.authorName,
                                                    avatar: c.authorAvatar,
                                                  })
                                                }
                                                className="text-[11px] font-bold text-emerald-950 dark:text-white hover:underline truncate inline-flex items-center gap-1"
                                              >
                                                <span className="truncate">{c.authorName}</span>
                                                {(() => {
                                                  const sub = getUserSubscriptionInfo({ id: c.authorId, name: c.authorName });
                                                  return sub.isSubscribed ? <SubscriptionCrownBadge plan={sub.plan} size="xs" /> : null;
                                                })()}
                                              </button>
                                              <div className="flex items-center gap-1.5 shrink-0">
                                                <span className="text-[9px] text-emerald-700 dark:text-emerald-300">
                                                  {formatIsoTime(c.createdAt)}
                                                </span>
                                                {canDeleteComment && (
                                                  <button
                                                    type="button"
                                                    onClick={() => handleDeletePostComment(p.id, c.id)}
                                                    className="text-rose-600 dark:text-rose-400 hover:text-rose-800"
                                                    title="Delete comment"
                                                  >
                                                    <Trash2 className="w-3 h-3" />
                                                  </button>
                                                )}
                                              </div>
                                            </div>
                                            <p className="text-xs text-emerald-900 dark:text-slate-100 break-words mt-0.5">
                                              {c.text}
                                            </p>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}

                                <form
                                  onSubmit={(e) => handleAddPostComment(p.id, e)}
                                  className="flex items-center gap-2"
                                >
                                  <input
                                    type="text"
                                    maxLength={500}
                                    placeholder="Write a comment..."
                                    value={commentDraftsByPost[p.id] || ''}
                                    onChange={(e) =>
                                      setCommentDraftsByPost((prev) => ({ ...prev, [p.id]: e.target.value }))
                                    }
                                    className="flex-1 px-3 py-1.5 text-xs rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-white placeholder-emerald-600/70 dark:placeholder-emerald-400 focus:outline-none focus:border-emerald-500"
                                  />
                                  <button
                                    type="submit"
                                    disabled={
                                      Boolean(submittingCommentByPost[p.id]) ||
                                      !(commentDraftsByPost[p.id] || '').trim()
                                    }
                                    className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1 disabled:opacity-50 transition"
                                  >
                                    <Send className="w-3.5 h-3.5" />
                                    <span>Post</span>
                                  </button>
                                </form>
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  ))
                )}
              </div>
              )}
                </div>

                {/* DEDICATED NEWSFEED DASHBOARD SIDEBAR (4 cols on desktop) */}
                <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-0 min-w-0">
                  {/* Live Newsfeed Stats Grid */}
                  <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-4 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-white">
                        Feed Overview
                      </h3>
                      <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-300">
                        Live Synced
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setFeedCategoryFilter('all')}
                        className={`p-3 rounded-xl border text-left transition ${
                          feedCategoryFilter === 'all'
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-950 dark:text-white'
                            : 'bg-emerald-50/70 dark:bg-emerald-950/70 border-emerald-200 dark:border-emerald-800/70 hover:border-emerald-400'
                        }`}
                      >
                        <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">All Posts</div>
                        <div className="text-lg font-extrabold font-mono tabular-nums text-emerald-950 dark:text-white mt-0.5">
                          {filteredPosts.length}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFeedCategoryFilter('image')}
                        className={`p-3 rounded-xl border text-left transition ${
                          feedCategoryFilter === 'image'
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-950 dark:text-white'
                            : 'bg-emerald-50/70 dark:bg-emerald-950/70 border-emerald-200 dark:border-emerald-800/70 hover:border-emerald-400'
                        }`}
                      >
                        <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">Photos</div>
                        <div className="text-lg font-extrabold font-mono tabular-nums text-emerald-950 dark:text-white mt-0.5">
                          {imageFeedPosts.length}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFeedCategoryFilter('video')}
                        className={`p-3 rounded-xl border text-left transition ${
                          feedCategoryFilter === 'video'
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-950 dark:text-white'
                            : 'bg-emerald-50/70 dark:bg-emerald-950/70 border-emerald-200 dark:border-emerald-800/70 hover:border-emerald-400'
                        }`}
                      >
                        <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">Videos (30m+)</div>
                        <div className="text-lg font-extrabold font-mono tabular-nums text-emerald-950 dark:text-white mt-0.5">
                          {videoFeedPosts.length + mediaLongVideos.length}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setFeedCategoryFilter('music')}
                        className={`p-3 rounded-xl border text-left transition ${
                          feedCategoryFilter === 'music'
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-950 dark:text-white'
                            : 'bg-emerald-50/70 dark:bg-emerald-950/70 border-emerald-200 dark:border-emerald-800/70 hover:border-emerald-400'
                        }`}
                      >
                        <div className="text-[11px] text-emerald-700 dark:text-emerald-300 font-semibold">MP3 Music</div>
                        <div className="text-lg font-extrabold font-mono tabular-nums text-emerald-950 dark:text-white mt-0.5">
                          {mediaMusicTracks.length}
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Admin Channel Filter Widget */}
                  {isAdmin && (
                    <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-4 shadow-xs space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-white">
                          Newsfeed Channels
                        </h3>
                        <button
                          type="button"
                          onClick={() => setActiveTab('admin_newsfeeds')}
                          className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300 hover:underline"
                        >
                          Manage
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {[
                          { id: 'all' as const, label: 'All Feeds' },
                          { id: 'feed_a' as const, label: newsfeedConfig.feedATitle },
                          { id: 'feed_b' as const, label: newsfeedConfig.feedBTitle },
                          { id: 'feed_c' as const, label: newsfeedConfig.feedCTitle },
                        ].map((ch) => (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => setAdminNewsfeedFilter(ch.id)}
                            className={`px-2.5 py-2 rounded-xl text-[11px] font-bold truncate border transition ${
                              adminNewsfeedFilter === ch.id
                                ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-xs'
                                : 'bg-emerald-50/70 dark:bg-emerald-950/70 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 hover:border-emerald-400'
                            }`}
                          >
                            {ch.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* MP3 Music Library Quick Card */}
                  <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-4 shadow-xs space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-white">
                        <Music className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>MP3 Music Library</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFeedCategoryFilter('music')}
                        className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:underline"
                      >
                        Open MP3s
                      </button>
                    </div>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                      {mediaMusicTracks.length > 0
                        ? `${mediaMusicTracks.length} uploaded MP3 song${mediaMusicTracks.length === 1 ? '' : 's'} ready to stream & download.`
                        : 'Upload your own MP3 songs into the app to play and download anytime.'}
                    </p>
                  </div>

                  {/* Active Members in Newsfeed */}
                  <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-4 shadow-xs space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-white">
                        <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>Community Members</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFeedCategoryFilter('people')}
                        className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:underline"
                      >
                        View all ({feedPeopleList.length})
                      </button>
                    </div>
                    {feedPeopleList.length === 0 ? (
                      <p className="text-xs text-emerald-700 dark:text-emerald-300/80 py-2">
                        No members visible in this channel yet.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {feedPeopleList.slice(0, 6).map((person) => {
                          const isSelf = currentUser.id === person.id;
                          const isOnlineNow =
                            isSelf ||
                            onlineUsers.some(
                              (n) => n.trim().toLowerCase() === person.name.trim().toLowerCase()
                            );
                          const personAvatar = getUserAvatar({
                            id: person.id,
                            name: person.name,
                            avatar: person.avatar,
                          });
                          return (
                            <div
                              key={person.id}
                              className="flex items-center justify-between gap-2 p-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/70"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  openUserProfile({
                                    id: person.id,
                                    name: person.name,
                                    avatar: person.avatar,
                                  })
                                }
                                className="flex items-center gap-2.5 min-w-0 text-left group"
                              >
                                <div className="relative shrink-0">
                                  <img
                                    src={personAvatar}
                                    alt={person.name}
                                    className={`w-8 h-9 rounded-lg bg-white dark:bg-slate-900 border border-emerald-400/50 ${
                                      isCustomAvatar(personAvatar) ? 'object-cover' : 'object-contain'
                                    }`}
                                  />
                                  <span
                                    className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-emerald-950 ${
                                      isOnlineNow ? 'bg-emerald-400' : 'bg-slate-400'
                                    }`}
                                  />
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1 text-xs font-bold text-emerald-950 dark:text-white truncate group-hover:underline">
                                    <span className="truncate">{person.name}</span>
                                    {(() => {
                                      const sub = getUserSubscriptionInfo({ id: person.id, name: person.name });
                                      return sub.isSubscribed ? <SubscriptionCrownBadge plan={sub.plan} size="xs" /> : null;
                                    })()}
                                  </div>
                                  <div className="text-[10px] text-emerald-700 dark:text-emerald-300/80">
                                    {isOnlineNow ? 'Online now' : 'Member'}
                                  </div>
                                </div>
                              </button>
                              {!isSelf && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveChat(person.name);
                                    setActiveTab('messages');
                                    setActiveChatMobileView(true);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold shrink-0 transition"
                                >
                                  Chat
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Quick Switch to Main App Workspace */}
                  <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-4 shadow-xs space-y-2.5">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-950 dark:text-white">
                      App Workspace
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab('messages')}
                        className={`px-3 py-2 rounded-xl border flex items-center gap-2 text-xs font-bold transition ${theme.sidebarCard} ${theme.sidebarTitleText} hover:border-emerald-400`}
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span className="truncate">Messages</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('videos')}
                        className={`px-3 py-2 rounded-xl border flex items-center gap-2 text-xs font-bold transition ${theme.sidebarCard} ${theme.sidebarTitleText} hover:border-emerald-400`}
                      >
                        <Video className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span className="truncate">Videos</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('analytics')}
                        className={`px-3 py-2 rounded-xl border flex items-center gap-2 text-xs font-bold transition ${theme.sidebarCard} ${theme.sidebarTitleText} hover:border-emerald-400`}
                      >
                        <Award className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span className="truncate">Analytics</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('github')}
                        className={`px-3 py-2 rounded-xl border flex items-center gap-2 text-xs font-bold transition ${theme.sidebarCard} ${theme.sidebarTitleText} hover:border-emerald-400`}
                      >
                        <GitBranch className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span className="truncate">GitHub Intel</span>
                      </button>
                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => setActiveTab('ledger')}
                            className={`px-3 py-2 rounded-xl border flex items-center gap-2 text-xs font-bold transition ${theme.sidebarCard} ${theme.sidebarTitleText} hover:border-emerald-400`}
                          >
                            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span className="truncate">Milestone</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveTab('admin_security')}
                            className={`px-3 py-2 rounded-xl border flex items-center gap-2 text-xs font-bold transition ${theme.sidebarCard} ${theme.sidebarTitleText} hover:border-indigo-400`}
                          >
                            <Key className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                            <span className="truncate">Admin Studio</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </aside>
              </div>
            </div>
          )}

          {/* PEOPLE TAB */}
          {activeTab === 'people' && (
            <div className="max-w-xl mx-auto space-y-3">
              {/* Dedicated People Search Bar */}
              <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-3 space-y-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-700 dark:text-emerald-300 pointer-events-none" />
                  <input
                    type="text"
                    placeholder={isAdmin ? 'Search user by name or phone...' : 'Search user by name...'}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded-xl text-xs text-emerald-950 dark:text-white placeholder-emerald-600/60 dark:placeholder-emerald-400 focus:outline-none focus:border-emerald-500"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-md text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200/70 dark:hover:bg-emerald-800 transition"
                      aria-label="Clear user search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <div className="flex items-center justify-between text-[11px] text-emerald-700 dark:text-emerald-300 px-0.5">
                  <span>
                    Showing <span className="font-bold">{filteredUsers.length}</span> of{' '}
                    <span className="font-bold">{visibleUsersList.length}</span> user{visibleUsersList.length === 1 ? '' : 's'}
                  </span>
                  {normalizedSearch && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="font-bold text-emerald-800 dark:text-emerald-200 hover:underline"
                    >
                      Clear filter
                    </button>
                  )}
                </div>
              </div>

              {filteredUsers.length === 0 ? (
                <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-6 text-center space-y-2">
                  <div className="text-xs font-bold text-emerald-950 dark:text-white">
                    No user found for "{searchQuery.trim()}"
                  </div>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                    Try another spelling or clear the search box to see all members.
                  </p>
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-bold transition"
                    >
                      Show All Users
                    </button>
                  )}
                </div>
              ) : (
                filteredUsers.map((u) => {
                  const isMe = u.id === currentUser.id;
                  const isBlocked = blockedUsers.includes(u.name);
                  return (
                    <div
                      key={u.id}
                      className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-4 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => openUserProfile(u)}
                        className="group flex items-center gap-3 min-w-0 flex-1 text-left rounded-xl p-1 -m-1 hover:bg-emerald-50 dark:hover:bg-emerald-800/50 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                        title={`View ${u.name}'s profile`}
                      >
                        <div className="relative shrink-0">
                          <img
                            src={getUserAvatar(u)}
                            alt=""
                            className={`w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-950 border border-emerald-500/50 group-hover:border-emerald-400 transition ${
                              isCustomAvatar(getUserAvatar(u)) ? 'object-cover' : 'object-contain'
                            }`}
                          />
                          <span
                            className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 border-2 border-white dark:border-emerald-950 rounded-full"
                            title="Online"
                          ></span>
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-emerald-950 dark:text-white truncate group-hover:text-emerald-700 dark:group-hover:text-emerald-300 group-hover:underline flex items-center gap-1.5">
                            <span className="truncate">{u.name} {isMe ? '(You)' : ''}</span>
                            {(() => {
                              const sub = getUserSubscriptionInfo({ id: u.id, name: u.name });
                              return sub.isSubscribed ? (
                                <SubscriptionCrownBadge plan={sub.plan} size="xs" showLabel />
                              ) : null;
                            })()}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-emerald-700 dark:text-emerald-300">
                            <span className="truncate">{u.role === 'admin' ? 'Admin' : 'Active'} · Tap to view profile</span>
                            {isAdmin && (
                              <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 border border-emerald-300/70 dark:border-emerald-700 font-bold text-emerald-800 dark:text-emerald-200">
                                {getNewsfeedLabel(u.newsfeed)}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                      {!isMe ? (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleMessageUser(u.name)}
                            className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-400 hover:bg-emerald-300 text-slate-950 transition"
                          >
                            Message
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleBlockUser(u.name)}
                            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition ${
                              isBlocked
                                ? 'bg-red-600 text-white hover:bg-red-700'
                                : 'bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 border border-red-300 dark:border-red-700 hover:bg-red-100 dark:hover:bg-red-900'
                            }`}
                          >
                            {isBlocked ? 'Blocked' : 'Block'}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveTab('profile')}
                          className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 hover:bg-emerald-200 dark:hover:bg-emerald-800 transition shrink-0"
                        >
                          My Profile
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* VIDEOS TAB */}
          {activeTab === 'videos' &&
            (() => {
              const sharedChatVideos = messages.filter(
                (m) => m.mediaType === 'video' && Boolean(m.mediaUrl) && !blockedUsers.includes(m.sender)
              );
              return (
                <div className="max-w-4xl mx-auto space-y-4">
                  <LongVideoHubPanel
                    videos={mediaLongVideos}
                    currentUser={{
                      id: currentUser.id,
                      name: currentUser.name,
                      role: currentUser.role,
                    }}
                    authToken={authToken || undefined}
                    onVideosChanged={(next) => setMediaLongVideos(next)}
                  />

                  <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-bold text-emerald-950 dark:text-white flex items-center gap-2">
                        <Video className="w-4 h-4 text-emerald-700 dark:text-emerald-400" /> Shared Chat Videos ({sharedChatVideos.length})
                      </div>
                      <span className="text-[10px] text-emerald-700 dark:text-emerald-300">Sound Enabled • Cloud Synced</span>
                    </div>
                    {sharedChatVideos.length === 0 ? (
                      <div className="py-6 text-center text-xs text-emerald-700 dark:text-emerald-300">
                        No shared videos from chats yet. Share a video in Messages or upload a 25–30 min video above!
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {sharedChatVideos.map((vid) => (
                          <div key={vid.id} className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 space-y-2">
                            <button
                              type="button"
                              onClick={() => openUserProfile({ id: vid.senderId, name: vid.sender })}
                              className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-900 dark:text-emerald-200 hover:text-emerald-700 dark:hover:text-emerald-300 hover:underline transition"
                              title={`View ${vid.sender}'s profile`}
                            >
                              <img
                                src={getUserAvatar({ id: vid.senderId, name: vid.sender })}
                                alt=""
                                className={`w-5 h-6 rounded bg-white dark:bg-emerald-900 border border-emerald-500/50 shrink-0 ${
                                  isCustomAvatar(getUserAvatar({ id: vid.senderId, name: vid.sender }))
                                    ? 'object-cover'
                                    : 'object-contain'
                                }`}
                              />
                              <span className="truncate">{vid.sender}</span>
                            </button>
                            <ChatVideoPlayer
                              src={vid.mediaUrl!}
                              title={vid.text || `Video from ${vid.sender}`}
                              subtitle={`${vid.receiver} • ${vid.time}`}
                              compact
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

          {/* COMING SOON SCREEN WHEN ADMIN DISABLES A FEATURE */}
          {activeTabBlockedComingSoon && (
            <div className="max-w-xl mx-auto py-8 px-4">
              <div className="rounded-3xl bg-white dark:bg-[#0A1124] border border-blue-200 dark:border-[#1E325C] shadow-xl overflow-hidden text-center">
                <div className="bg-gradient-to-r from-[#060C1F] via-[#0F1F44] to-[#0A1124] px-6 py-8 text-white space-y-3">
                  <div className="w-14 h-14 rounded-2xl bg-[#2563EB] text-white mx-auto flex items-center justify-center shadow-lg">
                    <Clock className="w-7 h-7" />
                  </div>
                  <div className="inline-block px-3 py-1 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-black uppercase tracking-widest">
                    Coming Soon
                  </div>
                  <h2 className="text-2xl font-black tracking-tight">
                    {getTabDisplayName(activeTab, feedCategoryFilter)}
                  </h2>
                </div>
                <div className="p-6 space-y-4">
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    <strong>{getTabDisplayName(activeTab, feedCategoryFilter)}</strong> is currently set to{' '}
                    <strong>Coming Soon</strong> by Admin. Please check back later once it is enabled!
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('feed')}
                    className="px-6 py-2.5 rounded-xl bg-[#FF5A1F] hover:bg-[#e54f18] text-white text-xs font-extrabold shadow transition inline-flex items-center gap-2"
                  >
                    <Home className="w-4 h-4" />
                    Back to Newsfeed
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* USER DIARY PANEL */}
          {!activeTabBlockedComingSoon && activeTab === 'diary' && (
            <UserDiaryPanel
              userId={currentUser.id}
              userName={currentUser.name}
              authToken={authToken}
              isAdmin={isAdmin}
              syncTick={csvDiarySyncTick}
            />
          )}

          {!activeTabBlockedComingSoon &&
            (activeTab === 'saved' ||
              activeTab === 'user_created_name' ||
              activeTab === 'groupchat' ||
              activeTab === 'wallet' ||
              activeTab === 'choy_pro' ||
              activeTab === 'choy_wallet' ||
              activeTab === 'subscription' ||
              activeTab === 'rules' ||
              activeTab === 'acknowledgment' ||
              activeTab === 'marketplace' ||
              activeTab === 'business_invoices') && (
            <UserDashboardPanels
              section={activeTab as UserDashboardTabId}
              currentUser={currentUser}
              authToken={authToken}
              avatarUrl={getUserAvatar(currentUser)}
              isCustomAvatar={isCustomAvatar(getUserAvatar(currentUser))}
              dashboard={{ ...userDashboardData, userId: currentUser.id }}
              isBusy={isUserDashboardBusy}
              actionError={userDashboardError}
              actionNotice={userDashboardNotice}
              newsfeedLabel={getNewsfeedLabel(currentUser.newsfeed)}
              membersList={visibleUsersList}
              onlineUsers={onlineUsers}
              chatGroups={chatGroups}
              activeGroupCalls={activeGroupCalls}
              messages={messages}
              postsCount={posts.length}
              unreadMessagesCount={unreadChatRoomsCount}
              posts={posts}
              onToggleBookmarkPost={(postId, mode) => void handleToggleBookmarkPost(postId, mode)}
              onClearAllBookmarks={() => void handleClearAllBookmarks()}
              onTogglePostLike={(postId) => void handleTogglePostLike(postId)}
              onSharePostById={(postId) => {
                const target = posts.find((item) => item.id === postId);
                if (target) void handleSharePost(target);
              }}
              onZoomImage={(url) => setZoomedImage({ src: url })}
              isWalletUnlocked={isWalletUnlocked}
              onWalletUnlocked={() => setIsWalletUnlocked(true)}
              onLockWallet={() => {
                setIsWalletUnlocked(false);
                showNotice('Wallet locked.');
              }}
              onWalletPinAction={handleWalletPinAction}
              onNavigate={(tab) => setActiveTab(tab)}
              onDashboardAction={handleUserDashboardAction}
              onUpdateCreatedName={handleUpdateCreatedNameDirect}
              onSendAdminCopyToAdminChat={handleSendAdminCopyToAdminChat}
              onOpenChatRoom={(roomId) => {
                setActiveChat(roomId);
                setActiveTab('messages');
              }}
              onOpenCreateGroup={() => setIsCreateGroupModalOpen(true)}
              onOpenGroupMembers={(groupId) => setGroupMembersModalId(groupId)}
              onJoinOrStartGroupCall={(groupId) => {
                const running = activeGroupCalls.find((c) => c.roomId === groupId);
                if (running && !isInVideoCall) {
                  void joinGroupVideoCall(running.callId, running.roomId, getRoomDisplayName(groupId, chatGroups));
                } else {
                  void startVideoCall(groupId);
                }
              }}
              onOpenPrivacyModal={() => setIsPrivacyModalOpen(true)}
              onDashboardUpdated={(next) => {
                setUserDashboardData(next);
                setUserDashboardMeta((prev) => ({
                  ...prev,
                  [currentUser.id]: {
                    publicShowName: next.publicShowName,
                    choyProActive: next.choyProActive,
                    subscriptionPlan: next.subscriptionPlan,
                    subscriptionStatus: next.subscriptionStatus,
                  },
                }));
              }}
              choyProgramsConfig={choyProgramsConfig}
              onOpenAdminChoySetup={(subTab) => {
                setAdminChoySetupTab(subTab);
                setActiveTab('admin_choy_setup');
              }}
              onOpenChoyStore={() => {
                setChoyStoreView('store');
                setActiveTab('choy_store');
              }}
              onOpenSupportChat={handleOpenOrderSupportChat}
            />
          )}

          {activeTab === 'games' && (
            <GamesPanel
              currentUser={currentUser}
              walletBalance={userDashboardData.walletBalance}
              choyWalletBalance={userDashboardData.choyWalletBalance}
              theme={{
                cardBg: resolvedTheme === 'dark' ? 'bg-slate-900' : 'bg-white',
                cardBorder: resolvedTheme === 'dark' ? 'border-slate-800' : 'border-slate-200',
                textMain: resolvedTheme === 'dark' ? 'text-slate-100' : 'text-slate-900',
                textMuted: resolvedTheme === 'dark' ? 'text-slate-400' : 'text-slate-500',
              }}
              featureToggles={featureToggles}
              authToken={authToken}
              onOwnDashboardUpdated={(next) => setUserDashboardData(next)}
              onNavigatePaymentTerminal={() => setActiveTab('payment_terminal')}
              onPostSwertresBanner={async (bannerText) => {
                try {
                  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
                  if (authToken) headers.Authorization = `Bearer ${authToken}`;
                  const res = await fetch('/api/posts', {
                    method: 'POST',
                    credentials: 'include',
                    headers,
                    body: JSON.stringify({ text: bannerText, newsfeed: 'both' }),
                  });
                  const data = await res.json().catch(() => ({}));
                  if (res.ok && data.post) {
                    setPosts((prev) => [data.post, ...prev.filter((p) => p.id !== data.post.id)]);
                  }
                } catch {
                  // non-blocking
                }
              }}
            />
          )}

          {activeTab === 'employee_dtr' && (
            <EmployeeDtrPanel
              currentUser={currentUser}
              authToken={authToken}
              onOwnDashboardUpdated={setUserDashboardData}
            />
          )}

          {/* CLEAN PROFILE DASHBOARD (ALL CONTROLS MOVED TO 3-DOTS MENU DRAWER) */}
          {activeTab === 'profile' &&
            (() => {
              const myLower = currentUser.name.trim().toLowerCase();
              const myPosts = posts.filter(
                (p) => p.authorId === currentUser.id || p.author.name.trim().toLowerCase() === myLower
              );
              const myMessages = messages.filter(
                (m) => m.senderId === currentUser.id || m.sender.trim().toLowerCase() === myLower
              );
              const myMediaCount =
                myPosts.filter((p) => Boolean(p.mediaUrl)).length +
                myMessages.filter((m) => Boolean(m.mediaUrl)).length;
              const myHandle = `@${currentUser.name.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'member'}`;
              const myAvatar = getUserAvatar(currentUser);
              const hasCustomPhoto = isCustomAvatar(myAvatar);

              return (
                <div className="max-w-2xl mx-auto space-y-5">
                  {/* Facebook-style Cover Photo & User Dashboard Media Categories */}
                  <ProfileCoverMediaBar
                    currentUserName={currentUser.name}
                    avatarUrl={myAvatar}
                    isCustomAvatar={hasCustomPhoto}
                    dashboard={{ ...userDashboardData, userId: currentUser.id }}
                    authToken={authToken}
                    onTriggerProfilePic={() => profileAvatarInputRef.current?.click()}
                    onDashboardAction={handleUserDashboardAction}
                    onZoomImage={(img) => setZoomedImage(img)}
                  />

                  {/* Clean Account Identity Card */}
                  <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl overflow-hidden shadow-sm">
                    <div className="p-5 sm:p-6 flex flex-col sm:flex-row items-center sm:items-start gap-5">
                      <div className="relative w-full max-w-[220px] shrink-0">
                        <div
                          onClick={() =>
                            setZoomedImage({
                              src: myAvatar,
                              caption: `${currentUser.name} (${isAdmin ? 'Admin' : 'Active Member'})`
                            })
                          }
                          className={`relative w-full ${
                            hasCustomPhoto ? 'aspect-square max-h-[240px]' : 'aspect-[9/16] max-h-[340px]'
                          } rounded-2xl bg-emerald-50 dark:bg-emerald-950 border-2 border-emerald-500/80 dark:border-emerald-400/80 p-1.5 overflow-hidden shadow-lg cursor-zoom-in`}
                          title="Tap to zoom"
                        >
                          <img
                            src={myAvatar}
                            alt="Account portrait"
                            className={`w-full h-full rounded-xl ${
                              hasCustomPhoto ? 'object-cover' : 'object-contain'
                            }`}
                          />
                        </div>
                        <button
                          type="button"
                          disabled={isUpdatingAvatar}
                          onClick={() => profileAvatarInputRef.current?.click()}
                          className="absolute bottom-2.5 right-2.5 p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 dark:bg-emerald-400 dark:hover:bg-emerald-300 text-white dark:text-slate-950 border-2 border-white dark:border-emerald-950 shadow-lg transition disabled:opacity-60"
                          title={hasCustomPhoto ? 'Change profile picture' : 'Add profile picture'}
                          aria-label={hasCustomPhoto ? 'Change profile picture' : 'Add profile picture'}
                        >
                          {isUpdatingAvatar ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Camera className="w-4 h-4" />
                          )}
                        </button>
                        {isProfileNoteActive(profileNotes[currentUser.id]) && (
                          <button
                            type="button"
                            onClick={() => setShowProfileNoteModal(true)}
                            title="Edit profile note"
                            className="absolute -top-3 left-2 right-2 px-3 py-1.5 rounded-2xl bg-amber-100 dark:bg-slate-800 border-2 border-amber-400 text-slate-900 dark:text-amber-100 text-[11px] font-bold shadow-lg flex items-center justify-between gap-1.5 hover:scale-[1.02] transition"
                          >
                            <span className="truncate">
                              {profileNotes[currentUser.id].emoji || '💬'} {profileNotes[currentUser.id].text}
                            </span>
                            <span className="text-[9px] text-amber-700 dark:text-amber-400 shrink-0">
                              {formatNoteTimeLeft(profileNotes[currentUser.id].expiresAt)}
                            </span>
                          </button>
                        )}
                      </div>

                      <div className="min-w-0 flex-1 text-center sm:text-left space-y-2.5 pt-1">
                        <div>
                          <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">My Account</div>
                          <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                            <h2 className="text-xl font-black text-emerald-950 dark:text-white truncate">{currentUser.name}</h2>
                            {isSubscriptionActive(userDashboardData) && (
                              <SubscriptionCrownBadge plan={userDashboardData.subscriptionPlan} size="md" showLabel />
                            )}
                          </div>
                          <div className="text-xs text-emerald-700 dark:text-emerald-300 font-mono truncate">{myHandle}</div>
                          <div className="text-xs text-emerald-800 dark:text-emerald-200 font-mono tabular-nums truncate mt-0.5">
                            {currentUser.phone}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-1 text-xs text-emerald-800 dark:text-emerald-200">
                          <span className="inline-flex items-center gap-1 font-medium">
                            <Cloud className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            {storageMode === 'postgres' ? 'PostgreSQL Cloud Sync' : 'Live Server Sync'}
                          </span>
                          <span aria-hidden="true" className="text-emerald-400 dark:text-emerald-600">·</span>
                          <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                            {isAdmin ? 'Admin' : 'Active Member'}
                          </span>
                          {isAdmin && (
                            <>
                              <span aria-hidden="true" className="text-emerald-400 dark:text-emerald-600">·</span>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 border border-emerald-300/70 dark:border-emerald-700 text-[11px] font-bold text-emerald-800 dark:text-emerald-200">
                                <Globe className="w-3 h-3" />
                                {getNewsfeedLabel(currentUser.newsfeed)}
                              </span>
                            </>
                          )}
                        </div>

                        {/* Add / Change Profile Picture & Name Actions */}
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1.5">
                          <button
                            type="button"
                            disabled={isUpdatingAvatar}
                            onClick={() => profileAvatarInputRef.current?.click()}
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-400 dark:hover:bg-emerald-300 text-white dark:text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition disabled:opacity-60"
                          >
                            {isUpdatingAvatar ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Camera className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {isUpdatingAvatar
                                ? 'Saving Photo...'
                                : hasCustomPhoto
                                ? 'Change Profile Pic'
                                : 'Add Profile Pic'}
                            </span>
                          </button>
                          <button
                            type="button"
                            disabled={isUpdatingName}
                            onClick={() => (isEditingName ? cancelNameEditor() : openNameEditor())}
                            className="px-3.5 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/70 text-emerald-900 dark:text-emerald-100 hover:bg-emerald-100 dark:hover:bg-emerald-800 text-xs font-bold inline-flex items-center gap-1.5 transition disabled:opacity-60"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>{isEditingName ? 'Cancel' : 'Change Name'}</span>
                          </button>
                          {hasCustomPhoto && (
                            <button
                              type="button"
                              disabled={isUpdatingAvatar}
                              onClick={handleRemoveProfileAvatar}
                              className="px-3 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-800 text-xs font-semibold transition disabled:opacity-60"
                            >
                              Reset Photo
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setShowProfileNoteModal(true)}
                            className="px-3.5 py-2 rounded-xl border border-amber-400/70 bg-amber-100/80 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 hover:bg-amber-200 dark:hover:bg-amber-500/30 text-xs font-bold inline-flex items-center gap-1.5 transition"
                          >
                            <StickyNote className="w-3.5 h-3.5" />
                            <span>{isProfileNoteActive(profileNotes[currentUser.id]) ? 'Edit Note' : 'Add Note'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowStarRatingModal(true)}
                            className="px-3.5 py-2 rounded-xl border border-amber-400/70 bg-amber-500 text-slate-950 hover:bg-amber-400 text-xs font-black inline-flex items-center gap-1.5 shadow-sm transition"
                          >
                            <Star className="w-3.5 h-3.5 fill-slate-950" />
                            <span>{myAppRating ? `Rated ${myAppRating.rating}★` : 'Rate App (5★)'}</span>
                          </button>
                        </div>

                        {isEditingName && (
                          <form
                            onSubmit={handleSaveProfileName}
                            className="mt-3 p-3 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-700/80 space-y-2 text-left"
                          >
                            <label className="block text-[11px] font-bold text-emerald-800 dark:text-emerald-200">
                              New Display Name
                            </label>
                            {nameEditError && (
                              <div
                                role="alert"
                                className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/80 border border-rose-300 dark:border-rose-700 text-[11px] text-rose-700 dark:text-rose-200"
                              >
                                {nameEditError}
                              </div>
                            )}
                            <div className="flex flex-col sm:flex-row gap-2">
                              <input
                                type="text"
                                required
                                minLength={2}
                                maxLength={60}
                                value={nameDraft}
                                onChange={(e) => setNameDraft(e.target.value)}
                                placeholder="Enter new name..."
                                className="flex-1 min-h-[38px] px-3 py-2 rounded-xl bg-white dark:bg-emerald-900 border border-emerald-300 dark:border-emerald-700 text-xs text-emerald-950 dark:text-white placeholder-emerald-500/70 focus:outline-none focus:border-emerald-500"
                              />
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="submit"
                                  disabled={isUpdatingName || nameDraft.trim().length < 2}
                                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-400 dark:hover:bg-emerald-300 text-white dark:text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 transition disabled:opacity-50"
                                >
                                  {isUpdatingName && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                                  <span>{isUpdatingName ? 'Saving...' : 'Save Name'}</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isUpdatingName}
                                  onClick={cancelNameEditor}
                                  className="px-3 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-800 transition"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          </form>
                        )}
                      </div>
                    </div>

                    {/* Profile Activity Stats */}
                    <div className="grid grid-cols-3 divide-x divide-emerald-200 dark:divide-emerald-800 border-t border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/50">
                      <div className="py-3 px-2 text-center">
                        <div className="text-base font-black text-emerald-950 dark:text-white font-mono">{myPosts.length}</div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">Posts</div>
                      </div>
                      <div className="py-3 px-2 text-center">
                        <div className="text-base font-black text-emerald-950 dark:text-white font-mono">{myMediaCount}</div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">Media</div>
                      </div>
                      <div className="py-3 px-2 text-center">
                        <div className="text-base font-black text-emerald-950 dark:text-white font-mono">{myMessages.length}</div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">Messages</div>
                      </div>
                    </div>
                  </div>

                  {/* PROFILE VERIFICATION (KYC) — REQUIRED FOR ORDERS */}
                  <ProfileKycVerificationCard
                    currentUser={{
                      id: currentUser.id,
                      name: currentUser.name,
                      phone: currentUser.phone,
                      role: currentUser.role,
                    }}
                    authToken={authToken}
                    dashboard={{ ...userDashboardData, userId: currentUser.id }}
                    onDashboardUpdated={(next) => handleSetUserDashboardData(next)}
                    onZoomImage={(img) =>
                      setZoomedImage({
                        src: img.src,
                        caption: img.caption || `${currentUser.name} • Valid ID`,
                      })
                    }
                  />

                  {/* SECURITY SETTINGS — WALLET BIOMETRIC UNLOCK (FINGERPRINT / FACE ID) */}
                  <WalletBiometricSettingsCard
                    hasWalletPin={Boolean(userDashboardData.hasWalletPin)}
                    walletPinLockEnabled={userDashboardData.walletPinLockEnabled !== false}
                    hasWalletBiometric={Boolean(userDashboardData.hasWalletBiometric)}
                    walletBiometricEnabled={Boolean(userDashboardData.walletBiometricEnabled)}
                    walletBiometricDeviceLabel={userDashboardData.walletBiometricDeviceLabel}
                    walletBiometricEnrolledAt={userDashboardData.walletBiometricEnrolledAt}
                    userId={currentUser.id}
                    userName={currentUser.name}
                    onWalletSecurityAction={handleWalletPinAction}
                  />

                  {/* My Recent Posts */}
                  <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-4 sm:p-5 space-y-3 shadow-sm">
                    <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                      My Posts ({myPosts.length})
                    </div>
                    {myPosts.length === 0 ? (
                      <div className="p-5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-center text-xs text-emerald-700 dark:text-emerald-300">
                        You haven&apos;t published any posts yet.
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {myPosts.map((post) => (
                          <div
                            key={post.id}
                            className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 space-y-2"
                          >
                            <div className="flex items-center justify-between text-[10px] text-emerald-700 dark:text-emerald-300">
                              <span className="font-bold text-emerald-950 dark:text-white">{post.author.name}</span>
                              <span>{post.timestamp}</span>
                            </div>
                            {post.content && (
                              <p className="text-xs text-emerald-950 dark:text-slate-100 break-words">{post.content}</p>
                            )}
                            {post.mediaUrl && post.mediaType === 'image' && (
                              <div
                                onClick={() =>
                                  setZoomedImage({
                                    src: post.mediaUrl!,
                                    caption: post.content || `${post.author.name} • ${post.timestamp}`
                                  })
                                }
                                className="rounded-lg overflow-hidden bg-white dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 cursor-zoom-in"
                              >
                                <img
                                  src={post.mediaUrl}
                                  alt={post.content || 'Post image'}
                                  className="max-h-72 w-full object-contain"
                                />
                              </div>
                            )}
                            {post.mediaUrl && post.mediaType === 'video' && (
                              <ChatVideoPlayer src={post.mediaUrl} title={post.author.name} subtitle={post.timestamp} />
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

          {/* MESSAGES WITH REAL-TIME SYNC & REACTIONS */}
          {!activeTabBlockedComingSoon && activeTab === 'messages' && (
            <div className="max-w-4xl mx-auto space-y-3">
              {!pushBannerDismissed &&
                pushPermission !== 'unsupported' &&
                pushPermission !== 'denied' &&
                !isPushSubscribed && (
                  <div className="bg-emerald-900/90 dark:bg-emerald-900/80 border border-emerald-400/60 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 text-white shadow">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className="w-8 h-8 rounded-xl bg-emerald-400/20 border border-emerald-400 flex items-center justify-center shrink-0 text-emerald-300">
                        <Bell className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white">
                          Enable Home-Screen Notifications
                        </div>
                        <div className="text-[10px] text-emerald-200">
                          Receive messages &amp; incoming video call profile alerts even when Choy Chat is closed (data on).
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={isSubscribingPush}
                        onClick={() => subscribeToBackgroundPush(false)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black text-[11px] transition disabled:opacity-60"
                      >
                        {isSubscribingPush ? 'Enabling...' : 'Enable Alerts'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setPushBannerDismissed(true)}
                        className="p-1.5 text-emerald-200 hover:text-white"
                        aria-label="Dismiss notification prompt"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

            <div className={`flex flex-col md:grid md:grid-cols-3 gap-3 md:gap-4 md:h-[580px]`}>
              <div className={`${theme.messagesPanelCard} border rounded-2xl p-3 flex flex-col space-y-2 shrink-0 transition-colors ${
                activeChatMobileView ? 'hidden md:flex' : 'flex'
              }`}>
                <div className="flex items-center justify-between gap-2">
                  <div className={`text-xs font-bold uppercase flex items-center gap-1.5 ${theme.sidebarMutedText}`}>
                    <span>Chats</span>
                    {unreadChatRoomsCount > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="normal-case text-amber-600 dark:text-amber-400 font-semibold tabular-nums">
                          {unreadChatRoomsCount} unread
                        </span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {msgSearchQuery.trim() && (
                      <button
                        type="button"
                        onClick={() => setMsgSearchQuery('')}
                        className="md:hidden text-[10px] font-bold text-emerald-700 dark:text-emerald-300 hover:underline"
                      >
                        Clear search
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsCreateGroupModalOpen(true)}
                      className="min-h-[32px] px-2.5 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[11px] font-black inline-flex items-center gap-1 shadow-xs transition"
                      title="Create New Group Chat"
                    >
                      <Plus className="w-3.5 h-3.5" /> New Group
                    </button>
                  </div>
                </div>
                <div className="relative md:hidden">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search all chat history..."
                    value={msgSearchQuery}
                    onChange={(e) => {
                      setMsgSearchQuery(e.target.value);
                      setMsgSearchScope('all');
                    }}
                    className="w-full pl-8 pr-7 py-1.5 bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded-xl text-[11px] text-emerald-950 dark:text-white placeholder-emerald-600/60 dark:placeholder-emerald-400 focus:outline-none focus:border-emerald-500"
                  />
                  {msgSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setMsgSearchQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200/70 dark:hover:bg-emerald-800"
                      aria-label="Clear chat history search"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                {msgSearchQuery.trim() ? (
                  <div className="md:hidden flex flex-col gap-2 overflow-y-auto max-h-[520px] touch-pan-y pr-1">
                    {(() => {
                      const q = msgSearchQuery.trim();
                      const hits = messages
                        .filter((m) => !blockedUsers.includes(m.sender))
                        .filter((m) => messageMatchesFullText(m, q, currentUser?.name || '', chatGroups))
                        .slice()
                        .sort((a, b) => b.createdAtMs - a.createdAtMs);
                      if (hits.length === 0) {
                        return (
                          <div className="px-3 py-4 text-center text-[11px] text-emerald-700 dark:text-emerald-300">
                            No messages matched "{q}" across your chat history.
                          </div>
                        );
                      }
                      return (
                        <>
                          <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 px-1">
                            {hits.length} match{hits.length === 1 ? '' : 'es'} across all chats
                          </div>
                          {hits.map((m) => {
                            const roomLabel = getMessageRoomLabel(m, currentUser?.name || '', chatGroups);
                            const bodyText = m.text || m.transcript || (m.mediaType !== 'text' ? `[${m.mediaType}]` : '');
                            return (
                              <button
                                key={`sidebar-hit-${m.id}`}
                                type="button"
                                onClick={() => jumpToSearchResultMessage(m)}
                                className="p-2.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 hover:border-emerald-400 dark:hover:border-amber-400 text-left space-y-1 transition w-full"
                              >
                                <div className="flex items-center justify-between gap-1.5 text-[10px]">
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-200/80 dark:bg-emerald-800 text-emerald-950 dark:text-emerald-100 font-bold truncate">
                                    {highlightSearchMatches(roomLabel, q)}
                                  </span>
                                  <span className="text-emerald-600 dark:text-emerald-400 shrink-0">{m.time}</span>
                                </div>
                                <div className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">
                                  {highlightSearchMatches(m.sender, q)}
                                </div>
                                {bodyText && (
                                  <div className="text-[11px] text-emerald-950 dark:text-slate-100 line-clamp-2 break-words">
                                    {highlightSearchMatches(bodyText, q)}
                                  </div>
                                )}
                              </button>
                            );
                          })}
                        </>
                      );
                    })()}
                  </div>
                ) : (
                <div className="flex flex-col gap-2 overflow-y-auto max-h-[520px] touch-pan-y pr-1">
                  {filteredChatRooms.length === 0 ? (
                    <div className="px-3 py-2 space-y-2 text-[11px] text-emerald-700 dark:text-emerald-300">
                      <div>No chats match "{searchQuery.trim()}"</div>
                      {searchQuery.trim() && (
                        <button
                          type="button"
                          onClick={() => {
                            setMsgSearchQuery(searchQuery.trim());
                            setMsgSearchScope('all');
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-emerald-200 dark:bg-emerald-800 text-emerald-950 dark:text-white font-bold text-[10px] hover:bg-emerald-300 dark:hover:bg-emerald-700 transition"
                        >
                          Search message history for "{searchQuery.trim()}"
                        </button>
                      )}
                    </div>
                  ) : (
                    filteredChatRooms.map((room) => {
                      const isActive = activeChat === room;
                      const customGroup = chatGroups.find((g) => g.id === room);
                      const isVipGroup = room.trim().toLowerCase() === 'vip group';
                      const isRoomGroup = isVipGroup || Boolean(customGroup);
                      const displayRoomName = customGroup ? customGroup.name : room;
                      const activeRoomGroupCall = isRoomGroup
                        ? activeGroupCalls.find((c) => c.roomId === room)
                        : undefined;
                      const isRoomOnline =
                        isRoomGroup ||
                        onlineUsers.includes(room.trim().toLowerCase());
                      const roomAvatar = isRoomGroup ? '' : getUserAvatar({ name: room });
                      const latestMsg = getLatestMessageForRoom(room);
                      const snippet = latestMsg
                        ? (latestMsg.text || (latestMsg.mediaUrl ? `[Media]` : ''))
                        : customGroup
                        ? `${customGroup.memberIds.length} members`
                        : 'No messages yet';
                      const shortSnippet = snippet.length > 22 ? snippet.slice(0, 22) + '...' : snippet;
                      const isManuallyUnread = Boolean(manuallyUnreadRooms[room]);
                      const isUnread = isManuallyUnread || (latestMsg ? seenRoomMap[room] !== latestMsg.id : false);
                      const showUnreadHighlight = isManuallyUnread || (isUnread && !isActive);

                      return (
                        <button
                          key={room}
                          type="button"
                          onClick={() => {
                            setActiveChat(room);
                            setActiveChatMobileView(true);
                            if (!isManuallyUnread) {
                              markRoomSeen(room);
                            }
                          }}
                          className={`p-2.5 rounded-xl text-xs flex items-center justify-between gap-2 transition w-full text-left ${
                            isActive
                              ? `${theme.chatRoomActive}${isManuallyUnread ? ' ring-2 ring-amber-400/80 dark:ring-amber-400/70' : ''}`
                              : showUnreadHighlight
                              ? 'bg-amber-50/95 dark:bg-amber-950/40 border border-amber-400/80 dark:border-amber-500/60 hover:bg-amber-100/90 dark:hover:bg-amber-900/45 shadow-xs'
                              : theme.chatRoomInactive
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            {!isRoomGroup && (
                              <div className="relative shrink-0">
                                <img
                                  src={roomAvatar}
                                  alt=""
                                  className="w-9 h-9 rounded-lg bg-white/90 dark:bg-emerald-900 border border-emerald-500/40 object-cover"
                                />
                                <span
                                  className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-emerald-950 ${
                                    isRoomOnline ? 'bg-emerald-400' : 'bg-slate-400'
                                  }`}
                                />
                              </div>
                            )}
                            {isRoomGroup && (
                              <div className="relative w-9 h-9 rounded-lg bg-emerald-200 dark:bg-emerald-800 border border-emerald-400/50 flex items-center justify-center shrink-0 text-emerald-800 dark:text-emerald-200 font-bold">
                                <Users className="w-4 h-4" />
                                {activeRoomGroupCall && (
                                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-white dark:border-emerald-950 animate-ping" />
                                )}
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1.5">
                                <span
                                  className={`truncate inline-flex items-center gap-1 ${
                                    showUnreadHighlight
                                      ? 'font-black text-amber-700 dark:text-amber-300'
                                      : isActive
                                      ? 'font-black text-emerald-950 dark:text-white'
                                      : 'font-bold text-emerald-950 dark:text-white'
                                  }`}
                                >
                                  <span className="truncate">{displayRoomName}</span>
                                  {!isRoomGroup && (() => {
                                    const sub = getUserSubscriptionInfo({ name: room });
                                    return sub.isSubscribed ? <SubscriptionCrownBadge plan={sub.plan} size="xs" /> : null;
                                  })()}
                                </span>
                                {activeRoomGroupCall ? (
                                  <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 shrink-0">
                                    Live Call
                                  </span>
                                ) : showUnreadHighlight ? (
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-300 shrink-0">
                                    <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" aria-hidden="true" />
                                    <span>Unread</span>
                                  </span>
                                ) : null}
                              </div>
                              <div
                                className={`text-[10px] truncate ${
                                  showUnreadHighlight
                                    ? 'font-bold text-slate-900 dark:text-amber-100'
                                    : isActive
                                    ? 'font-semibold text-emerald-900 dark:text-emerald-100'
                                    : 'text-emerald-700 dark:text-emerald-300'
                                }`}
                              >
                                {customGroup ? `${customGroup.memberIds.length} members · ${shortSnippet}` : shortSnippet}
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
                )}
              </div>

              <div
                className={`md:col-span-2 rounded-2xl flex flex-col min-h-[430px] md:min-h-0 md:h-full overflow-hidden border transition-colors ${
                  msgBgMode === 'black'
                    ? 'bg-black border-neutral-800 text-white'
                    : msgBgMode === 'white'
                    ? 'bg-white border-slate-300 text-black'
                    : theme.messagesPanelCard
                } ${activeChatMobileView ? 'flex' : 'hidden md:flex'}`}
              >
                {/* Responsive Swipeable Chat Header */}
                {(() => {
                  const activeCustomGroup = chatGroups.find((g) => g.id === activeChat);
                  const isActiveGroup = activeChat === 'VIP Group' || Boolean(activeCustomGroup);
                  const activeRoomLabel = activeCustomGroup ? activeCustomGroup.name : activeChat;
                  const isActiveChatManuallyUnread = Boolean(manuallyUnreadRooms[activeChat]);
                  const runningGroupCall = isActiveGroup
                    ? activeGroupCalls.find((c) => c.roomId === activeChat)
                    : undefined;
                  const blockTargetUser = activeChat === 'VIP Group' ? 'Choy Admin' : activeChat;
                  const isBlockTargetBlocked = blockedUsers.includes(blockTargetUser);
                  return (
                <div
                  className={`p-3 border-b space-y-2 text-xs font-bold shrink-0 transition-colors ${
                    msgBgMode === 'black'
                      ? 'border-neutral-800 bg-neutral-950 text-white'
                      : msgBgMode === 'white'
                      ? 'border-slate-200 bg-white text-black'
                      : theme.chatHeaderDefault
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => setActiveChatMobileView(false)}
                        className={`md:hidden p-1.5 rounded-lg border transition shrink-0 ${theme.chatHeaderBackBtn}`}
                        title="Back to chats list"
                        aria-label="Back to chats list"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      {activeCustomGroup ? (
                        <button
                          type="button"
                          onClick={() => setGroupMembersModalId(activeCustomGroup.id)}
                          className={`group flex items-center gap-2 min-w-0 text-left rounded-lg px-1.5 py-1 -ml-1 transition ${
                            msgBgMode === 'black'
                              ? 'hover:bg-neutral-800'
                              : msgBgMode === 'white'
                              ? 'hover:bg-slate-100'
                              : theme.chatHeaderSubtleHover
                          }`}
                          title="Manage group members"
                        >
                          <div className="w-7 h-7 rounded-lg bg-emerald-400/25 border border-emerald-400/50 flex items-center justify-center shrink-0">
                            <Users className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" />
                          </div>
                          <div className="min-w-0">
                            <div
                              className={`text-sm font-black truncate group-hover:underline ${
                                msgBgMode === 'black'
                                  ? 'text-white'
                                  : msgBgMode === 'white'
                                  ? 'text-black'
                                  : theme.sidebarTitleText
                              }`}
                            >
                              {activeCustomGroup.name}
                            </div>
                            <div className="text-[10px] font-semibold opacity-80 flex items-center gap-1.5">
                              <span>Group · {activeCustomGroup.memberIds.length} members</span>
                              {isActiveChatManuallyUnread && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-amber-600 dark:text-amber-400 font-bold">Marked Unread</span>
                                </>
                              )}
                            </div>
                          </div>
                        </button>
                      ) : activeChat === 'VIP Group' ? (
                        <div className="min-w-0">
                          <span
                            className={`text-sm font-black truncate block ${
                              msgBgMode === 'black'
                                ? 'text-white'
                                : msgBgMode === 'white'
                                ? 'text-black'
                                : theme.sidebarTitleText
                            }`}
                          >
                            {activeChat}
                          </span>
                          <span className="text-[10px] font-semibold opacity-80 inline-flex items-center gap-1.5">
                            <span>Group · {visibleUsersList.length} members</span>
                            {isActiveChatManuallyUnread && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-amber-600 dark:text-amber-400 font-bold">Marked Unread</span>
                              </>
                            )}
                          </span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openUserProfile({ name: activeChat })}
                          className={`group flex items-center gap-2 min-w-0 text-left rounded-lg px-1.5 py-1 -ml-1 transition ${
                            msgBgMode === 'black'
                              ? 'hover:bg-neutral-800'
                              : msgBgMode === 'white'
                              ? 'hover:bg-slate-100'
                              : theme.chatHeaderSubtleHover
                          }`}
                          title={`View ${activeChat}'s profile`}
                        >
                          <img
                            src={getUserAvatar({ name: activeChat })}
                            alt=""
                            className={`w-6 h-7 rounded-md bg-white dark:bg-slate-900 border border-current/25 shrink-0 ${
                              isCustomAvatar(getUserAvatar({ name: activeChat })) ? 'object-cover' : 'object-contain'
                            }`}
                          />
                          <div className="min-w-0">
                            <span
                              className={`text-sm font-black truncate group-hover:underline inline-flex items-center gap-1.5 max-w-full ${
                                msgBgMode === 'black'
                                  ? 'text-white'
                                  : msgBgMode === 'white'
                                  ? 'text-black'
                                  : theme.sidebarTitleText
                              }`}
                            >
                              <span className="truncate">{activeChat}</span>
                              {(() => {
                                const sub = getUserSubscriptionInfo({ name: activeChat });
                                return sub.isSubscribed ? <SubscriptionCrownBadge plan={sub.plan} size="sm" /> : null;
                              })()}
                            </span>
                            {isActiveChatManuallyUnread && (
                              <div className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
                                Marked Unread
                              </div>
                            )}
                          </div>
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 min-w-0 shrink-0 max-w-[68%] sm:max-w-none">
                      <div className="flex items-center gap-1.5 overflow-x-auto touch-pan-x overscroll-x-contain [-webkit-overflow-scrolling:touch] pb-0.5">
                        {activeCustomGroup ? (
                          <button
                            type="button"
                            onClick={() => setGroupMembersModalId(activeCustomGroup.id)}
                            className={`px-2.5 py-1.5 border rounded-lg flex items-center gap-1 shadow shrink-0 whitespace-nowrap text-[11px] transition ${theme.chatSecondaryBtn}`}
                            title="View or manage group members"
                          >
                            <Users className="w-3.5 h-3.5" /> Members ({activeCustomGroup.memberIds.length})
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleBlockUser(blockTargetUser)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold shrink-0 whitespace-nowrap ${
                              isBlockTargetBlocked
                                ? 'bg-red-600 text-white'
                                : 'bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 border border-red-300 dark:border-red-700'
                            }`}
                            title="Block / Unblock User"
                          >
                            {isBlockTargetBlocked ? 'Unblock' : 'Block'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setGalleryScope('chat');
                            setGalleryFilter('video');
                            setSelectedGalleryVideo(null);
                            setIsMediaGalleryOpen(true);
                          }}
                          className="px-2.5 py-1.5 bg-cyan-500/20 border border-cyan-400/50 text-cyan-800 dark:text-cyan-200 rounded-lg flex items-center gap-1 shadow shrink-0 whitespace-nowrap hover:bg-cyan-400 hover:text-slate-950 text-[11px] transition"
                          title="Shared Chat Videos (with Sound)"
                        >
                          <Video className="w-3.5 h-3.5" /> Videos
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setGalleryScope('chat');
                            setGalleryFilter('all');
                            setSelectedGalleryVideo(null);
                            setIsMediaGalleryOpen(true);
                          }}
                          className={`px-2.5 py-1.5 border rounded-lg flex items-center gap-1 shadow shrink-0 whitespace-nowrap text-[11px] transition ${theme.chatSecondaryBtn}`}
                          title="Shared Media Gallery"
                        >
                          <ImageIcon className="w-3.5 h-3.5" /> Gallery
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (runningGroupCall && !isInVideoCall) {
                              void joinGroupVideoCall(runningGroupCall.callId, runningGroupCall.roomId, activeRoomLabel);
                            } else {
                              void startVideoCall(activeChat);
                            }
                          }}
                          className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1 shadow shrink-0 whitespace-nowrap text-[11px] transition ${theme.chatAccentBtn}`}
                        >
                          {isActiveGroup ? <Video className="w-3.5 h-3.5" /> : <PhoneCall className="w-3.5 h-3.5" />}
                          {runningGroupCall ? 'Join Call' : isActiveGroup ? 'Group Call' : 'Call'}
                        </button>
                      </div>

                      {/* Chat Header Context Menu (kept outside overflow-x-auto so dropdown never clips) */}
                      <div ref={chatHeaderMenuRef} className="relative shrink-0">
                        <button
                          type="button"
                          onClick={() => setIsChatHeaderMenuOpen((open) => !open)}
                          aria-label="Chat options"
                          aria-haspopup="menu"
                          aria-expanded={isChatHeaderMenuOpen}
                          title="Chat options"
                          className={`p-1.5 border rounded-lg flex items-center justify-center shadow transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                            isActiveChatManuallyUnread
                              ? 'border-amber-400/80 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
                              : theme.chatSecondaryBtn
                          }`}
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {isChatHeaderMenuOpen && (
                          <div
                            role="menu"
                            aria-label="Chat context menu"
                            className={`absolute right-0 top-full mt-1.5 w-56 rounded-xl border shadow-xl z-40 p-1.5 space-y-1 ${theme.drawerAside}`}
                          >
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                if (isActiveChatManuallyUnread) {
                                  markRoomRead(activeChat);
                                  showNotice(`Marked "${activeRoomLabel}" as read.`);
                                } else {
                                  markRoomUnread(activeChat);
                                  showNotice(`Marked "${activeRoomLabel}" as unread.`);
                                }
                                setIsChatHeaderMenuOpen(false);
                              }}
                              className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2.5 transition cursor-pointer ${
                                isActiveChatManuallyUnread
                                  ? 'text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10'
                                  : 'text-amber-700 dark:text-amber-300 hover:bg-amber-500/10'
                              }`}
                            >
                              {isActiveChatManuallyUnread ? (
                                <MailOpen className="w-4 h-4 shrink-0" />
                              ) : (
                                <Mail className="w-4 h-4 shrink-0" />
                              )}
                              <div className="min-w-0">
                                <div className="leading-tight">
                                  {isActiveChatManuallyUnread ? 'Mark as Read' : 'Mark as Unread'}
                                </div>
                                <div className="text-[10px] font-medium opacity-75">
                                  {isActiveChatManuallyUnread
                                    ? 'Remove unread highlight'
                                    : 'Keep chat highlighted'}
                                </div>
                              </div>
                            </button>

                            <div className="h-px bg-slate-200 dark:bg-slate-700/80 my-1" />

                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                handleDownloadChatBackup('json');
                                setIsChatHeaderMenuOpen(false);
                              }}
                              className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition cursor-pointer ${theme.drawerSegmentedInactive}`}
                            >
                              <Download className="w-3.5 h-3.5 shrink-0" />
                              <span>Download Backup (JSON)</span>
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                handleDownloadChatBackup('txt');
                                setIsChatHeaderMenuOpen(false);
                              }}
                              className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition cursor-pointer ${theme.drawerSegmentedInactive}`}
                            >
                              <Download className="w-3.5 h-3.5 shrink-0" />
                              <span>Download Backup (.txt)</span>
                            </button>

                            {activeCustomGroup ? (
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  setGroupMembersModalId(activeCustomGroup.id);
                                  setIsChatHeaderMenuOpen(false);
                                }}
                                className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition cursor-pointer ${theme.drawerSegmentedInactive}`}
                              >
                                <Users className="w-3.5 h-3.5 shrink-0" />
                                <span>Manage Group Members</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => {
                                  handleToggleBlockUser(blockTargetUser);
                                  setIsChatHeaderMenuOpen(false);
                                }}
                                className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2.5 transition cursor-pointer ${theme.drawerSegmentedInactive}`}
                              >
                                <Ban className="w-3.5 h-3.5 shrink-0" />
                                <span>{isBlockTargetBlocked ? 'Unblock User' : 'Block User'}</span>
                              </button>
                            )}

                            <div className="h-px bg-slate-200 dark:bg-slate-700/80 my-1" />

                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setDeleteConvoTarget({
                                  room: activeChat,
                                  label: activeRoomLabel,
                                });
                                setIsChatHeaderMenuOpen(false);
                              }}
                              className="w-full text-left px-3 py-1.5 rounded-lg text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 flex items-center gap-2.5 transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5 shrink-0" />
                              <span>Delete Chat</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  {runningGroupCall && !isInVideoCall && (
                    <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/50 text-[11px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
                        <span className="font-bold truncate">
                          Group video call active ({runningGroupCall.participantCount} in call: {runningGroupCall.participantNames.join(', ')})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void joinGroupVideoCall(runningGroupCall.callId, runningGroupCall.roomId, activeRoomLabel)
                        }
                        className="px-3 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black shrink-0"
                      >
                        Join Video
                      </button>
                    </div>
                  )}
                  <div className="space-y-1.5 w-full">
                    <div className="flex flex-wrap items-center gap-1.5 w-full">
                      <div className="relative flex-1 min-w-[180px]">
                        <Search className={`absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none ${theme.searchIcon}`} />
                        <input
                          type="text"
                          placeholder={
                            msgSearchScope === 'all'
                              ? 'Search all chat history (messages, transcripts, senders)...'
                              : `Search messages in ${activeRoomLabel}...`
                          }
                          value={msgSearchQuery}
                          onChange={(e) => setMsgSearchQuery(e.target.value)}
                          className={`w-full pl-8 pr-7 py-1.5 border rounded-lg text-[11px] font-normal focus:outline-none ${theme.chatSearchInputDefault}`}
                        />
                        {msgSearchQuery && (
                          <button
                            type="button"
                            onClick={() => setMsgSearchQuery('')}
                            className={`absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded transition ${theme.drawerSegmentedInactive}`}
                            aria-label="Clear message search"
                            title="Clear search"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <div className={`inline-flex rounded-lg border p-0.5 shrink-0 ${theme.drawerSectionCard}`}>
                        <button
                          type="button"
                          onClick={() => setMsgSearchScope('all')}
                          className={`px-2 py-1 rounded-md text-[10px] font-bold transition ${
                            msgSearchScope === 'all'
                              ? theme.chatActivePill
                              : theme.drawerSegmentedInactive
                          }`}
                        >
                          All Chats
                        </button>
                        <button
                          type="button"
                          onClick={() => setMsgSearchScope('room')}
                          className={`px-2 py-1 rounded-md text-[10px] font-bold transition ${
                            msgSearchScope === 'room'
                              ? theme.chatActivePill
                              : theme.drawerSegmentedInactive
                          }`}
                        >
                          This Chat
                        </button>
                      </div>
                      <div
                        className={`inline-flex items-center gap-1 rounded-lg border p-0.5 shrink-0 ${
                          msgBgMode === 'black'
                            ? 'bg-neutral-900 border-neutral-700'
                            : msgBgMode === 'white'
                            ? 'bg-slate-100 border-slate-300'
                            : theme.drawerSectionCard
                        }`}
                        title="Message Background Color"
                      >
                        <button
                          type="button"
                          onClick={() => selectMsgBgMode('default')}
                          className={`px-2 py-1 rounded-md text-[10px] font-bold inline-flex items-center gap-1 transition ${
                            msgBgMode === 'default'
                              ? theme.chatActivePill
                              : msgBgMode === 'black'
                              ? 'text-neutral-300 hover:text-white'
                              : 'text-slate-700 hover:text-black'
                          }`}
                          title="Use Active Theme Chat Surface"
                        >
                          <span className={`w-2.5 h-2.5 rounded-full bg-gradient-to-br ${theme.swatchGradient} border border-white/60 shrink-0`} />
                          <span>Theme</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => selectMsgBgMode('black')}
                          className={`px-2 py-1 rounded-md text-[10px] font-bold inline-flex items-center gap-1 transition ${
                            msgBgMode === 'black'
                              ? 'bg-black text-white border border-white/60 shadow-2xs'
                              : msgBgMode === 'white'
                              ? 'text-slate-800 hover:bg-slate-200'
                              : theme.drawerSegmentedInactive
                          }`}
                          title="Black Background / White Font"
                        >
                          <span className="w-2.5 h-2.5 rounded-full bg-black border border-neutral-400 shrink-0" />
                          <span>Black</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => selectMsgBgMode('white')}
                          className={`px-2 py-1 rounded-md text-[10px] font-bold inline-flex items-center gap-1 transition ${
                            msgBgMode === 'white'
                              ? 'bg-white text-black border border-slate-400 shadow-2xs'
                              : msgBgMode === 'black'
                              ? 'text-neutral-200 hover:bg-neutral-800'
                              : theme.drawerSegmentedInactive
                          }`}
                          title="White Background / Black Font"
                        >
                          <span className="w-2.5 h-2.5 rounded-full bg-white border border-slate-500 shrink-0" />
                          <span>White</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={readReceiptsEnabled}
                        disabled={isSavingReadReceipts}
                        onClick={() => void handleToggleReadReceipts()}
                        title={
                          readReceiptsEnabled
                            ? 'Read Receipts ON — click to hide your Seen status for more privacy'
                            : 'Read Receipts OFF (Private) — click to turn read receipts back on'
                        }
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[10px] font-bold shrink-0 transition disabled:opacity-60 ${
                          readReceiptsEnabled
                            ? msgBgMode === 'black'
                              ? 'bg-sky-500/20 border-sky-400/50 text-sky-300 hover:bg-sky-500/30'
                              : msgBgMode === 'white'
                              ? 'bg-blue-50 border-blue-300 text-[#1D4ED8] hover:bg-blue-100'
                              : 'bg-[#2563EB]/12 dark:bg-sky-500/20 border-[#2563EB]/35 dark:border-sky-400/40 text-[#1D4ED8] dark:text-sky-300 hover:bg-[#2563EB]/20'
                            : msgBgMode === 'black'
                            ? 'bg-neutral-900 border-neutral-700 text-neutral-300 hover:bg-neutral-800'
                            : msgBgMode === 'white'
                            ? 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200'
                            : 'bg-slate-100 dark:bg-white/10 border-slate-300 dark:border-white/20 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/15'
                        }`}
                      >
                        {readReceiptsEnabled ? (
                          <CheckCheck className="w-3.5 h-3.5 shrink-0" strokeWidth={2.3} />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                        )}
                        <span>{readReceiptsEnabled ? 'Receipts: On' : 'Receipts: Off'}</span>
                      </button>
                    </div>
                    {msgSearchQuery.trim() && (() => {
                      const q = msgSearchQuery.trim();
                      const matchCount = messages
                        .filter((m) => !blockedUsers.includes(m.sender))
                        .filter((m) =>
                          msgSearchScope === 'all' ? true : messageBelongsToRoom(m, activeChat, currentUser?.name || '')
                        )
                        .filter((m) => messageMatchesFullText(m, q, currentUser?.name || '', chatGroups)).length;
                      return (
                        <div className={`flex items-center justify-between gap-2 px-1 text-[10px] font-normal ${theme.sidebarMutedText}`}>
                          <span>
                            Found <span className={`font-bold ${theme.sidebarTitleText}`}>{matchCount}</span> match
                            {matchCount === 1 ? '' : 'es'}{' '}
                            {msgSearchScope === 'all' ? 'across all chat history (newest first)' : `in ${activeRoomLabel}`}
                          </span>
                          <button
                            type="button"
                            onClick={() => setMsgSearchQuery('')}
                            className={`font-bold hover:underline shrink-0 ${theme.sidebarTitleText}`}
                          >
                            Clear
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                </div>
                  );
                })()}

                {(() => {
                  const activeKey = activeChat.trim().toLowerCase();
                  const myKey = (currentUser?.name || '').trim().toLowerCase();
                  const isGroupScope =
                    isCustomGroupRoomId(activeChat) ||
                    activeKey === 'vip group' ||
                    activeKey === 'choy admin';
                  const directPin = pinnedMessagesByRoom[activeKey];
                  const dmCounterPin =
                    !isGroupScope && pinnedMessagesByRoom[myKey]?.senderName?.trim().toLowerCase() === activeKey
                      ? pinnedMessagesByRoom[myKey]
                      : undefined;
                  const activePin = directPin || dmCounterPin;
                  if (!activePin) return null;
                  return (
                    <div className="px-3 py-2 border-b border-amber-300/60 dark:border-amber-700/60 bg-amber-50/90 dark:bg-amber-950/60 flex items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setHighlightedMsgId(activePin.messageId);
                          const el = document.getElementById(`chat-msg-${activePin.messageId}`);
                          el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }}
                        className="flex items-center gap-2 min-w-0 text-left flex-1"
                      >
                        <Pin className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[10px] font-black text-amber-800 dark:text-amber-300 truncate">
                            Pinned · {activePin.senderName}
                          </div>
                          <div className="text-[11px] text-slate-800 dark:text-slate-100 truncate">
                            {activePin.text}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleUnpinRoomMessage(activePin.roomId || activeChat)}
                        className="px-2 py-1 rounded-lg border border-amber-300 dark:border-amber-700 text-[10px] font-bold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900 shrink-0 inline-flex items-center gap-1"
                        title="Unpin message"
                      >
                        <PinOff className="w-3 h-3" />
                        <span>Unpin</span>
                      </button>
                    </div>
                  );
                })()}

                <div
                  className={`flex-1 overflow-y-auto overscroll-y-auto touch-pan-y [-webkit-overflow-scrolling:touch] p-3 space-y-3 min-h-[240px] max-h-[55dvh] md:max-h-none transition-colors ${
                    msgBgMode === 'black'
                      ? 'bg-black text-white'
                      : msgBgMode === 'white'
                      ? 'bg-white text-black'
                      : theme.chatBodyDefaultBg
                  }`}
                >
                  {(() => {
                    const trimmedMsgQuery = msgSearchQuery.trim();
                    const isCrossRoomSearch = Boolean(trimmedMsgQuery) && msgSearchScope === 'all';
                    const filteredMsgs = messages
                      .filter((m) => !blockedUsers.includes(m.sender))
                      .filter((m) =>
                        isCrossRoomSearch ? true : messageBelongsToRoom(m, activeChat, currentUser?.name || '')
                      )
                      .filter((m) =>
                        !trimmedMsgQuery || messageMatchesFullText(m, trimmedMsgQuery, currentUser?.name || '', chatGroups)
                      );
                    const displayedMsgs = isCrossRoomSearch
                      ? [...filteredMsgs].sort((a, b) => b.createdAtMs - a.createdAtMs)
                      : filteredMsgs;

                    if (displayedMsgs.length === 0 && trimmedMsgQuery) {
                      return (
                        <div className="py-10 px-4 text-center space-y-2.5">
                          <div className="text-xs font-bold text-emerald-950 dark:text-white">
                            No messages matched "{trimmedMsgQuery}"
                            {msgSearchScope === 'room' ? ` in ${getRoomDisplayName(activeChat, chatGroups)}` : ' across all chat history'}
                          </div>
                          <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                            Full-text search checks message text, voice transcripts, sender names, and chat rooms.
                          </p>
                          <div className="flex items-center justify-center gap-2 pt-1">
                            {msgSearchScope === 'room' && (
                              <button
                                type="button"
                                onClick={() => setMsgSearchScope('all')}
                                className="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[11px] font-bold transition"
                              >
                                Search All Chats
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setMsgSearchQuery('')}
                              className="px-3 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-800 text-emerald-950 dark:text-white text-[11px] font-bold border border-emerald-300 dark:border-emerald-700 transition"
                            >
                              Clear Search
                            </button>
                          </div>
                        </div>
                      );
                    }

                    const isGroupActiveRoom =
                      isCustomGroupRoomId(activeChat) ||
                      activeChat.trim().toLowerCase() === 'vip group';
                    let lastSeenOutgoingIdx = -1;
                    let lastOutgoingIdx = -1;
                    if (!isCrossRoomSearch) {
                      displayedMsgs.forEach((msg, i) => {
                        if (msg.isMe && !msg.isQueuedOffline && !msg.isLocalOnly) {
                          lastOutgoingIdx = i;
                          const readers = (msg.seenBy || []).filter(
                            (r) => r.userId && r.userId !== currentUser?.id
                          );
                          if (readers.length > 0) {
                            lastSeenOutgoingIdx = i;
                          }
                        }
                      });
                    }

                    return displayedMsgs.map((m, msgIndex) => {
                      const roomLabel = getMessageRoomLabel(m, currentUser?.name || '', chatGroups);
                      const isJumpHighlighted = highlightedMsgId === m.id;
                      const otherReaders =
                        m.isMe && !m.isQueuedOffline && !m.isLocalOnly
                          ? (m.seenBy || []).filter((r) => r.userId && r.userId !== currentUser?.id)
                          : [];
                      const isLatestSeenOutgoing =
                        otherReaders.length > 0 &&
                        (isCrossRoomSearch || msgIndex === lastSeenOutgoingIdx);
                      const isLatestUnreadOutgoing =
                        m.isMe &&
                        !m.isQueuedOffline &&
                        !m.isLocalOnly &&
                        otherReaders.length === 0 &&
                        !isCrossRoomSearch &&
                        msgIndex === lastOutgoingIdx;
                      const seenTooltip =
                        otherReaders.length > 0
                          ? `Seen by ${otherReaders
                              .map((r) => {
                                const uName = r && typeof r === 'object' && r.userName ? r.userName : 'Member';
                                return r && r.seenAt ? `${uName} (${formatIsoTime(r.seenAt)})` : uName;
                              })
                              .join(', ')}`
                          : '';
                      const latestReader =
                        otherReaders.length > 0 ? otherReaders[otherReaders.length - 1] : null;
                      const latestSeenTime =
                        latestReader && typeof latestReader === 'object' && latestReader.seenAt ? formatIsoTime(latestReader.seenAt) : '';
                      const getSafeName = (item: any) => (item && typeof item === 'object' && item.userName ? item.userName : 'Member');
                      const seenCompactLabel = isGroupActiveRoom || otherReaders.length > 1
                        ? otherReaders.length === 1
                          ? `Seen by ${getSafeName(otherReaders[0])}`
                          : otherReaders.length === 2
                          ? `Seen by ${getSafeName(otherReaders[0])}, ${getSafeName(otherReaders[1])}`
                          : `Seen by ${getSafeName(otherReaders[0])} +${otherReaders.length - 1}`
                        : latestSeenTime
                        ? `Seen · ${latestSeenTime}`
                        : 'Seen';
                      return (
                      <div
                        key={m.id}
                        id={`chat-msg-${m.id}`}
                        className={`flex flex-col ${isCrossRoomSearch ? 'items-start' : m.isMe ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`text-[10px] px-1 mb-0.5 flex flex-wrap items-center gap-1.5 ${
                            msgBgMode === 'black'
                              ? 'text-neutral-300'
                              : msgBgMode === 'white'
                              ? 'text-slate-700'
                              : m.isMe
                              ? theme.chatBubbleMeMeta
                              : theme.chatBubbleOtherMeta
                          }`}
                        >
                          {isCrossRoomSearch && (
                            <button
                              type="button"
                              onClick={() => jumpToSearchResultMessage(m)}
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-bold transition ${theme.chatSecondaryBtn}`}
                              title={`Open ${roomLabel} chat at this message`}
                            >
                              <span>{highlightSearchMatches(roomLabel, trimmedMsgQuery)}</span>
                              <span className="text-[9px] opacity-80">→ View</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openUserProfile({ id: m.senderId, name: m.sender })}
                            className={`font-bold hover:underline transition ${
                              msgBgMode === 'black'
                                ? 'hover:text-white'
                                : msgBgMode === 'white'
                                ? 'hover:text-black'
                                : 'hover:opacity-80'
                            }`}
                            title={`View ${m.sender}'s profile`}
                          >
                            {trimmedMsgQuery ? highlightSearchMatches(m.sender, trimmedMsgQuery) : m.sender}
                          </button>
                          <span>• {m.time}</span>
                          {m.isQueuedOffline && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 font-bold text-[9px] border border-amber-300/70 dark:border-amber-500/40">
                              <Clock className="w-2.5 h-2.5" /> Queued (Offline)
                            </span>
                          )}
                        </div>
                        <div
                          className={`p-3 rounded-2xl text-xs space-y-2 max-w-[85%] transition-all ${
                            msgBgMode === 'black'
                              ? m.isMe
                                ? 'bg-neutral-800 border border-neutral-700 text-white'
                                : 'bg-neutral-900 border border-neutral-800 text-white'
                              : msgBgMode === 'white'
                              ? m.isMe
                                ? 'bg-slate-200/80 border border-slate-300 text-black'
                                : 'bg-slate-50 border border-slate-300 text-black shadow-2xs'
                              : m.isMe
                              ? theme.chatBubbleMeDefault
                              : theme.chatBubbleOtherDefault
                          } ${
                            m.isQueuedOffline ? 'border border-amber-400/80 opacity-90' : ''
                          } ${
                            isJumpHighlighted ? 'ring-2 ring-amber-400 dark:ring-amber-300 shadow-lg' : ''
                          }`}
                        >
                          {m.replyTo && m.replyTo.id && (
                            <button
                              type="button"
                              onClick={() => {
                                setHighlightedMsgId(m.replyTo!.id);
                                const el = document.getElementById(`chat-msg-${m.replyTo!.id}`);
                                el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                              }}
                              className="w-full text-left px-2.5 py-1.5 rounded-xl bg-black/10 dark:bg-white/10 border border-black/10 dark:border-white/15 hover:opacity-90 transition"
                            >
                              <div className="text-[10px] font-black opacity-85 flex items-center gap-1">
                                <Reply className="w-3 h-3 shrink-0" />
                                <span className="truncate">{m.replyTo.senderName}</span>
                              </div>
                              <div className="text-[11px] opacity-80 truncate">{m.replyTo.text}</div>
                            </button>
                          )}
                          {((m.mediaType as string) === 'image' || String(m.mediaType).toLowerCase() === 'image' || String(m.mediaType).toLowerCase() === 'photo' || Boolean(m.mediaUrl && !m.mediaType && (m.mediaUrl.startsWith('data:image/') || m.mediaUrl.match(/\.(png|jpg|jpeg|webp|gif)$/i)))) && m.mediaUrl && (
                            <ChatImageMessage
                              src={m.mediaUrl}
                              alt="Chat Photo"
                              onZoom={(resolvedSrc) =>
                                setZoomedImage({
                                  src: resolvedSrc,
                                  caption: m.text || `${m.sender} • ${m.time}`,
                                })
                              }
                            />
                          )}
                          {m.mediaType === 'video' && m.mediaUrl && <ChatVideoPlayer src={m.mediaUrl} compact />}
                          {m.mediaType === 'audio' && m.mediaUrl && (
                            <div className="space-y-1.5 w-full">
                              <audio src={m.mediaUrl} controls className="w-full h-8" />
                              <div
                                className={`text-[11px] p-2.5 rounded-xl border flex flex-col gap-1 shadow-xs ${
                                  msgBgMode === 'black'
                                    ? 'bg-neutral-950 border-neutral-700 text-white'
                                    : msgBgMode === 'white'
                                    ? 'bg-white border-slate-300 text-black'
                                    : m.isMe
                                    ? theme.chatBubbleMeAudioBox
                                    : theme.chatBubbleOtherAudioBox
                                }`}
                              >
                                <div
                                  className={`flex items-center gap-1.5 font-bold ${
                                    msgBgMode === 'black'
                                      ? 'text-neutral-300'
                                      : msgBgMode === 'white'
                                      ? 'text-slate-800'
                                      : m.isMe
                                      ? theme.chatBubbleMeAudioLabel
                                      : theme.chatBubbleOtherAudioLabel
                                  }`}
                                >
                                  <Mic className="w-3.5 h-3.5 shrink-0" />
                                  <span>Voice Transcription:</span>
                                </div>
                                <p
                                  translate="no"
                                  className={`notranslate italic break-words leading-relaxed ${
                                    msgBgMode === 'black'
                                      ? 'text-white'
                                      : msgBgMode === 'white'
                                      ? 'text-black'
                                      : m.isMe
                                      ? theme.chatBubbleMeAudioText
                                      : theme.chatBubbleOtherAudioText
                                  }`}
                                >
                                  {trimmedMsgQuery
                                    ? highlightSearchMatches(
                                        m.transcript || m.text || 'Voice message transcription',
                                        trimmedMsgQuery
                                      )
                                    : m.transcript || m.text || 'Voice message transcription'}
                                </p>
                              </div>
                            </div>
                          )}
                          {m.mediaType === 'file' && (
                            <div
                              className={`text-[10px] font-semibold ${
                                msgBgMode === 'default'
                                  ? m.isMe
                                    ? theme.chatBubbleMeFileText
                                    : theme.chatBubbleOtherFileText
                                  : 'text-amber-500'
                              }`}
                            >
                              📎 File Attachment
                            </div>
                          )}
                          {m.text && (() => {
                            const angpaoMatch = /^\[CHOY_ANGPAO::([a-zA-Z0-9_-]+)\]/.exec(m.text.trim());
                            const splitMatch = /^\[CHOY_SPLIT::([a-zA-Z0-9_-]+)\]/.exec(m.text.trim());
                            if (angpaoMatch) {
                              const foundAngpao = chatAngpaos.find((a) => a.id === angpaoMatch[1]);
                              if (foundAngpao) {
                                return (
                                  <ChatAngpaoCard
                                    angpao={foundAngpao}
                                    currentUserId={currentUser?.id || ''}
                                    claiming={claimingAngpaoId === foundAngpao.id}
                                    onClaim={(id) => void handleClaimAngpao(id)}
                                  />
                                );
                              }
                            }
                            if (splitMatch) {
                              const foundSplit = chatSplitBills.find((s) => s.id === splitMatch[1]);
                              if (foundSplit) {
                                return (
                                  <ChatSplitBillCard
                                    splitBill={foundSplit}
                                    currentUserId={currentUser?.id || ''}
                                    paying={payingSplitId === foundSplit.id}
                                    onPay={(id) => void handlePaySplitBill(id)}
                                  />
                                );
                              }
                            }
                            return (
                              <div translate="no" className="notranslate break-words">
                                {trimmedMsgQuery ? highlightSearchMatches(m.text, trimmedMsgQuery) : m.text}
                              </div>
                            );
                          })()}

                          {m.reactions && m.reactions.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-1">
                              <AnimatePresence initial={false}>
                                {m.reactions.map((emoji, rIdx) => {
                                  const isPopped = poppedReactionKey === `${m.id}:${rIdx}`;
                                  return (
                                    <motion.button
                                      key={`${m.id}-r-${rIdx}-${emoji}`}
                                      type="button"
                                      onClick={() => {
                                        if ((m.reactions?.length || 0) < 20) {
                                          void addReactionToMessage(m, emoji);
                                        } else {
                                          triggerReactionPop(m.id, rIdx);
                                        }
                                      }}
                                      initial={
                                        reducedMotion
                                          ? { opacity: 0 }
                                          : { scale: 0, y: 10, rotate: -18, opacity: 0 }
                                      }
                                      animate={
                                        reducedMotion
                                          ? { opacity: 1 }
                                          : isPopped
                                          ? {
                                              scale: [0.35, 1.48, 0.86, 1.15, 1],
                                              y: [8, -8, 1, -2, 0],
                                              rotate: [-14, 12, -5, 2, 0],
                                              opacity: 1,
                                            }
                                          : {
                                              scale: [0.4, 1.3, 0.92, 1.06, 1],
                                              y: [6, -5, 1, 0],
                                              rotate: [-10, 8, -3, 0],
                                              opacity: 1,
                                            }
                                      }
                                      exit={reducedMotion ? { opacity: 0 } : { scale: 0, opacity: 0 }}
                                      transition={
                                        reducedMotion
                                          ? { duration: 0.12 }
                                          : { duration: isPopped ? 0.54 : 0.42, ease: [0.22, 1, 0.36, 1] }
                                      }
                                      whileHover={reducedMotion ? undefined : { scale: 1.18, y: -2 }}
                                      whileTap={reducedMotion ? undefined : { scale: 0.84 }}
                                      title={`React ${emoji}`}
                                      className={`relative px-1.5 py-0.5 rounded-full text-[11px] leading-none border cursor-pointer select-none shadow-2xs ${
                                        msgBgMode === 'default'
                                          ? m.isMe
                                            ? theme.chatBubbleMeReactionChip
                                            : theme.chatBubbleOtherReactionChip
                                          : 'bg-white/90 text-slate-900 border-slate-300'
                                      }`}
                                    >
                                      {emoji}
                                      {isPopped && !reducedMotion && (
                                        <motion.span
                                          aria-hidden="true"
                                          initial={{ opacity: 0.95, y: 0, scale: 0.9 }}
                                          animate={{ opacity: 0, y: -22, scale: 1.35 }}
                                          transition={{ duration: 0.55, ease: 'easeOut' }}
                                          className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 text-xs select-none"
                                        >
                                          {emoji}
                                        </motion.span>
                                      )}
                                    </motion.button>
                                  );
                                })}
                              </AnimatePresence>
                            </div>
                          )}
                        </div>

                        {!m.isQueuedOffline && (
                          <div className="relative flex flex-wrap items-center gap-1 mt-1 px-1" data-emoji-reaction-menu="true">
                            <motion.button
                              type="button"
                              whileHover={reducedMotion ? undefined : { scale: 1.08 }}
                              whileTap={reducedMotion ? undefined : { scale: 0.86 }}
                              onClick={() =>
                                setOpenReactionPickerMsgId((prev) => (prev === m.id ? null : m.id))
                              }
                              className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded border transition ${
                                openReactionPickerMsgId === m.id
                                  ? theme.chatActivePill + ' border-transparent'
                                  : msgBgMode === 'black'
                                  ? 'bg-neutral-900 hover:bg-neutral-800 text-white border-neutral-700'
                                  : msgBgMode === 'white'
                                  ? 'bg-slate-100 hover:bg-slate-200 text-black border-slate-300'
                                  : theme.chatSecondaryBtn
                              }`}
                              title="React with emoji"
                              aria-label="React with emoji"
                              aria-expanded={openReactionPickerMsgId === m.id}
                            >
                              <Smile className="w-3 h-3" />
                            </motion.button>

                            <AnimatePresence>
                              {openReactionPickerMsgId === m.id && (
                                <motion.div
                                  initial={
                                    reducedMotion
                                      ? { opacity: 0 }
                                      : { opacity: 0, scale: 0.84, y: 8 }
                                  }
                                  animate={{ opacity: 1, scale: 1, y: 0 }}
                                  exit={
                                    reducedMotion
                                      ? { opacity: 0 }
                                      : { opacity: 0, scale: 0.88, y: 6 }
                                  }
                                  transition={
                                    reducedMotion
                                      ? { duration: 0.12 }
                                      : { type: 'spring', stiffness: 520, damping: 24, mass: 0.6 }
                                  }
                                  className={`absolute bottom-full mb-1.5 z-20 flex items-center gap-0.5 p-1 rounded-2xl ${theme.drawerAside} border shadow-lg ${
                                    m.isMe ? 'right-0' : 'left-0'
                                  }`}
                                >
                                  {(['❤️', '👍', '🔥', '😄', '😂', '😮', '😢', '🙏'] as const).map((emoji, idx) => (
                                    <motion.button
                                      key={emoji}
                                      type="button"
                                      initial={reducedMotion ? false : { scale: 0.55, opacity: 0 }}
                                      animate={{ scale: 1, opacity: 1 }}
                                      transition={
                                        reducedMotion
                                          ? { duration: 0.1 }
                                          : {
                                              delay: idx * 0.022,
                                              type: 'spring',
                                              stiffness: 560,
                                              damping: 18,
                                            }
                                      }
                                      whileHover={
                                        reducedMotion
                                          ? undefined
                                          : { scale: 1.28, y: -4, rotate: idx % 2 === 0 ? -8 : 8 }
                                      }
                                      whileTap={reducedMotion ? undefined : { scale: 0.8 }}
                                      onClick={() => {
                                        setOpenReactionPickerMsgId(null);
                                        void addReactionToMessage(m, emoji);
                                      }}
                                      className={`text-sm w-7 h-7 flex items-center justify-center rounded-xl transition-colors ${theme.drawerSegmentedInactive}`}
                                      title={`React ${emoji}`}
                                    >
                                      {emoji}
                                    </motion.button>
                                  ))}
                                </motion.div>
                              )}
                            </AnimatePresence>

                            <button
                              type="button"
                              onClick={() => setReplyingToMessage(m)}
                              className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded border transition ${
                                msgBgMode === 'black'
                                  ? 'bg-neutral-900 hover:bg-neutral-800 text-white border-neutral-700'
                                  : msgBgMode === 'white'
                                  ? 'bg-slate-100 hover:bg-slate-200 text-black border-slate-300'
                                  : theme.chatSecondaryBtn
                              }`}
                              title="Reply to message"
                            >
                              <Reply className="w-3 h-3" />
                              <span>Reply</span>
                            </button>

                            <div className="relative">
                              <button
                                type="button"
                                onClick={() => setActiveMessageMenuId((prev) => (prev === m.id ? null : m.id))}
                                className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded border transition ${
                                  msgBgMode === 'black'
                                    ? 'bg-neutral-900 hover:bg-neutral-800 text-white border-neutral-700'
                                    : msgBgMode === 'white'
                                    ? 'bg-slate-100 hover:bg-slate-200 text-black border-slate-300'
                                    : theme.chatSecondaryBtn
                                }`}
                                title="More options"
                              >
                                <span>···</span>
                              </button>

                              {activeMessageMenuId === m.id && (
                                <div className={`absolute bottom-full mb-1.5 z-20 flex flex-col p-1 rounded-xl ${theme.drawerAside} border shadow-lg min-w-[100px] ${m.isMe ? 'right-0' : 'left-0'}`}>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveMessageMenuId(null);
                                      void handleTogglePinMessage(m);
                                    }}
                                    className="w-full text-left px-2.5 py-1 text-[11px] font-bold rounded hover:bg-amber-500/20 flex items-center gap-1.5 transition"
                                  >
                                    <Pin className="w-3 h-3" />
                                    <span>Pin</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveMessageMenuId(null);
                                      openForwardDialog(m);
                                    }}
                                    className="w-full text-left px-2.5 py-1 text-[11px] font-bold rounded hover:bg-emerald-500/20 flex items-center gap-1.5 transition"
                                  >
                                    <Forward className="w-3 h-3" />
                                    <span>Forward</span>
                                  </button>

                                  {(currentUser && (m.senderId === currentUser.id || currentUser.role === 'admin' || currentUser.phone === '09361223978' || currentUser.phone === 'choycounterflow@gmail.com' || currentUser.phone === 'choyjiez07@gmail.com')) && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setActiveMessageMenuId(null);
                                        handleDeleteMessage(m);
                                      }}
                                      className="w-full text-left px-2.5 py-1 text-[11px] font-bold rounded text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 flex items-center gap-1.5 transition"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                      <span>Delete</span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>

                            {readReceiptsEnabled && m.isMe && !m.isLocalOnly && otherReaders.length > 0 && (
                              <span
                                title={seenTooltip}
                                aria-label={seenTooltip}
                                className={`inline-flex items-center gap-1 ml-1 text-[10px] font-semibold tracking-tight select-none ${
                                  msgBgMode === 'black'
                                    ? 'text-sky-400'
                                    : msgBgMode === 'white'
                                    ? 'text-[#2563EB]'
                                    : 'text-[#2563EB] dark:text-sky-400'
                                }`}
                              >
                                <CheckCheck className="w-3.5 h-3.5 shrink-0" strokeWidth={2.3} />
                                {isLatestSeenOutgoing ? (
                                  <span>{seenCompactLabel}</span>
                                ) : (
                                  <span className="sr-only">Seen</span>
                                )}
                              </span>
                            )}

                            {readReceiptsEnabled && isLatestUnreadOutgoing && (
                              <span
                                title="Sent — waiting for recipient to open"
                                className={`inline-flex items-center gap-0.5 ml-1 text-[10px] font-medium tracking-tight select-none ${
                                  msgBgMode === 'black'
                                    ? 'text-neutral-400'
                                    : msgBgMode === 'white'
                                    ? 'text-slate-500'
                                    : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                <Check className="w-3 h-3 shrink-0 opacity-80" strokeWidth={2.2} />
                                <span>Sent</span>
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      );
                    });
                  })()}
                  <div ref={messagesEndRef} />
                </div>

                <div
                  className={`p-3 border-t space-y-2 transition-colors ${
                    msgBgMode === 'black'
                      ? 'border-neutral-800 bg-neutral-950 text-white'
                      : msgBgMode === 'white'
                      ? 'border-slate-200 bg-slate-50 text-black'
                      : theme.chatComposerBarDefault
                  }`}
                >
                  {(() => {
                    const myQueuedCount = currentUser
                      ? offlineQueue.filter((q) => q.userId === currentUser.id).length
                      : 0;
                    if (isOnline && myQueuedCount === 0) return null;
                    return (
                      <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-amber-100/90 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-600/60 text-[11px] text-amber-950 dark:text-amber-200">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Clock className="w-3.5 h-3.5 shrink-0 text-amber-700 dark:text-amber-400" />
                          <span className="truncate font-semibold">
                            {!isOnline
                              ? myQueuedCount > 0
                                ? `Offline Mode · ${myQueuedCount} message${myQueuedCount > 1 ? 's' : ''} queued for auto-sync`
                                : 'Offline Mode · Messages sent now will be queued and synced when back online'
                              : isSyncingOfflineQueue
                              ? `Syncing ${myQueuedCount} queued message${myQueuedCount > 1 ? 's' : ''}...`
                              : `${myQueuedCount} queued message${myQueuedCount > 1 ? 's' : ''} ready to sync`}
                          </span>
                        </div>
                        {isOnline && myQueuedCount > 0 && (
                          <button
                            type="button"
                            disabled={isSyncingOfflineQueue}
                            onClick={() => void flushOfflineQueue()}
                            className="px-2 py-0.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[10px] shrink-0 flex items-center gap-1 disabled:opacity-60"
                          >
                            <RefreshCw className={`w-3 h-3 ${isSyncingOfflineQueue ? 'animate-spin' : ''}`} />
                            <span>Sync</span>
                          </button>
                        )}
                      </div>
                    );
                  })()}
                  <input
                    type="file"
                    ref={msgImageInputRef}
                    className="hidden"
                    accept="image/*"
                    onChange={handleMsgFileSelect}
                  />
                  <input
                    type="file"
                    ref={msgFileInputRef}
                    className="hidden"
                    accept="image/*,video/*,audio/*"
                    onChange={handleMsgFileSelect}
                  />

                  {showMsgLinkInput && (
                    <div className="flex flex-wrap items-center gap-2 p-2 bg-white dark:bg-emerald-900/80 rounded-xl border border-emerald-300 dark:border-emerald-700 text-xs">
                      <select
                        value={msgLinkType}
                        onChange={(e) => setMsgLinkType(e.target.value as 'video' | 'image' | 'audio')}
                        className="p-1.5 bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded-lg text-emerald-800 dark:text-emerald-200 text-[11px]"
                      >
                        <option value="video">Video URL</option>
                        <option value="image">Image URL</option>
                        <option value="audio">Audio URL</option>
                      </select>
                      <input
                        type="url"
                        placeholder="https://... (syncs to all devices)"
                        value={msgLinkDraft}
                        onChange={(e) => setMsgLinkDraft(e.target.value)}
                        className="flex-1 min-w-[140px] p-1.5 bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded-lg text-emerald-950 dark:text-white text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!msgLinkDraft.trim()) return;
                          setMsgMediaType(msgLinkType);
                          setMsgMediaUrl(msgLinkDraft.trim());
                          setMsgLinkDraft('');
                          setShowMsgLinkInput(false);
                        }}
                        className="px-2.5 py-1.5 bg-emerald-400 text-slate-950 font-bold rounded-lg text-[11px]"
                      >
                        Attach
                      </button>
                    </div>
                  )}

                  {msgMediaUrl && msgMediaType === 'image' && (
                    <div className="flex items-center justify-between p-2 bg-white dark:bg-emerald-900/80 rounded-xl text-xs border border-emerald-300 dark:border-emerald-700">
                      <div className="flex items-center gap-2">
                        <img src={msgMediaUrl} alt="Attached preview" className="w-10 h-10 rounded-lg object-cover bg-white border border-emerald-300 dark:border-emerald-600" />
                        <span className="text-emerald-800 dark:text-emerald-200 font-medium">Attached Image</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setIsPhotoEditorOpen(true)}
                          className="px-2.5 py-1 bg-emerald-400 text-slate-950 font-bold rounded-lg text-[10px]"
                        >
                          Edit Photo (Draw & Crop)
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMsgMediaUrl('');
                            setMsgMediaType('text');
                          }}
                          className="text-red-700 dark:text-red-300 hover:text-red-100 font-bold px-1.5"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  )}

                  {msgMediaUrl && msgMediaType === 'audio' && (
                    <div className="flex items-center gap-2 p-2 bg-white dark:bg-emerald-900/80 rounded-xl text-xs border border-emerald-300 dark:border-emerald-700">
                      <span className="text-emerald-700 dark:text-emerald-300 font-bold text-[11px] shrink-0 flex items-center gap-1">
                        <Mic className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" /> Voice
                      </span>
                      <audio src={msgMediaUrl} controls className="h-8 flex-1 min-w-0" />
                      <button
                        type="button"
                        onClick={() => {
                          setMsgMediaUrl('');
                          setMsgMediaType('text');
                        }}
                        className="text-red-700 dark:text-red-300 hover:text-red-100 font-bold px-1.5 shrink-0"
                        title="Discard voice snippet"
                      >
                        ✕
                      </button>
                    </div>
                  )}

                  {msgMediaUrl && msgMediaType !== 'image' && msgMediaType !== 'audio' && (
                    <div className="flex items-center justify-between p-2 bg-white dark:bg-emerald-900/80 rounded-xl text-xs border border-emerald-300 dark:border-emerald-700">
                      <span className="text-emerald-800 dark:text-emerald-200 truncate">📎 Attached {String(msgMediaType || 'file').toUpperCase()}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setMsgMediaUrl('');
                          setMsgMediaType('text');
                        }}
                        className="text-red-700 dark:text-red-300 hover:text-red-100 font-bold px-1.5"
                      >
                        ✕
                      </button>
                    </div>
                  )}

                  {isRecordingAudio ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-red-950/70 border border-red-500/60 rounded-xl text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse shrink-0"></span>
                        <span className="font-bold text-red-800 dark:text-red-100 whitespace-nowrap">Recording Voice</span>
                        <span className="font-mono text-red-700 dark:text-red-200 bg-red-900/80 px-2 py-0.5 rounded-md">
                          {formatRecordingTime(recordingSeconds)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => stopAudioRecording('cancel')}
                          className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-emerald-300 dark:border-slate-700 text-emerald-800 dark:text-slate-300 hover:text-emerald-950 dark:hover:text-white font-semibold flex items-center gap-1"
                          title="Cancel recording"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => stopAudioRecording('attach')}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-bold hover:bg-amber-300 flex items-center gap-1"
                          title="Stop and preview before sending"
                        >
                          <Square className="w-3 h-3 fill-current" /> Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => stopAudioRecording('send')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-400 text-slate-950 font-bold hover:bg-emerald-300 flex items-center gap-1 shadow"
                          title="Stop and send voice snippet now"
                        >
                          <Send className="w-3.5 h-3.5" /> Send
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {showMsgEmojiPicker && (
                        <div className="flex flex-wrap items-center justify-between gap-1.5 p-2 rounded-xl bg-white dark:bg-emerald-900 border border-emerald-300 dark:border-emerald-700 shadow-sm">
                          <div className="flex flex-wrap items-center gap-1">
                            {(
                              [
                                '😀', '😄', '😂', '🥰', '😍', '😎', '😉', '😊',
                                '😭', '😮', '🤔', '😅', '❤️', '🔥', '👍', '👏',
                                '🙏', '🎉', '✨', '👌', '💯', '🤝', '🚀', '💬'
                              ] as const
                            ).map((emoji) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => setMsgInput((prev) => `${prev}${emoji}`)}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-base hover:bg-emerald-100 dark:hover:bg-emerald-800 transition"
                                title={`Insert ${emoji}`}
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowMsgEmojiPicker(false)}
                            className="p-1.5 rounded-lg text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-800 transition shrink-0"
                            title="Hide emojis"
                            aria-label="Hide emojis"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                      {(() => {
                        const activeKey = activeChat.trim().toLowerCase();
                        const myKey = (currentUser?.name || '').trim().toLowerCase();
                        const isGroupScope =
                          isCustomGroupRoomId(activeChat) ||
                          activeKey === 'vip group' ||
                          activeKey === 'choy admin';
                        const roomTypers = typingByRoom[activeKey] || [];
                        const dmTypers = !isGroupScope
                          ? (typingByRoom[myKey] || []).filter((t) => t.userName.trim().toLowerCase() === activeKey)
                          : [];
                        const combined = [...roomTypers, ...dmTypers].filter(
                          (item, idx, arr) =>
                            item.userId !== currentUser?.id &&
                            arr.findIndex((x) => x.userId === item.userId) === idx
                        );
                        if (combined.length === 0) return null;
                        const label =
                          combined.length === 1
                            ? `${combined[0].userName} is typing...`
                            : `${combined.map((t) => t.userName).slice(0, 2).join(', ')} ${
                                combined.length > 2 ? `+${combined.length - 2} ` : ''
                              }are typing...`;
                        return (
                          <div className="px-2 text-[11px] font-semibold italic text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                            <span>{label}</span>
                          </div>
                        );
                      })()}

                      {replyingToMessage && (
                        <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-emerald-100/80 dark:bg-emerald-900/70 border border-emerald-300 dark:border-emerald-700 text-xs">
                          <div className="min-w-0">
                            <div className="text-[10px] font-black text-emerald-800 dark:text-emerald-200 flex items-center gap-1">
                              <Reply className="w-3 h-3 shrink-0" />
                              <span>Replying to {replyingToMessage.sender}</span>
                            </div>
                            <div className="text-[11px] text-emerald-950 dark:text-white truncate">
                              {replyingToMessage.text ||
                                (replyingToMessage.mediaType === 'audio'
                                  ? 'Voice message'
                                  : replyingToMessage.mediaType === 'image'
                                  ? 'Photo'
                                  : 'Attachment')}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setReplyingToMessage(null)}
                            className="p-1 rounded-lg text-emerald-700 dark:text-emerald-300 hover:bg-emerald-200 dark:hover:bg-emerald-800 shrink-0"
                            title="Cancel reply"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}

                      <form onSubmit={handleSendMessage}>
                        <div
                          className={`border rounded-2xl overflow-hidden transition ${
                            msgBgMode === 'black'
                              ? 'bg-neutral-900 border-neutral-700 focus-within:border-amber-400'
                              : msgBgMode === 'white'
                              ? 'bg-white border-slate-300 focus-within:border-emerald-600'
                              : theme.chatComposerBoxDefault
                          }`}
                        >
                          <input
                            type="text"
                            translate="no"
                            placeholder={
                              isUploadingMsgMedia
                                ? 'Preparing photo/media...'
                                : isSendingMsg
                                ? 'Sending...'
                                : isProcessingAudio
                                ? 'Uploading voice clip...'
                                : `Message ${activeChat}...`
                            }
                            value={msgInput}
                            onChange={(e) => {
                              const nextVal = e.target.value;
                              setMsgInput(nextVal);
                              if (typingIdleTimerRef.current) {
                                window.clearTimeout(typingIdleTimerRef.current);
                              }
                              if (nextVal.trim()) {
                                notifyTyping(true);
                                typingIdleTimerRef.current = window.setTimeout(() => {
                                  notifyTyping(false);
                                }, 3200);
                              } else {
                                notifyTyping(false);
                              }
                            }}
                            className={`notranslate w-full px-3 pt-2.5 pb-1.5 bg-transparent text-sm sm:text-xs focus:outline-none ${
                              msgBgMode === 'black'
                                ? 'text-white placeholder-neutral-400'
                                : msgBgMode === 'white'
                                ? 'text-black placeholder-slate-500'
                                : `${theme.sidebarTitleText} placeholder-current/45`
                            }`}
                          />
                          <div
                            className={`px-2 py-1.5 flex items-center justify-between gap-2 border-t ${
                              msgBgMode === 'black'
                                ? 'border-neutral-800 bg-neutral-950/60'
                                : msgBgMode === 'white'
                                ? 'border-slate-200 bg-slate-50/80'
                                : theme.chatComposerDividerDefault
                            }`}
                          >
                            <div className="flex items-center gap-1 min-w-0">
                              <button
                                type="button"
                                disabled={isUploadingMsgMedia || isSendingMsg}
                                onClick={() => msgImageInputRef.current?.click()}
                                className={`p-1.5 rounded-lg transition shrink-0 disabled:opacity-50 ${
                                  msgBgMode === 'black'
                                    ? 'text-neutral-200 hover:bg-neutral-800'
                                    : msgBgMode === 'white'
                                    ? 'text-slate-700 hover:bg-slate-200'
                                    : theme.chatComposerIconDefault
                                }`}
                                title="Send Photo / Image"
                              >
                                {isUploadingMsgMedia ? <Loader2 className="w-4 h-4 animate-spin" /> : <ImageIcon className="w-4 h-4" />}
                              </button>
                              <button
                                type="button"
                                disabled={isUploadingMsgMedia || isSendingMsg}
                                onClick={() => msgFileInputRef.current?.click()}
                                className={`p-1.5 rounded-lg transition shrink-0 disabled:opacity-50 ${
                                  msgBgMode === 'black'
                                    ? 'text-neutral-200 hover:bg-neutral-800'
                                    : msgBgMode === 'white'
                                    ? 'text-slate-700 hover:bg-slate-200'
                                    : theme.chatComposerIconDefault
                                }`}
                                title="Attach Video, Audio, or File"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                disabled={isProcessingAudio || isUploadingMsgMedia || isSendingMsg}
                                onClick={startAudioRecording}
                                className={`p-1.5 rounded-lg transition shrink-0 disabled:opacity-50 ${
                                  msgBgMode === 'black'
                                    ? 'text-neutral-200 hover:bg-neutral-800'
                                    : msgBgMode === 'white'
                                    ? 'text-slate-700 hover:bg-slate-200'
                                    : theme.chatComposerIconDefault
                                }`}
                                title="Record voice message"
                              >
                                <Mic className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setShowMsgLinkInput(!showMsgLinkInput)}
                                className={`p-1.5 rounded-lg transition shrink-0 ${
                                  showMsgLinkInput
                                    ? 'bg-cyan-400 text-slate-950'
                                    : msgBgMode === 'black'
                                    ? 'text-cyan-300 hover:bg-neutral-800'
                                    : msgBgMode === 'white'
                                    ? 'text-cyan-700 hover:bg-slate-200'
                                    : theme.chatComposerIconDefault
                                }`}
                                title="Attach synced Video/Image URL"
                              >
                                <Link2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setShowMsgEmojiPicker((prev) => !prev)}
                                className={`p-1.5 rounded-lg transition shrink-0 ${
                                  showMsgEmojiPicker
                                    ? theme.chatActivePill
                                    : msgBgMode === 'black'
                                    ? 'text-neutral-200 hover:bg-neutral-800'
                                    : msgBgMode === 'white'
                                    ? 'text-slate-700 hover:bg-slate-200'
                                    : theme.chatComposerIconDefault
                                }`}
                                title={showMsgEmojiPicker ? 'Hide emojis' : 'Open emojis'}
                                aria-label={showMsgEmojiPicker ? 'Hide emojis' : 'Open emojis'}
                                aria-expanded={showMsgEmojiPicker}
                              >
                                <Smile className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setAngpaoSplitModalMode('angpao')}
                                className="px-2 py-1 rounded-lg bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white text-[11px] font-extrabold inline-flex items-center gap-1 whitespace-nowrap shrink-0 shadow-xs transition"
                                title="Send Choy Angpao or Split-Bill"
                              >
                                <Gift className="w-3.5 h-3.5" />
                                <span className="hidden sm:inline">Angpao / Split</span>
                              </button>
                            </div>
                            <button
                              type="submit"
                              disabled={isProcessingAudio || isUploadingMsgMedia || isSendingMsg || (!msgInput.trim() && !msgMediaUrl)}
                              className={`px-3.5 py-1.5 text-xs rounded-xl shadow transition shrink-0 disabled:opacity-50 ${theme.chatAccentBtn}`}
                            >
                              {isSendingMsg ? 'Sending...' : 'Send'}
                            </button>
                          </div>
                        </div>
                      </form>
                    </div>
                  )}
                </div>
              </div>
            </div>
            </div>
          )}

          {/* MILESTONE SPREADSHEET LEDGER & LIVE INVENTORY MONITOR (ADMIN ONLY) */}
          {activeTab === 'ledger' && isAdmin && (
            <div className="max-w-6xl mx-auto space-y-4">
              {/* Header Bar */}
              <div className="flex flex-wrap justify-between items-center gap-3 bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-4 shadow-sm">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Package className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    <h3 className="text-sm font-black text-emerald-950 dark:text-white uppercase tracking-wider">
                      Milestone Ledger &amp; Live Inventory Monitor
                    </h3>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-indigo-100 dark:bg-indigo-900/80 text-indigo-800 dark:text-indigo-200 border border-indigo-300 dark:border-indigo-700">
                      <ShieldCheck className="w-3 h-3" />
                      Admin Only
                    </span>
                  </div>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">
                    Live stock quantities, Blue &amp; Red group tracking, automatic totals &amp; real-time sync (visible to Admin only)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAddInventoryExpanded((prev) => !prev)}
                    className="px-3 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-1.5 shadow-xs transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAddInventoryExpanded ? 'Hide Add Form' : 'Add Inventory Entry'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadLedgerCSV}
                    className="px-3.5 py-2 bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-800 dark:hover:bg-emerald-700 text-emerald-950 dark:text-emerald-100 font-bold text-xs rounded-xl flex items-center gap-1.5 border border-emerald-300 dark:border-emerald-600 transition"
                  >
                    <Download className="w-3.5 h-3.5" /> CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyLedgerCSV()}
                    className="px-3.5 py-2 bg-white hover:bg-emerald-50 dark:bg-emerald-950 dark:hover:bg-emerald-900 text-emerald-900 dark:text-emerald-100 font-bold text-xs rounded-xl flex items-center gap-1.5 border border-emerald-300 dark:border-emerald-600 transition"
                    title="Copy Ledger CSV to clipboard"
                  >
                    {copiedLedgerCsv ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedLedgerCsv ? 'Copied CSV' : 'Copy CSV'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleExportAccountingLedgerCSV()}
                    className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs rounded-xl flex items-center gap-1.5 shadow transition"
                    title="Fetch full ledger data and trigger an immediate accounting CSV download"
                  >
                    <Download className="w-3.5 h-3.5" /> Export Ledger
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadLedgerPDF}
                    className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 shadow transition"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" /> Download PDF
                  </button>
                </div>
              </div>

              {/* Search Bar Above Ledger Panel */}
              <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-3.5 shadow-xs flex items-center gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-emerald-600 dark:text-emerald-400" />
                  <input
                    type="text"
                    placeholder="Search inventory rows by Account or Member name..."
                    value={ledgerSearchQuery}
                    onChange={(e) => setLedgerSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 text-xs bg-slate-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded-xl text-emerald-950 dark:text-white font-semibold focus:outline-none focus:border-emerald-500"
                  />
                </div>
                {ledgerSearchQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => setLedgerSearchQuery('')}
                    className="px-3 py-2 bg-slate-200 dark:bg-emerald-800 hover:bg-slate-300 text-slate-800 dark:text-slate-200 text-xs font-bold rounded-xl transition"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* BLUE & RED VISIBLE SUMMARY CARDS (ADMIN ONLY) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setLedgerColorFilter((prev) => (prev === 'blue' ? 'all' : 'blue'))}
                  className={`text-left p-4 rounded-2xl bg-blue-50 dark:bg-blue-600/25 border-2 shadow-sm flex items-center justify-between transition ${
                    ledgerColorFilter === 'blue'
                      ? 'border-blue-600 ring-2 ring-blue-400/50'
                      : 'border-blue-500 hover:bg-blue-100/70 dark:hover:bg-blue-600/35'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-blue-600 text-white text-[10px] font-black uppercase tracking-wider shadow-xs">
                        BLUE
                      </span>
                      <span className="text-[10px] font-extrabold text-blue-800 dark:text-blue-200 uppercase">
                        {inventoryMetrics.blueRowCount} Accounts
                      </span>
                    </div>
                    <div className="text-xl font-black text-blue-950 dark:text-white font-mono">
                      ₱{totalBlue.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-bold text-blue-700 dark:text-blue-200">
                      5H Blue: <span className="font-black font-mono">{inventoryMetrics.sum5HBlue.toLocaleString()} pcs</span> · Total Qty: <span className="font-black font-mono">{inventoryMetrics.blueUnits.toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="w-2.5 h-12 rounded-full bg-blue-500 shrink-0"></div>
                </button>

                <button
                  type="button"
                  onClick={() => setLedgerColorFilter((prev) => (prev === 'red' ? 'all' : 'red'))}
                  className={`text-left p-4 rounded-2xl bg-red-50 dark:bg-red-600/25 border-2 shadow-sm flex items-center justify-between transition ${
                    ledgerColorFilter === 'red'
                      ? 'border-red-600 ring-2 ring-red-400/50'
                      : 'border-red-500 hover:bg-red-100/70 dark:hover:bg-red-600/35'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-red-600 text-white text-[10px] font-black uppercase tracking-wider shadow-xs">
                        RED
                      </span>
                      <span className="text-[10px] font-extrabold text-red-800 dark:text-red-200 uppercase">
                        {inventoryMetrics.redRowCount} Accounts
                      </span>
                    </div>
                    <div className="text-xl font-black text-red-950 dark:text-white font-mono">
                      ₱{totalRed.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-bold text-red-700 dark:text-red-200">
                      5H Red: <span className="font-black font-mono">{inventoryMetrics.sum5HRed.toLocaleString()} pcs</span> · Total Qty: <span className="font-black font-mono">{inventoryMetrics.redUnits.toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="w-2.5 h-12 rounded-full bg-red-500 shrink-0"></div>
                </button>

                <button
                  type="button"
                  onClick={() => setLedgerColorFilter('all')}
                  className={`text-left p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-900/40 border-2 shadow-sm flex items-center justify-between transition ${
                    ledgerColorFilter === 'all'
                      ? 'border-emerald-600 ring-2 ring-emerald-400/50'
                      : 'border-emerald-500 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/60'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Package className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span className="text-[10px] font-black text-emerald-800 dark:text-emerald-200 uppercase">
                        Grand Net Total ({ledgerRows.length})
                      </span>
                    </div>
                    <div className="text-xl font-black text-emerald-950 dark:text-white font-mono">
                      ₱{inventoryMetrics.grandTotal.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                      All Units: <span className="font-black font-mono">{inventoryMetrics.totalUnits.toLocaleString()}</span> · Stock: <span className="font-black font-mono">₱{inventoryMetrics.totalInventoryValue.toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="w-2.5 h-12 rounded-full bg-emerald-500 shrink-0"></div>
                </button>
              </div>

              {/* 6-CARD LIVE INVENTORY QUANTITY MONITOR */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-xs font-black uppercase tracking-wider text-emerald-900 dark:text-emerald-200">
                      Live Stock Inventory Monitor
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    Total: <span className="font-extrabold text-emerald-950 dark:text-white">{inventoryMetrics.totalUnits.toLocaleString()}</span> units / sacks
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  {/* 5H Stock Card (Blue & Red Visible Breakdown) */}
                  <div className="p-3 rounded-2xl bg-white dark:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-700/60 shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold uppercase text-emerald-800 dark:text-emerald-300">
                          5H Stock
                        </span>
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                          ₱{unitPrices.fiveH}/pc
                        </span>
                      </div>
                      <div className="text-xl font-black text-emerald-950 dark:text-white font-mono mt-1">
                        {inventoryMetrics.sum5H.toLocaleString()} <span className="text-xs font-normal text-emerald-600 dark:text-emerald-400">pcs</span>
                      </div>
                    </div>
                    <div className="mt-2 pt-2 border-t border-emerald-100 dark:border-emerald-800/60 text-[10px] space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="px-1.5 py-0.5 rounded bg-blue-600 text-white font-black text-[9px]">
                          BLUE: {inventoryMetrics.sum5HBlue}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-red-600 text-white font-black text-[9px]">
                          RED: {inventoryMetrics.sum5HRed}
                        </span>
                      </div>
                      <div className="text-[9px] text-emerald-800 dark:text-emerald-200 font-semibold truncate">
                        Val: ₱{inventoryMetrics.value5H.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {/* Bulig Stock Card */}
                  <div className="p-3 rounded-2xl bg-white dark:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-700/60 shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold uppercase text-emerald-800 dark:text-emerald-300">
                          Bulig
                        </span>
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                          ₱{unitPrices.bulig}/pc
                        </span>
                      </div>
                      <div className="text-xl font-black text-emerald-950 dark:text-white font-mono mt-1">
                        {inventoryMetrics.sumBulig.toLocaleString()} <span className="text-xs font-normal text-emerald-600 dark:text-emerald-400">pcs</span>
                      </div>
                    </div>
                    <div className="mt-2 pt-2 border-t border-emerald-100 dark:border-emerald-800/60 text-[9px] text-emerald-700 dark:text-emerald-300">
                      <div className="text-emerald-800 dark:text-emerald-200 font-semibold truncate">
                        Val: ₱{inventoryMetrics.valueBulig.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {/* Point 5 Stock Card */}
                  <div className="p-3 rounded-2xl bg-white dark:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-700/60 shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold uppercase text-emerald-800 dark:text-emerald-300">
                          Point 5
                        </span>
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                          ₱{unitPrices.point5}/pc
                        </span>
                      </div>
                      <div className="text-xl font-black text-emerald-950 dark:text-white font-mono mt-1">
                        {inventoryMetrics.sumPoint5.toLocaleString()} <span className="text-xs font-normal text-emerald-600 dark:text-emerald-400">pcs</span>
                      </div>
                    </div>
                    <div className="mt-2 pt-2 border-t border-emerald-100 dark:border-emerald-800/60 text-[9px] text-emerald-700 dark:text-emerald-300">
                      <div className="text-emerald-800 dark:text-emerald-200 font-semibold truncate">
                        Val: ₱{inventoryMetrics.valuePoint5.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {/* Half Sack Stock Card */}
                  <div className="p-3 rounded-2xl bg-white dark:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-700/60 shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold uppercase text-emerald-800 dark:text-emerald-300">
                          Half Sack
                        </span>
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                          ₱{unitPrices.halfSack}/sk
                        </span>
                      </div>
                      <div className="text-xl font-black text-emerald-950 dark:text-white font-mono mt-1">
                        {inventoryMetrics.sumHalfSack.toLocaleString()} <span className="text-xs font-normal text-emerald-600 dark:text-emerald-400">sacks</span>
                      </div>
                    </div>
                    <div className="mt-2 pt-2 border-t border-emerald-100 dark:border-emerald-800/60 text-[9px] text-emerald-700 dark:text-emerald-300">
                      <div className="text-emerald-800 dark:text-emerald-200 font-semibold truncate">
                        Val: ₱{inventoryMetrics.valueHalfSack.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {/* One Sack Stock Card */}
                  <div className="p-3 rounded-2xl bg-white dark:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-700/60 shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-extrabold uppercase text-emerald-800 dark:text-emerald-300">
                          One Sack
                        </span>
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                          ₱{unitPrices.oneSack}/sk
                        </span>
                      </div>
                      <div className="text-xl font-black text-emerald-950 dark:text-white font-mono mt-1">
                        {inventoryMetrics.sumOneSack.toLocaleString()} <span className="text-xs font-normal text-emerald-600 dark:text-emerald-400">sacks</span>
                      </div>
                    </div>
                    <div className="mt-2 pt-2 border-t border-emerald-100 dark:border-emerald-800/60 text-[9px] text-emerald-700 dark:text-emerald-300">
                      <div className="text-emerald-800 dark:text-emerald-200 font-semibold truncate">
                        Val: ₱{inventoryMetrics.valueOneSack.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  {/* Total Inventory Units Card */}
                  <div className="p-3 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 dark:from-emerald-900/80 dark:to-teal-900/80 border-2 border-emerald-400 dark:border-emerald-500 shadow-xs flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase text-emerald-900 dark:text-emerald-200">
                          Total Units
                        </span>
                        <Package className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      </div>
                      <div className="text-xl font-black text-emerald-950 dark:text-white font-mono mt-1">
                        {inventoryMetrics.totalUnits.toLocaleString()}
                      </div>
                    </div>
                    <div className="mt-2 pt-2 border-t border-emerald-300/60 dark:border-emerald-700/60 text-[9px] text-emerald-800 dark:text-emerald-200 font-bold truncate">
                      Stock: ₱{inventoryMetrics.totalInventoryValue.toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Stock Level Distribution Bar (5H Blue & 5H Red Split) */}
                {inventoryMetrics.totalUnits > 0 && (
                  <div className="p-2.5 rounded-xl bg-white dark:bg-emerald-900/40 border border-emerald-200 dark:border-emerald-800 text-[10px] space-y-1.5">
                    <div className="flex justify-between text-emerald-800 dark:text-emerald-200 font-bold">
                      <span>Stock Proportion Breakdown</span>
                      <span>100% of Inventory Recorded</span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-emerald-100 dark:bg-emerald-950 overflow-hidden flex shadow-inner">
                      {inventoryMetrics.sum5HBlue > 0 && (
                        <div
                          style={{ width: `${(inventoryMetrics.sum5HBlue / inventoryMetrics.totalUnits) * 100}%` }}
                          className="bg-blue-500 h-full"
                          title={`5H Blue: ${inventoryMetrics.sum5HBlue} pcs (${Math.round((inventoryMetrics.sum5HBlue / inventoryMetrics.totalUnits) * 100)}%)`}
                        />
                      )}
                      {inventoryMetrics.sum5HRed > 0 && (
                        <div
                          style={{ width: `${(inventoryMetrics.sum5HRed / inventoryMetrics.totalUnits) * 100}%` }}
                          className="bg-red-500 h-full"
                          title={`5H Red: ${inventoryMetrics.sum5HRed} pcs (${Math.round((inventoryMetrics.sum5HRed / inventoryMetrics.totalUnits) * 100)}%)`}
                        />
                      )}
                      {inventoryMetrics.sumBulig > 0 && (
                        <div
                          style={{ width: `${(inventoryMetrics.sumBulig / inventoryMetrics.totalUnits) * 100}%` }}
                          className="bg-emerald-500 h-full"
                          title={`Bulig: ${inventoryMetrics.sumBulig} pcs (${Math.round((inventoryMetrics.sumBulig / inventoryMetrics.totalUnits) * 100)}%)`}
                        />
                      )}
                      {inventoryMetrics.sumPoint5 > 0 && (
                        <div
                          style={{ width: `${(inventoryMetrics.sumPoint5 / inventoryMetrics.totalUnits) * 100}%` }}
                          className="bg-purple-500 h-full"
                          title={`Point 5: ${inventoryMetrics.sumPoint5} pcs (${Math.round((inventoryMetrics.sumPoint5 / inventoryMetrics.totalUnits) * 100)}%)`}
                        />
                      )}
                      {inventoryMetrics.sumHalfSack > 0 && (
                        <div
                          style={{ width: `${(inventoryMetrics.sumHalfSack / inventoryMetrics.totalUnits) * 100}%` }}
                          className="bg-amber-500 h-full"
                          title={`Half Sack: ${inventoryMetrics.sumHalfSack} sacks (${Math.round((inventoryMetrics.sumHalfSack / inventoryMetrics.totalUnits) * 100)}%)`}
                        />
                      )}
                      {inventoryMetrics.sumOneSack > 0 && (
                        <div
                          style={{ width: `${(inventoryMetrics.sumOneSack / inventoryMetrics.totalUnits) * 100}%` }}
                          className="bg-cyan-500 h-full"
                          title={`One Sack: ${inventoryMetrics.sumOneSack} sacks (${Math.round((inventoryMetrics.sumOneSack / inventoryMetrics.totalUnits) * 100)}%)`}
                        />
                      )}
                    </div>
                    <div className="flex flex-wrap gap-3 text-[9px] font-semibold text-emerald-700 dark:text-emerald-300 pt-0.5">
                      <span className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-300 font-bold">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-500"></span> 5H Blue ({inventoryMetrics.sum5HBlue})
                      </span>
                      <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-300 font-bold">
                        <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span> 5H Red ({inventoryMetrics.sum5HRed})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-500"></span> Bulig ({inventoryMetrics.sumBulig})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-purple-500"></span> Point 5 ({inventoryMetrics.sumPoint5})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-amber-500"></span> Half Sack ({inventoryMetrics.sumHalfSack})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-cyan-500"></span> One Sack ({inventoryMetrics.sumOneSack})
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* DEDICATED ADD INVENTORY ENTRY & QUANTITY FORM */}
              {isAddInventoryExpanded && (
                <div className="bg-white dark:bg-emerald-900/60 border-2 border-emerald-400 dark:border-emerald-600 rounded-2xl p-4 shadow-md space-y-3">
                  <div className="flex items-center justify-between border-b border-emerald-200 dark:border-emerald-800 pb-2">
                    <div className="flex items-center gap-2">
                      <Plus className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <h3 className="text-xs font-black text-emerald-950 dark:text-white uppercase tracking-wider">
                        Add New Inventory &amp; Quantity Record
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsAddInventoryExpanded(false)}
                      className="text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:text-emerald-950"
                    >
                      ✕ Close
                    </button>
                  </div>

                  <form onSubmit={handleAddLedgerRow} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold text-emerald-900 dark:text-emerald-200 mb-1">
                          Customer / Member / Account Name *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Maria Santos, Batch 1, Store A..."
                          value={newLedgerName}
                          onChange={(e) => setNewLedgerName(e.target.value)}
                          className="w-full p-2.5 bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded-xl text-xs text-emerald-950 dark:text-white font-medium"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-emerald-900 dark:text-emerald-200 mb-1">
                          Group Color (Blue / Red) *
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setNewLedger5HType('blue')}
                            className={`py-2.5 rounded-xl text-xs font-black uppercase border-2 transition ${
                              newLedger5HType === 'blue'
                                ? 'bg-blue-600 text-white border-blue-400 shadow-sm'
                                : 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800 hover:border-blue-400'
                            }`}
                          >
                            BLUE
                          </button>
                          <button
                            type="button"
                            onClick={() => setNewLedger5HType('red')}
                            className={`py-2.5 rounded-xl text-xs font-black uppercase border-2 transition ${
                              newLedger5HType === 'red'
                                ? 'bg-red-600 text-white border-red-400 shadow-sm'
                                : 'bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800 hover:border-red-400'
                            }`}
                          >
                            RED
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
                      {/* 5H Input */}
                      <div
                        className={`p-2 rounded-xl border-2 ${
                          newLedger5HType === 'blue'
                            ? 'bg-blue-50/70 dark:bg-blue-950/60 border-blue-400 dark:border-blue-600'
                            : 'bg-red-50/70 dark:bg-red-950/60 border-red-400 dark:border-red-600'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-[10px] font-bold text-emerald-900 dark:text-emerald-200">5H Qty</label>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase text-white ${
                              newLedger5HType === 'blue' ? 'bg-blue-600' : 'bg-red-600'
                            }`}
                          >
                            {newLedger5HType}
                          </span>
                        </div>
                        <input
                          type="number"
                          min={0}
                          value={newLedger5H}
                          onChange={(e) => setNewLedger5H(Number(e.target.value) || 0)}
                          className="w-full p-1.5 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-lg text-center font-bold text-emerald-950 dark:text-white"
                        />
                      </div>

                      {/* Bulig Input */}
                      <div className="p-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800">
                        <label className="block text-[10px] font-bold text-emerald-900 dark:text-emerald-200 mb-1">Bulig Qty</label>
                        <input
                          type="number"
                          min={0}
                          value={newLedgerBulig}
                          onChange={(e) => setNewLedgerBulig(Number(e.target.value) || 0)}
                          className="w-full p-1.5 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-lg text-center font-bold text-emerald-950 dark:text-white"
                        />
                      </div>

                      {/* Point 5 Input */}
                      <div className="p-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800">
                        <label className="block text-[10px] font-bold text-emerald-900 dark:text-emerald-200 mb-1">Point 5 Qty</label>
                        <input
                          type="number"
                          min={0}
                          value={newLedgerPoint5}
                          onChange={(e) => setNewLedgerPoint5(Number(e.target.value) || 0)}
                          className="w-full p-1.5 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-lg text-center font-bold text-emerald-950 dark:text-white"
                        />
                      </div>

                      {/* Half Sack Input */}
                      <div className="p-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800">
                        <label className="block text-[10px] font-bold text-emerald-900 dark:text-emerald-200 mb-1">Half Sack</label>
                        <input
                          type="number"
                          min={0}
                          value={newLedgerHalfSack}
                          onChange={(e) => setNewLedgerHalfSack(Number(e.target.value) || 0)}
                          className="w-full p-1.5 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-lg text-center font-bold text-emerald-950 dark:text-white"
                        />
                      </div>

                      {/* One Sack Input */}
                      <div className="p-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800">
                        <label className="block text-[10px] font-bold text-emerald-900 dark:text-emerald-200 mb-1">One Sack</label>
                        <input
                          type="number"
                          min={0}
                          value={newLedgerOneSack}
                          onChange={(e) => setNewLedgerOneSack(Number(e.target.value) || 0)}
                          className="w-full p-1.5 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-lg text-center font-bold text-emerald-950 dark:text-white"
                        />
                      </div>

                      {/* Balance Input */}
                      <div className="p-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800">
                        <label className="block text-[10px] font-bold text-emerald-900 dark:text-emerald-200 mb-1">Bal. (₱)</label>
                        <input
                          type="number"
                          value={newLedgerBal}
                          onChange={(e) => setNewLedgerBal(Number(e.target.value) || 0)}
                          className="w-full p-1.5 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 rounded-lg text-center font-bold text-emerald-950 dark:text-white"
                        />
                      </div>
                    </div>

                    {ledgerFormError && (
                      <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-700 dark:text-rose-300 text-xs font-bold">
                        {ledgerFormError}
                      </div>
                    )}

                    {/* Live Preview & Submit */}
                    <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-emerald-100/70 dark:bg-emerald-950/90 border border-emerald-300 dark:border-emerald-700">
                      <div className="text-xs">
                        <span className="text-emerald-800 dark:text-emerald-300 font-semibold">Estimated Record Total: </span>
                        <span className="font-black text-emerald-950 dark:text-white font-mono text-sm">
                          ₱{(
                            newLedger5H * unitPrices.fiveH +
                            newLedgerBulig * unitPrices.bulig +
                            newLedgerPoint5 * unitPrices.point5 +
                            newLedgerHalfSack * unitPrices.halfSack +
                            newLedgerOneSack * unitPrices.oneSack +
                            newLedgerBal
                          ).toLocaleString()}
                        </span>
                      </div>
                      <button
                        type="submit"
                        className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl shadow-xs transition"
                      >
                        Save Inventory Record
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* SEARCH, BLUE/RED FILTER & RECORDS STATUS BAR */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                  <div className="relative flex-1 min-w-[180px] max-w-xs">
                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-emerald-600 dark:text-emerald-400" />
                    <input
                      type="text"
                      placeholder="Search accounts / names..."
                      value={ledgerSearchQuery}
                      onChange={(e) => setLedgerSearchQuery(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-700 rounded-xl text-emerald-950 dark:text-white"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setLedgerColorFilter('all')}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black border transition ${
                        ledgerColorFilter === 'all'
                          ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                          : 'bg-white dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-700 hover:bg-emerald-50'
                      }`}
                    >
                      All ({ledgerRows.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setLedgerColorFilter('blue')}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black border flex items-center gap-1.5 transition ${
                        ledgerColorFilter === 'blue'
                          ? 'bg-blue-600 text-white border-blue-500 shadow-xs'
                          : 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-200 border-blue-300 dark:border-blue-700 hover:bg-blue-100'
                      }`}
                    >
                      <span className="w-2 h-2 rounded-full bg-current" />
                      Blue ({inventoryMetrics.blueRowCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setLedgerColorFilter('red')}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-black border flex items-center gap-1.5 transition ${
                        ledgerColorFilter === 'red'
                          ? 'bg-red-600 text-white border-red-500 shadow-xs'
                          : 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-200 border-red-300 dark:border-red-700 hover:bg-red-100'
                      }`}
                    >
                      <span className="w-2 h-2 rounded-full bg-current" />
                      Red ({inventoryMetrics.redRowCount})
                    </button>
                  </div>
                </div>
                <div className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                  Showing <span className="text-emerald-950 dark:text-white font-black">{filteredLedgerRows.length}</span> of {ledgerRows.length} Records
                </div>
              </div>

              {/* SPREADSHEET TABLE WITH VISIBLE BLUE / RED INDICATORS & STICKY TOTALS FOOTER */}
              <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl overflow-hidden shadow-sm">
                <div className="max-h-[65vh] overflow-auto">
                  <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
                    <thead className="bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 sticky top-0 z-20 text-[10px] uppercase font-bold shadow-xs">
                      <tr>
                        <th className="p-3 sticky left-0 bg-emerald-50 dark:bg-emerald-950 z-30">Account / Name</th>
                        <th className="p-3 text-center">Blue / Red</th>
                        <th className="p-3">5H (₱{unitPrices.fiveH})</th>
                        <th className="p-3">Bulig (₱{unitPrices.bulig})</th>
                        <th className="p-3">Point 5 (₱{unitPrices.point5})</th>
                        <th className="p-3">Half Sack (₱{unitPrices.halfSack})</th>
                        <th className="p-3">One Sack (₱{unitPrices.oneSack})</th>
                        <th className="p-3">Bal. (₱)</th>
                        <th className="p-3 text-right">Grand Total</th>
                        <th className="p-3 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-emerald-200 dark:divide-emerald-800 font-mono">
                      {filteredLedgerRows.map((row) => {
                        const total = calculateRowTotal(row);
                        const isBlue = row.fiveHType === 'blue';
                        return (
                          <tr
                            key={row.id}
                            className={`transition ${
                              isBlue
                                ? 'bg-blue-50/55 dark:bg-blue-950/30 hover:bg-blue-100/60 dark:hover:bg-blue-900/40'
                                : 'bg-red-50/55 dark:bg-red-950/30 hover:bg-red-100/60 dark:hover:bg-red-900/40'
                            }`}
                          >
                            <td
                              className={`p-3 sticky left-0 font-bold text-emerald-950 dark:text-white font-sans max-w-[165px] shadow-xs border-l-4 ${
                                isBlue
                                  ? 'bg-blue-50 dark:bg-slate-900 border-l-blue-600'
                                  : 'bg-red-50 dark:bg-slate-900 border-l-red-600'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <span
                                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                    isBlue ? 'bg-blue-600' : 'bg-red-600'
                                  }`}
                                  title={isBlue ? 'Blue Group' : 'Red Group'}
                                />
                                <span className="truncate">{row.name}</span>
                              </div>
                            </td>
                            {/* Dedicated Visible Blue / Red Toggle Column */}
                            <td className="p-3 text-center font-sans">
                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateLedgerField(row, {
                                    fiveHType: isBlue ? 'red' : 'blue'
                                  })
                                }
                                aria-label="Toggle Blue or Red"
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider text-white shadow-xs transition-transform active:scale-95 ${
                                  isBlue
                                    ? 'bg-blue-600 hover:bg-blue-500 border border-blue-400'
                                    : 'bg-red-600 hover:bg-red-500 border border-red-400'
                                }`}
                                title={`Click to switch to ${isBlue ? 'RED' : 'BLUE'}`}
                              >
                                {isBlue ? 'BLUE' : 'RED'}
                              </button>
                            </td>
                            {/* 5H Column */}
                            <td className="p-3">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateLedgerField(row, { fiveH: Math.max(0, row.fiveH - 1) })}
                                  className="w-5 h-5 rounded bg-emerald-100 dark:bg-emerald-950 hover:bg-emerald-200 flex items-center justify-center text-[10px] font-bold text-emerald-800 dark:text-emerald-200 transition"
                                  title="Minus 1"
                                >
                                  -
                                </button>
                                <input
                                  type="number"
                                  value={row.fiveH}
                                  onChange={(e) => handleUpdateLedgerField(row, { fiveH: Number(e.target.value) || 0 })}
                                  className={`w-12 p-1 bg-white dark:bg-emerald-950 border-2 rounded text-center font-bold ${
                                    isBlue
                                      ? 'border-blue-500 text-blue-900 dark:text-blue-200'
                                      : 'border-red-500 text-red-900 dark:text-red-200'
                                  }`}
                                />
                                <button
                                  type="button"
                                  onClick={() => handleUpdateLedgerField(row, { fiveH: row.fiveH + 1 })}
                                  className="w-5 h-5 rounded bg-emerald-100 dark:bg-emerald-950 hover:bg-emerald-200 flex items-center justify-center text-[10px] font-bold text-emerald-800 dark:text-emerald-200 transition"
                                  title="Add 1"
                                >
                                  +
                                </button>
                              </div>
                            </td>
                            {/* Bulig Column */}
                            <td className="p-3">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateLedgerField(row, { bulig: Math.max(0, row.bulig - 1) })}
                                  className="w-5 h-5 rounded bg-emerald-100 dark:bg-emerald-950 hover:bg-emerald-200 flex items-center justify-center text-[10px] font-bold text-emerald-800 dark:text-emerald-200 transition"
                                >
                                  -
                                </button>
                                <input
                                  type="number"
                                  value={row.bulig}
                                  onChange={(e) => handleUpdateLedgerField(row, { bulig: Number(e.target.value) || 0 })}
                                  className="w-12 p-1 bg-white/90 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded text-center text-emerald-950 dark:text-white"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleUpdateLedgerField(row, { bulig: row.bulig + 1 })}
                                  className="w-5 h-5 rounded bg-emerald-100 dark:bg-emerald-950 hover:bg-emerald-200 flex items-center justify-center text-[10px] font-bold text-emerald-800 dark:text-emerald-200 transition"
                                >
                                  +
                                </button>
                              </div>
                            </td>
                            {/* Point 5 Column */}
                            <td className="p-3">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateLedgerField(row, { point5: Math.max(0, row.point5 - 1) })}
                                  className="w-5 h-5 rounded bg-emerald-100 dark:bg-emerald-950 hover:bg-emerald-200 flex items-center justify-center text-[10px] font-bold text-emerald-800 dark:text-emerald-200 transition"
                                >
                                  -
                                </button>
                                <input
                                  type="number"
                                  value={row.point5}
                                  onChange={(e) => handleUpdateLedgerField(row, { point5: Number(e.target.value) || 0 })}
                                  className="w-12 p-1 bg-white/90 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded text-center text-emerald-950 dark:text-white"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleUpdateLedgerField(row, { point5: row.point5 + 1 })}
                                  className="w-5 h-5 rounded bg-emerald-100 dark:bg-emerald-950 hover:bg-emerald-200 flex items-center justify-center text-[10px] font-bold text-emerald-800 dark:text-emerald-200 transition"
                                >
                                  +
                                </button>
                              </div>
                            </td>
                            {/* Half Sack Column */}
                            <td className="p-3">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateLedgerField(row, { halfSack: Math.max(0, row.halfSack - 1) })}
                                  className="w-5 h-5 rounded bg-emerald-100 dark:bg-emerald-950 hover:bg-emerald-200 flex items-center justify-center text-[10px] font-bold text-emerald-800 dark:text-emerald-200 transition"
                                >
                                  -
                                </button>
                                <input
                                  type="number"
                                  value={row.halfSack}
                                  onChange={(e) => handleUpdateLedgerField(row, { halfSack: Number(e.target.value) || 0 })}
                                  className="w-12 p-1 bg-white/90 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded text-center text-emerald-950 dark:text-white"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleUpdateLedgerField(row, { halfSack: row.halfSack + 1 })}
                                  className="w-5 h-5 rounded bg-emerald-100 dark:bg-emerald-950 hover:bg-emerald-200 flex items-center justify-center text-[10px] font-bold text-emerald-800 dark:text-emerald-200 transition"
                                >
                                  +
                                </button>
                              </div>
                            </td>
                            {/* One Sack Column */}
                            <td className="p-3">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateLedgerField(row, { oneSack: Math.max(0, row.oneSack - 1) })}
                                  className="w-5 h-5 rounded bg-emerald-100 dark:bg-emerald-950 hover:bg-emerald-200 flex items-center justify-center text-[10px] font-bold text-emerald-800 dark:text-emerald-200 transition"
                                >
                                  -
                                </button>
                                <input
                                  type="number"
                                  value={row.oneSack}
                                  onChange={(e) => handleUpdateLedgerField(row, { oneSack: Number(e.target.value) || 0 })}
                                  className="w-12 p-1 bg-white/90 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded text-center text-emerald-950 dark:text-white"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleUpdateLedgerField(row, { oneSack: row.oneSack + 1 })}
                                  className="w-5 h-5 rounded bg-emerald-100 dark:bg-emerald-950 hover:bg-emerald-200 flex items-center justify-center text-[10px] font-bold text-emerald-800 dark:text-emerald-200 transition"
                                >
                                  +
                                </button>
                              </div>
                            </td>
                            {/* Bal Column */}
                            <td className="p-3">
                              <input
                                type="number"
                                value={row.bal}
                                onChange={(e) => handleUpdateLedgerField(row, { bal: Number(e.target.value) || 0 })}
                                className="w-16 p-1 bg-white/90 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded text-center text-emerald-950 dark:text-white font-bold"
                              />
                            </td>
                            {/* Total Column */}
                            <td
                              className={`p-3 text-right font-black font-mono ${
                                isBlue
                                  ? 'text-blue-800 dark:text-blue-200'
                                  : 'text-red-800 dark:text-red-200'
                              }`}
                            >
                              ₱{total.toLocaleString()}
                            </td>
                            {/* Action */}
                            <td className="p-3 text-center">
                              <button
                                type="button"
                                onClick={() => handleDeleteLedgerRow(row.id)}
                                className="p-1 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/60 transition"
                                title="Delete row"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                      {filteredLedgerRows.length === 0 && (
                        <tr>
                          <td colSpan={10} className="p-6 text-center text-xs font-sans text-emerald-700 dark:text-emerald-300">
                            No matching {ledgerColorFilter && ledgerColorFilter !== 'all' ? String(ledgerColorFilter).toUpperCase() : ''} ledger records found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                    {/* STICKY TOTALS FOOTER WITH BLUE / RED & INVENTORY QUANTITY SUMMARIES */}
                    <tfoot className="bg-emerald-100/95 dark:bg-emerald-950 text-emerald-950 dark:text-white font-bold border-t-2 border-emerald-400 dark:border-emerald-600 sticky bottom-0 z-20 shadow-md">
                      <tr>
                        <td className="p-3 sticky left-0 bg-emerald-100 dark:bg-emerald-950 font-black text-emerald-900 dark:text-emerald-100 z-30">
                          TOTAL INVENTORY
                        </td>
                        <td className="p-3 text-center font-sans">
                          <div className="flex items-center justify-center gap-1 text-[9px] font-black">
                            <span className="px-1.5 py-0.5 rounded bg-blue-600 text-white">B:{inventoryMetrics.blueRowCount}</span>
                            <span className="px-1.5 py-0.5 rounded bg-red-600 text-white">R:{inventoryMetrics.redRowCount}</span>
                          </div>
                        </td>
                        <td className="p-3 font-mono">
                          <span className="font-black text-emerald-950 dark:text-white">{inventoryMetrics.sum5H.toLocaleString()}</span> pcs
                          <div className="flex items-center gap-1.5 text-[9px] font-sans font-black mt-0.5">
                            <span className="text-blue-700 dark:text-blue-300">B:{inventoryMetrics.sum5HBlue}</span>
                            <span className="text-red-700 dark:text-red-300">R:{inventoryMetrics.sum5HRed}</span>
                          </div>
                        </td>
                        <td className="p-3 font-mono">
                          <span className="font-black text-emerald-950 dark:text-white">{inventoryMetrics.sumBulig.toLocaleString()}</span> pcs
                          <div className="text-[9px] text-emerald-700 dark:text-emerald-300 font-sans">
                            ₱{inventoryMetrics.valueBulig.toLocaleString()}
                          </div>
                        </td>
                        <td className="p-3 font-mono">
                          <span className="font-black text-emerald-950 dark:text-white">{inventoryMetrics.sumPoint5.toLocaleString()}</span> pcs
                          <div className="text-[9px] text-emerald-700 dark:text-emerald-300 font-sans">
                            ₱{inventoryMetrics.valuePoint5.toLocaleString()}
                          </div>
                        </td>
                        <td className="p-3 font-mono">
                          <span className="font-black text-emerald-950 dark:text-white">{inventoryMetrics.sumHalfSack.toLocaleString()}</span> sk
                          <div className="text-[9px] text-emerald-700 dark:text-emerald-300 font-sans">
                            ₱{inventoryMetrics.valueHalfSack.toLocaleString()}
                          </div>
                        </td>
                        <td className="p-3 font-mono">
                          <span className="font-black text-emerald-950 dark:text-white">{inventoryMetrics.sumOneSack.toLocaleString()}</span> sk
                          <div className="text-[9px] text-emerald-700 dark:text-emerald-300 font-sans">
                            ₱{inventoryMetrics.valueOneSack.toLocaleString()}
                          </div>
                        </td>
                        <td className="p-3 font-mono font-black">
                          ₱{inventoryMetrics.sumBal.toLocaleString()}
                        </td>
                        <td className="p-3 text-right font-black font-mono text-sm text-emerald-900 dark:text-emerald-100">
                          ₱{inventoryMetrics.grandTotal.toLocaleString()}
                        </td>
                        <td className="p-3 text-center text-[10px] text-emerald-700 dark:text-emerald-300">
                          <Package className="w-3.5 h-3.5 mx-auto" />
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* CHOY AI */}
          {!activeTabBlockedComingSoon && activeTab === 'choyai' && (
            <div className="max-w-2xl mx-auto bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-4 sm:p-5 flex flex-col h-[540px] shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-emerald-200 dark:border-emerald-800">
                <div className="flex items-center gap-2 text-xs font-black text-cyan-800 dark:text-cyan-300">
                  <Bot className="w-4 h-4 shrink-0" />
                  <span>Choy AI</span>
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-lg border ${
                    isAdmin
                      ? 'bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-500/40'
                      : 'bg-cyan-50 dark:bg-cyan-500/15 text-cyan-800 dark:text-cyan-200 border-cyan-300 dark:border-cyan-500/40'
                  }`}
                >
                  {isAdmin
                    ? 'Admin Sync · Milestone + All Messages Check · Any Language'
                    : 'App Guide Only · Any Language · Private Info Protected'}
                </span>
              </div>

              {/* Quick Prompt Suggestions */}
              <div className="flex flex-wrap gap-1.5 pt-2.5 pb-1">
                {(isAdmin
                  ? [
                      'Check all users messages if anything is not going good',
                      'Summarize Milestone totals & balances',
                      'Unsaon pag-gamit ang Video Call ug Forward?',
                    ]
                  : [
                      'Unsaon pag-gamit ang Choy Chat?',
                      'How to change my profile pic & name?',
                      'Unsaon pag-video call ug forward message?',
                    ]
                ).map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={isChoyAIThinking}
                    onClick={() => sendChoyAIQuestion(prompt)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/80 hover:bg-emerald-100 dark:hover:bg-emerald-800 border border-emerald-200 dark:border-emerald-700 text-[11px] text-emerald-800 dark:text-emerald-200 transition disabled:opacity-50"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto py-3 px-1 space-y-3 text-xs">
                {aiChatMessages.map((m, idx) => (
                  <div key={idx} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`p-3 rounded-2xl max-w-[85%] whitespace-pre-wrap break-words leading-relaxed shadow-xs space-y-2 ${
                        m.sender === 'user'
                          ? 'bg-emerald-500 dark:bg-emerald-400 text-white dark:text-slate-950 font-semibold'
                          : m.isError
                            ? 'bg-rose-50 dark:bg-rose-950/70 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-700'
                            : 'bg-emerald-50 dark:bg-emerald-950 text-emerald-950 dark:text-cyan-100 border border-emerald-200 dark:border-emerald-800'
                      }`}
                    >
                      <div>{m.text}</div>
                      {m.isError && m.retryQuestion && (
                        <button
                          type="button"
                          disabled={isChoyAIThinking}
                          onClick={() => void sendChoyAIQuestion(m.retryQuestion!)}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition disabled:opacity-50"
                        >
                          Retry
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {isChoyAIThinking && (
                  <div className="flex justify-start">
                    <div className="px-3 py-2 rounded-2xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-cyan-200 inline-flex items-center gap-2 text-xs">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Choy AI is thinking...</span>
                    </div>
                  </div>
                )}
                <div ref={choyAiTabEndRef} />
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void sendChoyAIQuestion(aiChatInput);
                }}
                className="pt-2.5 border-t border-emerald-200 dark:border-emerald-800 flex gap-2"
              >
                <input
                  type="text"
                  disabled={isChoyAIThinking}
                  placeholder={
                    isAdmin
                      ? 'Ask in any language (Milestone, check user messages, app help)...'
                      : 'Ask in any language how to use Choy Chat...'
                  }
                  value={aiChatInput}
                  onChange={(e) => setAiChatInput(e.target.value)}
                  className="flex-1 p-2.5 bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded-xl text-xs text-emerald-950 dark:text-white placeholder-emerald-600/60 dark:placeholder-emerald-400 focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="submit"
                  disabled={isChoyAIThinking || !aiChatInput.trim()}
                  className="px-4 py-2 bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-400 dark:hover:bg-cyan-300 text-white dark:text-slate-950 font-bold text-xs rounded-xl transition disabled:opacity-50"
                >
                  {isChoyAIThinking ? '...' : 'Ask'}
                </button>
              </form>
            </div>
          )}

          {/* ADMIN TABS */}
          {activeTab === 'admin_dashboard' && isAdmin && (
            <AdminCommandDashboard
              authToken={authToken || undefined}
              onNavigateUserVerification={() => setActiveTab('admin_approvals')}
              onNavigateFeatureToggles={() => {
                setAdminChoySetupTab('feature_toggles');
                setActiveTab('admin_choy_setup');
              }}
              onNavigateInvestSetup={() => {
                setInvestView('admin');
                setActiveTab('invest');
              }}
              onNavigateSecurityStudio={() => setActiveTab('admin_security')}
            />
          )}

          {activeTab === 'admin_approvals' && isAdmin && (
            <div className="max-w-4xl mx-auto space-y-4">
              <AdminKycApprovalsPanel
                authToken={authToken}
                onZoomImage={(img) =>
                  setZoomedImage({
                    src: img.src,
                    caption: img.caption || 'Member Valid ID',
                  })
                }
              />

              <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-emerald-950 dark:text-white">
                      User Accounts Management
                    </h3>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">
                      {usersList.length} active account{usersList.length === 1 ? '' : 's'} · Auto-active on sign in (no approval needed) ·{' '}
                      {storageMode === 'postgres' ? 'Saved to Cloud Postgres' : 'Preview Memory Mode'}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  {filteredUsers.length === 0 ? (
                    <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 text-center text-xs text-emerald-700 dark:text-emerald-300">
                      No account found matching "{searchQuery.trim()}".
                    </div>
                  ) : (
                  filteredUsers.map((u) => {
                    const isDeleting = deletingUserIds.includes(u.id);
                    const isConfirming = confirmDeleteUserId === u.id;
                    const isAccountAdmin = u.role === 'admin' || u.id === currentUser.id;
                    return (
                      <div
                        key={u.id}
                        className="p-3 rounded-xl flex flex-wrap items-center justify-between text-xs gap-2 border bg-emerald-50 dark:bg-emerald-950 border-emerald-200 dark:border-emerald-800"
                      >
                        <button
                          type="button"
                          onClick={() => openUserProfile(u)}
                          className="group flex items-center gap-2.5 min-w-0 text-left rounded-lg p-1 -m-1 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/70 transition"
                          title={`View ${u.name}'s profile`}
                        >
                          <img
                            src={getUserAvatar(u)}
                            alt=""
                            className={`w-8 h-10 rounded-lg bg-white dark:bg-emerald-900 border border-emerald-500/50 shrink-0 ${
                              isCustomAvatar(getUserAvatar(u)) ? 'object-cover' : 'object-contain'
                            }`}
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-emerald-950 dark:text-white truncate group-hover:text-emerald-700 dark:group-hover:text-emerald-300 group-hover:underline flex items-center gap-1.5">
                              <span className="truncate">{u.name} ({u.phone})</span>
                              {(() => {
                                const sub = getUserSubscriptionInfo({ id: u.id, name: u.name });
                                return sub.isSubscribed ? <SubscriptionCrownBadge plan={sub.plan} size="xs" showLabel /> : null;
                              })()}
                            </div>
                            <div className="text-[10px] text-emerald-700 dark:text-emerald-300">
                              Last Active: {u.loginDate} · Tap to view profile
                            </div>
                          </div>
                        </button>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              isAccountAdmin
                                ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300'
                                : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300'
                            }`}
                          >
                            {isAccountAdmin ? 'Admin' : 'Active'}
                          </span>

                          {!isAccountAdmin && (
                            isConfirming ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isDeleting}
                                  onClick={() => handleDeleteCloudUser(u.id)}
                                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold transition disabled:opacity-50"
                                >
                                  {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                                </button>
                                <button
                                  type="button"
                                  disabled={isDeleting}
                                  onClick={() => setConfirmDeleteUserId(null)}
                                  className="px-2.5 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 font-semibold transition"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteUserId(u.id)}
                                className="px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-700/80 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-200 hover:bg-rose-600 hover:text-white dark:hover:bg-rose-600 dark:hover:text-white font-bold inline-flex items-center gap-1.5 transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete Account</span>
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    );
                  })
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'admin_knowledge' && isAdmin && (
            <div className="max-w-4xl mx-auto space-y-4">
              <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-emerald-950 dark:text-white">Choy AI Brain Knowledge Box (Synced Q & A)</h3>
                <form onSubmit={handleAddKnowledge} className="space-y-2 text-xs">
                  <input
                    type="text"
                    placeholder="Question..."
                    value={newQ}
                    onChange={(e) => setNewQ(e.target.value)}
                    className="w-full p-2 bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded-xl text-emerald-950 dark:text-white"
                  />
                  <input
                    type="text"
                    placeholder="Answer..."
                    value={newA}
                    onChange={(e) => setNewA(e.target.value)}
                    className="w-full p-2 bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded-xl text-emerald-950 dark:text-white"
                  />
                  <button type="submit" className="px-4 py-2 bg-indigo-600 text-white font-bold rounded-xl">
                    Add Knowledge
                  </button>
                </form>

                <div className="space-y-2 pt-2">
                  {knowledgeBase.map((k) => (
                    <div
                      key={k.id}
                      className="p-2.5 bg-emerald-50 dark:bg-emerald-950 rounded-xl text-xs flex items-start justify-between gap-2"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="font-bold text-cyan-700 dark:text-cyan-300">Q: {k.question}</div>
                        <div className="text-emerald-900 dark:text-slate-200">A: {k.answer}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteKnowledge(k.id)}
                        className="text-red-700 dark:text-red-300 hover:text-red-100 p-1 shrink-0"
                        title="Delete Q&A"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'admin_prices' && isAdmin && (
            <div className="max-w-xl mx-auto space-y-4">
              <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-5 space-y-4 text-xs">
                <h3 className="text-sm font-bold text-emerald-950 dark:text-white">Set Unit Prices (Synced)</h3>
                <div className="space-y-3">
                  <div>
                    <label className="block text-emerald-700 dark:text-emerald-300 mb-1">5H Unit Price</label>
                    <input
                      type="number"
                      value={unitPrices.fiveH}
                      onChange={(e) => setUnitPrices({ ...unitPrices, fiveH: Number(e.target.value) })}
                      className="w-full p-2 bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded-xl text-emerald-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-emerald-700 dark:text-emerald-300 mb-1">Bulig Unit Price</label>
                    <input
                      type="number"
                      value={unitPrices.bulig}
                      onChange={(e) => setUnitPrices({ ...unitPrices, bulig: Number(e.target.value) })}
                      className="w-full p-2 bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded-xl text-emerald-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-emerald-700 dark:text-emerald-300 mb-1">Point 5 Unit Price</label>
                    <input
                      type="number"
                      value={unitPrices.point5}
                      onChange={(e) => setUnitPrices({ ...unitPrices, point5: Number(e.target.value) })}
                      className="w-full p-2 bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded-xl text-emerald-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-emerald-700 dark:text-emerald-300 mb-1">Half Sack Unit Price</label>
                    <input
                      type="number"
                      value={unitPrices.halfSack}
                      onChange={(e) => setUnitPrices({ ...unitPrices, halfSack: Number(e.target.value) })}
                      className="w-full p-2 bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded-xl text-emerald-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-emerald-700 dark:text-emerald-300 mb-1">One Sack Unit Price</label>
                    <input
                      type="number"
                      value={unitPrices.oneSack}
                      onChange={(e) => setUnitPrices({ ...unitPrices, oneSack: Number(e.target.value) })}
                      className="w-full p-2 bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded-xl text-emerald-950 dark:text-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveUnitPrices}
                    className="w-full py-2.5 bg-emerald-400 text-slate-950 font-bold rounded-xl shadow mt-2"
                  >
                    {pricesSavedMsg ? 'Unit Prices Synced!' : 'Save Unit Prices'}
                  </button>
                </div>
              </div>

              <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-5 space-y-4 text-xs">
                <h3 className="text-sm font-bold text-emerald-950 dark:text-white">
                  Add Quantity / Default Quantities (Apply & Sync to All Milestones)
                </h3>
                <form onSubmit={handleSaveDefaultQuantities} className="space-y-3">
                  <div>
                    <label className="block text-emerald-700 dark:text-emerald-300 mb-1">5H Default Quantity</label>
                    <input
                      type="number"
                      value={defaultQuantities.fiveH}
                      onChange={(e) => setDefaultQuantities({ ...defaultQuantities, fiveH: Number(e.target.value) })}
                      className="w-full p-2 bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded-xl text-emerald-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-emerald-700 dark:text-emerald-300 mb-1">Bulig Default Quantity</label>
                    <input
                      type="number"
                      value={defaultQuantities.bulig}
                      onChange={(e) => setDefaultQuantities({ ...defaultQuantities, bulig: Number(e.target.value) })}
                      className="w-full p-2 bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded-xl text-emerald-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-emerald-700 dark:text-emerald-300 mb-1">Point 5 Default Quantity</label>
                    <input
                      type="number"
                      value={defaultQuantities.point5}
                      onChange={(e) => setDefaultQuantities({ ...defaultQuantities, point5: Number(e.target.value) })}
                      className="w-full p-2 bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded-xl text-emerald-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-emerald-700 dark:text-emerald-300 mb-1">Half Sack Default Quantity</label>
                    <input
                      type="number"
                      value={defaultQuantities.halfSack}
                      onChange={(e) =>
                        setDefaultQuantities({ ...defaultQuantities, halfSack: Number(e.target.value) })
                      }
                      className="w-full p-2 bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded-xl text-emerald-950 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-emerald-700 dark:text-emerald-300 mb-1">One Sack Default Quantity</label>
                    <input
                      type="number"
                      value={defaultQuantities.oneSack}
                      onChange={(e) =>
                        setDefaultQuantities({ ...defaultQuantities, oneSack: Number(e.target.value) })
                      }
                      className="w-full p-2 bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded-xl text-emerald-950 dark:text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 bg-cyan-400 text-slate-950 font-bold rounded-xl shadow mt-2"
                  >
                    {qtySavedMsg
                      ? 'Quantities Synced to All Milestones!'
                      : 'Save & Apply Quantities to All Milestones'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* CHOY PRO SUBSCRIPTION, PROMO & WALLET ADMIN SET UP */}
          {activeTab === 'admin_choy_setup' && isAdmin && (
            <AdminChoySetupPanel
              config={choyProgramsConfig}
              authToken={authToken}
              initialTab={adminChoySetupTab}
              members={visibleUsersList.map((u) => ({ id: u.id, name: u.name, phone: u.phone, role: u.role }))}
              onConfigSaved={(next) => setChoyProgramsConfig(next)}
              onOwnDashboardUpdated={(next) => handleSetUserDashboardData(next)}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          )}

          {/* ONLINE PAYMENT TERMINAL */}
          {!activeTabBlockedComingSoon && activeTab === 'payment_terminal' && currentUser && (
            <PaymentTerminalPanel
              currentUser={{
                id: currentUser.id,
                name: currentUser.name,
                phone: currentUser.phone,
                role: currentUser.role,
              }}
              authToken={authToken}
              dashboard={userDashboardData}
              choyProgramsConfig={choyProgramsConfig}
              initialView={paymentTerminalView}
              onOwnDashboardUpdated={(next) => handleSetUserDashboardData(next)}
            />
          )}

          {/* CHOY INVEST DASHBOARD & ADMIN SET UP */}
          {!activeTabBlockedComingSoon && activeTab === 'invest' && currentUser && (
            <InvestPanel
              currentUser={{
                id: currentUser.id,
                name: currentUser.name,
                phone: currentUser.phone,
                role: currentUser.role,
              }}
              authToken={authToken || undefined}
              dashboard={userDashboardData}
              choyProgramsConfig={choyProgramsConfig}
              initialView={investView}
              onOwnDashboardUpdated={(next) => handleSetUserDashboardData(next)}
              onConfigSaved={(next) => setChoyProgramsConfig(next)}
            />
          )}

          {/* CHOY LOAN & ADMIN LOAN SETUP */}
          {!activeTabBlockedComingSoon && activeTab === 'loan' && currentUser && (
            <LoanPanel
              currentUser={{
                id: currentUser.id,
                name: currentUser.name,
                phone: currentUser.phone,
                role: currentUser.role,
              }}
              authToken={authToken}
              view={loanView}
              loanFeatureEnabled={featureToggles.loan}
              onViewChange={(next) => setLoanView(next)}
              onConfigSynced={(loanEnabled) =>
                setChoyProgramsConfig((prev) => ({
                  ...prev,
                  featureToggles: {
                    ...DEFAULT_FEATURE_TOGGLES,
                    ...(prev.featureToggles || {}),
                    loan: loanEnabled,
                  },
                }))
              }
              theme={{
                cardBg: 'bg-white dark:bg-emerald-900/60',
                cardBorder: 'border-emerald-200 dark:border-emerald-700/60',
                textMain: 'text-emerald-950 dark:text-white',
                textMuted: 'text-emerald-700 dark:text-emerald-300',
              }}
            />
          )}

          {/* CHOY STORE — COINS REDEEM & ADMIN CATALOG */}
          {!activeTabBlockedComingSoon && activeTab === 'choy_store' && currentUser && (
            <ChoyStorePanel
              currentUser={{
                id: currentUser.id,
                name: currentUser.name,
                phone: currentUser.phone,
                role: currentUser.role,
              }}
              authToken={authToken}
              dashboard={userDashboardData}
              choyProgramsConfig={choyProgramsConfig}
              view={choyStoreView}
              onViewChange={(next) => setChoyStoreView(next)}
              onOwnDashboardUpdated={(next) => handleSetUserDashboardData(next)}
              onConfigSaved={(next) => setChoyProgramsConfig(next)}
              onOpenChoyCoins={() => setActiveTab('choy_wallet')}
              onOpenAgentDesk={() => setActiveTab('agent_desk')}
              onOpenPaymentTerminal={() => {
                setPaymentTerminalView('terminal');
                setActiveTab('payment_terminal');
              }}
              onOpenWallet={() => setActiveTab('wallet')}
              onOpenSupportChat={handleOpenOrderSupportChat}
              syncTick={agentSyncTick}
            />
          )}

          {/* ACHIEVEMENT & USER INVITE REFERRALS + CROWN COUPON CARD STOCK */}
          {activeTab === 'achievements' && currentUser && (
            <AchievementPanel
              currentUser={{
                id: currentUser.id,
                name: currentUser.name,
                phone: currentUser.phone,
                role: currentUser.role,
              }}
              authToken={authToken}
              dashboard={userDashboardData}
              onOwnDashboardUpdated={(next) => {
                handleSetUserDashboardData(next);
                setUserDashboardMeta((prev) => ({
                  ...prev,
                  [currentUser.id]: {
                    publicShowName: next.publicShowName,
                    choyProActive: next.choyProActive,
                    subscriptionPlan: next.subscriptionPlan,
                    subscriptionStatus: next.subscriptionStatus,
                  },
                }));
              }}
              onUnclaimedCountChanged={(count) => setUnclaimedAchievementsCount(count)}
              onOpenChoyStore={() => {
                setChoyStoreView('store');
                setActiveTab('choy_store');
              }}
            />
          )}

          {/* AGENT DUTY DESK (AGENTS & ADMIN) */}
          {activeTab === 'agent_desk' && currentUser && (isAdmin || isActiveAgent) && (
            <AgentCenterPanel
              mode="agent"
              authToken={authToken || undefined}
              isAdmin={isAdmin}
              isDarkMode={resolvedTheme === 'dark'}
              syncTick={agentSyncTick}
            />
          )}

          {/* ADMIN SETUP: CREATE & MANAGE AGENTS */}
          {activeTab === 'admin_agents' && isAdmin && (
            <AgentCenterPanel
              mode="admin"
              authToken={authToken || undefined}
              isAdmin={isAdmin}
              isDarkMode={resolvedTheme === 'dark'}
              syncTick={agentSyncTick}
            />
          )}

          {/* ADMIN CSV EXPORT DIARY & SYNC FILE */}
          {activeTab === 'admin_csv_diary' && isAdmin && (
            <AdminCsvDiaryPanel
              authToken={authToken || undefined}
              isDarkMode={resolvedTheme === 'dark'}
              syncTick={csvDiarySyncTick}
            />
          )}

          {/* PROMO AD KIT & DOWNLOADABLE CAMPAIGN POSTERS */}
          {activeTab === 'promo_kit' && currentUser && (
            <PromoAdKitPanel
              userName={currentUser.name}
              authToken={authToken}
              isAdmin={isAdmin}
            />
          )}

          {/* NEWSFEED SETUP (ADMIN ONLY SIDEBAR VIEW) */}
          {activeTab === 'admin_newsfeeds' && isAdmin && (
            <div className="max-w-3xl mx-auto space-y-4">
              <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-5 space-y-4 shadow">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <h3 className="text-sm font-bold text-emerald-950 dark:text-white">
                      Newsfeed Setup &amp; User Assignment (Admin Only)
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('feed')}
                    className="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-bold transition"
                  >
                    Open Newsfeed
                  </button>
                </div>
                <p className="text-xs text-emerald-800 dark:text-emerald-200">
                  Only the Admin sees and controls Newsfeed setup. Assign each user to one of 4 choices: <span className="font-bold">{newsfeedConfig.feedATitle}</span>, <span className="font-bold">{newsfeedConfig.feedBTitle}</span>, <span className="font-bold">{newsfeedConfig.feedCTitle}</span>, or <span className="font-bold">B &amp; C</span>. Users in Newsfeed A cannot see or search Newsfeed B/C users.
                </p>

                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-emerald-950 dark:text-white flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      Admin Newsfeed View Filter
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                      Filter kung unsa ang makita sa imong Newsfeed tab
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'All Channels' },
                        { id: 'feed_a', label: newsfeedConfig.feedATitle },
                        { id: 'feed_b', label: newsfeedConfig.feedBTitle },
                        { id: 'feed_c', label: newsfeedConfig.feedCTitle },
                        { id: 'feed_bc', label: 'B & C' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAdminNewsfeedFilter(opt.id)}
                        className={`px-3 py-1 rounded-xl text-[11px] font-bold transition ${
                          adminNewsfeedFilter === opt.id
                            ? 'bg-emerald-500 text-slate-950 shadow-sm'
                            : 'bg-white dark:bg-emerald-900/70 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-700 hover:bg-emerald-100 dark:hover:bg-emerald-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <form
                  onSubmit={handleSaveAdminNewsfeedTitles}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800"
                >
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">
                      Newsfeed A Name
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={adminNfTitleA}
                      onChange={(e) => setAdminNfTitleA(e.target.value)}
                      className="w-full p-2 bg-white dark:bg-slate-950 border border-emerald-300 dark:border-emerald-700 rounded-xl text-xs text-emerald-950 dark:text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">
                      Newsfeed B Name
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={adminNfTitleB}
                      onChange={(e) => setAdminNfTitleB(e.target.value)}
                      className="w-full p-2 bg-white dark:bg-slate-950 border border-emerald-300 dark:border-emerald-700 rounded-xl text-xs text-emerald-950 dark:text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-emerald-900 dark:text-emerald-200">
                      Newsfeed C Name
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={adminNfTitleC}
                      onChange={(e) => setAdminNfTitleC(e.target.value)}
                      className="w-full p-2 bg-white dark:bg-slate-950 border border-emerald-300 dark:border-emerald-700 rounded-xl text-xs text-emerald-950 dark:text-white"
                    />
                  </div>
                  <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={savingAdminNfTitles}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs disabled:opacity-50"
                    >
                      {savingAdminNfTitles ? 'Saving...' : 'Save Newsfeed Titles'}
                    </button>
                    {adminNfSaved && (
                      <span className="text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                        Newsfeed Titles Saved &amp; Synced!
                      </span>
                    )}
                  </div>
                </form>

                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-600 dark:text-emerald-400 pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Filter users by name or phone..."
                    value={adminNfUserSearch}
                    onChange={(e) => setAdminNfUserSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 rounded-xl text-xs text-emerald-950 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="overflow-x-auto rounded-xl border border-emerald-200 dark:border-emerald-800">
                  <table className="w-full text-left border-collapse text-xs whitespace-nowrap">
                    <thead className="bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] uppercase">
                      <tr>
                        <th className="p-3">User Name</th>
                        <th className="p-3">Phone</th>
                        <th className="p-3">Role</th>
                        <th className="p-3">Assigned Newsfeed (4 Choices)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-emerald-200 dark:divide-emerald-800 bg-white dark:bg-emerald-950/50">
                      {usersList
                        .filter((u) => {
                          const q = adminNfUserSearch.trim().toLowerCase();
                          if (!q) return true;
                          return (
                            u.name.toLowerCase().includes(q) ||
                            (u.phone || '').toLowerCase().includes(q)
                          );
                        })
                        .map((u) => (
                          <tr key={u.id} className="hover:bg-emerald-50 dark:hover:bg-emerald-900/40">
                            <td className="p-3 font-bold text-emerald-950 dark:text-white">{u.name}</td>
                            <td className="p-3 font-mono text-emerald-700 dark:text-emerald-300">{u.phone}</td>
                            <td className="p-3 text-emerald-700 dark:text-emerald-300 uppercase text-[10px] font-bold">
                              {u.role || 'member'}
                            </td>
                            <td className="p-3">
                              <select
                                value={u.newsfeed || 'feed_a'}
                                onChange={(e) =>
                                  handleUpdateUserNewsfeed(
                                    u.id,
                                    e.target.value as SelectableNewsfeed
                                  )
                                }
                                className="p-1.5 rounded-lg bg-white dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-white font-bold text-xs"
                              >
                                <option value="feed_a">{newsfeedConfig.feedATitle}</option>
                                <option value="feed_b">{newsfeedConfig.feedBTitle}</option>
                                <option value="feed_c">{newsfeedConfig.feedCTitle}</option>
                                <option value="feed_bc">B &amp; C ({newsfeedConfig.feedBTitle} &amp; {newsfeedConfig.feedCTitle})</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SECURITY STUDIO (ADMIN ONLY) */}
          {activeTab === 'admin_security' && isAdmin && (
            <SecurityStudio
              usersList={usersList}
              setUsersList={setUsersList}
              onAddUser={(name, phone, pin) => handleAddCloudUser(name, phone, pin)}
              onDeleteUser={handleDeleteCloudUser}
              onUpdateUserNewsfeed={handleUpdateUserNewsfeed}
              deletingUserIds={deletingUserIds}
              isCloudSynced
              storageMode={storageMode}
              authToken={authToken}
              blockedUsers={blockedUsers}
              postsCount={posts.length}
              mediaPostsCount={posts.filter((p) => Boolean(p.mediaUrl)).length}
              messagesCount={messages.length}
              mediaMessagesCount={messages.filter((m) => Boolean(m.mediaUrl)).length}
              ledgerCount={ledgerRows.length}
              ledgerTotalValue={ledgerRows.reduce((sum, r) => sum + calculateRowTotal(r), 0)}
              knowledgeCount={knowledgeBase.length}
              emojiLinks={emojiLinks}
              onEmojiLinksChanged={(links) => {
                setEmojiLinks(links);
                setActiveEmojiLink(links.find((l) => l.pinnedToAppIcon) || links[0] || null);
              }}
              defaultAppIcon={messagesIconImg}
              syncTick={securitySyncTick}
              newsfeedConfig={newsfeedConfig}
              onNewsfeedConfigChanged={(cfg) => {
                setNewsfeedConfig(cfg);
                localStorage.setItem('choychat_nf_a_title', cfg.feedATitle);
                localStorage.setItem('choychat_nf_b_title', cfg.feedBTitle);
                localStorage.setItem('choychat_nf_c_title', cfg.feedCTitle);
              }}
              announcements={announcements}
              onAnnouncementsChanged={setAnnouncements}
              initialModule={securityInitialModule}
              onConsumeInitialModule={() => setSecurityInitialModule('home')}
              adminNewsfeedFilter={adminNewsfeedFilter}
              onAdminNewsfeedFilterChange={setAdminNewsfeedFilter}
              firebaseConnectedEmail={firebaseUser?.email || null}
              firebaseIsAdminVerified={isVerifiedAdminFirebaseUser(firebaseUser)}
              firebaseSyncState={firebaseSyncState}
              firebaseLastSyncedAt={firebaseLastSyncedAt}
              firebaseSyncError={firebaseSyncError}
              onConnectFirebase={handleConnectFirebaseAdmin}
              onConnectFirebaseRedirect={handleConnectFirebaseRedirect}
              onDisconnectFirebase={handleDisconnectFirebaseAdmin}
              onBackupToFirebase={() => pushBackupToFirebase(false)}
              onRestoreFromFirebase={() => restoreBackupFromFirebase(false)}
              onCloudStateRestored={() => fetchSyncedState(true)}
              currentUserName={currentUser.name}
              currentUserPhone={currentUser.phone}
              currentUserAvatar={isCustomAvatar(getUserAvatar(currentUser)) ? getUserAvatar(currentUser) : undefined}
            />
          )}

          {/* ANALYTICS */}
          {activeTab === 'analytics' && (
            <div className="max-w-4xl mx-auto space-y-4">
              {/* NEWSFEED ANALYTICAL VIEWS & ENGAGEMENT OVERVIEW */}
              <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-5 space-y-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-black text-emerald-950 dark:text-white flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-indigo-500 dark:text-indigo-400" />
                      <span>Newsfeed Analytical Views &amp; Engagement</span>
                    </h3>
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">
                      Live post views, unique reach, likes, comments &amp; shares across {postAnalyticsSummary.totalPosts} post{postAnalyticsSummary.totalPosts === 1 ? '' : 's'}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-100 dark:bg-indigo-900/70 border border-indigo-300 dark:border-indigo-700 text-indigo-800 dark:text-indigo-200 text-[10px] font-black">
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>{postAnalyticsSummary.avgEngagementRate}% Avg Engagement</span>
                  </span>
                </div>

                {/* 4 KPI Summary Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-extrabold uppercase text-indigo-700 dark:text-indigo-300">
                      <span>Total Views</span>
                      <Eye className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-2xl font-black font-mono text-indigo-950 dark:text-white">
                      {postAnalyticsSummary.totalViews.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">
                      Unique viewers: {postAnalyticsSummary.totalUniqueViewers.toLocaleString()}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-extrabold uppercase text-rose-700 dark:text-rose-300">
                      <span>Total Likes</span>
                      <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                    </div>
                    <div className="text-2xl font-black font-mono text-rose-950 dark:text-white">
                      {postAnalyticsSummary.totalLikes.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-semibold text-rose-700 dark:text-rose-300">
                      Hearts on posts
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800 space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-extrabold uppercase text-emerald-700 dark:text-emerald-300">
                      <span>Comments</span>
                      <MessageCircle className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-2xl font-black font-mono text-emerald-950 dark:text-white">
                      {postAnalyticsSummary.totalComments.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                      Active discussions
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800/70 space-y-1">
                    <div className="flex items-center justify-between text-[10px] font-extrabold uppercase text-sky-700 dark:text-sky-300">
                      <span>Total Shares</span>
                      <Share2 className="w-3.5 h-3.5" />
                    </div>
                    <div className="text-2xl font-black font-mono text-sky-950 dark:text-white">
                      {postAnalyticsSummary.totalShares.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-semibold text-sky-700 dark:text-sky-300">
                      {postAnalyticsSummary.totalInteractions.toLocaleString()} total actions
                    </div>
                  </div>
                </div>

                {/* Per-Post Analytical Breakdown */}
                <div className="space-y-2">
                  <div className="text-[11px] font-black uppercase tracking-wider text-emerald-800 dark:text-emerald-200">
                    Top Newsfeed Posts by Views &amp; Engagement
                  </div>
                  {postAnalyticsSummary.ranked.length === 0 ? (
                    <div className="text-xs text-emerald-700 dark:text-emerald-300 text-center py-6 bg-emerald-50/50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800">
                      No newsfeed posts yet to analyze.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                      {postAnalyticsSummary.ranked.slice(0, 15).map((item, idx) => {
                        const viewsPct = Math.max(4, Math.round((item.views / postAnalyticsSummary.maxViews) * 100));
                        return (
                          <div
                            key={item.post.id}
                            className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 space-y-2"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 text-xs font-bold text-emerald-950 dark:text-white">
                                  <span className="px-1.5 py-0.5 rounded bg-indigo-600 text-white text-[10px] font-black">
                                    #{idx + 1}
                                  </span>
                                  <span className="truncate">{item.post.author.name}</span>
                                  <span className="text-[10px] font-normal text-emerald-700 dark:text-emerald-300">
                                    · {item.post.timestamp}
                                  </span>
                                </div>
                                <p className="text-[11px] text-emerald-800 dark:text-emerald-200 truncate mt-0.5">
                                  {item.post.content ||
                                    (item.post.mediaType === 'video'
                                      ? '[Video Post]'
                                      : item.post.mediaType === 'image'
                                      ? '[Photo Post]'
                                      : 'Post')}
                                </p>
                              </div>
                              <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/80 text-indigo-800 dark:text-indigo-200 text-[10px] font-black shrink-0">
                                {item.engagementRate}% Eng.
                              </span>
                            </div>

                            <div className="h-1.5 w-full rounded-full bg-emerald-200/70 dark:bg-emerald-900 overflow-hidden">
                              <div
                                style={{ width: `${viewsPct}%` }}
                                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400"
                              />
                            </div>

                            <div className="flex flex-wrap items-center gap-3 text-[10px] font-bold text-emerald-800 dark:text-emerald-200">
                              <span className="inline-flex items-center gap-1 text-indigo-700 dark:text-indigo-300">
                                <Eye className="w-3 h-3" /> {item.views.toLocaleString()} views ({item.uniqueReach} unique)
                              </span>
                              <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-300">
                                <Heart className="w-3 h-3 fill-rose-500 text-rose-500" /> {item.likes}
                              </span>
                              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                                <MessageCircle className="w-3 h-3" /> {item.comments}
                              </span>
                              <span className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-300">
                                <Share2 className="w-3 h-3" /> {item.shares}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* TOP 3 EARNERS */}
              <div className="bg-white dark:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-700/50 rounded-2xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-emerald-950 dark:text-white flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-400" />
                  <span className="w-3 h-3 rounded bg-blue-500 border border-blue-200 inline-block"></span>
                  Top 3 Earners
                </h3>
                {topLeaderboard.length === 0 ? (
                  <div className="text-xs text-emerald-700 dark:text-emerald-300 text-center py-6">
                    No leaderboard records synced yet.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {topLeaderboard.slice(0, 3).map((u, i) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => openUserProfile({ name: u.name })}
                        className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 hover:border-amber-400/80 hover:bg-emerald-100/70 dark:hover:bg-emerald-900/80 text-center space-y-1 text-xs transition cursor-pointer"
                        title={`View ${u.name}'s profile`}
                      >
                        <div className="text-amber-500 dark:text-amber-400 font-bold">#{i + 1}</div>
                        <div className="font-bold text-emerald-950 dark:text-white hover:underline">{u.name}</div>
                        <div className="font-mono text-emerald-700 dark:text-emerald-300">₱{u.total.toLocaleString()}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* GITHUB INTELLIGENCE */}
          {activeTab === 'github' && <GitHubIntelligence authToken={authToken} />}
        </div>

        <footer className="border-t border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950 py-3 px-4 text-center shrink-0">
          <div className="text-[10px] text-emerald-700 dark:text-emerald-300 font-bold">CHOYCHAT 2026: All Rights Reserved</div>
        </footer>
      </div>

      {/* FLOATING ASK CHOY BUTTON (Draggable, Circular, Labeled) */}
      {!isChoyAIPopupOpen && (
        <div
          className="fixed z-40 select-none touch-none"
          style={
            askChoyPos
              ? { left: askChoyPos.x, top: askChoyPos.y }
              : { bottom: '24px', right: '24px' }
          }
        >
          <div
            role="button"
            tabIndex={0}
            aria-label="Open Ask Choy AI Assistant"
            onPointerDown={handleAskChoyPointerDown}
            onPointerMove={handleAskChoyPointerMove}
            onPointerUp={handleAskChoyPointerUp}
            onPointerCancel={() => {
              askChoyDragRef.current.active = false;
              askChoyDragRef.current.moved = false;
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIsChoyAIPopupOpen(true);
              }
            }}
            className="flex flex-col items-center cursor-pointer group focus:outline-none"
            title="Drag anywhere or tap to Ask Choy"
          >
            <div className="w-12 h-12 md:w-14 md:h-14 bg-emerald-950 dark:bg-emerald-900 border-2 border-cyan-400 rounded-full shadow-2xl flex items-center justify-center overflow-hidden p-1 group-hover:scale-105 transition">
              <img
                src={DEFAULT_AVATAR}
                alt="Ask Choy"
                draggable={false}
                className="w-full h-full object-cover rounded-full pointer-events-none"
              />
            </div>
            <span className="mt-1 px-2 py-0.5 rounded-full bg-cyan-500 text-slate-950 font-black text-[9px] uppercase tracking-wider shadow-md whitespace-nowrap">
              ASK CHOY
            </span>
          </div>
        </div>
      )}

      {/* DOCKED ASK CHOY POPUP WINDOW (Always viewport-safe, touch-scrollable, with Quick Suggestions) */}
      {isChoyAIPopupOpen && (
        <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 w-[min(24rem,calc(100vw-2rem))] h-[min(480px,calc(100dvh-5.5rem))] bg-white dark:bg-emerald-950 border border-cyan-500/50 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          <div className="p-3 bg-emerald-100/80 dark:bg-emerald-900 border-b border-cyan-500/40 text-cyan-900 dark:text-cyan-200 font-bold text-xs flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <img
                src={DEFAULT_AVATAR}
                alt=""
                className="w-6 h-6 rounded-full bg-emerald-50 dark:bg-emerald-950 object-cover border border-cyan-400 shrink-0"
              />
              <div className="min-w-0">
                <div className="truncate font-black">Ask Choy AI</div>
                <div className="text-[9px] font-semibold text-emerald-700 dark:text-cyan-300/80 truncate">
                  {isAdmin ? 'Admin Sync · Milestone & Messages' : 'App Guide · Any Language'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={resetChoyAIChat}
                disabled={isChoyAIThinking}
                title="Reset chat"
                className="px-2 py-1 rounded-lg text-[10px] font-bold text-emerald-800 dark:text-cyan-200 hover:bg-emerald-200/70 dark:hover:bg-emerald-800 transition disabled:opacity-50"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsChoyAIPopupOpen(false);
                  setActiveTab('choyai');
                }}
                title="Open full Choy AI tab"
                className="px-2 py-1 rounded-lg text-[10px] font-bold text-emerald-800 dark:text-cyan-200 hover:bg-emerald-200/70 dark:hover:bg-emerald-800 transition"
              >
                Full View
              </button>
              <button
                type="button"
                onClick={() => setIsChoyAIPopupOpen(false)}
                aria-label="Close Ask Choy"
                className="text-emerald-800 dark:text-slate-300 hover:text-emerald-950 dark:hover:text-white font-bold px-1.5 py-0.5 rounded-lg hover:bg-emerald-200/70 dark:hover:bg-emerald-800 transition"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Quick Suggested Prompts */}
          <div className="px-3 pt-2 pb-1.5 border-b border-emerald-200/60 dark:border-emerald-800/60 bg-emerald-50/50 dark:bg-emerald-950/80 flex flex-wrap gap-1 shrink-0">
            {(isAdmin
              ? [
                  'Summarize Milestone totals & balances',
                  'Check all users messages for issues',
                  'Unsaon pag-gamit ang Loan Payment History?',
                ]
              : [
                  'Unsaon pag-gamit ang Choy Chat?',
                  'How to toggle Read Receipts?',
                  'How to check live PCSO Lotto results?',
                ]
            ).map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isChoyAIThinking}
                onClick={() => void sendChoyAIQuestion(prompt)}
                className="px-2 py-1 rounded-lg bg-white dark:bg-emerald-900/90 hover:bg-cyan-50 dark:hover:bg-emerald-800 border border-emerald-200 dark:border-emerald-700 text-[10px] font-semibold text-emerald-900 dark:text-emerald-100 transition disabled:opacity-50 text-left"
              >
                {prompt}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5 text-xs">
            {aiChatMessages.map((m, idx) => (
              <div key={idx} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`p-2.5 rounded-xl max-w-[85%] whitespace-pre-wrap break-words leading-relaxed space-y-1.5 ${
                    m.sender === 'user'
                      ? 'bg-cyan-500 dark:bg-cyan-400 text-white dark:text-slate-950 font-semibold'
                      : m.isError
                        ? 'bg-rose-50 dark:bg-rose-950/80 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-700'
                        : 'bg-emerald-50 dark:bg-emerald-900 text-emerald-950 dark:text-cyan-100 border border-emerald-200 dark:border-emerald-800'
                  }`}
                >
                  <div>{m.text}</div>
                  {m.isError && m.retryQuestion && (
                    <button
                      type="button"
                      disabled={isChoyAIThinking}
                      onClick={() => void sendChoyAIQuestion(m.retryQuestion!)}
                      className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold transition disabled:opacity-50"
                    >
                      Retry
                    </button>
                  )}
                </div>
              </div>
            ))}
            {isChoyAIThinking && (
              <div className="flex justify-start">
                <div className="px-2.5 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-900 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-cyan-200 inline-flex items-center gap-1.5 text-[11px]">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Choy AI is thinking...</span>
                </div>
              </div>
            )}
            <div ref={choyAiPopupEndRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendChoyAIQuestion(aiChatInput);
            }}
            className="p-2.5 border-t border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950 flex gap-2 shrink-0"
          >
            <input
              type="text"
              autoFocus
              disabled={isChoyAIThinking}
              placeholder={isAdmin ? 'Ask Admin AI (any language)...' : 'Ask how to use app (any language)...'}
              value={aiChatInput}
              onChange={(e) => setAiChatInput(e.target.value)}
              className="flex-1 p-2 bg-white dark:bg-emerald-900 border border-emerald-300 dark:border-emerald-700 rounded-xl text-xs text-emerald-950 dark:text-white placeholder-emerald-600/60 dark:placeholder-emerald-300/70 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={isChoyAIThinking || !aiChatInput.trim()}
              className="px-3.5 py-2 bg-cyan-500 hover:bg-cyan-600 dark:bg-cyan-400 dark:hover:bg-cyan-300 text-white dark:text-slate-950 font-bold text-xs rounded-xl shadow transition disabled:opacity-50 shrink-0"
            >
              {isChoyAIThinking ? '...' : 'Send'}
            </button>
          </form>
        </div>
      )}

      {/* CLICKABLE USER PROFILE MODAL */}
      {selectedProfileUser &&
        (() => {
          const viewed = selectedProfileUser;
          const viewedLower = viewed.name.trim().toLowerCase();
          const userPosts = posts.filter(
            (p) =>
              (viewed.id && p.authorId === viewed.id) ||
              p.author.name.trim().toLowerCase() === viewedLower
          );
          const userMessages = messages.filter(
            (m) =>
              (viewed.id && m.senderId === viewed.id) ||
              m.sender.trim().toLowerCase() === viewedLower
          );
          const mediaCount =
            userPosts.filter((p) => Boolean(p.mediaUrl)).length +
            userMessages.filter((m) => Boolean(m.mediaUrl)).length;
          const isViewedBlocked = blockedUsers.includes(viewed.name);
          const handleSlug = `@${viewed.name.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'member'}`;

          return (
            <div
              className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
              onClick={() => setSelectedProfileUser(null)}
              role="dialog"
              aria-modal="true"
              aria-label={`${viewed.name} Profile`}
            >
              <div
                className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl bg-white dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-700/80 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Top Header Banner */}
                <div className="relative px-5 pt-5 pb-4 border-b border-emerald-200 dark:border-emerald-800 bg-gradient-to-r from-emerald-50 via-white to-amber-50/70 dark:from-emerald-900/90 dark:via-emerald-950 dark:to-emerald-900/70">
                  <button
                    type="button"
                    onClick={() => setSelectedProfileUser(null)}
                    className="absolute top-3.5 right-3.5 p-1.5 rounded-xl bg-white/90 dark:bg-emerald-900 border border-emerald-200 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-800 transition"
                    aria-label="Close profile"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  <div className="flex items-start gap-4 pr-8">
                    {(() => {
                      const modalAvatar = getUserAvatar(viewed);
                      const modalCustom = isCustomAvatar(modalAvatar);
                      return (
                        <button
                          type="button"
                          onClick={() =>
                            setZoomedImage({
                              src: modalAvatar,
                              caption: `${viewed.name} (${viewed.role === 'admin' ? 'Admin' : 'Active Member'})`
                            })
                          }
                          className={`relative ${
                            modalCustom ? 'w-24 h-24' : 'w-20 h-28'
                          } rounded-2xl bg-emerald-50 dark:bg-emerald-900 border-2 border-emerald-500/80 dark:border-emerald-400/80 p-1 overflow-hidden shadow-md shrink-0 cursor-zoom-in group`}
                          title="Tap to zoom avatar"
                        >
                          <img
                            src={modalAvatar}
                            alt={viewed.name}
                            className={`w-full h-full rounded-xl group-hover:scale-105 transition ${
                              modalCustom ? 'object-cover' : 'object-contain'
                            }`}
                          />
                          <span
                            className="absolute bottom-1.5 right-1.5 w-3 h-3 bg-emerald-400 border-2 border-white dark:border-emerald-950 rounded-full"
                            title="Online"
                          ></span>
                        </button>
                      );
                    })()}

                    <div className="min-w-0 flex-1 space-y-1.5 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base sm:text-lg font-black text-emerald-950 dark:text-white truncate">
                          {viewed.name}
                        </h3>
                        {(() => {
                          const sub = getUserSubscriptionInfo({ id: viewed.id, name: viewed.name });
                          return sub.isSubscribed ? (
                            <SubscriptionCrownBadge plan={sub.plan} size="sm" showLabel />
                          ) : null;
                        })()}
                        {viewed.isSelf && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 dark:bg-emerald-800 text-emerald-800 dark:text-emerald-200">
                            You
                          </span>
                        )}
                      </div>

                      <div className="text-[11px] font-mono text-emerald-700 dark:text-emerald-300 truncate">
                        {handleSlug}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                            viewed.role === 'admin'
                              ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300/70 dark:border-amber-500/40'
                              : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-300/70 dark:border-emerald-500/40'
                          }`}
                        >
                          <ShieldCheck className="w-3 h-3" />
                          {viewed.role === 'admin' ? 'Admin' : 'Active Member'}
                        </span>
                        {isAdmin && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200 border border-emerald-300/70 dark:border-emerald-700">
                            <Globe className="w-3 h-3" />
                            {getNewsfeedLabel(viewed.newsfeed)}
                          </span>
                        )}
                        {isViewedBlocked && !viewed.isSelf && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-rose-100 dark:bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-600/50">
                            Blocked
                          </span>
                        )}
                      </div>

                      {isAdmin && viewed.id && (
                        <div className="pt-1 flex flex-wrap items-center gap-2">
                          <span className="text-[10px] font-bold text-emerald-800 dark:text-emerald-200">
                            Assign Newsfeed (Admin):
                          </span>
                          <select
                            value={viewed.newsfeed || 'feed_a'}
                            onChange={(e) => {
                              const nextNf = e.target.value as SelectableNewsfeed;
                              handleUpdateUserNewsfeed(viewed.id!, nextNf);
                            }}
                            className="px-2 py-1 rounded-lg bg-white dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-[11px] font-bold text-emerald-950 dark:text-white"
                          >
                            <option value="feed_a">{newsfeedConfig.feedATitle}</option>
                            <option value="feed_b">{newsfeedConfig.feedBTitle}</option>
                            <option value="feed_c">{newsfeedConfig.feedCTitle}</option>
                            <option value="feed_bc">B &amp; C ({newsfeedConfig.feedBTitle} &amp; {newsfeedConfig.feedCTitle})</option>
                          </select>
                        </div>
                      )}

                      <div className="pt-1 space-y-1 text-[11px] text-emerald-800 dark:text-emerald-200">
                        {viewed.phone && (
                          <div className="flex items-center gap-1.5">
                            <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span className="font-mono">{viewed.phone}</span>
                          </div>
                        )}
                        <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span>Last Active: {viewed.loginDate || 'Active recently'}</span>
                        </div>
                        {viewed.id && isProfileNoteActive(profileNotes[viewed.id]) && (
                          <div className="mt-1.5 p-2.5 rounded-xl bg-amber-100/90 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-500/40 text-xs font-bold text-amber-950 dark:text-amber-100 flex items-center justify-between gap-2">
                            <span>
                              {profileNotes[viewed.id].emoji || '💬'} {profileNotes[viewed.id].text}
                            </span>
                            <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 shrink-0">
                              {formatNoteTimeLeft(profileNotes[viewed.id].expiresAt)}
                            </span>
                          </div>
                        )}
                        {viewed.isSelf && (
                          <div className="pt-1.5 space-y-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isUpdatingAvatar}
                                onClick={() => profileAvatarInputRef.current?.click()}
                                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-400 dark:hover:bg-emerald-300 text-white dark:text-slate-950 text-[11px] font-bold inline-flex items-center gap-1.5 shadow-sm transition disabled:opacity-60"
                              >
                                {isUpdatingAvatar ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Camera className="w-3 h-3" />
                                )}
                                <span>
                                  {isUpdatingAvatar
                                    ? 'Saving...'
                                    : isCustomAvatar(getUserAvatar(viewed))
                                    ? 'Change Profile Pic'
                                    : 'Add Profile Pic'}
                                </span>
                              </button>
                              <button
                                type="button"
                                disabled={isUpdatingName}
                                onClick={() => (isEditingName ? cancelNameEditor() : openNameEditor())}
                                className="px-3 py-1.5 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-emerald-900 text-emerald-900 dark:text-emerald-100 hover:bg-emerald-100 dark:hover:bg-emerald-800 text-[11px] font-bold inline-flex items-center gap-1.5 transition disabled:opacity-60"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>{isEditingName ? 'Cancel' : 'Change Name'}</span>
                              </button>
                            </div>

                            {isEditingName && (
                              <form
                                onSubmit={handleSaveProfileName}
                                className="p-2.5 rounded-xl bg-white/95 dark:bg-emerald-900/90 border border-emerald-300 dark:border-emerald-700 space-y-2"
                              >
                                {nameEditError && (
                                  <div
                                    role="alert"
                                    className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950 border border-rose-300 dark:border-rose-700 text-[10px] text-rose-700 dark:text-rose-200"
                                  >
                                    {nameEditError}
                                  </div>
                                )}
                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="text"
                                    required
                                    minLength={2}
                                    maxLength={60}
                                    value={nameDraft}
                                    onChange={(e) => setNameDraft(e.target.value)}
                                    placeholder="New display name..."
                                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-xs text-emerald-950 dark:text-white focus:outline-none focus:border-emerald-500"
                                  />
                                  <button
                                    type="submit"
                                    disabled={isUpdatingName || nameDraft.trim().length < 2}
                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-400 dark:hover:bg-emerald-300 text-white dark:text-slate-950 text-[11px] font-bold shrink-0 disabled:opacity-50"
                                  >
                                    {isUpdatingName ? 'Saving...' : 'Save'}
                                  </button>
                                </div>
                              </form>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Activity Stats Strip */}
                <div className="grid grid-cols-3 divide-x divide-emerald-200 dark:divide-emerald-800 border-b border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-900/40">
                  <div className="py-3 px-2 text-center">
                    <div className="text-base font-black text-emerald-950 dark:text-white font-mono">
                      {userPosts.length}
                    </div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                      Posts
                    </div>
                  </div>
                  <div className="py-3 px-2 text-center">
                    <div className="text-base font-black text-emerald-950 dark:text-white font-mono">
                      {mediaCount}
                    </div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                      Media
                    </div>
                  </div>
                  <div className="py-3 px-2 text-center">
                    <div className="text-base font-black text-emerald-950 dark:text-white font-mono">
                      {userMessages.length}
                    </div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                      Messages
                    </div>
                  </div>
                </div>

                {/* Direct Actions */}
                <div className="p-4 border-b border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center gap-2">
                  {viewed.isSelf ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedProfileUser(null);
                        setActiveTab('profile');
                      }}
                      className="flex-1 min-h-[38px] px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-sm transition"
                    >
                      <User className="w-4 h-4" /> Open Full Profile & Settings
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleMessageUser(viewed.name)}
                        className="flex-1 min-h-[38px] px-4 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-sm transition"
                      >
                        <MessageSquare className="w-4 h-4" /> Message
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedProfileUser(null);
                          setActiveChat(viewed.name);
                          setActiveTab('messages');
                          void startVideoCall(viewed.name);
                        }}
                        className="min-h-[38px] px-3.5 py-2 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5 shadow-sm transition"
                      >
                        <PhoneCall className="w-3.5 h-3.5" /> Video Call
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleBlockUser(viewed.name)}
                        className={`min-h-[38px] px-3.5 py-2 rounded-xl font-bold text-xs inline-flex items-center justify-center gap-1.5 transition ${
                          isViewedBlocked
                            ? 'bg-rose-600 hover:bg-rose-700 text-white'
                            : 'bg-rose-50 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200 hover:bg-rose-100 dark:hover:bg-rose-900'
                        }`}
                      >
                        <Ban className="w-3.5 h-3.5" />
                        {isViewedBlocked ? 'Unblock' : 'Block'}
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedProfileUser(null);
                            setActiveTab('admin_approvals');
                          }}
                          className="min-h-[38px] px-3.5 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-300 dark:border-indigo-700 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" /> Accounts
                        </button>
                      )}
                    </>
                  )}
                </div>

                {/* Recent Posts by This User */}
                <div className="p-4 space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Recent Posts ({userPosts.length})
                  </div>
                  {userPosts.length === 0 ? (
                    <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-900/40 border border-emerald-200/80 dark:border-emerald-800 text-center text-xs text-emerald-700 dark:text-emerald-300">
                      No posts shared by {viewed.name} yet.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {userPosts.slice(0, 4).map((post) => (
                        <div
                          key={post.id}
                          className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800 space-y-2"
                        >
                          <div className="flex items-center justify-between text-[10px] text-emerald-700 dark:text-emerald-300">
                            <span className="font-bold">{post.author.name}</span>
                            <span>{post.timestamp}</span>
                          </div>
                          {post.content && (
                            <p className="text-xs text-emerald-950 dark:text-slate-100 break-words">
                              {post.content}
                            </p>
                          )}
                          {post.mediaUrl && post.mediaType === 'image' && (
                            <button
                              type="button"
                              onClick={() =>
                                setZoomedImage({
                                  src: post.mediaUrl!,
                                  caption: post.content || `${post.author.name} • ${post.timestamp}`
                                })
                              }
                              className="block w-full rounded-lg overflow-hidden bg-white dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 cursor-zoom-in"
                              title="Tap to zoom"
                            >
                              <img
                                src={post.mediaUrl}
                                alt={post.content || 'Post image'}
                                className="max-h-44 w-full object-contain"
                              />
                            </button>
                          )}
                          {post.mediaUrl && post.mediaType === 'video' && (
                            <ChatVideoPlayer src={post.mediaUrl} title={post.author.name} subtitle={post.timestamp} compact />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

      {/* APP ICON EMOJI LINK & SHARE MODAL */}
      {isAppIconShareModalOpen && (() => {
        const currentCode = activeEmojiLink?.emojiCode || '🔐🟢💬✨🚀';
        const currentTitle = activeEmojiLink?.title || 'Choy Chat Live App';
        const currentTarget = activeEmojiLink?.targetUrl || window.location.origin;
        const currentIcon = activeEmojiLink?.iconUrl || DEFAULT_AVATAR;
        const shareUrl = buildEmojiShareUrl(currentCode);

        return (
          <div
            className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setIsAppIconShareModalOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="App Icon Emoji Link Share"
          >
            <div
              className="w-full max-w-sm rounded-3xl bg-white dark:bg-emerald-950 border-2 border-amber-400/70 p-5 shadow-2xl space-y-4 text-center"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-black uppercase tracking-wider text-emerald-900 dark:text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500 dark:text-amber-300" />
                  <span>App Icon Emoji Link</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAppIconShareModalOpen(false)}
                  className="p-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-900 text-emerald-900 dark:text-white hover:bg-emerald-200 dark:hover:bg-emerald-800"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative inline-block mx-auto">
                <div className="w-28 h-36 rounded-2xl overflow-hidden border-2 border-emerald-400 bg-emerald-900 p-1 shadow-xl mx-auto">
                  <img src={currentIcon} alt="App Icon" className="w-full h-full object-contain rounded-xl" />
                </div>
                <div className="-mt-4 relative z-10 inline-flex items-center justify-center px-3.5 py-1 rounded-full bg-emerald-950 border-2 border-amber-400 text-base tracking-widest shadow-lg">
                  {currentCode}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-sm font-black text-emerald-950 dark:text-white">{currentTitle}</div>
                <div className="text-[10px] font-mono text-emerald-700 dark:text-emerald-300 truncate">{currentTarget}</div>
                <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-900/70 border border-emerald-200 dark:border-emerald-700 text-[10px] font-mono text-emerald-900 dark:text-cyan-300 break-all">
                  {shareUrl}
                </div>
              </div>

              {appIconShareNotice && (
                <div className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-[11px] font-bold text-emerald-900 dark:text-emerald-200">
                  {appIconShareNotice}
                </div>
              )}

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={async () => {
                    const result = await shareEmojiLinkWithAppImage({
                      emojiCode: currentCode,
                      title: currentTitle,
                      targetUrl: currentTarget,
                      iconUrl: currentIcon,
                    });
                    setAppIconShareNotice(
                      result.method === 'clipboard'
                        ? 'Emoji link & preview URL copied!'
                        : 'Shared App Icon Image & Emoji Link!'
                    );
                    setTimeout(() => setAppIconShareNotice(''), 3500);
                  }}
                  className="w-full py-2.5 px-4 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-2 shadow transition"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Share Link with App Image</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(`${currentCode} ${shareUrl}`).catch(() => {});
                      setAppIconShareNotice('Copied Emoji Link!');
                      setTimeout(() => setAppIconShareNotice(''), 2500);
                    }}
                    className="py-2 px-3 rounded-xl bg-emerald-100 dark:bg-emerald-900 border border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-white font-bold text-[11px] inline-flex items-center justify-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" /> Copy Link
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const file = await renderAppIconWithEmojiFile(currentIcon, currentCode, currentTitle);
                      if (!file) return;
                      const url = URL.createObjectURL(file);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = file.name;
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                      URL.revokeObjectURL(url);
                    }}
                    className="py-2 px-3 rounded-xl bg-emerald-100 dark:bg-emerald-900 border border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-white font-bold text-[11px] inline-flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" /> Save Icon
                  </button>
                </div>

                <a
                  href={shareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 px-4 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1.5 transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Open Live Website
                </a>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsAppIconShareModalOpen(false);
                      setActiveTab('admin_security');
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-indigo-600/90 hover:bg-indigo-600 text-white font-bold text-[11px] inline-flex items-center justify-center gap-1.5 transition"
                  >
                    <Key className="w-3.5 h-3.5" /> Edit / Save in Security Studio
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* LEFT SLIDE-OUT DUAL-THEME ARCHITECTURAL SLATE / OBSIDIAN SAPPHIRE DRAWER */}
      {isMenuDrawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-slate-950/75 backdrop-blur-xs flex justify-start"
          onClick={() => setIsMenuDrawerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Navigation Menu"
        >
          <aside
            className="w-[86%] max-w-[336px] h-full bg-gradient-to-b from-[#F4F7FC] via-[#EDF2FA] to-[#E5ECF7] dark:from-[#090F22] dark:via-[#0D1630] dark:to-[#070C1B] text-slate-900 dark:text-slate-100 border-r border-slate-300/90 dark:border-[#1E2F59] shadow-2xl flex flex-col overflow-hidden transition-colors"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Brand Header matching Dual-Theme Sidebar */}
            <div className="px-4 py-4 border-b border-slate-200/90 dark:border-[#1E2F59] bg-white/85 dark:bg-[#0B1229]/85 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setIsMenuDrawerOpen(false);
                    setIsAppIconShareModalOpen(true);
                  }}
                  className="w-11 h-11 rounded-xl border-2 border-blue-500/65 dark:border-sky-400/60 bg-gradient-to-b from-[#172852] to-[#0B132B] p-0.5 shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_10px_rgba(15,23,42,0.25)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_4px_10px_rgba(2,6,23,0.5)] overflow-hidden"
                  title="Open App Icon Emoji Link"
                >
                  <img
                    src={activeEmojiLink?.iconUrl || DEFAULT_AVATAR}
                    alt="Choy Chat"
                    className="w-full h-full object-contain rounded-lg"
                  />
                </button>
                <div className="min-w-0">
                  <div className="text-[18px] font-extrabold text-slate-950 dark:text-white leading-tight tracking-tight truncate">
                    Choy Chat
                  </div>
                  <div className="text-xs italic text-[#1D4ED8] dark:text-sky-300 truncate mt-0.5">
                    All What You Want
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsMenuDrawerOpen(false)}
                className="p-2 rounded-xl text-slate-600 hover:text-slate-950 hover:bg-slate-200/70 dark:text-white/85 dark:hover:text-white dark:hover:bg-[#192852] border border-transparent hover:border-slate-300 dark:hover:border-[#2C4278] transition shrink-0"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Drawer Body */}
            <div className="flex-1 overflow-y-auto overscroll-y-contain px-3.5 py-4 space-y-4">
              {/* Dual-Theme User / Admin Profile Card */}
              <button
                type="button"
                onClick={() => {
                  setActiveTab('profile');
                  setIsMenuDrawerOpen(false);
                }}
                className="w-full rounded-2xl bg-gradient-to-br from-white to-[#EEF3FB] hover:from-white hover:to-[#E2ECFA] dark:from-[#16244A] dark:to-[#0D1631] dark:hover:from-[#1B2D5C] dark:hover:to-[#111E42] border border-slate-200/95 dark:border-[#2A4075] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_2px_8px_rgba(15,23,42,0.06)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_4px_12px_rgba(2,6,23,0.45)] p-4 text-left transition space-y-3"
              >
                <div className="flex items-center gap-3.5">
                  {isCustomAvatar(getUserAvatar(currentUser)) ? (
                    <img
                      src={getUserAvatar(currentUser)}
                      alt={currentUser.name}
                      className="w-12 h-12 rounded-full object-cover bg-slate-900 shrink-0 border-2 border-blue-500/50 dark:border-sky-400/55 shadow-md"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#3B82F6] to-[#1D4ED8] text-white font-extrabold text-lg flex items-center justify-center shrink-0 border border-blue-300/70 dark:border-sky-300/60 shadow-md">
                      {(currentUser.name || 'U').trim().charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[16px] font-bold text-slate-950 dark:text-white truncate leading-tight">
                        {currentUser.name}
                      </span>
                      {isSubscriptionActive(userDashboardData) && (
                        <SubscriptionCrownBadge plan={userDashboardData.subscriptionPlan} size="sm" />
                      )}
                    </div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-sky-300 mt-0.5">
                      {isAdmin ? 'ADMIN' : 'CUSTOMER'}
                    </div>
                  </div>
                </div>
                <div className="space-y-1.5 text-[13px] text-slate-700 dark:text-slate-200">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <User className="w-4 h-4 text-[#1D4ED8] dark:text-sky-300 shrink-0" />
                    <span className="truncate font-medium">
                      {currentUser.id}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Phone className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span className="truncate font-mono text-[12.5px]">
                      {currentUser.phone || 'No contact number'}
                    </span>
                  </div>
                </div>
              </button>

              {/* Single-Column Primary Navigation */}
              <nav className="flex flex-col gap-1.5">
                {(
                  [
                    { id: 'feed', label: 'Newsfeed', iconId: 'feed' },
                    { id: 'saved', label: 'Saved', iconId: 'saved' },
                    { id: 'messages', label: 'Message', iconId: 'messages' },
                    { id: 'groupchat', label: 'Groupchat', iconId: 'groupchat' },
                    { id: 'marketplace', label: 'Food Store & Marketplace', iconId: 'marketplace' },
                    { id: 'business_invoices', label: 'Business Invoices', iconId: 'wallet' },
                    { id: 'payment_terminal', label: 'Payment Terminal', iconId: 'payment_terminal' },
                    { id: 'choy_wallet', label: 'Choy Coins', iconId: 'choy_wallet' },
                    { id: 'choy_store', label: 'CHOY STORE', iconId: 'choy_store' },
                    { id: 'achievements', label: 'Achievement', iconId: 'achievements' },
                    { id: 'choy_pro', label: 'Choy Pro', iconId: 'choy_pro' },
                    { id: 'subscription', label: 'Subscription', iconId: 'subscription' },
                    { id: 'wallet', label: 'Choy Wallet', iconId: 'wallet' },
                    { id: 'invest', label: 'Invest', iconId: 'invest' },
                    { id: 'loan', label: 'Loan', iconId: 'loan' },
                    { id: 'acknowledgment', label: 'Acknowledgement', iconId: 'acknowledgment' },
                    { id: 'profile', label: 'Profile & PIN', iconId: 'profile' },
                    { id: 'user_created_name', label: 'Created Name', iconId: 'user_created_name' },
                    { id: 'games', label: 'Games & Entertainment', iconId: 'games' },
                    { id: 'employee_dtr', label: 'Employee DTR', iconId: 'employee_dtr' },
                    { id: 'rules', label: 'Rules and regulations', iconId: 'rules' },
                    { id: 'diary', label: 'User Diary', iconId: 'diary' },
                  ] as const
                ).map((item) => {
                  const isActive =
                    item.id === 'payment_terminal'
                      ? activeTab === 'payment_terminal' && paymentTerminalView !== 'admin'
                      : item.id === 'invest'
                      ? activeTab === 'invest' && investView !== 'admin'
                      : item.id === 'loan'
                      ? activeTab === 'loan' && loanView !== 'admin'
                      : item.id === 'choy_store'
                      ? activeTab === 'choy_store' && choyStoreView !== 'admin'
                      : activeTab === item.id;
                  return (
                    <button
                      key={`mobile-nav-${item.id}`}
                      type="button"
                      onClick={() => {
                        if (item.id === 'payment_terminal') {
                          setPaymentTerminalView('terminal');
                        }
                        if (item.id === 'invest') {
                          setInvestView('dashboard');
                        }
                        if (item.id === 'loan') {
                          setLoanView('dashboard');
                        }
                        if (item.id === 'choy_store') {
                          setChoyStoreView('store');
                        }
                        setActiveTab(item.id);
                        setIsMenuDrawerOpen(false);
                      }}
                      className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-[13.5px] text-left transition-all duration-150 whitespace-nowrap active:translate-y-[0.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                        isActive
                          ? 'bg-gradient-to-b from-[#2563EB] via-[#1D4ED8] to-[#1E40AF] dark:from-[#3B82F6] dark:via-[#2563EB] dark:to-[#1D4ED8] text-white font-bold border border-blue-400/70 dark:border-sky-300/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_6px_14px_rgba(29,78,216,0.32)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.38),0_6px_14px_rgba(37,99,235,0.42)]'
                          : 'bg-gradient-to-b from-white via-[#FAFBFD] to-[#EEF3FA] hover:from-white hover:to-[#E2ECFA] text-slate-800 hover:text-slate-950 border border-slate-200/95 hover:border-blue-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_2px_4px_rgba(15,23,42,0.06)] dark:from-[#162344]/95 dark:via-[#121D3B]/95 dark:to-[#0C152C]/95 dark:hover:from-[#1F315E] dark:hover:to-[#142247] dark:text-slate-100 dark:hover:text-white dark:border-[#243866]/90 dark:hover:border-sky-400/55 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_2px_6px_rgba(2,6,23,0.45)] font-medium'
                      }`}
                    >
                      <SidebarRealisticIcon id={item.iconId} active={isActive} size="md" />
                      <span className="truncate flex-1">{item.label}</span>
                      {(item.id === 'invest' || item.id === 'loan' || item.id === 'games' || item.id === 'employee_dtr') && (
                        <span title="Subscription Exclusive (VIP)" className="shrink-0 inline-flex">
                          <Crown
                            className={`w-4 h-4 ${
                              isActive ? 'text-amber-200' : 'text-amber-500 dark:text-amber-400'
                            }`}
                          />
                        </span>
                      )}
                      {item.id === 'achievements' && unclaimedAchievementsCount > 0 && (
                        <span
                          className={`text-xs font-mono font-bold tabular-nums shrink-0 ${
                            isActive ? 'text-white/95' : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {unclaimedAchievementsCount}
                        </span>
                      )}
                      {item.id === 'saved' && (userDashboardData.bookmarkedPostIds?.length || 0) > 0 && (
                        <span
                          className={`text-xs font-mono font-bold tabular-nums shrink-0 ${
                            isActive ? 'text-white/90' : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {userDashboardData.bookmarkedPostIds?.length}
                        </span>
                      )}
                      {(item.id === 'wallet' || item.id === 'choy_wallet') &&
                        userDashboardData.walletPinLockEnabled !== false &&
                        !isWalletUnlocked && (
                          <Lock
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isActive ? 'text-white/85' : 'text-slate-400 dark:text-slate-400'
                            }`}
                          />
                        )}
                      {isTabFeatureDisabled(item.id) && (
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider shrink-0 ${
                            isActive
                              ? 'bg-white/25 text-white'
                              : isAdmin
                              ? 'bg-rose-600 text-white'
                              : 'bg-amber-400 text-slate-950'
                          }`}
                        >
                          {isAdmin ? 'OFF' : 'Soon'}
                        </span>
                      )}
                    </button>
                  );
                })}

                {(isAdmin || isActiveAgent) && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('agent_desk');
                      setIsMenuDrawerOpen(false);
                    }}
                    className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-[13.5px] text-left transition-all duration-150 whitespace-nowrap active:translate-y-[0.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                      activeTab === 'agent_desk'
                        ? 'bg-gradient-to-b from-[#2563EB] via-[#1D4ED8] to-[#1E40AF] dark:from-[#3B82F6] dark:via-[#2563EB] dark:to-[#1D4ED8] text-white font-bold border border-blue-400/70 dark:border-sky-300/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_6px_14px_rgba(29,78,216,0.32)]'
                        : 'bg-gradient-to-b from-white via-[#FAFBFD] to-[#EEF3FA] hover:from-white hover:to-[#E2ECFA] text-slate-800 hover:text-slate-950 border border-slate-200/95 hover:border-blue-300 dark:from-[#162344]/95 dark:via-[#121D3B]/95 dark:to-[#0C152C]/95 dark:hover:from-[#1F315E] dark:hover:to-[#142247] dark:text-slate-100 dark:hover:text-white dark:border-[#243866]/90 dark:hover:border-sky-400/55 font-medium'
                    }`}
                  >
                    <SidebarRealisticIcon id="admin_approvals" active={activeTab === 'agent_desk'} size="md" />
                    <span className="truncate flex-1">Agent Duty Desk</span>
                  </button>
                )}

                {/* Workspace Section */}
                <div className="border-t border-slate-200/90 dark:border-[#1E2F59] my-2.5 pt-3">
                  <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-[#1D4ED8] dark:text-sky-300/90">
                    Workspace
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {(
                      [
                        { id: 'people', label: 'People', iconId: 'people' },
                        { id: 'videos', label: 'Videos', iconId: 'videos' },
                        { id: 'analytics', label: 'Analytics', iconId: 'analytics' },
                        { id: 'choyai', label: 'Choy AI', iconId: 'choyai' },
                        { id: 'promo_kit', label: 'Promo Ad Kit', iconId: 'achievements' },
                        { id: 'github', label: 'GitHub Intelligence', iconId: 'github' },
                      ] as const
                    ).map((item) => {
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setActiveTab(item.id);
                            setIsMenuDrawerOpen(false);
                          }}
                          className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-[13.5px] text-left transition-all duration-150 whitespace-nowrap active:translate-y-[0.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                            isActive
                              ? 'bg-gradient-to-b from-[#2563EB] via-[#1D4ED8] to-[#1E40AF] dark:from-[#3B82F6] dark:via-[#2563EB] dark:to-[#1D4ED8] text-white font-bold border border-blue-400/70 dark:border-sky-300/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_6px_14px_rgba(29,78,216,0.32)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.38),0_6px_14px_rgba(37,99,235,0.42)]'
                              : 'bg-gradient-to-b from-white via-[#FAFBFD] to-[#EEF3FA] hover:from-white hover:to-[#E2ECFA] text-slate-800 hover:text-slate-950 border border-slate-200/95 hover:border-blue-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_2px_4px_rgba(15,23,42,0.06)] dark:from-[#162344]/95 dark:via-[#121D3B]/95 dark:to-[#0C152C]/95 dark:hover:from-[#1F315E] dark:hover:to-[#142247] dark:text-slate-100 dark:hover:text-white dark:border-[#243866]/90 dark:hover:border-sky-400/55 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_2px_6px_rgba(2,6,23,0.45)] font-medium'
                          }`}
                        >
                          <SidebarRealisticIcon id={item.iconId} active={isActive} size="md" />
                          <span className="truncate flex-1">{item.label}</span>
                          {isTabFeatureDisabled(item.id) && (
                            <span
                              className={`px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider shrink-0 ${
                                isActive
                                  ? 'bg-white/25 text-white'
                                  : isAdmin
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-amber-400 text-slate-950'
                              }`}
                            >
                              {isAdmin ? 'OFF' : 'Soon'}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Admin Panel Section */}
                {isAdmin && (
                  <div className="border-t border-slate-200/90 dark:border-[#1E2F59] my-2.5 pt-3">
                    <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-widest text-amber-700 dark:text-amber-300/95">
                      Admin Panel
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {(
                        [
                          {
                            key: 'admin_dashboard',
                            label: 'Admin Dashboard & Choy Bank',
                            iconId: 'admin_dashboard' as SidebarIconId,
                            isActive: activeTab === 'admin_dashboard',
                            onClick: () => {
                              setActiveTab('admin_dashboard');
                              setIsMenuDrawerOpen(false);
                            },
                          },
                          {
                            key: 'admin_security',
                            label: 'Security Studio',
                            iconId: 'admin_security' as SidebarIconId,
                            isActive: activeTab === 'admin_security',
                            onClick: () => {
                              setActiveTab('admin_security');
                              setIsMenuDrawerOpen(false);
                            },
                          },
                          {
                            key: 'admin_agents',
                            label: 'Set Up: Create Agent',
                            iconId: 'admin_approvals' as SidebarIconId,
                            isActive: activeTab === 'admin_agents',
                            onClick: () => {
                              setActiveTab('admin_agents');
                              setIsMenuDrawerOpen(false);
                            },
                          },
                          {
                            key: 'admin_csv_diary',
                            label: 'Admin CSV Diary',
                            iconId: 'diary' as SidebarIconId,
                            isActive: activeTab === 'admin_csv_diary',
                            onClick: () => {
                              setActiveTab('admin_csv_diary');
                              setIsMenuDrawerOpen(false);
                            },
                          },
                          {
                            key: 'admin_feature_toggles',
                            label: 'Set Up: Enable / Disable',
                            iconId: 'admin_feature_toggles' as SidebarIconId,
                            isActive: activeTab === 'admin_choy_setup' && adminChoySetupTab === 'feature_toggles',
                            onClick: () => {
                              setAdminChoySetupTab('feature_toggles');
                              setActiveTab('admin_choy_setup');
                              setIsMenuDrawerOpen(false);
                            },
                          },
                          {
                            key: 'admin_choy_pro',
                            label: 'Set Up: Choy Pro Sub',
                            iconId: 'admin_choy_pro' as SidebarIconId,
                            isActive: activeTab === 'admin_choy_setup' && adminChoySetupTab === 'choy_pro',
                            onClick: () => {
                              setAdminChoySetupTab('choy_pro');
                              setActiveTab('admin_choy_setup');
                              setIsMenuDrawerOpen(false);
                            },
                          },
                          {
                            key: 'admin_choy_promo',
                            label: 'Set Up: Choy Promo',
                            iconId: 'admin_choy_promo' as SidebarIconId,
                            isActive: activeTab === 'admin_choy_setup' && adminChoySetupTab === 'choy_promo',
                            onClick: () => {
                              setAdminChoySetupTab('choy_promo');
                              setActiveTab('admin_choy_setup');
                              setIsMenuDrawerOpen(false);
                            },
                          },
                          {
                            key: 'admin_choy_wallet',
                            label: 'Set Up: Choy Coins & Wallet',
                            iconId: 'admin_choy_wallet' as SidebarIconId,
                            isActive: activeTab === 'admin_choy_setup' && adminChoySetupTab === 'choy_wallet',
                            onClick: () => {
                              setAdminChoySetupTab('choy_wallet');
                              setActiveTab('admin_choy_setup');
                              setIsMenuDrawerOpen(false);
                            },
                          },
                          {
                            key: 'admin_choy_store',
                            label: 'Set Up: CHOY STORE',
                            iconId: 'admin_choy_store' as SidebarIconId,
                            isActive: activeTab === 'choy_store' && choyStoreView === 'admin',
                            onClick: () => {
                              setChoyStoreView('admin');
                              setActiveTab('choy_store');
                              setIsMenuDrawerOpen(false);
                            },
                          },
                          {
                            key: 'admin_payment_terminal',
                            label: 'Set Up: Payment Terminal',
                            iconId: 'admin_payment_terminal' as SidebarIconId,
                            isActive: activeTab === 'payment_terminal' && paymentTerminalView === 'admin',
                            onClick: () => {
                              setPaymentTerminalView('admin');
                              setActiveTab('payment_terminal');
                              setIsMenuDrawerOpen(false);
                            },
                          },
                          {
                            key: 'admin_invest',
                            label: 'Set Up: Invest',
                            iconId: 'admin_invest' as SidebarIconId,
                            isActive: activeTab === 'invest' && investView === 'admin',
                            onClick: () => {
                              setInvestView('admin');
                              setActiveTab('invest');
                              setIsMenuDrawerOpen(false);
                            },
                          },
                          {
                            key: 'admin_loan',
                            label: 'Set Up: Loan',
                            iconId: 'admin_loan' as SidebarIconId,
                            isActive: activeTab === 'loan' && loanView === 'admin',
                            onClick: () => {
                              setLoanView('admin');
                              setActiveTab('loan');
                              setIsMenuDrawerOpen(false);
                            },
                          },
                          {
                            key: 'ledger',
                            label: 'Milestone',
                            iconId: 'ledger' as SidebarIconId,
                            isActive: activeTab === 'ledger',
                            onClick: () => {
                              setActiveTab('ledger');
                              setIsMenuDrawerOpen(false);
                            },
                          },
                          {
                            key: 'admin_knowledge',
                            label: 'AI Brain',
                            iconId: 'admin_knowledge' as SidebarIconId,
                            isActive: activeTab === 'admin_knowledge',
                            onClick: () => {
                              setActiveTab('admin_knowledge');
                              setIsMenuDrawerOpen(false);
                            },
                          },
                          {
                            key: 'admin_prices',
                            label: 'Unit Prices',
                            iconId: 'admin_prices' as SidebarIconId,
                            isActive: activeTab === 'admin_prices',
                            onClick: () => {
                              setActiveTab('admin_prices');
                              setIsMenuDrawerOpen(false);
                            },
                          },
                          {
                            key: 'admin_newsfeeds',
                            label: 'Newsfeed Setup',
                            iconId: 'admin_newsfeeds' as SidebarIconId,
                            isActive: activeTab === 'admin_newsfeeds',
                            onClick: () => {
                              setActiveTab('admin_newsfeeds');
                              setIsMenuDrawerOpen(false);
                            },
                          },
                          {
                            key: 'admin_approvals',
                            label: 'User Accounts',
                            iconId: 'admin_approvals' as SidebarIconId,
                            isActive: activeTab === 'admin_approvals',
                            onClick: () => {
                              setActiveTab('admin_approvals');
                              setIsMenuDrawerOpen(false);
                            },
                          },
                        ]
                      ).map((item) => (
                        <button
                          key={item.key}
                          type="button"
                          onClick={item.onClick}
                          className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-[13.5px] text-left transition-all duration-150 whitespace-nowrap active:translate-y-[0.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                            item.isActive
                              ? 'bg-gradient-to-b from-[#2563EB] via-[#1D4ED8] to-[#1E40AF] dark:from-[#3B82F6] dark:via-[#2563EB] dark:to-[#1D4ED8] text-white font-bold border border-blue-400/70 dark:border-sky-300/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_6px_14px_rgba(29,78,216,0.32)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.38),0_6px_14px_rgba(37,99,235,0.42)]'
                              : 'bg-gradient-to-b from-white via-[#FAFBFD] to-[#EEF3FA] hover:from-white hover:to-[#E2ECFA] text-slate-800 hover:text-slate-950 border border-slate-200/95 hover:border-blue-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_2px_4px_rgba(15,23,42,0.06)] dark:from-[#162344]/95 dark:via-[#121D3B]/95 dark:to-[#0C152C]/95 dark:hover:from-[#1F315E] dark:hover:to-[#142247] dark:text-slate-100 dark:hover:text-white dark:border-[#243866]/90 dark:hover:border-sky-400/55 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_2px_6px_rgba(2,6,23,0.45)] font-medium'
                          }`}
                        >
                          <SidebarRealisticIcon id={item.iconId} active={item.isActive} size="md" />
                          <span className="truncate">{item.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </nav>

              {/* Collapsible Settings, Appearance & Device Controls */}
              <div className="border-t border-slate-200/90 dark:border-[#1E2F59] pt-3">
                <button
                  type="button"
                  onClick={() => setIsDrawerSettingsOpen((prev) => !prev)}
                  className="w-full px-3.5 py-3 rounded-xl bg-gradient-to-b from-white to-[#EEF3FA] hover:from-white hover:to-[#E2ECFA] dark:from-[#162344] dark:to-[#0E1832] dark:hover:from-[#1F315E] dark:hover:to-[#142247] border border-slate-200/95 dark:border-[#273C6E] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] flex items-center justify-between gap-2 text-[13.5px] font-semibold text-slate-900 dark:text-white transition"
                >
                  <span className="flex items-center gap-3 truncate">
                    <Palette className="w-4 h-4 text-[#1D4ED8] dark:text-sky-300 shrink-0" />
                    <span className="truncate">Settings &amp; Appearance</span>
                  </span>
                  {isDrawerSettingsOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-600 dark:text-sky-200 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-600 dark:text-sky-200 shrink-0" />
                  )}
                </button>

                {isDrawerSettingsOpen && (
                  <div className="mt-3 space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('profile');
                          setIsMenuDrawerOpen(false);
                        }}
                        className="px-3 py-2.5 rounded-xl bg-white dark:bg-white/[0.08] border border-slate-200 dark:border-white/15 text-slate-800 dark:text-white hover:bg-blue-50 dark:hover:bg-white/15 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
                      >
                        <User className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-sky-300" /> My Profile
                      </button>
                      <button
                        type="button"
                        onClick={handleShareApp}
                        className="px-3 py-2.5 rounded-xl bg-white dark:bg-white/[0.08] border border-slate-200 dark:border-white/15 text-slate-800 dark:text-white hover:bg-blue-50 dark:hover:bg-white/15 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
                      >
                        <Share2 className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-sky-300" /> {shareCopied ? 'Copied!' : 'Share App'}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setIsMenuDrawerOpen(false);
                          setShowProfileNoteModal(true);
                        }}
                        className="px-3 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-300/70 dark:border-amber-500/35 text-amber-900 dark:text-amber-200 hover:bg-amber-100 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
                      >
                        <StickyNote className="w-3.5 h-3.5" /> Profile Note
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsMenuDrawerOpen(false);
                          setShowStarRatingModal(true);
                        }}
                        className="px-3 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black inline-flex items-center justify-center gap-1.5 shadow-xs transition"
                      >
                        <Star className="w-3.5 h-3.5 fill-slate-950" /> {myAppRating ? `${myAppRating.rating}★ Rated` : 'Rate App (5★)'}
                      </button>
                    </div>

                    <div>
                      <PWAInstallButton fullWidth />
                    </div>

                    {/* Background Home-Screen Notifications */}
                    <div className="p-3 rounded-xl bg-white/95 dark:bg-white/[0.07] border border-slate-200 dark:border-white/15 space-y-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {isPushSubscribed ? (
                          <Bell className="w-4 h-4 text-[#1D4ED8] dark:text-sky-400 shrink-0" />
                        ) : (
                          <BellOff className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            Background Notifications
                          </div>
                          <div className="text-[10px] text-slate-600 dark:text-white/70">
                            {pushPermission === 'unsupported'
                              ? 'Install PWA on Home Screen to enable'
                              : pushPermission === 'denied'
                              ? 'Blocked in browser site settings'
                              : isPushSubscribed
                              ? 'Active — Home-screen messages & calls ON'
                              : 'Receive alerts even when app is closed'}
                          </div>
                        </div>
                      </div>
                      {pushPermission !== 'unsupported' && (
                        <button
                          type="button"
                          disabled={isSubscribingPush || pushPermission === 'denied'}
                          onClick={() =>
                            isPushSubscribed
                              ? unsubscribeFromBackgroundPush()
                              : subscribeToBackgroundPush(false)
                          }
                          className={`w-full py-2 rounded-lg text-xs font-bold transition disabled:opacity-50 ${
                            isPushSubscribed
                              ? 'bg-slate-100 dark:bg-white/10 border border-slate-300 dark:border-white/20 text-slate-800 dark:text-white hover:bg-slate-200 dark:hover:bg-white/20'
                              : 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-xs'
                          }`}
                        >
                          {isSubscribingPush
                            ? 'Updating...'
                            : isPushSubscribed
                            ? 'Turn Off Background Alerts'
                            : 'Enable Home-Screen Alerts'}
                        </button>
                      )}
                    </div>

                    {/* Chat Headbubble Popup Toggle */}
                    <div className="p-3 rounded-xl bg-white/95 dark:bg-white/[0.07] border border-slate-200 dark:border-white/15 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <MessageSquare className="w-4 h-4 text-[#1D4ED8] dark:text-sky-400 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              Headbubble Popup
                            </div>
                            <div className="text-[10px] text-slate-600 dark:text-white/70">
                              In-app bubble + OS heads-up popup
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const next = !chatHeadBubbleEnabled;
                            setChatHeadBubbleEnabled(next);
                            localStorage.setItem('choychat_chat_head_bubble_v1', String(next));
                            if (!next) {
                              setActiveChatHeadMessage(null);
                            } else if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
                              void subscribeToBackgroundPush(false);
                            }
                            showNotice(next ? 'Chat Head Bubbles Enabled' : 'Chat Head Bubbles Disabled');
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition ${
                            chatHeadBubbleEnabled
                              ? 'bg-[#2563EB] text-white shadow-xs'
                              : 'bg-slate-200 text-slate-700 dark:bg-white/15 dark:text-white/80'
                          }`}
                        >
                          {chatHeadBubbleEnabled ? 'ON' : 'OFF'}
                        </button>
                      </div>
                      {isDocPipSupported && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsMenuDrawerOpen(false);
                            void openFloatingHeadBubbleWindow();
                          }}
                          className="w-full py-2 rounded-lg text-xs font-bold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition shadow-xs"
                        >
                          {isHeadBubblePipOpen ? 'Focus Floating Mini-Window' : 'Pop Out Floating Mini-Window'}
                        </button>
                      )}
                    </div>

                    {/* Message Read Receipts Privacy Toggle */}
                    <div className="p-3 rounded-xl bg-white/95 dark:bg-white/[0.07] border border-slate-200 dark:border-white/15 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          {readReceiptsEnabled ? (
                            <CheckCheck className="w-4 h-4 text-[#1D4ED8] dark:text-sky-400 shrink-0" />
                          ) : (
                            <EyeOff className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              Read Receipts
                            </div>
                            <div className="text-[10px] text-slate-600 dark:text-white/70">
                              {readReceiptsEnabled
                                ? 'Active — Others can see when you read messages'
                                : 'Private — Your Seen status is hidden & not sent'}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={readReceiptsEnabled}
                          disabled={isSavingReadReceipts}
                          onClick={() => void handleToggleReadReceipts()}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition disabled:opacity-60 ${
                            readReceiptsEnabled
                              ? 'bg-[#2563EB] text-white shadow-xs'
                              : 'bg-slate-200 text-slate-700 dark:bg-white/15 dark:text-white/80'
                          }`}
                        >
                          {readReceiptsEnabled ? 'ON' : 'OFF'}
                        </button>
                      </div>
                    </div>

                    {/* Live GPS Location Activation */}
                    <div className="p-3 rounded-xl bg-white/95 dark:bg-white/[0.07] border border-slate-200 dark:border-white/15 space-y-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <MapPin
                          className={`w-4 h-4 shrink-0 ${
                            appPermissions.location === 'granted' ? 'text-[#1D4ED8] dark:text-sky-400' : 'text-amber-600 dark:text-amber-300'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">GPS Location</div>
                          <div className="text-[10px] text-slate-600 dark:text-white/70">
                            {appPermissions.location === 'granted'
                              ? 'Active — Live GPS location is ON'
                              : appPermissions.location === 'denied'
                              ? 'Blocked — Allow Location in browser settings'
                              : 'Turn ON to allow live GPS location in app'}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isRequestingPermissions}
                        onClick={() => {
                          if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
                            showNotice('GPS is not supported on this browser/device.');
                            return;
                          }
                          navigator.geolocation.getCurrentPosition(
                            (pos) => {
                              const coords = {
                                lat: pos.coords.latitude,
                                lng: pos.coords.longitude,
                                accuracy: Math.round(pos.coords.accuracy || 0),
                                speed: pos.coords.speed,
                                heading: pos.coords.heading,
                              };
                              initialGpsRef.current = coords;
                              setAppPermissions((prev) => ({ ...prev, location: 'granted' }));
                              if (authToken) {
                                fetch('/api/choy/gps/ping', {
                                  method: 'POST',
                                  credentials: 'same-origin',
                                  headers: {
                                    'Content-Type': 'application/json',
                                    Authorization: `Bearer ${authToken}`,
                                  },
                                  body: JSON.stringify(coords),
                                }).catch(() => {});
                              }
                              showNotice('GPS Location ON na ug na-sync na!');
                            },
                            (err) => {
                              if (err.code === err.PERMISSION_DENIED) {
                                setAppPermissions((prev) => ({ ...prev, location: 'denied' }));
                                showNotice('Naka-block ang Location sa browser. I-allow sa padlock icon sa address bar ug i-on ang GPS sa cellphone.');
                              } else {
                                showNotice('I-on ang Location/GPS sa imong cellphone settings unya sulayi pag-usab.');
                              }
                            },
                            { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
                          );
                        }}
                        className={`w-full py-2 rounded-lg text-xs font-bold transition disabled:opacity-50 ${
                          appPermissions.location === 'granted'
                            ? 'bg-slate-100 dark:bg-white/10 border border-slate-300 dark:border-white/20 text-slate-800 dark:text-white hover:bg-slate-200 dark:hover:bg-white/20'
                            : 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-xs'
                        }`}
                      >
                        {appPermissions.location === 'granted' ? 'Refresh Live GPS Location' : 'Turn On GPS Location'}
                      </button>
                    </div>

                    {/* Ringtone & Privacy */}
                    <button
                      type="button"
                      onClick={() => {
                        void playSingleRingtoneBurst().then((ok) => {
                          showNotice(ok ? 'Playing video call ringtone!' : 'Tap again or check device volume.');
                        });
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-white/[0.08] border border-slate-200 dark:border-white/15 text-slate-800 dark:text-white hover:bg-blue-50 dark:hover:bg-white/15 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
                    >
                      <PhoneCall className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-sky-400" /> Test Video Call Ringtone
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsMenuDrawerOpen(false);
                        setIsPrivacyModalOpen(true);
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-white/[0.08] border border-slate-200 dark:border-white/15 text-slate-800 dark:text-white hover:bg-blue-50 dark:hover:bg-white/15 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-sky-400" /> Privacy Policy &amp; Acknowledgments
                    </button>

                    {/* Themes & Appearance Controls */}
                    <section className="p-3.5 rounded-2xl bg-white/95 dark:bg-white/[0.07] border border-slate-200 dark:border-white/15 space-y-3.5">
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-white/10">
                        <div>
                          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-1.5">
                            <Palette className="w-3.5 h-3.5 shrink-0 text-[#2563EB] dark:text-sky-400" />
                            <span>Themes</span>
                          </h3>
                          <p className="text-[10px] mt-0.5 text-slate-600 dark:text-white/70">
                            {theme.name} · {resolvedTheme === 'dark' ? 'Dark' : 'Light'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={resetAppearance}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 text-[11px] font-semibold text-slate-800 dark:text-white inline-flex items-center gap-1 transition"
                        >
                          <RotateCcw className="w-3 h-3" /> Reset
                        </button>
                      </div>

                      <div role="radiogroup" aria-label="Predefined color themes" className="grid grid-cols-2 gap-2">
                        {COLOR_THEME_LIST.map((preset) => {
                          const isSelected = colorTheme === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              onClick={() => {
                                setColorTheme(preset.id);
                                showNotice(`${preset.name} theme applied`);
                              }}
                              className={`p-2 rounded-xl border text-left transition flex flex-col gap-1.5 ${
                                isSelected
                                  ? 'bg-blue-50 dark:bg-white/15 border-[#2563EB] dark:border-sky-400 ring-1 ring-[#2563EB] dark:ring-sky-400'
                                  : 'bg-slate-50 dark:bg-white/[0.05] border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10'
                              }`}
                            >
                              <div className="w-full rounded-md overflow-hidden bg-slate-200/80 dark:bg-black/25 p-1 space-y-1">
                                <div className={`h-1.5 w-full rounded-full bg-gradient-to-r ${preset.previewHeaderBar}`} />
                                <div className="flex flex-col gap-0.5">
                                  <div className={`h-1.5 w-7 rounded-full self-start ${preset.previewBubbleOther}`} />
                                  <div className={`h-1.5 w-9 rounded-full self-end ${preset.previewBubbleMe}`} />
                                </div>
                              </div>
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[11px] font-bold text-slate-900 dark:text-white truncate">{preset.name}</span>
                                {isSelected && <Check className="w-3 h-3 text-[#2563EB] dark:text-sky-400 shrink-0" />}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {/* Brightness Mode */}
                      <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-white/10">
                        <div className="text-[11px] font-bold text-slate-800 dark:text-white/90">Brightness Mode</div>
                        <div role="radiogroup" aria-label="Brightness mode" className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-black/25">
                          {(
                            [
                              { id: 'light', label: 'Light', icon: Sun },
                              { id: 'dark', label: 'Dark', icon: Moon },
                              { id: 'system', label: 'System', icon: Monitor },
                            ] as const
                          ).map((opt) => {
                            const Icon = opt.icon;
                            const isActive = themeMode === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                role="radio"
                                aria-checked={isActive}
                                onClick={() => setThemeMode(opt.id)}
                                className={`py-1.5 rounded-lg flex items-center justify-center gap-1 text-[11px] font-semibold transition ${
                                  isActive
                                    ? 'bg-[#2563EB] text-white shadow-xs'
                                    : 'text-slate-700 hover:text-slate-950 dark:text-white/75 dark:hover:text-white'
                                }`}
                              >
                                <Icon className="w-3 h-3 shrink-0" />
                                <span>{opt.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Message Background */}
                      <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-white/10">
                        <div className="text-[11px] font-bold text-slate-800 dark:text-white/90">Message Background</div>
                        <div role="radiogroup" aria-label="Message background color" className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-black/25">
                          {(
                            [
                              { id: 'default', label: 'Themed' },
                              { id: 'black', label: 'Black' },
                              { id: 'white', label: 'White' },
                            ] as const
                          ).map((opt) => {
                            const isActive = msgBgMode === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                role="radio"
                                aria-checked={isActive}
                                onClick={() => selectMsgBgMode(opt.id)}
                                className={`py-1.5 rounded-lg text-[11px] font-semibold transition ${
                                  isActive
                                    ? 'bg-[#2563EB] text-white shadow-xs'
                                    : 'text-slate-700 hover:text-slate-950 dark:text-white/75 dark:hover:text-white'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Dark Mode Switch */}
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
                        <span className="text-xs font-semibold text-slate-800 dark:text-white/90">Dark Mode Switch</span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={resolvedTheme === 'dark'}
                          aria-label="Toggle dark mode"
                          onClick={toggleLightDark}
                          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                            resolvedTheme === 'dark' ? 'bg-[#2563EB]' : 'bg-slate-300 dark:bg-white/25'
                          }`}
                        >
                          <span
                            className={`inline-flex h-4.5 w-4.5 items-center justify-center rounded-full bg-white text-slate-900 shadow transition-transform ${
                              resolvedTheme === 'dark' ? 'translate-x-5.5' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>

                      {/* Reading Text Size */}
                      <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-white/10">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-slate-800 dark:text-white/90 inline-flex items-center gap-1">
                            <Type className="w-3 h-3 text-[#1D4ED8] dark:text-sky-400" /> Text Size
                          </span>
                          <span className="font-mono capitalize text-slate-600 dark:text-white/70">{fontScale}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-black/25">
                          {(
                            [
                              { id: 'compact', label: 'Compact' },
                              { id: 'standard', label: 'Standard' },
                              { id: 'large', label: 'Large' },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setFontScale(opt.id)}
                              className={`py-1.5 rounded-lg text-[11px] font-semibold transition ${
                                fontScale === opt.id
                                  ? 'bg-[#2563EB] text-white shadow-xs'
                                  : 'text-slate-700 hover:text-slate-950 dark:text-white/75 dark:hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Reduce Motion */}
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-white/10">
                        <span className="text-xs font-semibold text-slate-800 dark:text-white/90">Reduce Motion</span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={reducedMotion}
                          aria-label="Toggle reduced motion"
                          onClick={() => setReducedMotion(!reducedMotion)}
                          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                            reducedMotion ? 'bg-[#2563EB]' : 'bg-slate-300 dark:bg-white/25'
                          }`}
                        >
                          <span
                            className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow transition-transform ${
                              reducedMotion ? 'translate-x-5.5' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>
                    </section>

                    {/* Account Setup & Delete Account */}
                    <section className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-400/30 space-y-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-rose-800 dark:text-rose-200 flex items-center gap-1.5">
                        <Trash2 className="w-3.5 h-3.5" /> Account Setup &amp; Delete
                      </h3>
                      {isAdmin ? (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('admin_approvals');
                            setIsMenuDrawerOpen(false);
                          }}
                          className="w-full px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Manage / Delete Accounts
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setShowDeleteAccountSetup((v) => !v);
                              setDeleteAccountError('');
                              setDeleteAccountPin('');
                              setDeleteAccountConfirmed(false);
                            }}
                            className="w-full px-3 py-2 rounded-xl border border-rose-300 dark:border-rose-400/40 bg-white dark:bg-rose-950/70 text-rose-700 dark:text-rose-100 hover:bg-rose-100 dark:hover:bg-rose-900/70 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{showDeleteAccountSetup ? 'Cancel Delete Setup' : 'Set Up Delete Account'}</span>
                          </button>

                          {showDeleteAccountSetup && (
                            <form onSubmit={handleDeleteMyAccount} className="space-y-2.5 pt-1">
                              <div className="p-2.5 rounded-xl bg-rose-100/80 dark:bg-rose-950/80 border border-rose-300 dark:border-rose-400/30 space-y-1.5">
                                <p className="text-[11px] font-bold text-rose-900 dark:text-rose-100">
                                  Are you sure you want to permanently delete your account?
                                </p>
                                <label className="flex items-start gap-2 cursor-pointer select-none">
                                  <input
                                    type="checkbox"
                                    checked={deleteAccountConfirmed}
                                    onChange={(e) => setDeleteAccountConfirmed(e.target.checked)}
                                    className="mt-0.5 w-4 h-4 rounded accent-rose-600 shrink-0"
                                  />
                                  <span className="text-[11px] text-rose-800 dark:text-rose-100/90 leading-tight">
                                    I understand that deleting my account is permanent and irreversible.
                                  </span>
                                </label>
                              </div>
                              {deleteAccountError && (
                                <div role="alert" className="p-2 rounded-lg bg-rose-100 dark:bg-rose-950 border border-rose-300 dark:border-rose-400/40 text-[11px] text-rose-800 dark:text-rose-200">
                                  {deleteAccountError}
                                </div>
                              )}
                              <input
                                type="password"
                                required
                                minLength={4}
                                value={deleteAccountPin}
                                onChange={(e) => setDeleteAccountPin(e.target.value)}
                                placeholder="Enter your account PIN..."
                                className="w-full min-h-[38px] px-3 py-2 rounded-xl bg-white dark:bg-black/30 border border-rose-300 dark:border-rose-400/40 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-white/50 focus:outline-none"
                              />
                              <button
                                type="submit"
                                disabled={deletingMyAccount || !deleteAccountPin.trim() || !deleteAccountConfirmed}
                                className="w-full px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition disabled:opacity-50"
                              >
                                {deletingMyAccount ? 'Deleting...' : 'Confirm Delete Account'}
                              </button>
                            </form>
                          )}
                        </>
                      )}
                    </section>
                  </div>
                )}
              </div>
            </div>

            {/* Sticky Dual-Theme Footer: Logout */}
            <div className="px-4 py-3 border-t border-slate-200/90 dark:border-[#1E2F59] bg-white/85 dark:bg-[#070C1D] shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsMenuDrawerOpen(false);
                  handleLogout();
                }}
                className="w-full px-4 py-2.5 rounded-xl bg-gradient-to-b from-white to-[#EEF3FA] hover:from-rose-600 hover:to-rose-700 dark:from-[#1A2850] dark:to-[#101A38] dark:hover:from-rose-600 dark:hover:to-rose-700 border border-slate-300 dark:border-[#2B4075] hover:border-rose-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] text-slate-800 hover:text-white dark:text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition"
              >
                <LogOut className="w-4 h-4" /> Logout Account
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* FORWARD MESSAGE DIALOG */}
      {forwardingMessage && (() => {
        const q = forwardSearch.trim().toLowerCase();
        const forwardTargets = chatRoomsList.filter((room) => {
          if (!q) return true;
          return (
            getRoomDisplayName(room, chatGroups).toLowerCase().includes(q) ||
            room.toLowerCase().includes(q)
          );
        });
        return (
          <div
            className="fixed inset-0 z-[70] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
            onClick={() => setForwardingMessage(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Forward Message"
          >
            <div
              className="w-full max-w-md max-h-[86dvh] flex flex-col rounded-2xl bg-white dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-700/80 shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-4 py-3.5 border-b border-emerald-200 dark:border-emerald-800 bg-emerald-50/90 dark:bg-emerald-900/70 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 min-w-0">
                  <Forward className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0" />
                  <h3 className="text-sm font-black text-emerald-950 dark:text-white truncate">
                    Forward Message
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setForwardingMessage(null)}
                  className="p-1.5 rounded-xl bg-white dark:bg-emerald-900 border border-emerald-200 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-800 transition"
                  aria-label="Close forward dialog"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Message Preview */}
              <div className="px-4 pt-3 pb-2 shrink-0">
                <div className="p-2.5 rounded-xl bg-emerald-50/80 dark:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800 space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                    Message from {forwardingMessage.sender}
                  </div>
                  {forwardingMessage.mediaType === 'image' && forwardingMessage.mediaUrl && (
                    <img
                      src={forwardingMessage.mediaUrl}
                      alt="Forward preview"
                      className="max-h-24 rounded-lg object-contain border border-emerald-200 dark:border-emerald-700"
                    />
                  )}
                  {forwardingMessage.mediaType === 'video' && (
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800 dark:text-emerald-200">
                      <Video className="w-3.5 h-3.5" /> Video Attachment
                    </div>
                  )}
                  {forwardingMessage.mediaType === 'audio' && (
                    <div className="text-[11px] text-emerald-800 dark:text-emerald-200">
                      <span className="inline-flex items-center gap-1 font-semibold">
                        <Mic className="w-3.5 h-3.5" /> Voice Message
                      </span>
                      {forwardingMessage.transcript && (
                        <p className="text-[11px] italic text-emerald-700 dark:text-emerald-300 line-clamp-2 mt-0.5">
                          &ldquo;{forwardingMessage.transcript}&rdquo;
                        </p>
                      )}
                    </div>
                  )}
                  {forwardingMessage.mediaType === 'file' && (
                    <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                      📎 File Attachment
                    </div>
                  )}
                  {forwardingMessage.text && (
                    <p className="text-xs text-emerald-950 dark:text-slate-100 line-clamp-3 break-words">
                      {forwardingMessage.text}
                    </p>
                  )}
                </div>
              </div>

              {/* Recipient Search */}
              <div className="px-4 pb-2 shrink-0">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 pointer-events-none" />
                  <input
                    type="text"
                    value={forwardSearch}
                    onChange={(e) => setForwardSearch(e.target.value)}
                    placeholder="Search user or group..."
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-900/70 border border-emerald-300 dark:border-emerald-700 text-xs text-emerald-950 dark:text-white placeholder-emerald-600/60 dark:placeholder-emerald-400 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Select User / Room List */}
              <div className="flex-1 overflow-y-auto px-4 pb-4 space-y-1.5">
                {forwardTargets.length === 0 ? (
                  <div className="py-6 text-center text-xs text-emerald-700 dark:text-emerald-300">
                    No user or room found matching &ldquo;{forwardSearch.trim()}&rdquo;.
                  </div>
                ) : (
                  forwardTargets.map((room) => {
                    const customGroup = chatGroups.find((g) => g.id === room);
                    const isGroup = room.trim().toLowerCase() === 'vip group' || Boolean(customGroup);
                    const displayLabel = customGroup ? customGroup.name : room;
                    const targetAvatar = isGroup ? '' : getUserAvatar({ name: room });
                    const isSent = forwardedTargets.includes(room);
                    const isSendingThis = forwardingTarget === room;
                    const isRoomOnline =
                      isGroup || onlineUsers.includes(room.trim().toLowerCase());
                    return (
                      <div
                        key={room}
                        className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {isGroup ? (
                            <div className="w-8 h-8 rounded-lg bg-emerald-200 dark:bg-emerald-800 border border-emerald-400/50 flex items-center justify-center shrink-0 text-emerald-800 dark:text-emerald-200">
                              <Users className="w-4 h-4" />
                            </div>
                          ) : (
                            <div className="relative shrink-0">
                              <img
                                src={targetAvatar}
                                alt=""
                                className={`w-8 h-8 rounded-lg bg-white dark:bg-emerald-950 border border-emerald-500/50 ${
                                  isCustomAvatar(targetAvatar) ? 'object-cover' : 'object-contain'
                                }`}
                              />
                              <span
                                className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-emerald-950 ${
                                  isRoomOnline ? 'bg-emerald-400' : 'bg-slate-400'
                                }`}
                              />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-emerald-950 dark:text-white truncate">
                              {displayLabel}
                            </div>
                            <div className="text-[10px] text-emerald-700 dark:text-emerald-300">
                              {customGroup
                                ? `Group · ${customGroup.memberIds.length} members`
                                : isGroup
                                ? 'Group Chat Room'
                                : isRoomOnline
                                ? 'Online'
                                : 'Direct Message'}
                            </div>
                          </div>
                        </div>

                        {isSent ? (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveChat(room);
                              setActiveTab('messages');
                              setForwardingMessage(null);
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-800 text-emerald-800 dark:text-emerald-200 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 hover:bg-emerald-200 dark:hover:bg-emerald-700 transition"
                          >
                            <Check className="w-3.5 h-3.5" /> Sent · Open
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={Boolean(forwardingTarget)}
                            onClick={() => handleForwardToRoom(room)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-400 dark:hover:bg-emerald-300 text-white dark:text-slate-950 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 transition disabled:opacity-50"
                          >
                            {isSendingThis ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Send className="w-3 h-3" />
                            )}
                            <span>{isSendingThis ? 'Sending...' : 'Send'}</span>
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {zoomedImage && (
        <ImageZoomModal
          src={zoomedImage.src}
          caption={zoomedImage.caption}
          onClose={() => setZoomedImage(null)}
        />
      )}

      <CreateGroupModal
        isOpen={isCreateGroupModalOpen}
        onClose={() => setIsCreateGroupModalOpen(false)}
        candidates={visibleUsersList}
        currentUserId={currentUser?.id || ''}
        onlineUsers={onlineUsers}
        defaultAvatar={BLANK_USER_AVATAR}
        onCreateGroup={handleCreateGroupChat}
      />

      <GroupMembersModal
        group={chatGroups.find((g) => g.id === groupMembersModalId) || null}
        onClose={() => setGroupMembersModalId(null)}
        candidates={visibleUsersList}
        currentUserId={currentUser?.id || ''}
        isAdmin={isAdmin}
        onlineUsers={onlineUsers}
        defaultAvatar={BLANK_USER_AVATAR}
        onAddMembers={handleAddGroupMembers}
        onRemoveMember={handleRemoveGroupMember}
        onRenameGroup={handleRenameGroupChat}
        onChangeGroupAdmin={handleChangeGroupAdmin}
        onDeleteGroup={handleDeleteGroupChat}
        onStartGroupCall={(groupId) => {
          const running = activeGroupCalls.find((c) => c.roomId === groupId);
          if (running && !isInVideoCall) {
            void joinGroupVideoCall(running.callId, running.roomId, getRoomDisplayName(groupId, chatGroups));
          } else {
            void startVideoCall(groupId);
          }
        }}
      />

      {/* FLOATING CHAT HEAD BUBBLE POPUP (DRAGGABLE) */}
      {chatHeadBubbleEnabled && activeChatHeadMessage && (
        <div
          ref={chatHeadRef}
          style={
            chatHeadPos
              ? { left: `${chatHeadPos.x}px`, top: `${chatHeadPos.y}px`, touchAction: 'none' }
              : { touchAction: 'none' }
          }
          className={`fixed z-50 select-none ${
            chatHeadPos ? '' : 'bottom-20 right-5'
          } ${isDraggingChatHead ? 'scale-105 cursor-grabbing' : 'animate-bounce transition-transform duration-200'}`}
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest('button')) return;
            const rect = e.currentTarget.getBoundingClientRect();
            chatHeadDragRef.current = {
              active: true,
              pointerId: e.pointerId,
              startX: e.clientX,
              startY: e.clientY,
              originLeft: rect.left,
              originTop: rect.top,
              moved: false,
            };
            chatHeadJustDraggedRef.current = false;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore pointer capture fallback
            }
          }}
          onPointerMove={(e) => {
            const drag = chatHeadDragRef.current;
            if (!drag.active || drag.pointerId !== e.pointerId) return;
            const dx = e.clientX - drag.startX;
            const dy = e.clientY - drag.startY;
            if (!drag.moved && Math.hypot(dx, dy) > 5) {
              drag.moved = true;
              setIsDraggingChatHead(true);
            }
            if (!drag.moved) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const maxX = Math.max(8, window.innerWidth - rect.width - 8);
            const maxY = Math.max(8, window.innerHeight - rect.height - 8);
            const nextX = Math.max(8, Math.min(maxX, drag.originLeft + dx));
            const nextY = Math.max(8, Math.min(maxY, drag.originTop + dy));
            setChatHeadPos({ x: nextX, y: nextY });
          }}
          onPointerUp={(e) => {
            const drag = chatHeadDragRef.current;
            if (!drag.active || drag.pointerId !== e.pointerId) return;
            drag.active = false;
            if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
              try {
                e.currentTarget.releasePointerCapture(e.pointerId);
              } catch {
                // ignore
              }
            }
            if (drag.moved) {
              chatHeadJustDraggedRef.current = true;
              setIsDraggingChatHead(false);
              setChatHeadPos((latest) => {
                if (latest) {
                  try {
                    localStorage.setItem('choychat_chat_head_pos_v1', JSON.stringify(latest));
                  } catch {
                    // ignore storage quota errors
                  }
                }
                return latest;
              });
            }
          }}
          onPointerCancel={(e) => {
            if (chatHeadDragRef.current.pointerId === e.pointerId) {
              chatHeadDragRef.current.active = false;
              setIsDraggingChatHead(false);
            }
          }}
        >
          <div
            className={`flex items-center gap-3 p-3 rounded-2xl bg-gradient-to-r from-emerald-900 to-teal-900 text-white shadow-2xl border-2 border-amber-400 max-w-xs group ${
              isDraggingChatHead ? 'cursor-grabbing ring-4 ring-amber-400/30' : 'cursor-grab hover:scale-105'
            }`}
            title="Drag anywhere to move · Tap to open chat"
            onClick={() => {
              if (chatHeadJustDraggedRef.current) {
                chatHeadJustDraggedRef.current = false;
                return;
              }
              const room =
                activeChatHeadMessage.receiver.trim().toLowerCase() === 'vip group'
                  ? 'VIP Group'
                  : activeChatHeadMessage.sender === currentUser.name
                  ? activeChatHeadMessage.receiver
                  : activeChatHeadMessage.sender;
              setActiveChat(room);
              setActiveTab('messages');
              setActiveChatHeadMessage(null);
            }}
          >
            <div className="relative shrink-0">
              <img
                src={getUserAvatar({ name: activeChatHeadMessage.sender })}
                alt=""
                draggable={false}
                className="w-12 h-12 rounded-full object-cover border-2 border-amber-400 shadow pointer-events-none"
              />
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-emerald-400 rounded-full border-2 border-emerald-950 animate-ping"></span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-black text-amber-300 truncate">{activeChatHeadMessage.sender}</div>
              <div className="text-[11px] text-white truncate">{activeChatHeadMessage.text || 'Sent an attachment'}</div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {isDocPipSupported && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    void openFloatingHeadBubbleWindow(activeChatHeadMessage);
                  }}
                  className="px-2 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-bold shrink-0"
                  title="Pop out outside app"
                >
                  Pop Out
                </button>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveChatHeadMessage(null);
                }}
                className="p-1 rounded-full bg-white/20 hover:bg-white/40 text-white shrink-0 text-xs font-bold"
                title="Close bubble"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ONE-TIME DASHBOARD APP PERMISSION MODAL (AFTER LOGIN) */}
      {currentUser && showDashboardPermissionModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="choy-perm-modal-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 shadow-2xl overflow-hidden">
            <div className="px-4 py-3.5 bg-gradient-to-r from-emerald-600 to-teal-700 text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-300 shrink-0" />
                <div>
                  <h3 id="choy-perm-modal-title" className="text-sm font-extrabold leading-tight">
                    App Permissions Required to Continue
                  </h3>
                  <p className="text-[11px] text-emerald-100">
                    One-time setup · {currentUser.name}
                  </p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-extrabold uppercase shrink-0">
                Required
              </span>
            </div>

            <div className="p-4 space-y-3.5">
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-600/50 text-xs text-emerald-950 dark:text-amber-100 space-y-1 leading-relaxed">
                <p className="font-bold">
                  Please allow <span className="text-emerald-700 dark:text-amber-300">Camera</span>,{' '}
                  <span className="text-emerald-700 dark:text-amber-300">Audio / Microphone</span>, and{' '}
                  <span className="text-emerald-700 dark:text-amber-300">Location</span> to continue using this app and to enable{' '}
                  <span className="underline decoration-amber-400">Audio &amp; Video Calls</span>.
                </p>
                <p className="text-[11px] text-emerald-800 dark:text-emerald-200">
                  Note: Pindota ang <strong>Allow &amp; Continue</strong> sa ubos aron magamit ang Camera, Audio/Mic, ug Location para sa Audio Call, Video Call, Voice Messages, ug pagpadayon sa app.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  {
                    key: 'camera',
                    label: 'Camera',
                    sub: 'Video Call & Photo',
                    icon: <Camera className="w-4 h-4" />,
                    status: appPermissions.camera,
                  },
                  {
                    key: 'music',
                    label: 'Audio / Mic',
                    sub: 'Audio & Video Call',
                    icon: <Music className="w-4 h-4" />,
                    status: appPermissions.music,
                  },
                  {
                    key: 'location',
                    label: 'Location',
                    sub: 'Device Location',
                    icon: <MapPin className="w-4 h-4" />,
                    status: appPermissions.location,
                  },
                ].map((item) => (
                  <div
                    key={item.key}
                    className={`p-2.5 rounded-xl border text-center space-y-1 ${
                      item.status === 'granted'
                        ? 'bg-emerald-100/90 dark:bg-emerald-900/70 border-emerald-400 text-emerald-900 dark:text-emerald-100'
                        : item.status === 'denied'
                        ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-400 text-rose-700 dark:text-rose-200'
                        : 'bg-emerald-50 dark:bg-slate-900 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-slate-200'
                    }`}
                  >
                    <div className="flex justify-center text-emerald-700 dark:text-emerald-300">{item.icon}</div>
                    <div className="text-[11px] font-extrabold leading-tight">{item.label}</div>
                    <div className="text-[9px] opacity-80 leading-tight">{item.sub}</div>
                    <div className="text-[9px] font-black uppercase pt-0.5">
                      {item.status === 'granted' ? '✓ Allowed' : item.status === 'denied' ? '✕ Blocked' : '• Required'}
                    </div>
                  </div>
                ))}
              </div>

              {permAttemptedOnce && (appPermissions.camera === 'denied' || appPermissions.music === 'denied' || appPermissions.location === 'denied') && (
                <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-700 text-[11px] text-rose-800 dark:text-rose-200">
                  Naay permission nga naka-block sa browser settings. Pwede nimo i-Allow sa browser address bar lock icon para mo-work ang Audio/Video Call, o pindota ang Continue to Dashboard.
                </div>
              )}

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  disabled={isRequestingPermissions}
                  onClick={async () => {
                    const perms = await requestRequiredAppPermissions();
                    setPermAttemptedOnce(true);
                    if (initialGpsRef.current && authToken) {
                      fetch('/api/choy/gps/ping', {
                        method: 'POST',
                        credentials: 'same-origin',
                        headers: {
                          'Content-Type': 'application/json',
                          Authorization: `Bearer ${authToken}`,
                        },
                        body: JSON.stringify(initialGpsRef.current),
                      }).catch(() => {});
                    }
                    const allGranted =
                      perms.camera === 'granted' &&
                      perms.music === 'granted' &&
                      perms.location === 'granted';
                    if (allGranted || permAttemptedOnce) {
                      try {
                        localStorage.setItem(`choychat_perm_prompt_v1_${currentUser.id}`, 'done');
                      } catch {
                        // ignore storage errors
                      }
                      setShowDashboardPermissionModal(false);
                      showNotice(
                        allGranted
                          ? 'Permissions Allowed! Camera, Audio & Video Call, ug Location ready na.'
                          : 'Dashboard ready. Pwede nimo i-allow ang uban pang permissions sa browser settings kon mag Video/Audio Call.'
                      );
                    }
                  }}
                  className="w-full py-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-extrabold text-xs shadow-lg flex items-center justify-center gap-2 transition disabled:opacity-60"
                >
                  {isRequestingPermissions ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Requesting Camera, Audio &amp; Location...</span>
                    </>
                  ) : permAttemptedOnce ? (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Retry Allow All (Camera, Audio &amp; Location)</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      <span>Allow &amp; Continue (Camera, Audio &amp; Location)</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    try {
                      localStorage.setItem(`choychat_perm_prompt_v1_${currentUser.id}`, 'done');
                    } catch {
                      // ignore storage errors
                    }
                    setShowDashboardPermissionModal(false);
                  }}
                  className="w-full py-2.5 rounded-xl bg-emerald-100 dark:bg-emerald-900/70 hover:bg-emerald-200 dark:hover:bg-emerald-800 text-emerald-900 dark:text-emerald-100 font-bold text-xs transition"
                >
                  Continue to Dashboard / Skip
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PRIVACY POLICY & ACKNOWLEDGMENTS MODAL */}
      {isPrivacyModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsPrivacyModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Privacy Policy and Acknowledgments"
        >
          <div
            className="w-full max-w-lg rounded-3xl bg-white dark:bg-emerald-950 border-2 border-emerald-400/70 p-6 shadow-2xl space-y-4 text-left my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-emerald-200 dark:border-emerald-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-900 border border-emerald-300 dark:border-emerald-700 flex items-center justify-center text-emerald-700 dark:text-amber-300 shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-emerald-950 dark:text-white">
                    Privacy Policy &amp; Acknowledgments
                  </h3>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                    Choy Chat Legal &amp; Data Guidelines
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPrivacyModalOpen(false)}
                className="p-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-900 text-emerald-900 dark:text-white hover:bg-emerald-200 dark:hover:bg-emerald-800 transition"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1 text-xs text-emerald-950 dark:text-emerald-100 leading-relaxed">
              <div className="space-y-1.5">
                <h4 className="font-bold text-emerald-900 dark:text-amber-300 flex items-center gap-1.5">
                  <span>1. Information We Collect</span>
                </h4>
                <p className="text-[11px] text-emerald-800 dark:text-emerald-200/90">
                  Choy Chat collects your display name, contact phone number, community messages, shared media attachments, ledger records, and GitHub Intelligence audit reports. This data is stored securely to ensure seamless community communication and real-time collaboration.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-emerald-900 dark:text-amber-300 flex items-center gap-1.5">
                  <span>2. Security &amp; Token Handling</span>
                </h4>
                <p className="text-[11px] text-emerald-800 dark:text-emerald-200/90">
                  Personal Access Tokens (PAT) and GitHub credentials provided in GitHub Intelligence are held strictly in active session memory and proxied securely server-side. They are never permanently stored in public browser storage or databases without explicit admin configuration.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-emerald-900 dark:text-amber-300 flex items-center gap-1.5">
                  <span>3. AI &amp; Gemini Integration</span>
                </h4>
                <p className="text-[11px] text-emerald-800 dark:text-emerald-200/90">
                  AI code reviews, README summaries, and Ask Choy assistant features are powered securely by Google Gemini API. Prompts and code excerpts sent for AI analysis are processed securely under standard API privacy protocols.
                </p>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold text-emerald-900 dark:text-amber-300 flex items-center gap-1.5">
                  <span>4. Acknowledgments &amp; Open Source Tech</span>
                </h4>
                <p className="text-[11px] text-emerald-800 dark:text-emerald-200/90">
                  Choy Chat is built using React, TypeScript, Tailwind CSS, Vite, Lucide Icons, Recharts, and WebRTC peer-to-peer communication. Special thanks to all community contributors, administrators, and testers.
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-emerald-200 dark:border-emerald-800 flex justify-end">
              <button
                type="button"
                onClick={() => setIsPrivacyModalOpen(false)}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white dark:bg-emerald-400 dark:hover:bg-emerald-300 dark:text-slate-950 font-black text-xs transition shadow-sm"
              >
                I Understand &amp; Agree
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Conversation Confirmation Modal */}
      {deleteConvoTarget && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => !isDeletingConvo && setDeleteConvoTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-emerald-950 border border-rose-500/40 p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-emerald-950 dark:text-white">Delete Conversation?</h3>
                <p className="text-xs text-emerald-700 dark:text-emerald-300">
                  Clear all messages in <strong>{deleteConvoTarget.label}</strong>? This action cannot be undone.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={isDeletingConvo}
                onClick={() => setDeleteConvoTarget(null)}
                className="px-4 py-2 rounded-xl border border-emerald-300 dark:border-emerald-700 text-xs font-bold text-emerald-900 dark:text-emerald-100 hover:bg-emerald-100 dark:hover:bg-emerald-900"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingConvo}
                onClick={() => void handleConfirmDeleteConversation()}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                {isDeletingConvo ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                {isDeletingConvo ? 'Deleting...' : 'Delete Convo'}
              </button>
            </div>
          </div>
        </div>
      )}

      <NotificationCenterModal
        isOpen={isNotificationModalOpen}
        onClose={() => setIsNotificationModalOpen(false)}
        notifications={notifications}
        onMarkRead={(id, isRead) => void handleMarkNotificationRead(id, isRead)}
        onDelete={(id) => void handleDeleteNotification(id)}
        onMarkAllRead={() => void handleMarkAllNotificationsRead()}
        onClearAll={() => void handleClearAllNotifications()}
        onOpenLink={(item) => {
          if (item.linkRoomId) {
            setActiveChat(item.linkRoomId);
            setActiveChatMobileView(true);
            setActiveTab('messages');
          } else if (item.linkTab) {
            setActiveTab(item.linkTab as any);
          }
          setIsNotificationModalOpen(false);
        }}
      />

      <TransactionReceiptModal
        receipt={activeTransactionReceipt}
        onClose={() => setActiveTransactionReceipt(null)}
      />

      {currentUser && (
        <ProfileNoteComposerModal
          open={showProfileNoteModal}
          currentNote={profileNotes[currentUser.id]}
          onClose={() => setShowProfileNoteModal(false)}
          onSave={handleSaveProfileNote}
          onClear={handleClearProfileNote}
        />
      )}

      {currentUser && (
        <AppStarRatingModal
          open={showStarRatingModal}
          userName={currentUser.name}
          sessionMinutes={sessionMinutesElapsed}
          initialRating={myAppRating?.rating || 5}
          initialComment={myAppRating?.comment || ''}
          onClose={handleDismissRating}
          onSubmit={handleSubmitAppRating}
        />
      )}

      {/* CHAT ANGPAO & SPLIT-BILL MODAL */}
      {angpaoSplitModalMode && currentUser && (
        <ChatAngpaoSplitModal
          open={Boolean(angpaoSplitModalMode)}
          initialMode={angpaoSplitModalMode}
          roomId={activeChat}
          roomLabel={getRoomDisplayName(activeChat, chatGroups)}
          walletBalance={userDashboardData.walletBalance}
          choyWalletBalance={userDashboardData.choyWalletBalance}
          onClose={() => setAngpaoSplitModalMode(null)}
          apiFetch={apiFetch}
          onCreated={({ angpao, splitBill, userDashboard, feedback }) => {
            if (angpao) setChatAngpaos((prev) => [angpao, ...prev.filter((a) => a.id !== angpao.id)]);
            if (splitBill) setChatSplitBills((prev) => [splitBill, ...prev.filter((s) => s.id !== splitBill.id)]);
            if (userDashboard) handleSetUserDashboardData(userDashboard as UserDashboardData);
            showNotice(feedback);
            void fetchSyncedState(true);
          }}
        />
      )}

      {/* MY DAY / STORY VIEWER MODAL WITH 24H PROGRESS, REACTION COINS, MUSIC & VIDEO */}
      {activeStoryModalPost && (() => {
        const storyPosts = filteredPosts.filter((p) => p.category === 'myday' && isStoryWithin24h(p));
        const activeIdx = Math.max(0, storyPosts.findIndex((p) => p.id === activeStoryModalPost.id));
        const myReactions = activeStoryModalPost.storyReactions || [];
        const isSelfStory = currentUser?.id === activeStoryModalPost.authorId;
        const vipActive = isSubscriptionActive(userDashboardData);
        const alreadyRewarded = Boolean(
          (userDashboardData.storyRewardedPostIds || []).includes(activeStoryModalPost.id)
        );
        return (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
          <div className="relative w-full max-w-lg bg-slate-900 border border-emerald-500/50 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
            {/* Segmented Story Progress Bars */}
            {storyPosts.length > 0 && (
              <div className="px-4 pt-3 bg-slate-950/90 flex items-center gap-1">
                {storyPosts.map((sp, sIdx) => (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => setActiveStoryModalPost(sp)}
                    aria-label={`Jump to story ${sIdx + 1}`}
                    className="flex-1 h-1.5 rounded-full overflow-hidden bg-white/15"
                  >
                    <div
                      className={`h-full transition-all ${
                        sIdx < activeIdx ? 'w-full bg-emerald-400' : sIdx === activeIdx ? 'w-full bg-amber-400' : 'w-0'
                      }`}
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Header */}
            <div className="p-4 bg-slate-950/90 border-b border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <img
                  src={getUserAvatar({ id: activeStoryModalPost.authorId, name: activeStoryModalPost.author.name, avatar: activeStoryModalPost.author.avatar })}
                  alt=""
                  className="w-9 h-9 rounded-full border border-emerald-500 object-cover"
                />
                <div>
                  <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
                    <span>{activeStoryModalPost.author.name}</span>
                    <span className="text-[10px] text-amber-400 font-mono">
                      24h MyDay · {formatStoryTimeLeft(activeStoryModalPost)}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400">{activeStoryModalPost.timestamp}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveStoryModalPost(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center font-bold text-sm transition"
              >
                ✕
              </button>
            </div>

            {/* Media Viewer (Image or Video) */}
            <div className="relative flex-1 bg-black flex items-center justify-center min-h-[300px] max-h-[52vh] overflow-hidden">
              {activeStoryModalPost.mediaType === 'image' && activeStoryModalPost.mediaUrl ? (
                <img src={activeStoryModalPost.mediaUrl} alt="Story media" className="max-h-full max-w-full object-contain" />
              ) : activeStoryModalPost.mediaType === 'video' && activeStoryModalPost.mediaUrl ? (
                <div className="w-full h-full flex items-center justify-center p-2">
                  <ChatVideoPlayer src={activeStoryModalPost.mediaUrl} />
                </div>
              ) : (
                <div className="p-8 text-center text-sm font-bold text-white bg-gradient-to-br from-emerald-900 to-slate-900 w-full h-full flex items-center justify-center">
                  {activeStoryModalPost.content}
                </div>
              )}
            </div>

            {/* Caption, Background Music & Story Coin Reactions */}
            <div className="p-4 bg-slate-950 border-t border-slate-800 space-y-3">
              {activeStoryModalPost.mediaType !== 'text' && activeStoryModalPost.content && (
                <p className="text-xs text-slate-200 leading-relaxed font-sans">{activeStoryModalPost.content}</p>
              )}

              {/* Quick Emoji Reactions (+2 CHOY / +4 VIP CHOY) */}
              <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-2.5 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-300">
                  <span>
                    {isSelfStory
                      ? `Story Reactions (${myReactions.length})`
                      : alreadyRewarded
                      ? 'Story Reward Claimed ✓'
                      : `React to earn +${vipActive ? 4 : 2} CHOY${vipActive ? ' (VIP 2×)' : ''}`}
                  </span>
                  <span className="text-amber-400 tabular-nums">{myReactions.length} reactions</span>
                </div>
                <div className="flex items-center justify-between gap-1.5">
                  {(['❤️', '🔥', '😂', '👏', '🤩'] as const).map((emoji) => {
                    const count = myReactions.filter((r) => r.emoji === emoji).length;
                    const iReacted = myReactions.some((r) => r.userId === currentUser?.id && r.emoji === emoji);
                    return (
                      <button
                        key={emoji}
                        type="button"
                        disabled={storyReactingId === activeStoryModalPost.id}
                        onClick={() => void handleStoryReact(activeStoryModalPost.id, emoji)}
                        className={`flex-1 py-1.5 px-2 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-1 transition disabled:opacity-50 ${
                          iReacted
                            ? 'bg-emerald-600/30 border-emerald-400 text-white'
                            : 'bg-white/5 hover:bg-white/15 border-white/10 text-slate-200'
                        }`}
                      >
                        <span>{emoji}</span>
                        {count > 0 && <span className="text-[10px] font-mono text-amber-300">{count}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Background Music Widget */}
              {activeStoryModalPost.musicUrl && (
                <div className="rounded-2xl bg-emerald-950/80 border border-emerald-500/50 p-3 flex items-center justify-between gap-3 shadow-inner">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center text-emerald-400 shrink-0 animate-pulse">
                      <Music className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] text-emerald-300 font-semibold uppercase tracking-wider">Background Music</div>
                      <div className="text-xs font-bold text-white truncate">
                        {activeStoryModalPost.musicTitle || 'Attached Story Audio'}
                      </div>
                    </div>
                  </div>
                  <audio
                    src={activeStoryModalPost.musicUrl}
                    controls
                    autoPlay
                    className="h-9 w-44 sm:w-56 shrink-0 accent-emerald-500"
                  />
                </div>
              )}

              {/* Navigation Footer */}
              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (activeIdx > 0) setActiveStoryModalPost(storyPosts[activeIdx - 1]);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition"
                >
                  ← Previous Story
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (activeIdx >= 0 && activeIdx < storyPosts.length - 1) setActiveStoryModalPost(storyPosts[activeIdx + 1]);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition"
                >
                  Next Story →
                </button>
              </div>
            </div>
          </div>
        </div>
        );
      })()}

      <OfflineIndicator />
    </div>
  );
}
