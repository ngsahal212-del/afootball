import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { soundEngine } from '../audio/soundEngine';
import { loadProcessedTriangleLogo } from '../utils/logoTexture';
import { COLLAGE_IMAGE_PATH } from './CoverScreen';

const INTRO_ANIMATION_DURATION = 5.0; // seconds total including hold & fade

interface CinematicIntroProps {
  onComplete: () => void;
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function easeInOutQuad(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

function createSoftGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 2, 128, 128, 126);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.58)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.14)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBeamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const vGrad = ctx.createLinearGradient(0, 0, 0, 256);
  vGrad.addColorStop(0, 'rgba(255,255,255,0.34)');
  vGrad.addColorStop(0.45, 'rgba(255,255,255,0.12)');
  vGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, 128, 256);

  ctx.globalCompositeOperation = 'destination-in';
  const hGrad = ctx.createLinearGradient(0, 0, 128, 0);
  hGrad.addColorStop(0, 'rgba(255,255,255,0)');
  hGrad.addColorStop(0.5, 'rgba(255,255,255,1)');
  hGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hGrad;
  ctx.fillRect(0, 0, 128, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFloorVignetteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 250);
  grad.addColorStop(0, 'rgba(0,0,0,0.48)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.82)');
  grad.addColorStop(1, 'rgba(0,0,0,1)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(256, 256, 118, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(40, 256);
  ctx.lineTo(472, 256);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const CinematicIntro: React.FC<CinematicIntroProps> = ({ onComplete }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [textReveal, setTextReveal] = useState(0);
  const [fadingOut, setFadingOut] = useState(false);

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    soundEngine.stopIntro();
    setFadingOut(true);
    window.setTimeout(() => {
      onCompleteRef.current();
    }, 450);
  }, []);

  useEffect(() => {
    // Preload cover collage photo during the 5s logo animation for instant reveal
    const coverPreload = new Image();
    coverPreload.src = COLLAGE_IMAGE_PATH;

    soundEngine.playCinematicIntro();
    const unlockAudio = () => {
      soundEngine.playCinematicIntro();
    };
    window.addEventListener('pointerdown', unlockAudio, { once: true });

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

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.FogExp2(0x000000, 0.068);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 80);
    camera.position.set(0, 0.34, 6.4);
    camera.lookAt(0, -0.1, 0);

    // Lighting: White Neon & Stadium Spotlight Sweep
    const ambient = new THREE.AmbientLight(0xffffff, 0.08);
    scene.add(ambient);

    const sweepLight = new THREE.SpotLight(0xffffff, 0, 26, Math.PI / 5, 0.65, 1.2);
    sweepLight.position.set(-4.2, 4.5, 4.2);
    scene.add(sweepLight);
    scene.add(sweepLight.target);

    const rimLeft = new THREE.PointLight(0xffffff, 0, 14, 1.5);
    rimLeft.position.set(-2.6, 1.4, -1.2);
    scene.add(rimLeft);

    const rimRight = new THREE.PointLight(0xffffff, 0, 14, 1.5);
    rimRight.position.set(2.6, 1.4, -1.2);
    scene.add(rimRight);

    const neonCoreLight = new THREE.PointLight(0xffffff, 0, 10, 1.4);
    neonCoreLight.position.set(0, 0.25, 1.2);
    scene.add(neonCoreLight);

    // Subtle Volumetric Stadium Floodlight Beams
    const beamTex = createBeamTexture();
    const beamGeo = new THREE.PlaneGeometry(2.6, 11.5);
    const beamMat = new THREE.MeshBasicMaterial({
      map: beamTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const beamSpecs = [
      { x: -4.8, y: 3.4, z: -5.5, rotZ: -0.44 },
      { x: -2.2, y: 3.8, z: -6.2, rotZ: -0.22 },
      { x: 2.2, y: 3.8, z: -6.2, rotZ: 0.22 },
      { x: 4.8, y: 3.4, z: -5.5, rotZ: 0.44 },
    ];
    const beams = beamSpecs.map((spec) => {
      const m = new THREE.Mesh(beamGeo, beamMat);
      m.position.set(spec.x, spec.y, spec.z);
      m.rotation.z = spec.rotZ;
      scene.add(m);
      return m;
    });

    // Reflective Dark Stadium Floor
    const floorY = -1.68;
    const floorSize = 24;
    let reflector: Reflector | null = null;
    if (!isSoftwareGl) {
      reflector = new Reflector(new THREE.PlaneGeometry(floorSize, floorSize), {
        clipBias: 0.003,
        textureWidth: Math.min(1024, Math.floor(width * 0.75)),
        textureHeight: Math.min(1024, Math.floor(height * 0.75)),
        color: 0x262930,
      });
      reflector.rotation.x = -Math.PI / 2;
      reflector.position.y = floorY;
      scene.add(reflector);
    } else {
      const fallbackFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(floorSize, floorSize),
        new THREE.MeshStandardMaterial({ color: 0x090a0c, roughness: 0.22, metalness: 0.85 })
      );
      fallbackFloor.rotation.x = -Math.PI / 2;
      fallbackFloor.position.y = floorY;
      scene.add(fallbackFloor);
    }

    const vignetteTex = createFloorVignetteTexture();
    const floorMask = new THREE.Mesh(
      new THREE.PlaneGeometry(floorSize, floorSize),
      new THREE.MeshBasicMaterial({
        map: vignetteTex,
        transparent: true,
        depthWrite: false,
      })
    );
    floorMask.rotation.x = -Math.PI / 2;
    floorMask.position.y = floorY + 0.005;
    scene.add(floorMask);

    // 3D Uploaded AFOOTBALL Triangle Emblem Group
    const logoGroup = new THREE.Group();
    logoGroup.position.set(0, 0.48, -7.2);
    logoGroup.scale.setScalar(0.75);
    scene.add(logoGroup);

    const glowTex = createSoftGlowTexture();
    const haloMaterial = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const haloSprite = new THREE.Sprite(haloMaterial);
    haloSprite.scale.set(4.8, 4.8, 1);
    haloSprite.position.set(0, 0, -0.35);
    logoGroup.add(haloSprite);

    const emblemGeo = new THREE.PlaneGeometry(2.75, 2.75);
    const frontMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0,
      roughness: 0.16,
      metalness: 0.65,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      alphaTest: 0.04,
    });

    const depthMat = new THREE.MeshStandardMaterial({
      color: 0xd4d4d8,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0,
      roughness: 0.25,
      metalness: 0.85,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      alphaTest: 0.04,
    });

    const sliceOffsets = [-0.06, -0.04, -0.02, 0, 0.02, 0.04];
    sliceOffsets.forEach((zOff) => {
      const m = new THREE.Mesh(emblemGeo, depthMat);
      m.position.z = zOff;
      logoGroup.add(m);
    });
    const frontMesh = new THREE.Mesh(emblemGeo, frontMat);
    frontMesh.position.z = 0.065;
    logoGroup.add(frontMesh);

    const backMesh = new THREE.Mesh(emblemGeo, frontMat);
    backMesh.position.z = -0.065;
    logoGroup.add(backMesh);

    // Apply exact uploaded triangle logo PNG texture
    let uploadedTex: THREE.CanvasTexture | null = null;
    loadProcessedTriangleLogo()
      .then(({ canvas }) => {
        if (disposed) return;
        uploadedTex = new THREE.CanvasTexture(canvas);
        uploadedTex.colorSpace = THREE.SRGBColorSpace;
        uploadedTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        uploadedTex.needsUpdate = true;

        frontMat.map = uploadedTex;
        frontMat.emissiveMap = uploadedTex;
        frontMat.needsUpdate = true;

        depthMat.map = uploadedTex;
        depthMat.emissiveMap = uploadedTex;
        depthMat.needsUpdate = true;
      })
      .catch(() => {
        // ignore texture failure gracefully
      });

    // Glowing White Stadium Particles
    const particleCount = isSoftwareGl ? 160 : 380;
    const pPositions = new Float32Array(particleCount * 3);
    const pSpeeds = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 14;
      pPositions[i * 3 + 1] = -1.4 + Math.random() * 6.2;
      pPositions[i * 3 + 2] = -9 + Math.random() * 14;
      pSpeeds[i] = 0.6 + Math.random() * 1.4;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const particleMat = new THREE.PointsMaterial({
      size: 0.14,
      map: glowTex,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 240);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);
    window.addEventListener('resize', onResize);

    let disposed = false;
    let frameId = 0;
    const startTime = performance.now();
    let prevTime = startTime;

    const animate = () => {
      if (disposed) return;
      const now = performance.now();
      const elapsed = (now - startTime) / 1000;
      const delta = Math.min((now - prevTime) / 1000, 0.05);
      prevTime = now;

      // 1. Stadium Atmosphere & Floodlight Beams
      const atmoT = easeInOutQuad((elapsed - 0.15) / 1.4);
      beamMat.opacity = atmoT * 0.28;
      beams.forEach((b, idx) => {
        b.rotation.z = beamSpecs[idx].rotZ + Math.sin(elapsed * 0.8 + idx) * 0.03;
      });

      // 2. White Neon Lighting Sweep & Rim Lights
      const lightT = easeOutCubic((elapsed - 0.35) / 1.9);
      sweepLight.intensity = lightT * 42;
      const sweepPhase = Math.min(1, Math.max(0, (elapsed - 0.35) / 2.6));
      sweepLight.position.x = -5.5 + easeInOutQuad(sweepPhase) * 11;
      rimLeft.intensity = lightT * 18;
      rimRight.intensity = lightT * 18;
      neonCoreLight.intensity = easeOutCubic((elapsed - 0.6) / 1.6) * 8.5;

      // 3. Original White Triangle Logo Reveal, 3D Rotation & Forward Movement
      const revealT = easeOutCubic((elapsed - 0.45) / 0.85);
      const moveT = easeOutCubic((elapsed - 0.45) / 2.35);

      frontMat.opacity = revealT;
      depthMat.opacity = revealT * 0.92;
      const neonPulse = elapsed > 2.4 ? 1 + Math.sin(elapsed * 2.6) * 0.08 : 1;
      frontMat.emissiveIntensity = revealT * 1.45 * neonPulse;
      depthMat.emissiveIntensity = revealT * 0.65;
      haloMaterial.opacity = easeInOutQuad((elapsed - 0.7) / 1.5) * 0.42 * neonPulse;

      const hoverY = elapsed > 2.6 ? Math.sin(elapsed * 1.6) * 0.035 : 0;
      logoGroup.position.set(0, 0.48 + hoverY, -7.2 + moveT * 7.45);
      logoGroup.rotation.y = (1 - moveT) * -0.96;
      logoGroup.rotation.x = (1 - moveT) * 0.18;
      logoGroup.scale.setScalar(0.74 + moveT * 0.24);

      // 4. Particles Drift
      particleMat.opacity = easeInOutQuad((elapsed - 0.35) / 1.2) * 0.72;
      const posArr = particleGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < particleCount; i++) {
        posArr[i * 3 + 2] += pSpeeds[i] * delta;
        posArr[i * 3 + 1] += Math.sin(elapsed + i) * 0.12 * delta;
        if (posArr[i * 3 + 2] > 6) {
          posArr[i * 3 + 2] = -9;
          posArr[i * 3] = (Math.random() - 0.5) * 14;
        }
      }
      particleGeo.attributes.position.needsUpdate = true;

      // 5. Camera Subtle Push-In
      const camPush = easeInOutQuad(Math.min(1, elapsed / 4.4));
      camera.position.z = 6.4 - camPush * 0.5;
      camera.position.y = 0.34 - camPush * 0.06;
      camera.lookAt(0, -0.1, 0);

      // 6. AFOOTBALL Text Reveal Timeline (2.05s -> 3.3s)
      const nextText = Math.max(0, Math.min(1, (elapsed - 2.05) / 1.25));
      setTextReveal(nextText);

      // 7. Auto-advance into Full-Screen Photo Cover after 5s animation + hold
      if (elapsed >= INTRO_ANIMATION_DURATION - 0.45 && !completedRef.current) {
        finishIntro();
      }

      renderer.render(scene, camera);
      if (!completedRef.current) {
        frameId = requestAnimationFrame(animate);
      }
    };

    frameId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('resize', onResize);
      ro.disconnect();
      cancelAnimationFrame(frameId);
      soundEngine.stopIntro();

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
          else m.material?.dispose();
        }
      });
      particleGeo.dispose();
      particleMat.dispose();
      haloMaterial.dispose();
      glowTex.dispose();
      beamTex.dispose();
      vignetteTex.dispose();
      uploadedTex?.dispose();
      reflector?.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [finishIntro]);

  const textEased = easeOutCubic(textReveal);
  const trackingEm = 0.62 - textEased * 0.34;
  const lineScale = easeInOutQuad(textReveal);

  return (
    <div
      className={`fixed inset-0 z-50 h-[100dvh] w-[100dvw] overflow-hidden bg-black transition-opacity duration-400 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-label="AFOOTBALL Opening Experience"
    >
      {/* Fullscreen Three.js Canvas */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* AFOOTBALL Logo Title Underneath the 3D Triangle */}
      <div className="pointer-events-none fixed inset-x-0 bottom-[16%] sm:bottom-[15%] z-10 flex flex-col items-center px-4 text-center">
        <div
          className="h-px w-44 sm:w-64 bg-gradient-to-r from-transparent via-white/80 to-transparent mb-4 transition-transform duration-300"
          style={{
            transform: `scaleX(${lineScale})`,
            opacity: textEased * 0.85,
          }}
        />
        <h1
          className="font-display text-4xl sm:text-6xl font-extrabold uppercase text-white select-none"
          style={{
            opacity: textEased,
            letterSpacing: `${trackingEm}em`,
            marginRight: `-${trackingEm}em`,
            transform: `translate3d(0, ${(1 - textEased) * 18}px, 0)`,
            textShadow:
              '0 0 24px rgba(255,255,255,0.55), 0 0 56px rgba(255,255,255,0.22)',
          }}
        >
          AFOOTBALL
        </h1>
        <p
          className="mt-2 font-mono-tabular text-[11px] sm:text-xs font-semibold tracking-[0.42em] text-white/70 uppercase select-none"
          style={{
            opacity: Math.max(0, (textEased - 0.35) / 0.65),
          }}
        >
          YOUR FOOTBALL. YOUR GAME.
        </p>
      </div>

      {/* Skip Intro Button */}
      <button
        type="button"
        onClick={finishIntro}
        className="fixed bottom-5 right-5 sm:bottom-7 sm:right-7 z-20 rounded-lg border border-white/25 bg-black/75 px-4 py-2 text-xs font-bold tracking-widest text-white/90 uppercase transition-colors hover:border-white hover:bg-white hover:text-black"
      >
        Skip Intro &rarr;
      </button>
    </div>
  );
};
