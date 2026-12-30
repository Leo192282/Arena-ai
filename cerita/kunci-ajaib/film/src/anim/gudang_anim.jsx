// ADEGAN GUDANG (ep2) — gudang tua di belakang sekolah: Bu Kantin bicara (lip-sync), pintu kebuka,
// terlihat SEPEDA TUA YANG BISA TERBANG, Rio & Vina kaget senang, Vina bicara.
import React,{useMemo} from 'react';
import {registerRoot,Composition,AbsoluteFill,staticFile,delayRender,continueRender,useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {THREE,M,mesh,tex,blok,rnd,reseed,mix,cl} from '../gen/util.js';
import {mergeAnak,mergeTokoh} from '../gen/merge.js';
import {jalanHidup} from '../gen/manusia.js';
import {CEWEK,COWOK,tokoh} from '../gen/tokoh.jsx';
import {busana,adeganDari} from '../gen/busana.js';
import {ss,kf,kf3,jendela,omong,kedip,netral,wajahCached} from './pose.js';
import {NamaChip} from './overlay.jsx';

const h=delayRender('font');
new FontFace('F',`url(${staticFile('f.woff2')})`,{weight:'700'}).load().then(f=>{document.fonts.add(f);continueRender(h)});

const kotakW=(S,w,hh,d,c,x,y,z,r=.012)=>blok(S,w,hh,d,r,typeof c==='string'?M(c,{roughness:.8}):c,x,y,z);
const bidang=(S,w,hh,t,x,y,z)=>mesh(new THREE.PlaneGeometry(w,hh),M('#fff',{map:t,roughness:.85}),S,x,y,z);

// ---------------- SET: gudang tua di belakang sekolah ----------------
function pohon(S,x,z,s){
  const batang=M('#6a4a31',{roughness:1});
  mesh(new THREE.CylinderGeometry(.12*s,.22*s,2.8*s,9),batang,S,x,1.4*s,z);
  const warna=['#2f5d22','#44782c','#5d9238'];
  for(const [dx,dy,dz,r] of [[0,3.9,0,1.05],[-.8,3.4,.2,.75],[.85,3.5,-.1,.78],[.2,4.5,.1,.62]]){
    const g=mesh(new THREE.SphereGeometry(r*s,7,5),M(warna[Math.floor((dx+2))%3],{roughness:.9}),S,x+dx*s,dy*s,z+dz*s);
    g.scale.set(1,.8,1);
  }
}
function rumput(S,x,z,w,d){
  const m=M('#4d7a2f',{roughness:.95});
  for(let i=0;i<9;i++){const b=mesh(new THREE.ConeGeometry(.05, .22+rnd()*.16, 5),m,S,x+(rnd()-.5)*w,.12,z+(rnd()-.5)*d);b.rotation.z=(rnd()-.5)*.5;}
}
function gudang(S){
  // dinding papan kayu tua
  const kayu=tex(256,256,(g,w,hh)=>{g.fillStyle='#8a6a44';g.fillRect(0,0,w,hh);
    for(let i=0;i<8;i++){const v=118+rnd()*40;g.fillStyle=`rgb(${v+30},${v},${v-40})`;g.fillRect(i*32+1,0,30,hh);
      for(let k=0;k<40;k++){g.fillStyle=`rgba(60,38,18,${rnd()*.28})`;g.fillRect(i*32+rnd()*28,rnd()*hh,1+rnd()*2,6+rnd()*30);}}},2,1.5);
  const mKayu=M('#fff',{map:kayu,roughness:.9});
  const Z=-2.2, W=6.4, H=2.9;
  // dinding belakang (dalam) & samping
  kotakW(S,W,H,.14,'#3b2c1c',0,H/2,Z-1.4);            // dinding belakang
  for(const sx of[-W/2,W/2])kotakW(S,.14,H,3.0,'#4a3826',sx,H/2,Z-.0);
  // dinding depan: dua panel kiri-kanan pintu + ambang atas
  for(const sx of[-1.95,1.95])kotakW(S,2.5,H,.16,mKayu,sx,H/2,Z+.82);
  kotakW(S,W+.2,.7,.16,mKayu,0,2.58,Z+.82);
  // rangka atap + seng bergelombang
  const seng=tex(128,128,(g,w,hh)=>{g.fillStyle='#8a5a4a';g.fillRect(0,0,w,hh);
    for(let i=0;i<10;i++){g.fillStyle=i%2?'#a86a52':'#7c4e40';g.fillRect(i*13,0,10,hh);}
    for(let k=0;k<260;k++){g.fillStyle=`rgba(50,28,16,${rnd()*.4})`;g.fillRect(rnd()*w,rnd()*hh,2+rnd()*4,2+rnd()*3);}},3,2);
  const atap=mesh(new THREE.BoxGeometry(W+.9,.1,4.1),M('#fff',{map:seng,roughness:.75}),S,0,3.05,Z);
  atap.rotation.x=-.16;
  kotakW(S,W+.2,.2,.2,'#5a4630',0,2.86,Z+1.75); // balok lis depan
  // tiang sudut
  for(const sx of[-W/2+.1,W/2-.1])kotakW(S,.2,H+.15,.2,'#6b543a',sx,H/2,Z+.9,.02);
  // papan nama GUDANG
  const pap=tex(512,160,(g,w,hh)=>{g.fillStyle='#5a4630';g.fillRect(0,0,w,hh);g.strokeStyle='#c9a24e';g.lineWidth=8;g.strokeRect(8,8,w-16,hh-16);
    g.fillStyle='#f2e3b8';g.font='bold 96px F, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('GUDANG',w/2,hh/2+4);});
  kotakW(S,1.85,.58,.07,'#4a3826',0,2.5,Z+1.02,.02);
  bidang(S,1.72,.48,pap,0,2.5,Z+1.06);
  // jendela kecil kiri
  kotakW(S,.9,.75,.07,'#5a4630',-1.95,1.95,Z+.93,.02);
  kotakW(S,.78,.63,.03,M('#6f8fa0',{roughness:.2,metalness:.2,emissive:'#2e4a55',emissiveIntensity:.35}),-1.95,1.95,Z+.97);
  kotakW(S,.03,.63,.02,'#5a4630',-1.95,1.95,Z+1.0,.004);kotakW(S,.78,.03,.02,'#5a4630',-1.95,1.95,Z+1.0,.004);

  // ---- PINTU GANDA (dua daun berengsel di sisi luar, terbuka ke luar/ke kita) ----
  const daun=(sx)=>{
    const g=new THREE.Group();g.position.set(sx*1.18,1.28,Z+.9);S.add(g);
    blok(g,.98,2.5,.09,.02,mKayu,-sx*.49,0,0);
    for(const y of[-.75,0,.75])blok(g,.98,.09,.04,.012,M('#5a4630',{roughness:.85}),-sx*.49,y,.05);
    for(const x of[-.24,.24])blok(g,.09,2.4,.04,.012,M('#5a4630',{roughness:.85}),-sx*.49+x,0,.05);
    // papan silang
    blok(g,1.05,.09,.04,.012,M('#5a4630',{roughness:.85}),-sx*.49,.34,.055).rotation.z=sx*.62;
    return g;
  };
  const pintuK=daun(-1), pintuR=daun(1);
  // gembok di tengah
  const gembok=new THREE.Group();gembok.position.set(0,1.28,Z+1.02);S.add(gembok);
  blok(gembok,.20,.24,.10,.03,M('#c9a24e',{metalness:.8,roughness:.3}),0,0,0);
  mesh(new THREE.TorusGeometry(.075,.022,8,18),M('#d8d8de',{metalness:.85,roughness:.25}),gembok,0,.16,0);
  S.userData.pintuK=pintuK;S.userData.pintuR=pintuR;S.userData.gembok=gembok;

  // ---- INTERIOR: rak & barang (terlihat saat pintu terbuka) ----
  const zIn=Z-1.3;
  for(const y of[.75,1.45,2.15]){kotakW(S,2.8,.07,.5,'#7a5a3a',-1.9,y,zIn+.35,.01);kotakW(S,2.8,.07,.5,'#7a5a3a',1.9,y,zIn+.35,.01);}
  for(const x of[-3.1,.75,3.05])kotakW(S,.1,2.5,.1,'#6b4a2c',x,1.25,zIn+.1,.02);
  // kardus & kaleng di rak
  for(const [x,y,c] of [[-2.7,.95,'#c9a26a'],[-1.5,.95,'#b98e58'],[-2.3,1.65,'#c9a26a'],[2.6,.95,'#b98e58'],[1.4,1.65,'#c9a26a'],[2.2,2.35,'#a87f52']]){
    kotakW(S,.5,.4,.4,c,x,y,zIn+.3,.02);
  }
  // lampu gantung dalam (redup)
  kotakW(S,.02,.5,.02,'#3a3a3a',0,2.62,zIn+.5,.004);
  const bohlam=mesh(new THREE.SphereGeometry(.09,10,8),M('#ffe9a8',{emissive:'#ffd05a',emissiveIntensity:.9}),S,0,2.33,zIn+.5);
  S.userData.bohlam=bohlam;
}
// ---- SEPEDA TUA YANG BISA TERBANG ----
function sepedaTerbang(S){
  const g=new THREE.Group();S.add(g);
  const frame=M('#9c3a2a',{roughness:.45,metalness:.35});
  const ban=M('#2a2622',{roughness:.9});
  const krom=M('#c9c9d2',{metalness:.9,roughness:.22});
  // roda
  const roda=(x)=>{const w=new THREE.Group();w.position.set(x,0,0);g.add(w);
    const t=mesh(new THREE.TorusGeometry(.33,.035,8,22),ban,w,0,0,0);t.rotation.y=Math.PI/2;
    const r2=mesh(new THREE.TorusGeometry(.30,.012,6,20),krom,w,0,0,0);r2.rotation.y=Math.PI/2;
    for(let i=0;i<6;i++){const sp=mesh(new THREE.CylinderGeometry(.006,.006,.58,5),krom,w,0,0,0);sp.rotation.x=i*Math.PI/6;sp.rotation.z=Math.PI/2;}
    mesh(new THREE.CylinderGeometry(.035,.035,.05,10),krom,w,0,0,0).rotation.z=Math.PI/2;
    return w;};
  const wr=roda(-.52), wf=roda(.52);
  // rangka
  const tube=(x1,y1,x2,y2,r=.022)=>{const len=Math.hypot(x2-x1,y2-y1);const t=mesh(new THREE.CylinderGeometry(r,r,len,8),frame,g,(x1+x2)/2,(y1+y2)/2,0);t.rotation.z=Math.atan2(x2-x1,y2-y1)*-1+0;t.rotation.z=Math.PI/2-Math.atan2(y2-y1,x2-x1);return t;};
  tube(-.52,0,-.06,.42);        // seat stay
  tube(-.52,0,.02,0);           // chain stay
  tube(-.06,.42,.02,.02);       // seat tube
  tube(-.06,.42,.42,.48);       // top tube
  tube(.02,.02,.42,.48);        // down tube
  tube(.42,.48,.52,0);          // fork
  // sadel & stang
  blok(g,.26,.07,.14,.03,M('#3a2a1c',{roughness:.7}),-.08,.5,0);
  const st=mesh(new THREE.CylinderGeometry(.02,.02,.3,8),krom,g,.44,.6,0);st.rotation.z=.25;
  const hb=mesh(new THREE.CylinderGeometry(.016,.016,.42,8),krom,g,.49,.74,0);hb.rotation.x=Math.PI/2;
  for(const s of[-1,1])mesh(new THREE.SphereGeometry(.028,8,6),M('#2a2622',{roughness:.6}),g,.49,.74,s*.21);
  // pedal
  mesh(new THREE.CylinderGeometry(.075,.075,.02,10),krom,g,.02,.02,.05).rotation.x=Math.PI/2;
  // kilau & sayap cahaya (cahaya ajaib)
  const kilau=[];
  const mKil=M('#fff3c0',{emissive:'#ffd76a',emissiveIntensity:2.2,roughness:.2});
  for(let i=0;i<10;i++){const k=mesh(new THREE.SphereGeometry(.028,6,4),mKil,g,0,0,0);kilau.push(k);}
  return {g,wr,wf,kilau,mKil};
}
function bangun(S,cam){
  S.background=new THREE.Color('#bcd9f2');S.fog=new THREE.Fog('#d5e3ee',20,70);
  S.add(new THREE.HemisphereLight('#cfe0ff','#8a7458',1.15));
  const d=new THREE.DirectionalLight('#ffe2b0',2.4);d.position.set(-4.2,6.0,4.6);S.add(d);
  const f=new THREE.DirectionalLight('#dce8ff',.3);f.position.set(3,2,6);S.add(f);
  reseed(21);

  // tanah & rumput
  const tanah=tex(512,512,(g,w,hh)=>{g.fillStyle='#7c6a4a';g.fillRect(0,0,w,hh);
    for(let i=0;i<2400;i++){const v=rnd();g.fillStyle=v<.5?`rgba(92,74,46,${rnd()*.5})`:`rgba(150,128,86,${rnd()*.4})`;g.fillRect(rnd()*w,rnd()*hh,2+rnd()*4,2+rnd()*3);}},8,8);
  const t=bidang(S,40,40,tanah,0,0,2);t.rotation.x=-Math.PI/2;
  const rumputM=bidang(S,26,26,M('#557f33',{roughness:1,transparent:true,opacity:.0}),0,0,0);rumputM.visible=false;
  // rumput liar di sekitar gudang
  for(let i=0;i<16;i++)rumput(S,-3.4+rnd()*6.8,-1.0+rnd()*1.2,1.2,.8);
  // gudang
  gudang(S);
  // pohon di kiri-kanan belakang
  pohon(S,-4.4,-3.4,1.15);pohon(S,4.6,-3.0,1.05);pohon(S,-3.2,-5.6,1.3);pohon(S,3.4,-5.2,1.2);pohon(S,6.2,-6.2,1.35);
  // pagar kayu di kanan-kiri
  for(const sx of[-1,1]){
    for(let i=0;i<5;i++){const x=sx*(3.9+i*.9);kotakW(S,.11,1.0,.11,'#7a6247',x,.5,-.2,.02);}
    kotakW(S,4.4,.11,.07,'#8a7050',sx*5.7,.78,-.2,.015);kotakW(S,4.4,.11,.07,'#8a7050',sx*5.7,.42,-.2,.015);
  }
  // gerobak/tong tua di samping
  mesh(new THREE.CylinderGeometry(.32,.30,.72,14),M('#6b5a48',{roughness:.85}),S,3.5,.36,.9);
  kotakW(S,.6,.5,.5,'#8a6a44',-3.6,.25,.9,.03);

  // ---- karakter ----
  const bu=tokoh(busana({...CEWEK[5],peran:'penjual'},'sekolah',{hari:'senin',jenjang:'sma'}));
  const rio=tokoh(busana(COWOK[0],adeganDari('sekolah'),{hari:'senin',jenjang:'sma'}));
  const vina=tokoh(busana(CEWEK[0],adeganDari('sekolah'),{hari:'senin',jenjang:'sma'}));
  S.add(bu.G);S.add(rio.G);S.add(vina.G);

  // ---- sepeda terbang di dalam gudang ----
  const sp=sepedaTerbang(S);
  sp.g.position.set(.1,1.18,-3.05);
  // cahaya ajaib dari sepeda
  const lampu=new THREE.PointLight('#ffcf6a',0,5.2);lampu.position.set(.1,1.25,-2.5);S.add(lampu);

  mergeAnak(S);
  try{mergeTokoh(rio);mergeTokoh(vina);mergeTokoh(bu);}catch(e){}
  Object.assign(S.userData,{bu,rio,vina,sp,lampu});
  cam.fov=44;cam.updateProjectionMatrix();
}

// ---------------- ADEGAN ----------------
// waktu lokal: S5 0.30–7.67 | S6 (Bu Kantin bicara) 8.07–18.17 | S7 (pintu buka + reveal) 18.57–28.07 | S8 (Vina) 28.47–34.28
const DUR=34.38;
const T_BU=[8.07,18.17], T_VINA=[28.47,34.28];
const X_DOOR=[0,0], Z_DOOR=-1.3;

function atur(S,cam,t){
  const {bu,rio,vina,sp,lampu}=S.userData;

  // ---------- BU KANTIN: berdiri di sisi kanan pintu, melambai lalu bicara sambil menunjuk pintu ----------
  netral(bu,t);
  bu.G.position.set(.95,0,-.72);bu.G.rotation.y=kf(t,[[0,-.28],[7.6,-.28],[8.4,-.16],[DUR,-.16]]);
  const lambai=jendela(t,.6,7.4);
  bu['lengan1'].rotation.set(mix(.04,-1.05,lambai),.22,mix(.14,.42,lambai)+.24*lambai*Math.sin(t*5.8));
  bu['siku1'].rotation.x=mix(-.2,-1.36,lambai)+.14*lambai*Math.sin(t*5.8+.6);
  bu.genggam(1,mix(.3,.06,lambai));
  // saat bicara: tangan kiri menunjuk pintu, kanan mengajak
  const bB=jendela(t,T_BU[0],T_BU[1]);
  if(bB>.001){
    const tunjuk=kf(t,[[8.3,0],[9.4,1],[13.6,1],[15.6,.35],[DUR,.35]]);
    bu['lengan-1'].rotation.set(mix(.04,-1.05,tunjuk),-.16,-(mix(.14,.3,tunjuk)));
    bu['siku-1'].rotation.x=mix(-.2,-.5,tunjuk);
    bu.genggam(-1,mix(.3,.07,tunjuk));
    bu['lengan1'].rotation.x=mix(bu['lengan1'].rotation.x,-.5,bB*.85);
    bu['siku1'].rotation.x=mix(bu['siku1'].rotation.x,-1.15,bB*.85);
    bu.badan.rotation.x=.012+.022*bB*Math.sin(t*2.3);
    bu.kepala.rotation.y=.07*Math.sin(t*1.8)*bB;
  }
  // saat reveal: kaget senang, tangan ke pipi lalu tepuk
  const kagumB=jendela(t,20.4,27.6);
  bu.badan.rotation.x-=.04*kagumB;
  bu.kepala.rotation.x=-.12*kagumB+.03*Math.sin(t*2.1);
  if(kagumB>.001){bu['lengan1'].rotation.x=mix(bu['lengan1'].rotation.x,-.95,kagumB);bu['siku1'].rotation.x=mix(bu['siku1'].rotation.x,-1.3,kagumB);}

  // ---------- RIO & VINA: lari masuk dari kiri (0→2.6), berhenti, kagum saat pintu kebuka ----------
  const masuk=ss(0,2.6,t);
  const xR=mix(-4.4,-1.05,masuk), zR=mix(2.9,1.55,masuk);
  const xV=mix(-5.0,-1.85,masuk), zV=mix(3.1,1.85,masuk);
  rio.G.position.set(xR,0,zR);vina.G.position.set(xV,0,zV);
  // hadap arah lari (ke kanan-depan) → lalu menghadap gudang (yaw .25)
  rio.G.rotation.y=mix(1.35,.22,ss(1.9,2.7,t));
  vina.G.rotation.y=mix(1.32,.3,ss(2.0,2.8,t));
  const jalan=1-ss(2.35,2.65,t);
  if(jalan>.02){
    const L=4.9/2.6;
    jalanHidup(rio,mix(0,2.6,masuk)/L/.54,.86,t,{ayun:1.0,condong:.08,goyang:1,fase:.1,gerak:1},.54);
    jalanHidup(vina,mix(0,2.6,masuk)/L/.5+.3,.63,t,{ayun:.9,condong:.06,goyang:1,fase:.6,gerak:1},.5);
    if(jalan<.999){for(const c of [rio,vina]){const D={'kaki-1':[0,0],'kaki1':[0,0],'lengan-1':[.04,0],'lengan1':[.04,0],'siku-1':[-.2,0],'siku1':[-.2,0],'tangan-1':[0,0],'tangan1':[0,0]};
      for(const k in D){const r=c[k].rotation;r.x=mix(D[k][0],r.x,jalan);r.z=mix(D[k][1],r.z,jalan);}c.badan.position.y=mix(.72,c.badan.position.y,jalan);}}
  } else {netral(rio,t);netral(vina,t);}

  // lihat gudang & Bu Kantin saat dengan Bu Kantin bicara
  const dengar=jendela(t,7.7,18.3);
  rio.kepala.rotation.y+=.18*dengar;vina.kepala.rotation.y+=.2*dengar;
  rio.badan.rotation.x=.015+.01*Math.sin(t*1.6);
  vina.badan.rotation.x=.014+.01*Math.sin(t*1.7+.5);

  // ---------- REVEAL: pintu kebuka (18.75→20.5), sepeda terbang melayang keluar ----
  const buka=ss(18.75,20.45,t);
  if(S.userData.pintuK)S.userData.pintuK.rotation.y=-1.95*buka;
  if(S.userData.pintuR)S.userData.pintuR.rotation.y=1.95*buka;
  if(S.userData.gembok){S.userData.gembok.position.y=1.28-1.15*ss(18.7,19.35,t);S.userData.gembok.rotation.z=2.2*ss(18.7,19.5,t);}
  // sepeda: naik-turun pelan, keluar dari gudang setelah pintu terbuka
  const keluar=ss(20.6,23.6,t);
  sp.g.position.set(mix(.1,.15,keluar), mix(1.18,1.30,keluar)+.09*Math.sin(t*1.9)+ .06*Math.sin(t*3.1), mix(-3.05,-.75,keluar));
  sp.g.rotation.set(.06*Math.sin(t*1.5),mix(.35,.5,keluar)+.22*Math.sin(t*.9),.05*Math.sin(t*1.3));
  sp.wr.rotation.x=t*3.2;sp.wf.rotation.x=t*3.2;
  const nyala=jendela(t,20.0,28.4)*(.62+.38*Math.abs(Math.sin(t*3.2)));
  sp.mKil.emissiveIntensity=1.1+1.7*nyala;
  lampu.intensity=1.1+2.2*nyala;
  lampu.position.set(sp.g.position.x,sp.g.position.y+.15,sp.g.position.z+.5);
  // percikan kilau berputar mengelilingi sepeda
  for(let i=0;i<sp.kilau.length;i++){const a=i/sp.kilau.length*6.283+t*1.15;
    sp.kilau[i].position.set(sp.g.position.x+Math.cos(a)*.62, sp.g.position.y+.22*Math.sin(a*2+t*1.6), sp.g.position.z+Math.sin(a)*.34);
    sp.kilau[i].scale.setScalar(.5+.8*nyala*Math.abs(Math.sin(t*2.6+i)));}

  // ---------- reaksi kaget senang Rio & Vina saat sepeda muncul (20.2→28.4) ----------
  const kagum=jendela(t,20.2,28.35);
  for(const [c,s] of [[rio,1],[vina,-1]]){
    c.badan.rotation.x-=.06*kagum;
    c.kepala.rotation.x=mix(c.kepala.rotation.x,-.22,kagum)+.02*Math.sin(t*1.4+(s>0?0:.8));
    c.kepala.rotation.y=mix(c.kepala.rotation.y,.06,kagum);
    c['lengan1'].rotation.set(mix(c['lengan1'].rotation.x,-.6,kagum),.2*mix(1,kagum,1),mix(c['lengan1'].rotation.z,.28+.1*kagum,kagum));
    c['siku1'].rotation.x=mix(c['siku1'].rotation.x,-1.42,kagum);
    c['lengan-1'].rotation.set(mix(c['lengan-1'].rotation.x,-.5,kagum),.12,-(.14+.2*kagum));
    c['siku-1'].rotation.x=mix(c['siku-1'].rotation.x,-1.15,kagum);
    c.genggam(1,mix(.3,.05,kagum));c.genggam(-1,mix(.3,.07,kagum));
  }
  // Vina bicara (28.47–34.28): menunjuk sepeda
  const bV=jendela(t,T_VINA[0],T_VINA[1]);
  if(bV>.001){
    vina['lengan1'].rotation.x=mix(vina['lengan1'].rotation.x,-1.08,bV);
    vina['lengan1'].rotation.z=mix(vina['lengan1'].rotation.z,.3,bV);
    vina['siku1'].rotation.x=mix(vina['siku1'].rotation.x,-1.3,bV);
    vina.genggam(1,mix(.05,.1,bV));
    vina.kepala.rotation.x+=.05*bV*Math.sin(t*3.1);
    vina.kepala.rotation.z+=.07*bV;
    vina.badan.rotation.x+=.03*bV;
  }

  // ---------- WAJAH ----------
  const mbu=omong(t,T_BU[0],T_BU[1]);
  const mv=omong(t,T_VINA[0],T_VINA[1]);
  wajahCached(bu,{senyum:1.4,lebar:1.04,gy:.1,gx:.1,pipi:.24,alis:.01,buka:mbu*.9,tutup:kedip(t,[1.4,4.2,6.9,9.8,12.4,15.2,17.5,22.0,25.4,29.6,32.4])});
  wajahCached(rio,{senyum:mix(1.2,1.5,kagum),lebar:1.05,gy:mix(.16,.04,kagum),gx:mix(.18,.06,kagum),pipi:.2,bulat:kagum>.3,buka:0,tutup:kedip(t,[1.1,3.6,6.2,9.4,12.1,15.4,18.2,21.0,24.2,27.0,30.4,33.0])});
  wajahCached(vina,{senyum:mix(1.24,1.52,kagum),lebar:1.05,gy:mix(.15,.02,kagum),gx:mix(.18,.1,kagum),pipi:.26,bulat:kagum>.3,buka:mv*.85,alis:.01*bV,tutup:kedip(t,[.9,3.2,5.8,8.8,11.6,14.8,17.6,20.6,23.8,26.6,29.8,32.8])});

  // ---------- KAMERA (5 segmen, cut antar shot) ----------
  let p,l,fov=44;
  if(t<8.0){                      // seg1: wide establishing gudang, mereka lari masuk
    const k=ss(0,7.9,t);
    p=[1.35-.55*k,1.95-.14*k,5.15-1.05*k]; l=[-.25,1.28,-1.15]; fov=46;
  } else if(t<18.45){             // seg2: medium Bu Kantin bicara
    const k=ss(8.05,18.3,t);
    p=[1.05-.12*k,1.62-.04*k,2.55-.42*k]; l=[.95,1.45,-.72]; fov=36;
  } else if(t<23.4){              // seg3: pintu kebuka → dorong masuk, sepeda terbang muncul
    const k=ss(18.6,23.3,t);
    p=[mix(1.0,-.25,k),mix(1.62,1.55,k),mix(4.1,3.05,k)];
    l=[mix(.5,.14,k),mix(1.35,1.34,k),mix(-1.2,-1.65,k)]; fov=mix(44,42,k);
  } else if(t<28.4){              // seg4: reaksi kaget senang (Rio-Vina) dengan sepeda di belakang
    const k=ss(23.5,28.3,t);
    p=[-1.05+.3*k,1.78-.06*k,4.9-.5*k]; l=[-.55,1.22+.04*k,-.4]; fov=48;
  } else {                        // seg5: Vina bicara — medium
    const k=ss(28.4,DUR,t);
    const ry=.42, d=3.45-.25*k;
    p=[vina.G.position.x+Math.sin(ry)*d, 1.44+.03*k, vina.G.position.z+Math.cos(ry)*d];
    l=[vina.G.position.x,1.36,vina.G.position.z]; fov=35;
  }
  cam.position.set(p[0],p[1],p[2]);cam.lookAt(l[0],l[1],l[2]);cam.fov=fov;cam.updateProjectionMatrix();
}

function Isi({frame}){
  const {gl,scene,camera}=useThree();
  useMemo(()=>{gl.toneMapping=THREE.NeutralToneMapping;gl.toneMappingExposure=1.0;gl.shadowMap.enabled=false;bangun(scene,camera);},[]);
  atur(scene,camera,frame/30);
  return null;
}
const Gudang=()=>{const f=useCurrentFrame();return <AbsoluteFill>
  <div style={{width:648,height:1152,transform:'scale(1.66667)',transformOrigin:'0 0'}}>
    <ThreeCanvas width={648} height={1152} shadows={false} gl={{antialias:false,preserveDrawingBuffer:true}}><Isi frame={f}/></ThreeCanvas>
  </div>
  <NamaChip t={f/30} items={[{t0:T_BU[0],t1:T_BU[1],txt:'BU KANTIN',c:'#8a4fb0'},{t0:T_VINA[0],t1:T_VINA[1],txt:'VINA',c:'#c84a7a'}]}/>
</AbsoluteFill>;};
registerRoot(()=><Composition id="GudangAnim" component={Gudang} durationInFrames={Math.round(DUR*30)} fps={30} width={1080} height={1920}/>);
