import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Award,
  Camera,
  ChevronDown,
  ChevronUp,
  FastForward,
  HelpCircle,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Star,
  Target,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CARD_MAP, FORMATIONS } from '../data/cards';
import {
  AIDifficulty,
  CameraMode,
  FormationId,
  GraphicsQuality,
  MatchHudState,
  MatchKind,
  MatchStats,
  PlayerCard,
  TeamConfig,
  WeatherPreset,
} from '../types/game';
import { useViewportMode } from '../utils/viewport';
import { ClubCrest } from './ClubCrest';

interface MatchHudProps {
  hud: MatchHudState;
  matchKind: MatchKind;
  difficulty: AIDifficulty;
  homeTeam: TeamConfig;
  awayTeam: TeamConfig;
  homeLabel?: string;
  awayLabel?: string;
  lastRewardCoins?: number;
  lastRewardXp?: number;
  cameraMode: CameraMode;
  graphicsQuality: GraphicsQuality;
  weatherPreset: WeatherPreset;
  muted: boolean;
  ownedCards?: PlayerCard[];
  lineupCardIds?: string[];
  formation?: FormationId;
  onCameraModeChange: (mode: CameraMode) => void;
  onChangeGraphicsQuality: (q: GraphicsQuality) => void;
  onChangeWeatherPreset: (w: WeatherPreset) => void;
  onToggleMute: () => void;
  onPauseToggle: () => void;
  onRestartMatch: () => void;
  onReturnMenu: () => void;
  onResumeSecondHalf?: () => void;
  onSkipReplay?: () => void;
  onResetTrainingBall?: () => void;
  onSubstitutePlayer?: (slotIdx: number, card: PlayerCard) => void;
  onChangeLiveFormation?: (formation: FormationId) => void;
  onStartExtraTime?: () => void;
  onStartTiebreakerShootout?: () => void;
  onTiebreakerAimChange?: (aimX: number) => void;
  onTiebreakerShoot?: () => void;
  onTiebreakerKeeperDive?: (dir: -1 | 0 | 1) => void;
}

const MatchStatsBreakdown: React.FC<{
  stats: MatchStats;
  homePossPct: number;
  awayPossPct: number;
  compact?: boolean;
}> = ({ stats, homePossPct, awayPossPct, compact = false }) => {
  const homeAtt = Math.max(stats.homePassAttempts ?? stats.homePasses, stats.homePasses);
  const awayAtt = Math.max(stats.awayPassAttempts ?? stats.awayPasses, stats.awayPasses);
  const homePassPct = homeAtt > 0 ? Math.round((stats.homePasses / homeAtt) * 100) : 100;
  const awayPassPct = awayAtt > 0 ? Math.round((stats.awayPasses / awayAtt) * 100) : 100;

  const rows: { label: string; home: string; away: string; highlight?: boolean }[] = [
    { label: 'Possession', home: `${homePossPct}%`, away: `${awayPossPct}%` },
    {
      label: 'Expected Goals (xG)',
      home: (stats.homeXG ?? 0).toFixed(2),
      away: (stats.awayXG ?? 0).toFixed(2),
      highlight: true,
    },
    { label: 'Total Shots', home: String(stats.homeShots), away: String(stats.awayShots) },
    { label: 'Shots on Target', home: String(stats.homeOnTarget), away: String(stats.awayOnTarget) },
    {
      label: 'Touches in Opp. Box',
      home: String(stats.homeBoxTouches ?? 0),
      away: String(stats.awayBoxTouches ?? 0),
    },
    { label: 'Big Chances', home: String(stats.homeBigChances ?? 0), away: String(stats.awayBigChances ?? 0) },
    {
      label: 'Big Chances Missed',
      home: String(stats.homeBigChancesMissed ?? 0),
      away: String(stats.awayBigChancesMissed ?? 0),
    },
    {
      label: 'Accurate Passes',
      home: `${stats.homePasses}/${homeAtt} (${homePassPct}%)`,
      away: `${stats.awayPasses}/${awayAtt} (${awayPassPct}%)`,
    },
    { label: 'Yellow Cards', home: String(stats.homeYellows ?? 0), away: String(stats.awayYellows ?? 0) },
    { label: 'Corners', home: String(stats.homeCorners ?? 0), away: String(stats.awayCorners ?? 0) },
  ];

  return (
    <div
      className={`rounded-xl border border-white/10 bg-[#131B29] ${
        compact ? 'p-3 space-y-1.5 text-xs' : 'p-3.5 space-y-1.5 text-xs sm:text-sm'
      }`}
    >
      {rows.map((r) => (
        <div
          key={r.label}
          className="flex items-center justify-between border-b border-white/5 pb-1 last:border-none last:pb-0"
        >
          <span
            className={`font-mono-tabular font-bold w-24 text-left ${
              r.highlight ? 'text-emerald-300' : 'text-white'
            }`}
          >
            {r.home}
          </span>
          <span className="text-[11px] text-slate-400 text-center flex-1 px-2">{r.label}</span>
          <span
            className={`font-mono-tabular font-bold w-24 text-right ${
              r.highlight ? 'text-sky-300' : 'text-white'
            }`}
          >
            {r.away}
          </span>
        </div>
      ))}
    </div>
  );
};

