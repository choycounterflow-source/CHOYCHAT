import React, { useState } from 'react';
import feedIconImg from '../assets/images/sidebar_icon_feed_1795937253947.jpg';
import messagesIconImg from '../assets/images/sidebar_icon_messages_1795937255298.jpg';
import marketplaceIconImg from '../assets/images/sidebar_icon_marketplace_1795937257271.jpg';
import walletIconImg from '../assets/images/sidebar_icon_wallet_1795937257418.jpg';
import investIconImg from '../assets/images/sidebar_icon_invest_1795937258054.jpg';
import loanIconImg from '../assets/images/sidebar_icon_loan_1795937259226.jpg';

export type SidebarIconId =
  | 'feed'
  | 'saved'
  | 'messages'
  | 'groupchat'
  | 'marketplace'
  | 'choy_store'
  | 'achievements'
  | 'payment_terminal'
  | 'choy_wallet'
  | 'choy_pro'
  | 'subscription'
  | 'wallet'
  | 'invest'
  | 'loan'
  | 'acknowledgment'
  | 'profile'
  | 'user_created_name'
  | 'games'
  | 'employee_dtr'
  | 'rules'
  | 'people'
  | 'videos'
  | 'analytics'
  | 'choyai'
  | 'github'
  | 'admin_dashboard'
  | 'admin_security'
  | 'admin_feature_toggles'
  | 'admin_choy_pro'
  | 'admin_choy_promo'
  | 'admin_choy_wallet'
  | 'admin_choy_store'
  | 'admin_payment_terminal'
  | 'admin_invest'
  | 'admin_loan'
  | 'ledger'
  | 'admin_knowledge'
  | 'admin_prices'
  | 'admin_newsfeeds'
  | 'admin_approvals'
  | 'diary';

/**
 * Photorealistic studio-rendered macro product icons mapped to primary and
 * matching admin-setup sidebar buttons.
 */
const PHOTO_ICON_MAP: Partial<Record<SidebarIconId, { src: string; isAdminVariant?: boolean }>> = {
  feed: { src: feedIconImg },
  messages: { src: messagesIconImg },
  marketplace: { src: marketplaceIconImg },
  choy_wallet: { src: walletIconImg },
  wallet: { src: walletIconImg },
  invest: { src: investIconImg },
  loan: { src: loanIconImg },
  admin_choy_wallet: { src: walletIconImg, isAdminVariant: true },
  admin_invest: { src: investIconImg, isAdminVariant: true },
  admin_loan: { src: loanIconImg, isAdminVariant: true },
  admin_newsfeeds: { src: feedIconImg, isAdminVariant: true },
};

interface StudioMaterial {
  rim: string;
  accentLight: string;
  accentMid: string;
  accentDark: string;
  glow: string;
}

