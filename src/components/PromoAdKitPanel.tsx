import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Loader2,
  Megaphone,
  MessageSquare,
  Mic,
  Music,
  Share2,
  Sparkles,
  Square,
  Video,
  Volume2,
} from 'lucide-react';
import posterAllInOneImg from '../assets/images/promo_poster_allinone_1796099796317.jpg';
import posterRewardsImg from '../assets/images/promo_poster_rewards_1796099796971.jpg';
import posterStoreImg from '../assets/images/promo_poster_store_1796099797008.jpg';
import { PromoVideoPreviewPlayer } from './PromoVideoPreviewPlayer';
import {
  fetchPromoVoiceoverWav,
  PROMO_MUSIC_OPTIONS,
  PROMO_VOICE_OPTIONS,
  schedulePromoMusicTrack,
  speakBrowserAdFallback,
  stopBrowserSpeech,
  type PromoMusicStyle,
  type PromoVoiceId,
} from '../utils/promoAudioEngine';

export type PromoLanguage = 'bisaya' | 'english';
export type PromoPosterId = 'all_in_one' | 'invite_earn' | 'choy_store';
export type PromoScriptId = 'facebook' | 'messenger' | 'tiktok';

interface PromoAdKitPanelProps {
  referralCode?: string;
  authToken?: string | null;
  userName?: string;
  compact?: boolean;
  onCreateAccount?: () => void;
}

interface PosterTemplate {
  id: PromoPosterId;
  issue: string;
  label: string;
  image: string;
  imageAlt: string;
  accentHex: string;
  kicker: Record<PromoLanguage, string>;
  headline: Record<PromoLanguage, string>;
  subheadline: Record<PromoLanguage, string>;
  bullets: Record<PromoLanguage, string[]>;
  cta: Record<PromoLanguage, string>;
}

