import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Check,
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  Loader2,
  Megaphone,
  MessageSquare,
  Mic,
  Music,
  Share2,
  ShieldCheck,
  Sparkles,
  Square,
  Video,
  Volume2,
} from 'lucide-react';
import posterAllInOneImg from '../assets/images/promo_poster_allinone_1796099796317.jpg';
import posterRewardsImg from '../assets/images/promo_poster_rewards_1796099796971.jpg';
import posterStoreImg from '../assets/images/promo_poster_store_1796099797008.jpg';
import { PromoVideoPreviewPlayer, type VideoPresetSync } from './PromoVideoPreviewPlayer';
import { ChoySlotVideoPosterAd } from './ChoySlotVideoPosterAd';
import { ChoyLoanVideoPosterAd } from './ChoyLoanVideoPosterAd';
import { ChoyInvestVideoPosterAd } from './ChoyInvestVideoPosterAd';
import {
  fetchMultiPartPromoVoiceoverWavs,
  mixMultiVoiceoverAndMusicToWavBlob,
  PROMO_MUSIC_OPTIONS,
  PROMO_VOICE_OPTIONS,
  renderCommercialSoundtrackBuffer,
  schedulePromoMusicTrack,
  speakBrowserAdFallback,
  stopBrowserSpeech,
  type PromoMusicStyle,
  type PromoVoiceId,
} from '../utils/promoAudioEngine';

export type PromoLanguage = 'bisaya' | 'english';
export type PromoPosterId = 'all_in_one' | 'invite_earn' | 'choy_store';
export type PromoScriptId = 'all_combined' | 'song_jingle' | 'facebook' | 'messenger' | 'tiktok';

interface PromoAdKitPanelProps {
  referralCode?: string;
  authToken?: string | null;
  userName?: string;
  compact?: boolean;
  isAdmin?: boolean;
  onCreateAccount?: () => void;
}

interface PosterTemplate {
  id: PromoPosterId;
  sceneIdx: 0 | 1 | 2;
  issue: string;
  label: string;
  image: string;
  imageAlt: string;
  accentHex: string;
  defaultVoice: PromoVoiceId;
  defaultMusic: PromoMusicStyle;
  voiceoverScript: Record<PromoLanguage, string>;
  kicker: Record<PromoLanguage, string>;
  headline: Record<PromoLanguage, string>;
  subheadline: Record<PromoLanguage, string>;
  bullets: Record<PromoLanguage, string[]>;
  cta: Record<PromoLanguage, string>;
}

const SCRIPT_AUDIO_PRESETS: Record<PromoScriptId, { voice: PromoVoiceId; music: PromoMusicStyle }> = {
  all_combined: { voice: 'Kore', music: 'upbeat_pop' },
  song_jingle: { voice: 'Puck', music: 'jingle_pop' },
  facebook: { voice: 'Kore', music: 'upbeat_pop' },
  messenger: { voice: 'Zephyr', music: 'warm_cafe' },
  tiktok: { voice: 'Puck', music: 'hype_beat' },
};

const POSTER_TEMPLATES: PosterTemplate[] = [
  {
    id: 'all_in_one',
    sceneIdx: 0,
    issue: '01',
    label: 'All-in-One App Poster',
    image: posterAllInOneImg,
    imageAlt: 'Friends at a sunlit local cafe using Choy Chat over coffee and freshly cooked meals',
    accentHex: '#EA580C',
    defaultVoice: 'Kore',
    defaultMusic: 'upbeat_pop',
    voiceoverScript: {
      bisaya:
        'Kapoy na mag-balhin-balhin ug app? Sulayi ang Choy Chat! Usa ka app lang para sa libre nga private chat, HD video call, food store delivery, ug CHOY STORE rewards. Apil na karon!',
      english:
        'Tired of switching between five different apps? Meet Choy Chat — one fast app for private chat, HD video calls, neighborhood food delivery, and real CHOY STORE rewards. Join free today!',
    },
    kicker: {
      bisaya: 'CHOY CHAT · CHAT · FOOD · WALLET · REWARDS',
      english: 'CHOY CHAT · MESSAGING · FOOD · WALLET · REWARDS',
    },
    headline: {
      bisaya: 'Usa Ka App Lang Para sa Chat, Pagkaon, ug Rewards.',
      english: 'One Fast App for Chat, Local Food, and Real Rewards.',
    },
    subheadline: {
      bisaya: 'Libre chat & video call, order sa local kitchens, ug maka-redeem sa CHOY STORE.',
      english: 'Private messaging, HD calls, neighborhood food delivery, and Choy Coins rewards.',
    },
    bullets: {
      bisaya: [
        'Private Chat, Group Chat & HD Video Calls',
        'Food Store & Local Neighborhood Delivery',
        'Choy Wallet + CHOY STORE Coin Rewards',
        'Verified Agent On Duty & Admin-Only Cash-In',
      ],
      english: [
        'Private Chat, Group Chats & HD Video Calls',
        'Fresh Neighborhood Food & Marketplace Orders',
        'Choy Wallet + CHOY STORE Gift Redemptions',
        'Verified Agents On Duty & Admin-Only Cash-In',
      ],
    },
    cta: {
      bisaya: 'APIL NA KARON · LIBRE REGISTRATION',
      english: 'JOIN FREE TODAY · INSTALL ON PHONE OR WEB',
    },
  },
  {
    id: 'invite_earn',
    sceneIdx: 1,
    issue: '02',
    label: 'Invite & Earn Crown Poster',
    image: posterRewardsImg,
    imageAlt: 'Gold Choy reward coins and emerald metallic VIP Crown membership card beside a smartphone',
    accentHex: '#D97706',
    defaultVoice: 'Puck',
    defaultMusic: 'hype_beat',
    voiceoverScript: {
      bisaya:
        'Gusto ka ug libre coins ug VIP Crowns? Pag-invite ug lima ka friends sa Choy Chat! Kuha dayon ug 20, 40, ug 60 Choy Coins plus libre 1-Month Starter ug Enterprise VIP Crown automatic sa imong Achievement Table!',
      english:
        'Want free Choy Coins and VIP Crowns? Invite five friends to Choy Chat and automatically unlock 120 Choy Coins plus free one-month Starter and Enterprise VIP Crown coupons in your Achievement Table!',
    },
    kicker: {
      bisaya: 'INVITE & EARN · AUTOMATIC ACHIEVEMENT REWARDS',
      english: 'INVITE & EARN · AUTOMATIC ACHIEVEMENT REWARDS',
    },
    headline: {
      bisaya: 'Invite 5 Friends, Kuha ug 120 Coins + 2 FREE VIP Crowns!',
      english: 'Invite 5 Friends, Claim 120 Coins + 2 Free VIP Crowns.',
    },
    subheadline: {
      bisaya: 'Diretso sa Achievement Table kada verified invite — claimable anytime.',
      english: 'Every verified sign-up posts straight to your Achievement Table with flexible Crown coupons.',
    },
    bullets: {
      bisaya: [
        '1st Invite: 20 Choy Coins · 2nd: 40 Coins · 3rd: 60 Coins',
        '4th Invite: FREE 1-Month Starter Crown Coupon',
        '5th Invite: FREE 1-Month Enterprise Crown Coupon',
        'Level Up imong Badge & EXP Rank kada activity',
      ],
      english: [
        '1st Invite: 20 Coins · 2nd: 40 Coins · 3rd: 60 Coins',
        '4th Invite: FREE 1-Month Starter Crown Coupon',
        '5th Invite: FREE 1-Month Enterprise Crown Coupon',
        'Climb Badge & EXP Levels inside Achievement Table',
      ],
    },
    cta: {
      bisaya: 'GAMITA AKONG REFERRAL CODE SA PAG-REGISTER',
      english: 'USE MY REFERRAL CODE WHEN YOU SIGN UP',
    },
  },
  {
    id: 'choy_store',
    sceneIdx: 2,
    issue: '03',
    label: 'CHOY STORE Redeem Poster',
    image: posterStoreImg,
    imageAlt: 'Matte tumbler, heavyweight green hoodie, artisan pastry box, and metallic reward voucher card',
    accentHex: '#0D4F2B',
    defaultVoice: 'Zephyr',
    defaultMusic: 'warm_cafe',
    voiceoverScript: {
      bisaya:
        'I-baylo imong natigom nga Choy Coins sa CHOY STORE ug tinuod nga premyo — GCash vouchers, prepaid load, insulated tumblers, hoodies, ug cafe boxes nga pwede nimo ma-track anytime!',
      english:
        'Turn your Choy Coins into real everyday rewards inside CHOY STORE! Redeem instant GCash vouchers, mobile load, insulated tumblers, heavyweight hoodies, and artisan cafe treats anytime.',
    },
    kicker: {
      bisaya: 'CHOY STORE · COINS TO REAL REWARDS',
      english: 'CHOY STORE · TURN CHOY COINS INTO REWARDS',
    },
    headline: {
      bisaya: 'I-Baylo Imong Choy Coins ug Load, Vouchers, ug Merch.',
      english: 'Redeem Your Choy Coins for Vouchers, Load, and Gear.',
    },
    subheadline: {
      bisaya: 'GCash vouchers, mobile load, hoodies, tumblers, café box, ug VIP passes.',
      english: 'Instant wallet vouchers, prepaid load, insulated tumblers, hoodies, and cafe treats.',
    },
    bullets: {
      bisaya: [
        'GCash Vouchers & Prepaid Mobile Load Redemption',
        'Insulated Tumblers, Hoodies & Artisan Cafe Boxes',
        'Instant Tracking sa Orders & Claim Codes',
        'Safe Transactions — Official Admin Account Only',
      ],
      english: [
        'Instant GCash Vouchers & Mobile Load Redemptions',
        'Everyday Gear: Tumblers, Hoodies & Cafe Treats',
        'Live Order Status & Unique Redemption Codes',
        'Protected Cash-In via Official Admin Account Only',
      ],
    },
    cta: {
      bisaya: 'MAG-IPON NA UG CHOY COINS SA CHOY CHAT',
      english: 'START EARNING CHOY COINS ON CHOY CHAT',
    },
  },
];

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

