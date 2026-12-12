import React, { useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import {
  LEGENDS_PACK_COST_10X_COINS,
  LEGENDS_PACK_COST_10X_GEMS,
  LEGENDS_PACK_COST_COINS,
  LEGENDS_PACK_COST_GEMS,
  LEGENDS_UCL_IMAGE,
  PACK_TIERS,
  getFeaturedThreeForPack,
  getPackRoster,
  rollLegendsSpecialPack,
  rollLegendsTenPack,
} from '../data/cards';
import { PlayerCard } from '../types/game';
import { useViewportMode } from '../utils/viewport';
import { CompactPackBanner } from './CompactPackBanner';
import { PackOpeningCinema } from './PackOpeningCinema';
import { AllPlayersCollectionView } from './PackPlayerBrowser';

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
  const { isMobileLandscape } = useViewportMode();
  const [showAllPlayers, setShowAllPlayers] = useState(false);
  const [drawsUsed, setDrawsUsed] = useState(0);
  const [localMuted, setLocalMuted] = useState(() => soundEngine.isMuted());
  const [lastWonCard, setLastWonCard] = useState<{
    card: PlayerCard;
    isDuplicate: boolean;
    dupBonus: number;
  } | null>(null);
  const [cinemaSession, setCinemaSession] = useState<{
    cards: PlayerCard[];
    duplicateCount: number;
    countLabel: string;
    highlightCard: PlayerCard;
    isDuplicateSingle: boolean;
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

  const legendaryPackDef = PACK_TIERS.find((p) => p.id === 'legendary') ?? PACK_TIERS[3];
  const legendaryRoster = getPackRoster('legendary');
  const featuredThree = getFeaturedThreeForPack('legendary');
  const drawRemaining = Math.max(0, legendaryRoster.length - (drawsUsed % legendaryRoster.length));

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
    const bestPulled = [...pulledCards].sort((a, b) => b.ovr - a.ovr)[0] ?? pulledCards[0];

    setDrawsUsed((prev) => prev + count);
    onOpenLegendsPack(currency, cost, pulledCards, duplicateCount);
    setCinemaSession({
      cards: pulledCards,
      duplicateCount,
      countLabel: count === 10 ? '10-Player Draw' : '1-Player Draw',
      highlightCard: bestPulled,
      isDuplicateSingle: collectionIds.includes(bestPulled.id),
    });
  };

  return (
    <div
      className={
        isMobileLandscape ? 'flex flex-col h-full min-h-[245px] flex-1 overflow-hidden' : ''
      }
    >
      <CompactPackBanner
        pack={{
          ...legendaryPackDef,
          cost: LEGENDS_PACK_COST_COINS,
          cost10x: LEGENDS_PACK_COST_10X_COINS,
        }}
        titleOverride="Legends Special Pack"
        rarityLabel="Special Event"
        featuredThree={featuredThree}
        collectionIds={collectionIds}
        coins={coins}
        gems={gems}
        drawRemaining={drawRemaining}
        drawTotal={legendaryRoster.length}
        gemCost1x={LEGENDS_PACK_COST_GEMS}
        gemCost10x={LEGENDS_PACK_COST_10X_GEMS}
        disabled={!!cinemaSession}
        muted={effectiveMuted}
        lastWonCard={lastWonCard}
        onSpin1x={() => triggerDraw(1, 'coins')}
        onSpin10x={() => triggerDraw(10, 'coins')}
        onSpin1xGems={() => triggerDraw(1, 'gems')}
        onSpin10xGems={() => triggerDraw(10, 'gems')}
        onSeeAll={() => setShowAllPlayers(true)}
        onClose={onBackHome}
        onGoToClub={onGoToClub}
        onToggleMute={handleToggleMute}
      />

      {showAllPlayers && (
        <AllPlayersCollectionView
          packName="LEGENDS SPECIAL PACK"
          players={legendaryRoster}
          featuredThreeIds={featuredThree.map((c) => c.id)}
          collectionIds={collectionIds}
          onBack={() => setShowAllPlayers(false)}
        />
      )}

      {cinemaSession && (
        <PackOpeningCinema
          packId="legendary"
          packName={`Legends Special Pack · ${cinemaSession.countLabel}`}
          cards={cinemaSession.cards}
          duplicateCount={cinemaSession.duplicateCount}
          dupCoinBonusTotal={cinemaSession.duplicateCount * 40}
          muted={effectiveMuted}
          onToggleMute={handleToggleMute}
          onClose={() => {
            const done = cinemaSession;
            setCinemaSession(null);
            if (done) {
              setLastWonCard({
                card: done.highlightCard,
                isDuplicate: done.isDuplicateSingle,
                dupBonus: done.duplicateCount * 40,
              });
            }
          }}
          onGoToClub={onGoToClub}
        />
      )}
    </div>
  );
};
