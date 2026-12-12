import * as THREE from 'three';
import { TeamConfig } from '../types/game';
import {
  createBackPlateTexture,
  createFabricNormalTexture,
  createJerseyTexture,
  createPlayerFaceTexture,
  createRefereeJerseyTexture,
} from './textures';

export interface PlayerRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftShoulder: THREE.Group;
  rightShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  rightHip: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  headGroup: THREE.Group;
  shadowMesh: THREE.Mesh;
  backPlateMesh?: THREE.Mesh;
  backPlateMat?: THREE.MeshStandardMaterial;
  backPlateTex?: THREE.CanvasTexture;
  isGoalie: boolean;
}

export interface RefereeRig extends PlayerRig {
  yellowCardMesh: THREE.Mesh;
  redCardMesh: THREE.Mesh;
  whistleMesh: THREE.Mesh;
  kitTexture: THREE.CanvasTexture;
}

export interface TeamMaterialSet {
  jerseyMaterial: THREE.MeshStandardMaterial;
  sleeveMaterial: THREE.MeshStandardMaterial;
  shortsMaterial: THREE.MeshStandardMaterial;
  socksMaterial: THREE.MeshStandardMaterial;
  studAccentMaterial: THREE.MeshStandardMaterial;
  collarMaterial: THREE.MeshStandardMaterial;
  gkJerseyMaterial: THREE.MeshStandardMaterial;
  gkSocksMaterial: THREE.MeshStandardMaterial;
  kitTexture: THREE.CanvasTexture;
}

const SKIN_TONES = [0xd99b72, 0xc6865c, 0x8d5524, 0xf1c27d];

interface SharedGeos {
  torso: THREE.BufferGeometry;
  pelvis: THREE.BufferGeometry;
  collar: THREE.BufferGeometry;
  neck: THREE.BufferGeometry;
  head: THREE.BufferGeometry;
  ear: THREE.BufferGeometry;
  nose: THREE.BufferGeometry;
  hairBase: THREE.BufferGeometry;
  hairQuiff: THREE.BufferGeometry;
  hairCurly: THREE.BufferGeometry;
  hairBun: THREE.BufferGeometry;
  shoulderCap: THREE.BufferGeometry;
  sleeve: THREE.BufferGeometry;
  forearm: THREE.BufferGeometry;
  wristband: THREE.BufferGeometry;
  hand: THREE.BufferGeometry;
  glove: THREE.BufferGeometry;
  armband: THREE.BufferGeometry;
  shortLeg: THREE.BufferGeometry;
  thighSkin: THREE.BufferGeometry;
  kneeCap: THREE.BufferGeometry;
  sock: THREE.BufferGeometry;
  sockTrim: THREE.BufferGeometry;
  bootUpper: THREE.BufferGeometry;
  bootToe: THREE.BufferGeometry;
  bootHeel: THREE.BufferGeometry;
  bootSole: THREE.BufferGeometry;
  backPlate: THREE.BufferGeometry;
  shadow: THREE.BufferGeometry;
  card: THREE.BufferGeometry;
  whistle: THREE.BufferGeometry;
}

let sharedGeos: SharedGeos | null = null;
function getSharedGeos(): SharedGeos {
  if (sharedGeos) return sharedGeos;

  // Athletic sculpted V-taper torso via LatheGeometry (centered vertically around 0)
  const torsoPts = [
    new THREE.Vector2(0.0, -0.31),
    new THREE.Vector2(0.205, -0.305),
    new THREE.Vector2(0.195, -0.22),
    new THREE.Vector2(0.186, -0.1),
    new THREE.Vector2(0.205, 0.04),
    new THREE.Vector2(0.242, 0.16),
    new THREE.Vector2(0.258, 0.25),
    new THREE.Vector2(0.21, 0.305),
    new THREE.Vector2(0.09, 0.32),
    new THREE.Vector2(0.0, 0.32),
  ];
  const torso = new THREE.LatheGeometry(torsoPts, 20);
  torso.scale(1.12, 1.0, 0.72);
  torso.computeVertexNormals();

  // Flared tailored football shorts pelvis
  const pelvisPts = [
    new THREE.Vector2(0.0, -0.11),
    new THREE.Vector2(0.215, -0.105),
    new THREE.Vector2(0.212, 0.0),
    new THREE.Vector2(0.198, 0.095),
    new THREE.Vector2(0.0, 0.105),
  ];
  const pelvis = new THREE.LatheGeometry(pelvisPts, 16);
  pelvis.scale(1.08, 1.0, 0.74);
  pelvis.computeVertexNormals();

  // Contoured muscular thigh/quad inside shorts & skin
  const shortLegPts = [
    new THREE.Vector2(0.0, -0.145),
    new THREE.Vector2(0.094, -0.14),
    new THREE.Vector2(0.092, -0.02),
    new THREE.Vector2(0.102, 0.11),
    new THREE.Vector2(0.0, 0.145),
  ];
  const shortLeg = new THREE.LatheGeometry(shortLegPts, 14);
  shortLeg.computeVertexNormals();

  // Athletic calf & tapered ankle sock
  const sockPts = [
    new THREE.Vector2(0.0, -0.165),
    new THREE.Vector2(0.042, -0.16),
    new THREE.Vector2(0.048, -0.09),
    new THREE.Vector2(0.068, 0.03),
    new THREE.Vector2(0.064, 0.12),
    new THREE.Vector2(0.058, 0.16),
    new THREE.Vector2(0.0, 0.165),
  ];
  const sock = new THREE.LatheGeometry(sockPts, 14);
  sock.computeVertexNormals();

  // Sculpted forearm (biceps bulge below elbow tapering toward wrist)
  const forearmPts = [
    new THREE.Vector2(0.0, -0.135),
    new THREE.Vector2(0.033, -0.13),
    new THREE.Vector2(0.042, -0.03),
    new THREE.Vector2(0.052, 0.06),
    new THREE.Vector2(0.048, 0.13),
    new THREE.Vector2(0.0, 0.135),
  ];
  const forearm = new THREE.LatheGeometry(forearmPts, 12);
  forearm.computeVertexNormals();

  // Sculpted biceps sleeve
  const sleevePts = [
    new THREE.Vector2(0.0, -0.125),
    new THREE.Vector2(0.064, -0.12),
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.076, 0.1),
    new THREE.Vector2(0.0, 0.125),
  ];
  const sleeve = new THREE.LatheGeometry(sleevePts, 12);
  sleeve.computeVertexNormals();

  const collar = new THREE.TorusGeometry(0.112, 0.022, 8, 18);
  collar.rotateX(Math.PI / 2);

  // Subtle anatomical head (jaw taper baked via vertex manipulation)
  const head = new THREE.SphereGeometry(0.146, 20, 16);
  const hPos = head.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < hPos.count; i++) {
    const x = hPos.getX(i);
    const y = hPos.getY(i);
    const z = hPos.getZ(i);
    if (y < 0) {
      // Sculpt realistic chin/jaw taper
      const jawFactor = 1 - Math.abs(y / 0.146) * 0.24;
      hPos.setX(i, x * jawFactor);
      hPos.setZ(i, z * (y < -0.04 && z > 0 ? 1.04 : jawFactor));
    }
  }
  head.computeVertexNormals();

  const bootToe = new THREE.SphereGeometry(0.052, 10, 8);
  bootToe.scale(0.98, 0.65, 1.32);

  const bootHeel = new THREE.CylinderGeometry(0.045, 0.048, 0.095, 10);

  const shadow = new THREE.PlaneGeometry(1.18, 1.18);
  shadow.rotateX(-Math.PI / 2);

  const backPlate = new THREE.PlaneGeometry(0.32, 0.34);

  sharedGeos = {
    torso,
    pelvis,
    collar,
    neck: new THREE.CylinderGeometry(0.064, 0.078, 0.12, 12),
    head,
    ear: new THREE.SphereGeometry(0.026, 8, 6),
    nose: new THREE.ConeGeometry(0.022, 0.05, 6),
    hairBase: new THREE.SphereGeometry(0.152, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairQuiff: new THREE.SphereGeometry(0.095, 12, 10),
    hairCurly: new THREE.DodecahedronGeometry(0.148, 1),
    hairBun: new THREE.SphereGeometry(0.046, 10, 8),
    shoulderCap: new THREE.SphereGeometry(0.078, 10, 8),
    sleeve,
    forearm,
    wristband: new THREE.CylinderGeometry(0.038, 0.036, 0.045, 10),
    hand: new THREE.BoxGeometry(0.048, 0.095, 0.065),
    glove: new THREE.BoxGeometry(0.072, 0.115, 0.096),
    armband: new THREE.CylinderGeometry(0.071, 0.071, 0.055, 12),
    shortLeg,
    thighSkin: new THREE.CylinderGeometry(0.074, 0.062, 0.15, 12),
    kneeCap: new THREE.SphereGeometry(0.063, 10, 8),
    sock,
    sockTrim: new THREE.CylinderGeometry(0.065, 0.065, 0.038, 12),
    bootUpper: new THREE.BoxGeometry(0.096, 0.076, 0.21),
    bootToe,
    bootHeel,
    bootSole: new THREE.BoxGeometry(0.102, 0.022, 0.245),
    backPlate,
    shadow,
    card: new THREE.BoxGeometry(0.105, 0.148, 0.008),
    whistle: new THREE.CylinderGeometry(0.016, 0.019, 0.044, 8),
  };
  return sharedGeos;
}

