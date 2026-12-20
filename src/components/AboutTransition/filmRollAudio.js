/**
 * Procedural Web Audio synthesizer for realistic 35mm analog film roll transitions.
 * Produces tactile sprocket-advance clicks (velocity-reactive), celluloid flutter,
 * and a crisp projector gate-latch + warm pop when the About section opens.
 */

let audioCtx = null;
let noiseBuffer = null;
let unlockBound = false;
let stateListenersBound = false;
const audioStateListeners = new Set();

function notifyAudioState() {
  const running = Boolean(audioCtx && audioCtx.state === 'running');
  audioStateListeners.forEach((cb) => {
    try {
      cb(running);
    } catch {
      // Ignore listener errors
    }
  });
}

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (!stateListenersBound && typeof audioCtx.addEventListener === 'function') {
    stateListenersBound = true;
    audioCtx.addEventListener('statechange', notifyAudioState);
  }
  return audioCtx;
}

export function onFilmAudioStateChange(listener) {
  audioStateListeners.add(listener);
  listener(Boolean(audioCtx && audioCtx.state === 'running'));
  return () => {
    audioStateListeners.delete(listener);
  };
}

function getNoiseBuffer(ctx) {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.25);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

/**
 * Unlock Web Audio cleanly on the user's first gesture anywhere on the page
 * so scroll-driven film clicks and opening reel ticks play seamlessly.
 */
export function primeFilmAudio() {
  if (typeof window === 'undefined' || unlockBound) return;
  unlockBound = true;

  const cleanup = () => {
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('touchstart', unlock);
    window.removeEventListener('keydown', unlock);
    window.removeEventListener('click', unlock);
  };

  const unlock = () => {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'running') {
      notifyAudioState();
      cleanup();
      return;
    }
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          notifyAudioState();
          if (ctx.state === 'running') {
            cleanup();
          }
        })
        .catch(() => {});
    }
  };

  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('touchstart', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
  window.addEventListener('click', unlock, { passive: true });
}

function ensureRunningContext() {
  const ctx = getAudioContext();
  if (!ctx) return null;
  if (ctx.state === 'suspended') {
    ctx.resume().then(notifyAudioState).catch(() => {});
    return null;
  }
  return ctx;
}

/**
 * Crisp 35mm sprocket-tooth advance click + subtle acetate film flutter.
 * Scales pitch and loudness organically with scroll speed.
 */
export function playSprocketTick(speed = 0.5) {
  const ctx = ensureRunningContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const intensity = Math.max(0.25, Math.min(1, speed));

  // 1. Crisp mechanical claw transient (band-pass filtered short noise burst)
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1950 + intensity * 1250 + (Math.random() - 0.5) * 260, now);
  bp.Q.setValueAtTime(3.2, now);

  const clickGain = ctx.createGain();
  clickGain.gain.setValueAtTime(0.0001, now);
  clickGain.gain.exponentialRampToValueAtTime(0.11 + intensity * 0.08, now + 0.0025);
  clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

  noise.connect(bp);
  bp.connect(clickGain);
  clickGain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.028);

  // 2. Subtle celluloid body thump (tiny damped low-mid sine drop)
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(260 + intensity * 90, now);
  osc.frequency.exponentialRampToValueAtTime(92, now + 0.024);

  const bodyGain = ctx.createGain();
  bodyGain.gain.setValueAtTime(0.0001, now);
  bodyGain.gain.exponentialRampToValueAtTime(0.055 + intensity * 0.04, now + 0.003);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

  osc.connect(bodyGain);
  bodyGain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.032);
}

/**
 * Tactile projector gate-lock *clack* followed by a warm cinema pop-up bloom
 * as the About page pops out of the locked 35mm frame.
 */
