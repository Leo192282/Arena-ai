// ADEGAN OUTRO — kamera mundur sinematik di halaman sekolah: Rio, Vina, Bu Kantin melambai ke penonton
import React,{useMemo} from 'react';
import {registerRoot,Composition,AbsoluteFill,staticFile,delayRender,continueRender,useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {THREE,M,mesh,blok,mix,cl} from '../gen/util.js';
import {duniaSekolah} from '../gen/dunia_sekolah.js';
import {mergeAnak,mergeTokoh} from '../gen/merge.js';
import {CEWEK,COWOK,tokoh} from '../gen/tokoh.jsx';
import {busana,adeganDari} from '../gen/busana.js';
import {buatKunci} from '../gen/tambahan.js';
import {ss,kf,kf3,jendela,omong,kedip,ransel,netral,wajahCached} from './pose.js';
import {Ajakan,Kartu} from './overlay.jsx';

const h=delayRender('font');
new FontFace('F',`url(${staticFile('f.woff2')})`,{weight:'700'}).load().then(f=>{document.fonts.add(f);continueRender(h)});

const DUR=18.4; // ep2 outro: S9 outro 17.21 dtk + jeda + ekor

function bangun(S,cam){
  S.background=new THREE.Color('#aed6f4');S.fog=new THREE.Fog('#d9e6ee',22,74);
  S.add(new THREE.HemisphereLight('#bcd2ff','#b59a84',1.1));
  const d=new THREE.DirectionalLight('#ffe2b4',2.55);d.position.set(-4.4,5.2,4.4);S.add(d);
  const f=new THREE.DirectionalLight('#dce8ff',.32);f.position.set(3,2,6);S.add(f);
  duniaSekolah(S);
  const nM=mergeAnak(S);console.warn('MERGE outro removed',nM);

  const rio=tokoh(busana(COWOK[0],adeganDari('sekolah'),{hari:'senin',jenjang:'sma'}));
  const vina=tokoh(busana(CEWEK[0],adeganDari('sekolah'),{hari:'senin',jenjang:'sma'}));
  const bu=tokoh(busana({...CEWEK[5],peran:'penjual'},'sekolah',{hari:'senin',jenjang:'sma'}));
  ransel(rio,'#2b6f8f');ransel(vina,'#e0659a',false);
  try{mergeTokoh(rio);mergeTokoh(vina);mergeTokoh(bu);}catch(e){}
  S.add(rio.G);S.add(vina.G);S.add(bu.G);

  // kunci besar di tangan Rio (bersinar hangat, makin terang di akhir)
  const kunci=buatKunci();kunci.scale.setScalar(1.55);S.add(kunci);
  const kunciM=[];kunci.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.emissive=new THREE.Color('#ffb347');o.material.emissiveIntensity=.25;kunciM.push(o.material);}});
  const lampu=new THREE.PointLight('#ffd27a',.5,3.4);S.add(lampu);
  // percikan cahaya lembut beterbangan di sekitar mereka (suasana "ajaib", bukan konfeti)
  const kunang=[];
  for(let i=0;i<18;i++){const m=mesh(new THREE.SphereGeometry(.022,5,4),M('#fff3c4',{emissive:'#ffd97a',emissiveIntensity:1.7}),S);kunang.push({m,fase:i*1.37,x:(-2.4+(i*31%9)*.62),y:.5+(i*17%7)*.28,z:(-.3+(i*23%8)*.42)});}
  // balon "es cokelat" kecil di tangan Vina
  const es=new THREE.Group();S.add(es);
  mesh(new THREE.CylinderGeometry(.055,.045,.15,10),M('#f5f0e4',{roughness:.3}),es,0,0,0);
  mesh(new THREE.CylinderGeometry(.057,.055,.028,10),M('#c0392b',{roughness:.4}),es,0,.088,0);
  // ---- sepeda terbang melayang di langit belakang (ep2) ----
  const sg=new THREE.Group();S.add(sg);
  const frame=M('#9c3a2a',{roughness:.45,metalness:.35}),ban=M('#2a2622',{roughness:.9}),krom=M('#c9c9d2',{metalness:.9,roughness:.22});
  const roda=(x)=>{const w=new THREE.Group();w.position.set(x,0,0);sg.add(w);
    const t=mesh(new THREE.TorusGeometry(.33,.035,8,20),ban,w);t.rotation.y=Math.PI/2;
    for(let i=0;i<6;i++){const sp=mesh(new THREE.CylinderGeometry(.006,.006,.58,5),krom,w);sp.rotation.x=i*Math.PI/6;sp.rotation.z=Math.PI/2;}
    return w;};
  const wr=roda(-.52),wf=roda(.52);
  const tb=(x1,y1,x2,y2,r=.022)=>{const len=Math.hypot(x2-x1,y2-y1);const t=mesh(new THREE.CylinderGeometry(r,r,len,8),frame,sg,(x1+x2)/2,(y1+y2)/2,0);t.rotation.z=Math.PI/2-Math.atan2(y2-y1,x2-x1);};
  tb(-.52,0,-.06,.42);tb(-.52,0,.02,0);tb(-.06,.42,.02,.02);tb(-.06,.42,.42,.48);tb(.02,.02,.42,.48);tb(.42,.48,.52,0);
  blok(sg,.26,.07,.14,.03,M('#3a2a1c',{roughness:.7}),-.08,.5,0);
  const hb=mesh(new THREE.CylinderGeometry(.016,.016,.42,8),krom,sg,.49,.74,0);hb.rotation.x=Math.PI/2;
  // kilau
  const kil=[];for(let i=0;i<8;i++){const k=mesh(new THREE.SphereGeometry(.03,6,4),M('#fff3c0',{emissive:'#ffd76a',emissiveIntensity:2}),sg);kil.push(k);}
  Object.assign(S.userData,{rio,vina,bu,kunci,kunciM,lampu,kunang,es,sg,wr,wf,kil});
  cam.fov=40;cam.updateProjectionMatrix();
}

