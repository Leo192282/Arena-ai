import { useAnimations, useGLTF } from '@react-three/drei';
import { useEffect, useMemo, Suspense, Component } from 'react';
import type { ReactNode } from 'react';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { PET_MODEL_URL } from '../../data/config';
import type { PetMood } from '../../types';
import { ProceduralPet } from './ProceduralPet';

function ExternalPet({url}:{url:string}) {
 const gltf=useGLTF(url);const scene=useMemo(()=>clone(gltf.scene),[gltf.scene]);
 const {actions,names}=useAnimations(gltf.animations,scene);
 useEffect(()=>{const action=actions.Idle || actions[names[0]];action?.reset().fadeIn(.2).play();return ()=>{action?.fadeOut(.2);};},[actions,names]);
 return <primitive object={scene} />;
}
class ModelBoundary extends Component<{children:ReactNode;fallback:ReactNode},{failed:boolean}>{
 state={failed:false};static getDerivedStateFromError(){return {failed:true};}
 render(){return this.state.failed?this.props.fallback:this.props.children;}
}
export function PetModel({mood}:{mood:PetMood}) {
 const fallback=<ProceduralPet mood={mood}/>;
 return PET_MODEL_URL ? <ModelBoundary fallback={fallback}><Suspense fallback={fallback}><ExternalPet url={PET_MODEL_URL}/></Suspense></ModelBoundary> : fallback;
}
