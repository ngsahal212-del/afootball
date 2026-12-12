import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from '../audio/soundEngine';
import { FORMATIONS } from '../data/cards';
import {
  AIDifficulty,
  CameraMode,
  CardType,
  FormationId,
  FoulEventInfo,
  FoulType,
  GraphicsQuality,
  InputState,
  MatchDurationOption,
  MatchHudState,
  MatchKind,
  MatchPhase,
  MatchStats,
  PenaltyHudState,
  PlayerCard,
  PlayerMatchRating,
  PvpMatchSnapshot,
  RadarDot,
  SquadPlayer,
  TeamConfig,
  WeatherPreset,
} from '../types/game';
import {
  createPlayerModel,
  createRefereeModel,
  createTeamMaterialSet,
  PlayerRig,
  RefereeRig,
  TeamMaterialSet,
  updatePlayerAnimation,
  updatePlayerBackPrint,
  updateTeamMaterialSet,
} from './playerModel';
import {
  createStadium,
  GOAL_DEPTH,
  GOAL_HALF_W,
  GOAL_HEIGHT,
  PITCH_HALF_L,
  PITCH_HALF_W,
  StadiumRig,
} from './stadium';
import { createContactShadowTexture, createFootballTexture } from './textures';

const BALL_RADIUS = 0.24;
const PENALTY_SPOT_Z = -PITCH_HALF_L + 11; // -41

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _spinAxis = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);

interface ActorPerf {
  goals: number;
  assists: number;
  passes: number;
  tackles: number;
  saves: number;
}

interface ActorState {
  id: number;
  side: 'home' | 'away';
  squadInfo: SquadPlayer;
  rig: PlayerRig;
  pos: THREE.Vector3;
  targetPos: THREE.Vector3;
  vel: THREE.Vector3;
  facing: number;
  kickTimer: number;
  shotStyle: 'normal' | 'power' | 'finesse' | 'volley';
  diveDir: number;
  diveTimer: number;
  tackleTimer: number;
  tackleCooldown: number;
  jumpTimer: number;
  pullingTimer: number;
  fallenTimer: number;
  skillTimer: number;
  skillCooldown: number;
  stamina: number;
  aiActionCooldown: number;
  yellowCards: number;
  sentOff: boolean;
  injuredTimer: number; // >0 = limping knock; Infinity = major injury subbed/sidelined
  animOffset: number;
}

interface ReplayActorPose {
  x: number;
  z: number;
  f: number;
  spd: number;
  kick: number;
  tackle: number;
  fall: number;
  pull: number;
  diveDir: number;
  diveTimer: number;
}

interface ReplayFrame {
  bx: number;
  by: number;
  bz: number;
  rx: number;
  rz: number;
  rf: number;
  actors: ReplayActorPose[];
}

