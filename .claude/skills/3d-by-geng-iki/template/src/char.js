import {THREE,cl,mix,rnd,reseed,M,mesh,tex,kotak,sdf,titik,blok,kapsul} from './util';
import {rambutGaya} from './gaya';
// UKURAN dari referensi: lebar kepala .60, tinggi tengkorak .60 (+rambut ~.09), total badan ~3 kepala
const HX=.30,HY=.31,HZ=.265;
const halus=(k)=>k*k*(3-2*k);
const rad=(u)=>mix(.215,.07,halus(cl((u+.75)/1.15)));    // dahi rata, dagu membulat lebar (referensi)
const tap=(u)=>1-.045*Math.pow(cl(-u),2);
const Yc=(k)=>-HY+k*2*HX;                               // tinggi fitur: k x lebar kepala di atas dagu
const Y_ALIS=Yc(.655),Y_MATA=Yc(.485),Y_HIDUNG=Yc(.355),Y_MULUT=Yc(.218),Y_RAMBUT=Yc(.84),XM=.112;
const bk=(bawah,atas,t)=>[(u)=>mix(bawah,atas,halus(cl((u+.75)/1.15))),(u)=>1-t*Math.pow(cl(-u),2)];
const BENTUK={asli:[rad,tap],oval:bk(.235,.075,.075),hati:bk(.21,.08,.1),bulat:bk(.245,.11,.02),kotak:bk(.17,.06,.02)};
rad.datar=true;for(const k in BENTUK)BENTUK[k][0].datar=true;
function depan(x,y,rd=rad,tp=tap){let a=0,b=HZ+.05;for(let i=0;i<24;i++){const z=(a+b)/2;if(sdf(x,y,z,HX,HY,HZ,rd,tp)>0)b=z;else a=z;}return a;}
const FW=.54,FH=.46,FY=-.04,PX=1024/FW;
function wajah(h,o,E){const w=1024,hh=Math.round(FH*PX);
 const MT=({biasa:[.094,.082,.064,.072],besar:[.108,.102,.082,.095],almond:[.11,.088,.074,.082],sipit:[.098,.056,.056,.054],bulat:[.098,.1,.078,.092]})[o.mata||'biasa'];
 const gambar=(x,E)=>{x.clearRect(0,0,w,hh);const X=v=>w/2+v*PX,Y=v=>(FY+FH/2-v)*PX,u=v=>v*PX;x.lineCap=x.lineJoin='round';
  // rona pipi
  for(const s of[-1,1]){const cx=X(s*.175),cy=Y(Y_HIDUNG-.01),q=x.createRadialGradient(cx,cy,0,cx,cy,u(.075));q.addColorStop(0,`rgba(230,95,70,${E.pipi})`);q.addColorStop(1,'rgba(230,95,70,0)');x.fillStyle=q;x.fillRect(cx-u(.08),cy-u(.08),u(.16),u(.16));}
  for(const s of[-1,1]){const cx=X(s*XM),cy=Y(Y_MATA),ew=u(MT[0]),eh=u(MT[1])*E.mata;
   if(E.tutup){x.strokeStyle='#2b160e';x.lineWidth=u(.014);x.beginPath();x.moveTo(cx-ew/2,cy+u(.008));x.quadraticCurveTo(cx,cy-u(.04),cx+ew/2,cy+u(.008));x.stroke();continue;}
   x.save();x.beginPath();x.roundRect(cx-ew/2,cy-eh/2,ew,eh,u(.017));x.fillStyle='#fdfbf6';x.fill();x.clip();
   const iw=u(MT[2]),ih=u(MT[3]),ix=cx-s*u(.004)+E.gx*u(.012),iy=cy+u(.004)+E.gy*u(.008);
   x.beginPath();x.roundRect(ix-iw/2,iy-ih/2,iw,ih,u(.02));x.fillStyle=o.iris||'#5a3320';x.fill();
   x.beginPath();x.roundRect(ix-iw*.3,iy-ih*.3,iw*.6,ih*.68,u(.012));x.fillStyle='#22100a';x.fill();
   x.fillStyle='#fff';x.beginPath();x.roundRect(ix+iw*.06,iy-ih*.36,u(.019),u(.019),u(.004));x.fill();x.beginPath();x.roundRect(ix-iw*.32,iy+ih*.14,u(.011),u(.011),u(.003));x.fill();
   if(E.kelopak>0){x.fillStyle=o.skin;x.fillRect(cx-ew,cy-eh,ew*2,eh*(.5+E.kelopak));x.fillStyle='#2b160e';x.fillRect(cx-ew,cy-eh/2+eh*E.kelopak,ew*2,u(.009));}
   x.restore();x.strokeStyle='#24120a';x.lineCap='round';const yl=cy-eh/2+eh*E.kelopak+u(.005);x.lineWidth=u(o.cewek?.0145:.011);x.beginPath();x.moveTo(cx-ew/2,yl);x.lineTo(cx+ew/2,yl);x.stroke();
   if(o.cewek){x.lineWidth=u(.012);x.beginPath();x.moveTo(cx+s*ew*.42,yl);x.quadraticCurveTo(cx+s*(ew/2+u(.016)),yl-u(.002),cx+s*(ew/2+u(.027)),yl-u(.022));x.stroke();x.lineWidth=u(.0065);x.beginPath();x.moveTo(cx+s*ew/2,yl+u(.008));x.lineTo(cx+s*(ew/2+u(.017)),yl+u(.005));x.stroke();}}
  // alis balok
  for(const s of[-1,1]){x.save();x.translate(X(s*(XM+.004)),Y(Y_ALIS+E.alis));x.rotate(s*E.miring);x.fillStyle=x.strokeStyle=o.alis;x.beginPath();
   const AG=o.alisGaya||(o.cewek?'gadis':'balok');
   if(AG==='lengkung'){x.scale(s,1);x.strokeStyle=o.alis;x.lineCap='round';x.lineWidth=u(.0165);x.beginPath();x.moveTo(-u(.047),u(.004));x.quadraticCurveTo(u(.002),-u(.024),u(.05),u(.003));x.stroke();}
   else if(AG==='gadis'){x.roundRect(-u(.052),-u(.0125),u(.104),u(.025),u(.006));x.fill();}
   else if(AG==='tebal'){x.roundRect(-u(.062),-u(.022),u(.124),u(.043),u(.01));x.fill();}
   else if(AG==='tipis'){x.roundRect(-u(.054),-u(.01),u(.108),u(.02),u(.007));x.fill();}
   else{x.roundRect(-u(.06),-u(.021),u(.12),u(.042),u(.008));x.fill();}x.restore();}
  const mx=X(0),my=Y(Y_MULUT),mw=u(.052)*E.lebar;
  if(o.tahi){x.fillStyle='#4a2414';x.beginPath();x.arc(X(o.tahi[0]),Y(Y_HIDUNG-.055+o.tahi[1]),u(.0085),0,7);x.fill();}
  if(o.bintik){x.fillStyle='rgba(150,75,40,.55)';for(const s of[-1,1])for(const[a,b]of[[.15,.012],[.18,-.008],[.205,.014],[.168,-.03],[.198,-.026]]){x.beginPath();x.arc(X(s*a),Y(Y_HIDUNG+b),u(.0055),0,7);x.fill();}}
  if(o.kerut){x.strokeStyle='rgba(110,55,30,.45)';x.lineWidth=u(.0055);for(const[dy,w2]of[[.082,.12],[.108,.09]]){x.beginPath();x.moveTo(X(-w2),Y(Y_ALIS+dy));x.quadraticCurveTo(X(0),Y(Y_ALIS+dy+.012),X(w2),Y(Y_ALIS+dy));x.stroke();}
   for(const s of[-1,1]){x.beginPath();x.moveTo(X(s*.092),Y(Y_HIDUNG-.012));x.quadraticCurveTo(X(s*.13),Y(Y_MULUT+.025),X(s*.11),Y(Y_MULUT-.022));x.stroke();}}
  if(E.buka<=0&&o.cewek){const c=o.bibir||'#c4565c',w2=mw*.86,a=u(.01)*E.senyum;
   x.fillStyle=c;x.beginPath();x.moveTo(mx-w2,my-a);x.quadraticCurveTo(mx,my+u(.012)*E.senyum,mx+w2,my-a);x.quadraticCurveTo(mx,my+u(.04),mx-w2,my-a);x.fill();
   x.strokeStyle='#8c2c34';x.lineWidth=u(.0065);x.beginPath();x.moveTo(mx-w2,my-a);x.quadraticCurveTo(mx,my+u(.012)*E.senyum,mx+w2,my-a);x.stroke();}
  else if(E.buka<=0){x.strokeStyle='#8a2f22';x.lineWidth=u(.013);x.beginPath();x.moveTo(mx-mw,my-u(.012)*E.senyum);x.quadraticCurveTo(mx,my+u(.022)*E.senyum,mx+mw,my-u(.012)*E.senyum);x.stroke();}
  else if(E.bulat){const rw=u(.03),rh=u(.012)+u(.028)*E.buka;x.beginPath();x.ellipse(mx,my+u(.006),rw,rh,0,0,7);x.fillStyle='#5c1712';x.fill();x.strokeStyle=o.cewek?(o.bibir||'#c4565c'):'#7c2a20';x.lineWidth=u(.01);x.stroke();}
  else{const op=u(.07)*E.buka,p=()=>{x.beginPath();x.moveTo(mx-mw,my-u(.012));x.quadraticCurveTo(mx,my-u(.002),mx+mw,my-u(.012));x.bezierCurveTo(mx+mw*.9,my+op,mx-mw*.9,my+op,mx-mw,my-u(.012));x.closePath();};
   p();x.fillStyle='#5c1712';x.fill();x.save();x.clip();x.fillStyle='#fff';x.fillRect(mx-mw,my-u(.03),mw*2,u(.034));x.fillStyle='#d86a5e';x.beginPath();x.ellipse(mx,my+op*.72,mw*.6,op*.3,0,0,7);x.fill();x.restore();p();x.strokeStyle=o.cewek?(o.bibir||'#c4565c'):'#7c2a20';x.lineWidth=u(o.cewek?.01:.006);x.stroke();}
 };
 const t=tex(w,hh,(x)=>gambar(x,E));
 t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;
 const g=new THREE.PlaneGeometry(FW,FH,72,64),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const vx=p.getX(i),vy=cl(p.getY(i)+FY,-HY+.004,HY);p.setXYZ(i,vx,vy,depan(vx,vy,...BENTUK[o.bentuk||'asli'])+.0025);}g.computeVertexNormals();
 const m=mesh(g,new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.55,depthWrite:false}),h);m.castShadow=m.receiveShadow=false;
 return(E2)=>{gambar(t.image.getContext('2d'),E2);t.needsUpdate=true;};}
