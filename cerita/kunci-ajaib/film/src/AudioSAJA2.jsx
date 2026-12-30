// AUDIO ONLY — timeline VO + SFX untuk ep1 (dipakai untuk mux cepat ke klip 3D yang sudah ter-bake overlay)
import React from 'react';
import {registerRoot,Composition,Sequence,Audio,staticFile} from 'remotion';

const FPS=30;
const CLIPS=[
  ['00_intro','narator',17.81],
  ['01_narasi','narator',11.54],
  ['02_rio','rio',9.22],
  ['03_vina','vina',4.90],
  ['04_narasi','narator',18.62],
  ['05_narasi','narator',7.37],
  ['06_bukantin','bukantin',10.10],
  ['07_narasi','narator',9.50],
  ['08_vina','vina',5.81],
  ['09_outro','narator',17.21],
];
const JEDA=0.40, AWAL=0.30, AKHIR=0.90;
let _t=AWAL; const SEQ=CLIPS.map(([src,spk,dur])=>{const o={src,spk,dur,from:_t};_t+=dur+JEDA;return o;});
const TOTAL_SEC=_t+AKHIR;
const f=(s)=>Math.round(s*FPS);
const TOTAL_FRAMES=f(TOTAL_SEC);
const S=Object.fromEntries(SEQ.map((c,i)=>[i,c]));
const SFX=[
  ['whoosh.wav', S[1].from-0.15, 0.5],
  ['pop.wav', S[1].from+1.1, 0.7],
  ['whoosh.wav', S[2].from-0.15, 0.45],
  ['whoosh.wav', S[3].from-0.15, 0.45],
  ['bell.wav', S[4].from-0.05, 0.55],
  ['angin.wav', S[4].from+4.9, 0.7],
  ['rumble.wav', S[4].from+4.9, 0.6],
  ['rumble.wav', S[4].from+7.6, 0.5],
  ['whoosh.wav', S[5].from-0.15, 0.5],
  ['pop.wav', S[5].from+2.4, 0.5],
  ['whoosh.wav', S[6].from-0.15, 0.45],
  ['chime.wav', S[6].from+1.4, 0.35],
  ['unlock.wav', S[7].from+0.25, 0.8],
  ['trrr.wav', S[7].from+0.9, 0.75],
  ['chime.wav', S[7].from+1.7, 0.85],
  ['sparkle.wav', S[7].from+2.4, 0.8],
  ['sparkle.wav', S[8].from+0.2, 0.6],
  ['pop.wav', S[8].from+0.5, 0.5],
  ['whoosh.wav', S[9].from-0.15, 0.5],
  ['pop.wav', S[9].from+4.55, 0.6],
  ['blip.wav', S[9].from+8.45, 0.8],
  ['blip.wav', S[9].from+8.95, 0.8],
  ['blip.wav', S[9].from+9.45, 0.8],
  ['pop.wav', S[9].from+13.80, 0.7],
  ['chime.wav', S[9].from+10.3, 0.55],
];
const AudioSAJA2=()=>(
  <>
    {SEQ.map((c,i)=>(
      <Sequence key={'vo'+i} from={f(c.from)} durationInFrames={f(c.dur)+2}>
        <Audio src={staticFile('audio2/'+c.src+'.mp3')} volume={1.0}/>
      </Sequence>
    ))}
    {SFX.map(([file,at,vol],i)=>(
      <Sequence key={'sx'+i} from={f(at)} durationInFrames={Math.round(1.6*FPS)+2}>
        <Audio src={staticFile('sfx/'+file)} volume={vol}/>
      </Sequence>
    ))}
  </>
);
registerRoot(()=><Composition id="AudioSAJA2" component={AudioSAJA2} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1080} height={1920}/>);
console.log('AUDIO_TIMELINE TOTAL_SEC='+TOTAL_SEC.toFixed(2)+' frames='+TOTAL_FRAMES);