let sharedFabricNormal: THREE.CanvasTexture | null = null;
function getFabricNormal(): THREE.CanvasTexture {
  if (!sharedFabricNormal) {
    sharedFabricNormal = createFabricNormalTexture();
  }
  return sharedFabricNormal;
}

const skinMatCache = new Map<number, THREE.MeshStandardMaterial>();
function getSkinMaterial(idx: number): THREE.MeshStandardMaterial {
  const key = idx % SKIN_TONES.length;
  let mat = skinMatCache.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color: SKIN_TONES[key],
      roughness: 0.52,
      metalness: 0.02,
    });
    skinMatCache.set(key, mat);
  }
  return mat;
}

const faceMatCache = new Map<string, THREE.MeshStandardMaterial>();
function getFaceMaterial(
  skinIdx: number,
  hairColor: number,
  hasBeard: boolean
): THREE.MeshStandardMaterial {
  const key = `${skinIdx % SKIN_TONES.length}-${hairColor}-${hasBeard ? 1 : 0}`;
  let mat = faceMatCache.get(key);
  if (!mat) {
    const faceTex = createPlayerFaceTexture(
      SKIN_TONES[skinIdx % SKIN_TONES.length],
      hairColor,
      hasBeard
    );
    mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: faceTex,
      roughness: 0.52,
      metalness: 0.02,
    });
    faceMatCache.set(key, mat);
  }
  return mat;
}

const hairMatCache = new Map<number, THREE.MeshStandardMaterial>();
function getHairMaterial(color: number): THREE.MeshStandardMaterial {
  let mat = hairMatCache.get(color);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.84,
      metalness: 0.04,
    });
    hairMatCache.set(color, mat);
  }
  return mat;
}

const sharedBootMat = new THREE.MeshStandardMaterial({
  color: 0x0f172a,
  roughness: 0.28,
  metalness: 0.28,
});
const sharedGkShortsMat = new THREE.MeshStandardMaterial({
  color: 0x111827,
  roughness: 0.76,
  metalness: 0.02,
  normalMap: getFabricNormal(),
  normalScale: new THREE.Vector2(0.35, 0.35),
});
const sharedGloveMat = new THREE.MeshStandardMaterial({
  color: 0xf8fafc,
  roughness: 0.44,
  metalness: 0.04,
});
const sharedWristMat = new THREE.MeshStandardMaterial({
  color: 0xf8fafc,
  roughness: 0.82,
});
const sharedArmbandMat = new THREE.MeshStandardMaterial({
  color: 0xfacc15,
  roughness: 0.38,
});
const sharedRefBlackMat = new THREE.MeshStandardMaterial({
  color: 0x0f172a,
  roughness: 0.75,
});
const sharedRefNeonMat = new THREE.MeshStandardMaterial({
  color: 0xa3e635,
  roughness: 0.52,
});
const sharedYellowCardMat = new THREE.MeshStandardMaterial({
  color: 0xfacc15,
  emissive: 0xfacc15,
  emissiveIntensity: 0.5,
  roughness: 0.28,
});
const sharedRedCardMat = new THREE.MeshStandardMaterial({
  color: 0xef4444,
  emissive: 0xef4444,
  emissiveIntensity: 0.52,
  roughness: 0.28,
});
const sharedWhistleMat = new THREE.MeshStandardMaterial({
  color: 0xe2e8f0,
  metalness: 0.85,
  roughness: 0.18,
});

