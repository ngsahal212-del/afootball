import * as THREE from 'three';
import { GraphicsQuality, WeatherPreset } from '../types/game';
import {
  createLedBoardTexture,
  createPitchNormalTexture,
  createPitchTexture,
} from './textures';

// Full regulation-scale 11v11 stadium pitch (68m x 104m)
export const PITCH_HALF_W = 34;
export const PITCH_HALF_L = 52;
export const GOAL_HALF_W = 4.6;
export const GOAL_HEIGHT = 2.95;
export const GOAL_DEPTH = 2.6;

export interface GoalNetRig {
  mesh: THREE.Mesh;
  basePositions: Float32Array;
  rippleStrength: number;
  rippleTime: number;
}

export interface StadiumRig {
  group: THREE.Group;
  pitchMaterial: THREE.MeshStandardMaterial;
  pitchTexture: THREE.CanvasTexture;
  pitchNormalTexture: THREE.CanvasTexture;
  ledMaterial: THREE.MeshStandardMaterial;
  ledTexture: THREE.CanvasTexture;
  awayNet: GoalNetRig;
  homeNet: GoalNetRig;
  crowdMesh: THREE.InstancedMesh;
  crowdBaseTransforms: { x: number; y: number; z: number; rotY: number; scale: number; phase: number }[];
  cornerFlags: THREE.Mesh[];
  triggerGoalSparks: (side: 'home' | 'away') => void;
  setWeather: (preset: WeatherPreset) => void;
  setQuality: (quality: GraphicsQuality) => void;
  updateLedAccent: (accentColor: string, maxAnisotropy: number) => void;
  animate: (elapsed: number, delta: number, cheerIntensity: number) => void;
  dispose: () => void;
}

