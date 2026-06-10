// Session audio engine: binaural pair + isochronic layer + environment,
// with click-free starts, stops, transitions and volume changes.
//
// Graph:
//   binaural/iso → master (tone volume) ─┐
//   environment  → envBus (env volume) ──┴→ fadeBus (session fade) → destination

import { PHASE_CONFIG } from '../config.js';
import { createEnvironment } from './environments.js';

const RAMP_TC = 0.05; // time constant for slider/volume moves

function glide(param, value, ctx, tc = RAMP_TC) {
  param.setTargetAtTime(value, ctx.currentTime, tc);
}

function rampTo(param, value, ctx, secs) {
  const now = ctx.currentTime;
  param.cancelScheduledValues(now);
  param.setValueAtTime(param.value, now);
  param.linearRampToValueAtTime(value, now + secs);
}

// Isochronic carrier sits at an irrational multiple of the binaural carrier.
// Integer ratios are trouble: at 1x it beats directly against the binaural
// pair (the original clicking), and at exactly 2x each ear hears a mistuned
// octave of its own oscillator (off by the beat frequency), which the
// cochlea renders as a rapid warble at that rate. φ² has no low-order
// harmonic coincidence with either oscillator.
const ISO_RATIO = 2.618;

// Pulse curve for the isochronic gate: a sine LFO pushed through this
// becomes a pulse train that is fully silent ~half the cycle, full-on ~35%,
// with smoothstep ramps between — distinct pulses (not tremolo-like AM,
// which reads as warble), edges still too slow to click.
function pulseCurve(n = 1024) {
  const curve = new Float32Array(n);
  const a = -0.05, b = 0.45;
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    curve[i] = t * t * (3 - 2 * t);
  }
  return curve;
}

// Exported separately so the offline click-detection test page can build the
// tone graph into an OfflineAudioContext.
export function buildToneGraph(ctx, dest, phaseKey, { isoEnabled = true, isoVol = 0.12 } = {}) {
  const { binauralHz, carrierHz } = PHASE_CONFIG[phaseKey];

  // Binaural pair, hard-panned so each ear gets exactly one frequency
  const lo = ctx.createOscillator();
  lo.type = 'sine';
  lo.frequency.value = carrierHz - binauralHz / 2;
  const ro = ctx.createOscillator();
  ro.type = 'sine';
  ro.frequency.value = carrierHz + binauralHz / 2;
  const lp = ctx.createStereoPanner(); lp.pan.value = -1;
  const rp = ctx.createStereoPanner(); rp.pan.value = 1;
  const bg = ctx.createGain(); bg.gain.value = 0.45;
  lo.connect(lp); lp.connect(bg);
  ro.connect(rp); rp.connect(bg);
  bg.connect(dest);

  let iso = null;
  if (isoEnabled) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = carrierHz * ISO_RATIO;
    const gate = ctx.createGain(); gate.gain.value = 0;
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = binauralHz;
    const shaper = ctx.createWaveShaper();
    shaper.curve = pulseCurve();
    lfo.connect(shaper);
    shaper.connect(gate.gain);
    const out = ctx.createGain(); out.gain.value = isoVol;
    osc.connect(gate); gate.connect(out); out.connect(dest);
    iso = { osc, lfo, out };
  }

  return {
    start(when = ctx.currentTime) {
      lo.start(when); ro.start(when);
      if (iso) { iso.osc.start(when); iso.lfo.start(when); }
    },
    stop() {
      try { lo.stop(); ro.stop(); } catch { /* not started */ }
      if (iso) { try { iso.osc.stop(); iso.lfo.stop(); } catch { /* not started */ } }
    },
    setPhase(key, secs = 4) {
      const cfg = PHASE_CONFIG[key];
      rampTo(lo.frequency, cfg.carrierHz - cfg.binauralHz / 2, ctx, secs);
      rampTo(ro.frequency, cfg.carrierHz + cfg.binauralHz / 2, ctx, secs);
      if (iso) {
        rampTo(iso.osc.frequency, cfg.carrierHz * ISO_RATIO, ctx, secs);
        rampTo(iso.lfo.frequency, cfg.binauralHz, ctx, secs);
      }
    },
    setIsoVol(v) {
      if (iso) glide(iso.out.gain, v, ctx);
    },
  };
}

export function createEngine({ phaseKey, toneVol, isoEnabled, isoVol, envName, envVol }) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx();
  ctx.resume(); // iOS: we're inside the Begin tap, claim the context now

  const fadeBus = ctx.createGain();
  fadeBus.gain.value = 0;
  fadeBus.connect(ctx.destination);
  const master = ctx.createGain();
  master.gain.value = toneVol;
  master.connect(fadeBus);
  const envBus = ctx.createGain();
  envBus.gain.value = envVol;
  envBus.connect(fadeBus);

  const tone = buildToneGraph(ctx, master, phaseKey, { isoEnabled, isoVol });
  tone.start();

  let env = null;
  function setEnvironment(name) {
    if (env) {
      const old = env;
      env = null;
      old.fader.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
      setTimeout(() => old.handle.stop(), 900);
    }
    if (name && name !== 'None' && ctx.state !== 'closed') {
      const handle = createEnvironment(ctx, name);
      if (!handle) return;
      const fader = ctx.createGain();
      fader.gain.value = 0;
      handle.output.connect(fader);
      fader.connect(envBus);
      handle.start();
      fader.gain.setTargetAtTime(1, ctx.currentTime, 0.5);
      env = { handle, fader };
    }
  }
  setEnvironment(envName);

  // Session fade-in
  rampTo(fadeBus.gain, 1, ctx, 1.5);

  let stopped = false;
  return {
    ctx,
    setToneVol: (v) => glide(master.gain, v, ctx),
    setEnvVol: (v) => glide(envBus.gain, v, ctx),
    setIsoVol: tone.setIsoVol,
    setPhase: tone.setPhase,
    setEnvironment,
    pause: () => ctx.suspend().catch(() => {}),
    resume: () => ctx.resume().catch(() => {}),
    async stop(fadeSecs = 0.7) {
      if (stopped) return;
      stopped = true;
      try {
        // If paused there's nothing audible to fade — close immediately
        if (ctx.state === 'running') {
          rampTo(fadeBus.gain, 0, ctx, fadeSecs);
          await new Promise((r) => setTimeout(r, fadeSecs * 1000 + 100));
        }
        tone.stop();
        env?.handle.stop();
      } finally {
        try { await ctx.close(); } catch { /* already closed */ }
      }
    },
  };
}
