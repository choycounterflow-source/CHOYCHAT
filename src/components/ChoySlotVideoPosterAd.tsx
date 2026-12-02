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
import choySlotPosterBg from '../assets/images/choy_slot_poster_bg_1796233046827.jpg';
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
import type { PromoLanguage } from './PromoAdKitPanel';

interface ChoySlotVideoPosterAdProps {
  referralCode: string;
  inviteUrl: string;
  lang: PromoLanguage;
  authToken?: string | null;
}

type PosterAspect = 'portrait_3_4' | 'reels_9_16';

const DURATION_SEC = 16;

const CHOY_SLOT_VOICEOVER: Record<PromoLanguage, string> = {
  bisaya:
    'Ready na ba ka mo-daog? Sulayi ang bag-ong CHOY SLOT ug CHOY ACE sa Choy Chat! Sugod lang sa singkwenta sentabos hangtod dos syentos pesos, pwedeng mo-combo hangtod times ten! I-flip ang Golden Card ngadto sa Big Joker Wild, ug kuha ug napulo ka Free Spins sa tulo ka Choy Ace Joker Scatter! Apil ug dula na karon sa Choy Chat!',
  english:
    'Ready to spin and win? Play the all-new CHOY SLOT and CHOY ACE inside Choy Chat! Bet from fifty centavos up to two hundred pesos and chain cascading combos up to ten times multiplier! Flip Golden Cards into Big Joker Wilds and land three Choy Ace Joker Scatters for ten Free Spins. Join and play now on Choy Chat!',
};

const CHOY_SLOT_CAPTION: Record<PromoLanguage, (code: string, url: string) => string> = {
  bisaya: (code, url) =>
    [
      '🎰🔥 BAG-ONG CHOY SLOT & CHOY ACE — SUPER ACE EDITION! 🔥🎰',
      '',
      '✅ Bet sugod ₱0.50 hangtod ₱200 (PHP Wallet & ChoyCoins)',
      '✅ Golden Card → Big & Small Joker WILD Flip!',
      '✅ Cascade Combo Multiplier ×1 → ×2 → ×3 → ×5 (hangtod ×10 sa Free Spins!)',
      '✅ 3+ CHOY ACE Joker Scatter = 10 FREE SPINS + Buy Bonus!',
      '✅ Turbo Flash Speed & Auto Spin (10 / 50 / 100 / 1,000)',
      '',
      `🎁 Referral Code: ${code}`,
      `👉 Dula na karon: ${url}`,
      '⚠️ 18+ Only. Play Responsibly.',
      '#ChoySlot #ChoyAce #ChoyChat #SuperAceStyle #PlayToWin',
    ].join('\n'),
  english: (code, url) =>
    [
      '🎰🔥 ALL-NEW CHOY SLOT & CHOY ACE — SUPER ACE EDITION! 🔥🎰',
      '',
      '✅ Flexible bets from ₱0.50 to ₱200 (PHP Wallet & ChoyCoins)',
      '✅ Golden Cards flip into Big & Small Joker WILDs',
      '✅ Cascading Combo Multipliers ×1 → ×2 → ×3 → ×5 (up to ×10 in Free Games!)',
      '✅ 3+ CHOY ACE Joker Scatters unlock 10 FREE SPINS + Buy Bonus',
      '✅ Turbo Flash Speed & Auto Spin (10 / 50 / 100 / 1,000)',
      '',
      `🎁 Referral Code: ${code}`,
      `👉 Play now: ${url}`,
      '⚠️ 18+ Only. Play Responsibly.',
      '#ChoySlot #ChoyAce #ChoyChat #SlotGame #OnlineArcade',
    ].join('\n'),
};

interface SceneCopy {
  tag: string;
  headline: string;
  subline: string;
  chips: string[];
}

