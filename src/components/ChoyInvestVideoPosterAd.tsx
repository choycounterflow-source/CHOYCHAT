import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  Loader2,
  Mic,
  Music,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  fetchMultiPartPromoVoiceoverWavs,
  PROMO_MUSIC_OPTIONS,
  PROMO_VOICE_OPTIONS,
  renderCommercialSoundtrackBuffer,
  speakBrowserAdFallback,
  stopBrowserSpeech,
  type PromoMusicStyle,
  type PromoVoiceId,
} from '../utils/promoAudioEngine';
import type { PromoLanguage } from './PromoAdKitPanel';

interface ChoyInvestVideoPosterAdProps {
  referralCode: string;
  inviteUrl: string;
  lang: PromoLanguage;
  authToken?: string | null;
}

type PosterAspect = 'portrait_3_4' | 'reels_9_16';

const SCENE_DURATION_SEC = 6;
const SCENE_COUNT = 8;
const BASE_DURATION_SEC = SCENE_DURATION_SEC * SCENE_COUNT; // 48 seconds base

const CHOY_INVEST_VOICEOVER_PARTS: Record<PromoLanguage, [string, string, string]> = {
  bisaya: [
    'Gusto ka ba nga motubo ang imong kwarta kada adlaw pinaagi sa luwas ug kasaligan nga pamaagi? Sulayi ang CHOY INVEST sa Choy Chat! Pag-invest sa mga verified high-yield portfolios ug abot-kamot nga digital assets sugod lang sa gamay nga kapital. Kada adlaw, automatic nga mo-credit ang imong dividends direkta sa imong Choy Wallet.',
    'Pilia ang investment plan nga sakto sa imong goals — gikan sa Starter Growth hangtod sa Enterprise VIP tiers naay guaranteed daily returns ug transparent compounding. Pwede nimo i-monitor ang imong portfolio real-time ug i-withdraw ang imong kita bisan unsa nga oras.',
    'Unsaon pag-log in? Sayon ra kaayo! Ablihi ang link sa Choy Chat, pinduta ang Sign Up o Log In, isulod imong email o username ug password, dayon adto sa Invest panel. Ug para mas paspas nga murag tinuod nga app sa imong cellphone, i-install ang Choy Chat Web App P-W-A! Sa Android Chrome, pinduta ang tulo ka tuldok sa taas dayon pili-a ang Install App o Add to Home Screen. Sa iPhone Safari, pinduta ang Share button dayon Add to Home Screen. Libre ang pag-install — log in ug invest na karon!',
  ],
  english: [
    'Want your money to grow every single day through safe and verified portfolios? Meet CHOY INVEST inside Choy Chat! Invest in high-yield digital assets starting with a modest capital. Enjoy daily automated dividend credits sent straight to your secured Choy Wallet.',
    'Choose from Starter Growth to Enterprise VIP tiers with reliable daily returns and compounding growth. Monitor your portfolio real-time and withdraw your earnings whenever you want.',
    'Ready to start? Logging in takes seconds! Open the Choy Chat link, tap Sign Up or Log In, enter your email or username and password, then tap Invest. For the fastest full-screen app experience, install the Choy Chat Web App P-W-A directly on your phone. On Android Chrome, tap the top-right three-dot menu and choose Install App or Add to Home Screen. On iPhone Safari, tap the Share icon and select Add to Home Screen. Free to install — log in and invest today!',
  ],
};

const CHOY_INVEST_VOICEOVER: Record<PromoLanguage, string> = {
  bisaya: `${CHOY_INVEST_VOICEOVER_PARTS.bisaya[0]} ${CHOY_INVEST_VOICEOVER_PARTS.bisaya[1]} ${CHOY_INVEST_VOICEOVER_PARTS.bisaya[2]}`,
  english: `${CHOY_INVEST_VOICEOVER_PARTS.english[0]} ${CHOY_INVEST_VOICEOVER_PARTS.english[1]} ${CHOY_INVEST_VOICEOVER_PARTS.english[2]}`,
};

