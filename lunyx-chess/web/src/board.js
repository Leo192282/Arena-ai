import * as THREE from 'three';

const THEMES={
 walnut:{light:0xe5c99f,dark:0x895a38,trim:0x482b1c,white:0xe9dbbe,black:0x352821},
 ivory:{light:0xf2ead5,dark:0xa08b76,trim:0x6b5848,white:0xfff3d9,black:0x403933},
 forest:{light:0xe7e2c7,dark:0x627557,trim:0x354233,white:0xf7efda,black:0x303b2d},
 slate:{light:0xd2d3ce,dark:0x626a6c,trim:0x353e42,white:0xecebe5,black:0x2b3031},
 blue:{light:0xe0e7e7,dark:0x527486,trim:0x294956,white:0xf5eddf,black:0x263d49},
 rose:{light:0xefd8bc,dark:0x8d5c55,trim:0x53332f,white:0xf0e1cb,black:0x422d2c},
 mono:{light:0xf1f0e9,dark:0x41413e,trim:0x242424,white:0xffffff,black:0x1c1c1c}
};
const points=p=>p.map(([r,y])=>new THREE.Vector2(r,y));
const profiles={
 base:[[0,0],[.3,0],[.36,.04],[.37,.10],[.34,.14],[.29,.17],[.28,.21],[.30,.24],[.28,.28]],
 p:[[.23,.25],[.22,.31],[.15,.56],[.13,.64],[.19,.68],[.2,.72],[.16,.76]],
 r:[[.23,.25],[.22,.34],[.18,.69],[.24,.73],[.25,.80],[.24,.84]],
 n:[[.23,.25],[.23,.34],[.18,.44],[.19,.48]],
 b:[[.23,.25],[.22,.34],[.13,.69],[.19,.72],[.20,.76],[.14,.80],[.13,.92],[.08,1.00],[0,1.06]],
 q:[[.23,.25],[.22,.34],[.12,.75],[.20,.81],[.22,.85],[.20,.91],[.17,.94],[.24,1.06],[.24,1.10]],
 k:[[.23,.25],[.22,.34],[.13,.78],[.19,.83],[.20,.88],[.17,.93],[.19,1.02],[.18,1.07],[.12,1.11]]
};
const geometries={}; for(const [type,profile] of Object.entries(profiles)) geometries[type]=new THREE.LatheGeometry(points(profile),24);
const ball=new THREE.SphereGeometry(1,20,12);
const squareBox=new THREE.BoxGeometry(1,1,1);
const knightShape=new THREE.Shape(); knightShape.moveTo(-.16,.36); knightShape.lineTo(-.17,.65); knightShape.lineTo(-.10,.88); knightShape.lineTo(.02,1.01); knightShape.lineTo(.04,1.10); knightShape.lineTo(.14,1.00); knightShape.lineTo(.17,.82); knightShape.lineTo(.34,.67); knightShape.lineTo(.31,.57); knightShape.lineTo(.21,.54); knightShape.lineTo(.04,.63); knightShape.lineTo(.13,.39); knightShape.closePath();
const knightGeo=new THREE.ExtrudeGeometry(knightShape,{depth:.19,bevelEnabled:true,bevelThickness:.035,bevelSize:.025,bevelSegments:2,steps:1});knightGeo.translate(0,0,-.095);
function mesh(g,m){const o=new THREE.Mesh(g,m);o.castShadow=true;o.receiveShadow=true;return o;}
function piece(type,color,materials){
 const mat=materials[color],g=new THREE.Group();g.add(mesh(geometries.base,mat));g.add(mesh(geometries[type],mat));
 if(type==='p'){const s=mesh(ball,mat);s.scale.setScalar(.16);s.position.y=.85;g.add(s);}
 if(type==='r'){for(let i=0;i<4;i++){const b=mesh(squareBox,mat);b.scale.set(.11,.12,.10);b.position.set(Math.cos(i*Math.PI/2)*.18,.89,Math.sin(i*Math.PI/2)*.18);g.add(b);}}
 if(type==='n'){const k=mesh(knightGeo,mat);k.rotation.y=color==='w'?0:Math.PI;g.add(k);}
 if(type==='b'){const b=mesh(ball,mat);b.scale.setScalar(.065);b.position.y=1.10;g.add(b);}
 if(type==='q'){for(let i=0;i<8;i++){let a=i*Math.PI/4;const b=mesh(ball,mat);b.scale.setScalar(.055);b.position.set(.21*Math.cos(a),1.14,.21*Math.sin(a));g.add(b);}const c=mesh(ball,mat);c.scale.setScalar(.09);c.position.y=1.14;g.add(c);}
 if(type==='k'){const a=mesh(squareBox,mat);a.scale.set(.065,.22,.06);a.position.y=1.2;g.add(a);const b=mesh(squareBox,mat);b.scale.set(.18,.06,.06);b.position.y=1.21;g.add(b);}
 return g;
}
function pos(square){return {x:square.charCodeAt(0)-97-3.5,z:3.5-(Number(square[1])-1)};}
export function createBoard(canvas,onSquare){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(33,1,.1,100);const ambient=new THREE.HemisphereLight(0xffefd5,0x423027,2);scene.add(ambient);
 const lamp=new THREE.DirectionalLight(0xffe4bf,3);lamp.position.set(-5,12,7);lamp.castShadow=true;lamp.shadow.mapSize.set(1024,1024);Object.assign(lamp.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:40});lamp.shadow.bias=-.0003;scene.add(lamp);
 const board=new THREE.Group();scene.add(board);const tileGroup=new THREE.Group();board.add(tileGroup);const pieceGroup=new THREE.Group();board.add(pieceGroup);const markGroup=new THREE.Group();board.add(markGroup);const threatGroup=new THREE.Group();board.add(threatGroup);const effectGroup=new THREE.Group();board.add(effectGroup);
 const tiles=[], surfaceGeo=new THREE.BoxGeometry(.998,.11,.998);let currentTheme='walnut',mode='3d',flipped=false,animations=[],particles=[],warningMeshes=[],flashUntil=0,effectsEnabled=true;
 const tileMaterials={light:new THREE.MeshStandardMaterial({roughness:.76}),dark:new THREE.MeshStandardMaterial({roughness:.76})};
 const trimMaterial=new THREE.MeshStandardMaterial({roughness:.7});const mats={w:new THREE.MeshStandardMaterial({roughness:.28,metalness:.04}),b:new THREE.MeshStandardMaterial({roughness:.3,metalness:.03})};
 const plinth=mesh(new THREE.BoxGeometry(8.62,.36,8.62),trimMaterial);plinth.position.y=-.24;plinth.receiveShadow=true;board.add(plinth);
 const foot=mesh(new THREE.BoxGeometry(8.85,.12,8.85),trimMaterial);foot.position.y=-.44;foot.receiveShadow=true;board.add(foot);
 for(let r=0;r<8;r++) for(let f=0;f<8;f++){const square=String.fromCharCode(97+f)+(r+1),t=mesh(surfaceGeo,(f+r)%2===0?tileMaterials.dark:tileMaterials.light);t.position.set(f-3.5,0,3.5-r);t.userData.square=square;t.receiveShadow=true;t.castShadow=false;tiles.push(t);tileGroup.add(t);}
 const plane=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.17}));plane.rotation.x=-Math.PI/2;plane.position.y=-.52;plane.receiveShadow=true;scene.add(plane);
 function setTheme(name){currentTheme=THEMES[name]?name:'walnut';const t=THEMES[currentTheme];tileMaterials.light.color.setHex(t.light);tileMaterials.dark.color.setHex(t.dark);trimMaterial.color.setHex(t.trim);mats.w.color.setHex(t.white);mats.b.color.setHex(t.black);}
 function cameraPosition(){if(mode==='2d'){camera.position.set(0,17,flipped?-.02:.02);camera.up.set(0,0,flipped?1:-1);}else{camera.up.set(0,1,0);camera.position.set(0,11.8,flipped?-11.7:11.7);}camera.lookAt(0,0,0);}
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;const distance=mode==='2d'?17:16.6; camera.fov=Math.max(35,2*Math.atan(5.3/(distance*Math.min(w/h,1)))*180/Math.PI);cameraPosition();camera.updateProjectionMatrix();}
 function setView(v){mode=v;cameraPosition();resize();} function flip(){flipped=!flipped;cameraPosition();}
 function clearGroup(group){while(group.children.length){const obj=group.children[0];group.remove(obj);obj.traverse(o=>{if(o.userData.owned){o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();}});}}
 function clearEffects(){clearGroup(effectGroup);particles=[];animations=[];}
 function burst(square,color,count=18){const p=pos(square);for(let i=0;i<count;i++){const material=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95});const part=new THREE.Mesh(new THREE.BoxGeometry(.09+Math.random()*.08,.09,.09),material);part.userData.owned=true;part.position.set(p.x,.3+Math.random()*.4,p.z);effectGroup.add(part);particles.push({part,start:performance.now(),vx:(Math.random()-.5)*3,vy:1+Math.random()*2,vz:(Math.random()-.5)*3});}}
 function slash(square){const p=pos(square);const slash=new THREE.Mesh(new THREE.PlaneGeometry(.15,1.55),new THREE.MeshBasicMaterial({color:0xffe9bb,transparent:true,opacity:.95,side:THREE.DoubleSide,depthWrite:false}));slash.userData.owned=true;slash.position.set(p.x,.72,p.z);slash.rotation.set(-.3,0,.7);effectGroup.add(slash);particles.push({part:slash,start:performance.now(),vx:0,vy:0,vz:0,life:230});}
 function setPieces(chess, move, config={}){
   pieceGroup.clear();clearEffects();
   const dramatic=effectsEnabled&&config.effects!==false;
   for(const row of chess.board())for(const p of row){if(!p)continue;const g=piece(p.type,p.color,mats), target=pos(p.square);g.position.set(target.x,.065,target.z);g.userData.square=p.square;
    if(move && p.square===move.to){const start=pos(move.from);g.position.set(start.x,.065,start.z);animations.push({g,start,target,startTime:performance.now(),duration:dramatic?(config.mate?1450:move.captured?650:280):280,knight:p.type==='n',move,config,dramatic,hit:false,mateDone:false});}
    pieceGroup.add(g);
   }
   if(move?.captured && dramatic){let square=move.to;if(move.flags?.includes('e'))square=move.to[0]+String(Number(move.to[1])+(move.color==='w'?-1:1));const old=piece(move.captured,move.color==='w'?'b':'w',mats),p=pos(square);old.position.set(p.x,.065,p.z);old.userData.captured=true;pieceGroup.add(old);const anim=animations[0];if(anim){anim.victim=old;anim.victimSquare=square;}}
 }
 function setEffectsEnabled(enabled){effectsEnabled=enabled;if(!enabled){clearEffects();clearGroup(threatGroup);warningMeshes=[];}}
 function setThreats(threats,checked,selected,preview=false){
   clearGroup(threatGroup);warningMeshes=[];for(const g of pieceGroup.children){if(!g.userData.square)continue;g.userData.shake=false;if(!animations.some(a=>a.g===g))g.position.x=pos(g.userData.square).x;}if(!effectsEnabled)return;
   function squareMark(square,color,opacity){const p=pos(square),m=new THREE.Mesh(new THREE.PlaneGeometry(.97,.97),new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:THREE.DoubleSide}));m.userData.owned=true;m.rotation.x=-Math.PI/2;m.position.set(p.x,.073,p.z);threatGroup.add(m);warningMeshes.push(m);}
   for(const t of threats){const threatened=pieceGroup.children.find(g=>g.userData.square===t.square);if(threatened&&t.type==='p')threatened.userData.shake=true;const p=pos(t.square),color=t.severity==='critical'?0x9b1745:t.guarded?0xffa72b:0xff2025;squareMark(t.square,color,.34);
     const ring=new THREE.Mesh(new THREE.RingGeometry(.39,.43,40),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.72,side:THREE.DoubleSide,depthWrite:false}));ring.userData.owned=true;ring.rotation.x=-Math.PI/2;ring.position.set(p.x,.09,p.z);threatGroup.add(ring);
     if(t.type==='q'){const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#971c39';ctx.beginPath();ctx.arc(64,64,48,0,Math.PI*2);ctx.fill();ctx.fillStyle='white';ctx.font='bold 85px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('!',64,67);const texture=new THREE.CanvasTexture(c);const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,transparent:true}));sprite.userData.owned=true;sprite.position.set(p.x,1.75,p.z);sprite.scale.set(.65,.65,1);threatGroup.add(sprite);warningMeshes.push(sprite);}
     if(selected===t.square || preview){for(const a of t.attackers){const from=pos(a);const geo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(from.x,.15,from.z),new THREE.Vector3(p.x,.15,p.z)]);const line=new THREE.Line(geo,new THREE.LineDashedMaterial({color,transparent:true,opacity:.8,dashSize:.15,gapSize:.1}));line.userData.owned=true;line.computeLineDistances();threatGroup.add(line);}}
   }
   if(checked){squareMark(checked,0x9b002c,.48);const p=pos(checked);for(let i=0;i<3;i++){const pts=[new THREE.Vector3(p.x-.32+i*.18,.09,p.z-.35),new THREE.Vector3(p.x-.14+i*.14,.09,p.z-.05),new THREE.Vector3(p.x-.20+i*.18,.09,p.z+.10),new THREE.Vector3(p.x+.02+i*.16,.09,p.z+.35)];const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0xffd4bf}));line.userData.owned=true;threatGroup.add(line);}}
 }
 function spotlight(threat){if(!effectsEnabled||!threat)return;flashUntil=performance.now()+500;for(const tile of tiles){if(tile.userData.square===threat.square||threat.attackers.includes(tile.userData.square))continue;const p=pos(tile.userData.square),m=new THREE.Mesh(new THREE.PlaneGeometry(.99,.99),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.4,depthWrite:false}));m.userData.owned=true;m.userData.spotlight=true;m.rotation.x=-Math.PI/2;m.position.set(p.x,.08,p.z);effectGroup.add(m);}}
 function marks(selected,moves,last,hint){while(markGroup.children.length){const old=markGroup.children[0];markGroup.remove(old);old.geometry.dispose();old.material.dispose();}
  function add(square,color,opacity,size){const p=pos(square), mat=new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false});const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),mat);m.rotation.x=-Math.PI/2;m.position.set(p.x,.062,p.z);markGroup.add(m);}
  if(last){add(last.from,0xffdc80,.25,.99);add(last.to,0xffdc80,.25,.99);} if(selected)add(selected,0xf8d081,.55,.99);
  for(const m of moves){const p=pos(m.to), circle=new THREE.Mesh(new THREE.CircleGeometry(.12,24),new THREE.MeshBasicMaterial({color:0x213825,transparent:true,opacity:.48,depthWrite:false}));circle.rotation.x=-Math.PI/2;circle.position.set(p.x,.07,p.z);markGroup.add(circle);} if(hint){add(hint.from,0x8ce495,.52,.94);add(hint.to,0x8ce495,.52,.94);}
 }
 const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();canvas.addEventListener('pointerup',e=>{const rect=canvas.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(tiles)[0];if(hit)onSquare(hit.object.userData.square);});
 let raf;function loop(now){raf=requestAnimationFrame(loop);
  if(flashUntil&&now>flashUntil){for(const obj of [...effectGroup.children])if(obj.userData.spotlight){effectGroup.remove(obj);obj.geometry.dispose();obj.material.dispose();}flashUntil=0;}
  for(const m of warningMeshes){if(m.isSprite){m.position.y=1.75+Math.sin(now*.006)*.1;}else m.material.opacity=.30+.12*(.5+.5*Math.sin(now*.005));}
  animations=animations.filter(a=>{const elapsed=now-a.startTime;let t=Math.min(1,elapsed/a.duration);
   // A tenth of a second of hit-stop holds the attacking piece at the point of impact.
   let travel=a.dramatic&&a.move.captured?Math.min(1,elapsed/(a.duration-100)):t;const u=1-Math.pow(1-travel,3);
   a.g.position.set(a.start.x+(a.target.x-a.start.x)*u,.065+(a.knight?Math.sin(Math.PI*travel)*.34:Math.sin(Math.PI*travel)*.12),a.start.z+(a.target.z-a.start.z)*u);
   if(a.dramatic&&a.move.captured&&!a.hit&&travel>=.96){a.hit=true;if(a.victim)pieceGroup.remove(a.victim);burst(a.victimSquare||a.move.to,a.move.color==='w'?0xffd3a8:0xffc768);slash(a.move.to);a.config.onImpact?.();}
   if(t>=1&&a.config.mate&&a.dramatic&&!a.mateDone){a.mateDone=true;const king=pieceGroup.children.find(x=>x.userData.square===a.config.king);if(king){king.rotation.z=1.25;king.position.y=.2;}if(a.config.king)burst(a.config.king,0xffdbc0,30);a.config.onMate?.();}
   return t<1;
  });
  for(const g of pieceGroup.children)if(g.userData.shake&&!animations.some(a=>a.g===g))g.position.x=pos(g.userData.square).x+Math.sin(now*.035)*.018;
  particles=particles.filter(p=>{const time=(now-p.start)/1000,life=(p.life||750)/1000;if(time>life){effectGroup.remove(p.part);p.part.geometry.dispose();p.part.material.dispose();return false;}p.part.position.x+=p.vx*.016;p.part.position.z+=p.vz*.016;p.part.position.y+= (p.vy-3*time)*.016;p.part.rotation.x+=.06;p.part.rotation.z+=.08;p.part.material.opacity=1-time/life;return true;});renderer.render(scene,camera);}
 setTheme('walnut');resize();window.addEventListener('resize',resize);raf=requestAnimationFrame(loop);
 function screenPosition(square){const p=pos(square),v=new THREE.Vector3(p.x,.5,p.z).project(camera);return {x:(v.x+1)*50,y:(1-v.y)*50};}
 return {setTheme,setView,flip,setPieces,marks,screenPosition,setThreats,setEffectsEnabled,spotlight,resize,destroy(){cancelAnimationFrame(raf);window.removeEventListener('resize',resize);renderer.dispose();}};
}