export function playGatePop(isForward = true) {
  const ctx = ensureRunningContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // 1. Mechanical gate latch snap
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(isForward ? 1550 : 1150, now);
  filter.Q.setValueAtTime(2.0, now);

  const snapGain = ctx.createGain();
  snapGain.gain.setValueAtTime(0.0001, now);
  snapGain.gain.exponentialRampToValueAtTime(0.16, now + 0.003);
  snapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

  noise.connect(filter);
  filter.connect(snapGain);
  snapGain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.05);

  // 2. Warm resonant pop-up swell (forward) or soft rewind settle (reverse)
  const popOsc = ctx.createOscillator();
  popOsc.type = 'sine';
  if (isForward) {
    popOsc.frequency.setValueAtTime(98, now + 0.02);
    popOsc.frequency.exponentialRampToValueAtTime(196, now + 0.13);
    popOsc.frequency.exponentialRampToValueAtTime(146, now + 0.28);
  } else {
    popOsc.frequency.setValueAtTime(160, now + 0.01);
    popOsc.frequency.exponentialRampToValueAtTime(84, now + 0.16);
  }

  const popGain = ctx.createGain();
  popGain.gain.setValueAtTime(0.0001, now + 0.015);
  popGain.gain.exponentialRampToValueAtTime(isForward ? 0.14 : 0.07, now + 0.055);
  popGain.gain.exponentialRampToValueAtTime(0.0001, now + (isForward ? 0.3 : 0.18));

  popOsc.connect(popGain);
  popGain.connect(ctx.destination);
  popOsc.start(now + 0.015);
  popOsc.stop(now + 0.34);

  // 3. Soft airy film-gate whoosh on forward pop-up
  if (isForward) {
    const whoosh = ctx.createBufferSource();
    whoosh.buffer = getNoiseBuffer(ctx);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, now + 0.02);
    lp.frequency.exponentialRampToValueAtTime(1850, now + 0.14);
    lp.frequency.exponentialRampToValueAtTime(360, now + 0.28);

    const whooshGain = ctx.createGain();
    whooshGain.gain.setValueAtTime(0.0001, now + 0.02);
    whooshGain.gain.linearRampToValueAtTime(0.065, now + 0.09);
    whooshGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    whoosh.connect(lp);
    lp.connect(whooshGain);
    whooshGain.connect(ctx.destination);
    whoosh.start(now + 0.02);
    whoosh.stop(now + 0.3);
  }
}

/**
 * Crisp metallic brass pull-chain lamp switch *click-clack*.
 */
export function playPullChainClick() {
  const ctx = ensureRunningContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Dual micro-transient like a real brass chain rotary detent switch
  [0, 0.024].forEach((offset, idx) => {
    const t = now + offset;
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);

    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(idx === 0 ? 3400 : 2650, t);
    hp.Q.setValueAtTime(4.2, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(idx === 0 ? 0.14 : 0.18, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.02);

    noise.connect(hp);
    hp.connect(g);
    g.connect(ctx.destination);
    noise.start(t);
    noise.stop(t + 0.025);
  });
}

/**
 * Ultra-subtle realistic aging tungsten / loose-ballast electrical micro-tick
 * synced to sharp overhead lamp flicker dips.
 */
export function playLampFlickerTick(depth = 0.5) {
  const ctx = ensureRunningContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const strength = Math.max(0.15, Math.min(1, depth));

  // Tiny high-frequency filament/contact arc crackle
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(2800 + Math.random() * 1400, now);
  bp.Q.setValueAtTime(5.0, now);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(0.032 * strength, now + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

  noise.connect(bp);
  bp.connect(g);
  g.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.022);

  // Brief faint 120Hz ballast hum dip
  const hum = ctx.createOscillator();
  hum.type = 'sawtooth';
  hum.frequency.setValueAtTime(120, now);

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(260, now);

  const hg = ctx.createGain();
  hg.gain.setValueAtTime(0.0001, now);
  hg.gain.linearRampToValueAtTime(0.018 * strength, now + 0.012);
  hg.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

  hum.connect(lp);
  lp.connect(hg);
  hg.connect(ctx.destination);
  hum.start(now);
  hum.stop(now + 0.08);
}

