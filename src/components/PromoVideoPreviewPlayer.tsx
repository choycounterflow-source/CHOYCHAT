import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Film,
  Loader2,
  Mic,
  Music,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import promoAllInOneImg from '../assets/images/promo_poster_allinone_1796099796317.jpg';
import promoRewardsImg from '../assets/images/promo_poster_rewards_1796099796971.jpg';
import promoStoreImg from '../assets/images/promo_poster_store_1796099797008.jpg';
import adPresenterImg from '../assets/images/ad_scene_presenter_1796130620735.jpg';
import adCelebrateImg from '../assets/images/ad_scene_celebrate_1796130620719.jpg';
import type { PromoLanguage } from './PromoAdKitPanel';
import {
  fetchMultiPartPromoVoiceoverWavs,
  PROMO_MUSIC_OPTIONS,
  PROMO_VOICE_OPTIONS,
  renderCommercialSoundtrackBuffer,
  schedulePromoMusicTrack,
  speakBrowserAdFallback,
  stopBrowserSpeech,
  type PromoMusicStyle,
  type PromoVoiceId,
} from '../utils/promoAudioEngine';

export interface VideoPresetSync {
  clipMode: 'all' | 0 | 1 | 2;
  voiceName: PromoVoiceId;
  musicStyle: PromoMusicStyle;
  deliveryMode?: 'commercial' | 'song_jingle';
  nonce: number;
}

interface PromoVideoPreviewPlayerProps {
  referralCode?: string;
  inviteUrl: string;
  lang: PromoLanguage;
  authToken?: string | null;
  externalPreset?: VideoPresetSync | null;
}

type VideoAspectFormat = '9:16' | '16:9';
type ClipMode = 'all' | 0 | 1 | 2;
type VoiceDeliveryMode = 'commercial' | 'song_jingle';

interface CommercialCut {
  id: string;
  imgKey: 'presenter' | 'allinone' | 'rewards' | 'celebrate' | 'store';
  tag: Record<PromoLanguage, string>;
  headline: Record<PromoLanguage, string>;
  toastTitle: Record<PromoLanguage, string>;
  toastSubtitle: Record<PromoLanguage, string>;
  accent: string;
  panDir: 1 | -1;
  zoomFrom: number;
  zoomTo: number;
  isEndCard?: boolean;
}

const IMAGE_SOURCES: Record<CommercialCut['imgKey'], string> = {
  presenter: adPresenterImg,
  allinone: promoAllInOneImg,
  rewards: promoRewardsImg,
  celebrate: adCelebrateImg,
  store: promoStoreImg,
};

const ALL_REEL_CUTS: CommercialCut[] = [
  {
    id: 'cut_hook',
    imgKey: 'presenter',
    tag: {
      bisaya: 'STOP SCROLLING · BAG-ONG APP SA BAYAN',
      english: 'STOP SCROLLING · ONE APP DOES IT ALL',
    },
    headline: {
      bisaya: 'Chat, Food & Rewards sa Usa Ka App',
      english: 'Chat, Local Food & Rewards in One App',
    },
    toastTitle: {
      bisaya: 'HD Video Call & Private Chat',
      english: 'Crystal-Clear Chat & HD Calls',
    },
    toastSubtitle: {
      bisaya: '100% Libre · Paspas & Protected',
      english: '100% Free · Fast & Private',
    },
    accent: '#EA580C',
    panDir: 1,
    zoomFrom: 1.0,
    zoomTo: 1.09,
  },
  {
    id: 'cut_food',
    imgKey: 'allinone',
    tag: {
      bisaya: 'LOCAL FOOD STORE & MARKETPLACE',
      english: 'FRESH NEIGHBORHOOD FOOD DELIVERY',
    },
    headline: {
      bisaya: 'Order Diretso sa Local Kitchens',
      english: 'Order Fresh From Local Kitchens',
    },
    toastTitle: {
      bisaya: 'Order Delivered · +15 EXP',
      english: 'Meal Delivered · +15 EXP Earned',
    },
    toastSubtitle: {
      bisaya: 'Safe Cash-In & Verified Agents',
      english: 'Verified Agents & Choy Wallet',
    },
    accent: '#F59E0B',
    panDir: -1,
    zoomFrom: 1.08,
    zoomTo: 1.0,
  },
  {
    id: 'cut_invite',
    imgKey: 'rewards',
    tag: {
      bisaya: 'INVITE & EARN · ACHIEVEMENT REWARDS',
      english: 'INVITE 5 FRIENDS · AUTO REWARDS',
    },
    headline: {
      bisaya: '120 Choy Coins + 2 FREE VIP Crowns',
      english: '120 Choy Coins + 2 Free VIP Crowns',
    },
    toastTitle: {
      bisaya: '+120 Choy Coins Credited!',
      english: '+120 Choy Coins Unlocked!',
    },
    toastSubtitle: {
      bisaya: '4th: Starter Crown · 5th: Enterprise',
      english: '4th: Starter Crown · 5th: Enterprise',
    },
    accent: '#D97706',
    panDir: 1,
    zoomFrom: 1.01,
    zoomTo: 1.1,
  },
  {
    id: 'cut_celebrate',
    imgKey: 'celebrate',
    tag: {
      bisaya: 'TINUOD NGA REWARDS · CLAIMABLE ANYTIME',
      english: 'REAL REWARDS · INSTANT REDEMPTION',
    },
    headline: {
      bisaya: 'I-Baylo ug GCash Voucher & Load!',
      english: 'Claim GCash Vouchers & Mobile Load!',
    },
    toastTitle: {
      bisaya: 'GCash Voucher + VIP Pass Claimed',
      english: '₱100 GCash Voucher Claimed!',
    },
    toastSubtitle: {
      bisaya: 'Diretso sa Achievement Table',
      english: 'Delivered Straight to Your Account',
    },
    accent: '#10B981',
    panDir: -1,
    zoomFrom: 1.0,
    zoomTo: 1.08,
  },
  {
    id: 'cut_store',
    imgKey: 'store',
    tag: {
      bisaya: 'CHOY STORE · COINS TO REAL MERCH',
      english: 'CHOY STORE · COINS TO EVERYDAY GEAR',
    },
    headline: {
      bisaya: 'Tumblers, Hoodies, Cafe & Load',
      english: 'Tumblers, Hoodies, Cafe & Load',
    },
    toastTitle: {
      bisaya: 'CHOY STORE Now Open',
      english: 'Redeem Inside CHOY STORE',
    },
    toastSubtitle: {
      bisaya: 'Live Order Status & Claim Codes',
      english: 'Live Tracking & Instant Codes',
    },
    accent: '#0D4F2B',
    panDir: 1,
    zoomFrom: 1.07,
    zoomTo: 1.0,
  },
  {
    id: 'cut_cta',
    imgKey: 'presenter',
    tag: {
      bisaya: 'APIL NA KARON · LIBRE REGISTRATION',
      english: 'JOIN FREE TODAY · MOBILE & WEB',
    },
    headline: {
      bisaya: 'Sugdi Imong Choy Chat Karon!',
      english: 'Start Earning on Choy Chat Today!',
    },
    toastTitle: {
      bisaya: 'Official Invite Ready',
      english: 'Official Invite Link Active',
    },
    toastSubtitle: {
      bisaya: 'I-tap ang link ug gamita ang code',
      english: 'Tap the link & enter code below',
    },
    accent: '#EA580C',
    panDir: 1,
    zoomFrom: 1.03,
    zoomTo: 1.09,
    isEndCard: true,
  },
];

function getCutsForMode(clipMode: ClipMode): CommercialCut[] {
  if (clipMode === 0) {
    return [ALL_REEL_CUTS[0], ALL_REEL_CUTS[1], ALL_REEL_CUTS[5]];
  }
  if (clipMode === 1) {
    return [ALL_REEL_CUTS[2], ALL_REEL_CUTS[3], ALL_REEL_CUTS[5]];
  }
  if (clipMode === 2) {
    return [ALL_REEL_CUTS[4], ALL_REEL_CUTS[3], ALL_REEL_CUTS[5]];
  }
  return ALL_REEL_CUTS;
}

const SCENE_TABS: Array<{ id: 0 | 1 | 2; step: string; title: Record<PromoLanguage, string> }> = [
  {
    id: 0,
    step: '01',
    title: {
      bisaya: 'All-in-One App Commercial',
      english: 'All-in-One App Commercial',
    },
  },
  {
    id: 1,
    step: '02',
    title: {
      bisaya: 'Invite 5 & VIP Crown Spot',
      english: 'Invite 5 & VIP Crown Spot',
    },
  },
  {
    id: 2,
    step: '03',
    title: {
      bisaya: 'CHOY STORE Redeem Spot',
      english: 'CHOY STORE Redeem Spot',
    },
  },
];

