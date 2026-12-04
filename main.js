import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { SSAOPass } from 'three/addons/postprocessing/SSAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { getLevelConfig } from './levels.js';
import { createMosquito } from './mosquito.js';
import { createEnvironment } from './environment.js';
import { createHumanAgent, UNCLE_STATES } from './uncleAI.js';
import { createFlightController } from './controls.js';
import { createAudioEngine } from './audio.js';
import { createUI } from './ui.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const BITE_PROXIMITY = 1.18;
const EGG_PROXIMITY = 1.45;
const TROLL_PROXIMITY = 0.85;
const TROLL_DURATION = 1.5;

const ui = createUI();
const audio = createAudioEngine();
const gameContainer = document.getElementById('game');

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.03, 300);
const humanCamera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.05, 300);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.96;
renderer.outputColorSpace = THREE.SRGBColorSpace;
gameContainer.appendChild(renderer.domElement);

const DhakaColorGradeShader = {
  uniforms: {
    tDiffuse: { value: null }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    varying vec2 vUv;
    void main() {
      vec4 tex = texture2D(tDiffuse, vUv);
      vec3 col = max(tex.rgb, vec3(0.0));
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 shadowTint = col * vec3(1.01, 0.96, 0.86);
      vec3 highlightTint = col * vec3(1.07, 0.99, 0.89);
      col = mix(shadowTint, highlightTint, smoothstep(0.14, 0.86, lum));
      col = pow(col, vec3(1.03));
      float dist = distance(vUv, vec2(0.5));
      col *= 1.0 - smoothstep(0.45, 0.90, dist) * 0.22;
      gl_FragColor = vec4(col, tex.a);
    }
  `
};

let composer = null;
let ssaoPass = null;
let bloomPass = null;
let colorGradePass = null;
try {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));

  try {
    ssaoPass = new SSAOPass(scene, camera, window.innerWidth, window.innerHeight);
    ssaoPass.kernelRadius = 0.85;
    ssaoPass.minDistance = 0.002;
    ssaoPass.maxDistance = 0.085;
    ssaoPass.output = SSAOPass.OUTPUT.Default;
    composer.addPass(ssaoPass);
  } catch (aoErr) {
    console.warn('SSAOPass disabled, continuing without AO:', aoErr);
    ssaoPass = null;
  }

  bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.28, // strength — gentle glow on filaments & embers only
    0.20, // radius
    1.15  // threshold — eliminates white glare on roads/walls
  );
  composer.addPass(bloomPass);
  colorGradePass = new ShaderPass(DhakaColorGradeShader);
  composer.addPass(colorGradePass);
  composer.addPass(new OutputPass());
} catch (err) {
  console.warn('Post-processing disabled, falling back to direct render:', err);
  composer = null;
}

const mosquito = createMosquito();
scene.add(mosquito.root);

const skinTargetRing = new THREE.Mesh(
  new THREE.SphereGeometry(0.16, 12, 10),
  new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.55, 2.2, 0.65),
    wireframe: true,
    transparent: true,
    opacity: 0.72,
    depthWrite: false
  })
);
skinTargetRing.visible = false;
scene.add(skinTargetRing);

let env = null;
let controls = null;
let humans = [];
let currentLevelId = 1;
let currentConfig = getLevelConfig(1);
let gameState = 'loading';
let mode = 'solo'; // 'solo' | 'endless' | 'versus'
let elapsed = 0;
let gameTimer = 210;
let roundDuration = 210;
let prevGustActive = false;

let sessionBP = 0;
let endlessWave = 1;
let endlessWaveTimer = 0;
let endlessScore = 0;
let endlessTime = 0;

let finaleTimer = 0;
let finaleReplayFromMenu = false;
let finalePendingStats = null;
let pendingNewsReport = null;
let rageTimer = 0;
let introFadeTimer = null;
const finaleFocusPos = new THREE.Vector3(0, 0.7, 0);
const fanPushVec = new THREE.Vector3();

const playerStats = {
  hp: 100,
  blood: 0,
  bites: 0,
  swats: 0,
  eggsLaid: 0,
  invulnTimer: 0
};

const biteState = {
  active: false,
  human: null,
  zone: null,
  timer: 0,
  duration: 0.8,
  startBlood: 0
};

const trollState = {
  human: null,
  timer: 0
};

function formatDuration(secs) {
  const s = Math.max(0, Math.round(secs));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function cleanupLevel() {
  audio.stopFinaleChorus();
  ui.showFinaleBanner(false, 0);
  for (const h of humans) h.dispose();
  humans = [];
  if (controls) controls.setHumans(humans);
  if (env) env.cleanupDynamicLevel();
  skinTargetRing.visible = false;

  biteState.active = false;
  biteState.human = null;
  biteState.zone = null;
  biteState.timer = 0;
  biteState.startBlood = 0;
  if (controls) controls.state.isBiting = false;

  trollState.human = null;
  trollState.timer = 0;
  pendingNewsReport = null;
  rageTimer = 0;
  mosquito.setRageEyes(false);

  playerStats.hp = 100;
  playerStats.blood = 0;
  playerStats.bites = 0;
  playerStats.swats = 0;
  playerStats.eggsLaid = 0;
  playerStats.invulnTimer = 0;
  prevGustActive = false;
  mosquito.setBloodLevel(0);
}

function loadLevelScene(levelId, gameMode) {
  cleanupLevel();

  currentLevelId = levelId;
  currentConfig = getLevelConfig(levelId);
  mode = gameMode;

  env.loadLevel(currentConfig, renderer);

  const specs = mode === 'versus' ? [currentConfig.humans[0]] : currentConfig.humans;
  humans = specs.map((spec) => createHumanAgent(scene, spec));
  controls.setHumans(humans);

  const mods = ui.getModifiers();
  mosquito.setSkin(mods.equippedSkin);
  controls.setModifiers({
    bloodRatio: 0,
    energyDrainMult: mods.energyDrainMult,
    rechargeMult: mods.rechargeMult
  });

  controls.reset();
  roundDuration = mode === 'versus' ? 120 : currentConfig.timer;
  gameTimer = mode === 'endless' ? 0 : roundDuration;

  sessionBP = 0;
  endlessWave = 1;
  endlessWaveTimer = 0;
  endlessScore = 0;
  endlessTime = 0;
}

function startGame(overrideLevelId) {
  const chosenLevel = overrideLevelId ?? (Number(ui.el.levelSelect.value) || 1);
  if (ui.el.levelSelect) ui.el.levelSelect.value = String(chosenLevel);
  const chosenMode = ui.el.modeSelect.value;

  audio.init();
  loadLevelScene(chosenLevel, chosenMode);
  ui.setupForMode(mode, currentConfig);

  // Level 05 Pre-Mission CITY CORPORATION BOSS ALERT briefing (timer paused until launch)
  if (chosenLevel === 5 && chosenMode !== 'versus') {
    gameState = 'boss_brief';
    controls.clearKeys();
    controls.releaseLockSilently();
    ui.showBossAlert();
    audio.playBossSiren();
    return;
  }

  gameState = 'playing';
  ui.setScreenState('playing');
  controls.requestLock();
}

function launchBossMission() {
  if (gameState !== 'boss_brief') return;
  audio.init();
  gameState = 'playing';
  ui.setScreenState('playing');
  controls.requestLock();
}

function pauseGame() {
  if (gameState !== 'playing') return;
  gameState = 'paused';
  controls.clearKeys();
  controls.releaseLockSilently();
  ui.setScreenState('paused');
}

function resumeGame() {
  if (gameState !== 'paused') return;
  gameState = 'playing';
  ui.setScreenState('playing');
  controls.requestLock();
}

function returnToMenu() {
  gameState = 'menu';
  controls.clearKeys();
  controls.releaseLockSilently();
  loadLevelScene(Number(ui.el.levelSelect.value) || 1, 'solo');
  ui.setScreenState('menu');
}

function finishGame(win, reason, causeKey = '') {
  if (gameState === 'result') return;
  gameState = 'result';
  biteState.active = false;
  if (controls) {
    controls.state.isBiting = false;
    controls.clearKeys();
    controls.releaseLockSilently();
  }

  if (win && mode === 'solo' && causeKey !== 'victory_finale') {
    sessionBP += 100;
    ui.awardBP(100);
  }

  if (mode === 'endless') {
    ui.recordEndless(endlessTime, endlessScore);
  }

  let funnyTitle = 'মিশন রিপোর্ট';
  if (mode === 'versus') {
    funnyTitle = win
      ? 'মশার জয়! মানুষ নাস্তানাবুদ!'
      : 'Bzzzz... ফটাস! মানুষ মশাকে ফ্রাই করে দিয়েছে!';
  } else if (mode === 'endless' && !win) {
    funnyTitle =
      causeKey === 'aunty_slap'
        ? 'আন্টির এক থাপ্পড়ে দেওয়ালে ছবি হয়ে গেছো!'
        : causeKey === 'smoke'
          ? 'মশার কয়েলের ধোঁয়ায় দম বন্ধ হয়ে গেছে!'
          : `ঢাকার রাস্তায় বীরের মতো লড়েছো! (Wave ${endlessWave})`;
  } else if (win) {
    funnyTitle = 'মিশন কমপ্লিট! পুরো ঢাকায় মশার বংশবিস্তার শুরু হয়েছে!';
  } else if (causeKey === 'racket') {
    funnyTitle = 'Bzzzz... ফটাস! ইলেকট্রিক র‍্যাকেটে ফ্রাই হয়ে গেছো!';
  } else if (causeKey === 'aunty_slap') {
    funnyTitle = 'আন্টির এক থাপ্পড়ে দেওয়ালে ছবি হয়ে গেছো!';
  } else if (causeKey === 'ceiling_fan') {
    funnyTitle = 'সিলিং ফ্যানের বাড়িতে ক্রিকেট বল হয়ে গেছো!';
  } else if (causeKey === 'smoke') {
    funnyTitle = 'মশার কয়েলের ধোঁয়ায় দম বন্ধ হয়ে গেছে!';
  } else if (causeKey === 'pots_emptied') {
    funnyTitle = 'সব জমানো পানি ফেলে দিয়েছে! ডিম পাড়ার জায়গাই নাই!';
  } else if (causeKey === 'timeout') {
    funnyTitle = 'ভোর হয়ে গেছে! সূর্যের আলোয় মিশন শেষ!';
  }

  const activeCount = env.spots.filter((s) => s.active && !s.eggsLaid).length;
  const resultPayload = {
    win,
    mode,
    levelId: currentLevelId,
    hasNextLevel: currentLevelId < 5,
    funnyTitle,
    reason,
    bpEarned: sessionBP,
    showVictoryPoster: Boolean(win && mode === 'solo' && currentLevelId === 5),
    totalEggs: ui.getTotalEggsLaid(),
    stats: {
      elapsedText: mode === 'endless' ? formatDuration(endlessTime) : formatDuration(roundDuration - gameTimer),
      eggsText:
        mode === 'versus'
          ? `${playerStats.bites}/3 Bites`
          : mode === 'endless'
            ? `${playerStats.eggsLaid} Laid`
            : `${playerStats.eggsLaid}/${currentConfig.requiredBreedingSpots} Laid`,
      hpText: `${Math.round(playerStats.hp)}%`,
      fourthText: mode === 'endless' ? `${Math.floor(endlessScore)} pts` : `${activeCount}/${env.spots.length} Open`
    }
  };

  if (win && mode === 'solo' && currentLevelId >= 1 && currentLevelId <= 4) {
    pendingNewsReport = resultPayload;
    gameState = 'news';
    ui.showNewsBroadcast(currentLevelId);
    audio.playNewsJingle();
    return;
  }

  ui.showResult(resultPayload);
}

function findNearestSkinTarget(pos) {
  let best = null;
  let bestDist = Infinity;
  for (const h of humans) {
    const res = h.getNearestSkinZone(pos);
    if (res.zone && res.distance < bestDist) {
      bestDist = res.distance;
      best = { human: h, zone: res.zone, worldPos: res.worldPos, distance: res.distance };
    }
  }
  return best;
}

function findNearestOpenSpot(pos) {
  let best = null;
  let bestDist = Infinity;
  for (const s of env.spots) {
    if (!s.active || s.eggsLaid) continue;
    const d = Math.hypot(pos.x - s.x, pos.z - s.z);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return { spot: best, distance: bestDist };
}

function updateLatchTransforms() {
  if (!biteState.active || !biteState.zone) return;
  biteState.human.root.updateMatrixWorld(true);
  biteState.zone.bone.localToWorld(controls.state.latchPos.copy(biteState.zone.latchOffset));
  biteState.zone.bone.localToWorld(controls.state.latchLookPos.copy(biteState.zone.localOffset));
}

function startFinaleCutscene(fromVictory = true) {
  finaleReplayFromMenu = !fromVictory;
  gameState = 'finale';
  finaleTimer = 0;

  biteState.active = false;
  if (controls) {
    controls.state.isBiting = false;
    controls.clearKeys();
    controls.releaseLockSilently();
  }
  skinTargetRing.visible = false;

  const focusSpot = env.spots.find((s) => s.eggsLaid) || env.spots[0];
  if (focusSpot) {
    finaleFocusPos.set(focusSpot.x, focusSpot.waterY, focusSpot.z);
  } else {
    finaleFocusPos.set(0, 0.7, 0);
  }

  finalePendingStats = fromVictory
    ? {
        reason: `Final Boss cleared! You laid eggs across all ${playerStats.eggsLaid} Dhaka breeding pots and triggered the Grand Swarm.`,
        causeKey: 'victory'
      }
    : null;

  env.prepareFinaleSwarm();
  audio.init();
  audio.startFinaleChorus();
  ui.setScreenState('finale');
  ui.showFinaleBanner(true, ui.getTotalEggsLaid(), 'ডিম ফুটছে... ঢাকার আকাশ দখলের প্রস্তুতি চলছে!');
}

function handlePrimaryAction() {
  if (gameState !== 'playing' || biteState.active) return;

  // 1. One-Tap Egg Laying
  if ((mode === 'solo' || mode === 'endless') && playerStats.blood >= 100) {
    const { spot, distance } = findNearestOpenSpot(controls.state.pos);
    if (spot && distance <= EGG_PROXIMITY && controls.state.pos.y < spot.waterY + 1.25) {
      env.markSpotLaidEggs(spot, mode === 'endless');
      playerStats.eggsLaid++;
      ui.incrementTotalEggs(1);
      playerStats.blood = 0;
      mosquito.setBloodLevel(0);
      audio.playEggLayChime();

      sessionBP += 40;
      ui.awardBP(40);
      if (mode === 'endless') endlessScore += 40;

      if (mode === 'solo' && playerStats.eggsLaid >= currentConfig.requiredBreedingSpots) {
        if (currentLevelId === 5) {
          ui.unlockFinale();
          sessionBP += 100;
          ui.awardBP(100);
          startFinaleCutscene(true);
        } else {
          finishGame(
            true,
            `Level ${currentLevelId} complete! You laid eggs in ${playerStats.eggsLaid} breeding spots.`,
            'victory'
          );
        }
      } else {
        ui.showToast(
          mode === 'endless'
            ? `+40 BP! Eggs laid (${playerStats.eggsLaid}) — Pots respawn soon!`
            : `+40 BP! Eggs laid (${playerStats.eggsLaid}/${currentConfig.requiredBreedingSpots})!`
        );
      }
    }
    return;
  }

  // 2. One-Tap Automated Bite Latch (duration scaled by Super Proboscis upgrade)
  const canFeed = mode === 'versus' || playerStats.blood < 100;
  if (!canFeed) return;

  const target = findNearestSkinTarget(controls.state.pos);
  if (target && target.distance <= BITE_PROXIMITY) {
    const mods = ui.getModifiers();
    biteState.active = true;
    biteState.human = target.human;
    biteState.zone = target.zone;
    biteState.timer = 0;
    biteState.duration = rageTimer > 0 ? Number((mods.biteDuration * 0.5).toFixed(2)) : mods.biteDuration;
    biteState.startBlood = playerStats.blood;

    trollState.timer = 0;
    controls.state.isBiting = true;
    controls.state.landed = false;
    updateLatchTransforms();
  }
}

const awayVec = new THREE.Vector3();

function handleHitMosquito(knockVec, damage, attackerName, isElectricRacket) {
  if (playerStats.invulnTimer > 0 || biteState.active || gameState !== 'playing') return;

  controls.state.landed = false;
  controls.state.landingCooldown = 0.35;
  controls.state.vel.copy(knockVec).multiplyScalar(5.8);
  controls.state.pos.addScaledVector(knockVec, 0.25);

  playerStats.hp = clamp(playerStats.hp - damage, 0, 100);
  playerStats.invulnTimer = 1.0;
  ui.triggerDamageFlash();

  if (isElectricRacket) {
    audio.playZap();
    ui.showToast(mode === 'versus' ? `ZAP! Swat ${playerStats.swats + 1}/3` : `ZAP! ${attackerName} swatted you!`);
  } else {
    audio.playSlap();
    ui.showToast(`চটাস! ${attackerName} থাপ্পড় মেরেছে!`);
  }

  if (mode === 'versus') {
    playerStats.swats++;
    if (playerStats.swats >= 3) {
      finishGame(false, 'Player 2 landed three electric racket swats!', 'versus_p2');
      return;
    }
  }

  if (playerStats.hp <= 0) {
    finishGame(
      false,
      isElectricRacket ? `${attackerName} zapped you out of the sky.` : `${attackerName} flattened you with a swift slap.`,
      isElectricRacket ? 'racket' : 'aunty_slap'
    );
  }
}

function handleSpotEmptied(actorName, spot) {
  if (spot) {
    env.emptySpot(spot, mode === 'endless');
    audio.playSplash();
  }

  if (mode === 'endless') {
    ui.showToast(`${actorName} emptied a pot! Respawning in 12s.`);
    return;
  }

  const remainingUnlaid = env.spots.filter((s) => s.active && !s.eggsLaid).length;
  const remainingNeeded =
    mode === 'versus' ? 1 : Math.max(0, currentConfig.requiredBreedingSpots - playerStats.eggsLaid);

  if (remainingUnlaid < remainingNeeded || remainingUnlaid === 0) {
    finishGame(false, 'All breeding spots were emptied before you finished!', 'pots_emptied');
    return;
  }

  if (mode === 'solo') {
    rageTimer = 8.0;
    mosquito.setRageEyes(true);
    audio.playRageTrigger();
    ui.showToast('🔥 প্রতিশোধের রাগ! ৮ সেকেন্ডের জন্য সুপার স্পিড ও ফাস্ট বাইট!', 'crimson');
  } else {
    ui.showToast(`${actorName} emptied a breeding spot! (${remainingUnlaid} open)`);
  }
}

const clock = new THREE.Clock();
const tmpHeadPos = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  let isFeedingNow = false;
  let actionLabel = '';
  let actionProgress = mode === 'solo' || mode === 'endless' ? playerStats.blood / 100 : 0;
  let trollProgress = 0;
  let smokeExposure = 0;
  let nearestCoilDist = 99;
  const mods = ui.getModifiers();

  if (gameState === 'playing') {
    playerStats.invulnTimer = Math.max(0, playerStats.invulnTimer - dt);

    if (mode === 'endless') {
      endlessTime += dt;
      endlessScore += dt;
      endlessWaveTimer += dt;
      if (endlessWaveTimer >= 45) {
        endlessWaveTimer = 0;
        endlessWave++;
        for (const h of humans) {
          h.ai.speedMultiplier = 1 + (endlessWave - 1) * 0.12;
        }
        env.addEndlessCoil();
        ui.showToast(`WAVE ${endlessWave}! Faster humans & extra coil!`);
      }
    } else {
      gameTimer -= dt;
    }

    if (rageTimer > 0) {
      rageTimer = Math.max(0, rageTimer - dt);
      if (rageTimer <= 0) {
        mosquito.setRageEyes(false);
      }
    }

    const speed = controls.state.vel.length();
    controls.setModifiers({
      bloodRatio: playerStats.blood / 100,
      energyDrainMult: mods.energyDrainMult,
      rechargeMult: mods.rechargeMult,
      rageActive: rageTimer > 0
    });

    const humanCallbacks = {
      onToast: ui.showToast,
      onCharge: (name, isAunty) => {
        if (!isAunty) {
          audio.playChargeTelegraph(currentConfig.humans[0]?.windupDuration ?? 1.2);
        }
      },
      onZap: () => audio.playZap(),
      onSlapSwing: () => audio.playSlap(),
      onHitMosquito: handleHitMosquito,
      onSpotEmptied: handleSpotEmptied
    };

    if (mode === 'solo' || mode === 'endless') {
      for (const h of humans) {
        h.updateAI(
          dt,
          elapsed,
          controls.state.pos,
          speed,
          playerStats.invulnTimer,
          biteState.active,
          env,
          humanCallbacks,
          mods.alertRadiusMult
        );
      }
    } else if (humans[0]) {
      humans[0].updatePlayer2(
        dt,
        elapsed,
        controls.keys,
        controls.state.pos,
        playerStats.invulnTimer,
        env,
        humanCallbacks
      );
    }

    // Bite Latch vs Target Scanning + Ear-Buzz Troll Mechanic
    if (biteState.active) {
      isFeedingNow = true;
      biteState.timer += dt;
      updateLatchTransforms();

      const t = clamp(biteState.timer / biteState.duration, 0, 1);
      if (mode === 'solo' || mode === 'endless') {
        const gain = 100 / currentConfig.bitesToFill;
        playerStats.blood = clamp(biteState.startBlood + gain * t, 0, 100);
        actionProgress = playerStats.blood / 100;
        mosquito.setBloodLevel(playerStats.blood / 100);
        actionLabel = `BITING ${biteState.zone.label.toUpperCase()}…`;
      } else {
        actionProgress = t;
        mosquito.setBloodLevel(t);
        actionLabel = `BITING… ${Math.round(t * 100)}%`;
      }

      if (biteState.timer >= biteState.duration) {
        const bittenHuman = biteState.human;
        biteState.active = false;
        controls.state.isBiting = false;
        controls.state.landingCooldown = 0.35;

        awayVec.subVectors(controls.state.pos, bittenHuman.root.position);
        awayVec.y = 0;
        if (awayVec.lengthSq() < 0.001) awayVec.set(0, 0, 1);
        awayVec.normalize().multiplyScalar(3.6);
        awayVec.y = 2.4;
        controls.state.vel.copy(awayVec);
        playerStats.invulnTimer = Math.max(playerStats.invulnTimer, 0.8);

        bittenHuman.alertSound(controls.state.pos, true);
        sessionBP += 15;
        ui.awardBP(15);
        if (mode === 'endless') endlessScore += 15;

        if (mode === 'solo' || mode === 'endless') {
          const step = 100 / currentConfig.bitesToFill;
          playerStats.blood = Math.min(100, Math.round(biteState.startBlood + step));
          mosquito.setBloodLevel(playerStats.blood / 100);
          if (playerStats.blood >= 100) {
            ui.showToast('+15 BP! Blood full — Right-Click near a BREEDING SPOT to lay eggs!');
          } else {
            ui.showToast(`+15 BP! Bite landed (${Math.round(playerStats.blood)}% blood)`);
          }
        } else {
          playerStats.bites++;
          mosquito.setBloodLevel(0);
          ui.showToast(`BITE CONFIRMED — ${playerStats.bites}/3!`);
          if (playerStats.bites >= 3) {
            finishGame(true, 'Player 1 landed three full blood bites!', 'versus_p1');
          }
        }
      }
      skinTargetRing.visible = false;
    } else {
      // Ear-Buzz "Bzzzz" Troll check (hover <= 0.85m from ear/head for 1.5s)
      let nearHeadHuman = null;
      for (const h of humans) {
        if (h.ai.state === UNCLE_STATES.STUNNED_SLAP) continue;
        h.getHeadWorldPos(tmpHeadPos);
        if (controls.state.pos.distanceTo(tmpHeadPos) <= TROLL_PROXIMITY) {
          nearHeadHuman = h;
          break;
        }
      }

      if (nearHeadHuman) {
        if (trollState.human !== nearHeadHuman) {
          trollState.human = nearHeadHuman;
          trollState.timer = 0;
        }
        trollState.timer += dt;
        trollProgress = clamp(trollState.timer / TROLL_DURATION, 0, 1);

        if (trollState.timer >= TROLL_DURATION) {
          trollState.timer = 0;
          trollProgress = 0;
          nearHeadHuman.triggerEarTroll();
          audio.playSlap();
          audio.playRewardChime();
          sessionBP += 25;
          ui.awardBP(25);
          if (mode === 'endless') endlessScore += 25;
          ui.showToast(`+25 BP! ${nearHeadHuman.ai.name} slapped their own face!`);
        }
      } else {
        trollState.timer = Math.max(0, trollState.timer - dt * 1.4);
        trollProgress = clamp(trollState.timer / TROLL_DURATION, 0, 1);
      }

      // Feeding / Egg-Laying HUD Prompt
      const canFeed = mode === 'versus' || playerStats.blood < 100;
      const skinHit = canFeed ? findNearestSkinTarget(controls.state.pos) : null;

      if (skinHit && skinHit.distance <= BITE_PROXIMITY) {
        actionLabel = controls.isPointerLocked()
          ? `Right-Click to Bite! (${skinHit.zone.label})`
          : `Right-Click (or E) to Bite! (${skinHit.zone.label})`;
        skinTargetRing.visible = true;
        skinTargetRing.position.copy(skinHit.worldPos);
        skinTargetRing.rotation.y = elapsed * 3.0;
      } else {
        skinTargetRing.visible = false;
        if ((mode === 'solo' || mode === 'endless') && playerStats.blood >= 100) {
          const { spot, distance } = findNearestOpenSpot(controls.state.pos);
          if (spot && distance <= EGG_PROXIMITY && controls.state.pos.y < spot.waterY + 1.25) {
            actionLabel = `Right-Click to Lay Eggs! (${spot.kind})`;
          }
        }
      }
    }

    if (!controls.state.landed && !biteState.active) {
      for (const h of humans) {
        if (h.getHandFanPush(controls.state.pos, fanPushVec)) {
          controls.state.vel.addScaledVector(fanPushVec, dt * 1.9);
        }
      }
    }

    controls.update(dt, elapsed);

    if (playerStats.invulnTimer <= 0 && !biteState.active && env.getCeilingFanHazard(controls.state.pos)) {
      controls.state.landed = false;
      controls.state.landingCooldown = 0.4;
      awayVec.set(controls.state.pos.x || 0.4, -0.85, controls.state.pos.z || 0.4).normalize();
      controls.state.vel.copy(awayVec).multiplyScalar(6.5);
      controls.state.pos.y = Math.min(controls.state.pos.y, 3.28);
      playerStats.hp = clamp(playerStats.hp - 30, 0, 100);
      playerStats.invulnTimer = 1.0;
      ui.triggerDamageFlash();
      audio.playSlap();
      ui.showToast('WHACK! Spinning ceiling fan hit (-30 HP)!');
      if (playerStats.hp <= 0) {
        finishGame(false, 'You flew straight into the spinning ceiling fan!', 'ceiling_fan');
      }
    }

    if (env.isGustActive && !prevGustActive) {
      ui.showToast('Strong monsoon wind gust! Land to hold position.');
    }
    prevGustActive = env.isGustActive;

    const smoke = env.getCoilSmokeExposure(controls.state.pos);
    smokeExposure = smoke.exposure;
    nearestCoilDist = smoke.nearestDist;

    if (smokeExposure > 0 && !biteState.active) {
      playerStats.hp = clamp(playerStats.hp - smokeExposure * smoke.dps * mods.smokeDpsMult * dt, 0, 100);
      controls.state.vel.addScaledVector(smoke.pushVec, smokeExposure * 7.5 * dt);
      if (Math.random() < dt * 0.55) {
        ui.showToast('Coil smoke is draining your health!');
      }
      if (playerStats.hp <= 0) {
        finishGame(false, 'You inhaled too much mosquito coil smoke.', 'smoke');
      }
    }

    if (mode !== 'endless' && gameTimer <= 0 && gameState === 'playing') {
      gameTimer = 0;
      if (mode === 'versus') {
        finishGame(true, 'Mosquito survived the full two-minute round!', 'versus_p1');
      } else {
        finishGame(false, 'Time expired before all breeding spots were completed.', 'timeout');
      }
    }

    mosquito.update(dt, {
      speed: controls.state.vel.length(),
      landed: controls.state.landed,
      approachingSurface: controls.state.approachingSurface,
      dashing: controls.state.dashing,
      feeding: isFeedingNow,
      elapsed
    });

    const activeUnlaidCount = env.spots.filter((s) => s.active && !s.eggsLaid).length;
    ui.updateHUD(dt, {
      mode,
      levelConfig: currentConfig,
      hp: playerStats.hp,
      energy: controls.state.energy,
      energyDepleted: controls.state.energyDepleted,
      blood: playerStats.blood,
      bites: playerStats.bites,
      swats: playerStats.swats,
      eggsLaid: playerStats.eggsLaid,
      requiredBreedingSpots: currentConfig.requiredBreedingSpots,
      landed: controls.state.landed,
      isBiting: biteState.active,
      timer: mode === 'endless' ? endlessTime : gameTimer,
      activeUnlaidCount,
      actionLabel,
      actionProgress,
      trollProgress,
      smokeExposure,
      invulnTimer: playerStats.invulnTimer,
      gustActive: env.isGustActive,
      rageTimer,
      endlessWave,
      endlessScore: Math.floor(endlessScore)
    });

    ui.updateSpeechBubbles(humans, camera, mode === 'versus');
  } else if (gameState === 'menu') {
    const shopOpen = ui.el.shopOverlay && ui.el.shopOverlay.style.display === 'flex';
    if (shopOpen) {
      // Live close-up 3D skin preview orbit when browsing Upgrades & Skins
      const a = elapsed * 0.7;
      mosquito.root.position.set(-2.5, 2.25 + Math.sin(elapsed * 2.5) * 0.03, 2.5);
      mosquito.root.rotation.set(0.15, a, 0.08, 'YXZ');
      camera.position.set(-2.5, 2.45, 3.35);
      camera.lookAt(-2.5, 2.25, 2.5);
    } else {
      const orbitAngle = elapsed * 0.14;
      camera.position.set(Math.cos(orbitAngle) * 16.5, 5.8, Math.sin(orbitAngle) * 14.5);
      camera.lookAt(0, 1.5, -2);
      mosquito.root.position.set(-2.5, 2.2 + Math.sin(elapsed * 2) * 0.08, 2.5);
      mosquito.root.rotation.set(0.08, -orbitAngle, 0.12, 'YXZ');
    }
    mosquito.update(dt, { speed: 4, landed: false, approachingSurface: false, dashing: false, feeding: false, elapsed });
  } else if (gameState === 'finale') {
    finaleTimer += dt;
    env.updateFinaleSwarm(finaleTimer);
    audio.updateFinaleChorus(finaleTimer);

    const ang = finaleTimer * 0.62;
    if (finaleTimer < 3.5) {
      // Phase 1 (0-3.5s): Tight suspense zoom on pulsing egg rafts
      const p = finaleTimer / 3.5;
      const r = 2.4 - p * 0.6;
      const h = finaleFocusPos.y + 1.0 - p * 0.35;
      camera.position.set(
        finaleFocusPos.x + Math.cos(ang) * r,
        h,
        finaleFocusPos.z + Math.sin(ang) * r
      );
      camera.lookAt(finaleFocusPos.x, finaleFocusPos.y + 0.08, finaleFocusPos.z);
      mosquito.root.position.set(
        finaleFocusPos.x + Math.cos(ang + 1.8) * 0.55,
        finaleFocusPos.y + 0.42 + Math.sin(elapsed * 4) * 0.04,
        finaleFocusPos.z + Math.sin(ang + 1.8) * 0.55
      );
      mosquito.root.rotation.set(0.1, -ang + 1.2, 0.1, 'YXZ');
    } else if (finaleTimer < 8.0) {
      // Phase 2 (3.5-8s): Spiral pull-back as 2,200 instanced baby mosquitoes erupt!
      const p = (finaleTimer - 3.5) / 4.5;
      ui.showFinaleBanner(true, ui.getTotalEggsLaid(), '২,২০০+ নতুন মশার বাচ্চা একসাথে আকাশে উড়াল দিয়েছে!');
      const r = 1.8 + p * 11.5;
      const h = 1.1 + p * 6.8;
      camera.position.set(
        finaleFocusPos.x + Math.cos(ang * 1.15) * r,
        h,
        finaleFocusPos.z + Math.sin(ang * 1.15) * r
      );
      camera.lookAt(finaleFocusPos.x * (1 - p), 0.8 + p * 2.8, finaleFocusPos.z * (1 - p));
      mosquito.root.position.set(Math.cos(elapsed * 2) * 1.6, 2.5 + p * 3.0, Math.sin(elapsed * 2) * 1.6);
      mosquito.root.rotation.set(0.12, -elapsed * 2, 0.14, 'YXZ');
    } else {
      // Phase 3 (8-12s): Illuminated Dhaka skyline pullback + final total count banner
      const p = Math.min(1, (finaleTimer - 8.0) / 4.0);
      ui.showFinaleBanner(true, ui.getTotalEggsLaid());
      camera.position.set(-16 - p * 6, 9.5 + p * 4.5, 18 + p * 6);
      camera.lookAt(0, 6.2 + p * 2.2, -18);
      mosquito.root.position.set(-12 - p * 4, 8.2 + p * 2.5, 13 + p * 4);
      mosquito.root.rotation.set(0.08, 0.5, 0.1, 'YXZ');
    }

    mosquito.update(dt, { speed: 6, landed: false, approachingSurface: false, dashing: true, feeding: false, elapsed });

    if (finaleTimer >= 12.0) {
      audio.stopFinaleChorus();
      ui.showFinaleBanner(false, 0);
      if (finalePendingStats && !finaleReplayFromMenu) {
        finishGame(true, finalePendingStats.reason, 'victory_finale');
      } else {
        returnToMenu();
      }
    }
  } else if (gameState === 'paused' || gameState === 'result' || gameState === 'news' || gameState === 'boss_brief') {
    mosquito.update(dt, { speed: 0, landed: true, approachingSurface: false, dashing: false, feeding: false, elapsed });
  } else if (gameState === 'intro') {
    return;
  }

  if (env) env.update(dt, elapsed, gameState === 'playing' && mode === 'endless', camera);
  audio.update(dt, {
    active: gameState === 'playing',
    paused: gameState !== 'playing',
    speed: controls ? controls.state.vel.length() : 0,
    landed: controls ? controls.state.landed : true,
    dashing: controls ? controls.state.dashing : false,
    nearestCoilDist,
    feeding: isFeedingNow,
    gustActive: env ? env.isGustActive : false,
    bloodRatio: playerStats.blood / 100,
    stealthTier: mods.stealthTier,
    theme: currentConfig.theme
  });

  if ((gameState === 'playing' || gameState === 'paused') && mode === 'versus') {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const halfW = Math.floor(w / 2);

    renderer.setScissorTest(true);
    renderer.setViewport(0, 0, halfW, h);
    renderer.setScissor(0, 0, halfW, h);
    camera.aspect = halfW / h;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);

    const rightW = w - halfW;
    renderer.setViewport(halfW, 0, rightW, h);
    renderer.setScissor(halfW, 0, rightW, h);
    humanCamera.aspect = rightW / h;
    humanCamera.updateProjectionMatrix();
    renderer.render(scene, humanCamera);

    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, w, h);
  } else {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    if (composer) composer.render();
    else renderer.render(scene, camera);
  }
}

async function bootstrap() {
  // Wait for Hind Siliguri Bengali font before building procedural signboards & graffiti
  if (document.fonts && document.fonts.ready) {
    await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
  }

  env = createEnvironment(scene);
  controls = createFlightController({
    scene,
    renderer,
    camera,
    humanCamera,
    mosquito,
    env,
    onPauseRequest: () => {
      if (gameState === 'playing') pauseGame();
    },
    onPrimaryAction: handlePrimaryAction
  });

  controls.bindRuntimeChecks({
    isPlaying: () => gameState === 'playing',
    getMode: () => mode
  });
  controls.bindMobileControls(ui.el.stick, ui.el.nub, ui.el.holdButtons);
  ui.bindSensitivity((val) => controls.setSensitivity(val));

  ui.bindShop({
    onPurchase: () => {
      audio.init();
      audio.playRewardChime();
    },
    onSkinSelect: (skinId) => {
      mosquito.setSkin(skinId);
      audio.init();
      audio.playRewardChime();
    }
  });

  ui.bindMuteButton(() => {
    audio.init();
    const next = !audio.isMuted();
    audio.setMuted(next);
    return next;
  });

  ui.el.playBtn.addEventListener('click', () => startGame());
  ui.el.bossStartBtn?.addEventListener('click', launchBossMission);
  ui.el.newsContinueBtn?.addEventListener('click', () => {
    if (!pendingNewsReport) return;
    gameState = 'result';
    ui.showResult(pendingNewsReport);
    pendingNewsReport = null;
  });
  ui.el.newsNextBtn?.addEventListener('click', () => {
    const nextLv = Math.min(5, currentLevelId + 1);
    pendingNewsReport = null;
    startGame(nextLv);
  });
  ui.el.watchFinaleBtn?.addEventListener('click', () => {
    audio.init();
    loadLevelScene(5, 'solo');
    startFinaleCutscene(false);
  });
  ui.el.againBtn.addEventListener('click', () => startGame(currentLevelId));
  ui.el.nextLevelBtn?.addEventListener('click', () => startGame(Math.min(5, currentLevelId + 1)));
  ui.el.menuBtn.addEventListener('click', returnToMenu);
  ui.el.resumeBtn.addEventListener('click', resumeGame);
  ui.el.pauseRestartBtn.addEventListener('click', () => startGame(currentLevelId));
  ui.el.pauseMenuBtn.addEventListener('click', returnToMenu);

  // Full-Screen Intro Story Video controls, timed subtitles & unmute/skip handlers
  function updateIntroSubtitle() {
    const v = ui.el.introVideo;
    const sub = ui.el.introSubtitle;
    if (!v || !sub) return;
    const p = v.duration > 0 ? v.currentTime / v.duration : 0;
    if (p < 0.35) {
      sub.textContent = 'একসময় ঢাকার রাস্তার পাশের ময়লার স্তূপে আমার ছোট্ট সংসার ছিল...';
    } else if (p < 0.72) {
      sub.textContent = 'কিন্তু মানুষের বিষাক্ত ফগিং ধোঁয়ায় আমার সব বাচ্চা মারা গেল!';
    } else {
      sub.textContent = 'প্রতিশোধ! তোদের রক্ত খেয়েই পুরো ঢাকায় আমার লাখো বাচ্চা ছড়িয়ে দেব!';
    }
  }

  function closeIntroStory() {
    const overlay = ui.el.introVideoOverlay;
    const v = ui.el.introVideo;
    if (v) v.pause();
    if (ui.el.introUnmuteBtn) ui.el.introUnmuteBtn.style.display = 'none';
    if (gameState !== 'intro') return;
    gameState = 'menu';
    ui.el.menu.style.display = 'flex';
    if (!overlay) {
      ui.setScreenState('menu');
      return;
    }
    overlay.classList.add('fading');
    clearTimeout(introFadeTimer);
    introFadeTimer = setTimeout(() => {
      if (gameState === 'menu') ui.setScreenState('menu');
    }, 390);
  }

  async function playIntroStory() {
    const overlay = ui.el.introVideoOverlay;
    const v = ui.el.introVideo;
    if (!overlay || !v) {
      gameState = 'menu';
      ui.setScreenState('menu');
      return;
    }
    clearTimeout(introFadeTimer);
    gameState = 'intro';
    overlay.classList.remove('fading');
    overlay.style.display = 'flex';
    ui.el.menu.style.display = 'none';
    if (ui.el.loading) ui.el.loading.style.display = 'none';

    try {
      v.currentTime = 0;
    } catch {
      // Ignore if metadata not loaded yet
    }
    updateIntroSubtitle();
    v.muted = false;
    if (ui.el.introUnmuteBtn) ui.el.introUnmuteBtn.style.display = 'none';

    try {
      await v.play();
    } catch {
      v.muted = true;
      if (ui.el.introUnmuteBtn) ui.el.introUnmuteBtn.style.display = 'block';
      try {
        await v.play();
      } catch {
        closeIntroStory();
      }
    }
  }

  ui.el.introVideo?.addEventListener('timeupdate', updateIntroSubtitle);
  ui.el.introVideo?.addEventListener('ended', closeIntroStory);
  ui.el.introVideo?.addEventListener('error', closeIntroStory);
  ui.el.introSkipBtn?.addEventListener('click', closeIntroStory);
  ui.el.introUnmuteBtn?.addEventListener('click', () => {
    if (!ui.el.introVideo) return;
    ui.el.introVideo.muted = false;
    if (ui.el.introUnmuteBtn) ui.el.introUnmuteBtn.style.display = 'none';
  });
  ui.el.watchIntroBtn?.addEventListener('click', () => playIntroStory());

  window.addEventListener('keydown', (e) => {
    if (gameState === 'intro' && (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape')) {
      e.preventDefault();
      closeIntroStory();
      return;
    }
    if (gameState === 'boss_brief' && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      launchBossMission();
    }
  });

  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    if (composer) composer.setSize(w, h);
    if (ssaoPass) ssaoPass.setSize(w, h);
    if (bloomPass) bloomPass.resolution.set(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    humanCamera.aspect = w / h;
    humanCamera.updateProjectionMatrix();

    if (gameState === 'playing') {
      ui.el.mobile.style.display = w < 700 ? 'flex' : 'none';
    }
  });

  loadLevelScene(1, 'solo');
  animate();
  playIntroStory();
}

bootstrap();
