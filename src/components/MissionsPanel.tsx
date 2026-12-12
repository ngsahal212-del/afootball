import React from 'react';
import { Award, CheckCircle2, Coins, Gem, Target, Trophy } from 'lucide-react';
import { ACHIEVEMENTS, DAILY_MISSIONS } from '../data/cards';
import { MainSection, MissionDef, UserProfile } from '../types/game';

interface MissionsPanelProps {
  profile: UserProfile;
  todayKey: string;
  onClaimMission: (mission: MissionDef) => void;
  onNavigateSection: (section: MainSection) => void;
}

export const MissionsPanel: React.FC<MissionsPanelProps> = ({
  profile,
  todayKey,
  onClaimMission,
  onNavigateSection,
}) => {
  const getMissionProgress = (id: string): number => {
    switch (id) {
      case 'daily_kickoff':
        return profile.stats.matchesPlayed >= 1 ? 1 : 0;
      case 'daily_scorer':
        return Math.min(2, profile.stats.goalsScored);
      case 'daily_penalty_run':
        return profile.dailyPenaltyDate === todayKey && profile.dailyPenaltyCompleted ? 1 : 0;
      case 'daily_scout':
        return profile.lastFreeSpinDate === todayKey || profile.stats.packsOpened >= 1 ? 1 : 0;
      default:
        return 0;
    }
  };

  const getShortcutSection = (id: string): MainSection => {
    if (id === 'daily_penalty_run') return 'daily';
    if (id === 'daily_scout') return 'spin';
    return 'match';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-cyan-300 uppercase">
            Objectives &amp; Free Currency Rewards
          </p>
          <h1 className="mt-1 font-display text-4xl font-extrabold text-white">MISSIONS</h1>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-[#081322]/90 px-3.5 py-2 text-xs font-mono-tabular font-bold text-white">
            <Coins className="h-4 w-4 text-amber-400" />
            <span>{profile.coins.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-[#081322]/90 px-3.5 py-2 text-xs font-mono-tabular font-bold text-white">
            <Gem className="h-4 w-4 text-cyan-300" />
            <span>{profile.gems.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* DAILY OBJECTIVES */}
      <div className="rounded-2xl border border-cyan-400/25 bg-[#081220]/92 p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-cyan-300" />
            <h2 className="font-display text-2xl font-bold text-white">Daily Matchday Missions</h2>
          </div>
          <span className="font-mono-tabular text-xs text-slate-300">{todayKey}</span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {DAILY_MISSIONS.map((m) => {
            const claimKey = `${todayKey}:${m.id}`;
            const claimed = profile.claimedMissions.includes(claimKey);
            const current = getMissionProgress(m.id);
            const completed = current >= m.target;
            const pct = Math.min(100, Math.round((current / m.target) * 100));

            return (
              <div
                key={m.id}
                className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                  claimed
                    ? 'border-emerald-500/30 bg-[#0A1822]/75'
                    : completed
                      ? 'border-cyan-400/55 bg-[#0C2034]/95 shadow-[0_0_24px_rgba(34,211,238,0.12)]'
                      : 'border-white/10 bg-[#0B1626]/90'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-xl font-bold text-white">{m.title}</h3>
                      <p className="mt-0.5 text-xs text-slate-300">{m.description}</p>
                    </div>
                    <span className="font-mono-tabular text-xs font-bold text-cyan-300 shrink-0">
                      {current}/{m.target}
                    </span>
                  </div>

                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
                  <div className="flex items-center gap-3 font-mono-tabular text-xs font-bold">
                    <span className="flex items-center gap-1 text-amber-300">
                      <Coins className="h-3.5 w-3.5" />+{m.rewardCoins}
                    </span>
                    <span className="flex items-center gap-1 text-cyan-300">
                      <Gem className="h-3.5 w-3.5" />+{m.rewardGems}
                    </span>
                    <span className="text-emerald-400">+{m.rewardXp} XP</span>
                  </div>

                  {claimed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                      Claimed
                    </span>
                  ) : completed ? (
                    <button
                      type="button"
                      onClick={() => onClaimMission(m)}
                      className="rounded-lg bg-gradient-to-r from-cyan-400 to-teal-400 px-3.5 py-1.5 text-xs font-extrabold text-slate-950 hover:brightness-110"
                    >
                      Claim Reward
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onNavigateSection(getShortcutSection(m.id))}
                      className="rounded-lg border border-white/15 bg-[#122238] px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-cyan-300 hover:text-white"
                    >
                      Go Complete
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* CAREER MILESTONES */}
      <div className="rounded-2xl border border-white/12 bg-[#081220]/92 p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-400" />
            <h2 className="font-display text-2xl font-bold text-white">Career Milestones</h2>
          </div>
          <span className="font-mono-tabular text-xs text-slate-300">
            {profile.unlockedAchievements.length}/{ACHIEVEMENTS.length} Unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = profile.unlockedAchievements.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-xs ${
                  unlocked
                    ? 'border-amber-400/45 bg-[#191B18]'
                    : 'border-white/10 bg-[#0B1626]/85 opacity-85'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Trophy
                    className={`h-4 w-4 shrink-0 ${unlocked ? 'text-amber-400' : 'text-slate-500'}`}
                  />
                  <div className="min-w-0">
                    <p className="font-bold text-white truncate">{ach.title}</p>
                    <p className="text-[11px] text-slate-400">{ach.description}</p>
                  </div>
                </div>
                <div className="text-right font-mono-tabular shrink-0 ml-2">
                  <p className={unlocked ? 'font-bold text-emerald-400' : 'text-amber-300'}>
                    {unlocked ? 'DONE' : `+${ach.rewardCoins} C`}
                  </p>
                  {!unlocked && <p className="text-[10px] text-slate-400">+{ach.rewardXp} XP</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
