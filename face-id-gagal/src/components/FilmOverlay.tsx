import {useCurrentFrame,staticFile} from 'remotion';
export function FilmOverlay(){const frame=useCurrentFrame();return <div style={{position:'absolute',inset:0,pointerEvents:'none',zIndex:40}}>
 <div style={{position:'absolute',inset:0,background:'radial-gradient(ellipse at 50% 43%,transparent 35%,#02030755 73%,#000b 100%)'}}/>
 <div style={{position:'absolute',inset:-150,opacity:.075,mixBlendMode:'screen',backgroundImage:`url(${staticFile('visual/grain.png')})`,backgroundSize:'192px 192px',transform:`translate(${(frame*19)%96}px,${(frame*11)%96}px)`}}/>
 <div style={{position:'absolute',inset:0,background:'linear-gradient(110deg,#5ad5ff0a,transparent 38%,#ff243e0a)'}}/>
 </div>}