function buildGoalAssembly(zLine: number, dirZ: 1 | -1): { group: THREE.Group; netRig: GoalNetRig } {
  const group = new THREE.Group();
  const postRadius = 0.1;
  const postMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.22,
    metalness: 0.48,
  });

  const postGeo = new THREE.CylinderGeometry(postRadius, postRadius, GOAL_HEIGHT, 16);
  const leftPost = new THREE.Mesh(postGeo, postMat);
  leftPost.position.set(-GOAL_HALF_W, GOAL_HEIGHT / 2, zLine);
  leftPost.castShadow = true;

  const rightPost = new THREE.Mesh(postGeo, postMat);
  rightPost.position.set(GOAL_HALF_W, GOAL_HEIGHT / 2, zLine);
  rightPost.castShadow = true;

  const crossbarGeo = new THREE.CylinderGeometry(postRadius, postRadius, GOAL_HALF_W * 2 + postRadius * 2, 16);
  crossbarGeo.rotateZ(Math.PI / 2);
  const crossbar = new THREE.Mesh(crossbarGeo, postMat);
  crossbar.position.set(0, GOAL_HEIGHT, zLine);
  crossbar.castShadow = true;

  const stanchionMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.35,
    metalness: 0.65,
  });
  const backZ = zLine + dirZ * GOAL_DEPTH;

  const backPostGeo = new THREE.CylinderGeometry(0.055, 0.055, GOAL_HEIGHT, 10);
  const backLeft = new THREE.Mesh(backPostGeo, stanchionMat);
  backLeft.position.set(-GOAL_HALF_W, GOAL_HEIGHT / 2, backZ);
  const backRight = new THREE.Mesh(backPostGeo, stanchionMat);
  backRight.position.set(GOAL_HALF_W, GOAL_HEIGHT / 2, backZ);

  const sideBarGeo = new THREE.CylinderGeometry(0.055, 0.055, GOAL_DEPTH, 10);
  sideBarGeo.rotateX(Math.PI / 2);
  const topLeftBar = new THREE.Mesh(sideBarGeo, stanchionMat);
  topLeftBar.position.set(-GOAL_HALF_W, GOAL_HEIGHT, zLine + (dirZ * GOAL_DEPTH) / 2);
  const topRightBar = new THREE.Mesh(sideBarGeo, stanchionMat);
  topRightBar.position.set(GOAL_HALF_W, GOAL_HEIGHT, zLine + (dirZ * GOAL_DEPTH) / 2);

  const botLeftBar = new THREE.Mesh(sideBarGeo, stanchionMat);
  botLeftBar.position.set(-GOAL_HALF_W, 0.04, zLine + (dirZ * GOAL_DEPTH) / 2);
  const botRightBar = new THREE.Mesh(sideBarGeo, stanchionMat);
  botRightBar.position.set(GOAL_HALF_W, 0.04, zLine + (dirZ * GOAL_DEPTH) / 2);

  const backBaseGeo = new THREE.CylinderGeometry(0.055, 0.055, GOAL_HALF_W * 2, 10);
  backBaseGeo.rotateZ(Math.PI / 2);
  const backBase = new THREE.Mesh(backBaseGeo, stanchionMat);
  backBase.position.set(0, 0.04, backZ);
  const backTop = new THREE.Mesh(backBaseGeo, stanchionMat);
  backTop.position.set(0, GOAL_HEIGHT, backZ);

  group.add(
    leftPost,
    rightPost,
    crossbar,
    backLeft,
    backRight,
    topLeftBar,
    topRightBar,
    botLeftBar,
    botRightBar,
    backBase,
    backTop
  );

  const netMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    wireframe: true,
    transparent: true,
    opacity: 0.44,
    roughness: 0.8,
  });

  const backNetGeo = new THREE.PlaneGeometry(GOAL_HALF_W * 2, GOAL_HEIGHT, 24, 12);
  const backNet = new THREE.Mesh(backNetGeo, netMat);
  backNet.position.set(0, GOAL_HEIGHT / 2, backZ);
  group.add(backNet);

  const basePositions = new Float32Array(backNetGeo.attributes.position.array);

  const sideNetGeo = new THREE.PlaneGeometry(GOAL_DEPTH, GOAL_HEIGHT, 8, 12);
  sideNetGeo.rotateY(Math.PI / 2);
  const leftNet = new THREE.Mesh(sideNetGeo, netMat);
  leftNet.position.set(-GOAL_HALF_W, GOAL_HEIGHT / 2, zLine + (dirZ * GOAL_DEPTH) / 2);
  const rightNet = new THREE.Mesh(sideNetGeo, netMat);
  rightNet.position.set(GOAL_HALF_W, GOAL_HEIGHT / 2, zLine + (dirZ * GOAL_DEPTH) / 2);

  const roofNetGeo = new THREE.PlaneGeometry(GOAL_HALF_W * 2, GOAL_DEPTH, 24, 8);
  roofNetGeo.rotateX(Math.PI / 2);
  const roofNet = new THREE.Mesh(roofNetGeo, netMat);
  roofNet.position.set(0, GOAL_HEIGHT, zLine + (dirZ * GOAL_DEPTH) / 2);

  group.add(leftNet, rightNet, roofNet);

  return {
    group,
    netRig: {
      mesh: backNet,
      basePositions,
      rippleStrength: 0,
      rippleTime: 0,
    },
  };
}

