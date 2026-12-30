import {THREE,rnd,reseed,M,mesh,tex,blok} from './util';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
// permukaan bernoda halus: plester, semen, dll
const kasar=(dasar,n=5000,rx=1,ry=1,kotor=false)=>tex(512,512,(g)=>{g.fillStyle=dasar;g.fillRect(0,0,512,512);
 for(let i=0;i<60;i++){const x=rnd()*512,y=rnd()*512,r=30+rnd()*90,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(${rnd()<.5?'90,70,50':'255,250,235'},.09)`);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r);}
 for(let i=0;i<n;i++){g.fillStyle=`rgba(${rnd()<.5?'50,40,30':'255,255,245'},${rnd()*.14})`;g.fillRect(rnd()*512,rnd()*512,2,2);}
 if(kotor){const l=g.createLinearGradient(0,400,0,512);l.addColorStop(0,'rgba(90,70,45,0)');l.addColorStop(1,'rgba(90,70,45,.3)');g.fillStyle=l;g.fillRect(0,400,512,112);for(let i=0;i<14;i++){g.fillStyle='rgba(80,65,45,.07)';g.fillRect(rnd()*512,0,3+rnd()*5,60+rnd()*200);}}},rx,ry);
const P=(warna,o={})=>M('#fff',{map:kasar(warna,5000,1,1,o.kotor),roughness:.92});
function genteng(G,w,p0,p1,warna){// atap dari p0 (lisplang) ke p1 (bubungan), tiap genteng dimodelkan
 const d=p1.clone().sub(p0),L=d.length(),a=Math.atan2(d.y,-d.z),kol=Math.round(w/.2),bar=Math.round(L/.3);
 const R=new THREE.Group();R.position.copy(p0);R.rotation.x=a;G.add(R);
 blok(R,w,.06,L,.01,M('#7a3020'),0,-.03,-L/2);
 const geo=new THREE.CylinderGeometry(.098,.112,.36,10,1,true,-Math.PI/2,Math.PI);geo.rotateX(Math.PI/2);
 const im=new THREE.InstancedMesh(geo,M('#fff',{roughness:.6,side:THREE.DoubleSide}),kol*bar),o=new THREE.Object3D(),c=new THREE.Color();let k=0;
 for(let j=0;j<bar;j++)for(let i=0;i<kol;i++){o.position.set(-w/2+(i+.5)*w/kol,.012+rnd()*.008,-(j+.5)*L/bar);o.rotation.set(.085,(rnd()-.5)*.04,0);o.scale.set(w/kol/.2,.62,L/bar/.3);o.updateMatrix();im.setMatrixAt(k,o.matrix);c.set(warna).offsetHSL((rnd()-.5)*.015,(rnd()-.5)*.1,(rnd()-.5)*.09);im.setColorAt(k,c);k++;}
 im.castShadow=im.receiveShadow=true;R.add(im);
 for(let i=0;i<w/.34;i++)mesh(new THREE.CylinderGeometry(.085,.085,.36,12),M(warna),R,-w/2+i*.34+.17,.04,-L).rotation.z=Math.PI/2;}
function jendela(G,x,y,z,w,h,kayu,tirai){
 blok(G,w+.16,h+.16,.1,.015,M(kayu),x,y,z);
 mesh(new THREE.PlaneGeometry(w,h),M(tirai,{roughness:1}),G,x,y,z+.052);
 for(let i=0;i<18;i++)mesh(new THREE.PlaneGeometry(w/44,h),M('#000',{transparent:true,opacity:.14}),G,x-w/2+(i+.5)*w/18,y,z+.054);
 mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({color:'#7d9cab',transparent:true,opacity:.42,roughness:.06,metalness:.85}),G,x,y,z+.07).castShadow=false;
 for(let i=0;i<=3;i++)blok(G,.05,h,.05,.008,M(kayu),x-w/2+i*w/3,y,z+.085);
 for(const e of[-h/2,h*.18,h/2])blok(G,w,.05,.05,.008,M(kayu),x,y+e,z+.085);
 blok(G,w+.3,.08,.22,.015,M('#cfc6b4'),x,y-h/2-.11,z+.06);}
function pintu(G,x,z,kayu){blok(G,1.34,2.78,.1,.012,M('#e9e1cd'),x,1.39,z);blok(G,1.14,2.66,.1,.01,M(kayu,{roughness:.5}),x,1.34,z+.035);
 for(const[y,h]of[[2.1,.8],[1.12,.8],[.35,.4]])for(const e of[-.27,.27])blok(G,.4,h,.04,.012,M(kayu,{roughness:.4}),x+e,y,z+.095);
 mesh(new THREE.SphereGeometry(.05,16,12),M('#c9a24e',{metalness:.9,roughness:.25}),G,x+.42,1.3,z+.15);}
function pot(S,x,z,s=1,y=0){mesh(new THREE.CylinderGeometry(.2*s,.14*s,.34*s,20),M('#a65a3a',{roughness:.85}),S,x,y+.17*s,z);rimbun(S,x,y+.56*s,z,.28*s,.3*s,.28*s,90,.06*s,['#3c7a35','#69a24a']);}
function rimbun(S,x,y,z,rx,ry,rz,n,u,warna=['#376b2c','#4f8735','#6ea545']){
 const g=new THREE.SphereGeometry(u,6,4);
 for(const c of warna){const im=new THREE.InstancedMesh(g,M(c,{roughness:.8}),n),d=new THREE.Object3D();for(let i=0;i<n;i++){const a=rnd()*6.283,b=Math.acos(2*rnd()-1),r=.35+.7*Math.cbrt(rnd());d.position.set(x+r*Math.sin(b)*Math.cos(a)*rx,y+r*Math.cos(b)*ry,z+r*Math.sin(b)*Math.sin(a)*rz);d.rotation.set(rnd()*3,rnd()*3,rnd()*3);d.scale.set(1,.22,.55);d.updateMatrix();im.setMatrixAt(i,d.matrix);}im.castShadow=im.receiveShadow=true;S.add(im);}}
function pohon(S,x,z,s){const k=M('#6b4b34',{roughness:1});mesh(new THREE.CylinderGeometry(.13*s,.22*s,3.2*s,12),k,S,x,1.6*s,z);
 for(const[dx,dy,dz]of[[-.8,3.9,0],[.8,4.1,.1],[0,4.8,-.2],[.1,3.7,.4]]){const c=new THREE.LineCurve3(V(x,2.6*s,z),V(x+dx*s,dy*s,z+dz*s));mesh(new THREE.TubeGeometry(c,2,.06*s,8),k,S);rimbun(S,x+dx*s,dy*s,z+dz*s,1.05*s,.8*s,.9*s,330,.13*s);}}
// rumah satu lantai berteras: lebar w, dinding setinggi 3.7 (karakter ~2.1)
function rumah(S,x,z,w,cat,kayu,atap,tirai){const G=new THREE.Group();G.position.set(x,0,z);S.add(G);const H=3.7;
 blok(G,w,H,2.6,.02,P(cat,{kotor:true}),0,H/2,-1.3);
 blok(G,w+.06,.75,2.66,.012,M('#fff',{map:kasar('#9b9286',14000,w/2,1),roughness:1}),0,.375,-1.3);
 for(let j=0;j<4;j++)blok(G,w+.075,.014,2.675,.004,M('#6f685e'),0,.19*j+.19,-1.3);
 pintu(G,-w*.08,.02,kayu);jendela(G,-w*.33,1.95,.02,1.5,1.55,kayu,tirai);jendela(G,w*.24,1.95,.02,2.0,1.55,kayu,tirai);
 // teras
 blok(G,w+.3,.22,1.5,.02,M('#fff',{map:kasar('#b9a892',3000,3,1)}),0,.11,.75);
 for(const e of[-w/2+.25,-w*.2,w*.06,w/2-.25]){blok(G,.22,3.1,.22,.02,P(cat),e,1.75,1.35);blok(G,.32,.55,.32,.02,M('#8a8074'),e,.45,1.35);blok(G,.3,.1,.3,.015,M('#e9e1cd'),e,3.3,1.35);}
 blok(G,w+.2,.2,.24,.02,M('#efe8d6'),0,3.45,1.35);
 genteng(G,w+.7,V(0,3.52,1.95),V(0,4.0,-.15),atap);
 genteng(G,w+.5,V(0,3.92,.2),V(0,5.7,-1.75),atap);
 blok(G,w+.7,.12,.08,.015,M('#efe8d6'),0,3.45,1.96);
 const t=new THREE.Shape();t.moveTo(-1.3,0);t.lineTo(1.3,0);t.lineTo(0,1.95);for(const e of[-w/2,w/2]){const m=mesh(new THREE.ExtrudeGeometry(t,{depth:.06,bevelEnabled:false}),P(cat),G,e,H,-1.3);m.rotation.y=Math.PI/2;}
 // lampu teras, AC, talang
 blok(G,.16,.24,.14,.04,M('#2e2a26'),.55,2.55,.1);blok(G,.11,.15,.11,.04,M('#ffe2a0',{emissive:'#ffb648',emissiveIntensity:.7}),.55,2.53,.13);
 blok(G,.8,.28,.22,.07,M('#eceae4',{roughness:.4}),w*.42,3.05,.1);for(let i=0;i<3;i++)blok(G,.66,.012,.02,.004,M('#77777a'),w*.42,2.96+i*.035,.215);
 mesh(new THREE.CylinderGeometry(.04,.04,3.4,10),M('#d8d5cc'),G,w/2-.04,1.75,.06);
 pot(G,-w*.45,.95,1.1,.22);pot(G,w*.14,1.0,.85,.22);pot(G,w*.43,.9,1.2,.22);}
function rumahTingkat(S,x,z){const G=new THREE.Group();G.position.set(x,0,z);S.add(G);
 blok(G,4.6,6.4,2.8,.03,P('#e8e6df',{kotor:true}),0,3.2,-1.4);
 jendela(G,-1.0,1.9,.02,1.5,1.6,'#4a4f55','#d9cfae');jendela(G,1.0,4.7,.02,1.6,1.5,'#4a4f55','#c6d2d8');jendela(G,-1.0,4.7,.02,1.4,1.5,'#4a4f55','#d9cfae');pintu(G,1.05,.02,'#5a3b28');
 blok(G,4.9,.18,1.0,.02,M('#cbc6ba'),0,3.4,.35);for(let i=0;i<=22;i++)blok(G,.035,.8,.035,.008,M('#33363a',{metalness:.6,roughness:.4}),-2.35+i*.213,3.9,.8);blok(G,4.8,.06,.07,.012,M('#33363a'),0,4.32,.8);
 blok(G,5,.22,3.4,.03,M('#d9d5ca'),0,6.5,-1.2);for(let j=0;j<14;j++)blok(G,.62,.18,.08,.012,M(j%3?'#8f867a':'#7d756b'),-1.9,.4+j*.22,.06);}
export function dunia(S){reseed(99);
 // langit dengan awan berlapis
 const langit=tex(2048,1024,(g,w,h)=>{const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'#2f6fc4');l.addColorStop(.62,'#5b9bdc');l.addColorStop(.84,'#a8d0f0');l.addColorStop(1,'#e8eef0');g.fillStyle=l;g.fillRect(0,0,w,h);
  for(let k=0;k<34;k++){const cx=rnd()*w,cy=300+rnd()*580,bs=45+rnd()*90;for(let i=0;i<90;i++){const a=rnd(),x=cx+(rnd()-.5)*bs*3.2,y=cy-Math.pow(rnd(),2)*bs*.7*(1-Math.abs(x-cx)/(bs*1.8)),r=8+a*bs*.3;const q=g.createRadialGradient(x,y-r*.2,0,x,y,r);q.addColorStop(0,'rgba(255,255,255,.5)');q.addColorStop(.6,'rgba(250,250,252,.22)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r);}}});
 const kubah=new THREE.Mesh(new THREE.SphereGeometry(140,48,32,0,Math.PI*2,0,Math.PI*.56),new THREE.MeshBasicMaterial({map:langit,side:THREE.BackSide,fog:false,toneMapped:false}));S.add(kubah);
 S.background=new THREE.Color('#dfe8ee');S.fog=new THREE.Fog('#dbe3e6',28,150);
 const lantai=(w,d,m,y,z)=>{const o=mesh(new THREE.PlaneGeometry(w,d),m,S,0,y,z);o.rotation.x=-Math.PI/2;o.castShadow=false;return o;};
 // rumput & tanah halaman
 lantai(300,200,M('#fff',{map:kasar('#7f9159',30000,30,18),roughness:1}),-.16,-35);
 lantai(120,30,M('#fff',{map:kasar('#7f9159',30000,24,6),roughness:1}),-.04,-18.3);
 // trotoar paving: tiap blok berbeda warna, ada retak
 const ubin=tex(1024,1024,(g)=>{g.fillStyle='#6f6a62';g.fillRect(0,0,1024,1024);for(let i=0;i<8;i++)for(let j=0;j<8;j++){g.fillStyle=`hsl(${32+rnd()*12},${8+rnd()*6}%,${60+rnd()*13}%)`;g.fillRect(i*128+3,j*128+3,122,122);}
  for(let i=0;i<16000;i++){g.fillStyle=`rgba(${rnd()<.6?'55,48,40':'255,250,240'},${rnd()*.28})`;g.fillRect(rnd()*1024,rnd()*1024,3,3);}
  g.strokeStyle='rgba(50,42,34,.5)';g.lineWidth=2;for(let k=0;k<9;k++){let x=rnd()*1024,y=rnd()*1024;g.beginPath();g.moveTo(x,y);for(let i=0;i<7;i++){x+=(rnd()-.5)*50;y+=rnd()*26;g.lineTo(x,y);}g.stroke();}},36,1.5);
 lantai(120,4.6,M('#fff',{map:ubin,roughness:.88}),0,-.9);
 // got
 blok(S,120,.03,.3,.005,M('#4a4844'),0,.0,-3.25);for(let i=-240;i<200;i+=1)blok(S,.05,.02,.26,.004,M('#8d8a83',{metalness:.5}),i*.14,.022,-3.25);
 // jalan raya: aspal halus, jalur ban, tambalan, marka, tali air, tutup got
 const aspal=tex(1024,1024,(g)=>{g.fillStyle='#4a4d52';g.fillRect(0,0,1024,1024);
  for(let i=0;i<26000;i++){g.fillStyle=rnd()<.5?`rgba(215,215,220,${.05+rnd()*.14})`:`rgba(10,10,14,${.08+rnd()*.18})`;g.beginPath();g.arc(rnd()*1024,rnd()*1024,.8+rnd()*1.7,0,7);g.fill();}
  for(const y of[250,420,660,830]){const l=g.createLinearGradient(0,y-60,0,y+60);l.addColorStop(0,'rgba(20,20,24,0)');l.addColorStop(.5,'rgba(20,20,24,.2)');l.addColorStop(1,'rgba(20,20,24,0)');g.fillStyle=l;g.fillRect(0,y-60,1024,120);}},24,1);
 lantai(120,10,M('#fff',{map:aspal,roughness:.82}),-.1,6.55);
 for(let i=0;i<14;i++){const p=lantai(.8+rnd()*1.8,.5+rnd()*.9,M('#3d4045',{roughness:.9}),-.097,2.6+rnd()*5);p.position.x=-30+rnd()*46;}
 blok(S,120,.05,.34,.008,M('#fff',{map:kasar('#a9a79f',5000,60,1),roughness:.95}),0,-.09,1.78);
 const cat1=M('#e9e7de',{roughness:.6}),cat2=M('#f0b824',{roughness:.55});
 blok(S,120,.008,.09,.002,cat1,0,-.094,2.22);
 for(let i=-30;i<22;i++)blok(S,1.3,.008,.11,.002,cat1,i*2.4,-.094,6.6);
 for(const z of[4.28,4.48])blok(S,120,.008,.07,.002,cat2,0,-.094,z);
 for(const x of[-24,-12.6,-3.9,3.1]){const z=x<-10?3.3:2.95;mesh(new THREE.CylinderGeometry(.42,.42,.012,40),M('#35373a',{metalness:.7,roughness:.45}),S,x,-.094,z);for(const r of[.36,.22])mesh(new THREE.TorusGeometry(r,.014,8,40),M('#55585c',{metalness:.7,roughness:.4}),S,x,-.088,z).rotation.x=Math.PI/2;}
 // kerb beton dicat hitam-putih, rapat dan rata
 const kp=M('#e8e5da',{roughness:.75}),kh=M('#2d2e31',{roughness:.7});
 for(let i=-52;i<40;i++)blok(S,.992,.17,.24,.025,i&1?kp:kh,i*1.0,-.015,1.5);
 // kerikil & daun gugur
 for(let i=0;i<600;i++){const m=mesh(new THREE.DodecahedronGeometry(.012+rnd()*.022,0),M(rnd()<.3?'#8a6b32':'#77726a'),S,-34+rnd()*48,.008,rnd()<.5?1.2+rnd()*.15:-2.9+rnd()*.25);m.scale.y=.45;}
 // pagar depan rumah: tiang tembok + besi, rendah supaya rumah terlihat
 for(const[a,b]of[[-48,-25],[-22.4,-15.4],[-10.6,-1.2],[2.6,26]]){const w=b-a,c=(a+b)/2;blok(S,w,.42,.24,.015,M('#fff',{map:kasar('#cfc5b0',5000,w/2,1),roughness:1}),c,.21,-3.55);
  for(let x=a+.1;x<b;x+=.17){blok(S,.035,.72,.035,.008,M('#2f3a36',{metalness:.55,roughness:.45}),x,.78,-3.55);mesh(new THREE.ConeGeometry(.035,.09,8),M('#2f3a36'),S,x,1.18,-3.55);}
  for(const y of[.55,1.02])blok(S,w,.045,.05,.008,M('#2f3a36'),c,y,-3.55);
  for(let x=a;x<=b+.01;x+=w/Math.ceil(w/3.2)){blok(S,.32,1.35,.32,.02,P('#e3d9c2'),x,.67,-3.55);blok(S,.42,.1,.42,.025,M('#9a5a42'),x,1.39,-3.55);}}
 // jalan setapak menuju rumah
 lantai(2.2,5,M('#fff',{map:kasar('#aaa296',6000,2,4)}),-.01,-5.6);
 for(let i=0;i<26;i++){const x=(i<13?-1:1)*(1.5+rnd()*5);rimbun(S,x,.2,-3.95,.36,.26,.25,55,.07);}
 const cat=['#eadfc4','#cfdccf','#e8d3c4','#d5dde6','#efe3b8','#e4d0d8'],kay=['#6b3f27','#33594f','#4a3a55','#6b3f27'],atp=['#b4513a','#8f4a3c','#9c4433','#6f5a52'];
 let n=0;const deret=(W,xs,z)=>{for(const x of xs){n++;if(n%4==2)rumahTingkat(W,x,z-.6);else rumah(W,x,z,5.6+rnd(),cat[n%6],kay[n%4],atp[n%4],n%2?'#d8b98a':'#cfd8d2');}};
 rumah(S,-1.5,-7.6,6,'#eadfc4','#6b3f27','#b4513a','#d8b98a');rumahTingkat(S,4.35,-8.3);
 rumah(S,-23.6,-7.6,6.2,'#cfdccf','#33594f','#8f4a3c','#cfd8d2');
 deret(S,[-44,-37,-30.5,-17,-8.6,10.8,17.8,24.6],-8.2);
 const seberang=new THREE.Group();seberang.rotation.y=Math.PI;seberang.position.z=11;S.add(seberang);deret(seberang,[-12,-4,4,12,20,28,36],-8);
 for(const x of[-41,-33,-27,-19.5,-6.0,3.3,8,14,21])pohon(S,x,-4.9,.85+rnd()*.3);
 // warung
 {const G=new THREE.Group();G.position.set(-13,0,-3.9);S.add(G);const kayu=P('#8a5a35');blok(G,3.4,1.0,1.0,.02,kayu,0,.5,0);blok(G,3.6,.08,1.2,.02,M('#c99a62'),0,1.04,0);
  for(const x of[-1.7,1.7])blok(G,.1,2.9,.1,.02,kayu,x,1.45,.5);for(let i=0;i<10;i++){const a=blok(G,.38,.05,1.6,.015,M(i%2?'#f1ece0':'#c9453a'),-1.71+i*.38,2.85,.35);a.rotation.x=.22;}
  blok(G,3.4,2.4,.1,.02,P('#3f6b62'),0,1.2,-.55);for(const y of[1.55,2.05])blok(G,3.1,.06,.3,.01,kayu,0,y,-.4);
  for(let i=0;i<24;i++){const y=i<12?1.72:2.22;mesh(new THREE.CylinderGeometry(.09,.09,.28,12),M(['#e5533f','#f0b23a','#4c8f5a','#3f78b5'][i%4],{roughness:.3}),G,-1.4+(i%12)*.255,y,-.38);}
  for(let i=0;i<5;i++){mesh(new THREE.CylinderGeometry(.16,.16,.34,20),M('#e9d9b0',{transparent:true,opacity:.7,roughness:.1}),G,-1.2+i*.6,1.25,.15);mesh(new THREE.CylinderGeometry(.17,.17,.06,20),M('#c43b33'),G,-1.2+i*.6,1.45,.15);}
  const t=tex(1024,192,(g)=>{g.fillStyle='#1f4f8f';g.fillRect(0,0,1024,192);g.fillStyle='#fff';g.font='bold 110px sans-serif';g.textAlign='center';g.fillText('WARUNG BU SARI',512,135);});
  mesh(new THREE.PlaneGeometry(2.8,.52),M('#fff',{map:t}),G,0,3.25,.62);}
 // bahan bangunan di dekat bangku
 {const pasir=M('#fff',{map:kasar('#b08a5c',30000,3,2),roughness:1});const g=new THREE.ConeGeometry(1.15,.85,40,8),p=g.attributes.position;for(let i=0;i<p.count;i++){if(p.getY(i)>-.4){p.setX(i,p.getX(i)*(1+(rnd()-.5)*.16));p.setZ(i,p.getZ(i)*(1+(rnd()-.5)*.16));}}g.computeVertexNormals();mesh(g,pasir,S,3.7,.42,-2.0);
  for(let j=0;j<5;j++)for(let i=0;i<4;i++)blok(S,.34,.13,.2,.012,M('#b4573c'),2.15+i*.36+(j%2)*.1,.07+j*.135,-2.5);
  const k=M('#d9822b',{roughness:.6});for(const x of[-2.1,2.4]){mesh(new THREE.ConeGeometry(.16,.55,20),M('#e5622a'),S,x,.3,-1.9);blok(S,.4,.05,.4,.015,M('#e5622a'),x,.025,-1.9);mesh(new THREE.CylinderGeometry(.075,.1,.1,20),M('#fff'),S,x,.32,-1.9);}}
 for(let i=0;i<60;i++){const x=-60+i*2+rnd();rimbun(S,x,2.5+rnd()*2,-21-rnd()*4,2.6,2.4,2,70,.6);}
 for(let i=0;i<9;i++){const m=mesh(new THREE.ConeGeometry(30+rnd()*20,15+rnd()*9,48),M(i%2?'#7f9cb0':'#8aa9a0',{roughness:1}),S,-120+i*30,0,-95-rnd()*10);m.castShadow=m.receiveShadow=false;}
 for(const x of[-31,-18.5,-2.75,9.5,23]){mesh(new THREE.CylinderGeometry(.09,.14,9,14),M('#8b8d8a',{roughness:.8}),S,x,4.5,-3.0);for(const y of[8.2,8.7])blok(S,1.1,.08,.08,.015,M('#5d5f5e'),x,y,-3.0);}
 for(const[y,dz,t]of[[8.25,0,.35],[8.75,.05,.45],[7.7,-.05,.55]])for(const[a,b]of[[-44,-31],[-31,-18.5],[-18.5,-2.75],[-2.75,9.5],[9.5,23],[23,36]]){mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(a,y,-3+dz),V((a+b)/2,y-t*2,-3+dz),V(b,y,-3+dz)),30,.012,5),M('#222'),S).castShadow=false;}
}
export function bangku(L=1.15){const g=new THREE.Group();const k=M('#a56c3d'),b=M('#54392a');for(const z of[-.15,.03,.21])blok(g,L,.065,.15,.02,k,0,.43,z);for(const y of[.72,.92])blok(g,L,.12,.055,.02,k,0,y,-.27);for(const x of[-L/2+.08,L/2-.08]){blok(g,.07,.42,.46,.02,b,x,.21,.02);blok(g,.07,.62,.06,.02,b,x,.72,-.29);}return g;}
export {pohon,pot,rimbun};
