import React, { useState } from 'react';
import { Award, Check, Coins, Copy, History, Pencil, ShieldCheck, Trophy, User } from 'lucide-react';
import { ACHIEVEMENTS } from '../data/cards';
import { UserProfile } from '../types/game';

interface ProfilePanelProps {
  profile: UserProfile;
  onUpdateUsername: (name: string) => void;
}

export const ProfilePanel: React.FC<ProfilePanelProps> = ({
  profile,
  onUpdateUsername,
}) => {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(profile.username);
  const [copiedId, setCopiedId] = useState(false);

  const xpIntoLevel = profile.xp % 500;
  const xpPct = Math.round((xpIntoLevel / 500) * 100);

  const handleSaveName = () => {
    const clean = draftName.trim();
    if (clean) {
      onUpdateUsername(clean);
    } else {
      setDraftName(profile.username);
    }
    setEditing(false);
  };

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(profile.playerId);
    } catch {
      // ignore clipboard errors
    }
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-emerald-400 uppercase">
          Manager Card &amp; Club Legacy
        </p>
        <h1 className="mt-1 font-display text-4xl font-extrabold text-white">PROFILE</h1>
      </div>

      {/* TOP PROFILE HEADER CARD */}
      <div className="rounded-2xl border border-white/12 bg-[#0B1018]/94 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
              <User className="h-8 w-8" />
            </div>
            <div>
              {editing ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={18}
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="rounded-lg border border-emerald-400 bg-[#131B29] px-3 py-1 font-display text-xl font-bold text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleSaveName}
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-slate-950"
                    aria-label="Save username"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <h2 className="font-display text-3xl font-extrabold text-white">
                    {profile.username}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(profile.username);
                      setEditing(true);
                    }}
                    className="rounded-md bg-[#141D2B] p-1.5 text-slate-400 hover:text-white"
                    aria-label="Edit username"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-mono-tabular text-slate-300">
                <span className="font-bold text-emerald-400">Level {profile.level}</span>
                <span className="text-slate-600">&middot;</span>
                <span>{profile.xp.toLocaleString()} Total XP</span>
                <span className="text-slate-600">&middot;</span>
                <button
                  type="button"
                  onClick={handleCopyId}
                  className="inline-flex items-center gap-1 rounded bg-[#131B29] px-2 py-0.5 text-[11px] font-bold text-cyan-300 hover:bg-slate-800"
                  title="Copy Club Player ID for account recovery"
                >
                  <span>ID: {profile.playerId}</span>
                  {copiedId ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                </button>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 rounded-md border border-cyan-400/25 bg-cyan-950/30 px-2 py-0.5 font-semibold text-cyan-200">
                  <ShieldCheck className="h-3 w-3 text-cyan-400" />
                  <span>
                    Linked:{' '}
                    {profile.authProvider === 'nx'
                      ? 'NX SPORTS Account'
                      : profile.authProvider === 'google'
                        ? 'Play Games'
                        : profile.authProvider === 'facebook'
                          ? 'Facebook'
                          : 'Guest Club'}
                    {profile.linkedEmail ? ` (${profile.linkedEmail})` : ''}
                  </span>
                </span>
                {profile.dob && (
                  <span className="rounded-md bg-[#131B29] px-2 py-0.5 font-mono-tabular text-slate-300">
                    DOB: {profile.dob}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-amber-400/35 bg-[#151822] px-4 py-2.5 text-right">
              <p className="text-[10px] font-bold tracking-wider text-amber-400 uppercase">
                Club Coins
              </p>
              <p className="flex items-center justify-end gap-1.5 font-mono-tabular text-2xl font-extrabold text-white">
                <Coins className="h-4 w-4 text-amber-400" />
                <span>{profile.coins.toLocaleString()}</span>
              </p>
            </div>
          </div>
        </div>

        {/* XP Progress Bar */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Progress to Level {profile.level + 1}</span>
            <span className="font-mono-tabular font-semibold text-white">
              {xpIntoLevel} / 500 XP
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-emerald-400 transition-all"
              style={{ width: `${xpPct}%` }}
            />
          </div>
        </div>

        {/* Stats Strip */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-6">
          {[
            { label: 'Matches', val: profile.stats.matchesPlayed },
            { label: 'Wins', val: profile.stats.wins, color: 'text-emerald-400' },
            { label: 'Draws', val: profile.stats.draws },
            { label: 'Losses', val: profile.stats.losses, color: 'text-rose-400' },
            { label: 'Goals', val: profile.stats.goalsScored, color: 'text-amber-400' },
            { label: 'PVP Games', val: profile.stats.pvpMatches, color: 'text-sky-400' },
          ].map((s) => (
            <div key={s.label} className="rounded-lg bg-[#131B29] p-3">
              <p className="text-[11px] text-slate-400">{s.label}</p>
              <p className={`font-mono-tabular text-2xl font-extrabold ${s.color ?? 'text-white'}`}>
                {s.val}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* BOTTOM GRID: MATCH HISTORY & ACHIEVEMENTS */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Match History */}
        <div className="lg:col-span-6 rounded-2xl border border-white/12 bg-[#0B1018]/94 p-5">
          <div className="flex items-center gap-2 border-b border-white/10 pb-3">
            <History className="h-5 w-5 text-emerald-400" />
            <h3 className="font-display text-2xl font-bold text-white">Match History</h3>
          </div>

          {profile.matchHistory.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">
              No matches logged yet. Play VS AI, PVP, or Daily Penalty Shootout!
            </p>
          ) : (
            <div className="mt-3 space-y-2 max-h-72 overflow-y-auto pr-1">
              {profile.matchHistory.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between rounded-xl bg-[#131B29] px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${
                          m.result === 'WIN'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : m.result === 'DRAW'
                              ? 'bg-slate-600/30 text-slate-200'
                              : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {m.result}
                      </span>
                      <span className="font-bold text-white truncate">
                        {m.homeTeam} {m.homeScore} - {m.awayScore} {m.awayTeam}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {m.mode} &middot; {m.detail}
                    </p>
                  </div>

                  <div className="text-right font-mono-tabular shrink-0 ml-2">
                    <p className="font-bold text-amber-300">+{m.coinsEarned} C</p>
                    <p className="text-[10px] text-emerald-400">+{m.xpEarned} XP</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Achievements */}
        <div className="lg:col-span-6 rounded-2xl border border-white/12 bg-[#0B1018]/94 p-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-amber-400" />
              <h3 className="font-display text-2xl font-bold text-white">Achievements</h3>
            </div>
            <span className="font-mono-tabular text-xs text-slate-400">
              {profile.unlockedAchievements.length}/{ACHIEVEMENTS.length}
            </span>
          </div>

          <div className="mt-3 space-y-2 max-h-72 overflow-y-auto pr-1">
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = profile.unlockedAchievements.includes(ach.id);
              return (
                <div
                  key={ach.id}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs ${
                    unlocked
                      ? 'border-amber-400/40 bg-[#1B1A14]'
                      : 'border-white/5 bg-[#121722] opacity-75'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Trophy
                      className={`h-4 w-4 shrink-0 ${
                        unlocked ? 'text-amber-400' : 'text-slate-600'
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-white truncate">{ach.title}</p>
                      <p className="text-[11px] text-slate-400">{ach.description}</p>
                    </div>
                  </div>
                  <div className="text-right font-mono-tabular shrink-0 ml-2">
                    <p className={unlocked ? 'font-bold text-emerald-400' : 'text-slate-400'}>
                      {unlocked ? 'UNLOCKED' : `+${ach.rewardCoins} C`}
                    </p>
                    {!unlocked && (
                      <p className="text-[10px] text-slate-500">+{ach.rewardXp} XP</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