const STUDIO_MATERIALS: Record<SidebarIconId, StudioMaterial> = {
  feed: { rim: '#60A5FA', accentLight: '#93C5FD', accentMid: '#2563EB', accentDark: '#1E3A8A', glow: '#3B82F6' },
  saved: { rim: '#FBBF24', accentLight: '#FEF08A', accentMid: '#D97706', accentDark: '#78350F', glow: '#F59E0B' },
  messages: { rim: '#38BDF8', accentLight: '#7DD3FC', accentMid: '#0284C7', accentDark: '#0C4A6E', glow: '#38BDF8' },
  groupchat: { rim: '#818CF8', accentLight: '#C7D2FE', accentMid: '#4F46E5', accentDark: '#312E81', glow: '#6366F1' },
  marketplace: { rim: '#FB923C', accentLight: '#FED7AA', accentMid: '#EA580C', accentDark: '#9A3412', glow: '#F97316' },
  choy_store: { rim: '#FBBF24', accentLight: '#FEF3C7', accentMid: '#D97706', accentDark: '#78350F', glow: '#F59E0B' },
  achievements: { rim: '#FCD34D', accentLight: '#FEF9C3', accentMid: '#D97706', accentDark: '#78350F', glow: '#F59E0B' },
  payment_terminal: { rim: '#38BDF8', accentLight: '#BAE6FD', accentMid: '#0284C7', accentDark: '#0C4A6E', glow: '#0EA5E9' },
  choy_wallet: { rim: '#FBBF24', accentLight: '#FDE68A', accentMid: '#D97706', accentDark: '#78350F', glow: '#F59E0B' },
  choy_pro: { rim: '#FCD34D', accentLight: '#FEF08A', accentMid: '#D97706', accentDark: '#713F12', glow: '#F59E0B' },
  subscription: { rim: '#C084FC', accentLight: '#E9D5FF', accentMid: '#9333EA', accentDark: '#581C87', glow: '#A855F7' },
  wallet: { rim: '#F59E0B', accentLight: '#FDE68A', accentMid: '#B45309', accentDark: '#78350F', glow: '#D97706' },
  invest: { rim: '#60A5FA', accentLight: '#BFDBFE', accentMid: '#2563EB', accentDark: '#172554', glow: '#3B82F6' },
  loan: { rim: '#FBBF24', accentLight: '#FDE68A', accentMid: '#D97706', accentDark: '#7C2D12', glow: '#F59E0B' },
  acknowledgment: { rim: '#60A5FA', accentLight: '#DBEAFE', accentMid: '#2563EB', accentDark: '#1E3A8A', glow: '#3B82F6' },
  profile: { rim: '#A78BFA', accentLight: '#EDE9FE', accentMid: '#7C3AED', accentDark: '#4C1D95', glow: '#8B5CF6' },
  user_created_name: { rim: '#F472B6', accentLight: '#FCE7F3', accentMid: '#DB2777', accentDark: '#831843', glow: '#EC4899' },
  games: { rim: '#FB7185', accentLight: '#FFE4E6', accentMid: '#E11D48', accentDark: '#881337', glow: '#F43F5E' },
  employee_dtr: { rim: '#38BDF8', accentLight: '#E0F2FE', accentMid: '#0369A1', accentDark: '#082F49', glow: '#0EA5E9' },
  rules: { rim: '#FDA4AF', accentLight: '#FFE4E6', accentMid: '#BE123C', accentDark: '#4C0519', glow: '#E11D48' },
  diary: { rim: '#FBBF24', accentLight: '#FEF3C7', accentMid: '#D97706', accentDark: '#78350F', glow: '#F59E0B' },
  people: { rim: '#93C5FD', accentLight: '#DBEAFE', accentMid: '#2563EB', accentDark: '#1E3A8A', glow: '#3B82F6' },
  videos: { rim: '#FB7185', accentLight: '#FFE4E6', accentMid: '#E11D48', accentDark: '#881337', glow: '#F43F5E' },
  analytics: { rim: '#FBBF24', accentLight: '#FEF3C7', accentMid: '#D97706', accentDark: '#78350F', glow: '#F59E0B' },
  choyai: { rim: '#38BDF8', accentLight: '#E0F2FE', accentMid: '#2563EB', accentDark: '#1E1B4B', glow: '#38BDF8' },
  github: { rim: '#CBD5E1', accentLight: '#F1F5F9', accentMid: '#64748B', accentDark: '#1E293B', glow: '#94A3B8' },
  admin_dashboard: { rim: '#818CF8', accentLight: '#E0E7FF', accentMid: '#4F46E5', accentDark: '#1E1B4B', glow: '#6366F1' },
  admin_security: { rim: '#FBBF24', accentLight: '#FEF3C7', accentMid: '#D97706', accentDark: '#78350F', glow: '#F59E0B' },
  admin_feature_toggles: { rim: '#60A5FA', accentLight: '#DBEAFE', accentMid: '#2563EB', accentDark: '#1E3A8A', glow: '#3B82F6' },
  admin_choy_pro: { rim: '#FCD34D', accentLight: '#FEF9C3', accentMid: '#D97706', accentDark: '#713F12', glow: '#F59E0B' },
  admin_choy_promo: { rim: '#FB7185', accentLight: '#FFE4E6', accentMid: '#E11D48', accentDark: '#881337', glow: '#F43F5E' },
  admin_choy_wallet: { rim: '#FBBF24', accentLight: '#FEF3C7', accentMid: '#D97706', accentDark: '#78350F', glow: '#F59E0B' },
  admin_choy_store: { rim: '#FBBF24', accentLight: '#FEF3C7', accentMid: '#D97706', accentDark: '#78350F', glow: '#F59E0B' },
  admin_payment_terminal: { rim: '#38BDF8', accentLight: '#E0F2FE', accentMid: '#0284C7', accentDark: '#0C4A6E', glow: '#0EA5E9' },
  admin_invest: { rim: '#60A5FA', accentLight: '#DBEAFE', accentMid: '#2563EB', accentDark: '#172554', glow: '#3B82F6' },
  admin_loan: { rim: '#FB923C', accentLight: '#FFEDD5', accentMid: '#EA580C', accentDark: '#7C2D12', glow: '#F97316' },
  ledger: { rim: '#A5B4FC', accentLight: '#E0E7FF', accentMid: '#4F46E5', accentDark: '#1E1B4B', glow: '#6366F1' },
  admin_knowledge: { rim: '#C084FC', accentLight: '#F3E8FF', accentMid: '#9333EA', accentDark: '#3B0764', glow: '#A855F7' },
  admin_prices: { rim: '#38BDF8', accentLight: '#E0F2FE', accentMid: '#0284C7', accentDark: '#082F49', glow: '#0EA5E9' },
  admin_newsfeeds: { rim: '#60A5FA', accentLight: '#DBEAFE', accentMid: '#2563EB', accentDark: '#1E3A8A', glow: '#3B82F6' },
  admin_approvals: { rim: '#A78BFA', accentLight: '#EDE9FE', accentMid: '#7C3AED', accentDark: '#2E1065', glow: '#8B5CF6' },
};

/**
 * Renders cohesive, multi-layered 3D-shaded studio product glyphs on the same
 * dark royal midnight indigo beveled square plinth as our macro photography
 * assets, using shared metallic silver, ceramic pearl, gold, and colored-glass
 * gradients plus soft cast shadows.
 */
