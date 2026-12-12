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
  createDhakaWallGraffiti,
  createDhakaCurtainTexture,
  createDhakaClothPBR,
  createDhakaPosterTexture,
  createHighwayAreaSignTexture,
  createFarmgateLandmarkTexture,
  createTongStallSignTexture,
  createBambooMatTexture,
  createRustyTinTexture,
  createLiveCricketTVTexture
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
          if (m[texProp] && m[texProp].isCanvasTexture && !sharedTextures.has(m[texProp]) && !m[texProp].userData?.cached) {
            m[texProp].dispose();
          }
        }
        m.dispose();
      }
    }
    if (obj.isLight && typeof obj.dispose === 'function') obj.dispose();
  });
}

export function createEnvironment(scene, { shadowMapSize = 4096 } = {}) {
  const rng = createRng(8801);
  const world = new THREE.Group();
  scene.add(world);

  const surfaceColliders = [];
  const cameraColliders = [];
  const obstacleBoxes = [];
  const obstacleCircles = [];

  let activeBounds = { minX: -21, maxX: 21, minZ: -17, maxZ: 17, ceilingY: 11.5, isIndoor: false };
  let activeTheme = 'rooftop_dusk';
  const expandedArena = { width: 64, depth: 52, edgeX: 31.7, edgeZ: 25.7 };
  const pedestrianRoutes = {
    2: [
      { startX: -5.4, startZ: 1.5, route: [{ x: -5.8, z: -0.2 }, { x: -5.2, z: 3.4 }], behavior: 'browse', browseLine: 'আগামী সপ্তাহে সেমিস্টার ফাইনাল!' },
      { startX: 4.8, startZ: -0.6, route: [{ x: 5.5, z: -2.2 }, { x: 4.5, z: 2.0 }], behavior: 'browse', browseLine: 'মেস রুলস: রাত ১১টায় গেট বন্ধ!' },
      { startX: -0.8, startZ: -4.2, route: [{ x: -2.6, z: -4.2 }, { x: 1.8, z: -4.2 }], behavior: 'chat' }
    ],
    3: [
      // First 4 get target blood group O+ in Solo mode — 1 in each adda cluster!
      {
        startX: -10.4, startZ: -1.85, route: [{ x: -10.4, z: -1.85 }],
        seated: true, benchYaw: 0.14, addaCluster: 0, outfit: 'panjabi', behavior: 'chat',
        chatLines: ['ছক্কা!! শাবাশ বাংলাদেশ!', 'মামা, কড়া লিকার দিয়ে দুই কাপ দাও!', 'আজকের খেলাটা দারুণ জমবে!']
      },
      {
        startX: -0.35, startZ: -3.45, route: [{ x: -0.35, z: -3.45 }],
        seated: true, benchYaw: 0.18, addaCluster: 1, outfit: 'office', behavior: 'chat',
        chatLines: ['মামা, আরেক কাপ কড়া রং চা!', 'সন্ধ্যার চা ছাড়া মাথা খোলে না ভাই!', 'আরে এইটা আউট ছিল না!']
      },
      {
        startX: 9.2, startZ: -3.6, route: [{ x: 9.2, z: -3.6 }],
        seated: true, benchYaw: 0.12, addaCluster: 2, outfit: 'lungi', behavior: 'chat',
        chatLines: ['ঢাকার জ্যাম ঠেলে এইমাত্র আসলাম!', 'ছক্কা!! খেলা জমে গেছে!', 'মামা, চিনি একটু কম দিও!']
      },
      {
        startX: 5.8, startZ: 4.9, route: [{ x: 5.8, z: 4.9 }],
        seated: true, benchYaw: 1.35, addaCluster: 3, outfit: 'panjabi', behavior: 'chat',
        chatLines: ['আরে দোস্ত, কী খবর তোর?', 'মোড়ের মাথায় আড্ডাটা জমেছে বেশ!', 'স্কোর কত হলো রে?']
      },
      // Remaining adda friends (other blood groups) sitting face-to-face across tables/benches
      {
        startX: -9.2, startZ: -1.85, route: [{ x: -9.2, z: -1.85 }],
        seated: true, benchYaw: -0.18, addaCluster: 0, outfit: 'office', behavior: 'chat',
        chatLines: ['আরে এইটা আউট ছিল না!', 'গরম সিঙ্গারা থাকলে ভালো হতো!', 'কালকে পরীক্ষা, অথচ এখানে আড্ডা!']
      },
      {
        startX: -8.7, startZ: -0.45, route: [{ x: -8.7, z: -0.45 }],
        seated: true, benchYaw: -1.9, addaCluster: 0, outfit: 'lungi', behavior: 'chat',
        chatLines: ['টংয়ের রং চা সেরা জিনিস!', 'ভাই, পেপারটা একটু দেখি তো!', 'ছক্কা!! শাবাশ বাংলাদেশ!']
      },
      {
        startX: 0.75, startZ: -3.45, route: [{ x: 0.75, z: -3.45 }],
        seated: true, benchYaw: -0.18, addaCluster: 1, outfit: 'genji', behavior: 'chat',
        chatLines: ['মামা, আরেক কাপ কড়া রং চা!', 'বিস্কুটটা চায়ের সাথে হেব্বি!', 'আজকের খেলাটা দারুণ জমবে!']
      },
      {
        startX: 0.2, startZ: -1.55, route: [{ x: 0.2, z: -1.55 }],
        seated: true, benchYaw: Math.PI - 0.14, addaCluster: 1, outfit: 'panjabi', behavior: 'chat',
        chatLines: ['দোস্ত, এই ওভারে দুইটা ছক্কা হবে!', 'আড্ডার আসর জমে উঠেছে!', 'শহরের সেরা চা মামার দোকানেই!']
      },
      {
        startX: 10.6, startZ: -1.8, route: [{ x: 10.6, z: -1.8 }],
        seated: true, benchYaw: -2.65, addaCluster: 2, outfit: 'office', behavior: 'chat',
        chatLines: ['রং চায়ে চুমুক দিলে ক্লান্তি কাটে!', 'আরে এইটা আউট ছিল না!', 'সন্ধ্যায় এখানে মশা একটু বেশি!']
      },
      {
        startX: 7.2, startZ: 4.5, route: [{ x: 7.2, z: 4.5 }],
        seated: false, benchYaw: -1.55, addaCluster: 3, outfit: 'office', behavior: 'chat',
        chatLines: ['চল মামার চায়ের দোকান থেকে চা খাই!', 'বাংলাদেশ জিতবে আজকে, দেখে নিস!', 'চা শেষ করেই বাসায় যাবো!']
      },
      // Tea Mama standing behind Mamur Chayer Dokan counter
      {
        startX: -1.6, startZ: -7.0, route: [{ x: -1.6, z: -7.0 }],
        seated: false, benchYaw: 0, isVendor: true, addaCluster: 1, outfit: 'lungi', behavior: 'vendor',
        chatLines: ['গরম কড়া রং চা রেডি হচ্ছে মামা!', 'আসেন ভাই, চা ১০ টাকা, বিস্কুট ৫ টাকা!', 'কেতলি ফুটতেছে, এক মিনিট!']
      }
    ],
    4: [
      { startX: -3.6, startZ: -4.8, route: [{ x: -4.2, z: -6.2 }, { x: -3.2, z: -2.0 }] },
      { startX: 3.4, startZ: -3.6, route: [{ x: 4.0, z: -6.0 }, { x: 3.2, z: 0.4 }] },
      { startX: -3.2, startZ: 2.0, route: [{ x: -4.0, z: -0.6 }, { x: -3.0, z: 5.4 }] },
      { startX: 3.6, startZ: 4.0, route: [{ x: 4.2, z: 1.4 }, { x: 3.4, z: 6.8 }] },
      { startX: 0.0, startZ: -5.2, route: [{ x: -1.8, z: -5.2 }, { x: 1.8, z: -5.2 }], behavior: 'browse', browseLine: 'সবসময় মশারি টানিয়ে রাখবেন!' },
      { startX: -1.6, startZ: 0.6, route: [{ x: -2.2, z: -1.2 }, { x: -1.2, z: 2.8 }] },
      { startX: 1.8, startZ: -0.8, route: [{ x: 2.2, z: -2.4 }, { x: 1.6, z: 2.0 }] },
      { startX: -1.2, startZ: -6.8, route: [{ x: -2.2, z: -6.8 }, { x: -0.4, z: -6.8 }], behavior: 'browse', browseLine: 'ডেঙ্গু রোগীর স্যালাইন চলছে...' },
      { startX: 0.6, startZ: 4.8, route: [{ x: -0.8, z: 4.8 }, { x: 1.8, z: 4.8 }], behavior: 'chat' },
      { startX: 2.2, startZ: 5.0, route: [{ x: 1.6, z: 5.8 }, { x: 3.0, z: 5.8 }], behavior: 'chat' }
    ]
  };
  const trafficCameraColliderMat = new THREE.MeshBasicMaterial({ visible: false });

  function getPedestrianRoutes(levelId) {
    return (pedestrianRoutes[levelId] || []).map((pedestrian) => ({
      ...pedestrian,
      route: pedestrian.route.map((point) => ({ ...point }))
    }));
  }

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
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.castShadow = false;
  skyMesh.receiveShadow = false;
  skyMesh.userData.excludeFromAO = true;
  scene.add(skyMesh);
  scene.fog = new THREE.FogExp2(0x87514e, 0.0078);

  let pmremGenerator = null;
  let envRenderTarget = null;
  const pmremScene = new THREE.Scene();
  pmremScene.add(new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), skyMat));

  const clouds = [];
  const cloudPuffGeo = new THREE.SphereGeometry(1, 14, 10);
  const cloudMat = new THREE.MeshBasicMaterial({
    color: 0xf8fbff,
    transparent: true,
    opacity: 0.48,
    depthWrite: false
  });
  for (let i = 0; i < 6; i++) {
    const cloud = new THREE.Group();
    cloud.position.set(-62 + (i % 3) * 46, 37 + (i % 2) * 6, -52 + Math.floor(i / 3) * 74);
    cloud.userData.drift = 0.22 + rng() * 0.18;
    cloud.userData.phase = rng() * Math.PI * 2;
    cloud.userData.excludeFromAO = true;
    for (let puff = 0; puff < 7; puff++) {
      const mesh = new THREE.Mesh(cloudPuffGeo, cloudMat);
      mesh.position.set((puff - 3) * 1.35, Math.sin(puff * 1.9) * 0.45, Math.cos(puff * 2.4) * 0.65);
      mesh.scale.set(2.2 + rng() * 1.6, 0.75 + rng() * 0.55, 1.5 + rng() * 1.0);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.userData.excludeFromAO = true;
      cloud.add(mesh);
    }
    clouds.push(cloud);
    world.add(cloud);
  }

  const crows = [];
  const crowMat = new THREE.MeshStandardMaterial({ color: 0x101214, roughness: 0.92, side: THREE.FrontSide });
  const crowBodyGeo = new THREE.SphereGeometry(1, 10, 8);
  const crowHeadGeo = new THREE.SphereGeometry(1, 8, 6);
  const crowBeakGeo = new THREE.ConeGeometry(0.035, 0.12, 5);
  const crowWingGeo = new THREE.BoxGeometry(0.95, 0.025, 0.24);
  crowWingGeo.translate(0.47, 0, 0);

  for (let i = 0; i < 8; i++) {
    const crow = new THREE.Group();
    const scale = 0.72 + rng() * 0.35;
    crow.scale.setScalar(scale);
    const body = new THREE.Mesh(crowBodyGeo, crowMat);
    body.scale.set(0.11, 0.09, 0.29);
    crow.add(body);
    const head = new THREE.Mesh(crowHeadGeo, crowMat);
    head.position.set(0, 0.035, 0.23);
    head.scale.setScalar(0.085);
    crow.add(head);
    const beak = new THREE.Mesh(crowBeakGeo, crowMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.02, 0.33);
    crow.add(beak);

    const wings = [];
    for (const side of [-1, 1]) {
      const wing = new THREE.Group();
      wing.position.set(side * 0.075, 0.035, 0.015);
      wing.scale.x = side;
      const mesh = new THREE.Mesh(crowWingGeo, crowMat);
      wing.add(mesh);
      crow.add(wing);
      wings.push(wing);
    }

    crow.userData.wings = wings;
    crow.userData.phase = rng() * Math.PI * 2;
    crow.userData.speed = 0.035 + rng() * 0.02;
    crow.userData.radius = 25 + rng() * 13;
    crow.userData.height = 19 + rng() * 5;
    crows.push(crow);
    world.add(crow);
  }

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
  sunLight.shadow.mapSize.set(shadowMapSize, shadowMapSize);
  sunLight.shadow.camera.left = -36;
  sunLight.shadow.camera.right = 36;
  sunLight.shadow.camera.top = 36;
  sunLight.shadow.camera.bottom = -36;
  sunLight.shadow.camera.near = 6;
  sunLight.shadow.camera.far = 96;
  sunLight.shadow.bias = -0.00025;
  sunLight.shadow.normalBias = 0.018;
  scene.add(sunLight);

  const duskFill = new THREE.DirectionalLight(0x6f84ba, 0.42);
  duskFill.position.set(18, 14, 20);
  scene.add(duskFill);
  let daytimeActive = false;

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
    envMapIntensity: 0.28,
    side: THREE.FrontSide
  });
  const potSoilMat = new THREE.MeshStandardMaterial({ color: 0x302319, roughness: 0.98 });
  const plantLeafMat = new THREE.MeshStandardMaterial({ color: 0x2d6830, roughness: 0.78, side: THREE.FrontSide });
  const flowerPetalMats = [
    new THREE.MeshStandardMaterial({ color: 0xf3a51b, roughness: 0.68, side: THREE.FrontSide }),
    new THREE.MeshStandardMaterial({ color: 0xd83958, roughness: 0.68, side: THREE.FrontSide }),
    new THREE.MeshStandardMaterial({ color: 0xffc94a, roughness: 0.68, side: THREE.FrontSide })
  ];
  const flowerCenterMat = new THREE.MeshStandardMaterial({ color: 0x6a3919, roughness: 0.88 });
  const plantLeafGeo = new THREE.SphereGeometry(1, 10, 8);
  const soilMoundGeo = new THREE.SphereGeometry(1, 16, 10);
  const flowerPetalGeo = new THREE.SphereGeometry(1, 8, 6);
  const flowerCenterGeo = new THREE.SphereGeometry(1, 8, 6);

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

  const curtainTexture = createDhakaCurtainTexture();
  const curtainMat = new THREE.MeshStandardMaterial({
    color: 0x7f6041,
    map: curtainTexture,
    emissive: 0xffb35c,
    emissiveIntensity: 0.32,
    roughness: 0.78,
    side: THREE.FrontSide
  });
  const windowSilhouetteMat = new THREE.MeshStandardMaterial({
    color: 0x1c100b,
    roughness: 1.0,
    side: THREE.FrontSide
  });
  const laundryMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    side: THREE.FrontSide
  });
  const laundryLineMat = new THREE.LineBasicMaterial({ color: 0x292a28, transparent: true, opacity: 0.8 });
  const wallGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffc777,
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
    side: THREE.FrontSide
  });

  const trafficBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const trafficCylinderGeo = new THREE.CylinderGeometry(1, 1, 1, 14);
  const sharedEmissiveBulbGeo = new THREE.SphereGeometry(0.085, 8, 6);
  const sharedEmissiveBulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.9, 1.9, 0.65) });
  const trafficSphereGeo = new THREE.SphereGeometry(1, 12, 8);
  const trafficWheelGeo = new THREE.TorusGeometry(0.5, 0.065, 8, 18);
  const trafficCapsuleGeo = new THREE.CapsuleGeometry(0.1, 0.22, 3, 8);
  const spokeVertices = [];
  for (let spoke = 0; spoke < 4; spoke++) {
    const angle = (spoke / 4) * Math.PI * 2;
    spokeVertices.push(0, 0, 0, 0, Math.cos(angle) * 0.42, Math.sin(angle) * 0.42);
  }
  const trafficSpokesGeo = new THREE.BufferGeometry();
  trafficSpokesGeo.setAttribute('position', new THREE.Float32BufferAttribute(spokeVertices, 3));
  const laundryGeo = new THREE.BoxGeometry(1, 1, 0.025);
  const trafficGenjiPBR = createDhakaClothPBR('genji', '#f4f0e5');
  const trafficLungiPBR = createDhakaClothPBR('lungi', '#315a49');
  const trafficMats = {
    cng: new THREE.MeshStandardMaterial({ color: 0x087d43, roughness: 0.48, metalness: 0.12, envMapIntensity: 0.45 }),
    cngStripe: new THREE.MeshStandardMaterial({ color: 0xf0c735, roughness: 0.52, metalness: 0.1 }),
    rickshaw: new THREE.MeshStandardMaterial({ color: 0xc52c43, roughness: 0.66 }),
    rickshawTrim: new THREE.MeshStandardMaterial({ color: 0xf2bd55, roughness: 0.55, metalness: 0.14 }),
    frame: new THREE.MeshStandardMaterial({ color: 0x273b37, roughness: 0.58, metalness: 0.38 }),
    tire: new THREE.MeshStandardMaterial({ color: 0x171a1c, roughness: 0.93 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xc7d1d2, roughness: 0.24, metalness: 0.82 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x9ec4d3, roughness: 0.18, metalness: 0.18,
      transparent: true, opacity: 0.82, depthWrite: false
    }),
    genji: new THREE.MeshStandardMaterial({
      color: 0xf4f0e5, map: trafficGenjiPBR.map, bumpMap: trafficGenjiPBR.bumpMap,
      bumpScale: 0.015, roughness: 0.82
    }),
    lungi: new THREE.MeshStandardMaterial({
      color: 0x315a49, map: trafficLungiPBR.map, bumpMap: trafficLungiPBR.bumpMap,
      bumpScale: 0.015, roughness: 0.82
    }),
    deliveryBag: new THREE.MeshStandardMaterial({ color: 0xb6292f, roughness: 0.7 }),
    laneMarking: new THREE.MeshStandardMaterial({ color: 0x9b9b8c, roughness: 0.9 }),
    sedan: [
      new THREE.MeshStandardMaterial({ color: 0x526d7e, roughness: 0.42, metalness: 0.18, envMapIntensity: 0.65 }),
      new THREE.MeshStandardMaterial({ color: 0xe7e1d4, roughness: 0.48, metalness: 0.1, envMapIntensity: 0.55 }),
      new THREE.MeshStandardMaterial({ color: 0x8b3a31, roughness: 0.44, metalness: 0.16, envMapIntensity: 0.55 })
    ],
    headlight: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.85, 1.05) }),
    taillight: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.1, 0.12, 0.08) }),
    shopFacade: new THREE.MeshStandardMaterial({ color: 0x8c8172, roughness: 0.9 }),
    shopTrim: new THREE.MeshStandardMaterial({ color: 0x302a25, roughness: 0.58, metalness: 0.22 }),
    shopGlass: new THREE.MeshPhysicalMaterial({
      color: 0xc4d8dd, roughness: 0.24, metalness: 0.1,
      transparent: true, opacity: 0.5, depthWrite: false
    }),
    shopDownlight: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.3, 1.45, 0.62) }),
    bin: new THREE.MeshStandardMaterial({ color: 0xc92d32, roughness: 0.7 }),
    stools: [
      new THREE.MeshStandardMaterial({ color: 0x267d9b, roughness: 0.72 }),
      new THREE.MeshStandardMaterial({ color: 0xd35438, roughness: 0.72 }),
      new THREE.MeshStandardMaterial({ color: 0xe2b53c, roughness: 0.72 })
    ]
  };

  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: makeContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.86
  });
  const contactShadowGeo = new THREE.PlaneGeometry(1, 1);

  const softSmokeMat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: softSmokeTex },
      uColor: { value: new THREE.Color(0xd9dcd2) },
      uOpacity: { value: 0.8 },
      uViewportHeight: { value: window.innerHeight * Math.min(window.devicePixelRatio || 1, 2) }
    },
    vertexShader: `
      attribute float aSize;
      uniform float uViewportHeight;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = min(256.0, aSize * 0.5 * projectionMatrix[1][1] * uViewportHeight / max(0.001, -mvPosition.z));
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec3 uColor;
      uniform float uOpacity;
      void main() {
        vec4 smoke = texture2D(uMap, gl_PointCoord);
        float alpha = smoke.a * uOpacity;
        if (alpha < 0.003) discard;
        gl_FragColor = vec4(smoke.rgb * uColor, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    toneMapped: true
  });

  const sharedMats = new Set([
    treeBarkMat, leafMat, concreteMat, roadMat, walkwayMat, grassMat, sidewalkMat, curbMat,
    brickMat, graffitiWallMat, copingMat, tinMat, tankMat, terraMat, tireMat, coilBodyMat,
    waterMat, contactShadowMat, softSmokeMat, potSoilMat, plantLeafMat, flowerCenterMat,
    ...flowerPetalMats,
    curtainMat, windowSilhouetteMat, laundryMat, laundryLineMat, wallGlowMat,
    trafficCameraColliderMat,
    sharedEmissiveBulbMat,
    ...Object.values(trafficMats).flatMap((material) => Array.isArray(material) ? material : [material])
  ]);
  const sharedGeos = new Set([
    contactShadowGeo, plantLeafGeo, soilMoundGeo, flowerPetalGeo, flowerCenterGeo,
    trafficBoxGeo, trafficCylinderGeo, trafficSphereGeo, trafficWheelGeo, trafficCapsuleGeo, trafficSpokesGeo, laundryGeo,
    sharedEmissiveBulbGeo
  ]);
  const sharedTextures = new Set([
    softSmokeTex, curtainTexture, trafficGenjiPBR.map, trafficGenjiPBR.bumpMap, trafficGenjiPBR.roughnessMap,
    trafficLungiPBR.map, trafficLungiPBR.bumpMap, trafficLungiPBR.roughnessMap
  ]);

  function addContactShadow(parent, x, z, sx, sz = sx, y = 0.012) {
    const m = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.scale.set(sx, sz, 1);
    m.castShadow = false;
    m.receiveShadow = false;
    m.userData.excludeFromAO = true;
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
    const dist = 54 + ring * 24 + rng() * 18;
    const bx = Math.cos(angle) * dist * 1.15;
    const bz = Math.sin(angle) * dist * 0.98;
    const bw = 5.2 + rng() * 6.0;
    const bd = 5.2 + rng() * 6.0;
    const bh = 12 + rng() * (ring === 0 ? 18 : ring === 1 ? 26 : 36);
    buildingSpecs.push({ x: bx, z: bz, w: bw, d: bd, h: bh, yBase: -14, near: ring === 0 });
  }

  const facadePBR = createDhakaApartmentFacadePBR(1, 2);
  const skylineGroup = new THREE.Group();
  world.add(skylineGroup);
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
  skylineGroup.add(skylineBuildings);

  const neighborTanks = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.75, 0.75, 1.35, 12),
    new THREE.MeshStandardMaterial({ color: 0x0e4f7a, roughness: 0.55, envMapIntensity: 0.35 }),
    buildingSpecs.length
  );
  neighborTanks.frustumCulled = false;
  skylineGroup.add(neighborTanks);

  const dummy = new THREE.Object3D();
  const palette = [0x8b7e72, 0x767a7e, 0x997f6c, 0x7c6a62, 0x868a82];
  const colorTmp = new THREE.Color();

  const darkGlassMatrices = [];
  const warmCurtainMatrices = [];
  const warmCurtainColors = [];
  const windowFrameMatrices = [];
  const balconyMatrices = [];
  const balconyRailMatrices = [];
  const balconyPostMatrices = [];
  const acUnitMatrices = [];
  const windowSilhouettes = [];
  const laundryPieces = [];
  const laundryLinePoints = [];
  const wallGlowMatrices = [];
  const laundryPalette = [0x9b3443, 0x39745c, 0xd5b85a, 0x315e89, 0xeee4ca, 0x6d3e74];
  let windowSilhouetteBodies = null;
  let windowSilhouetteHeads = null;
  let laundryInstanced = null;
  let wallGlowInstanced = null;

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

        const railLength = Math.min(3.25, faceWidth * 0.52);
        const railX = bxPos + Math.sin(faceRotY) * 0.88;
        const railZ = bzPos + Math.cos(faceRotY) * 0.88;
        for (const railY of [wy - 0.18, wy + 0.12]) {
          const rail = new THREE.Matrix4();
          rail.makeRotationY(faceRotY);
          rail.scale(new THREE.Vector3(railLength, 0.055, 0.055));
          rail.setPosition(railX, railY, railZ);
          balconyRailMatrices.push(rail);
        }
        for (let post = 0; post < 5; post++) {
          const offset = (post / 4 - 0.5) * railLength;
          const postX = railX + Math.cos(faceRotY) * offset;
          const postZ = railZ - Math.sin(faceRotY) * offset;
          const postMatrix = new THREE.Matrix4();
          postMatrix.makeRotationY(faceRotY);
          postMatrix.scale(new THREE.Vector3(0.045, 0.32, 0.045));
          postMatrix.setPosition(postX, wy - 0.03, postZ);
          balconyPostMatrices.push(postMatrix);
        }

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
        const wx = useZFace ? b.x + offsetAlong : b.x + faceSign * (b.w * 0.5 + 0.07);
        const wz = useZFace ? b.z + faceSign * (b.d * 0.5 + 0.07) : b.z + offsetAlong;

        const fm = new THREE.Matrix4();
        fm.makeRotationY(faceRotY);
        fm.setPosition(wx, wy, wz);
        windowFrameMatrices.push(fm);

        if (rng() < 0.25) {
          const wm = new THREE.Matrix4();
          wm.makeRotationY(faceRotY);
          wm.setPosition(wx + (useZFace ? 0 : faceSign * 0.055), wy, wz + (useZFace ? faceSign * 0.055 : 0));
          warmCurtainMatrices.push(wm);
          const warmth = 0.72 + rng() * 0.35;
          warmCurtainColors.push(new THREE.Color(1.0 * warmth, 0.72 * warmth, 0.38 * warmth));
          if (windowSilhouettes.length < 110 && rng() < 0.25) {
            windowSilhouettes.push({ x: wx, y: wy - 0.08, z: wz, faceRotY, phase: rng() * Math.PI * 2 });
          }
        } else {
          const gm = new THREE.Matrix4();
          gm.makeRotationY(faceRotY);
          gm.setPosition(wx + (useZFace ? 0 : faceSign * 0.055), wy, wz + (useZFace ? faceSign * 0.055 : 0));
          darkGlassMatrices.push(gm);
        }

        if (b.near && fl > 0 && wy > 0.5 && wy < 12 && rng() < 0.12) {
          wallGlowMatrices.push({
            x: wx + (useZFace ? 0 : faceSign * 0.13),
            y: Math.max(0.6, wy - 0.62),
            z: wz + (useZFace ? faceSign * 0.13 : 0),
            faceRotY,
            scaleX: 0.72 + rng() * 0.48,
            scaleY: 0.18 + rng() * 0.15
          });
        }
      }

      if (b.near && fl > 0 && wy > 2.2 && wy < 11 && rng() < 0.24) {
        const lineX = useZFace ? b.x : b.x + faceSign * (b.w * 0.5 + 0.58);
        const lineZ = useZFace ? b.z + faceSign * (b.d * 0.5 + 0.58) : b.z;
        const lineY = wy - 0.18;
        const halfLength = Math.min(1.6, faceWidth * 0.24);
        laundryLinePoints.push(
          new THREE.Vector3(lineX - Math.cos(faceRotY) * halfLength, lineY, lineZ + Math.sin(faceRotY) * halfLength),
          new THREE.Vector3(lineX + Math.cos(faceRotY) * halfLength, lineY - 0.12, lineZ - Math.sin(faceRotY) * halfLength)
        );
        const count = 3 + Math.floor(rng() * 3);
        for (let cloth = 0; cloth < count; cloth++) {
          const offset = (cloth / Math.max(1, count - 1) - 0.5) * halfLength * 1.6;
          laundryPieces.push({
            x: lineX + Math.cos(faceRotY) * offset,
            y: lineY - 0.42,
            z: lineZ - Math.sin(faceRotY) * offset,
            faceRotY,
            phase: rng() * Math.PI * 2,
            color: new THREE.Color(laundryPalette[Math.floor(rng() * laundryPalette.length)])
          });
        }
      }
    }
  }
  skylineBuildings.instanceMatrix.needsUpdate = true;
  if (skylineBuildings.instanceColor) skylineBuildings.instanceColor.needsUpdate = true;
  skylineBuildings.computeBoundingSphere();
  neighborTanks.instanceMatrix.needsUpdate = true;
  neighborTanks.computeBoundingSphere();

  if (windowSilhouettes.length) {
    windowSilhouetteBodies = new THREE.InstancedMesh(trafficCapsuleGeo, windowSilhouetteMat, windowSilhouettes.length);
    windowSilhouetteHeads = new THREE.InstancedMesh(trafficSphereGeo, windowSilhouetteMat, windowSilhouettes.length);
    windowSilhouetteBodies.frustumCulled = false;
    windowSilhouetteHeads.frustumCulled = false;
    for (let i = 0; i < windowSilhouettes.length; i++) {
      const person = windowSilhouettes[i];
      dummy.position.set(person.x, person.y - 0.18, person.z);
      dummy.rotation.set(0, person.faceRotY, 0);
      dummy.scale.set(0.9, 1.15, 0.18);
      dummy.updateMatrix();
      windowSilhouetteBodies.setMatrixAt(i, dummy.matrix);
      dummy.position.y = person.y + 0.26;
      dummy.scale.set(0.075, 0.095, 0.06);
      dummy.updateMatrix();
      windowSilhouetteHeads.setMatrixAt(i, dummy.matrix);
    }
    windowSilhouetteBodies.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    windowSilhouetteHeads.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    windowSilhouetteBodies.instanceMatrix.needsUpdate = true;
    windowSilhouetteHeads.instanceMatrix.needsUpdate = true;
    windowSilhouetteBodies.computeBoundingSphere();
    windowSilhouetteHeads.computeBoundingSphere();
    skylineGroup.add(windowSilhouetteBodies, windowSilhouetteHeads);
  }

  if (laundryLinePoints.length) {
    const lineGeometry = new THREE.BufferGeometry().setFromPoints(laundryLinePoints);
    skylineGroup.add(new THREE.LineSegments(lineGeometry, laundryLineMat));
  }
  if (laundryPieces.length) {
    laundryInstanced = new THREE.InstancedMesh(laundryGeo, laundryMat, laundryPieces.length);
    laundryInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    laundryInstanced.frustumCulled = false;
    for (let i = 0; i < laundryPieces.length; i++) {
      const piece = laundryPieces[i];
      dummy.position.set(piece.x, piece.y, piece.z);
      dummy.rotation.set(0, piece.faceRotY, 0);
      dummy.scale.set(0.44, 0.72, 1);
      dummy.updateMatrix();
      laundryInstanced.setMatrixAt(i, dummy.matrix);
      laundryInstanced.setColorAt(i, piece.color);
    }
    laundryInstanced.instanceMatrix.needsUpdate = true;
    if (laundryInstanced.instanceColor) laundryInstanced.instanceColor.needsUpdate = true;
    laundryInstanced.computeBoundingSphere();
    skylineGroup.add(laundryInstanced);
  }
  if (wallGlowMatrices.length) {
    wallGlowInstanced = new THREE.InstancedMesh(trafficSphereGeo, wallGlowMat, wallGlowMatrices.length);
    wallGlowInstanced.frustumCulled = false;
    wallGlowInstanced.castShadow = false;
    wallGlowInstanced.receiveShadow = false;
    wallGlowInstanced.userData.excludeFromAO = true;
    for (let i = 0; i < wallGlowMatrices.length; i++) {
      const patch = wallGlowMatrices[i];
      dummy.position.set(patch.x, patch.y, patch.z);
      dummy.rotation.set(0, patch.faceRotY, 0);
      dummy.scale.set(patch.scaleX, patch.scaleY, 0.025);
      dummy.updateMatrix();
      wallGlowInstanced.setMatrixAt(i, dummy.matrix);
    }
    wallGlowInstanced.instanceMatrix.needsUpdate = true;
    wallGlowInstanced.computeBoundingSphere();
    skylineGroup.add(wallGlowInstanced);
  }

  if (windowFrameMatrices.length > 0) {
    const windowFrames = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1.05, 1.38, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.78 }),
      windowFrameMatrices.length
    );
    windowFrames.frustumCulled = false;
    windowFrameMatrices.forEach((m, idx) => windowFrames.setMatrixAt(idx, m));
    windowFrames.instanceMatrix.needsUpdate = true;
    windowFrames.computeBoundingSphere();
    skylineGroup.add(windowFrames);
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
    darkGlassWindows.computeBoundingSphere();
    skylineGroup.add(darkGlassWindows);
  }

  let warmCurtainWindows = null;
  if (warmCurtainMatrices.length > 0) {
    warmCurtainWindows = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.86, 1.18),
      curtainMat,
      warmCurtainMatrices.length
    );
    warmCurtainWindows.frustumCulled = false;
    warmCurtainMatrices.forEach((m, idx) => {
      warmCurtainWindows.setMatrixAt(idx, m);
      warmCurtainWindows.setColorAt(idx, warmCurtainColors[idx]);
    });
    warmCurtainWindows.instanceMatrix.needsUpdate = true;
    if (warmCurtainWindows.instanceColor) warmCurtainWindows.instanceColor.needsUpdate = true;
    warmCurtainWindows.computeBoundingSphere();
    skylineGroup.add(warmCurtainWindows);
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
    balconies.computeBoundingSphere();
    skylineGroup.add(balconies);
  }

  if (balconyRailMatrices.length > 0) {
    const balconyRailMat = new THREE.MeshStandardMaterial({ color: 0x42494a, roughness: 0.62, metalness: 0.48 });
    const balconyRails = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      balconyRailMat,
      balconyRailMatrices.length
    );
    balconyRails.frustumCulled = false;
    balconyRailMatrices.forEach((m, idx) => balconyRails.setMatrixAt(idx, m));
    balconyRails.instanceMatrix.needsUpdate = true;
    balconyRails.computeBoundingSphere();
    skylineGroup.add(balconyRails);

    const balconyPosts = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      balconyRailMat,
      balconyPostMatrices.length
    );
    balconyPosts.frustumCulled = false;
    balconyPostMatrices.forEach((m, idx) => balconyPosts.setMatrixAt(idx, m));
    balconyPosts.instanceMatrix.needsUpdate = true;
    balconyPosts.computeBoundingSphere();
    skylineGroup.add(balconyPosts);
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
    acUnits.computeBoundingSphere();
    skylineGroup.add(acUnits);
  }

  const beacons = [];
  const towerPositions = [[-58, -56, 36], [62, -48, 42], [-48, 66, 34], [54, 62, 38]];
  const towerMat = new THREE.MeshStandardMaterial({ color: 0x3b3e42, roughness: 0.7, metalness: 0.4 });
  for (let i = 0; i < towerPositions.length; i++) {
    const [tx, tz, th] = towerPositions[i];
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 1.15, th, 8), towerMat);
    mast.position.set(tx, th * 0.5 - 10, tz);
    skylineGroup.add(mast);

    const beaconMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 0.15, 0.1) });
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), beaconMat);
    beacon.position.set(tx, th - 9.8, tz);
    skylineGroup.add(beacon);
    beacons.push({ mat: beaconMat, phase: i * 1.4 });
  }

  // Subtle floating dust motes (tiny translucent particles)
  const moteCount = 80;
  const motes = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.018, 5, 4),
    new THREE.MeshBasicMaterial({ color: 0xffd7a8, transparent: true, opacity: 0.25, depthWrite: false }),
    moteCount
  );
  motes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  motes.frustumCulled = false;
  motes.castShadow = false;
  motes.receiveShadow = false;
  motes.userData.excludeFromAO = true;
  world.add(motes);
  const moteData = [];
  for (let i = 0; i < moteCount; i++) {
    const m = {
      x: (rng() - 0.5) * 38,
      y: 0.4 + rng() * 7.5,
      z: (rng() - 0.5) * 32,
      phase: rng() * Math.PI * 2,
      speed: 0.3 + rng() * 0.5
    };
    moteData.push(m);
    dummy.position.set(m.x, m.y, m.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    motes.setMatrixAt(i, dummy.matrix);
  }
  motes.instanceMatrix.needsUpdate = true;
  motes.computeBoundingSphere();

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
  const trafficVehicles = [];
  let trafficLaneMarkings = null;
  const trafficLights = [];
  let metroTrainGroup = null;
  let metroTrainX = -32;
  let generatorMeshRef = null;
  let genLedGreen = null;
  let genLedRed = null;
  let currentCoilCfg = { radiusBottom: 1.3, radiusTop: 2.3, height: 3.8, dps: 12 };

  // Level 02 Dhaka Mess Room Ceiling Fans & Load-Shedding state
  const messCeilingFans = [];
  const messTubeLights = [];
  const messWindStreaks = [];
  let messPowerOut = false;
  let messPowerCycleTimer = 0;
  let messPowerPhaseDuration = 24.0;
  let messFlickerTimer = 0;
  let messFanSpeedRatio = 1.0;
  let messLightBlend = 1.0;
  let messPendingPowerEvent = null;
  let messBaseSkySpec = null;
  const MESS_ROOM_OUTAGE_SKY = {
    hemiSky: 0x5c7eb0,
    hemiGround: 0x3b312a,
    hemiIntensity: 0.58,
    sunIntensity: 0.62,
    fillColor: 0x4c6496,
    fillIntensity: 0.44
  };
  const messOnHemiCol = new THREE.Color();
  const messOffHemiCol = new THREE.Color(MESS_ROOM_OUTAGE_SKY.hemiSky);
  const messOnGroundCol = new THREE.Color();
  const messOffGroundCol = new THREE.Color(MESS_ROOM_OUTAGE_SKY.hemiGround);
  const messOnFillCol = new THREE.Color();
  const messOffFillCol = new THREE.Color(MESS_ROOM_OUTAGE_SKY.fillColor);

  // Level 03 Dhanmondi Lake & Rabindra Sarobar state (kept untouched)
  let lakeWaterMat = null;
  let lakePetalsInstanced = null;
  const lakePetalData = [];
  const lakeWindShelters = [];
  let lakeGustNextDuration = 6.0;

  // Level 03 Dhaka Tong Tea Stall Adda state
  const tongKettlePos = new THREE.Vector3(-0.02, 1.32, -6.12);
  let tongKettleActive = false;
  let tongTvUpdater = null;

  // Level 04 Dhaka Hospital Dengue Ward Mosquito Nets & Aerosol Spray Sweep state
  const wardMosquitoNets = [];
  let wardSprayMist = null;
  const wardSprayData = [];
  let wardSprayTimer = 20.0;
  let wardSprayActive = 0;
  let wardSpraySide = -1;
  let wardPendingSprayEvent = null;

  // Level 05 Ground-Level Farmgate Dry Rain Shelters (Red Overbridge & Shop Awnings)
  const farmgateDryShelters = [];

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

  function addDynCyl(parent, x, y, z, rTop, rBot, h, mat, seg = 24, { cast = true, receive = true, surface = true, camBlock } = {}) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    parent.add(mesh);
    const shouldBlockCam = camBlock !== undefined ? camBlock : (rTop >= 0.14 || rBot >= 0.14);
    if (surface) surfaceColliders.push(mesh);
    if (shouldBlockCam) cameraColliders.push(mesh);
    return mesh;
  }

  function addEmissiveBulb(parent, x, y, z, scale = 1.0) {
    const bulb = new THREE.Mesh(sharedEmissiveBulbGeo, sharedEmissiveBulbMat);
    bulb.position.set(x, y, z);
    bulb.scale.setScalar(scale);
    bulb.castShadow = false;
    bulb.receiveShadow = false;
    bulb.userData.excludeFromAO = true;
    parent.add(bulb);
    return bulb;
  }

  function addEmissiveStreetLamp(x, z) {
    addDynCyl(dynamicGroup, x, 3.75, z, 0.075, 0.11, 7.5, trafficMats.shopTrim, 8, {
      cast: false,
      receive: false,
      surface: false,
      camBlock: false
    });
    addDynBox(dynamicGroup, x + 0.58, 7.25, z, 1.18, 0.07, 0.07, trafficMats.shopTrim, {
      cast: false,
      receive: false,
      surface: false,
      camBlock: false
    });
    addEmissiveBulb(dynamicGroup, x + 1.08, 7.18, z, 1.45);
  }

  function addWarmBulb(parent, x, y, z, intensity = 10, distance = 14) {
    const bulb = addEmissiveBulb(parent, x, y, z, 1.0);
    const light = new THREE.PointLight(0xffaa33, daytimeActive ? 0 : intensity, distance, 1.85);
    light.castShadow = false;
    light.position.set(x, y - 0.12, z);
    parent.add(light);
    return light;
  }

  function buildWarmStreetLamp(x, z) {
    addDynCyl(dynamicGroup, x, 3.75, z, 0.075, 0.11, 7.5, trafficMats.shopTrim, 10, {
      surface: false,
      camBlock: false
    });
    addDynBox(dynamicGroup, x + 0.58, 7.25, z, 1.18, 0.07, 0.07, trafficMats.shopTrim, {
      surface: false,
      camBlock: false
    });
    addWarmBulb(dynamicGroup, x + 1.08, 7.18, z, 7.2, 20);
  }

  function addTrafficPart(parent, geometry, material, position, scale) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(position[0], position[1], position[2]);
    mesh.scale.set(scale[0], scale[1], scale[2]);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    parent.add(mesh);
    return mesh;
  }

  function addTrafficRod(parent, start, end, radius, material) {
    const direction = new THREE.Vector3().subVectors(end, start);
    const mesh = addTrafficPart(
      parent,
      trafficCylinderGeo,
      material,
      [(start.x + end.x) * 0.5, (start.y + end.y) * 0.5, (start.z + end.z) * 0.5],
      [radius, direction.length(), radius]
    );
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    return mesh;
  }

  function addTrafficWheel(parent, x, y, z, radius, spoked, wheelList) {
    const wheel = new THREE.Group();
    wheel.position.set(x, y, z);
    wheel.scale.setScalar(radius / 0.565);
    wheel.userData.radius = radius;
    parent.add(wheel);
    const tire = new THREE.Mesh(trafficWheelGeo, trafficMats.tire);
    tire.rotation.y = Math.PI / 2;
    wheel.add(tire);
    const hub = new THREE.Mesh(trafficCylinderGeo, trafficMats.chrome);
    hub.rotation.z = Math.PI / 2;
    hub.scale.set(0.16, 0.11, 0.16);
    wheel.add(hub);
    if (spoked) {
      const spokes = new THREE.LineSegments(trafficSpokesGeo, trafficMats.chrome);
      wheel.add(spokes);
    }
    wheelList.push(wheel);
    return wheel;
  }

  function addMiniRider(parent, shirtMaterial, legMaterial, backpack = false) {
    const rider = new THREE.Group();
    rider.position.set(0, 0.12, -0.12);
    parent.add(rider);
    const torso = addTrafficPart(rider, trafficCapsuleGeo, shirtMaterial, [0, 0.96, 0], [0.82, 1.25, 0.72]);
    torso.rotation.x = -0.14;
    addTrafficPart(rider, trafficSphereGeo, trafficMats.frame, [0, 1.49, -0.025], [0.135, 0.15, 0.13]);
    rider.userData.pedalLegs = [];
    for (const [x, y, z] of [[-0.085, 1.59, 0.015], [0, 1.63, -0.015], [0.085, 1.59, 0.015]]) {
      addTrafficPart(rider, trafficSphereGeo, trafficMats.frame, [x, y, z], [0.057, 0.055, 0.06]);
    }
    for (const side of [-1, 1]) {
      const arm = addTrafficPart(rider, trafficCapsuleGeo, shirtMaterial, [side * 0.2, 0.95, -0.22], [0.3, 0.72, 0.3]);
      arm.rotation.x = -0.8;
      const leg = addTrafficPart(rider, trafficCapsuleGeo, legMaterial, [side * 0.09, 0.42, 0.08], [0.3, 0.74, 0.3]);
      leg.rotation.x = side * 0.42;
      rider.userData.pedalLegs.push({ mesh: leg, side });
    }
    if (backpack) {
      addTrafficPart(rider, trafficBoxGeo, trafficMats.deliveryBag, [0, 1.04, 0.22], [0.42, 0.52, 0.32]);
      addTrafficPart(rider, trafficBoxGeo, trafficMats.rickshawTrim, [0, 1.05, 0.39], [0.26, 0.08, 0.018]);
    }
    return rider;
  }

  function buildTrafficVehicle(type, x, z, direction, lane, index, scale = 0.92, roadY = 0.025, includeCollider = true, axis = 'x', spanOpts = null) {
    const root = new THREE.Group();
    root.position.set(x, roadY, z);
    root.rotation.y = axis === 'z'
      ? (direction > 0 ? Math.PI : 0)
      : (direction > 0 ? -Math.PI / 2 : Math.PI / 2);
    root.scale.setScalar(scale);
    dynamicGroup.add(root);
    const shW = type === 'bus' ? 2.8 : type === 'car' ? 2.2 : 1.75;
    const shD = type === 'bus' ? 6.8 : type === 'car' ? 4.6 : 3.0;
    addContactShadow(root, 0, 0, shW, shD, 0.015);
    const wheels = [];
    const headlights = [];

    if (type === 'bus') {
      const busMat = new THREE.MeshStandardMaterial({ color: index % 2 === 0 ? 0x167844 : 0xc0292d, roughness: 0.45, metalness: 0.14, side: THREE.FrontSide });
      const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f2, roughness: 0.42, side: THREE.FrontSide });
      addTrafficPart(root, trafficBoxGeo, busMat, [0, 1.38, 0], [2.12, 2.15, 6.2]);
      addTrafficPart(root, trafficBoxGeo, stripeMat, [0, 1.48, 0], [2.15, 0.36, 6.22]);
      addTrafficPart(root, trafficBoxGeo, trafficMats.glass, [0, 1.72, -3.11], [1.92, 0.92, 0.04]);
      addTrafficPart(root, trafficBoxGeo, trafficMats.glass, [0, 1.78, 0], [2.16, 0.65, 5.4]);
      addTrafficPart(root, trafficBoxGeo, stripeMat, [0, 2.52, 0], [1.85, 0.14, 5.2]);
      for (const [wx, wz] of [[-0.96, -1.95], [0.96, -1.95], [-0.96, 1.95], [0.96, 1.95]]) {
        addTrafficWheel(root, wx, 0.44, wz, 0.44, false, wheels);
      }
      for (const side of [-1, 1]) {
        const lamp = addTrafficPart(root, trafficSphereGeo, trafficMats.headlight, [side * 0.72, 0.68, -3.13], [0.16, 0.12, 0.06]);
        headlights.push(lamp);
        addTrafficPart(root, trafficSphereGeo, trafficMats.taillight, [side * 0.72, 0.72, 3.13], [0.14, 0.12, 0.05]);
      }
    } else if (type === 'motorbike') {
      const tankMat = new THREE.MeshStandardMaterial({ color: index % 2 === 0 ? 0xc2232c : 0x22386e, roughness: 0.32, metalness: 0.35, side: THREE.FrontSide });
      addTrafficPart(root, trafficBoxGeo, trafficMats.frame, [0, 0.62, 0.04], [0.24, 0.38, 1.25]);
      addTrafficPart(root, trafficBoxGeo, tankMat, [0, 0.86, -0.18], [0.30, 0.24, 0.56]);
      addTrafficPart(root, trafficBoxGeo, trafficMats.frame, [0, 0.78, 0.38], [0.26, 0.14, 0.55]);
      addTrafficRod(root, new THREE.Vector3(0, 0.52, -0.68), new THREE.Vector3(0, 1.04, -0.44), 0.025, trafficMats.chrome);
      addTrafficRod(root, new THREE.Vector3(-0.34, 1.02, -0.44), new THREE.Vector3(0.34, 1.02, -0.44), 0.022, trafficMats.chrome);
      addMiniRider(root, trafficMats.shopTrim, trafficMats.frame, false);
      const lamp = addTrafficPart(root, trafficSphereGeo, trafficMats.headlight, [0, 0.88, -0.78], [0.10, 0.10, 0.08]);
      headlights.push(lamp);
      addTrafficPart(root, trafficSphereGeo, trafficMats.taillight, [0, 0.78, 0.84], [0.07, 0.07, 0.05]);
      for (const [wx, wz] of [[0, -0.68], [0, 0.68]]) {
        addTrafficWheel(root, wx, 0.30, wz, 0.30, false, wheels);
      }
    } else if (type === 'cng') {
      addTrafficPart(root, trafficBoxGeo, trafficMats.cng, [0, 0.66, 0.08], [1.48, 0.62, 2.5]);
      addTrafficPart(root, trafficSphereGeo, trafficMats.cng, [0, 0.82, -0.82], [0.73, 0.3, 0.55]);
      addTrafficPart(root, trafficBoxGeo, trafficMats.cng, [0, 1.24, 0.26], [1.34, 0.68, 1.5]);
      addTrafficPart(root, trafficBoxGeo, trafficMats.glass, [0, 1.34, -0.48], [1.16, 0.43, 0.04]);
      addTrafficPart(root, trafficBoxGeo, trafficMats.cngStripe, [0, 1.05, -1.2], [1.42, 0.09, 0.12]);
      addTrafficPart(root, trafficBoxGeo, trafficMats.rickshaw, [0, 1.68, 0.24], [1.42, 0.1, 1.62]);
      for (const [wx, wz] of [[0, -0.96], [-0.66, 0.86], [0.66, 0.86]]) {
        addTrafficWheel(root, wx, 0.27, wz, 0.27, false, wheels);
      }
      for (const side of [-1, 1]) {
        const lamp = addTrafficPart(root, trafficSphereGeo, trafficMats.headlight, [side * 0.48, 0.7, -1.28], [0.13, 0.1, 0.07]);
        headlights.push(lamp);
        addTrafficPart(root, trafficSphereGeo, trafficMats.taillight, [side * 0.5, 0.72, 1.34], [0.1, 0.1, 0.05]);
      }
    } else if (type === 'rickshaw') {
      addTrafficPart(root, trafficBoxGeo, trafficMats.frame, [0, 0.68, 0.35], [0.98, 0.16, 1.0]);
      addTrafficPart(root, trafficBoxGeo, trafficMats.rickshaw, [0, 1.24, 0.62], [1.18, 0.88, 0.16]);
      addTrafficPart(root, trafficBoxGeo, trafficMats.rickshawTrim, [0, 1.73, 0.35], [1.26, 0.12, 0.9]);
      addTrafficPart(root, trafficBoxGeo, trafficMats.rickshaw, [0, 1.36, 0.66], [0.68, 0.08, 0.025]);
      addTrafficRod(root, new THREE.Vector3(0, 0.66, -1.05), new THREE.Vector3(0, 0.92, 0.25), 0.025, trafficMats.chrome);
      addMiniRider(root, trafficMats.cngStripe, trafficMats.lungi);
      for (const [wx, wz] of [[0, -1.0], [-0.62, 0.58], [0.62, 0.58]]) {
        addTrafficWheel(root, wx, 0.42, wz, 0.42, true, wheels);
      }
    } else if (type === 'delivery') {
      addTrafficRod(root, new THREE.Vector3(0, 0.55, -0.68), new THREE.Vector3(0, 0.8, 0.66), 0.022, trafficMats.frame);
      addTrafficRod(root, new THREE.Vector3(0, 0.55, -0.68), new THREE.Vector3(0, 0.72, 0.05), 0.018, trafficMats.chrome);
      addTrafficRod(root, new THREE.Vector3(0, 0.72, 0.05), new THREE.Vector3(0, 0.8, 0.66), 0.018, trafficMats.chrome);
      addTrafficPart(root, trafficBoxGeo, trafficMats.frame, [0, 0.91, 0.15], [0.4, 0.06, 0.22]);
      addTrafficRod(root, new THREE.Vector3(0, 0.8, -0.68), new THREE.Vector3(0, 1.12, -0.85), 0.018, trafficMats.chrome);
      addTrafficRod(root, new THREE.Vector3(-0.2, 1.1, -0.85), new THREE.Vector3(0.2, 1.1, -0.85), 0.018, trafficMats.chrome);
      const rider = addMiniRider(root, trafficMats.genji, trafficMats.lungi, true);
      for (const [wx, wz] of [[0, -0.72], [0, 0.72]]) {
        addTrafficWheel(root, wx, 0.35, wz, 0.35, true, wheels);
      }
      root.userData.pedaler = rider;
    } else {
      const paint = trafficMats.sedan[index % trafficMats.sedan.length];
      const isMicrobus = index % 4 === 3;
      addTrafficPart(root, trafficBoxGeo, paint, [0, 0.54, 0], [1.72, 0.54, isMicrobus ? 4.2 : 3.7]);
      addTrafficPart(root, trafficBoxGeo, paint, [0, 1.05, 0.02], [1.42, isMicrobus ? 0.9 : 0.68, isMicrobus ? 2.45 : 1.95]);
      addTrafficPart(root, trafficBoxGeo, trafficMats.glass, [0, 1.23, -0.78], [1.22, 0.42, 0.035]);
      addTrafficPart(root, trafficBoxGeo, trafficMats.glass, [0, 1.23, 0.82], [1.2, 0.4, 0.035]);
      for (const side of [-1, 1]) {
        const lamp = addTrafficPart(root, trafficSphereGeo, trafficMats.headlight, [side * 0.65, 0.59, isMicrobus ? -2.13 : -1.88], [0.13, 0.09, 0.06]);
        headlights.push(lamp);
        addTrafficPart(root, trafficSphereGeo, trafficMats.taillight, [side * 0.65, 0.6, isMicrobus ? 2.13 : 1.88], [0.11, 0.09, 0.05]);
      }
      const wheelZ = isMicrobus ? 1.35 : 1.17;
      for (const wx of [-0.78, 0.78]) {
        for (const wz of [-wheelZ, wheelZ]) addTrafficWheel(root, wx, 0.3, wz, 0.28, false, wheels);
      }
    }

    if (includeCollider) {
      const colliderDimensions = type === 'bus'
        ? [2.25, 2.75, 6.4]
        : type === 'motorbike'
          ? [0.85, 1.65, 1.95]
          : type === 'cng'
            ? [1.65, 1.95, 3.0]
            : type === 'rickshaw'
              ? [1.6, 2.15, 2.8]
              : type === 'delivery'
                ? [1.1, 1.8, 2.0]
                : index % 4 === 3
                  ? [1.95, 2.3, 4.8]
                  : [1.95, 1.7, 4.5];
      const cameraCollider = new THREE.Mesh(trafficBoxGeo, trafficCameraColliderMat);
      cameraCollider.position.y = colliderDimensions[1] * 0.5;
      cameraCollider.scale.set(...colliderDimensions);
      cameraCollider.layers.set(1);
      cameraCollider.castShadow = false;
      cameraCollider.receiveShadow = false;
      cameraCollider.userData.excludeFromAO = true;
      root.add(cameraCollider);
      cameraColliders.push(cameraCollider);

      const halfW = ((axis === 'z' ? colliderDimensions[0] : colliderDimensions[2]) * scale) * 0.48;
      const halfD = ((axis === 'z' ? colliderDimensions[2] : colliderDimensions[0]) * scale) * 0.48;
      root.userData.halfW = halfW;
      root.userData.halfD = halfD;
      root.userData.maxY = roadY + colliderDimensions[1] * scale;
    }

    trafficVehicles.push({
      root,
      wheels,
      headlights,
      direction,
      lane,
      axis,
      laneZ: z,
      laneX: x,
      index,
      initialX: x,
      speed: type === 'bus' ? 4.8 : type === 'motorbike' ? 6.2 : lane === 0 ? 4.4 : 3.8,
      phase: index * 1.7,
      scale,
      roadY,
      span: spanOpts?.span ?? (axis === 'z' ? 156 : 56),
      xMin: spanOpts?.xMin ?? -28,
      zMin: spanOpts?.zMin ?? -78,
      pedaler: root.userData.pedaler || null
    });
  }

  function buildTrafficForTheme(theme) {
    trafficVehicles.length = 0;
    if (theme === 'rooftop_dusk') {
      // Zero traffic on rooftop surface (y >= 0); distant ground-level Dhaka avenue sits 14m below
      const streetGroundY = -14.0;
      const groundRoadZ = -30.5;
      const road = new THREE.Mesh(new THREE.BoxGeometry(84, 0.16, 8.6), roadMat);
      road.position.set(0, streetGroundY - 0.08, groundRoadZ);
      road.receiveShadow = false;
      road.castShadow = false;
      road.userData.isSubground = true;
      dynamicGroup.add(road);

      const types = ['cng', 'rickshaw', 'delivery', 'car'];
      for (let i = 0; i < types.length; i++) {
        buildTrafficVehicle(types[i], -26 + i * 16, groundRoadZ - 1.6, 1, 0, i, 0.85, streetGroundY, false);
        buildTrafficVehicle(types[(i + 2) % types.length], -24 + i * 16, groundRoadZ + 1.8, -1, 1, i + 4, 0.85, streetGroundY, false);
      }
      for (const tv of trafficVehicles) {
        tv.root.traverse((o) => { o.userData.isSubground = true; });
      }
      return;
    }
    if (theme === 'farmgate_metro') {
      // Continuous North-South Two-Way Avenue Lanes separated by x=0 Central Median (-92 .. +92)
      const farmSpan = { zMin: -92, span: 184 };
      const southOuter = ['rickshaw', 'cng', 'motorbike', 'cng', 'rickshaw', 'cng']; // x = -6.7, dir = +1
      const southInner = ['bus', 'car', 'bus', 'motorbike', 'car']; // x = -2.7, dir = +1
      const northInner = ['bus', 'car', 'cng', 'bus', 'car']; // x = +2.7, dir = -1
      const northOuter = ['cng', 'rickshaw', 'motorbike', 'rickshaw', 'cng', 'rickshaw']; // x = +6.7, dir = -1

      southOuter.forEach((t, i) => {
        const z = -82 + i * 30 + (Math.abs(-82 + i * 30 - 7.5) < 5 ? -7 : 0);
        buildTrafficVehicle(t, -6.7, z, 1, 1, i, 0.90, 0.02, true, 'z', farmSpan);
      });
      southInner.forEach((t, i) => {
        const z = -72 + i * 36;
        buildTrafficVehicle(t, -2.7, z, 1, 0, i + 6, 0.92, 0.02, true, 'z', farmSpan);
      });
      northInner.forEach((t, i) => {
        const z = 78 - i * 36;
        buildTrafficVehicle(t, 2.7, z, -1, 0, i + 11, 0.92, 0.02, true, 'z', farmSpan);
      });
      northOuter.forEach((t, i) => {
        const z = 84 - i * 30;
        buildTrafficVehicle(t, 6.7, z, -1, 1, i + 16, 0.90, 0.02, true, 'z', farmSpan);
      });
      return;
    }
    if (theme === 'tong_adda') {
      // Extended -90 .. +90 two-lane evening neighborhood road strictly South of curb z = 11.2
      const dashCount = 26;
      const laneMarkings = new THREE.InstancedMesh(trafficBoxGeo, trafficMats.laneMarking, dashCount);
      laneMarkings.frustumCulled = false;
      for (let i = 0; i < dashCount; i++) {
        dummy.position.set(-87.5 + i * 7.0, 0.006, 16.5);
        dummy.scale.set(2.1, 0.02, 0.12);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        laneMarkings.setMatrixAt(i, dummy.matrix);
      }
      laneMarkings.instanceMatrix.needsUpdate = true;
      laneMarkings.computeBoundingSphere();
      laneMarkings.userData.isGround = true;
      dynamicGroup.add(laneMarkings);
      trafficLaneMarkings = laneMarkings;

      const tongSpan = { xMin: -90, span: 180 };
      const southLanes = [13.8, 19.0];
      const streetTypes = ['cng', 'rickshaw', 'car', 'motorbike', 'cng', 'rickshaw'];
      for (let lane = 0; lane < southLanes.length; lane++) {
        const dir = lane === 0 ? 1 : -1;
        for (let i = 0; i < streetTypes.length; i++) {
          const vx = -82 + i * 28.5;
          buildTrafficVehicle(streetTypes[(i + lane) % streetTypes.length], vx, southLanes[lane], dir, lane, i + lane * 6, 0.88, -0.02, true, 'x', tongSpan);
        }
      }
      return;
    }
    if (!['fuchka_street', 'biriyani_goli'].includes(theme)) return;

    // Dedicated 2-lane outer asphalt road corridor strictly bounded between curbs at z=13.7 and z=20.1
    addDynBox(dynamicGroup, 0, 0.11, 13.7, expandedArena.width - 1.2, 0.22, 0.34, curbMat, { camBlock: false });
    addDynBox(dynamicGroup, 0, 0.11, 20.1, expandedArena.width - 1.2, 0.22, 0.34, curbMat, { camBlock: false });

    trafficLaneMarkings = new THREE.InstancedMesh(
      trafficBoxGeo,
      trafficMats.laneMarking,
      8
    );
    trafficLaneMarkings.frustumCulled = false;
    for (let i = 0; i < 8; i++) {
      dummy.position.set(-25 + i * 7.2, 0.014, 16.9);
      dummy.scale.set(1.45, 0.025, 0.10);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      trafficLaneMarkings.setMatrixAt(i, dummy.matrix);
    }
    trafficLaneMarkings.instanceMatrix.needsUpdate = true;
    trafficLaneMarkings.computeBoundingSphere();
    trafficLaneMarkings.userData.isGround = true;
    dynamicGroup.add(trafficLaneMarkings);

    const lanes = [15.4, 18.4];
    const types = ['cng', 'rickshaw', 'delivery', 'car'];
    for (let lane = 0; lane < lanes.length; lane++) {
      const direction = lane === 0 ? 1 : -1;
      for (let i = 0; i < types.length; i++) {
        const x = -25 + i * 14.5;
        buildTrafficVehicle(types[i], x, lanes[lane], direction, lane, i + lane * 4, 0.90, 0.02, true);
      }
    }
  }

  function buildDhakaShopfront(x, z, signText, badgeText = 'DELIVERY', rotY = 0) {
    const shop = new THREE.Group();
    shop.position.set(x, 0, z);
    shop.rotation.y = rotY;
    dynamicGroup.add(shop);
    obstacleBoxes.push({
      minX: x - 2.7,
      maxX: x + 2.7,
      minZ: z - 1.4,
      maxZ: z + 1.4,
      maxY: 3.9
    });
    const shell = addDynBox(shop, 0, 1.9, -1.1, 5.2, 3.8, 0.42, trafficMats.shopFacade, { surface: false });
    shell.castShadow = false;
    addDynBox(shop, 0, 3.48, 0.15, 5.25, 0.16, 2.4, trafficMats.shopTrim, { surface: false });
    addDynBox(shop, -2.4, 1.88, -0.48, 0.3, 3.6, 1.55, trafficMats.shopFacade, { surface: false });
    addDynBox(shop, 2.4, 1.88, -0.48, 0.3, 3.6, 1.55, trafficMats.shopFacade, { surface: false });
    addDynBox(shop, 0, 1.55, -0.81, 3.85, 2.4, 0.055, trafficMats.shopGlass, { surface: false, camBlock: false });
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.35, 0.68),
      new THREE.MeshBasicMaterial({ map: createNeonSignTexture(signText), color: new THREE.Color(1.2, 1.2, 1.2), toneMapped: false })
    );
    sign.position.set(0, 2.92, -0.73);
    shop.add(sign);
    const badge = new THREE.Mesh(
      new THREE.PlaneGeometry(0.52, 0.58),
      new THREE.MeshBasicMaterial({ map: createNeonSignTexture(badgeText), toneMapped: false })
    );
    badge.position.set(2.56, 2.2, -0.52);
    badge.rotation.y = Math.PI / 2;
    shop.add(badge);

    for (const lx of [-1.4, 0, 1.4]) {
      const downlight = addTrafficPart(shop, trafficBoxGeo, trafficMats.shopDownlight, [lx, 3.36, 0.68], [0.24, 0.05, 0.18]);
      downlight.material = trafficMats.shopDownlight;
    }
    const pool = new THREE.PointLight(0xffc176, daytimeActive ? 0 : 5.2, 9.5, 1.8);
    pool.position.set(0, 2.95, 0.75);
    shop.add(pool);
    trafficLights.push({ light: pool, nightIntensity: 5.2 });

    const bin = addTrafficPart(shop, trafficCylinderGeo, trafficMats.bin, [2.95, 0.48, 0.62], [0.26, 0.88, 0.26]);
    const useMe = makeSpriteLabel('USE ME', '#fff0d6', '#a51f28');
    useMe.scale.set(0.58, 0.15, 1);
    useMe.position.set(2.95, 0.86, 0.89);
    shop.add(useMe);
    for (let stool = 0; stool < 3; stool++) {
      const sx = -0.82 + stool * 0.82;
      addTrafficPart(shop, trafficCylinderGeo, trafficMats.stools[stool], [sx, 0.36, 1.2], [0.25, 0.13, 0.25]);
      addTrafficPart(shop, trafficCylinderGeo, trafficMats.shopTrim, [sx, 0.17, 1.2], [0.065, 0.28, 0.065]);
    }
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
      [-19, 10.6, -18],
      [-7, 11.2, -20],
      [7, 10.8, -19],
      [19, 10.5, -17]
    ];
    for (let i = 0; i < rayOffsets.length; i++) {
      const [rx, ry, rz] = rayOffsets[i];
      const shaft = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 16), rayShaderMat);
      shaft.position.set(rx, ry, rz);
      shaft.rotation.y = Math.atan2(dir.x, dir.z) + 0.22 * (i % 2 ? 1 : -1);
      shaft.rotation.z = -0.56;
      shaft.rotation.x = 0.22;
      shaft.castShadow = false;
      shaft.receiveShadow = false;
      shaft.userData.excludeFromAO = true;
      dynamicGroup.add(shaft);
    }
  }

  function buildDhakaPoster(x, y, z, rotY = 0, variant = 'tolet', w = 0.88, h = 1.12) {
    const poster = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({
        map: createDhakaPosterTexture(variant),
        roughness: 0.72,
        side: THREE.FrontSide
      })
    );
    poster.position.set(x, y, z);
    poster.rotation.y = rotY;
    poster.receiveShadow = true;
    dynamicGroup.add(poster);
    return poster;
  }

  function buildHighwayAreaSign(titleBn, subEn, x, z, rotY = 0) {
    const gantry = new THREE.Group();
    gantry.position.set(x, 0, z);
    gantry.rotation.y = rotY;
    dynamicGroup.add(gantry);

    const steelMat = new THREE.MeshStandardMaterial({ color: 0x626b70, roughness: 0.48, metalness: 0.65 });
    for (const px of [-2.05, 2.05]) {
      addContactShadow(gantry, px, 0, 0.72, 0.72, 0.012);
      addDynCyl(gantry, px, 2.75, 0, 0.11, 0.13, 5.5, steelMat, 10, { surface: false, camBlock: true });
    }
    addDynBox(gantry, 0, 5.35, -0.06, 4.75, 1.56, 0.12, steelMat, { surface: false, camBlock: true });

    const signMat = new THREE.MeshStandardMaterial({
      map: createHighwayAreaSignTexture(titleBn, subEn),
      roughness: 0.36,
      metalness: 0.08,
      side: THREE.FrontSide
    });
    const front = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.44), signMat);
    front.position.set(0, 5.35, 0.01);
    gantry.add(front);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.44), signMat);
    back.position.set(0, 5.35, -0.13);
    back.rotation.y = Math.PI;
    gantry.add(back);

    const worldCos = Math.cos(rotY);
    const worldSin = Math.sin(rotY);
    for (const px of [-2.05, 2.05]) {
      obstacleCircles.push({
        x: x + px * worldCos,
        z: z - px * worldSin,
        radius: 0.25,
        maxY: 5.8
      });
    }
    return gantry;
  }

  function buildCoconutPalm(parent, x, z, height = 8.4, lean = 0.14) {
    const palm = new THREE.Group();
    palm.position.set(x, 0, z);
    parent.add(palm);

    const palmBark = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.94 });
    const palmLeaf = new THREE.MeshStandardMaterial({ color: 0x264a20, roughness: 0.85, side: THREE.FrontSide });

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
      cameraColliders.push(m);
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
    cameraColliders.push(t);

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

  function buildKrishnachuraTree(x, z, scale = 1.0, registerWindShelter = false) {
    const krishBlossomMats = [
      new THREE.MeshStandardMaterial({ color: 0xe6361c, roughness: 0.74, side: THREE.FrontSide }),
      new THREE.MeshStandardMaterial({ color: 0xf25b22, roughness: 0.74, side: THREE.FrontSide }),
      new THREE.MeshStandardMaterial({ color: 0xff7b29, roughness: 0.72, side: THREE.FrontSide })
    ];
    const kt = new THREE.Group();
    kt.position.set(x, 0, z);
    kt.scale.setScalar(scale);
    dynamicGroup.add(kt);
    addContactShadow(kt, 0, 0, 4.2, 4.2, 0.012);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 4.2, 8), treeBarkMat);
    trunk.position.y = 2.1;
    trunk.castShadow = true;
    kt.add(trunk);
    cameraColliders.push(trunk);

    const branchDirs = [[-1.2, 3.9, -0.5, 0.55], [1.2, 4.0, 0.6, -0.55], [0.2, 4.2, -1.1, 0.35], [-0.4, 4.1, 1.1, -0.35]];
    for (const [bx, by, bz, rz] of branchDirs) {
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 2.8, 7), treeBarkMat);
      br.position.set(bx * 0.55, by - 0.55, bz * 0.55);
      br.rotation.z = rz;
      br.rotation.x = bz * 0.35;
      br.castShadow = true;
      kt.add(br);
    }

    const crowns = [
      [0, 5.2, 0, 2.35, 0],
      [-1.7, 4.8, 0.7, 1.9, 1],
      [1.7, 4.9, -0.7, 1.95, 2],
      [0.4, 5.5, 1.3, 1.75, 0],
      [-0.5, 5.0, -1.4, 1.8, 1]
    ];
    for (const [cx, cy, cz, rad, mi] of crowns) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), krishBlossomMats[mi]);
      puff.position.set(cx, cy, cz);
      puff.scale.set(1.48, 0.44, 1.42);
      puff.castShadow = true;
      kt.add(puff);
    }
    obstacleCircles.push({ x, z, radius: 0.62 * scale, maxY: 4.0 });
    if (registerWindShelter) {
      lakeWindShelters.push({ x, z, halfW: 1.55 * scale, frontMargin: 0.4, leewardDepth: 3.4 * scale, maxY: 4.5 });
    }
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
    cameraColliders.push(deck);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(54, 0.18, 3.3), bridgeMat);
    roof.position.set(0, 8.65, zPos);
    roof.castShadow = true;
    dynamicGroup.add(roof);
    cameraColliders.push(roof);
    for (let x = -24; x <= 24; x += 4.4) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.85, 0.16), bridgeMat);
      post.position.set(x, 7.22, zPos + 1.25);
      dynamicGroup.add(post);
      cameraColliders.push(post);
    }
    for (const px of [-17.5, 17.5]) {
      const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 6.2, 12), bridgeMat);
      pier.position.set(px, 3.0, zPos);
      dynamicGroup.add(pier);
      cameraColliders.push(pier);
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
    const puffGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(7 * 3);
    const sizes = new Float32Array(7);
    puffGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
    puffGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1).setUsage(THREE.DynamicDrawUsage));
    const puffs = new THREE.Points(puffGeo, softSmokeMat);
    puffs.castShadow = false;
    puffs.receiveShadow = false;
    puffs.frustumCulled = false;
    puffs.userData.excludeFromAO = true;
    parent.add(puffs);
    for (let i = 0; i < 7; i++) {
      steamPuffs.push({ points: puffs, index: i, baseX: x, baseY: y, baseZ: z, phase: i * 0.85 });
    }
  }

  // ---------------------------------------------------------------------------
  // 6. Breeding Containers & Soft Gaussian Coil Smoke
  // ---------------------------------------------------------------------------
  const OUTDOOR_POT_LAYOUTS = [
    { x: -12.5, z: 9.8, kind: 'flower pot' },
    { x: 4.8, z: -1.2, kind: 'flower pot' },
    { x: 16.2, z: 9.4, kind: 'flower pot' },
    { x: -4.5, z: 10.6, kind: 'discarded tire' },
    { x: 8.6, z: 11.2, kind: 'discarded tire' },
    { x: -13.6, z: -2.6, kind: 'flower pot' }
  ];

  const BIRIYANI_POT_LAYOUTS = [
    { x: 9.8, z: -10.5, kind: 'water drum' }, // Blue plastic drum right outside Haji Nanna (Image 6!)
    { x: 7.4, z: -9.8, kind: 'water bucket' },
    { x: -12.5, z: 9.8, kind: 'flower pot' },
    { x: -3.5, z: 10.8, kind: 'discarded tire' },
    { x: 14.2, z: 8.6, kind: 'flower pot' }
  ];

  const PARK_POT_LAYOUTS = [
    { x: -11.5, z: 9.2, kind: 'flower pot' },
    { x: 4.8, z: -0.5, kind: 'flower pot' },
    { x: 14.8, z: 8.4, kind: 'water bucket' },
    { x: -5.2, z: 11.4, kind: 'discarded tire' },
    { x: 8.5, z: -9.2, kind: 'flower pot' }
  ];

  const MESS_POT_LAYOUTS = [
    { x: -7.2, z: 6.4, kind: 'plastic bathroom bucket' },
    { x: -9.0, z: -3.8, kind: 'window flower vase' },
    { x: 9.5, z: -5.6, kind: 'ac drip tray' },
    { x: 6.8, z: 6.6, kind: 'plastic bathroom bucket' }
  ];

  const LAKE_POT_LAYOUTS = [
    { x: -9.8, z: -3.2, kind: 'coconut shell', yBase: 0.18 },
    { x: 1.6, z: -7.7, kind: 'moored boat', yBase: -0.18 },
    { x: 7.8, z: -3.3, kind: 'coconut shell', yBase: 0.18 },
    { x: -18.5, z: -3.1, kind: 'lakeside planter', yBase: 0.18 },
    { x: 19.6, z: -3.1, kind: 'lakeside planter', yBase: 0.18 }
  ];

  const TONG_POT_LAYOUTS = [
    { x: -4.8, z: -6.2, kind: 'cup washing bucket', yBase: 0 },
    { x: 2.5, z: -6.4, kind: 'water drum', yBase: 0 },
    { x: -2.2, z: 8.6, kind: 'drain grate puddle', yBase: 0 },
    { x: -12.6, z: -2.8, kind: 'rainwater cups and shells', yBase: 0 },
    { x: 11.2, z: 8.4, kind: 'drain grate puddle', yBase: 0 }
  ];

  const WARD_POT_LAYOUTS = [
    { x: -6.8, z: -2.8, kind: 'hospital wash basin', yBase: 0 },
    { x: 2.6, z: -8.6, kind: 'nurse flower vase', yBase: 1.02 },
    { x: 6.8, z: 2.8, kind: 'water cooler drip tray', yBase: 0 },
    { x: -6.8, z: 2.8, kind: 'hospital wash basin', yBase: 0 },
    { x: 6.8, z: -2.8, kind: 'hospital wash basin', yBase: 0 }
  ];

  const FARMGATE_POT_LAYOUTS = [
    { x: -9.8, z: 4.8, kind: 'discarded tire', yBase: 0.18 },
    { x: -8.6, z: -4.2, kind: 'drain grate puddle', yBase: 0.0 },
    { x: 10.2, z: -2.0, kind: 'construction bucket', yBase: 0.18 },
    { x: 8.6, z: 5.2, kind: 'wet pothole', yBase: 0.0 },
    { x: -10.2, z: -14.8, kind: 'construction bucket', yBase: 0.18 },
    { x: 8.7, z: -15.2, kind: 'drain grate puddle', yBase: 0.0 }
  ];

  const OUTDOOR_COIL_LAYOUTS = [
    new THREE.Vector3(-7.2, 0.02, 3.8),
    new THREE.Vector3(7.4, 0.02, -5.8),
    new THREE.Vector3(-1.4, 0.02, -10.4),
    new THREE.Vector3(14.5, 0.02, 1.4),
    new THREE.Vector3(-14.5, 0.02, 4.5),
    new THREE.Vector3(2.2, 0.02, 8.8)
  ];

  const MESS_COIL_LAYOUTS = [
    new THREE.Vector3(0.0, 0.02, -7.8)
  ];

  const LAKE_COIL_LAYOUTS = [
    new THREE.Vector3(14.2, 0.02, 7.6),
    new THREE.Vector3(-12.8, 0.02, 7.8)
  ];

  const TONG_COIL_LAYOUTS = [
    new THREE.Vector3(-4.2, 0.02, 0.4),
    new THREE.Vector3(6.8, 0.02, -6.4)
  ];

  const WARD_COIL_LAYOUTS = [
    new THREE.Vector3(-4.8, 0.02, -6.8),
    new THREE.Vector3(4.8, 0.02, 6.8)
  ];

  const FARMGATE_COIL_LAYOUTS = [
    new THREE.Vector3(-13.8, 0.20, 8.2),
    new THREE.Vector3(13.8, 0.20, -7.2),
    new THREE.Vector3(-13.8, 0.20, -7.8),
    new THREE.Vector3(13.8, 0.20, 10.5)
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
      cameraColliders.push(tire);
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
    } else if (kind === 'plastic bathroom bucket') {
      addContactShadow(g, 0, 0, 1.28, 1.28, 0.011);
      const bucketMat = new THREE.MeshStandardMaterial({ color: 0xc92c3e, roughness: 0.36, metalness: 0.04, side: THREE.FrontSide });
      const bWall = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.36, 0.64, 24, 1, true), bucketMat);
      bWall.position.y = 0.32;
      bWall.castShadow = true;
      bWall.receiveShadow = true;
      g.add(bWall);
      surfaceColliders.push(bWall);
      cameraColliders.push(bWall);
      const bInner = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.33, 0.60, 24, 1, true), bucketMat);
      bInner.position.y = 0.31;
      bInner.scale.x = -1;
      g.add(bInner);
      const bBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.04, 24), bucketMat);
      bBottom.position.y = 0.025;
      g.add(bBottom);
      const bRim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.032, 8, 24), bucketMat);
      bRim.rotation.x = Math.PI / 2;
      bRim.position.y = 0.64;
      g.add(bRim);
      surfaceColliders.push(bRim);
      const mug = addDynCyl(g, 0.62, 0.14, 0.22, 0.12, 0.10, 0.28, new THREE.MeshStandardMaterial({ color: 0x1a7fc4, roughness: 0.35, side: THREE.FrontSide }), 16);
      mug.castShadow = true;
      waterY = yBase + 0.52;
      obstacleCircles.push({ x, z, radius: 0.62, maxY: yBase + 0.72 });
    } else if (kind === 'window flower vase') {
      addContactShadow(g, 0, 0, 1.18, 1.18, 0.011);
      const vaseMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb8, roughness: 0.42, metalness: 0.05, side: THREE.FrontSide });
      const vaseWall = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.30, 0.74, 24, 1, true), vaseMat);
      vaseWall.position.y = 0.37;
      vaseWall.castShadow = true;
      vaseWall.receiveShadow = true;
      g.add(vaseWall);
      surfaceColliders.push(vaseWall);
      cameraColliders.push(vaseWall);
      const vaseInner = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.27, 0.70, 24, 1, true), vaseMat);
      vaseInner.position.y = 0.36;
      vaseInner.scale.x = -1;
      g.add(vaseInner);
      const vaseBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.04, 24), vaseMat);
      vaseBottom.position.y = 0.025;
      g.add(vaseBottom);
      const vaseRim = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.035, 8, 24), vaseMat);
      vaseRim.rotation.x = Math.PI / 2;
      vaseRim.position.y = 0.74;
      g.add(vaseRim);
      for (let stem = 0; stem < 4; stem++) {
        const ang = stem * Math.PI * 0.5 + 0.4;
        const leaf = new THREE.Mesh(plantLeafGeo, plantLeafMat);
        leaf.scale.set(0.055, 0.38, 0.028);
        leaf.position.set(Math.cos(ang) * 0.22, 0.88, Math.sin(ang) * 0.22);
        leaf.rotation.z = Math.cos(ang) * -0.45;
        leaf.rotation.x = Math.sin(ang) * 0.45;
        g.add(leaf);
      }
      waterY = yBase + 0.62;
      obstacleCircles.push({ x, z, radius: 0.56, maxY: yBase + 0.85 });
    } else if (kind === 'ac drip tray') {
      addContactShadow(g, 0, 0, 1.38, 1.15, 0.011);
      const trayPlasticMat = new THREE.MeshStandardMaterial({ color: 0xcbd2d8, roughness: 0.48, metalness: 0.04, side: THREE.FrontSide });
      addDynBox(g, 0, 0.04, 0, 0.96, 0.06, 0.78, trayPlasticMat, { camBlock: false });
      addDynBox(g, 0, 0.16, -0.37, 0.96, 0.24, 0.05, trayPlasticMat, { camBlock: true });
      addDynBox(g, 0, 0.16, 0.37, 0.96, 0.24, 0.05, trayPlasticMat, { camBlock: true });
      addDynBox(g, -0.46, 0.16, 0, 0.05, 0.24, 0.78, trayPlasticMat, { camBlock: true });
      addDynBox(g, 0.46, 0.16, 0, 0.05, 0.24, 0.78, trayPlasticMat, { camBlock: true });
      waterY = yBase + 0.21;
      obstacleCircles.push({ x, z, radius: 0.64, maxY: yBase + 0.38 });
    } else if (kind === 'coconut shell') {
      addContactShadow(g, 0, 0, 1.05, 1.05, 0.011);
      const huskMat = new THREE.MeshStandardMaterial({ color: 0x2d7d32, roughness: 0.72, side: THREE.FrontSide });
      const fleshMat = new THREE.MeshStandardMaterial({ color: 0xf4efe3, roughness: 0.65, side: THREE.FrontSide });
      const shellWall = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.16, 0.24, 18, 1, true), huskMat);
      shellWall.position.y = 0.12;
      shellWall.castShadow = true;
      shellWall.receiveShadow = true;
      g.add(shellWall);
      surfaceColliders.push(shellWall);
      cameraColliders.push(shellWall);
      const shellInner = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.13, 0.22, 18, 1, true), fleshMat);
      shellInner.position.y = 0.115;
      shellInner.scale.x = -1;
      g.add(shellInner);
      const shellBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.15, 0.04, 16), huskMat);
      shellBase.position.y = 0.02;
      g.add(shellBase);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.025, 8, 18), fleshMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.24;
      g.add(rim);
      // Companion tilted coconut half & straw nearby
      const second = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.11, 0.19, 14, 1, true), huskMat);
      second.position.set(0.38, 0.09, 0.20);
      second.rotation.z = -0.35;
      second.castShadow = true;
      g.add(second);
      const straw = addDynCyl(g, -0.26, 0.16, 0.22, 0.012, 0.012, 0.34, new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, side: THREE.FrontSide }), 8, { surface: false, camBlock: false });
      straw.rotation.z = 0.48;
      waterY = yBase + 0.19;
      obstacleCircles.push({ x, z, radius: 0.56, maxY: yBase + 0.40 });
    } else if (kind === 'moored boat') {
      const boatWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.82, side: THREE.FrontSide });
      const boatTrimMat = new THREE.MeshStandardMaterial({ color: 0x2f483d, roughness: 0.72, side: THREE.FrontSide });
      // Wooden boat plank floor, low gunwales, bow/stern, thwart benches & oars
      addDynBox(g, 0, 0.06, 0, 2.75, 0.08, 1.24, boatWoodMat, { camBlock: true });
      addDynBox(g, 0, 0.24, -0.59, 2.85, 0.34, 0.08, boatWoodMat, { camBlock: true });
      addDynBox(g, 0, 0.24, 0.59, 2.85, 0.34, 0.08, boatWoodMat, { camBlock: true });
      addDynBox(g, -1.39, 0.24, 0, 0.14, 0.34, 1.18, boatTrimMat, { camBlock: true });
      addDynBox(g, 1.39, 0.24, 0, 0.14, 0.34, 1.18, boatTrimMat, { camBlock: true });
      // Tapered wooden bow and stern tips + thwart seats + oars
      addDynBox(g, -1.66, 0.24, 0, 0.42, 0.30, 0.58, boatTrimMat, { camBlock: false });
      addDynBox(g, 1.66, 0.24, 0, 0.42, 0.30, 0.58, boatTrimMat, { camBlock: false });
      addDynBox(g, -0.84, 0.34, 0, 0.34, 0.06, 1.12, boatTrimMat, { camBlock: false });
      addDynBox(g, 0.84, 0.34, 0, 0.34, 0.06, 1.12, boatTrimMat, { camBlock: false });
      addDynCyl(g, 0.12, 0.43, 0.54, 0.022, 0.026, 2.35, boatWoodMat, 8, { surface: false, camBlock: false }).rotation.z = Math.PI * 0.5;
      waterY = yBase + 0.18;
    } else if (kind === 'lakeside planter') {
      addContactShadow(g, 0, 0, 1.35, 1.35, 0.011);
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0x82847e, roughness: 0.90, side: THREE.FrontSide });
      const ringWall = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.62, 0.40, 20, 1, true), stoneMat);
      ringWall.position.y = 0.20;
      ringWall.castShadow = true;
      ringWall.receiveShadow = true;
      g.add(ringWall);
      surfaceColliders.push(ringWall);
      cameraColliders.push(ringWall);
      const ringInner = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.54, 0.38, 20, 1, true), stoneMat);
      ringInner.position.y = 0.19;
      ringInner.scale.x = -1;
      g.add(ringInner);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.05, 20), stoneMat);
      base.position.y = 0.03;
      g.add(base);
      const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.05, 8, 20), stoneMat);
      topRim.rotation.x = Math.PI / 2;
      topRim.position.y = 0.40;
      g.add(topRim);
      surfaceColliders.push(topRim);
      waterY = yBase + 0.33;
      obstacleCircles.push({ x, z, radius: 0.72, maxY: yBase + 0.52 });
    } else if (kind === 'hospital wash basin') {
      addContactShadow(g, 0, 0, 1.38, 1.38, 0.011);
      const basinMat = new THREE.MeshStandardMaterial({ color: 0x2a88a8, roughness: 0.36, metalness: 0.05, side: THREE.FrontSide });
      const bWall = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.40, 0.34, 24, 1, true), basinMat);
      bWall.position.y = 0.17;
      bWall.castShadow = true;
      bWall.receiveShadow = true;
      g.add(bWall);
      surfaceColliders.push(bWall);
      cameraColliders.push(bWall);
      const bInner = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.37, 0.31, 24, 1, true), basinMat);
      bInner.position.y = 0.165;
      bInner.scale.x = -1;
      g.add(bInner);
      const bBase = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.04, 24), basinMat);
      bBase.position.y = 0.02;
      g.add(bBase);
      const bRim = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.032, 8, 24), basinMat);
      bRim.rotation.x = Math.PI / 2;
      bRim.position.y = 0.34;
      g.add(bRim);
      surfaceColliders.push(bRim);
      waterY = yBase + 0.27;
      obstacleCircles.push({ x, z, radius: 0.70, maxY: yBase + 0.44 });
    } else if (kind === 'nurse flower vase') {
      const vaseMat = new THREE.MeshStandardMaterial({ color: 0xf0ece0, roughness: 0.34, metalness: 0.06, side: THREE.FrontSide });
      const vWall = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.24, 0.48, 20, 1, true), vaseMat);
      vWall.position.y = 0.24;
      vWall.castShadow = true;
      g.add(vWall);
      surfaceColliders.push(vWall);
      const vInner = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.21, 0.45, 20, 1, true), vaseMat);
      vInner.position.y = 0.235;
      vInner.scale.x = -1;
      g.add(vInner);
      const vBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.04, 20), vaseMat);
      vBase.position.y = 0.02;
      g.add(vBase);
      const vRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.026, 8, 20), vaseMat);
      vRim.rotation.x = Math.PI / 2;
      vRim.position.y = 0.48;
      g.add(vRim);
      for (let st = 0; st < 4; st++) {
        const ang = st * Math.PI * 0.5 + 0.35;
        const leaf = new THREE.Mesh(plantLeafGeo, plantLeafMat);
        leaf.scale.set(0.045, 0.28, 0.024);
        leaf.position.set(Math.cos(ang) * 0.17, 0.58, Math.sin(ang) * 0.17);
        leaf.rotation.z = Math.cos(ang) * -0.4;
        leaf.rotation.x = Math.sin(ang) * 0.4;
        g.add(leaf);
      }
      waterY = yBase + 0.39;
    } else if (kind === 'water cooler drip tray') {
      addContactShadow(g, 0.44, 0, 1.35, 1.25, 0.011);
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0xeaf0f2, roughness: 0.42, metalness: 0.06, side: THREE.FrontSide });
      const jugMat = new THREE.MeshPhysicalMaterial({ color: 0x5cc4ea, roughness: 0.18, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.FrontSide });
      const trayMat = new THREE.MeshStandardMaterial({ color: 0x9aa4aa, roughness: 0.55, side: THREE.FrontSide });
      // Standing water dispenser behind the drip tray (dispenser offset x = +0.58 toward aisle side)
      addDynBox(g, 0.58, 0.62, 0, 0.56, 1.24, 0.56, bodyMat, { camBlock: true });
      const jug = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.52, 16), jugMat);
      jug.position.set(0.58, 1.50, 0);
      jug.castShadow = false;
      jug.userData.excludeFromAO = true;
      g.add(jug);
      // Open stagnant drip tray directly at spot center (0, 0)
      addDynBox(g, 0, 0.03, 0, 0.74, 0.06, 0.58, trayMat, { camBlock: false });
      addDynBox(g, 0, 0.11, -0.27, 0.74, 0.18, 0.04, trayMat, { camBlock: false });
      addDynBox(g, 0, 0.11, 0.27, 0.74, 0.18, 0.04, trayMat, { camBlock: false });
      addDynBox(g, -0.35, 0.11, 0, 0.04, 0.18, 0.58, trayMat, { camBlock: false });
      addDynBox(g, 0.35, 0.11, 0, 0.04, 0.18, 0.58, trayMat, { camBlock: false });
      waterY = yBase + 0.17;
      obstacleCircles.push({ x: x + 0.58, z, radius: 0.48, maxY: yBase + 1.85 });
    } else if (kind === 'drain grate puddle') {
      const collarMat = new THREE.MeshStandardMaterial({ color: 0x5c605e, roughness: 0.88, side: THREE.FrontSide });
      const ironMat = new THREE.MeshStandardMaterial({ color: 0x262a2d, roughness: 0.62, metalness: 0.65, side: THREE.FrontSide });
      addDynBox(g, 0, 0.04, -0.44, 1.18, 0.08, 0.12, collarMat, { camBlock: false });
      addDynBox(g, 0, 0.04, 0.44, 1.18, 0.08, 0.12, collarMat, { camBlock: false });
      addDynBox(g, -0.54, 0.04, 0, 0.10, 0.08, 0.92, collarMat, { camBlock: false });
      addDynBox(g, 0.54, 0.04, 0, 0.10, 0.08, 0.92, collarMat, { camBlock: false });
      for (let gx = -0.36; gx <= 0.37; gx += 0.18) {
        addDynBox(g, gx, 0.035, 0, 0.045, 0.04, 0.72, ironMat, { surface: false, camBlock: false });
      }
      waterY = yBase + 0.068;
    } else if (kind === 'construction bucket') {
      addContactShadow(g, 0, 0, 1.25, 1.25, 0.011);
      const cBucketMat = new THREE.MeshStandardMaterial({ color: 0xe28d1e, roughness: 0.55, metalness: 0.04, side: THREE.FrontSide });
      const cWall = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.35, 0.62, 22, 1, true), cBucketMat);
      cWall.position.y = 0.31;
      cWall.castShadow = true;
      cWall.receiveShadow = true;
      g.add(cWall);
      surfaceColliders.push(cWall);
      cameraColliders.push(cWall);
      const cInner = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.58, 22, 1, true), cBucketMat);
      cInner.position.y = 0.30;
      cInner.scale.x = -1;
      g.add(cInner);
      const cBase = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 20), cBucketMat);
      cBase.position.y = 0.02;
      g.add(cBase);
      const cRim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.032, 8, 22), cBucketMat);
      cRim.rotation.x = Math.PI / 2;
      cRim.position.y = 0.62;
      g.add(cRim);
      surfaceColliders.push(cRim);
      waterY = yBase + 0.52;
      obstacleCircles.push({ x, z, radius: 0.58, maxY: yBase + 0.72 });
    } else if (kind === 'wet pothole') {
      const asphaltLipMat = new THREE.MeshStandardMaterial({ color: 0x3b3d40, roughness: 0.94, side: THREE.FrontSide });
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.08, 8, 20), asphaltLipMat);
      lip.rotation.x = Math.PI / 2;
      lip.scale.set(1.08, 0.92, 0.35);
      lip.position.y = 0.025;
      g.add(lip);
      waterY = yBase + 0.045;
    } else if (kind === 'cup washing bucket') {
      addContactShadow(g, 0, 0, 1.32, 1.32, 0.011);
      const washBucketMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.38, metalness: 0.05, side: THREE.FrontSide });
      const cupMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, side: THREE.FrontSide });
      const wWall = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.38, 0.56, 24, 1, true), washBucketMat);
      wWall.position.y = 0.28;
      wWall.castShadow = true;
      wWall.receiveShadow = true;
      g.add(wWall);
      surfaceColliders.push(wWall);
      cameraColliders.push(wWall);
      const wInner = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.35, 0.52, 24, 1, true), washBucketMat);
      wInner.position.y = 0.27;
      wInner.scale.x = -1;
      g.add(wInner);
      const wBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.04, 22), washBucketMat);
      wBottom.position.y = 0.02;
      g.add(wBottom);
      const wRim = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.032, 8, 24), washBucketMat);
      wRim.rotation.x = Math.PI / 2;
      wRim.position.y = 0.56;
      g.add(wRim);
      surfaceColliders.push(wRim);
      // Inverted / resting tea cups beside the washing tub
      for (const [cx, cz, cr] of [[-0.58, 0.24, 0.14], [-0.42, 0.48, -0.22]]) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.13, 12), cupMat);
        cup.position.set(cx, 0.065, cz);
        cup.rotation.z = cr;
        cup.castShadow = true;
        g.add(cup);
      }
      waterY = yBase + 0.46;
      obstacleCircles.push({ x, z, radius: 0.65, maxY: yBase + 0.68 });
    } else if (kind === 'rainwater cups and shells') {
      addContactShadow(g, 0, 0, 1.38, 1.38, 0.011);
      const trayMat = new THREE.MeshStandardMaterial({ color: 0x3b4248, roughness: 0.88, side: THREE.FrontSide });
      const huskMat = new THREE.MeshStandardMaterial({ color: 0x2f8536, roughness: 0.72, side: THREE.FrontSide });
      const paperCupMat = new THREE.MeshStandardMaterial({ color: 0xf4e8c8, roughness: 0.58, side: THREE.FrontSide });
      const puddleRim = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.055, 8, 22), trayMat);
      puddleRim.rotation.x = Math.PI / 2;
      puddleRim.scale.set(1.06, 0.94, 0.35);
      puddleRim.position.y = 0.025;
      g.add(puddleRim);
      // Discarded green coconut shells + crushed rainwater paper cups clustered beside the stagnant pool
      for (const [sx, sz, tilt] of [[-0.46, -0.28, -0.3], [0.46, 0.24, 0.35]]) {
        const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.12, 0.21, 14, 1, true), huskMat);
        shell.position.set(sx, 0.105, sz);
        shell.rotation.z = tilt;
        shell.castShadow = true;
        g.add(shell);
      }
      for (const [cx, cz, rz] of [[0.36, -0.34, 0.42], [-0.38, 0.36, -0.38]]) {
        const dCup = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.15, 12, 1, true), paperCupMat);
        dCup.position.set(cx, 0.08, cz);
        dCup.rotation.x = rz;
        dCup.castShadow = true;
        g.add(dCup);
      }
      waterY = yBase + 0.05;
      obstacleCircles.push({ x, z, radius: 0.62, maxY: yBase + 0.30 });
    } else {
      addContactShadow(g, 0, 0, 1.45, 1.45, 0.011);
      const potWall = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.46, 0.72, 28, 1, true), terraMat);
      potWall.position.y = 0.36;
      potWall.castShadow = true;
      potWall.receiveShadow = true;
      g.add(potWall);
      surfaceColliders.push(potWall);
      cameraColliders.push(potWall);
      const potInnerWall = new THREE.Mesh(new THREE.CylinderGeometry(0.57, 0.39, 0.65, 28, 1, true), terraMat);
      potInnerWall.position.y = 0.355;
      potInnerWall.scale.x = -1;
      g.add(potInnerWall);
      const potBase = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.45, 0.06, 28), terraMat);
      potBase.position.y = 0.035;
      g.add(potBase);
      const soil = new THREE.Mesh(soilMoundGeo, potSoilMat);
      soil.scale.set(0.47, 0.055, 0.47);
      soil.position.y = 0.63;
      soil.castShadow = true;
      g.add(soil);

      for (const [radius, tube, y] of [[0.59, 0.022, 0.58], [0.49, 0.018, 0.19]]) {
        const groove = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 8, 28), terraMat);
        groove.rotation.x = Math.PI / 2;
        groove.position.y = y;
        g.add(groove);
      }

      const upAxis = new THREE.Vector3(0, 1, 0);
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const length = 0.82 + rng() * 0.48;
        const direction = new THREE.Vector3(Math.cos(angle) * 0.7, 0.72 + rng() * 0.3, Math.sin(angle) * 0.7).normalize();
        const leaf = new THREE.Mesh(plantLeafGeo, plantLeafMat);
        leaf.scale.set(0.07, length * 0.58, 0.035);
        leaf.position.set(
          direction.x * length * 0.38,
          0.69 + direction.y * length * 0.38,
          direction.z * length * 0.38
        );
        leaf.quaternion.setFromUnitVectors(upAxis, direction);
        leaf.castShadow = true;
        g.add(leaf);
      }

      for (let flower = 0; flower < 4; flower++) {
        const angle = flower * Math.PI * 0.5 + 0.35;
        const head = new THREE.Group();
        head.position.set(Math.cos(angle) * 0.28, 1.22 + (flower % 2) * 0.14, Math.sin(angle) * 0.28);
        g.add(head);
        const petals = flowerPetalMats[flower % flowerPetalMats.length];
        for (let petal = 0; petal < 8; petal++) {
          const petalAngle = (petal / 8) * Math.PI * 2;
          const bloom = new THREE.Mesh(flowerPetalGeo, petals);
          bloom.scale.set(0.055, 0.028, 0.038);
          bloom.position.set(Math.cos(petalAngle) * 0.055, 0, Math.sin(petalAngle) * 0.055);
          head.add(bloom);
        }
        const center = new THREE.Mesh(flowerCenterGeo, flowerCenterMat);
        center.scale.setScalar(0.035);
        head.add(center);
      }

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

    const waterR =
      kind === 'water drum'
        ? 0.41
        : kind === 'water bucket'
          ? 0.44
          : kind === 'plastic bathroom bucket'
            ? 0.41
            : kind === 'window flower vase'
              ? 0.37
              : kind === 'coconut shell'
                ? 0.27
                : kind === 'lakeside planter'
                  ? 0.51
                  : kind === 'hospital wash basin'
                    ? 0.49
                    : kind === 'nurse flower vase'
                      ? 0.28
                      : kind === 'construction bucket'
                        ? 0.40
                        : kind === 'wet pothole'
                          ? 0.62
                          : kind === 'cup washing bucket'
                            ? 0.44
                            : kind === 'rainwater cups and shells'
                              ? 0.50
                              : 0.56;
    const waterGeo =
      kind === 'ac drip tray'
        ? new THREE.PlaneGeometry(0.84, 0.68)
        : kind === 'moored boat'
          ? new THREE.PlaneGeometry(1.18, 0.94)
          : kind === 'water cooler drip tray'
            ? new THREE.PlaneGeometry(0.64, 0.48)
            : kind === 'drain grate puddle'
              ? new THREE.PlaneGeometry(0.96, 0.78)
              : new THREE.CircleGeometry(waterR, 24);
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = waterY - yBase;
    g.add(water);
    surfaceColliders.push(water);

    // Subtle floating larvae surface ripples inside murky stagnant rainwater
    const lrGeo = new THREE.TorusGeometry(0.07, 0.004, 4, 16);
    const lrMat = new THREE.MeshBasicMaterial({ color: 0x3b5954, transparent: true, opacity: 0.35, depthWrite: false });
    for (let k = 0; k < 2; k++) {
      const lr = new THREE.Mesh(lrGeo, lrMat.clone());
      lr.rotation.x = Math.PI / 2;
      lr.position.set((k - 0.5) * 0.22, waterY - yBase + 0.005, (k % 2 ? 0.14 : -0.14));
      lr.castShadow = false;
      lr.receiveShadow = false;
      lr.userData.excludeFromAO = true;
      g.add(lr);
      larvaeRipples.push({ mesh: lr, phase: rng() * 6.0 });
    }

    if (spots.length === 0) {
      // Satirical awareness sign staked right behind a breeding pot ("টবে পানি জমাবেন না")
      const stakeMat = new THREE.MeshStandardMaterial({ color: 0x393d42, roughness: 0.7, metalness: 0.4 });
      addDynCyl(g, 0, (waterY - yBase) * 0.5 + 0.65, -0.78, 0.02, 0.02, 1.35, stakeMat, 6, { surface: false, camBlock: false });
      const plaque = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.72, 0.03),
        new THREE.MeshStandardMaterial({ map: createDhakaPosterTexture('dengue'), roughness: 0.65, side: THREE.FrontSide })
      );
      plaque.position.set(0, waterY - yBase + 0.92, -0.78);
      g.add(plaque);
    }

    const markerY = waterY - yBase + (kind === 'flower pot' ? 1.55 : 0.82);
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
    eggRaft.userData.excludeFromAO = true;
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

    const emberLight = (activeTheme === 'farmgate_metro' || activeTheme === 'tong_adda')
      ? null
      : new THREE.PointLight(0xff5a1f, 0.9, 2.8, 2);
    if (emberLight) {
      emberLight.position.set(endPt.x, 0.24, endPt.z);
      g.add(emberLight);
    }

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

    const smokeCount = activeTheme === 'farmgate_metro' ? 16 : 26;
    for (let k = 0; k < smokeCount; k++) {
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
    const smokeGeometry = new THREE.BufferGeometry();
    smokeGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(smokeData.length * 3), 3).setUsage(THREE.DynamicDrawUsage)
    );
    smokeGeometry.setAttribute(
      'aSize',
      new THREE.BufferAttribute(new Float32Array(smokeData.length), 1).setUsage(THREE.DynamicDrawUsage)
    );
    smokeInstanced = new THREE.Points(smokeGeometry, softSmokeMat);
    smokeInstanced.castShadow = false;
    smokeInstanced.receiveShadow = false;
    smokeInstanced.frustumCulled = false;
    smokeInstanced.userData.excludeFromAO = true;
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
    trafficVehicles.length = 0;
    trafficLights.length = 0;
    trafficLaneMarkings = null;
    messCeilingFans.length = 0;
    messTubeLights.length = 0;
    messWindStreaks.length = 0;
    messPowerOut = false;
    messPowerCycleTimer = 0;
    messPowerPhaseDuration = 24.0;
    messFlickerTimer = 0;
    messFanSpeedRatio = 1.0;
    messLightBlend = 1.0;
    messPendingPowerEvent = null;
    messBaseSkySpec = null;
    lakeWaterMat = null;
    lakePetalsInstanced = null;
    lakePetalData.length = 0;
    lakeWindShelters.length = 0;
    lakeGustNextDuration = 6.0;
    tongKettleActive = false;
    tongTvUpdater = null;
    wardMosquitoNets.length = 0;
    wardSprayMist = null;
    wardSprayData.length = 0;
    wardSprayTimer = 20.0;
    wardSprayActive = 0;
    wardSpraySide = -1;
    wardPendingSprayEvent = null;
    farmgateDryShelters.length = 0;
    windGustActive = 0;
    currentGustVec.set(0, 0, 0);
  }

  // LEVEL 01: Dhaka Sunset Rooftop & Lush Coconut Palms / Leafy Trees
  function buildRooftopArena() {
    // Multi-story Dhaka apartment shaft extending from rooftop floor (-0.35) down to streetGroundY (-14)
    const rooftopBuildingMat = new THREE.MeshStandardMaterial({
      map: facadePBR.map,
      bumpMap: facadePBR.bumpMap,
      roughnessMap: facadePBR.roughnessMap,
      color: 0x8d8173,
      roughness: 0.9,
      metalness: 0.02,
      side: THREE.FrontSide
    });
    addDynBox(dynamicGroup, 0, -7.35, 0, 44.0, 14.0, 36.0, rooftopBuildingMat, { cast: false, receive: false, surface: false, camBlock: false });

    const roofFloor = addDynBox(dynamicGroup, 0, -0.35, 0, 44, 0.7, 36, concreteMat, { cast: false, receive: true, camBlock: false });
    roofFloor.userData.isGround = true;
    for (const w of [
      addDynBox(dynamicGroup, 0, 0.725, -17.7, 44, 1.45, 0.65, brickMat),
      addDynBox(dynamicGroup, 0, 0.725, 17.7, 44, 1.45, 0.65, brickMat),
      addDynBox(dynamicGroup, -21.7, 0.725, 0, 0.65, 1.45, 36, brickMat),
      addDynBox(dynamicGroup, 21.7, 0.725, 0, 0.65, 1.45, 36, brickMat),
      addDynBox(dynamicGroup, 0, 1.53, -17.7, 44.3, 0.16, 0.82, copingMat),
      addDynBox(dynamicGroup, 0, 1.53, 17.7, 44.3, 0.16, 0.82, copingMat),
      addDynBox(dynamicGroup, -21.7, 1.53, 0, 0.82, 0.16, 36.3, copingMat),
      addDynBox(dynamicGroup, 21.7, 1.53, 0, 0.82, 0.16, 36.3, copingMat)
    ]) {
      w.userData.isPerimeterWall = true;
    }

    // Chilerkotha Shed
    const shed = new THREE.Group();
    shed.position.set(-15, 0, -12);
    dynamicGroup.add(shed);
    addDynBox(shed, 0, 1.45, 0, 6.2, 2.9, 5.2, brickMat);
    addDynBox(shed, 0, 3.04, 0, 7.0, 0.16, 6.0, tinMat).rotation.z = 0.045;
    addWarmBulb(shed, 1.4, 2.35, 2.85, 11, 14);
    obstacleBoxes.push({ minX: -18.5, maxX: -11.5, minZ: -15.0, maxZ: -9.0, maxY: 3.3 });

    // Dhaka parody wall posters on Chilerkotha & parapet walls
    buildDhakaPoster(-15.6, 1.45, -9.36, 0, 'tolet', 0.86, 1.08);
    buildDhakaPoster(-13.8, 1.45, -9.36, 0, 'dengue', 0.86, 1.08);
    buildDhakaPoster(2.8, 0.86, -17.34, 0, 'patri', 0.72, 0.92);
    buildHighwayAreaSign('পুরান ঢাকা • ছাদ', 'OLD DHAKA • ROOFTOP', -4.2, -14.8, 0.08);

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
        new THREE.BoxGeometry(1.25, 1.75, 0.03),
        new THREE.MeshStandardMaterial({ color: garmentColors[i % 5], roughness: 0.92, side: THREE.FrontSide })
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
    const ground = addDynBox(dynamicGroup, 0, -0.35, 0, expandedArena.width, 0.7, expandedArena.depth, roadMat, { cast: false, receive: true, camBlock: false });
    ground.userData.isGround = true;
    for (const w of [
      addDynBox(dynamicGroup, 0, 1.45, -expandedArena.edgeZ, expandedArena.width, 2.9, 0.65, graffitiWallMat),
      addDynBox(dynamicGroup, 0, 0.9, expandedArena.edgeZ, expandedArena.width, 1.8, 0.65, brickMat),
      addDynBox(dynamicGroup, -expandedArena.edgeX, 0.9, 0, 0.65, 1.8, expandedArena.depth, brickMat),
      addDynBox(dynamicGroup, expandedArena.edgeX, 0.9, 0, 0.65, 1.8, expandedArena.depth, brickMat)
    ]) {
      w.userData.isPerimeterWall = true;
    }

    // Brick pilasters on graffiti wall (Image 1)
    for (const px of [-26, -9, 9, 26]) {
      addDynBox(dynamicGroup, px, 1.55, -expandedArena.edgeZ + 0.35, 0.85, 3.1, 0.45, brickMat).userData.isPerimeterWall = true;
    }

    // Brick-paved sidewalk & black-and-white curbs
    addDynBox(dynamicGroup, 0, 0.09, -11.8, expandedArena.width - 1, 0.18, 6.6, walkwayMat, { cast: false, receive: true, camBlock: false }).userData.isGround = true;
    addDynBox(dynamicGroup, 0, 0.11, -8.4, expandedArena.width - 1, 0.22, 0.34, curbMat, { camBlock: false }).userData.isGround = true;

    // Background institutional Dhaka building behind the graffiti wall (Image 1)
    const facadeMat = new THREE.MeshStandardMaterial({ color: 0xa8927b, roughness: 0.85 });
    const winDark = new THREE.MeshStandardMaterial({ color: 0x1d2329, roughness: 0.3, metalness: 0.2 });
    addDynBox(dynamicGroup, -8, 6.8, -34, 28, 13.6, 5, facadeMat, { surface: false, camBlock: false });
    for (let px = -19; px <= 3; px += 4.2) {
      addDynBox(dynamicGroup, px, 6.8, -31.3, 0.75, 13.2, 0.55, facadeMat, { surface: false, camBlock: false });
    }
    for (let fl = 0; fl < 3; fl++) {
      for (let wc = -17; wc <= 1; wc += 4.2) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 0.2), winDark);
        w.position.set(wc, 3.4 + fl * 3.8, -31.4);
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

    const woodTrimMat = new THREE.MeshStandardMaterial({ color: 0x4b2f1c, roughness: 0.78 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xeaf8fc, roughness: 0.08, transmission: 0.82, thickness: 0.06, transparent: true, opacity: 0.2, envMapIntensity: 0.5 });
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
        addDynBox(cart, sx, 1.75, sz, 0.085, 1.75, 0.085, woodTrimMat, { surface: false });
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
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.56, 18, 1, true), glassMat);
      jar.position.set(jx, 1.48, 0.25);
      jar.castShadow = true;
      cart.add(jar);
      surfaceColliders.push(jar);
      const jarBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.018, 18), glassMat);
      jarBase.position.set(jx, 1.20, 0.25);
      cart.add(jarBase);
      const jarRim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.012, 6, 20), glassMat);
      jarRim.rotation.x = Math.PI / 2;
      jarRim.position.set(jx, 1.76, 0.25);
      cart.add(jarRim);
      for (let k = 0; k < 35; k++) {
        dummy.position.set(jx + (rng() - 0.5) * 0.26, 1.25 + (k / 35) * 0.46, 0.25 + (rng() - 0.5) * 0.26);
        dummy.scale.setScalar(0.85 + rng() * 0.3);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        fuchkaSpheres.setMatrixAt(fIdx++, dummy.matrix);
      }
    }
    fuchkaSpheres.instanceMatrix.needsUpdate = true;
    fuchkaSpheres.computeBoundingSphere();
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
    buildDhakaShopfront(-25, -22.3, 'ওয়াফল • চা', 'SNACKS');
    buildDhakaShopfront(25, -22.3, 'Dhaka Tea Corner', 'HOT TEA');

    // Posters on graffiti pilasters & boundary walls + Dhanmondi highway signboard
    buildDhakaPoster(-9.0, 1.45, -25.10, 0, 'tolet', 0.82, 1.04);
    buildDhakaPoster(9.0, 1.45, -25.10, 0, 'patri', 0.82, 1.04);
    buildDhakaPoster(-16.28, 2.25, -8.6, 0, 'dengue', 0.56, 0.72);
    buildHighwayAreaSign('ধানমন্ডি • লেক রোড', 'DHANMONDI • LAKE ROAD', -14.5, 12.6, 0);
  }

  // LEVEL 02: Indoor Dhaka Bachelor Mess Room with 2 Ceiling Fans & Dynamic Load-Shedding
  function buildMessRoomArena() {
    const roomW = 22.4; // inner X: [-11.2, 11.2]
    const roomD = 20.4; // inner Z: [-10.2, 10.2]
    const roomH = 7.5;  // inner ceiling height: y = 7.5m

    function createCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1, srgb = true) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      drawFn(c.getContext('2d'), w, h);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
      tex.anisotropy = 8;
      tex.needsUpdate = true;
      return tex;
    }

    // 1. Terrazzo / Mosaic Dhaka Floor Texture
    const mosaicDiff = createCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#ddd7ca';
      ctx.fillRect(0, 0, w, h);
      const chipPalette = ['#7d877f', '#a67b5b', '#525e66', '#c2a878', '#8d645b', '#f2eee4'];
      for (let i = 0; i < 1600; i++) {
        ctx.fillStyle = chipPalette[i % chipPalette.length];
        ctx.beginPath();
        ctx.arc(rng() * w, rng() * h, 1.4 + rng() * 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(110, 104, 94, 0.45)';
      ctx.lineWidth = 4;
      for (let g = 0; g <= w; g += 128) {
        ctx.beginPath();
        ctx.moveTo(g, 0);
        ctx.lineTo(g, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, g);
        ctx.lineTo(w, g);
        ctx.stroke();
      }
    }, 9, 8, true);

    const floorMat = new THREE.MeshStandardMaterial({
      map: mosaicDiff,
      roughness: 0.68,
      metalness: 0.04,
      envMapIntensity: 0.35,
      side: THREE.FrontSide
    });
    const floorMesh = addDynBox(dynamicGroup, 0, -0.25, 0, roomW + 1.4, 0.5, roomD + 1.4, floorMat, {
      cast: false,
      receive: true,
      surface: true,
      camBlock: false
    });
    floorMesh.userData.isGround = true;

    // 2. Weathered Mint & Cream Dhaka Plaster Wall Texture
    const plasterDiff = createCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#e7e4d6';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#b4cfc0';
      ctx.fillRect(0, Math.floor(h * 0.58), w, Math.ceil(h * 0.42));
      ctx.fillStyle = '#6f9c8a';
      ctx.fillRect(0, Math.floor(h * 0.57), w, 10);
      for (let i = 0; i < 2200; i++) {
        const tone = rng() > 0.5 ? 'rgba(95, 88, 72, 0.05)' : 'rgba(255, 255, 245, 0.07)';
        ctx.fillStyle = tone;
        ctx.fillRect(rng() * w, rng() * h, 4 + rng() * 16, 4 + rng() * 14);
      }
    }, 2, 1, true);

    const wallMat = new THREE.MeshStandardMaterial({
      map: plasterDiff,
      roughness: 0.88,
      metalness: 0.02,
      envMapIntensity: 0.28,
      side: THREE.FrontSide
    });
    const ceilingMat = new THREE.MeshStandardMaterial({
      color: 0xe6e3d8,
      roughness: 0.9,
      metalness: 0.01,
      envMapIntensity: 0.25,
      side: THREE.FrontSide
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x5c7f72, roughness: 0.72, side: THREE.FrontSide });
    const grillMat = new THREE.MeshStandardMaterial({ color: 0x242b2e, roughness: 0.55, metalness: 0.55, side: THREE.FrontSide });
    const windowGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdbeeff,
      roughness: 0.16,
      metalness: 0.06,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.FrontSide
    });

    // Solid Ceiling (y = 7.5m bottom face, castShadow = false so room interior stays evenly readable)
    addDynBox(dynamicGroup, 0, roomH + 0.22, 0, roomW + 1.4, 0.44, roomD + 1.4, ceilingMat, {
      cast: false,
      receive: true,
      surface: true,
      camBlock: true
    });

    // Solid South (+Z) & East (+X) Perimeter Walls
    const southWall = addDynBox(dynamicGroup, 0, roomH * 0.5, 10.5, roomW + 1.2, roomH, 0.6, wallMat, {
      cast: true,
      receive: true,
      surface: true,
      camBlock: true
    });
    southWall.userData.isPerimeterWall = true;

    const eastWall = addDynBox(dynamicGroup, 11.5, roomH * 0.5, 0, 0.6, roomH, roomD + 1.2, wallMat, {
      cast: true,
      receive: true,
      surface: true,
      camBlock: true
    });
    eastWall.userData.isPerimeterWall = true;

    // North (-Z) Wall with 2 recessed grilled windows at x = -4.5 and x = +4.5 (y: 1.8..4.6, w: 3.6)
    for (const [wx, wy, wz, ww, wh, wd] of [
      [0, 0.9, -10.5, roomW + 1.2, 1.8, 0.6],
      [0, 6.05, -10.5, roomW + 1.2, 2.9, 0.6],
      [-9.0, 3.2, -10.5, 5.4, 2.8, 0.6],
      [0.0, 3.2, -10.5, 5.4, 2.8, 0.6],
      [9.0, 3.2, -10.5, 5.4, 2.8, 0.6]
    ]) {
      const seg = addDynBox(dynamicGroup, wx, wy, wz, ww, wh, wd, wallMat, {
        cast: true,
        receive: true,
        surface: true,
        camBlock: true
      });
      seg.userData.isPerimeterWall = true;
    }

    // West (-X) Wall with 2 recessed grilled windows at z = -3.8 and z = +3.8 (y: 1.8..4.6, w: 3.4)
    for (const [wx, wy, wz, ww, wh, wd] of [
      [-11.5, 0.9, 0, 0.6, 1.8, roomD + 1.2],
      [-11.5, 6.05, 0, 0.6, 2.9, roomD + 1.2],
      [-11.5, 3.2, -8.1, 0.6, 2.8, 5.2],
      [-11.5, 3.2, 0.0, 0.6, 2.8, 4.2],
      [-11.5, 3.2, 8.1, 0.6, 2.8, 5.2]
    ]) {
      const seg = addDynBox(dynamicGroup, wx, wy, wz, ww, wh, wd, wallMat, {
        cast: true,
        receive: true,
        surface: true,
        camBlock: true
      });
      seg.userData.isPerimeterWall = true;
    }

    // Recessed Iron-Grilled Windows (openings showing evening Dhaka sky outside + camBlock pane)
    function buildRecessedGrillWindow(cx, cy, cz, span, rotY) {
      const wg = new THREE.Group();
      wg.position.set(cx, cy, cz);
      wg.rotation.y = rotY;
      dynamicGroup.add(wg);

      const frameW = span;
      const frameH = 2.8;
      // Outer recessed casing & window sill ledge
      addDynBox(wg, 0, -frameH * 0.5 + 0.05, 0.16, frameW + 0.18, 0.1, 0.72, trimMat, { camBlock: false });
      addDynBox(wg, 0, frameH * 0.5 - 0.05, 0, frameW + 0.1, 0.1, 0.58, trimMat, { camBlock: false });
      addDynBox(wg, -frameW * 0.5 + 0.05, 0, 0, 0.1, frameH, 0.58, trimMat, { camBlock: false });
      addDynBox(wg, frameW * 0.5 - 0.05, 0, 0, 0.1, frameH, 0.58, trimMat, { camBlock: false });

      // Iron safety grill bars ("মশার গ্রিল")
      for (let gx = -frameW * 0.5 + 0.36; gx <= frameW * 0.5 - 0.35; gx += 0.36) {
        addDynCyl(wg, gx, 0, 0.05, 0.014, 0.014, frameH - 0.14, grillMat, 6, { surface: false, camBlock: false });
      }
      for (const gy of [-0.75, 0, 0.75]) {
        addDynBox(wg, 0, gy, 0.05, frameW - 0.14, 0.028, 0.028, grillMat, { surface: false, camBlock: false });
      }

      // Transparent glass pane blocks exterior camera clipping while keeping evening skyline visible
      const pane = addDynBox(wg, 0, 0, -0.08, frameW - 0.14, frameH - 0.14, 0.04, windowGlassMat, {
        cast: false,
        receive: false,
        surface: false,
        camBlock: true
      });
      pane.userData.excludeFromAO = true;
    }

    buildRecessedGrillWindow(-4.5, 3.2, -10.5, 3.6, 0);
    buildRecessedGrillWindow(4.5, 3.2, -10.5, 3.6, 0);
    buildRecessedGrillWindow(-11.5, 3.2, -3.8, 3.4, Math.PI * 0.5);
    buildRecessedGrillWindow(-11.5, 3.2, 3.8, 3.4, Math.PI * 0.5);

    // Baseboard skirting trims along interior walls
    addDynBox(dynamicGroup, 0, 0.09, -10.17, roomW, 0.18, 0.06, trimMat, { camBlock: false });
    addDynBox(dynamicGroup, 0, 0.09, 10.17, roomW, 0.18, 0.06, trimMat, { camBlock: false });
    addDynBox(dynamicGroup, -11.17, 0.09, 0, 0.06, 0.18, roomD, trimMat, { camBlock: false });
    addDynBox(dynamicGroup, 11.17, 0.09, 0, 0.06, 0.18, roomD, trimMat, { camBlock: false });

    // 3. Three Bachelor Single Beds along Perimeter Walls (Central floor stays wide open)
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x69452c, roughness: 0.72, side: THREE.FrontSide });
    const mattressMat = new THREE.MeshStandardMaterial({ color: 0xebe6db, roughness: 0.9, side: THREE.FrontSide });
    const bedPalettes = [
      ['#2d5678', '#d9e3ea', '#1b354a'],
      ['#7f2d38', '#e6c8a8', '#521a22'],
      ['#2b6653', '#dce8dc', '#184034']
    ];

    function buildBachelorBed(x, z, rotY, paletteIdx) {
      const [mainC, lightC, accentC] = bedPalettes[paletteIdx % bedPalettes.length];
      const sheetTex = createCanvasTex(256, 256, (ctx, w, h) => {
        ctx.fillStyle = lightC;
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = mainC;
        for (let y = 0; y < h; y += 32) ctx.fillRect(0, y, w, 14);
        ctx.globalAlpha = 0.7;
        for (let xPos = 0; xPos < w; xPos += 32) ctx.fillRect(xPos, 0, 14, h);
        ctx.globalAlpha = 1.0;
        ctx.fillStyle = accentC;
        ctx.fillRect(0, 0, w, 18);
      }, 2, 3, true);
      const sheetMat = new THREE.MeshStandardMaterial({ map: sheetTex, roughness: 0.88, side: THREE.FrontSide });

      const bed = new THREE.Group();
      bed.position.set(x, 0, z);
      bed.rotation.y = rotY;
      dynamicGroup.add(bed);

      addContactShadow(bed, 0, 0, 1.55, 2.45, 0.011);
      // 4 legs, side rails, headboard & footboard
      for (const [lx, lz] of [[-0.56, -1.02], [0.56, -1.02], [-0.56, 1.02], [0.56, 1.02]]) {
        addDynBox(bed, lx, 0.22, lz, 0.08, 0.44, 0.08, woodMat, { camBlock: false });
      }
      addDynBox(bed, 0, 0.46, 0, 1.24, 0.12, 2.16, woodMat, { camBlock: true });
      addDynBox(bed, 0, 0.72, -1.04, 1.24, 0.62, 0.08, woodMat, { camBlock: true });
      addDynBox(bed, 0, 0.56, 1.04, 1.24, 0.34, 0.08, woodMat, { camBlock: false });
      // Mattress, checkered bedsheet & pillow
      addDynBox(bed, 0, 0.60, 0, 1.16, 0.16, 2.02, mattressMat, { camBlock: true });
      addDynBox(bed, 0, 0.63, 0.08, 1.18, 0.14, 1.72, sheetMat, { camBlock: true });
      addDynBox(bed, 0, 0.74, -0.74, 0.68, 0.14, 0.38, mattressMat, { camBlock: false });

      const swapAxes = Math.abs(Math.sin(rotY)) > 0.7;
      const hx = swapAxes ? 1.15 : 0.68;
      const hz = swapAxes ? 0.68 : 1.15;
      obstacleBoxes.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, maxY: 0.98 });
    }

    buildBachelorBed(-8.8, -8.4, Math.PI * 0.5, 0);
    buildBachelorBed(8.6, -8.4, Math.PI * 0.5, 1);
    buildBachelorBed(9.5, 2.8, 0, 2);

    // 4. Wooden Study Table, Stacked Books, Desk Lamp & Plastic Chair (West wall)
    const desk = new THREE.Group();
    desk.position.set(-9.6, 0, 1.6);
    dynamicGroup.add(desk);
    addContactShadow(desk, 0, 0, 1.85, 2.25, 0.011);
    addDynBox(desk, 0, 0.78, 0, 1.35, 0.08, 1.95, woodMat, { camBlock: true });
    for (const [lx, lz] of [[-0.58, -0.88], [0.58, -0.88], [-0.58, 0.88], [0.58, 0.88]]) {
      addDynBox(desk, lx, 0.38, lz, 0.08, 0.76, 0.08, woodMat, { camBlock: false });
    }
    // Stacked books & open notebook
    const bookColors = [0x9f2b33, 0x265c87, 0x3a6f46, 0xd49b35];
    for (let b = 0; b < 4; b++) {
      addDynBox(
        desk,
        -0.18 + (b % 2) * 0.03,
        0.85 + b * 0.055,
        -0.54,
        0.34,
        0.05,
        0.26,
        new THREE.MeshStandardMaterial({ color: bookColors[b], roughness: 0.72, side: THREE.FrontSide }),
        { camBlock: false }
      );
    }
    addDynBox(desk, 0.16, 0.835, 0.15, 0.36, 0.03, 0.44, mattressMat, { camBlock: false });

    // Compact glowing study desk lamp (toggles off during Load-Shedding)
    addDynCyl(desk, -0.34, 0.84, 0.62, 0.14, 0.16, 0.04, grillMat, 14, { surface: false, camBlock: false });
    addDynCyl(desk, -0.36, 1.06, 0.62, 0.02, 0.025, 0.42, grillMat, 8, { surface: false, camBlock: false });
    const lampShadeMat = new THREE.MeshStandardMaterial({
      color: 0xd96e2b,
      emissive: 0xffb35c,
      emissiveIntensity: 0.85,
      roughness: 0.5,
      side: THREE.FrontSide
    });
    addDynCyl(desk, -0.26, 1.25, 0.62, 0.10, 0.18, 0.20, lampShadeMat, 14, { surface: false, camBlock: false });
    const deskLight = new THREE.PointLight(0xffcb80, 3.6, 6.2, 1.8);
    deskLight.position.set(-0.24, 1.16, 0.62);
    desk.add(deskLight);
    messTubeLights.push({ mat: lampShadeMat, pointLight: deskLight, baseIntensity: 3.6, baseEmissive: 0.85 });

    // Classic Dhaka molded red plastic chair beside study table
    const plasticChairMat = new THREE.MeshStandardMaterial({ color: 0xb92c32, roughness: 0.42, side: THREE.FrontSide });
    const chair = new THREE.Group();
    chair.position.set(-8.32, 0, 1.62);
    chair.rotation.y = -Math.PI * 0.55;
    dynamicGroup.add(chair);
    addContactShadow(chair, 0, 0, 0.9, 0.9, 0.011);
    addDynBox(chair, 0, 0.46, 0, 0.48, 0.06, 0.48, plasticChairMat, { camBlock: false });
    addDynBox(chair, 0, 0.72, -0.21, 0.46, 0.48, 0.06, plasticChairMat, { camBlock: false });
    for (const [cx, cz] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) {
      addDynCyl(chair, cx, 0.23, cz, 0.024, 0.018, 0.46, plasticChairMat, 8, { surface: false, camBlock: false });
    }
    obstacleBoxes.push({ minX: -10.5, maxX: -7.8, minZ: 0.55, maxZ: 2.7, maxY: 1.05 });

    // 5. Wall-Mounted Clothes Hooks with Hanging Shirts & Checkered Gamcha
    const gamchaTex = createCanvasTex(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#c82834';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f2ead8';
      for (let i = 0; i < w; i += 24) {
        ctx.fillRect(i, 0, 6, h);
        ctx.fillRect(0, i, w, 6);
      }
      ctx.fillStyle = '#1b6d46';
      for (let i = 12; i < w; i += 24) {
        ctx.fillRect(i, 0, 5, h);
      }
    }, 1, 1, true);

    function buildWallHookRack(x, y, z, rotY, itemMats) {
      const rack = new THREE.Group();
      rack.position.set(x, y, z);
      rack.rotation.y = rotY;
      dynamicGroup.add(rack);
      addDynBox(rack, 0, 0, 0.03, 2.2, 0.14, 0.06, woodMat, { surface: false, camBlock: false });
      itemMats.forEach((itemMat, idx) => {
        const px = -0.75 + idx * 0.5;
        addDynCyl(rack, px, 0, 0.09, 0.018, 0.018, 0.09, grillMat, 8, { surface: false, camBlock: false }).rotation.x = Math.PI * 0.5;
        const pivot = new THREE.Group();
        pivot.position.set(px, -0.02, 0.11);
        rack.add(pivot);
        const garment = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.76 + (idx % 2) * 0.16, 0.03), itemMat);
        garment.position.y = -0.4;
        garment.castShadow = true;
        pivot.add(garment);
        clothes.push({ pivot, phase: idx * 1.3 + x * 0.2 });
      });
    }

    const shirtMatA = new THREE.MeshStandardMaterial({ color: 0x35648a, roughness: 0.85, side: THREE.FrontSide });
    const shirtMatB = new THREE.MeshStandardMaterial({ color: 0xe6decb, roughness: 0.88, side: THREE.FrontSide });
    const gamchaMat = new THREE.MeshStandardMaterial({ map: gamchaTex, roughness: 0.86, side: THREE.FrontSide });
    buildWallHookRack(11.15, 2.15, -3.4, -Math.PI * 0.5, [shirtMatA, gamchaMat, shirtMatB, shirtMatA]);
    buildWallHookRack(-5.8, 2.15, 10.15, Math.PI, [gamchaMat, shirtMatB, shirtMatA]);

    // 6. Printed Dhaka Mess Rules Wall Notice & Classic Posters
    const noticeTex = createCanvasTex(640, 512, (ctx, w, h) => {
      ctx.fillStyle = '#f8f2e2';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#7b4926';
      ctx.lineWidth = 14;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(28, 28, w - 56, 86);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fef08a';
      ctx.font = '700 40px "Hind Siliguri", Arial, sans-serif';
      ctx.fillText('বিজ্ঞপ্তি • ৪র্থ তলা ব্যাচেলর মেস', w / 2, 72);

      ctx.fillStyle = '#18181b';
      ctx.font = '700 32px "Hind Siliguri", Arial, sans-serif';
      ctx.fillText('মেস রুলস: রাত ১১টায় গেট বন্ধ', w / 2, 192);
      ctx.fillStyle = '#b91c1c';
      ctx.font = '700 34px "Hind Siliguri", Arial, sans-serif';
      ctx.fillText('ভাড়া ৫ তারিখের মধ্যে পরিশোধ করুন', w / 2, 268);
      ctx.fillStyle = '#1e3a5f';
      ctx.font = '600 26px "Hind Siliguri", Arial, sans-serif';
      ctx.fillText('বুয়ার বিল ও ময়লার টাকা সময়মতো দিন', w / 2, 344);
      ctx.fillStyle = '#14532d';
      ctx.font = '700 25px "Hind Siliguri", Arial, sans-serif';
      ctx.fillText('বাইরে গেলে লাইট ও ফ্যান অবশ্যই বন্ধ করুন', w / 2, 422);
    }, 1, 1, true);

    const noticeBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(1.65, 1.28),
      new THREE.MeshStandardMaterial({ map: noticeTex, roughness: 0.62, side: THREE.FrontSide })
    );
    noticeBoard.position.set(11.16, 2.25, -0.5);
    noticeBoard.rotation.y = -Math.PI * 0.5;
    noticeBoard.receiveShadow = true;
    dynamicGroup.add(noticeBoard);

    buildDhakaPoster(-2.6, 2.1, 10.16, Math.PI, 'tolet', 0.82, 1.04);
    buildDhakaPoster(3.2, 2.1, 10.16, Math.PI, 'dengue', 0.82, 1.04);
    buildDhakaPoster(0.0, 2.1, -10.16, 0, 'patri', 0.78, 0.98);

    // Wall-mounted Split AC Indoor Unit above AC Drip Tray at (9.5, -5.6)
    const acIndoorMat = new THREE.MeshStandardMaterial({ color: 0xf1f3f2, roughness: 0.42, side: THREE.FrontSide });
    addDynBox(dynamicGroup, 11.02, 3.15, -5.6, 0.34, 0.46, 1.48, acIndoorMat, { camBlock: false });
    addDynCyl(dynamicGroup, 11.12, 1.65, -5.6, 0.025, 0.025, 2.75, acIndoorMat, 8, { surface: false, camBlock: false });

    // 7. Wall-Mounted Glowing Fluorescent Tube Lights (toggle & flicker during Load-Shedding)
    const battenMat = new THREE.MeshStandardMaterial({ color: 0xdfe3e6, roughness: 0.5, metalness: 0.2, side: THREE.FrontSide });
    const tubeFixtures = [
      { x: 0, y: 5.55, z: -10.12, rotY: 0, lx: 0, lz: -9.3 },
      { x: 0, y: 5.55, z: 10.12, rotY: Math.PI, lx: 0, lz: 9.3 },
      { x: 11.12, y: 5.55, z: 0, rotY: -Math.PI * 0.5, lx: 10.3, lz: 0 },
      { x: -11.12, y: 5.55, z: 0, rotY: Math.PI * 0.5, lx: -10.3, lz: 0 }
    ];
    for (const tf of tubeFixtures) {
      const tg = new THREE.Group();
      tg.position.set(tf.x, tf.y, tf.z);
      tg.rotation.y = tf.rotY;
      dynamicGroup.add(tg);
      addDynBox(tg, 0, 0, 0.04, 1.95, 0.09, 0.09, battenMat, { surface: false, camBlock: false });
      const tubeMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xe6f4ff,
        emissiveIntensity: 2.2,
        roughness: 0.2,
        side: THREE.FrontSide
      });
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.85, 12), tubeMat);
      tube.rotation.z = Math.PI * 0.5;
      tube.position.set(0, -0.02, 0.1);
      tg.add(tube);

      const tLight = new THREE.PointLight(0xeef6ff, 12.5, 22, 1.4);
      tLight.position.set(tf.lx, tf.y - 0.35, tf.lz);
      dynamicGroup.add(tLight);
      messTubeLights.push({ mat: tubeMat, pointLight: tLight, baseIntensity: 12.5, baseEmissive: 2.2 });
    }

    // 8. Two Classic 3-Blade Ceiling Fans Suspended from Ceiling (hub at y = 6.2m)
    const fanMetalMat = new THREE.MeshStandardMaterial({ color: 0xebe6d6, roughness: 0.38, metalness: 0.35, side: THREE.FrontSide });
    const fanTrimMat = new THREE.MeshStandardMaterial({ color: 0xc2a152, roughness: 0.35, metalness: 0.68, side: THREE.FrontSide });
    const streakGeo = new THREE.BoxGeometry(0.024, 0.65, 0.024);

    for (const [fx, fz] of [[-4.2, -0.8], [4.2, 0.8]]) {
      const fanRoot = new THREE.Group();
      fanRoot.position.set(fx, 0, fz);
      dynamicGroup.add(fanRoot);

      // Ceiling canopy & downrod (y=6.27..7.50)
      addDynCyl(fanRoot, 0, 7.42, 0, 0.11, 0.14, 0.14, fanMetalMat, 14, { surface: false, camBlock: false });
      addDynCyl(fanRoot, 0, 6.86, 0, 0.028, 0.028, 1.24, fanMetalMat, 10, { surface: false, camBlock: false });

      const hub = new THREE.Group();
      hub.position.set(0, 6.2, 0);
      fanRoot.add(hub);

      const motor = addDynCyl(hub, 0, 0.02, 0, 0.25, 0.25, 0.13, fanMetalMat, 20, { surface: true, camBlock: false });
      motor.castShadow = true;
      addDynCyl(hub, 0, -0.05, 0, 0.18, 0.14, 0.04, fanTrimMat, 16, { surface: false, camBlock: false });

      for (let b = 0; b < 3; b++) {
        const bladeHolder = new THREE.Group();
        bladeHolder.rotation.y = (b / 3) * Math.PI * 2;
        hub.add(bladeHolder);
        addDynBox(bladeHolder, 0.24, 0, 0, 0.18, 0.025, 0.06, fanTrimMat, { surface: false, camBlock: false });
        const blade = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.022, 0.22), fanMetalMat);
        blade.position.set(0.76, 0, 0);
        blade.rotation.x = 0.20;
        blade.castShadow = true;
        blade.receiveShadow = true;
        bladeHolder.add(blade);
        surfaceColliders.push(blade);
      }

      messCeilingFans.push({ hub, x: fx, y: 6.2, z: fz, angle: fx * 0.4, phase: fz });

      // Subtle visual wind-swirl streaks underneath fan (fade out during Load-Shedding)
      const streakGroup = new THREE.Group();
      fanRoot.add(streakGroup);
      const streakMat = new THREE.MeshBasicMaterial({
        color: 0xdff5ff,
        transparent: true,
        opacity: 0.20,
        depthWrite: false,
        side: THREE.FrontSide
      });
      const streaks = [];
      for (let s = 0; s < 14; s++) {
        const mesh = new THREE.Mesh(streakGeo, streakMat);
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        mesh.userData.excludeFromAO = true;
        streakGroup.add(mesh);
        streaks.push({
          mesh,
          r: 0.55 + (s % 4) * 0.46,
          yFrac: s / 14,
          angle: s * 0.9,
          speed: 0.48 + (s % 3) * 0.14
        });
      }
      messWindStreaks.push({ mat: streakMat, streaks });
    }
  }

  // LEVEL 03: Load-Shedding Park Walkway & Red-and-Black Portable Generator (Image 2)
  function buildLoadSheddingParkArena() {
    // Lush park lawn ground
    addDynBox(dynamicGroup, 0, -0.35, 0, expandedArena.width, 0.7, expandedArena.depth, grassMat, { cast: false, receive: true, camBlock: false }).userData.isGround = true;
    for (const w of [
      addDynBox(dynamicGroup, 0, 0.65, -expandedArena.edgeZ, expandedArena.width, 1.3, 0.6, brickMat),
      addDynBox(dynamicGroup, 0, 0.65, expandedArena.edgeZ, expandedArena.width, 1.3, 0.6, brickMat),
      addDynBox(dynamicGroup, -expandedArena.edgeX, 0.65, 0, 0.6, 1.3, expandedArena.depth, brickMat),
      addDynBox(dynamicGroup, expandedArena.edgeX, 0.65, 0, 0.6, 1.3, expandedArena.depth, brickMat)
    ]) {
      w.userData.isPerimeterWall = true;
    }

    // Red herringbone/running-bond brick-paved residential walkway (L-bend corner matching Image 2)
    addDynBox(dynamicGroup, 0, 0.08, 0.5, 52, 0.18, 4.8, walkwayMat, { cast: false, receive: true, camBlock: false }).userData.isGround = true;
    addDynBox(dynamicGroup, -5.5, 0.08, -7.2, 4.6, 0.18, 16, walkwayMat, { cast: false, receive: true, camBlock: false }).userData.isGround = true;
    addDynBox(dynamicGroup, 0, 0.11, -1.9, 52, 0.22, 0.24, brickMat, { camBlock: false }).userData.isGround = true;
    addDynBox(dynamicGroup, 0, 0.11, 2.9, 52, 0.22, 0.24, brickMat, { camBlock: false }).userData.isGround = true;

    // Instanced Lush 3D Park Grass Tufts (1,300 blades) catching warm golden dusk light
    const grassCount = 1300;
    const bladeGeo = new THREE.ConeGeometry(0.035, 0.28, 3);
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0x3f6e24, roughness: 0.72 });
    const grassBlades = new THREE.InstancedMesh(bladeGeo, bladeMat, grassCount);
    let gIdx = 0;
    for (let i = 0; i < grassCount; i++) {
      let gx = (rng() - 0.5) * 58;
      let gz = (rng() - 0.5) * 44;
      // Skip directly inside main brick walkway strip
      if (Math.abs(gz - 0.5) < 2.2) gz += (gz > 0.5 ? 2.6 : -2.6);
      dummy.position.set(gx, 0.12, gz);
      dummy.rotation.set((rng() - 0.5) * 0.35, rng() * Math.PI, (rng() - 0.5) * 0.35);
      dummy.scale.set(0.8 + rng() * 0.6, 0.7 + rng() * 0.9, 0.8 + rng() * 0.6);
      dummy.updateMatrix();
      grassBlades.setMatrixAt(gIdx++, dummy.matrix);
    }
    grassBlades.instanceMatrix.needsUpdate = true;
    grassBlades.computeBoundingSphere();
    grassBlades.userData.isGround = true;
    dynamicGroup.add(grassBlades);

    // Cylindrical Park Bollard Lamps along the brick walkway (Image 2!)
    const bollardMat = new THREE.MeshStandardMaterial({ color: 0x1c1d1e, roughness: 0.55, metalness: 0.4 });
    const diffuserMat = new THREE.MeshStandardMaterial({
      color: daytimeActive ? 0x9ca49a : 0x4a3925,
      emissive: daytimeActive ? 0x000000 : 0xffb866,
      emissiveIntensity: daytimeActive ? 0 : 1,
      roughness: 0.58
    });
    const bollardPositions = [[-13.5, 3.3], [-4.2, -2.4], [3.2, -2.4], [12.5, 3.3], [-8.5, -10.5]];
    for (const [bx, bz] of bollardPositions) {
      addContactShadow(dynamicGroup, bx, bz, 0.85, 0.85, 0.012);
      addDynCyl(dynamicGroup, bx, 0.32, bz, 0.16, 0.17, 0.64, bollardMat, 14, { surface: false });
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.14, 14), diffuserMat);
      collar.position.set(bx, 0.52, bz);
      dynamicGroup.add(collar);
      addDynCyl(dynamicGroup, bx, 0.63, bz, 0.17, 0.17, 0.08, bollardMat, 14, { surface: false });
      const bLight = new THREE.PointLight(0xffb866, daytimeActive ? 0 : 7.5, 11, 1.85);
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

    buildDhakaPoster(-12.0, 0.82, -25.32, 0, 'dengue', 0.78, 0.98);
    buildDhakaPoster(8.5, 0.82, -25.32, 0, 'tolet', 0.78, 0.98);
    buildDhakaPoster(-2.0, 0.82, 25.32, Math.PI, 'patri', 0.78, 0.98);
    buildHighwayAreaSign('নিউমার্কেট • হাট-বাজার', 'NEW MARKET • HAT-BAZAR', 11.8, -9.8, 0);
  }

  // LEVEL 03: Scenic Dhanmondi Lake & Rabindra Sarobar Promenade (Golden Afternoon)
  function buildDhanmondiLakeArena() {
    // 1. Wide Paved Red-Brick Promenade (z: -4.4 .. +3.2, top y = 0.18, isGround = true)
    const promenade = addDynBox(dynamicGroup, 0, 0, -0.6, expandedArena.width, 0.36, 7.6, walkwayMat, {
      cast: false,
      receive: true,
      surface: true,
      camBlock: false
    });
    promenade.userData.isGround = true;

    // South Grassy Park Lawn (z: +3.2 .. +25.8, top y = 0.0, isGround = true)
    const parkLawn = addDynBox(dynamicGroup, 0, -0.35, 14.5, expandedArena.width, 0.7, 22.8, grassMat, {
      cast: false,
      receive: true,
      surface: true,
      camBlock: false
    });
    parkLawn.userData.isGround = true;

    // Stone Curbs edging promenade
    addDynBox(dynamicGroup, 0, 0.11, 3.2, expandedArena.width - 1.0, 0.22, 0.32, curbMat, { camBlock: false }).userData.isGround = true;

    // Concrete Lakeside Embankment & Deep Lake Seabed (North side z: -25.8 .. -4.4)
    const seabedMat = new THREE.MeshStandardMaterial({ color: 0x0e2a2c, roughness: 0.94, side: THREE.FrontSide });
    addDynBox(dynamicGroup, 0, -1.15, -15.1, expandedArena.width, 0.4, 21.4, seabedMat, {
      cast: false,
      receive: true,
      surface: false,
      camBlock: false
    });

    // Retaining embankment walls flanking the stepped ghat
    addDynBox(dynamicGroup, -20.1, -0.45, -4.55, 23.2, 1.32, 0.48, concreteMat, { surface: true, camBlock: true });
    addDynBox(dynamicGroup, 17.6, -0.45, -4.55, 28.2, 1.32, 0.48, concreteMat, { surface: true, camBlock: true });

    // Low perimeter park boundary walls & distant Rabindra Sarobar far bank
    for (const w of [
      addDynBox(dynamicGroup, 0, 0.45, -expandedArena.edgeZ, expandedArena.width, 0.9, 0.6, concreteMat),
      addDynBox(dynamicGroup, 0, 0.65, expandedArena.edgeZ, expandedArena.width, 1.3, 0.6, brickMat),
      addDynBox(dynamicGroup, -expandedArena.edgeX, 0.65, 0, 0.6, 1.3, expandedArena.depth, brickMat),
      addDynBox(dynamicGroup, expandedArena.edgeX, 0.65, 0, 0.6, 1.3, expandedArena.depth, brickMat)
    ]) {
      w.userData.isPerimeterWall = true;
    }
    addDynBox(dynamicGroup, 0, -0.1, -24.4, expandedArena.width - 1.2, 0.7, 2.2, grassMat, { surface: false, camBlock: false });

    // 2. Stepped Concrete Shaan-Bandhano Ghat Stairs (x: -8.5 .. 3.5, z: -4.2 .. -7.1)
    for (const [gz, gy, gd] of [
      [-4.8, 0.06, 0.95],
      [-5.65, -0.07, 0.95],
      [-6.5, -0.20, 0.95]
    ]) {
      const step = addDynBox(dynamicGroup, -2.5, gy - 0.16, gz, 12.0, 0.34, gd, concreteMat, {
        cast: false,
        receive: true,
        surface: true,
        camBlock: false
      });
      step.userData.isGround = true;
    }
    // Side concrete ghat cheek piers & carved lakeside bollards + mooring rope to rowboat
    const bollardStoneMat = new THREE.MeshStandardMaterial({ color: 0x76746c, roughness: 0.85, side: THREE.FrontSide });
    addDynBox(dynamicGroup, -8.45, 0.15, -5.5, 0.45, 0.75, 2.8, concreteMat, { camBlock: false });
    addDynBox(dynamicGroup, 3.45, 0.15, -5.5, 0.45, 0.75, 2.8, concreteMat, { camBlock: false });
    addDynCyl(dynamicGroup, -8.4, 0.56, -4.4, 0.16, 0.18, 0.68, bollardStoneMat, 12, { surface: false });
    addDynCyl(dynamicGroup, 3.3, 0.56, -4.4, 0.16, 0.18, 0.68, bollardStoneMat, 12, { surface: false });
    // Mooring post & taut mooring line to boat at (1.6, -7.7)
    addDynCyl(dynamicGroup, 2.9, 0.25, -6.45, 0.09, 0.10, 0.88, bollardStoneMat, 10, { surface: false });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0x8b6d47, roughness: 0.9, side: THREE.FrontSide });
    const rope = addDynCyl(dynamicGroup, 2.25, 0.18, -7.08, 0.018, 0.018, 1.82, ropeMat, 6, { surface: false, camBlock: false });
    rope.rotation.x = Math.PI * 0.45;
    rope.rotation.z = 0.82;

    // Low lakeside safety railings flanking left & right promenade edges
    const railMat = new THREE.MeshStandardMaterial({ color: 0x1d4d3a, roughness: 0.52, metalness: 0.42, side: THREE.FrontSide });
    for (const [startX, endX] of [[-28.5, -9.0], [4.2, 28.5]]) {
      const span = endX - startX;
      addDynBox(dynamicGroup, (startX + endX) * 0.5, 0.88, -4.4, span, 0.055, 0.055, railMat, { surface: false, camBlock: false });
      addDynBox(dynamicGroup, (startX + endX) * 0.5, 0.55, -4.4, span, 0.04, 0.04, railMat, { surface: false, camBlock: false });
      for (let px = startX; px <= endX; px += 2.6) {
        addDynCyl(dynamicGroup, px, 0.54, -4.4, 0.04, 0.045, 0.78, railMat, 8, { surface: false, camBlock: false });
      }
    }

    // 3. Shimmering Blue-Green Dhanmondi Lake Water (THREE.FrontSide)
    const waterCanvas = document.createElement('canvas');
    waterCanvas.width = 512;
    waterCanvas.height = 512;
    const wctx = waterCanvas.getContext('2d');
    wctx.fillStyle = '#1d828c';
    wctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 420; i++) {
      const rx = (rng() * 512) | 0;
      const ry = (rng() * 512) | 0;
      const len = 18 + rng() * 54;
      wctx.fillStyle = i % 3 === 0 ? 'rgba(176, 240, 244, 0.22)' : 'rgba(12, 66, 74, 0.28)';
      wctx.fillRect(rx, ry, len, 3 + rng() * 4);
    }
    const lakeWaterTex = new THREE.CanvasTexture(waterCanvas);
    lakeWaterTex.colorSpace = THREE.SRGBColorSpace;
    lakeWaterTex.wrapS = THREE.RepeatWrapping;
    lakeWaterTex.wrapT = THREE.RepeatWrapping;
    lakeWaterTex.repeat.set(11, 5);

    lakeWaterMat = new THREE.MeshPhysicalMaterial({
      color: 0x26929b,
      map: lakeWaterTex,
      roughness: 0.14,
      metalness: 0.08,
      clearcoat: 0.88,
      clearcoatRoughness: 0.12,
      transparent: true,
      opacity: 0.90,
      envMapIntensity: 0.72,
      side: THREE.FrontSide
    });
    const lakeMesh = new THREE.Mesh(new THREE.PlaneGeometry(expandedArena.width - 0.6, 20.8, 12, 8), lakeWaterMat);
    lakeMesh.rotation.x = -Math.PI / 2;
    lakeMesh.position.set(0, -0.32, -15.0);
    lakeMesh.receiveShadow = true;
    lakeMesh.userData.isGround = true;
    dynamicGroup.add(lakeMesh);

    // 4. Instanced Lush Grass Tufts along South Park Lawn
    const grassCount = 950;
    const bladeGeo = new THREE.ConeGeometry(0.036, 0.27, 3);
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0x3b7223, roughness: 0.74, side: THREE.FrontSide });
    const grassBlades = new THREE.InstancedMesh(bladeGeo, bladeMat, grassCount);
    for (let i = 0; i < grassCount; i++) {
      const gx = (rng() - 0.5) * 58;
      const gz = 3.7 + rng() * 20.5;
      dummy.position.set(gx, 0.11, gz);
      dummy.rotation.set((rng() - 0.5) * 0.35, rng() * Math.PI, (rng() - 0.5) * 0.35);
      dummy.scale.set(0.8 + rng() * 0.55, 0.7 + rng() * 0.85, 0.8 + rng() * 0.55);
      dummy.updateMatrix();
      grassBlades.setMatrixAt(i, dummy.matrix);
    }
    grassBlades.instanceMatrix.needsUpdate = true;
    grassBlades.computeBoundingSphere();
    grassBlades.userData.isGround = true;
    dynamicGroup.add(grassBlades);

    // 5. Vibrant Red-Orange Krishnachura (Royal Poinciana) Trees + Wind Shelters
    buildKrishnachuraTree(-19.5, 5.2, 1.15, true);
    buildKrishnachuraTree(-4.8, 5.8, 1.1, true);
    buildKrishnachuraTree(10.5, 5.2, 1.15, true);
    buildKrishnachuraTree(22.5, 5.2, 1.05, true);
    buildKrishnachuraTree(-24.0, 14.5, 1.2, true);
    buildKrishnachuraTree(2.5, 16.5, 1.15, true);
    buildCoconutPalm(dynamicGroup, -14.5, -22.2, 8.8, 0.14);
    buildCoconutPalm(dynamicGroup, 16.5, -22.4, 9.4, -0.1);

    // 6. Concrete Dhaka Park Benches along Promenade Edge (Wind-Shelter capable)
    const benchStoneMat = new THREE.MeshStandardMaterial({ color: 0xc2bcb0, roughness: 0.84, side: THREE.FrontSide });
    const benchSlatsMat = new THREE.MeshStandardMaterial({ color: 0x3b6e52, roughness: 0.72, side: THREE.FrontSide });
    for (const bx of [-13.5, -1.5, 8.5, 19.0]) {
      const bz = 2.3;
      const bench = new THREE.Group();
      bench.position.set(bx, 0.18, bz);
      dynamicGroup.add(bench);
      addContactShadow(bench, 0, 0, 2.5, 1.2, 0.012);
      addDynBox(bench, -0.82, 0.22, 0, 0.18, 0.44, 0.64, benchStoneMat, { surface: false, camBlock: false });
      addDynBox(bench, 0.82, 0.22, 0, 0.18, 0.44, 0.64, benchStoneMat, { surface: false, camBlock: false });
      addDynBox(bench, 0, 0.48, 0, 2.25, 0.09, 0.68, benchSlatsMat, { camBlock: true });
      addDynBox(bench, 0, 0.86, 0.28, 2.25, 0.42, 0.08, benchSlatsMat, { camBlock: true });
      obstacleBoxes.push({ minX: bx - 1.25, maxX: bx + 1.25, minZ: bz - 0.45, maxZ: bz + 0.45, maxY: 1.2 });
      lakeWindShelters.push({ x: bx, z: bz, halfW: 1.45, frontMargin: 0.35, leewardDepth: 2.35, maxY: 1.45 });
    }

    // 7. Classic Dhaka Lakeside Park Lamp Posts
    const lampPostMat = new THREE.MeshStandardMaterial({ color: 0x1e382e, roughness: 0.55, metalness: 0.45, side: THREE.FrontSide });
    const lampGlobeMat = new THREE.MeshStandardMaterial({ color: 0xfff3d4, emissive: 0xffd28a, emissiveIntensity: 0.65, roughness: 0.3, side: THREE.FrontSide });
    for (const lx of [-20.0, -8.0, 4.5, 17.0]) {
      addDynCyl(dynamicGroup, lx, 2.15, 2.9, 0.06, 0.09, 4.1, lampPostMat, 10, { surface: false, camBlock: false });
      const globe = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), lampGlobeMat);
      globe.position.set(lx, 4.3, 2.9);
      dynamicGroup.add(globe);
    }

    // 8. Authentic Fuchka / Jhalmuri Cart along Inner Promenade Edge (15.2, 5.0)
    const cart = new THREE.Group();
    cart.position.set(15.2, 0, 5.0);
    dynamicGroup.add(cart);
    addContactShadow(cart, 0, 0, 4.6, 2.8, 0.015);
    const woodTrimMat = new THREE.MeshStandardMaterial({ color: 0x4b2f1c, roughness: 0.78, side: THREE.FrontSide });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xeaf8fc, roughness: 0.1, transparent: true, opacity: 0.25, depthWrite: false, side: THREE.FrontSide });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xd4dcdf, roughness: 0.22, metalness: 0.85, side: THREE.FrontSide });
    addDynBox(cart, 0, 0.72, 0, 3.3, 0.86, 1.5, new THREE.MeshStandardMaterial({ map: createFuchkaCartTexture('side'), roughness: 0.55, side: THREE.FrontSide }));
    addDynBox(cart, 0, 1.18, 0, 3.45, 0.08, 1.62, woodTrimMat, { camBlock: false });
    addDynBox(cart, 0, 2.26, -0.72, 3.3, 0.46, 0.08, new THREE.MeshStandardMaterial({ map: createFuchkaCartTexture('banner'), roughness: 0.48, side: THREE.FrontSide }));
    addDynBox(cart, 0, 2.72, 0, 3.6, 0.10, 2.15, tinMat);
    for (const sx of [-1.55, 1.55]) {
      for (const sz of [-0.68, 0.68]) {
        addDynBox(cart, sx, 1.74, sz, 0.08, 1.72, 0.08, woodTrimMat, { surface: false });
      }
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.045, 10, 22), tireMat);
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(sx * 0.65, 0.36, 0);
      wheel.castShadow = true;
      cart.add(wheel);
    }
    const fuchkaSpheres = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.052, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xc98a2c, roughness: 0.65, side: THREE.FrontSide }),
      60
    );
    let fIdx = 0;
    for (const jx of [-1.05, -0.45]) {
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.54, 16, 1, true), glassMat);
      jar.position.set(jx, 1.47, -0.2);
      cart.add(jar);
      for (let k = 0; k < 30; k++) {
        dummy.position.set(jx + (rng() - 0.5) * 0.24, 1.24 + (k / 30) * 0.44, -0.2 + (rng() - 0.5) * 0.24);
        dummy.scale.setScalar(0.85 + rng() * 0.3);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        fuchkaSpheres.setMatrixAt(fIdx++, dummy.matrix);
      }
    }
    fuchkaSpheres.instanceMatrix.needsUpdate = true;
    fuchkaSpheres.computeBoundingSphere();
    cart.add(fuchkaSpheres);
    addDynCyl(cart, 0.48, 1.38, -0.15, 0.28, 0.28, 0.4, steelMat, 16);
    addDynCyl(cart, 1.15, 1.32, -0.18, 0.24, 0.18, 0.26, steelMat, 16);
    addSteamEmitter(cart, 0.48, 1.64, -0.15);
    obstacleBoxes.push({ minX: 13.3, maxX: 17.1, minZ: 4.0, maxZ: 6.0, maxY: 2.95 });
    lakeWindShelters.push({ x: 15.2, z: 5.0, halfW: 2.1, frontMargin: 0.75, leewardDepth: 2.8, maxY: 3.1 });

    // 9. Overhead Green Dhaka Signboard & Classic Posters
    buildHighwayAreaSign('ধানমন্ডি লেক • রবীন্দ্র সরোবর', 'DHANMONDI LAKE • RABINDRA SAROBAR', 5.5, 3.9, 0);
    buildDhakaPoster(-12.0, 0.82, 25.32, Math.PI, 'dengue', 0.78, 0.98);
    buildDhakaPoster(10.0, 0.82, 25.32, Math.PI, 'patri', 0.78, 0.98);

    // 10. Drifting Red Krishnachura Petals (96 instanced 3D petals, THREE.FrontSide)
    const pCount = 96;
    lakePetalsInstanced = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.09, 0.015, 0.058),
      new THREE.MeshStandardMaterial({ color: 0xf04824, roughness: 0.65, side: THREE.FrontSide }),
      pCount
    );
    lakePetalsInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    lakePetalsInstanced.frustumCulled = false;
    lakePetalsInstanced.castShadow = false;
    lakePetalsInstanced.receiveShadow = false;
    lakePetalsInstanced.userData.excludeFromAO = true;
    dynamicGroup.add(lakePetalsInstanced);
    for (let i = 0; i < pCount; i++) {
      const p = {
        x: (rng() - 0.5) * 52,
        y: 0.4 + rng() * 5.2,
        z: -6 + rng() * 26,
        phase: rng() * Math.PI * 2,
        fallSpeed: 0.24 + rng() * 0.25,
        driftRate: 0.8 + rng() * 0.6
      };
      lakePetalData.push(p);
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.phase, p.phase * 1.3, p.phase * 0.7);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      lakePetalsInstanced.setMatrixAt(i, dummy.matrix);
    }
    lakePetalsInstanced.instanceMatrix.needsUpdate = true;
    lakePetalsInstanced.computeBoundingSphere();
  }

  // LEVEL 03 (Overhauled): Authentic Ground-Level Dhaka Tong Tea Stall & Adda ("মামার চায়ের দোকান")
  function buildTongAddaArena() {
    // 1. Continuous 240m x 240m Urban Ground Base (y = -0.04) — ZERO floating rooftop or orange void!
    const urbanGroundBase = addDynBox(dynamicGroup, 0, -0.39, 0, 240.0, 0.7, 240.0, roadMat, {
      cast: false,
      receive: true,
      surface: true,
      camBlock: false
    });
    urbanGroundBase.userData.isGround = true;

    // Extended North Footpath & Corner Courtyard (-95m .. +95m East-West, top y = 0, isGround = true)
    const courtyard = addDynBox(dynamicGroup, 0, -0.35, -6.8, 190.0, 0.7, 36.0, walkwayMat, {
      cast: false,
      receive: true,
      surface: true,
      camBlock: false
    });
    courtyard.userData.isGround = true;

    // Extended Street Asphalt Corridor (-95m .. +95m, z: +11.2 .. +21.8, top y = -0.02, isGround = true)
    const streetRoad = addDynBox(dynamicGroup, 0, -0.37, 16.5, 190.0, 0.7, 10.8, roadMat, {
      cast: false,
      receive: true,
      surface: true,
      camBlock: false
    });
    streetRoad.userData.isGround = true;

    // Extended South Footpath across the road (z: +21.8 .. +36.0)
    const southSidewalk = addDynBox(dynamicGroup, 0, -0.35, 29.0, 190.0, 0.7, 14.4, sidewalkMat, {
      cast: false,
      receive: true,
      surface: true,
      camBlock: false
    });
    southSidewalk.userData.isGround = true;

    // Continuous Black-and-white Roadside Curbs (-95m .. +95m along z = 11.2 and z = 21.8)
    addDynBox(dynamicGroup, 0, 0.08, 11.2, 190.0, 0.16, 0.34, curbMat, { camBlock: false }).userData.isGround = true;
    addDynBox(dynamicGroup, 0, 0.08, 21.8, 190.0, 0.16, 0.34, curbMat, { camBlock: false }).userData.isGround = true;

    // 2. Detailed Ground-Level 3-to-5 Story Dhaka Neighborhood Buildings (y = 0, FrontSide, zero overlap)
    const plasterCream = new THREE.MeshStandardMaterial({ map: facadePBR.map, bumpMap: facadePBR.bumpMap, roughnessMap: facadePBR.roughnessMap, color: 0xd9d0be, roughness: 0.88, side: THREE.FrontSide });
    const plasterOchre = new THREE.MeshStandardMaterial({ map: facadePBR.map, bumpMap: facadePBR.bumpMap, roughnessMap: facadePBR.roughnessMap, color: 0xc49c69, roughness: 0.88, side: THREE.FrontSide });
    const plasterMint = new THREE.MeshStandardMaterial({ map: facadePBR.map, bumpMap: facadePBR.bumpMap, roughnessMap: facadePBR.roughnessMap, color: 0x9cb8a8, roughness: 0.88, side: THREE.FrontSide });
    const plasterGrey = new THREE.MeshStandardMaterial({ map: facadePBR.map, bumpMap: facadePBR.bumpMap, roughnessMap: facadePBR.roughnessMap, color: 0x94938d, roughness: 0.88, side: THREE.FrontSide });
    const frameDarkMat = new THREE.MeshStandardMaterial({ color: 0x24282d, roughness: 0.72, side: THREE.FrontSide });
    const winDarkMat = new THREE.MeshStandardMaterial({ color: 0x101922, roughness: 0.15, metalness: 0.80, side: THREE.FrontSide });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x2c343b, roughness: 0.52, metalness: 0.55, side: THREE.FrontSide });
    const acUnitMat = new THREE.MeshStandardMaterial({ color: 0xb6bcb8, roughness: 0.62, side: THREE.FrontSide });
    const shopInteriorMat = new THREE.MeshBasicMaterial({ color: 0xffe4b3, side: THREE.FrontSide });
    const shutterMat = new THREE.MeshStandardMaterial({ map: tinPBR.map, color: 0x2e454b, roughness: 0.65, metalness: 0.32, side: THREE.FrontSide });

    const tongWinFrames = [];
    const tongWinDark = [];
    const tongWinLit = [];
    const tongBalconySlabs = [];
    const tongBalconyRails = [];
    const tongAcUnits = [];
    const tongRoofTanks = [];

    function pushInst(arr, x, y, z, sx, sy, sz, rotY = 0) {
      arr.push({ x, y, z, sx, sy, sz, rotY });
    }

    function flushInst(arr, geo, mat) {
      if (!arr.length) return;
      const im = new THREE.InstancedMesh(geo, mat, arr.length);
      im.frustumCulled = false;
      im.castShadow = false;
      im.receiveShadow = false;
      for (let i = 0; i < arr.length; i++) {
        const it = arr[i];
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(0, it.rotY, 0);
        dummy.scale.set(it.sx, it.sy, it.sz);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
      }
      im.instanceMatrix.needsUpdate = true;
      im.computeBoundingSphere();
      dynamicGroup.add(im);
    }

    function buildDhakaCornerApartment(cx, cz, bw, bd, floors, plasterMat, rotY = 0, shopVariant = null, addColliders = true) {
      const grp = new THREE.Group();
      grp.position.set(cx, 0, cz);
      grp.rotation.y = rotY;
      dynamicGroup.add(grp);

      const bh = 3.2 + floors * 2.85;
      addDynBox(grp, 0, bh * 0.5, 0, bw, bh, bd, plasterMat, { cast: addColliders, receive: addColliders, surface: addColliders, camBlock: addColliders });
      addDynBox(grp, 0, bh + 0.25, 0, bw + 0.22, 0.50, bd + 0.22, copingMat, { cast: false, receive: false, surface: false, camBlock: false });

      const sinY = Math.sin(rotY);
      const cosY = Math.cos(rotY);
      const toWorldX = (lx, lz) => cx + lx * cosY + lz * sinY;
      const toWorldZ = (lx, lz) => cz - lx * sinY + lz * cosY;

      pushInst(tongRoofTanks, toWorldX(-bw * 0.2, 0), bh + 1.05, toWorldZ(-bw * 0.2, 0), 0.68, 1.35, 0.68, 0);

      const fZ = bd * 0.5 + 0.04;
      if (shopVariant) {
        const shopW = Math.min(bw * 0.78, 7.4);
        addDynBox(grp, 0, 1.45, fZ + 0.02, shopW, 2.5, 0.06, shopInteriorMat, { cast: false, receive: false, surface: false, camBlock: false });
        addDynBox(grp, 0, 2.55, fZ + 0.06, shopW + 0.3, 0.62, 0.14, shutterMat, { cast: false, receive: false, surface: false, camBlock: false });
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(shopW - 0.4, 1.15),
          new THREE.MeshBasicMaterial({ map: createTongStallSignTexture(shopVariant), toneMapped: false })
        );
        sign.position.set(0, 3.45, fZ + 0.08);
        sign.castShadow = false;
        sign.receiveShadow = false;
        grp.add(sign);
        addEmissiveBulb(grp, 0, 2.75, fZ + 0.65, 1.15);
      }

      const cols = Math.max(2, Math.floor((bw - 2.0) / 3.4));
      for (let fl = 0; fl < floors; fl++) {
        const wy = 4.65 + fl * 2.85;
        if (wy + 1.0 > bh) continue;
        for (let c = 0; c < cols; c++) {
          const wx = -bw * 0.5 + 1.9 + c * ((bw - 3.8) / Math.max(1, cols - 1));
          const lit = ((Math.abs(Math.round(cx + c * 5 + fl * 7)) % 4) === 1);
          pushInst(tongWinFrames, toWorldX(wx, fZ), wy, toWorldZ(wx, fZ), 1.38, 1.56, 0.10, rotY);
          pushInst(lit ? tongWinLit : tongWinDark, toWorldX(wx, fZ + 0.06), wy, toWorldZ(wx, fZ + 0.06), 1.16, 1.32, 1, rotY);
        }
        if (fl % 2 === 0 && bw >= 8.0) {
          const balX = (fl % 4 === 0 ? -1 : 1) * bw * 0.22;
          const balW = Math.min(3.6, bw * 0.34);
          pushInst(tongBalconySlabs, toWorldX(balX, fZ + 0.44), wy - 0.85, toWorldZ(balX, fZ + 0.44), balW, 0.16, 0.88, rotY);
          pushInst(tongBalconyRails, toWorldX(balX, fZ + 0.84), wy - 0.18, toWorldZ(balX, fZ + 0.84), balW, 0.05, 0.05, rotY);
          for (let rx = -balW * 0.42; rx <= balW * 0.43; rx += balW * 0.42) {
            pushInst(tongBalconyRails, toWorldX(balX + rx, fZ + 0.84), wy - 0.50, toWorldZ(balX + rx, fZ + 0.84), 0.04, 0.66, 0.04, rotY);
          }
          pushInst(tongAcUnits, toWorldX(-balX, fZ + 0.22), wy - 0.35, toWorldZ(-balX, fZ + 0.22), 0.72, 0.48, 0.34, rotY);
        }
      }

      if (addColliders) {
        const hw = rotY === 0 || Math.abs(rotY - Math.PI) < 0.2 ? bw * 0.5 : bd * 0.5;
        const hd = rotY === 0 || Math.abs(rotY - Math.PI) < 0.2 ? bd * 0.5 : bw * 0.5;
        obstacleBoxes.push({ minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd, maxY: bh });
      }
      return grp;
    }

    // Immediate Street Corner Buildings (y = 0 behind footpaths)
    buildDhakaCornerApartment(-16.2, -15.2, 12.6, 5.8, 4, plasterOchre, 0, 'shop_pharmacy', true);
    buildDhakaCornerApartment(-1.2, -17.4, 11.4, 5.4, 3, plasterCream, 0, null, true);
    buildDhakaCornerApartment(14.8, -15.2, 13.0, 5.8, 5, plasterMint, 0, 'shop_mudi', true);
    buildDhakaCornerApartment(-24.8, -1.2, 6.0, 17.5, 4, plasterGrey, Math.PI * 0.5, 'shop_laundry', true);
    buildDhakaCornerApartment(24.8, -1.2, 6.0, 17.5, 4, plasterCream, -Math.PI * 0.5, 'shutter_menu', true);

    // Distant Ground-Level Horizon Neighborhood Blocks (y = 0, no floating cliffs!)
    const distantSpecs = [
      [-42, -16, 15, 7, 4, plasterCream, 0],
      [-64, -18, 16, 8, 5, plasterGrey, 0],
      [40, -16, 15, 7, 4, plasterOchre, 0],
      [62, -18, 16, 8, 5, plasterCream, 0],
      [-32, 32, 16, 7, 4, plasterMint, Math.PI],
      [-6, 34, 18, 8, 5, plasterCream, Math.PI],
      [24, 32, 16, 7, 4, plasterOchre, Math.PI],
      [54, 34, 16, 8, 4, plasterGrey, Math.PI],
      [-46, 2, 10, 14, 4, plasterOchre, Math.PI * 0.5],
      [46, 2, 10, 14, 4, plasterMint, -Math.PI * 0.5]
    ];
    for (const [dx, dz, dw, dd, dfl, dmat, drot] of distantSpecs) {
      buildDhakaCornerApartment(dx, dz, dw, dd, dfl, dmat, drot, null, false);
    }

    const winPlaneGeo = new THREE.PlaneGeometry(1, 1);
    flushInst(tongWinFrames, trafficBoxGeo, frameDarkMat);
    flushInst(tongWinDark, winPlaneGeo, winDarkMat);
    flushInst(tongWinLit, winPlaneGeo, curtainMat);
    flushInst(tongBalconySlabs, trafficBoxGeo, copingMat);
    flushInst(tongBalconyRails, trafficBoxGeo, railMat);
    flushInst(tongAcUnits, trafficBoxGeo, acUnitMat);
    flushInst(tongRoofTanks, trafficCylinderGeo, tankMat);

    // Wall Posters, Overhead Electric Lines, Emissive Streetlamps & Area Gantry
    buildDhakaPoster(-16.5, 1.55, -12.18, 0, 'tolet', 0.85, 1.1);
    buildDhakaPoster(9.2, 1.55, -12.18, 0, 'patri', 0.85, 1.1);
    buildDhakaPoster(-21.65, 1.55, -4.5, Math.PI * 0.5, 'dengue', 0.85, 1.1);
    buildDhakaElectricLines(-10.4, [-22.0, -10.5, 2.0, 14.5, 27.0]);
    addEmissiveStreetLamp(-16.5, 10.1);
    addEmissiveStreetLamp(0.4, 10.1);
    addEmissiveStreetLamp(16.5, 10.1);
    buildHighwayAreaSign('মামার চায়ের দোকান • আড্ডা মোড়', 'Dhaka Evening Adda Corner', -7.2, -10.8, 0.22);

    // 3. Hyper-Detailed "মামার চায়ের দোকান" (Mama's Tea Stall at -1.2, 0, -7.2 facing +Z)
    const stall = new THREE.Group();
    stall.position.set(-1.2, 0, -7.2);
    dynamicGroup.add(stall);
    addContactShadow(stall, 0, 0, 6.2, 4.0, 0.015);

    const bambooTex = createBambooMatTexture(2, 2);
    const rustyTinTex = createRustyTinTexture(4, 2);
    const bambooPostMat = new THREE.MeshStandardMaterial({ color: 0x9b7945, roughness: 0.78, side: THREE.FrontSide });
    const bambooJointMat = new THREE.MeshStandardMaterial({ color: 0x4b361a, roughness: 0.88, side: THREE.FrontSide });
    const bambooMatWall = new THREE.MeshStandardMaterial({ map: bambooTex, roughness: 0.85, side: THREE.FrontSide });
    const rustyRoofMat = new THREE.MeshStandardMaterial({ map: rustyTinTex, roughness: 0.62, metalness: 0.34, side: THREE.FrontSide });
    const blueCounterTinMat = new THREE.MeshStandardMaterial({ map: tinPBR.map, color: 0x163d66, roughness: 0.58, metalness: 0.28, side: THREE.FrontSide });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3820, roughness: 0.78, side: THREE.FrontSide });
    const counterTopMat = new THREE.MeshStandardMaterial({ color: 0x7c4c29, roughness: 0.58, side: THREE.FrontSide });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xdce5e9, roughness: 0.16, metalness: 0.88, envMapIntensity: 0.75, side: THREE.FrontSide });
    const blackKettleMat = new THREE.MeshStandardMaterial({ color: 0x1e2022, roughness: 0.62, metalness: 0.55, side: THREE.FrontSide });
    const clearGlassMat = new THREE.MeshPhysicalMaterial({ color: 0xe6f8ff, roughness: 0.1, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.FrontSide });
    const clearPolyMat = new THREE.MeshPhysicalMaterial({ color: 0xf4f9fc, roughness: 0.15, transparent: true, opacity: 0.36, depthWrite: false, side: THREE.FrontSide });
    const blueWaterJarMat = new THREE.MeshPhysicalMaterial({ color: 0x1e88e5, roughness: 0.18, transparent: true, opacity: 0.56, depthWrite: false, side: THREE.FrontSide });

    // Grounded stall timber deck + Dark-blue corrugated tin counter waist & painted Bengali front
    addDynBox(stall, 0, 0.04, 0, 5.1, 0.08, 3.0, woodMat, { receive: true, camBlock: false }).userData.isGround = true;
    addDynBox(stall, 0, 0.49, 1.24, 4.9, 0.90, 0.16, blueCounterTinMat, { camBlock: true });
    const frontCounterBanner = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 0.82),
      new THREE.MeshBasicMaterial({ map: createTongStallSignTexture('counter'), toneMapped: false })
    );
    frontCounterBanner.position.set(0, 0.49, 1.33);
    stall.add(frontCounterBanner);
    // Woven bamboo-mat ("বাঁশের চাটাই") side lower/upper half walls & back enclosure
    addDynBox(stall, -2.38, 0.85, 0, 0.10, 1.62, 2.65, bambooMatWall, { camBlock: true });
    addDynBox(stall, 2.38, 0.85, 0, 0.10, 1.62, 2.65, bambooMatWall, { camBlock: true });
    addDynBox(stall, 0, 1.38, -1.28, 4.9, 2.68, 0.12, bambooMatWall, { camBlock: true });

    // Cylindrical Weathered Bamboo Structural Posts ("বাঁশের খুঁটি") with dark joint rings
    for (const [px, pz, h] of [[-2.38, 1.26, 2.75], [2.38, 1.26, 2.75], [-2.38, -1.26, 2.95], [2.38, -1.26, 2.95], [0, 1.26, 2.75]]) {
      if (px === 0) continue; // Keep center counter wide open!
      addDynCyl(stall, px, h * 0.5, pz, 0.068, 0.082, h, bambooPostMat, 10, { camBlock: true });
      for (const jy of [0.55, 1.15, 1.75, 2.35]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 6, 12), bambooJointMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(px, jy, pz);
        stall.add(ring);
      }
    }
    // Horizontal bamboo roof beam + wooden serving counter top
    const frontBeam = addDynCyl(stall, 0, 2.64, 1.26, 0.055, 0.055, 5.1, bambooPostMat, 10, { surface: false, camBlock: false });
    frontBeam.rotation.z = Math.PI / 2;
    addDynBox(stall, 0, 0.98, 1.15, 5.15, 0.09, 0.72, counterTopMat, { camBlock: false });

    // Sloped Rusted Corrugated Tin Roof ("ঢেউটিনের চাল") + Top Bengali Signboard
    const tongRoof = addDynBox(stall, 0, 2.86, 0.18, 5.65, 0.11, 3.85, rustyRoofMat, { camBlock: true });
    tongRoof.rotation.x = 0.16;
    const tongSignMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4.55, 1.05),
      new THREE.MeshBasicMaterial({ map: createTongStallSignTexture('main'), toneMapped: false })
    );
    tongSignMesh.position.set(0, 2.96, 1.78);
    stall.add(tongSignMesh);

    // Warm Golden-Orange Interior & Front Tungsten Light Pools + Glowing Kerosene Lantern ("হারিকেন")
    addWarmBulb(stall, -0.35, 2.42, 1.62, 26, 19);
    addWarmBulb(stall, -0.45, 2.32, -0.15, 18, 14);
    const lanternPivot = new THREE.Group();
    lanternPivot.position.set(1.92, 2.48, 1.56);
    stall.add(lanternPivot);
    addDynCyl(lanternPivot, 0, -0.14, 0, 0.01, 0.01, 0.28, frameDarkMat, 6, { surface: false, camBlock: false });
    const lanternGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.22, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 1.75, 0.45) }));
    lanternGlass.position.y = -0.34;
    lanternPivot.add(lanternGlass);
    const lanternCap = addDynCyl(lanternPivot, 0, -0.22, 0, 0.06, 0.12, 0.05, blackKettleMat, 10, { surface: false, camBlock: false });
    lanternCap.castShadow = false;
    const lanternLight = new THREE.PointLight(0xff9b38, 12, 12, 1.7);
    lanternLight.castShadow = false;
    lanternLight.position.set(0, -0.36, 0);
    lanternPivot.add(lanternLight);
    clothes.push({ pivot: lanternPivot, phase: 0.4 });

    // Round Analog Wall Clock & Interior Shelf + Stacked Canisters
    const clockMesh = new THREE.Mesh(
      new THREE.CircleGeometry(0.28, 18),
      new THREE.MeshBasicMaterial({ map: createTongStallSignTexture('clock'), toneMapped: false })
    );
    clockMesh.position.set(-1.35, 2.02, -1.19);
    stall.add(clockMesh);
    addDynBox(stall, 0, 1.44, -1.04, 4.4, 0.07, 0.38, woodMat, { surface: false, camBlock: false });
    for (const [cx, col] of [[-1.7, 0xc92a34], [-0.95, 0xeab308], [0.25, 0x2563eb], [1.1, 0x16a34a]]) {
      addDynBox(stall, cx, 1.66, -1.04, 0.44, 0.36, 0.28, new THREE.MeshStandardMaterial({ color: col, roughness: 0.48, side: THREE.FrontSide }), { surface: false, camBlock: false });
    }

    // Hanging Price Plaques under Eaves ("চা ১০ টাকা" & "বিস্কুট ৫ টাকা")
    for (const [px, pvar, ph] of [[-1.65, 'price_tea', 1.2], [1.45, 'price_biscuit', 2.6]]) {
      const pPivot = new THREE.Group();
      pPivot.position.set(px, 2.55, 1.62);
      stall.add(pPivot);
      const plaque = new THREE.Mesh(
        new THREE.BoxGeometry(0.68, 0.32, 0.03),
        new THREE.MeshBasicMaterial({ map: createTongStallSignTexture(pvar), toneMapped: false })
      );
      plaque.position.y = -0.20;
      pPivot.add(plaque);
      clothes.push({ pivot: pPivot, phase: ph });
    }

    // Bracket-Mounted Live Cricket TV facing the outdoor wooden benches ("BAN 148/3 (17.2) • LIVE")
    const tvRig = new THREE.Group();
    tvRig.position.set(1.88, 2.04, 1.18);
    tvRig.rotation.y = -0.32;
    stall.add(tvRig);
    addDynBox(tvRig, 0, 0, -0.14, 0.14, 0.12, 0.30, frameDarkMat, { surface: false, camBlock: false });
    addDynBox(tvRig, 0, 0, 0, 0.94, 0.68, 0.14, frameDarkMat, { surface: false, camBlock: true });
    const tvData = createLiveCricketTVTexture();
    tongTvUpdater = tvData.update;
    const tvScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.84, 0.58),
      new THREE.MeshBasicMaterial({ map: tvData.tex, toneMapped: false })
    );
    tvScreen.position.set(0, 0, 0.08);
    tvRig.add(tvScreen);

    // Swaying Hanging Snacks under Tin Eaves (Bananas, Poly-Wrapped Buns/Cakes & Colorful Chips Strips)
    const bananaMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.44, side: THREE.FrontSide });
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.8, side: THREE.FrontSide });
    const bunMat = new THREE.MeshStandardMaterial({ color: 0xd99b43, roughness: 0.72, side: THREE.FrontSide });
    const chipsMat = new THREE.MeshBasicMaterial({ map: createTongStallSignTexture('chips_strip'), side: THREE.FrontSide });

    for (const bx of [-2.10, -1.78]) {
      const bPivot = new THREE.Group();
      bPivot.position.set(bx, 2.52, 1.38);
      stall.add(bPivot);
      addDynCyl(bPivot, 0, -0.22, 0, 0.018, 0.028, 0.40, stemMat, 8, { surface: false, camBlock: false });
      for (let bi = 0; bi < 7; bi++) {
        const ang = (bi - 3) * 0.28;
        const banana = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.13, 4, 8), bananaMat);
        banana.position.set(Math.sin(ang) * 0.08, -0.44 - Math.abs(bi - 3) * 0.022, Math.cos(ang) * 0.07);
        banana.rotation.z = ang * 0.65;
        banana.rotation.x = 0.26;
        bPivot.add(banana);
      }
      clothes.push({ pivot: bPivot, phase: bx * 1.3 });
    }

    // Hanging clear poly-wrapped buns/cakes & vertical chips packet strips
    for (const [cx, ph, isChips] of [[-1.12, 0.8, true], [-0.72, 1.9, false], [0.42, 3.1, true], [0.82, 4.2, false]]) {
      const sPivot = new THREE.Group();
      sPivot.position.set(cx, 2.52, 1.38);
      stall.add(sPivot);
      if (isChips) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.88, 0.04), chipsMat);
        strip.position.y = -0.46;
        strip.castShadow = false;
        sPivot.add(strip);
      } else {
        for (let k = 0; k < 3; k++) {
          const bun = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), bunMat);
          bun.scale.set(1.1, 0.72, 0.9);
          bun.position.y = -0.22 - k * 0.23;
          sPivot.add(bun);
          const bag = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.20, 0.17), clearPolyMat);
          bag.position.y = -0.22 - k * 0.23;
          bag.castShadow = false;
          bag.userData.excludeFromAO = true;
          sPivot.add(bag);
        }
      }
      clothes.push({ pivot: sPivot, phase: ph });
    }

    // Countertop Details: Glass Biscuit/Rusk Jars, Glass Snack Showcase, 20L Blue Water Jar & Ceramic Tea Cups
    const cakeMat = new THREE.MeshStandardMaterial({ color: 0xf4c44e, roughness: 0.68, side: THREE.FrontSide });
    const jarLidMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, side: THREE.FrontSide });
    for (const [jx, isCake] of [[-1.62, false], [-1.18, true], [-0.74, false]]) {
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 14), clearGlassMat);
      jar.position.set(jx, 1.20, 1.08);
      jar.castShadow = false;
      jar.userData.excludeFromAO = true;
      stall.add(jar);
      const lid = addDynCyl(stall, jx, 1.38, 1.08, 0.165, 0.165, 0.05, jarLidMat, 12, { surface: false, camBlock: false });
      lid.castShadow = false;
      for (let bi = 0; bi < 4; bi++) {
        const snack = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.045, 10), isCake ? cakeMat : bunMat);
        snack.position.set(jx + (bi % 2 ? 0.02 : -0.02), 1.07 + bi * 0.055, 1.08);
        stall.add(snack);
      }
    }
    // Compact Glass Snack Showcase with biscuits & cakes inside
    const showcase = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.42, 0.42), clearGlassMat);
    showcase.position.set(-0.08, 1.24, 1.06);
    showcase.castShadow = false;
    showcase.userData.excludeFromAO = true;
    stall.add(showcase);
    addDynBox(stall, -0.08, 1.23, 1.06, 0.68, 0.02, 0.38, woodMat, { surface: false, camBlock: false });
    for (let si = 0; si < 4; si++) {
      addDynBox(stall, -0.28 + si * 0.14, 1.09, 1.06, 0.09, 0.08, 0.24, cakeMat, { surface: false, camBlock: false });
      addDynBox(stall, -0.28 + si * 0.14, 1.29, 1.06, 0.10, 0.07, 0.22, bunMat, { surface: false, camBlock: false });
    }
    // Neat row of small ceramic tea cups
    const ceramicCupMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, side: THREE.FrontSide });
    const clayCupMat = new THREE.MeshStandardMaterial({ color: 0xa45734, roughness: 0.78, side: THREE.FrontSide });
    for (let ci = 0; ci < 5; ci++) {
      const cMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.034, 0.075, 10), ci % 2 === 0 ? ceramicCupMat : clayCupMat);
      cMesh.position.set(0.45 + ci * 0.105, 1.07, 1.25);
      stall.add(cMesh);
    }
    // 20-Liter Blue Plastic Water Jar on right counter corner
    const jarBody = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.48, 14), blueWaterJarMat);
    jarBody.position.set(2.05, 1.27, 0.96);
    jarBody.castShadow = false;
    jarBody.userData.excludeFromAO = true;
    stall.add(jarBody);
    const jarNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 0.11, 12), blueWaterJarMat);
    jarNeck.position.set(2.05, 1.56, 0.96);
    jarNeck.castShadow = false;
    jarNeck.userData.excludeFromAO = true;
    stall.add(jarNeck);

    // Stove + Blackened & Silver Boiling Tea Kettles + Rising Steam
    const stoveX = 1.22;
    const stoveZ = 0.96;
    addDynBox(stall, stoveX, 1.06, stoveZ, 0.76, 0.08, 0.48, steelMat, { surface: false, camBlock: false });
    for (const [kx, kMat] of [[stoveX - 0.17, blackKettleMat], [stoveX + 0.17, steelMat]]) {
      const fRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.015, 6, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 1.6, 2.6) }));
      fRing.rotation.x = Math.PI / 2;
      fRing.position.set(kx, 1.11, stoveZ);
      fRing.userData.excludeFromAO = true;
      stall.add(fRing);
      addDynCyl(stall, kx, 1.23, stoveZ, 0.14, 0.17, 0.22, kMat, 14, { surface: false, camBlock: false });
      const klid = addDynCyl(stall, kx, 1.35, stoveZ, 0.08, 0.12, 0.04, kMat, 12, { surface: false, camBlock: false });
      klid.castShadow = false;
      const kSpout = addDynCyl(stall, kx + 0.16, 1.28, stoveZ, 0.02, 0.036, 0.18, kMat, 8, { surface: false, camBlock: false });
      kSpout.rotation.z = -0.78;
    }
    addSteamEmitter(dynamicGroup, -0.15, 1.34, -6.12);
    addSteamEmitter(dynamicGroup, 0.18, 1.34, -6.12);
    tongKettlePos.set(0.02, 1.32, -6.12);
    tongKettleActive = true;

    // Ground Clutter: Red LPG Cylinder with Orange Hose + Burlap "চিনি 1kg" Sack + Leaning Black Bicycle
    const lpgMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, metalness: 0.22, side: THREE.FrontSide });
    addDynCyl(stall, 2.75, 0.34, 0.35, 0.21, 0.21, 0.68, lpgMat, 14, { surface: false, camBlock: false });
    addDynCyl(stall, 2.75, 0.72, 0.35, 0.13, 0.13, 0.12, lpgMat, 12, { surface: false, camBlock: false });
    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.75, 0.78, 0.35),
      new THREE.Vector3(2.55, 1.05, 0.72),
      new THREE.Vector3(1.62, 1.04, 0.96)
    ]);
    stall.add(new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 12, 0.018, 6, false), new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5, side: THREE.FrontSide })));
    obstacleCircles.push({ x: -1.2 + 2.75, z: -7.2 + 0.35, radius: 0.4, maxY: 0.9 });

    const sack = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.64, 0.38),
      new THREE.MeshStandardMaterial({ map: createTongStallSignTexture('sugar_sack'), roughness: 0.92, side: THREE.FrontSide })
    );
    sack.position.set(-2.82, 0.32, 0.92);
    sack.rotation.y = 0.22;
    sack.castShadow = true;
    stall.add(sack);

    // Leaning vintage black bicycle beside Tong stall
    const stallBike = new THREE.Group();
    stallBike.position.set(-4.05, 0, -7.65);
    stallBike.rotation.y = 0.28;
    stallBike.rotation.z = -0.14;
    dynamicGroup.add(stallBike);
    const bikeBlackMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.48, metalness: 0.55, side: THREE.FrontSide });
    for (const wz of [-0.52, 0.52]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 8, 18), tireMat);
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(0, 0.32, wz);
      wheel.castShadow = true;
      stallBike.add(wheel);
    }
    addDynBox(stallBike, 0, 0.58, 0, 0.05, 0.05, 1.05, bikeBlackMat, { surface: false, camBlock: false });
    addDynBox(stallBike, 0, 0.85, -0.45, 0.46, 0.04, 0.04, bikeBlackMat, { surface: false, camBlock: false });
    obstacleCircles.push({ x: -4.05, z: -7.65, radius: 0.65, maxY: 1.0 });

    // Collision boxes for stall (tall back wall; open front counter waist <= 1.02m so player flies cleanly over!)
    obstacleBoxes.push({ minX: -3.72, maxX: 1.32, minZ: -8.68, maxZ: -7.8, maxY: 3.1 });
    obstacleBoxes.push({ minX: -3.72, maxX: 1.32, minZ: -6.38, maxZ: -5.75, maxY: 1.02 });
    obstacleBoxes.push({ minX: -3.72, maxX: -3.32, minZ: -7.8, maxZ: -5.75, maxY: 1.02 });
    obstacleBoxes.push({ minX: 0.92, maxX: 1.32, minZ: -7.8, maxZ: -5.75, maxY: 1.02 });

    // 4. Lush Greenery — Bamboo Groves, Banana Plants, Mango/Banyan & Krishnachura Trees (canopies >= 2.8m)
    const bamCulmMat = new THREE.MeshStandardMaterial({ color: 0x5c8a36, roughness: 0.68, side: THREE.FrontSide });
    const banTrunkMat = new THREE.MeshStandardMaterial({ color: 0x4b7430, roughness: 0.78, side: THREE.FrontSide });
    const banLeafMat = new THREE.MeshStandardMaterial({ color: 0x2f7d32, roughness: 0.65, side: THREE.FrontSide });

    function buildBambooGrove(bx, bz) {
      const grp = new THREE.Group();
      grp.position.set(bx, 0, bz);
      dynamicGroup.add(grp);
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2;
        const ox = Math.cos(ang) * (0.2 + (i % 2) * 0.25);
        const oz = Math.sin(ang) * (0.2 + (i % 3) * 0.2);
        const h = 5.2 + (i % 3) * 1.1;
        const culm = addDynCyl(grp, ox, h * 0.5, oz, 0.055, 0.08, h, bamCulmMat, 8, { surface: false, camBlock: false });
        culm.rotation.z = (ox > 0 ? -1 : 1) * 0.06;
        const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), leafMat);
        tuft.position.set(ox * 1.4, h - 0.3, oz * 1.4);
        tuft.scale.set(1.2, 0.65, 1.1);
        tuft.castShadow = true;
        grp.add(tuft);
      }
      obstacleCircles.push({ x: bx, z: bz, radius: 0.68, maxY: 2.2 });
    }

    function buildBananaPlant(bx, bz, sc = 1.0) {
      const grp = new THREE.Group();
      grp.position.set(bx, 0, bz);
      grp.scale.setScalar(sc);
      dynamicGroup.add(grp);
      addDynCyl(grp, 0, 1.4, 0, 0.16, 0.24, 2.8, banTrunkMat, 10, { surface: false, camBlock: false });
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + 0.3;
        const leafPiv = new THREE.Group();
        leafPiv.position.set(0, 2.65, 0);
        leafPiv.rotation.y = ang;
        grp.add(leafPiv);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 1.85), banLeafMat);
        blade.position.set(0, 0.22, 0.92);
        blade.rotation.x = 0.28 + (i % 2) * 0.14;
        blade.castShadow = true;
        leafPiv.add(blade);
      }
      obstacleCircles.push({ x: bx, z: bz, radius: 0.45 * sc, maxY: 2.6 });
    }

    buildBambooGrove(-5.4, -8.8);
    buildBambooGrove(3.4, -8.9);
    buildBananaPlant(-7.5, -8.1, 1.05);
    buildBananaPlant(5.2, -8.3, 1.0);
    buildLeafyTree(dynamicGroup, -11.4, -5.2, 1.38);
    addDynCyl(dynamicGroup, -11.4, 0.21, -5.2, 0.88, 0.92, 0.42, brickMat, 16, { surface: true, camBlock: true });
    obstacleCircles.push({ x: -11.4, z: -5.2, radius: 0.96, maxY: 1.65 });
    buildLeafyTree(dynamicGroup, 14.2, -6.5, 1.35);
    buildKrishnachuraTree(-13.8, 5.2, 1.15);
    buildKrishnachuraTree(15.6, 3.8, 1.15);

    // 5. Face-to-Face Wooden Tables, Benches, Red Plastic Stools & Bengali Newspapers
    const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x56341c, roughness: 0.80, side: THREE.FrontSide });
    const teaLiquidMat = new THREE.MeshStandardMaterial({ color: 0x6b2f10, roughness: 0.18, side: THREE.FrontSide });
    const paperMat = new THREE.MeshStandardMaterial({ map: createTongStallSignTexture('newspaper'), roughness: 0.72, side: THREE.FrontSide });

    function buildTeaTable(tx, tz, rotY = 0, withPaper = true) {
      const tGrp = new THREE.Group();
      tGrp.position.set(tx, 0, tz);
      tGrp.rotation.y = rotY;
      dynamicGroup.add(tGrp);
      addContactShadow(tGrp, 0, 0, 1.9, 1.35, 0.014);
      addDynBox(tGrp, 0, 0.62, 0, 1.55, 0.06, 0.95, benchWoodMat, { camBlock: false });
      for (const lx of [-0.66, 0.66]) {
        for (const lz of [-0.36, 0.36]) {
          addDynBox(tGrp, lx, 0.30, lz, 0.07, 0.60, 0.07, benchWoodMat, { surface: false, camBlock: false });
        }
      }
      if (withPaper) {
        const paper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.015, 0.34), paperMat);
        paper.position.set(-0.28, 0.66, 0.04);
        paper.rotation.y = 0.24;
        tGrp.add(paper);
      }
      for (const [cx, cz] of [[0.35, -0.18], [0.46, 0.18], [-0.42, -0.22]]) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.04, 0.09, 10), ceramicCupMat);
        cup.position.set(cx, 0.695, cz);
        tGrp.add(cup);
        const tea = new THREE.Mesh(new THREE.CircleGeometry(0.045, 10), teaLiquidMat);
        tea.rotation.x = -Math.PI / 2;
        tea.position.set(cx, 0.742, cz);
        tGrp.add(tea);
      }
      obstacleBoxes.push({ minX: tx - 0.8, maxX: tx + 0.8, minZ: tz - 0.52, maxZ: tz + 0.52, maxY: 0.68 });
    }

    function buildTongBench(bx, bz, rotY = 0) {
      const bGrp = new THREE.Group();
      bGrp.position.set(bx, 0, bz);
      bGrp.rotation.y = rotY;
      dynamicGroup.add(bGrp);
      addContactShadow(bGrp, 0, 0, 2.75, 0.92, 0.014);
      addDynBox(bGrp, 0, 0.45, 0, 2.38, 0.07, 0.56, benchWoodMat, { camBlock: false });
      for (const lx of [-1.02, 1.02]) {
        for (const lz of [-0.20, 0.20]) {
          addDynBox(bGrp, lx, 0.22, lz, 0.08, 0.44, 0.08, benchWoodMat, { surface: false, camBlock: false });
        }
      }
      const halfX = Math.abs(Math.cos(rotY)) * 1.22 + Math.abs(Math.sin(rotY)) * 0.30;
      const halfZ = Math.abs(Math.sin(rotY)) * 1.22 + Math.abs(Math.cos(rotY)) * 0.30;
      obstacleBoxes.push({ minX: bx - halfX, maxX: bx + halfX, minZ: bz - halfZ, maxZ: bz + halfZ, maxY: 0.50 });
    }

    function buildPlasticStool(sx, sz, colHex = 0xdc2626, withTeaCup = false) {
      const sGrp = new THREE.Group();
      sGrp.position.set(sx, 0, sz);
      dynamicGroup.add(sGrp);
      addContactShadow(sGrp, 0, 0, 0.74, 0.74, 0.014);
      const smat = new THREE.MeshStandardMaterial({ color: colHex, roughness: 0.40, metalness: 0.05, side: THREE.FrontSide });
      addDynCyl(sGrp, 0, 0.21, 0, 0.21, 0.25, 0.42, smat, 12, { camBlock: false });
      addDynCyl(sGrp, 0, 0.42, 0, 0.22, 0.22, 0.04, smat, 12, { camBlock: false });
      if (withTeaCup) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.095, 10), ceramicCupMat);
        cup.position.set(0, 0.48, 0);
        sGrp.add(cup);
        const tea = new THREE.Mesh(new THREE.CircleGeometry(0.048, 10), teaLiquidMat);
        tea.rotation.x = -Math.PI / 2;
        tea.position.set(0, 0.528, 0);
        sGrp.add(tea);
      }
      obstacleCircles.push({ x: sx, z: sz, radius: 0.32, maxY: 0.46 });
    }

    // Cluster 0: Left Shade-Tree Tea Table + Bench + Red Stools
    buildTeaTable(-9.8, -0.9, 0.22, true);
    buildTongBench(-9.8, -1.85, 0);
    buildPlasticStool(-10.2, 0.05, 0xdc2626, true);
    buildPlasticStool(-8.7, -0.45, 0xdc2626, false);

    // Cluster 1: Center Face-to-Face Adda Table in front of Mama's Tong & Cricket TV
    buildTeaTable(0.2, -2.5, 0, true);
    buildTongBench(0.2, -3.45, 0);
    buildTongBench(0.2, -1.55, Math.PI);
    buildPlasticStool(1.65, -2.5, 0xdc2626, true);

    // Cluster 2: East Corner Tea Table + Bench + Red Stools
    buildTeaTable(9.6, -2.6, -0.18, true);
    buildTongBench(9.6, -3.6, 0);
    buildPlasticStool(8.5, -1.8, 0xdc2626, true);
    buildPlasticStool(10.6, -1.8, 0xdc2626, false);

    // Cluster 3: Near-Curb Chat Stool + Parked Cycle Rickshaw
    buildPlasticStool(5.8, 4.9, 0xdc2626, false);
    buildCycleRickshaw(12.8, 5.2, -0.82);
  }

  // LEVEL 04: Old Dhaka Haji Nanna Biriyani Goli (Image 6!)
  function buildBiriyaniGoliArena() {
    addDynBox(dynamicGroup, 0, -0.35, 0, expandedArena.width, 0.7, expandedArena.depth, roadMat, { cast: false, receive: true, camBlock: false }).userData.isGround = true;
    for (const w of [
      addDynBox(dynamicGroup, 0, 0.9, expandedArena.edgeZ, expandedArena.width, 1.8, 0.65, brickMat),
      addDynBox(dynamicGroup, -expandedArena.edgeX, 0.9, 0, 0.65, 1.8, expandedArena.depth, brickMat),
      addDynBox(dynamicGroup, expandedArena.edgeX, 0.9, 0, 0.65, 1.8, expandedArena.depth, brickMat),
      addDynBox(dynamicGroup, 0, 1.1, -expandedArena.edgeZ, expandedArena.width, 2.2, 0.65, brickMat)
    ]) {
      w.userData.isPerimeterWall = true;
    }

    // Sidewalk & Black-and-White Dhaka Curb (Image 6 foreground)
    addDynBox(dynamicGroup, 0, 0.09, -11.5, expandedArena.width - 1, 0.18, 7.0, sidewalkMat, { cast: false, receive: true, camBlock: false }).userData.isGround = true;
    addDynBox(dynamicGroup, 0, 0.11, -8.0, expandedArena.width - 1, 0.22, 0.34, curbMat, { camBlock: false }).userData.isGround = true;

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
    buildDhakaShopfront(-23, 22.8, 'পুরান ঢাকা চা ঘর', 'TEA', Math.PI);
    buildWarmStreetLamp(-25, 0);
    buildWarmStreetLamp(25, 0);

    buildDhakaPoster(-12.5, 1.7, -13.34, 0, 'patri', 0.88, 1.1);
    buildDhakaPoster(-10.2, 1.7, -13.34, 0, 'tolet', 0.88, 1.1);
    buildDhakaPoster(-16.28, 2.25, -8.2, 0, 'dengue', 0.56, 0.72);
    buildHighwayAreaSign('পুরান ঢাকা • বিরিয়ানী গলি', 'OLD DHAKA • BIRIYANI GOLI', -13.5, 12.6, 0);
  }

  // LEVEL 04: Indoor Dhaka Hospital Dengue Ward (26m x 22m, 7.8m ceiling, Mosquito Nets & Aerosol Sweep)
  function buildHospitalWardArena() {
    const wardW = 26.0; // inner X: [-13.0, 13.0]
    const wardD = 22.0; // inner Z: [-11.0, 11.0]
    const wardH = 7.8;  // inner ceiling height: y = 7.8m

    function createWardCanvasTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      drawFn(c.getContext('2d'), w, h);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
      tex.anisotropy = 8;
      tex.needsUpdate = true;
      return tex;
    }

    // 1. Clean Pale-Grey Hospital Terrazzo Floor
    const floorTex = createWardCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#dde2df';
      ctx.fillRect(0, 0, w, h);
      const flecks = ['#adb6b2', '#8e9c96', '#c5ccc9', '#f4f7f5'];
      for (let i = 0; i < 1400; i++) {
        ctx.fillStyle = flecks[i % flecks.length];
        ctx.beginPath();
        ctx.arc(rng() * w, rng() * h, 1.2 + rng() * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(130, 142, 136, 0.35)';
      ctx.lineWidth = 3;
      for (let g = 0; g <= w; g += 128) {
        ctx.beginPath();
        ctx.moveTo(g, 0);
        ctx.lineTo(g, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, g);
        ctx.lineTo(w, g);
        ctx.stroke();
      }
    }, 10, 9);

    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.56,
      metalness: 0.04,
      envMapIntensity: 0.38,
      side: THREE.FrontSide
    });
    const floorMesh = addDynBox(dynamicGroup, 0, -0.25, 0, wardW + 1.4, 0.5, wardD + 1.4, floorMat, {
      cast: false,
      receive: true,
      surface: true,
      camBlock: false
    });
    floorMesh.userData.isGround = true;

    // 2. Two-Tone Hospital Mint-Green & Cream Walls + High Ceiling (THREE.FrontSide)
    const wallTex = createWardCanvasTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#edf0e4';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#9ec7b5';
      ctx.fillRect(0, Math.floor(h * 0.56), w, Math.ceil(h * 0.44));
      ctx.fillStyle = '#4e8470';
      ctx.fillRect(0, Math.floor(h * 0.55), w, 12);
    }, 2, 1);

    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTex,
      roughness: 0.82,
      metalness: 0.02,
      envMapIntensity: 0.30,
      side: THREE.FrontSide
    });
    const ceilingMat = new THREE.MeshStandardMaterial({
      color: 0xeef1ec,
      roughness: 0.88,
      metalness: 0.01,
      envMapIntensity: 0.25,
      side: THREE.FrontSide
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x457564, roughness: 0.65, side: THREE.FrontSide });
    const frameMetalMat = new THREE.MeshStandardMaterial({ color: 0x2d3a3d, roughness: 0.45, metalness: 0.55, side: THREE.FrontSide });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdff2ff,
      roughness: 0.14,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.FrontSide
    });

    // Ceiling slab (castShadow = false)
    addDynBox(dynamicGroup, 0, wardH + 0.22, 0, wardW + 1.4, 0.44, wardD + 1.4, ceilingMat, {
      cast: false,
      receive: true,
      surface: true,
      camBlock: true
    });

    // Solid North (-11.3), South (+11.3), East (+13.3) Walls
    for (const [wx, wy, wz, ww, wh, wd] of [
      [0, wardH * 0.5, -11.3, wardW + 1.2, wardH, 0.6],
      [0, wardH * 0.5, 11.3, wardW + 1.2, wardH, 0.6],
      [13.3, wardH * 0.5, 0, 0.6, wardH, wardD + 1.2]
    ]) {
      const wall = addDynBox(dynamicGroup, wx, wy, wz, ww, wh, wd, wallMat, {
        cast: true,
        receive: true,
        surface: true,
        camBlock: true
      });
      wall.userData.isPerimeterWall = true;
    }

    // West Wall (-13.3) with 3 Tall Louvered / Grilled Windows at z = -5.5, 0, 5.5 (y = 1.5 .. 5.2, span 3.2m)
    for (const [wx, wy, wz, ww, wh, wd] of [
      [-13.3, 0.75, 0, 0.6, 1.5, wardD + 1.2],
      [-13.3, 6.5, 0, 0.6, 2.6, wardD + 1.2],
      [-13.3, 3.35, -9.2, 0.6, 3.7, 4.4],
      [-13.3, 3.35, -2.75, 0.6, 3.7, 2.3],
      [-13.3, 3.35, 2.75, 0.6, 3.7, 2.3],
      [-13.3, 3.35, 9.2, 0.6, 3.7, 4.4]
    ]) {
      const seg = addDynBox(dynamicGroup, wx, wy, wz, ww, wh, wd, wallMat, {
        cast: true,
        receive: true,
        surface: true,
        camBlock: true
      });
      seg.userData.isPerimeterWall = true;
    }

    // Sunbeam planes casting golden-afternoon sunlight from West louvered windows
    const sunbeamMat = new THREE.MeshBasicMaterial({
      color: 0xffd082,
      transparent: true,
      opacity: 0.085,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.FrontSide
    });
    for (const wz of [-5.5, 0, 5.5]) {
      addDynBox(dynamicGroup, -13.15, 1.5, wz, 0.72, 0.10, 3.3, trimMat, { camBlock: false });
      addDynBox(dynamicGroup, -13.15, 5.2, wz, 0.62, 0.10, 3.3, trimMat, { camBlock: false });
      for (let gz = wz - 1.2; gz <= wz + 1.25; gz += 0.4) {
        addDynCyl(dynamicGroup, -13.28, 3.35, gz, 0.015, 0.015, 3.6, frameMetalMat, 6, { surface: false, camBlock: false });
      }
      for (const ly of [2.1, 2.9, 3.7, 4.5]) {
        addDynBox(dynamicGroup, -13.26, ly, wz, 0.04, 0.04, 3.1, frameMetalMat, { surface: false, camBlock: false });
      }
      const pane = addDynBox(dynamicGroup, -13.36, 3.35, wz, 0.04, 3.6, 3.1, glassMat, {
        cast: false,
        receive: false,
        surface: false,
        camBlock: true
      });
      pane.userData.excludeFromAO = true;

      const beam = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 10.5), sunbeamMat);
      beam.position.set(-8.8, 2.55, wz);
      beam.rotation.order = 'YXZ';
      beam.rotation.y = Math.PI * 0.5;
      beam.rotation.x = -0.95;
      beam.castShadow = false;
      beam.receiveShadow = false;
      beam.userData.excludeFromAO = true;
      dynamicGroup.add(beam);
    }

    // 3. Overhead Glowing Fluorescent Tube Fixtures (6 ceiling units + 4 bright ward PointLights)
    const battenMat = new THREE.MeshStandardMaterial({ color: 0xdfe5e7, roughness: 0.45, metalness: 0.2, side: THREE.FrontSide });
    const tubeGlowMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xedf7ff,
      emissiveIntensity: 2.0,
      roughness: 0.2,
      side: THREE.FrontSide
    });
    for (const tx of [-5.2, 5.2]) {
      for (const tz of [-5.5, 0, 5.5]) {
        addDynBox(dynamicGroup, tx, wardH - 0.14, tz, 0.16, 0.08, 2.1, battenMat, { surface: false, camBlock: false });
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.95, 10), tubeGlowMat);
        tube.rotation.x = Math.PI * 0.5;
        tube.position.set(tx, wardH - 0.21, tz);
        dynamicGroup.add(tube);
      }
    }
    for (const [lx, lz] of [[-4.8, -5.5], [4.8, -5.5], [-4.8, 4.5], [4.8, 4.5]]) {
      const wardLight = new THREE.PointLight(0xf5f9ff, 11.5, 25, 1.38);
      wardLight.position.set(lx, 6.2, lz);
      dynamicGroup.add(wardLight);
    }

    // 4. Nurse Station Desk (North End: x in [-3.4, 3.4], z in [-10.0, -8.0], top at y = 1.02)
    const deskBaseMat = new THREE.MeshStandardMaterial({ color: 0xd5e0dc, roughness: 0.65, side: THREE.FrontSide });
    const deskTopMat = new THREE.MeshStandardMaterial({ color: 0x5c3c28, roughness: 0.58, side: THREE.FrontSide });
    addContactShadow(dynamicGroup, 0, -9.0, 7.2, 2.2, 0.011);
    addDynBox(dynamicGroup, 0, 0.48, -9.0, 6.6, 0.96, 1.45, deskBaseMat, { camBlock: true });
    addDynBox(dynamicGroup, 0, 0.99, -9.0, 6.8, 0.06, 1.62, deskTopMat, { camBlock: true });
    // Nurse monitor & chart binder (positioned cleanly left/center, keeping right wing x=2.6 clear for vase!)
    addDynBox(dynamicGroup, -1.35, 1.24, -9.05, 0.68, 0.42, 0.06, frameMetalMat, { surface: false, camBlock: false });
    addDynBox(dynamicGroup, -1.35, 1.24, -9.01, 0.62, 0.36, 0.02, new THREE.MeshBasicMaterial({ color: 0x6fd8ff }), { surface: false, camBlock: false });
    addDynBox(dynamicGroup, -0.1, 1.05, -8.85, 0.46, 0.06, 0.34, new THREE.MeshStandardMaterial({ color: 0x265e8c, roughness: 0.6, side: THREE.FrontSide }), { surface: false, camBlock: false });
    obstacleBoxes.push({ minX: -3.55, maxX: 3.55, minZ: -10.0, maxZ: -8.05, maxY: 1.00 });

    // 5. Bengali Ward Notice Board ("ঢাকা হসপিটাল • ডেঙ্গু ওয়ার্ড — সবসময় মশারি টানিয়ে রাখুন")
    const wardBoardTex = createWardCanvasTex(960, 256, (ctx, w, h) => {
      ctx.fillStyle = '#0d5b49';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 10;
      ctx.strokeRect(12, 12, w - 24, h - 24);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(36, 78, 72, 92);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(62, 92, 20, 64);
      ctx.fillRect(42, 114, 60, 20);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fef08a';
      ctx.font = '700 46px "Hind Siliguri", Arial, sans-serif';
      ctx.fillText('ঢাকা হসপিটাল • ডেঙ্গু ওয়ার্ড', w / 2 + 25, 86);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 36px "Hind Siliguri", Arial, sans-serif';
      ctx.fillText('সবসময় মশারি টানিয়ে রাখুন', w / 2 + 25, 168);
    }, 1, 1);

    const wardBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(5.8, 1.55),
      new THREE.MeshStandardMaterial({ map: wardBoardTex, roughness: 0.45, side: THREE.FrontSide })
    );
    wardBoard.position.set(0, 3.65, -10.95);
    wardBoard.receiveShadow = true;
    dynamicGroup.add(wardBoard);

    buildDhakaPoster(-12.96, 2.2, -2.7, Math.PI * 0.5, 'dengue', 0.85, 1.06);
    buildDhakaPoster(12.96, 2.2, 2.7, -Math.PI * 0.5, 'dengue', 0.85, 1.06);

    // 6. Six Hospital Metal Beds (x = ±9.5), IV Saline Stands & Semi-Transparent Mosquito Nets (মশারি)
    const bedSteelMat = new THREE.MeshStandardMaterial({ color: 0xd0dce2, roughness: 0.35, metalness: 0.52, side: THREE.FrontSide });
    const sheetWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f7f8, roughness: 0.86, side: THREE.FrontSide });
    const sheetBlueMat = new THREE.MeshStandardMaterial({ color: 0x3b82b6, roughness: 0.84, side: THREE.FrontSide });
    const ivBagMat = new THREE.MeshPhysicalMaterial({
      color: 0xdff6ff,
      roughness: 0.16,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      side: THREE.FrontSide
    });
    const netTex = createWardCanvasTex(128, 128, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(245, 250, 255, 0.34)';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(215, 232, 244, 0.72)';
      ctx.lineWidth = 2;
      for (let i = 0; i <= w; i += 16) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(w, i);
        ctx.stroke();
      }
    }, 6, 4);
    const netFabricMat = new THREE.MeshStandardMaterial({
      color: 0xf6fbff,
      map: netTex,
      roughness: 0.85,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      side: THREE.FrontSide
    });
    const netRollMat = new THREE.MeshStandardMaterial({
      color: 0xf6fbff,
      roughness: 0.82,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      side: THREE.FrontSide
    });

    function buildHospitalBed(x, z, sideSign, netOpenSide = null) {
      // sideSign = -1 for West wall beds (head at -X), +1 for East wall beds (head at +X)
      const bed = new THREE.Group();
      bed.position.set(x, 0, z);
      dynamicGroup.add(bed);
      addContactShadow(bed, 0, 0, 2.75, 1.55, 0.011);

      // Bed frame, legs & head/foot rails (length 2.4m along X, width 1.24m along Z)
      for (const [lx, lz] of [[-1.12, -0.56], [1.12, -0.56], [-1.12, 0.56], [1.12, 0.56]]) {
        addDynCyl(bed, lx, 0.25, lz, 0.032, 0.032, 0.50, bedSteelMat, 8, { surface: false, camBlock: false });
      }
      addDynBox(bed, 0, 0.50, 0, 2.38, 0.08, 1.24, bedSteelMat, { camBlock: true });
      addDynBox(bed, sideSign * 1.18, 0.86, 0, 0.06, 0.72, 1.24, bedSteelMat, { camBlock: true });
      addDynBox(bed, -sideSign * 1.18, 0.72, 0, 0.06, 0.44, 1.24, bedSteelMat, { camBlock: false });
      // Mattress, blue blanket & pillow
      addDynBox(bed, 0, 0.62, 0, 2.26, 0.16, 1.16, sheetWhiteMat, { camBlock: true });
      addDynBox(bed, -sideSign * 0.25, 0.64, 0, 1.62, 0.15, 1.18, sheetBlueMat, { camBlock: true });
      addDynBox(bed, sideSign * 0.82, 0.75, 0, 0.42, 0.13, 0.68, sheetWhiteMat, { camBlock: false });

      // Bedside hospital locker cabinet tucked neatly at head-side
      const cabX = sideSign * 1.72;
      addDynBox(bed, cabX, 0.42, -0.58, 0.56, 0.84, 0.56, deskBaseMat, { camBlock: true });
      // Metal IV saline drip stand beside bed corner + translucent IV bottle
      const ivX = sideSign * 0.95;
      const ivZ = 0.88;
      addDynCyl(bed, ivX, 1.05, ivZ, 0.018, 0.022, 2.1, bedSteelMat, 8, { surface: false, camBlock: false });
      addDynBox(bed, ivX, 0.04, ivZ, 0.36, 0.04, 0.36, bedSteelMat, { surface: false, camBlock: false });
      const ivBottle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.22, 10), ivBagMat);
      ivBottle.position.set(ivX, 1.88, ivZ);
      ivBottle.castShadow = false;
      ivBottle.userData.excludeFromAO = true;
      bed.add(ivBottle);

      obstacleBoxes.push({
        minX: Math.min(x - 1.32, x + cabX - 0.36),
        maxX: Math.max(x + 1.32, x + cabX + 0.36),
        minZ: z - 0.94,
        maxZ: z + 1.08,
        maxY: 2.15
      });

      if (netOpenSide) {
        const halfW = 1.28;
        const halfD = 0.78;
        const topY = 2.38;
        const botY = 0.52;
        const h = topY - botY;
        const midY = (topY + botY) * 0.5;

        // 4 slender vertical poles supporting the মশারি
        for (const [px, pz] of [[-halfW, -halfD], [halfW, -halfD], [-halfW, halfD], [halfW, halfD]]) {
          addDynCyl(bed, px, midY, pz, 0.016, 0.018, h, bedSteelMat, 6, { surface: false, camBlock: false });
        }

        function addCurtainMesh(cx, cy, cz, w, mh, d, mat) {
          const m = new THREE.Mesh(new THREE.BoxGeometry(w, mh, d), mat);
          m.position.set(cx, cy, cz);
          m.castShadow = false;
          m.receiveShadow = false;
          m.userData.excludeFromAO = true;
          bed.add(m);
        }

        // Top canopy net
        addCurtainMesh(0, topY, 0, halfW * 2, 0.024, halfD * 2, netFabricMat);

        // Build 3 closed net walls and 1 clearly tucked-up open entry curtain roll
        const sides = [
          { key: 'west', cx: -halfW, cz: 0, w: 0.024, d: halfD * 2 },
          { key: 'east', cx: halfW, cz: 0, w: 0.024, d: halfD * 2 },
          { key: 'north', cx: 0, cz: -halfD, w: halfW * 2, d: 0.024 },
          { key: 'south', cx: 0, cz: halfD, w: halfW * 2, d: 0.024 }
        ];
        for (const s of sides) {
          if (s.key === netOpenSide) {
            // Rolled/tucked-up top fabric showing obvious passable gap (y = 0.52..2.06 wide open!)
            addCurtainMesh(s.cx, topY - 0.16, s.cz, s.w === 0.024 ? 0.11 : s.w, 0.28, s.d === 0.024 ? 0.11 : s.d, netRollMat);
          } else {
            addCurtainMesh(s.cx, midY, s.cz, s.w, h, s.d, netFabricMat);
          }
        }

        wardMosquitoNets.push({
          minX: x - halfW,
          maxX: x + halfW,
          minZ: z - halfD,
          maxZ: z + halfD,
          minY: botY,
          maxY: topY,
          openSide: netOpenSide
        });
      }
    }

    // 6 Beds arranged neatly along West (-X) and East (+X) rows, leaving >14m open center aisle
    buildHospitalBed(-9.5, -5.8, -1, 'south');
    buildHospitalBed(-9.5, 0.0, -1, null);
    buildHospitalBed(-9.5, 5.8, -1, 'east');
    buildHospitalBed(9.5, -5.8, 1, 'south');
    buildHospitalBed(9.5, 0.0, 1, null);
    buildHospitalBed(9.5, 5.8, 1, 'west');

    // 7. Periodic Ward Aerosol Spray Mist Points (cyan-white soft Gaussian puffs, depthWrite: false, excludeFromAO: true)
    const sprayCount = 56;
    const sprayGeo = new THREE.BufferGeometry();
    sprayGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(sprayCount * 3), 3).setUsage(THREE.DynamicDrawUsage));
    sprayGeo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(sprayCount), 1).setUsage(THREE.DynamicDrawUsage));
    const sprayMat = softSmokeMat.clone();
    sprayMat.uniforms = {
      uMap: { value: softSmokeTex },
      uColor: { value: new THREE.Color(0x9ef0ff) },
      uOpacity: { value: 0.48 },
      uViewportHeight: { value: softSmokeMat.uniforms.uViewportHeight.value }
    };
    wardSprayMist = new THREE.Points(sprayGeo, sprayMat);
    wardSprayMist.castShadow = false;
    wardSprayMist.receiveShadow = false;
    wardSprayMist.frustumCulled = false;
    wardSprayMist.visible = false;
    wardSprayMist.userData.excludeFromAO = true;
    dynamicGroup.add(wardSprayMist);

    for (let i = 0; i < sprayCount; i++) {
      wardSprayData.push({
        ox: (rng() - 0.5) * 5.2,
        oy: 0.4 + rng() * 3.8,
        oz: -8.2 + (i / sprayCount) * 16.4,
        phase: rng() * Math.PI * 2,
        speed: 0.9 + rng() * 0.6
      });
    }
  }

  // LEVEL 05: Ground-Level Dhaka Farmgate Avenue (Ananda Cinema, Bata/Tailors, Red Foot-Overbridge & Metro Station)
  function buildFarmgateMetroArena() {
    // 1. Continuous 260m x 260m Urban Ground Base (y = -0.04) — ZERO horizon drop-off or abyss!
    const urbanGroundBase = addDynBox(dynamicGroup, 0, -0.39, 0, 260.0, 0.7, 260.0, roadMat, {
      cast: false,
      receive: true,
      surface: true,
      camBlock: false
    });
    urbanGroundBase.userData.isGround = true;

    // Wet Monsoon Road Asphalt with clean dark reflections (z: -95 .. +95, zero rooftop parapet walls)
    const wetRoadMat = new THREE.MeshStandardMaterial({
      map: roadPBR.map,
      bumpMap: roadPBR.bumpMap,
      bumpScale: 0.035,
      color: 0x262b30,
      roughness: 0.34,
      metalness: 0.14,
      envMapIntensity: 0.65,
      side: THREE.FrontSide
    });
    const roadAvenue = addDynBox(dynamicGroup, 0, -0.35, 0, 18.6, 0.7, 190.0, wetRoadMat, {
      cast: false,
      receive: true,
      surface: true,
      camBlock: false
    });
    roadAvenue.userData.isGround = true;

    // Extended Ground Base under Footpaths & Commercial Strips (-95 .. +95)
    const groundShoulders = addDynBox(dynamicGroup, 0, -0.38, 0, 96.0, 0.7, 190.0, walkwayMat, {
      cast: false,
      receive: true,
      surface: true,
      camBlock: false
    });
    groundShoulders.userData.isGround = true;

    // Raised West & East Concrete Footpaths (x in [-16.0, -9.2] and [+9.2, +16.0], z: -95 .. +95, top y = 0.18)
    for (const sideSign of [-1, 1]) {
      const fp = addDynBox(dynamicGroup, sideSign * 12.6, 0.09, 0, 6.8, 0.18, 190.0, sidewalkMat, {
        cast: false,
        receive: true,
        surface: true,
        camBlock: false
      });
      fp.userData.isGround = true;
      const curb = addDynBox(dynamicGroup, sideSign * 9.2, 0.11, 0, 0.34, 0.22, 190.0, curbMat, {
        camBlock: false
      });
      curb.userData.isGround = true;
    }

    // White Dashed Lane Stripes along both 2-lane carriageways (x = -4.7 and x = +4.7, z = -91 .. +91)
    const dashCount = 52;
    const dashInst = new THREE.InstancedMesh(trafficBoxGeo, trafficMats.laneMarking, dashCount);
    dashInst.frustumCulled = false;
    let dIdx = 0;
    for (const laneMidX of [-4.7, 4.7]) {
      for (let i = 0; i < 26; i++) {
        dummy.position.set(laneMidX, 0.014, -90 + i * 7.2);
        dummy.scale.set(0.14, 0.025, 2.2);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        dashInst.setMatrixAt(dIdx++, dummy.matrix);
      }
    }
    dashInst.instanceMatrix.needsUpdate = true;
    dashInst.computeBoundingSphere();
    dashInst.userData.isGround = true;
    dynamicGroup.add(dashInst);

    // Crisp White Zebra Crossing at z = +3.6 across all road lanes
    const zebraMat = new THREE.MeshStandardMaterial({ color: 0xe6e8e4, roughness: 0.85, side: THREE.FrontSide });
    const zebraCount = 12;
    const zebraInst = new THREE.InstancedMesh(trafficBoxGeo, zebraMat, zebraCount);
    zebraInst.frustumCulled = false;
    for (let i = 0; i < zebraCount; i++) {
      dummy.position.set(-7.6 + i * 1.38, 0.015, 3.6);
      dummy.scale.set(0.68, 0.025, 2.8);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      zebraInst.setMatrixAt(i, dummy.matrix);
    }
    zebraInst.instanceMatrix.needsUpdate = true;
    zebraInst.computeBoundingSphere();
    zebraInst.userData.isGround = true;
    dynamicGroup.add(zebraInst);

    // Central Road Divider Median + Batched Instanced Railing Posts (-94 .. +94)
    const medianMat = new THREE.MeshStandardMaterial({ color: 0x868a86, roughness: 0.82, side: THREE.FrontSide });
    const dividerRailMat = new THREE.MeshStandardMaterial({ color: 0x165e39, roughness: 0.52, metalness: 0.42, side: THREE.FrontSide });
    const divPostZs = [];
    for (const [zStart, zEnd] of [[-94, -6.2], [-2.0, 1.5], [5.8, 94]]) {
      const len = zEnd - zStart;
      const cz = (zStart + zEnd) * 0.5;
      addDynBox(dynamicGroup, 0, 0.24, cz, 0.72, 0.48, len, medianMat, { cast: false, receive: true, camBlock: true });
      addDynBox(dynamicGroup, 0, 0.96, cz, 0.08, 0.08, len, dividerRailMat, { cast: false, receive: false, surface: false, camBlock: false });
      for (let pz = zStart + 0.8; pz <= zEnd - 0.8; pz += 3.0) {
        divPostZs.push(pz);
      }
      obstacleBoxes.push({ minX: -0.45, maxX: 0.45, minZ: zStart, maxZ: zEnd, maxY: 1.05 });
    }
    const divPostsInst = new THREE.InstancedMesh(trafficCylinderGeo, dividerRailMat, divPostZs.length);
    divPostsInst.frustumCulled = false;
    divPostsInst.castShadow = false;
    divPostsInst.receiveShadow = false;
    for (let i = 0; i < divPostZs.length; i++) {
      dummy.position.set(0, 0.72, divPostZs[i]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.04, 0.56, 0.04);
      dummy.updateMatrix();
      divPostsInst.setMatrixAt(i, dummy.matrix);
    }
    divPostsInst.instanceMatrix.needsUpdate = true;
    divPostsInst.computeBoundingSphere();
    dynamicGroup.add(divPostsInst);

    // 2. Flush Street-Level Commercial Buildings & Farmgate Landmarks (y = 0 behind footpaths)
    const bldgMat = new THREE.MeshStandardMaterial({
      map: facadePBR.map,
      bumpMap: facadePBR.bumpMap,
      roughnessMap: facadePBR.roughnessMap,
      color: 0x9b9284,
      roughness: 0.88,
      side: THREE.FrontSide
    });
    const awGreenMat = new THREE.MeshStandardMaterial({ map: tinPBR.map, color: 0x1e5c3a, roughness: 0.62, side: THREE.FrontSide });
    const awBlueMat = new THREE.MeshStandardMaterial({ map: tinPBR.map, color: 0x1f4978, roughness: 0.62, side: THREE.FrontSide });
    const shopBacklitMat = new THREE.MeshStandardMaterial({
      color: 0xffdfaa,
      emissive: 0xffb85c,
      emissiveIntensity: 0.72,
      roughness: 0.5,
      side: THREE.FrontSide
    });

    // Max 2 hero non-shadow PointLights total on Level 05 for warm shopfront/plaza depth at 60 FPS!
    const heroWestLight = new THREE.PointLight(0xffb454, 22, 28, 1.4);
    heroWestLight.castShadow = false;
    heroWestLight.position.set(-2.5, 4.6, -4.0);
    dynamicGroup.add(heroWestLight);

    const heroEastLight = new THREE.PointLight(0xffaa48, 20, 26, 1.4);
    heroEastLight.castShadow = false;
    heroEastLight.position.set(12.2, 4.4, 1.5);
    dynamicGroup.add(heroEastLight);

    // --- LEFT SIDE (-X, x <= -15.8): Ananda Cinema Hall + Adjacent Tea/Fuchka Stalls ---
    const ananda = new THREE.Group();
    ananda.position.set(-19.4, 0, -3.5);
    dynamicGroup.add(ananda);
    addDynBox(ananda, 0, 4.9, 0, 7.2, 9.8, 12.0, bldgMat, { cast: true, receive: true, camBlock: true });
    addDynBox(ananda, 4.9, 3.85, 0, 3.2, 0.42, 11.4, trafficMats.shopTrim, { cast: false, receive: false, camBlock: true });
    const anandaHeader = new THREE.Mesh(
      new THREE.PlaneGeometry(10.6, 1.55),
      new THREE.MeshBasicMaterial({ map: createFarmgateLandmarkTexture('ananda'), toneMapped: false })
    );
    anandaHeader.position.set(6.52, 4.35, 0);
    anandaHeader.rotation.y = Math.PI * 0.5;
    ananda.add(anandaHeader);
    for (const [pz, pvar] of [[-3.6, 'movie_poster_a'], [0.0, 'movie_poster_b'], [3.6, 'movie_poster_a']]) {
      addDynBox(ananda, 3.68, 2.0, pz, 0.14, 2.35, 1.75, trafficMats.shopTrim, { cast: false, receive: false, surface: false, camBlock: false });
      const pm = new THREE.Mesh(
        new THREE.PlaneGeometry(1.55, 2.1),
        new THREE.MeshBasicMaterial({ map: createFarmgateLandmarkTexture(pvar), toneMapped: false })
      );
      pm.position.set(3.77, 2.0, pz);
      pm.rotation.y = Math.PI * 0.5;
      ananda.add(pm);
    }
    addEmissiveBulb(ananda, 5.2, 3.55, -3.4, 1.25);
    addEmissiveBulb(ananda, 5.2, 3.55, 3.4, 1.25);
    obstacleBoxes.push({ minX: -23.0, maxX: -15.7, minZ: -9.5, maxZ: 2.5, maxY: 9.8 });
    farmgateDryShelters.push({ minX: -16.4, maxX: -12.8, minZ: -9.2, maxZ: 2.2, minY: 0, maxY: 4.0 });

    // Street-level Shops next to Ananda Cinema & Bata/Tailors (zero extra PointLights, emissive shopfronts)
    function buildFootpathShop(x, z, signVariant, facingDir, awningMat, hangingShirts = false) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      dynamicGroup.add(g);
      const nearHero = Math.abs(z) < 15;
      addDynBox(g, 0, 3.1, 0, 6.4, 6.2, 7.2, bldgMat, { cast: nearHero, receive: nearHero, camBlock: true });
      const frontX = facingDir * 3.22;
      addDynBox(g, frontX + facingDir * 1.1, 3.45, 0, 2.8, 0.14, 6.8, awningMat, { cast: false, receive: false, camBlock: true });
      const signMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(6.2, 1.18),
        new THREE.MeshBasicMaterial({ map: createFarmgateLandmarkTexture(signVariant), toneMapped: false })
      );
      signMesh.position.set(frontX + facingDir * 2.52, 3.95, 0);
      signMesh.rotation.y = facingDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      g.add(signMesh);
      addDynBox(g, frontX, 1.6, 0, 0.08, 2.6, 5.4, shopBacklitMat, { cast: false, receive: false, surface: false, camBlock: false });
      addEmissiveBulb(g, frontX + facingDir * 1.35, 3.22, 0, 1.2);
      if (hangingShirts) {
        const shirtCols = [0xc92a34, 0x2a699c, 0xf2c94c, 0xe8e4d8, 0x267550];
        const shirtGeo = new THREE.BoxGeometry(0.04, 0.85, 0.54);
        for (let s = 0; s < 5; s++) {
          const pivot = new THREE.Group();
          pivot.position.set(frontX + facingDir * 1.1, 3.25, -2.0 + s * 1.0);
          g.add(pivot);
          const shirt = new THREE.Mesh(
            shirtGeo,
            new THREE.MeshStandardMaterial({ color: shirtCols[s], roughness: 0.82, side: THREE.FrontSide })
          );
          shirt.position.y = -0.45;
          shirt.castShadow = false;
          shirt.receiveShadow = false;
          pivot.add(shirt);
          clothes.push({ pivot, phase: s * 1.1 + z * 0.2 });
        }
      }
      obstacleBoxes.push({ minX: x - 3.25, maxX: x + 3.25, minZ: z - 3.65, maxZ: z + 3.65, maxY: 6.2 });
      const axMin = facingDir > 0 ? x + 3.1 : x - 5.9;
      const axMax = facingDir > 0 ? x + 5.9 : x - 3.1;
      farmgateDryShelters.push({ minX: axMin, maxX: axMax, minZ: z - 3.4, maxZ: z + 3.4, minY: 0, maxY: 3.6 });
    }

    buildFootpathShop(-19.0, -16.2, 'tea_stall', 1, awGreenMat, false);
    buildFootpathShop(-19.0, 9.8, 'tea_stall', 1, awBlueMat, false);

    // --- RIGHT SIDE (+X, x >= +15.8): Bata Bazar, Tailors & Fabrics, Hanging Shirts & Fuchka Cart ---
    buildFootpathShop(19.0, -3.5, 'bata', -1, awGreenMat, false);
    buildFootpathShop(19.0, -12.8, 'tailors', -1, awBlueMat, true);
    buildFootpathShop(19.0, 9.8, 'tea_stall', -1, awGreenMat, false);

    // Realistic Fuchka / Chotpoti Wooden Cart on Right Footpath Edge (11.6, +6.5)
    const cart = new THREE.Group();
    cart.position.set(11.6, 0.18, 6.5);
    cart.rotation.y = -Math.PI * 0.5;
    dynamicGroup.add(cart);
    addContactShadow(cart, 0, 0, 4.4, 2.8, 0.014);
    const woodTrimMat = new THREE.MeshStandardMaterial({ color: 0x4b2f1c, roughness: 0.78, side: THREE.FrontSide });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xd4dcdf, roughness: 0.22, metalness: 0.85, side: THREE.FrontSide });
    addDynBox(cart, 0, 0.72, 0, 3.2, 0.86, 1.48, new THREE.MeshStandardMaterial({ map: createFuchkaCartTexture('side'), roughness: 0.55, side: THREE.FrontSide }), { cast: true, receive: true });
    addDynBox(cart, 0, 1.18, 0, 3.35, 0.08, 1.6, woodTrimMat, { cast: false, receive: false, camBlock: false });
    addDynBox(cart, 0, 2.26, 0.72, 3.2, 0.46, 0.08, new THREE.MeshStandardMaterial({ map: createFuchkaCartTexture('banner'), roughness: 0.48, side: THREE.FrontSide }), { cast: false, receive: false });
    addDynBox(cart, 0, 2.72, 0, 3.55, 0.10, 2.1, tinMat, { cast: false, receive: false });
    const cartWheelGeo = new THREE.TorusGeometry(0.38, 0.045, 8, 18);
    for (const sx of [-1.5, 1.5]) {
      for (const sz of [-0.66, 0.66]) {
        addDynBox(cart, sx, 1.72, sz, 0.08, 1.7, 0.08, woodTrimMat, { cast: false, receive: false, surface: false });
      }
      const wheel = new THREE.Mesh(cartWheelGeo, tireMat);
      wheel.rotation.y = Math.PI / 2;
      wheel.position.set(sx * 0.65, 0.36, 0);
      wheel.castShadow = false;
      cart.add(wheel);
    }
    addEmissiveBulb(cart, 0, 2.42, 0, 1.25);
    addDynCyl(cart, 0.45, 1.38, 0.15, 0.28, 0.28, 0.4, steelMat, 14, { cast: false, receive: false });
    addSteamEmitter(cart, 0.45, 1.64, 0.15);
    obstacleBoxes.push({ minX: 10.6, maxX: 12.6, minZ: 4.8, maxZ: 8.2, maxY: 3.1 });
    farmgateDryShelters.push({ minX: 10.4, maxX: 12.8, minZ: 4.6, maxZ: 8.4, minY: 0, maxY: 3.0 });

    // Extended Avenue Commercial Skyline fading into haze (y = 0, shadows off, windows InstancedMesh!)
    const extWinDark = new THREE.MeshStandardMaterial({ color: 0x121b22, roughness: 0.16, metalness: 0.78, side: THREE.FrontSide });
    const darkWinTransforms = [];
    const litWinTransforms = [];
    for (const sideSign of [-1, 1]) {
      for (const bz of [-28, -44, -62, -80, 26, 42, 58, 76]) {
        const h = 9.0 + (Math.abs(bz) % 7);
        const bx = sideSign * 20.0;
        addDynBox(dynamicGroup, bx, h * 0.5, bz, 7.6, h, 11.8, bldgMat, { cast: false, receive: false, surface: false, camBlock: true });
        for (let wy = 4.2; wy < h - 1.2; wy += 3.0) {
          for (const wz of [-3.2, 0, 3.2]) {
            const lit = (Math.abs(bz + wy * 3 + wz) % 3) === 1;
            const winRot = sideSign > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
            (lit ? litWinTransforms : darkWinTransforms).push({ x: bx - sideSign * 3.84, y: wy, z: bz + wz, rotY: winRot });
          }
        }
      }
      for (const bz of [-60, -24, 12, 48]) {
        const oh = 13.0 + (Math.abs(bz) % 6);
        addDynBox(dynamicGroup, sideSign * 40.0, oh * 0.5, bz, 12.0, oh, 22.0, bldgMat, { cast: false, receive: false, surface: false, camBlock: false });
      }
    }
    const extWinPlane = new THREE.PlaneGeometry(1.4, 1.35);
    for (const [list, mat] of [[darkWinTransforms, extWinDark], [litWinTransforms, curtainMat]]) {
      if (!list.length) continue;
      const wInst = new THREE.InstancedMesh(extWinPlane, mat, list.length);
      wInst.frustumCulled = false;
      wInst.castShadow = false;
      wInst.receiveShadow = false;
      for (let i = 0; i < list.length; i++) {
        dummy.position.set(list[i].x, list[i].y, list[i].z);
        dummy.rotation.set(0, list[i].rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        wInst.setMatrixAt(i, dummy.matrix);
      }
      wInst.instanceMatrix.needsUpdate = true;
      wInst.computeBoundingSphere();
      dynamicGroup.add(wInst);
    }

    // 3. Farmgate Iconic Red Foot-Overbridge ("লাল ফুটওভার ব্রিজ") at z = -11.5 (Clearance y = 5.2m)
    const redBridgeMat = new THREE.MeshStandardMaterial({ color: 0xc41e24, roughness: 0.46, metalness: 0.38, side: THREE.FrontSide });
    const bridgeDeckMat = new THREE.MeshStandardMaterial({ color: 0x52575c, roughness: 0.84, side: THREE.FrontSide });
    const bridge = new THREE.Group();
    bridge.position.set(0, 0, -11.5);
    dynamicGroup.add(bridge);

    for (const px of [-12.6, 12.6]) {
      addDynCyl(bridge, px, 2.6, -1.6, 0.24, 0.28, 5.2, redBridgeMat, 10, { cast: false, receive: false, camBlock: true });
      addDynCyl(bridge, px, 2.6, 1.6, 0.24, 0.28, 5.2, redBridgeMat, 10, { cast: false, receive: false, camBlock: true });
      obstacleBoxes.push({ minX: px - 0.9, maxX: px + 0.9, minZ: -14.8, maxZ: -9.5, maxY: 5.4 });
    }
    addDynBox(bridge, 0, 5.42, 0, 27.6, 0.44, 3.8, bridgeDeckMat, { cast: false, receive: false, camBlock: true });
    addDynBox(bridge, 0, 5.24, -1.85, 27.6, 0.16, 0.22, redBridgeMat, { cast: false, receive: false, surface: false, camBlock: false });
    addDynBox(bridge, 0, 5.24, 1.85, 27.6, 0.16, 0.22, redBridgeMat, { cast: false, receive: false, surface: false, camBlock: false });

    // Batched InstancedMesh for Foot-Overbridge Truss Struts
    const trussCoords = [];
    for (const tz of [-1.8, 1.8]) {
      addDynBox(bridge, 0, 7.25, tz, 27.6, 0.18, 0.16, redBridgeMat, { cast: false, receive: false, surface: false, camBlock: false });
      for (let tx = -12.8; tx <= 12.8; tx += 3.2) {
        trussCoords.push({ x: tx, y: 6.42, z: tz });
      }
    }
    const trussInst = new THREE.InstancedMesh(trafficBoxGeo, redBridgeMat, trussCoords.length);
    trussInst.frustumCulled = false;
    trussInst.castShadow = false;
    trussInst.receiveShadow = false;
    for (let i = 0; i < trussCoords.length; i++) {
      dummy.position.set(trussCoords[i].x, trussCoords[i].y, trussCoords[i].z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.14, 1.75, 0.14);
      dummy.updateMatrix();
      trussInst.setMatrixAt(i, dummy.matrix);
    }
    trussInst.instanceMatrix.needsUpdate = true;
    trussInst.computeBoundingSphere();
    bridge.add(trussInst);

    for (const [ry, rzOff, rotX] of [[7.82, -1.25, 0.35], [8.14, 0, 0], [7.82, 1.25, -0.35]]) {
      const roofPanel = addDynBox(bridge, 0, ry, rzOff, 28.0, 0.12, 1.65, redBridgeMat, { cast: false, receive: false, camBlock: true });
      roofPanel.rotation.x = rotX;
    }
    for (const sx of [-12.6, 12.6]) {
      const stair = addDynBox(bridge, sx, 2.75, -3.5, 2.0, 0.32, 6.8, bridgeDeckMat, { cast: false, receive: false, camBlock: true });
      stair.rotation.x = 0.72;
    }

    // Batched InstancedMesh for Hanging Bridge Banners
    const bannerTex = createFarmgateLandmarkTexture('bridge_banner');
    const bannerMat = new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.55, side: THREE.FrontSide });
    const bannerInst = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.15, 1.58), bannerMat, 8);
    bannerInst.frustumCulled = false;
    bannerInst.castShadow = false;
    bannerInst.receiveShadow = false;
    let bIdx = 0;
    for (const bx of [-8.8, -3.0, 3.0, 8.8]) {
      dummy.position.set(bx, 6.18, 1.94);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bannerInst.setMatrixAt(bIdx++, dummy.matrix);
      dummy.position.set(bx, 6.18, -1.94);
      dummy.rotation.set(0, Math.PI, 0);
      dummy.updateMatrix();
      bannerInst.setMatrixAt(bIdx++, dummy.matrix);
    }
    bannerInst.instanceMatrix.needsUpdate = true;
    bannerInst.computeBoundingSphere();
    bridge.add(bannerInst);

    addEmissiveBulb(bridge, -4.5, 5.05, 0, 1.25);
    addEmissiveBulb(bridge, 4.5, 5.05, 0, 1.25);
    farmgateDryShelters.push({ minX: -13.6, maxX: 13.6, minZ: -13.6, maxZ: -9.4, minY: 0, maxY: 5.2 });

    // 4. Elevated Farmgate Metro Rail Station & Viaduct (y >= 8.4m, zero castShadow)
    const viaductMat = new THREE.MeshStandardMaterial({ map: concretePBR.map, color: 0x999286, roughness: 0.75, side: THREE.FrontSide });
    const metroGreenRoofMat = new THREE.MeshStandardMaterial({ color: 0x116b3b, roughness: 0.48, metalness: 0.25, side: THREE.FrontSide });
    for (const px of [-16.5, 0, 16.5]) {
      addDynCyl(dynamicGroup, px, 4.2, -26.0, 0.76, 0.82, 8.4, viaductMat, 12, { cast: false, receive: false, camBlock: true });
      addDynCyl(dynamicGroup, px, 8.45, -26.0, 1.72, 0.78, 1.1, viaductMat, 12, { cast: false, receive: false, camBlock: true });
      obstacleCircles.push({ x: px, z: -26.0, radius: 0.95, maxY: 9.0 });
    }
    addDynBox(dynamicGroup, 0, 9.0, -26.0, 190, 1.1, 3.8, viaductMat, { cast: false, receive: false, camBlock: true });
    addDynBox(dynamicGroup, 0, 9.75, -24.1, 190, 0.48, 0.22, viaductMat, { cast: false, receive: false, camBlock: false });

    const stationGroup = new THREE.Group();
    stationGroup.position.set(0, 0, -26.0);
    dynamicGroup.add(stationGroup);
    addDynBox(
      stationGroup,
      0,
      10.65,
      2.15,
      12.8,
      1.15,
      0.28,
      new THREE.MeshBasicMaterial({ map: createFarmgateSignTexture('station'), toneMapped: false, side: THREE.FrontSide }),
      { cast: false, receive: false, surface: false }
    );
    for (const [ry, rzOff, rotX] of [[13.3, -1.65, 0.34], [13.75, 0, 0], [13.3, 1.65, -0.34]]) {
      const canopyArch = addDynBox(stationGroup, 0, ry, rzOff, 32, 0.18, 2.2, metroGreenRoofMat, { cast: false, receive: false, camBlock: true });
      canopyArch.rotation.x = rotX;
    }
    // Batched InstancedMesh for Metro Canopy Roof Ribs
    const roofRibMat = new THREE.MeshStandardMaterial({ color: 0xc8d2cb, roughness: 0.5, metalness: 0.35, side: THREE.FrontSide });
    const metroRibInst = new THREE.InstancedMesh(trafficBoxGeo, roofRibMat, 16);
    metroRibInst.frustumCulled = false;
    metroRibInst.castShadow = false;
    metroRibInst.receiveShadow = false;
    let mRibIdx = 0;
    for (let rx = -14; rx <= 14; rx += 4) {
      for (const rz of [-1.9, 1.9]) {
        dummy.position.set(rx, 11.4, rz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.24, 3.4, 0.24);
        dummy.updateMatrix();
        metroRibInst.setMatrixAt(mRibIdx++, dummy.matrix);
      }
    }
    metroRibInst.instanceMatrix.needsUpdate = true;
    metroRibInst.computeBoundingSphere();
    stationGroup.add(metroRibInst);
    addEmissiveBulb(stationGroup, -6, 12.2, 1.5, 1.3);
    addEmissiveBulb(stationGroup, 6, 12.2, 1.5, 1.3);
    farmgateDryShelters.push({ minX: -16.5, maxX: 16.5, minZ: -28.4, maxZ: -23.6, minY: 0, maxY: 13.4 });

    // Animated Green-White-Red Dhaka Metro Train on Elevated Viaduct (y = 9.75m, zero shadows)
    metroTrainGroup = new THREE.Group();
    metroTrainGroup.position.set(-20, 9.75, -26.0);
    dynamicGroup.add(metroTrainGroup);
    const metroGreen = new THREE.MeshStandardMaterial({ color: 0x0e6e3c, roughness: 0.35, metalness: 0.25, side: THREE.FrontSide });
    const metroWhite = new THREE.MeshStandardMaterial({ color: 0xe6eae7, roughness: 0.32, metalness: 0.2, side: THREE.FrontSide });
    const metroDoor = new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.45, side: THREE.FrontSide });
    const trainGlass = new THREE.MeshStandardMaterial({ color: 0x526d70, roughness: 0.2, metalness: 0.42, side: THREE.FrontSide });

    for (let c = 0; c < 4; c++) {
      const car = new THREE.Group();
      car.position.x = c * -7.4;
      metroTrainGroup.add(car);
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
        const nose = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.85, 2.16), metroGreen);
        nose.position.set(3.65, 0.88, 0);
        nose.rotation.z = -0.22;
        car.add(nose);
        for (const hz of [-0.58, 0.58]) {
          const hl = new THREE.Mesh(
            new THREE.SphereGeometry(0.16, 8, 6),
            new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 3.2, 2.2) })
          );
          hl.position.set(4.15, 0.48, hz);
          car.add(hl);
        }
      }
    }

    // 5. Batched Electric Poles, Batched Streetlamps & Single Merged Overhead LineSegments
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x6f6e6a, roughness: 0.88, side: THREE.FrontSide });
    const cableLineMat = new THREE.LineBasicMaterial({ color: 0x101316 });
    const zPoles = [-28, -14, 0, 14, 28];
    const ePoleCount = zPoles.length * 2;
    const ePoleInst = new THREE.InstancedMesh(trafficCylinderGeo, poleMat, ePoleCount);
    const eArmInst = new THREE.InstancedMesh(trafficBoxGeo, trafficMats.shopTrim, ePoleCount);
    ePoleInst.frustumCulled = false;
    eArmInst.frustumCulled = false;
    ePoleInst.castShadow = false;
    eArmInst.castShadow = false;
    let epIdx = 0;
    const mergedCablePoints = [];

    for (const px of [-9.7, 9.7]) {
      for (const pz of zPoles) {
        dummy.position.set(px, 3.6, pz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.17, 7.2, 0.17);
        dummy.updateMatrix();
        ePoleInst.setMatrixAt(epIdx, dummy.matrix);
        dummy.position.set(px, 6.75, pz);
        dummy.scale.set(1.35, 0.12, 0.12);
        dummy.updateMatrix();
        eArmInst.setMatrixAt(epIdx++, dummy.matrix);
      }
      for (let i = 0; i < zPoles.length - 1; i++) {
        const zA = zPoles[i];
        const zB = zPoles[i + 1];
        const zMid = (zA + zB) * 0.5;
        for (const [xOff, yTop, sag] of [[-0.45, 6.82, 0.65], [0, 6.82, 0.82], [0.45, 6.82, 0.70], [0.12, 4.9, 0.95]]) {
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(px + xOff, yTop, zA),
            new THREE.Vector3(px + xOff, yTop - sag, zMid),
            new THREE.Vector3(px + xOff, yTop, zB)
          ]);
          const pts = curve.getPoints(10);
          for (let s = 0; s < pts.length - 1; s++) {
            mergedCablePoints.push(pts[s], pts[s + 1]);
          }
        }
      }
    }
    ePoleInst.instanceMatrix.needsUpdate = true;
    eArmInst.instanceMatrix.needsUpdate = true;
    ePoleInst.computeBoundingSphere();
    eArmInst.computeBoundingSphere();
    dynamicGroup.add(ePoleInst, eArmInst);
    dynamicGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(mergedCablePoints), cableLineMat));

    // Batched Streetlamp Poles, Arms & Emissive Bulbs (ZERO PointLights)
    const lampCoords = [];
    for (const lz of [-20, -2, 14]) {
      lampCoords.push([-9.6, lz], [9.6, lz]);
    }
    const lPoleInst = new THREE.InstancedMesh(trafficCylinderGeo, trafficMats.shopTrim, lampCoords.length);
    const lArmInst = new THREE.InstancedMesh(trafficBoxGeo, trafficMats.shopTrim, lampCoords.length);
    const lBulbInst = new THREE.InstancedMesh(sharedEmissiveBulbGeo, sharedEmissiveBulbMat, lampCoords.length);
    for (const im of [lPoleInst, lArmInst, lBulbInst]) {
      im.frustumCulled = false;
      im.castShadow = false;
      im.receiveShadow = false;
    }
    for (let i = 0; i < lampCoords.length; i++) {
      const [lx, lz] = lampCoords[i];
      dummy.position.set(lx, 3.75, lz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.095, 7.5, 0.095);
      dummy.updateMatrix();
      lPoleInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(lx + 0.58, 7.25, lz);
      dummy.scale.set(1.18, 0.07, 0.07);
      dummy.updateMatrix();
      lArmInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(lx + 1.08, 7.18, lz);
      dummy.scale.setScalar(1.45);
      dummy.updateMatrix();
      lBulbInst.setMatrixAt(i, dummy.matrix);
    }
    lPoleInst.instanceMatrix.needsUpdate = true;
    lArmInst.instanceMatrix.needsUpdate = true;
    lBulbInst.instanceMatrix.needsUpdate = true;
    lPoleInst.computeBoundingSphere();
    lArmInst.computeBoundingSphere();
    lBulbInst.computeBoundingSphere();
    dynamicGroup.add(lPoleInst, lArmInst, lBulbInst);

    buildCoconutPalm(dynamicGroup, -14.8, -21.5, 9.0, 0.12);
    buildCoconutPalm(dynamicGroup, 14.8, 17.5, 9.2, -0.10);
    buildHighwayAreaSign('ফার্মগেট • আনন্দ সিনেমা', 'FARMGATE • ANANDA CINEMA', -12.6, -18.8, 0);
    buildDhakaPoster(-15.75, 2.1, 3.6, Math.PI * 0.5, 'dengue', 0.82, 1.02);
    buildDhakaPoster(15.75, 2.1, 3.4, -Math.PI * 0.5, 'patri', 0.82, 1.02);

    // 6. Capped Falling Instanced Monsoon Rain (180 drops, depthWrite: false, castShadow: false, excludeFromAO: true)
    const rCount = 180;
    rainInstanced = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.013, 0.72, 0.013),
      new THREE.MeshBasicMaterial({ color: 0xbfd9e8, transparent: true, opacity: 0.34, depthWrite: false }),
      rCount
    );
    rainInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    rainInstanced.frustumCulled = false;
    rainInstanced.castShadow = false;
    rainInstanced.receiveShadow = false;
    rainInstanced.userData.excludeFromAO = true;
    dynamicGroup.add(rainInstanced);
    for (let i = 0; i < rCount; i++) {
      const drop = { x: (rng() - 0.5) * 62, y: rng() * 18, z: (rng() - 0.5) * 62, speed: 15 + rng() * 6 };
      rainDrops.push(drop);
      dummy.position.set(drop.x, drop.y, drop.z);
      dummy.rotation.set(0, 0, -0.14);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      rainInstanced.setMatrixAt(i, dummy.matrix);
    }
    rainInstanced.instanceMatrix.needsUpdate = true;
    rainInstanced.computeBoundingSphere();
  }

  function loadLevel(levelConfig, renderer) {
    cleanupDynamicLevel();
    activeBounds = { ...levelConfig.bounds };
    activeTheme = levelConfig.theme;

    const sky = levelConfig.sky;
    daytimeActive = Boolean(sky.daytime);
    skyMat.uniforms.uHorizonColor.value.setHex(sky.horizon);
    skyMat.uniforms.uMidColor.value.setHex(sky.mid);
    skyMat.uniforms.uZenithColor.value.setHex(sky.zenith);
    skyMat.uniforms.uGroundHaze.value.setHex(sky.groundHaze);
    skyMat.uniforms.uSunDir.value.set(...sky.sunDir).normalize();
    skyMat.uniforms.uShowSun.value = sky.showSun ? 1.0 : 0.0;

    scene.fog.color.setHex(sky.fogColor);
    scene.fog.density = sky.fogDensity;
    curtainMat.emissiveIntensity = sky.daytime ? 0.06 : Math.min(0.52, (sky.windowIntensity || 1.4) * 0.18);

    sunLight.color.setHex(sky.sunColor);
    sunLight.intensity = sky.sunIntensity;
    sunLight.position.set(...sky.sunDir).normalize().multiplyScalar(42);

    hemiLight.color.setHex(sky.hemiSky);
    hemiLight.groundColor.setHex(sky.hemiGround);
    hemiLight.intensity = sky.hemiIntensity;

    duskFill.color.setHex(sky.fillColor);
    duskFill.intensity = sky.fillIntensity;
    if (renderer) renderer.toneMappingExposure = Math.min(sky.daytime ? 1.02 : 1.1, sky.exposure ?? 0.96);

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
    skylineGroup.visible = levelConfig.theme !== 'tong_adda' && levelConfig.theme !== 'farmgate_metro';
    shadowTree.visible = !levelConfig.bounds?.isIndoor && levelConfig.theme !== 'tong_adda' && levelConfig.theme !== 'farmgate_metro';

    if (levelConfig.godRays) {
      buildVolumetricGodRays(sky.sunDir);
    }

    if (levelConfig.theme === 'rooftop_dusk') {
      buildRooftopArena();
    } else if (levelConfig.theme === 'mess_room') {
      messBaseSkySpec = { ...sky };
      messPowerOut = false;
      messPowerCycleTimer = 0;
      messPowerPhaseDuration = 22 + rng() * 4;
      messFlickerTimer = 0;
      messFanSpeedRatio = 1.0;
      messLightBlend = 1.0;
      messPendingPowerEvent = null;
      buildMessRoomArena();
    } else if (levelConfig.theme === 'fuchka_street') {
      buildFuchkaStreetArena();
    } else if (levelConfig.theme === 'dhanmondi_lake') {
      windGustTimer = 16 + rng() * 6;
      windGustActive = 0;
      lakeGustNextDuration = 6.0;
      buildDhanmondiLakeArena();
    } else if (levelConfig.theme === 'tong_adda') {
      buildTongAddaArena();
    } else if (levelConfig.theme === 'hospital_ward') {
      wardSprayTimer = 18 + rng() * 6;
      wardSprayActive = 0;
      wardSpraySide = -1;
      wardPendingSprayEvent = null;
      buildHospitalWardArena();
    } else if (levelConfig.theme === 'loadshedding_park') {
      buildLoadSheddingParkArena();
    } else if (levelConfig.theme === 'biriyani_goli') {
      buildBiriyaniGoliArena();
    } else if (levelConfig.theme === 'farmgate_metro') {
      buildFarmgateMetroArena();
    }
    buildTrafficForTheme(levelConfig.theme);

    const potLayouts =
      levelConfig.theme === 'mess_room'
        ? MESS_POT_LAYOUTS
        : levelConfig.theme === 'dhanmondi_lake'
          ? LAKE_POT_LAYOUTS
          : levelConfig.theme === 'tong_adda'
            ? TONG_POT_LAYOUTS
          : levelConfig.theme === 'hospital_ward'
            ? WARD_POT_LAYOUTS
            : levelConfig.theme === 'farmgate_metro'
              ? FARMGATE_POT_LAYOUTS
              : levelConfig.theme === 'biriyani_goli'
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
    const coilLayouts =
      levelConfig.theme === 'mess_room'
        ? MESS_COIL_LAYOUTS
        : levelConfig.theme === 'dhanmondi_lake'
          ? LAKE_COIL_LAYOUTS
          : levelConfig.theme === 'tong_adda'
            ? TONG_COIL_LAYOUTS
          : levelConfig.theme === 'hospital_ward'
            ? WARD_COIL_LAYOUTS
            : levelConfig.theme === 'farmgate_metro'
              ? FARMGATE_COIL_LAYOUTS
              : OUTDOOR_COIL_LAYOUTS;
    const coilCount = Math.min(coilLayouts.length, currentCoilCfg.count);
    for (let i = 0; i < coilCount; i++) {
      spawnCoilAt(i, currentCoilCfg, coilLayouts);
    }
    rebuildSmokeInstancedMesh();
  }

  function getGroundHeight(x, z) {
    if (activeTheme === 'fuchka_street') {
      return z >= -15.1 && z <= -8.5 ? 0.18 : 0;
    }
    if (activeTheme === 'dhanmondi_lake') {
      if (x >= -8.6 && x <= 3.6 && z >= -7.1 && z < -4.4) {
        if (z >= -5.2) return 0.07;
        if (z >= -6.0) return -0.06;
        return -0.19;
      }
      if (z >= -4.4 && z <= 3.2) return 0.18;
      return 0;
    }
    if (activeTheme === 'loadshedding_park') {
      if ((z >= -1.9 && z <= 2.9 && x >= -26 && x <= 26) || (x >= -7.8 && x <= -3.2 && z >= -15.2 && z <= 0.8)) {
        return 0.17;
      }
      return 0;
    }
    if (activeTheme === 'biriyani_goli') {
      return z >= -15.0 && z <= -8.0 ? 0.18 : 0;
    }
    if (activeTheme === 'farmgate_metro') {
      return (x <= -9.2 && x >= -16.0) || (x >= 9.2 && x <= 16.0) ? 0.18 : 0;
    }
    return 0;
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
    finaleSwarmMesh.userData.excludeFromAO = true;
    dynamicGroup.add(finaleSwarmMesh);

    finaleSwarmData = [];
    dummy.position.set(0, -100, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(0.001);
    dummy.updateMatrix();
    for (let i = 0; i < swarmCount; i++) {
      finaleSwarmMesh.setMatrixAt(i, dummy.matrix);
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
    finaleSwarmMesh.instanceMatrix.needsUpdate = true;
    finaleSwarmMesh.computeBoundingSphere();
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

  function getCeilingFanHazard(pos) {
    if (activeTheme !== 'mess_room' || messFanSpeedRatio <= 0.45) return false;
    for (const fan of messCeilingFans) {
      const horiz = Math.hypot(pos.x - fan.x, pos.z - fan.z);
      if (horiz < 1.35 && Math.abs(pos.y - fan.y) < 0.28) {
        return true;
      }
    }
    return false;
  }

  function getCeilingFanDownwash(pos, outVec) {
    outVec.set(0, 0, 0);
    if (activeTheme !== 'mess_room' || messFanSpeedRatio <= 0.12 || pos.y >= 6.0) return false;
    let activePush = false;
    for (const fan of messCeilingFans) {
      const dx = pos.x - fan.x;
      const dz = pos.z - fan.z;
      const horiz = Math.hypot(dx, dz);
      if (horiz < 2.6) {
        const radial = 1 - horiz / 2.6;
        const heightFrac = THREE.MathUtils.clamp(pos.y / 5.6, 0, 1);
        const floorSafe = THREE.MathUtils.clamp((pos.y - 0.48) / 0.55, 0, 1);
        const invH = horiz > 0.05 ? 1 / horiz : 0;
        const outMag = 1.9 * radial * messFanSpeedRatio;
        const swirlMag = 1.15 * radial * messFanSpeedRatio;
        outVec.x += horiz > 0.05 ? dx * invH * outMag - dz * invH * swirlMag : 0.75;
        outVec.y += -3.6 * radial * (0.45 + 0.55 * heightFrac) * floorSafe * messFanSpeedRatio;
        outVec.z += horiz > 0.05 ? dz * invH * outMag + dx * invH * swirlMag : 0.55;
        activePush = true;
      }
    }
    return activePush;
  }

  function consumePowerEvent() {
    const evt = messPendingPowerEvent;
    messPendingPowerEvent = null;
    return evt;
  }

  function isShelteredFromLakeBreeze(pos) {
    if (activeTheme !== 'dhanmondi_lake' || !pos) return false;
    for (const s of lakeWindShelters) {
      if (
        pos.y <= s.maxY &&
        Math.abs(pos.x - s.x) <= s.halfW &&
        pos.z >= s.z - s.frontMargin &&
        pos.z <= s.z + s.leewardDepth
      ) {
        return true;
      }
    }
    return false;
  }

  function checkLakeSurfaceGuard(pos, vel) {
    if (activeTheme !== 'dhanmondi_lake' || pos.y >= 0.45 || pos.z >= -6.55) return false;
    const onGhat = pos.x >= -8.6 && pos.x <= 3.6 && pos.z >= -7.3;
    const inMooredBoat = Math.hypot(pos.x - 1.6, pos.z - (-7.7)) < 2.25;
    if (onGhat || inMooredBoat) return false;

    pos.y = 0.48;
    if (vel) vel.y = Math.max(vel.y, 2.4);
    return true;
  }

  function clampHumanWalkable(pos) {
    if (activeTheme === 'hospital_ward') {
      pos.x = THREE.MathUtils.clamp(pos.x, -7.2, 7.2);
      pos.z = THREE.MathUtils.clamp(pos.z, -7.6, 9.6);
      return;
    }
    if (activeTheme !== 'dhanmondi_lake') return;
    const onGhatTop = pos.x >= -7.8 && pos.x <= 2.8;
    const minLakeZ = onGhatTop ? -5.05 : -4.15;
    if (pos.z < minLakeZ) pos.z = minLakeZ;
  }

  function isInsideMosquitoNet(pos) {
    if (activeTheme !== 'hospital_ward' || !pos) return false;
    for (const n of wardMosquitoNets) {
      if (
        pos.x >= n.minX + 0.1 &&
        pos.x <= n.maxX - 0.1 &&
        pos.z >= n.minZ + 0.1 &&
        pos.z <= n.maxZ - 0.1 &&
        pos.y >= n.minY &&
        pos.y <= n.maxY - 0.08
      ) {
        return true;
      }
    }
    return false;
  }

  function resolveMosquitoNetCollision(pos, vel) {
    if (activeTheme !== 'hospital_ward' || !pos) return false;
    let deflected = false;
    const pad = 0.15;

    for (const n of wardMosquitoNets) {
      const withinX = pos.x >= n.minX - pad && pos.x <= n.maxX + pad;
      const withinZ = pos.z >= n.minZ - pad && pos.z <= n.maxZ + pad;
      if (!withinX || !withinZ || pos.y < n.minY - 0.12 || pos.y > n.maxY + pad) continue;

      // Top canopy deflection
      if (pos.y >= n.maxY - 0.14) {
        pos.y = n.maxY + 0.17;
        if (vel && vel.y < 0) vel.y = Math.max(1.8, -vel.y * 0.55);
        deflected = true;
        continue;
      }

      // Check the 3 closed side curtain walls (leaving openSide passable)
      const wallHits = [
        { side: 'west', dist: Math.abs(pos.x - n.minX), nx: -1, nz: 0, edge: n.minX },
        { side: 'east', dist: Math.abs(pos.x - n.maxX), nx: 1, nz: 0, edge: n.maxX },
        { side: 'north', dist: Math.abs(pos.z - n.minZ), nx: 0, nz: -1, edge: n.minZ },
        { side: 'south', dist: Math.abs(pos.z - n.maxZ), nx: 0, nz: 1, edge: n.maxZ }
      ];

      for (const w of wallHits) {
        if (w.side === n.openSide) continue;
        if (w.dist < pad) {
          if (w.nx !== 0) {
            const signOut = pos.x >= w.edge ? 1 : -1;
            pos.x = w.edge + signOut * 0.18;
            if (vel) vel.x = signOut * Math.max(2.2, Math.abs(vel.x) * 0.55);
          } else {
            const signOut = pos.z >= w.edge ? 1 : -1;
            pos.z = w.edge + signOut * 0.18;
            if (vel) vel.z = signOut * Math.max(2.2, Math.abs(vel.z) * 0.55);
          }
          deflected = true;
          break;
        }
      }
    }
    return deflected;
  }

  function consumeSprayEvent() {
    const evt = wardPendingSprayEvent;
    wardPendingSprayEvent = null;
    return evt;
  }

  function getWardSprayExposure(pos) {
    if (activeTheme !== 'hospital_ward' || wardSprayActive <= 0 || !pos || pos.y > 4.8) return 0;
    const centerX = wardSpraySide * 8.35;
    const dx = Math.abs(pos.x - centerX);
    const dz = Math.abs(pos.z);
    if (dx <= 3.15 && dz <= 8.8) {
      const fadeX = 1 - Math.max(0, (dx - 1.6) / 1.55);
      return THREE.MathUtils.clamp(fadeX, 0.25, 1.0);
    }
    return 0;
  }

  function isUnderDryShelter(pos) {
    if (activeTheme !== 'farmgate_metro' || !pos) return false;
    for (const s of farmgateDryShelters) {
      if (
        pos.x >= s.minX && pos.x <= s.maxX &&
        pos.z >= s.minZ && pos.z <= s.maxZ &&
        pos.y >= (s.minY ?? 0) && pos.y <= s.maxY
      ) {
        return true;
      }
    }
    return false;
  }

  function getKettleSteamUpdraft(pos, vel, dt = 0.016) {
    if (activeTheme !== 'tong_adda' || !tongKettleActive || !pos) return false;
    const dx = pos.x - tongKettlePos.x;
    const dz = pos.z - tongKettlePos.z;
    const horizDist = Math.hypot(dx, dz);
    if (horizDist > 1.1 || pos.y < 0.85 || pos.y > 3.1) return false;

    if (vel) {
      const strength = 1.0 - horizDist / 1.1;
      vel.y = Math.min(4.6, Math.max(vel.y, 1.9) + (3.2 + strength * 4.5) * dt);
      const len = Math.max(0.05, horizDist);
      vel.x += (dx / len) * (2.6 + strength * 3.8) * dt;
      vel.z += (dz / len) * (2.6 + strength * 3.8) * dt;
    }
    return true;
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

    for (const v of trafficVehicles) {
      const hw = v.root.userData.halfW;
      const hd = v.root.userData.halfD;
      const maxY = v.root.userData.maxY;
      if (!hw || !hd || pos.y >= maxY || pos.y < v.roadY - 0.5) continue;
      const minX = v.root.position.x - hw;
      const maxX = v.root.position.x + hw;
      const minZ = v.root.position.z - hd;
      const maxZ = v.root.position.z + hd;
      const cx = THREE.MathUtils.clamp(pos.x, minX, maxX);
      const cz = THREE.MathUtils.clamp(pos.z, minZ, maxZ);
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      const dist = Math.hypot(dx, dz);
      if (dist < radius) {
        if (dist > 0.0001) {
          pos.x = cx + (dx / dist) * radius;
          pos.z = cz + (dz / dist) * radius;
        } else {
          pos.z = dz >= 0 ? maxZ + radius : minZ - radius;
        }
      }
    }
  }

  function setSmokeViewportHeight(height) {
    softSmokeMat.uniforms.uViewportHeight.value = Math.max(1, height);
    if (wardSprayMist && wardSprayMist.material.uniforms?.uViewportHeight) {
      wardSprayMist.material.uniforms.uViewportHeight.value = Math.max(1, height);
    }
  }

  function update(dt, elapsed, endlessMode = false, gameplayActive = true, playerPos = null) {
    for (const cloud of clouds) {
      cloud.position.x += cloud.userData.drift * dt;
      cloud.position.z += Math.sin(elapsed * 0.1 + cloud.userData.phase) * dt * 0.12;
      if (cloud.position.x > 76) cloud.position.x = -76;
    }

    for (const crow of crows) {
      const angle = crow.userData.phase + elapsed * crow.userData.speed;
      crow.position.set(
        Math.cos(angle) * crow.userData.radius,
        crow.userData.height + Math.sin(elapsed * 0.8 + crow.userData.phase) * 0.8,
        Math.sin(angle) * crow.userData.radius
      );
      crow.rotation.y = Math.atan2(-Math.sin(angle), Math.cos(angle));
      const flap = Math.sin(elapsed * 8 + crow.userData.phase) * 0.42;
      crow.userData.wings[0].rotation.z = -flap;
      crow.userData.wings[1].rotation.z = flap;
    }

    for (const vehicle of trafficVehicles) {
      const { root, wheels, direction, phase, speed, scale, roadY, laneZ, laneX, axis, pedaler } = vehicle;
      if (axis === 'z') {
        root.position.z += direction * speed * dt;
        if (direction > 0 && root.position.z > vehicle.zMin + vehicle.span) root.position.z = vehicle.zMin;
        else if (direction < 0 && root.position.z < vehicle.zMin) root.position.z = vehicle.zMin + vehicle.span;
        root.position.x = laneX;
      } else {
        root.position.x += direction * speed * dt;
        if (direction > 0 && root.position.x > vehicle.xMin + vehicle.span) root.position.x = vehicle.xMin;
        else if (direction < 0 && root.position.x < vehicle.xMin) root.position.x = vehicle.xMin + vehicle.span;
        // Strictly hold each vehicle in its assigned outer lane & elevation
        root.position.z = laneZ;
      }
      root.position.y = roadY + Math.sin(elapsed * 4.2 + phase) * 0.012;

      for (const wheel of wheels) {
        wheel.rotation.x = direction * elapsed * speed / Math.max(0.1, wheel.userData.radius * scale);
      }
      if (pedaler) {
        for (const pedal of pedaler.userData.pedalLegs) {
          pedal.mesh.rotation.x = Math.sin(elapsed * 7.5 + phase + pedal.side * Math.PI) * 0.62;
        }
      }
    }

    for (const { light, nightIntensity } of trafficLights) {
      light.intensity = daytimeActive ? 0 : nightIntensity;
    }

    if (windowSilhouetteBodies && windowSilhouetteHeads) {
      for (let i = 0; i < windowSilhouettes.length; i++) {
        const person = windowSilhouettes[i];
        const sway = Math.sin(elapsed * 0.9 + person.phase) * 0.09;
        const crossWindow = Math.sin(elapsed * 0.22 + person.phase) * 0.035;
        dummy.position.set(
          person.x + Math.cos(person.faceRotY) * sway - Math.sin(person.faceRotY) * 0.045,
          person.y - 0.18,
          person.z - Math.sin(person.faceRotY) * sway - Math.cos(person.faceRotY) * 0.045
        );
        dummy.rotation.set(0, person.faceRotY, 0);
        dummy.scale.set(0.9, 1.15, 0.18);
        dummy.updateMatrix();
        windowSilhouetteBodies.setMatrixAt(i, dummy.matrix);
        dummy.position.x += Math.cos(person.faceRotY) * crossWindow;
        dummy.position.y = person.y + 0.26;
        dummy.position.z -= Math.sin(person.faceRotY) * crossWindow;
        dummy.scale.set(0.075, 0.095, 0.06);
        dummy.updateMatrix();
        windowSilhouetteHeads.setMatrixAt(i, dummy.matrix);
      }
      windowSilhouetteBodies.instanceMatrix.needsUpdate = true;
      windowSilhouetteHeads.instanceMatrix.needsUpdate = true;
    }

    if (laundryInstanced) {
      for (let i = 0; i < laundryPieces.length; i++) {
        const piece = laundryPieces[i];
        const flutter = Math.sin(elapsed * 2.2 + piece.phase) * 0.09;
        dummy.position.set(
          piece.x + Math.cos(piece.faceRotY) * flutter,
          piece.y + Math.abs(flutter) * 0.12,
          piece.z - Math.sin(piece.faceRotY) * flutter
        );
        dummy.rotation.set(Math.sin(elapsed * 1.6 + piece.phase) * 0.07, piece.faceRotY, flutter * 0.18);
        dummy.scale.set(0.44, 0.72, 1);
        dummy.updateMatrix();
        laundryInstanced.setMatrixAt(i, dummy.matrix);
      }
      laundryInstanced.instanceMatrix.needsUpdate = true;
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
      const shouldTickWind = activeTheme !== 'dhanmondi_lake' || gameplayActive;
      if (shouldTickWind) windGustTimer -= dt;
      if (windGustTimer <= 0) {
        if (activeTheme === 'dhanmondi_lake') {
          windGustTimer = 16 + Math.random() * 6;
          lakeGustNextDuration = 5 + Math.random() * 2;
          windGustActive = lakeGustNextDuration;
          windDir.set(0.18 + Math.sin(elapsed * 0.4) * 0.14, 0, 0.98).normalize();
        } else {
          windGustTimer = activeWindConfig.gustInterval;
          windGustActive = activeWindConfig.gustDuration;
          const ang = Math.sin(elapsed * 0.7) * 0.6 + 2.4;
          windDir.set(Math.cos(ang), 0, Math.sin(ang)).normalize();
        }
      }
      if (windGustActive > 0) {
        windGustActive = Math.max(0, windGustActive - dt);
        const totalDur = activeTheme === 'dhanmondi_lake' ? lakeGustNextDuration : activeWindConfig.gustDuration;
        const ramp = Math.sin(Math.min(1, windGustActive / Math.max(0.2, totalDur)) * Math.PI);
        if (activeTheme === 'dhanmondi_lake' && playerPos && isShelteredFromLakeBreeze(playerPos)) {
          currentGustVec.set(0, 0, 0);
        } else if (activeTheme === 'farmgate_metro' && playerPos && isUnderDryShelter(playerPos)) {
          currentGustVec.set(0, 0, 0);
        } else {
          currentGustVec.copy(windDir).multiplyScalar(activeWindConfig.gustStrength * ramp);
        }
      } else {
        currentGustVec.set(0, 0, 0);
      }
    } else {
      windGustActive = 0;
      currentGustVec.set(0, 0, 0);
    }

    if (activeTheme === 'dhanmondi_lake') {
      if (lakeWaterMat && lakeWaterMat.map) {
        const waveMult = windGustActive > 0 ? 1.85 : 1.0;
        lakeWaterMat.map.offset.x = (lakeWaterMat.map.offset.x + dt * 0.022 * waveMult) % 1;
        lakeWaterMat.map.offset.y = (lakeWaterMat.map.offset.y + dt * 0.032 * waveMult) % 1;
      }
      if (lakePetalsInstanced) {
        const gustBoost = windGustActive > 0 ? 3.1 : 0.35;
        for (let i = 0; i < lakePetalData.length; i++) {
          const p = lakePetalData[i];
          p.y -= p.fallSpeed * dt;
          p.x += (windDir.x * gustBoost + Math.sin(elapsed * 1.4 + p.phase) * 0.35) * p.driftRate * dt;
          p.z += (windDir.z * gustBoost + Math.cos(elapsed * 1.1 + p.phase) * 0.18) * p.driftRate * dt;
          if (p.y < 0.22 || p.z > 22 || p.x > 29 || p.x < -29) {
            p.y = 4.2 + ((i * 0.37) % 1.8);
            p.z = windGustActive > 0 ? -7.5 + ((i * 1.9) % 18) : -5.0 + ((i * 2.1) % 24);
            p.x = ((i * 7.3) % 52) - 26;
          }
          dummy.position.set(p.x, p.y, p.z);
          dummy.rotation.set(elapsed * 1.6 + p.phase, elapsed * 2.1 + p.phase, Math.sin(elapsed + p.phase));
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          lakePetalsInstanced.setMatrixAt(i, dummy.matrix);
        }
        lakePetalsInstanced.instanceMatrix.needsUpdate = true;
      }
    }

    const breeze = activeWindConfig.ambientBreeze + (windGustActive > 0 ? 1.45 : 0);

    if (fanSpinRef) fanSpinRef.rotation.z = elapsed * 14.5;
    if (fanOscRef) fanOscRef.rotation.y = Math.sin(elapsed * 0.75) * 0.55;

    if (activeTheme === 'mess_room') {
      if (gameplayActive) {
        messPowerCycleTimer += dt;
        if (messPowerCycleTimer >= messPowerPhaseDuration) {
          messPowerCycleTimer = 0;
          messPowerOut = !messPowerOut;
          messPowerPhaseDuration = messPowerOut ? (10 + Math.random() * 2) : (22 + Math.random() * 4);
          messFlickerTimer = messPowerOut ? 0.65 : 0.58;
          messPendingPowerEvent = messPowerOut ? 'outage' : 'restored';
        }
      }

      const targetFan = messPowerOut ? 0 : 1;
      messFanSpeedRatio += (targetFan - messFanSpeedRatio) * Math.min(1, dt * (messPowerOut ? 0.92 : 1.18));
      if (messPowerOut && messFanSpeedRatio < 0.006) messFanSpeedRatio = 0;

      for (const fan of messCeilingFans) {
        fan.angle += dt * 15.5 * messFanSpeedRatio;
        fan.hub.rotation.y = fan.angle;
      }

      for (const groupInfo of messWindStreaks) {
        const vis = messFanSpeedRatio > 0.05;
        groupInfo.mat.opacity = 0.21 * messFanSpeedRatio;
        for (const s of groupInfo.streaks) {
          s.mesh.visible = vis;
          if (!vis) continue;
          s.yFrac = (s.yFrac + dt * s.speed * messFanSpeedRatio) % 1.0;
          const swirlA = s.angle + elapsed * (2.2 * messFanSpeedRatio + 0.3) - s.yFrac * 1.4;
          const sy = 5.85 - s.yFrac * 4.85;
          const rad = s.r * (0.72 + s.yFrac * 0.38);
          s.mesh.position.set(Math.cos(swirlA) * rad, sy, Math.sin(swirlA) * rad);
          s.mesh.rotation.y = -swirlA;
        }
      }

      const targetLight = messPowerOut ? 0 : 1;
      messLightBlend += (targetLight - messLightBlend) * Math.min(1, dt * 3.0);

      let flickerMult = 1.0;
      if (messFlickerTimer > 0) {
        messFlickerTimer = Math.max(0, messFlickerTimer - dt);
        const pulse = Math.sin(messFlickerTimer * 44);
        flickerMult = pulse > 0 ? 1.0 : 0.14;
      }
      const tubeLevel = THREE.MathUtils.clamp(messLightBlend * flickerMult, 0, 1);

      for (const tl of messTubeLights) {
        tl.pointLight.intensity = tl.baseIntensity * tubeLevel;
        tl.mat.emissiveIntensity = 0.04 + (tl.baseEmissive - 0.04) * tubeLevel;
      }

      if (messBaseSkySpec) {
        const b = messLightBlend;
        messOnHemiCol.setHex(messBaseSkySpec.hemiSky);
        messOnGroundCol.setHex(messBaseSkySpec.hemiGround);
        messOnFillCol.setHex(messBaseSkySpec.fillColor);
        hemiLight.color.copy(messOffHemiCol).lerp(messOnHemiCol, b);
        hemiLight.groundColor.copy(messOffGroundCol).lerp(messOnGroundCol, b);
        hemiLight.intensity = THREE.MathUtils.lerp(MESS_ROOM_OUTAGE_SKY.hemiIntensity, messBaseSkySpec.hemiIntensity, b);
        sunLight.intensity = THREE.MathUtils.lerp(MESS_ROOM_OUTAGE_SKY.sunIntensity, messBaseSkySpec.sunIntensity, b);
        duskFill.color.copy(messOffFillCol).lerp(messOnFillCol, b);
        duskFill.intensity = THREE.MathUtils.lerp(MESS_ROOM_OUTAGE_SKY.fillIntensity, messBaseSkySpec.fillIntensity, b);
      }
    }

    if (activeTheme === 'hospital_ward') {
      if (gameplayActive) {
        if (wardSprayActive > 0) {
          wardSprayActive = Math.max(0, wardSprayActive - dt);
        } else {
          wardSprayTimer -= dt;
          if (wardSprayTimer <= 0) {
            wardSprayTimer = 18 + Math.random() * 6;
            wardSprayActive = 6.0;
            wardSpraySide = Math.random() < 0.5 ? -1 : 1;
            wardPendingSprayEvent = 'start';
          }
        }
      }

      if (wardSprayMist) {
        const active = wardSprayActive > 0;
        wardSprayMist.visible = active;
        if (active) {
          const progress = 1 - wardSprayActive / 6.0;
          const fade = Math.sin(Math.min(1, progress) * Math.PI);
          wardSprayMist.material.uniforms.uOpacity.value = 0.52 * fade;
          const positions = wardSprayMist.geometry.attributes.position;
          const sizes = wardSprayMist.geometry.attributes.aSize;
          const centerX = wardSpraySide * 8.35;
          for (let i = 0; i < wardSprayData.length; i++) {
            const sp = wardSprayData[i];
            const driftZ = ((sp.oz + elapsed * sp.speed * 1.3 + 8.4) % 16.8) - 8.4;
            positions.setXYZ(
              i,
              centerX + sp.ox + Math.sin(elapsed * 2.2 + sp.phase) * 0.45,
              sp.oy + Math.cos(elapsed * 1.6 + sp.phase) * 0.28,
              driftZ
            );
            sizes.setX(i, 1.35 + Math.sin(elapsed * 3.0 + sp.phase) * 0.35);
          }
          positions.needsUpdate = true;
          sizes.needsUpdate = true;
        }
      }
    }

    if (metroTrainGroup) {
      metroTrainX += dt * 7.5;
      if (metroTrainX > 76) metroTrainX = -62;
      metroTrainGroup.position.x = metroTrainX;
    }

    if (tongTvUpdater && activeTheme === 'tong_adda') {
      tongTvUpdater(elapsed);
    }

    for (const cl of clothes) {
      cl.pivot.rotation.x = Math.sin(elapsed * (1.9 + breeze) + cl.phase) * (0.08 + breeze * 0.14) + breeze * 0.08;
      cl.pivot.rotation.z = Math.cos(elapsed * 1.3 + cl.phase) * (0.04 + breeze * 0.06);
    }

    // Billboard soft Gaussian steam puffs toward camera
    for (const st of steamPuffs) {
      const age = (elapsed * 0.72 + st.phase) % 1.9;
      const t = age / 1.9;
      const positions = st.points.geometry.attributes.position;
      const sizes = st.points.geometry.attributes.aSize;
      positions.setXYZ(
        st.index,
        st.baseX + Math.sin(elapsed * 2.2 + st.phase) * 0.12,
        st.baseY + t * 1.25,
        st.baseZ + Math.cos(elapsed * 1.8 + st.phase) * 0.12
      );
      sizes.setX(st.index, 0.35 + t * 0.7);
      positions.needsUpdate = true;
      sizes.needsUpdate = true;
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
        if (d.y < 0.1 || isUnderDryShelter(d)) {
          d.y = 18;
          d.x = (Math.random() - 0.5) * 62;
          d.z = (Math.random() - 0.5) * 62;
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
      if (c.emberLight) c.emberLight.intensity = 0.85 * pulse;
    }

    for (const lr of larvaeRipples) {
      const age = (elapsed * 0.8 + lr.phase) % 1.0;
      lr.mesh.scale.setScalar(0.65 + age * 1.4);
      lr.mesh.material.opacity = (1 - age) * 0.32;
    }

    // Billboard soft Gaussian smoke sprites toward camera
    if (smokeInstanced) {
      const positions = smokeInstanced.geometry.attributes.position;
      const sizes = smokeInstanced.geometry.attributes.aSize;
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
        positions.setXYZ(i, sx, y, sz);
        sizes.setX(i, 0.95 * Math.max(0.05, scale));
      }
      positions.needsUpdate = true;
      sizes.needsUpdate = true;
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
    dynamicGroup,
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
      return messCeilingFans.length > 0 && messFanSpeedRatio > 0.15;
    },
    get isPowerOut() {
      return activeTheme === 'mess_room' && messPowerOut;
    },
    get fanActiveRatio() {
      return messFanSpeedRatio;
    },
    surfaceColliders,
    cameraColliders,
    get gustForce() {
      return currentGustVec;
    },
    get isGustActive() {
      return windGustActive > 0;
    },
    getWindStrength() {
      if (activeTheme === 'mess_room') {
        return activeWindConfig.ambientBreeze + messFanSpeedRatio * 1.15;
      }
      return activeWindConfig.ambientBreeze + currentGustVec.length();
    },
    getPedestrianRoutes,
    loadLevel,
    cleanupDynamicLevel,
    setSmokeViewportHeight,
    addEndlessCoil,
    prepareFinaleSwarm,
    updateFinaleSwarm,
    emptySpot,
    markSpotLaidEggs,
    getCeilingFanHazard,
    getCeilingFanDownwash,
    consumePowerEvent,
    isShelteredFromLakeBreeze,
    checkLakeSurfaceGuard,
    clampHumanWalkable,
    isInsideMosquitoNet,
    resolveMosquitoNetCollision,
    consumeSprayEvent,
    getWardSprayExposure,
    get isSprayActive() {
      return activeTheme === 'hospital_ward' && wardSprayActive > 0;
    },
    isUnderDryShelter,
    getKettleSteamUpdraft,
    get dryShelters() {
      return farmgateDryShelters;
    },
    get theme() {
      return activeTheme;
    },
    getCoilSmokeExposure,
    resolveBoundsAndObstacles,
    getGroundHeight,
    update
  };
}