function getScenes(lang: PromoLanguage): SceneCopy[] {
  if (lang === 'bisaya') {
    return [
      {
        tag: 'OFFICIAL CHOY CHAT GAMES · 18+',
        headline: 'SPIN & WIN SA CHOY SLOT!',
        subline: 'Super Ace Poker Cards · Bet ₱0.50 – ₱200',
        chips: ['₱0.50 MIN BET', 'SUPER ACE CARDS', 'INSTANT PAYOUT'],
      },
      {
        tag: 'GOLDEN CARD POWER',
        headline: 'GOLDEN CARD → JOKER WILD!',
        subline: '3+ Consecutive Reels Break & Cascade Automatic',
        chips: ['BIG JOKER WILD', 'SMALL JOKER WILD', '5×4 & 5×6 GRID'],
      },
      {
        tag: 'FREE GAME JACKPOT',
        headline: '10 FREE SPINS · UP TO ×10!',
        subline: '3+ CHOY ACE Joker Scatters o Direct BUY BONUS',
        chips: ['×2 → ×4 → ×6 → ×10', 'AUTO SPIN 1000×', '2-FLASH TURBO'],
      },
      {
        tag: 'APIL & DULA NA KARON',
        headline: 'PLAY CHOY SLOT TODAY!',
        subline: 'PHP Wallet & ChoyCoins Ready sa Choy Chat App',
        chips: ['FREE SIGN UP', 'FAIR RNG 96.5%', 'PLAY RESPONSIBLY'],
      },
    ];
  }
  return [
    {
      tag: 'OFFICIAL CHOY CHAT GAMES · 18+',
      headline: 'SPIN & WIN ON CHOY SLOT!',
      subline: 'Super Ace Poker Cards · Bet ₱0.50 – ₱200',
      chips: ['₱0.50 MIN BET', 'SUPER ACE CARDS', 'INSTANT PAYOUT'],
    },
    {
      tag: 'GOLDEN CARD POWER',
      headline: 'GOLDEN CARD → JOKER WILD!',
      subline: '3+ Consecutive Reels Break & Cascade Automatically',
      chips: ['BIG JOKER WILD', 'SMALL JOKER WILD', '5×4 & 5×6 GRID'],
    },
    {
      tag: 'FREE GAME JACKPOT',
      headline: '10 FREE SPINS · UP TO ×10!',
      subline: '3+ CHOY ACE Joker Scatters or Instant BUY BONUS',
      chips: ['×2 → ×4 → ×6 → ×10', 'AUTO SPIN 1000×', '2-FLASH TURBO'],
    },
    {
      tag: 'JOIN & PLAY NOW',
      headline: 'PLAY CHOY SLOT TODAY!',
      subline: 'PHP Wallet & ChoyCoins Live Inside Choy Chat',
      chips: ['FREE SIGN UP', 'FAIR RNG 96.5%', 'PLAY RESPONSIBLY'],
    },
  ];
}

