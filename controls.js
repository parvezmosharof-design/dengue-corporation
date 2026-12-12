import * as THREE from 'three';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;

const UP = new THREE.Vector3(0, 1, 0);
const MAX_PITCH = THREE.MathUtils.degToRad(75);
const LANDED_OFFSET = 0.105;

export function isTouchDevice() {
  return (
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(pointer: coarse)').matches || (navigator.maxTouchPoints || 0) > 0)
  );
}

/**
 * Manages keyboard/mouse/touch inputs, one-tap Right-Click/E triggers,
 * 0.3x scale flight physics with engorged-belly weight penalty and stamina upgrades,
 * surface-normal landing/takeoff, wind gusts, and raycast chase cameras.
 */
export function createFlightController({
  scene,
  renderer,
  camera,
  humanCamera,
  mosquito,
  env,
  onPauseRequest,
  onPrimaryAction
}) {
  const keys = Object.create(null);
  const touch = { x: 0, y: 0, up: false, down: false, dash: false, bite: false };

  let sensitivity = 0.003;
  let pointerLocked = false;
  let ignoreUnlockPause = false;
  let lookTouchId = null;
  let stickTouchId = null;
  const activeBtnTouches = new Map();
  let holdBtnRefs = [];
  let stickNubRef = null;
  let lastLookX = 0;
  let lastLookY = 0;

  const modifiers = {
    bloodRatio: 0,
    energyDrainMult: 1,
    rechargeMult: 1,
    rageActive: false
  };

  const state = {
    pos: new THREE.Vector3(-6, 1.45, 7.5),
    vel: new THREE.Vector3(),
    yaw: 0,
    pitch: 0,
    visualRoll: 0,
    cameraRoll: 0,
    landed: false,
    approachingSurface: false,
    landedNormal: new THREE.Vector3(0, 1, 0),
    landingCooldown: 0,
    energy: 100,
    energyDepleted: false,
    dashing: false,
    isBiting: false,
    latchPos: new THREE.Vector3(),
    latchLookPos: new THREE.Vector3(),
    fov: 58
  };

  const camPos = new THREE.Vector3(-6, 1.85, 9.0);
  const camLook = new THREE.Vector3(-6, 1.45, 7.5);
  const raycaster = new THREE.Raycaster();
  raycaster.layers.enable(1);
  const normalMatrix = new THREE.Matrix3();

  const streakCount = 44;
  const streakGeo = new THREE.BoxGeometry(0.004, 0.004, 0.55);
  const streakMat = new THREE.MeshBasicMaterial({
    color: 0xe6f7ea,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });
  const streaks = new THREE.InstancedMesh(streakGeo, streakMat, streakCount);
  streaks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  streaks.frustumCulled = false;
  streaks.castShadow = false;
  streaks.receiveShadow = false;
  streaks.visible = false;
  streaks.userData.excludeFromAO = true;
  scene.add(streaks);

  const streakPool = Array.from({ length: streakCount }, () => ({
    offset: new THREE.Vector3(
      (Math.random() - 0.5) * 3.2,
      (Math.random() - 0.5) * 2.0,
      (Math.random() - 0.5) * 3.5
    ),
    speed: 11 + Math.random() * 8
  }));
  const dummy = new THREE.Object3D();
  dummy.position.set(0, -100, 0);
  dummy.scale.setScalar(0.001);
  dummy.updateMatrix();
  for (let i = 0; i < streakCount; i++) {
    streaks.setMatrixAt(i, dummy.matrix);
  }
  streaks.instanceMatrix.needsUpdate = true;
  streaks.computeBoundingSphere();

  const fwd = new THREE.Vector3();
  const right = new THREE.Vector3();
  const wish = new THREE.Vector3();
  const idealCam = new THREE.Vector3();
  const rayDir = new THREE.Vector3();
  const hitNormal = new THREE.Vector3();
  const alignQuat = new THREE.Quaternion();
  const yawQuat = new THREE.Quaternion();
  const targetQuat = new THREE.Quaternion();
  const p2CamDesired = new THREE.Vector3();
  const p2LookTarget = new THREE.Vector3();
  const p2Origin = new THREE.Vector3();
  const combinedCameraColliders = [];

  let isPlayingFn = () => false;
  let getModeFn = () => 'solo';
  let humansRef = [];

  function bindRuntimeChecks({ isPlaying, getMode }) {
    isPlayingFn = isPlaying;
    getModeFn = getMode;
  }

  function setModifiers({ bloodRatio = 0, energyDrainMult = 1, rechargeMult = 1, rageActive = false }) {
    modifiers.bloodRatio = clamp(bloodRatio, 0, 1);
    modifiers.energyDrainMult = energyDrainMult;
    modifiers.rechargeMult = rechargeMult;
    modifiers.rageActive = Boolean(rageActive);
  }

  function setHumans(humans) {
    humansRef = humans || [];
  }

  function setSensitivity(val) {
    sensitivity = clamp(Number(val) || 0.003, 0.001, 0.01);
  }

  function getSensitivity() {
    return sensitivity;
  }

  function isPointerLocked() {
    return pointerLocked;
  }

  function clearKeys() {
    for (const k in keys) keys[k] = false;
    touch.x = 0;
    touch.y = 0;
    touch.up = false;
    touch.down = false;
    touch.dash = false;
    touch.bite = false;
    lookTouchId = null;
    stickTouchId = null;
    activeBtnTouches.clear();
    if (stickNubRef) stickNubRef.style.transform = 'translate(0, 0)';
    for (const btn of holdBtnRefs) btn.classList.remove('active');
  }

  function requestLock() {
    if (isTouchDevice() || document.body.classList.contains('is-touch')) return;
    const dom = renderer.domElement;
    if (!dom.requestPointerLock || document.pointerLockElement === dom) return;
    try {
      const p = dom.requestPointerLock();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {
      // Ignored if browser requires direct click
    }
  }

  function releaseLockSilently() {
    if (document.pointerLockElement === renderer.domElement) {
      ignoreUnlockPause = true;
      document.exitPointerLock?.();
    }
  }

  window.addEventListener('contextmenu', (e) => {
    e.preventDefault();
  });

  window.addEventListener('mousedown', (e) => {
    if (e.button !== 2) return;
    if (!isPlayingFn()) return;
    if (document.pointerLockElement !== renderer.domElement) return;
    e.preventDefault();
    onPrimaryAction?.();
  });

  window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    if (e.code === 'Escape' && isPlayingFn()) {
      onPauseRequest?.();
    }
    if (e.code === 'KeyE' && !e.repeat && isPlayingFn()) {
      onPrimaryAction?.();
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  window.addEventListener('blur', clearKeys);

  renderer.domElement.addEventListener('click', () => {
    if (isTouchDevice() || document.body.classList.contains('is-touch')) return;
    if (isPlayingFn() && document.pointerLockElement !== renderer.domElement) {
      requestLock();
    }
  });

  document.addEventListener('pointerlockchange', () => {
    const nowLocked = document.pointerLockElement === renderer.domElement;
    if (pointerLocked && !nowLocked) {
      if (ignoreUnlockPause) {
        ignoreUnlockPause = false;
      } else if (isPlayingFn()) {
        onPauseRequest?.();
      }
    }
    pointerLocked = nowLocked;
  });

  document.addEventListener('mousemove', (e) => {
    if (!isPlayingFn()) return;
    const draggingMouse = (e.buttons & 1) === 1;
    if (!pointerLocked && !draggingMouse) return;
    state.yaw -= e.movementX * sensitivity;
    state.pitch = clamp(state.pitch - e.movementY * sensitivity, -MAX_PITCH, MAX_PITCH);
  });

  function isInteractiveControlTarget(target) {
    return Boolean(
      target?.closest?.('#mobile, button, input, select, .hud-top-right, .radar-wrap, .portrait-hint')
    );
  }

  renderer.domElement.addEventListener(
    'touchstart',
    (e) => {
      document.body.classList.add('is-touch');
      if (!isPlayingFn()) return;
      for (const t of e.changedTouches) {
        if (isInteractiveControlTarget(t.target)) continue;
        if (lookTouchId === null) {
          lookTouchId = t.identifier;
          lastLookX = t.clientX;
          lastLookY = t.clientY;
          e.preventDefault();
        }
      }
    },
    { passive: false }
  );

  renderer.domElement.addEventListener(
    'touchmove',
    (e) => {
      if (lookTouchId === null || !isPlayingFn()) return;
      for (const t of e.changedTouches) {
        if (t.identifier !== lookTouchId) continue;
        const scale = sensitivity / 0.003;
        state.yaw -= (t.clientX - lastLookX) * 0.006 * scale;
        state.pitch = clamp(state.pitch - (t.clientY - lastLookY) * 0.004 * scale, -MAX_PITCH, MAX_PITCH);
        lastLookX = t.clientX;
        lastLookY = t.clientY;
        e.preventDefault();
        break;
      }
    },
    { passive: false }
  );

  const stopTouchLook = (e) => {
    if (lookTouchId === null) return;
    for (const t of e.changedTouches) {
      if (t.identifier === lookTouchId) {
        lookTouchId = null;
        break;
      }
    }
  };
  renderer.domElement.addEventListener('touchend', stopTouchLook);
  renderer.domElement.addEventListener('touchcancel', stopTouchLook);

  function bindMobileControls(stickEl, nubEl, holdButtons) {
    if (!stickEl || !nubEl) return;
    stickNubRef = nubEl;
    holdBtnRefs = Array.from(holdButtons || []);
    let stickMousePtr = null;

    const updateStickCoords = (clientX, clientY) => {
      const r = stickEl.getBoundingClientRect();
      let dx = (clientX - (r.left + r.width * 0.5)) / (r.width * 0.5);
      let dy = (clientY - (r.top + r.height * 0.5)) / (r.height * 0.5);
      const len = Math.hypot(dx, dy);
      if (len > 1) {
        dx /= len;
        dy /= len;
      }
      touch.x = clamp(dx, -1, 1);
      touch.y = clamp(dy, -1, 1);
      nubEl.style.transform = `translate(${touch.x * 32}px, ${touch.y * 32}px)`;
    };

    const resetStick = () => {
      stickTouchId = null;
      stickMousePtr = null;
      touch.x = 0;
      touch.y = 0;
      nubEl.style.transform = 'translate(0, 0)';
    };

    stickEl.addEventListener(
      'touchstart',
      (e) => {
        document.body.classList.add('is-touch');
        e.preventDefault();
        e.stopPropagation();
        if (stickTouchId === null && e.changedTouches.length > 0) {
          const t = e.changedTouches[0];
          stickTouchId = t.identifier;
          updateStickCoords(t.clientX, t.clientY);
        }
      },
      { passive: false }
    );

    stickEl.addEventListener(
      'touchmove',
      (e) => {
        if (stickTouchId === null) return;
        for (const t of e.changedTouches) {
          if (t.identifier === stickTouchId) {
            e.preventDefault();
            e.stopPropagation();
            updateStickCoords(t.clientX, t.clientY);
            break;
          }
        }
      },
      { passive: false }
    );

    const endStickTouch = (e) => {
      if (stickTouchId === null) return;
      for (const t of e.changedTouches) {
        if (t.identifier === stickTouchId) {
          e.preventDefault();
          resetStick();
          break;
        }
      }
    };
    stickEl.addEventListener('touchend', endStickTouch, { passive: false });
    stickEl.addEventListener('touchcancel', endStickTouch, { passive: false });

    // Non-touch mouse fallback on stick element (ignored on real touch events to prevent double-handling)
    stickEl.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;
      stickMousePtr = e.pointerId;
      stickEl.setPointerCapture?.(e.pointerId);
      updateStickCoords(e.clientX, e.clientY);
    });
    stickEl.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || e.pointerId !== stickMousePtr) return;
      updateStickCoords(e.clientX, e.clientY);
    });
    stickEl.addEventListener('pointerup', (e) => {
      if (e.pointerType !== 'touch' && e.pointerId === stickMousePtr) resetStick();
    });
    stickEl.addEventListener('pointercancel', (e) => {
      if (e.pointerType !== 'touch' && e.pointerId === stickMousePtr) resetStick();
    });

    const syncTouchKeyState = (key) => {
      let stillHeld = false;
      for (const entry of activeBtnTouches.values()) {
        if (entry.key === key) {
          stillHeld = true;
          break;
        }
      }
      touch[key] = stillHeld;
    };

    holdBtnRefs.forEach((btn) => {
      const key = btn.dataset.hold;

      btn.addEventListener(
        'touchstart',
        (e) => {
          document.body.classList.add('is-touch');
          e.preventDefault();
          e.stopPropagation();
          const wasHeld = touch[key];
          for (const t of e.changedTouches) {
            activeBtnTouches.set(t.identifier, { key, btn });
          }
          touch[key] = true;
          btn.classList.add('active');
          if (key === 'bite' && !wasHeld && isPlayingFn()) {
            onPrimaryAction?.();
          }
        },
        { passive: false }
      );

      const endBtnTouch = (e) => {
        e.preventDefault();
        for (const t of e.changedTouches) {
          const rec = activeBtnTouches.get(t.identifier);
          if (rec) {
            activeBtnTouches.delete(t.identifier);
            rec.btn.classList.remove('active');
          }
        }
        btn.classList.remove('active');
        syncTouchKeyState(key);
      };
      btn.addEventListener('touchend', endBtnTouch, { passive: false });
      btn.addEventListener('touchcancel', endBtnTouch, { passive: false });

      // Non-touch mouse fallback
      btn.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch') return;
        e.preventDefault();
        touch[key] = true;
        btn.classList.add('active');
        if (key === 'bite' && isPlayingFn()) {
          onPrimaryAction?.();
        }
      });
      const offMouse = (e) => {
        if (e.pointerType === 'touch') return;
        touch[key] = false;
        btn.classList.remove('active');
      };
      btn.addEventListener('pointerup', offMouse);
      btn.addEventListener('pointerleave', offMouse);
      btn.addEventListener('pointercancel', offMouse);
    });
  }

  function reset() {
    clearKeys();
    const b = env.bounds || { minX: -30.5, maxX: 30.5, minZ: -24.65, maxZ: 24.65, ceilingY: 16.7, isIndoor: false };
    const spawnX = b.isIndoor ? 0 : -6;
    const spawnY = b.isIndoor ? 1.15 : 1.45;
    const spawnZ = b.isIndoor ? b.maxZ - 1.9 : 7.5;
    state.pos.set(spawnX, spawnY, spawnZ);
    state.vel.set(0, 0, 0);
    state.yaw = 0;
    state.pitch = 0;
    state.visualRoll = 0;
    state.cameraRoll = 0;
    state.landed = false;
    state.approachingSurface = false;
    state.landedNormal.set(0, 1, 0);
    state.landingCooldown = 0;
    state.energy = 100;
    state.energyDepleted = false;
    state.dashing = false;
    state.isBiting = false;
    state.fov = 58;

    mosquito.root.position.copy(state.pos);
    mosquito.root.rotation.set(0, 0, 0, 'YXZ');
    mosquito.bodyPivot.quaternion.identity();

    camPos.set(spawnX, spawnY + 0.35, spawnZ + 1.4);
    camLook.copy(state.pos);
    camera.position.copy(camPos);
    camera.fov = 58;
    camera.updateProjectionMatrix();
    streakMat.opacity = 0;
  }

  function computeForwardAndRight() {
    const cp = Math.cos(state.pitch);
    fwd.set(
      -Math.sin(state.yaw) * cp,
      Math.sin(state.pitch),
      -Math.cos(state.yaw) * cp
    ).normalize();
    right.set(Math.cos(state.yaw), 0, -Math.sin(state.yaw)).normalize();
  }

  function castSurfaceRay(origin, dir, maxDist) {
    raycaster.set(origin, dir);
    raycaster.near = 0.015;
    raycaster.far = maxDist;
    const hits = raycaster.intersectObjects(env.surfaceColliders, false);
    if (hits.length === 0) return null;
    const hit = hits[0];
    if (hit.face) {
      normalMatrix.getNormalMatrix(hit.object.matrixWorld);
      hitNormal.copy(hit.face.normal).applyMatrix3(normalMatrix).normalize();
    } else {
      hitNormal.set(0, 1, 0);
    }
    return { point: hit.point, distance: hit.distance, normal: hitNormal.clone() };
  }

  function updateWindStreaks(dt, dashingActive, rageActive) {
    // Hidden completely during normal flight; only subtle speed hairlines (<= 0.18) on Shift Dash or Rage Mode
    const targetOpacity = dashingActive || rageActive ? 0.16 : 0;
    streakMat.color.setHex(rageActive && !dashingActive ? 0xff9a8a : 0xe6f7ea);
    streakMat.opacity = lerp(streakMat.opacity, targetOpacity, Math.min(1, dt * 10));
    if (streakMat.opacity < 0.01) {
      streaks.visible = false;
      return;
    }
    streaks.visible = true;
    computeForwardAndRight();

    const streakDir = fwd;

    for (let i = 0; i < streakCount; i++) {
      const s = streakPool[i];
      s.offset.z += s.speed * dt;
      if (s.offset.z > 1.8) {
        s.offset.z = -2.6;
        s.offset.x = (Math.random() - 0.5) * 3.0;
        s.offset.y = (Math.random() - 0.5) * 1.8;
      }
      dummy.position
        .copy(state.pos)
        .addScaledVector(right, s.offset.x)
        .addScaledVector(UP, s.offset.y)
        .addScaledVector(streakDir, -s.offset.z);
      dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), streakDir);
      dummy.scale.set(1, 1, 0.8 + (s.speed / 20) * 0.8);
      dummy.updateMatrix();
      streaks.setMatrixAt(i, dummy.matrix);
    }
    streaks.instanceMatrix.needsUpdate = true;
  }

  function update(dt, elapsed) {
    const mode = getModeFn();
    state.landingCooldown = Math.max(0, state.landingCooldown - dt);

    if (state.isBiting) {
      state.vel.set(0, 0, 0);
      state.dashing = false;
      state.landed = false;
      state.pos.copy(state.latchPos);

      mosquito.bodyPivot.quaternion.slerp(new THREE.Quaternion(), Math.min(1, dt * 15));
      mosquito.root.position.copy(state.pos);
      mosquito.root.lookAt(state.latchLookPos);
      mosquito.root.rotateY(Math.PI);

      updateCamera(dt, mode);
      updateWindStreaks(dt, false, false);
      return;
    }

    const keyTurn = (keys['KeyQ'] ? 1 : 0) - (keys['KeyR'] ? 1 : 0);
    if (keyTurn !== 0) {
      state.yaw += keyTurn * dt * 2.4;
    }

    computeForwardAndRight();

    const fwdInput =
      mode === 'versus'
        ? (keys['KeyW'] ? 1 : 0) - (keys['KeyS'] ? 1 : 0)
        : (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
    const forwardAxis = clamp(fwdInput - touch.y, -1, 1);
    const strafeAxis = clamp((keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0) + touch.x, -1, 1);
    const ascendInput = (keys['Space'] ? 1 : 0) + (touch.up ? 1 : 0);
    const descendInput =
      (keys['KeyC'] || keys['ControlLeft'] ? 1 : 0) + (touch.down ? 1 : 0);

    const wantsDash = Boolean(keys['ShiftLeft'] || touch.dash);
    const canDash = modifiers.rageActive || (!state.energyDepleted && state.energy > 1);
    state.dashing = wantsDash && canDash && !state.landed;

    if (state.landed) {
      state.vel.set(0, 0, 0);
      state.dashing = false;
      state.energy = clamp(state.energy + dt * 38 * modifiers.rechargeMult, 0, 100);
      if (state.energy >= 12) state.energyDepleted = false;

      alignQuat.setFromUnitVectors(UP, state.landedNormal);
      yawQuat.setFromAxisAngle(UP, state.yaw);
      targetQuat.multiplyQuaternions(alignQuat, yawQuat);

      mosquito.root.position.copy(state.pos);
      mosquito.root.rotation.set(0, 0, 0);
      mosquito.bodyPivot.quaternion.slerp(targetQuat, Math.min(1, dt * 15));

      const pressingAway = forwardAxis > 0.25 && fwd.dot(state.landedNormal) > 0.18;
      if (ascendInput > 0 || wantsDash || pressingAway) {
        state.landed = false;
        state.landingCooldown = 0.35;
        state.vel.copy(state.landedNormal).multiplyScalar(2.8);
        state.vel.y += 1.4;
        state.pos.addScaledVector(state.landedNormal, 0.08);
      }

      updateCamera(dt, mode);
      updateWindStreaks(dt, false, false);
      return;
    }

    wish.set(0, 0, 0).addScaledVector(fwd, forwardAxis).addScaledVector(right, strafeAxis);
    if (wish.lengthSq() > 1) wish.normalize();

    // Engorged blood belly penalty (-12%) & Revenge Rage Mode (+25% top speed & 0 energy drain)
    const heavyBellyMult = 1 - modifiers.bloodRatio * 0.12;
    const rageSpeedMult = modifiers.rageActive ? 1.25 : 1.0;
    const baseSpeed = state.dashing ? 12.6 : state.energyDepleted && !modifiers.rageActive ? 4.4 : 6.6;
    const targetSpeed = baseSpeed * heavyBellyMult * rageSpeedMult;
    const accel = Math.min(1, dt * 12.5);

    if (wish.lengthSq() > 0.001) {
      state.vel.x = lerp(state.vel.x, wish.x * targetSpeed, accel);
      state.vel.z = lerp(state.vel.z, wish.z * targetSpeed, accel);
    } else {
      const drag = Math.exp(-dt * 2.8);
      state.vel.x *= drag;
      state.vel.z *= drag;
    }

    if (state.energyDepleted && !modifiers.rageActive) {
      state.vel.y = lerp(state.vel.y, -1.35, Math.min(1, dt * 4.5));
    } else if (ascendInput > descendInput) {
      state.vel.y = lerp(state.vel.y, (state.dashing ? 6.8 : 4.8) * heavyBellyMult * rageSpeedMult, Math.min(1, dt * 11));
    } else if (descendInput > ascendInput) {
      state.vel.y = lerp(state.vel.y, -5.0 * rageSpeedMult, Math.min(1, dt * 11));
    } else if (wish.lengthSq() > 0.001) {
      state.vel.y = lerp(state.vel.y, wish.y * targetSpeed, accel);
    } else {
      state.vel.y = lerp(state.vel.y, -0.18 - modifiers.bloodRatio * 0.14, Math.min(1, dt * 3.5));
    }

    const drainMult = modifiers.rageActive ? 0 : modifiers.energyDrainMult;
    if (state.dashing) {
      state.energy = Math.max(0, state.energy - dt * 28 * drainMult);
    } else if (wish.lengthSq() > 0.01 || ascendInput > 0) {
      state.energy = Math.max(0, state.energy - dt * 3.8 * drainMult);
    } else {
      state.energy = Math.max(0, state.energy - dt * 0.9 * drainMult);
    }
    if (state.energy <= 0) {
      state.energy = 0;
      state.energyDepleted = true;
      state.dashing = false;
    }

    if (env.hasFan) {
      const toFanX = state.pos.x - env.fanPos.x;
      const toFanZ = state.pos.z - env.fanPos.z;
      const fanDist = Math.hypot(toFanX, toFanZ);
      if (fanDist < 5.2 && state.pos.y < 3.0) {
        const fanStrength = (1 - fanDist / 5.2) * 6.5;
        state.vel.x += Math.sin(env.fanOscPivot.rotation.y) * fanStrength * dt;
        state.vel.z += Math.cos(env.fanOscPivot.rotation.y) * fanStrength * dt;
      }
    }

    if (env.isGustActive) {
      state.vel.addScaledVector(env.gustForce, dt * 1.9);
    }

    state.pos.addScaledVector(state.vel, dt);
    env.resolveBoundsAndObstacles(state.pos, 0.10);
    const maxFlightY = (env.bounds?.ceilingY ?? 16.7) - 0.12;
    state.pos.y = clamp(state.pos.y, LANDED_OFFSET, maxFlightY);

    const speed = state.vel.length();
    let nearHit = null;
    state.approachingSurface = false;

    const downHit = castSurfaceRay(state.pos, new THREE.Vector3(0, -1, 0), 0.45);
    const fwdHit = castSurfaceRay(state.pos, fwd, 0.38);

    if (downHit && (!fwdHit || downHit.distance <= fwdHit.distance)) {
      nearHit = downHit;
    } else if (fwdHit) {
      nearHit = fwdHit;
    }

    if (nearHit && nearHit.distance < 0.44) {
      state.approachingSurface = true;
    }

    const landingSpeedOk = speed < 5.6 || descendInput > 0 || state.energyDepleted;
    if (state.landingCooldown <= 0 && nearHit && nearHit.distance < 0.19 && landingSpeedOk) {
      state.landed = true;
      state.vel.set(0, 0, 0);
      state.landedNormal.copy(nearHit.normal);
      state.pos.copy(nearHit.point).addScaledVector(nearHit.normal, LANDED_OFFSET);
    } else if (state.landingCooldown <= 0 && state.pos.y <= LANDED_OFFSET + 0.005) {
      state.landed = true;
      state.vel.set(0, 0, 0);
      state.landedNormal.set(0, 1, 0);
      state.pos.y = LANDED_OFFSET;
    }

    const lateralSpeed = state.vel.dot(right);
    const targetRoll = clamp(-lateralSpeed * 0.052, -0.44, 0.44);
    const targetVisualPitch = clamp(state.pitch * 0.45 - state.vel.y * 0.03, -0.55, 0.55);
    state.visualRoll = lerp(state.visualRoll, targetRoll, Math.min(1, dt * 11));

    mosquito.bodyPivot.quaternion.slerp(new THREE.Quaternion(), Math.min(1, dt * 14));
    mosquito.root.position.copy(state.pos);
    mosquito.root.position.y += Math.sin(elapsed * 10) * 0.005;
    mosquito.root.rotation.order = 'YXZ';
    mosquito.root.rotation.set(targetVisualPitch, state.yaw, state.visualRoll);

    updateCamera(dt, mode);
    updateWindStreaks(dt, state.dashing, modifiers.rageActive);
  }

  function updateCamera(dt, mode) {
    computeForwardAndRight();

    const targetFov = state.dashing ? 68 : state.isBiting ? 52 : 58;
    state.fov = lerp(state.fov, targetFov, Math.min(1, dt * 9));
    if (Math.abs(camera.fov - state.fov) > 0.02) {
      camera.fov = state.fov;
      camera.updateProjectionMatrix();
    }

    const chaseBack = state.isBiting ? 1.24 : state.landed ? 0.88 : state.dashing ? 1.38 : 1.15;
    const chaseUp = state.isBiting ? 0.28 : state.landed ? 0.26 : 0.34;
    const sideOffset = state.isBiting ? 0.38 : 0;

    const camMaxY = (env.bounds?.ceilingY ?? 17.0) - 0.22;
    idealCam
      .copy(state.pos)
      .addScaledVector(fwd, -chaseBack)
      .addScaledVector(right, sideOffset)
      .addScaledVector(UP, chaseUp);
    idealCam.y = clamp(idealCam.y, 0.18, camMaxY);

    combinedCameraColliders.length = 0;
    for (const c of env.cameraColliders) {
      if (!c || c.userData?.isGround || c.userData?.isPlayerMosquito) continue;
      combinedCameraColliders.push(c);
    }
    for (const h of humansRef) {
      if (h.cameraMeshes) combinedCameraColliders.push(...h.cameraMeshes);
    }

    rayDir.subVectors(idealCam, state.pos);
    const idealDist = rayDir.length();
    let cameraObstructed = false;
    if (idealDist > 0.01) {
      rayDir.divideScalar(idealDist);
      raycaster.set(state.pos, rayDir);
      raycaster.near = 0.001;
      raycaster.far = idealDist;
      for (const collider of combinedCameraColliders) collider.updateWorldMatrix(true, false);
      const hits = raycaster.intersectObjects(combinedCameraColliders, false);
      if (hits.length > 0) {
        const hitDistance = hits[0].distance;
        const minSafeDistance = Math.min(0.14, hitDistance * 0.5);
        const safeDist = Math.max(minSafeDistance, hitDistance - Math.max(0.05, hitDistance * 0.08));
        idealCam.copy(state.pos).addScaledVector(rayDir, safeDist);
        cameraObstructed = true;
      }
    }

    const camSpring = 1 - Math.exp(-dt * 14);
    if (cameraObstructed) camPos.copy(idealCam);
    else camPos.lerp(idealCam, camSpring);

    const targetLook = state.isBiting
      ? wish.copy(state.pos).lerp(state.latchLookPos, 0.35)
      : wish.copy(state.pos).addScaledVector(fwd, 0.85).addScaledVector(UP, 0.04);
    camLook.lerp(targetLook, 1 - Math.exp(-dt * 18));

    camera.up.set(0, 1, 0);
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    const lateralSpeed = state.vel.dot(right);
    const targetCamRoll = state.landed || state.isBiting ? 0 : clamp(-lateralSpeed * 0.015, -0.1, 0.1);
    state.cameraRoll = lerp(state.cameraRoll, targetCamRoll, Math.min(1, dt * 8));
    camera.rotateZ(state.cameraRoll);

    if (mode === 'versus' && humanCamera && humansRef[0]) {
      updateHumanCamera(dt, humansRef[0]);
    }
  }

  function updateHumanCamera(dt, p2Human) {
    const uy = p2Human.ai.yaw;
    const ux = p2Human.root.position.x;
    const uz = p2Human.root.position.z;
    const camMaxY = (env.bounds?.ceilingY ?? 17.0) - 0.25;

    p2Origin.set(ux, 1.55, uz);
    p2CamDesired.set(
      ux - Math.sin(uy) * 3.4 + Math.cos(uy) * 0.46,
      Math.min(2.1, camMaxY),
      uz - Math.cos(uy) * 3.4 - Math.sin(uy) * 0.46
    );

    rayDir.subVectors(p2CamDesired, p2Origin);
    const d = rayDir.length();
    if (d > 0.01) {
      rayDir.divideScalar(d);
      raycaster.set(p2Origin, rayDir);
      raycaster.near = 0.001;
      raycaster.far = d;
      for (const collider of env.cameraColliders) collider.updateWorldMatrix(true, false);
      const hits = raycaster.intersectObjects(env.cameraColliders, false);
      if (hits.length > 0) {
        const hitDistance = hits[0].distance;
        const minSafeDistance = Math.min(0.35, hitDistance * 0.5);
        const safe = Math.max(minSafeDistance, hitDistance - 0.25);
        p2CamDesired.copy(p2Origin).addScaledVector(rayDir, safe);
        humanCamera.position.copy(p2CamDesired);
      } else {
        humanCamera.position.lerp(p2CamDesired, 1 - Math.exp(-dt * 12));
      }
    } else {
      humanCamera.position.lerp(p2CamDesired, 1 - Math.exp(-dt * 12));
    }

    p2LookTarget.set(ux + Math.sin(uy) * 3.2, 1.32, uz + Math.cos(uy) * 3.2);
    humanCamera.lookAt(p2LookTarget);
  }

  return {
    keys,
    touch,
    state,
    bindRuntimeChecks,
    setModifiers,
    bindMobileControls,
    setHumans,
    setSensitivity,
    getSensitivity,
    isPointerLocked,
    requestLock,
    releaseLockSilently,
    clearKeys,
    reset,
    update
  };
}
