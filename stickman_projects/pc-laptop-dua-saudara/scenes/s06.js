import { C, room, leo, desktop, laptop, component, person, split, label } from './lib/world.js';

export const meta={mode:'3d',world:{sky:{top:'#6bb8e8',bottom:'#edf8ff'},ambient:.65,sunDir:[-.4,.8,.35],shadow:.2},camera:{handheld:{amp:.018,rot:.2,freq:.3},defaults:{fov:46}},grade:{vignette:.2}};

export default function(S){
  const {W,cam,duration}=S; room(S);
  S.props.table(W,{pos:[0,0,-.4],size:[3.4,.75,1.0],color:'#785b43'});
  desktop(S,[-1.05,.77,-.35],{scale:1,face:true}); laptop(S,[1.05,.77,-.35],{scale:1,face:true});
  const hero=leo(S,[0,0,.55]); hero.act([{t:0,pose:'idle'},{t:duration*.3,pose:'point',blend:.25}]);
  const groups={};
  for(const [key,type] of [['cpu','processor'],['ram','ram'],['hdd','hdd'],['ssd','ssd'],['battery','battery'],['screen','screen']]){
    groups[key]=[component(S,type,[-.9,1.0,1.35],.9),component(S,type,[.9,1.0,1.35],.9)]; groups[key].forEach(g=>g.visible=false);
  }
  const silhouettes=[]; for(let i=0;i<7;i++){const p=person(S,`silhouette_${i}`,[(i-3)*.45,0,-1.7],'#29374d',{height:1.2,pose:'idle'});p.show([{t:0,v:false},{t:duration*.8,v:true}]);silhouettes.push(p);}
  const cpu=S.at('prosesor'), ram=S.at('RAM'), hdd=S.at('hard'), ssd=S.at('SSD'), bat=S.at('baterai',2), many=S.at('banyak'), layar=S.at('layar',2);
  cam.shot(0,{target:[0,1.0,-.1],yaw:0,pitch:9,dist:8.0,fov:46});
  cam.shot(Math.max(3,cpu),{target:[0,1.0,.05],yaw:-4,pitch:10,dist:7.8,fov:46});
  cam.shot(Math.max(10,ssd),{target:[0,1.0,.05],yaw:4,pitch:10,dist:7.6,fov:46});
  cam.shot(duration,{target:[0,1.0,.05],yaw:0,pitch:7,dist:7.8,fov:46});
  const window=(g,start,end)=>{g.visible=t>=start&&t<end;}; let t=0;
  return {update(tt){t=tt;groups.cpu.forEach(g=>window(g,cpu,ram));groups.ram.forEach(g=>window(g,ram,Math.max(ram+1,layar)));groups.hdd.forEach(g=>{window(g,hdd,ssd+.08);g.scale=.9*(1-S.prog(t,ssd-.35,ssd+.08,'outCubic'));});groups.ssd.forEach(g=>{window(g,ssd-.15,bat);g.scale=.9*S.pop(t,ssd-.15,.3);});groups.battery.forEach(g=>window(g,bat,many));groups.screen.forEach(g=>window(g,Math.max(ram+1,layar),hdd));},overlay(ctx,t,W,H){split(ctx,W,H);if(t<ram)label(ctx,W,H,'PROSESOR',W*.5,H*.86,C.cyan,.045);else if(t<Math.max(ram+1,layar))label(ctx,W,H,'RAM',W*.5,H*.86,C.cyan,.045);else if(t<hdd)label(ctx,W,H,'LAYAR',W*.5,H*.86,C.cyan,.045);else if(t<ssd)label(ctx,W,H,'HARD DISK',W*.5,H*.86,C.cyan,.045);else if(t<bat){if(t>ssd+1.4)label(ctx,W,H,'SSD',W*.5,H*.86,C.cyan,.045);}else if(t<many)label(ctx,W,H,'BATERAI',W*.5,H*.86,C.cyan,.045);else label(ctx,W,H,'BANYAK ORANG',W*.5,H*.86,C.cyan,.045);}};
}
