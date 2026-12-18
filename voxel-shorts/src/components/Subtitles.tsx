import {interpolate,spring,useCurrentFrame,useVideoConfig} from 'remotion';
import type {Scene} from '../types';
export function Subtitles({scene}:{scene:Scene}){
 const f=useCurrentFrame(),{fps}=useVideoConfig(),time=f/fps;
 const i=scene.words.findIndex((w,n)=>time>=w.start&&time<(scene.words[n+1]?.start??w.end+.16));if(i<0)return null;
 const start=Math.floor(i/4)*4,words=scene.words.slice(start,start+4),active=scene.words[i];
 const pop=spring({frame:Math.max(0,f-Math.round(active.start*fps)),fps,config:{damping:12,stiffness:220,mass:.5}});
 return <div style={{position:'absolute',bottom:'7%',left:70,right:70,display:'flex',justifyContent:'center',flexWrap:'wrap',columnGap:30,rowGap:3,textAlign:'center',fontFamily:'Inter, sans-serif',fontSize:60,lineHeight:1.2,fontWeight:900,textTransform:'uppercase',filter:'drop-shadow(0 4px 5px #000)',pointerEvents:'none'}}>{words.map((w,j)=><span key={start+j} style={{color:start+j===i?'#ffd700':'white',WebkitTextStroke:'3px #000',paintOrder:'stroke fill',transform:start+j===i?`scale(${interpolate(pop,[0,1],[.88,1.06])})`:undefined}}>{w.text}</span>)}</div>
}
