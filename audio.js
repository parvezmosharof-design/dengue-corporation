/**
 * Procedural Dhaka Web Audio Synthesizer:
 * - Speed & blood-weight modulated wing buzz (softened by Stealth Wings upgrade)
 * - Proximity coil sizzle, Monsoon thunder rumble & wind gusts
 * - Ambient street CNG horn (paan-poon) & rickshaw bell (tun-tun)
 * - Racket telegraph, electric zap, bare-hand slap (chotash!), water splash,
 *   feeding heartbeat, egg-lay chime, and reward chime
 */
export function createAudioEngine() {
  let ctx = null;
  let master = null;

  let buzzOscA = null;
  let buzzOscB = null;
  let buzzLfo = null;
  let buzzGain = null;
  let buzzFilter = null;

  let sizzleGain = null;
  let ambienceGain = null;
  let ambienceFilter = null;
  let trafficGain = null;
  let trafficFilter = null;

  let heartbeatCooldown = 0;
  let streetCueTimer = 5.0;
  let thunderTimer = 9.0;
  let muted = false;
  let finaleNodes = null;

  function init() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.24;
      master.connect(ctx.destination);

      buzzOscA = ctx.createOscillator();
      buzzOscB = ctx.createOscillator();
      buzzOscA.type = 'sawtooth';
      buzzOscB.type = 'triangle';
      buzzOscA.frequency.value = 290;
      buzzOscB.frequency.value = 294;

      buzzFilter = ctx.createBiquadFilter();
      buzzFilter.type = 'bandpass';
      buzzFilter.frequency.value = 640;
      buzzFilter.Q.value = 1.4;

      buzzGain = ctx.createGain();
      buzzGain.gain.value = 0;

      buzzLfo = ctx.createOscillator();
      buzzLfo.frequency.value = 40;
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 44;
      buzzLfo.connect(lfoDepth);
      lfoDepth.connect(buzzOscA.frequency);
      lfoDepth.connect(buzzOscB.frequency);

      buzzOscA.connect(buzzFilter);
      buzzOscB.connect(buzzFilter);
      buzzFilter.connect(buzzGain);
      buzzGain.connect(master);

      buzzOscA.start();
      buzzOscB.start();
      buzzLfo.start();

      const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const sizzleSrc = ctx.createBufferSource();
      sizzleSrc.buffer = noiseBuf;
      sizzleSrc.loop = true;
      const sizzleFilter = ctx.createBiquadFilter();
      sizzleFilter.type = 'bandpass';
      sizzleFilter.frequency.value = 3400;
      sizzleFilter.Q.value = 1.8;
      sizzleGain = ctx.createGain();
      sizzleGain.gain.value = 0;
      sizzleSrc.connect(sizzleFilter);
      sizzleFilter.connect(sizzleGain);
      sizzleGain.connect(master);
      sizzleSrc.start();

      const windSrc = ctx.createBufferSource();
      windSrc.buffer = noiseBuf;
      windSrc.loop = true;
      ambienceFilter = ctx.createBiquadFilter();
      ambienceFilter.type = 'lowpass';
      ambienceFilter.frequency.value = 420;
      ambienceGain = ctx.createGain();
      ambienceGain.gain.value = 0;
      windSrc.connect(ambienceFilter);
      ambienceFilter.connect(ambienceGain);
      ambienceGain.connect(master);
      windSrc.start();

      const trafficSrc = ctx.createBufferSource();
      trafficSrc.buffer = noiseBuf;
      trafficSrc.loop = true;
      trafficFilter = ctx.createBiquadFilter();
      trafficFilter.type = 'lowpass';
      trafficFilter.frequency.value = 185;
      trafficGain = ctx.createGain();
      trafficGain.gain.value = 0;
      trafficSrc.connect(trafficFilter);
      trafficFilter.connect(trafficGain);
      trafficGain.connect(master);
      trafficSrc.start();
    }

    if (ctx && ctx.state === 'suspended') {
      try {
        const p = ctx.resume();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch {
        // Ignore autoplay block prior to user gesture
      }
    }
  }

  function tryInitPassive() {
    try {
      init();
    } catch {
      // Safe fallback when Web Audio is blocked pre-gesture
    }
    return Boolean(ctx && ctx.state === 'running');
  }

  async function unlock() {
    try {
      init();
      if (ctx && ctx.state === 'suspended') {
        await ctx.resume();
      }
    } catch {
      // Ignore if resume fails before gesture
    }
    return Boolean(ctx && ctx.state === 'running');
  }

  function isAudioSuspended() {
    return !ctx || ctx.state !== 'running';
  }

  function setMuted(nextMuted) {
    muted = Boolean(nextMuted);
    if (ctx && master) {
      master.gain.setTargetAtTime(muted ? 0 : 0.24, ctx.currentTime, 0.04);
    }
  }

  function isMuted() {
    return muted;
  }

  function playCNGHorn() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    // Classic two-tone Dhaka CNG "paan-poon"
    for (const [offset, f1, f2, dur] of [
      [0, 410, 520, 0.14],
      [0.2, 410, 520, 0.24]
    ]) {
      for (const freq of [f1, f2]) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + offset);
        const filt = ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.value = 950;
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(0.026, now + offset + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
        osc.connect(filt);
        filt.connect(g);
        g.connect(master);
        osc.start(now + offset);
        osc.stop(now + offset + dur + 0.02);
      }
    }
  }

  function playRickshawBell() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    // Crisp metallic "tun-tun!"
    for (const offset of [0, 0.16]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2250, now + offset);
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.05, now + offset + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.22);
      osc.connect(g);
      g.connect(master);
      osc.start(now + offset);
      osc.stop(now + offset + 0.24);
    }
  }

  function playThunder() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 1.6);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 0.7);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(160, now);
    lp.frequency.exponentialRampToValueAtTime(55, now + 1.5);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.15);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
    src.connect(lp);
    lp.connect(g);
    g.connect(master);
    src.start(now);
  }

  function update(dt, {
    active,
    paused,
    speed,
    landed,
    dashing,
    nearestCoilDist,
    feeding,
    gustActive,
    bloodRatio = 0,
    stealthTier = 0,
    theme = 'fuchka_street'
  }) {
    if (!ctx) return;
    const now = ctx.currentTime;

    if (!active || paused) {
      buzzGain.gain.setTargetAtTime(0, now, 0.08);
      sizzleGain.gain.setTargetAtTime(0, now, 0.08);
      ambienceGain.gain.setTargetAtTime(0, now, 0.15);
      trafficGain.gain.setTargetAtTime(0, now, 0.15);
      return;
    }

    const stealthAtten = Math.max(0.45, 1 - stealthTier * 0.16);
    const bellyPitchScale = 1 - bloodRatio * 0.18;

    const buzzTarget = landed ? 0 : Math.min(0.22, 0.045 + speed * 0.014 + (dashing ? 0.05 : 0)) * stealthAtten;
    const freqTarget = (landed ? 230 : 265 + speed * 17 + (dashing ? 85 : 0)) * bellyPitchScale;
    buzzOscA.frequency.setTargetAtTime(freqTarget, now, 0.06);
    buzzOscB.frequency.setTargetAtTime(freqTarget * 1.018, now, 0.06);
    buzzFilter.frequency.setTargetAtTime(540 + speed * 65, now, 0.08);
    buzzGain.gain.setTargetAtTime(buzzTarget, now, 0.06);

    const sizzleProximity = Math.max(0, 1 - nearestCoilDist / 7.0);
    sizzleGain.gain.setTargetAtTime(sizzleProximity * sizzleProximity * 0.15, now, 0.12);

    const baseAmbience = theme === 'farmgate_metro' ? 0.065 : theme === 'loadshedding_park' ? 0.04 : 0.032;
    ambienceGain.gain.setTargetAtTime(gustActive ? 0.13 : baseAmbience, now, 0.25);
    ambienceFilter.frequency.setTargetAtTime(gustActive ? 860 : (theme === 'farmgate_metro' ? 620 : 400), now, 0.25);
    const trafficLevel = theme === 'farmgate_metro' ? 0.028 : theme === 'rooftop_dusk' ? 0.009 : 0.019;
    trafficGain.gain.setTargetAtTime(trafficLevel, now, 0.65);
    trafficFilter.frequency.setTargetAtTime(theme === 'farmgate_metro' ? 230 : 185, now, 0.65);

    // Distant horns and bells accompany the traffic in street scenes and below the rooftop.
    if (['rooftop_dusk', 'fuchka_street', 'biriyani_goli', 'farmgate_metro'].includes(theme)) {
      streetCueTimer -= dt;
      if (streetCueTimer <= 0) {
        streetCueTimer = (theme === 'rooftop_dusk' ? 13 : 10) + Math.random() * 10;
        if (Math.random() < 0.42) playCNGHorn();
        else playRickshawBell();
      }
    }
    if (theme === 'farmgate_metro') {
      thunderTimer -= dt;
      if (thunderTimer <= 0) {
        thunderTimer = 8.5 + Math.random() * 7.5;
        playThunder();
      }
    }

    if (feeding) {
      heartbeatCooldown -= dt;
      if (heartbeatCooldown <= 0) {
        heartbeatCooldown = 0.34;
        playHeartbeatPulse();
      }
    } else {
      heartbeatCooldown = 0.02;
    }
  }

  function playHeartbeatPulse() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    for (const [offset, peak] of [[0, 0.44], [0.14, 0.30]]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(76, now + offset);
      osc.frequency.exponentialRampToValueAtTime(36, now + offset + 0.12);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(peak, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now + offset);
      osc.stop(now + offset + 0.15);
    }
  }

  function playChargeTelegraph(duration = 0.9) {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const dur = Math.min(duration, 1.4);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(360, now + dur);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + dur * 0.65);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playZap() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.19);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.22);

    const burstLen = Math.floor(ctx.sampleRate * 0.12);
    const buf = ctx.createBuffer(1, burstLen, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < burstLen; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / burstLen);
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.28, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    noise.connect(hp);
    hp.connect(ng);
    ng.connect(master);
    noise.start(now);
  }

  function playSlap() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    // Sharp bare-hand "chotash!" slap crack + cheek/palm thump
    const len = Math.floor(ctx.sampleRate * 0.09);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1450;
    bp.Q.value = 0.9;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.45, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(now);

    const thump = ctx.createOscillator();
    const tg = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(160, now);
    thump.frequency.exponentialRampToValueAtTime(48, now + 0.08);
    tg.gain.setValueAtTime(0.32, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    thump.connect(tg);
    tg.connect(master);
    thump.start(now);
    thump.stop(now + 0.1);
  }

  function playSplash() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.34);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.2);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(950, now);
    bp.frequency.exponentialRampToValueAtTime(340, now + 0.32);
    bp.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(now);
  }

  function playEggLayChime() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const start = now + i * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.24, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
      osc.connect(gain);
      gain.connect(master);
      osc.start(start);
      osc.stop(start + 0.48);
    });
  }

  function playRewardChime() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    for (const [offset, freq] of [[0, 740], [0.07, 1108.73]]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.22, now + offset + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.28);
      osc.connect(g);
      g.connect(master);
      osc.start(now + offset);
      osc.stop(now + offset + 0.3);
    }
  }

  function playBloodMatchChime() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    for (const [offset, frequency] of [[0, 659.25], [0.09, 783.99], [0.18, 1046.5]]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(frequency, now + offset);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.16, now + offset + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.32);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now + offset);
      osc.stop(now + offset + 0.34);
    }
  }

  function playNewsJingle() {
    init();
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    // Broadcast TV bulletin stinger: crisp D-major fanfare chord sweep
    const stabs = [
      [0.0, 587.33, 0.16, 0.24],
      [0.11, 739.99, 0.16, 0.24],
      [0.22, 880.0, 0.20, 0.28],
      [0.36, 1174.66, 0.55, 0.30]
    ];
    for (const [offset, freq, dur, peak] of stabs) {
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      sub.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + offset);
      sub.frequency.setValueAtTime(freq * 0.5, now + offset);
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(peak, now + offset + 0.018);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
      osc.connect(g);
      sub.connect(g);
      g.connect(master);
      osc.start(now + offset);
      sub.start(now + offset);
      osc.stop(now + offset + dur + 0.03);
      sub.stop(now + offset + dur + 0.03);
    }
  }

  function playBossSiren() {
    init();
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    // Two urgent low fogging-squad warning siren pulses
    for (const startOff of [0.0, 0.44]) {
      const osc = ctx.createOscillator();
      const filt = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(165, now + startOff);
      osc.frequency.linearRampToValueAtTime(310, now + startOff + 0.18);
      osc.frequency.linearRampToValueAtTime(150, now + startOff + 0.38);

      filt.type = 'lowpass';
      filt.frequency.value = 680;
      filt.Q.value = 2.2;

      g.gain.setValueAtTime(0.001, now + startOff);
      g.gain.linearRampToValueAtTime(0.28, now + startOff + 0.05);
      g.gain.exponentialRampToValueAtTime(0.001, now + startOff + 0.39);

      osc.connect(filt);
      filt.connect(g);
      g.connect(master);
      osc.start(now + startOff);
      osc.stop(now + startOff + 0.42);
    }
  }

  function playRageTrigger() {
    init();
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    // Fierce sub-bass synth growl + power surge
    const sub = ctx.createOscillator();
    const saw = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    const g = ctx.createGain();

    sub.type = 'sine';
    saw.type = 'sawtooth';
    sub.frequency.setValueAtTime(110, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.62);
    saw.frequency.setValueAtTime(165, now);
    saw.frequency.exponentialRampToValueAtTime(64, now + 0.62);

    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(920, now);
    filt.frequency.exponentialRampToValueAtTime(180, now + 0.62);
    filt.Q.value = 4.2;

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.42, now + 0.035);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    sub.connect(filt);
    saw.connect(filt);
    filt.connect(g);
    g.connect(master);

    sub.start(now);
    saw.start(now);
    sub.stop(now + 0.68);
    saw.stop(now + 0.68);
  }

  function startFinaleChorus() {
    init();
    stopFinaleChorus();
    if (!ctx || !master) return;
    const now = ctx.currentTime;

    const chorusGain = ctx.createGain();
    chorusGain.gain.setValueAtTime(0.001, now);
    chorusGain.connect(master);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.Q.value = 0.85;
    filter.connect(chorusGain);

    // Layered harmonic mosquito swarm frequencies (bass pulse + harmonic wings)
    const freqs = [110, 220, 293.66, 331.4, 443.2];
    const oscs = freqs.map((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx < 2 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.connect(filter);
      osc.start(now);
      return { osc, baseFreq: f };
    });

    const lfo = ctx.createOscillator();
    lfo.frequency.setValueAtTime(14, now);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(18, now);
    lfo.connect(lfoGain);
    for (const o of oscs) lfoGain.connect(o.osc.frequency);
    lfo.start(now);

    finaleNodes = { chorusGain, filter, oscs, lfo, lfoGain };
  }

  function updateFinaleChorus(t) {
    if (!ctx || !finaleNodes) return;
    const now = ctx.currentTime;
    const { chorusGain, filter, oscs } = finaleNodes;

    if (t < 3.5) {
      // Phase 1: Tense low hum
      const p = Math.min(1, t / 3.5);
      chorusGain.gain.setTargetAtTime(0.06 + p * 0.08, now, 0.08);
      filter.frequency.setTargetAtTime(340 + p * 260, now, 0.1);
    } else if (t < 8.0) {
      // Phase 2: Vortex eruption swell!
      const p = (t - 3.5) / 4.5;
      chorusGain.gain.setTargetAtTime(0.14 + p * 0.22, now, 0.08);
      filter.frequency.setTargetAtTime(600 + p * 900, now, 0.08);
      oscs.forEach((o, idx) => {
        o.osc.frequency.setTargetAtTime(o.baseFreq * (1 + p * (idx >= 2 ? 0.35 : 0.12)), now, 0.1);
      });
    } else {
      // Phase 3: Skyline swarm symphony + fade tail near 12s
      const tail = Math.max(0.05, 1 - Math.max(0, t - 10.8) / 1.2);
      chorusGain.gain.setTargetAtTime(0.32 * tail, now, 0.1);
      filter.frequency.setTargetAtTime(1250, now, 0.12);
    }
  }

  function stopFinaleChorus() {
    if (!finaleNodes) return;
    const { chorusGain, filter, oscs, lfo, lfoGain } = finaleNodes;
    try {
      for (const o of oscs) {
        o.osc.stop();
        o.osc.disconnect();
      }
      lfo.stop();
      lfo.disconnect();
      lfoGain.disconnect();
      filter.disconnect();
      chorusGain.disconnect();
    } catch {
      // Ignore already-stopped audio nodes
    }
    finaleNodes = null;
  }

  function playBiteSip() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.11);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  function playSwatMiss() {
    if (!ctx || muted) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.18);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      ch[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(750, now);
    bp.frequency.exponentialRampToValueAtTime(260, now + 0.17);
    bp.Q.value = 1.3;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(now);
  }

  function playIntroStamp() {
    if (!ctx || ctx.state !== 'running' || muted) return;
    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const g = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(102, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.36);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    sub.connect(g);
    g.connect(master);
    sub.start(now);
    sub.stop(now + 0.42);
  }

  function playChatPop(isRight = false) {
    if (!ctx || ctx.state !== 'running' || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const fStart = isRight ? 640 : 480;
    const fEnd = isRight ? 920 : 710;
    osc.frequency.setValueAtTime(fStart, now);
    osc.frequency.exponentialRampToValueAtTime(fEnd, now + 0.065);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.014);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  function playIntroWhoosh() {
    if (!ctx || ctx.state !== 'running' || muted) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.44);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(240, now);
    bp.frequency.exponentialRampToValueAtTime(1600, now + 0.4);
    bp.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.01, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(now);
  }

  return {
    init,
    tryInitPassive,
    unlock,
    isAudioSuspended,
    setMuted,
    isMuted,
    update,
    playChargeTelegraph,
    playZap,
    playSlap,
    playSwatMiss,
    playBiteSip,
    playSplash,
    playEggLayChime,
    playRewardChime,
    playBloodMatchChime,
    playNewsJingle,
    playBossSiren,
    playRageTrigger,
    playIntroStamp,
    playChatPop,
    playIntroWhoosh,
    startFinaleChorus,
    updateFinaleChorus,
    stopFinaleChorus
  };
}
