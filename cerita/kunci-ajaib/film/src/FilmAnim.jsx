// FILM v2 — "Kunci Ajaib Kantin": ANIMASI 3D PENUH (bukan still), kamera sinematik, lip-sync 1 karakter, VO + SFX
import React from 'react';
import {registerRoot,Composition,Sequence,AbsoluteFill,staticFile,Video,Audio,useCurrentFrame,useVideoConfig,interpolate,spring} from 'remotion';

const FPS=30;
// ---------------------------------------------------------------------------
// 1) TIMELINE VO (sama dengan v1)
// ---------------------------------------------------------------------------
const CLIPS=[
  ['00_intro','narator',12.86],
  ['01_narasi','narator',7.01],
  ['02_rio','rio',6.53],
  ['03_vina','vina',2.86],
  ['04_narasi','narator',13.82],
  ['05_narasi','narator',6.05],
  ['06_bukantin','bukantin',8.02],
  ['07_narasi','narator',8.14],
  ['08_vina','vina',4.18],
  ['09_outro','narator',19.10],
];
const JEDA=0.40, AWAL=0.30, AKHIR=0.90;
let _t=AWAL; const SEQ=CLIPS.map(([src,spk,dur])=>{const o={src,spk,dur,from:_t};_t+=dur+JEDA;return o;});
const TOTAL_SEC=_t+AKHIR;
const f=(s)=>Math.round(s*FPS);
const TOTAL_FRAMES=f(TOTAL_SEC);
const S=Object.fromEntries(SEQ.map((c,i)=>[i,c]));

// awal tiap adegan (detik absolut)
const A_KELAS=S[0].from-0.30, A_SEKOLAH=S[4].from-0.30, A_KANTIN=S[5].from-0.30, A_OUTRO=S[9].from-0.30;

// ---------------------------------------------------------------------------
// 2) ADEGAN 3D (klip hasil render Remotion, 15 fps -> dimainkan di timeline 30 fps)
//    nama file HARUS sama persis dengan yang dirender
// ---------------------------------------------------------------------------
const ADEGAN=[
  {file:'adegan2/kelas.mp4',  at:A_KELAS,   dur:A_SEKOLAH-A_KELAS},
  {file:'adegan2/sekolah.mp4',at:A_SEKOLAH, dur:A_KANTIN-A_SEKOLAH},
  {file:'adegan2/kantin.mp4', at:A_KANTIN,  dur:A_OUTRO-A_KANTIN},
  {file:'adegan2/outro.mp4',  at:A_OUTRO,   dur:TOTAL_SEC-A_OUTRO},
];

// ---------------------------------------------------------------------------
// 3) SFX (sama dengan v1)
// ---------------------------------------------------------------------------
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
  ['blip.wav', S[9].from+6.2, 0.8],
  ['blip.wav', S[9].from+6.55, 0.8],
  ['blip.wav', S[9].from+6.9, 0.8],
  ['chime.wav', S[9].from+7.4, 0.6],
];

// ---------------------------------------------------------------------------
// 4) Overlay
// ---------------------------------------------------------------------------
const NAMA=[
  {t0:S[2].from, t1:S[2].from+S[2].dur, txt:'RIO', c:'#2b6f8f'},
  {t0:S[3].from, t1:S[3].from+S[3].dur, txt:'VINA', c:'#c84a7a'},
  {t0:S[6].from, t1:S[6].from+S[6].dur, txt:'BU KANTIN', c:'#8a4fb0'},
  {t0:S[8].from, t1:S[8].from+S[8].dur, txt:'VINA', c:'#c84a7a'},
];

