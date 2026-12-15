import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Clock,
  Coins,
  Gem,
  Gift,
  Mail,
  Settings,
  Shield,
  Target,
  Trophy,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { DAILY_MISSIONS } from '../data/cards';
import { PvpConnectionState } from '../services/pvpClient';
import {
  AIDifficulty,
  CameraMode,
  DailyLeaderboardEntry,
  GraphicsQuality,
  MainSection,
  MatchDurationOption,
  MissionDef,
  PackTierId,
  PlayerCard,
  PvpRoomInfo,
  TeamConfig,
  TeamId,
  UserProfile,
  WeatherPreset,
} from '../types/game';
import { useLegendsCountdown } from '../utils/countdown';
import { useViewportMode } from '../utils/viewport';
import { DailyGameMenuPanel } from './DailyGamePanel';
import { ExtrasPanel } from './ExtrasPanel';
import { LEGENDS_COLLAGE_IMAGE, LegendsPackPage } from './LegendsPackPage';
import { MatchMenuPanel } from './MatchMenuPanel';
import { MissionsPanel } from './MissionsPanel';
import { MyClubPanel, SquadSavePayload } from './MyClubPanel';
import { NxLogoMark } from './NxLogoMark';
import { PlayerCollectionPanel } from './PlayerCollectionPanel';
import { ProfilePanel } from './ProfilePanel';
import { ShopPanel } from './ShopPanel';
import { SpinPacksPanel } from './SpinPacksPanel';

export const HOME_BG_IMAGE =
  '/assets/aistudio/ChatGPT_Image_Dec_10__2026__10_11_19_AM_941d313a.png';

interface StartScreenProps {
  activeSection: MainSection;
  profile: UserProfile;
  todayKey: string;
  selectedTeam: TeamConfig;
  opponentTeam: TeamConfig;
  useMyClubXI: boolean;
  myClubOvr: number;
  difficulty: AIDifficulty;
  cameraMode: CameraMode;
  graphicsQuality: GraphicsQuality;
  weatherPreset: WeatherPreset;
  muted: boolean;
  leaderboard: DailyLeaderboardEntry[];
  pvpState: PvpConnectionState;
  pvpStatusMsg: string;
  pvpRoom: PvpRoomInfo | null;
  pvpSide: 'home' | 'away';
  pvpError: string | null;
  matchSubMode: 'choose' | 'ai' | 'pvp';
  initialJoinCode: string;
  onSelectSection: (section: MainSection) => void;
  onOpenMatchMode: (subMode: 'choose' | 'ai' | 'pvp') => void;
  onSelectTeam: (id: TeamId) => void;
  onSelectOpponent: (id: TeamId) => void;
  onToggleUseMyClubXI: (useCustom: boolean) => void;
  onChangeDifficulty: (d: AIDifficulty) => void;
  onChangeCameraMode: (mode: CameraMode) => void;
  onChangeGraphicsQuality: (q: GraphicsQuality) => void;
  onChangeWeatherPreset: (w: WeatherPreset) => void;
  onStartAiMatch: () => void;
  onStartTrainingMatch: () => void;
  onStartPracticePenalty: () => void;
  onCreatePvpRoom: (isPrivate?: boolean) => void;
  onQuickMatchPvp?: () => void;
  onJoinPvpRoom: (code: string) => void;
  onSetPvpReady?: (ready: boolean) => void;
  onStartPvpMatch: () => void;
  onLeavePvpRoom: () => void;
  onClaimSpinReward: (reward: { coins?: number; xp?: number; card?: PlayerCard }) => void;
  onOpenPack: (packId: PackTierId, cost: number, card: PlayerCard, isDuplicate: boolean) => void;
  onOpenMultiPack: (
    packId: PackTierId,
    cost: number,
    cards: PlayerCard[],
    duplicateCount: number
  ) => void;
  onOpenLegendsPack: (
    currency: 'coins' | 'gems',
    cost: number,
    cards: PlayerCard[],
    duplicateCount: number
  ) => void;
  onExchangeGems: (gemCost: number, coinsGain: number, xpGain: number, label: string) => void;
  onClaimMission: (mission: MissionDef) => void;
  onMarkNotificationsRead: (ids: string[]) => void;
  onStartPenalty: (takerCardId?: string, gkCardId?: string) => void;
  onSaveSquad: (payload: SquadSavePayload) => void;
  onUpdateUsername: (name: string) => void;
  onToggleMute: () => void;
  preferredMatchDuration?: MatchDurationOption;
  onChangeMatchDuration?: (duration: MatchDurationOption) => void;
  onReplayStartup?: () => void;
}

const TOP_NAV_TABS: {
  id: 'home' | 'match' | 'missions' | 'shop' | 'extras';
  label: string;
  target: MainSection;
}[] = [
  { id: 'home', label: 'HOME', target: 'home' },
  { id: 'match', label: 'MATCH', target: 'match' },
  { id: 'missions', label: 'MISSIONS', target: 'missions' },
  { id: 'shop', label: 'SHOP', target: 'shop' },
  { id: 'extras', label: 'EXTRAS', target: 'extras' },
];

