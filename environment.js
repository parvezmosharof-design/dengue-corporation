import * as THREE from 'three';
import {
  createSoftSmokeTexture,
  createConcretePBR,
  createWalkwayBrickPBR,
  createGrassPBR,
  createBrickPBR,
  createTinPBR,
  createTankPBR,
  createTerracottaPBR,
  createDhakaAsphaltPBR,
  createDhakaApartmentFacadePBR,
  createTireTreadPBR,
  createCoilFiberTexture,
  createDhakaCurbTexture,
  createCNGBodyPBR,
  createCNGRearTexture,
  createFuchkaCartTexture,
  createHajiBiriyaniTexture,
  createNeonSignTexture,
  createFarmgateSignTexture,
  createDhakaWallGraffiti
} from './textures.js';

function createRng(seed = 2026) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeSpriteLabel(text, fg = '#eef7e6', bg = '#15251a') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.globalAlpha = 0.88;
  g.beginPath();
  g.roundRect(10, 10, 492, 108, 20);
  g.fill();
  g.strokeStyle = 'rgba(182, 232, 148, 0.52)';
  g.lineWidth = 4;
  g.stroke();
  g.globalAlpha = 1;
  g.font = '700 36px "Hind Siliguri", Inter, Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = fg;
  g.fillText(text, 256, 65);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  sprite.scale.set(1.75, 0.44, 1);
  return sprite;
}

function makeContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  g.addColorStop(0, 'rgba(0,0,0,0.68)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.32)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function disposeHierarchy(root, sharedMaterials = new Set(), sharedGeos = new Set(), sharedTextures = new Set()) {
  root.traverse((obj) => {
    if (obj.geometry && !sharedGeos.has(obj.geometry)) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (sharedMaterials.has(m)) continue;
        for (const texProp of ['map', 'bumpMap', 'roughnessMap']) {
          if (m[texProp] && m[texProp].isCanvasTexture && !sharedTextures.has(m[texProp])) {
            m[texProp].dispose();
          }
        }
        m.dispose();
      }
    }
    if (obj.isLight && typeof obj.dispose === 'function') obj.dispose();
  });
}