export function createTeamMaterialSet(team: TeamConfig): TeamMaterialSet {
  const kitTexture = createJerseyTexture(team, '');
  const fabricNormal = getFabricNormal();
  const sleeveColor = team.kitPattern === 'sleeves' ? team.secondaryColor : team.primaryColor;

  return {
    kitTexture,
    jerseyMaterial: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: kitTexture,
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.42, 0.42),
      roughness: 0.68,
      metalness: 0.04,
    }),
    sleeveMaterial: new THREE.MeshStandardMaterial({
      color: new THREE.Color(sleeveColor),
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughness: 0.7,
      metalness: 0.04,
    }),
    shortsMaterial: new THREE.MeshStandardMaterial({
      color: new THREE.Color(team.shortsColor),
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.38, 0.38),
      roughness: 0.74,
      metalness: 0.02,
    }),
    socksMaterial: new THREE.MeshStandardMaterial({
      color: new THREE.Color(team.socksColor),
      roughness: 0.82,
      metalness: 0.02,
    }),
    studAccentMaterial: new THREE.MeshStandardMaterial({
      color: new THREE.Color(team.secondaryColor),
      roughness: 0.28,
      metalness: 0.52,
    }),
    collarMaterial: new THREE.MeshStandardMaterial({
      color: new THREE.Color(team.secondaryColor),
      roughness: 0.58,
    }),
    gkJerseyMaterial: new THREE.MeshStandardMaterial({
      color: new THREE.Color(team.gkColor),
      normalMap: fabricNormal,
      normalScale: new THREE.Vector2(0.38, 0.38),
      roughness: 0.7,
      metalness: 0.04,
    }),
    gkSocksMaterial: new THREE.MeshStandardMaterial({
      color: new THREE.Color(team.gkColor),
      roughness: 0.82,
      metalness: 0.02,
    }),
  };
}

export function updateTeamMaterialSet(set: TeamMaterialSet, team: TeamConfig) {
  const newTex = createJerseyTexture(team, '');
  set.kitTexture.dispose();
  set.kitTexture = newTex;

  set.jerseyMaterial.map = newTex;
  set.jerseyMaterial.needsUpdate = true;

  const sleeveColor = team.kitPattern === 'sleeves' ? team.secondaryColor : team.primaryColor;
  set.sleeveMaterial.color.set(sleeveColor);
  set.shortsMaterial.color.set(team.shortsColor);
  set.socksMaterial.color.set(team.socksColor);
  set.studAccentMaterial.color.set(team.secondaryColor);
  set.collarMaterial.color.set(team.secondaryColor);
  set.gkJerseyMaterial.color.set(team.gkColor);
  set.gkSocksMaterial.color.set(team.gkColor);
}

/**
 * Updates the authentic back surname & squad number print on a player's jersey
 */
export function updatePlayerBackPrint(
  rig: PlayerRig,
  surname: string,
  number: string,
  team: TeamConfig,
  isGoalie: boolean
) {
  if (!rig.backPlateMat) return;
  const isLightKit = !isGoalie && team.id === 'real-madrid';
  const textCol = isLightKit ? '#0f172a' : '#ffffff';
  const outlineCol = isLightKit ? 'rgba(255,255,255,0.65)' : 'rgba(15,23,42,0.85)';

  const newTex = createBackPlateTexture(surname, number, textCol, outlineCol);
  rig.backPlateTex?.dispose();
  rig.backPlateTex = newTex;
  rig.backPlateMat.map = newTex;
  rig.backPlateMat.needsUpdate = true;
}

