import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CheckCircle2,
  Crown,
  FastForward,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { PLAYER_CARDS, getCardSkillDisplay, getPackBestPlayer } from '../data/cards';
import { CountryFlagSvg, getPlayerNationality } from '../data/nationalities';
import { CardRarity, PackTierId, PlayerCard } from '../types/game';
import { useViewportMode } from '../utils/viewport';
import { ClubCrest } from './ClubCrest';
import { PlayerCardView } from './PlayerCardView';

export interface PackOpeningCinemaProps {
  packId: PackTierId;
  packName: string;
  cards: PlayerCard[];
  duplicateCount: number;
  dupCoinBonusTotal: number;
  muted: boolean;
  onToggleMute: () => void;
  onClose: () => void;
  onGoToClub?: () => void;
}

type CinemaStage = 'fade' | 'playbook' | 'tunnel' | 'reveal' | 'final';
type TunnelBeat = 'none' | 'flag' | 'position' | 'club';

interface RarityVfxProfile {
  label: string;
  primaryHex: number;
  secondaryHex: number;
  primaryCss: string;
  secondaryCss: string;
  badgeText: string;
  beamIntensity: number;
  lightning: boolean;
  monoliths: boolean;
  fireworks: boolean;
}

const RARITY_VFX: Record<CardRarity, RarityVfxProfile> = {
  common: {
    label: 'STANDARD',
    primaryHex: 0x38bdf8,
    secondaryHex: 0x2563eb,
    primaryCss: '#38BDF8',
    secondaryCss: '#2563EB',
    badgeText: 'BLUE ENERGY WALKOUT',
    beamIntensity: 1.0,
    lightning: false,
    monoliths: false,
    fireworks: false,
  },
  rare: {
    label: 'RARE',
    primaryHex: 0xa855f7,
    secondaryHex: 0x7c3aed,
    primaryCss: '#A855F7',
    secondaryCss: '#7C3AED',
    badgeText: 'PURPLE AURA WALKOUT',
    beamIntensity: 1.25,
    lightning: false,
    monoliths: false,
    fireworks: false,
  },
  epic: {
    label: 'EPIC',
    primaryHex: 0xfacc15,
    secondaryHex: 0x10b981,
    primaryCss: '#FACC15',
    secondaryCss: '#10B981',
    badgeText: 'GOLD & EMERALD WALKOUT',
    beamIntensity: 1.5,
    lightning: false,
    monoliths: false,
    fireworks: true,
  },
  legendary: {
    label: 'LEGENDARY',
    primaryHex: 0xfbbf24,
    secondaryHex: 0xfef08a,
    primaryCss: '#FBBF24',
    secondaryCss: '#FEF08A',
    badgeText: 'GOLDEN LIGHTNING WALKOUT',
    beamIntensity: 1.85,
    lightning: true,
    monoliths: true,
    fireworks: true,
  },
  iconic: {
    label: 'ICONIC',
    primaryHex: 0xfde047,
    secondaryHex: 0x10b981,
    primaryCss: '#FDE047',
    secondaryCss: '#10B981',
    badgeText: 'ICONIC STADIUM WALKOUT',
    beamIntensity: 2.1,
    lightning: true,
    monoliths: true,
    fireworks: true,
  },
  special: {
    label: 'SPECIAL EVENT',
    primaryHex: 0x10b981,
    secondaryHex: 0xfde047,
    primaryCss: '#10B981',
    secondaryCss: '#FDE047',
    badgeText: 'STADIUM CHAMPION WALKOUT',
    beamIntensity: 2.1,
    lightning: true,
    monoliths: true,
    fireworks: true,
  },
};

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutQuad(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

function createPlaybookCoverTexture(vfx: RarityVfxProfile, side: 'left' | 'right'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Stitched dark navy-slate leather grain
  const grad = ctx.createLinearGradient(0, 0, 512, 1024);
  grad.addColorStop(0, '#09111f');
  grad.addColorStop(0.5, '#111d33');
  grad.addColorStop(1, '#060c16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 1024);

  // Subtle leather micro-texture lines
  ctx.strokeStyle = 'rgba(255,255,255,0.03)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 1024; y += 20) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y + 12);
    ctx.stroke();
  }

  // Outer metallic trim border
  ctx.strokeStyle = vfx.primaryCss;
  ctx.lineWidth = 10;
  ctx.strokeRect(24, 24, 464, 976);

  // Stitched inner seam
  ctx.setLineDash([12, 10]);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 3;
  ctx.strokeRect(46, 46, 420, 932);
  ctx.setLineDash([]);

  // Triangular NX crest half rendered at the center seam (left draws left half, right draws right half)
  const seamX = side === 'left' ? 512 : 0;
  ctx.save();
  ctx.translate(seamX, 512);
  ctx.fillStyle = vfx.primaryCss;
  ctx.shadowColor = vfx.primaryCss;
  ctx.shadowBlur = 24;

  // Sculpted shield/triangle outline around center seam
  ctx.beginPath();
  ctx.moveTo(0, -170);
  ctx.lineTo(side === 'left' ? -155 : 155, -75);
  ctx.lineTo(side === 'left' ? -125 : 125, 115);
  ctx.lineTo(0, 185);
  ctx.closePath();
  ctx.fillStyle = 'rgba(8, 15, 29, 0.94)';
  ctx.fill();
  ctx.lineWidth = 9;
  ctx.strokeStyle = vfx.primaryCss;
  ctx.stroke();

  // Inner embossed NX crest monogram
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 84px "Barlow Condensed", sans-serif';
  ctx.textAlign = side === 'left' ? 'right' : 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(side === 'left' ? 'N' : 'X', side === 'left' ? -18 : 18, 6);
  ctx.restore();

  // Embossed corner label
  ctx.fillStyle = 'rgba(226,232,240,0.45)';
  ctx.font = 'bold 24px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('NX SPORTS', 256, 920);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTunnelFloorTexture(primaryCss: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#030812';
  ctx.fillRect(0, 0, 512, 512);

  // Side LED floor guide rails
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(28, 0, 10, 512);
  ctx.fillStyle = primaryCss;
  ctx.fillRect(474, 0, 10, 512);

  // Perspective chevron arrows down center floor
  for (let y = 32; y < 512; y += 128) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(156, y + 60);
    ctx.lineTo(256, y + 10);
    ctx.lineTo(356, y + 60);
    ctx.stroke();

    ctx.strokeStyle = primaryCss;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(186, y + 86);
    ctx.lineTo(256, y + 48);
    ctx.lineTo(326, y + 86);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  return tex;
}

function createFootballTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const bgGrad = ctx.createLinearGradient(0, 0, 0, 512);
  bgGrad.addColorStop(0, '#e2e8f0');
  bgGrad.addColorStop(0.5, '#ffffff');
  bgGrad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1024, 512);

  const cols = 10;
  const rows = 5;
  const dx = 1024 / cols;
  const dy = 512 / rows;

  for (let r = 0; r <= rows; r++) {
    for (let c = 0; c <= cols; c++) {
      const cx = c * dx + (r % 2 === 1 ? dx * 0.5 : 0);
      const cy = r * dy;
      const isDarkPanel = (r + c) % 2 === 0;
      const radius = isDarkPanel ? 32 : 24;

      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        const px = cx + Math.cos(a) * radius;
        const py = cy + Math.sin(a) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      if (isDarkPanel) {
        const pGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, radius);
        pGrad.addColorStop(0, '#0f172a');
        pGrad.addColorStop(1, '#1e293b');
        ctx.fillStyle = pGrad;
        ctx.fill();
        ctx.lineWidth = 3.5;
        ctx.strokeStyle = c % 2 === 0 ? '#22d3ee' : '#10b981';
        ctx.stroke();
      } else {
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
        ctx.stroke();
      }
    }
  }

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 256);
  ctx.lineTo(1024, 256);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.28, 'rgba(255,255,255,0.68)');
  g.addColorStop(0.65, 'rgba(255,255,255,0.16)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSmokeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const clusters = [
    { x: 128, y: 128, r: 96, a: 0.22 },
    { x: 96, y: 118, r: 70, a: 0.16 },
    { x: 162, y: 132, r: 74, a: 0.16 },
    { x: 128, y: 92, r: 64, a: 0.14 },
  ];
  for (const cl of clusters) {
    const g = ctx.createRadialGradient(cl.x, cl.y, 4, cl.x, cl.y, cl.r);
    g.addColorStop(0, `rgba(210,240,255,${cl.a})`);
    g.addColorStop(0.55, `rgba(140,210,235,${cl.a * 0.45})`);
    g.addColorStop(1, 'rgba(120,180,220,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBeamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255,255,255,0.48)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.14)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPitchFloorTexture(accentCss: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const bg = ctx.createRadialGradient(256, 256, 20, 256, 256, 252);
  bg.addColorStop(0, 'rgba(16, 48, 42, 0.85)');
  bg.addColorStop(0.45, 'rgba(7, 22, 26, 0.92)');
  bg.addColorStop(1, 'rgba(2, 5, 10, 1)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(256, 256, 128, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = accentCss;
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(256, 256, 165, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMonolithFaceTexture(card: PlayerCard, vfx: RarityVfxProfile): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#091512');
  g.addColorStop(0.5, '#0f2922');
  g.addColorStop(1, '#040908');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 512);

  ctx.strokeStyle = vfx.primaryCss;
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 236, 492);

  ctx.fillStyle = vfx.primaryCss;
  ctx.font = 'bold 94px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(card.ovr), 128, 130);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Barlow Condensed", sans-serif';
  ctx.fillText(card.displayPosition ?? card.role, 128, 178);

  ctx.fillStyle = vfx.secondaryCss;
  ctx.fillRect(48, 206, 160, 4);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px "Barlow Condensed", sans-serif';
  const shortName = card.name.length > 15 ? card.name.split(' ').slice(-1)[0] : card.name;
  ctx.fillText(shortName.toUpperCase(), 128, 260);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(`#${card.number} · ${card.clubName.toUpperCase()}`, 128, 305);

  ctx.fillStyle = vfx.primaryCss;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(vfx.label, 128, 445);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const PackOpeningCinema: React.FC<PackOpeningCinemaProps> = ({
  packId,
  packName,
  cards,
  duplicateCount,
  dupCoinBonusTotal,
  muted,
  onToggleMute,
  onClose,
  onGoToClub,
}) => {
  const { isMobileLandscape, isUltraCompactLandscape } = useViewportMode();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<CinemaStage>('fade');
  const beatRef = useRef<TunnelBeat>('none');
  const [stage, setStage] = useState<CinemaStage>('fade');
  const [tunnelBeat, setTunnelBeat] = useState<TunnelBeat>('none');
  const [revealProgress, setRevealProgress] = useState(0);
  const [fadeOpacity, setFadeOpacity] = useState(1);
  const [flashIntensity, setFlashIntensity] = useState(0);
  const [cardTilt, setCardTilt] = useState({ rx: 0, ry: 0 });
  const audioRevealPlayedRef = useRef(false);
  const skippedRef = useRef(false);

  // Best player from the pulled pack is the walkout star
  const sortedPulled = useMemo(() => [...cards].sort((a, b) => b.ovr - a.ovr), [cards]);
  const walkoutCard = sortedPulled[0] ?? cards[0] ?? PLAYER_CARDS[0];
  const nationality = useMemo(() => getPlayerNationality(walkoutCard), [walkoutCard]);
  const packTopTarget = useMemo(() => getPackBestPlayer(packId), [packId]);
  const vfx = RARITY_VFX[walkoutCard.rarity] ?? RARITY_VFX.epic;
  const skillLabel = useMemo(() => getCardSkillDisplay(walkoutCard), [walkoutCard]);
  const hitPackBest = walkoutCard.id === packTopTarget.id || walkoutCard.ovr >= packTopTarget.ovr;

  const updateStage = useCallback((next: CinemaStage) => {
    if (stageRef.current !== next) {
      stageRef.current = next;
      setStage(next);
    }
  }, []);

  const updateBeat = useCallback((next: TunnelBeat) => {
    if (beatRef.current !== next) {
      beatRef.current = next;
      setTunnelBeat(next);
    }
  }, []);

  const handleSkip = useCallback(() => {
    if (skippedRef.current) return;
    skippedRef.current = true;
    soundEngine.stopPackOpeningAudio();
    if (!audioRevealPlayedRef.current) {
      audioRevealPlayedRef.current = true;
      soundEngine.playPackRevealExplosion(walkoutCard.rarity);
    }
    setFadeOpacity(0);
    setFlashIntensity(0);
    setRevealProgress(1);
    updateBeat('none');
    updateStage('final');
  }, [updateBeat, updateStage, walkoutCard.rarity]);

  const handleToggleSound = useCallback(() => {
    const nextMuted = !muted;
    soundEngine.setMuted(nextMuted);
    onToggleMute();
    if (!nextMuted && (stageRef.current === 'fade' || stageRef.current === 'playbook' || stageRef.current === 'tunnel')) {
      soundEngine.playPackOpeningSequence(walkoutCard.rarity);
    }
  }, [muted, onToggleMute, walkoutCard.rarity]);

  // Start cinematic Web Audio when cinema opens
  useEffect(() => {
    audioRevealPlayedRef.current = false;
    skippedRef.current = false;
    soundEngine.playPackOpeningSequence(walkoutCard.rarity);

    const onUnlock = () => {
      if (
        !muted &&
        (stageRef.current === 'fade' || stageRef.current === 'playbook' || stageRef.current === 'tunnel')
      ) {
        soundEngine.playPackOpeningSequence(walkoutCard.rarity);
      }
    };
    window.addEventListener('pointerdown', onUnlock, { once: true });

    return () => {
      window.removeEventListener('pointerdown', onUnlock);
      soundEngine.stopPackOpeningAudio();
    };
  }, [walkoutCard.id, walkoutCard.rarity, muted]);

  // Three.js Playbook -> Neon Walkout Tunnel -> Stadium Fireworks & Card Reveal Scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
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

    const disposableGeometries: THREE.BufferGeometry[] = [];
    const disposableMaterials: THREE.Material[] = [];
    const disposableTextures: THREE.Texture[] = [];
    let renderer: THREE.WebGLRenderer | null = null;
    let pmrem: THREE.PMREMGenerator | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    let rafId = 0;
    let handleResize: (() => void) | null = null;

    const startTime = performance.now();
    let explosionTriggered = false;

    const advanceTimeline = (elapsed: number) => {
      if (skippedRef.current) return;
      if (elapsed < 0.35) {
        updateStage('fade');
        updateBeat('none');
        setFadeOpacity(1 - easeOutCubic(elapsed / 0.35));
      } else if (elapsed < 1.05) {
        updateStage('playbook');
        updateBeat('none');
        setFadeOpacity(0);
        // Subtle seam burst right as playbook doors swing open
        const doorBurst = elapsed > 0.78 ? Math.sin(((elapsed - 0.78) / 0.27) * Math.PI) * 0.45 : 0;
        setFlashIntensity(Math.max(0, doorBurst));
      } else if (elapsed < 3.05) {
        updateStage('tunnel');
        setFadeOpacity(0);
        setFlashIntensity(0);
        if (elapsed < 1.75) {
          updateBeat('flag');
        } else if (elapsed < 2.35) {
          updateBeat('position');
        } else {
          updateBeat('club');
        }
      } else if (elapsed < 4.45) {
        updateStage('reveal');
        updateBeat('none');
        if (!explosionTriggered) {
          explosionTriggered = true;
          if (!audioRevealPlayedRef.current) {
            audioRevealPlayedRef.current = true;
            soundEngine.playPackRevealExplosion(walkoutCard.rarity);
          }
        }
        const rp = easeOutCubic((elapsed - 3.05) / 1.15);
        setRevealProgress(rp);
        const burstDecay = Math.max(0, 1 - (elapsed - 3.05) / 0.65);
        setFlashIntensity(burstDecay);
      } else {
        updateStage('final');
        updateBeat('none');
        setFlashIntensity(0);
        setRevealProgress(1);
      }
    };

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));

      const width = Math.max(container.clientWidth, 320);
      const height = Math.max(container.clientHeight, 220);
      renderer.setSize(width, height);
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x02060c);
      scene.fog = new THREE.FogExp2(0x030812, 0.036);

      pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new RoomEnvironment();
      envTarget = pmrem.fromScene(envScene, 0.04);
      scene.environment = envTarget.texture;
      envScene.dispose();

      const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 110);
      camera.position.set(0, 1.65, 7.6);
      camera.lookAt(0, 1.45, 0);

      const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
        disposableGeometries.push(g);
        return g;
      };
      const trackMat = <T extends THREE.Material>(m: T): T => {
        disposableMaterials.push(m);
        return m;
      };
      const trackTex = <T extends THREE.Texture>(t: T): T => {
        disposableTextures.push(t);
        return t;
      };

      // Lighting
      const hemi = new THREE.HemisphereLight(0x60a5fa, 0x052e16, 0.9);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xffffff, 1.85);
      keyLight.position.set(3.5, 6.5, 5.5);
      scene.add(keyLight);

      const seamLight = new THREE.PointLight(vfx.primaryHex, 0, 18, 1.4);
      seamLight.position.set(0, 1.55, 2.8);
      scene.add(seamLight);

      const rarityRimLight = new THREE.PointLight(vfx.primaryHex, 0, 24, 1.4);
      rarityRimLight.position.set(0, 2.8, -1.6);
      scene.add(rarityRimLight);

      const leftStrobe = new THREE.SpotLight(0x38bdf8, 12, 30, Math.PI / 6, 0.6, 1.2);
      leftStrobe.position.set(-5.2, 6.8, -1.5);
      scene.add(leftStrobe);
      scene.add(leftStrobe.target);

      const rightStrobe = new THREE.SpotLight(0x10b981, 12, 30, Math.PI / 6, 0.6, 1.2);
      rightStrobe.position.set(5.2, 6.8, -1.5);
      scene.add(rightStrobe);
      scene.add(rightStrobe.target);

      // 1. SCOUTING PLAYBOOK / DOSSIER DOORS (0.0s - 1.05s)
      const playbookGroup = new THREE.Group();
      playbookGroup.position.set(0, 1.5, 4.35);

      const leftCoverTex = trackTex(createPlaybookCoverTexture(vfx, 'left'));
      const rightCoverTex = trackTex(createPlaybookCoverTexture(vfx, 'right'));
      const panelGeo = trackGeo(new THREE.BoxGeometry(1.52, 2.95, 0.12));
      const spineMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          metalness: 0.85,
          roughness: 0.25,
        })
      );
      const leftFrontMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: leftCoverTex,
          roughness: 0.36,
          metalness: 0.35,
        })
      );
      const rightFrontMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: rightCoverTex,
          roughness: 0.36,
          metalness: 0.35,
        })
      );

      const leftCoverPivot = new THREE.Group();
      leftCoverPivot.position.set(-1.52, 0, 0);
      const leftDoor = new THREE.Mesh(panelGeo, [
        spineMat,
        spineMat,
        spineMat,
        spineMat,
        leftFrontMat,
        spineMat,
      ]);
      leftDoor.position.set(0.76, 0, 0);
      leftCoverPivot.add(leftDoor);

      const rightCoverPivot = new THREE.Group();
      rightCoverPivot.position.set(1.52, 0, 0);
      const rightDoor = new THREE.Mesh(panelGeo, [
        spineMat,
        spineMat,
        spineMat,
        spineMat,
        rightFrontMat,
        spineMat,
      ]);
      rightDoor.position.set(-0.76, 0, 0);
      rightCoverPivot.add(rightDoor);

      const seamCoreGeo = trackGeo(new THREE.PlaneGeometry(0.45, 3.2));
      const seamCoreMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: vfx.primaryHex,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const seamCore = new THREE.Mesh(seamCoreGeo, seamCoreMat);
      seamCore.position.set(0, 0, -0.05);

      playbookGroup.add(leftCoverPivot, rightCoverPivot, seamCore);
      scene.add(playbookGroup);

      // 2. NEON LED STADIUM WALKOUT TUNNEL (1.05s - 3.05s)
      const tunnelGroup = new THREE.Group();
      const tunnelFloorTex = trackTex(createTunnelFloorTexture(vfx.primaryCss));
      const tunnelFloorGeo = trackGeo(new THREE.PlaneGeometry(5.2, 22));
      const tunnelFloorMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: tunnelFloorTex,
          roughness: 0.16,
          metalness: 0.75,
        })
      );
      const tunnelFloor = new THREE.Mesh(tunnelFloorGeo, tunnelFloorMat);
      tunnelFloor.rotation.x = -Math.PI / 2;
      tunnelFloor.position.set(0, 0.02, 12.0);
      tunnelGroup.add(tunnelFloor);

      // Repeating neon arch ribs from z = 3.5 to z = 20.5 (in stadium local space)
      const ribPostGeo = trackGeo(new THREE.BoxGeometry(0.16, 3.8, 0.24));
      const ribTopGeo = trackGeo(new THREE.BoxGeometry(5.3, 0.16, 0.24));
      const ledStripGeo = trackGeo(new THREE.BoxGeometry(0.08, 3.3, 0.08));
      const darkFrameMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x0b1220,
          metalness: 0.85,
          roughness: 0.28,
        })
      );
      const tunnelLedMats: THREE.MeshBasicMaterial[] = [];

      for (let i = 0; i < 9; i++) {
        const zPos = 2.6 + i * 2.15;
        const leftPost = new THREE.Mesh(ribPostGeo, darkFrameMat);
        leftPost.position.set(-2.55, 1.9, zPos);
        const rightPost = new THREE.Mesh(ribPostGeo, darkFrameMat);
        rightPost.position.set(2.55, 1.9, zPos);
        const topBar = new THREE.Mesh(ribTopGeo, darkFrameMat);
        topBar.position.set(0, 3.78, zPos);

        const stripColor =
          i % 3 === 0 ? vfx.primaryHex : i % 3 === 1 ? 0x38bdf8 : vfx.secondaryHex;
        const ledMat = trackMat(new THREE.MeshBasicMaterial({ color: stripColor }));
        tunnelLedMats.push(ledMat);

        const leftLed = new THREE.Mesh(ledStripGeo, ledMat);
        leftLed.position.set(-2.42, 1.85, zPos);
        const rightLed = new THREE.Mesh(ledStripGeo, ledMat);
        rightLed.position.set(2.42, 1.85, zPos);

        tunnelGroup.add(leftPost, rightPost, topBar, leftLed, rightLed);
      }

      // Twin Pyro Flame Cones at tunnel exit (erupt during Club Shield beat!)
      const flameGeo = trackGeo(new THREE.ConeGeometry(0.45, 2.6, 18, 1, true));
      const leftFlameMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xf97316,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const rightFlameMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xfacc15,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const leftFlame = new THREE.Mesh(flameGeo, leftFlameMat);
      leftFlame.position.set(-1.65, 1.35, 3.0);
      const rightFlame = new THREE.Mesh(flameGeo, rightFlameMat);
      rightFlame.position.set(1.65, 1.35, 3.0);
      tunnelGroup.add(leftFlame, rightFlame);

      scene.add(tunnelGroup);

      // 3. OPEN STADIUM ARENA (floor, stands, floodlights, strobe beams)
      const floorTex = trackTex(createPitchFloorTexture(vfx.primaryCss));
      const floorGeo = trackGeo(new THREE.CircleGeometry(14, 64));
      const floorMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: floorTex,
          roughness: 0.24,
          metalness: 0.52,
        })
      );
      const floorMesh = new THREE.Mesh(floorGeo, floorMat);
      floorMesh.rotation.x = -Math.PI / 2;
      scene.add(floorMesh);

      const stadiumGroup = new THREE.Group();
      const standGeo = trackGeo(
        new THREE.CylinderGeometry(13.5, 11.2, 4.6, 40, 1, true, Math.PI * 0.65, Math.PI * 1.7)
      );
      const standMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x07111e,
          roughness: 0.9,
          metalness: 0.1,
          side: THREE.BackSide,
        })
      );
      const stands = new THREE.Mesh(standGeo, standMat);
      stands.position.y = 2.2;
      stadiumGroup.add(stands);

      const podGeo = trackGeo(new THREE.BoxGeometry(0.9, 0.34, 0.25));
      const podMaterials: THREE.MeshBasicMaterial[] = [];
      for (let i = 0; i < 10; i++) {
        const ang = -Math.PI * 0.8 + (i / 9) * Math.PI * 0.6;
        const pMat = trackMat(
          new THREE.MeshBasicMaterial({
            color: i % 2 === 0 ? 0x38bdf8 : 0x34d399,
          })
        );
        podMaterials.push(pMat);
        const pod = new THREE.Mesh(podGeo, pMat);
        pod.position.set(Math.sin(ang) * 10.6, 5.4, Math.cos(ang) * 10.6 - 1.5);
        pod.lookAt(0, 1.4, 0);
        stadiumGroup.add(pod);
      }
      scene.add(stadiumGroup);

      // Volumetric stadium beams
      const beamTex = trackTex(createBeamTexture());
      const beamGeo = trackGeo(new THREE.ConeGeometry(1.75, 9.5, 24, 1, true));
      const beamLeftMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: beamTex,
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.3,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      const beamRightMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: beamTex,
          color: 0x10b981,
          transparent: true,
          opacity: 0.3,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      const beamCenterMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: beamTex,
          color: vfx.primaryHex,
          transparent: true,
          opacity: 0.0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );

      const beamLeft = new THREE.Mesh(beamGeo, beamLeftMat);
      beamLeft.position.set(-4.0, 4.2, -1.8);
      beamLeft.rotation.z = -0.38;
      scene.add(beamLeft);

      const beamRight = new THREE.Mesh(beamGeo, beamRightMat);
      beamRight.position.set(4.0, 4.2, -1.8);
      beamRight.rotation.z = 0.38;
      scene.add(beamRight);

      const beamCenter = new THREE.Mesh(beamGeo, beamCenterMat);
      beamCenter.position.set(0, 4.7, -1.6);
      scene.add(beamCenter);

      // Energy Football & Orbital Rings leading down the tunnel
      const ballGroup = new THREE.Group();
      ballGroup.position.set(0, 1.45, 0.85);

      const ballTex = trackTex(createFootballTexture());
      const ballGeo = trackGeo(new THREE.SphereGeometry(0.55, 36, 36));
      const ballMat = trackMat(
        new THREE.MeshPhysicalMaterial({
          map: ballTex,
          roughness: 0.2,
          metalness: 0.12,
          clearcoat: 0.9,
          clearcoatRoughness: 0.14,
          emissive: 0x064e3b,
          emissiveIntensity: 0.28,
        })
      );
      const ballMesh = new THREE.Mesh(ballGeo, ballMat);
      ballGroup.add(ballMesh);

      const energyRingGeo = trackGeo(new THREE.TorusGeometry(0.88, 0.03, 16, 64));
      const blueRingMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
        })
      );
      const greenRingMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: vfx.primaryHex,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
        })
      );
      const blueRing = new THREE.Mesh(energyRingGeo, blueRingMat);
      blueRing.rotation.x = Math.PI * 0.36;
      ballGroup.add(blueRing);

      const greenRing = new THREE.Mesh(energyRingGeo, greenRingMat);
      greenRing.rotation.x = -Math.PI * 0.36;
      greenRing.rotation.y = Math.PI * 0.25;
      ballGroup.add(greenRing);

      const shockwaveGeo = trackGeo(new THREE.RingGeometry(0.55, 0.85, 48));
      const shockwaveMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: vfx.primaryHex,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      const shockwave = new THREE.Mesh(shockwaveGeo, shockwaveMat);
      shockwave.position.set(0, 1.38, 0.85);
      scene.add(shockwave);
      scene.add(ballGroup);

      // Mysterious Player Silhouette in arena center
      const silhouetteGroup = new THREE.Group();
      silhouetteGroup.position.set(0, 0.05, -2.1);
      silhouetteGroup.scale.setScalar(0.88);

      const silhouetteMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x050811,
          roughness: 0.38,
          metalness: 0.72,
          emissive: vfx.primaryHex,
          emissiveIntensity: 0.16,
        })
      );

      const torso = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.32, 0.24, 0.78, 16)),
        silhouetteMat
      );
      torso.position.y = 1.48;
      silhouetteGroup.add(torso);

      const chest = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.34, 16, 14)), silhouetteMat);
      chest.scale.set(1.12, 0.72, 0.75);
      chest.position.y = 1.72;
      silhouetteGroup.add(chest);

      const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.19, 18, 18)), silhouetteMat);
      head.position.y = 2.15;
      silhouetteGroup.add(head);

      const armGeo = trackGeo(new THREE.CapsuleGeometry(0.085, 0.56, 8, 12));
      const leftArm = new THREE.Mesh(armGeo, silhouetteMat);
      leftArm.position.set(-0.46, 1.42, 0.05);
      leftArm.rotation.z = 0.28;
      silhouetteGroup.add(leftArm);

      const rightArm = new THREE.Mesh(armGeo, silhouetteMat);
      rightArm.position.set(0.46, 1.42, 0.05);
      rightArm.rotation.z = -0.28;
      silhouetteGroup.add(rightArm);

      const legGeo = trackGeo(new THREE.CapsuleGeometry(0.11, 0.72, 8, 12));
      const leftLeg = new THREE.Mesh(legGeo, silhouetteMat);
      leftLeg.position.set(-0.17, 0.58, 0.04);
      leftLeg.rotation.z = 0.07;
      silhouetteGroup.add(leftLeg);

      const rightLeg = new THREE.Mesh(legGeo, silhouetteMat);
      rightLeg.position.set(0.17, 0.58, -0.04);
      rightLeg.rotation.z = -0.07;
      silhouetteGroup.add(rightLeg);

      const haloTex = trackTex(createSoftParticleTexture());
      const haloMat = trackMat(
        new THREE.SpriteMaterial({
          map: haloTex,
          color: vfx.primaryHex,
          transparent: true,
          opacity: 0.0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const silhouetteHalo = new THREE.Sprite(haloMat);
      silhouetteHalo.scale.set(4.5, 4.5, 1);
      silhouetteHalo.position.set(0, 1.55, -0.45);
      silhouetteGroup.add(silhouetteHalo);
      scene.add(silhouetteGroup);

      // Twin Monoliths on Legendary/Iconic/Special
      const monolithGroup = new THREE.Group();
      if (vfx.monoliths) {
        const faceTex = trackTex(createMonolithFaceTexture(walkoutCard, vfx));
        const pillarGeo = trackGeo(new THREE.BoxGeometry(1.18, 2.55, 0.24));
        const plinthGeo = trackGeo(new THREE.CylinderGeometry(0.86, 1.05, 0.36, 6));
        const pillarSideMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: 0x1e293b,
            metalness: 0.85,
            roughness: 0.22,
            emissive: vfx.primaryHex,
            emissiveIntensity: 0.14,
          })
        );
        const faceMat = trackMat(new THREE.MeshBasicMaterial({ map: faceTex }));
        const pillarMats = [
          pillarSideMat,
          pillarSideMat,
          pillarSideMat,
          pillarSideMat,
          faceMat,
          pillarSideMat,
        ];

        [-2.85, 2.85].forEach((xPos, idx) => {
          const sub = new THREE.Group();
          const pillar = new THREE.Mesh(pillarGeo, pillarMats);
          pillar.position.y = 1.65;
          const plinth = new THREE.Mesh(plinthGeo, pillarSideMat);
          plinth.position.y = 0.18;
          sub.add(pillar, plinth);
          sub.position.set(xPos, -3.2, -1.35);
          sub.rotation.y = idx === 0 ? 0.34 : -0.34;
          monolithGroup.add(sub);
        });
      }
      scene.add(monolithGroup);

      // Smoke drifting across arena floor
      const smokeTex = trackTex(createSmokeTexture());
      const smokeSprites: { sprite: THREE.Sprite; baseX: number; speed: number; phase: number }[] =
        [];
      for (let i = 0; i < 12; i++) {
        const sMat = trackMat(
          new THREE.SpriteMaterial({
            map: smokeTex,
            color: i % 2 === 0 ? 0x38bdf8 : 0x10b981,
            transparent: true,
            opacity: 0.22,
            depthWrite: false,
          })
        );
        const sp = new THREE.Sprite(sMat);
        const bx = (i - 5.5) * 0.98;
        sp.position.set(bx, 0.55 + (i % 3) * 0.28, -2.5 + (i % 4) * 1.1);
        sp.scale.set(3.2, 2.4, 1);
        scene.add(sp);
        smokeSprites.push({
          sprite: sp,
          baseX: bx,
          speed: 0.35 + (i % 4) * 0.14,
          phase: i * 0.85,
        });
      }

      // Firework / Energy Sparks
      const particleCount = isSoftwareGl ? 140 : 280;
      const pPositions = new Float32Array(particleCount * 3);
      const pColors = new Float32Array(particleCount * 3);
      const pVelocities = new Float32Array(particleCount * 3);
      const cBlue = new THREE.Color(0x38bdf8);
      const cGreen = new THREE.Color(0x10b981);
      const cRarity = new THREE.Color(vfx.primaryHex);

      for (let i = 0; i < particleCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const rad = 0.8 + Math.random() * 5.6;
        pPositions[i * 3] = Math.cos(angle) * rad;
        pPositions[i * 3 + 1] = Math.random() * 4.2;
        pPositions[i * 3 + 2] = Math.sin(angle) * rad - 0.6;

        pVelocities[i * 3] = (Math.random() - 0.5) * 0.9;
        pVelocities[i * 3 + 1] = 0.4 + Math.random() * 1.1;
        pVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.9;

        const mixColor = i % 3 === 0 ? cBlue : i % 3 === 1 ? cGreen : cRarity;
        pColors[i * 3] = mixColor.r;
        pColors[i * 3 + 1] = mixColor.g;
        pColors[i * 3 + 2] = mixColor.b;
      }

      const particleGeo = trackGeo(new THREE.BufferGeometry());
      particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
      particleGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
      const particleMat = trackMat(
        new THREE.PointsMaterial({
          size: 0.16,
          map: haloTex,
          vertexColors: true,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const particles = new THREE.Points(particleGeo, particleMat);
      scene.add(particles);

      handleResize = () => {
        if (!container || !renderer) return;
        const w = Math.max(container.clientWidth, 320);
        const h = Math.max(container.clientHeight, 220);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', handleResize);

      let lastTime = startTime;
      let lastFrameDrawn = startTime;

      const animate = (now: number) => {
        rafId = window.requestAnimationFrame(animate);
        if (isSoftwareGl && now - lastFrameDrawn < 32) {
          return;
        }
        lastFrameDrawn = now;

        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        const elapsed = skippedRef.current ? 4.8 : (now - startTime) / 1000;

        advanceTimeline(elapsed);

        // Phase 1: Playbook Doors Opening (0.25s - 1.15s)
        const doorOpenProg = easeInOutQuad((elapsed - 0.35) / 0.7);
        if (elapsed < 1.35) {
          playbookGroup.visible = true;
          leftCoverPivot.rotation.y = -doorOpenProg * (Math.PI * 0.62);
          rightCoverPivot.rotation.y = doorOpenProg * (Math.PI * 0.62);
          seamCoreMat.opacity = Math.sin(doorOpenProg * Math.PI) * 0.9;
          seamCore.scale.set(1 + doorOpenProg * 2.5, 1, 1);
          seamLight.intensity = Math.sin(doorOpenProg * Math.PI) * 14;
        } else {
          playbookGroup.visible = false;
          seamLight.intensity = 0;
        }

        // Phase 2: Tunnel Flight & Pyro Flames (0.85s - 3.15s)
        tunnelGroup.visible = elapsed < 3.4;
        tunnelFloorTex.offset.y -= dt * 2.4;
        const flameActive = elapsed >= 2.25 && elapsed < 3.25;
        if (flameActive) {
          const fPulse = 0.85 + Math.sin(elapsed * 26) * 0.25;
          leftFlameMat.opacity = 0.82;
          rightFlameMat.opacity = 0.82;
          leftFlame.scale.set(1, fPulse * 1.3, 1);
          rightFlame.scale.set(1, fPulse * 1.3, 1);
        } else {
          leftFlameMat.opacity = 0;
          rightFlameMat.opacity = 0;
        }

        // Pulse tunnel LED ribs dynamically
        tunnelLedMats.forEach((m, idx) => {
          const wave = Math.sin(elapsed * 14 - idx * 0.65);
          m.color.setHex(
            wave > 0.25 ? vfx.primaryHex : wave < -0.25 ? 0x38bdf8 : vfx.secondaryHex
          );
        });

        // Camera Flythrough: Playbook View -> Down Tunnel -> Stadium Reveal
        if (elapsed < 0.7) {
          camera.position.set(0, 1.5, 7.6);
          camera.lookAt(0, 1.5, 2.0);
        } else if (elapsed < 3.05) {
          const flyProg = easeInOutQuad((elapsed - 0.7) / 2.35);
          // Fly straight from z=19.5 through tunnel ribs toward z=4.6
          const camZ = THREE.MathUtils.lerp(18.5, 4.75, flyProg);
          camera.position.set(Math.sin(elapsed * 2.2) * 0.08, 1.52, camZ);
          camera.lookAt(0, 1.48, -1.5);
        } else {
          camera.position.z = THREE.MathUtils.damp(camera.position.z, 5.4, 4.2, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, 1.55, 4.2, dt);
          camera.position.x = Math.sin(elapsed * 0.9) * 0.12;
          camera.lookAt(0, 1.38, 0);
        }

        // Energy Football tracks ahead of camera during tunnel flight, then blasts away on reveal
        if (elapsed < 3.05) {
          ballGroup.visible = true;
          ballGroup.position.z = Math.max(0.85, camera.position.z - 4.2);
          ballGroup.position.y = 1.42 + Math.sin(elapsed * 4.5) * 0.06;
          ballMesh.rotation.y += dt * 7.5;
          ballMesh.rotation.x += dt * 3.2;
          ballGroup.scale.setScalar(1);
        } else {
          const after = Math.min(1, (elapsed - 3.05) / 0.55);
          ballGroup.scale.setScalar(Math.max(0.01, 1 - after));
          ballGroup.visible = after < 0.95;
        }

        blueRing.rotation.z += dt * 4.2;
        greenRing.rotation.z -= dt * 4.6;

        // Shockwave at 3.05s reveal
        if (elapsed >= 3.05 && elapsed < 3.95) {
          const sw = (elapsed - 3.05) / 0.9;
          shockwave.visible = true;
          shockwave.scale.setScalar(1 + sw * 9.5);
          shockwaveMat.opacity = (1 - sw) * 0.85;
        } else {
          shockwave.visible = false;
        }

        // Stadium Floodlights & Beams
        const strobeFreq = elapsed < 3.05 ? 14 : 4.5;
        const pulseA = 0.5 + 0.5 * Math.sin(elapsed * strobeFreq);
        const pulseB = 0.5 + 0.5 * Math.cos(elapsed * strobeFreq * 0.92);
        leftStrobe.intensity = (8 + pulseA * 18) * (elapsed > 3.05 ? vfx.beamIntensity : 1);
        rightStrobe.intensity = (8 + pulseB * 18) * (elapsed > 3.05 ? vfx.beamIntensity : 1);
        leftStrobe.target.position.set(Math.sin(elapsed * 2.1) * 1.4, 1.2, 0);
        rightStrobe.target.position.set(-Math.sin(elapsed * 2.1) * 1.4, 1.2, 0);

        beamLeftMat.opacity = 0.14 + pulseA * 0.24;
        beamRightMat.opacity = 0.14 + pulseB * 0.24;
        beamLeft.rotation.z = -0.35 + Math.sin(elapsed * 1.8) * 0.14;
        beamRight.rotation.z = 0.35 - Math.sin(elapsed * 1.8) * 0.14;

        podMaterials.forEach((pm, idx) => {
          const active = Math.sin(elapsed * 12 + idx * 0.9) > 0;
          pm.color.setHex(
            elapsed > 3.05
              ? active
                ? vfx.primaryHex
                : vfx.secondaryHex
              : active
                ? 0x38bdf8
                : 0x10b981
          );
        });

        // Silhouette & Monoliths
        const silAppear = easeOutCubic(Math.min(1, Math.max(0, (elapsed - 1.2) / 1.4)));
        silhouetteGroup.position.z = -2.6 + silAppear * 1.2;
        silhouetteGroup.position.y = -0.25 + silAppear * 0.3;
        haloMat.opacity =
          elapsed < 3.05
            ? 0.22 + silAppear * 0.35
            : Math.max(0.28, 0.82 - (elapsed - 3.05) * 0.2);
        silhouetteMat.emissiveIntensity = elapsed > 3.05 ? 0.55 : 0.12 + silAppear * 0.25;
        rarityRimLight.intensity = elapsed > 3.05 ? 10 * vfx.beamIntensity : silAppear * 3.2;
        beamCenterMat.opacity = elapsed > 3.05 ? 0.42 : silAppear * 0.14;

        if (vfx.monoliths) {
          const monoRise = easeOutCubic(Math.min(1, Math.max(0, (elapsed - 2.9) / 0.8)));
          monolithGroup.children.forEach((child) => {
            child.position.y = -3.2 + monoRise * 3.22;
          });
        }

        smokeSprites.forEach((item) => {
          item.sprite.position.x = item.baseX + Math.sin(elapsed * item.speed + item.phase) * 0.45;
          item.sprite.material.opacity = elapsed > 3.05 ? 0.18 : 0.24;
        });

        // Fireworks & Floating Sparks
        const posAttr = particleGeo.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < particleCount; i++) {
          const ix = i * 3;
          if (elapsed >= 3.05 && elapsed < 3.75 && vfx.fireworks) {
            arr[ix] += pVelocities[ix] * dt * 2.4;
            arr[ix + 1] += pVelocities[ix + 1] * dt * 2.1;
            arr[ix + 2] += pVelocities[ix + 2] * dt * 2.4;
          } else {
            const rotSpeed = elapsed < 3.05 ? 1.25 : 0.45;
            const x = arr[ix];
            const z = arr[ix + 2];
            const cos = Math.cos(dt * rotSpeed);
            const sin = Math.sin(dt * rotSpeed);
            arr[ix] = x * cos - z * sin;
            arr[ix + 2] = x * sin + z * cos;
            arr[ix + 1] += dt * (0.45 + (i % 5) * 0.1);
          }
          if (arr[ix + 1] > 5.2 || Math.abs(arr[ix]) > 8.5) {
            const ang = Math.random() * Math.PI * 2;
            const rad = 0.6 + Math.random() * 4.5;
            arr[ix] = Math.cos(ang) * rad;
            arr[ix + 1] = 0.1;
            arr[ix + 2] = Math.sin(ang) * rad - 0.5;
          }
        }
        posAttr.needsUpdate = true;

        renderer?.render(scene, camera);
      };

      rafId = window.requestAnimationFrame(animate);
    } catch (err) {
      console.warn('Cinema 3D fallback active:', err);
      const fallbackAnimate = (now: number) => {
        rafId = window.requestAnimationFrame(fallbackAnimate);
        const elapsed = skippedRef.current ? 4.8 : (now - startTime) / 1000;
        advanceTimeline(elapsed);
      };
      rafId = window.requestAnimationFrame(fallbackAnimate);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      if (handleResize) {
        window.removeEventListener('resize', handleResize);
      }
      disposableGeometries.forEach((g) => g.dispose());
      disposableMaterials.forEach((m) => m.dispose());
      disposableTextures.forEach((t) => t.dispose());
      envTarget?.dispose();
      pmrem?.dispose();
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, [updateBeat, updateStage, vfx, walkoutCard]);

  // 3D card reveal transform: spins cleanly 540deg -> 0deg during reveal phase
  const cardSpinDeg = stage === 'reveal' ? (1 - revealProgress) * 540 : 0;
  const cardScale = stage === 'reveal' ? 0.35 + revealProgress * 0.65 : 1;

  return (
    <div
      className="fixed inset-0 z-[80] flex h-[100dvh] w-[100dvw] flex-col overflow-hidden bg-black text-white select-none"
      role="dialog"
      aria-modal="true"
      aria-label={`${packName} Pack Opening`}
    >
      {/* 3D PLAYBOOK -> NEON TUNNEL -> STADIUM WALKOUT CANVAS */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* LIGHT EXPLOSION & RARITY AURA BEHIND REVEALED CARD */}
      {(stage === 'reveal' || stage === 'final') && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(circle at 50% 48%, ${vfx.primaryCss}${
              stage === 'reveal' ? '55' : '26'
            } 0%, ${vfx.secondaryCss}1c 38%, transparent 72%)`,
          }}
          aria-hidden="true"
        />
      )}

      {/* WHITE-GOLD IMPACT FLASH ON PLAYBOOK OPEN & CARD REVEAL */}
      {flashIntensity > 0.01 && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: flashIntensity * 0.82,
            background: `radial-gradient(circle at center, #ffffff 0%, ${vfx.primaryCss} 45%, transparent 82%)`,
          }}
          aria-hidden="true"
        />
      )}

      {/* INTENSE GOLDEN LIGHTNING OVERLAY FOR LEGENDARY / ICONIC / SPECIAL */}
      {vfx.lightning && (stage === 'reveal' || stage === 'final') && (
        <svg
          viewBox="0 0 1000 600"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-75"
          aria-hidden="true"
        >
          <defs>
            <filter id="goldBoltGlow">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <polyline
            points="120,0 165,115 130,155 215,285 180,320 265,485"
            fill="none"
            stroke="#FEF08A"
            strokeWidth="4"
            filter="url(#goldBoltGlow)"
            className={stage === 'reveal' ? 'animate-pulse' : 'opacity-45'}
          />
          <polyline
            points="880,0 830,120 865,165 775,295 815,335 725,495"
            fill="none"
            stroke="#FBBF24"
            strokeWidth="4"
            filter="url(#goldBoltGlow)"
            className={stage === 'reveal' ? 'animate-pulse' : 'opacity-45'}
          />
          <polyline
            points="310,0 345,88 320,125 390,220"
            fill="none"
            stroke={vfx.primaryCss}
            strokeWidth="2.5"
            filter="url(#goldBoltGlow)"
          />
          <polyline
            points="690,0 655,95 680,130 610,225"
            fill="none"
            stroke={vfx.secondaryCss}
            strokeWidth="2.5"
            filter="url(#goldBoltGlow)"
          />
        </svg>
      )}

      {/* SCREEN FADE-IN CURTAIN */}
      {fadeOpacity > 0.01 && (
        <div
          className="pointer-events-none absolute inset-0 z-40 bg-black"
          style={{ opacity: fadeOpacity }}
          aria-hidden="true"
        />
      )}

      {/* TOP BAR: PACK LABEL + SOUND ON/OFF + SKIP */}
      <div className="relative z-30 flex items-center justify-between gap-2 px-3 sm:px-6 pt-2.5 sm:pt-4 shrink-0">
        <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/75 px-3 py-1.5">
          <Sparkles className="h-4 w-4 shrink-0" style={{ color: vfx.primaryCss }} />
          <div className="leading-tight">
            <p className="text-[10px] font-bold tracking-[0.22em] text-slate-300 uppercase">
              {packName}
            </p>
            <p
              className="font-display text-xs sm:text-sm font-extrabold uppercase"
              style={{ color: vfx.primaryCss }}
            >
              {stage === 'fade' || stage === 'playbook'
                ? 'Opening NX Scouting Playbook...'
                : stage === 'tunnel'
                  ? 'Stadium Tunnel Walkout...'
                  : vfx.badgeText}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleSound}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-black/75 px-3 py-1.5 text-xs font-extrabold text-white transition-colors hover:border-emerald-400"
            aria-label={muted ? 'Turn Sound ON' : 'Turn Sound OFF'}
          >
            {muted ? (
              <>
                <VolumeX className="h-4 w-4 text-rose-400" />
                <span>Sound OFF</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 text-emerald-400" />
                <span>Sound ON</span>
              </>
            )}
          </button>

          {stage !== 'final' && (
            <button
              type="button"
              onClick={handleSkip}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/80 bg-black/80 px-3.5 py-1.5 text-xs font-extrabold text-[#FDE047] uppercase transition-colors hover:bg-[#D4AF37] hover:text-slate-950"
            >
              <FastForward className="h-3.5 w-3.5" />
              <span>Skip</span>
            </button>
          )}
        </div>
      </div>

      {/* CENTER STAGE CONTENT */}
      <div className="relative z-20 flex flex-1 min-h-0 flex-col items-center justify-center px-3 sm:px-6 pb-3 sm:pb-5">
        {/* PHASE 1: PLAYBOOK INTRO CAPTION */}
        {(stage === 'fade' || stage === 'playbook') && (
          <div className="pointer-events-none mt-auto mb-5 sm:mb-8 text-center space-y-1">
            <p className="font-mono-tabular text-[11px] sm:text-xs font-bold tracking-[0.34em] text-cyan-300 uppercase">
              NX SPORTS SCOUTING REPORT
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-wide text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
              PREPARING WALKOUT...
            </h2>
          </div>
        )}

        {/* PHASE 2: TUNNEL WALKOUT BEATS (NATION FLAG -> POSITION -> CLUB SHIELD & PYRO FLAMES) */}
        {stage === 'tunnel' && (
          <div className="pointer-events-none flex flex-col items-center justify-center text-center">
            {tunnelBeat === 'flag' && (
              <div className="flex flex-col items-center gap-3 animate-in fade-in zoom-in-75 duration-300">
                <span
                  className="font-mono-tabular text-[11px] sm:text-xs font-extrabold tracking-[0.36em] uppercase"
                  style={{ color: vfx.primaryCss }}
                >
                  Nationality
                </span>
                <div
                  className="rounded-2xl border-2 p-2.5 bg-black/70 shadow-[0_0_55px_rgba(56,189,248,0.55)]"
                  style={{ borderColor: vfx.primaryCss }}
                >
                  <CountryFlagSvg
                    code={nationality.code}
                    title={nationality.country}
                    className="h-24 w-36 sm:h-32 sm:w-48 rounded-lg"
                  />
                </div>
                <h2 className="font-display text-3xl sm:text-5xl font-black tracking-wider text-white uppercase drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)]">
                  {nationality.country}
                </h2>
              </div>
            )}

            {tunnelBeat === 'position' && (
              <div className="flex flex-col items-center gap-2 animate-in fade-in zoom-in-75 duration-300">
                <span className="font-mono-tabular text-[11px] sm:text-xs font-extrabold tracking-[0.38em] text-cyan-300 uppercase">
                  Position &amp; Rating
                </span>
                <div
                  className="font-display text-7xl sm:text-9xl font-black italic leading-none text-white drop-shadow-[0_0_40px_rgba(56,189,248,0.75)]"
                  style={{ WebkitTextStroke: `2px ${vfx.primaryCss}` }}
                >
                  {walkoutCard.displayPosition ?? walkoutCard.role}
                </div>
                <div
                  className="rounded-xl border px-4 py-1 font-mono-tabular text-lg sm:text-2xl font-black text-slate-950 uppercase"
                  style={{
                    backgroundColor: vfx.primaryCss,
                    borderColor: '#ffffff',
                  }}
                >
                  {walkoutCard.ovr} OVR · {vfx.label}
                </div>
              </div>
            )}

            {tunnelBeat === 'club' && (
              <div className="relative flex items-center justify-center gap-4 sm:gap-8 animate-in fade-in zoom-in-75 duration-300">
                {/* Left Pyro Jet */}
                <div
                  className="h-32 w-8 sm:h-44 sm:w-12 rounded-full bg-gradient-to-t from-orange-600 via-amber-400 to-yellow-100 blur-[3px] animate-pulse opacity-90"
                  aria-hidden="true"
                />

                {/* Center Sculpted Metallic Club Shield Medallion */}
                <div className="flex flex-col items-center gap-2.5">
                  <span
                    className="font-mono-tabular text-[11px] sm:text-xs font-extrabold tracking-[0.35em] uppercase"
                    style={{ color: vfx.primaryCss }}
                  >
                    Club Crest
                  </span>
                  <div
                    className="flex h-32 w-32 sm:h-40 sm:w-40 items-center justify-center rounded-3xl border-4 bg-gradient-to-b from-[#1e293b] via-[#09111f] to-[#02060c] shadow-[0_0_60px_rgba(250,204,21,0.55)]"
                    style={{ borderColor: vfx.primaryCss }}
                  >
                    <ClubCrest
                      teamId={walkoutCard.clubId}
                      size={isMobileLandscape ? 78 : 104}
                    />
                  </div>
                  <h2 className="font-display text-2xl sm:text-4xl font-black tracking-wider text-white uppercase drop-shadow-[0_4px_20px_rgba(0,0,0,0.95)]">
                    {walkoutCard.clubName}
                  </h2>
                </div>

                {/* Right Pyro Jet */}
                <div
                  className="h-32 w-8 sm:h-44 sm:w-12 rounded-full bg-gradient-to-t from-orange-600 via-amber-400 to-yellow-100 blur-[3px] animate-pulse opacity-90"
                  aria-hidden="true"
                />
              </div>
            )}
          </div>
        )}

        {/* PHASE 3: 3D ROTATING PLAYER CARD REVEAL */}
        {stage === 'reveal' && (
          <div className="flex flex-col items-center justify-center gap-2 sm:gap-3">
            <div
              className="rounded-lg border px-3 py-1 text-[10px] sm:text-xs font-extrabold tracking-[0.26em] uppercase"
              style={{
                borderColor: `${vfx.primaryCss}88`,
                backgroundColor: 'rgba(4, 10, 18, 0.85)',
                color: vfx.primaryCss,
                opacity: revealProgress,
              }}
            >
              {vfx.label} · {walkoutCard.ovr} {walkoutCard.displayPosition ?? walkoutCard.role}
            </div>

            <div
              style={{
                transform: `perspective(1200px) rotateY(${cardSpinDeg}deg) scale(${cardScale})`,
                transformStyle: 'preserve-3d',
                filter: `drop-shadow(0 0 38px ${vfx.primaryCss}cc)`,
              }}
            >
              <PlayerCardView
                card={walkoutCard}
                size={isMobileLandscape ? 'sm' : 'lg'}
                showSkillPlaque
              />
            </div>

            <div
              className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-white/20 bg-black/80 px-4 py-1.5"
              style={{ opacity: revealProgress }}
            >
              <Zap className="h-3.5 w-3.5" style={{ color: vfx.primaryCss }} />
              <span className="text-xs font-bold text-slate-200">
                Special Skill: <strong className="text-white">{skillLabel}</strong>
              </span>
            </div>
          </div>
        )}

        {/* PHASE 4: FINAL SCREEN (OBTAINED PLAYER(S) + FIND BEST PLAYER TRACKER + MY CLUB) */}
        {stage === 'final' && (
          <div
            className={`flex w-full max-w-6xl min-h-0 flex-col justify-between gap-2.5 sm:gap-4 ${
              isMobileLandscape ? 'h-full py-1' : 'max-h-full py-2'
            }`}
          >
            {/* Confirmed Signing + Best Player Hunt Banner */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/15 bg-[#060F1A]/90 px-3.5 py-2 sm:px-5 sm:py-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <p className="font-display text-lg sm:text-2xl font-extrabold text-white truncate leading-tight">
                    {cards.length > 1
                      ? `${cards.length} Unique Players Signed to My Club!`
                      : `${walkoutCard.name} (${walkoutCard.ovr} ${walkoutCard.displayPosition ?? walkoutCard.role})`}
                  </p>
                  <p className="text-[11px] sm:text-xs font-semibold text-emerald-300 truncate">
                    Saved automatically to My Club · Skill: {skillLabel}
                    {duplicateCount > 0 &&
                      ` · ${duplicateCount} duplicate(s) → +${dupCoinBonusTotal.toLocaleString()} Coins`}
                  </p>
                </div>
              </div>

              {/* Find Best Player Tracker */}
              <div
                className="flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold shrink-0"
                style={{
                  borderColor: hitPackBest ? '#FDE047' : `${vfx.primaryCss}66`,
                  backgroundColor: 'rgba(10, 18, 28, 0.9)',
                }}
              >
                <Crown
                  className="h-4 w-4 shrink-0"
                  style={{ color: hitPackBest ? '#FDE047' : vfx.primaryCss }}
                />
                <div className="leading-tight text-left">
                  <span className="block text-[9px] font-extrabold tracking-wider text-slate-300 uppercase">
                    {hitPackBest ? 'Pack #1 Best Player Found!' : 'Hunt Best Player in Pack'}
                  </span>
                  <span className="text-white">
                    {hitPackBest
                      ? `${walkoutCard.name} (${walkoutCard.ovr} OVR)`
                      : `Pulled ${walkoutCard.ovr} OVR · Best: ${packTopTarget.name} (${packTopTarget.ovr})`}
                  </span>
                </div>
              </div>
            </div>

            {/* Cards Showcase: Single Walkout OR Side-by-side Best Pull + 10x Grid */}
            <div
              className={`flex flex-1 min-h-0 items-center justify-center gap-3 sm:gap-5 ${
                cards.length > 1
                  ? isMobileLandscape
                    ? 'flex-row items-stretch'
                    : 'flex-col lg:flex-row'
                  : 'flex-col'
              }`}
            >
              {/* Spotlight / Walkout Card with Interactive 3D Pointer Tilt */}
              <div
                onPointerMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const px = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
                  const py = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
                  setCardTilt({ rx: -py * 11, ry: px * 14 });
                }}
                onPointerLeave={() => setCardTilt({ rx: 0, ry: 0 })}
                className={`flex flex-col items-center justify-center shrink-0 ${
                  cards.length > 1 && isMobileLandscape ? 'w-[185px]' : ''
                }`}
                style={{
                  transform: `perspective(900px) rotateX(${cardTilt.rx}deg) rotateY(${cardTilt.ry}deg)`,
                  transition: 'transform 160ms ease-out',
                  filter: `drop-shadow(0 0 28px ${vfx.primaryCss}99)`,
                }}
              >
                {cards.length > 1 && (
                  <span
                    className="mb-1 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase text-slate-950"
                    style={{ backgroundColor: vfx.primaryCss }}
                  >
                    <Crown className="h-3 w-3" />
                    <span>Best Pull · {walkoutCard.ovr} OVR</span>
                  </span>
                )}
                <PlayerCardView
                  card={walkoutCard}
                  size={
                    cards.length > 1
                      ? 'sm'
                      : isUltraCompactLandscape
                        ? 'sm'
                        : isMobileLandscape
                          ? 'md'
                          : 'lg'
                  }
                  showSkillPlaque
                  selected
                  badgeText={`${vfx.label} · ${skillLabel}`}
                />
              </div>

              {/* Remaining Unique Cards for 10x Multi-Pack */}
              {cards.length > 1 && (
                <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar rounded-2xl border border-white/12 bg-[#060F1A]/88 p-2.5 sm:p-3">
                  <div
                    className={`grid gap-2 sm:gap-2.5 ${
                      isMobileLandscape
                        ? 'grid-cols-5'
                        : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-5'
                    }`}
                  >
                    {sortedPulled.map((c) => (
                      <PlayerCardView
                        key={c.id}
                        card={c}
                        size="sm"
                        showSkillPlaque={!isMobileLandscape}
                        selected={c.id === walkoutCard.id}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Bottom Action Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] sm:min-h-[46px] rounded-xl bg-gradient-to-r from-[#FDE047] via-amber-400 to-emerald-400 px-6 sm:px-8 py-2 text-xs sm:text-sm font-extrabold tracking-wide text-slate-950 uppercase shadow-[0_0_26px_rgba(250,204,21,0.45)] transition-transform hover:scale-[1.03]"
              >
                {cards.length > 1 ? 'Collect All & Continue' : 'Collect Player'}
              </button>

              {onGoToClub && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoToClub();
                  }}
                  className="inline-flex min-h-[40px] sm:min-h-[46px] items-center gap-1.5 rounded-xl border border-emerald-400/55 bg-[#082219] px-5 py-2 text-xs sm:text-sm font-extrabold text-emerald-200 uppercase transition-colors hover:bg-emerald-400 hover:text-slate-950"
                >
                  <Shield className="h-4 w-4" />
                  <span>Open My Club</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
