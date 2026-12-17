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
 const board=new THREE.Group();scene.add(board);const tileGroup=new THREE.Group();board.add(tileGroup);const pieceGroup=new THREE.Group();board.add(pieceGroup);const markGroup=new THREE.Group();board.add(markGroup);
 const tiles=[], surfaceGeo=new THREE.BoxGeometry(.998,.11,.998);let currentTheme='walnut',mode='3d',flipped=false,animations=[];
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
 function setPieces(chess, move){
   pieceGroup.clear();animations=[];
   for(const row of chess.board())for(const p of row){if(!p)continue;const g=piece(p.type,p.color,mats), target=pos(p.square);g.position.set(target.x,.065,target.z);
    if(move && p.square===move.to){const start=pos(move.from);g.position.set(start.x,.065,start.z);animations.push({g,start,target,startTime:performance.now(),knight:p.type==='n'});}
    pieceGroup.add(g);
   }
 }
 function marks(selected,moves,last,hint){while(markGroup.children.length){const old=markGroup.children[0];markGroup.remove(old);old.geometry.dispose();old.material.dispose();}
  function add(square,color,opacity,size){const p=pos(square), mat=new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false});const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),mat);m.rotation.x=-Math.PI/2;m.position.set(p.x,.062,p.z);markGroup.add(m);}
  if(last){add(last.from,0xffdc80,.25,.99);add(last.to,0xffdc80,.25,.99);} if(selected)add(selected,0xf8d081,.55,.99);
  for(const m of moves){const p=pos(m.to), circle=new THREE.Mesh(new THREE.CircleGeometry(.12,24),new THREE.MeshBasicMaterial({color:0x213825,transparent:true,opacity:.48,depthWrite:false}));circle.rotation.x=-Math.PI/2;circle.position.set(p.x,.07,p.z);markGroup.add(circle);} if(hint){add(hint.from,0x8ce495,.52,.94);add(hint.to,0x8ce495,.52,.94);}
 }
 const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();canvas.addEventListener('pointerup',e=>{const rect=canvas.getBoundingClientRect();pointer.set((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(tiles)[0];if(hit)onSquare(hit.object.userData.square);});
 let raf;function loop(now){raf=requestAnimationFrame(loop);animations=animations.filter(a=>{const t=Math.min(1,(now-a.startTime)/280),u=1-Math.pow(1-t,3);a.g.position.set(a.start.x+(a.target.x-a.start.x)*u,.065+(a.knight?Math.sin(Math.PI*t)*.34:Math.sin(Math.PI*t)*.12),a.start.z+(a.target.z-a.start.z)*u);return t<1;});renderer.render(scene,camera);}
 setTheme('walnut');resize();window.addEventListener('resize',resize);raf=requestAnimationFrame(loop);
 return {setTheme,setView,flip,setPieces,marks,resize,destroy(){cancelAnimationFrame(raf);window.removeEventListener('resize',resize);renderer.dispose();}};
}