function buildHumanRig(params: {
  jerseyMat: THREE.MeshStandardMaterial;
  sleeveMat: THREE.MeshStandardMaterial;
  shortsMat: THREE.MeshStandardMaterial;
  socksMat: THREE.MeshStandardMaterial;
  collarMat: THREE.MeshStandardMaterial;
  studMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  faceMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  shadowTexture: THREE.Texture;
  isGoalie: boolean;
  isCaptain?: boolean;
  hairStyle?: number;
  hasWristband?: boolean;
  backPlateInfo?: { surname: string; number: string; textColor: string; outlineColor: string };
}): PlayerRig {
  const {
    jerseyMat,
    sleeveMat,
    shortsMat,
    socksMat,
    collarMat,
    studMat,
    skinMat,
    faceMat,
    hairMat,
    shadowTexture,
    isGoalie,
    isCaptain,
    hairStyle = 0,
    hasWristband = false,
    backPlateInfo,
  } = params;
  const geos = getSharedGeos();
  const handMat = isGoalie ? sharedGloveMat : skinMat;

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // 1. Athletic V-Taper Torso
  const torso = new THREE.Mesh(geos.torso, jerseyMat);
  torso.position.y = 1.19;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyGroup.add(torso);

  // Authentic Back Surname + Squad Number Print Mesh
  let backPlateMesh: THREE.Mesh | undefined;
  let backPlateMat: THREE.MeshStandardMaterial | undefined;
  let backPlateTex: THREE.CanvasTexture | undefined;
  if (backPlateInfo) {
    backPlateTex = createBackPlateTexture(
      backPlateInfo.surname,
      backPlateInfo.number,
      backPlateInfo.textColor,
      backPlateInfo.outlineColor
    );
    backPlateMat = new THREE.MeshStandardMaterial({
      map: backPlateTex,
      transparent: true,
      alphaTest: 0.12,
      roughness: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    backPlateMesh = new THREE.Mesh(geos.backPlate, backPlateMat);
    backPlateMesh.position.set(0, 1.24, -0.188);
    backPlateMesh.rotation.y = Math.PI;
    backPlateMesh.rotation.x = 0.04;
    bodyGroup.add(backPlateMesh);
  }

  // Sculpted Shorts Pelvis
  const pelvis = new THREE.Mesh(geos.pelvis, shortsMat);
  pelvis.position.y = 0.84;
  pelvis.castShadow = true;
  pelvis.receiveShadow = true;
  bodyGroup.add(pelvis);

  // Crew Collar Trim
  const collar = new THREE.Mesh(geos.collar, collarMat);
  collar.position.y = 1.5;
  bodyGroup.add(collar);

  // 2. Head, Ears, Nose & Sculpted Multi-Style Hair
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.51, 0);
  bodyGroup.add(headGroup);

  const neck = new THREE.Mesh(geos.neck, skinMat);
  neck.position.y = 0.055;
  headGroup.add(neck);

  const head = new THREE.Mesh(geos.head, faceMat);
  head.scale.set(0.95, 1.09, 0.94);
  head.rotation.y = -Math.PI / 2; // aligns u=0.5 face directly forward (+Z)
  head.position.y = 0.225;
  head.castShadow = true;
  headGroup.add(head);

  // Subtle sculpted ears
  [-0.136, 0.136].forEach((ex) => {
    const ear = new THREE.Mesh(geos.ear, skinMat);
    ear.scale.set(0.55, 1.15, 0.72);
    ear.position.set(ex, 0.22, -0.01);
    headGroup.add(ear);
  });

  // Subtle sculpted nose bridge
  const nose = new THREE.Mesh(geos.nose, skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, 0.215, 0.138);
  headGroup.add(nose);

  // 4 Distinct Athlete Haircuts
  const styleMod = hairStyle % 4;
  if (styleMod === 2) {
    // Afro / curly textured crown
    const curls = new THREE.Mesh(geos.hairCurly, hairMat);
    curls.scale.set(1.06, 0.92, 1.08);
    curls.position.set(0, 0.285, -0.02);
    curls.castShadow = true;
    headGroup.add(curls);
  } else {
    const hair = new THREE.Mesh(geos.hairBase, hairMat);
    hair.scale.set(0.96, 1.06, 1.0);
    hair.position.set(0, 0.242, -0.015);
    hair.rotation.x = -0.22;
    hair.castShadow = true;
    headGroup.add(hair);

    if (styleMod === 1) {
      // Textured forward quiff / pompadour
      const quiff = new THREE.Mesh(geos.hairQuiff, hairMat);
      quiff.scale.set(1.02, 0.56, 1.25);
      quiff.position.set(0, 0.34, 0.028);
      quiff.rotation.x = 0.18;
      quiff.castShadow = true;
      headGroup.add(quiff);
    } else if (styleMod === 3) {
      // Top-knot / slicked back athletic cut
      const bun = new THREE.Mesh(geos.hairBun, hairMat);
      bun.position.set(0, 0.32, -0.14);
      headGroup.add(bun);
    }
  }

  // 3. Articulated Shoulder + Elbow Arms
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.305, 1.43, 0);
    bodyGroup.add(shoulder);

    const shoulderCap = new THREE.Mesh(geos.shoulderCap, sleeveMat);
    shoulderCap.position.y = -0.02;
    shoulder.add(shoulderCap);

    const sleeve = new THREE.Mesh(geos.sleeve, sleeveMat);
    sleeve.position.y = -0.115;
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    if (isCaptain && side === -1) {
      const band = new THREE.Mesh(geos.armband, sharedArmbandMat);
      band.position.y = -0.165;
      shoulder.add(band);
    }

    // Articulated Elbow Joint
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.235, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(geos.forearm, isGoalie ? sleeveMat : skinMat);
    forearm.position.y = -0.115;
    forearm.castShadow = true;
    elbow.add(forearm);

    if (hasWristband && !isGoalie) {
      const wb = new THREE.Mesh(geos.wristband, sharedWristMat);
      wb.position.y = -0.21;
      elbow.add(wb);
    }

    const hand = new THREE.Mesh(isGoalie ? geos.glove : geos.hand, handMat);
    hand.position.y = -0.265;
    hand.castShadow = true;
    elbow.add(hand);

    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // 4. Muscular Articulated Legs + Studded Football Boots
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.125, 0.79, 0);
    bodyGroup.add(hip);

    const shortLeg = new THREE.Mesh(geos.shortLeg, shortsMat);
    shortLeg.position.y = -0.125;
    shortLeg.castShadow = true;
    hip.add(shortLeg);

    const thighSkin = new THREE.Mesh(geos.thighSkin, skinMat);
    thighSkin.position.y = -0.295;
    thighSkin.castShadow = true;
    hip.add(thighSkin);

    const knee = new THREE.Group();
    knee.position.set(0, -0.38, 0);
    hip.add(knee);

    const kneeCap = new THREE.Mesh(geos.kneeCap, skinMat);
    knee.add(kneeCap);

    const sock = new THREE.Mesh(geos.sock, socksMat);
    sock.position.y = -0.165;
    sock.castShadow = true;
    knee.add(sock);

    const sockTrim = new THREE.Mesh(geos.sockTrim, collarMat);
    sockTrim.position.y = -0.025;
    knee.add(sockTrim);

    const bootGroup = new THREE.Group();
    bootGroup.position.set(0, -0.355, 0.036);
    knee.add(bootGroup);

    const bootUpper = new THREE.Mesh(geos.bootUpper, sharedBootMat);
    bootUpper.castShadow = true;
    bootGroup.add(bootUpper);

    const bootToe = new THREE.Mesh(geos.bootToe, sharedBootMat);
    bootToe.position.set(0, -0.008, 0.098);
    bootToe.castShadow = true;
    bootGroup.add(bootToe);

    const bootHeel = new THREE.Mesh(geos.bootHeel, sharedBootMat);
    bootHeel.position.set(0, 0.01, -0.075);
    bootGroup.add(bootHeel);

    const bootSole = new THREE.Mesh(geos.bootSole, studMat);
    bootSole.position.set(0, -0.044, 0.012);
    bootGroup.add(bootSole);

    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // 5. Soft Grounding Contact Shadow
  const shadowMesh = new THREE.Mesh(
    geos.shadow,
    new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  shadowMesh.position.y = 0.015;
  root.add(shadowMesh);

  return {
    root,
    bodyGroup,
    leftShoulder: leftArm.shoulder,
    rightShoulder: rightArm.shoulder,
    leftElbow: leftArm.elbow,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    rightHip: rightLeg.hip,
    leftKnee: leftLeg.knee,
    rightKnee: rightLeg.knee,
    headGroup,
    shadowMesh,
    backPlateMesh,
    backPlateMat,
    backPlateTex,
    isGoalie,
  };
}

