import { C, room, leo, desktop, laptop, split, label } from './lib/world.js';

export const meta={mode:'3d',world:{sky:{top:'#b8e3fb',bottom:'#f4f4ea'},ambient:.64,sunDir:[-.45,.8,.35],shadow:.22},camera:{handheld:{amp:.018,rot:.2,freq:.3},defaults:{fov:45}},grade:{vignette:.2}};

export default function(S){
  const {W,cam,duration}=S; room(S);
  S.props.table(W,{pos:[0,0,-.4],size:[3.4,.75,1.0],color:'#795b43'});
  const dek=desktop(S,[-1.05,.77,-.35],{scale:1,face:true,look:(t)=>t>duration-3?1:0});
  const lap=laptop(S,[1.05,.77,-.35],{scale:1,face:true,look:(t)=>t>duration-3?-1:0});
  const hero=leo(S,[0,0,.55]);
  hero.act([{t:0,pose:'handsHips'},{t:duration*.3,pose:'point',blend:.25},{t:duration*.7,pose:'idle',blend:.25}]);
  hero.face([{t:0,eyes:'normal',mouth:'smile'},{t:duration*.6,eyes:'half',mouth:'smile'}]);
  const bad1=S.at('Kekurangannya',1), bad2=S.at('Kekurangannya',2), upgrade=S.span('upgrade terbatas')[0];
  cam.shot(0,{target:[0,1.0,-.1],yaw:0,pitch:8,dist:8.0,fov:46});
  cam.shot(8,{target:[0,1.0,-.2],yaw:-5,pitch:8,dist:7.8,fov:46});
  cam.shot(18,{target:[0,1.0,-.2],yaw:5,pitch:8,dist:7.8,fov:46});
  cam.shot(Math.max(24,upgrade),{target:[0,1.0,.05],yaw:0,pitch:7,dist:7.6,fov:46});
  cam.shot(duration,{target:[0,1.0,-.1],yaw:0,pitch:8,dist:8.0,fov:46});
  return {overlay(ctx,t,W,H){split(ctx,W,H);const panel=(x,text,color,kind)=>{const w=W*.34,h=H*.075,y=H*.82;ctx.save();ctx.fillStyle='rgba(8,18,30,.78)';ctx.strokeStyle=color;ctx.lineWidth=3;ctx.beginPath();ctx.roundRect(x-w/2,y,w,h,W*.025);ctx.fill();ctx.stroke();ctx.fillStyle=color;ctx.font=`700 ${W*.045}px Poppins, Arial`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(kind+'  '+text,x,y+h/2);ctx.restore();};if(t<bad1)panel(W*.25,'KELEBIHAN',C.green,'+');else if(t<bad2)panel(W*.25,'KEKURANGAN',C.red,'−');if(t>bad1&&t<bad2)panel(W*.75,'KELEBIHAN',C.green,'+');if(t>=bad2)panel(W*.75,'KEKURANGAN',C.red,'−');}};
}