const LiveTacticsEditor: React.FC<{
  formation: FormationId;
  lineupCardIds: string[];
  ownedCards: PlayerCard[];
  staminas?: number[];
  onSubstitutePlayer: (slotIdx: number, card: PlayerCard) => void;
  onChangeLiveFormation: (f: FormationId) => void;
}> = ({
  formation,
  lineupCardIds,
  ownedCards,
  staminas,
  onSubstitutePlayer,
  onChangeLiveFormation,
}) => {
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const slots = FORMATIONS[formation]?.slots ?? FORMATIONS['4-2-1-3'].slots;
  const activeSet = useMemo(() => new Set(lineupCardIds), [lineupCardIds]);
  const reserves = useMemo(
    () => ownedCards.filter((c) => !activeSet.has(c.id)).sort((a, b) => b.ovr - a.ovr),
    [ownedCards, activeSet]
  );

  return (
    <div className="space-y-3 rounded-xl border border-emerald-400/25 bg-[#131B29] p-3">
      <div>
        <p className="text-[10px] font-bold tracking-wider text-emerald-400 uppercase">
          Live Formation
        </p>
        <div className="mt-1.5 grid grid-cols-3 gap-1.5">
          {(Object.keys(FORMATIONS) as FormationId[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => onChangeLiveFormation(f)}
              className={`rounded-md py-1 text-[11px] font-extrabold transition-colors ${
                formation === f
                  ? 'bg-emerald-400 text-slate-950'
                  : 'bg-[#0B1018] text-slate-300 hover:text-white'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
          {selectedSlot === null
            ? 'Select Active Player to Substitute'
            : `Pick Replacement for ${slots[selectedSlot]?.displayLabel ?? 'Player'}`}
        </p>

        {selectedSlot === null ? (
          <div className="mt-1.5 max-h-36 overflow-y-auto space-y-1 pr-1">
            {slots.map((slot, idx) => {
              const card = CARD_MAP[lineupCardIds[idx]];
              const stamPct = Math.round((staminas?.[idx] ?? 1) * 100);
              return (
                <button
                  key={`${slot.displayLabel}-${idx}`}
                  type="button"
                  onClick={() => setSelectedSlot(idx)}
                  className="flex w-full items-center justify-between rounded-lg bg-[#0B1018] px-2.5 py-1.5 text-left text-xs hover:bg-slate-800"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono-tabular w-8 text-[10px] font-extrabold text-emerald-400">
                      {slot.displayLabel}
                    </span>
                    <span className="truncate font-semibold text-white">
                      {card ? card.name : `Player #${idx + 1}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`font-mono-tabular text-[10px] font-bold ${
                        stamPct < 45
                          ? 'text-rose-400'
                          : stamPct < 70
                            ? 'text-amber-300'
                            : 'text-emerald-400'
                      }`}
                    >
                      {stamPct}% STM
                    </span>
                    <ArrowLeftRight className="h-3 w-3 text-slate-400" />
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mt-1.5 space-y-1.5">
            <button
              type="button"
              onClick={() => setSelectedSlot(null)}
              className="text-[11px] font-bold text-sky-400 hover:underline"
            >
              ← Cancel Selection
            </button>
            <div className="max-h-32 overflow-y-auto space-y-1 pr-1">
              {reserves.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">
                  No reserve players in club. Spin packs to unlock more substitutes.
                </p>
              ) : (
                reserves.slice(0, 24).map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => {
                      onSubstitutePlayer(selectedSlot, card);
                      setSelectedSlot(null);
                    }}
                    className="flex w-full items-center justify-between rounded-lg bg-[#0B1018] px-2.5 py-1.5 text-left text-xs hover:bg-emerald-950/50"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono-tabular text-[10px] font-extrabold text-amber-300 w-7">
                        {card.ovr}
                      </span>
                      <span className="font-mono-tabular text-[10px] text-slate-400 w-8">
                        {card.displayPosition ?? card.role}
                      </span>
                      <span className="truncate font-semibold text-white">{card.name}</span>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-400 uppercase shrink-0">
                      Sub On
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const MatchHud: React.FC<MatchHudProps> = ({
  hud,
  matchKind,
  difficulty,
  homeTeam,
  awayTeam,
  homeLabel,
  awayLabel,
  lastRewardCoins = 0,
  lastRewardXp = 0,
  cameraMode,
  graphicsQuality,
  weatherPreset,
  muted,
  ownedCards = [],
  lineupCardIds = [],
  formation = '4-2-1-3',
  onCameraModeChange,
  onChangeGraphicsQuality,
  onChangeWeatherPreset,
  onToggleMute,
  onPauseToggle,
  onRestartMatch,
  onReturnMenu,
  onResumeSecondHalf,
  onSkipReplay,
  onResetTrainingBall,
  onSubstitutePlayer,
  onChangeLiveFormation,
  onStartExtraTime,
  onStartTiebreakerShootout,
  onTiebreakerAimChange,
  onTiebreakerShoot,
  onTiebreakerKeeperDive,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showLiveTactics, setShowLiveTactics] = useState(false);
  const [selectedTbAim, setSelectedTbAim] = useState(0);
  const { isMobileLandscape, isMobilePortrait } = useViewportMode();

  const isPvp = matchKind === 'pvp';
  const isTraining = matchKind === 'training';
  const totalPossession =
    hud.stats.homePossessionSeconds + hud.stats.awayPossessionSeconds;
  const homePossPct =
    totalPossession > 0.5
      ? Math.round((hud.stats.homePossessionSeconds / totalPossession) * 100)
      : 50;
  const awayPossPct = 100 - homePossPct;

  const formattedClock = isTraining ? 'TRAIN' : `${String(hud.matchMinute).padStart(2, '0')}'`;
  const displayHomeName = homeLabel || homeTeam.name;
  const displayAwayName = awayLabel || awayTeam.name;
  const hideDesktopPanels = isMobileLandscape || isMobilePortrait;
  const periodLabel = hud.matchPeriodLabel ?? (hud.half === 2 ? '2ND HALF' : '1ST HALF');
  const sortedRatings = useMemo(
    () => [...(hud.playerRatings ?? [])].sort((a, b) => b.rating - a.rating),
    [hud.playerRatings]
  );

  const setPieceBannerLabel =
    hud.setPieceType === 'penalty'
      ? 'PENALTY KICK'
      : hud.setPieceType === 'offside_fk'
        ? 'OFFSIDE · INDIRECT FREE KICK'
        : hud.setPieceType === 'corner'
          ? 'CORNER KICK'
          : hud.setPieceType === 'throw_in'
            ? 'THROW-IN'
            : hud.setPieceType === 'goal_kick'
              ? 'GOAL KICK'
              : 'DIRECT FREE KICK';

  return (
    <>
      {/* TOP-LEFT BROADCAST SCOREBOARD & TIMER */}
      <div className="pointer-events-none fixed left-2.5 top-2.5 z-20 flex flex-col gap-1 sm:left-5 sm:top-4">
        <div className="pointer-events-auto flex items-center overflow-hidden rounded-lg border border-white/15 bg-[#0B1018]/92 shadow-2xl">
          <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2">
            <span
              className="h-4 sm:h-5 w-1.5 rounded-sm shrink-0"
              style={{ backgroundColor: homeTeam.primaryColor }}
            />
            <ClubCrest teamId={homeTeam.id} size={18} className="hidden sm:block shrink-0" />
            <span className="font-display text-sm sm:text-lg font-extrabold tracking-wide text-white whitespace-nowrap">
              {homeTeam.shortName}
            </span>
            {(hud.stats.homeReds ?? 0) > 0 && (
              <span className="h-3 w-2 rounded-[2px] bg-rose-500" title="Red Card" />
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 border-x border-white/10 bg-[#131B29] px-2.5 sm:px-3 py-1.5 sm:py-2">
            <span className="font-mono-tabular text-base sm:text-lg font-bold text-white">
              {hud.homeScore}
            </span>
            <span className="text-slate-500 font-bold">-</span>
            <span className="font-mono-tabular text-base sm:text-lg font-bold text-white">
              {hud.awayScore}
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 sm:py-2">
            {(hud.stats.awayReds ?? 0) > 0 && (
              <span className="h-3 w-2 rounded-[2px] bg-rose-500" title="Red Card" />
            )}
            <span className="font-display text-sm sm:text-lg font-extrabold tracking-wide text-white whitespace-nowrap">
              {awayTeam.shortName}
            </span>
            <ClubCrest teamId={awayTeam.id} size={18} className="hidden sm:block shrink-0" />
            <span
              className="h-4 sm:h-5 w-1.5 rounded-sm shrink-0"
              style={{ backgroundColor: awayTeam.primaryColor }}
            />
          </div>

          <div className="border-l border-emerald-500/30 bg-emerald-500/15 px-2.5 sm:px-3 py-1.5 sm:py-2">
            <span className="font-mono-tabular text-xs sm:text-base font-bold text-emerald-300">
              {formattedClock}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 rounded-md border border-white/10 bg-[#0B1018]/88 px-2.5 py-0.5 sm:py-1 text-[10px] sm:text-[11px] font-semibold text-slate-300 w-fit">
          <span className={isPvp ? 'text-amber-400' : isTraining ? 'text-cyan-400' : 'text-emerald-400'}>
            {isPvp
              ? `ONLINE PVP · ${hud.pvpSide === 'away' ? 'AWAY' : 'HOME'}`
              : isTraining
                ? 'TRAINING PITCH · FREE PRACTICE'
                : `VS AI · ${difficulty.toUpperCase()} · ${periodLabel}`}
          </span>
          {!isTraining && (
            <span className="hidden sm:inline text-slate-400">
              #{hud.activePlayerNumber} {hud.activePlayerName}
            </span>
          )}
        </div>
      </div>

      {/* LIVE COMMENTARY & INJURY TICKER (Top Center) */}
      {(hud.commentary || hud.injuryAlert) && hud.phase === 'playing' && (
        <div className="pointer-events-none fixed left-1/2 top-2.5 z-20 flex -translate-x-1/2 flex-col items-center gap-1 max-w-[44vw]">
          {hud.commentary && (
            <div className="rounded-full border border-white/15 bg-[#0B1018]/88 px-3.5 py-1 text-center text-[11px] font-semibold text-slate-100 shadow-lg truncate max-w-full">
              {hud.commentary}
            </div>
          )}
          {hud.injuryAlert && (
            <div className="flex items-center gap-1.5 rounded-full border border-rose-400/50 bg-rose-950/90 px-3 py-1 text-[11px] font-bold text-rose-200 shadow-lg">
              <AlertTriangle className="h-3.5 w-3.5 text-rose-400 shrink-0" />
              <span>
                {hud.injuryAlert.severity === 'major' ? 'MAJOR INJURY:' : 'KNOCK:'}{' '}
                {hud.injuryAlert.playerName} ({hud.injuryAlert.side.toUpperCase()})
              </span>
            </div>
          )}
        </div>
      )}

      {/* TOP-RIGHT QUICK MATCH ACTIONS */}
      <div className="fixed right-2.5 top-2.5 z-20 flex items-center gap-1.5 sm:right-5 sm:top-4 sm:gap-2">
        {isTraining && onResetTrainingBall && (
          <button
            type="button"
            onClick={onResetTrainingBall}
            className="flex min-h-[34px] sm:min-h-[38px] items-center gap-1 rounded-lg border border-cyan-400/35 bg-[#0B1018]/92 px-2.5 sm:px-3 py-1 text-[11px] font-bold text-cyan-300 hover:bg-slate-800 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Ball</span>
          </button>
        )}

        <button
          type="button"
          onClick={() =>
            onCameraModeChange(
              cameraMode === 'broadcast'
                ? 'action'
                : cameraMode === 'action'
                  ? 'tactical'
                  : 'broadcast'
            )
          }
          className="flex min-h-[34px] sm:min-h-[38px] items-center gap-1 rounded-lg border border-white/15 bg-[#0B1018]/92 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-800 capitalize whitespace-nowrap"
          title="Cycle Camera View"
        >
          <Camera className="h-3.5 w-3.5 text-emerald-400" />
          <span className="hidden sm:inline">{cameraMode}</span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          className="flex h-[34px] w-[34px] sm:h-[38px] sm:w-[38px] items-center justify-center rounded-lg border border-white/15 bg-[#0B1018]/92 text-slate-200 hover:bg-slate-800"
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>

        {isPvp || isTraining ? (
          <button
            type="button"
            onClick={onReturnMenu}
            className="flex min-h-[34px] sm:min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#0B1018]/92 px-2.5 sm:px-3 py-1 text-xs font-semibold text-rose-300 hover:bg-slate-800 whitespace-nowrap"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{isTraining ? 'End Training' : 'Leave'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onPauseToggle}
            className="flex min-h-[34px] sm:min-h-[38px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#0B1018]/92 px-2.5 sm:px-3 py-1 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
            aria-label="Pause match"
          >
            <Pause className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Pause</span>
          </button>
        )}
      </div>

      {/* TRAINING LIVE TELEMETRY WIDGET */}
      {isTraining && hud.trainingStats && (
        <div className="pointer-events-none fixed left-2.5 top-[88px] sm:top-[92px] z-20 rounded-xl border border-cyan-400/25 bg-[#0B1018]/88 px-3 py-2 text-[11px] shadow-xl sm:left-5">
          <p className="font-bold tracking-wider text-cyan-400 uppercase">Training Counters</p>
          <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-0.5 font-mono-tabular text-slate-200">
            <span>Goals: <strong className="text-emerald-400">{hud.trainingStats.goals}</strong></span>
            <span>Passes: <strong className="text-amber-300">{hud.trainingStats.passes}</strong></span>
            <span>Tackles: <strong className="text-sky-300">{hud.trainingStats.tackles}</strong></span>
            <span>Shot: <strong className="text-white">{hud.trainingStats.lastShotKmh} km/h</strong></span>
          </div>
        </div>
      )}

      {/* DESKTOP BOTTOM-LEFT ACTIVE PLAYER NAMEPLATE */}
      {!hideDesktopPanels && hud.phase !== 'penalty' && (
        <div className="pointer-events-none fixed bottom-4 left-5 z-20 hidden lg:block">
          <div className="rounded-xl border border-white/12 bg-[#0B1018]/92 px-4 py-3 shadow-xl min-w-[210px]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="font-mono-tabular text-sm font-bold text-emerald-400">
                  #{hud.activePlayerNumber}
                </span>
                <span className="font-display text-lg font-bold text-white tracking-wide">
                  {hud.activePlayerName}
                </span>
              </div>
              <span className="text-[11px] font-mono-tabular text-slate-400">
                {hud.activePlayerRole}
              </span>
            </div>

            <div className="mt-2 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-400">Stamina</span>
                <div className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-emerald-400 transition-transform duration-75"
                    style={{ transform: `scaleX(${hud.stamina})`, transformOrigin: 'left' }}
                  />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-slate-400">Shot Power</span>
                <div className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-amber-400 transition-transform duration-75"
                    style={{ transform: `scaleX(${hud.shotCharge})`, transformOrigin: 'left' }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DESKTOP BOTTOM-RIGHT 2D TACTICAL PITCH RADAR */}
      {!hideDesktopPanels && hud.phase !== 'penalty' && (
        <div className="pointer-events-none fixed bottom-4 right-5 z-20 hidden lg:block">
          <div className="relative h-[112px] w-[172px] overflow-hidden rounded-lg border border-white/15 bg-[#0D2B19]/92 shadow-xl">
            <div className="absolute inset-1.5 border border-white/25" />
            <div className="absolute inset-y-1.5 left-1/2 w-px bg-white/25" />
            <div className="absolute left-1/2 top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/25" />
            <div className="absolute left-1.5 top-1/2 h-11 w-4 -translate-y-1/2 border border-l-0 border-white/25" />
            <div className="absolute right-1.5 top-1/2 h-11 w-4 -translate-y-1/2 border border-r-0 border-white/25" />

            {hud.radarDots.map((dot, idx) => {
              const leftPct = 50 + -dot.nz * 45;
              const topPct = 50 + dot.nx * 42;
              if (dot.side === 'ball') {
                return (
                  <span
                    key={`ball-${idx}`}
                    className="absolute h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-300 ring-1 ring-black"
                    style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  />
                );
              }
              const color =
                dot.side === 'home'
                  ? dot.active
                    ? '#10B981'
                    : homeTeam.primaryColor
                  : awayTeam.primaryColor;
              return (
                <span
                  key={`${dot.side}-${idx}`}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${
                    dot.active ? 'h-2.5 w-2.5 ring-2 ring-emerald-300 z-10' : 'h-1.5 w-1.5 opacity-90'
                  }`}
                  style={{
                    left: `${leftPct}%`,
                    top: `${topPct}%`,
                    backgroundColor: color,
                  }}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* COLLAPSIBLE BOTTOM CONTROL DOCK (Desktop Center) */}
      {!hideDesktopPanels && hud.phase !== 'penalty' && (
        <div
          className={`fixed bottom-4 left-1/2 z-20 hidden -translate-x-1/2 flex-col items-center transition-transform duration-200 lg:flex ${
            dockCollapsed ? 'translate-y-[calc(100%-30px)]' : 'translate-y-0'
          }`}
        >
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/15 bg-[#0B1018]/92 px-3 py-1 text-[11px] font-medium text-slate-300 hover:text-white whitespace-nowrap"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>Show Controls</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>Hide Controls</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#0B1018]/92 px-3 py-2 shadow-2xl">
            <div className="flex items-center gap-1.5 text-[11px] text-slate-300 whitespace-nowrap">
              <span className="font-mono-tabular font-semibold text-white">WASD</span>
              <span className="text-slate-500">Move</span>
              <span className="text-slate-600">&middot;</span>
              <span className="font-mono-tabular font-semibold text-emerald-400">Space</span>
              <span className="text-slate-500">Shoot</span>
              <span className="text-slate-600">&middot;</span>
              <span className="font-mono-tabular font-semibold text-amber-400">E</span>
              <span className="text-slate-500">Pass</span>
              <span className="text-slate-600">&middot;</span>
              <span className="font-mono-tabular font-semibold text-sky-400">R</span>
              <span className="text-slate-500">Thru</span>
              <span className="text-slate-600">&middot;</span>
              <span className="font-mono-tabular font-semibold text-cyan-300">X</span>
              <span className="text-slate-500">Skill</span>
              <span className="text-slate-600">&middot;</span>
              <span className="font-mono-tabular font-semibold text-indigo-300">Z</span>
              <span className="text-slate-500">Match-Up</span>
              <span className="text-slate-600">&middot;</span>
              <span className="font-mono-tabular font-semibold text-rose-400">T</span>
              <span className="text-slate-500">Tackle</span>
              <span className="text-slate-600">&middot;</span>
              <span className="font-mono-tabular font-semibold text-white">Q</span>
              <span className="text-slate-500">Switch</span>
            </div>

            <div className="h-5 w-px bg-white/10" />

            <button
              type="button"
              onClick={() => setShowHelp((v) => !v)}
              className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#131B29] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>Help</span>
            </button>
          </div>
        </div>
      )}

      {/* FOUL REPLAY OVERLAY (SLOW MOTION 3D REPLAY + SKIP) */}
      {hud.phase === 'foul_replay' && hud.activeFoul && (
        <div className="fixed inset-x-0 bottom-6 z-30 flex flex-col items-center gap-2 px-4">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-400/50 bg-[#0B1018]/92 px-5 py-3 shadow-2xl max-w-xl w-full">
            <div>
              <p className="flex items-center gap-2 text-xs font-extrabold tracking-widest text-amber-400 uppercase">
                <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse" />
                <span>VAR / Foul Replay · Slow Motion</span>
              </p>
              <p className="mt-0.5 text-sm font-bold text-white">{hud.activeFoul.description}</p>
            </div>
            {onSkipReplay && (
              <button
                type="button"
                onClick={onSkipReplay}
                className="flex items-center gap-1.5 rounded-lg bg-white/15 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/25 whitespace-nowrap"
              >
                <FastForward className="h-3.5 w-3.5" />
                <span>Skip Replay</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* REFEREE DECISION / CARD OVERLAY */}
      {hud.phase === 'referee_cutscene' && hud.activeFoul && (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-30 flex justify-center px-4">
          <div className="flex items-center gap-4 rounded-xl border border-white/20 bg-[#0B1018]/94 px-6 py-4 shadow-2xl max-w-lg">
            {hud.activeFoul.card !== 'none' && (
              <div
                className={`h-14 w-10 rounded-md shadow-lg shrink-0 ${
                  hud.activeFoul.card === 'red' ? 'bg-rose-500' : 'bg-amber-400'
                }`}
              />
            )}
            <div>
              <p className="text-xs font-extrabold tracking-widest text-sky-400 uppercase">
                Referee Decision ·{' '}
                {hud.activeFoul.card === 'red'
                  ? 'RED CARD (SENT OFF)'
                  : hud.activeFoul.card === 'yellow'
                    ? 'YELLOW CARD'
                    : 'FOUL'}
              </p>
              <p className="mt-0.5 font-display text-xl font-extrabold text-white">
                #{hud.activeFoul.offenderNumber} {hud.activeFoul.offenderName}
              </p>
              <p className="text-xs text-slate-300">{hud.activeFoul.description}</p>
            </div>
          </div>
        </div>
      )}

      {/* SET PIECE AIMING OVERLAY */}
      {hud.phase === 'set_piece' && (
        <div className="pointer-events-none fixed left-1/2 top-16 z-30 -translate-x-1/2">
          <div className="rounded-xl border border-emerald-400/50 bg-[#0B1018]/92 px-5 py-2 text-center shadow-2xl">
            <p className="font-display text-lg font-extrabold tracking-wide text-emerald-300 uppercase">
              {setPieceBannerLabel}
            </p>
            <p className="text-xs text-slate-200">
              {hud.setPieceSide === 'home'
                ? 'Aim with Stick / Arrows and press SHOOT or PASS'
                : `${awayTeam.shortName} preparing to take the kick...`}
            </p>
          </div>
        </div>
      )}

      {/* GOAL CELEBRATION OVERLAY */}
      {hud.phase === 'goal' && hud.goalBannerText && (
        <div className="pointer-events-none fixed inset-x-0 bottom-10 z-30 flex justify-center px-4">
          <div
            className="flex items-center gap-4 rounded-xl border border-emerald-400/60 bg-[#0B1018]/94 px-6 py-4 shadow-2xl"
            style={{
              borderLeftWidth: '5px',
              borderLeftColor:
                hud.lastScorerSide === 'away' ? awayTeam.primaryColor : homeTeam.primaryColor,
            }}
          >
            <ClubCrest
              teamId={hud.lastScorerSide === 'away' ? awayTeam.id : homeTeam.id}
              size={44}
              className="shrink-0"
            />
            <div>
              <p className="font-display text-3xl sm:text-5xl font-extrabold italic tracking-tight text-emerald-400 leading-none">
                GOAL!
              </p>
              <p className="mt-1 font-display text-lg sm:text-xl font-bold tracking-wide text-white">
                {hud.goalScorerName
                  ? `#${hud.goalScorerNumber ?? ''} ${hud.goalScorerName.toUpperCase()} · ${hud.goalMinute ?? hud.matchMinute}'`
                  : hud.goalBannerText}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* GOAL REPLAY OVERLAY (SLOW MOTION 3D REPLAY + SKIP) */}
      {hud.phase === 'goal_replay' && (
        <div className="fixed inset-x-0 bottom-6 z-30 flex flex-col items-center gap-2 px-4">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-400/55 bg-[#0B1018]/94 px-5 py-3 shadow-2xl max-w-xl w-full">
            <div className="flex items-center gap-3">
              <ClubCrest
                teamId={hud.lastScorerSide === 'away' ? awayTeam.id : homeTeam.id}
                size={32}
                className="shrink-0"
              />
              <div>
                <p className="flex items-center gap-2 text-xs font-extrabold tracking-widest text-emerald-400 uppercase">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>GOAL REPLAY · SLOW MOTION</span>
                </p>
                <p className="mt-0.5 font-display text-base sm:text-lg font-extrabold text-white">
                  {hud.goalScorerName
                    ? `#${hud.goalScorerNumber ?? ''} ${hud.goalScorerName.toUpperCase()} · ${hud.goalMinute ?? hud.matchMinute}'`
                    : hud.goalBannerText || 'Clinical Finish'}
                </p>
              </div>
            </div>
            {onSkipReplay && (
              <button
                type="button"
                onClick={onSkipReplay}
                className="flex items-center gap-1.5 rounded-lg bg-white/15 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/25 whitespace-nowrap"
              >
                <FastForward className="h-3.5 w-3.5" />
                <span>Skip Replay</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* POST-MATCH INTERACTIVE TIEBREAKER PENALTY SHOOTOUT OVERLAY */}
      {hud.phase === 'penalty' && hud.tiebreakerShootout?.active && (
        <div className="fixed inset-x-0 bottom-3 z-30 flex flex-col items-center gap-2 px-3">
          <div className="w-full max-w-lg rounded-2xl border border-emerald-400/45 bg-[#0B1018]/95 p-3.5 shadow-2xl space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="font-display text-sm font-extrabold text-emerald-300">
                  {homeTeam.shortName}
                </span>
                <div className="flex gap-1">
                  {hud.tiebreakerShootout.resultsHome.slice(0, 5).map((r, i) => (
                    <span
                      key={`h-${i}`}
                      className={`h-3.5 w-3.5 rounded-full border ${
                        r === 'goal'
                          ? 'bg-emerald-400 border-emerald-300'
                          : r === 'miss'
                            ? 'bg-rose-500 border-rose-400'
                            : 'bg-slate-800 border-white/25'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="font-mono-tabular text-base font-extrabold text-white">
                {hud.tiebreakerShootout.homeGoals} - {hud.tiebreakerShootout.awayGoals}
              </div>

              <div className="flex items-center gap-1.5">
                <div className="flex gap-1">
                  {hud.tiebreakerShootout.resultsAway.slice(0, 5).map((r, i) => (
                    <span
                      key={`a-${i}`}
                      className={`h-3.5 w-3.5 rounded-full border ${
                        r === 'goal'
                          ? 'bg-emerald-400 border-emerald-300'
                          : r === 'miss'
                            ? 'bg-rose-500 border-rose-400'
                            : 'bg-slate-800 border-white/25'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-display text-sm font-extrabold text-sky-300">
                  {awayTeam.shortName}
                </span>
              </div>
            </div>

            <p className="text-center text-xs font-bold text-amber-300">
              Round {hud.tiebreakerShootout.round} · {hud.tiebreakerShootout.statusText}
            </p>

            {!hud.tiebreakerShootout.finished && hud.tiebreakerShootout.turn === 'home' && (
              <div className="flex flex-col gap-2">
                <div className="grid grid-cols-5 gap-1.5">
                  {[
                    { label: 'Far L', x: -0.85 },
                    { label: 'Left', x: -0.45 },
                    { label: 'Center', x: 0 },
                    { label: 'Right', x: 0.45 },
                    { label: 'Far R', x: 0.85 },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => {
                        setSelectedTbAim(opt.x);
                        onTiebreakerAimChange?.(opt.x);
                      }}
                      className={`rounded-lg py-1.5 text-[11px] font-bold transition-colors ${
                        Math.abs(selectedTbAim - opt.x) < 0.1
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-[#131B29] text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={onTiebreakerShoot}
                  className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
                >
                  <Target className="h-4 w-4" />
                  <span>SHOOT PENALTY (SPACE)</span>
                </button>
              </div>
            )}

            {!hud.tiebreakerShootout.finished && hud.tiebreakerShootout.turn === 'away' && (
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onTiebreakerKeeperDive?.(-1)}
                  className="rounded-xl bg-sky-500/90 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-sky-400"
                >
                  DIVE LEFT
                </button>
                <button
                  type="button"
                  onClick={() => onTiebreakerKeeperDive?.(0)}
                  className="rounded-xl bg-white/15 py-2.5 text-xs font-extrabold text-white hover:bg-white/25"
                >
                  STAY CENTER
                </button>
                <button
                  type="button"
                  onClick={() => onTiebreakerKeeperDive?.(1)}
                  className="rounded-xl bg-sky-500/90 py-2.5 text-xs font-extrabold text-slate-950 hover:bg-sky-400"
                >
                  DIVE RIGHT
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* HALF-TIME (45') MODAL */}
      {hud.phase === 'halftime' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-3">
          <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl border border-white/15 bg-[#0E141F] p-5 shadow-2xl space-y-3.5">
            <div className="text-center">
              <p className="text-xs font-bold tracking-widest text-amber-400 uppercase">
                Half-Time Whistle &middot; 45&apos;
              </p>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-white">
                {homeTeam.shortName} {hud.homeScore} - {hud.awayScore} {awayTeam.shortName}
              </h2>
            </div>

            <MatchStatsBreakdown
              stats={hud.stats}
              homePossPct={homePossPct}
              awayPossPct={awayPossPct}
              compact
            />

            {onSubstitutePlayer && onChangeLiveFormation && (
              <div>
                <button
                  type="button"
                  onClick={() => setShowLiveTactics((v) => !v)}
                  className="flex w-full items-center justify-between rounded-xl border border-white/12 bg-[#131B29] px-3.5 py-2 text-xs font-bold text-emerald-300 hover:bg-slate-800"
                >
                  <span>Substitutions &amp; Formation ({formation})</span>
                  <span>{showLiveTactics ? 'Hide' : 'Edit'}</span>
                </button>
                {showLiveTactics && (
                  <div className="mt-2">
                    <LiveTacticsEditor
                      formation={formation}
                      lineupCardIds={lineupCardIds}
                      ownedCards={ownedCards}
                      staminas={hud.activeSlotStaminas}
                      onSubstitutePlayer={onSubstitutePlayer}
                      onChangeLiveFormation={onChangeLiveFormation}
                    />
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={onResumeSecondHalf}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Kick Off 2nd Half</span>
            </button>
          </div>
        </div>
      )}

      {/* CONTROLS MODAL */}
      {showHelp && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-4">
          <div className="w-full max-w-md rounded-xl border border-white/15 bg-[#0E141F] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-white">11v11 Match Controls</h3>
              <button
                type="button"
                onClick={() => setShowHelp(false)}
                className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
              >
                Close
              </button>
            </div>
            <div className="mt-4 space-y-2 text-sm text-slate-300">
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <span>Move / Dribble</span>
                <span className="font-mono-tabular font-semibold text-white">W, A, S, D / Arrows</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <span>Shoot / Header (Hold Power)</span>
                <span className="font-mono-tabular font-semibold text-emerald-400">Spacebar</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <span>Pass to Teammate</span>
                <span className="font-mono-tabular font-semibold text-amber-400">E / F</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <span>Through Pass</span>
                <span className="font-mono-tabular font-semibold text-sky-400">R</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <span>Skill Move (360 Roulette / Stepover)</span>
                <span className="font-mono-tabular font-semibold text-cyan-300">X</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <span>Match-Up (Defensive Jockey)</span>
                <span className="font-mono-tabular font-semibold text-indigo-300">Z (Hold)</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <span>Slide / Standing Tackle</span>
                <span className="font-mono-tabular font-semibold text-rose-400">T / K</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <span>Switch Active Player</span>
                <span className="font-mono-tabular font-semibold text-white">Q</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <span>Sprint / Dash</span>
                <span className="font-mono-tabular font-semibold text-white">Shift</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Camera / Pause</span>
                <span className="font-mono-tabular font-semibold text-white">C / Esc</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PAUSE MODAL (VS AI) */}
      {hud.phase === 'paused' && !isPvp && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-3">
          <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-xl border border-white/15 bg-[#0E141F] p-5 shadow-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Match Paused
            </h2>
            <p className="mt-0.5 text-sm text-slate-400">
              {displayHomeName} {hud.homeScore} - {hud.awayScore} {displayAwayName} &middot; {formattedClock}
            </p>

            <div className="mt-3 space-y-2.5 rounded-xl border border-white/10 bg-[#131B29] p-3">
              <div>
                <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  Graphics Quality
                </p>
                <div className="mt-1 grid grid-cols-4 gap-1.5">
                  {(['low', 'medium', 'high', 'ultra'] as GraphicsQuality[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => onChangeGraphicsQuality(q)}
                      className={`rounded-md py-1 text-[11px] font-extrabold uppercase transition-colors ${
                        graphicsQuality === q
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-[#0B1018] text-slate-300 hover:text-white'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  Stadium Weather
                </p>
                <div className="mt-1 grid grid-cols-4 gap-1.5">
                  {(['night', 'day', 'sunset', 'rain'] as WeatherPreset[]).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => onChangeWeatherPreset(w)}
                      className={`rounded-md py-1 text-[11px] font-extrabold uppercase transition-colors ${
                        weatherPreset === w
                          ? 'bg-sky-400 text-slate-950'
                          : 'bg-[#0B1018] text-slate-300 hover:text-white'
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {!isTraining && onSubstitutePlayer && onChangeLiveFormation && (
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => setShowLiveTactics((v) => !v)}
                  className="flex w-full items-center justify-between rounded-xl border border-white/12 bg-[#131B29] px-3.5 py-2 text-xs font-bold text-emerald-300 hover:bg-slate-800"
                >
                  <span>Tactics &amp; Substitutions ({formation})</span>
                  <span>{showLiveTactics ? 'Hide' : 'Open'}</span>
                </button>
                {showLiveTactics && (
                  <div className="mt-2">
                    <LiveTacticsEditor
                      formation={formation}
                      lineupCardIds={lineupCardIds}
                      ownedCards={ownedCards}
                      staminas={hud.activeSlotStaminas}
                      onSubstitutePlayer={onSubstitutePlayer}
                      onChangeLiveFormation={onChangeLiveFormation}
                    />
                  </div>
                )}
              </div>
            )}

            <div className="mt-3 flex flex-col gap-2">
              <button
                type="button"
                onClick={onPauseToggle}
                className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-emerald-400 whitespace-nowrap"
              >
                <Play className="h-4 w-4" />
                <span>Resume Match</span>
              </button>
              <button
                type="button"
                onClick={onRestartMatch}
                className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#161F30] px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Restart Match</span>
              </button>
              <button
                type="button"
                onClick={onReturnMenu}
                className="flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-white/10 bg-transparent px-5 py-2 text-sm font-medium text-slate-300 hover:bg-white/5 hover:text-white whitespace-nowrap"
              >
                <LogOut className="h-4 w-4" />
                <span>Main Menu</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FULL-TIME MATCH REPORT */}
      {hud.phase === 'fulltime' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-3">
          <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-xl border border-white/15 bg-[#0E141F] p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="text-center">
              <p className="text-xs font-semibold tracking-wider text-emerald-400 uppercase">
                {periodLabel} &middot; {hud.matchMinute}&apos;
              </p>
              <h2 className="mt-1 font-display text-3xl sm:text-4xl font-extrabold text-white">
                {hud.homeScore > hud.awayScore
                  ? `${displayHomeName} Wins`
                  : hud.homeScore < hud.awayScore
                    ? `${displayAwayName} Wins`
                    : 'Match Drawn'}
              </h2>
              {lastRewardCoins > 0 && (
                <p className="mt-1 text-sm font-semibold text-amber-300">
                  Match Reward: +{lastRewardCoins} Coins &middot; +{lastRewardXp} XP
                </p>
              )}
            </div>

            <div className="flex items-center justify-between rounded-lg border border-white/10 bg-[#131B29] px-4 py-3">
              <div className="flex items-center gap-2.5">
                <ClubCrest teamId={homeTeam.id} size={32} />
                <div>
                  <p className="font-display text-lg font-bold text-white">{displayHomeName}</p>
                  <p className="text-[11px] text-slate-400">Home</p>
                </div>
              </div>
              <div className="font-mono-tabular text-3xl font-extrabold text-white">
                {hud.homeScore} - {hud.awayScore}
              </div>
              <div className="flex items-center gap-2.5 text-right">
                <div>
                  <p className="font-display text-lg font-bold text-white">{displayAwayName}</p>
                  <p className="text-[11px] text-slate-400">Away</p>
                </div>
                <ClubCrest teamId={awayTeam.id} size={32} />
              </div>
            </div>

            {hud.motmName && (
              <div className="rounded-xl border border-amber-400/35 bg-gradient-to-r from-amber-500/15 to-transparent px-3.5 py-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-amber-400" />
                    <span className="text-xs font-extrabold tracking-wider text-amber-300 uppercase">
                      Man of the Match
                    </span>
                  </div>
                  <span className="font-display text-base font-extrabold text-white">
                    {hud.motmName}
                  </span>
                </div>
                {sortedRatings.length > 0 && (
                  <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
                    {sortedRatings.slice(0, 4).map((r) => (
                      <div
                        key={r.slotIndex}
                        className="flex items-center justify-between rounded bg-[#0B1018]/80 px-2 py-1"
                      >
                        <span className="truncate text-slate-200 font-semibold">
                          <span className="text-slate-400 mr-1">{r.position}</span>
                          {r.name}
                        </span>
                        <span className="flex items-center gap-0.5 font-mono-tabular font-bold text-emerald-300 shrink-0">
                          {r.isMotm && <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />}
                          {r.rating.toFixed(1)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <MatchStatsBreakdown
              stats={hud.stats}
              homePossPct={homePossPct}
              awayPossPct={awayPossPct}
            />

            {hud.homeScore === hud.awayScore && !isPvp && !isTraining && (
              <div className="flex flex-col sm:flex-row gap-2">
                {!hud.isExtraTime && onStartExtraTime && (
                  <button
                    type="button"
                    onClick={onStartExtraTime}
                    className="flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg border border-amber-400/50 bg-amber-400/15 px-4 py-2 text-xs font-extrabold text-amber-300 hover:bg-amber-400/25 uppercase"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>Play Extra Time</span>
                  </button>
                )}
                {onStartTiebreakerShootout && (
                  <button
                    type="button"
                    onClick={onStartTiebreakerShootout}
                    className="flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg border border-sky-400/50 bg-sky-400/15 px-4 py-2 text-xs font-extrabold text-sky-300 hover:bg-sky-400/25 uppercase"
                  >
                    <Target className="h-3.5 w-3.5" />
                    <span>Penalty Shootout</span>
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-col gap-2.5 sm:flex-row">
              {(!isPvp || hud.pvpSide === 'home') && (
                <button
                  type="button"
                  onClick={onRestartMatch}
                  className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-emerald-400 whitespace-nowrap"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{isPvp ? 'Rematch' : 'Restart Match'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onReturnMenu}
                className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#161F30] px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
              >
                <span>Main Menu</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
