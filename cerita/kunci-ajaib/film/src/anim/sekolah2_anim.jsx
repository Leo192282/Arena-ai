// ADEGAN HALAMAN SEKOLAH — animasi 3D: Rio & Vina lari (jalanHidup), kunci memanas, angin+daun, kamera tracking
import React,{useMemo} from 'react';
import {registerRoot,Composition,AbsoluteFill,staticFile,delayRender,continueRender,useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {THREE,M,mesh,blok,mix,cl} from '../gen/util.js';
import {duniaSekolah} from '../gen/dunia_sekolah.js';
import {mergeAnak,mergeTokoh} from '../gen/merge.js';
import {jalanHidup} from '../gen/manusia.js';
import {CEWEK,COWOK,tokoh} from '../gen/tokoh.jsx';
import {busana,adeganDari} from '../gen/busana.js';
import {buatKunci} from '../gen/tambahan.js';
import {ss,kf,kf3,jendela,omong,kedip,ransel,netral,wajahCached} from './pose.js';
import {NamaChip} from './overlay.jsx';

const h=delayRender('font');
new FontFace('F',`url(${staticFile('f.woff2')})`,{weight:'700'}).load().then(f=>{document.fonts.add(f);continueRender(h)});

const DUR=19.02; // detik ep2: S4 narasi 18.62 dtk + jeda (bel istirahat → lari ke gudang)

function bangun(S,cam){
  S.background=new THREE.Color('#aed6f4');S.fog=new THREE.Fog('#d9e6ee',22,78);
  S.add(new THREE.HemisphereLight('#bcd2ff','#b59a84',1.05));
  const d=new THREE.DirectionalLight('#ffdfae',2.6);d.position.set(-5.6,5.4,3.0);S.add(d);
  const f=new THREE.DirectionalLight('#dce8ff',.35);f.position.set(3,2,6);S.add(f);
  duniaSekolah(S);
  const nM=mergeAnak(S);console.warn('MERGE env removed',nM);
  const rio=tokoh(busana(COWOK[0],adeganDari('sekolah'),{hari:'senin',jenjang:'sma'}));
  const vina=tokoh(busana(CEWEK[0],adeganDari('sekolah'),{hari:'senin',jenjang:'sma'}));
  ransel(rio,'#2b6f8f');ransel(vina,'#e0659a',false);
  try{mergeTokoh(rio);mergeTokoh(vina);}catch(e){}
  S.add(rio.G);S.add(vina.G);
  // daun kecil beterbangan jauh di belakang (deterministik) — tidak menutupi karakter
  const warna=['#d9912f','#8fae3c','#c8622c','#e3b83e'],daun=[];
  for(let i=0;i<30;i++){const g=mesh(new THREE.PlaneGeometry(.085,.05),M(warna[i%4],{roughness:.85,side:THREE.DoubleSide}),S);
    g.rotation.x=-Math.PI/2;daun.push({g,fase:i*1.7,kecepatan:.55+(i%5)*.11,x0:-4.2+(i*37%12)*.72,y0:.5+(i*13%7)*.12,z0:2.2-(i*29%9)*.42});}
  // kunci
  const kunci=buatKunci();kunci.scale.setScalar(1.6);S.add(kunci);
  const kunciM=[];
  kunci.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.emissive=new THREE.Color('#ff5a00');o.material.emissiveIntensity=0;kunciM.push(o.material);}});
  const lampu=new THREE.PointLight('#ff7a1a',0,3.2);S.add(lampu);
  S.userData={rio,vina,kunci,lampu,daun,kunciM};
  cam.fov=38;cam.updateProjectionMatrix();
}

// lintasan: lari mendekat (0→4.7, z 2.1→-0.9), berhenti (4.7→9.35), lalu berbalik lari menjauh (9.35→DUR, z→-6.2)
const posisi=t=>{
  const z = t<9.3 ? kf(t,[[0,2.1],[4.55,-.9]]) : kf(t,[[9.3,-.9],[DUR,-4.7]]);
  const xR=-.5+.16*Math.sin(t*.8)+ (t<9.3?0:kf(t,[[9.3,0],[DUR,3.1]]));
  return {xR, zR:z, xV:xR-.62, zV:z+.48};
};

