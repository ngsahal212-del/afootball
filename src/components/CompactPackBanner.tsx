import React, { useState } from 'react';
import {
  Coins,
  Gem,
  Info,
  MoreHorizontal,
  Shield,
  Star,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  LEGENDS_UCL_IMAGE,
  PLAYER_CARDS,
  WORLDWIDE_SPECIAL_IMAGE,
  WORLD_CLASSICS_IMAGE,
  getCanonicalPosition,
  getCardSkillDisplay,
  getPackRoster,
  PackDefinition,
} from '../data/cards';
import { CountryFlagSvg, getPlayerNationality } from '../data/nationalities';
import { TEAM_MAP } from '../data/teams';
import { CardRarity, PackTierId, PlayerCard } from '../types/game';
import { useLegendsCountdown } from '../utils/countdown';
import { useViewportMode } from '../utils/viewport';
import { PlayerCardView } from './PlayerCardView';
import { PlayerFaceThumbnail } from './SquadVisuals';

interface CompactPackBannerProps {
  pack: PackDefinition;
  titleOverride?: string;
  rarityLabel?: string;
  featuredThree: PlayerCard[];
  collectionIds: string[];
  coins: number;
  gems?: number;
  drawRemaining?: number;
  drawTotal?: number;
  gemCost1x?: number;
  gemCost10x?: number;
  disabled?: boolean;
  muted?: boolean;
  lastWonCard?: {
    card: PlayerCard;
    isDuplicate: boolean;
    dupBonus: number;
  } | null;
  onSpin1x: () => void;
  onSpin10x: () => void;
  onSpin1xGems?: () => void;
  onSpin10xGems?: () => void;
  onSeeAll: () => void;
  onClose?: () => void;
  onGoToClub?: () => void;
  onOpenWheel?: () => void;
  onToggleMute?: () => void;
}

const PACK_RARITY_LABELS: Record<PackTierId, string> = {
  standard: 'Standard',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
  iconic: 'Iconic',
  special: 'Special Event',
};

const PACK_ARTWORK: Record<PackTierId, string> = {
  standard: LEGENDS_UCL_IMAGE,
  rare: WORLDWIDE_SPECIAL_IMAGE,
  epic: WORLDWIDE_SPECIAL_IMAGE,
  legendary: WORLD_CLASSICS_IMAGE,
  iconic: WORLD_CLASSICS_IMAGE,
  special: WORLDWIDE_SPECIAL_IMAGE,
};

const CARD_ACCENT_THEME: Record<
  CardRarity,
  { border: string; bg: string; glow: string; ovr: string; stars: number }
> = {
  common: {
    border: 'border-slate-300/45',
    bg: 'from-[#1E293B] via-[#131C2B] to-[#0B1018]',
    glow: 'rgba(148,163,184,0.28)',
    ovr: 'text-slate-100',
    stars: 3,
  },
  rare: {
    border: 'border-sky-400/65',
    bg: 'from-[#0E314A] via-[#0B1F32] to-[#07111C]',
    glow: 'rgba(56,189,248,0.34)',
    ovr: 'text-sky-200',
    stars: 4,
  },
  epic: {
    border: 'border-emerald-400/80',
    bg: 'from-[#0B3B28] via-[#09241B] to-[#06110D]',
    glow: 'rgba(16,185,129,0.44)',
    ovr: 'text-[#86EFAC]',
    stars: 5,
  },
  legendary: {
    border: 'border-amber-400/90',
    bg: 'from-[#3E2A0B] via-[#201607] to-[#0C0906]',
    glow: 'rgba(250,204,21,0.46)',
    ovr: 'text-[#FDE047]',
    stars: 5,
  },
  iconic: {
    border: 'border-[#D4AF37]',
    bg: 'from-[#064E3B] via-[#0B2A20] to-[#06110D]',
    glow: 'rgba(52,211,153,0.48)',
    ovr: 'text-[#FDE047]',
    stars: 5,
  },
  special: {
    border: 'border-emerald-300/90',
    bg: 'from-[#14532D] via-[#0A2C1E] to-[#07100C]',
    glow: 'rgba(52,211,153,0.46)',
    ovr: 'text-amber-300',
    stars: 5,
  },
};

