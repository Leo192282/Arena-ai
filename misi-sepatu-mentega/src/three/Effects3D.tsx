import React,{useMemo} from 'react';
import * as THREE from 'three';
import {Box,type Vec} from './Primitives';
export function ContactShadow({position}:{position:Vec}){const map=useMemo(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d')!,g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(0,0,0,.48)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)},[]);return <mesh position={position} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[2,1.35]}/><meshBasicMaterial map={map} transparent depthWrite={false}/></mesh>}
export function Effects3D({frame,origin,snowOnNose=false,butter=false,burst=0}:{frame:number;origin:Vec;snowOnNose?:boolean;butter?:boolean;burst?:number}){return <>
 {butter&&<mesh position={[origin[0],origin[1]+.2,origin[2]-.1]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.65,18]}/><meshStandardMaterial color="#ffe67f" metalness={.15} roughness={.2}/></mesh>}
 {Array.from({length:20},(_,i)=>{const x=origin[0]+Math.sin(i*17)*4,y=origin[1]+1+((i*.73-frame*.025+20)%5),z=origin[2]+Math.cos(i*19)*3;return <mesh key={i} position={[x,y,z]}><boxGeometry args={[.09,.09,.09]}/><meshBasicMaterial color="#d9f6ff"/></mesh>})}
 {snowOnNose&&<mesh position={[origin[0],origin[1]+3.5-Math.min(1,frame/70)*.7,origin[2]+.5]}><octahedronGeometry args={[.11]}/><meshBasicMaterial color="#ffffff"/></mesh>}
 {burst>0&&Array.from({length:12},(_,i)=><Box key={'b'+i} position={[origin[0]+Math.sin(i*3)*burst*2,origin[1]+1.4+Math.cos(i*5)*burst,origin[2]+Math.sin(i*7)*burst]} size={[.12,.12,.12]} tex="snow"/>)}
 </>}
