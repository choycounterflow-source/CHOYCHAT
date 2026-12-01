import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Edit3,
  Gift,
  Loader2,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Upload,
  UserCheck,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import type { UserDashboardData } from './UserDashboardPanels';
import type { ChoyProgramsConfig } from './AdminChoySetupPanel';
import { DEFAULT_FEATURE_TOGGLES } from './AdminChoySetupPanel';
import { FlashDealsAndVouchersBar, getFlashDiscountedAmount } from './FlashDealsAndVouchersBar';
import { LiveOrderTrackerCard } from './LiveOrderTrackerCard';

import imgGcashVoucher from '../assets/images/choy_store_gcash_voucher_1796082682829.jpg';
import imgMobileLoad from '../assets/images/choy_store_mobile_load_1796082683482.jpg';
import imgTumbler from '../assets/images/choy_store_tumbler_1796082684567.jpg';
import imgHoodie from '../assets/images/choy_store_hoodie_1796082685440.jpg';
import imgCoffeeBox from '../assets/images/choy_store_coffee_box_1796082686627.jpg';
import imgVipPass from '../assets/images/choy_store_vip_pass_1796082687585.jpg';

export type ChoyStoreCategory = 'vouchers' | 'merch' | 'food' | 'perks';
export type ChoyStoreFulfillmentKind = 'manual' | 'wallet_credit' | 'pro_pass';
export type ChoyStoreImageKey =
  | 'gcash_voucher'
  | 'mobile_load'
  | 'tumbler'
  | 'hoodie'
  | 'coffee_box'
  | 'vip_pass';

export interface ChoyStoreItem {
  id: string;
  title: string;
  description: string;
  category: ChoyStoreCategory;
  coinCost: number;
  stock: number;
  fulfillmentKind: ChoyStoreFulfillmentKind;
  walletCreditPhp?: number;
  imageKey?: ChoyStoreImageKey;
  imageUrl?: string;
  featured?: boolean;
  flashDealPercent?: number;
  flashDealEndsAt?: string;
  active: boolean;
  redeemedCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ChoyStoreOrder {
  id: string;
  redemptionCode: string;
  userId: string;
  userName: string;
  userPhone?: string;
  itemId: string;
  itemTitle: string;
  category: ChoyStoreCategory;
  fulfillmentKind: ChoyStoreFulfillmentKind;
  quantity: number;
  unitCoinCost: number;
  totalCoins: number;
  walletCreditPhp?: number;
  recipientNote?: string;
  status: 'pending' | 'processing' | 'fulfilled' | 'cancelled';
  adminNote?: string;
  riderName?: string;
  riderPhone?: string;
  riderNote?: string;
  etaMinutes?: number;
  statusUpdatedAt?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

interface ChoyStorePanelProps {
  currentUser: {
    id: string;
    name: string;
    phone?: string;
    role: 'admin' | 'member';
  };
  authToken?: string | null;
  dashboard: UserDashboardData;
  choyProgramsConfig: ChoyProgramsConfig;
  view?: 'store' | 'orders' | 'admin';
  onViewChange?: (next: 'store' | 'orders' | 'admin') => void;
  onOwnDashboardUpdated: (next: UserDashboardData) => void;
  onConfigSaved?: (next: ChoyProgramsConfig) => void;
  onOpenChoyCoins?: () => void;
  onOpenAgentDesk?: () => void;
  onOpenPaymentTerminal?: () => void;
  onOpenWallet?: () => void;
  onOpenSupportChat?: (orderRef: string) => void;
  syncTick?: number;
}

const IMAGE_PRESET_MAP: Record<ChoyStoreImageKey, { src: string; label: string }> = {
  gcash_voucher: { src: imgGcashVoucher, label: 'Voucher Card' },
  mobile_load: { src: imgMobileLoad, label: 'Mobile Load' },
  tumbler: { src: imgTumbler, label: 'Insulated Tumbler' },
  hoodie: { src: imgHoodie, label: 'Heavyweight Hoodie' },
  coffee_box: { src: imgCoffeeBox, label: 'Coffee & Pastry Box' },
  vip_pass: { src: imgVipPass, label: 'VIP Metal Pass' },
};

const CATEGORY_META: Record<ChoyStoreCategory, { label: string; shortLabel: string }> = {
  vouchers: { label: 'Vouchers & Load', shortLabel: 'Vouchers' },
  merch: { label: 'Merch & Gear', shortLabel: 'Merch' },
  food: { label: 'Food & Treats', shortLabel: 'Food' },
  perks: { label: 'VIP & Perks', shortLabel: 'VIP Perks' },
};

const FULFILLMENT_LABELS: Record<ChoyStoreFulfillmentKind, string> = {
  manual: 'Delivery / Manual Claim',
  wallet_credit: 'Instant Wallet Credit',
  pro_pass: 'Instant VIP Activation',
};

function resolveItemImageSrc(item: Pick<ChoyStoreItem, 'imageUrl' | 'imageKey'>): string | null {
  if (item.imageUrl && item.imageUrl.trim()) return item.imageUrl.trim();
  if (item.imageKey && IMAGE_PRESET_MAP[item.imageKey]) {
    return IMAGE_PRESET_MAP[item.imageKey].src;
  }
  return null;
}

function compressStoreImage(file: File, maxDim = 960, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

function formatStatusDisplay(status: ChoyStoreOrder['status']): {
  label: string;
  textClass: string;
  Icon: React.ComponentType<{ className?: string }>;
} {
  if (status === 'fulfilled') {
    return { label: 'Fulfilled', textClass: 'text-emerald-700 dark:text-emerald-300', Icon: CheckCircle2 };
  }
  if (status === 'processing') {
    return { label: 'Processing', textClass: 'text-sky-700 dark:text-sky-300', Icon: Package };
  }
  if (status === 'cancelled') {
    return { label: 'Cancelled & Refunded', textClass: 'text-rose-700 dark:text-rose-300', Icon: XCircle };
  }
  return { label: 'Pending Fulfillment', textClass: 'text-amber-700 dark:text-amber-300', Icon: Clock };
}

export const ChoyStorePanel: React.FC<ChoyStorePanelProps> = ({
  currentUser,
  authToken,
  dashboard,
  choyProgramsConfig,
  view = 'store',
  onViewChange,
  onOwnDashboardUpdated,
  onConfigSaved,
  onOpenChoyCoins,
  onOpenAgentDesk,
  onOpenPaymentTerminal,
  onOpenWallet,
  onOpenSupportChat,
  syncTick = 0,
}) => {
  const isAdmin = currentUser.role === 'admin';
  const [activeMode, setActiveMode] = useState<'store' | 'orders' | 'admin'>(
    view === 'admin' && !isAdmin ? 'store' : view
  );

  useEffect(() => {
    setActiveMode(view === 'admin' && !isAdmin ? 'store' : view);
  }, [view, isAdmin]);

  const switchMode = (next: 'store' | 'orders' | 'admin') => {
    const safe = next === 'admin' && !isAdmin ? 'store' : next;
    setActiveMode(safe);
    onViewChange?.(safe);
  };

  const [loading, setLoading] = useState(true);
  const [storeEnabled, setStoreEnabled] = useState(choyProgramsConfig.featureToggles?.choyStore !== false);
  const [items, setItems] = useState<ChoyStoreItem[]>([]);
  const [myOrders, setMyOrders] = useState<ChoyStoreOrder[]>([]);
  const [allOrders, setAllOrders] = useState<ChoyStoreOrder[]>([]);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Agent On Duty & Admin-only Cash-In/Cash-Out desk status
  const [dutyInfoOpen, setDutyInfoOpen] = useState(false);
  const [copiedAccountKey, setCopiedAccountKey] = useState<string | null>(null);
  const [dutyStatus, setDutyStatus] = useState<{
    onDutyAgents: Array<{
      id: string;
      userId: string;
      userName: string;
      onDuty: boolean;
      dutyStartTime: string;
      dutyEndTime: string;
      dutyDays: string;
      dutyHoursNote: string;
    }>;
    isAgent: boolean;
    adminReceivingAccounts: {
      adminOnlyPolicy: string;
      gcashEnabled: boolean;
      gcashName: string;
      gcashNumber: string;
      mayaEnabled: boolean;
      mayaName: string;
      mayaNumber: string;
    } | null;
  }>({
    onDutyAgents: [],
    isAgent: false,
    adminReceivingAccounts: null,
  });

  useEffect(() => {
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
        setDutyStatus({
          onDutyAgents: Array.isArray(data.onDutyAgents) ? data.onDutyAgents : [],
          isAgent: Boolean(data.isAgent),
          adminReceivingAccounts: data.adminReceivingAccounts || null,
        });
      })
      .catch(() => {
        // Ignore transient network failures
      });
    return () => {
      active = false;
    };
  }, [authToken, syncTick]);

  // Storefront filters
  const [categoryFilter, setCategoryFilter] = useState<'all' | ChoyStoreCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Redeem modal state
  const [selectedItem, setSelectedItem] = useState<ChoyStoreItem | null>(null);
  const [redeemQty, setRedeemQty] = useState(1);
  const [recipientNote, setRecipientNote] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<ChoyStoreOrder | null>(null);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);

