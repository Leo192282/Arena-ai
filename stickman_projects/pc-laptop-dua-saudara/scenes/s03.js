import { C, room, leo, person, chip, eniac, heldBook, label, year } from './lib/world.js';

export const meta={mode:'3d',world:{sky:{top:'#8ccff1',bottom:'#edf9ff'},ambient:.62,sunDir:[-.45,.8,.35],shadow:.22},camera:{handheld:{amp:.018,rot:.2,freq:.3},defaults:{fov:44}},grade:{vignette:.22,light:{at:[.75,.15],color:'rgba(66,232,255,.18)'}}};

export default function(S){
  const {W,cam,duration}=S; room(S);
  eniac(S,[0,0,-3.1],.48);
  S.props.table(W,{pos:[0,0,-.2],size:[2.4,.75,1.0],color:'#6e573f'});
  const cpu=chip(S,[0,.82,-.15],.95); cpu.visible=false;
  const hero=leo(S,[-1.25,0,.8]); heldBook(hero);
  hero.face([{t:0,eyes:'wide',mouth:'o',brows:'raised'},{t:duration*.7,eyes:'happy',mouth:'smile'}]);
  hero.act([{t:0,pose:'idle'},{t:duration*.35,pose:'point',blend:.25}]);
  person(S,'Federico Faggin',[-1.4,0,-1.3],'#244c77',{hair:'short'});
  person(S,'Ted Hoff',[-.48,0,-1.3],'#287e83',{hair:'side',glasses:true});
  person(S,'Stanley Mazor',[.48,0,-1.3],'#67568c',{hair:'short'});
  person(S,'Masatoshi Shima',[1.4,0,-1.3],'#b65b4b',{hair:'short'});
  W.box({pos:[2.1,.78,-.3],size:[.34,.05,.55],color:'#b7c8d6'});
  for(let i=0;i<8;i++) W.box({pos:[2.02+i%3*.08,.84,-.45+Math.floor(i/3)*.08],size:[.045,.015,.04],color:'#27374b',outline:false});
  const k=S.at('4004');
  cam.shot(0,{target:[0,1.0,-1.0],yaw:-6,pitch:10,dist:8.4,fov:48});
  cam.shot(Math.max(3,k-1),{target:[0,1.0,-.15],yaw:6,pitch:16,dist:6.8,fov:46});
  cam.shot(Math.max(8,k+3),{target:[0,1.0,-.15],yaw:-8,pitch:12,dist:5.4,fov:45});
  cam.shot(duration,{target:hero,yaw:0,pitch:7,dist:6.2,fov:46});
  return {update(t){cpu.visible=t>Math.max(1,k-.4);if(cpu.visible)cpu.scale=.95*S.pop(t,k-.4,.6);},overlay(ctx,t,W,H){year(ctx,W,H,'1971');if(t>8){label(ctx,W,H,'FEDERICO FAGGIN',W*.25,H*.85,'#ffffff',.031);label(ctx,W,H,'TED HOFF',W*.75,H*.85,'#ffffff',.031);label(ctx,W,H,'STANLEY MAZOR',W*.25,H*.91,'#ffffff',.031);label(ctx,W,H,'MASATOSHI SHIMA',W*.75,H*.91,'#ffffff',.031);}}};
}