async function renderPosterCanvasBlob(
  poster: PosterTemplate,
  lang: PromoLanguage,
  referralCode: string,
  inviteUrl: string
): Promise<Blob> {
  const width = 1200;
  const height = 1500;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  // Background deep navy/slate surface
  ctx.fillStyle = '#070E20';
  ctx.fillRect(0, 0, width, height);

  // Draw studio image on top 56% of poster
  const imgHeight = 820;
  await new Promise<void>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const scale = Math.max(width / img.width, imgHeight / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const offsetX = (width - drawW) / 2;
      const offsetY = (imgHeight - drawH) / 2;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, imgHeight);
      ctx.clip();
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
      ctx.restore();
      resolve();
    };
    img.onerror = () => resolve();
    img.src = poster.image;
  });

  // Measured contrast scrim from image into lower editorial panel
  const grad = ctx.createLinearGradient(0, 260, 0, imgHeight + 40);
  grad.addColorStop(0, 'rgba(7, 14, 32, 0.08)');
  grad.addColorStop(0.55, 'rgba(7, 14, 32, 0.58)');
  grad.addColorStop(1, '#070E20');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 260, width, imgHeight - 220);

  // Top bar brand lockup on poster
  ctx.fillStyle = 'rgba(7, 14, 32, 0.78)';
  ctx.fillRect(56, 48, 250, 56);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(56, 48, 250, 56);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('CHOY CHAT', 86, 86);

  // Poster issue marker top-right
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.font = '600 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`CAMPAIGN ${poster.issue} · 2026`, width - 64, 84);
  ctx.textAlign = 'left';

  // Kicker
  const leftPad = 68;
  const contentW = width - leftPad * 2;
  ctx.fillStyle = '#F59E0B';
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(poster.kicker[lang], leftPad, 700);

  // Headline
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 58px "Plus Jakarta Sans", system-ui, sans-serif';
  const headlineLines = wrapCanvasText(ctx, poster.headline[lang], contentW, 3);
  let y = 768;
  for (const line of headlineLines) {
    ctx.fillText(line, leftPad, y);
    y += 70;
  }

  // Subheadline
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '400 28px "DM Sans", system-ui, sans-serif';
  const subLines = wrapCanvasText(ctx, poster.subheadline[lang], contentW, 2);
  y += 6;
  for (const line of subLines) {
    ctx.fillText(line, leftPad, y);
    y += 40;
  }

  // Divider line
  y += 18;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(leftPad, y);
  ctx.lineTo(width - leftPad, y);
  ctx.stroke();

  // Feature bullets
  y += 46;
  ctx.font = '600 26px "DM Sans", system-ui, sans-serif';
  for (const item of poster.bullets[lang]) {
    ctx.fillStyle = poster.accentHex;
    ctx.fillRect(leftPad, y - 16, 12, 12);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillText(item, leftPad + 28, y);
    y += 46;
  }

  // Bottom CTA + Referral Card
  const cardY = height - 210;
  const cardH = 148;
  ctx.fillStyle = '#0F1B36';
  ctx.fillRect(leftPad, cardY, contentW, cardH);
  ctx.strokeStyle = poster.accentHex;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(leftPad, cardY, contentW, cardH);

  ctx.fillStyle = '#F59E0B';
  ctx.font = '700 21px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(poster.cta[lang], leftPad + 30, cardY + 44);

  const cleanCode = referralCode.trim();
  if (cleanCode) {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 36px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`CODE: ${cleanCode.toUpperCase()}`, leftPad + 30, cardY + 94);
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 34px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('Choy Chat · Free Account Sign-Up', leftPad + 30, cardY + 94);
  }

  const displayUrl = inviteUrl.replace(/^https?:\/\//i, '').slice(0, 62);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(displayUrl, leftPad + 30, cardY + 128);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to render PNG poster'));
    }, 'image/png');
  });
}

