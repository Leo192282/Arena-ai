// Pure animation curves. Every piece reaches the exact target with zero tilt.
const durations={p:420,r:520,n:660,b:550,q:600,k:600};
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export function animationDuration(move,dramatic=true,mate=false){
 const base=durations[move.piece]||500;
 return dramatic&&mate?1700:dramatic&&move.captured?Math.max(800,base+160):base;
}
export function pieceMotion(type,t,start,target){
 t=clamp(t);const s=smooth(t),arc=Math.sin(Math.PI*t);let x=start.x+(target.x-start.x)*s,z=start.z+(target.z-start.z)*s,y=0,tiltX=0,tiltZ=0,spin=0;
 switch(type){
  case 'p': y=.10*arc;tiltZ=.035*Math.sin(2*Math.PI*t)*arc;break;
  case 'r': y=.035*arc;tiltX=.025*Math.sin(3*Math.PI*t)*arc;break;
  case 'n': {
   // A recognizable L-shaped jump, with a smoothly rounded turn.
   const dx=target.x-start.x,dz=target.z-start.z,first=smooth(t*1.55),second=smooth((t-.32)/.68);
   if(Math.abs(dx)>Math.abs(dz)){x=start.x+dx*first;z=start.z+dz*second;}else{x=start.x+dx*second;z=start.z+dz*first;}
   y=.62*arc;tiltZ=-.13*Math.sin(2*Math.PI*t)*arc;break;
  }
  case 'b': y=.16*arc;tiltX=.065*Math.sin(2*Math.PI*t)*arc;break;
  case 'q': y=.23*arc;spin=.16*Math.sin(2*Math.PI*t)*arc;break;
  case 'k': y=.12*arc+Math.abs(Math.sin(3*Math.PI*t))*.035*arc;tiltZ=.04*Math.sin(4*Math.PI*t)*arc;break;
 }
 return {x,y,z,tiltX,tiltZ,spin};
}
