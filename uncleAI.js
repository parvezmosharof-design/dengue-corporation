import * as THREE from 'three';
import { createDhakaClothPBR, createHumanSkinPBR } from './textures.js';

const lerp = (a, b, t) => a + (b - a) * t;
const BLOOD_GROUPS = ['O+', 'A+', 'B+', 'AB+'];

let crowdAssets = null;

function createPleatedClothGeometry(topRadius, bottomRadius, height, radialSegments = 24, heightSegments = 6) {
  const geometry = new THREE.CylinderGeometry(topRadius, bottomRadius, height, radialSegments, heightSegments);
  const position = geometry.attributes.position;
  const originalPositions = position.array.slice();

  for (let i = 0; i < position.count; i++) {
    const offset = i * 3;
    const x = originalPositions[offset];
    const z = originalPositions[offset + 2];
    const angle = Math.atan2(z, x);
    const pleat = Math.cos(angle * 12) * 0.009;
    const radius = Math.hypot(x, z);
    const scale = radius > 0 ? (radius + pleat) / radius : 1;
    position.array[offset] = x * scale;
    position.array[offset + 2] = z * scale;
  }

  position.needsUpdate = true;
  geometry.computeVertexNormals();
  return { geometry, basePositions: position.array.slice() };
}

function animatePleatedCloth(geometry, basePositions, elapsed, wind, phase, walkPhase, normalTickRef) {
  const position = geometry.attributes.position;
  const windStrength = Math.min(5, Math.max(0, wind));
  const amplitude = 0.012 + windStrength * 0.004;

  for (let i = 0; i < position.count; i++) {
    const offset = i * 3;
    const x = basePositions[offset];
    const y = basePositions[offset + 1];
    const z = basePositions[offset + 2];
    const angle = Math.atan2(z, x);
    const hemWeight = THREE.MathUtils.clamp((0.31 - y) / 0.55, 0, 1);
    const ripple = (
      Math.sin(elapsed * 2.7 + phase + angle * 3.5 + windStrength * 0.7) +
      Math.sin(elapsed * 1.8 + phase * 0.6 + angle * 6.0)
    ) * 0.5 * amplitude * hemWeight;
    const stepRipple = Math.sin(walkPhase + angle * 2.0) * 0.007 * hemWeight;
    const radius = Math.hypot(x, z) || 1;

    position.array[offset] = x + ((x / radius) * (ripple + stepRipple));
    position.array[offset + 1] = y;
    position.array[offset + 2] = z + ((z / radius) * (ripple + stepRipple));
  }

  position.needsUpdate = true;
  const tick = Math.floor(elapsed * 12);
  if (tick !== normalTickRef.value) {
    geometry.computeVertexNormals();
    normalTickRef.value = tick;
  }
}

function getCrowdAssets() {
  if (crowdAssets) return crowdAssets;

  const skinPBR = createHumanSkinPBR();
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xb47c5b,
    map: skinPBR.map,
    bumpMap: skinPBR.bumpMap,
    bumpScale: 0.008,
    roughnessMap: skinPBR.roughnessMap,
    roughness: 0.56,
    envMapIntensity: 0.36
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1a17, roughness: 0.9 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x171310 });
  const sandalMat = new THREE.MeshStandardMaterial({ color: 0x26211d, roughness: 0.88 });
  const shC = document.createElement('canvas');
  shC.width = 64;
  shC.height = 64;
  const shG = shC.getContext('2d');
  const shGrad = shG.createRadialGradient(32, 32, 4, 32, 32, 30);
  shGrad.addColorStop(0, 'rgba(0,0,0,0.62)');
  shGrad.addColorStop(0.6, 'rgba(0,0,0,0.22)');
  shGrad.addColorStop(1, 'rgba(0,0,0,0)');
  shG.fillStyle = shGrad;
  shG.fillRect(0, 0, 64, 64);
  const contactShadowTex = new THREE.CanvasTexture(shC);
  contactShadowTex.colorSpace = THREE.SRGBColorSpace;
  const contactShadowMat = new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false });
  const shirtColors = ['#35654e', '#42617b', '#a04d3c', '#9d7b35', '#7c466d', '#52736e'];
  const fabricMaterial = (pattern, color) => {
    const fabric = createDhakaClothPBR(pattern, color);
    const material = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color),
      map: fabric.map,
      bumpMap: fabric.bumpMap,
      bumpScale: 0.018,
      roughnessMap: fabric.roughnessMap,
      roughness: 0.82,
      envMapIntensity: 0.32
    });
    material.userData.sharedFabric = true;
    return material;
  };
  const shirts = shirtColors.map((color) => fabricMaterial('plaid', color));
  const genji = fabricMaterial('genji', '#f4f0e5');
  const lungis = ['#293e59', '#315a49', '#762c3b', '#3c4755'].map((color) => fabricMaterial('lungi', color));
  const pants = ['#344354', '#4e3d32', '#282e35'].map((color) => fabricMaterial('plain', color));

  crowdAssets = {
    geometries: {
      head: new THREE.SphereGeometry(0.135, 16, 12),
      hairCap: new THREE.SphereGeometry(0.14, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
      curl: new THREE.SphereGeometry(0.045, 9, 7),
      nose: new THREE.SphereGeometry(0.018, 8, 6),
      mouth: new THREE.CapsuleGeometry(0.008, 0.026, 2, 6),
      torso: new THREE.CapsuleGeometry(0.15, 0.28, 4, 12),
      sleeve: new THREE.CapsuleGeometry(0.068, 0.12, 3, 10),
      arm: new THREE.CapsuleGeometry(0.043, 0.15, 3, 6),
      hand: new THREE.SphereGeometry(0.045, 7, 5),
      leg: new THREE.CapsuleGeometry(0.052, 0.23, 3, 6),
      foot: new THREE.CapsuleGeometry(0.045, 0.12, 3, 8),
      eye: new THREE.SphereGeometry(0.012, 5, 4),
      drape: new THREE.BoxGeometry(0.16, 0.58, 0.025),
      cuff: new THREE.TorusGeometry(0.067, 0.012, 5, 12),
      pantsLower: new THREE.CylinderGeometry(0.22, 0.26, 0.68, 14, 4),
      teaCup: new THREE.CylinderGeometry(0.038, 0.028, 0.072, 10),
      teaLiquid: new THREE.CircleGeometry(0.033, 10),
      contactShadow: new THREE.PlaneGeometry(0.95, 0.95)
    },
    skinMat,
    hairMat,
    eyeMat,
    sandalMat,
    contactShadowMat,
    teaCupMat: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, side: THREE.FrontSide }),
    teaLiquidMat: new THREE.MeshStandardMaterial({ color: 0x6b2f10, roughness: 0.2, side: THREE.FrontSide }),
    shirts,
    genji,
    lungis,
    pants
  };
  return crowdAssets;
}

function angleDiff(from, to) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export const UNCLE_STATES = {
  PATROL: 'PATROL',
  DISTRACTED_IDLE: 'DISTRACTED_IDLE',
  INVESTIGATE_SOUND: 'INVESTIGATE_SOUND',
  CHECK_WATER_POT: 'CHECK_WATER_POT',
  WINDUP_SWAT: 'WINDUP_SWAT',
  SWAT_STRIKE: 'SWAT_STRIKE',
  RECOVERY: 'RECOVERY',
  STUNNED_SLAP: 'STUNNED_SLAP',
  WRONG_BITE_SWAT: 'WRONG_BITE_SWAT',
  SLEEPING: 'SLEEPING'
};

/**
 * Builds an articulated hierarchical human agent ('uncle' or 'aunty')
 * with exposed skin hitzones, contact shadow, Level 3 SpotLight flashlight,
 * ear-buzz self-slap stun animation, and Bengali comic speech bubbles.
 */
