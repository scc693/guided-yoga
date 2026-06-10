// Stereo noise buffers with seamless loop points.
//
// Buffers are generated with `fadeSeconds` of extra material, then the extra
// tail is equal-power crossfaded into the head so that looping is inaudible.
// This is what eliminates the periodic pop the old app had on brown noise:
// a random walk's last sample never matches its first, so a plain loop
// jumps by O(peak amplitude) every cycle.

const LOOP_FADE_SECONDS = 0.5;

function fillWhite(d) {
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

// Paul Kellet's refined pink noise filter
function fillPink(d) {
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.96900 * b2 + w * 0.1538520;
    b3 = 0.86650 * b3 + w * 0.3104856;
    b4 = 0.55000 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.0168980;
    d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
    b6 = w * 0.115926;
  }
}

function fillBrown(d) {
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    last = (last + 0.02 * w) / 1.02; // leaky integrator keeps the walk bounded
    d[i] = last;
  }
  // Remove DC offset and normalize so every generated buffer has the same level
  let mean = 0;
  for (let i = 0; i < d.length; i++) mean += d[i];
  mean /= d.length;
  let peak = 0;
  for (let i = 0; i < d.length; i++) {
    d[i] -= mean;
    peak = Math.max(peak, Math.abs(d[i]));
  }
  if (peak > 0) {
    const norm = 0.6 / peak;
    for (let i = 0; i < d.length; i++) d[i] *= norm;
  }
}

const FILLS = { white: fillWhite, pink: fillPink, brown: fillBrown };

// Cache buffers per context so switching environments doesn't regenerate
// megabytes of noise every time.
const cache = new WeakMap();

export function createNoiseBuffer(ctx, type = 'white', seconds = 8) {
  let byKey = cache.get(ctx);
  if (!byKey) cache.set(ctx, (byKey = new Map()));
  const key = `${type}:${seconds}`;
  if (byKey.has(key)) return byKey.get(key);

  const rate = ctx.sampleRate;
  const frames = Math.floor(rate * seconds);
  const fade = Math.min(Math.floor(rate * LOOP_FADE_SECONDS), frames >> 1);
  const buf = ctx.createBuffer(2, frames, rate);
  const fill = FILLS[type] || fillWhite;

  for (let ch = 0; ch < 2; ch++) {
    const gen = new Float32Array(frames + fade);
    fill(gen);
    const out = buf.getChannelData(ch);
    for (let i = 0; i < frames; i++) {
      if (i < fade) {
        // Crossfade: loop start continues seamlessly from where sample
        // frames-1 left off (gen[frames..frames+fade] overlaps gen[0..fade]).
        const t = (i / fade) * (Math.PI / 2);
        out[i] = gen[frames + i] * Math.cos(t) + gen[i] * Math.sin(t);
      } else {
        out[i] = gen[i];
      }
    }
  }

  byKey.set(key, buf);
  return buf;
}

export function loopSource(ctx, buffer) {
  const s = ctx.createBufferSource();
  s.buffer = buffer;
  s.loop = true;
  return s;
}
