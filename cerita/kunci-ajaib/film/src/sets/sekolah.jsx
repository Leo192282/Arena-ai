// SET HALAMAN SEKOLAH — varian: 0=lari lebar, 1=kunci memanas di tangan Rio (close), 2=lari depan kamera
import React,{useMemo} from 'react';
import {registerRoot,Composition,AbsoluteFill,staticFile,delayRender,continueRender,useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {THREE,M,mesh,tex,blok,rnd,reseed,mix,cl} from '../gen/util.js';
import {bayanganWajah} from '../gen/sinar.jsx';
import * as F from '../gen/fisika.js';
import {jalanHidup} from '../gen/manusia.js';
import {duniaSekolah} from '../gen/dunia_sekolah.js';
import {CEWEK,COWOK,tokoh} from '../gen/tokoh.jsx';
import {busana,adeganDari} from '../gen/busana.js';
import {buatKunci} from '../gen/tambahan.js';

const h=delayRender('font');
new FontFace('F',`url(${staticFile('f.woff2')})`,{weight:'700'}).load().then(f=>{document.fonts.add(f);continueRender(h)});

function ransel(c,warna){const b=c.badan,m=M(warna,{roughness:.85}),t=M(new THREE.Color(warna).multiplyScalar(.7),{roughness:.85});
  blok(b,.46,.5,.2,.09,m,0,.37,-.27);blok(b,.34,.2,.07,.03,t,0,.25,-.39);
  for(const s of[-1,1]){blok(b,.062,.4,.03,.012,m,s*.185,.45,.19);blok(b,.062,.05,.36,.02,m,s*.185,.665,.01);}}

// kunci dengan efek "memanas": material memancarkan oranye + titik cahaya
function kunciPanas(S,x,y,z,skala,intens){
  const k=buatKunci();k.position.set(x,y,z);k.scale.setScalar(skala);k.rotation.set(.2,.6,-.2);
  k.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.emissive=new THREE.Color('#ff5a00');o.material.emissiveIntensity=intens;}});
  S.add(k);
  const l=new THREE.PointLight('#ff7a1a',intens*0.8,2.0);l.position.set(x,y,z);S.add(l);
  return k;
}

const G={ayun:1.1,condong:.08,goyang:1,fase:.2};

function siapkanLari(S,varian){
  // Rio & Vina berlari (uniform Senin), ransel, fisika rambut + daun
  const oR=busana(COWOK[0],adeganDari('sekolah'),{hari:'senin',jenjang:'sma'});
  const oV=busana(CEWEK[0],adeganDari('sekolah'),{hari:'senin',jenjang:'sma'});
  const rio=tokoh(oR),vina=tokoh(oV);
  ransel(rio,'#2b6f8f');ransel(vina,'#e0659a',false);
  const orang=[];
  if(varian===0){
    rio.G.position.set(-.55,0,1.1);rio.G.rotation.y=.06;vina.G.position.set(-1.25,0,1.55);vina.G.rotation.y=-.05;
    jalanHidup(rio,.30,.86,.4,{...G,fase:.3},.54);jalanHidup(vina,.80,.63,.4,{...G,fase:.7},.50);
    S.add(rio.G);S.add(vina.G);bayanganWajah(rio);bayanganWajah(vina);orang.push(rio,vina);
  } else if(varian===1){
    rio.G.position.set(-.55,0,.6);rio.G.rotation.y=.5;
    jalanHidup(rio,.42,.86,.4,{...G,fase:.1},.54);
    // tangan kanan Rio mengangkat kunci ke depan
    rio['lengan1'].rotation.set(-1.05,.25,.35);rio['siku1'].rotation.x=-1.5;rio['tangan1'].rotation.set(-.2,-.5,0);rio.genggam(1,.12);
    rio.kepala.rotation.set(-.06,.1,-.05);rio.wajah({senyum:.9,buka:.55,lebar:1.05,gy:.3,gx:.45,pipi:.16,alis:.02});
    vina.G.position.set(-1.5,0,1.6);vina.G.rotation.y=.7;jalanHidup(vina,.84,.63,.4,{...G,fase:.6},.50);
    S.add(rio.G);S.add(vina.G);bayanganWajah(rio);bayanganWajah(vina);orang.push(rio,vina);
  } else {
    rio.G.position.set(.35,0,-.25);rio.G.rotation.y=.04;vina.G.position.set(-.7,0,.45);vina.G.rotation.y=-.06;
    jalanHidup(rio,.34,.86,.4,{...G,fase:.35},.54);jalanHidup(vina,.78,.63,.4,{...G,fase:.65},.50);
    S.add(rio.G);S.add(vina.G);bayanganWajah(rio);bayanganWajah(vina);orang.push(rio,vina);
  }
  return {rio,vina,orang};
}