const CHOY_INVEST_CAPTION: Record<PromoLanguage, (code: string, url: string) => string> = {
  bisaya: (code, url) =>
    [
      '📈💎 CHOY INVEST — PALUBAHA ANG IMONG KWARTA KADA ABLI SA CHOY CHAT! 💎📈',
      '',
      'Ngano nga pilion ang CHOY INVEST?',
      '✅ High-Yield Verified Portfolios & Digital Assets',
      '✅ Automated Daily Dividends direkta sa Choy Wallet',
      '✅ Starter Growth hangtod Enterprise VIP Tiers',
      '✅ Safe, Secured Ledger & Real-Time Portfolio Tracking',
      '',
      '🔐 UNSAON PAG-LOG IN:',
      `1️⃣ Ablihi ang link: ${url}`,
      `2️⃣ Tap Sign Up / Log In & isulod ang Referral Code: ${code}`,
      '3️⃣ Type imong Email/Username + Password → Tap INVEST!',
      '',
      '📲 UNSAON PAG-INSTALL SA WEBAPP (PWA) SA CELLPHONE:',
      '🤖 Android (Chrome): Tap ⋮ (top-right) → Tap "Install App" o "Add to Home Screen"',
      '🍎 iPhone (Safari): Tap Share (⬆) → Scroll & tap "Add to Home Screen" → Tap Add',
      '',
      '#ChoyInvest #ChoyChat #PassiveIncome #FinTechPH #WebAppPWA',
    ].join('\n'),
  english: (code, url) =>
    [
      '📈💎 CHOY INVEST — GROW YOUR WEALTH EVERY DAY INSIDE CHOY CHAT! 💎📈',
      '',
      'Why choose CHOY INVEST?',
      '✅ High-Yield Verified Portfolios & Digital Assets',
      '✅ Automated Daily Dividends credited straight to Choy Wallet',
      '✅ Starter Growth to Enterprise VIP Investment Tiers',
      '✅ Safe, Secured Ledger & Real-Time Portfolio Tracking',
      '',
      '🔐 HOW TO LOG IN:',
      `1️⃣ Open the link: ${url}`,
      `2️⃣ Tap Sign Up / Log In & enter Referral Code: ${code}`,
      '3️⃣ Enter Email/Username + Password → Tap INVEST!',
      '',
      '📲 HOW TO INSTALL THE WEBAPP (PWA) ON YOUR PHONE:',
      '🤖 Android (Chrome): Tap ⋮ menu (top-right) → Tap "Install App" or "Add to Home Screen"',
      '🍎 iPhone (Safari): Tap Share (⬆) → Tap "Add to Home Screen" → Tap Add',
      '',
      '#ChoyInvest #ChoyChat #PassiveIncome #WealthGrowth #WebAppPWA',
    ].join('\n'),
};

interface SceneCopy {
  tag: string;
  headline: string;
  subline: string;
  chips: string[];
  badgeLabel: string;
}

