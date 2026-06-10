# Yoga Nidra — Guided Meditation

An installable, offline-capable PWA for yoga nidra practice. Everything is
synthesized in the browser with the Web Audio API — no audio files, no
network needed after the first visit.

## Features

- **Binaural beat entrainment** through five phases (alpha → theta →
  borderland → delta → come-up) with smooth frequency transitions
- **Isochronic tone layer** (smooth-pulse gated, carrier at an irrational
  ratio of the binaural carrier so the two layers never beat or warble
  against each other)
- **8 synthesized sound environments**: Brown Noise, Ocean Waves, Rain,
  Thunderstorm, Drippy Cave, Wind, Stream, Night Crickets — stereo,
  seamlessly looped, switchable mid-session
- **Voice guidance** via the Web Speech API with per-phase pacing
- Standard / goal-based / fully custom session presets
- Wall-clock session timer (immune to background-tab throttling), optional
  screen wake lock, pause/resume

## Development

```bash
npm install
npm run dev        # dev server
npm run build      # production build into dist/
npm run preview    # serve the production build locally
npm run icons      # regenerate PWA icons from public/favicon.svg
```

### Audio click-detection tests

With the dev server running, open
[`/dev/audio-test.html`](dev/audio-test.html). It renders the synthesis
graphs through an `OfflineAudioContext` and scans for sample-level
discontinuities (the loop pops and gain clicks the original version of this
app suffered from).

## Deploying to GitHub Pages

1. Create a GitHub repository and push this project to its `main` branch.
2. In the repo settings, under **Pages**, set **Source** to **GitHub Actions**.
3. Push (or re-run the workflow) — `.github/workflows/deploy.yml` builds the
   app and publishes `dist/` to Pages automatically.

The build uses relative asset paths (`base: './'`), so it works at any Pages
subpath. After the first load, the service worker makes the app fully
available offline; note that Web Speech voices that are cloud-backed won't
speak offline, but all tones and environments will play.

## Architecture

```
src/
├── App.jsx                  # state + session lifecycle
├── config.js                # phases, presets, guidance scripts
├── audio/
│   ├── engine.js            # binaural + isochronic graph, fades, transitions
│   ├── environments.js      # the 8 synthesized soundscapes
│   ├── noise.js             # stereo white/pink/brown buffers w/ seamless loops
│   └── reverb.js            # generated impulse-response convolver
├── components/              # SetupScreen, SessionScreen, Toggle
└── hooks/useSessionTimer.js # wall-clock session timer
```