function atur(S,cam,t){
  const {rio,vina,bu,kunci,kunciM,lampu,kunang,es}=S.userData;
  // ---------- posisi: berjajar di depan halaman, menghadap kamera ----------
  // Rio kiri-tengah, Vina kanan-tengah, Bu Kantin di belakang-tengah
  rio.G.position.set(-.62,0,1.15);rio.G.rotation.y=.16;
  vina.G.position.set(.58,0,1.25);vina.G.rotation.y=-.14;
  bu.G.position.set(-.04,0,.42);bu.G.rotation.y=.02;

  // ---------- Rio: melambai kunci dengan tangan kanan ----------
  netral(rio,t);
  const lambai=jendela(t,1.0,DUR);
  rio['lengan1'].rotation.set(mix(.04,-1.02,lambai),.24,mix(.14,.4,lambai)+.26*lambai*Math.sin(t*6.4));
  rio['siku1'].rotation.x=mix(-.2,-1.46,lambai)+.16*lambai*Math.sin(t*6.4+.5);
  rio.genggam(1,mix(.3,.05,lambai));
  rio['lengan-1'].rotation.set(mix(.04,-.28,lambai),.08,-(.14+.3*lambai));
  rio['siku-1'].rotation.x=mix(-.2,-.5,lambai);
  rio.badan.rotation.x=.015+.02*lambai*Math.sin(t*2.1);
  rio.kepala.rotation.set(.02*Math.sin(t*1.3)+.03*lambai*Math.sin(t*3.2),.12*Math.sin(t*.9),.05*lambai*Math.sin(t*3.2+.6));

  // ---------- Vina: melambai + mengangkat es cokelat ----------
  netral(vina,t);
  const lambaiV=jendela(t,1.4,DUR);
  vina['lengan-1'].rotation.set(mix(.04,-.98,lambaiV),-.22,mix(-.14,-.4,lambaiV)-.26*lambaiV*Math.sin(t*6.9+.5));
  vina['siku-1'].rotation.x=mix(-.2,-1.4,lambaiV)+.16*lambaiV*Math.sin(t*6.9+1);
  vina.genggam(-1,mix(.3,.05,lambaiV));
  vina['lengan1'].rotation.set(mix(.04,-.72,lambaiV),.1,.26);
  vina['siku1'].rotation.x=mix(-.2,-1.28,lambaiV);
  vina.genggam(1,mix(.3,.12,lambaiV));
  vina.badan.rotation.x=.014+.022*lambaiV*Math.sin(t*2.3+.4);
  vina.kepala.rotation.set(.02*Math.sin(t*1.2+.5)+.03*lambaiV*Math.sin(t*3.4),-.1*Math.sin(t*.8+.5),-.05*lambaiV*Math.sin(t*3.4));

  // ---------- Bu Kantin: melambai dua tangan, mengangguk ramah ----------
  netral(bu,t);
  const lambaiB=jendela(t,.7,DUR);
  for(const s of[-1,1]){
    bu['lengan'+s].rotation.set(mix(.04,-.9,lambaiB),s*.2,s*(mix(.14,.34,lambaiB)+.22*lambaiB*Math.sin(t*5.6+(s>0?.8:0))));
    bu['siku'+s].rotation.x=mix(-.2,-1.32,lambaiB)+.14*lambaiB*Math.sin(t*5.6+(s>0?1.2:0));
    bu.genggam(s,mix(.3,.05,lambaiB));
  }
  bu.badan.rotation.x=.012+.02*lambaiB*Math.sin(t*2.0+.8);
  bu.kepala.rotation.set(.03*lambaiB*Math.sin(t*2.6)+.04,0,.04*lambaiB*Math.sin(t*1.7));

  // ---------- kunci di tangan Rio, menggantung & berkilau ----------
  rio.G.updateMatrixWorld(true);
  const p=new THREE.Vector3();rio['tangan1'].getWorldPosition(p);
  kunci.position.set(p.x+.02,p.y-.06,p.z+.05);
  kunci.rotation.set(.1,.4+.5*Math.sin(t*2.3),-.35+.12*Math.sin(t*2.9));
  const nyala=jendela(t,1.5,DUR)*(.55+.45*Math.abs(Math.sin(t*3.4)));
  for(const m of kunciM)m.emissiveIntensity=.25+1.5*nyala;
  lampu.position.set(kunci.position.x,kunci.position.y+.05,kunci.position.z+.15);
  lampu.intensity=.5+1.5*nyala;
  // es cokelat di tangan Vina
  vina.G.updateMatrixWorld(true);
  const q=new THREE.Vector3();vina['tangan1'].getWorldPosition(q);
  es.position.set(q.x-.02,q.y+.12,q.z+.02);es.rotation.set(.12*t,.3*Math.sin(t*1.7),.08);

  // ---------- kunang-kunang ajaib naik pelan ----------
  for(const k of kunang){
    const u=((t*.16+k.fase)%1);
    k.m.position.set(k.x+.28*Math.sin(t*.8+k.fase*4), .3+u*2.3, k.z+.2*Math.cos(t*.7+k.fase*3));
    k.m.scale.setScalar(.4+.7*Math.abs(Math.sin(t*2.2+k.fase)));
    k.m.visible=u<.92;
  }

  // ---------- wajah: tidak ada yang bicara (VO narator) ----------
  wajahCached(rio,{senyum:1.4,lebar:1.06,gy:.1,gx:.12,pipi:.2,buka:0,tutup:kedip(t,[1.3,4.1,7.0,10.2,13.5,16.4,18.9])});
  wajahCached(vina,{senyum:1.46,lebar:1.05,gy:.08,gx:.1,pipi:.26,buka:0,tutup:kedip(t,[.9,3.4,6.2,9.4,12.6,15.8,18.2])});
  wajahCached(bu,{senyum:1.42,lebar:1.04,gy:.1,gx:.06,pipi:.24,alis:.01,buka:0,tutup:kedip(t,[2.0,5.0,8.2,11.5,14.6,17.4])});

  // ---------- sepeda terbang melintas pelan di langit belakang ----------
  const {sg,wr,wf,kil}=S.userData;
  if(sg){
    const k=ss(0,DUR,t);
    sg.position.set(mix(-2.6,1.9,k), 3.55+.28*Math.sin(t*1.5), -3.4+.8*Math.sin(t*.6));
    sg.rotation.set(.05*Math.sin(t*1.2),.95+.15*Math.sin(t*.7),.08*Math.sin(t*1.4));
    wr.rotation.x=t*4;wf.rotation.x=t*4;
    for(let i=0;i<kil.length;i++){const a=i/kil.length*6.283+t*1.5;
      kil[i].position.set(sg.position.x+Math.cos(a)*.6,sg.position.y+.2*Math.sin(a*2+t*2),sg.position.z+Math.sin(a)*.3);
      kil[i].scale.setScalar(.5+.8*Math.abs(Math.sin(t*2.7+i)));}
  }
  // ---------- kamera: dolly mundur sinematik + naik pelan, fov melebar ----------
  const k=ss(0,DUR,t);
  const pz=5.85+2.05*k, py=1.58+.48*k, px=-.15+.5*k;
  cam.position.set(px,py,pz);
  cam.lookAt(-.02+.06*k,1.21+.09*k,-.05);
  cam.fov=38+7*k;cam.updateProjectionMatrix();
}