const Judul=()=>{
  const cf=useCurrentFrame(); const {fps}=useVideoConfig();
  const sp=spring({frame:cf,fps,config:{damping:13,mass:.6,stiffness:120}});
  const out=interpolate(cf,[f(9.5),f(11.5)],[1,0],{extrapolateLeft:'clamp',extrapolateRight:'clamp'});
  const y=interpolate(sp,[0,1],[80,0]);
  return (
    <AbsoluteFill style={{justifyContent:'center',alignItems:'center',opacity:out}}>
      <div style={{transform:`translateY(${y}px) scale(${.8+.2*sp})`,textAlign:'center'}}>
        <div style={{fontFamily:'system-ui,sans-serif',fontWeight:900,fontSize:44,color:'#ffd45c',letterSpacing:10,textShadow:'0 3px 0 #7a4a00'}}>CERITA SERU</div>
        <div style={{fontFamily:'system-ui,sans-serif',fontWeight:900,fontSize:104,color:'#fff',letterSpacing:1,lineHeight:.98,textShadow:'0 8px 0 #b03020, 0 14px 24px rgba(0,0,0,.55)',marginTop:10}}>
          KUNCI AJAIB<br/>KANTIN
        </div>
        <div style={{marginTop:26,display:'inline-block',background:'#2b6f8f',color:'#fff',fontWeight:800,fontSize:30,padding:'10px 24px',borderRadius:999,letterSpacing:1}}>
          SMA Harapan Bangsa
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Ajakan=()=>{
  const cf=useCurrentFrame(); const {fps}=useVideoConfig();
  const a=spring({frame:cf,fps,config:{damping:12,mass:.7,stiffness:110}});
  const items=[['LIKE','#e5533f',f(6.2)],['SUBSCRIBE','#c0392b',f(6.6)],['KOMENTAR','#2b6f8f',f(7.0)]];
  return (
    <AbsoluteFill style={{justifyContent:'flex-end',alignItems:'center',paddingBottom:150,opacity:a}}>
      <div style={{fontFamily:'system-ui,sans-serif',fontWeight:900,fontSize:36,color:'#fff',letterSpacing:4,textShadow:'0 2px 8px #000',marginBottom:20}}>JANGAN LUPA YA!</div>
      <div style={{display:'flex',gap:18,transform:`translateY(${interpolate(a,[0,1],[120,0])}px)`}}>
        {items.map(([t,c,at],k)=>{
          const on=interpolate(cf,[at,at+8],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp'});
          const sc=1+.12*on;
          return <div key={t} style={{background:c,color:'#fff',fontFamily:'system-ui,sans-serif',fontWeight:900,fontSize:34,padding:'18px 30px',borderRadius:20,
            transform:`scale(${sc}) rotate(${k===1?-2:1.5}deg)`,boxShadow:'0 8px 0 rgba(0,0,0,.35)',opacity:.25+.75*on,letterSpacing:1}}>{t}</div>;
        })}
      </div>
    </AbsoluteFill>
  );
};

const NamaTokoh=()=>{
  const cf=useCurrentFrame(); const {fps}=useVideoConfig();
  return (
    <AbsoluteFill>
      {NAMA.map((n,i)=>{
        const a=f(n.t0), b=f(n.t1);
        if(cf<a-2||cf>b+2)return null;
        const k=cf<a?0:cf>a+f(0.32)?1:(cf-a)/f(0.32);
        const kout=cf>b-f(0.28)?Math.max(0,(b-cf)/f(0.28)):1;
        const op=Math.min(k,kout);
        return <div key={i} style={{position:'absolute',left:48,top:112,opacity:op,transform:`translateX(${(1-k)*-34}px)`,
          background:n.c,color:'#fff',fontFamily:'system-ui,sans-serif',fontWeight:900,fontSize:34,letterSpacing:2,
          padding:'10px 26px',borderRadius:14,boxShadow:'0 6px 0 rgba(0,0,0,.35)'}}>{n.txt}</div>;
      })}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 5) Komponen utama
// ---------------------------------------------------------------------------
const AdeganKlip=({a})=>{
  const cf=useCurrentFrame();
  const total=f(a.dur);
  // fade halus antar-adegan
  const fin=Math.min(1,cf/6), fout=Math.min(1,(total-cf)/6);
  const op=Math.min(fin,fout);
  return (
    <AbsoluteFill style={{opacity:op}}>
      <Video src={staticFile(a.file)} muted style={{width:'100%',height:'100%',objectFit:'cover'}}/>
    </AbsoluteFill>
  );
};

const FilmAnim=()=>{
  return (
    <AbsoluteFill style={{background:'#0d0a07'}}>
      {/* ADEGAN 3D BERGERAK */}
      {ADEGAN.map((a,i)=>(
        <Sequence key={'ad'+i} from={f(a.at)} durationInFrames={f(a.dur)}>
          <AdeganKlip a={a}/>
        </Sequence>
      ))}
      {/* VIGNETTE + gradasi sinematik */}
      <AbsoluteFill style={{background:'radial-gradient(ellipse at 50% 45%,transparent 55%,rgba(20,10,0,.40))',pointerEvents:'none'}}/>
      <div style={{position:'absolute',left:0,right:0,top:0,height:92,background:'linear-gradient(180deg,rgba(0,0,0,.45),transparent)'}}/>
      <div style={{position:'absolute',left:0,right:0,bottom:0,height:300,background:'linear-gradient(0deg,rgba(0,0,0,.45),transparent)'}}/>
      {/* OVERLAY */}
      <Sequence from={f(S[0].from+0.6)} durationInFrames={f(10.5)}><Judul/></Sequence>
      <Sequence from={f(S[9].from)} durationInFrames={f(S[9].dur)}><Ajakan/></Sequence>
      <NamaTokoh/>
      {/* AUDIO: VO tiap tokoh */}
      {SEQ.map((c,i)=>(
        <Sequence key={'vo'+i} from={f(c.from)} durationInFrames={f(c.dur)+2}>
          <Audio src={staticFile('audio/'+c.src+'.mp3')} volume={1.0}/>
        </Sequence>
      ))}
      {/* AUDIO: SFX */}
      {SFX.map(([file,at,vol],i)=>(
        <Sequence key={'sx'+i} from={f(at)} durationInFrames={f(1.6)}>
          <Audio src={staticFile('sfx/'+file)} volume={vol}/>
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
registerRoot(()=><Composition id="FilmAnim" component={FilmAnim} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1080} height={1920}/>);
