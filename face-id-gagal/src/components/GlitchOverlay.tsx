import {interpolate,useCurrentFrame} from 'remotion';
import {clamp} from '../util';
export function GlitchOverlay({start,duration=24}:{start:number;duration?:number}){
 const frame=useCurrentFrame(),t=frame-start;if(t<0||t>=duration)return null;
 const opacity=interpolate(t,[0,2,duration-5,duration],[0,.8,.55,0],clamp);
 return <div style={{position:'absolute',inset:0,pointerEvents:'none',opacity,zIndex:35,overflow:'hidden',mixBlendMode:'screen'}}>
 <div style={{position:'absolute',inset:0,background:'repeating-linear-gradient(to bottom,#00e5ff19 0px,#00e5ff19 2px,transparent 2px,transparent 8px)'}}/>
 {[0,1,2,3,4].map(i=><div key={i} style={{position:'absolute',top:`${(i*19+t*13)%100}%`,left:`${(i*47+t*7)%28-14}%`,height:i%2?5:14,width:'120%',background:i%2?'#ff2a4b55':'#00e5ff55',transform:`translateX(${(t%3-1)*15}px)`}}/>)}
 </div>;
}
