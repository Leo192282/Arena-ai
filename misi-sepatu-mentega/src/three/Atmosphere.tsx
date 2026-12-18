import React,{useLayoutEffect,useMemo} from 'react';
import * as THREE from 'three';
import {useThree} from '@react-three/fiber';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import type {Vec} from './Primitives';
export function OfflineEnvironment(){const {gl,scene}=useThree();useLayoutEffect(()=>{const room=new RoomEnvironment(),generator=new THREE.PMREMGenerator(gl),result=generator.fromScene(room,.04);const old=scene.environment;scene.environment=result.texture;return()=>{scene.environment=old;result.dispose();generator.dispose();room.dispose()}},[gl,scene]);return null}
export function Glow({position,scale,color='#ffd35d',opacity=.65}:{position:Vec;scale:number;color?:string;opacity?:number}){const map=useMemo(()=>{const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d')!,g=ctx.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.17,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)},[]);return <sprite position={position} scale={[scale,scale,1]}><spriteMaterial map={map} color={color} transparent opacity={opacity} blending={THREE.AdditiveBlending} depthWrite={false}/></sprite>}
const vertex=`varying vec3 vWorld; void main(){ vWorld=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const fragment=`varying vec3 vWorld; void main(){float h=normalize(vWorld).y; vec3 night=vec3(.035,.06,.16);vec3 purple=vec3(.18,.05,.39);vec3 teal=vec3(.04,.28,.26);vec3 horizon=vec3(.48,.10,.28);vec3 c=mix(horizon,purple,smoothstep(-.35,.12,h));c=mix(c,teal,smoothstep(.05,.38,h)*.5);c=mix(c,night,smoothstep(.32,.85,h));gl_FragColor=vec4(c,1.);}`;
export function Atmosphere({frame}:{frame:number}){const stars=useMemo(()=>Array.from({length:58},(_,i)=>{const a=i*2.3999,r=30+(i%4)*7;return [Math.sin(a)*r,8+(i%13)*3,Math.cos(a)*r] as Vec}),[]);return <>
 <fog attach="fog" args={['#1E1B4B',26,115]}/><mesh><sphereGeometry args={[160,32,24]}/><shaderMaterial vertexShader={vertex} fragmentShader={fragment} side={THREE.BackSide} depthWrite={false}/></mesh>
 {stars.map((p,i)=><mesh key={i} position={p}><boxGeometry args={[.13,.13,.13]}/><meshBasicMaterial color={i%3?'#d3f2ff':'#ffe4e6'}/></mesh>)}
 {[0,1,2].map(i=><mesh key={i} position={[0,18+i*4,-35-i*3]} rotation={[.15,0,.08*Math.sin(i+frame*.004)]}><planeGeometry args={[100,4+i]}/><meshBasicMaterial color={i===1?'#4af5c2':'#9465fa'} transparent opacity={.07} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending}/></mesh>)}
 </>}
