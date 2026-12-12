import {
  CameraMode,
  DailyLeaderboardEntry,
  InputState,
  PvpMatchSnapshot,
  PvpRoomInfo,
  TeamId,
  UserProfile,
} from '../types/game';

export type PvpConnectionState =
  | 'disconnected'
  | 'connecting'
  | 'waiting'
  | 'ready'
  | 'playing'
  | 'error';

export interface PvpCallbacks {
  onStatusChange: (state: PvpConnectionState, message?: string) => void;
  onRoomUpdate: (room: PvpRoomInfo, side: 'home' | 'away') => void;
  onMatchStart: (room: PvpRoomInfo) => void;
  onSnapshot: (snapshot: PvpMatchSnapshot) => void;
  onEvent: (event: { event: string; power?: number; side?: 'home' | 'away' }) => void;
  onError: (message: string) => void;
}

export class PvpSocketClient {
  private ws: WebSocket | null = null;
  private side: 'home' | 'away' = 'home';
  private callbacks: PvpCallbacks;

  constructor(callbacks: PvpCallbacks) {
    this.callbacks = callbacks;
  }

  private connect(): Promise<WebSocket> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve(this.ws);
    }
    this.callbacks.onStatusChange('connecting', 'Connecting to AFOOTBALL server...');
    return new Promise((resolve, reject) => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws`;
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => resolve(ws);
      ws.onerror = () => {
        this.callbacks.onStatusChange('error', 'WebSocket connection failed.');
        reject(new Error('WebSocket connection failed'));
      };
      ws.onclose = () => {
        this.ws = null;
        this.callbacks.onStatusChange('disconnected', 'Disconnected from match server.');
      };
      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data as string) as Record<string, unknown>;
          this.handleMessage(msg);
        } catch {
          // ignore malformed packet
        }
      };
    });
  }

  private handleMessage(msg: Record<string, unknown>) {
    const type = msg.type;
    if (type === 'room_created') {
      this.side = 'home';
      const room = msg.room as PvpRoomInfo;
      this.callbacks.onStatusChange('waiting', 'Room created. Waiting for opponent...');
      this.callbacks.onRoomUpdate(room, 'home');
    } else if (type === 'room_ready' || type === 'room_updated') {
      if (msg.side === 'home' || msg.side === 'away') {
        this.side = msg.side;
      }
      const room = msg.room as PvpRoomInfo;
      const statusText =
        room.hostReady && room.guestReady
          ? 'Both players ready! Kick off match.'
          : room.guestName
            ? 'Both players connected. Confirm Ready!'
            : 'Waiting for opponent...';
      this.callbacks.onStatusChange(room.guestName ? 'ready' : 'waiting', statusText);
      this.callbacks.onRoomUpdate(room, this.side);
    } else if (type === 'match_started') {
      const room = msg.room as PvpRoomInfo;
      this.callbacks.onStatusChange('playing', 'Live PVP match in progress');
      this.callbacks.onMatchStart(room);
    } else if (type === 'pvp_state') {
      this.callbacks.onSnapshot(msg.snapshot as PvpMatchSnapshot);
    } else if (type === 'pvp_event') {
      this.callbacks.onEvent(msg as { event: string; power?: number; side?: 'home' | 'away' });
    } else if (type === 'opponent_left') {
      const room = msg.room as PvpRoomInfo | undefined;
      this.callbacks.onStatusChange('waiting', String(msg.message ?? 'Opponent disconnected.'));
      if (room) this.callbacks.onRoomUpdate(room, this.side);
      else this.callbacks.onError(String(msg.message ?? 'Host closed the room.'));
    } else if (type === 'room_error') {
      this.callbacks.onError(String(msg.message ?? 'Room error'));
    }
  }

  public async createRoom(playerId: string, username: string, teamId: TeamId, isPrivate = false) {
    const ws = await this.connect();
    ws.send(JSON.stringify({ type: 'create_room', playerId, username, teamId, isPrivate }));
  }

  public async quickMatch(playerId: string, username: string, teamId: TeamId) {
    const ws = await this.connect();
    ws.send(JSON.stringify({ type: 'quick_match', playerId, username, teamId }));
  }

  public async joinRoom(code: string, playerId: string, username: string, teamId: TeamId) {
    const ws = await this.connect();
    ws.send(JSON.stringify({ type: 'join_room', code, playerId, username, teamId }));
  }

  public setReady(ready: boolean) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'set_ready', ready }));
    }
  }

  public startMatch() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'start_pvp_match' }));
    }
  }

  public sendInput(input: InputState, cameraMode: CameraMode = 'broadcast') {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          type: 'pvp_input',
          input: {
            forward: input.forward,
            backward: input.backward,
            left: input.left,
            right: input.right,
            sprint: input.sprint,
            shoot: input.shootPressed,
            pass: input.passPressed,
            through: input.throughPressed,
            tackle: input.tacklePressed,
            switchPlayer: input.switchPressed,
            joyX: input.joyX,
            joyY: input.joyY,
            cameraMode,
          },
        })
      );
    }
  }

  public leaveRoom() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'leave_room' }));
    }
    this.ws?.close();
    this.ws = null;
  }
}

export async function fetchOpenRooms(): Promise<PvpRoomInfo[]> {
  try {
    const res = await fetch('/api/rooms');
    if (!res.ok) return [];
    const data = (await res.json()) as { rooms?: PvpRoomInfo[] };
    return data.rooms ?? [];
  } catch {
    return [];
  }
}

export async function fetchDailyLeaderboard(): Promise<{ date: string; entries: DailyLeaderboardEntry[] }> {
  try {
    const res = await fetch('/api/leaderboard');
    if (!res.ok) return { date: '', entries: [] };
    return (await res.json()) as { date: string; entries: DailyLeaderboardEntry[] };
  } catch {
    return { date: '', entries: [] };
  }
}

export async function submitDailyScore(payload: {
  playerId: string;
  username: string;
  score: number;
  goals: number;
}): Promise<{ date: string; entries: DailyLeaderboardEntry[] }> {
  const res = await fetch('/api/leaderboard', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return (await res.json()) as { date: string; entries: DailyLeaderboardEntry[] };
}

export async function syncProfileToServer(profile: UserProfile): Promise<void> {
  try {
    await fetch('/api/profile/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId: profile.playerId, profile }),
    });
  } catch {
    // offline fallback already in localStorage
  }
}
