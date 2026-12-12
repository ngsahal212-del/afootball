import React from 'react';
import { KitPattern, ManagerDef, PlayerCard } from '../types/game';

const SKIN_TONES = ['#F4C7A8', '#DE9E78', '#8F5838', '#FADAC4'];

export const KitShirtIcon: React.FC<{
  primaryColor: string;
  secondaryColor: string;
  kitPattern?: KitPattern;
  size?: number;
  className?: string;
}> = ({ primaryColor, secondaryColor, kitPattern = 'solid-trim', size = 46, className = '' }) => {
  const uid = React.useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={`kit-clip-${uid}`}>
          <path d="M22 10 L8 20 L14 33 L21 29 L21 55 L43 55 L43 29 L50 33 L56 20 L42 10 L37 15 C34 18 30 18 27 15 Z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#kit-clip-${uid})`}>
        <rect x="6" y="8" width="52" height="50" fill={primaryColor} />
        {kitPattern === 'vertical-stripes' && (
          <>
            <rect x="19" y="8" width="5.5" height="50" fill={secondaryColor} />
            <rect x="29.2" y="8" width="5.5" height="50" fill={secondaryColor} />
            <rect x="39.5" y="8" width="5.5" height="50" fill={secondaryColor} />
          </>
        )}
        {kitPattern === 'sleeves' && (
          <>
            <rect x="6" y="8" width="15" height="28" fill={secondaryColor} />
            <rect x="43" y="8" width="15" height="28" fill={secondaryColor} />
          </>
        )}
        {kitPattern === 'sash' && (
          <path d="M16 10 L52 50 L44 56 L10 16 Z" fill={secondaryColor} opacity="0.92" />
        )}
        {/* Collar accent */}
        <path
          d="M23 10 L27 16 C30 19 34 19 37 16 L41 10"
          stroke={secondaryColor}
          strokeWidth="2.4"
          fill="none"
        />
        {/* Subtle pocket / crest shield */}
        <rect
          x="35"
          y="23"
          width="5.5"
          height="6.5"
          rx="1"
          fill={secondaryColor}
          opacity="0.9"
        />
      </g>
      <path
        d="M22 10 L8 20 L14 33 L21 29 L21 55 L43 55 L43 29 L50 33 L56 20 L42 10 L37 15 C34 18 30 18 27 15 Z"
        stroke="rgba(15,23,42,0.22)"
        strokeWidth="1.5"
        fill="none"
      />
    </svg>
  );
};

export const ManagerPortraitSvg: React.FC<{
  manager: ManagerDef;
  size?: number;
  className?: string;
}> = ({ manager, size = 54, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="10" fill="#E2E8F0" />
      <rect width="64" height="64" rx="10" fill="url(#mgrGrad)" opacity="0.35" />
      <defs>
        <linearGradient id="mgrGrad" x1="0" y1="0" x2="64" y2="64">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
      </defs>
      {/* Shoulders & Suit */}
      <path d="M10 64 C11 49 20 44 32 44 C44 44 53 49 54 64 Z" fill={manager.suitColor} />
      {/* Shirt collar + tie */}
      <path d="M25 45 L32 58 L39 45 Z" fill="#F8FAFC" />
      <path d="M30.5 47 L33.5 47 L33 61 L31 61 Z" fill={manager.tieColor} />
      {/* Neck */}
      <rect x="28" y="37" width="8" height="9" rx="3" fill={manager.skinTone} />
      {/* Ears */}
      <circle cx="21" cy="28" r="3" fill={manager.skinTone} />
      <circle cx="43" cy="28" r="3" fill={manager.skinTone} />
      {/* Head */}
      <rect x="21.5" y="13" width="21" height="26" rx="10" fill={manager.skinTone} />
      {/* Hair */}
      <path
        d="M21 24 C21 13.5 27 10 32 10 C37 10 43 13.5 43 24 C42 18.5 38 16.5 32 16.5 C26 16.5 22 18.5 21 24 Z"
        fill={manager.hairColor}
      />
      {/* Facial features */}
      <path d="M25 23.5 H29 M35 23.5 H39" stroke="#334155" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="27" cy="26.5" r="1.4" fill="#0F172A" />
      <circle cx="37" cy="26.5" r="1.4" fill="#0F172A" />
      <path d="M32 27 V31" stroke="#B78366" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M29 34 Q32 35.8 35 34" stroke="#8A4B38" strokeWidth="1.3" strokeLinecap="round" />
      {/* Subtle designer beard trim */}
      <path
        d="M23 32 C24 38 28 40 32 40 C36 40 40 38 41 32"
        stroke={manager.hairColor}
        strokeWidth="1.6"
        opacity="0.45"
        fill="none"
      />
    </svg>
  );
};

