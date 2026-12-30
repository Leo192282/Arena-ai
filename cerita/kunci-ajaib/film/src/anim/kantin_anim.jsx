// ADEGAN KANTIN — animasi 3D: Bu Kantin bicara (lip-sync), lemari RAHASIA terbuka, es cokelat menyala, Vina senang
import React,{useMemo} from 'react';
import {registerRoot,Composition,AbsoluteFill,staticFile,delayRender,continueRender,useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {THREE,M,mesh,tex,blok,rnd,reseed,mix,cl} from '../gen/util.js';
import {mergeAnak} from '../gen/merge.js';
import {jalanHidup} from '../gen/manusia.js';
import {CEWEK,COWOK,tokoh} from '../gen/tokoh.jsx';
import {busana,adeganDari} from '../gen/busana.js';
import {ss,kf,kf3,jendela,omong,kedip,netral,wajahCached} from './pose.js';
import {NamaChip} from './overlay.jsx';

const h=delayRender('font');
new FontFace('F',`url(${staticFile('f.woff2')})`,{weight:'700'}).load().then(f=>{document.fonts.add(f);continueRender(h)});

const kotakW=(S,w,hh,d,c,x,y,z,r=.012)=>blok(S,w,hh,d,r,typeof c==='string'?M(c,{roughness:.75}):c,x,y,z);
const bidang=(S,w,hh,t,x,y,z)=>mesh(new THREE.PlaneGeometry(w,hh),M('#fff',{map:t,roughness:.8}),S,x,y,z);

// ---------------- SET: ruang kantin ----------------
function ruangKantin(S){
  reseed(12);
  const lantai=tex(512,512,(x,w,hh)=>{x.fillStyle='#d9c9a8';x.fillRect(0,0,w,hh);for(let i=0;i<4;i++)for(let j=0;j<4;j++){const v=210+rnd()*14;x.fillStyle=`rgb(${v},${v-14},${v-44})`;x.fillRect(i*128+3,j*128+3,122,122);}for(let i=0;i<1200;i++){x.fillStyle=`rgba(110,90,60,${rnd()*.12})`;x.fillRect(rnd()*w,rnd()*hh,2,2);}},6,6);
  const l=bidang(S,14,12,lantai,0,0,0);l.rotation.x=-Math.PI/2;
  const Z=-3.2;
  kotakW(S,14,4.6,.12,'#f3ead6',0,2.3,Z-.06);
  kotakW(S,14,1.0,.05,'#2f7a64',0,.5,Z+.01);
  kotakW(S,14,.08,.08,'#f6efe0',0,1.02,Z+.03);
  const menu=tex(1024,420,(x,w,hh)=>{x.fillStyle='#1f4f3f';x.fillRect(0,0,w,hh);x.strokeStyle='#f4e3a1';x.lineWidth=10;x.strokeRect(12,12,w-24,hh-24);
    x.fillStyle='#fff7df';x.font='bold 64px F, sans-serif';x.textAlign='center';x.fillText('KANTIN BU SARI',w/2,92);
    x.font='bold 46px F, sans-serif';x.textAlign='left';x.fillText('Es Cokelat ...',70,190);x.fillText('Bakso ........',70,262);x.fillText('Roti .........',70,334);
    x.textAlign='right';x.fillText('3000',w-70,190);x.fillText('8000',w-70,262);x.fillText('4000',w-70,334);});
  kotakW(S,3.2,1.36,.07,'#8a5a32',.1,2.8,Z+.05);bidang(S,3.04,1.26,menu,.1,2.8,Z+.1);
  kotakW(S,2.6,.12,.7,'#b9773f',-3.3,1.05,-2.6);kotakW(S,2.5,.06,.62,'#c98a4e',-3.3,1.45,-2.6);kotakW(S,2.5,.06,.62,'#c98a4e',-3.3,1.85,-2.6);
  for(let i=0;i<8;i++){const c=['#e5533f','#f0b23a','#4c8f5a','#3f78b5','#d96aa8'][i%5];mesh(new THREE.CylinderGeometry(.09,.09,.22,10),M(c,{roughness:.4}),S,-4.4+i*.3+(i%2)*.1,1.22+(i%3)*.38,-2.6);}
  for(const x of[-4.5,-2.1])kotakW(S,.08,1.9,.08,'#8a5a32',x,.95,-2.3);
  kotakW(S,1.6,1.9,.6,'#d8e6ee',3.9,1.0,-2.5,.04);
  for(let i=0;i<10;i++)mesh(new THREE.CylinderGeometry(.07,.07,.26,10),M(['#e5533f','#f0b23a','#4c8f5a','#3f78b5'][i%4],{roughness:.35}),S,3.3+(i%5)*.28,1.55+Math.floor(i/5)*1.99-1.57,-2.22);
  for(const z of[.4,1.9]){kotakW(S,3.2,.08,.8,'#c98a4e',2.6,.75,z,.02);for(const x of[1.2,4.0])for(const dz of[-.32,.32])kotakW(S,.08,.72,.08,'#8a5a32',x,.36,z+dz);}
  for(const [x,z] of [[-1.8,-1.2],[.4,-1.4],[2.6,-1.2]]){kotakW(S,.02,.9,.02,'#3a3a3a',x,3.96,z,.004);mesh(new THREE.ConeGeometry(.28,.24,14,1,true),M('#2f7a64',{side:THREE.DoubleSide,roughness:.5}),S,x,3.44,z);mesh(new THREE.SphereGeometry(.08,10,8),M('#ffe9a8',{emissive:'#ffd05a',emissiveIntensity:1.2}),S,x,3.38,z);}
  kotakW(S,2.4,.95,.7,'#2f7a64',-3.1,.5,-1.35);kotakW(S,2.5,.07,.8,'#c98a4e',-3.1,1.0,-1.35,.02);
  for(let i=0;i<5;i++)mesh(new THREE.CylinderGeometry(.1,.1,.3,12),M(['#e5533f','#f0b23a','#4c8f5a'][i%3],{roughness:.35}),S,-3.9+i*.4,1.2,-1.4);
  lemari(S,1.35,-2.55);
}
function lemari(S,x,z){
  const kayu='#6b4a2c',kayuTua='#553a22',engsel='#c9a24e',rakW='#c98a4e';
  const W=1.5,H=2.5,D=.62;
  kotakW(S,W,H,.06,kayuTua,x,H/2,z-D/2+.03,.02);
  for(const dx of[-W/2+.03,W/2-.03])kotakW(S,.06,H,D,kayuTua,x+dx,H/2,z,.02);
  kotakW(S,W+.08,.08,D+.1,kayu,x,H+.02,z,.02);
  kotakW(S,W,.08,D,kayuTua,x,.05,z,.02);
  kotakW(S,.04,H-.2,D-.12,kayuTua,x,H/2,z,.01);
  for(const dx of[-.64,.64])for(const dz of[-.22,.22])kotakW(S,.1,.14,.1,kayuTua,x+dx,-.04,z+dz);
  const esWarna=M('#f5f0e4',{roughness:.25,emissive:'#fff3d0',emissiveIntensity:0});
  for(const y of [.42,.92,1.42,1.92]){kotakW(S,.62,.045,D-.14,rakW,x+.35,y,z,.008);
    for(let i=0;i<3;i++){const cx=x+.17+i*.19;
      mesh(new THREE.CylinderGeometry(.062,.052,.17,10),esWarna,S,cx,y+.135,z+.06);
      mesh(new THREE.CylinderGeometry(.064,.06,.032,10),esWarna,S,cx,y+.238,z+.06);
      mesh(new THREE.CylinderGeometry(.05,.034,.055,10),M('#c0392b',{roughness:.4}),S,cx,y+.275,z+.06);
      kotakW(S,.012,.24,.012,'#e5533f',cx,y+.19,z+.06,.004);}
  }
  kotakW(S,.7,2.24,.06,kayu,x-.37,1.3,z+D/2+.02,.015);
  kotakW(S,.5,1.9,.02,M(kayuTua,{roughness:.6}),x-.37,1.32,z+D/2+.055,.01);
  const label=tex(256,96,(c,w,hh)=>{c.fillStyle='#f2e3b8';c.fillRect(0,0,w,hh);c.strokeStyle='#6b4a2c';c.lineWidth=6;c.strokeRect(4,4,w-8,hh-8);c.fillStyle='#3a2a1a';c.font='bold 44px F, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('RAHASIA',w/2,hh/2+2);});
  mesh(new THREE.PlaneGeometry(.42,.16),M('#fff',{map:label,roughness:.7}),S,x-.37,2.06,z+D/2+.075);
  // pintu kanan: group berengsel (dibuka saat reveal)
  const pintu=new THREE.Group();pintu.position.set(x+.72,1.3,z+D/2+.02);S.add(pintu); // engsel di sisi KANAN
  blok(pintu,.7,2.24,.06,.015,M(kayu,{roughness:.6}),-.35,0,0);
  blok(pintu,.5,1.9,.02,.01,M(kayuTua,{roughness:.6}),-.35,0,.03);
  mesh(new THREE.SphereGeometry(.045,12,8),M(engsel,{metalness:.85,roughness:.28}),pintu,-.62,0,.06);
  S.userData.pintu=pintu;S.userData.esWarna=esWarna;
}

// ---------------- ADEGAN ----------------
// timing naratif (detik lokal):
//  0.00–6.05  S5 narasi: Rio & Vina masuk kantin, Bu Kantin menunjuk lemari RAHASIA
//  6.45–14.47 S6 Bu Kantin bicara (LIP-SYNC)
// 14.87–23.01 S7 narasi: lemari terbuka → es cokelat menyala, Rio & Vina kaget senang
// 23.41–27.59 S8 Vina bicara (LIP-SYNC)
const DUR=28.1;
const T_BU=[6.76,14.78], T_VINA=[23.72,27.90];

function bangun(S,cam){
  S.background=new THREE.Color('#e8dcc0');
  S.add(new THREE.HemisphereLight('#fff0d8','#c9b090',1.22));
  const d=new THREE.DirectionalLight('#ffe6b8',2.35);d.position.set(-2.2,4.4,3.6);S.add(d);
  const f=new THREE.DirectionalLight('#eef3ff',.32);f.position.set(3,2,5);S.add(f);
  ruangKantin(S);
  // merge ruang (kecuali isi lemari yang perlu dianimasikan)
  const nM=mergeAnak(S,o=>o.position.z<-2.05&&o.position.x>.45);console.warn('MERGE kantin removed',nM);

  const bu=tokoh(busana({...CEWEK[5],peran:'penjual'},'sekolah',{hari:'senin',jenjang:'sma'}));
  const rio=tokoh(busana(COWOK[0],adeganDari('sekolah'),{hari:'senin',jenjang:'sma'}));
  const vina=tokoh(busana(CEWEK[0],adeganDari('sekolah'),{hari:'senin',jenjang:'sma'}));
  S.add(bu.G);S.add(rio.G);S.add(vina.G);

  // cahaya dari lemari saat es menyala
  const lampu=new THREE.PointLight('#ffd27a',0,4.5);lampu.position.set(1.35,1.35,-2.1);S.add(lampu);
  // percikan
  const percikan=[];
  for(let i=0;i<14;i++){const m=mesh(new THREE.SphereGeometry(.035,5,4),M('#fff6c8',{emissive:'#ffe27a',emissiveIntensity:2.2}),S);m.visible=false;percikan.push({m,fase:i*.61});}

  Object.assign(S.userData,{bu,rio,vina,lampu,percikan});
  cam.fov=42;cam.updateProjectionMatrix();
}

function setPoseDiam(c,t){netral(c,t);}

function atur(S,cam,t){
  const {bu,rio,vina,lampu,percikan}=S.userData;
  // pintu lemari terbuka 15.0 → 16.5
  const buka=ss(15.25,16.75,t);
  if(S.userData.pintu)S.userData.pintu.rotation.y=1.95*buka;
  // es cokelat menyala setelah terbuka
  const nyala=jendela(t,16.3,22.9)*(.7+.3*Math.abs(Math.sin(t*3.1)));
  if(S.userData.esWarna)S.userData.esWarna.emissiveIntensity=1.15*nyala;
  lampu.intensity=2.3*nyala;
  for(const p of percikan){
    const u=((t*1.25+p.fase)%1.6)/1.6;
    p.m.visible=nyala>.05;
    p.m.position.set(1.28+.5*Math.sin(p.fase*9+t*1.2), 1.15+u*1.05+buka*.1, -2.2+.26*Math.cos(p.fase*5));
    p.m.scale.setScalar(nyala*(1-u)*1.3);
  }

  // ---------- BU KANTIN ----------
  netral(bu,t);
  bu.G.position.set(.42,0,-1.02);bu.G.rotation.y=-.5+ .36*ss(5.6,7.2,t); // menoleh ke depan saat bicara
  // menunjuk lemari (awal), lalu membuka tangan saat bicara, lalu menunjuk lagi saat reveal
  const tunjukA=jendela(t,.35,5.9), ngomong=jendela(t,6.3,14.6), tunjukB=jendela(t,16.2,22.9);
  bu['lengan1'].rotation.set(mix(-.05,mix(-.95,-.45,ngomong),Math.max(tunjukA,tunjukB*.8)),.22,.30+.18*Math.max(tunjukA,tunjukB*.8));
  bu['siku1'].rotation.x=mix(-.25,mix(-.42,-1.15,ngomong),Math.max(tunjukA,tunjukB*.8));
  bu['lengan-1'].rotation.set(mix(.05,mix(-.30,-.42,ngomong),Math.max(tunjukA,ngomong)),.1,-.16-.12*ngomong);
  bu['siku-1'].rotation.x=mix(-.22,-1.1,Math.max(ngomong*.8,tunjukB));
  bu.genggam(1,mix(.3,.08,Math.max(tunjukA,tunjukB*.8)));bu.genggam(-1,mix(.3,.1,ngomong));
  bu.kepala.rotation.x=.02+.045*Math.sin(t*2.6)*ngomong;
  bu.kepala.rotation.y=-.16*tunjukA+.06*Math.sin(t*1.7)*ngomong+.2*tunjukB;
  bu.badan.rotation.x=.012+.02*ngomong*Math.sin(t*2.2);
  const mbu=omong(t,T_BU[0],T_BU[1]);
  wajahCached(bu,{senyum:1.4,lebar:1.04,gy:.1,gx:.3*tunjukA+.05,pipi:.24,alis:.01,buka:mbu*.9,tutup:kedip(t,[2.4,5.1,8.3,11.2,13.6,18.4,21.6,25.2])});

  // ---------- RIO & VINA: masuk kantin lewat pintu (0→1.9 dtk), lalu berdiri menghadap lemari ----------
  const masuk=ss(0,2.35,t);
  // datang dari kanan-depan (pintu di x=+2.4, z=+3.1) → berjalan diagonal ke posisi
  const xR=mix(2.35,-1.08,masuk), zR=mix(3.15,1.12,masuk);
  const xV=mix(2.8,-1.84,masuk), zV=mix(3.35,1.38,masuk);
  rio.G.position.set(xR,0,zR);vina.G.position.set(xV,0,zV);
  // arah hadap = arah gerak (diagonal ke kiri-belakang) → lalu berputar menghadap lemari/Bu Kantin
  const hadapJalan=Math.atan2(-1.08-2.35,1.12-3.15); // yaw = atan2(dx,dz) → menghadap arah gerak (bukan mundur)
  rio.G.rotation.y=mix(hadapJalan,.44,ss(1.25,2.15,t));
  vina.G.rotation.y=mix(hadapJalan,.5,ss(1.3,2.2,t));
  const jalan=1-ss(2.1,2.4,t);
  if(jalan>.02){
    const L=3.85/2.3; // panjang lintasan (m) per detik
    jalanHidup(rio,mix(0,2.3,masuk)/L/.54*1.0,.86,t,{ayun:.85,condong:.05,goyang:1,fase:.1,gerak:1},.54);
    jalanHidup(vina,mix(0,2.3,masuk)/L/.5*1.0+.27,.63,t,{ayun:.8,condong:.04,goyang:1,fase:.6,gerak:1},.5);
    if(jalan<.999){for(const c of [rio,vina]){const D={'kaki-1':[0,0],'kaki1':[0,0],'lengan-1':[.04,0],'lengan1':[.04,0],'siku-1':[-.2,0],'siku1':[-.2,0],'tangan-1':[0,0],'tangan1':[0,0]};
      for(const k in D){const r=c[k].rotation;r.x=mix(D[k][0],r.x,jalan);r.z=mix(D[k][1],r.z,jalan);}c.badan.position.y=mix(.72,c.badan.position.y,jalan);}}
  } else {setPoseDiam(rio,t);setPoseDiam(vina,t);}

  // reaksi saat lemari terbuka + es menyala
  const kagum=jendela(t,15.4,23.3);
  rio.badan.rotation.x-=.05*kagum;
  rio.kepala.rotation.set(-.16*kagum+.02*Math.sin(t*1.2),.34*kagum,.02*Math.sin(t*.9));
  rio['lengan1'].rotation.set(mix(.04,mix(-.5,-.95,kagum),kagum),.28*kagum,.30+.16*kagum);
  rio['siku1'].rotation.x=mix(-.2,-1.45,kagum);
  rio['lengan-1'].rotation.set(mix(.04,-.42,kagum),.14,-(.14+.22*kagum));
  rio['siku-1'].rotation.x=mix(-.2,-1.05,kagum);
  rio.genggam(1,mix(.3,.06,kagum));rio.genggam(-1,mix(.3,.08,kagum));
  vina.badan.rotation.x-=.055*kagum;
  vina.kepala.rotation.set(-.13*kagum+.025*Math.sin(t*1.15+1),.32*kagum,.03*Math.sin(t*.85+.5));
  vina['lengan1'].rotation.set(mix(.04,mix(-.45,-.9,kagum),kagum),.26*kagum,-(.14+.16*kagum));
  vina['siku1'].rotation.x=mix(-.2,-1.5,kagum);
  vina['lengan-1'].rotation.set(mix(.04,-.36,kagum),.12,-(.14+.2*kagum));
  vina['siku-1'].rotation.x=mix(-.2,-.95,kagum);
  vina.genggam(1,mix(.3,.05,kagum));vina.genggam(-1,mix(.3,.07,kagum));
  // Rio menoleh sedikit ke Bu Kantin saat Bu Kantin bicara
  const dengar=jendela(t,6.4,14.6);
  rio.kepala.rotation.y-=.2*dengar;vina.kepala.rotation.y-=.18*dengar;
  // Vina bicara (23.46–27.56): menunjuk es, badan sedikit ke depan, kepala miring
  const bV=jendela(t,T_VINA[0],T_VINA[1]);
  vina['lengan1'].rotation.x=mix(vina['lengan1'].rotation.x,-1.02,bV);
  vina['lengan1'].rotation.z=mix(vina['lengan1'].rotation.z,.3,bV);
  vina['siku1'].rotation.x=mix(vina['siku1'].rotation.x,-1.32,bV);
  vina.genggam(1,mix(.05,.1,bV));
  vina.kepala.rotation.x+=.03*bV*Math.sin(t*3.3);
  vina.kepala.rotation.z+=.09*bV;

  const mv=omong(t,T_VINA[0],T_VINA[1]);
  wajahCached(rio,{senyum:mix(1.2,1.45,kagum),lebar:1.05,buka:0,gy:mix(.16,.05,kagum),gx:mix(.2,.05,kagum),pipi:.2,tutup:kedip(t,[1.4,4.0,7.2,10.4,13.1,17.2,20.4,24.9,26.8])});
  wajahCached(vina,{senyum:mix(1.24,1.5,kagum),lebar:1.05,buka:mv*.85,gy:mix(.15,.02,kagum),gx:mix(.2,.1,kagum),pipi:.26,bulat:kagum>.35,alis:.01*bV,tutup:kedip(t,[1.1,3.6,6.8,9.9,12.4,16.8,19.6,22.2,25.4,27.0])});

  // ---------- KAMERA (4 segmen, cut antar shot, dolly halus di dalam shot) ----------
  let p,l,fov=40;
  if(t<6.38){                      // seg1: wide establishing, dolly masuk pelan
    const k=ss(0,6.3,t);
    p=[-.15+.1*k,2.0-.08*k,6.15-.72*k]; l=[-.3,1.38,-1.5]; fov=46;
  } else if(t<14.86){              // seg2: medium Bu Kantin bicara, dorong pelan
    const k=ss(6.45,14.75,t);
    p=[.16-.08*k,1.94-.06*k,2.72-.42*k]; l=[.16,1.66,-1.28]; fov=33;
  } else if(t<18.38){              // seg3: lemari terbuka -> push in ke es cokelat
    const k=ss(14.87,18.3,t);
    p=[mix(-.1,.62,k),mix(1.82,1.62,k),mix(4.1,1.75,k)];
    l=[mix(1.0,1.32,k),mix(1.4,1.46,k),mix(-1.4,-2.5,k)];
    fov=mix(44,42,k);
  } else if(t<23.56){              // seg4: reaksi kaget senang (Rio, Vina, Bu Kantin)
    const k=ss(18.5,23.5,t);
    p=[-1.35+.25*k,1.88-.06*k,6.7-.6*k]; l=[-.72,1.2+.02*k,-.75]; fov=48;
  } else {                         // seg5: Vina bicara — medium, orbit pelan
    const k=ss(23.6,DUR,t);
    const ry=.5, d=3.05-.2*k;
    p=[-1.84+Math.sin(ry)*d+.35*k, 1.46+.03*k, 1.38+Math.cos(ry)*d];
    l=[-1.84,1.38,1.38]; fov=36;
  }
  cam.position.set(p[0],p[1],p[2]);cam.lookAt(l[0],l[1],l[2]);cam.fov=fov;cam.updateProjectionMatrix();
}

function Isi({frame}){
  const {gl,scene,camera}=useThree();
  useMemo(()=>{gl.toneMapping=THREE.NeutralToneMapping;gl.toneMappingExposure=.98;gl.shadowMap.enabled=false;bangun(scene,camera);},[]);
  atur(scene,camera,frame/30);
  return null;
}
const Kantin=()=>{const f=useCurrentFrame();return <AbsoluteFill>
  <div style={{width:648,height:1152,transform:'scale(1.66667)',transformOrigin:'0 0'}}>
    <ThreeCanvas width={648} height={1152} shadows={false} gl={{antialias:false,preserveDrawingBuffer:true}}><Isi frame={f}/></ThreeCanvas>
  </div>
  <NamaChip t={f/30} items={[{t0:T_BU[0],t1:T_BU[1],txt:'BU KANTIN',c:'#8a4fb0'},{t0:T_VINA[0],t1:T_VINA[1],txt:'VINA',c:'#c84a7a'}]}/>
</AbsoluteFill>;};
registerRoot(()=><Composition id="KantinAnim" component={Kantin} durationInFrames={Math.round(DUR*30)} fps={30} width={1080} height={1920}/>);
