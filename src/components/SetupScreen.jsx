import { PHASE_CONFIG, STANDARD_PRESETS, GOAL_PRESETS, ENV_OPTIONS } from '../config.js';
import Toggle from './Toggle.jsx';

export default function SetupScreen(props) {
  const {
    tab, setTab, selectedPreset, setSelectedPreset,
    selectedGoal, setSelectedGoal,
    customDurations, setCustomDurations,
    soundEnv, setSoundEnv, toneVol, setToneVol, envVol, setEnvVol,
    voiceVol, setVoiceVol,
    isoEnabled, setIsoEnabled, voiceEnabled, setVoiceEnabled,
    wakeLockSupported, wakeLockEnabled, setWakeLockEnabled,
    voices, selectedVoiceIdx, setSelectedVoiceIdx,
    canBegin, onBegin,
  } = props;

  return (
    <div style={{maxWidth:680, margin:'0 auto', padding:'32px 20px 60px', minHeight:'100vh'}}>
      {/* Header */}
      <div style={{textAlign:'center', marginBottom:36}}>
        <div style={{fontSize:11, letterSpacing:'0.35em', color:'rgba(107,190,223,0.6)', marginBottom:8, fontWeight:600}}>
          YOGA NIDRA
        </div>
        <h1 style={{fontFamily:"'Cinzel',serif", fontSize:'clamp(26px,5vw,38px)', fontWeight:400, color:'#E8F4F8',
          letterSpacing:'0.06em', lineHeight:1.2, textShadow:'0 0 40px rgba(107,190,223,0.3)'}}>
          Guided Meditation
        </h1>
        <p style={{marginTop:10, color:'rgba(255,255,255,0.35)', fontSize:13, fontWeight:300}}>
          Binaural Entrainment · Isochronic Tones · Voice Guidance
        </p>
      </div>

      {/* Tabs */}
      <div style={{display:'flex', gap:4, marginBottom:24, background:'rgba(255,255,255,0.04)', borderRadius:24, padding:4}}>
        {['standard','goal','custom'].map(t => (
          <button key={t} onClick={()=>setTab(t)} style={{
            flex:1, padding:'9px 4px', borderRadius:20, border:'none', cursor:'pointer',
            fontFamily:"'Raleway',sans-serif", fontSize:13, fontWeight:600, letterSpacing:'0.04em',
            background: tab===t ? 'rgba(107,190,223,0.14)' : 'transparent',
            color: tab===t ? '#6BBEDF' : 'rgba(255,255,255,0.4)',
            transition:'all 0.2s', outline:'none'
          }}>
            {t==='standard'?'Standard':t==='goal'?'Goal-Based':'Custom'}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab==='standard' && (
        <div style={{display:'flex', flexDirection:'column', gap:12, marginBottom:28}}>
          {STANDARD_PRESETS.map(p=>(
            <div key={p.id} onClick={()=>setSelectedPreset(p.id)} style={{
              padding:'18px 22px', borderRadius:14, cursor:'pointer', transition:'all 0.2s',
              border:`1px solid ${selectedPreset===p.id?'rgba(107,190,223,0.4)':'rgba(255,255,255,0.08)'}`,
              background: selectedPreset===p.id ? 'rgba(107,190,223,0.07)' : 'rgba(255,255,255,0.03)',
              boxShadow: selectedPreset===p.id ? '0 0 20px rgba(107,190,223,0.08)' : 'none',
              display:'flex', alignItems:'center', gap:16
            }}>
              <div style={{fontSize:22, color: selectedPreset===p.id?'#6BBEDF':'rgba(255,255,255,0.3)', width:28}}>{p.icon}</div>
              <div style={{flex:1}}>
                <div style={{fontWeight:600, fontSize:15, color:'#E8F4F8', marginBottom:3}}>{p.label}
                  <span style={{marginLeft:10, fontSize:12, color:'rgba(107,190,223,0.7)', fontWeight:400}}>{p.duration}</span>
                </div>
                <div style={{fontSize:12, color:'rgba(255,255,255,0.4)'}}>{p.desc}</div>
              </div>
              {selectedPreset===p.id && <div style={{width:8,height:8,borderRadius:'50%',background:'#6BBEDF',flexShrink:0,boxShadow:'0 0 8px #6BBEDF'}}/>}
            </div>
          ))}
        </div>
      )}

      {tab==='goal' && (
        <div style={{display:'flex', flexDirection:'column', gap:10, marginBottom:28}}>
          {GOAL_PRESETS.map(p=>(
            <div key={p.id} onClick={()=>setSelectedGoal(p.id)} style={{
              padding:'15px 20px', borderRadius:14, cursor:'pointer', transition:'all 0.2s',
              border:`1px solid ${selectedGoal===p.id?p.color+'55':'rgba(255,255,255,0.07)'}`,
              background: selectedGoal===p.id ? p.color+'0D' : 'rgba(255,255,255,0.025)',
              boxShadow: selectedGoal===p.id ? `0 0 18px ${p.color}15` : 'none',
              display:'flex', alignItems:'center', gap:14
            }}>
              <div style={{width:10,height:10,borderRadius:'50%',background:p.color,flexShrink:0,
                boxShadow:`0 0 ${selectedGoal===p.id?'10px':'4px'} ${p.color}`,opacity:selectedGoal===p.id?1:0.5}}/>
              <div style={{flex:1}}>
                <div style={{fontWeight:600, fontSize:14, color: selectedGoal===p.id?p.color:'#C8D8E8', marginBottom:2}}>
                  {p.label}
                </div>
                <div style={{fontSize:12, color:'rgba(255,255,255,0.38)'}}>{p.desc}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab==='custom' && (
        <div style={{background:'rgba(255,255,255,0.025)', borderRadius:14, padding:'20px 22px', marginBottom:28,
          border:'1px solid rgba(255,255,255,0.07)'}}>
          {['alpha','theta','borderland','delta'].map(k=>(
            <div key={k} style={{marginBottom:18}}>
              <div style={{display:'flex',justifyContent:'space-between',marginBottom:7}}>
                <span style={{fontSize:13,fontWeight:500,color:PHASE_CONFIG[k].color}}>{PHASE_CONFIG[k].sub}</span>
                <span style={{fontSize:12,color:'rgba(255,255,255,0.45)'}}>{customDurations[k]} min</span>
              </div>
              <input type="range" min={0} max={30} value={customDurations[k]}
                style={{'--thumb':PHASE_CONFIG[k].color}}
                onChange={e=>setCustomDurations(p=>({...p,[k]:+e.target.value}))}/>
            </div>
          ))}
          {/* Come-up toggle */}
          <div style={{display:'flex',alignItems:'center',gap:12,marginBottom: customDurations.comeupEnabled?14:0}}>
            <Toggle on={customDurations.comeupEnabled} onChange={v=>setCustomDurations(p=>({...p,comeupEnabled:v}))} color="#D4AF7F"/>
            <span style={{fontSize:13,fontWeight:500,color:'#D4AF7F'}}>↑  Come-Up / Rising</span>
          </div>
          {customDurations.comeupEnabled && (
            <div style={{paddingLeft:4}}>
              <div style={{display:'flex',justifyContent:'space-between',marginBottom:7}}>
                <span style={{fontSize:12,color:'rgba(255,255,255,0.4)'}}>Duration</span>
                <span style={{fontSize:12,color:'rgba(255,255,255,0.45)'}}>{customDurations.comeup} min</span>
              </div>
              <input type="range" min={0} max={30} value={customDurations.comeup}
                style={{'--thumb':'#D4AF7F'}}
                onChange={e=>setCustomDurations(p=>({...p,comeup:+e.target.value}))}/>
            </div>
          )}
        </div>
      )}

      {/* Sound Environment */}
      <div style={{marginBottom:26}}>
        <div style={{fontSize:11,letterSpacing:'0.2em',color:'rgba(255,255,255,0.4)',marginBottom:12,fontWeight:600}}>SOUND ENVIRONMENT</div>
        <div style={{display:'flex',flexWrap:'wrap',gap:7}}>
          {ENV_OPTIONS.map(e=>(
            <button key={e} onClick={()=>setSoundEnv(e)} style={{
              padding:'7px 14px', borderRadius:20, border:`1px solid ${soundEnv===e?'rgba(107,190,223,0.4)':'rgba(255,255,255,0.1)'}`,
              background: soundEnv===e ? 'rgba(107,190,223,0.12)' : 'rgba(255,255,255,0.03)',
              color: soundEnv===e ? '#6BBEDF' : 'rgba(255,255,255,0.5)',
              fontSize:12, fontWeight:600, cursor:'pointer', fontFamily:"'Raleway',sans-serif",
              transition:'all 0.18s', outline:'none'
            }}>{e}</button>
          ))}
        </div>
      </div>

      {/* Volume sliders */}
      <div style={{display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(170px, 1fr))', gap:20, marginBottom:24}}>
        <div>
          <div style={{display:'flex',justifyContent:'space-between',marginBottom:8}}>
            <span style={{fontSize:12,color:'rgba(255,255,255,0.5)',fontWeight:500}}>Tone Volume</span>
            <span style={{fontSize:12,color:'rgba(255,255,255,0.35)'}}>{Math.round(toneVol*100)}%</span>
          </div>
          <input type="range" min={0} max={1} step={0.01} value={toneVol}
            style={{'--thumb':'#6BBEDF'}} onChange={e=>setToneVol(+e.target.value)}/>
        </div>
        <div>
          <div style={{display:'flex',justifyContent:'space-between',marginBottom:8}}>
            <span style={{fontSize:12,color:'rgba(255,255,255,0.5)',fontWeight:500}}>Env Volume</span>
            <span style={{fontSize:12,color:'rgba(255,255,255,0.35)'}}>{Math.round(envVol*100)}%</span>
          </div>
          <input type="range" min={0} max={1} step={0.01} value={envVol}
            style={{'--thumb':'#5EC9B4'}} onChange={e=>setEnvVol(+e.target.value)}/>
        </div>
        {voiceEnabled && (
          <div>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:8}}>
              <span style={{fontSize:12,color:'rgba(255,255,255,0.5)',fontWeight:500}}>Voice Volume</span>
              <span style={{fontSize:12,color:'rgba(255,255,255,0.35)'}}>{Math.round(voiceVol*100)}%</span>
            </div>
            <input type="range" min={0} max={1} step={0.01} value={voiceVol}
              style={{'--thumb':'#D4AF7F'}} onChange={e=>setVoiceVol(+e.target.value)}/>
          </div>
        )}
      </div>

      {/* Toggles */}
      <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:12, marginBottom:20}}>
        {[[isoEnabled,setIsoEnabled,'Isochronic Layer','#A07FE0'],
          [voiceEnabled,setVoiceEnabled,'Voice Guidance','#6BBEDF'],
          ...(wakeLockSupported ? [[wakeLockEnabled,setWakeLockEnabled,'Keep Screen Awake','#5EC9B4']] : []),
        ].map(([on,set,label,c])=>(
          <div key={label} style={{display:'flex',alignItems:'center',gap:10,padding:'12px 14px',
            background:'rgba(255,255,255,0.03)',borderRadius:10,border:'1px solid rgba(255,255,255,0.07)'}}>
            <Toggle on={on} onChange={set} color={c}/>
            <span style={{fontSize:12,fontWeight:500,color:'rgba(255,255,255,0.6)'}}>{label}</span>
          </div>
        ))}
      </div>

      {/* Voice selector */}
      {voiceEnabled && voices.length>0 && (
        <div style={{marginBottom:20}}>
          <div style={{fontSize:11,letterSpacing:'0.2em',color:'rgba(255,255,255,0.4)',marginBottom:10,fontWeight:600}}>VOICE</div>
          <select value={selectedVoiceIdx} onChange={e=>setSelectedVoiceIdx(+e.target.value)} style={{
            width:'100%', padding:'10px 14px', borderRadius:10,
            background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)',
            color:'#C8D8E8', fontFamily:"'Raleway',sans-serif", fontSize:13, outline:'none', cursor:'pointer'
          }}>
            {voices.map((v,i)=><option key={i} value={i} style={{background:'#0D1B2A'}}>{v.name} ({v.lang})</option>)}
          </select>
        </div>
      )}

      {/* Headphones notice */}
      <div style={{display:'flex',alignItems:'center',gap:10,padding:'12px 16px',
        background:'rgba(107,190,223,0.06)',borderRadius:10,border:'1px solid rgba(107,190,223,0.15)',marginBottom:28}}>
        <span style={{fontSize:16}}>🎧</span>
        <span style={{fontSize:12,color:'rgba(107,190,223,0.8)',lineHeight:1.5}}>
          <b style={{color:'#6BBEDF'}}>Headphones required</b> for binaural beats to work. Stereo earphones or over-ear headphones recommended.
        </span>
      </div>

      {/* Begin button */}
      <button onClick={canBegin?onBegin:undefined} style={{
        width:'100%', padding:'16px', borderRadius:14, cursor: canBegin?'pointer':'not-allowed',
        fontFamily:"'Cinzel',serif", fontSize:16, fontWeight:500, letterSpacing:'0.12em',
        background: canBegin
          ? 'linear-gradient(135deg, rgba(107,190,223,0.22) 0%, rgba(107,190,223,0.10) 100%)'
          : 'rgba(255,255,255,0.04)',
        color: canBegin ? '#6BBEDF' : 'rgba(255,255,255,0.2)',
        border: `1px solid ${canBegin?'rgba(107,190,223,0.35)':'rgba(255,255,255,0.07)'}`,
        boxShadow: canBegin ? '0 0 30px rgba(107,190,223,0.12)' : 'none',
        transition:'all 0.25s', outline:'none'
      }}>
        {canBegin ? 'Begin Session' : 'Select a Session to Begin'}
      </button>
    </div>
  );
}