function renderStudioSculpt(
  id: SidebarIconId,
  ids: { accent: string; ceramic: string; metal: string; gold: string; shadow: string }
) {
  const accent = `url(#${ids.accent})`;
  const ceramic = `url(#${ids.ceramic})`;
  const metal = `url(#${ids.metal})`;
  const gold = `url(#${ids.gold})`;

  switch (id) {
    case 'feed':
    case 'admin_newsfeeds':
      return (
        <g filter={`url(#${ids.shadow})`}>
          <rect x="8.5" y="9" width="23" height="22" rx="4.5" fill={accent} stroke="#93C5FD" strokeWidth="0.9" />
          <rect x="10.5" y="11" width="19" height="18" rx="3" fill={ceramic} />
          <rect x="12.5" y="13.2" width="8.5" height="6" rx="1.5" fill={accent} />
          <rect x="22.5" y="13.5" width="5" height="2" rx="1" fill="#64748B" />
          <rect x="22.5" y="16.8" width="5" height="2" rx="1" fill="#94A3B8" />
          <rect x="12.5" y="21.5" width="15" height="2" rx="1" fill="#94A3B8" />
          <rect x="12.5" y="25" width="10.5" height="2" rx="1" fill="#CBD5E1" />
        </g>
      );
    case 'saved':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Sculpted 3D metallic & gold bookmark ribbon */}
          <path
            d="M12 8.5h16a2.4 2.4 0 0 1 2.4 2.4v20.6l-10.4-6-10.4 6V10.9A2.4 2.4 0 0 1 12 8.5z"
            fill={accent}
            stroke={gold}
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <path
            d="M15 11.5h10v11.6l-5-2.9-5 2.9V11.5z"
            fill={ceramic}
            opacity="0.92"
          />
          <circle cx="20" cy="15.4" r="2.2" fill={gold} stroke="#FEF08A" strokeWidth="0.7" />
        </g>
      );
    case 'diary':
      return (
        <g filter={`url(#${ids.shadow})`}>
          <rect x="9" y="10" width="22" height="20" rx="3" fill={accent} stroke={gold} strokeWidth="1" />
          <path d="M14 15h12M14 19h12M14 23h8" stroke={ceramic} strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );
    case 'messages':
      return (
        <g filter={`url(#${ids.shadow})`}>
          <path d="M9 14.5C9 11.4 11.8 9 15.5 9h7c3.7 0 6.5 2.4 6.5 5.5S26.2 20 22.5 20H15l-4.5 3.2.9-3.6C9.9 18.6 9 16.7 9 14.5z" fill={accent} stroke="#BAE6FD" strokeWidth="0.9" />
          <path d="M13 18.5c0-3 2.7-5.2 6.2-5.2h5.8c3.5 0 6.2 2.2 6.2 5.2s-2.7 5.2-6.2 5.2h-5.8l-4 2.8.8-3.1c-1.8-.9-3-2.7-3-4.9z" fill={ceramic} stroke={metal} strokeWidth="0.9" />
        </g>
      );
    case 'groupchat':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Back sculpted avatars */}
          <circle cx="12.5" cy="15.5" r="3.8" fill={metal} />
          <path d="M7.5 26.5c0-3.2 2.4-5.4 5.5-5.4s5.5 2.2 5.5 5.4v2H7.5z" fill={accent} stroke="#C7D2FE" strokeWidth="0.7" />
          <circle cx="27.5" cy="15.5" r="3.8" fill={metal} />
          <path d="M21.5 26.5c0-3.2 2.4-5.4 5.5-5.4s5.5 2.2 5.5 5.4v2H21.5z" fill={accent} stroke="#C7D2FE" strokeWidth="0.7" />
          {/* Center hero avatar in ceramic + cobalt */}
          <circle cx="20" cy="14" r="4.8" fill={ceramic} stroke={metal} strokeWidth="0.9" />
          <path d="M12.2 29c0-4.2 3.5-7 7.8-7s7.8 2.8 7.8 7v1.8H12.2z" fill={ceramic} stroke={metal} strokeWidth="0.9" />
          <path d="M16 24.5h8" stroke="#4F46E5" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
        </g>
      );
    case 'marketplace':
      return (
        <g filter={`url(#${ids.shadow})`}>
          <path d="M14.5 14.5v-1.8a5.5 5.5 0 0 1 11 0v1.8" fill="none" stroke={gold} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M10.5 14.5h19l-1.5 15.8a2.2 2.2 0 0 1-2.2 2H14.2a2.2 2.2 0 0 1-2.2-2z" fill={accent} stroke="#FED7AA" strokeWidth="0.9" />
          <circle cx="15.5" cy="17.5" r="1.2" fill={gold} />
          <circle cx="24.5" cy="17.5" r="1.2" fill={gold} />
        </g>
      );
    case 'choy_store':
    case 'admin_choy_store':
      return (
        <g filter={`url(#${ids.shadow})`}>
          <path d="M9.5 15.5l2.2-5h16.6l2.2 5z" fill={gold} stroke="#FEF3C7" strokeWidth="0.8" strokeLinejoin="round" />
          <rect x="10.5" y="15.5" width="19" height="14.5" rx="2.5" fill={accent} stroke="#FDE68A" strokeWidth="0.9" />
          <circle cx="20" cy="23" r="4.6" fill={gold} stroke="#FEF9C3" strokeWidth="0.9" />
          <circle cx="20" cy="23" r="2.2" fill="#78350F" opacity="0.85" />
        </g>
      );
    case 'payment_terminal':
    case 'admin_payment_terminal':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Brushed aluminum terminal housing */}
          <rect x="8.5" y="8.5" width="23" height="23" rx="5" fill={metal} stroke="#E2E8F0" strokeWidth="0.8" />
          <rect x="11" y="11" width="18" height="18" rx="3" fill="#0B132B" />
          {/* High-contrast luminous QR modules */}
          <rect x="13" y="13" width="5.2" height="5.2" rx="1.1" fill={ceramic} />
          <rect x="14.5" y="14.5" width="2.2" height="2.2" rx="0.5" fill={accent} />
          <rect x="21.8" y="13" width="5.2" height="5.2" rx="1.1" fill={ceramic} />
          <rect x="23.3" y="14.5" width="2.2" height="2.2" rx="0.5" fill={accent} />
          <rect x="13" y="21.8" width="5.2" height="5.2" rx="1.1" fill={ceramic} />
          <rect x="14.5" y="23.3" width="2.2" height="2.2" rx="0.5" fill={accent} />
          <rect x="21.8" y="21.8" width="2.4" height="2.4" rx="0.6" fill="#38BDF8" />
          <rect x="24.8" y="24.6" width="2.4" height="2.4" rx="0.6" fill={gold} />
          <rect x="11" y="19.3" width="18" height="1.4" rx="0.7" fill="#38BDF8" opacity="0.85" />
        </g>
      );
    case 'choy_wallet':
    case 'wallet':
    case 'admin_choy_wallet':
      return (
        <g filter={`url(#${ids.shadow})`}>
          <rect x="8" y="12" width="24" height="17" rx="4" fill={accent} stroke={gold} strokeWidth="1" />
          <rect x="22" y="17.5" width="10" height="6" rx="2" fill={gold} />
          <circle cx="25.5" cy="20.5" r="1.4" fill="#0F172A" />
        </g>
      );
    case 'choy_pro':
    case 'admin_choy_pro':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Sculpted 3D polished gold imperial crown */}
          <path d="M8.5 26.5L6.8 14.2l7.2 5.4L20 10.5l6 9.1 7.2-5.4-1.7 12.3z" fill={gold} stroke="#FEF08A" strokeWidth="0.9" strokeLinejoin="round" />
          <rect x="8.8" y="26.5" width="22.4" height="3.8" rx="1.8" fill={metal} stroke="#FEF08A" strokeWidth="0.7" />
          <circle cx="20" cy="23.2" r="2.1" fill="#2563EB" stroke="#BAE6FD" strokeWidth="0.7" />
          <circle cx="13.5" cy="23.8" r="1.3" fill="#FFFFFF" />
          <circle cx="26.5" cy="23.8" r="1.3" fill="#FFFFFF" />
          <circle cx="20" cy="10.2" r="1.5" fill="#FEF9C3" />
        </g>
      );
    case 'achievements':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Sculpted championship trophy cup & pedestal */}
          <path d="M13 10h14v7.5c0 4-3.1 7-7 7s-7-3-7-7V10z" fill={gold} stroke="#FEF08A" strokeWidth="0.9" />
          <path d="M13 12.2H9.5c0 3.6 1.8 5.5 4.2 5.8" fill="none" stroke={gold} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M27 12.2h3.5c0 3.6-1.8 5.5-4.2 5.8" fill="none" stroke={gold} strokeWidth="2.1" strokeLinecap="round" />
          <rect x="18.2" y="24.2" width="3.6" height="4.2" rx="1" fill={gold} />
          <rect x="13.5" y="28.2" width="13" height="3.2" rx="1.4" fill={metal} stroke="#FEF08A" strokeWidth="0.7" />
          <circle cx="20" cy="16.5" r="2.2" fill="#FFFFFF" opacity="0.9" />
        </g>
      );
    case 'subscription':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Back frosted silver card */}
          <rect x="10.5" y="9.5" width="22" height="14.5" rx="3.2" fill={metal} transform="rotate(-7 21.5 16.75)" opacity="0.88" />
          {/* Front violet-sapphire titanium card */}
          <rect x="7.5" y="14" width="25" height="16" rx="3.5" fill={accent} stroke="#E9D5FF" strokeWidth="0.9" />
          <rect x="7.5" y="18" width="25" height="3.2" fill="#1E1B4B" opacity="0.65" />
          <rect x="11" y="23.2" width="5.2" height="3.8" rx="1" fill={gold} />
          <rect x="18.5" y="24.2" width="10.5" height="1.8" rx="0.9" fill={ceramic} opacity="0.85" />
        </g>
      );
    case 'invest':
    case 'admin_invest':
      return (
        <g filter={`url(#${ids.shadow})`}>
          <rect x="9.5" y="22" width="5.5" height="9" rx="1.5" fill={accent} stroke="#BFDBFE" strokeWidth="0.7" />
          <rect x="17.2" y="17.5" width="5.5" height="13.5" rx="1.5" fill={accent} stroke="#BFDBFE" strokeWidth="0.7" />
          <rect x="25" y="12.5" width="5.5" height="18.5" rx="1.5" fill={accent} stroke="#BFDBFE" strokeWidth="0.7" />
          <path d="M9.5 17.5L18.5 13l7.5-4.5" fill="none" stroke={gold} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    case 'loan':
    case 'admin_loan':
      return (
        <g filter={`url(#${ids.shadow})`}>
          <circle cx="15.5" cy="20" r="8.2" fill={metal} stroke="#F8FAFC" strokeWidth="1" />
          <circle cx="15.5" cy="20" r="3.4" fill="#334155" stroke="#E2E8F0" strokeWidth="0.8" />
          <rect x="20.5" y="11" width="11.5" height="18" rx="2.4" fill={ceramic} stroke={gold} strokeWidth="0.9" />
          <rect x="20.5" y="17.5" width="11.5" height="5" fill={gold} />
        </g>
      );
    case 'acknowledgment':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Sculpted ceramic certificate sheet */}
          <path d="M10.5 8.5h13.5l5.5 5.5v17.5a2 2 0 0 1-2 2h-17a2 2 0 0 1-2-2v-21a2 2 0 0 1 2-2z" fill={ceramic} stroke={metal} strokeWidth="0.8" />
          <path d="M24 8.5v5.5h5.5" fill="#CBD5E1" />
          <rect x="13" y="15.5" width="10.5" height="1.8" rx="0.9" fill="#94A3B8" />
          <rect x="13" y="19.2" width="8.5" height="1.8" rx="0.9" fill="#CBD5E1" />
          {/* Raised cobalt-gold verification wax seal */}
          <circle cx="24.5" cy="25.2" r="5.6" fill={accent} stroke={gold} strokeWidth="1.2" />
          <path d="M22.1 25.3l1.7 1.7 3.3-3.5" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case 'profile':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Sculpted sapphire & pearl identity medallion */}
          <circle cx="20" cy="20" r="12.2" fill={accent} stroke="#DDD6FE" strokeWidth="1" />
          <circle cx="20" cy="15.5" r="4.4" fill={ceramic} />
          <path d="M12.2 27.6c1.4-4 4.4-5.8 7.8-5.8s6.4 1.8 7.8 5.8a11.8 11.8 0 0 1-15.6 0z" fill={ceramic} />
          {/* Golden PIN key badge */}
          <circle cx="29" cy="28" r="4.2" fill={gold} stroke="#FEF08A" strokeWidth="0.9" />
          <circle cx="29" cy="27.6" r="1.2" fill="#451A03" />
          <rect x="28.4" y="28.3" width="1.2" height="2" rx="0.5" fill="#451A03" />
        </g>
      );
    case 'user_created_name':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Rose-ruby sculpted identity card & verified star seal */}
          <rect x="7.8" y="11" width="24.4" height="18" rx="4" fill={ceramic} stroke={metal} strokeWidth="0.9" />
          <rect x="10.5" y="14.5" width="7.5" height="7.5" rx="2.2" fill={accent} />
          <rect x="20" y="15.5" width="9.2" height="2.1" rx="1" fill="#475569" />
          <rect x="20" y="19.3" width="6.5" height="1.9" rx="0.95" fill="#94A3B8" />
          <rect x="10.5" y="24.3" width="14" height="1.8" rx="0.9" fill="#CBD5E1" />
          <circle cx="28.5" cy="26.5" r="5" fill={accent} stroke="#FBCFE8" strokeWidth="1" />
          <path d="M26.3 26.6l1.5 1.5 3-3.1" fill="none" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case 'games':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Matte obsidian & ruby 3D game controller */}
          <path d="M11 14.5h18c3.2 0 5.3 2.4 5.6 6.2l.5 4.4c.2 2-1.2 3.4-3 3.4-1.3 0-2.4-.7-3.4-1.9l-2-2.2h-13.4l-2 2.2c-1 1.2-2.1 1.9-3.4 1.9-1.8 0-3.2-1.4-3-3.4l.5-4.4c.3-3.8 2.4-6.2 5.6-6.2z" fill={metal} stroke="#F8FAFC" strokeWidth="0.9" />
          <rect x="11.5" y="17.8" width="5.2" height="1.9" rx="0.9" fill="#0F172A" />
          <rect x="13.2" y="16.1" width="1.9" height="5.2" rx="0.9" fill="#0F172A" />
          <circle cx="25.2" cy="17.5" r="1.4" fill={accent} />
          <circle cx="28.2" cy="19.5" r="1.4" fill={gold} />
          <circle cx="25.2" cy="21.4" r="1.4" fill="#3B82F6" />
          <circle cx="22.4" cy="19.5" r="1.4" fill="#A855F7" />
        </g>
      );
    case 'employee_dtr':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Architectural ceramic desk calendar + metallic clock dial */}
          <rect x="8.5" y="10.5" width="21" height="20" rx="4" fill={ceramic} stroke={metal} strokeWidth="0.9" />
          <path d="M8.5 14.5a4 4 0 0 1 4-4h13a4 4 0 0 1 4 4v2.5h-21z" fill={accent} />
          <rect x="13" y="8" width="2.4" height="5" rx="1.2" fill={metal} />
          <rect x="22.5" y="8" width="2.4" height="5" rx="1.2" fill={metal} />
          <rect x="11.5" y="19.5" width="4" height="3" rx="0.8" fill="#CBD5E1" />
          <rect x="17" y="19.5" width="4" height="3" rx="0.8" fill="#CBD5E1" />
          <rect x="11.5" y="24.2" width="4" height="3" rx="0.8" fill="#CBD5E1" />
          {/* Raised brushed-gold clock face */}
          <circle cx="26.8" cy="26.2" r="5.8" fill="#0F172A" stroke={gold} strokeWidth="1.4" />
          <path d="M26.8 23.2v3.1l2.2 1.3" fill="none" stroke="#F8FAFC" strokeWidth="1.5" strokeLinecap="round" />
        </g>
      );
    case 'rules':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Leather-bound crimson rulebook with gilded pages */}
          <rect x="9.5" y="9" width="21" height="22" rx="3.2" fill={accent} stroke="#FECDD3" strokeWidth="0.9" />
          <rect x="12.5" y="9" width="2.2" height="22" fill="#4C0519" opacity="0.55" />
          <rect x="16.5" y="13.5" width="10.5" height="2.4" rx="1.1" fill={gold} />
          <rect x="16.5" y="18" width="8.5" height="1.8" rx="0.9" fill={ceramic} opacity="0.85" />
          <rect x="16.5" y="21.5" width="10" height="1.8" rx="0.9" fill={ceramic} opacity="0.7" />
          {/* Ribbon bookmark */}
          <path d="M24 26.5v6.2l2-1.5 2 1.5v-6.2z" fill={gold} />
        </g>
      );
    case 'people':
      return (
        <g filter={`url(#${ids.shadow})`}>
          <circle cx="15.2" cy="14.5" r="4.6" fill={ceramic} stroke={metal} strokeWidth="0.8" />
          <path d="M8 29c0-4.3 3.2-7.2 7.2-7.2s7.2 2.9 7.2 7.2v1.5H8z" fill={accent} stroke="#BFDBFE" strokeWidth="0.8" />
          <circle cx="26.2" cy="16.5" r="3.6" fill={gold} stroke="#FEF08A" strokeWidth="0.7" />
          <path d="M21 29c.5-3.4 2.7-5.6 5.6-5.6 3.1 0 5.4 2.2 5.4 5.6v1.5H21z" fill={metal} stroke="#F1F5F9" strokeWidth="0.7" />
        </g>
      );
    case 'videos':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Sculpted studio cinema slate & ruby play crystal */}
          <rect x="7.5" y="10.5" width="25" height="19" rx="4.5" fill={accent} stroke="#FDA4AF" strokeWidth="1" />
          <rect x="9.5" y="12.5" width="21" height="15" rx="3" fill="#4C0519" opacity="0.45" />
          <path d="M16.8 15.2l9.2 4.8-9.2 4.8z" fill={ceramic} stroke={metal} strokeWidth="0.6" strokeLinejoin="round" />
        </g>
      );
    case 'analytics':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Brushed gold trophy & crystal pedestal */}
          <path d="M13 10h14v7.5c0 4.2-3 7.2-7 7.2s-7-3-7-7.2z" fill={gold} stroke="#FEF9C3" strokeWidth="0.9" />
          <path d="M13 12.2H9.5c0 3.2 1.3 5.2 3.5 5.6M27 12.2h3.5c0 3.2-1.3 5.2-3.5 5.6" fill="none" stroke={gold} strokeWidth="2" strokeLinecap="round" />
          <rect x="18" y="24.2" width="4" height="4" fill={metal} />
          <rect x="13.5" y="27.8" width="13" height="3.2" rx="1.5" fill={metal} stroke="#F8FAFC" strokeWidth="0.7" />
        </g>
      );
    case 'choyai':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Sculpted ceramic & sapphire AI neural core */}
          <rect x="18.9" y="7.5" width="2.2" height="4.2" rx="1.1" fill={metal} />
          <circle cx="20" cy="7.5" r="2" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="0.7" />
          <rect x="9" y="11.5" width="22" height="17.5" rx="5.5" fill={ceramic} stroke={metal} strokeWidth="1" />
          <rect x="11.8" y="14.5" width="16.4" height="9.2" rx="3.2" fill="#0B132B" />
          <circle cx="16.5" cy="19.1" r="2.2" fill="#38BDF8" />
          <circle cx="23.5" cy="19.1" r="2.2" fill="#38BDF8" />
          <rect x="16.2" y="25.6" width="7.6" height="1.6" rx="0.8" fill={accent} />
        </g>
      );
    case 'github':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Brushed titanium repository node graph */}
          <rect x="8.5" y="8.5" width="23" height="23" rx="6" fill="#1E293B" stroke={metal} strokeWidth="1.1" />
          <path d="M15 15v10.5M25 16.5v1.5c0 2.8-2.2 4.5-5 4.5h-5" fill="none" stroke={metal} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="15" cy="14" r="3.1" fill={ceramic} stroke="#38BDF8" strokeWidth="1.1" />
          <circle cx="25" cy="15.5" r="3.1" fill={gold} stroke="#FEF08A" strokeWidth="0.9" />
          <circle cx="15" cy="26.5" r="3.1" fill={ceramic} stroke="#38BDF8" strokeWidth="1.1" />
        </g>
      );
    case 'admin_dashboard':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Multi-pane sapphire & ceramic command console */}
          <rect x="8.5" y="9" width="10.2" height="12.5" rx="2.8" fill={accent} stroke="#C7D2FE" strokeWidth="0.8" />
          <rect x="21.3" y="9" width="10.2" height="8" rx="2.8" fill={ceramic} stroke={metal} strokeWidth="0.8" />
          <rect x="8.5" y="23.8" width="10.2" height="7.2" rx="2.5" fill={gold} stroke="#FEF08A" strokeWidth="0.8" />
          <rect x="21.3" y="19.2" width="10.2" height="11.8" rx="2.8" fill={metal} stroke="#F8FAFC" strokeWidth="0.8" />
        </g>
      );
    case 'admin_security':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Heavy brushed-gold biometric security key */}
          <circle cx="14.8" cy="20" r="6.4" fill={gold} stroke="#FEF08A" strokeWidth="1" />
          <circle cx="14.8" cy="20" r="2.6" fill="#0B132B" />
          <path d="M20.5 18.5h11.5v3.4h-2.5v2.6h-3.2v-2.6h-5.8z" fill={metal} stroke="#F8FAFC" strokeWidth="0.7" strokeLinejoin="round" />
        </g>
      );
    case 'admin_feature_toggles':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Tactile aluminum & cobalt physical toggle switches */}
          <rect x="8.5" y="11" width="23" height="7.8" rx="3.9" fill={accent} stroke="#93C5FD" strokeWidth="0.9" />
          <circle cx="27.2" cy="14.9" r="3" fill={ceramic} />
          <rect x="8.5" y="21.5" width="23" height="7.8" rx="3.9" fill="#1E293B" stroke={metal} strokeWidth="0.9" />
          <circle cx="12.8" cy="25.4" r="3" fill={gold} />
        </g>
      );
    case 'admin_choy_promo':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Sculpted crimson enamel luxury price tag */}
          <path d="M10.5 10.5h9.5l11.2 11.2a2.2 2.2 0 0 1 0 3.1l-6.4 6.4a2.2 2.2 0 0 1-3.1 0L10.5 20z" fill={accent} stroke="#FECDD3" strokeWidth="0.9" />
          <circle cx="15.8" cy="15.8" r="2.1" fill={gold} stroke="#FEF08A" strokeWidth="0.7" />
        </g>
      );
    case 'ledger':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Sculpted ceramic & indigo financial ledger sheet */}
          <rect x="9" y="8.5" width="22" height="23" rx="3.8" fill={ceramic} stroke={metal} strokeWidth="0.9" />
          <rect x="9" y="8.5" width="22" height="6" rx="3.5" fill={accent} />
          <rect x="12" y="17.2" width="6.5" height="3" rx="0.8" fill="#6366F1" opacity="0.65" />
          <rect x="20.5" y="17.2" width="7.5" height="3" rx="0.8" fill="#CBD5E1" />
          <rect x="12" y="22" width="6.5" height="3" rx="0.8" fill={gold} />
          <rect x="20.5" y="22" width="7.5" height="3" rx="0.8" fill="#CBD5E1" />
          <rect x="12" y="26.8" width="16" height="2" rx="0.8" fill="#94A3B8" />
        </g>
      );
    case 'admin_knowledge':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Stacked polished amethyst-metallic database cylinders */}
          <ellipse cx="20" cy="26.8" rx="10.2" ry="3.8" fill={accent} stroke="#E9D5FF" strokeWidth="0.7" />
          <path d="M9.8 20v6.8c0 2.1 4.6 3.8 10.2 3.8s10.2-1.7 10.2-3.8V20" fill={accent} opacity="0.92" />
          <ellipse cx="20" cy="20" rx="10.2" ry="3.8" fill={metal} stroke="#F8FAFC" strokeWidth="0.8" />
          <path d="M9.8 13.2V20c0 2.1 4.6 3.8 10.2 3.8s10.2-1.7 10.2-3.8v-6.8" fill={accent} opacity="0.92" />
          <ellipse cx="20" cy="13.2" rx="10.2" ry="3.8" fill={ceramic} stroke="#E9D5FF" strokeWidth="0.9" />
        </g>
      );
    case 'admin_prices':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Brushed titanium audio-grade precision faders */}
          <line x1="12.5" y1="10" x2="12.5" y2="30" stroke={metal} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="20" y1="10" x2="20" y2="30" stroke={metal} strokeWidth="2.4" strokeLinecap="round" />
          <line x1="27.5" y1="10" x2="27.5" y2="30" stroke={metal} strokeWidth="2.4" strokeLinecap="round" />
          <rect x="9.3" y="13" width="6.4" height="4.4" rx="1.8" fill={accent} stroke="#BAE6FD" strokeWidth="0.8" />
          <rect x="16.8" y="21.5" width="6.4" height="4.4" rx="1.8" fill={gold} stroke="#FEF08A" strokeWidth="0.8" />
          <rect x="24.3" y="15.5" width="6.4" height="4.4" rx="1.8" fill={ceramic} stroke={metal} strokeWidth="0.8" />
        </g>
      );
    case 'admin_approvals':
      return (
        <g filter={`url(#${ids.shadow})`}>
          {/* Sculpted platinum & amethyst security shield */}
          <path d="M20 8.5l10.2 4v6.8c0 5.8-4.3 9.9-10.2 12-5.9-2.1-10.2-6.2-10.2-12v-6.8z" fill={accent} stroke={metal} strokeWidth="1.2" />
          <path d="M20 11.2l7.4 2.9v5.2c0 4.3-3.1 7.4-7.4 9.1-4.3-1.7-7.4-4.8-7.4-9.1v-5.2z" fill="#1E1B4B" opacity="0.45" />
          <path d="M15.8 20.1l2.8 2.8 5.6-5.8" fill="none" stroke={gold} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
  }
}

