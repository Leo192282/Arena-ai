import React,{useLayoutEffect} from 'react';
import {useThree} from '@react-three/fiber';
import {useCurrentFrame,useVideoConfig} from 'remotion';
import {Atmosphere,OfflineEnvironment} from './Atmosphere';
import {IceStairTreadmill} from './IceStairTreadmill';
import {Explorer3D} from './Explorer3D';
import {PenguinThroneRoom} from './PenguinThroneRoom';
import {Effects3D,ContactShadow} from './Effects3D';
import {Box,type Vec} from './Primitives';
import {Scene1} from '../scenes/Scene1';import {Scene2} from '../scenes/Scene2';import {Scene3} from '../scenes/Scene3';import {Scene4} from '../scenes/Scene4';import {Scene5} from '../scenes/Scene5';import {Scene6} from '../scenes/Scene6';import {Scene7} from '../scenes/Scene7';import {Scene8} from '../scenes/Scene8';
import type {SceneTiming,Shot} from '../types';
const scenes=[Scene1,Scene2,Scene3,Scene4,Scene5,Scene6,Scene7,Scene8];
export function shotFor(scene:SceneTiming,frame:number,fps:number):Shot{return scenes[scene.id-1]({scene,frame,fps,p:frame/Math.max(1,scene.durationFrames-1)})}
function CameraRig({frame,position,target,fov}:{frame:number;position:Vec;target:Vec;fov:number}){const {camera}=useThree();useLayoutEffect(()=>{camera.position.set(...position);camera.lookAt(...target);if('fov'in camera){(camera as THREE.PerspectiveCamera).fov=fov}camera.updateProjectionMatrix()},[camera,frame,...position,...target,fov]);return null}
import * as THREE from 'three';
export function SceneWorld({scene}:{scene:SceneTiming}){const frame=useCurrentFrame(),{fps}=useVideoConfig(),s=shotFor(scene,frame,fps),p=s.pose.position;
 return <><CameraRig frame={frame} position={s.camera} target={s.target} fov={s.fov}/><OfflineEnvironment/><Atmosphere frame={frame}/>
 <ambientLight intensity={.22}/><hemisphereLight args={['#93C5FD','#3B0764',.55]}/><directionalLight color="#FFF3D6" position={[14,24,14]} intensity={2.4} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-26} shadow-camera-right={26} shadow-camera-top={26} shadow-camera-bottom={-26} shadow-camera-far={120} shadow-bias={-.0005} shadow-normalBias={.04}/><directionalLight color={scene.id>=7?'#FDE047':'#38BDF8'} position={[-14,12,-16]} intensity={1.7}/>
 <IceStairTreadmill offset={s.treadOffset} reveal={s.reveal} frame={frame}/>{s.showThrone&&<PenguinThroneRoom frame={frame} mode={s.tv} press={s.press}/>}
 {scene.id===6&&<group position={[0,.1,3]}>{[-1,0,1].map(x=><Box key={x} position={[x,.12,0]} size={[1.4,.35,1.8]} tex="snow"/>)}</group>}
 <ContactShadow position={[p[0],p[1]+.205,p[2]]}/><Explorer3D frame={frame} pose={s.pose}/><Effects3D frame={frame} origin={p} snowOnNose={s.snowOnNose} butter={s.butter} burst={s.burst}/>
 </>;
}
