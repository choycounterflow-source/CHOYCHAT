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

interface ChoyLoanVideoPosterAdProps {
  referralCode: string;
  inviteUrl: string;
  lang: PromoLanguage;
  authToken?: string | null;
}

type PosterAspect = 'portrait_3_4' | 'reels_9_16';

const SCENE_DURATION_SEC = 6;
const SCENE_COUNT = 8;
const BASE_DURATION_SEC = SCENE_DURATION_SEC * SCENE_COUNT; // 48 seconds base

const CHOY_LOAN_VOICEOVER_PARTS: Record<PromoLanguage, [string, string, string]> = {
  bisaya: [
    'Naa bay kalit nga galastuhan o kinahanglan nimo ug pundo para negosyo? Sulayi ang CHOY LOAN sa Choy Chat! Dali ra kaayo mo-apply, walay hasol nga requirements, ug diretso ma-release ang cash sa imong Choy Wallet sa pipila ka minuto lang. Naa pay flexible nga installment calculator ug amortization table para makita nimo ang exact monthly dues nga hapsay ug gaan sa bulsa.',
    'Pilia ang loan amount nga sakto sa imong budget — gikan ₱1,000 hangtod ₱50,000 nga naay ubos kaayo nga interest rate ug transparent schedule. Pwede sab nimo i-check ang daghan pang financial features sa Choy Chat nga gi-suportahan sa secured ledger.',
    'Unsaon pag-log in? Sayon ra kaayo! Ablihi ang link sa Choy Chat, pinduta ang Sign Up o Log In, isulod imong email o username ug password, dayon adto sa Loan panel. Ug para mas paspas nga murag tinuod nga app sa imong cellphone, i-install ang Choy Chat Web App P-W-A! Sa Android Chrome, pinduta ang tulo ka tuldok sa taas dayon pili-a ang Install App o Add to Home Screen. Sa iPhone Safari, pinduta ang Share button dayon Add to Home Screen. Libre ang pag-install — log in ug apply na karon!',
  ],
  english: [
    'Facing unexpected bills or need instant working capital for your business? Try CHOY LOAN inside Choy Chat! Fast approval, minimal requirements, and cash disbursed straight to your Choy Wallet in minutes. Enjoy transparent amortization tables and flexible installment options designed for your financial peace of mind.',
    'Choose a loan amount from ₱1,000 up to ₱50,000 with low interest rates and clear repayment schedules. Track all your installments effortlessly right inside your secured Choy Chat dashboard.',
    'Ready to start? Logging in takes seconds! Open the Choy Chat link, tap Sign Up or Log In, enter your email or username and password, then tap Loan. For the fastest full-screen app experience, install the Choy Chat Web App P-W-A directly on your phone. On Android Chrome, tap the top-right three-dot menu and choose Install App or Add to Home Screen. On iPhone Safari, tap the Share icon and select Add to Home Screen. Free to install — log in and apply today!',
  ],
};

const CHOY_LOAN_VOICEOVER: Record<PromoLanguage, string> = {
  bisaya: `${CHOY_LOAN_VOICEOVER_PARTS.bisaya[0]} ${CHOY_LOAN_VOICEOVER_PARTS.bisaya[1]} ${CHOY_LOAN_VOICEOVER_PARTS.bisaya[2]}`,
  english: `${CHOY_LOAN_VOICEOVER_PARTS.english[0]} ${CHOY_LOAN_VOICEOVER_PARTS.english[1]} ${CHOY_LOAN_VOICEOVER_PARTS.english[2]}`,
};

