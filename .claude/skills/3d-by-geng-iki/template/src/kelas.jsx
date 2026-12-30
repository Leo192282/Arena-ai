import React,{useMemo} from 'react';
import {registerRoot,Still,AbsoluteFill,staticFile,delayRender,continueRender} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {THREE,M,mesh,tex,blok,rnd,reseed} from './util';
import {CEWEK,COWOK,tokoh} from './tokoh';
import {busana,adeganDari} from './busana';
const h=delayRender('font');new FontFace('F',`url(${staticFile('f.woff2')})`,{weight:'700'}).load().then(f=>{document.fonts.add(f);continueRender(h)});
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const kotakW=(S,w,hh,d,c,x,y,z,r=.012)=>blok(S,w,hh,d,r,typeof c==='string'?M(c,{roughness:.75}):c,x,y,z);
const bidang=(S,w,hh,t,x,y,z)=>mesh(new THREE.PlaneGeometry(w,hh),M('#fff',{map:t,roughness:.85}),S,x,y,z);
function ruang(S){reseed(4);
 const lantai=tex(512,512,(x,w,hh)=>{x.fillStyle='#b9b2a6';x.fillRect(0,0,w,hh);for(let i=0;i<4;i++)for(let j=0;j<4;j++){const v=196+rnd()*18;x.fillStyle=`rgb(${v+8},${v},${v-12})`;x.fillRect(i*128+3,j*128+3,122,122);}for(let i=0;i<2500;i++){x.fillStyle=`rgba(90,70,55,${rnd()*.25})`;x.fillRect(rnd()*w,rnd()*hh,2,2);}},7,7);
 const l=bidang(S,14,14,lantai,0,0,0);l.rotation.x=-Math.PI/2;
 const Z=-3.7;kotakW(S,12,5,.1,'#eee6d2',0,2.5,Z-.06);kotakW(S,12,.95,.04,'#c9764f',0,.475,Z);kotakW(S,12,.06,.07,'#f6efe0',0,.98,Z);
 // papan tulis
 const papan=tex(1024,512,(x,w,hh)=>{x.fillStyle='#2f5a47';x.fillRect(0,0,w,hh);x.fillStyle='#f4f1e6';x.font='bold 62px F, sans-serif';x.textAlign='left';x.fillText('Bahasa Indonesia',60,100);x.font='bold 48px F, sans-serif';x.fillText('Tulislah cerita tentang',60,230);x.fillText('cita-citamu!',60,300);x.textAlign='right';x.fillText('Senin',w-60,100);
   x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=4;x.beginPath();x.moveTo(60,130);x.lineTo(560,130);x.stroke();});
 kotakW(S,2.5,1.45,.06,'#8a5a32',.36,2.33,Z+.04);bidang(S,2.36,1.31,papan,.36,2.33,Z+.075);kotakW(S,2.5,.05,.12,'#8a5a32',.36,1.58,Z+.09);
 for(const[x,c]of[[-.5,'#fff'],[-.35,'#ffd45c'],[.6,'#fff']])kotakW(S,.11,.025,.025,c,x+.36,1.62,Z+.11);
 // jendela berkusen hijau
 for(const x of[-2.35,2.35]){kotakW(S,1.35,1.65,.07,'#2f7a64',x,2.05,Z+.03);for(const dx of[-.31,.31])for(const dy of[-.38,.38]){kotakW(S,.54,.68,.02,M('#cfeafa',{roughness:.2,emissive:'#9fcbe6',emissiveIntensity:.35}),x+dx,2.05+dy,Z+.07);}}
 // jam & bendera
 const jam=mesh(new THREE.CylinderGeometry(.17,.17,.05,40),M('#fbf8ee'),S,1.15,3.36,Z+.05);jam.rotation.x=Math.PI/2;mesh(new THREE.TorusGeometry(.17,.022,12,40),M('#2b2b30'),S,1.15,3.36,Z+.08);kotakW(S,.018,.11,.01,'#222',1.15,3.41,Z+.085,.004);kotakW(S,.085,.018,.01,'#222',1.19,3.36,Z+.085,.004);
 kotakW(S,.03,2.1,.03,'#8a5a32',-2.6,1.05,Z+.3);kotakW(S,.5,.17,.02,'#d63a32',-2.34,2.0,Z+.3);kotakW(S,.5,.17,.02,'#f7f4ee',-2.34,1.83,Z+.3);
 // dinding samping kiri
 kotakW(S,.1,5,9,'#e8dfc8',-3.6,2.5,0);for(const z of[-2.4,-.6,1.2]){kotakW(S,.06,1.6,1.25,'#2f7a64',-3.53,2.05,z);kotakW(S,.02,1.42,1.08,M('#d8f0fc',{emissive:'#b5dbf2',emissiveIntensity:.5}),-3.49,2.05,z);kotakW(S,.03,1.45,.05,'#2f7a64',-3.47,2.05,z);}}
