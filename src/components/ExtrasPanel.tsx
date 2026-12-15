import React from 'react';
import {
  Camera,
  Clock,
  CloudRain,
  Gamepad2,
  Monitor,
  Trophy,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CameraMode,
  DailyLeaderboardEntry,
  GraphicsQuality,
  MainSection,
  MatchDurationOption,
  WeatherPreset,
} from '../types/game';

interface ExtrasPanelProps {
  muted: boolean;
  cameraMode: CameraMode;
  graphicsQuality: GraphicsQuality;
  weatherPreset: WeatherPreset;
  matchDuration?: MatchDurationOption;
  leaderboard: DailyLeaderboardEntry[];
  onToggleMute: () => void;
  onChangeCameraMode: (mode: CameraMode) => void;
  onChangeGraphicsQuality: (q: GraphicsQuality) => void;
  onChangeWeatherPreset: (w: WeatherPreset) => void;
  onChangeMatchDuration?: (duration: MatchDurationOption) => void;
  onNavigateSection: (section: MainSection) => void;
  onReplayStartup?: () => void;
}

export const ExtrasPanel: React.FC<ExtrasPanelProps> = ({
  muted,
  cameraMode,
  graphicsQuality,
  weatherPreset,
  matchDuration = 180,
  leaderboard,
  onToggleMute,
  onChangeCameraMode,
  onChangeGraphicsQuality,
  onChangeWeatherPreset,
  onChangeMatchDuration,
  onNavigateSection,
  onReplayStartup,
}) => {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-cyan-300 uppercase">
          Settings, Match Controls &amp; Rankings
        </p>
        <h1 className="mt-1 font-display text-4xl font-extrabold text-white">EXTRAS</h1>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* AUDIO & CAMERA SETTINGS */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-2xl border border-cyan-400/20 bg-[#081220]/92 p-5 space-y-4">
            <h2 className="font-display text-2xl font-bold text-white">Game Settings</h2>

            <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0C1829] px-4 py-3">
              <div className="flex items-center gap-3">
                {muted ? (
                  <VolumeX className="h-5 w-5 text-rose-400" />
                ) : (
                  <Volume2 className="h-5 w-5 text-cyan-300" />
                )}
                <div>
                  <p className="text-sm font-bold text-white">Stadium &amp; UI Audio</p>
                  <p className="text-xs text-slate-400">
                    Crowd chants, referee whistle, kicks &amp; stadium atmosphere
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onToggleMute}
                className={`rounded-lg px-4 py-1.5 text-xs font-extrabold uppercase ${
                  muted ? 'bg-slate-700 text-slate-200' : 'bg-cyan-400 text-slate-950'
                }`}
              >
                {muted ? 'Muted' : 'Enabled'}
              </button>
            </div>

            {onChangeMatchDuration && (
              <div className="rounded-xl border border-white/10 bg-[#0C1829] p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Clock className="h-4 w-4 text-amber-300" />
                  <span>Default Match Duration</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { sec: 120, label: '2 Min' },
                      { sec: 180, label: '3 Min' },
                      { sec: 300, label: '5 Min' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.sec}
                      type="button"
                      onClick={() => onChangeMatchDuration(opt.sec)}
                      className={`rounded-lg py-2 text-xs font-extrabold uppercase transition-colors ${
                        matchDuration === opt.sec
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-[#122238] text-slate-300 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-xl border border-white/10 bg-[#0C1829] p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Camera className="h-4 w-4 text-cyan-300" />
                <span>Default Match Camera</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(['action', 'broadcast', 'tactical'] as CameraMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChangeCameraMode(mode)}
                    className={`rounded-lg py-2 text-xs font-extrabold uppercase transition-colors ${
                      cameraMode === mode
                        ? 'bg-cyan-400 text-slate-950'
                        : 'bg-[#122238] text-slate-300 hover:text-white'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0C1829] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Monitor className="h-4 w-4 text-emerald-400" />
                  <span>3D Graphics Quality</span>
                </div>
                <span className="text-[11px] font-semibold text-slate-400">
                  {graphicsQuality === 'low'
                    ? 'Battery Saver'
                    : graphicsQuality === 'medium'
                      ? 'Smooth 60 FPS'
                      : graphicsQuality === 'high'
                        ? 'Realistic Shadows'
                        : 'Max Detail & Crowd'}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(['low', 'medium', 'high', 'ultra'] as GraphicsQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onChangeGraphicsQuality(q)}
                    className={`rounded-lg py-2 text-xs font-extrabold uppercase transition-colors ${
                      graphicsQuality === q
                        ? 'bg-emerald-400 text-slate-950'
                        : 'bg-[#122238] text-slate-300 hover:text-white'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0C1829] p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <CloudRain className="h-4 w-4 text-sky-400" />
                <span>Stadium Lighting &amp; Weather</span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {(['night', 'day', 'sunset', 'rain'] as WeatherPreset[]).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => onChangeWeatherPreset(w)}
                    className={`rounded-lg py-2 text-xs font-extrabold uppercase transition-colors ${
                      weatherPreset === w
                        ? 'bg-sky-400 text-slate-950'
                        : 'bg-[#122238] text-slate-300 hover:text-white'
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigateSection('profile')}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/35 bg-[#0C1D32] px-4 py-3 text-xs font-extrabold text-white hover:border-cyan-300"
            >
              <User className="h-4 w-4 text-cyan-300" />
              <span>Manager Profile &amp; Match History</span>
            </button>

            {onReplayStartup && (
              <button
                type="button"
                onClick={onReplayStartup}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#0A1424] px-4 py-2.5 text-xs font-bold text-slate-300 hover:border-sky-400 hover:text-white"
              >
                <span>Replay NX SPORTS Intro / Switch Account</span>
              </button>
            )}
          </div>

          {/* CONTROLS GUIDE */}
          <div className="rounded-2xl border border-white/12 bg-[#081220]/92 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Gamepad2 className="h-5 w-5 text-teal-300" />
              <h2 className="font-display text-2xl font-bold text-white">Pitch Controls</h2>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {[
                { key: 'W A S D / Arrows', desc: 'Move active player' },
                { key: 'Spacebar (Hold)', desc: 'Charge & shoot ball' },
                { key: 'E / F', desc: 'Ground pass to teammate' },
                { key: 'R', desc: 'Threaded through pass' },
                { key: 'X', desc: 'Skill move / Beat defender' },
                { key: 'Z', desc: 'Match-Up jockey & contain' },
                { key: 'T / K', desc: 'Sliding tackle' },
                { key: 'Q', desc: 'Switch active defender' },
                { key: 'Shift / C', desc: 'Sprint boost · Camera' },
                { key: 'Esc / P', desc: 'Pause / Substitutions' },
              ].map((ctrl) => (
                <div key={ctrl.key} className="rounded-lg bg-[#0C1829] px-3 py-2.5">
                  <p className="font-mono-tabular font-bold text-cyan-300">{ctrl.key}</p>
                  <p className="mt-0.5 text-slate-300">{ctrl.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* DAILY PENALTY GLOBAL LEADERBOARD */}
        <div className="lg:col-span-6 rounded-2xl border border-cyan-400/20 bg-[#081220]/92 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-400" />
              <h2 className="font-display text-2xl font-bold text-white">
                Daily Penalty Leaderboard
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSection('daily')}
              className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
            >
              Play Shootout
            </button>
          </div>

          {leaderboard.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              No scores posted yet today. Play the Daily Penalty Challenge to claim #1!
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {leaderboard.slice(0, 12).map((entry, idx) => (
                <div
                  key={`${entry.playerId}_${idx}`}
                  className="flex items-center justify-between rounded-xl bg-[#0C1829] px-4 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono-tabular w-6 text-center font-extrabold text-cyan-300">
                      #{idx + 1}
                    </span>
                    <span className="font-bold text-white">{entry.username}</span>
                  </div>
                  <div className="flex items-center gap-4 font-mono-tabular">
                    <span className="text-emerald-400">{entry.goals}/5 Goals</span>
                    <span className="font-extrabold text-amber-300">{entry.score} pts</span>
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
