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

interface ChoySlotVideoPosterAdProps {
  referralCode: string;
  inviteUrl: string;
  lang: PromoLanguage;
  authToken?: string | null;
}

type PosterAspect = 'portrait_3_4' | 'reels_9_16';

const SCENE_DURATION_SEC = 6;
const SCENE_COUNT = 8;
const DURATION_SEC = SCENE_DURATION_SEC * SCENE_COUNT; // 48 seconds (includes How to Log In & Install WebApp PWA ending)

const CHOY_SLOT_VOICEOVER_PARTS: Record<PromoLanguage, [string, string, string]> = {
  bisaya: [
    'Nangita ka ba ug slot game nga gamay ra ang pusta pero dako ug balos? Sulayi ang bag-ong CHOY SLOT sa Choy Chat! Sugod lang sa piso, makadula na ka sa tinuod nga Super Ace poker card reels ug 5-by-3 Vegas slot. Kada panalo, automatic mo-cascade ug mo-doble ang imong combo gikan times one hangtod times five, ug inig ma-igo ang Golden Card, mo-flip kini diretso ngadto sa Big Joker Wild para sunod-sunod ang imong daog!',
    'Ug gusto kag mas paspas nga jackpot? Kuha ug tulo ka Scatter o gamita ang Buy Bonus para sa napulo ka Free Spins nga mo-abot hangtod times ten ang multiplier! Naa pay Big Win, Super Win, Mega Win, hangtod Ultra Win nga diretso dayon ma-credit sa imong Choy Wallet.',
    'Unsaon pag-log in? Sayon ra kaayo! Ablihi ang link sa Choy Chat, pinduta ang Sign Up o Log In, isulod imong email o username ug password, dayon adto sa Games ug pinduta ang CHOY SLOT! Ug para mas paspas nga murag tinuod nga app sa imong cellphone, i-install ang Choy Chat Web App P-W-A! Sa Android Chrome, pinduta ang tulo ka tuldok sa taas dayon pili-a ang Install App o Add to Home Screen. Sa iPhone Safari, pinduta ang Share button dayon Add to Home Screen. Libre ang pag-install — log in ug spin na karon!',
  ],
  english: [
    'Looking for a slot game where even a tiny bet can turn into a massive win? Try the all-new CHOY SLOT inside Choy Chat! Starting at just one peso, you can play authentic Super Ace poker card reels and realistic five-by-three Vegas slots. Every winning match cascades automatically from one times up to five times multiplier, and when a Golden Card lands, it flips straight into a Big Joker Wild to keep the wins rolling!',
    'Want to jump straight into jackpot action? Land three Joker Scatters or tap Buy Bonus to unlock ten Free Spins where multipliers soar up to ten times! Trigger Big Win, Super Win, Mega Win, and Ultra Win payouts credited straight to your Choy Wallet.',
    'Ready to start? Logging in takes seconds! Open the Choy Chat link, tap Sign Up or Log In, enter your email or username and password, then tap Games and select CHOY SLOT! For the fastest full-screen app experience, install the Choy Chat Web App P-W-A directly on your phone. On Android Chrome, tap the top-right three-dot menu and choose Install App or Add to Home Screen. On iPhone Safari, tap the Share icon and select Add to Home Screen. Free to install — log in and spin your luck right now!',
  ],
};

const CHOY_SLOT_VOICEOVER: Record<PromoLanguage, string> = {
  bisaya: `${CHOY_SLOT_VOICEOVER_PARTS.bisaya[0]} ${CHOY_SLOT_VOICEOVER_PARTS.bisaya[1]} ${CHOY_SLOT_VOICEOVER_PARTS.bisaya[2]}`,
  english: `${CHOY_SLOT_VOICEOVER_PARTS.english[0]} ${CHOY_SLOT_VOICEOVER_PARTS.english[1]} ${CHOY_SLOT_VOICEOVER_PARTS.english[2]}`,
};

const CHOY_SLOT_CAPTION: Record<PromoLanguage, (code: string, url: string) => string> = {
  bisaya: (code, url) =>
    [
      '🎰🔥 ₱1 LANG — PWEDE NA MO-DAOG UG BIG / SUPER / MEGA / ULTRA WIN SA CHOY SLOT! 🔥🎰',
      '',
      'Ngano nga nag-balhin na ang mga players sa CHOY SLOT & CHOY ACE sa Choy Chat?',
      '✅ Gamay nga sugod: Bet ₱1 hangtod ₱200 (Choy Wallet Only)',
      '✅ Super Ace Poker Card Reels (5×4 & 5×6) + Realistic 5×3 Vegas Slot',
      '✅ Golden Card → Automatic Flip sa Big & Small Joker WILD!',
      '✅ Big Win (6×) · Super Win (12×) · Mega Win (24×) · Ultra Win (48×)!',
      '✅ 3+ Scatters = FREE SPINS + Direct Instant Credit sa Choy Wallet!',
      '',
      '🔐 UNSAON PAG-LOG IN:',
      `1️⃣ Ablihi ang link: ${url}`,
      `2️⃣ Tap Sign Up / Log In & isulod ang Referral Code: ${code}`,
      '3️⃣ Type imong Email/Username + Password → Tap GAMES → CHOY SLOT!',
      '',
      '📲 UNSAON PAG-INSTALL SA WEBAPP (PWA) SA CELLPHONE:',
      '🤖 Android (Chrome): Tap ⋮ (top-right) → Tap "Install App" o "Add to Home Screen"',
      '🍎 iPhone (Safari): Tap Share (⬆) → Scroll & tap "Add to Home Screen" → Tap Add',
      '',
      '⚠️ 18+ Only. Play Responsibly.',
      '#ChoySlot #ChoyAce #ChoyChat #InstallPWA #InstantPayout',
    ].join('\n'),
  english: (code, url) =>
    [
      '🎰🔥 START WITH JUST ₱1 — TRIGGER BIG, SUPER, MEGA & ULTRA WINS ON CHOY SLOT! 🔥🎰',
      '',
      'Why players love CHOY SLOT & CHOY ACE inside Choy Chat:',
      '✅ Bet ₱1 to ₱200 using Choy Wallet with instant auto-payouts',
      '✅ Super Ace Poker Card Reels (5×4 & 5×6) + Realistic 5×3 Vegas Slot',
      '✅ Golden Cards automatically flip into Big & Small Joker WILDs',
      '✅ Big Win (6×) · Super Win (12×) · Mega Win (24×) · Ultra Win (48×)!',
      '✅ 3+ Scatters unlock Free Spins + Fair 96.5% RNG!',
      '',
      '🔐 HOW TO LOG IN:',
      `1️⃣ Open the link: ${url}`,
      `2️⃣ Tap Sign Up / Log In & enter Referral Code: ${code}`,
      '3️⃣ Enter Email/Username + Password → Tap GAMES → CHOY SLOT!',
      '',
      '📲 HOW TO INSTALL THE WEBAPP (PWA) ON YOUR PHONE:',
      '🤖 Android (Chrome): Tap ⋮ menu (top-right) → Tap "Install App" or "Add to Home Screen"',
      '🍎 iPhone (Safari): Tap Share (⬆) → Tap "Add to Home Screen" → Tap Add',
      '',
      '⚠️ 18+ Only. Play Responsibly.',
      '#ChoySlot #ChoyAce #ChoyChat #WebAppPWA #OnlineArcade',
    ].join('\n'),
};

