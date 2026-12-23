import { C, room, leo, person, osborne, grid, heldBook, label, year } from './lib/world.js';

export const meta={mode:'3d',world:{sky:{top:'#bfdff0',bottom:'#f8e9ca'},ambient:.62,sunDir:[-.45,.8,.35],shadow:.22},camera:{handheld:{amp:.018,rot:.2,freq:.3},defaults:{fov:45}},grade:{vignette:.2}};

export default function(S){
  const {W,cam,duration}=S; room(S);
  S.props.table(W,{pos:[0,0,-.35],size:[3.1,.75,1.0],color:'#806047'});
  const hero=leo(S,[-.4,0,.95]); heldBook(hero);
  person(S,'Alan Kay',[-1.3,0,-.8],'#b68a43',{hair:'side',glasses:true});
  person(S,'Adam Osborne',[.2,0,-1.0],'#6c7054',{hair:'short'});
  person(S,'Bill Moggridge',[1.4,0,-.8],'#526b85',{hair:'short',glasses:true});
  W.sprite({pos:[-1.3,1.55,-.7],size:[.8,.6],anchor:'center',draw:(ctx)=>{ctx.fillStyle='#f7edcf';ctx.fillRect(-.4,-.3,.8,.6);ctx.strokeStyle='#25354b';ctx.lineWidth=.025;ctx.strokeRect(-.36,-.25,.72,.5);ctx.fillStyle='#25354b';ctx.font='bold .11px Poppins';ctx.textAlign='center';ctx.fillText('DYNABOOK',0,.03);}});
  const os=osborne(S,[0,.77,-.3],.95);
  const gr=grid(S,[1.25,.77,-.3],.95);
  const heavy=S.at('sebelas'), y82=S.at('1982'), fold=S.span('layar lipat')[0];
  const bookHold=hero.hold, bookItem=bookHold[0];
  hero.act([{t:0,pose:'idle'},{t:Math.max(4,heavy),pose:'carry',blend:.3},{t:Math.max(6,heavy+2),pose:'scared',blend:.3},{t:Math.max(8,fold),pose:'point',blend:.3}]);
  hero.face([{t:0,eyes:'normal',mouth:'smile'},{t:Math.max(4,heavy),eyes:'wide',mouth:'o',brows:'raised'},{t:Math.max(8,fold),eyes:'happy',mouth:'smile'}]);
  cam.shot(0,{target:[-.7,1.1,-.5],yaw:-6,pitch:9,dist:7.8,fov:46});
  cam.shot(Math.max(5,heavy),{target:[0,1.0,-.2],yaw:6,pitch:10,dist:7.4,fov:46});
  cam.shot(Math.max(10,fold),{target:[.6,1.0,-.2],yaw:-6,pitch:12,dist:6.8,fov:46});
  cam.shot(duration,{target:[.2,1.0,-.2],yaw:0,pitch:8,dist:7.8,fov:46});
  return {update(t){if(gr.lid)gr.lid.rot=[-80+70*S.prog(t,Math.max(1,fold-.5),Math.max(2,fold+.8),'outCubic'),0,0];const a=heavy-.3,b=heavy+.6,c=heavy+2,d=heavy+2.5;if(t>=a&&t<=d){bookHold.length=0;}else if(!bookHold.length){bookHold.push(bookItem);}if(t<a)os.pos=[0,.77,-.3];else if(t<b)os.pos=S.tween(t,a,b,[0,.77,-.3],[-.4,.72,1.15],'outCubic');else if(t<c){os.pos=[-.4,.72+Math.sin((t-heavy)*8)*.025,1.15];os.rot=[0,0,Math.sin((t-heavy)*8)*3];}else if(t<d)os.pos=S.tween(t,c,d,[-.4,.72,1.15],[0,.77,-.3],'inOutCubic');else{os.pos=[0,.77,-.3];os.rot=[0,0,0];}},overlay(ctx,t,W,H){if(t<Math.max(4,heavy))label(ctx,W,H,'ALAN KAY',W*.5,H*.87,'#ffffff',.04);else if(t<Math.max(8,fold)){year(ctx,W,H,'1981');label(ctx,W,H,'ADAM OSBORNE',W*.5,H*.87,'#ffffff',.04);}else{year(ctx,W,H,'1982');label(ctx,W,H,'BILL MOGGRIDGE',W*.5,H*.87,'#ffffff',.04);}}};
}
