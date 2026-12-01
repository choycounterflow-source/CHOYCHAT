import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Film,
  Loader2,
  Mic,
  Music,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import promoAllInOneImg from '../assets/images/promo_poster_allinone_1796099796317.jpg';
import promoRewardsImg from '../assets/images/promo_poster_rewards_1796099796971.jpg';
import promoStoreImg from '../assets/images/promo_poster_store_1796099797008.jpg';
import type { PromoLanguage } from './PromoAdKitPanel';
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

export interface VideoPresetSync {
  clipMode: 'all' | 0 | 1 | 2;
  voiceName: PromoVoiceId;
  musicStyle: PromoMusicStyle;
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

interface VideoScene {
  id: string;
  step: string;
  kicker: Record<PromoLanguage, string>;
  title: Record<PromoLanguage, string>;
  subtitle: Record<PromoLanguage, string>;
  bullets: Record<PromoLanguage, string[]>;
  cta: Record<PromoLanguage, string>;
  image: string;
  accent: string;
}

const SCENES: VideoScene[] = [
  {
    id: 'scene_chat',
    step: '01',
    kicker: {
      bisaya: 'CHOY CHAT · ALL-IN-ONE COMMUNITY APP',
      english: 'CHOY CHAT · ALL-IN-ONE COMMUNITY APP',
    },
    title: {
      bisaya: 'Chat, Video Call & Pagkaon sa Usa Ka App',
      english: 'Private Chat, Local Food & Rewards in One App',
    },
    subtitle: {
      bisaya: 'Libre messaging, HD video call, local food delivery, ug protected nga privacy vault.',
      english: 'Fast messaging, HD video calls, neighborhood delivery, and verified privacy.',
    },
    bullets: {
      bisaya: ['Private Chat & HD Video Calls', 'Fresh Local Kitchens & Food Delivery'],
      english: ['Private Chat & HD Video Calls', 'Fresh Local Kitchens & Fast Delivery'],
    },
    cta: {
      bisaya: 'APIL NA KARON · LIBRE REGISTRATION',
      english: 'JOIN FREE TODAY · MOBILE & WEB READY',
    },
    image: promoAllInOneImg,
    accent: '#EA580C',
  },
  {
    id: 'scene_rewards',
    step: '02',
    kicker: {
      bisaya: 'INVITE & EARN · AUTOMATIC ACHIEVEMENT REWARDS',
      english: 'INVITE & EARN · AUTOMATIC ACHIEVEMENT REWARDS',
    },
    title: {
      bisaya: 'Invite 5 Friends = 120 Coins + 2 VIP Crowns',
      english: 'Invite 5 Friends = 120 Coins + 2 VIP Crowns',
    },
    subtitle: {
      bisaya: '1st: 20c · 2nd: 40c · 3rd: 60c · 4th: 1-Mo Starter Crown · 5th: 1-Mo Enterprise Crown.',
      english: '1st: 20c · 2nd: 40c · 3rd: 60c · 4th: 1-Mo Starter Crown · 5th: 1-Mo Enterprise Crown.',
    },
    bullets: {
      bisaya: ['Diretso sa Achievement Table', 'Crown Coupons Ma-Activate Anytime'],
      english: ['Direct to Achievement Table', 'Flexible 1-Month Crown Coupons'],
    },
    cta: {
      bisaya: 'GAMITA AKONG CODE SA PAG-REGISTER',
      english: 'SIGN UP WITH MY REFERRAL CODE',
    },
    image: promoRewardsImg,
    accent: '#D97706',
  },
  {
    id: 'scene_store',
    step: '03',
    kicker: {
      bisaya: 'CHOY STORE · COINS TO REAL REWARDS',
      english: 'CHOY STORE · COINS TO REAL REWARDS',
    },
    title: {
      bisaya: 'I-Redeem ug GCash Vouchers, Load & Merch',
      english: 'Redeem Coins for Load, GCash Vouchers & Gear',
    },
    subtitle: {
      bisaya: 'Tumblers, hoodies, café boxes, mobile load, ug Admin-verified Cash-In safety.',
      english: 'Prepaid load, tumblers, hoodies, cafe treats, and Admin-verified Cash-In safety.',
    },
    bullets: {
      bisaya: ['Agent On Duty Assistance', 'Official Admin Receiving Account Only'],
      english: ['Agent On Duty Assistance', 'Official Admin Receiving Account Only'],
    },
    cta: {
      bisaya: 'MAG-SIGN UP NA UG MAG-EARN KARON',
      english: 'CREATE YOUR ACCOUNT & START EARNING',
    },
    image: promoStoreImg,
    accent: '#0D4F2B',
  },
];

function buildVideoVoiceScript(
  lang: PromoLanguage,
  referralCode: string,
  clipMode: ClipMode = 'all'
): string {
  const codeLine = referralCode
    ? ` Use code ${referralCode} when you register today!`
    : ' Create your free account today!';

  if (clipMode === 0) {
    return lang === 'english'
      ? `Meet Choy Chat — one fast app for private chat, HD video calls, neighborhood food delivery, and real Choy Store rewards.${codeLine}`
      : `Apil na sa Choy Chat! Usa ka app lang para sa libre chat, HD video call, local food delivery, ug CHOY STORE rewards.${codeLine}`;
  }

  if (clipMode === 1) {
    return lang === 'english'
      ? `Invite five friends to Choy Chat and automatically unlock 120 Choy Coins plus free one-month Starter and Enterprise VIP Crowns in your Achievement Table!${codeLine}`
      : `Pag-invite ug lima ka friends sa Choy Chat para maka-kuha ug 120 Choy Coins plus libre nga 1-Month Starter ug Enterprise VIP Crowns sa imong Achievement Table!${codeLine}`;
  }

  if (clipMode === 2) {
    return lang === 'english'
      ? `Turn your Choy Coins into real rewards at CHOY STORE — redeem GCash vouchers, mobile load, insulated tumblers, hoodies, and cafe treats anytime!${codeLine}`
      : `I-baylo imong Choy Coins sa CHOY STORE ug tinuod nga rewards sama sa GCash vouchers, mobile load, tumblers, hoodies, ug cafe boxes!${codeLine}`;
  }

  if (lang === 'english') {
    return `Welcome to Choy Chat! Private messaging, HD video calls, fresh local food delivery, and real rewards in one fast app. Invite five friends and automatically unlock 120 Choy Coins plus two free monthly VIP Crowns in your Achievement Table. Redeem coins anytime at CHOY STORE for mobile load, GCash vouchers, and exclusive gear.${codeLine}`;
  }
  return `Apil na sa Choy Chat! Usa ka app para sa libre chat, video call, pagkaon, ug rewards. Pag-invite ug lima ka friends para maka-kuha ug 120 Choy Coins plus duha ka libre nga monthly VIP Crowns sa Achievement Table, ug i-redeem sa CHOY STORE ug load, GCash voucher, ug merch.${codeLine}`;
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

function loadImgElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function getSupportedRecorderMime(): { mimeType: string; ext: 'mp4' | 'webm' } {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: '', ext: 'webm' };
  }
  const candidates: Array<{ mimeType: string; ext: 'mp4' | 'webm' }> = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
  }
  return { mimeType: '', ext: 'webm' };
}

function drawVideoFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  images: Array<HTMLImageElement | null>,
  sceneIdx: number,
  sceneProgress: number,
  lang: PromoLanguage,
  referralCode: string,
  inviteUrl: string,
  isPortrait: boolean
) {
  const scene = SCENES[sceneIdx];
  const img = images[sceneIdx];

  ctx.fillStyle = '#060C1F';
  ctx.fillRect(0, 0, width, height);

  if (img) {
    const zoom = 1 + sceneProgress * 0.08;
    const baseScale = Math.max(width / img.width, height / img.height);
    const drawW = img.width * baseScale * zoom;
    const drawH = img.height * baseScale * zoom;
    const dx = (width - drawW) / 2;
    const dy = (height - drawH) / 2 - (isPortrait ? height * 0.08 : 0);
    ctx.drawImage(img, dx, dy, drawW, drawH);
  }

  const scrim = ctx.createLinearGradient(0, 0, 0, height);
  scrim.addColorStop(0, 'rgba(6, 12, 31, 0.72)');
  scrim.addColorStop(0.38, 'rgba(6, 12, 31, 0.35)');
  scrim.addColorStop(0.7, 'rgba(6, 12, 31, 0.88)');
  scrim.addColorStop(1, '#060C1F');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, width, height);

  const padX = isPortrait ? 52 : 68;
  const contentW = width - padX * 2;

  const barY = isPortrait ? 38 : 30;
  const gap = 10;
  const barW = (contentW - gap * (SCENES.length - 1)) / SCENES.length;
  for (let i = 0; i < SCENES.length; i++) {
    const x = padX + i * (barW + gap);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(x, barY, barW, 5);
    const fillRatio = i < sceneIdx ? 1 : i === sceneIdx ? Math.min(1, Math.max(0, sceneProgress)) : 0;
    if (fillRatio > 0) {
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(x, barY, barW * fillRatio, 5);
    }
  }

  const headerY = barY + 42;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${isPortrait ? 26 : 24}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillText('CHOY CHAT', padX, headerY);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = `600 ${isPortrait ? 20 : 18}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textAlign = 'right';
  ctx.fillText(`SCENE ${scene.step} / 03`, width - padX, headerY);
  ctx.textAlign = 'left';

  const textAlpha = Math.min(1, sceneProgress * 4.5);
  ctx.save();
  ctx.globalAlpha = textAlpha;

  const baseBottomY = isPortrait ? height - 195 : height - 145;

  ctx.fillStyle = '#FCD34D';
  ctx.font = `700 ${isPortrait ? 21 : 19}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText(scene.kicker[lang], padX, baseBottomY - (isPortrait ? 260 : 190));

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${isPortrait ? 46 : 42}px "Plus Jakarta Sans", system-ui, sans-serif`;
  const hLines = wrapLines(ctx, scene.title[lang], contentW, 2);
  let yCursor = baseBottomY - (isPortrait ? 204 : 140);
  for (const l of hLines) {
    ctx.fillText(l, padX, yCursor);
    yCursor += isPortrait ? 56 : 50;
  }

  ctx.fillStyle = '#E2E8F0';
  ctx.font = `400 ${isPortrait ? 24 : 21}px "DM Sans", system-ui, sans-serif`;
  const sLines = wrapLines(ctx, scene.subtitle[lang], contentW, 2);
  yCursor += 6;
  for (const l of sLines) {
    ctx.fillText(l, padX, yCursor);
    yCursor += isPortrait ? 34 : 30;
  }

  const cardY = height - (isPortrait ? 164 : 124);
  const cardH = isPortrait ? 124 : 94;
  ctx.fillStyle = 'rgba(15, 27, 54, 0.94)';
  ctx.fillRect(padX, cardY, contentW, cardH);
  ctx.strokeStyle = scene.accent;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(padX, cardY, contentW, cardH);

  ctx.fillStyle = '#F59E0B';
  ctx.font = `700 ${isPortrait ? 19 : 17}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillText(scene.cta[lang], padX + 24, cardY + (isPortrait ? 36 : 30));

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${isPortrait ? 28 : 25}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.fillText(
    referralCode ? `REFERRAL CODE: ${referralCode}` : 'CHOY CHAT · SIGN UP FREE',
    padX + 24,
    cardY + (isPortrait ? 76 : 62)
  );

  ctx.fillStyle = '#94A3B8';
  ctx.font = `500 ${isPortrait ? 18 : 16}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  const shortUrl = inviteUrl.replace(/^https?:\/\//i, '').slice(0, 56);
  ctx.fillText(shortUrl, padX + 24, cardY + (isPortrait ? 106 : 82));

  ctx.restore();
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
  const [voiceName, setVoiceName] = useState<PromoVoiceId>('Kore');

  const [isPlaying, setIsPlaying] = useState(false);
  const [isPreparingAudio, setIsPreparingAudio] = useState(false);
  const [currentSceneIdx, setCurrentSceneIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [muted, setMuted] = useState(false);

  const [exportingAction, setExportingAction] = useState<'download' | 'share' | null>(null);
  const [exportProgress, setExportProgress] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);

  const lastVideoBlobRef = useRef<{ key: string; blob: Blob; ext: 'mp4' | 'webm' } | null>(null);
  const liveAudioCtxRef = useRef<AudioContext | null>(null);
  const liveVoiceSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const liveMusicGainRef = useRef<GainNode | null>(null);

  const effectiveCode = referralCode.trim().toUpperCase();
  const sceneDurationMs = clipMode === 'all' ? 3600 : 6000;

  const stopLiveAudio = useCallback(() => {
    stopBrowserSpeech();
    if (liveVoiceSourceRef.current) {
      try {
        liveVoiceSourceRef.current.stop();
      } catch {
        // ignore
      }
      liveVoiceSourceRef.current = null;
    }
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

  // Stop live playback cleanly when audio/language settings change
  useEffect(() => {
    if (isPlaying) {
      stopLiveAudio();
      setIsPlaying(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [musicStyle, voiceEnabled, voiceName, lang, clipMode]);

  useEffect(() => {
    if (!externalPreset) return;
    stopLiveAudio();
    setIsPlaying(false);
    setClipMode(externalPreset.clipMode);
    setVoiceEnabled(true);
    setVoiceName(externalPreset.voiceName);
    setMusicStyle(externalPreset.musicStyle);
    setCurrentSceneIdx(externalPreset.clipMode === 'all' ? 0 : externalPreset.clipMode);
    setProgress(0);
    setFeedback(
      externalPreset.clipMode === 'all'
        ? 'Loaded Full 3-Scene Reel with AI Voiceover & Background Music.'
        : `Loaded Poster 0${externalPreset.clipMode + 1} Video with ${externalPreset.voiceName} Voiceover & Background Music.`
    );
  }, [externalPreset, stopLiveAudio]);

  useEffect(() => {
    if (!isPlaying) return;
    const intervalMs = 50;
    const stepPct = (intervalMs / sceneDurationMs) * 100;

    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev + stepPct >= 100) {
          if (clipMode === 'all') {
            setCurrentSceneIdx((idx) => (idx + 1) % SCENES.length);
          } else {
            setCurrentSceneIdx(clipMode);
          }
          return 0;
        }
        return prev + stepPct;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, clipMode, sceneDurationMs]);

  const handleTogglePlay = async () => {
    if (isPlaying) {
      stopLiveAudio();
      setIsPlaying(false);
      return;
    }

    setFeedback(null);

    if (muted) {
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

      let decodedVoice: AudioBuffer | null = null;
      let usedBrowserVoiceFallback = false;

      if (voiceEnabled) {
        const script = buildVideoVoiceScript(lang, effectiveCode, clipMode);
        const { wavBuffer } = await fetchPromoVoiceoverWav({
          text: script,
          voiceName,
          style: 'Upbeat, bright commercial voiceover narrator',
          authToken,
        });
        if (wavBuffer && ctx) {
          decodedVoice = await ctx.decodeAudioData(wavBuffer.slice(0));
        } else {
          usedBrowserVoiceFallback = true;
        }
      }

      if (ctx && musicStyle !== 'none') {
        const loopSec = Math.max(18, decodedVoice ? decodedVoice.duration + 2 : 18);
        liveMusicGainRef.current = schedulePromoMusicTrack(
          ctx,
          ctx.destination,
          ctx.currentTime + 0.05,
          loopSec,
          musicStyle,
          voiceEnabled ? 0.19 : 0.32
        );
      }

      if (decodedVoice && ctx) {
        const vSrc = ctx.createBufferSource();
        vSrc.buffer = decodedVoice;
        const vGain = ctx.createGain();
        vGain.gain.value = 1.0;
        vSrc.connect(vGain);
        vGain.connect(ctx.destination);
        vSrc.start(ctx.currentTime + 0.12);
        liveVoiceSourceRef.current = vSrc;
      } else if (usedBrowserVoiceFallback) {
        speakBrowserAdFallback(buildVideoVoiceScript(lang, effectiveCode, clipMode));
      }

      setIsPlaying(true);
    } catch {
      setIsPlaying(true);
    } finally {
      setIsPreparingAudio(false);
    }
  };

  const renderPromoVideoFile = useCallback(async (): Promise<{
    blob: Blob;
    ext: 'mp4' | 'webm';
    voiceIncluded: boolean;
    voiceError?: string;
  }> => {
    const cacheKey = `${format}_${clipMode}_${lang}_${effectiveCode}_${inviteUrl}_${musicStyle}_${voiceEnabled ? voiceName : 'novoice'}`;
    if (lastVideoBlobRef.current && lastVideoBlobRef.current.key === cacheKey) {
      return {
        blob: lastVideoBlobRef.current.blob,
        ext: lastVideoBlobRef.current.ext,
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

    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const exportAudioCtx = AudioCtor ? new AudioCtor() : null;
    if (exportAudioCtx && exportAudioCtx.state === 'suspended') {
      void exportAudioCtx.resume().catch(() => {});
    }

    const [loadedImages, voiceResult] = await Promise.all([
      Promise.all(SCENES.map((s) => loadImgElement(s.image))),
      voiceEnabled && exportAudioCtx
        ? fetchPromoVoiceoverWav({
            text: buildVideoVoiceScript(lang, effectiveCode, clipMode),
            voiceName,
            style: 'upbeat, clear commercial voiceover narrator',
            authToken,
          })
        : Promise.resolve({ wavBuffer: null, error: undefined }),
    ]);

    const { mimeType, ext } = getSupportedRecorderMime();
    let decodedVoiceBuffer: AudioBuffer | null = null;
    let voiceError = voiceResult.error;

    if (voiceResult.wavBuffer && exportAudioCtx) {
      try {
        decodedVoiceBuffer = await exportAudioCtx.decodeAudioData(voiceResult.wavBuffer.slice(0));
      } catch {
        decodedVoiceBuffer = null;
        voiceError = 'Could not decode voiceover WAV for video mix.';
      }
    }

    const videoStream = canvas.captureStream(30);
    const minDurationMs = clipMode === 'all' ? 8400 : 5400;
    const totalMs = Math.max(
      minDurationMs,
      decodedVoiceBuffer ? Math.ceil(decodedVoiceBuffer.duration * 1000) + 900 : minDurationMs
    );
    const totalSec = totalMs / 1000;
    const perSceneMs = clipMode === 'all' ? totalMs / SCENES.length : totalMs;

    let activeVoiceSource: AudioBufferSourceNode | null = null;

    if (exportAudioCtx) {
      try {
        if (exportAudioCtx.state === 'suspended') {
          await exportAudioCtx.resume();
        }
        const dest = exportAudioCtx.createMediaStreamDestination();
        const startAt = exportAudioCtx.currentTime + 0.08;

        // Keep Web Audio clock reliably ticking across Chrome/Safari during MediaRecorder capture
        const clockKeeper = exportAudioCtx.createGain();
        clockKeeper.gain.value = 0;
        const silentOsc = exportAudioCtx.createOscillator();
        silentOsc.connect(clockKeeper);
        clockKeeper.connect(exportAudioCtx.destination);
        silentOsc.start(startAt);
        silentOsc.stop(startAt + totalSec + 0.1);

        if (musicStyle !== 'none') {
          schedulePromoMusicTrack(
            exportAudioCtx,
            dest,
            startAt,
            totalSec,
            musicStyle,
            decodedVoiceBuffer ? 0.13 : 0.32
          );
        } else if (!decodedVoiceBuffer) {
          const osc = exportAudioCtx.createOscillator();
          const g = exportAudioCtx.createGain();
          g.gain.value = 0.0005;
          osc.connect(g);
          g.connect(dest);
          osc.start(startAt);
          osc.stop(startAt + totalSec);
        }

        if (decodedVoiceBuffer) {
          const vSource = exportAudioCtx.createBufferSource();
          vSource.buffer = decodedVoiceBuffer;
          const vGain = exportAudioCtx.createGain();
          vGain.gain.setValueAtTime(1.25, startAt);
          vSource.connect(vGain);
          vGain.connect(dest);
          vSource.start(startAt + 0.12);
          activeVoiceSource = vSource;
        }

        dest.stream.getAudioTracks().forEach((t) => videoStream.addTrack(t));
      } catch {
        // Fallback to video-only stream if AudioContext mixing fails
      }
    }

    const chunks: BlobPart[] = [];
    const recorder = mimeType
      ? new MediaRecorder(videoStream, { mimeType, videoBitsPerSecond: 2_800_000 })
      : new MediaRecorder(videoStream);

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    const blobPromise = new Promise<Blob>((resolve, reject) => {
      recorder.onstop = () => {
        try {
          activeVoiceSource?.stop();
        } catch {
          // ignore
        }
        const finalType = mimeType || 'video/webm';
        const out = new Blob(chunks, { type: finalType });
        if (exportAudioCtx) {
          void exportAudioCtx.close().catch(() => {});
        }
        if (out.size === 0) reject(new Error('Empty video output.'));
        else resolve(out);
      };
      recorder.onerror = () => reject(new Error('Failed to encode promo video.'));
    });

    recorder.start(120);
    const startTs = performance.now();

    await new Promise<void>((resolve) => {
      const tick = () => {
        const elapsed = performance.now() - startTs;
        const pct = Math.min(100, Math.round((elapsed / totalMs) * 100));
        setExportProgress(pct);

        if (elapsed >= totalMs) {
          const finalScene = clipMode === 'all' ? SCENES.length - 1 : clipMode;
          drawVideoFrame(
            ctx,
            width,
            height,
            loadedImages,
            finalScene,
            1,
            lang,
            effectiveCode,
            inviteUrl,
            isPortrait
          );
          resolve();
          return;
        }

        const sIdx =
          clipMode === 'all'
            ? Math.min(SCENES.length - 1, Math.floor(elapsed / perSceneMs))
            : clipMode;
        const sProg =
          clipMode === 'all'
            ? (elapsed % perSceneMs) / perSceneMs
            : Math.min(1, elapsed / totalMs);
        drawVideoFrame(
          ctx,
          width,
          height,
          loadedImages,
          sIdx,
          sProg,
          lang,
          effectiveCode,
          inviteUrl,
          isPortrait
        );
        window.requestAnimationFrame(tick);
      };
      tick();
    });

    recorder.stop();
    const blob = await blobPromise;
    if (!voiceEnabled || decodedVoiceBuffer) {
      lastVideoBlobRef.current = { key: cacheKey, blob, ext };
    }
    return {
      blob,
      ext,
      voiceIncluded: Boolean(decodedVoiceBuffer),
      voiceError,
    };
  }, [format, clipMode, lang, effectiveCode, inviteUrl, musicStyle, voiceEnabled, voiceName, authToken]);

  const handleDownloadVideo = async () => {
    stopLiveAudio();
    setIsPlaying(false);
    setExportingAction('download');
    setExportProgress(0);
    setFeedback(null);
    try {
      const { blob, ext, voiceIncluded, voiceError } = await renderPromoVideoFile();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `choychat_promo_${format === '9:16' ? 'reels' : 'landscape'}_${lang}${effectiveCode ? `_${effectiveCode}` : ''}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      if (voiceEnabled && !voiceIncluded) {
        setFeedback(
          `Downloaded ${ext.toUpperCase()} with background music (${voiceError || 'AI voiceover unavailable'}).`
        );
      } else {
        setFeedback(
          `Video (${ext.toUpperCase()}) with ${musicStyle === 'none' ? 'no music' : 'background music'}${voiceIncluded ? ` + ${voiceName} voiceover` : ''} downloaded!`
        );
      }
    } catch (err: unknown) {
      setFeedback(err instanceof Error ? err.message : 'Unable to export video right now.');
    } finally {
      setExportingAction(null);
      setExportProgress(0);
    }
  };

  const handleShareVideo = async () => {
    stopLiveAudio();
    setIsPlaying(false);
    setExportingAction('share');
    setExportProgress(0);
    setFeedback(null);
    const caption = `${SCENES[1].title[lang]} — Join Choy Chat free: ${inviteUrl}${effectiveCode ? ` (Code: ${effectiveCode})` : ''}`;
    try {
      const { blob, ext, voiceIncluded, voiceError } = await renderPromoVideoFile();
      const mime = ext === 'mp4' ? 'video/mp4' : 'video/webm';
      const fileName = `choychat_promo_${effectiveCode || 'invite'}.${ext}`;
      const file = new File([blob], fileName, { type: mime });
      const audioSummary = voiceIncluded
        ? 'with voiceover + background music'
        : `with background music${voiceError ? ` (${voiceError})` : ''}`;

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'Choy Chat — Chat, Food & Rewards',
          text: caption,
          files: [file],
        });
        setFeedback(`Promo video ${audioSummary} shared successfully.`);
        return;
      }

      if (navigator.share) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        await navigator.share({
          title: 'Choy Chat — Chat, Food & Rewards',
          text: caption,
          url: inviteUrl,
        });
        setFeedback(`Video ${audioSummary} downloaded & share sheet opened.`);
        return;
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      await navigator.clipboard?.writeText(caption);
      setFeedback(`Video (${ext.toUpperCase()}) ${audioSummary} downloaded and invite caption copied!`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('abort')) {
        setFeedback(null);
      } else {
        setFeedback(msg || 'Could not share video right now.');
      }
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
    try {
      await navigator.clipboard.writeText(caption);
      setCopiedCaption(true);
      setFeedback('Video caption & invite link copied to clipboard.');
      window.setTimeout(() => setCopiedCaption(false), 2000);
    } catch {
      setFeedback('Could not copy caption.');
    }
  };

  const scene = SCENES[currentSceneIdx];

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
            <span>01. Interactive Promo Video (Music + Voiceover + Export)</span>
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Play your promo reel with background music and AI voiceover, then download or share the finished video stamped with your code.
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
        {/* Video Stage */}
        <div className="lg:col-span-7 flex justify-center bg-slate-100 dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5">
          <div
            className={`relative w-full overflow-hidden rounded-xl bg-slate-950 shadow-lg flex flex-col justify-between transition-all ${
              format === '9:16' ? 'max-w-[330px] aspect-[9/16]' : 'aspect-video'
            }`}
          >
            <img
              key={scene.id}
              src={scene.image}
              alt={scene.title[lang]}
              referrerPolicy="no-referrer"
              className={`absolute inset-0 w-full h-full object-cover transition-transform duration-[3600ms] ease-linear ${
                isPlaying ? 'scale-105' : 'scale-100'
              }`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/55 to-slate-950/60" />

            <div className="relative z-10 p-4 space-y-3">
              <div className="flex items-center gap-1.5">
                {SCENES.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Jump to scene ${idx + 1}`}
                    onClick={() => {
                      setCurrentSceneIdx(idx);
                      setProgress(0);
                    }}
                    className="h-1.5 flex-1 rounded-sm bg-white/30 overflow-hidden cursor-pointer"
                  >
                    <div
                      className="h-full bg-amber-400 transition-all duration-75"
                      style={{
                        width:
                          idx < currentSceneIdx
                            ? '100%'
                            : idx === currentSceneIdx
                            ? `${progress}%`
                            : '0%',
                      }}
                    />
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between text-[11px] font-mono text-white/90">
                <span className="font-bold tracking-wider">CHOY CHAT</span>
                <span className="tabular-nums">{scene.step} / 03</span>
              </div>
            </div>

            <div className="relative z-10 p-4 sm:p-5 space-y-2.5">
              <div className="text-[11px] font-semibold text-amber-300 truncate">
                {scene.kicker[lang]}
              </div>
              <h4
                className={`${
                  format === '9:16' ? 'text-xl' : 'text-xl sm:text-2xl'
                } font-extrabold text-white leading-tight text-balance`}
                style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif" }}
              >
                {scene.title[lang]}
              </h4>
              <p className="text-xs text-slate-200 leading-relaxed">
                {scene.subtitle[lang]}
              </p>

              <div className="mt-2 rounded-xl bg-slate-950/90 border border-white/15 px-3.5 py-2.5 space-y-0.5">
                <div className="text-[10px] font-bold text-amber-400 truncate">
                  {scene.cta[lang]}
                </div>
                <div className="text-xs sm:text-sm font-mono font-extrabold text-white truncate">
                  {effectiveCode ? `CODE: ${effectiveCode}` : 'CHOY CHAT · FREE SIGN UP'}
                </div>
                <div className="text-[10px] font-mono text-slate-400 truncate">
                  {inviteUrl.replace(/^https?:\/\//i, '')}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Music & Voice Mixer + Playback + Export */}
        <div className="lg:col-span-5 space-y-5">
          {/* Playback Controls */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Preview Playback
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
                    ? 'Loading Audio...'
                    : isPlaying
                    ? 'Pause Preview'
                    : 'Play with Audio'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  stopLiveAudio();
                  setIsPlaying(false);
                  setCurrentSceneIdx(0);
                  setProgress(0);
                }}
                aria-label="Restart Preview"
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
              )}
            </div>
          </div>

          {/* Scene / Clip Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Video Clip Mode
              </span>
              <button
                type="button"
                disabled={Boolean(exportingAction)}
                onClick={() => {
                  setClipMode('all');
                  setCurrentSceneIdx(0);
                  setProgress(0);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                  clipMode === 'all'
                    ? 'bg-[#0D4F2B] text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                All 3 Scenes Reel
              </button>
            </div>
            <div className="space-y-1.5">
              {SCENES.map((s, idx) => {
                const typedIdx = idx as 0 | 1 | 2;
                const active = clipMode === typedIdx || (clipMode === 'all' && idx === currentSceneIdx);
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={Boolean(exportingAction)}
                    onClick={() => {
                      setClipMode(typedIdx);
                      setCurrentSceneIdx(idx);
                      setProgress(0);
                    }}
                    className={`w-full text-left px-3.5 py-2 rounded-xl border transition flex items-center justify-between gap-3 ${
                      active
                        ? 'border-[#0D4F2B] dark:border-emerald-400 bg-emerald-50/60 dark:bg-emerald-950/30'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        {clipMode === typedIdx ? `Solo Poster ${s.step} Video` : `Scene ${s.step}`}
                      </div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {s.title[lang]}
                      </div>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                      {s.step}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Download & Share Video Export Actions */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Export &amp; Share Finished Video (With Audio)
            </div>

            {exportingAction && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#EA580C]" />
                    Mixing music, voiceover &amp; {format} video...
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
                <span>{exportingAction === 'download' ? 'Rendering...' : 'Download Video'}</span>
              </button>
              <button
                type="button"
                disabled={Boolean(exportingAction)}
                onClick={() => void handleShareVideo()}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-white text-xs font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap transition disabled:opacity-60"
              >
                <Share2 className="w-4 h-4" />
                <span>{exportingAction === 'share' ? 'Preparing...' : 'Share Video'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyVideoCaption()}
              className="w-full px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
            >
              {copiedCaption ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCaption ? 'Copied Video Caption + Link' : 'Copy Video Caption & Invite Link'}</span>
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
