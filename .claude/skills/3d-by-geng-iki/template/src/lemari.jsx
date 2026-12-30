// Lembar uji baju: satu cewek dan satu cowok di tiap jenis adegan.
import React,{useMemo} from 'react';
import {registerRoot,Still,AbsoluteFill,staticFile,delayRender,continueRender} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {THREE} from './util';
import {CEWEK,COWOK,tokoh} from './tokoh';
import {busana} from './busana';
const h=delayRender('font');new FontFace('F',`url(${staticFile('f.woff2')})`,{weight:'700'}).load().then(f=>{document.fonts.add(f);continueRender(h)});
const SET=[['Sekolah Senin','sekolah',{hari:'senin'}],['Sekolah Jumat','sekolah',{hari:'jumat'}],['Olahraga','olahraga'],['Di rumah','rumah'],['Mengaji','ibadah'],['Pesta','pesta'],['Tidur','tidur'],['SD','sekolah',{jenjang:'sd'}]];
const POS=(i)=>[(i%2?1:-1)*1.6,[9,6,3,0][Math.floor(i/2)]];
function Isi(){const {gl,scene:S,camera:cam}=useThree();useMemo(()=>{gl.toneMapping=THREE.NeutralToneMapping;gl.toneMappingExposure=.98;
 S.environment=new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment(),.04).texture;S.environmentIntensity=.3;S.background=new THREE.Color('#f1e6d2');
 S.add(new THREE.HemisphereLight('#dfeaff','#b9a390',1));const d=new THREE.DirectionalLight('#ffe9c4',2.6);d.position.set(-3,4,6);S.add(d);
 SET.forEach(([,a,op],i)=>{const[x,y]=POS(i);[CEWEK[0],COWOK[0]].forEach((t,j)=>{const c=tokoh(busana(t,a,op));c.G.position.set(x+(j?.46:-.46),y,0);c.wajah({senyum:1.1,pipi:.18});S.add(c.G);});});
 cam.fov=22;cam.position.set(0,5.65,31.5);cam.lookAt(0,5.65,0);cam.updateProjectionMatrix();},[]);return null;}
const Lemari=()=>{const tinggi=2*31.5*Math.tan(11*Math.PI/180);return <AbsoluteFill><ThreeCanvas width={1080} height={1920} gl={{antialias:true,preserveDrawingBuffer:true}}><Isi/></ThreeCanvas>
 {SET.map(([n],i)=>{const[x,y]=POS(i),px=1920/tinggi;return <div key={n} style={{position:'absolute',left:540+x*px-200,width:400,top:960-(y-5.65)*px+2,textAlign:'center',font:'700 36px F',color:'#4a3526'}}>{n}</div>})}</AbsoluteFill>};
registerRoot(()=><Still id="Lemari" component={Lemari} width={1080} height={1920}/>);
