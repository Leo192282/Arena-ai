import { C, room, leo, desktop, laptop, book, portal, label } from './lib/world.js';

export const meta={mode:'3d',world:{sky:{top:'#f4d9a8',bottom:'#fff0d7'},ambient:.62,sunDir:[-.5,.8,.4],shadow:.22},camera:{handheld:{amp:.018,rot:.2,freq:.3},defaults:{fov:45}},grade:{vignette:.2,light:{at:[.82,.08],color:'rgba(255,198,115,.22)'}}};

export default function(S){
  const {W,cam,duration}=S; room(S);
  S.props.table(W,{pos:[0,0,-.35],size:[3.3,.75,1.0],color:'#8b5734'});
  S.props.chair(W,{pos:[0,0,.95],color:'#604b39'});
  const dek=desktop(S,[-1.05,.76,-.3],{face:true});
  const lap=laptop(S,[1.03,.76,-.28],{face:true});
  const bk=book(S,[0,.77,-.08],{glow:true});
  const hero=leo(S,[0,0,.78],{pose:'sit'});
  hero.face([{t:0,eyes:'normal',mouth:'smile'},{t:duration*.72,eyes:'wide',mouth:'open',brows:'raised'}]);
  hero.act([{t:0,pose:'sit'},{t:duration*.68,pose:'point',blend:.3},{t:duration*.86,pose:'idle',blend:.3}]);
  const gate=portal(S,[0,1.25,-.05]); gate.visible=false;
  const key=S.at('saudaraan');
  cam.shot(0,{target:[0,1.05,.2],yaw:0,pitch:9,dist:8.0,fov:46});
  cam.shot(4.5,{target:[-.6,1.0,-.2],yaw:-8,pitch:8,dist:7.0,fov:46});
  cam.shot(8.5,{target:[.6,1.0,-.2],yaw:8,pitch:8,dist:7.0,fov:46});
  cam.shot(Math.max(11,key),{target:hero,yaw:0,pitch:6,dist:5.8,fov:45});
  cam.shot(duration-.8,{target:[0,1.0,-.05],yaw:-5,pitch:13,dist:7.2,fov:46});
  return {update(t){gate.visible=t>duration-2.8; if(t>duration-2.8) gate.opacity=Math.min(1,(t-duration+2.8)/.7);},overlay(ctx,t,W,H){if(t<12){label(ctx,W,H,'DEK',W*.25,H*.87,C.cyan,.04);label(ctx,W,H,'LAP',W*.75,H*.87,C.pale,.04);} if(t>duration-3) label(ctx,W,H,'BUKU WAKTU',W*.5,H*.87,C.cyan,.04);}};
}
