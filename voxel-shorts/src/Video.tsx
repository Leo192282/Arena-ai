import React from 'react';
import {AbsoluteFill,Audio,Sequence,staticFile,useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Story3D} from './components/Story3D';
import {Subtitles} from './components/Subtitles';
import type {Scene,Timeline} from './types';
import '@fontsource/inter/900.css';
function cue(s:Scene,word:string,fallback:number){const w=s.words.find(x=>x.text.toLowerCase().replace(/[^a-z]/g,'').includes(word));return Math.round((w?.start??s.duration*fallback)*30)}
function sounds(story:'statue'|'cheese',s:Scene){const e:{f:number;n:string;v:number}[]=[];const add=(f:number,n:string,v=.45)=>e.push({f:Math.max(0,Math.round(f)),n,v});
 if(story==='statue'){
  if(s.id===1)[15,31,47,63].forEach(f=>add(f,'sfx_step',.3));
  if(s.id===2){add(cue(s,'menginjak',.4),'sfx_step');add(cue(s,'rumput',.5),'sfx_alert')}
  if(s.id===3)for(let f=25;f<s.durationFrames;f+=15)add(f,'sfx_tick',.2);
  if(s.id===4)add(cue(s,'menatap',.4),'sfx_hmm',.4);
  if(s.id===5)add(cue(s,'hatchiii',.03),'sfx_sneeze',.6);
  if(s.id===6)add(cue(s,'melepas',.22),'sfx_twist',.45);
 }else{
  if(s.id===2)add(cue(s,'keroncongan',.7),'sfx_stomach',.65);
  if(s.id===3){add(cue(s,'mengguncang',.1),'sfx_quake',.5);add(cue(s,'retak',.5),'sfx_crack',.55);add(cue(s,'berjatuhan',.8),'sfx_fall',.45)}
  if(s.id===4)add(cue(s,'terpeleset',.1),'sfx_fall',.55);
  if(s.id===5)add(cue(s,'bawah',.55),'sfx_whoosh',.45);
  if(s.id===6){add(8,'sfx_twist',.55);add(cue(s,'dragon',.8),'sfx_dragon',.55)}
 }return e.filter(x=>x.f<s.durationFrames)}
function Shot({story,scene}:{story:'statue'|'cheese';scene:Scene}){const frame=useCurrentFrame();return <AbsoluteFill style={{backgroundColor:'#140f21'}}><ThreeCanvas width={1080} height={1920} shadows camera={{fov:40,near:.1,far:100,position:[4,4,11]}} gl={{antialias:true,alpha:false}}><Story3D story={story} scene={scene}/></ThreeCanvas>
 <AbsoluteFill style={{pointerEvents:'none',background:'radial-gradient(ellipse at center, transparent 42%, rgba(5,3,12,.56) 100%)'}}/><Subtitles scene={scene}/>
 {story==='cheese'&&scene.id===6&&frame>scene.durationFrames-12&&<AbsoluteFill style={{backgroundColor:'#000',opacity:Math.min(1,(frame-(scene.durationFrames-12))/10)}}/>}</AbsoluteFill>}
export function Video({timeline,story}:{timeline:Timeline;story:'statue'|'cheese'}){return <AbsoluteFill style={{background:'#07060c'}}><Audio src={staticFile(`audio/${story}/bgm_sneaky.wav`)} volume={.17}/>{timeline.scenes.map(s=><Sequence key={s.id} from={s.startFrame} durationInFrames={s.durationFrames} name={`Scene ${s.id}`}><Shot story={story} scene={s}/>{s.audio&&<Audio src={staticFile(s.audio)} volume={1}/>} {sounds(story,s).map((x,i)=><Sequence key={i} from={x.f}><Audio src={staticFile(`audio/${story}/${x.n}.wav`)} volume={x.v}/></Sequence>)}</Sequence>)}</AbsoluteFill>}