function drawRoundedRect(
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

function drawChoySlotFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  bgImg: HTMLImageElement | null,
  elapsedSec: number,
  lang: PromoLanguage,
  referralCode: string,
  inviteUrl: string
) {
  const t = ((elapsedSec % DURATION_SEC) + DURATION_SEC) % DURATION_SEC;
  const sceneIdx = Math.min(3, Math.floor(t / 4));
  const sceneLocal = (t % 4) / 4; // 0..1 within current 4s scene
  const scenes = getScenes(lang);
  const activeScene = scenes[sceneIdx];

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // 1. Background artwork with subtle Ken Burns zoom & drift
  ctx.fillStyle = '#070b18';
  ctx.fillRect(0, 0, width, height);

  if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
    const zoom = 1.04 + 0.06 * Math.sin((t / DURATION_SEC) * Math.PI * 2);
    const imgRatio = bgImg.naturalWidth / bgImg.naturalHeight;
    const canvasRatio = width / height;
    let drawW = width * zoom;
    let drawH = height * zoom;
    if (imgRatio > canvasRatio) {
      drawH = height * zoom;
      drawW = drawH * imgRatio;
    } else {
      drawW = width * zoom;
      drawH = drawW / imgRatio;
    }
    const offsetX = (width - drawW) / 2 + Math.sin(t * 0.6) * 8;
    const offsetY = (height - drawH) / 2 - 12;
    ctx.drawImage(bgImg, offsetX, offsetY, drawW, drawH);
  }

  // 2. Top & bottom vignette gradients for crisp readable typography
  const topGrad = ctx.createLinearGradient(0, 0, 0, height * 0.34);
  topGrad.addColorStop(0, 'rgba(5, 8, 22, 0.92)');
  topGrad.addColorStop(0.55, 'rgba(5, 8, 22, 0.58)');
  topGrad.addColorStop(1, 'rgba(5, 8, 22, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, width, height * 0.36);

  const botGrad = ctx.createLinearGradient(0, height * 0.52, 0, height);
  botGrad.addColorStop(0, 'rgba(6, 11, 20, 0)');
  botGrad.addColorStop(0.45, 'rgba(7, 13, 24, 0.80)');
  botGrad.addColorStop(1, 'rgba(5, 8, 16, 0.97)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, height * 0.52, width, height * 0.48);

  // 3. Animated floating gold ember sparks
  for (let i = 0; i < 18; i += 1) {
    const seed = i * 47.3;
    const px = ((seed * 19 + t * (16 + (i % 5) * 6)) % width);
    const py = height - (((seed * 31 + t * (42 + (i % 4) * 14)) % (height * 0.92)));
    const radius = 1.8 + (i % 3) * 1.4;
    const alpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 2.4 + i));
    ctx.fillStyle = i % 2 === 0 ? `rgba(253, 224, 71, ${alpha})` : `rgba(251, 146, 60, ${alpha})`;
    ctx.beginPath();
    ctx.arc(px, py, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Outer metallic gold poster frame
  const pad = Math.round(width * 0.032);
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, pad, pad, width - pad * 2, height - pad * 2, 24);
  ctx.stroke();

  // 5. Top Brand Header: CHOY SLOT metallic gold lockup
  const centerX = width / 2;
  const topY = height * 0.085;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Top kicker
  ctx.font = `700 ${Math.round(width * 0.025)}px system-ui, sans-serif`;
  ctx.fillStyle = '#fde68a';
  ctx.fillText(activeScene.tag, centerX, topY - height * 0.028);

  // Big Metallic CHOY SLOT Logo
  const titleSize = Math.round(width * 0.115);
  ctx.font = `900 ${titleSize}px Impact, 'Arial Black', system-ui, sans-serif`;
  const logoGrad = ctx.createLinearGradient(0, topY, 0, topY + titleSize);
  logoGrad.addColorStop(0, '#fffbeb');
  logoGrad.addColorStop(0.42, '#fde047');
  logoGrad.addColorStop(0.78, '#ea580c');
  logoGrad.addColorStop(1, '#92400e');

  ctx.lineWidth = 9;
  ctx.strokeStyle = '#2c0b04';
  ctx.strokeText('CHOY SLOT', centerX, topY + titleSize * 0.45);
  ctx.fillStyle = logoGrad;
  ctx.fillText('CHOY SLOT', centerX, topY + titleSize * 0.45);

  // Animated Multiplier Pill Track directly beneath title (×1 ×2 ×3 ×5 / ×10)
  const pillW = width * 0.68;
  const pillH = height * 0.044;
  const pillX = centerX - pillW / 2;
  const pillY = topY + titleSize * 0.96;

  const pillGrad = ctx.createLinearGradient(pillX, pillY, pillX, pillY + pillH);
  pillGrad.addColorStop(0, '#fde68a');
  pillGrad.addColorStop(0.55, '#d97706');
  pillGrad.addColorStop(1, '#92400e');
  ctx.fillStyle = pillGrad;
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#fef08a';
  ctx.stroke();

  const multLabels = sceneIdx === 2 ? ['×2', '×4', '×6', '×10'] : ['×1', '×2', '×3', '×5'];
  const activeMultIdx = Math.floor(t * 2) % 4;
  multLabels.forEach((m, idx) => {
    const mx = pillX + (pillW / 4) * idx + pillW / 8;
    const my = pillY + pillH / 2 + 1;
    const isHot = idx === activeMultIdx;
    ctx.font = `900 ${Math.round(width * (isHot ? 0.046 : 0.036))}px system-ui, sans-serif`;
    if (isHot) {
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#991b1b';
      ctx.strokeText(m, mx, my);
      ctx.fillStyle = '#fffbeb';
    } else {
      ctx.fillStyle = 'rgba(41, 18, 5, 0.78)';
    }
    ctx.fillText(m, mx, my);
  });

  // 6. Animated Scene Headline & Subheadline Card (Lower Third)
  const slideEase = Math.min(1, sceneLocal * 4.5);
  const slideYOffset = (1 - slideEase) * 26;
  const cardW = width * 0.88;
  const cardH = height * 0.27;
  const cardX = centerX - cardW / 2;
  const cardY = height * 0.655 + slideYOffset;

  ctx.save();
  ctx.globalAlpha = 0.2 + 0.8 * slideEase;

  // Translucent dark mahogany glass panel
  const panelGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
  panelGrad.addColorStop(0, 'rgba(30, 14, 9, 0.88)');
  panelGrad.addColorStop(1, 'rgba(10, 16, 28, 0.94)');
  ctx.fillStyle = panelGrad;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 22);
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
  ctx.stroke();

  // Headline
  const headSize = Math.round(width * 0.056);
  ctx.font = `900 ${headSize}px system-ui, sans-serif`;
  ctx.fillStyle = '#fef08a';
  ctx.fillText(activeScene.headline, centerX, cardY + cardH * 0.22);

  // Subline
  ctx.font = `600 ${Math.round(width * 0.030)}px system-ui, sans-serif`;
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(activeScene.subline, centerX, cardY + cardH * 0.39);

  // 3 Feature Callouts inline
  const chipCount = activeScene.chips.length;
  const chipGap = 10;
  const chipW = (cardW - 44 - chipGap * (chipCount - 1)) / chipCount;
  const chipH = height * 0.036;
  const chipY = cardY + cardH * 0.51;
  activeScene.chips.forEach((label, i) => {
    const cx = cardX + 22 + i * (chipW + chipGap);
    ctx.fillStyle = 'rgba(13, 79, 43, 0.85)';
    drawRoundedRect(ctx, cx, chipY, chipW, chipH, 10);
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
    ctx.stroke();
    ctx.font = `800 ${Math.round(width * 0.021)}px system-ui, sans-serif`;
    ctx.fillStyle = '#fef9c3';
    ctx.fillText(label, cx + chipW / 2, chipY + chipH / 2 + 1);
  });

  // Glowing CTA Strip with Referral Code
  const ctaW = cardW - 44;
  const ctaH = height * 0.052;
  const ctaX = cardX + 22;
  const ctaY = cardY + cardH * 0.72;
  const ctaGrad = ctx.createLinearGradient(ctaX, ctaY, ctaX + ctaW, ctaY);
  ctaGrad.addColorStop(0, '#f59e0b');
  ctaGrad.addColorStop(0.5, '#fde047');
  ctaGrad.addColorStop(1, '#ea580c');
  ctx.fillStyle = ctaGrad;
  drawRoundedRect(ctx, ctaX, ctaY, ctaW, ctaH, 14);
  ctx.fill();

  ctx.font = `900 ${Math.round(width * 0.031)}px system-ui, sans-serif`;
  ctx.fillStyle = '#290d03';
  ctx.fillText(
    `PLAY NOW · CODE: ${referralCode || 'CHOY2026'}`,
    centerX,
    ctaY + ctaH / 2 + 1
  );

  ctx.restore();

  // 7. Bottom Footer URL + Progress Bar
  ctx.font = `600 ${Math.round(width * 0.022)}px monospace`;
  ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
  const shortUrl = inviteUrl.replace(/^https?:\/\//i, '').slice(0, 48);
  ctx.fillText(shortUrl, centerX, height * 0.946);

  // Subtle timeline progress bar at very bottom
  const barW = width - pad * 4;
  const barX = pad * 2;
  const barY = height - pad - 10;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  drawRoundedRect(ctx, barX, barY, barW, 5, 3);
  ctx.fill();
  ctx.fillStyle = '#facc15';
  drawRoundedRect(ctx, barX, barY, barW * (t / DURATION_SEC), 5, 3);
  ctx.fill();

  ctx.restore();
}

