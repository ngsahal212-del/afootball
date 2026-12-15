import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Ban,
  CalendarDays,
  CheckCircle2,
  Coins,
  Flame,
  Gamepad2,
  Gem,
  Gift,
  GraduationCap,
  LayoutDashboard,
  RefreshCw,
  RotateCcw,
  Save,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCheck,
  Users,
} from 'lucide-react';
import { ALL_CARDS, FORMATIONS } from '../data/cards';
import { TEAMS } from '../data/teams';
import {
  adminGrantUserReward,
  adminUpdateUserStatus,
  fetchAdminOverview,
  updateAdminConfig,
} from '../services/authClient';
import {
  AdminOverviewPayload,
  AdminUserSummary,
  DailyRewardCircle,
  FormationId,
  GameEventConfig,
  GameSettingsConfig,
  PlayerOverrideConfig,
  RewardCategory,
  SessionUser,
  TeamId,
  TeamOverrideConfig,
} from '../types/game';

type AdminModuleId =
  | 'overview'
  | 'registered-users'
  | 'active-players'
  | 'total-matches'
  | 'players'
  | 'teams'
  | 'squads'
  | 'events'
  | 'daily-rewards'
  | 'coins'
  | 'diamonds'
  | 'gp'
  | 'training-cards'
  | 'boosters'
  | 'settings'
  | 'accounts';

const ADMIN_MODULES: {
  id: AdminModuleId;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Dashboard Overview', Icon: LayoutDashboard },
  { id: 'registered-users', label: 'Total Registered Users', Icon: Users },
  { id: 'active-players', label: 'Active Players', Icon: Activity },
  { id: 'total-matches', label: 'Total Matches', Icon: Trophy },
  { id: 'players', label: 'Player Management', Icon: UserCheck },
  { id: 'teams', label: 'Team Management', Icon: Shield },
  { id: 'squads', label: 'Squad Management', Icon: Gamepad2 },
  { id: 'events', label: 'Game Events', Icon: Sparkles },
  { id: 'daily-rewards', label: 'Daily Rewards (30)', Icon: CalendarDays },
  { id: 'coins', label: 'Coin Management', Icon: Coins },
  { id: 'diamonds', label: 'Diamond Management', Icon: Gem },
  { id: 'gp', label: 'GP Management', Icon: Gift },
  { id: 'training-cards', label: 'Training Card Mgmt', Icon: GraduationCap },
  { id: 'boosters', label: 'Booster Management', Icon: Flame },
  { id: 'settings', label: 'Game Settings', Icon: Settings },
  { id: 'accounts', label: 'User Account Mgmt', Icon: ShieldCheck },
];

interface AdminPortalPanelProps {
  sessionUser: SessionUser | null;
  onSyncLocalInventory?: () => void;
}

