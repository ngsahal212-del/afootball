import React, { useState } from 'react';
import {
  AlertTriangle,
  Camera,
  ChevronDown,
  ChevronUp,
  FastForward,
  HelpCircle,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  AIDifficulty,
  CameraMode,
  GraphicsQuality,
  MatchHudState,
  MatchKind,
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
}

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
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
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
                : `VS AI · ${difficulty.toUpperCase()} · ${hud.half === 2 ? '2ND HALF' : '1ST HALF'}`}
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
      {!hideDesktopPanels && (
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
      {!hideDesktopPanels && (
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
      {!hideDesktopPanels && (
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

          <div className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#0B1018]/92 px-3.5 py-2 shadow-2xl">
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
              <span className="text-slate-500">Through</span>
              <span className="text-slate-600">&middot;</span>
              <span className="font-mono-tabular font-semibold text-rose-400">T</span>
              <span className="text-slate-500">Tackle</span>
              <span className="text-slate-600">&middot;</span>
              <span className="font-mono-tabular font-semibold text-white">Q</span>
              <span className="text-slate-500">Switch</span>
            </div>

            <div className="h-5 w-px bg-white/10" />

            <div className="flex items-center gap-1 rounded-lg bg-[#131B29] p-1">
              <Camera className="mx-1 h-3.5 w-3.5 text-slate-400 shrink-0" />
              {(['broadcast', 'action', 'tactical'] as CameraMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onCameraModeChange(mode)}
                  className={`rounded-md px-2 py-1 text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 ${
                    cameraMode === mode
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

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
              {hud.setPieceType === 'penalty'
                ? 'PENALTY KICK'
                : hud.setPieceType === 'offside_fk'
                  ? 'OFFSIDE · INDIRECT FREE KICK'
                  : 'DIRECT FREE KICK'}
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

      {/* HALF-TIME (45') MODAL */}
      {hud.phase === 'halftime' && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#0E141F] p-6 shadow-2xl space-y-4">
            <div className="text-center">
              <p className="text-xs font-bold tracking-widest text-amber-400 uppercase">
                Half-Time Whistle &middot; 45&apos;
              </p>
              <h2 className="mt-1 font-display text-3xl font-extrabold text-white">
                {homeTeam.shortName} {hud.homeScore} - {hud.awayScore} {awayTeam.shortName}
              </h2>
            </div>

            <div className="space-y-2 rounded-xl border border-white/10 bg-[#131B29] p-4 text-xs sm:text-sm">
              <div className="flex justify-between">
                <span className="font-bold text-white">{hud.stats.homeShots}</span>
                <span className="text-slate-400">Shots</span>
                <span className="font-bold text-white">{hud.stats.awayShots}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold text-white">{homePossPct}%</span>
                <span className="text-slate-400">Possession</span>
                <span className="font-bold text-white">{awayPossPct}%</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold text-white">{hud.stats.homeFouls ?? 0}</span>
                <span className="text-slate-400">Fouls</span>
                <span className="font-bold text-white">{hud.stats.awayFouls ?? 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="font-bold text-amber-400">
                  {hud.stats.homeYellows ?? 0}Y / {hud.stats.homeReds ?? 0}R
                </span>
                <span className="text-slate-400">Cards</span>
                <span className="font-bold text-amber-400">
                  {hud.stats.awayYellows ?? 0}Y / {hud.stats.awayReds ?? 0}R
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onResumeSecondHalf}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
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
            <div className="mt-4 space-y-2.5 text-sm text-slate-300">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span>Move / Dribble</span>
                <span className="font-mono-tabular font-semibold text-white">W, A, S, D / Arrows</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span>Shoot / Header (Hold Power)</span>
                <span className="font-mono-tabular font-semibold text-emerald-400">Spacebar</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span>Pass to Teammate</span>
                <span className="font-mono-tabular font-semibold text-amber-400">E / F</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span>Through Pass</span>
                <span className="font-mono-tabular font-semibold text-sky-400">R</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span>Slide / Standing Tackle</span>
                <span className="font-mono-tabular font-semibold text-rose-400">T / K</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span>Switch Active Player</span>
                <span className="font-mono-tabular font-semibold text-white">Q</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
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
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-sm rounded-xl border border-white/15 bg-[#0E141F] p-6 shadow-2xl">
            <h2 className="font-display text-3xl font-extrabold tracking-tight text-white">
              Match Paused
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {displayHomeName} {hud.homeScore} - {hud.awayScore} {displayAwayName} &middot; {formattedClock}
            </p>

            <div className="mt-4 space-y-3 rounded-xl border border-white/10 bg-[#131B29] p-3">
              <div>
                <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  Graphics Quality
                </p>
                <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                  {(['low', 'medium', 'high', 'ultra'] as GraphicsQuality[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => onChangeGraphicsQuality(q)}
                      className={`rounded-md py-1.5 text-[11px] font-extrabold uppercase transition-colors ${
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
                <div className="mt-1.5 grid grid-cols-4 gap-1.5">
                  {(['night', 'day', 'sunset', 'rain'] as WeatherPreset[]).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => onChangeWeatherPreset(w)}
                      className={`rounded-md py-1.5 text-[11px] font-extrabold uppercase transition-colors ${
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

            <div className="mt-4 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onPauseToggle}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 whitespace-nowrap"
              >
                <Play className="h-4 w-4" />
                <span>Resume Match</span>
              </button>
              <button
                type="button"
                onClick={onRestartMatch}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#161F30] px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Restart Match</span>
              </button>
              <button
                type="button"
                onClick={onReturnMenu}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-white/10 bg-transparent px-5 py-2.5 text-sm font-medium text-slate-300 hover:bg-white/5 hover:text-white whitespace-nowrap"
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
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-lg rounded-xl border border-white/15 bg-[#0E141F] p-6 sm:p-8 shadow-2xl">
            <div className="text-center">
              <p className="text-xs font-semibold tracking-wider text-emerald-400 uppercase">
                Full Time &middot; 90&apos;
              </p>
              <h2 className="mt-1 font-display text-4xl font-extrabold text-white">
                {hud.homeScore > hud.awayScore
                  ? `${displayHomeName} Wins`
                  : hud.homeScore < hud.awayScore
                    ? `${displayAwayName} Wins`
                    : 'Match Drawn'}
              </h2>
              {lastRewardCoins > 0 && (
                <p className="mt-1.5 text-sm font-semibold text-amber-300">
                  Match Reward: +{lastRewardCoins} Coins &middot; +{lastRewardXp} XP
                </p>
              )}
            </div>

            <div className="mt-5 flex items-center justify-between rounded-lg border border-white/10 bg-[#131B29] px-5 py-4">
              <div className="flex items-center gap-3">
                <ClubCrest teamId={homeTeam.id} size={36} />
                <div>
                  <p className="font-display text-xl font-bold text-white">{displayHomeName}</p>
                  <p className="text-xs text-slate-400">Home</p>
                </div>
              </div>
              <div className="font-mono-tabular text-3xl font-extrabold text-white">
                {hud.homeScore} - {hud.awayScore}
              </div>
              <div className="flex items-center gap-3 text-right">
                <div>
                  <p className="font-display text-xl font-bold text-white">{displayAwayName}</p>
                  <p className="text-xs text-slate-400">Away</p>
                </div>
                <ClubCrest teamId={awayTeam.id} size={36} />
              </div>
            </div>

            <div className="mt-4 space-y-2 text-sm">
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <span className="font-mono-tabular font-semibold text-white">{hud.stats.homeShots}</span>
                <span className="text-slate-400">Total Shots</span>
                <span className="font-mono-tabular font-semibold text-white">{hud.stats.awayShots}</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <span className="font-mono-tabular font-semibold text-white">{hud.stats.homePasses}</span>
                <span className="text-slate-400">Completed Passes</span>
                <span className="font-mono-tabular font-semibold text-white">{hud.stats.awayPasses}</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <span className="font-mono-tabular font-semibold text-white">{hud.stats.homeFouls ?? 0}</span>
                <span className="text-slate-400">Fouls</span>
                <span className="font-mono-tabular font-semibold text-white">{hud.stats.awayFouls ?? 0}</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <span className="font-mono-tabular font-semibold text-amber-400">
                  {hud.stats.homeYellows ?? 0}Y / {hud.stats.homeReds ?? 0}R
                </span>
                <span className="text-slate-400">Yellow / Red Cards</span>
                <span className="font-mono-tabular font-semibold text-amber-400">
                  {hud.stats.awayYellows ?? 0}Y / {hud.stats.awayReds ?? 0}R
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-mono-tabular font-semibold text-white">{homePossPct}%</span>
                <span className="text-slate-400">Possession</span>
                <span className="font-mono-tabular font-semibold text-white">{awayPossPct}%</span>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              {(!isPvp || hud.pvpSide === 'home') && (
                <button
                  type="button"
                  onClick={onRestartMatch}
                  className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 whitespace-nowrap"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>{isPvp ? 'Rematch' : 'Restart Match'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onReturnMenu}
                className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#161F30] px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 whitespace-nowrap"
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
