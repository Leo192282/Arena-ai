import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { PetMood } from '../../types';

function Eye({x,eyes}:{x:number;eyes:React.RefObject<THREE.Group | null>}) {
 return <group ref={eyes} position={[x,2.05,.56]}>
  <mesh scale={[.17,.205,.09]}><sphereGeometry args={[1,24,16]}/><meshStandardMaterial color="#fffaf0" roughness={.38}/></mesh>
  <mesh position={[0,-.015,.078]} scale={[.09,.13,.04]}><sphereGeometry args={[1,20,16]}/><meshStandardMaterial color="#3e2c2b" roughness={.22}/></mesh>
  <mesh position={[-.024,.035,.115]}><sphereGeometry args={[.027,12,10]}/><meshBasicMaterial color="white"/></mesh>
 </group>;
}
export function ProceduralPet({mood='happy',mouthOpen=0}:{mood?:PetMood;mouthOpen?:number}) {
 const pet=useRef<THREE.Group>(null), left=useRef<THREE.Group>(null),right=useRef<THREE.Group>(null),tail=useRef<THREE.Group>(null);
 const tailCurve=useMemo(()=>new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(.4,.1,-.05),new THREE.Vector3(.68,.42,-.08),new THREE.Vector3(.56,.73,-.04)]),[]);
 useFrame(({clock})=>{const t=clock.elapsedTime;if(pet.current){pet.current.position.y=Math.sin(t*2)*.025;pet.current.rotation.z=Math.sin(t*1.1)*.025;}
  if(tail.current)tail.current.rotation.z=Math.sin(t*2)*.18;
  // Brief blink every 3.8 seconds, not a permanently closed eye.
  const p=t%3.8;const blink=p<.15?1-.94*Math.sin(Math.PI*p/.15):1;
  if(left.current)left.current.scale.y=blink;if(right.current)right.current.scale.y=blink;
 });
 const fur='#f2c294',cream='#fff0dc';
 return <group ref={pet}>
  <group ref={tail} position={[.45,.55,-.3]}><mesh><tubeGeometry args={[tailCurve,32,.10,10,false]}/><meshStandardMaterial color={fur} roughness={.85}/></mesh></group>
  <mesh castShadow position={[0,.85,0]} scale={[.55,.72,.38]}><sphereGeometry args={[1,32,24]}/><meshStandardMaterial color={fur} roughness={.85}/></mesh>
  <mesh position={[0,.82,.345]} scale={[.36,.45,.06]}><sphereGeometry args={[1,24,20]}/><meshStandardMaterial color={cream}/></mesh>
  {[-1,1].map(s=><group key={s}>
   <mesh castShadow position={[s*.45,.93,.04]} rotation={[0,0,s*.34]} scale={[.16,.43,.16]}><sphereGeometry args={[1,24,16]}/><meshStandardMaterial color={fur}/></mesh>
   <mesh castShadow position={[s*.27,.18,.15]} scale={[.27,.20,.35]}><sphereGeometry args={[1,24,16]}/><meshStandardMaterial color={fur}/></mesh>
   <mesh position={[s*.27,.18,.45]} scale={[.14,.09,.035]}><sphereGeometry args={[1,20,12]}/><meshStandardMaterial color="#f3a59b"/></mesh>
   <mesh castShadow position={[s*.47,2.42,0]} rotation={[0,0,-s*.25]}><coneGeometry args={[.27,.62,4]}/><meshStandardMaterial color={fur}/></mesh>
   <mesh position={[s*.47,2.42,.20]} rotation={[0,0,-s*.25]}><coneGeometry args={[.15,.36,4]}/><meshStandardMaterial color="#e99b91"/></mesh>
  </group>)}
  <mesh castShadow position={[0,1.92,0]} scale={[.73,.65,.58]}><sphereGeometry args={[1,36,24]}/><meshStandardMaterial color={fur} roughness={.82}/></mesh>
  <Eye x={-.27} eyes={left}/><Eye x={.27} eyes={right}/>
  <mesh position={[0,1.75,.56]} scale={[.29,.18,.1]}><sphereGeometry args={[1,24,16]}/><meshStandardMaterial color={cream}/></mesh>
  <mesh position={[0,1.84,.665]} rotation={[Math.PI,0,0]}><coneGeometry args={[.065,.09,3]}/><meshStandardMaterial color="#c87f76"/></mesh>
  <mesh position={[0,1.70,.665]} scale={[.052,Math.max(.01,Math.min(.14,mouthOpen*.14)),.012]}><sphereGeometry args={[1,16,12]}/><meshStandardMaterial color="#815454"/></mesh>
  <mesh position={[0,1.71,.66]} rotation={[0,0,Math.PI]}><torusGeometry args={[.085,.012,8,20,Math.PI]}/><meshStandardMaterial color="#765555"/></mesh>
  {[-1,1].map(s=><group key={s}>{[-1,0,1].map((n)=><mesh key={n} position={[s*.37,1.76+n*.065,.51]} rotation={[0,0,s*n*.13]}><boxGeometry args={[.28,.012,.012]}/><meshStandardMaterial color="#ac8971"/></mesh>)}</group>)}
  {(mood==='hungry'||mood==='sad'||mood==='sleepy')&&<mesh position={[0,2.35,.51]}><sphereGeometry args={[.035,12,8]}/><meshStandardMaterial color="#e99b91"/></mesh>}
 </group>;
}
