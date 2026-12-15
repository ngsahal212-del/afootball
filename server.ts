import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { WebSocket, WebSocketServer } from 'ws';

const PORT = 3000;
const PITCH_HALF_W = 34;
const PITCH_HALF_L = 52;
const GOAL_HALF_W = 4.6;
const GOAL_HEIGHT = 2.95;
const BALL_RADIUS = 0.24;
const PVP_MATCH_DURATION = 90; // 90s real-time -> 90' match clock

type TeamId = 'real-madrid' | 'barcelona' | 'man-city' | 'arsenal';

interface InputPacket {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  sprint: boolean;
  shoot: boolean;
  pass: boolean;
  through?: boolean;
  tackle?: boolean;
  switchPlayer: boolean;
  joyX: number;
  joyY: number;
  cameraMode?: 'broadcast' | 'action' | 'tactical';
}

interface ServerActor {
  x: number;
  z: number;
  vx: number;
  vz: number;
  facing: number;
  fx: number;
  fz: number;
  isGk: boolean;
  kickTimer: number;
  diveDir: number;
  diveTimer: number;
  tackleCooldown: number;
  aiCooldown: number;
}

interface RoomPlayer {
  ws: WebSocket;
  playerId: string;
  username: string;
  teamId: TeamId;
  ready: boolean;
  input: InputPacket;
  prevShoot: boolean;
  prevPass: boolean;
  prevThrough: boolean;
  prevTackle: boolean;
  prevSwitch: boolean;
  chargeTime: number;
  isCharging: boolean;
  stamina: number;
}

interface PvpRoom {
  code: string;
  isPrivate: boolean;
  status: 'waiting' | 'ready' | 'playing' | 'fulltime';
  host: RoomPlayer;
  guest: RoomPlayer | null;
  tickCount: number;
  elapsed: number;
  phase: 'playing' | 'goal' | 'fulltime';
  goalTimer: number;
  lastScorerSide: 'home' | 'away' | null;
  goalBannerText: string | null;
  homeScore: number;
  awayScore: number;
  activeHomeIdx: number;
  activeAwayIdx: number;
  passLockTimer: number;
  ball: { x: number; y: number; z: number; vx: number; vy: number; vz: number };
  home: ServerActor[];
  away: ServerActor[];
  stats: {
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
  };
  intervalId: NodeJS.Timeout | null;
}

interface LeaderboardEntry {
  playerId: string;
  username: string;
  score: number;
  goals: number;
  date: string;
}

interface StoreShape {
  leaderboard: LeaderboardEntry[];
  profiles: Record<string, unknown>;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const STORE_PATH = path.resolve(DATA_DIR, 'afootball_store.json');

function ensureStoreLoaded(): StoreShape {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
      throw new Error('Invalid store path');
    }
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoreShape>;
      return {
        leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard : [],
        profiles: parsed.profiles && typeof parsed.profiles === 'object' ? parsed.profiles : {},
      };
    }
  } catch {
    // Fallback cleanly
  }
  return { leaderboard: [], profiles: {} };
}

const store: StoreShape = ensureStoreLoaded();

function persistStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) return;
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
  } catch {
    // non-fatal
  }
}

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function defaultInput(): InputPacket {
  return {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    shoot: false,
    pass: false,
    through: false,
    tackle: false,
    switchPlayer: false,
    joyX: 0,
    joyY: 0,
    cameraMode: 'broadcast',
  };
}

const BASE_433_SLOTS: { fx: number; fz: number; isGk: boolean }[] = [
  { fx: 0, fz: 0.03, isGk: true },
  { fx: 0.72, fz: 0.25, isGk: false },
  { fx: 0.28, fz: 0.21, isGk: false },
  { fx: -0.28, fz: 0.21, isGk: false },
  { fx: -0.72, fz: 0.25, isGk: false },
  { fx: 0.44, fz: 0.48, isGk: false },
  { fx: 0, fz: 0.42, isGk: false },
  { fx: -0.44, fz: 0.48, isGk: false },
  { fx: 0.65, fz: 0.78, isGk: false },
  { fx: 0, fz: 0.88, isGk: false },
  { fx: -0.65, fz: 0.78, isGk: false },
];

function createFormationActors(side: 'home' | 'away'): ServerActor[] {
  return BASE_433_SLOTS.map((slot, idx) => {
    const z =
      side === 'home'
        ? PITCH_HALF_L - 1.5 - slot.fz * (PITCH_HALF_L - 3.5)
        : -PITCH_HALF_L + 1.5 + slot.fz * (PITCH_HALF_L - 3.5);
    const x =
      side === 'home'
        ? slot.fx * (PITCH_HALF_W - 4.5)
        : -slot.fx * (PITCH_HALF_W - 4.5);
    return {
      x: idx === 9 ? (side === 'home' ? 0 : 0) : x,
      z: idx === 9 ? (side === 'home' ? 2.6 : -2.6) : z,
      vx: 0,
      vz: 0,
      facing: side === 'home' ? Math.PI : 0,
      fx: slot.fx,
      fz: slot.fz,
      isGk: slot.isGk,
      kickTimer: 0,
      diveDir: 0,
      diveTimer: 0,
      tackleCooldown: 0,
      aiCooldown: 0,
    };
  });
}

function resetRoomKickoff(room: PvpRoom) {
  room.ball = { x: 0, y: BALL_RADIUS, z: 0, vx: 0, vy: 0, vz: 0 };
  room.home = createFormationActors('home');
  room.away = createFormationActors('away');
  room.activeHomeIdx = 9;
  room.activeAwayIdx = 9;
  room.passLockTimer = 0;
}