export const ChoySlotVideoPosterAd: React.FC<ChoySlotVideoPosterAdProps> = ({
  referralCode,
  inviteUrl,
  lang,
  authToken,
}) => {
  const [aspect, setAspect] = useState<PosterAspect>('portrait_3_4');
  const [voiceId, setVoiceId] = useState<PromoVoiceId>('Fenrir');
  const [musicStyle, setMusicStyle] = useState<PromoMusicStyle>('hype_beat');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isDownloadingPng, setIsDownloadingPng] = useState<boolean>(false);
  const [copiedCaption, setCopiedCaption] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string>('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const playStartRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeAudioStopRef = useRef<(() => void) | null>(null);

  const canvasWidth = 720;
  const canvasHeight = aspect === 'reels_9_16' ? 1280 : 960;

  const captionText = useMemo(
    () => CHOY_SLOT_CAPTION[lang](referralCode || 'CHOY2026', inviteUrl),
    [lang, referralCode, inviteUrl]
  );

  // Load generated CHOY SLOT artwork once
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      bgImgRef.current = img;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          drawChoySlotFrame(ctx, canvas.width, canvas.height, img, currentTime, lang, referralCode, inviteUrl);
        }
      }
    };
    img.src = choySlotPosterBg;
  }, [currentTime, inviteUrl, lang, referralCode]);

  // Repaint whenever props or scrubbed time change while paused
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawChoySlotFrame(ctx, canvas.width, canvas.height, bgImgRef.current, currentTime, lang, referralCode, inviteUrl);
  }, [aspect, currentTime, lang, referralCode, inviteUrl]);

  const stopAudio = useCallback(() => {
    if (activeAudioStopRef.current) {
      activeAudioStopRef.current();
      activeAudioStopRef.current = null;
    }
    stopBrowserSpeech();
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  }, []);

  const stopPlayback = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    stopAudio();
    setIsPlaying(false);
  }, [stopAudio]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      stopAudio();
    };
  }, [stopAudio]);

  const startLiveAudio = useCallback(
    async (destination?: MediaStreamAudioDestinationNode, providedCtx?: AudioContext) => {
      if (isMuted && !destination) return;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = providedCtx || new AudioCtx();
      if (!providedCtx) audioCtxRef.current = ctx;
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }

      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.92;
      masterGain.connect(ctx.destination);
      if (destination) masterGain.connect(destination);

      if (musicStyle !== 'none') {
        schedulePromoMusicTrack(ctx, masterGain, ctx.currentTime + 0.05, DURATION_SEC, musicStyle, 0.26);
      }

      // Fetch AI voiceover WAV (or fallback to browser speech during live preview)
      const voiceRes = await fetchPromoVoiceoverWav({
        text: CHOY_SLOT_VOICEOVER[lang],
        voiceName: voiceId,
        style: 'Energetic, exciting commercial announcer for a mobile poker slot game',
        authToken,
      });

      if (voiceRes.wavBuffer) {
        try {
          const decoded = await ctx.decodeAudioData(voiceRes.wavBuffer.slice(0));
          const src = ctx.createBufferSource();
          src.buffer = decoded;
          const vGain = ctx.createGain();
          vGain.gain.value = 1.0;
          src.connect(vGain);
          vGain.connect(masterGain);
          src.start(ctx.currentTime + 0.15);
          activeAudioStopRef.current = () => {
            try {
              src.stop();
            } catch {
              // already stopped
            }
          };
          return;
        } catch {
          // fallback below
        }
      }

      if (!destination) {
        speakBrowserAdFallback(CHOY_SLOT_VOICEOVER[lang]);
      }
    },
    [authToken, isMuted, lang, musicStyle, voiceId]
  );

  const handleTogglePlay = async () => {
    if (isPlaying) {
      stopPlayback();
      return;
    }

    setFeedback('');
    setIsPlaying(true);
    const startOffset = currentTime >= DURATION_SEC - 0.2 ? 0 : currentTime;
    playStartRef.current = performance.now() - startOffset * 1000;

    void startLiveAudio();

    const tick = (now: number) => {
      const elapsed = (now - playStartRef.current) / 1000;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          drawChoySlotFrame(
            ctx,
            canvas.width,
            canvas.height,
            bgImgRef.current,
            Math.min(DURATION_SEC, elapsed),
            lang,
            referralCode,
            inviteUrl
          );
        }
      }
      if (elapsed >= DURATION_SEC) {
        setCurrentTime(0);
        stopPlayback();
        return;
      }
      setCurrentTime(elapsed);
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const handleDownloadVideo = async () => {
    if (isRecording) return;
    stopPlayback();

    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') {
      setFeedback('Video export is not supported in this browser. Download the PNG poster instead.');
      return;
    }

    setIsRecording(true);
    setFeedback('Rendering 16-second CHOY SLOT Video Poster with audio...');

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const audioDest = ctx.createMediaStreamDestination();
      await startLiveAudio(audioDest, ctx);

      const videoStream = canvas.captureStream(30);
      const combined = new MediaStream([
        ...videoStream.getVideoTracks(),
        ...audioDest.stream.getAudioTracks(),
      ]);

      const mimeType = MediaRecorder.isTypeSupported('video/mp4;codecs=avc1')
        ? 'video/mp4;codecs=avc1'
        : MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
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
          const c2d = canvas.getContext('2d');
          if (c2d) {
            drawChoySlotFrame(
              c2d,
              canvas.width,
              canvas.height,
              bgImgRef.current,
              Math.min(DURATION_SEC, elapsed),
              lang,
              referralCode,
              inviteUrl
            );
          }
          setCurrentTime(Math.min(DURATION_SEC, elapsed));
          if (elapsed >= DURATION_SEC) {
            resolve();
            return;
          }
          rafRef.current = requestAnimationFrame(renderLoop);
        };
        rafRef.current = requestAnimationFrame(renderLoop);
      });

      recorder.stop();
      const blob = await recordingDone;
      stopAudio();

      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `choy-slot-video-poster-${aspect}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      setFeedback(`Downloaded 16s CHOY SLOT Video Poster (.${ext.toUpperCase()}) with audio!`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to export video poster.');
    } finally {
      setIsRecording(false);
      setCurrentTime(0);
    }
  };

  const handleDownloadPosterPng = () => {
    setIsDownloadingPng(true);
    try {
      const offscreen = document.createElement('canvas');
      offscreen.width = 1200;
      offscreen.height = aspect === 'reels_9_16' ? 2133 : 1600;
      const ctx = offscreen.getContext('2d');
      if (ctx) {
        drawChoySlotFrame(
          ctx,
          offscreen.width,
          offscreen.height,
          bgImgRef.current,
          currentTime || 0.5,
          lang,
          referralCode,
          inviteUrl
        );
        const dataUrl = offscreen.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = dataUrl;
        a.download = `choy-slot-poster-${referralCode || 'CHOY2026'}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setFeedback('High-res CHOY SLOT Poster PNG downloaded!');
      }
    } finally {
      setIsDownloadingPng(false);
    }
  };

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(captionText);
      setCopiedCaption(true);
      setFeedback('CHOY SLOT ad caption & referral link copied!');
      window.setTimeout(() => setCopiedCaption(false), 1800);
    } catch {
      setFeedback('Could not copy automatically — select the caption text below.');
    }
  };

  const activeSceneIdx = Math.min(3, Math.floor(currentTime / 4));

  return (
    <section className="rounded-2xl border-2 border-amber-500/50 bg-gradient-to-br from-[#120d0a] via-[#0c1522] to-[#082428] text-white p-5 sm:p-6 shadow-xl space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-amber-500/25 pb-4">
        <div className="space-y-1">
          <div className="text-xs font-bold text-amber-300 flex items-center gap-2">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>ACTIVE FEATURED AD · CHOY SLOT VIDEO POSTER STUDIO</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            CHOY SLOT — Animated Video Poster Ad
          </h3>
          <p className="text-xs sm:text-sm text-amber-100/80 max-w-2xl">
            16-second animated poker-slot commercial poster with synchronized AI voiceover, background hype beat, and your stamped referral code — ready for Facebook, Reels, TikTok, and Messenger.
          </p>
        </div>

        {/* Aspect Ratio Switch */}
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-black/45 border border-amber-500/35 shrink-0">
          <button
            type="button"
            disabled={isRecording}
            onClick={() => setAspect('portrait_3_4')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition ${
              aspect === 'portrait_3_4'
                ? 'bg-amber-400 text-stone-950'
                : 'text-amber-100/80 hover:text-white'
            }`}
          >
            3:4 Poster
          </button>
          <button
            type="button"
            disabled={isRecording}
            onClick={() => setAspect('reels_9_16')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition ${
              aspect === 'reels_9_16'
                ? 'bg-amber-400 text-stone-950'
                : 'text-amber-100/80 hover:text-white'
            }`}
          >
            9:16 Reels
          </button>
        </div>
      </div>

      {/* Main Two-Column Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Live Video Poster Canvas Preview */}
        <div className="lg:col-span-5 flex flex-col items-center gap-3">
          <div className="relative w-full max-w-[340px] rounded-2xl overflow-hidden border-2 border-amber-400/70 shadow-[0_14px_45px_rgba(0,0,0,0.7)] bg-black">
            <canvas
              ref={canvasRef}
              width={canvasWidth}
              height={canvasHeight}
              className="w-full h-auto block"
            />
            {isRecording && (
              <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-rose-600/95 text-[11px] font-black text-white flex items-center gap-1.5 shadow">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>EXPORTING {Math.round((currentTime / DURATION_SEC) * 100)}%</span>
              </div>
            )}
          </div>

          {/* Playback & Scene Scrubber */}
          <div className="w-full max-w-[340px] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={isRecording}
                onClick={() => void handleTogglePlay()}
                className="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-500 hover:brightness-105 text-stone-950 font-black text-xs flex items-center justify-center gap-2 shadow-lg transition disabled:opacity-50"
              >
                {isPlaying ? (
                  <>
                    <Square className="w-4 h-4 fill-current" />
                    <span>Stop Preview</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Play Video Poster (16s)</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={isRecording}
                onClick={() => {
                  stopPlayback();
                  setCurrentTime(0);
                }}
                aria-label="Restart preview"
                className="w-10 h-10 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-500/35 flex items-center justify-center text-amber-200 transition"
              >
                <RotateCcw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
                className="w-10 h-10 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-500/35 flex items-center justify-center text-amber-200 transition"
              >
                {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>

            {/* 4 Scene Quick Jump Buttons */}
            <div className="grid grid-cols-4 gap-1.5">
              {['01 Hero', '02 Wilds', '03 Free 10', '04 CTA'].map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  disabled={isRecording}
                  onClick={() => {
                    stopPlayback();
                    setCurrentTime(idx * 4 + 0.5);
                  }}
                  className={`py-1.5 rounded-lg text-[10px] font-bold border transition ${
                    activeSceneIdx === idx
                      ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                      : 'bg-black/40 border-slate-700 text-slate-300 hover:border-amber-500/50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Audio Mixer, Export Actions & Ready-to-Post Caption */}
        <div className="lg:col-span-7 space-y-4">
          {/* Voiceover & Music Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="choy-slot-voice"
                className="text-xs font-bold text-amber-200 flex items-center gap-1.5"
              >
                <Mic className="w-3.5 h-3.5" />
                <span>AI Voiceover Host</span>
              </label>
              <select
                id="choy-slot-voice"
                value={voiceId}
                onChange={(e) => setVoiceId(e.target.value as PromoVoiceId)}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-black/50 border border-amber-500/40 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                {PROMO_VOICE_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id} className="bg-slate-900">
                    {v.label} — {v.role}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="choy-slot-music"
                className="text-xs font-bold text-amber-200 flex items-center gap-1.5"
              >
                <Music className="w-3.5 h-3.5" />
                <span>Background Beat</span>
              </label>
              <select
                id="choy-slot-music"
                value={musicStyle}
                onChange={(e) => setMusicStyle(e.target.value as PromoMusicStyle)}
                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-black/50 border border-amber-500/40 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                {PROMO_MUSIC_OPTIONS.map((m) => (
                  <option key={m.id} value={m.id} className="bg-slate-900">
                    {m.label} ({m.bpmLabel})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Primary Export Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isRecording}
              onClick={() => void handleDownloadVideo()}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs flex items-center justify-center gap-2 shadow-md transition disabled:opacity-50"
            >
              {isRecording ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Recording Video Poster...</span>
                </>
              ) : (
                <>
                  <Film className="w-4 h-4" />
                  <span>Download Video Poster (w/ Audio)</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isDownloadingPng || isRecording}
              onClick={handleDownloadPosterPng}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-400/60 text-amber-200 font-bold text-xs flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              {isDownloadingPng ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ImageIcon className="w-4 h-4" />
              )}
              <span>Download High-Res Poster PNG</span>
            </button>
          </div>

          {feedback && (
            <div className="px-3.5 py-2.5 rounded-xl bg-emerald-950/70 border border-emerald-400/50 text-xs text-emerald-200 flex items-center gap-2">
              <Download className="w-4 h-4 shrink-0 text-emerald-300" />
              <span>{feedback}</span>
            </div>
          )}

          {/* Voiceover Script Preview */}
          <div className="rounded-xl bg-black/40 border border-amber-500/25 p-3.5 space-y-1.5">
            <div className="text-[11px] font-bold text-amber-300">
              Voiceover Script ({lang === 'bisaya' ? 'Bisaya / Taglish' : 'English'})
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">
              &ldquo;{CHOY_SLOT_VOICEOVER[lang]}&rdquo;
            </p>
          </div>

          {/* Ready-to-Post Social Caption */}
          <div className="rounded-xl bg-black/40 border border-amber-500/25 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-amber-300">
                Facebook / Reels / TikTok Post Caption
              </span>
              <button
                type="button"
                onClick={() => void handleCopyCaption()}
                className="px-3 py-1 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/50 text-[11px] font-bold text-amber-200 inline-flex items-center gap-1.5 transition"
              >
                {copiedCaption ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCaption ? 'Copied!' : 'Copy Caption'}</span>
              </button>
            </div>
            <pre className="whitespace-pre-wrap font-sans text-xs text-slate-200/95 leading-relaxed max-h-44 overflow-y-auto">
              {captionText}
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
};
