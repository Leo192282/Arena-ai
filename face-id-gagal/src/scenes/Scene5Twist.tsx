import {interpolate,spring,useCurrentFrame,useVideoConfig} from 'remotion';
import type {SceneTiming} from '../types';
import {clamp,cue,fade,palette} from '../util';
import {PhoneMockup} from '../components/PhoneMockup';
import {SceneFrame,MicroLabel} from '../components/SceneFrame';
function Bubble({frame,start,children}:{frame:number;start:number;children:React.ReactNode}){
 const {fps}=useVideoConfig(),p=spring({frame:Math.max(0,frame-start),fps,config:{damping:18,stiffness:135}});
 return <div style={{opacity:frame<start?0:1,transform:`translateY(${(1-p)*30}px) scale(${.96+.04*p})`,background:'#26313d',padding:'23px 26px',borderRadius:'5px 24px 24px 24px',fontSize:28,lineHeight:1.4,color:'#f2f6f9',marginBottom:22,maxWidth:'95%',boxShadow:'0 7px 16px #0004'}}>{children}<div style={{textAlign:'right',fontSize:13,color:'#9daab6',marginTop:10}}>23:14</div></div>;
}
export function Scene5Twist({scene}:{scene:SceneTiming}){
 const f=useCurrentFrame(),first=cue(scene,'Jangan',.36),second=cue(scene,'asli',.58),third=Math.max(second+8,cue(scene,'keempat',.88)-18),impact=cue(scene,'keempat',.9);
 const shake=f>=impact&&f<impact+15?Math.sin((f-impact)*2.8)*9:0,zoom=interpolate(f,[impact,impact+18],[1,1.075],clamp);
 return <SceneFrame frames={scene.durationFrames} tint="#5c303a"><MicroLabel number="05" title="PESAN MASUK"/>
 <PhoneMockup style={{transform:`rotate(-2deg) translateX(${shake}px) scale(${zoom})`}}><div style={{position:'absolute',inset:0,background:'#0b1118'}}/><div style={{position:'absolute',top:70,left:0,right:0,height:110,display:'flex',alignItems:'center',gap:20,padding:'0 32px',background:'#171f29',borderBottom:'1px solid #ffffff18'}}><div style={{fontSize:34,color:'#9dbfd3'}}>‹</div><div style={{width:60,height:60,borderRadius:'50%',background:'linear-gradient(135deg,#dfa7a6,#735163)',display:'grid',placeItems:'center',fontSize:26}}>♥</div><div><div style={{fontSize:28,fontWeight:800}}>Istriku ❤️</div><div style={{fontSize:18,color:'#a2b3bd',marginTop:5}}>{f<first?'mengetik...':'online'}</div></div></div>
 <div style={{position:'absolute',top:220,left:30,right:30}}><div style={{textAlign:'center',fontSize:16,color:'#8b9aa6',marginBottom:35}}>HARI INI · 23:14</div><Bubble frame={f} start={first}>Jangan keluar dari kamar mandi.</Bubble><Bubble frame={f} start={second}>Yang asli tidak selamat.</Bubble><Bubble frame={f} start={third}>Dan kamu... sudah <b style={{color:palette.red}}>yang keempat.</b></Bubble></div>
 <div style={{position:'absolute',bottom:76,left:30,right:30,padding:'18px 24px',borderRadius:40,background:'#202a33',color:'#75828c',fontSize:23}}>Pesan...</div></PhoneMockup>
 <div style={{position:'absolute',inset:0,background:'#fd1d40',opacity:fade(f,impact,2)*(1-fade(f,impact+3,8))*.18,pointerEvents:'none'}}/>
 </SceneFrame>;
}
