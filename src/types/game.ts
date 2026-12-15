export type TeamId = 'real-madrid' | 'barcelona' | 'man-city' | 'arsenal';

export type MainSection =
  | 'home'
  | 'match'
  | 'missions'
  | 'shop'
  | 'extras'
  | 'spin'
  | 'daily'
  | 'club'
  | 'collection'
  | 'profile'
  | 'legend-pack';

export type AIDifficulty = 'easy' | 'medium' | 'hard';

export type FormationId =
  | '4-1-3-2'
  | '4-2-1-3'
  | '4-3-3'
  | '4-4-2'
  | '3-4-3'
  | '4-2-3-1'
  | '3-5-2';

export type AuthProvider = 'nx' | 'google' | 'guest' | 'facebook';

export type MatchDurationOption = 120 | 180 | 300;

export type TeamPlaystyleId =
  | 'possession'
  | 'quick_counter'
  | 'long_ball_counter'
  | 'out_wide'
  | 'long_ball';

export interface ManagerDef {
  id: string;
  name: string;
  nationality: string;
  clubTitle: string;
  preferredPlaystyle: TeamPlaystyleId;
  proficiency: number;
  ovrBoost: number;
  suitColor: string;
  tieColor: string;
  hairColor: string;
  skinTone: string;
}

export interface KitPreset {
  id: string;
  name: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  shortsColor: string;
  socksColor: string;
  kitPattern: KitPattern;
}

export type CameraMode = 'action' | 'broadcast' | 'tactical';

export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export type WeatherPreset = 'night' | 'day' | 'sunset' | 'rain';

export type MatchPhase =
  | 'menu'
  | 'playing'
  | 'paused'
  | 'halftime'
  | 'goal'
  | 'goal_replay'
  | 'foul_replay'
  | 'referee_cutscene'
  | 'set_piece'
  | 'fulltime'
  | 'penalty';

export type MatchKind = 'ai' | 'pvp' | 'training' | 'practice-penalty';

export type FoulType = 'normal' | 'shirt_pull' | 'tripping' | 'late_tackle' | 'offside';

export type CardType = 'none' | 'yellow' | 'red';

export interface FoulEventInfo {
  type: FoulType;
  card: CardType;
  offenderSide: 'home' | 'away';
  offenderName: string;
  offenderNumber: string;
  victimName: string;
  victimNumber: string;
  isPenalty: boolean;
  injuredPlayerName?: string;
  injuredSide?: 'home' | 'away';
  injurySeverity?: 'knock' | 'major';
  description: string;
}

export type KitPattern = 'solid-trim' | 'vertical-stripes' | 'sleeves' | 'sash';

export type CardRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'iconic' | 'special';

export type PackTierId = 'standard' | 'rare' | 'epic' | 'legendary' | 'iconic' | 'special';

export type PlayerRole =
  | 'GK'
  | 'LB'
  | 'LCB'
  | 'RCB'
  | 'RB'
  | 'LCM'
  | 'CM'
  | 'RCM'
  | 'LM'
  | 'RM'
  | 'LW'
  | 'ST'
  | 'RW';

export interface PlayerCard {
  id: string;
  name: string;
  number: string;
  clubId: TeamId;
  clubName: string;
  role: PlayerRole;
  displayPosition?: string;
  positionGroup: 'GK' | 'DEF' | 'MID' | 'FWD';
  ovr: number;
  rarity: CardRarity;
  specialSkill?: string;
  packId?: PackTierId;
  portraitCrop?: {
    src: string;
    posX: number;
    posY: number;
    scale: number;
  };
  fullCardCrop?: {
    src: string;
    posX: number;
    posY: number;
    scale: number;
  };
  pace: number;
  shooting: number;
  passing: number;
  dribbling: number;
  defending: number;
  skinToneIndex: number;
  hairColor: number;
}

export interface SquadPlayer {
  number: string;
  name: string;
  role: PlayerRole;
  fx: number;
  fz: number;
  skinToneIndex: number;
  hairColor: number;
}

export interface TeamConfig {
  id: TeamId;
  name: string;
  shortName: string;
  league: string;
  stadiumName: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  shortsColor: string;
  socksColor: string;
  gkColor: string;
  kitPattern: KitPattern;
  ratings: {
    attack: number;
    midfield: number;
    defense: number;
    pace: number;
    shooting: number;
  };
  tagline: string;
  squad: SquadPlayer[];
}

export interface MatchStats {
  homeGoals: number;
  awayGoals: number;
  homeShots: number;
  awayShots: number;
  homeOnTarget: number;
  awayOnTarget: number;
  homePossessionSeconds: number;
  awayPossessionSeconds: number;
  homePasses: number;
  awayPasses: number;
  homePassAttempts?: number;
  awayPassAttempts?: number;
  homeXG?: number;
  awayXG?: number;
  homeBoxTouches?: number;
  awayBoxTouches?: number;
  homeBigChances?: number;
  awayBigChances?: number;
  homeBigChancesMissed?: number;
  awayBigChancesMissed?: number;
  homeCorners?: number;
  awayCorners?: number;
  homeThrowIns?: number;
  awayThrowIns?: number;
  homeFouls?: number;
  awayFouls?: number;
  homeYellows?: number;
  awayYellows?: number;
  homeReds?: number;
  awayReds?: number;
}

export interface PlayerMatchRating {
  slotIndex: number;
  name: string;
  position: string;
  number: string;
  rating: number;
  goals: number;
  assists: number;
  isMotm?: boolean;
}