export const StartScreen: React.FC<StartScreenProps> = ({
  activeSection,
  profile,
  todayKey,
  selectedTeam,
  opponentTeam,
  useMyClubXI,
  myClubOvr,
  difficulty,
  cameraMode,
  graphicsQuality,
  weatherPreset,
  muted,
  leaderboard,
  pvpState,
  pvpStatusMsg,
  pvpRoom,
  pvpSide,
  pvpError,
  matchSubMode,
  initialJoinCode,
  onSelectSection,
  onOpenMatchMode,
  onSelectTeam,
  onSelectOpponent,
  onToggleUseMyClubXI,
  onChangeDifficulty,
  onChangeCameraMode,
  onChangeGraphicsQuality,
  onChangeWeatherPreset,
  onStartAiMatch,
  onStartTrainingMatch,
  onStartPracticePenalty,
  onCreatePvpRoom,
  onQuickMatchPvp,
  onJoinPvpRoom,
  onSetPvpReady,
  onStartPvpMatch,
  onLeavePvpRoom,
  onClaimSpinReward,
  onOpenPack,
  onOpenMultiPack,
  onOpenLegendsPack,
  onExchangeGems,
  onClaimMission,
  onMarkNotificationsRead,
  onStartPenalty,
  onSaveSquad,
  onUpdateUsername,
  onToggleMute,
  preferredMatchDuration = 180,
  onChangeMatchDuration,
  onReplayStartup,
}) => {
  const countdown = useLegendsCountdown();
  const { isMobileLandscape, isUltraCompactLandscape, isMobilePortrait } = useViewportMode();
  const [notifOpen, setNotifOpen] = useState(false);
  const [heroTab, setHeroTab] = useState<'featured' | 'starpass' | 'extratime' | 'activities'>('featured');

  const claimableMissionsCount = useMemo(() => {
    return DAILY_MISSIONS.filter((m) => {
      const claimKey = `${todayKey}:${m.id}`;
      if (profile.claimedMissions.includes(claimKey)) return false;
      if (m.id === 'daily_kickoff') return profile.stats.matchesPlayed >= 1;
      if (m.id === 'daily_scorer') return profile.stats.goalsScored >= 2;
      if (m.id === 'daily_penalty_run')
        return profile.dailyPenaltyDate === todayKey && profile.dailyPenaltyCompleted;
      if (m.id === 'daily_scout')
        return profile.lastFreeSpinDate === todayKey || profile.stats.packsOpened >= 1;
      return false;
    }).length;
  }, [
    profile.claimedMissions,
    profile.dailyPenaltyCompleted,
    profile.dailyPenaltyDate,
    profile.lastFreeSpinDate,
    profile.stats.goalsScored,
    profile.stats.matchesPlayed,
    profile.stats.packsOpened,
    todayKey,
  ]);

  const notifications = useMemo(() => {
    const items: { id: string; title: string; body: string; target: MainSection }[] = [
      {
        id: 'notif_legends_live',
        title: 'Legends Special Pack Live',
        body: 'Unlock C. Ronaldo 107, L. Messi 106, Neymar Jr 106 & K. Mbappé 106 from 100 Coins.',
        target: 'legend-pack',
      },
    ];

    if (profile.lastFreeSpinDate !== todayKey) {
      items.push({
        id: `notif_spin_${todayKey}`,
        title: 'Daily Free Spin Ready',
        body: 'Your free daily wheel spin is unlocked — claim Coins, XP, or Epic players.',
        target: 'spin',
      });
    }

    if (profile.dailyPenaltyDate !== todayKey || !profile.dailyPenaltyCompleted) {
      items.push({
        id: `notif_penalty_${todayKey}`,
        title: 'Daily Penalty Challenge',
        body: 'Take 5 spot-kicks against the AI goalkeeper for Coins, Gems & Leaderboard rank.',
        target: 'daily',
      });
    }

    if (claimableMissionsCount > 0) {
      items.push({
        id: `notif_missions_${todayKey}_${claimableMissionsCount}`,
        title: `${claimableMissionsCount} Mission Reward(s) Ready`,
        body: 'Visit Missions to claim your earned Coins, Gems, and Manager XP.',
        target: 'missions',
      });
    }

    return items;
  }, [
    claimableMissionsCount,
    profile.dailyPenaltyCompleted,
    profile.dailyPenaltyDate,
    profile.lastFreeSpinDate,
    todayKey,
  ]);

  const unreadCount = notifications.filter(
    (n) => !profile.readNotificationIds.includes(n.id)
  ).length;

  const isNavActive = (tabId: 'home' | 'match' | 'missions' | 'shop' | 'extras') => {
    if (tabId === 'home') return activeSection === 'home';
    if (tabId === 'match') return activeSection === 'match';
    if (tabId === 'missions') return activeSection === 'missions';
    if (tabId === 'shop') {
      return activeSection === 'shop' || activeSection === 'legend-pack' || activeSection === 'spin';
    }
    if (tabId === 'extras') return activeSection === 'extras';
    return false;
  };

  const handleTopNavClick = (target: MainSection) => {
    setNotifOpen(false);
    if (target === 'match') {
      onOpenMatchMode('choose');
    } else {
      onSelectSection(target);
    }
  };

  // Bottom 5 mode cards matching the landscape eFootball hub: Match, My Team, Contracts, Missions, Daily Game
  const bottomDockTiles: {
    id: string;
    title: string;
    subtitle: string;
    gradient: string;
    glow: string;
    badge?: string;
    icon: React.ComponentType<{ className?: string }>;
    onClick: () => void;
  }[] = [
    {
      id: 'match',
      title: 'MATCH',
      subtitle: 'Play · Leagues',
      gradient: 'from-[#0D9488] via-[#0EA5E9] to-[#0284C7]',
      glow: 'hover:shadow-[0_10px_28px_rgba(14,165,233,0.45)]',
      icon: Trophy,
      onClick: () => onOpenMatchMode('choose'),
    },
    {
      id: 'game-plan',
      title: 'GAME PLAN',
      subtitle: `${myClubOvr} OVR · ${profile.formation}`,
      gradient: 'from-[#16A34A] via-[#22C55E] to-[#65A30D]',
      glow: 'hover:shadow-[0_10px_28px_rgba(34,197,94,0.45)]',
      icon: Shield,
      onClick: () => onSelectSection('club'),
    },
    {
      id: 'my-team',
      title: 'MY TEAM',
      subtitle: 'Club & Badge',
      gradient: 'from-[#E11D48] via-[#F43F5E] to-[#EC4899]',
      glow: 'hover:shadow-[0_10px_28px_rgba(244,63,94,0.45)]',
      icon: User,
      onClick: () => onSelectSection('collection'),
    },
    {
      id: 'contracts',
      title: 'CONTRACT',
      subtitle: 'Legend Draft',
      gradient: 'from-[#7C3AED] via-[#9333EA] to-[#C026D3]',
      glow: 'hover:shadow-[0_10px_28px_rgba(168,85,247,0.45)]',
      badge: profile.lastFreeSpinDate !== todayKey ? 'FREE' : undefined,
      icon: Gift,
      onClick: () => onSelectSection('spin'),
    },
    {
      id: 'daily-game',
      title: 'DAILY GAME',
      subtitle: 'Extra Time',
      gradient: 'from-[#D97706] via-[#F59E0B] to-[#EAB308]',
      glow: 'hover:shadow-[0_10px_28px_rgba(245,158,11,0.45)]',
      badge:
        profile.dailyPenaltyDate !== todayKey || !profile.dailyPenaltyCompleted
          ? '!'
          : undefined,
      icon: Target,
      onClick: () => onSelectSection('daily'),
    },
  ];

  const isZeroScrollMobileHome = (isMobileLandscape || isMobilePortrait) && activeSection === 'home';
  const containerWidthClass = isMobileLandscape
    ? 'w-full max-w-none px-3'
    : 'mx-auto w-full max-w-[1440px] px-3 sm:px-6 lg:px-8';

  return (
    <div
      className={`relative z-10 flex w-full flex-col text-slate-100 overflow-x-hidden safe-area-shell ${
        isMobileLandscape || isZeroScrollMobileHome
          ? 'h-[100dvh] w-[100dvw] overflow-hidden'
          : 'min-h-[100dvh]'
      }`}
    >
      {/* FULL-SCREEN ABSTRACT BLUE & TEAL BACKGROUND */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#040B16]">
        <img
          src={HOME_BG_IMAGE}
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover object-center scale-[1.02]"
        />
        <div
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.16)_0%,rgba(4,12,24,0.35)_55%,rgba(3,8,18,0.84)_100%)]"
          aria-hidden="true"
        />
      </div>

      {/* TOP BAR: NX LOGO, COINS, GEMS, GP, PROFILE, MESSAGES, NOTIFICATIONS, SETTINGS */}
      <header
        className={`relative z-30 flex items-center justify-between gap-2 shrink-0 ${containerWidthClass} ${
          isMobileLandscape ? 'pt-1.5 pb-1' : 'pt-3 pb-2 sm:pt-3.5 sm:pb-2.5'
        }`}
      >
        <div className="flex items-center gap-2 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={() => onSelectSection('home')}
            className="flex items-center gap-1.5 sm:gap-2 shrink-0 group"
          >
            <NxLogoMark size={isMobileLandscape ? 24 : 30} variant="ringed" />
            <span
              className={`font-display font-black italic tracking-wide text-white whitespace-nowrap ${
                isMobileLandscape ? 'text-lg sm:text-xl' : 'text-xl sm:text-3xl'
              }`}
            >
              NX SPORTS
            </span>
          </button>

          {/* Coins, Gems & GP Balances */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => onSelectSection('shop')}
              title="Open Club Store & Exchange"
              className={`flex items-center gap-1 rounded-full border border-amber-400/35 bg-[#06101E]/85 font-mono-tabular font-extrabold text-white transition-colors hover:border-amber-300 ${
                isMobileLandscape
                  ? 'px-2 py-0.5 text-[11px]'
                  : 'px-2 sm:px-2.5 py-1 text-xs sm:text-sm'
              }`}
            >
              <span
                className={`flex items-center justify-center rounded-full bg-amber-400 text-slate-950 ${
                  isMobileLandscape ? 'h-4 w-4' : 'h-4 w-4 sm:h-5 sm:w-5'
                }`}
              >
                <Coins className={isMobileLandscape ? 'h-2.5 w-2.5' : 'h-3 w-3'} />
              </span>
              <span>{profile.coins.toLocaleString()}</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectSection('legend-pack')}
              title="Use Gems in Legend Draft & Shop"
              className={`flex items-center gap-1 rounded-full border border-cyan-400/35 bg-[#06101E]/85 font-mono-tabular font-extrabold text-white transition-colors hover:border-cyan-300 ${
                isMobileLandscape
                  ? 'px-2 py-0.5 text-[11px]'
                  : 'px-2 sm:px-2.5 py-1 text-xs sm:text-sm'
              }`}
            >
              <span
                className={`flex items-center justify-center rounded-full bg-cyan-400 text-slate-950 ${
                  isMobileLandscape ? 'h-4 w-4' : 'h-4 w-4 sm:h-5 sm:w-5'
                }`}
              >
                <Gem className={isMobileLandscape ? 'h-2.5 w-2.5' : 'h-3 w-3'} />
              </span>
              <span>{profile.gems.toLocaleString()}</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectSection('club')}
              title="Club GP Balance"
              className={`hidden sm:flex items-center gap-1 rounded-full border border-sky-400/35 bg-[#06101E]/85 font-mono-tabular font-extrabold text-white transition-colors hover:border-sky-300 ${
                isMobileLandscape
                  ? 'px-2 py-0.5 text-[11px]'
                  : 'px-2.5 py-1 text-xs sm:text-sm'
              }`}
            >
              <span className="flex h-4 w-4 sm:h-5 sm:w-5 items-center justify-center rounded-full bg-sky-500 text-[10px] font-black text-white">
                G
              </span>
              <span>{profile.gp.toLocaleString()}</span>
            </button>
          </div>
        </div>

        {/* Right Utility Icons: Profile (Level/XP), Messages, Notifications, Settings, Audio */}
        <div className="relative flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setNotifOpen(false);
              onSelectSection('profile');
            }}
            aria-label="Open Manager Profile"
            className={`flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#071324]/85 font-bold text-white transition-colors hover:border-cyan-300 ${
              isMobileLandscape ? 'h-7 px-2 text-[11px]' : 'h-8 sm:h-9 px-2 sm:px-3 text-xs'
            }`}
          >
            <User className={isMobileLandscape ? 'h-3.5 w-3.5 text-cyan-300 shrink-0' : 'h-4 w-4 text-cyan-300 shrink-0'} />
            <span className="hidden md:inline max-w-[92px] truncate">{profile.username}</span>
            <span className="font-mono-tabular text-[10px] sm:text-[11px] text-teal-300">
              Lv.{profile.level}
            </span>
            <span className="hidden lg:inline font-mono-tabular text-[10px] text-slate-400">
              · {profile.xp % 500}/500 XP
            </span>
          </button>

          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Messages"
            title="Messages & Inbox"
            className={`relative hidden sm:flex items-center justify-center rounded-xl border border-white/15 bg-[#071324]/85 text-sky-200 transition-colors hover:border-cyan-300 hover:text-white ${
              isMobileLandscape ? 'h-7 w-7' : 'h-8 w-8 sm:h-9 sm:w-9'
            }`}
          >
            <Mail className={isMobileLandscape ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 font-mono-tabular text-[10px] font-extrabold text-white shadow">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Notifications"
            title="Notifications"
            className={`relative flex items-center justify-center rounded-xl border border-white/15 bg-[#071324]/85 text-cyan-200 transition-colors hover:border-cyan-300 hover:text-white ${
              isMobileLandscape ? 'h-7 w-7' : 'h-8 w-8 sm:h-9 sm:w-9'
            }`}
          >
            <Bell className={isMobileLandscape ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 font-mono-tabular text-[10px] font-extrabold text-white shadow">
                {unreadCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setNotifOpen(false);
              onSelectSection('extras');
            }}
            aria-label="Settings"
            title="Game Settings"
            className={`flex items-center justify-center rounded-xl border border-white/15 bg-[#071324]/85 text-slate-200 transition-colors hover:border-cyan-300 hover:text-white ${
              isMobileLandscape ? 'h-7 w-7' : 'h-8 w-8 sm:h-9 sm:w-9'
            }`}
          >
            <Settings className={isMobileLandscape ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className={`flex items-center justify-center rounded-xl border border-white/15 bg-[#071324]/85 text-slate-200 transition-colors hover:border-cyan-300 hover:text-white ${
              isMobileLandscape ? 'h-7 w-7' : 'h-8 w-8 sm:h-9 sm:w-9'
            }`}
          >
            {muted ? (
              <VolumeX className={isMobileLandscape ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
            ) : (
              <Volume2 className={isMobileLandscape ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
            )}
          </button>

          {/* NOTIFICATIONS DROPDOWN */}
          {notifOpen && (
            <div className="absolute right-0 top-10 sm:top-12 z-50 w-72 sm:w-96 rounded-2xl border border-cyan-400/35 bg-[#061120]/98 p-3.5 sm:p-4 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="font-display text-base sm:text-lg font-extrabold tracking-wide text-white">
                  CLUB INBOX
                </span>
                <div className="flex items-center gap-2">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => onMarkNotificationsRead(notifications.map((n) => n.id))}
                      className="text-[11px] font-bold text-cyan-300 hover:text-cyan-200"
                    >
                      Mark all read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="rounded-md p-1 text-slate-400 hover:text-white"
                    aria-label="Close notifications"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-2.5 space-y-2 max-h-[56dvh] overflow-y-auto no-scrollbar">
                {notifications.map((item) => {
                  const isUnread = !profile.readNotificationIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onMarkNotificationsRead([item.id]);
                        setNotifOpen(false);
                        onSelectSection(item.target);
                      }}
                      className={`w-full rounded-xl border p-2.5 text-left transition-colors ${
                        isUnread
                          ? 'border-cyan-400/40 bg-[#0B1E34] hover:border-cyan-300'
                          : 'border-white/10 bg-[#081526] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-extrabold text-white">{item.title}</p>
                        {isUnread && (
                          <span className="text-[10px] font-bold text-cyan-300 uppercase">NEW</span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-slate-300 leading-snug">{item.body}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* SEGMENTED NAVIGATION BAR: HOME, MATCH, MISSIONS, SHOP, EXTRAS */}
      <div className={`relative z-20 shrink-0 ${containerWidthClass}`}>
        <nav
          aria-label="Primary Navigation"
          className={`grid grid-cols-5 items-center rounded-full border border-white/12 bg-[#040A14]/80 shadow-[0_8px_24px_rgba(0,0,0,0.45)] ${
            isMobileLandscape ? 'p-0.5' : 'p-1'
          }`}
        >
          {TOP_NAV_TABS.map((tab) => {
            const active = isNavActive(tab.id);
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTopNavClick(tab.target)}
                className={`flex items-center justify-center rounded-full font-extrabold tracking-[0.08em] sm:tracking-[0.14em] uppercase transition-all whitespace-nowrap ${
                  isMobileLandscape
                    ? 'min-h-[28px] px-1.5 py-1 text-[10px]'
                    : 'min-h-[34px] sm:min-h-[38px] px-1 sm:px-4 py-1.5 text-[10px] sm:text-xs'
                } ${
                  active
                    ? 'bg-gradient-to-r from-slate-200 via-white to-cyan-100 text-slate-950 shadow-[0_0_20px_rgba(255,255,255,0.35)]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* MAIN STAGE */}
      <main
        className={`relative z-10 flex flex-1 min-h-0 flex-col ${containerWidthClass} ${
          isZeroScrollMobileHome
            ? 'justify-between overflow-hidden py-1.5 sm:py-2'
            : isMobileLandscape &&
                (activeSection === 'spin' ||
                  activeSection === 'shop' ||
                  activeSection === 'legend-pack' ||
                  activeSection === 'club')
              ? 'overflow-y-auto overflow-x-hidden no-scrollbar py-1'
              : isMobileLandscape
                ? 'overflow-y-auto overflow-x-hidden no-scrollbar py-2.5'
                : 'justify-center py-4 sm:py-5'
        }`}
      >
        {activeSection !== 'home' &&
          activeSection !== 'legend-pack' &&
          activeSection !== 'club' &&
          activeSection !== 'spin' &&
          activeSection !== 'shop' && (
          <div className={isMobileLandscape ? 'mb-2 shrink-0' : 'mb-4 shrink-0'}>
            <button
              type="button"
              onClick={() => onSelectSection('home')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/25 bg-[#061221]/90 px-3 py-1.5 text-xs font-bold tracking-wider text-cyan-200 uppercase hover:border-cyan-300 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Home</span>
            </button>
          </div>
        )}

        {/* HOME VIEW: FEATURED EVENT BANNER + 5 BOTTOM MODE CARDS (MATCHING REFERENCE SCREENSHOT) */}
        {activeSection === 'home' && (
          <div
            className={`flex flex-col ${
              isZeroScrollMobileHome
                ? 'flex-1 min-h-0 justify-between gap-2'
                : 'gap-4 sm:gap-5'
            }`}
          >
            {/* CENTER FEATURED EVENT BANNER (FEATURED / STAR PASS / EXTRA TIME / ACTIVITIES) */}
            <section
              onClick={() =>
                onSelectSection(
                  heroTab === 'featured'
                    ? 'legend-pack'
                    : heroTab === 'starpass'
                      ? 'missions'
                      : heroTab === 'extratime'
                        ? 'daily'
                        : 'collection'
                )
              }
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  onSelectSection(
                    heroTab === 'featured'
                      ? 'legend-pack'
                      : heroTab === 'starpass'
                        ? 'missions'
                        : heroTab === 'extratime'
                          ? 'daily'
                          : 'collection'
                  );
                }
              }}
              aria-label="Open Featured NX SPORTS Highlight"
              className={`group relative cursor-pointer overflow-hidden border border-cyan-400/40 bg-[#040B18] shadow-[0_20px_55px_rgba(0,0,0,0.65)] transition-all duration-300 hover:border-cyan-300/80 hover:shadow-[0_24px_70px_rgba(6,182,212,0.28)] ${
                isZeroScrollMobileHome
                  ? 'flex-1 min-h-0 rounded-2xl flex items-center'
                  : 'rounded-2xl sm:rounded-3xl'
              }`}
            >
              <div
                className={`relative flex w-full items-center ${
                  isZeroScrollMobileHome
                    ? 'h-full min-h-0'
                    : 'min-h-[280px] sm:min-h-[325px] lg:min-h-[360px]'
                }`}
              >
                <img
                  src={LEGENDS_COLLAGE_IMAGE}
                  alt="Legends Special Pack Featured Players"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 h-full w-full object-cover object-[72%_center] sm:object-[68%_center] transition-transform duration-700 group-hover:scale-[1.03]"
                />

                {/* Contrast scrim */}
                <div
                  className="absolute inset-0 bg-gradient-to-r from-[#020816]/95 via-[#041129]/76 to-[#041129]/15"
                  aria-hidden="true"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-[#020816]/85 via-transparent to-transparent"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-cyan-400 via-teal-300 to-transparent opacity-80"
                  aria-hidden="true"
                />

                {/* Event Content */}
                <div
                  className={`relative z-10 flex w-full flex-col justify-center ${
                    isMobileLandscape
                      ? 'px-4 py-2 max-w-[70%]'
                      : 'p-5 sm:p-8 lg:p-10 lg:max-w-2xl'
                  }`}
                >
                  {/* NX SPORTS Left Quick Tabs: FEATURED | STAR PASS | EXTRA TIME | ACTIVITIES */}
                  <div
                    className={`flex flex-wrap items-center gap-1.5 ${
                      isMobileLandscape ? 'mb-1.5' : 'mb-3'
                    }`}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {(
                      [
                        { id: 'featured', label: 'FEATURED' },
                        { id: 'starpass', label: 'STAR PASS' },
                        { id: 'extratime', label: 'EXTRA TIME' },
                        { id: 'activities', label: 'ACTIVITIES' },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setHeroTab(item.id)}
                        className={`rounded-md font-extrabold tracking-wider uppercase transition-colors whitespace-nowrap ${
                          isMobileLandscape ? 'px-2 py-0.5 text-[9px]' : 'px-2.5 py-1 text-[10px]'
                        } ${
                          heroTab === item.id
                            ? 'bg-cyan-400 text-slate-950 shadow'
                            : 'bg-white/10 text-slate-200 hover:bg-white/20'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  <div className={isMobileLandscape ? 'space-y-0.5' : 'space-y-2'}>
                    <p
                      className={`font-mono-tabular font-bold tracking-[0.26em] text-cyan-300 uppercase ${
                        isMobileLandscape ? 'text-[9px]' : 'text-[10px] sm:text-xs'
                      }`}
                    >
                      {heroTab === 'featured'
                        ? 'Featured · Legend Draft'
                        : heroTab === 'starpass'
                          ? 'Star Pass · Daily Quests'
                          : heroTab === 'extratime'
                            ? 'Extra Time · Daily Shootout'
                            : 'Club Activities · Squad Badges'}
                    </p>

                    <h1
                      className={`font-display font-extrabold tracking-tight text-white leading-[0.94] drop-shadow-[0_4px_18px_rgba(0,0,0,0.8)] ${
                        isUltraCompactLandscape
                          ? 'text-2xl'
                          : isMobileLandscape
                            ? 'text-3xl'
                            : 'text-3xl sm:text-5xl lg:text-6xl'
                      }`}
                    >
                      {heroTab === 'featured'
                        ? 'LEGENDS SPECIAL PACK'
                        : heroTab === 'starpass'
                          ? 'NX STAR PASS REWARDS'
                          : heroTab === 'extratime'
                            ? 'DAILY PENALTY ARENA'
                            : 'CLUB COLLECTION & BADGES'}
                    </h1>

                    {!isUltraCompactLandscape && (
                      <p
                        className={`font-display font-bold tracking-[0.18em] text-teal-200 uppercase ${
                          isMobileLandscape ? 'text-xs' : 'text-sm sm:text-xl'
                        }`}
                      >
                        {heroTab === 'featured'
                          ? 'UNLOCK FOOTBALL LEGENDS.'
                          : heroTab === 'starpass'
                            ? 'COMPLETE QUESTS FOR COINS & GEMS.'
                            : heroTab === 'extratime'
                              ? 'BEAT THE KEEPER & CLIMB RANKINGS.'
                              : `${profile.collectionIds.length} SIGNED PLAYERS IN YOUR CLUB.`}
                      </p>
                    )}

                    <div
                      className={`flex items-center gap-1.5 font-mono-tabular font-bold text-cyan-300 ${
                        isMobileLandscape ? 'text-[10px] pt-0.5' : 'text-xs sm:text-sm pt-1'
                      }`}
                    >
                      <Clock className={isMobileLandscape ? 'h-3 w-3 shrink-0' : 'h-4 w-4 shrink-0'} />
                      <span>Ends in: {countdown.formatted}</span>
                    </div>
                  </div>

                  <div
                    className={`flex flex-wrap items-center gap-2.5 ${
                      isMobileLandscape ? 'mt-2' : 'mt-5 sm:mt-6 gap-3'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectSection(
                          heroTab === 'featured'
                            ? 'legend-pack'
                            : heroTab === 'starpass'
                              ? 'missions'
                              : heroTab === 'extratime'
                                ? 'daily'
                                : 'collection'
                        );
                      }}
                      className={`inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 via-teal-300 to-emerald-400 font-extrabold tracking-wider text-slate-950 uppercase shadow-[0_0_24px_rgba(34,211,238,0.5)] transition-all hover:scale-[1.03] hover:brightness-110 ${
                        isMobileLandscape
                          ? 'min-h-[32px] px-3.5 py-1 text-[11px]'
                          : 'min-h-[42px] sm:min-h-[46px] px-5 sm:px-6 py-2 text-xs sm:text-sm'
                      }`}
                    >
                      <span>GO NOW</span>
                      <ArrowRight className={isMobileLandscape ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
                    </button>

                    {!isMobileLandscape && (
                      <span className="font-mono-tabular text-[11px] sm:text-xs font-semibold text-slate-200/90">
                        95–107 OVR Legends &amp; Worldwide Stars · From 100 Coins
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* BOTTOM MODE DOCK: 5 CARDS IN ONE ROW ON LANDSCAPE / DESKTOP, BALANCED 2-COL GRID IN PORTRAIT */}
            <section aria-label="Main Menu Modes" className="shrink-0">
              <div
                className={`grid ${
                  isMobileLandscape
                    ? 'grid-cols-5 gap-2'
                    : isMobilePortrait
                      ? 'grid-cols-2 gap-2.5'
                      : 'grid-cols-5 gap-3 sm:gap-3.5'
                }`}
              >
                {bottomDockTiles.map((tile, idx) => {
                  const Icon = tile.icon;
                  const portraitSpanClass =
                    isMobilePortrait && idx === bottomDockTiles.length - 1 ? 'col-span-2' : '';

                  return (
                    <button
                      key={tile.id}
                      type="button"
                      onClick={tile.onClick}
                      className={`group relative flex overflow-hidden border border-white/25 bg-gradient-to-br ${tile.gradient} text-white shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:border-white/60 ${tile.glow} ${portraitSpanClass} ${
                        isMobileLandscape
                          ? 'flex-col items-center justify-center rounded-2xl px-2 py-2 text-center'
                          : isMobilePortrait && idx === bottomDockTiles.length - 1
                            ? 'flex-row items-center justify-center gap-3 rounded-2xl px-3 py-2 text-left'
                            : isMobilePortrait
                              ? 'flex-col items-center justify-center rounded-2xl px-2.5 py-2 text-center'
                              : 'flex-col items-center justify-between rounded-2xl p-3.5 sm:p-4 text-center'
                      }`}
                    >
                      <div
                        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/20 to-transparent"
                        aria-hidden="true"
                      />

                      {tile.badge && (
                        <span
                          className={`absolute rounded-full bg-rose-500 font-mono-tabular font-extrabold text-white shadow ${
                            isMobileLandscape || isMobilePortrait
                              ? 'right-1.5 top-1.5 px-1.5 py-0.2 text-[9px]'
                              : 'right-2.5 top-2.5 px-2 py-0.5 text-[10px]'
                          }`}
                        >
                          {tile.badge}
                        </span>
                      )}

                      <div
                        className={`relative z-10 flex items-center justify-center rounded-xl bg-black/25 ring-1 ring-white/30 transition-transform duration-200 group-hover:scale-110 shrink-0 ${
                          isUltraCompactLandscape
                            ? 'h-7 w-7'
                            : isMobileLandscape || isMobilePortrait
                              ? 'h-8 w-8'
                              : 'h-11 w-11 sm:h-12 sm:w-12 rounded-2xl'
                        }`}
                      >
                        <Icon
                          className={
                            isUltraCompactLandscape
                              ? 'h-3.5 w-3.5 text-white'
                              : isMobileLandscape || isMobilePortrait
                                ? 'h-4 w-4 text-white'
                                : 'h-5 w-5 sm:h-6 sm:w-6 text-white'
                          }
                        />
                      </div>

                      <div
                        className={`relative z-10 ${
                          isMobileLandscape || (isMobilePortrait && idx < bottomDockTiles.length - 1)
                            ? 'mt-1 space-y-0'
                            : isMobilePortrait && idx === bottomDockTiles.length - 1
                              ? 'space-y-0'
                              : 'mt-2.5 sm:mt-3 space-y-0.5'
                        }`}
                      >
                        <h2
                          className={`font-display font-extrabold tracking-wide text-white leading-tight ${
                            isUltraCompactLandscape
                              ? 'text-xs'
                              : isMobileLandscape || isMobilePortrait
                                ? 'text-sm'
                                : 'text-base sm:text-lg lg:text-xl'
                          }`}
                        >
                          {tile.title}
                        </h2>
                        {!isUltraCompactLandscape && (
                          <p
                            className={`font-semibold text-white/85 whitespace-nowrap ${
                              isMobileLandscape ? 'text-[9px]' : 'text-[10px] sm:text-[11px]'
                            }`}
                          >
                            {tile.subtitle}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Compact Quick Nav Footer Strip (Desktop / Tablet): QUEST, LEAGUES, BADGE, EXCHANGE, STORE */}
              {!isMobileLandscape && !isMobilePortrait && (
                <div className="mt-2.5 flex items-center justify-center gap-5 border-t border-white/10 pt-2 text-[11px] font-extrabold tracking-wider text-slate-300 uppercase">
                  <button
                    type="button"
                    onClick={() => onSelectSection('missions')}
                    className="hover:text-cyan-300 transition-colors"
                  >
                    Quest
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenMatchMode('pvp')}
                    className="hover:text-cyan-300 transition-colors"
                  >
                    Leagues
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectSection('collection')}
                    className="hover:text-cyan-300 transition-colors"
                  >
                    Badge
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectSection('shop')}
                    className="hover:text-cyan-300 transition-colors"
                  >
                    Exchange
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectSection('shop')}
                    className="hover:text-cyan-300 transition-colors"
                  >
                    Store
                  </button>
                </div>
              )}
            </section>
          </div>
        )}

        {/* MATCH SECTION (VS AI OR PVP) */}
        {activeSection === 'match' && (
          <div className={isMobileLandscape ? 'w-full' : 'mx-auto w-full max-w-5xl'}>
            <MatchMenuPanel
              key={matchSubMode}
              selectedTeam={selectedTeam}
              opponentTeam={opponentTeam}
              useMyClubXI={useMyClubXI}
              myClubOvr={myClubOvr}
              difficulty={difficulty}
              matchDuration={preferredMatchDuration}
              weatherPreset={weatherPreset}
              graphicsQuality={graphicsQuality}
              pvpState={pvpState}
              pvpStatusMsg={pvpStatusMsg}
              pvpRoom={pvpRoom}
              pvpSide={pvpSide}
              pvpError={pvpError}
              initialSubMode={matchSubMode}
              initialJoinCode={initialJoinCode}
              onSelectTeam={onSelectTeam}
              onSelectOpponent={onSelectOpponent}
              onToggleUseMyClubXI={onToggleUseMyClubXI}
              onChangeDifficulty={onChangeDifficulty}
              onChangeMatchDuration={onChangeMatchDuration}
              onChangeWeatherPreset={onChangeWeatherPreset}
              onChangeGraphicsQuality={onChangeGraphicsQuality}
              onStartAiMatch={onStartAiMatch}
              onStartTrainingMatch={onStartTrainingMatch}
              onStartPracticePenalty={onStartPracticePenalty}
              onCreatePvpRoom={onCreatePvpRoom}
              onQuickMatchPvp={onQuickMatchPvp}
              onJoinPvpRoom={onJoinPvpRoom}
              onSetPvpReady={onSetPvpReady}
              onStartPvpMatch={onStartPvpMatch}
              onLeavePvpRoom={onLeavePvpRoom}
              onBackHome={() => onSelectSection('home')}
            />
          </div>
        )}

        {/* LEGENDS SPECIAL PACK DETAILS PAGE */}
        {activeSection === 'legend-pack' && (
          <LegendsPackPage
            coins={profile.coins}
            gems={profile.gems}
            collectionIds={profile.collectionIds}
            muted={muted}
            onToggleMute={onToggleMute}
            onOpenLegendsPack={onOpenLegendsPack}
            onGoToClub={() => onSelectSection('club')}
            onBackHome={() => onSelectSection('home')}
          />
        )}

        {/* MISSIONS */}
        {activeSection === 'missions' && (
          <MissionsPanel
            profile={profile}
            todayKey={todayKey}
            onClaimMission={onClaimMission}
            onNavigateSection={(sec) => {
              if (sec === 'match') onOpenMatchMode('choose');
              else onSelectSection(sec);
            }}
          />
        )}

        {/* SHOP */}
        {activeSection === 'shop' && (
          <ShopPanel
            coins={profile.coins}
            gems={profile.gems}
            collectionIds={profile.collectionIds}
            muted={muted}
            onToggleMute={onToggleMute}
            onOpenPack={onOpenPack}
            onOpenMultiPack={onOpenMultiPack}
            onExchangeGems={onExchangeGems}
            onNavigateSection={onSelectSection}
            onGoToClub={() => onSelectSection('club')}
          />
        )}

        {/* EXTRAS */}
        {activeSection === 'extras' && (
          <ExtrasPanel
            muted={muted}
            cameraMode={cameraMode}
            graphicsQuality={graphicsQuality}
            weatherPreset={weatherPreset}
            matchDuration={preferredMatchDuration}
            leaderboard={leaderboard}
            onToggleMute={onToggleMute}
            onChangeCameraMode={onChangeCameraMode}
            onChangeGraphicsQuality={onChangeGraphicsQuality}
            onChangeWeatherPreset={onChangeWeatherPreset}
            onChangeMatchDuration={onChangeMatchDuration}
            onNavigateSection={onSelectSection}
            onReplayStartup={onReplayStartup}
          />
        )}

        {/* SPIN & PACKS (CONTRACTS) */}
        {activeSection === 'spin' && (
          <SpinPacksPanel
            coins={profile.coins}
            collectionIds={profile.collectionIds}
            lastFreeSpinDate={profile.lastFreeSpinDate}
            todayKey={todayKey}
            muted={muted}
            onToggleMute={onToggleMute}
            onClaimSpinReward={onClaimSpinReward}
            onOpenPack={onOpenPack}
            onOpenMultiPack={onOpenMultiPack}
            onGoToClub={() => onSelectSection('club')}
            onBackHome={() => onSelectSection('home')}
          />
        )}

        {/* DAILY PENALTY (DAILY GAME) */}
        {activeSection === 'daily' && (
          <DailyGameMenuPanel
            todayKey={todayKey}
            dailyCompleted={profile.dailyPenaltyDate === todayKey && profile.dailyPenaltyCompleted}
            dailyBestScore={
              profile.dailyPenaltyDate === todayKey ? profile.dailyPenaltyBestScore : 0
            }
            collectionIds={profile.collectionIds}
            onStartPenalty={onStartPenalty}
          />
        )}

        {/* MY CLUB (MY TEAM) */}
        {activeSection === 'club' && (
          <MyClubPanel
            profile={profile}
            onSaveSquad={onSaveSquad}
            onBack={() => onSelectSection('home')}
          />
        )}

        {/* PLAYER COLLECTION (ACADEMY) */}
        {activeSection === 'collection' && (
          <PlayerCollectionPanel
            collectionIds={profile.collectionIds}
            lineupCardIds={profile.lineupCardIds}
            onGoToClub={() => onSelectSection('club')}
            onGoToShop={() => onSelectSection('shop')}
          />
        )}

        {/* PROFILE */}
        {activeSection === 'profile' && (
          <ProfilePanel profile={profile} onUpdateUsername={onUpdateUsername} />
        )}
      </main>
    </div>
  );
};