/**
 * Crisp hollow hardwood cinema clapperboard *CLAP!* transient + wooden resonance.
 */
export function playClapperboardSnap() {
  const ctx = ensureRunningContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // 1. Sharp hardwood slap transient
  const slap = ctx.createBufferSource();
  slap.buffer = getNoiseBuffer(ctx);

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(2100, now);
  bp.Q.setValueAtTime(1.4, now);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(0.58, now + 0.0015);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);

  slap.connect(bp);
  bp.connect(g);
  g.connect(ctx.destination);
  slap.start(now);
  slap.stop(now + 0.075);

  // 2. Punchy hollow wooden clapstick body knock
  const body = ctx.createOscillator();
  body.type = 'triangle';
  body.frequency.setValueAtTime(620, now);
  body.frequency.exponentialRampToValueAtTime(175, now + 0.052);

  const bg = ctx.createGain();
  bg.gain.setValueAtTime(0.0001, now);
  bg.gain.exponentialRampToValueAtTime(0.34, now + 0.0018);
  bg.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);

  body.connect(bg);
  bg.connect(ctx.destination);
  body.start(now);
  body.stop(now + 0.075);
}

/**
 * Hollow brushed-aluminum 35mm film canister lid *pop* + subtle metallic ring.
 */
export function playMetalCanisterPop() {
  const ctx = ensureRunningContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // 1. Suction-pop rim release
  const pop = ctx.createOscillator();
  pop.type = 'sine';
  pop.frequency.setValueAtTime(210, now);
  pop.frequency.exponentialRampToValueAtTime(420, now + 0.032);
  pop.frequency.exponentialRampToValueAtTime(140, now + 0.09);

  const pg = ctx.createGain();
  pg.gain.setValueAtTime(0.0001, now);
  pg.gain.exponentialRampToValueAtTime(0.14, now + 0.008);
  pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

  pop.connect(pg);
  pg.connect(ctx.destination);
  pop.start(now);
  pop.stop(now + 0.12);

  // 2. Subtle thin aluminum tin harmonic shimmer
  [1180, 1840].forEach((freq, idx) => {
    const ring = ctx.createOscillator();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(freq, now + 0.005);

    const rg = ctx.createGain();
    rg.gain.setValueAtTime(0.0001, now + 0.005);
    rg.gain.exponentialRampToValueAtTime(idx === 0 ? 0.042 : 0.024, now + 0.012);
    rg.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

    ring.connect(rg);
    rg.connect(ctx.destination);
    ring.start(now + 0.005);
    ring.stop(now + 0.26);
  });
}

/**
 * Delicate 35mm celluloid acetate strip slide / paper sheet brush.
 */
export function playFilmStripRustle() {
  const ctx = ensureRunningContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(2600, now);
  bp.frequency.exponentialRampToValueAtTime(4200, now + 0.09);
  bp.Q.setValueAtTime(2.6, now);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.075, now + 0.016);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

  noise.connect(bp);
  bp.connect(g);
  g.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.12);
}

/**
 * Crisp, dry archival paper page-turn sound (corner flick + fiber slide + soft settle).
 */
