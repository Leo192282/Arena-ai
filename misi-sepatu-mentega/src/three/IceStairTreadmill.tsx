import React from 'react';
import {Box,type Vec} from './Primitives';
import {Glow} from './Atmosphere';
export const stepAt=(i:number):Vec=>[0,.4+i*.40,3-i*.67];
function Gear({position,angle}:{position:Vec;angle:number}){return <group position={position} rotation={[0,0,angle]}><mesh castShadow receiveShadow rotation={[0,Math.PI/2,0]}><torusGeometry args={[.8,.18,8,16]}/><meshStandardMaterial color="#496276" metalness={.7} roughness={.32}/></mesh><mesh castShadow receiveShadow rotation={[0,0,Math.PI/2]}><cylinderGeometry args={[.2,.2,.4,12]}/><meshStandardMaterial color="#e0ab35" metalness={.8} roughness={.2}/></mesh>{Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return <Box key={i} position={[0,Math.cos(a)*.86,Math.sin(a)*.86]} size={[.38,.29,.29]} tex="metal" rotation={[a,0,0]}/>})}</group>}
export function FakePortal({reveal}:{reveal:boolean}){const p=stepAt(19);return <group position={[0,p[1]+1.65,p[2]-.8]}>
 <mesh castShadow receiveShadow><torusGeometry args={[1.45,.18,10,32]}/><meshStandardMaterial color="#ffca55" emissive="#ffae12" emissiveIntensity={1.5} metalness={.8} roughness={.2}/></mesh>
 <mesh><circleGeometry args={[1.25,32]}/><meshBasicMaterial color="#ffe190" transparent opacity={.22} side={2}/></mesh><Glow position={[0,0,.1]} scale={5} color="#ffc355" opacity={.55}/>
 {reveal&&<><Box position={[-1.45,-.3,-.18]} size={[.22,3,.24]} tex="wood"/><Box position={[1.45,-.3,-.18]} size={[.22,3,.24]} tex="wood"/><Box position={[-1.35,.3,.20]} size={[.45,.14,.07]} tex="metal" rotation={[0,0,-.3]}/><Box position={[1.35,.3,.20]} size={[.45,.14,.07]} tex="metal" rotation={[0,0,.3]}/></>}
 <pointLight position={[0,0,1]} color="#ffcd55" intensity={15} distance={9}/>
 </group>}
export function IceStairTreadmill({offset,reveal,frame}:{offset:number;reveal:boolean;frame:number}){return <group>
 {Array.from({length:20},(_,i)=>{const j=((i-offset)%20+20)%20,p=stepAt(j);return <group key={i} position={p}><Box position={[0,0,0]} size={[5.5,.38,.68]} tex="ice" metalness={.2} roughness={.25}/><Box position={[0,.21,.32]} size={[5.5,.06,.05]} tex="snow" roughness={.25}/></group>})}
 <FakePortal reveal={reveal}/>
 {reveal&&<><Box position={[3,-.2,-3.2]} size={[.22,1,15]} tex="wood" rotation={[-.52,0,0]}/><Box position={[-3,-.2,-3.2]} size={[.22,1,15]} tex="wood" rotation={[-.52,0,0]}/>
 {[0,1,2,3].map(i=><Gear key={i} position={[3.1,.15+i*1.4,2-i*3]} angle={offset*.4+i*.5}/>)}
 <Box position={[3.5,.2,2]} size={[1.25,1,1]} tex="metal" metalness={.6}/><Box position={[5,.25,0]} size={[.13,.13,7]} tex="butter" rotation={[0,-.62,0]}/><Box position={[7.5,.25,-2.8]} size={[5,.13,.13]} tex="butter"/>
 {Array.from({length:5},(_,i)=>{const q=((frame*.04+i*1.2)%6);return <Box key={i} position={[3.2+q*.75,.42,2-q*.75]} size={[.16,.16,.16]} color="#66f9ff" emissive="#29eaff" emissiveIntensity={2}/>})}</>}
 </group>}