function getInvestScenes(lang: PromoLanguage): SceneCopy[] {
  if (lang === 'bisaya') {
    return [
      {
        tag: 'CHOY INVEST · SMART WEALTH GROWTH',
        headline: 'PALUBAHA ANG KWARTA MO!',
        subline: 'Verified High-Yield Portfolios & Daily Dividends sa Choy Chat',
        chips: ['DAILY DIVIDENDS', 'HIGH YIELD', 'CHOY WALLET'],
        badgeLabel: '01 Hook',
      },
      {
        tag: 'DIVERSIFIED PORTFOLIOS',
        headline: 'STARTER TO ENTERPRISE VIP!',
        subline: 'Pilia ang Investment Tiers nga Sakto sa Imong Capital',
        chips: ['GROWTH PLAN', 'VIP TIERS', 'SECURED ASSETS'],
        badgeLabel: '02 Tiers',
      },
      {
        tag: 'AUTOMATED EARNINGS',
        headline: 'KADA ABLI KITA KADA ARAW',
        subline: 'Real-Time Portfolio Tracking & Instant Wallet Crediting',
        chips: ['AUTO DIVIDENDS', 'COMPOUNDING', 'REAL-TIME'],
        badgeLabel: '03 Yield',
      },
      {
        tag: 'SECURED CHOY WALLET',
        headline: 'LUWAS UG KASALIGAN',
        subline: 'Ginama sa pinakataas nga security standards ug admin audit',
        chips: ['ADMIN AUDIT', 'ENCRYPTED LEDGER', 'SAFE FUNDS'],
        badgeLabel: '04 Safe',
      },
      {
        tag: 'PASSIVE INCOME FREEDOM',
        headline: 'FINANCIAL INDEPENDENCE',
        subline: 'Himoa nga motrabaho ang imong kwarta para kanimo',
        chips: ['PASSIVE INCOME', 'EASY WITHDRAW', '24/7 ACCESS'],
        badgeLabel: '05 Freedom',
      },
      {
        tag: 'INVEST NA KARON',
        headline: 'LIBRE REGISTRATION',
        subline: 'Gamita ang Imong Referral Code ug Sulayi ang Choy Invest',
        chips: ['100% FREE JOIN', 'REFERRAL BONUS', 'EASY APP'],
        badgeLabel: '06 Join CTA',
      },
      {
        tag: 'STEP-BY-STEP GUIDE · PART 1',
        headline: 'UNSAON PAG-LOG IN?',
        subline: '1. Open Link  →  2. Email & Password  →  3. Tap INVEST',
        chips: ['1. TAP LOG IN', '2. ENTER ACCOUNT', '3. OPEN INVEST'],
        badgeLabel: '07 Login',
      },
      {
        tag: 'STEP-BY-STEP GUIDE · PART 2',
        headline: 'INSTALL WEBAPP (PWA)!',
        subline: 'Android Chrome (⋮ → Install App) · iPhone Safari (Share → Add Home)',
        chips: ['ANDROID: ⋮ INSTALL', 'IOS: SHARE → HOME', '1-TAP FULL SCREEN'],
        badgeLabel: '08 PWA App',
      },
    ];
  }
  return [
    {
      tag: 'CHOY INVEST · SMART WEALTH GROWTH',
      headline: 'GROW YOUR WEALTH DAILY!',
      subline: 'Verified High-Yield Portfolios & Daily Dividends Inside Choy Chat',
      chips: ['DAILY DIVIDENDS', 'HIGH YIELD', 'CHOY WALLET'],
      badgeLabel: '01 Hook',
    },
    {
      tag: 'DIVERSIFIED PORTFOLIOS',
      headline: 'STARTER TO ENTERPRISE VIP!',
      subline: 'Choose the Investment Tiers That Match Your Capital Goals',
      chips: ['GROWTH PLAN', 'VIP TIERS', 'SECURED ASSETS'],
      badgeLabel: '02 Tiers',
    },
    {
      tag: 'AUTOMATED EARNINGS',
      headline: 'DAILY AUTOMATED DIVIDENDS',
      subline: 'Real-Time Portfolio Tracking & Instant Choy Wallet Crediting',
      chips: ['AUTO DIVIDENDS', 'COMPOUNDING', 'REAL-TIME'],
      badgeLabel: '03 Yield',
    },
    {
      tag: 'SECURED CHOY WALLET',
      headline: 'SAFE & VERIFIED SYSTEM',
      subline: 'Built with rigorous security standards and admin audit protection',
      chips: ['ADMIN AUDIT', 'ENCRYPTED LEDGER', 'SAFE FUNDS'],
      badgeLabel: '04 Safe',
    },
    {
      tag: 'PASSIVE INCOME FREEDOM',
      headline: 'FINANCIAL INDEPENDENCE',
      subline: 'Let your money work for you 24/7 with reliable returns',
      chips: ['PASSIVE INCOME', 'EASY WITHDRAW', '24/7 ACCESS'],
      badgeLabel: '05 Freedom',
    },
    {
      tag: 'INVEST TODAY',
      headline: 'FREE REGISTRATION',
      subline: 'Use Your Referral Code and Experience Choy Invest Today',
      chips: ['100% FREE JOIN', 'REFERRAL BONUS', 'EASY APP'],
      badgeLabel: '06 Join CTA',
    },
    {
      tag: 'QUICK START GUIDE · PART 1',
      headline: 'HOW TO LOG IN TO CHOY',
      subline: '1. Open Link  →  2. Enter Email & Password  →  3. Tap INVEST',
      chips: ['1. TAP LOG IN', '2. ENTER ACCOUNT', '3. OPEN INVEST'],
      badgeLabel: '07 Login',
    },
    {
      tag: 'QUICK START GUIDE · PART 2',
      headline: 'INSTALL WEBAPP (PWA)!',
      subline: 'Android Chrome (⋮ → Install App) · iPhone Safari (Share → Add Home)',
      chips: ['ANDROID: ⋮ INSTALL', 'IOS: SHARE → HOME', '1-TAP FULL SCREEN'],
      badgeLabel: '08 PWA App',
    },
  ];
}