  // Admin management state
  const [togglingStore, setTogglingStore] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formCategory, setFormCategory] = useState<ChoyStoreCategory>('merch');
  const [formCoinCost, setFormCoinCost] = useState('1000');
  const [formStock, setFormStock] = useState('25');
  const [formFulfillment, setFormFulfillment] = useState<ChoyStoreFulfillmentKind>('manual');
  const [formWalletCreditPhp, setFormWalletCreditPhp] = useState('100');
  const [formImageKey, setFormImageKey] = useState<ChoyStoreImageKey>('gcash_voucher');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formActive, setFormActive] = useState(true);
  const [savingItem, setSavingItem] = useState(false);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [adminOrderNotes, setAdminOrderNotes] = useState<Record<string, string>>({});
  const [adminOrderRiders, setAdminOrderRiders] = useState<Record<string, { riderName?: string; etaMinutes?: string }>>({});
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | ChoyStoreOrder['status']>('all');

  useEffect(() => {
    setStoreEnabled(choyProgramsConfig.featureToggles?.choyStore !== false);
  }, [choyProgramsConfig.featureToggles?.choyStore]);

  const authHeaders = useCallback((): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (authToken) h.Authorization = `Bearer ${authToken}`;
    return h;
  }, [authToken]);

  const loadStoreData = useCallback(async () => {
    setLoading(true);
    try {
      const endpoint = isAdmin && activeMode === 'admin' ? '/api/choy/admin/store/overview' : '/api/choy/store/state';
      const res = await fetch(endpoint, {
        credentials: 'include',
        headers: authHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to load CHOY STORE.');
      if (typeof data.storeEnabled === 'boolean') setStoreEnabled(data.storeEnabled);
      if (Array.isArray(data.items)) setItems(data.items);
      if (Array.isArray(data.myOrders)) setMyOrders(data.myOrders);
      if (Array.isArray(data.orders)) setAllOrders(data.orders);
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Unable to load CHOY STORE.' });
    } finally {
      setLoading(false);
    }
  }, [activeMode, authHeaders, isAdmin]);

  useEffect(() => {
    void loadStoreData();
  }, [loadStoreData]);

  const coinsBalance = Math.max(0, Number(dashboard.choyWalletBalance || 0));

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (!isAdmin && !item.active) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        CATEGORY_META[item.category].label.toLowerCase().includes(q)
      );
    });
  }, [items, categoryFilter, searchQuery, isAdmin]);

  const filteredAdminOrders = useMemo(() => {
    if (orderStatusFilter === 'all') return allOrders;
    return allOrders.filter((o) => o.status === orderStatusFilter);
  }, [allOrders, orderStatusFilter]);

  const copyRedemptionCode = async (code: string, id: string) => {
    try {
      await navigator.clipboard?.writeText(code);
      setCopiedCodeId(id);
      window.setTimeout(() => setCopiedCodeId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // clipboard unavailable
    }
  };

  const openRedeemModal = (item: ChoyStoreItem) => {
    setSelectedItem(item);
    setConfirmedOrder(null);
    setRedeemQty(1);
    setRecipientNote(
      item.fulfillmentKind === 'manual' && currentUser.phone
        ? `${currentUser.name} · ${currentUser.phone}`
        : ''
    );
    setNotice(null);
  };

  const closeRedeemModal = () => {
    if (redeeming) return;
    setSelectedItem(null);
    setConfirmedOrder(null);
    setRedeemQty(1);
    setRecipientNote('');
  };

  const handleConfirmRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem || redeeming) return;
    setRedeeming(true);
    setNotice(null);
    try {
      const res = await fetch('/api/choy/store/redeem', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({
          itemId: selectedItem.id,
          quantity: redeemQty,
          recipientNote: recipientNote.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not complete redemption.');
      if (data.userDashboard) {
        onOwnDashboardUpdated(data.userDashboard as UserDashboardData);
      }
      if (Array.isArray(data.items)) setItems(data.items);
      if (Array.isArray(data.myOrders)) setMyOrders(data.myOrders);
      if (data.order) {
        setConfirmedOrder(data.order as ChoyStoreOrder);
      }
      const paidCoins = data.order?.totalCoins ?? selectedTotalCost;
      setNotice({
        type: 'success',
        text: `Redeemed ${selectedItem.title}${redeemQty > 1 ? ` ×${redeemQty}` : ''} for ${Number(
          paidCoins
        ).toLocaleString()} CHOY.`,
      });
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Redemption failed.' });
    } finally {
      setRedeeming(false);
    }
  };

  const handleToggleStoreFeature = async (nextEnabled: boolean) => {
    setTogglingStore(true);
    setNotice(null);
    try {
      const nextConfig: ChoyProgramsConfig = {
        ...choyProgramsConfig,
        featureToggles: {
          ...DEFAULT_FEATURE_TOGGLES,
          ...(choyProgramsConfig.featureToggles || {}),
          choyStore: nextEnabled,
        },
      };
      const res = await fetch('/api/choy/programs-config', {
        method: 'PUT',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify(nextConfig),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to update CHOY STORE toggle.');
      const saved = (data.choyProgramsConfig || nextConfig) as ChoyProgramsConfig;
      setStoreEnabled(saved.featureToggles?.choyStore !== false);
      onConfigSaved?.(saved);
      setNotice({
        type: 'success',
        text: nextEnabled
          ? 'CHOY STORE is now enabled for all members.'
          : 'CHOY STORE is now disabled — members will see Coming Soon.',
      });
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Failed to toggle store.' });
    } finally {
      setTogglingStore(false);
    }
  };

  const resetItemForm = () => {
    setEditingItemId(null);
    setFormTitle('');
    setFormDesc('');
    setFormCategory('merch');
    setFormCoinCost('1000');
    setFormStock('25');
    setFormFulfillment('manual');
    setFormWalletCreditPhp('100');
    setFormImageKey('gcash_voucher');
    setFormImageUrl('');
    setFormActive(true);
  };

  const startEditingItem = (item: ChoyStoreItem) => {
    setEditingItemId(item.id);
    setFormTitle(item.title);
    setFormDesc(item.description);
    setFormCategory(item.category);
    setFormCoinCost(String(item.coinCost));
    setFormStock(String(item.stock));
    setFormFulfillment(item.fulfillmentKind);
    setFormWalletCreditPhp(String(item.walletCreditPhp ?? 100));
    setFormImageKey(item.imageKey || 'gcash_voucher');
    setFormImageUrl(item.imageUrl || '');
    setFormActive(item.active);
    setNotice(null);
  };

  const handleSaveStoreItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingItem(true);
    setNotice(null);
    try {
      const payload = {
        title: formTitle.trim(),
        description: formDesc.trim(),
        category: formCategory,
        coinCost: Math.max(1, Math.round(Number(formCoinCost) || 0)),
        stock: Math.max(0, Math.round(Number(formStock) || 0)),
        fulfillmentKind: formFulfillment,
        walletCreditPhp:
          formFulfillment === 'wallet_credit' ? Math.max(1, Number(formWalletCreditPhp) || 100) : undefined,
        imageKey: formImageKey,
        imageUrl: formImageUrl.trim(),
        active: formActive,
      };
      const endpoint = editingItemId
        ? `/api/choy/admin/store/items/${encodeURIComponent(editingItemId)}`
        : '/api/choy/admin/store/items';
      const res = await fetch(endpoint, {
        method: editingItemId ? 'PUT' : 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to save store item.');
      if (Array.isArray(data.items)) setItems(data.items);
      setNotice({
        type: 'success',
        text: editingItemId ? 'Store item updated.' : 'New reward added to CHOY STORE.',
      });
      resetItemForm();
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Failed to save item.' });
    } finally {
      setSavingItem(false);
    }
  };

  const handleQuickItemPatch = async (itemId: string, patch: Partial<ChoyStoreItem>, successText: string) => {
    setBusyItemId(itemId);
    setNotice(null);
    try {
      const res = await fetch(`/api/choy/admin/store/items/${encodeURIComponent(itemId)}`, {
        method: 'PUT',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify(patch),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to update item.');
      if (Array.isArray(data.items)) setItems(data.items);
      setNotice({ type: 'success', text: successText });
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Failed to update item.' });
    } finally {
      setBusyItemId(null);
    }
  };

  const handleDeleteStoreItem = async (itemId: string, title: string) => {
    setBusyItemId(itemId);
    setNotice(null);
    try {
      const res = await fetch(`/api/choy/admin/store/items/${encodeURIComponent(itemId)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: authHeaders(),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to remove item.');
      if (Array.isArray(data.items)) setItems(data.items);
      if (editingItemId === itemId) resetItemForm();
      setNotice({ type: 'success', text: `Removed "${title}" from CHOY STORE.` });
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Delete failed.' });
    } finally {
      setBusyItemId(null);
    }
  };

  const handleToggleFlashDeal = async (item: ChoyStoreItem) => {
    setBusyItemId(item.id);
    setNotice(null);
    const activeFlash = getFlashDiscountedAmount(item.coinCost, item.flashDealPercent, item.flashDealEndsAt, true);
    const nextPct = activeFlash.isFlashActive ? 0 : 20;
    try {
      const res = await fetch('/api/choy/flash-deals/toggle', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({
          target: 'store',
          itemId: item.id,
          flashDealPercent: nextPct,
          durationHours: 12,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to toggle Flash Deal.');
      if (Array.isArray(data.items)) setItems(data.items);
      setNotice({
        type: 'success',
        text: nextPct > 0 ? `Flash Deal (-20% for 12h) activated on ${item.title}!` : `Flash Deal ended on ${item.title}.`,
      });
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Failed to toggle Flash Deal.' });
    } finally {
      setBusyItemId(null);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, status: ChoyStoreOrder['status']) => {
    setBusyOrderId(orderId);
    setNotice(null);
    const riderMeta = adminOrderRiders[orderId];
    const parsedEta = riderMeta?.etaMinutes !== undefined && riderMeta.etaMinutes !== '' ? Number(riderMeta.etaMinutes) : undefined;
    try {
      const res = await fetch(`/api/choy/admin/store/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: authHeaders(),
        body: JSON.stringify({
          status,
          adminNote: adminOrderNotes[orderId] ?? undefined,
          riderName: riderMeta?.riderName?.trim() || undefined,
          etaMinutes: Number.isFinite(parsedEta) ? parsedEta : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to update order.');
      if (Array.isArray(data.orders)) setAllOrders(data.orders);
      if (Array.isArray(data.items)) setItems(data.items);
      setNotice({
        type: 'success',
        text:
          status === 'cancelled'
            ? 'Order cancelled — Choy Coins refunded and stock restored.'
            : `Order updated to ${formatStatusDisplay(status).label}.`,
      });
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Order update failed.' });
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleUploadCustomImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressStoreImage(file);
      setFormImageUrl(compressed);
    } catch (err) {
      setNotice({ type: 'error', text: err instanceof Error ? err.message : 'Could not process image.' });
    }
  };

  const selectedFlashInfo = selectedItem
    ? getFlashDiscountedAmount(selectedItem.coinCost, selectedItem.flashDealPercent, selectedItem.flashDealEndsAt, true)
    : null;
  const selectedUnitCoinCost = selectedFlashInfo ? selectedFlashInfo.finalAmount : 0;
  const maxRedeemQty = selectedItem
    ? Math.max(
        1,
        Math.min(
          10,
          selectedItem.stock,
          selectedUnitCoinCost > 0 ? Math.floor(coinsBalance / selectedUnitCoinCost) || 1 : 1
        )
      )
    : 1;
  const selectedTotalCost = selectedItem ? selectedUnitCoinCost * redeemQty : 0;
  const hasEnoughCoinsForSelected = coinsBalance >= selectedTotalCost;

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D1730] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/50';
  const labelClass = 'block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5';

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6">
      {/* Storefront Header */}
      <section className="rounded-2xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Choy Rewards Catalog</span>
              <span aria-hidden="true">·</span>
              <span>Redeem with Choy Coins</span>
              {!storeEnabled && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-amber-600 dark:text-amber-400">Coming Soon (Disabled)</span>
                </>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white text-balance">
              CHOY STORE
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 max-w-xl">
              Exchange your earned Choy Coins for instant wallet vouchers, prepaid mobile load, everyday gear, café treats, and Choy Pro VIP passes.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            {/* Small Agent On Duty Icon Button */}
            <button
              type="button"
              onClick={() => setDutyInfoOpen(true)}
              title={
                dutyStatus.onDutyAgents.length > 0
                  ? `Agent On Duty: ${dutyStatus.onDutyAgents.map((a) => `${a.userName} (${a.dutyStartTime}-${a.dutyEndTime})`).join(', ')}`
                  : 'View Agent On Duty & Cash-In / Cash-Out Rules'
              }
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#111C38] hover:bg-slate-100 dark:hover:bg-[#18264A] px-3 py-2.5 flex items-center gap-2 text-left transition-colors shrink-0"
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-lg shrink-0 ${
                  dutyStatus.onDutyAgents.length > 0
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                }`}
              >
                <UserCheck className="w-4 h-4" />
              </span>
              <div className="min-w-0 leading-tight">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Agent On Duty
                </div>
                <div className="text-xs font-bold text-slate-900 dark:text-white truncate max-w-[140px]">
                  {dutyStatus.onDutyAgents.length > 0
                    ? dutyStatus.onDutyAgents[0].userName
                    : 'Admin Desk'}
                </div>
              </div>
            </button>

            {/* Live Coin Balance Block */}
            <div className="rounded-xl bg-slate-50 dark:bg-[#111C38] border border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center justify-between sm:justify-start gap-4">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Available Balance</div>
                <div className="text-xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 leading-tight mt-0.5">
                  {coinsBalance.toLocaleString()} <span className="text-xs font-sans font-semibold">CHOY</span>
                </div>
              </div>
              {onOpenChoyCoins && (
                <button
                  type="button"
                  onClick={onOpenChoyCoins}
                  className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  Get Coins
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Agent On Duty & Admin-Only Cash-In / Cash-Out Modal */}
        {dutyInfoOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0A1124] p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-emerald-500" />
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Agent On Duty &amp; Cash-In / Cash-Out Desk
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDutyInfoOpen(false)}
                  className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Active On-Duty Agents */}
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Currently On Duty
                </div>
                {dutyStatus.onDutyAgents.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 text-xs text-slate-600 dark:text-slate-300">
                    No Agent is currently on duty. Admin handles Cash-In &amp; Cash-Out verification directly.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {dutyStatus.onDutyAgents.map((ag) => (
                      <div
                        key={ag.id}
                        className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <div className="font-extrabold text-slate-900 dark:text-white">{ag.userName}</div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-300">
                            Duty Hours: {ag.dutyStartTime}–{ag.dutyEndTime} ({ag.dutyDays})
                          </div>
                        </div>
                        <span className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">
                          ON DUTY
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Admin-Only Receiving Account for Cash-In */}
              {dutyStatus.adminReceivingAccounts && (
                <div className="rounded-xl border border-amber-400/50 bg-amber-50/80 dark:bg-amber-950/30 p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center gap-1.5 font-extrabold text-amber-900 dark:text-amber-200">
                    <ShieldCheck className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>Cash-In Receiving Account (Admin Official Account Only)</span>
                  </div>
                  <p className="text-[11px] text-amber-900/90 dark:text-amber-100/85">
                    {dutyStatus.adminReceivingAccounts.adminOnlyPolicy}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {dutyStatus.adminReceivingAccounts.gcashEnabled && (
                      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold uppercase text-sky-600 dark:text-sky-400">Admin GCash</div>
                          <div className="font-bold text-slate-900 dark:text-white truncate">
                            {dutyStatus.adminReceivingAccounts.gcashName}
                          </div>
                          <div className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                            {dutyStatus.adminReceivingAccounts.gcashNumber}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText(dutyStatus.adminReceivingAccounts!.gcashNumber);
                            setCopiedAccountKey('gcash');
                            window.setTimeout(() => setCopiedAccountKey(null), 1800);
                          }}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          {copiedAccountKey === 'gcash' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-slate-500" />
                          )}
                        </button>
                      </div>
                    )}
                    {dutyStatus.adminReceivingAccounts.mayaEnabled && (
                      <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">Admin Maya</div>
                          <div className="font-bold text-slate-900 dark:text-white truncate">
                            {dutyStatus.adminReceivingAccounts.mayaName}
                          </div>
                          <div className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                            {dutyStatus.adminReceivingAccounts.mayaNumber}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText(dutyStatus.adminReceivingAccounts!.mayaNumber);
                            setCopiedAccountKey('maya');
                            window.setTimeout(() => setCopiedAccountKey(null), 1800);
                          }}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          {copiedAccountKey === 'maya' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 text-slate-500" />
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Cash-Out Policy */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-3 text-xs text-slate-700 dark:text-slate-300">
                <strong className="text-slate-900 dark:text-white">Cash-Out Notice:</strong> When you submit a Cash-Out request, the Agent on duty coordinates directly with Admin to release payout from Admin&apos;s official account.
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                {onOpenPaymentTerminal && (
                  <button
                    type="button"
                    onClick={() => {
                      setDutyInfoOpen(false);
                      onOpenPaymentTerminal();
                    }}
                    className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                  >
                    Cash-In (Admin Account)
                  </button>
                )}
                {onOpenWallet && (
                  <button
                    type="button"
                    onClick={() => {
                      setDutyInfoOpen(false);
                      onOpenWallet();
                    }}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Cash-Out
                  </button>
                )}
                {(isAdmin || dutyStatus.isAgent) && onOpenAgentDesk && (
                  <button
                    type="button"
                    onClick={() => {
                      setDutyInfoOpen(false);
                      onOpenAgentDesk();
                    }}
                    className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold"
                  >
                    Open Agent Duty Desk
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Navigation & Controls Row */}
        <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#111C38]">
            <button
              type="button"
              onClick={() => switchMode('store')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeMode === 'store'
                  ? 'bg-white dark:bg-[#1D2D54] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Storefront
            </button>
            <button
              type="button"
              onClick={() => switchMode('orders')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeMode === 'orders'
                  ? 'bg-white dark:bg-[#1D2D54] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              My Redemptions{myOrders.length > 0 ? ` (${myOrders.length})` : ''}
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => switchMode('admin')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                  activeMode === 'admin'
                    ? 'bg-amber-500 text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Settings2 className="w-3.5 h-3.5" />
                Admin Store
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {isAdmin && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#111C38]">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                  {storeEnabled ? 'Store On' : 'Off · Coming Soon'}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={storeEnabled}
                  aria-label="Enable or disable CHOY STORE"
                  disabled={togglingStore}
                  onClick={() => void handleToggleStoreFeature(!storeEnabled)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-50 ${
                    storeEnabled ? 'bg-emerald-600' : 'bg-slate-400 dark:bg-slate-600'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
                      storeEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => void loadStoreData()}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
      </section>

      {/* Feedback Banner */}
      {notice && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm font-medium flex items-center justify-between gap-3 ${
            notice.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notice"
            className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ==================== STOREFRONT VIEW ==================== */}
      {activeMode === 'store' && (
        <section className="space-y-6">
          <FlashDealsAndVouchersBar
            unitMode="choy"
            flashItems={items
              .filter((it) => it.active)
              .map((it) => ({
                id: it.id,
                title: it.title,
                basePrice: it.coinCost,
                flashDealPercent: it.flashDealPercent,
                flashDealEndsAt: it.flashDealEndsAt,
                stock: it.stock,
              }))}
            onSelectFlashItem={(id) => {
              const found = items.find((x) => x.id === id);
              if (found) openRedeemModal(found);
            }}
          />

          {/* Search + Category Filter Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0F1A34] overflow-x-auto">
              {(
                [
                  { id: 'all', label: 'All Rewards' },
                  { id: 'vouchers', label: 'Vouchers & Load' },
                  { id: 'merch', label: 'Merch & Gear' },
                  { id: 'food', label: 'Food & Treats' },
                  { id: 'perks', label: 'VIP & Perks' },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    categoryFilter === cat.id
                      ? 'bg-white dark:bg-[#1E315E] text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-64 shrink-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search rewards..."
                className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/40"
              />
            </div>
          </div>

          {/* Product Grid */}
          {loading ? (
            <div className="rounded-2xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-slate-800 p-14 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
              <p className="text-sm font-medium">Loading CHOY STORE catalog...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-slate-800 p-12 text-center space-y-2">
              <ShoppingBag className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">No matching rewards found</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Try another category or clear your search filter.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredItems.map((item) => {
                const imgSrc = !failedImages[item.id] ? resolveItemImageSrc(item) : null;
                const flash = getFlashDiscountedAmount(item.coinCost, item.flashDealPercent, item.flashDealEndsAt, true);
                const effectiveCoinCost = flash.finalAmount;
                const canAfford = coinsBalance >= effectiveCoinCost;
                const isOutOfStock = item.stock <= 0;
                const shortfall = Math.max(0, effectiveCoinCost - coinsBalance);
                return (
                  <article
                    key={item.id}
                    className="group rounded-2xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    {/* 4:3 Studio Product Photography */}
                    <div className="aspect-[4/3] w-full bg-slate-100 dark:bg-[#111C38] overflow-hidden relative">
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          onError={() => setFailedImages((prev) => ({ ...prev, [item.id]: true }))}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 to-slate-200 dark:from-[#111C38] dark:to-[#0A1124] text-slate-500 dark:text-slate-400 p-4 text-center">
                          <Gift className="w-9 h-9 text-amber-500" />
                          <span className="text-xs font-semibold">{item.title}</span>
                        </div>
                      )}
                      {flash.isFlashActive && (
                        <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[10px] font-black shadow inline-flex items-center gap-1">
                          <Zap className="w-3 h-3" />
                          -{flash.discountPercent}% FLASH
                        </span>
                      )}
                    </div>

                    {/* Uniform Card Body */}
                    <div className="p-5 flex-1 flex flex-col">
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                        <span>{CATEGORY_META[item.category].label}</span>
                        <span aria-hidden="true">·</span>
                        <span>{FULFILLMENT_LABELS[item.fulfillmentKind]}</span>
                      </div>

                      <h2 className="mt-1.5 text-base font-bold text-slate-900 dark:text-white leading-snug">
                        {item.title}
                      </h2>

                      <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2 flex-1">
                        {item.description}
                      </p>

                      {/* Price & Stock Baseline */}
                      <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-end justify-between gap-3">
                        <div>
                          <div className="flex items-baseline gap-1.5 flex-wrap">
                            <span className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                              {effectiveCoinCost.toLocaleString()}{' '}
                              <span className="text-xs font-sans font-semibold text-amber-600 dark:text-amber-400">
                                CHOY
                              </span>
                            </span>
                            {flash.isFlashActive && (
                              <span className="text-xs font-mono line-through text-slate-400 tabular-nums">
                                {item.coinCost.toLocaleString()}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                            {isOutOfStock ? 'Out of stock' : `${item.stock.toLocaleString()} in stock`}
                            {!item.active && isAdmin ? ' · Hidden' : ''}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={isOutOfStock || (!item.active && !isAdmin)}
                          onClick={() => openRedeemModal(item)}
                          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-45 disabled:cursor-not-allowed ${
                            canAfford && !isOutOfStock
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                              : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          {isOutOfStock
                            ? 'Sold Out'
                            : canAfford
                            ? 'Redeem'
                            : `Need ${shortfall.toLocaleString()}`}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ==================== MY REDEMPTIONS VIEW ==================== */}
      {activeMode === 'orders' && (
        <section className="rounded-2xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">My Coin Redemptions</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Track your redeemed vouchers, delivery requests, and official redemption codes.
              </p>
            </div>
            <button
              type="button"
              onClick={() => switchMode('store')}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              Browse Store
            </button>
          </div>

          {myOrders.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Gift className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">No redemptions yet</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Redeem your Choy Coins in the Storefront to receive vouchers, load, merch, or VIP passes.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {myOrders.map((order) => {
                const statusInfo = formatStatusDisplay(order.status);
                const StatusIcon = statusInfo.Icon;
                return (
                  <div key={order.id} className="p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                            {order.redemptionCode}
                          </span>
                          <button
                            type="button"
                            onClick={() => void copyRedemptionCode(order.redemptionCode, order.id)}
                            className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
                            title="Copy redemption code"
                          >
                            {copiedCodeId === order.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{copiedCodeId === order.id ? 'Copied' : 'Copy'}</span>
                          </button>
                          <span aria-hidden="true">·</span>
                          <span>{new Date(order.createdAt).toLocaleString()}</span>
                        </div>

                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          {order.itemTitle}
                          {order.quantity > 1 ? ` × ${order.quantity}` : ''}
                        </div>

                        {order.recipientNote && (
                          <div className="text-xs text-slate-600 dark:text-slate-300">
                            Details: {order.recipientNote}
                          </div>
                        )}

                        {order.adminNote && (
                          <div className="text-xs text-emerald-700 dark:text-emerald-300">
                            Note: {order.adminNote}
                          </div>
                        )}
                      </div>

                      <div className="sm:text-right shrink-0 space-y-1">
                        <div className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                          −{order.totalCoins.toLocaleString()} CHOY
                        </div>
                        <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${statusInfo.textClass}`}>
                          <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>{statusInfo.label}</span>
                        </div>
                      </div>
                    </div>

                    {order.fulfillmentKind === 'manual' && (
                      <LiveOrderTrackerCard
                        orderId={order.id}
                        orderLabel={`${order.itemTitle}${order.quantity > 1 ? ` × ${order.quantity}` : ''}`}
                        mode="store"
                        status={order.status}
                        destinationText={order.recipientNote || 'Delivery / Claim'}
                        riderName={order.riderName}
                        riderPhone={order.riderPhone}
                        riderNote={order.riderNote}
                        etaMinutes={order.etaMinutes}
                        statusUpdatedAt={order.statusUpdatedAt}
                        onChatRiderSupport={onOpenSupportChat}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ==================== ADMIN STORE MANAGEMENT VIEW ==================== */}
      {activeMode === 'admin' && isAdmin && (
        <div className="space-y-6">
          {/* Add / Edit Item Form */}
          <form
            onSubmit={handleSaveStoreItem}
            className="rounded-2xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {editingItemId ? 'Edit CHOY STORE Reward' : 'Add New CHOY STORE Reward'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Configure Choy Coin pricing, inventory stock, instant wallet/VIP fulfillment, or physical delivery items.
                </p>
              </div>
              {editingItemId && (
                <button
                  type="button"
                  onClick={resetItemForm}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Reward Title *</label>
                <input
                  type="text"
                  required
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. ₱200 GCash Voucher or Choy Cap"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Category</label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as ChoyStoreCategory)}
                  className={inputClass}
                >
                  <option value="vouchers">Vouchers & Load</option>
                  <option value="merch">Merch & Gear</option>
                  <option value="food">Food & Treats</option>
                  <option value="perks">VIP & Perks</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Price in Choy Coins *</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={10000000}
                  value={formCoinCost}
                  onChange={(e) => setFormCoinCost(e.target.value)}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label className={labelClass}>Available Stock *</label>
                <input
                  type="number"
                  required
                  min={0}
                  max={100000}
                  value={formStock}
                  onChange={(e) => setFormStock(e.target.value)}
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div>
                <label className={labelClass}>Fulfillment Mode</label>
                <select
                  value={formFulfillment}
                  onChange={(e) => setFormFulfillment(e.target.value as ChoyStoreFulfillmentKind)}
                  className={inputClass}
                >
                  <option value="manual">Manual / Delivery Fulfillment</option>
                  <option value="wallet_credit">Instant Choy Wallet Credit (₱)</option>
                  <option value="pro_pass">Instant 30-Day Choy Pro VIP Pass</option>
                </select>
              </div>

              {formFulfillment === 'wallet_credit' ? (
                <div>
                  <label className={labelClass}>Instant Choy Wallet Credit Amount (₱)</label>
                  <input
                    type="number"
                    min={1}
                    max={100000}
                    step="0.01"
                    value={formWalletCreditPhp}
                    onChange={(e) => setFormWalletCreditPhp(e.target.value)}
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </div>
              ) : (
                <div>
                  <label className={labelClass}>Studio Image Preset</label>
                  <select
                    value={formImageKey}
                    onChange={(e) => setFormImageKey(e.target.value as ChoyStoreImageKey)}
                    className={inputClass}
                  >
                    {(Object.keys(IMAGE_PRESET_MAP) as ChoyStoreImageKey[]).map((key) => (
                      <option key={key} value={key}>
                        {IMAGE_PRESET_MAP[key].label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="md:col-span-2">
                <label className={labelClass}>Description</label>
                <textarea
                  rows={2}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Describe what the member receives and any claim instructions..."
                  className={inputClass}
                />
              </div>

              <div className="md:col-span-2 flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="flex-1">
                  <label className={labelClass}>Custom Photo URL (optional — overrides preset)</label>
                  <input
                    type="text"
                    value={formImageUrl}
                    onChange={(e) => setFormImageUrl(e.target.value)}
                    placeholder="https://... or upload an image"
                    className={inputClass}
                  />
                </div>
                <label className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#111C38] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0">
                  <Upload className="w-3.5 h-3.5" />
                  Upload Photo
                  <input type="file" accept="image/*" onChange={handleUploadCustomImage} className="hidden" />
                </label>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formActive}
                  onChange={(e) => setFormActive(e.target.checked)}
                  className="rounded border-slate-300 text-amber-500 focus:ring-amber-500"
                />
                Visible in CHOY STORE for members
              </label>

              <button
                type="submit"
                disabled={savingItem}
                className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold inline-flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                {savingItem ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                {editingItemId ? 'Save Changes' : 'Add Reward to Store'}
              </button>
            </div>
          </form>

          {/* Store Catalog Inventory */}
          <div className="rounded-2xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Store Catalog Inventory ({items.length})
              </h3>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{item.title}</div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                        {item.coinCost.toLocaleString()} CHOY
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Stock: {item.stock.toLocaleString()}</span>
                      <span aria-hidden="true">·</span>
                      <span>Redeemed: {item.redeemedCount.toLocaleString()}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.active ? 'Visible' : 'Hidden'}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {(() => {
                      const activeFlash = getFlashDiscountedAmount(
                        item.coinCost,
                        item.flashDealPercent,
                        item.flashDealEndsAt,
                        true
                      );
                      return (
                        <button
                          type="button"
                          disabled={busyItemId === item.id}
                          onClick={() => void handleToggleFlashDeal(item)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap transition ${
                            activeFlash.isFlashActive
                              ? 'bg-rose-600 hover:bg-rose-500 text-white'
                              : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-400/40'
                          }`}
                        >
                          <Zap className="w-3 h-3" />
                          <span>{activeFlash.isFlashActive ? `Stop -${activeFlash.discountPercent}%` : '20% Flash (12h)'}</span>
                        </button>
                      );
                    })()}
                    <button
                      type="button"
                      disabled={busyItemId === item.id}
                      onClick={() =>
                        void handleQuickItemPatch(item.id, { stock: item.stock + 10 }, `Added +10 stock to ${item.title}.`)
                      }
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      +10 Stock
                    </button>
                    <button
                      type="button"
                      disabled={busyItemId === item.id}
                      onClick={() =>
                        void handleQuickItemPatch(
                          item.id,
                          { active: !item.active },
                          `${item.title} is now ${!item.active ? 'visible' : 'hidden'}.`
                        )
                      }
                      className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {item.active ? 'Hide' : 'Show'}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEditingItem(item)}
                      className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Edit reward"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busyItemId === item.id}
                      onClick={() => void handleDeleteStoreItem(item.id, item.title)}
                      className="p-2 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50"
                      title="Delete reward"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Member Redemption Orders Queue */}
          <div className="rounded-2xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Member Redemption Orders ({filteredAdminOrders.length})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Fulfill pending physical/load orders or cancel to refund Choy Coins automatically.
                </p>
              </div>
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#111C38]">
                {(['all', 'pending', 'processing', 'fulfilled', 'cancelled'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderStatusFilter(st)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
                      orderStatusFilter === st
                        ? 'bg-white dark:bg-[#1E315E] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {filteredAdminOrders.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
                No redemption orders in this status yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredAdminOrders.map((order) => {
                  const statusInfo = formatStatusDisplay(order.status);
                  const StatusIcon = statusInfo.Icon;
                  return (
                    <div key={order.id} className="p-5 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-mono font-semibold text-slate-900 dark:text-white">
                              {order.redemptionCode}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {order.userName}
                              {order.userPhone ? ` (${order.userPhone})` : ''}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{new Date(order.createdAt).toLocaleString()}</span>
                          </div>
                          <div className="text-sm font-bold text-slate-900 dark:text-white">
                            {order.itemTitle}
                            {order.quantity > 1 ? ` × ${order.quantity}` : ''}
                          </div>
                          {order.recipientNote && (
                            <div className="text-xs text-slate-600 dark:text-slate-300">
                              Member details: {order.recipientNote}
                            </div>
                          )}
                        </div>
                        <div className="sm:text-right shrink-0 space-y-1">
                          <div className="text-sm font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
                            {order.totalCoins.toLocaleString()} CHOY
                          </div>
                          <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${statusInfo.textClass}`}>
                            <StatusIcon className="w-3.5 h-3.5" />
                            <span>{statusInfo.label}</span>
                          </div>
                        </div>
                      </div>

                      {order.status !== 'cancelled' && (
                        <div className="space-y-2 pt-1">
                          {order.fulfillmentKind === 'manual' && order.status !== 'fulfilled' && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                type="text"
                                value={adminOrderRiders[order.id]?.riderName ?? order.riderName ?? ''}
                                onChange={(e) =>
                                  setAdminOrderRiders((prev) => ({
                                    ...prev,
                                    [order.id]: { ...prev[order.id], riderName: e.target.value },
                                  }))
                                }
                                placeholder="Assign Rider (e.g. Kuya Marco)"
                                className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-[#111C38] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                              />
                              <input
                                type="number"
                                min="1"
                                max="240"
                                value={adminOrderRiders[order.id]?.etaMinutes ?? (order.etaMinutes !== undefined ? String(order.etaMinutes) : '')}
                                onChange={(e) =>
                                  setAdminOrderRiders((prev) => ({
                                    ...prev,
                                    [order.id]: { ...prev[order.id], etaMinutes: e.target.value },
                                  }))
                                }
                                placeholder="ETA minutes (e.g. 15)"
                                className="px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-[#111C38] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                              />
                            </div>
                          )}
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                          <input
                            type="text"
                            value={adminOrderNotes[order.id] ?? order.adminNote ?? ''}
                            onChange={(e) =>
                              setAdminOrderNotes((prev) => ({ ...prev, [order.id]: e.target.value }))
                            }
                            placeholder="Optional fulfillment note or tracking reference..."
                            className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#111C38] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
                          />
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {order.status === 'pending' && (
                              <button
                                type="button"
                                disabled={busyOrderId === order.id}
                                onClick={() => void handleUpdateOrderStatus(order.id, 'processing')}
                                className="px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold disabled:opacity-50"
                              >
                                Mark Processing
                              </button>
                            )}
                            {order.status !== 'fulfilled' && (
                              <button
                                type="button"
                                disabled={busyOrderId === order.id}
                                onClick={() => void handleUpdateOrderStatus(order.id, 'fulfilled')}
                                className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-50"
                              >
                                Mark Fulfilled
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busyOrderId === order.id}
                              onClick={() => void handleUpdateOrderStatus(order.id, 'cancelled')}
                              className="px-3 py-2 rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-xs font-semibold disabled:opacity-50"
                            >
                              Cancel &amp; Refund
                            </button>
                          </div>
                        </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== REDEMPTION CHECKOUT MODAL ==================== */}
      {selectedItem && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="choy-store-redeem-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0A1124] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            {confirmedOrder ? (
              <div className="p-6 space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Redemption Confirmed</span>
                    </div>
                    <h3 id="choy-store-redeem-title" className="text-lg font-bold text-slate-900 dark:text-white">
                      {confirmedOrder.itemTitle}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={closeRedeemModal}
                    aria-label="Close confirmation"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-[#111C38] border border-slate-200 dark:border-slate-800 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400">Redemption Code</span>
                    <button
                      type="button"
                      onClick={() => void copyRedemptionCode(confirmedOrder.redemptionCode, confirmedOrder.id)}
                      className="inline-flex items-center gap-1.5 text-sm font-mono font-bold text-slate-900 dark:text-white hover:text-amber-600 dark:hover:text-amber-400"
                    >
                      <span>{confirmedOrder.redemptionCode}</span>
                      {copiedCodeId === confirmedOrder.id ? (
                        <Check className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Coins Redeemed</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {confirmedOrder.totalCoins.toLocaleString()} CHOY
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Status</span>
                    <span className={`font-semibold ${formatStatusDisplay(confirmedOrder.status).textClass}`}>
                      {formatStatusDisplay(confirmedOrder.status).label}
                    </span>
                  </div>
                  {confirmedOrder.adminNote && (
                    <p className="pt-2 border-t border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300">
                      {confirmedOrder.adminNote}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      closeRedeemModal();
                      switchMode('orders');
                    }}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    View My Redemptions
                  </button>
                  <button
                    type="button"
                    onClick={closeRedeemModal}
                    className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmRedeem} className="p-6 space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {CATEGORY_META[selectedItem.category].label} · {FULFILLMENT_LABELS[selectedItem.fulfillmentKind]}
                    </div>
                    <h3 id="choy-store-redeem-title" className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                      {selectedItem.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={closeRedeemModal}
                    aria-label="Close modal"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{selectedItem.description}</p>

                {/* Quantity & Cost Summary */}
                <div className="rounded-xl bg-slate-50 dark:bg-[#111C38] border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Quantity</span>
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        disabled={redeemQty <= 1}
                        onClick={() => setRedeemQty((q) => Math.max(1, q - 1))}
                        aria-label="Decrease quantity"
                        className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0A1124] flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-40"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center font-mono font-bold tabular-nums text-sm text-slate-900 dark:text-white">
                        {redeemQty}
                      </span>
                      <button
                        type="button"
                        disabled={redeemQty >= maxRedeemQty}
                        onClick={() => setRedeemQty((q) => Math.min(maxRedeemQty, q + 1))}
                        aria-label="Increase quantity"
                        className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0A1124] flex items-center justify-center text-slate-700 dark:text-slate-200 disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-slate-200 dark:border-slate-700 space-y-1.5 text-xs">
                    {selectedFlashInfo?.isFlashActive && (
                      <div className="flex items-center justify-between text-rose-600 dark:text-rose-400 font-bold">
                        <span>Flash Deal Applied</span>
                        <span>-{selectedFlashInfo.discountPercent}% OFF</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Total Cost</span>
                      <span className="font-mono font-bold tabular-nums text-sm text-amber-600 dark:text-amber-400">
                        {selectedTotalCost.toLocaleString()} CHOY
                        {selectedFlashInfo?.isFlashActive && (
                          <span className="ml-1.5 text-[11px] line-through text-slate-400">
                            {(selectedItem.coinCost * redeemQty).toLocaleString()}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Balance After Redeem</span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          hasEnoughCoinsForSelected
                            ? 'text-slate-900 dark:text-slate-100'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {hasEnoughCoinsForSelected
                          ? `${(coinsBalance - selectedTotalCost).toLocaleString()} CHOY`
                          : `Short by ${(selectedTotalCost - coinsBalance).toLocaleString()} CHOY`}
                      </span>
                    </div>
                  </div>
                </div>

                {selectedItem.fulfillmentKind === 'manual' && (
                  <div>
                    <label className={labelClass}>Delivery / Mobile Number / Size Note *</label>
                    <textarea
                      rows={2}
                      required
                      value={recipientNote}
                      onChange={(e) => setRecipientNote(e.target.value)}
                      placeholder="Enter mobile number + network (for load) or delivery address / shirt size..."
                      className={inputClass}
                    />
                  </div>
                )}

                {!hasEnoughCoinsForSelected && (
                  <div className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl p-3 flex items-center justify-between gap-2">
                    <span>Not enough Choy Coins to redeem this item yet.</span>
                    {onOpenChoyCoins && (
                      <button
                        type="button"
                        onClick={() => {
                          closeRedeemModal();
                          onOpenChoyCoins();
                        }}
                        className="font-semibold underline whitespace-nowrap shrink-0"
                      >
                        Get Coins
                      </button>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={closeRedeemModal}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={redeeming || !hasEnoughCoinsForSelected || selectedItem.stock < redeemQty}
                    className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold inline-flex items-center gap-2 transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    {redeeming ? <Loader2 className="w-4 h-4 animate-spin" /> : <Coins className="w-4 h-4" />}
                    {redeeming ? 'Redeeming...' : 'Confirm Redemption'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