export const PromoAdKitPanel: React.FC<PromoAdKitPanelProps> = ({
  referralCode = '',
  authToken,
  userName,
  compact = false,
  isAdmin = false,
  onCreateAccount,
}) => {
  const [activeStudioView, setActiveStudioView] = useState<'choy_slot' | 'choy_loan' | 'choy_invest' | 'admin_saved'>('choy_slot');
  const [lang, setLang] = useState<PromoLanguage>('bisaya');
  const [customCode, setCustomCode] = useState(referralCode);
  const [activePosterId, setActivePosterId] = useState<PromoPosterId>('all_in_one');
  const [activeScriptId, setActiveScriptId] = useState<PromoScriptId>('all_combined');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [scriptVoice, setScriptVoice] = useState<PromoVoiceId>('Kore');
  const [scriptMusic, setScriptMusic] = useState<PromoMusicStyle>('upbeat_pop');
  const [loadingAudioKey, setLoadingAudioKey] = useState<string | null>(null);
  const [playingAudioKey, setPlayingAudioKey] = useState<string | null>(null);
  const [isDownloadingWav, setIsDownloadingWav] = useState(false);
  const [videoPreset, setVideoPreset] = useState<VideoPresetSync | null>(null);

  // Fresh reel concepts interactive state
  const [activeFreshConcept, setActiveFreshConcept] = useState<1 | 2 | 3>(1);
  const [phoneDemoStep, setPhoneDemoStep] = useState<1 | 2 | 3>(1);
  const [splitTestMode, setSplitTestMode] = useState<'juggling' | 'choy_chat'>('choy_chat');
  const [storeUnboxItem, setStoreUnboxItem] = useState<0 | 1 | 2 | 3>(0);

  const videoSectionRef = useRef<HTMLDivElement | null>(null);
  const scriptAudioCtxRef = useRef<AudioContext | null>(null);
  const scriptVoiceSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const scriptMusicGainRef = useRef<GainNode | null>(null);
  const scriptStopTimerRef = useRef<number | null>(null);
  const scriptPlaybackRunIdRef = useRef(0);

  const stopAllPanelAudio = useCallback(() => {
    scriptPlaybackRunIdRef.current += 1;
    stopBrowserSpeech();
    if (scriptStopTimerRef.current !== null) {
      window.clearTimeout(scriptStopTimerRef.current);
      scriptStopTimerRef.current = null;
    }
    for (const s of scriptVoiceSourcesRef.current) {
      try {
        s.stop();
      } catch {
        // ignore if already stopped
      }
    }
    scriptVoiceSourcesRef.current = [];
    if (scriptMusicGainRef.current && scriptAudioCtxRef.current) {
      try {
        scriptMusicGainRef.current.gain.setTargetAtTime(
          0.0001,
          scriptAudioCtxRef.current.currentTime,
          0.06
        );
      } catch {
        // ignore
      }
    }
    scriptMusicGainRef.current = null;
    if (scriptAudioCtxRef.current) {
      const ctx = scriptAudioCtxRef.current;
      scriptAudioCtxRef.current = null;
      ctx.close().catch(() => undefined);
    }
    setLoadingAudioKey(null);
    setPlayingAudioKey(null);
  }, []);

  useEffect(() => {
    stopAllPanelAudio();
  }, [activeScriptId, lang, stopAllPanelAudio]);

  useEffect(() => {
    const preset = SCRIPT_AUDIO_PRESETS[activeScriptId];
    setScriptVoice(preset.voice);
    setScriptMusic(preset.music);
  }, [activeScriptId]);

  useEffect(() => {
    return () => {
      stopAllPanelAudio();
    };
  }, [stopAllPanelAudio]);

  useEffect(() => {
    if (referralCode) {
      setCustomCode((prev) => (prev ? prev : referralCode));
      return;
    }
    if (!authToken) return;
    let active = true;
    fetch('/api/choy/achievements/state', {
      headers: { Authorization: `Bearer ${authToken}` },
      credentials: 'same-origin',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.ok || !data.referralCode) return;
        setCustomCode((prev) => (prev ? prev : String(data.referralCode)));
      })
      .catch(() => {
        // Ignore transient lookup error
      });
    return () => {
      active = false;
    };
  }, [referralCode, authToken]);

  const effectiveCode = (customCode || referralCode || '').trim().toUpperCase();

  const inviteUrl = useMemo(() => {
    if (typeof window === 'undefined') return 'https://choychat.app';
    const base = window.location.origin;
    return effectiveCode ? `${base}/?ref=${encodeURIComponent(effectiveCode)}` : base;
  }, [effectiveCode]);

  const activePoster = useMemo(
    () => POSTER_TEMPLATES.find((p) => p.id === activePosterId) || POSTER_TEMPLATES[0],
    [activePosterId]
  );

  const scripts = useMemo<Record<PromoScriptId, { title: string; subtitle: string; text: string; voiceSegments: string[] }>>(() => {
    const codeLineBisaya = effectiveCode
      ? `Referral Code: ${effectiveCode}`
      : 'Referral Code: (kuhaa imong code sa Achievement tab)';
    const codeLineEn = effectiveCode
      ? `Referral Code: ${effectiveCode}`
      : 'Referral Code: (get yours inside Achievement tab)';

    const posterScriptsList = POSTER_TEMPLATES.map((p) => p.voiceoverScript[lang]);

    if (lang === 'english') {
      const fbText = [
        'One app for Private Chat, Local Food Delivery, Choy Wallet, and Real Rewards — meet CHOY CHAT.',
        '',
        'Why people are switching to Choy Chat:',
        '- Free Private Messaging, Group Chats, Voice & HD Video Calls',
        '- Food Store & Neighborhood Delivery from trusted local kitchens',
        '- CHOY STORE: Redeem Choy Coins for GCash vouchers, mobile load, tumblers, hoodies, and cafe treats',
        '- Invite & Earn (Automatic in Achievement Table):',
        '  1st Invite = 20 Choy Coins',
        '  2nd Invite = 40 Choy Coins',
        '  3rd Invite = 60 Choy Coins',
        '  4th Invite = FREE 1-Month Starter Crown Coupon',
        '  5th Invite = FREE 1-Month Enterprise Crown Coupon',
        '- Safe & Verified: Agent On Duty support and Admin-only official Cash-In receiving accounts.',
        '',
        `Sign up free today: ${inviteUrl}`,
        codeLineEn,
      ].join('\n');
      const msgText = [
        'Hey! Try Choy Chat — it combines private chat, HD video calls, local food ordering, and a rewards store in one app.',
        '',
        'Invite 5 friends and get 120 Choy Coins + FREE 1-Month Starter & Enterprise VIP Crowns automatically in your Achievement table.',
        '',
        `Join here: ${inviteUrl}`,
        codeLineEn,
      ].join('\n');
      const ttText = [
        '[0-3s HOOK]',
        '"Did you know you can earn free mobile load, GCash vouchers, and VIP passes just by chatting and inviting friends?"',
        '',
        '[4-15s BODY — Screen record Choy Chat, CHOY STORE & Achievement Table]',
        '"This is Choy Chat — one app for private messaging, local food delivery, Choy Wallet, and CHOY STORE rewards. Every invite pays automatically: 20, 40, then 60 Choy Coins — plus a FREE 1-Month Starter Crown on your 4th invite and Enterprise Crown on your 5th!"',
        '',
        '[16-20s CALL TO ACTION]',
        `"Tap the link in bio or comment HOW to start free today!" (${inviteUrl}${effectiveCode ? ` · Code: ${effectiveCode}` : ''})`,
      ].join('\n');

      const songTextEn = [
        '[CHORUS — CATCHY JINGLE HOOK]',
        'Choy Chat, Choy Chat, one app does it all!',
        'Private chat, group chat, crystal HD video call!',
        '',
        '[VERSE 1 — LOCAL FOOD & WALLET]',
        'Fresh local kitchens delivering hot to your door,',
        'Safe Choy Wallet and verified agents for sure!',
        '',
        '[VERSE 2 — 120 COINS & CHOY STORE]',
        'Invite five friends, watch your wallet shine bright:',
        'Twenty, forty, sixty coins — 120 Coins in sight!',
        'Starter and Enterprise VIP Crowns unlock free,',
        'Redeem GCash, load, tumblers, and hoodies at CHOY STORE!',
        '',
        '[OUTRO / CTA]',
        `Sign up free today: ${inviteUrl}`,
        codeLineEn,
      ].join('\n');

      return {
        all_combined: {
          title: 'All 6 Scripts Combined (3 Posters + 3 Channels)',
          subtitle: 'Complete master script & combined multi-part voiceover across all 6 promo spots',
          text: [
            '=== PART 1: ALL-IN-ONE APP ===',
            posterScriptsList[0],
            '',
            '=== PART 2: INVITE 5 & EARN 120 COINS + 2 VIP CROWNS ===',
            posterScriptsList[1],
            '',
            '=== PART 3: CHOY STORE REDEEM ===',
            posterScriptsList[2],
            '',
            '=== PART 4: FACEBOOK FEED AD ===',
            fbText,
            '',
            '=== PART 5: MESSENGER / GC BROADCAST ===',
            msgText,
            '',
            '=== PART 6: TIKTOK / REELS WALKTHROUGH ===',
            ttText,
          ].join('\n'),
          voiceSegments: [
            `${posterScriptsList[0]} ${posterScriptsList[1]}`,
            `${posterScriptsList[2]} ${msgText} Register free today! ${effectiveCode ? `Use referral code ${effectiveCode}!` : ''}`,
          ],
        },
        song_jingle: {
          title: 'Choy Chat Song / Rap Jingle (Free Built-In)',
          subtitle: 'Rhythmic AI jingle vocals + catchy pop or rap beat — ready to play, download WAV, or load into Video Studio',
          text: songTextEn,
          voiceSegments: [
            'Choy Chat, Choy Chat, one app does it all! Private chat, group chat, crystal HD video call! Fresh local kitchens delivering hot to your door, safe Choy Wallet and verified agents for sure!',
            `Invite five friends, watch your wallet shine bright: twenty, forty, sixty coins — one-twenty coins in sight! Starter and Enterprise VIP Crowns unlock free, redeem GCash, load, tumblers, and hoodies at CHOY STORE! ${
              effectiveCode ? `Drop referral code ${effectiveCode}, join the Choy Chat crew!` : 'Sign up free today, Choy Chat is the way!'
            }`,
          ],
        },
        facebook: {
          title: 'Facebook Post',
          subtitle: 'High-converting feed post with full reward ladder',
          text: `${fbText}\n\nSend a message if you want a quick walkthrough!`,
          voiceSegments: [fbText],
        },
        messenger: {
          title: 'Messenger / GC Broadcast',
          subtitle: 'Short & direct message for friends and group chats',
          text: msgText,
          voiceSegments: [msgText],
        },
        tiktok: {
          title: 'TikTok / Reels Script (20s)',
          subtitle: 'Hook + screen recording walkthrough + call to action',
          text: ttText,
          voiceSegments: [ttText],
        },
      };
    }

    const fbBisaya = [
      'STOP SCROLLING! Usa ka app lang — Chat, Pagkaon, Wallet, ug Rewards naa na tanan sa CHOY CHAT!',
      '',
      'Kapoy na mag-balhin-balhin ug app? Sa Choy Chat, dili lang ka mag-chat ug mag-video call — maka-ipon ug maka-redeem pa ka ug tinuod nga rewards:',
      '- Libre Chat, Group Chat, Voice & HD Video Calls + Newsfeed',
      '- Food Store & Marketplace — fresh local dishes delivered diretso',
      '- CHOY STORE — I-redeem imong Choy Coins ug GCash vouchers, mobile load, tumblers, hoodies, ug VIP passes',
      '- Invite & Earn (Automatic sa Achievement Table):',
      '  1st Invite = 20 Choy Coins',
      '  2nd Invite = 40 Choy Coins',
      '  3rd Invite = 60 Choy Coins',
      '  4th Invite = FREE 1-Month Starter Crown Coupon',
      '  5th Invite = FREE 1-Month Enterprise Crown Coupon',
      '- Safe & Verified — Naay Agent On Duty ug official Admin receiving account para sigurado imong transactions.',
      '',
      `Apil na karon (libre registration): ${inviteUrl}`,
      codeLineBisaya,
    ].join('\n');
    const msgBisaya = [
      'Uy! Naa nay bag-ong all-in-one app — Choy Chat.',
      'Pwede ka mag-chat, video call, mag-order sa marketplace, ug maka-earn ug Choy Coins nga ma-redeem ug load, GCash voucher, ug VIP Crown sa CHOY STORE!',
      '',
      'Kung mag-invite ka ug 5 ka friends, naa kay 120 Choy Coins + FREE 1-Month Starter & Enterprise Crown automatic sa imong Achievement table.',
      '',
      `Try na diri: ${inviteUrl}`,
      codeLineBisaya,
    ].join('\n');
    const ttBisaya = [
      '[0-3s HOOK]',
      '"Kabalo ba ka nga pwede ka maka-libre ug load, GCash voucher, ug VIP Crown pinaagi lang sa pag-chat ug pag-invite?"',
      '',
      '[4-15s BODY — I-screen record ang Choy Chat, CHOY STORE ug Achievement Table]',
      '"Mao ni ang Choy Chat — all-in-one app nga naay private chat, food marketplace, Choy Wallet, ug CHOY STORE. Kada invite nimo, mosaka imong coins: 20, 40, 60 coins — unya sa ika-4 ug ika-5 nga invite, libre na ka ug 1-Month Starter ug Enterprise Crown!"',
      '',
      '[16-20s CALL TO ACTION]',
      `"Comment ug HOW o i-click ang link sa bio para makasugod ka karon dayon!" (${inviteUrl}${effectiveCode ? ` · Code: ${effectiveCode}` : ''})`,
    ].join('\n');

    const songTextBisaya = [
      '[CHORUS — CATCHY JINGLE HOOK]',
      'Choy Chat, Choy Chat, usa ka app lang tanan!',
      'Libre chat, group chat, ug HD video call sa tanan!',
      '',
      '[VERSE 1 — FOOD STORE & WALLET]',
      'Fresh local food order diretso sa imong balay,',
      'Safe nga Choy Wallet ug verified agents kanunay!',
      '',
      '[VERSE 2 — 120 COINS & CHOY STORE]',
      'Imbitar ug lima ka barkada, coins mosaka dayon:',
      'Baynte, kwarenta, sayisenta — 120 Choy Coins ma-angkon!',
      'Duha ka VIP Crowns libre sa Achievement Table,',
      'I-redeem ug GCash, load, hoodie ug tumbler sa CHOY STORE!',
      '',
      '[OUTRO / CTA]',
      `Register na nga libre: ${inviteUrl}`,
      codeLineBisaya,
    ].join('\n');

    return {
      all_combined: {
        title: 'All 6 Scripts Combined (3 Posters + 3 Channels)',
        subtitle: 'Kompleto nga master ad script ug multi-part voiceover sa tanang 6 ka promo spots',
        text: [
          '=== PART 1: ALL-IN-ONE APP ===',
          posterScriptsList[0],
          '',
          '=== PART 2: INVITE 5 & EARN 120 COINS + 2 VIP CROWNS ===',
          posterScriptsList[1],
          '',
          '=== PART 3: CHOY STORE REDEEM ===',
          posterScriptsList[2],
          '',
          '=== PART 4: FACEBOOK FEED AD ===',
          fbBisaya,
          '',
          '=== PART 5: MESSENGER / GC BROADCAST ===',
          msgBisaya,
          '',
          '=== PART 6: TIKTOK / REELS WALKTHROUGH ===',
          ttBisaya,
        ].join('\n'),
        voiceSegments: [
          `${posterScriptsList[0]} ${posterScriptsList[1]}`,
          `${posterScriptsList[2]} ${msgBisaya} Apil na karon dayon! ${effectiveCode ? `Gamita ang code ${effectiveCode}!` : ''}`,
        ],
      },
      song_jingle: {
        title: 'Choy Chat Song / Rap Jingle (Free Built-In)',
        subtitle: 'Rhythmic AI jingle vocals + catchy pop o rap beat — paminawa, i-download WAV, o i-load sa Video Studio',
        text: songTextBisaya,
        voiceSegments: [
          'Choy Chat, Choy Chat, usa ka app lang tanan! Libre chat, group chat, ug HD video call sa tanan! Fresh local food order diretso sa imong balay, safe nga Choy Wallet ug verified agents kanunay!',
          `Imbitar ug lima ka barkada, coins mosaka dayon: baynte, kwarenta, sayisenta — one-twenty Choy Coins ma-angkon! Duha ka VIP Crowns libre sa Achievement Table, i-redeem ug GCash, load, hoodie ug tumbler sa CHOY STORE! ${
            effectiveCode ? `Gamita ang code ${effectiveCode}, register na karon dayon!` : 'Sign up na ug libre, Choy Chat para nimo!'
          }`,
        ],
      },
      facebook: {
        title: 'Facebook Post',
        subtitle: 'Pang-hakot ug sign-up ug referrals sa Facebook feed',
        text: `${fbBisaya}\n\nMessage lang kung magpatudlo unsaon pag-register!`,
        voiceSegments: [fbBisaya],
      },
      messenger: {
        title: 'Messenger / GC Broadcast',
        subtitle: 'Paspas basahon para sa barkada ug group chats',
        text: msgBisaya,
        voiceSegments: [msgBisaya],
      },
      tiktok: {
        title: 'TikTok / Reels Script (20s)',
        subtitle: 'Hook + screen recording walkthrough + CTA',
        text: ttBisaya,
        voiceSegments: [ttBisaya],
      },
    };
  }, [lang, inviteUrl, effectiveCode]);

  const handleCopy = async (text: string, key: string, label: string) => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopiedKey(key);
      setStatusMessage(`${label} copied to clipboard.`);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2200);
    } else {
      setStatusMessage('Clipboard permission blocked. Select the text manually to copy.');
    }
  };

  const handleDownloadPoster = async (poster: PosterTemplate) => {
    setDownloadingId(poster.id);
    setStatusMessage(null);
    try {
      const blob = await renderPosterCanvasBlob(poster, lang, effectiveCode, inviteUrl);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `choychat_${poster.id}_${lang}${effectiveCode ? `_${effectiveCode}` : ''}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setStatusMessage(`Downloaded "${poster.label}" PNG ready for Facebook, TikTok, or Messenger.`);
    } catch {
      setStatusMessage('Could not generate PNG poster right now. Please try again.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleSharePoster = async (poster: PosterTemplate) => {
    setDownloadingId(poster.id);
    setStatusMessage(null);
    const shareText = `${poster.headline[lang]}\n${poster.subheadline[lang]}\n${inviteUrl}${effectiveCode ? `\nReferral Code: ${effectiveCode}` : ''}`;
    try {
      const blob = await renderPosterCanvasBlob(poster, lang, effectiveCode, inviteUrl);
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          const file = new File([blob], `choychat_${poster.id}.png`, { type: 'image/png' });
          if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: 'Choy Chat — Chat, Food & Rewards',
              text: shareText,
              files: [file],
            });
            setStatusMessage('Shared poster with image.');
            return;
          }
        } catch (shareErr: unknown) {
          const name = shareErr instanceof Error ? shareErr.name : '';
          const msg = shareErr instanceof Error ? shareErr.message.toLowerCase() : '';
          if (name === 'AbortError' || msg.includes('abort') || msg.includes('cancel')) {
            return;
          }
          // Fall through to auto-save PNG + copy invite message when iframe/browser blocks Web Share
        }
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `choychat_${poster.id}_${lang}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      await handleCopy(shareText, `share_${poster.id}`, `"${poster.label}" PNG saved & invite text`);
    } catch {
      setStatusMessage('Could not export poster for sharing right now.');
    } finally {
      setDownloadingId(null);
    }
  };

  const playVoicePlusMusic = async (params: {
    audioKey: string;
    label: string;
    segments: string[];
    voiceName: PromoVoiceId;
    musicStyle: PromoMusicStyle;
    isSongMode?: boolean;
  }) => {
    const isSameActive =
      playingAudioKey === params.audioKey || loadingAudioKey === params.audioKey;
    stopAllPanelAudio();
    if (isSameActive) return;

    const runId = scriptPlaybackRunIdRef.current + 1;
    scriptPlaybackRunIdRef.current = runId;

    setLoadingAudioKey(params.audioKey);
    setStatusMessage(null);

    try {
      const voiceStyle = params.isSongMode
        ? lang === 'bisaya'
          ? 'Upbeat, rhythmic Filipino pop-jingle rapper and energetic commercial singer chanting catchy rhyming Bisaya and English lyrics on beat'
          : 'Upbeat, rhythmic pop-jingle rapper and energetic commercial singer performing catchy rhyming lyrics on beat'
        : lang === 'bisaya'
        ? 'Warm, energetic Filipino commercial presenter speaking conversational Bisaya and English'
        : 'Upbeat, friendly, persuasive commercial narrator';

      const { wavBuffers, error } = await fetchMultiPartPromoVoiceoverWavs({
        segments: params.segments,
        voiceName: params.voiceName,
        style: voiceStyle,
        authToken,
      });

      if (scriptPlaybackRunIdRef.current !== runId) return;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      scriptAudioCtxRef.current = ctx;

      if (wavBuffers.length > 0) {
        const decodedList: AudioBuffer[] = [];
        for (const rawBuf of wavBuffers) {
          decodedList.push(await ctx.decodeAudioData(rawBuf.slice(0)));
        }
        if (scriptPlaybackRunIdRef.current !== runId) {
          ctx.close().catch(() => undefined);
          return;
        }

        const gapSec = 0.24;
        const voiceSpan = decodedList.reduce(
          (acc, b, i) => acc + b.duration + (i < decodedList.length - 1 ? gapSec : 0),
          0
        );
        const preMix = await renderCommercialSoundtrackBuffer({
          voiceBuffers: decodedList,
          musicStyle: params.musicStyle,
          targetDurationSec: Math.max(4, voiceSpan + 0.8),
          targetSampleRate: ctx.sampleRate || 48000,
          gapSec,
        });
        if (scriptPlaybackRunIdRef.current !== runId) {
          ctx.close().catch(() => undefined);
          return;
        }
        const totalDuration = preMix.mixedBuffer.duration;
        const startAt = ctx.currentTime + 0.04;

        const mixGain = ctx.createGain();
        mixGain.gain.setValueAtTime(0.96, startAt);
        mixGain.connect(ctx.destination);
        const mixSrc = ctx.createBufferSource();
        mixSrc.buffer = preMix.mixedBuffer;
        mixSrc.connect(mixGain);
        mixSrc.start(startAt);

        scriptMusicGainRef.current = mixGain;
        scriptVoiceSourcesRef.current = [mixSrc];

        setLoadingAudioKey(null);
        setPlayingAudioKey(params.audioKey);
        setStatusMessage(
          `Playing ${params.label} (${Math.round(totalDuration)}s) with smooth ${params.voiceName} voiceover${
            params.musicStyle !== 'none' ? ' + background music' : ''
          }.`
        );

        scriptStopTimerRef.current = window.setTimeout(() => {
          if (scriptPlaybackRunIdRef.current === runId) {
            stopAllPanelAudio();
          }
        }, Math.ceil((totalDuration + 0.25) * 1000));
        return;
      }

      const fallbackDuration = 24;
      const startAt = ctx.currentTime + 0.08;
      if (params.musicStyle !== 'none') {
        scriptMusicGainRef.current = schedulePromoMusicTrack(
          ctx,
          ctx.destination,
          startAt,
          fallbackDuration,
          params.musicStyle,
          0.2
        );
      }

      setLoadingAudioKey(null);
      setPlayingAudioKey(params.audioKey);
      setStatusMessage(
        error
          ? `${error} Playing ${params.label} with background music & device voice.`
          : `Playing ${params.label} with background music & device voice.`
      );

      speakBrowserAdFallback(params.segments.join(' '), () => {
        if (scriptPlaybackRunIdRef.current === runId) {
          stopAllPanelAudio();
        }
      });

      scriptStopTimerRef.current = window.setTimeout(() => {
        if (scriptPlaybackRunIdRef.current === runId) {
          stopAllPanelAudio();
        }
      }, (fallbackDuration + 0.5) * 1000);
    } catch {
      stopAllPanelAudio();
      setStatusMessage('Unable to start audio playback right now.');
    }
  };

  const handlePlayScriptAudio = () => {
    const activeScript = scripts[activeScriptId];
    return playVoicePlusMusic({
      audioKey: `script_${activeScriptId}`,
      label: activeScript.title,
      segments: activeScript.voiceSegments,
      voiceName: scriptVoice,
      musicStyle: scriptMusic,
      isSongMode: activeScriptId === 'song_jingle',
    });
  };

  const handlePlayPosterAudio = (poster: PosterTemplate) => {
    const codeSuffix = effectiveCode
      ? lang === 'bisaya'
        ? ` Gamita ang referral code ${effectiveCode}!`
        : ` Use referral code ${effectiveCode}!`
      : '';
    return playVoicePlusMusic({
      audioKey: `poster_${poster.id}`,
      label: poster.label,
      segments: [`${poster.voiceoverScript[lang]}${codeSuffix}`],
      voiceName: poster.defaultVoice,
      musicStyle: poster.defaultMusic,
    });
  };

  const handleOpenPosterVideo = (poster: PosterTemplate) => {
    stopAllPanelAudio();
    setActivePosterId(poster.id);
    setVideoPreset({
      clipMode: poster.sceneIdx,
      voiceName: poster.defaultVoice,
      musicStyle: poster.defaultMusic,
      deliveryMode: 'commercial',
      nonce: Date.now(),
    });
    videoSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleLoadSongInVideo = () => {
    stopAllPanelAudio();
    setVideoPreset({
      clipMode: 'all',
      voiceName: scriptVoice,
      musicStyle:
        scriptMusic === 'jingle_pop' || scriptMusic === 'rap_anthem'
          ? scriptMusic
          : 'jingle_pop',
      deliveryMode: 'song_jingle',
      nonce: Date.now(),
    });
    videoSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const getScriptVoiceStyleHint = () =>
    activeScriptId === 'song_jingle'
      ? lang === 'bisaya'
        ? 'Upbeat, rhythmic Filipino pop-jingle rapper and energetic commercial singer chanting catchy rhyming Bisaya and English lyrics on beat'
        : 'Upbeat, rhythmic pop-jingle rapper and energetic commercial singer performing catchy rhyming lyrics on beat'
      : lang === 'bisaya'
      ? 'Warm, energetic Filipino commercial presenter speaking conversational Bisaya and English'
      : 'Upbeat, friendly, persuasive commercial narrator';

  const handleDownloadScriptWav = async () => {
    setIsDownloadingWav(true);
    setStatusMessage(null);
    const activeScript = scripts[activeScriptId];
    try {
      const { wavBuffers, error } = await fetchMultiPartPromoVoiceoverWavs({
        segments: activeScript.voiceSegments,
        voiceName: scriptVoice,
        style: getScriptVoiceStyleHint(),
        authToken,
      });
      if (wavBuffers.length === 0) {
        setStatusMessage(error || 'AI voiceover WAV is currently unavailable.');
        return;
      }
      const blob = await mixMultiVoiceoverAndMusicToWavBlob(wavBuffers, scriptMusic);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `choychat_${activeScriptId}_${lang}_${scriptVoice.toLowerCase()}${scriptMusic !== 'none' ? '_with_music' : ''}.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      setStatusMessage(
        `Downloaded "${activeScript.title}" audio (.wav) with ${scriptVoice} voiceover${scriptMusic !== 'none' ? ' + background music' : ''}.`
      );
    } catch {
      setStatusMessage('Failed to download voiceover WAV.');
    } finally {
      setIsDownloadingWav(false);
    }
  };

  const handleShareScriptWav = async () => {
    setIsDownloadingWav(true);
    setStatusMessage(null);
    const activeScript = scripts[activeScriptId];
    try {
      const { wavBuffers, error } = await fetchMultiPartPromoVoiceoverWavs({
        segments: activeScript.voiceSegments,
        voiceName: scriptVoice,
        style: getScriptVoiceStyleHint(),
        authToken,
      });
      if (wavBuffers.length === 0) {
        setStatusMessage(error || 'AI voiceover WAV is currently unavailable.');
        return;
      }
      const blob = await mixMultiVoiceoverAndMusicToWavBlob(wavBuffers, scriptMusic);
      const fileName = `choychat_${activeScriptId}_${lang}_${scriptVoice.toLowerCase()}${scriptMusic !== 'none' ? '_with_music' : ''}.wav`;

      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          const file = new File([blob], fileName, { type: 'audio/wav' });
          if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: `Choy Chat — ${activeScript.title} Audio`,
              text: activeScript.text,
              files: [file],
            });
            setStatusMessage(`Shared "${activeScript.title}" audio with ${scriptVoice} voiceover!`);
            return;
          }
        } catch (err: unknown) {
          const name = err instanceof Error ? err.name : '';
          const msg = err instanceof Error ? err.message.toLowerCase() : '';
          if (name === 'AbortError' || msg.includes('abort') || msg.includes('cancel')) {
            return;
          }
        }
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      await handleCopy(
        activeScript.text,
        `share_wav_${activeScriptId}`,
        `"${activeScript.title}" audio (.wav) saved & script`
      );
    } catch {
      setStatusMessage('Failed to share voiceover audio right now.');
    } finally {
      setIsDownloadingWav(false);
    }
  };

  return (
    <div className={compact ? 'space-y-6' : 'max-w-6xl mx-auto space-y-8'}>
      {/* Header & Personalization Bar */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-semibold text-[#0D4F2B] dark:text-emerald-400">
              <span>{activeStudioView === 'admin_saved' && isAdmin ? 'Admin Saved Videos Archive' : 'CHOY SLOT Promo Studio'}</span>
              <span className="mx-2 text-slate-400" aria-hidden="true">·</span>
              <span>{activeStudioView === 'admin_saved' && isAdmin ? 'Saved Old Ads Vault' : 'Animated Video Poster Ad'}</span>
              <span className="mx-2 text-slate-400" aria-hidden="true">·</span>
              <span>Voiceover &amp; Beat Ready</span>
            </div>
            <h2
              className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white text-balance"
              style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
            >
              {activeStudioView === 'admin_saved' && isAdmin
                ? 'Admin Saved Videos — Previous Choy Chat Ads'
                : 'CHOY SLOT Video Poster Ad Studio'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {activeStudioView === 'admin_saved' && isAdmin
                ? 'All previous Choy Chat promo videos, 3 campaign posters, ad scripts, and reel concepts are preserved safely here for admin access.'
                : userName
                  ? `Welcome, ${userName}. Preview, download, and share the new CHOY SLOT animated video poster ad (3:4 Poster & 9:16 Reels) with AI voiceover, beat, and your invite link.`
                  : 'Play, download, and share the new CHOY SLOT animated video poster ad in 3:4 Poster or 9:16 Reels format — pre-loaded with AI voiceover, beat, and captions.'}
            </p>
          </div>

          {/* Language Switcher + Optional Sign-Up CTA */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setLang('bisaya')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                  lang === 'bisaya'
                    ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                Bisaya / Taglish
              </button>
              <button
                type="button"
                onClick={() => setLang('english')}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition ${
                  lang === 'english'
                    ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                English
              </button>
            </div>

            {onCreateAccount && (
              <button
                type="button"
                onClick={onCreateAccount}
                className="px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#DC4F08] text-white text-xs font-bold whitespace-nowrap shrink-0 transition"
              >
                Create Free Account
              </button>
            )}
          </div>
        </div>

        {/* Admin Vault Switcher: CHOY SLOT vs CHOY LOAN vs CHOY INVEST vs Admin Saved Videos */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  stopAllPanelAudio();
                  setActiveStudioView('choy_slot');
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
                  activeStudioView === 'choy_slot'
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Slot Ad</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  stopAllPanelAudio();
                  setActiveStudioView('choy_loan');
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
                  activeStudioView === 'choy_loan'
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>Loan Ad</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  stopAllPanelAudio();
                  setActiveStudioView('choy_invest');
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
                  activeStudioView === 'choy_invest'
                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>Invest Ad</span>
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    stopAllPanelAudio();
                    setActiveStudioView('admin_saved');
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
                    activeStudioView === 'admin_saved'
                      ? 'bg-emerald-700 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  <Archive className="w-3.5 h-3.5" />
                  <span>Saved Vault</span>
                </button>
              )}
            </div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Promo Ad Kit · Slot, Loan &amp; Invest</span>
            </div>
          </div>

        {/* Referral Code & Link Stamp Input */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="md:col-span-4">
            <label
              htmlFor="promo-referral-code-input"
              className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1"
            >
              Stamp Your Referral Code on Posters &amp; Ads
            </label>
            <input
              id="promo-referral-code-input"
              type="text"
              value={customCode}
              onChange={(e) => setCustomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24))}
              placeholder="e.g. CHOY2026"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm font-mono font-bold text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <div className="md:col-span-8">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Live Invite Link Auto-Embedded in Posters &amp; Scripts
            </label>
            <div className="flex items-center gap-2">
              <div className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs sm:text-sm font-mono text-slate-700 dark:text-slate-300 truncate">
                {inviteUrl}
              </div>
              <button
                type="button"
                onClick={() => void handleCopy(inviteUrl, 'invite_url', 'Invite link')}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
              >
                {copiedKey === 'invite_url' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedKey === 'invite_url' ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>
          </div>
        </div>

        {statusMessage && (
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-4 py-2.5 text-xs font-medium text-emerald-900 dark:text-emerald-200">
            {statusMessage}
          </div>
        )}
      </section>

      {/* ACTIVE FEATURED AD RENDERER */}
      {activeStudioView === 'choy_slot' && (
        <ChoySlotVideoPosterAd
          referralCode={effectiveCode}
          inviteUrl={inviteUrl}
          lang={lang}
          authToken={authToken}
        />
      )}

      {activeStudioView === 'choy_loan' && (
        <ChoyLoanVideoPosterAd
          referralCode={effectiveCode}
          inviteUrl={inviteUrl}
          lang={lang}
          authToken={authToken}
        />
      )}

      {activeStudioView === 'choy_invest' && (
        <ChoyInvestVideoPosterAd
          referralCode={effectiveCode}
          inviteUrl={inviteUrl}
          lang={lang}
          authToken={authToken}
        />
      )}

      {/* ADMIN SAVED VIDEOS VAULT: ALL PREVIOUS ADS PRESERVED INTACT */}
      {isAdmin && activeStudioView === 'admin_saved' && (
        <div className="space-y-8">
          <div className="rounded-2xl border border-emerald-300 dark:border-emerald-800/80 bg-emerald-50/90 dark:bg-emerald-950/35 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-emerald-700 text-white shrink-0 mt-0.5">
                <Archive className="w-4 h-4" />
              </div>
              <div className="space-y-0.5">
                <div className="text-sm font-extrabold text-emerald-950 dark:text-emerald-200">
                  Admin Saved Videos — Archived Classic Choy Chat Ads
                </div>
                <p className="text-xs text-emerald-800 dark:text-emerald-300/90 leading-relaxed">
                  Tanan karaan nga Choy Chat video reels, 3 campaign posters, voiceover scripts, ug reel concepts naa gihapon diri ug wala gi-erase. Pwede nimo i-play, i-download, ug i-share anytime.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                stopAllPanelAudio();
                setActiveStudioView('choy_slot');
              }}
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 text-xs font-bold whitespace-nowrap shrink-0 transition"
            >
              Back to CHOY SLOT Ad
            </button>
          </div>

          {/* SECTION 1: INTERACTIVE DOWNLOADABLE & SHAREABLE VIDEO PREVIEW */}
          <div ref={videoSectionRef}>
            <PromoVideoPreviewPlayer
              referralCode={effectiveCode}
              inviteUrl={inviteUrl}
              lang={lang}
              authToken={authToken}
              externalPreset={videoPreset}
            />
          </div>

      {/* SECTION 2: 3 DOWNLOADABLE CAMPAIGN POSTERS (EACH WITH VOICEOVER & MUSIC) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3
              className="text-xl font-bold tracking-tight text-slate-950 dark:text-white"
              style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
            >
              02. Campaign Promo Posters (Voiceover + Music + PNG)
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Every poster comes with its own AI voiceover &amp; background beat — play directly, export as Video w/ Audio, or download 1200×1500 PNG.
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            3 Posters · Voice + Music Ready
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {POSTER_TEMPLATES.map((poster) => {
            const isSelected = activePoster.id === poster.id;
            const isBusy = downloadingId === poster.id;
            const posterAudioKey = `poster_${poster.id}`;
            const isPosterLoading = loadingAudioKey === posterAudioKey;
            const isPosterPlaying = playingAudioKey === posterAudioKey;
            const musicOption = PROMO_MUSIC_OPTIONS.find((m) => m.id === poster.defaultMusic);
            return (
              <article
                key={poster.id}
                onClick={() => setActivePosterId(poster.id)}
                className={`rounded-2xl overflow-hidden border transition flex flex-col justify-between cursor-pointer bg-white dark:bg-slate-900 ${
                  isSelected
                    ? 'border-[#0D4F2B] dark:border-emerald-400 ring-1 ring-[#0D4F2B]/30 dark:ring-emerald-400/30'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {/* Visual Poster Top */}
                <div>
                  <div className="relative aspect-[4/3] bg-slate-900 overflow-hidden">
                    {failedImages[poster.id] ? (
                      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 to-emerald-950 text-slate-300 p-6 text-center">
                        <ImageIcon className="w-8 h-8 mb-2 opacity-70" />
                        <span className="text-xs font-semibold">{poster.label}</span>
                      </div>
                    ) : (
                      <img
                        src={poster.image}
                        alt={poster.imageAlt}
                        referrerPolicy="no-referrer"
                        onError={() => setFailedImages((prev) => ({ ...prev, [poster.id]: true }))}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between text-[11px] font-mono text-white/90">
                      <span className="font-bold tracking-wider">CHOY CHAT</span>
                      <span>{poster.issue} / 03</span>
                    </div>
                    <div className="absolute bottom-3 left-4 right-4 space-y-1">
                      <div className="text-[11px] font-semibold text-amber-300 truncate">
                        {poster.kicker[lang]}
                      </div>
                      <h4
                        className="text-lg font-extrabold leading-snug text-white text-balance"
                        style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
                      >
                        {poster.headline[lang]}
                      </h4>
                    </div>
                  </div>

                  {/* Poster Details */}
                  <div className="p-5 space-y-3">
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {poster.subheadline[lang]}
                    </p>
                    <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
                      {poster.bullets[lang].map((bullet) => (
                        <li key={bullet} className="flex items-start gap-2">
                          <span
                            className="w-1.5 h-1.5 rounded-xs mt-1.5 shrink-0"
                            style={{ backgroundColor: poster.accentHex }}
                          />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Pre-configured Voiceover + Music Metadata Strip */}
                    <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1 font-semibold truncate">
                          <Mic className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span>{poster.defaultVoice}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 font-medium text-slate-500 dark:text-slate-400 truncate">
                          <Music className="w-3 h-3 text-[#EA580C] shrink-0" />
                          <span>{musicOption?.label || 'Upbeat Beat'}</span>
                        </span>
                      </div>

                      {effectiveCode && (
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500 dark:text-slate-400">Stamped Code</span>
                          <span className="font-mono font-bold text-slate-950 dark:text-amber-300">
                            {effectiveCode}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Actions: Voice+Music, Video w/ Audio, PNG Download & Share */}
                <div className="px-5 pb-5 pt-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handlePlayPosterAudio(poster);
                      }}
                      className={`flex-1 px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition ${
                        isPosterPlaying || isPosterLoading
                          ? 'bg-rose-600 hover:bg-rose-500 text-white'
                          : 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/60 text-[#0D4F2B] dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                      }`}
                    >
                      {isPosterLoading ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Loading...</span>
                        </>
                      ) : isPosterPlaying ? (
                        <>
                          <Square className="w-3.5 h-3.5 fill-current" />
                          <span>Stop Audio</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Play Voice + Music</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenPosterVideo(poster);
                      }}
                      className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
                    >
                      <Film className="w-3.5 h-3.5" />
                      <span>Video</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleDownloadPoster(poster);
                      }}
                      className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition disabled:opacity-60"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{isBusy ? 'Rendering...' : 'Download PNG'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleSharePoster(poster);
                      }}
                      className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Share</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: 3 READY-TO-COPY AD SCRIPTS */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3
              className="text-xl font-bold tracking-tight text-slate-950 dark:text-white"
              style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
            >
              03. Copy-Paste Ad Scripts (Facebook, Messenger &amp; TikTok)
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Choose a channel below and copy the full message with your invite link already filled in.
            </p>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 self-start sm:self-auto">
            {(
              [
                { id: 'all_combined', label: 'All 6 Combined', Icon: Sparkles },
                { id: 'song_jingle', label: 'Song / Jingle', Icon: Music },
                { id: 'facebook', label: 'Facebook', Icon: Megaphone },
                { id: 'messenger', label: 'Messenger', Icon: MessageSquare },
                { id: 'tiktok', label: 'TikTok / Reels', Icon: Video },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveScriptId(id)}
                className={`px-3 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
                  activeScriptId === id
                    ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-slate-950 dark:text-white">
                {scripts[activeScriptId].title}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {scripts[activeScriptId].subtitle}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {activeScriptId === 'song_jingle' && (
                <button
                  type="button"
                  onClick={handleLoadSongInVideo}
                  className="px-3.5 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
                >
                  <Film className="w-3.5 h-3.5" />
                  <span>Load Song in Video Ad</span>
                </button>
              )}
              <button
                type="button"
                disabled={isDownloadingWav}
                onClick={() => void handleDownloadScriptWav()}
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition disabled:opacity-60"
              >
                {isDownloadingWav ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>
                  {isDownloadingWav
                    ? 'Mixing Audio...'
                    : scriptMusic !== 'none'
                    ? 'Download Voice + Music (.wav)'
                    : 'Download Voice (.wav)'}
                </span>
              </button>
              <button
                type="button"
                disabled={isDownloadingWav}
                onClick={() => void handleShareScriptWav()}
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition disabled:opacity-60"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share Audio (.wav)</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void handleCopy(
                    scripts[activeScriptId].text,
                    `script_${activeScriptId}`,
                    scripts[activeScriptId].title
                  )
                }
                className="px-4 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#DC4F08] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition"
              >
                {copiedKey === `script_${activeScriptId}` ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span>
                  {copiedKey === `script_${activeScriptId}` ? 'Copied Ad Script' : 'Copy Ad Script'}
                </span>
              </button>
            </div>
          </div>

          {/* Ad Script Voiceover & Music Studio Bar */}
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/25 p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-[#0D4F2B] text-white flex items-center justify-center shrink-0">
                <Volume2 className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-950 dark:text-white">
                  Ad Script Voiceover &amp; Music Studio
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300">
                  Paminawa ang ad script nga naay AI voiceover ug background beat sa dili pa i-post.
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs">
                <Mic className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <select
                  aria-label="Ad Script Voiceover Narrator"
                  value={scriptVoice}
                  onChange={(e) => setScriptVoice(e.target.value as PromoVoiceId)}
                  className="bg-transparent text-xs font-semibold text-slate-900 dark:text-white focus:outline-none"
                >
                  {PROMO_VOICE_OPTIONS.map((v) => (
                    <option
                      key={v.id}
                      value={v.id}
                      className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    >
                      {v.label} · {v.role}
                    </option>
                  ))}
                </select>
              </label>

              <label className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs">
                <Music className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <select
                  aria-label="Ad Script Background Music"
                  value={scriptMusic}
                  onChange={(e) => setScriptMusic(e.target.value as PromoMusicStyle)}
                  className="bg-transparent text-xs font-semibold text-slate-900 dark:text-white focus:outline-none"
                >
                  {PROMO_MUSIC_OPTIONS.map((m) => (
                    <option
                      key={m.id}
                      value={m.id}
                      className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                    >
                      {m.label} ({m.bpmLabel})
                    </option>
                  ))}
                </select>
              </label>

              {(() => {
                const scriptKey = `script_${activeScriptId}`;
                const isScriptLoading = loadingAudioKey === scriptKey;
                const isScriptPlaying = playingAudioKey === scriptKey;
                return (
                  <button
                    type="button"
                    onClick={() => void handlePlayScriptAudio()}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
                      isScriptPlaying || isScriptLoading
                        ? 'bg-rose-600 hover:bg-rose-500 text-white'
                        : 'bg-[#0D4F2B] hover:bg-[#0A3E22] text-white'
                    }`}
                  >
                    {isScriptLoading ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Preparing Audio...</span>
                      </>
                    ) : isScriptPlaying ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span>Stop Audio</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Play Voice + Music</span>
                      </>
                    )}
                  </button>
                );
              })()}
            </div>
          </div>

          <pre className="w-full rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-4 sm:p-5 text-xs sm:text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap font-sans leading-relaxed">
            {scripts[activeScriptId].text}
          </pre>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Tip: Pair this voiceover or script with the downloadable Video Preview &amp; PNG posters above.
            </span>
            <span className="font-mono tabular-nums">
              {scripts[activeScriptId].text.length} chars
            </span>
          </div>
        </div>
      </section>

      {/* 3 Fresh Reel Concepts & 30-Second Demos Section */}
      <section className="rounded-2xl border border-emerald-300 dark:border-emerald-700/80 bg-gradient-to-br from-white via-emerald-50/30 to-slate-50 dark:from-slate-900 dark:via-emerald-950/40 dark:to-slate-900 p-5 sm:p-7 space-y-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-emerald-200 dark:border-emerald-800/80 pb-5">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-xs font-extrabold uppercase tracking-wide">
              <Sparkles className="w-3.5 h-3.5" />
              <span>3 Fresh Reel Concepts &amp; Interactive Demos</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-extrabold text-slate-950 dark:text-white">
              Remixing Chat, Food &amp; Rewards Without Reshooting
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
              Test-drive the 3 proven video directions requested for Choy Chat: Real Phone Demo (Order in 30s), 1 Chat vs 3 Apps Test, and What I Found in Choy Store.
            </p>
          </div>

          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0">
            {[
              { id: 1, label: '1. Real Phone Demo' },
              { id: 2, label: '2. 1 Chat vs 3 Apps' },
              { id: 3, label: '3. Choy Store Unbox' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFreshConcept(tab.id as 1 | 2 | 3)}
                className={`px-3 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                  activeFreshConcept === tab.id
                    ? 'bg-[#0D4F2B] text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Concept 1: Real Phone Demo (Order in 30s) */}
        {activeFreshConcept === 1 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-400">
                <span>Concept 1</span>
                <span>•</span>
                <span>High Trust &amp; Action-Oriented</span>
              </div>
              <h4 className="text-lg font-black text-slate-950 dark:text-white">
                Real Phone Demo: Order Lunch in 30 Seconds
              </h4>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Film your phone over your shoulder at a table. Open with: <strong className="text-slate-900 dark:text-white">"I ordered lunch without leaving chat."</strong> Tap through Choy Chat marketplace, select a hot local kitchen dish, pay with Choy Wallet, and end with the delivered food on the table.
              </p>

              {/* Interactive Phone Screen Simulator */}
              <div className="bg-slate-900 text-white p-4 rounded-2xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800 pb-2">
                  <span>Simulated Phone Step {phoneDemoStep} of 3</span>
                  <span className="text-emerald-400 font-bold">{phoneDemoStep === 3 ? '0:28 / 0:30 (Delivered! 🎉)' : `0:${phoneDemoStep * 10}s`}</span>
                </div>

                {phoneDemoStep === 1 && (
                  <div className="space-y-2 py-2">
                    <div className="text-xs font-bold text-emerald-400">Step 1: Open Chat &amp; Tap Neighborhood Store</div>
                    <div className="bg-slate-800 p-3 rounded-xl text-xs space-y-1">
                      <div className="font-bold text-white">💬 Choy Chat Group Chat</div>
                      <div className="text-slate-300 text-[11px]">"Order ta lunch guys! Naa bag-ong luto sa Choy Kitchen."</div>
                      <div className="mt-2 inline-block px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[11px] font-bold">
                        👉 Tap Food Store Tab
                      </div>
                    </div>
                  </div>
                )}

                {phoneDemoStep === 2 && (
                  <div className="space-y-2 py-2">
                    <div className="text-xs font-bold text-emerald-400">Step 2: Select Local Kitchen Meal &amp; Pay</div>
                    <div className="bg-slate-800 p-3 rounded-xl text-xs space-y-1">
                      <div className="font-bold text-white">🍜 Crispy Sisig &amp; Garlic Rice Meal (PHP 180)</div>
                      <div className="text-slate-300 text-[11px]">Paid securely via Choy Wallet (No extra apps needed!)</div>
                      <div className="mt-2 inline-block px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[11px] font-bold">
                        ⚡ 1-Tap Checkout Confirmed
                      </div>
                    </div>
                  </div>
                )}

                {phoneDemoStep === 3 && (
                  <div className="space-y-2 py-2">
                    <div className="text-xs font-bold text-emerald-400">Step 3: Food Delivered on Table!</div>
                    <div className="bg-emerald-950/80 border border-emerald-600 p-3 rounded-xl text-xs space-y-1">
                      <div className="font-bold text-emerald-300">🎉 Order Delivered in 28 Seconds!</div>
                      <div className="text-emerald-100 text-[11px]">"See? One fast app for chat, food, and rewards without switching apps."</div>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setPhoneDemoStep((prev) => (prev > 1 ? ((prev - 1) as 1 | 2 | 3) : 3))}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold"
                  >
                    ← Prev Step
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhoneDemoStep((prev) => (prev < 3 ? ((prev + 1) as 1 | 2 | 3) : 1))}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold"
                  >
                    {phoneDemoStep === 3 ? 'Restart Demo ⟳' : 'Next Step →'}
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
              <h5 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                Reel Script &amp; Production Checklist
              </h5>
              <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300 font-mono bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                <div>[0-3s HOOK] "I ordered lunch without leaving chat."</div>
                <div>[3-15s BODY] Show thumb tapping Choy Chat marketplace &amp; selecting hot food.</div>
                <div>[15-25s WALLET] Tap Choy Wallet instantaneous checkout.</div>
                <div>[25-30s OUTRO] Reveal delivered food on table. "One app does it all."</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  void handleCopy(
                    'I ordered lunch without leaving chat. Watch this 30-second walkthrough of Choy Chat — private messaging, local neighborhood food store, and Choy Wallet in one app. Try it free today!',
                    'copy_concept_1',
                    'Concept 1 script'
                  )
                }
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
              >
                {copiedKey === 'copy_concept_1' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedKey === 'copy_concept_1' ? 'Script Copied!' : 'Copy Reel 1 Script'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Concept 2: 1 Chat vs 3 Apps Test */}
        {activeFreshConcept === 2 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-400">
                <span>Concept 2</span>
                <span>•</span>
                <span>Split Comparison Hook</span>
              </div>
              <h4 className="text-lg font-black text-slate-950 dark:text-white">
                1 Chat vs 3 Apps Test (Split Comparison)
              </h4>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Left side: Juggling messaging app + food delivery app + rewards app with frustration. Right side: Just <strong className="text-slate-900 dark:text-white">Choy Chat</strong> doing everything smoothly in 1 tap. Open with: <strong className="text-slate-900 dark:text-white">"Stop switching between 3 different apps."</strong>
              </p>

              {/* Interactive Split Comparison Toggle */}
              <div className="bg-slate-900 text-white p-4 rounded-2xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800 pb-2">
                  <span>Interactive Split Test Simulator</span>
                  <span className="text-emerald-400 font-bold">{splitTestMode === 'juggling' ? 'Left Side: 3 Apps Nightmare 😩' : 'Right Side: Choy Chat Flow 🔥'}</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setSplitTestMode('juggling')}
                    className={`p-3 rounded-xl border text-left transition space-y-1 ${
                      splitTestMode === 'juggling'
                        ? 'bg-rose-950/80 border-rose-500 text-white'
                        : 'bg-slate-800 border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="font-bold text-xs text-rose-300">❌ 3 Apps Routine</div>
                    <div className="text-[11px] text-slate-300">App 1 (Chat) ➔ App 2 (Food) ➔ App 3 (Rewards). Slow &amp; tedious!</div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSplitTestMode('choy_chat')}
                    className={`p-3 rounded-xl border text-left transition space-y-1 ${
                      splitTestMode === 'choy_chat'
                        ? 'bg-emerald-950/80 border-emerald-500 text-white'
                        : 'bg-slate-800 border-slate-700 text-slate-300'
                    }`}
                  >
                    <div className="font-bold text-xs text-emerald-300">✅ Choy Chat (1 App)</div>
                    <div className="text-[11px] text-slate-300">Chat + Food + Rewards in ONE unified fast interface!</div>
                  </button>
                </div>

                <div className="text-xs text-center text-slate-400 pt-1">
                  {splitTestMode === 'juggling'
                    ? '"Why open three separate apps when Choy Chat handles chat, food orders, and coin rewards in one screen?"'
                    : '"Boom! Chatting with friends, ordering local food, and claiming Choy Coins without leaving the app."'}
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
              <h5 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                Reel Script &amp; Split Screen Setup
              </h5>
              <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300 font-mono bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                <div>[0-3s HOOK] "Stop switching between 3 different apps for chat and food."</div>
                <div>[3-15s LEFT SIDE] Show someone confused toggling multiple heavy apps.</div>
                <div>[15-25s RIGHT SIDE] Show clean Choy Chat flow in 1 fast screen.</div>
                <div>[25-30s CTA] "One app does it all. Download Choy Chat free today!"</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  void handleCopy(
                    'Stop switching between 3 different apps. Watch how Choy Chat combines private chat, neighborhood food ordering, and real rewards in one fast screen. Try it free today!',
                    'copy_concept_2',
                    'Concept 2 script'
                  )
                }
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
              >
                {copiedKey === 'copy_concept_2' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedKey === 'copy_concept_2' ? 'Script Copied!' : 'Copy Reel 2 Script'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Concept 3: What I Found in Choy Store */}
        {activeFreshConcept === 3 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 space-y-4">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-600 dark:text-amber-400">
                <span>Concept 3</span>
                <span>•</span>
                <span>Unboxing &amp; Rewards Showcase</span>
              </div>
              <h4 className="text-lg font-black text-slate-950 dark:text-white">
                What I Found in Choy Store (Unboxing Look)
              </h4>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Unbox-style look at the rewards from your last scene. Open with: <strong className="text-slate-900 dark:text-white">"These are inside Choy Store."</strong> Talk through how to redeem Choy Coins for GCash vouchers, mobile load, insulated tumblers, and heavyweight hoodies right inside the app.
              </p>

              {/* Interactive Unboxing Carousel */}
              <div className="bg-slate-900 text-white p-4 rounded-2xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800 pb-2">
                  <span>Choy Store Item Showcase ({storeUnboxItem + 1} / 4)</span>
                  <span className="text-amber-400 font-bold">Redeemable with Choy Coins</span>
                </div>

                {storeUnboxItem === 0 && (
                  <div className="bg-slate-800 p-4 rounded-xl space-y-2 text-xs">
                    <div className="flex items-center justify-between font-bold text-white">
                      <span>🥤 Insulated Steel Tumbler</span>
                      <span className="text-emerald-400">1,200 Coins</span>
                    </div>
                    <p className="text-slate-300 text-[11px]">Matte green finish, keeps coffee hot for 12 hours. Claimed instantly via Choy Store redemption code.</p>
                  </div>
                )}

                {storeUnboxItem === 1 && (
                  <div className="bg-slate-800 p-4 rounded-xl space-y-2 text-xs">
                    <div className="flex items-center justify-between font-bold text-white">
                      <span>🧥 Heavyweight Emerald Hoodie</span>
                      <span className="text-emerald-400">2,500 Coins</span>
                    </div>
                    <p className="text-slate-300 text-[11px]">Premium fleece cotton with embroidered Choy Chat badge. Delivered to your doorstep!</p>
                  </div>
                )}

                {storeUnboxItem === 2 && (
                  <div className="bg-slate-800 p-4 rounded-xl space-y-2 text-xs">
                    <div className="flex items-center justify-between font-bold text-white">
                      <span>🍰 Artisan Cafe Treat Box</span>
                      <span className="text-emerald-400">800 Coins</span>
                    </div>
                    <p className="text-slate-300 text-[11px]">Fresh pastries &amp; local coffee bundle delivered from partner neighborhood kitchens.</p>
                  </div>
                )}

                {storeUnboxItem === 3 && (
                  <div className="bg-slate-800 p-4 rounded-xl space-y-2 text-xs">
                    <div className="flex items-center justify-between font-bold text-white">
                      <span>💵 Instant GCash &amp; Load Vouchers</span>
                      <span className="text-emerald-400">300+ Coins</span>
                    </div>
                    <p className="text-slate-300 text-[11px]">Instant mobile load and GCash cash-in vouchers sent straight to your wallet.</p>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => setStoreUnboxItem((prev) => (prev > 0 ? ((prev - 1) as 0 | 1 | 2 | 3) : 3))}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold"
                  >
                    ← Prev Item
                  </button>
                  <button
                    type="button"
                    onClick={() => setStoreUnboxItem((prev) => (prev < 3 ? ((prev + 1) as 0 | 1 | 2 | 3) : 0))}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold"
                  >
                    {storeUnboxItem === 3 ? 'Restart Unbox ⟳' : 'Next Item →'}
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 bg-slate-50 dark:bg-slate-950 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4">
              <h5 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">
                Reel Script &amp; Unboxing Guide
              </h5>
              <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300 font-mono bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
                <div>[0-3s HOOK] "These are inside Choy Store."</div>
                <div>[3-15s UNBOX] Show tumbler, hoodie, and cafe box items up close.</div>
                <div>[15-25s EARN] Explain how chatting and inviting friends earns Choy Coins.</div>
                <div>[25-30s OUTRO] "Check out CHOY STORE inside the app today!"</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  void handleCopy(
                    'These are inside Choy Store! Watch how easy it is to turn your Choy Coins into insulated tumblers, hoodies, cafe boxes, and GCash vouchers. Open Choy Store inside Choy Chat today!',
                    'copy_concept_3',
                    'Concept 3 script'
                  )
                }
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
              >
                {copiedKey === 'copy_concept_3' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedKey === 'copy_concept_3' ? 'Script Copied!' : 'Copy Reel 3 Script'}</span>
              </button>
            </div>
          </div>
        )}
      </section>
        </div>
      )}
    </div>
  );
};
