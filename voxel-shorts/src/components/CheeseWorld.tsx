import React,{useMemo} from 'react';
import * as THREE from 'three';
import {textures} from './textures';
type Vec=[number,number,number];
function Box({p,s,tex='cheese',rot=[0,0,0]}:{p:Vec;s:Vec;tex?:'cheese'|'stone'|'dragon'|'metal';rot?:Vec}){return <mesh position={p} rotation={rot} castShadow receiveShadow><boxGeometry args={s}/><meshStandardMaterial map={textures[tex]} roughness={tex==='metal'?.28:.85} metalness={tex==='metal'?.72:0}/></mesh>}
const holes=[[-2,1],[2,-1],[1,2]];
function Spoon(){return <group position={[0,-1.9,0]}>
 <mesh scale={[5.4,1.35,4.8]} castShadow receiveShadow><sphereGeometry args={[1,40,20,0,Math.PI*2,Math.PI/2,Math.PI/2]}/><meshStandardMaterial map={textures.metal} color="#c2ccdc" side={THREE.DoubleSide} metalness={.75} roughness={.28}/></mesh>
 <mesh rotation={[Math.PI/2,0,0]} position={[0,.03,0]} scale={[5.4,4.8,1]}><torusGeometry args={[1,.035,6,48]}/><meshStandardMaterial color="#dce5f1" metalness={.8} roughness={.25}/></mesh>
 <Box p={[6.4,-.1,0]} s={[4,.25,.9]} tex="metal"/><Box p={[8.2,-.1,0]} s={[.6,.35,1.1]} tex="metal"/>
 </group>}
function Dragon({progress,frame}:{progress:number;frame:number}){const jaw=Math.min(1,progress*1.8)*.6;return <group position={[4,-4,5]} rotation={[0,-.28,0]} scale={1.5}>
 <Box p={[0,-.8,-1.6]} s={[3,3,4]} tex="dragon"/><Box p={[0,.4,.3]} s={[2.7,2.1,2.5]} tex="dragon"/><Box p={[0,.2,2]} s={[2.25,1.1,1.8]} tex="dragon"/><Box p={[0,-.65,1.7]} s={[2.1,.35,2.1]} tex="dragon" rot={[jaw,0,0]}/>
 {[-1,1].map(side=><React.Fragment key={side}><Box p={[side*.85,1.7,-.2]} s={[.42,1.1,.55]} tex="stone" rot={[0,0,side*.25]}/><Box p={[side*.74,1.12,1.48]} s={[.63,.2,.18]} tex="dragon"/><mesh position={[side*.75,1.08,1.71]}><boxGeometry args={[.52,.16,.10]}/><meshStandardMaterial color="#dd8cff" emissive="#ca35ff" emissiveIntensity={2}/></mesh><Box p={[side*.7,.28,2.91]} s={[.18,.17,.08]} tex="stone"/>{[0,1,2].map(i=><Box key={i} p={[side*.7,-.25,.9+i*.6]} s={[.13,.3,.13]} tex="stone"/>)}<Box p={[side*1.9,-1.7,-.3]} s={[.6,3,.7]} tex="dragon" rot={[0,0,side*.65]}/><Box p={[side*2.8,-.8,-.3]} s={[1.5,.45,.5]} tex="dragon" rot={[0,0,-side*.5]}/></React.Fragment>)}
 <mesh position={[0,-.33,1.7]}><boxGeometry args={[1.8,.14,1.6]}/><meshStandardMaterial color="#b343ff" emissive="#b343ff" emissiveIntensity={jaw*3}/></mesh><pointLight position={[0,-.2,2]} color="#b247ff" intensity={jaw*20} distance={10}/>
 {[-1,1].map(side=><group key={side} position={[side*1.4,-.4,-1.5]} rotation={[0,side*.3,side*.45]}><Box p={[side*1.7,.5,0]} s={[3.6,.28,.4]} tex="dragon"/><mesh position={[side*1.7,-.45,0]}><planeGeometry args={[3.3,1.8]}/><meshStandardMaterial color="#302039" side={THREE.DoubleSide}/></mesh></group>)}
 <Box p={[0,-2,3]} s={[.65,1.4,.65]} tex="dragon" rot={[0,0,.7]}/><Box p={[-.4,-1.1,3]} s={[1.5,.45,.8]} tex="dragon"/>
 </group>}