function anginDanDaun(S,orang,varian){
  // simulasi rambut & daun 2.6 detik penuh, lalu pasang pose akhir
  const rambut=orang.map(c=>F.siapkanRambut(c));
  const daun=F.buatDaun(S,varian===1?30:46,-1.5);
  for(let n=0;n<=Math.round(2.6/F.DT);n++){const t=n*F.DT;rambut.forEach((R,i)=>F.langkahRambut(R,t,i));F.langkahDaun(daun,t,orang);}
  const t=2.6;
  rambut.forEach((R,i)=>F.pasangRambut(R,F.rekamRambut(R),t));
  F.pasangDaun(daun,F.rekamDaun(daun,t));
}

function bangun(S,cam,gl,varian){
  const pm=new THREE.PMREMGenerator(gl);S.environment=pm.fromScene(new RoomEnvironment(),.04).texture;S.environmentIntensity=.16;
  S.background=new THREE.Color('#aed6f4');S.fog=new THREE.Fog('#d9e6ee',20,75);
  S.add(new THREE.HemisphereLight('#bcd2ff','#b59a84',.62));
  const d=new THREE.DirectionalLight('#ffdfae',4.1);d.position.set(-5.6,5.4,3.0);d.castShadow=true;d.shadow.mapSize.set(1024,1024);
  Object.assign(d.shadow.camera,{left:-7,right:7,top:8,bottom:-7,near:.5,far:30});d.shadow.bias=-.00025;d.shadow.normalBias=.018;S.add(d);
  const f=new THREE.DirectionalLight('#dce8ff',.32);f.position.set(3,2,6);S.add(f);
  const r=new THREE.DirectionalLight('#ffdca0',1.8);r.position.set(4,4,-3);S.add(r);
  duniaSekolah(S);
  const {rio,orang}=siapkanLari(S,varian);
  anginDanDaun(S,orang,varian);
  if(varian===0){cam.fov=32;cam.position.set(1.7,1.3,5.9);cam.lookAt(-.75,1.22,1.25);}
  else if(varian===1){
    // close: fokus tangan + kunci memanas, muka Rio ikut terlihat
    rio.G.updateMatrixWorld(true);const p=new THREE.Vector3();rio['tangan1'].getWorldPosition(p);
    kunciPanas(S,p.x+.03,p.y-.02,p.z+.16,1.8,0.85);
    cam.fov=34;cam.position.set(.15,1.52,3.15);cam.lookAt(p.x-.1,p.y+.2,p.z);
  }
  else {cam.fov=34;cam.position.set(-.35,.9,4.3);cam.lookAt(-.25,1.42,.05);}
  cam.updateProjectionMatrix();
}
function Isi({frame}){const {gl,scene,camera}=useThree();
  useMemo(()=>{gl.toneMapping=THREE.NeutralToneMapping;gl.toneMappingExposure=.98;gl.shadowMap.enabled=false;bangun(scene,camera,gl,frame);},[]);return null;}
const Varian=()=>{const f=useCurrentFrame();return <AbsoluteFill>
  <ThreeCanvas width={1080} height={1920} shadows={false} gl={{antialias:true,preserveDrawingBuffer:true}}><Isi frame={f}/></ThreeCanvas>
  <AbsoluteFill style={{background:'radial-gradient(ellipse at 50% 45%,transparent 62%,rgba(40,18,0,.22))'}}/></AbsoluteFill>;};
registerRoot(()=><Composition id="SekolahFilm" component={Varian} durationInFrames={3} fps={30} width={1080} height={1920}/>);