function kamera(cam,t,xR,zR,xV,zV){
  // kamera selalu di DEPAN mereka (z lebih besar), gedung sekolah jadi latar belakang
  const mx=(xR+xV)/2, mz=(zR+zV)/2;
  let p,l,fov=42;
  if(t<4.72){            // seg1: mereka berlari mendekat → kamera mundur pelan (tracking)
    const k=ss(0,4.72,t);
    p=[mx+.85-.25*k, 1.58-.1*k, zR+4.75+.5*k];
    l=[mx-.05,1.14,mz+.25];fov=42;
  } else if(t<9.4){      // seg2: berhenti, kunci menyala → dorong pelan ke arah kunci
    const k=ss(4.75,9.4,t);
    p=[xR+1.25-.25*k, 1.44-.04*k, zR+3.9-.55*k];
    l=[xR+.1,1.26,zR+.05];fov=36;
  } else {               // seg3: berbalik & lari ke kantin → kamera di depan mereka, ikut mundur
    const k=ss(9.4,DUR,t);
    p=[mx+1.75-.25*k, 1.62+.24*k, zR+4.4];
    l=[mx-.05,1.16+.06*k,mz+.15];fov=43;
  }
  cam.position.set(p[0],p[1],p[2]);cam.lookAt(l[0],l[1],l[2]);
  cam.fov=fov;cam.updateProjectionMatrix();
}

