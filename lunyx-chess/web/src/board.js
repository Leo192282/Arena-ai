import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { animationDuration, pieceMotion } from './motion.js';
import mapleUrl from './assets/wood-grain.jpg';
import walnutUrl from './assets/walnut-grain.jpg';

const THEMES={
 walnut:{light:0xfff5e2,dark:0xe8cfbe,trim:0xd6ad92,white:0xf5ead4,black:0x2a2928},
 ivory:{light:0xf2ead5,dark:0xa08b76,trim:0x6b5848,white:0xfff3d9,black:0x403933},
 forest:{light:0xe7e2c7,dark:0x627557,trim:0x354233,white:0xf7efda,black:0x303b2d},
 slate:{light:0xd2d3ce,dark:0x626a6c,trim:0x353e42,white:0xecebe5,black:0x2b3031},
 blue:{light:0xe0e7e7,dark:0x527486,trim:0x294956,white:0xf5eddf,black:0x263d49},
 rose:{light:0xefd8bc,dark:0x8d5c55,trim:0x53332f,white:0xf0e1cb,black:0x422d2c},
 mono:{light:0xf1f0e9,dark:0x41413e,trim:0x242424,white:0xffffff,black:0x1c1c1c}
};
const points=p=>p.map(([r,y])=>new THREE.Vector2(r,y));
const profiles={
 base:[[0,0],[.31,0],[.36,.02],[.38,.06],[.38,.10],[.36,.14],[.32,.16],[.31,.19],[.33,.21],[.33,.24],[.30,.27],[.23,.29]],
 p:[[.23,.29],[.23,.30],[.20,.33],[.17,.40],[.15,.52],[.13,.62],[.17,.65],[.19,.69],[.19,.72],[.15,.75]],
 r:[[.23,.29],[.23,.31],[.20,.35],[.18,.68],[.22,.70],[.25,.74],[.25,.79],[.23,.81],[0,.81]],
 n:[[.23,.29],[.23,.31],[.20,.36],[.18,.40],[.20,.44],[.21,.48]],
 b:[[.23,.29],[.23,.31],[.20,.35],[.15,.55],[.13,.69],[.18,.71],[.20,.74],[.20,.78],[.16,.81],[.15,.85],[.13,.94],[.09,1.02],[.04,1.07],[0,1.08]],
 q:[[.23,.29],[.23,.31],[.20,.35],[.15,.60],[.13,.76],[.18,.79],[.20,.82],[.20,.86],[.16,.89],[.19,.98],[.24,1.10],[.25,1.13],[.21,1.16],[0,1.16]],
 k:[[.23,.29],[.23,.31],[.20,.35],[.15,.62],[.14,.79],[.19,.82],[.21,.85],[.20,.90],[.17,.93],[.19,1.03],[.18,1.10],[.12,1.13],[0,1.13]]
};
const geometries={}; for(const [type,profile] of Object.entries(profiles)) geometries[type]=new THREE.LatheGeometry(points(profile),40);
const ball=new THREE.SphereGeometry(1,24,16);
const squareBox=new THREE.BoxGeometry(1,1,1);
const knightShape=new THREE.Shape();
knightShape.moveTo(-.18,.38);knightShape.bezierCurveTo(-.19,.57,-.22,.77,-.13,.96);knightShape.bezierCurveTo(-.08,1.07,-.02,1.12,.01,1.19);knightShape.lineTo(.08,1.12);knightShape.lineTo(.15,1.16);knightShape.bezierCurveTo(.18,1.04,.17,.97,.20,.90);knightShape.bezierCurveTo(.24,.84,.30,.77,.36,.73);knightShape.bezierCurveTo(.41,.69,.40,.62,.34,.60);knightShape.lineTo(.26,.58);knightShape.bezierCurveTo(.18,.57,.12,.63,.06,.67);knightShape.bezierCurveTo(.08,.53,.15,.46,.17,.38);knightShape.closePath();
const knightGeo=new THREE.ExtrudeGeometry(knightShape,{depth:.19,bevelEnabled:true,bevelThickness:.055,bevelSize:.04,bevelSegments:4,steps:1,curveSegments:12});knightGeo.translate(0,0,-.095);
const eyes={w:new THREE.MeshStandardMaterial({color:0x6d5b48,roughness:.45}),b:new THREE.MeshStandardMaterial({color:0x8e8676,roughness:.5})};
function mesh(g,m){const o=new THREE.Mesh(g,m);o.castShadow=true;o.receiveShadow=true;return o;}
function piece(type,color,materials){
 const mat=materials[color],g=new THREE.Group();g.add(mesh(geometries.base,mat));g.add(mesh(geometries[type],mat));
 if(type==='p'){const s=mesh(ball,mat);s.scale.setScalar(.16);s.position.y=.85;g.add(s);}
 if(type==='r'){for(let i=0;i<4;i++){const b=mesh(squareBox,mat);b.scale.set(.11,.12,.10);b.position.set(Math.cos(i*Math.PI/2)*.18,.89,Math.sin(i*Math.PI/2)*.18);g.add(b);}}
 if(type==='n'){const head=new THREE.Group();head.rotation.y=color==='w'?0:Math.PI;head.add(mesh(knightGeo,mat));for(const side of [-1,1]){const eye=mesh(ball,eyes[color]);eye.scale.setScalar(.018);eye.position.set(.12,.95,side*.14);head.add(eye);}g.add(head);}
 if(type==='b'){const b=mesh(ball,mat);b.scale.setScalar(.065);b.position.y=1.10;g.add(b);}
 if(type==='q'){for(let i=0;i<8;i++){let a=i*Math.PI/4;const b=mesh(ball,mat);b.scale.setScalar(.055);b.position.set(.21*Math.cos(a),1.14,.21*Math.sin(a));g.add(b);}const c=mesh(ball,mat);c.scale.setScalar(.09);c.position.y=1.14;g.add(c);}
 if(type==='k'){const a=mesh(squareBox,mat);a.scale.set(.065,.22,.06);a.position.y=1.2;g.add(a);const b=mesh(squareBox,mat);b.scale.set(.18,.06,.06);b.position.y=1.21;g.add(b);}
 // Pieces cast shadows onto the board; disabling self-shadow avoids mobile shadow-map acne.
 g.traverse(o=>{if(o.isMesh)o.receiveShadow=false;});return g;
}
function pos(square){return {x:square.charCodeAt(0)-97-3.5,z:3.5-(Number(square[1])-1)};}
export function createBoard(canvas,onSquare){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(33,1,.1,100);const ambient=new THREE.HemisphereLight(0xffefd5,0x4b4037,1.1);scene.add(ambient);
 const lamp=new THREE.DirectionalLight(0xffeddb,2.7);lamp.position.set(-6,11,7);lamp.castShadow=true;lamp.shadow.mapSize.set(1536,1536);Object.assign(lamp.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:40});lamp.shadow.bias=-.00025;lamp.shadow.normalBias=.025;lamp.shadow.radius=3;scene.add(lamp);
 const board=new THREE.Group();scene.add(board);const tileGroup=new THREE.Group();board.add(tileGroup);const pieceGroup=new THREE.Group();board.add(pieceGroup);const markGroup=new THREE.Group();board.add(markGroup);const threatGroup=new THREE.Group();board.add(threatGroup);const effectGroup=new THREE.Group();board.add(effectGroup);
 const tiles=[], surfaceGeo=new THREE.BoxGeometry(.998,.11,.998);let currentTheme='walnut',mode='3d',flipped=false,animations=[],particles=[],warningMeshes=[],flashUntil=0,effectsEnabled=true;
 const loader=new THREE.TextureLoader();const maple=loader.load(mapleUrl),walnut=loader.load(walnutUrl);for(const tex of [maple,walnut]){tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());}
 const tileMaterials={light:new THREE.MeshStandardMaterial({map:maple,roughness:.58}),dark:new THREE.MeshStandardMaterial({map:walnut,roughness:.55})};
 const trimMaterial=new THREE.MeshStandardMaterial({map:walnut,roughness:.48});const mats={w:new THREE.MeshStandardMaterial({roughness:.31,metalness:.01}),b:new THREE.MeshStandardMaterial({roughness:.26,metalness:.06})};
 const plinth=mesh(new RoundedBoxGeometry(8.78,.36,8.78,3,.07),trimMaterial);plinth.position.y=-.25;plinth.receiveShadow=true;board.add(plinth);
 const frameGeomH=new THREE.BoxGeometry(8.70,.16,.34),frameGeomV=new THREE.BoxGeometry(.34,.16,8.02);
 for(const [geo,x,z] of [[frameGeomH,0,-4.20],[frameGeomH,0,4.20],[frameGeomV,-4.20,0],[frameGeomV,4.20,0]]){const rail=mesh(geo,trimMaterial);rail.position.set(x,-.04,z);board.add(rail);}
 const trimLine=new THREE.MeshStandardMaterial({color:0x2b180f,roughness:.5});
 for(const [w,d,x,z] of [[8.1,.025,0,-4.04],[8.1,.025,0,4.04],[.025,8.1,-4.04,0],[.025,8.1,4.04,0]]){const line=mesh(new THREE.BoxGeometry(w,.02,d),trimLine);line.position.set(x,.045,z);board.add(line);}
 for(let r=0;r<8;r++) for(let f=0;f<8;f++){const square=String.fromCharCode(97+f)+(r+1),t=mesh(surfaceGeo,(f+r)%2===0?tileMaterials.dark:tileMaterials.light);t.position.set(f-3.5,0,3.5-r);if((f*3+r*7)%4===0)t.rotation.y=Math.PI;t.userData.square=square;t.receiveShadow=true;t.castShadow=false;tiles.push(t);tileGroup.add(t);}
 const plane=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.ShadowMaterial({opacity:.17}));plane.rotation.x=-Math.PI/2;plane.position.y=-.52;plane.receiveShadow=true;scene.add(plane);
 function setTheme(name){currentTheme=THEMES[name]?name:'walnut';const t=THEMES[currentTheme];tileMaterials.light.color.setHex(t.light);tileMaterials.dark.color.setHex(t.dark);trimMaterial.color.setHex(t.trim);mats.w.color.setHex(t.white);mats.b.color.setHex(t.black);}
 function cameraPosition(){if(mode==='2d'){camera.position.set(0,17,flipped?-.02:.02);camera.up.set(0,0,flipped?1:-1);}else{camera.up.set(0,1,0);camera.position.set(0,15.7,flipped?-5.8:5.8);}camera.lookAt(0,0,0);}
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;const distance=mode==='2d'?17:16.74; camera.fov=Math.max(35,2*Math.atan(5.3/(distance*Math.min(w/h,1)))*180/Math.PI);cameraPosition();camera.updateProjectionMatrix();}
 function setView(v){mode=v;cameraPosition();resize();} function flip(){flipped=!flipped;cameraPosition();}
 function clearGroup(group){while(group.children.length){const obj=group.children[0];group.remove(obj);obj.traverse(o=>{if(o.userData.owned){o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();}});}}
 function clearEffects(){clearGroup(effectGroup);particles=[];animations=[];}
 function burst(square,color,count=18){const p=pos(square);for(let i=0;i<count;i++){const material=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95});const part=new THREE.Mesh(new THREE.BoxGeometry(.09+Math.random()*.08,.09,.09),material);part.userData.owned=true;part.position.set(p.x,.3+Math.random()*.4,p.z);effectGroup.add(part);particles.push({part,start:performance.now(),vx:(Math.random()-.5)*3,vy:1+Math.random()*2,vz:(Math.random()-.5)*3});}}
 function slash(square){const p=pos(square);const slash=new THREE.Mesh(new THREE.PlaneGeometry(.15,1.55),new THREE.MeshBasicMaterial({color:0xffe9bb,transparent:true,opacity:.95,side:THREE.DoubleSide,depthWrite:false}));slash.userData.owned=true;slash.position.set(p.x,.72,p.z);slash.rotation.set(-.3,0,.7);effectGroup.add(slash);particles.push({part:slash,start:performance.now(),vx:0,vy:0,vz:0,life:230});}
 function setPieces(chess, move, config={}){
   pieceGroup.clear();clearEffects();
   const dramatic=effectsEnabled&&config.effects!==false,duration=move?animationDuration(move,dramatic,config.mate):0;
   let rookFrom=null,rookTo=null;
   if(move?.flags?.includes('k')){rookFrom='h'+move.from[1];rookTo='f'+move.from[1];}
   if(move?.flags?.includes('q')){rookFrom='a'+move.from[1];rookTo='d'+move.from[1];}
   for(const row of chess.board())for(const p of row){if(!p)continue;const isMover=move&&p.square===move.to,isRook=rookTo&&p.square===rookTo&&p.type==='r';
    // A promoting pawn remains a pawn in flight and changes on arrival.
    const displayType=isMover&&move.promotion?'p':p.type,g=piece(displayType,p.color,mats),target=pos(p.square);g.position.set(target.x,.065,target.z);g.userData.square=p.square;
    if(isMover||isRook){const start=pos(isRook?rookFrom:move.from);g.position.set(start.x,.065,start.z);animations.push({g,start,target,startTime:performance.now(),duration,move,config,dramatic,secondary:!!isRook,type:isRook?'r':move.piece,promote:isMover&&move.promotion?{type:p.type,color:p.color,square:p.square}:null,hit:false,mateDone:false});}
    pieceGroup.add(g);
   }
   if(move?.captured && dramatic){let square=move.to;if(move.flags?.includes('e'))square=move.to[0]+String(Number(move.to[1])+(move.color==='w'?-1:1));const old=piece(move.captured,move.color==='w'?'b':'w',mats),p=pos(square);old.position.set(p.x,.065,p.z);old.userData.captured=true;pieceGroup.add(old);const anim=animations.find(a=>!a.secondary);if(anim){anim.victim=old;anim.victimSquare=square;}}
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
   let travel=a.dramatic&&a.move.captured?Math.min(1,elapsed/(a.duration-100)):t;
   const motion=pieceMotion(a.type,travel,a.start,a.target);a.g.position.set(motion.x,.065+motion.y,motion.z);a.g.rotation.set(motion.tiltX,motion.spin,motion.tiltZ);
   if(!a.secondary&&a.dramatic&&a.move.captured&&!a.hit&&travel>=.96){a.hit=true;if(a.victim)pieceGroup.remove(a.victim);burst(a.victimSquare||a.move.to,a.move.color==='w'?0xffd3a8:0xffc768);slash(a.move.to);a.config.onImpact?.();}
   if(t>=1&&a.promote){const promoted=piece(a.promote.type,a.promote.color,mats);promoted.userData.square=a.promote.square;promoted.position.set(a.target.x,.065,a.target.z);pieceGroup.remove(a.g);pieceGroup.add(promoted);}
   if(t>=1&&!a.secondary&&a.config.mate&&a.dramatic&&!a.mateDone){a.mateDone=true;const king=pieceGroup.children.find(x=>x.userData.square===a.config.king);if(king){king.rotation.z=1.25;king.position.y=.2;}if(a.config.king)burst(a.config.king,0xffdbc0,30);a.config.onMate?.();}
   return t<1;
  });
  for(const g of pieceGroup.children)if(g.userData.shake&&!animations.some(a=>a.g===g))g.position.x=pos(g.userData.square).x+Math.sin(now*.035)*.018;
  particles=particles.filter(p=>{const time=(now-p.start)/1000,life=(p.life||750)/1000;if(time>life){effectGroup.remove(p.part);p.part.geometry.dispose();p.part.material.dispose();return false;}p.part.position.x+=p.vx*.016;p.part.position.z+=p.vz*.016;p.part.position.y+= (p.vy-3*time)*.016;p.part.rotation.x+=.06;p.part.rotation.z+=.08;p.part.material.opacity=1-time/life;return true;});renderer.render(scene,camera);}
 setTheme('walnut');resize();window.addEventListener('resize',resize);raf=requestAnimationFrame(loop);
 function screenPosition(square){const p=pos(square),v=new THREE.Vector3(p.x,.5,p.z).project(camera);return {x:(v.x+1)*50,y:(1-v.y)*50};}
 return {setTheme,setView,flip,setPieces,marks,screenPosition,setThreats,setEffectsEnabled,spotlight,resize,destroy(){cancelAnimationFrame(raf);window.removeEventListener('resize',resize);renderer.dispose();}};
}
