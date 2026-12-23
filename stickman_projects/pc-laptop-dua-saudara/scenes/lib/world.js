export const C = { ink:'#111827', orange:'#f97316', blue:'#2563eb', cyan:'#42e8ff', pale:'#b9e9ff', brown:'#744526', yellow:'#ffd34e', green:'#34d399', red:'#fb7185', white:'#f8fafc' };

export function room(S, { sepia=false, night=false } = {}) {
  const wall = sepia ? '#d6b98a' : night ? '#26364a' : '#f0e4ce';
  const floor = sepia ? '#9a744b' : night ? '#513f35' : '#b78250';
  const r = S.props.room(S.W, { w:8, d:7, h:3.4, wall, floor, floorStyle:'wood', stripes:false, rug:sepia ? '#b28b58' : '#d6a86e' });
  S.props.windowOn(S.W, r.back, { x:2.1, y:1.2, size:[1.5,1.3], sky:night ? ['#0a1730','#294870'] : ['#84c8f3','#e8f7ff'], moon:night, curtain:night ? '#344d70' : '#e8a247' });
  S.props.lamp(S.W, { pos:[-2.7,0,-2.5], h:1.8, on:true, color:'#d9b56f', lightColor:night ? '#ffbd75' : '#ffe6ac' });
  return r;
}

