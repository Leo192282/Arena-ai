// Halaman sekolah: paving segi enam, lapangan, gedung beratap genteng, tembok, pohon rimbun, langit berawan.
import {THREE,M,mesh,tex,blok,rnd,reseed} from './util';
const B=(S,w,h,d,c,x,y,z,r=.012)=>blok(S,w,h,d,r,typeof c==='string'?M(c,{roughness:.82}):c,x,y,z);
const datar=(S,w,d,m,x,y,z)=>{const p=mesh(new THREE.PlaneGeometry(w,d),m,S,x,y,z);p.rotation.x=-Math.PI/2;p.castShadow=false;return p;};
const bercak=(g,w,h,n,a=.12)=>{for(let i=0;i<n;i++){g.fillStyle=rnd()<.5?`rgba(60,40,20,${rnd()*a})`:`rgba(255,250,235,${rnd()*a})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*3,1+rnd()*3);}};
function segiEnam(){return tex(512,443,(g,w,h)=>{g.fillStyle='#8f887c';g.fillRect(0,0,w,h);const R=w/12,dx=R*1.5,dy=Math.sqrt(3)*R;
 for(let i=-1;i<=8;i++)for(let j=-1;j<=5;j++){const cx=i*dx,cy=j*dy+(i&1?dy/2:0),ki=((i%8)+8)%8,kj=((j%5)+5)%5,v=176+((ki*37+kj*61)%11)*3.4;
  g.fillStyle=`rgb(${v+6},${v},${v-12})`;g.beginPath();for(let k=0;k<6;k++){const a=k*Math.PI/3,x=cx+(R-2.6)*Math.cos(a),y=cy+(R-2.6)*Math.sin(a);k?g.lineTo(x,y):g.moveTo(x,y);}g.closePath();g.fill();
  g.strokeStyle='rgba(255,252,240,.35)';g.lineWidth=2;g.stroke();}
 bercak(g,w,h,7000,.16);},9,13);}
function pohon(S,x,z,s){const batang=M('#6a4a31',{roughness:1});
 mesh(new THREE.CylinderGeometry(.11*s,.2*s,2.6*s,10),batang,S,x,1.3*s,z);
 for(const[a,p]of[[.6,0],[-.55,1.2],[.3,-1.6],[-.4,3]]){const c=mesh(new THREE.CylinderGeometry(.04*s,.085*s,1.3*s,8),batang,S,x+Math.sin(a)*.4*s,2.75*s,z+Math.sin(p)*.2);c.rotation.z=-a;}
 const gumpal=[[0,3.7,0,1],[-.85,3.3,.2,.72],[.85,3.35,-.1,.75],[.25,4.3,.1,.65],[-.45,4.05,-.3,.6],[.5,3.0,.45,.55]];
 const N=300,warna=['#2f5d22','#44782c','#5d9238','#7aab45'].map(c=>new THREE.Color(c)),daun=new THREE.InstancedMesh(new THREE.SphereGeometry(.13*s,4,3),M('#ffffff',{roughness:.85}),gumpal.length*N),o=new THREE.Object3D();let i=0;
 for(const[gx,gy,gz,r]of gumpal)for(let n=0;n<N;n++){const u=rnd()*2-1,a=rnd()*6.283,q=Math.sqrt(1-u*u),jar=r*s*(.62+rnd()*.42);
  o.position.set(x+gx*s+Math.cos(a)*q*jar,gy*s+u*jar*.82,z+gz*s+Math.sin(a)*q*jar);o.rotation.set(rnd()*3,rnd()*6,rnd()*3);o.scale.set(1,.32,.62);o.updateMatrix();daun.setMatrixAt(i,o.matrix);
  daun.setColorAt(i++,warna[Math.min(3,Math.max(0,Math.floor((u+1)*1.6+rnd()*1.4-.4)))]);}
 daun.castShadow=daun.receiveShadow=true;S.add(daun);
 B(S,1*s,.22,1*s,'#cfc6b4',x,.11,z,.04);B(S,.86*s,.04,.86*s,'#5a4332',x,.23,z);}
function genteng(S,cx,yb,zb,lebar,dalam,naik){const n=Math.floor(lebar/.17),m=9,sudut=Math.atan2(naik,dalam),geo=new THREE.CylinderGeometry(.082,.095,Math.hypot(dalam,naik)/m*1.12,10,1,true,-Math.PI/2,Math.PI);
 const im=new THREE.InstancedMesh(geo,M('#ffffff',{roughness:.7,side:THREE.DoubleSide}),n*m),o=new THREE.Object3D(),c=new THREE.Color();let i=0;
 for(let a=0;a<n;a++)for(let b=0;b<m;b++){const k=(b+.5)/m;o.position.set(cx-lebar/2+(a+.5)*lebar/n,yb+naik*k+.04,zb-dalam*k);o.rotation.set(-(Math.PI/2-sudut)+.03,0,0);o.updateMatrix();im.setMatrixAt(i,o.matrix);
  im.setColorAt(i++,c.set(['#b4492f','#a53f29','#c05536','#9c3a27'][Math.floor(rnd()*4)]));}
 im.castShadow=im.receiveShadow=true;S.add(im);
 const alas=B(S,lebar,.04,Math.hypot(dalam,naik),'#7c3123',cx,yb+naik/2,zb-dalam/2);alas.rotation.x=sudut;
 B(S,lebar+.1,.11,.14,'#f3ead6',cx,yb-.03,zb+.02);B(S,lebar,.13,.17,'#8e3523',cx,yb+naik+.05,zb-dalam);}
function jendela(S,x,y,z,w=1.15,h=1.05){const hijau='#2c6b55';B(S,w+.14,h+.14,.08,'#f3ead6',x,y,z);B(S,w,h,.06,hijau,x,y,z+.03);
 for(const s of[-1,1]){B(S,w/2-.13,h-.16,.03,M('#a9cfdc',{roughness:.12,metalness:.45}),x+s*w/4,y,z+.055);for(const d of[-.17,.17])B(S,w/2-.13,.028,.02,hijau,x+s*w/4,y+d,z+.08,.004);}}
function gedung(S,cx,Z,lebar){const krem='#efe3c6',hijau='#2c6b55';
 B(S,lebar,2.9,.3,krem,cx,1.45,Z-1.55);
 const bata=M('#fff',{roughness:.55,map:tex(256,128,(g,w,h)=>{g.fillStyle='#e8d5c0';g.fillRect(0,0,w,h);for(let i=0;i<8;i++)for(let j=0;j<4;j++){const v=rnd()*22;g.fillStyle=`rgb(${190+v},${94+v*.6},${58+v*.4})`;g.fillRect(i*32+1.5,j*32+1.5,29,29);}},lebar/1.1,1)});
 B(S,lebar,.9,.06,bata,cx,.45,Z-1.37);B(S,lebar,.07,.09,'#f3ead6',cx,.93,Z-1.36);
 for(let x=cx-lebar/2+1.05;x<cx+lebar/2-.5;x+=2.5){B(S,.98,2.05,.09,'#f3ead6',x-.55,1.03,Z-1.36);B(S,.84,1.95,.05,'#8a5630',x-.55,.98,Z-1.31);B(S,.03,1.9,.02,'#57331c',x-.55,.98,Z-1.28,.003);
  for(const y of[.55,1.4])for(const s of[-1,1])B(S,.3,.55,.02,'#7a4a28',x-.55+s*.2,y,Z-1.275,.006);B(S,.05,.05,.05,'#d8b25a',x-.45,1,Z-1.26,.02);
  jendela(S,x+.62,1.62,Z-1.36);}
 B(S,lebar+.2,.12,1.75,'#d9cfbb',cx,.06,Z-.65);
 for(let x=cx-lebar/2+.1;x<=cx+lebar/2;x+=2.5){B(S,.17,2.75,.17,hijau,x,1.5,Z+.1);B(S,.28,.22,.28,'#cfc6b4',x,.2,Z+.1,.03);}
 B(S,lebar,.16,.16,hijau,cx,2.86,Z+.1);
 genteng(S,cx,2.95,Z+.5,lebar+.5,2.6,1.15);B(S,lebar,.85,.15,krem,cx,3.3,Z-1.75);}
function langit(S){const t=tex(2048,1024,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h*.56);gr.addColorStop(0,'#5b9bdc');gr.addColorStop(.62,'#9cc8ee');gr.addColorStop(1,'#e6eff3');g.fillStyle=gr;g.fillRect(0,0,w,h);
 for(let n=0;n<70;n++){const x=rnd()*w,y=h*(.22+rnd()*.25),besar=25+rnd()*75;for(let k=0;k<22;k++){const r=besar*(.3+rnd()*.55),px=x+(rnd()-.5)*besar*3,py=y+(rnd()-.5)*besar*.55,rg=g.createRadialGradient(px,py,0,px,py,r);rg.addColorStop(0,'rgba(255,255,255,.55)');rg.addColorStop(.6,'rgba(255,255,255,.28)');rg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=rg;g.beginPath();g.arc(px,py,r,0,7);g.fill();}}});
 const m=mesh(new THREE.SphereGeometry(60,24,12),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide,fog:false,toneMapped:false}),S);m.castShadow=m.receiveShadow=false;
 for(const[x,z,r,hh,c]of[[-14,-48,15,8,'#8fabc0'],[8,-50,19,11,'#9ab4c8'],[28,-46,13,6.5,'#8ba9bd']]){const g=mesh(new THREE.ConeGeometry(r,hh,14,1),new THREE.MeshBasicMaterial({color:c,fog:false}),S,x,hh/2-1,z);g.scale.z=.3;g.castShadow=false;}}
export function duniaSekolah(S){reseed(8);langit(S);
 datar(S,60,60,M('#6f9148',{roughness:1}),0,-.02,0);
 datar(S,13,22,M('#fff',{map:segiEnam(),roughness:.86}),-.6,0,-1);
 // lapangan bulu tangkis di kanan belakang
 datar(S,6,7.5,M('#3f8a6c',{roughness:.6}),4.3,.008,-7.2);const garis=M('#f4f2ea',{roughness:.6});
 for(const x of[1.6,2.1,4.3,6.5])datar(S,.06,6.6,garis,x,.012,-7.2);for(const z of[-10.5,-8.6,-7.2,-5.8,-3.9])datar(S,4.96,.06,garis,4.05,.012,z);
 gedung(S,-4.4,-6.4,7.6);
 // papan nama sekolah
 const papan=tex(1024,230,(g,w,h)=>{g.fillStyle='#17456e';g.fillRect(0,0,w,h);g.strokeStyle='#f2c84b';g.lineWidth=10;g.strokeRect(10,10,w-20,h-20);g.fillStyle='#fff';g.textAlign='center';g.font='bold 86px F, sans-serif';g.fillText('SMA HARAPAN BANGSA',w/2,112);g.fillStyle='#f2c84b';g.font='bold 46px F, sans-serif';g.fillText('BERILMU • BERBUDI • BERKARYA',w/2,184);});
 mesh(new THREE.PlaneGeometry(2.9,.65),M('#fff',{map:papan,roughness:.6}),S,-1.3,4.5,-5.9);
 // tembok belakang dan rumah di balik tembok
 B(S,16,1.7,.18,'#ece4d2',5,.85,-11.4);B(S,16,.1,.26,'#cbbfa6',5,1.75,-11.4);for(let x=-2;x<=12;x+=1.7){B(S,.3,2,.3,'#f4eee0',x,1,-11.35);B(S,.42,.12,.42,'#cbbfa6',x,2.05,-11.35);}
 for(const[x,z,w,c]of[[2.2,-14,2.6,'#f1e4cc'],[5.6,-15.5,3,'#dfe7ea'],[9,-14,2.6,'#efd9c8']]){B(S,w,2.6,1.5,c,x,1.3,z);for(const d of[-.6,.6])jendela(S,x+d,1.75,z+.8,.6,.55);genteng(S,x,2.6,z+1,w+.4,1.4,.9);}
 // tiang bendera bertingkat
 for(const[w,y]of[[1.1,.07],[.8,.2],[.5,.33]])B(S,w,.14,w,'#e9e2d1',1.55,y,-4.9,.025);
 mesh(new THREE.CylinderGeometry(.03,.045,4.6,14),M('#dfe2e6',{metalness:.75,roughness:.28}),S,.3,2.65,-4.9);mesh(new THREE.SphereGeometry(.07,16,12),M('#e0b64a',{metalness:.7,roughness:.3}),S,.3,4.98,-4.9);
 for(const[dy,c]of[[0,'#d2322c'],[-.29,'#f6f3ec']]){const g=new THREE.PlaneGeometry(.9,.29,24,4),p=g.attributes.position;for(let i=0;i<p.count;i++){const k=p.getX(i)+.45;p.setZ(i,Math.sin(k*9)*.07*k);p.setY(i,p.getY(i)-k*k*.09);}g.computeVertexNormals();mesh(g,M(c,{side:THREE.DoubleSide,roughness:.75}),S,.78,4.7+dy,-4.9);}
 pohon(S,2.3,-7.2,1.05);pohon(S,6.4,-10,1.1);pohon(S,-9.2,-3.5,1);pohon(S,.6,-12.6,1.2);
 // tong sampah, bangku, pot
 for(const[x,c]of[[-.35,'#2f7d46'],[.15,'#e2b12c']]){mesh(new THREE.CylinderGeometry(.19,.165,.55,24),M(c,{roughness:.45}),S,x,.4,-6.0);mesh(new THREE.CylinderGeometry(.21,.21,.07,24),M(c,{roughness:.4}),S,x,.71,-6.0);B(S,.2,.09,.01,'#f4f2ea',x,.45,-5.81);}
 for(const x of[-5.6,-3.1]){for(const[y,z]of[[.5,0],[.72,-.19],[.9,-.2]])B(S,1.3,.07,y<.6?.34:.05,'#9a6a3c',x,y,-6.35+z);for(const d of[-.55,.55])B(S,.07,.5,.3,'#3b3f45',x+d,.25,-6.35);}
 for(const x of[-7.4,-4.4,-1.9,.95]){mesh(new THREE.CylinderGeometry(.22,.16,.34,18),M('#b4603c',{roughness:.9}),S,x,.29,-5.6);
  const m=M('#4c8a35',{roughness:.85});for(let n=0;n<70;n++){const d=mesh(new THREE.SphereGeometry(.075,6,5),m,S,x+(rnd()-.5)*.4,.55+rnd()*.3,-5.6+(rnd()-.5)*.35);d.scale.set(1,.35,.6);d.rotation.set(rnd()*3,rnd()*6,rnd()*3);}}}