// serat rambut & anyaman kain (dibuat sekali)
let SERAT,KAIN;
export const serat=()=>SERAT||(SERAT=tex(256,256,(x,w,h)=>{reseed(21);x.fillStyle='#b4b4b4';x.fillRect(0,0,w,h);for(let i=0;i<1500;i++){const v=rnd()<.5?90+rnd()*50:190+rnd()*65;x.strokeStyle=`rgb(${v},${v},${v})`;x.lineWidth=.7+rnd()*1.6;const a=rnd()*w,b=rnd()*h,l=30+rnd()*90;x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+l/2,b+(rnd()-.5)*10,a+l,b+(rnd()-.5)*8);x.stroke();}},2,3));
const kain=()=>KAIN||(KAIN=tex(256,256,(x,w,h)=>{reseed(33);x.fillStyle='#ececec';x.fillRect(0,0,w,h);for(let i=0;i<w;i+=4){x.fillStyle='rgba(0,0,0,.07)';x.fillRect(i,0,2,h);x.fillRect(0,i,w,2);}for(let i=0;i<2600;i++){const v=rnd()<.5?150:255;x.fillStyle=`rgba(${v},${v},${v},.45)`;x.fillRect(rnd()*w,rnd()*h,2,2);}},3,3));
export const kainMat=(c,o={})=>{const m=M(c,{roughness:.9,...o});m.map=kain();m.bumpMap=kain();m.bumpScale=.6;return m;};
// tabung berpenampang kotak membulat yang ditekuk dua tulang: sendi mulus tanpa sambungan
function lentur(induk,mat,tulangA,tulangB,y0,y1,yS,w0,d0,w1,d1,geser){
 const L=y0-y1,g=new THREE.CylinderGeometry(1,1,L,48,56,false),p=g.attributes.position,n=p.count,idx=[],bw=[];
 for(let i=0;i<n;i++){const vx=p.getX(i),vz=p.getZ(i),r=Math.hypot(vx,vz),a=Math.atan2(vx,vz),y=p.getY(i)+(y0+y1)/2,k=cl((y0-y)/L);
  const c=Math.cos(a),sn=Math.sin(a),e=.62;const atas=Math.max(0,y0-y),bawah=Math.max(0,y-y1),bul=atas<.08?.3+.7*Math.sqrt(1-Math.pow(1-atas/.08,2)):bawah<.03?.7+.3*Math.sqrt(1-Math.pow(1-bawah/.03,2)):1;
  p.setXYZ(i,Math.sign(sn)*Math.pow(Math.abs(sn),e)*mix(w0,w1,k)/2*r*bul,y,Math.sign(c)*Math.pow(Math.abs(c),e)*mix(d0,d1,k)/2*r*bul);
  const b=cl((yS+.045-y)/.09),bb=b*b*(3-2*b);idx.push(0,1,0,0);bw.push(1-bb,bb,0,0);}
 g.computeVertexNormals();g.applyMatrix4(geser);
 g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(idx,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(bw,4));
 const m=new THREE.SkinnedMesh(g,mat);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;induk.add(m);
 induk.updateWorldMatrix(true,true);m.bind(new THREE.Skeleton([tulangA,tulangB]));return m;}
