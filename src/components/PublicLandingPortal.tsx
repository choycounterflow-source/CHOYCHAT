import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  Mail,
  MapPin,
  Menu,
  Moon,
  Phone,
  ShieldCheck,
  Store,
  Sun,
  Truck,
  UserPlus,
  X,
} from 'lucide-react';
import {
  CustomerRegistrationForm,
  type CustomerRegistrationPayload,
} from './CustomerRegistrationForm';
import { capturePendingReferralCodeFromUrl } from '../utils/deviceFingerprint';
import { PWAInstallButton } from './PWAInstallButton';
import { OfflineIndicator } from './OfflineIndicator';
import { PromoAdKitPanel } from './PromoAdKitPanel';
import promoAllInOneImg from '../assets/images/promo_poster_allinone_1796099796317.jpg';
import promoRewardsImg from '../assets/images/promo_poster_rewards_1796099796971.jpg';
import promoStoreImg from '../assets/images/promo_poster_store_1796099797008.jpg';

export type PublicBlogCategory =
  | 'CHOY CHAT'
  | 'CHOYFOOD'
  | 'CHOY INVEST'
  | 'CHOY DTR COMPUTE'
  | 'CHOY LOAN'
  | 'CHOY GAMES';

export interface PublicBlogPost {
  id: string;
  slug: string;
  title: string;
  category: PublicBlogCategory;
  excerpt: string;
  content: string;
  author: string;
  coverImage: string;
  readTimeMinutes: number;
  publishedAt: string;
}

const BLOG_CATEGORIES: PublicBlogCategory[] = [
  'CHOY CHAT',
  'CHOYFOOD',
  'CHOY INVEST',
  'CHOY DTR COMPUTE',
  'CHOY LOAN',
  'CHOY GAMES',
];

const BLOG_CATEGORY_META: Record<
  PublicBlogCategory,
  { issue: string; subtitle: string; accentClass: string; ctaLabel: string }
> = {
  'CHOY CHAT': {
    issue: '01',
    subtitle: 'Messaging · HD Video Calls · Community Feed',
    accentClass: 'text-[#0D4F2B] dark:text-emerald-400',
    ctaLabel: 'Open CHOY CHAT',
  },
  CHOYFOOD: {
    issue: '02',
    subtitle: 'Local Kitchens · Hot Delivery · Barkada Orders',
    accentClass: 'text-[#EA580C] dark:text-orange-400',
    ctaLabel: 'Order on CHOYFOOD',
  },
  'CHOY INVEST': {
    issue: '03',
    subtitle: 'Savings Plans · Yield Tracking · Portfolio Growth',
    accentClass: 'text-teal-700 dark:text-teal-400',
    ctaLabel: 'Explore CHOY INVEST',
  },
  'CHOY DTR COMPUTE': {
    issue: '04',
    subtitle: 'Daily Time Records · Overtime · Payroll Clarity',
    accentClass: 'text-indigo-700 dark:text-indigo-400',
    ctaLabel: 'Use CHOY DTR COMPUTE',
  },
  'CHOY LOAN': {
    issue: '05',
    subtitle: 'Community Credit · Amortization · PDF Receipts',
    accentClass: 'text-amber-700 dark:text-amber-400',
    ctaLabel: 'View CHOY LOAN',
  },
  'CHOY GAMES': {
    issue: '06',
    subtitle: 'Tong-Its Swipe Play · Live Swertres Draws',
    accentClass: 'text-rose-700 dark:text-rose-400',
    ctaLabel: 'Play CHOY GAMES',
  },
};

export interface FeaturedFoodDish {
  id: string;
  title: string;
  description: string;
  price: number;
  imageUrl: string;
  sellerName: string;
  stock: number;
}

const FALLBACK_FEATURED_FOOD: FeaturedFoodDish[] = [
  {
    id: 'dish-inasal-combo',
    title: 'Charcoal Chicken Inasal & Garlic Rice',
    description: 'Smoky marinated quarter chicken grilled to order, served hot with garlic rice, chicken oil, and spiced vinegar.',
    price: 165,
    imageUrl: '/assets/images/hero_local_food_delivery_1795763680017.jpg',
    sellerName: 'Choy Chat Grill Kitchen',
    stock: 24,
  },
  {
    id: 'dish-crispy-sisig',
    title: 'Sizzling Crispy Pork Sisig Platter',
    description: 'Golden chopped pork belly tossed with calamansi, red onions, and chili, packed in a vented kraft box to stay crisp.',
    price: 210,
    imageUrl: '/assets/images/blog_packaging_tips_1795763682155.jpg',
    sellerName: 'Neighborhood Ulam House',
    stock: 18,
  },
  {
    id: 'dish-batchoy-special',
    title: 'Special La Paz Beef Batchoy Bowl',
    description: 'Rich slow-simmered broth packed separately from fresh miki noodles, chicharon bits, and toasted garlic.',
    price: 145,
    imageUrl: '/assets/images/blog_restaurant_kitchen_1795763680437.jpg',
    sellerName: 'Tita Nena Noodle Bar',
    stock: 30,
  },
  {
    id: 'dish-barkada-bilao',
    title: 'Choy Chat Barkada Pancit & Lumpia Bilao',
    description: 'Family-sized stir-fried pancit canton-bihon paired with 20 crispy pork lumpia shanghai—perfect for group chat orders.',
    price: 540,
    imageUrl: '/assets/images/blog_packaging_tips_1795763682155.jpg',
    sellerName: 'Kusina Lokal on Choy Chat',
    stock: 10,
  },
];

