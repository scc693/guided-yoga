// Synthesized sound environments.
//
// Every builder returns { output: GainNode, start(), stop() }. The engine
// owns fading the environment in/out; stop() here just kills schedulers and
// sources. One-shot voices (drips, thunder, droplets, chirps) take an
// explicit `when` time so they can also be rendered through an
// OfflineAudioContext by the click-detection test page.

import { createNoiseBuffer, loopSource } from './noise.js';
import { createReverb } from './reverb.js';

const rand = (min, max) => min + Math.random() * (max - min);

function makeScheduler(ctx, fire, minSecs, maxSecs) {
  let alive = true;
  let id = null;
  const next = () => {
    if (!alive) return;
    id = setTimeout(() => {
      if (!alive) return;
      // Skip (but keep rescheduling) while paused, otherwise events queued
      // against a frozen clock all land at once on resume.
      if (ctx.state === 'running') {
        try { fire(); } catch (e) { console.warn('env one-shot:', e); }
      }
      next();
    }, rand(minSecs, maxSecs) * 1000);
  };
  return {
    start: () => next(),
    stop: () => { alive = false; if (id) clearTimeout(id); },
  };
}

function startAll(sources) {
  for (const s of sources) { try { s.start(); } catch { /* already started */ } }
}
function stopAll(sources) {
  for (const s of sources) { try { s.stop(); } catch { /* never started */ } }
}

// Smooth one-shot envelope: short linear attack, exponential-style decay,
// final ramp to true zero. Click-free at both edges.
function envGain(ctx, when, peak, attack, decayTau, total) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(peak, when + attack);
  g.gain.setTargetAtTime(0, when + attack, decayTau);
  g.gain.linearRampToValueAtTime(0, when + total);
  return g;
}

// ─── ONE-SHOT VOICES ──────────────────────────────────────────────────────────

// Water drip: rising-pitch chirp (a bubble's Minnaert resonance rises as it
// shrinks), much more "drip-like" than the old static sine blip.
export function triggerDrip(ctx, dryDest, wetDest, when, opts = {}) {
  const f0 = opts.f0 ?? rand(450, 1150);
  const peak = opts.peak ?? rand(0.14, 0.26);
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(f0, when);
  osc.frequency.exponentialRampToValueAtTime(f0 * rand(1.22, 1.45), when + rand(0.045, 0.09));
  const g = envGain(ctx, when, peak, 0.004, 0.06, 0.32);
  const pan = ctx.createStereoPanner();
  pan.pan.value = rand(-0.7, 0.7);
  osc.connect(g);
  g.connect(pan);
  if (dryDest) {
    const dry = ctx.createGain(); dry.gain.value = opts.dryLevel ?? 0.4;
    pan.connect(dry); dry.connect(dryDest);
  }
  if (wetDest) pan.connect(wetDest);
  osc.start(when);
  osc.stop(when + 0.4);
}

// Distant thunder: slow attack, long rumble, lowpass blooms open then closes.
export function triggerThunder(ctx, dest, when, buf, allowEcho = true) {
  const dur = rand(4, 8);
  const attack = rand(0.3, 1.0);
  const peak = rand(0.55, 0.85);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const offset = Math.random() * Math.max(0, buf.duration - dur - 0.5);

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 0.4;
  lp.frequency.setValueAtTime(70, when);
  lp.frequency.linearRampToValueAtTime(rand(220, 320), when + attack);
  lp.frequency.setTargetAtTime(45, when + attack, dur / 3);

  const g = envGain(ctx, when, peak, attack, dur / 5, dur + 1.5);
  const pan = ctx.createStereoPanner();
  pan.pan.value = rand(-0.6, 0.6);

  src.connect(lp); lp.connect(g); g.connect(pan); pan.connect(dest);
  src.start(when, offset);
  src.stop(when + dur + 2);

  if (allowEcho && Math.random() < 0.45) {
    triggerThunder(ctx, dest, when + rand(1.0, 2.5), buf, false);
  }
}

// Single rain droplet tick: tiny filtered noise burst.
export function triggerDroplet(ctx, dest, when, buf) {
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = rand(0.6, 1.8);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = rand(1500, 6000);
  bp.Q.value = 2.5;
  const g = envGain(ctx, when, rand(0.03, 0.1), 0.003, 0.02, 0.12);
  const pan = ctx.createStereoPanner();
  pan.pan.value = rand(-0.8, 0.8);
  src.connect(bp); bp.connect(g); g.connect(pan); pan.connect(dest);
  src.start(when, Math.random() * Math.max(0, buf.duration - 0.2), 0.15);
  src.stop(when + 0.15);
}

