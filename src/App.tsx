import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { AgeVerificationScreen } from './components/AgeVerificationScreen';
import { DailyPenaltyOverlay } from './components/DailyGamePanel';
import { LoadingScreen, NX_LOADING_HERO_IMAGE } from './components/LoadingScreen';
import { LoginScreen } from './components/LoginScreen';
import { MatchHud } from './components/MatchHud';
import { MobileControls } from './components/MobileControls';
import { SquadSavePayload } from './components/MyClubPanel';
import { NxIntroScreen } from './components/NxIntroScreen';
import { HOME_BG_IMAGE, StartScreen } from './components/StartScreen';
import { LEGENDS_COLLAGE_IMAGE } from './components/LegendsPackPage';
import {
  ACHIEVEMENTS,
  BATISTUTA_99_CARD_IMAGE,
  BERGKAMP_96_CARD_IMAGE,
  CARD_MAP,
  CRUYFF_101_CARD_IMAGE,
  FORMATIONS,
  MBAPPE_106_CARD_IMAGE,
  MESSI_106_CARD_IMAGE,
  MESSI_PHOTO_IMAGE,
  NEYMAR_106_CARD_IMAGE,
  OWEN_98_CARD_IMAGE,
  PELE_102_CARD_IMAGE,
  PUSKAS_100_CARD_IMAGE,
  RONALDO_107_CARD_IMAGE,
  RONALDO_PHOTO_IMAGE,
  STARTER_COLLECTION_IDS,
  WORLDWIDE_SPECIAL_IMAGE,
  WORLD_CLASSICS_IMAGE,
  computeTeamRatingsFromCards,
} from './data/cards';
import { resolveTeamKit } from './data/squadMeta';
import { getDefaultOpponent, TEAM_MAP } from './data/teams';
import {
  PvpConnectionState,
  PvpSocketClient,
  fetchDailyLeaderboard,
  fetchOpenRooms,
  submitDailyScore,
  syncProfileToServer,
} from './services/pvpClient';
import { FootballEngine } from './three/FootballEngine';
import { loadProcessedTriangleLogo } from './utils/logoTexture';
import {
  AIDifficulty,
  AuthProvider,
  CameraMode,
  DailyLeaderboardEntry,
  FormationId,
  GraphicsQuality,
  InputState,
  MainSection,
  MatchDurationOption,
  MatchHistoryEntry,
  MatchHudState,
  MatchKind,
  MatchStats,
  MissionDef,
  PackTierId,
  PenaltyHudState,
  PlayerCard,
  PvpRoomInfo,
  TeamId,
  UserProfile,
  WeatherPreset,
} from './types/game';

const PROFILE_STORAGE_KEY = 'afootball_profile_v2';
const GFX_QUALITY_STORAGE_KEY = 'afootball_gfx_quality';
const WEATHER_STORAGE_KEY = 'afootball_weather';

function loadGraphicsQuality(): GraphicsQuality {
  try {
    const val = localStorage.getItem(GFX_QUALITY_STORAGE_KEY);
    if (val === 'low' || val === 'medium' || val === 'high' || val === 'ultra') return val;
  } catch {
    // ignore storage errors
  }
  return 'high';
}

function loadWeatherPreset(): WeatherPreset {
  try {
    const val = localStorage.getItem(WEATHER_STORAGE_KEY);
    if (val === 'night' || val === 'day' || val === 'sunset' || val === 'rain') return val;
  } catch {
    // ignore storage errors
  }
  return 'night';
}

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function createPlayerId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `mgr_${crypto.randomUUID().slice(0, 12)}`;
  }
  return `mgr_${Math.random().toString(36).slice(2, 12)}`;
}

function computeLevel(xp: number): number {
  return 1 + Math.floor(Math.max(0, xp) / 500);
}

function applyAchievements(profile: UserProfile): UserProfile {
  let bonusCoins = 0;
  let bonusXp = 0;
  const unlocked = new Set(profile.unlockedAchievements);

  const tryUnlock = (id: string, condition: boolean) => {
    if (condition && !unlocked.has(id)) {
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (def) {
        unlocked.add(id);
        bonusCoins += def.rewardCoins;
        bonusXp += def.rewardXp;
      }
    }
  };

  tryUnlock('first_kickoff', profile.stats.matchesPlayed >= 1);
  tryUnlock('first_win', profile.stats.wins >= 1);
  tryUnlock('pack_collector', profile.stats.packsOpened >= 3);
  tryUnlock('pvp_challenger', profile.stats.pvpMatches >= 1);

  if (bonusCoins === 0 && bonusXp === 0) return profile;

  const nextXp = profile.xp + bonusXp;
  return {
    ...profile,
    coins: profile.coins + bonusCoins,
    xp: nextXp,
    level: computeLevel(nextXp),
    unlockedAchievements: Array.from(unlocked),
  };
}

function createDefaultProfile(): UserProfile {
  return {
    playerId: createPlayerId(),
    username: 'Striker09',
    level: 1,
    xp: 0,
    coins: 1200,
    gems: 500,
    gp: 1250000,
    favoriteTeamId: 'real-madrid',
    formation: '4-1-3-2',
    managerId: 'mgr_roman',
    playstyle: 'possession',
    captainIndex: 9,
    homeKitId: 'club_home',
    awayKitId: 'club_away',
    collectionIds: [...STARTER_COLLECTION_IDS],
    lineupCardIds: [...STARTER_COLLECTION_IDS],
    lastFreeSpinDate: null,
    dailyPenaltyDate: null,
    dailyPenaltyBestScore: 0,
    dailyPenaltyCompleted: false,
    unlockedAchievements: [],
    claimedMissions: [],
    readNotificationIds: [],
    matchHistory: [],
    stats: {
      matchesPlayed: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      goalsScored: 0,
      packsOpened: 0,
      pvpMatches: 0,
    },
  };
}