export const SidebarRealisticIcon: React.FC<{
  id: SidebarIconId;
  active?: boolean;
  size?: 'sm' | 'md';
}> = ({ id, active = false, size = 'sm' }) => {
  const uid = React.useId().replace(/:/g, '');
  const [imgFailed, setImgFailed] = useState(false);
  const photoAsset = PHOTO_ICON_MAP[id];
  const mat = STUDIO_MATERIALS[id];
  const dimClass = size === 'md' ? 'w-9 h-9' : 'w-8 h-8';

  const frameClass = active
    ? 'scale-[1.04] ring-2 ring-white/75 dark:ring-sky-200/80 shadow-[0_5px_14px_rgba(15,23,42,0.45)]'
    : 'ring-1 ring-slate-900/15 dark:ring-white/20 shadow-[0_3px_8px_rgba(15,23,42,0.28),inset_0_1px_0_rgba(255,255,255,0.3)]';

  // Render genuine photorealistic studio macro product icon image when available
  if (photoAsset && !imgFailed) {
    return (
      <span
        className={`${dimClass} relative inline-flex items-center justify-center rounded-[10px] shrink-0 overflow-hidden bg-[#0B1228] transition-transform duration-150 ${frameClass}`}
        aria-hidden="true"
      >
        <img
          src={photoAsset.src}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover select-none pointer-events-none"
        />
        {/* Subtle glass bevel sheen to tie image edges to the physical button tile */}
        <span className="pointer-events-none absolute inset-0 rounded-[10px] ring-1 ring-inset ring-white/25 bg-gradient-to-b from-white/15 via-transparent to-black/25" />
        {photoAsset.isAdminVariant && (
          <span
            className="pointer-events-none absolute bottom-0.5 right-0.5 w-3 h-3 rounded-full bg-gradient-to-br from-amber-300 to-amber-600 border border-[#090F22] shadow-xs flex items-center justify-center"
            title="Admin Setup"
          >
            <span className="w-1 h-1 rounded-full bg-[#090F22]" />
          </span>
        )}
      </span>
    );
  }

  // Cohesive studio-rendered volumetric 3D SVG miniature on matching dark royal midnight indigo plinth
  const plinthId = `sb_plinth_${id}_${uid}`;
  const spotId = `sb_spot_${id}_${uid}`;
  const accentId = `sb_acc_${id}_${uid}`;
  const ceramicId = `sb_cer_${id}_${uid}`;
  const metalId = `sb_met_${id}_${uid}`;
  const goldId = `sb_gld_${id}_${uid}`;
  const shadowId = `sb_shd_${id}_${uid}`;

  return (
    <span
      className={`${dimClass} relative inline-flex items-center justify-center rounded-[10px] shrink-0 overflow-hidden bg-[#0B1228] transition-transform duration-150 ${frameClass}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" className="w-full h-full">
        <defs>
          <linearGradient id={plinthId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1D2B54" />
            <stop offset="48%" stopColor="#0E1733" />
            <stop offset="100%" stopColor="#060A19" />
          </linearGradient>
          <radialGradient id={spotId} cx="32%" cy="22%" r="75%">
            <stop offset="0%" stopColor={mat.glow} stopOpacity="0.34" />
            <stop offset="60%" stopColor="#1E3A8A" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#020617" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={accentId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={mat.accentLight} />
            <stop offset="45%" stopColor={mat.accentMid} />
            <stop offset="100%" stopColor={mat.accentDark} />
          </linearGradient>
          <linearGradient id={ceramicId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="60%" stopColor="#E2E8F0" />
            <stop offset="100%" stopColor="#CBD5E1" />
          </linearGradient>
          <linearGradient id={metalId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="45%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#64748B" />
          </linearGradient>
          <linearGradient id={goldId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FEF3C7" />
            <stop offset="42%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>
          <filter id={shadowId} x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="1.8" stdDeviation="1.6" floodColor="#020617" floodOpacity="0.72" />
          </filter>
        </defs>
        {/* Dark royal midnight indigo sculpted studio plinth */}
        <rect x="0" y="0" width="40" height="40" rx="10" fill={`url(#${plinthId})`} />
        <rect x="0" y="0" width="40" height="40" rx="10" fill={`url(#${spotId})`} />
        {/* Beveled inner plinth step */}
        <rect x="2.2" y="2.2" width="35.6" height="35.6" rx="8.2" fill="none" stroke={mat.rim} strokeOpacity="0.32" strokeWidth="1" />
        <path d="M2.5 9.5C2.5 5.6 5.6 2.5 9.5 2.5h21c3.9 0 7 3.1 7 7v4.2C31.5 16.5 25.5 17.5 20 17.5S8.5 16.5 2.5 13.7z" fill="#FFFFFF" fillOpacity="0.09" />
        {renderStudioSculpt(id, {
          accent: accentId,
          ceramic: ceramicId,
          metal: metalId,
          gold: goldId,
          shadow: shadowId,
        })}
      </svg>
    </span>
  );
};
