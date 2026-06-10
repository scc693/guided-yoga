import { useCallback, useEffect, useRef, useState } from 'react';
import { GUIDANCE_INTERVAL } from '../config.js';

const IDLE = {
  active: false,
  isPaused: false,
  isComplete: false,
  phaseIdx: 0,
  phaseRemaining: 0,
  totalElapsed: 0,
  totalDuration: 0,
};

// Wall-clock session timer. Elapsed time is derived from performance.now()
// rather than counting interval ticks, so background-tab throttling or a
// locked phone can't stretch the session — on the next tick (or on
// visibilitychange) it lands exactly where it should be.
export function useSessionTimer() {
  const [state, setState] = useState(IDLE);
  const sRef = useRef(null);

  const tick = useCallback(() => {
    const s = sRef.current;
    if (!s || s.done) return;
    const now = performance.now();
    const elapsedMs = s.accumulatedMs + (s.paused ? 0 : now - s.resumeTs);
    const elapsed = Math.floor(elapsedMs / 1000);

    if (elapsed >= s.total) {
      s.done = true;
      clearInterval(s.intervalId);
      setState((p) => ({ ...p, totalElapsed: s.total, phaseRemaining: 0, isComplete: true }));
      s.handlers.onComplete?.();
      return;
    }

    let idx = 0;
    while (idx < s.phases.length - 1 && elapsed >= s.cum[idx + 1]) idx++;
    const phaseRemaining = s.cum[idx] + s.phases[idx].dur - elapsed;

    if (idx !== s.lastPhaseIdx) {
      s.lastPhaseIdx = idx;
      s.handlers.onPhaseEnter?.(idx, s.phases[idx].key);
    }

    // One guidance slot per interval; missed slots (hidden tab) are skipped,
    // not replayed in a burst.
    const slot = Math.floor(elapsed / GUIDANCE_INTERVAL);
    if (slot > s.lastGuidanceSlot) {
      s.lastGuidanceSlot = slot;
      if (slot > 0 && !s.paused) s.handlers.onGuidance?.(idx, s.phases[idx].key);
    }

    setState((p) => ({ ...p, phaseIdx: idx, phaseRemaining, totalElapsed: elapsed }));
  }, []);

  const start = useCallback((phases, handlers = {}) => {
    const cum = [];
    let acc = 0;
    for (const p of phases) { cum.push(acc); acc += p.dur; }
    const s = {
      phases, cum, total: acc, handlers,
      accumulatedMs: 0,
      resumeTs: performance.now(),
      paused: false,
      done: false,
      lastPhaseIdx: 0,
      lastGuidanceSlot: 0,
      intervalId: setInterval(tick, 500),
    };
    sRef.current = s;
    setState({
      active: true, isPaused: false, isComplete: false,
      phaseIdx: 0, phaseRemaining: phases[0].dur,
      totalElapsed: 0, totalDuration: acc,
    });
  }, [tick]);

  const pause = useCallback(() => {
    const s = sRef.current;
    if (!s || s.paused || s.done) return;
    s.accumulatedMs += performance.now() - s.resumeTs;
    s.paused = true;
    setState((p) => ({ ...p, isPaused: true }));
  }, []);

  const resume = useCallback(() => {
    const s = sRef.current;
    if (!s || !s.paused || s.done) return;
    s.resumeTs = performance.now();
    s.paused = false;
    setState((p) => ({ ...p, isPaused: false }));
  }, []);

  const stop = useCallback(() => {
    const s = sRef.current;
    if (s) clearInterval(s.intervalId);
    sRef.current = null;
    setState(IDLE);
  }, []);

  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') tick(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      if (sRef.current) clearInterval(sRef.current.intervalId);
    };
  }, [tick]);

  return { ...state, start, pause, resume, stop };
}