export class FootballEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private maxAnisotropy: number;

  private stadium: StadiumRig;
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private ballMesh: THREE.Mesh;
  private ballShadow: THREE.Mesh;
  private activeIndicator: THREE.Group;
  private activeCursor: THREE.Mesh;
  private penaltyReticle: THREE.Mesh;
  private ballPos = new THREE.Vector3(0, BALL_RADIUS, 0);
  private ballTargetPos = new THREE.Vector3(0, BALL_RADIUS, 0);
  private ballVel = new THREE.Vector3(0, 0, 0);
  private ballSpinCurve = 0;

  private homeTeam: TeamConfig;
  private awayTeam: TeamConfig;
  private homeMats: TeamMaterialSet;
  private awayMats: TeamMaterialSet;
  private homeFormation: FormationId = '4-2-1-3';
  private difficulty: AIDifficulty = 'medium';

  private homeActors: ActorState[] = [];
  private awayActors: ActorState[] = [];
  private allActors: ActorState[] = [];
  private activeHomeIndex = 9;

  // 3D Match Referee
  private refRig: RefereeRig;
  private refPos = new THREE.Vector3(6, 0, 0);
  private refFacing = 0;
  private refVel = new THREE.Vector3();

  private phase: MatchPhase = 'menu';
  private matchKind: MatchKind = 'ai';
  private isPvpMode = false;
  private isPracticePenalty = false;
  private pvpSide: 'home' | 'away' = 'home';
  private pvpSnapshot: PvpMatchSnapshot | null = null;
  private cameraMode: CameraMode = 'broadcast';

  private input: InputState = {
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
  };

  private matchDurationRealSec: MatchDurationOption = 180;
  private isExtraTime = false;
  private extraTimeDurationSec = 36;
  private elapsedTotal = 0;
  private matchElapsed = 0;
  private matchHalf: 1 | 2 = 1;
  private halfTimeShown = false;
  private homeScore = 0;
  private awayScore = 0;
  private stats: MatchStats = {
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
    homePassAttempts: 0,
    awayPassAttempts: 0,
    homeXG: 0,
    awayXG: 0,
    homeBoxTouches: 0,
    awayBoxTouches: 0,
    homeBigChances: 0,
    awayBigChances: 0,
    homeBigChancesMissed: 0,
    awayBigChancesMissed: 0,
    homeCorners: 0,
    awayCorners: 0,
    homeThrowIns: 0,
    awayThrowIns: 0,
    homeFouls: 0,
    awayFouls: 0,
    homeYellows: 0,
    awayYellows: 0,
    homeReds: 0,
    awayReds: 0,
  };

  private graphicsQuality: GraphicsQuality = 'high';
  private weatherPreset: WeatherPreset = 'night';
  private goalReplayFrames: ReplayFrame[] = [];
  private goalScorerName: string | null = null;
  private goalScorerNumber: string | null = null;
  private goalScorerActor: ActorState | null = null;
  private goalMinute = 0;

  private stamina = 1.0;
  private isChargingShot = false;
  private shotChargeTime = 0;
  private goalTimer = 0;
  private lastScorerSide: 'home' | 'away' | null = null;
  private goalBannerText: string | null = null;
  private cheerIntensity = 0;
  private passLockTimer = 0;
  private lastTouchSide: 'home' | 'away' = 'home';
  private lastPasserId: number | null = null;
  private lastPasserSide: 'home' | 'away' | null = null;
  private boxTouchCooldownHome = 0;
  private boxTouchCooldownAway = 0;
  private pendingBigChanceSide: 'home' | 'away' | null = null;
  private homePerf: ActorPerf[] = Array.from({ length: 11 }, () => ({ goals: 0, assists: 0, passes: 0, tackles: 0, saves: 0 }));
  private awayPerf: ActorPerf[] = Array.from({ length: 11 }, () => ({ goals: 0, assists: 0, passes: 0, tackles: 0, saves: 0 }));
  private cachedRatings: PlayerMatchRating[] = [];
  private cachedMotmName: string | null = null;

  // Commentary & Injury Alert
  private commentaryText: string | null = null;
  private commentaryTimer = 0;
  private injuryAlert: { playerName: string; side: 'home' | 'away'; severity: 'knock' | 'major' } | null = null;
  private injuryAlertTimer = 0;

  // Offside tracking on pass release
  private pendingOffsideCheck: {
    passerSide: 'home' | 'away';
    targetId: number;
    spotX: number;
    spotZ: number;
    timer: number;
  } | null = null;

  // Foul Replay & Referee Cutscene & Set Piece state
  private replayRing: ReplayFrame[] = [];
  private replaySampleAccum = 0;
  private activeReplayFrames: ReplayFrame[] = [];
  private replayPlayIndex = 0;
  private replayTimer = 0;
  private cutsceneTimer = 0;
  private activeFoul: FoulEventInfo | null = null;
  private foulOffender: ActorState | null = null;
  private foulVictim: ActorState | null = null;
  private foulSpot = new THREE.Vector3();
  private setPieceType: 'free_kick' | 'penalty' | 'offside_fk' | 'corner' | 'throw_in' | 'goal_kick' | null = null;
  private setPieceSide: 'home' | 'away' | null = null;
  private setPieceTimer = 0;
  private setPieceKicker: ActorState | null = null;

  // Training counters
  private trainingStats = { goals: 0, passes: 0, tackles: 0, lastShotKmh: 0 };

  // Penalty Shootout & Tiebreaker state
  private penaltyState: PenaltyHudState = {
    round: 1,
    goals: 0,
    points: 0,
    results: ['pending', 'pending', 'pending', 'pending', 'pending'],
    statusText: 'Aim & strike your first spot kick!',
    aimX: 0,
    aimY: 0.45,
    power: 0.72,
    isAiming: true,
    finished: false,
  };
  private penaltyPhase: 'aiming' | 'runup' | 'flight' | 'result' = 'aiming';
  private penaltyTimer = 0;
  private penaltyShotResolved = false;
  private penaltyTakerCard: PlayerCard | null = null;
  private penaltyGkCard: PlayerCard | null = null;
  private isTiebreakerShootout = false;
  private tiebreakerState: NonNullable<MatchHudState['tiebreakerShootout']> | null = null;
  private tiebreakerKeeperChoice: -1 | 0 | 1 | null = null;
  private prePenaltyHome9: SquadPlayer | null = null;
  private prePenaltyAway0: SquadPlayer | null = null;
  private matchEndReported = false;

  private onHudUpdate: (hud: MatchHudState) => void;
  private onMatchEnd: (stats: MatchStats) => void;
  private onPenaltyUpdate?: (state: PenaltyHudState) => void;
  private onPenaltyComplete?: (goals: number, points: number) => void;
  private hudEmitAccum = 0;

  private frameId = 0;
  private lastTime = performance.now();
  private disposed = false;
  private contextLost = false;
  private renderPaused = false;

  private shadowTexture: THREE.Texture;
  private ballTexture: THREE.Texture;
  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    homeTeam: TeamConfig,
    awayTeam: TeamConfig,
    onHudUpdate: (hud: MatchHudState) => void,
    onMatchEnd: (stats: MatchStats) => void
  ) {
    this.container = container;
    this.homeTeam = homeTeam;
    this.awayTeam = awayTeam;
    this.onHudUpdate = onHudUpdate;
    this.onMatchEnd = onMatchEnd;

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070a0f);
    this.scene.fog = new THREE.FogExp2(0x070d19, 0.0034);

    try {
      const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      const envScene = new RoomEnvironment();
      this.scene.environment = pmremGenerator.fromScene(envScene, 0.04).texture;
      envScene.dispose();
      pmremGenerator.dispose();
    } catch {
      // Fall back gracefully to hemisphere + directional lighting if PMREM fails
    }

    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.2, 460);
    this.camera.position.set(28, 18, 28);
    this.camera.lookAt(0, 1, 0);

    this.hemiLight = new THREE.HemisphereLight(0xa5d8ff, 0x14532d, 1.05);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff8eb, 2.25);
    this.keyLight.position.set(38, 58, 32);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    const d = 64;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.camera.near = 6;
    this.keyLight.shadow.camera.far = 150;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0xdbeafe, 0.96);
    this.rimLight.position.set(-40, 38, -42);
    this.scene.add(this.rimLight);

    this.stadium = createStadium(this.maxAnisotropy, homeTeam.primaryColor);
    this.scene.add(this.stadium.group);

    this.shadowTexture = createContactShadowTexture();
    this.ballTexture = createFootballTexture(this.maxAnisotropy);

    this.ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(BALL_RADIUS, 28, 22),
      new THREE.MeshPhysicalMaterial({
        map: this.ballTexture,
        roughness: 0.28,
        metalness: 0.04,
        clearcoat: 0.35,
        clearcoatRoughness: 0.22,
      })
    );
    this.ballMesh.castShadow = true;
    this.ballMesh.position.copy(this.ballPos);
    this.scene.add(this.ballMesh);

    this.ballShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.75, 0.75),
      new THREE.MeshBasicMaterial({
        map: this.shadowTexture,
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      })
    );
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.ballShadow.position.set(0, 0.015, 0);
    this.scene.add(this.ballShadow);

    // Active Player Tactical Ring Indicator + eFootball-style overhead triangle cursor
    this.activeIndicator = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.78, 28),
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.94,
        depthWrite: false,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.025;
    const arrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.3, 3),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    arrow.rotation.x = Math.PI / 2;
    arrow.position.set(0, 0.04, 0.95);
    this.activeCursor = new THREE.Mesh(
      new THREE.ConeGeometry(0.16, 0.26, 4),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    this.activeCursor.rotation.x = Math.PI;
    this.activeCursor.position.set(0, 2.38, 0);
    this.activeIndicator.add(ring, arrow, this.activeCursor);
    this.scene.add(this.activeIndicator);

    // Penalty Aiming Target Reticle in Goal Mouth
    this.penaltyReticle = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.42, 24),
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
      })
    );
    this.penaltyReticle.visible = false;
    this.scene.add(this.penaltyReticle);

    // Official Match Referee 3D Rig
    this.refRig = createRefereeModel(this.shadowTexture);
    this.refRig.root.position.copy(this.refPos);
    this.scene.add(this.refRig.root);

    this.homeMats = createTeamMaterialSet(homeTeam);
    this.awayMats = createTeamMaterialSet(awayTeam);

    homeTeam.squad.forEach((sq, idx) => {
      const rig = createPlayerModel(this.homeMats, this.shadowTexture, {
        isGoalie: sq.role === 'GK',
        skinToneIndex: sq.skinToneIndex,
        hairColor: sq.hairColor,
        isCaptain: idx === 9,
        hairStyle: idx % 4,
        surname: sq.name,
        number: sq.number,
        team: homeTeam,
      });
      this.scene.add(rig.root);
      const actor = this.createActor(idx, 'home', sq, rig, Math.PI);
      this.homeActors.push(actor);
      this.allActors.push(actor);
    });

    awayTeam.squad.forEach((sq, idx) => {
      const rig = createPlayerModel(this.awayMats, this.shadowTexture, {
        isGoalie: sq.role === 'GK',
        skinToneIndex: (sq.skinToneIndex + 1) % 4,
        hairColor: sq.hairColor,
        isCaptain: idx === 4,
        hairStyle: (idx + 1) % 4,
        surname: sq.name,
        number: sq.number,
        team: awayTeam,
      });
      this.scene.add(rig.root);
      const actor = this.createActor(11 + idx, 'away', sq, rig, 0);
      this.awayActors.push(actor);
      this.allActors.push(actor);
    });

    this.resetKickoffPositions();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
    window.addEventListener('resize', this.handleResize);

    this.lastTime = performance.now();
    this.scheduleNextTick();
  }

  private createActor(
    id: number,
    side: 'home' | 'away',
    squadInfo: SquadPlayer,
    rig: PlayerRig,
    facing: number
  ): ActorState {
    return {
      id,
      side,
      squadInfo,
      rig,
      pos: new THREE.Vector3(),
      targetPos: new THREE.Vector3(),
      vel: new THREE.Vector3(),
      facing,
      kickTimer: 0,
      shotStyle: 'normal',
      diveDir: 0,
      diveTimer: 0,
      tackleTimer: 0,
      tackleCooldown: 0,
      jumpTimer: 0,
      pullingTimer: 0,
      fallenTimer: 0,
      skillTimer: 0,
      skillCooldown: 0,
      stamina: 1.0,
      aiActionCooldown: 0,
      yellowCards: 0,
      sentOff: false,
      injuredTimer: 0,
      animOffset: id * 0.43,
    };
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
  };

  private handleContextRestored = () => {
    this.contextLost = false;
  };

  private handleResize = () => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  public setTeams(homeTeam: TeamConfig, awayTeam: TeamConfig) {
    this.prePenaltyHome9 = null;
    this.prePenaltyAway0 = null;
    this.homeTeam = homeTeam;
    this.awayTeam = awayTeam;
    updateTeamMaterialSet(this.homeMats, homeTeam);
    updateTeamMaterialSet(this.awayMats, awayTeam);
    this.homeActors.forEach((a, i) => {
      a.squadInfo = homeTeam.squad[i];
      updatePlayerBackPrint(a.rig, a.squadInfo.name, a.squadInfo.number, homeTeam, a.squadInfo.role === 'GK');
    });
    this.awayActors.forEach((a, i) => {
      a.squadInfo = awayTeam.squad[i];
      updatePlayerBackPrint(a.rig, a.squadInfo.name, a.squadInfo.number, awayTeam, a.squadInfo.role === 'GK');
    });
    this.stadium.updateLedAccent(homeTeam.primaryColor, this.maxAnisotropy);
  }

  public applyCustomClubLineup(cards: PlayerCard[], formation: FormationId) {
    this.prePenaltyHome9 = null;
    this.homeFormation = formation;
    const slots = FORMATIONS[formation].slots;
    for (let i = 0; i < 11; i++) {
      const card = cards[i];
      const slot = slots[i];
      if (!this.homeActors[i] || !slot) continue;
      this.homeActors[i].squadInfo = {
        number: card?.number ?? this.homeActors[i].squadInfo.number,
        name: card?.name ?? this.homeActors[i].squadInfo.name,
        role: slot.role,
        fx: slot.fx,
        fz: slot.fz,
        skinToneIndex: card?.skinToneIndex ?? this.homeActors[i].squadInfo.skinToneIndex,
        hairColor: card?.hairColor ?? this.homeActors[i].squadInfo.hairColor,
      };
      updatePlayerBackPrint(
        this.homeActors[i].rig,
        this.homeActors[i].squadInfo.name,
        this.homeActors[i].squadInfo.number,
        this.homeTeam,
        slot.role === 'GK'
      );
    }
    if (this.phase === 'menu') {
      this.resetKickoffPositions();
    }
  }

  public setMatchDuration(duration: MatchDurationOption) {
    this.matchDurationRealSec = duration;
  }

  public substituteHomePlayer(slotIdx: number, card: PlayerCard) {
    const actor = this.homeActors[slotIdx];
    if (!actor || actor.sentOff) return;
    const prevName = actor.squadInfo.name;
    actor.squadInfo = {
      ...actor.squadInfo,
      name: card.name,
      number: card.number,
      skinToneIndex: card.skinToneIndex,
      hairColor: card.hairColor,
    };
    actor.stamina = 1.0;
    actor.injuredTimer = 0;
    if (slotIdx === this.activeHomeIndex) {
      this.stamina = 1.0;
    }
    updatePlayerBackPrint(
      actor.rig,
      actor.squadInfo.name,
      actor.squadInfo.number,
      this.homeTeam,
      actor.squadInfo.role === 'GK'
    );
    this.setCommentary(`Substitution: #${card.number} ${card.name} replaces ${prevName}!`);
    this.emitHud();
  }

  public setLiveFormation(formation: FormationId) {
    this.homeFormation = formation;
    const slots = FORMATIONS[formation].slots;
    for (let i = 0; i < 11; i++) {
      const slot = slots[i];
      const actor = this.homeActors[i];
      if (!actor || !slot) continue;
      actor.squadInfo = {
        ...actor.squadInfo,
        role: slot.role,
        fx: slot.fx,
        fz: slot.fz,
      };
    }
    this.setCommentary(`Tactical switch: ${this.homeTeam.shortName} shifts to ${formation}!`);
    this.emitHud();
  }

  public setGraphicsQuality(quality: GraphicsQuality) {
    this.graphicsQuality = quality;
    const dpr = window.devicePixelRatio || 1;
    const targetPr = this.isSoftwareGl
      ? 1
      : quality === 'low'
        ? Math.min(dpr, 0.85)
        : quality === 'medium'
          ? Math.min(dpr, 1.0)
          : quality === 'high'
            ? Math.min(dpr, 1.5)
            : Math.min(dpr, 2.0);
    this.renderer.setPixelRatio(targetPr);

    const shadowsOn = !this.isSoftwareGl && quality !== 'low';
    this.renderer.shadowMap.enabled = shadowsOn;
    const mapSize = quality === 'medium' ? 1024 : 2048;
    if (this.keyLight.shadow.mapSize.width !== mapSize) {
      this.keyLight.shadow.mapSize.set(mapSize, mapSize);
      this.keyLight.shadow.map?.dispose();
      this.keyLight.shadow.map = null;
    }
    this.renderer.shadowMap.needsUpdate = true;
    this.stadium.setQuality(quality);
    this.handleResize();
  }

  public setWeatherPreset(preset: WeatherPreset) {
    this.weatherPreset = preset;
    this.stadium.setWeather(preset);

    if (preset === 'day') {
      this.scene.background = new THREE.Color(0x1e3a8a);
      this.scene.fog = new THREE.FogExp2(0x7dd3fc, 0.0018);
      this.hemiLight.color.setHex(0xe0f2fe);
      this.hemiLight.groundColor.setHex(0x166534);
      this.hemiLight.intensity = 1.28;
      this.keyLight.color.setHex(0xfffbeb);
      this.keyLight.intensity = 2.65;
      this.keyLight.position.set(45, 68, 24);
      this.rimLight.intensity = 0.72;
      this.renderer.toneMappingExposure = 1.18;
    } else if (preset === 'sunset') {
      this.scene.background = new THREE.Color(0x1e1b4b);
      this.scene.fog = new THREE.FogExp2(0x7c2d12, 0.0024);
      this.hemiLight.color.setHex(0xfdba74);
      this.hemiLight.groundColor.setHex(0x14532d);
      this.hemiLight.intensity = 1.1;
      this.keyLight.color.setHex(0xfb923c);
      this.keyLight.intensity = 2.45;
      this.keyLight.position.set(-55, 28, 36);
      this.rimLight.color.setHex(0xc084fc);
      this.rimLight.intensity = 0.95;
      this.renderer.toneMappingExposure = 1.14;
    } else if (preset === 'rain') {
      this.scene.background = new THREE.Color(0x0f172a);
      this.scene.fog = new THREE.FogExp2(0x1e293b, 0.0046);
      this.hemiLight.color.setHex(0x94a3b8);
      this.hemiLight.groundColor.setHex(0x0f3a22);
      this.hemiLight.intensity = 0.95;
      this.keyLight.color.setHex(0xe2e8f0);
      this.keyLight.intensity = 1.95;
      this.keyLight.position.set(34, 56, 30);
      this.rimLight.color.setHex(0x93c5fd);
      this.rimLight.intensity = 1.1;
      this.renderer.toneMappingExposure = 1.06;
    } else {
      this.scene.background = new THREE.Color(0x070a0f);
      this.scene.fog = new THREE.FogExp2(0x070d19, 0.0032);
      this.hemiLight.color.setHex(0xa5d8ff);
      this.hemiLight.groundColor.setHex(0x14532d);
      this.hemiLight.intensity = 1.08;
      this.keyLight.color.setHex(0xfff8eb);
      this.keyLight.intensity = 2.3;
      this.keyLight.position.set(38, 58, 32);
      this.rimLight.color.setHex(0xdbeafe);
      this.rimLight.intensity = 0.98;
      this.renderer.toneMappingExposure = 1.14;
    }
  }

  public setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
  }

  public setRenderPaused(paused: boolean) {
    if (this.renderPaused === paused) return;
    this.renderPaused = paused;
    if (!paused && !this.disposed) {
      this.lastTime = performance.now();
      this.scheduleNextTick();
    }
  }

  public setInput(partial: Partial<InputState>) {
    const prevShoot = this.input.shootPressed;
    const prevPass = this.input.passPressed;
    const prevThrough = this.input.throughPressed;
    const prevTackle = this.input.tacklePressed;
    const prevSwitch = this.input.switchPressed;
    const prevSkill = Boolean(this.input.skillPressed);
    Object.assign(this.input, partial);

    if (this.phase === 'playing' && !this.isPvpMode) {
      if (!prevShoot && this.input.shootPressed) {
        this.isChargingShot = true;
        this.shotChargeTime = 0;
      } else if (prevShoot && !this.input.shootPressed && this.isChargingShot) {
        this.executePlayerShoot();
      }

      if (!prevPass && this.input.passPressed) {
        this.executePlayerPass(false);
      }

      if (!prevThrough && this.input.throughPressed) {
        this.executePlayerPass(true);
      }

      if (!prevTackle && this.input.tacklePressed) {
        this.executePlayerTackle();
      }

      if (!prevSwitch && this.input.switchPressed) {
        this.switchToNearestHomePlayer();
      }

      if (!prevSkill && this.input.skillPressed) {
        this.executePlayerSkillMove();
      }
    } else if (this.phase === 'set_piece' && this.setPieceSide === 'home') {
      if (!prevShoot && this.input.shootPressed) {
        this.executeHomeSetPiece(false);
      } else if ((!prevPass && this.input.passPressed) || (!prevThrough && this.input.throughPressed)) {
        this.executeHomeSetPiece(true);
      }
    } else if (this.phase === 'penalty' && this.penaltyPhase === 'aiming') {
      if (!prevShoot && this.input.shootPressed) {
        this.shootPenalty();
      }
    }
  }

  public triggerMobileShoot(pressed: boolean) {
    this.setInput({ shootPressed: pressed });
  }

  public triggerMobilePass() {
    if (this.phase === 'playing' && !this.isPvpMode) {
      this.executePlayerPass(false);
    } else if (this.phase === 'set_piece' && this.setPieceSide === 'home') {
      this.executeHomeSetPiece(true);
    }
  }

  public triggerMobileThrough() {
    if (this.phase === 'playing' && !this.isPvpMode) {
      this.executePlayerPass(true);
    } else if (this.phase === 'set_piece' && this.setPieceSide === 'home') {
      this.executeHomeSetPiece(true);
    }
  }

  public triggerMobileTackle() {
    if (this.phase === 'playing' && !this.isPvpMode) {
      this.executePlayerTackle();
    }
  }

  public triggerMobileSwitch() {
    if (this.phase === 'playing' && !this.isPvpMode) {
      this.switchToNearestHomePlayer();
    }
  }

  public triggerMobileSkill() {
    if (this.phase === 'playing' && !this.isPvpMode) {
      this.executePlayerSkillMove();
    }
  }

  public triggerMobileMatchUp(pressed: boolean) {
    this.input.matchUpPressed = pressed;
  }

  private setCommentary(text: string, priority: 'normal' | 'high' = 'normal') {
    this.commentaryText = text;
    this.commentaryTimer = 4.2;
    soundEngine.speakCommentary(text, priority === 'high');
  }

  private restorePrePenaltyParticipants() {
    if (this.prePenaltyHome9 && this.homeActors[9]) {
      this.homeActors[9].squadInfo = this.prePenaltyHome9;
      updatePlayerBackPrint(
        this.homeActors[9].rig,
        this.prePenaltyHome9.name,
        this.prePenaltyHome9.number,
        this.homeTeam,
        this.prePenaltyHome9.role === 'GK'
      );
    }
    if (this.prePenaltyAway0 && this.awayActors[0]) {
      this.awayActors[0].squadInfo = this.prePenaltyAway0;
      updatePlayerBackPrint(
        this.awayActors[0].rig,
        this.prePenaltyAway0.name,
        this.prePenaltyAway0.number,
        this.awayTeam,
        this.prePenaltyAway0.role === 'GK'
      );
    }
    this.prePenaltyHome9 = null;
    this.prePenaltyAway0 = null;
  }

  private initFreshMatchState(kind: MatchKind) {
    this.restorePrePenaltyParticipants();
    this.matchEndReported = false;
    this.matchKind = kind;
    this.isPvpMode = kind === 'pvp';
    this.isPracticePenalty = kind === 'practice-penalty';
    this.isTiebreakerShootout = false;
    this.tiebreakerState = null;
    this.tiebreakerKeeperChoice = null;
    this.isExtraTime = false;
    this.pvpSnapshot = null;
    this.penaltyReticle.visible = false;
    this.refRig.root.visible = true;
    this.allActors.forEach((a) => {
      a.rig.root.visible = true;
      a.yellowCards = 0;
      a.sentOff = false;
      a.injuredTimer = 0;
      a.fallenTimer = 0;
      a.tackleTimer = 0;
      a.jumpTimer = 0;
      a.pullingTimer = 0;
      a.skillTimer = 0;
      a.skillCooldown = 0;
      a.stamina = 1.0;
    });

    this.homePerf = Array.from({ length: 11 }, () => ({ goals: 0, assists: 0, passes: 0, tackles: 0, saves: 0 }));
    this.awayPerf = Array.from({ length: 11 }, () => ({ goals: 0, assists: 0, passes: 0, tackles: 0, saves: 0 }));
    this.cachedRatings = [];
    this.cachedMotmName = null;
    this.lastPasserId = null;
    this.lastPasserSide = null;
    this.boxTouchCooldownHome = 0;
    this.boxTouchCooldownAway = 0;
    this.pendingBigChanceSide = null;
    this.goalScorerActor = null;

    this.homeScore = 0;
    this.awayScore = 0;
    this.matchElapsed = 0;
    this.matchHalf = 1;
    this.halfTimeShown = false;
    this.stamina = 1.0;
    this.isChargingShot = false;
    this.shotChargeTime = 0;
    this.goalTimer = 0;
    this.lastScorerSide = null;
    this.goalBannerText = null;
    this.goalScorerName = null;
    this.goalScorerNumber = null;
    this.goalMinute = 0;
    this.ballSpinCurve = 0;
    this.cheerIntensity = 0;
    this.activeFoul = null;
    this.setPieceType = null;
    this.setPieceSide = null;
    this.pendingOffsideCheck = null;
    this.injuryAlert = null;
    this.injuryAlertTimer = 0;
    this.replayRing = [];
    this.activeReplayFrames = [];
    this.goalReplayFrames = [];
    this.trainingStats = { goals: 0, passes: 0, tackles: 0, lastShotKmh: 0 };
    this.stats = {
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
      homePassAttempts: 0,
      awayPassAttempts: 0,
      homeXG: 0,
      awayXG: 0,
      homeBoxTouches: 0,
      awayBoxTouches: 0,
      homeBigChances: 0,
      awayBigChances: 0,
      homeBigChancesMissed: 0,
      awayBigChancesMissed: 0,
      homeCorners: 0,
      awayCorners: 0,
      homeThrowIns: 0,
      awayThrowIns: 0,
      homeFouls: 0,
      awayFouls: 0,
      homeYellows: 0,
      awayYellows: 0,
      homeReds: 0,
      awayReds: 0,
    };
  }

  public startAiMatch(difficulty: AIDifficulty) {
    this.initFreshMatchState('ai');
    this.pvpSide = 'home';
    this.difficulty = difficulty;
    this.resetKickoffPositions();
    this.phase = 'playing';
    soundEngine.playWhistle(false);
    soundEngine.startCrowdAmbience();
    this.setCommentary(`Kick-off! ${this.homeTeam.shortName} vs ${this.awayTeam.shortName} is underway!`, 'high');
    this.emitHud();
  }

  public startTrainingMode() {
    this.initFreshMatchState('training');
    this.pvpSide = 'home';
    this.difficulty = 'easy';
    this.resetKickoffPositions();
    this.phase = 'playing';
    soundEngine.playWhistle(false);
    soundEngine.startCrowdAmbience();
    this.setCommentary('Training Pitch open — practice passing, through balls, shots, and tackles!', 'high');
    this.emitHud();
  }

  public resetTrainingBall() {
    if (this.matchKind !== 'training') return;
    this.resetKickoffPositions();
    this.phase = 'playing';
    this.setCommentary('Ball reset to center spot. Go again!');
    this.emitHud();
  }

  public resumeSecondHalf() {
    if (this.phase !== 'halftime') return;
    this.matchHalf = 2;
    this.goalBannerText = null;
    this.resetKickoffPositions();
    // Away kicks off 2nd half near center
    this.awayActors[9].pos.set(0, 0, -2.5);
    this.homeActors[9].pos.set(0, 0, 9.5);
    this.phase = 'playing';
    soundEngine.playWhistle(false);
    soundEngine.startCrowdAmbience();
    this.setCommentary('Second half kicks off!', 'high');
    this.emitHud();
  }

  public skipReplay() {
    if (this.phase === 'foul_replay') {
      this.finishFoulReplay();
    } else if (this.phase === 'goal_replay') {
      this.finishGoalReplay();
    }
  }

  public skipFoulReplay() {
    this.skipReplay();
  }

  public startPvpMatch(side: 'home' | 'away') {
    this.initFreshMatchState('pvp');
    this.pvpSide = side;
    this.resetKickoffPositions();
    this.phase = 'playing';
    soundEngine.playWhistle(false);
    soundEngine.startCrowdAmbience();
    this.setCommentary('Live Online PVP match underway!', 'high');
    this.emitHud();
  }

  public startExtraTime() {
    if (this.phase !== 'fulltime' || this.homeScore !== this.awayScore) return;
    this.isExtraTime = true;
    this.matchHalf = 2;
    this.matchElapsed = this.matchDurationRealSec;
    this.goalBannerText = null;
    this.resetKickoffPositions();
    this.phase = 'playing';
    soundEngine.playWhistle(false);
    soundEngine.startCrowdAmbience();
    this.setCommentary('Extra Time kicks off! Golden opportunity to settle this tie!', 'high');
    this.emitHud();
  }

  public startTiebreakerShootout() {
    if (this.phase !== 'fulltime') return;
    this.isTiebreakerShootout = true;
    this.tiebreakerKeeperChoice = null;
    this.tiebreakerState = {
      active: true,
      round: 1,
      homeGoals: 0,
      awayGoals: 0,
      turn: 'home',
      resultsHome: ['pending', 'pending', 'pending', 'pending', 'pending'],
      resultsAway: ['pending', 'pending', 'pending', 'pending', 'pending'],
      statusText: 'Your turn! Aim with Arrow/Stick and press SHOOT!',
      finished: false,
    };
    this.phase = 'penalty';
    this.activeIndicator.visible = false;
    this.refRig.root.visible = false;
    this.allActors.forEach((a) => {
      a.rig.root.visible = a === this.homeActors[9] || a === this.awayActors[0];
    });
    this.penaltyState = {
      round: 1,
      goals: 0,
      points: 0,
      results: ['pending', 'pending', 'pending', 'pending', 'pending'],
      statusText: 'Tiebreaker Shootout — Aim & Shoot!',
      aimX: 0,
      aimY: 0.45,
      power: 0.78,
      isAiming: true,
      finished: false,
    };
    soundEngine.startCrowdAmbience();
    this.setupPenaltyRound();
    this.emitHud();
  }

  public triggerTiebreakerKeeperDive(dir: -1 | 0 | 1) {
    if (!this.isTiebreakerShootout || !this.tiebreakerState || this.tiebreakerState.turn !== 'away') return;
    this.tiebreakerKeeperChoice = dir;
    this.tiebreakerState.statusText =
      dir < 0 ? 'Keeper set to dive LEFT!' : dir > 0 ? 'Keeper set to dive RIGHT!' : 'Keeper holding CENTER!';
    this.emitHud();
  }

  public applyPvpSnapshot(snapshot: PvpMatchSnapshot) {
    if (!this.isPvpMode) return;
    this.pvpSnapshot = snapshot;
    this.matchElapsed = snapshot.elapsed;
    this.matchHalf = this.matchElapsed >= this.matchDurationRealSec / 2 ? 2 : 1;
    this.homeScore = snapshot.homeScore;
    this.awayScore = snapshot.awayScore;
    this.stats = { ...this.stats, ...snapshot.stats };
    this.lastScorerSide = snapshot.lastScorerSide;
    this.goalBannerText = snapshot.goalBannerText;

    if (snapshot.phase === 'fulltime' && this.phase !== 'fulltime') {
      this.phase = 'fulltime';
      soundEngine.stopCrowdAmbience();
      this.emitHud();
      this.onMatchEnd({ ...snapshot.stats });
      return;
    }

    if (snapshot.phase === 'goal' && this.phase !== 'goal') {
      this.phase = 'goal';
      this.cheerIntensity = 1.0;
      if (snapshot.lastScorerSide === 'home') this.stadium.awayNet.rippleStrength = 1.0;
      else if (snapshot.lastScorerSide === 'away') this.stadium.homeNet.rippleStrength = 1.0;
    } else if (snapshot.phase === 'playing' && this.phase !== 'playing') {
      this.phase = 'playing';
    }

    this.activeHomeIndex = this.pvpSide === 'home' ? snapshot.activeHomeIdx : snapshot.activeAwayIdx;
    this.ballTargetPos.set(snapshot.ball.x, snapshot.ball.y, snapshot.ball.z);
    this.ballVel.set(snapshot.ball.vx, snapshot.ball.vy, snapshot.ball.vz);

    snapshot.home.forEach((s, i) => {
      const a = this.homeActors[i];
      if (!a) return;
      a.targetPos.set(s.x, 0, s.z);
      a.vel.set(s.vx, 0, s.vz);
      a.facing = s.f;
      a.kickTimer = s.k;
      a.diveDir = s.dd;
      a.diveTimer = s.dt;
    });
    snapshot.away.forEach((s, i) => {
      const a = this.awayActors[i];
      if (!a) return;
      a.targetPos.set(s.x, 0, s.z);
      a.vel.set(s.vx, 0, s.vz);
      a.facing = s.f;
      a.kickTimer = s.k;
      a.diveDir = s.dd;
      a.diveTimer = s.dt;
    });
  }

  public handlePvpEvent(ev: { event: string; power?: number; side?: 'home' | 'away' }) {
    if (ev.event === 'kick') soundEngine.playKick(ev.power ?? 0.6);
    else if (ev.event === 'save') soundEngine.playSave();
    else if (ev.event === 'post') soundEngine.playPostClang();
    else if (ev.event === 'whistle') soundEngine.playWhistle(false);
    else if (ev.event === 'whistle_long') soundEngine.playWhistle(true);
    else if (ev.event === 'goal') {
      soundEngine.playWhistle(false);
      soundEngine.playGoalRoar();
    }
  }

  public setPenaltyParticipants(takerCard?: PlayerCard | null, gkCard?: PlayerCard | null) {
    this.penaltyTakerCard = takerCard ?? null;
    this.penaltyGkCard = gkCard ?? null;
    if (takerCard && this.homeActors[9]) {
      const striker = this.homeActors[9];
      if (!this.prePenaltyHome9) {
        this.prePenaltyHome9 = striker.squadInfo;
      }
      striker.squadInfo = {
        ...striker.squadInfo,
        name: takerCard.name,
        number: takerCard.number,
        skinToneIndex: takerCard.skinToneIndex,
        hairColor: takerCard.hairColor,
      };
      updatePlayerBackPrint(striker.rig, striker.squadInfo.name, striker.squadInfo.number, this.homeTeam, false);
    }
    if (gkCard && this.awayActors[0]) {
      const gk = this.awayActors[0];
      if (!this.prePenaltyAway0) {
        this.prePenaltyAway0 = gk.squadInfo;
      }
      gk.squadInfo = {
        ...gk.squadInfo,
        name: gkCard.name,
        number: gkCard.number,
        skinToneIndex: gkCard.skinToneIndex,
        hairColor: gkCard.hairColor,
      };
      updatePlayerBackPrint(gk.rig, gk.squadInfo.name, gk.squadInfo.number, this.awayTeam, true);
    }
  }

  // DAILY PENALTY SHOOTOUT & PRACTICE PENALTY 3D MODE
  public startPenaltyMode(
    onUpdate: (state: PenaltyHudState) => void,
    onComplete: (goals: number, points: number) => void,
    isPractice = false,
    takerCard?: PlayerCard | null,
    gkCard?: PlayerCard | null
  ) {
    this.isPvpMode = false;
    this.isTiebreakerShootout = false;
    this.tiebreakerState = null;
    this.isPracticePenalty = isPractice;
    this.matchKind = isPractice ? 'practice-penalty' : 'ai';
    this.onPenaltyUpdate = onUpdate;
    this.onPenaltyComplete = onComplete;
    this.setPenaltyParticipants(takerCard, gkCard);
    this.phase = 'penalty';
    this.activeIndicator.visible = false;
    this.penaltyReticle.visible = true;
    this.refRig.root.visible = false;

    this.allActors.forEach((a) => {
      a.rig.root.visible = a === this.homeActors[9] || a === this.awayActors[0];
    });

    this.penaltyState = {
      round: 1,
      goals: 0,
      points: 0,
      results: ['pending', 'pending', 'pending', 'pending', 'pending'],
      statusText: isPractice
        ? 'Penalty Practice: Aim left, center, or right and Shoot!'
        : `${this.homeActors[9].squadInfo.name} vs GK ${this.awayActors[0].squadInfo.name} — Aim & Shoot!`,
      aimX: 0,
      aimY: 0.45,
      power: 0.74,
      isAiming: true,
      finished: false,
    };

    soundEngine.startCrowdAmbience();
    this.setupPenaltyRound();
    this.onPenaltyUpdate({ ...this.penaltyState });
  }

  private setupPenaltyRound() {
    this.penaltyPhase = 'aiming';
    this.penaltyShotResolved = false;
    this.penaltyTimer = 0;

    this.ballPos.set(0, BALL_RADIUS, PENALTY_SPOT_Z);
    this.ballVel.set(0, 0, 0);
    this.ballMesh.position.copy(this.ballPos);
    this.ballShadow.position.set(0, 0.015, PENALTY_SPOT_Z);

    const striker = this.homeActors[9];
    striker.pos.set(-0.8, 0, PENALTY_SPOT_Z + 4.2);
    striker.vel.set(0, 0, 0);
    striker.facing = Math.PI;
    striker.kickTimer = 0;

    const gk = this.awayActors[0];
    gk.pos.set(0, 0, -PITCH_HALF_L + 0.45);
    gk.vel.set(0, 0, 0);
    gk.facing = 0;
    gk.diveDir = 0;
    gk.diveTimer = 0;

    this.penaltyReticle.visible = true;
    this.syncPenaltyReticle();
    this.syncAllActorTransforms();
  }

  public setPenaltyAim(aimX: number, aimY: number, power: number) {
    this.penaltyState.aimX = THREE.MathUtils.clamp(aimX, -1.05, 1.05);
    this.penaltyState.aimY = THREE.MathUtils.clamp(aimY, 0.1, 1.0);
    this.penaltyState.power = THREE.MathUtils.clamp(power, 0.35, 1.0);
    this.syncPenaltyReticle();
    this.onPenaltyUpdate?.({ ...this.penaltyState });
  }

  private syncPenaltyReticle() {
    const rx = this.penaltyState.aimX * (GOAL_HALF_W * 0.92);
    const ry = 0.35 + this.penaltyState.aimY * (GOAL_HEIGHT - 0.55);
    this.penaltyReticle.position.set(rx, ry, -PITCH_HALF_L + 0.05);
  }

  public shootPenalty() {
    if (this.phase !== 'penalty' || this.penaltyPhase !== 'aiming' || this.penaltyState.finished) {
      return;
    }
    this.penaltyPhase = 'runup';
    this.penaltyTimer = 0.35;
    this.penaltyState.isAiming = false;
    this.penaltyState.statusText = 'Striking...';
    this.penaltyReticle.visible = false;
    this.onPenaltyUpdate?.({ ...this.penaltyState });
  }

  public setPaused(paused: boolean) {
    if (this.isPvpMode) return;
    if (this.phase === 'playing' && paused) {
      this.phase = 'paused';
      this.isChargingShot = false;
      soundEngine.stopCrowdAmbience();
      this.emitHud();
    } else if (this.phase === 'paused' && !paused) {
      this.phase = 'playing';
      soundEngine.startCrowdAmbience();
      this.emitHud();
    }
  }

  public returnToMenu() {
    this.restorePrePenaltyParticipants();
    this.phase = 'menu';
    this.isPvpMode = false;
    this.isPracticePenalty = false;
    this.isTiebreakerShootout = false;
    this.tiebreakerState = null;
    this.tiebreakerKeeperChoice = null;
    this.isExtraTime = false;
    this.pvpSnapshot = null;
    this.isChargingShot = false;
    this.goalBannerText = null;
    this.goalScorerName = null;
    this.goalScorerNumber = null;
    this.goalMinute = 0;
    this.goalReplayFrames = [];
    this.ballSpinCurve = 0;
    this.activeFoul = null;
    this.setPieceType = null;
    this.injuryAlert = null;
    this.commentaryText = null;
    this.cheerIntensity = 0;
    this.penaltyReticle.visible = false;
    this.refRig.root.visible = true;
    this.allActors.forEach((a) => {
      a.rig.root.visible = true;
      a.sentOff = false;
      a.injuredTimer = 0;
      a.yellowCards = 0;
    });
    soundEngine.stopCrowdAmbience();
    this.resetKickoffPositions();
    this.emitHud();
  }

  private getHomeAnchor(sq: SquadPlayer, out: THREE.Vector3) {
    const baseZ = PITCH_HALF_L - 1.5 - sq.fz * (PITCH_HALF_L - 3.5);
    const baseX = sq.fx * (PITCH_HALF_W - 4.5);
    out.set(baseX, 0, baseZ);
  }

  private getAwayAnchor(sq: SquadPlayer, out: THREE.Vector3) {
    const baseZ = -PITCH_HALF_L + 1.5 + sq.fz * (PITCH_HALF_L - 3.5);
    const baseX = -sq.fx * (PITCH_HALF_W - 4.5);
    out.set(baseX, 0, baseZ);
  }

  private resetKickoffPositions() {
    this.ballPos.set(0, BALL_RADIUS, 0);
    this.ballTargetPos.copy(this.ballPos);
    this.ballVel.set(0, 0, 0);
    this.ballMesh.position.copy(this.ballPos);
    this.passLockTimer = 0;
    this.pendingOffsideCheck = null;

    this.homeActors.forEach((a, idx) => {
      if (a.sentOff) return;
      this.getHomeAnchor(a.squadInfo, a.pos);
      if (idx === 9) a.pos.set(0, 0, 2.5);
      a.targetPos.copy(a.pos);
      a.vel.set(0, 0, 0);
      a.facing = Math.PI;
      a.kickTimer = 0;
      a.diveDir = 0;
      a.diveTimer = 0;
      a.tackleTimer = 0;
      a.tackleCooldown = 0;
      a.jumpTimer = 0;
      a.pullingTimer = 0;
      a.fallenTimer = 0;
      a.aiActionCooldown = 0;
    });

    this.awayActors.forEach((a, idx) => {
      if (a.sentOff) return;
      this.getAwayAnchor(a.squadInfo, a.pos);
      if (idx === 9) a.pos.set(0, 0, -9.5);
      a.targetPos.copy(a.pos);
      a.vel.set(0, 0, 0);
      a.facing = 0;
      a.kickTimer = 0;
      a.diveDir = 0;
      a.diveTimer = 0;
      a.tackleTimer = 0;
      a.tackleCooldown = 0;
      a.jumpTimer = 0;
      a.pullingTimer = 0;
      a.fallenTimer = 0;
      a.aiActionCooldown = 0;
    });

    this.refPos.set(7.5, 0, 1.5);
    this.refFacing = -Math.PI / 2;
    this.refRig.root.position.copy(this.refPos);
    this.refRig.root.rotation.y = this.refFacing;

    if (this.homeActors[this.activeHomeIndex]?.sentOff) {
      this.switchToNearestHomePlayer();
    } else {
      this.activeHomeIndex = 9;
    }
    this.syncAllActorTransforms();
  }

  private syncAllActorTransforms() {
    for (let i = 0; i < this.allActors.length; i++) {
      const a = this.allActors[i];
      a.rig.root.position.copy(a.pos);
      a.rig.root.rotation.y = a.facing;
    }
    this.refRig.root.position.copy(this.refPos);
    this.refRig.root.rotation.y = this.refFacing;

    const activeActor =
      this.isPvpMode && this.pvpSide === 'away'
        ? this.awayActors[this.activeHomeIndex]
        : this.homeActors[this.activeHomeIndex];
    if (activeActor && !activeActor.sentOff) {
      this.activeIndicator.visible = this.phase === 'playing' || this.phase === 'set_piece';
      this.activeIndicator.position.copy(activeActor.pos);
      this.activeIndicator.rotation.y = activeActor.facing;
    }
  }

  private switchToNearestHomePlayer() {
    let bestIdx = this.activeHomeIndex;
    let bestDist = Infinity;
    for (let i = 1; i < this.homeActors.length; i++) {
      const a = this.homeActors[i];
      if (a.sentOff) continue;
      const d = Math.hypot(a.pos.x - this.ballPos.x, a.pos.z - this.ballPos.z);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    if (bestIdx !== this.activeHomeIndex && !this.homeActors[bestIdx]?.sentOff) {
      this.activeHomeIndex = bestIdx;
    }
  }

  private getSecondLastDefenderZ(defendingSide: 'home' | 'away'): number {
    const actors = defendingSide === 'home' ? this.homeActors : this.awayActors;
    const zs = actors.filter((a) => !a.sentOff).map((a) => a.pos.z);
    if (defendingSide === 'away') {
      // Away defends -PITCH_HALF_L; 2nd-last defender has 2nd smallest z
      zs.sort((a, b) => a - b);
      return zs[1] ?? -PITCH_HALF_L;
    }
    // Home defends +PITCH_HALF_L; 2nd-last defender has 2nd largest z
    zs.sort((a, b) => b - a);
    return zs[1] ?? PITCH_HALF_L;
  }

  private executePlayerSkillMove() {
    const active = this.homeActors[this.activeHomeIndex];
    if (!active || active.sentOff || active.fallenTimer > 0 || active.skillCooldown > 0) return;

    active.skillTimer = 0.36;
    active.skillCooldown = 1.15;
    const fx = Math.sin(active.facing);
    const fz = Math.cos(active.facing);
    active.vel.x = fx * 15.2;
    active.vel.z = fz * 15.2;

    const distBall = Math.hypot(this.ballPos.x - active.pos.x, this.ballPos.z - active.pos.z);
    if (distBall < 1.9 && this.ballPos.y < 1.35) {
      this.ballPos.x = active.pos.x + fx * 0.85;
      this.ballPos.z = active.pos.z + fz * 0.85;
      this.ballVel.x = fx * 14.5;
      this.ballVel.z = fz * 14.5;
      this.passLockTimer = 0.22;
      this.lastTouchSide = 'home';
    }
    soundEngine.playKick(0.35);
    this.setCommentary(`Silky roulette skill move by ${active.squadInfo.name}!`);
  }

  private computeShotXG(x: number, z: number, targetGoalZ: number): number {
    const dist = Math.hypot(x, targetGoalZ - z);
    const angleFactor = 1 - Math.min(0.65, Math.abs(x) / 30);
    const raw = Math.max(0.03, Math.min(0.54, (14 / Math.max(6, dist)) * 0.32 * angleFactor));
    return Number(raw.toFixed(2));
  }

  private executePlayerPass(isThrough: boolean) {
    const active = this.homeActors[this.activeHomeIndex];
    if (!active || active.sentOff || active.fallenTimer > 0) return;

    const dist = Math.hypot(this.ballPos.x - active.pos.x, this.ballPos.z - active.pos.z);
    if (dist > 2.4 || this.ballPos.y > 2.4) {
      this.switchToNearestHomePlayer();
      return;
    }

    if (this.ballPos.y >= 1.3) {
      active.jumpTimer = 0.42;
    } else {
      active.kickTimer = 0.28;
      active.shotStyle = 'normal';
    }

    const faceX = Math.sin(active.facing);
    const faceZ = Math.cos(active.facing);

    let bestTarget: ActorState | null = null;
    let bestScore = -Infinity;

    for (let i = 1; i < this.homeActors.length; i++) {
      if (i === this.activeHomeIndex) continue;
      const mate = this.homeActors[i];
      if (mate.sentOff) continue;
      const dx = mate.pos.x - active.pos.x;
      const dz = mate.pos.z - active.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 2 || d > 58) continue;
      const dot = (dx / d) * faceX + (dz / d) * faceZ;
      const forwardBias = isThrough ? (dz < -2 ? 1.15 : -0.4) : 0;
      const score = dot * 2.2 + forwardBias - d * (isThrough ? 0.015 : 0.028);
      if (score > bestScore) {
        bestScore = score;
        bestTarget = mate;
      }
    }

    this.stats.homePassAttempts = (this.stats.homePassAttempts ?? 0) + 1;

    if (bestTarget) {
      // Offside check at moment of forward pass (Home attacks -Z, opponent half is z < 0)
      const secondLastAwayZ = this.getSecondLastDefenderZ('away');
      const inOpponentHalf = bestTarget.pos.z < -0.5;
      const aheadOfBall = bestTarget.pos.z < this.ballPos.z - 0.5;
      const aheadOfDefenders = bestTarget.pos.z < secondLastAwayZ - 0.65;
      if (this.matchKind !== 'training' && inOpponentHalf && aheadOfBall && aheadOfDefenders) {
        this.pendingOffsideCheck = {
          passerSide: 'home',
          targetId: bestTarget.id,
          spotX: bestTarget.pos.x,
          spotZ: bestTarget.pos.z,
          timer: 1.4,
        };
      } else {
        this.pendingOffsideCheck = null;
      }

      const leadOffsetZ = isThrough ? -5.2 : bestTarget.vel.z * 0.24;
      const leadOffsetX = isThrough ? bestTarget.vel.x * 0.55 : bestTarget.vel.x * 0.24;
      const aimPosX = THREE.MathUtils.clamp(bestTarget.pos.x + leadOffsetX, -PITCH_HALF_W + 2, PITCH_HALF_W - 2);
      const aimPosZ = THREE.MathUtils.clamp(bestTarget.pos.z + leadOffsetZ, -PITCH_HALF_L + 3, PITCH_HALF_L - 3);

      const tx = aimPosX - this.ballPos.x;
      const tz = aimPosZ - this.ballPos.z;
      const len = Math.hypot(tx, tz) || 1;
      const passSpeed = isThrough
        ? THREE.MathUtils.clamp(len * 1.15 + 11, 18, 31)
        : THREE.MathUtils.clamp(len * 1.15 + 9, 14, 27);
      const loft = isThrough ? 2.4 : 1.35;

      this.ballVel.set((tx / len) * passSpeed, loft, (tz / len) * passSpeed);
      this.ballSpinCurve = 0;
      this.lastPasserId = active.id;
      this.lastPasserSide = 'home';
      this.activeHomeIndex = bestTarget.id;
      this.passLockTimer = 0.28;
      this.lastTouchSide = 'home';
      this.stats.homePasses += 1;
      if (this.homePerf[active.id]) this.homePerf[active.id].passes += 1;
      if (this.matchKind === 'training') this.trainingStats.passes += 1;
      soundEngine.playKick(isThrough ? 0.62 : 0.48);
      if (isThrough) {
        this.setCommentary(`Threaded through ball toward ${bestTarget.squadInfo.name}!`);
      }
    }
  }

  private executePlayerShoot() {
    const powerRatio = Math.max(0.32, Math.min(1.0, this.shotChargeTime / 0.42));
    this.isChargingShot = false;
    this.shotChargeTime = 0;

    const active = this.homeActors[this.activeHomeIndex];
    if (!active || active.sentOff || active.fallenTimer > 0) return;

    const distToBall = Math.hypot(this.ballPos.x - active.pos.x, this.ballPos.z - active.pos.z);

    if (distToBall <= 2.45 && this.ballPos.y < 2.45) {
      if (this.ballPos.y >= 1.35) {
        active.jumpTimer = 0.46;
        active.shotStyle = 'volley';
      } else {
        active.kickTimer = 0.32;
        active.shotStyle = powerRatio > 0.78 ? 'power' : powerRatio < 0.48 ? 'finesse' : 'normal';
      }

      const dirX = Math.sin(active.facing);
      const dirZ = Math.cos(active.facing);

      let aimX = dirX;
      let aimZ = dirZ;
      if (dirZ < -0.15) {
        const toGoalX = THREE.MathUtils.clamp(
          active.pos.x * -0.18 + dirX * 2.5,
          -GOAL_HALF_W * 0.78,
          GOAL_HALF_W * 0.78
        );
        const gx = toGoalX - this.ballPos.x;
        const gz = -PITCH_HALF_L - this.ballPos.z;
        const gLen = Math.hypot(gx, gz) || 1;
        aimX = THREE.MathUtils.lerp(dirX, gx / gLen, 0.48);
        aimZ = THREE.MathUtils.lerp(dirZ, gz / gLen, 0.48);
        const norm = Math.hypot(aimX, aimZ) || 1;
        aimX /= norm;
        aimZ /= norm;
      }

      const speedBoost = 22.5 + powerRatio * 18.0 + (this.homeTeam.ratings.shooting - 88) * 0.4;
      const loft = 2.6 + powerRatio * 6.0;

      this.ballVel.set(aimX * speedBoost, loft, aimZ * speedBoost);
      this.ballSpinCurve =
        active.shotStyle === 'finesse'
          ? Math.sign(aimX || 1) * 3.8
          : active.shotStyle === 'power'
            ? (Math.random() - 0.5) * 1.4
            : 0;
      this.passLockTimer = 0.25;
      this.lastTouchSide = 'home';
      this.pendingOffsideCheck = null;
      this.stats.homeShots += 1;

      const xg = this.computeShotXG(this.ballPos.x, this.ballPos.z, -PITCH_HALF_L);
      this.stats.homeXG = Number(((this.stats.homeXG ?? 0) + xg).toFixed(2));
      if (xg >= 0.24) {
        this.stats.homeBigChances = (this.stats.homeBigChances ?? 0) + 1;
        this.pendingBigChanceSide = 'home';
      } else {
        this.pendingBigChanceSide = null;
      }

      const kmh = Math.round(speedBoost * 3.4);
      if (this.matchKind === 'training') this.trainingStats.lastShotKmh = kmh;

      if (aimZ < -0.3) {
        const tToLine = (-PITCH_HALF_L - this.ballPos.z) / (aimZ * speedBoost);
        if (tToLine > 0) {
          const predX = this.ballPos.x + aimX * speedBoost * tToLine;
          if (Math.abs(predX) <= GOAL_HALF_W + 0.35) {
            this.stats.homeOnTarget += 1;
          }
        }
      }

      soundEngine.playKick(powerRatio);
      if (powerRatio > 0.72) {
        this.setCommentary(`${active.squadInfo.name} unleashes a thunderbolt (${kmh} km/h)!`);
      }
    }
  }

  private executePlayerTackle() {
    const active = this.homeActors[this.activeHomeIndex];
    if (!active || active.sentOff || active.tackleCooldown > 0 || active.fallenTimer > 0) return;

    active.tackleTimer = 0.42;
    active.tackleCooldown = 1.05;
    const fx = Math.sin(active.facing);
    const fz = Math.cos(active.facing);
    active.vel.x = fx * 15.5;
    active.vel.z = fz * 15.5;

    // Check closest away carrier or ball
    let nearestOpp: ActorState | null = null;
    let nearestOppDist = Infinity;
    for (let i = 1; i < this.awayActors.length; i++) {
      const opp = this.awayActors[i];
      if (opp.sentOff) continue;
      const d = Math.hypot(opp.pos.x - active.pos.x, opp.pos.z - active.pos.z);
      if (d < nearestOppDist) {
        nearestOppDist = d;
        nearestOpp = opp;
      }
    }

    const distBall = Math.hypot(this.ballPos.x - active.pos.x, this.ballPos.z - active.pos.z);
    if (distBall < 2.25 && (!nearestOpp || distBall <= nearestOppDist + 0.35)) {
      // Clean ball win!
      this.ballVel.set(fx * 11, 0.8, fz * 11);
      this.passLockTimer = 0.18;
      this.lastTouchSide = 'home';
      if (this.homePerf[active.id]) this.homePerf[active.id].tackles += 1;
      soundEngine.playTackle(false);
      if (this.matchKind === 'training') this.trainingStats.tackles += 1;
      this.setCommentary(`Crisp sliding tackle by ${active.squadInfo.name}!`);
      return;
    }

    if (nearestOpp && nearestOppDist < 2.15 && this.matchKind !== 'training') {
      // Mistimed contact with opponent -> Check if tackle came from behind / late
      const oppMoveX = Math.sin(nearestOpp.facing);
      const oppMoveZ = Math.cos(nearestOpp.facing);
      const toActiveX = active.pos.x - nearestOpp.pos.x;
      const toActiveZ = active.pos.z - nearestOpp.pos.z;
      const len = Math.hypot(toActiveX, toActiveZ) || 1;
      const frontalDot = (toActiveX / len) * oppMoveX + (toActiveZ / len) * oppMoveZ;

      const isLateOrBehind = frontalDot < -0.22 || distBall > 1.75;
      const foulType: FoulType = isLateOrBehind
        ? 'late_tackle'
        : Math.random() < 0.55
          ? 'tripping'
          : 'normal';
      this.triggerFoul(active, nearestOpp, foulType);
      return;
    }

    soundEngine.playTackle(false);
  }

  private triggerFoul(
    offender: ActorState,
    victim: ActorState,
    type: FoulType
  ) {
    if (this.phase !== 'playing') return;

    this.isChargingShot = false;
    this.shotChargeTime = 0;
    soundEngine.playTackle(type === 'late_tackle' || type === 'tripping');
    soundEngine.playFoulWhistle();
    soundEngine.playCrowdGasp();

    victim.fallenTimer = 1.65;
    victim.vel.set(0, 0, 0);
    offender.vel.set(0, 0, 0);
    if (type === 'shirt_pull') {
      offender.pullingTimer = 0.6;
    }

    this.foulSpot.copy(victim.pos);
    this.foulOffender = offender;
    this.foulVictim = victim;

    // Check Penalty Box
    const isHomeDefending = offender.side === 'home';
    const boxGoalZ = isHomeDefending ? PITCH_HALF_L : -PITCH_HALF_L;
    const inPenaltyBox =
      type !== 'offside' &&
      Math.abs(this.foulSpot.x) <= 16.5 &&
      Math.abs(this.foulSpot.z - boxGoalZ) <= 16.5;

    // Determine Card
    let card: CardType = 'none';
    if (type === 'late_tackle') {
      card = Math.random() < 0.25 ? 'red' : 'yellow';
    } else if (type === 'shirt_pull') {
      card = Math.random() < 0.5 ? 'yellow' : 'none';
    } else if (type === 'tripping') {
      card = Math.random() < 0.42 ? 'yellow' : 'none';
    }

    if (card === 'yellow') {
      offender.yellowCards += 1;
      if (offender.yellowCards >= 2) {
        card = 'red';
      }
    }

    // Update foul/card match stats
    if (type !== 'offside') {
      if (offender.side === 'home') {
        this.stats.homeFouls = (this.stats.homeFouls ?? 0) + 1;
        if (card === 'yellow') this.stats.homeYellows = (this.stats.homeYellows ?? 0) + 1;
        if (card === 'red') this.stats.homeReds = (this.stats.homeReds ?? 0) + 1;
      } else {
        this.stats.awayFouls = (this.stats.awayFouls ?? 0) + 1;
        if (card === 'yellow') this.stats.awayYellows = (this.stats.awayYellows ?? 0) + 1;
        if (card === 'red') this.stats.awayReds = (this.stats.awayReds ?? 0) + 1;
      }
    }

    // Injury System:
    // - Committing a major foul (late_tackle / red-card tackle) can injure the offender OR the victim!
    let injuredPlayerName: string | undefined;
    let injuredSide: 'home' | 'away' | undefined;
    let injurySeverity: 'knock' | 'major' | undefined;

    if (type === 'late_tackle' || card === 'red') {
      const majorRoll = Math.random();
      if (majorRoll < 0.48) {
        // Victim injured by heavy hit
        injurySeverity = majorRoll < 0.2 ? 'major' : 'knock';
        injuredPlayerName = victim.squadInfo.name;
        injuredSide = victim.side;
        victim.injuredTimer = injurySeverity === 'major' ? 32 : 14;
      } else if (majorRoll < 0.78) {
        // Offender injured committing reckless major foul
        injurySeverity = majorRoll < 0.6 ? 'major' : 'knock';
        injuredPlayerName = offender.squadInfo.name;
        injuredSide = offender.side;
        offender.injuredTimer = injurySeverity === 'major' ? 32 : 14;
      }
    } else if (type === 'tripping' && Math.random() < 0.22) {
      injurySeverity = 'knock';
      injuredPlayerName = victim.squadInfo.name;
      injuredSide = victim.side;
      victim.injuredTimer = 12;
    }

    if (injuredPlayerName && injuredSide && injurySeverity) {
      this.injuryAlert = {
        playerName: injuredPlayerName,
        side: injuredSide,
        severity: injurySeverity,
      };
      this.injuryAlertTimer = 5.5;
    }

    const typeLabel =
      type === 'shirt_pull'
        ? 'Shirt Pull'
        : type === 'tripping'
          ? 'Tripping Foul'
          : type === 'late_tackle'
            ? 'Late Sliding Tackle'
            : type === 'offside'
              ? 'Offside'
              : 'Foul';

    const desc =
      type === 'offside'
        ? `Offside flagged against ${offender.squadInfo.name}`
        : `${typeLabel} by #${offender.squadInfo.number} ${offender.squadInfo.name} on #${victim.squadInfo.number} ${victim.squadInfo.name}${
            inPenaltyBox ? ' inside the penalty area!' : ''
          }`;

    this.activeFoul = {
      type,
      card,
      offenderSide: offender.side,
      offenderName: offender.squadInfo.name,
      offenderNumber: offender.squadInfo.number,
      victimName: victim.squadInfo.name,
      victimNumber: victim.squadInfo.number,
      isPenalty: inPenaltyBox,
      injuredPlayerName,
      injuredSide,
      injurySeverity,
      description: desc,
    };

    this.setPieceType = inPenaltyBox ? 'penalty' : type === 'offside' ? 'offside_fk' : 'free_kick';
    this.setPieceSide = offender.side === 'home' ? 'away' : 'home';

    this.setCommentary(
      card === 'red'
        ? `RED CARD! ${offender.squadInfo.name} is sent off! ${desc}`
        : card === 'yellow'
          ? `YELLOW CARD! ${offender.squadInfo.name} goes into the book.`
          : desc,
      'high'
    );

    // Prepare slow-motion Foul Replay from ring buffer
    if (this.replayRing.length >= 12 && type !== 'offside') {
      this.activeReplayFrames = this.replayRing.slice(-Math.min(60, this.replayRing.length));
      this.replayPlayIndex = 0;
      this.replayTimer = 2.0;
      this.phase = 'foul_replay';
    } else if (card !== 'none') {
      this.cutsceneTimer = 2.2;
      this.phase = 'referee_cutscene';
    } else {
      this.enterSetPieceFromFoul();
    }

    this.emitHud();
  }

  private finishFoulReplay() {
    if (this.activeFoul && this.activeFoul.card !== 'none') {
      this.cutsceneTimer = 2.3;
      this.phase = 'referee_cutscene';
      this.emitHud();
    } else {
      this.enterSetPieceFromFoul();
    }
  }

  private enterSetPieceFromFoul() {
    // Clear transient foul/tackle/dive animation timers so players resume standing cleanly
    this.allActors.forEach((a) => {
      a.fallenTimer = 0;
      a.tackleTimer = 0;
      a.pullingTimer = 0;
      a.kickTimer = 0;
      a.jumpTimer = 0;
      a.diveDir = 0;
      a.diveTimer = 0;
    });

    // Apply Red Card ejection right after referee shows the card
    if (this.activeFoul?.card === 'red' && this.foulOffender) {
      this.foulOffender.sentOff = true;
      this.foulOffender.rig.root.visible = false;
      this.foulOffender.pos.set(-PITCH_HALF_W - 6, 0, 0);
      if (this.foulOffender.side === 'home' && this.homeActors[this.activeHomeIndex] === this.foulOffender) {
        this.switchToNearestHomePlayer();
      }
    }

    const kickerSide = this.setPieceSide ?? 'home';
    const isPen = this.setPieceType === 'penalty';

    if (isPen) {
      const targetGoalZ = kickerSide === 'home' ? -PITCH_HALF_L : PITCH_HALF_L;
      const penZ = kickerSide === 'home' ? -PITCH_HALF_L + 11 : PITCH_HALF_L - 11;
      this.ballPos.set(0, BALL_RADIUS, penZ);
      this.ballVel.set(0, 0, 0);

      const kickTeam = kickerSide === 'home' ? this.homeActors : this.awayActors;
      const defTeam = kickerSide === 'home' ? this.awayActors : this.homeActors;

      const kicker = kickTeam.find((a, idx) => idx === 9 && !a.sentOff) ?? kickTeam.find((a) => idxIsOutfield(a));
      this.setPieceKicker = kicker ?? kickTeam[9];
      if (this.setPieceKicker) {
        this.setPieceKicker.pos.set(0, 0, penZ + (kickerSide === 'home' ? 2.2 : -2.2));
        this.setPieceKicker.facing = kickerSide === 'home' ? Math.PI : 0;
        this.setPieceKicker.vel.set(0, 0, 0);
        if (kickerSide === 'home') {
          this.activeHomeIndex = this.setPieceKicker.id;
        }
      }

      // Put all other players outside penalty arc
      const arcZ = kickerSide === 'home' ? penZ + 10.5 : penZ - 10.5;
      kickTeam.forEach((a, i) => {
        if (i === 0 || a === this.setPieceKicker || a.sentOff) return;
        a.pos.set((i - 5) * 3.1, 0, arcZ);
        a.vel.set(0, 0, 0);
        a.facing = Math.atan2(-a.pos.x, targetGoalZ - a.pos.z);
      });
      defTeam.forEach((a, i) => {
        if (i === 0) {
          a.pos.set(0, 0, targetGoalZ + (kickerSide === 'home' ? 0.6 : -0.6));
          a.facing = kickerSide === 'home' ? 0 : Math.PI;
          return;
        }
        if (a.sentOff) return;
        a.pos.set((i - 5) * 2.8, 0, arcZ + (kickerSide === 'home' ? 1.5 : -1.5));
        a.vel.set(0, 0, 0);
        a.facing = Math.atan2(-a.pos.x, targetGoalZ - a.pos.z);
      });
    } else {
      // Free kick / Offside FK at foulSpot
      const spotX = THREE.MathUtils.clamp(this.foulSpot.x, -PITCH_HALF_W + 3, PITCH_HALF_W - 3);
      const spotZ = THREE.MathUtils.clamp(this.foulSpot.z, -PITCH_HALF_L + 4, PITCH_HALF_L - 4);
      this.ballPos.set(spotX, BALL_RADIUS, spotZ);
      this.ballVel.set(0, 0, 0);

      const kickTeam = kickerSide === 'home' ? this.homeActors : this.awayActors;
      const defTeam = kickerSide === 'home' ? this.awayActors : this.homeActors;
      const targetGoalZ = kickerSide === 'home' ? -PITCH_HALF_L : PITCH_HALF_L;

      const kicker =
        kickTeam.find((a, idx) => idx >= 5 && !a.sentOff) ??
        kickTeam.find((a) => !a.sentOff && a.squadInfo.role !== 'GK') ??
        kickTeam[9];
      this.setPieceKicker = kicker;
      const toGx = 0 - spotX;
      const toGz = targetGoalZ - spotZ;
      const toGLen = Math.hypot(toGx, toGz) || 1;
      const dirX = toGx / toGLen;
      const dirZ = toGz / toGLen;

      kicker.pos.set(spotX - dirX * 1.6, 0, spotZ - dirZ * 1.6);
      kicker.facing = Math.atan2(dirX, dirZ);
      kicker.vel.set(0, 0, 0);
      if (kickerSide === 'home') {
        this.activeHomeIndex = kicker.id;
      }

      // Position 3-player defensive wall 9.15m toward goal
      const wallDist = Math.min(9.15, toGLen * 0.45);
      const perpX = -dirZ;
      const perpZ = dirX;
      let wallPlaced = 0;
      defTeam.forEach((a) => {
        if (a.squadInfo.role === 'GK' || a.sentOff) return;
        if (wallPlaced < 3) {
          const offset = (wallPlaced - 1) * 0.95;
          a.pos.set(
            THREE.MathUtils.clamp(spotX + dirX * wallDist + perpX * offset, -PITCH_HALF_W + 2, PITCH_HALF_W - 2),
            0,
            THREE.MathUtils.clamp(spotZ + dirZ * wallDist + perpZ * offset, -PITCH_HALF_L + 2, PITCH_HALF_L - 2)
          );
          a.vel.set(0, 0, 0);
          a.facing = Math.atan2(-dirX, -dirZ);
          wallPlaced++;
        } else {
          this.getAnchorForActor(a, a.pos);
          a.vel.set(0, 0, 0);
        }
      });
      kickTeam.forEach((a) => {
        if (a === kicker || a.squadInfo.role === 'GK' || a.sentOff) return;
        this.getAnchorForActor(a, a.pos);
        a.vel.set(0, 0, 0);
      });
    }

    this.ballMesh.position.copy(this.ballPos);
    this.ballShadow.position.set(this.ballPos.x, 0.015, this.ballPos.z);
    this.phase = 'set_piece';
    this.setPieceTimer = kickerSide === 'away' ? 1.25 : 8.0; // auto-kick if user takes >8s
    this.syncAllActorTransforms();
    this.emitHud();
  }

  private getAnchorForActor(a: ActorState, out: THREE.Vector3) {
    if (a.side === 'home') this.getHomeAnchor(a.squadInfo, out);
    else this.getAwayAnchor(a.squadInfo, out);
  }

  private enterOutOfBoundsSetPiece(
    type: 'corner' | 'throw_in' | 'goal_kick',
    side: 'home' | 'away',
    crossX: number,
    crossZ: number
  ) {
    if (this.phase !== 'playing') return;
    this.isChargingShot = false;
    this.shotChargeTime = 0;
    this.ballSpinCurve = 0;
    this.pendingOffsideCheck = null;

    if (this.pendingBigChanceSide) {
      if (this.pendingBigChanceSide === 'home') {
        this.stats.homeBigChancesMissed = (this.stats.homeBigChancesMissed ?? 0) + 1;
      } else {
        this.stats.awayBigChancesMissed = (this.stats.awayBigChancesMissed ?? 0) + 1;
      }
      this.pendingBigChanceSide = null;
    }

    this.setPieceType = type;
    this.setPieceSide = side;
    const kickTeam = side === 'home' ? this.homeActors : this.awayActors;
    const defTeam = side === 'home' ? this.awayActors : this.homeActors;

    let kicker: ActorState;
    let spotX = crossX;
    let spotZ = crossZ;

    if (type === 'corner') {
      if (side === 'home') this.stats.homeCorners = (this.stats.homeCorners ?? 0) + 1;
      else this.stats.awayCorners = (this.stats.awayCorners ?? 0) + 1;

      spotX = crossX >= 0 ? PITCH_HALF_W - 0.6 : -PITCH_HALF_W + 0.6;
      spotZ = side === 'home' ? -PITCH_HALF_L + 0.6 : PITCH_HALF_L - 0.6;
      kicker =
        kickTeam.find((a, idx) => (idx === 8 || idx === 10) && !a.sentOff) ??
        kickTeam.find((a) => idxIsOutfield(a)) ??
        kickTeam[9];
      this.setCommentary(`Corner kick for ${side === 'home' ? this.homeTeam.shortName : this.awayTeam.shortName}!`);
    } else if (type === 'throw_in') {
      if (side === 'home') this.stats.homeThrowIns = (this.stats.homeThrowIns ?? 0) + 1;
      else this.stats.awayThrowIns = (this.stats.awayThrowIns ?? 0) + 1;

      spotX = crossX >= 0 ? PITCH_HALF_W - 0.35 : -PITCH_HALF_W + 0.35;
      spotZ = THREE.MathUtils.clamp(crossZ, -PITCH_HALF_L + 2.5, PITCH_HALF_L - 2.5);
      kicker =
        kickTeam.find((a, idx) => (crossX < 0 ? idx === 1 || idx === 8 : idx === 4 || idx === 10) && !a.sentOff) ??
        kickTeam.find((a) => idxIsOutfield(a)) ??
        kickTeam[9];
      this.setCommentary(`Throw-in to ${side === 'home' ? this.homeTeam.shortName : this.awayTeam.shortName}.`);
    } else {
      // goal_kick
      spotX = THREE.MathUtils.clamp(crossX, -5.5, 5.5);
      spotZ = side === 'home' ? PITCH_HALF_L - 5.5 : -PITCH_HALF_L + 5.5;
      kicker = kickTeam[0];
      this.setCommentary(`Goal kick for ${side === 'home' ? this.homeTeam.shortName : this.awayTeam.shortName}.`);
    }

    this.ballPos.set(spotX, BALL_RADIUS, spotZ);
    this.ballVel.set(0, 0, 0);
    this.setPieceKicker = kicker;

    if (type === 'corner') {
      const boxGoalZ = side === 'home' ? -PITCH_HALF_L : PITCH_HALF_L;
      const inSign = side === 'home' ? 1 : -1;
      kicker.pos.set(spotX + (spotX > 0 ? 0.9 : -0.9), 0, spotZ + inSign * -0.4);
      kicker.facing = Math.atan2(-spotX, boxGoalZ + inSign * 11 - spotZ);
      kicker.vel.set(0, 0, 0);
      let attSlot = 0;
      kickTeam.forEach((a) => {
        if (a === kicker || a.squadInfo.role === 'GK' || a.sentOff) return;
        if (attSlot < 5) {
          a.pos.set((attSlot - 2) * 3.1, 0, boxGoalZ + inSign * (8.5 + (attSlot % 2) * 3.2));
          a.facing = Math.atan2(-a.pos.x, boxGoalZ - a.pos.z);
          attSlot++;
        } else {
          this.getAnchorForActor(a, a.pos);
        }
        a.vel.set(0, 0, 0);
      });
      defTeam.forEach((a) => {
        if (a.squadInfo.role === 'GK' || a.sentOff) return;
        this.getAnchorForActor(a, a.pos);
        a.pos.z = THREE.MathUtils.lerp(a.pos.z, boxGoalZ + inSign * 10, 0.55);
        a.vel.set(0, 0, 0);
      });
    } else if (type === 'throw_in') {
      const inwardX = spotX > 0 ? -1 : 1;
      kicker.pos.set(spotX - inwardX * 0.65, 0, spotZ);
      kicker.facing = Math.atan2(inwardX, 0);
      kicker.vel.set(0, 0, 0);
      let supportPlaced = false;
      kickTeam.forEach((a) => {
        if (a === kicker || a.squadInfo.role === 'GK' || a.sentOff) return;
        if (!supportPlaced) {
          a.pos.set(spotX + inwardX * 7.5, 0, THREE.MathUtils.clamp(spotZ + (side === 'home' ? -3 : 3), -PITCH_HALF_L + 4, PITCH_HALF_L - 4));
          supportPlaced = true;
        } else {
          this.getAnchorForActor(a, a.pos);
        }
        a.vel.set(0, 0, 0);
      });
      defTeam.forEach((a) => {
        if (a.squadInfo.role === 'GK' || a.sentOff) return;
        this.getAnchorForActor(a, a.pos);
        a.vel.set(0, 0, 0);
      });
    } else {
      const outDir = side === 'home' ? -1 : 1;
      kicker.pos.set(spotX, 0, spotZ - outDir * 1.4);
      kicker.facing = outDir < 0 ? Math.PI : 0;
      kicker.vel.set(0, 0, 0);
      this.allActors.forEach((a) => {
        if (a === kicker || a.sentOff) return;
        this.getAnchorForActor(a, a.pos);
        a.vel.set(0, 0, 0);
      });
    }

    if (side === 'home' && kicker.squadInfo.role !== 'GK') {
      this.activeHomeIndex = kicker.id;
    }

    this.ballMesh.position.copy(this.ballPos);
    this.ballShadow.position.set(this.ballPos.x, 0.015, this.ballPos.z);
    this.phase = 'set_piece';
    this.setPieceTimer = side === 'away' ? 1.15 : 7.0;
    soundEngine.playWhistle(false);
    this.syncAllActorTransforms();
    this.emitHud();
  }

  private executeHomeSetPiece(preferPass = false) {
    if (this.phase !== 'set_piece' || this.setPieceSide !== 'home') return;
    const kicker = this.setPieceKicker ?? this.homeActors[this.activeHomeIndex];
    if (!kicker) return;

    const isPen = this.setPieceType === 'penalty';
    const isRestartPass =
      this.setPieceType === 'throw_in' ||
      this.setPieceType === 'corner' ||
      this.setPieceType === 'goal_kick';

    if ((preferPass || isRestartPass) && !isPen) {
      let rawX = this.input.joyX;
      let rawY = -this.input.joyY;
      if (this.input.left) rawX -= 1;
      if (this.input.right) rawX += 1;
      if (this.input.forward) rawY -= 1;
      if (this.input.backward) rawY += 1;

      let dirX = rawX;
      let dirZ = rawY;
      if (this.cameraMode === 'broadcast') {
        dirX = rawY;
        dirZ = -rawX;
      }
      const dirMag = Math.hypot(dirX, dirZ);
      if (dirMag > 0.1) {
        dirX /= dirMag;
        dirZ /= dirMag;
      } else {
        dirX = Math.sin(kicker.facing);
        dirZ = Math.cos(kicker.facing);
      }

      let bestTarget: ActorState | null = null;
      let bestScore = -Infinity;
      for (let i = 1; i < this.homeActors.length; i++) {
        const mate = this.homeActors[i];
        if (mate === kicker || mate.sentOff) continue;
        const dx = mate.pos.x - this.ballPos.x;
        const dz = mate.pos.z - this.ballPos.z;
        const d = Math.hypot(dx, dz);
        if (d < 3 || d > 62) continue;
        const dot = (dx / d) * dirX + (dz / d) * dirZ;
        const cornerBias = this.setPieceType === 'corner' ? (mate.pos.z < -26 ? 2.5 : -1) : 0;
        const score = dot * 2.2 + cornerBias - d * (this.setPieceType === 'corner' ? 0.01 : 0.024);
        if (score > bestScore) {
          bestScore = score;
          bestTarget = mate;
        }
      }

      if (bestTarget) {
        const tx = bestTarget.pos.x - this.ballPos.x;
        const tz = bestTarget.pos.z - this.ballPos.z;
        const len = Math.hypot(tx, tz) || 1;
        const spd =
          this.setPieceType === 'corner'
            ? THREE.MathUtils.clamp(len * 0.9 + 11, 18, 27)
            : this.setPieceType === 'goal_kick'
              ? THREE.MathUtils.clamp(len * 1.0 + 12, 20, 30)
              : THREE.MathUtils.clamp(len * 1.15 + 9, 13, 24);
        const loft = this.setPieceType === 'corner' ? 5.6 : this.setPieceType === 'goal_kick' ? 4.8 : 2.1;
        kicker.kickTimer = 0.28;
        kicker.shotStyle = 'normal';
        this.ballVel.set((tx / len) * spd, loft, (tz / len) * spd);
        this.activeHomeIndex = bestTarget.id;
        this.lastPasserId = kicker.id;
        this.lastPasserSide = 'home';
        this.passLockTimer = 0.28;
        this.lastTouchSide = 'home';
        this.stats.homePasses += 1;
        this.stats.homePassAttempts = (this.stats.homePassAttempts ?? 0) + 1;
        const label = this.setPieceType;
        this.activeFoul = null;
        this.setPieceType = null;
        this.setPieceSide = null;
        this.phase = 'playing';
        soundEngine.playWhistle(false);
        soundEngine.playKick(0.55);
        this.setCommentary(
          label === 'corner'
            ? `${kicker.squadInfo.name} whips the corner into the mixer!`
            : label === 'throw_in'
              ? `${kicker.squadInfo.name} throws in to ${bestTarget.squadInfo.name}.`
              : `${kicker.squadInfo.name} restarts play to ${bestTarget.squadInfo.name}!`
        );
        this.emitHud();
        return;
      }
    }

    const targetGoalZ = -PITCH_HALF_L;
    const aimBias = THREE.MathUtils.clamp(
      this.input.joyX + (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0),
      -1,
      1
    );
    const gx = aimBias * (GOAL_HALF_W * 0.85) - this.ballPos.x;
    const gz = targetGoalZ - this.ballPos.z;
    const len = Math.hypot(gx, gz) || 1;
    const spd = isPen ? 31 : 27;
    const loft = isPen ? 3.2 : 5.4;

    kicker.kickTimer = 0.34;
    kicker.shotStyle = 'power';
    this.ballVel.set((gx / len) * spd, loft, (gz / len) * spd);
    this.passLockTimer = 0.28;
    this.lastTouchSide = 'home';
    this.stats.homeShots += 1;
    if (isPen) {
      this.stats.homeXG = Number(((this.stats.homeXG ?? 0) + 0.76).toFixed(2));
      this.stats.homeBigChances = (this.stats.homeBigChances ?? 0) + 1;
    }
    this.activeFoul = null;
    this.setPieceType = null;
    this.setPieceSide = null;
    this.phase = 'playing';
    soundEngine.playWhistle(false);
    soundEngine.playKick(0.85);
    this.setCommentary(isPen ? `${kicker.squadInfo.name} steps up and strikes the penalty!` : `Free kick whipped toward goal by ${kicker.squadInfo.name}!`);
    this.emitHud();
  }

  private executeAwaySetPiece() {
    if (this.phase !== 'set_piece' || this.setPieceSide !== 'away') return;
    const kicker = this.setPieceKicker ?? this.awayActors[9];
    const isRestartPass =
      this.setPieceType === 'throw_in' ||
      this.setPieceType === 'corner' ||
      this.setPieceType === 'goal_kick';

    if (isRestartPass) {
      const targetMate =
        this.awayActors.find((a) => !a.sentOff && a !== kicker && a.squadInfo.role !== 'GK' && (this.setPieceType !== 'corner' || a.pos.z > 25)) ??
        this.awayActors[9];
      const tx = targetMate.pos.x - this.ballPos.x;
      const tz = targetMate.pos.z - this.ballPos.z;
      const len = Math.hypot(tx, tz) || 1;
      const spd = this.setPieceType === 'corner' ? 22 : this.setPieceType === 'goal_kick' ? 24 : 16;
      const loft = this.setPieceType === 'corner' ? 5.2 : this.setPieceType === 'goal_kick' ? 4.4 : 2.0;
      kicker.kickTimer = 0.3;
      this.ballVel.set((tx / len) * spd, loft, (tz / len) * spd);
      this.passLockTimer = 0.28;
      this.lastTouchSide = 'away';
      this.lastPasserId = kicker.id;
      this.lastPasserSide = 'away';
      this.stats.awayPasses += 1;
      this.stats.awayPassAttempts = (this.stats.awayPassAttempts ?? 0) + 1;
      this.activeFoul = null;
      this.setPieceType = null;
      this.setPieceSide = null;
      this.phase = 'playing';
      soundEngine.playWhistle(false);
      soundEngine.playKick(0.65);
      this.emitHud();
      return;
    }

    const targetGoalZ = PITCH_HALF_L;
    const gx = (Math.random() - 0.5) * (GOAL_HALF_W * 1.45) - this.ballPos.x;
    const gz = targetGoalZ - this.ballPos.z;
    const len = Math.hypot(gx, gz) || 1;
    const isPen = this.setPieceType === 'penalty';
    const spd = isPen ? 29 : 25;
    const loft = isPen ? 3.0 : 4.8;

    kicker.kickTimer = 0.34;
    this.ballVel.set((gx / len) * spd, loft, (gz / len) * spd);
    this.passLockTimer = 0.28;
    this.lastTouchSide = 'away';
    this.stats.awayShots += 1;
    if (isPen) {
      this.stats.awayXG = Number(((this.stats.awayXG ?? 0) + 0.76).toFixed(2));
    }
    this.activeFoul = null;
    this.setPieceType = null;
    this.setPieceSide = null;
    this.phase = 'playing';
    soundEngine.playWhistle(false);
    soundEngine.playKick(0.8);
    this.emitHud();
  }

  private scheduleNextTick() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void) {
    if (this.disposed) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick() {
    if (this.disposed || this.renderPaused) return;
    const now = performance.now();
    const rawDelta = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const delta = Math.min(rawDelta, 0.05);

    this.elapsedTotal += delta;
    this.cheerIntensity = Math.max(0, this.cheerIntensity - delta * 0.32);

    if (this.commentaryTimer > 0) {
      this.commentaryTimer -= delta;
      if (this.commentaryTimer <= 0) this.commentaryText = null;
    }
    if (this.injuryAlertTimer > 0) {
      this.injuryAlertTimer -= delta;
      if (this.injuryAlertTimer <= 0) this.injuryAlert = null;
    }

    if (this.activeIndicator.visible) {
      this.activeCursor.position.y = 2.38 + Math.sin(this.elapsedTotal * 4.2) * 0.08;
    }

    if (this.phase === 'menu') {
      this.updateShowcaseMode(delta);
    } else if (this.phase === 'penalty') {
      this.updatePenaltyMode(delta);
    } else if (this.isPvpMode && (this.phase === 'playing' || this.phase === 'goal')) {
      this.updatePvpInterpolationMode(delta);
    } else if (this.phase === 'playing') {
      this.updatePlayingMode(delta);
    } else if (this.phase === 'foul_replay') {
      this.updateFoulReplayMode(delta);
    } else if (this.phase === 'referee_cutscene') {
      this.updateRefereeCutsceneMode(delta);
    } else if (this.phase === 'set_piece') {
      this.updateSetPieceMode(delta);
    } else if (this.phase === 'goal') {
      this.updateGoalMode(delta);
    } else if (this.phase === 'goal_replay') {
      this.updateGoalReplayMode(delta);
    } else if (this.phase === 'fulltime') {
      this.updateFullTimeMode(delta);
    } else {
      this.stadium.animate(this.elapsedTotal, delta, this.cheerIntensity);
    }

    if (!this.contextLost) {
      this.renderer.render(this.scene, this.camera);
    }

    this.hudEmitAccum += delta;
    if (this.hudEmitAccum >= 0.065) {
      this.hudEmitAccum = 0;
      if (
        this.phase === 'playing' ||
        this.phase === 'goal' ||
        this.phase === 'goal_replay' ||
        this.phase === 'foul_replay' ||
        this.phase === 'referee_cutscene' ||
        this.phase === 'set_piece' ||
        this.phase === 'halftime' ||
        (this.phase === 'penalty' && this.isTiebreakerShootout)
      ) {
        this.emitHud();
      }
    }

    this.scheduleNextTick();
  }

  private sampleReplayFrame() {
    const actors: ReplayActorPose[] = new Array(this.allActors.length);
    for (let i = 0; i < this.allActors.length; i++) {
      const a = this.allActors[i];
      actors[i] = {
        x: a.pos.x,
        z: a.pos.z,
        f: a.facing,
        spd: Math.hypot(a.vel.x, a.vel.z),
        kick: a.kickTimer,
        tackle: a.tackleTimer,
        fall: a.fallenTimer,
        pull: a.pullingTimer,
        diveDir: a.diveDir,
        diveTimer: a.diveTimer,
      };
    }
    this.replayRing.push({
      bx: this.ballPos.x,
      by: this.ballPos.y,
      bz: this.ballPos.z,
      rx: this.refPos.x,
      rz: this.refPos.z,
      rf: this.refFacing,
      actors,
    });
    if (this.replayRing.length > 90) {
      this.replayRing.shift();
    }
  }

  private updateFoulReplayMode(delta: number) {
    this.replayTimer -= delta;
    this.replayPlayIndex = Math.min(
      this.activeReplayFrames.length - 1,
      this.replayPlayIndex + delta * 18 // 0.55x slow motion replay!
    );
    const frame = this.activeReplayFrames[Math.floor(this.replayPlayIndex)];
    if (frame) {
      this.ballPos.set(frame.bx, frame.by, frame.bz);
      this.ballMesh.position.copy(this.ballPos);
      this.ballShadow.position.set(frame.bx, 0.015, frame.bz);
      this.refPos.set(frame.rx, 0, frame.rz);
      this.refFacing = frame.rf;

      for (let i = 0; i < this.allActors.length; i++) {
        const a = this.allActors[i];
        const pose = frame.actors[i];
        if (!pose || a.sentOff) continue;
        a.pos.set(pose.x, 0, pose.z);
        a.facing = pose.f;
        updatePlayerAnimation(a.rig, {
          speed: pose.spd,
          isSprinting: pose.spd > 10,
          kickTimer: pose.kick,
          tackleTimer: pose.tackle,
          fallenTimer: pose.fall,
          pullingTimer: pose.pull,
          diveDir: pose.diveDir,
          diveTimer: pose.diveTimer,
          celebrate: false,
          elapsed: this.elapsedTotal + a.animOffset,
          delta,
        });
      }
      this.syncAllActorTransforms();
    }

    _camTargetPos.set(this.foulSpot.x + 8.5, 4.2, this.foulSpot.z + 9.5);
    this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-7 * delta));
    _camLookTarget.set(this.foulSpot.x, 1.0, this.foulSpot.z);
    this.camera.lookAt(_camLookTarget);
    this.stadium.animate(this.elapsedTotal, delta, 0.25);

    if (this.replayTimer <= 0) {
      this.finishFoulReplay();
    }
  }

  private updateRefereeCutsceneMode(delta: number) {
    this.cutsceneTimer -= delta;
    const offender = this.foulOffender;
    const victim = this.foulVictim;

    // Referee runs up close to foul spot and raises card while players argue
    if (offender) {
      const targetRefX = offender.pos.x + 1.85;
      const targetRefZ = offender.pos.z + 1.45;
      this.refPos.x = THREE.MathUtils.lerp(this.refPos.x, targetRefX, 1 - Math.exp(-5.5 * delta));
      this.refPos.z = THREE.MathUtils.lerp(this.refPos.z, targetRefZ, 1 - Math.exp(-5.5 * delta));
      this.refFacing = Math.atan2(offender.pos.x - this.refPos.x, offender.pos.z - this.refPos.z);

      offender.facing = Math.atan2(this.refPos.x - offender.pos.x, this.refPos.z - offender.pos.z);
    }

    const showingCard = this.cutsceneTimer < 1.55;
    const cardType = this.activeFoul?.card ?? 'none';

    updatePlayerAnimation(this.refRig, {
      speed: this.cutsceneTimer > 1.7 ? 6 : 0,
      isSprinting: false,
      kickTimer: 0,
      diveDir: 0,
      diveTimer: 0,
      refCardShow: showingCard ? cardType : 'none',
      refSeparate: !showingCard,
      celebrate: false,
      elapsed: this.elapsedTotal,
      delta,
    });

    for (let i = 0; i < this.allActors.length; i++) {
      const a = this.allActors[i];
      if (a.sentOff) continue;
      if (a === victim && a.fallenTimer > 0) a.fallenTimer = Math.max(0, a.fallenTimer - delta * 0.6);
      updatePlayerAnimation(a.rig, {
        speed: 0,
        isSprinting: false,
        kickTimer: 0,
        diveDir: 0,
        diveTimer: 0,
        fallenTimer: a === victim ? a.fallenTimer : 0,
        injured: a.injuredTimer > 0,
        arguing: a === offender && !showingCard,
        celebrate: false,
        elapsed: this.elapsedTotal + a.animOffset,
        delta,
      });
    }
    this.syncAllActorTransforms();

    _camTargetPos.set(this.refPos.x + 2.8, 1.85, this.refPos.z + 3.1);
    this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-6.5 * delta));
    _camLookTarget.set(
      offender ? THREE.MathUtils.lerp(this.refPos.x, offender.pos.x, 0.5) : this.refPos.x,
      1.35,
      offender ? THREE.MathUtils.lerp(this.refPos.z, offender.pos.z, 0.5) : this.refPos.z
    );
    this.camera.lookAt(_camLookTarget);
    this.stadium.animate(this.elapsedTotal, delta, 0.35);

    if (this.cutsceneTimer <= 0) {
      updatePlayerAnimation(this.refRig, {
        speed: 0,
        isSprinting: false,
        kickTimer: 0,
        diveDir: 0,
        diveTimer: 0,
        refCardShow: 'none',
        refSeparate: false,
        celebrate: false,
        elapsed: this.elapsedTotal,
        delta,
      });
      this.enterSetPieceFromFoul();
    }
  }

  private updateSetPieceMode(delta: number) {
    this.setPieceTimer -= delta;
    if (this.setPieceSide === 'away' && this.setPieceTimer <= 0) {
      this.executeAwaySetPiece();
      return;
    }
    if (this.setPieceSide === 'home' && this.setPieceTimer <= 0) {
      this.executeHomeSetPiece();
      return;
    }

    // Rotate kicker aim subtly based on stick/arrows
    if (this.setPieceSide === 'home' && this.setPieceKicker) {
      const aimX = THREE.MathUtils.clamp(
        this.input.joyX + (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0),
        -1,
        1
      );
      const targetX = aimX * (GOAL_HALF_W * 0.85);
      const dx = targetX - this.ballPos.x;
      const dz = -PITCH_HALF_L - this.ballPos.z;
      this.setPieceKicker.facing = Math.atan2(dx, dz);
    }

    this.syncAllActorTransforms();
    for (let i = 0; i < this.allActors.length; i++) {
      const a = this.allActors[i];
      if (a.sentOff) continue;
      updatePlayerAnimation(a.rig, {
        speed: 0,
        isSprinting: false,
        kickTimer: a.kickTimer,
        diveDir: 0,
        diveTimer: 0,
        injured: a.injuredTimer > 0,
        celebrate: false,
        elapsed: this.elapsedTotal + a.animOffset,
        delta,
      });
    }

    // Set-piece behind-the-ball camera for Home free kick / penalty
    if (this.setPieceSide === 'home') {
      _camTargetPos.set(this.ballPos.x, 3.6, this.ballPos.z + 10.5);
      _camLookTarget.set(0, 1.2, -PITCH_HALF_L);
    } else {
      _camTargetPos.set(this.ballPos.x, 4.4, this.ballPos.z - 10.5);
      _camLookTarget.set(0, 1.2, PITCH_HALF_L);
    }
    this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-5.5 * delta));
    this.camera.lookAt(_camLookTarget);
    this.stadium.animate(this.elapsedTotal, delta, 0.2);
  }

  private updateShowcaseMode(delta: number) {
    const orbitAngle = this.elapsedTotal * 0.14;
    const camR = 28;
    _camTargetPos.set(
      Math.sin(orbitAngle) * camR,
      10.5 + Math.sin(this.elapsedTotal * 0.35) * 1.4,
      Math.cos(orbitAngle) * camR
    );
    this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-3 * delta));
    _camLookTarget.set(0, 1.4, 0);
    this.camera.lookAt(_camLookTarget);

    const striker = this.homeActors[9];
    const runAngle = this.elapsedTotal * 0.85;
    striker.pos.set(Math.cos(runAngle) * 3.5, 0, Math.sin(runAngle) * 3.5);
    striker.facing = -runAngle;

    this.ballPos.set(
      striker.pos.x + Math.sin(striker.facing) * 0.75,
      BALL_RADIUS + Math.abs(Math.sin(this.elapsedTotal * 4.5)) * 0.14,
      striker.pos.z + Math.cos(striker.facing) * 0.75
    );
    this.ballMesh.position.copy(this.ballPos);
    this.ballMesh.rotation.x += delta * 4;
    this.ballShadow.position.set(this.ballPos.x, 0.015, this.ballPos.z);

    this.syncAllActorTransforms();

    for (let i = 0; i < this.allActors.length; i++) {
      const a = this.allActors[i];
      updatePlayerAnimation(a.rig, {
        speed: a === striker ? 5.6 : 0,
        isSprinting: false,
        kickTimer: 0,
        diveDir: 0,
        diveTimer: 0,
        celebrate: false,
        elapsed: this.elapsedTotal + a.animOffset,
        delta,
      });
    }

    this.stadium.animate(this.elapsedTotal, delta, 0);
  }

  private updatePenaltyMode(delta: number) {
    const isAwayTiebreaker =
      this.isTiebreakerShootout && this.tiebreakerState?.turn === 'away';
    const striker = isAwayTiebreaker ? this.awayActors[9] : this.homeActors[9];
    const gk = isAwayTiebreaker ? this.homeActors[0] : this.awayActors[0];
    this.homeActors[9].rig.root.visible = !isAwayTiebreaker;
    this.awayActors[0].rig.root.visible = !isAwayTiebreaker;
    this.awayActors[9].rig.root.visible = isAwayTiebreaker;
    this.homeActors[0].rig.root.visible = isAwayTiebreaker;

    _camTargetPos.set(0, 2.7, PENALTY_SPOT_Z + 8.5);
    this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-7 * delta));
    _camLookTarget.set(0, 1.35, -PITCH_HALF_L);
    this.camera.lookAt(_camLookTarget);

    if (this.penaltyPhase === 'aiming') {
      gk.pos.x = Math.sin(this.elapsedTotal * 2.2) * 0.85;
      if (isAwayTiebreaker) {
        this.penaltyTimer -= delta;
        if (this.penaltyTimer <= -1.25) {
          this.penaltyState.aimX = (Math.random() - 0.5) * 1.75;
          this.penaltyState.aimY = 0.28 + Math.random() * 0.55;
          this.penaltyState.power = 0.72 + Math.random() * 0.22;
          this.shootPenalty();
        }
      } else {
        if (this.input.left) this.setPenaltyAim(this.penaltyState.aimX - delta * 1.4, this.penaltyState.aimY, this.penaltyState.power);
        if (this.input.right) this.setPenaltyAim(this.penaltyState.aimX + delta * 1.4, this.penaltyState.aimY, this.penaltyState.power);
        if (this.input.forward) this.setPenaltyAim(this.penaltyState.aimX, this.penaltyState.aimY + delta * 1.2, this.penaltyState.power);
        if (this.input.backward) this.setPenaltyAim(this.penaltyState.aimX, this.penaltyState.aimY - delta * 1.2, this.penaltyState.power);
      }
    } else if (this.penaltyPhase === 'runup') {
      this.penaltyTimer -= delta;
      striker.pos.x = THREE.MathUtils.lerp(striker.pos.x, -0.2, 1 - Math.exp(-8 * delta));
      striker.pos.z = THREE.MathUtils.lerp(striker.pos.z, PENALTY_SPOT_Z + 0.55, 1 - Math.exp(-8 * delta));
      striker.facing = Math.atan2(-striker.pos.x, -1);

      if (this.penaltyTimer <= 0) {
        this.penaltyPhase = 'flight';
        this.penaltyTimer = 1.65;
        striker.kickTimer = 0.34;

        const targetX = this.penaltyState.aimX * (GOAL_HALF_W * 0.96);
        const targetY = 0.35 + this.penaltyState.aimY * (GOAL_HEIGHT - 0.35);
        const dz = -PITCH_HALF_L - PENALTY_SPOT_Z;
        const dx = targetX - this.ballPos.x;
        const takerBoost = this.penaltyTakerCard ? (this.penaltyTakerCard.shooting - 85) * 0.14 : 0;
        const speed = 22 + this.penaltyState.power * 13 + takerBoost;
        const flightTime = Math.hypot(dx, dz) / speed;
        const vy = (targetY - BALL_RADIUS + 0.5 * 19.6 * flightTime * flightTime) / Math.max(0.25, flightTime);

        this.ballVel.set(
          dx / Math.max(0.25, flightTime),
          vy,
          dz / Math.max(0.25, flightTime)
        );
        soundEngine.playKick(this.penaltyState.power);

        let diveChoice: number;
        if (isAwayTiebreaker) {
          diveChoice =
            this.tiebreakerKeeperChoice !== null
              ? this.tiebreakerKeeperChoice
              : Math.random() < 0.45
                ? Math.sign(targetX)
                : -Math.sign(targetX || 1);
          this.tiebreakerKeeperChoice = null;
        } else {
          const gkSkill = this.penaltyGkCard ? Math.min(0.45, Math.max(0.18, (this.penaltyGkCard.defending - 60) / 80)) : 0.36;
          const gkGuess = Math.random();
          diveChoice = Math.sign(targetX);
          if (gkGuess < 1 - gkSkill) {
            diveChoice = gkGuess < 0.14 ? 0 : -Math.sign(targetX || 1);
          }
        }
        gk.diveDir = diveChoice;
        gk.diveTimer = 0.72;
      }
    } else if (this.penaltyPhase === 'flight') {
      this.penaltyTimer -= delta;
      if (gk.diveTimer > 0) {
        gk.diveTimer = Math.max(0, gk.diveTimer - delta);
        const gkSpd = this.penaltyGkCard ? 5.8 + (this.penaltyGkCard.defending - 80) * 0.05 : 5.8;
        gk.pos.x = THREE.MathUtils.clamp(gk.pos.x + gk.diveDir * gkSpd * delta, -GOAL_HALF_W + 0.6, GOAL_HALF_W - 0.6);
      }

      this.ballVel.y -= 19.6 * delta;
      this.ballPos.x += this.ballVel.x * delta;
      this.ballPos.y += this.ballVel.y * delta;
      this.ballPos.z += this.ballVel.z * delta;
      if (this.ballPos.y <= BALL_RADIUS) {
        this.ballPos.y = BALL_RADIUS;
        this.ballVel.y = Math.abs(this.ballVel.y) * 0.48;
      }
      this.ballMesh.position.copy(this.ballPos);
      this.ballMesh.rotation.x -= delta * 14;
      this.ballShadow.position.set(this.ballPos.x, 0.015, this.ballPos.z);

      this.collideGoalPosts(-PITCH_HALF_L);

      if (!this.penaltyShotResolved) {
        if (
          Math.abs(this.ballPos.z - gk.pos.z) < 0.75 &&
          Math.abs(this.ballPos.x - gk.pos.x) < 1.25 &&
          this.ballPos.y < 2.35
        ) {
          this.penaltyShotResolved = true;
          this.ballVel.z = 8;
          this.ballVel.x = gk.diveDir * 5;
          soundEngine.playSave();
          this.recordPenaltyResult('saved', 'SAVED BY KEEPER!', 0);
        } else if (this.ballPos.z < -PITCH_HALF_L - 0.25) {
          this.penaltyShotResolved = true;
          if (Math.abs(this.ballPos.x) < GOAL_HALF_W - 0.1 && this.ballPos.y < GOAL_HEIGHT - 0.1) {
            this.stadium.awayNet.rippleStrength = 1.0;
            this.cheerIntensity = 1.0;
            soundEngine.playGoalRoar();
            const cornerBonus = Math.abs(this.penaltyState.aimX) > 0.68 ? 150 : 0;
            this.recordPenaltyResult('goal', 'GOAL! CLINICAL STRIKE!', 250 + cornerBonus);
          } else {
            this.recordPenaltyResult('miss', 'OFF TARGET!', 0);
          }
        }
      }

      if (this.penaltyTimer <= 0) {
        if (!this.penaltyShotResolved) {
          this.recordPenaltyResult('miss', 'SHOT BLOCKED!', 0);
        }
        this.advancePenaltyRound();
      }
    }

    if (striker.kickTimer > 0) striker.kickTimer = Math.max(0, striker.kickTimer - delta);
    this.syncAllActorTransforms();
    updatePlayerAnimation(striker.rig, {
      speed: this.penaltyPhase === 'runup' ? 7 : 0,
      isSprinting: false,
      kickTimer: striker.kickTimer,
      shotStyle: 'power',
      diveDir: 0,
      diveTimer: 0,
      celebrate:
        this.penaltyShotResolved &&
        (this.isTiebreakerShootout && this.tiebreakerState
          ? isAwayTiebreaker
            ? this.tiebreakerState.resultsAway[Math.max(0, this.tiebreakerState.round - 1)] === 'goal'
            : this.tiebreakerState.resultsHome[Math.max(0, this.tiebreakerState.round - 1)] === 'goal'
          : this.penaltyState.results[Math.max(0, this.penaltyState.round - 1)] === 'goal'),
      elapsed: this.elapsedTotal,
      delta,
    });
    updatePlayerAnimation(gk.rig, {
      speed: 0,
      isSprinting: false,
      kickTimer: 0,
      diveDir: gk.diveDir,
      diveTimer: gk.diveTimer,
      celebrate: false,
      elapsed: this.elapsedTotal,
      delta,
    });
    this.stadium.animate(this.elapsedTotal, delta, this.cheerIntensity);
  }

  private recordPenaltyResult(res: 'goal' | 'saved' | 'miss', statusText: string, pts: number) {
    if (this.isTiebreakerShootout && this.tiebreakerState) {
      const tb = this.tiebreakerState;
      const idx = tb.round - 1;
      const mapped: 'goal' | 'miss' = res === 'goal' ? 'goal' : 'miss';
      if (tb.turn === 'home') {
        while (tb.resultsHome.length <= idx) tb.resultsHome.push('pending');
        tb.resultsHome[idx] = mapped;
        if (mapped === 'goal') tb.homeGoals += 1;
        tb.statusText = `${this.homeTeam.shortName}: ${statusText}`;
      } else {
        while (tb.resultsAway.length <= idx) tb.resultsAway.push('pending');
        tb.resultsAway[idx] = mapped;
        if (mapped === 'goal') tb.awayGoals += 1;
        tb.statusText = `${this.awayTeam.shortName}: ${statusText}`;
      }
      this.penaltyState.statusText = tb.statusText;
      this.emitHud();
      return;
    }

    const idx = this.penaltyState.round - 1;
    this.penaltyState.results[idx] = res;
    if (res === 'goal') this.penaltyState.goals += 1;
    this.penaltyState.points += pts;
    this.penaltyState.statusText = statusText;
    this.onPenaltyUpdate?.({ ...this.penaltyState });
  }

  private advancePenaltyRound() {
    if (this.isTiebreakerShootout && this.tiebreakerState) {
      const tb = this.tiebreakerState;
      if (tb.turn === 'home') {
        tb.turn = 'away';
        tb.statusText = `${this.awayTeam.shortName} stepping up! Choose Keeper Dive (L/C/R)!`;
        this.penaltyPhase = 'aiming';
        this.penaltyShotResolved = false;
        this.penaltyTimer = 0;
        this.ballPos.set(0, BALL_RADIUS, PENALTY_SPOT_Z);
        this.ballVel.set(0, 0, 0);
        this.awayActors[9].pos.set(-0.8, 0, PENALTY_SPOT_Z + 4.2);
        this.awayActors[9].facing = Math.PI;
        this.homeActors[0].pos.set(0, 0, -PITCH_HALF_L + 0.45);
        this.homeActors[0].facing = 0;
        this.homeActors[0].diveDir = 0;
        this.homeActors[0].diveTimer = 0;
        this.penaltyReticle.visible = false;
        this.syncAllActorTransforms();
        this.emitHud();
        return;
      }

      const doneBase = tb.round >= 5;
      const diff = Math.abs(tb.homeGoals - tb.awayGoals);
      if (doneBase && diff > 0) {
        tb.finished = true;
        tb.active = false;
        this.homeScore += tb.homeGoals > tb.awayGoals ? 1 : 0;
        this.awayScore += tb.awayGoals > tb.homeGoals ? 1 : 0;
        tb.statusText =
          tb.homeGoals > tb.awayGoals
            ? `${this.homeTeam.shortName} wins Shootout ${tb.homeGoals}-${tb.awayGoals}!`
            : `${this.awayTeam.shortName} wins Shootout ${tb.awayGoals}-${tb.homeGoals}!`;
        this.isTiebreakerShootout = false;
        this.allActors.forEach((a) => {
          a.rig.root.visible = !a.sentOff;
        });
        this.triggerFullTime();
        return;
      }

      tb.round += 1;
      tb.turn = 'home';
      tb.statusText = `Round ${tb.round} — Aim & Shoot!`;
      this.setupPenaltyRound();
      this.emitHud();
      return;
    }

    if (this.isPracticePenalty) {
      // Infinite replayable practice rounds! Reset dot bar cleanly every 5 kicks
      if (this.penaltyState.round >= 5) {
        this.penaltyState.round = 1;
        this.penaltyState.results = ['pending', 'pending', 'pending', 'pending', 'pending'];
      } else {
        this.penaltyState.round += 1;
      }
      this.penaltyState.isAiming = true;
      this.penaltyState.statusText = `Practice Kick ${this.penaltyState.round} — Aim & Shoot!`;
      this.setupPenaltyRound();
      this.onPenaltyUpdate?.({ ...this.penaltyState });
      return;
    }

    if (this.penaltyState.round >= 5) {
      this.penaltyState.finished = true;
      this.penaltyState.isAiming = false;
      this.penaltyPhase = 'result';
      this.penaltyState.statusText = `Challenge Complete: ${this.penaltyState.goals}/5 Goals!`;
      this.onPenaltyUpdate?.({ ...this.penaltyState });
      this.onPenaltyComplete?.(this.penaltyState.goals, this.penaltyState.points);
    } else {
      this.penaltyState.round += 1;
      this.penaltyState.isAiming = true;
      this.penaltyState.statusText = `Kick ${this.penaltyState.round} of 5 — Aim & Shoot!`;
      this.setupPenaltyRound();
      this.onPenaltyUpdate?.({ ...this.penaltyState });
    }
  }

  private updatePvpInterpolationMode(delta: number) {
    const lerpF = 1 - Math.exp(-18 * delta);

    this.ballPos.lerp(this.ballTargetPos, lerpF);
    this.ballMesh.position.copy(this.ballPos);
    this.ballShadow.position.set(this.ballPos.x, 0.015, this.ballPos.z);

    const horizSpeed = Math.hypot(this.ballVel.x, this.ballVel.z);
    if (horizSpeed > 0.1) {
      _v2.set(this.ballVel.x, 0, this.ballVel.z).normalize();
      _spinAxis.crossVectors(_upAxis, _v2).normalize();
      this.ballMesh.rotateOnWorldAxis(_spinAxis, (horizSpeed * delta) / BALL_RADIUS);
    }

    for (let i = 0; i < this.allActors.length; i++) {
      const a = this.allActors[i];
      a.pos.lerp(a.targetPos, lerpF);
      const spd = Math.hypot(a.vel.x, a.vel.z);
      const celebrate = this.phase === 'goal' && a.side === this.lastScorerSide && !a.rig.isGoalie;
      updatePlayerAnimation(a.rig, {
        speed: spd,
        isSprinting: spd > 10,
        kickTimer: a.kickTimer,
        diveDir: a.diveDir,
        diveTimer: a.diveTimer,
        celebrate,
        elapsed: this.elapsedTotal + a.animOffset,
        delta,
      });
    }

    this.syncAllActorTransforms();

    const controlled =
      this.pvpSide === 'home'
        ? this.homeActors[this.activeHomeIndex]
        : this.awayActors[this.activeHomeIndex];
    const focusX = THREE.MathUtils.lerp(controlled.pos.x, this.ballPos.x, 0.55);
    const focusZ = THREE.MathUtils.lerp(controlled.pos.z, this.ballPos.z, 0.55);
    const dirSign = this.pvpSide === 'home' ? 1 : -1;

    if (this.cameraMode === 'broadcast') {
      _camTargetPos.set(38 * dirSign, 22.5, focusZ * 0.65 + 14 * dirSign);
      _camLookTarget.set(focusX * 0.55, 0.6, focusZ * 0.85);
    } else if (this.cameraMode === 'tactical') {
      _camTargetPos.set(0, 42, focusZ * 0.35 + 32 * dirSign);
      _camLookTarget.set(0, 0, focusZ * 0.55);
    } else {
      _camTargetPos.set(focusX * 0.72, 11.8, focusZ + 19.5 * dirSign);
      _camLookTarget.set(focusX * 0.85, 0.9, focusZ - 8.0 * dirSign);
    }

    this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-6 * delta));
    this.camera.lookAt(_camLookTarget);
    this.stadium.animate(this.elapsedTotal, delta, this.cheerIntensity);
  }

  private updatePlayingMode(delta: number) {
    if (this.matchKind !== 'training') {
      this.matchElapsed += delta;
      const halfDur = this.matchDurationRealSec / 2;
      const totalDur = this.isExtraTime
        ? this.matchDurationRealSec + this.extraTimeDurationSec
        : this.matchDurationRealSec;

      // Half-Time break at 45'
      if (!this.isExtraTime && !this.halfTimeShown && this.matchElapsed >= halfDur) {
        this.halfTimeShown = true;
        this.matchElapsed = halfDur;
        this.phase = 'halftime';
        this.isChargingShot = false;
        soundEngine.playWhistle(true);
        soundEngine.stopCrowdAmbience();
        this.setCommentary('Half-Time whistle! Check the match stats and kick off the second half.', 'high');
        this.emitHud();
        return;
      }

      if (this.matchElapsed >= totalDur) {
        this.matchElapsed = totalDur;
        this.triggerFullTime();
        return;
      }
    }

    if (this.passLockTimer > 0) this.passLockTimer = Math.max(0, this.passLockTimer - delta);
    if (this.boxTouchCooldownHome > 0) this.boxTouchCooldownHome = Math.max(0, this.boxTouchCooldownHome - delta);
    if (this.boxTouchCooldownAway > 0) this.boxTouchCooldownAway = Math.max(0, this.boxTouchCooldownAway - delta);

    if (this.isChargingShot) {
      this.shotChargeTime = Math.min(0.45, this.shotChargeTime + delta);
      if (this.shotChargeTime >= 0.45) {
        this.executePlayerShoot();
      }
    }

    const active = this.homeActors[this.activeHomeIndex];
    let rawX = this.input.joyX;
    let rawY = -this.input.joyY;
    if (this.input.left) rawX -= 1;
    if (this.input.right) rawX += 1;
    if (this.input.forward) rawY -= 1;
    if (this.input.backward) rawY += 1;

    let moveX = rawX;
    let moveZ = rawY;
    if (this.cameraMode === 'broadcast') {
      moveX = rawY;
      moveZ = -rawX;
    }

    const moveMag = Math.hypot(moveX, moveZ);
    if (moveMag > 1) {
      moveX /= moveMag;
      moveZ /= moveMag;
    }

    const isMoving = moveMag > 0.08 && active.fallenTimer <= 0 && active.tackleTimer <= 0;
    const isMatchUp = Boolean(this.input.matchUpPressed) && active.fallenTimer <= 0;
    const canSprint = this.input.sprint && !isMatchUp && isMoving && active.stamina > 0.05 && active.injuredTimer <= 0;
    active.stamina = canSprint
      ? Math.max(0, active.stamina - delta * 0.24)
      : Math.min(1, active.stamina + delta * 0.19);
    this.stamina = active.stamina;

    const injuryFactor = active.injuredTimer > 0 ? 0.78 : 1.0;
    const paceFactor = (1 + (this.homeTeam.ratings.pace - 88) * 0.015) * injuryFactor;
    const maxSpeed = (canSprint ? 14.0 : isMatchUp ? 8.3 : 9.9) * paceFactor;

    if (active.fallenTimer > 0) {
      active.vel.multiplyScalar(Math.exp(-8 * delta));
    } else if (active.tackleTimer > 0 || active.skillTimer > 0) {
      active.vel.multiplyScalar(Math.exp(-2.0 * delta));
    } else if (isMoving) {
      const accel = 1 - Math.exp(-13 * delta);
      active.vel.x = THREE.MathUtils.lerp(active.vel.x, moveX * maxSpeed, accel);
      active.vel.z = THREE.MathUtils.lerp(active.vel.z, moveZ * maxSpeed, accel);

      const targetFacing = isMatchUp
        ? Math.atan2(this.ballPos.x - active.pos.x, this.ballPos.z - active.pos.z)
        : Math.atan2(moveX, moveZ);
      let diff = targetFacing - active.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      active.facing += diff * (1 - Math.exp(-15 * delta));
    } else {
      const decel = 1 - Math.exp(-10 * delta);
      active.vel.x = THREE.MathUtils.lerp(active.vel.x, 0, decel);
      active.vel.z = THREE.MathUtils.lerp(active.vel.z, 0, decel);
      if (isMatchUp) {
        active.facing = Math.atan2(this.ballPos.x - active.pos.x, this.ballPos.z - active.pos.z);
      }
    }

    const activeDist = Math.hypot(this.ballPos.x - active.pos.x, this.ballPos.z - active.pos.z);
    const controlReach = isMatchUp ? 1.72 : 1.25;
    const activeHasControl =
      activeDist < controlReach &&
      this.ballPos.y < 1.15 &&
      active.kickTimer < 0.12 &&
      active.fallenTimer <= 0 &&
      this.passLockTimer <= 0;

    if (activeHasControl) {
      this.lastTouchSide = 'home';
      this.stats.homePossessionSeconds += delta;

      if (
        this.boxTouchCooldownHome <= 0 &&
        Math.abs(this.ballPos.x) <= 16.5 &&
        this.ballPos.z <= -PITCH_HALF_L + 16.5
      ) {
        this.stats.homeBoxTouches = (this.stats.homeBoxTouches ?? 0) + 1;
        this.boxTouchCooldownHome = 1.8;
      }

      // Offside check if receiver just took control of an offside pass!
      if (this.pendingOffsideCheck && this.pendingOffsideCheck.passerSide === 'home' && active.id === this.pendingOffsideCheck.targetId) {
        const chk = this.pendingOffsideCheck;
        this.pendingOffsideCheck = null;
        this.foulSpot.set(chk.spotX, 0, chk.spotZ);
        this.triggerFoul(active, this.awayActors[2], 'offside');
        return;
      }

      const frontX = active.pos.x + Math.sin(active.facing) * 0.82;
      const frontZ = active.pos.z + Math.cos(active.facing) * 0.82;
      const dribbleLerp = 1 - Math.exp(-18 * delta);
      this.ballPos.x = THREE.MathUtils.lerp(this.ballPos.x, frontX, dribbleLerp);
      this.ballPos.z = THREE.MathUtils.lerp(this.ballPos.z, frontZ, dribbleLerp);
      this.ballVel.x = active.vel.x * 1.04;
      this.ballVel.z = active.vel.z * 1.04;
    }

    if (this.pendingOffsideCheck) {
      this.pendingOffsideCheck.timer -= delta;
      if (this.pendingOffsideCheck.timer <= 0) this.pendingOffsideCheck = null;
    }

    this.updateTeamOutfieldAI(this.homeActors, 'home', activeHasControl, delta);
    this.updateGoalkeeperAI(this.homeActors[0], PITCH_HALF_L - 1.2, -1, delta);
    this.updateTeamOutfieldAI(this.awayActors, 'away', activeHasControl, delta);
    this.updateGoalkeeperAI(this.awayActors[0], -PITCH_HALF_L + 1.2, 1, delta);

    // Update Referee dynamic positioning near midfield/play
    const refTargetX = THREE.MathUtils.clamp(this.ballPos.x + (this.ballPos.x > 0 ? -9 : 9), -PITCH_HALF_W + 4, PITCH_HALF_W - 4);
    const refTargetZ = THREE.MathUtils.clamp(this.ballPos.z * 0.82 + 4, -PITCH_HALF_L + 8, PITCH_HALF_L - 8);
    const rdx = refTargetX - this.refPos.x;
    const rdz = refTargetZ - this.refPos.z;
    const rDist = Math.hypot(rdx, rdz);
    if (rDist > 0.5) {
      const rSpd = Math.min(7.8, rDist * 2.2);
      this.refVel.x = THREE.MathUtils.lerp(this.refVel.x, (rdx / rDist) * rSpd, 1 - Math.exp(-6 * delta));
      this.refVel.z = THREE.MathUtils.lerp(this.refVel.z, (rdz / rDist) * rSpd, 1 - Math.exp(-6 * delta));
    } else {
      this.refVel.multiplyScalar(Math.exp(-8 * delta));
    }
    this.refPos.x += this.refVel.x * delta;
    this.refPos.z += this.refVel.z * delta;
    this.refFacing = Math.atan2(this.ballPos.x - this.refPos.x, this.ballPos.z - this.refPos.z);

    for (let i = 0; i < this.allActors.length; i++) {
      const a = this.allActors[i];
      if (a.sentOff) continue;
      if (a.kickTimer > 0) a.kickTimer = Math.max(0, a.kickTimer - delta);
      if (a.tackleTimer > 0) a.tackleTimer = Math.max(0, a.tackleTimer - delta);
      if (a.tackleCooldown > 0) a.tackleCooldown = Math.max(0, a.tackleCooldown - delta);
      if (a.jumpTimer > 0) a.jumpTimer = Math.max(0, a.jumpTimer - delta);
      if (a.pullingTimer > 0) a.pullingTimer = Math.max(0, a.pullingTimer - delta);
      if (a.fallenTimer > 0) a.fallenTimer = Math.max(0, a.fallenTimer - delta);
      if (a.skillTimer > 0) a.skillTimer = Math.max(0, a.skillTimer - delta);
      if (a.skillCooldown > 0) a.skillCooldown = Math.max(0, a.skillCooldown - delta);
      if (a.aiActionCooldown > 0) a.aiActionCooldown = Math.max(0, a.aiActionCooldown - delta);
      if (a.injuredTimer > 0) a.injuredTimer = Math.max(0, a.injuredTimer - delta);

      a.pos.x += a.vel.x * delta;
      a.pos.z += a.vel.z * delta;
      this.clampActorToPitch(a.pos, 1.5);
    }

    this.resolvePlayerCollisions();
    this.updateBallPhysics(delta);
    this.syncAllActorTransforms();

    for (let i = 0; i < this.allActors.length; i++) {
      const a = this.allActors[i];
      if (a.sentOff) continue;
      const spd = Math.hypot(a.vel.x, a.vel.z);
      const isUser = a === active;
      updatePlayerAnimation(a.rig, {
        speed: spd,
        isSprinting: isUser ? canSprint : spd > 8.6,
        kickTimer: a.kickTimer,
        shotStyle: a.shotStyle,
        diveDir: a.diveDir,
        diveTimer: a.diveTimer,
        tackleTimer: a.tackleTimer,
        jumpTimer: a.jumpTimer,
        pullingTimer: a.pullingTimer,
        fallenTimer: a.fallenTimer,
        skillTimer: a.skillTimer,
        isMatchUp: isUser && isMatchUp,
        injured: a.injuredTimer > 0,
        celebrate: false,
        elapsed: this.elapsedTotal + a.animOffset,
        delta,
      });
    }

    updatePlayerAnimation(this.refRig, {
      speed: Math.hypot(this.refVel.x, this.refVel.z),
      isSprinting: false,
      kickTimer: 0,
      diveDir: 0,
      diveTimer: 0,
      celebrate: false,
      elapsed: this.elapsedTotal,
      delta,
    });

    this.replaySampleAccum += delta;
    if (this.replaySampleAccum >= 0.033) {
      this.replaySampleAccum = 0;
      this.sampleReplayFrame();
    }

    this.updateMatchCamera(delta);
    this.stadium.animate(this.elapsedTotal, delta, this.cheerIntensity);
  }

  private updateTeamOutfieldAI(
    teamActors: ActorState[],
    side: 'home' | 'away',
    activeUserHasBall: boolean,
    delta: number
  ) {
    const diffMult = this.difficulty === 'easy' ? 0.78 : this.difficulty === 'hard' ? 1.15 : 0.96;

    let closestIdx = -1;
    let closestDist = Infinity;
    for (let i = 1; i < teamActors.length; i++) {
      const a = teamActors[i];
      if (a.sentOff || a.fallenTimer > 0) continue;
      if (side === 'home' && i === this.activeHomeIndex) continue;
      const d = Math.hypot(a.pos.x - this.ballPos.x, a.pos.z - this.ballPos.z);
      if (d < closestDist) {
        closestDist = d;
        closestIdx = i;
      }
    }

    const ballShiftZ = THREE.MathUtils.clamp(this.ballPos.z * 0.45, -22, 22);
    const ballShiftX = THREE.MathUtils.clamp(this.ballPos.x * 0.25, -8, 8);

    for (let i = 1; i < teamActors.length; i++) {
      const a = teamActors[i];
      if (a.sentOff || a.fallenTimer > 0) continue;
      if (side === 'home' && i === this.activeHomeIndex) continue;

      const distBall = Math.hypot(this.ballPos.x - a.pos.x, this.ballPos.z - a.pos.z);

      if (
        side === 'home' &&
        !activeUserHasBall &&
        this.passLockTimer <= 0 &&
        distBall < 1.1 &&
        this.ballPos.y < 1.15
      ) {
        this.activeHomeIndex = i;
        continue;
      }

      const awayControlsBall =
        side === 'away' &&
        !activeUserHasBall &&
        this.passLockTimer <= 0 &&
        distBall < 1.1 &&
        this.ballPos.y < 1.1 &&
        a.tackleCooldown <= 0;

      if (awayControlsBall) {
        this.lastTouchSide = 'away';
        this.stats.awayPossessionSeconds += delta;

        if (
          this.boxTouchCooldownAway <= 0 &&
          Math.abs(this.ballPos.x) <= 16.5 &&
          this.ballPos.z >= PITCH_HALF_L - 16.5
        ) {
          this.stats.awayBoxTouches = (this.stats.awayBoxTouches ?? 0) + 1;
          this.boxTouchCooldownAway = 1.8;
        }

        const goalX = THREE.MathUtils.clamp(a.pos.x * 0.5, -10, 10);
        const dx = goalX - a.pos.x;
        const dz = PITCH_HALF_L - 8 - a.pos.z;
        const len = Math.hypot(dx, dz) || 1;
        const dribbleSpeed = (8.4 * diffMult) * (a.injuredTimer > 0 ? 0.78 : 1);

        a.vel.x = THREE.MathUtils.lerp(a.vel.x, (dx / len) * dribbleSpeed, 1 - Math.exp(-8 * delta));
        a.vel.z = THREE.MathUtils.lerp(a.vel.z, (dz / len) * dribbleSpeed, 1 - Math.exp(-8 * delta));
        a.facing = Math.atan2(a.vel.x, a.vel.z);

        const fx = a.pos.x + Math.sin(a.facing) * 0.78;
        const fz = a.pos.z + Math.cos(a.facing) * 0.78;
        this.ballPos.x = THREE.MathUtils.lerp(this.ballPos.x, fx, 1 - Math.exp(-14 * delta));
        this.ballPos.z = THREE.MathUtils.lerp(this.ballPos.z, fz, 1 - Math.exp(-14 * delta));
        this.ballVel.x = a.vel.x;
        this.ballVel.z = a.vel.z;

        if (a.pos.z > 22 && a.aiActionCooldown <= 0) {
          a.aiActionCooldown = this.difficulty === 'hard' ? 1.5 : 2.3;
          a.kickTimer = 0.32;
          a.shotStyle = 'power';
          a.tackleCooldown = 0.75;
          this.passLockTimer = 0.28;
          const spread = this.difficulty === 'easy' ? 2.1 : this.difficulty === 'hard' ? 1.25 : 1.55;
          const aimX = (Math.random() - 0.5) * (GOAL_HALF_W * spread) - this.ballPos.x;
          const aimZ = PITCH_HALF_L - this.ballPos.z;
          const sLen = Math.hypot(aimX, aimZ) || 1;
          const sSpd = (22 + Math.random() * 6) * diffMult;
          this.ballVel.set((aimX / sLen) * sSpd, 3.0 + Math.random() * 2.5, (aimZ / sLen) * sSpd);
          this.stats.awayShots += 1;
          this.stats.awayOnTarget += 1;
          const xg = this.computeShotXG(this.ballPos.x, this.ballPos.z, PITCH_HALF_L);
          this.stats.awayXG = Number(((this.stats.awayXG ?? 0) + xg).toFixed(2));
          if (xg >= 0.24) {
            this.stats.awayBigChances = (this.stats.awayBigChances ?? 0) + 1;
            this.pendingBigChanceSide = 'away';
          }
          soundEngine.playKick(0.7);
        } else if (a.pos.z <= 22 && a.aiActionCooldown <= 0 && Math.random() < 0.025 * diffMult) {
          this.stats.awayPassAttempts = (this.stats.awayPassAttempts ?? 0) + 1;
          let targetMate: ActorState | null = null;
          let bestZ = a.pos.z + 4;
          for (let j = 1; j < this.awayActors.length; j++) {
            const m = this.awayActors[j];
            if (!m.sentOff && m !== a && m.pos.z > bestZ) {
              bestZ = m.pos.z;
              targetMate = m;
            }
          }
          if (targetMate) {
            a.aiActionCooldown = 1.8;
            a.kickTimer = 0.28;
            a.tackleCooldown = 0.6;
            this.passLockTimer = 0.26;
            const px = targetMate.pos.x - this.ballPos.x;
            const pz = targetMate.pos.z - this.ballPos.z;
            const pLen = Math.hypot(px, pz) || 1;
            const pSpd = THREE.MathUtils.clamp(pLen * 1.1 + 8, 13, 24);
            this.ballVel.set((px / pLen) * pSpd, 1.1, (pz / pLen) * pSpd);
            this.lastPasserId = a.id - 11;
            this.lastPasserSide = 'away';
            this.stats.awayPasses += 1;
            soundEngine.playKick(0.45);
          }
        }
        continue;
      }

      if (side === 'home') {
        this.getHomeAnchor(a.squadInfo, _v1);
      } else {
        this.getAwayAnchor(a.squadInfo, _v1);
      }

      let targetX = _v1.x + ballShiftX;
      let targetZ = _v1.z + ballShiftZ;
      let moveSpeed = 7.4 * (side === 'away' ? diffMult : 1) * (a.injuredTimer > 0 ? 0.78 : 1);

      const shouldPress =
        i === closestIdx &&
        (side === 'away' || (!activeUserHasBall && closestDist < 16));

      if (shouldPress) {
        targetX = this.ballPos.x;
        targetZ = this.ballPos.z;
        moveSpeed = 8.4 * (side === 'away' ? diffMult : 1) * (a.injuredTimer > 0 ? 0.78 : 1);

        const activeUser = this.homeActors[this.activeHomeIndex];
        const skillActive = Boolean(activeUser && activeUser.skillTimer > 0);
        if (side === 'away' && activeUserHasBall && !skillActive && distBall < 1.05 && a.tackleCooldown <= 0 && this.matchKind !== 'training') {
          a.tackleCooldown = this.difficulty === 'easy' ? 2.4 : this.difficulty === 'hard' ? 1.25 : 1.7;
          // AI commits occasional fouls (shirt pull, trip, or late slide) when pressing hard!
          const foulRoll = Math.random();
          const foulThreshold = this.difficulty === 'hard' ? 0.19 : this.difficulty === 'medium' ? 0.14 : 0.08;
          if (foulRoll < foulThreshold && activeUser && !activeUser.sentOff) {
            const foulKinds: FoulType[] = ['shirt_pull', 'tripping', 'late_tackle', 'normal'];
            const chosen = foulKinds[Math.floor(Math.random() * foulKinds.length)];
            if (chosen === 'late_tackle') a.tackleTimer = 0.4;
            this.triggerFoul(a, activeUser, chosen);
            return;
          }

          this.passLockTimer = 0.25;
          this.ballVel.x += (Math.random() - 0.5) * 7;
          this.ballVel.z += 6.5;
          soundEngine.playTackle(false);
        }
      }

      targetX = THREE.MathUtils.clamp(targetX, -PITCH_HALF_W + 2, PITCH_HALF_W - 2);
      targetZ = THREE.MathUtils.clamp(targetZ, -PITCH_HALF_L + 3, PITCH_HALF_L - 3);

      const dx = targetX - a.pos.x;
      const dz = targetZ - a.pos.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 0.65) {
        const vx = (dx / dist) * Math.min(moveSpeed, dist * 3.2);
        const vz = (dz / dist) * Math.min(moveSpeed, dist * 3.2);
        const lerpF = 1 - Math.exp(-7 * delta);
        a.vel.x = THREE.MathUtils.lerp(a.vel.x, vx, lerpF);
        a.vel.z = THREE.MathUtils.lerp(a.vel.z, vz, lerpF);
        a.facing = Math.atan2(dx, dz);
      } else {
        const stopF = 1 - Math.exp(-9 * delta);
        a.vel.x = THREE.MathUtils.lerp(a.vel.x, 0, stopF);
        a.vel.z = THREE.MathUtils.lerp(a.vel.z, 0, stopF);
        a.facing = Math.atan2(this.ballPos.x - a.pos.x, this.ballPos.z - a.pos.z);
      }
    }
  }

  private updateGoalkeeperAI(
    gk: ActorState,
    homeZ: number,
    lookDirZ: 1 | -1,
    delta: number
  ) {
    if (gk.diveTimer > 0) {
      gk.diveTimer = Math.max(0, gk.diveTimer - delta);
      if (gk.diveTimer === 0) gk.diveDir = 0;
    }

    const gkDiff = gk.side === 'away'
      ? (this.difficulty === 'easy' ? 0.72 : this.difficulty === 'hard' ? 1.18 : 0.95)
      : 1.0;

    let targetX = THREE.MathUtils.clamp(this.ballPos.x * 0.78, -GOAL_HALF_W + 0.65, GOAL_HALF_W - 0.65);
    const ballMovingTowardGoal = lookDirZ === 1 ? this.ballVel.z < -6 : this.ballVel.z > 6;
    const distZ = Math.abs(this.ballPos.z - homeZ);

    if (ballMovingTowardGoal && distZ < 28) {
      const t = (homeZ - this.ballPos.z) / this.ballVel.z;
      if (t > 0 && t < 1.25) {
        const predX = THREE.MathUtils.clamp(
          this.ballPos.x + this.ballVel.x * t,
          -GOAL_HALF_W + 0.5,
          GOAL_HALF_W - 0.5
        );
        targetX = predX;
        if (Math.abs(predX - gk.pos.x) > 1.1 && gk.diveTimer <= 0 && t < 0.45) {
          gk.diveDir = Math.sign(predX - gk.pos.x);
          gk.diveTimer = 0.55;
        }
      }
    }

    const dx = targetX - gk.pos.x;
    const maxGkSpd = 8.6 * gkDiff;
    const vx = THREE.MathUtils.clamp(dx * 6.8 * gkDiff, -maxGkSpd, maxGkSpd);
    gk.vel.x = vx;
    gk.vel.z = 0;
    gk.pos.x += vx * delta;
    gk.pos.z = homeZ;
    gk.facing = lookDirZ === 1 ? 0 : Math.PI;

    const distBallX = Math.abs(this.ballPos.x - gk.pos.x);
    const distBallZ = Math.abs(this.ballPos.z - gk.pos.z);
    const reachX = (gk.diveTimer > 0 ? 1.45 : 0.85) * Math.min(1.08, gkDiff);

    if (distBallX < reachX && distBallZ < 0.9 && this.ballPos.y < 2.3) {
      const incoming = lookDirZ === 1 ? this.ballVel.z < -1.5 : this.ballVel.z > 1.5;
      if (incoming || distBallZ < 0.65) {
        const sideSign = this.ballPos.x >= gk.pos.x ? 1 : -1;
        this.ballVel.x = sideSign * (6.5 + Math.random() * 5.0);
        this.ballVel.y = 3.5 + Math.random() * 2.2;
        this.ballVel.z = lookDirZ * (14.5 + Math.random() * 5.5);
        this.ballPos.z = homeZ + lookDirZ * 0.95;
        this.passLockTimer = 0.25;
        if (gk.side === 'home') this.homePerf[0].saves += 1;
        else this.awayPerf[0].saves += 1;
        if (this.pendingBigChanceSide) {
          if (this.pendingBigChanceSide === 'home') {
            this.stats.homeBigChancesMissed = (this.stats.homeBigChancesMissed ?? 0) + 1;
          } else {
            this.stats.awayBigChancesMissed = (this.stats.awayBigChancesMissed ?? 0) + 1;
          }
          this.pendingBigChanceSide = null;
        }
        soundEngine.playSave();
        this.setCommentary(`Big fingertip save by ${gk.squadInfo.name}!`);
      }
    }
  }

  private resolvePlayerCollisions() {
    const minDist = 0.86;
    const minDistSq = minDist * minDist;
    const count = this.allActors.length;

    for (let i = 0; i < count; i++) {
      const a = this.allActors[i];
      if (a.sentOff) continue;
      for (let j = i + 1; j < count; j++) {
        const b = this.allActors[j];
        if (b.sentOff) continue;
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < minDistSq && dSq > 0.0001) {
          const d = Math.sqrt(dSq);
          const overlap = (minDist - d) * 0.5;
          const nx = dx / d;
          const nz = dz / d;
          a.pos.x -= nx * overlap;
          a.pos.z -= nz * overlap;
          b.pos.x += nx * overlap;
          b.pos.z += nz * overlap;
        }
      }
    }
  }

  private updateBallPhysics(delta: number) {
    if (this.ballPos.y > BALL_RADIUS || this.ballVel.y > 0) {
      this.ballVel.y -= 19.6 * delta;
      if (Math.abs(this.ballSpinCurve) > 0.05 && this.ballPos.y > BALL_RADIUS + 0.05) {
        // Magnus lateral bend on finesse/power strikes
        this.ballVel.x += -this.ballVel.z * this.ballSpinCurve * 0.028 * delta;
      }
    }

    this.ballPos.x += this.ballVel.x * delta;
    this.ballPos.y += this.ballVel.y * delta;
    this.ballPos.z += this.ballVel.z * delta;

    if (this.ballPos.y <= BALL_RADIUS) {
      this.ballPos.y = BALL_RADIUS;
      this.ballVel.y = this.ballVel.y < -2.2 ? -this.ballVel.y * 0.54 : 0;
      this.ballSpinCurve *= 0.45;
      const turfDrag = Math.exp((this.weatherPreset === 'rain' ? -1.12 : -1.45) * delta);
      this.ballVel.x *= turfDrag;
      this.ballVel.z *= turfDrag;
    } else {
      const airDrag = Math.exp(-0.26 * delta);
      this.ballVel.x *= airDrag;
      this.ballVel.z *= airDrag;
    }

    const horizSpeed = Math.hypot(this.ballVel.x, this.ballVel.z);
    if (horizSpeed > 0.08) {
      _v2.set(this.ballVel.x, 0, this.ballVel.z).normalize();
      _spinAxis.crossVectors(_upAxis, _v2).normalize();
      this.ballMesh.rotateOnWorldAxis(_spinAxis, (horizSpeed * delta) / BALL_RADIUS);
    }

    if (horizSpeed > 9 && this.passLockTimer <= 0 && this.ballPos.y < 1.65) {
      for (let i = 0; i < this.allActors.length; i++) {
        const a = this.allActors[i];
        if (a.squadInfo.role === 'GK' || a.sentOff) continue;
        const dx = this.ballPos.x - a.pos.x;
        const dz = this.ballPos.z - a.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.55 && dist > 0.001) {
          const nx = dx / dist;
          const nz = dz / dist;
          this.ballPos.x = a.pos.x + nx * 0.56;
          this.ballPos.z = a.pos.z + nz * 0.56;
          this.ballVel.x = nx * horizSpeed * 0.45;
          this.ballVel.z = nz * horizSpeed * 0.45;
          soundEngine.playKick(0.3);
          break;
        }
      }
    }

    this.collideGoalPosts(-PITCH_HALF_L);
    this.collideGoalPosts(PITCH_HALF_L);

    if (
      this.ballPos.z < -PITCH_HALF_L - 0.18 &&
      Math.abs(this.ballPos.x) < GOAL_HALF_W - 0.12 &&
      this.ballPos.y < GOAL_HEIGHT - 0.1
    ) {
      this.handleGoalScored('home');
      return;
    }
    if (
      this.ballPos.z > PITCH_HALF_L + 0.18 &&
      Math.abs(this.ballPos.x) < GOAL_HALF_W - 0.12 &&
      this.ballPos.y < GOAL_HEIGHT - 0.1
    ) {
      this.handleGoalScored('away');
      return;
    }

    if (this.matchKind !== 'training') {
      if (Math.abs(this.ballPos.x) > PITCH_HALF_W + 0.24) {
        const throwSide: 'home' | 'away' = this.lastTouchSide === 'home' ? 'away' : 'home';
        this.enterOutOfBoundsSetPiece('throw_in', throwSide, this.ballPos.x, this.ballPos.z);
        return;
      }
      if (
        this.ballPos.z < -PITCH_HALF_L - 0.24 &&
        (Math.abs(this.ballPos.x) >= GOAL_HALF_W || this.ballPos.y >= GOAL_HEIGHT)
      ) {
        const isCorner = this.lastTouchSide === 'away';
        this.enterOutOfBoundsSetPiece(
          isCorner ? 'corner' : 'goal_kick',
          isCorner ? 'home' : 'away',
          this.ballPos.x,
          -PITCH_HALF_L
        );
        return;
      }
      if (
        this.ballPos.z > PITCH_HALF_L + 0.24 &&
        (Math.abs(this.ballPos.x) >= GOAL_HALF_W || this.ballPos.y >= GOAL_HEIGHT)
      ) {
        const isCorner = this.lastTouchSide === 'home';
        this.enterOutOfBoundsSetPiece(
          isCorner ? 'corner' : 'goal_kick',
          isCorner ? 'away' : 'home',
          this.ballPos.x,
          PITCH_HALF_L
        );
        return;
      }
    } else {
      if (Math.abs(this.ballPos.x) > PITCH_HALF_W + 0.8) {
        this.ballPos.x = Math.sign(this.ballPos.x) * (PITCH_HALF_W + 0.8);
        this.ballVel.x = -this.ballVel.x * 0.65;
      }
      if (Math.abs(this.ballPos.z) > PITCH_HALF_L + 0.8 && Math.abs(this.ballPos.x) >= GOAL_HALF_W) {
        this.ballPos.z = Math.sign(this.ballPos.z) * (PITCH_HALF_L + 0.8);
        this.ballVel.z = -this.ballVel.z * 0.65;
      }
    }

    this.ballMesh.position.copy(this.ballPos);
    this.ballShadow.position.set(this.ballPos.x, 0.015, this.ballPos.z);
    const heightScale = Math.max(0.45, 1 - this.ballPos.y * 0.12);
    this.ballShadow.scale.setScalar(heightScale);
  }

  private collideGoalPosts(goalZ: number) {
    const postRadius = 0.1 + BALL_RADIUS;
    const postsX = [-GOAL_HALF_W, GOAL_HALF_W];

    if (this.ballPos.y < GOAL_HEIGHT + BALL_RADIUS) {
      for (const px of postsX) {
        const dx = this.ballPos.x - px;
        const dz = this.ballPos.z - goalZ;
        const dist = Math.hypot(dx, dz);
        if (dist < postRadius && dist > 0.0001) {
          const nx = dx / dist;
          const nz = dz / dist;
          this.ballPos.x = px + nx * postRadius;
          this.ballPos.z = goalZ + nz * postRadius;
          const dot = this.ballVel.x * nx + this.ballVel.z * nz;
          if (dot < 0) {
            this.ballVel.x -= 1.75 * dot * nx;
            this.ballVel.z -= 1.75 * dot * nz;
            soundEngine.playPostClang();
          }
        }
      }
    }

    if (Math.abs(this.ballPos.x) <= GOAL_HALF_W + BALL_RADIUS) {
      const dy = this.ballPos.y - GOAL_HEIGHT;
      const dz = this.ballPos.z - goalZ;
      const dist = Math.hypot(dy, dz);
      if (dist < postRadius && dist > 0.0001) {
        const ny = dy / dist;
        const nz = dz / dist;
        this.ballPos.y = GOAL_HEIGHT + ny * postRadius;
        this.ballPos.z = goalZ + nz * postRadius;
        const dot = this.ballVel.y * ny + this.ballVel.z * nz;
        if (dot < 0) {
          this.ballVel.y -= 1.75 * dot * ny;
          this.ballVel.z -= 1.75 * dot * nz;
          soundEngine.playPostClang();
        }
      }
    }
  }

  private handleGoalScored(side: 'home' | 'away') {
    this.phase = 'goal';
    this.goalTimer = 2.15;
    this.isChargingShot = false;
    this.shotChargeTime = 0;
    this.ballSpinCurve = 0;
    this.lastScorerSide = side;
    this.cheerIntensity = 1.0;
    this.pendingBigChanceSide = null;
    this.goalMinute = this.isExtraTime
      ? 90 + Math.min(30, Math.floor(((this.matchElapsed - this.matchDurationRealSec) / this.extraTimeDurationSec) * 30))
      : Math.min(90, Math.floor((this.matchElapsed / this.matchDurationRealSec) * 90));
    this.goalReplayFrames = this.replayRing.slice(-Math.min(72, this.replayRing.length));
    this.stadium.triggerGoalSparks(side);

    if (side === 'home') {
      this.homeScore += 1;
      this.stats.homeGoals += 1;
      if (this.matchKind === 'training') this.trainingStats.goals += 1;
      this.stadium.awayNet.rippleStrength = 1.0;
      const scorer = this.homeActors[this.activeHomeIndex];
      this.goalScorerActor = scorer;
      if (this.homePerf[scorer.id]) this.homePerf[scorer.id].goals += 1;
      if (this.lastPasserSide === 'home' && this.lastPasserId !== null && this.lastPasserId !== scorer.id && this.homePerf[this.lastPasserId]) {
        this.homePerf[this.lastPasserId].assists += 1;
      }
      this.goalScorerName = scorer.squadInfo.name;
      this.goalScorerNumber = scorer.squadInfo.number;
      this.goalBannerText = `${this.homeTeam.name.toUpperCase()} — #${scorer.squadInfo.number} ${scorer.squadInfo.name.toUpperCase()}`;
      this.setCommentary(`GOAL! ${scorer.squadInfo.name} buries it into the back of the net!`, 'high');
    } else {
      this.awayScore += 1;
      this.stats.awayGoals += 1;
      this.stadium.homeNet.rippleStrength = 1.0;
      const scorer = this.awayActors[9];
      this.goalScorerActor = scorer;
      if (this.awayPerf[9]) this.awayPerf[9].goals += 1;
      this.goalScorerName = scorer.squadInfo.name;
      this.goalScorerNumber = scorer.squadInfo.number;
      this.goalBannerText = `${this.awayTeam.name.toUpperCase()} — #${scorer.squadInfo.number} ${scorer.squadInfo.name.toUpperCase()}`;
      this.setCommentary(`Goal for ${this.awayTeam.shortName}!`, 'high');
    }

    this.ballVel.multiplyScalar(0.22);
    this.activeIndicator.visible = false;
    soundEngine.playWhistle(false);
    soundEngine.playGoalRoar();
    this.emitHud();
  }

  private updateGoalMode(delta: number) {
    this.goalTimer -= delta;

    this.ballPos.x += this.ballVel.x * delta;
    this.ballPos.y = Math.max(BALL_RADIUS, this.ballPos.y + this.ballVel.y * delta);
    this.ballPos.z += this.ballVel.z * delta;
    if (this.ballPos.y > BALL_RADIUS) this.ballVel.y -= 18 * delta;
    else this.ballVel.y = 0;

    const zClamp = PITCH_HALF_L + GOAL_DEPTH - BALL_RADIUS * 1.4;
    this.ballPos.z = THREE.MathUtils.clamp(this.ballPos.z, -zClamp, zClamp);
    this.ballPos.x = THREE.MathUtils.clamp(this.ballPos.x, -GOAL_HALF_W + 0.3, GOAL_HALF_W - 0.3);
    this.ballVel.multiplyScalar(Math.exp(-4 * delta));
    this.ballMesh.position.copy(this.ballPos);
    this.ballShadow.position.set(this.ballPos.x, 0.015, this.ballPos.z);

    const scorer =
      this.goalScorerActor ??
      (this.lastScorerSide === 'home' ? this.homeActors[this.activeHomeIndex] : this.awayActors[9]);

    for (let i = 0; i < this.allActors.length; i++) {
      const a = this.allActors[i];
      if (a.sentOff) continue;
      let spd = 0;
      let celebrate = false;

      if (a.side === this.lastScorerSide && a.squadInfo.role !== 'GK') {
        if (a === scorer) {
          celebrate = true;
        } else {
          const dx = scorer.pos.x - a.pos.x;
          const dz = scorer.pos.z - a.pos.z;
          const d = Math.hypot(dx, dz);
          if (d > 2.4 && d < 28) {
            spd = 8.4;
            a.pos.x += (dx / d) * spd * delta;
            a.pos.z += (dz / d) * spd * delta;
            a.facing = Math.atan2(dx, dz);
          } else {
            celebrate = d <= 2.8;
            a.facing = Math.atan2(dx, dz);
          }
        }
      }

      updatePlayerAnimation(a.rig, {
        speed: spd,
        isSprinting: spd > 7.5,
        kickTimer: 0,
        diveDir: 0,
        diveTimer: 0,
        celebrate,
        celebrateVariant: a.id,
        elapsed: this.elapsedTotal + a.animOffset,
        delta,
      });
    }
    this.syncAllActorTransforms();

    _camTargetPos.set(
      scorer.pos.x + 4.8,
      2.6,
      scorer.pos.z + (this.lastScorerSide === 'home' ? 6.2 : -6.2)
    );
    this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-5.0 * delta));
    _camLookTarget.set(scorer.pos.x, 1.25, scorer.pos.z);
    this.camera.lookAt(_camLookTarget);

    this.stadium.animate(this.elapsedTotal, delta, this.cheerIntensity);

    if (this.goalTimer <= 0) {
      if (!this.isPvpMode && this.goalReplayFrames.length >= 10) {
        this.phase = 'goal_replay';
        this.replayTimer = 2.45;
        this.replayPlayIndex = 0;
        this.emitHud();
      } else {
        this.finishGoalReplay();
      }
    }
  }

  private updateGoalReplayMode(delta: number) {
    this.replayTimer -= delta;
    this.replayPlayIndex = Math.min(
      this.goalReplayFrames.length - 1,
      this.replayPlayIndex + delta * 18
    );
    const frame = this.goalReplayFrames[Math.floor(this.replayPlayIndex)];
    if (frame) {
      this.ballPos.set(frame.bx, frame.by, frame.bz);
      this.ballMesh.position.copy(this.ballPos);
      this.ballShadow.position.set(frame.bx, 0.015, frame.bz);
      this.refPos.set(frame.rx, 0, frame.rz);
      this.refFacing = frame.rf;

      for (let i = 0; i < this.allActors.length; i++) {
        const a = this.allActors[i];
        const pose = frame.actors[i];
        if (!pose || a.sentOff) continue;
        a.pos.set(pose.x, 0, pose.z);
        a.facing = pose.f;
        updatePlayerAnimation(a.rig, {
          speed: pose.spd,
          isSprinting: pose.spd > 10,
          kickTimer: pose.kick,
          tackleTimer: pose.tackle,
          fallenTimer: pose.fall,
          pullingTimer: pose.pull,
          diveDir: pose.diveDir,
          diveTimer: pose.diveTimer,
          celebrate: false,
          elapsed: this.elapsedTotal + a.animOffset,
          delta,
        });
      }
      this.syncAllActorTransforms();
    }

    const goalZ = this.lastScorerSide === 'home' ? -PITCH_HALF_L : PITCH_HALF_L;
    const camDir = this.lastScorerSide === 'home' ? 1 : -1;
    _camTargetPos.set(
      THREE.MathUtils.clamp(this.ballPos.x * 0.5 + 11.5, -24, 24),
      5.2,
      goalZ + camDir * 15.5
    );
    this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-6.5 * delta));
    _camLookTarget.set(this.ballPos.x, Math.max(0.8, this.ballPos.y), this.ballPos.z);
    this.camera.lookAt(_camLookTarget);
    this.stadium.animate(this.elapsedTotal, delta, 0.75);

    if (this.replayTimer <= 0) {
      this.finishGoalReplay();
    }
  }

  private finishGoalReplay() {
    this.goalBannerText = null;
    this.goalScorerName = null;
    this.goalScorerNumber = null;
    this.goalReplayFrames = [];
    this.resetKickoffPositions();
    this.phase = 'playing';
    soundEngine.playWhistle(false);
    this.emitHud();
  }

  private updateMatchCamera(delta: number) {
    const active = this.homeActors[this.activeHomeIndex];
    const focusX = THREE.MathUtils.lerp(active.pos.x, this.ballPos.x, 0.55);
    const focusZ = THREE.MathUtils.lerp(active.pos.z, this.ballPos.z, 0.55);

    if (this.cameraMode === 'broadcast') {
      _camTargetPos.set(38, 22.5, focusZ * 0.65 + 14);
      _camLookTarget.set(focusX * 0.55, 0.6, focusZ * 0.85);
    } else if (this.cameraMode === 'action') {
      _camTargetPos.set(focusX * 0.72, 11.8, focusZ + 19.5);
      _camLookTarget.set(focusX * 0.85, 0.9, focusZ - 8.0);
    } else {
      _camTargetPos.set(0, 42, focusZ * 0.35 + 32);
      _camLookTarget.set(0, 0, focusZ * 0.55);
    }

    const damp = 1 - Math.exp(-5.5 * delta);
    this.camera.position.lerp(_camTargetPos, damp);
    this.camera.lookAt(_camLookTarget);
  }

  private clampActorToPitch(pos: THREE.Vector3, margin: number) {
    pos.x = THREE.MathUtils.clamp(pos.x, -PITCH_HALF_W - margin, PITCH_HALF_W + margin);
    pos.z = THREE.MathUtils.clamp(pos.z, -PITCH_HALF_L - margin, PITCH_HALF_L + margin);
    pos.y = 0;
  }

  private computePlayerRatings(): { ratings: PlayerMatchRating[]; motmName: string } {
    const winBonus = this.homeScore > this.awayScore ? 0.5 : this.homeScore === this.awayScore ? 0.2 : 0;
    const ratings: PlayerMatchRating[] = this.homeActors.map((a, idx) => {
      const p = this.homePerf[idx] ?? { goals: 0, assists: 0, passes: 0, tackles: 0, saves: 0 };
      const raw =
        6.2 +
        p.goals * 1.25 +
        p.assists * 0.8 +
        Math.min(0.6, p.passes * 0.08) +
        Math.min(0.7, p.tackles * 0.28) +
        Math.min(1.4, p.saves * 0.45) +
        winBonus -
        (a.sentOff ? 1.8 : a.yellowCards * 0.3);
      return {
        slotIndex: idx,
        name: a.squadInfo.name,
        position: a.squadInfo.role,
        number: a.squadInfo.number,
        rating: Number(THREE.MathUtils.clamp(raw, 5.2, 10.0).toFixed(1)),
        goals: p.goals,
        assists: p.assists,
        isMotm: false,
      };
    });
    let bestIdx = 0;
    for (let i = 1; i < ratings.length; i++) {
      if (ratings[i].rating > ratings[bestIdx].rating) bestIdx = i;
    }
    if (ratings[bestIdx]) {
      ratings[bestIdx].isMotm = true;
    }
    return {
      ratings,
      motmName: ratings[bestIdx]?.name ?? this.homeActors[9].squadInfo.name,
    };
  }

  private triggerFullTime() {
    this.phase = 'fulltime';
    this.isChargingShot = false;
    this.activeIndicator.visible = false;
    const { ratings, motmName } = this.computePlayerRatings();
    this.cachedRatings = ratings;
    this.cachedMotmName = motmName;

    // Position both teams around center circle for post-match handshakes
    this.ballPos.set(0, BALL_RADIUS, 0);
    this.ballMesh.position.copy(this.ballPos);
    this.homeActors.forEach((a, i) => {
      if (a.sentOff) return;
      a.pos.set((i - 5) * 1.15, 0, 0.9);
      a.facing = Math.PI;
      a.vel.set(0, 0, 0);
    });
    this.awayActors.forEach((a, i) => {
      if (a.sentOff) return;
      a.pos.set((i - 5) * 1.15, 0, -0.9);
      a.facing = 0;
      a.vel.set(0, 0, 0);
    });
    this.syncAllActorTransforms();

    soundEngine.playWhistle(true);
    soundEngine.stopCrowdAmbience();
    this.setCommentary(`Full-time whistle! Man of the Match: ${motmName}!`, 'high');
    this.emitHud();
    if (!this.matchEndReported) {
      this.matchEndReported = true;
      this.onMatchEnd({ ...this.stats });
    }
  }

  private updateFullTimeMode(delta: number) {
    const orbit = this.elapsedTotal * 0.28;
    _camTargetPos.set(Math.sin(orbit) * 11.5, 4.2, Math.cos(orbit) * 11.5);
    this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-3.5 * delta));
    _camLookTarget.set(0, 1.1, 0);
    this.camera.lookAt(_camLookTarget);

    for (let i = 0; i < this.allActors.length; i++) {
      const a = this.allActors[i];
      if (a.sentOff) continue;
      updatePlayerAnimation(a.rig, {
        speed: 0,
        isSprinting: false,
        kickTimer: 0,
        diveDir: 0,
        diveTimer: 0,
        handshake: true,
        celebrate: false,
        elapsed: this.elapsedTotal + a.animOffset,
        delta,
      });
    }
    this.stadium.animate(this.elapsedTotal, delta, 0.35);
  }

  private emitHud() {
    const actors = this.isPvpMode && this.pvpSide === 'away' ? this.awayActors : this.homeActors;
    const active = actors[this.activeHomeIndex] ?? this.homeActors[9];
    const dist = Math.hypot(this.ballPos.x - active.pos.x, this.ballPos.z - active.pos.z);
    const matchMinute = this.isExtraTime
      ? 90 + Math.min(30, Math.floor(((this.matchElapsed - this.matchDurationRealSec) / this.extraTimeDurationSec) * 30))
      : Math.min(90, Math.floor((this.matchElapsed / this.matchDurationRealSec) * 90));

    const matchPeriodLabel =
      this.matchKind === 'training'
        ? 'TRAINING'
        : this.isTiebreakerShootout
          ? 'PENALTIES'
          : this.isExtraTime
            ? 'EXTRA TIME'
            : this.phase === 'halftime'
              ? 'HALF TIME'
              : this.phase === 'fulltime'
                ? 'FULL TIME'
                : this.matchHalf === 2
                  ? '2ND HALF'
                  : '1ST HALF';

    const radarDots: RadarDot[] = [];
    for (let i = 0; i < this.homeActors.length; i++) {
      const a = this.homeActors[i];
      if (a.sentOff) continue;
      radarDots.push({
        nx: a.pos.x / PITCH_HALF_W,
        nz: a.pos.z / PITCH_HALF_L,
        side: 'home',
        active: (!this.isPvpMode || this.pvpSide === 'home') && i === this.activeHomeIndex,
      });
    }
    for (let i = 0; i < this.awayActors.length; i++) {
      const a = this.awayActors[i];
      if (a.sentOff) continue;
      radarDots.push({
        nx: a.pos.x / PITCH_HALF_W,
        nz: a.pos.z / PITCH_HALF_L,
        side: 'away',
        active: this.isPvpMode && this.pvpSide === 'away' && i === this.activeHomeIndex,
      });
    }
    radarDots.push({
      nx: this.ballPos.x / PITCH_HALF_W,
      nz: this.ballPos.z / PITCH_HALF_L,
      side: 'ball',
    });

    this.onHudUpdate({
      phase: this.phase,
      matchKind: this.matchKind,
      half: this.matchHalf,
      isExtraTime: this.isExtraTime,
      matchPeriodLabel,
      elapsedSeconds: this.matchElapsed,
      matchMinute,
      homeScore: this.homeScore,
      awayScore: this.awayScore,
      shotCharge: this.isChargingShot ? Math.min(1, this.shotChargeTime / 0.42) : 0,
      stamina: this.stamina,
      hasBall: dist < 1.35,
      activePlayerName: active.squadInfo.name,
      activePlayerNumber: active.squadInfo.number,
      activePlayerRole: active.squadInfo.role,
      lastScorerSide: this.lastScorerSide,
      goalBannerText: this.goalBannerText,
      goalScorerName: this.goalScorerName,
      goalScorerNumber: this.goalScorerNumber,
      goalMinute: this.goalMinute,
      commentary: this.commentaryText,
      activeFoul: this.activeFoul,
      setPieceType: this.setPieceType,
      setPieceSide: this.setPieceSide,
      injuryAlert: this.injuryAlert,
      trainingStats: this.matchKind === 'training' ? { ...this.trainingStats } : undefined,
      stats: { ...this.stats },
      radarDots,
      pvpSide: this.isPvpMode ? this.pvpSide : undefined,
      playerRatings: this.cachedRatings.length > 0 ? this.cachedRatings : undefined,
      motmName: this.cachedMotmName,
      activeSlotStaminas: this.homeActors.map((a) => Number(a.stamina.toFixed(2))),
      tiebreakerShootout: this.tiebreakerState ? { ...this.tiebreakerState } : null,
    });
  }

  public dispose() {
    this.disposed = true;
    soundEngine.stopCrowdAmbience();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });
    this.shadowTexture.dispose();
    this.ballTexture.dispose();
    this.homeMats.kitTexture.dispose();
    this.awayMats.kitTexture.dispose();
    this.refRig.kitTexture.dispose();
    this.allActors.forEach((a) => a.rig.backPlateTex?.dispose());
    this.stadium.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

function idxIsOutfield(a: ActorState): boolean {
  return a.squadInfo.role !== 'GK' && !a.sentOff;
}