export function playAlbumPageFlip() {
  const ctx = ensureRunningContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const buf = getNoiseBuffer(ctx);

  // 1. Crisp paper corner lift / initial flick
  const flick = ctx.createBufferSource();
  flick.buffer = buf;

  const flickHp = ctx.createBiquadFilter();
  flickHp.type = 'highpass';
  flickHp.frequency.setValueAtTime(3200, now);

  const flickG = ctx.createGain();
  flickG.gain.setValueAtTime(0.0001, now);
  flickG.gain.linearRampToValueAtTime(0.032, now + 0.006);
  flickG.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

  flick.connect(flickHp);
  flickHp.connect(flickG);
  flickG.connect(ctx.destination);
  flick.start(now);
  flick.stop(now + 0.038);

  // 2. Dry cotton-paper fiber slide across the sheet
  const slide = ctx.createBufferSource();
  slide.buffer = buf;

  const slideHp = ctx.createBiquadFilter();
  slideHp.type = 'highpass';
  slideHp.frequency.setValueAtTime(2100, now + 0.015);

  const slideBp = ctx.createBiquadFilter();
  slideBp.type = 'bandpass';
  slideBp.frequency.setValueAtTime(3600, now + 0.015);
  slideBp.frequency.linearRampToValueAtTime(2600, now + 0.17);
  slideBp.Q.setValueAtTime(0.85, now + 0.015);

  const slideG = ctx.createGain();
  slideG.gain.setValueAtTime(0.0001, now + 0.015);
  slideG.gain.linearRampToValueAtTime(0.038, now + 0.048);
  slideG.gain.linearRampToValueAtTime(0.022, now + 0.105);
  slideG.gain.exponentialRampToValueAtTime(0.0001, now + 0.175);

  slide.connect(slideHp);
  slideHp.connect(slideBp);
  slideBp.connect(slideG);
  slideG.connect(ctx.destination);
  slide.start(now + 0.015, 0.08);
  slide.stop(now + 0.185);

  // 3. Soft dry paper-on-paper settle puff (no synth oscillator)
  const settle = ctx.createBufferSource();
  settle.buffer = buf;

  const settleBp = ctx.createBiquadFilter();
  settleBp.type = 'bandpass';
  settleBp.frequency.setValueAtTime(950, now + 0.135);
  settleBp.Q.setValueAtTime(0.75, now + 0.135);

  const settleG = ctx.createGain();
  settleG.gain.setValueAtTime(0.0001, now + 0.135);
  settleG.gain.linearRampToValueAtTime(0.018, now + 0.148);
  settleG.gain.exponentialRampToValueAtTime(0.0001, now + 0.195);

  settle.connect(settleBp);
  settleBp.connect(settleG);
  settleG.connect(ctx.destination);
  settle.start(now + 0.135, 0.22);
  settle.stop(now + 0.205);
}

/**
 * Tactile darkroom enlarger filter-wheel detent *snick-click* paired with
 * a brief warm tungsten shutter aperture tick when switching optical lenses.
 */
export function playEnlargerShutter() {
  const ctx = ensureRunningContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const buf = getNoiseBuffer(ctx);

  // 1. Crisp glass-holder detent click
  const click = ctx.createBufferSource();
  click.buffer = buf;

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(2450, now);
  bp.Q.setValueAtTime(3.6, now);

  const cg = ctx.createGain();
  cg.gain.setValueAtTime(0.0001, now);
  cg.gain.exponentialRampToValueAtTime(0.16, now + 0.002);
  cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);

  click.connect(bp);
  bp.connect(cg);
  cg.connect(ctx.destination);
  click.start(now);
  click.stop(now + 0.032);

  // 2. Soft mechanical shutter-blade release
  const shutter = ctx.createBufferSource();
  shutter.buffer = buf;

  const sbp = ctx.createBiquadFilter();
  sbp.type = 'bandpass';
  sbp.frequency.setValueAtTime(1120, now + 0.028);
  sbp.Q.setValueAtTime(1.8, now + 0.028);

  const sg = ctx.createGain();
  sg.gain.setValueAtTime(0.0001, now + 0.028);
  sg.gain.exponentialRampToValueAtTime(0.085, now + 0.032);
  sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.072);

  shutter.connect(sbp);
  sbp.connect(sg);
  sg.connect(ctx.destination);
  shutter.start(now + 0.028);
  shutter.stop(now + 0.08);
}

/**
 * Crisp electromagnetic relay latch *clack* for the interactive ESP-NOW
 * offline safety circuit simulator inside the enlarger console.
 */
export function playRelayTripClick(isTripped = true) {
  const ctx = ensureRunningContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'square';
  osc.frequency.setValueAtTime(isTripped ? 190 : 280, now);
  osc.frequency.exponentialRampToValueAtTime(isTripped ? 68 : 130, now + 0.048);

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(980, now);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(0.11, now + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.056);

  osc.connect(lp);
  lp.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.064);
}

