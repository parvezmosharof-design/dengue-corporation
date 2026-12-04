import * as THREE from 'three';
import { UPGRADE_CATALOG, SKIN_CATALOG } from './levels.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SAVE_KEY = 'mosquito_dhaka_save_v1';

function defaultSave() {
  return {
    bp: 0,
    upgrades: { stealth: 0, mask: 0, proboscis: 0, stamina: 0 },
    unlockedSkins: ['classic'],
    equippedSkin: 'classic',
    endlessBest: { bestTime: 0, highScore: 0 },
    totalEggsLaid: 0,
    finaleUnlocked: false
  };
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw);
    const base = defaultSave();
    return {
      bp: Number(parsed.bp) || 0,
      upgrades: { ...base.upgrades, ...(parsed.upgrades || {}) },
      unlockedSkins: Array.isArray(parsed.unlockedSkins) ? parsed.unlockedSkins : ['classic'],
      equippedSkin: parsed.equippedSkin || 'classic',
      endlessBest: { ...base.endlessBest, ...(parsed.endlessBest || {}) },
      totalEggsLaid: Number(parsed.totalEggsLaid) || 0,
      finaleUnlocked: Boolean(parsed.finaleUnlocked)
    };
  } catch {
    return defaultSave();
  }
}

function formatSecs(secs) {
  const s = Math.max(0, Math.floor(secs));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

/**
 * Manages HUD meters, crosshair bite & troll rings, projected Bengali speech bubbles,
 * localStorage progression, Upgrade Shop & Skins modal, mute toggle, and result headlines.
 */
export function createUI() {
  const $ = (id) => document.getElementById(id);

  const el = {
    loading: $('loading'),
    menu: $('menu'),
    bpBalance: $('bpBalance'),
    endlessBestBadge: $('endlessBestBadge'),
    levelSelect: $('levelSelect'),
    modeSelect: $('modeSelect'),
    playBtn: $('playBtn'),
    shopBtn: $('shopBtn'),
    watchIntroBtn: $('watchIntroBtn'),
    watchFinaleBtn: $('watchFinaleBtn'),
    finaleBanner: $('finaleBanner'),
    finaleBannerText: $('finaleBannerText'),

    introVideoOverlay: $('introVideoOverlay'),
    introVideo: $('introVideo'),
    introUnmuteBtn: $('introUnmuteBtn'),
    introSubtitle: $('introSubtitle'),
    introSkipBtn: $('introSkipBtn'),

    shopOverlay: $('shopOverlay'),
    shopBp: $('shopBp'),
    shopCloseBtn: $('shopCloseBtn'),
    upgradeList: $('upgradeList'),
    skinList: $('skinList'),

    hud: $('hud'),
    bubbleLayer: $('bubbleLayer'),
    objective: $('objective'),
    endlessBadge: $('endlessBadge'),
    muteBtn: $('muteBtn'),
    timer: $('timer'),
    hpText: $('hpText'),
    hpBar: $('hpBar'),
    energyText: $('energyText'),
    energyBar: $('energyBar'),
    bloodText: $('bloodText'),
    bloodBar: $('bloodBar'),

    sensitivity: $('sensitivity'),
    sensitivityValue: $('sensitivityValue'),
    pauseSensitivity: $('pauseSensitivity'),
    pauseSensitivityValue: $('pauseSensitivityValue'),

    crosshair: $('crosshair'),
    crosshairRing: $('crosshairRing'),
    trollRing: $('trollRing'),
    actionPrompt: $('actionPrompt'),
    toast: $('toast'),
    hint: $('hint'),
    smokeOverlay: $('smokeOverlay'),
    damageOverlay: $('damageOverlay'),
    splitOverlay: $('splitOverlay'),

    mobile: $('mobile'),
    stick: $('stick'),
    nub: $('nub'),
    holdButtons: document.querySelectorAll('[data-hold]'),

    pause: $('pause'),
    resumeBtn: $('resumeBtn'),
    pauseRestartBtn: $('pauseRestartBtn'),
    pauseMenuBtn: $('pauseMenuBtn'),

    newsScreen: $('newsScreen'),
    newsArtwork: $('newsArtwork'),
    newsTickerTrack: $('newsTickerTrack'),
    newsHeadlineStatic: $('newsHeadlineStatic'),
    newsContinueBtn: $('newsContinueBtn'),
    newsNextBtn: $('newsNextBtn'),

    bossAlert: $('bossAlert'),
    bossStartBtn: $('bossStartBtn'),

    result: $('result'),
    resultTag: $('resultTag'),
    resultTitle: $('resultTitle'),
    resultCopy: $('resultCopy'),
    bpEarnedBanner: $('bpEarnedBanner'),
    victoryPosterWrap: $('victoryPosterWrap'),
    victoryPosterCaption: $('victoryPosterCaption'),
    resultStats: $('resultStats'),
    nextLevelBtn: $('nextLevelBtn'),
    againBtn: $('againBtn'),
    menuBtn: $('menuBtn')
  };

  let save = loadSave();
  let toastTimeout = null;
  let damageFlash = 0;

  const RING_CIRC = 2 * Math.PI * 18;
  const TROLL_CIRC = 2 * Math.PI * 24;
  if (el.crosshairRing) {
    el.crosshairRing.style.strokeDasharray = `${RING_CIRC}`;
    el.crosshairRing.style.strokeDashoffset = `${RING_CIRC}`;
  }
  if (el.trollRing) {
    el.trollRing.style.strokeDasharray = `${TROLL_CIRC}`;
    el.trollRing.style.strokeDashoffset = `${TROLL_CIRC}`;
  }

  // Reusable projected speech bubble elements
  const bubblePool = [];
  const projVec = new THREE.Vector3();

  function persist() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch {
      // Ignore storage quota errors
    }
    refreshWalletBadges();
  }

  function refreshWalletBadges() {
    if (el.bpBalance) el.bpBalance.textContent = String(save.bp);
    if (el.shopBp) el.shopBp.textContent = String(save.bp);
    if (el.endlessBestBadge) {
      el.endlessBestBadge.textContent = `Endless Best: ${formatSecs(save.endlessBest.bestTime)} · ${save.endlessBest.highScore} pts`;
    }
    if (el.watchFinaleBtn) {
      el.watchFinaleBtn.style.display = save.finaleUnlocked ? 'block' : 'none';
    }
  }

  function awardBP(amount) {
    save.bp = Math.max(0, save.bp + Math.round(amount));
    persist();
  }

  function incrementTotalEggs(count = 1) {
    save.totalEggsLaid = Math.max(0, (save.totalEggsLaid || 0) + count);
    persist();
    return save.totalEggsLaid;
  }

  function unlockFinale() {
    save.finaleUnlocked = true;
    persist();
  }

  function getTotalEggsLaid() {
    return save.totalEggsLaid || 0;
  }

  function isFinaleUnlocked() {
    return Boolean(save.finaleUnlocked);
  }

  function recordEndless(timeSec, score) {
    if (timeSec > save.endlessBest.bestTime) save.endlessBest.bestTime = Math.floor(timeSec);
    if (score > save.endlessBest.highScore) save.endlessBest.highScore = Math.floor(score);
    persist();
  }

  function getModifiers() {
    const u = save.upgrades;
    return {
      stealthTier: u.stealth || 0,
      alertRadiusMult: Math.max(0.55, 1 - (u.stealth || 0) * 0.10),
      smokeDpsMult: Math.max(0.35, 1 - (u.mask || 0) * 0.18),
      biteDuration: Number((0.80 - (u.proboscis || 0) * (0.40 / 3)).toFixed(2)),
      energyDrainMult: Math.pow(0.88, u.stamina || 0),
      rechargeMult: 1 + (u.stamina || 0) * 0.22,
      equippedSkin: save.equippedSkin
    };
  }

  function renderShop({ onPurchase, onSkinSelect }) {
    refreshWalletBadges();

    if (el.upgradeList) {
      el.upgradeList.innerHTML = '';
      for (const upg of UPGRADE_CATALOG) {
        const tier = save.upgrades[upg.id] || 0;
        const maxed = tier >= upg.maxLevel;
        const cost = maxed ? 0 : upg.costs[tier];
        const canAfford = !maxed && save.bp >= cost;

        const row = document.createElement('div');
        row.className = 'shop-item';

        const info = document.createElement('div');
        const pips = Array.from({ length: upg.maxLevel }, (_, idx) => `<i class="${idx < tier ? 'on' : ''}"></i>`).join('');
        info.innerHTML = `<b>${upg.name} (Lv ${tier}/${upg.maxLevel})</b><small>${upg.desc}</small><div class="tier-pips">${pips}</div>`;

        const btn = document.createElement('button');
        btn.className = 'shop-action-btn';
        btn.textContent = maxed ? 'MAXED' : `Unlock · ${cost} BP`;
        btn.disabled = maxed || !canAfford;
        btn.addEventListener('click', () => {
          if (maxed || save.bp < cost) return;
          save.bp -= cost;
          save.upgrades[upg.id] = tier + 1;
          persist();
          onPurchase?.();
          renderShop({ onPurchase, onSkinSelect });
        });

        row.appendChild(info);
        row.appendChild(btn);
        el.upgradeList.appendChild(row);
      }
    }

    if (el.skinList) {
      el.skinList.innerHTML = '';
      for (const sk of SKIN_CATALOG) {
        const unlocked = save.unlockedSkins.includes(sk.id);
        const equipped = save.equippedSkin === sk.id;
        const canAfford = save.bp >= sk.cost;

        const row = document.createElement('div');
        row.className = `shop-item ${equipped ? 'active-skin' : ''}`;

        const info = document.createElement('div');
        info.innerHTML = `<b>${sk.name}</b><small>${sk.desc}</small>`;

        const btn = document.createElement('button');
        btn.className = `shop-action-btn ${equipped ? 'equipped' : ''}`;
        if (equipped) {
          btn.textContent = 'Equipped';
          btn.disabled = true;
        } else if (unlocked) {
          btn.textContent = 'Equip';
        } else {
          btn.textContent = `Unlock · ${sk.cost} BP`;
          btn.disabled = !canAfford;
        }

        btn.addEventListener('click', () => {
          if (!unlocked) {
            if (save.bp < sk.cost) return;
            save.bp -= sk.cost;
            save.unlockedSkins.push(sk.id);
            onPurchase?.();
          }
          save.equippedSkin = sk.id;
          persist();
          onSkinSelect?.(sk.id);
          renderShop({ onPurchase, onSkinSelect });
        });

        row.appendChild(info);
        row.appendChild(btn);
        el.skinList.appendChild(row);
      }
    }
  }

  function bindShop({ onPurchase, onSkinSelect }) {
    if (el.shopBtn) {
      el.shopBtn.addEventListener('click', () => {
        renderShop({ onPurchase, onSkinSelect });
        el.shopOverlay.style.display = 'flex';
      });
    }
    if (el.shopCloseBtn) {
      el.shopCloseBtn.addEventListener('click', () => {
        el.shopOverlay.style.display = 'none';
      });
    }
    refreshWalletBadges();
  }

  function showToast(msg, variant = 'default') {
    if (!el.toast) return;
    el.toast.textContent = msg;
    el.toast.classList.toggle('crimson', variant === 'crimson');
    el.toast.style.opacity = '1';
    el.toast.style.transform = 'translate(-50%, 0)';
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      el.toast.style.opacity = '0';
      el.toast.style.transform = 'translate(-50%, -10px)';
    }, variant === 'crimson' ? 3200 : 2400);
  }

  function triggerDamageFlash() {
    damageFlash = 1;
  }

  function syncSensitivityDisplay(val, onChange) {
    const formatted = Number(val).toFixed(4).replace(/0+$/, '').replace(/\.$/, '');
    if (el.sensitivity) {
      el.sensitivity.value = String(val);
      el.sensitivityValue.value = formatted;
    }
    if (el.pauseSensitivity) {
      el.pauseSensitivity.value = String(val);
      el.pauseSensitivityValue.value = formatted;
    }
    onChange?.(Number(val));
  }

  function bindSensitivity(onChange) {
    if (el.sensitivity) {
      el.sensitivity.addEventListener('input', () => syncSensitivityDisplay(el.sensitivity.value, onChange));
    }
    if (el.pauseSensitivity) {
      el.pauseSensitivity.addEventListener('input', () => syncSensitivityDisplay(el.pauseSensitivity.value, onChange));
    }
  }

  function bindMuteButton(onToggle) {
    if (!el.muteBtn) return;
    el.muteBtn.addEventListener('click', () => {
      const next = onToggle?.();
      el.muteBtn.textContent = next ? '🔇' : '🔊';
    });
  }

  function setScreenState(screen) {
    if (el.loading) el.loading.style.display = 'none';
    if (el.introVideoOverlay && screen !== 'intro') {
      el.introVideoOverlay.style.display = 'none';
      el.introVideoOverlay.classList.remove('fading');
    }
    el.menu.style.display = screen === 'menu' ? 'flex' : 'none';
    if (screen !== 'menu' && el.shopOverlay) el.shopOverlay.style.display = 'none';
    el.hud.style.display = screen === 'playing' || screen === 'paused' ? 'block' : 'none';
    el.pause.style.display = screen === 'paused' ? 'flex' : 'none';
    if (el.newsScreen) el.newsScreen.style.display = screen === 'news' ? 'flex' : 'none';
    if (el.bossAlert) el.bossAlert.style.display = screen === 'boss_brief' ? 'flex' : 'none';
    el.result.style.display = screen === 'result' ? 'flex' : 'none';
    if (el.finaleBanner && screen !== 'finale') el.finaleBanner.style.display = 'none';
    if (screen !== 'playing') {
      if (el.smokeOverlay) el.smokeOverlay.style.opacity = '0';
      if (el.damageOverlay) el.damageOverlay.style.opacity = '0';
      for (const b of bubblePool) b.style.display = 'none';
    }
  }

  function showNewsBroadcast(levelId) {
    const isWard = levelId >= 3;
    const imgPath = isWard ? './assets/hospital_ward.jpg.jpg' : './assets/hospital_veranda.jpg.jpg';
    const tickerText = isWard
      ? 'জরুরি সংবাদ: ঢাকায় ভয়াবহ রূপ নিচ্ছে মশার তাণ্ডব, হাসপাতালের ওয়ার্ডে জায়গা না পেয়ে আতঙ্কে মানুষ!'
      : 'ব্রেকিং নিউজ: এক প্রতিশোধপরায়ণ এডিস মশার কামড়ে ঢাকার হাসপাতালে রোগীর উপচে পড়া ভিড়, বারান্দায় মশারি টানিয়ে চলছে চিকিৎসা!';

    if (el.newsArtwork) el.newsArtwork.src = imgPath;
    if (el.newsTickerTrack) {
      el.newsTickerTrack.textContent = `${tickerText}   •   ${tickerText}`;
      // Restart smooth ticker scroll cleanly from right edge
      el.newsTickerTrack.style.animation = 'none';
      void el.newsTickerTrack.offsetWidth;
      el.newsTickerTrack.style.animation = '';
    }
    if (el.newsHeadlineStatic) el.newsHeadlineStatic.textContent = tickerText;
    setScreenState('news');
  }

  function showBossAlert() {
    setScreenState('boss_brief');
  }

  function showFinaleBanner(show, totalEggs, subText = '') {
    if (!el.finaleBanner || !el.finaleBannerText) return;
    el.finaleBanner.style.display = show ? 'block' : 'none';
    if (show) {
      const displayEggs = Math.max(1, totalEggs || 0);
      el.finaleBannerText.textContent = subText ||
        `মিশন কমপ্লিট! মোট ডিম: ${displayEggs}টি ➔ ${displayEggs * 250}+ নতুন মশার বাচ্চা পুরো ঢাকায় ছড়িয়ে পড়েছে!`;
    }
  }

  function setupForMode(mode, levelConfig) {
    el.splitOverlay.style.display = mode === 'versus' ? 'block' : 'none';
    el.endlessBadge.style.display = mode === 'endless' ? 'block' : 'none';
    el.mobile.style.display = window.innerWidth < 700 ? 'flex' : 'none';

    if (mode === 'solo') {
      el.objective.textContent = `LV ${levelConfig.id} · ${levelConfig.shortName}: Bite exposed skin, then lay eggs (${levelConfig.requiredBreedingSpots} spot${levelConfig.requiredBreedingSpots > 1 ? 's' : ''}).`;
      el.hint.textContent =
        'WASD fly · Space/C up/down · Shift dash · Right-Click (or E) — One-tap bite / lay eggs · Hover ear 1.5s to TROLL · ESC pause';
    } else if (mode === 'endless') {
      el.objective.textContent = 'ENDLESS CHAOS: Bite & lay eggs in respawning pots! Waves speed up every 45s.';
      el.hint.textContent =
        'WASD fly · Right-Click (or E) bite / lay eggs · Hover near Uncle’s ear 1.5s for +25 BP TROLL stun!';
    } else {
      el.objective.textContent = '1v1 LOCAL: Mosquito needs 3 bites or 2:00 survival · Uncle swats 3× or cleans all pots';
      el.hint.textContent =
        'P1 Mosquito: WASD + Space/C + Shift + Right-Click/E + Mouse/Q-R  |  P2 Uncle: Arrows + Enter/R-Shift swat + R-Ctrl clean';
    }
  }

  function updateSpeechBubbles(humans, camera, isSplitScreen) {
    if (!el.bubbleLayer) return;

    while (bubblePool.length < humans.length) {
      const div = document.createElement('div');
      div.className = 'comic-bubble';
      div.style.display = 'none';
      el.bubbleLayer.appendChild(div);
      bubblePool.push(div);
    }

    const viewW = isSplitScreen ? window.innerWidth * 0.5 : window.innerWidth;
    const viewH = window.innerHeight;

    for (let i = 0; i < bubblePool.length; i++) {
      const div = bubblePool[i];
      const h = humans[i];
      if (!h || h.ai.speechTimer <= 0 || !h.ai.speechText) {
        div.style.display = 'none';
        continue;
      }

      h.getHeadWorldPos(projVec);
      projVec.y += 0.42;
      projVec.project(camera);

      // Hide if behind camera
      if (projVec.z > 1) {
        div.style.display = 'none';
        continue;
      }

      const sx = clamp((projVec.x * 0.5 + 0.5) * viewW, 75, viewW - 75);
      const sy = clamp((-projVec.y * 0.5 + 0.5) * viewH, 55, viewH - 55);
      div.textContent = h.ai.speechText;
      div.style.left = `${sx}px`;
      div.style.top = `${sy}px`;
      div.style.display = 'block';
    }
  }

  function updateHUD(dt, data) {
    const {
      mode,
      levelConfig,
      hp,
      energy,
      energyDepleted,
      blood,
      bites,
      swats,
      eggsLaid,
      requiredBreedingSpots,
      landed,
      isBiting,
      timer,
      activeUnlaidCount,
      actionLabel,
      actionProgress,
      trollProgress,
      smokeExposure,
      invulnTimer,
      gustActive,
      rageTimer = 0,
      endlessWave,
      endlessScore
    } = data;

    el.hpText.textContent = `${Math.round(hp)}%`;
    el.hpBar.style.width = `${clamp(hp, 0, 100)}%`;

    el.energyText.textContent = rageTimer > 0
      ? `∞ RAGE (${rageTimer.toFixed(1)}s)`
      : energyDepleted
        ? 'DEPLETED · LAND!'
        : landed
          ? `${Math.round(energy)}% (RECHARGING)`
          : `${Math.round(energy)}%`;
    el.energyBar.style.width = `${clamp(energy, 0, 100)}%`;
    el.energyBar.classList.toggle('depleted', energyDepleted && rageTimer <= 0);

    el.bloodText.textContent = mode === 'versus' ? `${bites}/3 BITES` : `${Math.round(blood)}%`;
    el.bloodBar.style.width = `${clamp(mode === 'versus' ? (bites / 3) * 100 : blood, 0, 100)}%`;

    const safeT = Math.max(0, timer);
    el.timer.textContent = formatSecs(safeT);
    el.timer.classList.toggle('urgent', mode !== 'endless' && safeT <= 30);

    if (mode === 'endless') {
      el.endlessBadge.textContent = `WAVE ${endlessWave} · ${endlessScore} PTS`;
      el.objective.textContent =
        blood >= 100
          ? `BLOOD FULL! Right-Click near a BREEDING SPOT (+40 BP) · Eggs Laid: ${eggsLaid}`
          : `ENDLESS WAVE ${endlessWave} · Right-Click skin to Bite (+15 BP) or Ear-Buzz Troll (+25 BP)!`;
    } else if (mode === 'solo') {
      const gustTag = gustActive ? ' · 🌬️ MONSOON GUST!' : '';
      const rageTag = rageTimer > 0 ? ` · 🔥 RAGE ${rageTimer.toFixed(1)}s` : '';
      if (blood >= 100) {
        el.objective.textContent = `BLOOD FULL! Right-Click (or E) near a BREEDING SPOT · Eggs Laid: ${eggsLaid}/${requiredBreedingSpots} (${activeUnlaidCount} pots open)${gustTag}${rageTag}`;
      } else {
        el.objective.textContent = `LV ${levelConfig.id} (${levelConfig.difficulty}) · Right-Click (or E) exposed skin to Bite! · Eggs: ${eggsLaid}/${requiredBreedingSpots}${gustTag}${rageTag}`;
      }
    } else {
      el.objective.textContent = `1v1 LOCAL · P1 Bites: ${bites}/3 · Swats taken: ${swats}/3 · Active spots: ${activeUnlaidCount}`;
    }

    const prog = clamp(actionProgress || 0, 0, 1);
    if (el.crosshairRing) {
      el.crosshairRing.style.strokeDashoffset = `${RING_CIRC * (1 - prog)}`;
      el.crosshairRing.style.opacity = prog > 0.01 ? '1' : '0.25';
    }

    const tProg = clamp(trollProgress || 0, 0, 1);
    if (el.trollRing) {
      el.trollRing.style.strokeDashoffset = `${TROLL_CIRC * (1 - tProg)}`;
      el.trollRing.style.opacity = tProg > 0.02 ? '1' : '0';
    }

    if (el.actionPrompt) {
      if (tProg > 0.05) {
        el.actionPrompt.textContent = `Bzzzz... TROLL! ${Math.round(tProg * 100)}%`;
        el.actionPrompt.style.opacity = '1';
      } else if (actionLabel) {
        el.actionPrompt.textContent = actionLabel;
        el.actionPrompt.style.opacity = '1';
      } else {
        el.actionPrompt.style.opacity = '0';
      }
    }

    el.crosshair.style.opacity =
      isBiting
        ? '0.95'
        : invulnTimer > 0 && Math.floor(invulnTimer * 12) % 2 === 0
          ? '0.25'
          : '0.85';

    if (el.smokeOverlay) {
      const s = clamp(smokeExposure, 0, 1);
      el.smokeOverlay.style.opacity = `${(s * 0.85).toFixed(3)}`;
      el.smokeOverlay.classList.toggle('coughing', s > 0.15);
    }

    if (damageFlash > 0) {
      damageFlash = Math.max(0, damageFlash - dt * 2.8);
      if (el.damageOverlay) {
        el.damageOverlay.style.opacity = `${(damageFlash * 0.72).toFixed(3)}`;
      }
    }
  }

  function showResult({ win, mode, levelId, hasNextLevel, funnyTitle, reason, bpEarned, stats, showVictoryPoster = false, totalEggs = 0 }) {
    setScreenState('result');
    el.resultTag.textContent =
      mode === 'endless'
        ? 'ENDLESS DHAKA CHAOS — REPORT'
        : win
          ? 'SURVIVAL REPORT — VICTORY'
          : 'SURVIVAL REPORT — DEFEAT';
    el.resultTitle.textContent = funnyTitle;
    el.resultCopy.textContent = reason;

    if (el.bpEarnedBanner) {
      el.bpEarnedBanner.textContent = `🩸 +${bpEarned} Blood Points Earned (Total: ${save.bp} BP)`;
    }

    if (el.victoryPosterWrap) {
      el.victoryPosterWrap.style.display = showVictoryPoster ? 'block' : 'none';
      if (showVictoryPoster && el.victoryPosterCaption) {
        const displayEggs = Math.max(1, totalEggs || 0);
        el.victoryPosterCaption.textContent =
          `মোট ডিম: ${displayEggs}টি • আকাশে উড়েছে: ${(displayEggs * 250).toLocaleString()}+ নতুন মশার বাচ্চা!`;
      }
    }

    if (el.nextLevelBtn) {
      el.nextLevelBtn.style.display = win && mode === 'solo' && hasNextLevel ? 'block' : 'none';
    }

    if (el.resultStats && stats) {
      el.resultStats.innerHTML = `
        <div class="rstat"><span>Time</span><b>${stats.elapsedText}</b></div>
        <div class="rstat"><span>Eggs / Bites</span><b>${stats.eggsText}</b></div>
        <div class="rstat"><span>Health Left</span><b>${stats.hpText}</b></div>
        <div class="rstat"><span>${mode === 'endless' ? 'Score' : 'Breeding Pots'}</span><b>${stats.fourthText}</b></div>
      `;
    }
  }

  return {
    el,
    getModifiers,
    awardBP,
    incrementTotalEggs,
    unlockFinale,
    getTotalEggsLaid,
    isFinaleUnlocked,
    showFinaleBanner,
    recordEndless,
    bindShop,
    bindMuteButton,
    showToast,
    triggerDamageFlash,
    bindSensitivity,
    setScreenState,
    showNewsBroadcast,
    showBossAlert,
    setupForMode,
    updateSpeechBubbles,
    updateHUD,
    showResult
  };
}