// One cricket chirp: a short train of smooth pulses on a persistent oscillator.
export function scheduleChirp(ctx, gainParam, freqParam, baseFreq, when) {
  freqParam.setValueAtTime(baseFreq * rand(0.98, 1.02), when);
  const pulses = 3 + Math.floor(Math.random() * 3);
  const pulseDur = 0.025;
  const gap = rand(0.04, 0.055);
  const peak = rand(0.03, 0.05);
  gainParam.cancelScheduledValues(when);
  gainParam.setValueAtTime(0, when);
  for (let p = 0; p < pulses; p++) {
    const t = when + p * (pulseDur + gap);
    gainParam.setValueAtTime(0, t);
    gainParam.linearRampToValueAtTime(peak, t + 0.008);
    gainParam.linearRampToValueAtTime(0, t + pulseDur);
  }
}

// ─── ENVIRONMENTS ─────────────────────────────────────────────────────────────

function brownNoise(ctx) {
  const out = ctx.createGain();
  out.gain.value = 0.9;
  const src = loopSource(ctx, createNoiseBuffer(ctx, 'brown', 10));
  src.connect(out);
  return { output: out, start: () => startAll([src]), stop: () => stopAll([src]) };
}

function oceanWaves(ctx) {
  const out = ctx.createGain();
  out.gain.value = 1;

  // Constant deep water rumble underneath the breaking wash
  const rumbleSrc = loopSource(ctx, createNoiseBuffer(ctx, 'brown', 10));
  const rumbleLp = ctx.createBiquadFilter();
  rumbleLp.type = 'lowpass'; rumbleLp.frequency.value = 180; rumbleLp.Q.value = 0.5;
  const rumbleG = ctx.createGain(); rumbleG.gain.value = 0.5;
  rumbleSrc.connect(rumbleLp); rumbleLp.connect(rumbleG); rumbleG.connect(out);

  // Breaking wash: pink noise whose loudness AND brightness follow the swell,
  // so waves hiss open as they crash instead of just throbbing.
  const washSrc = loopSource(ctx, createNoiseBuffer(ctx, 'pink', 12));
  const washLp = ctx.createBiquadFilter();
  washLp.type = 'lowpass'; washLp.frequency.value = 350; washLp.Q.value = 0.6;
  const washG = ctx.createGain(); washG.gain.value = 0.07; // floor so troughs never go dead silent
  const washPan = ctx.createStereoPanner();
  washSrc.connect(washLp); washLp.connect(washG); washG.connect(washPan); washPan.connect(out);

  // Swell = two incommensurate slow sines, shaped so crests are sharp and
  // troughs are long (real surf is asymmetric).
  const lfo1 = ctx.createOscillator(); lfo1.frequency.value = 0.065;
  const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.043;
  const lg1 = ctx.createGain(); lg1.gain.value = 0.5;
  const lg2 = ctx.createGain(); lg2.gain.value = 0.5;
  const shaper = ctx.createWaveShaper();
  const curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1;
    curve[i] = Math.pow((x + 1) / 2, 2.2);
  }
  shaper.curve = curve;
  lfo1.connect(lg1); lg1.connect(shaper);
  lfo2.connect(lg2); lg2.connect(shaper);
  const swellAmp = ctx.createGain(); swellAmp.gain.value = 0.8;
  const swellFreq = ctx.createGain(); swellFreq.gain.value = 900;
  shaper.connect(swellAmp); swellAmp.connect(washG.gain);
  shaper.connect(swellFreq); swellFreq.connect(washLp.frequency);

  // Very slow drift across the stereo field
  const panLfo = ctx.createOscillator(); panLfo.frequency.value = 0.017;
  const panG = ctx.createGain(); panG.gain.value = 0.35;
  panLfo.connect(panG); panG.connect(washPan.pan);

  const sources = [rumbleSrc, washSrc, lfo1, lfo2, panLfo];
  return { output: out, start: () => startAll(sources), stop: () => stopAll(sources) };
}

// Shared by Rain and Thunderstorm
function rainLayer(ctx, out) {
  const bedSrc = loopSource(ctx, createNoiseBuffer(ctx, 'pink', 12));
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass'; hp.frequency.value = 400; hp.Q.value = 0.5;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 5500; lp.Q.value = 0.4;
  const bedG = ctx.createGain(); bedG.gain.value = 0.5;
  bedSrc.connect(hp); hp.connect(lp); lp.connect(bedG); bedG.connect(out);

  // Slow tonal movement so the bed doesn't sound like frozen static
  const drift = ctx.createOscillator(); drift.frequency.value = 0.07;
  const driftG = ctx.createGain(); driftG.gain.value = 900;
  drift.connect(driftG); driftG.connect(lp.frequency);

  // Individual droplet ticks on top, scheduled in small lookahead batches
  const dropletBuf = createNoiseBuffer(ctx, 'white', 1);
  let intervalId = null;
  const sources = [bedSrc, drift];
  return {
    start() {
      startAll(sources);
      intervalId = setInterval(() => {
        if (ctx.state !== 'running') return;
        const now = ctx.currentTime;
        const count = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < count; i++) {
          triggerDroplet(ctx, out, now + 0.03 + Math.random() * 0.25, dropletBuf);
        }
      }, 250);
    },
    stop() {
      if (intervalId) clearInterval(intervalId);
      stopAll(sources);
    },
  };
}

