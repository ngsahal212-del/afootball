import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Check,
  Copy,
  Crosshair,
  Dumbbell,
  Globe,
  Lock,
  Play,
  RefreshCw,
  Shield,
  User,
  Wifi,
  Zap,
} from 'lucide-react';
import { TEAMS, TEAM_MAP } from '../data/teams';
import { PvpConnectionState, fetchOpenRooms } from '../services/pvpClient';
import {
  AIDifficulty,
  GraphicsQuality,
  MatchDurationOption,
  PvpRoomInfo,
  TeamConfig,
  TeamId,
  WeatherPreset,
} from '../types/game';
import { useViewportMode } from '../utils/viewport';
import { ClubCrest } from './ClubCrest';

interface MatchMenuPanelProps {
  selectedTeam: TeamConfig;
  opponentTeam: TeamConfig;
  useMyClubXI: boolean;
  myClubOvr: number;
  difficulty: AIDifficulty;
  matchDuration?: MatchDurationOption;
  weatherPreset: WeatherPreset;
  graphicsQuality: GraphicsQuality;
  pvpState: PvpConnectionState;
  pvpStatusMsg: string;
  pvpRoom: PvpRoomInfo | null;
  pvpSide: 'home' | 'away';
  pvpError: string | null;
  initialSubMode?: 'choose' | 'ai' | 'pvp';
  initialJoinCode?: string;
  onSelectTeam: (id: TeamId) => void;
  onSelectOpponent: (id: TeamId) => void;
  onToggleUseMyClubXI: (useCustom: boolean) => void;
  onChangeDifficulty: (d: AIDifficulty) => void;
  onChangeMatchDuration?: (duration: MatchDurationOption) => void;
  onChangeWeatherPreset: (w: WeatherPreset) => void;
  onChangeGraphicsQuality: (q: GraphicsQuality) => void;
  onStartAiMatch: () => void;
  onStartTrainingMatch: () => void;
  onStartPracticePenalty: () => void;
  onCreatePvpRoom: (isPrivate?: boolean) => void;
  onQuickMatchPvp?: () => void;
  onJoinPvpRoom: (code: string) => void;
  onSetPvpReady?: (ready: boolean) => void;
  onStartPvpMatch: () => void;
  onLeavePvpRoom: () => void;
  onBackHome?: () => void;
}

