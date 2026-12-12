import * as THREE from 'three';
import { createWingTexture } from './textures.js';

const lerp = (a, b, t) => a + (b - a) * t;

const SKIN_PRESETS = {
  classic: {
    dark: 0x161c1b,
    mid: 0x262e2b,
    band: 0xebe6d2,
    eye: 0x140b12,
    eyeEmissive: 0x000000,
    eyeEmissiveInt: 0,
    bandEmissive: 0x000000,
    bandEmissiveInt: 0,
    metalness: 0.16,
    roughness: 0.45,
    abdomenBase: [0.11, 0.13, 0.12]
  },
  golden: {
    dark: 0xd9a226,
    mid: 0xf4c84c,
    band: 0xfff1bf,
    eye: 0x3b1a06,
    eyeEmissive: 0x4a2604,
    eyeEmissiveInt: 0.35,
    bandEmissive: 0x5c3e08,
    bandEmissiveInt: 0.25,
    metalness: 0.78,
    roughness: 0.24,
    abdomenBase: [0.58, 0.42, 0.10]
  },
  cyber: {
    dark: 0x121926,
    mid: 0x1a263b,
    band: 0x00f5ff,
    eye: 0xff2ae6,
    eyeEmissive: 0xff2ae6,
    eyeEmissiveInt: 2.2,
    bandEmissive: 0x00e5ff,
    bandEmissiveInt: 2.0,
    metalness: 0.45,
    roughness: 0.28,
    abdomenBase: [0.08, 0.16, 0.24]
  },
  shadow: {
    dark: 0x0a0c0f,
    mid: 0x14171d,
    band: 0x262c34,
    eye: 0xff1e2d,
    eyeEmissive: 0xff1e2d,
    eyeEmissiveInt: 2.4,
    bandEmissive: 0x000000,
    bandEmissiveInt: 0,
    metalness: 0.08,
    roughness: 0.86,
    abdomenBase: [0.05, 0.06, 0.08]
  }
};

/**
 * Builds a strictly hierarchical 0.3x Aedes aegypti mosquito with 4 unlockable skins,
 * dynamic blood-swelling abdomen, veined flapping/folding wings, and 6 jointed legs.
 */
