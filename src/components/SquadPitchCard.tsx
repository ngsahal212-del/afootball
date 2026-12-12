import React from 'react';
import { CountryFlagSvg, getPlayerNationality } from '../data/nationalities';
import { PlayerCard } from '../types/game';
import { PlayerFaceThumbnail } from './SquadVisuals';

interface SquadPitchCardProps {
  card: PlayerCard;
  positionLabel: string;
  effectiveOvr: number;
  outOfPosition?: boolean;
  isSelected?: boolean;
  isHoveredTarget?: boolean;
  isCaptain?: boolean;
  kitPrimary: string;
  kitSecondary: string;
  size?: 'compact' | 'portrait' | 'desktop';
  showName?: boolean;
}

function getShortPlayerName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return fullName;
  const last = parts[parts.length - 1];
  if (last === 'Jr' && parts.length >= 2) return `${parts[parts.length - 2]} Jr`;
  return last;
}

const CyanHexSkillIcon: React.FC<{ variant: 'primary' | 'secondary'; compact?: boolean }> = ({
  variant,
  compact = false,
}) => {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`${
        compact ? 'h-[11px] w-[11px]' : 'h-[13px] w-[13px] sm:h-[14px] sm:w-[14px]'
      } drop-shadow-[0_0_4px_rgba(34,211,238,0.95)]`}
      fill="none"
      aria-hidden="true"
    >
      {/* Outer cyan hexagon rim */}
      <polygon
        points="12,1.8 20.8,6.9 20.8,17.1 12,22.2 3.2,17.1 3.2,6.9"
        fill="#05131E"
        stroke="#22D3EE"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      {/* Inner eFootball-inspired dual skill glyph */}
      {variant === 'primary' ? (
        <>
          <path
            d="M8.5 9.2 H15.5 M8.5 12 H14.2 M8.5 14.8 H15.5"
            stroke="#67E8F9"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <circle cx="8.6" cy="12" r="1.2" fill="#22D3EE" />
        </>
      ) : (
        <>
          <path
            d="M8.5 9.2 H15.5 M8.5 12 H14.8 M8.5 14.8 H15.5"
            stroke="#38BDF8"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <path d="M15 9.2 L16.2 12 L15 14.8" stroke="#A5F3FC" strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
};

export const SquadPitchCard: React.FC<SquadPitchCardProps> = ({
  card,
  positionLabel,
  effectiveOvr,
  outOfPosition = false,
  isSelected = false,
  isHoveredTarget = false,
  isCaptain = false,
  kitPrimary,
  kitSecondary,
  size = 'desktop',
  showName = true,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const nationality = getPlayerNationality(card);
  const isCompact = size === 'compact';

  const dimensionsClass =
    size === 'compact'
      ? 'h-[60px] w-[54px]'
      : size === 'portrait'
        ? 'h-[68px] w-[60px]'
        : 'h-[80px] w-[70px] sm:h-[90px] sm:w-[78px] lg:h-[98px] lg:w-[86px]';

  // Outer aura & rim state:
  // Default -> Glowing emerald/green energy aura (exact match to reference)
  // Selected -> Intense pulsing crimson/red glowing aura
  // Drag target -> Glowing cyan aura
  const outerBorderStyle: React.CSSProperties = isHoveredTarget
    ? {
        background: 'linear-gradient(135deg, #A5F3FC 0%, #22D3EE 45%, #0284C7 100%)',
        boxShadow: '0 0 18px rgba(34,211,238,0.95), 0 0 6px rgba(165,243,252,0.9)',
      }
    : isSelected
      ? {
          background: 'linear-gradient(135deg, #FCA5A5 0%, #EF4444 42%, #991B1B 78%, #F87171 100%)',
          animation: 'squadCardPulse 1.8s ease-in-out infinite',
        }
      : {
          background:
            'linear-gradient(140deg, #FEF9C3 0%, #EAB308 24%, #854D0E 52%, #FACC15 76%, #A16207 100%)',
          boxShadow:
            '0 0 14px rgba(34,197,94,0.85), 0 0 4px rgba(134,239,172,0.8), 0 8px 16px rgba(0,0,0,0.75)',
        };

  return (
    <div className="relative flex flex-col items-center select-none">
      {/* Outer 3D Gold Metallic / Energy Glow Shell */}
      <div
        className={`relative rounded-[11px] sm:rounded-[13px] p-[2.2px] sm:p-[2.5px] transition-all duration-200 ${dimensionsClass}`}
        style={outerBorderStyle}
      >
        {/* Inner Dark Emerald & Obsidian Card Surface */}
        <div
          className="relative h-full w-full overflow-hidden rounded-[9px] sm:rounded-[10.5px] bg-[#040B07]"
          style={{
            boxShadow:
              'inset 0 1px 2px rgba(254,240,138,0.45), inset 0 -2px 5px rgba(0,0,0,0.92)',
          }}
        >
          {/* Deep Radial Emerald Energy Backdrop + Glowing Green Hex Beams */}
          <svg
            viewBox="0 0 100 112"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id={`bg-glow-${uid}`} cx="62%" cy="44%" r="65%">
                <stop offset="0%" stopColor="#16A34A" stopOpacity="0.82" />
                <stop offset="45%" stopColor="#065F46" stopOpacity="0.58" />
                <stop offset="100%" stopColor="#020704" stopOpacity="0.98" />
              </radialGradient>
              <linearGradient id={`beam-green-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.95" />
                <stop offset="50%" stopColor="#22C55E" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#047857" stopOpacity="0.1" />
              </linearGradient>
            </defs>
            <rect width="100" height="112" fill={`url(#bg-glow-${uid})`} />

            {/* Diagonal green hex-shard frame & glowing beams matching reference */}
            <polygon
              points="54,2 96,18 96,74 62,92 26,64 32,18"
              fill="none"
              stroke={`url(#beam-green-${uid})`}
              strokeWidth="4.2"
              opacity="0.75"
            />
            <polygon
              points="58,10 92,24 92,68 64,84 36,60 40,22"
              fill="none"
              stroke="#4ADE80"
              strokeWidth="1.6"
              opacity="0.85"
            />
            <line
              x1="44"
              y1="5"
              x2="98"
              y2="5"
              stroke="#86EFAC"
              strokeWidth="2.8"
              opacity="0.85"
            />
            <line
              x1="70"
              y1="96"
              x2="98"
              y2="62"
              stroke="#22C55E"
              strokeWidth="3.5"
              opacity="0.65"
            />
            {/* Dark contrast vignette on left side so position, rating & flag pop cleanly */}
            <rect x="0" y="0" width="44" height="112" fill="rgba(2,6,4,0.52)" />
          </svg>

          {/* Large Player Portrait (Right / Center-Right) */}
          <div
            className="pointer-events-none absolute right-[-2%] top-[4%] bottom-[10%] w-[74%] overflow-hidden"
            style={{
              filter: 'drop-shadow(-2px 2px 6px rgba(0,0,0,0.88))',
              WebkitMaskImage:
                'radial-gradient(ellipse 86% 92% at 54% 46%, rgba(0,0,0,1) 60%, rgba(0,0,0,0) 100%)',
              maskImage:
                'radial-gradient(ellipse 86% 92% at 54% 46%, rgba(0,0,0,1) 60%, rgba(0,0,0,0) 100%)',
            }}
          >
            <PlayerFaceThumbnail
              card={card}
              kitPrimary={kitPrimary}
              kitSecondary={kitSecondary}
            />
          </div>

          {/* Subtle Left-Edge Shadow Blend so white numbers stay sharp over portrait shoulders */}
          <div
            className="pointer-events-none absolute inset-y-0 left-0 w-[48%] bg-gradient-to-r from-[#020805]/85 via-[#020805]/45 to-transparent"
            aria-hidden="true"
          />

          {/* TOP-LEFT STACK: Position + Large Stencil-Style OVR + Country Flag */}
          <div className="pointer-events-none relative z-10 flex flex-col items-start pl-[5px] sm:pl-[6px] pt-[3px] sm:pt-[4px]">
            <span
              className={`font-display font-black uppercase tracking-tight leading-none drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.98)] ${
                outOfPosition ? 'text-amber-300' : 'text-white'
              } ${isCompact ? 'text-[9px]' : 'text-[10.5px] sm:text-[12px] lg:text-[13px]'}`}
            >
              {positionLabel}
            </span>

            <span
              className={`font-display font-black tracking-[-0.03em] text-white leading-[0.86] drop-shadow-[0_2px_4px_rgba(0,0,0,0.98)] ${
                isCompact
                  ? 'text-[17px]'
                  : size === 'portrait'
                    ? 'text-[20px]'
                    : 'text-[23px] sm:text-[26px] lg:text-[29px]'
              }`}
              style={{
                textShadow: '0 1px 0 rgba(255,255,255,0.35), 0 2px 5px rgba(0,0,0,0.98)',
              }}
            >
              {effectiveOvr}
            </span>

            {/* Country Flag directly below OVR */}
            <div className="mt-[2.5px] sm:mt-[3px] ring-[0.8px] ring-white/90 rounded-[1px] overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
              <CountryFlagSvg
                code={nationality.code}
                title={nationality.country}
                className={
                  isCompact
                    ? 'h-[10px] w-[15px]'
                    : size === 'portrait'
                      ? 'h-[11.5px] w-[17px]'
                      : 'h-[13px] w-[19px] sm:h-[14px] sm:w-[21px]'
                }
              />
            </div>
          </div>

          {/* CAPTAIN BADGE (Top-Right if Captain) */}
          {isCaptain && (
            <span
              className={`pointer-events-none absolute right-[3px] top-[3px] z-20 flex items-center justify-center rounded-[3px] bg-gradient-to-b from-amber-300 to-amber-500 font-display font-black text-slate-950 shadow-[0_1px_4px_rgba(0,0,0,0.9)] ring-1 ring-white/80 ${
                isCompact ? 'h-[12px] w-[12px] text-[8.5px]' : 'h-[15px] w-[15px] text-[10px]'
              }`}
            >
              C
            </span>
          )}

          {/* BOTTOM-RIGHT BEVELED GOLD & BLACK PLATE + TWO CYAN HEX SKILL ICONS */}
          <div
            className={`pointer-events-none absolute bottom-0 right-0 z-10 flex items-center justify-end ${
              isCompact ? 'h-[17px] w-[72%]' : 'h-[20px] sm:h-[22px] w-[73%]'
            }`}
          >
            {/* Gold-trimmed angled dark plate matching reference */}
            <svg
              viewBox="0 0 100 28"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <polygon
                points="14,1 100,1 100,28 0,28"
                fill="rgba(5, 8, 12, 0.94)"
              />
              <polyline
                points="0,27 14,1.5 100,1.5"
                fill="none"
                stroke="#EAB308"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
            </svg>

            <div className="relative z-10 flex items-center gap-[3px] sm:gap-[4px] pr-[5px] sm:pr-[6px] pt-[1px]">
              <CyanHexSkillIcon variant="primary" compact={isCompact} />
              <CyanHexSkillIcon variant="secondary" compact={isCompact} />
            </div>
          </div>

          {/* Top Gloss Specular Sheen */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[28%] bg-gradient-to-b from-white/[0.11] to-transparent"
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Crisp Player Surname Tag Centered Cleanly Beneath Card */}
      {showName && (
        <span
          className={`pointer-events-none mt-[1px] max-w-[66px] sm:max-w-[84px] truncate px-1 font-semibold tracking-tight leading-none text-white drop-shadow-[0_1.5px_2px_rgba(0,0,0,1)] ${
            isCompact ? 'text-[8.5px]' : 'text-[9.5px] sm:text-[10.5px]'
          }`}
          style={{
            textShadow: '0 1px 3px rgba(0,0,0,0.98), 0 0 6px rgba(0,0,0,0.95)',
          }}
        >
          {getShortPlayerName(card.name)}
        </span>
      )}
    </div>
  );
};