export const ChoyInvestVideoPosterAd: React.FC<ChoyInvestVideoPosterAdProps> = ({
  referralCode,
  inviteUrl,
  lang,
  authToken,
}) => {
  const [aspect, setAspect] = useState<PosterAspect>('portrait_3_4');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [totalDurationSec, setTotalDurationSec] = useState<number>(BASE_DURATION_SEC);
  const [selectedVoice, setSelectedVoice] = useState<PromoVoiceId>('Zephyr');
  const [selectedMusic, setSelectedMusic] = useState<PromoMusicStyle>('upbeat_pop');
  const [isGeneratingVideo, setIsGeneratingVideo] = useState<boolean>(false);
  const [genProgress, setGenProgress] = useState<string>('');
  const [copiedCaption, setCopiedCaption] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string>('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const activeAudioStopRef = useRef<(() => void) | null>(null);

  const effectiveCode = referralCode || 'CHOY2026';
  const effectiveUrl = inviteUrl || window.location.origin;
  const scenes = useMemo(() => getInvestScenes(lang), [lang]);
  const captionText = useMemo(() => CHOY_INVEST_CAPTION[lang](effectiveCode, effectiveUrl), [lang, effectiveCode, effectiveUrl]);

  const stopAllAudio = useCallback(() => {
    try {
      if (activeAudioStopRef.current) {
        activeAudioStopRef.current();
        activeAudioStopRef.current = null;
      }
      if (audioSourceRef.current) {
        audioSourceRef.current.stop();
        audioSourceRef.current.disconnect();
        audioSourceRef.current = null;
      }
      stopBrowserSpeech();
    } catch {
      // ignore
    }
  }, []);

  const drawSceneToCanvas = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number, timeSec: number, runDurSec: number) => {
      const sceneLen = runDurSec / SCENE_COUNT;
      const currentSceneIdx = Math.min(SCENE_COUNT - 1, Math.floor(timeSec / sceneLen));
      const scene = scenes[currentSceneIdx] || scenes[0];

      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      if (currentSceneIdx === 0) {
        bgGrad.addColorStop(0, '#1e3a8a');
        bgGrad.addColorStop(0.5, '#0f172a');
        bgGrad.addColorStop(1, '#020617');
      } else if (currentSceneIdx === 1 || currentSceneIdx === 2) {
        bgGrad.addColorStop(0, '#065f46');
        bgGrad.addColorStop(0.5, '#022c22');
        bgGrad.addColorStop(1, '#01140f');
      } else if (currentSceneIdx === 3) {
        bgGrad.addColorStop(0, '#78350f');
        bgGrad.addColorStop(0.5, '#451a03');
        bgGrad.addColorStop(1, '#1c0a00');
      } else {
        bgGrad.addColorStop(0, '#0f172a');
        bgGrad.addColorStop(0.5, '#090d16');
        bgGrad.addColorStop(1, '#02060a');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.globalAlpha = 0.2 + 0.1 * Math.sin(timeSec * 2);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(width * 0.85, height * 0.2, width * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      const pad = width * 0.07;
      let cursorY = height * 0.09;

      ctx.font = `bold ${Math.round(width * 0.035)}px 'Plus Jakarta Sans', system-ui, sans-serif`;
      ctx.fillStyle = '#fde047';
      ctx.fillText(scene.tag.toUpperCase(), pad, cursorY);
      cursorY += height * 0.055;

      ctx.font = `900 ${Math.round(width * 0.065)}px 'Plus Jakarta Sans', system-ui, sans-serif`;
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 12;
      ctx.fillText(scene.headline, pad, cursorY);
      cursorY += height * 0.065;
      ctx.shadowBlur = 0;

      ctx.font = `500 ${Math.round(width * 0.038)}px system-ui, sans-serif`;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText(scene.subline, pad, cursorY);
      cursorY += height * 0.1;

      const cardX = pad;
      const cardY = cursorY;
      const cardW = width - pad * 2;
      const cardH = height * 0.38;

      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.6)';
      ctx.shadowBlur = 24;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 20);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(cardX + cardW * 0.05, cardY + cardH * 0.12);

      if (currentSceneIdx === 0 || currentSceneIdx === 1 || currentSceneIdx === 2) {
        ctx.font = `bold ${Math.round(width * 0.045)}px system-ui, sans-serif`;
        ctx.fillStyle = '#34d399';
        ctx.fillText('CHOY INVEST PORTFOLIO', 0, 0);

        ctx.font = `bold ${Math.round(width * 0.07)}px monospace`;
        ctx.fillStyle = '#fde047';
        ctx.fillText('+ ₱ 1,450.00 DAILY', 0, cardH * 0.35);

        ctx.font = `500 ${Math.round(width * 0.035)}px system-ui, sans-serif`;
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('Automated Dividends Credited to Choy Wallet', 0, cardH * 0.6);
      } else if (currentSceneIdx === 3 || currentSceneIdx === 4) {
        ctx.font = `bold ${Math.round(width * 0.045)}px system-ui, sans-serif`;
        ctx.fillStyle = '#38bdf8';
        ctx.fillText('SECURED ASSETS & LEDGER', 0, 0);

        ctx.font = `bold ${Math.round(width * 0.06)}px monospace`;
        ctx.fillStyle = '#ffffff';
        ctx.fillText('99.9% UPTIME · ADMIN AUDIT', 0, cardH * 0.35);

        ctx.font = `500 ${Math.round(width * 0.035)}px system-ui, sans-serif`;
        ctx.fillStyle = '#34d399';
        ctx.fillText('Safe, Transparent & Fully Verified', 0, cardH * 0.6);
      } else if (currentSceneIdx === 6) {
        ctx.font = `bold ${Math.round(width * 0.04)}px system-ui, sans-serif`;
        ctx.fillStyle = '#fde047';
        ctx.fillText('UNSAON PAG-LOG IN:', 0, 0);

        const steps = [
          '1. Open invite link',
          '2. Enter email/username & password',
          '3. Tap INVEST & grow wealth!',
        ];
        steps.forEach((step, sIdx) => {
          ctx.font = `bold ${Math.round(width * 0.035)}px system-ui, sans-serif`;
          ctx.fillStyle = '#ffffff';
          ctx.fillText(step, 0, cardH * 0.22 + sIdx * (cardH * 0.22));
        });
      } else {
        ctx.font = `bold ${Math.round(width * 0.04)}px system-ui, sans-serif`;
        ctx.fillStyle = '#38bdf8';
        ctx.fillText('INSTALL CHOY CHAT WEBAPP (PWA)', 0, 0);

        ctx.font = `500 ${Math.round(width * 0.035)}px system-ui, sans-serif`;
        ctx.fillStyle = '#ffffff';
        ctx.fillText('🤖 Android: Tap ⋮ → Install App', 0, cardH * 0.3);
        ctx.fillText('🍎 iPhone: Tap Share ⬆ → Add to Home', 0, cardH * 0.55);
      }
      ctx.restore();

      const chipsY = height * 0.88;
      let chipX = pad;
      ctx.font = `bold ${Math.round(width * 0.03)}px system-ui, sans-serif`;
      scene.chips.forEach((chip) => {
        const textW = ctx.measureText(chip).width + 24;
        ctx.save();
        ctx.fillStyle = 'rgba(253, 224, 71, 0.2)';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(chipX, chipsY, textW, height * 0.045, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fde047';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(chip, chipX + textW / 2, chipsY + height * 0.0225);
        ctx.restore();

        chipX += textW + 12;
      });

      ctx.save();
      ctx.font = `bold ${Math.round(width * 0.028)}px monospace`;
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.textAlign = 'right';
      ctx.fillText(`CODE: ${effectiveCode}`, width - pad, height * 0.04);
      ctx.restore();
    },
    [scenes, effectiveCode]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = aspect === 'portrait_3_4' ? 600 : 540;
    const height = aspect === 'portrait_3_4' ? 800 : 960;
    canvas.width = width;
    canvas.height = height;

    if (!isPlaying) {
      drawSceneToCanvas(ctx, width, height, currentTime, totalDurationSec);
      return;
    }

    let lastTimestamp = performance.now();
    const updateLoop = (now: number) => {
      const delta = (now - lastTimestamp) / 1000;
      lastTimestamp = now;

      setCurrentTime((prev) => {
        const next = prev + delta;
        if (next >= totalDurationSec) {
          setIsPlaying(false);
          return 0;
        }
        return next;
      });

      drawSceneToCanvas(ctx, width, height, currentTime, totalDurationSec);
      animRef.current = requestAnimationFrame(updateLoop);
    };

    animRef.current = requestAnimationFrame(updateLoop);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [isPlaying, currentTime, aspect, totalDurationSec, drawSceneToCanvas]);

  const handlePlayToggle = async () => {
    if (isPlaying) {
      setIsPlaying(false);
      stopAllAudio();
      return;
    }

    setIsPlaying(true);
    setStatusMsg('Generating voiceover & playing ad...');

    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const voiceRes = await fetchMultiPartPromoVoiceoverWavs({
        segments: [...CHOY_INVEST_VOICEOVER_PARTS[lang]],
        voiceName: selectedVoice,
        style: 'Persuasive, clear, energetic commercial narrator with smooth continuous delivery',
        authToken,
      });

      const decodedVoices: AudioBuffer[] = [];
      for (const wavBuf of voiceRes.wavBuffers) {
        try {
          const decoded = await ctx.decodeAudioData(wavBuf.slice(0));
          if (decoded.length > 0) decodedVoices.push(decoded);
        } catch {
          // skip
        }
      }

      const rendered = await renderCommercialSoundtrackBuffer({
        voiceBuffers: decodedVoices,
        musicStyle: selectedMusic,
        targetDurationSec: BASE_DURATION_SEC,
        targetSampleRate: ctx.sampleRate || 48000,
        gapSec: 0.24,
      });

      const runDurationSec = Math.max(BASE_DURATION_SEC, Math.ceil(rendered.mixedBuffer.duration));
      setTotalDurationSec(runDurationSec);

      if (rendered.mixedBuffer && audioCtxRef.current) {
        const source = audioCtxRef.current.createBufferSource();
        source.buffer = rendered.mixedBuffer;
        source.connect(audioCtxRef.current.destination);
        source.start(0);
        audioSourceRef.current = source;
        activeAudioStopRef.current = () => {
          try {
            source.stop();
          } catch {
            // already stopped
          }
        };
      }
      setStatusMsg('');
    } catch {
      setStatusMsg('');
      speakBrowserAdFallback(CHOY_INVEST_VOICEOVER[lang]);
    }
  };

  const handleReset = () => {
    setIsPlaying(false);
    setCurrentTime(0);
    setTotalDurationSec(BASE_DURATION_SEC);
    stopAllAudio();
    setStatusMsg('Reset ad preview.');
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(captionText);
      setCopiedCaption(true);
      setStatusMsg('Caption copied to clipboard!');
      setTimeout(() => setCopiedCaption(false), 2500);
    } catch {
      setStatusMsg('Failed to copy caption.');
    }
  };

  const handleDownloadMp4Video = async () => {
    setIsGeneratingVideo(true);
    setGenProgress('Rendering WebM video with synchronized audio...');
    try {
      const canvas = canvasRef.current;
      if (!canvas) throw new Error('Canvas missing');

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') await ctx.resume();

      const voiceRes = await fetchMultiPartPromoVoiceoverWavs({
        segments: [...CHOY_INVEST_VOICEOVER_PARTS[lang]],
        voiceName: selectedVoice,
        style: 'Persuasive, clear, energetic commercial narrator with smooth continuous delivery',
        authToken,
      });

      const decodedVoices: AudioBuffer[] = [];
      for (const wavBuf of voiceRes.wavBuffers) {
        try {
          const decoded = await ctx.decodeAudioData(wavBuf.slice(0));
          if (decoded.length > 0) decodedVoices.push(decoded);
        } catch {
          // skip
        }
      }

      const rendered = await renderCommercialSoundtrackBuffer({
        voiceBuffers: decodedVoices,
        musicStyle: selectedMusic,
        targetDurationSec: BASE_DURATION_SEC,
        targetSampleRate: ctx.sampleRate || 48000,
        gapSec: 0.24,
      });

      const exportDurationSec = Math.max(BASE_DURATION_SEC, Math.ceil(rendered.mixedBuffer.duration));
      setTotalDurationSec(exportDurationSec);

      const audioDest = ctx.createMediaStreamDestination();
      const src = ctx.createBufferSource();
      src.buffer = rendered.mixedBuffer;
      const gain = ctx.createGain();
      gain.gain.value = 0.96;
      src.connect(gain);
      gain.connect(audioDest);
      src.start(ctx.currentTime + 0.05);

      const videoStream = canvas.captureStream(30);
      const combined = new MediaStream([
        ...videoStream.getVideoTracks(),
        ...audioDest.stream.getAudioTracks(),
      ]);

      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : 'video/webm';

      const recorder = new MediaRecorder(combined, { mimeType, videoBitsPerSecond: 3_500_000 });
      const chunks: Blob[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const recordingDone = new Promise<Blob>((resolve) => {
        recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
      });

      recorder.start();
      const recStart = performance.now();

      await new Promise<void>((resolve) => {
        const renderLoop = (now: number) => {
          const elapsed = (now - recStart) / 1000;
          const clamped = Math.min(exportDurationSec, elapsed);
          setCurrentTime(clamped);
          const c2d = canvas.getContext('2d');
          if (c2d) {
            drawSceneToCanvas(c2d, canvas.width, canvas.height, clamped, exportDurationSec);
          }
          if (elapsed >= exportDurationSec) {
            resolve();
            return;
          }
          animRef.current = requestAnimationFrame(renderLoop);
        };
        animRef.current = requestAnimationFrame(renderLoop);
      });

      recorder.stop();
      const blob = await recordingDone;
      try {
        src.stop();
        ctx.close();
      } catch {
        // ignore
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ChoyInvest-PromoAd-${lang}-${Date.now()}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      setIsGeneratingVideo(false);
      setGenProgress('');
      setStatusMsg('Video ad downloaded successfully!');
    } catch (err) {
      console.error(err);
      setIsGeneratingVideo(false);
      setGenProgress('');
      setStatusMsg('Video recording failed.');
    }
  };

  const handleDownloadPngPoster = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `ChoyInvest-Poster-${lang}-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setStatusMsg('Poster PNG downloaded!');
  };

  return (
    <div className="rounded-3xl border border-amber-500/40 bg-gradient-to-b from-slate-900 via-amber-950/40 to-slate-950 p-6 shadow-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-amber-500 text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.5)]">
            <Film className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-black tracking-tight text-white">
              CHOY INVEST • Video Promo Kit &amp; Ad Studio ({Math.round(totalDurationSec)}s)
            </h3>
            <p className="text-xs text-slate-400">
              Synchronized Video Reel &amp; Voiceover · PWA &amp; Login Ready
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-950 border border-white/10 p-1">
            <button
              type="button"
              onClick={() => setAspect('portrait_3_4')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                aspect === 'portrait_3_4' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Portrait 3:4
            </button>
            <button
              type="button"
              onClick={() => setAspect('reels_9_16')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                aspect === 'reels_9_16' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Reels 9:16
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 flex flex-col items-center">
          <div className="relative rounded-2xl overflow-hidden border-2 border-amber-500/50 shadow-[0_20px_60px_rgba(0,0,0,0.8)] bg-black max-w-full flex items-center justify-center">
            <canvas ref={canvasRef} className="max-w-full h-auto object-contain max-h-[520px]" />

            {!isPlaying && (
              <button
                type="button"
                onClick={() => void handlePlayToggle()}
                className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-amber-400 hover:bg-amber-300 text-slate-950 flex items-center justify-center shadow-[0_0_30px_rgba(251,191,36,0.9)] transition hover:scale-110"
              >
                <Play className="w-7 h-7 fill-current ml-1" />
              </button>
            )}
          </div>

          <div className="w-full mt-3 space-y-1">
            <div className="flex items-center justify-between text-xs font-mono text-slate-400">
              <span>{Math.floor(currentTime)}s</span>
              <span>{Math.floor((currentTime / totalDurationSec) * 100)}%</span>
              <span>{Math.round(totalDurationSec)}s</span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all duration-100"
                style={{ width: `${Math.min(100, (currentTime / totalDurationSec) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">AI Voice Model</label>
              <select
                value={selectedVoice}
                onChange={(e) => setSelectedVoice(e.target.value as PromoVoiceId)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {PROMO_VOICE_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label} ({v.role})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Soundtrack Beat</label>
              <select
                value={selectedMusic}
                onChange={(e) => setSelectedMusic(e.target.value as PromoMusicStyle)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {PROMO_MUSIC_OPTIONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={() => void handlePlayToggle()}
              className={`py-3 rounded-xl font-black text-xs tracking-wide flex items-center justify-center gap-2 shadow-lg transition ${
                isPlaying
                  ? 'bg-rose-500 hover:bg-rose-400 text-slate-950'
                  : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.4)]'
              }`}
            >
              {isPlaying ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
              <span>{isPlaying ? 'Pause Ad' : `Play Ad (${Math.round(totalDurationSec)}s)`}</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Ad</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isGeneratingVideo}
              onClick={() => void handleDownloadMp4Video()}
              className="py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg transition disabled:opacity-50"
            >
              {isGeneratingVideo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span>{isGeneratingVideo ? genProgress : `Download ${Math.round(totalDurationSec)}s Video`}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPngPoster}
              className="py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs flex items-center justify-center gap-2 transition"
            >
              <ImageIcon className="w-4 h-4" />
              <span>Download Poster PNG</span>
            </button>
          </div>

          <div className="space-y-2 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300">Ready-to-Post Social Caption &amp; Instructions</span>
              <button
                type="button"
                onClick={() => void handleCopyCaption()}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold inline-flex items-center gap-1.5 transition"
              >
                {copiedCaption ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCaption ? 'Copied' : 'Copy Caption'}</span>
              </button>
            </div>
            <textarea
              readOnly
              value={captionText}
              rows={4}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300 focus:outline-none resize-none"
            />
          </div>

          {statusMsg && (
            <div className="rounded-xl bg-amber-950/60 border border-amber-500/40 px-3 py-2 text-xs font-medium text-amber-200">
              {statusMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