function meja(S,x,z){const kayu=M('#b9773f',{roughness:.55,map:tex(256,256,(c,w,hh)=>{c.fillStyle='#e9d3b4';c.fillRect(0,0,w,hh);for(let i=0;i<90;i++){c.strokeStyle=`rgba(120,70,30,${.1+rnd()*.25})`;c.lineWidth=1+rnd()*3;const y=rnd()*hh;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(w*.3,y+rnd()*14-7,w*.7,y+rnd()*14-7,w,y);c.stroke();}})});
 const besi=M('#3f4a55',{roughness:.45,metalness:.4});
 kotakW(S,1.05,.06,.56,kayu,x,.925,z+.52,.018);kotakW(S,.95,.13,.025,kayu,x,.83,z+.76);
 for(const dx of[-.47,.47])for(const dz of[.3,.74])kotakW(S,.045,.9,.045,besi,x+dx,.45,z+dz);
 // kursi
 kotakW(S,.56,.055,.42,kayu,x,.56,z-.04,.016);kotakW(S,.54,.2,.035,kayu,x,1.02,z-.27,.014);
 for(const dx of[-.25,.25]){kotakW(S,.04,.54,.04,besi,x+dx,.27,z+.13);kotakW(S,.04,1.1,.04,besi,x+dx,.55,z-.245);}}
// rok tidak ikut menekuk: saat duduk diganti kain yang menutup paha
function pangku(c,o){const r=c.G.getObjectByName('rok');if(!r)return;r.visible=false;const m=M(o.rok,{roughness:.9});blok(c.G,.5,.21,.42,.09,m,0,.72,.14);if(o.rokPanjang)blok(c.G,.52,.5,.25,.09,m,0,.49,.34);}
// cari sudut lengan supaya pergelangan tepat di titik sasaran
function jangkau(c,s,T){const u=c['lengan'+s],f=c['siku'+s],t=c['tangan'+s],P=V(0,0,0);let best=[-.45,0,s*.12,-1],e=1e9;reseed(77+s);
 const coba=(q)=>{u.rotation.set(q[0],q[1],q[2]);f.rotation.set(q[3],0,0);c.G.updateMatrixWorld(true);t.getWorldPosition(P);return P.distanceTo(T)+.012*(Math.abs(q[1])+Math.abs(q[2]-s*.12));};
 for(let i=0;i<2500;i++){const k=i<900?.7:i<1800?.2:.05,q=best.map(v=>v+(rnd()-.5)*k*2);q[0]=Math.max(-1.3,Math.min(.2,q[0]));q[1]=Math.max(-.8,Math.min(.8,q[1]));q[2]=Math.max(-.5,Math.min(.5,q[2]));q[3]=Math.max(-2,Math.min(-.2,q[3]));const d=coba(q);if(d<e){e=d;best=q;}}
 coba(best);}
