import React from 'react';

export type SuperAceSymbolId =
  | 'ace'
  | 'king'
  | 'queen'
  | 'jack'
  | 'spade'
  | 'heart'
  | 'diamond'
  | 'club'
  | 'wild_small'
  | 'wild_big'
  | 'scatter';

export interface SuperAceCardData {
  uid: string;
  symbolId: SuperAceSymbolId;
  isGolden?: boolean;
}

interface SuperAceCardFaceProps {
  symbolId: SuperAceSymbolId;
  isGolden?: boolean;
  isWinning?: boolean;
  isTransforming?: boolean;
  isBreaking?: boolean;
  showBack?: boolean;
  className?: string;
}

/**
 * Miniature Red-Gold or Blue-Green Crown WILD badge matching the Super Ace ticker banner.
 */
export const MiniWildCrownBadge: React.FC<{ variant: 'big' | 'small'; className?: string }> = ({
  variant,
  className = 'w-7 h-7',
}) => {
  const isBig = variant === 'big';
  return (
    <svg viewBox="0 0 64 64" className={`inline-block shrink-0 ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={isBig ? 'miniBigCrown' : 'miniSmallCrown'} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={isBig ? '#ef4444' : '#38bdf8'} />
          <stop offset="100%" stopColor={isBig ? '#991b1b' : '#0f766e'} />
        </linearGradient>
        <linearGradient id="miniGoldTrim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
      </defs>
      {/* 3-point jester crown */}
      <path
        d="M12 40 L8 16 L24 28 L32 10 L40 28 L56 16 L52 40 Z"
        fill={`url(#${isBig ? 'miniBigCrown' : 'miniSmallCrown'})`}
        stroke="url(#miniGoldTrim)"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="14" r="4" fill={isBig ? '#fde047' : '#34d399'} stroke="#78350f" strokeWidth="1.5" />
      <circle cx="32" cy="8" r="4.5" fill={isBig ? '#fde047' : '#34d399'} stroke="#78350f" strokeWidth="1.5" />
      <circle cx="56" cy="14" r="4" fill={isBig ? '#fde047' : '#34d399'} stroke="#78350f" strokeWidth="1.5" />
      {/* Bottom WILD banner */}
      <rect x="6" y="38" width="52" height="20" rx="5" fill="#1e1b4b" stroke="url(#miniGoldTrim)" strokeWidth="2.5" />
      <text
        x="32"
        y="52"
        textAnchor="middle"
        fontFamily="Impact, system-ui, sans-serif"
        fontWeight="900"
        fontSize="14"
        fill={isBig ? '#fde047' : '#67e8f9'}
        stroke="#451a03"
        strokeWidth="0.8"
      >
        WILD
      </text>
    </svg>
  );
};

/**
 * Ornate crimson card back used for top shoe decks & golden-card flip transitions.
 */
export const SuperAceCardBack: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 100 136" className={`w-full h-full block ${className}`} aria-hidden="true">
    <defs>
      <linearGradient id="saBackRed" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#b91c1c" />
        <stop offset="50%" stopColor="#7f1d1d" />
        <stop offset="100%" stopColor="#450a0a" />
      </linearGradient>
    </defs>
    <rect x="1.5" y="1.5" width="97" height="133" rx="8" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
    <rect x="6" y="6" width="88" height="124" rx="5" fill="url(#saBackRed)" stroke="#fca5a5" strokeWidth="1.2" />
    <rect x="11" y="11" width="78" height="114" rx="3" fill="none" stroke="#fecaca" strokeWidth="1" strokeDasharray="3 2" opacity="0.7" />
    <polygon points="50,26 74,68 50,110 26,68" fill="none" stroke="#fde68a" strokeWidth="1.8" opacity="0.8" />
    <polygon points="50,38 64,68 50,98 36,68" fill="#991b1b" stroke="#fcd34d" strokeWidth="1.4" opacity="0.85" />
    <circle cx="50" cy="68" r="10" fill="#7f1d1d" stroke="#fde68a" strokeWidth="1.6" />
    <text x="50" y="72.5" textAnchor="middle" fontSize="12" fontWeight="900" fill="#fde68a" fontFamily="Georgia, serif">
      ♠
    </text>
  </svg>
);

/**
 * Authentic illustrated Super Ace poker card face (A, K, Q, J, Spades, Hearts, Diamonds, Clubs,
 * Golden Card variant, Small/Big Joker Wild, and CHOY ACE Joker Scatter).
 */
export const SuperAceCardFace: React.FC<SuperAceCardFaceProps> = ({
  symbolId,
  isGolden = false,
  isWinning = false,
  isTransforming = false,
  isBreaking = false,
  showBack = false,
  className = '',
}) => {
  if (showBack) {
    return <SuperAceCardBack className={className} />;
  }

  const isSpecial = symbolId === 'wild_big' || symbolId === 'wild_small' || symbolId === 'scatter';
  const uidPrefix = `sa-${symbolId}-${isGolden ? 'g' : 'n'}`;

  return (
    <div
      className={`relative w-full h-full select-none rounded-[7px] overflow-hidden transition-all duration-150 ${
        isWinning
          ? 'ring-2 ring-yellow-300 shadow-[0_0_18px_rgba(250,204,21,0.95)] scale-[1.03] z-10'
          : isGolden && !isSpecial
            ? 'ring-[1.5px] ring-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.7)]'
            : 'shadow-[0_2px_6px_rgba(0,0,0,0.55)]'
      } ${isBreaking ? 'scale-75 opacity-0' : ''} ${isTransforming ? 'scale-x-0' : ''} ${className}`}
    >
      <svg viewBox="0 0 100 136" className="w-full h-full block" role="img" aria-label={symbolId}>
        <defs>
          {/* Classic pearl-white playing card gradient */}
          <linearGradient id={`${uidPrefix}-cardBg`} x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="65%" stopColor="#f1f5f9" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>

          {/* Radiant Golden Card gradient (matches Row 1 Col 2 K in Screenshots 2 & 3) */}
          <linearGradient id={`${uidPrefix}-goldCardBg`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fef9c3" />
            <stop offset="28%" stopColor="#fde047" />
            <stop offset="65%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#eab308" />
          </linearGradient>

          <linearGradient id={`${uidPrefix}-goldBorder`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fef08a" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#92400e" />
          </linearGradient>

          <linearGradient id={`${uidPrefix}-goldMetal`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fffbeb" />
            <stop offset="35%" stopColor="#fde047" />
            <stop offset="70%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#92400e" />
          </linearGradient>

          <linearGradient id={`${uidPrefix}-spadeGrad`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="45%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>

          <linearGradient id={`${uidPrefix}-redSuitGrad`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="60%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#991b1b" />
          </linearGradient>

          <linearGradient id={`${uidPrefix}-wildBigBg`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#991b1b" />
            <stop offset="50%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#450a0a" />
          </linearGradient>

          <linearGradient id={`${uidPrefix}-wildSmallBg`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0f766e" />
            <stop offset="50%" stopColor="#0369a1" />
            <stop offset="100%" stopColor="#082f49" />
          </linearGradient>

          <linearGradient id={`${uidPrefix}-scatterBg`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#581c87" />
            <stop offset="45%" stopColor="#9d174d" />
            <stop offset="100%" stopColor="#450a0a" />
          </linearGradient>
        </defs>

        {/* Card Base Surface */}
        {!isSpecial && (
          <>
            <rect
              x="1"
              y="1"
              width="98"
              height="134"
              rx="7"
              fill={isGolden ? `url(#${uidPrefix}-goldCardBg)` : `url(#${uidPrefix}-cardBg)`}
              stroke={isGolden ? `url(#${uidPrefix}-goldBorder)` : '#94a3b8'}
              strokeWidth={isGolden ? '3.5' : '1.6'}
            />
            {isGolden && (
              <>
                <rect
                  x="4.5"
                  y="4.5"
                  width="91"
                  height="127"
                  rx="4.5"
                  fill="none"
                  stroke="#fffbeb"
                  strokeWidth="1.2"
                  opacity="0.85"
                />
                {/* Corner golden sparkles */}
                <path d="M84 12 L86 17 L91 19 L86 21 L84 26 L82 21 L77 19 L82 17 Z" fill="#ffffff" opacity="0.95" />
                <path d="M16 112 L17.5 116 L21.5 117.5 L17.5 119 L16 123 L14.5 119 L10.5 117.5 L14.5 116 Z" fill="#fef9c3" opacity="0.9" />
              </>
            )}
          </>
        )}

        {/* ==================== ACE OF SPADES ("ACE") ==================== */}
        {symbolId === 'ace' && (
          <g>
            <text
              x="10"
              y="26"
              fontFamily="Georgia, 'Times New Roman', serif"
              fontWeight="900"
              fontSize="24"
              fill="#0f172a"
            >
              A
            </text>
            {/* Large ornate gold-rimmed black Spade */}
            <g transform="translate(50, 74)">
              {/* Gold outer rim */}
              <path
                d="M0,-46 C18,-22 40,-4 38,17 C36,33 21,39 8,30 C6,39 10,46 19,50 L-19,50 C-10,46 -6,39 -8,30 C-21,39 -36,33 -38,17 C-40,-4 -18,-22 0,-46 Z"
                fill={`url(#${uidPrefix}-spadeGrad)`}
                stroke={`url(#${uidPrefix}-goldMetal)`}
                strokeWidth="4.2"
                strokeLinejoin="round"
              />
              {/* Inner specular sheen */}
              <path
                d="M0,-39 C11,-23 23,-10 26,3 C14,-4 -14,-4 -26,3 C-23,-10 -11,-23 0,-39 Z"
                fill="#ffffff"
                opacity="0.14"
              />
              {/* Bold gold ACE text inside spade */}
              <text
                x="0"
                y="19"
                textAnchor="middle"
                fontFamily="Georgia, 'Times New Roman', serif"
                fontWeight="900"
                fontSize="21"
                letterSpacing="1"
                fill={`url(#${uidPrefix}-goldMetal)`}
                stroke="#451a03"
                strokeWidth="0.9"
              >
                ACE
              </text>
            </g>
          </g>
        )}

        {/* ==================== KING PORTRAIT ("K") ==================== */}
        {symbolId === 'king' && (
          <g>
            <text
              x="9"
              y="25"
              fontFamily="Georgia, 'Times New Roman', serif"
              fontWeight="900"
              fontSize="23"
              fill="#0f172a"
            >
              K
            </text>
            {/* Royal King Illustration matching Screenshots 2 & 3 */}
            <g transform="translate(54, 18)">
              {/* Flowing golden hair behind face */}
              <path
                d="M-23,36 C-31,42 -32,62 -25,74 L-16,74 L-16,36 Z"
                fill="#eab308"
                stroke="#451a03"
                strokeWidth="1.6"
              />
              <path
                d="M23,36 C31,42 32,62 25,74 L16,74 L16,36 Z"
                fill="#eab308"
                stroke="#451a03"
                strokeWidth="1.6"
              />
              {/* 5-Point Golden Crown */}
              <path
                d="M-24,33 L-26,7 L-15,18 L-7,5 L0,18 L7,5 L15,18 L26,7 L24,33 Z"
                fill="#facc15"
                stroke="#451a03"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              {/* Blue & red jeweled crown band */}
              <rect x="-24" y="25" width="48" height="8" fill="#1d4ed8" stroke="#451a03" strokeWidth="1.5" />
              <circle cx="-15" cy="29" r="2.2" fill="#fde047" />
              <circle cx="0" cy="29" r="2.6" fill="#ef4444" stroke="#fde047" strokeWidth="0.8" />
              <circle cx="15" cy="29" r="2.2" fill="#fde047" />
              <rect x="-24" y="33" width="48" height="4" fill="#dc2626" stroke="#451a03" strokeWidth="1.2" />

              {/* Porcelain Court Face */}
              <path
                d="M-19,37 L19,37 L18,64 C16,74 9,80 0,81 C-9,80 -16,74 -18,64 Z"
                fill="#f8fafc"
                stroke="#334155"
                strokeWidth="1.6"
              />
              {/* Eyebrows & Royal Eyes */}
              <path d="M-13,47 Q-8,44 -3,47" fill="none" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M3,47 Q8,44 13,47" fill="none" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" />
              <ellipse cx="-8" cy="52" rx="3" ry="1.9" fill="#0f172a" />
              <ellipse cx="8" cy="52" rx="3" ry="1.9" fill="#0f172a" />
              <circle cx="-7.2" cy="51.4" r="0.7" fill="#ffffff" />
              <circle cx="8.8" cy="51.4" r="0.7" fill="#ffffff" />
              {/* Nose */}
              <path d="M0,51 L-2,61 L2,61" fill="none" stroke="#475569" strokeWidth="1.5" strokeLinecap="round" />

              {/* White Royal Mustache & Full Beard */}
              <path
                d="M-21,62 C-24,78 -14,88 0,90 C14,88 24,78 21,62 C16,66 11,64 6,66 C3,63 -3,63 -6,66 C-11,64 -16,66 -21,62 Z"
                fill="#f1f5f9"
                stroke="#334155"
                strokeWidth="1.6"
              />
              {/* Mustache curls & mouth */}
              <path d="M-13,67 Q-5,63 0,67 Q5,63 13,67" fill="none" stroke="#334155" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M-5,72 Q0,74 5,72" fill="none" stroke="#991b1b" strokeWidth="1.6" strokeLinecap="round" />
              {/* Beard texture lines */}
              <line x1="-10" y1="76" x2="-9" y2="84" stroke="#94a3b8" strokeWidth="1.1" />
              <line x1="0" y1="77" x2="0" y2="87" stroke="#94a3b8" strokeWidth="1.1" />
              <line x1="10" y1="76" x2="9" y2="84" stroke="#94a3b8" strokeWidth="1.1" />

              {/* Royal Blue & Red Tunic Collar */}
              <path
                d="M-36,113 C-35,93 -22,87 -12,86 L0,96 L12,86 C22,87 35,93 36,113 Z"
                fill="#1d4ed8"
                stroke="#1e293b"
                strokeWidth="1.7"
              />
              {/* Red diamond tunic pattern */}
              <polygon points="-22,95 -14,102 -22,109 -30,102" fill="#dc2626" stroke="#fde047" strokeWidth="1" />
              <polygon points="22,95 30,102 22,109 14,102" fill="#dc2626" stroke="#fde047" strokeWidth="1" />
              <path d="M-12,86 L0,104 L12,86" fill="#f8fafc" stroke="#1e293b" strokeWidth="1.4" />
              <polygon points="0,97 7,108 -7,108" fill="#dc2626" stroke="#facc15" strokeWidth="1" />
            </g>
          </g>
        )}

        {/* ==================== QUEEN PORTRAIT ("Q") ==================== */}
        {symbolId === 'queen' && (
          <g>
            <text
              x="8"
              y="25"
              fontFamily="Georgia, 'Times New Roman', serif"
              fontWeight="900"
              fontSize="23"
              fill="#0f172a"
            >
              Q
            </text>
            {/* Royal Queen Illustration matching Screenshots 2 & 3 */}
            <g transform="translate(55, 16)">
              {/* Deep Crimson Veil / Hood */}
              <path
                d="M-24,25 C-28,12 -15,4 0,4 C15,4 28,12 24,25 L34,115 L-34,115 Z"
                fill="#b91c1c"
                stroke="#450a0a"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              {/* Dark Maroon Crown Band across top */}
              <path
                d="M-24,24 L-23,12 C-12,7 12,7 23,12 L24,24 Z"
                fill="#450a0a"
                stroke="#7f1d1d"
                strokeWidth="1.4"
              />
              {/* Gold/Red crown studs */}
              <circle cx="-14" cy="17" r="2" fill="#ef4444" />
              <circle cx="-5" cy="16" r="2" fill="#ef4444" />
              <circle cx="5" cy="16" r="2" fill="#ef4444" />
              <circle cx="14" cy="17" r="2" fill="#ef4444" />

              {/* Silver-grey side hair */}
              <path
                d="M-20,30 C-24,48 -24,68 -18,84 L-12,82 L-13,34 Z"
                fill="#cbd5e1"
                stroke="#475569"
                strokeWidth="1.3"
              />
              <path
                d="M20,30 C24,48 24,68 18,84 L12,82 L13,34 Z"
                fill="#cbd5e1"
                stroke="#475569"
                strokeWidth="1.3"
              />

              {/* Porcelain Queen Face */}
              <path
                d="M-16,32 C-10,27 10,27 16,32 L16,58 C15,72 8,80 0,81 C-8,80 -15,72 -16,58 Z"
                fill="#ffffff"
                stroke="#334155"
                strokeWidth="1.6"
              />
              {/* Graceful Eyebrows & Eyes */}
              <path d="M-11,45 Q-7,42 -3,45" fill="none" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M3,45 Q7,42 11,45" fill="none" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" />
              <ellipse cx="-7" cy="50" rx="2.6" ry="1.8" fill="#0f172a" />
              <ellipse cx="7" cy="50" rx="2.6" ry="1.8" fill="#0f172a" />
              <circle cx="-6.3" cy="49.4" r="0.6" fill="#ffffff" />
              <circle cx="7.7" cy="49.4" r="0.6" fill="#ffffff" />
              {/* Delicate Nose & Crimson Lips */}
              <path d="M0,49 L-1.5,59 L1.5,59" fill="none" stroke="#64748b" strokeWidth="1.3" strokeLinecap="round" />
              <path d="M-5,66 Q0,69 5,66 Q0,64 -5,66 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="0.8" />

              {/* White Lace Royal Collar */}
              <path
                d="M-14,81 L0,96 L14,81 L24,95 L10,104 L0,96 L-10,104 L-24,95 Z"
                fill="#f8fafc"
                stroke="#334155"
                strokeWidth="1.5"
              />
              {/* Crimson Bodice */}
              <path d="M-24,98 L0,114 L24,98 L28,115 L-28,115 Z" fill="#dc2626" stroke="#450a0a" strokeWidth="1.4" />
              <circle cx="0" cy="105" r="3.2" fill="#f8fafc" stroke="#450a0a" strokeWidth="1" />
            </g>
          </g>
        )}

        {/* ==================== JACK PROFILE PORTRAIT ("J") ==================== */}
        {symbolId === 'jack' && (
          <g>
            <text
              x="10"
              y="26"
              fontFamily="Georgia, 'Times New Roman', serif"
              fontWeight="900"
              fontSize="24"
              fill="#0f172a"
            >
              J
            </text>
            {/* Left-Facing Noble Jack Profile Illustration matching Screenshots 2 & 3 */}
            <g transform="translate(56, 20)">
              {/* Navy Royal Flat Cap */}
              <path
                d="M-26,18 C-26,10 18,9 32,12 L34,26 L-22,26 Z"
                fill="#1e3a8a"
                stroke="#0f172a"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              {/* White Cap Trim Band */}
              <rect x="-22" y="25" width="56" height="7" rx="1.5" fill="#f8fafc" stroke="#1e293b" strokeWidth="1.5" />

              {/* Curly Golden-Blonde Hair (back & side curls) */}
              <path
                d="M2,32 L32,32 C37,44 37,62 30,72 C24,78 14,76 8,70 L4,45 Z"
                fill="#fef08a"
                stroke="#713f12"
                strokeWidth="1.6"
              />
              <path d="M12,42 C18,39 24,45 20,51 C16,56 26,58 24,65" fill="none" stroke="#a16207" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M22,38 C28,42 29,50 25,55" fill="none" stroke="#a16207" strokeWidth="1.4" strokeLinecap="round" />

              {/* White Left-Facing Profile Face */}
              <path
                d="M-16,32 L6,32 L6,74 C0,77 -10,77 -14,72 L-14,65 L-18,62 L-15,58 L-22,55 L-15,44 Z"
                fill="#ffffff"
                stroke="#1e293b"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
              {/* Profile Eye & Brow */}
              <path d="M-12,45 Q-7,43 -4,45" fill="none" stroke="#1e293b" strokeWidth="1.6" strokeLinecap="round" />
              <ellipse cx="-8" cy="49" rx="2.5" ry="1.8" fill="#0f172a" />
              {/* Profile Mouth */}
              <path d="M-15,64 L-9,64" stroke="#475569" strokeWidth="1.4" strokeLinecap="round" />

              {/* Noble White & Navy Doublet Collar */}
              <path
                d="M-32,111 C-30,90 -16,81 -4,78 L24,78 L34,111 Z"
                fill="#f8fafc"
                stroke="#1e293b"
                strokeWidth="1.8"
              />
              <path d="M-24,111 L-8,83 L4,111 Z" fill="#1e3a8a" stroke="#0f172a" strokeWidth="1.5" />
              <path d="M8,78 L20,111" stroke="#1e3a8a" strokeWidth="3.5" />
              <path d="M-4,78 L10,92 L24,78" fill="#e2e8f0" stroke="#1e293b" strokeWidth="1.4" />
            </g>
          </g>
        )}

        {/* ==================== SUIT CARDS (SPADE, HEART, DIAMOND, CLUB) ==================== */}
        {symbolId === 'spade' && (
          <g transform="translate(50, 68)">
            <path
              d="M0,-34 C14,-15 31,-1 29,14 C27,26 15,30 6,23 C4,30 8,35 14,38 L-14,38 C-8,35 -4,30 -6,23 C-15,30 -27,26 -29,14 C-31,-1 -14,-15 0,-34 Z"
              fill={`url(#${uidPrefix}-spadeGrad)`}
              stroke="#020617"
              strokeWidth="1.4"
            />
          </g>
        )}

        {symbolId === 'heart' && (
          <g transform="translate(50, 70)">
            <path
              d="M0,33 C-18,18 -32,3 -32,-12 C-32,-25 -22,-33 -11,-33 C-4,-33 0,-27 0,-22 C0,-27 4,-33 11,-33 C22,-33 32,-25 32,-12 C32,3 18,18 0,33 Z"
              fill={`url(#${uidPrefix}-redSuitGrad)`}
              stroke="#7f1d1d"
              strokeWidth="1.5"
            />
            <ellipse cx="-12" cy="-16" rx="6" ry="3.5" fill="#ffffff" opacity="0.28" transform="rotate(-25 -12 -16)" />
          </g>
        )}

        {symbolId === 'diamond' && (
          <g transform="translate(50, 68)">
            <path
              d="M0,-36 L29,0 L0,36 L-29,0 Z"
              fill={`url(#${uidPrefix}-redSuitGrad)`}
              stroke="#7f1d1d"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <polygon points="0,-28 14,-2 0,-2 -14,-2" fill="#ffffff" opacity="0.2" />
          </g>
        )}

        {symbolId === 'club' && (
          <g transform="translate(50, 69)">
            <circle cx="0" cy="-18" r="15" fill={`url(#${uidPrefix}-spadeGrad)`} />
            <circle cx="-17" cy="6" r="14.5" fill={`url(#${uidPrefix}-spadeGrad)`} />
            <circle cx="17" cy="6" r="14.5" fill={`url(#${uidPrefix}-spadeGrad)`} />
            <path d="M-5,10 L5,10 L13,34 L-13,34 Z" fill={`url(#${uidPrefix}-spadeGrad)`} />
          </g>
        )}

        {/* ==================== BIG JOKER WILD (RED & GOLD CROWN) ==================== */}
        {symbolId === 'wild_big' && (
          <g>
            <rect
              x="1.5"
              y="1.5"
              width="97"
              height="133"
              rx="7"
              fill={`url(#${uidPrefix}-wildBigBg)`}
              stroke={`url(#${uidPrefix}-goldMetal)`}
              strokeWidth="4"
            />
            <rect x="6" y="6" width="88" height="124" rx="4" fill="none" stroke="#fef08a" strokeWidth="1.2" opacity="0.7" />
            {/* Radial sunburst */}
            <circle cx="50" cy="54" r="34" fill="#facc15" opacity="0.22" />
            {/* Red & Gold 3-point Jester Crown */}
            <path
              d="M20,76 L13,32 L37,52 L50,22 L63,52 L87,32 L80,76 Z"
              fill="#ef4444"
              stroke="#fde047"
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
            <path d="M23,74 L37,55 L50,28 L63,55 L77,74 Z" fill="#b91c1c" opacity="0.55" />
            <circle cx="13" cy="28" r="6.5" fill="#fde047" stroke="#92400e" strokeWidth="2" />
            <circle cx="50" cy="18" r="7.5" fill="#fde047" stroke="#92400e" strokeWidth="2" />
            <circle cx="87" cy="28" r="6.5" fill="#fde047" stroke="#92400e" strokeWidth="2" />
            {/* Crown jewels */}
            <polygon points="50,48 56,57 50,66 44,57" fill="#fef08a" stroke="#78350f" strokeWidth="1.4" />
            {/* WILD metallic ribbon */}
            <rect x="8" y="84" width="84" height="34" rx="7" fill="#450a0a" stroke="#fde047" strokeWidth="3" />
            <text
              x="50"
              y="108"
              textAnchor="middle"
              fontFamily="Impact, system-ui, sans-serif"
              fontWeight="900"
              fontSize="24"
              letterSpacing="1"
              fill="#fde047"
              stroke="#78350f"
              strokeWidth="1"
            >
              WILD
            </text>
            <text x="50" y="128" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#fef08a" letterSpacing="1.2">
              BIG JOKER
            </text>
          </g>
        )}

        {/* ==================== SMALL JOKER WILD (BLUE & EMERALD CROWN) ==================== */}
        {symbolId === 'wild_small' && (
          <g>
            <rect
              x="1.5"
              y="1.5"
              width="97"
              height="133"
              rx="7"
              fill={`url(#${uidPrefix}-wildSmallBg)`}
              stroke="#67e8f9"
              strokeWidth="3.5"
            />
            <rect x="6" y="6" width="88" height="124" rx="4" fill="none" stroke="#a5f3fc" strokeWidth="1.2" opacity="0.65" />
            <circle cx="50" cy="54" r="32" fill="#34d399" opacity="0.2" />
            {/* Blue/Emerald 3-point Crown */}
            <path
              d="M20,76 L14,34 L38,53 L50,24 L62,53 L86,34 L80,76 Z"
              fill="#0284c7"
              stroke="#fde047"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <circle cx="14" cy="30" r="6" fill="#34d399" stroke="#064e3b" strokeWidth="2" />
            <circle cx="50" cy="20" r="7" fill="#34d399" stroke="#064e3b" strokeWidth="2" />
            <circle cx="86" cy="30" r="6" fill="#34d399" stroke="#064e3b" strokeWidth="2" />
            <polygon points="50,50 55,58 50,66 45,58" fill="#67e8f9" stroke="#083344" strokeWidth="1.3" />
            {/* WILD banner */}
            <rect x="8" y="84" width="84" height="34" rx="7" fill="#082f49" stroke="#67e8f9" strokeWidth="2.8" />
            <text
              x="50"
              y="108"
              textAnchor="middle"
              fontFamily="Impact, system-ui, sans-serif"
              fontWeight="900"
              fontSize="24"
              letterSpacing="1"
              fill="#67e8f9"
              stroke="#083344"
              strokeWidth="1"
            >
              WILD
            </text>
            <text x="50" y="128" textAnchor="middle" fontSize="8.5" fontWeight="900" fill="#a7f3d0" letterSpacing="1">
              JOKER WILD
            </text>
          </g>
        )}

        {/* ==================== SCATTER ("CHOY ACE" WITH JOKER FACE) ==================== */}
        {symbolId === 'scatter' && (
          <g>
            <rect
              x="1.5"
              y="1.5"
              width="97"
              height="133"
              rx="7"
              fill={`url(#${uidPrefix}-scatterBg)`}
              stroke={`url(#${uidPrefix}-goldMetal)`}
              strokeWidth="4"
            />
            <rect x="6" y="6" width="88" height="124" rx="4" fill="none" stroke="#fde047" strokeWidth="1.2" opacity="0.8" />
            {/* Starburst halo */}
            <circle cx="50" cy="52" r="35" fill="#fde047" opacity="0.22" />
            {/* Jester Hat */}
            <path
              d="M22,42 C18,22 30,14 40,26 L50,12 L60,26 C70,14 82,22 78,42 Z"
              fill="#dc2626"
              stroke="#fde047"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <circle cx="20" cy="24" r="4.5" fill="#fde047" />
            <circle cx="50" cy="11" r="5" fill="#fde047" />
            <circle cx="80" cy="24" r="4.5" fill="#fde047" />
            {/* Smiling Joker Face */}
            <ellipse cx="50" cy="56" rx="22" ry="20" fill="#fffbeb" stroke="#78350f" strokeWidth="2" />
            {/* Joker eyes & star cheeks */}
            <path d="M37,51 Q41,46 45,51" fill="none" stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M55,51 Q59,46 63,51" fill="none" stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="36" cy="57" r="3" fill="#f43f5e" opacity="0.7" />
            <circle cx="64" cy="57" r="3" fill="#f43f5e" opacity="0.7" />
            <circle cx="50" cy="55" r="3.2" fill="#dc2626" />
            {/* Big Joker grin */}
            <path d="M37,62 Q50,74 63,62" fill="none" stroke="#b91c1c" strokeWidth="3" strokeLinecap="round" />
            {/* CHOY ACE SCATTER Ribbon */}
            <rect x="6" y="81" width="88" height="25" rx="6" fill="#450a0a" stroke="#fde047" strokeWidth="2.4" />
            <text
              x="50"
              y="98.5"
              textAnchor="middle"
              fontFamily="Impact, system-ui, sans-serif"
              fontWeight="900"
              fontSize="16"
              letterSpacing="0.8"
              fill="#fde047"
            >
              CHOY ACE
            </text>
            <rect x="16" y="109" width="68" height="17" rx="4" fill="#f59e0b" stroke="#451a03" strokeWidth="1.2" />
            <text
              x="50"
              y="121"
              textAnchor="middle"
              fontFamily="system-ui, sans-serif"
              fontWeight="900"
              fontSize="10"
              letterSpacing="1"
              fill="#450a03"
            >
              SCATTER
            </text>
          </g>
        )}
      </svg>

      {/* Golden shimmer sweep overlay for Golden Cards & Winning Cards */}
      {(isWinning || (isGolden && !isSpecial)) && (
        <div
          className={`pointer-events-none absolute inset-0 rounded-[7px] ${
            isWinning
              ? 'bg-gradient-to-tr from-yellow-400/20 via-white/35 to-amber-300/20'
              : 'bg-gradient-to-tr from-amber-500/10 via-yellow-100/25 to-transparent'
          }`}
        />
      )}
    </div>
  );
};
