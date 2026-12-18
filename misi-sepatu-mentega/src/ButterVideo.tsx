import React from 'react';
import * as THREE from 'three';
import {ThreeCanvas} from '@remotion/three';
import {AbsoluteFill,Audio,Sequence,staticFile,useCurrentFrame,useVideoConfig,spring} from 'remotion';
import {SceneWorld,shotFor} from './three/SceneWorld';
import {Subtitles} from './components/Subtitles';
import {cue} from './scenes/common';
import type {Timeline,SceneTiming} from './types';
import '@fontsource/inter/900.css';
function events(s:SceneTiming){const a:{f:number;name:string;v:number}[]=[];const add=(f:number,name:string,v=.55)=>a.push({f:Math.max(0,Math.round(f)),name,v});
 if(s.id===1)add(cue(s,'portal',.65),'sparkle',.36);
 if(s.id===2)add(cue(s,'meluncur',.4),'slip',.5);
 if(s.id===3){const f=cue(s,'berlari',.22);for(let t=f;t<s.audioFrames;t+=75)add(t,'patter',.35)}
 if(s.id===5){const f=cue(s,'hatchiii',.84);add(Math.max(0,f-75),'inhale',.42);add(f,'sneeze',.58);add(f+15,'slide',.4)}
 if(s.id===6)add(4,'crash',.6);
 if(s.id===7)add(cue(s,'ternyata',.15),'boom',.5);
 if(s.id===8){add(cue(s,'lemah',.2),'lowbat',.42);add(cue(s,'menekan',.46),'button',.6);const f=cue(s,'berputar',.6);for(let t=f;t<s.audioFrames;t+=75)add(t,'patter',.3)}
 return a.filter(x=>x.f<s.durationFrames)}
function Overlay({scene}:{scene:SceneTiming}){const f=useCurrentFrame(),{fps}=useVideoConfig(),shot=shotFor(scene,f,fps),pop=spring({frame:f,fps,config:{damping:12,stiffness:150}});return <><AbsoluteFill style={{pointerEvents:'none',background:'radial-gradient(ellipse at center,transparent 46%,rgba(5,7,24,.38) 100%)'}}/>{shot.speedLines&&<AbsoluteFill style={{pointerEvents:'none',opacity:.14,background:'repeating-conic-gradient(from 10deg at 50% 50%,transparent 0deg,transparent 7deg,rgba(255,255,255,.65) 7.5deg,transparent 8deg)'}}/>}{shot.comic&&<div style={{position:'absolute',top:120,right:65,color:'#fff27d',fontFamily:'Inter,sans-serif',fontSize:68,fontWeight:900,WebkitTextStroke:'4px #33203c',paintOrder:'stroke fill',transform:`rotate(-8deg) scale(${.9+pop*.15})`,filter:'drop-shadow(0 6px 4px #000)'}}>{shot.comic}</div>}<Subtitles scene={scene}/></>}
function SceneClip({scene}:{scene:SceneTiming}){return <AbsoluteFill style={{background:'#0b1026'}}><ThreeCanvas width={1080} height={1920} shadows="soft" camera={{fov:39,near:.1,far:250}} gl={{antialias:true,toneMapping:THREE.ACESFilmicToneMapping,toneMappingExposure:1.12}}><SceneWorld scene={scene}/></ThreeCanvas><Overlay scene={scene}/></AbsoluteFill>}
export function ButterVideo({timeline}:{timeline:Timeline}){const last=timeline.scenes[6]?.startFrame??0;return <AbsoluteFill style={{backgroundColor:'#0b1026'}}><Sequence durationInFrames={last}><Audio src={staticFile('audio/bgm_adventure.wav')} volume={.12}/></Sequence><Sequence from={last}><Audio src={staticFile('audio/bgm_royal.wav')} volume={.14}/></Sequence>{timeline.scenes.map(s=><Sequence key={s.id} from={s.startFrame} durationInFrames={s.durationFrames} name={`Adegan ${s.id}`}><SceneClip scene={s}/>{s.audio&&<Audio src={staticFile(s.audio)} volume={1}/>} {events(s).map((e,i)=><Sequence key={i} from={e.f}><Audio src={staticFile(`audio/sfx_${e.name}.wav`)} volume={e.v}/></Sequence>)}</Sequence>)}</AbsoluteFill>}