const FALLBACK_PUBLIC_ARTICLES: PublicBlogPost[] = [
  {
    id: 'blog_choy_chat',
    slug: 'choy-chat-real-time-messaging-hd-video-calls-and-community-feed',
    title: 'CHOY CHAT: Private Neighborhood Messaging, HD Video Calls, and Live Community Feeds',
    category: 'CHOY CHAT',
    excerpt:
      'Stay close to family, coworkers, and your local community with instant messaging, crystal-clear video calls, voice notes, and a privacy-first display name system.',
    content:
      'CHOY CHAT was built around a simple promise: staying in touch with the people who matter most should feel fast, personal, and genuinely safe. Whether you are sending a quick morning check-in to family, sharing snapshots on the community newsfeed, or jumping into a face-to-face HD video call, every thread stays synchronized in real time across devices.\n\nUnlike noisy social networks that expose your personal details, CHOY CHAT separates your public Display Name from your encrypted verification profile. Friends and local sellers see only the name and profile photo you choose, while your sensitive verification records stay locked inside our admin-only security vault.\n\nFrom one-on-one conversations and group chats to instant media sharing and conversation cleanup controls, CHOY CHAT serves as the living heart of the entire Choy ecosystem—connecting everyday talk directly to food, savings, work tools, loans, and friendly games.',
    author: 'Choy Editorial Desk',
    coverImage: '/assets/images/blog_choy_chat_1795933733557.jpg',
    readTimeMinutes: 4,
    publishedAt: '2026-11-28T08:00:00.000Z',
  },
  {
    id: 'blog_choyfood',
    slug: 'choyfood-fresh-local-kitchens-and-direct-neighborhood-delivery',
    title: 'CHOYFOOD: Freshly Cooked Neighborhood Favorites Delivered Piping Hot to Your Door',
    category: 'CHOYFOOD',
    excerpt:
      'Discover charcoal-grilled chicken inasal, sizzling pork sisig, savory batchoy, and barkada bilaos cooked by trusted local kitchens and delivered fast while you chat.',
    content:
      'Hunger rarely waits until you finish your conversation. With CHOYFOOD built directly into the Choy platform, you can browse freshly cooked dishes from verified neighborhood kitchens without juggling extra apps or hidden platform markups.\n\nEvery partner kitchen prepares meals to order—packing crispy favorites in vented containers and keeping rich broths separate from noodles so every bite arrives just as the chef intended. Live order tracking and direct chat with community riders make gate landmarks and special requests effortless.\n\nPair your meal with Choy Wallet cashless checkout or QR pay for instant confirmation, whether you are ordering a solo lunch at work or coordinating a weekend barkada bilao for the whole family.',
    author: 'ChoyFood Culinary Desk',
    coverImage: '/assets/images/blog_choyfood_1795933734372.jpg',
    readTimeMinutes: 4,
    publishedAt: '2026-11-27T09:30:00.000Z',
  },
  {
    id: 'blog_choy_invest',
    slug: 'choy-invest-transparent-community-plans-and-steady-growth',
    title: 'CHOY INVEST: Building Steady Everyday Wealth with Transparent Portfolio Tracking',
    category: 'CHOY INVEST',
    excerpt:
      'Put your idle savings to work through clear, easy-to-follow investment plans, transparent yield schedules, and real-time portfolio growth visibility inside your Choy account.',
    content:
      'Growing your hard-earned money should never require confusing jargon or opaque spreadsheets. CHOY INVEST brings disciplined saving and structured investment plans right into the dashboard you already use every day.\n\nMembers can compare available plans side by side, review lock-in durations and projected returns up front, and monitor active holdings with clear payout timelines. Every deposit, maturity date, and earned return is recorded in an auditable ledger so you always know where your funds stand.\n\nWhether you are setting aside a portion of your monthly paycheck or reinvesting side-business earnings, CHOY INVEST helps turn consistent small contributions into meaningful long-term financial momentum.',
    author: 'Choy Wealth & Markets Desk',
    coverImage: '/assets/images/blog_choy_invest_1795933736095.jpg',
    readTimeMinutes: 5,
    publishedAt: '2026-11-26T10:15:00.000Z',
  },
  {
    id: 'blog_choy_dtr_compute',
    slug: 'choy-dtr-compute-accurate-daily-time-records-and-instant-payroll',
    title: 'CHOY DTR COMPUTE: Effortless Daily Time Records, Overtime Math, and Clean Payroll Summaries',
    category: 'CHOY DTR COMPUTE',
    excerpt:
      'Eliminate manual timesheet errors with automatic daily hours tracking, late and overtime calculation, shift logs, and export-ready pay period breakdowns.',
    content:
      'Tracking daily time-in, time-out, breaks, and overtime on paper notebooks or fragile spreadsheets costs teams hours every payday. CHOY DTR COMPUTE streamlines attendance logging and wage computation into a single reliable workspace.\n\nRecord morning and afternoon shifts, automatically calculate regular hours, overtime differentials, rest-day rates, and deductions, and review clean cutoff summaries before payroll day arrives. Both individual workers verifying their own pay and small business owners managing staff rosters gain total clarity.\n\nWith synchronized cloud storage and clear daily breakdowns, CHOY DTR COMPUTE ensures every minute worked is accurately counted and transparently paid.',
    author: 'Choy Productivity Desk',
    coverImage: '/assets/images/blog_choy_dtr_compute_1795933737355.jpg',
    readTimeMinutes: 4,
    publishedAt: '2026-11-25T11:00:00.000Z',
  },
  {
    id: 'blog_choy_loan',
    slug: 'choy-loan-fair-community-credit-amortization-and-smart-reminders',
    title: 'CHOY LOAN: Transparent Community Lending with Clear Calculators, Amortization, and PDF Receipts',
    category: 'CHOY LOAN',
    excerpt:
      'Access flexible 30 to 60-day community loans with 2% interest every 5 days (3% per 5 days beyond 30 days), balance paydown charts, 3-day due reminders, and downloadable PDF receipts.',
    content:
      'Unexpected bills, small-business restocking, and family milestones sometimes call for quick, trustworthy financial support. CHOY LOAN replaces guesswork with complete transparency from the very first calculation to the final paid installment.\n\nBefore applying, borrowers can test loan amounts and terms using the built-in Monthly Loan Payment Calculator. Once active, the Loan Payment History dashboard provides an interactive balance paydown chart, a full projected amortization schedule, recurring 3-day due-date alerts, and one-click official PDF receipts for every payment made.\n\nBacked by verified Philippine ID onboarding, direct bank or GCash QR settlement, and clear admin review, CHOY LOAN makes responsible borrowing straightforward and stress-free.',
    author: 'Choy Finance & Credit Desk',
    coverImage: '/assets/images/blog_choy_loan_1795933737827.jpg',
    readTimeMinutes: 5,
    publishedAt: '2026-11-24T08:45:00.000Z',
  },
  {
    id: 'blog_choy_games',
    slug: 'choy-games-tong-its-swipe-sorting-and-live-swertres-billiard-draws',
    title: 'CHOY GAMES: Classic Tong-Its Card Action and Live Swertres Billiard-Ball Draws',
    category: 'CHOY GAMES',
    excerpt:
      'Unwind with friends through smooth swipe-to-swap Tong-Its card play, smart group sorting, and authentic billiard-ball Swertres draw results updated with exact timestamps.',
    content:
      'Every great community needs a place to relax, share friendly competition, and celebrate lucky wins together. CHOY GAMES brings beloved Filipino pastimes directly into your Choy dashboard with crisp visuals and responsive controls.\n\nChallenge friends or practice your strategy in Tong-Its featuring intuitive swipe card swapping and one-tap group sorting so your hand is always organized for melds and sapaw plays. Meanwhile, follow live Swertres draws presented in vibrant billiard-ball style with exact draw dates and timestamps published cleanly on the community feed.\n\nWhether you have five minutes on a coffee break or a lively evening with the barkada, CHOY GAMES keeps the fun fair, social, and always one tap away.',
    author: 'Choy Games & Community Desk',
    coverImage: '/assets/images/blog_choy_games_1795933738609.jpg',
    readTimeMinutes: 4,
    publishedAt: '2026-11-23T14:00:00.000Z',
  },
];

type PublicPageId = 'home' | 'blog' | 'about' | 'contact' | 'privacy' | 'auth';

interface PublicLandingPortalProps {
  resolvedTheme: 'light' | 'dark';
  toggleLightDark: () => void;
  needsAdminSetup: boolean;
  storageMode: 'postgres' | 'memory';
  storageStatus: string;
  authMode: 'login' | 'register';
  setAuthMode: (mode: 'login' | 'register') => void;
  authName: string;
  setAuthName: (val: string) => void;
  authPhone: string;
  setAuthPhone: (val: string) => void;
  authPin: string;
  setAuthPin: (val: string) => void;
  showAuthPin: boolean;
  setShowAuthPin: React.Dispatch<React.SetStateAction<boolean>>;
  authSubmitting: boolean;
  loginError: string;
  setLoginError: (val: string) => void;
  onLoginSubmit: (e: React.FormEvent) => Promise<void>;
  onFirstRunAdminSubmit: (e: React.FormEvent) => Promise<void>;
  onCustomerRegisterSubmit: (payload: CustomerRegistrationPayload) => Promise<void>;
}