function atur(S,cam,t){
  const {rio,vina,kunci,lampu,daun,kunciM}=S.userData;
  const {xR,zR,xV,zV}=posisi(t);
  const jarak = t<9.3 ? kf(t,[[0,0],[4.55,3.0]]) : kf(t,[[9.3,3.0],[DUR,8.0]]); // total jarak tempuh (m)
  const jalan=1-ss(4.3,4.6,t)+ss(9.25,9.5,t); // 1 = lari, 0 = berhenti
  // hadap: 0 = menghadap kamera (+z, saat berlari mendekat) → PI = membelakangi kamera (saat berlari menjauh)
  const hadap = kf(t,[[0,0],[9.2,0],[9.8,2.45],[DUR,2.45]]);
  rio.G.position.set(xR,0,zR);rio.G.rotation.y=hadap+.06*Math.sin(t*.7);
  vina.G.position.set(xV,0,zV);vina.G.rotation.y=hadap+.05*Math.sin(t*.7+.8);
  // siklus langkah sebanding jarak tempuh (tidak sliding): L per siklus
  const sikR=jarak/.54+0.02, sikV=jarak/.50+0.31;
  if(jalan>.02){
    jalanHidup(rio,sikR,.86,t,{ayun:1.15,condong:.085+.03*jalan,goyang:1.05,fase:.2,gerak:1},.54);
    jalanHidup(vina,sikV,.63,t,{ayun:.95,condong:.06,goyang:1.1,fase:.7,gerak:1},.50);
    if(jalan<.999){blendJalanRingan(rio,jalan);blendJalanRingan(vina,jalan);}
  } else { netral(rio,t);netral(vina,t);
    rio.badan.rotation.x+=.035+.014*Math.sin(t*2.2); // ngos-ngosan
    vina.badan.rotation.x+=.028+.012*Math.sin(t*2.4+1);
  }
  // --- Rio mengangkat kunci & melihatnya saat berhenti (4.7–9.4)
  const lihatK=jendela(t,4.62,9.45);
  rio['lengan1'].rotation.x=mix(rio['lengan1'].rotation.x,-1.02,lihatK);
  rio['lengan1'].rotation.z=mix(rio['lengan1'].rotation.z,.46,lihatK);
  rio['siku1'].rotation.x=mix(rio['siku1'].rotation.x,-1.22,lihatK);
  rio['tangan1'].rotation.x=mix(rio['tangan1'].rotation.x,-.15,lihatK);
  rio.genggam(1,mix(.45,.08,lihatK));
  rio.kepala.rotation.x=mix(rio.kepala.rotation.x,.17,lihatK);
  rio.kepala.rotation.y=mix(rio.kepala.rotation.y,-.16,lihatK);
  // Vina: melangkah sedikit mendekat saat Rio berhenti, menunjuk kunci
  vina['lengan1'].rotation.x=mix(vina['lengan1'].rotation.x,-.62,lihatK*.9);
  vina['lengan1'].rotation.z=mix(vina['lengan1'].rotation.z,.26,lihatK);
  vina['siku1'].rotation.x=mix(vina['siku1'].rotation.x,-1.05,lihatK*.9);
  vina.genggam(1,mix(.4,.06,lihatK));
  vina.kepala.rotation.x=mix(vina.kepala.rotation.x,.15,lihatK);
  vina.kepala.rotation.y=mix(vina.kepala.rotation.y,.22,lihatK);
  // --- setelah 9.4: Rio lari sambil menunjuk arah kantin (ke depan = -z)
  const tunjuk=jendela(t,9.45,13.7);
  rio['lengan-1'].rotation.x=mix(rio['lengan-1'].rotation.x,-1.25,tunjuk);
  rio['siku-1'].rotation.x=mix(rio['siku-1'].rotation.x,-.12,tunjuk);
  rio.genggam(-1,mix(.3,.05,tunjuk));
  vina['lengan-1'].rotation.x=mix(vina['lengan-1'].rotation.x,-1.05,tunjuk*.85);
  vina['siku-1'].rotation.x=mix(vina['siku-1'].rotation.x,-.18,tunjuk*.85);

  // --- wajah: ceria; tidak ada yang bicara (VO narator) → mulut tertutup
  wajahCached(rio,{senyum:1.28,lebar:1.05,buka:lihatK*.12,bulat:lihatK>.25,gy:.16,gx:.22,pipi:.18,tutup:kedip(t,[1.2,3.9,6.1,8.0,10.4,12.6])});
  wajahCached(vina,{senyum:1.36,lebar:1.05,buka:lihatK*.18,gy:.16,gx:.2,pipi:.26,tutup:kedip(t,[.9,3.2,5.4,7.6,10.0,11.9,13.4])});

  // --- KUNCI: di tangan kanan Rio; memanas 4.85→9.3 lalu menunjuk arah
  rio.G.updateMatrixWorld(true);
  const p=new THREE.Vector3();rio['tangan1'].getWorldPosition(p);
  kunci.position.set(p.x+.03,p.y-.02,p.z+.14);
  kunci.rotation.set(.2,.6+.4*Math.sin(t*3),-.2);
  const panas=jendela(t,4.85,9.3);
  const kedipPanas=.55+.45*Math.abs(Math.sin(t*7.5));
  for(const m of kunciM)m.emissiveIntensity=panas*2.2*kedipPanas;
  lampu.position.set(kunci.position.x,kunci.position.y,kunci.position.z+.1);
  lampu.intensity=panas*(.6+.22*Math.sin(t*9));
  const arah=jendela(t,9.4,13.8);
  if(arah>.01){kunci.rotation.x=mix(kunci.rotation.x,1.3,arah);kunci.rotation.z=mix(kunci.rotation.z,0,arah);}

  // --- daun terbang ditiup angin (kencang saat 4.9–9.3)
  const hembus=.35+.85*jendela(t,4.8,9.5);
  for(const d of daun){
    const u=(t*d.kecepatan*hembus+d.fase*3.1)%10;
    d.g.position.set(d.x0+u*.9-.2, d.y0+.10*Math.sin(t*3.1+d.fase), 1.6+d.z0*.35+.25*Math.sin(t*1.3+d.fase));
    d.g.rotation.set(-Math.PI/2+.5*Math.sin(t*2.4+d.fase),.5*Math.sin(t*1.9+d.fase),t*3+d.fase);
    d.g.visible=u<9.2;
  }
  kamera(cam,t,xR,zR,xV,zV);
}
// blend ringan pose jalan→netral (tanpa import berat)
function blendJalanRingan(c,w){
  if(w>=.999)return;
  const D={'kaki-1':[0,0,-.01],'kaki1':[0,0,.01],'lengan-1':[.04,0,-.14],'lengan1':[.04,0,.14],'siku-1':[-.2,0,0],'siku1':[-.2,0,0],'tangan-1':[0,0,0],'tangan1':[0,0,0]};
  for(const k in D){const r=c[k].rotation;if(k.startsWith('kaki')){r.x=mix(0,r.x,w);r.z=mix(D[k][2],r.z,w);}else{for(let i=0;i<3;i++){}r.x=mix(D[k][0],r.x,w);r.z=mix(D[k][2],r.z,w);}}
  c.badan.position.y=mix(.72,c.badan.position.y,w);
}

function Isi({frame}){
  const {gl,scene,camera}=useThree();
  useMemo(()=>{gl.toneMapping=THREE.NeutralToneMapping;gl.toneMappingExposure=1.0;gl.shadowMap.enabled=false;bangun(scene,camera);},[]);
  atur(scene,camera,frame/30);
  return null;
}
const Sekolah=()=>{const f=useCurrentFrame();return <AbsoluteFill>
  <div style={{width:648,height:1152,transform:'scale(1.66667)',transformOrigin:'0 0'}}>
    <ThreeCanvas width={648} height={1152} shadows={false} gl={{antialias:false,preserveDrawingBuffer:true}}><Isi frame={f}/></ThreeCanvas>
  </div>
  <NamaChip t={f/30} items={[]}/>
</AbsoluteFill>;};
registerRoot(()=><Composition id="Sekolah2Anim" component={Sekolah} durationInFrames={Math.round(DUR*30)} fps={30} width={1080} height={1920}/>);
