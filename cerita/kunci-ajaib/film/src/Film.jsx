// FILM: "Kunci Ajaib Kantin" — motion-comic 3D (still sinematik + kamera 2D + VO per tokoh + SFX)
import React from 'react';
import {registerRoot,Composition,Sequence,AbsoluteFill,staticFile,Img,Audio,useCurrentFrame,useVideoConfig,interpolate,spring} from 'remotion';

const FPS=30;
// ---------------------------------------------------------------------------
// 1) TIMELINE VO (detik) — tiap klip punya pembicara sendiri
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
const S=Object.fromEntries(SEQ.map((c,i)=>[i,c])); // S[0..9]

// ---------------------------------------------------------------------------
// 2) SHOTS — tiap shot: gambar + gerak kamera 2D (Ken Burns) + lip-flap
// ---------------------------------------------------------------------------
const s=(i,dt)=>({t:S[i].from+dt}); // helper waktu absolut
const SHOTS=[
  // --- INTRO: kelas establishing, zoom pelan masuk ---
  {img:'kelas_0.png', from:s(0,0).t, dur:S[0].dur, s0:1.02, s1:1.14, x0:0, x1:-1.5, y0:0, y1:1.2, fadeIn:true},
  // --- 01 narasi: close kunci di lantai ---
  {img:'kelas_1.png', from:s(1,0).t, dur:S[1].dur, s0:1.14, s1:1.02, x0:1.0, x1:0, y0:-1.2, y1:0},
  // --- 02 Rio bicara (lip-flap) ---
  {img:'kelas_2.png', alt:'rio_bicara.png', from:s(2,0).t, dur:S[2].dur, s0:1.06, s1:1.16, x0:0, x1:2.0, y0:0, y1:.5, name:'RIO', nameColor:'#2b6f8f', talk:true},
  // --- 03 Vina bicara (lip-flap) ---
  {img:'kelas_3.png', alt:'kelas_5.png', from:s(3,0).t, dur:S[3].dur, s0:1.10, s1:1.02, x0:-2.0, x1:0, y0:0, y1:.4, name:'VINA', nameColor:'#c84a7a', talk:true},
  // --- 04 narasi lari di halaman: 3 sub-shot ---
  {img:'sekolah_0.png', from:s(4,0).t, dur:4.7, s0:1.0, s1:1.12, x0:-1.0, x1:1.5, y0:0, y1:0},
  {img:'sekolah_1.png', from:s(4,4.7).t, dur:4.6, s0:1.16, s1:1.04, x0:2.0, x1:0, y0:.5, y1:0},
  {img:'sekolah_2.png', from:s(4,9.3).t, dur:S[4].dur-9.3, s0:1.02, s1:1.12, x0:0, x1:-1.5, y0:0, y1:.5},
  // --- 05 narasi: lemari rahasia tertutup + Bu Kantin ---
  {img:'kantin_0.png', from:s(5,0).t, dur:S[5].dur, s0:1.0, s1:1.10, x0:0, x1:1.2, y0:0, y1:.6},
  // --- 06 Bu Kantin bicara (lip-flap) ---
  {img:'bukantin_buka.png', alt:'kantin_5.png', from:s(6,0).t, dur:S[6].dur, s0:1.08, s1:1.16, x0:0, x1:0, y0:0, y1:.6, name:'BU KANTIN', nameColor:'#8a4fb0', talk:true},
  // --- 07 narasi: lemari kebuka (reveal es) ---
  {img:'kantin_4.png', from:s(7,0).t, dur:4.3, s0:1.05, s1:1.16, x0:0, x1:1.5, y0:0, y1:.8},
  {img:'kantin_1.png', from:s(7,4.3).t, dur:S[7].dur-4.3, s0:1.12, s1:1.02, x0:1.0, x1:0, y0:.4, y1:0},
  // --- 08 Vina senang (lip-flap dari shot kantin? pakai kantin_3 -> kantin_1) ---
  {img:'kantin_3.png', from:s(8,0).t, dur:S[8].dur, s0:1.04, s1:1.12, x0:0, x1:-1.2, y0:0, y1:.5, name:'VINA', nameColor:'#c84a7a'},
  // --- 09 OUTRO: kolase 3 dunia + ajakan like/subscribe ---
  {img:'kelas_2.png', from:s(9,0).t, dur:4.8, s0:1.03, s1:1.12, x0:0, x1:1.2, y0:0, y1:.4, fadeIn:true},
  {img:'sekolah_0.png', from:s(9,4.8).t, dur:4.7, s0:1.10, s1:1.02, x0:-1.2, x1:0, y0:.3, y1:0},
  {img:'kantin_1.png', from:s(9,9.5).t, dur:4.7, s0:1.02, s1:1.12, x0:0, x1:1.2, y0:0, y1:.5},
  {img:'kelas_0.png', from:s(9,14.2).t, dur:S[9].dur-14.2+AKHIR, s0:1.12, s1:1.0, x0:0, x1:0, y0:.4, y1:0},
];

