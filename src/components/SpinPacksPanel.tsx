import React, { useEffect, useRef, useState } from 'react';
import {
  Coins,
  Gift,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  CARD_MAP,
  PACK_TIERS,
  PLAYER_CARDS,
  getFeaturedThreeForPack,
  getPackRoster,
  rollCardFromPack,
  rollTenCardsFromPack,
} from '../data/cards';
import { CardRarity, PackTierId, PlayerCard } from '../types/game';
import { useViewportMode } from '../utils/viewport';
import { CompactPackBanner } from './CompactPackBanner';
import { PackOpeningCinema } from './PackOpeningCinema';
import { AllPlayersCollectionView } from './PackPlayerBrowser';
import { PlayerCardView } from './PlayerCardView';

interface SpinPacksPanelProps {
  coins: number;
  collectionIds: string[];
  lastFreeSpinDate: string | null;
  todayKey: string;
  muted?: boolean;
  onToggleMute?: () => void;
  onClaimSpinReward: (reward: { coins?: number; xp?: number; card?: PlayerCard }) => void;
  onOpenPack: (packId: PackTierId, cost: number, card: PlayerCard, isDuplicate: boolean) => void;
  onOpenMultiPack: (
    packId: PackTierId,
    cost: number,
    cards: PlayerCard[],
    duplicateCount: number
  ) => void;
  onGoToClub?: () => void;
  onBackHome?: () => void;
}

interface WheelSlice {
  label: string;
  color: string;
  coins?: number;
  xp?: number;
  packRarity?: 'rare' | 'epic';
}

const WHEEL_SLICES: WheelSlice[] = [
  { label: '200 Coins', color: '#1E293B', coins: 200 },
  { label: 'Rare Player', color: '#065F46', packRarity: 'rare' },
  { label: '500 Coins', color: '#1E3A5F', coins: 500 },
  { label: '250 XP', color: '#3B185F', xp: 250 },
  { label: '1,000 Coins', color: '#92400E', coins: 1000 },
  { label: '350 Coins', color: '#1E293B', coins: 350 },
  { label: 'Epic Player', color: '#701A75', packRarity: 'epic' },
  { label: '1,500 Coins', color: '#047857', coins: 1500 },
];