export function CheeseWorld({frame,scene,progress}:{frame:number;scene:number;progress:number}){
 const stars=useMemo(()=>Array.from({length:90},(_,i)=>{const a=i*2.399,r=12+(i%7)*1.3;return [Math.cos(a)*r,2+(i%11)*.9-5,Math.sin(a)*r-7] as Vec}),[]);
 return <><color attach="background" args={['#150d29']}/><fog attach="fog" args={['#150d29',25,55]}/>
 {stars.map((p,i)=><mesh key={i} position={p}><sphereGeometry args={[.025+(i%3)*.01,4,4]}/><meshBasicMaterial color={i%3?'#aa9aff':'#ffdbad'}/></mesh>)}
 {[[ -9,4,-18],[7,7,-19],[-4,-4,-20],[10,-4,-20]].map((p,i)=><mesh key={'nebula'+i} position={p as Vec} scale={[5+i,2.3+i*.3,.3]}><sphereGeometry args={[1,14,10]}/><meshBasicMaterial color={i%2?'#38205c':'#28255c'} transparent opacity={.36} depthWrite={false}/></mesh>)}
 <group position={[0,-.4,0]}>
 {Array.from({length:81},(_,i)=>{const x=i%9-4,z=Math.floor(i/9)-4;if(x*x+z*z>19)return null;const drop=scene===3&&((i*17)%13===0)?Math.max(0,progress-.28)*4:0;if(holes.some(([hx,hz])=>hx===x&&hz===z))return <group key={i} position={[x,0,z]}><Box p={[-.36,-.5,0]} s={[.26,1,.98]}/><Box p={[.36,-.5,0]} s={[.26,1,.98]}/><Box p={[0,-.5,-.36]} s={[.48,1,.26]}/><Box p={[0,-.5,.36]} s={[.48,1,.26]}/><mesh position={[0,-.37,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[.24,16]}/><meshStandardMaterial color="#724314"/></mesh></group>;return <Box key={i} p={[x,-.5-drop,z]} s={[.98,1,.98]} rot={[drop*.1,0,drop*.15]}/>})}
 {Array.from({length:25},(_,i)=>{const x=i%5-2,z=Math.floor(i/5)-2;if(x*x+z*z>7)return null;return <Box key={'b'+i} p={[x,-1.5,z]} s={[.96,.98,.96]}/>})}
 {(scene===3||scene===4)&&Array.from({length:7},(_,i)=><Box key={'crack'+i} p={[-2+i*.6,.02,1+Math.sin(i)*.3]} s={[.72,.035,.055]} tex="stone" rot={[0,i%2?.4:-.4,0]}/>)}
 </group>
 <Spoon/><Dragon frame={frame} progress={scene===6?progress:0}/>
 <pointLight position={[5,1,9]} color="#c985ff" intensity={scene===6?90:8} distance={17}/>
 <group><Box p={[6,-2.7,2.5]} s={[.8,.8,5.8]} tex="dragon" rot={[0,-.65,0]}/>{[-.35,0,.35].map((z,i)=><Box key={'claw'+i} p={[8,-1.8,z]} s={[.45,.55,.24]} tex="stone"/>)}</group>
 {Array.from({length:7},(_,i)=><Box key={'float'+i} p={[Math.sin(i*2.4)*8,-3-(i%3),Math.cos(i*2.4)*7]} s={[.4+i%2*.3,.4,.4]} tex="stone" rot={[i,.1*i,.2*i]}/>)}
 </>;
}