const CHOY_LOAN_CAPTION: Record<PromoLanguage, (code: string, url: string) => string> = {
  bisaya: (code, url) =>
    [
      '💰🚀 FAST CASH LOAN SA CHOY CHAT — DALI RA MA-APPLY, DIRETSO SA CHOY WALLET! 🚀💰',
      '',
      'Ngano nga pilion ang CHOY LOAN?',
      '✅ Fast Approval & Minimal Requirements',
      '✅ Loan amounts gikan ₱1,000 hangtod ₱50,000',
      '✅ Transparent Amortization Table & Flexible Terms',
      '✅ Diretso ma-disburse sa imong Choy Wallet',
      '',
      '🔐 UNSAON PAG-LOG IN:',
      `1️⃣ Ablihi ang link: ${url}`,
      `2️⃣ Tap Sign Up / Log In & isulod ang Referral Code: ${code}`,
      '3️⃣ Type imong Email/Username + Password → Tap LOAN!',
      '',
      '📲 UNSAON PAG-INSTALL SA WEBAPP (PWA) SA CELLPHONE:',
      '🤖 Android (Chrome): Tap ⋮ (top-right) → Tap "Install App" o "Add to Home Screen"',
      '🍎 iPhone (Safari): Tap Share (⬆) → Scroll & tap "Add to Home Screen" → Tap Add',
      '',
      '#ChoyLoan #ChoyChat #FastLoan #PWAApp #FinancialFreedom',
    ].join('\n'),
  english: (code, url) =>
    [
      '💰🚀 FAST CASH LOANS ON CHOY CHAT — INSTANT CHOY WALLET DISBURSEMENT! 🚀💰',
      '',
      'Why choose CHOY LOAN?',
      '✅ Fast Approval & Minimal Documentation',
      '✅ Loan tiers from ₱1,000 up to ₱50,000',
      '✅ Transparent Amortization Table & Flexible Installments',
      '✅ Credited straight to your secured Choy Wallet',
      '',
      '🔐 HOW TO LOG IN:',
      `1️⃣ Open the link: ${url}`,
      `2️⃣ Tap Sign Up / Log In & enter Referral Code: ${code}`,
      '3️⃣ Enter Email/Username + Password → Tap LOAN!',
      '',
      '📲 HOW TO INSTALL THE WEBAPP (PWA) ON YOUR PHONE:',
      '🤖 Android (Chrome): Tap ⋮ menu (top-right) → Tap "Install App" or "Add to Home Screen"',
      '🍎 iPhone (Safari): Tap Share (⬆) → Tap "Add to Home Screen" → Tap Add',
      '',
      '#ChoyLoan #ChoyChat #InstantCash #WebAppPWA #FinTechPH',
    ].join('\n'),
};

interface SceneCopy {
  tag: string;
  headline: string;
  subline: string;
  chips: string[];
  badgeLabel: string;
}