/**
 * Returns whether the Web Audio context is currently running (unlocked by gesture).
 */
export function isFilmAudioRunning() {
  return Boolean(audioCtx && audioCtx.state === 'running');
}

/**
 * Explicitly unlock Web Audio from a user click/tap (e.g. "Tap for reel sound").
 * Resolves to true when audio is live.
 */
export async function unlockFilmAudio() {
  const ctx = getAudioContext();
  if (!ctx) return false;
  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      return false;
    }
  }
  return ctx.state === 'running';
}

function scheduleReelChange(ctx, intensity) {
  const now = ctx.currentTime;
  const buf = getNoiseBuffer(ctx);
  const k = Math.max(0.2, Math.min(1, intensity));
  const isFast = k >= 0.65;

  // 1. Crisp mechanical projector claw / frame-change click (tight pitch variance for consistency)
  const click = ctx.createBufferSource();
  click.buffer = buf;

  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime((isFast ? 2250 : 1780) + k * 720 + (Math.random() - 0.5) * 140, now);
  bp.Q.setValueAtTime(isFast ? 3.4 : 1.9, now);

  const cg = ctx.createGain();
  const peak = isFast ? 0.16 + k * 0.05 : 0.19;
  cg.gain.setValueAtTime(0.0001, now);
  cg.gain.exponentialRampToValueAtTime(peak, now + 0.002);
  cg.gain.exponentialRampToValueAtTime(0.0001, now + (isFast ? 0.024 : 0.054));

  click.connect(bp);
  bp.connect(cg);
  cg.connect(ctx.destination);
  click.start(now);
  click.stop(now + (isFast ? 0.03 : 0.062));

  // 2. Warm analog shutter/reel advance body audible even on small laptop/phone speakers
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(isFast ? 240 + k * 140 : 185, now);
  osc.frequency.exponentialRampToValueAtTime(isFast ? 88 : 74, now + (isFast ? 0.024 : 0.082));

  const og = ctx.createGain();
  og.gain.setValueAtTime(0.0001, now);
  og.gain.exponentialRampToValueAtTime(isFast ? 0.09 : 0.14, now + 0.003);
  og.gain.exponentialRampToValueAtTime(0.0001, now + (isFast ? 0.028 : 0.098));

  osc.connect(og);
  og.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + (isFast ? 0.034 : 0.108));

  // 3. Stately acetate slide tail on slow reel changes only (keeps fast sprint crisp)
  if (!isFast) {
    const slide = ctx.createBufferSource();
    slide.buffer = buf;

    const sbp = ctx.createBiquadFilter();
    sbp.type = 'bandpass';
    sbp.frequency.setValueAtTime(840, now + 0.012);
    sbp.frequency.exponentialRampToValueAtTime(1950, now + 0.115);
    sbp.Q.setValueAtTime(1.0, now + 0.012);

    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, now + 0.012);
    sg.gain.linearRampToValueAtTime(0.056, now + 0.04);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.165);

    slide.connect(sbp);
    sbp.connect(sg);
    sg.connect(ctx.destination);
    slide.start(now + 0.012);
    slide.stop(now + 0.18);
  }
}

/**
 * Cinematic 35mm reel-change sound for the multilingual opening preloader.
 * If AudioContext is mid-resume on the user's first gesture, fires as soon as it unlocks
 * instead of silently dropping the tick.
 */
export function playReelChangeSound(intensity = 0.45, muted = false) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === 'running') {
    scheduleReelChange(ctx, intensity);
    return;
  }

  if (ctx.state === 'suspended') {
    const requestedAt = performance.now();
    ctx
      .resume()
      .then(() => {
        notifyAudioState();
        // Only play if resume resolved quickly (never emit stale delayed clicks seconds later)
        if (ctx.state === 'running' && performance.now() - requestedAt < 180) {
          scheduleReelChange(ctx, intensity);
        }
      })
      .catch(() => {});
  }
}
