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
import { CardRarity, PackTierId, PlayerCard } from '../types/game';
import { useViewportMode } from '../utils/viewport';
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

type CinemaStage = 'fade' | 'spin' | 'reveal' | 'final';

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
    badgeText: 'BLUE ENERGY REVEAL',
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
    badgeText: 'GOLD & EMERALD SURGE',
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

function createFootballTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle hexagonal leather shading gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, 512);
  bgGrad.addColorStop(0, '#e2e8f0');
  bgGrad.addColorStop(0.5, '#ffffff');
  bgGrad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1024, 512);

  // Classic stitched pentagons + blue/green tech circuit seams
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

  // Equator championship trim line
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
  grad.addColorStop(0, 'rgba(255,255,255,0.45)');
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

  // Subtle turf stripes + stadium center circle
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

  // Metallic gold/rarity frame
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
  const [stage, setStage] = useState<CinemaStage>('fade');
  const [revealProgress, setRevealProgress] = useState(0);
  const [fadeOpacity, setFadeOpacity] = useState(1);
  const [flashIntensity, setFlashIntensity] = useState(0);
  const [cardTilt, setCardTilt] = useState({ rx: 0, ry: 0 });
  const audioRevealPlayedRef = useRef(false);
  const skippedRef = useRef(false);

  // Best player from the pulled pack is the walkout star!
  const sortedPulled = useMemo(() => [...cards].sort((a, b) => b.ovr - a.ovr), [cards]);
  const walkoutCard = sortedPulled[0] ?? cards[0] ?? PLAYER_CARDS[0];
  const packTopTarget = useMemo(() => getPackBestPlayer(packId), [packId]);
  const vfx = RARITY_VFX[walkoutCard.rarity] ?? RARITY_VFX.epic;
  const skillLabel = useMemo(() => getCardSkillDisplay(walkoutCard), [walkoutCard]);
  const hitPackBest = walkoutCard.id === packTopTarget.id || walkoutCard.ovr >= packTopTarget.ovr;

  const updateStage = useCallback((next: CinemaStage) => {
    stageRef.current = next;
    setStage(next);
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
    updateStage('final');
  }, [updateStage, walkoutCard.rarity]);

  const handleToggleSound = useCallback(() => {
    const nextMuted = !muted;
    soundEngine.setMuted(nextMuted);
    onToggleMute();
    if (!nextMuted && (stageRef.current === 'fade' || stageRef.current === 'spin')) {
      soundEngine.playPackOpeningSequence(walkoutCard.rarity);
    }
  }, [muted, onToggleMute, walkoutCard.rarity]);

  // Start cinematic Web Audio when cinema opens
  useEffect(() => {
    audioRevealPlayedRef.current = false;
    skippedRef.current = false;
    soundEngine.playPackOpeningSequence(walkoutCard.rarity);

    const onUnlock = () => {
      if (!muted && (stageRef.current === 'fade' || stageRef.current === 'spin')) {
        soundEngine.playPackOpeningSequence(walkoutCard.rarity);
      }
    };
    window.addEventListener('pointerdown', onUnlock, { once: true });

    return () => {
      window.removeEventListener('pointerdown', onUnlock);
      soundEngine.stopPackOpeningAudio();
    };
  }, [walkoutCard.id, walkoutCard.rarity, muted]);

  // Three.js Stadium Walkout & 3D Rotating Football Scene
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
      if (elapsed < 0.45) {
        if (stageRef.current !== 'fade') updateStage('fade');
        setFadeOpacity(1 - easeOutCubic(elapsed / 0.45));
      } else if (elapsed < 2.75) {
        if (stageRef.current !== 'spin') updateStage('spin');
        setFadeOpacity(0);
      } else if (elapsed < 4.25) {
        if (stageRef.current !== 'reveal') updateStage('reveal');
        if (!explosionTriggered) {
          explosionTriggered = true;
          if (!audioRevealPlayedRef.current) {
            audioRevealPlayedRef.current = true;
            soundEngine.playPackRevealExplosion(walkoutCard.rarity);
          }
        }
        const rp = easeOutCubic((elapsed - 2.75) / 1.15);
        setRevealProgress(rp);
        const burstDecay = Math.max(0, 1 - (elapsed - 2.75) / 0.65);
        setFlashIntensity(burstDecay);
      } else {
        if (stageRef.current !== 'final') updateStage('final');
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
      scene.fog = new THREE.FogExp2(0x030812, 0.042);

      pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new RoomEnvironment();
      envTarget = pmrem.fromScene(envScene, 0.04);
      scene.environment = envTarget.texture;
      envScene.dispose();

      const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 90);
      camera.position.set(0, 1.85, 8.6);
      camera.lookAt(0, 1.25, 0);

    // Lighting: balanced ambient + blue/emerald pack lights + overhead stadium strobes
    const hemi = new THREE.HemisphereLight(0x60a5fa, 0x052e16, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(3.5, 6.5, 5.5);
    scene.add(keyLight);

    const blueEnergyLight = new THREE.PointLight(0x0ea5e9, 7, 16, 1.5);
    blueEnergyLight.position.set(-2.6, 1.8, 2.2);
    scene.add(blueEnergyLight);

    const greenEnergyLight = new THREE.PointLight(0x10b981, 7, 16, 1.5);
    greenEnergyLight.position.set(2.6, 1.8, 2.2);
    scene.add(greenEnergyLight);

    const rarityRimLight = new THREE.PointLight(vfx.primaryHex, 0, 22, 1.4);
    rarityRimLight.position.set(0, 2.8, -1.6);
    scene.add(rarityRimLight);

    const leftStrobe = new THREE.SpotLight(0x38bdf8, 12, 28, Math.PI / 6, 0.6, 1.2);
    leftStrobe.position.set(-5.2, 6.8, -1.5);
    scene.add(leftStrobe);
    scene.add(leftStrobe.target);

    const rightStrobe = new THREE.SpotLight(0x10b981, 12, 28, Math.PI / 6, 0.6, 1.2);
    rightStrobe.position.set(5.2, 6.8, -1.5);
    scene.add(rightStrobe);
    scene.add(rightStrobe.target);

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

    // Stadium floor with glowing pitch center circle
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
    floorMesh.position.y = 0;
    scene.add(floorMesh);

    // Distant curved stadium floodlight ring & stands silhouettes
    const stadiumGroup = new THREE.Group();
    const standGeo = trackGeo(new THREE.CylinderGeometry(13.5, 11.2, 4.6, 40, 1, true, Math.PI * 0.65, Math.PI * 1.7));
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

    // Stadium floodlight LED pods along upper rim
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

    // Volumetric stadium beams (additive transparent cones)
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

    // Center 3D Glowing Football + Blue & Green Orbital Energy Rings
    const ballGroup = new THREE.Group();
    ballGroup.position.set(0, 1.38, 0.85);

    const ballTex = trackTex(createFootballTexture());
    const ballGeo = trackGeo(new THREE.SphereGeometry(0.62, 40, 40));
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

    const energyRingGeo = trackGeo(new THREE.TorusGeometry(0.95, 0.032, 16, 72));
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
        color: 0x10b981,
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

    // Mysterious Player Silhouette emerging behind the football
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

    const torso = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.24, 0.78, 16)), silhouetteMat);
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

    // Backlight halo behind silhouette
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

    // Twin Flanking LED Walkout Monoliths (highlighted on Legendary / Iconic / Special)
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
      const faceMat = trackMat(
        new THREE.MeshBasicMaterial({
          map: faceTex,
        })
      );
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

    // Smoke sprites drifting across pitch floor
    const smokeTex = trackTex(createSmokeTexture());
    const smokeSprites: { sprite: THREE.Sprite; baseX: number; speed: number; phase: number }[] = [];
    for (let i = 0; i < 14; i++) {
      const sMat = trackMat(
        new THREE.SpriteMaterial({
          map: smokeTex,
          color: i % 2 === 0 ? 0x38bdf8 : 0x10b981,
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
        })
      );
      const sp = new THREE.Sprite(sMat);
      const bx = (i - 6.5) * 0.92;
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

    // Blue & Green Energy + Firework Particle Field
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
      const elapsed = skippedRef.current ? 4.5 : (now - startTime) / 1000;

      advanceTimeline(elapsed);

      // Spin acceleration & 3D rotation
      const spinProgress = Math.min(1, Math.max(0, (elapsed - 0.25) / 2.5));
      const spinSpeed = 2.8 + spinProgress * 12.5;
      if (elapsed < 2.85) {
        ballMesh.rotation.y += dt * spinSpeed;
        ballMesh.rotation.x += dt * (spinSpeed * 0.45);
        ballGroup.position.y = 1.38 + Math.sin(elapsed * 4.5) * 0.08;
        ballGroup.scale.setScalar(1 + Math.sin(elapsed * 6) * 0.035);
      } else {
        // Ball blasts outward/back as card takes center stage
        const after = Math.min(1, (elapsed - 2.75) / 0.6);
        ballGroup.scale.setScalar(Math.max(0.01, 1 - after));
        ballGroup.visible = after < 0.95;
      }

      blueRing.rotation.z += dt * (2.6 + spinProgress * 4.5);
      greenRing.rotation.z -= dt * (2.9 + spinProgress * 4.5);

      // Shockwave ring expansion at 2.75s
      if (elapsed >= 2.75 && elapsed < 3.65) {
        const sw = (elapsed - 2.75) / 0.9;
        shockwave.visible = true;
        shockwave.scale.setScalar(1 + sw * 9.5);
        shockwaveMat.opacity = (1 - sw) * 0.85;
      } else {
        shockwave.visible = false;
      }

      // Flashing stadium lights + beams
      const strobeFreq = elapsed < 2.75 ? 10 + spinProgress * 14 : 4;
      const pulseA = 0.5 + 0.5 * Math.sin(elapsed * strobeFreq);
      const pulseB = 0.5 + 0.5 * Math.cos(elapsed * strobeFreq * 0.92);
      leftStrobe.intensity = (8 + pulseA * 18) * (elapsed > 2.75 ? vfx.beamIntensity : 1);
      rightStrobe.intensity = (8 + pulseB * 18) * (elapsed > 2.75 ? vfx.beamIntensity : 1);
      leftStrobe.target.position.set(Math.sin(elapsed * 2.1) * 1.4, 1.2, 0);
      rightStrobe.target.position.set(-Math.sin(elapsed * 2.1) * 1.4, 1.2, 0);

      beamLeftMat.opacity = 0.14 + pulseA * 0.24;
      beamRightMat.opacity = 0.14 + pulseB * 0.24;
      beamLeft.rotation.z = -0.35 + Math.sin(elapsed * 1.8) * 0.14;
      beamRight.rotation.z = 0.35 - Math.sin(elapsed * 1.8) * 0.14;

      podMaterials.forEach((pm, idx) => {
        const active = Math.sin(elapsed * 12 + idx * 0.9) > 0;
        pm.color.setHex(
          elapsed > 2.75
            ? active
              ? vfx.primaryHex
              : vfx.secondaryHex
            : active
              ? 0x38bdf8
              : 0x10b981
        );
      });

      // Silhouette rises & glows from mist during spin, radiates rarity aura during reveal
      const silAppear = easeOutCubic(Math.min(1, Math.max(0, (elapsed - 0.85) / 1.4)));
      silhouetteGroup.position.z = -2.6 + silAppear * 1.2;
      silhouetteGroup.position.y = -0.25 + silAppear * 0.3;
      haloMat.opacity =
        elapsed < 2.75
          ? 0.22 + silAppear * 0.35
          : Math.max(0.28, 0.82 - (elapsed - 2.75) * 0.2);
      silhouetteMat.emissiveIntensity = elapsed > 2.75 ? 0.55 : 0.12 + silAppear * 0.25;
      rarityRimLight.intensity = elapsed > 2.75 ? 10 * vfx.beamIntensity : silAppear * 3.2;
      beamCenterMat.opacity = elapsed > 2.75 ? 0.42 : silAppear * 0.14;

      // Monoliths rise from floor for Legendary/Iconic/Special reveals
      if (vfx.monoliths) {
        const monoRise = easeOutCubic(Math.min(1, Math.max(0, (elapsed - 2.6) / 0.8)));
        monolithGroup.children.forEach((child) => {
          child.position.y = -3.2 + monoRise * 3.22;
        });
      }

      // Smoke drifting & swirling particles
      smokeSprites.forEach((item) => {
        item.sprite.position.x = item.baseX + Math.sin(elapsed * item.speed + item.phase) * 0.45;
        item.sprite.material.opacity = elapsed > 2.75 ? 0.18 : 0.26;
      });

      const posAttr = particleGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        const ix = i * 3;
        if (elapsed >= 2.75 && elapsed < 3.45 && vfx.fireworks) {
          arr[ix] += pVelocities[ix] * dt * 2.4;
          arr[ix + 1] += pVelocities[ix + 1] * dt * 2.1;
          arr[ix + 2] += pVelocities[ix + 2] * dt * 2.4;
        } else {
          const rotSpeed = elapsed < 2.75 ? 1.25 : 0.45;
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

      // Cinematic Camera Zoom
      const targetZ = elapsed < 2.75 ? 8.6 - spinProgress * 4.15 : 5.4;
      const targetY = elapsed < 2.75 ? 1.85 - spinProgress * 0.35 : 1.55;
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 3.6, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetY, 3.6, dt);
      camera.position.x = Math.sin(elapsed * 0.9) * (elapsed < 2.75 ? 0.25 : 0.1);
      camera.lookAt(0, 1.38, 0);

      renderer?.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);
    } catch (err) {
      console.warn('Cinema 3D fallback active:', err);
      const fallbackAnimate = (now: number) => {
        rafId = window.requestAnimationFrame(fallbackAnimate);
        const elapsed = skippedRef.current ? 4.5 : (now - startTime) / 1000;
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
  }, [updateStage, vfx, walkoutCard]);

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
      {/* 3D STADIUM & GLOWING FOOTBALL CANVAS */}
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

      {/* WHITE-GOLD IMPACT FLASH ON REVEAL */}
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
              {stage === 'fade' || stage === 'spin'
                ? 'Scouting Stadium Walkout...'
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
        {/* PHASE 1 & 2: MYSTERY SCOUTING OVERLAY */}
        {(stage === 'fade' || stage === 'spin') && (
          <div className="pointer-events-none mt-auto mb-4 sm:mb-8 text-center space-y-1.5">
            <p className="font-mono-tabular text-[11px] sm:text-xs font-bold tracking-[0.32em] text-cyan-300 uppercase">
              Blue &amp; Green Stadium Energy Locked
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-wide text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]">
              INCOMING PLAYER SIGNING...
            </h2>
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
                Special Skill:{' '}
                <strong className="text-white">{skillLabel}</strong>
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
