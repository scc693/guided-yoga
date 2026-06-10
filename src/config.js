// ─── PHASE CONFIG ─────────────────────────────────────────────────────────────
export const PHASE_CONFIG = {
  alpha:      {binauralHz:9,   carrierHz:120, speechRate:0.78, speechPitch:0.90, label:"Entering Stillness", sub:"α  Alpha Waves",    color:"#6BBEDF"},
  theta:      {binauralHz:6.5, carrierHz:100, speechRate:0.72, speechPitch:0.85, label:"Deep Descent",       sub:"θ  Theta Waves",    color:"#A07FE0"},
  borderland: {binauralHz:4,   carrierHz:90,  speechRate:0.65, speechPitch:0.82, label:"The Threshold",      sub:"⊗  Borderland",     color:"#5EC9B4"},
  delta:      {binauralHz:2,   carrierHz:80,  speechRate:0.60, speechPitch:0.80, label:"Deep Restoration",   sub:"δ  Delta Waves",    color:"#4A82C2"},
  comeup:     {binauralHz:10,  carrierHz:120, speechRate:0.75, speechPitch:0.90, label:"Returning",          sub:"↑  Rising Waves",   color:"#D4AF7F"},
};

export const WAVE_PARAMS = {
  alpha:      {freq:0.014, amp:28, speed:0.9},
  theta:      {freq:0.009, amp:42, speed:0.55},
  borderland: {freq:0.006, amp:55, speed:0.34},
  delta:      {freq:0.004, amp:63, speed:0.2},
  comeup:     {freq:0.012, amp:32, speed:0.75},
};

export const GUIDANCE = {
  alpha:[
    "Allow your body to become heavy and still",
    "Feel the weight of your limbs releasing gently into the earth",
    "Notice the rhythm of your breath without trying to change it",
    "Let your eyes soften completely behind closed lids",
    "Scan slowly from the crown of your head to the soles of your feet",
    "Feel each muscle quietly releasing its tension one by one",
    "You are completely safe here resting in this stillness",
    "Allow all effort to dissolve gently and fully away",
    "Rest in the quiet space that exists between each breath",
  ],
  theta:[
    "You are drifting deeper into the inner landscape",
    "Images may arise and dissolve like clouds gently passing",
    "Follow the quiet current of awareness ever deeper",
    "You may sense colors or shapes forming in the soft darkness",
    "Let each thought pass through you like a distant wave",
    "You are becoming the still and silent witness within",
    "Rest in the luminous space between waking and dreaming",
    "Allow the deeper mind to speak in its own quiet language",
    "The boundary between inner and outer world softly dissolves",
  ],
  borderland:[
    "You stand now at the living threshold between all worlds",
    "Here the boundary between sleep and waking gently dissolves",
    "Hypnagogic images may arise without any effort at all",
    "Allow whatever emerges to pass freely without grasping",
    "You remain gently aware even as you descend into great depth",
    "This is the sacred borderland at the edge of consciousness",
    "The witness within you remains perfectly steady and clear",
    "Float in the vast luminous space between all inner states",
    "Rest at the edge of the infinite that lies quietly within",
  ],
  delta:[
    "Surrender fully and completely into deep restoration",
    "Every cell of your body is gently renewing itself now",
    "Release everything that no longer serves you into the stillness",
    "In this profound quiet all true healing becomes possible",
    "You are held completely and unconditionally by awareness",
    "Let go even deeper into a state of absolute rest",
    "The body rests while consciousness remains softly present",
    "Deep in the delta you are fully and completely restored",
    "Nothing at all is required of you in this profound rest",
  ],
  comeup:[
    "Gently begin to sense the pleasant weight of your body",
    "Feel your breath becoming slightly fuller and more alive",
    "Softly wiggle your fingers and toes when you feel ready",
    "Carry the deep peace of this practice back with you",
    "You are returning feeling refreshed and completely renewed",
    "Bring your awareness slowly and gently back to the room",
    "Take a long deep nourishing breath all the way in",
    "When you feel ready gently and slowly open your eyes",
    "The stillness you found here is always within your reach",
  ],
};

export const STANDARD_PRESETS = [
  {id:'short',  label:'Short',  duration:'~20 min', icon:'◌', desc:'A focused restoration for busy days',           phases:{alpha:5,  theta:4,  borderland:3,  delta:5,  comeup:3, comeupEnabled:true}},
  {id:'medium', label:'Medium', duration:'~35 min', icon:'◎', desc:'A balanced practice for deep renewal',          phases:{alpha:8,  theta:7,  borderland:5,  delta:10, comeup:5, comeupEnabled:true}},
  {id:'long',   label:'Long',   duration:'~50 min', icon:'●', desc:'A full immersive journey of deep consciousness', phases:{alpha:10, theta:10, borderland:8,  delta:15, comeup:7, comeupEnabled:true}},
];

export const GOAL_PRESETS = [
  {id:'hypnagogic',    label:'Hypnagogic',    color:'#5EC9B4', desc:'Extended borderland for vivid hypnagogic exploration',     phases:{alpha:5,  theta:5,  borderland:15, delta:5,  comeup:3, comeupEnabled:true}},
  {id:'deep_restore',  label:'Deep Restore',  color:'#4A82C2', desc:'Extended delta immersion for maximum cellular restoration', phases:{alpha:8,  theta:8,  borderland:8,  delta:20, comeup:0, comeupEnabled:false}},
  {id:'visualization', label:'Visualization', color:'#A07FE0', desc:'Extended theta for vivid creative inner imagery',           phases:{alpha:5,  theta:15, borderland:5,  delta:5,  comeup:5, comeupEnabled:true}},
  {id:'stress_relief', label:'Stress Relief', color:'#6BBEDF', desc:'Extended alpha for deep nervous system release',            phases:{alpha:15, theta:8,  borderland:5,  delta:5,  comeup:5, comeupEnabled:true}},
  {id:'sleep_onset',   label:'Sleep Onset',   color:'#7090C0', desc:'Long delta descent for natural sleep transition',           phases:{alpha:5,  theta:5,  borderland:5,  delta:25, comeup:0, comeupEnabled:false}},
];

export const ENV_OPTIONS = [
  'None', 'Brown Noise', 'Ocean Waves', 'Rain', 'Thunderstorm',
  'Drippy Cave', 'Wind', 'Stream', 'Night Crickets',
];

// Seconds between spoken guidance lines
export const GUIDANCE_INTERVAL = 30;

export function buildPhases(d) {
  const r = [];
  for (const k of ['alpha', 'theta', 'borderland', 'delta']) {
    const m = d[k] || 0;
    if (m > 0) r.push({key: k, dur: m * 60});
  }
  if (d.comeupEnabled && (d.comeup || 0) > 0) r.push({key: 'comeup', dur: d.comeup * 60});
  return r;
}

export function fmt(s) {
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
}
