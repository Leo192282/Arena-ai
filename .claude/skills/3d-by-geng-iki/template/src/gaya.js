// rambut balok ala referensi: gumpalan padat, ujung tumpul, doff
import {THREE,cl,mix,rnd,reseed,M,mesh,tex,sdf,titik,blok,kotak} from './util';
import {serat,kainMat} from './char';
const HX=.30,HY=.31,HZ=.265;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const halus=(k)=>k*k*(3-2*k);
function untai(h,mat,titikTitik,lebar=.078,ujung=.85){const c=new THREE.CatmullRomCurve3(titikTitik.map(p=>V(...p))),L=c.getLength(),n=Math.max(2,Math.round(L/(lebar*.68))),atas=V(0,1,0);
 for(let i=0;i<=n;i++){const k=i/n,o=c.getPointAt(k),t=c.getTangentAt(k),w=lebar*mix(1,ujung,k*k);const m=blok(h,w,lebar*.92,w,w*.28,mat,o.x,o.y,o.z);
  m.quaternion.setFromUnitVectors(atas,t.clone().negate().y<0?t.clone().negate():t);m.rotateY((i%2?.2:-.2));}}
// dasar rambut cewek: kubah, untaian di puncak, poni belah tengah, juntai samping
function dasarCewek(h,o,mat,B,{juntai=-.17,belah=0}={}){
 B(.62,.11,.54,.05,0,.33,-.02);B(.61,.36,.11,.05,0,.13,-.245);for(const s of[-1,1])B(.07,.22,.34,.03,s*.29,.2,-.08);
 for(let i=0;i<7;i++){const x=-.255+i*.085;untai(h,mat,[[x,.335,.215],[x,.395,.08],[x,.39,-.12],[x,.3,-.27],[x,.12,-.3]],.084,1);}
 // poni: untaian pendek menggantung, menyamping dari belahan
 for(const s of[-1,1])for(let i=0;i<4;i++){const x=belah+s*(.036+i*.074);if(Math.abs(x)>.275)continue;const bawah=[.262,.232,.212,.19][i];
  untai(h,mat,[[belah+s*(.012+i*.045),.37,.19],[x*.96,.33,.27],[x,bawah,.282]],.072,.8);}
 for(const s of[-1,1]){untai(h,mat,[[s*.24,.35,.2],[s*.31,.25,.235],[s*.322,.07,.2],[s*.305,juntai,.19]],.072,.72);
  untai(h,mat,[[s*.27,.33,.08],[s*.335,.2,.11],[s*.34,-.03,.08],[s*.33,juntai+.07,.08]],.076,.75);}}