export function leo(S, pos=[0,0,0], opts={}) {
  const h = S.W.character({ id:'leo', pos, yaw:opts.yaw ?? 0, height:opts.height ?? 1.65, boardPull:0.22, style:{ body:'shirt', shirt:C.orange, line:C.ink, skin:'#fffaf1', hair:'short', hairColor:'#111827', glasses:true, feet:'#ffffff', outlineW:0.014, torsoW:0.23 }, expr:{ eyes:'normal', mouth:'smile' }, pose:opts.pose || 'idle', shadow:true });
  h.extra = (ctx,j,t,size) => {
    if (!j.chest || !j.hip || !j.head) return;
    const u = Math.max(8, size * 0.055);
    const cx=j.chest[0], cy=j.chest[1], hx=j.hip[0], hy=j.hip[1];
    ctx.save(); ctx.lineCap='round'; ctx.lineJoin='round';
    ctx.strokeStyle='#0b2546'; ctx.lineWidth=u*0.24; ctx.beginPath(); ctx.moveTo(cx-u*0.8,cy-u*0.7); ctx.lineTo(hx+u*0.95,hy+u*0.2); ctx.stroke();
    ctx.fillStyle=C.blue; ctx.strokeStyle='#0b2546'; ctx.lineWidth=u*0.12;
    ctx.beginPath(); ctx.roundRect(hx+u*0.45,hy-u*0.1,u*1.3,u*1.05,u*0.2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle='#82c7ff'; ctx.lineWidth=u*0.08; ctx.beginPath(); ctx.moveTo(hx+u*0.65,hy+u*0.25); ctx.lineTo(hx+u*1.45,hy+u*0.25); ctx.stroke();
    ctx.restore();
  };
  h.talk([[0, S.duration + 0.5]]);
  return h;
}

export function person(S, name, pos, color, opts={}) {
  const h=S.W.character({ id:name.toLowerCase().replace(/[^a-z0-9]+/g,'_'), pos, height:opts.height ?? 1.6, yaw:opts.yaw ?? 0, style:{ body:'shirt', shirt:color, line:C.ink, skin:'#fff6e8', hair:opts.hair || 'short', hairColor:opts.hairColor || '#33251d', glasses:!!opts.glasses, feet:'#202635' }, expr:{ eyes:'normal', mouth:'flat' } });
  h.act([{t:0,pose:opts.pose || 'idle'}]);
  return h;
}

export function screen(S, parent, pos, size, opts={}) {
  const [w,h]=size;
  return S.W.sprite({ mode:'fixed', parent, pos, size, texStatic:false, texRes:512, draw:(ctx,t)=>{
    const g=ctx.createLinearGradient(0,-h,0,0); g.addColorStop(0,opts.top || '#63c8ff'); g.addColorStop(1,opts.bottom || '#123d74'); ctx.fillStyle=g; ctx.fillRect(-w/2,-h,w,h);
    ctx.fillStyle='rgba(255,255,255,.18)'; ctx.fillRect(-w/2+.04,-h+.04,w-.08,.06);
    if (opts.face) {
      const p=opts.look ? opts.look(t) : 0; ctx.fillStyle='#eaffff'; for (const x of [-w*.2,w*.2]) { ctx.beginPath(); ctx.ellipse(x,-h*.48,w*.08,h*.1,0,0,7); ctx.fill(); ctx.fillStyle='#123047'; ctx.beginPath(); ctx.arc(x+p*w*.03,-h*.48,w*.025,0,7); ctx.fill(); ctx.fillStyle='#eaffff'; }
      ctx.strokeStyle='#d8fbff'; ctx.lineWidth=.025; ctx.beginPath(); ctx.arc(0,-h*.3,w*.13,0,Math.PI); ctx.stroke();
    } else {
      ctx.strokeStyle='rgba(225,251,255,.7)'; ctx.lineWidth=.025; ctx.beginPath(); for(let i=0;i<32;i++){const x=-w/2+.06+i*(w-.12)/31,y=-h*.48+Math.sin(i*.65+t*2)*h*.09;i?ctx.lineTo(x,y):ctx.moveTo(x,y);} ctx.stroke();
    }
  }});
}

export function desktop(S,pos=[0,0,0],opts={}) {
  const g=S.W.group({pos,scale:opts.scale ?? 1,id:opts.id || 'dek'});
  S.W.box({parent:g,size:[.34,.72,.48],pos:[-.46,.02,-.06],color:'#303846'});
  S.W.box({parent:g,size:[.28,.035,.025],pos:[-.46,.58,.19],color:'#0d111b'});
  S.W.box({parent:g,size:[.19,.028,.03],pos:[-.46,.49,.2],color:C.cyan,emissive:true});
  S.W.box({parent:g,size:[.08,.08,.08],pos:[-.46,.31,.2],color:'#101827'});
  S.W.box({parent:g,size:[.98,.62,.09],pos:[.12,.7,-.06],color:'#151b28'});
  screen(S,g,[.12,.73,-.005],[.88,.52],{face:opts.face,look:opts.look});
  S.W.box({parent:g,size:[.08,.22,.08],pos:[.12,.48,-.06],color:'#263244'});
  S.W.box({parent:g,size:[.44,.04,.28],pos:[.12,.44,-.02],color:'#263244'});
  S.W.box({parent:g,size:[.68,.035,.23],pos:[.08,.035,.34],color:'#101827'});
  for(let i=0;i<7;i++) S.W.box({parent:g,size:[.065,.012,.035],pos:[-.18+i*.085,.075,.32],color:'#344155',outline:false});
  S.W.sphere({parent:g,pos:[.54,.075,.34],r:.07,color:'#101827',wSeg:12,hSeg:8});
  S.W.box({parent:g,size:[.025,.025,.62],pos:[-.25,.045,-.02],color:'#111827',outline:false});
  S.W.box({parent:g,size:[.62,.025,.025],pos:[-.02,.045,-.3],color:'#111827',outline:false});
  return g;
}

export function laptop(S,pos=[0,0,0],opts={}) {
  const g=S.W.group({pos,scale:opts.scale ?? 1,id:opts.id || 'lap'});
  S.W.box({parent:g,size:[.82,.055,.55],pos:[0,.02,0],color:opts.body || '#dce6ee'});
  S.W.box({parent:g,size:[.72,.012,.26],pos:[0,.08,-.02],color:'#9eafc2'});
  for(let r=0;r<3;r++) for(let c=0;c<8;c++) S.W.box({parent:g,size:[.065,.008,.045],pos:[-.27+c*.077,.092,-.1+r*.065],color:'#d8e3ef',outline:false});
  S.W.box({parent:g,size:[.2,.008,.09],pos:[0,.094,.17],color:'#b4c6d8',outline:false});
  const lid=S.W.group({parent:g,pos:[0,.08,-.24],rot:[-10,0,0]});
  S.W.box({parent:lid,size:[.82,.52,.055],pos:[0,.26,0],anchor:'center',color:opts.body || '#dce6ee'});
  S.W.box({parent:lid,size:[.74,.44,.025],pos:[0,.27,.035],anchor:'center',color:'#13213a'});
  screen(S,lid,[0,.075,.05],[.69,.39],{face:opts.face,look:opts.look});
  S.W.box({parent:lid,size:[.82,.02,.06],pos:[0,.02,.02],color:C.pale,outline:false});
  S.W.cylinder({parent:g,pos:[.3,.09,.19],r:.052,h:.008,color:C.yellow,sides:18,outline:true});
  return {group:g,lid};
}

export function book(S,pos=[0,0,0],opts={}) {
  const g=S.W.group({pos,scale:opts.scale ?? 1,id:opts.id || 'buku_waktu'});
  S.W.box({parent:g,size:[.42,.05,.3],pos:[0,0,0],color:'#5c321d'});
  S.W.box({parent:g,size:[.38,.035,.27],pos:[0,.05,0],color:'#f5e6bd'});
  const lid=opts.animated?S.W.group({parent:g,pos:[0,.085,-.15]}):g;
  S.W.box({parent:lid,size:[.42,.025,.3],pos:opts.animated?[0,0,.15]:[0,.085,0],color:C.brown});
  S.W.box({parent:lid,size:[.08,.027,.3],pos:opts.animated?[-.17,0,.15]:[-.17,.085,0],color:'#a66b36'});
  S.W.box({parent:lid,size:[.08,.03,.08],pos:opts.animated?[.08,.03,.17]:[.08,.115,.02],color:C.cyan,emissive:true});
  if(opts.animated) g.lid=lid;
  if(opts.glow) g.glow=S.W.light({parent:g,pos:[0,.2,0],color:C.cyan,radius:1.1,intensity:.8});
  return g;
}

export function heldBook(h) {
  h.hold=[{hand:'both',grip:.13,draw:(ctx)=>{ctx.fillStyle='#5b321d';ctx.strokeStyle='#111827';ctx.lineWidth=.012;ctx.beginPath();ctx.roundRect(-.15,-.08,.3,.2,.025);ctx.fill();ctx.stroke();ctx.fillStyle='#f6e3b3';ctx.fillRect(-.12,-.05,.24,.13);ctx.strokeStyle='#42e8ff';ctx.lineWidth=.016;ctx.beginPath();ctx.moveTo(-.1,.02);ctx.lineTo(.1,-.02);ctx.stroke();}}];
}

export function eniac(S,pos=[0,0,0],scale=1) {
  const g=S.W.group({pos,scale,id:'eniac'});
  for(let i=0;i<5;i++){
    const x=(i-2)*.72;
    S.W.box({parent:g,size:[.62,1.9,.45],pos:[x,0,0],color:i%2?'#4b4238':'#625448'});
    S.W.box({parent:g,size:[.54,1.65,.025],pos:[x,.12,.24],color:'#272b30'});
    S.W.sprite({mode:'fixed',parent:g,pos:[x,.2,.26],size:[.48,1.48],texStatic:false,texRes:384,draw:(ctx,t)=>{ctx.fillStyle='#20242b';ctx.fillRect(-.24,-1.48,.48,1.48);for(let r=0;r<8;r++)for(let c=0;c<4;c++){const on=Math.sin(t*3+r*2+c+i)>.1;ctx.fillStyle=on?'#ffcf72':'#66553e';ctx.beginPath();ctx.arc(-.18+c*.12,-1.3+r*.17,.025,0,7);ctx.fill();}ctx.strokeStyle='#7e6b53';ctx.lineWidth=.012;for(let r=0;r<4;r++){ctx.beginPath();ctx.moveTo(-.2,-1.18+r*.33);ctx.lineTo(.2,-1.18+r*.33);ctx.stroke();}}});
  }
  for(let i=0;i<8;i++) S.W.box({parent:g,size:[.025,.025,.8],pos:[-1.5+i*.42,.025,.55],color:i%2?'#ba7445':'#2a8cb4',outline:false});
  return g;
}

export function chip(S,pos=[0,0,0],scale=1) {
  const g=S.W.group({pos,scale,id:'intel_4004'});
  S.W.box({parent:g,size:[.8,.08,.8],pos:[0,0,0],color:'#111827'});
  for(let i=0;i<8;i++){S.W.box({parent:g,size:[.06,.025,.18],pos:[-.32+i*.092,.015,.46],color:'#b8c4d5',outline:false});S.W.box({parent:g,size:[.06,.025,.18],pos:[-.32+i*.092,.015,-.46],color:'#b8c4d5',outline:false});}
  S.W.sprite({parent:g,pos:[0,.12,0],size:[.75,.48],anchor:'center',draw:(ctx)=>{ctx.fillStyle='#0a2035';ctx.fillRect(-.375,-.24,.75,.48);ctx.strokeStyle=C.cyan;ctx.lineWidth=.025;ctx.strokeRect(-.34,-.2,.68,.4);ctx.fillStyle='#e8fbff';ctx.font='bold .19px Poppins';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('4004',0,.015);}});
  S.W.light({parent:g,pos:[0,.3,0],color:C.cyan,radius:1.2,intensity:.7});
  return g;
}

export function ibm(S,pos=[0,0,0],scale=1,id='ibm_5150') {
  const g=S.W.group({pos,scale,id});
  S.W.box({parent:g,size:[.84,.44,.64],pos:[0,0,0],color:'#c8b68e'});
  S.W.box({parent:g,size:[.76,.42,.1],pos:[0,.46,-.05],color:'#b5a37e'});
  screen(S,g,[0,.48,.015],[.67,.34],{top:'#80c28e',bottom:'#183e2d'});
  S.W.box({parent:g,size:[.86,.04,.28],pos:[0,.01,.5],color:'#b5a37e'});
  for(let i=0;i<9;i++) S.W.box({parent:g,size:[.065,.012,.045],pos:[-.34+i*.085,.06,.5],color:'#605846',outline:false});
  return g;
}

export function osborne(S,pos=[0,0,0],scale=1) {
  const g=S.W.group({pos,scale,id:'osborne_1'});
  S.W.box({parent:g,size:[.95,.58,.62],pos:[0,0,0],color:'#b6a77e'});
  S.W.box({parent:g,size:[.7,.4,.08],pos:[0,.08,.34],color:'#2b3038'});
  S.W.box({parent:g,size:[.5,.26,.025],pos:[0,.15,.39],color:'#6ca4a0',emissive:true});
  S.W.box({parent:g,size:[.18,.08,.08],pos:[0,.62,0],color:'#4b4034'});
  return g;
}

export function grid(S,pos=[0,0,0],scale=1) {
  const o=laptop(S,pos,{scale,body:'#7e8b9b',id:'grid_compass'});
  o.group.lid=o.lid;
  return o.group;
}

export function component(S,type,pos=[0,0,0],scale=1) {
  const g=S.W.group({pos,scale,id:`component_${type}_${pos[0]<0?'left':pos[0]>0?'right':'center'}`});
  if(type==='processor'||type==='ssd'||type==='ram'){
    S.W.box({parent:g,size:[type==='ram'?.9:.65,.08,.52],pos:[0,0,0],color:type==='ssd'?'#26384c':'#163b35',outline:C.cyan});
    S.W.box({parent:g,size:[type==='ram'?.62:.34,.07,.28],pos:[0,.08,0],color:'#111827'});
    for(let i=0;i<8;i++) S.W.box({parent:g,size:[.045,.03,.08],pos:[-.28+i*.08,.02,.3],color:'#e3c56a',outline:false});
  } else if(type==='hdd') {
    S.W.cylinder({parent:g,r:.28,h:.12,pos:[0,0,0],color:'#8f9eaf',sides:24});
    S.W.cylinder({parent:g,r:.19,h:.015,pos:[0,.13,0],color:'#dce8f1',sides:24});
  } else if(type==='battery') {
    S.W.box({parent:g,size:[.3,.55,.22],pos:[0,0,0],color:'#34d399'}); S.W.box({parent:g,size:[.12,.08,.12],pos:[0,.55,0],color:'#cbd5e1'});
  } else {
    S.W.box({parent:g,size:[.7,.46,.08],pos:[0,0,0],color:'#101827'}); screen(S,g,[0,.04,.05],[.62,.36],{});
  }
  const names={processor:'CPU',ram:'RAM',ssd:'SSD',hdd:'HDD',battery:'BATERAI'};
  if(names[type]) S.W.sprite({parent:g,pos:[0,.22,.02],size:[.72,.25],anchor:'center',draw:(ctx)=>{ctx.fillStyle='#071320';ctx.strokeStyle=C.cyan;ctx.lineWidth=.018;ctx.beginPath();ctx.roundRect(-.34,-.115,.68,.23,.045);ctx.fill();ctx.stroke();ctx.fillStyle='#e8fbff';ctx.font='bold .15px Poppins';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(names[type],0,.008);}});
  return g;
}

export function portal(S,pos=[0,1.3,0]) {
  return S.W.sprite({pos,size:[2.1,2.6],anchor:'center',layer:2,draw:(ctx,t)=>{ctx.save();ctx.strokeStyle=C.cyan;ctx.shadowColor=C.cyan;ctx.shadowBlur=.18;ctx.lineWidth=.055;ctx.beginPath();ctx.ellipse(0,0,.75,1.1,0,0,7);ctx.stroke();ctx.lineWidth=.018;for(let i=0;i<7;i++){ctx.beginPath();ctx.ellipse(0,0,.55+i*.06,.85+i*.06,Math.sin(t+i)*.1,0,7);ctx.stroke();}ctx.restore();}});
}

export function label(ctx,W,H,text,x,y,color='#ffffff',size=.038) {
  ctx.save(); ctx.font=`700 ${W*size}px Poppins, Arial`; ctx.textAlign='center'; ctx.textBaseline='middle'; const tw=ctx.measureText(text).width; const ph=W*.025; ctx.fillStyle='rgba(9,17,29,.76)'; ctx.beginPath(); ctx.roundRect(x-tw/2-ph,y-W*.035,tw+ph*2,W*.07,W*.02); ctx.fill(); ctx.strokeStyle='rgba(255,255,255,.2)'; ctx.lineWidth=2; ctx.stroke(); ctx.fillStyle=color; ctx.fillText(text,x,y); ctx.restore();
}

export function year(ctx,W,H,text) { label(ctx,W,H,text,W*.16,H*.1,C.yellow,.065); }

export function split(ctx,W,H,left='DEK',right='LAP') {
  ctx.save(); ctx.strokeStyle='rgba(255,255,255,.45)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(W/2,H*.18);ctx.lineTo(W/2,H*.34);ctx.moveTo(W/2,H*.67);ctx.lineTo(W/2,H*.72);ctx.stroke();label(ctx,W,H,left,W*.25,H*.16,C.cyan,.047);label(ctx,W,H,right,W*.75,H*.16,C.pale,.047);ctx.restore();
}

export function title(ctx,W,H) {
  ctx.save(); ctx.fillStyle='rgba(6,14,25,.72)';ctx.fillRect(0,H*.55,W,H*.19);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ffffff';ctx.font=`700 ${W*.065}px Poppins, Arial`;ctx.fillText('PC & LAPTOP: DUA SAUDARA',W/2,H*.62);ctx.fillStyle=C.cyan;ctx.font=`700 ${W*.043}px Poppins, Arial`;ctx.fillText('SATU IDE, DUA BENTUK',W/2,H*.69);ctx.restore();
}
