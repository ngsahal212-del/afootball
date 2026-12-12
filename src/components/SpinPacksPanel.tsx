import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Gift,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  CARD_MAP,
  PACK_TIERS,
  PLAYER_CARDS,
  WORLD_CLASSICS_IMAGE,
  getFeaturedThreeForPack,
  getShowcaseCardsForPack,
  rollCardFromPack,
  rollTenCardsFromPack,
} from '../data/cards';
import { CardRarity, PackTierId, PlayerCard } from '../types/game';
import { PackOpeningCinema } from './PackOpeningCinema';
import {
  AllPlayersCollectionView,
  FeaturedPlayersDetailView,
  PackBrowseBoxes,
} from './PackPlayerBrowser';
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
}) => {
  const [activeTab, setActiveTab] = useState<'spin-skip' | 'free-wheel' | 'collection'>(
    'spin-skip'
  );
  const [selectedPackId, setSelectedPackId] = useState<PackTierId>('legendary');
  const [browseMode, setBrowseMode] = useState<'pack' | 'featured' | 'all-players'>('pack');
  const [localMuted, setLocalMuted] = useState(() => soundEngine.isMuted());

  const [spinStage, setSpinStage] = useState<'idle' | 'revealed'>('idle');
  const [displayTriplet, setDisplayTriplet] = useState<PlayerCard[]>(() =>
    getShowcaseCardsForPack('legendary')
  );
  const [wonCard, setWonCard] = useState<{
    card: PlayerCard;
    isDuplicate: boolean;
    dupBonus: number;
    packName: string;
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
  const featuredThree = getFeaturedThreeForPack(selectedPackId);
  const canFreeSpin = lastFreeSpinDate !== todayKey && !wheelSpinning;
  const canAffordPack = coins >= selectedPack.cost && !cinemaSession;
  const canAfford10x = coins >= selectedPack.cost10x && !cinemaSession;

  useEffect(() => {
    if (spinStage === 'idle') {
      setDisplayTriplet(getShowcaseCardsForPack(selectedPackId));
    }
  }, [selectedPackId, spinStage]);

  const applyShowcaseAfterCinema = (
    packId: PackTierId,
    packName: string,
    highlightCard: PlayerCard,
    isDuplicateSingle: boolean,
    dupBonusSingle: number
  ) => {
    const showcase = getShowcaseCardsForPack(packId);
    const others = showcase.filter((c) => c.id !== highlightCard.id);
    const sideA = others[0] ?? PLAYER_CARDS[0];
    const sideB = others[1] ?? PLAYER_CARDS[1];
    if (showcase.length >= 4) {
      const sideC = others[2] ?? PLAYER_CARDS[2];
      setDisplayTriplet([sideA, highlightCard, sideB, sideC]);
    } else {
      setDisplayTriplet([sideA, highlightCard, sideB]);
    }
    setWonCard({
      card: highlightCard,
      isDuplicate: isDuplicateSingle,
      dupBonus: dupBonusSingle,
      packName,
    });
    setSpinStage('revealed');
  };

  const handleSpinPack = () => {
    if (!canAffordPack) return;
    const pulled = rollCardFromPack(selectedPack.id);
    const isDuplicate = collectionIds.includes(pulled.id);
    const dupBonus = isDuplicate ? (selectedPack.cost >= 1500 ? 150 : 40) : 0;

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

  const handleResetStage = () => {
    setWonCard(null);
    setSpinStage('idle');
    setDisplayTriplet(getShowcaseCardsForPack(selectedPackId));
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

    window.setTimeout(() => {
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
    <div className="space-y-5">
      {/* Header + Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.24em] text-[#FDE047] uppercase">
            World Classics &amp; Scouting Draw
          </p>
          <h1 className="mt-1 font-display text-4xl font-extrabold text-white">
            PLAYER SPIN
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-[#07111C]/90 p-1">
            {[
              { id: 'spin-skip', label: 'Pack Spin' },
              { id: 'free-wheel', label: 'Daily Free Wheel' },
              { id: 'collection', label: `Collection (${ownedCards.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setActiveTab(t.id as typeof activeTab);
                  setBrowseMode('pack');
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-colors ${
                  activeTab === t.id
                    ? 'bg-gradient-to-r from-[#D4AF37] to-emerald-400 text-slate-950'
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
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#07111C]/90 px-3 py-2 text-xs font-extrabold text-slate-200 hover:border-emerald-400 hover:text-white"
            aria-label={effectiveMuted ? 'Turn Sound ON' : 'Turn Sound OFF'}
          >
            {effectiveMuted ? (
              <>
                <VolumeX className="h-4 w-4 text-rose-400" />
                <span className="hidden sm:inline">Sound OFF</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 text-emerald-400" />
                <span className="hidden sm:inline">Sound ON</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/45 bg-[#091214]/92 px-3.5 py-2">
            <Coins className="h-4 w-4 text-amber-400" />
            <span className="font-mono-tabular text-sm font-extrabold text-white">
              {coins.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* TAB 1: GOLD & EMERALD 3-CARD SPIN OR SKIP SCREEN + TWO-LEVEL PLAYER BROWSING */}
      {activeTab === 'spin-skip' && browseMode === 'featured' && (
        <FeaturedPlayersDetailView
          packName={selectedPack.name}
          featuredThree={featuredThree}
          collectionIds={collectionIds}
          onBack={() => setBrowseMode('pack')}
          onSpinPack={() => setBrowseMode('pack')}
        />
      )}

      {activeTab === 'spin-skip' && browseMode === 'all-players' && (
        <AllPlayersCollectionView
          packName={selectedPack.name}
          featuredThreeIds={featuredThree.map((c) => c.id)}
          collectionIds={collectionIds}
          onBack={() => setBrowseMode('pack')}
        />
      )}

      {activeTab === 'spin-skip' && browseMode === 'pack' && (
        <div className="space-y-4">
          {/* 6 PACK CATEGORIES SELECTOR */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {PACK_TIERS.map((pack) => {
              const active = pack.id === selectedPackId;
              return (
                <button
                  key={pack.id}
                  type="button"
                  disabled={!!cinemaSession}
                  onClick={() => {
                    setSelectedPackId(pack.id);
                    setBrowseMode('pack');
                    setWonCard(null);
                    setSpinStage('idle');
                  }}
                  className={`flex flex-col justify-between rounded-xl border px-3 py-2.5 text-left transition-all ${
                    active
                      ? 'border-[#FDE047] bg-gradient-to-b from-[#173A26] to-[#081510] shadow-[0_0_24px_rgba(34,197,94,0.35)]'
                      : 'border-white/15 bg-[#08121B]/90 hover:border-emerald-400/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display text-sm font-extrabold text-white truncate">
                      {pack.name}
                    </span>
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: pack.accentHex }}
                    />
                  </div>
                  <div className="mt-1.5 flex items-center gap-1 font-mono-tabular text-[11px] font-bold text-amber-300">
                    <Coins className="h-3 w-3 shrink-0" />
                    <span>
                      {pack.cost.toLocaleString()} / {pack.cost10x.toLocaleString()}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* GOLD & GREEN ORNATE 3/4-CARD SPIN STAGE */}
          <div className="relative overflow-hidden rounded-3xl border-[3px] border-[#D4AF37]/85 bg-[#060C09] p-5 sm:p-8 shadow-[0_24px_70px_rgba(0,0,0,0.75)]">
            {/* Background Reference Showcase + Emerald/Gold Radial Glow */}
            <img
              src={WORLD_CLASSICS_IMAGE}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 blur-[1px]"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.24)_0%,rgba(6,24,16,0.88)_58%,rgba(5,8,7,0.97)_100%)]"
              aria-hidden="true"
            />
            {/* Inner Gold Ornamental Frame */}
            <div
              className="pointer-events-none absolute inset-2.5 rounded-2xl border border-[#D4AF37]/45"
              aria-hidden="true"
            />

            <div className="relative z-10 flex flex-col items-center space-y-6">
              {/* Stage Header */}
              <div className="text-center space-y-1">
                <p className="font-mono-tabular text-xs font-bold tracking-[0.3em] text-emerald-300 uppercase">
                  {spinStage === 'revealed' && wonCard
                    ? `${wonCard.packName} Signing Confirmed`
                    : selectedPack.name}
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white drop-shadow">
                  {selectedPackId === 'iconic'
                    ? 'World Classics'
                    : selectedPackId === 'special'
                      ? 'Worldwide Special'
                      : selectedPack.name}
                </h2>
                <p className="text-xs text-amber-200/85">{selectedPack.description}</p>
              </div>

              {/* SHOWCASE FOOTBALL PLAYER CARDS (4 for Legendary Pack, 3 for others) */}
              <div
                className={`grid w-full gap-4 sm:gap-5 items-end ${
                  displayTriplet.length >= 4
                    ? 'max-w-6xl grid-cols-2 lg:grid-cols-4'
                    : 'max-w-4xl grid-cols-1 sm:grid-cols-3'
                }`}
              >
                {displayTriplet.map((card, idx) => {
                  const isCenterHero = idx === 1;
                  const isHighlighted = spinStage === 'revealed' && idx === 1;
                  const isDimmed = spinStage === 'revealed' && idx !== 1;

                  return (
                    <div
                      key={`${card.id}_${idx}_${spinStage}`}
                      className={`flex flex-col items-center transition-all duration-300 ${
                        isHighlighted
                          ? 'scale-[1.06] drop-shadow-[0_0_32px_rgba(34,197,94,0.8)]'
                          : isCenterHero && spinStage === 'idle' && displayTriplet.length === 3
                            ? 'sm:scale-[1.04]'
                            : ''
                      } ${isDimmed ? 'opacity-45 scale-95' : 'opacity-100'}`}
                    >
                      <PlayerCardView
                        card={card}
                        size="md"
                        showSkillPlaque
                        selected={isHighlighted}
                        badgeText={
                          spinStage === 'revealed' && idx === 1 && wonCard
                            ? wonCard.isDuplicate
                              ? `SIGNED · +${wonCard.dupBonus} DUPLICATE COINS`
                              : 'NEW SIGNING · ADDED TO MY CLUB'
                            : collectionIds.includes(card.id)
                              ? 'IN MY CLUB'
                              : undefined
                        }
                      />
                    </div>
                  );
                })}
              </div>

              {/* Confirmed Signing Banner */}
              {spinStage === 'revealed' && wonCard && (
                <div className="flex flex-wrap items-center justify-center gap-3 rounded-xl border border-emerald-400/50 bg-[#072617]/95 px-5 py-3 text-sm font-bold text-emerald-200 shadow-[0_0_24px_rgba(16,185,129,0.28)]">
                  <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                  <span>
                    Signed <strong className="text-white">{wonCard.card.name}</strong> (
                    {wonCard.card.ovr} {wonCard.card.displayPosition ?? wonCard.card.role}) — saved
                    to My Club!
                  </span>
                  {onGoToClub && (
                    <button
                      type="button"
                      onClick={onGoToClub}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-400 px-3 py-1 text-xs font-extrabold text-slate-950 hover:bg-emerald-300"
                    >
                      <Shield className="h-3.5 w-3.5" />
                      <span>Open My Club</span>
                    </button>
                  )}
                </div>
              )}

              {/* SPIN 1x (100 COINS) / SPIN 10x (900 COINS) & RESET CONTROLS */}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={!canAffordPack}
                  onClick={handleSpinPack}
                  className="flex min-h-[50px] min-w-[185px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 px-6 py-3 text-sm font-extrabold tracking-wider text-slate-950 uppercase shadow-[0_0_28px_rgba(16,185,129,0.45)] transition-transform hover:scale-[1.03] disabled:opacity-45 disabled:shadow-none"
                >
                  <Coins className="h-4 w-4" />
                  <span>{`Spin 1x · ${selectedPack.cost.toLocaleString()} Coins`}</span>
                </button>

                <button
                  type="button"
                  disabled={!canAfford10x}
                  onClick={handleSpinTenPack}
                  className="flex min-h-[50px] min-w-[205px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FDE047] via-amber-400 to-emerald-400 px-6 py-3 text-sm font-extrabold tracking-wider text-slate-950 uppercase shadow-[0_0_32px_rgba(250,204,21,0.48)] transition-transform hover:scale-[1.03] disabled:opacity-45 disabled:shadow-none"
                >
                  <Sparkles className="h-5 w-5" />
                  <span>{`Spin 10x · ${selectedPack.cost10x.toLocaleString()} Coins`}</span>
                </button>

                {spinStage === 'revealed' && (
                  <button
                    type="button"
                    onClick={handleResetStage}
                    className="flex min-h-[50px] items-center justify-center gap-2 rounded-xl border-2 border-[#D4AF37]/75 bg-black/75 px-6 py-3 text-sm font-extrabold tracking-wider text-[#FDE047] uppercase transition-all hover:bg-[#D4AF37] hover:text-slate-950"
                  >
                    <span>Reset Showcase</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* TWO-LEVEL BROWSING BOXES: FEATURED PLAYERS (TOP 3) & ALL PLAYERS (100 PLAYERS) */}
          <PackBrowseBoxes
            packName={selectedPack.name}
            featuredThree={featuredThree}
            onShowMoreFeatured={() => setBrowseMode('featured')}
            onShowMoreAllPlayers={() => setBrowseMode('all-players')}
          />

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
                  applyShowcaseAfterCinema(
                    done.packId,
                    done.packName,
                    done.highlightCard,
                    done.isDuplicateSingle,
                    done.dupBonusSingle
                  );
                }
              }}
              onGoToClub={onGoToClub}
            />
          )}
        </div>
      )}

      {/* TAB 2: DAILY FREE SPIN WHEEL (Preserved) */}
      {activeTab === 'free-wheel' && (
        <div className="mx-auto max-w-lg rounded-2xl border border-emerald-400/35 bg-[#081412]/95 p-6 flex flex-col items-center justify-between">
          <div className="w-full flex items-center justify-between">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">Daily Free Spin</h2>
              <p className="text-xs text-slate-400">1 free reward spin every day</p>
            </div>
            <Gift className="h-5 w-5 text-emerald-400" />
          </div>

          <div className="relative my-6 flex items-center justify-center">
            <div
              className="absolute -top-2.5 z-20 h-0 w-0 border-x-[10px] border-t-[16px] border-x-transparent border-t-amber-400"
              aria-hidden="true"
            />
            <div
              className="relative h-64 w-64 rounded-full border-4 border-amber-400/75 shadow-[0_0_32px_rgba(16,185,129,0.28)] transition-transform duration-[4000ms] ease-out"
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
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-400"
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