function getLoanScenes(lang: PromoLanguage): SceneCopy[] {
  if (lang === 'bisaya') {
    return [
      {
        tag: 'CHOY LOAN · FAST FINANCIAL AID',
        headline: 'NEED CASH HILIG KALIWAT?',
        subline: 'Dali Ra Ma-apply, Walay Hasol nga Requirements sa Choy Chat',
        chips: ['FAST APPROVAL', 'LOW INTEREST', 'CHOY WALLET'],
        badgeLabel: '01 Hook',
      },
      {
        tag: 'FLEXIBLE LOAN AMOUNTS',
        headline: '₱1,000 HANGTOD ₱50,000!',
        subline: 'Pilia ang Loan Tiers nga Sakto sa Imong Panginahanglan',
        chips: ['WORKING CAPITAL', 'EMERGENCY CASH', 'EASY TERMS'],
        badgeLabel: '02 Tiers',
      },
      {
        tag: 'TRANSPARENT REPAYMENT',
        headline: 'AMORTIZATION TABLE & SCHEDULE',
        subline: 'Klaro ang Monthly Dues ug Breakdown sa Imong Bayronon',
        chips: ['NO HIDDEN FEES', 'MONTHLY DUES', 'AMORTIZATION'],
        badgeLabel: '03 Table',
      },
      {
        tag: 'INSTANT CHOY WALLET PAYOUT',
        headline: 'DIRETSO SA WALLET MO!',
        subline: 'Dili na kinahanglan maglinya sa bangko o ahensya',
        chips: ['SECURED LEDGER', 'INSTANT CREDIT', '24/7 ACCESS'],
        badgeLabel: '04 Payout',
      },
      {
        tag: 'SECURED & VERIFIED',
        headline: 'SURE AND TRUSTED SYSTEM',
        subline: 'Pinoy-made financial app nga naay Admin Audit ug Security Studio',
        chips: ['ADMIN AUDIT', 'ENCRYPTED DATA', 'SAFE & SECURE'],
        badgeLabel: '05 Trust',
      },
      {
        tag: 'APPLY NA KARON',
        headline: 'LIBRE REGISTRATION',
        subline: 'Gamita ang Imong Referral Code ug Sulayi ang Choy Loan',
        chips: ['100% FREE JOIN', 'REFERRAL BONUS', 'EASY APP'],
        badgeLabel: '06 Join CTA',
      },
      {
        tag: 'STEP-BY-STEP GUIDE · PART 1',
        headline: 'UNSAON PAG-LOG IN?',
        subline: '1. Open Link  →  2. Email & Password  →  3. Tap LOAN',
        chips: ['1. TAP LOG IN', '2. ENTER ACCOUNT', '3. OPEN LOAN'],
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
      tag: 'CHOY LOAN · FAST FINANCIAL AID',
      headline: 'NEED INSTANT CASH TODAY?',
      subline: 'Fast Approval, Minimal Requirements Inside Choy Chat',
      chips: ['FAST APPROVAL', 'LOW INTEREST', 'CHOY WALLET'],
      badgeLabel: '01 Hook',
    },
    {
      tag: 'FLEXIBLE LOAN AMOUNTS',
      headline: '₱1,000 UP TO ₱50,000!',
      subline: 'Choose the Loan Tiers That Fit Your Financial Needs',
      chips: ['WORKING CAPITAL', 'EMERGENCY CASH', 'EASY TERMS'],
      badgeLabel: '02 Tiers',
    },
    {
      tag: 'TRANSPARENT REPAYMENT',
      headline: 'AMORTIZATION TABLE & SCHEDULE',
      subline: 'Clear Monthly Dues and Detailed Breakdown of Every Installment',
      chips: ['NO HIDDEN FEES', 'MONTHLY DUES', 'AMORTIZATION'],
      badgeLabel: '03 Table',
    },
    {
      tag: 'INSTANT CHOY WALLET PAYOUT',
      headline: 'DISBURSED TO YOUR WALLET!',
      subline: 'No need to queue at physical remittance centers or banks',
      chips: ['SECURED LEDGER', 'INSTANT CREDIT', '24/7 ACCESS'],
      badgeLabel: '04 Payout',
    },
    {
      tag: 'SECURED & VERIFIED',
      headline: 'SAFE & RELIABLE SYSTEM',
      subline: 'Built-in security studio and admin audit for absolute peace of mind',
      chips: ['ADMIN AUDIT', 'ENCRYPTED DATA', 'SAFE & SECURE'],
      badgeLabel: '05 Trust',
    },
    {
      tag: 'APPLY TODAY',
      headline: 'FREE REGISTRATION',
      subline: 'Use Your Referral Code and Experience Choy Loan Today',
      chips: ['100% FREE JOIN', 'REFERRAL BONUS', 'EASY APP'],
      badgeLabel: '06 Join CTA',
    },
    {
      tag: 'QUICK START GUIDE · PART 1',
      headline: 'HOW TO LOG IN TO CHOY',
      subline: '1. Open Link  →  2. Enter Email & Password  →  3. Tap LOAN',
      chips: ['1. TAP LOG IN', '2. ENTER ACCOUNT', '3. OPEN LOAN'],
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

export const ChoyLoanVideoPosterAd: React.FC<ChoyLoanVideoPosterAdProps> = ({
  referralCode,
  inviteUrl,
  lang,
  authToken,
}) => {
  const [aspect, setAspect] = useState<PosterAspect>('portrait_3_4');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [totalDurationSec, setTotalDurationSec] = useState<number>(BASE_DURATION_SEC);
  const [selectedVoice, setSelectedVoice] = useState<PromoVoiceId>('Kore');
  const [selectedMusic, setSelectedMusic] = useState<PromoMusicStyle>('warm_cafe');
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
  const scenes = useMemo(() => getLoanScenes(lang), [lang]);
  const captionText = useMemo(() => CHOY_LOAN_CAPTION[lang](effectiveCode, effectiveUrl), [lang, effectiveCode, effectiveUrl]);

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
        bgGrad.addColorStop(0, '#064e3b');
        bgGrad.addColorStop(0.5, '#022c22');
        bgGrad.addColorStop(1, '#02100d');
      } else if (currentSceneIdx === 1) {
        bgGrad.addColorStop(0, '#1e3a8a');
        bgGrad.addColorStop(0.5, '#0f172a');
        bgGrad.addColorStop(1, '#020617');
      } else if (currentSceneIdx === 2) {
        bgGrad.addColorStop(0, '#78350f');
        bgGrad.addColorStop(0.5, '#451a03');
        bgGrad.addColorStop(1, '#180701');
      } else if (currentSceneIdx === 3) {
        bgGrad.addColorStop(0, '#581c87');
        bgGrad.addColorStop(0.5, '#3b0764');
        bgGrad.addColorStop(1, '#140226');
      } else {
        bgGrad.addColorStop(0, '#0f172a');
        bgGrad.addColorStop(0.5, '#090d16');
        bgGrad.addColorStop(1, '#02060a');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.globalAlpha = 0.2 + 0.1 * Math.sin(timeSec * 2);
      ctx.fillStyle = currentSceneIdx === 2 ? '#f59e0b' : '#34d399';
      ctx.beginPath();
      ctx.arc(width * 0.85, height * 0.2, width * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      const pad = width * 0.07;
      let cursorY = height * 0.09;

      ctx.font = `bold ${Math.round(width * 0.035)}px 'Plus Jakarta Sans', system-ui, sans-serif`;
      ctx.fillStyle = '#34d399';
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
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cardX, cardY, cardW, cardH, 20);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.translate(cardX + cardW * 0.05, cardY + cardH * 0.12);
      const innerW = cardW * 0.9;

      if (currentSceneIdx === 0 || currentSceneIdx === 1) {
        ctx.font = `bold ${Math.round(width * 0.045)}px system-ui, sans-serif`;
        ctx.fillStyle = '#fde047';
        ctx.fillText('CHOY LOAN FAST APPROVAL', 0, 0);

        ctx.font = `bold ${Math.round(width * 0.07)}px monospace`;
        ctx.fillStyle = '#34d399';
        ctx.fillText('₱ 10,000.00', 0, cardH * 0.35);

        ctx.font = `500 ${Math.round(width * 0.035)}px system-ui, sans-serif`;
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('Low Interest · Choy Wallet Payout · 3 Min Approval', 0, cardH * 0.6);
      } else if (currentSceneIdx === 2) {
        ctx.font = `bold ${Math.round(width * 0.04)}px system-ui, sans-serif`;
        ctx.fillStyle = '#38bdf8';
        ctx.fillText('AMORTIZATION SCHEDULE (SAMPLE)', 0, 0);

        const rows = [
          ['Month 1', '₱ 3,500.00', 'PAID'],
          ['Month 2', '₱ 3,500.00', 'DUE SOON'],
          ['Month 3', '₱ 3,500.00', 'SCHEDULED'],
        ];
        rows.forEach((row, rIdx) => {
          const ry = cardH * 0.22 + rIdx * (cardH * 0.22);
          ctx.font = `bold ${Math.round(width * 0.035)}px monospace`;
          ctx.fillStyle = '#ffffff';
          ctx.fillText(row[0], 0, ry);
          ctx.fillText(row[1], innerW * 0.4, ry);
          ctx.fillStyle = rIdx === 0 ? '#34d399' : '#f59e0b';
          ctx.fillText(row[2], innerW * 0.75, ry);
        });
      } else if (currentSceneIdx === 3 || currentSceneIdx === 4) {
        ctx.font = `bold ${Math.round(width * 0.045)}px system-ui, sans-serif`;
        ctx.fillStyle = '#fde047';
        ctx.fillText('CHOY WALLET LEDGER', 0, 0);

        ctx.font = `bold ${Math.round(width * 0.065)}px monospace`;
        ctx.fillStyle = '#ffffff';
        ctx.fillText('+ ₱ 25,000.00 CASHED IN', 0, cardH * 0.35);

        ctx.font = `500 ${Math.round(width * 0.035)}px system-ui, sans-serif`;
        ctx.fillStyle = '#34d399';
        ctx.fillText('Verified by Admin Security Studio & Ledger', 0, cardH * 0.6);
      } else if (currentSceneIdx === 6) {
        ctx.font = `bold ${Math.round(width * 0.04)}px system-ui, sans-serif`;
        ctx.fillStyle = '#fde047';
        ctx.fillText('UNSAON PAG-LOG IN:', 0, 0);

        const steps = [
          '1. Open invite link',
          '2. Enter email/username & password',
          '3. Tap LOAN & apply instantly!',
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
        ctx.fillStyle = 'rgba(52, 211, 153, 0.2)';
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(chipX, chipsY, textW, height * 0.045, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#34d399';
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
        segments: [...CHOY_LOAN_VOICEOVER_PARTS[lang]],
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
      speakBrowserAdFallback(CHOY_LOAN_VOICEOVER[lang]);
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
        segments: [...CHOY_LOAN_VOICEOVER_PARTS[lang]],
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
      a.download = `ChoyLoan-PromoAd-${lang}-${Date.now()}.webm`;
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
    a.download = `ChoyLoan-Poster-${lang}-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setStatusMsg('Poster PNG downloaded!');
  };

  return (
    <div className="rounded-3xl border border-emerald-500/40 bg-gradient-to-b from-slate-900 via-emerald-950/40 to-slate-950 p-6 shadow-2xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-emerald-500 text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.5)]">
            <Film className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-black tracking-tight text-white">
              CHOY LOAN • Video Promo Kit &amp; Ad Studio ({Math.round(totalDurationSec)}s)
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
                aspect === 'portrait_3_4' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Portrait 3:4
            </button>
            <button
              type="button"
              onClick={() => setAspect('reels_9_16')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                aspect === 'reels_9_16' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              Reels 9:16
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 flex flex-col items-center">
          <div className="relative rounded-2xl overflow-hidden border-2 border-emerald-500/50 shadow-[0_20px_60px_rgba(0,0,0,0.8)] bg-black max-w-full flex items-center justify-center">
            <canvas ref={canvasRef} className="max-w-full h-auto object-contain max-h-[520px]" />

            {!isPlaying && (
              <button
                type="button"
                onClick={() => void handlePlayToggle()}
                className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center shadow-[0_0_30px_rgba(16,185,129,0.9)] transition hover:scale-110"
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
                className="h-full bg-emerald-400 transition-all duration-100"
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
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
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
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.4)]'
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
              className="py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg transition disabled:opacity-50"
            >
              {isGeneratingVideo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              <span>{isGeneratingVideo ? genProgress : `Download ${Math.round(totalDurationSec)}s Video`}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPngPoster}
              className="py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold text-xs flex items-center justify-center gap-2 transition"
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
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 transition"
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
            <div className="rounded-xl bg-emerald-950/60 border border-emerald-500/40 px-3 py-2 text-xs font-medium text-emerald-200">
              {statusMsg}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
