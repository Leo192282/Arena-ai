import {interpolate,useCurrentFrame} from 'remotion';
import type {SceneTiming} from '../types';
import {clamp,FPS} from '../util';
export function Subtitles({scene}:{scene:SceneTiming}){
 const frame=useCurrentFrame(),t=frame/FPS;
 const index=scene.words.findIndex((w,i)=>t>=w.start && t<(scene.words[i+1]?.start??w.end+.15));
 if(index<0||t>scene.duration)return null;
 const start=Math.floor(index/4)*4,words=scene.words.slice(start,start+4),active=scene.words[index],local=(t-active.start)*FPS;
 const pop=interpolate(local,[0,3,8],[.91,1.08,1],clamp);
 return <div style={{position:'absolute',bottom:'22%',left:80,right:80,zIndex:50,textAlign:'center',pointerEvents:'none',fontFamily:'Inter, sans-serif',fontWeight:900,fontSize:60,lineHeight:1.32,letterSpacing:-0.4,textTransform:'uppercase',filter:'drop-shadow(0 5px 4px #000)'}}>
  {words.map((word,i)=><span key={start+i} style={{display:'inline-block',margin:'0 20px 0 0',color:start+i===index?'#ffe365':'#f9fbff',WebkitTextStroke:'2.5px #000',paintOrder:'stroke fill',transform:start+i===index?`scale(${pop})`:'none',textShadow:'0 3px 0 #000, 0 6px 14px #000'}}>{word.text}</span>)}
 </div>;
}
