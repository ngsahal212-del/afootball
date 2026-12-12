import React, { useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Coins,
  Gem,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  CARD_MAP,
  LEGENDS_FEATURED_IDS,
  LEGENDS_PACK_COST_10X_COINS,
  LEGENDS_PACK_COST_10X_GEMS,
  LEGENDS_PACK_COST_COINS,
  LEGENDS_PACK_COST_GEMS,
  LEGENDS_UCL_IMAGE,
  WORLDWIDE_SPECIAL_IMAGE,
  getFeaturedThreeForPack,
  rollLegendsSpecialPack,
  rollLegendsTenPack,
} from '../data/cards';
import { PlayerCard } from '../types/game';
import { useLegendsCountdown } from '../utils/countdown';
import { PackOpeningCinema } from './PackOpeningCinema';
import {
  AllPlayersCollectionView,
  FeaturedPlayersDetailView,
  PackBrowseBoxes,
} from './PackPlayerBrowser';
import { PlayerCardView } from './PlayerCardView';

export const LEGENDS_COLLAGE_IMAGE = LEGENDS_UCL_IMAGE;

interface LegendsPackPageProps {
  coins: number;
  gems: number;
  collectionIds: string[];
  muted?: boolean;
  onToggleMute?: () => void;
  onOpenLegendsPack: (
    currency: 'coins' | 'gems',
    cost: number,
    cards: PlayerCard[],
    duplicateCount: number
  ) => void;
  onGoToClub: () => void;
  onBackHome: () => void;
}

