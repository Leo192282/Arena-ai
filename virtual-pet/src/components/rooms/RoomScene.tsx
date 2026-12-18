import type { RoomId } from '../../types';

function Box({pos,size,color,r=0}:{pos:[number,number,number];size:[number,number,number];color:string;r?:number}) {
 return <mesh castShadow receiveShadow position={pos} rotation={[0,r,0]}><boxGeometry args={size}/><meshStandardMaterial color={color} roughness={.9}/></mesh>;
}
function Plant({pos=[-2,0,-1]}:{pos?:[number,number,number]}){return <group position={pos}>
 <mesh castShadow position={[0,.25,0]}><cylinderGeometry args={[.24,.17,.5,18]}/><meshStandardMaterial color="#d88b6c"/></mesh>
 {[[-.19,.76,0],[.17,.85,0],[0,1,.05]].map((p,i)=><mesh key={i} castShadow position={p as [number,number,number]} scale={[.24,.39,.18]} rotation={[0,0,(i-1)*.45]}><sphereGeometry args={[1,18,12]}/><meshStandardMaterial color={i===1?'#78ae79':'#8abc80'}/></mesh>)}
 </group>}
function WindowDeco(){return <group position={[1.65,2.48,-2.25]}>
 <Box pos={[0,0,0]} size={[1.4,1.45,.12]} color="#fff8e9"/><Box pos={[0,0,.08]} size={[1.12,1.15,.05]} color="#b9deec"/>
 <Box pos={[0,0,.13]} size={[.08,1.18,.06]} color="#fff8e9"/><Box pos={[0,0,.14]} size={[1.14,.08,.06]} color="#fff8e9"/>
 </group>}
export function RoomScene({room}:{room:RoomId}) {
 const outdoor=room==='backyard';
 const palette={living_room:['#f8debf','#e8bc93'],kitchen:['#ffe8b9','#e5cba4'],bathroom:['#d4efea','#b7d8d1'],bedroom:['#e0d9f0','#c9bbd6'],backyard:['#c8e9d5','#9bd09f']} as const;
 const [wall,floor]=palette[room];
 return <group>
  <mesh receiveShadow position={[0,-.06,0]}><cylinderGeometry args={[4.9,4.9,.12,64]}/><meshStandardMaterial color={floor}/></mesh>
  {!outdoor&&<><Box pos={[0,2,-2.4]} size={[9,4,.12]} color={wall}/><WindowDeco/><Plant/></>}
  {room==='living_room'&&<group position={[0,0,-1.55]}><Box pos={[0,.55,0]} size={[2.8,.75,.65]} color="#e89b7d"/><Box pos={[0,1.0,-.20]} size={[2.8,.8,.35]} color="#e9a88a"/><Box pos={[-1.35,.68,.04]} size={[.28,.65,.8]} color="#d8896d"/><Box pos={[1.35,.68,.04]} size={[.28,.65,.8]} color="#d8896d"/><Box pos={[.8,1.05,.06]} size={[.55,.42,.12]} color="#ffdfad" r={.08}/></group>}
  {room==='kitchen'&&<group><Box pos={[-1.7,1.0,-1.95]} size={[1.1,2,.8]} color="#fef9ed"/><Box pos={[-1.7,1.25,-1.52]} size={[.95,.08,.05]} color="#e4c5a5"/><Box pos={[1.7,.55,-1.8]} size={[1.6,1.1,.8]} color="#ecd1ad"/><Box pos={[1.7,1.13,-1.8]} size={[1.7,.12,.9]} color="#fff5df"/><mesh castShadow position={[1.8,1.35,-1.7]}><cylinderGeometry args={[.22,.18,.35,20]}/><meshStandardMaterial color="#eda873"/></mesh></group>}
  {room==='bathroom'&&<group><Box pos={[1.5,.45,-1.6]} size={[1.9,.8,1]} color="#fffefa"/><Box pos={[1.5,.87,-1.6]} size={[1.95,.12,1.05]} color="#f8fffc"/><Box pos={[-1.8,.75,-1.9]} size={[.7,1.5,.4]} color="#9ecdc7"/><mesh position={[-1.8,1.65,-1.65]}><sphereGeometry args={[.19,16,12]}/><meshStandardMaterial color="#ffede0"/></mesh></group>}
  {room==='bedroom'&&<group><Box pos={[1.45,.42,-1.55]} size={[2.2,.65,1.3]} color="#d9a896"/><Box pos={[1.45,.78,-1.5]} size={[2.05,.2,1.2]} color="#fff7ec"/><Box pos={[1.6,.91,-1.4]} size={[1.4,.12,1.04]} color="#b1a2d5"/><Box pos={[.72,.95,-1.35]} size={[.55,.18,.72]} color="#fdf2ec"/><mesh position={[-1.7,1.6,-1.9]}><sphereGeometry args={[.3,24,16]}/><meshStandardMaterial color="#ffdb89" emissive="#ffbc69" emissiveIntensity={.3}/></mesh></group>}
  {outdoor&&<group><mesh position={[0,-.025,0]} receiveShadow><cylinderGeometry args={[2.3,2.3,.03,48]}/><meshStandardMaterial color="#e2ce9e"/></mesh><Plant pos={[-2.1,0,-1.1]}/><Plant pos={[2.2,0,-1.4]}/>{[-2,0,2].map((x,i)=><mesh key={i} castShadow position={[x,1.25,-2.5]} scale={[.75,.85,.6]}><sphereGeometry args={[1,20,14]}/><meshStandardMaterial color={i===1?'#a1d3a3':'#83c391'}/></mesh>)}</group>}
 </group>;
}
