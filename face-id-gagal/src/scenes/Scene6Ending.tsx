import {interpolate,useCurrentFrame} from 'remotion';
import type {SceneTiming} from '../types';
import {clamp,fade,palette} from '../util';
import {GlitchOverlay} from '../components/GlitchOverlay';
import {SceneFrame,MicroLabel} from '../components/SceneFrame';
export function Scene6Ending({scene}:{scene:SceneTiming}){
 const f=useCurrentFrame(),hud=scene.audioFrames,countStart=hud+20,end=scene.durationFrames-15,offset=f-countStart;
 const number=offset<0?'':offset<30?'3':offset<60?'2':'1';
 const scaleY=interpolate(f,[end,end+8,end+13],[1,.004,0],clamp),scaleX=interpolate(f,[end+8,end+13,end+15],[1,.01,0],clamp),bar=interpolate(f,[hud+6,hud+40],[0,100],clamp);
 return <SceneFrame frames={scene.durationFrames} tint="#183947"><MicroLabel number="06" title="RESET"/>
 <div style={{position:'absolute',inset:0,display:'grid',placeItems:'center',opacity:1-fade(f,hud,5)}}><div style={{fontSize:23,letterSpacing:8,color:'#a8bac8'}}>SINYAL TERPUTUS</div></div>
 <div style={{position:'absolute',inset:0,background:'#03080b',opacity:fade(f,hud,4),transform:`scale(${scaleX},${scaleY})`,transformOrigin:'center',overflow:'hidden',boxShadow:f>=end?'0 0 35px #fff':'none'}}>
 <div style={{position:'absolute',inset:0,background:'repeating-linear-gradient(0deg,transparent 0,transparent 8px,#00d9ff0c 9px,#00d9ff0c 10px),radial-gradient(ellipse at center,#10272d,#03070a 70%)'}}/>
 <div style={{position:'absolute',top:250,left:100,right:100,fontFamily:'JetBrains Mono,monospace',letterSpacing:3}}><div style={{fontSize:29,fontWeight:700,color:palette.red}}>⚠ PERINGATAN SISTEM</div><div style={{height:2,background:'#ff2a4b66',margin:'25px 0 35px'}}/><div style={{fontSize:22,color:palette.cyan}}>UNIT #04 : KESADARAN TERDETEKSI</div><div style={{fontSize:19,color:'#85b6bf',marginTop:30}}>MENGHAPUS MEMORI...</div><div style={{height:12,background:'#20363a',marginTop:20,border:'1px solid #5ebbbd'}}><div style={{width:`${bar}%`,height:'100%',background:palette.cyan,boxShadow:'0 0 20px #00e5ff'}}/></div><div style={{textAlign:'right',fontSize:16,color:'#71aab4',marginTop:12}}>{Math.floor(bar)}%</div></div>
 <div style={{position:'absolute',top:690,left:0,right:0,textAlign:'center',font:'900 360px JetBrains Mono,monospace',color:'#eefeff',textShadow:'-8px 0 #ff2a4b,8px 0 #00e5ff,0 0 65px #00e5ff88',opacity:offset<0?0:.7+.3*Math.abs(Math.sin(offset*.4))}}>{number}</div>
 <div style={{position:'absolute',bottom:320,left:100,font:'18px JetBrains Mono,monospace',lineHeight:2,color:'#6a98a0'}}>&gt; IDENTITY CHECK: FAILED<br/>&gt; NEURAL BUFFER: PURGING<br/>&gt; REINITIALIZING UNIT...</div></div>
 <GlitchOverlay start={hud} duration={28}/>
 </SceneFrame>;
}