export const SpinPacksPanel: React.FC<SpinPacksPanelProps> = ({
  coins,
  collectionIds,
  lastFreeSpinDate,
  todayKey,
  muted,
  onToggleMute,
  onClaimSpinReward,
  onOpenPack,
  onOpenMultiPack,
  onGoToClub,
  onBackHome,
}) => {
  const { isMobileLandscape } = useViewportMode();
  const [activeTab, setActiveTab] = useState<'spin-skip' | 'free-wheel' | 'collection'>(
    'spin-skip'
  );
  const [selectedPackId, setSelectedPackId] = useState<PackTierId>('legendary');
  const [showAllPlayers, setShowAllPlayers] = useState(false);
  const [localMuted, setLocalMuted] = useState(() => soundEngine.isMuted());
  const [drawsUsedByPack, setDrawsUsedByPack] = useState<Record<string, number>>({});

  const [wonCard, setWonCard] = useState<{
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

  // Daily Free Wheel state
  const [wheelAngle, setWheelAngle] = useState(0);
  const [wheelSpinning, setWheelSpinning] = useState(false);
  const [wheelMessage, setWheelMessage] = useState<string | null>(null);
  const [filterRarity, setFilterRarity] = useState<'all' | CardRarity>('all');
  const wheelTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (wheelTimerRef.current !== null) {
        window.clearTimeout(wheelTimerRef.current);
      }
    };
  }, []);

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

  const selectedPack = PACK_TIERS.find((p) => p.id === selectedPackId) ?? PACK_TIERS[3];
  const packRoster = getPackRoster(selectedPackId);
  const featuredThree = getFeaturedThreeForPack(selectedPackId);
  const canFreeSpin = lastFreeSpinDate !== todayKey && !wheelSpinning;
  const canAffordPack = coins >= selectedPack.cost && !cinemaSession;
  const canAfford10x = coins >= selectedPack.cost10x && !cinemaSession;

  const drawsUsed = drawsUsedByPack[selectedPackId] ?? 0;
  const drawRemaining = Math.max(0, packRoster.length - (drawsUsed % packRoster.length));

  const handleSpinPack = () => {
    if (!canAffordPack) return;
    const pulled = rollCardFromPack(selectedPack.id);
    const isDuplicate = collectionIds.includes(pulled.id);
    const dupBonus = isDuplicate ? (selectedPack.cost >= 1500 ? 150 : 40) : 0;

    setDrawsUsedByPack((prev) => ({
      ...prev,
      [selectedPack.id]: (prev[selectedPack.id] ?? 0) + 1,
    }));
    onOpenPack(selectedPack.id, selectedPack.cost, pulled, isDuplicate);
    setCinemaSession({
      packId: selectedPack.id,
      packName: selectedPack.name,
      cards: [pulled],
      duplicateCount: isDuplicate ? 1 : 0,
      dupCoinBonusTotal: dupBonus,
      highlightCard: pulled,
      isDuplicateSingle: isDuplicate,
      dupBonusSingle: dupBonus,
    });
  };

  const handleSpinTenPack = () => {
    if (!canAfford10x) return;
    const cards = rollTenCardsFromPack(selectedPack.id);
    const seen = new Set(collectionIds);
    let duplicateCount = 0;
    for (const c of cards) {
      if (seen.has(c.id)) duplicateCount += 1;
      else seen.add(c.id);
    }
    const perDupBonus = selectedPack.cost10x >= 3000 ? 150 : 40;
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
      dupCoinBonusTotal: duplicateCount * perDupBonus,
      highlightCard: bestPulled,
      isDuplicateSingle: collectionIds.includes(bestPulled.id),
      dupBonusSingle: duplicateCount * perDupBonus,
    });
  };

  const handleWheelSpin = () => {
    if (!canFreeSpin) return;
    setWheelSpinning(true);
    setWheelMessage(null);

    const sliceIdx = Math.floor(Math.random() * WHEEL_SLICES.length);
    const sliceDeg = 360 / WHEEL_SLICES.length;
    const targetMod = 360 - (sliceIdx * sliceDeg + sliceDeg / 2);
    const extraSpins = 360 * 5;
    const nextAngle = wheelAngle - (wheelAngle % 360) + extraSpins + targetMod;
    setWheelAngle(nextAngle);

    if (wheelTimerRef.current !== null) {
      window.clearTimeout(wheelTimerRef.current);
    }
    wheelTimerRef.current = window.setTimeout(() => {
      wheelTimerRef.current = null;
      const won = WHEEL_SLICES[sliceIdx];
      let wonPlayer: PlayerCard | undefined;
      if (won.packRarity) {
        const pool = PLAYER_CARDS.filter((c) => c.rarity === won.packRarity);
        wonPlayer = pool[Math.floor(Math.random() * pool.length)];
      }
      onClaimSpinReward({
        coins: won.coins,
        xp: won.xp,
        card: wonPlayer,
      });
      setWheelMessage(
        wonPlayer
          ? `Won ${won.label}: ${wonPlayer.name} (${wonPlayer.ovr} OVR)! Saved to My Club.`
          : `Won ${won.label}! Added to your club.`
      );
      setWheelSpinning(false);
    }, 4100);
  };

  const ownedCards = collectionIds
    .map((id) => CARD_MAP[id])
    .filter(Boolean)
    .sort((a, b) => b.ovr - a.ovr);

  const visibleCards =
    filterRarity === 'all' ? ownedCards : ownedCards.filter((c) => c.rarity === filterRarity);

  const conicStops = WHEEL_SLICES.map((s, idx) => {
    const start = (idx / WHEEL_SLICES.length) * 100;
    const end = ((idx + 1) / WHEEL_SLICES.length) * 100;
    return `${s.color} ${start}% ${end}%`;
  }).join(', ');

  return (
    <div
      className={
        isMobileLandscape && activeTab === 'spin-skip'
          ? 'flex h-full min-h-[245px] flex-1 flex-col gap-1.5 overflow-hidden'
          : 'space-y-3 sm:space-y-4'
      }
    >
      {/* COMPACT TOP SWITCHER: 6 PACK CATEGORIES + DAILY WHEEL + MY OWNED */}
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
        {activeTab === 'spin-skip' ? (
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
                    setWonCard(null);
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
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('spin-skip')}
              className="rounded-xl border border-cyan-400/40 bg-[#081524] px-3 py-1.5 text-xs font-extrabold text-cyan-200 hover:bg-cyan-400 hover:text-slate-950"
            >
              ← Back to Pack Shop
            </button>
          </div>
        )}

        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-[#07111C]/90 p-0.5">
            {[
              { id: 'spin-skip', label: 'Packs' },
              { id: 'free-wheel', label: 'Daily Spin' },
              { id: 'collection', label: `Owned (${ownedCards.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id as typeof activeTab)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-colors whitespace-nowrap ${
                  activeTab === t.id
                    ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleToggleMute}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 bg-[#07111C]/90 text-slate-200 hover:border-emerald-400 hover:text-white"
            aria-label={effectiveMuted ? 'Turn Sound ON' : 'Turn Sound OFF'}
          >
            {effectiveMuted ? (
              <VolumeX className="h-3.5 w-3.5 text-rose-400" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
            )}
          </button>

          {!isMobileLandscape && (
            <div className="flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/45 bg-[#091214]/92 px-3 py-1.5">
              <Coins className="h-3.5 w-3.5 text-amber-400" />
              <span className="font-mono-tabular text-xs font-extrabold text-white">
                {coins.toLocaleString()}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* TAB 1: COMPACT EFOOTBALL PACK SHOP BANNER */}
      {activeTab === 'spin-skip' && (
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
            lastWonCard={wonCard}
            onSpin1x={handleSpinPack}
            onSpin10x={handleSpinTenPack}
            onSeeAll={() => setShowAllPlayers(true)}
            onClose={onBackHome}
            onGoToClub={onGoToClub}
            onOpenWheel={() => setActiveTab('free-wheel')}
            onToggleMute={handleToggleMute}
          />
        </div>
      )}

      {/* FULL-SCREEN SEE ALL 100 PLAYERS PAGE */}
      {showAllPlayers && (
        <AllPlayersCollectionView
          packName={selectedPack.name}
          players={packRoster}
          featuredThreeIds={featuredThree.map((c) => c.id)}
          collectionIds={collectionIds}
          onBack={() => setShowAllPlayers(false)}
        />
      )}

      {/* CINEMATIC 3D STADIUM PACK OPENING OVERLAY */}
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
              setWonCard({
                card: done.highlightCard,
                isDuplicate: done.isDuplicateSingle,
                dupBonus: done.dupBonusSingle,
              });
            }
          }}
          onGoToClub={onGoToClub}
        />
      )}

      {/* TAB 2: DAILY FREE SPIN WHEEL (Preserved) */}
      {activeTab === 'free-wheel' && (
        <div className="mx-auto max-w-lg rounded-2xl border border-emerald-400/35 bg-[#081412]/95 p-5 sm:p-6 flex flex-col items-center justify-between">
          <div className="w-full flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">Daily Free Spin</h2>
              <p className="text-xs text-slate-400">1 free reward spin every day</p>
            </div>
            <Gift className="h-5 w-5 text-emerald-400" />
          </div>

          <div className="relative my-5 flex items-center justify-center">
            <div
              className="absolute -top-2.5 z-20 h-0 w-0 border-x-[10px] border-t-[16px] border-x-transparent border-t-amber-400"
              aria-hidden="true"
            />
            <div
              className="relative h-56 w-56 sm:h-64 sm:w-64 rounded-full border-4 border-amber-400/75 shadow-[0_0_32px_rgba(16,185,129,0.28)] transition-transform duration-[4000ms] ease-out"
              style={{
                background: `conic-gradient(${conicStops})`,
                transform: `rotate(${wheelAngle}deg)`,
              }}
            >
              {WHEEL_SLICES.map((slice, i) => {
                const rot = i * 45 + 22.5;
                return (
                  <div
                    key={slice.label}
                    className="absolute inset-0 flex justify-center pt-4"
                    style={{ transform: `rotate(${rot}deg)` }}
                  >
                    <span className="text-[10px] font-extrabold text-white tracking-tight drop-shadow">
                      {slice.label}
                    </span>
                  </div>
                );
              })}
              <div className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-amber-400 bg-[#0B1018] font-display text-xs font-extrabold text-white">
                FREE
              </div>
            </div>
          </div>

          {wheelMessage && (
            <p className="mb-3 rounded-lg bg-emerald-500/20 px-3 py-1.5 text-center text-xs font-bold text-emerald-300">
              {wheelMessage}
            </p>
          )}

          <button
            type="button"
            disabled={!canFreeSpin}
            onClick={handleWheelSpin}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-400"
          >
            <Sparkles className="h-4 w-4" />
            <span>
              {wheelSpinning
                ? 'Spinning Wheel...'
                : lastFreeSpinDate === todayKey
                  ? 'Daily Spin Claimed · Come Back Tomorrow'
                  : 'Spin Free Wheel'}
            </span>
          </button>
        </div>
      )}

      {/* TAB 3: OWNED COLLECTION QUICK VIEW */}
      {activeTab === 'collection' && (
        <div className="rounded-2xl border border-white/12 bg-[#081220]/92 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">
                Player Collection ({ownedCards.length}/{PLAYER_CARDS.length})
              </h2>
              <p className="text-xs text-slate-400">
                All players signed from Spin &amp; Event Packs are saved automatically to My Club.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'iconic', 'special', 'legendary', 'epic', 'rare', 'common'] as const).map(
                (r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setFilterRarity(r)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold uppercase ${
                      filterRarity === r
                        ? 'bg-emerald-400 text-slate-950'
                        : 'bg-[#101F33] text-slate-300 hover:text-white'
                    }`}
                  >
                    {r}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {visibleCards.map((card) => (
              <PlayerCardView key={card.id} card={card} size="sm" />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