function normalizeProfile(p: Partial<UserProfile>): UserProfile {
  const def = createDefaultProfile();
  const collectionIds =
    Array.isArray(p.collectionIds) && p.collectionIds.length >= 11
      ? p.collectionIds.filter((id) => Boolean(CARD_MAP[id]))
      : def.collectionIds;
  const lineupCardIds =
    Array.isArray(p.lineupCardIds) && p.lineupCardIds.length === 11
      ? p.lineupCardIds.map((id, i) => (CARD_MAP[id] ? id : def.lineupCardIds[i]))
      : def.lineupCardIds;

  return {
    ...def,
    ...p,
    gems: typeof p.gems === 'number' && !Number.isNaN(p.gems) ? p.gems : def.gems,
    gp: typeof p.gp === 'number' && !Number.isNaN(p.gp) ? p.gp : def.gp,
    favoriteTeamId:
      p.favoriteTeamId && TEAM_MAP[p.favoriteTeamId] ? p.favoriteTeamId : def.favoriteTeamId,
    formation: p.formation && FORMATIONS[p.formation] ? p.formation : def.formation,
    managerId: typeof p.managerId === 'string' && p.managerId ? p.managerId : def.managerId,
    playstyle: p.playstyle ?? def.playstyle,
    captainIndex:
      typeof p.captainIndex === 'number' && p.captainIndex >= 0 && p.captainIndex <= 10
        ? p.captainIndex
        : def.captainIndex,
    homeKitId: typeof p.homeKitId === 'string' && p.homeKitId ? p.homeKitId : def.homeKitId,
    awayKitId: typeof p.awayKitId === 'string' && p.awayKitId ? p.awayKitId : def.awayKitId,
    collectionIds: Array.from(new Set([...STARTER_COLLECTION_IDS, ...collectionIds])),
    lineupCardIds,
    unlockedAchievements: Array.isArray(p.unlockedAchievements) ? p.unlockedAchievements : [],
    claimedMissions: Array.isArray(p.claimedMissions) ? p.claimedMissions : [],
    readNotificationIds: Array.isArray(p.readNotificationIds) ? p.readNotificationIds : [],
    matchHistory: Array.isArray(p.matchHistory) ? p.matchHistory.slice(0, 25) : [],
    stats: { ...def.stats, ...(p.stats ?? {}) },
    level: computeLevel(typeof p.xp === 'number' && !Number.isNaN(p.xp) ? p.xp : 0),
  };
}

function loadProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return createDefaultProfile();
    const p = JSON.parse(raw) as Partial<UserProfile>;
    return normalizeProfile(p);
  } catch {
    return createDefaultProfile();
  }
}

const INITIAL_HUD: MatchHudState = {
  phase: 'menu',
  matchKind: 'ai',
  half: 1,
  elapsedSeconds: 0,
  matchMinute: 0,
  homeScore: 0,
  awayScore: 0,
  shotCharge: 0,
  stamina: 1,
  hasBall: false,
  activePlayerName: 'Mbappe',
  activePlayerNumber: '9',
  activePlayerRole: 'ST',
  lastScorerSide: null,
  goalBannerText: null,
  goalScorerName: null,
  goalScorerNumber: null,
  goalMinute: 0,
  commentary: null,
  activeFoul: null,
  setPieceType: null,
  setPieceSide: null,
  injuryAlert: null,
  stats: {
    homeGoals: 0,
    awayGoals: 0,
    homeShots: 0,
    awayShots: 0,
    homeOnTarget: 0,
    awayOnTarget: 0,
    homePossessionSeconds: 0,
    awayPossessionSeconds: 0,
    homePasses: 0,
    awayPasses: 0,
    homeFouls: 0,
    awayFouls: 0,
    homeYellows: 0,
    awayYellows: 0,
    homeReds: 0,
    awayReds: 0,
  },
  radarDots: [],
};

const INITIAL_PENALTY: PenaltyHudState = {
  round: 1,
  goals: 0,
  points: 0,
  results: ['pending', 'pending', 'pending', 'pending', 'pending'],
  statusText: 'Aim & strike your first spot kick!',
  aimX: 0,
  aimY: 0.45,
  power: 0.74,
  isAiming: true,
  finished: false,
};

