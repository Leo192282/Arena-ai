import { C, room, leo, person, eniac, portal, heldBook, label, year } from './lib/world.js';

export const meta={mode:'3d',world:{sky:{top:'#d8bd8d',bottom:'#f3dfb6'},ambient:.57,sunDir:[-.6,.75,.3],shadow:.25},camera:{handheld:{amp:.02,rot:.22,freq:.3},defaults:{fov:46}},grade:{vignette:.24,tint:'#e4b46f',amount:.14}};

export default function(S){
  const {W,cam,duration}=S; room(S,{sepia:true});
  const machine=eniac(S,[0,0,-1.15],1.0);
  const hero=leo(S,[-2.1,0,.9]); heldBook(hero);
  hero.move([{t:0,v:[-2.0,0,1.2]},{t:2,v:[-1.7,0,.8],ease:'inOutSine'}]);
  hero.act([{t:0,pose:'walk'},{t:2,pose:'idle',blend:.25},{t:duration*.55,pose:'point',blend:.25}]);
  hero.face([{t:0,eyes:'wide',mouth:'o',brows:'raised'},{t:2,eyes:'normal',mouth:'smile'}]);
  person(S,'John Mauchly',[1.4,0,-.25],'#6b4d37',{hair:'side'});
  person(S,'J. Presper Eckert',[1.95,0,-.25],'#6d7784',{hair:'short',glasses:true});
  const colors=['#8d5b75','#5d7c95','#b57843','#6b8a61','#9a6b52','#6d5d91'];
  for(let i=0;i<6;i++) person(S,`programmer_${i+1}`,[-1.0+i*.4,0,1.15],colors[i],{height:1.48,hair:i%2?'bob':'short',pose:i%2?'reach':'idle'});
  const gate=portal(S,[-2.4,1.3,.2]);
  const programmers=S.at('enam');
  cam.shot(0,{target:[0,1.0,.2],yaw:-6,pitch:8,dist:9.2,fov:48});
  cam.shot(3,{target:[0,1.1,-.5],yaw:6,pitch:9,dist:9.2,fov:48});
  cam.shot(8,{target:[0,1.1,-.6],yaw:-6,pitch:10,dist:9.5,fov:48});
  cam.shot(Math.max(11,programmers),{target:[0,1.0,.4],yaw:6,pitch:8,dist:9.2,fov:48});
  cam.shot(duration,{target:hero,yaw:-4,pitch:7,dist:6.8,fov:46});
  return {update(t){gate.visible=t<2.5;gate.opacity=Math.max(0,1-t/2.5);},overlay(ctx,t,W,H){year(ctx,W,H,'1945');if(t>3&&t<11){label(ctx,W,H,'JOHN MAUCHLY',W*.65,H*.82,'#ffe4a3',.034);label(ctx,W,H,'J. PRESPER ECKERT',W*.73,H*.88,'#ffe4a3',.034);}if(t>10)label(ctx,W,H,'6 PROGRAMMER ENIAC',W*.5,H*.88,C.cyan,.044);}};
}
