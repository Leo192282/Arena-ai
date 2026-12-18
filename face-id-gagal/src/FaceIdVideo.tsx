import {Audio,AbsoluteFill,Sequence,staticFile} from 'remotion';
import type {Timeline,SceneTiming} from './types';
import {cue,FPS} from './util';
import {FilmOverlay} from './components/FilmOverlay';
import {Subtitles} from './components/Subtitles';
import {Scene1Hook} from './scenes/Scene1Hook';
import {Scene2BuildUp} from './scenes/Scene2BuildUp';
import {Scene3Escalation} from './scenes/Scene3Escalation';
import {Scene4Climax} from './scenes/Scene4Climax';
import {Scene5Twist} from './scenes/Scene5Twist';
import {Scene6Ending} from './scenes/Scene6Ending';
const scenes=[Scene1Hook,Scene2BuildUp,Scene3Escalation,Scene4Climax,Scene5Twist,Scene6Ending];
type SoundEvent={frame:number;file:string;volume:number};
function events(s:SceneTiming):SoundEvent[]{
 const e:SoundEvent[]=[];const add=(frame:number,file:string,volume=.55)=>e.push({frame:Math.max(0,Math.round(frame)),file,volume});
 if(s.id===1)add(cue(s,'tidak',.68),'sfx_faceid_fail.wav',.7);
 if(s.id===2){const pin=cue(s,'PIN',.30);for(let i=0;i<6;i++)add(pin+i*4,'sfx_tap.wav',.4);add(cue(s,'menggeram',.52),'sfx_growl.wav',.55);add(cue(s,'istriku',.75),'sfx_whoosh.wav',.35);}
 if(s.id===3){const p=cue(s,'putar',.86);add(p,'sfx_tap.wav',.6);add(p+5,'sfx_whoosh.wav',.55);}
 if(s.id===4){const f=cue(s,'berhenti',.37);for(const beat of [.275,.56,.85])add(f*beat,'sfx_ekg_beep.wav',.46);add(f,'sfx_flatline.wav',.55);}
 if(s.id===5){const a=cue(s,'Jangan',.36),b=cue(s,'asli',.58),c=Math.max(b+8,cue(s,'keempat',.88)-18);[a,b,c].forEach(x=>add(x,'sfx_notif.wav',.55));}
 if(s.id===6){const h=s.audioFrames;add(h,'sfx_glitch.wav',.55);for(let i=0;i<3;i++)add(h+20+i*FPS,'sfx_ekg_beep.wav',.4);add(s.durationFrames-15,'sfx_powerdown.wav',.6);}
 return e.filter(x=>x.frame<s.durationFrames);
}
export const FaceIdVideo:React.FC<{timeline:Timeline}>=({timeline})=><AbsoluteFill style={{backgroundColor:'#000'}}>
 <Audio src={staticFile('audio/bgm_drone.wav')} volume={.28}/>
 {timeline.scenes.map((scene,i)=>{const Scene=scenes[i];return <Sequence key={scene.id} from={scene.startFrame} durationInFrames={scene.durationFrames} name={`Adegan ${scene.id}`}>
  <Scene scene={scene}/><Audio src={staticFile(scene.audio)} volume={1}/>
  {events(scene).map((event,j)=><Sequence key={`${j}-${event.file}`} from={event.frame} name={event.file}><Audio src={staticFile(`audio/${event.file}`)} volume={event.volume}/></Sequence>)}
  <Subtitles scene={scene}/>
 </Sequence>})}
 <FilmOverlay/>
</AbsoluteFill>;
