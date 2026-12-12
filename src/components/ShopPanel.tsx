import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Coins, Gem, Gift, Users, Zap } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  LEGENDS_PACK_COST_GEMS,
  PACK_TIERS,
  PLAYER_CARDS,
  getFeaturedThreeForPack,
  rollCardFromPack,
  rollTenCardsFromPack,
} from '../data/cards';
import { MainSection, PackTierId, PlayerCard } from '../types/game';
import { LEGENDS_COLLAGE_IMAGE } from './LegendsPackPage';
import { PackOpeningCinema } from './PackOpeningCinema';
import { AllPlayersCollectionView, FeaturedPlayersDetailView } from './PackPlayerBrowser';

interface ShopPanelProps {
  coins: number;
  gems: number;
  collectionIds: string[];
  muted?: boolean;
  onToggleMute?: () => void;
  onOpenPack: (packId: PackTierId, cost: number, card: PlayerCard, isDuplicate: boolean) => void;
  onOpenMultiPack: (
    packId: PackTierId,
    cost: number,
    cards: PlayerCard[],
    duplicateCount: number
  ) => void;
  onExchangeGems: (gemCost: number, coinsGain: number, xpGain: number, label: string) => void;
  onNavigateSection: (section: MainSection) => void;
  onGoToClub?: () => void;
}