function createSkyDomeTexture(preset: WeatherPreset): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 512);

  if (preset === 'day') {
    grad.addColorStop(0.0, '#1d4ed8');
    grad.addColorStop(0.35, '#3b82f6');
    grad.addColorStop(0.55, '#93c5fd');
    grad.addColorStop(0.75, '#bfdbfe');
    grad.addColorStop(1.0, '#1e3a8a');
  } else if (preset === 'sunset') {
    grad.addColorStop(0.0, '#17153b');
    grad.addColorStop(0.28, '#4338ca');
    grad.addColorStop(0.48, '#db2777');
    grad.addColorStop(0.6, '#f97316');
    grad.addColorStop(0.78, '#fdba74');
    grad.addColorStop(1.0, '#1e1b4b');
  } else if (preset === 'rain') {
    grad.addColorStop(0.0, '#0f172a');
    grad.addColorStop(0.38, '#1e293b');
    grad.addColorStop(0.58, '#475569');
    grad.addColorStop(0.78, '#334155');
    grad.addColorStop(1.0, '#0f172a');
  } else {
    grad.addColorStop(0.0, '#040814');
    grad.addColorStop(0.35, '#0b1830');
    grad.addColorStop(0.55, '#13284a');
    grad.addColorStop(0.75, '#0c1c36');
    grad.addColorStop(1.0, '#060c18');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  const glow = ctx.createRadialGradient(256, 265, 20, 256, 265, 240);
  glow.addColorStop(
    0,
    preset === 'sunset'
      ? 'rgba(251, 146, 60, 0.25)'
      : preset === 'day'
        ? 'rgba(255, 255, 255, 0.22)'
        : preset === 'rain'
          ? 'rgba(148, 163, 184, 0.14)'
          : 'rgba(56, 189, 248, 0.16)'
  );
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds stylized two-tone spectator silhouette geometry (torso + head) for InstancedMesh crowd
 */
function createSpectatorGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.24, 0.02),
    new THREE.Vector2(0.25, 0.45),
    new THREE.Vector2(0.16, 0.56),
    new THREE.Vector2(0.11, 0.62),
    new THREE.Vector2(0.15, 0.72),
    new THREE.Vector2(0.13, 0.86),
    new THREE.Vector2(0.0, 0.9),
  ];
  const geo = new THREE.LatheGeometry(pts, 8);
  geo.scale(1.05, 1.0, 0.75);
  geo.computeVertexNormals();
  return geo;
}