function readInitialRoomParam(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') ?? '').trim().toUpperCase().slice(0, 8);
  } catch {
    return '';
  }
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FootballEngine | null>(null);
  const pvpClientRef = useRef<PvpSocketClient | null>(null);

  const initialJoinCode = useMemo(() => readInitialRoomParam(), []);
  const [profile, setProfile] = useState<UserProfile>(() => loadProfile());
  const [bootStage, setBootStage] = useState<'intro' | 'loading' | 'age' | 'login' | 'home'>(
    'intro'
  );
  const [activeSection, setActiveSection] = useState<MainSection>(() =>
    initialJoinCode ? 'match' : 'home'
  );
  const [matchSubMode, setMatchSubMode] = useState<'choose' | 'ai' | 'pvp'>(() =>
    initialJoinCode ? 'pvp' : 'choose'
  );
  const [selectedTeamId, setSelectedTeamId] = useState<TeamId>(profile.favoriteTeamId);
  const [opponentTeamId, setOpponentTeamId] = useState<TeamId>(
    () => getDefaultOpponent(profile.favoriteTeamId).id
  );
  const [useMyClubXI, setUseMyClubXI] = useState<boolean>(true);
  const [difficulty, setDifficulty] = useState<AIDifficulty>('medium');
  const [matchKind, setMatchKind] = useState<MatchKind>('ai');
  const [hud, setHud] = useState<MatchHudState>(INITIAL_HUD);
  const [penaltyHud, setPenaltyHud] = useState<PenaltyHudState>(INITIAL_PENALTY);
  const [leaderboard, setLeaderboard] = useState<DailyLeaderboardEntry[]>([]);
  const [lastMatchReward, setLastMatchReward] = useState({ coins: 0, xp: 0 });
  const [lastPenaltyReward, setLastPenaltyReward] = useState({ coins: 0, xp: 0 });
  const [cameraMode, setCameraMode] = useState<CameraMode>('broadcast');
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(() => loadGraphicsQuality());
  const [weatherPreset, setWeatherPreset] = useState<WeatherPreset>(() => loadWeatherPreset());
  const [muted, setMuted] = useState(false);
  const [isPracticePenalty, setIsPracticePenalty] = useState(false);

  // PVP State
  const [pvpState, setPvpState] = useState<PvpConnectionState>('disconnected');
  const [pvpStatusMsg, setPvpStatusMsg] = useState('');
  const [pvpRoom, setPvpRoom] = useState<PvpRoomInfo | null>(null);
  const [pvpSide, setPvpSide] = useState<'home' | 'away'>('home');
  const [pvpError, setPvpError] = useState<string | null>(null);

  const inputRef = useRef<InputState>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    shootPressed: false,
    passPressed: false,
    throughPressed: false,
    tacklePressed: false,
    switchPressed: false,
    skillPressed: false,
    matchUpPressed: false,
    joyX: 0,
    joyY: 0,
  });
  const lastDailyPenaltyIdsRef = useRef<{ takerId?: string; gkId?: string }>({});

  const matchKindRef = useRef(matchKind);
  matchKindRef.current = matchKind;
  const difficultyRef = useRef(difficulty);
  difficultyRef.current = difficulty;
  const cameraModeRef = useRef(cameraMode);
  cameraModeRef.current = cameraMode;
  const pvpSideRef = useRef(pvpSide);
  pvpSideRef.current = pvpSide;
  const pvpRoomRef = useRef(pvpRoom);
  pvpRoomRef.current = pvpRoom;
  const selectedTeamIdRef = useRef(selectedTeamId);
  selectedTeamIdRef.current = selectedTeamId;
  const opponentTeamIdRef = useRef(opponentTeamId);
  opponentTeamIdRef.current = opponentTeamId;
  const pvpPulseTimersRef = useRef<Record<string, number>>({});
  const latestProfileRef = useRef(profile);
  latestProfileRef.current = profile;
  const hudPhaseRef = useRef(hud.phase);
  hudPhaseRef.current = hud.phase;

  useEffect(() => {
    return () => {
      Object.values(pvpPulseTimersRef.current).forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const todayKey = getTodayKey();
  const preferredMatchDuration: MatchDurationOption = profile.preferredMatchDuration ?? 180;
  const ownedCards = useMemo(() => {
    const seen = new Set<string>();
    const list: PlayerCard[] = [];
    profile.collectionIds.forEach((id) => {
      const card = CARD_MAP[id];
      if (card && !seen.has(card.id)) {
        seen.add(card.id);
        list.push(card);
      }
    });
    return list;
  }, [profile.collectionIds]);

  const clubRatings = useMemo(
    () => computeTeamRatingsFromCards(profile.lineupCardIds, selectedTeamId),
    [profile.lineupCardIds, selectedTeamId]
  );

  // Save profile persistently whenever it changes
  const updateProfile = useCallback((updater: (prev: UserProfile) => UserProfile) => {
    setProfile((prev) => {
      const updated = applyAchievements(updater(prev));
      latestProfileRef.current = updated;
      try {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore quota
      }
      syncProfileToServer(updated);
      return updated;
    });
  }, []);

  const homeTeam = useMemo(() => {
    if (matchKind === 'pvp' && pvpRoom) {
      return TEAM_MAP[pvpRoom.hostTeamId];
    }
    const base = TEAM_MAP[selectedTeamId];
    if (useMyClubXI) {
      const kit = resolveTeamKit(base, profile.homeKitId, false);
      return {
        ...base,
        primaryColor: kit.primaryColor,
        secondaryColor: kit.secondaryColor,
        accentColor: kit.accentColor,
        shortsColor: kit.shortsColor,
        socksColor: kit.socksColor,
        kitPattern: kit.kitPattern,
        ratings: {
          attack: clubRatings.attack,
          midfield: clubRatings.midfield,
          defense: clubRatings.defense,
          pace: clubRatings.pace,
          shooting: clubRatings.shooting,
        },
      };
    }
    return base;
  }, [matchKind, pvpRoom, selectedTeamId, useMyClubXI, clubRatings, profile.homeKitId]);

  const awayTeam = useMemo(() => {
    if (matchKind === 'pvp' && pvpRoom?.guestTeamId) {
      return TEAM_MAP[pvpRoom.guestTeamId];
    }
    return TEAM_MAP[opponentTeamId];
  }, [matchKind, pvpRoom, opponentTeamId]);

  const latestInitConfigRef = useRef({
    homeTeam,
    awayTeam,
    useMyClubXI,
    cameraMode,
    graphicsQuality,
    weatherPreset,
    preferredMatchDuration,
  });
  latestInitConfigRef.current = {
    homeTeam,
    awayTeam,
    useMyClubXI,
    cameraMode,
    graphicsQuality,
    weatherPreset,
    preferredMatchDuration,
  };

  const handleMatchEnd = useCallback(
    (stats: MatchStats) => {
      if (matchKindRef.current === 'training' || matchKindRef.current === 'practice-penalty') {
        return;
      }
      const isPvp = matchKindRef.current === 'pvp';
      const userIsAway = isPvp && pvpSideRef.current === 'away';
      const myGoals = userIsAway ? stats.awayGoals : stats.homeGoals;
      const oppGoals = userIsAway ? stats.homeGoals : stats.awayGoals;
      const result: 'WIN' | 'DRAW' | 'LOSS' =
        myGoals > oppGoals ? 'WIN' : myGoals === oppGoals ? 'DRAW' : 'LOSS';

      const diffBonus =
        difficultyRef.current === 'hard' ? 400 : difficultyRef.current === 'medium' ? 250 : 150;
      const baseCoins = isPvp ? 240 : 120;
      const winBonus = result === 'WIN' ? (isPvp ? 450 : diffBonus) : result === 'DRAW' ? 120 : 40;
      const coinsEarned = baseCoins + winBonus + myGoals * 45;
      const xpEarned = (result === 'WIN' ? 220 : result === 'DRAW' ? 130 : 80) + myGoals * 25;

      setLastMatchReward({ coins: coinsEarned, xp: xpEarned });

      const room = pvpRoomRef.current;
      const hName = isPvp && room ? room.hostName : TEAM_MAP[selectedTeamIdRef.current].name;
      const aName = isPvp && room?.guestName ? room.guestName : TEAM_MAP[opponentTeamIdRef.current].name;

      const entry: MatchHistoryEntry = {
        id: `m_${Date.now()}`,
        date: getTodayKey(),
        mode: isPvp ? 'PVP' : 'VS AI',
        detail: isPvp ? 'Online Match' : `${difficultyRef.current.toUpperCase()} AI`,
        homeTeam: hName,
        awayTeam: aName,
        homeScore: stats.homeGoals,
        awayScore: stats.awayGoals,
        result,
        coinsEarned,
        xpEarned,
      };

      const gemsEarned = result === 'WIN' ? 25 : result === 'DRAW' ? 12 : 6;
      const gpEarned = coinsEarned * 25;

      updateProfile((prev) => {
        const nextXp = prev.xp + xpEarned;
        const unlocked = new Set(prev.unlockedAchievements);
        let extraCoins = 0;
        let extraXp = 0;
        if (myGoals >= 3 && !unlocked.has('hat_trick')) {
          const def = ACHIEVEMENTS.find((a) => a.id === 'hat_trick');
          if (def) {
            unlocked.add('hat_trick');
            extraCoins += def.rewardCoins;
            extraXp += def.rewardXp;
          }
        }
        return {
          ...prev,
          coins: prev.coins + coinsEarned + extraCoins,
          gems: prev.gems + gemsEarned,
          gp: prev.gp + gpEarned,
          xp: nextXp + extraXp,
          level: computeLevel(nextXp + extraXp),
          unlockedAchievements: Array.from(unlocked),
          matchHistory: [entry, ...prev.matchHistory].slice(0, 25),
          stats: {
            ...prev.stats,
            matchesPlayed: prev.stats.matchesPlayed + 1,
            wins: prev.stats.wins + (result === 'WIN' ? 1 : 0),
            draws: prev.stats.draws + (result === 'DRAW' ? 1 : 0),
            losses: prev.stats.losses + (result === 'LOSS' ? 1 : 0),
            goalsScored: prev.stats.goalsScored + myGoals,
            pvpMatches: prev.stats.pvpMatches + (isPvp ? 1 : 0),
          },
        };
      });
    },
    [updateProfile]
  );

  // Mount & dispose 3D Football Engine (only initialized once user clicks START -> Loading)
  useEffect(() => {
    return () => {
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, []);

  const initializeGameResources = useCallback(
    async (reportProgress: (pct: number, label: string) => void) => {
      const online = typeof navigator !== 'undefined' ? navigator.onLine : true;
      const withTimeout = <T,>(p: Promise<T>, ms = 1200) =>
        Promise.race([
          p.catch(() => null),
          new Promise<null>((res) => setTimeout(() => res(null), ms)),
        ]);

      const preloadImg = (src: string) =>
        new Promise<void>((res) => {
          const img = new Image();
          img.onload = () => res();
          img.onerror = () => res();
          img.src = src;
        });

      const imageSources = [
        NX_LOADING_HERO_IMAGE,
        HOME_BG_IMAGE,
        LEGENDS_COLLAGE_IMAGE,
        WORLD_CLASSICS_IMAGE,
        WORLDWIDE_SPECIAL_IMAGE,
        RONALDO_PHOTO_IMAGE,
        MESSI_PHOTO_IMAGE,
        RONALDO_107_CARD_IMAGE,
        MESSI_106_CARD_IMAGE,
        NEYMAR_106_CARD_IMAGE,
        MBAPPE_106_CARD_IMAGE,
        PELE_102_CARD_IMAGE,
        CRUYFF_101_CARD_IMAGE,
        PUSKAS_100_CARD_IMAGE,
        BATISTUTA_99_CARD_IMAGE,
        OWEN_98_CARD_IMAGE,
        BERGKAMP_96_CARD_IMAGE,
      ];

      const totalAssetTasks = imageSources.length + 2;
      let completedTasks = 0;
      const bumpAssetProgress = (label: string) => {
        completedTasks += 1;
        const pct = 8 + Math.round((completedTasks / totalAssetTasks) * 52);
        reportProgress(pct, label);
      };

      reportProgress(
        8,
        online ? 'LOADING PLAYER PORTRAITS & ARENA ART' : 'OFFLINE: LOADING LOCAL ASSETS'
      );

      await Promise.all([
        withTimeout(document.fonts?.ready ?? Promise.resolve(), 700).then(() =>
          bumpAssetProgress('LOADED DISPLAY TYPOGRAPHY')
        ),
        withTimeout(loadProcessedTriangleLogo(), 900).then(() =>
          bumpAssetProgress('LOADED CLUB CREST ASSETS')
        ),
        ...imageSources.map((src) =>
          withTimeout(preloadImg(src), online ? 1100 : 350).then(() =>
            bumpAssetProgress('LOADING PLAYER CARDS & STADIUM ART')
          )
        ),
      ]);

      reportProgress(64, 'BUILDING 3D STADIUM & SQUAD');
      const liveProfile = latestProfileRef.current;
      const liveCfg = latestInitConfigRef.current;
      try {
        if (!engineRef.current && mountRef.current) {
          const engine = new FootballEngine(
            mountRef.current,
            liveCfg.homeTeam,
            liveCfg.awayTeam,
            (nextHud) => setHud(nextHud),
            handleMatchEnd
          );
          if (liveCfg.useMyClubXI) {
            const cards = liveProfile.lineupCardIds.map((id) => CARD_MAP[id]).filter(Boolean);
            if (cards.length === 11) {
              engine.applyCustomClubLineup(cards, liveProfile.formation);
            }
          }
          engine.setCameraMode(liveCfg.cameraMode);
          engine.setGraphicsQuality(liveCfg.graphicsQuality);
          engine.setWeatherPreset(liveCfg.weatherPreset);
          engine.setMatchDuration(liveCfg.preferredMatchDuration);
          engineRef.current = engine;
        }
      } catch (err) {
        console.error('3D stadium initialization warning:', err);
      }

      if (online) {
        reportProgress(82, 'SYNCING MATCH SERVERS & CLUB');
        const [, lbData] = await Promise.all([
          withTimeout(fetchOpenRooms(), 1000),
          withTimeout(fetchDailyLeaderboard(), 1000),
          withTimeout(syncProfileToServer(latestProfileRef.current), 1000),
        ]);
        if (lbData && 'entries' in lbData) {
          setLeaderboard(lbData.entries);
        }
      } else {
        reportProgress(90, 'OFFLINE MODE READY');
      }

      reportProgress(100, 'READY FOR KICKOFF');
    },
    [handleMatchEnd]
  );

  // Sync teams and custom My Club XI into 3D engine while in menu (avoid clobbering live subs/formations mid-match)
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || hud.phase !== 'menu' || matchKind === 'pvp') return;
    engine.setTeams(homeTeam, awayTeam);
    if (useMyClubXI && (matchKind === 'ai' || matchKind === 'training')) {
      const cards = profile.lineupCardIds.map((id) => CARD_MAP[id]).filter(Boolean);
      if (cards.length === 11) {
        engine.applyCustomClubLineup(cards, profile.formation);
      }
    }
  }, [homeTeam, awayTeam, useMyClubXI, matchKind, profile.lineupCardIds, profile.formation, bootStage, hud.phase]);

  useEffect(() => {
    engineRef.current?.setMatchDuration(preferredMatchDuration);
  }, [preferredMatchDuration, bootStage]);

  useEffect(() => {
    engineRef.current?.setCameraMode(cameraMode);
  }, [cameraMode]);

  useEffect(() => {
    engineRef.current?.setGraphicsQuality(graphicsQuality);
    try {
      localStorage.setItem(GFX_QUALITY_STORAGE_KEY, graphicsQuality);
    } catch {
      // ignore storage errors
    }
  }, [graphicsQuality]);

  useEffect(() => {
    engineRef.current?.setWeatherPreset(weatherPreset);
    try {
      localStorage.setItem(WEATHER_STORAGE_KEY, weatherPreset);
    } catch {
      // ignore storage errors
    }
  }, [weatherPreset]);

  // Initialize WebSocket PVP Client
  useEffect(() => {
    const client = new PvpSocketClient({
      onStatusChange: (state, message) => {
        setPvpState(state);
        if (message) setPvpStatusMsg(message);
      },
      onRoomUpdate: (room, side) => {
        setPvpRoom(room);
        setPvpSide(side);
        setPvpError(null);
      },
      onMatchStart: (room) => {
        setPvpRoom(room);
        setMatchKind('pvp');
        setLastMatchReward({ coins: 0, xp: 0 });
        const engine = engineRef.current;
        if (engine) {
          engine.setTeams(
            TEAM_MAP[room.hostTeamId],
            TEAM_MAP[room.guestTeamId ?? getDefaultOpponent(room.hostTeamId).id]
          );
          engine.startPvpMatch(pvpSideRef.current);
        }
      },
      onSnapshot: (snapshot) => {
        engineRef.current?.applyPvpSnapshot(snapshot);
      },
      onEvent: (ev) => {
        engineRef.current?.handlePvpEvent(ev);
      },
      onError: (msg) => {
        setPvpError(msg);
      },
    });
    pvpClientRef.current = client;

    return () => {
      client.leaveRoom();
      pvpClientRef.current = null;
    };
  }, []);

  // Send PVP input packets at 20Hz while in an active PVP match
  useEffect(() => {
    if (matchKind !== 'pvp' || (hud.phase !== 'playing' && hud.phase !== 'goal')) {
      return;
    }
    const id = window.setInterval(() => {
      pvpClientRef.current?.sendInput(inputRef.current, cameraModeRef.current);
    }, 50);
    return () => clearInterval(id);
  }, [matchKind, hud.phase]);

  const applyEngineInput = useCallback((partial: Partial<InputState>) => {
    Object.assign(inputRef.current, partial);
    engineRef.current?.setInput(partial);
    if (matchKindRef.current === 'pvp') {
      pvpClientRef.current?.sendInput(inputRef.current, cameraModeRef.current);
    }
  }, []);

  const pulsePvpFlag = useCallback(
    (flag: 'passPressed' | 'throughPressed' | 'tacklePressed' | 'switchPressed') => {
      inputRef.current[flag] = true;
      pvpClientRef.current?.sendInput(inputRef.current, cameraModeRef.current);
      if (pvpPulseTimersRef.current[flag]) {
        window.clearTimeout(pvpPulseTimersRef.current[flag]);
      }
      pvpPulseTimersRef.current[flag] = window.setTimeout(() => {
        delete pvpPulseTimersRef.current[flag];
        inputRef.current[flag] = false;
        pvpClientRef.current?.sendInput(inputRef.current, cameraModeRef.current);
      }, 80);
    },
    []
  );

  // Keyboard Controls (ignored while typing inside input fields)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      const code = e.code;
      const inPitch =
        hud.phase === 'playing' ||
        hud.phase === 'set_piece' ||
        hud.phase === 'goal' ||
        hud.phase === 'penalty';

      if (
        inPitch &&
        (code === 'Space' ||
          code === 'ArrowUp' ||
          code === 'ArrowDown' ||
          code === 'ArrowLeft' ||
          code === 'ArrowRight')
      ) {
        e.preventDefault();
      }

      if (code === 'KeyW' || code === 'ArrowUp') applyEngineInput({ forward: true });
      if (code === 'KeyS' || code === 'ArrowDown') applyEngineInput({ backward: true });
      if (code === 'KeyA' || code === 'ArrowLeft') applyEngineInput({ left: true });
      if (code === 'KeyD' || code === 'ArrowRight') applyEngineInput({ right: true });
      if (code === 'ShiftLeft' || code === 'ShiftRight') applyEngineInput({ sprint: true });
      if (code === 'Space') applyEngineInput({ shootPressed: true });
      if (code === 'KeyE' || code === 'KeyF') applyEngineInput({ passPressed: true });
      if (code === 'KeyR') applyEngineInput({ throughPressed: true });
      if (code === 'KeyT' || code === 'KeyK') applyEngineInput({ tacklePressed: true });
      if (code === 'KeyQ') applyEngineInput({ switchPressed: true });
      if (code === 'KeyX') applyEngineInput({ skillPressed: true });
      if (code === 'KeyZ') applyEngineInput({ matchUpPressed: true });

      if (
        code === 'KeyC' &&
        (hud.phase === 'playing' || hud.phase === 'set_piece' || hud.phase === 'goal')
      ) {
        setCameraMode((prev) =>
          prev === 'broadcast' ? 'action' : prev === 'action' ? 'tactical' : 'broadcast'
        );
      }

      if (
        (matchKindRef.current === 'ai' || matchKindRef.current === 'training') &&
        (code === 'Escape' || code === 'KeyP') &&
        (hud.phase === 'playing' || hud.phase === 'paused')
      ) {
        engineRef.current?.setPaused(hud.phase === 'playing');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      if (code === 'KeyW' || code === 'ArrowUp') applyEngineInput({ forward: false });
      if (code === 'KeyS' || code === 'ArrowDown') applyEngineInput({ backward: false });
      if (code === 'KeyA' || code === 'ArrowLeft') applyEngineInput({ left: false });
      if (code === 'KeyD' || code === 'ArrowRight') applyEngineInput({ right: false });
      if (code === 'ShiftLeft' || code === 'ShiftRight') applyEngineInput({ sprint: false });
      if (code === 'Space') applyEngineInput({ shootPressed: false });
      if (code === 'KeyE' || code === 'KeyF') applyEngineInput({ passPressed: false });
      if (code === 'KeyR') applyEngineInput({ throughPressed: false });
      if (code === 'KeyT' || code === 'KeyK') applyEngineInput({ tacklePressed: false });
      if (code === 'KeyQ') applyEngineInput({ switchPressed: false });
      if (code === 'KeyX') applyEngineInput({ skillPressed: false });
      if (code === 'KeyZ') applyEngineInput({ matchUpPressed: false });
    };

    const onBlur = () => {
      applyEngineInput({
        forward: false,
        backward: false,
        left: false,
        right: false,
        sprint: false,
        shootPressed: false,
        passPressed: false,
        throughPressed: false,
        tacklePressed: false,
        switchPressed: false,
        skillPressed: false,
        matchUpPressed: false,
      });
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [hud.phase, applyEngineInput]);

  // Handlers
  const handleSelectTeam = (id: TeamId) => {
    setSelectedTeamId(id);
    if (opponentTeamId === id) {
      setOpponentTeamId(getDefaultOpponent(id).id);
    }
    updateProfile((prev) => ({ ...prev, favoriteTeamId: id }));
  };

  const handleStartAiMatch = () => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setIsPracticePenalty(false);
    setMatchKind('ai');
    setLastMatchReward({ coins: 0, xp: 0 });
    engineRef.current?.startAiMatch(difficulty);
  };

  const handleStartTrainingMatch = () => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setIsPracticePenalty(false);
    setMatchKind('training');
    setLastMatchReward({ coins: 0, xp: 0 });
    engineRef.current?.startTrainingMode();
  };

  const handleStartPracticePenalty = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setIsPracticePenalty(true);
    setMatchKind('practice-penalty');
    setLastPenaltyReward({ coins: 0, xp: 0 });
    engineRef.current?.startPenaltyMode(
      (nextPenalty) => setPenaltyHud(nextPenalty),
      () => {},
      true
    );
  }, []);

  const handleCreatePvpRoom = async (isPrivate = false) => {
    setPvpError(null);
    try {
      await pvpClientRef.current?.createRoom(
        profile.playerId,
        profile.username,
        selectedTeamId,
        isPrivate
      );
    } catch {
      setPvpError('Unable to reach NX SPORTS multiplayer server.');
    }
  };

  const handleQuickMatchPvp = async () => {
    setPvpError(null);
    try {
      await pvpClientRef.current?.quickMatch(
        profile.playerId,
        profile.username,
        selectedTeamId
      );
    } catch {
      setPvpError('Unable to reach NX SPORTS multiplayer server.');
    }
  };

  const handleJoinPvpRoom = async (code: string) => {
    setPvpError(null);
    try {
      await pvpClientRef.current?.joinRoom(
        code,
        profile.playerId,
        profile.username,
        selectedTeamId
      );
    } catch {
      setPvpError('Unable to reach NX SPORTS multiplayer server.');
    }
  };

  const handleSetPvpReady = (ready: boolean) => {
    pvpClientRef.current?.setReady(ready);
  };

  const handleStartPvpMatch = () => {
    pvpClientRef.current?.startMatch();
  };

  const handleLeavePvpRoom = () => {
    pvpClientRef.current?.leaveRoom();
    setPvpRoom(null);
    setPvpState('disconnected');
    setPvpStatusMsg('');
    setPvpError(null);
  };

  const handleClaimSpinReward = (reward: { coins?: number; xp?: number; card?: PlayerCard }) => {
    const today = getTodayKey();
    updateProfile((prev) => {
      const nextCollection = new Set(prev.collectionIds);
      let dupBonus = 0;
      if (reward.card) {
        if (nextCollection.has(reward.card.id)) dupBonus = 150;
        else nextCollection.add(reward.card.id);
      }
      const nextXp = prev.xp + (reward.xp ?? 60);
      return {
        ...prev,
        coins: prev.coins + (reward.coins ?? 0) + dupBonus,
        xp: nextXp,
        level: computeLevel(nextXp),
        collectionIds: Array.from(nextCollection),
        lastFreeSpinDate: today,
      };
    });
  };

  const handleOpenPack = (
    _packId: PackTierId,
    cost: number,
    card: PlayerCard,
    isDuplicate: boolean
  ) => {
    const dupBonus = isDuplicate ? (cost >= 1500 ? 150 : 40) : 0;
    updateProfile((prev) => {
      const nextCollection = new Set(prev.collectionIds);
      nextCollection.add(card.id);
      const nextXp = prev.xp + 75;
      return {
        ...prev,
        coins: Math.max(0, prev.coins - cost + dupBonus),
        xp: nextXp,
        level: computeLevel(nextXp),
        collectionIds: Array.from(nextCollection),
        stats: {
          ...prev.stats,
          packsOpened: prev.stats.packsOpened + 1,
        },
      };
    });
  };

  const handleOpenMultiPack = (
    _packId: PackTierId,
    cost: number,
    cards: PlayerCard[],
    duplicateCount: number
  ) => {
    const perDup = cost >= 3000 ? 150 : 40;
    const dupBonus = duplicateCount * perDup;
    updateProfile((prev) => {
      const nextCollection = new Set(prev.collectionIds);
      cards.forEach((c) => nextCollection.add(c.id));
      const nextXp = prev.xp + cards.length * 75;
      return {
        ...prev,
        coins: Math.max(0, prev.coins - cost + dupBonus),
        xp: nextXp,
        level: computeLevel(nextXp),
        collectionIds: Array.from(nextCollection),
        stats: {
          ...prev.stats,
          packsOpened: prev.stats.packsOpened + cards.length,
        },
      };
    });
  };

  const handleOpenLegendsPack = (
    currency: 'coins' | 'gems',
    cost: number,
    cards: PlayerCard[],
    duplicateCount: number
  ) => {
    updateProfile((prev) => {
      const nextCollection = new Set(prev.collectionIds);
      cards.forEach((c) => nextCollection.add(c.id));
      const nextXp = prev.xp + cards.length * 100;
      const dupCoinBonus = duplicateCount * 40;
      const dupGemBonus = duplicateCount * 10;
      return {
        ...prev,
        coins:
          currency === 'coins'
            ? Math.max(0, prev.coins - cost + dupCoinBonus)
            : prev.coins + dupCoinBonus,
        gems:
          currency === 'gems'
            ? Math.max(0, prev.gems - cost + dupGemBonus)
            : prev.gems + dupGemBonus,
        xp: nextXp,
        level: computeLevel(nextXp),
        collectionIds: Array.from(nextCollection),
        stats: {
          ...prev.stats,
          packsOpened: prev.stats.packsOpened + cards.length,
        },
      };
    });
  };

  const handleExchangeGems = (
    gemCost: number,
    coinsGain: number,
    xpGain: number,
    _label: string
  ) => {
    updateProfile((prev) => {
      if (prev.gems < gemCost) return prev;
      const nextXp = prev.xp + xpGain;
      return {
        ...prev,
        gems: prev.gems - gemCost,
        coins: prev.coins + coinsGain,
        xp: nextXp,
        level: computeLevel(nextXp),
      };
    });
  };

  const handleClaimMission = (mission: MissionDef) => {
    const claimKey = `${todayKey}:${mission.id}`;
    updateProfile((prev) => {
      if (prev.claimedMissions.includes(claimKey)) return prev;
      const nextXp = prev.xp + mission.rewardXp;
      return {
        ...prev,
        coins: prev.coins + mission.rewardCoins,
        gems: prev.gems + mission.rewardGems,
        xp: nextXp,
        level: computeLevel(nextXp),
        claimedMissions: [...prev.claimedMissions, claimKey],
      };
    });
  };

  const handleMarkNotificationsRead = (ids: string[]) => {
    updateProfile((prev) => ({
      ...prev,
      readNotificationIds: Array.from(new Set([...prev.readNotificationIds, ...ids])),
    }));
  };

  const handleOpenMatchMode = useCallback((subMode: 'choose' | 'ai' | 'pvp') => {
    setMatchSubMode(subMode);
    setActiveSection('match');
  }, []);

  const handleStartPenalty = useCallback(
    (takerCardId?: string, gkCardId?: string) => {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      setIsPracticePenalty(false);
      setMatchKind('ai');
      setLastPenaltyReward({ coins: 0, xp: 0 });
      fetchDailyLeaderboard().then((res) => setLeaderboard(res.entries));

      if (takerCardId !== undefined || gkCardId !== undefined) {
        lastDailyPenaltyIdsRef.current = { takerId: takerCardId, gkId: gkCardId };
      }
      const resolvedTaker =
        lastDailyPenaltyIdsRef.current.takerId && CARD_MAP[lastDailyPenaltyIdsRef.current.takerId]
          ? CARD_MAP[lastDailyPenaltyIdsRef.current.takerId]
          : null;
      const resolvedGk =
        lastDailyPenaltyIdsRef.current.gkId && CARD_MAP[lastDailyPenaltyIdsRef.current.gkId]
          ? CARD_MAP[lastDailyPenaltyIdsRef.current.gkId]
          : null;

      engineRef.current?.startPenaltyMode(
        (nextPenalty) => setPenaltyHud(nextPenalty),
        async (goals, points) => {
          const currentProf = latestProfileRef.current;
          const today = getTodayKey();
          const isFirstToday =
            currentProf.dailyPenaltyDate !== today || !currentProf.dailyPenaltyCompleted;
          const coinsEarned = goals * 120 + (isFirstToday ? 300 : 40);
          const gemsEarned = goals * 6 + (isFirstToday ? 25 : 5);
          const xpEarned = goals * 35 + (isFirstToday ? 140 : 40);
          setLastPenaltyReward({ coins: coinsEarned, xp: xpEarned });

          const historyEntry: MatchHistoryEntry = {
            id: `pen_${Date.now()}`,
            date: today,
            mode: 'Daily Penalty',
            detail: `${points} pts`,
            homeTeam: currentProf.username,
            awayTeam: 'GK AI',
            homeScore: goals,
            awayScore: 5 - goals,
            result: goals >= 3 ? 'WIN' : 'LOSS',
            coinsEarned,
            xpEarned,
          };

          updateProfile((prev) => {
            const prevBest = prev.dailyPenaltyDate === today ? prev.dailyPenaltyBestScore : 0;
            const nextXp = prev.xp + xpEarned;
            const unlocked = new Set(prev.unlockedAchievements);
            let extraCoins = 0;
            let extraXp = 0;
            if (goals >= 4 && !unlocked.has('penalty_ace')) {
              const def = ACHIEVEMENTS.find((a) => a.id === 'penalty_ace');
              if (def) {
                unlocked.add('penalty_ace');
                extraCoins += def.rewardCoins;
                extraXp += def.rewardXp;
              }
            }
            return {
              ...prev,
              coins: prev.coins + coinsEarned + extraCoins,
              gems: prev.gems + gemsEarned,
              gp: prev.gp + coinsEarned * 20,
              xp: nextXp + extraXp,
              level: computeLevel(nextXp + extraXp),
              dailyPenaltyDate: today,
              dailyPenaltyCompleted: true,
              dailyPenaltyBestScore: Math.max(prevBest, points),
              unlockedAchievements: Array.from(unlocked),
              matchHistory: [historyEntry, ...prev.matchHistory].slice(0, 25),
            };
          });

          try {
            const lb = await submitDailyScore({
              playerId: currentProf.playerId,
              username: currentProf.username,
              score: points,
              goals,
            });
            setLeaderboard(lb.entries);
          } catch {
            // ignore network errors gracefully
          }
        },
        false,
        resolvedTaker,
        resolvedGk
      );
    },
    [updateProfile]
  );

  const handleSaveSquad = useCallback(
    (payload: SquadSavePayload) => {
      setSelectedTeamId(payload.favoriteTeamId);
      if (opponentTeamIdRef.current === payload.favoriteTeamId) {
        setOpponentTeamId(getDefaultOpponent(payload.favoriteTeamId).id);
      }
      updateProfile((prev) => ({
        ...prev,
        formation: payload.formation,
        lineupCardIds: payload.lineupCardIds,
        managerId: payload.managerId,
        playstyle: payload.playstyle,
        captainIndex: payload.captainIndex,
        favoriteTeamId: payload.favoriteTeamId,
        homeKitId: payload.homeKitId,
        awayKitId: payload.awayKitId,
      }));
    },
    [updateProfile]
  );

  const handleReturnMenu = () => {
    if (matchKind === 'pvp') {
      handleLeavePvpRoom();
    }
    setIsPracticePenalty(false);
    setMatchKind('ai');
    engineRef.current?.returnToMenu();
  };

  const handleRestartMatch = () => {
    if (matchKind === 'pvp') {
      pvpClientRef.current?.startMatch();
    } else if (matchKind === 'training') {
      handleStartTrainingMatch();
    } else {
      handleStartAiMatch();
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !muted;
    soundEngine.setMuted(nextMuted);
    setMuted(nextMuted);
  };

  const handleSubstitutePlayer = useCallback(
    (slotIdx: number, card: PlayerCard) => {
      engineRef.current?.substituteHomePlayer(slotIdx, card);
      updateProfile((prev) => {
        const next = [...prev.lineupCardIds];
        const existingIdx = next.indexOf(card.id);
        if (existingIdx >= 0 && existingIdx < 11) {
          next[existingIdx] = next[slotIdx];
        }
        next[slotIdx] = card.id;
        return { ...prev, lineupCardIds: next };
      });
    },
    [updateProfile]
  );

  const handleChangeLiveFormation = useCallback(
    (formation: FormationId) => {
      engineRef.current?.setLiveFormation(formation);
      updateProfile((prev) => ({ ...prev, formation }));
    },
    [updateProfile]
  );

  const handleIntroComplete = useCallback(() => setBootStage('loading'), []);

  const handleLoadingComplete = useCallback(() => setBootStage('age'), []);

  const handleConfirmAge = useCallback(
    (birthMonthYear: string) => {
      updateProfile((prev) => ({ ...prev, dob: birthMonthYear }));
      setBootStage('login');
    },
    [updateProfile]
  );

  const handleCompleteLogin = useCallback(
    (payload: { username: string; authProvider: AuthProvider; linkedEmail?: string }) => {
      updateProfile((prev) => ({
        ...prev,
        username: payload.username,
        authProvider: payload.authProvider,
        linkedEmail: payload.linkedEmail,
        onboardingComplete: true,
      }));
      setBootStage('home');
    },
    [updateProfile]
  );

  const handleRecoverProfile = useCallback((recovered: UserProfile) => {
    const normalized = normalizeProfile({
      ...recovered,
      onboardingComplete: true,
    });
    latestProfileRef.current = normalized;
    setProfile(normalized);
    setSelectedTeamId(normalized.favoriteTeamId);
    setOpponentTeamId(getDefaultOpponent(normalized.favoriteTeamId).id);
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // ignore quota
    }
    setBootStage('home');
  }, []);

  const isMenu = hud.phase === 'menu';
  const isPenaltyOverlay =
    hud.phase === 'penalty' && !hud.tiebreakerShootout?.active;
  const isTiebreakerShootout =
    hud.phase === 'penalty' && Boolean(hud.tiebreakerShootout?.active);

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden bg-[#070A0F]">
      {bootStage === 'intro' && <NxIntroScreen onComplete={handleIntroComplete} />}

      {bootStage === 'loading' && (
        <LoadingScreen
          initializeResources={initializeGameResources}
          graphicsQuality={graphicsQuality}
          muted={muted}
          onChangeGraphicsQuality={setGraphicsQuality}
          onToggleMute={handleToggleMute}
          onComplete={handleLoadingComplete}
        />
      )}

      {bootStage === 'age' && (
        <AgeVerificationScreen initialDob={profile.dob} onConfirmAge={handleConfirmAge} />
      )}

      {bootStage === 'login' && (
        <LoginScreen
          defaultUsername={profile.username}
          onCompleteLogin={handleCompleteLogin}
          onRecoverProfile={handleRecoverProfile}
        />
      )}

      <div
        ref={mountRef}
        className="fixed inset-0 z-0 h-full w-full"
        aria-label="3D Football Stadium Viewport"
      />

      {bootStage === 'home' && isMenu && (
        <StartScreen
          activeSection={activeSection}
          profile={profile}
          todayKey={todayKey}
          selectedTeam={homeTeam}
          opponentTeam={awayTeam}
          useMyClubXI={useMyClubXI}
          myClubOvr={clubRatings.ovr}
          difficulty={difficulty}
          cameraMode={cameraMode}
          graphicsQuality={graphicsQuality}
          weatherPreset={weatherPreset}
          muted={muted}
          leaderboard={leaderboard}
          pvpState={pvpState}
          pvpStatusMsg={pvpStatusMsg}
          pvpRoom={pvpRoom}
          pvpSide={pvpSide}
          pvpError={pvpError}
          matchSubMode={matchSubMode}
          initialJoinCode={initialJoinCode}
          preferredMatchDuration={preferredMatchDuration}
          onChangeMatchDuration={(dur) =>
            updateProfile((prev) => ({ ...prev, preferredMatchDuration: dur }))
          }
          onSelectSection={setActiveSection}
          onOpenMatchMode={handleOpenMatchMode}
          onSelectTeam={handleSelectTeam}
          onSelectOpponent={setOpponentTeamId}
          onToggleUseMyClubXI={setUseMyClubXI}
          onChangeDifficulty={setDifficulty}
          onChangeCameraMode={setCameraMode}
          onChangeGraphicsQuality={setGraphicsQuality}
          onChangeWeatherPreset={setWeatherPreset}
          onStartAiMatch={handleStartAiMatch}
          onStartTrainingMatch={handleStartTrainingMatch}
          onStartPracticePenalty={handleStartPracticePenalty}
          onCreatePvpRoom={handleCreatePvpRoom}
          onQuickMatchPvp={handleQuickMatchPvp}
          onJoinPvpRoom={handleJoinPvpRoom}
          onSetPvpReady={handleSetPvpReady}
          onStartPvpMatch={handleStartPvpMatch}
          onLeavePvpRoom={handleLeavePvpRoom}
          onClaimSpinReward={handleClaimSpinReward}
          onOpenPack={handleOpenPack}
          onOpenMultiPack={handleOpenMultiPack}
          onOpenLegendsPack={handleOpenLegendsPack}
          onExchangeGems={handleExchangeGems}
          onClaimMission={handleClaimMission}
          onMarkNotificationsRead={handleMarkNotificationsRead}
          onStartPenalty={handleStartPenalty}
          onSaveSquad={handleSaveSquad}
          onUpdateUsername={(name) =>
            updateProfile((prev) => ({ ...prev, username: name.slice(0, 18) }))
          }
          onToggleMute={handleToggleMute}
          onReplayStartup={() => setBootStage('intro')}
        />
      )}

      {isPenaltyOverlay && (
        <DailyPenaltyOverlay
          state={penaltyHud}
          leaderboard={leaderboard}
          lastEarnedCoins={lastPenaltyReward.coins}
          lastEarnedXp={lastPenaltyReward.xp}
          isPractice={isPracticePenalty}
          onAimChange={(ax, ay, pwr) => engineRef.current?.setPenaltyAim(ax, ay, pwr)}
          onShoot={() => engineRef.current?.shootPenalty()}
          onReplay={isPracticePenalty ? handleStartPracticePenalty : () => handleStartPenalty()}
          onExit={handleReturnMenu}
        />
      )}

      {!isMenu && !isPenaltyOverlay && (
        <>
          <MatchHud
            hud={hud}
            matchKind={matchKind}
            difficulty={difficulty}
            homeTeam={homeTeam}
            awayTeam={awayTeam}
            homeLabel={
              matchKind === 'pvp' && pvpRoom
                ? pvpRoom.hostName
                : useMyClubXI
                  ? `${profile.username} XI`
                  : homeTeam.name
            }
            awayLabel={matchKind === 'pvp' && pvpRoom?.guestName ? pvpRoom.guestName : awayTeam.name}
            lastRewardCoins={lastMatchReward.coins}
            lastRewardXp={lastMatchReward.xp}
            cameraMode={cameraMode}
            graphicsQuality={graphicsQuality}
            weatherPreset={weatherPreset}
            muted={muted}
            ownedCards={ownedCards}
            lineupCardIds={profile.lineupCardIds}
            formation={profile.formation}
            onCameraModeChange={setCameraMode}
            onChangeGraphicsQuality={setGraphicsQuality}
            onChangeWeatherPreset={setWeatherPreset}
            onToggleMute={handleToggleMute}
            onPauseToggle={() =>
              engineRef.current?.setPaused(hud.phase === 'playing')
            }
            onRestartMatch={handleRestartMatch}
            onReturnMenu={handleReturnMenu}
            onResumeSecondHalf={() => engineRef.current?.resumeSecondHalf()}
            onSkipReplay={() => engineRef.current?.skipReplay()}
            onResetTrainingBall={() => engineRef.current?.resetTrainingBall()}
            onSubstitutePlayer={handleSubstitutePlayer}
            onChangeLiveFormation={handleChangeLiveFormation}
            onStartExtraTime={() => engineRef.current?.startExtraTime()}
            onStartTiebreakerShootout={() => engineRef.current?.startTiebreakerShootout()}
            onTiebreakerAimChange={(aimX) => engineRef.current?.setPenaltyAim(aimX, 0.45, 0.8)}
            onTiebreakerShoot={() => engineRef.current?.shootPenalty()}
            onTiebreakerKeeperDive={(dir) => engineRef.current?.triggerTiebreakerKeeperDive(dir)}
          />
          {(hud.phase === 'playing' || hud.phase === 'set_piece') && !isTiebreakerShootout && (
            <MobileControls
              onJoystickChange={(x, y) => applyEngineInput({ joyX: x, joyY: y })}
              onSprintChange={(sprinting) => applyEngineInput({ sprint: sprinting })}
              onShootChange={(shooting) => {
                inputRef.current.shootPressed = shooting;
                engineRef.current?.triggerMobileShoot(shooting);
                if (matchKind === 'pvp') {
                  pvpClientRef.current?.sendInput(inputRef.current, cameraModeRef.current);
                }
              }}
              onPass={() => {
                if (matchKind === 'pvp') {
                  pulsePvpFlag('passPressed');
                } else {
                  engineRef.current?.triggerMobilePass();
                }
              }}
              onThrough={() => {
                if (matchKind === 'pvp') {
                  pulsePvpFlag('throughPressed');
                } else {
                  engineRef.current?.triggerMobileThrough();
                }
              }}
              onTackle={() => {
                if (matchKind === 'pvp') {
                  pulsePvpFlag('tacklePressed');
                } else {
                  engineRef.current?.triggerMobileTackle();
                }
              }}
              onSwitch={() => {
                if (matchKind === 'pvp') {
                  pulsePvpFlag('switchPressed');
                } else {
                  engineRef.current?.triggerMobileSwitch();
                }
              }}
              onSkill={() => {
                if (matchKind !== 'pvp') {
                  engineRef.current?.triggerMobileSkill();
                }
              }}
              onMatchUpChange={(pressed) => {
                inputRef.current.matchUpPressed = pressed;
                engineRef.current?.triggerMobileMatchUp(pressed);
              }}
              shotCharge={hud.shotCharge}
              hasBall={hud.hasBall}
              hidden={isTiebreakerShootout}
            />
          )}
        </>
      )}
    </div>
  );
}
