import {interpolate,useCurrentFrame} from 'remotion';
import type {ReactNode} from 'react';
import {atProgress,clamp} from '../util';
export function SceneFrame({children,frames,tint='#5c8092'}:{children:ReactNode;frames:number;tint?:string}){
 const f=useCurrentFrame(),scale=atProgress(f,frames,1,1.06),opacity=interpolate(f,[0,10,Math.max(11,frames-9),frames],[0,1,1,0],clamp);
 return <div style={{position:'absolute',inset:0,opacity,overflow:'hidden',background:'#05070b',color:'#f5f7fa',fontFamily:'Inter, sans-serif'}}><div style={{position:'absolute',inset:0,transform:`scale(${scale})`}}>
 <div style={{position:'absolute',inset:0,background:`radial-gradient(ellipse at 50% 42%, ${tint}40, transparent 62%), linear-gradient(155deg, #111b27, #05070b 58%, #09090e)`}}/>{children}</div></div>;
}
export function MicroLabel({number,title}:{number:string;title:string}){return <div style={{position:'absolute',top:115,left:90,right:90,display:'flex',justifyContent:'space-between',fontSize:19,fontWeight:700,letterSpacing:5,color:'#a9b4bd99'}}><span>FACE ID GAGAL</span><span>{number} / {title}</span></div>}