function buildVoiceScriptBatches(
  lang: PromoLanguage,
  referralCode: string,
  clipMode: ClipMode = 'all'
): string[] {
  const codeLine = referralCode
    ? lang === 'bisaya'
      ? `Gamita ang referral code ${referralCode} pag-register karon dayon!`
      : `Use referral code ${referralCode} when you join free today!`
    : lang === 'bisaya'
    ? 'Pag-register ug libre karon dayon!'
    : 'Create your free account today!';

  if (clipMode === 0) {
    return [
      lang === 'english'
        ? `Stop switching between five apps! Meet Choy Chat — private messaging, crystal-clear HD video calls, fresh local food delivery, and real CHOY STORE rewards in one fast app. ${codeLine}`
        : `Hunong na ug balhin-balhin ug app! Ani-a ang Choy Chat — libre nga private chat, HD video call, local food delivery, ug tinuod nga CHOY STORE rewards sa usa ka app. ${codeLine}`,
    ];
  }

  if (clipMode === 1) {
    return [
      lang === 'english'
        ? `Want instant Choy Coins and VIP Crowns? Invite five friends to Choy Chat and automatically unlock 120 Choy Coins plus two free monthly VIP Crown coupons inside your Achievement Table. ${codeLine}`
        : `Gusto ka ug libre coins ug VIP Crowns? Pag-invite ug lima ka friends sa Choy Chat para automatic makuha ang 120 Choy Coins plus duha ka libre nga monthly VIP Crowns sa Achievement Table. ${codeLine}`,
    ];
  }

  if (clipMode === 2) {
    return [
      lang === 'english'
        ? `Turn your everyday chats into real prizes at CHOY STORE! Redeem GCash vouchers, prepaid mobile load, insulated tumblers, hoodies, and artisan cafe treats anytime. ${codeLine}`
        : `I-baylo imong natigom nga Choy Coins sa CHOY STORE! Kuha ug GCash vouchers, mobile load, insulated tumblers, hoodies, ug cafe boxes nga pwede ma-track anytime. ${codeLine}`,
    ];
  }

  // Full 6-Script Combined Master Commercial (2 full-length spoken batches covering all 6 scenes + scripts)
  if (lang === 'english') {
    return [
      'Stop scrolling! One fast app gives you private messaging, group chats, HD video calls, and fresh neighborhood food delivery — meet Choy Chat! Order straight from trusted local kitchens with verified agents and Choy Wallet. Plus invite five friends and automatically earn 20, 40, and 60 Choy Coins — 120 Coins total plus free Starter and Enterprise VIP Crowns in your Achievement Table!',
      `Turn your Choy Coins into instant GCash vouchers, mobile load, insulated tumblers, heavyweight hoodies, and artisan cafe treats inside CHOY STORE with live order tracking! Whether on Facebook, Messenger group chats, or TikTok Reels, share your invite and start earning today. ${codeLine}`,
    ];
  }

  return [
    'Stop scrolling! Usa ka app lang para sa libre private chat, group chat, HD video calls, ug fresh local food delivery — mao ni ang Choy Chat! Order diretso sa trusted local kitchens nga naay verified agents ug Choy Wallet. Plus pag-invite ug lima ka friends para automatic makuha ang 20, 40, ug 60 Choy Coins — 120 Choy Coins plus libre Starter ug Enterprise VIP Crowns sa imong Achievement Table!',
    `I-baylo imong Choy Coins sa CHOY STORE ug tinuod nga GCash vouchers, mobile load, insulated tumblers, hoodies, ug cafe boxes nga pwede ma-track anytime! I-share kini sa imong Facebook, Messenger barkada, ug TikTok Reels para magsugod ug kita karon. ${codeLine}`,
  ];
}

function buildSongJingleBatches(
  lang: PromoLanguage,
  referralCode: string,
  clipMode: ClipMode = 'all'
): string[] {
  const codeShout = referralCode
    ? lang === 'bisaya'
      ? `Gamita ang code ${referralCode}, register na karon dayon!`
      : `Drop referral code ${referralCode}, join the Choy Chat crew!`
    : lang === 'bisaya'
    ? 'Sign up na ug libre, Choy Chat para nimo!'
    : 'Sign up free today, Choy Chat is the way!';

  if (clipMode === 0) {
    return [
      lang === 'english'
        ? `Hey hey, stop the scroll right now, Choy Chat shows you how! One fast app for private chat, crystal HD calls at that! Order local food right to your door, earn real coins at the CHOY STORE! ${codeShout}`
        : `Hey yo, hunong sa pag-scroll, Choy Chat na ang app nga all-in-one ug cool! Libre private chat ug HD video call, fresh local food delivery dire sa imo hall! Naay Choy Wallet ug rewards nga tinuod, ${codeShout}`,
    ];
  }

  if (clipMode === 1) {
    return [
      lang === 'english'
        ? `Choy Chat, Choy Chat, invite five friends back-to-back! Twenty, forty, sixty coins drop fast, one hundred twenty Choy Coins stacked to last! Fourth invite gets a Starter Crown free, fifth brings Enterprise VIP! ${codeShout}`
        : `Choy Chat, Choy Chat, imbitar ug lima ka barkada dayon! Baynte, kwarenta, sayisenta coins ang sunod-sunod nga baon! One hundred twenty Choy Coins plus duha ka VIP Crowns libre! ${codeShout}`,
    ];
  }

  if (clipMode === 2) {
    return [
      lang === 'english'
        ? `Cash in your coins at the CHOY STORE tonight, GCash vouchers and mobile load shining bright! Grab a tumbler, a hoodie, and a cafe box too, track every prize straight to you! ${codeShout}`
        : `I-baylo ang Choy Coins sa CHOY STORE karon, GCash vouchers ug mobile load ma-angkon! Naa pay tumbler, hoodie, ug cafe treats nga bag-o, live delivery tracking diretso sa imo! ${codeShout}`,
    ];
  }

  if (lang === 'english') {
    return [
      'Choy Chat, Choy Chat, one app does it all! Private chat, group chat, crystal HD video call! Fresh local kitchens delivering hot to your door, safe Choy Wallet and verified agents for sure!',
      `Invite five friends, watch your wallet shine bright: twenty, forty, sixty coins — one-twenty coins in sight! Starter and Enterprise VIP Crowns unlock free, redeem GCash, load, tumblers, and hoodies at CHOY STORE! ${codeShout}`,
    ];
  }

  return [
    'Choy Chat, Choy Chat, usa ka app lang tanan! Libre chat, group chat, ug HD video call sa tanan! Fresh local food order diretso sa imong balay, safe nga Choy Wallet ug verified agents kanunay!',
    `Imbitar ug lima ka barkada, coins mosaka dayon: baynte, kwarenta, sayisenta — one-twenty Choy Coins ma-angkon! Duha ka VIP Crowns libre sa Achievement Table, i-redeem ug GCash, load, hoodie ug tumbler sa CHOY STORE! ${codeShout}`,
  ];
}

function buildCaptionChunks(scriptText: string): string[] {
  const words = scriptText.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const chunks: string[] = [];
  let idx = 0;
  while (idx < words.length) {
    const slice = words.slice(idx, idx + 5);
    chunks.push(slice.join(' '));
    idx += 5;
  }
  return chunks.length > 0 ? chunks : ['CHOY CHAT · JOIN FREE TODAY'];
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = w;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function easeOutCubic(x: number): number {
  const t = Math.min(1, Math.max(0, x));
  return 1 - Math.pow(1 - t, 3);
}

function loadImgElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function createUnlockedAudioContextSync(): AudioContext | null {
  try {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    const ctx = new AudioCtor();
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    // Play a 1-sample silent buffer synchronously inside user click gesture to unlock iOS/Android WebAudio
    const buf = ctx.createBuffer(1, 1, ctx.sampleRate);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    src.start(0);
    return ctx;
  } catch {
    return null;
  }
}

async function safeCopyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for iframe clipboard restrictions
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function getSupportedRecorderMime(): { mimeType: string; ext: 'mp4' | 'webm' } {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: '', ext: 'webm' };
  }
  // Prefer WebM (VP9/VP8 + Opus) on Chromium/Firefox/Android because Chromium's experimental
  // fragmented MP4 MediaRecorder frequently truncates playback/duration at ~3 seconds.
  // Safari/iOS returns false for WebM and automatically uses native MP4 cleanly.
  const candidates: Array<{ mimeType: string; ext: 'mp4' | 'webm' }> = [
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
  }
  return { mimeType: '', ext: 'webm' };
}