export function createEnvironment(scene) {
  const rng = createRng(8801);
  const world = new THREE.Group();
  scene.add(world);

  const surfaceColliders = [];
  const cameraColliders = [];
  const obstacleBoxes = [];
  const obstacleCircles = [];

  let activeBounds = { minX: -21, maxX: 21, minZ: -17, maxZ: 17, ceilingY: 11.5, isIndoor: false };

  // ---------------------------------------------------------------------------
  // 1. GLSL Golden-Hour Sky Dome, Clean PMREM Environment Reflections & Fog
  // ---------------------------------------------------------------------------
  const sunDirection = new THREE.Vector3(-0.62, 0.24, -0.74).normalize();
  const skyGeo = new THREE.SphereGeometry(230, 36, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: sunDirection.clone() },
      uHorizonColor: { value: new THREE.Color(0xe67a3e) },
      uMidColor: { value: new THREE.Color(0x85455d) },
      uZenithColor: { value: new THREE.Color(0x191836) },
      uGroundHaze: { value: new THREE.Color(0x563234) },
      uShowSun: { value: 1.0 }
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uHorizonColor;
      uniform vec3 uMidColor;
      uniform vec3 uZenithColor;
      uniform vec3 uGroundHaze;
      uniform float uShowSun;
      varying vec3 vWorldDir;

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = dir.y;
        vec3 sky = mix(uGroundHaze, uHorizonColor, smoothstep(-0.18, 0.04, h));
        sky = mix(sky, uMidColor, smoothstep(0.02, 0.28, h));
        sky = mix(sky, uZenithColor, smoothstep(0.24, 0.78, h));
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        sky += vec3(0.32, 0.16, 0.05) * pow(sunAmt, 5.0) * uShowSun;
        sky += vec3(0.42, 0.24, 0.10) * pow(sunAmt, 38.0) * uShowSun;
        float disc = smoothstep(0.9980, 0.9994, sunAmt) * uShowSun;
        sky += vec3(0.75, 0.48, 0.24) * disc;
        gl_FragColor = vec4(clamp(sky, 0.0, 0.95), 1.0);
      }
    `
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));
  scene.fog = new THREE.FogExp2(0x87514e, 0.0078);

  let pmremGenerator = null;
  let envRenderTarget = null;
  const pmremScene = new THREE.Scene();
  pmremScene.add(new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), skyMat));

  function bakeSkyEnvironment(renderer) {
    if (!renderer) return;
    if (!pmremGenerator) {
      pmremGenerator = new THREE.PMREMGenerator(renderer);
      pmremGenerator.compileEquirectangularShader();
    }
    if (envRenderTarget) {
      envRenderTarget.dispose();
      envRenderTarget = null;
    }
    envRenderTarget = pmremGenerator.fromScene(pmremScene, 0.04);
    scene.environment = envRenderTarget.texture;
    scene.environmentIntensity = 0.45;
  }

  // ---------------------------------------------------------------------------
  // 2. High-Resolution 4096x4096 Golden-Hour Shadows & Foliage Shadow Casters
  // ---------------------------------------------------------------------------
  const hemiLight = new THREE.HemisphereLight(0x8aa4cc, 0x4d3522, 0.88);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffb366, 2.3);
  sunLight.position.copy(sunDirection).multiplyScalar(42);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(4096, 4096);
  sunLight.shadow.camera.left = -28;
  sunLight.shadow.camera.right = 28;
  sunLight.shadow.camera.top = 26;
  sunLight.shadow.camera.bottom = -26;
  sunLight.shadow.camera.near = 6;
  sunLight.shadow.camera.far = 96;
  sunLight.shadow.bias = -0.00025;
  sunLight.shadow.normalBias = 0.018;
  scene.add(sunLight);

  const duskFill = new THREE.DirectionalLight(0x6f84ba, 0.42);
  duskFill.position.set(18, 14, 20);
  scene.add(duskFill);

  // Overhanging dappled-leaf tree shadow caster outside sun-facing edge
  const shadowTree = new THREE.Group();
  shadowTree.position.set(-19.5, 0, -20.5);
  world.add(shadowTree);
  const treeBarkMat = new THREE.MeshStandardMaterial({ color: 0x2c2019, roughness: 0.94 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x1e381e, roughness: 0.88 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 8.2, 8), treeBarkMat);
  trunk.position.set(0, 4.1, 0);
  trunk.rotation.z = -0.15;
  trunk.castShadow = true;
  shadowTree.add(trunk);

  for (let i = 0; i < 12; i++) {
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 5.2, 6), treeBarkMat);
    branch.position.set(1.8 + (i % 3) * 1.2, 6.2 + (i % 4) * 0.45, -1.8 + i * 0.85);
    branch.rotation.z = -1.15;
    branch.rotation.y = (i - 6) * 0.16;
    branch.castShadow = true;
    shadowTree.add(branch);

    const cluster = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0 + (i % 2) * 0.35, 0), leafMat);
    cluster.position.set(3.8 + (i % 3) * 1.2, 6.5 + (i % 3) * 0.55, -1.8 + i * 0.85);
    cluster.scale.set(1.35, 0.45, 1.25);
    cluster.castShadow = true;
    shadowTree.add(cluster);
  }

  // ---------------------------------------------------------------------------
  // 3. Cached Shared 1024px PBR Materials, Soft Smoke Sprite & Contact Shadows
  // ---------------------------------------------------------------------------
  const softSmokeTex = createSoftSmokeTexture();

  const concretePBR = createConcretePBR(6, 5);
  const concreteMat = new THREE.MeshStandardMaterial({
    map: concretePBR.map,
    bumpMap: concretePBR.bumpMap,
    bumpScale: 0.035,
    roughnessMap: concretePBR.roughnessMap,
    roughness: 0.88,
    metalness: 0.02,
    envMapIntensity: 0.28
  });

  const roadPBR = createDhakaAsphaltPBR(10, 10);
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadPBR.map,
    bumpMap: roadPBR.bumpMap,
    bumpScale: 0.045,
    roughnessMap: roadPBR.roughnessMap,
    roughness: 0.82,
    metalness: 0.02,
    envMapIntensity: 0.30
  });

  const walkwayPBR = createWalkwayBrickPBR(6, 2);
  const walkwayMat = new THREE.MeshStandardMaterial({
    map: walkwayPBR.map,
    bumpMap: walkwayPBR.bumpMap,
    bumpScale: 0.04,
    roughnessMap: walkwayPBR.roughnessMap,
    roughness: 0.84,
    metalness: 0.02,
    envMapIntensity: 0.30
  });

  const grassMat = new THREE.MeshStandardMaterial({
    map: createGrassPBR(14, 14),
    roughness: 0.92,
    envMapIntensity: 0.25
  });

  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: concretePBR.map,
    bumpMap: concretePBR.bumpMap,
    bumpScale: 0.025,
    color: 0xa69f92,
    roughness: 0.84,
    envMapIntensity: 0.25
  });

  const curbMat = new THREE.MeshStandardMaterial({ map: createDhakaCurbTexture(14), roughness: 0.86, envMapIntensity: 0.25 });

  const brickPBR = createBrickPBR(8, 1);
  const brickMat = new THREE.MeshStandardMaterial({
    map: brickPBR.map,
    bumpMap: brickPBR.bumpMap,
    bumpScale: 0.04,
    roughnessMap: brickPBR.roughnessMap,
    roughness: 0.9,
    envMapIntensity: 0.28
  });

  const graffitiPBR = createDhakaWallGraffiti(2, 1);
  const graffitiWallMat = new THREE.MeshStandardMaterial({
    map: graffitiPBR.map,
    bumpMap: graffitiPBR.bumpMap,
    bumpScale: 0.03,
    roughnessMap: graffitiPBR.roughnessMap,
    roughness: 0.88,
    envMapIntensity: 0.28
  });

  const copingMat = new THREE.MeshStandardMaterial({ color: 0x766d61, roughness: 0.86, envMapIntensity: 0.25 });
  const tinPBR = createTinPBR(3, 2);
  const tinMat = new THREE.MeshStandardMaterial({
    map: tinPBR.map,
    bumpMap: tinPBR.bumpMap,
    bumpScale: 0.06,
    roughnessMap: tinPBR.roughnessMap,
    roughness: 0.78,
    metalness: 0.38,
    envMapIntensity: 0.45
  });

  const tankPBR = createTankPBR();
  const tankMat = new THREE.MeshStandardMaterial({
    map: tankPBR.map,
    bumpMap: tankPBR.bumpMap,
    bumpScale: 0.03,
    roughnessMap: tankPBR.roughnessMap,
    roughness: 0.55,
    metalness: 0.08,
    envMapIntensity: 0.45
  });

  const terraPBR = createTerracottaPBR();
  const terraMat = new THREE.MeshStandardMaterial({
    map: terraPBR.map,
    bumpMap: terraPBR.bumpMap,
    bumpScale: 0.03,
    roughness: 0.88,
    envMapIntensity: 0.28
  });

  const tireTreadPBR = createTireTreadPBR();
  const tireMat = new THREE.MeshStandardMaterial({
    map: tireTreadPBR.map,
    bumpMap: tireTreadPBR.bumpMap,
    bumpScale: 0.075,
    roughnessMap: tireTreadPBR.roughnessMap,
    roughness: 0.85,
    metalness: 0.02,
    envMapIntensity: 0.25
  });

  const coilFiberPBR = createCoilFiberTexture();
  const coilBodyMat = new THREE.MeshStandardMaterial({
    map: coilFiberPBR.map,
    bumpMap: coilFiberPBR.bumpMap,
    bumpScale: 0.025,
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.22
  });

  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x1b2b28,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    transparent: true,
    opacity: 0.88,
    envMapIntensity: 0.42
  });

  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: makeContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.86
  });
  const contactShadowGeo = new THREE.PlaneGeometry(1, 1);

  const softSmokeMat = new THREE.MeshBasicMaterial({
    map: softSmokeTex,
    color: 0xd9dcd2,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const sharedMats = new Set([
    treeBarkMat, leafMat, concreteMat, roadMat, walkwayMat, grassMat, sidewalkMat, curbMat,
    brickMat, graffitiWallMat, copingMat, tinMat, tankMat, terraMat, tireMat, coilBodyMat,
    waterMat, contactShadowMat, softSmokeMat
  ]);
  const sharedGeos = new Set([contactShadowGeo]);
  const sharedTextures = new Set([softSmokeTex]);

  function addContactShadow(parent, x, z, sx, sz = sx, y = 0.012) {
    const m = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.scale.set(sx, sz, 1);
    parent.add(m);
    return m;
  }

  // ---------------------------------------------------------------------------
  // 4. Realistic Multi-Story Dhaka Apartment Architecture (InstancedMesh)
  // ---------------------------------------------------------------------------
  const buildingSpecs = [];
  for (let i = 0; i < 140; i++) {
    const angle = (i / 140) * Math.PI * 2 + rng() * 0.08;
    const ring = i % 3;
    const dist = 31 + ring * 24 + rng() * 18;
    const bx = Math.cos(angle) * dist * 1.15;
    const bz = Math.sin(angle) * dist * 0.98;
    const bw = 5.2 + rng() * 6.0;
    const bd = 5.2 + rng() * 6.0;
    const bh = 12 + rng() * (ring === 0 ? 18 : ring === 1 ? 26 : 36);
    buildingSpecs.push({ x: bx, z: bz, w: bw, d: bd, h: bh, yBase: -14, near: ring === 0 });
  }

  const facadePBR = createDhakaApartmentFacadePBR(1, 2);
  const skylineBuildings = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: facadePBR.map,
      bumpMap: facadePBR.bumpMap,
      bumpScale: 0.05,
      roughnessMap: facadePBR.roughnessMap,
      roughness: 0.88,
      metalness: 0.02,
      envMapIntensity: 0.35
    }),
    buildingSpecs.length
  );
  skylineBuildings.frustumCulled = false;
  world.add(skylineBuildings);

  const neighborTanks = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.75, 0.75, 1.35, 12),
    new THREE.MeshStandardMaterial({ color: 0x0e4f7a, roughness: 0.55, envMapIntensity: 0.35 }),
    buildingSpecs.length
  );
  neighborTanks.frustumCulled = false;
  world.add(neighborTanks);

  const dummy = new THREE.Object3D();
  const palette = [0x8b7e72, 0x767a7e, 0x997f6c, 0x7c6a62, 0x868a82];
  const colorTmp = new THREE.Color();

  const darkGlassMatrices = [];
  const warmCurtainMatrices = [];
  const warmCurtainColors = [];
  const windowFrameMatrices = [];
  const balconyMatrices = [];
  const acUnitMatrices = [];

  for (let i = 0; i < buildingSpecs.length; i++) {
    const b = buildingSpecs[i];
    dummy.position.set(b.x, b.yBase + b.h * 0.5, b.z);
    dummy.scale.set(b.w, b.h, b.d);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    skylineBuildings.setMatrixAt(i, dummy.matrix);
    colorTmp.setHex(palette[Math.floor(rng() * palette.length)]);
    skylineBuildings.setColorAt(i, colorTmp);

    const topY = b.yBase + b.h;
    dummy.position.set(b.x + (rng() - 0.5) * b.w * 0.4, topY + 0.67, b.z + (rng() - 0.5) * b.d * 0.4);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    neighborTanks.setMatrixAt(i, dummy.matrix);

    const toCenterX = -b.x;
    const toCenterZ = -b.z;
    const useZFace = Math.abs(toCenterZ) >= Math.abs(toCenterX);
    const faceSign = useZFace ? Math.sign(toCenterZ) : Math.sign(toCenterX);
    const faceWidth = useZFace ? b.w : b.d;
    const faceRotY = useZFace ? (faceSign > 0 ? 0 : Math.PI) : (faceSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
    const cols = Math.max(1, Math.floor((faceWidth - 1.2) / 1.85));
    const floors = Math.max(2, Math.floor((b.h - 2.5) / 2.9));

    for (let fl = 0; fl < floors; fl++) {
      const wy = b.yBase + 2.6 + fl * 2.9;
      if (wy < -2.5) continue;

      // Concrete balcony slab + AC outdoor compressor unit on realistic floors
      if (b.near && fl > 0 && rng() < 0.55) {
        const bxPos = useZFace ? b.x : b.x + faceSign * (b.w * 0.5 + 0.42);
        const bzPos = useZFace ? b.z + faceSign * (b.d * 0.5 + 0.42) : b.z;
        const bm = new THREE.Matrix4();
        bm.makeRotationY(faceRotY);
        bm.scale(new THREE.Vector3(Math.min(3.4, faceWidth * 0.55), 0.18, 0.92));
        bm.setPosition(bxPos, wy - 0.68, bzPos);
        balconyMatrices.push(bm);

        if (rng() < 0.5) {
          const ax = useZFace ? bxPos + 1.15 : b.x + faceSign * (b.w * 0.5 + 0.24);
          const az = useZFace ? b.z + faceSign * (b.d * 0.5 + 0.24) : bzPos + 1.15;
          const am = new THREE.Matrix4();
          am.makeRotationY(faceRotY);
          am.setPosition(ax, wy - 0.3, az);
          acUnitMatrices.push(am);
        }
      }

      for (let c = 0; c < cols; c++) {
        const offsetAlong = (c - (cols - 1) * 0.5) * 1.65;
        const wx = useZFace ? b.x + offsetAlong : b.x + faceSign * (b.w * 0.5 + 0.03);
        const wz = useZFace ? b.z + faceSign * (b.d * 0.5 + 0.03) : b.z + offsetAlong;

        const fm = new THREE.Matrix4();
        fm.makeRotationY(faceRotY);
        fm.setPosition(wx, wy, wz);
        windowFrameMatrices.push(fm);

        // Only 15% of windows have subtle warm interior light/curtains; 85% are dark reflective glass!
        if (rng() < 0.15) {
          const wm = new THREE.Matrix4();
          wm.makeRotationY(faceRotY);
          wm.setPosition(wx + (useZFace ? 0 : faceSign * 0.02), wy, wz + (useZFace ? faceSign * 0.02 : 0));
          warmCurtainMatrices.push(wm);
          const warmth = 0.72 + rng() * 0.35;
          warmCurtainColors.push(new THREE.Color(1.0 * warmth, 0.72 * warmth, 0.38 * warmth));
        } else {
          const gm = new THREE.Matrix4();
          gm.makeRotationY(faceRotY);
          gm.setPosition(wx + (useZFace ? 0 : faceSign * 0.02), wy, wz + (useZFace ? faceSign * 0.02 : 0));
          darkGlassMatrices.push(gm);
        }
      }
    }
  }
  skylineBuildings.instanceMatrix.needsUpdate = true;
  if (skylineBuildings.instanceColor) skylineBuildings.instanceColor.needsUpdate = true;
  neighborTanks.instanceMatrix.needsUpdate = true;

  if (windowFrameMatrices.length > 0) {
    const windowFrames = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1.05, 1.38, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.78 }),
      windowFrameMatrices.length
    );
    windowFrames.frustumCulled = false;
    windowFrameMatrices.forEach((m, idx) => windowFrames.setMatrixAt(idx, m));
    windowFrames.instanceMatrix.needsUpdate = true;
    world.add(windowFrames);
  }

  if (darkGlassMatrices.length > 0) {
    const darkGlassWindows = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.86, 1.18),
      new THREE.MeshStandardMaterial({
        color: 0x0b1218,
        roughness: 0.15,
        metalness: 0.80,
        envMapIntensity: 0.45
      }),
      darkGlassMatrices.length
    );
    darkGlassWindows.frustumCulled = false;
    darkGlassMatrices.forEach((m, idx) => darkGlassWindows.setMatrixAt(idx, m));
    darkGlassWindows.instanceMatrix.needsUpdate = true;
    world.add(darkGlassWindows);
  }

  let warmCurtainWindows = null;
  if (warmCurtainMatrices.length > 0) {
    warmCurtainWindows = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.86, 1.18),
      new THREE.MeshStandardMaterial({
        color: 0x5c4224,
        emissive: 0xffaa44,
        emissiveIntensity: 0.45,
        roughness: 0.72,
        envMapIntensity: 0.25
      }),
      warmCurtainMatrices.length
    );
    warmCurtainWindows.frustumCulled = false;
    warmCurtainMatrices.forEach((m, idx) => {
      warmCurtainWindows.setMatrixAt(idx, m);
      warmCurtainWindows.setColorAt(idx, warmCurtainColors[idx]);
    });
    warmCurtainWindows.instanceMatrix.needsUpdate = true;
    if (warmCurtainWindows.instanceColor) warmCurtainWindows.instanceColor.needsUpdate = true;
    world.add(warmCurtainWindows);
  }

  if (balconyMatrices.length > 0) {
    const balconies = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: 0x55524d, roughness: 0.88, envMapIntensity: 0.25 }),
      balconyMatrices.length
    );
    balconies.frustumCulled = false;
    balconyMatrices.forEach((m, idx) => balconies.setMatrixAt(idx, m));
    balconies.instanceMatrix.needsUpdate = true;
    world.add(balconies);
  }

  if (acUnitMatrices.length > 0) {
    const acUnits = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.68, 0.48, 0.34),
      new THREE.MeshStandardMaterial({ color: 0x9aa09e, roughness: 0.65, envMapIntensity: 0.35 }),
      acUnitMatrices.length
    );
    acUnits.frustumCulled = false;
    acUnitMatrices.forEach((m, idx) => acUnits.setMatrixAt(idx, m));
    acUnits.instanceMatrix.needsUpdate = true;
    world.add(acUnits);
  }

  const beacons = [];
  const towerPositions = [[-58, -56, 36], [62, -48, 42], [-48, 66, 34], [54, 62, 38]];
  const towerMat = new THREE.MeshStandardMaterial({ color: 0x3b3e42, roughness: 0.7, metalness: 0.4 });
  for (let i = 0; i < towerPositions.length; i++) {
    const [tx, tz, th] = towerPositions[i];
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 1.15, th, 8), towerMat);
    mast.position.set(tx, th * 0.5 - 10, tz);
    world.add(mast);

    const beaconMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 0.15, 0.1) });
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), beaconMat);
    beacon.position.set(tx, th - 9.8, tz);
    world.add(beacon);
    beacons.push({ mat: beaconMat, phase: i * 1.4 });
  }

  // Subtle floating dust motes (tiny translucent particles)
  const moteCount = 80;
  const motes = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.018, 5, 4),
    new THREE.MeshBasicMaterial({ color: 0xffd7a8, transparent: true, opacity: 0.25 }),
    moteCount
  );
  motes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  motes.frustumCulled = false;
  world.add(motes);
  const moteData = [];
  for (let i = 0; i < moteCount; i++) {
    moteData.push({
      x: (rng() - 0.5) * 38,
      y: 0.4 + rng() * 7.5,
      z: (rng() - 0.5) * 32,
      phase: rng() * Math.PI * 2,
      speed: 0.3 + rng() * 0.5
    });
  }

  // ---------------------------------------------------------------------------
  // 5. Dynamic Level State
  // ---------------------------------------------------------------------------
  const dynamicGroup = new THREE.Group();
  world.add(dynamicGroup);

  const spots = [];
  const coils = [];
  const smokeData = [];
  const steamPuffs = [];
  const clothes = [];
  const larvaeRipples = [];
  let smokeInstanced = null;
  let rainInstanced = null;
  let rainDrops = [];
  let fanSpinRef = null;
  let fanOscRef = null;
  const fanPos = new THREE.Vector3(11.5, 0, 4.2);
  let hasPedestalFan = false;
  let metroTrainGroup = null;
  let metroTrainX = -32;
  let generatorMeshRef = null;
  let genLedGreen = null;
  let genLedRed = null;
  let currentCoilCfg = { radiusBottom: 1.3, radiusTop: 2.3, height: 3.8, dps: 12 };

  // Finale Swarm Cutscene state
  let finaleSwarmMesh = null;
  let finaleSwarmData = [];
  const eggRaftMeshes = [];

  let activeWindConfig = { gustStrength: 0, gustInterval: 99, gustDuration: 0, ambientBreeze: 0.35 };
  let windGustTimer = 4.0;
  let windGustActive = 0;
  const windDir = new THREE.Vector3(-0.85, 0, 0.52).normalize();
  const currentGustVec = new THREE.Vector3();

  function addDynBox(parent, x, y, z, w, h, d, mat, { cast = true, receive = true, surface = true, camBlock = true } = {}) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    parent.add(mesh);
    if (surface) surfaceColliders.push(mesh);
    if (camBlock) cameraColliders.push(mesh);
    return mesh;
  }

  function addDynCyl(parent, x, y, z, rTop, rBot, h, mat, seg = 24, { cast = true, receive = true, surface = true, camBlock = false } = {}) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    parent.add(mesh);
    if (surface) surfaceColliders.push(mesh);
    if (camBlock) cameraColliders.push(mesh);
    return mesh;
  }

  function addWarmBulb(parent, x, y, z, intensity = 10, distance = 14) {
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 10, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.9, 0.65) })
    );
    bulb.position.set(x, y, z);
    parent.add(bulb);

    const light = new THREE.PointLight(0xffaa33, intensity, distance, 1.85);
    light.position.set(x, y - 0.12, z);
    parent.add(light);
    return light;
  }

  function buildVolumetricGodRays(sunDirArr) {
    const rayShaderMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(0xffb366) },
        uOpacity: { value: 0.08 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        void main() {
          float edgeX = sin(vUv.x * 3.14159265);
          edgeX = pow(max(0.0, edgeX), 2.1);
          float fadeY = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
          float alpha = edgeX * fadeY * uOpacity;
          gl_FragColor = vec4(uColor * alpha, alpha);
        }
      `
    });

    const dir = new THREE.Vector3(...sunDirArr).normalize();
    const rayOffsets = [
      [-15, 7.2, -13],
      [-7, 7.8, -15],
      [1, 7.4, -13],
      [-12, 6.8, -3]
    ];
    for (let i = 0; i < rayOffsets.length; i++) {
      const [rx, ry, rz] = rayOffsets[i];
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 21), rayShaderMat);
      shaft.position.set(rx, ry, rz);
      shaft.rotation.y = Math.atan2(dir.x, dir.z) + 0.22 * (i % 2 ? 1 : -1);
      shaft.rotation.z = -0.56;
      shaft.rotation.x = 0.22;
      dynamicGroup.add(shaft);
    }
  }

  function buildCoconutPalm(parent, x, z, height = 8.4, lean = 0.14) {
    const palm = new THREE.Group();
    palm.position.set(x, 0, z);
    parent.add(palm);

    const palmBark = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.94 });
    const palmLeaf = new THREE.MeshStandardMaterial({ color: 0x264a20, roughness: 0.85, side: THREE.DoubleSide });

    const segs = 7;
    const segH = height / segs;
    let cx = 0;
    let cy = 0;
    for (let i = 0; i < segs; i++) {
      const rB = 0.34 - (i / segs) * 0.14;
      const rT = rB - 0.02;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rT, rB, segH + 0.06, 9), palmBark);
      m.position.set(cx + lean * 0.18, cy + segH * 0.5, 0);
      m.rotation.z = -lean * 0.12 * (i + 1);
      m.castShadow = true;
      palm.add(m);
      cx += lean * 0.18;
      cy += segH;
    }

    const crown = new THREE.Group();
    crown.position.set(cx, cy, 0);
    palm.add(crown);
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2;
      const frondGroup = new THREE.Group();
      frondGroup.rotation.y = ang;
      frondGroup.rotation.z = -0.35 - (i % 2) * 0.14;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, 0.58), palmLeaf);
      blade.position.set(1.3, 0, 0);
      blade.castShadow = true;
      frondGroup.add(blade);
      const tip = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.035, 0.42), palmLeaf);
      tip.position.set(2.9, -0.32, 0);
      tip.rotation.z = -0.45;
      tip.castShadow = true;
      frondGroup.add(tip);
      crown.add(frondGroup);
    }
    return palm;
  }

  function buildLeafyTree(parent, x, z, scale = 1.0) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.scale.setScalar(scale);
    parent.add(tree);

    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 5.2, 8), treeBarkMat);
    t.position.y = 2.6;
    t.castShadow = true;
    tree.add(t);

    const canopyOffsets = [
      [0, 5.6, 0, 2.2],
      [-1.4, 5.1, 0.8, 1.65],
      [1.3, 5.2, -0.7, 1.75],
      [0.4, 6.4, 0.6, 1.55],
      [-0.6, 4.9, -1.2, 1.55]
    ];
    for (const [lx, ly, lz, rad] of canopyOffsets) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), leafMat);
      puff.position.set(lx, ly, lz);
      puff.scale.set(1.18, 0.82, 1.15);
      puff.castShadow = true;
      tree.add(puff);
    }
    return tree;
  }

  function buildCNGRickshaw(x, z, rotY = 0.28) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    dynamicGroup.add(g);

    addContactShadow(g, 0, 0, 4.6, 2.9, 0.014);
    const cngPBR = createCNGBodyPBR();
    const greenMat = new THREE.MeshStandardMaterial({
      map: cngPBR.map,
      roughnessMap: cngPBR.roughnessMap,
      roughness: 1.0,
      metalness: 0.35,
      envMapIntensity: 1.25
    });
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0x161918, roughness: 0.85 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd0d8dc, roughness: 0.18, metalness: 0.88, envMapIntensity: 1.4 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xdbeeff, roughness: 0.12, transparent: true, opacity: 0.45, envMapIntensity: 1.25 });

    // Lower body + curved front cowl + rear passenger hood
    addDynBox(g, 0, 0.62, 0, 1.56, 0.62, 2.68, greenMat, { camBlock: true });
    addDynBox(g, 0, 1.25, 0.35, 1.48, 0.68, 1.75, greenMat, { camBlock: true });
    addDynBox(g, 0, 1.72, 0.12, 1.58, 0.16, 2.42, canopyMat, { camBlock: true });

    // Windshield pane & pillar bars
    addDynBox(g, 0, 1.32, -0.84, 1.26, 0.56, 0.04, glassMat, { surface: false, camBlock: false });
    for (const sx of [-0.68, 0.68]) {
      addDynCyl(g, sx, 1.32, -0.84, 0.03, 0.03, 0.85, canopyMat, 8, { surface: false });
    }

    // Diamond wire-mesh grilles on doors
    const grilleMat = new THREE.MeshStandardMaterial({ color: 0x1f2622, wireframe: true });
    for (const sx of [-0.77, 0.77]) {
      const sideGrille = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.6, 8, 5), grilleMat);
      sideGrille.position.set(sx, 1.25, 0.28);
      sideGrille.rotation.y = Math.PI / 2;
      g.add(sideGrille);
    }

    // Front mudguard nose + glowing chrome headlight + amber indicators
    const nose = addDynCyl(g, 0, 0.68, -1.26, 0.42, 0.52, 0.76, greenMat, 14, { camBlock: false });
    nose.scale.set(1, 1, 0.7);
    const chromeRing = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.1, 14), chromeMat);
    chromeRing.rotation.x = Math.PI / 2;
    chromeRing.position.set(0, 0.68, -1.56);
    g.add(chromeRing);
    const headlight = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 2.2, 1.3) })
    );
    headlight.position.set(0, 0.68, -1.59);
    g.add(headlight);
    for (const ix of [-0.52, 0.52]) {
      const ind = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.07, 0.08),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.0, 0.2) })
      );
      ind.position.set(ix, 0.92, -1.32);
      g.add(ind);
    }

    // Yellow Rear Bumper Sticker ("C.N.G চালিত / মা বাবার দোয়া")
    const rearPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 0.58),
      new THREE.MeshStandardMaterial({ map: createCNGRearTexture(), roughness: 0.42 })
    );
    rearPlate.position.set(0, 0.92, 1.35);
    g.add(rearPlate);

    for (const [wx, wz] of [[0, -1.2], [-0.78, 0.92], [0.78, 0.92]]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.18, 16), tireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.28, wz);
      wheel.castShadow = true;
      g.add(wheel);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.2, 10), chromeMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(wx, 0.28, wz);
      g.add(rim);
    }

    obstacleBoxes.push({ minX: x - 1.5, maxX: x + 1.5, minZ: z - 1.8, maxZ: z + 1.8, maxY: 1.9 });
  }

  function buildCycleRickshaw(x, z, rotY = -0.35) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    dynamicGroup.add(g);
    addContactShadow(g, 0, 0, 3.8, 2.4, 0.014);

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x224d3b, roughness: 0.55, metalness: 0.45 });
    const hoodMat = new THREE.MeshStandardMaterial({ color: 0xa81f2c, roughness: 0.72 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x165e39, roughness: 0.78 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd2dadc, roughness: 0.25, metalness: 0.85 });

    // Passenger bench & folded iconic patterned rickshaw hood
    addDynBox(g, 0, 0.72, 0.35, 1.18, 0.14, 0.78, seatMat);
    addDynBox(g, 0, 1.25, 0.65, 1.22, 0.92, 0.22, hoodMat);
    addDynBox(g, 0, 1.72, 0.32, 1.24, 0.16, 0.85, hoodMat);
    // Front bicycle frame & saddle
    addDynCyl(g, 0, 0.72, -0.65, 0.03, 0.03, 1.15, frameMat, 8, { surface: false });
    addDynCyl(g, 0, 1.08, -0.95, 0.03, 0.03, 0.72, chromeMat, 8, { surface: false });
    addDynBox(g, 0, 1.42, -0.95, 0.58, 0.04, 0.04, chromeMat, { surface: false });
    // Spoked wheels
    for (const [wx, wz, r] of [[0, -1.05, 0.42], [-0.66, 0.45, 0.44], [0.66, 0.45, 0.44]]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(r, 0.04, 8, 22), tireMat);
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(wx, r, wz);
      wheel.castShadow = true;
      g.add(wheel);
    }
    obstacleBoxes.push({ minX: x - 1.2, maxX: x + 1.2, minZ: z - 1.4, maxZ: z + 1.2, maxY: 1.8 });
  }

  function buildOverbridgeSilhouette(zPos = -21.0) {
    const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x165e39, roughness: 0.58, metalness: 0.3 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(54, 0.55, 2.8), bridgeMat);
    deck.position.set(0, 5.8, zPos);
    deck.castShadow = true;
    dynamicGroup.add(deck);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(54, 0.18, 3.3), bridgeMat);
    roof.position.set(0, 8.65, zPos);
    roof.castShadow = true;
    dynamicGroup.add(roof);
    for (let x = -24; x <= 24; x += 4.4) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.85, 0.16), bridgeMat);
      post.position.set(x, 7.22, zPos + 1.25);
      dynamicGroup.add(post);
    }
    for (const px of [-17.5, 17.5]) {
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 6.2, 12), bridgeMat);
      pier.position.set(px, 3.0, zPos);
      dynamicGroup.add(pier);
    }
  }

  // Soft Gaussian steam puffs (NO bubble spheres!)
  function buildDhakaElectricLines(zPos = -8.6, poleXs = [-16.5, -2.5, 11.5]) {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x6f6e6a, roughness: 0.88, envMapIntensity: 0.22 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x3b4045, roughness: 0.55, metalness: 0.55 });
    const insulMat = new THREE.MeshStandardMaterial({ color: 0xd9d8d0, roughness: 0.35 });
    const wireMat = new THREE.MeshStandardMaterial({ color: 0x101214, roughness: 0.85 });

    for (const px of poleXs) {
      addContactShadow(dynamicGroup, px, zPos, 0.85, 0.85, 0.012);
      addDynCyl(dynamicGroup, px, 3.6, zPos, 0.14, 0.21, 7.2, poleMat, 10, { surface: false });
      // Cross arm & ceramic insulators
      addDynBox(dynamicGroup, px, 6.75, zPos, 0.12, 0.12, 1.5, steelMat, { surface: false, camBlock: false });
      for (const iz of [-0.55, 0, 0.55]) {
        const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.16, 8), insulMat);
        ins.position.set(px, 6.88, zPos + iz);
        dynamicGroup.add(ins);
      }
      // Cable-TV / Distribution junction box
      addDynBox(dynamicGroup, px + 0.18, 4.6, zPos, 0.32, 0.44, 0.24, steelMat, { surface: false, camBlock: false });
    }

    // Sagging catenary black power & internet cables between consecutive poles
    for (let i = 0; i < poleXs.length - 1; i++) {
      const xA = poleXs[i];
      const xB = poleXs[i + 1];
      const xMid = (xA + xB) * 0.5;
      for (const [zOff, yTop, sag] of [
        [-0.55, 6.92, 0.72],
        [0, 6.92, 0.85],
        [0.55, 6.92, 0.65],
        [0.08, 4.7, 0.95]
      ]) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(xA, yTop, zPos + zOff),
          new THREE.Vector3(xMid, yTop - sag, zPos + zOff + 0.05),
          new THREE.Vector3(xB, yTop, zPos + zOff)
        ]);
        const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.022, 5, false), wireMat);
        dynamicGroup.add(wire);
      }
    }
  }

  function addSteamEmitter(parent, x, y, z) {
    const puffGeo = new THREE.PlaneGeometry(0.7, 0.7);
    for (let i = 0; i < 7; i++) {
      const puff = new THREE.Mesh(puffGeo, softSmokeMat);
      puff.position.set(x, y, z);
      parent.add(puff);
      steamPuffs.push({ mesh: puff, baseX: x, baseY: y, baseZ: z, phase: i * 0.85 });
    }
  }

  // ---------------------------------------------------------------------------
  // 6. Breeding Containers & Soft Gaussian Coil Smoke
  // ---------------------------------------------------------------------------
  const OUTDOOR_POT_LAYOUTS = [
    { x: -12.5, z: 10.2, kind: 'flower pot' },
    { x: 4.8, z: -1.2, kind: 'flower pot' },
    { x: 16.2, z: 9.6, kind: 'flower pot' },
    { x: -4.5, z: 11.8, kind: 'discarded tire' },
    { x: 8.6, z: 12.6, kind: 'discarded tire' },
    { x: -13.6, z: -2.6, kind: 'flower pot' }
  ];

  const BIRIYANI_POT_LAYOUTS = [
    { x: 9.8, z: -10.5, kind: 'water drum' }, // Blue plastic drum right outside Haji Nanna (Image 6!)
    { x: 7.4, z: -9.8, kind: 'water bucket' },
    { x: -12.5, z: 10.2, kind: 'flower pot' },
    { x: -3.5, z: 11.8, kind: 'discarded tire' },
    { x: 14.2, z: 8.6, kind: 'flower pot' }
  ];

  const PARK_POT_LAYOUTS = [
    { x: -11.5, z: 9.2, kind: 'flower pot' },
    { x: 4.8, z: -0.5, kind: 'flower pot' },
    { x: 14.8, z: 8.4, kind: 'water bucket' },
    { x: -5.2, z: 11.4, kind: 'discarded tire' },
    { x: 8.5, z: -9.2, kind: 'flower pot' }
  ];

  const OUTDOOR_COIL_LAYOUTS = [
    new THREE.Vector3(-7.2, 0.02, 3.8),
    new THREE.Vector3(7.4, 0.02, -5.8),
    new THREE.Vector3(-1.4, 0.02, -10.4),
    new THREE.Vector3(14.5, 0.02, 1.4),
    new THREE.Vector3(-14.5, 0.02, 4.5),
    new THREE.Vector3(2.2, 0.02, 8.8)
  ];

  function makeBreedingSpot(x, z, kind, yBase = 0) {
    const g = new THREE.Group();
    g.position.set(x, yBase, z);
    dynamicGroup.add(g);

    let waterY = yBase + 0.66;
    if (kind === 'discarded tire') {
      addContactShadow(g, 0, 0, 1.95, 1.95, 0.011);
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.24, 20, 44), tireMat);
      tire.rotation.x = Math.PI / 2;
      tire.position.y = 0.24;
      tire.castShadow = true;
      tire.receiveShadow = true;
      g.add(tire);
      surfaceColliders.push(tire);
      // Molded inner sidewall bead ridge
      const bead = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.045, 10, 36), tireMat);
      bead.rotation.x = Math.PI / 2;
      bead.position.y = 0.38;
      g.add(bead);
      waterY = yBase + 0.22;
      obstacleCircles.push({ x, z, radius: 1.0, maxY: yBase + 0.55 });
    } else if (kind === 'water drum') {
      addContactShadow(g, 0, 0, 1.45, 1.45, 0.012);
      const drumMat = new THREE.MeshStandardMaterial({ color: 0x0f6ba3, roughness: 0.34, metalness: 0.08, envMapIntensity: 1.25 });
      addDynCyl(g, 0, 0.52, 0, 0.45, 0.45, 1.04, drumMat, 24);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.035, 8, 24), drumMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 1.04;
      g.add(rim);
      waterY = yBase + 0.96;
      obstacleCircles.push({ x, z, radius: 0.65, maxY: yBase + 1.15 });
    } else if (kind === 'water bucket') {
      addContactShadow(g, 0, 0, 1.25, 1.25, 0.011);
      const bucketMat = new THREE.MeshStandardMaterial({ color: 0x1678ad, roughness: 0.38, envMapIntensity: 1.2 });
      addDynCyl(g, 0, 0.34, 0, 0.48, 0.38, 0.68, bucketMat, 24);
      waterY = yBase + 0.62;
      obstacleCircles.push({ x, z, radius: 0.6, maxY: yBase + 0.75 });
    } else {
      addContactShadow(g, 0, 0, 1.45, 1.45, 0.011);
      addDynCyl(g, 0, 0.36, 0, 0.66, 0.46, 0.72, terraMat, 28);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.07, 10, 28), terraMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.72;
      rim.castShadow = true;
      g.add(rim);
      surfaceColliders.push(rim);
      const leafMatLocal = new THREE.MeshStandardMaterial({ color: 0x3b5c34, roughness: 0.78 });
      for (let i = 0; i < 3; i++) {
        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), leafMatLocal);
        leaf.scale.set(0.7, 0.22, 1.8);
        leaf.position.set(-0.26 + i * 0.25, 0.76, i % 2 ? 0.14 : -0.14);
        leaf.rotation.y = i * 1.1;
        g.add(leaf);
      }
      waterY = yBase + 0.66;
      obstacleCircles.push({ x, z, radius: 0.85, maxY: yBase + 0.9 });
    }

    const waterR = kind === 'water drum' ? 0.41 : kind === 'water bucket' ? 0.44 : 0.56;
    const water = new THREE.Mesh(new THREE.CircleGeometry(waterR, 24), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = waterY - yBase;
    g.add(water);
    surfaceColliders.push(water);

    // Subtle floating larvae surface ripples inside murky stagnant rainwater
    const lrMat = new THREE.MeshBasicMaterial({ color: 0x3b5954, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false });
    for (let k = 0; k < 2; k++) {
      const lr = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.08, 16), lrMat.clone());
      lr.rotation.x = -Math.PI / 2;
      lr.position.set((k - 0.5) * 0.22, waterY - yBase + 0.005, (k % 2 ? 0.14 : -0.14));
      g.add(lr);
      larvaeRipples.push({ mesh: lr, phase: rng() * 6.0 });
    }

    const markerY = waterY - yBase + 0.82;
    const marker = makeSpriteLabel('BREEDING SPOT', '#dff6c6', '#3d2818');
    marker.position.set(0, markerY, 0);
    g.add(marker);

    const laidMarker = makeSpriteLabel('EGGS LAID ✓', '#b8ff9e', '#14361d');
    laidMarker.position.set(0, markerY, 0);
    laidMarker.visible = false;
    g.add(laidMarker);

    const eggRaft = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 10, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 2.6, 1.0) })
    );
    eggRaft.scale.set(1.5, 0.25, 1.1);
    eggRaft.position.set(0, waterY - yBase + 0.02, 0);
    eggRaft.visible = false;
    g.add(eggRaft);
    eggRaftMeshes.push(eggRaft);

    spots.push({
      group: g,
      water,
      marker,
      laidMarker,
      eggRaft,
      x,
      z,
      yBase,
      waterY,
      kind,
      active: true,
      eggsLaid: false,
      respawnTimer: 0
    });
  }

  function spawnCoilAt(index, coilCfg, layouts) {
    const pos = layouts[index % layouts.length];
    const g = new THREE.Group();
    g.position.copy(pos);
    dynamicGroup.add(g);

    addContactShadow(g, 0, 0, 1.25, 1.25, 0.01);
    const trayMat = new THREE.MeshStandardMaterial({ color: 0x454a4d, roughness: 0.42, metalness: 0.65, envMapIntensity: 0.45 });
    const ashMat = new THREE.MeshStandardMaterial({ color: 0x9aa097, roughness: 0.96, metalness: 0.0 });
    addDynCyl(g, 0, 0.03, 0, 0.50, 0.52, 0.06, trayMat, 24);
    addDynCyl(g, 0, 0.11, 0, 0.02, 0.04, 0.14, trayMat, 8, { surface: false });

    // True Archimedean multi-turn spiral coil
    const spiralPts = [];
    const turns = 3.2;
    const steps = 64;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const a = t * turns * Math.PI * 2;
      const r = 0.07 + t * 0.34;
      spiralPts.push(new THREE.Vector3(Math.cos(a) * r, 0.16, Math.sin(a) * r));
    }
    const spiralCurve = new THREE.CatmullRomCurve3(spiralPts);
    const spiral = new THREE.Mesh(new THREE.TubeGeometry(spiralCurve, 72, 0.028, 7, false), coilBodyMat);
    spiral.castShadow = true;
    g.add(spiral);

    // Grey burnt ash tip + tiny pinpoint glowing orange ember
    const endPt = spiralPts[spiralPts.length - 1];
    const ashTip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.075, 8), ashMat);
    ashTip.position.set(endPt.x + 0.025, 0.16, endPt.z + 0.02);
    ashTip.rotation.z = Math.PI * 0.48;
    g.add(ashTip);

    const ember = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xff4518, emissive: 0xff5a1f, emissiveIntensity: 2.0 })
    );
    ember.position.set(endPt.x + 0.008, 0.162, endPt.z);
    g.add(ember);

    const emberLight = new THREE.PointLight(0xff5a1f, 0.9, 2.8, 2);
    emberLight.position.set(endPt.x, 0.24, endPt.z);
    g.add(emberLight);

    const coilIdx = coils.length;
    coils.push({
      pos: pos.clone(),
      ember,
      emberLight,
      radiusBottom: coilCfg.radiusBottom,
      radiusTop: coilCfg.radiusTop,
      height: coilCfg.height,
      dps: coilCfg.dps
    });

    for (let k = 0; k < 26; k++) {
      smokeData.push({
        coilIndex: coilIdx,
        phase: rng() * 10,
        speed: 0.4 + rng() * 0.4,
        angleOffset: rng() * Math.PI * 2,
        radialBase: 0.1 + rng() * 0.26
      });
    }
  }

  function rebuildSmokeInstancedMesh() {
    if (smokeInstanced) {
      dynamicGroup.remove(smokeInstanced);
      smokeInstanced.geometry.dispose();
      smokeInstanced = null;
    }
    if (smokeData.length === 0) return;
    // Soft Gaussian radial billboarded smoke quads (NO sphere bubbles!)
    smokeInstanced = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.95, 0.95),
      softSmokeMat,
      smokeData.length
    );
    smokeInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    smokeInstanced.frustumCulled = false;
    dynamicGroup.add(smokeInstanced);
  }

  function addEndlessCoil() {
    if (coils.length >= OUTDOOR_COIL_LAYOUTS.length) return false;
    spawnCoilAt(coils.length, currentCoilCfg, OUTDOOR_COIL_LAYOUTS);
    rebuildSmokeInstancedMesh();
    return true;
  }

  // ---------------------------------------------------------------------------
  // 7. Theme Builders & Clean Disposal
  // ---------------------------------------------------------------------------
  function cleanupDynamicLevel() {
    disposeHierarchy(dynamicGroup, sharedMats, sharedGeos, sharedTextures);
    dynamicGroup.clear();
    surfaceColliders.length = 0;
    cameraColliders.length = 0;
    obstacleBoxes.length = 0;
    obstacleCircles.length = 0;
    spots.length = 0;
    coils.length = 0;
    smokeData.length = 0;
    steamPuffs.length = 0;
    clothes.length = 0;
    larvaeRipples.length = 0;
    eggRaftMeshes.length = 0;
    smokeInstanced = null;
    rainInstanced = null;
    rainDrops = [];
    finaleSwarmMesh = null;
    finaleSwarmData = [];
    fanSpinRef = null;
    fanOscRef = null;
    hasPedestalFan = false;
    metroTrainGroup = null;
    metroTrainX = -32;
    generatorMeshRef = null;
    genLedGreen = null;
    genLedRed = null;
    windGustActive = 0;
    currentGustVec.set(0, 0, 0);
  }

  // LEVEL 01: Dhaka Sunset Rooftop & Lush Coconut Palms / Leafy Trees
  function buildRooftopArena() {
    addDynBox(dynamicGroup, 0, -0.35, 0, 44, 0.7, 36, concreteMat, { cast: false, receive: true });
    addDynBox(dynamicGroup, 0, 0.725, -17.7, 44, 1.45, 0.65, brickMat);
    addDynBox(dynamicGroup, 0, 0.725, 17.7, 44, 1.45, 0.65, brickMat);
    addDynBox(dynamicGroup, -21.7, 0.725, 0, 0.65, 1.45, 36, brickMat);
    addDynBox(dynamicGroup, 21.7, 0.725, 0, 0.65, 1.45, 36, brickMat);
    addDynBox(dynamicGroup, 0, 1.53, -17.7, 44.3, 0.16, 0.82, copingMat);
    addDynBox(dynamicGroup, 0, 1.53, 17.7, 44.3, 0.16, 0.82, copingMat);
    addDynBox(dynamicGroup, -21.7, 1.53, 0, 0.82, 0.16, 36.3, copingMat);
    addDynBox(dynamicGroup, 21.7, 1.53, 0, 0.82, 0.16, 36.3, copingMat);

    // Chilerkotha Shed
    const shed = new THREE.Group();
    shed.position.set(-15, 0, -12);
    dynamicGroup.add(shed);
    addDynBox(shed, 0, 1.45, 0, 6.2, 2.9, 5.2, brickMat);
    addDynBox(shed, 0, 3.04, 0, 7.0, 0.16, 6.0, tinMat).rotation.z = 0.045;
    addWarmBulb(shed, 1.4, 2.35, 2.85, 11, 14);
    obstacleBoxes.push({ minX: -18.5, maxX: -11.5, minZ: -15.0, maxZ: -9.0, maxY: 3.3 });

    // Blue Gazi Tank
    const tank = new THREE.Group();
    tank.position.set(13.2, 0, -11.2);
    dynamicGroup.add(tank);
    addContactShadow(tank, 0, 0, 4.8, 4.8, 0.012);
    addDynBox(tank, 0, 0.26, 0, 3.8, 0.52, 3.8, brickMat);
    addDynCyl(tank, 0, 1.68, 0, 1.92, 1.92, 2.35, tankMat, 36, { camBlock: true });
    addDynCyl(tank, 0, 2.92, 0, 1.72, 1.9, 0.22, new THREE.MeshStandardMaterial({ color: 0x0b5079, roughness: 0.35 }), 28);
    obstacleCircles.push({ x: 13.2, z: -11.2, radius: 2.35, maxY: 3.3 });

    // Clothesline & Pedestal Fan
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x2a2f32, roughness: 0.65, metalness: 0.5 });
    addDynCyl(dynamicGroup, -11.5, 2.25, -7.2, 0.05, 0.06, 4.5, poleMat, 10, { surface: false });
    addDynCyl(dynamicGroup, 4.5, 2.25, -7.2, 0.05, 0.06, 4.5, poleMat, 10, { surface: false });
    const ropeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-11.5, 4.35, -7.2),
      new THREE.Vector3(-3.5, 3.92, -7.2),
      new THREE.Vector3(4.5, 4.35, -7.2)
    ]);
    dynamicGroup.add(new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 20, 0.022, 6, false), poleMat));
    const garmentColors = [0x8b2936, 0x275f4d, 0xb89c78, 0x3f4578, 0xa85232];
    for (let i = 0; i < 5; i++) {
      const pivot = new THREE.Group();
      pivot.position.copy(ropeCurve.getPoint(0.14 + i * 0.18));
      dynamicGroup.add(pivot);
      const cloth = new THREE.Mesh(
        new THREE.PlaneGeometry(1.25, 1.75, 4, 6),
        new THREE.MeshStandardMaterial({ color: garmentColors[i % 5], roughness: 0.92, side: THREE.DoubleSide })
      );
      cloth.position.y = -0.88;
      cloth.castShadow = true;
      pivot.add(cloth);
      clothes.push({ pivot, phase: i * 1.15 });
    }

    hasPedestalFan = true;
    const fanG = new THREE.Group();
    fanG.position.copy(fanPos);
    dynamicGroup.add(fanG);
    addContactShadow(fanG, 0, 0, 1.25, 1.25, 0.011);
    addDynCyl(fanG, 0, 0.08, 0, 0.42, 0.48, 0.14, poleMat, 16);
    addDynCyl(fanG, 0, 0.82, 0, 0.07, 0.11, 1.48, poleMat, 12, { surface: false });
    fanOscRef = new THREE.Group();
    fanOscRef.position.set(0, 1.68, 0);
    fanG.add(fanOscRef);
    fanOscRef.add(new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.032, 8, 24), poleMat));
    fanSpinRef = new THREE.Group();
    fanOscRef.add(fanSpinRef);
    for (let i = 0; i < 4; i++) {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.48, 0.03), poleMat);
      bl.rotation.z = (i * Math.PI) / 2;
      bl.position.set(Math.cos((i * Math.PI) / 2) * 0.25, Math.sin((i * Math.PI) / 2) * 0.25, 0);
      fanSpinRef.add(bl);
    }
    obstacleCircles.push({ x: fanPos.x, z: fanPos.z, radius: 0.65, maxY: 2.2 });

    // Lush surrounding Coconut Palms & Neem/Krishnachura Trees casting real rooftop leaf shadows
    buildCoconutPalm(dynamicGroup, -23.5, -18.5, 9.5, 0.16);
    buildCoconutPalm(dynamicGroup, -14.0, -21.5, 10.2, 0.12);
    buildCoconutPalm(dynamicGroup, 21.5, -19.5, 9.2, -0.14);
    buildLeafyTree(dynamicGroup, -24.2, -5.5, 1.35);
    buildLeafyTree(dynamicGroup, -3.5, -22.5, 1.4);
    buildLeafyTree(dynamicGroup, 24.0, 2.5, 1.25);
  }

  // LEVEL 02: Footpath Fuchka Cart, Green CNG & Bengali Graffiti Wall (Images 1 & 7)
  function buildFuchkaStreetArena() {
    addDynBox(dynamicGroup, 0, -0.35, 0, 44, 0.7, 36, roadMat, { cast: false, receive: true });
    addDynBox(dynamicGroup, 0, 1.45, -17.7, 44, 2.9, 0.65, graffitiWallMat);
    addDynBox(dynamicGroup, 0, 0.9, 17.7, 44, 1.8, 0.65, brickMat);
    addDynBox(dynamicGroup, -21.7, 0.9, 0, 0.65, 1.8, 36, brickMat);
    addDynBox(dynamicGroup, 21.7, 0.9, 0, 0.65, 1.8, 36, brickMat);

    // Brick pilasters on graffiti wall (Image 1)
    for (const px of [-16, -5.5, 5.5, 16]) {
      addDynBox(dynamicGroup, px, 1.55, -17.35, 0.85, 3.1, 0.45, brickMat);
    }

    // Brick-paved sidewalk & black-and-white curbs
    addDynBox(dynamicGroup, 0, 0.09, -11.8, 43, 0.18, 6.6, walkwayMat, { cast: false, receive: true });
    addDynBox(dynamicGroup, 0, 0.11, -8.4, 43, 0.22, 0.34, curbMat, { camBlock: false });

    // Background institutional Dhaka building behind the graffiti wall (Image 1)
    const facadeMat = new THREE.MeshStandardMaterial({ color: 0xa8927b, roughness: 0.85 });
    const winDark = new THREE.MeshStandardMaterial({ color: 0x1d2329, roughness: 0.3, metalness: 0.2 });
    addDynBox(dynamicGroup, -8, 6.8, -26, 28, 13.6, 5, facadeMat, { surface: false, camBlock: false });
    for (let px = -19; px <= 3; px += 4.2) {
      addDynBox(dynamicGroup, px, 6.8, -23.3, 0.75, 13.2, 0.55, facadeMat, { surface: false, camBlock: false });
    }
    for (let fl = 0; fl < 3; fl++) {
      for (let wc = -17; wc <= 1; wc += 4.2) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 0.2), winDark);
        w.position.set(wc, 3.4 + fl * 3.8, -23.4);
        dynamicGroup.add(w);
      }
    }

    buildOverbridgeSilhouette(-21.2);
    buildCNGRickshaw(-11.2, -3.5, 0.32);

    // Warm Tungsten-lit Multi-Part Fuchka & Chotpoti Van Cart
    const cart = new THREE.Group();
    cart.position.set(2.2, 0.18, -10.8);
    dynamicGroup.add(cart);
    addContactShadow(cart, 0, 0, 4.8, 3.0, 0.015);

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x164a2a, roughness: 0.62 });
    const woodTrimMat = new THREE.MeshStandardMaterial({ color: 0x4b2f1c, roughness: 0.78 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xeaf8fc, roughness: 0.08, transmission: 0.45, transparent: true, opacity: 0.48, envMapIntensity: 0.5 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xd4dcdf, roughness: 0.18, metalness: 0.88, envMapIntensity: 0.6 });
    const chromeRimMat = new THREE.MeshStandardMaterial({ color: 0xcfd6da, roughness: 0.22, metalness: 0.85, envMapIntensity: 0.5 });

    // Behind cart: Shuttered Dhaka shop + crimson delivery banner header
    addDynBox(cart, 0, 1.5, -2.5, 7.2, 3.0, 0.4, tinMat, { surface: false });
    addDynBox(cart, 0, 2.75, -2.25, 7.2, 0.75, 0.12, new THREE.MeshStandardMaterial({ color: 0xa11a1f, roughness: 0.55 }), { surface: false });

    // Detailed van skirt, counter slab & wooden fascia trim
    addDynBox(cart, 0, 0.72, 0, 3.4, 0.86, 1.55, new THREE.MeshStandardMaterial({ map: createFuchkaCartTexture('side'), roughness: 0.55 }));
    addDynBox(cart, 0, 1.18, 0, 3.55, 0.08, 1.68, woodTrimMat, { camBlock: false });
    const topSign = addDynBox(cart, 0, 2.28, 0.74, 3.4, 0.48, 0.08, new THREE.MeshStandardMaterial({ map: createFuchkaCartTexture('banner'), roughness: 0.48 }));
    topSign.castShadow = true;

    const roofL = addDynBox(cart, 0, 2.74, -0.45, 3.7, 0.08, 1.15, tinMat);
    roofL.rotation.x = -0.35;
    const roofR = addDynBox(cart, 0, 2.74, 0.45, 3.7, 0.08, 1.15, tinMat);
    roofR.rotation.x = 0.35;
    for (const sx of [-1.6, 1.6]) {
      for (const sz of [-0.7, 0.7]) {
        addDynCyl(cart, sx, 1.75, sz, 0.042, 0.045, 1.75, frameMat, 8, { surface: false });
      }
      // Genuine 12-spoke bicycle cart wheels + hub
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(sx * 0.65, 0.26, 0);
      cart.add(wheelGroup);
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 10, 24), tireMat);
      wheel.rotation.y = Math.PI / 2;
      wheel.castShadow = true;
      wheelGroup.add(wheel);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.018, 8, 24), chromeRimMat);
      rim.rotation.y = Math.PI / 2;
      wheelGroup.add(rim);
      for (let sp = 0; sp < 12; sp++) {
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.72, 4), chromeRimMat);
        spoke.rotation.x = (sp / 12) * Math.PI * 2;
        wheelGroup.add(spoke);
      }
    }

    // Hanging warm tungsten bulb + wire guard cage (0xffaa44)
    addDynCyl(cart, 0, 2.58, 0.15, 0.012, 0.012, 0.34, tireMat, 6, { surface: false });
    const bulbLight = addWarmBulb(cart, 0, 2.40, 0.15, 10, 14);
    bulbLight.color.setHex(0xffaa44);
    const bulbCage = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshStandardMaterial({ color: 0x22252a, wireframe: true }));
    bulbCage.position.set(0, 2.40, 0.15);
    cart.add(bulbCage);

    // Transparent Glass Fuchka Jars + Instanced Golden Fuchka Spheres
    const jarCenters = [-1.1, -0.48];
    const fuchkaSpheres = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.055, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xc98a2c, roughness: 0.65 }),
      70
    );
    let fIdx = 0;
    for (const jx of jarCenters) {
      addDynCyl(cart, jx, 1.48, 0.25, 0.22, 0.22, 0.56, glassMat, 16);
      for (let k = 0; k < 35; k++) {
        dummy.position.set(jx + (rng() - 0.5) * 0.26, 1.25 + (k / 35) * 0.46, 0.25 + (rng() - 0.5) * 0.26);
        dummy.scale.setScalar(0.85 + rng() * 0.3);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        fuchkaSpheres.setMatrixAt(fIdx++, dummy.matrix);
      }
    }
    fuchkaSpheres.instanceMatrix.needsUpdate = true;
    cart.add(fuchkaSpheres);

    // Shiny stainless steel chotpoti pots, serving bowls & ladle + soft Gaussian steam wisps
    addDynCyl(cart, 0.48, 1.38, 0.15, 0.28, 0.28, 0.42, steelMat, 18);
    addDynCyl(cart, 1.15, 1.32, 0.18, 0.24, 0.18, 0.28, steelMat, 18);
    addDynCyl(cart, 0.85, 1.26, 0.42, 0.14, 0.1, 0.12, steelMat, 14);
    const ladle = addDynCyl(cart, 0.56, 1.65, 0.15, 0.015, 0.015, 0.42, steelMat, 6, { surface: false });
    ladle.rotation.z = -0.35;
    addSteamEmitter(cart, 0.48, 1.65, 0.15);
    obstacleBoxes.push({ minX: 0.2, maxX: 4.2, minZ: -12.1, maxZ: -9.6, maxY: 3.1 });

    // Background trees & Roadside Dhaka Electric Poles with sagging overhead black cables
    buildLeafyTree(dynamicGroup, 17.5, -18.5, 1.25);
    buildCoconutPalm(dynamicGroup, -19.5, -19.5, 8.8, 0.1);
    buildDhakaElectricLines(-8.6, [-16.5, -2.5, 11.5]);
  }

  // LEVEL 03: Load-Shedding Park Walkway & Red-and-Black Portable Generator (Image 2)
  function buildLoadSheddingParkArena() {
    // Lush park lawn ground
    addDynBox(dynamicGroup, 0, -0.35, 0, 44, 0.7, 36, grassMat, { cast: false, receive: true });
    addDynBox(dynamicGroup, 0, 0.65, -17.7, 44, 1.3, 0.6, brickMat);
    addDynBox(dynamicGroup, 0, 0.65, 17.7, 44, 1.3, 0.6, brickMat);
    addDynBox(dynamicGroup, -21.7, 0.65, 0, 0.6, 1.3, 36, brickMat);
    addDynBox(dynamicGroup, 21.7, 0.65, 0, 0.6, 1.3, 36, brickMat);

    // Red herringbone/running-bond brick-paved residential walkway (L-bend corner matching Image 2)
    addDynBox(dynamicGroup, 0, 0.08, 0.5, 36, 0.18, 4.8, walkwayMat, { cast: false, receive: true });
    addDynBox(dynamicGroup, -5.5, 0.08, -7.2, 4.6, 0.18, 16, walkwayMat, { cast: false, receive: true });
    addDynBox(dynamicGroup, 0, 0.11, -1.9, 36, 0.22, 0.24, brickMat, { camBlock: false });
    addDynBox(dynamicGroup, 0, 0.11, 2.9, 36, 0.22, 0.24, brickMat, { camBlock: false });

    // Instanced Lush 3D Park Grass Tufts (1,300 blades) catching warm golden dusk light
    const grassCount = 1300;
    const bladeGeo = new THREE.ConeGeometry(0.035, 0.28, 3);
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0x3f6e24, roughness: 0.72 });
    const grassBlades = new THREE.InstancedMesh(bladeGeo, bladeMat, grassCount);
    let gIdx = 0;
    for (let i = 0; i < grassCount; i++) {
      let gx = (rng() - 0.5) * 39;
      let gz = (rng() - 0.5) * 31;
      // Skip directly inside main brick walkway strip
      if (Math.abs(gz - 0.5) < 2.2) gz += (gz > 0.5 ? 2.6 : -2.6);
      dummy.position.set(gx, 0.12, gz);
      dummy.rotation.set((rng() - 0.5) * 0.35, rng() * Math.PI, (rng() - 0.5) * 0.35);
      dummy.scale.set(0.8 + rng() * 0.6, 0.7 + rng() * 0.9, 0.8 + rng() * 0.6);
      dummy.updateMatrix();
      grassBlades.setMatrixAt(gIdx++, dummy.matrix);
    }
    grassBlades.instanceMatrix.needsUpdate = true;
    dynamicGroup.add(grassBlades);

    // Cylindrical Park Bollard Lamps along the brick walkway (Image 2!)
    const bollardMat = new THREE.MeshStandardMaterial({ color: 0x1c1d1e, roughness: 0.55, metalness: 0.4 });
    const diffuserMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.9, 1.2) });
    const bollardPositions = [[-13.5, 3.3], [-4.2, -2.4], [3.2, -2.4], [12.5, 3.3], [-8.5, -10.5]];
    for (const [bx, bz] of bollardPositions) {
      addContactShadow(dynamicGroup, bx, bz, 0.85, 0.85, 0.012);
      addDynCyl(dynamicGroup, bx, 0.32, bz, 0.16, 0.17, 0.64, bollardMat, 14, { surface: false });
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.14, 14), diffuserMat);
      collar.position.set(bx, 0.52, bz);
      dynamicGroup.add(collar);
      addDynCyl(dynamicGroup, bx, 0.63, bz, 0.17, 0.17, 0.08, bollardMat, 14, { surface: false });
      const bLight = new THREE.PointLight(0xffb866, 7.5, 11, 1.85);
      bLight.position.set(bx, 0.65, bz);
      dynamicGroup.add(bLight);
      obstacleCircles.push({ x: bx, z: bz, radius: 0.28, maxY: 0.8 });
    }

    // Hero Prop: Detailed Red-and-Black Portable Generator on Wheels (Image 2 center!)
    generatorMeshRef = new THREE.Group();
    generatorMeshRef.position.set(-0.6, 0.16, -2.4);
    dynamicGroup.add(generatorMeshRef);
    addContactShadow(generatorMeshRef, 0, 0, 2.8, 2.0, -0.14);

    const redTankMat = new THREE.MeshStandardMaterial({ color: 0xa82623, roughness: 0.38, metalness: 0.35, envMapIntensity: 1.25 });
    const blkChassisMat = new THREE.MeshStandardMaterial({ color: 0x1a1e21, roughness: 0.58, metalness: 0.48 });
    const silverFrameMat = new THREE.MeshStandardMaterial({ color: 0x878f96, roughness: 0.32, metalness: 0.72 });

    // Lower chassis, red top tank & front brushed faceplate
    addDynBox(generatorMeshRef, 0, 0.52, 0, 1.72, 0.76, 1.05, blkChassisMat);
    addDynBox(generatorMeshRef, 0, 1.04, 0, 1.56, 0.24, 0.96, redTankMat);
    addDynBox(generatorMeshRef, 0.08, 0.78, 0.54, 1.25, 0.18, 0.06, silverFrameMat, { surface: false });

    // Red rocker switch on left + indicator LEDs
    addDynBox(generatorMeshRef, -0.68, 0.78, 0.56, 0.08, 0.1, 0.05, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.25, 0.15) }), { surface: false });
    genLedGreen = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 2.8, 0.5) }));
    genLedGreen.position.set(0.55, 0.78, 0.58);
    generatorMeshRef.add(genLedGreen);
    genLedRed = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 0.2, 0.15) }));
    genLedRed.position.set(0.66, 0.78, 0.58);
    generatorMeshRef.add(genLedRed);

    // Exposed colorful wiring looms in recessed bay (red, yellow, blue, green vertical wires!)
    const wireCols = [0xd62b2b, 0x368bd6, 0xe8b923, 0x2ca64f, 0xd96e26, 0x8e44ad];
    for (let w = 0; w < 12; w++) {
      const wire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.018, 0.36, 6),
        new THREE.MeshStandardMaterial({ color: wireCols[w % wireCols.length], roughness: 0.4 })
      );
      wire.position.set(-0.36 + w * 0.066, 0.42, 0.54);
      generatorMeshRef.add(wire);
    }

    // Silver roll-cage tubular bars & rear wheels
    for (const [bx, bz] of [[-0.9, -0.56], [0.9, -0.56], [-0.9, 0.56], [0.9, 0.56]]) {
      addDynCyl(generatorMeshRef, bx, 0.58, bz, 0.032, 0.032, 1.12, silverFrameMat, 8, { surface: false });
    }
    const topBarF = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.84, 8), silverFrameMat);
    topBarF.rotation.z = Math.PI / 2;
    topBarF.position.set(0, 1.12, 0.56);
    generatorMeshRef.add(topBarF);
    const topBarB = topBarF.clone();
    topBarB.position.z = -0.56;
    generatorMeshRef.add(topBarB);

    for (const wz of [-0.58, 0.58]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 14), tireMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(0.75, 0.22, wz);
      wheel.castShadow = true;
      generatorMeshRef.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 10), silverFrameMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(0.75, 0.22, wz);
      generatorMeshRef.add(hub);
    }
    obstacleBoxes.push({ minX: -1.7, maxX: 0.5, minZ: -3.1, maxZ: -1.7, maxY: 1.35 });

    // Large foreground Coconut Palm right behind generator + Lush Park Trees (Image 2!)
    buildCoconutPalm(dynamicGroup, 1.8, -3.9, 9.6, 0.06);
    buildCoconutPalm(dynamicGroup, -14.5, -13.5, 9.0, 0.14);
    buildLeafyTree(dynamicGroup, -12.5, -16.5, 1.35);
    buildLeafyTree(dynamicGroup, 2.5, -17.5, 1.4);
    buildLeafyTree(dynamicGroup, 14.5, -15.5, 1.3);
    buildLeafyTree(dynamicGroup, 16.5, 8.5, 1.2);
  }

  // LEVEL 04: Old Dhaka Haji Nanna Biriyani Goli (Image 6!)
  function buildBiriyaniGoliArena() {
    addDynBox(dynamicGroup, 0, -0.35, 0, 44, 0.7, 36, roadMat, { cast: false, receive: true });
    addDynBox(dynamicGroup, 0, 0.9, 17.7, 44, 1.8, 0.65, brickMat);
    addDynBox(dynamicGroup, -21.7, 0.9, 0, 0.65, 1.8, 36, brickMat);
    addDynBox(dynamicGroup, 21.7, 0.9, 0, 0.65, 1.8, 36, brickMat);
    addDynBox(dynamicGroup, 0, 1.1, -17.7, 44, 2.2, 0.65, brickMat);

    // Sidewalk & Black-and-White Dhaka Curb (Image 6 foreground)
    addDynBox(dynamicGroup, 0, 0.09, -11.5, 43, 0.18, 7.0, sidewalkMat, { cast: false, receive: true });
    addDynBox(dynamicGroup, 0, 0.11, -8.0, 43, 0.22, 0.34, curbMat, { camBlock: false });

    // Multi-story Old Dhaka Plaster Building Behind Storefront (Image 6 upper floors!)
    const buildingMat = new THREE.MeshStandardMaterial({ color: 0x847a6d, roughness: 0.9 });
    const shutterMat = new THREE.MeshStandardMaterial({ map: tinPBR.map, color: 0x5c4c42, roughness: 0.78 });
    const innerTileMat = new THREE.MeshStandardMaterial({ color: 0xd9d3c3, roughness: 0.55 });
    addDynBox(dynamicGroup, -12.5, 3.8, -15.5, 12, 7.6, 4.0, buildingMat);
    addDynBox(dynamicGroup, -12.5, 1.7, -13.45, 7.8, 3.2, 0.18, shutterMat);

    // Hero Storefront: Haji Nanna Biriyani ("হাজী নান্না বিরিয়ানী — প্রধান শাখা", Image 6!)
    const haji = new THREE.Group();
    haji.position.set(2.5, 0.18, -12.2);
    dynamicGroup.add(haji);
    addContactShadow(haji, 0, 1.2, 14.5, 5.2, 0.015);

    // Upper facade + illuminated interior bay
    addDynBox(haji, 0, 5.4, -2.0, 13.5, 4.2, 3.6, buildingMat);
    addDynBox(haji, 0, 1.8, -3.5, 13.0, 3.6, 0.4, innerTileMat);
    addDynBox(haji, -6.3, 1.8, -1.8, 0.45, 3.6, 3.6, buildingMat);
    addDynBox(haji, 6.3, 1.8, -1.8, 0.45, 3.6, 3.6, buildingMat);

    // Iconic Bright Yellow Header Signboard ("হাজী নান্না বিরিয়ানী — প্রধান শাখা")
    const signboard = new THREE.Mesh(
      new THREE.PlaneGeometry(12.2, 2.3),
      new THREE.MeshStandardMaterial({ map: createHajiBiriyaniTexture(), roughness: 0.4 })
    );
    signboard.position.set(0, 4.15, -0.1);
    haji.add(signboard);

    // Sloped green striped corrugated awning + Pink glowing hanging neon sign ("নান্না বিরিয়ানী")
    const awningMat = new THREE.MeshStandardMaterial({ map: tinPBR.map, color: 0x266334, roughness: 0.6 });
    const awning = addDynBox(haji, 0, 2.9, 0.55, 12.6, 0.14, 1.8, awningMat);
    awning.rotation.x = 0.22;

    const neonSign = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.72, 0.12),
      new THREE.MeshBasicMaterial({ map: createNeonSignTexture('নান্না বিরিয়ানী') })
    );
    neonSign.position.set(1.8, 2.22, 0.85);
    haji.add(neonSign);

    // Warm outdoor tungsten bulb & indoor cool/warm tube lights (Image 6!)
    addWarmBulb(haji, -5.6, 2.65, 0.4, 14, 18);
    const tubeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.2, 1.7) });
    for (const tz of [-1.2, -2.5]) {
      const tube = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.12), tubeMat);
      tube.position.set(1.5, 3.15, tz);
      haji.add(tube);
    }
    const shopLight = new THREE.PointLight(0xffdfa6, 15, 18, 1.6);
    shopLight.position.set(0.5, 2.75, -0.8);
    haji.add(shopLight);

    // Dining table & chairs inside shop
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x54331d, roughness: 0.7 });
    addDynBox(haji, 3.4, 0.72, -1.6, 2.2, 0.1, 1.2, woodMat, { surface: false, camBlock: false });
    addDynCyl(haji, 3.4, 0.36, -1.6, 0.08, 0.08, 0.72, woodMat, 8, { surface: false });

    // Steaming Kacchi Biriyani Degs Draped in Red Cloth + Brick Oven Pedestals (Image 6 foreground!)
    const ovenMat = new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.92 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xb87338, roughness: 0.25, metalness: 0.82, envMapIntensity: 1.3 });
    const redClothMat = new THREE.MeshStandardMaterial({ color: 0xb01922, roughness: 0.88 });
    for (const dx of [-3.4, -1.3, 0.8]) {
      addDynCyl(haji, dx, 0.48, 1.25, 0.62, 0.66, 0.96, ovenMat, 18);
      const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.74, 0.56, 18), redClothMat);
      cloth.position.set(dx, 0.82, 1.25);
      haji.add(cloth);
      addDynCyl(haji, dx, 1.12, 1.25, 0.66, 0.58, 0.32, copperMat, 20);
      addSteamEmitter(haji, dx, 1.48, 1.25);
    }

    obstacleBoxes.push({ minX: -19, maxX: -6, minZ: -17.5, maxZ: -13.2, maxY: 7.6 });
    obstacleBoxes.push({ minX: -4.2, maxX: 9.2, minZ: -15.6, maxZ: -9.8, maxY: 7.5 });

    // Overhanging leafy branch, trees & Dhaka overhead electric wires
    buildLeafyTree(dynamicGroup, -18.5, -15.5, 1.25);
    buildCoconutPalm(dynamicGroup, 16.5, -16.5, 9.2, -0.1);
    buildDhakaElectricLines(-8.2, [-16.5, -4.5, 12.0]);
  }

  // LEVEL 05: Farmgate Metro Rail & Rainy Overbridge Rush (Images 4 & 8)
  function buildFarmgateMetroArena() {
    addDynBox(dynamicGroup, 0, -0.35, 0, 44, 0.7, 36, roadMat, { cast: false, receive: true });
    addDynBox(dynamicGroup, 0, 0.9, 17.7, 44, 1.8, 0.65, brickMat);
    addDynBox(dynamicGroup, -21.7, 0.9, 0, 0.65, 1.8, 36, brickMat);
    addDynBox(dynamicGroup, 21.7, 0.9, 0, 0.65, 1.8, 36, brickMat);
    addDynBox(dynamicGroup, 0, 0.9, -17.7, 44, 1.8, 0.65, brickMat);

    // Sidewalks & Black-and-White Dhaka Curbs
    addDynBox(dynamicGroup, 0, 0.09, -12.2, 43, 0.18, 6.2, sidewalkMat, { cast: false, receive: true });
    addDynBox(dynamicGroup, 0, 0.11, -9.1, 43, 0.22, 0.34, curbMat, { camBlock: false });

    // Khamarbari Concrete Office Building with Vertical Sunshades & Green Rooftop Sign ("খামারবাড়ি", Image 4!)
    const khamarMat = new THREE.MeshStandardMaterial({ map: concretePBR.map, color: 0xa69d8e, roughness: 0.82 });
    const winDark = new THREE.MeshStandardMaterial({ color: 0x161b20, roughness: 0.25, metalness: 0.2 });
    addDynBox(dynamicGroup, -5.5, 7.6, -24.5, 24, 15.2, 5.5, khamarMat, { surface: false, camBlock: false });
    for (let px = -16.5; px <= 5.5; px += 2.2) {
      addDynBox(dynamicGroup, px, 7.6, -21.6, 0.38, 14.8, 0.65, khamarMat, { surface: false, camBlock: false });
    }
    for (let fl = 0; fl < 4; fl++) {
      for (let wx = -15.4; wx <= 4.4; wx += 2.2) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.1, 0.15), winDark);
        w.position.set(wx, 2.8 + fl * 3.4, -21.75);
        dynamicGroup.add(w);
      }
    }
    const khamarSign = new THREE.Mesh(
      new THREE.PlaneGeometry(8.5, 1.8),
      new THREE.MeshBasicMaterial({ map: createFarmgateSignTexture('khamarbari') })
    );
    khamarSign.position.set(-5.5, 16.0, -21.7);
    dynamicGroup.add(khamarSign);

    // Iconic Concrete Farmgate Metro Rail Viaduct & Fluted Cylindrical Piers (Image 4!)
    const viaductMat = new THREE.MeshStandardMaterial({ map: concretePBR.map, color: 0x999184, roughness: 0.75 });
    const pierLocations = [-14, 0, 14];
    for (const px of pierLocations) {
      // Fluted pier shaft
      addDynCyl(dynamicGroup, px, 2.75, -13.2, 0.72, 0.76, 5.5, viaductMat, 12);
      // Flared hammerhead pier cap
      addDynCyl(dynamicGroup, px, 5.8, -13.2, 1.65, 0.74, 1.1, viaductMat, 16);
      obstacleCircles.push({ x: px, z: -13.2, radius: 0.9, maxY: 6.2 });
    }
    // Box-girder concrete viaduct beam
    addDynBox(dynamicGroup, 0, 6.65, -13.2, 72, 1.1, 3.6, viaductMat, { camBlock: false });
    addDynBox(dynamicGroup, 0, 7.42, -11.45, 72, 0.48, 0.22, viaductMat, { camBlock: false });

    // Farmgate Station Canopy & Header ("ফার্মগেট [MRT] Farmgate", Image 4!)
    const stationGroup = new THREE.Group();
    stationGroup.position.set(11.5, 0, -10.8);
    dynamicGroup.add(stationGroup);
    addDynBox(stationGroup, 0, 3.25, 0, 11.2, 0.95, 0.28, new THREE.MeshStandardMaterial({ map: createFarmgateSignTexture('station'), roughness: 0.42 }), { surface: false });
    for (const sx of [-4.2, -1.4, 1.4, 4.2]) {
      addDynCyl(stationGroup, sx, 1.5, 0, 0.24, 0.26, 3.0, viaductMat, 12, { surface: false });
    }
    addWarmBulb(stationGroup, -2.8, 2.65, 0.35, 11, 14);
    addWarmBulb(stationGroup, 2.8, 2.65, 0.35, 11, 14);

    // Curved Steel Metro Station Roof Ribs behind Viaduct
    const roofRibMat = new THREE.MeshStandardMaterial({ color: 0xc2cbc4, roughness: 0.55, metalness: 0.35 });
    for (let rx = 2; rx <= 20; rx += 3.6) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 6.2), roofRibMat);
      rib.position.set(rx, 9.6, -15.8);
      rib.rotation.x = 0.28;
      dynamicGroup.add(rib);
    }

    // Moving Green-and-White Dhaka Metro Rail Train Gliding Overhead (Image 4!)
    metroTrainGroup = new THREE.Group();
    metroTrainGroup.position.set(-20, 7.38, -13.2);
    dynamicGroup.add(metroTrainGroup);
    const metroGreen = new THREE.MeshStandardMaterial({ color: 0x0e6e3c, roughness: 0.35, metalness: 0.25, envMapIntensity: 1.25 });
    const metroWhite = new THREE.MeshStandardMaterial({ color: 0xe6eae7, roughness: 0.32, metalness: 0.2, envMapIntensity: 1.25 });
    const metroDoor = new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.45 });
    const trainGlass = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.45, 1.3) });

    for (let c = 0; c < 4; c++) {
      const cx = c * -7.4;
      const car = new THREE.Group();
      car.position.x = cx;
      metroTrainGroup.add(car);
      // White upper body + emerald green lower band
      const upper = new THREE.Mesh(new THREE.BoxGeometry(7.0, 1.4, 2.15), metroWhite);
      upper.position.y = 0.95;
      car.add(upper);
      const lower = new THREE.Mesh(new THREE.BoxGeometry(7.04, 0.72, 2.18), metroGreen);
      lower.position.y = 0.28;
      car.add(lower);
      for (const dw of [-2.0, 2.0]) {
        const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.55, 2.2), metroDoor);
        door.position.set(dw, 0.85, 0);
        car.add(door);
      }
      const winBand = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.56, 2.2), trainGlass);
      winBand.position.y = 1.1;
      car.add(winBand);

      if (c === 0) {
        // Slanted green lead cab front + twin HDR headlights
        const nose = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.85, 2.16), metroGreen);
        nose.position.set(3.65, 0.88, 0);
        nose.rotation.z = -0.22;
        car.add(nose);
        for (const hz of [-0.58, 0.58]) {
          const hl = new THREE.Mesh(
            new THREE.SphereGeometry(0.16, 10, 8),
            new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 3.2, 2.2) })
          );
          hl.position.set(4.15, 0.48, hz);
          car.add(hl);
        }
      }
    }

    // Parked Iconic Cycle Rickshaw + Green Overbridge Silhouette + Electric Wires + Roadside Palms (Image 8!)
    buildCycleRickshaw(-7.5, -3.5, -0.45);
    buildOverbridgeSilhouette(21.5);
    buildDhakaElectricLines(-9.3, [-18.0, -4.5, 8.5, 19.5]);
    buildCoconutPalm(dynamicGroup, -15.5, -18.5, 9.2, 0.14);
    buildCoconutPalm(dynamicGroup, 17.5, -17.5, 9.8, -0.12);
    buildLeafyTree(dynamicGroup, -19.5, 4.5, 1.3);
    buildLeafyTree(dynamicGroup, 19.5, 5.5, 1.25);

    // Falling Instanced Rain (NO bright white circles/rings on road!)
    const rCount = 320;
    rainInstanced = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.013, 0.72, 0.013),
      new THREE.MeshBasicMaterial({ color: 0xbfd9e8, transparent: true, opacity: 0.34, depthWrite: false }),
      rCount
    );
    rainInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    rainInstanced.frustumCulled = false;
    dynamicGroup.add(rainInstanced);
    for (let i = 0; i < rCount; i++) {
      rainDrops.push({ x: (rng() - 0.5) * 44, y: rng() * 14, z: (rng() - 0.5) * 36, speed: 15 + rng() * 6 });
    }
  }

  function loadLevel(levelConfig, renderer) {
    cleanupDynamicLevel();
    activeBounds = { ...levelConfig.bounds };

    const sky = levelConfig.sky;
    skyMat.uniforms.uHorizonColor.value.setHex(sky.horizon);
    skyMat.uniforms.uMidColor.value.setHex(sky.mid);
    skyMat.uniforms.uZenithColor.value.setHex(sky.zenith);
    skyMat.uniforms.uGroundHaze.value.setHex(sky.groundHaze);
    skyMat.uniforms.uSunDir.value.set(...sky.sunDir).normalize();
    skyMat.uniforms.uShowSun.value = sky.showSun ? 1.0 : 0.0;

    scene.fog.color.setHex(sky.fogColor);
    scene.fog.density = sky.fogDensity;

    sunLight.color.setHex(sky.sunColor);
    sunLight.intensity = sky.sunIntensity;
    sunLight.position.set(...sky.sunDir).normalize().multiplyScalar(42);

    hemiLight.color.setHex(sky.hemiSky);
    hemiLight.groundColor.setHex(sky.hemiGround);
    hemiLight.intensity = sky.hemiIntensity;

    duskFill.color.setHex(sky.fillColor);
    duskFill.intensity = sky.fillIntensity;
    if (renderer) renderer.toneMappingExposure = Math.min(0.96, sky.exposure ?? 0.96);

    bakeSkyEnvironment(renderer);

    if (warmCurtainWindows && warmCurtainColors.length > 0) {
      const c = new THREE.Color();
      const mult = Math.min(1.0, (sky.windowIntensity || 1.4) * 0.55);
      for (let i = 0; i < warmCurtainColors.length; i++) {
        c.copy(warmCurtainColors[i]).multiplyScalar(mult);
        warmCurtainWindows.setColorAt(i, c);
      }
      if (warmCurtainWindows.instanceColor) warmCurtainWindows.instanceColor.needsUpdate = true;
    }

    activeWindConfig = { ...levelConfig.wind };
    windGustTimer = Math.min(4.0, activeWindConfig.gustInterval * 0.6);
    windGustActive = 0;

    if (levelConfig.godRays) {
      buildVolumetricGodRays(sky.sunDir);
    }

    if (levelConfig.theme === 'rooftop_dusk') {
      buildRooftopArena();
    } else if (levelConfig.theme === 'fuchka_street') {
      buildFuchkaStreetArena();
    } else if (levelConfig.theme === 'loadshedding_park') {
      buildLoadSheddingParkArena();
    } else if (levelConfig.theme === 'biriyani_goli') {
      buildBiriyaniGoliArena();
    } else if (levelConfig.theme === 'farmgate_metro') {
      buildFarmgateMetroArena();
    }

    const potLayouts =
      levelConfig.theme === 'biriyani_goli'
        ? BIRIYANI_POT_LAYOUTS
        : levelConfig.theme === 'loadshedding_park'
          ? PARK_POT_LAYOUTS
          : OUTDOOR_POT_LAYOUTS;

    const potCount = Math.min(potLayouts.length, levelConfig.totalPots);
    for (let i = 0; i < potCount; i++) {
      const p = potLayouts[i];
      makeBreedingSpot(p.x, p.z, p.kind, p.yBase || 0);
    }

    currentCoilCfg = { ...levelConfig.coils };
    const coilCount = Math.min(OUTDOOR_COIL_LAYOUTS.length, currentCoilCfg.count);
    for (let i = 0; i < coilCount; i++) {
      spawnCoilAt(i, currentCoilCfg, OUTDOOR_COIL_LAYOUTS);
    }
    rebuildSmokeInstancedMesh();
  }

  // ---------------------------------------------------------------------------
  // 8. Grand Finale Swarm Cutscene (2,200 Instanced Baby Mosquitoes)
  // ---------------------------------------------------------------------------
  function prepareFinaleSwarm() {
    if (finaleSwarmMesh) return;
    const swarmCount = 2200;
    const babyGeo = new THREE.ConeGeometry(0.028, 0.11, 5);
    babyGeo.rotateX(Math.PI / 2);
    const babyMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.4, 1.85, 0.75)
    });
    finaleSwarmMesh = new THREE.InstancedMesh(babyGeo, babyMat, swarmCount);
    finaleSwarmMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    finaleSwarmMesh.frustumCulled = false;
    dynamicGroup.add(finaleSwarmMesh);

    finaleSwarmData = [];
    for (let i = 0; i < swarmCount; i++) {
      const spot = spots[i % Math.max(1, spots.length)] || { x: 0, z: 0, waterY: 0.5 };
      finaleSwarmData.push({
        originX: spot.x + (Math.random() - 0.5) * 0.45,
        originY: spot.waterY + 0.05,
        originZ: spot.z + (Math.random() - 0.5) * 0.45,
        angle: Math.random() * Math.PI * 2,
        orbitSpeed: 2.4 + Math.random() * 4.5,
        riseSpeed: 1.8 + Math.random() * 4.2,
        delay: Math.random() * 2.2,
        spreadRadius: 3.5 + Math.random() * 26.0
      });
    }
  }

  function updateFinaleSwarm(finaleTime) {
    for (let i = 0; i < spots.length; i++) {
      const s = spots[i];
      if (!s.eggRaft) continue;
      if (s.eggsLaid || finaleTime >= 0) {
        s.eggRaft.visible = true;
        const pulse = finaleTime < 3.5
          ? 1 + Math.sin(finaleTime * 14 + i) * 0.25 + (finaleTime / 3.5) * 0.65
          : Math.max(0.2, 1.65 - (finaleTime - 3.5) * 0.25);
        s.eggRaft.scale.set(1.5 * pulse, 0.25 * pulse, 1.1 * pulse);
      }
    }

    if (!finaleSwarmMesh) return;
    const eruptT = Math.max(0, finaleTime - 3.3);
    for (let i = 0; i < finaleSwarmData.length; i++) {
      const b = finaleSwarmData[i];
      const localT = eruptT - b.delay * 0.55;
      if (localT <= 0) {
        dummy.position.set(0, -100, 0);
        dummy.scale.setScalar(0.001);
      } else if (finaleTime < 8.0) {
        const a = b.angle + localT * b.orbitSpeed;
        const r = Math.min(7.5, localT * 1.45) + (i % 7) * 0.14;
        const y = b.originY + localT * b.riseSpeed;
        dummy.position.set(b.originX + Math.cos(a) * r, y, b.originZ + Math.sin(a) * r);
        dummy.rotation.set(0.2, -a, 0);
        dummy.scale.setScalar(0.9 + Math.min(1, localT) * 0.55);
      } else {
        const p3 = finaleTime - 8.0;
        const a = b.angle + finaleTime * b.orbitSpeed * 0.72;
        const r = 4.0 + Math.min(b.spreadRadius, 4.0 + p3 * 4.5);
        const y = 3.5 + p3 * (1.6 + (i % 9) * 0.35) + Math.sin(a * 2) * 1.4;
        dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
        dummy.rotation.set(0.12, -a, 0);
        dummy.scale.setScalar(1.35);
      }
      dummy.updateMatrix();
      finaleSwarmMesh.setMatrixAt(i, dummy.matrix);
    }
    finaleSwarmMesh.instanceMatrix.needsUpdate = true;
  }

  function emptySpot(spot, endlessMode = false) {
    if (!spot) return;
    spot.active = false;
    spot.water.visible = false;
    spot.marker.visible = false;
    spot.laidMarker.visible = false;
    spot.group.rotation.z = Math.PI * 0.44;
    spot.group.position.y = spot.yBase + 0.18;
    if (endlessMode) spot.respawnTimer = 12.0;
  }

  function markSpotLaidEggs(spot, endlessMode = false) {
    if (!spot) return;
    spot.eggsLaid = true;
    spot.marker.visible = false;
    spot.laidMarker.visible = true;
    if (endlessMode) spot.respawnTimer = 11.0;
  }

  function respawnSpot(spot) {
    spot.active = true;
    spot.eggsLaid = false;
    spot.respawnTimer = 0;
    spot.group.rotation.z = 0;
    spot.group.position.y = spot.yBase;
    spot.water.visible = true;
    spot.marker.visible = true;
    spot.laidMarker.visible = false;
  }

  function getCeilingFanHazard() {
    return false;
  }

  function getCoilSmokeExposure(pos) {
    let maxExposure = 0;
    let maxDps = 0;
    let nearestDist = Infinity;
    const pushVec = new THREE.Vector3();

    for (const c of coils) {
      const dy = pos.y - c.pos.y;
      const dx = pos.x - c.pos.x;
      const dz = pos.z - c.pos.z;
      const horiz = Math.hypot(dx, dz);
      const dist3d = Math.hypot(horiz, Math.max(0, dy - 0.4));
      if (dist3d < nearestDist) nearestDist = dist3d;

      if (dy >= -0.2 && dy <= c.height) {
        const hRatio = THREE.MathUtils.clamp(dy / c.height, 0, 1);
        const coneR = THREE.MathUtils.lerp(c.radiusBottom, c.radiusTop, hRatio);
        if (horiz < coneR) {
          const exp = THREE.MathUtils.clamp((1 - horiz / coneR) * (1 - hRatio * 0.45) * 1.15, 0, 1);
          if (exp > maxExposure) {
            maxExposure = exp;
            maxDps = c.dps;
            pushVec.set(dx, 0.28, dz);
            if (pushVec.lengthSq() > 0.0001) pushVec.normalize();
          }
        }
      }
    }

    return { exposure: maxExposure, dps: maxDps, nearestDist, pushVec };
  }

  function resolveBoundsAndObstacles(pos, radius = 0.12) {
    pos.x = THREE.MathUtils.clamp(pos.x, activeBounds.minX + radius, activeBounds.maxX - radius);
    pos.z = THREE.MathUtils.clamp(pos.z, activeBounds.minZ + radius, activeBounds.maxZ - radius);

    for (const box of obstacleBoxes) {
      const minY = box.minY ?? -1;
      if (pos.y >= minY && pos.y < box.maxY) {
        const cx = THREE.MathUtils.clamp(pos.x, box.minX, box.maxX);
        const cz = THREE.MathUtils.clamp(pos.z, box.minZ, box.maxZ);
        const dx = pos.x - cx;
        const dz = pos.z - cz;
        const dist = Math.hypot(dx, dz);
        if (dist < radius) {
          if (dist > 0.0001) {
            pos.x = cx + (dx / dist) * radius;
            pos.z = cz + (dz / dist) * radius;
          } else {
            const dL = Math.abs(pos.x - box.minX);
            const dR = Math.abs(box.maxX - pos.x);
            const dB = Math.abs(pos.z - box.minZ);
            const dF = Math.abs(box.maxZ - pos.z);
            const m = Math.min(dL, dR, dB, dF);
            if (m === dL) pos.x = box.minX - radius;
            else if (m === dR) pos.x = box.maxX + radius;
            else if (m === dB) pos.z = box.minZ - radius;
            else pos.z = box.maxZ + radius;
          }
        }
      }
    }

    for (const c of obstacleCircles) {
      if (pos.y < c.maxY) {
        const dx = pos.x - c.x;
        const dz = pos.z - c.z;
        const dist = Math.hypot(dx, dz);
        const minD = c.radius + radius;
        if (dist < minD && dist > 0.0001) {
          pos.x = c.x + (dx / dist) * minD;
          pos.z = c.z + (dz / dist) * minD;
        }
      }
    }
  }

  const camQuat = new THREE.Quaternion();
  const rollQuat = new THREE.Quaternion();
  const zAxis = new THREE.Vector3(0, 0, 1);

  function update(dt, elapsed, endlessMode = false, camera = null) {
    if (camera) {
      camQuat.copy(camera.quaternion);
    } else {
      camQuat.identity();
    }

    if (endlessMode) {
      for (const s of spots) {
        if ((!s.active || s.eggsLaid) && s.respawnTimer > 0) {
          s.respawnTimer -= dt;
          if (s.respawnTimer <= 0) respawnSpot(s);
        }
      }
    }

    if (activeWindConfig.gustStrength > 0) {
      windGustTimer -= dt;
      if (windGustTimer <= 0) {
        windGustTimer = activeWindConfig.gustInterval;
        windGustActive = activeWindConfig.gustDuration;
        const ang = Math.sin(elapsed * 0.7) * 0.6 + 2.4;
        windDir.set(Math.cos(ang), 0, Math.sin(ang)).normalize();
      }
      if (windGustActive > 0) {
        windGustActive = Math.max(0, windGustActive - dt);
        const ramp = Math.sin(Math.min(1, windGustActive / Math.max(0.2, activeWindConfig.gustDuration)) * Math.PI);
        currentGustVec.copy(windDir).multiplyScalar(activeWindConfig.gustStrength * ramp);
      } else {
        currentGustVec.set(0, 0, 0);
      }
    } else {
      windGustActive = 0;
      currentGustVec.set(0, 0, 0);
    }

    const breeze = activeWindConfig.ambientBreeze + (windGustActive > 0 ? 1.45 : 0);

    if (fanSpinRef) fanSpinRef.rotation.z = elapsed * 14.5;
    if (fanOscRef) fanOscRef.rotation.y = Math.sin(elapsed * 0.75) * 0.55;

    if (metroTrainGroup) {
      metroTrainX += dt * 7.5;
      if (metroTrainX > 56) metroTrainX = -30;
      metroTrainGroup.position.x = metroTrainX;
    }

    for (const cl of clothes) {
      cl.pivot.rotation.x = Math.sin(elapsed * (1.9 + breeze) + cl.phase) * (0.08 + breeze * 0.14) + breeze * 0.08;
      cl.pivot.rotation.z = Math.cos(elapsed * 1.3 + cl.phase) * (0.04 + breeze * 0.06);
    }

    // Billboard soft Gaussian steam puffs toward camera
    for (const st of steamPuffs) {
      const age = (elapsed * 0.72 + st.phase) % 1.9;
      const t = age / 1.9;
      st.mesh.position.set(
        st.baseX + Math.sin(elapsed * 2.2 + st.phase) * 0.12,
        st.baseY + t * 1.25,
        st.baseZ + Math.cos(elapsed * 1.8 + st.phase) * 0.12
      );
      st.mesh.quaternion.copy(camQuat);
      st.mesh.scale.setScalar(0.55 + t * 1.35);
    }

    if (generatorMeshRef && genLedGreen && genLedRed) {
      generatorMeshRef.position.y = 0.16 + Math.abs(Math.sin(elapsed * 42)) * 0.008;
      const gPulse = Math.sin(elapsed * 5) > 0 ? 1.0 : 0.2;
      genLedGreen.material.color.setRGB(0.2 * gPulse, 3.0 * gPulse, 0.5 * gPulse);
      genLedRed.material.color.setRGB(3.0 * (1.2 - gPulse), 0.15, 0.1);
    }

    if (rainInstanced) {
      for (let i = 0; i < rainDrops.length; i++) {
        const d = rainDrops[i];
        d.y -= d.speed * dt;
        d.x += currentGustVec.x * dt * 0.6;
        d.z += currentGustVec.z * dt * 0.6;
        if (d.y < 0.1) {
          d.y = 14;
          d.x = (Math.random() - 0.5) * 44;
          d.z = (Math.random() - 0.5) * 36;
        }
        dummy.position.set(d.x, d.y, d.z);
        dummy.rotation.set(0, 0, -0.14);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        rainInstanced.setMatrixAt(i, dummy.matrix);
      }
      rainInstanced.instanceMatrix.needsUpdate = true;
    }

    for (let i = 0; i < coils.length; i++) {
      const c = coils[i];
      const pulse = 0.85 + Math.sin(elapsed * 7 + i * 2.1) * 0.15;
      c.ember.material.emissiveIntensity = 1.9 * pulse;
      c.emberLight.intensity = 0.85 * pulse;
    }

    for (const lr of larvaeRipples) {
      const age = (elapsed * 0.8 + lr.phase) % 1.0;
      lr.mesh.scale.setScalar(0.65 + age * 1.4);
      lr.mesh.material.opacity = (1 - age) * 0.32;
    }

    // Billboard soft Gaussian smoke sprites toward camera
    if (smokeInstanced) {
      for (let i = 0; i < smokeData.length; i++) {
        const s = smokeData[i];
        const coil = coils[s.coilIndex];
        const age = (elapsed * s.speed + s.phase) % 4.4;
        const t = age / 4.4;
        const y = coil.pos.y + 0.24 + t * coil.height;
        const swirlAngle = s.angleOffset + elapsed * 1.15 + t * 4.2;
        const radius = s.radialBase + t * (coil.radiusTop * 0.48);
        const sx = coil.pos.x + Math.cos(swirlAngle) * radius + currentGustVec.x * t * 0.35;
        const sz = coil.pos.z + Math.sin(swirlAngle) * radius + currentGustVec.z * t * 0.35;
        const scale = (0.48 + t * 1.65) * Math.sin(Math.min(1, t * 1.05) * Math.PI);

        dummy.position.set(sx, y, sz);
        dummy.quaternion.copy(camQuat);
        rollQuat.setFromAxisAngle(zAxis, s.angleOffset + elapsed * 0.45);
        dummy.quaternion.multiply(rollQuat);
        dummy.scale.setScalar(Math.max(0.05, scale));
        dummy.updateMatrix();
        smokeInstanced.setMatrixAt(i, dummy.matrix);
      }
      smokeInstanced.instanceMatrix.needsUpdate = true;
    }

    for (const b of beacons) {
      const blink = Math.sin(elapsed * 2.8 + b.phase) > 0.25 ? 1.0 : 0.08;
      b.mat.color.setRGB(3.2 * blink, 0.16 * blink, 0.1 * blink);
    }

    for (let i = 0; i < moteData.length; i++) {
      const m = moteData[i];
      dummy.position.set(
        m.x + Math.sin(elapsed * m.speed + m.phase) * 0.45,
        m.y + Math.cos(elapsed * m.speed * 0.8 + m.phase) * 0.22,
        m.z + Math.cos(elapsed * m.speed + m.phase) * 0.45
      );
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      motes.setMatrixAt(i, dummy.matrix);
    }
    motes.instanceMatrix.needsUpdate = true;
  }

  return {
    world,
    spots,
    coils,
    fanPos,
    get bounds() {
      return activeBounds;
    },
    get fanOscPivot() {
      return fanOscRef || { rotation: { y: 0 } };
    },
    get hasFan() {
      return hasPedestalFan;
    },
    get hasCeilingFan() {
      return false;
    },
    surfaceColliders,
    cameraColliders,
    get gustForce() {
      return currentGustVec;
    },
    get isGustActive() {
      return windGustActive > 0;
    },
    loadLevel,
    cleanupDynamicLevel,
    addEndlessCoil,
    prepareFinaleSwarm,
    updateFinaleSwarm,
    emptySpot,
    markSpotLaidEggs,
    getCeilingFanHazard,
    getCoilSmokeExposure,
    resolveBoundsAndObstacles,
    update
  };
}
