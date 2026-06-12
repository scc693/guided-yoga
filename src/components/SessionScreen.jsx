import { PHASE_CONFIG, ENV_OPTIONS, fmt } from '../config.js';
import Toggle from './Toggle.jsx';

export default function SessionScreen(props) {
  const {
    sessionPhases, phaseIdx, phaseRemaining, totalElapsed, totalDuration,
    isPaused, guidanceVisible, currentGuidance,
    currentConfig, currentColor, toneVol, setToneVol,
    isoVol, setIsoVol, isoEnabled,
    envVol, setEnvVol, soundEnv, onChangeEnv,
    voiceEnabled, onToggleVoice,
    onTogglePause, onEnd, canvasRef, sessionComplete,
  } = props;

  const totalDur = totalDuration || 1;
  const progress = Math.min(totalElapsed/totalDur, 1);

  // Phase segmented bar
  let elapsed = 0;
  const segments = sessionPhases.map((p, i) => {
    const width = p.dur/totalDur;
    elapsed += p.dur;
    const isActive = i===phaseIdx;
    const isDone = i<phaseIdx;
    const fill = isDone ? 1 : isActive ? Math.max(0, 1-(phaseRemaining/p.dur)) : 0;
    return {key:p.key, width, fill, isActive, isDone};
  });

  if (sessionComplete) {
    return (
      <div style={{minHeight:'100vh',display:'flex',flexDirection:'column',alignItems:'center',
        justifyContent:'center',padding:24,textAlign:'center'}}>
        <div style={{fontSize:40,marginBottom:20}}>✦</div>
        <h2 style={{fontFamily:"'Cinzel',serif",fontSize:28,fontWeight:400,color:'#E8F4F8',
          letterSpacing:'0.08em',marginBottom:12,textShadow:'0 0 30px rgba(107,190,223,0.4)'}}>
          Session Complete
        </h2>
        <p style={{color:'rgba(255,255,255,0.45)',fontSize:14,marginBottom:32,maxWidth:320,lineHeight:1.7}}>
          Rest here for a moment. Allow awareness to gently return.
        </p>
        <button onClick={onEnd} style={{
          padding:'13px 36px', borderRadius:30, border:'1px solid rgba(107,190,223,0.4)',
          background:'rgba(107,190,223,0.1)', color:'#6BBEDF',
          fontFamily:"'Cinzel',serif", fontSize:14, letterSpacing:'0.1em', cursor:'pointer'
        }}>Return to Setup</button>
      </div>
    );
  }

  return (
    <div style={{minHeight:'100vh',display:'flex',flexDirection:'column',padding:'20px 20px 32px',
      maxWidth:680,margin:'0 auto'}}>

      {/* Phase timeline */}
      <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:12,marginBottom:28,flexWrap:'wrap'}}>
        {sessionPhases.map((p,i) => {
          const cfg=PHASE_CONFIG[p.key];
          const isActive=i===phaseIdx;
          const isDone=i<phaseIdx;
          return (
            <div key={i} style={{display:'flex',alignItems:'center',gap:12}}>
              <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:5}}>
                <div className={isActive?'pulse-ring':''} style={{
                  width: isActive?14:8, height: isActive?14:8, borderRadius:'50%',
                  background: isDone?cfg.color:isActive?cfg.color:'rgba(255,255,255,0.15)',
                  boxShadow: isActive?`0 0 16px ${cfg.color}, 0 0 30px ${cfg.color}44`
                    : isDone?`0 0 6px ${cfg.color}66`:'none',
                  transition:'all 0.4s', flexShrink:0
                }}/>
                <span style={{fontSize:9,letterSpacing:'0.12em',fontWeight:600,
                  color: isActive?cfg.color:isDone?cfg.color+'99':'rgba(255,255,255,0.25)',
                  transition:'color 0.4s'}}>
                  {p.key.toUpperCase()}
                </span>
              </div>
              {i<sessionPhases.length-1 && (
                <div style={{width:20,height:1,background:`linear-gradient(90deg,${
                  i<phaseIdx?PHASE_CONFIG[sessionPhases[i].key].color+'66':'rgba(255,255,255,0.08)'
                },${
                  i+1<phaseIdx?PHASE_CONFIG[sessionPhases[i+1].key].color+'66':'rgba(255,255,255,0.08)'
                })`}}/>
              )}
            </div>
          );
        })}
      </div>

      {/* Phase name */}
      <div style={{textAlign:'center',marginBottom:18}}>
        <div style={{fontSize:11,letterSpacing:'0.3em',color:currentColor+'99',
          fontWeight:600,marginBottom:8,transition:'color 0.8s'}}>
          {currentConfig.sub}
        </div>
        <h2 style={{
          fontFamily:"'Cinzel',serif", fontSize:'clamp(22px,4.5vw,34px)', fontWeight:400,
          color:currentColor, letterSpacing:'0.06em',
          textShadow:`0 0 40px ${currentColor}88, 0 0 80px ${currentColor}44`,
          transition:'color 0.8s, text-shadow 0.8s'
        }}>
          {currentConfig.label}
        </h2>
      </div>

      {/* Timer */}
      <div style={{textAlign:'center',marginBottom:20}}>
        <span style={{
          fontFamily:"'Cinzel',serif", fontSize:'clamp(32px,6vw,52px)', fontWeight:400,
          color:'rgba(255,255,255,0.9)', letterSpacing:'0.04em',
          textShadow:`0 0 20px ${currentColor}55`
        }}>
          {fmt(phaseRemaining)}
        </span>
      </div>

      {/* Canvas visualizer */}
      <div style={{marginBottom:18,borderRadius:14,overflow:'hidden',
        background:'rgba(255,255,255,0.02)',border:`1px solid ${currentColor}22`,
        boxShadow:`0 0 30px ${currentColor}10`}}>
        <canvas ref={canvasRef} width={640} height={120} style={{width:'100%',height:120,display:'block'}}/>
      </div>

      {/* Guidance text */}
      <div style={{textAlign:'center',minHeight:60,marginBottom:18,
        display:'flex',alignItems:'center',justifyContent:'center',padding:'0 20px'}}>
        <p key={currentGuidance} className={guidanceVisible?'fade-up':'fade-down'} style={{
          fontFamily:"'Raleway',sans-serif", fontSize:'clamp(13px,2.5vw,16px)',
          fontWeight:300, color:'rgba(255,255,255,0.72)', lineHeight:1.7, fontStyle:'italic',
          letterSpacing:'0.01em', textShadow:`0 0 30px ${currentColor}44`
        }}>
          "{currentGuidance}"
        </p>
      </div>

      {/* Phase segmented bar */}
      <div style={{marginBottom:10}}>
        <div style={{height:4,borderRadius:2,overflow:'hidden',display:'flex',gap:2,marginBottom:6}}>
          {segments.map((seg,i)=>(
            <div key={i} style={{flex:seg.width,borderRadius:2,background:'rgba(255,255,255,0.07)',position:'relative',overflow:'hidden'}}>
              <div style={{
                position:'absolute',top:0,left:0,height:'100%',
                width:`${seg.fill*100}%`,
                background:PHASE_CONFIG[seg.key].color,
                boxShadow: seg.isActive ? `0 0 8px ${PHASE_CONFIG[seg.key].color}` : 'none',
                transition:'width 1s linear'
              }}/>
            </div>
          ))}
        </div>
        {/* Overall progress */}
        <div style={{height:2,borderRadius:1,background:'rgba(255,255,255,0.06)',overflow:'hidden'}}>
          <div style={{height:'100%',background:`linear-gradient(90deg,${currentColor}88,${currentColor})`,
            width:`${progress*100}%`,transition:'width 1s linear',borderRadius:1}}/>
        </div>
        <div style={{display:'flex',justifyContent:'space-between',marginTop:5}}>
          <span style={{fontSize:10,color:'rgba(255,255,255,0.28)'}}>{fmt(totalElapsed)} elapsed</span>
          <span style={{fontSize:10,color:'rgba(255,255,255,0.28)'}}>{fmt(Math.max(0,totalDuration-totalElapsed))} remaining</span>
        </div>
      </div>

      {/* Live readout */}
      <div style={{display:'flex',gap:8,justifyContent:'center',marginBottom:16,flexWrap:'wrap'}}>
        {[
          ['Binaural',`${currentConfig.binauralHz} Hz`],
          ['Carrier',`${currentConfig.carrierHz} Hz`],
          ...(isoEnabled ? [['Iso Pulse',`${currentConfig.binauralHz} Hz`]] : []),
        ].map(([label,val])=>(
          <div key={label} style={{padding:'6px 14px',borderRadius:20,
            background:'rgba(255,255,255,0.04)',border:`1px solid ${currentColor}22`,
            textAlign:'center',minWidth:90}}>
            <div style={{fontSize:9,letterSpacing:'0.15em',color:currentColor+'88',fontWeight:600,marginBottom:2}}>{label.toUpperCase()}</div>
            <div style={{fontSize:12,color:'rgba(255,255,255,0.7)',fontWeight:500,fontFamily:"'Cinzel',serif"}}>{val}</div>
          </div>
        ))}
      </div>

      {/* Environment switcher */}
      <div style={{display:'flex',flexWrap:'wrap',gap:6,justifyContent:'center',marginBottom:18}}>
        {ENV_OPTIONS.map(e=>(
          <button key={e} onClick={()=>onChangeEnv(e)} style={{
            padding:'5px 11px', borderRadius:16, border:`1px solid ${soundEnv===e?currentColor+'66':'rgba(255,255,255,0.08)'}`,
            background: soundEnv===e ? currentColor+'1A' : 'rgba(255,255,255,0.025)',
            color: soundEnv===e ? currentColor : 'rgba(255,255,255,0.4)',
            fontSize:11, fontWeight:600, cursor:'pointer', fontFamily:"'Raleway',sans-serif",
            transition:'all 0.18s', outline:'none'
          }}>{e}</button>
        ))}
      </div>

      {/* Controls */}
      <div style={{display:'flex',flexDirection:'column',gap:14}}>
        <div style={{display:'flex',alignItems:'center',gap:12}}>
          <span style={{fontSize:11,color:'rgba(255,255,255,0.4)',whiteSpace:'nowrap',minWidth:42}}>Vol {Math.round(toneVol*100)}%</span>
          <input type="range" min={0} max={1} step={0.01} value={toneVol}
            style={{'--thumb':currentColor}} onChange={e=>setToneVol(+e.target.value)}/>
        </div>
        {isoEnabled && (
          <div style={{display:'flex',alignItems:'center',gap:12}}>
            <span style={{fontSize:11,color:'rgba(160,127,224,0.7)',whiteSpace:'nowrap',minWidth:42}}>Iso {Math.round(isoVol*100)}%</span>
            <input type="range" min={0} max={0.6} step={0.01} value={isoVol}
              style={{'--thumb':'#A07FE0'}} onChange={e=>setIsoVol(+e.target.value)}/>
          </div>
        )}
        {soundEnv!=='None' && (
          <div style={{display:'flex',alignItems:'center',gap:12}}>
            <span style={{fontSize:11,color:'rgba(94,201,180,0.7)',whiteSpace:'nowrap',minWidth:42}}>Env {Math.round(envVol*100)}%</span>
            <input type="range" min={0} max={1} step={0.01} value={envVol}
              style={{'--thumb':'#5EC9B4'}} onChange={e=>setEnvVol(+e.target.value)}/>
          </div>
        )}
        <div style={{display:'flex',alignItems:'center',gap:12}}>
          <span style={{fontSize:11,color:'rgba(107,190,223,0.7)',whiteSpace:'nowrap',minWidth:42}}>Voice</span>
          <Toggle on={voiceEnabled} onChange={onToggleVoice} color="#6BBEDF"/>
        </div>
        <div style={{display:'flex',gap:10,justifyContent:'center'}}>
          <button onClick={onTogglePause} style={{
            flex:1, maxWidth:180, padding:'13px', borderRadius:12, border:`1px solid ${currentColor}44`,
            background:`${currentColor}12`, color:currentColor,
            fontFamily:"'Raleway',sans-serif", fontSize:13, fontWeight:600,
            letterSpacing:'0.06em', cursor:'pointer', outline:'none', transition:'all 0.2s'
          }}>
            {isPaused ? '▶  Resume' : '⏸  Pause'}
          </button>
          <button onClick={onEnd} style={{
            flex:1, maxWidth:140, padding:'13px', borderRadius:12,
            border:'1px solid rgba(255,255,255,0.12)',
            background:'rgba(255,255,255,0.04)', color:'rgba(255,255,255,0.4)',
            fontFamily:"'Raleway',sans-serif", fontSize:13, fontWeight:600,
            letterSpacing:'0.06em', cursor:'pointer', outline:'none', transition:'all 0.2s'
          }}>
            ✕  End
          </button>
        </div>
      </div>
    </div>
  );
}