const VALID_TEAMS = new Set<string>(['real-madrid', 'barcelona', 'man-city', 'arsenal']);
function sanitizeTeam(t: unknown): TeamId {
  if (typeof t === 'string' && VALID_TEAMS.has(t)) return t as TeamId;
  return 'real-madrid';
}

function sanitizeName(n: unknown, fallback = 'Player'): string {
  if (typeof n !== 'string') return fallback;
  const clean = n.replace(/[^\w\s-]/g, '').trim().slice(0, 18);
  return clean || fallback;
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

const rooms = new Map<string, PvpRoom>();

function sendWs(ws: WebSocket | null | undefined, payload: unknown) {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  ws.send(JSON.stringify(payload));
}

function broadcastRoom(room: PvpRoom, payload: unknown) {
  sendWs(room.host.ws, payload);
  if (room.guest) sendWs(room.guest.ws, payload);
}

function roomSummary(room: PvpRoom) {
  return {
    code: room.code,
    isPrivate: room.isPrivate,
    status: room.status,
    hostName: room.host.username,
    hostTeamId: room.host.teamId,
    hostReady: room.host.ready,
    guestName: room.guest?.username,
    guestTeamId: room.guest?.teamId,
    guestReady: room.guest?.ready ?? false,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function startPvpSimulation(room: PvpRoom) {
  if (room.intervalId) clearInterval(room.intervalId);
  room.status = 'playing';
  room.phase = 'playing';
  room.elapsed = 0;
  room.homeScore = 0;
  room.awayScore = 0;
  room.lastScorerSide = null;
  room.goalBannerText = null;
  room.stats = {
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
  };
  resetRoomKickoff(room);

  broadcastRoom(room, { type: 'match_started', room: roomSummary(room) });

  const dt = 0.05; // 20 Hz server authoritative tick

  room.intervalId = setInterval(() => {
    room.tickCount += 1;

    if (room.phase === 'goal') {
      room.goalTimer -= dt;
      room.ball.x += room.ball.vx * dt;
      room.ball.y = Math.max(BALL_RADIUS, room.ball.y + room.ball.vy * dt);
      room.ball.z += room.ball.vz * dt;
      room.ball.vx *= 0.85;
      room.ball.vz *= 0.85;
      if (room.goalTimer <= 0) {
        room.phase = 'playing';
        room.goalBannerText = null;
        resetRoomKickoff(room);
        broadcastRoom(room, { type: 'pvp_event', event: 'whistle' });
      }
      broadcastSnapshot(room);
      return;
    }

    if (room.phase === 'fulltime') {
      return;
    }

    room.elapsed += dt;
    if (room.elapsed >= PVP_MATCH_DURATION) {
      room.elapsed = PVP_MATCH_DURATION;
      room.phase = 'fulltime';
      room.status = 'fulltime';
      if (room.intervalId) {
        clearInterval(room.intervalId);
        room.intervalId = null;
      }
      broadcastRoom(room, { type: 'pvp_event', event: 'whistle_long' });
      broadcastSnapshot(room);
      return;
    }

    if (room.passLockTimer > 0) room.passLockTimer = Math.max(0, room.passLockTimer - dt);

    // Process Host (Home, attacks -Z) & Guest (Away, attacks +Z) inputs
    processControlledPlayer(room, 'home', dt);
    processControlledPlayer(room, 'away', dt);

    // Ball possession check
    const homeActive = room.home[room.activeHomeIdx];
    const awayActive = room.away[room.activeAwayIdx];
    const dHome = Math.hypot(room.ball.x - homeActive.x, room.ball.z - homeActive.z);
    const dAway = Math.hypot(room.ball.x - awayActive.x, room.ball.z - awayActive.z);

    let ownerSide: 'home' | 'away' | null = null;
    if (room.passLockTimer <= 0 && room.ball.y < 1.15) {
      if (dHome < 1.25 && dHome <= dAway) {
        ownerSide = 'home';
        room.stats.homePossessionSeconds += dt;
        const fx = homeActive.x + Math.sin(homeActive.facing) * 0.82;
        const fz = homeActive.z + Math.cos(homeActive.facing) * 0.82;
        room.ball.x = lerp(room.ball.x, fx, 0.58);
        room.ball.z = lerp(room.ball.z, fz, 0.58);
        room.ball.vx = homeActive.vx * 1.04;
        room.ball.vz = homeActive.vz * 1.04;
      } else if (dAway < 1.25) {
        ownerSide = 'away';
        room.stats.awayPossessionSeconds += dt;
        const fx = awayActive.x + Math.sin(awayActive.facing) * 0.82;
        const fz = awayActive.z + Math.cos(awayActive.facing) * 0.82;
        room.ball.x = lerp(room.ball.x, fx, 0.58);
        room.ball.z = lerp(room.ball.z, fz, 0.58);
        room.ball.vx = awayActive.vx * 1.04;
        room.ball.vz = awayActive.vz * 1.04;
      }
    }

    // Update non-controlled teammates & goalkeepers
    updatePvpSupportAI(room, 'home', ownerSide === 'home', dt);
    updatePvpSupportAI(room, 'away', ownerSide === 'away', dt);
    updatePvpGoalie(room, room.home[0], PITCH_HALF_L - 1.2, -1, dt);
    updatePvpGoalie(room, room.away[0], -PITCH_HALF_L + 1.2, 1, dt);

    // Integrate positions
    const all = [...room.home, ...room.away];
    for (const a of all) {
      if (a.kickTimer > 0) a.kickTimer = Math.max(0, a.kickTimer - dt);
      if (a.tackleCooldown > 0) a.tackleCooldown = Math.max(0, a.tackleCooldown - dt);
      a.x = clamp(a.x + a.vx * dt, -PITCH_HALF_W - 1.5, PITCH_HALF_W + 1.5);
      a.z = clamp(a.z + a.vz * dt, -PITCH_HALF_L - 1.5, PITCH_HALF_L + 1.5);
    }

    // Separation collisions
    const minD = 0.86;
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const dx = all[j].x - all[i].x;
        const dz = all[j].z - all[i].z;
        const dSq = dx * dx + dz * dz;
        if (dSq < minD * minD && dSq > 0.0001) {
          const d = Math.sqrt(dSq);
          const ov = (minD - d) * 0.5;
          all[i].x -= (dx / d) * ov;
          all[i].z -= (dz / d) * ov;
          all[j].x += (dx / d) * ov;
          all[j].z += (dz / d) * ov;
        }
      }
    }

    // Ball Physics
    if (room.ball.y > BALL_RADIUS || room.ball.vy > 0) {
      room.ball.vy -= 19.6 * dt;
    }
    room.ball.x += room.ball.vx * dt;
    room.ball.y += room.ball.vy * dt;
    room.ball.z += room.ball.vz * dt;

    if (room.ball.y <= BALL_RADIUS) {
      room.ball.y = BALL_RADIUS;
      room.ball.vy = room.ball.vy < -2.2 ? -room.ball.vy * 0.54 : 0;
      const drag = Math.exp(-1.45 * dt);
      room.ball.vx *= drag;
      room.ball.vz *= drag;
    } else {
      const airDrag = Math.exp(-0.26 * dt);
      room.ball.vx *= airDrag;
      room.ball.vz *= airDrag;
    }

    // Goalposts
    collidePvpGoalPosts(room, -PITCH_HALF_L);
    collidePvpGoalPosts(room, PITCH_HALF_L);

    // Goal Detection
    if (
      room.ball.z < -PITCH_HALF_L - 0.18 &&
      Math.abs(room.ball.x) < GOAL_HALF_W - 0.12 &&
      room.ball.y < GOAL_HEIGHT - 0.1
    ) {
      room.homeScore += 1;
      room.stats.homeGoals += 1;
      room.phase = 'goal';
      room.goalTimer = 2.6;
      room.lastScorerSide = 'home';
      room.goalBannerText = `${room.host.username.toUpperCase()} SCORES!`;
      room.ball.vx *= 0.25;
      room.ball.vz *= 0.25;
      broadcastRoom(room, { type: 'pvp_event', event: 'goal', side: 'home' });
    } else if (
      room.ball.z > PITCH_HALF_L + 0.18 &&
      Math.abs(room.ball.x) < GOAL_HALF_W - 0.12 &&
      room.ball.y < GOAL_HEIGHT - 0.1
    ) {
      room.awayScore += 1;
      room.stats.awayGoals += 1;
      room.phase = 'goal';
      room.goalTimer = 2.6;
      room.lastScorerSide = 'away';
      room.goalBannerText = `${room.guest?.username.toUpperCase() ?? 'AWAY'} SCORES!`;
      room.ball.vx *= 0.25;
      room.ball.vz *= 0.25;
      broadcastRoom(room, { type: 'pvp_event', event: 'goal', side: 'away' });
    } else {
      if (Math.abs(room.ball.x) > PITCH_HALF_W + 0.8) {
        room.ball.x = Math.sign(room.ball.x) * (PITCH_HALF_W + 0.8);
        room.ball.vx = -room.ball.vx * 0.65;
      }
      if (Math.abs(room.ball.z) > PITCH_HALF_L + 0.8 && Math.abs(room.ball.x) >= GOAL_HALF_W) {
        room.ball.z = Math.sign(room.ball.z) * (PITCH_HALF_L + 0.8);
        room.ball.vz = -room.ball.vz * 0.65;
      }
    }

    broadcastSnapshot(room);
  }, 50);
}

function processControlledPlayer(room: PvpRoom, side: 'home' | 'away', dt: number) {
  const player = side === 'home' ? room.host : room.guest;
  if (!player) return;

  const actors = side === 'home' ? room.home : room.away;
  let activeIdx = side === 'home' ? room.activeHomeIdx : room.activeAwayIdx;
  const active = actors[activeIdx];
  const inp = player.input;

  // Switch Player
  if (inp.switchPlayer && !player.prevSwitch) {
    let best = activeIdx;
    let bestD = Infinity;
    for (let i = 1; i < actors.length; i++) {
      const d = Math.hypot(actors[i].x - room.ball.x, actors[i].z - room.ball.z);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    activeIdx = best;
    if (side === 'home') room.activeHomeIdx = best;
    else room.activeAwayIdx = best;
  }
  player.prevSwitch = inp.switchPlayer;

  // Pass
  if (inp.pass && !player.prevPass) {
    const dist = Math.hypot(room.ball.x - active.x, room.ball.z - active.z);
    if (dist <= 2.35 && room.ball.y < 1.55) {
      active.kickTimer = 0.28;
      const fx = Math.sin(active.facing);
      const fz = Math.cos(active.facing);
      let bestTargetIdx = -1;
      let bestScore = -Infinity;
      for (let i = 1; i < actors.length; i++) {
        if (i === activeIdx) continue;
        const m = actors[i];
        const dx = m.x - active.x;
        const dz = m.z - active.z;
        const d = Math.hypot(dx, dz);
        if (d < 2 || d > 55) continue;
        const dot = (dx / d) * fx + (dz / d) * fz;
        const score = dot * 2.2 - d * 0.028;
        if (score > bestScore) {
          bestScore = score;
          bestTargetIdx = i;
        }
      }
      if (bestTargetIdx >= 0) {
        const mate = actors[bestTargetIdx];
        const tx = mate.x - room.ball.x;
        const tz = mate.z - room.ball.z;
        const len = Math.hypot(tx, tz) || 1;
        const spd = clamp(len * 1.15 + 9, 14, 27);
        room.ball.vx = (tx / len) * spd;
        room.ball.vy = 1.4;
        room.ball.vz = (tz / len) * spd;
        room.passLockTimer = 0.28;
        if (side === 'home') {
          room.activeHomeIdx = bestTargetIdx;
          room.stats.homePasses += 1;
        } else {
          room.activeAwayIdx = bestTargetIdx;
          room.stats.awayPasses += 1;
        }
        broadcastRoom(room, { type: 'pvp_event', event: 'kick', power: 0.48 });
      }
    }
  }
  player.prevPass = inp.pass;

  // Through Pass
  if (inp.through && !player.prevThrough) {
    const dist = Math.hypot(room.ball.x - active.x, room.ball.z - active.z);
    if (dist <= 2.4 && room.ball.y < 1.65) {
      active.kickTimer = 0.28;
      const fx = Math.sin(active.facing);
      const fz = Math.cos(active.facing);
      const attackDir = side === 'home' ? -1 : 1;
      let bestTargetIdx = -1;
      let bestScore = -Infinity;
      for (let i = 1; i < actors.length; i++) {
        if (i === activeIdx) continue;
        const m = actors[i];
        const dx = m.x - active.x;
        const dz = m.z - active.z;
        const d = Math.hypot(dx, dz);
        if (d < 3 || d > 58) continue;
        const dot = (dx / d) * fx + (dz / d) * fz;
        const forwardGain = (m.z - active.z) * attackDir * 0.08;
        const score = dot * 2.0 + forwardGain - d * 0.02;
        if (score > bestScore) {
          bestScore = score;
          bestTargetIdx = i;
        }
      }
      if (bestTargetIdx >= 0) {
        const mate = actors[bestTargetIdx];
        const leadX = mate.x + mate.vx * 0.45;
        const leadZ = clamp(mate.z + attackDir * 6.5 + mate.vz * 0.45, -PITCH_HALF_L + 3, PITCH_HALF_L - 3);
        const tx = leadX - room.ball.x;
        const tz = leadZ - room.ball.z;
        const len = Math.hypot(tx, tz) || 1;
        const spd = clamp(len * 1.12 + 12, 18, 31);
        room.ball.vx = (tx / len) * spd;
        room.ball.vy = 2.0;
        room.ball.vz = (tz / len) * spd;
        room.passLockTimer = 0.28;
        if (side === 'home') {
          room.activeHomeIdx = bestTargetIdx;
          room.stats.homePasses += 1;
        } else {
          room.activeAwayIdx = bestTargetIdx;
          room.stats.awayPasses += 1;
        }
        broadcastRoom(room, { type: 'pvp_event', event: 'kick', power: 0.62 });
      }
    }
  }
  player.prevThrough = Boolean(inp.through);

  // Tackle Lunge
  if (inp.tackle && !player.prevTackle && active.tackleCooldown <= 0) {
    active.tackleCooldown = 0.85;
    active.kickTimer = 0.25;
    const fx = Math.sin(active.facing);
    const fz = Math.cos(active.facing);
    active.vx += fx * 5.2;
    active.vz += fz * 5.2;
    const distBall = Math.hypot(room.ball.x - active.x, room.ball.z - active.z);
    if (distBall <= 1.95 && room.ball.y < 1.35) {
      room.ball.vx = fx * 12.5;
      room.ball.vy = 1.2;
      room.ball.vz = fz * 12.5;
      room.passLockTimer = 0.2;
      broadcastRoom(room, { type: 'pvp_event', event: 'kick', power: 0.42 });
    }
  }
  player.prevTackle = Boolean(inp.tackle);

  // Shoot charge & release
  if (inp.shoot && !player.prevShoot) {
    player.isCharging = true;
    player.chargeTime = 0;
  }
  if (player.isCharging) {
    player.chargeTime = Math.min(0.45, player.chargeTime + dt);
    if (!inp.shoot || player.chargeTime >= 0.45) {
      player.isCharging = false;
      const pRatio = clamp(player.chargeTime / 0.42, 0.35, 1.0);
      player.chargeTime = 0;
      active.kickTimer = 0.32;
      const dist = Math.hypot(room.ball.x - active.x, room.ball.z - active.z);
      if (dist <= 2.35 && room.ball.y < 1.65) {
        const dirX = Math.sin(active.facing);
        const dirZ = Math.cos(active.facing);
        const targetGoalZ = side === 'home' ? -PITCH_HALF_L : PITCH_HALF_L;
        let aimX = dirX;
        let aimZ = dirZ;
        const facingGoal = side === 'home' ? dirZ < -0.15 : dirZ > 0.15;
        if (facingGoal) {
          const toGoalX = clamp(active.x * -0.15 + dirX * 2.5, -GOAL_HALF_W * 0.78, GOAL_HALF_W * 0.78);
          const gx = toGoalX - room.ball.x;
          const gz = targetGoalZ - room.ball.z;
          const gl = Math.hypot(gx, gz) || 1;
          aimX = lerp(dirX, gx / gl, 0.45);
          aimZ = lerp(dirZ, gz / gl, 0.45);
          const norm = Math.hypot(aimX, aimZ) || 1;
          aimX /= norm;
          aimZ /= norm;
        }
        const spd = 23 + pRatio * 17;
        room.ball.vx = aimX * spd;
        room.ball.vy = 2.8 + pRatio * 5.8;
        room.ball.vz = aimZ * spd;
        room.passLockTimer = 0.25;
        if (side === 'home') room.stats.homeShots += 1;
        else room.stats.awayShots += 1;
        broadcastRoom(room, { type: 'pvp_event', event: 'kick', power: pRatio });
      }
    }
  }
  player.prevShoot = inp.shoot;

  // Movement (Broadcast rotates input to pitch coords; Away rotates 180 deg so W moves toward +Z Home goal)
  let mx = clamp(inp.joyX || 0, -1, 1);
  let mz = clamp(-(inp.joyY || 0), -1, 1);
  if (inp.left) mx -= 1;
  if (inp.right) mx += 1;
  if (inp.forward) mz -= 1;
  if (inp.backward) mz += 1;

  if (inp.cameraMode === 'broadcast') {
    const bx = mz;
    const bz = -mx;
    mx = bx;
    mz = bz;
  }

  if (side === 'away') {
    mx = -mx;
    mz = -mz;
  }

  const mag = Math.hypot(mx, mz);
  if (mag > 1) {
    mx /= mag;
    mz /= mag;
  }

  const moving = mag > 0.08;
  const sprinting = inp.sprint && moving && player.stamina > 0.05;
  player.stamina = sprinting
    ? Math.max(0, player.stamina - dt * 0.3)
    : Math.min(1, player.stamina + dt * 0.22);

  const maxSpd = sprinting ? 13.8 : 9.8;
  if (moving) {
    active.vx = lerp(active.vx, mx * maxSpd, 0.42);
    active.vz = lerp(active.vz, mz * maxSpd, 0.42);
    active.facing = Math.atan2(mx, mz);
  } else {
    active.vx = lerp(active.vx, 0, 0.38);
    active.vz = lerp(active.vz, 0, 0.38);
  }
}

function updatePvpSupportAI(
  room: PvpRoom,
  side: 'home' | 'away',
  teamHasBall: boolean,
  _dt: number
) {
  const actors = side === 'home' ? room.home : room.away;
  const activeIdx = side === 'home' ? room.activeHomeIdx : room.activeAwayIdx;
  const shiftZ = clamp(room.ball.z * 0.45, -22, 22);
  const shiftX = clamp(room.ball.x * 0.25, -8, 8);

  for (let i = 1; i < actors.length; i++) {
    if (i === activeIdx) continue;
    const a = actors[i];
    const distBall = Math.hypot(room.ball.x - a.x, room.ball.z - a.z);

    if (!teamHasBall && room.passLockTimer <= 0 && distBall < 1.05 && room.ball.y < 1.1) {
      if (side === 'home') room.activeHomeIdx = i;
      else room.activeAwayIdx = i;
      continue;
    }

    const baseZ =
      side === 'home'
        ? PITCH_HALF_L - 1.5 - a.fz * (PITCH_HALF_L - 3.5)
        : -PITCH_HALF_L + 1.5 + a.fz * (PITCH_HALF_L - 3.5);
    const baseX =
      side === 'home'
        ? a.fx * (PITCH_HALF_W - 4.5)
        : -a.fx * (PITCH_HALF_W - 4.5);

    const tx = clamp(baseX + shiftX, -PITCH_HALF_W + 2, PITCH_HALF_W - 2);
    const tz = clamp(baseZ + shiftZ, -PITCH_HALF_L + 3, PITCH_HALF_L - 3);
    const dx = tx - a.x;
    const dz = tz - a.z;
    const dist = Math.hypot(dx, dz);

    if (dist > 0.7) {
      const spd = Math.min(7.5, dist * 3);
      a.vx = lerp(a.vx, (dx / dist) * spd, 0.25);
      a.vz = lerp(a.vz, (dz / dist) * spd, 0.25);
      a.facing = Math.atan2(dx, dz);
    } else {
      a.vx *= 0.7;
      a.vz *= 0.7;
      a.facing = Math.atan2(room.ball.x - a.x, room.ball.z - a.z);
    }
  }
}

function updatePvpGoalie(
  room: PvpRoom,
  gk: ServerActor,
  homeZ: number,
  lookDirZ: 1 | -1,
  dt: number
) {
  if (gk.diveTimer > 0) {
    gk.diveTimer = Math.max(0, gk.diveTimer - dt);
    if (gk.diveTimer === 0) gk.diveDir = 0;
  }

  let targetX = clamp(room.ball.x * 0.78, -GOAL_HALF_W + 0.65, GOAL_HALF_W - 0.65);
  const incoming = lookDirZ === 1 ? room.ball.vz < -6 : room.ball.vz > 6;
  if (incoming && Math.abs(room.ball.z - homeZ) < 28) {
    const t = (homeZ - room.ball.z) / room.ball.vz;
    if (t > 0 && t < 1.2) {
      const predX = clamp(room.ball.x + room.ball.vx * t, -GOAL_HALF_W + 0.5, GOAL_HALF_W - 0.5);
      targetX = predX;
      if (Math.abs(predX - gk.x) > 1.1 && gk.diveTimer <= 0 && t < 0.45) {
        gk.diveDir = Math.sign(predX - gk.x);
        gk.diveTimer = 0.55;
      }
    }
  }

  gk.vx = clamp((targetX - gk.x) * 6.8, -8.8, 8.8);
  gk.vz = 0;
  gk.x += gk.vx * dt;
  gk.z = homeZ;
  gk.facing = lookDirZ === 1 ? 0 : Math.PI;

  const reachX = gk.diveTimer > 0 ? 1.48 : 0.88;
  if (
    Math.abs(room.ball.x - gk.x) < reachX &&
    Math.abs(room.ball.z - gk.z) < 0.9 &&
    room.ball.y < 2.3
  ) {
    const toward = lookDirZ === 1 ? room.ball.vz < -1.5 : room.ball.vz > 1.5;
    if (toward || Math.abs(room.ball.z - gk.z) < 0.65) {
      const s = room.ball.x >= gk.x ? 1 : -1;
      room.ball.vx = s * (6.5 + Math.random() * 5);
      room.ball.vy = 3.5 + Math.random() * 2;
      room.ball.vz = lookDirZ * (14.5 + Math.random() * 5);
      room.ball.z = homeZ + lookDirZ * 0.95;
      room.passLockTimer = 0.25;
      broadcastRoom(room, { type: 'pvp_event', event: 'save' });
    }
  }
}

function collidePvpGoalPosts(room: PvpRoom, goalZ: number) {
  const postRadius = 0.1 + BALL_RADIUS;
  for (const px of [-GOAL_HALF_W, GOAL_HALF_W]) {
    if (room.ball.y < GOAL_HEIGHT + BALL_RADIUS) {
      const dx = room.ball.x - px;
      const dz = room.ball.z - goalZ;
      const d = Math.hypot(dx, dz);
      if (d < postRadius && d > 0.0001) {
        const nx = dx / d;
        const nz = dz / d;
        room.ball.x = px + nx * postRadius;
        room.ball.z = goalZ + nz * postRadius;
        const dot = room.ball.vx * nx + room.ball.vz * nz;
        if (dot < 0) {
          room.ball.vx -= 1.75 * dot * nx;
          room.ball.vz -= 1.75 * dot * nz;
          broadcastRoom(room, { type: 'pvp_event', event: 'post' });
        }
      }
    }
  }
}

function broadcastSnapshot(room: PvpRoom) {
  const snapshot = {
    tick: room.tickCount,
    elapsed: room.elapsed,
    phase: room.phase,
    homeScore: room.homeScore,
    awayScore: room.awayScore,
    activeHomeIdx: room.activeHomeIdx,
    activeAwayIdx: room.activeAwayIdx,
    ball: room.ball,
    home: room.home.map((a) => ({
      x: Math.round(a.x * 100) / 100,
      z: Math.round(a.z * 100) / 100,
      f: Math.round(a.facing * 100) / 100,
      vx: Math.round(a.vx * 10) / 10,
      vz: Math.round(a.vz * 10) / 10,
      k: Math.round(a.kickTimer * 100) / 100,
      dd: a.diveDir,
      dt: Math.round(a.diveTimer * 100) / 100,
    })),
    away: room.away.map((a) => ({
      x: Math.round(a.x * 100) / 100,
      z: Math.round(a.z * 100) / 100,
      f: Math.round(a.facing * 100) / 100,
      vx: Math.round(a.vx * 10) / 10,
      vz: Math.round(a.vz * 10) / 10,
      k: Math.round(a.kickTimer * 100) / 100,
      dd: a.diveDir,
      dt: Math.round(a.diveTimer * 100) / 100,
    })),
    lastScorerSide: room.lastScorerSide,
    goalBannerText: room.goalBannerText,
    stats: room.stats,
  };
  broadcastRoom(room, { type: 'pvp_state', snapshot });
}

async function bootstrap() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // REST API Endpoints
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: Date.now() });
  });

  app.get('/api/rooms', (_req, res) => {
    const open = Array.from(rooms.values())
      .filter((r) => r.status === 'waiting' && !r.isPrivate)
      .map(roomSummary);
    res.json({ rooms: open });
  });

  app.get('/api/leaderboard', (_req, res) => {
    const today = getTodayKey();
    const daily = store.leaderboard
      .filter((e) => e.date === today)
      .sort((a, b) => b.score - a.score || b.goals - a.goals)
      .slice(0, 15);
    res.json({ date: today, entries: daily });
  });

  app.post('/api/leaderboard', (req, res) => {
    const body = req.body as { playerId?: unknown; username?: unknown; score?: unknown; goals?: unknown };
    const playerId = typeof body.playerId === 'string' ? body.playerId.slice(0, 48) : '';
    const username = sanitizeName(body.username, 'Manager');
    const score = typeof body.score === 'number' && Number.isFinite(body.score) ? clamp(Math.round(body.score), 0, 5000) : 0;
    const goals = typeof body.goals === 'number' && Number.isFinite(body.goals) ? clamp(Math.round(body.goals), 0, 5) : 0;
    if (!playerId) {
      res.status(400).json({ error: 'Missing playerId' });
      return;
    }

    const today = getTodayKey();
    const existing = store.leaderboard.find((e) => e.playerId === playerId && e.date === today);
    if (existing) {
      existing.username = username;
      if (score > existing.score) {
        existing.score = score;
        existing.goals = goals;
      }
    } else {
      store.leaderboard.push({ playerId, username, score, goals, date: today });
    }
    // Keep leaderboard pruned to recent entries
    store.leaderboard = store.leaderboard.filter((e) => e.date >= today).slice(-200);
    persistStore();

    const daily = store.leaderboard
      .filter((e) => e.date === today)
      .sort((a, b) => b.score - a.score || b.goals - a.goals)
      .slice(0, 15);
    res.json({ date: today, entries: daily });
  });

  app.get('/api/profile/:playerId', (req, res) => {
    const id = req.params.playerId.replace(/[^\w-]/g, '').slice(0, 48);
    const saved = store.profiles[id] ?? null;
    res.json({ profile: saved });
  });

  app.post('/api/profile/recover', (req, res) => {
    const body = req.body as { query?: unknown };
    const raw = typeof body.query === 'string' ? body.query.trim() : '';
    if (!raw) {
      res.status(400).json({ ok: false, error: 'Missing Player ID or email.' });
      return;
    }
    const cleanId = raw.replace(/[^\w-]/g, '').slice(0, 48);
    if (store.profiles[cleanId]) {
      res.json({ ok: true, profile: store.profiles[cleanId] });
      return;
    }
    const lowerEmail = raw.toLowerCase();
    const matched = Object.values(store.profiles).find((entry) => {
      if (!entry || typeof entry !== 'object') return false;
      const rec = entry as { linkedEmail?: unknown; playerId?: unknown };
      const pId = typeof rec.playerId === 'string' ? rec.playerId.toLowerCase() : '';
      const mail = typeof rec.linkedEmail === 'string' ? rec.linkedEmail.toLowerCase() : '';
      return pId === lowerEmail || (mail.length > 0 && mail === lowerEmail);
    });
    if (matched) {
      res.json({ ok: true, profile: matched });
      return;
    }
    res.status(404).json({ ok: false, error: 'No saved club found for that Player ID or email.' });
  });

  app.post('/api/profile/sync', (req, res) => {
    const body = req.body as { playerId?: unknown; profile?: unknown };
    const id = typeof body.playerId === 'string' ? body.playerId.replace(/[^\w-]/g, '').slice(0, 48) : '';
    if (!id || !body.profile || typeof body.profile !== 'object') {
      res.status(400).json({ error: 'Invalid profile payload' });
      return;
    }
    store.profiles[id] = body.profile;
    persistStore();
    res.json({ ok: true });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    let attachedRoomCode: string | null = null;

    const cleanupPlayer = () => {
      if (!attachedRoomCode) return;
      const room = rooms.get(attachedRoomCode);
      if (!room) return;
      if (room.host.ws === ws) {
        if (room.intervalId) clearInterval(room.intervalId);
        if (room.guest) {
          sendWs(room.guest.ws, { type: 'opponent_left', message: 'Host left the room.' });
        }
        rooms.delete(attachedRoomCode);
      } else if (room.guest && room.guest.ws === ws) {
        if (room.intervalId) {
          clearInterval(room.intervalId);
          room.intervalId = null;
        }
        room.guest = null;
        room.status = 'waiting';
        sendWs(room.host.ws, {
          type: 'opponent_left',
          message: 'Opponent disconnected. Waiting for a player...',
          room: roomSummary(room),
        });
      }
      attachedRoomCode = null;
    };

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw)) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = msg.type;

      if (type === 'create_room') {
        cleanupPlayer();
        let code = generateRoomCode();
        while (rooms.has(code)) code = generateRoomCode();

        const host: RoomPlayer = {
          ws,
          playerId: typeof msg.playerId === 'string' ? msg.playerId.slice(0, 48) : code,
          username: sanitizeName(msg.username, 'Host'),
          teamId: sanitizeTeam(msg.teamId),
          ready: false,
          input: defaultInput(),
          prevShoot: false,
          prevPass: false,
          prevThrough: false,
          prevTackle: false,
          prevSwitch: false,
          chargeTime: 0,
          isCharging: false,
          stamina: 1,
        };

        const room: PvpRoom = {
          code,
          isPrivate: Boolean(msg.isPrivate),
          status: 'waiting',
          host,
          guest: null,
          tickCount: 0,
          elapsed: 0,
          phase: 'playing',
          goalTimer: 0,
          lastScorerSide: null,
          goalBannerText: null,
          homeScore: 0,
          awayScore: 0,
          activeHomeIdx: 9,
          activeAwayIdx: 9,
          passLockTimer: 0,
          ball: { x: 0, y: BALL_RADIUS, z: 0, vx: 0, vy: 0, vz: 0 },
          home: createFormationActors('home'),
          away: createFormationActors('away'),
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
          },
          intervalId: null,
        };

        rooms.set(code, room);
        attachedRoomCode = code;
        sendWs(ws, { type: 'room_created', side: 'home', room: roomSummary(room) });
        return;
      }

      if (type === 'quick_match') {
        cleanupPlayer();
        const playerId = typeof msg.playerId === 'string' ? msg.playerId.slice(0, 48) : 'player';
        const openRoom = Array.from(rooms.values()).find(
          (r) => !r.isPrivate && r.status === 'waiting' && !r.guest && r.host.ws !== ws
        );

        if (openRoom) {
          const guest: RoomPlayer = {
            ws,
            playerId,
            username: sanitizeName(msg.username, 'Challenger'),
            teamId: sanitizeTeam(msg.teamId),
            ready: false,
            input: defaultInput(),
            prevShoot: false,
            prevPass: false,
            prevThrough: false,
            prevTackle: false,
            prevSwitch: false,
            chargeTime: 0,
            isCharging: false,
            stamina: 1,
          };
          openRoom.guest = guest;
          openRoom.host.ready = false;
          openRoom.status = 'ready';
          attachedRoomCode = openRoom.code;
          sendWs(openRoom.host.ws, { type: 'room_ready', side: 'home', room: roomSummary(openRoom) });
          sendWs(guest.ws, { type: 'room_ready', side: 'away', room: roomSummary(openRoom) });
          return;
        }

        let code = generateRoomCode();
        while (rooms.has(code)) code = generateRoomCode();
        const host: RoomPlayer = {
          ws,
          playerId,
          username: sanitizeName(msg.username, 'Host'),
          teamId: sanitizeTeam(msg.teamId),
          ready: false,
          input: defaultInput(),
          prevShoot: false,
          prevPass: false,
          prevThrough: false,
          prevTackle: false,
          prevSwitch: false,
          chargeTime: 0,
          isCharging: false,
          stamina: 1,
        };
        const room: PvpRoom = {
          code,
          isPrivate: false,
          status: 'waiting',
          host,
          guest: null,
          tickCount: 0,
          elapsed: 0,
          phase: 'playing',
          goalTimer: 0,
          lastScorerSide: null,
          goalBannerText: null,
          homeScore: 0,
          awayScore: 0,
          activeHomeIdx: 9,
          activeAwayIdx: 9,
          passLockTimer: 0,
          ball: { x: 0, y: BALL_RADIUS, z: 0, vx: 0, vy: 0, vz: 0 },
          home: createFormationActors('home'),
          away: createFormationActors('away'),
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
          },
          intervalId: null,
        };
        rooms.set(code, room);
        attachedRoomCode = code;
        sendWs(ws, { type: 'room_created', side: 'home', room: roomSummary(room) });
        return;
      }

      if (type === 'join_room') {
        const code = typeof msg.code === 'string' ? msg.code.trim().toUpperCase().slice(0, 8) : '';
        const room = rooms.get(code);
        if (!room) {
          sendWs(ws, { type: 'room_error', message: `Room "${code}" not found.` });
          return;
        }
        if (room.guest && room.guest.ws !== ws) {
          sendWs(ws, { type: 'room_error', message: 'Room is already full (2/2 players).' });
          return;
        }
        cleanupPlayer();
        const guest: RoomPlayer = {
          ws,
          playerId: typeof msg.playerId === 'string' ? msg.playerId.slice(0, 48) : 'guest',
          username: sanitizeName(msg.username, 'Challenger'),
          teamId: sanitizeTeam(msg.teamId),
          ready: false,
          input: defaultInput(),
          prevShoot: false,
          prevPass: false,
          prevThrough: false,
          prevTackle: false,
          prevSwitch: false,
          chargeTime: 0,
          isCharging: false,
          stamina: 1,
        };
        room.guest = guest;
        room.host.ready = false;
        room.status = 'ready';
        attachedRoomCode = code;

        sendWs(room.host.ws, { type: 'room_ready', side: 'home', room: roomSummary(room) });
        sendWs(guest.ws, { type: 'room_ready', side: 'away', room: roomSummary(room) });
        return;
      }

      if (type === 'set_ready') {
        if (!attachedRoomCode) return;
        const room = rooms.get(attachedRoomCode);
        if (!room) return;
        const target = room.host.ws === ws ? room.host : room.guest?.ws === ws ? room.guest : null;
        if (!target) return;
        target.ready = Boolean(msg.ready);
        broadcastRoom(room, { type: 'room_updated', room: roomSummary(room) });
        return;
      }

      if (type === 'start_pvp_match') {
        if (!attachedRoomCode) return;
        const room = rooms.get(attachedRoomCode);
        if (!room || !room.guest) return;
        if (room.host.ws !== ws && room.status !== 'fulltime') return;
        startPvpSimulation(room);
        return;
      }

      if (type === 'pvp_input') {
        if (!attachedRoomCode) return;
        const room = rooms.get(attachedRoomCode);
        if (!room) return;
        const inp = msg.input as Partial<InputPacket> | undefined;
        if (!inp || typeof inp !== 'object') return;
        const target = room.host.ws === ws ? room.host : room.guest?.ws === ws ? room.guest : null;
        if (!target) return;
        target.input = {
          forward: Boolean(inp.forward),
          backward: Boolean(inp.backward),
          left: Boolean(inp.left),
          right: Boolean(inp.right),
          sprint: Boolean(inp.sprint),
          shoot: Boolean(inp.shoot),
          pass: Boolean(inp.pass),
          through: Boolean(inp.through),
          tackle: Boolean(inp.tackle),
          switchPlayer: Boolean(inp.switchPlayer),
          joyX: typeof inp.joyX === 'number' ? clamp(inp.joyX, -1, 1) : 0,
          joyY: typeof inp.joyY === 'number' ? clamp(inp.joyY, -1, 1) : 0,
          cameraMode:
            inp.cameraMode === 'action' ||
            inp.cameraMode === 'tactical' ||
            inp.cameraMode === 'broadcast'
              ? inp.cameraMode
              : 'broadcast',
        };
        return;
      }

      if (type === 'leave_room') {
        cleanupPlayer();
      }
    });

    ws.on('close', cleanupPlayer);
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`NX SPORTS server listening on http://localhost:${PORT}`);
  });
}

bootstrap();
