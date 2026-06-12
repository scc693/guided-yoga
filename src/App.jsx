import { useState, useEffect, useRef, useCallback } from 'react';
import {
  PHASE_CONFIG, WAVE_PARAMS, GUIDANCE,
  STANDARD_PRESETS, GOAL_PRESETS, buildPhases,
} from './config.js';
import { createEngine } from './audio/engine.js';
import { useSessionTimer } from './hooks/useSessionTimer.js';
import SetupScreen from './components/SetupScreen.jsx';
import SessionScreen from './components/SessionScreen.jsx';

function speakText(text, voice, rate, pitch, vol) {
  if (!window.speechSynthesis) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.rate = rate; u.pitch = pitch; u.volume = vol;
    window.speechSynthesis.speak(u);
  } catch (e) { console.warn('Speech:', e); }
}

const WAKE_LOCK_SUPPORTED = typeof navigator !== 'undefined' && 'wakeLock' in navigator;

export default function App() {
  // Setup
  const [tab, setTab] = useState('standard');
  const [selectedPreset, setSelectedPreset] = useState(null);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [customDurations, setCustomDurations] = useState({alpha:5,theta:5,borderland:5,delta:5,comeup:5,comeupEnabled:true});
  const [soundEnv, setSoundEnv] = useState('None');
  const [toneVol, setToneVol] = useState(0.65);
  const [envVol, setEnvVol] = useState(0.45);
  const [isoVol, setIsoVol] = useState(0.12);
  const [voiceVol, setVoiceVol] = useState(0.8);
  const [isoEnabled, setIsoEnabled] = useState(true);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [wakeLockEnabled, setWakeLockEnabled] = useState(true);
  const [voices, setVoices] = useState([]);
  const [selectedVoiceIdx, setSelectedVoiceIdx] = useState(0);

  const [screen, setScreen] = useState('setup');
  const [sessionPhases, setSessionPhases] = useState([]);
  const [guidanceIdx, setGuidanceIdx] = useState(0);
  const [guidanceVisible, setGuidanceVisible] = useState(true);

  const timer = useSessionTimer();

  // Refs (audio + speech settings readable from timer callbacks)
  const engineRef = useRef(null);
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const waveT = useRef(0);
  const guidIdxRef = useRef(0);
  const voiceEnRef = useRef(voiceEnabled);
  const voicesRef = useRef([]);
  const selVoiceRef = useRef(0);
  const voiceVolRef = useRef(0.8);
  const wakeLockRef = useRef(null);
  const phaseIdxRef = useRef(0);
  const phasesRef = useRef([]);

  useEffect(() => { voiceEnRef.current = voiceEnabled; }, [voiceEnabled]);
  useEffect(() => { voicesRef.current = voices; }, [voices]);
  useEffect(() => { selVoiceRef.current = selectedVoiceIdx; }, [selectedVoiceIdx]);
  useEffect(() => { voiceVolRef.current = voiceVol; }, [voiceVol]);
  useEffect(() => { phaseIdxRef.current = timer.phaseIdx; }, [timer.phaseIdx]);

  // Load speech voices
  useEffect(() => {
    if (!window.speechSynthesis) return;
    const load = () => {
      const all = window.speechSynthesis.getVoices();
      const en = all.filter(v => v.lang.startsWith('en'));
      const list = en.length ? en : all;
      setVoices(list);
      const pi = list.findIndex(v => /samantha|karen|moira|fiona|serena|tessa/i.test(v.name));
      if (pi >= 0) setSelectedVoiceIdx(pi);
    };
    load();
    window.speechSynthesis.addEventListener?.('voiceschanged', load);
    return () => window.speechSynthesis.removeEventListener?.('voiceschanged', load);
  }, []);

  // Canvas animation
  useEffect(() => {
    if (screen !== 'session' || !canvasRef.current) return;
    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const c = canvas.getContext('2d');
      const W = canvas.width, H = canvas.height;
      c.clearRect(0, 0, W, H);
      const pk = phasesRef.current[phaseIdxRef.current]?.key || 'alpha';
      const color = PHASE_CONFIG[pk].color;
      const { freq, amp, speed } = WAVE_PARAMS[pk];
      waveT.current += speed * 0.015;
      const t = waveT.current;
      for (let layer = 0; layer < 3; layer++) {
        c.beginPath();
        c.shadowBlur = 22 - layer * 6; c.shadowColor = color;
        c.strokeStyle = color; c.globalAlpha = [0.72, 0.42, 0.22][layer];
        c.lineWidth = [2.5, 1.8, 1.1][layer];
        const f = freq * (1 + layer * 0.28), a = amp * (1 - layer * 0.22), off = layer * Math.PI * 0.62;
        for (let x = 0; x <= W; x += 2) {
          const y = H / 2 + a * Math.sin(f * x + t + off);
          x === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
        }
        c.stroke();
      }
      c.globalAlpha = 1; c.shadowBlur = 0;
      animRef.current = requestAnimationFrame(draw);
    };
    animRef.current = requestAnimationFrame(draw);
    return () => { if (animRef.current) cancelAnimationFrame(animRef.current); };
  }, [screen]);

  const doSpeak = useCallback((text, phaseKey) => {
    if (!voiceEnRef.current) return;
    const cfg = PHASE_CONFIG[phaseKey];
    const voice = voicesRef.current[selVoiceRef.current] || null;
    speakText(text, voice, cfg.speechRate, cfg.speechPitch, voiceVolRef.current);
  }, []);

  // ── Wake lock ──
  const acquireWakeLock = useCallback(async () => {
    if (!WAKE_LOCK_SUPPORTED) return;
    try { wakeLockRef.current = await navigator.wakeLock.request('screen'); }
    catch { /* low battery, hidden tab, etc. */ }
  }, []);
  const releaseWakeLock = useCallback(() => {
    wakeLockRef.current?.release().catch(() => {});
    wakeLockRef.current = null;
  }, []);
  useEffect(() => {
    if (screen !== 'session') return;
    const onVisible = () => {
      if (document.visibilityState === 'visible' && wakeLockEnabled && !timer.isPaused) acquireWakeLock();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [screen, wakeLockEnabled, timer.isPaused, acquireWakeLock]);

  // ── Session lifecycle ──
  const beginSession = useCallback(() => {
    let d;
    if (tab === 'standard' && selectedPreset) d = STANDARD_PRESETS.find(p => p.id === selectedPreset)?.phases;
    else if (tab === 'goal' && selectedGoal) d = GOAL_PRESETS.find(p => p.id === selectedGoal)?.phases;
    else if (tab === 'custom') d = customDurations;
    if (!d) return;
    const phases = buildPhases(d);
    if (!phases.length) return;
    const fp = phases[0];

    phasesRef.current = phases;
    phaseIdxRef.current = 0;
    guidIdxRef.current = 0;
    waveT.current = 0;
    setSessionPhases(phases);
    setGuidanceIdx(0);
    setGuidanceVisible(true);

    engineRef.current = createEngine({
      phaseKey: fp.key, toneVol, isoEnabled, isoVol, envName: soundEnv, envVol,
    });

    timer.start(phases, {
      onPhaseEnter: (idx, key) => {
        engineRef.current?.setPhase(key);
        guidIdxRef.current = 0;
        setGuidanceIdx(0);
        setGuidanceVisible(false);
        setTimeout(() => setGuidanceVisible(true), 500);
        doSpeak(GUIDANCE[key][0], key);
      },
      onGuidance: (idx, key) => {
        const lines = GUIDANCE[key];
        const ni = (guidIdxRef.current + 1) % lines.length;
        guidIdxRef.current = ni;
        setGuidanceIdx(ni);
        setGuidanceVisible(false);
        setTimeout(() => setGuidanceVisible(true), 500);
        doSpeak(lines[ni], key);
      },
      onComplete: () => {
        try { window.speechSynthesis?.cancel(); } catch { /* no speech */ }
        engineRef.current?.stop(3);
        engineRef.current = null;
        releaseWakeLock();
      },
    });

    setScreen('session');
    if (wakeLockEnabled) acquireWakeLock();
    setTimeout(() => doSpeak(GUIDANCE[fp.key][0], fp.key), 1200);
  }, [tab, selectedPreset, selectedGoal, customDurations, soundEnv, toneVol, envVol,
      isoVol, isoEnabled, wakeLockEnabled, timer, doSpeak, acquireWakeLock, releaseWakeLock]);

  const toggleVoice = useCallback(() => {
    setVoiceEnabled(prev => {
      if (prev) { try { window.speechSynthesis?.cancel(); } catch { /* no speech */ } }
      return !prev;
    });
  }, []);

  const togglePause = useCallback(() => {
    if (timer.isPaused) {
      timer.resume();
      engineRef.current?.resume();
      try { window.speechSynthesis?.resume(); } catch { /* no speech */ }
      if (wakeLockEnabled) acquireWakeLock();
    } else {
      timer.pause();
      engineRef.current?.pause();
      try { window.speechSynthesis?.pause(); } catch { /* no speech */ }
      releaseWakeLock();
    }
  }, [timer, wakeLockEnabled, acquireWakeLock, releaseWakeLock]);

  const endSession = useCallback(() => {
    timer.stop();
    try { window.speechSynthesis?.cancel(); } catch { /* no speech */ }
    engineRef.current?.stop(0.7);
    engineRef.current = null;
    releaseWakeLock();
    setScreen('setup');
  }, [timer, releaseWakeLock]);

  // Live env switching (works on both screens)
  const changeEnv = useCallback((name) => {
    setSoundEnv(name);
    engineRef.current?.setEnvironment(name);
  }, []);

  // Live volume updates
  useEffect(() => { engineRef.current?.setToneVol(toneVol); }, [toneVol]);
  useEffect(() => { engineRef.current?.setEnvVol(envVol); }, [envVol]);
  useEffect(() => { engineRef.current?.setIsoVol(isoVol); }, [isoVol]);

  const currentPhase = sessionPhases[timer.phaseIdx];
  const currentPhaseKey = currentPhase?.key || 'alpha';
  const currentConfig = PHASE_CONFIG[currentPhaseKey];
  const currentColor = currentConfig.color;
  const currentGuidance = currentPhase ? GUIDANCE[currentPhaseKey][guidanceIdx] : '';

  const canBegin = (tab === 'standard' && selectedPreset !== null) ||
    (tab === 'goal' && selectedGoal !== null) ||
    (tab === 'custom' && buildPhases(customDurations).length > 0);

  return (
    <div style={{fontFamily:"'Raleway',sans-serif",background:'#030B14',minHeight:'100vh',color:'#E8F4F8',overflowX:'hidden'}}>
      {/* Ambient background glow */}
      <div style={{position:'fixed',top:0,left:0,right:0,bottom:0,pointerEvents:'none',zIndex:0,
        background: screen==='session'
          ? `radial-gradient(ellipse 60% 45% at 50% -10%, ${currentColor}12 0%, transparent 70%)`
          : 'radial-gradient(ellipse 60% 40% at 50% -5%, rgba(107,190,223,0.07) 0%, transparent 70%)'
      }}/>
      <div style={{position:'relative',zIndex:1}}>
        {screen === 'setup' ? (
          <SetupScreen
            tab={tab} setTab={setTab}
            selectedPreset={selectedPreset} setSelectedPreset={setSelectedPreset}
            selectedGoal={selectedGoal} setSelectedGoal={setSelectedGoal}
            customDurations={customDurations} setCustomDurations={setCustomDurations}
            soundEnv={soundEnv} setSoundEnv={changeEnv}
            toneVol={toneVol} setToneVol={setToneVol}
            envVol={envVol} setEnvVol={setEnvVol}
            voiceVol={voiceVol} setVoiceVol={setVoiceVol}
            isoEnabled={isoEnabled} setIsoEnabled={setIsoEnabled}
            voiceEnabled={voiceEnabled} setVoiceEnabled={setVoiceEnabled}
            wakeLockSupported={WAKE_LOCK_SUPPORTED}
            wakeLockEnabled={wakeLockEnabled} setWakeLockEnabled={setWakeLockEnabled}
            voices={voices} selectedVoiceIdx={selectedVoiceIdx} setSelectedVoiceIdx={setSelectedVoiceIdx}
            canBegin={canBegin} onBegin={beginSession}
          />
        ) : (
          <SessionScreen
            sessionPhases={sessionPhases}
            phaseIdx={timer.phaseIdx}
            phaseRemaining={timer.phaseRemaining}
            totalElapsed={timer.totalElapsed}
            totalDuration={timer.totalDuration}
            isPaused={timer.isPaused}
            guidanceVisible={guidanceVisible}
            currentGuidance={currentGuidance}
            currentConfig={currentConfig}
            currentColor={currentColor}
            toneVol={toneVol} setToneVol={setToneVol}
            isoVol={isoVol} setIsoVol={setIsoVol}
            isoEnabled={isoEnabled}
            envVol={envVol} setEnvVol={setEnvVol}
            soundEnv={soundEnv} onChangeEnv={changeEnv}
            voiceEnabled={voiceEnabled} onToggleVoice={toggleVoice}
            onTogglePause={togglePause}
            onEnd={endSession}
            canvasRef={canvasRef}
            sessionComplete={timer.isComplete}
          />
        )}
      </div>
    </div>
  );
}
