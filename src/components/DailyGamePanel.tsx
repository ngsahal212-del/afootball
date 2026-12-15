import React, { useEffect, useRef, useState } from 'react';
import { Award, Crosshair, LogOut, Play, RotateCcw, Target, Trophy, Users } from 'lucide-react';
import { CARD_MAP } from '../data/cards';
import { fetchDailyLeaderboard } from '../services/pvpClient';
import {
  DailyLeaderboardEntry,
  DailyRewardStatus,
  PenaltyHudState,
  PlayerCard,
} from '../types/game';
import { useViewportMode } from '../utils/viewport';
import { DailyRewardTrack } from './DailyRewardTrack';

interface DailyGameMenuPanelProps {
  todayKey: string;
  dailyCompleted: boolean;
  dailyBestScore: number;
  dailyStatus: DailyRewardStatus;
  claimingReward: boolean;
  claimMessage?: string | null;
  claimError?: string | null;
  collectionIds?: string[];
  onStartPenalty: (takerCardId?: string, gkCardId?: string) => void;
  onClaimReward: () => void;
  onOpenInventory: () => void;
}

export const DailyGameMenuPanel: React.FC<DailyGameMenuPanelProps> = ({
  todayKey,
  dailyCompleted,
  dailyBestScore,
  dailyStatus,
  claimingReward,
  claimMessage,
  claimError,
  collectionIds = [],
  onStartPenalty,
  onClaimReward,
  onOpenInventory,
}) => {
  const [leaderboard, setLeaderboard] = useState<DailyLeaderboardEntry[]>([]);
  const ownedCards: PlayerCard[] = React.useMemo(() => {
    const unique = new Map<string, PlayerCard>();
    collectionIds.forEach((id) => {
      const card = CARD_MAP[id];
      if (card && !unique.has(card.id)) unique.set(card.id, card);
    });
    return Array.from(unique.values()).sort((a, b) => b.ovr - a.ovr);
  }, [collectionIds]);

  const outfieldCards = React.useMemo(
    () => ownedCards.filter((c) => c.positionGroup !== 'GK'),
    [ownedCards]
  );
  const gkCards = React.useMemo(
    () => ownedCards.filter((c) => c.positionGroup === 'GK'),
    [ownedCards]
  );

  const [selectedTakerId, setSelectedTakerId] = useState<string>('');
  const [selectedGkId, setSelectedGkId] = useState<string>('');

  const resolvedTakerId =
    selectedTakerId && outfieldCards.some((c) => c.id === selectedTakerId)
      ? selectedTakerId
      : outfieldCards[0]?.id ?? '';
  const resolvedGkId =
    selectedGkId && gkCards.some((c) => c.id === selectedGkId)
      ? selectedGkId
      : gkCards[0]?.id ?? '';

  useEffect(() => {
    fetchDailyLeaderboard().then((res) => setLeaderboard(res.entries));
  }, [dailyBestScore]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-emerald-400 uppercase">
          Daily Reset · {todayKey} UTC
        </p>
        <h1 className="mt-1 font-display text-4xl font-extrabold text-white">
          NX DAILY PENALTY CHALLENGE
        </h1>
        <p className="mt-1 text-sm text-slate-300">
          Step up to the 3D penalty spot, aim Left, Center, or Right against the AI goalkeeper, and
          unlock your next Daily Reward Circle across the 30-day track.
        </p>
      </div>

      {/* 30-CIRCLE HORIZONTAL DAILY REWARD TRACK */}
      <DailyRewardTrack
        status={dailyStatus}
        claiming={claimingReward}
        claimMessage={claimMessage}
        claimError={claimError}
        onClaimReward={onClaimReward}
        onOpenPenaltyChallenge={() =>
          onStartPenalty(resolvedTakerId || undefined, resolvedGkId || undefined)
        }
        onOpenInventory={onOpenInventory}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Challenge Card */}
        <div className="lg:col-span-6 rounded-2xl border border-emerald-400/35 bg-[#0B1018]/94 p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
                  <Target className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">
                    5-Kick Spot Shootout
                  </h2>
                  <p className="text-xs text-slate-400">
                    {dailyStatus.challengeCompletedToday
                      ? 'Today’s Circle unlocked! Replay anytime to climb the leaderboard'
                      : 'Complete 5 shots to unlock today’s Daily Reward Circle'}
                  </p>
                </div>
              </div>
              <span
                className={`rounded-md px-2.5 py-1 text-xs font-bold uppercase ${
                  dailyStatus.challengeCompletedToday
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {dailyStatus.challengeCompletedToday ? 'Unlocked' : 'Play Today'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 pt-1">
              <div className="rounded-lg bg-[#131B29] p-3">
                <p className="text-[11px] text-slate-400">Best Today</p>
                <p className="font-mono-tabular text-2xl font-extrabold text-amber-400">
                  {dailyBestScore}
                </p>
              </div>
              <div className="rounded-lg bg-[#131B29] p-3">
                <p className="text-[11px] text-slate-400">Active Circle</p>
                <p className="font-mono-tabular text-xl font-extrabold text-cyan-300">
                  #{dailyStatus.currentCircle} / 30
                </p>
              </div>
              <div className="rounded-lg bg-[#131B29] p-3">
                <p className="text-[11px] text-slate-400">Coin Circle</p>
                <p className="font-mono-tabular text-xl font-extrabold text-amber-300">
                  5 Coins
                </p>
              </div>
            </div>

            {(outfieldCards.length > 0 || gkCards.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-white/10 bg-[#131B29] p-3">
                <div>
                  <label className="flex items-center gap-1 text-[10px] font-bold tracking-wider text-emerald-400 uppercase">
                    <Users className="h-3 w-3" />
                    <span>Penalty Taker</span>
                  </label>
                  <select
                    value={resolvedTakerId}
                    onChange={(e) => setSelectedTakerId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/12 bg-[#0B1018] px-2.5 py-1.5 text-xs font-semibold text-white outline-none focus:border-emerald-400"
                  >
                    {outfieldCards.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.ovr} {c.displayPosition ?? c.role} · {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="flex items-center gap-1 text-[10px] font-bold tracking-wider text-sky-400 uppercase">
                    <Users className="h-3 w-3" />
                    <span>Opposing Keeper</span>
                  </label>
                  <select
                    value={resolvedGkId}
                    onChange={(e) => setSelectedGkId(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-white/12 bg-[#0B1018] px-2.5 py-1.5 text-xs font-semibold text-white outline-none focus:border-sky-400"
                  >
                    {gkCards.length > 0 ? (
                      gkCards.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.ovr} GK · {c.name}
                        </option>
                      ))
                    ) : (
                      <option value="">Default Club GK</option>
                    )}
                  </select>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onStartPenalty(resolvedTakerId || undefined, resolvedGkId || undefined)}
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-base font-extrabold text-slate-950 hover:bg-emerald-400"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>
              {dailyCompleted || dailyStatus.challengeCompletedToday
                ? 'Replay Penalty Shootout'
                : 'Start NX Daily Penalty Challenge'}
            </span>
          </button>
        </div>

        {/* Daily Best Score Leaderboard */}
        <div className="lg:col-span-6 rounded-2xl border border-white/12 bg-[#0B1018]/94 p-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-400" />
              <h2 className="font-display text-2xl font-bold text-white">
                Today&apos;s Leaderboard
              </h2>
            </div>
            <span className="font-mono-tabular text-xs text-slate-400">{todayKey}</span>
          </div>

          {leaderboard.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              No scores recorded yet today. Take your 5 penalties to claim #1!
            </div>
          ) : (
            <div className="mt-3 space-y-2 max-h-64 overflow-y-auto">
              {leaderboard.map((entry, idx) => (
                <div
                  key={`${entry.playerId}-${idx}`}
                  className="flex items-center justify-between rounded-lg bg-[#131B29] px-3.5 py-2.5 text-sm"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`font-mono-tabular text-sm font-extrabold w-6 ${
                        idx === 0
                          ? 'text-amber-400'
                          : idx === 1
                            ? 'text-slate-200'
                            : idx === 2
                              ? 'text-amber-600'
                              : 'text-slate-500'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <span className="font-semibold text-white truncate">{entry.username}</span>
                  </div>
                  <div className="flex items-center gap-4 font-mono-tabular text-xs shrink-0">
                    <span className="text-emerald-400 font-bold">{entry.goals}/5 Goals</span>
                    <span className="text-amber-300 font-extrabold">{entry.score} pts</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface DailyPenaltyOverlayProps {
  state: PenaltyHudState;
  leaderboard: DailyLeaderboardEntry[];
  lastEarnedCoins: number;
  lastEarnedXp: number;
  isPractice?: boolean;
  onAimChange: (aimX: number, aimY: number, power: number) => void;
  onShoot: () => void;
  onReplay: () => void;
  onExit: () => void;
}

export const DailyPenaltyOverlay: React.FC<DailyPenaltyOverlayProps> = ({
  state,
  leaderboard,
  lastEarnedCoins,
  lastEarnedXp,
  isPractice = false,
  onAimChange,
  onShoot,
  onReplay,
  onExit,
}) => {
  const { isMobileLandscape, isUltraCompactLandscape } = useViewportMode();
  const padRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el || !state.isAiming) return;
    const rect = el.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = 1 - (clientY - rect.top) / rect.height;
    onAimChange(
      Math.max(-1, Math.min(1, nx)),
      Math.max(0.1, Math.min(1, ny)),
      state.power
    );
  };

  const quickDir =
    state.aimX < -0.25 ? 'left' : state.aimX > 0.25 ? 'right' : 'center';

  return (
    <>
      {/* TOP BAR: Scoreboard, 5-kick dots, Exit */}
      <div
        className={`fixed inset-x-0 z-30 mx-auto flex max-w-4xl items-center justify-between gap-2 ${
          isMobileLandscape ? 'top-2 px-3' : 'top-3 px-4'
        }`}
      >
        <div
          className={`flex items-center rounded-xl border border-white/15 bg-[#0B1018]/92 shadow-xl ${
            isMobileLandscape ? 'gap-2.5 px-3 py-1.5' : 'gap-4 px-4 py-2.5'
          }`}
        >
          <div>
            <p className="text-[9px] font-bold tracking-wider text-emerald-400 uppercase">
              {isPractice ? 'Practice Penalty Mode' : 'NX Daily Penalty Challenge'}
            </p>
            <p
              className={`font-display font-extrabold text-white ${
                isUltraCompactLandscape ? 'text-sm' : isMobileLandscape ? 'text-base' : 'text-lg'
              }`}
            >
              {isPractice ? `Round Kick ${state.round}` : `Kick ${state.round}/5`} · {state.goals}{' '}
              Goals · <span className="text-amber-400">{state.points} pts</span>
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 border-l border-white/10 pl-3">
            {state.results.map((r, i) => (
              <span
                key={i}
                className={`flex h-6 w-6 items-center justify-center rounded-full font-mono-tabular text-[11px] font-bold ${
                  r === 'goal'
                    ? 'bg-emerald-500 text-slate-950'
                    : r === 'saved' || r === 'miss'
                      ? 'bg-rose-500 text-white'
                      : i === state.round - 1 && !state.finished
                        ? 'border-2 border-amber-400 text-amber-300'
                        : 'bg-slate-800 text-slate-400'
                }`}
              >
                {r === 'goal' ? 'G' : r === 'saved' ? 'S' : r === 'miss' ? 'X' : i + 1}
              </span>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onExit}
          className={`flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0B1018]/92 text-xs font-semibold text-slate-200 hover:bg-slate-800 ${
            isMobileLandscape ? 'px-3 py-1.5' : 'px-3.5 py-2.5'
          }`}
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Exit</span>
        </button>
      </div>

      {/* STATUS BANNER */}
      <div
        className={`pointer-events-none fixed left-1/2 z-30 -translate-x-1/2 ${
          isMobileLandscape ? 'top-14' : 'top-20'
        }`}
      >
        <div
          className={`rounded-lg border border-white/12 bg-[#0B1018]/88 text-center font-bold tracking-wide text-amber-300 ${
            isMobileLandscape ? 'px-3 py-1 text-[11px]' : 'px-4 py-1.5 text-xs'
          }`}
        >
          {state.statusText}
        </div>
      </div>

      {/* BOTTOM AIM, LEFT/CENTER/RIGHT & POWER CONTROLS */}
      {!state.finished && (
        <div
          className={`fixed left-1/2 z-30 flex -translate-x-1/2 items-center justify-between rounded-2xl border border-white/15 bg-[#0B1018]/92 shadow-2xl ${
            isMobileLandscape
              ? 'bottom-2 w-[96%] max-w-lg flex-nowrap gap-3 p-2.5'
              : 'bottom-4 w-[94%] max-w-2xl flex-wrap gap-4 p-4'
          }`}
        >
          {/* Interactive Goal Mouth Target Pad */}
          <div className="space-y-1">
            <p className="flex items-center gap-1 text-[10px] font-semibold text-slate-300">
              <Crosshair className="h-3 w-3 text-amber-400" />
              <span>{isMobileLandscape ? 'Goal Target' : 'Goal Target (Click/Drag or Left/Center/Right)'}</span>
            </p>
            <div
              ref={padRef}
              onPointerDown={(e) => {
                draggingRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                updateFromPointer(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (draggingRef.current) updateFromPointer(e.clientX, e.clientY);
              }}
              onPointerUp={() => {
                draggingRef.current = false;
              }}
              className={`touch-none-control relative cursor-crosshair rounded-lg border-2 border-white/40 bg-[#0D2B19]/80 ${
                isMobileLandscape ? 'h-14 w-36' : 'h-20 w-44'
              }`}
            >
              <div className="absolute inset-x-0 top-1/2 h-px bg-white/15" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-white/15" />
              <div
                className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-amber-400 bg-amber-400/35"
                style={{
                  left: `${((state.aimX + 1) / 2) * 100}%`,
                  top: `${(1 - state.aimY) * 100}%`,
                }}
              />
            </div>
          </div>

          {/* Left / Center / Right + Power + Shoot */}
          <div className={`flex flex-1 flex-col ${isMobileLandscape ? 'gap-1.5 min-w-[160px]' : 'gap-2.5 min-w-[200px]'}`}>
            {/* Explicit Left / Center / Right Quick Direction Selector */}
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'left', label: 'LEFT', x: -0.78, y: 0.65 },
                  { id: 'center', label: 'CENTER', x: 0, y: 0.52 },
                  { id: 'right', label: 'RIGHT', x: 0.78, y: 0.65 },
                ] as const
              ).map((dir) => (
                <button
                  key={dir.id}
                  type="button"
                  disabled={!state.isAiming}
                  onClick={() => onAimChange(dir.x, dir.y, state.power)}
                  className={`rounded-lg py-1.5 text-[10px] font-black tracking-wider uppercase transition-colors disabled:opacity-50 ${
                    quickDir === dir.id
                      ? 'bg-cyan-400 text-slate-950'
                      : 'bg-[#132238] text-slate-200 hover:bg-[#1B2F4D]'
                  }`}
                >
                  {dir.label}
                </button>
              ))}
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-semibold">Shot Power</span>
                <span className="font-mono-tabular font-bold text-emerald-400">
                  {Math.round(state.power * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={35}
                max={100}
                value={Math.round(state.power * 100)}
                onChange={(e) =>
                  onAimChange(state.aimX, state.aimY, Number(e.target.value) / 100)
                }
                disabled={!state.isAiming}
                className="mt-1 w-full accent-emerald-400"
              />
            </div>

            <button
              type="button"
              disabled={!state.isAiming}
              onClick={onShoot}
              className={`w-full rounded-xl bg-emerald-500 font-extrabold text-slate-950 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 ${
                isMobileLandscape ? 'min-h-[34px] px-3 py-1 text-xs' : 'min-h-[42px] px-5 py-2 text-sm'
              }`}
            >
              {state.isAiming ? 'SHOOT PENALTY (SPACE)' : 'Shot In Progress...'}
            </button>
          </div>
        </div>
      )}

      {/* FINISH SUMMARY & LIVE LEADERBOARD */}
      {state.finished && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-white/15 bg-[#0E141F] p-6 shadow-2xl space-y-5">
            <div className="text-center">
              <Award className="mx-auto h-9 w-9 text-amber-400" />
              <h2 className="mt-2 font-display text-3xl font-extrabold text-white">
                Shootout Complete: {state.goals}/5 Goals
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                Score: <strong className="text-amber-400">{state.points} pts</strong> · Earned{' '}
                <strong className="text-emerald-400">+{lastEarnedCoins} Coins</strong> &amp;{' '}
                <strong className="text-white">+{lastEarnedXp} XP</strong>
              </p>
              {!isPractice && (
                <p className="mt-1.5 text-xs font-bold text-cyan-300">
                  Daily Reward Circle Unlocked! Return to Daily Hub to claim your circle reward.
                </p>
              )}
            </div>

            <div className="rounded-xl border border-white/10 bg-[#131B29] p-4">
              <p className="text-xs font-bold tracking-wider text-amber-400 uppercase mb-2">
                Daily Best Score Leaderboard
              </p>
              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                {leaderboard.slice(0, 6).map((e, i) => (
                  <div
                    key={`${e.playerId}-${i}`}
                    className="flex items-center justify-between text-xs py-1 border-b border-white/5 last:border-none"
                  >
                    <span className="text-white font-semibold">
                      #{i + 1} {e.username}
                    </span>
                    <span className="font-mono-tabular text-amber-300 font-bold">
                      {e.goals}/5 · {e.score} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onReplay}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Replay Shootout</span>
              </button>
              <button
                type="button"
                onClick={onExit}
                className="flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-white/15 bg-[#161F30] px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Claim Circle Reward
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