export const AdminPortalPanel: React.FC<AdminPortalPanelProps> = ({
  sessionUser,
  onSyncLocalInventory,
}) => {
  const [activeModule, setActiveModule] = useState<AdminModuleId>('overview');
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Local editable drafts
  const [userSearch, setUserSearch] = useState('');
  const [selectedUserUid, setSelectedUserUid] = useState('');
  const [currencyAmount, setCurrencyAmount] = useState('100');
  const [currencyMode, setCurrencyMode] = useState<'add' | 'set'>('add');

  const [playerSearch, setPlayerSearch] = useState('');
  const [selectedCardId, setSelectedCardId] = useState(ALL_CARDS[0]?.id ?? '');
  const [cardDraft, setCardDraft] = useState<PlayerOverrideConfig>({ cardId: ALL_CARDS[0]?.id ?? '' });

  const [eventsDraft, setEventsDraft] = useState<GameEventConfig[]>([]);
  const [settingsDraft, setSettingsDraft] = useState<GameSettingsConfig | null>(null);
  const [circlesDraft, setCirclesDraft] = useState<DailyRewardCircle[]>([]);
  const [featuredFormation, setFeaturedFormation] = useState<FormationId>('4-1-3-2');
  const [teamOverridesDraft, setTeamOverridesDraft] = useState<Record<string, TeamOverrideConfig>>({});

  const isAuthorizedAdmin =
    Boolean(sessionUser) &&
    sessionUser?.isAdmin === true &&
    sessionUser?.role === 'ADMIN' &&
    sessionUser?.provider === 'google' &&
    sessionUser?.emailVerified === true &&
    sessionUser?.email?.toLowerCase() === 'ngsahal212@gmail.com';

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const payload = await fetchAdminOverview();
      setData(payload);
      setEventsDraft(payload.config.events);
      setSettingsDraft(payload.config.settings);
      setCirclesDraft(payload.dailyCircles);
      setFeaturedFormation(payload.config.featuredFormation);
      setTeamOverridesDraft(payload.config.teamOverrides ?? {});
      if (payload.users.length > 0) {
        setSelectedUserUid((prev) =>
          prev && payload.users.some((u) => u.uid === prev) ? prev : payload.users[0].uid
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load Admin Portal.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthorizedAdmin) {
      void loadOverview();
    } else {
      setLoading(false);
    }
  }, [isAuthorizedAdmin, loadOverview]);

  useEffect(() => {
    const base = ALL_CARDS.find((c) => c.id === selectedCardId);
    if (!base) return;
    const ov = data?.config.playerOverrides[selectedCardId];
    setCardDraft({
      cardId: base.id,
      ovr: ov?.ovr ?? base.ovr,
      pace: ov?.pace ?? base.pace,
      shooting: ov?.shooting ?? base.shooting,
      passing: ov?.passing ?? base.passing,
      dribbling: ov?.dribbling ?? base.dribbling,
      defending: ov?.defending ?? base.defending,
      specialSkill: ov?.specialSkill ?? base.specialSkill ?? '',
    });
  }, [selectedCardId, data]);

  const filteredUsers = useMemo(() => {
    const users = data?.users ?? [];
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        (u.email ?? '').toLowerCase().includes(q) ||
        u.uid.toLowerCase().includes(q)
    );
  }, [data, userSearch]);

  const filteredCards = useMemo(() => {
    const q = playerSearch.trim().toLowerCase();
    if (!q) return ALL_CARDS.slice(0, 40);
    return ALL_CARDS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.clubName.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q)
    ).slice(0, 40);
  }, [playerSearch]);

  if (!isAuthorizedAdmin) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-rose-500/40 bg-[#090F1E] p-8 text-center space-y-4">
        <ShieldAlert className="mx-auto h-12 w-12 text-rose-400" />
        <h1 className="font-display text-3xl font-extrabold text-white">
          ADMIN PORTAL RESTRICTED
        </h1>
        <p className="text-sm text-slate-300 leading-relaxed">
          Access is strictly limited to the verified authorized administrator account authenticated
          via official Google OAuth with ADMIN privileges.
        </p>
      </div>
    );
  }

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg(null), 3200);
  };

  const handleSaveConfigPatch = async (
    patch: Parameters<typeof updateAdminConfig>[0],
    msg: string
  ) => {
    setSaving(true);
    setErrorMsg(null);
    try {
      await updateAdminConfig(patch);
      await loadOverview();
      showToast(msg);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save configuration.');
    } finally {
      setSaving(false);
    }
  };

  const handleGrantCurrency = async (currency: RewardCategory) => {
    if (!selectedUserUid) {
      setErrorMsg('Select a user account first.');
      return;
    }
    const amt = Number(currencyAmount);
    if (!Number.isFinite(amt)) {
      setErrorMsg('Enter a valid numeric amount.');
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    try {
      await adminGrantUserReward({
        uid: selectedUserUid,
        currency,
        amount: Math.round(amt),
        mode: currencyMode,
      });
      await loadOverview();
      onSyncLocalInventory?.();
      showToast(`Updated ${currency} balance (${currencyMode === 'set' ? '=' : '+'}${Math.round(amt)}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Grant failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleUserStatus = async (user: AdminUserSummary, opts: { banned?: boolean; resetDaily?: boolean }) => {
    setSaving(true);
    setErrorMsg(null);
    try {
      await adminUpdateUserStatus({ uid: user.uid, ...opts });
      await loadOverview();
      onSyncLocalInventory?.();
      showToast(
        opts.resetDaily
          ? `Reset 30-circle progress for ${user.displayName}.`
          : opts.banned
            ? `Suspended ${user.displayName}.`
            : `Restored ${user.displayName}.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setSaving(false);
    }
  };

  const renderCurrencyManager = (
    currency: RewardCategory,
    title: string,
    description: string,
    getBalance: (u: AdminUserSummary) => number
  ) => (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-3xl font-extrabold text-white">{title}</h2>
        <p className="text-xs text-slate-300 mt-1">{description}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-xl border border-sky-400/25 bg-[#091529] p-4 space-y-3">
          <label className="block text-[11px] font-bold text-sky-300 uppercase">
            Target User Account
          </label>
          <select
            value={selectedUserUid}
            onChange={(e) => setSelectedUserUid(e.target.value)}
            className="w-full rounded-lg border border-white/15 bg-[#050C18] px-3 py-2 text-xs font-bold text-white"
          >
            {(data?.users ?? []).map((u) => (
              <option key={u.uid} value={u.uid}>
                {u.displayName} ({u.maskedEmail ?? u.provider}) · {getBalance(u).toLocaleString()}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase">
                Operation
              </label>
              <select
                value={currencyMode}
                onChange={(e) => setCurrencyMode(e.target.value as 'add' | 'set')}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#050C18] px-3 py-2 text-xs font-bold text-white"
              >
                <option value="add">Add / Subtract (+/-)</option>
                <option value="set">Set Exact Balance</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase">Amount</label>
              <input
                type="number"
                value={currencyAmount}
                onChange={(e) => setCurrencyAmount(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-[#050C18] px-3 py-2 font-mono-tabular text-xs font-bold text-white"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={() => void handleGrantCurrency(currency)}
            className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-cyan-400 px-4 py-2 text-xs font-black text-slate-950 uppercase hover:brightness-110 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>Apply {currency.replace('_', ' ')} Update</span>
          </button>
        </div>

        <div className="lg:col-span-7 rounded-xl border border-white/10 bg-[#091529] p-4 space-y-2">
          <p className="text-xs font-bold text-slate-300 uppercase">Live User Balances</p>
          <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
            {filteredUsers.map((u) => (
              <div
                key={u.uid}
                className="flex items-center justify-between rounded-lg bg-[#050C18] px-3 py-2 text-xs"
              >
                <div>
                  <p className="font-bold text-white">{u.displayName}</p>
                  <p className="text-[10px] text-slate-400">
                    {u.maskedEmail ?? 'Guest'} · {u.role}
                  </p>
                </div>
                <span className="font-mono-tabular text-sm font-black text-cyan-300">
                  {getBalance(u).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const activeUsers15m = (data?.users ?? []).filter(
    (u) => Date.now() - u.activeAt <= 15 * 60 * 1000
  );

  return (
    <div className="space-y-5">
      {/* Top Executive Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-400/35 bg-gradient-to-r from-[#040B18] via-[#081A38] to-[#040B18] px-5 py-4 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-400/20 border border-amber-400/50 text-amber-300">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950 uppercase">
                ADMIN PORTAL
              </span>
              <span className="font-mono-tabular text-xs font-bold text-sky-300">
                {sessionUser?.email}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white">
              NX SPORTS COMMAND CENTER
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadOverview()}
          disabled={loading}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-sky-400/40 bg-[#0A1E3D] px-3.5 py-1.5 text-xs font-extrabold text-sky-200 uppercase hover:text-white"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Live Data</span>
        </button>
      </div>

      {toastMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-400/50 bg-rose-500/15 px-4 py-2.5 text-xs font-bold text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* 16-Module Sidebar + Workspace Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <aside className="lg:col-span-3 rounded-2xl border border-sky-400/20 bg-[#050C1A]/95 p-3">
          <p className="px-2 pb-2 text-[10px] font-black tracking-widest text-sky-400 uppercase">
            16 Admin Modules
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1 max-h-[65dvh] overflow-y-auto no-scrollbar">
            {ADMIN_MODULES.map((mod) => {
              const Icon = mod.Icon;
              const active = activeModule === mod.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setActiveModule(mod.id)}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold transition-all ${
                    active
                      ? 'bg-gradient-to-r from-sky-500 to-cyan-400 text-slate-950 shadow'
                      : 'text-slate-300 hover:bg-[#0D1C36] hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{mod.label}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="lg:col-span-9 rounded-2xl border border-sky-400/20 bg-[#060F20]/95 p-5 sm:p-6 space-y-5">
          {/* 1. DASHBOARD OVERVIEW */}
          {activeModule === 'overview' && data && (
            <div className="space-y-5">
              <h2 className="font-display text-3xl font-extrabold text-white">
                DASHBOARD OVERVIEW
              </h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: 'Total Registered Users', val: data.stats.totalRegisteredUsers, color: 'text-sky-300' },
                  { label: 'Active Players (15m)', val: data.stats.activePlayersLast15m, color: 'text-emerald-400' },
                  { label: 'Total Matches Played', val: data.stats.totalMatchesPlayed, color: 'text-amber-300' },
                  { label: 'Daily Rewards Claimed', val: data.stats.totalRewardsClaimed, color: 'text-cyan-300' },
                ].map((kpi) => (
                  <div key={kpi.label} className="rounded-xl border border-white/10 bg-[#091529] p-4">
                    <p className="text-[11px] font-semibold text-slate-400">{kpi.label}</p>
                    <p className={`mt-1 font-mono-tabular text-3xl font-black ${kpi.color}`}>
                      {kpi.val.toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-white/10 bg-[#091529] p-4 space-y-2.5">
                <p className="text-xs font-extrabold tracking-wider text-sky-300 uppercase">
                  Recent Admin Audit Log
                </p>
                {data.auditLog.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4">No administrative actions recorded yet.</p>
                ) : (
                  <div className="max-h-60 overflow-y-auto space-y-1.5">
                    {data.auditLog.map((log) => (
                      <div
                        key={log.id}
                        className="flex items-center justify-between rounded-lg bg-[#050C18] px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-mono-tabular font-bold text-amber-300 mr-2">
                            {log.action}
                          </span>
                          <span className="text-slate-200">{log.detail}</span>
                        </div>
                        <span className="font-mono-tabular text-[10px] text-slate-400">
                          {new Date(log.at).toLocaleTimeString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 2. TOTAL REGISTERED USERS */}
          {activeModule === 'registered-users' && data && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-3xl font-extrabold text-white">
                    TOTAL REGISTERED USERS ({data.stats.totalRegisteredUsers})
                  </h2>
                  <p className="text-xs text-slate-400">
                    All Google OAuth, Email, and Guest accounts stored on NX SPORTS servers.
                  </p>
                </div>
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search user, email, UID..."
                  className="rounded-lg border border-white/15 bg-[#091529] px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="max-h-96 overflow-y-auto space-y-2">
                {filteredUsers.map((u) => (
                  <div
                    key={u.uid}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#091529] px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-white">
                        {u.displayName}{' '}
                        <span className="ml-1 rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] text-sky-300 uppercase">
                          {u.provider}
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {u.maskedEmail ?? 'Guest Session'} · Joined{' '}
                        {new Date(u.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="font-mono-tabular text-right">
                      <p className="text-amber-300 font-bold">{u.inventory.coins} Coins</p>
                      <p className="text-[10px] text-slate-400">Circle {u.currentCircle}/30</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. ACTIVE PLAYERS */}
          {activeModule === 'active-players' && data && (
            <div className="space-y-4">
              <h2 className="font-display text-3xl font-extrabold text-white">
                ACTIVE PLAYERS ({activeUsers15m.length} ONLINE IN LAST 15M)
              </h2>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {activeUsers15m.map((u) => (
                  <div
                    key={u.uid}
                    className="flex items-center justify-between rounded-xl border border-emerald-400/25 bg-[#091529] px-4 py-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                      <div>
                        <p className="font-bold text-white">{u.displayName}</p>
                        <p className="text-[10px] text-slate-400">
                          {u.maskedEmail ?? 'Guest'} · Active{' '}
                          {new Date(u.activeAt).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-tabular font-bold text-emerald-300">
                      {u.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. TOTAL MATCHES */}
          {activeModule === 'total-matches' && data && (
            <div className="space-y-4">
              <h2 className="font-display text-3xl font-extrabold text-white">TOTAL MATCHES</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-amber-400/30 bg-[#091529] p-4">
                  <p className="text-xs text-slate-400">Cumulative Matches &amp; Shootouts</p>
                  <p className="font-mono-tabular text-4xl font-black text-amber-300 mt-1">
                    {data.stats.totalMatchesPlayed.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-xl border border-cyan-400/30 bg-[#091529] p-4">
                  <p className="text-xs text-slate-400">Reward Circles Claimed</p>
                  <p className="font-mono-tabular text-4xl font-black text-cyan-300 mt-1">
                    {data.stats.totalRewardsClaimed.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-400/30 bg-[#091529] p-4">
                  <p className="text-xs text-slate-400">Default Match Length</p>
                  <p className="font-mono-tabular text-4xl font-black text-emerald-300 mt-1">
                    {Math.round(data.config.settings.defaultMatchDuration / 60)} Min
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 5. PLAYER MANAGEMENT */}
          {activeModule === 'players' && data && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-3xl font-extrabold text-white">
                  PLAYER MANAGEMENT
                </h2>
                <input
                  type="text"
                  value={playerSearch}
                  onChange={(e) => setPlayerSearch(e.target.value)}
                  placeholder="Filter players..."
                  className="rounded-lg border border-white/15 bg-[#091529] px-3 py-1.5 text-xs text-white"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="lg:col-span-5 max-h-80 overflow-y-auto space-y-1.5 pr-1">
                  {filteredCards.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedCardId(c.id)}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs ${
                        selectedCardId === c.id
                          ? 'bg-sky-400 text-slate-950 font-black'
                          : 'bg-[#091529] text-slate-200 hover:bg-[#0F203D]'
                      }`}
                    >
                      <span className="truncate">
                        {c.name} ({c.displayPosition ?? c.role})
                      </span>
                      <span className="font-mono-tabular font-bold">
                        {data.config.playerOverrides[c.id]?.ovr ?? c.ovr}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="lg:col-span-7 rounded-xl border border-white/10 bg-[#091529] p-4 space-y-3">
                  <p className="text-xs font-bold text-cyan-300 uppercase">
                    Edit Live Card Ratings &amp; Skill ({cardDraft.cardId})
                  </p>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(
                      [
                        ['ovr', 'OVR'],
                        ['pace', 'PAC'],
                        ['shooting', 'SHO'],
                        ['passing', 'PAS'],
                        ['dribbling', 'DRI'],
                        ['defending', 'DEF'],
                      ] as const
                    ).map(([field, label]) => (
                      <div key={field}>
                        <label className="block text-[10px] font-bold text-slate-400 uppercase">
                          {label}
                        </label>
                        <input
                          type="number"
                          min={50}
                          max={120}
                          value={cardDraft[field] ?? 80}
                          onChange={(e) =>
                            setCardDraft((prev) => ({ ...prev, [field]: Number(e.target.value) }))
                          }
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#050C18] px-2.5 py-1.5 font-mono-tabular text-xs font-bold text-white"
                        />
                      </div>
                    ))}
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase">
                      Special Skill
                    </label>
                    <input
                      type="text"
                      value={cardDraft.specialSkill ?? ''}
                      onChange={(e) =>
                        setCardDraft((prev) => ({ ...prev, specialSkill: e.target.value }))
                      }
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#050C18] px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      void handleSaveConfigPatch(
                        {
                          playerOverrides: {
                            ...data.config.playerOverrides,
                            [cardDraft.cardId]: cardDraft,
                          },
                        },
                        `Saved live overrides for ${cardDraft.cardId}.`
                      )
                    }
                    className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-black text-slate-950 uppercase"
                  >
                    <Save className="h-4 w-4" />
                    <span>Save Player Override</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 6. TEAM MANAGEMENT */}
          {activeModule === 'teams' && (
            <div className="space-y-4">
              <h2 className="font-display text-3xl font-extrabold text-white">TEAM MANAGEMENT</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {TEAMS.map((team) => {
                  const ov = teamOverridesDraft[team.id] ?? {
                    teamId: team.id,
                    name: team.name,
                    attack: team.ratings.attack,
                    midfield: team.ratings.midfield,
                    defense: team.ratings.defense,
                    enabled: true,
                  };
                  return (
                    <div key={team.id} className="rounded-xl border border-white/10 bg-[#091529] p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="font-display text-xl font-bold text-white">
                          {ov.name ?? team.name}
                        </span>
                        <label className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                          <input
                            type="checkbox"
                            checked={ov.enabled !== false}
                            onChange={(e) =>
                              setTeamOverridesDraft((prev) => ({
                                ...prev,
                                [team.id]: { ...ov, enabled: e.target.checked },
                              }))
                            }
                          />
                          <span>Enabled</span>
                        </label>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {(['attack', 'midfield', 'defense'] as const).map((stat) => (
                          <div key={stat}>
                            <label className="text-[10px] font-bold text-slate-400 uppercase">
                              {stat}
                            </label>
                            <input
                              type="number"
                              min={60}
                              max={99}
                              value={ov[stat] ?? team.ratings[stat]}
                              onChange={(e) =>
                                setTeamOverridesDraft((prev) => ({
                                  ...prev,
                                  [team.id]: { ...ov, [stat]: Number(e.target.value) },
                                }))
                              }
                              className="mt-1 w-full rounded bg-[#050C18] border border-white/12 px-2 py-1 font-mono-tabular text-xs text-white"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void handleSaveConfigPatch(
                    { teamOverrides: teamOverridesDraft as Record<TeamId, TeamOverrideConfig> },
                    'Club team ratings & availability updated.'
                  )
                }
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-sky-400 px-5 py-2 text-xs font-black text-slate-950 uppercase"
              >
                <Save className="h-4 w-4" />
                <span>Save Team Configurations</span>
              </button>
            </div>
          )}

          {/* 7. SQUAD MANAGEMENT */}
          {activeModule === 'squads' && (
            <div className="space-y-4">
              <h2 className="font-display text-3xl font-extrabold text-white">
                SQUAD MANAGEMENT
              </h2>
              <p className="text-xs text-slate-300">
                Choose the default tactical formation promoted across NX SPORTS Dream Squads.
              </p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {(Object.keys(FORMATIONS) as FormationId[]).map((fid) => (
                  <button
                    key={fid}
                    type="button"
                    onClick={() => setFeaturedFormation(fid)}
                    className={`rounded-xl border p-3 text-left transition-all ${
                      featuredFormation === fid
                        ? 'border-cyan-400 bg-cyan-500/20 text-white'
                        : 'border-white/10 bg-[#091529] text-slate-300'
                    }`}
                  >
                    <p className="font-display text-xl font-extrabold">{fid}</p>
                    <p className="text-[10px] text-slate-400 mt-0.5 line-clamp-2">
                      {FORMATIONS[fid].description}
                    </p>
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void handleSaveConfigPatch(
                    { featuredFormation },
                    `Featured tactical formation set to ${featuredFormation}.`
                  )
                }
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-emerald-400 px-5 py-2 text-xs font-black text-slate-950 uppercase"
              >
                <Save className="h-4 w-4" />
                <span>Save Squad Meta Formation</span>
              </button>
            </div>
          )}

          {/* 8. GAME EVENTS */}
          {activeModule === 'events' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-3xl font-extrabold text-white">GAME EVENTS</h2>
                <button
                  type="button"
                  onClick={() =>
                    setEventsDraft((prev) => [
                      ...prev,
                      {
                        id: `evt_${Date.now()}`,
                        title: 'NEW TOURNAMENT EVENT',
                        subtitle: 'Limited-time club rewards active now.',
                        active: true,
                        bonusLabel: 'SPECIAL',
                      },
                    ])
                  }
                  className="rounded-lg bg-sky-500/20 border border-sky-400/40 px-3 py-1.5 text-xs font-bold text-sky-200"
                >
                  + Add Event
                </button>
              </div>
              <div className="space-y-3">
                {eventsDraft.map((ev, idx) => (
                  <div key={ev.id} className="rounded-xl border border-white/10 bg-[#091529] p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={ev.title}
                        onChange={(e) =>
                          setEventsDraft((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, title: e.target.value } : item))
                          )
                        }
                        className="flex-1 rounded bg-[#050C18] border border-white/15 px-3 py-1.5 text-xs font-bold text-white"
                      />
                      <label className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                        <input
                          type="checkbox"
                          checked={ev.active}
                          onChange={(e) =>
                            setEventsDraft((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, active: e.target.checked } : item
                              )
                            )
                          }
                        />
                        <span>Active</span>
                      </label>
                    </div>
                    <input
                      type="text"
                      value={ev.subtitle}
                      onChange={(e) =>
                        setEventsDraft((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, subtitle: e.target.value } : item
                          )
                        )
                      }
                      className="w-full rounded bg-[#050C18] border border-white/15 px-3 py-1.5 text-xs text-slate-200"
                    />
                  </div>
                ))}
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void handleSaveConfigPatch({ events: eventsDraft }, 'Game events published live.')
                }
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-emerald-400 px-5 py-2 text-xs font-black text-slate-950 uppercase"
              >
                <Save className="h-4 w-4" />
                <span>Publish Events</span>
              </button>
            </div>
          )}

          {/* 9. DAILY REWARDS MANAGEMENT (30 CIRCLES) */}
          {activeModule === 'daily-rewards' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-3xl font-extrabold text-white">
                    DAILY REWARDS MANAGEMENT (30 CIRCLES)
                  </h2>
                  <p className="text-xs text-slate-300">
                    All 30 Daily Circles below credit exact amounts with zero multipliers (Coin circles
                    default to 5 Coins).
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void handleSaveConfigPatch(
                      { dailyCircles: circlesDraft },
                      'Saved all 30 Daily Reward Circles.'
                    )
                  }
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-black text-slate-950 uppercase"
                >
                  <Save className="h-4 w-4" />
                  <span>Save 30 Circles</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 max-h-[55dvh] overflow-y-auto pr-1">
                {circlesDraft.map((c, idx) => (
                  <div key={c.circle} className="rounded-xl border border-white/10 bg-[#091529] p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono-tabular text-xs font-black text-cyan-300">
                        Circle #{c.circle}
                      </span>
                      <select
                        value={c.type}
                        onChange={(e) => {
                          const nextType = e.target.value as RewardCategory;
                          setCirclesDraft((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    type: nextType,
                                    amount: nextType === 'COIN' ? 5 : item.amount,
                                    title:
                                      nextType === 'COIN'
                                        ? '5 Coins'
                                        : `${item.amount} ${nextType}`,
                                  }
                                : item
                            )
                          );
                        }}
                        className="rounded bg-[#050C18] border border-white/15 px-2 py-1 text-[11px] font-bold text-white"
                      >
                        <option value="TOKEN">TOKEN</option>
                        <option value="COIN">COIN</option>
                        <option value="DIAMOND">DIAMOND</option>
                        <option value="GP">GP</option>
                        <option value="TRAINING_CARD">TRAINING CARD</option>
                        <option value="BOOSTER">BOOSTER</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        value={c.amount}
                        onChange={(e) => {
                          const amt = Math.max(1, Number(e.target.value) || 1);
                          setCirclesDraft((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    amount: amt,
                                    title:
                                      item.type === 'COIN'
                                        ? `${amt} Coin${amt === 1 ? '' : 's'}`
                                        : `${amt} ${item.type.replace('_', ' ')}`,
                                  }
                                : item
                            )
                          );
                        }}
                        className="w-24 rounded bg-[#050C18] border border-white/15 px-2 py-1 font-mono-tabular text-xs font-bold text-white"
                      />
                      <span className="text-[11px] text-slate-300 truncate">{c.title}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 10-14. CURRENCY & ITEM MANAGEMENT MODULES */}
          {activeModule === 'coins' &&
            renderCurrencyManager(
              'COIN',
              'COIN MANAGEMENT',
              'Grant, deduct, or set user Coin balances. Daily Coin circles default strictly to 5 Coins.',
              (u) => u.inventory.coins
            )}
          {activeModule === 'diamonds' &&
            renderCurrencyManager(
              'DIAMOND',
              'DIAMOND MANAGEMENT',
              'Manage user Diamond / Gem balances synced to Inventory and Legends Pack.',
              (u) => u.inventory.diamonds
            )}
          {activeModule === 'gp' &&
            renderCurrencyManager(
              'GP',
              'GP MANAGEMENT',
              'Adjust user Club Game Points (GP) balances across registered clubs.',
              (u) => u.inventory.gp
            )}
          {activeModule === 'training-cards' &&
            renderCurrencyManager(
              'TRAINING_CARD',
              'TRAINING CARD MANAGEMENT',
              'Distribute or adjust Training Cards inside user inventories.',
              (u) => u.inventory.trainingCards
            )}
          {activeModule === 'boosters' &&
            renderCurrencyManager(
              'BOOSTER',
              'BOOSTER MANAGEMENT',
              'Grant or manage Match Boosters for registered player inventories.',
              (u) => u.inventory.boosters
            )}

          {/* 15. GAME SETTINGS */}
          {activeModule === 'settings' && settingsDraft && (
            <div className="space-y-4">
              <h2 className="font-display text-3xl font-extrabold text-white">GAME SETTINGS</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-[#091529] p-4 space-y-2">
                  <label className="text-xs font-bold text-slate-300 uppercase">
                    Default Match Duration (Seconds)
                  </label>
                  <select
                    value={settingsDraft.defaultMatchDuration}
                    onChange={(e) =>
                      setSettingsDraft((prev) =>
                        prev
                          ? { ...prev, defaultMatchDuration: Number(e.target.value) as 120 | 180 | 300 }
                          : prev
                      )
                    }
                    className="w-full rounded-lg bg-[#050C18] border border-white/15 px-3 py-2 text-xs font-bold text-white"
                  >
                    <option value={120}>2 Minutes (120s)</option>
                    <option value={180}>3 Minutes (180s)</option>
                    <option value={300}>5 Minutes (300s)</option>
                  </select>
                </div>

                <div className="rounded-xl border border-white/10 bg-[#091529] p-4 space-y-2">
                  <label className="text-xs font-bold text-slate-300 uppercase">
                    Configured Daily Coin Circle Amount (Default: 5)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={5000}
                    value={settingsDraft.dailyCoinReward}
                    onChange={(e) =>
                      setSettingsDraft((prev) =>
                        prev ? { ...prev, dailyCoinReward: Number(e.target.value) || 5 } : prev
                      )
                    }
                    className="w-full rounded-lg bg-[#050C18] border border-white/15 px-3 py-2 font-mono-tabular text-xs font-bold text-amber-300"
                  />
                </div>

                <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#091529] p-4 text-xs font-bold text-white">
                  <span>Allow Offline Local Stadium Fallback</span>
                  <input
                    type="checkbox"
                    checked={settingsDraft.allowOfflineFallback}
                    onChange={(e) =>
                      setSettingsDraft((prev) =>
                        prev ? { ...prev, allowOfflineFallback: e.target.checked } : prev
                      )
                    }
                  />
                </label>

                <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#091529] p-4 text-xs font-bold text-white">
                  <span>Maintenance Mode Notice</span>
                  <input
                    type="checkbox"
                    checked={settingsDraft.maintenanceMode}
                    onChange={(e) =>
                      setSettingsDraft((prev) =>
                        prev ? { ...prev, maintenanceMode: e.target.checked } : prev
                      )
                    }
                  />
                </label>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  void handleSaveConfigPatch(
                    { settings: settingsDraft },
                    'Global NX SPORTS settings updated.'
                  )
                }
                className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-emerald-400 px-5 py-2 text-xs font-black text-slate-950 uppercase"
              >
                <Save className="h-4 w-4" />
                <span>Save Global Settings</span>
              </button>
            </div>
          )}

          {/* 16. USER ACCOUNT MANAGEMENT */}
          {activeModule === 'accounts' && data && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-3xl font-extrabold text-white">
                  USER ACCOUNT MANAGEMENT
                </h2>
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Filter accounts..."
                  className="rounded-lg border border-white/15 bg-[#091529] px-3 py-1.5 text-xs text-white"
                />
              </div>
              <div className="space-y-2 max-h-[55dvh] overflow-y-auto pr-1">
                {filteredUsers.map((u) => (
                  <div
                    key={u.uid}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#091529] p-3.5 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">{u.displayName}</span>
                        <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                          {u.role}
                        </span>
                        {u.banned && (
                          <span className="rounded bg-rose-500/25 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                            SUSPENDED
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {u.maskedEmail ?? 'Guest'} · {u.provider.toUpperCase()} · Claimed{' '}
                        {u.claimedCount}/30 Circles
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleToggleUserStatus(u, { resetDaily: true })}
                        className="inline-flex items-center gap-1 rounded-lg border border-sky-400/35 bg-[#0D1E3A] px-2.5 py-1.5 text-[11px] font-bold text-sky-200 hover:text-white"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Reset Daily</span>
                      </button>
                      {u.role !== 'ADMIN' && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void handleToggleUserStatus(u, { banned: !u.banned })}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold ${
                            u.banned
                              ? 'bg-emerald-500/20 text-emerald-200'
                              : 'bg-rose-500/20 text-rose-200'
                          }`}
                        >
                          <Ban className="h-3 w-3" />
                          <span>{u.banned ? 'Restore' : 'Suspend'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
