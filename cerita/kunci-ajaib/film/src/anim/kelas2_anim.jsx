// ADEGAN KELAS — animasi 3D penuh (bukan still): kamera dolly/orbit, Rio membungkus & mengambil kunci, Vina jalan mendekat, mulut hanya yang bicara
import React,{useMemo} from 'react';
import {registerRoot,Composition,AbsoluteFill,staticFile,delayRender,continueRender,useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {THREE,M,mesh,tex,blok,rnd,reseed,mix,cl} from '../gen/util.js';
import {CEWEK,COWOK,tokoh} from '../gen/tokoh.jsx';
import {busana,adeganDari} from '../gen/busana.js';
import {buatKunci} from '../gen/tambahan.js';
import {ss,kf,kf3,jendela,omong,kedip,netral,wajahBicara,wajahDiam,wajahCached} from './pose.js';
import {Judul,NamaChip} from './overlay.jsx';
import {mergeAnak} from '../gen/merge.js';

const h=delayRender('font');
new FontFace('F',`url(${staticFile('f.woff2')})`,{weight:'700'}).load().then(f=>{document.fonts.add(f);continueRender(h)});

const kotakW=(S,w,hh,d,c,x,y,z,r=.012)=>blok(S,w,hh,d,r,typeof c==='string'?M(c,{roughness:.75}):c,x,y,z);
const bidang=(S,w,hh,t,x,y,z)=>mesh(new THREE.PlaneGeometry(w,hh),M('#fff',{map:t,roughness:.85}),S,x,y,z);

// ---------------- SET: ruang kelas ----------------
function ruang(S){
  reseed(4);
  const lantai=tex(512,512,(x,w,hh)=>{x.fillStyle='#b9b2a6';x.fillRect(0,0,w,hh);for(let i=0;i<4;i++)for(let j=0;j<4;j++){const v=196+rnd()*18;x.fillStyle=`rgb(${v+8},${v},${v-12})`;x.fillRect(i*128+3,j*128+3,122,122);}for(let i=0;i<2500;i++){x.fillStyle=`rgba(90,70,55,${rnd()*.25})`;x.fillRect(rnd()*w,rnd()*hh,2,2);}},7,7);
  const l=bidang(S,14,14,lantai,0,0,0);l.rotation.x=-Math.PI/2;
  const Z=-3.7;
  kotakW(S,12,5,.1,'#eee6d2',0,2.5,Z-.06);
  kotakW(S,12,.95,.04,'#c9764f',0,.475,Z);kotakW(S,12,.06,.07,'#f6efe0',0,.98,Z);
  const papan=tex(1024,512,(x,w,hh)=>{x.fillStyle='#2f5a47';x.fillRect(0,0,w,hh);x.fillStyle='#f4f1e6';x.font='bold 58px F, sans-serif';x.textAlign='left';
    x.fillText('Bahasa Indonesia',60,96);x.font='bold 46px F, sans-serif';x.fillText('Tulislah cerita tentang',60,214);x.fillText('cita-citamu!',60,286);x.textAlign='right';x.fillText('Senin',w-60,96);
    x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=4;x.beginPath();x.moveTo(60,126);x.lineTo(560,126);x.stroke();});
  kotakW(S,2.5,1.45,.06,'#8a5a32',.36,2.33,Z+.04);bidang(S,2.36,1.31,papan,.36,2.33,Z+.075);kotakW(S,2.5,.05,.12,'#8a5a32',.36,1.58,Z+.09);
  for(const[x,c]of[[-.5,'#fff'],[-.35,'#ffd45c'],[.6,'#fff']])kotakW(S,.11,.025,.025,c,x+.36,1.62,Z+.11);
  for(const x of[-2.35,2.35]){kotakW(S,1.35,1.65,.07,'#2f7a64',x,2.05,Z+.03);for(const dx of[-.31,.31])for(const dy of[-.38,.38]){kotakW(S,.54,.68,.02,M('#cfeafa',{roughness:.2,emissive:'#9fcbe6',emissiveIntensity:.35}),x+dx,2.05+dy,Z+.07);}}
  const jam=mesh(new THREE.CylinderGeometry(.17,.17,.05,40),M('#fbf8ee'),S,1.15,3.36,Z+.05);jam.rotation.x=Math.PI/2;
  mesh(new THREE.TorusGeometry(.17,.022,12,40),M('#2b2b30'),S,1.15,3.36,Z+.08);
  kotakW(S,.018,.11,.01,'#222',1.15,3.41,Z+.085,.004);kotakW(S,.085,.018,.01,'#222',1.19,3.36,Z+.085,.004);
  kotakW(S,.03,2.1,.03,'#8a5a32',-2.6,1.05,Z+.3);kotakW(S,.5,.17,.02,'#d63a32',-2.34,2.0,Z+.3);kotakW(S,.5,.17,.02,'#f7f4ee',-2.34,1.83,Z+.3);
  kotakW(S,.1,5,9,'#e8dfc8',-3.6,2.5,0);
  for(const z of[-2.4,-.6,1.2]){kotakW(S,.06,1.6,1.25,'#2f7a64',-3.53,2.05,z);kotakW(S,.02,1.42,1.08,M('#d8f0fc',{emissive:'#b5dbf2',emissiveIntensity:.5}),-3.49,2.05,z);kotakW(S,.03,1.45,.05,'#2f7a64',-3.47,2.05,z);}
}
function meja(S,x,z){
  const kayu=M('#b9773f',{roughness:.55,map:tex(256,256,(c,w,hh)=>{c.fillStyle='#e9d3b4';c.fillRect(0,0,w,hh);for(let i=0;i<90;i++){c.strokeStyle=`rgba(120,70,30,${.1+rnd()*.25})`;c.lineWidth=1+rnd()*3;const y=rnd()*hh;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(w*.3,y+rnd()*14-7,w*.7,y+rnd()*14-7,w,y);c.stroke();}})});
  const besi=M('#3f4a55',{roughness:.45,metalness:.4});
  kotakW(S,1.05,.06,.56,kayu,x,.925,z+.52,.018);kotakW(S,.95,.13,.025,kayu,x,.83,z+.76);
  for(const dx of[-.47,.47])for(const dz of[.3,.74])kotakW(S,.045,.9,.045,besi,x+dx,.45,z+dz);
  kotakW(S,.56,.055,.42,kayu,x,.56,z-.04,.016);kotakW(S,.54,.2,.035,kayu,x,1.02,z-.27,.014);
  for(const dx of[-.25,.25]){kotakW(S,.04,.54,.04,besi,x+dx,.27,z+.13);kotakW(S,.04,1.1,.04,besi,x+dx,.55,z-.245);}
}

// ---------------- POSE KHUSUS ----------------
// membungkuk ambil barang di lantai: k=0 berdiri .. 1 bungkuk penuh
function bungkuk(c,k,t,reach){
  // lutut ditekuk + badan condong + kepala menunduk; lengan kanan menjangkau lantai
  const kn=.62*k;
  c['kaki-1'].rotation.set(-kn*1.5,0,-.03*k);
  c['betis-1'].rotation.set(kn*1.65,0,0);
  c['engkel-1'].rotation.set(-kn*.15,0,0);
  c['kaki1'].rotation.set(-kn*1.1,0,.03*k);
  c['betis1'].rotation.set(kn*1.25,0,0);
  c['engkel1'].rotation.set(-kn*.15,0,0);
  c.badan.position.y=.72-kn*.30;
  c.badan.rotation.set(k*.62,0,.04*k);
  c.kepala.rotation.set(k*.30+.02*Math.sin(t*1.2),-.06*k,0);
  c['lengan-1'].rotation.set(-.15-k*.5,0,-(.14+k*.06));
  c['siku-1'].rotation.set(-.25-.35*k,0,0);
  c['lengan1'].rotation.set(-(.25+reach*1.15),.12,.18+.1*k);
  c['siku1'].rotation.set(-(.22+.35*k),0,0);
  c['tangan1'].rotation.set(-.3*k,-.2*k,0);
  c.genggam(-1,.3);c.genggam(1,.25+.4*reach);
}
// langkah sederhana (untuk Vina jalan 2 langkah)
function langkah(c,w,fase,t){
  if(w<=0.001)return;
  const f=fase*2*Math.PI,a=Math.sin(f),b=Math.cos(f);
  c['kaki-1'].rotation.x+= -.55*w*a;
  c['kaki1'].rotation.x+= .55*w*a;
  c['betis-1'].rotation.x+= .5*w*Math.max(0,a);
  c['betis1'].rotation.x+= .5*w*Math.max(0,-a);
  c.badan.position.y+= .02*w*Math.abs(b);
  c.badan.position.x+= .022*w*a;
  c['lengan-1'].rotation.x+= .35*w*a;
  c['lengan1'].rotation.x+= -.35*w*a;
  c.kepala.rotation.z+= .03*w*a;
}

// ---------------- ADEGAN ----------------
const DUR=45.07; // ep2: intro 0.3–18.11 | narasi tas 18.51–30.05 | Rio 30.45–39.67 | Vina 40.07–44.97
const T_RIO=[30.45,39.67], T_VINA=[40.07,44.97];

function bangun(S,cam,gl){
  S.background=new THREE.Color('#e8dfc8');
  S.add(new THREE.HemisphereLight('#fff2dc','#b9a390',1.28));
  const d=new THREE.DirectionalLight('#ffe9c4',2.35);d.position.set(-3.2,4.8,3.8);S.add(d);
  const f=new THREE.DirectionalLight('#eef3ff',.5);f.position.set(2.5,2,5);S.add(f);
  ruang(S);
  // meja-meja: meja utama (tempat kunci jatuh) + baris belakang
  meja(S,.25,.0);meja(S,-1.62,-.42);meja(S,1.5,-.25);
  meja(S,-.9,-2.1);meja(S,1.1,-2.2);

  const oRio=busana(COWOK[0],adeganDari('sekolah'),{hari:'senin',jenjang:'sma'});
  const oVina=busana(CEWEK[0],adeganDari('sekolah'),{hari:'senin',jenjang:'sma'});
  const rio=tokoh(oRio),vina=tokoh(oVina),teman=tokoh(busana(CEWEK[1],adeganDari('sekolah'),{hari:'senin',jenjang:'sma'}));
  S.add(rio.G);S.add(vina.G);S.add(teman.G);
  // tas sekolah Rio di lantai (kunci kedua ada di dalamnya)
  const tas=new THREE.Group();tas.position.set(-.18,0,.70);tas.rotation.y=.34;S.add(tas);
  blok(tas,.34,.30,.20,.06,M('#2b6f8f',{roughness:.8}),0,.15,0);
  blok(tas,.30,.05,.21,.02,M('#1f5468',{roughness:.8}),0,.295,0);
  blok(tas,.20,.12,.06,.025,M('#e0659a',{roughness:.8}),0,.16,.12);
  for(const s2 of[-1,1])blok(tas,.04,.2,.03,.012,M('#1f5468',{roughness:.8}),s2*.10,.15,-.11);
  S.userData.tas=tas;
  // murid lain duduk di belakang (latar hidup, diam menulis)
  teman.G.position.set(-.9,0,-2.1);
  for(const s of[-1,1]){teman['kaki'+s].rotation.set(-1.52,0,s*.04);teman['betis'+s].rotation.x=1.47;}
  teman.badan.rotation.x=.06;teman.kepala.rotation.set(.22,.08,0);
  teman['lengan-1'].rotation.set(-.5,.3,-.1);teman['siku-1'].rotation.x=-.9;
  teman['lengan1'].rotation.set(-.45,-.2,.1);teman['siku1'].rotation.x=-.85;
  teman.genggam(-1,.6);teman.genggam(1,.55);teman.wajah({senyum:1,gy:.8,gx:.1,kelopak:.14});

  rio.G.rotation.y=.08;vina.G.rotation.y=-.04;
  const kunci=buatKunci();kunci.scale.setScalar(1.55);S.add(kunci);
  let n=0,tri=0;S.traverse(o=>{if(o.isMesh){n++;const g=o.geometry;const c=g.index?g.index.count:g.attributes.position.count;tri+=c/3;}});console.log('MESHCOUNT',n,'TRIS',Math.round(tri));
  S.userData={rio,vina,kunci,teman};
  const nM=mergeAnak(S);console.warn('MERGE kelas2',nM);
  cam.fov=40;cam.updateProjectionMatrix();
}

// kamera: potongan adegan (cut) → keyframe pos & look (kf3)
const KAM=[
  // seg1 (0–21.2): establishing + dorong pelan ke meja Rio selama intro/narasi
  {a:0,    b:21.3, p:[[0,[1.45,2.55,7.35]],[9.5,[1.05,2.2,6.5]],[21.3,[.6,1.95,5.35]]],
                   l:[[0,[-.1,1.15,-.6]],[9.5,[-.3,1.15,-.25]],[21.3,[-.45,1.05,.35]]]},
  // seg2 (21.4–30.2): dekat tas & tangan Rio yang mengangkat kunci
  {a:21.4, b:30.2, p:[[21.4,[1.0,1.62,4.85]],[25.4,[.6,1.42,4.15]],[30.2,[.35,1.6,4.05]]],
                   l:[[21.4,[-.42,.78,.62]],[25.4,[-.4,.95,.62]],[30.2,[-.42,1.24,.55]]]},
  // seg3 (30.3–DUR): dua-shot Rio & Vina, dorong pelan
  {a:30.3, b:DUR,  p:[[30.3,[.32,1.66,4.4]],[38.0,[.02,1.62,4.18]],[DUR,[-.14,1.58,4.0]]],
                   l:[[30.3,[-.5,1.28,.45]],[38.0,[-.62,1.28,.4]],[DUR,[-.72,1.3,.35]]]},
];

function kamera(cam,t){
  const seg=KAM.find(s=>t>=s.a&&t<=s.b)||KAM[KAM.length-1];
  const p=kf3(t,seg.p),l=kf3(t,seg.l);
  cam.position.set(p[0],p[1],p[2]);
  cam.lookAt(l[0],l[1],l[2]);
  cam.fov=40;cam.updateProjectionMatrix();
}

const TEMPAT_VINA_A=[-1.62,1.30], TEMPAT_VINA_B=[-1.05,1.05]; // depan meja → dekat Rio (bebas meja)
function atur(S,cam,t){
  const {rio,vina,kunci}=S.userData;
  // ---------- RIO ----------
  // timeline: baca buku (0–7) → buka tas (7.4–10.2) → kunci muncul di tangan (10.2–12.6) → bicara (17.95–25.55) → dengar Vina
  netral(rio,t);
  rio.G.position.set(-.62,0,.62);rio.G.rotation.y=kf(t,[[0,.1],[17.6,.12],[18.4,.05],[24.9,.02],[26.2,.16],[DUR,.16]]);
  // buka tas: bungkuk sedikit, tangan kanan masuk ke tas di lantai-dekat kaki
  const bukaTas=ss(21.4,22.6,t)*(1-ss(25.0,26.2,t));
  const ambil=ss(25.2,26.2,t); // kunci terangkat dari tas
  if(bukaTas>0.001){
    rio.badan.rotation.x+=.52*bukaTas;
    rio.badan.position.y-=.10*bukaTas;
    rio['lengan1'].rotation.x=mix(rio['lengan1'].rotation.x,-.72,bukaTas);
    rio['lengan1'].rotation.z=mix(rio['lengan1'].rotation.z,.30,bukaTas);
    rio['siku1'].rotation.x=mix(rio['siku1'].rotation.x,-.85,bukaTas);
    rio.genggam(1,mix(.3,.55,bukaTas));
    rio.kepala.rotation.x=mix(rio.kepala.rotation.x,.34,bukaTas);
    rio.kepala.rotation.y=mix(rio.kepala.rotation.y,-.06,bukaTas);
  }
  // mengangkat kunci & melihatnya (10.4–17.5)
  const angkat=jendela(t,26.0,30.1);
  rio['lengan1'].rotation.x=mix(rio['lengan1'].rotation.x,-1.0,angkat);
  rio['lengan1'].rotation.z=mix(rio['lengan1'].rotation.z,.34,angkat);
  rio['siku1'].rotation.x=mix(rio['siku1'].rotation.x,-1.42,angkat);
  rio.genggam(1,mix(.3,.12,angkat));
  rio.kepala.rotation.x=mix(rio.kepala.rotation.x,.12,angkat);
  rio.kepala.rotation.y=mix(rio.kepala.rotation.y,-.14,angkat);
  // bicara (17.95–25.55): kunci di tangan kanan, tangan kiri menunjuk tas
  const bR=jendela(t,T_RIO[0],T_RIO[1]);
  if(bR>0.001){
    const arahTas=kf(t,[[31.8,0],[33.0,1],[36.6,1],[38.4,0],[DUR,0]]);
    rio['lengan1'].rotation.x=mix(rio['lengan1'].rotation.x,-1.02,bR);
    rio['lengan1'].rotation.z=mix(rio['lengan1'].rotation.z,.34,bR);
    rio['siku1'].rotation.x=mix(rio['siku1'].rotation.x,-1.48,bR);
    rio['tangan1'].rotation.set(-.18,-.42,0);
    rio.genggam(1,mix(.1,.14,bR));
    rio['lengan-1'].rotation.x=mix(rio['lengan-1'].rotation.x,-.7,arahTas);
    rio['lengan-1'].rotation.z=mix(rio['lengan-1'].rotation.z,-.42,arahTas);
    rio['siku-1'].rotation.x=mix(rio['siku-1'].rotation.x,-.55,arahTas);
    rio.kepala.rotation.x+=.05*bR*Math.sin(t*3.3);
    rio.kepala.rotation.y+=.10*bR*Math.sin(t*1.9+.4);
  }
  // bingung/kaget saat melihat kunci: alis naik (lewat ekspresi), sedikit mundur
  const kaget=jendela(t,26.4,30.0);
  rio.badan.rotation.x-=.03*kaget;

  // ---------- VINA ----------
  netral(vina,t);
  // Vina berdiri di depan meja (bebas), jalan mendekat saat Rio bicara (19.6→21.2), lalu bicara 25.95–30.42
  const TEMPAT_VINA_A=[-1.62,1.30], TEMPAT_VINA_B=[-1.05,1.05];
  const kedekat=ss(32.2,34.0,t);
  vina.G.position.set(mix(TEMPAT_VINA_A[0],TEMPAT_VINA_B[0],kedekat),0,mix(TEMPAT_VINA_A[1],TEMPAT_VINA_B[1],kedekat));
  vina.G.rotation.y=kf(t,[[0,2.15],[32.1,2.15],[32.8,1.98],[34.2,1.98],[35.0,1.62],[38.2,1.7],[39.4,.62],[DUR,.62]]);
  const wJalan=jendela(t,32.3,34.0);
  langkah(vina,wJalan,(t-32.3)/.85,t);
  // lihat kunci / lihat Rio
  const lihatK=kf(t,[[0,.3],[21.5,.55],[26.2,1],[29.8,1],[31.4,.55],[39.2,.8],[DUR,.8]]);
  vina.kepala.rotation.x+=.16*lihatK;
  vina.kepala.rotation.y+=-.2*lihatK+.05*Math.sin(t*.8);
  // tangan: menunjuk kunci saat bicara (25.95+), sebelumnya tepuk kecil senang saat kunci muncul (11.2–13.4)
  const senang=jendela(t,26.6,29.6);
  vina['lengan-1'].rotation.x=mix(vina['lengan-1'].rotation.x,-.9,senang);
  vina['siku-1'].rotation.x=mix(vina['siku-1'].rotation.x,-1.25,senang);
  vina.genggam(-1,mix(.3,.1,senang));
  const bV=jendela(t,T_VINA[0],T_VINA[1]);
  if(bV>0.001){
    vina['lengan1'].rotation.x=mix(vina['lengan1'].rotation.x,-.95,bV);
    vina['lengan1'].rotation.z=mix(vina['lengan1'].rotation.z,.30,bV);
    vina['siku1'].rotation.x=mix(vina['siku1'].rotation.x,-1.3,bV);
    vina.genggam(1,.12);
    vina.kepala.rotation.x+=.04*bV*Math.sin(t*3.2);
  }

  // ---------- WAJAH: hanya yang bicara yang mulutnya bergerak ----------
  const mr=omong(t,T_RIO[0],T_RIO[1]);
  const heran=jendela(t,26.2,30.0);
  const baseRio=(bR>0.001?{senyum:1.25,lebar:1.05,gy:.15,gx:.2,pipi:.17}:{senyum:mix(1.22,.72,heran),lebar:mix(1.0,.94,heran),gy:mix(.1,.0,heran),gx:mix(.1,.28,heran),pipi:.16,alis:.022*heran});
  wajahCached(rio,{...baseRio,buka:mr*.85,tutup:kedip(t,[2.1,5.5,9.2,13.4,17.0,20.6,24.0,28.4,32.2,35.6,38.4,41.4,43.9])});
  const mv=omong(t,T_VINA[0],T_VINA[1]);
  wajahCached(vina,{senyum:mix(1.2,1.42,senang),lebar:1.02,gy:.1,gx:-.15,pipi:.24,alis:.012,buka:mv*.85,tutup:kedip(t,[1.6,4.4,8.1,12.2,15.6,19.4,22.7,25.1,28.2,31.8,35.2,38.6,41.6,44.2])});

  // ---------- KUNCI ----------
  // posisi tas: di lantai sebelah kanan Rio; kunci muncul dari dalam tas saat Rio membukanya
  const TAS=[-.18,.26,.70]; // x,y,z tas (di lantai, depan Rio)
  rio.G.updateMatrixWorld(true);
  const pT=new THREE.Vector3();rio['tangan1'].getWorldPosition(pT);
  const diTangan=ss(26.15,27.05,t);
  kunci.position.set(mix(TAS[0],pT.x+.02,diTangan),mix(TAS[1],pT.y-.04,diTangan),mix(TAS[2],pT.z+.14,diTangan));
  kunci.rotation.set(.22,.55+ (1-diTangan)*t*1.6,-.28);
  // kilau kunci berkedip
  if(kunci.userData.kilap)kunci.userData.kilap.scale.setScalar(1+.45*Math.sin(t*7));
  kamera(cam,t);
}

let __dbg=false;
function Isi({frame}){
  const {gl,scene,camera}=useThree();
  useMemo(()=>{gl.toneMapping=THREE.NeutralToneMapping;gl.toneMappingExposure=1.0;
    gl.shadowMap.enabled=false;gl.shadowMap.type=THREE.BasicShadowMap;
    bangun(scene,camera,gl);},[]);
  atur(scene,camera,frame/30);
  if(frame===31){let n=0,tr=0,tr2=0;scene.traverse(o=>{if(o.isMesh){n++;const g=o.geometry;const t=(g.index?g.index.count:g.attributes.position.count)/3;tr+=t;if(o.frustumCulled)tr2+=t;}});const info=gl.info;console.warn('FASTDBG meshes',n,'tris',Math.round(tr),'culledTris',Math.round(tr2),'calls',info.render.calls,'trisRend',info.render.triangles);}
  return null;
}
const Kelas=()=>{const f=useCurrentFrame();return <AbsoluteFill>
  <div style={{width:648,height:1152,transform:'scale(1.66667)',transformOrigin:'0 0'}}><ThreeCanvas width={648} height={1152} shadows={false} gl={{antialias:false,preserveDrawingBuffer:true}}><Isi frame={f}/></ThreeCanvas></div>
  <Judul t={f/30} l1="KUNCI KEDUA" l2="EPISODE 2" sub="SMA Harapan Bangsa"/>
  <NamaChip t={f/30} items={[{t0:T_RIO[0],t1:T_RIO[1],txt:'RIO',c:'#2b6f8f'},{t0:T_VINA[0],t1:T_VINA[1],txt:'VINA',c:'#c84a7a'}]}/>
</AbsoluteFill>;};
registerRoot(()=><Composition id="Kelas2Anim" component={Kelas} durationInFrames={Math.round(DUR*30)} fps={30} width={1080} height={1920}/>);
