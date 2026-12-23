import { C, room, leo, person, ibm, heldBook, label, year } from './lib/world.js';

export const meta={mode:'3d',world:{sky:{top:'#b8d8ed',bottom:'#f3eee0'},ambient:.62,sunDir:[-.45,.8,.35],shadow:.22},camera:{handheld:{amp:.018,rot:.2,freq:.3},defaults:{fov:45}},grade:{vignette:.2}};

export default function(S){
  const {W,cam,duration}=S; room(S);
  S.props.table(W,{pos:[0,0,-.4],size:[2.6,.75,1.0],color:'#78563b'});
  ibm(S,[0,.77,-.35],1.05);
  const hero=leo(S,[0,0,.9]); heldBook(hero);
  person(S,'Bill Lowe',[-1.3,0,-.8],'#355f9b',{hair:'side'});
  person(S,'Don Estridge',[1.3,0,-.8],'#377f70',{hair:'short',glasses:true});
  const clones=[]; for(let i=0;i<4;i++){const g=ibm(S,[-1.5+i,0,-2.1],.42,`clone_${i}`);g.visible=false;clones.push(g);}
  const open=S.span('arsitekturnya terbuka')[0];
  hero.act([{t:0,pose:'idle'},{t:Math.max(2,open),pose:'point',blend:.3},{t:duration*.8,pose:'idle',blend:.3}]);
  hero.face([{t:0,eyes:'normal',mouth:'smile'},{t:Math.max(2,open),eyes:'wide',mouth:'smile',brows:'raised'}]);
  cam.shot(0,{target:[0,1.0,-.3],yaw:0,pitch:9,dist:8.0,fov:46});
  cam.shot(6,{target:[0,1.0,-.3],yaw:-8,pitch:10,dist:6.8,fov:46});
  cam.shot(Math.max(10,open),{target:[0,.95,-1.0],yaw:6,pitch:12,dist:8.0,fov:47});
  cam.shot(duration,{target:hero,yaw:0,pitch:6,dist:6.0,fov:45});
  return {update(t){clones.forEach((g,i)=>{g.visible=t>open+i*.25;if(g.visible)g.scale=.42*S.pop(t,open+i*.25,.45);});},overlay(ctx,t,W,H){year(ctx,W,H,'1981');label(ctx,W,H,'BILL LOWE',W*.27,H*.87,'#ffffff',.034);label(ctx,W,H,'DON ESTRIDGE',W*.73,H*.87,'#ffffff',.034);}};
}
