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
const DUR=31.2; // detik (intro + narasi1 + Rio + Vina)
const T_RIO=[20.97,27.50], T_VINA=[27.90,30.76];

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
  cam.fov=40;cam.updateProjectionMatrix();
}

// kamera: potongan adegan (cut) → keyframe pos & look (kf3)
const KAM=[
  // [t0, t1, keys: [t,[x,y,z]], lookKeys]
  {a:0,   b:13.3, p:[[0,[1.5,2.6,7.6]],[4.5,[.9,2.1,6.0]],[9.5,[.2,1.85,4.9]],[13.3,[-.35,1.7,4.4]]],
                  l:[[0,[-.1,1.15,-.6]],[4.5,[-.35,1.2,-.2]],[9.5,[-.55,1.1,.3]],[13.3,[-.55,1.2,.4]]]},
  {a:13.4, b:20.85, p:[[13.4,[1.45,1.05,4.35]],[16.2,[1.05,.92,3.85]],[20.85,[.55,1.55,4.0]]],
                  l:[[13.4,[-.35,.55,.95]],[16.2,[-.42,.5,.95]],[20.85,[-.30,1.25,.55]]]},
  {a:20.95,b:DUR,  p:[[20.95,[.35,1.68,4.4]],[26.2,[.02,1.62,4.2]],[DUR,[-.22,1.58,4.0]]],
                  l:[[20.95,[-.55,1.3,.4]],[26.2,[-.66,1.3,.36]],[DUR,[-.78,1.32,.3]]]},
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
  // timeline: idle(0-4.6) → bungkuk(4.6-6.6) → tahan(6.6-13.3) → ambil kunci(13.4-17.2) → berdiri(17.2-20.6) → bicara(20.97-27.5) → dengar(27.9-end)
  netral(rio,t);
  const kC=ss(4.5,6.7,t)*(1-ss(17.1,20.4,t)); // derajat bungkuk
  const reach=ss(5.6,7.2,t)*(1-ss(17.01,17.25,t));
  rio.G.position.set(kf(t,[[0,-.62],[4.5,-.62],[6.7,-.66],[17,-.66],[20.6,-.62],[DUR,-.62]]),0,kf(t,[[0,.62],[4.5,.62],[6.7,.78],[17,.78],[20.6,.62],[DUR,.62]]));
  rio.G.rotation.y=kf(t,[[0,.1],[20.9,.12],[25.0,.1],[27.2,-.42],[DUR,-.42]]); // menoleh ke Vina
  if(kC>0.001)bungkuk(rio,kC,t,reach);
  // lengan saat bicara: kanan mengangkat kunci, kiri menunjuk Vina di akhir
  const bR=jendela(t,20.97,27.5);
  if(bR>0.001){
    const arahV=kf(t,[[24.6,0],[26.2,1],[27.5,1],[DUR,0]]);
    rio['lengan1'].rotation.x=mix(rio['lengan1'].rotation.x,-1.02,bR);
    rio['lengan1'].rotation.z=mix(rio['lengan1'].rotation.z,.34,bR);
    rio['siku1'].rotation.x=mix(rio['siku1'].rotation.x,-1.52,bR);
    rio['tangan1'].rotation.set(-.18,-.42,0);
    rio.genggam(1,.1+ .12*bR);
    // lengan kiri: menunjuk ke Vina (ke kiri) ketika bilang "Vina, sini lihat dong!"
    rio['lengan-1'].rotation.x=mix(rio['lengan-1'].rotation.x,-.85,arahV);
    rio['lengan-1'].rotation.z=mix(rio['lengan-1'].rotation.z,-.5,arahV);
    rio['siku-1'].rotation.x=mix(rio['siku-1'].rotation.x,-.5,arahV);
    // kepala: angguk-angguk kecil saat bicara
    rio.kepala.rotation.x+=.05*bR*Math.sin(t*3.4);
    rio.kepala.rotation.y+=.10*bR*Math.sin(t*1.9+.4) - .02*arahV;
  }
  // dengar Vina: senyum, kepala miring sedikit ke Vina
  const dengar=jendela(t,27.6,DUR);
  if(dengar>0.001){rio.kepala.rotation.y+=.24*dengar;rio.kepala.rotation.x+=.03*dengar;}

  // ---------- VINA ----------
  netral(vina,t);
  const kedekat=ss(25.55,27.45,t); // jalan mendekat 2 langkah
  vina.G.position.set(mix(TEMPAT_VINA_A[0],TEMPAT_VINA_B[0],kedekat),0,mix(TEMPAT_VINA_A[1],TEMPAT_VINA_B[1],kedekat));
  // hadap Rio saat diam → hadap arah jalan (1.98) → menghadap kamera saat bicara (0.62)
  vina.G.rotation.y=kf(t,[[0,2.15],[25.3,2.15],[25.85,1.98],[27.3,1.98],[27.95,.62],[DUR,.62]]);
  // jalan: 2 langkah pendek
  const wJalan=jendela(t,25.6,27.4);
  const fase=(t-25.6)/.88; // 2 siklus langkah dalam 1.8 dtk
  langkah(vina,wJalan,fase,t);
  // lihat Rio / lihat kunci
  const lihatK=kf(t,[[0,0],[4.8,0],[6.6,1],[13.3,1],[20.9,.2],[25.5,.4],[27.9,.9],[DUR,.9]]);
  vina.kepala.rotation.x+=.16*lihatK+.04*jendela(t,27.9,30.76)*Math.sin(t*3.2);
  vina.kepala.rotation.y+=-.22*lihatK+.05*Math.sin(t*.8);
  // tangan: saat bicara, menunjuk ke kunci / tepuk kecil
  const bV=jendela(t,27.90,30.76);
  if(bV>0.001){
    vina['lengan1'].rotation.x=mix(vina['lengan1'].rotation.x,-.95,bV);
    vina['lengan1'].rotation.z=mix(vina['lengan1'].rotation.z,.30,bV);
    vina['siku1'].rotation.x=mix(vina['siku1'].rotation.x,-1.3,bV);
    vina.genggam(1,.12);
  }

  // ---------- WAJAH: hanya yang bicara yang mulutnya bergerak ----------
  const mr=omong(t,T_RIO[0],T_RIO[1]);
  const baseRio=(bR>0.001?{senyum:1.25,lebar:1.05,gy:.15,gx:.2,pipi:.17}:{senyum:1.22,lebar:1.0,gy:.1,gx:.1,pipi:.16});
  wajahCached(rio,{...baseRio,buka:mr*.85,tutup:kedip(t,[2.1,5.5,9.2,13.8,17.4,20.3,23.6,26.4,29.8,31.0])});
  const mv=omong(t,T_VINA[0],T_VINA[1]);
  wajahCached(vina,{senyum:1.3,lebar:1.02,gy:.1,gx:-.15,pipi:.24,alis:.012,buka:mv*.85,tutup:kedip(t,[1.6,4.4,8.1,12.2,15.6,19.4,22.7,25.1,27.5,29.6,30.9])});

  // ---------- KUNCI ----------
  const diTangan=ss(17.05,17.3,t);
  if(diTangan<=0){kunci.position.set(-.42,.06,1.06);kunci.rotation.set(0,t*1.6,0);}
  else{
    rio.G.updateMatrixWorld(true);
    const p=new THREE.Vector3();rio['tangan1'].getWorldPosition(p);
    kunci.position.set(mix(-.42,p.x+.02,diTangan),mix(.06,p.y-.04,diTangan),mix(1.06,p.z+.12,diTangan));
    kunci.rotation.set(.22,.55,-.28);
  }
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
  <Judul t={f/30} l1="KUNCI AJAIB" l2="KANTIN"/>
  <NamaChip t={f/30} items={[{t0:20.97,t1:27.50,txt:'RIO',c:'#2b6f8f'},{t0:27.90,t1:30.76,txt:'VINA',c:'#c84a7a'}]}/>
</AbsoluteFill>;};
registerRoot(()=><Composition id="KelasAnim" component={Kelas} durationInFrames={Math.round(DUR*30)} fps={30} width={1080} height={1920}/>);
