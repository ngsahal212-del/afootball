import React from 'react';
import { Star } from 'lucide-react';
import { TEAM_MAP } from '../data/teams';
import { CardRarity, PlayerCard } from '../types/game';
import { ClubCrest } from './ClubCrest';

interface PlayerCardViewProps {
  card: PlayerCard;
  size?: 'sm' | 'md' | 'lg';
  selected?: boolean;
  badgeText?: string;
  showSkillPlaque?: boolean;
  onClick?: () => void;
}

const RARITY_STYLES: Record<
  CardRarity,
  {
    label: string;
    border: string;
    bg: string;
    ovrColor: string;
    glow: string;
    tagBg: string;
    stars: number;
  }
> = {
  common: {
    label: 'STANDARD',
    border: 'border-slate-400/35',
    bg: 'bg-gradient-to-b from-[#1E293B] via-[#131B29] to-[#0B1018]',
    ovrColor: 'text-slate-100',
    glow: 'shadow-[0_0_18px_rgba(148,163,184,0.14)]',
    tagBg: 'bg-slate-600/40 text-slate-200',
    stars: 3,
  },
  rare: {
    label: 'RARE',
    border: 'border-emerald-400/55',
    bg: 'bg-gradient-to-b from-[#0E3A2F] via-[#0F2422] to-[#091216]',
    ovrColor: 'text-emerald-300',
    glow: 'shadow-[0_0_24px_rgba(16,185,129,0.24)]',
    tagBg: 'bg-emerald-500/25 text-emerald-300',
    stars: 4,
  },
  epic: {
    label: 'EPIC',
    border: 'border-purple-400/65',
    bg: 'bg-gradient-to-b from-[#3B185F] via-[#1E1338] to-[#0B0C16]',
    ovrColor: 'text-purple-300',
    glow: 'shadow-[0_0_26px_rgba(168,85,247,0.3)]',
    tagBg: 'bg-purple-500/25 text-purple-200',
    stars: 4,
  },
  legendary: {
    label: 'LEGENDARY',
    border: 'border-amber-400/80',
    bg: 'bg-gradient-to-b from-[#51340B] via-[#2A1D0D] to-[#110E0B]',
    ovrColor: 'text-amber-300',
    glow: 'shadow-[0_0_30px_rgba(245,158,11,0.36)]',
    tagBg: 'bg-amber-500/25 text-amber-200',
    stars: 5,
  },
  iconic: {
    label: 'ICONIC',
    border: 'border-[#D4AF37]',
    bg: 'bg-gradient-to-b from-[#064E3B] via-[#09291E] to-[#070B09]',
    ovrColor: 'text-[#FDE047]',
    glow: 'shadow-[0_0_36px_rgba(34,197,94,0.45)]',
    tagBg: 'bg-emerald-500/30 text-[#FDE047]',
    stars: 5,
  },
  special: {
    label: 'SPECIAL EVENT',
    border: 'border-emerald-400/85',
    bg: 'bg-gradient-to-b from-[#14532D] via-[#0A2E20] to-[#08100D]',
    ovrColor: 'text-amber-300',
    glow: 'shadow-[0_0_36px_rgba(16,185,129,0.45)]',
    tagBg: 'bg-amber-400/25 text-amber-200',
    stars: 5,
  },
};