export function createHumanAgent(scene, spec = {}) {
  const role = spec.role || 'uncle';
  const isAunty = role === 'aunty';
  const name = spec.name || (isAunty ? 'Aunty' : 'Uncle');
  const outfit = spec.outfit || (isAunty ? 'saree' : 'lungi');
  const hasLungi = ['lungi', 'panjabi', 'tshirt', 'saree', 'genji'].includes(outfit);

  const root = new THREE.Group();
  root.scale.setScalar((isAunty ? 0.90 : 0.96) * 1.3);
  scene.add(root);

  // Soft dark contact shadow decal underneath human feet
  const shadowC = document.createElement('canvas');
  shadowC.width = 64;
  shadowC.height = 64;
  const sg = shadowC.getContext('2d');
  const sGrad = sg.createRadialGradient(32, 32, 4, 32, 32, 30);
  sGrad.addColorStop(0, 'rgba(0,0,0,0.6)');
  sGrad.addColorStop(1, 'rgba(0,0,0,0)');
  sg.fillStyle = sGrad;
  sg.fillRect(0, 0, 64, 64);
  const shadowTex = new THREE.CanvasTexture(shadowC);
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  contactShadow.castShadow = false;
  contactShadow.receiveShadow = false;
  contactShadow.userData.excludeFromAO = true;
  root.add(contactShadow);

  const skinPBR = createHumanSkinPBR();
  const skinMat = new THREE.MeshStandardMaterial({
    color: isAunty ? 0xb47c5b : 0xc08461,
    map: skinPBR.map,
    bumpMap: skinPBR.bumpMap,
    bumpScale: 0.008,
    roughnessMap: skinPBR.roughnessMap,
    roughness: 0.56,
    envMapIntensity: 0.36
  });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1a17, roughness: 0.9, envMapIntensity: 0.22 });
  const shirtColor = outfit === 'genji' ? '#f4f0e5' : spec.shirtHex || (isAunty ? '#8b2c4e' : '#415d4d');
  const shirtPattern = outfit === 'vest' ? 'vest' : outfit === 'genji' ? 'genji' : 'plaid';
  const shirtPBR = createDhakaClothPBR(shirtPattern, shirtColor);
  const shirtMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(shirtColor),
    map: shirtPBR.map,
    bumpMap: shirtPBR.bumpMap,
    bumpScale: 0.018,
    roughnessMap: shirtPBR.roughnessMap,
    roughness: 0.82,
    envMapIntensity: 0.32
  });
  shirtMat.userData.sharedFabric = true;
  const lowerColor = isAunty ? (spec.sareeHex || '#6f203d') : (spec.trouserHex || '#344354');
  const lowerPBR = createDhakaClothPBR(isAunty ? 'saree' : hasLungi ? 'lungi' : 'plain', lowerColor);
  const lowerGarmentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(lowerColor),
    map: lowerPBR.map,
    bumpMap: lowerPBR.bumpMap,
    bumpScale: 0.018,
    roughnessMap: lowerPBR.roughnessMap,
    roughness: 0.82,
    envMapIntensity: 0.32
  });
  lowerGarmentMat.userData.sharedFabric = true;
  const vestPBR = role === 'fogger' ? createDhakaClothPBR('vest', '#b82932') : null;
  const vestMat = vestPBR ? new THREE.MeshStandardMaterial({
    color: new THREE.Color('#b82932'),
    map: vestPBR.map,
    bumpMap: vestPBR.bumpMap,
    bumpScale: 0.014,
    roughness: 0.82
  }) : null;
  if (vestMat) vestMat.userData.sharedFabric = true;
  const trimMat = new THREE.MeshStandardMaterial({
    color: spec.sareeTrimHex ? new THREE.Color(spec.sareeTrimHex) : new THREE.Color(0xd6a354),
    roughness: 0.65,
    envMapIntensity: 0.3
  });
  const sandalMat = new THREE.MeshStandardMaterial({ color: 0x26211d, roughness: 0.88, envMapIntensity: 0.2 });

  const cameraMeshes = [];

  // Hips / pelvis root
  const hips = new THREE.Group();
  hips.position.set(0, 0.94, 0);
  root.add(hips);

  const lungiCloth = hasLungi ? createPleatedClothGeometry(0.24, isAunty ? 0.34 : 0.29, 0.66, 24, 8) : null;
  const lowerSkirt = new THREE.Mesh(
    lungiCloth?.geometry || new THREE.CylinderGeometry(0.24, 0.29, 0.66, 18, 4),
    lowerGarmentMat
  );
  lowerSkirt.position.y = -0.26;
  lowerSkirt.castShadow = true;
  lowerSkirt.receiveShadow = true;
  hips.add(lowerSkirt);
  cameraMeshes.push(lowerSkirt);

  if (isAunty) {
    const border = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.315, 0.08, 18), trimMat);
    border.position.y = -0.56;
    hips.add(border);
  }

  // Torso -> Chest -> Neck -> Head
  const torso = new THREE.Group();
  hips.add(torso);

  const torsoMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.24, 5, 14), shirtMat);
  torsoMesh.position.y = 0.28;
  torsoMesh.scale.set(isAunty ? 0.96 : 1.1, outfit === 'panjabi' ? 1.16 : 1, 0.76);
  torsoMesh.castShadow = true;
  torso.add(torsoMesh);
  cameraMeshes.push(torsoMesh);
  if (vestMat) {
    const vest = new THREE.Mesh(new THREE.CapsuleGeometry(0.195, 0.22, 5, 14), vestMat);
    vest.position.y = 0.28;
    vest.scale.set(1.04, 0.78, 0.82);
    vest.castShadow = true;
    torso.add(vest);
  }

  if (isAunty) {
    const pallu = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.36), trimMat);
    pallu.position.set(0.05, 0.3, 0.02);
    pallu.rotation.z = -0.32;
    pallu.scale.set(0.45, 1, 0.96);
    torso.add(pallu);
  } else if (outfit === 'office' || outfit === 'panjabi') {
    const collar = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.11, 4), shirtMat);
    collar.position.set(0, 0.48, 0.12);
    collar.rotation.x = Math.PI;
    torso.add(collar);

    if (outfit === 'office') {
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 0.025), shirtMat);
      pocket.position.set(0.11, 0.35, 0.14);
      torso.add(pocket);
      const tie = new THREE.Mesh(
        new THREE.ConeGeometry(0.045, 0.27, 4),
        new THREE.MeshStandardMaterial({ color: spec.tieHex || 0x793f35, roughness: 0.76 })
      );
      tie.position.set(0, 0.31, 0.15);
      tie.rotation.x = Math.PI;
      torso.add(tie);
    }
  }

  const chest = new THREE.Group();
  chest.position.set(0, 0.54, 0);
  torso.add(chest);

  const neck = new THREE.Group();
  neck.position.set(0, 0.05, 0);
  chest.add(neck);

  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.14, 12), skinMat);
  neckMesh.position.y = 0.05;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.18, 0);
  neck.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.165, 18, 14), skinMat);
  cranium.scale.set(0.95, 1.12, 0.98);
  cranium.castShadow = true;
  head.add(cranium);
  cameraMeshes.push(cranium);

  const hair = new THREE.Mesh(
    new THREE.SphereGeometry(0.172, 16, 12, 0, Math.PI * 2, 0, Math.PI * (isAunty ? 0.68 : 0.58)),
    hairMat
  );
  hair.position.set(0, 0.03, -0.02);
  hair.rotation.x = -0.22;
  head.add(hair);

  if (!isAunty) {
    for (const [x, y, z, scale] of [
      [-0.11, 0.075, 0.015, 0.78],
      [-0.04, 0.12, -0.035, 0.7],
      [0.07, 0.09, -0.005, 0.76],
      [0.13, 0.045, -0.03, 0.62]
    ]) {
      const lock = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), hairMat);
      lock.position.set(x, y, z);
      lock.scale.setScalar(scale);
      head.add(lock);
    }
  }

  if (isAunty) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), hairMat);
    bun.position.set(0, 0.02, -0.17);
    head.add(bun);
  }

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x181310 });
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), eyeMat);
    eye.position.set(s * 0.058, 0.02, 0.142);
    head.add(eye);

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.04, 2, 6), hairMat);
    brow.position.set(s * 0.058, 0.055, 0.146);
    brow.rotation.z = s * -0.08;
    head.add(brow);

    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), skinMat);
    ear.scale.set(0.45, 0.95, 0.7);
    ear.position.set(s * 0.155, 0, 0);
    head.add(ear);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 8), skinMat);
  nose.scale.set(0.72, 1.05, 0.76);
  nose.position.set(0, -0.005, 0.162);
  head.add(nose);
  const mouth = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.033, 2, 6), hairMat);
  mouth.rotation.z = Math.PI / 2;
  mouth.position.set(0, -0.074, 0.147);
  head.add(mouth);

  if (!isAunty) {
    for (const side of [-1, 1]) {
      const mustache = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 8), hairMat);
      mustache.position.set(side * 0.026, -0.048, 0.152);
      mustache.scale.set(0.7, 0.2, 0.34);
      head.add(mustache);
    }
  }

  if (outfit === 'office') {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x302a25, roughness: 0.42, metalness: 0.18 });
    for (const side of [-1, 1]) {
      const lensFrame = new THREE.Mesh(new THREE.TorusGeometry(0.043, 0.006, 5, 14), frameMat);
      lensFrame.position.set(side * 0.058, 0.018, 0.151);
      head.add(lensFrame);
    }
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.045, 6), frameMat);
    bridge.rotation.z = Math.PI / 2;
    bridge.position.set(0, 0.018, 0.152);
    head.add(bridge);
  }

  if (role === 'fogger') {
    const mask = new THREE.Mesh(
      new THREE.SphereGeometry(0.095, 12, 8),
      new THREE.MeshStandardMaterial({ color: 0x9eb7b2, roughness: 0.92 })
    );
    mask.scale.set(1.18, 0.48, 0.48);
    mask.position.set(0, -0.055, 0.142);
    head.add(mask);
  }

  function makeArm(sideSign) {
    const shoulder = new THREE.Group();
    shoulder.position.set(sideSign * 0.30, -0.04, 0);
    chest.add(shoulder);

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.075, 0.22, 12), shirtMat);
    sleeve.position.y = -0.10;
    sleeve.castShadow = true;
    shoulder.add(sleeve);

    const rolledCuff = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.012, 6, 14), trimMat);
    rolledCuff.rotation.x = Math.PI / 2;
    rolledCuff.position.y = -0.19;
    shoulder.add(rolledCuff);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.06, 4, 10), skinMat);
    upperArm.position.y = -0.22;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.30, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.18, 4, 10), skinMat);
    forearm.position.y = -0.135;
    forearm.castShadow = true;
    elbow.add(forearm);

    const hand = new THREE.Group();
    hand.position.set(0, -0.28, 0);
    elbow.add(hand);

    const handMesh = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), skinMat);
    handMesh.scale.set(0.85, 1.15, 0.72);
    hand.add(handMesh);

    return { shoulder, elbow, forearm, hand };
  }

  const rightArm = makeArm(-1);
  const leftArm = makeArm(1);

  const phoneProp = new THREE.Mesh(
    new THREE.BoxGeometry(0.075, 0.014, 0.14),
    new THREE.MeshStandardMaterial({
      color: 0x1a2634,
      emissive: new THREE.Color(0x7acbff),
      emissiveIntensity: 1.4,
      roughness: 0.2
    })
  );
  phoneProp.position.set(0, -0.02, 0.06);
  phoneProp.visible = false;
  leftArm.hand.add(phoneProp);

  const blackoutPhoneLight = new THREE.PointLight(0xaee0ff, 0, 8.5, 1.45);
  blackoutPhoneLight.castShadow = false;
  blackoutPhoneLight.position.set(0, 0.06, 0.08);
  phoneProp.add(blackoutPhoneLight);

  // Level 3 Flashlight (castShadow = false)
  let flashlight = null;
  let flashlightTarget = null;
  if (spec.hasFlashlight) {
    const torchGroup = new THREE.Group();
    if (spec.hasHandFan) {
      // Mount on chest strap so left hand can wave haat-pakha without clipping
      torchGroup.position.set(-0.14, 0.28, 0.17);
      torchGroup.rotation.x = Math.PI * 0.56;
      chest.add(torchGroup);
    } else {
      torchGroup.position.set(0, -0.02, 0.07);
      torchGroup.rotation.x = Math.PI * 1.05;
      leftArm.hand.add(torchGroup);
    }

    const torchBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.026, 0.22, 10),
      new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.4, metalness: 0.6 })
    );
    torchGroup.add(torchBody);

    const lens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.038, 0.02, 12),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.4, 1.8) })
    );
    lens.position.y = 0.115;
    torchGroup.add(lens);

    flashlight = new THREE.SpotLight(0xfff1c4, 24, 24, Math.PI / 5, 0.48, 1.35);
    flashlight.castShadow = false;
    flashlight.position.set(0, 0.14, 0);
    torchGroup.add(flashlight);

    flashlightTarget = new THREE.Object3D();
    flashlightTarget.position.set(0, 6.0, 0.2);
    torchGroup.add(flashlightTarget);
    flashlight.target = flashlightTarget;
  }

  // Level 3 Haat-pakha (colorful woven bamboo hand fan)
  let handFanPivot = null;
  if (spec.hasHandFan) {
    handFanPivot = new THREE.Group();
    handFanPivot.position.set(0, -0.02, 0.05);
    handFanPivot.rotation.set(Math.PI * 0.45, 0, 0);
    leftArm.hand.add(handFanPivot);

    const fanCanvas = document.createElement('canvas');
    fanCanvas.width = 128;
    fanCanvas.height = 128;
    const fg = fanCanvas.getContext('2d');
    fg.fillStyle = '#e8c476';
    fg.fillRect(0, 0, 128, 128);
    const colors = ['#d62828', '#2a9d8f', '#f4a261', '#264653', '#e9c46a'];
    for (let y = 0; y < 128; y += 16) {
      for (let x = 0; x < 128; x += 16) {
        fg.fillStyle = colors[((x + y) / 16) % colors.length];
        fg.beginPath();
        fg.moveTo(x + 8, y);
        fg.lineTo(x + 16, y + 8);
        fg.lineTo(x + 8, y + 16);
        fg.lineTo(x, y + 8);
        fg.closePath();
        fg.fill();
      }
    }
    fg.strokeStyle = '#9e2a2b';
    fg.lineWidth = 6;
    fg.strokeRect(4, 4, 120, 120);
    const fanTex = new THREE.CanvasTexture(fanCanvas);
    fanTex.colorSpace = THREE.SRGBColorSpace;

    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.016, 0.26, 8),
      new THREE.MeshStandardMaterial({ color: 0x7c5328, roughness: 0.78 })
    );
    handle.position.y = 0.1;
    handFanPivot.add(handle);

    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.30, 0.014),
      new THREE.MeshStandardMaterial({ map: fanTex, roughness: 0.72 })
    );
    blade.position.y = 0.29;
    blade.rotation.z = Math.PI * 0.25;
    blade.castShadow = true;
    handFanPivot.add(blade);
  }

  let uvNetMat = null;
  let racketGlow = null;
  const racketStrikeOrigin = new THREE.Object3D();

  if (!isAunty) {
    const racketGroup = new THREE.Group();
    racketGroup.position.set(0, -0.02, 0.05);
    racketGroup.rotation.x = Math.PI * 0.38;
    rightArm.hand.add(racketGroup);

    const racketHandle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.028, 0.36, 10),
      new THREE.MeshStandardMaterial({ color: 0x1b2429, roughness: 0.48 })
    );
    racketHandle.position.y = 0.14;
    racketGroup.add(racketHandle);

    const racketFrame = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.024, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0x194769, roughness: 0.35, metalness: 0.3 })
    );
    racketFrame.scale.set(0.86, 1.12, 1);
    racketFrame.position.y = 0.56;
    racketFrame.castShadow = true;
    racketGroup.add(racketFrame);

    uvNetMat = new THREE.MeshStandardMaterial({
      color: 0x45d6ff,
      emissive: new THREE.Color(0x2cc8ff),
      emissiveIntensity: 1.7,
      wireframe: true,
      transparent: true,
      opacity: 0.85
    });
    const racketNet = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), uvNetMat);
    racketNet.scale.set(0.86, 1.12, 1);
    racketNet.position.y = 0.56;
    racketGroup.add(racketNet);

    racketGlow = new THREE.PointLight(0x3ad2ff, 1.4, 3.2, 2);
    racketGlow.position.y = 0.56;
    racketGroup.add(racketGlow);

    racketStrikeOrigin.position.set(0, 0.56, 0);
    racketGroup.add(racketStrikeOrigin);
  } else {
    racketStrikeOrigin.position.set(0, -0.02, 0.05);
    rightArm.hand.add(racketStrikeOrigin);
  }

  function makeLeg(sideSign) {
    const hip = new THREE.Group();
    hip.position.set(sideSign * 0.13, -0.05, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.072, 0.42, 10), lowerGarmentMat);
    thigh.position.y = -0.21;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.30, 4, 10), skinMat);
    shin.position.y = -0.20;
    shin.castShadow = true;
    knee.add(shin);

    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, 0.24), sandalMat);
    foot.position.set(0, -0.43, 0.05);
    foot.castShadow = true;
    knee.add(foot);

    const sandalStrap = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.024, 0.035), trimMat);
    sandalStrap.position.set(0, -0.405, 0.105);
    knee.add(sandalStrap);

    return { hip, knee, shin, foot };
  }

  const rightLeg = makeLeg(-1);
  const leftLeg = makeLeg(1);

  const hitzoneMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitzoneGeo = new THREE.SphereGeometry(0.32, 8, 6);
  const skinZones = [
    { bone: leftArm.elbow, localOffset: new THREE.Vector3(0, -0.14, 0), latchOffset: new THREE.Vector3(0.18, -0.14, 0.11), radius: 0.36, label: 'left forearm' },
    { bone: rightArm.elbow, localOffset: new THREE.Vector3(0, -0.14, 0), latchOffset: new THREE.Vector3(-0.18, -0.14, 0.11), radius: 0.36, label: 'right forearm' },
    { bone: leftArm.hand, localOffset: new THREE.Vector3(0, 0, 0), latchOffset: new THREE.Vector3(0.16, -0.01, 0.12), radius: 0.34, label: 'left hand' },
    { bone: rightArm.hand, localOffset: new THREE.Vector3(0, 0, 0), latchOffset: new THREE.Vector3(-0.16, -0.01, 0.12), radius: 0.34, label: 'right hand' },
    { bone: neck, localOffset: new THREE.Vector3(0, 0.07, 0.03), latchOffset: new THREE.Vector3(0, 0.07, 0.22), radius: 0.34, label: 'neck' },
    { bone: leftLeg.knee, localOffset: new THREE.Vector3(0, -0.20, 0), latchOffset: new THREE.Vector3(0.18, -0.20, 0.14), radius: 0.40, label: 'left lower leg' },
    { bone: rightLeg.knee, localOffset: new THREE.Vector3(0, -0.20, 0), latchOffset: new THREE.Vector3(-0.18, -0.20, 0.14), radius: 0.40, label: 'right lower leg' }
  ];

  for (const z of skinZones) {
    const colliderSphere = new THREE.Mesh(hitzoneGeo, hitzoneMat);
    colliderSphere.position.copy(z.localOffset);
    colliderSphere.visible = false;
    colliderSphere.layers.set(1);
    z.bone.add(colliderSphere);
  }

  // Crackling electric sparks
  const sparkCount = 24;
  const sparkGeo = new THREE.BoxGeometry(0.03, 0.18, 0.03);
  const sparkMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.8, 2.8, 3.8) });
  const sparks = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
  sparks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  sparks.frustumCulled = false;
  scene.add(sparks);

  const sparkState = Array.from({ length: sparkCount }, () => ({
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    life: 0,
    maxLife: 0.2
  }));
  const dummy = new THREE.Object3D();
  dummy.position.set(0, -50, 0);
  dummy.scale.setScalar(0.001);
  dummy.updateMatrix();
  for (let i = 0; i < sparkCount; i++) {
    sparks.setMatrixAt(i, dummy.matrix);
  }
  sparks.instanceMatrix.needsUpdate = true;
  sparks.computeBoundingSphere();
  sparks.userData.excludeFromAO = true;

  function spawnRacketSparks(originWorld, count = 14) {
    if (isAunty) return;
    let spawned = 0;
    for (const sp of sparkState) {
      if (sp.life <= 0) {
        sp.pos.copy(originWorld).add(
          new THREE.Vector3((Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.35)
        );
        sp.vel.set((Math.random() - 0.5) * 5.2, (Math.random() - 0.2) * 4.5, (Math.random() - 0.5) * 5.2);
        sp.maxLife = 0.14 + Math.random() * 0.14;
        sp.life = sp.maxLife;
        spawned++;
        if (spawned >= count) break;
      }
    }
  }

  function updateSparks(dt) {
    for (let i = 0; i < sparkCount; i++) {
      const sp = sparkState[i];
      if (sp.life > 0) {
        sp.life -= dt;
        sp.pos.addScaledVector(sp.vel, dt);
        const s = Math.max(0.01, sp.life / sp.maxLife);
        dummy.position.copy(sp.pos);
        dummy.rotation.set(i * 1.1 + sp.life * 22, i * 0.7, sp.life * 18);
        dummy.scale.set(s, s * (0.7 + Math.random() * 0.9), s);
      } else {
        dummy.position.set(0, -50, 0);
        dummy.scale.setScalar(0.001);
      }
      dummy.updateMatrix();
      sparks.setMatrixAt(i, dummy.matrix);
    }
    sparks.instanceMatrix.needsUpdate = true;
  }

  const patrolWaypoints = isAunty
    ? [
        new THREE.Vector3(-8.5, 0, 5.5),
        new THREE.Vector3(-12.0, 0, 9.5),
        new THREE.Vector3(3.5, 0, 1.5),
        new THREE.Vector3(8.0, 0, 11.0),
        new THREE.Vector3(-4.0, 0, 10.5)
      ]
    : [
        new THREE.Vector3(3.5, 0, -3),
        new THREE.Vector3(-8.5, 0, 5.5),
        new THREE.Vector3(9.5, 0, 6.0),
        new THREE.Vector3(10.5, 0, -4.5),
        new THREE.Vector3(-5.0, 0, -5.5)
      ];
  const indoorPatrolWaypoints = [
    new THREE.Vector3(2.4, 0, -2.4),
    new THREE.Vector3(-3.8, 0, 3.0),
    new THREE.Vector3(3.8, 0, 3.6),
    new THREE.Vector3(4.6, 0, -3.4),
    new THREE.Vector3(-4.5, 0, -3.2)
  ];
  const lakePatrolWaypoints = [
    new THREE.Vector3(4.5, 0, -1.2),
    new THREE.Vector3(-6.5, 0, -1.0),
    new THREE.Vector3(-17.5, 0, 0.2),
    new THREE.Vector3(-2.5, 0, 0.8),
    new THREE.Vector3(11.0, 0, -0.4)
  ];
  const tongPatrolWaypoints = [
    new THREE.Vector3(4.2, 0, -0.4),
    new THREE.Vector3(-5.0, 0, -0.6),
    new THREE.Vector3(-6.0, 0, 4.6),
    new THREE.Vector3(1.8, 0, 3.6),
    new THREE.Vector3(5.6, 0, -4.8)
  ];
  const wardPatrolWaypoints = isAunty
    ? [
        new THREE.Vector3(-3.2, 0, 3.2),
        new THREE.Vector3(2.8, 0, -1.8),
        new THREE.Vector3(-3.6, 0, -5.2),
        new THREE.Vector3(3.4, 0, 4.8),
        new THREE.Vector3(-1.2, 0, 0.2)
      ]
    : [
        new THREE.Vector3(2.8, 0, -2.6),
        new THREE.Vector3(-3.5, 0, 3.6),
        new THREE.Vector3(3.6, 0, 5.2),
        new THREE.Vector3(0.2, 0, -5.8),
        new THREE.Vector3(-3.8, 0, -2.5)
      ];

  const ai = {
    role,
    name,
    isAunty,
    isPedestrian: false,
    bloodGroup: spec.bloodGroup || BLOOD_GROUPS[Math.floor(Math.random() * BLOOD_GROUPS.length)],
    state: spec.sleeping ? UNCLE_STATES.SLEEPING : UNCLE_STATES.PATROL,
    stateTimer: 0,
    wakeTimer: 0,
    yaw: Math.PI,
    waypointIdx: 0,
    investigatePos: new THREE.Vector3(spec.startX ?? 4, 0, spec.startZ ?? -3),
    targetSpot: null,
    nextCheckCooldown: spec.checkCooldown ?? 24,
    nextDistractCooldown: 4.5 + Math.random() * 4.5,
    distractMode: 'phone',
    walkPhase: 0,
    isMoving: false,
    swatDidHit: false,
    p2CleanTimer: 0,
    speedMultiplier: 1.0,
    speechText: '',
    speechTimer: 0,
    stuckTimer: 0
  };

  root.position.set(spec.startX ?? 4, 0, spec.startZ ?? -3);
  root.rotation.y = ai.yaw;
  if (spec.sleeping) {
    hips.position.set(0, 0.78, 0);
    hips.rotation.x = -Math.PI / 2;
    contactShadow.visible = false;
  }

  const tmpVec = new THREE.Vector3();
  const racketWorld = new THREE.Vector3();
  const dirVec = new THREE.Vector3();
  const facingVec = new THREE.Vector3();
  const toPlayerVec = new THREE.Vector3();
  const lungiPhase = Math.random() * Math.PI * 2;
  const lungiNormalTick = { value: -1 };
  let lastElapsed = 0;
  let windStrength = 0;
  let powerOutActive = false;

  function say(text, duration = 2.6) {
    ai.speechText = text;
    ai.speechTimer = duration;
  }

  function getHeadWorldPos(outVec) {
    root.updateMatrixWorld(true);
    outVec.set(0, 0.06, 0);
    return head.localToWorld(outVec);
  }

  function triggerEarTroll() {
    ai.state = UNCLE_STATES.STUNNED_SLAP;
    ai.stateTimer = 3.0;
    ai.wakeTimer = Math.max(ai.wakeTimer, 14.0);
    ai.swatDidHit = true;
    say(spec.sleeping ? 'আহ! ঘুমের মধ্যেও মশা!' : 'আহ! নিজের গালেই থাপ্পড় মারলাম!', 3.0);
  }

  function reactToWrongBite(sourcePos) {
    ai.state = UNCLE_STATES.WRONG_BITE_SWAT;
    ai.stateTimer = 0.8;
    ai.swatDidHit = true;
    ai.yaw = Math.atan2(sourcePos.x - root.position.x, sourcePos.z - root.position.z);
    root.rotation.y = ai.yaw;
    say('আরে! মশা কামড়ালো!', 1.8);
  }

  function getNearestSkinZone(mosquitoPos) {
    root.updateMatrixWorld(true);
    let bestZone = null;
    const bestPos = new THREE.Vector3();
    let bestDist = Infinity;

    for (const z of skinZones) {
      tmpVec.copy(z.localOffset);
      z.bone.localToWorld(tmpVec);
      const d = tmpVec.distanceTo(mosquitoPos);
      if (d < bestDist) {
        bestDist = d;
        bestZone = z;
        bestPos.copy(tmpVec);
      }
    }
    return { zone: bestZone, worldPos: bestPos, distance: bestDist };
  }

  function alertSound(sourcePos, force = false) {
    if (
      ai.state === UNCLE_STATES.STUNNED_SLAP ||
      ai.state === UNCLE_STATES.WINDUP_SWAT ||
      ai.state === UNCLE_STATES.SWAT_STRIKE ||
      ai.state === UNCLE_STATES.RECOVERY
    ) {
      return;
    }
    if (ai.state === UNCLE_STATES.SLEEPING && !force) {
      return;
    }
    ai.investigatePos.set(sourcePos.x, 0, sourcePos.z);
    if (ai.state === UNCLE_STATES.SLEEPING && force) {
      ai.state = UNCLE_STATES.INVESTIGATE_SOUND;
      ai.stateTimer = 5.0;
      ai.wakeTimer = 14.0;
      say('অ্যাঁ?! কানের কাছে ভোঁ ভোঁ করে কে?!', 2.4);
      return;
    }
    if (ai.state === UNCLE_STATES.PATROL || (force && ai.state === UNCLE_STATES.DISTRACTED_IDLE)) {
      ai.state = UNCLE_STATES.INVESTIGATE_SOUND;
      ai.stateTimer = 4.0;
      if (ai.speechTimer <= 0) {
        say(Math.random() < 0.5 ? 'এই মশা কইত্তে আইলো!' : 'তুমি র‍্যাকেটটা কই রাখছো?!', 2.2);
      }
    }
  }

  function getHandFanPush(mosquitoPos, outVec) {
    outVec.set(0, 0, 0);
    if (
      !spec.hasHandFan ||
      ai.state === UNCLE_STATES.STUNNED_SLAP ||
      ai.state === UNCLE_STATES.SLEEPING ||
      ai.state === UNCLE_STATES.SWAT_STRIKE
    ) {
      return false;
    }
    if (mosquitoPos.y > 3.5) return false;
    const dx = mosquitoPos.x - root.position.x;
    const dz = mosquitoPos.z - root.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.15 || dist > 3.9) return false;
    const falloff = 1 - dist / 3.9;
    const pulse = 0.65 + 0.35 * Math.sin(lastElapsed * 8.0);
    const pushMag = falloff * 3.6 * pulse;
    outVec.set((dx / dist) * pushMag, Math.sin(lastElapsed * 6.5) * 0.35 * falloff, (dz / dist) * pushMag);
    return true;
  }

  function moveTowards(targetX, targetZ, speed, dt, env) {
    const dx = targetX - root.position.x;
    const dz = targetZ - root.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.18) {
      ai.isMoving = false;
      ai.stuckTimer = 0;
      root.position.y = env.getGroundHeight?.(root.position.x, root.position.z) ?? 0;
      return dist;
    }
    const desiredYaw = Math.atan2(dx, dz);
    ai.yaw += angleDiff(ai.yaw, desiredYaw) * Math.min(1, dt * 6.5);
    root.rotation.y = ai.yaw;

    const prevX = root.position.x;
    const prevZ = root.position.z;
    const step = Math.min(dist, speed * ai.speedMultiplier * dt);
    const dirX = dx / dist;
    const dirZ = dz / dist;
    root.position.x += dirX * step;
    root.position.z += dirZ * step;
    env.resolveBoundsAndObstacles(root.position, 0.55);
    env.clampHumanWalkable?.(root.position);

    const moved = Math.hypot(root.position.x - prevX, root.position.z - prevZ);
    if (step > 0.002 && moved < step * 0.25) {
      ai.stuckTimer += dt;
      // Nudge tangentially around obstacles so AI walks smoothly past walls/props
      root.position.x += -dirZ * step * 0.85;
      root.position.z += dirX * step * 0.85;
      env.resolveBoundsAndObstacles(root.position, 0.55);
      env.clampHumanWalkable?.(root.position);
      if (ai.stuckTimer > 0.7 && ai.state === UNCLE_STATES.PATROL) {
        ai.stuckTimer = 0;
        ai.waypointIdx = (ai.waypointIdx + 1) % patrolWaypoints.length;
      }
    } else {
      ai.stuckTimer = 0;
    }

    root.position.y = env.getGroundHeight?.(root.position.x, root.position.z) ?? 0;
    ai.isMoving = true;
    return dist;
  }

  function animateRig(dt, elapsed, bendAmount = 0) {
    lastElapsed = elapsed;
    const isSleeping = ai.state === UNCLE_STATES.SLEEPING;
    contactShadow.visible = !isSleeping;
    hips.position.y = lerp(hips.position.y, isSleeping ? 0.78 : 0.94, Math.min(1, dt * 8));
    hips.rotation.x = lerp(hips.rotation.x, isSleeping ? -Math.PI / 2 : 0, Math.min(1, dt * 8));
    if (spec.sleeping && !isSleeping && ai.wakeTimer > 13.2 && root.position.x < -0.9) {
      root.position.x = lerp(root.position.x, -0.8, Math.min(1, dt * 7));
    }

    if (ai.isMoving && !isSleeping) {
      ai.walkPhase += dt * 7.2 * ai.speedMultiplier;
    } else {
      ai.walkPhase = lerp(ai.walkPhase, Math.round(ai.walkPhase / Math.PI) * Math.PI, Math.min(1, dt * 6));
    }

    if (lungiCloth) {
      animatePleatedCloth(
        lungiCloth.geometry,
        lungiCloth.basePositions,
        elapsed,
        windStrength,
        lungiPhase,
        ai.walkPhase,
        lungiNormalTick
      );
    }

    const swing = ai.isMoving && !isSleeping ? Math.sin(ai.walkPhase) * 0.5 : 0;
    leftLeg.hip.rotation.x = isSleeping ? 0.04 : swing;
    rightLeg.hip.rotation.x = isSleeping ? -0.04 : -swing;
    leftLeg.knee.rotation.x = ai.isMoving && !isSleeping ? Math.max(0, -Math.cos(ai.walkPhase) * 0.42) : 0;
    rightLeg.knee.rotation.x = ai.isMoving && !isSleeping ? Math.max(0, Math.cos(ai.walkPhase) * 0.42) : 0;

    const sleepBreath = isSleeping ? Math.sin(elapsed * 1.9) * 0.05 : 0;
    torso.rotation.x = lerp(torso.rotation.x, isSleeping ? sleepBreath : bendAmount * 0.65, Math.min(1, dt * 7));

    let lShoulderX = -swing * 0.65 - bendAmount * 0.55;
    let lShoulderZ = 0;
    let lElbowX = -0.28;
    let headPitch = 0;
    let headYaw = 0;
    let headRoll = 0;

    const phoneForBlackout =
      powerOutActive &&
      !isSleeping &&
      ai.state !== UNCLE_STATES.STUNNED_SLAP &&
      ai.state !== UNCLE_STATES.WRONG_BITE_SWAT &&
      !spec.hasFlashlight;
    const showPhone =
      phoneForBlackout || (ai.state === UNCLE_STATES.DISTRACTED_IDLE && ai.distractMode === 'phone' && !spec.hasFlashlight);
    phoneProp.visible = showPhone;
    blackoutPhoneLight.intensity = phoneForBlackout ? 6.5 : showPhone ? 1.6 : 0;

    if (isSleeping) {
      lShoulderX = -0.15;
      lShoulderZ = 0.22;
      lElbowX = -0.35;
      headYaw = 0.22 + Math.sin(elapsed * 1.1) * 0.08;
    } else if (ai.state === UNCLE_STATES.WRONG_BITE_SWAT) {
      const wave = Math.sin(elapsed * 17 + lungiPhase);
      lShoulderX = -1.55 + wave * 0.38;
      lShoulderZ = -0.22 + wave * 0.18;
      lElbowX = -1.08 + Math.cos(elapsed * 17 + lungiPhase) * 0.25;
      headYaw = wave * 0.12;
    } else if (ai.state === UNCLE_STATES.STUNNED_SLAP) {
      // Hilarious self-slap pose: left hand smacks own cheek and shakes head in shock!
      const t = 3.0 - ai.stateTimer;
      const smackPhase = Math.min(1, t / 0.25);
      lShoulderX = lerp(-0.2, -1.65, smackPhase);
      lShoulderZ = lerp(0, -0.55, smackPhase);
      lElbowX = lerp(-0.3, -1.55, smackPhase);
      headRoll = Math.sin(elapsed * 20) * 0.22;
      headYaw = -0.32 + Math.sin(elapsed * 14) * 0.16;
    } else if (spec.hasHandFan) {
      // Wave colorful bamboo haat-pakha hand fan continuously in warm room
      const wave = Math.sin(elapsed * 8.0);
      lShoulderX = -1.05 + wave * 0.22;
      lShoulderZ = 0.18 + Math.cos(elapsed * 8.0) * 0.12;
      lElbowX = -0.72 + wave * 0.36;
      if (handFanPivot) handFanPivot.rotation.y = wave * 0.65;
    } else if (spec.hasFlashlight) {
      lShoulderX = -1.28;
      lElbowX = -0.22;
    } else if (phoneForBlackout) {
      lShoulderX = -1.06;
      lShoulderZ = 0.08;
      lElbowX = -0.38;
      headYaw = Math.sin(elapsed * 1.3) * 0.38;
    } else if (ai.state === UNCLE_STATES.DISTRACTED_IDLE) {
      if (ai.distractMode === 'phone') {
        lShoulderX = -0.82;
        lElbowX = -0.95;
        headPitch = 0.45;
      } else {
        headPitch = -0.35;
        headYaw = Math.sin(elapsed * 0.8) * 0.3;
      }
    } else if (ai.state === UNCLE_STATES.PATROL || ai.state === UNCLE_STATES.INVESTIGATE_SOUND) {
      headYaw = Math.sin(elapsed * 1.4) * 0.45;
    }

    leftArm.shoulder.rotation.x = lerp(leftArm.shoulder.rotation.x, lShoulderX, Math.min(1, dt * 12));
    leftArm.shoulder.rotation.z = lerp(leftArm.shoulder.rotation.z, lShoulderZ, Math.min(1, dt * 12));
    leftArm.elbow.rotation.x = lerp(leftArm.elbow.rotation.x, lElbowX, Math.min(1, dt * 12));
    head.rotation.x = lerp(head.rotation.x, headPitch, Math.min(1, dt * 7));
    head.rotation.y = lerp(head.rotation.y, headYaw, Math.min(1, dt * 6));
    head.rotation.z = lerp(head.rotation.z, headRoll, Math.min(1, dt * 10));

    let rShoulderX = isSleeping ? -0.18 : -swing * 0.45 - 0.15;
    let rShoulderZ = isSleeping ? -0.22 : 0.08;
    let rElbowX = isSleeping ? -0.32 : -0.52;
    let uvTarget = isSleeping ? 0.5 : 1.7;

    if (isSleeping) {
      uvTarget = 0.45;
    } else if (ai.state === UNCLE_STATES.STUNNED_SLAP) {
      rShoulderX = 0.25;
      rShoulderZ = 0.35;
      rElbowX = -0.2;
      uvTarget = 0.8;
    } else if (ai.state === UNCLE_STATES.CHECK_WATER_POT && bendAmount > 0.2) {
      rShoulderX = -0.65;
      rShoulderZ = 0.22;
      rElbowX = -0.35;
    } else if (ai.state === UNCLE_STATES.WINDUP_SWAT) {
      const windupTotal = Math.max(0.2, spec.windupDuration ?? 1.2);
      const progress = 1 - Math.max(0, ai.stateTimer / windupTotal);
      rShoulderX = lerp(0.4, 2.15, Math.min(1, progress * 1.6));
      rShoulderZ = -0.45;
      rElbowX = -0.75;
      uvTarget = lerp(2.0, 4.6, progress);
    } else if (ai.state === UNCLE_STATES.SWAT_STRIKE) {
      const p = 1 - Math.max(0, ai.stateTimer / 0.24);
      rShoulderX = lerp(2.15, 5.05, p);
      rShoulderZ = lerp(-0.45, 0.32, p);
      rElbowX = lerp(-0.75, -0.15, p);
      uvTarget = 5.0;
    } else if (ai.state === UNCLE_STATES.RECOVERY) {
      rShoulderX = -0.85;
      rShoulderZ = 0.22;
      rElbowX = -0.25;
      uvTarget = 1.8;
    } else if (ai.state === UNCLE_STATES.WRONG_BITE_SWAT) {
      rShoulderX = -1.25 + Math.sin(elapsed * 17 + lungiPhase) * 0.3;
      rShoulderZ = 0.25;
      rElbowX = -1.0;
      uvTarget = 0.75;
    }

    if (ai.state === UNCLE_STATES.SWAT_STRIKE) {
      rightArm.shoulder.rotation.x = lerp(rightArm.shoulder.rotation.x, rShoulderX, Math.min(1, dt * 24));
    } else {
      rightArm.shoulder.rotation.x += angleDiff(rightArm.shoulder.rotation.x, rShoulderX) * Math.min(1, dt * 16);
    }
    rightArm.shoulder.rotation.z = lerp(rightArm.shoulder.rotation.z, rShoulderZ, Math.min(1, dt * 16));
    rightArm.elbow.rotation.x = lerp(rightArm.elbow.rotation.x, rElbowX, Math.min(1, dt * 18));

    if (uvNetMat && racketGlow) {
      uvNetMat.emissiveIntensity = lerp(uvNetMat.emissiveIntensity, uvTarget, Math.min(1, dt * 14));
      racketGlow.intensity = uvNetMat.emissiveIntensity * 0.9;
    }
  }

  function trySwatHit(mosquitoPos, playerInvuln, onHit) {
    if (ai.swatDidHit || playerInvuln > 0) return;
    racketStrikeOrigin.getWorldPosition(racketWorld);
    const racketDist = racketWorld.distanceTo(mosquitoPos);
    const bodyDist = mosquitoPos.distanceTo(tmpVec.set(root.position.x, 1.2 * root.scale.y, root.position.z));

    const rHit = spec.racketHitRadius ?? 0.95;
    const bHit = spec.bodyHitRadius ?? 1.3;
    if (racketDist < rHit || bodyDist < bHit) {
      ai.swatDidHit = true;
      dirVec.subVectors(mosquitoPos, root.position);
      dirVec.y = 0.42;
      if (dirVec.lengthSq() < 0.001) dirVec.set(0, 0.42, 1);
      dirVec.normalize();
      onHit(dirVec);
    }
  }

  function updateAI(dt, elapsed, mosquitoPos, mosquitoSpeed, playerInvuln, isBiting, env, callbacks, alertRadiusMult = 1.0) {
    windStrength = env.getWindStrength?.() ?? 0;
    powerOutActive = Boolean(env.isPowerOut);
    const powerSpeedMult = powerOutActive ? 0.85 : 1.0;
    ai.isMoving = false;
    ai.nextCheckCooldown -= dt;
    ai.nextDistractCooldown -= dt;
    if (ai.wakeTimer > 0) ai.wakeTimer = Math.max(0, ai.wakeTimer - dt);
    if (ai.speechTimer > 0) ai.speechTimer = Math.max(0, ai.speechTimer - dt);

    const humanCenter = tmpVec.set(root.position.x, (ai.state === UNCLE_STATES.SLEEPING ? 0.85 : 1.2) * root.scale.y, root.position.z);
    const distToMosquito = humanCenter.distanceTo(mosquitoPos);

    facingVec.set(Math.sin(ai.yaw), 0, Math.cos(ai.yaw));
    toPlayerVec.set(mosquitoPos.x - root.position.x, 0, mosquitoPos.z - root.position.z);
    const horizDist = toPlayerVec.length();
    const inFrontDot = horizDist > 0.01 ? facingVec.dot(toPlayerVec.divideScalar(horizDist)) : 1;

    const insideNetCover = Boolean(env.isInsideMosquitoNet?.(mosquitoPos));
    const isDistracted = ai.state === UNCLE_STATES.DISTRACTED_IDLE;
    const baseAlertR = (spec.alertRadius ?? 4.5) * alertRadiusMult * (insideNetCover ? 0.32 : 1.0);
    const effectiveAlertR = isDistracted ? baseAlertR * 0.55 : baseAlertR;
    const effectiveConeCos = isDistracted ? 0.65 : (spec.awarenessConeCos ?? 0.15);

    const loudBuzz = mosquitoSpeed > 8.5;
    if (ai.state === UNCLE_STATES.SLEEPING) {
      if (!isBiting && loudBuzz && distToMosquito < 0.72) {
        alertSound(mosquitoPos, true);
      }
      animateRig(dt, elapsed, 0);
      updateSparks(dt);
      return;
    }

    const canNotice =
      ai.state !== UNCLE_STATES.STUNNED_SLAP &&
      !isBiting &&
      mosquitoPos.y < 4.2 &&
      distToMosquito < effectiveAlertR * (loudBuzz ? 1.35 : 1.0) &&
      (inFrontDot >= effectiveConeCos || distToMosquito < 1.5);

    if (canNotice) {
      alertSound(mosquitoPos, !isDistracted);
    }

    const swatRange = spec.swatRange ?? 2.6;
    const canStartSwat =
      !isBiting &&
      playerInvuln <= 0 &&
      (ai.state === UNCLE_STATES.PATROL ||
        ai.state === UNCLE_STATES.INVESTIGATE_SOUND ||
        ai.state === UNCLE_STATES.CHECK_WATER_POT);

    if (canStartSwat && distToMosquito < swatRange && mosquitoPos.y < 3.4 && (!insideNetCover || distToMosquito < 1.35)) {
      ai.state = UNCLE_STATES.WINDUP_SWAT;
      ai.stateTimer = spec.windupDuration ?? 1.2;
      ai.swatDidHit = false;
      say('আজকে তোর খবর আছে!', 1.8);
      callbacks.onCharge?.(ai.name, isAunty);
    }

    if (
      ai.state === UNCLE_STATES.PATROL &&
      ai.nextDistractCooldown <= 0 &&
      Math.random() < (spec.distractChance ?? 0.25)
    ) {
      ai.state = UNCLE_STATES.DISTRACTED_IDLE;
      ai.stateTimer = 3.5 + Math.random() * 2.0;
      ai.distractMode = Math.random() < 0.6 ? 'phone' : 'sky';
      ai.nextDistractCooldown = 9 + Math.random() * 6;
    } else if (ai.nextDistractCooldown <= 0) {
      ai.nextDistractCooldown = 6 + Math.random() * 5;
    }

    if (
      (ai.state === UNCLE_STATES.PATROL || ai.state === UNCLE_STATES.DISTRACTED_IDLE) &&
      ai.nextCheckCooldown <= 0
    ) {
      const activeSpots = env.spots.filter((s) => s.active && !s.eggsLaid);
      if (activeSpots.length > 0) {
        ai.targetSpot = activeSpots[Math.floor(Math.random() * activeSpots.length)];
        ai.state = UNCLE_STATES.CHECK_WATER_POT;
        ai.stateTimer = 3.2;
        say('আবার পানি জমছে, ডেঙ্গু হবে তো!', 2.6);
        callbacks.onToast?.(`${ai.name} is checking a water container!`);
      }
      ai.nextCheckCooldown = spec.checkCooldown ?? 22;
    }

    let bendAmount = 0;

    switch (ai.state) {
      case UNCLE_STATES.STUNNED_SLAP: {
        ai.stateTimer -= dt;
        if (ai.stateTimer <= 0) {
          ai.state = UNCLE_STATES.PATROL;
        }
        break;
      }

      case UNCLE_STATES.WRONG_BITE_SWAT: {
        ai.stateTimer -= dt;
        if (ai.stateTimer <= 0) ai.state = UNCLE_STATES.PATROL;
        break;
      }

      case UNCLE_STATES.PATROL: {
        if (spec.sleeping && ai.wakeTimer <= 0) {
          const bedX = spec.startX ?? -2.5;
          const bedZ = spec.startZ ?? -1.8;
          const dBed = moveTowards(bedX, bedZ, (spec.walkSpeed ?? 1.6) * 0.9 * powerSpeedMult, dt, env);
          if (dBed < 0.35) {
            ai.state = UNCLE_STATES.SLEEPING;
            ai.isMoving = false;
            ai.yaw = Math.PI;
            root.rotation.y = ai.yaw;
            say('Zzz... মশারির ভেতর আরাম...', 2.4);
          }
          break;
        }
        const b = env.bounds || { minX: -30.5, maxX: 30.5, minZ: -24.65, maxZ: 24.65 };
        const isLakeTheme = env.theme === 'dhanmondi_lake';
        const isTongTheme = env.theme === 'tong_adda';
        const isWardTheme = env.theme === 'hospital_ward';
        const activeWaypoints = isWardTheme
          ? wardPatrolWaypoints
          : isTongTheme
            ? tongPatrolWaypoints
            : b.isIndoor
              ? indoorPatrolWaypoints
              : isLakeTheme
                ? lakePatrolWaypoints
                : patrolWaypoints;
        const wp = activeWaypoints[ai.waypointIdx % activeWaypoints.length];
        const patrolScaleX = b.isIndoor || isLakeTheme || isWardTheme || isTongTheme ? 1 : (b.maxX - b.minX) / 42;
        const patrolScaleZ = b.isIndoor || isLakeTheme || isWardTheme || isTongTheme ? 1 : (b.maxZ - b.minZ) / 34;
        const tx = Math.max(b.minX + 1.5, Math.min(b.maxX - 1.5, wp.x * patrolScaleX));
        const tz = Math.max(b.minZ + 1.5, Math.min(b.maxZ - 1.5, wp.z * patrolScaleZ));
        const d = moveTowards(tx, tz, (spec.walkSpeed ?? 1.5) * powerSpeedMult, dt, env);
        if (d < 0.65) {
          ai.waypointIdx = (ai.waypointIdx + 1) % activeWaypoints.length;
        }
        break;
      }

      case UNCLE_STATES.DISTRACTED_IDLE: {
        ai.stateTimer -= dt;
        if (ai.stateTimer <= 0) ai.state = UNCLE_STATES.PATROL;
        break;
      }

      case UNCLE_STATES.INVESTIGATE_SOUND: {
        ai.stateTimer -= dt;
        const d = moveTowards(ai.investigatePos.x, ai.investigatePos.z, (spec.investigateSpeed ?? 2.2) * powerSpeedMult, dt, env);
        if (d < 0.9 || ai.stateTimer <= 0) ai.state = UNCLE_STATES.PATROL;
        break;
      }

      case UNCLE_STATES.CHECK_WATER_POT: {
        if (!ai.targetSpot || !ai.targetSpot.active) {
          ai.targetSpot = null;
          ai.state = UNCLE_STATES.PATROL;
          break;
        }
        const d = moveTowards(ai.targetSpot.x, ai.targetSpot.z, (spec.walkSpeed ?? 1.5) * 1.25 * powerSpeedMult, dt, env);
        if (d < 1.35) {
          ai.isMoving = false;
          bendAmount = 1;
          ai.stateTimer -= dt;
          if (ai.stateTimer <= 0) {
            const spotToEmpty = ai.targetSpot;
            ai.targetSpot = null;
            ai.state = UNCLE_STATES.PATROL;
            callbacks.onSpotEmptied?.(ai.name, spotToEmpty);
          }
        }
        break;
      }

      case UNCLE_STATES.WINDUP_SWAT: {
        const dx = mosquitoPos.x - root.position.x;
        const dz = mosquitoPos.z - root.position.z;
        const targetYaw = Math.atan2(dx, dz);
        ai.yaw += angleDiff(ai.yaw, targetYaw) * Math.min(1, dt * 8.5);
        root.rotation.y = ai.yaw;

        ai.stateTimer -= dt;
        if (ai.stateTimer <= 0) {
          ai.state = UNCLE_STATES.SWAT_STRIKE;
          ai.stateTimer = 0.24;
          racketStrikeOrigin.getWorldPosition(racketWorld);
          spawnRacketSparks(racketWorld, 16);
          if (!isAunty) callbacks.onZap?.();
          else callbacks.onSlapSwing?.();
        }
        break;
      }

      case UNCLE_STATES.SWAT_STRIKE: {
        ai.stateTimer -= dt;
        racketStrikeOrigin.getWorldPosition(racketWorld);
        if (!isAunty && Math.random() < 0.6) spawnRacketSparks(racketWorld, 4);
        trySwatHit(mosquitoPos, playerInvuln, (knockVec) => {
          callbacks.onHitMosquito?.(knockVec, isAunty ? 18 : 25, ai.name, !isAunty);
        });
        if (ai.stateTimer <= 0) {
          if (!ai.swatDidHit) {
            callbacks.onSwatMiss?.(racketWorld.clone(), ai.name);
          }
          ai.state = UNCLE_STATES.RECOVERY;
          ai.stateTimer = 0.85;
        }
        break;
      }

      case UNCLE_STATES.RECOVERY: {
        ai.stateTimer -= dt;
        if (ai.stateTimer <= 0) ai.state = UNCLE_STATES.PATROL;
        break;
      }
    }

    animateRig(dt, elapsed, bendAmount);
    updateSparks(dt);
  }

  function updatePlayer2(dt, elapsed, keys, mosquitoPos, playerInvuln, env, callbacks) {
    windStrength = env.getWindStrength?.() ?? 0;
    ai.isMoving = false;
    let bendAmount = 0;
    if (ai.speechTimer > 0) ai.speechTimer = Math.max(0, ai.speechTimer - dt);

    if (ai.state === UNCLE_STATES.STUNNED_SLAP) {
      ai.stateTimer -= dt;
      if (ai.stateTimer <= 0) ai.state = UNCLE_STATES.PATROL;
      animateRig(dt, elapsed, 0);
      updateSparks(dt);
      return;
    }

    if (ai.state === UNCLE_STATES.WRONG_BITE_SWAT) {
      ai.stateTimer -= dt;
      if (ai.stateTimer <= 0) ai.state = UNCLE_STATES.PATROL;
      animateRig(dt, elapsed, 0);
      updateSparks(dt);
      return;
    }

    const turnInput = (keys['ArrowLeft'] ? 1 : 0) - (keys['ArrowRight'] ? 1 : 0);
    ai.yaw += turnInput * dt * 2.6;
    root.rotation.y = ai.yaw;

    const moveInput = (keys['ArrowUp'] ? 1 : 0) - (keys['ArrowDown'] ? 1 : 0);
    if (moveInput !== 0 && ai.state !== UNCLE_STATES.SWAT_STRIKE) {
      const speed = 4.6;
      root.position.x += Math.sin(ai.yaw) * moveInput * speed * dt;
      root.position.z += Math.cos(ai.yaw) * moveInput * speed * dt;
      env.resolveBoundsAndObstacles(root.position, 0.55);
      env.clampHumanWalkable?.(root.position);
      ai.isMoving = true;
    }
    root.position.y = env.getGroundHeight?.(root.position.x, root.position.z) ?? 0;

    const wantsSwat = keys['Enter'] || keys['ShiftRight'];
    if (wantsSwat && (ai.state === UNCLE_STATES.PATROL || ai.state === UNCLE_STATES.CHECK_WATER_POT)) {
      ai.state = UNCLE_STATES.WINDUP_SWAT;
      ai.stateTimer = 0.22;
      ai.swatDidHit = false;
    }

    const wantsClean = keys['ControlRight'] || keys['KeyO'];
    if (wantsClean && ai.state === UNCLE_STATES.PATROL) {
      const nearSpot = env.spots.find(
        (s) => s.active && Math.hypot(s.x - root.position.x, s.z - root.position.z) < 1.85
      );
      if (nearSpot) {
        bendAmount = 1;
        ai.p2CleanTimer += dt;
        if (ai.p2CleanTimer >= 1.8) {
          ai.p2CleanTimer = 0;
          callbacks.onSpotEmptied?.('Player 2', nearSpot);
        }
      } else {
        ai.p2CleanTimer = Math.max(0, ai.p2CleanTimer - dt);
      }
    } else {
      ai.p2CleanTimer = Math.max(0, ai.p2CleanTimer - dt);
    }

    if (ai.state === UNCLE_STATES.WINDUP_SWAT) {
      ai.stateTimer -= dt;
      if (ai.stateTimer <= 0) {
        ai.state = UNCLE_STATES.SWAT_STRIKE;
        ai.stateTimer = 0.24;
        racketStrikeOrigin.getWorldPosition(racketWorld);
        spawnRacketSparks(racketWorld, 16);
        callbacks.onZap?.();
      }
    } else if (ai.state === UNCLE_STATES.SWAT_STRIKE) {
      ai.stateTimer -= dt;
      racketStrikeOrigin.getWorldPosition(racketWorld);
      if (Math.random() < 0.6) spawnRacketSparks(racketWorld, 4);
      trySwatHit(mosquitoPos, playerInvuln, (knockVec) => {
        callbacks.onHitMosquito?.(knockVec, 34, 'Player 2', true);
      });
      if (ai.stateTimer <= 0) {
        if (!ai.swatDidHit) {
          callbacks.onSwatMiss?.(racketWorld.clone(), 'Player 2');
        }
        ai.state = UNCLE_STATES.RECOVERY;
        ai.stateTimer = 0.55;
      }
    } else if (ai.state === UNCLE_STATES.RECOVERY) {
      ai.stateTimer -= dt;
      if (ai.stateTimer <= 0) ai.state = UNCLE_STATES.PATROL;
    }

    animateRig(dt, elapsed, bendAmount);
    updateSparks(dt);
  }

  function dispose() {
    scene.remove(root);
    scene.remove(sparks);
    root.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (!m.userData.sharedFabric) {
            for (const key of ['map', 'bumpMap', 'roughnessMap', 'emissiveMap']) {
              if (m[key] && m[key].isCanvasTexture) m[key].dispose();
            }
          }
          m.dispose();
        }
      }
    });
    sparks.geometry.dispose();
    sparks.material.dispose();
    blackoutPhoneLight.dispose();
    if (flashlight) flashlight.dispose();
  }

  return {
    root,
    ai,
    bloodGroup: ai.bloodGroup,
    cameraMeshes,
    say,
    getHeadWorldPos,
    triggerEarTroll,
    reactToWrongBite,
    getNearestSkinZone,
    getHandFanPush,
    alertSound,
    updateAI,
    updatePlayer2,
    dispose
  };
}