export interface RadarDot {
  nx: number;
  nz: number;
  side: 'home' | 'away' | 'ball';
  active?: boolean;
}

export interface MatchHudState {
  phase: MatchPhase;
  matchKind?: MatchKind;
  half?: 1 | 2;
  isExtraTime?: boolean;
  matchPeriodLabel?: string;
  elapsedSeconds: number;
  matchMinute: number;
  homeScore: number;
  awayScore: number;
  shotCharge: number;
  stamina: number;
  hasBall: boolean;
  activePlayerName: string;
  activePlayerNumber: string;
  activePlayerRole: string;
  lastScorerSide: 'home' | 'away' | null;
  goalBannerText: string | null;
  goalScorerName?: string | null;
  goalScorerNumber?: string | null;
  goalMinute?: number;
  commentary?: string | null;
  activeFoul?: FoulEventInfo | null;
  setPieceType?: 'free_kick' | 'penalty' | 'offside_fk' | 'corner' | 'throw_in' | 'goal_kick' | null;
  setPieceSide?: 'home' | 'away' | null;
  injuryAlert?: { playerName: string; side: 'home' | 'away'; severity: 'knock' | 'major' } | null;
  trainingStats?: { goals: number; passes: number; tackles: number; lastShotKmh: number };
  stats: MatchStats;
  radarDots: RadarDot[];
  pvpSide?: 'home' | 'away';
  playerRatings?: PlayerMatchRating[];
  motmName?: string | null;
  activeSlotStaminas?: number[];
  tiebreakerShootout?: {
    active: boolean;
    round: number;
    homeGoals: number;
    awayGoals: number;
    turn: 'home' | 'away';
    resultsHome: ('goal' | 'miss' | 'pending')[];
    resultsAway: ('goal' | 'miss' | 'pending')[];
    statusText: string;
    finished: boolean;
  } | null;
}

export interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  shootPressed: boolean;
  passPressed: boolean;
  throughPressed: boolean;
  tacklePressed: boolean;
  switchPressed: boolean;
  skillPressed?: boolean;
  matchUpPressed?: boolean;
  joyX: number;
  joyY: number;
}

export interface MatchHistoryEntry {
  id: string;
  date: string;
  mode: 'VS AI' | 'PVP' | 'Daily Penalty';
  detail: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: number;
  awayScore: number;
  result: 'WIN' | 'DRAW' | 'LOSS';
  coinsEarned: number;
  xpEarned: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  rewardXp: number;
}

export interface MissionDef {
  id: string;
  title: string;
  description: string;
  target: number;
  rewardCoins: number;
  rewardGems: number;
  rewardXp: number;
}

export interface UserProfile {
  playerId: string;
  username: string;
  dob?: string;
  authProvider?: AuthProvider;
  linkedEmail?: string;
  onboardingComplete?: boolean;
  preferredMatchDuration?: MatchDurationOption;
  level: number;
  xp: number;
  coins: number;
  gems: number;
  gp: number;
  favoriteTeamId: TeamId;
  formation: FormationId;
  managerId: string;
  playstyle: TeamPlaystyleId;
  captainIndex: number;
  homeKitId: string;
  awayKitId: string;
  collectionIds: string[];
  lineupCardIds: string[]; // 11 card IDs mapped to formation slots 0..10
  lastFreeSpinDate: string | null;
  dailyPenaltyDate: string | null;
  dailyPenaltyBestScore: number;
  dailyPenaltyCompleted: boolean;
  unlockedAchievements: string[];
  claimedMissions: string[];
  readNotificationIds: string[];
  matchHistory: MatchHistoryEntry[];
  stats: {
    matchesPlayed: number;
    wins: number;
    draws: number;
    losses: number;
    goalsScored: number;
    packsOpened: number;
    pvpMatches: number;
  };
}

export interface DailyLeaderboardEntry {
  playerId: string;
  username: string;
  score: number;
  goals: number;
  date: string;
}

export interface PenaltyHudState {
  round: number; // 1..5
  goals: number;
  points: number;
  results: ('goal' | 'saved' | 'miss' | 'pending')[];
  statusText: string;
  aimX: number; // -1..1
  aimY: number; // 0..1
  power: number; // 0..1
  isAiming: boolean;
  finished: boolean;
}

export interface PvpRoomInfo {
  code: string;
  hostName: string;
  hostTeamId: TeamId;
  guestName?: string;
  guestTeamId?: TeamId;
  isPrivate?: boolean;
  hostReady?: boolean;
  guestReady?: boolean;
  status: 'waiting' | 'ready' | 'playing';
}

export interface PvpActorSnapshot {
  x: number;
  z: number;
  f: number; // facing
  vx: number;
  vz: number;
  k: number; // kickTimer
  dd: number; // diveDir
  dt: number; // diveTimer
}

export interface PvpMatchSnapshot {
  tick: number;
  elapsed: number;
  phase: 'playing' | 'goal' | 'fulltime';
  homeScore: number;
  awayScore: number;
  activeHomeIdx: number;
  activeAwayIdx: number;
  ball: { x: number; y: number; z: number; vx: number; vy: number; vz: number };
  home: PvpActorSnapshot[];
  away: PvpActorSnapshot[];
  lastScorerSide: 'home' | 'away' | null;
  goalBannerText: string | null;
  stats: MatchStats;
}