const POSTER_TEMPLATES: PosterTemplate[] = [
  {
    id: 'all_in_one',
    issue: '01',
    label: 'All-in-One App Poster',
    image: posterAllInOneImg,
    imageAlt: 'Friends at a sunlit local cafe using Choy Chat over coffee and freshly cooked meals',
    accentHex: '#EA580C',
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
    issue: '02',
    label: 'Invite & Earn Crown Poster',
    image: posterRewardsImg,
    imageAlt: 'Gold Choy reward coins and emerald metallic VIP Crown membership card beside a smartphone',
    accentHex: '#D97706',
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
    issue: '03',
    label: 'CHOY STORE Redeem Poster',
    image: posterStoreImg,
    imageAlt: 'Matte tumbler, heavyweight green hoodie, artisan pastry box, and metallic reward voucher card',
    accentHex: '#0D4F2B',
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
  onCreateAccount,
}) => {
  const [lang, setLang] = useState<PromoLanguage>('bisaya');
  const [customCode, setCustomCode] = useState(referralCode);
  const [activePosterId, setActivePosterId] = useState<PromoPosterId>('all_in_one');
  const [activeScriptId, setActiveScriptId] = useState<PromoScriptId>('facebook');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [scriptVoice, setScriptVoice] = useState<PromoVoiceId>('Kore');
  const [scriptMusic, setScriptMusic] = useState<PromoMusicStyle>('upbeat_pop');
  const [isLoadingScriptAudio, setIsLoadingScriptAudio] = useState(false);
  const [isPlayingScriptAudio, setIsPlayingScriptAudio] = useState(false);
  const [isDownloadingWav, setIsDownloadingWav] = useState(false);

  const scriptAudioCtxRef = useRef<AudioContext | null>(null);
  const scriptVoiceSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const scriptMusicGainRef = useRef<GainNode | null>(null);
  const scriptStopTimerRef = useRef<number | null>(null);
  const scriptPlaybackRunIdRef = useRef(0);

  const stopScriptAudio = useCallback(() => {
    scriptPlaybackRunIdRef.current += 1;
    stopBrowserSpeech();
    if (scriptStopTimerRef.current !== null) {
      window.clearTimeout(scriptStopTimerRef.current);
      scriptStopTimerRef.current = null;
    }
    try {
      scriptVoiceSourceRef.current?.stop();
    } catch {
      // ignore if already stopped
    }
    scriptVoiceSourceRef.current = null;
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
    setIsLoadingScriptAudio(false);
    setIsPlayingScriptAudio(false);
  }, []);

  useEffect(() => {
    stopScriptAudio();
  }, [activeScriptId, lang, stopScriptAudio]);

  useEffect(() => {
    return () => {
      stopScriptAudio();
    };
  }, [stopScriptAudio]);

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

  const scripts = useMemo<Record<PromoScriptId, { title: string; subtitle: string; text: string }>>(() => {
    const codeLineBisaya = effectiveCode
      ? `Referral Code: ${effectiveCode}`
      : 'Referral Code: (kuhaa imong code sa Achievement tab)';
    const codeLineEn = effectiveCode
      ? `Referral Code: ${effectiveCode}`
      : 'Referral Code: (get yours inside Achievement tab)';

    if (lang === 'english') {
      return {
        facebook: {
          title: 'Facebook Post',
          subtitle: 'High-converting feed post with full reward ladder',
          text: [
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
            '',
            'Send a message if you want a quick walkthrough!',
          ].join('\n'),
        },
        messenger: {
          title: 'Messenger / GC Broadcast',
          subtitle: 'Short & direct message for friends and group chats',
          text: [
            'Hey! Try Choy Chat — it combines private chat, HD video calls, local food ordering, and a rewards store in one app.',
            '',
            'Invite 5 friends and get 120 Choy Coins + FREE 1-Month Starter & Enterprise VIP Crowns automatically in your Achievement table.',
            '',
            `Join here: ${inviteUrl}`,
            codeLineEn,
          ].join('\n'),
        },
        tiktok: {
          title: 'TikTok / Reels Script (20s)',
          subtitle: 'Hook + screen recording walkthrough + call to action',
          text: [
            '[0-3s HOOK]',
            '"Did you know you can earn free mobile load, GCash vouchers, and VIP passes just by chatting and inviting friends?"',
            '',
            '[4-15s BODY — Screen record Choy Chat, CHOY STORE & Achievement Table]',
            '"This is Choy Chat — one app for private messaging, local food delivery, Choy Wallet, and CHOY STORE rewards. Every invite pays automatically: 20, 40, then 60 Choy Coins — plus a FREE 1-Month Starter Crown on your 4th invite and Enterprise Crown on your 5th!"',
            '',
            '[16-20s CALL TO ACTION]',
            `"Tap the link in bio or comment HOW to start free today!" (${inviteUrl}${effectiveCode ? ` · Code: ${effectiveCode}` : ''})`,
          ].join('\n'),
        },
      };
    }

    return {
      facebook: {
        title: 'Facebook Post',
        subtitle: 'Pang-hakot ug sign-up ug referrals sa Facebook feed',
        text: [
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
          '',
          'Message lang kung magpatudlo unsaon pag-register!',
        ].join('\n'),
      },
      messenger: {
        title: 'Messenger / GC Broadcast',
        subtitle: 'Paspas basahon para sa barkada ug group chats',
        text: [
          'Uy! Naa nay bag-ong all-in-one app — Choy Chat.',
          'Pwede ka mag-chat, video call, mag-order sa marketplace, ug maka-earn ug Choy Coins nga ma-redeem ug load, GCash voucher, ug VIP Crown sa CHOY STORE!',
          '',
          'Kung mag-invite ka ug 5 ka friends, naa kay 120 Choy Coins + FREE 1-Month Starter & Enterprise Crown automatic sa imong Achievement table.',
          '',
          `Try na diri: ${inviteUrl}`,
          codeLineBisaya,
        ].join('\n'),
      },
      tiktok: {
        title: 'TikTok / Reels Script (20s)',
        subtitle: 'Hook + screen recording walkthrough + CTA',
        text: [
          '[0-3s HOOK]',
          '"Kabalo ba ka nga pwede ka maka-libre ug load, GCash voucher, ug VIP Crown pinaagi lang sa pag-chat ug pag-invite?"',
          '',
          '[4-15s BODY — I-screen record ang Choy Chat, CHOY STORE ug Achievement Table]',
          '"Mao ni ang Choy Chat — all-in-one app nga naay private chat, food marketplace, Choy Wallet, ug CHOY STORE. Kada invite nimo, mosaka imong coins: 20, 40, 60 coins — unya sa ika-4 ug ika-5 nga invite, libre na ka ug 1-Month Starter ug Enterprise Crown!"',
          '',
          '[16-20s CALL TO ACTION]',
          `"Comment ug HOW o i-click ang link sa bio para makasugod ka karon dayon!" (${inviteUrl}${effectiveCode ? ` · Code: ${effectiveCode}` : ''})`,
        ].join('\n'),
      },
    };
  }, [lang, inviteUrl, effectiveCode]);

  const handleCopy = async (text: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setStatusMessage(`${label} copied to clipboard.`);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2200);
    } catch {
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
    try {
      const shareText = `${poster.headline[lang]}\n${poster.subheadline[lang]}\n${inviteUrl}${effectiveCode ? `\nReferral Code: ${effectiveCode}` : ''}`;
      if (navigator.share) {
        try {
          const blob = await renderPosterCanvasBlob(poster, lang, effectiveCode, inviteUrl);
          const file = new File([blob], `choychat_${poster.id}.png`, { type: 'image/png' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: 'Choy Chat — Chat, Food & Rewards',
              text: shareText,
              files: [file],
            });
            setStatusMessage('Shared poster with image.');
            return;
          }
        } catch {
          // Fallback to text/url share below
        }
        await navigator.share({
          title: 'Choy Chat — Chat, Food & Rewards',
          text: shareText,
          url: inviteUrl,
        });
        setStatusMessage('Opened system share sheet.');
      } else {
        await handleCopy(shareText, `share_${poster.id}`, 'Promo invite message');
      }
    } catch {
      // User dismissed share sheet
    } finally {
      setDownloadingId(null);
    }
  };

  const handlePlayScriptAudio = async () => {
    if (isPlayingScriptAudio || isLoadingScriptAudio) {
      stopScriptAudio();
      return;
    }

    const activeScript = scripts[activeScriptId];
    const runId = scriptPlaybackRunIdRef.current + 1;
    scriptPlaybackRunIdRef.current = runId;

    setIsLoadingScriptAudio(true);
    setStatusMessage(null);

    try {
      const voiceStyle =
        lang === 'bisaya'
          ? 'Warm, energetic Filipino commercial presenter speaking conversational Bisaya and English'
          : 'Upbeat, friendly, persuasive commercial narrator';

      const { wavBuffer, error } = await fetchPromoVoiceoverWav({
        text: activeScript.text,
        voiceName: scriptVoice,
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

      if (wavBuffer) {
        const decodedVoice = await ctx.decodeAudioData(wavBuffer.slice(0));
        if (scriptPlaybackRunIdRef.current !== runId) {
          ctx.close().catch(() => undefined);
          return;
        }

        const totalDuration = Math.max(4, decodedVoice.duration + 0.8);
        const startAt = ctx.currentTime + 0.08;

        if (scriptMusic !== 'none') {
          scriptMusicGainRef.current = schedulePromoMusicTrack(
            ctx,
            ctx.destination,
            startAt,
            totalDuration,
            scriptMusic,
            0.22
          );
        }

        const voiceGain = ctx.createGain();
        voiceGain.gain.setValueAtTime(1.0, startAt);
        voiceGain.connect(ctx.destination);

        const voiceSrc = ctx.createBufferSource();
        voiceSrc.buffer = decodedVoice;
        voiceSrc.connect(voiceGain);
        voiceSrc.start(startAt);
        scriptVoiceSourceRef.current = voiceSrc;

        setIsLoadingScriptAudio(false);
        setIsPlayingScriptAudio(true);
        setStatusMessage(
          `Playing ${activeScript.title} with ${scriptVoice} voiceover${
            scriptMusic !== 'none' ? ' + background beat' : ''
          }.`
        );

        scriptStopTimerRef.current = window.setTimeout(() => {
          if (scriptPlaybackRunIdRef.current === runId) {
            stopScriptAudio();
          }
        }, Math.ceil((totalDuration + 0.25) * 1000));
        return;
      }

      // Fallback: play Web Audio music bed + browser Web Speech synthesis
      const fallbackDuration = 22;
      const startAt = ctx.currentTime + 0.08;
      if (scriptMusic !== 'none') {
        scriptMusicGainRef.current = schedulePromoMusicTrack(
          ctx,
          ctx.destination,
          startAt,
          fallbackDuration,
          scriptMusic,
          0.2
        );
      }

      setIsLoadingScriptAudio(false);
      setIsPlayingScriptAudio(true);
      setStatusMessage(
        error
          ? `${error} Playing with background music & device voice.`
          : 'Playing ad script with background music & device voice.'
      );

      speakBrowserAdFallback(activeScript.text, () => {
        if (scriptPlaybackRunIdRef.current === runId) {
          stopScriptAudio();
        }
      });

      scriptStopTimerRef.current = window.setTimeout(() => {
        if (scriptPlaybackRunIdRef.current === runId) {
          stopScriptAudio();
        }
      }, (fallbackDuration + 0.5) * 1000);
    } catch {
      stopScriptAudio();
      setStatusMessage('Unable to start script audio playback right now.');
    }
  };

  const handleDownloadScriptWav = async () => {
    setIsDownloadingWav(true);
    setStatusMessage(null);
    const activeScript = scripts[activeScriptId];
    try {
      const voiceStyle =
        lang === 'bisaya'
          ? 'Warm, energetic Filipino commercial presenter speaking conversational Bisaya and English'
          : 'Upbeat, friendly, persuasive commercial narrator';
      const { wavBuffer, error } = await fetchPromoVoiceoverWav({
        text: activeScript.text,
        voiceName: scriptVoice,
        style: voiceStyle,
        authToken,
      });
      if (!wavBuffer) {
        setStatusMessage(error || 'AI voiceover WAV is currently unavailable.');
        return;
      }
      const blob = new Blob([wavBuffer], { type: 'audio/wav' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `choychat_${activeScriptId}_${lang}_${scriptVoice.toLowerCase()}.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setStatusMessage(
        `Downloaded "${activeScript.title}" voiceover (.wav) with ${scriptVoice} narrator.`
      );
    } catch {
      setStatusMessage('Failed to download voiceover WAV.');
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
              <span>Choy Chat Promo Studio</span>
              <span className="mx-2 text-slate-400" aria-hidden="true">·</span>
              <span>3 Downloadable Posters</span>
              <span className="mx-2 text-slate-400" aria-hidden="true">·</span>
              <span>3 Ready-to-Post Ad Scripts</span>
            </div>
            <h2
              className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white text-balance"
              style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
            >
              Promote Choy Chat and Convert New Customers Faster
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {userName
                ? `Welcome, ${userName}. Your referral code and live invite link are automatically stamped onto every downloadable PNG poster and ready-to-copy social ad below.`
                : 'Download high-resolution campaign posters stamped with your referral code and copy proven Bisaya or English scripts for Facebook, Messenger, and TikTok.'}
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

      {/* SECTION 1: INTERACTIVE DOWNLOADABLE & SHAREABLE VIDEO PREVIEW */}
      <PromoVideoPreviewPlayer
        referralCode={effectiveCode}
        inviteUrl={inviteUrl}
        lang={lang}
        authToken={authToken}
      />

      {/* SECTION 2: 3 DOWNLOADABLE CAMPAIGN POSTERS */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3
              className="text-xl font-bold tracking-tight text-slate-950 dark:text-white"
              style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
            >
              02. Campaign Promo Posters (Ready to Download PNG)
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Click any poster to preview full layout or download a crisp 1200×1500 PNG stamped with your invite link.
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            1200 × 1500 PNG · Social Ready
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {POSTER_TEMPLATES.map((poster) => {
            const isSelected = activePoster.id === poster.id;
            const isBusy = downloadingId === poster.id;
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
                    {effectiveCode && (
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">Stamped Code</span>
                        <span className="font-mono font-bold text-slate-950 dark:text-amber-300">
                          {effectiveCode}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="px-5 pb-5 pt-2 flex items-center gap-2">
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

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 self-start sm:self-auto">
            {(
              [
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
                <span>{isDownloadingWav ? 'Generating WAV...' : 'Download Voice (.wav)'}</span>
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
                    <option key={v.id} value={v.id}>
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
                    <option key={m.id} value={m.id}>
                      {m.label} ({m.bpmLabel})
                    </option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                onClick={() => void handlePlayScriptAudio()}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition ${
                  isPlayingScriptAudio || isLoadingScriptAudio
                    ? 'bg-rose-600 hover:bg-rose-500 text-white'
                    : 'bg-[#0D4F2B] hover:bg-[#0A3E22] text-white'
                }`}
              >
                {isLoadingScriptAudio ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Preparing Audio...</span>
                  </>
                ) : isPlayingScriptAudio ? (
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
    </div>
  );
};
