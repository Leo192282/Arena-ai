import {interpolate,useCurrentFrame} from 'remotion';
import type {SceneTiming} from '../types';
import {clamp,cue,fade} from '../util';
import {PhoneMockup} from '../components/PhoneMockup';
import {SceneFrame,MicroLabel} from '../components/SceneFrame';
export function Scene3Escalation({scene}:{scene:SceneTiming}){
 const f=useCurrentFrame(),play=cue(scene,'putar',.86),zoom=interpolate(f,[play,play+25],[1,1.8],clamp);
 return <SceneFrame frames={scene.durationFrames} tint="#455e68"><MicroLabel number="03" title="ARSIP"/>
 <div style={{transform:`scale(${zoom})`,transformOrigin:'48% 43%'}}><PhoneMockup><div style={{position:'absolute',inset:0,background:'#0c1015'}}/><div style={{position:'absolute',top:112,left:40,right:40}}><div style={{fontSize:26,color:'#8dc8e4'}}>‹ &nbsp; Album</div><div style={{fontSize:39,fontWeight:800,marginTop:20}}>Baru Dihapus</div><div style={{fontSize:19,color:'#8b9aa7',margin:'8px 0 28px'}}>9 item · Dihapus baru-baru ini</div>
 <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:8}}>{Array.from({length:9},(_,i)=><div key={i} style={{height:172,position:'relative',border:i===0?'3px solid #e9e8e1':'3px solid transparent',background:i===0?'linear-gradient(150deg,#65777b,#152628 48%,#0c1414)':'linear-gradient(145deg,#2e343b,#11151b 75%)',filter:i===0?'none':'brightness(.65)',borderRadius:4,overflow:'hidden'}}>{i===0&&<><div style={{position:'absolute',left:20,top:29,width:80,height:100,borderRadius:'50% 50% 10% 10%',background:'#a8b6ad25',filter:'blur(7px)'}}/><span style={{position:'absolute',right:8,bottom:8,fontSize:15,color:'white',fontWeight:700}}>00:10</span></>}</div>)}</div>
 <div style={{marginTop:40,fontSize:25,fontWeight:700}}>VID_ICU_04.mp4</div><div style={{marginTop:10,fontSize:25,color:'#e0b3ad'}}>11 Mei 2024</div><div style={{marginTop:38,borderTop:'1px solid #ffffff26',paddingTop:25,fontSize:20,color:'#9cabb8'}}>Video · 10 detik</div>
 <div style={{position:'relative',margin:'50px auto 0',width:112,height:112,borderRadius:'50%',border:'2px solid #f6fafc',display:'grid',placeItems:'center',fontSize:43}}>▶<div style={{position:'absolute',inset:-10,border:'3px solid white',borderRadius:'50%',opacity:f>=play?1-fade(f,play,13):0,transform:`scale(${f>=play?1+(f-play)*.035:1})`}}/></div>
 </div></PhoneMockup></div><div style={{position:'absolute',inset:0,background:'#000',opacity:fade(f,play+22,8),pointerEvents:'none'}}/>
 </SceneFrame>;
}