function Isi({frame}){
  const {gl,scene,camera}=useThree();
  useMemo(()=>{gl.toneMapping=THREE.NeutralToneMapping;gl.toneMappingExposure=1.0;gl.shadowMap.enabled=false;bangun(scene,camera);},[]);
  atur(scene,camera,frame/30);
  return null;
}
const Outro=()=>{const f=useCurrentFrame();return <AbsoluteFill>
  <div style={{width:648,height:1152,transform:'scale(1.66667)',transformOrigin:'0 0'}}>
    <ThreeCanvas width={648} height={1152} shadows={false} gl={{antialias:false,preserveDrawingBuffer:true}}><Isi frame={f}/></ThreeCanvas>
  </div>
  <Kartu t={f/30} t0={4.85} t1={7.22} label="PERTANYAAN" txt="Mau dibawa ke mana sepeda terbang itu?" c2="#2b6f8f"/>
  <Kartu t={f/30} t0={14.10} t1={16.48} label="SPOILER EPISODE 3" txt="Kunci ketiga bikin langit sekolah heboh!" c2="#b03020"/>
  <Ajakan t={f/30} t0={.3} at={[8.45,8.95,9.45]}/>
</AbsoluteFill>;};
registerRoot(()=><Composition id="Outro2Anim" component={Outro} durationInFrames={Math.round(DUR*30)} fps={30} width={1080} height={1920}/>);