export const CompactPackBanner: React.FC<CompactPackBannerProps> = ({
  pack,
  titleOverride,
  rarityLabel,
  featuredThree,
  collectionIds,
  coins,
  gems = 0,
  drawRemaining,
  drawTotal,
  gemCost1x,
  gemCost10x,
  disabled = false,
  muted,
  lastWonCard,
  onSpin1x,
  onSpin10x,
  onSpin1xGems,
  onSpin10xGems,
  onSeeAll,
  onClose,
  onGoToClub,
  onOpenWheel,
  onToggleMute,
}) => {
  const countdown = useLegendsCountdown();
  const { isMobileLandscape, isUltraCompactLandscape, isMobilePortrait } = useViewportMode();
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [inspectedCard, setInspectedCard] = useState<PlayerCard | null>(null);

  const can1xCoins = coins >= pack.cost && !disabled;
  const can10xCoins = coins >= pack.cost10x && !disabled;
  const can1xGems = typeof gemCost1x === 'number' && gems >= gemCost1x && !disabled;
  const can10xGems = typeof gemCost10x === 'number' && gems >= gemCost10x && !disabled;

  const packRosterCount = drawTotal ?? getPackRoster(pack.id).length;
  const effectiveRemaining = drawRemaining ?? packRosterCount;
  const packBgSrc = PACK_ARTWORK[pack.id];
  const heroPlayer = featuredThree[0] ?? PLAYER_CARDS[0];
  const cards = featuredThree.slice(0, 3);

  const cardSizeClass = isUltraCompactLandscape
    ? 'w-[70px] h-[96px]'
    : isMobileLandscape
      ? 'w-[84px] h-[116px]'
      : isMobilePortrait
        ? 'w-[78px] h-[112px]'
        : 'w-[104px] h-[146px] sm:w-[116px] sm:h-[164px] lg:w-[126px] lg:h-[178px]';

  const seeAllSizeClass = isUltraCompactLandscape
    ? 'w-[62px] h-[96px]'
    : isMobileLandscape
      ? 'w-[74px] h-[116px]'
      : isMobilePortrait
        ? 'w-[64px] h-[112px]'
        : 'w-[92px] h-[146px] sm:w-[102px] sm:h-[164px] lg:w-[112px] lg:h-[178px]';

  return (
    <section
      aria-label={`${titleOverride ?? pack.name} Pack Shop`}
      className={`relative flex w-full flex-col justify-between overflow-hidden rounded-2xl sm:rounded-3xl border border-white/20 bg-[#040B13] shadow-[0_24px_70px_rgba(0,0,0,0.75)] ${
        isUltraCompactLandscape
          ? 'h-full min-h-0 px-3 py-1.5'
          : isMobileLandscape
            ? 'h-full min-h-0 px-3.5 py-2'
            : 'min-h-[340px] sm:min-h-[395px] p-4 sm:p-6'
      }`}
    >
      {/* BACKGROUND PACK ARTWORK + LAYERED RIGHT HERO VISUAL */}
      <img
        src={packBgSrc}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-55"
      />
      {/* Right Hero Featured Star Visual */}
      {(heroPlayer.fullCardCrop || heroPlayer.portraitCrop) && (
        <div
          className="pointer-events-none absolute right-0 top-0 bottom-0 w-[44%] overflow-hidden opacity-80 sm:opacity-90"
          aria-hidden="true"
        >
          <img
            src={(heroPlayer.fullCardCrop ?? heroPlayer.portraitCrop)!.src}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-top scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-transparent via-[#040D14]/35 to-[#040D14]" />
        </div>
      )}

      {/* Angled Energy Streak & Dark Contrast Scrim */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 74% 35%, ${pack.accentHex}38 0%, rgba(4,12,20,0.45) 48%, rgba(4,9,16,0.95) 100%)`,
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#040B13]/96 via-[#05111B]/82 to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#03070D]/95 via-[#03070D]/55 to-transparent"
        aria-hidden="true"
      />

      {/* TOP HEADER ROW: Rarity + Pack Name + Countdown | Limited Draw + Close */}
      <div className="relative z-20 flex items-start justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <p className="text-[10px] sm:text-xs font-bold tracking-wide text-slate-200 leading-none">
            {rarityLabel ?? PACK_RARITY_LABELS[pack.id]}
          </p>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h2
              className={`font-display font-extrabold tracking-tight text-white leading-none truncate ${
                isUltraCompactLandscape
                  ? 'text-xl'
                  : isMobileLandscape
                    ? 'text-2xl'
                    : 'text-2xl sm:text-4xl'
              }`}
            >
              {titleOverride ?? pack.name}
            </h2>
            {!isUltraCompactLandscape && (
              <span className="font-mono-tabular text-[10px] sm:text-xs font-bold text-[#4ADE80] whitespace-nowrap">
                Ends in: {countdown.formatted}
              </span>
            )}
          </div>
          {isUltraCompactLandscape && (
            <p className="font-mono-tabular text-[9px] font-bold text-[#4ADE80] leading-tight">
              Ends in: {countdown.formatted}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="font-mono-tabular text-[11px] sm:text-sm font-bold text-white drop-shadow whitespace-nowrap">
            Limited Draw: {effectiveRemaining}/{packRosterCount}
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Pack Shop"
              className={`flex items-center justify-center rounded-full bg-white text-slate-900 shadow-lg transition-transform hover:scale-105 ${
                isMobileLandscape ? 'h-7 w-7' : 'h-8 w-8 sm:h-9 sm:w-9'
              }`}
            >
              <X className="h-4 w-4 stroke-[2.5]" />
            </button>
          )}
        </div>
      </div>

      {/* CENTER: TOP 3 FEATURED PLAYER CARDS WITH GOLD SKILL PLAQUES + SEE ALL BUTTON */}
      <div className="relative z-20 my-auto flex flex-col items-start justify-center py-1">
        <div className="flex max-w-full items-end gap-1.5 sm:gap-2.5">
          {cards.map((card) => {
            const theme = CARD_ACCENT_THEME[card.rarity] ?? CARD_ACCENT_THEME.epic;
            const nat = getPlayerNationality(card);
            const team = TEAM_MAP[card.clubId];
            const posLabel = getCanonicalPosition(card);
            const skillName = getCardSkillDisplay(card);
            const isOwned = collectionIds.includes(card.id);
            const isLastWon = lastWonCard?.card.id === card.id;

            return (
              <div key={card.id} className="flex flex-col items-center shrink-0">
                {/* Gold Beveled Player Skill Plaque */}
                <div
                  className={`${isUltraCompactLandscape ? 'mb-0.5' : 'mb-1'} rounded-[5px] border border-[#F59E0B]/85 bg-gradient-to-b from-[#6B4E1B] via-[#3F2C0D] to-[#231707] px-1.5 py-0.5 text-center shadow-[0_3px_10px_rgba(212,175,55,0.3)] ${
                    isUltraCompactLandscape
                      ? 'w-[70px]'
                      : isMobileLandscape
                        ? 'w-[82px]'
                        : isMobilePortrait
                          ? 'w-[76px]'
                          : 'w-[102px] sm:w-[114px] lg:w-[124px]'
                  }`}
                >
                  <span className="block text-[7px] sm:text-[8px] font-bold tracking-wider text-amber-200/85 uppercase leading-none">
                    Player Skill
                  </span>
                  <span className="block truncate text-[8px] sm:text-[10px] font-extrabold text-white leading-tight">
                    {skillName}
                  </span>
                </div>

                {/* Compact eFootball Featured Card */}
                <button
                  type="button"
                  onClick={() => setInspectedCard(card)}
                  style={{ boxShadow: `0 8px 22px ${theme.glow}` }}
                  className={`group relative flex flex-col overflow-hidden rounded-lg border-2 bg-gradient-to-b ${cardSizeClass} ${
                    isLastWon ? 'border-emerald-300 ring-2 ring-emerald-400/75' : theme.border
                  } ${theme.bg} text-left transition-transform duration-200 hover:-translate-y-1`}
                >
                  {card.fullCardCrop ? (
                    <img
                      src={card.fullCardCrop.src}
                      alt={`${card.name} (${card.ovr})`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover select-none"
                      style={{
                        objectPosition: `${card.fullCardCrop.posX}% ${card.fullCardCrop.posY}%`,
                        transform: `scale(${card.fullCardCrop.scale})`,
                        transformOrigin: `${card.fullCardCrop.posX}% ${card.fullCardCrop.posY}%`,
                      }}
                      draggable={false}
                    />
                  ) : (
                    <>
                      {/* Photo / Bust Background */}
                      <div className="relative flex-1 w-full overflow-hidden">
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
                          <div className="h-full w-full pt-2 pl-3">
                            <PlayerFaceThumbnail
                              card={card}
                              kitPrimary={team?.primaryColor ?? '#1D4ED8'}
                              kitSecondary={team?.secondaryColor ?? '#F59E0B'}
                            />
                          </div>
                        )}
                      </div>

                      {/* Top-Left Overlay: OVR + Position + Country Flag */}
                      <div className="pointer-events-none absolute left-1 top-0.5 z-10 flex flex-col items-start leading-none">
                        <span
                          className={`font-display font-extrabold drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] ${theme.ovr} ${
                            isMobileLandscape || isMobilePortrait
                              ? 'text-base sm:text-lg'
                              : 'text-xl sm:text-2xl'
                          }`}
                        >
                          {card.ovr}
                        </span>
                        <span className="font-mono-tabular text-[8px] sm:text-[9px] font-extrabold text-white drop-shadow">
                          {posLabel}
                        </span>
                        <CountryFlagSvg
                          code={nat.code}
                          title={nat.country}
                          className="mt-0.5 h-2 w-3 sm:h-2.5 sm:w-3.5"
                        />
                      </div>

                      {/* Bottom Name + Stars Scrim */}
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/95 via-black/75 to-transparent px-1 pb-1 pt-4 text-center">
                        <p className="truncate font-display text-[9px] sm:text-[11px] font-extrabold text-white leading-tight drop-shadow">
                          {card.name}
                        </p>
                        <div className="mt-0.5 flex items-center justify-center gap-0.5 text-amber-300">
                          {Array.from({ length: theme.stars }).map((_, idx) => (
                            <Star key={idx} className="h-2 w-2 fill-current" />
                          ))}
                        </div>
                      </div>
                    </>
                  )}

                  {/* Owned / Signed Corner Tag */}
                  {isOwned && (
                    <span className="pointer-events-none absolute right-1 top-1 z-20 rounded bg-emerald-500/90 px-1 py-0.2 text-[7px] font-black text-slate-950 uppercase">
                      Club
                    </span>
                  )}
                </button>
              </div>
            );
          })}

          {/* SEE ALL BUTTON CARD ON THE RIGHT OF THE 3 CARDS */}
          <button
            type="button"
            onClick={onSeeAll}
            className={`group flex flex-col items-center justify-center rounded-xl border border-white/15 bg-[#1B222F]/92 px-2 text-center shadow-lg transition-all hover:border-cyan-400/70 hover:bg-[#232C3D] shrink-0 ${seeAllSizeClass}`}
          >
            <span className="font-display text-sm sm:text-base font-extrabold tracking-wide text-[#38BDF8] group-hover:text-cyan-300">
              See All
            </span>
            <span className="mt-0.5 font-mono-tabular text-[9px] sm:text-[10px] font-bold text-slate-300">
              {packRosterCount} Players
            </span>
          </button>
        </div>

        {/* Footnote Disclaimer & Last Signed Feedback */}
        <div className={`${isUltraCompactLandscape ? 'mt-1' : 'mt-1.5'} flex flex-wrap items-center gap-x-3 gap-y-0.5`}>
          <p className={`${isUltraCompactLandscape ? 'text-[8px]' : 'text-[9px] sm:text-[11px]'} text-slate-200/85 leading-snug`}>
            *The displayed Overall Ratings reflect the highest possible Ratings of the players.
          </p>
          {lastWonCard && (
            <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-xs font-extrabold text-emerald-300">
              Signed {lastWonCard.card.name} ({lastWonCard.card.ovr})
              {onGoToClub && (
                <button
                  type="button"
                  onClick={onGoToClub}
                  className="underline decoration-emerald-400 underline-offset-2 hover:text-white"
                >
                  Open My Club
                </button>
              )}
            </span>
          )}
        </div>
      </div>

      {/* BOTTOM BAR: Product Details + ••• | SPIN x1 & SPIN x10 */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 pt-1 shrink-0">
        {/* Left Utility Buttons */}
        <div className="relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDetailsOpen(true)}
            className={`inline-flex items-center justify-center rounded-full border border-white/65 bg-black/45 font-bold text-white transition-colors hover:border-cyan-300 hover:bg-white/10 whitespace-nowrap ${
              isMobileLandscape ? 'min-h-[34px] px-3 text-[11px]' : 'min-h-[40px] px-4 text-xs'
            }`}
          >
            Product Details
          </button>

          <button
            type="button"
            onClick={() => setMoreMenuOpen((v) => !v)}
            aria-label="More pack options"
            className={`flex items-center justify-center rounded-full border border-white/65 bg-black/45 text-white transition-colors hover:border-cyan-300 hover:bg-white/10 shrink-0 ${
              isMobileLandscape ? 'h-[34px] w-[34px]' : 'h-[40px] w-[40px]'
            }`}
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>

          {moreMenuOpen && (
            <div className="absolute bottom-11 left-0 z-40 w-52 rounded-xl border border-white/20 bg-[#081322]/98 p-2 shadow-2xl space-y-1">
              <button
                type="button"
                onClick={() => {
                  setMoreMenuOpen(false);
                  onSeeAll();
                }}
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-bold text-cyan-200 hover:bg-white/10"
              >
                <span>Browse All {packRosterCount} Players</span>
                <span>→</span>
              </button>
              {onGoToClub && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    onGoToClub();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-bold text-emerald-200 hover:bg-white/10"
                >
                  <Shield className="h-3.5 w-3.5" />
                  <span>Open My Club</span>
                </button>
              )}
              {onOpenWheel && (
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    onOpenWheel();
                  }}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs font-bold text-amber-200 hover:bg-white/10"
                >
                  <span>Daily Free Wheel</span>
                  <span>→</span>
                </button>
              )}
              {onToggleMute && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleMute();
                    setMoreMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-bold text-slate-200 hover:bg-white/10"
                >
                  {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                  <span>{muted ? 'Unmute Audio' : 'Mute Audio'}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right Spin Action Buttons (SPIN x1 & SPIN x10) */}
        <div className="flex flex-wrap items-center justify-end gap-2">
          {/* Optional Gem Draw Chips (Legends Special Pack) */}
          {typeof gemCost1x === 'number' && onSpin1xGems && (
            <button
              type="button"
              disabled={!can1xGems}
              onClick={onSpin1xGems}
              className={`inline-flex items-center gap-1 rounded-full border border-cyan-300/65 bg-[#071B2C]/90 font-mono-tabular font-extrabold text-cyan-200 transition-all hover:bg-cyan-400 hover:text-slate-950 disabled:opacity-40 whitespace-nowrap ${
                isMobileLandscape ? 'min-h-[34px] px-2.5 text-[10px]' : 'min-h-[40px] px-3 text-xs'
              }`}
            >
              <Gem className="h-3 w-3" />
              <span>1x · {gemCost1x}</span>
            </button>
          )}
          {typeof gemCost10x === 'number' && onSpin10xGems && (
            <button
              type="button"
              disabled={!can10xGems}
              onClick={onSpin10xGems}
              className={`inline-flex items-center gap-1 rounded-full border border-cyan-300/65 bg-[#071B2C]/90 font-mono-tabular font-extrabold text-cyan-200 transition-all hover:bg-cyan-400 hover:text-slate-950 disabled:opacity-40 whitespace-nowrap ${
                isMobileLandscape ? 'min-h-[34px] px-2.5 text-[10px]' : 'min-h-[40px] px-3 text-xs'
              }`}
            >
              <Gem className="h-3 w-3" />
              <span>10x · {gemCost10x}</span>
            </button>
          )}

          {/* Primary eFootball White Pill Button: SPIN x1 */}
          <button
            type="button"
            disabled={!can1xCoins}
            onClick={onSpin1x}
            className={`inline-flex items-center justify-center gap-2 rounded-full bg-white font-mono-tabular font-extrabold text-slate-900 shadow-[0_6px_22px_rgba(255,255,255,0.28)] transition-all hover:scale-[1.03] hover:bg-slate-100 active:scale-95 disabled:opacity-40 disabled:hover:scale-100 whitespace-nowrap ${
              isMobileLandscape
                ? 'min-h-[36px] px-3.5 text-xs'
                : 'min-h-[44px] px-5 text-xs sm:text-sm'
            }`}
          >
            <span className="inline-flex items-center gap-1">
              <User className="h-3.5 w-3.5 text-slate-600" />
              <span>×1</span>
            </span>
            <span className="text-slate-300" aria-hidden="true">
              |
            </span>
            <span className="inline-flex items-center gap-1 text-[#0EA5E9]">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-slate-950">
                <Coins className="h-2.5 w-2.5" />
              </span>
              <span>{pack.cost.toLocaleString()}</span>
            </span>
          </button>

          {/* Primary eFootball White Pill Button: SPIN x10 */}
          <button
            type="button"
            disabled={!can10xCoins}
            onClick={onSpin10x}
            className={`inline-flex items-center justify-center gap-2 rounded-full bg-white font-mono-tabular font-extrabold text-slate-900 shadow-[0_6px_24px_rgba(250,204,21,0.35)] ring-2 ring-amber-300/60 transition-all hover:scale-[1.03] hover:bg-amber-50 active:scale-95 disabled:opacity-40 disabled:ring-0 disabled:hover:scale-100 whitespace-nowrap ${
              isMobileLandscape
                ? 'min-h-[36px] px-3.5 text-xs'
                : 'min-h-[44px] px-5 text-xs sm:text-sm'
            }`}
          >
            <span className="inline-flex items-center gap-1">
              <User className="h-3.5 w-3.5 text-slate-600" />
              <span>×10</span>
            </span>
            <span className="text-slate-300" aria-hidden="true">
              |
            </span>
            <span className="inline-flex items-center gap-1 text-[#0EA5E9]">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-slate-950">
                <Coins className="h-2.5 w-2.5" />
              </span>
              <span>{pack.cost10x.toLocaleString()}</span>
            </span>
          </button>
        </div>
      </div>

      {/* PRODUCT DETAILS MODAL */}
      {detailsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setDetailsOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-cyan-400/40 bg-[#081322] p-5 text-slate-100 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 text-cyan-300 shrink-0" />
                <div>
                  <h3 className="font-display text-xl font-extrabold text-white">
                    {titleOverride ?? pack.name}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    {rarityLabel ?? PACK_RARITY_LABELS[pack.id]} · Limited Draw {effectiveRemaining}/
                    {packRosterCount}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailsOpen(false)}
                className="rounded-lg bg-white/10 p-1.5 text-slate-300 hover:text-white"
                aria-label="Close product details"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-slate-200 leading-relaxed">{pack.description}</p>

            <div className="space-y-1.5 rounded-xl border border-white/10 bg-[#050D17] p-3">
              <p className="text-[11px] font-bold tracking-wider text-amber-300 uppercase">
                Rarity Odds Breakdown
              </p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs font-mono-tabular">
                {(Object.entries(pack.odds) as [CardRarity, number][])
                  .filter(([, prob]) => prob > 0)
                  .map(([rarity, prob]) => (
                    <div key={rarity} className="flex items-center justify-between">
                      <span className="capitalize text-slate-300">{rarity}</span>
                      <span className="font-bold text-white">{Math.round(prob * 100)}%</span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>All signed cards save permanently to My Club.</span>
              <button
                type="button"
                onClick={() => {
                  setDetailsOpen(false);
                  onSeeAll();
                }}
                className="font-extrabold text-cyan-300 hover:underline"
              >
                See All {packRosterCount} →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FEATURED CARD QUICK INSPECTOR MODAL */}
      {inspectedCard && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setInspectedCard(null)}
        >
          <div
            className="relative flex w-full max-w-sm flex-col items-center rounded-3xl border border-amber-400/50 bg-[#07121E] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setInspectedCard(null)}
              aria-label="Close player preview"
              className="absolute right-3.5 top-3.5 rounded-lg bg-white/10 p-1.5 text-slate-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <PlayerCardView
              card={inspectedCard}
              size="md"
              showSkillPlaque
              badgeText={collectionIds.includes(inspectedCard.id) ? 'IN MY CLUB' : 'FEATURED STAR'}
            />
            <div className="mt-3 flex w-full items-center justify-between text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5 font-bold text-white">
                <CountryFlagSvg
                  code={getPlayerNationality(inspectedCard).code}
                  className="h-3 w-4"
                />
                <span>{getPlayerNationality(inspectedCard).country}</span>
              </span>
              <span className="font-mono-tabular font-bold text-amber-300">
                Skill: {getCardSkillDisplay(inspectedCard)}
              </span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
