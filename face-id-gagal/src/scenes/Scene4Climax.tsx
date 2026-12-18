import {interpolate,useCurrentFrame} from 'remotion';
import type {SceneTiming} from '../types';
import {clamp,cue,fade,palette} from '../util';
import {SceneFrame,MicroLabel} from '../components/SceneFrame';
export function Scene4Climax({scene}:{scene:SceneTiming}){
 const f=useCurrentFrame(),flat=cue(scene,'berhenti',.37),face=cue(scene,'wajahku',.82),dead=f>=flat,progress=interpolate(f,[0,Math.max(1,flat)],[0,1],clamp);
 const path='M 0 150 L 105 150 L 125 140 L 140 160 L 155 150 L 225 150 L 245 135 L 260 175 L 275 48 L 290 235 L 305 150 L 385 150 L 410 141 L 425 160 L 440 150 L 510 150 L 530 135 L 545 175 L 560 48 L 575 235 L 590 150 L 680 150 L 700 140 L 715 160 L 730 150 L 800 150 L 820 135 L 835 175 L 850 48 L 865 235 L 880 150 L 1000 150';
 return <SceneFrame frames={scene.durationFrames} tint="#1b5147"><MicroLabel number="04" title="ICU FOOTAGE"/>
 <div style={{position:'absolute',inset:'225px 40px 250px',border:'2px solid #59ac8c55',borderRadius:8,background:'repeating-linear-gradient(0deg,transparent 0,transparent 49px,#35dc8920 50px), repeating-linear-gradient(90deg,#09110f 0,#09110f 49px,#35dc8920 50px)',boxShadow:'inset 0 0 150px #000'}}>
 <div style={{position:'absolute',top:46,left:45,font:'bold 21px JetBrains Mono,monospace',color:'#a6d8c5'}}>REC <span style={{color:'#ff324d'}}>●</span> 11/05/2024 &nbsp;04:12:09</div>
 <div style={{position:'absolute',top:180,left:45,font:'bold 19px JetBrains Mono,monospace',color:'#69ae93'}}>LEAD II <span style={{marginLeft:30,opacity:.7}}>25 mm/s</span></div>
 <svg viewBox="0 0 1000 300" style={{position:'absolute',top:380,left:0,width:'100%',height:300,overflow:'visible',filter:`drop-shadow(0 0 14px ${dead?'#ff274c':'#00ff88'})`}}>
 {!dead?<path d={path} fill="none" stroke={palette.green} strokeWidth="5" pathLength="1" strokeDasharray="1" strokeDashoffset={1-progress}/>:<path d="M0 150 L1000 150" fill="none" stroke={palette.red} strokeWidth="6"/>}</svg>
 <div style={{position:'absolute',bottom:150,right:70,textAlign:'right',fontFamily:'JetBrains Mono,monospace',color:dead?palette.red:palette.green,textShadow:`0 0 30px ${dead?'#ff2a4b88':'#00ff8866'}`}}><span style={{fontSize:150,fontWeight:900}}>{dead?'00':'72'}</span><span style={{fontSize:36}}> BPM</span></div>
 <div style={{position:'absolute',bottom:60,left:45,font:'20px JetBrains Mono,monospace',color:'#8ec8a5'}}>SPO₂ &nbsp; {dead?'--':'98'}% &nbsp; / &nbsp; SIGNAL {dead?'LOST':'STABLE'}</div>
 </div>
 <div style={{position:'absolute',inset:0,background:'#fff',opacity:interpolate(f,[flat,flat+2,flat+7],[0,.7,0],clamp),pointerEvents:'none'}}/>
 <div style={{position:'absolute',top:'47%',width:'100%',textAlign:'center',fontFamily:'JetBrains Mono,monospace',fontWeight:900,fontSize:200,color:'#ff264b',opacity:fade(f,face,6)*(.08+.06*Math.abs(Math.sin(f*.7)))}}>00 BPM</div>
 </SceneFrame>;
}