function rain(ctx) {
  const out = ctx.createGain();
  out.gain.value = 1;
  const layer = rainLayer(ctx, out);
  return { output: out, start: layer.start, stop: layer.stop };
}

function thunderstorm(ctx) {
  const out = ctx.createGain();
  out.gain.value = 1;
  const layer = rainLayer(ctx, out);
  const thunderBuf = createNoiseBuffer(ctx, 'brown', 10);
  const sched = makeScheduler(
    ctx,
    () => triggerThunder(ctx, out, ctx.currentTime + 0.05, thunderBuf),
    12, 35
  );
  return {
    output: out,
    start() {
      layer.start();
      // First strike arrives soon so the storm announces itself
      setTimeout(() => {
        if (ctx.state === 'running') triggerThunder(ctx, out, ctx.currentTime + 0.05, thunderBuf);
      }, rand(4, 9) * 1000);
      sched.start();
    },
    stop() { sched.stop(); layer.stop(); },
  };
}

function drippyCave(ctx) {
  const out = ctx.createGain();
  out.gain.value = 1;

  // Dark air bed with a slowly breathing lowpass
  const bedSrc = loopSource(ctx, createNoiseBuffer(ctx, 'brown', 10));
  const bedLp = ctx.createBiquadFilter();
  bedLp.type = 'lowpass'; bedLp.frequency.value = 280; bedLp.Q.value = 0.5;
  const bedG = ctx.createGain(); bedG.gain.value = 0.5;
  bedSrc.connect(bedLp); bedLp.connect(bedG); bedG.connect(out);
  const breathe = ctx.createOscillator(); breathe.frequency.value = 0.03;
  const breatheG = ctx.createGain(); breatheG.gain.value = 70;
  breathe.connect(breatheG); breatheG.connect(bedLp.frequency);

  // Cavern reverb — this is what makes the drips feel like a real space
  const verb = createReverb(ctx, { seconds: 3.2, decay: 2.8, tone: 0.12 });
  const verbG = ctx.createGain(); verbG.gain.value = 0.7;
  verb.connect(verbG); verbG.connect(out);

  const sched = makeScheduler(ctx, () => {
    const when = ctx.currentTime + 0.05;
    triggerDrip(ctx, out, verb, when);
    if (Math.random() < 0.3) triggerDrip(ctx, out, verb, when + rand(0.08, 0.18), { peak: rand(0.08, 0.14) });
  }, 1.4, 5.5);

  const sources = [bedSrc, breathe];
  return {
    output: out,
    start() { startAll(sources); sched.start(); },
    stop() { sched.stop(); stopAll(sources); },
  };
}

function wind(ctx) {
  const out = ctx.createGain();
  out.gain.value = 1;
  const src = loopSource(ctx, createNoiseBuffer(ctx, 'pink', 12));

  // Body of the wind
  const body = ctx.createBiquadFilter();
  body.type = 'bandpass'; body.frequency.value = 250; body.Q.value = 0.7;
  const bodyG = ctx.createGain(); bodyG.gain.value = 0.35;
  src.connect(body); body.connect(bodyG); bodyG.connect(out);

  // Faint whistle that only appears in strong gusts
  const whistle = ctx.createBiquadFilter();
  whistle.type = 'bandpass'; whistle.frequency.value = 1100; whistle.Q.value = 8;
  const whistleG = ctx.createGain(); whistleG.gain.value = 0;
  src.connect(whistle); whistle.connect(whistleG); whistleG.connect(out);

  // Gusting: wander to a new random strength every few seconds with long,
  // smooth setTargetAtTime glides (sample-and-hold through a lag filter).
  const sched = makeScheduler(ctx, () => {
    const gust = rand(0.2, 0.95);
    const t = ctx.currentTime;
    const tc = rand(1.2, 2.2);
    bodyG.gain.setTargetAtTime(0.15 + gust * 0.45, t, tc);
    body.frequency.setTargetAtTime(180 + gust * 420, t, tc);
    whistleG.gain.setTargetAtTime(Math.max(0, gust - 0.5) * 0.14, t, tc * 0.8);
    whistle.frequency.setTargetAtTime(900 + gust * 700, t, tc);
  }, 2.5, 5);

  return {
    output: out,
    start() { startAll([src]); sched.start(); },
    stop() { sched.stop(); stopAll([src]); },
  };
}

