import React,{useLayoutEffect,useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import {interpolate,spring,useCurrentFrame,useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {BlockyCharacter,type Expression} from './BlockyCharacter';
import {UndergroundCity} from './UndergroundCity';
import {CheeseWorld} from './CheeseWorld';
import type {Scene} from '../types';
type Vec=[number,number,number];
const clamp={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
const lerp=(a:number,b:number,t:number)=>a+(b-a)*Math.max(0,Math.min(1,t));
const mix=(a:Vec,b:Vec,t:number):Vec=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
function Camera({position,target}:{position:Vec;target:Vec}){const {camera}=useThree();useLayoutEffect(()=>{camera.position.set(...position);camera.lookAt(...target);camera.updateProjectionMatrix()},[camera,...position,...target]);return null}
function ContactShadow({position}:{position:Vec}){const tex=useMemo(()=>{const n=32,d=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,r=Math.sqrt(((x-15.5)/16)**2+((y-15.5)/16)**2);d[i]=d[i+1]=d[i+2]=0;d[i+3]=Math.round(Math.max(0,1-r)**2*130)}const t=new THREE.DataTexture(d,n,n);t.needsUpdate=true;return t},[]);return <mesh position={position} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[2.2,1.5]}/><meshBasicMaterial map={tex} transparent depthWrite={false}/></mesh>}
export function Story3D({story,scene}:{story:'statue'|'cheese';scene:Scene}){
 const rawFrame=useCurrentFrame(),{fps}=useVideoConfig(),id=scene.id,frame=story==='cheese'&&id===6?Math.min(rawFrame,scene.durationFrames-20):rawFrame,p=frame/Math.max(1,scene.durationFrames-1),t=frame/fps;
 const ease=spring({frame,fps,config:{damping:22,stiffness:65}}),walk=Math.sin(frame*.25),breath=Math.sin(frame*.09)*.025;
 let position:Vec=[0,0,0],rotation:Vec=[0,0,0],head:Vec=[breath,Math.sin(t*1.6)*.16,0],leftArm:Vec=[0,0,0],rightArm:Vec=[0,0,0],leftLeg:Vec=[0,0,0],rightLeg:Vec=[0,0,0],expression:Expression='normal',sweat=false,alert=false;
 let camera:Vec=[4,4.2,11],target:Vec=[0,1.55,0],guard=false,guardPos:Vec=[1.2,0,0],guardFly=0;
 if(story==='statue'){
  if(id===1){position=[0,0,lerp(2.3,.3,ease)];leftArm=[walk*.55,0,0];rightArm=[-walk*.55,0,0];leftLeg=[-walk*.6,0,0];rightLeg=[walk*.6,0,0];expression='happy';camera=mix([5,8,14],[3.6,4.1,9.2],p);target=[0,1.5,0]}
  if(id===2){position=[0,0,.2];leftLeg=[walk*.35,0,0];rightLeg=[-walk*.35,0,0];expression=p>.36?'panic':'normal';alert=p>.37&&p<.75;camera=mix([2.1,1.25,4.5],[2.5,3.5,5.8],Math.min(1,p*2));target=mix([0,.5,0],[0,2.6,0],Math.min(1,p*2))}
  if(id===3){expression='panic';sweat=true;leftArm=[0,0,1.35];rightArm=[0,0,-1.2];leftLeg=[-1.1,0,.15];rotation=[0,.18,Math.sin(frame*.8)*.025];camera=[3,3.4,8.3];target=[0,1.65,0]}
  if(id===4||id===5){position=[-.85,0,0];expression=id===5?'panic':'afraid';sweat=true;guard=true;guardPos=[lerp(2.8,.82,Math.min(1,p*2)),0,.02];camera=mix([3.7,3.25,8.2],[1.4,3.2,6.1],p*.7);target=[0,2.1,0];head=[0,.33,0];if(id===5){guardPos=[.8,0,0];guardFly=Math.min(1,Math.max(0,(p-.22)*3));rightArm=[0,0,-.7];}}
  if(id===6){expression='relief';position=[0,0,1];rightArm=[0,0,-2.25];head=[0,Math.sin(frame*.15)*.35,0];camera=mix([5,4,11],[3.8,5,14],p);target=[0,1.3,0]}
 }else{
  position=[0,-.4,0];
  if(id===1){expression='happy';head=[0,Math.sin(t*1.1)*.45,0];leftArm=[-.12,0,.1];camera=mix([5.8,6.2,14],[3.8,4.5,10],p);target=[0,1,0]}
  if(id===2){expression=p>.55?'panic':'hungry';head=[.24,Math.sin(t)*.08,0];leftArm=[-1.2,0,.35];rightArm=[-1.2,0,-.35];camera=[2.9,3.1,7];target=[0,1.35,0]}
  if(id===3){expression='panic';position=[Math.sin(frame*.12)*1.2,-.4,0];rotation=[0,Math.sin(frame*.12)*.3,Math.sin(frame*.55)*.05];leftArm=[walk,0,.5];rightArm=[-walk,0,-.5];leftLeg=[-walk*.8,0,0];rightLeg=[walk*.8,0,0];camera=[4+Math.sin(frame*.9)*.08,4,9];target=[0,1,0]}
  if(id===4){expression='afraid';sweat=true;position=[0,-2.8,4.65];rotation=[.06,0,0];leftArm=[2.15,0,.12];rightArm=[2.15,0,-.12];leftLeg=[walk*.55,0,0];rightLeg=[-walk*.55,0,0];camera=[6,2.4,10];target=[0,-1.15,3.7]}
  if(id===5){expression='afraid';sweat=true;position=[0,lerp(-2.8,-.4,Math.min(1,p*2)),lerp(4.65,3.1,Math.min(1,p*2))];head=[.4,0,0];leftArm=[-1.4,0,.4];rightArm=[-1.4,0,-.4];camera=mix([4,2.5,10],[7,5.7,14],p);target=mix([0,-.9,4],[0,.8,1.3],p)}
  if(id===6){expression='panic';position=[0,-.4,0];sweat=true;rightArm=[0,0,-.7];leftArm=[0,0,.7];const zoom=interpolate(p,[0,.42,.65,1],[0,1,1,0],clamp);camera=mix([3,3.6,8],[13,7,25],zoom);target=mix([0,1,0],[2,-1.7,0],zoom)}
 }
 return <><Camera position={camera} target={target}/><hemisphereLight args={['#bbc5ff','#51402a',.7]}/><ambientLight intensity={.38}/><directionalLight position={[-6,10,7]} intensity={3.1} color="#ffe5b0" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} shadow-camera-near={.5} shadow-camera-far={40} shadow-bias={-.0005}/><pointLight position={[4,4,-5]} intensity={22} color="#9455ff" distance={18}/><pointLight position={[1,4,7]} intensity={12} color="#def1ff" distance={15}/>
 {story==='statue'?<UndergroundCity frame={frame} scene={id} progress={p}/>:<CheeseWorld frame={frame} scene={id} progress={p}/>}
 <ContactShadow position={[position[0],story==='statue'?.006:-.393,position[2]]}/>
 <BlockyCharacter position={position} rotation={rotation} headRot={head} leftArmRot={leftArm} rightArmRot={rightArm} leftLegRot={leftLeg} rightLegRot={rightLeg} expression={expression} showSweat={sweat} alert={alert} frame={frame} look={id===4?Math.sin(frame*.1):0}/>
 {guard&&<BlockyCharacter position={guardPos} rotation={[0,-.4,0]} headRot={[id===5?Math.sin(frame*.7)*.25:-.13,-.45,0]} expression={guardFly>.3?'derp':'angry'} outfit="orange" wearingDirtMask maskFlyProgress={guardFly} leftArmRot={[0,0,guardFly*1.2]} rightArmRot={[0,0,-guardFly*1.2]} frame={frame}/>}
 </>;
}
