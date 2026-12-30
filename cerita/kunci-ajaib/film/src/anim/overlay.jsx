// Overlay 2D yang di-BAKE langsung ke tiap adegan (judul, chip nama tokoh, ajakan like/subscribe).
// Semua waktu dalam DETIK LOKAL adegan (t = frame/fps).
import React from 'react';
import {AbsoluteFill} from 'remotion';

const ss=(a,b,t)=>{const k=Math.max(0,Math.min(1,(t-a)/(b-a)));return k*k*(3-2*k);};
const pop=(t,t0)=>{const k=Math.max(0,Math.min(1,(t-t0)/0.5));return 1-Math.pow(1-k,3);};

// Judul pembuka — muncul mulai t0 (default 0.9 dtk), hilang di t0+9.5..t0+11.5
export function Judul({t,t0=0.9,l1='KUNCI AJAIB',l2='KANTIN',sub='SMA Harapan Bangsa'}){
  const lt=t-t0;
  if(lt<0||lt>11.6)return null;
  const k=pop(lt,0);
  const out=1-ss(9.4,11.4,lt);
  const y=(1-k)*80;
  return (
    <AbsoluteFill style={{justifyContent:'center',alignItems:'center',opacity:out}}>
      <div style={{transform:`translateY(${y}px) scale(${.8+.2*k})`,textAlign:'center'}}>
        <div style={{fontFamily:'system-ui,sans-serif',fontWeight:900,fontSize:44,color:'#ffd45c',letterSpacing:10,textShadow:'0 3px 0 #7a4a00'}}>CERITA SERU</div>
        <div style={{fontFamily:'system-ui,sans-serif',fontWeight:900,fontSize:104,color:'#fff',letterSpacing:1,lineHeight:.98,textShadow:'0 8px 0 #b03020, 0 14px 24px rgba(0,0,0,.55)',marginTop:10}}>
          {l1}<br/>{l2}
        </div>
        <div style={{marginTop:26,display:'inline-block',background:'#2b6f8f',color:'#fff',fontWeight:800,fontSize:30,padding:'10px 24px',borderRadius:999,letterSpacing:1}}>
          {sub}
        </div>
      </div>
    </AbsoluteFill>
  );
}

// Chip nama tokoh saat bicara: items=[{t0,t1,txt,c}]
export function NamaChip({t,items}){
  return (
    <AbsoluteFill>
      {items.map((n,i)=>{
        if(t<n.t0-0.05||t>n.t1+0.1)return null;
        const kin=ss(n.t0-0.05,n.t0+0.30,t);
        const kout=1-ss(n.t1-0.25,n.t1+0.05,t);
        const op=Math.min(kin,kout);
        if(op<=0.001)return null;
        return <div key={i} style={{position:'absolute',left:48,top:112,opacity:op,transform:`translateX(${(1-kin)*-34}px)`,
          background:n.c,color:'#fff',fontFamily:'system-ui,sans-serif',fontWeight:900,fontSize:34,letterSpacing:2,
          padding:'10px 26px',borderRadius:14,boxShadow:'0 6px 0 rgba(0,0,0,.35)'}}>{n.txt}</div>;
      })}
    </AbsoluteFill>
  );
}

// Kartu teks besar (pertanyaan / spoiler) — tampil t0..t1 (detik lokal)
export function Kartu({t,t0,t1,txt,label='PERTANYAAN',c='#ffd45c',c2='#2b6f8f'}){
  if(t<t0||t>t1)return null;
  const kin=pop(t,t0), kout=1-ss(t1-0.35,t1,t);
  const op=Math.min(Math.min(1,kin),kout);
  const y=(1-kin)*70;
  return (
    <AbsoluteFill style={{justifyContent:'center',alignItems:'center',opacity:op}}>
      <div style={{transform:`translateY(${y}px) scale(${.85+.15*kin})`,textAlign:'center',padding:'0 54px'}}>
        <div style={{display:'inline-block',background:c2,color:'#fff',fontFamily:'system-ui,sans-serif',fontWeight:900,fontSize:30,letterSpacing:4,padding:'8px 24px',borderRadius:999,marginBottom:18}}>{label}</div>
        <div style={{fontFamily:'system-ui,sans-serif',fontWeight:900,fontSize:64,lineHeight:1.08,color:'#fff',textShadow:'0 6px 0 rgba(0,0,0,.45), 0 12px 24px rgba(0,0,0,.5)'}}>{txt}</div>
      </div>
    </AbsoluteFill>
  );
}

// Ajakan penutup: LIKE / SUBSCRIBE / KOMENTAR — mulai t0 (default 0.3 dtk)
export function Ajakan({t,t0=0.3,at=[6.2,6.6,7.0]}){
  const lt=t-t0;
  if(lt<0)return null;
  const a=Math.max(0,Math.min(1,lt/0.5));const e=1-Math.pow(1-a,3);
  const items=[['LIKE','#e5533f',at[0]],['SUBSCRIBE','#c0392b',at[1]],['KOMENTAR','#2b6f8f',at[2]]];
  return (
    <AbsoluteFill style={{justifyContent:'flex-end',alignItems:'center',paddingBottom:150,opacity:e}}>
      <div style={{fontFamily:'system-ui,sans-serif',fontWeight:900,fontSize:36,color:'#fff',letterSpacing:4,textShadow:'0 2px 8px #000',marginBottom:20}}>JANGAN LUPA YA!</div>
      <div style={{display:'flex',gap:18,transform:`translateY(${(1-e)*120}px)`}}>
        {items.map(([txt,c,at],k)=>{
          const on=ss(at,at+0.3,lt);
          const sc=1+.12*on;
          return <div key={txt} style={{background:c,color:'#fff',fontFamily:'system-ui,sans-serif',fontWeight:900,fontSize:34,padding:'18px 30px',borderRadius:20,
            transform:`scale(${sc}) rotate(${k===1?-2:1.5}deg)`,boxShadow:'0 8px 0 rgba(0,0,0,.35)',opacity:.25+.75*on,letterSpacing:1}}>{txt}</div>;
        })}
      </div>
    </AbsoluteFill>
  );
}
