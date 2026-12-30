import React,{useMemo} from 'react';
import {registerRoot,Composition,useCurrentFrame,AbsoluteFill,staticFile,delayRender,continueRender} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {THREE,M,mesh,tex,blok,rnd,reseed,mix,cl} from './util';
import {Sinar,bayanganWajah} from './sinar';
import * as F from './fisika';
import {jalanHidup,gestur,rokIkut,panjangLangkah} from './manusia';
import {duniaSekolah} from './dunia_sekolah';
import {pohon,pot,rimbun} from './world';
import {CEWEK,COWOK,tokoh} from './tokoh';
import {busana,adeganDari} from './busana';
const h=delayRender('font');new FontFace('F',`url(${staticFile('f.woff2')})`,{weight:'700'}).load().then(f=>{document.fonts.add(f);continueRender(h)});
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const ss=(a,b,t)=>{const k=cl((t-a)/(b-a));return k*k*(3-2*k)};
const kf=(t,k)=>{if(t<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(t<k[i][0])return mix(k[i-1][1],k[i][1],ss(k[i-1][0],k[i][0],t));return k[k.length-1][1];};
const LANGKAH=1.3; // jarak satu siklus (dua langkah)
function jalan(c,jarak,w=1){const PI=Math.PI;let jangkau=0;
 for(const k of[-1,1]){const fi=(((jarak/LANGKAH+(k>0?.5:0))%1+1)%1)*2*PI;
  const pinggul=-.48*Math.cos(fi)*w;
  const lutut=(fi<PI?.2*Math.sin(Math.min(fi*2,PI)):1.15*Math.pow(Math.sin(fi-PI),1.3)+.05*(fi-PI)/PI*0)*w;
  const telapak=kf(fi,[[0,-.32],[.5,0],[2.3,0],[PI,.55],[PI*1.45,.12],[PI*2,-.32]])*w;
  c['kaki'+k].rotation.x=pinggul;c['betis'+k].rotation.x=lutut;c['engkel'+k].rotation.x=telapak-pinggul-lutut;
  jangkau=Math.max(jangkau,.32*Math.cos(pinggul)+.27*Math.cos(pinggul+lutut)+.118+.11*Math.max(0,Math.sin(telapak))-.008);}
 const naik=(jangkau-.70)*w,f=jarak/LANGKAH*2*PI,ayun=Math.cos(f);
 for(const k of[-1,1])c['kaki'+k].position.y=.7+naik;
 c.badan.position.set(-Math.sin(f)*.022*w,.72+naik,0);c.badan.rotation.set(.07*w,-ayun*.11*w,Math.sin(f)*.035*w);
 // tangan kiri berayun berlawanan dengan kaki, siku & pergelangan menyusul
 c['lengan-1'].rotation.x=-ayun*.58*w;c['lengan-1'].rotation.z=-.13;c['siku-1'].rotation.x=-.22-Math.max(0,Math.cos(f-.5))*.55*w;
 c['tangan-1'].rotation.x=-Math.cos(f-1.0)*.32*w;c['tangan-1'].rotation.z=Math.sin(f-1)*.06*w;c.genggam(-1,.3);
 c['lengan1'].rotation.x=Math.cos(f)*.14*w;c['lengan1'].rotation.z=.2;c['siku1'].rotation.x=-.2;c.genggam(1,.95);
 c.kepala.rotation.set((Math.abs(Math.sin(f))*.035-.045)*w,ayun*.08*w,-Math.sin(f)*.03*w);}

const B=(S,w,hh,d,c,x,y,z,r=.015)=>blok(S,w,hh,d,r,typeof c==='string'?M(c,{roughness:.8}):c,x,y,z);
const butir=(dasar,a,b,n,rx,ry)=>tex(512,512,(g)=>{g.fillStyle=dasar;g.fillRect(0,0,512,512);for(let i=0;i<n;i++){g.fillStyle=rnd()<.5?a:b;g.fillRect(rnd()*512,rnd()*512,2+rnd()*3,2+rnd()*3);}},rx,ry);
function bidang(S,w,d,t,x,y,z){const m=mesh(new THREE.PlaneGeometry(w,d),M('#fff',{map:t,roughness:.95}),S,x,y,z);m.rotation.x=-Math.PI/2;return m;}
function halaman(S){reseed(8);
 bidang(S,40,40,butir('#6f9a4a','rgba(40,80,25,.45)','rgba(170,200,110,.4)',9000,14,14),0,-.01,0);
 bidang(S,4.6,22,tex(512,512,(g)=>{g.fillStyle='#a79e90';g.fillRect(0,0,512,512);for(let j=0;j<8;j++)for(let i=0;i<5;i++){const v=188+rnd()*30;g.fillStyle=`rgb(${v},${v-8},${v-20})`;g.fillRect(i*128-(j%2)*64+3,j*64+3,122,58);}},2,9),0,0,1);
 const Z=-6.2,cream='#f1e3c3',hijau='#2f7a64';
 B(S,13,5.6,.4,cream,0,2.8,Z-1.6);
 for(const y of[0,2.75]){
  for(let x=-5.2;x<=5.3;x+=2.6){B(S,.95,1.95,.08,'#8a5a32',x-.55,y+1.05,Z-1.37);B(S,.04,1.9,.02,'#5e3a1e',x-.55,y+1.05,Z-1.31,.004);
   B(S,1.05,1.05,.08,hijau,x+.62,y+1.45,Z-1.37);B(S,.9,.9,.02,M('#bfe0ef',{roughness:.15,metalness:.3}),x+.62,y+1.45,Z-1.31);B(S,.05,.92,.03,hijau,x+.62,y+1.45,Z-1.29,.005);}
  for(let x=-6.5;x<=6.6;x+=2.6){B(S,.2,2.75,.2,hijau,x,y+1.37,Z);}}
 B(S,13.3,.22,2.1,'#e4d6b6',0,2.72,Z-.7);B(S,13,.05,.06,hijau,0,3.62,Z+.05);for(let x=-6.4;x<6.5;x+=.3)B(S,.04,.8,.04,hijau,x,3.22,Z+.05,.008);
 const papan=tex(1024,160,(g,w,hh)=>{g.fillStyle='#1f5c4b';g.fillRect(0,0,w,hh);g.fillStyle='#fff7df';g.font='bold 92px F, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('SMA HARAPAN BANGSA',w/2,hh/2+4);});
 mesh(new THREE.PlaneGeometry(3.4,.53),M('#fff',{map:papan,roughness:.8}),S,-1.55,4.45,Z+.4);
 for(const[y,z,d]of[[5.62,Z-.55,2.8]]){const a=B(S,13.8,.14,d,'#b9533a',0,y,z);a.rotation.x=.3;for(let x=-6.8;x<=6.8;x+=.24){const r=mesh(new THREE.CylinderGeometry(.06,.06,d,8),M('#a9452f'),S,x,y+.08,z);r.rotation.x=Math.PI/2+.3;}}
 // tiang bendera
 mesh(new THREE.CylinderGeometry(.035,.05,4.4,12),M('#d7dade',{metalness:.7,roughness:.3}),S,-2.32,2.2,-2.6);
 B(S,.8,.26,.02,'#d63a32',-2.74,4.2,-2.6);B(S,.8,.26,.02,'#f7f4ee',-2.74,3.94,-2.6);B(S,.7,.18,.7,'#b8ae9c',-2.32,.09,-2.6);
 pohon(S,-4.3,-3.4,1);pohon(S,4.1,-3.0,1.05);
 for(const s of[-1,1])for(let z=-4.6;z<3;z+=.55)rimbun(S,s*2.55,.2,z,.3,.24,.34,45,.07,['#3c7a35','#69a24a']);
 for(const x of[-3.4,-1.6,1.6,3.4])pot(S,x,-5.3,1.1);}
function ransel(c,warna,tali=true){const b=c.badan,m=M(warna,{roughness:.85}),t=M(new THREE.Color(warna).multiplyScalar(.7),{roughness:.85});
 blok(b,.46,.5,.2,.09,m,0,.37,-.27);blok(b,.34,.2,.07,.03,t,0,.25,-.39);
 if(tali)for(const s of[-1,1]){blok(b,.062,.4,.03,.012,m,s*.185,.45,.19);blok(b,.062,.05,.36,.02,m,s*.185,.665,.01);}}
const V_JALAN=.52,Z0=-2.7,LAKU=[];
const jendela=(t,a,b)=>ss(a,a+.15,t)*(1-ss(b-.15,b,t));
const kedip=(t,daftar)=>Math.max(...daftar.map(k=>Math.max(0,1-Math.abs(t-k)/.08)));
const omong=(t,a,b)=>jendela(t,a,b)*(.2+.8*Math.abs(Math.sin(t*13)*Math.sin(t*4.7+1)));
function gerakkan(cam,t,LAKU){
 for(const p of LAKU){const c=p.c,sik=p.fase+t*V_JALAN/p.langkah,f=sik*2*Math.PI;
  jalanHidup(c,sik,p.w,t,p.g,p.langkah);
  for(const[sisi,a1,a2,kuat]of p.tangan)gestur(c,sisi,jendela(t,a1,a2)*kuat,t);
  c.G.position.x=p.x;c.G.position.z=p.z+t*V_JALAN*p.arah;
  const e=p.akting(t),k1=p.akting(t-.2).k,k2=p.akting(t-.08).k,mata=p.akting(t+.1).w,k=e.k.map((v,i)=>(k1[i]+k2[i]+v)/3);
  c.kepala.rotation.x+=k[0];c.kepala.rotation.y+=k[1]+.025*Math.sin(t*1.7+p.fase*11);c.kepala.rotation.z+=k[2];c.badan.rotation.y+=k[1]*.22;
  if(e.w.senyum&&wajahAktif)c.wajah({buka:0,...e.w,gx:mata.gx||0,tutup:kedip(t,p.kedip)});}
 for(const p of LAKU){p.c.G.position.y=0;p.c.G.updateMatrixWorld(true);}
 F.pisahkan(LAKU.map(p=>p.c));for(const p of LAKU)rokIkut(p.c);
 const semua=LAKU.map(p=>p.c);for(const c of semua)F.tangan(c,semua);
 const maju=t*V_JALAN,m=ss(0,5,t);cam.position.set(1.5-.6*m,2.05-.1*m,Z0+8.2+maju-.55*m);cam.lookAt(0,1.82-.04*m,Z0+maju);}
let wajahAktif=true;
// simulasi dihitung sekali dari awal (termasuk 1 detik pemanasan), disimpan per frame
function simulasi(S,cam){const daftar=LAKU.splice(0),orang=daftar.map(p=>p.c),rambut=orang.map(F.siapkanRambut),daun=F.buatDaun(S,46,Z0),rekam=[];wajahAktif=false;
 for(let n=-120;n<=149*4;n++){const t=n*F.DT;gerakkan(cam,t,daftar);rambut.forEach((R,i)=>F.langkahRambut(R,t,i));F.langkahDaun(daun,t,orang);
  if(n>=0&&n%4===0)rekam.push({r:rambut.map(F.rekamRambut),d:F.rekamDaun(daun,t)});}
 wajahAktif=true;
 // laporan pemeriksaan: tangan di dalam badan, kaki di bawah lantai, jarak antar orang
 let tg=0,kaki=0,jarak=9;const kt=new THREE.Box3();for(let f=0;f<150;f++){gerakkan(cam,f/30,daftar);for(const c of orang){tg+=F.tangan(c,orang);for(const s of[-1,1])kaki=Math.min(kaki,kt.setFromObject(c['engkel'+s]).min.y);}
  for(let i=0;i<orang.length;i++)for(let j=i+1;j<orang.length;j++)jarak=Math.min(jarak,orang[i].G.position.distanceTo(orang[j].G.position));}
 console.warn('CEK tangan_tembus='+tg+' kaki_terendah='+kaki.toFixed(4)+' jarak_min='+jarak.toFixed(2));
 return(f)=>{gerakkan(cam,f/30,daftar);rambut.forEach((R,i)=>F.pasangRambut(R,rekam[f].r[i],f/30));F.pasangDaun(daun,rekam[f].d);};}
function orang(S,asli,x,z,{fase,w,ry=0,warna,arah=1,akting,tangan=[],g={},kedip:kd=[1.1,3.9]}){const o=busana(asli,adeganDari('jalan di sekolah'),{hari:'senin',jenjang:'sma'}),c=tokoh(o);
 ransel(c,warna,o.gaya!=='hijab');c.G.position.set(x,0,z);c.G.rotation.y=ry;S.add(c.G);bayanganWajah(c);
 LAKU.push({c,fase,w,x,z,tangan,g:{ayun:1,condong:.045,goyang:1,fase,...g},arah,akting,kedip:kd,langkah:w>.8?.54:w>.69?.52:.50});return c;}
function bangun(S,cam,gl){const pm=new THREE.PMREMGenerator(gl);S.environment=pm.fromScene(new RoomEnvironment(),.04).texture;S.environmentIntensity=.16;S.background=new THREE.Color('#aed6f4');S.fog=new THREE.Fog('#d9e6ee',20,75);
 S.add(new THREE.HemisphereLight('#bcd2ff','#b59a84',.62));
 const d=new THREE.DirectionalLight('#ffdfae',4.1);d.position.set(-5.6,5.4,3.0);d.castShadow=true;d.shadow.mapSize.set(3072,3072);Object.assign(d.shadow.camera,{left:-7,right:7,top:8,bottom:-7,near:.5,far:30});d.shadow.bias=-.00025;d.shadow.normalBias=.018;d.shadow.radius=3;S.add(d);
 const f=new THREE.DirectionalLight('#dce8ff',.32);f.position.set(3,2,6);S.add(f);const r=new THREE.DirectionalLight('#ffdca0',1.8);r.position.set(4,4,-3);S.add(r);
 duniaSekolah(S);
 // Rio bicara dulu, lalu Nadia, lalu Vina; yang lain menoleh ke pembicara
 orang(S,CEWEK[0],-.82,Z0,{fase:.08,w:.66,g:{ayun:.85,goyang:1.15,condong:.035},tangan:[[1,3.6,4.85,.8]],warna:'#e0659a',kedip:[.7,2.9,4.6],akting:(t)=>{const b=omong(t,3.55,4.8),n=jendela(t,.3,3.4);return{k:[0,.06+.2*n+.12*jendela(t,3.5,5.2)+.3*Math.sin(t*15)*jendela(t,3.95,4.6),-.03*n],w:{buka:b*.6,lebar:1.15,senyum:1.2+.3*ss(4.5,4.9,t),gx:.5*n,pipi:.24}};}});
 orang(S,COWOK[0],.02,Z0+.28,{fase:.58,w:.86,g:{ayun:1.15,goyang:.8,condong:.06},tangan:[[1,.3,2.05,1]],warna:'#2b6f8f',kedip:[1.5,3.2],akting:(t)=>{const b=omong(t,.35,2.0),n=jendela(t,2.2,3.5),v=jendela(t,3.55,4.9);return{k:[.02*Math.sin(t*7)*jendela(t,.35,2.0),-.16*jendela(t,.4,2.1)+.22*n-.22*v,0],w:{buka:b*.75,lebar:1.1,senyum:1.25,gx:.5*n-.5*v,alis:.014*jendela(t,.35,2.0),pipi:.14}};}});
 orang(S,CEWEK[2],.86,Z0-.02,{fase:.31,w:.63,g:{ayun:.7,goyang:.9,condong:.03},tangan:[[-1,2.3,3.45,.75]],warna:'#6a4a9a',kedip:[.4,2.1,4.3],akting:(t)=>{const b=omong(t,2.3,3.4),n=1-jendela(t,2.2,3.5);return{k:[0,-.22*n-.06,.03*n],w:{buka:b*.6,lebar:1.1,senyum:1.2,gx:-.45*n,pipi:.22}};}});
 const diam=()=>({k:[0,0,0],w:{senyum:1.1}});
 orang(S,CEWEK[1],-1.6,-4.6,{fase:.62,w:.66,warna:'#4a8a5a',akting:diam});
 orang(S,COWOK[2],1.75,-4.9,{fase:.2,w:.7,warna:'#b85a2a',akting:diam});
 cam.fov=34;cam.updateProjectionMatrix();}
function Isi({frame}){const {gl,scene,camera}=useThree();const putar=useMemo(()=>{gl.toneMapping=THREE.NeutralToneMapping;gl.toneMappingExposure=.98;gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFSoftShadowMap;return scene.userData.putar||(bangun(scene,camera,gl),scene.userData.putar=simulasi(scene,camera));},[]);
 putar(frame);return null;}
const Jalan=()=>{const f=useCurrentFrame();return <AbsoluteFill><ThreeCanvas width={1080} height={1920} shadows gl={{antialias:true,preserveDrawingBuffer:true}}><Isi frame={f}/></ThreeCanvas>
 <Sinar/>
 <AbsoluteFill style={{background:'radial-gradient(ellipse at 50% 45%,transparent 62%,rgba(40,18,0,.24))'}}/></AbsoluteFill>};
registerRoot(()=><Composition id="Nyata" component={Jalan} durationInFrames={150} fps={30} width={1080} height={1920}/>);