export function createStadium(maxAnisotropy: number, accentColor: string): StadiumRig {
  const group = new THREE.Group();

  // 0. Dynamic Sky Dome
  let skyTex = createSkyDomeTexture('night');
  const skyDomeMat = new THREE.MeshBasicMaterial({
    map: skyTex,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(280, 32, 20), skyDomeMat);
  group.add(skyDome);

  // 1. Extended outer stadium terrain
  const outerGround = new THREE.Mesh(
    new THREE.CircleGeometry(360, 64),
    new THREE.MeshStandardMaterial({
      color: 0x090f17,
      roughness: 0.95,
      metalness: 0.05,
    })
  );
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.09;
  outerGround.receiveShadow = true;
  group.add(outerGround);

  // Track / Technical Apron surrounding full-size pitch
  const apronMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(92, 130),
    new THREE.MeshStandardMaterial({
      color: 0x13202f,
      roughness: 0.85,
      metalness: 0.1,
    })
  );
  apronMesh.rotation.x = -Math.PI / 2;
  apronMesh.position.y = -0.03;
  apronMesh.receiveShadow = true;
  group.add(apronMesh);

  // 2. Ultra-Detailed Natural Football Pitch with Turf Normal Map
  const pitchTexture = createPitchTexture(maxAnisotropy);
  const pitchNormalTexture = createPitchNormalTexture(maxAnisotropy);
  const pitchPlaneW = (PITCH_HALF_W * 2) / 0.84375; // 80.59m
  const pitchPlaneL = (PITCH_HALF_L * 2) / 0.86328125; // 120.47m
  const pitchMaterial = new THREE.MeshStandardMaterial({
    map: pitchTexture,
    normalMap: pitchNormalTexture,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.82,
    metalness: 0.02,
  });
  const pitchMesh = new THREE.Mesh(new THREE.PlaneGeometry(pitchPlaneW, pitchPlaneL), pitchMaterial);
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.position.y = 0;
  pitchMesh.receiveShadow = true;
  group.add(pitchMesh);

  // 3. Home (+Z) and Away (-Z) Goal Posts + Nets
  const awayGoal = buildGoalAssembly(-PITCH_HALF_L, -1);
  const homeGoal = buildGoalAssembly(PITCH_HALF_L, 1);
  group.add(awayGoal.group, homeGoal.group);

  // 4. Corner Flags
  const cornerFlags: THREE.Mesh[] = [];
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const flagMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const cornerCoords: [number, number][] = [
    [-PITCH_HALF_W, -PITCH_HALF_L],
    [PITCH_HALF_W, -PITCH_HALF_L],
    [-PITCH_HALF_W, PITCH_HALF_L],
    [PITCH_HALF_W, PITCH_HALF_L],
  ];
  cornerCoords.forEach(([cx, cz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.45, 8), poleMat);
    pole.position.set(cx, 0.725, cz);
    pole.castShadow = true;
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.34, 4, 1), flagMat);
    flag.position.set(cx + 0.24, 1.26, cz);
    cornerFlags.push(flag);
    group.add(pole, flag);
  });

  // 5. Team Dugouts, Player Tunnel Archway & Pitchside Broadcast Photographers
  const dugoutGlassMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.2,
    metalness: 0.6,
    transparent: true,
    opacity: 0.65,
  });
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
  [-12, 12].forEach((zOff) => {
    const shelter = new THREE.Group();
    shelter.position.set(-PITCH_HALF_W - 4.5, 0, zOff);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.2, 8.5), dugoutGlassMat);
    back.position.set(-0.8, 1.1, 0);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 8.6), benchMat);
    roof.position.set(0, 2.22, 0);
    const seats = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 7.6), benchMat);
    seats.position.set(-0.3, 0.28, 0);
    shelter.add(back, roof, seats);
    group.add(shelter);
  });

  // Illuminated Player Walkout Tunnel behind West Centerline
  const tunnelArchMat = new THREE.MeshStandardMaterial({
    color: 0x0b1528,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    roughness: 0.4,
  });
  const tunnelGroup = new THREE.Group();
  tunnelGroup.position.set(-PITCH_HALF_W - 7.5, 0, 0);
  const tunnelHood = new THREE.Mesh(new THREE.BoxGeometry(5.5, 3.4, 5.2), tunnelArchMat);
  tunnelHood.position.set(0, 1.7, 0);
  const tunnelMouth = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 2.8),
    new THREE.MeshBasicMaterial({ color: 0x030712 })
  );
  tunnelMouth.rotation.y = Math.PI / 2;
  tunnelMouth.position.set(2.77, 1.4, 0);
  tunnelGroup.add(tunnelHood, tunnelMouth);
  group.add(tunnelGroup);

  // Pitchside Broadcast Cameras & Photographers behind both goals
  const tripodMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.6 });
  const lensMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.7 });
  [-1, 1].forEach((endSign) => {
    [-14, -8, 8, 14].forEach((px) => {
      const camGroup = new THREE.Group();
      camGroup.position.set(px, 0, endSign * (PITCH_HALF_L + 4.8));
      const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.55, 8), tripodMat);
      stool.position.y = 0.28;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.55, 0.32), tripodMat);
      body.position.y = 0.72;
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.42, 8), lensMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(0, 0.85, -endSign * 0.25);
      camGroup.add(stool, body, lens);
      group.add(camGroup);
    });
  });

  // 6. LED Perimeter Advertising Boards
  let ledTexture = createLedBoardTexture(accentColor, maxAnisotropy);
  const ledMaterial = new THREE.MeshStandardMaterial({
    map: ledTexture,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: ledTexture,
    emissiveIntensity: 0.68,
    roughness: 0.3,
  });

  const boardH = 1.15;
  const sideBoardGeo = new THREE.BoxGeometry(0.35, boardH, 118);
  const leftBoard = new THREE.Mesh(sideBoardGeo, ledMaterial);
  leftBoard.position.set(-40.5, boardH / 2, 0);
  const rightBoard = new THREE.Mesh(sideBoardGeo, ledMaterial);
  rightBoard.position.set(40.5, boardH / 2, 0);

  const endBoardGeo = new THREE.BoxGeometry(81, boardH, 0.35);
  const northBoard = new THREE.Mesh(endBoardGeo, ledMaterial);
  northBoard.position.set(0, boardH / 2, -60.5);
  const southBoard = new THREE.Mesh(endBoardGeo, ledMaterial);
  southBoard.position.set(0, boardH / 2, 60.5);
  group.add(leftBoard, rightBoard, northBoard, southBoard);

  // 7. Large Multi-Tier Stadium Grandstands & Roof Canopy
  const concreteMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.85,
    metalness: 0.12,
  });
  const seatTierMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.72,
    metalness: 0.15,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: 0x162032,
    roughness: 0.45,
    metalness: 0.62,
    side: THREE.DoubleSide,
  });
  const trussMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.35,
    metalness: 0.75,
  });

  const buildStand = (
    length: number,
    depth: number,
    posX: number,
    posZ: number,
    rotY: number
  ) => {
    const stand = new THREE.Group();
    stand.position.set(posX, 0, posZ);
    stand.rotation.y = rotY;

    const tiers = 9;
    const tierD = depth / tiers;
    const tierH = 1.65;
    for (let t = 0; t < tiers; t++) {
      const step = new THREE.Mesh(
        new THREE.BoxGeometry(length, tierH * (t + 1), tierD + 0.15),
        t % 2 === 0 ? seatTierMat : concreteMat
      );
      step.position.set(0, (tierH * (t + 1)) / 2, t * tierD);
      step.receiveShadow = true;
      stand.add(step);
    }

    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(length + 1.5, tiers * tierH + 6, 1.4),
      concreteMat
    );
    backWall.position.set(0, (tiers * tierH + 6) / 2, depth + 0.6);
    stand.add(backWall);

    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(length + 2, 0.55, depth * 1.18),
      roofMat
    );
    roof.position.set(0, tiers * tierH + 5.6, depth * 0.45);
    roof.rotation.x = 0.08;
    stand.add(roof);

    const fascia = new THREE.Mesh(
      new THREE.BoxGeometry(length + 2, 0.65, 0.4),
      trussMat
    );
    fascia.position.set(0, tiers * tierH + 4.8, -depth * 0.14);
    stand.add(fascia);

    const ribCount = Math.max(4, Math.floor(length / 18));
    for (let r = 0; r <= ribCount; r++) {
      const rx = -length / 2 + (r / ribCount) * length;
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.85, depth * 1.18),
        trussMat
      );
      rib.position.set(rx, tiers * tierH + 5.2, depth * 0.45);
      rib.rotation.x = 0.08;
      stand.add(rib);
    }

    const ribbonMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.55,
      roughness: 0.35,
    });
    const ribbon = new THREE.Mesh(
      new THREE.BoxGeometry(length - 2, 0.55, 0.2),
      ribbonMat
    );
    ribbon.position.set(0, tierH * 4.6, 4.6 * tierD - 0.1);
    stand.add(ribbon);

    group.add(stand);
  };

  buildStand(126, 24, -48, 0, -Math.PI / 2);
  buildStand(126, 24, 48, 0, Math.PI / 2);
  buildStand(88, 24, 0, -68, Math.PI);
  buildStand(88, 24, 0, 68, 0);

  // Giant Stadium Jumbotron Scoreboards above North & South stands
  const jumbotronScreenMat = new THREE.MeshStandardMaterial({
    color: 0x0b1220,
    emissive: 0x10b981,
    emissiveIntensity: 0.42,
    roughness: 0.25,
  });
  [-69, 69].forEach((jz) => {
    const boardGroup = new THREE.Group();
    boardGroup.position.set(0, 23, jz);
    if (jz > 0) boardGroup.rotation.y = Math.PI;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(22, 7.5, 1.0), concreteMat);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(20.4, 6.2), jumbotronScreenMat);
    screen.position.z = 0.52;
    boardGroup.add(frame, screen);
    group.add(boardGroup);
  });

  // 8. Corner Stadium Floodlight Pylons + Volumetric Light Cones
  const pylonCoords: [number, number][] = [
    [-54, -74],
    [54, -74],
    [-54, 74],
    [54, 74],
  ];

  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff7ed,
    emissiveIntensity: 3.8,
    roughness: 0.15,
  });
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xfffbeb,
    transparent: true,
    opacity: 0.032,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  pylonCoords.forEach(([px, pz]) => {
    const pylon = new THREE.Group();
    pylon.position.set(px, 0, pz);
    pylon.lookAt(0, 14, 0);

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.45, 40, 10), trussMat);
    mast.position.y = 20;
    pylon.add(mast);

    const head = new THREE.Mesh(new THREE.BoxGeometry(9.6, 4.2, 1.0), concreteMat);
    head.position.set(0, 40, 0);
    pylon.add(head);

    const bulbPanel = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 3.5), bulbMat);
    bulbPanel.position.set(0, 40, 0.55);
    pylon.add(bulbPanel);

    const coneGeo = new THREE.ConeGeometry(22, 48, 16, 1, true);
    coneGeo.translate(0, -24, 0);
    coneGeo.rotateX(-Math.PI / 2);
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(0, 39.6, 0.6);
    cone.rotation.x = 0.44;
    pylon.add(cone);

    group.add(pylon);
  });

  // 9. Multi-Part Animated Stadium Crowd (~2,400 Fans)
  const crowdBaseTransforms: {
    x: number;
    y: number;
    z: number;
    rotY: number;
    scale: number;
    phase: number;
  }[] = [];

  const addStandSpectators = (
    length: number,
    posX: number,
    posZ: number,
    rotY: number,
    countPerRow: number
  ) => {
    const dirVec = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
    const rightVec = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
    for (let tier = 0; tier < 9; tier++) {
      const tierY = (tier + 1) * 1.65 + 0.1;
      const tierDist = (tier + 0.5) * (24 / 9);
      for (let i = 0; i < countPerRow; i++) {
        if (Math.random() < 0.12) continue;
        const along = (i / (countPerRow - 1) - 0.5) * (length - 6);
        const wx = posX + dirVec.x * tierDist + rightVec.x * along;
        const wz = posZ + dirVec.z * tierDist + rightVec.z * along;
        crowdBaseTransforms.push({
          x: wx,
          y: tierY,
          z: wz,
          rotY: rotY + Math.PI,
          scale: 0.9 + Math.random() * 0.28,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }
  };

  addStandSpectators(120, -48, 0, -Math.PI / 2, 74);
  addStandSpectators(120, 48, 0, Math.PI / 2, 74);
  addStandSpectators(82, 0, -68, Math.PI, 52);
  addStandSpectators(82, 0, 68, 0, 52);

  const specGeo = createSpectatorGeometry();
  const specMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.82,
  });
  const crowdMesh = new THREE.InstancedMesh(specGeo, specMat, crowdBaseTransforms.length);
  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();
  const crowdPalette = [
    0xe2e8f0, 0x3b82f6, 0xef4444, 0x10b981, 0xf59e0b, 0x334155, 0xf8fafc, 0x06b6d4, 0xdc2626,
  ];

  crowdBaseTransforms.forEach((t, idx) => {
    dummy.position.set(t.x, t.y, t.z);
    dummy.rotation.set(0, t.rotY, 0);
    dummy.scale.setScalar(t.scale);
    dummy.updateMatrix();
    crowdMesh.setMatrixAt(idx, dummy.matrix);
    cColor.setHex(crowdPalette[idx % crowdPalette.length]);
    crowdMesh.setColorAt(idx, cColor);
  });
  crowdMesh.instanceMatrix.needsUpdate = true;
  if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
  crowdMesh.computeBoundingSphere();
  crowdMesh.frustumCulled = false;
  group.add(crowdMesh);

  // 10. Dynamic Rain Particle System (LineSegments streaks around pitch)
  const RAIN_COUNT = 900;
  const rainPositions = new Float32Array(RAIN_COUNT * 6);
  for (let i = 0; i < RAIN_COUNT; i++) {
    const rx = (Math.random() - 0.5) * 90;
    const ry = Math.random() * 28;
    const rz = (Math.random() - 0.5) * 124;
    const i6 = i * 6;
    rainPositions[i6] = rx;
    rainPositions[i6 + 1] = ry;
    rainPositions[i6 + 2] = rz;
    rainPositions[i6 + 3] = rx - 0.14;
    rainPositions[i6 + 4] = ry - 1.15;
    rainPositions[i6 + 5] = rz + 0.08;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xcbd5e1,
    transparent: true,
    opacity: 0.38,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.visible = false;
  group.add(rainLines);

  // 11. Pyrotechnic Goal Sparks Emitters
  const SPARK_COUNT = 160;
  const sparkPos = new Float32Array(SPARK_COUNT * 3);
  const sparkVel = new Float32Array(SPARK_COUNT * 3);
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = new THREE.PointsMaterial({
    color: 0xfde047,
    size: 0.42,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparksMesh = new THREE.Points(sparkGeo, sparkMat);
  sparksMesh.visible = false;
  group.add(sparksMesh);
  let sparkTimer = 0;

  const triggerGoalSparks = (side: 'home' | 'away') => {
    const zBase = side === 'home' ? -PITCH_HALF_L - 2.5 : PITCH_HALF_L + 2.5;
    for (let i = 0; i < SPARK_COUNT; i++) {
      const originX = (i % 4 - 1.5) * 7.5;
      const i3 = i * 3;
      sparkPos[i3] = originX + (Math.random() - 0.5) * 0.8;
      sparkPos[i3 + 1] = 0.25;
      sparkPos[i3 + 2] = zBase + (Math.random() - 0.5) * 0.8;

      sparkVel[i3] = (Math.random() - 0.5) * 5.2;
      sparkVel[i3 + 1] = 7.5 + Math.random() * 8.5;
      sparkVel[i3 + 2] = (Math.random() - 0.5) * 5.2;
    }
    sparkGeo.attributes.position.needsUpdate = true;
    sparkTimer = 2.6;
    sparksMesh.visible = true;
  };

  let activeWeather: WeatherPreset = 'night';
  let activeQuality: GraphicsQuality = 'high';

  const applyPitchRoughness = () => {
    pitchMaterial.roughness = activeWeather === 'rain' ? 0.34 : 0.82;
    pitchMaterial.metalness = activeWeather === 'rain' ? 0.08 : 0.02;
    pitchMaterial.normalMap = activeQuality === 'low' ? null : pitchNormalTexture;
    pitchMaterial.needsUpdate = true;
  };

  const setWeather = (preset: WeatherPreset) => {
    activeWeather = preset;
    const newSky = createSkyDomeTexture(preset);
    skyTex.dispose();
    skyTex = newSky;
    skyDomeMat.map = newSky;
    skyDomeMat.needsUpdate = true;

    const showFloodlights = preset === 'night' || preset === 'rain';
    coneMat.opacity = preset === 'night' ? 0.032 : preset === 'rain' ? 0.02 : 0.0;
    bulbMat.emissiveIntensity = showFloodlights ? 3.8 : 0.6;
    rainLines.visible = preset === 'rain';
    applyPitchRoughness();
  };

  const setQuality = (quality: GraphicsQuality) => {
    activeQuality = quality;
    const maxTotal = crowdBaseTransforms.length;
    crowdMesh.count =
      quality === 'low'
        ? Math.min(620, maxTotal)
        : quality === 'medium'
          ? Math.min(1150, maxTotal)
          : quality === 'high'
            ? Math.min(1750, maxTotal)
            : maxTotal;
    applyPitchRoughness();
  };

  const animDummy = new THREE.Object3D();

  const updateLedAccent = (newAccent: string, aniso: number) => {
    const newTex = createLedBoardTexture(newAccent, aniso);
    ledTexture.dispose();
    ledTexture = newTex;
    ledMaterial.map = newTex;
    ledMaterial.emissiveMap = newTex;
    ledMaterial.needsUpdate = true;
  };

  const animateNet = (net: GoalNetRig, delta: number) => {
    if (net.rippleStrength <= 0.005) return;
    net.rippleTime += delta * 18;
    net.rippleStrength = Math.max(0, net.rippleStrength - delta * 1.4);
    const posAttr = net.mesh.geometry.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < arr.length; i += 3) {
      const bx = net.basePositions[i];
      const by = net.basePositions[i + 1];
      const bz = net.basePositions[i + 2];
      const wave =
        Math.sin(bx * 1.4 + net.rippleTime) *
        Math.cos(by * 1.6 + net.rippleTime * 0.8) *
        net.rippleStrength;
      arr[i + 2] = bz + wave * 0.45;
    }
    posAttr.needsUpdate = true;
  };

  const animate = (elapsed: number, delta: number, cheerIntensity: number) => {
    ledTexture.offset.x = (elapsed * 0.06) % 1;

    cornerFlags.forEach((flag, i) => {
      flag.rotation.y = Math.sin(elapsed * 3.5 + i) * 0.28;
    });

    animateNet(awayGoal.netRig, delta);
    animateNet(homeGoal.netRig, delta);

    if (rainLines.visible) {
      const posAttr = rainGeo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < RAIN_COUNT; i++) {
        const i6 = i * 6;
        arr[i6 + 1] -= 26 * delta;
        arr[i6 + 4] -= 26 * delta;
        if (arr[i6 + 1] < 0) {
          const rx = (Math.random() - 0.5) * 90;
          const ry = 24 + Math.random() * 6;
          const rz = (Math.random() - 0.5) * 124;
          arr[i6] = rx;
          arr[i6 + 1] = ry;
          arr[i6 + 2] = rz;
          arr[i6 + 3] = rx - 0.14;
          arr[i6 + 4] = ry - 1.15;
          arr[i6 + 5] = rz + 0.08;
        }
      }
      posAttr.needsUpdate = true;
    }

    if (sparkTimer > 0) {
      sparkTimer -= delta;
      const posAttr = sparkGeo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < SPARK_COUNT; i++) {
        const i3 = i * 3;
        sparkVel[i3 + 1] -= 11.5 * delta;
        arr[i3] += sparkVel[i3] * delta;
        arr[i3 + 1] = Math.max(0.05, arr[i3 + 1] + sparkVel[i3 + 1] * delta);
        arr[i3 + 2] += sparkVel[i3 + 2] * delta;
      }
      posAttr.needsUpdate = true;
      sparkMat.opacity = Math.max(0, Math.min(0.95, sparkTimer * 0.6));
      if (sparkTimer <= 0) sparksMesh.visible = false;
    }

    const effectiveCheer = Math.max(0.08, cheerIntensity);
    const activeCount = crowdMesh.count;
    for (let i = 0; i < activeCount; i++) {
      const t = crowdBaseTransforms[i];
      const jump =
        cheerIntensity > 0.05
          ? Math.abs(Math.sin(elapsed * 8.5 + t.phase)) * 0.64 * effectiveCheer
          : Math.max(0, Math.sin(elapsed * 2.2 + t.phase)) * 0.1;
      animDummy.position.set(t.x, t.y + jump, t.z);
      animDummy.rotation.set(0, t.rotY, 0);
      animDummy.scale.setScalar(t.scale);
      animDummy.updateMatrix();
      crowdMesh.setMatrixAt(i, animDummy.matrix);
    }
    crowdMesh.instanceMatrix.needsUpdate = true;
  };

  const dispose = () => {
    skyTex.dispose();
    pitchTexture.dispose();
    pitchNormalTexture.dispose();
    ledTexture.dispose();
  };

  return {
    group,
    pitchMaterial,
    pitchTexture,
    pitchNormalTexture,
    ledMaterial,
    ledTexture,
    awayNet: awayGoal.netRig,
    homeNet: homeGoal.netRig,
    crowdMesh,
    crowdBaseTransforms,
    cornerFlags,
    triggerGoalSparks,
    setWeather,
    setQuality,
    updateLedAccent,
    animate,
    dispose,
  };
}
