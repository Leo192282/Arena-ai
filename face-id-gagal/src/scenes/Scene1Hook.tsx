import {interpolate,useCurrentFrame} from 'remotion';
import type {SceneTiming} from '../types';
import {clamp,cue,fade,palette} from '../util';
import {PhoneMockup} from '../components/PhoneMockup';
import {SceneFrame,MicroLabel} from '../components/SceneFrame';
function FaceIcon({error}:{error:boolean}){return <svg width="190" height="190" viewBox="0 0 128 128" fill="none" stroke={error?palette.red:'#e3f5ff'} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" style={{filter:`drop-shadow(0 0 20px ${error?'#ff2a4b99':'#91e8ffaa'})`}}><path d="M12 43V27Q12 12 27 12H43 M85 12H101Q116 12 116 27V43 M12 85V101Q12 116 27 116H43 M85 116H101Q116 116 116 101V85"/><path d="M42 48V62 M86 48V62 M64 43V74H57 M42 82Q64 101 86 82"/></svg>}
export function Scene1Hook({scene}:{scene:SceneTiming}){
 const f=useCurrentFrame(),fail=cue(scene,'tidak',.68),error=f>=fail,shake=error&&f<fail+18?Math.sin((f-fail)*2.5)*10:0;
 return <SceneFrame frames={scene.durationFrames}><MicroLabel number="01" title="23:14"/>
 {[...Array(46)].map((_,i)=>{const top=((f*(5+i%4)+i*79)%2150)-120;return <div key={i} style={{position:'absolute',left:`${(i*37)%100}%`,top,width:2,height:45+(i%5)*14,background:'linear-gradient(transparent,#c4e8ff77,transparent)',transform:'rotate(10deg)',opacity:.22+(i%3)*.08}}/>})}
 <PhoneMockup style={{transform:`translateX(${shake}px)`}}><div style={{position:'absolute',inset:0,background:'radial-gradient(ellipse at 50% 25%,#344a5f,#141d2b 55%,#080b12)'}}/>
 <div style={{position:'absolute',top:135,left:0,right:0,textAlign:'center',fontWeight:700,fontSize:105,letterSpacing:-4}}>23:14</div><div style={{position:'absolute',top:265,left:0,right:0,textAlign:'center',fontSize:26,color:'#e2ecf3'}}>Kamis, 14 Mei 2026</div>
 <div style={{position:'absolute',top:485,left:0,right:0,display:'grid',justifyItems:'center'}}><FaceIcon error={error}/>{!error&&<div style={{position:'absolute',top:interpolate(f%60,[0,60],[5,180]),width:190,height:3,background:'#b2f1ff',boxShadow:'0 0 18px #6deaff'}}/>}<div style={{fontSize:27,fontWeight:700,marginTop:46,color:error?palette.red:'#f4f8fa'}}>{error?'Wajah Tidak Dikenali':'Memindai wajah…'}</div><div style={{fontSize:18,marginTop:12,color:'#c8d1db88'}}>{error?'Geser ke atas untuk PIN':'Lihat ke arah kamera'}</div></div>
 <div style={{position:'absolute',bottom:100,left:46,right:46,display:'flex',justifyContent:'space-between',fontSize:28,opacity:fade(f,10)}}><span>◉</span><span>◫</span></div></PhoneMockup>
 </SceneFrame>;
}