export function createCrowdPedestrian(scene, spec = {}) {
  const assets = getCrowdAssets();
  const { geometries } = assets;
  const root = new THREE.Group();
  root.scale.setScalar(1.3);
  root.position.set(spec.startX ?? 0, 0, spec.startZ ?? 0);
  if (spec.benchYaw !== undefined) root.rotation.y = spec.benchYaw;
  scene.add(root);

  const seated = Boolean(spec.seated);
  const isVendor = Boolean(spec.isVendor);
  const addaCluster = spec.addaCluster ?? null;
  const isStaticAdda = seated || isVendor || addaCluster !== null;
  const baseYaw = spec.benchYaw ?? 0;
  const seatDrop = seated ? -0.34 : 0;

  // Soft grounded radial contact shadow disc (depthWrite: false, excludeFromAO: true)
  const pedContactShadow = new THREE.Mesh(geometries.contactShadow, assets.contactShadowMat);
  pedContactShadow.rotation.x = -Math.PI / 2;
  pedContactShadow.position.set(0, 0.015, seated ? 0.14 : 0);
  pedContactShadow.scale.set(seated ? 1.05 : 0.92, seated ? 1.15 : 0.92, 1);
  pedContactShadow.castShadow = false;
  pedContactShadow.receiveShadow = false;
  pedContactShadow.userData.excludeFromAO = true;
  root.add(pedContactShadow);

  const outfit = spec.outfit || 'lungi';
  const isFemale = outfit === 'saree' || outfit === 'salwar';
  const shirtMat = outfit === 'genji' ? assets.genji : assets.shirts[(spec.shirtIndex ?? 0) % assets.shirts.length];
  const lowerMat = outfit === 'office' || outfit === 'salwar'
    ? assets.pants[(spec.pantsIndex ?? 0) % assets.pants.length]
    : assets.lungis[(spec.lungiIndex ?? 0) % assets.lungis.length];
  const clothes = outfit === 'office' || outfit === 'salwar' || seated
    ? null
    : createPleatedClothGeometry(0.23, isFemale ? 0.34 : 0.29, 0.68, 20, 6);
  const lower = new THREE.Mesh(clothes?.geometry || geometries.pantsLower, lowerMat);
  lower.position.set(0, seated ? 0.44 : 0.62, seated ? 0.02 : 0);
  if (seated) lower.scale.set(1.06, 0.52, 1.15);
  lower.castShadow = true;
  lower.receiveShadow = true;
  root.add(lower);

  const torso = new THREE.Mesh(geometries.torso, shirtMat);
  torso.position.set(0, 1.31 + seatDrop, 0);
  torso.scale.set(isFemale ? 0.93 : 1, outfit === 'panjabi' || outfit === 'salwar' ? 1.22 : 1, 0.82);
  torso.castShadow = true;
  torso.receiveShadow = true;
  root.add(torso);

  const head = new THREE.Group();
  head.position.set(0, 1.84 + seatDrop, 0);
  root.add(head);
  const cranium = new THREE.Mesh(geometries.head, assets.skinMat);
  cranium.castShadow = true;
  head.add(cranium);
  const hair = new THREE.Mesh(geometries.hairCap, assets.hairMat);
  hair.scale.set(1.02, 0.48, 1.02);
  hair.position.set(0, 0.08, -0.015);
  head.add(hair);
  if (!isFemale) {
    for (const [x, y, z] of [[-0.085, 0.105, 0.015], [0, 0.13, -0.015], [0.085, 0.1, 0.025]]) {
      const curl = new THREE.Mesh(geometries.curl, assets.hairMat);
      curl.position.set(x, y, z);
      curl.scale.set(0.9, 0.78, 0.82);
      head.add(curl);
    }
  }
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(geometries.eye, assets.eyeMat);
    eye.position.set(side * 0.045, 0.015, 0.122);
    head.add(eye);
  }
  const nose = new THREE.Mesh(geometries.nose, assets.skinMat);
  nose.position.set(0, -0.018, 0.132);
  head.add(nose);
  const mouth = new THREE.Mesh(geometries.mouth, assets.hairMat);
  mouth.rotation.z = Math.PI / 2;
  mouth.position.set(0, -0.062, 0.127);
  head.add(mouth);
  if (isFemale) {
    const bun = new THREE.Mesh(geometries.head, assets.hairMat);
    bun.scale.set(0.48, 0.5, 0.48);
    bun.position.set(0, 0.02, -0.14);
    head.add(bun);
  }

  const arms = [];
  for (const side of [-1, 1]) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.24, 1.5 + seatDrop, 0);
    root.add(shoulder);

    const sleeve = new THREE.Mesh(geometries.sleeve, shirtMat);
    sleeve.position.y = -0.1;
    shoulder.add(sleeve);

    const cuff = new THREE.Mesh(geometries.cuff, shirtMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.19;
    shoulder.add(cuff);

    const arm = new THREE.Mesh(geometries.arm, assets.skinMat);
    arm.position.y = -0.3;
    shoulder.add(arm);

    const hand = new THREE.Mesh(geometries.hand, assets.skinMat);
    hand.position.y = -0.48;
    shoulder.add(hand);
    arms.push(shoulder);
  }

  if (addaCluster !== null && !isVendor && (spec.shirtIndex ?? 0) % 2 === 0) {
    const cupMesh = new THREE.Mesh(geometries.teaCup, assets.teaCupMat);
    cupMesh.position.set(0, -0.51, 0.065);
    arms[1].add(cupMesh);
    const teaTop = new THREE.Mesh(geometries.teaLiquid, assets.teaLiquidMat);
    teaTop.rotation.x = -Math.PI / 2;
    teaTop.position.set(0, -0.476, 0.065);
    arms[1].add(teaTop);
  }

  const legs = [];
  for (const side of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.1, seated ? 0.35 : 0.43, seated ? 0.03 : 0);
    root.add(hip);
    if (seated) {
      const thigh = new THREE.Mesh(geometries.leg, lowerMat);
      thigh.rotation.x = Math.PI / 2;
      thigh.position.set(0, -0.01, 0.16);
      hip.add(thigh);
    }
    const leg = new THREE.Mesh(geometries.leg, lowerMat);
    leg.position.set(0, -0.17, seated ? 0.29 : 0);
    hip.add(leg);
    const foot = new THREE.Mesh(geometries.foot, assets.sandalMat);
    foot.rotation.x = Math.PI / 2;
    foot.position.set(0, seated ? -0.32 : -0.34, seated ? 0.34 : 0.04);
    hip.add(foot);
    legs.push(hip);
  }

  if (outfit === 'saree' || outfit === 'salwar') {
    const drape = new THREE.Mesh(geometries.drape, shirtMat);
    drape.position.set(isFemale ? 0.13 : 0.08, 1.37 + seatDrop, 0.07);
    drape.rotation.z = -0.18;
    root.add(drape);
  }

  const zones = [
    { bone: head, localOffset: new THREE.Vector3(0, 0, 0.04), latchOffset: new THREE.Vector3(0, 0, 0.17), label: 'face' },
    ...arms.map((bone, index) => ({
      bone,
      localOffset: new THREE.Vector3(0, -0.3, 0.03),
      latchOffset: new THREE.Vector3(index === 0 ? -0.1 : 0.1, -0.3, 0.13),
      label: index === 0 ? 'left arm' : 'right arm'
    }))
  ];

  const ai = {
    role: isVendor ? 'vendor' : 'pedestrian',
    name: spec.name || (isVendor ? 'Cha Mama' : 'Dhaka pedestrian'),
    isAunty: isFemale,
    isPedestrian: true,
    isVendor,
    seated,
    addaCluster,
    clusterAlertTimer: 0,
    bloodGroup: spec.bloodGroup || BLOOD_GROUPS[Math.floor(Math.random() * BLOOD_GROUPS.length)],
    state: isStaticAdda ? 'CHATTING' : 'STROLLING',
    stateTimer: 0,
    isMoving: false,
    walkPhase: 0,
    speedMultiplier: 1,
    speechText: '',
    speechTimer: 0,
    stuckTimer: 0
  };
  const route = spec.route?.length ? spec.route : [{ x: root.position.x + 2, z: root.position.z }];
  const behavior = spec.behavior || 'stroll';
  const phase = Math.random() * Math.PI * 2;
  const normalTick = { value: -1 };
  let waypointIndex = 0;
  let pauseTimer = behavior === 'chat' ? 1.2 + Math.random() * 2 : 0;
  let swatTimer = 0;
  let windStrength = 0;

  function say(text, duration = 2.4) {
    ai.speechText = text;
    ai.speechTimer = duration;
  }

  function getHeadWorldPos(outVec) {
    root.updateMatrixWorld(true);
    return head.localToWorld(outVec.set(0, 0, 0));
  }

  function getNearestSkinZone(mosquitoPos) {
    root.updateMatrixWorld(true);
    let bestZone = null;
    let bestDistance = Infinity;
    const worldPos = new THREE.Vector3();
    const bestWorldPos = new THREE.Vector3();
    for (const zone of zones) {
      worldPos.copy(zone.localOffset);
      zone.bone.localToWorld(worldPos);
      const distance = worldPos.distanceTo(mosquitoPos);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestZone = zone;
        bestWorldPos.copy(worldPos);
      }
    }
    return { zone: bestZone, worldPos: bestWorldPos, distance: bestDistance };
  }

  function triggerClusterAlert(sourcePos, duration = 6.0, isPrimaryVictim = false) {
    ai.clusterAlertTimer = Math.max(ai.clusterAlertTimer, duration);
    if (isPrimaryVictim) {
      swatTimer = Math.max(swatTimer, 1.35);
      ai.state = 'SWATTING';
      say('উফ! পায়ে মশা কামড়াইলো!', 2.5);
    } else if (!isVendor) {
      swatTimer = Math.max(swatTimer, 0.95);
      ai.state = 'SWATTING';
      say(Math.random() < 0.5 ? 'মশা তো খাইয়া ফেললো!' : 'আরে ওই যে মশা!', 2.2);
    } else {
      say('আরে! দোকানে মশা ঢুকলো নাকি!', 2.2);
    }
    if (sourcePos && !seated && !isVendor) {
      root.rotation.y = Math.atan2(sourcePos.x - root.position.x, sourcePos.z - root.position.z);
    }
  }

  function reactToWrongBite(sourcePos) {
    swatTimer = 0.85;
    ai.state = 'SWATTING';
    if (!seated && !isVendor) {
      root.rotation.y = Math.atan2(sourcePos.x - root.position.x, sourcePos.z - root.position.z);
    }
    say(addaCluster !== null ? 'উফ! পায়ে মশা কামড়াইলো!' : 'আরে! মশা কামড়ালো!', 1.8);
  }

  function updateCrowd(dt, elapsed, env) {
    windStrength = env.getWindStrength?.() ?? 0;
    ai.speechTimer = Math.max(0, ai.speechTimer - dt);
    ai.clusterAlertTimer = Math.max(0, ai.clusterAlertTimer - dt);
    swatTimer = Math.max(0, swatTimer - dt);
    ai.isMoving = false;

    if (isStaticAdda) {
      const alerted = swatTimer > 0 || ai.clusterAlertTimer > 0;
      ai.state = alerted ? 'SWATTING' : isVendor ? 'BREWING' : 'CHATTING';
      if (!alerted) {
        const idleTurn = isVendor ? Math.sin(elapsed * 0.7 + phase) * 0.22 : Math.sin(elapsed * 0.55 + phase) * 0.14;
        root.rotation.y = lerp(root.rotation.y, baseYaw + idleTurn, Math.min(1, dt * 3.5));
        if (ai.speechTimer <= 0 && Math.random() < dt * 0.085) {
          const lines = spec.chatLines?.length ? spec.chatLines : ['মামা, আরেক কাপ কড়া রং চা!'];
          say(lines[Math.floor(Math.random() * lines.length)], 2.4);
        }
      } else if (seated || isVendor) {
        root.rotation.y = lerp(root.rotation.y, baseYaw, Math.min(1, dt * 5));
      }
      root.position.y = env.getGroundHeight?.(root.position.x, root.position.z) ?? 0;

      legs[0].rotation.x = 0;
      legs[1].rotation.x = 0;
      if (alerted) {
        const frantic = Math.sin(elapsed * 16.5 + phase);
        arms[0].rotation.x = -1.32 + frantic * 0.42;
        arms[0].rotation.z = -0.22;
        arms[1].rotation.x = -1.1 + Math.cos(elapsed * 15.5 + phase) * 0.36;
        torso.rotation.z = Math.sin(elapsed * 10 + phase) * 0.04;
        head.rotation.y = Math.sin(elapsed * 9 + phase) * 0.35;
        head.rotation.x = -0.06;
      } else if (isVendor) {
        arms[0].rotation.x = -0.78 + Math.sin(elapsed * 4.4) * 0.24;
        arms[0].rotation.z = 0.08;
        arms[1].rotation.x = -0.68 + Math.cos(elapsed * 3.6) * 0.22;
        torso.rotation.z = Math.sin(elapsed * 1.8) * 0.03;
        head.rotation.y = Math.sin(elapsed * 1.1) * 0.22;
        head.rotation.x = 0.08;
      } else {
        // Seated or standing adda friends: animated chatting gesture + periodic tea-sipping
        const sipWave = Math.max(0, Math.sin(elapsed * 0.58 + phase));
        arms[0].rotation.x = -0.34 + Math.sin(elapsed * 2.4 + phase) * 0.24;
        arms[0].rotation.z = 0.08 + Math.sin(elapsed * 1.7 + phase) * 0.08;
        arms[1].rotation.x = -0.38 - sipWave * 0.88;
        torso.rotation.z = Math.sin(elapsed * 1.6 + phase) * 0.038;
        head.rotation.y = Math.sin(elapsed * 1.15 + phase) * 0.26;
        head.rotation.x = Math.sin(elapsed * 2.9 + phase) * 0.09 - sipWave * 0.08;
      }
      if (clothes) {
        animatePleatedCloth(clothes.geometry, clothes.basePositions, elapsed, windStrength, phase, ai.walkPhase, normalTick);
      }
      return;
    }

    if (swatTimer <= 0) {
      if (pauseTimer > 0) {
        pauseTimer -= dt;
        if (behavior === 'chat' && ai.speechTimer <= 0 && Math.random() < dt * 0.18) {
          say(Math.random() < 0.5 ? 'চলো, এক কাপ চা খাই!' : 'ফুচকার ঝালটা বেশ ভালো!');
        }
      } else {
        const target = route[waypointIndex];
        const dx = target.x - root.position.x;
        const dz = target.z - root.position.z;
        const distance = Math.hypot(dx, dz);
        if (distance < 0.24) {
          waypointIndex = (waypointIndex + 1) % route.length;
          pauseTimer = behavior === 'browse' ? 1.8 + Math.random() * 2.0 : behavior === 'chat' ? 2.4 : 0.35;
          if (behavior === 'browse') say(spec.browseLine || 'দোকানে কী কী আছে দেখি!');
        } else {
          const baseCrowdSpeed = spec.walkSpeed || (behavior === 'chat' ? 0.38 : 0.78);
          const speed = baseCrowdSpeed * (env.isPowerOut ? 0.85 : 1.0);
          const step = Math.min(distance, speed * ai.speedMultiplier * dt);
          const prevX = root.position.x;
          const prevZ = root.position.z;
          const dirX = dx / distance;
          const dirZ = dz / distance;
          root.position.x += dirX * step;
          root.position.z += dirZ * step;
          root.rotation.y = lerp(root.rotation.y, Math.atan2(dx, dz), Math.min(1, dt * 4.5));
          env.resolveBoundsAndObstacles(root.position, 0.42);
          env.clampHumanWalkable?.(root.position);
          if (step > 0.002 && Math.hypot(root.position.x - prevX, root.position.z - prevZ) < step * 0.25) {
            waypointIndex = (waypointIndex + 1) % route.length;
          }
          ai.isMoving = true;
          ai.state = behavior === 'browse' ? 'BROWSING' : behavior === 'chat' ? 'CHATTING' : 'STROLLING';
        }
      }
    }
    root.position.y = env.getGroundHeight?.(root.position.x, root.position.z) ?? 0;

    ai.walkPhase += dt * (ai.isMoving ? 6.2 : 1.8);
    const gait = ai.isMoving ? Math.sin(ai.walkPhase) * 0.34 : 0;
    legs[0].rotation.x = gait;
    legs[1].rotation.x = -gait;
    arms[0].rotation.x = swatTimer > 0 ? -1.35 + Math.sin(elapsed * 17 + phase) * 0.38 : -gait * 0.45;
    arms[0].rotation.z = swatTimer > 0 ? -0.2 : 0;
    arms[1].rotation.x = -gait * 0.4 + (behavior === 'chat' && pauseTimer > 0 ? Math.sin(elapsed * 3 + phase) * 0.16 : 0);
    torso.rotation.z = behavior === 'chat' && pauseTimer > 0 ? Math.sin(elapsed * 2 + phase) * 0.035 : 0;
    head.rotation.y = behavior === 'chat' && pauseTimer > 0 ? Math.sin(elapsed * 1.2 + phase) * 0.18 : 0;
    if (clothes) {
      animatePleatedCloth(clothes.geometry, clothes.basePositions, elapsed, windStrength, phase, ai.walkPhase, normalTick);
    }
  }

  function alertSound() {
    say('আহ! মশা কামড়ালো!', 1.5);
    pauseTimer = Math.max(pauseTimer, 0.7);
  }

  function triggerEarTroll() {
    if (addaCluster !== null) {
      triggerClusterAlert(root.position, 6.0, true);
    } else {
      reactToWrongBite(root.position);
    }
  }

  return {
    root,
    ai,
    bloodGroup: ai.bloodGroup,
    cameraMeshes: [lower, torso, cranium],
    getHeadWorldPos,
    getNearestSkinZone,
    updateCrowd,
    alertSound,
    triggerEarTroll,
    triggerClusterAlert,
    reactToWrongBite,
    getHandFanPush(_mosquitoPos, outVec) {
      outVec.set(0, 0, 0);
      return false;
    },
    dispose() {
      scene.remove(root);
      clothes?.geometry.dispose();
    }
  };
}