interface SceneCopy {
  tag: string;
  headline: string;
  subline: string;
  chips: string[];
  badgeLabel: string;
}

function getScenes(lang: PromoLanguage): SceneCopy[] {
  if (lang === 'bisaya') {
    return [
      {
        tag: 'WHY PLAYERS LOVE CHOY SLOT · 18+',
        headline: '₱1 LANG — DAKO UG BALOS!',
        subline: 'Start Small, Win Big sa CHOY ACE & 5×3 Vegas Slot',
        chips: ['₱1 MIN BET', 'LIBRE SIGN-UP', 'INSTANT PAYOUT'],
        badgeLabel: '01 Hook',
      },
      {
        tag: 'TINUOD NGA SUPER ACE ACTION',
        headline: 'AUTO CASCADE · UP TO ×5!',
        subline: 'Kada Panalo Automatic Mo-Cascade & Mo-Doble ang Multiplier',
        chips: ['×1 → ×2 → ×3 → ×5', '5×4 & 5×6 GRID', '1,024 WAYS'],
        badgeLabel: '02 Reels',
      },
      {
        tag: 'PABORITO SA MGA PLAYERS',
        headline: 'GOLDEN CARD → JOKER WILD!',
        subline: 'Automatic Wild Flip & Extra Clones Para Tuloy-Tuloy ang Daog',
        chips: ['BIG JOKER WILD', 'SMALL JOKER WILD', 'CHAIN WINS'],
        badgeLabel: '03 Wilds',
      },
      {
        tag: 'BIG JACKPOT BONUS ROUND',
        headline: '10 FREE SPINS · UP TO ×10!',
        subline: '3+ Joker Scatters o Direct BUY BONUS — Instant Jackpot Mode',
        chips: ['×2 → ×4 → ×6 → ×10', 'BUY BONUS RUBY', 'FREE CARDS'],
        badgeLabel: '04 Free 10',
      },
      {
        tag: 'BIG · SUPER · MEGA · ULTRA WIN',
        headline: 'FAIR 96.5% RNG · FAST PAY!',
        subline: '₱6 Big · ₱12 Super · ₱24 Mega · ₱48 Ultra Diretso sa Choy Wallet',
        chips: ['CHOY WALLET ₱', 'FULL SCREEN', 'VOICE WIN ALERT'],
        badgeLabel: '05 Wins',
      },
      {
        tag: 'LIBOAN NA ANG NALINGAW',
        headline: 'LIBRE SIGN-UP · SPIN NA!',
        subline: 'Walay Hidden Fees · Gamita ang Code & Sulayi Imong Swerte!',
        chips: ['100% FREE JOIN', 'COINS CONVERTER', '18+ RESPONSIBLE'],
        badgeLabel: '06 Join CTA',
      },
      {
        tag: 'STEP-BY-STEP GUIDE · PART 1',
        headline: 'UNSAON PAG-LOG IN?',
        subline: '1. Open Link  →  2. Email & Password  →  3. Tap GAMES → CHOY SLOT',
        chips: ['1. TAP LOG IN', '2. ENTER ACCOUNT', '3. PLAY CHOY SLOT'],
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
      tag: 'WHY PLAYERS LOVE CHOY SLOT · 18+',
      headline: 'BET ₱1 — WIN BIG TODAY!',
      subline: 'Start Small, Win Big on CHOY ACE & 5×3 Vegas Slots',
      chips: ['₱1 MIN BET', 'FREE SIGN-UP', 'INSTANT PAYOUT'],
      badgeLabel: '01 Hook',
    },
    {
      tag: 'AUTHENTIC SUPER ACE ACTION',
      headline: 'AUTO CASCADE · UP TO ×5!',
      subline: 'Every Winning Match Breaks & Multiplies Automatically',
      chips: ['×1 → ×2 → ×3 → ×5', '5×4 & 5×6 GRID', '1,024 WAYS'],
      badgeLabel: '02 Reels',
    },
    {
      tag: 'PLAYER FAVORITE FEATURE',
      headline: 'GOLDEN CARD → JOKER WILD!',
      subline: 'Instant Wild Flips & Extra Clones Keep Your Streak Alive',
      chips: ['BIG JOKER WILD', 'SMALL JOKER WILD', 'CHAIN WINS'],
      badgeLabel: '03 Wilds',
    },
    {
      tag: 'BIG JACKPOT BONUS ROUND',
      headline: '10 FREE SPINS · UP TO ×10!',
      subline: '3+ Joker Scatters or Direct BUY BONUS — Instant Jackpot Mode',
      chips: ['×2 → ×4 → ×6 → ×10', 'BUY BONUS RUBY', 'FREE CARDS'],
      badgeLabel: '04 Free 10',
    },
    {
      tag: 'BIG · SUPER · MEGA · ULTRA WIN',
      headline: 'FAIR 96.5% RNG · FAST PAY!',
      subline: '₱6 Big · ₱12 Super · ₱24 Mega · ₱48 Ultra Straight to Choy Wallet',
      chips: ['CHOY WALLET ₱', 'FULL SCREEN', 'VOICE WIN ALERT'],
      badgeLabel: '05 Wins',
    },
    {
      tag: 'JOIN PLAYERS WINNING NOW',
      headline: 'JOIN FREE · SPIN NOW!',
      subline: 'Zero Hidden Fees · Enter the Code & Test Your Luck Today!',
      chips: ['100% FREE JOIN', 'COINS CONVERTER', '18+ RESPONSIBLE'],
      badgeLabel: '06 Join CTA',
    },
    {
      tag: 'QUICK START GUIDE · PART 1',
      headline: 'HOW TO LOG IN TO PLAY',
      subline: '1. Open Link  →  2. Enter Email & Password  →  3. Tap GAMES → CHOY SLOT',
      chips: ['1. TAP LOG IN', '2. ENTER ACCOUNT', '3. PLAY CHOY SLOT'],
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

function drawMiniPokerCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rank: string,
  suit: string,
  color: string,
  isGold: boolean,
  isWild: boolean,
  pulse: number
) {
  ctx.save();
  if (isWild) {
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#fef08a');
    g.addColorStop(0.5, '#f59e0b');
    g.addColorStop(1, '#dc2626');
    ctx.fillStyle = g;
  } else if (isGold) {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#fffbeb');
    g.addColorStop(0.5, '#fde047');
    g.addColorStop(1, '#d97706');
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = '#f8fafc';
  }

  drawRoundedRect(ctx, x, y, w, h, 10);
  ctx.fill();

  ctx.lineWidth = isGold || isWild ? 2.5 + pulse : 1.5;
  ctx.strokeStyle = isWild ? '#fef08a' : isGold ? '#f59e0b' : '#cbd5e1';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (isWild) {
    ctx.font = `900 ${Math.round(w * 0.25)}px system-ui, sans-serif`;
    ctx.fillStyle = '#450a0a';
    ctx.fillText('JOKER', x + w / 2, y + h * 0.34);
    ctx.font = `900 ${Math.round(w * 0.27)}px system-ui, sans-serif`;
    ctx.fillStyle = '#fffbeb';
    ctx.fillText('WILD', x + w / 2, y + h * 0.68);
  } else {
    ctx.textAlign = 'left';
    ctx.font = `900 ${Math.round(w * 0.26)}px Georgia, serif`;
    ctx.fillStyle = color;
    ctx.fillText(rank, x + w * 0.14, y + h * 0.22);

    ctx.textAlign = 'center';
    ctx.font = `900 ${Math.round(w * 0.44)}px Georgia, serif`;
    ctx.fillStyle = color;
    ctx.fillText(suit, x + w / 2, y + h * 0.58);
  }
  ctx.restore();
}

function drawSceneCenterpiece(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  sceneIdx: number,
  sceneLocal: number,
  t: number
) {
  const centerX = width / 2;
  const midY = height * 0.455;

  // Scene 0 (01 Hook): High-Impact Low-Bet Big-Win Badge
  if (sceneIdx === 0) {
    const pulse = 1 + 0.035 * Math.sin(t * 5);
    ctx.save();
    ctx.translate(centerX, midY + height * 0.03);
    ctx.scale(pulse, pulse);
    const pillW = width * 0.72;
    const pillH = height * 0.092;
    const g = ctx.createLinearGradient(-pillW / 2, -pillH / 2, pillW / 2, pillH / 2);
    g.addColorStop(0, 'rgba(13, 79, 43, 0.92)');
    g.addColorStop(1, 'rgba(6, 36, 40, 0.94)');
    ctx.fillStyle = g;
    drawRoundedRect(ctx, -pillW / 2, -pillH / 2, pillW, pillH, 20);
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#fde047';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.round(width * 0.044)}px system-ui, sans-serif`;
    ctx.fillStyle = '#fde047';
    ctx.fillText('BET ₱0.50 → WIN UP TO ×10!', 0, -pillH * 0.17);
    ctx.font = `700 ${Math.round(width * 0.025)}px system-ui, sans-serif`;
    ctx.fillStyle = '#ecfdf5';
    ctx.fillText('SUPER ACE EDITION · PLAY ON MOBILE OR WEB', 0, pillH * 0.24);
    ctx.restore();
    return;
  }

  // Scene 1 (02 Reels): Live animated 5-card Super Ace poker strip
  if (sceneIdx === 1) {
    const stripW = width * 0.84;
    const cardGap = 10;
    const cardW = (stripW - cardGap * 4) / 5;
    const cardH = cardW * 1.32;
    const startX = centerX - stripW / 2;
    const cards = [
      { rank: 'A', suit: '♠', color: '#0f172a', gold: false, wild: false },
      { rank: 'K', suit: '♦', color: '#b91c1c', gold: true, wild: false },
      { rank: 'Q', suit: '♥', color: '#dc2626', gold: false, wild: false },
      { rank: 'J', suit: '♣', color: '#0f172a', gold: true, wild: false },
      { rank: 'A', suit: '♠', color: '#0f172a', gold: false, wild: false },
    ];
    ctx.save();
    ctx.fillStyle = 'rgba(7, 36, 40, 0.88)';
    drawRoundedRect(ctx, startX - 14, midY - cardH / 2 - 14, stripW + 28, cardH + 28, 18);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.stroke();

    cards.forEach((c, idx) => {
      const dropBounce = Math.sin(Math.min(1, sceneLocal * 3.2 - idx * 0.12) * Math.PI * 0.5);
      const yOffset = (1 - Math.max(0, dropBounce)) * -44 + Math.sin(t * 4 + idx) * 2.5;
      const pulse = Math.abs(Math.sin(t * 5 + idx));
      drawMiniPokerCard(
        ctx,
        startX + idx * (cardW + cardGap),
        midY - cardH / 2 + yOffset,
        cardW,
        cardH,
        c.rank,
        c.suit,
        c.color,
        c.gold,
        c.wild,
        pulse
      );
    });
    ctx.restore();
    return;
  }

  // Scene 2 (03 Wilds): Golden Card flipping into Big Joker WILD spotlight
  if (sceneIdx === 2) {
    const cardW = width * 0.24;
    const cardH = cardW * 1.35;
    const flipPhase = Math.sin(sceneLocal * Math.PI * 3);
    const scaleX = Math.max(0.08, Math.abs(flipPhase));
    const showWild = sceneLocal > 0.32;

    ctx.save();
    const glow = ctx.createRadialGradient(centerX, midY, 10, centerX, midY, width * 0.28);
    glow.addColorStop(0, 'rgba(253, 224, 71, 0.65)');
    glow.addColorStop(0.6, 'rgba(234, 88, 12, 0.25)');
    glow.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(centerX, midY, width * 0.28, 0, Math.PI * 2);
    ctx.fill();

    drawMiniPokerCard(ctx, centerX - cardW * 1.48, midY - cardH * 0.44, cardW * 0.82, cardH * 0.82, 'A', '♠', '#0f172a', true, false, 0.5);
    drawMiniPokerCard(ctx, centerX + cardW * 0.66, midY - cardH * 0.44, cardW * 0.82, cardH * 0.82, 'K', '♥', '#dc2626', true, false, 0.5);

    ctx.translate(centerX, midY);
    ctx.scale(scaleX, 1);
    drawMiniPokerCard(
      ctx,
      -cardW / 2,
      -cardH / 2,
      cardW,
      cardH,
      'A',
      '♠',
      '#0f172a',
      !showWild,
      showWild,
      1.2
    );
    ctx.restore();
    return;
  }

  // Scene 3 (04 Free 10 Spins): Ruby BUY BONUS + 10 FREE GAMES starburst
  if (sceneIdx === 3) {
    const pulse = 1 + 0.05 * Math.sin(t * 7);
    ctx.save();
    ctx.translate(centerX, midY);
    ctx.scale(pulse, pulse);

    const badgeW = width * 0.72;
    const badgeH = height * 0.148;
    const g = ctx.createLinearGradient(-badgeW / 2, -badgeH / 2, badgeW / 2, badgeH / 2);
    g.addColorStop(0, '#991b1b');
    g.addColorStop(0.5, '#dc2626');
    g.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = g;
    drawRoundedRect(ctx, -badgeW / 2, -badgeH / 2, badgeW, badgeH, 22);
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#fde047';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.round(width * 0.068)}px Impact, system-ui, sans-serif`;
    ctx.fillStyle = '#fef08a';
    ctx.fillText('10 FREE SPINS!', 0, -badgeH * 0.16);

    ctx.font = `800 ${Math.round(width * 0.030)}px system-ui, sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('×2 · ×4 · ×6 · ×10 + BUY BONUS', 0, badgeH * 0.24);
    ctx.restore();
    return;
  }

  // Scene 4 (05 Trust & Instant Payout): Live animated PHP Payout Roll-up Counter
  if (sceneIdx === 4) {
    const winAmount = Math.round(125 + Math.min(1, sceneLocal * 1.25) * 4875);
    const boxW = width * 0.76;
    const boxH = height * 0.155;
    ctx.save();
    const g = ctx.createLinearGradient(centerX - boxW / 2, midY - boxH / 2, centerX - boxW / 2, midY + boxH / 2);
    g.addColorStop(0, 'rgba(6, 78, 59, 0.94)');
    g.addColorStop(1, 'rgba(15, 23, 42, 0.95)');
    ctx.fillStyle = g;
    drawRoundedRect(ctx, centerX - boxW / 2, midY - boxH / 2, boxW, boxH, 22);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#facc15';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.round(width * 0.030)}px system-ui, sans-serif`;
    ctx.fillStyle = '#6ee7b7';
    ctx.fillText('✓ INSTANT CHOY WALLET CREDIT · FAIR 96.5% RNG', centerX, midY - boxH * 0.25);

    ctx.font = `900 ${Math.round(width * 0.088)}px Impact, system-ui, sans-serif`;
    ctx.fillStyle = '#fde047';
    ctx.fillText(`+₱${winAmount.toLocaleString()}.00`, centerX, midY + boxH * 0.18);
    ctx.restore();
    return;
  }

  // Scene 5 (06 Join CTA): Zero-Friction Free Sign-Up Trust Seal
  if (sceneIdx === 5) {
    const pulse = 1 + 0.04 * Math.sin(t * 6);
    ctx.save();
    ctx.translate(centerX, midY);
    ctx.scale(pulse, pulse);
    const boxW = width * 0.74;
    const boxH = height * 0.135;
    const g = ctx.createLinearGradient(-boxW / 2, -boxH / 2, boxW / 2, boxH / 2);
    g.addColorStop(0, 'rgba(245, 158, 11, 0.95)');
    g.addColorStop(0.5, 'rgba(250, 204, 21, 0.97)');
    g.addColorStop(1, 'rgba(234, 88, 12, 0.95)');
    ctx.fillStyle = g;
    drawRoundedRect(ctx, -boxW / 2, -boxH / 2, boxW, boxH, 22);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fffbeb';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.round(width * 0.056)}px Impact, system-ui, sans-serif`;
    ctx.fillStyle = '#290d03';
    ctx.fillText('100% FREE SIGN-UP!', 0, -boxH * 0.16);
    ctx.font = `800 ${Math.round(width * 0.028)}px system-ui, sans-serif`;
    ctx.fillStyle = '#431407';
    ctx.fillText('TAP LINK · ENTER CODE · SPIN IN SECONDS', 0, boxH * 0.24);
    ctx.restore();
    return;
  }

  // Scene 6 (07 How to Log In): Animated Step-by-Step Login Guide Card
  if (sceneIdx === 6) {
    const boxW = width * 0.84;
    const boxH = height * 0.245;
    const bx = centerX - boxW / 2;
    const by = midY - boxH / 2;
    const activeStep = Math.min(2, Math.floor(sceneLocal * 3));

    ctx.save();
    const g = ctx.createLinearGradient(bx, by, bx, by + boxH);
    g.addColorStop(0, 'rgba(15, 23, 42, 0.96)');
    g.addColorStop(1, 'rgba(6, 36, 40, 0.96)');
    ctx.fillStyle = g;
    drawRoundedRect(ctx, bx, by, boxW, boxH, 22);
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.round(width * 0.031)}px system-ui, sans-serif`;
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText('HOW TO LOG IN TO CHOY CHAT', centerX, by + boxH * 0.14);

    const steps = [
      { num: '1', text: 'Open Choy Chat Link & Tap LOG IN / SIGN UP' },
      { num: '2', text: 'Enter Email / Username + Password' },
      { num: '3', text: 'Tap GAMES → CHOY SLOT → Spin Full Screen!' },
    ];

    const rowH = boxH * 0.23;
    const startRowY = by + boxH * 0.25;
    steps.forEach((st, idx) => {
      const ry = startRowY + idx * (rowH + 7);
      const isLit = idx <= activeStep;
      ctx.fillStyle = isLit ? 'rgba(16, 185, 129, 0.24)' : 'rgba(30, 41, 59, 0.72)';
      drawRoundedRect(ctx, bx + 18, ry, boxW - 36, rowH, 12);
      ctx.fill();
      ctx.lineWidth = isLit ? 2 : 1;
      ctx.strokeStyle = isLit ? '#34d399' : 'rgba(148, 163, 184, 0.35)';
      ctx.stroke();

      // Step circle
      const cx = bx + 42;
      const cy = ry + rowH / 2;
      ctx.fillStyle = isLit ? '#facc15' : '#334155';
      ctx.beginPath();
      ctx.arc(cx, cy, rowH * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `900 ${Math.round(width * 0.025)}px system-ui, sans-serif`;
      ctx.fillStyle = isLit ? '#1c0a00' : '#cbd5e1';
      ctx.textAlign = 'center';
      ctx.fillText(st.num, cx, cy + 1);

      // Step text
      ctx.textAlign = 'left';
      ctx.font = `800 ${Math.round(width * 0.0245)}px system-ui, sans-serif`;
      ctx.fillStyle = isLit ? '#ffffff' : '#94a3b8';
      ctx.fillText(st.text, cx + rowH * 0.52, cy + 1);
    });
    ctx.restore();
    return;
  }

  // Scene 7 (08 How to Install WebApp PWA): Side-by-side Android & iPhone PWA Install Guide
  if (sceneIdx === 7) {
    const boxW = width * 0.86;
    const boxH = height * 0.255;
    const bx = centerX - boxW / 2;
    const by = midY - boxH / 2;
    const pulse = 1 + 0.045 * Math.sin(t * 6.5);

    ctx.save();
    const g = ctx.createLinearGradient(bx, by, bx, by + boxH);
    g.addColorStop(0, 'rgba(17, 24, 39, 0.96)');
    g.addColorStop(1, 'rgba(6, 78, 59, 0.95)');
    ctx.fillStyle = g;
    drawRoundedRect(ctx, bx, by, boxW, boxH, 22);
    ctx.fill();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = '#facc15';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.round(width * 0.031)}px system-ui, sans-serif`;
    ctx.fillStyle = '#fde047';
    ctx.fillText('INSTALL CHOY CHAT WEBAPP (PWA)', centerX, by + boxH * 0.13);

    const colGap = 14;
    const colW = (boxW - 36 - colGap) / 2;
    const colY = by + boxH * 0.24;
    const colH = boxH * 0.50;

    // Left panel: Android Chrome
    const ax = bx + 18;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    drawRoundedRect(ctx, ax, colY, colW, colH, 14);
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#34d399';
    ctx.stroke();

    ctx.font = `900 ${Math.round(width * 0.025)}px system-ui, sans-serif`;
    ctx.fillStyle = '#6ee7b7';
    ctx.fillText('ANDROID (CHROME)', ax + colW / 2, colY + colH * 0.22);
    ctx.font = `700 ${Math.round(width * 0.021)}px system-ui, sans-serif`;
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('1. Tap ⋮ Top-Right Menu', ax + colW / 2, colY + colH * 0.52);
    ctx.fillStyle = '#fde047';
    ctx.fillText('2. Tap "Install App"', ax + colW / 2, colY + colH * 0.78);

    // Right panel: iPhone Safari
    const ix = ax + colW + colGap;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    drawRoundedRect(ctx, ix, colY, colW, colH, 14);
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#38bdf8';
    ctx.stroke();

    ctx.font = `900 ${Math.round(width * 0.025)}px system-ui, sans-serif`;
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText('IPHONE (SAFARI)', ix + colW / 2, colY + colH * 0.22);
    ctx.font = `700 ${Math.round(width * 0.021)}px system-ui, sans-serif`;
    ctx.fillStyle = '#f8fafc';
    ctx.fillText('1. Tap Share Icon (⬆)', ix + colW / 2, colY + colH * 0.52);
    ctx.fillStyle = '#fde047';
    ctx.fillText('2. "Add to Home Screen"', ix + colW / 2, colY + colH * 0.78);

    // Bottom pulsing Home Screen App Badge
    ctx.save();
    ctx.translate(centerX, by + boxH * 0.865);
    ctx.scale(pulse, pulse);
    const badgeW = boxW * 0.74;
    const badgeH = boxH * 0.165;
    ctx.fillStyle = '#facc15';
    drawRoundedRect(ctx, -badgeW / 2, -badgeH / 2, badgeW, badgeH, 12);
    ctx.fill();
    ctx.font = `900 ${Math.round(width * 0.024)}px system-ui, sans-serif`;
    ctx.fillStyle = '#1c0a00';
    ctx.fillText('✓ INSTANT FULL-SCREEN APP ICON · ZERO APP STORE!', 0, 1);
    ctx.restore();

    ctx.restore();
  }
}

function drawChoySlotFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  bgImg: HTMLImageElement | null,
  elapsedSec: number,
  totalDurationSec: number,
  lang: PromoLanguage,
  referralCode: string,
  inviteUrl: string
) {
  const safeTotal = Math.max(DURATION_SEC, totalDurationSec || DURATION_SEC);
  const t = ((elapsedSec % safeTotal) + safeTotal) % safeTotal;
  const sceneLen = safeTotal / SCENE_COUNT;
  const sceneIdx = Math.min(SCENE_COUNT - 1, Math.floor(t / sceneLen));
  const sceneLocal = (t % sceneLen) / sceneLen;
  const scenes = getScenes(lang);
  const activeScene = scenes[sceneIdx];

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // 1. Background artwork with subtle Ken Burns zoom & drift
  ctx.fillStyle = '#070b18';
  ctx.fillRect(0, 0, width, height);

  if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
    const zoom = 1.04 + 0.06 * Math.sin((t / safeTotal) * Math.PI * 2);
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
    const offsetX = (width - drawW) / 2 + Math.sin(t * 0.55) * 10;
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
  for (let i = 0; i < 16; i += 1) {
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

  // Animated Multiplier Pill Track directly beneath title (×1 ×2 ×3 ×5 / ×2 ×4 ×6 ×10)
  const pillW = width * 0.68;
  const pillH = height * 0.044;
  const pillX = centerX - pillW / 2;
  const pillY = topY + titleSize * 0.96;

  const isFreeGameScene = sceneIdx === 3 || sceneIdx === 4;
  const pillGrad = ctx.createLinearGradient(pillX, pillY, pillX, pillY + pillH);
  if (isFreeGameScene) {
    pillGrad.addColorStop(0, '#fca5a5');
    pillGrad.addColorStop(0.5, '#dc2626');
    pillGrad.addColorStop(1, '#7f1d1d');
  } else {
    pillGrad.addColorStop(0, '#fde68a');
    pillGrad.addColorStop(0.55, '#d97706');
    pillGrad.addColorStop(1, '#92400e');
  }
  ctx.fillStyle = pillGrad;
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, pillH / 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#fef08a';
  ctx.stroke();

  const multLabels = isFreeGameScene ? ['×2', '×4', '×6', '×10'] : ['×1', '×2', '×3', '×5'];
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
      ctx.fillStyle = isFreeGameScene ? 'rgba(255, 241, 242, 0.85)' : 'rgba(41, 18, 5, 0.78)';
    }
    ctx.fillText(m, mx, my);
  });

  // 5.5 Dynamic Scene Centerpiece Overlay
  drawSceneCenterpiece(ctx, width, height, sceneIdx, sceneLocal, t);

  // 6. Animated Scene Headline & Subheadline Card (Lower Third)
  const slideEase = Math.min(1, sceneLocal * 5.0);
  const slideYOffset = (1 - slideEase) * 26;
  const cardW = width * 0.88;
  const cardH = height * 0.27;
  const cardX = centerX - cardW / 2;
  const cardY = height * 0.655 + slideYOffset;

  ctx.save();
  ctx.globalAlpha = 0.2 + 0.8 * slideEase;

  const panelGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
  panelGrad.addColorStop(0, 'rgba(30, 14, 9, 0.91)');
  panelGrad.addColorStop(1, 'rgba(10, 16, 28, 0.96)');
  ctx.fillStyle = panelGrad;
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 22);
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.75)';
  ctx.stroke();

  const headSize = Math.round(width * 0.054);
  ctx.font = `900 ${headSize}px system-ui, sans-serif`;
  ctx.fillStyle = '#fef08a';
  ctx.fillText(activeScene.headline, centerX, cardY + cardH * 0.22);

  ctx.font = `600 ${Math.round(width * 0.0285)}px system-ui, sans-serif`;
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(activeScene.subline, centerX, cardY + cardH * 0.39);

  const chipCount = activeScene.chips.length;
  const chipGap = 10;
  const chipW = (cardW - 44 - chipGap * (chipCount - 1)) / chipCount;
  const chipH = height * 0.036;
  const chipY = cardY + cardH * 0.51;
  activeScene.chips.forEach((label, i) => {
    const cx = cardX + 22 + i * (chipW + chipGap);
    ctx.fillStyle = 'rgba(13, 79, 43, 0.88)';
    drawRoundedRect(ctx, cx, chipY, chipW, chipH, 10);
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.58)';
    ctx.stroke();
    ctx.font = `800 ${Math.round(width * 0.021)}px system-ui, sans-serif`;
    ctx.fillStyle = '#fef9c3';
    ctx.fillText(label, cx + chipW / 2, chipY + chipH / 2 + 1);
  });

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

  ctx.font = `900 ${Math.round(width * 0.030)}px system-ui, sans-serif`;
  ctx.fillStyle = '#290d03';
  ctx.fillText(
    `JOIN FREE & PLAY · CODE: ${referralCode || 'CHOY2026'}`,
    centerX,
    ctaY + ctaH / 2 + 1
  );

  ctx.restore();

  // 7. Bottom Footer URL + Progress Bar
  ctx.font = `600 ${Math.round(width * 0.022)}px monospace`;
  ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
  const shortUrl = inviteUrl.replace(/^https?:\/\//i, '').slice(0, 48);
  ctx.fillText(shortUrl, centerX, height * 0.946);

  const barW = width - pad * 4;
  const barX = pad * 2;
  const barY = height - pad - 10;
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  drawRoundedRect(ctx, barX, barY, barW, 5, 3);
  ctx.fill();
  ctx.fillStyle = '#facc15';
  drawRoundedRect(ctx, barX, barY, barW * (t / safeTotal), 5, 3);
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
  const [isPreparingAudio, setIsPreparingAudio] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [displayTime, setDisplayTime] = useState<number>(0);
  const [totalDurationSec, setTotalDurationSec] = useState<number>(DURATION_SEC);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [isDownloadingPng, setIsDownloadingPng] = useState<boolean>(false);
  const [copiedCaption, setCopiedCaption] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string>('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImgRef = useRef<HTMLImageElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const playStartRef = useRef<number>(0);
  const currentTimeRef = useRef<number>(0);
  const lastUiSyncRef = useRef<number>(0);
  const isPlayingRef = useRef<boolean>(false);
  const isRecordingRef = useRef<boolean>(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeAudioStopRef = useRef<(() => void) | null>(null);
  const soundtrackCacheRef = useRef<Map<string, { mixedBuffer: AudioBuffer; voiceDetected: boolean }>>(new Map());

  const canvasWidth = 720;
  const canvasHeight = aspect === 'reels_9_16' ? 1280 : 960;

  const scenes = useMemo(() => getScenes(lang), [lang]);
  const captionText = useMemo(
    () => CHOY_SLOT_CAPTION[lang](referralCode || 'CHOY2026', inviteUrl),
    [lang, referralCode, inviteUrl]
  );

  // Load generated CHOY SLOT artwork once on mount
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      bgImgRef.current = img;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          drawChoySlotFrame(ctx, canvas.width, canvas.height, img, currentTimeRef.current, totalDurationSec, lang, referralCode, inviteUrl);
        }
      }
    };
    img.src = choySlotPosterBg;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Repaint ONLY while paused/scrubbed — never double-draw during active playback or recording!
  useEffect(() => {
    if (isPlayingRef.current || isRecordingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    drawChoySlotFrame(ctx, canvas.width, canvas.height, bgImgRef.current, displayTime, totalDurationSec, lang, referralCode, inviteUrl);
  }, [aspect, displayTime, totalDurationSec, lang, referralCode, inviteUrl]);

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
    isPlayingRef.current = false;
    stopAudio();
    setIsPlaying(false);
    setIsPreparingAudio(false);
  }, [stopAudio]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      stopAudio();
    };
  }, [stopAudio]);

  /**
   * Builds (or returns cached) a single pre-rendered stereo AudioBuffer containing
   * normalized seamless AI voiceover + ducked background beat + studio compressor.
   * Playing ONE pre-rendered AudioBuffer eliminates real-time Web Audio CPU spikes & stuttering.
   */
  const prepareMixedSoundtrack = useCallback(
    async (ctx: AudioContext): Promise<{ mixedBuffer: AudioBuffer; voiceDetected: boolean }> => {
      const cacheKey = `${lang}|${voiceId}|${musicStyle}|${ctx.sampleRate}`;
      const cached = soundtrackCacheRef.current.get(cacheKey);
      if (cached) return cached;

      const voiceRes = await fetchMultiPartPromoVoiceoverWavs({
        segments: [...CHOY_SLOT_VOICEOVER_PARTS[lang]],
        voiceName: voiceId,
        style: 'Persuasive, clear, energetic commercial narrator with smooth continuous delivery',
        authToken,
      });

      const decodedVoices: AudioBuffer[] = [];
      for (const wavBuf of voiceRes.wavBuffers) {
        try {
          const decoded = await ctx.decodeAudioData(wavBuf.slice(0));
          if (decoded.length > 0) decodedVoices.push(decoded);
        } catch {
          // skip corrupt chunk if any
        }
      }

      const rendered = await renderCommercialSoundtrackBuffer({
        voiceBuffers: decodedVoices,
        musicStyle,
        targetDurationSec: DURATION_SEC,
        targetSampleRate: ctx.sampleRate || 48000,
        gapSec: 0.24,
      });

      const result = {
        mixedBuffer: rendered.mixedBuffer,
        voiceDetected: rendered.voiceDetectedInMix,
      };
      if (soundtrackCacheRef.current.size >= 8) {
        const firstKey = soundtrackCacheRef.current.keys().next().value;
        if (firstKey) soundtrackCacheRef.current.delete(firstKey);
      }
      soundtrackCacheRef.current.set(cacheKey, result);
      return result;
    },
    [authToken, lang, musicStyle, voiceId]
  );

  const handleTogglePlay = async () => {
    if (isPlaying || isPreparingAudio) {
      stopPlayback();
      return;
    }

    setFeedback('');
    setIsPreparingAudio(true);

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }

      const { mixedBuffer, voiceDetected } = await prepareMixedSoundtrack(ctx);
      // If user clicked stop while preparing, abort cleanly
      if (audioCtxRef.current !== ctx) return;

      const runDurationSec = Math.max(DURATION_SEC, Math.ceil(mixedBuffer.duration));
      setTotalDurationSec(runDurationSec);

      const startOffset = currentTimeRef.current >= runDurationSec - 0.5 ? 0 : currentTimeRef.current;

      if (!isMuted) {
        const src = ctx.createBufferSource();
        src.buffer = mixedBuffer;
        const masterGain = ctx.createGain();
        masterGain.gain.setValueAtTime(0.95, ctx.currentTime);
        src.connect(masterGain);
        masterGain.connect(ctx.destination);
        src.start(ctx.currentTime + 0.04, Math.min(startOffset, Math.max(0, mixedBuffer.duration - 0.1)));
        activeAudioStopRef.current = () => {
          try {
            src.stop();
          } catch {
            // already stopped
          }
        };

        if (!voiceDetected) {
          speakBrowserAdFallback(CHOY_SLOT_VOICEOVER[lang]);
        }
      }

      setIsPreparingAudio(false);
      isPlayingRef.current = true;
      setIsPlaying(true);

      playStartRef.current = performance.now() - startOffset * 1000;
      lastUiSyncRef.current = 0;

      const tick = (now: number) => {
        if (!isPlayingRef.current) return;
        const elapsed = (now - playStartRef.current) / 1000;
        currentTimeRef.current = Math.min(runDurationSec, elapsed);

        const canvas = canvasRef.current;
        if (canvas) {
          const c2d = canvas.getContext('2d');
          if (c2d) {
            drawChoySlotFrame(
              c2d,
              canvas.width,
              canvas.height,
              bgImgRef.current,
              currentTimeRef.current,
              runDurationSec,
              lang,
              referralCode,
              inviteUrl
            );
          }
        }

        // Throttle React state updates to ~4Hz so the main/audio thread stays 100% glitch-free!
        if (now - lastUiSyncRef.current >= 250) {
          lastUiSyncRef.current = now;
          setDisplayTime(currentTimeRef.current);
        }

        if (elapsed >= runDurationSec) {
          currentTimeRef.current = 0;
          setDisplayTime(0);
          stopPlayback();
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    } catch {
      setIsPreparingAudio(false);
      setFeedback('Could not start preview audio right now. Please tap Play again.');
    }
  };

  const handleDownloadVideo = async () => {
    if (isRecording) return;
    stopPlayback();

    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined') {
      setFeedback('Video export is not supported in this browser. Download the PNG poster instead.');
      return;
    }

    isRecordingRef.current = true;
    setIsRecording(true);
    setFeedback('Mixing smooth studio voiceover + background beat...');

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      if (ctx.state === 'suspended') {
        await ctx.resume().catch(() => {});
      }

      const { mixedBuffer } = await prepareMixedSoundtrack(ctx);
      const exportDurationSec = Math.max(DURATION_SEC, Math.ceil(mixedBuffer.duration));
      setTotalDurationSec(exportDurationSec);
      setFeedback(`Exporting ${exportDurationSec}-second CHOY SLOT Video Poster with smooth audio...`);

      const audioDest = ctx.createMediaStreamDestination();
      const src = ctx.createBufferSource();
      src.buffer = mixedBuffer;
      const gain = ctx.createGain();
      gain.gain.value = 0.96;
      src.connect(gain);
      gain.connect(audioDest);
      src.start(ctx.currentTime + 0.05);
      activeAudioStopRef.current = () => {
        try {
          src.stop();
        } catch {
          // already stopped
        }
      };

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
      let lastProgressSync = 0;

      await new Promise<void>((resolve) => {
        const renderLoop = (now: number) => {
          const elapsed = (now - recStart) / 1000;
          const clamped = Math.min(exportDurationSec, elapsed);
          currentTimeRef.current = clamped;
          const c2d = canvas.getContext('2d');
          if (c2d) {
            drawChoySlotFrame(
              c2d,
              canvas.width,
              canvas.height,
              bgImgRef.current,
              clamped,
              exportDurationSec,
              lang,
              referralCode,
              inviteUrl
            );
          }
          if (now - lastProgressSync >= 250) {
            lastProgressSync = now;
            setDisplayTime(clamped);
          }
          if (elapsed >= exportDurationSec) {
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
      a.download = `choy-slot-video-poster-${exportDurationSec}s-${aspect}.${ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      setFeedback(`Downloaded ${exportDurationSec}s CHOY SLOT Video Poster (.${ext.toUpperCase()}) with smooth studio audio!`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to export video poster.');
    } finally {
      isRecordingRef.current = false;
      setIsRecording(false);
      currentTimeRef.current = 0;
      setDisplayTime(0);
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
          currentTimeRef.current || 0.5,
          totalDurationSec,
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

  const sceneLen = totalDurationSec / SCENE_COUNT;
  const activeSceneIdx = Math.min(SCENE_COUNT - 1, Math.floor(displayTime / sceneLen));
  const formattedTime = `00:${String(Math.floor(displayTime)).padStart(2, '0')} / 00:${String(Math.round(totalDurationSec)).padStart(2, '0')}`;

  return (
    <section className="rounded-2xl border-2 border-amber-500/50 bg-gradient-to-br from-[#120d0a] via-[#0c1522] to-[#082428] text-white p-5 sm:p-6 shadow-xl space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-amber-500/25 pb-4">
        <div className="space-y-1">
          <div className="text-xs font-bold text-amber-300 flex items-center gap-2">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>ACTIVE FEATURED AD · CHOY SLOT PLAYER-CONVERSION STUDIO · {Math.round(totalDurationSec)}S</span>
          </div>
          <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white">
            CHOY SLOT — Persuasive Video Poster Ad ({Math.round(totalDurationSec)}s)
          </h3>
          <p className="text-xs sm:text-sm text-amber-100/80 max-w-2xl">
            Complete 8-scene player-conversion ad: ₱1 entry hook, live Super Ace &amp; 5×3 slot action, Golden Card Wilds, 10 Free Spins, Big/Super/Mega/Ultra Win payouts, plus step-by-step How to Log In &amp; How to Install WebApp (PWA) ending!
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
            <div className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-black/75 border border-amber-400/40 text-[10px] font-mono font-bold text-amber-200 tabular-nums">
              {formattedTime}
            </div>
            {isPreparingAudio && (
              <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2 text-center px-4">
                <Loader2 className="w-7 h-7 animate-spin text-amber-400" />
                <span className="text-xs font-bold text-amber-100">Preparing smooth studio voiceover...</span>
              </div>
            )}
            {isRecording && (
              <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-rose-600/95 text-[11px] font-black text-white flex items-center gap-1.5 shadow">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>EXPORTING {Math.round((displayTime / totalDurationSec) * 100)}%</span>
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
                {isPreparingAudio ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Loading Voice...</span>
                  </>
                ) : isPlaying ? (
                  <>
                    <Square className="w-4 h-4 fill-current" />
                    <span>Stop ({formattedTime})</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>Play Smooth Video ({Math.round(totalDurationSec)}s)</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={isRecording}
                onClick={() => {
                  stopPlayback();
                  currentTimeRef.current = 0;
                  setDisplayTime(0);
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

            {/* 8 Scene Quick Jump Buttons (includes 07 Login & 08 PWA App) */}
            <div className="grid grid-cols-4 gap-1.5">
              {scenes.map((scene, idx) => (
                <button
                  key={scene.badgeLabel}
                  type="button"
                  disabled={isRecording}
                  onClick={() => {
                    stopPlayback();
                    const jumpSec = Math.round(idx * sceneLen + 1.2);
                    currentTimeRef.current = jumpSec;
                    setDisplayTime(jumpSec);
                  }}
                  className={`py-1.5 px-1.5 rounded-lg text-[10px] font-bold border whitespace-nowrap truncate transition ${
                    activeSceneIdx === idx
                      ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                      : 'bg-black/40 border-slate-700 text-slate-300 hover:border-amber-500/50'
                  }`}
                >
                  {scene.badgeLabel}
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
                  <span>Recording {Math.round(totalDurationSec)}s Video...</span>
                </>
              ) : (
                <>
                  <Film className="w-4 h-4" />
                  <span>Download {Math.round(totalDurationSec)}s Video (w/ Audio)</span>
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
              Persuasive {Math.round(totalDurationSec)}s Voiceover Script ({lang === 'bisaya' ? 'Bisaya / Taglish' : 'English'})
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">
              &ldquo;{CHOY_SLOT_VOICEOVER[lang]}&rdquo;
            </p>
          </div>

          {/* Ready-to-Post Social Caption */}
          <div className="rounded-xl bg-black/40 border border-amber-500/25 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-amber-300">
                High-Converting Facebook / Reels / TikTok Caption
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