function duduk(S,asli,x,z,{menunduk=.24,miring=.05,utama=false}={}){const o=busana(asli,adeganDari('menulis di sekolah'),{hari:'senin',jenjang:'sma'}),c=tokoh(o);pangku(c,o);c.G.position.set(x,0,z);S.add(c.G);meja(S,x,z);
 for(const s of[-1,1]){c['kaki'+s].rotation.set(-1.52,0,s*.04);c['betis'+s].rotation.x=1.47;}
 c.badan.rotation.x=.07;c.G.updateMatrixWorld(true);
 jangkau(c,-1,V(x-.1,1.035,z+.37));jangkau(c,1,V(x+.19,.99,z+.39));
 c.genggam(-1,.72);c.genggam(1,.08);c['tangan-1'].rotation.set(-.12,.45,0);c['tangan1'].rotation.set(-.18,1.45,0);
 c.kepala.rotation.set(menunduk,-.06,miring);c.wajah({senyum:utama?1.2:1,gy:1,gx:-.3,kelopak:.16,pipi:.22});c.G.updateMatrixWorld(true);
 // pensil: ujungnya menyentuh kertas tepat di bawah jari
 const J=V(0,0,0);c['jari-1'][0][1].getWorldPosition(J);const ujung=V(J.x+.015,.966,J.z+.035),arah=V(-.3,.86,-.4).normalize(),p=new THREE.Group();p.position.copy(ujung);p.quaternion.setFromUnitVectors(V(0,1,0),arah);S.add(p);
 mesh(new THREE.ConeGeometry(.014,.04,6),M('#e8c39a'),p,0,.02,0).rotation.x=Math.PI;mesh(new THREE.ConeGeometry(.005,.014,6),M('#222'),p,0,.006,0).rotation.x=Math.PI;
 mesh(new THREE.CylinderGeometry(.014,.014,.2,6),M('#f2b632',{roughness:.4}),p,0,.14,0);mesh(new THREE.CylinderGeometry(.0148,.0148,.02,12),M('#b9bcc2',{metalness:.7,roughness:.3}),p,0,.25,0);mesh(new THREE.CylinderGeometry(.014,.014,.028,12),M('#e56a7a'),p,0,.274,0);
 // buku tulis
 const hal=(isi)=>tex(512,640,(k,w,hh)=>{k.fillStyle='#fdfcf6';k.fillRect(0,0,w,hh);k.strokeStyle='#9fc0e0';k.lineWidth=3;for(let y=90;y<hh;y+=52){k.beginPath();k.moveTo(0,y);k.lineTo(w,y);k.stroke();}k.strokeStyle='#e58a8a';k.beginPath();k.moveTo(58,0);k.lineTo(58,hh);k.stroke();
   k.fillStyle='#27304a';k.font='bold 40px F, sans-serif';isi.forEach((t,i)=>k.fillText(t,76,136+i*52));});
 const buku=new THREE.Group();buku.position.set(x-.02,.958,z+.5);buku.rotation.y=-.1;S.add(buku);kotakW(buku,.47,.008,.33,'#3a6ea8',0,-.002,0,.003);
 for(const[dx,isi]of[[-.112,['rajin belajar','dan suatu hari','nanti aku akan','...']],[.112,['Cita-citaku','Aku ingin jadi','dokter. Aku','akan']]]){const hl=bidang(buku,.218,.31,hal(isi),dx,.0035,0);hl.rotation.set(-Math.PI/2,0,Math.PI);}
 return c;}
function bangun(S,cam,gl){const pm=new THREE.PMREMGenerator(gl);S.environment=pm.fromScene(new RoomEnvironment(),.04).texture;S.environmentIntensity=.28;S.background=new THREE.Color('#e8dfc8');
 S.add(new THREE.HemisphereLight('#dfeaff','#b9a390',.95));
 const d=new THREE.DirectionalLight('#ffe9c4',2.9);d.position.set(-3.2,4.8,3.8);d.castShadow=true;d.shadow.mapSize.set(2048,2048);Object.assign(d.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:.5,far:25});d.shadow.bias=-.0002;d.shadow.normalBias=.02;d.shadow.radius=6;d.shadow.blurSamples=10;S.add(d);
 const f=new THREE.DirectionalLight('#eef3ff',.55);f.position.set(2.5,2,5);S.add(f);const r=new THREE.DirectionalLight('#ffe6bd',1.1);r.position.set(3.5,3.5,-2);S.add(r);
 ruang(S);
 duduk(S,CEWEK[0],0,0,{utama:true});
 duduk(S,COWOK[0],-.98,-1.8,{menunduk:.3,miring:-.04});duduk(S,CEWEK[1],1.15,-1.85,{menunduk:.28});
 // alat tulis di meja utama
 kotakW(S,.2,.05,.075,'#e85d75',.36,.983,.62);kotakW(S,.07,.035,.045,'#f7f4ee',.37,.975,.45);kotakW(S,.035,.036,.047,'#4aa3df',.39,.976,.45,.005);
 cam.fov=40;cam.position.set(-1.05,2.35,4.25);cam.lookAt(0,1.38,-.15);cam.updateProjectionMatrix();}
function Isi(){const {gl,scene,camera}=useThree();useMemo(()=>{gl.toneMapping=THREE.NeutralToneMapping;gl.toneMappingExposure=.98;gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.VSMShadowMap;bangun(scene,camera,gl);},[]);return null;}
const Kelas=()=><AbsoluteFill><AbsoluteFill style={{filter:'saturate(1.02) contrast(1.05)'}}><ThreeCanvas width={1080} height={1920} shadows gl={{antialias:true,preserveDrawingBuffer:true}}><Isi/></ThreeCanvas></AbsoluteFill>
 <AbsoluteFill style={{background:'radial-gradient(ellipse at 50% 45%,transparent 60%,rgba(40,18,0,.28))'}}/></AbsoluteFill>;
registerRoot(()=><Still id="Kelas" component={Kelas} width={1080} height={1920}/>);