export function createPlayerModel(
  teamMaterials: TeamMaterialSet,
  shadowTexture: THREE.Texture,
  options: {
    isGoalie?: boolean;
    skinToneIndex?: number;
    hairColor?: number;
    hasBeard?: boolean;
    isCaptain?: boolean;
    hairStyle?: number;
    surname?: string;
    number?: string;
    team?: TeamConfig;
  } = {}
): PlayerRig {
  const isGoalie = options.isGoalie ?? false;
  const skinIdx = options.skinToneIndex ?? 0;
  const hairCol = options.hairColor ?? 0x1a1512;
  const hasBeard = options.hasBeard ?? skinIdx % 2 === 1;

  const isLightKit = !isGoalie && options.team?.id === 'real-madrid';
  const backPlateInfo =
    options.surname && options.number
      ? {
          surname: options.surname,
          number: options.number,
          textColor: isLightKit ? '#0f172a' : '#ffffff',
          outlineColor: isLightKit ? 'rgba(255,255,255,0.65)' : 'rgba(15,23,42,0.85)',
        }
      : undefined;

  return buildHumanRig({
    jerseyMat: isGoalie ? teamMaterials.gkJerseyMaterial : teamMaterials.jerseyMaterial,
    sleeveMat: isGoalie ? teamMaterials.gkJerseyMaterial : teamMaterials.sleeveMaterial,
    shortsMat: isGoalie ? sharedGkShortsMat : teamMaterials.shortsMaterial,
    socksMat: isGoalie ? teamMaterials.gkSocksMaterial : teamMaterials.socksMaterial,
    collarMat: teamMaterials.collarMaterial,
    studMat: teamMaterials.studAccentMaterial,
    skinMat: getSkinMaterial(skinIdx),
    faceMat: getFaceMaterial(skinIdx, hairCol, hasBeard),
    hairMat: getHairMaterial(hairCol),
    shadowTexture,
    isGoalie,
    isCaptain: options.isCaptain,
    hairStyle: options.hairStyle ?? skinIdx,
    hasWristband: skinIdx % 2 === 0,
    backPlateInfo,
  });
}

export function createRefereeModel(shadowTexture: THREE.Texture): RefereeRig {
  const kitTexture = createRefereeJerseyTexture();
  const refJerseyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: kitTexture,
    normalMap: getFabricNormal(),
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.68,
    metalness: 0.04,
  });

  const rig = buildHumanRig({
    jerseyMat: refJerseyMat,
    sleeveMat: sharedRefNeonMat,
    shortsMat: sharedRefBlackMat,
    socksMat: sharedRefBlackMat,
    collarMat: sharedRefBlackMat,
    studMat: sharedRefNeonMat,
    skinMat: getSkinMaterial(0),
    faceMat: getFaceMaterial(0, 0x1f2937, true),
    hairMat: getHairMaterial(0x1f2937),
    shadowTexture,
    isGoalie: false,
    hairStyle: 1,
  });

  const geos = getSharedGeos();

  const yellowCardMesh = new THREE.Mesh(geos.card, sharedYellowCardMat);
  yellowCardMesh.position.set(0, -0.34, 0.04);
  yellowCardMesh.visible = false;
  rig.rightElbow.add(yellowCardMesh);

  const redCardMesh = new THREE.Mesh(geos.card, sharedRedCardMat);
  redCardMesh.position.set(0, -0.34, 0.04);
  redCardMesh.visible = false;
  rig.rightElbow.add(redCardMesh);

  const whistleMesh = new THREE.Mesh(geos.whistle, sharedWhistleMat);
  whistleMesh.position.set(0, -0.28, 0.05);
  rig.leftElbow.add(whistleMesh);

  return {
    ...rig,
    yellowCardMesh,
    redCardMesh,
    whistleMesh,
    kitTexture,
  };
}