function stream(ctx) {
  const out = ctx.createGain();
  out.gain.value = 1;

  // Low burble band with fast shallow wobble
  const burbleSrc = loopSource(ctx, createNoiseBuffer(ctx, 'pink', 10));
  const burbleBp = ctx.createBiquadFilter();
  burbleBp.type = 'bandpass'; burbleBp.frequency.value = 550; burbleBp.Q.value = 1.1;
  const burbleG = ctx.createGain(); burbleG.gain.value = 0.5;
  burbleSrc.connect(burbleBp); burbleBp.connect(burbleG); burbleG.connect(out);

  const lfoA = ctx.createOscillator(); lfoA.frequency.value = 0.5;
  const lfoAG = ctx.createGain(); lfoAG.gain.value = 120;
  lfoA.connect(lfoAG); lfoAG.connect(burbleBp.frequency);
  const lfoB = ctx.createOscillator(); lfoB.frequency.value = 1.3;
  const lfoBG = ctx.createGain(); lfoBG.gain.value = 60;
  lfoB.connect(lfoBG); lfoBG.connect(burbleBp.frequency);
  const lfoC = ctx.createOscillator(); lfoC.frequency.value = 0.9;
  const lfoCG = ctx.createGain(); lfoCG.gain.value = 0.08;
  lfoC.connect(lfoCG); lfoCG.connect(burbleG.gain);

  // Bright trickle band over the top (separate noise so it decorrelates)
  const trickleSrc = loopSource(ctx, createNoiseBuffer(ctx, 'pink', 8));
  const trickleHp = ctx.createBiquadFilter();
  trickleHp.type = 'highpass'; trickleHp.frequency.value = 1800; trickleHp.Q.value = 0.5;
  const trickleBp = ctx.createBiquadFilter();
  trickleBp.type = 'bandpass'; trickleBp.frequency.value = 3200; trickleBp.Q.value = 0.8;
  const trickleG = ctx.createGain(); trickleG.gain.value = 0.15;
  trickleSrc.connect(trickleHp); trickleHp.connect(trickleBp); trickleBp.connect(trickleG); trickleG.connect(out);
  const lfoD = ctx.createOscillator(); lfoD.frequency.value = 1.7;
  const lfoDG = ctx.createGain(); lfoDG.gain.value = 0.04;
  lfoD.connect(lfoDG); lfoDG.connect(trickleG.gain);

  // Occasional little plips of water on stone
  const sched = makeScheduler(ctx, () => {
    triggerDrip(ctx, out, null, ctx.currentTime + 0.05, {
      f0: rand(900, 2000), peak: rand(0.03, 0.06), dryLevel: 1,
    });
  }, 0.7, 2.5);

  const sources = [burbleSrc, trickleSrc, lfoA, lfoB, lfoC, lfoD];
  return {
    output: out,
    start() { startAll(sources); sched.start(); },
    stop() { sched.stop(); stopAll(sources); },
  };
}

function nightCrickets(ctx) {
  const out = ctx.createGain();
  out.gain.value = 1;

  // Barely-there dark night air so the field never goes fully silent
  const bedSrc = loopSource(ctx, createNoiseBuffer(ctx, 'brown', 10));
  const bedLp = ctx.createBiquadFilter();
  bedLp.type = 'lowpass'; bedLp.frequency.value = 220; bedLp.Q.value = 0.5;
  const bedG = ctx.createGain(); bedG.gain.value = 0.12;
  bedSrc.connect(bedLp); bedLp.connect(bedG); bedG.connect(out);

  const voices = [
    { pan: -0.6, freq: 3800 },
    { pan: 0.05, freq: 4300 },
    { pan: 0.65, freq: 4700 },
  ].map(({ pan, freq }) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = 0;
    const p = ctx.createStereoPanner(); p.pan.value = pan;
    osc.connect(g); g.connect(p); p.connect(out);
    const sched = makeScheduler(
      ctx,
      () => scheduleChirp(ctx, g.gain, osc.frequency, freq, ctx.currentTime + 0.05),
      0.9, 2.6
    );
    return { osc, sched };
  });

  const sources = [bedSrc, ...voices.map(v => v.osc)];
  return {
    output: out,
    start() { startAll(sources); voices.forEach(v => v.sched.start()); },
    stop() { voices.forEach(v => v.sched.stop()); stopAll(sources); },
  };
}

const BUILDERS = {
  'Brown Noise': brownNoise,
  'Ocean Waves': oceanWaves,
  'Rain': rain,
  'Thunderstorm': thunderstorm,
  'Drippy Cave': drippyCave,
  'Wind': wind,
  'Stream': stream,
  'Night Crickets': nightCrickets,
};

export function createEnvironment(ctx, name) {
  const builder = BUILDERS[name];
  return builder ? builder(ctx) : null;
}
