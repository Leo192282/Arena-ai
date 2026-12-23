import { C, room, leo, desktop, laptop, book, title } from './lib/world.js';

export const meta={mode:'3d',world:{sky:{top:'#17233a',bottom:'#344b67'},ambient:.5,sunDir:[-.3,.7,.3],shadow:.23},camera:{handheld:{amp:.014,rot:.15,freq:.25},defaults:{fov:45}},grade:{vignette:.24,light:{at:[.2,.1],color:'rgba(255,181,100,.2)'}}};

export default function(S){
  const {W,cam,duration}=S; room(S,{night:true});
  S.props.table(W,{pos:[0,0,-.35],size:[3.3,.75,1.0],color:'#714b32'});
  desktop(S,[-1.05,.77,-.3],{face:true,look:()=>1});
  laptop(S,[1.05,.77,-.3],{face:true,look:()=>-1});
  const bk=book(S,[0,.77,-.08],{glow:true,animated:true});
  const hero=leo(S,[0,0,.9]); hero.face([{t:0,eyes:'normal',mouth:'smile'},{t:duration*.7,eyes:'happy',mouth:'smile'}]);
  hero.act([{t:0,pose:'idle'},{t:duration*.48,pose:'wave',blend:.3},{t:duration*.82,pose:'idle',blend:.3}]);
  const halo=W.light({pos:[0,1.1,-.1],color:C.cyan,radius:1.4,intensity:.5});
  const closeStart=Math.max(5.8,S.at('komputer')), closeEnd=Math.max(closeStart+2.2,S.at('orang')+.6);
  cam.shot(0,{target:[0,1.0,-.1],yaw:0,pitch:8,dist:7.0,fov:46});
  cam.shot(duration*.6,{target:[0,1.0,-.1],yaw:-4,pitch:9,dist:7.8,fov:46});
  cam.shot(duration,{target:[0,1.0,-.1],yaw:4,pitch:10,dist:8.4,fov:47});
  return {update(t){bk.rot=[0,0,Math.sin(t*.6)*2];bk.lid.rot=[-65*(1-S.prog(t,closeStart,closeEnd,'inOutCubic')),0,0];bk.glow.intensity=.62+.22*Math.sin(t*1.7)**2;halo.intensity=.48+.17*Math.sin(t*1.4)**2;},overlay(ctx,t,W,H){if(t>duration-4.2)title(ctx,W,H);}};
}