export const PlayerFaceThumbnail: React.FC<{
  card: PlayerCard;
  kitPrimary: string;
  kitSecondary: string;
}> = ({ card, kitPrimary, kitSecondary }) => {
  if (card.portraitCrop) {
    return (
      <img
        src={card.portraitCrop.src}
        alt={card.name}
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover select-none"
        style={{
          objectPosition: `${card.portraitCrop.posX}% ${card.portraitCrop.posY}%`,
          transform: `scale(${Math.min(2.1, card.portraitCrop.scale * 1.12)})`,
          transformOrigin: `${card.portraitCrop.posX}% ${card.portraitCrop.posY}%`,
        }}
        draggable={false}
      />
    );
  }

  const skin = SKIN_TONES[card.skinToneIndex % SKIN_TONES.length] ?? SKIN_TONES[0];
  const hairHex = `#${card.hairColor.toString(16).padStart(6, '0')}`;
  const hairVariant = card.name.length % 3;

  return (
    <svg viewBox="0 0 80 88" className="h-full w-full" aria-hidden="true">
      {/* Subtle studio jersey chest + shoulders */}
      <path d="M12 88 C15 68 25 62 40 62 C55 62 65 68 68 88 Z" fill={kitPrimary} />
      <path d="M29 63 L40 73 L51 63" stroke={kitSecondary} strokeWidth="2.8" fill="none" />
      {/* Neck */}
      <rect x="34" y="51" width="12" height="14" rx="5" fill={skin} />
      {/* Ears */}
      <circle cx="24" cy="37" r="3.8" fill={skin} />
      <circle cx="56" cy="37" r="3.8" fill={skin} />
      {/* Sculpted Athletic Jaw & Head */}
      <path d="M24 27 C24 14 31 11 40 11 C49 11 56 14 56 27 V38 C56 49 48 56 40 56 C32 56 24 49 24 38 Z" fill={skin} />
      {/* Hair Variants */}
      {hairVariant === 0 && (
        <path
          d="M23 29 C23 13 31 8 40 8 C49 8 57 13 57 29 C55 21 49 18 40 18 C31 18 25 21 23 29 Z"
          fill={hairHex}
        />
      )}
      {hairVariant === 1 && (
        <path
          d="M23 28 C22 12 31 6 41 6 C50 6 58 13 57 28 C53 19 46 15 39 17 C31 18 26 22 23 28 Z"
          fill={hairHex}
        />
      )}
      {hairVariant === 2 && (
        <path
          d="M24 26 C24 14 32 10 40 10 C48 10 56 14 56 26 C53 20 47 19 40 19 C33 19 27 20 24 26 Z"
          fill={hairHex}
        />
      )}
      {/* Brows, Eyes, Nose, Confident Smile */}
      <path d="M29 30.5 H35.5 M44.5 30.5 H51" stroke="#1E293B" strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="32.5" cy="34.5" r="1.8" fill="#0F172A" />
      <circle cx="47.5" cy="34.5" r="1.8" fill="#0F172A" />
      <path d="M40 35 V42 L38 43.5" stroke="rgba(90,45,25,0.35)" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      <path d="M35 47.5 Q40 49.5 45 47.5" stroke="rgba(120,50,35,0.65)" strokeWidth="1.5" strokeLinecap="round" fill="none" />
    </svg>
  );
};