export function buatChar(o){
 const E={mata:1,kelopak:0,tutup:false,gx:0,gy:0,alis:0,miring:0,buka:0,senyum:1,lebar:1,pipi:o.cewek?.2:.1,...o.eks};
 const skin=M(o.skin,{roughness:.46,emissive:o.skin,emissiveIntensity:.035});
 skin.onBeforeCompile=(sh)=>{sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',
  'vec3 sorot=reflectedLight.directDiffuse; float kena=smoothstep(.1,.5,dot(sorot,vec3(.33)));\noutgoingLight+=sorot*kena*vec3(.55,.47,.36);\n#include <opaque_fragment>');};
 const baju=kainMat(o.baju),lbaju=o.lengan?kainMat(o.lengan):baju,cel=kainMat(o.celana),putih=M('#f4efe4',{roughness:.8});
 if(o.motif){const t=tex(256,256,(x,w,h)=>{x.fillStyle='#fff';x.fillRect(0,0,w,h);for(let r2=0;r2<4;r2++)for(let c=0;c<4;c++){const cx=c*64+(r2%2)*32+16,cy=r2*64+30;x.fillStyle='#ffd9f0';for(let i=0;i<5;i++){x.beginPath();x.ellipse(cx+9*Math.cos(i*1.2566),cy+9*Math.sin(i*1.2566),8,5,i*1.2566,0,7);x.fill();}x.fillStyle='#ffe27a';x.beginPath();x.arc(cx,cy,4,0,7);x.fill();}},2,2);
   const c=new THREE.Color(o.baju);baju.map=t;baju.color.copy(c);}
 const G=new THREE.Group(),P={G};
 const bajuBadan=baju.clone();{const c=new THREE.Color(o.garis||o.baju);bajuBadan.customProgramCacheKey=()=>o.garis?'bergaris':'polos';bajuBadan.onBeforeCompile=(sh)=>{sh.uniforms.gc={value:c};
  sh.vertexShader='varying float ly;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nly=position.y;');
  sh.fragmentShader='varying float ly;uniform vec3 gc;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+(o.garis?'if(abs(ly+.005)<.016||abs(ly+.06)<.016)diffuseColor.rgb=gc;':'')+'\nif(ly<-.262)diffuseColor.rgb*=.78;');};}
 // kaki
 for(const s of[-1,1]){const kaki=new THREE.Group();kaki.position.set(s*.122,.7,0);G.add(kaki);P['kaki'+s]=kaki;
  const b=new THREE.Group();b.position.y=-.32;kaki.add(b);P['betis'+s]=b;
  lentur(G,cel,kaki,b,.04,-.56,-.32,.215,.23,.19,.205,new THREE.Matrix4().makeTranslation(s*.122,.7,0));
  mesh(new THREE.TorusGeometry(.084,.014,10,40),cel,b,0,-.23,0).rotation.x=Math.PI/2;
  const an=new THREE.Group();an.position.y=-.27;b.add(an);P['engkel'+s]=an;
  blok(an,.215,.12,.33,.058,o.sepatu,0,-.035,.05);blok(an,.228,.045,.345,.022,putih,0,-.095,.05);blok(an,.14,.03,.13,.014,putih,0,.028,.07);}
 const badan=new THREE.Group();badan.position.y=.72;G.add(badan);P.badan=badan;
 blok(badan,.45,.17,.29,.07,cel,0,0,0);
 const tb=blok(badan,.55,.63,.345,.115,bajuBadan,0,.345,0,(u)=>1-.07*Math.pow(cl(u),3)-.02*Math.pow(cl(-u),2));
 {const g=tb.geometry,p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const lipat=Math.exp(-Math.pow((y+.2)/.07,2))*Math.sin(y*85+x*22)*.0022+Math.exp(-Math.pow((Math.abs(x)-.2)/.05,2))*Math.exp(-Math.pow((y-.05)/.12,2))*Math.sin((y+Math.abs(x))*60)*.002;
   p.setXYZ(i,x*(1+lipat/.27),y,z+Math.sign(z)*lipat);}g.computeVertexNormals();}
 const hem=kainMat(new THREE.Color(o.baju).multiplyScalar(.85));
 mesh(new THREE.CylinderGeometry(.083,.09,.16,32),skin,badan,0,.705,0);
 // kerah polo
 const km=M(o.kerahLipat||o.kerah,{side:THREE.DoubleSide});
 const lingkar=mesh(new THREE.TorusGeometry(.1,.022,12,40),km,badan,0,.662,0);lingkar.rotation.x=Math.PI/2;
 for(const s of[-1,1]){const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(s*.13,.012);sh.lineTo(s*.105,-.085);sh.lineTo(s*.012,-.04);
  const f=mesh(new THREE.ExtrudeGeometry(sh,{depth:.014,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2}),km,badan,s*.01,.655,.162);f.rotation.x=-.16;}
 blok(badan,.05,.16,.02,.008,km,0,.535,.17);for(const y of[.575,.51])mesh(new THREE.SphereGeometry(.011,12,8),putih,badan,0,y,.183);
 if(o.kardigan){const tri=(w,y0,y1,z,m,d=.012)=>{const sh=new THREE.Shape();sh.moveTo(-w,y1);sh.lineTo(w,y1);sh.lineTo(0,y0);sh.closePath();mesh(new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelThickness:.004,bevelSize:.006,bevelSegments:2}),m,badan,0,0,z);};
  const aksen=M(o.kerah,{roughness:.8});tri(.125,.36,.655,.166,aksen);tri(.098,.39,.65,.172,M('#f7f3ea',{roughness:.85}));
  blok(badan,.022,.33,.016,.006,aksen,0,.21,.176);for(const y of[.31,.22,.13])mesh(new THREE.SphereGeometry(.015,14,10),putih,badan,0,y,.19);
  for(const s of[-1,1]){blok(badan,.11,.016,.012,.005,aksen,s*.15,.19,.174);}}
 if(o.dasi){const dm=kainMat(o.dasi);blok(badan,.05,.045,.025,.012,dm,0,.625,.188);const sh=new THREE.Shape();sh.moveTo(-.018,.605);sh.lineTo(.018,.605);sh.lineTo(.038,.34);sh.lineTo(0,.29);sh.lineTo(-.038,.34);sh.closePath();mesh(new THREE.ExtrudeGeometry(sh,{depth:.012,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:2}),dm,badan,0,0,.182);}
 if(o.saku){blok(badan,.12,.11,.012,.005,bajuBadan.clone(),.14,.42,.176);blok(badan,.122,.014,.016,.005,hem,.14,.478,.178);blok(badan,.045,.035,.01,.004,M(o.saku,{roughness:.7}),.14,.43,.187);}
 if(o.sabuk){const hit=M('#17171b',{roughness:.45});blok(badan,.54,.058,.352,.02,hit,0,.055,0);blok(badan,.085,.066,.02,.008,M('#c9ccd2',{metalness:.8,roughness:.3}),0,.055,.182);blok(badan,.045,.034,.012,.004,hit,0,.055,.192);}
 if(o.nama){const t=tex(256,64,(x,w,h)=>{x.fillStyle='#1d1d22';x.fillRect(0,0,w,h);x.strokeStyle='#d9dbe0';x.lineWidth=4;x.strokeRect(5,5,w-10,h-10);x.fillStyle='#fff';x.font='bold 38px F, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(o.nama,w/2,h/2+2);});blok(badan,.104,.036,.012,.004,M('#1d1d22'),-.092,.47,.176);mesh(new THREE.PlaneGeometry(.1,.031),M('#fff',{map:t,roughness:.6}),badan,-.092,.47,.1835);}
 if(o.lambang){const sh=new THREE.Shape();sh.moveTo(-.032,.04);sh.lineTo(.032,.04);sh.lineTo(.03,-.005);sh.quadraticCurveTo(.02,-.034,0,-.045);sh.quadraticCurveTo(-.02,-.034,-.03,-.005);sh.closePath();const lm=M('#e8b52c',{roughness:.5,metalness:.3});mesh(new THREE.ExtrudeGeometry(sh,{depth:.008,bevelEnabled:true,bevelSize:.003,bevelThickness:.003}),lm,badan,.108,.47,.172);blok(badan,.012,.042,.006,.002,M('#7c3a22'),.108,.47,.187);}
 if(o.celemek){const cm=kainMat(o.celemek);blok(badan,.36,.34,.03,.012,cm,0,.3,.182);blok(badan,.4,.05,.04,.015,cm,0,.14,.18);if(o.tulisan){const t=tex(512,128,(x,w,h)=>{x.fillStyle=o.celemek;x.fillRect(0,0,w,h);x.fillStyle='#6a3414';x.font='bold 96px F, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(o.tulisan,w/2,h/2);});mesh(new THREE.PlaneGeometry(.24,.06),M('#fff',{map:t,roughness:.85}),badan,0,.385,.204);}
  blok(badan,.18,.11,.02,.01,kainMat(new THREE.Color(o.celemek).multiplyScalar(.85)),0,.22,.204);for(const s of[-1,1]){const t=blok(badan,.045,.24,.02,.008,cm,s*.14,.55,.185);t.rotation.z=s*.22;}}
 if(o.handuk)for(const s of[-1,1]){const m=M('#e6dfcf',{roughness:1});blok(badan,.1,.4,.045,.02,m,s*.15,.47,.175);blok(badan,.11,.06,.2,.028,m,s*.15,.665,.07);for(const y of[.31,.35])blok(badan,.104,.017,.05,.006,M('#41537a'),s*.15,y,.176);}
 if(o.celemek){const g=new THREE.CylinderGeometry(1,1,.36,40,6,true,-1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const a=Math.atan2(p.getX(i),p.getZ(i)),k=.5-p.getY(i)/.36;p.setX(i,Math.sin(a)*mix(.3,.39,k));p.setZ(i,Math.cos(a)*mix(.212,.29,k));}g.computeVertexNormals();const cm=kainMat(o.celemek);cm.side=THREE.DoubleSide;mesh(g,cm,G,0,.63,0);}
 if(o.rok){const rm=kainMat(o.rok),bawah=o.rokPanjang?.13:.38,atas=.79,g=new THREE.CylinderGeometry(1,1,atas-bawah,72,24,true),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const a=Math.atan2(p.getX(i),p.getZ(i)),k=.5-p.getY(i)/(atas-bawah),lip=1+.05*Math.sin(a*11)*Math.pow(cl(k),1.4);
   p.setX(i,Math.sin(a)*mix(.258,o.rokPanjang?.33:.375,k)*lip);p.setZ(i,Math.cos(a)*mix(.172,o.rokPanjang?.235:.275,k)*lip);}
  g.computeVertexNormals();rm.side=THREE.DoubleSide;mesh(g,rm,G,0,(atas+bawah)/2,0).name='rok';}
 // lengan
 for(const s of[-1,1]){const u=new THREE.Group();u.position.set(s*.315,.57,0);u.rotation.z=s*.1;badan.add(u);P['lengan'+s]=u;
  const f=new THREE.Group();f.position.set(0,-.29,0);u.add(f);P['siku'+s]=f;u.updateMatrix();const M4=u.matrix.clone();
  if(o.panjang){lentur(badan,lbaju,u,f,.06,-.485,-.29,.18,.2,.13,.14,M4);blok(f,.14,.045,.15,.02,hem,0,-.19,0);mesh(new THREE.CylinderGeometry(.053,.05,.08,28),skin,f,0,-.22,0);}
  else{lentur(badan,skin,u,f,-.1,-.525,-.29,.16,.166,.126,.13,M4);
   lentur(badan,lbaju,u,f,.085,-.2,-.29,.225,.255,.19,.215,M4);
   mesh(new THREE.SphereGeometry(.112,28,20),lbaju,u,s*.004,-.02,0).scale.set(1,.92,1.08);
   mesh(kotak(.098,.016,.111,()=>.015,()=>1,32),kainMat(o.lis||o.kerah),u,0,-.19,0);}
  const t=new THREE.Group();t.position.y=-.235;t.scale.setScalar(1.2);f.add(t);P['tangan'+s]=t;
  const tp=new THREE.Group();tp.rotation.y=s*Math.PI/2;t.add(tp);
  mesh(new THREE.SphereGeometry(.05,20,14),skin,t,0,0,0);
  blok(tp,.115,.12,.07,.033,skin,0,-.055,0);
  const jari=[];for(let i=0;i<4;i++){const p1=new THREE.Group();p1.position.set(-.04+i*.0267,-.108,0);tp.add(p1);kapsul(p1,.0155,.028,skin,0,-.018,0);
   const p2=new THREE.Group();p2.position.y=-.036;p1.add(p2);kapsul(p2,.0145,.024,skin,0,-.016,0);jari.push([p1,p2]);}
  P['jari'+s]=jari;
  const jm=new THREE.Group();jm.position.set(-s*.052,-.035,-.004);jm.rotation.z=-s*.5;tp.add(jm);kapsul(jm,.02,.05,skin,0,-.03,0);P['jempol'+s]=jm;}
 // kepala
 const kep=new THREE.Group();kep.position.y=.74;badan.add(kep);P.kepala=kep;const h=new THREE.Group();const bk=o.besarKepala||1.15;h.scale.setScalar(bk);h.position.y=(HY-.005)*bk-.012;kep.add(h);P.h=h;
 mesh(kotak(HX,HY,HZ,...BENTUK[o.bentuk||'asli'],90),skin,h).receiveShadow=false;
 for(const s of[-1,1]){blok(h,.072,.165,.11,.036,skin,s*(HX+.012),Y_MATA-.035,-.03);blok(h,.02,.085,.05,.009,M(new THREE.Color(o.skin).multiplyScalar(.72)),s*(HX+.045),Y_MATA-.035,-.022);}
 const muka=wajah(h,o,E);P.wajah=(x)=>muka({...E,...x});
 {const hs=o.hidungS||(o.cewek?.74:1);blok(h,.1,.084,.096,.038,skin,0,Y_HIDUNG,HZ+.024*hs).scale.setScalar(hs);}
 const n0=h.children.length;rambutGaya(h,o,BENTUK[o.bentuk||'asli']);P.rambut=h.children.slice(n0);
 if(o.kumis){const km2=M(o.kumis,{roughness:.6});for(const s of[-1,1]){const k=kapsul(h,.015,.05,km2,s*.034,Y_MULUT+.044,HZ+.012);k.rotation.z=Math.PI/2-s*.22;}}
 if(o.kacamata){const fr=M('#121214',{roughness:.22,metalness:.2}),Z=HZ+.07;
  for(const s of[-1,1]){const cx=s*(XM+.008);for(const y of[-.06,.06])blok(h,.182,.022,.022,.009,fr,cx,Y_MATA+y,Z);for(const x of[-.081,.081])blok(h,.022,.14,.022,.009,fr,cx+x,Y_MATA,Z);
   blok(h,.11,.018,.018,.007,fr,s*.255,Y_MATA+.035,Z);blok(h,.018,.018,.37,.007,fr,s*.312,Y_MATA+.035,Z-.18);
   const l=mesh(new THREE.PlaneGeometry(.145,.1),new THREE.MeshStandardMaterial({color:'#bcd4e0',transparent:true,opacity:.09,roughness:.05,depthWrite:false}),h,cx,Y_MATA,Z);l.castShadow=false;}
  blok(h,.06,.018,.018,.007,fr,0,Y_MATA+.025,Z);}
  P.genggam=(k,g)=>{P['jari'+k].forEach(([p1,p2],i)=>{const c=g+i*.035;p1.rotation.x=c*1.25;p2.rotation.x=c*1.45;});P['jempol'+k].rotation.x=g*.7;P['jempol'+k].rotation.z=-k*(.5-.45*g);};
 P.genggam(-1,.22);P.genggam(1,.22);
 return P;}
export function rantang(){const g=new THREE.Group();
 const motif=tex(512,128,(x,w,h)=>{x.fillStyle='#f5f2ea';x.fillRect(0,0,w,h);x.fillStyle='#2b62a8';x.fillRect(0,0,w,12);x.fillRect(0,h-12,w,12);for(let i=0;i<8;i++){const c=i*64+32;x.fillStyle='#4f9a6a';for(const s of[-1,1]){x.beginPath();x.ellipse(c+s*22,70,14,7,s*.6,0,7);x.fill();}x.fillStyle='#d8434e';for(let k=0;k<5;k++){x.beginPath();x.arc(c+11*Math.cos(k*1.256),62+11*Math.sin(k*1.256),9,0,7);x.fill();}x.fillStyle='#f2c33d';x.beginPath();x.arc(c,62,6,0,7);x.fill();}});
 const em=M('#fff',{map:motif,roughness:.2}),baja=M('#c3c8cc',{metalness:.75,roughness:.3});
 for(let i=0;i<3;i++){mesh(new THREE.CylinderGeometry(.12,.12,.092,40),em,g,0,-.33+i*.097,0);mesh(new THREE.TorusGeometry(.12,.007,8,40),baja,g,0,-.283+i*.097,0).rotation.x=Math.PI/2;}
 mesh(new THREE.CylinderGeometry(.055,.11,.035,40),M('#2b62a8'),g,0,-.074,0);mesh(new THREE.TorusGeometry(.134,.012,10,40,Math.PI),baja,g,0,-.135,0);
 for(const x of[-.134,.134])blok(g,.02,.23,.026,.008,baja,x,-.245,0);return g;}
