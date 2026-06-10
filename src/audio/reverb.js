// Synthesized impulse-response reverb — no audio assets needed, so the PWA
// stays tiny and fully offline.

// `tone` is a one-pole lowpass coefficient: 1 = bright, ~0.1 = dark cavern.
export function createImpulseResponse(ctx, { seconds = 3, decay = 3, tone = 0.2 } = {}) {
  const rate = ctx.sampleRate;
  const len = Math.max(1, Math.floor(rate * seconds));
  const buf = ctx.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, decay);
      const w = Math.random() * 2 - 1;
      lp += tone * (w - lp);
      d[i] = lp * env;
    }
  }
  return buf;
}

export function createReverb(ctx, opts) {
  const conv = ctx.createConvolver();
  conv.buffer = createImpulseResponse(ctx, opts);
  return conv;
}
