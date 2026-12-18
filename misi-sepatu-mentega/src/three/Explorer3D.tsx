import React from 'react';
import {Box,type Vec} from './Primitives';
import {blinkFactor,breathCycle,secondaryWave,squashStretch} from './animUtils';
export type Face='happy'|'confused'|'panic'|'scream'|'determined'|'sneeze'|'dizzy'|'sigh';
export type Pose={position:Vec;rotation?:Vec;hip?:number;torso?:number;head?:Vec;leftArm?:number;rightArm?:number;leftArmZ?:number;rightArmZ?:number;leftElbow?:number;rightElbow?:number;leftThigh?:number;rightThigh?:number;leftKnee?:number;rightKnee?:number;scaleAmount?:number;face?:Face;sweat?:boolean;dizzy?:boolean;alert?:boolean;lookX?:number;lookY?:number;wind?:number};
export function Explorer3D({frame,pose}:{frame:number;pose:Pose}){
 const {position,rotation=[0,0,0],hip=0,torso=0,head=[0,0,0],leftArm=0,rightArm=0,leftArmZ=0,rightArmZ=0,leftElbow=.15,rightElbow=.15,leftThigh=0,rightThigh=0,leftKnee=0,rightKnee=0,scaleAmount=0,face='happy',sweat=false,dizzy=false,alert=false,lookX=0,lookY=0,wind=0}=pose;
 const blink=Math.max(.08,blinkFactor(frame)),open=['panic','scream','sneeze','dizzy'].includes(face),brow=face==='determined'?-.24:open?.25:0,breath=breathCycle(frame);
 return <group position={position} rotation={rotation} scale={squashStretch(scaleAmount)}>
  <group position={[0,1.16+hip,0]}>
   <group rotation={[0,torso,0]} scale={[1,1+breath,1]}>
    <Box position={[0,.6,0]} size={[.78,1.2,.42]} tex="jacket"/><Box position={[0,.24,.222]} size={[.77,.13,.035]} tex="pants"/><Box position={[0,.24,.247]} size={[.17,.15,.035]} tex="gold" metalness={.8} roughness={.2}/>
    {[-1,1].map(side=><React.Fragment key={side}><Box position={[side*.22,.65,.225]} size={[.23,.25,.04]} tex="jacket"/><Box position={[side*.22,.77,.25]} size={[.23,.04,.03]} tex="pants"/></React.Fragment>)}
    <Box position={[0,.64,-.34]} size={[.69,.82,.28]} tex="pants"/><Box position={[0,.72,-.50]} size={[.53,.39,.1]} tex="wood"/><Box position={[0,1.13,0]} size={[.88,.16,.49]} tex="scarf"/>
    {[-1,1].map(side=><group key={side} position={[side*.58,1.12,0]} rotation={[side<0?leftArm:rightArm,0,side<0?leftArmZ:rightArmZ]}><Box position={[0,-.3,0]} size={[.38,.60,.4]} tex="jacket"/><group position={[0,-.6,0]} rotation={[side<0?leftElbow:rightElbow,0,0]}><Box position={[0,-.25,0]} size={[.35,.50,.37]} tex="jacket"/><Box position={[0,-.52,0]} size={[.36,.15,.38]} tex="scarf"/><Box position={[0,-.64,0]} size={[.36,.18,.36]} tex="skin"/></group></group>)}
    {[0,1].map(i=><group key={i} position={[i?.17:-.13,1.13,-.26]} rotation={[.6+wind*.6+secondaryWave(frame,i*7,.20,.13),0,i?.12:-.1]}><Box position={[0,-.25,0]} size={[.22,.5,.12]} tex="scarf"/><group position={[0,-.48,0]} rotation={[secondaryWave(frame,9+i*4,.3,.13)+wind*.2,0,0]}><Box position={[0,-.22,0]} size={[.22,.46,.11]} tex="scarf"/></group></group>)}
    <group position={[0,1.2,0]} rotation={head}>
     <Box position={[0,.39,0]} size={[.78,.78,.78]} tex="skin"/><Box position={[0,.78,0]} size={[.80,.15,.80]} tex="hair"/><Box position={[0,.68,.35]} size={[.8,.17,.13]} tex="hair"/><Box position={[.19,.88,-.08]} size={[.22,.14,.27]} tex="hair"/><Box position={[0,.72,.426]} size={[.70,.11,.05]} tex="pants"/>{[-1,1].map(side=><React.Fragment key={side}><Box position={[side*.18,.72,.46]} size={[.23,.13,.06]} tex="metal" metalness={.65} roughness={.25}/><Box position={[side*.18,.72,.50]} size={[.15,.075,.035]} color="#326a7b" metalness={.65} roughness={.15}/></React.Fragment>)}
     {[-1,1].map(side=><React.Fragment key={side}><Box position={[side*.40,.38,0]} size={[.08,.18,.18]} tex="skin"/><Box position={[side*.19,.46,.398]} size={[.22,(open?.2:.15)*blink,.03]} color="#f9fbff"/><Box position={[side*.19+lookX*.04,.45+lookY*.025,.421]} size={[.075,.105*blink,.025]} color="#203d67"/><Box position={[side*.17+lookX*.04,.49+lookY*.025,.438]} size={[.025,.025*blink,.01]} color="#fffdf0"/><Box position={[side*.19,.61,.412]} size={[.24,.05,.035]} tex="hair" rotation={[0,0,brow*side]}/><Box position={[side*.30,.27,.403]} size={[.11,.06,.02]} color="#c77971"/></React.Fragment>)}
     <Box position={[0,.32,.43]} size={[.105,.13,.08]} tex="skin"/><Box position={[0,.18,.405]} size={[open?.24:.19,open?.16:.045,.03]} color="#422b2a"/>
     {sweat&&[0,1,2].map(i=><mesh key={i} position={[.48+i*.08,.72-((frame*.025+i*.25)%1)*.7,.20]} scale={[.055,.09,.045]}><sphereGeometry args={[1,8,6]}/><meshStandardMaterial color="#66d8ff" emissive="#1677a6" emissiveIntensity={.6}/></mesh>)}
     {alert&&<group position={[0,1.05,0]}><Box position={[0,.16,0]} size={[.12,.38,.1]} color="#ff3d42" emissive="#dd2020" emissiveIntensity={.8}/><Box position={[0,-.1,0]} size={[.12,.12,.1]} color="#ff3d42"/></group>}
     {dizzy&&[0,1,2,3].map(i=><mesh key={i} position={[Math.sin(frame*.10+i*1.57)*.6,1.1,Math.cos(frame*.10+i*1.57)*.3]} rotation={[0,0,frame*.08+i]}><octahedronGeometry args={[.11]}/><meshStandardMaterial color="#ffe046" emissive="#bd8100" emissiveIntensity={.7}/></mesh>)}
    </group>
   </group>
   {[-1,1].map(side=><group key={side} position={[side*.2,0,0]} rotation={[side<0?leftThigh:rightThigh,0,0]}><Box position={[0,-.27,0]} size={[.38,.55,.4]} tex="pants"/><group position={[0,-.55,0]} rotation={[side<0?leftKnee:rightKnee,0,0]}><Box position={[0,-.25,0]} size={[.36,.50,.38]} tex="pants"/><Box position={[0,-.52,.09]} size={[.43,.28,.62]} tex="butter" roughness={.28}/><Box position={[side*.11,-.38,.2]} size={[.12,.09,.14]} tex="butter" roughness={.25}/></group></group>)}
  </group>
 </group>;
}
