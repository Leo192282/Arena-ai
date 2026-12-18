import React,{useMemo,useRef,useLayoutEffect} from 'react';
import * as THREE from 'three';
import {textures} from './textures';
import {BlockyCharacter} from './BlockyCharacter';
type Vec=[number,number,number];
const floorPositions:Vec[]=Array.from({length:121},(_,i)=>[i%11-5,-.5,Math.floor(i/11)-5] as Vec).filter(([x,,z])=>x!==0||z!==0);
const wallPositions:Vec[]=Array.from({length:45},(_,i)=>[i%9-4,Math.floor(i/9)+.5,-5.5] as Vec);
function VoxelField({coords,kind}:{coords:Vec[];kind:'dirt'|'stone'}){
 const ref=useRef<THREE.InstancedMesh>(null!);
 useLayoutEffect(()=>{const m=new THREE.Matrix4();coords.forEach((p,i)=>{m.makeTranslation(...p);ref.current.setMatrixAt(i,m)});ref.current.instanceMatrix.needsUpdate=true;ref.current.computeBoundingSphere()},[coords]);
 return <instancedMesh ref={ref} args={[undefined,undefined,coords.length]} receiveShadow><boxGeometry args={[1,1,1]}/><meshStandardMaterial map={textures[kind]} roughness={1}/></instancedMesh>;
}
function Block({p,s=[1,1,1],tex='dirt'}:{p:Vec;s?:Vec;tex?:'dirt'|'grass'|'stone'|'torch'}){return <mesh position={p} castShadow receiveShadow><boxGeometry args={s}/><meshStandardMaterial map={textures[tex]} roughness={1}/></mesh>}
function Sign(){const map=useMemo(()=>{const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d')!;ctx.fillStyle='#83512b';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#d0a15e';ctx.lineWidth=9;ctx.strokeRect(6,6,500,116);ctx.fillStyle='#fff1cb';ctx.font='bold 35px monospace';ctx.textAlign='center';ctx.fillText('DILARANG INJAK',256,51);ctx.fillText('RUMPUT!',256,101);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.NearestFilter;return t},[]);return <group position={[-2.9,1.3,-3.9]}><Block p={[0,-.3,0]} s={[.12,2,.12]}/><mesh position={[0,.5,.04]}><planeGeometry args={[2.2,.55]}/><meshStandardMaterial map={map}/></mesh></group>}
export const guardianPositions:Vec[]=[[-3,0,-1.8],[-2,0,-3.4],[2,0,-3.4],[3,0,-1.8],[-3,0,1.4],[3,0,1.4]];
export function UndergroundCity({frame,scene,progress}:{frame:number;scene:number;progress:number}){
 return <><color attach="background" args={['#1a1620']}/><fog attach="fog" args={['#1a1620',12,28]}/>
  <VoxelField coords={floorPositions} kind="dirt"/><Block p={[0,-.5,0]} tex="grass"/>
  <Block p={[0,.015,0]} s={[.98,.08,.98]} tex="grass"/>
  <VoxelField coords={wallPositions} kind="stone"/>
  {[-2.5,2.5].map(x=><group key={'backtorch'+x}><Block p={[x,2.45,-4.92]} s={[.16,.65,.15]} tex="torch"/><mesh position={[x,2.9,-4.88]}><boxGeometry args={[.24,.3,.23]}/><meshStandardMaterial color="#ffc46a" emissive="#ff7510" emissiveIntensity={1.3}/></mesh><pointLight position={[x,3,-4.3]} color="#ff9b3d" intensity={9+Math.sin(frame*.17+x)*1.5} distance={7}/></group>)}
  {[-4,4].flatMap(x=>[-4,0,4].map(z=><group key={`${x},${z}`}><Block p={[x,1.55,z]} s={[.75,3.1,.75]} tex="stone"/><Block p={[x,3.15,z]} s={[1.1,.35,1.1]} tex="stone"/><Block p={[x,2.4,z+.5]} s={[.16,.55,.16]} tex="torch"/><mesh position={[x,2.75,z+.5]}><boxGeometry args={[.22,.28,.22]}/><meshStandardMaterial color="#ffc46a" emissive="#ff7510" emissiveIntensity={1.3}/></mesh></group>))}
  <Sign/>
  <group position={[2.9,3,-4.35]}><Block p={[0,0,0]} s={[1.3,1.3,.2]} tex="stone"/><mesh position={[0,0,.12]}><circleGeometry args={[.48,20]}/><meshStandardMaterial color="#e7cf9d"/></mesh><mesh position={[0,0,.135]} rotation={[0,0,scene===3?-frame*.16:0]}><boxGeometry args={[.07,.77,.03]}/><meshStandardMaterial color="#3c2920"/></mesh></group>
  {guardianPositions.map((p,i)=>{const reveal=scene===6?Math.min(1,progress*2.5):0,ang=scene===2?Math.min(1,progress*3)*Math.PI:0;
   return <BlockyCharacter key={i} position={[p[0],p[1]+(reveal?Math.abs(Math.sin(frame*.2+i))*.15*reveal:0),p[2]]} rotation={[0,Math.atan2(-p[0],-p[2])+ang,0]} headRot={[0,0,0]} outfit={(['orange','pink','lime','purple','orange','pink'] as const)[i]} wearingDirtMask maskFlyProgress={reveal} expression={reveal?'derp':'angry'} leftArmRot={[0,0,reveal*1.2]} rightArmRot={[0,0,-reveal*1.2]} frame={frame}/>})}
 </>;
}
