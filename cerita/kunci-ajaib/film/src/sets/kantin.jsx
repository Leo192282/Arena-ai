// SET KANTIN — varian: 0=lemari rahasia terkunci (Bu Kantin menunjuk), 1=lemari terbuka penuh es cokelat (semua senang), 2=Bu Kantin bicara (medium), 3=Rio & Vina kaget senang lihat isi lemari
import React,{useMemo} from 'react';
import {registerRoot,Composition,AbsoluteFill,staticFile,delayRender,continueRender,useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {THREE,M,mesh,tex,blok,rnd,reseed,mix,cl} from '../gen/util.js';
import {bayanganWajah} from '../gen/sinar.jsx';
import {CEWEK,COWOK,tokoh} from '../gen/tokoh.jsx';
import {busana,adeganDari} from '../gen/busana.js';
import {buatKunci} from '../gen/tambahan.js';

const h=delayRender('font');
new FontFace('F',`url(${staticFile('f.woff2')})`,{weight:'700'}).load().then(f=>{document.fonts.add(f);continueRender(h)});

const kotakW=(S,w,hh,d,c,x,y,z,r=.012)=>blok(S,w,hh,d,r,typeof c==='string'?M(c,{roughness:.75}):c,x,y,z);
const bidang=(S,w,hh,t,x,y,z)=>mesh(new THREE.PlaneGeometry(w,hh),M('#fff',{map:t,roughness:.8}),S,x,y,z);

function ruangKantin(S){
  reseed(12);
  // lantai keramik krem
  const lantai=tex(512,512,(x,w,hh)=>{x.fillStyle='#d9c9a8';x.fillRect(0,0,w,hh);for(let i=0;i<4;i++)for(let j=0;j<4;j++){const v=210+rnd()*14;x.fillStyle=`rgb(${v},${v-14},${v-44})`;x.fillRect(i*128+3,j*128+3,122,122);}for(let i=0;i<1200;i++){x.fillStyle=`rgba(110,90,60,${rnd()*.12})`;x.fillRect(rnd()*w,rnd()*hh,2,2);}},6,6);
  const l=bidang(S,14,12,lantai,0,0,0);l.rotation.x=-Math.PI/2;
  // dinding belakang krem + wainscot hijau
  const Z=-3.2;
  kotakW(S,14,4.6,.12,'#f3ead6',0,2.3,Z-.06);
  kotakW(S,14,1.0,.05,'#2f7a64',0,.5,Z+.01);
  kotakW(S,14,.08,.08,'#f6efe0',0,1.02,Z+.03);
  // papan menu di dinding
  const menu=tex(1024,420,(x,w,hh)=>{x.fillStyle='#1f4f3f';x.fillRect(0,0,w,hh);x.strokeStyle='#f4e3a1';x.lineWidth=10;x.strokeRect(12,12,w-24,hh-24);
    x.fillStyle='#fff7df';x.font='bold 64px F, sans-serif';x.textAlign='center';x.fillText('KANTIN BU SARI',w/2,92);
    x.font='bold 46px F, sans-serif';x.textAlign='left';x.fillText('Es Cokelat ...',70,190);x.fillText('Bakso ........',70,262);x.fillText('Roti .........',70,334);
    x.textAlign='right';x.fillText('3000',w-70,190);x.fillText('8000',w-70,262);x.fillText('4000',w-70,334);});
  kotakW(S,3.2,1.36,.07,'#8a5a32',.1,2.8,Z+.05);bidang(S,3.04,1.26,menu,.1,2.8,Z+.1);
  // rak kaca berisi jajanan (kiri)
  kotakW(S,2.6,.12,.7,'#b9773f',-3.3,1.05,-2.6);kotakW(S,2.5,.06,.62,'#c98a4e',-3.3,1.45,-2.6);kotakW(S,2.5,.06,.62,'#c98a4e',-3.3,1.85,-2.6);
  for(let i=0;i<8;i++){const c=['#e5533f','#f0b23a','#4c8f5a','#3f78b5','#d96aa8'][i%5];mesh(new THREE.CylinderGeometry(.09,.09,.22,12),M(c,{roughness:.4}),S,-4.4+i*.3+(i%2)*.1,1.22+(i%3)*.38,-2.6);}
  for(const x of[-4.5,-2.1])kotakW(S,.08,1.9,.08,'#8a5a32',x,.95,-2.3);
  // etalase/minuman di kanan
  kotakW(S,1.6,1.9,.6,'#d8e6ee',3.9,1.0,-2.5,.04);
  for(let i=0;i<10;i++){mesh(new THREE.CylinderGeometry(.07,.07,.26,10),M(['#e5533f','#f0b23a','#4c8f5a','#3f78b5'][i%4],{roughness:.35}),S,3.3+(i%5)*.28,1.55+Math.floor(i/5)*.42,-2.22);}
  // meja panjang + bangku (kanan depan)
  for(const z of[.4,1.9]){kotakW(S,3.2,.08,.8,'#c98a4e',2.6,.75,z,.02);for(const x of[1.2,4.0])for(const dz of[-.32,.32])kotakW(S,.08,.72,.08,'#8a5a32',x,.36,z+dz);}
  // lampu gantung
  for(const [x,z] of [[-1.8,-1.2],[.4,-1.4],[2.6,-1.2]]){kotakW(S,.02,.9,.02,'#3a3a3a',x,3.96,z,.004);mesh(new THREE.ConeGeometry(.28,.24,20,1,true),M('#2f7a64',{side:THREE.DoubleSide,roughness:.5}),S,x,3.44,z);mesh(new THREE.SphereGeometry(.08,14,10),M('#ffe9a8',{emissive:'#ffd05a',emissiveIntensity:1.2}),S,x,3.38,z);}
  // konter Bu Kantin (kiri belakang)
  kotakW(S,2.4,.95,.7,'#2f7a64',-3.1,.5,-1.35);kotakW(S,2.5,.07,.8,'#c98a4e',-3.1,1.0,-1.35,.02);
  for(let i=0;i<5;i++)mesh(new THREE.CylinderGeometry(.1,.1,.3,12),M(['#e5533f','#f0b23a','#4c8f5a'][i%3],{roughness:.35}),S,-3.9+i*.4,1.2,-1.4);
  // LEMARI RAHASIA (kanan belakang, di belakang meja Bu Kantin) — pintu bisa terbuka
  lemari(S,1.35,-2.55);
}

// lemari: kabinet tinggi dengan dua pintu; bila terbuka, tampak rak berisi es cokelat
function lemari(S,x,z){
  const kayu='#6b4a2c',kayuTua='#553a22',engsel='#c9a24e',rakW='#c98a4e';
  const W=1.5,H=2.5,D=.62;
  // rangka: belakang, samping, atas, bawah, sekat tengah
  kotakW(S,W,H,.06,kayuTua,x,H/2,z-D/2+.03,.02);
  for(const dx of[-W/2+.03,W/2-.03])kotakW(S,.06,H,D,kayuTua,x+dx,H/2,z,.02);
  kotakW(S,W+.08,.08,D+.1,kayu,x,H+.02,z,.02);
  kotakW(S,W,.08,D,kayuTua,x,.05,z,.02);
  kotakW(S,.04,H-.2,D-.12,kayuTua,x,H/2,z,.01);
  // kaki
  for(const dx of[-.64,.64])for(const dz of[-.22,.22])kotakW(S,.1,.14,.1,kayuTua,x+dx,-.04,z+dz);
  // rak-rak + es cokelat di dalam (kanan sekat)
  for(const y of [.42,.92,1.42,1.92]){kotakW(S,.62,.045,D-.14,rakW,x+.35,y,z,.008);
    for(let i=0;i<3;i++){const cx=x+.17+i*.19;
      mesh(new THREE.CylinderGeometry(.062,.052,.17,16),M('#f5f0e4',{roughness:.25}),S,cx,y+.135,z+.06);
      mesh(new THREE.CylinderGeometry(.064,.06,.032,16),M('#8a5a2a',{roughness:.3}),S,cx,y+.238,z+.06);
      mesh(new THREE.CylinderGeometry(.05,.034,.055,16),M('#c0392b',{roughness:.4}),S,cx,y+.275,z+.06);
      kotakW(S,.012,.24,.012,'#e5533f',cx,y+.19,z+.06,.004);}
  }
  // pintu kiri (TERTUTUP statis) + label
  kotakW(S,.7,2.24,.06,kayu,x-.37,1.3,z+D/2+.02,.015);
  kotakW(S,.5,1.9,.02,M(kayuTua,{roughness:.6}),x-.37,1.32,z+D/2+.055,.01);
  const label=tex(256,96,(c,w,hh)=>{c.fillStyle='#f2e3b8';c.fillRect(0,0,w,hh);c.strokeStyle='#6b4a2c';c.lineWidth=6;c.strokeRect(4,4,w-8,hh-8);c.fillStyle='#3a2a1a';c.font='bold 44px F, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('RAHASIA',w/2,hh/2+2);});
  mesh(new THREE.PlaneGeometry(.42,.16),M('#fff',{map:label,roughness:.7}),S,x-.37,2.06,z+D/2+.075);
  // pintu kanan: group berengsel di sisi kiri daun pintu (dekat sekat)
  const pintu=new THREE.Group();pintu.position.set(x+.04,1.3,z+D/2+.02);S.add(pintu);
  blok(pintu,.7,2.24,.06,.015,M(kayu,{roughness:.6}),.35,0,0);
  blok(pintu,.5,1.9,.02,.01,M(kayuTua,{roughness:.6}),.35,0,.03);
  mesh(new THREE.SphereGeometry(.045,14,10),M(engsel,{metalness:.85,roughness:.28}),pintu,.62,0,.06);
  S.userData.pintu=pintu;
}
function bukaPintu(S,sudut){const p=S.userData.pintu;if(p)p.rotation.y=-sudut;}

function pangku(c,o){const r=c.G.getObjectByName('rok');if(!r)return;r.visible=false;const m=M(o.rok||'#8c9098',{roughness:.9});blok(c.G,.5,.21,.42,.09,m,0,.72,.14);blok(c.G,.52,.5,.25,.09,m,0,.49,.34);}

function bangun(S,cam,gl,varian){
  const pm=new THREE.PMREMGenerator(gl);S.environment=pm.fromScene(new RoomEnvironment(),.04).texture;S.environmentIntensity=.3;
  S.background=new THREE.Color('#e8dcc0');
  S.add(new THREE.HemisphereLight('#fff0d8','#c9b090',1.05));
  const d=new THREE.DirectionalLight('#ffe6b8',2.4);d.position.set(-2.2,4.4,3.6);d.castShadow=true;d.shadow.mapSize.set(1024,1024);
  Object.assign(d.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.5,far:26});d.shadow.bias=-.0002;d.shadow.normalBias=.02;S.add(d);
  const f=new THREE.DirectionalLight('#eef3ff',.5);f.position.set(3,2,5);S.add(f);
  ruangKantin(S);

  // Bu Kantin — busana peran 'penjual' (celemek KANTIN)
  const oBu=busana({...CEWEK[5],peran:'penjual'},'sekolah',{hari:'senin',jenjang:'sma'});
  const bu=tokoh(oBu);
  // Rio & Vina (seragam Senin, ransel sudah dilepas)
  const rio=tokoh(busana(COWOK[0],adeganDari('sekolah'),{hari:'senin',jenjang:'sma'}));
  const vina=tokoh(busana(CEWEK[0],adeganDari('sekolah'),{hari:'senin',jenjang:'sma'}));

  if(varian===0){ // lemari tertutup, Bu Kantin menunjuk lemari, Rio & Vina berdiri di depan
    bu.G.position.set(.45,0,-1.05);bu.G.rotation.y=-.6;bu.kepala.rotation.set(.03,-.2,0);
    bu['lengan1'].rotation.set(-.95,.25,.5);bu['siku1'].rotation.x=-.35;bu['tangan1'].rotation.set(-.2,0,0);bu.genggam(1,.08); // menunjuk ke kanan-belakang (lemari)
    bu['lengan-1'].rotation.set(.05,0,-.12);bu['siku-1'].rotation.x=-.22;bu.genggam(-1,.3);
    bu.wajah({senyum:1.3,buka:.25,lebar:1.0,gx:.35,pipi:.22});
    rio.G.position.set(-1.05,0,1.05);rio.G.rotation.y=.42;rio.badan.rotation.set(.03,-.05,0);rio.kepala.rotation.set(.04,-.28,0);
    rio['lengan1'].rotation.set(-.55,.3,.4);rio['siku1'].rotation.x=-.9;rio.genggam(1,.2);rio.wajah({senyum:1.15,buka:.1,gy:.1,gx:.4,pipi:.16});
    vina.G.position.set(-1.8,0,1.3);vina.G.rotation.y=.5;vina.kepala.rotation.set(.03,-.3,-.03);
    vina['lengan1'].rotation.set(-.4,.25,.3);vina['siku1'].rotation.x=-.7;vina.genggam(1,.2);vina.wajah({senyum:1.2,buka:.1,gy:.1,gx:.4,pipi:.22});
    S.add(bu.G);S.add(rio.G);S.add(vina.G);[bu,rio,vina].forEach(bayanganWajah);
    // kunci di tangan Rio kecil (dia baru lihat lemari)
    cam.fov=42;cam.position.set(-2.2,1.9,4.25);cam.lookAt(.15,1.36,-1.5);
  } else if(varian===1){ // lemari TERBUKA, semua senang melihat isi
    bukaPintu(S,2.15);
    bu.G.position.set(.1,0,-1.0);bu.G.rotation.y=.45;bu.kepala.rotation.set(.02,.12,0);
    bu['lengan-1'].rotation.set(-.5,.2,-.35);bu['siku-1'].rotation.x=-1.1;bu['lengan1'].rotation.set(-.5,-.15,.4);bu['siku1'].rotation.x=-1.05;bu.genggam(-1,.15);bu.genggam(1,.15);
    bu.wajah({senyum:1.4,buka:.45,lebar:1.05,gy:.05,gx:0,pipi:.24});
    rio.G.position.set(-1.1,0,1.1);rio.G.rotation.y=.3;rio.kepala.rotation.set(-.12,.2,0);
    rio['lengan-1'].rotation.set(-.6,.3,-.5);rio['siku-1'].rotation.x=-1.5;rio['lengan1'].rotation.set(-.55,-.2,.5);rio['siku1'].rotation.x=-1.45;rio.genggam(-1,.1);rio.genggam(1,.1);
    rio.wajah({senyum:1.5,buka:.55,lebar:1.1,bulat:true,gy:-.05,gx:.1,pipi:.2});
    vina.G.position.set(-1.85,0,1.35);vina.G.rotation.y=.34;vina.kepala.rotation.set(-.08,.25,-.02);
    vina['lengan1'].rotation.set(-.7,.3,.35);vina['siku1'].rotation.x=-1.55;vina['lengan-1'].rotation.set(-.3,0,-.3);vina['siku-1'].rotation.x=-.8;vina.genggam(1,.1);vina.genggam(-1,.2);
    vina.wajah({senyum:1.5,buka:.5,lebar:1.05,bulat:true,gy:-.05,gx:.15,pipi:.26});
    S.add(bu.G);S.add(rio.G);S.add(vina.G);[bu,rio,vina].forEach(bayanganWajah);
    cam.fov=42;cam.position.set(-2.2,1.9,4.3);cam.lookAt(.2,1.34,-1.55);
  } else if(varian===2){ // medium Bu Kantin bicara (lemari tertutup di latar)
    bu.G.position.set(.1,0,-1.3);bu.G.rotation.y=-.35;bu.G.rotation.y=-.12;bu.kepala.rotation.set(.03,-.06,0);
    bu['lengan-1'].rotation.set(-.35,.15,-.3);bu['siku-1'].rotation.x=-1.25;bu['lengan1'].rotation.set(-.4,-.1,.35);bu['siku1'].rotation.x=-1.3;bu.genggam(-1,.12);bu.genggam(1,.12);
    bu.wajah({senyum:1.45,buka:.8,lebar:1.05,gy:.05,pipi:.24,alis:.01});
    rio.G.position.set(-.7,0,.75);rio.G.rotation.y=.35;vina.G.position.set(-1.35,0,.95);vina.G.rotation.y=.4;
    S.add(bu.G);S.add(rio.G);S.add(vina.G);[bu,rio,vina].forEach(bayanganWajah);
    cam.fov=33;cam.position.set(.06,1.9,2.35);cam.lookAt(.06,1.66,-1.3);
  } else if(varian===5){ // Bu Kantin medium, mulut TERTUTUP (untuk lip-flap)
    bu.G.position.set(.1,0,-1.3);bu.G.rotation.y=-.12;bu.kepala.rotation.set(.03,-.06,0);
    bu['lengan-1'].rotation.set(-.35,.15,-.3);bu['siku-1'].rotation.x=-1.25;bu['lengan1'].rotation.set(-.4,-.1,.35);bu['siku1'].rotation.x=-1.3;bu.genggam(-1,.12);bu.genggam(1,.12);
    bu.wajah({senyum:1.45,buka:0,lebar:1.05,gy:.05,pipi:.24,alis:.01});
    rio.G.position.set(-.7,0,.75);rio.G.rotation.y=.35;vina.G.position.set(-1.35,0,.95);vina.G.rotation.y=.4;
    S.add(bu.G);S.add(rio.G);S.add(vina.G);[bu,rio,vina].forEach(bayanganWajah);
    cam.fov=33;cam.position.set(.06,1.9,2.35);cam.lookAt(.06,1.66,-1.3);
  } else if(varian===4){ // REVEAL: close lemari terbuka, es cokelat jelas
    bukaPintu(S,2.25);
    bu.G.position.set(-.5,0,-1.15);bu.G.rotation.y=.5;bu.kepala.rotation.set(.02,.1,0);
    bu['lengan-1'].rotation.set(.05,0,-.12);bu['siku-1'].rotation.x=-.22;bu.genggam(-1,.3);
    bu['lengan1'].rotation.set(-.7,.3,.45);bu['siku1'].rotation.x=-.6;bu.genggam(1,.1); // menunjuk lemari
    bu.wajah({senyum:1.35,buka:.25,gx:.35,pipi:.22});
    S.add(bu.G);bayanganWajah(bu);
    cam.fov=33;cam.position.set(.42,1.5,.28);cam.lookAt(1.32,1.42,-2.5);
  } else { // varian 3: reaksi Rio & Vina melihat lemari terbuka (kamera agak dari samping)
    bukaPintu(S,2.15);
    rio.G.position.set(-1.15,0,1.0);rio.G.rotation.y=.3;rio.kepala.rotation.set(-.15,.4,0);
    rio['lengan1'].rotation.set(-.8,.35,.4);rio['siku1'].rotation.x=-1.6;rio.genggam(1,.05);
    rio.wajah({senyum:1.5,buka:.6,lebar:1.1,bulat:true,gy:-.05,gx:.3,pipi:.2});
    vina.G.position.set(-1.9,0,1.25);vina.G.rotation.y=.36;vina.kepala.rotation.set(-.1,.4,-.02);
    vina['lengan1'].rotation.set(-.75,.3,.35);vina['siku1'].rotation.x=-1.55;vina.genggam(1,.05);
    vina.wajah({senyum:1.5,buka:.55,lebar:1.05,bulat:true,gy:-.05,gx:.3,pipi:.26});
    bu.G.position.set(.35,0,-1.0);bu.G.rotation.y=-.65;bu.kepala.rotation.set(.02,-.2,0);bu['lengan1'].rotation.set(-.6,.2,.45);bu['siku1'].rotation.x=-.4;bu.genggam(1,.1);
    bu.wajah({senyum:1.35,buka:.3,gx:-.2,pipi:.22});
    S.add(bu.G);S.add(rio.G);S.add(vina.G);[bu,rio,vina].forEach(bayanganWajah);
    cam.fov=42;cam.position.set(-2.4,1.9,4.35);cam.lookAt(.15,1.34,-1.35);
  }
  cam.updateProjectionMatrix();
}
function Isi({frame}){const {gl,scene,camera}=useThree();
  useMemo(()=>{gl.toneMapping=THREE.NeutralToneMapping;gl.toneMappingExposure=.98;gl.shadowMap.enabled=false;bangun(scene,camera,gl,frame);},[]);return null;}
const Varian=()=>{const f=useCurrentFrame();return <AbsoluteFill>
  <ThreeCanvas width={1080} height={1920} shadows={false} gl={{antialias:true,preserveDrawingBuffer:true}}><Isi frame={f}/></ThreeCanvas>
  <AbsoluteFill style={{background:'radial-gradient(ellipse at 50% 45%,transparent 62%,rgba(40,18,0,.24))'}}/></AbsoluteFill>;};
registerRoot(()=><Composition id="KantinFilm" component={Varian} durationInFrames={6} fps={30} width={1080} height={1920}/>);
