import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import { ROOM_META } from '../../data/config';
import { useGameStore } from '../../store/useGameStore';
import { moodFor } from '../../systems/needs';
import { PetModel } from '../pet/PetModel';
import { RoomScene } from '../rooms/RoomScene';
export function PetScene(){
 const room=useGameStore(s=>s.currentRoom),stats=useGameStore(s=>s.stats),sleep=useGameStore(s=>s.isSleeping),illness=useGameStore(s=>s.illness);
 return <Canvas shadows dpr={[1,1.5]} camera={{position:[0,2.85,7.2],fov:38}} onCreated={({camera})=>camera.lookAt(0,1.25,0)} gl={{antialias:true,alpha:true}}>
  <color attach="background" args={[ROOM_META[room].background]}/><ambientLight intensity={1.5}/><directionalLight castShadow position={[-3,7,5]} intensity={2.1} shadow-mapSize={[1024,1024]} shadow-bias={-.0003} shadow-normalBias={.025}/>
  <Suspense fallback={null}><RoomScene room={room}/><PetModel mood={moodFor(stats,sleep,illness)}/></Suspense>
 </Canvas>;
}