export const MatchMenuPanel: React.FC<MatchMenuPanelProps> = ({
  selectedTeam,
  opponentTeam,
  useMyClubXI,
  myClubOvr,
  difficulty,
  matchDuration = 180,
  weatherPreset,
  graphicsQuality,
  pvpState,
  pvpStatusMsg,
  pvpRoom,
  pvpSide,
  pvpError,
  initialSubMode = 'choose',
  initialJoinCode = '',
  onSelectTeam,
  onSelectOpponent,
  onToggleUseMyClubXI,
  onChangeDifficulty,
  onChangeMatchDuration,
  onChangeWeatherPreset,
  onChangeGraphicsQuality,
  onStartAiMatch,
  onStartTrainingMatch,
  onStartPracticePenalty,
  onCreatePvpRoom,
  onQuickMatchPvp,
  onJoinPvpRoom,
  onSetPvpReady,
  onStartPvpMatch,
  onLeavePvpRoom,
  onBackHome,
}) => {
  const [subMode, setSubMode] = useState<'choose' | 'ai' | 'pvp'>(initialSubMode);
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [createPrivateRoom, setCreatePrivateRoom] = useState(false);
  const [openRooms, setOpenRooms] = useState<PvpRoomInfo[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);
  const { isMobileLandscape } = useViewportMode();

  useEffect(() => {
    setSubMode(initialSubMode);
  }, [initialSubMode]);

  useEffect(() => {
    if (initialJoinCode) {
      setJoinCode(initialJoinCode);
      setSubMode('pvp');
    }
  }, [initialJoinCode]);

  const loadRooms = async () => {
    setLoadingRooms(true);
    const list = await fetchOpenRooms();
    setOpenRooms(list);
    setLoadingRooms(false);
  };

  useEffect(() => {
    if (subMode === 'pvp' && !pvpRoom) {
      loadRooms();
    }
  }, [subMode, pvpRoom]);

  const copyInvite = async (kind: 'code' | 'link') => {
    if (!pvpRoom) return;
    const url = `${window.location.origin}${window.location.pathname}?room=${pvpRoom.code}`;
    const value = kind === 'code' ? pvpRoom.code : url;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedType(kind);
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      setCopiedType(kind);
      setTimeout(() => setCopiedType(null), 2000);
    }
  };

  // PAGE 1: MATCH MODE SELECTION (Black & Dark Blue background + 2 large premium cards matching Reference Image 1)
  if (subMode === 'choose') {
    return (
      <div
        className={`relative overflow-hidden rounded-2xl sm:rounded-3xl border border-blue-500/25 bg-[#02040B] shadow-[0_28px_80px_rgba(0,0,0,0.75)] ${
          isMobileLandscape ? 'p-4' : 'p-5 sm:p-10'
        }`}
      >
        {/* Diagonal Dark Blue Geometric Sweeps matching Reference 1 */}
        <div
          className="pointer-events-none absolute -left-24 top-10 h-64 w-[135%] -rotate-12 bg-gradient-to-r from-[#041454]/85 via-[#07268A]/55 to-transparent"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -right-24 bottom-8 h-48 w-[125%] -rotate-12 bg-gradient-to-l from-[#04134D]/80 via-[#051B6B]/45 to-transparent"
          aria-hidden="true"
        />

        <div className={`relative z-10 ${isMobileLandscape ? 'space-y-3' : 'space-y-6'}`}>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[10px] sm:text-xs font-bold tracking-[0.24em] text-sky-400 uppercase">
                NX SPORTS Match Arena · 11v11 Stadium Action
              </p>
              <h1
                className={`mt-0.5 font-display font-extrabold tracking-tight text-white ${
                  isMobileLandscape ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-5xl'
                }`}
              >
                MATCH MODE SELECTION
              </h1>
            </div>
          </div>

          {/* FOUR PLAYABLE 3D MATCH MODES: VS AI, PVP, TRAINING, PRACTICE PENALTY */}
          <div
            className={`grid gap-3 sm:gap-4 ${
              isMobileLandscape ? 'w-full grid-cols-4' : 'mx-auto max-w-6xl grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
            }`}
          >
            {/* CARD 1: VS AI CATEGORY */}
            <button
              type="button"
              onClick={() => setSubMode('ai')}
              className={`group relative flex flex-col justify-between rounded-2xl bg-white text-left text-slate-900 shadow-[0_18px_50px_rgba(2,132,199,0.22)] transition-all duration-200 hover:-translate-y-1 hover:ring-4 hover:ring-sky-400/75 ${
                isMobileLandscape ? 'min-h-[155px] p-3.5' : 'min-h-[220px] sm:min-h-[300px] p-5'
              }`}
            >
              <div>
                <span className="inline-block rounded-md bg-[#7C3AED] px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-white">
                  11v11 Match
                </span>

                <div
                  className={`flex items-center justify-center rounded-full border-[3px] border-[#0EA5E9] bg-[#E0F2FE] text-[#0284C7] shadow-[0_0_24px_rgba(14,165,233,0.35)] transition-transform duration-200 group-hover:scale-110 ${
                    isMobileLandscape ? 'mt-2 h-10 w-10' : 'mt-4 h-14 w-14'
                  }`}
                >
                  <div className="relative flex items-center justify-center">
                    <Shield className={isMobileLandscape ? 'h-5 w-5 text-[#0284C7]' : 'h-8 w-8 text-[#0284C7]'} strokeWidth={2.2} />
                    <Bot className={isMobileLandscape ? 'absolute h-2.5 w-2.5 text-[#0284C7]' : 'absolute h-3.5 w-3.5 text-[#0284C7]'} />
                  </div>
                </div>

                <h2
                  className={`font-display font-extrabold tracking-tight text-slate-950 ${
                    isMobileLandscape ? 'mt-2 text-lg' : 'mt-4 text-2xl sm:text-3xl'
                  }`}
                >
                  VS AI
                </h2>
                <p className="mt-1 text-[11px] sm:text-sm font-medium text-slate-500">
                  Play Full 11v11 Match Against AI.
                </p>
              </div>

              <div
                className={`flex items-center justify-between border-t border-slate-200 text-[11px] font-extrabold text-[#0284C7] ${
                  isMobileLandscape ? 'mt-2.5 pt-2' : 'mt-4 pt-3'
                }`}
              >
                <span>Easy · Med · Hard</span>
                <span className="transition-transform group-hover:translate-x-1">&rarr;</span>
              </div>
            </button>

            {/* CARD 2: PVP CATEGORY */}
            <button
              type="button"
              onClick={() => setSubMode('pvp')}
              className={`group relative flex flex-col justify-between rounded-2xl bg-white text-left text-slate-900 shadow-[0_18px_50px_rgba(37,99,235,0.25)] transition-all duration-200 hover:-translate-y-1 hover:ring-4 hover:ring-blue-400/75 ${
                isMobileLandscape ? 'min-h-[155px] p-3.5' : 'min-h-[220px] sm:min-h-[300px] p-5'
              }`}
            >
              <div>
                <span className="inline-block rounded-md bg-[#2563EB] px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-white">
                  Online PVP
                </span>

                <div
                  className={`flex items-center justify-center rounded-full border-[3px] border-[#0284C7] bg-[#DBEAFE] text-[#1D4ED8] shadow-[0_0_24px_rgba(37,99,235,0.35)] transition-transform duration-200 group-hover:scale-110 ${
                    isMobileLandscape ? 'mt-2 h-10 w-10' : 'mt-4 h-14 w-14'
                  }`}
                >
                  <div className="relative flex items-center justify-center">
                    <Shield className={isMobileLandscape ? 'h-5 w-5 text-[#1D4ED8]' : 'h-8 w-8 text-[#1D4ED8]'} strokeWidth={2.2} />
                    <User className={isMobileLandscape ? 'absolute h-2.5 w-2.5 text-[#1D4ED8]' : 'absolute h-3.5 w-3.5 text-[#1D4ED8]'} />
                  </div>
                </div>

                <h2
                  className={`font-display font-extrabold tracking-tight text-slate-950 ${
                    isMobileLandscape ? 'mt-2 text-lg' : 'mt-4 text-2xl sm:text-3xl'
                  }`}
                >
                  PVP MATCH
                </h2>
                <p className="mt-1 text-[11px] sm:text-sm font-medium text-slate-500">
                  Compete Real-Time Against Users.
                </p>
              </div>

              <div
                className={`flex items-center justify-between border-t border-slate-200 text-[11px] font-extrabold text-[#1D4ED8] ${
                  isMobileLandscape ? 'mt-2.5 pt-2' : 'mt-4 pt-3'
                }`}
              >
                <span>Create · Join Room</span>
                <span className="transition-transform group-hover:translate-x-1">&rarr;</span>
              </div>
            </button>

            {/* CARD 3: TRAINING MODE */}
            <button
              type="button"
              onClick={onStartTrainingMatch}
              className={`group relative flex flex-col justify-between rounded-2xl bg-white text-left text-slate-900 shadow-[0_18px_50px_rgba(16,185,129,0.22)] transition-all duration-200 hover:-translate-y-1 hover:ring-4 hover:ring-emerald-400/75 ${
                isMobileLandscape ? 'min-h-[155px] p-3.5' : 'min-h-[220px] sm:min-h-[300px] p-5'
              }`}
            >
              <div>
                <span className="inline-block rounded-md bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-white">
                  Free Practice
                </span>

                <div
                  className={`flex items-center justify-center rounded-full border-[3px] border-emerald-500 bg-emerald-100 text-emerald-700 shadow-[0_0_24px_rgba(16,185,129,0.3)] transition-transform duration-200 group-hover:scale-110 ${
                    isMobileLandscape ? 'mt-2 h-10 w-10' : 'mt-4 h-14 w-14'
                  }`}
                >
                  <Dumbbell className={isMobileLandscape ? 'h-5 w-5' : 'h-7 w-7'} />
                </div>

                <h2
                  className={`font-display font-extrabold tracking-tight text-slate-950 ${
                    isMobileLandscape ? 'mt-2 text-lg' : 'mt-4 text-2xl sm:text-3xl'
                  }`}
                >
                  TRAINING MODE
                </h2>
                <p className="mt-1 text-[11px] sm:text-sm font-medium text-slate-500">
                  Practice Passing, Shooting &amp; Tackles.
                </p>
              </div>

              <div
                className={`flex items-center justify-between border-t border-slate-200 text-[11px] font-extrabold text-emerald-700 ${
                  isMobileLandscape ? 'mt-2.5 pt-2' : 'mt-4 pt-3'
                }`}
              >
                <span>Unlimited Pitch</span>
                <span className="transition-transform group-hover:translate-x-1">&rarr;</span>
              </div>
            </button>

            {/* CARD 4: PRACTICE PENALTY MODE */}
            <button
              type="button"
              onClick={onStartPracticePenalty}
              className={`group relative flex flex-col justify-between rounded-2xl bg-white text-left text-slate-900 shadow-[0_18px_50px_rgba(245,158,11,0.22)] transition-all duration-200 hover:-translate-y-1 hover:ring-4 hover:ring-amber-400/75 ${
                isMobileLandscape ? 'min-h-[155px] p-3.5' : 'min-h-[220px] sm:min-h-[300px] p-5'
              }`}
            >
              <div>
                <span className="inline-block rounded-md bg-amber-500 px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-slate-950">
                  Spot Kicks
                </span>

                <div
                  className={`flex items-center justify-center rounded-full border-[3px] border-amber-500 bg-amber-100 text-amber-700 shadow-[0_0_24px_rgba(245,158,11,0.3)] transition-transform duration-200 group-hover:scale-110 ${
                    isMobileLandscape ? 'mt-2 h-10 w-10' : 'mt-4 h-14 w-14'
                  }`}
                >
                  <Crosshair className={isMobileLandscape ? 'h-5 w-5' : 'h-7 w-7'} />
                </div>

                <h2
                  className={`font-display font-extrabold tracking-tight text-slate-950 ${
                    isMobileLandscape ? 'mt-2 text-lg' : 'mt-4 text-2xl sm:text-3xl'
                  }`}
                >
                  PENALTY PRACTICE
                </h2>
                <p className="mt-1 text-[11px] sm:text-sm font-medium text-slate-500">
                  Replayable 3D Penalty Kicks vs Keeper.
                </p>
              </div>

              <div
                className={`flex items-center justify-between border-t border-slate-200 text-[11px] font-extrabold text-amber-700 ${
                  isMobileLandscape ? 'mt-2.5 pt-2' : 'mt-4 pt-3'
                }`}
              >
                <span>Infinite Kicks</span>
                <span className="transition-transform group-hover:translate-x-1">&rarr;</span>
              </div>
            </button>
          </div>

          {onBackHome && (
            <div className="pt-1">
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-400 to-blue-600 px-5 py-2 text-xs font-extrabold tracking-wider text-white uppercase shadow-[0_0_20px_rgba(14,165,233,0.4)] hover:brightness-110"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // MODE A: VS AI
  if (subMode === 'ai') {
    return (
      <div className="space-y-4 rounded-3xl border border-blue-500/25 bg-[#030712]/95 p-5 sm:p-7 shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSubMode('choose')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-400 to-blue-600 px-4 py-2 text-xs font-extrabold text-white shadow hover:brightness-110"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>
          <span className="font-mono-tabular text-xs font-bold text-sky-400 uppercase">
            VS AI CATEGORY · 11v11 KICKOFF
          </span>
        </div>

        {/* Difficulty & Match Length Selector */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-blue-400/20 bg-[#081020] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
                AI Difficulty
              </span>
              <span className="text-[11px] text-sky-300">
                {difficulty === 'easy'
                  ? '+150 Win Bonus'
                  : difficulty === 'medium'
                    ? '+250 Win Bonus'
                    : '+400 Win Bonus'}
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {(['easy', 'medium', 'hard'] as AIDifficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onChangeDifficulty(d)}
                  className={`rounded-lg py-2.5 text-xs font-extrabold uppercase transition-colors ${
                    difficulty === d
                      ? 'bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950'
                      : 'bg-[#0F1B30] text-slate-300 hover:text-white'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-blue-400/20 bg-[#081020] p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
                Match Duration
              </span>
              <span className="text-[11px] text-emerald-300">Full 90&apos; Simulation</span>
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {(
                [
                  { val: 120, label: '2 Min' },
                  { val: 180, label: '3 Min' },
                  { val: 300, label: '5 Min' },
                ] as { val: MatchDurationOption; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => onChangeMatchDuration?.(opt.val)}
                  className={`rounded-lg py-2.5 text-xs font-extrabold uppercase transition-colors ${
                    matchDuration === opt.val
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-[#0F1B30] text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Squad Source: My Club XI vs Licensed Clubs */}
        <div className="rounded-xl border border-blue-400/20 bg-[#081020] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
              Your Side (Home Kit &amp; Squad)
            </span>
            <div className="flex items-center gap-1 rounded-lg bg-[#0F1B30] p-1">
              <button
                type="button"
                onClick={() => onToggleUseMyClubXI(false)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                  !useMyClubXI ? 'bg-sky-400 text-slate-950' : 'text-slate-300'
                }`}
              >
                Club Roster
              </button>
              <button
                type="button"
                onClick={() => onToggleUseMyClubXI(true)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold ${
                  useMyClubXI ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                }`}
              >
                My Club XI ({myClubOvr} OVR)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TEAMS.map((team) => {
              const active = team.id === selectedTeam.id;
              return (
                <button
                  key={team.id}
                  type="button"
                  onClick={() => onSelectTeam(team.id)}
                  className={`flex items-center gap-2 rounded-lg border p-2.5 text-left transition-colors ${
                    active
                      ? 'border-sky-400 bg-[#0F2340]'
                      : 'border-white/10 bg-[#0D1628] hover:border-white/25'
                  }`}
                >
                  <ClubCrest teamId={team.id} size={26} className="shrink-0" />
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-white truncate">
                      {team.shortName}
                    </p>
                    <p className="text-[10px] text-slate-400 truncate">{team.name}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
            <div className="flex items-center gap-2">
              <ClubCrest teamId={selectedTeam.id} size={24} />
              <span className="font-display text-lg font-bold text-white">
                {useMyClubXI ? `MY CLUB (${selectedTeam.shortName})` : selectedTeam.shortName}
              </span>
              <span className="text-xs font-bold text-slate-400">VS</span>
              <ClubCrest teamId={opponentTeam.id} size={24} />
              <span className="font-display text-lg font-bold text-white">
                {opponentTeam.shortName}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-400">Opponent:</span>
              {TEAMS.filter((t) => t.id !== selectedTeam.id).map((rival) => (
                <button
                  key={rival.id}
                  type="button"
                  onClick={() => onSelectOpponent(rival.id)}
                  className={`rounded-md px-2 py-1 text-xs font-bold ${
                    opponentTeam.id === rival.id
                      ? 'bg-white text-slate-950'
                      : 'bg-[#0F1B30] text-slate-300 hover:text-white'
                  }`}
                >
                  {rival.shortName}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Stadium Atmosphere & Graphics Bar */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-blue-400/20 bg-[#081020] p-3">
            <span className="text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
              Stadium Weather &amp; Time
            </span>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {(['night', 'day', 'sunset', 'rain'] as WeatherPreset[]).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => onChangeWeatherPreset(w)}
                  className={`rounded-md py-1.5 text-[11px] font-extrabold uppercase transition-colors ${
                    weatherPreset === w
                      ? 'bg-sky-400 text-slate-950'
                      : 'bg-[#0F1B30] text-slate-300 hover:text-white'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-blue-400/20 bg-[#081020] p-3">
            <span className="text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
              Graphics Quality
            </span>
            <div className="mt-2 grid grid-cols-4 gap-1.5">
              {(['low', 'medium', 'high', 'ultra'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onChangeGraphicsQuality(q)}
                  className={`rounded-md py-1.5 text-[11px] font-extrabold uppercase transition-colors ${
                    graphicsQuality === q
                      ? 'bg-emerald-400 text-slate-950'
                      : 'bg-[#0F1B30] text-slate-300 hover:text-white'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onStartAiMatch}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 px-6 py-3 text-base font-extrabold text-white shadow-[0_0_28px_rgba(14,165,233,0.4)] hover:brightness-110"
        >
          <Play className="h-5 w-5 fill-current" />
          <span>Start Match ({difficulty.toUpperCase()})</span>
        </button>
      </div>
    );
  }

  // MODE B: ONLINE PVP
  const shareUrl = pvpRoom
    ? `${window.location.origin}${window.location.pathname}?room=${pvpRoom.code}`
    : '';

  return (
    <div className="space-y-4 rounded-3xl border border-blue-500/25 bg-[#030712]/95 p-5 sm:p-7 shadow-2xl">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            if (pvpRoom) onLeavePvpRoom();
            setSubMode('choose');
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-400 to-blue-600 px-4 py-2 text-xs font-extrabold text-white shadow hover:brightness-110"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2 text-xs font-semibold text-sky-400">
          <Wifi className="h-3.5 w-3.5" />
          <span>
            {pvpState === 'disconnected'
              ? 'Matchmaking Ready'
              : pvpState === 'connecting'
                ? 'Connecting to Server...'
                : pvpState === 'waiting'
                  ? 'Waiting for Opponent'
                  : pvpState === 'ready'
                    ? 'Connected · Ready'
                    : pvpState === 'playing'
                      ? 'Live Match'
                      : 'Connection Error'}
          </span>
        </div>
      </div>

      {pvpError && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/60 px-4 py-2.5 text-xs font-semibold text-rose-200">
          {pvpError}
        </div>
      )}

      {/* Club Choice for PVP */}
      {!pvpRoom && (
        <div className="rounded-xl border border-blue-400/20 bg-[#081020] p-4 space-y-4">
          <div>
            <p className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
              1. Pick Your Club Kit
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {TEAMS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onSelectTeam(t.id)}
                  className={`flex items-center gap-2 rounded-lg border p-2.5 text-left ${
                    selectedTeam.id === t.id
                      ? 'border-sky-400 bg-[#0F2340]'
                      : 'border-white/10 bg-[#0D1628] hover:border-white/25'
                  }`}
                >
                  <ClubCrest teamId={t.id} size={24} className="shrink-0" />
                  <span className="font-display text-sm font-bold text-white truncate">
                    {t.shortName}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 border-t border-white/10 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold tracking-wider text-slate-300 uppercase">
                2. Matchmaking &amp; Room Visibility
              </span>
              <div className="flex items-center gap-1 rounded-lg bg-[#0F1B30] p-1">
                <button
                  type="button"
                  onClick={() => setCreatePrivateRoom(false)}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold ${
                    !createPrivateRoom ? 'bg-sky-400 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  <Globe className="h-3 w-3" />
                  <span>Public</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCreatePrivateRoom(true)}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold ${
                    createPrivateRoom ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  <Lock className="h-3 w-3" />
                  <span>Private</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {onQuickMatchPvp && (
                <button
                  type="button"
                  onClick={onQuickMatchPvp}
                  className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-500 px-4 py-3 text-sm font-extrabold text-slate-950 hover:brightness-110"
                >
                  <Zap className="h-4 w-4" />
                  <span>Quick Match</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onCreatePvpRoom(createPrivateRoom)}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 px-4 py-3 text-sm font-extrabold text-white hover:brightness-110"
              >
                <User className="h-4 w-4" />
                <span>{createPrivateRoom ? 'Create Private' : 'Create Public'}</span>
              </button>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={8}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="ROOM CODE"
                  className="min-h-[48px] w-full rounded-xl border border-white/15 bg-[#0D1628] px-3 font-mono-tabular text-sm font-bold tracking-widest text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={!joinCode.trim()}
                  onClick={() => onJoinPvpRoom(joinCode.trim())}
                  className="min-h-[48px] rounded-xl bg-emerald-500 px-4 text-sm font-extrabold text-slate-950 hover:bg-emerald-400 disabled:opacity-40 whitespace-nowrap"
                >
                  Join
                </button>
              </div>
            </div>
          </div>

          {/* Open Live Lobbies */}
          <div className="border-t border-white/10 pt-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">
                Public Lobbies ({openRooms.length})
              </span>
              <button
                type="button"
                onClick={loadRooms}
                className="flex items-center gap-1 text-xs text-sky-400 hover:text-sky-300"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingRooms ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            {openRooms.length === 0 ? (
              <p className="mt-2 text-xs text-slate-400">
                No public rooms waiting right now. Tap Quick Match or Create Room!
              </p>
            ) : (
              <div className="mt-2 space-y-2 max-h-36 overflow-y-auto">
                {openRooms.map((r) => (
                  <div
                    key={r.code}
                    className="flex items-center justify-between rounded-lg bg-[#0D1628] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <ClubCrest teamId={r.hostTeamId} size={20} />
                      <span className="font-semibold text-white">{r.hostName}</span>
                      <span className="font-mono-tabular text-slate-400">#{r.code}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onJoinPvpRoom(r.code)}
                      className="rounded-md bg-sky-400 px-3 py-1 text-xs font-bold text-slate-950 hover:bg-sky-300"
                    >
                      Join
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Active PVP Room Lobby & Invite Friends */}
      {pvpRoom && (
        <div className="rounded-xl border border-sky-400/35 bg-[#081020] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-xs font-semibold text-sky-400 uppercase">
                  {pvpStatusMsg || 'Room Active'}
                </p>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                    pvpRoom.isPrivate
                      ? 'bg-amber-400/20 text-amber-300'
                      : 'bg-sky-400/20 text-sky-300'
                  }`}
                >
                  {pvpRoom.isPrivate ? 'Private' : 'Public'}
                </span>
              </div>
              <h3 className="font-display text-2xl font-extrabold text-white">
                Room Code:{' '}
                <span className="font-mono-tabular tracking-widest text-cyan-300">
                  {pvpRoom.code}
                </span>
              </h3>
            </div>
            <button
              type="button"
              onClick={onLeavePvpRoom}
              className="rounded-lg border border-white/15 bg-[#0F1B30] px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white"
            >
              Leave Room
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-sky-400/35 bg-[#0E1E38] p-3">
              <div className="flex items-center gap-3 min-w-0">
                <ClubCrest teamId={pvpRoom.hostTeamId} size={32} />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-sky-300 uppercase">
                    Host (Home · {TEAM_MAP[pvpRoom.hostTeamId].shortName})
                  </p>
                  <p className="font-display text-lg font-bold text-white truncate">
                    {pvpRoom.hostName} {pvpSide === 'home' ? '(You)' : ''}
                  </p>
                </div>
              </div>
              <span
                className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase shrink-0 ${
                  pvpRoom.hostReady
                    ? 'bg-emerald-500/25 text-emerald-300'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {pvpRoom.hostReady ? 'Ready' : 'Waiting'}
              </span>
            </div>

            <div
              className={`flex items-center justify-between gap-3 rounded-lg border p-3 ${
                pvpRoom.guestName
                  ? 'border-emerald-400/35 bg-[#0E1E38]'
                  : 'border-dashed border-white/15 bg-[#0B1424]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                {pvpRoom.guestTeamId ? (
                  <ClubCrest teamId={pvpRoom.guestTeamId} size={32} />
                ) : (
                  <Shield className="h-8 w-8 text-slate-600" />
                )}
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-emerald-300 uppercase">
                    Challenger (Away
                    {pvpRoom.guestTeamId ? ` · ${TEAM_MAP[pvpRoom.guestTeamId].shortName}` : ''})
                  </p>
                  <p className="font-display text-lg font-bold text-white truncate">
                    {pvpRoom.guestName
                      ? `${pvpRoom.guestName}${pvpSide === 'away' ? ' (You)' : ''}`
                      : 'Waiting for opponent...'}
                  </p>
                </div>
              </div>
              {pvpRoom.guestName && (
                <span
                  className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase shrink-0 ${
                    pvpRoom.guestReady
                      ? 'bg-emerald-500/25 text-emerald-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {pvpRoom.guestReady ? 'Ready' : 'Not Ready'}
                </span>
              )}
            </div>
          </div>

          <div className="rounded-lg bg-[#0D1628] p-3.5 space-y-2">
            <p className="text-xs font-semibold text-slate-300">Invite Friends</p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 min-w-[180px] rounded-md border border-white/10 bg-[#070D19] px-2.5 py-1.5 font-mono-tabular text-xs text-slate-300 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => copyInvite('code')}
                className="flex items-center gap-1 rounded-md bg-[#16233B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
              >
                {copiedType === 'code' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedType === 'code' ? 'Code Copied' : 'Copy Code'}</span>
              </button>
              <button
                type="button"
                onClick={() => copyInvite('link')}
                className="flex items-center gap-1 rounded-md bg-sky-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-300"
              >
                {copiedType === 'link' ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copiedType === 'link' ? 'Link Copied' : 'Invite Link'}</span>
              </button>
            </div>
          </div>

          {pvpRoom.status === 'ready' ? (
            <div className="flex flex-col sm:flex-row gap-2.5">
              {onSetPvpReady && (
                <button
                  type="button"
                  onClick={() => {
                    const amReady =
                      pvpSide === 'home' ? Boolean(pvpRoom.hostReady) : Boolean(pvpRoom.guestReady);
                    onSetPvpReady(!amReady);
                  }}
                  className={`flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-extrabold uppercase transition-colors ${
                    (pvpSide === 'home' ? pvpRoom.hostReady : pvpRoom.guestReady)
                      ? 'border border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                      : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                  }`}
                >
                  <Check className="h-4 w-4" />
                  <span>
                    {(pvpSide === 'home' ? pvpRoom.hostReady : pvpRoom.guestReady)
                      ? 'Ready Confirmed (Tap to Cancel)'
                      : 'Confirm Ready'}
                  </span>
                </button>
              )}

              {pvpSide === 'home' && (
                <button
                  type="button"
                  onClick={onStartPvpMatch}
                  className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-600 px-6 py-3 text-base font-extrabold text-white hover:brightness-110"
                >
                  <Play className="h-5 w-5 fill-current" />
                  <span>
                    {pvpRoom.hostReady && pvpRoom.guestReady
                      ? 'Kick Off Live PVP Match'
                      : 'Start Match Now'}
                  </span>
                </button>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-white/10 bg-[#0D1628] py-3 text-center text-xs font-medium text-slate-400">
              Share code <strong className="text-white">{pvpRoom.code}</strong> or open a second tab/device to join this room.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