export const PlayerCardView: React.FC<PlayerCardViewProps> = ({
  card,
  size = 'md',
  selected = false,
  badgeText,
  showSkillPlaque = false,
  onClick,
}) => {
  const st = RARITY_STYLES[card.rarity];
  const team = TEAM_MAP[card.clubId];
  const primaryHex = team?.primaryColor ?? '#1D4ED8';
  const secondaryHex = team?.secondaryColor ?? '#F59E0B';

  const widthClass =
    size === 'sm'
      ? 'w-full p-2.5'
      : size === 'lg'
        ? 'w-64 p-3.5'
        : 'w-full p-3';

  const portraitHeight =
    size === 'lg' ? 'h-40' : size === 'sm' ? 'h-24' : 'h-32';

  const Tag = onClick ? 'button' : 'div';

  if (card.fullCardCrop) {
    const fc = card.fullCardCrop;
    return (
      <div className={`flex flex-col items-center ${size === 'lg' ? 'w-72' : 'w-full'}`}>
        {showSkillPlaque && card.specialSkill && (
          <div className="mb-1.5 w-[92%] rounded-md border border-[#D4AF37]/80 bg-gradient-to-b from-[#6B4E1B] via-[#3F2C0D] to-[#241807] px-2 py-1 text-center shadow-[0_4px_14px_rgba(212,175,55,0.28)]">
            <p className="text-[9px] font-semibold tracking-wider text-amber-200/85 uppercase leading-none">
              Player Skill
            </p>
            <p className="mt-0.5 font-display text-xs font-extrabold tracking-wide text-white truncate leading-tight">
              {card.specialSkill}
            </p>
          </div>
        )}

        <Tag
          {...(onClick ? { type: 'button' as const, onClick } : {})}
          className={`relative flex w-full flex-col overflow-hidden rounded-xl border-2 bg-[#070B09] text-left transition-transform ${st.border} ${st.glow} ${
            selected ? 'ring-2 ring-emerald-400 scale-[1.02]' : ''
          } ${onClick ? 'cursor-pointer hover:-translate-y-1' : ''}`}
        >
          <div className="relative aspect-[3/4] w-full overflow-hidden bg-black">
            <img
              src={fc.src}
              alt={`${card.name} (${card.ovr} ${card.displayPosition ?? card.role})`}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover select-none"
              style={{
                objectPosition: `${fc.posX}% ${fc.posY}%`,
                transform: `scale(${fc.scale})`,
                transformOrigin: `${fc.posX}% ${fc.posY}%`,
              }}
              draggable={false}
            />
          </div>

          {badgeText && (
            <div className="w-full border-t border-emerald-400/25 bg-[#061812] px-2 py-1 text-center text-[10px] font-extrabold tracking-wide text-emerald-300">
              {badgeText}
            </div>
          )}
        </Tag>
      </div>
    );
  }

  return (
    <div className={`flex flex-col items-center ${size === 'lg' ? 'w-64' : 'w-full'}`}>
      {showSkillPlaque && card.specialSkill && (
        <div className="mb-1.5 w-[92%] rounded-md border border-[#D4AF37]/80 bg-gradient-to-b from-[#6B4E1B] via-[#3F2C0D] to-[#241807] px-2 py-1 text-center shadow-[0_4px_14px_rgba(212,175,55,0.28)]">
          <p className="text-[9px] font-semibold tracking-wider text-amber-200/85 uppercase leading-none">
            Player Skill
          </p>
          <p className="mt-0.5 font-display text-xs font-extrabold tracking-wide text-white truncate leading-tight">
            {card.specialSkill}
          </p>
        </div>
      )}

      <Tag
        {...(onClick ? { type: 'button' as const, onClick } : {})}
        className={`relative flex w-full flex-col justify-between overflow-hidden rounded-xl border-2 text-left transition-transform ${widthClass} ${st.border} ${st.bg} ${st.glow} ${
          selected ? 'ring-2 ring-emerald-400 scale-[1.02]' : ''
        } ${onClick ? 'cursor-pointer hover:-translate-y-1' : ''}`}
      >
        {/* Gold/Green Ornate Inner Frame Line */}
        {(card.rarity === 'iconic' || card.rarity === 'special') && (
          <div
            className="pointer-events-none absolute inset-1 rounded-lg border border-[#D4AF37]/40"
            aria-hidden="true"
          />
        )}

        {/* Top OVR + Position + Club Crest */}
        <div className="relative z-10 flex items-start justify-between gap-2">
          <div className="leading-none">
            <p
              className={`font-display font-extrabold drop-shadow ${st.ovrColor} ${
                size === 'lg' ? 'text-4xl' : size === 'sm' ? 'text-2xl' : 'text-3xl'
              }`}
            >
              {card.ovr}
            </p>
            <p className="mt-0.5 font-mono-tabular text-[11px] font-extrabold text-white">
              {card.displayPosition ?? card.role}
            </p>
          </div>
          <div className="flex flex-col items-end gap-0.5">
            <ClubCrest teamId={card.clubId} size={size === 'lg' ? 30 : 22} />
            <span className="font-mono-tabular text-[10px] font-bold text-slate-300">
              #{card.number}
            </span>
          </div>
        </div>

        {/* Portrait Photo or Stylized Athlete Kit Core */}
        <div
          className={`relative z-10 my-2 w-full overflow-hidden rounded-lg border border-white/15 bg-black/35 ${portraitHeight}`}
        >
          {card.portraitCrop ? (
            <img
              src={card.portraitCrop.src}
              alt={card.name}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover select-none"
              style={{
                objectPosition: `${card.portraitCrop.posX}% ${card.portraitCrop.posY}%`,
                transform: `scale(${card.portraitCrop.scale})`,
                transformOrigin: `${card.portraitCrop.posX}% ${card.portraitCrop.posY}%`,
              }}
              draggable={false}
            />
          ) : (
            <div
              className="flex h-full w-full flex-col items-center justify-center relative"
              style={{
                background: `radial-gradient(circle at 50% 35%, ${primaryHex}88 0%, rgba(7,12,20,0.95) 75%)`,
              }}
            >
              {/* Stylized Football Jersey Emblem */}
              <svg
                viewBox="0 0 80 76"
                className="h-16 w-16 drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
                aria-hidden="true"
              >
                <path
                  d="M24 12 L10 22 L17 34 L24 29 L24 64 L56 64 L56 29 L63 34 L70 22 L56 12 L48 16 C43 19 37 19 32 16 Z"
                  fill={primaryHex}
                  stroke={secondaryHex}
                  strokeWidth="2.5"
                />
                <text
                  x="40"
                  y="45"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="16"
                  fontWeight="800"
                  fontFamily="Barlow Condensed, sans-serif"
                >
                  {card.number}
                </text>
              </svg>
            </div>
          )}

          {/* Subtle bottom gradient for crisp name readability */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/95 via-black/65 to-transparent"
            aria-hidden="true"
          />

          <div className="absolute inset-x-0 bottom-1.5 px-2 text-center">
            <p
              className={`font-display font-extrabold tracking-tight text-white truncate drop-shadow ${
                size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-sm' : 'text-base'
              }`}
            >
              {card.name}
            </p>
            <p className="text-[9px] font-semibold text-amber-200/80 truncate">
              {card.clubName}
            </p>
          </div>
        </div>

        {/* Stat Grid */}
        <div className="relative z-10 grid grid-cols-5 gap-1 border-t border-white/10 pt-1.5 text-center font-mono-tabular text-[10px]">
          <div>
            <span className="block text-slate-400">PAC</span>
            <span className="font-bold text-white">{card.pace}</span>
          </div>
          <div>
            <span className="block text-slate-400">SHO</span>
            <span className="font-bold text-white">{card.shooting}</span>
          </div>
          <div>
            <span className="block text-slate-400">PAS</span>
            <span className="font-bold text-white">{card.passing}</span>
          </div>
          <div>
            <span className="block text-slate-400">DRI</span>
            <span className="font-bold text-white">{card.dribbling}</span>
          </div>
          <div>
            <span className="block text-slate-400">DEF</span>
            <span className="font-bold text-white">{card.defending}</span>
          </div>
        </div>

        {/* Stars + Badge Row */}
        <div className="relative z-10 mt-2 flex items-center justify-between gap-1">
          <span className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider ${st.tagBg}`}>
            {st.label}
          </span>
          <div className="flex items-center gap-0.5 text-amber-300" aria-hidden="true">
            {Array.from({ length: st.stars }).map((_, idx) => (
              <Star key={idx} className="h-2.5 w-2.5 fill-current" />
            ))}
          </div>
        </div>

        {badgeText && (
          <div className="relative z-10 mt-1.5 rounded bg-emerald-500/20 px-2 py-0.5 text-center text-[10px] font-extrabold tracking-wide text-emerald-300">
            {badgeText}
          </div>
        )}
      </Tag>
    </div>
  );
};