export function updatePlayerAnimation(
  rig: PlayerRig,
  params: {
    speed: number;
    isSprinting: boolean;
    kickTimer: number;
    shotStyle?: 'normal' | 'power' | 'finesse' | 'volley';
    diveDir: number;
    diveTimer: number;
    tackleTimer?: number;
    jumpTimer?: number;
    pullingTimer?: number;
    fallenTimer?: number;
    skillTimer?: number;
    isMatchUp?: boolean;
    handshake?: boolean;
    injured?: boolean;
    arguing?: boolean;
    refCardShow?: 'none' | 'yellow' | 'red';
    refSeparate?: boolean;
    celebrate: boolean;
    celebrateVariant?: number;
    elapsed: number;
    delta: number;
  }
) {
  const {
    speed,
    isSprinting,
    kickTimer,
    shotStyle = 'normal',
    diveDir,
    diveTimer,
    tackleTimer = 0,
    jumpTimer = 0,
    pullingTimer = 0,
    fallenTimer = 0,
    skillTimer = 0,
    isMatchUp = false,
    handshake = false,
    injured = false,
    arguing = false,
    refCardShow = 'none',
    refSeparate = false,
    celebrate,
    celebrateVariant = 0,
    elapsed,
    delta,
  } = params;
  const dampFactor = 1 - Math.exp(-14 * delta);

  // Referee Card Raise or Separating Gesture
  if ('yellowCardMesh' in rig) {
    const refRig = rig as RefereeRig;
    refRig.yellowCardMesh.visible = refCardShow === 'yellow';
    refRig.redCardMesh.visible = refCardShow === 'red';
  }

  if (refCardShow !== 'none') {
    rig.bodyGroup.position.y = THREE.MathUtils.lerp(rig.bodyGroup.position.y, 0.015, dampFactor);
    rig.bodyGroup.rotation.set(0, -0.18, 0);
    rig.headGroup.rotation.set(-0.08, 0.14, 0);
    rig.rightShoulder.rotation.x = THREE.MathUtils.lerp(rig.rightShoulder.rotation.x, -2.55, dampFactor);
    rig.rightShoulder.rotation.z = THREE.MathUtils.lerp(rig.rightShoulder.rotation.z, 0.1, dampFactor);
    rig.rightElbow.rotation.x = THREE.MathUtils.lerp(rig.rightElbow.rotation.x, -0.35, dampFactor);
    rig.leftShoulder.rotation.x = THREE.MathUtils.lerp(rig.leftShoulder.rotation.x, -0.42, dampFactor);
    rig.leftShoulder.rotation.z = THREE.MathUtils.lerp(rig.leftShoulder.rotation.z, -0.2, dampFactor);
    rig.leftElbow.rotation.x = THREE.MathUtils.lerp(rig.leftElbow.rotation.x, -0.75, dampFactor);
    rig.leftHip.rotation.x = THREE.MathUtils.lerp(rig.leftHip.rotation.x, 0.08, dampFactor);
    rig.rightHip.rotation.x = THREE.MathUtils.lerp(rig.rightHip.rotation.x, -0.08, dampFactor);
    rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, 0.06, dampFactor);
    rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, 0.06, dampFactor);
    return;
  }

  if (refSeparate) {
    const wave = Math.sin(elapsed * 7) * 0.16;
    rig.bodyGroup.position.y = THREE.MathUtils.lerp(rig.bodyGroup.position.y, 0.02, dampFactor);
    rig.bodyGroup.rotation.set(0.05, 0, 0);
    rig.leftShoulder.rotation.z = THREE.MathUtils.lerp(rig.leftShoulder.rotation.z, -1.15 + wave, dampFactor);
    rig.rightShoulder.rotation.z = THREE.MathUtils.lerp(rig.rightShoulder.rotation.z, 1.15 - wave, dampFactor);
    rig.leftShoulder.rotation.x = THREE.MathUtils.lerp(rig.leftShoulder.rotation.x, -0.65, dampFactor);
    rig.rightShoulder.rotation.x = THREE.MathUtils.lerp(rig.rightShoulder.rotation.x, -0.65, dampFactor);
    rig.leftElbow.rotation.x = THREE.MathUtils.lerp(rig.leftElbow.rotation.x, -0.35, dampFactor);
    rig.rightElbow.rotation.x = THREE.MathUtils.lerp(rig.rightElbow.rotation.x, -0.35, dampFactor);
    return;
  }

  // Goalkeeper Full-Stretch Diving Save
  if (rig.isGoalie && diveTimer > 0 && diveDir !== 0) {
    const diveProgress = Math.sin(Math.min(1, diveTimer / 0.55) * Math.PI);
    rig.bodyGroup.rotation.z = THREE.MathUtils.lerp(
      rig.bodyGroup.rotation.z,
      -diveDir * 1.24 * diveProgress,
      dampFactor
    );
    rig.bodyGroup.position.y = THREE.MathUtils.lerp(
      rig.bodyGroup.position.y,
      0.42 * diveProgress,
      dampFactor
    );
    rig.leftShoulder.rotation.z = -1.95 * diveProgress;
    rig.rightShoulder.rotation.z = 1.95 * diveProgress;
    rig.leftShoulder.rotation.x = -0.75 * diveProgress;
    rig.rightShoulder.rotation.x = -0.75 * diveProgress;
    rig.leftElbow.rotation.x = -0.2;
    rig.rightElbow.rotation.x = -0.2;
    rig.leftKnee.rotation.x = 0.28 * diveProgress;
    rig.rightKnee.rotation.x = 0.14 * diveProgress;
    return;
  }

  // Fallen / Tripped / Knocked Down Pose
  if (fallenTimer > 0) {
    rig.bodyGroup.position.y = THREE.MathUtils.lerp(rig.bodyGroup.position.y, -0.46, dampFactor);
    rig.bodyGroup.rotation.x = THREE.MathUtils.lerp(rig.bodyGroup.rotation.x, -1.16, dampFactor);
    rig.bodyGroup.rotation.z = THREE.MathUtils.lerp(rig.bodyGroup.rotation.z, 0.24, dampFactor);
    rig.leftHip.rotation.x = THREE.MathUtils.lerp(rig.leftHip.rotation.x, 0.72, dampFactor);
    rig.rightHip.rotation.x = THREE.MathUtils.lerp(rig.rightHip.rotation.x, 0.34, dampFactor);
    rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, 1.05, dampFactor);
    rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, 0.65, dampFactor);
    rig.leftShoulder.rotation.x = THREE.MathUtils.lerp(rig.leftShoulder.rotation.x, -0.9, dampFactor);
    rig.rightShoulder.rotation.x = THREE.MathUtils.lerp(rig.rightShoulder.rotation.x, -0.85, dampFactor);
    rig.leftElbow.rotation.x = THREE.MathUtils.lerp(rig.leftElbow.rotation.x, -0.5, dampFactor);
    rig.rightElbow.rotation.x = THREE.MathUtils.lerp(rig.rightElbow.rotation.x, -0.5, dampFactor);
    return;
  }

  // Sliding Tackle Pose
  if (tackleTimer > 0) {
    rig.bodyGroup.position.y = THREE.MathUtils.lerp(rig.bodyGroup.position.y, -0.44, dampFactor);
    rig.bodyGroup.rotation.x = THREE.MathUtils.lerp(rig.bodyGroup.rotation.x, -0.98, dampFactor);
    rig.bodyGroup.rotation.z = THREE.MathUtils.lerp(rig.bodyGroup.rotation.z, -0.18, dampFactor);
    rig.rightHip.rotation.x = THREE.MathUtils.lerp(rig.rightHip.rotation.x, -0.58, dampFactor);
    rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, 0.08, dampFactor);
    rig.leftHip.rotation.x = THREE.MathUtils.lerp(rig.leftHip.rotation.x, 0.48, dampFactor);
    rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, 1.15, dampFactor);
    rig.leftShoulder.rotation.z = -0.85;
    rig.rightShoulder.rotation.z = 0.75;
    rig.leftElbow.rotation.x = -0.35;
    rig.rightElbow.rotation.x = -0.35;
    return;
  }

  // Skill Move (360 Roulette / Quick Stepover Spin)
  if (skillTimer > 0) {
    const progress = 1 - Math.min(1, skillTimer / 0.36);
    rig.bodyGroup.position.y = THREE.MathUtils.lerp(rig.bodyGroup.position.y, 0.08 * Math.sin(progress * Math.PI), dampFactor);
    rig.bodyGroup.rotation.x = 0.18;
    rig.bodyGroup.rotation.y = progress * Math.PI * 2;
    rig.bodyGroup.rotation.z = Math.sin(progress * Math.PI * 2) * 0.14;
    rig.leftHip.rotation.x = Math.sin(progress * Math.PI * 4) * 0.65;
    rig.rightHip.rotation.x = -Math.sin(progress * Math.PI * 4) * 0.65;
    rig.leftKnee.rotation.x = 0.48;
    rig.rightKnee.rotation.x = 0.48;
    rig.leftShoulder.rotation.z = -0.68;
    rig.rightShoulder.rotation.z = 0.68;
    rig.leftElbow.rotation.x = -0.75;
    rig.rightElbow.rotation.x = -0.75;
    return;
  }

  // Full-Time Post-Match Handshake
  if (handshake) {
    const shake = Math.sin(elapsed * 8.5) * 0.14;
    rig.bodyGroup.position.y = THREE.MathUtils.lerp(rig.bodyGroup.position.y, 0, dampFactor);
    rig.bodyGroup.rotation.set(0.12, 0, 0);
    rig.headGroup.rotation.x = Math.sin(elapsed * 2.5) * 0.08 + 0.08;
    rig.rightShoulder.rotation.x = THREE.MathUtils.lerp(rig.rightShoulder.rotation.x, -0.88 + shake, dampFactor);
    rig.rightShoulder.rotation.z = THREE.MathUtils.lerp(rig.rightShoulder.rotation.z, -0.1, dampFactor);
    rig.rightElbow.rotation.x = THREE.MathUtils.lerp(rig.rightElbow.rotation.x, -0.45 + shake, dampFactor);
    rig.leftShoulder.rotation.x = THREE.MathUtils.lerp(rig.leftShoulder.rotation.x, 0.08, dampFactor);
    rig.leftShoulder.rotation.z = THREE.MathUtils.lerp(rig.leftShoulder.rotation.z, -0.14, dampFactor);
    rig.leftHip.rotation.x = THREE.MathUtils.lerp(rig.leftHip.rotation.x, 0.05, dampFactor);
    rig.rightHip.rotation.x = THREE.MathUtils.lerp(rig.rightHip.rotation.x, -0.05, dampFactor);
    rig.leftKnee.rotation.x = THREE.MathUtils.lerp(rig.leftKnee.rotation.x, 0.06, dampFactor);
    rig.rightKnee.rotation.x = THREE.MathUtils.lerp(rig.rightKnee.rotation.x, 0.06, dampFactor);
    return;
  }

  // Arguing with Referee
  if (arguing) {
    const gesture = Math.sin(elapsed * 9.5) * 0.48;
    rig.bodyGroup.position.y = THREE.MathUtils.lerp(rig.bodyGroup.position.y, 0.01, dampFactor);
    rig.bodyGroup.rotation.set(0.08, 0, 0);
    rig.leftShoulder.rotation.x = THREE.MathUtils.lerp(rig.leftShoulder.rotation.x, -1.02 + gesture, dampFactor);
    rig.rightShoulder.rotation.x = THREE.MathUtils.lerp(rig.rightShoulder.rotation.x, -1.02 - gesture, dampFactor);
    rig.leftShoulder.rotation.z = THREE.MathUtils.lerp(rig.leftShoulder.rotation.z, -0.42, dampFactor);
    rig.rightShoulder.rotation.z = THREE.MathUtils.lerp(rig.rightShoulder.rotation.z, 0.42, dampFactor);
    rig.leftElbow.rotation.x = THREE.MathUtils.lerp(rig.leftElbow.rotation.x, -0.65, dampFactor);
    rig.rightElbow.rotation.x = THREE.MathUtils.lerp(rig.rightElbow.rotation.x, -0.65, dampFactor);
    return;
  }

  // Expressive Goal Celebration Choreography (Knee-Slide / Fist Pump / Jumping Cheer)
  if (celebrate) {
    if (celebrateVariant % 3 === 1) {
      // Iconic Knee-Slide & Fist Pump
      rig.bodyGroup.position.y = THREE.MathUtils.lerp(rig.bodyGroup.position.y, -0.32, dampFactor);
      rig.bodyGroup.rotation.set(-0.26, Math.sin(elapsed * 2.4) * 0.15, 0);
      rig.leftHip.rotation.x = -0.15;
      rig.rightHip.rotation.x = -0.15;
      rig.leftKnee.rotation.x = 1.45;
      rig.rightKnee.rotation.x = 1.45;
      rig.leftShoulder.rotation.x = -2.2;
      rig.rightShoulder.rotation.x = -2.2;
      rig.leftShoulder.rotation.z = -0.45;
      rig.rightShoulder.rotation.z = 0.45;
      rig.leftElbow.rotation.x = -0.45 + Math.sin(elapsed * 9) * 0.25;
      rig.rightElbow.rotation.x = -0.45 + Math.cos(elapsed * 9) * 0.25;
    } else {
      // Soaring Jump & Fist Pump
      const bounce = Math.abs(Math.sin(elapsed * 7.2)) * 0.44;
      rig.bodyGroup.position.y = THREE.MathUtils.lerp(rig.bodyGroup.position.y, bounce, dampFactor);
      rig.bodyGroup.rotation.set(-0.08, Math.sin(elapsed * 3) * 0.12, 0);
      rig.leftShoulder.rotation.z = THREE.MathUtils.lerp(rig.leftShoulder.rotation.z, -2.35, dampFactor);
      rig.rightShoulder.rotation.z = THREE.MathUtils.lerp(rig.rightShoulder.rotation.z, 2.35, dampFactor);
      rig.leftShoulder.rotation.x = THREE.MathUtils.lerp(rig.leftShoulder.rotation.x, -0.35, dampFactor);
      rig.rightShoulder.rotation.x = THREE.MathUtils.lerp(rig.rightShoulder.rotation.x, -0.35, dampFactor);
      rig.leftElbow.rotation.x = THREE.MathUtils.lerp(rig.leftElbow.rotation.x, -0.4, dampFactor);
      rig.rightElbow.rotation.x = THREE.MathUtils.lerp(rig.rightElbow.rotation.x, -0.4, dampFactor);
      rig.leftHip.rotation.x = THREE.MathUtils.lerp(rig.leftHip.rotation.x, 0.25, dampFactor);
      rig.rightHip.rotation.x = THREE.MathUtils.lerp(rig.rightHip.rotation.x, -0.15, dampFactor);
    }
    return;
  }

  rig.bodyGroup.rotation.z = THREE.MathUtils.lerp(rig.bodyGroup.rotation.z, 0, dampFactor);

  // Jump / Header Animation
  if (jumpTimer > 0) {
    const jp = Math.sin(Math.min(1, jumpTimer / 0.48) * Math.PI);
    rig.bodyGroup.position.y = THREE.MathUtils.lerp(rig.bodyGroup.position.y, 0.74 * jp, dampFactor);
    rig.bodyGroup.rotation.x = THREE.MathUtils.lerp(rig.bodyGroup.rotation.x, -0.22 * jp, dampFactor);
    rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, 0.35 * jp, dampFactor);
    rig.leftKnee.rotation.x = 0.65 * jp;
    rig.rightKnee.rotation.x = 0.65 * jp;
    rig.leftShoulder.rotation.z = -0.68 * jp;
    rig.rightShoulder.rotation.z = 0.68 * jp;
    rig.leftElbow.rotation.x = -0.75 * jp;
    rig.rightElbow.rotation.x = -0.75 * jp;
    return;
  }
  rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, 0, dampFactor);

  // Locomotion (Biomechanically grounded Jog/Sprint + Elbow Swing + Hip Counter-Twist)
  const normalizedSpeed = Math.min(1, speed / 9.5);
  if (normalizedSpeed > 0.05) {
    const strideFreq = injured ? 7.5 : isMatchUp ? 11.4 : isSprinting ? 14.8 : 10.6;
    const phase = elapsed * strideFreq;
    const amp = (injured ? 0.44 : isMatchUp ? 0.56 : 0.74) * normalizedSpeed + (isSprinting ? 0.18 : 0);

    const leftLegAngle = Math.sin(phase) * amp;
    const rightLegAngle = Math.sin(phase + Math.PI) * amp;

    rig.leftHip.rotation.x = leftLegAngle;
    rig.rightHip.rotation.x = rightLegAngle;
    rig.leftKnee.rotation.x = Math.max(isMatchUp ? 0.35 : 0.05, -Math.cos(phase) * 0.92 * normalizedSpeed);
    rig.rightKnee.rotation.x = Math.max(isMatchUp ? 0.35 : 0.05, -Math.cos(phase + Math.PI) * 0.92 * normalizedSpeed);

    // Opposite athletic shoulder & bent-elbow arm drive
    rig.leftShoulder.rotation.x = isMatchUp ? -0.35 : rightLegAngle * 0.78;
    rig.rightShoulder.rotation.x = isMatchUp ? -0.35 : leftLegAngle * 0.78;
    rig.leftShoulder.rotation.z = THREE.MathUtils.lerp(rig.leftShoulder.rotation.z, isMatchUp ? -0.58 : -0.15, dampFactor);
    rig.rightShoulder.rotation.z = THREE.MathUtils.lerp(rig.rightShoulder.rotation.z, isMatchUp ? 0.58 : 0.15, dampFactor);

    // Realistic athlete elbow flexion (~75–105 deg bent upward when sprinting!)
    const elbowBend = isMatchUp ? -0.65 : isSprinting ? -1.25 : -0.9;
    rig.leftElbow.rotation.x = THREE.MathUtils.lerp(
      rig.leftElbow.rotation.x,
      elbowBend - Math.max(0, -rightLegAngle) * 0.35,
      dampFactor
    );
    rig.rightElbow.rotation.x = THREE.MathUtils.lerp(
      rig.rightElbow.rotation.x,
      elbowBend - Math.max(0, -leftLegAngle) * 0.35,
      dampFactor
    );

    rig.bodyGroup.rotation.x = THREE.MathUtils.lerp(
      rig.bodyGroup.rotation.x,
      (isMatchUp ? 0.24 : 0.13) * normalizedSpeed + (isSprinting ? 0.09 : 0),
      dampFactor
    );
    rig.bodyGroup.rotation.y = Math.sin(phase) * 0.065 * normalizedSpeed;
    rig.bodyGroup.rotation.z = injured ? Math.sin(phase) * 0.09 : 0;
    rig.bodyGroup.position.y = (isMatchUp ? -0.09 : 0) + Math.abs(Math.cos(phase)) * 0.065 * normalizedSpeed;
  } else {
    // Athletic Idle / GK Ready / Match-Up Jockey Stance
    const breath = Math.sin(elapsed * 2.5) * 0.016;
    const jockey = isMatchUp || rig.isGoalie;
    rig.bodyGroup.position.y = THREE.MathUtils.lerp(
      rig.bodyGroup.position.y,
      injured ? -0.06 : jockey ? -0.08 + breath : breath,
      dampFactor
    );
    rig.bodyGroup.rotation.x = THREE.MathUtils.lerp(
      rig.bodyGroup.rotation.x,
      injured ? 0.18 : jockey ? 0.2 : 0.03,
      dampFactor
    );
    rig.bodyGroup.rotation.y = THREE.MathUtils.lerp(rig.bodyGroup.rotation.y, 0, dampFactor);
    rig.leftHip.rotation.x = THREE.MathUtils.lerp(rig.leftHip.rotation.x, 0.05, dampFactor);
    rig.rightHip.rotation.x = THREE.MathUtils.lerp(rig.rightHip.rotation.x, -0.05, dampFactor);
    rig.leftKnee.rotation.x = THREE.MathUtils.lerp(
      rig.leftKnee.rotation.x,
      injured ? 0.35 : jockey ? 0.32 : 0.08,
      dampFactor
    );
    rig.rightKnee.rotation.x = THREE.MathUtils.lerp(
      rig.rightKnee.rotation.x,
      jockey ? 0.32 : 0.08,
      dampFactor
    );
    rig.leftShoulder.rotation.x = THREE.MathUtils.lerp(
      rig.leftShoulder.rotation.x,
      jockey ? -0.48 : 0.04,
      dampFactor
    );
    rig.rightShoulder.rotation.x = THREE.MathUtils.lerp(
      rig.rightShoulder.rotation.x,
      jockey ? -0.48 : -0.04,
      dampFactor
    );
    rig.leftShoulder.rotation.z = THREE.MathUtils.lerp(
      rig.leftShoulder.rotation.z,
      isMatchUp ? -0.55 : rig.isGoalie ? -0.38 : -0.1,
      dampFactor
    );
    rig.rightShoulder.rotation.z = THREE.MathUtils.lerp(
      rig.rightShoulder.rotation.z,
      isMatchUp ? 0.55 : rig.isGoalie ? 0.38 : 0.1,
      dampFactor
    );
    rig.leftElbow.rotation.x = THREE.MathUtils.lerp(
      rig.leftElbow.rotation.x,
      jockey ? -0.82 : -0.22,
      dampFactor
    );
    rig.rightElbow.rotation.x = THREE.MathUtils.lerp(
      rig.rightElbow.rotation.x,
      jockey ? -0.82 : -0.22,
      dampFactor
    );
  }

  // Shirt-pull arm grab overlay
  if (pullingTimer > 0) {
    rig.rightShoulder.rotation.x = -1.25;
    rig.rightShoulder.rotation.z = -0.15;
    rig.rightElbow.rotation.x = -0.25;
  }

  // Motion-captured Kick / Shot Follow-Through
  if (kickTimer > 0) {
    const t = 1 - kickTimer / 0.32;
    const swingScale =
      shotStyle === 'power' ? 1.52 : shotStyle === 'finesse' ? 1.18 : shotStyle === 'volley' ? 1.58 : 1.25;
    const swing = Math.sin(t * Math.PI * 1.15 - 0.35) * swingScale;
    rig.rightHip.rotation.x = -swing;
    rig.rightKnee.rotation.x = t < 0.45 ? 0.78 : 0.14;
    rig.leftShoulder.rotation.x = -0.78;
    rig.leftShoulder.rotation.z = -0.48;
    rig.rightShoulder.rotation.x = 0.52;
    rig.leftElbow.rotation.x = -0.65;
    rig.rightElbow.rotation.x = -0.55;
    rig.bodyGroup.rotation.y = shotStyle === 'power' ? 0.25 * Math.sin(t * Math.PI) : 0.12;
    if (shotStyle === 'finesse') {
      rig.bodyGroup.rotation.z = -0.24;
    } else if (shotStyle === 'volley') {
      rig.bodyGroup.rotation.z = 0.36;
      rig.bodyGroup.position.y = Math.max(rig.bodyGroup.position.y, 0.2);
    }
  }
}