export const ShopPanel: React.FC<ShopPanelProps> = ({
  coins,
  gems,
  collectionIds,
  muted,
  onToggleMute,
  onOpenPack,
  onOpenMultiPack,
  onExchangeGems,
  onNavigateSection,
  onGoToClub,
}) => {
  const [browseState, setBrowseState] = useState<{
    packId: PackTierId;
    mode: 'featured' | 'all-players';
  } | null>(null);
  const [localMuted, setLocalMuted] = useState(() => soundEngine.isMuted());
  const [cinemaSession, setCinemaSession] = useState<{
    packId: PackTierId;
    packName: string;
    cards: PlayerCard[];
    duplicateCount: number;
    dupCoinBonusTotal: number;
  } | null>(null);
  const [shopNotice, setShopNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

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

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const handleBuyPack = (packId: PackTierId, cost: number, packName: string) => {
    if (coins < cost || cinemaSession) return;
    const card = rollCardFromPack(packId);
    const isDuplicate = collectionIds.includes(card.id);
    const dupBonusPerCard = cost >= 1500 ? 150 : 40;
    onOpenPack(packId, cost, card, isDuplicate);
    setCinemaSession({
      packId,
      packName,
      cards: [card],
      duplicateCount: isDuplicate ? 1 : 0,
      dupCoinBonusTotal: isDuplicate ? dupBonusPerCard : 0,
    });
  };

  const handleBuyTenPack = (packId: PackTierId, cost10x: number, packName: string) => {
    if (coins < cost10x || cinemaSession) return;
    const cards = rollTenCardsFromPack(packId);
    const seen = new Set(collectionIds);
    let duplicateCount = 0;
    for (const c of cards) {
      if (seen.has(c.id)) duplicateCount += 1;
      else seen.add(c.id);
    }
    const dupBonusPerCard = cost10x >= 3000 ? 150 : 40;
    onOpenMultiPack(packId, cost10x, cards, duplicateCount);
    setCinemaSession({
      packId,
      packName: `${packName} (10x)`,
      cards,
      duplicateCount,
      dupCoinBonusTotal: duplicateCount * dupBonusPerCard,
    });
  };

  const handleGemBundle = (gemCost: number, coinsGain: number, xpGain: number, label: string) => {
    if (gems < gemCost) return;
    onExchangeGems(gemCost, coinsGain, xpGain, label);
    setShopNotice(`Redeemed ${label}!`);
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      noticeTimerRef.current = null;
      setShopNotice(null);
    }, 2600);
  };

  if (browseState) {
    const targetPack = PACK_TIERS.find((p) => p.id === browseState.packId) ?? PACK_TIERS[0];
    const featuredThree = getFeaturedThreeForPack(targetPack.id);
    if (browseState.mode === 'featured') {
      return (
        <FeaturedPlayersDetailView
          packName={targetPack.name}
          featuredThree={featuredThree}
          collectionIds={collectionIds}
          onBack={() => setBrowseState(null)}
          onSpinPack={() => setBrowseState(null)}
        />
      );
    }
    return (
      <AllPlayersCollectionView
        packName={targetPack.name}
        featuredThreeIds={featuredThree.map((c) => c.id)}
        collectionIds={collectionIds}
        onBack={() => setBrowseState(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-cyan-300 uppercase">
            In-Game Club Store · Earned Coins &amp; Gems Only
          </p>
          <h1 className="mt-1 font-display text-4xl font-extrabold text-white">SHOP</h1>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-[#081322]/90 px-3.5 py-2 text-xs font-mono-tabular font-bold text-white">
            <Coins className="h-4 w-4 text-amber-400" />
            <span>{coins.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-[#081322]/90 px-3.5 py-2 text-xs font-mono-tabular font-bold text-white">
            <Gem className="h-4 w-4 text-cyan-300" />
            <span>{gems.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* FEATURED PACK BANNER SHORTCUT */}
      <div
        onClick={() => onNavigateSection('legend-pack')}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && onNavigateSection('legend-pack')}
        className="group relative cursor-pointer overflow-hidden rounded-2xl border border-cyan-400/45 bg-[#06101F] p-5 sm:p-6 transition-all hover:border-cyan-300"
      >
        <img
          src={LEGENDS_COLLAGE_IMAGE}
          alt="Legends Special Pack"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-40 transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#050C18]/95 via-[#061326]/80 to-transparent" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-widest text-cyan-300 uppercase">
              Featured Event Pack
            </p>
            <h2 className="mt-1 font-display text-3xl font-extrabold text-white">
              LEGENDS SPECIAL PACK
            </h2>
            <p className="mt-1 text-xs text-slate-200">
              Sign 95–107 OVR Legends (C. Ronaldo 107, Messi 106, Neymar Jr 106, Mbappé 106) for
              100 / 900 Coins or {LEGENDS_PACK_COST_GEMS} Gems.
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-400 px-5 py-2.5 text-xs font-extrabold tracking-wider text-slate-950 uppercase">
            <span>View Pack Details</span>
            <ArrowRight className="h-4 w-4" />
          </span>
        </div>
      </div>

      {/* COIN PACK STORE */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-white">Scout Packs (Club Coins)</h2>
          <button
            type="button"
            onClick={() => onNavigateSection('spin')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300 hover:text-emerald-200"
          >
            <Gift className="h-4 w-4" />
            <span>Open Daily Free Spin</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {PACK_TIERS.map((pack) => {
            const affordable1x = coins >= pack.cost;
            const affordable10x = coins >= pack.cost10x;
            return (
              <div
                key={pack.id}
                className="flex flex-col justify-between rounded-xl border bg-[#081220]/92 p-4"
                style={{ borderColor: `${pack.accentHex}55` }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-xl font-extrabold text-white">
                      {pack.name}
                    </h3>
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: pack.accentHex }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-slate-300">{pack.description}</p>

                  <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0C1828] px-2.5 py-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setBrowseState({ packId: pack.id, mode: 'featured' })}
                      className="font-bold text-amber-300 hover:text-amber-200 underline-offset-2 hover:underline whitespace-nowrap"
                    >
                      Featured 3 · Show More
                    </button>
                    <button
                      type="button"
                      onClick={() => setBrowseState({ packId: pack.id, mode: 'all-players' })}
                      className="inline-flex items-center gap-1 font-mono-tabular font-bold text-cyan-300 hover:text-cyan-200 underline-offset-2 hover:underline whitespace-nowrap"
                    >
                      <Users className="h-3 w-3" />
                      <span>{PLAYER_CARDS.length} Players</span>
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                  <div className="flex items-center gap-1 font-mono-tabular text-xs font-bold text-amber-300">
                    <Coins className="h-3.5 w-3.5" />
                    <span>
                      {pack.cost.toLocaleString()} / {pack.cost10x.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={!affordable1x}
                      onClick={() => handleBuyPack(pack.id, pack.cost, pack.name)}
                      className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-500"
                    >
                      1x · {pack.cost}
                    </button>
                    <button
                      type="button"
                      disabled={!affordable10x}
                      onClick={() => handleBuyTenPack(pack.id, pack.cost10x, pack.name)}
                      className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300 disabled:bg-slate-800 disabled:text-slate-500"
                    >
                      10x · {pack.cost10x}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* GEM EXCHANGE & CLUB BOOSTERS */}
      <div className="rounded-2xl border border-cyan-400/20 bg-[#081220]/92 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              Gem Exchange &amp; Training Boosters
            </h2>
            <p className="text-xs text-slate-300">
              Convert earned Gems from Missions &amp; Events into Club Coins and Manager XP.
            </p>
          </div>
          {shopNotice && (
            <span className="rounded-lg bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
              {shopNotice}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { label: 'Coin Vault S', gemCost: 50, coinsGain: 750, xpGain: 100 },
            { label: 'Coin Vault L', gemCost: 120, coinsGain: 2000, xpGain: 250 },
            { label: 'Manager XP Boost', gemCost: 80, coinsGain: 400, xpGain: 650 },
          ].map((b) => (
            <div
              key={b.label}
              className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#0C1829] p-4"
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-white">{b.label}</h3>
                  <Zap className="h-4 w-4 text-cyan-300" />
                </div>
                <p className="mt-1 font-mono-tabular text-xs text-slate-300">
                  +{b.coinsGain.toLocaleString()} Coins · +{b.xpGain} XP
                </p>
              </div>
              <button
                type="button"
                disabled={gems < b.gemCost}
                onClick={() => handleGemBundle(b.gemCost, b.coinsGain, b.xpGain, b.label)}
                className="mt-4 flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg bg-cyan-400 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-cyan-300 disabled:bg-slate-800 disabled:text-slate-500"
              >
                <Gem className="h-3.5 w-3.5" />
                <span>Redeem · {b.gemCost} Gems</span>
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* CINEMATIC 3D STADIUM PACK WALKOUT */}
      {cinemaSession && (
        <PackOpeningCinema
          packId={cinemaSession.packId}
          packName={cinemaSession.packName}
          cards={cinemaSession.cards}
          duplicateCount={cinemaSession.duplicateCount}
          dupCoinBonusTotal={cinemaSession.dupCoinBonusTotal}
          muted={effectiveMuted}
          onToggleMute={handleToggleMute}
          onClose={() => setCinemaSession(null)}
          onGoToClub={onGoToClub}
        />
      )}
    </div>
  );
};
