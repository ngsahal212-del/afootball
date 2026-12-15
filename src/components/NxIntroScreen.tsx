import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { NxLogoMark, createNxMedallionTexture } from './NxLogoMark';

interface NxIntroScreenProps {
  onComplete: () => void;
}

function easeOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}

function easeInOutQuad(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

/**
 * SCREEN 01 – NX SPORTS LOGO INTRO
 * Pure black void -> center soft white light -> circular B&W NX medallion fades in ->
 * smooth 3D rotation + glow + slow zoom -> NX SPORTS identity -> transition to Loading Screen.
 */
export const NxIntroScreen: React.FC<NxIntroScreenProps> = ({ onComplete }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [lightOpacity, setLightOpacity] = useState(0);
  const [logoOpacity, setLogoOpacity] = useState(0);
  const [titleOpacity, setTitleOpacity] = useState(0);
  const [zoomOutFade, setZoomOutFade] = useState(0);
  const [useCssFallback, setUseCssFallback] = useState(false);
  const [fallbackRotY, setFallbackRotY] = useState(-32);
  const [fallbackScale, setFallbackScale] = useState(0.86);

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
    let doneTimeout = 0;
    let completed = false;
    let onResize: (() => void) | null = null;

    const TOTAL_DURATION = 3.4;
    const startTime = performance.now();

    const finishIntro = () => {
      if (completed) return;
      completed = true;
      onCompleteRef.current();
    };

    const updateTimeline = (elapsed: number) => {
      // 0.0 - 0.3s: pure black; 0.3 - 1.2s: soft white light appears in center
      const lightProg = easeOutCubic((elapsed - 0.25) / 0.95);
      setLightOpacity(lightProg);

      // 0.55 - 1.45s: circular NX logo fades into view
      const fadeLogo = easeOutCubic((elapsed - 0.55) / 0.85);
      setLogoOpacity(fadeLogo);

      // 1.55 - 2.35s: NX SPORTS wordmark identity reveals beneath medallion
      const fadeTitle = easeOutCubic((elapsed - 1.55) / 0.75);
      setTitleOpacity(fadeTitle);

      // 2.85 - 3.4s: smooth transition fade into Screen 02 Loading Screen
      const outProg = easeInOutQuad((elapsed - 2.85) / 0.55);
      setZoomOutFade(outProg);

      if (elapsed >= TOTAL_DURATION && !completed) {
        finishIntro();
      }
    };

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: true,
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

      pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new RoomEnvironment();
      envTarget = pmrem.fromScene(envScene, 0.04);
      scene.environment = envTarget.texture;
      envScene.dispose();

      const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 40);
      camera.position.set(0, 0.05, 6.2);
      camera.lookAt(0, 0, 0);

      // Balanced studio lights for metallic edge gleam & soft white halo
      const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
      keyLight.position.set(2.5, 3.2, 4.5);
      scene.add(keyLight);

      const rimLight = new THREE.PointLight(0xe0f2fe, 5.5, 16, 1.5);
      rimLight.position.set(-2.2, 1.6, 2.8);
      scene.add(rimLight);

      const backHaloLight = new THREE.PointLight(0xffffff, 0, 14, 1.4);
      backHaloLight.position.set(0, 0, -1.6);
      scene.add(backHaloLight);

      // Multi-part 3D Circular NX Medallion (Group of Rim + Bevel + Front/Back NX Faces + Outer Glow Ring)
      const medallionGroup = new THREE.Group();

      const nxTex = createNxMedallionTexture();
      nxTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      disposableTextures.push(nxTex);

      const discFaceGeo = new THREE.CircleGeometry(1.06, 64);
      disposableGeometries.push(discFaceGeo);

      const faceMat = new THREE.MeshPhysicalMaterial({
        map: nxTex,
        roughness: 0.24,
        metalness: 0.45,
        clearcoat: 0.85,
        clearcoatRoughness: 0.12,
        transparent: true,
        opacity: 0,
      });
      disposableMaterials.push(faceMat);

      const frontFace = new THREE.Mesh(discFaceGeo, faceMat);
      frontFace.position.z = 0.085;
      medallionGroup.add(frontFace);

      const backFace = new THREE.Mesh(discFaceGeo, faceMat);
      backFace.rotation.y = Math.PI;
      backFace.position.z = -0.085;
      medallionGroup.add(backFace);

      // Brushed Metallic Rim Cylinder
      const rimGeo = new THREE.CylinderGeometry(1.08, 1.08, 0.16, 64, 1, true);
      disposableGeometries.push(rimGeo);
      const rimMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.92,
        roughness: 0.18,
        transparent: true,
        opacity: 0,
      });
      disposableMaterials.push(rimMat);

      const rimMesh = new THREE.Mesh(rimGeo, rimMat);
      rimMesh.rotation.x = Math.PI / 2;
      medallionGroup.add(rimMesh);

      // Sleek Raised Chrome Bezel Torus
      const bezelGeo = new THREE.TorusGeometry(1.07, 0.032, 16, 72);
      disposableGeometries.push(bezelGeo);
      const bezelMeshFront = new THREE.Mesh(bezelGeo, rimMat);
      bezelMeshFront.position.z = 0.075;
      const bezelMeshBack = new THREE.Mesh(bezelGeo, rimMat);
      bezelMeshBack.position.z = -0.075;
      medallionGroup.add(bezelMeshFront, bezelMeshBack);

      // Initial cinematic angle before rotating smoothly face-on
      medallionGroup.position.y = 0.22;
      medallionGroup.rotation.y = -0.75;
      medallionGroup.rotation.x = 0.12;
      scene.add(medallionGroup);

      onResize = () => {
        if (!container || !renderer) return;
        const w = Math.max(container.clientWidth, 320);
        const h = Math.max(container.clientHeight, 240);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };
      window.addEventListener('resize', onResize);

      let lastFrame = startTime;

      const tick = (now: number) => {
        if (completed) return;
        rafId = window.requestAnimationFrame(tick);
        if (isSoftwareGl && now - lastFrame < 32) return;
        lastFrame = now;

        const elapsed = (now - startTime) / 1000;
        updateTimeline(elapsed);

        const appear = easeOutCubic((elapsed - 0.55) / 0.9);
        const zoomProg = easeInOutQuad((elapsed - 0.6) / 2.6);

        faceMat.opacity = appear;
        rimMat.opacity = appear;
        backHaloLight.intensity = easeOutCubic((elapsed - 0.25) / 0.95) * 8.5;

        // Smooth 3D rotation + slow zoom toward the medallion
        medallionGroup.rotation.y = -0.75 + appear * 0.75 + Math.sin(elapsed * 1.4) * 0.08 + (elapsed > 1.8 ? (elapsed - 1.8) * 0.16 : 0);
        medallionGroup.rotation.x = 0.12 * (1 - appear);
        camera.position.z = THREE.MathUtils.lerp(6.2, 3.65, zoomProg);
        camera.lookAt(0, 0.06, 0);

        renderer?.render(scene, camera);
      };

      rafId = window.requestAnimationFrame(tick);
    } catch {
      setUseCssFallback(true);
      const fallbackTick = (now: number) => {
        if (completed) return;
        rafId = window.requestAnimationFrame(fallbackTick);
        const elapsed = (now - startTime) / 1000;
        updateTimeline(elapsed);
        const appear = easeOutCubic((elapsed - 0.55) / 0.9);
        const zoomProg = easeInOutQuad((elapsed - 0.6) / 2.6);
        setFallbackRotY(-32 + appear * 32 + zoomProg * 14);
        setFallbackScale(0.84 + zoomProg * 0.24);
      };
      rafId = window.requestAnimationFrame(fallbackTick);
    }

    // Fail-safe guard so intro never lingers longer than 3.9s
    doneTimeout = window.setTimeout(finishIntro, 3900);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(doneTimeout);
      if (onResize) window.removeEventListener('resize', onResize);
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
  }, []);

  return (
    <div
      className="fixed inset-0 z-[90] flex h-[100dvh] w-[100dvw] flex-col items-center justify-center overflow-hidden bg-black text-white select-none"
      aria-label="NX SPORTS Intro"
    >
      {/* Center Soft White Light Bloom */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: lightOpacity,
          background:
            'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.28) 0%, rgba(186,230,253,0.12) 22%, rgba(2,8,23,0.0) 56%)',
        }}
        aria-hidden="true"
      />

      {/* 3D WebGL Medallion Canvas */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Crisp Fallback 3D Circular NX Mark if WebGL is unavailable */}
      {useCssFallback && (
        <div
          className="relative z-10 mb-6 flex items-center justify-center"
          style={{
            opacity: logoOpacity,
            transform: `perspective(900px) rotateY(${fallbackRotY}deg) scale(${fallbackScale})`,
            filter: 'drop-shadow(0 0 28px rgba(255,255,255,0.45))',
          }}
        >
          <NxLogoMark size={136} variant="ringed" />
        </div>
      )}

      {/* NX SPORTS Identity Title Below Center Medallion */}
      <div
        className="relative z-20 mt-[205px] sm:mt-[245px] flex flex-col items-center text-center pointer-events-none"
        style={{
          opacity: useCssFallback ? titleOpacity : titleOpacity,
          transform: `translateY(${(1 - titleOpacity) * 10}px)`,
        }}
      >
        <h1 className="font-display text-3xl sm:text-5xl font-black italic tracking-[0.22em] text-white drop-shadow-[0_0_24px_rgba(255,255,255,0.55)]">
          NX SPORTS
        </h1>
        <p className="mt-1.5 font-mono-tabular text-[10px] sm:text-xs font-bold tracking-[0.38em] text-slate-300 uppercase">
          The Next Generation of Football
        </p>
      </div>

      {/* Smooth Transition Veil into Screen 02 */}
      {zoomOutFade > 0.01 && (
        <div
          className="pointer-events-none absolute inset-0 z-30 bg-[#02091B]"
          style={{ opacity: zoomOutFade }}
          aria-hidden="true"
        />
      )}
    </div>
  );
};
