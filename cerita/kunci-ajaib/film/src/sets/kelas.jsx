// SET KELAS — varian pose: 0=establishing, 1=close kunci+tangan, 2=Rio pegang kunci (ngomong), 3=Vina close (ngomong), 4=Rio mouth-open, 5=Vina mouth-open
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
const bidang=(S,w,hh,t,x,y,z)=>mesh(new THREE.PlaneGeometry(w,hh),M('#fff',{map:t,roughness:.85}),S,x,y,z);
const V=(x,y,z)=>new THREE.Vector3(x,y,z);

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
function pangku(c,o){const r=c.G.getObjectByName('rok');if(!r)return;r.visible=false;const m=M(o.rok||'#8c9098',{roughness:.9});blok(c.G,.5,.21,.42,.09,m,0,.72,.14);blok(c.G,.52,.5,.25,.09,m,0,.49,.34);}
function poseDuduk(c,x,z){c.G.position.set(x,0,z);pangku(c,{});c.badan.rotation.x=.06;c.kepala.rotation.set(.22,.08,0);
  c['kaki-1'].rotation.set(-1.52,0,-.04);c['kaki1'].rotation.set(-1.52,0,.04);c['betis-1'].rotation.x=1.47;c['betis1'].rotation.x=1.47;
  c['lengan-1'].rotation.set(-.5,.3,-.1);c['siku-1'].rotation.x=-.9;c['lengan1'].rotation.set(-.45,-.2,.1);c['siku1'].rotation.x=-.85;
  c.genggam(-1,.6);c.genggam(1,.55);c.wajah({senyum:1.0,gy:.8,gx:.15,kelopak:.12});}

// kunci: ditaruh di lantai dekat kaki meja (varian 0,1) atau di tangan Rio (varian 2+)
function taruhKunci(S,x,y,z,rot=0,skala=1.45){const k=buatKunci();k.position.set(x,y,z);k.rotation.y=rot;k.scale.setScalar(skala);S.add(k);return k;}

