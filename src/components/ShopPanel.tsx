import React, { useEffect, useRef, useState } from 'react';
import { Gem, Gift, Sparkles, Zap } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  PACK_TIERS,
  getFeaturedThreeForPack,
  getPackRoster,
  rollCardFromPack,
  rollTenCardsFromPack,
} from '../data/cards';
import { MainSection, PackTierId, PlayerCard } from '../types/game';
import { useViewportMode } from '../utils/viewport';
import { CompactPackBanner } from './CompactPackBanner';
import { PackOpeningCinema } from './PackOpeningCinema';
import { AllPlayersCollectionView } from './PackPlayerBrowser';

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
  const { isMobileLandscape } = useViewportMode();
  const [selectedPackId, setSelectedPackId] = useState<PackTierId>('legendary');
  const [shopMode, setShopMode] = useState<'packs' | 'gems'>('packs');
  const [showAllPlayers, setShowAllPlayers] = useState(false);
  const [drawsUsedByPack, setDrawsUsedByPack] = useState<Record<string, number>>({});
  const [localMuted, setLocalMuted] = useState(() => soundEngine.isMuted());
  const [lastWonCard, setLastWonCard] = useState<{
    card: PlayerCard;
    isDuplicate: boolean;
    dupBonus: number;
  } | null>(null);
  const [cinemaSession, setCinemaSession] = useState<{
    packId: PackTierId;
    packName: string;
    cards: PlayerCard[];
    duplicateCount: number;
    dupCoinBonusTotal: number;
    highlightCard: PlayerCard;
    isDuplicateSingle: boolean;
    dupBonusSingle: number;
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

  const selectedPack = PACK_TIERS.find((p) => p.id === selectedPackId) ?? PACK_TIERS[3];
  const packRoster = getPackRoster(selectedPackId);
  const featuredThree = getFeaturedThreeForPack(selectedPackId);
  const drawsUsed = drawsUsedByPack[selectedPackId] ?? 0;
  const drawRemaining = Math.max(0, packRoster.length - (drawsUsed % packRoster.length));

  const handleBuyPack = () => {
    if (coins < selectedPack.cost || cinemaSession) return;
    const card = rollCardFromPack(selectedPack.id);
    const isDuplicate = collectionIds.includes(card.id);
    const dupBonusPerCard = selectedPack.cost >= 1500 ? 150 : 40;

    setDrawsUsedByPack((prev) => ({
      ...prev,
      [selectedPack.id]: (prev[selectedPack.id] ?? 0) + 1,
    }));
    onOpenPack(selectedPack.id, selectedPack.cost, card, isDuplicate);
    setCinemaSession({
      packId: selectedPack.id,
      packName: selectedPack.name,
      cards: [card],
      duplicateCount: isDuplicate ? 1 : 0,
      dupCoinBonusTotal: isDuplicate ? dupBonusPerCard : 0,
      highlightCard: card,
      isDuplicateSingle: isDuplicate,
      dupBonusSingle: isDuplicate ? dupBonusPerCard : 0,
    });
  };

  const handleBuyTenPack = () => {
    if (coins < selectedPack.cost10x || cinemaSession) return;
    const cards = rollTenCardsFromPack(selectedPack.id);
    const seen = new Set(collectionIds);
    let duplicateCount = 0;
    for (const c of cards) {
      if (seen.has(c.id)) duplicateCount += 1;
      else seen.add(c.id);
    }
    const dupBonusPerCard = selectedPack.cost10x >= 3000 ? 150 : 40;
    const bestPulled = [...cards].sort((a, b) => b.ovr - a.ovr)[0] ?? cards[0];

    setDrawsUsedByPack((prev) => ({
      ...prev,
      [selectedPack.id]: (prev[selectedPack.id] ?? 0) + 10,
    }));
    onOpenMultiPack(selectedPack.id, selectedPack.cost10x, cards, duplicateCount);
    setCinemaSession({
      packId: selectedPack.id,
      packName: `${selectedPack.name} (10x)`,
      cards,
      duplicateCount,
      dupCoinBonusTotal: duplicateCount * dupBonusPerCard,
      highlightCard: bestPulled,
      isDuplicateSingle: collectionIds.includes(bestPulled.id),
      dupBonusSingle: duplicateCount * dupBonusPerCard,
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

  return (
    <div
      className={
        isMobileLandscape && shopMode === 'packs'
          ? 'flex h-full min-h-[245px] flex-1 flex-col gap-1.5 overflow-hidden'
          : 'space-y-4'
      }
    >
      {/* COMPACT STORE HEADER + 6 PACK CATEGORY CHIPS */}
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        {shopMode === 'packs' ? (
          <div className="flex flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {PACK_TIERS.map((pack) => {
              const active = pack.id === selectedPackId;
              return (
                <button
                  key={pack.id}
                  type="button"
                  disabled={!!cinemaSession}
                  onClick={() => {
                    setSelectedPackId(pack.id);
                    setLastWonCard(null);
                  }}
                  className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 font-display text-xs sm:text-sm font-extrabold transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-cyan-300 bg-gradient-to-r from-[#0B2239] to-[#0E3148] text-white shadow-[0_0_16px_rgba(34,211,238,0.28)]'
                      : 'border-white/15 bg-[#07111C]/90 text-slate-300 hover:border-white/35 hover:text-white'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: pack.accentHex }}
                  />
                  <span>{pack.name}</span>
                  <span className="font-mono-tabular text-[10px] font-bold text-amber-300">
                    {pack.cost}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-white">
            GEM EXCHANGE &amp; BOOSTERS
          </h1>
        )}

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-[#07111C]/90 p-0.5">
            <button
              type="button"
              onClick={() => setShopMode('packs')}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-colors whitespace-nowrap ${
                shopMode === 'packs'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Pack Shop
            </button>
            <button
              type="button"
              onClick={() => setShopMode('gems')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-colors whitespace-nowrap ${
                shopMode === 'gems'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Gem className="h-3 w-3" />
              <span>Gem Exchange</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => onNavigateSection('legend-pack')}
            className="inline-flex items-center gap-1 rounded-xl border border-amber-400/45 bg-[#191507] px-2.5 py-1.5 text-[11px] font-extrabold text-amber-300 hover:bg-amber-400 hover:text-slate-950 whitespace-nowrap"
          >
            <Sparkles className="h-3 w-3" />
            <span>Legends Event</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateSection('spin')}
            className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-emerald-400/40 bg-[#081A14] px-2.5 py-1.5 text-[11px] font-extrabold text-emerald-300 hover:bg-emerald-400 hover:text-slate-950 whitespace-nowrap"
          >
            <Gift className="h-3 w-3" />
            <span>Daily Wheel</span>
          </button>
        </div>
      </div>

      {/* COMPACT EFOOTBALL PACK SHOP VIEW */}
      {shopMode === 'packs' && (
        <div className={isMobileLandscape ? 'flex-1 min-h-0' : ''}>
          <CompactPackBanner
            pack={selectedPack}
            titleOverride={
              selectedPackId === 'iconic'
                ? 'World Classics'
                : selectedPackId === 'special'
                  ? 'Worldwide Special'
                  : selectedPack.name
            }
            featuredThree={featuredThree}
            collectionIds={collectionIds}
            coins={coins}
            drawRemaining={drawRemaining}
            drawTotal={packRoster.length}
            disabled={!!cinemaSession}
            muted={effectiveMuted}
            lastWonCard={lastWonCard}
            onSpin1x={handleBuyPack}
            onSpin10x={handleBuyTenPack}
            onSeeAll={() => setShowAllPlayers(true)}
            onClose={() => onNavigateSection('home')}
            onGoToClub={onGoToClub}
            onOpenWheel={() => onNavigateSection('spin')}
            onToggleMute={handleToggleMute}
          />
        </div>
      )}

      {/* GEM EXCHANGE & CLUB BOOSTERS */}
      {shopMode === 'gems' && (
        <div className="rounded-2xl border border-cyan-400/20 bg-[#081220]/92 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                Convert Gems to Coins &amp; XP
              </h2>
              <p className="text-xs text-slate-300">
                Use earned Gems from Missions &amp; Events for Club Coins and Manager XP.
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
      )}

      {/* FULL-SCREEN SEE ALL 100 PLAYERS VIEW */}
      {showAllPlayers && (
        <AllPlayersCollectionView
          packName={selectedPack.name}
          players={packRoster}
          featuredThreeIds={featuredThree.map((c) => c.id)}
          collectionIds={collectionIds}
          onBack={() => setShowAllPlayers(false)}
        />
      )}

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
          onClose={() => {
            const done = cinemaSession;
            setCinemaSession(null);
            if (done) {
              setLastWonCard({
                card: done.highlightCard,
                isDuplicate: done.isDuplicateSingle,
                dupBonus: done.dupBonusSingle,
              });
            }
          }}
          onGoToClub={onGoToClub}
        />
      )}
    </div>
  );
};
