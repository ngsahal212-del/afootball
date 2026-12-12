import React, { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ArrowLeft,
  ChevronRight,
  Crown,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  POSITION_FILTER_OPTIONS,
  PositionFilterCode,
  getCanonicalPosition,
  getPackRoster,
} from '../data/cards';
import { CountryFlagSvg, getPlayerNationality } from '../data/nationalities';
import { TEAM_MAP } from '../data/teams';
import { PlayerCard } from '../types/game';
import { PlayerCardView } from './PlayerCardView';

interface PlayerMiniThumbProps {
  card: PlayerCard;
  onClick?: () => void;
}

const PlayerMiniThumb: React.FC<PlayerMiniThumbProps> = ({ card, onClick }) => {
  const team = TEAM_MAP[card.clubId];
  const primaryHex = team?.primaryColor ?? '#1D4ED8';
  const secondaryHex = team?.secondaryColor ?? '#F59E0B';
  const posLabel = getCanonicalPosition(card);

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative flex flex-col overflow-hidden rounded-xl border border-white/15 bg-[#07121E]/95 p-2 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-300/65"
    >
      <div className="flex items-center justify-between gap-1 mb-1.5">
        <span className="font-mono-tabular text-base font-extrabold text-amber-300 leading-none">
          {card.ovr}
        </span>
        <span className="font-mono-tabular text-[10px] font-extrabold text-cyan-200">
          {posLabel}
        </span>
      </div>

      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg border border-white/10 bg-black/50">
        {card.fullCardCrop ? (
          <img
            src={card.fullCardCrop.src}
            alt={card.name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            style={{
              objectPosition: `${card.fullCardCrop.posX}% ${card.fullCardCrop.posY}%`,
              transform: `scale(${card.fullCardCrop.scale})`,
              transformOrigin: `${card.fullCardCrop.posX}% ${card.fullCardCrop.posY}%`,
            }}
            draggable={false}
          />
        ) : card.portraitCrop ? (
          <img
            src={card.portraitCrop.src}
            alt={card.name}
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            style={{
              objectPosition: `${card.portraitCrop.posX}% ${card.portraitCrop.posY}%`,
              transform: `scale(${card.portraitCrop.scale})`,
              transformOrigin: `${card.portraitCrop.posX}% ${card.portraitCrop.posY}%`,
            }}
            draggable={false}
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center"
            style={{
              background: `radial-gradient(circle at 50% 35%, ${primaryHex}88 0%, rgba(7,12,20,0.95) 75%)`,
            }}
          >
            <svg viewBox="0 0 80 76" className="h-11 w-11" aria-hidden="true">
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
      </div>

      <p className="mt-1.5 font-display text-xs font-extrabold text-white truncate">
        {card.name}
      </p>
      <p className="text-[10px] text-slate-400 truncate">{card.clubName}</p>
    </button>
  );
};

interface PackBrowseBoxesProps {
  packName: string;
  featuredThree: PlayerCard[];
  packPlayers?: PlayerCard[];
  onShowMoreFeatured: () => void;
  onShowMoreAllPlayers: () => void;
}

export const PackBrowseBoxes: React.FC<PackBrowseBoxesProps> = ({
  packName,
  featuredThree,
  packPlayers,
  onShowMoreFeatured,
  onShowMoreAllPlayers,
}) => {
  const roster = packPlayers ?? getPackRoster('legendary');
  const topPreviewIds = useMemo(() => {
    const featuredIds = new Set(featuredThree.map((c) => c.id));
    return roster
      .filter((c) => !featuredIds.has(c.id))
      .sort((a, b) => b.ovr - a.ovr)
      .slice(0, 3);
  }, [featuredThree, roster]);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* BOX 1: FEATURED PLAYERS (BEST 3) */}
      <section
        aria-label={`${packName} Featured Players`}
        className="flex flex-col justify-between rounded-2xl border border-[#D4AF37]/50 bg-[#071312]/94 p-4 sm:p-5 shadow-[0_12px_36px_rgba(0,0,0,0.45)]"
      >
        <div className="space-y-3.5">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2">
              <Crown className="h-4 w-4 text-[#FDE047] shrink-0" />
              <div>
                <h3 className="font-display text-xl font-extrabold tracking-wide text-white leading-none">
                  FEATURED PLAYERS
                </h3>
                <p className="mt-0.5 text-[11px] text-amber-200/80">
                  {packName} · Best 3 Highlights
                </p>
              </div>
            </div>
            <span className="font-mono-tabular text-xs font-extrabold text-[#FDE047]">
              TOP 3
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {featuredThree.slice(0, 3).map((card) => (
              <PlayerMiniThumb key={card.id} card={card} onClick={onShowMoreFeatured} />
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onShowMoreFeatured}
          className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/75 bg-gradient-to-r from-[#D4AF37]/20 to-emerald-500/20 px-4 py-2 text-xs font-extrabold tracking-wider text-[#FDE047] uppercase transition-all hover:from-[#D4AF37] hover:to-amber-300 hover:text-slate-950"
        >
          <span>SHOW MORE</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </section>

      {/* BOX 2: ALL PLAYERS (100 PLAYERS) */}
      <section
        aria-label="All 100 Players"
        className="flex flex-col justify-between rounded-2xl border border-cyan-400/45 bg-[#061220]/94 p-4 sm:p-5 shadow-[0_12px_36px_rgba(0,0,0,0.45)]"
      >
        <div className="space-y-3.5">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-cyan-300 shrink-0" />
              <div>
                <h3 className="font-display text-xl font-extrabold tracking-wide text-white leading-none">
                  ALL PLAYERS
                </h3>
                <p className="mt-0.5 text-[11px] text-cyan-200/80">
                  Complete Unique Roster · All Positions
                </p>
              </div>
            </div>
            <span className="font-mono-tabular text-xs font-extrabold text-cyan-300">
              {roster.length} PLAYERS
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {topPreviewIds.map((card) => (
              <PlayerMiniThumb key={card.id} card={card} onClick={onShowMoreAllPlayers} />
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onShowMoreAllPlayers}
          className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-400 px-4 py-2 text-xs font-extrabold tracking-wider text-slate-950 uppercase shadow-[0_0_20px_rgba(34,211,238,0.28)] transition-all hover:brightness-110"
        >
          <span>SHOW MORE</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </section>
    </div>
  );
};

interface FeaturedPlayersDetailViewProps {
  packName: string;
  featuredThree: PlayerCard[];
  collectionIds: string[];
  onBack: () => void;
  onSpinPack?: () => void;
}

export const FeaturedPlayersDetailView: React.FC<FeaturedPlayersDetailViewProps> = ({
  packName,
  featuredThree,
  collectionIds,
  onBack,
  onSpinPack,
}) => {
  return (
    <div className="space-y-6 animate-[panelReveal_220ms_cubic-bezier(0.16,1,0.3,1)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-amber-400/45 bg-[#081512]/90 px-4 py-2 text-xs font-extrabold tracking-wider text-[#FDE047] uppercase transition-colors hover:bg-[#D4AF37] hover:text-slate-950"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to {packName}</span>
        </button>

        {onSpinPack && (
          <button
            type="button"
            onClick={onSpinPack}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-5 py-2 text-xs font-extrabold tracking-wider text-slate-950 uppercase hover:brightness-110"
          >
            <Sparkles className="h-4 w-4" />
            <span>Open {packName}</span>
          </button>
        )}
      </div>

      <div className="rounded-3xl border border-[#D4AF37]/50 bg-[#06110E]/95 p-5 sm:p-8 space-y-6 shadow-[0_24px_65px_rgba(0,0,0,0.65)]">
        <div className="border-b border-white/10 pb-4">
          <p className="text-xs font-bold tracking-[0.26em] text-[#FDE047] uppercase">
            {packName} · Best 3 Featured Stars
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-5xl font-extrabold text-white">
            FEATURED PLAYERS
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-300">
            Detailed scouting breakdown of the top 3 featured players included in the 100-player roster.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {featuredThree.map((card) => {
            const isOwned = collectionIds.includes(card.id);
            const posLabel = getCanonicalPosition(card);
            const statBars = [
              { label: 'PACE', val: card.pace },
              { label: 'SHOOTING', val: card.shooting },
              { label: 'PASSING', val: card.passing },
              { label: 'DRIBBLING', val: card.dribbling },
              { label: 'DEFENDING', val: card.defending },
            ];

            return (
              <div
                key={card.id}
                className="flex flex-col items-center rounded-2xl border border-white/12 bg-[#0A1815]/95 p-5 space-y-4"
              >
                <PlayerCardView
                  card={card}
                  size="lg"
                  showSkillPlaque
                  badgeText={isOwned ? 'SIGNED · IN MY CLUB' : 'FEATURED IN PACK'}
                />

                <div className="w-full space-y-3 border-t border-white/10 pt-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display text-2xl font-extrabold text-white">
                        {card.name}
                      </h2>
                      <p className="text-xs text-slate-300">
                        {card.clubName} · {posLabel} · #{card.number}
                      </p>
                    </div>
                    <span className="font-mono-tabular text-2xl font-extrabold text-[#FDE047]">
                      {card.ovr}
                    </span>
                  </div>

                  {card.specialSkill && (
                    <p className="text-xs font-semibold text-emerald-300">
                      Special Skill: <span className="text-white">{card.specialSkill}</span>
                    </p>
                  )}

                  <div className="space-y-1.5">
                    {statBars.map((stat) => (
                      <div key={stat.label} className="space-y-0.5">
                        <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                          <span className="text-slate-400">{stat.label}</span>
                          <span className="font-bold text-white">{stat.val}</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#D4AF37] to-emerald-400 transition-all duration-300"
                            style={{ width: `${Math.min(100, stat.val)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface AllPlayersCollectionViewProps {
  packName: string;
  players?: PlayerCard[];
  featuredThreeIds: string[];
  collectionIds: string[];
  onBack: () => void;
}

export const AllPlayersCollectionView: React.FC<AllPlayersCollectionViewProps> = ({
  packName,
  players,
  featuredThreeIds,
  collectionIds,
  onBack,
}) => {
  const roster = useMemo(() => players ?? getPackRoster('legendary'), [players]);
  const [searchQuery, setSearchQuery] = useState('');
  const [positionFilter, setPositionFilter] = useState<PositionFilterCode>('ALL');
  const [sortOrder, setSortOrder] = useState<'ovr-desc' | 'ovr-asc' | 'name-asc'>('ovr-desc');
  const [inspectedCard, setInspectedCard] = useState<PlayerCard | null>(null);

  const featuredSet = useMemo(() => new Set(featuredThreeIds), [featuredThreeIds]);

  const positionCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: roster.length };
    for (const card of roster) {
      const pos = getCanonicalPosition(card);
      counts[pos] = (counts[pos] ?? 0) + 1;
    }
    return counts;
  }, [roster]);

  const normalizeText = (text: string) =>
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[øØ]/g, 'o')
      .replace(/[đĐ]/g, 'd')
      .replace(/[łŁ]/g, 'l')
      .toLowerCase();

  const filteredPlayers = useMemo(() => {
    const q = normalizeText(searchQuery.trim());
    return roster.filter((card) => {
      if (positionFilter !== 'ALL' && getCanonicalPosition(card) !== positionFilter) {
        return false;
      }
      if (q) {
        const nat = getPlayerNationality(card);
        const hay = normalizeText(
          `${card.name} ${card.clubName} ${nat.country} ${getCanonicalPosition(card)}`
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      if (sortOrder === 'ovr-desc') return b.ovr - a.ovr || a.name.localeCompare(b.name);
      if (sortOrder === 'ovr-asc') return a.ovr - b.ovr || a.name.localeCompare(b.name);
      return a.name.localeCompare(b.name);
    });
  }, [roster, positionFilter, searchQuery, sortOrder]);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#040B16] text-slate-100 animate-[panelReveal_200ms_cubic-bezier(0.16,1,0.3,1)]">
      {/* Sticky Full-Screen Header + Search + Position Filters */}
      <header className="sticky top-0 z-30 border-b border-cyan-400/20 bg-[#040B16]/95 backdrop-blur-md">
        <div className="mx-auto max-w-[1440px] px-3 sm:px-6 py-2.5 sm:py-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 px-3.5 py-2 text-xs font-extrabold tracking-wider text-white uppercase shadow hover:brightness-110 shrink-0"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </button>
              <div className="min-w-0">
                <p className="text-[10px] font-bold tracking-[0.22em] text-cyan-300 uppercase truncate">
                  {packName} · Exclusive Pack Roster
                </p>
                <h1 className="font-display text-xl sm:text-3xl font-extrabold text-white leading-none truncate">
                  ALL {roster.length} PLAYERS
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Search by player name or country */}
              <div className="relative min-w-[190px] sm:w-60">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search player or country..."
                  aria-label="Search player name or country"
                  className="min-h-[38px] w-full rounded-xl border border-white/15 bg-[#0B192B] pl-8 pr-8 text-xs font-semibold text-white placeholder-slate-400 focus:border-cyan-400 focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Sort selector */}
              <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-[#0B192B] p-1">
                <ArrowDownUp className="ml-1.5 h-3.5 w-3.5 text-cyan-300 shrink-0" />
                {(
                  [
                    { id: 'ovr-desc', label: 'OVR High' },
                    { id: 'ovr-asc', label: 'OVR Low' },
                    { id: 'name-asc', label: 'A–Z' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSortOrder(opt.id)}
                    className={`rounded-lg px-2 py-1 text-[11px] font-extrabold transition-colors whitespace-nowrap ${
                      sortOrder === opt.id
                        ? 'bg-cyan-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <span className="font-mono-tabular text-xs font-bold text-slate-300 whitespace-nowrap">
                {filteredPlayers.length}/{roster.length}
              </span>
            </div>
          </div>

          {/* Horizontal Scrollable Position Filter Strip */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
            role="group"
            aria-label="Filter by position"
          >
            {POSITION_FILTER_OPTIONS.map((pos) => {
              const active = positionFilter === pos;
              const count = positionCounts[pos] ?? 0;
              return (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setPositionFilter(pos)}
                  className={`inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2.5 py-1 font-mono-tabular text-[11px] font-extrabold transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 shadow-[0_0_14px_rgba(34,211,238,0.35)]'
                      : 'border border-white/10 bg-[#0B192B] text-slate-300 hover:border-cyan-400/45 hover:text-white'
                  }`}
                >
                  <span>{pos}</span>
                  <span className={active ? 'text-slate-900/80' : 'text-slate-400'}>({count})</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Responsive Grid Container */}
      <main className="mx-auto max-w-[1440px] px-3 sm:px-6 py-4 sm:py-6">
        {filteredPlayers.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#091525] py-14 text-center space-y-3">
            <p className="font-display text-2xl font-bold text-white">No players match your filter</p>
            <p className="text-xs text-slate-400">
              Try clearing the search query or switching back to ALL positions.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setPositionFilter('ALL');
              }}
              className="rounded-xl bg-cyan-400 px-5 py-2 text-xs font-extrabold text-slate-950"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {filteredPlayers.map((card) => {
              const isFeatured = featuredSet.has(card.id);
              const isOwned = collectionIds.includes(card.id);
              return (
                <div
                  key={card.id}
                  className="transition-transform duration-200 hover:-translate-y-1"
                >
                  <PlayerCardView
                    card={card}
                    size="sm"
                    showSkillPlaque={Boolean(card.fullCardCrop)}
                    selected={isFeatured}
                    badgeText={
                      isFeatured
                        ? 'FEATURED'
                        : isOwned
                          ? 'IN MY CLUB'
                          : undefined
                    }
                    onClick={() => setInspectedCard(card)}
                  />
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Player Card Detail Inspector Modal */}
      {inspectedCard && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 overflow-y-auto"
          onClick={() => setInspectedCard(null)}
        >
          <div
            className="relative my-auto flex w-full max-w-lg flex-col items-center rounded-3xl border-2 border-cyan-400/50 bg-[#071322] p-6 sm:p-7 shadow-[0_0_70px_rgba(34,211,238,0.28)]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setInspectedCard(null)}
              aria-label="Close player details"
              className="absolute right-4 top-4 rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <PlayerCardView
              card={inspectedCard}
              size="lg"
              showSkillPlaque
              badgeText={
                collectionIds.includes(inspectedCard.id)
                  ? 'SIGNED · IN MY CLUB'
                  : 'AVAILABLE IN PACK'
              }
            />

            <div className="mt-4 w-full space-y-2 border-t border-white/10 pt-3 text-left">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl font-extrabold text-white">
                    {inspectedCard.name}
                  </h2>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-300">
                    <CountryFlagSvg
                      code={getPlayerNationality(inspectedCard).code}
                      title={getPlayerNationality(inspectedCard).country}
                      className="h-3 w-4"
                    />
                    <span className="font-semibold text-white">
                      {getPlayerNationality(inspectedCard).country}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{inspectedCard.clubName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{getCanonicalPosition(inspectedCard)}</span>
                  </div>
                </div>
                <span className="font-mono-tabular text-2xl font-extrabold text-[#FDE047] shrink-0">
                  {inspectedCard.ovr} OVR
                </span>
              </div>

              {inspectedCard.specialSkill && (
                <p className="text-xs font-bold text-emerald-300">
                  Special Skill: <span className="text-white">{inspectedCard.specialSkill}</span>
                </p>
              )}

              <div className="grid grid-cols-5 gap-2 pt-1 text-center font-mono-tabular text-xs">
                {[
                  { label: 'PAC', val: inspectedCard.pace },
                  { label: 'SHO', val: inspectedCard.shooting },
                  { label: 'PAS', val: inspectedCard.passing },
                  { label: 'DRI', val: inspectedCard.dribbling },
                  { label: 'DEF', val: inspectedCard.defending },
                ].map((s) => (
                  <div key={s.label} className="rounded-lg bg-white/5 py-1.5">
                    <span className="block text-[10px] text-slate-400">{s.label}</span>
                    <span className="font-extrabold text-white">{s.val}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