function ikatRambut(h,x,y,z,warna,rx=0,rz=0){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.set(rx,0,rz);h.add(g);for(let i=0;i<12;i++){const a=i/12*Math.PI*2;mesh(new THREE.SphereGeometry(.034,12,10),M(warna,{roughness:.8}),g,Math.cos(a)*.098,(i%2)*.012,Math.sin(a)*.098);}}
function pita(h,warna,x,y,z){const m=M(warna,{roughness:.55}),g=new THREE.Group();g.position.set(x,y,z);h.add(g);for(const s of[-1,1]){const a=blok(g,.15,.095,.055,.03,m,s*.09,0,0);a.rotation.z=s*.32;const t=blok(g,.05,.11,.03,.012,m,s*.045,-.075,0);t.rotation.z=s*.45;}blok(g,.062,.062,.07,.024,m,0,0,.004);}
export function rambutGaya(h,o,[rad,tap]){reseed(9);const G=o.gaya||'ikal';
 const mat=M(o.rambut,{roughness:.78,envMapIntensity:.45,bumpMap:serat(),bumpScale:.5});
 const B=(w,hh,d,r,x,y,z,rx=0,ry=0,rz=0,m=mat)=>{const k=blok(h,w,hh,d,r,m,x,y,z);k.rotation.set(rx,ry,rz);return k;};
 const J=(x,y,z,r,l,rx=0,rz=0,m=mat)=>{const k=mesh(new THREE.CapsuleGeometry(r,l,8,22),m,h,x,y,z);k.rotation.set(rx,0,rz);return k;};
 // kubah atas, belakang, samping
 const atas=(t=.16,dy=0)=>B(.645,t,.575,.06,0,.215+t/2+dy,-.014);
 const belakang=(bawah=-.1)=>B(.63,.3-bawah,.13,.06,0,(bawah+.3)/2,-.24);
 const samping=(godek=true)=>{for(const s of[-1,1]){B(.075,.19,.36,.03,s*.29,.195,-.09);B(.07,.3,.14,.03,s*.287,.1,-.19);if(godek)B(.055,.21,.095,.02,s*.29,.135,.085);}};
 const poni=(n,{y=.228,r=.05,l=.055,miring=0,z=.245,turun=0}={})=>{for(let i=0;i<n;i++){const k=i/(n-1),x=-.262+k*.524;const m=B(.53/n+.018,l+.085,.075,.033,x,y+.022-turun*k+(i%2)*.012,z+.014,-.08,0,miring*.8);}};
 const punggung=(y=.375,n=5,r=.062)=>{for(let i=0;i<n;i++)J(-.24+i*.48/(n-1),y,-.02,r,.4,Math.PI/2);};
 // poni utuh: yKiri, belahan x, yBelah, yKanan
 const sapu=(yl,bx,yb,yr)=>{const atasY=.376,g=kotak(.3225,.1,.06,()=>.052,()=>1,56),p=g.attributes.position;
  for(let v=0;v<p.count;v++){const x=p.getX(v),k=cl((.1-p.getY(v))/.2),a=x<bx?cl((x+.32)/(bx+.32)):cl((.32-x)/(.32-bx)),bawah=mix(x<bx?yl:yr,yb,Math.sin(a*Math.PI/2));p.setY(v,mix(atasY,bawah,k));}
  g.computeVertexNormals();mesh(g,mat,h,0,0,.228);};
 if(G==='ikal'){ // tebal dan menyatu seperti referensi: tempurung + punggung-punggung bulat + poni bergerigi
  B(.69,.2,.62,.085,0,.345,-.022);belakang();
  for(const s of[-1,1]){B(.095,.25,.39,.042,s*.296,.2,-.085);B(.085,.3,.16,.038,s*.29,.09,-.19);B(.07,.2,.1,.03,s*.298,.135,.09);}
  for(let i=0;i<6;i++){const x=-.273+i*.109,naik=(i%2)*.014+(i<2?.016:0);
   J(x,.43+naik,-.045,.064,.37,Math.PI/2);                        // punggung di atas
   J(x,.385+naik*.5,.245,.062,.05,Math.PI*.3);                     // lengkung ke depan
   J(x+.004,.305-(i%2)*.012+(i>3?.012:0),.288,.052,.04,.12,(i-2.5)*.05);} // ujung poni
  for(let i=0;i<5;i++)J(-.22+i*.11,.33,-.3,.066,.12,-.5);}
 else if(false){atas(.14);belakang();samping();
  for(let j=0;j<4;j++)for(let i=0;i<5;i++){const x=-.245+i*.1225+(j%2)*.02,z=.205-j*.135;J(x+(rnd()-.5)*.02,.368+(rnd()-.5)*.02,z,.058,.05,(j===0?.75:.15)+(rnd()-.5)*.5,(rnd()-.5)*.6);}
  poni(6,{y:.232,r:.049,l:.035,miring:.35});}
 else if(G==='jambul'){atas(.15);belakang();samping();B(.58,.19,.34,.09,.015,.39,.095,-.2,0,.06);sapu(.215,.02,.232,.25);}
 else if(G==='belah'){atas(.15);belakang();samping();B(.5,.11,.5,.052,.05,.375,0,0,0,-.11);sapu(.232,-.17,.285,.228);}
 else if(G==='cepak'){atas(.13,-.012);belakang(-.02);samping();}
 else if(G==='peci'){belakang(-.02);samping();const pm=kainMat(o.peci||'#1b1b1f');B(.635,.2,.57,.075,0,.325,-.008,0,0,0,pm);}
 else if(G==='sepuh'){const tekstur=M(o.rambut,{roughness:.95,bumpMap:serat(),bumpScale:2.5,map:serat()});tekstur.color.multiplyScalar(1.25);
  B(.63,.1,.55,.04,0,.34,-.02,0,0,0,tekstur);for(const s of[-1,1]){B(.075,.23,.3,.025,s*.297,.175,-.08);B(.07,.25,.1,.025,s*.287,.08,-.2);}B(.6,.3,.09,.04,0,.02,-.25);}
 else if(G==='cepol2'){dasarCewek(h,o,mat,B);const w=o.pita||'#bfeee4';
  for(const k of[-1,1]){const x=k*.2;B(.205,.17,.2,.075,x,.53,-.06);untai(h,mat,[[x-.07,.57,-.02],[x+.02,.63,-.06],[x+.075,.56,-.1],[x+.02,.53,.02],[x-.05,.55,.03]],.075,1);ikatRambut(h,x,.445,-.055,w);}anting(h);}
 else if(G==='panjang'){dasarCewek(h,o,mat,B,{juntai:-.34,belah:-.07});B(.62,.66,.11,.05,0,-.02,-.255);
  for(let i=0;i<8;i++){const x=-.27+i*.077;untai(h,mat,[[x,.25,-.3],[x,0,-.32],[x*1.05,-.25,-.3],[x*1.08,-.46+(i%2)*.04,-.27]],.082,.8);}
  for(const k of[-1,1])untai(h,mat,[[k*.3,.22,-.14],[k*.355,-.05,-.12],[k*.35,-.4,-.08]],.085,.75);
  if(o.pita)pita(h,o.pita,.19,.43,.06);anting(h);}
 else if(G==='bob'){dasarCewek(h,o,mat,B,{juntai:-.22});
  for(const k of[-1,1]){untai(h,mat,[[k*.28,.31,-.08],[k*.355,.12,-.07],[k*.34,-.2,-.04]],.088,.8);untai(h,mat,[[k*.27,.3,-.2],[k*.33,.1,-.21],[k*.29,-.2,-.19]],.088,.8);}
  for(let i=0;i<5;i++){const x=-.18+i*.09;untai(h,mat,[[x,.2,-.31],[x,-.03,-.315],[x,-.2,-.27]],.088,.85);}
  if(o.pita)pita(h,o.pita,0,.47,.02);anting(h);}
 else if(G==='kuncir'){dasarCewek(h,o,mat,B,{juntai:-.13,belah:.06});
  ikatRambut(h,0,.3,-.33,o.pita||'#e85d75',-1);
  for(const[x,l]of[[-.08,.9],[0,1.05],[.08,.95]])untai(h,mat,[[x*.5,.32,-.36],[x,.27,-.5],[x*1.3,.05,-.53],[x*1.2,-.28*l,-.45]],.1,.7);
  pita(h,o.pita||'#e85d75',0,.45,-.2);anting(h);}
 else if(G==='tutupkepala'){B(.61,.3,.11,.05,0,.1,-.245);for(const k of[-1,1]){B(.07,.2,.32,.03,k*.29,.16,-.08);untai(h,mat,[[k*.26,.26,.2],[k*.315,.12,.2],[k*.3,-.02,.17]],.052,.6);}
  untai(h,mat,[[-.02,.225,.28],[-.16,.21,.283],[-.29,.14,.245]],.058,.8);untai(h,mat,[[.02,.225,.28],[.16,.21,.283],[.29,.14,.245]],.058,.8);
  const tc=tex(256,128,(x,w,hh)=>{x.fillStyle=o.topiKain||'#e8502f';x.fillRect(0,0,w,hh);x.fillStyle='#ffe9c8';for(let r=0;r<6;r++)for(let c=0;c<14;c++){x.beginPath();x.arc(c*19+(r%2)*9,10+r*21,3.6,0,7);x.fill();}});
  const km=M('#fff',{map:tc,roughness:.85});B(.65,.2,.59,.07,0,.292,-.008,0,0,0,km);B(.665,.045,.61,.02,0,.205,-.006,0,0,0,M('#f2b632'));anting(h);}
 else if(G==='kepang'){atas(.15);belakang(-.1);samping(false);poni(7,{y:.232,r:.044,l:.045});
  for(const s of[-1,1]){for(let i=0;i<7;i++){const m=mesh(new THREE.SphereGeometry(.064-i*.003,18,12),mat,h,s*(.34+.006*i)+(i%2?.011:-.011),-.02-i*.07,-.02+.018*i);m.scale.set(.92,.8,.9);m.rotation.z=(i%2?.55:-.55);}
   mesh(new THREE.TorusGeometry(.036,.017,10,22),M(o.pita||'#4aa3df'),h,s*.38,-.49,.105).rotation.x=Math.PI/2;J(s*.385,-.55,.11,.038,.05);bunga(h,o.pita||'#4aa3df',s*.32,.2,.15);}}
 else if(G==='cepol'){atas(.14);belakang(-.12);samping(false);B(.3,.24,.22,.105,0,.34,-.3);
  sapu(.19,0,.295,.19);for(const s of[-1,1]){J(s*.29,.17,.19,.048,.12,-.1,-s*.25);}anting(h);}
 else if(G==='hijab'){hijab(h,o,rad,tap);}
}
function bunga(h,warna,x,y,z){const g=new THREE.Group();g.position.set(x,y,z);g.lookAt(x*3,y*1.3,z*3);h.add(g);for(let i=0;i<5;i++){const a=i*1.2566;mesh(new THREE.SphereGeometry(.032,16,10),M(warna,{roughness:.45}),g,Math.cos(a)*.036,Math.sin(a)*.036,.012).scale.z=.5;}mesh(new THREE.SphereGeometry(.023,14,10),M('#ffd45c'),g,0,0,.026);}
function anting(h){for(const s of[-1,1])mesh(new THREE.SphereGeometry(.02,12,10),M('#f2c14e',{metalness:.8,roughness:.25}),h,s*(HX+.04),-.13,-.015);}
function hijab(h,o,rad,tap){const km=kainMat(o.hijab);km.side=THREE.DoubleSide;const dalam=kainMat(o.ciput||o.hijab);
 // kerudung kepala dengan bukaan wajah oval
 const g=new THREE.BoxGeometry(2,2,2,120,120,120),p=g.attributes.position,rr=(u)=>mix(.23,.15,cl((u+.55)/.9)),satu=()=>1;
 const EX=.258,EY=.31,CY=-.09;
 const buka=new Set();
 for(let i=0;i<p.count;i++){const d=V(p.getX(i),p.getY(i),p.getZ(i)).normalize();let[x,y,z]=titik(d,HX+.05,HY+.065,HZ+.043,rr,satu);
  const q=Math.hypot(x/EX,(y-CY)/EY);if(z>.05&&q<1){buka.add(i);x/=q;y=CY+(y-CY)/q;let a=0,b=HZ+.1;for(let j=0;j<22;j++){const m=(a+b)/2;if(sdf(x,y,m,HX,HY,HZ,rad,tap)>0)b=m;else a=m;}z=a+.022;}
  p.setXYZ(i,x,y,z);}
 const ix=g.index.array,sisa=[];for(let t=0;t<ix.length;t+=3)if(!(buka.has(ix[t])&&buka.has(ix[t+1])&&buka.has(ix[t+2])))sisa.push(ix[t],ix[t+1],ix[t+2]);g.setIndex(sisa);
 g.computeVertexNormals();mesh(g,km,h);
 // tepi bukaan & ciput
 const tepi=[];for(let i=0;i<=80;i++){const a=i/80*Math.PI*2;let x=EX*Math.sin(a),y=CY+EY*Math.cos(a);y=Math.max(y,-.322);let lo=0,hi=HZ+.1;for(let j=0;j<22;j++){const m=(lo+hi)/2;if(sdf(x,y,m,HX,HY,HZ,rad,tap)>0)hi=m;else lo=m;}tepi.push(V(x,y,Math.max(lo+.022,.16)));}
 mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tepi,true),160,.017,12,true),km,h);
 const c=tepi.filter(v=>v.y>.02).sort((a,b)=>a.x-b.x).map(v=>V(v.x*.95,v.y-.02,v.z-.008));mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c),60,.011,10,false),dalam,h);
 // juntaian menutup leher, bahu, dan dada
 const NA=140,NV=50,pos=[],uv=[],idx=[];
 for(let j=0;j<=NV;j++){const k=j/NV;for(let i=0;i<=NA;i++){const a=i/NA*Math.PI*2-Math.PI,c=Math.cos(a),s=Math.sin(a),depan=Math.pow(Math.max(0,c),3);
   const ujung=mix(-.62,-.84,depan),y=mix(-.318+.075*(1-depan),ujung,k),e=halus(cl(k*1.7));
   const lip=1+.045*Math.sin(a*9)*k;const rx=mix(.215,.44,e)*lip,rz=mix(c>0?.235:.21,c>0?.25:.26,e)*lip;
   pos.push(Math.sign(s)*Math.pow(Math.abs(s),.8)*rx,y,Math.sign(c)*Math.pow(Math.abs(c),.8)*rz);uv.push(i/NA*3,k);}}
 for(let j=0;j<NV;j++)for(let i=0;i<NA;i++){const a=j*(NA+1)+i,b=a+NA+1;idx.push(a,b,a+1,b,b+1,a+1);}
 const d=new THREE.BufferGeometry();d.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));d.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));d.setIndex(idx);d.computeVertexNormals();mesh(d,km,h).name='kain';
 if(o.bros)bunga(h,o.bros,.16,-.39,.215);}