function bangun(S,cam,gl,varian){
  const pm=new THREE.PMREMGenerator(gl);S.environment=pm.fromScene(new RoomEnvironment(),.04).texture;S.environmentIntensity=.28;
  S.background=new THREE.Color('#e8dfc8');
  S.add(new THREE.HemisphereLight('#dfeaff','#b9a390',.95));
  const d=new THREE.DirectionalLight('#ffe9c4',2.9);d.position.set(-3.2,4.8,3.8);d.castShadow=true;
  d.shadow.mapSize.set(1024,1024);Object.assign(d.shadow.camera,{left:-5,right:5,top:6,bottom:-5,near:.5,far:25});d.shadow.bias=-.0002;d.shadow.normalBias=.02;S.add(d);
  const f=new THREE.DirectionalLight('#eef3ff',.55);f.position.set(2.5,2,5);S.add(f);
  const r=new THREE.DirectionalLight('#ffe6bd',.8);r.position.set(3.5,3.5,-2);S.add(r);
  ruang(S);
  meja(S,-.55,.75);meja(S,.7,.75);meja(S,-.98,-1.85);meja(S,1.15,-1.9);

  // murid lain (latar hidup)
  for(const [asli,x,z] of [[CEWEK[1],-.98,-1.85],[COWOK[2],1.15,-1.9]]){
    const oo=busana(asli,adeganDari('sekolah'),{hari:'senin',jenjang:'sma'});const c=tokoh(oo);poseDuduk(c,x,z);S.add(c.G);bayanganWajah(c);
  }

  // Rio & Vina — busana sekolah Senin (putih-abu SMA)
  const oRio=busana(COWOK[0],adeganDari('sekolah'),{hari:'senin',jenjang:'sma'});
  const oVina=busana(CEWEK[0],adeganDari('sekolah'),{hari:'senin',jenjang:'sma'});
  const rio=tokoh(oRio),vina=tokoh(oVina);

  if(varian===0){ // establishing: Rio membungkuk memungut, Vina berdiri di dekatnya, kunci di lantai
    rio.G.position.set(-.28,0,.28);rio.G.rotation.y=.3;rio.badan.rotation.set(.55,0,.05);rio.kepala.rotation.set(.5,-.1,.05);
    rio['kaki-1'].rotation.set(-.85,0,-.05);rio['betis-1'].rotation.x=.95;rio['kaki1'].rotation.set(-.15,0,.05);rio['betis1'].rotation.x=.25;
    rio['lengan-1'].rotation.set(-1.05,.15,-.25);rio['siku-1'].rotation.x=-.55;rio['lengan1'].rotation.set(-.7,-.1,.45);rio['siku1'].rotation.x=-.35;
    rio.genggam(-1,.35);rio.genggam(1,.3);rio.wajah({senyum:1.25,buka:.3,gy:.5,gx:-.2,pipi:.18});
    vina.G.position.set(-1.15,0,.5);vina.G.rotation.y=.5;vina.badan.rotation.set(.12,-.15,0);vina.kepala.rotation.set(.3,.3,-.04);
    vina['lengan-1'].rotation.set(.08,0,-.14);vina['siku-1'].rotation.x=-.25;vina['lengan1'].rotation.set(-.35,.2,.28);vina['siku1'].rotation.x=-.9;
    vina.genggam(-1,.35);vina.genggam(1,.25);vina.wajah({senyum:1.25,buka:.2,gy:.35,gx:.25,pipi:.24});
    S.add(rio.G);S.add(vina.G);bayanganWajah(rio);bayanganWajah(vina);
    taruhKunci(S,-.42,.045,.96,.5,1.5);
    cam.fov=36;cam.position.set(-.15,1.52,4.2);cam.lookAt(-.45,.85,.2);
  } else if(varian===1){ // close kunci di lantai + tangan Rio menjangkau
    rio.G.position.set(-.28,0,.22);rio.G.rotation.set(0,.35,0);rio.badan.rotation.set(.78,0,.05);rio.kepala.rotation.set(.55,-.1,.06);
    rio['kaki-1'].rotation.set(-1.05,0,-.05);rio['betis-1'].rotation.x=1.15;rio['kaki1'].rotation.set(-.35,0,.05);rio['betis1'].rotation.x=.5;
    rio['lengan-1'].rotation.set(-1.25,.1,-.18);rio['siku-1'].rotation.x=-.25;rio['lengan1'].rotation.set(-.9,-.1,.4);rio['siku1'].rotation.x=-.3;
    rio['tangan-1'].rotation.set(-.5,.1,0);rio.genggam(-1,.2);rio.genggam(1,.25);
    vina.G.position.set(-1.12,0,.42);vina.G.rotation.y=.55;vina.badan.rotation.set(.35,-.2,0);vina.kepala.rotation.set(.45,.35,0);
    vina['lengan1'].rotation.set(-.7,.25,.3);vina['siku1'].rotation.x=-1.0;
    S.add(rio.G);S.add(vina.G);bayanganWajah(rio);bayanganWajah(vina);
    taruhKunci(S,-.5,.048,1.0,.9,1.7);
    cam.fov=40;cam.position.set(-.32,.42,2.15);cam.lookAt(-.5,.10,.98);
  } else { // varian 2..5: Rio pegang kunci di depan dada, Vina di kanan — varian ganjil/buka mulut
    const buka = (varian===4||varian===5);
    const fokusVina = (varian===3||varian===5);
    rio.G.position.set(-.34,0,.18);rio.G.rotation.y=.32;rio.badan.rotation.set(.05,-.1,.02);rio.kepala.rotation.set(.12,.15,-.02);
    rio['lengan1'].rotation.set(-.62,.35,.42);rio['siku1'].rotation.x=-1.42;rio['tangan1'].rotation.set(-.15,-.55,0);
    rio['lengan-1'].rotation.set(.05,0,-.13);rio['siku-1'].rotation.x=-.22;rio.genggam(-1,.35);rio.genggam(1,.2);
    rio.wajah({senyum:buka?1.4:1.3,buka:buka?.85:.1,lebar:1.1,gy:.25,gx:.35,pipi:.18,alis:.012});
    vina.G.position.set(-1.02,0,.42);vina.G.rotation.y=.5;vina.badan.rotation.set(.06,-.12,0);vina.kepala.rotation.set(.05,.28,-.04);
    vina['lengan1'].rotation.set(-.5,.3,.3);vina['siku1'].rotation.x=-1.15;vina['tangan1'].rotation.set(-.15,-.5,0);
    vina['lengan-1'].rotation.set(.05,0,-.13);vina['siku-1'].rotation.x=-.2;vina.genggam(-1,.35);vina.genggam(1,.2);
    vina.wajah({senyum:buka?1.4:1.3,buka:buka?.8:.1,lebar:1.05,gy:.25,gx:-.3,pipi:.24,alis:.012});
    S.add(rio.G);S.add(vina.G);bayanganWajah(rio);bayanganWajah(vina);
    // kunci di tangan Rio (di depan dada, condong ke kamera)
    rio.G.updateMatrixWorld(true);
    const tangan=new THREE.Vector3();rio['tangan1'].getWorldPosition(tangan);
    const k=buatKunci();k.position.set(tangan.x+.02,tangan.y-.1,tangan.z+.1);k.rotation.set(.25,.5,-.25);k.scale.setScalar(1.6);S.add(k);
    if(fokusVina){ // medium close-up Vina bicara — hadapkan Vina ke kamera
      vina.G.position.set(-1.02,0,.42);vina.G.rotation.y=.16;vina.kepala.rotation.set(.03,.12,-.03);
      cam.fov=33;cam.position.set(-1.02,1.90,2.62);cam.lookAt(-1.02,1.70,.42);
    } else { // dua karakter: Rio di depan memegang kunci
      cam.fov=36;cam.position.set(-.30,1.90,3.05);cam.lookAt(-.52,1.68,.28);
    }
  }
  cam.updateProjectionMatrix();
}

function Isi({frame}){const {gl,scene,camera}=useThree();
  useMemo(()=>{gl.toneMapping=THREE.NeutralToneMapping;gl.toneMappingExposure=.98;gl.shadowMap.enabled=false;
    gl.shadowMap.type=THREE.VSMShadowMap;bangun(scene,camera,gl,frame);},[]);
  return null;}

const Varian=()=>{const f=useCurrentFrame();return <AbsoluteFill><AbsoluteFill style={{filter:'saturate(1.02) contrast(1.05)'}}>
  <ThreeCanvas width={1080} height={1920} shadows={false} gl={{antialias:true,preserveDrawingBuffer:true}}><Isi frame={f}/></ThreeCanvas></AbsoluteFill>
  <AbsoluteFill style={{background:'radial-gradient(ellipse at 50% 45%,transparent 62%,rgba(40,18,0,.26))'}}/></AbsoluteFill>;};

registerRoot(()=><Composition id="KelasFilm" component={Varian} durationInFrames={6} fps={30} width={1080} height={1920}/>);