function drawCoverImageWithCamera(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  zoom: number,
  panOffsetPxX: number,
  panOffsetPxY: number,
  alpha = 1
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const baseScale = Math.max(width / img.width, height / img.height);
  const drawW = img.width * baseScale * zoom;
  const drawH = img.height * baseScale * zoom;
  const dx = (width - drawW) / 2 + panOffsetPxX;
  const dy = (height - drawH) / 2 + panOffsetPxY;
  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.restore();
}

function drawCommercialFrame(params: {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  imageMap: Partial<Record<CommercialCut['imgKey'], HTMLImageElement | null>>;
  cuts: CommercialCut[];
  elapsedMs: number;
  totalMs: number;
  lang: PromoLanguage;
  referralCode: string;
  inviteUrl: string;
  captionChunks: string[];
  bpm: number;
  isPlayingAudio: boolean;
}) {
  const {
    ctx,
    width,
    height,
    imageMap,
    cuts,
    elapsedMs,
    totalMs,
    lang,
    referralCode,
    inviteUrl,
    captionChunks,
    bpm,
    isPlayingAudio,
  } = params;

  const isPortrait = height > width;
  const overallProgress = Math.min(1, Math.max(0, elapsedMs / Math.max(1, totalMs)));
  const cutCount = cuts.length;
  const rawCutFloat = overallProgress * cutCount;
  const cutIdx = Math.min(cutCount - 1, Math.floor(rawCutFloat));
  const cutLocal = Math.min(1, Math.max(0, rawCutFloat - cutIdx));

  const cut = cuts[cutIdx];
  const prevCut = cutIdx > 0 ? cuts[cutIdx - 1] : null;
  const currentImg = imageMap[cut.imgKey] || null;
  const prevImg = prevCut ? imageMap[prevCut.imgKey] || null : null;

  // Deep obsidian background
  ctx.fillStyle = '#050A18';
  ctx.fillRect(0, 0, width, height);

  // Subtle handheld cinema gimbal motion
  const tSec = elapsedMs / 1000;
  const zoom = cut.zoomFrom + (cut.zoomTo - cut.zoomFrom) * cutLocal;
  const panX = (cutLocal - 0.5) * 28 * cut.panDir + Math.sin(tSec * 1.4) * 5;
  const panY = Math.cos(tSec * 1.1) * 6 - (isPortrait ? height * 0.03 : 0);

  // Smooth cross-dissolve transition in first 16% of each cut
  const dissolveRatio = cutIdx > 0 && cutLocal < 0.16 ? cutLocal / 0.16 : 1;

  if (prevImg && dissolveRatio < 1) {
    const prevZoom = prevCut ? prevCut.zoomTo : 1.05;
    drawCoverImageWithCamera(ctx, prevImg, width, height, prevZoom, 0, panY, 1);
  }
  if (currentImg) {
    drawCoverImageWithCamera(ctx, currentImg, width, height, zoom, panX, panY, dissolveRatio);
  }

  // Darken slightly more on end-card so CTA card pops cleanly like a TV spot end slate
  if (cut.isEndCard) {
    ctx.fillStyle = `rgba(5, 10, 24, ${0.42 + easeOutCubic(cutLocal * 2) * 0.28})`;
    ctx.fillRect(0, 0, width, height);
  }

  // Warm commercial film gradient scrim (top readability + bottom caption studio contrast)
  const scrim = ctx.createLinearGradient(0, 0, 0, height);
  scrim.addColorStop(0, 'rgba(5, 10, 24, 0.72)');
  scrim.addColorStop(0.24, 'rgba(5, 10, 24, 0.14)');
  scrim.addColorStop(0.56, 'rgba(5, 10, 24, 0.25)');
  scrim.addColorStop(0.78, 'rgba(5, 10, 24, 0.86)');
  scrim.addColorStop(1, 'rgba(5, 10, 24, 0.96)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, width, height);

  // Subtle warm specular sheen across cut transition
  if (cutLocal < 0.22) {
    const flashAlpha = (1 - cutLocal / 0.22) * 0.18;
    const sheen = ctx.createLinearGradient(0, 0, width, height);
    sheen.addColorStop(0, `rgba(253, 224, 71, ${flashAlpha})`);
    sheen.addColorStop(0.5, `rgba(255, 255, 255, ${flashAlpha * 0.6})`);
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, width, height);
  }

  const padX = isPortrait ? 42 : 58;
  const contentW = width - padX * 2;

  // Broadcast story progress bars across top
  const barY = isPortrait ? 28 : 24;
  const barGap = 8;
  const barW = (contentW - barGap * (cutCount - 1)) / cutCount;
  for (let i = 0; i < cutCount; i++) {
    const bx = padX + i * (barW + barGap);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    drawRoundedRectPath(ctx, bx, barY, barW, 4.5, 2);
    ctx.fill();
    const fill = i < cutIdx ? 1 : i === cutIdx ? cutLocal : 0;
    if (fill > 0) {
      ctx.fillStyle = '#F59E0B';
      drawRoundedRectPath(ctx, bx, barY, Math.max(4, barW * fill), 4.5, 2);
      ctx.fill();
    }
  }

  // Top Broadcast HUD: Brand Mark + Live Equalizer Bars + Timecode
  const hudY = barY + 26;
  ctx.fillStyle = 'rgba(13, 79, 43, 0.92)';
  drawRoundedRectPath(ctx, padX, hudY, 162, 34, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CHOY CHAT', padX + 16, hudY + 23);

  // Beat-synced audio equalizer bars (top right)
  const eqWidth = 76;
  const eqX = width - padX - eqWidth;
  const beatHz = Math.max(1.5, bpm / 60);
  const barCount = 5;
  for (let b = 0; b < barCount; b++) {
    const phase = tSec * beatHz * Math.PI * 2 + b * 0.9;
    const amp = isPlayingAudio ? 0.3 + 0.7 * Math.abs(Math.sin(phase)) : 0.35 + (b % 2) * 0.25;
    const bh = 8 + amp * 16;
    const bx = eqX + b * 7;
    const by = hudY + 26 - bh;
    ctx.fillStyle = '#FCD34D';
    drawRoundedRectPath(ctx, bx, by, 4, bh, 2);
    ctx.fill();
  }

  const curSecStr = String(Math.floor(tSec)).padStart(2, '0');
  const totSecStr = String(Math.ceil(totalMs / 1000)).padStart(2, '0');
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.font = '600 15px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`0:${curSecStr}/0:${totSecStr}`, width - padX, hudY + 23);
  ctx.textAlign = 'left';

  // Floating Animated In-App Notification Toast Card (slides in smoothly from right/top)
  const toastEnter = easeOutCubic(Math.min(1, cutLocal / 0.28));
  const toastExit = cutLocal > 0.86 ? 1 - (cutLocal - 0.86) / 0.14 : 1;
  const toastAlpha = Math.max(0, Math.min(1, toastEnter * toastExit));

  if (toastAlpha > 0.02 && !cut.isEndCard) {
    ctx.save();
    ctx.globalAlpha = toastAlpha;
    const cardW = isPortrait ? Math.min(contentW, 430) : 410;
    const cardH = 74;
    const slideOffset = (1 - toastEnter) * 44;
    const cardX = isPortrait ? width - padX - cardW + slideOffset : width - padX - cardW + slideOffset;
    const cardY = hudY + 54;

    ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = 'rgba(11, 18, 36, 0.9)';
    drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 16);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = cut.accent;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Accent icon badge inside floating notification
    ctx.fillStyle = cut.accent;
    drawRoundedRectPath(ctx, cardX + 14, cardY + 15, 44, 44, 12);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓', cardX + 36, cardY + 44);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(cut.toastTitle[lang], cardX + 70, cardY + 34);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 14px "DM Sans", system-ui, sans-serif';
    ctx.fillText(cut.toastSubtitle[lang], cardX + 70, cardY + 56);
    ctx.restore();
  }

  // Animated Coin Ladder Counter Pill on Rewards cut
  if (cut.id === 'cut_invite') {
    const coinAnim = Math.min(120, Math.round(easeOutCubic(Math.min(1, cutLocal / 0.65)) * 120));
    const badgeW = isPortrait ? 260 : 250;
    const badgeH = 54;
    const badgeX = padX;
    const badgeY = hudY + 142;
    ctx.save();
    ctx.fillStyle = 'rgba(217, 119, 6, 0.95)';
    drawRoundedRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 14);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 22px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`+${coinAnim} COINS + 2 CROWNS`, badgeX + 16, badgeY + 35);
    ctx.restore();
  }

  // Bottom Commercial Editorial Lower-Third + Kinetic Caption + End-Card CTA
  const enterShift = (1 - easeOutCubic(Math.min(1, cutLocal / 0.25))) * 22;

  if (cut.isEndCard) {
    // Full Commercial End-Card
    const cardH = isPortrait ? 310 : 240;
    const cardY = height - cardH - (isPortrait ? 52 : 34) + enterShift;

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 32;
    ctx.fillStyle = 'rgba(9, 15, 32, 0.94)';
    drawRoundedRectPath(ctx, padX, cardY, contentW, cardH, 22);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#FCD34D';
    ctx.font = `700 ${isPortrait ? 18 : 16}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillText(cut.tag[lang], padX + 28, cardY + 42);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${isPortrait ? 40 : 34}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const endLines = wrapLines(ctx, cut.headline[lang], contentW - 56, 2);
    let ey = cardY + (isPortrait ? 92 : 82);
    for (const line of endLines) {
      ctx.fillText(line, padX + 28, ey);
      ey += isPortrait ? 46 : 40;
    }

    // Stamped Code Pill Bar
    const codeBoxY = cardY + cardH - (isPortrait ? 114 : 92);
    ctx.fillStyle = '#EA580C';
    drawRoundedRectPath(ctx, padX + 28, codeBoxY, contentW - 56, isPortrait ? 60 : 50, 14);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${isPortrait ? 24 : 21}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textAlign = 'center';
    ctx.fillText(
      referralCode ? `USE CODE: ${referralCode}` : 'SIGN UP FREE · CHOY CHAT',
      width / 2,
      codeBoxY + (isPortrait ? 38 : 32)
    );
    ctx.textAlign = 'left';

    ctx.fillStyle = '#94A3B8';
    ctx.font = `500 ${isPortrait ? 16 : 14}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillText(
      inviteUrl.replace(/^https?:\/\//i, '').slice(0, 56),
      padX + 28,
      cardY + cardH - 18
    );
    ctx.restore();
    return;
  }

  // Synchronized Kinetic Voiceover Caption Pill (Karaoke style)
  const chunkIdx = Math.min(
    captionChunks.length - 1,
    Math.floor(overallProgress * captionChunks.length)
  );
  const activeCaption = captionChunks[chunkIdx] || '';

  const ctaBarH = isPortrait ? 78 : 66;
  const ctaBarY = height - ctaBarH - (isPortrait ? 28 : 22);

  // Caption Box above lower third
  ctx.save();
  const capY = ctaBarY - (isPortrait ? 162 : 128) + enterShift;

  // Lower-third kicker + crisp headline
  ctx.fillStyle = '#FCD34D';
  ctx.font = `700 ${isPortrait ? 18 : 16}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText(cut.tag[lang], padX, capY - (isPortrait ? 64 : 52));

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${isPortrait ? 36 : 32}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const hLines = wrapLines(ctx, cut.headline[lang], contentW, 2);
  let hy = capY - (isPortrait ? 22 : 18);
  for (const l of hLines) {
    ctx.fillText(l, padX, hy);
    hy += isPortrait ? 42 : 36;
  }

  // Kinetic Spoken Subtitle Pill
  if (activeCaption) {
    const subY = ctaBarY - (isPortrait ? 68 : 54);
    ctx.font = `800 ${isPortrait ? 22 : 19}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const measuredW = Math.min(contentW, ctx.measureText(activeCaption).width + 36);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
    drawRoundedRectPath(ctx, padX, subY, measuredW, isPortrait ? 46 : 40, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(252, 211, 77, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#FCD34D';
    ctx.fillText(activeCaption, padX + 18, subY + (isPortrait ? 30 : 26));
  }
  ctx.restore();

  // Persistent Bottom CTA Strip
  ctx.fillStyle = 'rgba(12, 20, 42, 0.92)';
  drawRoundedRectPath(ctx, padX, ctaBarY, contentW, ctaBarH, 14);
  ctx.fill();
  ctx.strokeStyle = cut.accent;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${isPortrait ? 21 : 19}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.fillText(
    referralCode ? `CODE: ${referralCode}` : 'CHOY CHAT · SIGN UP FREE',
    padX + 20,
    ctaBarY + (isPortrait ? 33 : 29)
  );

  ctx.fillStyle = '#94A3B8';
  ctx.font = `500 ${isPortrait ? 15 : 14}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.fillText(
    inviteUrl.replace(/^https?:\/\//i, '').slice(0, 52),
    padX + 20,
    ctaBarY + (isPortrait ? 58 : 50)
  );
}

export const PromoVideoPreviewPlayer: React.FC<PromoVideoPreviewPlayerProps> = ({
  referralCode = '',
  inviteUrl,
  lang,
  authToken,
  externalPreset,
}) => {
  const [format, setFormat] = useState<VideoAspectFormat>('9:16');
  const [clipMode, setClipMode] = useState<ClipMode>('all');
  const [musicStyle, setMusicStyle] = useState<PromoMusicStyle>('upbeat_pop');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceDelivery, setVoiceDelivery] = useState<VoiceDeliveryMode>('commercial');
  const [voiceName, setVoiceName] = useState<PromoVoiceId>('Kore');

  const [isPlaying, setIsPlaying] = useState(false);
  const [isPreparingAudio, setIsPreparingAudio] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [muted, setMuted] = useState(false);

  const [exportingAction, setExportingAction] = useState<'download' | 'share' | null>(null);
  const [exportProgress, setExportProgress] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [readyShareVideo, setReadyShareVideo] = useState<{
    blob: Blob;
    previewUrl: string;
    ext: 'mp4' | 'webm';
    fileName: string;
    caption: string;
    audioSummary: string;
    voiceIncluded: boolean;
  } | null>(null);

  const stageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImagesRef = useRef<Partial<Record<CommercialCut['imgKey'], HTMLImageElement | null>>>({});
  const [imagesReadyCount, setImagesReadyCount] = useState(0);

  const lastVideoBlobRef = useRef<{ key: string; blob: Blob; ext: 'mp4' | 'webm'; durationSec: number } | null>(null);
  const liveAudioCtxRef = useRef<AudioContext | null>(null);
  const liveVoiceSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const liveMusicGainRef = useRef<GainNode | null>(null);
  const liveDurationMsRef = useRef(26000);
  const playStartPerfRef = useRef(0);
  const elapsedBeforePauseRef = useRef(0);

  const effectiveCode = referralCode.trim().toUpperCase();
  const cuts = useMemo(() => getCutsForMode(clipMode), [clipMode]);
  const defaultDurationMs = clipMode === 'all' ? 28000 : 12000;
  const bpm =
    musicStyle === 'jingle_pop'
      ? 120
      : musicStyle === 'rap_anthem'
      ? 104
      : musicStyle === 'warm_cafe'
      ? 98
      : musicStyle === 'hype_beat'
      ? 124
      : 116;
  const voiceScriptBatches = useMemo(
    () =>
      voiceDelivery === 'song_jingle'
        ? buildSongJingleBatches(lang, effectiveCode, clipMode)
        : buildVoiceScriptBatches(lang, effectiveCode, clipMode),
    [voiceDelivery, lang, effectiveCode, clipMode]
  );
  const voiceScript = useMemo(() => voiceScriptBatches.join(' '), [voiceScriptBatches]);
  const captionChunks = useMemo(() => buildCaptionChunks(voiceScript), [voiceScript]);
  const ttsStyleHint =
    voiceDelivery === 'song_jingle'
      ? lang === 'bisaya'
        ? 'Upbeat, rhythmic Filipino pop-jingle rapper and energetic commercial singer chanting catchy rhyming Bisaya and English lyrics on beat'
        : 'Upbeat, rhythmic pop-jingle rapper and energetic commercial singer performing catchy rhyming lyrics on beat'
      : 'upbeat, energetic commercial presenter';

  // Preload all commercial scene photographs into memory once
  useEffect(() => {
    let active = true;
    const keys = Object.keys(IMAGE_SOURCES) as Array<CommercialCut['imgKey']>;
    Promise.all(
      keys.map(async (k) => {
        const img = await loadImgElement(IMAGE_SOURCES[k]);
        loadedImagesRef.current[k] = img;
        return Boolean(img);
      })
    ).then((results) => {
      if (active) setImagesReadyCount(results.filter(Boolean).length);
    });
    return () => {
      active = false;
    };
  }, []);

  const stopLiveAudio = useCallback(() => {
    stopBrowserSpeech();
    for (const src of liveVoiceSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // ignore
      }
    }
    liveVoiceSourcesRef.current = [];
    if (liveMusicGainRef.current && liveAudioCtxRef.current) {
      try {
        const now = liveAudioCtxRef.current.currentTime;
        liveMusicGainRef.current.gain.cancelScheduledValues(now);
        liveMusicGainRef.current.gain.setValueAtTime(0.0001, now);
      } catch {
        // ignore
      }
      liveMusicGainRef.current = null;
    }
    if (liveAudioCtxRef.current) {
      void liveAudioCtxRef.current.close().catch(() => {});
      liveAudioCtxRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopLiveAudio();
    };
  }, [stopLiveAudio]);

  useEffect(() => {
    return () => {
      if (readyShareVideo?.previewUrl) {
        URL.revokeObjectURL(readyShareVideo.previewUrl);
      }
    };
  }, [readyShareVideo]);

  // Reset playback cleanly when audio/language/clip settings change
  useEffect(() => {
    stopLiveAudio();
    setIsPlaying(false);
    elapsedBeforePauseRef.current = 0;
    liveDurationMsRef.current = defaultDurationMs;
    setElapsedMs(0);
    setReadyShareVideo(null);
  }, [musicStyle, voiceEnabled, voiceDelivery, voiceName, lang, clipMode, format, effectiveCode, defaultDurationMs, stopLiveAudio]);

  useEffect(() => {
    if (!externalPreset) return;
    stopLiveAudio();
    setIsPlaying(false);
    setClipMode(externalPreset.clipMode);
    setVoiceEnabled(true);
    const nextDelivery = externalPreset.deliveryMode || 'commercial';
    setVoiceDelivery(nextDelivery);
    setVoiceName(externalPreset.voiceName);
    setMusicStyle(externalPreset.musicStyle);
    elapsedBeforePauseRef.current = 0;
    setElapsedMs(0);
    setFeedback(
      nextDelivery === 'song_jingle'
        ? `Loaded Choy Chat Song / Rap Jingle with ${externalPreset.voiceName} vocals & song beat!`
        : externalPreset.clipMode === 'all'
        ? 'Loaded Full 6-Cut Commercial Reel with AI Voiceover & Background Music.'
        : `Loaded Poster 0${externalPreset.clipMode + 1} Commercial Spot with ${externalPreset.voiceName} Voiceover & Background Music.`
    );
  }, [externalPreset, stopLiveAudio]);

  // Draw current commercial frame onto the visible <canvas> whenever paused or scrubbing
  const renderStageAt = useCallback(
    (ms: number, playingAudio: boolean) => {
      const canvas = stageCanvasRef.current;
      if (!canvas) return;
      const w = format === '9:16' ? 720 : 1280;
      const h = format === '9:16' ? 1280 : 720;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      drawCommercialFrame({
        ctx,
        width: w,
        height: h,
        imageMap: loadedImagesRef.current,
        cuts,
        elapsedMs: ms,
        totalMs: liveDurationMsRef.current,
        lang,
        referralCode: effectiveCode,
        inviteUrl,
        captionChunks,
        bpm,
        isPlayingAudio: playingAudio,
      });
    },
    [format, cuts, lang, effectiveCode, inviteUrl, captionChunks, bpm]
  );

  useEffect(() => {
    if (!isPlaying) {
      renderStageAt(elapsedMs, false);
    }
  }, [isPlaying, elapsedMs, imagesReadyCount, renderStageAt]);

  // Smooth 60fps animation loop during live commercial playback
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    playStartPerfRef.current = performance.now() - elapsedBeforePauseRef.current;

    const frame = () => {
      const total = Math.max(4000, liveDurationMsRef.current);
      const rawElapsed = performance.now() - playStartPerfRef.current;

      if (rawElapsed >= total) {
        stopLiveAudio();
        setIsPlaying(false);
        elapsedBeforePauseRef.current = 0;
        setElapsedMs(0);
        renderStageAt(total - 1, false);
        return;
      }

      elapsedBeforePauseRef.current = rawElapsed;
      setElapsedMs(rawElapsed);
      renderStageAt(rawElapsed, !muted);
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isPlaying, muted, renderStageAt, stopLiveAudio]);

  const handleTogglePlay = async () => {
    if (isPlaying) {
      stopLiveAudio();
      setIsPlaying(false);
      return;
    }

    setFeedback(null);

    if (muted) {
      liveDurationMsRef.current = defaultDurationMs;
      elapsedBeforePauseRef.current = 0;
      setElapsedMs(0);
      setIsPlaying(true);
      return;
    }

    setIsPreparingAudio(true);
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = AudioCtor ? new AudioCtor() : null;
      if (ctx) {
        if (ctx.state === 'suspended') await ctx.resume();
        liveAudioCtxRef.current = ctx;
      }

      const decodedVoices: AudioBuffer[] = [];
      let usedBrowserVoiceFallback = false;

      if (voiceEnabled) {
        const { wavBuffers } = await fetchMultiPartPromoVoiceoverWavs({
          segments: voiceScriptBatches,
          voiceName,
          style: ttsStyleHint,
          authToken,
        });
        if (wavBuffers.length > 0 && ctx) {
          for (const rawBuf of wavBuffers) {
            decodedVoices.push(await ctx.decodeAudioData(rawBuf.slice(0)));
          }
        } else {
          usedBrowserVoiceFallback = true;
        }
      }

      const gapSec = 0.24;
      const totalVoiceDurationSec = decodedVoices.reduce(
        (acc, b, i) => acc + b.duration + (i < decodedVoices.length - 1 ? gapSec : 0),
        0
      );
      const targetDurationMs = Math.max(
        defaultDurationMs,
        decodedVoices.length > 0 ? Math.ceil(totalVoiceDurationSec * 1000) + 1200 : defaultDurationMs
      );
      liveDurationMsRef.current = targetDurationMs;
      const targetSec = targetDurationMs / 1000;

      if (ctx) {
        const preMix = await renderCommercialSoundtrackBuffer({
          voiceBuffers: decodedVoices,
          musicStyle,
          targetDurationSec: targetSec,
          targetSampleRate: ctx.sampleRate || 48000,
          gapSec,
        });
        liveDurationMsRef.current = Math.max(targetDurationMs, Math.ceil(preMix.mixedBuffer.duration * 1000));
        const mixSrc = ctx.createBufferSource();
        mixSrc.buffer = preMix.mixedBuffer;
        const mixGain = ctx.createGain();
        mixGain.gain.setValueAtTime(0.96, ctx.currentTime);
        mixSrc.connect(mixGain);
        mixGain.connect(ctx.destination);
        mixSrc.start(ctx.currentTime + 0.04);
        liveVoiceSourcesRef.current = [mixSrc];
        liveMusicGainRef.current = mixGain;

        if (!preMix.voiceDetectedInMix && usedBrowserVoiceFallback) {
          speakBrowserAdFallback(voiceScript);
        }
      } else if (usedBrowserVoiceFallback) {
        speakBrowserAdFallback(voiceScript);
      }

      elapsedBeforePauseRef.current = 0;
      setElapsedMs(0);
      setIsPlaying(true);
    } catch {
      liveDurationMsRef.current = defaultDurationMs;
      elapsedBeforePauseRef.current = 0;
      setIsPlaying(true);
    } finally {
      setIsPreparingAudio(false);
    }
  };

  const renderPromoVideoFile = useCallback(async (preUnlockedCtx?: AudioContext | null): Promise<{
    blob: Blob;
    ext: 'mp4' | 'webm';
    durationSec: number;
    voiceIncluded: boolean;
    voiceError?: string;
  }> => {
    const cacheKey = `v5_${format}_${clipMode}_${lang}_${effectiveCode}_${inviteUrl}_${musicStyle}_${voiceDelivery}_${voiceEnabled ? voiceName : 'novoice'}`;
    if (lastVideoBlobRef.current && lastVideoBlobRef.current.key === cacheKey) {
      if (preUnlockedCtx) {
        void preUnlockedCtx.close().catch(() => {});
      }
      return {
        blob: lastVideoBlobRef.current.blob,
        ext: lastVideoBlobRef.current.ext,
        durationSec: lastVideoBlobRef.current.durationSec,
        voiceIncluded: voiceEnabled,
      };
    }

    const isPortrait = format === '9:16';
    const width = isPortrait ? 720 : 1280;
    const height = isPortrait ? 1280 : 720;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not supported in this browser.');

    if (typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function') {
      throw new Error('Video recording is not supported on this browser. Try Chrome, Edge, or Safari 16+.');
    }

    const exportAudioCtx = preUnlockedCtx ?? createUnlockedAudioContextSync();

    const keys = Object.keys(IMAGE_SOURCES) as Array<CommercialCut['imgKey']>;
    const [imageEntries, voiceResult] = await Promise.all([
      Promise.all(
        keys.map(async (k) => {
          const existing = loadedImagesRef.current[k];
          if (existing) return [k, existing] as const;
          return [k, await loadImgElement(IMAGE_SOURCES[k])] as const;
        })
      ),
      voiceEnabled
        ? fetchMultiPartPromoVoiceoverWavs({
            segments: voiceScriptBatches,
            voiceName,
            style: ttsStyleHint,
            authToken,
          })
        : Promise.resolve({ wavBuffers: [] as ArrayBuffer[], error: undefined }),
    ]);

    const exportImageMap = Object.fromEntries(imageEntries) as Partial<
      Record<CommercialCut['imgKey'], HTMLImageElement | null>
    >;

    const { mimeType, ext } = getSupportedRecorderMime();
    const decodedVoiceBuffers: AudioBuffer[] = [];
    let voiceError = voiceResult.error;

    if (voiceResult.wavBuffers.length > 0 && exportAudioCtx) {
      for (const rawWav of voiceResult.wavBuffers) {
        try {
          decodedVoiceBuffers.push(await exportAudioCtx.decodeAudioData(rawWav.slice(0)));
        } catch {
          voiceError = 'Could not decode voiceover WAV for video mix.';
        }
      }
    }

    const gapSec = 0.35;
    const totalVoiceDurationSec = decodedVoiceBuffers.reduce(
      (acc, b, idx) => acc + b.duration + (idx < decodedVoiceBuffers.length - 1 ? gapSec : 0),
      0
    );
    const totalMs = Math.max(
      defaultDurationMs,
      decodedVoiceBuffers.length > 0 ? Math.ceil(totalVoiceDurationSec * 1000) + 1250 : defaultDurationMs
    );
    const totalSec = totalMs / 1000;

    let mixedSoundtrack: AudioBuffer | null = null;
    let voiceIncluded = false;
    if (exportAudioCtx) {
      try {
        const preMix = await renderCommercialSoundtrackBuffer({
          voiceBuffers: decodedVoiceBuffers,
          musicStyle,
          targetDurationSec: totalSec + 0.25,
          targetSampleRate: exportAudioCtx.sampleRate,
          gapSec,
        });
        mixedSoundtrack = preMix.mixedBuffer;
        voiceIncluded = preMix.voiceDetectedInMix;
      } catch {
        mixedSoundtrack = null;
        voiceIncluded = false;
      }
    }

    // Draw initial frame immediately before captureStream starts
    drawCommercialFrame({
      ctx,
      width,
      height,
      imageMap: exportImageMap,
      cuts,
      elapsedMs: 0,
      totalMs,
      lang,
      referralCode: effectiveCode,
      inviteUrl,
      captionChunks,
      bpm,
      isPlayingAudio: true,
    });

    const canvasStream = canvas.captureStream(30);
    const videoTrack = canvasStream.getVideoTracks()[0];
    const combinedTracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];
    const activeSources: AudioBufferSourceNode[] = [];
    let keepaliveOsc: OscillatorNode | null = null;

    if (exportAudioCtx) {
      try {
        if (exportAudioCtx.state === 'suspended') {
          await Promise.race([
            exportAudioCtx.resume(),
            new Promise<void>((resolve) => window.setTimeout(resolve, 400)),
          ]);
        }
        const dest = exportAudioCtx.createMediaStreamDestination();
        dest.channelCount = 2;

        // Continuous sub-audible carrier keeps both dest MediaStreamTrack & AudioContext render quantum live from t=0
        const carrierOsc = exportAudioCtx.createOscillator();
        const carrierToDest = exportAudioCtx.createGain();
        carrierToDest.gain.value = 0.00002;
        carrierOsc.connect(carrierToDest);
        carrierToDest.connect(dest);

        const carrierToSpeakers = exportAudioCtx.createGain();
        carrierToSpeakers.gain.value = 0.00001;
        carrierOsc.connect(carrierToSpeakers);
        carrierToSpeakers.connect(exportAudioCtx.destination);
        carrierOsc.start();
        keepaliveOsc = carrierOsc;

        if (mixedSoundtrack) {
          const src = exportAudioCtx.createBufferSource();
          src.buffer = mixedSoundtrack;
          src.connect(dest);
          src.start(exportAudioCtx.currentTime + 0.02);
          activeSources.push(src);
        } else {
          // Direct fallback scheduling if OfflineAudioContext is unavailable
          const startAt = exportAudioCtx.currentTime + 0.03;
          if (musicStyle !== 'none') {
            schedulePromoMusicTrack(
              exportAudioCtx,
              dest,
              startAt,
              totalSec,
              musicStyle,
              decodedVoiceBuffers.length > 0 ? 0.11 : 0.28
            );
          }
          if (decodedVoiceBuffers.length > 0) {
            let cursor = startAt + 0.08;
            for (const buf of decodedVoiceBuffers) {
              const vSource = exportAudioCtx.createBufferSource();
              vSource.buffer = buf;
              const vGain = exportAudioCtx.createGain();
              vGain.gain.setValueAtTime(1.4, cursor);
              vSource.connect(vGain);
              vGain.connect(dest);
              vSource.start(cursor);
              activeSources.push(vSource);
              cursor += buf.duration + gapSec;
            }
            voiceIncluded = true;
          }
        }

        dest.stream.getAudioTracks().forEach((track) => {
          track.enabled = true;
          combinedTracks.push(track);
        });
      } catch {
        // Fallback to video-only stream if AudioContext mixing fails
      }
    }

    const recordStream = new MediaStream(combinedTracks);
    const chunks: BlobPart[] = [];
    const recorder = mimeType
      ? new MediaRecorder(recordStream, {
          mimeType,
          videoBitsPerSecond: 3_000_000,
          audioBitsPerSecond: 128_000,
        })
      : new MediaRecorder(recordStream);

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const blobPromise = new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => {
        for (const s of activeSources) {
          try {
            s.stop();
          } catch {
            // ignore
          }
        }
        try {
          keepaliveOsc?.stop();
        } catch {
          // ignore
        }
        recordStream.getTracks().forEach((t) => {
          try {
            t.stop();
          } catch {
            // ignore
          }
        });
        const finalType = mimeType || 'video/webm';
        const out = new Blob(chunks, { type: finalType });
        if (exportAudioCtx) {
          void exportAudioCtx.close().catch(() => {});
        }
        if (out.size === 0) reject(new Error('Empty video output.'));
        else resolve(out);
      };
      recorder.onerror = () => reject(new Error('Failed to encode commercial video.'));
    });

    // Start without small timeslice so browsers emit a clean continuous container (never truncated at ~3s!)
    recorder.start();
    const startTs = performance.now();

    await new Promise<void>((resolve) => {
      const intervalId = window.setInterval(() => {
        const elapsed = performance.now() - startTs;
        const pct = Math.min(100, Math.round((elapsed / totalMs) * 100));
        setExportProgress(pct);

        const clampedElapsed = Math.min(totalMs, elapsed);
        drawCommercialFrame({
          ctx,
          width,
          height,
          imageMap: exportImageMap,
          cuts,
          elapsedMs: clampedElapsed,
          totalMs,
          lang,
          referralCode: effectiveCode,
          inviteUrl,
          captionChunks,
          bpm,
          isPlayingAudio: true,
        });

        const frameReq = videoTrack as unknown as { requestFrame?: () => void } | undefined;
        if (frameReq && typeof frameReq.requestFrame === 'function') {
          try {
            frameReq.requestFrame();
          } catch {
            // ignore
          }
        }

        if (elapsed >= totalMs + 150) {
          window.clearInterval(intervalId);
          resolve();
        }
      }, 33);
    });

    recorder.stop();
    const blob = await blobPromise;
    const durationSec = Math.round(totalMs / 1000);
    if (!voiceEnabled || voiceIncluded) {
      lastVideoBlobRef.current = { key: cacheKey, blob, ext, durationSec };
    }
    return {
      blob,
      ext,
      durationSec,
      voiceIncluded,
      voiceError,
    };
  }, [
    format,
    clipMode,
    lang,
    effectiveCode,
    inviteUrl,
    musicStyle,
    voiceEnabled,
    voiceDelivery,
    voiceName,
    ttsStyleHint,
    authToken,
    voiceScriptBatches,
    defaultDurationMs,
    cuts,
    captionChunks,
    bpm,
  ]);

  const handleDownloadVideo = async () => {
    const unlockedCtx = createUnlockedAudioContextSync();
    stopLiveAudio();
    setIsPlaying(false);
    setExportingAction('download');
    setExportProgress(0);
    setFeedback(null);
    try {
      const { blob, ext, durationSec, voiceIncluded, voiceError } = await renderPromoVideoFile(unlockedCtx);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `choychat_commercial_${clipMode === 'all' ? 'all6' : `spot${clipMode + 1}`}_${format === '9:16' ? 'reels' : 'landscape'}_${lang}${effectiveCode ? `_${effectiveCode}` : ''}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      if (voiceEnabled && !voiceIncluded) {
        setFeedback(
          `Downloaded ${durationSec}s ${ext.toUpperCase()} commercial with background music (${voiceError || 'AI voiceover unavailable'}).`
        );
      } else {
        setFeedback(
          `Downloaded ${durationSec}s commercial video (${ext.toUpperCase()}) with ${musicStyle === 'none' ? 'no music' : 'background music'}${voiceIncluded ? ` + ${voiceName} voiceover` : ''}!`
        );
      }
    } catch (err: unknown) {
      if (unlockedCtx) void unlockedCtx.close().catch(() => {});
      setFeedback(err instanceof Error ? err.message : 'Unable to export video right now.');
    } finally {
      setExportingAction(null);
      setExportProgress(0);
    }
  };

  const tryNativeShareFile = async (item: {
    blob: Blob;
    ext: 'mp4' | 'webm';
    fileName: string;
    caption: string;
  }): Promise<'shared' | 'aborted' | 'fallback'> => {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
      return 'fallback';
    }
    const mime = item.ext === 'mp4' ? 'video/mp4' : 'video/webm';
    const file = new File([item.blob], item.fileName, { type: mime });
    try {
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'Choy Chat — Official Commercial Ad',
          text: item.caption,
          files: [file],
        });
        return 'shared';
      }
      return 'fallback';
    } catch (err: unknown) {
      const name = err instanceof Error ? err.name : '';
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      if (name === 'AbortError' || msg.includes('abort') || msg.includes('cancel')) {
        return 'aborted';
      }
      return 'fallback';
    }
  };

  const handleShareVideo = async () => {
    stopLiveAudio();
    setIsPlaying(false);

    if (readyShareVideo && (!voiceEnabled || readyShareVideo.voiceIncluded)) {
      const result = await tryNativeShareFile(readyShareVideo);
      if (result === 'shared') {
        setFeedback(`Commercial video ${readyShareVideo.audioSummary} shared successfully!`);
        return;
      }
      if (result === 'aborted') {
        setFeedback(null);
        return;
      }
      triggerBlobDownload(readyShareVideo.blob, readyShareVideo.fileName);
      const copied = await safeCopyToClipboard(readyShareVideo.caption);
      setFeedback(
        copied
          ? `Commercial (${readyShareVideo.ext.toUpperCase()}) ${readyShareVideo.audioSummary} saved & caption copied — attach the saved video file on your post!`
          : `Commercial (${readyShareVideo.ext.toUpperCase()}) ${readyShareVideo.audioSummary} saved — attach the saved video file on your post!`
      );
      return;
    }

    const unlockedCtx = createUnlockedAudioContextSync();
    setExportingAction('share');
    setExportProgress(0);
    setFeedback(null);
    const caption = `${ALL_REEL_CUTS[2].headline[lang]} — Join Choy Chat free: ${inviteUrl}${effectiveCode ? ` (Code: ${effectiveCode})` : ''}`;
    try {
      const { blob, ext, durationSec, voiceIncluded, voiceError } = await renderPromoVideoFile(unlockedCtx);
      const fileName = `choychat_commercial_${clipMode === 'all' ? 'all6' : `spot${clipMode + 1}`}_${effectiveCode || 'invite'}.${ext}`;
      const audioSummary = voiceIncluded
        ? `with ${voiceName} voiceover + background music`
        : `with background music${voiceError ? ` (${voiceError})` : ''}`;
      const previewUrl = URL.createObjectURL(blob);
      const item = { blob, previewUrl, ext, fileName, caption, audioSummary, voiceIncluded };
      setReadyShareVideo(item);

      const result = await tryNativeShareFile(item);
      if (result === 'shared') {
        setFeedback(`Commercial video (${durationSec}s) ${audioSummary} shared successfully!`);
        return;
      }
      if (result === 'aborted') {
        setFeedback(null);
        return;
      }

      triggerBlobDownload(blob, fileName);
      const copied = await safeCopyToClipboard(caption);
      setFeedback(
        `${durationSec}s Video (${ext.toUpperCase()}) ${audioSummary} saved${copied ? ' + caption copied' : ''}! Play the preview below or tap "Open Share Sheet" / post the saved file.`
      );
    } catch (err: unknown) {
      if (unlockedCtx) void unlockedCtx.close().catch(() => {});
      setFeedback(err instanceof Error ? err.message : 'Could not prepare commercial video right now.');
    } finally {
      setExportingAction(null);
      setExportProgress(0);
    }
  };

  const handleCopyVideoCaption = async () => {
    const caption =
      lang === 'english'
        ? `Watch & join Choy Chat — private chat, local food delivery, 120 Choy Coins + 2 FREE VIP Crowns on your first 5 invites! Sign up here: ${inviteUrl}${effectiveCode ? ` | Code: ${effectiveCode}` : ''}`
        : `Tan-awa ug apil sa Choy Chat — libre chat, food delivery, ug hangtod 120 Choy Coins + 2 FREE VIP Crowns sa imong 5 ka invites! Register diri: ${inviteUrl}${effectiveCode ? ` | Code: ${effectiveCode}` : ''}`;
    const ok = await safeCopyToClipboard(caption);
    if (ok) {
      setCopiedCaption(true);
      setFeedback('Commercial caption & invite link copied to clipboard.');
      window.setTimeout(() => setCopiedCaption(false), 2000);
    } else {
      setFeedback('Could not copy automatically. Please copy the invite link from the top bar.');
    }
  };

  const activeCutIdx = Math.min(
    cuts.length - 1,
    Math.floor((elapsedMs / Math.max(1, liveDurationMsRef.current)) * cuts.length)
  );

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3
            className="text-xl font-bold tracking-tight text-slate-950 dark:text-white flex items-center gap-2"
            style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
          >
            <Film className="w-5 h-5 text-[#EA580C]" />
            <span>01. Realistic Commercial Ad Video Studio</span>
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            6-cut cinema motion commercial with floating UI notifications, kinetic voice captions, AI voiceover, and background music — ready to download &amp; share.
          </p>
        </div>

        {/* Aspect Ratio Selector */}
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 self-start sm:self-auto shrink-0">
          {(
            [
              { id: '9:16', label: '9:16 Reels / TikTok' },
              { id: '16:9', label: '16:9 Facebook Feed' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              disabled={Boolean(exportingAction)}
              onClick={() => setFormat(opt.id)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                format === opt.id
                  ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split Body */}
      <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Real-Time Canvas Commercial Stage */}
        <div className="lg:col-span-7 flex flex-col items-center gap-3 bg-slate-100 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <div
            onClick={() => {
              if (!isPreparingAudio && !exportingAction) {
                void handleTogglePlay();
              }
            }}
            className={`relative w-full overflow-hidden rounded-xl bg-slate-950 shadow-xl cursor-pointer group ${
              format === '9:16' ? 'max-w-[336px] aspect-[9/16]' : 'aspect-video'
            }`}
          >
            <canvas
              ref={stageCanvasRef}
              className="w-full h-full block object-cover"
            />
            {!isPlaying && !exportingAction && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition">
                <div className="w-16 h-16 rounded-full bg-[#EA580C]/95 text-white shadow-lg flex items-center justify-center transition-transform group-hover:scale-105">
                  {isPreparingAudio ? (
                    <Loader2 className="w-7 h-7 animate-spin" />
                  ) : (
                    <Play className="w-7 h-7 ml-0.5 fill-current" />
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Interactive Timeline Cut Scrubber */}
          <div className="w-full flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Live 1:1 Broadcast Preview — identical to exported video
            </span>
            <div className="inline-flex items-center gap-1">
              {cuts.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  disabled={Boolean(exportingAction)}
                  onClick={() => {
                    const targetMs = (idx / cuts.length) * liveDurationMsRef.current + 120;
                    elapsedBeforePauseRef.current = targetMs;
                    setElapsedMs(targetMs);
                  }}
                  className={`px-2 py-1 rounded-md font-mono text-[10px] font-bold transition ${
                    idx === activeCutIdx
                      ? 'bg-[#0D4F2B] text-white'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-400'
                  }`}
                >
                  C{idx + 1}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Playback, Music/Voice Mixer, Clip Mode & Export */}
        <div className="lg:col-span-5 space-y-5">
          {/* Playback Controls */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Commercial Preview Playback
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isPreparingAudio || Boolean(exportingAction)}
                onClick={() => void handleTogglePlay()}
                className="flex-1 px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap transition disabled:opacity-60"
              >
                {isPreparingAudio ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                <span>
                  {isPreparingAudio
                    ? 'Preparing Voice + Beat...'
                    : isPlaying
                    ? 'Pause Ad'
                    : 'Play Commercial'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  stopLiveAudio();
                  setIsPlaying(false);
                  elapsedBeforePauseRef.current = 0;
                  setElapsedMs(0);
                }}
                aria-label="Restart Commercial"
                className="p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextMuted = !muted;
                  setMuted(nextMuted);
                  if (nextMuted && isPlaying) {
                    stopLiveAudio();
                  }
                }}
                aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
                className="p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition"
              >
                {muted ? (
                  <VolumeX className="w-4 h-4 text-rose-500" />
                ) : (
                  <Volume2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                )}
              </button>
            </div>
          </div>

          {/* Music & AI Voiceover Studio Controls */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-4 space-y-3.5">
            <div className="space-y-1.5">
              <label
                htmlFor="promo-video-music-select"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5"
              >
                <Music className="w-3.5 h-3.5 text-[#EA580C]" />
                <span>Background Music Track</span>
              </label>
              <select
                id="promo-video-music-select"
                value={musicStyle}
                disabled={Boolean(exportingAction)}
                onChange={(e) => setMusicStyle(e.target.value as PromoMusicStyle)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {PROMO_MUSIC_OPTIONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label} ({m.bpmLabel})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                  <Mic className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>AI Voiceover Narrator</span>
                </span>
                <button
                  type="button"
                  disabled={Boolean(exportingAction)}
                  onClick={() => setVoiceEnabled((v) => !v)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                    voiceEnabled
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {voiceEnabled ? 'Voice ON' : 'Voice OFF'}
                </button>
              </div>

              {voiceEnabled && (
                <>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={Boolean(exportingAction)}
                      onClick={() => {
                        setVoiceDelivery('commercial');
                        if (musicStyle === 'jingle_pop' || musicStyle === 'rap_anthem') {
                          setMusicStyle('upbeat_pop');
                        }
                      }}
                      className={`px-2.5 py-2 rounded-lg text-[11px] font-bold border transition ${
                        voiceDelivery === 'commercial'
                          ? 'bg-[#0D4F2B] border-[#0D4F2B] text-white'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                      }`}
                    >
                      Commercial Announcer
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(exportingAction)}
                      onClick={() => {
                        setVoiceDelivery('song_jingle');
                        if (
                          musicStyle !== 'jingle_pop' &&
                          musicStyle !== 'rap_anthem' &&
                          musicStyle !== 'none'
                        ) {
                          setMusicStyle('jingle_pop');
                        }
                      }}
                      className={`px-2.5 py-2 rounded-lg text-[11px] font-bold border transition ${
                        voiceDelivery === 'song_jingle'
                          ? 'bg-[#EA580C] border-[#EA580C] text-white'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-400'
                      }`}
                    >
                      Song / Rap Jingle
                    </button>
                  </div>

                  <select
                    aria-label="Narrator Voice"
                    value={voiceName}
                    disabled={Boolean(exportingAction)}
                    onChange={(e) => setVoiceName(e.target.value as PromoVoiceId)}
                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {PROMO_VOICE_OPTIONS.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label} — {v.role}
                      </option>
                    ))}
                  </select>
                </>
              )}
            </div>
          </div>

          {/* Commercial Cut Mode Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Commercial Ad Version
              </span>
              <button
                type="button"
                disabled={Boolean(exportingAction)}
                onClick={() => setClipMode('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                  clipMode === 'all'
                    ? 'bg-[#0D4F2B] text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                All 6 Scripts Combined
              </button>
            </div>
            <div className="space-y-1.5">
              {SCENE_TABS.map((tab) => {
                const active = clipMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    disabled={Boolean(exportingAction)}
                    onClick={() => setClipMode(tab.id)}
                    className={`w-full text-left px-3.5 py-2 rounded-xl border transition flex items-center justify-between gap-3 ${
                      active
                        ? 'border-[#0D4F2B] dark:border-emerald-400 bg-emerald-50/60 dark:bg-emerald-950/30'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {active ? `Active · 3-Cut Ad Spot ${tab.step}` : `3-Cut Spot ${tab.step}`}
                      </div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {tab.title[lang]}
                      </div>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                      {tab.step}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Download & Share Video Export Actions */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Export &amp; Share Realistic Commercial (With Audio)
            </div>

            {exportingAction && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#EA580C]" />
                    Rendering cinema cuts, captions, voiceover &amp; beat...
                  </span>
                  <span className="font-mono tabular-nums font-bold">{exportProgress}%</span>
                </div>
                <div className="h-1.5 w-full rounded-sm bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-[#EA580C] transition-all duration-100"
                    style={{ width: `${exportProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={Boolean(exportingAction)}
                onClick={() => void handleDownloadVideo()}
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#DC4F08] text-white text-xs font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap transition disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                <span>{exportingAction === 'download' ? 'Rendering...' : 'Download Commercial'}</span>
              </button>
              <button
                type="button"
                disabled={Boolean(exportingAction)}
                onClick={() => void handleShareVideo()}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-white text-xs font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap transition disabled:opacity-60"
              >
                <Share2 className="w-4 h-4" />
                <span>{exportingAction === 'share' ? 'Preparing...' : 'Share Commercial'}</span>
              </button>
            </div>

            {readyShareVideo && (
              <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/30 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-amber-950 dark:text-amber-200">
                  <span>
                    Ready ({readyShareVideo.ext.toUpperCase()} · {readyShareVideo.voiceIncluded ? 'Voiceover + Music' : 'Music Only'})
                  </span>
                  <button
                    type="button"
                    onClick={() => triggerBlobDownload(readyShareVideo.blob, readyShareVideo.fileName)}
                    className="underline hover:no-underline text-[#EA580C] dark:text-amber-300"
                  >
                    Save Video
                  </button>
                </div>
                <video
                  src={readyShareVideo.previewUrl}
                  controls
                  playsInline
                  className="w-full max-h-48 rounded-lg bg-black object-contain"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                    <button
                      type="button"
                      onClick={() => void handleShareVideo()}
                      className="px-3 py-1.5 rounded-lg bg-[#0D4F2B] hover:bg-[#0A3E22] text-white text-[11px] font-bold inline-flex items-center gap-1 transition"
                    >
                      <Share2 className="w-3 h-3" />
                      <span>Open Share Sheet</span>
                    </button>
                  )}
                  <a
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(inviteUrl)}&quote=${encodeURIComponent(readyShareVideo.caption)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 rounded-lg bg-[#1877F2] hover:opacity-90 text-white text-[11px] font-semibold inline-flex items-center gap-1 transition"
                  >
                    <span>Facebook</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(readyShareVideo.caption)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 rounded-lg bg-[#16A34A] hover:opacity-90 text-white text-[11px] font-semibold inline-flex items-center gap-1 transition"
                  >
                    <span>WhatsApp</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <a
                    href={`https://t.me/share/url?url=${encodeURIComponent(inviteUrl)}&text=${encodeURIComponent(readyShareVideo.caption)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 rounded-lg bg-[#0284C7] hover:opacity-90 text-white text-[11px] font-semibold inline-flex items-center gap-1 transition"
                  >
                    <span>Telegram</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div className="text-[10px] text-amber-900/80 dark:text-amber-300/80">
                  Tip: Tap &quot;Open Share Sheet&quot; on phone to send the video directly, or upload the saved {readyShareVideo.ext.toUpperCase()} file on Facebook / WhatsApp.
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => void handleCopyVideoCaption()}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
            >
              {copiedCaption ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCaption ? 'Copied Commercial Caption + Link' : 'Copy Ad Caption & Invite Link'}</span>
            </button>
          </div>

          {feedback && (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3.5 py-2.5 text-xs font-medium text-emerald-900 dark:text-emerald-200">
              {feedback}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