export function createMosquito() {
  const root = new THREE.Group();
  root.scale.setScalar(0.3);
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const chitinDark = new THREE.MeshStandardMaterial({ color: 0x161c1b, roughness: 0.36, metalness: 0.26, envMapIntensity: 0.45 });
  const chitinMid = new THREE.MeshStandardMaterial({ color: 0x262e2b, roughness: 0.44, metalness: 0.20, envMapIntensity: 0.42 });
  const ivoryBand = new THREE.MeshStandardMaterial({ color: 0xf2efe4, roughness: 0.32, metalness: 0.28, envMapIntensity: 0.55 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x140b12, roughness: 0.12, metalness: 0.32 });

  const abdomenMat = new THREE.MeshStandardMaterial({
    color: 0x1d2220,
    roughness: 0.36,
    metalness: 0.12,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0
  });
  const abdomenBellyMat = new THREE.MeshPhysicalMaterial({
    color: 0x35181a,
    roughness: 0.28,
    metalness: 0.05,
    clearcoat: 0.5,
    emissive: new THREE.Color(0x4a040d),
    emissiveIntensity: 0
  });

  const thorax = new THREE.Group();
  bodyPivot.add(thorax);

  const thoraxMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), chitinMid);
  thoraxMesh.scale.set(0.145, 0.14, 0.21);
  thoraxMesh.castShadow = true;
  thorax.add(thoraxMesh);

  for (const side of [-1, 1]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.014, 0.24), ivoryBand);
    stripe.position.set(side * 0.068, 0.115, 0);
    stripe.rotation.y = side * 0.18;
    thorax.add(stripe);
  }
  const scutellum = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), ivoryBand);
  scutellum.scale.set(1.2, 0.75, 0.7);
  scutellum.position.set(0, 0.09, 0.15);
  thorax.add(scutellum);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.015, -0.225);
  thorax.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 12), chitinDark);
  cranium.scale.set(1.02, 0.94, 0.95);
  cranium.castShadow = true;
  head.add(cranium);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.068, 14, 12), eyeMat);
    eye.scale.set(0.82, 1.08, 1.05);
    eye.position.set(side * 0.065, 0.018, -0.032);
    head.add(eye);
  }

  const proboscisLen = 0.44;
  const proboscis = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.016, proboscisLen, 10), chitinDark);
  proboscis.rotation.x = Math.PI / 2;
  proboscis.position.set(0, -0.028, -0.08 - proboscisLen * 0.5);
  proboscis.castShadow = true;
  head.add(proboscis);

  for (const side of [-1, 1]) {
    const palp = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.1, 7), chitinDark);
    palp.rotation.x = Math.PI / 2;
    palp.position.set(side * 0.022, -0.018, -0.12);
    head.add(palp);
  }

  const antennae = [];
  const antennaBarbGeo = new THREE.CylinderGeometry(0.001, 0.004, 0.064, 4);
  const antennaAxis = new THREE.Vector3(0, 1, 0);
  for (const side of [-1, 1]) {
    const ant = new THREE.Group();
    ant.position.set(side * 0.038, 0.06, -0.075);
    ant.rotation.set(0.55, side * -0.35, side * -0.25);
    head.add(ant);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.009, 0.24, 6), chitinMid);
    shaft.position.y = 0.12;
    ant.add(shaft);

    for (let w = 0; w < 5; w++) {
      const y = 0.04 + w * 0.044;
      for (let bristle = 0; bristle < 6; bristle++) {
        const angle = (bristle / 6) * Math.PI * 2;
        const direction = new THREE.Vector3(
          Math.cos(angle) * 0.72,
          0.38,
          Math.sin(angle) * 0.72
        ).normalize();
        const seta = new THREE.Mesh(antennaBarbGeo, ivoryBand);
        seta.position.set(direction.x * 0.022, y, direction.z * 0.022);
        seta.quaternion.setFromUnitVectors(antennaAxis, direction);
        ant.add(seta);
      }
    }
    antennae.push(ant);
  }

  // Abdomen
  const abdomen = new THREE.Group();
  abdomen.position.set(0, 0.01, 0.175);
  thorax.add(abdomen);

  const abdomenSegments = [];
  const segRadii = [0.095, 0.118, 0.132, 0.128, 0.112, 0.088, 0.062];
  const segLen = 0.095;
  let zCursor = 0.045;
  for (let i = 0; i < segRadii.length; i++) {
    const r = segRadii[i];
    const segGroup = new THREE.Group();
    segGroup.position.set(0, -i * 0.008, zCursor);
    abdomen.add(segGroup);

    const bodySeg = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), abdomenMat);
    bodySeg.scale.set(r, r * 0.94, segLen * 0.72);
    bodySeg.castShadow = true;
    segGroup.add(bodySeg);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), abdomenBellyMat);
    belly.scale.set(r * 0.88, r * 0.76, segLen * 0.65);
    belly.position.y = -r * 0.25;
    segGroup.add(belly);

    if (i < segRadii.length - 1) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(r * 0.92, 0.013, 6, 16), ivoryBand);
      band.position.z = segLen * 0.34;
      segGroup.add(band);
    }

    abdomenSegments.push({ group: segGroup, baseRadius: r, index: i });
    zCursor += segLen * 0.92;
  }

  // Anatomical Veined & Tapered Insect Wings (alphaMap + bumpMap + subtle camber)
  const wingPBR = createWingTexture();
  const wingMat = new THREE.MeshPhysicalMaterial({
    map: wingPBR.map,
    alphaMap: wingPBR.alphaMap,
    bumpMap: wingPBR.bumpMap,
    bumpScale: 0.016,
    alphaTest: 0.02,
    transparent: true,
    opacity: 0.86,
    roughness: 0.22,
    metalness: 0.08,
    iridescence: 0.48,
    iridescenceIOR: 1.35,
    envMapIntensity: 0.5,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const blurWingMat = new THREE.MeshBasicMaterial({
    color: 0xd9eef2,
    alphaMap: wingPBR.alphaMap,
    alphaTest: 0.02,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false
  });

  const wingGeo = new THREE.PlaneGeometry(0.68, 0.28, 10, 4);
  const wPos = wingGeo.attributes.position;
  for (let i = 0; i < wPos.count; i++) {
    const u = (wPos.getX(i) + 0.34) / 0.68;
    const v = wPos.getY(i) / 0.14;
    const camber = Math.sin(u * Math.PI) * 0.016 - v * v * 0.008;
    wPos.setZ(i, camber);
  }
  wingGeo.computeVertexNormals();

  const leftWingPivot = new THREE.Group();
  leftWingPivot.position.set(-0.085, 0.125, -0.02);
  thorax.add(leftWingPivot);

  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.rotation.x = -Math.PI / 2;
  leftWing.rotation.z = Math.PI;
  leftWing.position.x = -0.34;
  leftWingPivot.add(leftWing);

  const leftBlur = new THREE.Mesh(wingGeo, blurWingMat);
  leftBlur.rotation.copy(leftWing.rotation);
  leftBlur.position.copy(leftWing.position);
  leftBlur.scale.set(1.04, 1.32, 1);
  leftWingPivot.add(leftBlur);

  const rightWingPivot = new THREE.Group();
  rightWingPivot.position.set(0.085, 0.125, -0.02);
  thorax.add(rightWingPivot);

  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.rotation.x = -Math.PI / 2;
  rightWing.position.x = 0.34;
  rightWingPivot.add(rightWing);

  const rightBlur = new THREE.Mesh(wingGeo, blurWingMat);
  rightBlur.rotation.copy(rightWing.rotation);
  rightBlur.position.copy(rightWing.position);
  rightBlur.scale.set(1.04, 1.32, 1);
  rightWingPivot.add(rightBlur);

  // 6-Leg Hierarchy
  const legs = [];
  const legSpecs = [
    { zOffset: -0.085, coxaLen: 0.065, femurLen: 0.22, tibiaLen: 0.24, tarsusLen: 0.18, splayYaw: 0.65 },
    { zOffset: 0.005, coxaLen: 0.065, femurLen: 0.25, tibiaLen: 0.27, tarsusLen: 0.20, splayYaw: 0.05 },
    { zOffset: 0.095, coxaLen: 0.07, femurLen: 0.28, tibiaLen: 0.31, tarsusLen: 0.24, splayYaw: -0.62 }
  ];

  for (let i = 0; i < legSpecs.length; i++) {
    const spec = legSpecs[i];
    for (const side of [-1, 1]) {
      const socket = new THREE.Group();
      socket.position.set(side * 0.085, -0.085, spec.zOffset);
      thorax.add(socket);

      const coxa = new THREE.Group();
      socket.add(coxa);
      const coxaMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, spec.coxaLen, 7), chitinDark);
      coxaMesh.position.y = -spec.coxaLen * 0.5;
      coxa.add(coxaMesh);

      const femur = new THREE.Group();
      femur.position.set(0, -spec.coxaLen, 0);
      coxa.add(femur);
      femur.add(new THREE.Mesh(new THREE.SphereGeometry(0.017, 7, 6), chitinMid));
      const femurMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.012, spec.femurLen, 7), chitinDark);
      femurMesh.position.y = -spec.femurLen * 0.5;
      femurMesh.castShadow = true;
      femur.add(femurMesh);

      const tibia = new THREE.Group();
      tibia.position.set(0, -spec.femurLen, 0);
      femur.add(tibia);
      tibia.add(new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), ivoryBand));
      const tibiaMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.0085, spec.tibiaLen, 7), chitinMid);
      tibiaMesh.position.y = -spec.tibiaLen * 0.5;
      tibiaMesh.castShadow = true;
      tibia.add(tibiaMesh);

      const tarsus = new THREE.Group();
      tarsus.position.set(0, -spec.tibiaLen, 0);
      tibia.add(tarsus);
      const tarsusMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.004, spec.tarsusLen, 6), chitinDark);
      tarsusMesh.position.y = -spec.tarsusLen * 0.5;
      tarsus.add(tarsusMesh);

      for (let b = 0; b < 3; b++) {
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.009, 0.022, 6), ivoryBand);
        band.position.y = -spec.tarsusLen * (0.18 + b * 0.28);
        tarsus.add(band);
      }

      legs.push({ index: i, side, splayYaw: spec.splayYaw, socket, coxa, femur, tibia, tarsus });
    }
  }

  let wingFold = 0;
  let legGrip = 0;
  let flapPhase = 0;
  let bloodRatio = 0;
  let rageActive = false;
  let activeSkin = SKIN_PRESETS.classic;

  function setSkin(skinId) {
    activeSkin = SKIN_PRESETS[skinId] || SKIN_PRESETS.classic;

    chitinDark.color.setHex(activeSkin.dark);
    chitinDark.metalness = activeSkin.metalness;
    chitinDark.roughness = activeSkin.roughness;

    chitinMid.color.setHex(activeSkin.mid);
    chitinMid.metalness = activeSkin.metalness;
    chitinMid.roughness = activeSkin.roughness;

    ivoryBand.color.setHex(activeSkin.band);
    ivoryBand.emissive.setHex(activeSkin.bandEmissive);
    ivoryBand.emissiveIntensity = activeSkin.bandEmissiveInt;

    eyeMat.color.setHex(activeSkin.eye);
    eyeMat.emissive.setHex(activeSkin.eyeEmissive);
    eyeMat.emissiveIntensity = activeSkin.eyeEmissiveInt;

    if (skinId === 'cyber') {
      wingMat.color.setHex(0x88f4ff);
      wingMat.emissive.setHex(0x186688);
      wingMat.emissiveIntensity = 0.85;
      blurWingMat.color.setHex(0x5ae6ff);
    } else if (skinId === 'golden') {
      wingMat.color.setHex(0xfff0c4);
      wingMat.emissive.setHex(0x000000);
      wingMat.emissiveIntensity = 0;
      blurWingMat.color.setHex(0xffe096);
    } else {
      wingMat.color.setHex(0xffffff);
      wingMat.emissive.setHex(0x000000);
      wingMat.emissiveIntensity = 0;
      blurWingMat.color.setHex(0xd9eef2);
    }

    setBloodLevel(bloodRatio);
    if (rageActive) setRageEyes(true);
  }

  function setRageEyes(active) {
    rageActive = Boolean(active);
    if (rageActive) {
      eyeMat.color.setHex(0xff2222);
      eyeMat.emissive.setHex(0xff1111);
      eyeMat.emissiveIntensity = 2.2;
    } else {
      eyeMat.color.setHex(activeSkin.eye);
      eyeMat.emissive.setHex(activeSkin.eyeEmissive);
      eyeMat.emissiveIntensity = activeSkin.eyeEmissiveInt;
    }
  }

  function setBloodLevel(ratio) {
    bloodRatio = THREE.MathUtils.clamp(ratio, 0, 1);

    for (const seg of abdomenSegments) {
      const bellyFactor = Math.sin(((seg.index + 0.8) / abdomenSegments.length) * Math.PI);
      const swellXY = 1 + bloodRatio * 0.58 * bellyFactor;
      const swellZ = 1 + bloodRatio * 0.14;
      seg.group.scale.set(swellXY, swellXY * 1.05, swellZ);
    }

    const [r0, g0, b0] = activeSkin.abdomenBase;
    abdomenMat.color.setRGB(lerp(r0, 0.44, bloodRatio), lerp(g0, 0.04, bloodRatio), lerp(b0, 0.08, bloodRatio));
    abdomenMat.emissive.setRGB(0.28 * bloodRatio, 0.01 * bloodRatio, 0.03 * bloodRatio);
    abdomenMat.emissiveIntensity = bloodRatio * 0.55;

    abdomenBellyMat.color.setRGB(
      lerp(r0 * 1.2, 0.62, bloodRatio),
      lerp(g0 * 0.8, 0.03, bloodRatio),
      lerp(b0 * 0.8, 0.07, bloodRatio)
    );
    abdomenBellyMat.emissiveIntensity = bloodRatio * 0.72;
  }

  function update(dt, state) {
    const {
      speed = 0,
      landed = false,
      approachingSurface = false,
      dashing = false,
      feeding = false,
      elapsed = 0
    } = state;

    const targetFold = landed ? 1 : 0;
    const targetGrip = landed ? 1 : approachingSurface ? 0.85 : 0;

    wingFold = lerp(wingFold, targetFold, Math.min(1, dt * 11));
    legGrip = lerp(legGrip, targetGrip, Math.min(1, dt * 10));

    const flapFreq = dashing ? 115 : 82 + Math.min(speed * 2.2, 24);
    flapPhase += dt * flapFreq * (1 - wingFold * 0.92);

    const activeAmp = (0.58 + Math.min(speed * 0.015, 0.14)) * (1 - wingFold);
    const flapAngle = Math.sin(flapPhase) * activeAmp + (1 - wingFold) * 0.16;
    const wingPitchTwist = Math.cos(flapPhase) * 0.18 * (1 - wingFold);

    const sweepAngle = lerp(0.28, 1.28, wingFold);
    leftWingPivot.rotation.set(wingPitchTwist, sweepAngle, -flapAngle + wingFold * 0.08);
    rightWingPivot.rotation.set(wingPitchTwist, -sweepAngle, flapAngle - wingFold * 0.08);

    const blurFactor = (1 - wingFold) * THREE.MathUtils.clamp(0.35 + speed * 0.055 + (dashing ? 0.35 : 0), 0, 1);
    wingMat.opacity = lerp(0.84, 0.44, blurFactor);
    blurWingMat.opacity = blurFactor * 0.24;

    for (const leg of legs) {
      const s = leg.side;
      const idx = leg.index;
      const microJitter = landed ? 0 : Math.sin(elapsed * 11 + idx * 1.9 + s) * 0.035;

      const flightCoxaZ = s * 0.35;
      const flightCoxaX = -0.78 - idx * 0.12;
      const flightFemurZ = s * -0.15;
      const flightFemurX = -0.35;
      const flightTibiaX = -0.45 + microJitter;
      const flightTarsusX = -0.25;

      const landCoxaY = s * leg.splayYaw;
      const landCoxaZ = s * 1.05;
      const landCoxaX = idx === 0 ? 0.38 : idx === 2 ? -0.38 : 0;
      const landFemurZ = s * 0.85;
      const landFemurX = 0;
      const landTibiaZ = s * -1.75;
      const landTarsusZ = s * 1.25;

      leg.socket.rotation.y = lerp(0, landCoxaY, legGrip);
      leg.coxa.rotation.z = lerp(flightCoxaZ, landCoxaZ, legGrip);
      leg.coxa.rotation.x = lerp(flightCoxaX, landCoxaX, legGrip);
      leg.femur.rotation.z = lerp(flightFemurZ, landFemurZ, legGrip);
      leg.femur.rotation.x = lerp(flightFemurX, landFemurX, legGrip);
      leg.tibia.rotation.z = lerp(0, landTibiaZ, legGrip);
      leg.tibia.rotation.x = lerp(flightTibiaX, 0, legGrip);
      leg.tarsus.rotation.z = lerp(0, landTarsusZ, legGrip);
      leg.tarsus.rotation.x = lerp(flightTarsusX, 0, legGrip);
    }

    if (feeding) {
      head.rotation.x = -0.26 + Math.sin(elapsed * 22) * 0.08;
      abdomen.rotation.x = Math.sin(elapsed * 12) * 0.07;
    } else {
      head.rotation.x = lerp(head.rotation.x, 0, Math.min(1, dt * 8));
      abdomen.rotation.x = lerp(abdomen.rotation.x, -0.06, Math.min(1, dt * 6));
    }

    for (let i = 0; i < antennae.length; i++) {
      antennae[i].rotation.x = 0.55 + Math.sin(elapsed * 7 + i * 2) * 0.05;
    }
  }

  setSkin('classic');

  root.traverse((obj) => {
    obj.userData.isPlayerMosquito = true;
    if (obj.isMesh && (obj.material === wingMat || obj.material === blurWingMat)) {
      obj.castShadow = false;
      obj.receiveShadow = false;
      obj.userData.excludeFromAO = true;
    }
  });

  return {
    root,
    bodyPivot,
    thorax,
    abdomen,
    setSkin,
    setBloodLevel,
    setRageEyes,
    update
  };
}