export const PublicLandingPortal: React.FC<PublicLandingPortalProps> = ({
  resolvedTheme,
  toggleLightDark,
  needsAdminSetup,
  storageMode,
  storageStatus,
  authMode,
  setAuthMode,
  authName,
  setAuthName,
  authPhone,
  setAuthPhone,
  authPin,
  setAuthPin,
  showAuthPin,
  setShowAuthPin,
  authSubmitting,
  loginError,
  setLoginError,
  onLoginSubmit,
  onFirstRunAdminSubmit,
  onCustomerRegisterSubmit,
}) => {
  const [page, setPage] = useState<PublicPageId>(() =>
    capturePendingReferralCodeFromUrl() ? 'auth' : 'home'
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (capturePendingReferralCodeFromUrl()) {
      setAuthMode('register');
    }
  }, [setAuthMode]);
  const [articles, setArticles] = useState<PublicBlogPost[]>(FALLBACK_PUBLIC_ARTICLES);
  const [featuredFood, setFeaturedFood] = useState<FeaturedFoodDish[]>(FALLBACK_FEATURED_FOOD);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedArticle, setSelectedArticle] = useState<PublicBlogPost | null>(null);

  // Contact form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactStatus, setContactStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    // Record public visit for Admin Visitor Counter
    fetch('/api/public/visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: JSON.stringify({ path: '/' }),
    }).catch(() => {});

    // Load dynamic blog articles + live featured Food Store dishes
    fetch('/api/public/blog')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.posts) && data.posts.length > 0) {
          const normalized: PublicBlogPost[] = data.posts.map((p: Record<string, unknown>) => {
            const rawCat = String(p.category || 'CHOY CHAT') as PublicBlogCategory;
            const validCat: PublicBlogCategory = BLOG_CATEGORIES.includes(rawCat)
              ? rawCat
              : 'CHOY CHAT';
            return {
              id: String(p.id || ''),
              slug: String(p.slug || ''),
              title: String(p.title || ''),
              category: validCat,
              excerpt: String(p.excerpt || ''),
              content: Array.isArray(p.content)
                ? p.content.map((para) => String(para || '').trim()).filter(Boolean).join('\n\n')
                : String(p.content || ''),
              author: String(p.author || 'Choy Editorial Desk'),
              coverImage: String(
                p.coverImage || '/assets/images/blog_choy_chat_1795933733557.jpg'
              ).replace(/^\/src\/assets\/images\//, '/assets/images/'),
              readTimeMinutes: Number(p.readTimeMinutes ?? p.readTimeMin ?? 4) || 4,
              publishedAt: String(p.publishedAt || new Date().toISOString()),
            };
          });
          setArticles(normalized);
        }
        if (data && Array.isArray(data.featuredFood) && data.featuredFood.length > 0) {
          setFeaturedFood(data.featuredFood as FeaturedFoodDish[]);
        }
      })
      .catch(() => {});
  }, []);

  const categories: Array<'All' | PublicBlogCategory> = ['All', ...BLOG_CATEGORIES];

  const filteredArticles = useMemo(() => {
    if (selectedCategory === 'All') return articles;
    return articles.filter((a) => a.category === selectedCategory);
  }, [articles, selectedCategory]);

  const openBlogByCategory = (cat: 'All' | PublicBlogCategory) => {
    setSelectedCategory(cat);
    setSelectedArticle(null);
    setPage('blog');
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateTo = (target: PublicPageId, authDefault?: 'login' | 'register') => {
    setPage(target);
    setSelectedArticle(null);
    setMobileNavOpen(false);
    if (authDefault) {
      setAuthMode(authDefault);
      setLoginError('');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openArticle = (article: PublicBlogPost) => {
    setSelectedArticle(article);
    setPage('blog');
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactStatus(null);
    setContactSubmitting(true);
    try {
      const res = await fetch('/api/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body: JSON.stringify({
          name: contactName.trim(),
          email: contactEmail.trim(),
          subject: contactSubject.trim(),
          message: contactMessage.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Could not send your message. Please check all fields.');
      }
      setContactStatus({
        type: 'ok',
        text: data.message || 'Thank you! Your inquiry has been received by the Choy Chat support team.',
      });
      setContactName('');
      setContactEmail('');
      setContactSubject('');
      setContactMessage('');
    } catch (err: unknown) {
      setContactStatus({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to send message.',
      });
    } finally {
      setContactSubmitting(false);
    }
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    } catch {
      return 'Nov 2026';
    }
  };

  return (
    <div
      className="min-h-screen bg-[#FAF9F6] dark:bg-[#040717] text-slate-900 dark:text-slate-100 flex flex-col"
      style={{ fontFamily: "'DM Sans', system-ui, -apple-system, sans-serif" }}
    >
      {/* Semantic Header — Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-16 bg-[#FAF9F6]/95 dark:bg-[#060C1F]/95 backdrop-blur border-b border-slate-200 dark:border-[#1A294B]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          {/* Left: Single-element brand wordmark */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <img
              src="/pwa-192x192.png"
              alt="Choy Chat"
              className="w-8 h-8 rounded-lg object-cover border border-blue-500/45 shadow-xs"
            />
            <span
              className="text-lg font-extrabold tracking-tight text-slate-950 dark:text-white"
              style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
            >
              Choy Chat
            </span>
          </button>

          {/* Center: 5 single-line nav links */}
          <nav aria-label="Primary Navigation" className="hidden md:flex items-center gap-6">
            {(
              [
                { id: 'home', label: 'Home' },
                { id: 'blog', label: 'Blog' },
                { id: 'about', label: 'About Us' },
                { id: 'contact', label: 'Contact Us' },
                { id: 'privacy', label: 'Privacy & Terms' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition ${
                  page === item.id
                    ? 'text-[#0D4F2B] dark:text-emerald-400 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right: 1 Primary CTA + Theme Toggle / Mobile Menu */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleLightDark}
              aria-label={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition"
            >
              {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('auth', needsAdminSetup ? undefined : 'login')}
              className="px-4 py-2 rounded-lg bg-[#0D4F2B] hover:bg-[#0A3E22] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-sm font-semibold whitespace-nowrap shrink-0 transition"
            >
              {needsAdminSetup ? 'Admin Setup' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label="Toggle Menu"
              className="md:hidden p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileNavOpen && (
          <nav
            aria-label="Mobile Navigation"
            className="md:hidden bg-[#FAF9F6] dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 px-4 py-3 space-y-1 shadow-lg"
          >
            {(
              [
                { id: 'home', label: 'Home' },
                { id: 'blog', label: 'Blog & Community Stories' },
                { id: 'about', label: 'About Us' },
                { id: 'contact', label: 'Contact Us' },
                { id: 'privacy', label: 'Privacy Policy & Terms of Service' },
                { id: 'auth', label: needsAdminSetup ? 'First-Run Admin Setup' : 'Sign In / Register' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                  page === item.id
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-[#0D4F2B] dark:text-emerald-300 font-semibold'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      {/* Semantic Main Content */}
      <main className="flex-1">
        {/* ================================================================ */}
        {/* HOME PAGE                                                        */}
        {/* ================================================================ */}
        {page === 'home' && (
          <>
            {/* Editorial Hero Section */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-16 lg:pb-20">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                <div className="lg:col-span-6 space-y-6">
                  <p className="text-xs font-semibold uppercase tracking-widest text-[#0D4F2B] dark:text-emerald-400">
                    Private Chat · Local Food · Choy Wallet · CHOY STORE Rewards
                  </p>
                  <h1
                    className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-slate-950 dark:text-white text-balance"
                    style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                  >
                    Chat, order local food, and earn real rewards in one fast app.
                  </h1>
                  <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                    Choy Chat brings private messaging, HD video calls, neighborhood kitchens, Choy Wallet, and CHOY STORE gift redemptions together—plus automatic Invite &amp; Earn coins and free VIP Crown coupons.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => navigateTo('auth', 'register')}
                      className="px-6 py-3 rounded-xl bg-[#EA580C] hover:bg-[#DC4F08] text-white text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap transition"
                    >
                      <span>Create Free Account</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <a
                      href="#promo-ad-kit"
                      className="px-6 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-slate-400 text-slate-900 dark:text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap transition"
                    >
                      <BookOpen className="w-4 h-4 text-[#0D4F2B] dark:text-emerald-400" />
                      <span>Download Promo Posters</span>
                    </a>
                  </div>

                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-4 max-w-lg">
                    <div>
                      <div className="text-xl font-extrabold text-slate-950 dark:text-white font-mono tabular-nums">
                        120 CHOY
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">First 3 Invites Reward</div>
                    </div>
                    <div>
                      <div className="text-xl font-extrabold text-slate-950 dark:text-white font-mono tabular-nums">
                        2 Free
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">1-Mo VIP Crowns (4th &amp; 5th)</div>
                    </div>
                    <div>
                      <div className="text-xl font-extrabold text-slate-950 dark:text-white font-mono tabular-nums">
                        100%
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">Admin-Verified Cash-In</div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <figure className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 shadow-sm">
                    <img
                      src={promoAllInOneImg}
                      alt="Friends enjoying freshly cooked local food and drinks while sharing Choy Chat together"
                      referrerPolicy="no-referrer"
                      className="w-full aspect-[4/3] object-cover"
                    />
                  </figure>
                </div>
              </div>
            </section>

            {/* Why Customers Switch to Choy Chat — High-Converting Visual Campaign */}
            <section
              aria-labelledby="why-join-heading"
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 space-y-10"
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-t border-slate-200 dark:border-slate-800 pt-10">
                <div className="space-y-2 max-w-2xl">
                  <div className="text-xs font-semibold text-[#0D4F2B] dark:text-emerald-400">
                    <span>Why Join Choy Chat</span>
                    <span className="mx-2 text-slate-400" aria-hidden="true">·</span>
                    <span>Real Rewards</span>
                    <span className="mx-2 text-slate-400" aria-hidden="true">·</span>
                    <span>Verified Security</span>
                  </div>
                  <h2
                    id="why-join-heading"
                    className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white text-balance"
                    style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                  >
                    More than a messenger—every chat, order, and invite works for you.
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('auth', 'register')}
                  className="px-5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-2 whitespace-nowrap self-start md:self-auto transition"
                >
                  <span>Join Choy Chat Free</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Asymmetric 2-Column Proof Grid: Invite & Earn + CHOY STORE */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Left Marquee Card (7 cols): Invite & Earn Reward Ladder */}
                <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between">
                  <div className="relative aspect-[16/9] bg-slate-900 overflow-hidden">
                    <img
                      src={promoRewardsImg}
                      alt="Gold Choy reward coins and emerald metallic VIP Crown card on dark stone"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent" />
                    <div className="absolute bottom-4 left-5 right-5 space-y-1">
                      <div className="text-xs font-semibold text-amber-300">
                        01. Invite &amp; Earn · Automatic Achievement Table
                      </div>
                      <h3
                        className="text-xl sm:text-2xl font-extrabold text-white text-balance"
                        style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                      >
                        Invite 5 Friends, Claim 120 Coins &amp; 2 Free Monthly VIP Crowns
                      </h3>
                    </div>
                  </div>
                  <div className="p-5 sm:p-6 space-y-4">
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      Every friend who signs up with your code on a unique device automatically unlocks rewards inside your Achievement Table—including Crown coupons you can activate whenever you choose.
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                      {[
                        { step: '1st Invite', reward: '20 Coins' },
                        { step: '2nd Invite', reward: '40 Coins' },
                        { step: '3rd Invite', reward: '60 Coins' },
                        { step: '4th Invite', reward: '1-Mo Starter' },
                        { step: '5th Invite', reward: '1-Mo Enterprise' },
                      ].map((tier) => (
                        <div key={tier.step} className="py-1">
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">{tier.step}</div>
                          <div className="text-xs font-bold font-mono tabular-nums text-slate-950 dark:text-amber-300 mt-0.5">
                            {tier.reward}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Card (5 cols): CHOY STORE & Verified Desk */}
                <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between">
                  <div className="relative aspect-[4/3] bg-slate-900 overflow-hidden">
                    <img
                      src={promoStoreImg}
                      alt="CHOY STORE redeemable rewards including matte tumbler, hoodie, cafe box, and voucher card"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
                    <div className="absolute bottom-4 left-5 right-5 space-y-1">
                      <div className="text-xs font-semibold text-emerald-300">
                        02. CHOY STORE · Real Redemptions
                      </div>
                      <h3
                        className="text-xl font-extrabold text-white text-balance"
                        style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                      >
                        Redeem Coins for Load, GCash Vouchers &amp; Merch
                      </h3>
                    </div>
                  </div>
                  <div className="p-5 sm:p-6 space-y-3">
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      Exchange Choy Coins directly inside CHOY STORE with live order tracking, unique claim codes, on-duty Agent assistance, and Admin-only official Cash-In receiving accounts.
                    </p>
                    <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400">Cash-In Safety</span>
                      <span className="font-semibold text-[#0D4F2B] dark:text-emerald-400">
                        Official Admin Account Only
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Embedded Shareable Promo Posters & Copy Kit */}
              <div id="promo-ad-kit" className="pt-4 scroll-mt-20">
                <PromoAdKitPanel
                  onCreateAccount={() => navigateTo('auth', 'register')}
                />
              </div>
            </section>

            {/* Three Core Platform Pillars */}
            <section
              aria-labelledby="pillars-heading"
              className="bg-white dark:bg-slate-900/60 border-y border-slate-200 dark:border-slate-800 py-14"
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
                <div className="max-w-2xl space-y-2">
                  <h2
                    id="pillars-heading"
                    className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white"
                    style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                  >
                    Built for everyday neighborhood ordering and community trust
                  </h2>
                  <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
                    Every workflow in Choy Chat is engineered to keep local kitchens busy, riders supported, and customer identity data strictly protected.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
                    <Lock className="w-6 h-6 text-[#0D4F2B] dark:text-emerald-400" />
                    <h3 className="text-lg font-bold text-slate-950 dark:text-white">
                      Private ID &amp; Display Name Shield
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      Restaurants and delivery riders only see your chosen Display Name. Your Valid ID and real profile photo are stored in a private bucket accessible solely by authorized administrators for fraud prevention.
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
                    <Store className="w-6 h-6 text-[#EA580C]" />
                    <h3 className="text-lg font-bold text-slate-950 dark:text-white">
                      Independent Neighborhood Kitchens
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      Order home-cooked dishes, grilled favorites, snacks, and local marketplace goods with transparent delivery fees and real-time order confirmation.
                    </p>
                  </div>

                  <div className="rounded-2xl bg-[#FAF9F6] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
                    <Truck className="w-6 h-6 text-sky-600 dark:text-sky-400" />
                    <h3 className="text-lg font-bold text-slate-950 dark:text-white">
                      Community Riders &amp; Direct Chat
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      Coordinate gate landmarks, cashless wallet payments, and delivery timing directly in-app with community riders who know your streets.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Editorial Magazine Blog Section on Homepage — 6 Dedicated Choy Blogs */}
            <section
              aria-labelledby="home-blog-heading"
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12"
            >
              {/* Editorial Masthead */}
              <div className="border-t-2 border-slate-950 dark:border-white pt-6 pb-5 border-b border-slate-200 dark:border-slate-800 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                  <span>THE CHOY JOURNAL · SIX DEDICATED ECOSYSTEM BLOGS</span>
                  <span>EDITION 01 · 2026</span>
                </div>
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div className="space-y-1.5 max-w-2xl">
                    <h2
                      id="home-blog-heading"
                      className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950 dark:text-white"
                      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                    >
                      Six Stories Powering Everyday Community Life
                    </h2>
                    <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300">
                      Explore dedicated dispatches covering CHOY CHAT, CHOYFOOD, CHOY INVEST, CHOY DTR COMPUTE, CHOY LOAN, and CHOY GAMES.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openBlogByCategory('All')}
                    className="text-sm font-semibold text-[#0D4F2B] dark:text-emerald-400 hover:underline inline-flex items-center gap-1.5 pb-1"
                  >
                    <span>Open Full Journal</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {/* 6-Blog Direct Directory Strip (Underline Editorial Tabs, Zero Pills) */}
                <div className="flex items-center gap-x-6 gap-y-2 flex-wrap pt-2 border-t border-slate-200/80 dark:border-slate-800/80">
                  {BLOG_CATEGORIES.map((cat) => {
                    const meta = BLOG_CATEGORY_META[cat];
                    const matchingArticle = articles.find((a) => a.category === cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => (matchingArticle ? openArticle(matchingArticle) : openBlogByCategory(cat))}
                        className="group py-1 text-xs font-bold tracking-wider uppercase text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white inline-flex items-center gap-1.5 transition"
                      >
                        <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                          {meta.issue}
                        </span>
                        <span className="border-b border-transparent group-hover:border-current pb-0.5">
                          {cat}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Cover Story Spread (01 — CHOY CHAT) */}
              {articles[0] && (() => {
                const lead = articles[0];
                const leadMeta = BLOG_CATEGORY_META[lead.category] || BLOG_CATEGORY_META['CHOY CHAT'];
                return (
                  <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch border-b border-slate-200 dark:border-slate-800 pb-12">
                    <button
                      type="button"
                      onClick={() => openArticle(lead)}
                      className="lg:col-span-7 block w-full overflow-hidden rounded-2xl bg-slate-200 dark:bg-slate-800 text-left group"
                    >
                      <img
                        src={lead.coverImage}
                        alt={lead.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full aspect-[16/9] object-cover group-hover:scale-[1.02] transition duration-500"
                      />
                    </button>
                    <div className="lg:col-span-5 flex flex-col justify-between py-1 space-y-6">
                      <div className="space-y-4">
                        <div className="flex items-baseline justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                          <span className={`text-xs font-extrabold uppercase tracking-[0.18em] ${leadMeta.accentClass}`}>
                            {lead.category}
                          </span>
                          <span className="font-mono text-2xl font-light text-slate-300 dark:text-slate-700 tabular-nums">
                            {leadMeta.issue}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          <span>{leadMeta.subtitle}</span>
                          <span className="mx-2">·</span>
                          <time dateTime={lead.publishedAt}>{formatDate(lead.publishedAt)}</time>
                          <span className="mx-2">·</span>
                          <span>{lead.readTimeMinutes} min read</span>
                        </p>
                        <h3
                          className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white leading-[1.15]"
                          style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                        >
                          <button
                            type="button"
                            onClick={() => openArticle(lead)}
                            className="text-left hover:text-[#0D4F2B] dark:hover:text-emerald-400 transition"
                          >
                            {lead.title}
                          </button>
                        </h3>
                        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                          {lead.excerpt}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          By <strong className="font-semibold text-slate-800 dark:text-slate-200">{lead.author}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => openArticle(lead)}
                          className="text-xs font-bold uppercase tracking-wider text-slate-950 dark:text-white hover:text-[#0D4F2B] dark:hover:text-emerald-400 inline-flex items-center gap-1.5 border-b-2 border-slate-950 dark:border-white hover:border-[#0D4F2B] dark:hover:border-emerald-400 pb-0.5 transition"
                        >
                          <span>Read Dispatch</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })()}

              {/* Issues 02 & 03 — Two-Column Feature Spread (CHOYFOOD & CHOY INVEST) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10 border-b border-slate-200 dark:border-slate-800 pb-12">
                {articles.slice(1, 3).map((post, idx) => {
                  const meta = BLOG_CATEGORY_META[post.category] || {
                    issue: String(idx + 2).padStart(2, '0'),
                    subtitle: 'Choy Ecosystem',
                    accentClass: 'text-[#0D4F2B] dark:text-emerald-400',
                    ctaLabel: 'Explore',
                  };
                  return (
                    <article key={post.id} className="flex flex-col space-y-4 group">
                      <button
                        type="button"
                        onClick={() => openArticle(post)}
                        className="block w-full overflow-hidden rounded-xl bg-slate-200 dark:bg-slate-800 text-left"
                      >
                        <img
                          src={post.coverImage}
                          alt={post.title}
                          referrerPolicy="no-referrer"
                          className="w-full aspect-[16/9] object-cover group-hover:scale-[1.02] transition duration-500"
                        />
                      </button>
                      <div className="flex-1 flex flex-col justify-between space-y-4">
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className={`font-extrabold uppercase tracking-[0.16em] ${meta.accentClass}`}>
                              {meta.issue} · {post.category}
                            </span>
                            <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                              {post.readTimeMinutes} min read
                            </span>
                          </div>
                          <h3
                            className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950 dark:text-white leading-snug"
                            style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                          >
                            <button
                              type="button"
                              onClick={() => openArticle(post)}
                              className="text-left hover:text-[#0D4F2B] dark:hover:text-emerald-400 transition"
                            >
                              {post.title}
                            </button>
                          </h3>
                          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                            {post.excerpt}
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-3 border-t border-slate-200/80 dark:border-slate-800 text-xs">
                          <span className="text-slate-500 dark:text-slate-400">
                            {formatDate(post.publishedAt)} · {post.author}
                          </span>
                          <button
                            type="button"
                            onClick={() => openArticle(post)}
                            className="font-bold text-slate-900 dark:text-white hover:text-[#0D4F2B] dark:hover:text-emerald-400 inline-flex items-center gap-1"
                          >
                            <span>Read</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Issues 04, 05 & 06 — Three-Column Editorial Row (CHOY DTR COMPUTE, CHOY LOAN, CHOY GAMES) */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {articles.slice(3, 6).map((post, idx) => {
                  const meta = BLOG_CATEGORY_META[post.category] || {
                    issue: String(idx + 4).padStart(2, '0'),
                    subtitle: 'Choy Ecosystem',
                    accentClass: 'text-[#0D4F2B] dark:text-emerald-400',
                    ctaLabel: 'Explore',
                  };
                  return (
                    <article
                      key={post.id}
                      className="flex flex-col space-y-3.5 group md:border-r md:last:border-r-0 md:pr-6 md:last:pr-0 border-slate-200 dark:border-slate-800"
                    >
                      <button
                        type="button"
                        onClick={() => openArticle(post)}
                        className="block w-full overflow-hidden rounded-xl bg-slate-200 dark:bg-slate-800 text-left"
                      >
                        <img
                          src={post.coverImage}
                          alt={post.title}
                          referrerPolicy="no-referrer"
                          className="w-full aspect-[16/10] object-cover group-hover:scale-[1.03] transition duration-500"
                        />
                      </button>
                      <div className="flex-1 flex flex-col justify-between space-y-3">
                        <div className="space-y-2">
                          <div className="text-[11px] font-extrabold uppercase tracking-[0.16em] flex items-center justify-between gap-2">
                            <span className={meta.accentClass}>
                              {meta.issue} · {post.category}
                            </span>
                            <span className="font-mono font-normal text-slate-400">
                              {post.readTimeMinutes}m
                            </span>
                          </div>
                          <h3 className="text-lg font-bold text-slate-950 dark:text-white leading-snug">
                            <button
                              type="button"
                              onClick={() => openArticle(post)}
                              className="text-left hover:text-[#0D4F2B] dark:hover:text-emerald-400 transition"
                            >
                              {post.title}
                            </button>
                          </h3>
                          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                            {post.excerpt}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => openArticle(post)}
                          className="text-xs font-bold text-slate-900 dark:text-white hover:text-[#0D4F2B] dark:hover:text-emerald-400 inline-flex items-center gap-1 pt-1"
                        >
                          <span>Read full blog</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* CHOYFOOD Live Kitchen Showcase Strip */}
              <div className="pt-8 border-t border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#EA580C]">
                      CHOYFOOD LIVE MENU PREVIEW
                    </p>
                    <h3
                      className="text-xl font-bold text-slate-950 dark:text-white"
                      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                    >
                      Fresh Dishes Ready to Order Inside CHOYFOOD
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo('auth', 'register')}
                    className="text-xs font-semibold text-[#EA580C] hover:underline inline-flex items-center gap-1"
                  >
                    <span>Sign In to Order</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {featuredFood.slice(0, 4).map((dish) => (
                    <article
                      key={dish.id}
                      className="rounded-xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col"
                    >
                      <img
                        src={dish.imageUrl}
                        alt={dish.title}
                        referrerPolicy="no-referrer"
                        className="w-full aspect-[4/3] object-cover bg-slate-100 dark:bg-slate-800"
                      />
                      <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                        <div className="space-y-1">
                          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                            {dish.sellerName}
                          </div>
                          <h4 className="text-sm font-bold text-slate-950 dark:text-white leading-snug">
                            {dish.title}
                          </h4>
                          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                            {dish.description}
                          </p>
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                          <span className="text-sm font-extrabold text-[#0D4F2B] dark:text-emerald-400 font-mono tabular-nums">
                            ₱{Number(dish.price || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                          <button
                            type="button"
                            onClick={() => navigateTo('auth', 'login')}
                            className="text-xs font-semibold text-[#EA580C] hover:underline"
                          >
                            Order now
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </section>

            {/* Bottom Call to Action */}
            <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
              <div className="rounded-3xl bg-[#0D4F2B] text-white p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <h2
                    className="text-2xl sm:text-3xl font-bold tracking-tight"
                    style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                  >
                    Ready to order from your neighborhood favorites?
                  </h2>
                  <p className="text-sm sm:text-base text-emerald-100 leading-relaxed">
                    Create your privacy-protected customer account in under two minutes with a public Display Name, optional OTP-ready cellphone setup, and admin-only encrypted ID verification.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigateTo('auth', 'register')}
                    className="px-6 py-3 rounded-xl bg-white text-[#0D4F2B] hover:bg-emerald-50 font-bold text-sm transition"
                  >
                    Register Now
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('auth', 'login')}
                    className="px-6 py-3 rounded-xl bg-emerald-900/60 hover:bg-emerald-900 border border-emerald-400/40 text-white font-semibold text-sm transition"
                  >
                    Member Sign In
                  </button>
                </div>
              </div>
            </section>
          </>
        )}

        {/* ================================================================ */}
        {/* THE CHOY JOURNAL — EDITORIAL BLOG LISTING & ARTICLE READER        */}
        {/* ================================================================ */}
        {page === 'blog' && (
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
            {selectedArticle ? (() => {
              const activeMeta =
                BLOG_CATEGORY_META[selectedArticle.category] || BLOG_CATEGORY_META['CHOY CHAT'];
              const paragraphs = selectedArticle.content.split(/\n\n+/).filter(Boolean);
              const otherArticles = articles.filter((a) => a.id !== selectedArticle.id).slice(0, 6);
              return (
                <article className="space-y-10">
                  <div className="max-w-3xl mx-auto space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                      <button
                        type="button"
                        onClick={() => setSelectedArticle(null)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 hover:text-[#0D4F2B] dark:hover:text-emerald-400 transition"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>All 6 Ecosystem Blogs</span>
                      </button>
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                        ISSUE {activeMeta.issue} · THE CHOY JOURNAL
                      </span>
                    </div>

                    <header className="space-y-4">
                      <div className="text-xs flex flex-wrap items-center gap-x-2 gap-y-1 text-slate-500 dark:text-slate-400">
                        <span className={`font-extrabold uppercase tracking-[0.18em] ${activeMeta.accentClass}`}>
                          {selectedArticle.category}
                        </span>
                        <span>·</span>
                        <span>{activeMeta.subtitle}</span>
                      </div>

                      <h1
                        className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-950 dark:text-white leading-[1.1]"
                        style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                      >
                        {selectedArticle.title}
                      </h1>

                      <p className="text-lg sm:text-xl text-slate-600 dark:text-slate-300 leading-relaxed">
                        {selectedArticle.excerpt}
                      </p>

                      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
                        <div>
                          By <strong className="font-semibold text-slate-900 dark:text-white">{selectedArticle.author}</strong>
                        </div>
                        <div className="flex items-center gap-2 font-mono">
                          <time dateTime={selectedArticle.publishedAt}>
                            {formatDate(selectedArticle.publishedAt)}
                          </time>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" /> {selectedArticle.readTimeMinutes} min read
                          </span>
                        </div>
                      </div>
                    </header>
                  </div>

                  <figure className="max-w-5xl mx-auto space-y-2.5">
                    <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-800">
                      <img
                        src={selectedArticle.coverImage}
                        alt={selectedArticle.title}
                        referrerPolicy="no-referrer"
                        className="w-full aspect-[16/9] object-cover"
                      />
                    </div>
                    <figcaption className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2 px-1">
                      <span>{selectedArticle.category} — {activeMeta.subtitle}</span>
                      <span className="font-mono">Choy Journal Photography</span>
                    </figcaption>
                  </figure>

                  <div className="max-w-3xl mx-auto space-y-6 text-base sm:text-lg leading-8 text-slate-800 dark:text-slate-200">
                    {paragraphs.map((para, idx) => (
                      <p
                        key={idx}
                        className={
                          idx === 0
                            ? 'first-letter:text-5xl first-letter:font-extrabold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-none first-letter:text-[#0D4F2B] dark:first-letter:text-emerald-400'
                            : ''
                        }
                      >
                        {para}
                      </p>
                    ))}
                  </div>

                  {/* Editorial Callout Bar */}
                  <div className="max-w-3xl mx-auto pt-8 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className={`text-xs font-extrabold uppercase tracking-[0.18em] ${activeMeta.accentClass}`}>
                        {selectedArticle.category}
                      </p>
                      <p className="text-sm text-slate-600 dark:text-slate-300">
                        Sign in or register free to access {selectedArticle.category} inside your Choy dashboard.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateTo('auth', 'register')}
                      className="px-5 py-2.5 rounded-xl bg-[#0D4F2B] hover:bg-[#0A3E22] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-sm font-semibold transition"
                    >
                      {activeMeta.ctaLabel}
                    </button>
                  </div>

                  {/* Continue Reading: Other Choy Ecosystem Blogs */}
                  {otherArticles.length > 0 && (
                    <div className="pt-10 border-t-2 border-slate-950 dark:border-white space-y-6">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h2
                          className="text-xl font-extrabold tracking-tight text-slate-950 dark:text-white"
                          style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                        >
                          Continue Reading — More from The Choy Journal
                        </h2>
                        <button
                          type="button"
                          onClick={() => setSelectedArticle(null)}
                          className="text-xs font-bold uppercase tracking-wider text-[#0D4F2B] dark:text-emerald-400 hover:underline"
                        >
                          View All Dispatches
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {otherArticles.map((post) => {
                          const m = BLOG_CATEGORY_META[post.category] || BLOG_CATEGORY_META['CHOY CHAT'];
                          return (
                            <button
                              key={post.id}
                              type="button"
                              onClick={() => openArticle(post)}
                              className="text-left group space-y-2.5 border-t border-slate-200 dark:border-slate-800 pt-4"
                            >
                              <div className={`text-[11px] font-extrabold uppercase tracking-[0.16em] ${m.accentClass}`}>
                                {m.issue} · {post.category}
                              </div>
                              <div className="text-base font-bold text-slate-950 dark:text-white group-hover:text-[#0D4F2B] dark:group-hover:text-emerald-400 leading-snug transition">
                                {post.title}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                {formatDate(post.publishedAt)} · {post.readTimeMinutes} min read
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </article>
              );
            })() : (
              <>
                {/* Magazine Masthead Header */}
                <header className="space-y-6">
                  <div className="border-y-2 border-slate-950 dark:border-white py-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">
                      <span>THE CHOY JOURNAL · OFFICIAL ECOSYSTEM PUBLICATION</span>
                      <span>6 DEDICATED BLOGS · EDITION 01</span>
                    </div>
                    <h1
                      className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-950 dark:text-white"
                      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                    >
                      Choy Ecosystem Stories &amp; Guides
                    </h1>
                    <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-3xl">
                      One dedicated editorial blog for every pillar of the platform: CHOY CHAT, CHOYFOOD, CHOY INVEST, CHOY DTR COMPUTE, CHOY LOAN, and CHOY GAMES.
                    </p>
                  </div>

                  {/* Clean Horizontal Editorial Category Navigation (Underline Indicator, Zero Pills) */}
                  <nav
                    aria-label="Blog Categories"
                    className="flex items-center gap-x-6 gap-y-2 flex-wrap border-b border-slate-200 dark:border-slate-800"
                  >
                    {categories.map((cat) => {
                      const isActive = selectedCategory === cat;
                      const issue = cat === 'All' ? null : BLOG_CATEGORY_META[cat].issue;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setSelectedCategory(cat)}
                          className={`pb-3 text-xs font-bold uppercase tracking-[0.14em] border-b-2 -mb-px transition inline-flex items-center gap-1.5 ${
                            isActive
                              ? 'border-[#0D4F2B] dark:border-emerald-400 text-[#0D4F2B] dark:text-emerald-400'
                              : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                          }`}
                        >
                          {issue && <span className="font-mono text-[10px] opacity-65">{issue}</span>}
                          <span>{cat === 'All' ? 'All 6 Blogs' : cat}</span>
                        </button>
                      );
                    })}
                  </nav>
                </header>

                {/* Magazine Layout when viewing All 6 Blogs */}
                {selectedCategory === 'All' ? (
                  <div className="space-y-14">
                    {/* 01 — Lead Full-Width Editorial Spread */}
                    {filteredArticles[0] && (() => {
                      const lead = filteredArticles[0];
                      const meta = BLOG_CATEGORY_META[lead.category] || BLOG_CATEGORY_META['CHOY CHAT'];
                      return (
                        <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch border-b border-slate-200 dark:border-slate-800 pb-12">
                          <button
                            type="button"
                            onClick={() => openArticle(lead)}
                            className="lg:col-span-7 block w-full overflow-hidden rounded-2xl bg-slate-200 dark:bg-slate-800 text-left group"
                          >
                            <img
                              src={lead.coverImage}
                              alt={lead.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full aspect-[16/9] object-cover group-hover:scale-[1.02] transition duration-500"
                            />
                          </button>
                          <div className="lg:col-span-5 flex flex-col justify-between py-1 space-y-6">
                            <div className="space-y-4">
                              <div className="flex items-baseline justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                                <span className={`text-xs font-extrabold uppercase tracking-[0.18em] ${meta.accentClass}`}>
                                  {lead.category}
                                </span>
                                <span className="font-mono text-3xl font-light text-slate-300 dark:text-slate-700 tabular-nums">
                                  {meta.issue}
                                </span>
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 flex-wrap">
                                <span>{meta.subtitle}</span>
                                <span>·</span>
                                <time dateTime={lead.publishedAt}>{formatDate(lead.publishedAt)}</time>
                                <span>·</span>
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3" /> {lead.readTimeMinutes} min
                                </span>
                              </div>
                              <h2
                                className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white leading-[1.15]"
                                style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                              >
                                <button
                                  type="button"
                                  onClick={() => openArticle(lead)}
                                  className="text-left hover:text-[#0D4F2B] dark:hover:text-emerald-400 transition"
                                >
                                  {lead.title}
                                </button>
                              </h2>
                              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                                {lead.excerpt}
                              </p>
                            </div>
                            <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800">
                              <span className="text-xs text-slate-500 dark:text-slate-400">
                                By <strong className="font-semibold text-slate-800 dark:text-slate-200">{lead.author}</strong>
                              </span>
                              <button
                                type="button"
                                onClick={() => openArticle(lead)}
                                className="text-xs font-bold uppercase tracking-wider text-slate-950 dark:text-white hover:text-[#0D4F2B] dark:hover:text-emerald-400 inline-flex items-center gap-1.5 border-b-2 border-slate-950 dark:border-white hover:border-[#0D4F2B] dark:hover:border-emerald-400 pb-0.5 transition"
                              >
                                <span>Read Cover Story</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })()}

                    {/* 02 & 03 — Two-Column Editorial Feature Pair */}
                    {filteredArticles.length > 1 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 border-b border-slate-200 dark:border-slate-800 pb-12">
                        {filteredArticles.slice(1, 3).map((post, idx) => {
                          const meta = BLOG_CATEGORY_META[post.category] || {
                            issue: String(idx + 2).padStart(2, '0'),
                            subtitle: 'Choy Ecosystem',
                            accentClass: 'text-[#0D4F2B] dark:text-emerald-400',
                            ctaLabel: 'Explore',
                          };
                          return (
                            <article key={post.id} className="flex flex-col space-y-4 group">
                              <button
                                type="button"
                                onClick={() => openArticle(post)}
                                className="block w-full overflow-hidden rounded-xl bg-slate-200 dark:bg-slate-800 text-left"
                              >
                                <img
                                  src={post.coverImage}
                                  alt={post.title}
                                  referrerPolicy="no-referrer"
                                  className="w-full aspect-[16/9] object-cover group-hover:scale-[1.02] transition duration-500"
                                />
                              </button>
                              <div className="flex-1 flex flex-col justify-between space-y-4">
                                <div className="space-y-2.5">
                                  <div className="flex items-center justify-between text-xs">
                                    <span className={`font-extrabold uppercase tracking-[0.16em] ${meta.accentClass}`}>
                                      {meta.issue} · {post.category}
                                    </span>
                                    <span className="text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                                      {post.readTimeMinutes} min read
                                    </span>
                                  </div>
                                  <h2
                                    className="text-xl sm:text-2xl font-bold tracking-tight text-slate-950 dark:text-white leading-snug"
                                    style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => openArticle(post)}
                                      className="text-left hover:text-[#0D4F2B] dark:hover:text-emerald-400 transition"
                                    >
                                      {post.title}
                                    </button>
                                  </h2>
                                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                    {post.excerpt}
                                  </p>
                                </div>
                                <div className="flex items-center justify-between pt-3 border-t border-slate-200/80 dark:border-slate-800 text-xs">
                                  <span className="text-slate-500 dark:text-slate-400">
                                    {formatDate(post.publishedAt)} · {post.author}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => openArticle(post)}
                                    className="font-bold text-slate-950 dark:text-white hover:text-[#0D4F2B] dark:hover:text-emerald-400 inline-flex items-center gap-1"
                                  >
                                    <span>Read blog</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}

                    {/* 04, 05 & 06 — Three-Column Editorial Dispatch Row */}
                    {filteredArticles.length > 3 && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {filteredArticles.slice(3, 6).map((post, idx) => {
                          const meta = BLOG_CATEGORY_META[post.category] || {
                            issue: String(idx + 4).padStart(2, '0'),
                            subtitle: 'Choy Ecosystem',
                            accentClass: 'text-[#0D4F2B] dark:text-emerald-400',
                            ctaLabel: 'Explore',
                          };
                          return (
                            <article
                              key={post.id}
                              className="flex flex-col space-y-3.5 group md:border-r md:last:border-r-0 md:pr-6 md:last:pr-0 border-slate-200 dark:border-slate-800"
                            >
                              <button
                                type="button"
                                onClick={() => openArticle(post)}
                                className="block w-full overflow-hidden rounded-xl bg-slate-200 dark:bg-slate-800 text-left"
                              >
                                <img
                                  src={post.coverImage}
                                  alt={post.title}
                                  referrerPolicy="no-referrer"
                                  className="w-full aspect-[16/10] object-cover group-hover:scale-[1.03] transition duration-500"
                                />
                              </button>
                              <div className="flex-1 flex flex-col justify-between space-y-3">
                                <div className="space-y-2">
                                  <div className="text-[11px] font-extrabold uppercase tracking-[0.16em] flex items-center justify-between gap-2">
                                    <span className={meta.accentClass}>
                                      {meta.issue} · {post.category}
                                    </span>
                                    <span className="font-mono font-normal text-slate-400">
                                      {post.readTimeMinutes}m
                                    </span>
                                  </div>
                                  <h2 className="text-lg font-bold text-slate-950 dark:text-white leading-snug">
                                    <button
                                      type="button"
                                      onClick={() => openArticle(post)}
                                      className="text-left hover:text-[#0D4F2B] dark:hover:text-emerald-400 transition"
                                    >
                                      {post.title}
                                    </button>
                                  </h2>
                                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                                    {post.excerpt}
                                  </p>
                                </div>
                                <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-800 text-xs">
                                  <time dateTime={post.publishedAt} className="text-slate-500 dark:text-slate-400">
                                    {formatDate(post.publishedAt)}
                                  </time>
                                  <button
                                    type="button"
                                    onClick={() => openArticle(post)}
                                    className="font-bold text-slate-950 dark:text-white hover:text-[#0D4F2B] dark:hover:text-emerald-400 inline-flex items-center gap-1"
                                  >
                                    <span>Read</span>
                                    <ArrowRight className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    )}

                    {/* Extra Admin-Published Articles Archive (if more than 6 exist) */}
                    {filteredArticles.length > 6 && (
                      <div className="pt-8 border-t border-slate-200 dark:border-slate-800 space-y-5">
                        <h2 className="text-xs font-extrabold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                          Latest Community Dispatches
                        </h2>
                        <div className="divide-y divide-slate-200 dark:divide-slate-800 border-t border-b border-slate-200 dark:border-slate-800">
                          {filteredArticles.slice(6).map((post) => {
                            const meta = BLOG_CATEGORY_META[post.category] || BLOG_CATEGORY_META['CHOY CHAT'];
                            return (
                              <article
                                key={post.id}
                                className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                              >
                                <div className="space-y-1 max-w-2xl">
                                  <div className="text-xs flex items-center gap-2 text-slate-500 dark:text-slate-400">
                                    <span className={`font-extrabold uppercase tracking-[0.15em] ${meta.accentClass}`}>
                                      {post.category}
                                    </span>
                                    <span>·</span>
                                    <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
                                    <span>·</span>
                                    <span>{post.readTimeMinutes} min read</span>
                                  </div>
                                  <h3 className="text-lg font-bold text-slate-950 dark:text-white">
                                    <button
                                      type="button"
                                      onClick={() => openArticle(post)}
                                      className="text-left hover:text-[#0D4F2B] dark:hover:text-emerald-400 transition"
                                    >
                                      {post.title}
                                    </button>
                                  </h3>
                                  <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                                    {post.excerpt}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => openArticle(post)}
                                  className="shrink-0 text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white hover:text-[#0D4F2B] dark:hover:text-emerald-400 inline-flex items-center gap-1"
                                >
                                  <span>Read article</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              </article>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  /* Focused Single-Pillar Magazine View (CHOY CHAT / CHOYFOOD / CHOY INVEST / CHOY DTR COMPUTE / CHOY LOAN / CHOY GAMES) */
                  <div className="space-y-10">
                    {filteredArticles.length === 0 ? (
                      <div className="py-16 text-center space-y-3 border border-slate-200 dark:border-slate-800 rounded-2xl">
                        <p className="text-sm text-slate-600 dark:text-slate-300">
                          No articles found in {selectedCategory} yet.
                        </p>
                        <button
                          type="button"
                          onClick={() => setSelectedCategory('All')}
                          className="text-xs font-bold uppercase tracking-wider text-[#0D4F2B] dark:text-emerald-400 hover:underline"
                        >
                          Show all 6 Choy blogs
                        </button>
                      </div>
                    ) : (
                      filteredArticles.map((post) => {
                        const meta = BLOG_CATEGORY_META[post.category] || BLOG_CATEGORY_META['CHOY CHAT'];
                        return (
                          <article
                            key={post.id}
                            className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch border-b border-slate-200 dark:border-slate-800 pb-10"
                          >
                            <button
                              type="button"
                              onClick={() => openArticle(post)}
                              className="lg:col-span-7 block w-full overflow-hidden rounded-2xl bg-slate-200 dark:bg-slate-800 text-left group"
                            >
                              <img
                                src={post.coverImage}
                                alt={post.title}
                                referrerPolicy="no-referrer"
                                className="w-full h-full aspect-[16/9] object-cover group-hover:scale-[1.02] transition duration-500"
                              />
                            </button>
                            <div className="lg:col-span-5 flex flex-col justify-between py-1 space-y-5">
                              <div className="space-y-3.5">
                                <div className="flex items-baseline justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                                  <span className={`text-xs font-extrabold uppercase tracking-[0.18em] ${meta.accentClass}`}>
                                    {post.category}
                                  </span>
                                  <span className="font-mono text-2xl font-light text-slate-300 dark:text-slate-700">
                                    {meta.issue}
                                  </span>
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                  <span>{meta.subtitle}</span>
                                  <span className="mx-2">·</span>
                                  <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
                                  <span className="mx-2">·</span>
                                  <span>{post.readTimeMinutes} min read</span>
                                </div>
                                <h2
                                  className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white leading-tight"
                                  style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                                >
                                  <button
                                    type="button"
                                    onClick={() => openArticle(post)}
                                    className="text-left hover:text-[#0D4F2B] dark:hover:text-emerald-400 transition"
                                  >
                                    {post.title}
                                  </button>
                                </h2>
                                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                                  {post.excerpt}
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                  By <strong className="font-semibold text-slate-800 dark:text-slate-200">{post.author}</strong>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => openArticle(post)}
                                  className="px-5 py-2.5 rounded-xl bg-[#0D4F2B] hover:bg-[#0A3E22] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                                >
                                  <span>Read Full Blog</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })
                    )}
                  </div>
                )}

                {/* CHOYFOOD Highlight Strip at Footer of Blog Page */}
                {(selectedCategory === 'All' || selectedCategory === 'CHOYFOOD') && (
                  <section aria-labelledby="blog-food-menu-heading" className="pt-8 border-t border-slate-200 dark:border-slate-800 space-y-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#EA580C]">
                          CHOYFOOD PARTNER KITCHENS
                        </p>
                        <h2
                          id="blog-food-menu-heading"
                          className="text-xl font-bold text-slate-950 dark:text-white"
                          style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                        >
                          Featured Food Available Today on CHOYFOOD
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => navigateTo('auth', 'register')}
                        className="text-xs font-semibold text-[#EA580C] hover:underline inline-flex items-center gap-1"
                      >
                        <span>Create Account to Order</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {featuredFood.slice(0, 4).map((dish) => (
                        <article
                          key={dish.id}
                          className="rounded-xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col"
                        >
                          <img
                            src={dish.imageUrl}
                            alt={dish.title}
                            referrerPolicy="no-referrer"
                            className="w-full aspect-[4/3] object-cover bg-slate-100 dark:bg-slate-800"
                          />
                          <div className="p-3.5 flex-1 flex flex-col justify-between space-y-2.5">
                            <div className="space-y-1">
                              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                                {dish.sellerName}
                              </div>
                              <h3 className="text-sm font-bold text-slate-950 dark:text-white leading-snug">
                                {dish.title}
                              </h3>
                              <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                                {dish.description}
                              </p>
                            </div>
                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                              <span className="text-sm font-extrabold text-[#0D4F2B] dark:text-emerald-400 font-mono tabular-nums">
                                ₱{Number(dish.price || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </span>
                              <button
                                type="button"
                                onClick={() => navigateTo('auth', 'login')}
                                className="text-xs font-semibold text-[#EA580C] hover:underline"
                              >
                                Order
                              </button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}
          </section>
        )}

        {/* ================================================================ */}
        {/* ABOUT US PAGE                                                    */}
        {/* ================================================================ */}
        {page === 'about' && (
          <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
            <header className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#0D4F2B] dark:text-emerald-400">
                About Choy Chat
              </p>
              <h1
                className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950 dark:text-white"
                style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
              >
                Connecting local diners, neighborhood kitchens, and trusted riders safely.
              </h1>
              <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Choy Chat started with a simple goal: give local communities a dependable food ordering, marketplace, and group messaging platform that respects customer privacy and champions independent kitchens.
              </p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <article className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
                <h2 className="text-lg font-bold text-slate-950 dark:text-white">Our Mission</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  We empower small family restaurants, local food stalls, and community riders with modern mobile-first ordering tools, transparent delivery fees, and reliable digital wallets—without hiding them behind impersonal call centers.
                </p>
              </article>

              <article className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3">
                <h2 className="text-lg font-bold text-slate-950 dark:text-white">Privacy by Architecture</h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Fraud prevention should never compromise your public privacy. Every customer uses a chosen Display Name for orders and feeds, while verification IDs and real names are encrypted at rest inside an Admin-only vault.
                </p>
              </article>
            </div>

            <article className="rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2">
              <img
                src="/assets/images/blog_restaurant_kitchen_1795763680437.jpg"
                alt="Local chef preparing fresh meals for community delivery"
                referrerPolicy="no-referrer"
                className="w-full h-full min-h-[240px] object-cover"
              />
              <div className="p-6 sm:p-8 flex flex-col justify-center space-y-3">
                <h2 className="text-xl font-bold text-slate-950 dark:text-white">
                  Partnering with Local Kitchens &amp; Riders
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Are you a neighborhood restaurant owner or reliable delivery rider? Reach out via our Contact Us page to onboard your kitchen menu or join our local delivery fleet.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => navigateTo('contact')}
                    className="px-4 py-2.5 rounded-xl bg-[#0D4F2B] hover:bg-[#0A3E22] text-white text-xs font-semibold transition"
                  >
                    Contact Our Team
                  </button>
                </div>
              </div>
            </article>
          </section>
        )}

        {/* ================================================================ */}
        {/* CONTACT US PAGE                                                  */}
        {/* ================================================================ */}
        {page === 'contact' && (
          <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
            <header className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#0D4F2B] dark:text-emerald-400">
                Contact Us
              </p>
              <h1
                className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950 dark:text-white"
                style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
              >
                Get in touch with Choy Chat Support
              </h1>
              <p className="text-base text-slate-600 dark:text-slate-300 max-w-2xl">
                Questions about customer verification, restaurant onboarding, rider partnerships, or data privacy? Send us a message below.
              </p>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4">
                  <h2 className="text-lg font-bold text-slate-950 dark:text-white">Support Channels</h2>
                  <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
                    <div className="flex items-start gap-3">
                      <Mail className="w-4 h-4 text-[#0D4F2B] dark:text-emerald-400 mt-1 shrink-0" />
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">Email Support</div>
                        <div>support@choychat.local</div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Phone className="w-4 h-4 text-[#0D4F2B] dark:text-emerald-400 mt-1 shrink-0" />
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">Operations Hours</div>
                        <div>Monday – Sunday, 7:00 AM – 10:00 PM PHT</div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <MapPin className="w-4 h-4 text-[#0D4F2B] dark:text-emerald-400 mt-1 shrink-0" />
                      <div>
                        <div className="font-semibold text-slate-900 dark:text-white">Service Area</div>
                        <div>Local Neighborhood Food Delivery &amp; Community Commerce Network</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7">
                <form
                  onSubmit={handleContactSubmit}
                  className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4"
                >
                  <h2 className="text-lg font-bold text-slate-950 dark:text-white">Send an Inquiry</h2>

                  {contactStatus && (
                    <div
                      className={`rounded-xl px-4 py-3 text-xs font-medium flex items-center gap-2 ${
                        contactStatus.type === 'ok'
                          ? 'bg-emerald-50 dark:bg-emerald-950/70 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200'
                          : 'bg-rose-50 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{contactStatus.text}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="contact-name" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Your Name *
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Juan Dela Cruz"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                    <div>
                      <label htmlFor="contact-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Email Address *
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-subject" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Topic
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      value={contactSubject}
                      onChange={(e) => setContactSubject(e.target.value)}
                      placeholder="Restaurant Partnership, Rider Application, or Account Support"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      Message *
                    </label>
                    <textarea
                      id="contact-message"
                      required
                      rows={5}
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder="Tell us how we can help..."
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF9F6] dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={contactSubmitting}
                    className="px-6 py-2.5 rounded-xl bg-[#0D4F2B] hover:bg-[#0A3E22] text-white text-sm font-semibold transition disabled:opacity-50"
                  >
                    {contactSubmitting ? 'Sending...' : 'Send Message'}
                  </button>
                </form>
              </div>
            </div>
          </section>
        )}

        {/* ================================================================ */}
        {/* PRIVACY POLICY & TERMS OF SERVICE PAGE                           */}
        {/* ================================================================ */}
        {page === 'privacy' && (
          <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
            <header className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-6">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#0D4F2B] dark:text-emerald-400">
                Legal &amp; Data Protection
              </p>
              <h1
                className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-950 dark:text-white"
                style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
              >
                Privacy Policy &amp; Terms of Service
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Effective Date: November 2026 · Choy Chat Local Food Delivery &amp; Community Commerce
              </p>
            </header>

            <section className="space-y-3">
              <h2 className="text-xl font-bold text-slate-950 dark:text-white">
                1. Private Storage of Valid IDs &amp; Real Profile Pictures
              </h2>
              <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                When you register or verify your account for food ordering, any uploaded Valid ID and Real Profile Picture are stored inside a strictly PRIVATE storage bucket (<code>public = false</code>). Regular users, other customers, partner restaurants, and delivery riders have zero read or download access to these files. Only verified platform Administrators (<code>role = &apos;admin&apos;</code>) may access these records through authenticated server-side inspection strictly for fraud prevention and account safety.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl font-bold text-slate-950 dark:text-white">
                2. Separation of Public Display Name &amp; Encrypted Real Name
              </h2>
              <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                Your chosen Display Name / Username is used across public feeds, chat rooms, restaurant order tickets, and delivery handoffs. Your legal Real Name is encrypted using AES-256-GCM at rest inside an Admin-only database column and is never shared publicly or disclosed to merchants and riders.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl font-bold text-slate-950 dark:text-white">
                3. Data Retention &amp; Automated Cleanup
              </h2>
              <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                To minimize data retention and maintain lean server performance, Choy Chat routinely purges abandoned guest carts, expired session tokens and temporary cookies, and system error logs older than 30 days.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl font-bold text-slate-950 dark:text-white">
                4. Terms of Service &amp; Acceptable Use
              </h2>
              <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                By creating an account on Choy Chat, you agree to provide accurate verification details when requested for ordering privileges, treat partner restaurants and delivery riders respectfully, honor confirmed food orders, and refrain from fraudulent disputes or unauthorized scraping. Accounts violating community safety standards may be suspended pending administrative review.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl font-bold text-slate-950 dark:text-white">
                5. Consent &amp; Contact for Privacy Requests
              </h2>
              <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">
                You may request an update or deletion of your verification documents at any time by contacting our Privacy Team via the Contact Us page.
              </p>
            </section>
          </article>
        )}

        {/* ================================================================ */}
        {/* SIGN IN / CUSTOMER REGISTRATION / FIRST-RUN ADMIN SETUP          */}
        {/* ================================================================ */}
        {page === 'auth' && (
          <section className="max-w-lg mx-auto px-4 sm:px-6 py-10">
            <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-5">
              <div className="space-y-1.5 text-center">
                <h1
                  className="text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white"
                  style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                >
                  {needsAdminSetup
                    ? 'First-Run Admin Setup'
                    : authMode === 'register'
                    ? 'Customer Registration'
                    : 'Sign In to Choy Chat'}
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {needsAdminSetup
                    ? 'Claim your primary Administrator account with your phone number and secret PIN.'
                    : authMode === 'register'
                    ? 'Use a public Display Name while keeping your Valid ID & Real Profile Photo private.'
                    : 'Enter your registered cellphone number and account PIN.'}
                </p>
              </div>

              {needsAdminSetup ? (
                <form onSubmit={onFirstRunAdminSubmit} className="space-y-4 text-xs">
                  {loginError && (
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200 text-center">
                      {loginError}
                    </div>
                  )}
                  {storageMode !== 'postgres' && (
                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 leading-relaxed">
                      Storage status: {storageStatus}. Set <code>DATABASE_URL</code> in environment settings for permanent PostgreSQL persistence.
                    </div>
                  )}
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Admin Name</label>
                    <input
                      type="text"
                      required
                      placeholder="Choy Admin"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF9F6] dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Admin Phone Number</label>
                    <input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      required
                      placeholder="09XX XXX XXXX"
                      value={authPhone}
                      onChange={(e) => setAuthPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#FAF9F6] dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Create Admin PIN (min. 4 chars)</label>
                    <div className="relative">
                      <input
                        type={showAuthPin ? 'text' : 'password'}
                        required
                        minLength={4}
                        placeholder="Enter your secret PIN..."
                        value={authPin}
                        onChange={(e) => setAuthPin(e.target.value)}
                        className="w-full px-3.5 py-2.5 pr-10 bg-[#FAF9F6] dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAuthPin((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500"
                      >
                        {showAuthPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={authSubmitting}
                    className="w-full py-3 rounded-xl bg-[#0D4F2B] hover:bg-[#0A3E22] text-white font-bold text-sm flex items-center justify-center gap-2 transition disabled:opacity-60"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{authSubmitting ? 'Setting up Admin...' : 'Claim Admin Account'}</span>
                  </button>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('login');
                        setLoginError('');
                      }}
                      className={`py-2 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition ${
                        authMode === 'login'
                          ? 'bg-[#0D4F2B] text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Sign In</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('register');
                        setLoginError('');
                      }}
                      className={`py-2 rounded-lg font-semibold flex items-center justify-center gap-1.5 transition ${
                        authMode === 'register'
                          ? 'bg-[#0D4F2B] text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Register</span>
                    </button>
                  </div>

                  {authMode === 'register' ? (
                    <CustomerRegistrationForm
                      appName="Choy Chat"
                      submitting={authSubmitting}
                      errorMsg={loginError}
                      onSubmit={onCustomerRegisterSubmit}
                      onOpenPrivacyPolicy={() => navigateTo('privacy')}
                    />
                  ) : (
                    <form onSubmit={onLoginSubmit} className="space-y-4">
                      {loginError && (
                        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-xs font-medium text-rose-800 dark:text-rose-200">
                          {loginError}
                        </div>
                      )}
                      <div>
                        <label htmlFor="login-phone" className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                          Cellphone Number
                        </label>
                        <input
                          id="login-phone"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          required
                          placeholder="09XX XXX XXXX"
                          value={authPhone}
                          onChange={(e) => setAuthPhone(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-[#FAF9F6] dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                      <div>
                        <label htmlFor="login-pin" className="block text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1">
                          Account PIN
                        </label>
                        <div className="relative">
                          <input
                            id="login-pin"
                            type={showAuthPin ? 'text' : 'password'}
                            required
                            minLength={4}
                            placeholder="Enter your PIN"
                            value={authPin}
                            onChange={(e) => setAuthPin(e.target.value)}
                            className="w-full px-3.5 py-2.5 pr-10 bg-[#FAF9F6] dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          />
                          <button
                            type="button"
                            onClick={() => setShowAuthPin((v) => !v)}
                            aria-label={showAuthPin ? 'Hide PIN' : 'Show PIN'}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500"
                          >
                            {showAuthPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                      <button
                        type="submit"
                        disabled={authSubmitting}
                        className="w-full py-3 rounded-xl bg-[#0D4F2B] hover:bg-[#0A3E22] dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white font-bold text-sm transition disabled:opacity-60"
                      >
                        {authSubmitting ? 'Signing in...' : 'Sign In'}
                      </button>
                    </form>
                  )}
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                <PWAInstallButton fullWidth />
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Semantic Footer */}
      <footer className="bg-white dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
          <div className="space-y-2.5">
            <div
              className="text-base font-extrabold text-slate-950 dark:text-white"
              style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
            >
              Choy Chat
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Local food delivery, neighborhood marketplace, and privacy-first community messaging with admin-only encrypted ID protection.
            </p>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Explore
            </div>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              <li>
                <button type="button" onClick={() => navigateTo('home')} className="hover:text-slate-950 dark:hover:text-white">
                  Home
                </button>
              </li>
              <li>
                <button type="button" onClick={() => openBlogByCategory('All')} className="hover:text-slate-950 dark:hover:text-white">
                  The Choy Journal (6 Blogs)
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigateTo('about')} className="hover:text-slate-950 dark:hover:text-white">
                  About Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigateTo('contact')} className="hover:text-slate-950 dark:hover:text-white">
                  Contact Us
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Trust &amp; Legal
            </div>
            <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              <li>
                <button type="button" onClick={() => navigateTo('privacy')} className="hover:text-slate-950 dark:hover:text-white">
                  Privacy Policy &amp; Terms of Service
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigateTo('auth', 'register')} className="hover:text-slate-950 dark:hover:text-white">
                  Customer Registration
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigateTo('auth', 'login')} className="hover:text-slate-950 dark:hover:text-white">
                  Member &amp; Admin Sign In
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              Install Web App
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Add Choy Chat to your home screen for quick ordering and notifications.
            </p>
            <div className="pt-1">
              <PWAInstallButton />
            </div>
          </div>
        </div>
        <div className="border-t border-slate-200 dark:border-slate-800 py-4 text-center text-xs text-slate-500 dark:text-slate-400">
          © {new Date().getFullYear()} Choy Chat. All rights reserved.
        </div>
      </footer>
      <OfflineIndicator />
    </div>
  );
};