// ---------------------------------------------------------------------------
// 3) SFX (waktu absolut detik) + volume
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
// 4) Komponen
// ---------------------------------------------------------------------------
const Shot=({sh,i})=>{
  const cf=useCurrentFrame();
  const total=f(sh.dur);
  const p=Math.max(0,Math.min(1,cf/Math.max(1,total-1)));
  const e=p*p*(3-2*p);
  const scale=sh.s0+(sh.s1-sh.s0)*e;
  const x=sh.x0+(sh.x1-sh.x0)*e;
  const y=sh.y0+(sh.y1-sh.y0)*e;
  // lip-flap: ganti gambar mulut buka/tutup tiap 3 frame selama bicara
  const talkPhase=Math.floor(cf/3)%2===0;
  const img=(sh.talk&&sh.alt)?(talkPhase?sh.alt:sh.img):sh.img;
  // guncangan kamera halus (handheld)
  const jx=Math.sin(cf*0.13+i)*2.2, jy=Math.cos(cf*0.17+i*2)*1.8;
  // fade transisi (kecuali shot pertama & terakhir)
  const fin=sh.fadeIn||i===0?1:Math.min(1,cf/9);
  const fout=i===SHOTS.length-1?1:Math.min(1,(total-cf)/9);
  const op=Math.min(fin,fout);
  // nama tokoh saat bicara
  const nameIn=sh.name?interpolate(cf,[0,8,total-12,total-2],[0,1,1,0],{extrapolateLeft:'clamp',extrapolateRight:'clamp'}):0;
  return (
    <AbsoluteFill style={{opacity:op,background:'#14100c'}}>
      <AbsoluteFill style={{transform:`translate(${x+jx/scale}%,${y+jy/scale}%) scale(${scale})`,transformOrigin:'50% 45%'}}>
        <Img src={staticFile('shots/'+img)} style={{width:'100%',height:'100%',objectFit:'cover'}}/>
      </AbsoluteFill>
      {/* vignette sinematik + letterbox tipis */}
      <AbsoluteFill style={{background:'radial-gradient(ellipse at 50% 45%,transparent 55%,rgba(20,10,0,.42))'}}/>
      <div style={{position:'absolute',left:0,right:0,top:0,height:92,background:'linear-gradient(180deg,rgba(0,0,0,.55),transparent)'}}/>
      <div style={{position:'absolute',left:0,right:0,bottom:0,height:340,background:'linear-gradient(0deg,rgba(0,0,0,.55),transparent)'}}/>
      {sh.name?(
        <div style={{position:'absolute',left:48,top:110,opacity:nameIn,transform:`translateX(${(1-nameIn)*-30}px)`,
          background:sh.nameColor,color:'#fff',fontFamily:'system-ui,sans-serif',fontWeight:900,fontSize:34,letterSpacing:2,
          padding:'10px 26px',borderRadius:14,boxShadow:'0 6px 0 rgba(0,0,0,.35)'}}>
          {sh.name}
        </div>
      ):null}
    </AbsoluteFill>
  );
};

const Judul=()=>{ // overlay judul saat intro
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

const Ajakan=()=>{ // overlay outro: like + subscribe + komentar
  const cf=useCurrentFrame(); const {fps}=useVideoConfig();
  const a=spring({frame:cf,fps,config:{damping:12,mass:.7,stiffness:110}});
  const items=[['LIKE','#e5533f',f(6.2)],['SUBSCRIBE','#c0392b',f(6.6)],['KOMENTAR','#2b6f8f',f(7.0)]];
  return (
    <AbsoluteFill style={{justifyContent:'flex-end',alignItems:'center',paddingBottom:150,opacity:a}}>
      <div style={{fontFamily:'system-ui,sans-serif',fontWeight:900,fontSize:36,color:'#fff',letterSpacing:4,textShadow:'0 2px 8px #000',marginBottom:20}}>
        JANGAN LUPA YA!
      </div>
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

const Film=()=>{
  return (
    <AbsoluteFill style={{background:'#0d0a07'}}>
      {SHOTS.map((sh,i)=>(
        <Sequence key={i} from={f(sh.from)} durationInFrames={f(sh.dur)}>
          <Shot sh={sh} i={i}/>
        </Sequence>
      ))}
      {/* OVERLAY JUDUL & AJAKAN (dingin di atas semua shot) */}
      <Sequence from={f(S[0].from+0.6)} durationInFrames={f(10.5)}><Judul/></Sequence>
      <Sequence from={f(S[9].from)} durationInFrames={f(S[9].dur)}><Ajakan/></Sequence>
      {/* AUDIO: VO tiap tokoh */}
      {SEQ.map((c,i)=>(
        <Sequence key={'vo'+i} from={f(c.from)} durationInFrames={f(c.dur)+2}>
          <Audio src={staticFile('audio/'+c.src+'.mp3')} volume={c.spk==='narator'?1.0:1.0}/>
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
registerRoot(()=><Composition id="Film" component={Film} durationInFrames={TOTAL_FRAMES} fps={FPS} width={1080} height={1920}/>);