export const LegendsPackPage: React.FC<LegendsPackPageProps> = ({
  coins,
  gems,
  collectionIds,
  muted,
  onToggleMute,
  onOpenLegendsPack,
  onGoToClub,
  onBackHome,
}) => {
  const countdown = useLegendsCountdown();
  const [browseMode, setBrowseMode] = useState<'pack' | 'featured' | 'all-players'>('pack');
  const [localMuted, setLocalMuted] = useState(() => soundEngine.isMuted());
  const [cinemaSession, setCinemaSession] = useState<{
    cards: PlayerCard[];
    duplicateCount: number;
    countLabel: string;
  } | null>(null);

  const effectiveMuted = muted ?? localMuted;
  const handleToggleMute = () => {
    if (onToggleMute) {
      onToggleMute();
    } else {
      const next = !localMuted;
      soundEngine.setMuted(next);
      setLocalMuted(next);
    }
  };

  const featuredThree = getFeaturedThreeForPack('legendary');
  const featuredCards = LEGENDS_FEATURED_IDS.map((id) => CARD_MAP[id]).filter(Boolean);
  const ownedEventCount = featuredCards.filter((c) => collectionIds.includes(c.id)).length;

  const can1xCoins = coins >= LEGENDS_PACK_COST_COINS && !cinemaSession;
  const can10xCoins = coins >= LEGENDS_PACK_COST_10X_COINS && !cinemaSession;
  const can1xGems = gems >= LEGENDS_PACK_COST_GEMS && !cinemaSession;
  const can10xGems = gems >= LEGENDS_PACK_COST_10X_GEMS && !cinemaSession;

  const triggerDraw = (count: 1 | 10, currency: 'coins' | 'gems') => {
    const cost =
      count === 1
        ? currency === 'coins'
          ? LEGENDS_PACK_COST_COINS
          : LEGENDS_PACK_COST_GEMS
        : currency === 'coins'
          ? LEGENDS_PACK_COST_10X_COINS
          : LEGENDS_PACK_COST_10X_GEMS;

    if (currency === 'coins' && coins < cost) return;
    if (currency === 'gems' && gems < cost) return;

    const pulledCards = count === 10 ? rollLegendsTenPack() : [rollLegendsSpecialPack(false)];
    const seen = new Set(collectionIds);
    let duplicateCount = 0;
    for (const c of pulledCards) {
      if (seen.has(c.id)) duplicateCount += 1;
      else seen.add(c.id);
    }

    onOpenLegendsPack(currency, cost, pulledCards, duplicateCount);
    setCinemaSession({
      cards: pulledCards,
      duplicateCount,
      countLabel: count === 10 ? '10-Player Draw' : '1-Player Draw',
    });
  };

  if (browseMode === 'featured') {
    return (
      <FeaturedPlayersDetailView
        packName="LEGENDS SPECIAL PACK"
        featuredThree={featuredThree}
        collectionIds={collectionIds}
        onBack={() => setBrowseMode('pack')}
        onSpinPack={() => setBrowseMode('pack')}
      />
    );
  }

  if (browseMode === 'all-players') {
    return (
      <AllPlayersCollectionView
        packName="LEGENDS SPECIAL PACK"
        featuredThreeIds={featuredThree.map((c) => c.id)}
        collectionIds={collectionIds}
        onBack={() => setBrowseMode('pack')}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-[#071612]/90 px-4 py-2 text-xs font-bold tracking-wider text-emerald-200 uppercase transition-colors hover:border-emerald-300 hover:bg-[#0D2720]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Home</span>
        </button>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-[#081322]/90 px-3.5 py-2 text-xs font-mono-tabular font-bold text-white">
            <Coins className="h-4 w-4 text-amber-400" />
            <span>{coins.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-[#081322]/90 px-3.5 py-2 text-xs font-mono-tabular font-bold text-white">
            <Gem className="h-4 w-4 text-cyan-300" />
            <span>{gems.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* LARGE PROMOTIONAL BANNER (Reference Image 2/3: Worldwide Special + Legends Stadium) */}
      <div className="relative overflow-hidden rounded-3xl border-2 border-emerald-400/45 bg-[#050E0B] shadow-[0_24px_65px_rgba(0,0,0,0.72)]">
        <div className="relative min-h-[300px] sm:min-h-[360px]">
          <img
            src={WORLDWIDE_SPECIAL_IMAGE}
            alt="Worldwide Special Legends Event Draw"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center sm:object-right"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#040B09]/96 via-[#061812]/78 to-[#040B09]/20" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#040B09]/95 via-transparent to-transparent" />

          <div className="relative z-10 flex h-full flex-col justify-between p-6 sm:p-9 lg:max-w-2xl">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular font-bold text-emerald-300">
                <span>LIMITED PLAYER DRAW</span>
                <span aria-hidden="true">/</span>
                <span className="inline-flex items-center gap-1.5 text-amber-300">
                  <Clock className="h-3.5 w-3.5 text-amber-300" />
                  Ends in: {countdown.formatted}
                </span>
              </div>

              <h1 className="font-display text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[0.94]">
                LEGENDS SPECIAL PACK
              </h1>
              <p className="font-display text-lg sm:text-xl font-bold tracking-[0.16em] text-emerald-300 uppercase">
                WORLDWIDE SPECIAL &amp; WORLD CLASSICS DRAW
              </p>
              <p className="max-w-xl text-sm text-slate-200 leading-relaxed">
                Sign Cristiano Ronaldo (107), Lionel Messi (106), Neymar Jr (106), Kylian Mbappé
                (106), Pelé (102), and Cruyff (101) for 100 Coins (1x) or 900 Coins (10x). Every
                10-Player draw guarantees a 95+ OVR Legend or Iconic star!
              </p>
            </div>

            {/* 1-PLAYER & 10-PLAYER OPENING OPTIONS */}
            <div className="mt-6 space-y-2.5">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={!can1xCoins}
                  onClick={() => triggerDraw(1, 'coins')}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-5 py-2.5 text-sm font-extrabold tracking-wide text-slate-950 uppercase shadow-[0_0_24px_rgba(16,185,129,0.4)] hover:brightness-110 disabled:opacity-45 disabled:shadow-none"
                >
                  <Coins className="h-4 w-4" />
                  <span>Open 1 Player · {LEGENDS_PACK_COST_COINS.toLocaleString()}</span>
                </button>

                <button
                  type="button"
                  disabled={!can10xCoins}
                  onClick={() => triggerDraw(10, 'coins')}
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#FDE047] via-amber-400 to-emerald-400 px-6 py-2.5 text-sm font-extrabold tracking-wide text-slate-950 uppercase shadow-[0_0_28px_rgba(250,204,21,0.45)] hover:brightness-110 disabled:opacity-45 disabled:shadow-none"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Open 10 Players · {LEGENDS_PACK_COST_10X_COINS.toLocaleString()}</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <button
                  type="button"
                  disabled={!can1xGems}
                  onClick={() => triggerDraw(1, 'gems')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-[#081A2E]/90 px-3.5 py-1.5 font-bold text-cyan-200 hover:bg-cyan-400 hover:text-slate-950 disabled:opacity-45"
                >
                  <Gem className="h-3.5 w-3.5" />
                  <span>1 Player · {LEGENDS_PACK_COST_GEMS} Gems</span>
                </button>
                <button
                  type="button"
                  disabled={!can10xGems}
                  onClick={() => triggerDraw(10, 'gems')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/45 bg-[#081A2E]/90 px-3.5 py-1.5 font-bold text-cyan-200 hover:bg-cyan-400 hover:text-slate-950 disabled:opacity-45"
                >
                  <Gem className="h-3.5 w-3.5" />
                  <span>10 Players · {LEGENDS_PACK_COST_10X_GEMS} Gems</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* TWO-LEVEL BROWSING BOXES: FEATURED PLAYERS (BEST 3) & ALL PLAYERS (100 PLAYERS) */}
      <PackBrowseBoxes
        packName="LEGENDS SPECIAL PACK"
        featuredThree={featuredThree}
        onShowMoreFeatured={() => setBrowseMode('featured')}
        onShowMoreAllPlayers={() => setBrowseMode('all-players')}
      />

      {/* PACK DETAILS & PROBABILITY BREAKDOWN */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#081410]/92 p-4">
          <p className="text-xs font-bold text-[#FDE047] uppercase">Iconic &amp; Legend Pool</p>
          <p className="mt-1 font-mono-tabular text-3xl font-extrabold text-white">45%</p>
          <p className="mt-1 text-xs text-slate-300">
            C. Ronaldo 107, Messi 106, Neymar Jr 106, Mbappé 106, Pelé 102, Cruyff 101, Puskás 100.
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-400/35 bg-[#081410]/92 p-4">
          <p className="text-xs font-bold text-emerald-300 uppercase">Special Edition Boost</p>
          <p className="mt-1 font-mono-tabular text-3xl font-extrabold text-white">25%</p>
          <p className="mt-1 text-xs text-slate-300">
            94–99 OVR Worldwide Stars (Batistuta 99, Owen 98, Bergkamp 96, Haaland Titan).
          </p>
        </div>
        <div className="rounded-2xl border border-amber-400/35 bg-[#081410]/92 p-4">
          <p className="text-xs font-bold text-amber-300 uppercase">10-Player Guarantee</p>
          <p className="mt-1 font-mono-tabular text-3xl font-extrabold text-white">100%</p>
          <p className="mt-1 text-xs text-slate-300">
            Every 900 Coin 10-player draw guarantees at least 1 featured 95–107 OVR Legend card.
          </p>
        </div>
      </div>

      {/* FEATURED PLAYER CARDS & EVENT COLLECTION */}
      <div className="rounded-2xl border border-emerald-400/25 bg-[#07120F]/92 p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-[#FDE047]" />
            <div>
              <h2 className="font-display text-2xl font-extrabold text-white">
                FEATURED EVENT COLLECTION ({ownedEventCount}/{featuredCards.length})
              </h2>
              <p className="text-xs text-slate-300">
                Every signed player card is saved permanently in My Club for 11v11 matches.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToClub}
            className="rounded-lg bg-gradient-to-r from-emerald-400 to-teal-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:brightness-110"
          >
            Equip in My Club
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {featuredCards.map((card) => {
            const owned = collectionIds.includes(card.id);
            return (
              <div key={card.id} className={owned ? '' : 'opacity-80'}>
                <PlayerCardView
                  card={card}
                  size="sm"
                  showSkillPlaque
                  badgeText={owned ? 'SIGNED · IN MY CLUB' : 'AVAILABLE IN DRAW'}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* CINEMATIC 3D STADIUM PACK OPENING */}
      {cinemaSession && (
        <PackOpeningCinema
          packId="legendary"
          packName={`Legends Special Pack · ${cinemaSession.countLabel}`}
          cards={cinemaSession.cards}
          duplicateCount={cinemaSession.duplicateCount}
          dupCoinBonusTotal={cinemaSession.duplicateCount * 40}
          muted={effectiveMuted}
          onToggleMute={handleToggleMute}
          onClose={() => setCinemaSession(null)}
          onGoToClub={onGoToClub}
        />
      )}
    </div>
  );
};
