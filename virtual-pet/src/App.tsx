import { useEffect } from 'react';
import { PetScene } from './components/canvas/PetScene';
import { Hud } from './components/ui/Hud';
import { useGameStore } from './store/useGameStore';
export default function App(){
 const advance=useGameStore(s=>s.advance);
 useEffect(()=>{const tick=()=>advance();const timer=window.setInterval(tick,1000);document.addEventListener('visibilitychange',tick);window.addEventListener('pagehide',tick);return()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',tick);window.removeEventListener('pagehide',tick);};},[advance]);
 return <main className="phone"><div className="scene" aria-label="Piko di ruangan 3D"><PetScene/></div><Hud/></main>;
}
