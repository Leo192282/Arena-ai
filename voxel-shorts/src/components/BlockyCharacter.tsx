import React from 'react';
import {textures,type TextureKind} from './textures';
type Vec=[number,number,number];
export type Expression='normal'|'happy'|'panic'|'angry'|'derp'|'hungry'|'afraid'|'relief';
export type CharacterProps={position?:Vec;rotation?:Vec;headRot?:Vec;leftArmRot?:Vec;rightArmRot?:Vec;leftLegRot?:Vec;rightLegRot?:Vec;expression?:Expression;wearingDirtMask?:boolean;maskFlyProgress?:number;showSweat?:boolean;alert?:boolean;outfit?:TextureKind;look?:number;frame?:number;scale?:number};
function Cube({position,size,tex,color,rotation,emissive}:{position:Vec;size:Vec;tex?:TextureKind;color?:string;rotation?:Vec;emissive?:string}){return <mesh position={position} rotation={rotation} castShadow receiveShadow><boxGeometry args={size}/><meshStandardMaterial map={tex?textures[tex]:undefined} color={color??'#ffffff'} roughness={.9} emissive={emissive??'#000000'} emissiveIntensity={.4}/></mesh>}
export function BlockyCharacter({position=[0,0,0],rotation=[0,0,0],headRot=[0,0,0],leftArmRot=[0,0,0],rightArmRot=[0,0,0],leftLegRot=[0,0,0],rightLegRot=[0,0,0],expression='normal',wearingDirtMask=false,maskFlyProgress=0,showSweat=false,alert=false,outfit='shirt',look=0,frame=0,scale=1}:CharacterProps){
 const wide=['panic','afraid','derp'].includes(expression),mouth=wide?.13:expression==='happy'||expression==='relief'?.06:.045;
 return <group position={position} rotation={rotation} scale={scale}>
  <group position={[0,1.2,0]}><Cube position={[0,.6,0]} size={[.8,1.2,.4]} tex={outfit}/><Cube position={[0,1.13,.208]} size={[.38,.075,.025]} color="#155b6b"/><Cube position={[0,.13,.208]} size={[.78,.045,.02]} color="#177a88"/>
   {[-1,1].map(side=><group key={side} position={[side*.6,1.2,0]} rotation={side<0?leftArmRot:rightArmRot}><Cube position={[0,-.6,0]} size={[.4,1.2,.4]} tex={outfit}/><Cube position={[0,-.91,0]} size={[.405,.55,.405]} tex="skin"/><Cube position={[0,-.63,.207]} size={[.4,.06,.02]} color="#147f88"/></group>)}
  </group>
  {[-1,1].map(side=><group key={side} position={[side*.2,1.2,0]} rotation={side<0?leftLegRot:rightLegRot}><Cube position={[0,-.6,0]} size={[.4,1.2,.4]} tex="pants"/><Cube position={[0,-1.09,.015]} size={[.405,.25,.44]} tex="shoe"/><Cube position={[0,-1.19,.02]} size={[.41,.08,.45]} color="#252630"/><Cube position={[0,-.2,.207]} size={[.38,.06,.02]} color="#25275c"/></group>)}
  <group position={[0,2.4,0]} rotation={headRot}>
   <Cube position={[0,.4,0]} size={[.8,.8,.8]} tex="skin"/><Cube position={[0,.78,0]} size={[.81,.13,.81]} tex="hair"/><Cube position={[0,.65,-.36]} size={[.81,.34,.09]} tex="hair"/>
   {[-1,1].map(side=><React.Fragment key={side}><Cube position={[side*.405,.43,0]} size={[.075,.20,.19]} tex="skin"/><Cube position={[side*.19,.46,.407]} size={[.21,wide?.19:.13,.035]} color="#f6f7ef"/><Cube position={[side*.19+look*.04,.45,.43]} size={[.075,wide?.12:.10,.02]} color={expression==='derp'?'#3858ae':'#31357c'}/><Cube position={[side*.19,.61,.424]} size={[.23,.047,.035]} color="#50372d" rotation={[0,0,(expression==='angry'?-side:expression==='panic'?side:0)*.3]}/></React.Fragment>)}
   <Cube position={[0,.31,.44]} size={[.11,.12,.09]} tex="skin"/><Cube position={[0,.20,.409]} size={[.24,mouth,.03]} color="#492924"/>
   {wearingDirtMask&&<group position={[maskFlyProgress*.6,maskFlyProgress*2.2,maskFlyProgress*.25]} rotation={[maskFlyProgress*3,maskFlyProgress*2,maskFlyProgress*2]}><Cube position={[0,.88,0]} size={[.95,.12,.95]} tex="dirt"/><Cube position={[0,.4,-.45]} size={[.95,.9,.1]} tex="dirt"/><Cube position={[-.43,.4,0]} size={[.1,.9,.9]} tex="dirt"/><Cube position={[.43,.4,0]} size={[.1,.9,.9]} tex="dirt"/><Cube position={[0,.76,.45]} size={[.95,.22,.1]} tex="dirt"/><Cube position={[0,.20,.45]} size={[.95,.32,.1]} tex="dirt"/><Cube position={[0,.48,.45]} size={[.18,.26,.1]} tex="dirt"/><Cube position={[-.24,.62,.52]} size={[.3,.07,.04]} color="#2a1a15" rotation={[0,0,-.32]}/><Cube position={[.24,.62,.52]} size={[.3,.07,.04]} color="#2a1a15" rotation={[0,0,.32]}/></group>}
   {showSweat&&[0,1,2].map(i=><mesh key={i} position={[.51+i*.09,.62-((frame*.035+i*.27)%1)*.75,.3]} scale={[.055,.1,.045]}><sphereGeometry args={[1,7,6]}/><meshStandardMaterial color="#58d9ff" emissive="#1385ca" emissiveIntensity={.4}/></mesh>)}
   {alert&&<group position={[0,1.1,0]}><Cube position={[0,.18,0]} size={[.13,.38,.13]} color="#ff3535" emissive="#ff3030"/><Cube position={[0,-.10,0]} size={[.13,.13,.13]} color="#ff3535" emissive="#ff3030"/></group>}
  </group>
 </group>;
}
