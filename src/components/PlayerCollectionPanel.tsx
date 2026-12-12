import React, { useState } from 'react';
import { Shield, Sparkles } from 'lucide-react';
import { CARD_MAP, PLAYER_CARDS } from '../data/cards';
import { CardRarity } from '../types/game';
import { PlayerCardView } from './PlayerCardView';

interface PlayerCollectionPanelProps {
  collectionIds: string[];
  lineupCardIds: string[];
  onGoToClub: () => void;
  onGoToShop: () => void;
}

export const PlayerCollectionPanel: React.FC<PlayerCollectionPanelProps> = ({
  collectionIds,
  lineupCardIds,
  onGoToClub,
  onGoToShop,
}) => {
  const [filterRarity, setFilterRarity] = useState<'all' | CardRarity>('all');
  const [showUnowned, setShowUnowned] = useState(false);

  const ownedCards = collectionIds
    .map((id) => CARD_MAP[id])
    .filter(Boolean)
    .sort((a, b) => b.ovr - a.ovr);

  const sourceList = showUnowned
    ? [...PLAYER_CARDS].sort((a, b) => b.ovr - a.ovr)
    : ownedCards;

  const visibleCards =
    filterRarity === 'all'
      ? sourceList
      : sourceList.filter((c) => c.rarity === filterRarity);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-cyan-300 uppercase">
            Club Scouting &amp; Signed Superstars
          </p>
          <h1 className="mt-1 font-display text-4xl font-extrabold text-white">
            PLAYER COLLECTION ({ownedCards.length}/{PLAYER_CARDS.length})
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onGoToClub}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-400 px-4 py-2 text-xs font-extrabold text-slate-950"
          >
            <Shield className="h-4 w-4" />
            <span>Manage My Club XI</span>
          </button>
          <button
            type="button"
            onClick={onGoToShop}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-[#081322] px-4 py-2 text-xs font-bold text-cyan-200 hover:bg-[#0D1E34]"
          >
            <Sparkles className="h-4 w-4" />
            <span>Scout More Packs</span>
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-cyan-400/20 bg-[#081220]/92 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'iconic', 'special', 'legendary', 'epic', 'rare', 'common'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setFilterRarity(r)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase transition-colors ${
                  filterRarity === r
                    ? 'bg-cyan-400 text-slate-950'
                    : 'bg-[#101F33] text-slate-300 hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowUnowned((v) => !v)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
              showUnowned
                ? 'border-cyan-400 bg-cyan-400/15 text-cyan-200'
                : 'border-white/15 bg-[#101F33] text-slate-300'
            }`}
          >
            {showUnowned ? 'Showing All Catalog' : 'Showing Signed Only'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {visibleCards.map((card) => {
            const isOwned = collectionIds.includes(card.id);
            const isStarting = lineupCardIds.includes(card.id);
            return (
              <div key={card.id} className={isOwned ? '' : 'opacity-45 grayscale-[35%]'}>
                <PlayerCardView
                  card={card}
                  size="sm"
                  badgeText={isStarting ? 'STARTING XI' : isOwned ? undefined : 'LOCKED'}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
