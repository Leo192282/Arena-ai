// Fisika ala game: pegas rambut + angin, kotak/kapsul pembatas supaya tidak tembus, daun dengan gravitasi.
// Semua dihitung dulu (simulasi tetap 120 langkah/detik) lalu diputar per frame, jadi hasil render selalu sama.
import {THREE,cl,M,mesh,rnd,reseed} from './util';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const DT=1/120;
export function angin(t){const hembus=(a,d)=>Math.exp(-Math.pow((t-a)/d,2));return .22+.08*Math.sin(t*5.3)+hembus(1.4,.45)+1.15*hembus(3.6,.55);} // arah +x
// ---------- rambut ----------
const ZONA=['kiri','kanan','belakang','atas'];
export function siapkanRambut(c){const item=[],kain=[];c.G.updateMatrixWorld(true);
 for(const g of c.rambut){if(g.name==='kain'){kain.push({g,asal:g.geometry.attributes.position.array.slice()});continue;}
  if(g.isMesh){g.geometry.computeBoundingSphere();if(g.geometry.boundingSphere.radius>.2)continue;} // bidang besar menempel di kepala
  const p=g.position,gantung=cl((.2-p.y)/.5),puncak=cl((p.y-.29)/.14)*.55,w=Math.pow(Math.max(gantung,puncak),1.2);
  if(w<.02)continue;item.push({g,p:p.clone(),r:g.rotation.clone(),w});}
 if(kain.length)item.length=0; // berkerudung: hanya kainnya yang berkibar
 const pegas={};for(const z of ZONA)pegas[z]={x:V(),v:V()};
 return{c,item,kain,pegas,lalu:null,vel:V()};}
export function langkahRambut(R,t,i){const h=R.c.h,pos=h.getWorldPosition(V()),balik=h.getWorldQuaternion(new THREE.Quaternion()).invert();
 if(!R.lalu){R.lalu=pos.clone();return;}
 const v=pos.clone().sub(R.lalu).divideScalar(DT),a=v.clone().sub(R.vel).divideScalar(DT);R.lalu.copy(pos);R.vel.copy(v);a.clampLength(0,12);
 ZONA.forEach((z,n)=>{const s=R.pegas[z],kibas=Math.sin(t*(11+n)+n*1.7+i*2.1);
  const gaya=V(angin(t)*(3.6+1.8*kibas),angin(t)*1.5*Math.abs(kibas),-angin(t)*.8).addScaledVector(a,-.8); // angin + guncangan
  gaya.applyQuaternion(balik).addScaledVector(s.x,-38).addScaledVector(s.v,-3.6);
  s.v.addScaledVector(gaya,DT);s.x.addScaledVector(s.v,DT);s.x.clampLength(0,.17);});}
export const rekamRambut=(R)=>ZONA.map(z=>R.pegas[z].x.clone());
// kotak pembatas badan dan ransel, dalam koordinat badan
const BADAN=[V(-.27,0,-.19),V(.27,.69,.19)],RANSEL=[V(-.25,.1,-.45),V(.25,.64,-.19)];
function dorong(p,[a,b],tebal){if(p.x<a.x-tebal||p.x>b.x+tebal||p.y<a.y||p.y>b.y+tebal||p.z<a.z-tebal||p.z>b.z+tebal)return false;
 const k=[['x',a.x-tebal],['x',b.x+tebal],['y',b.y+tebal],['z',a.z-tebal],['z',b.z+tebal]].sort((m,n)=>Math.abs(p[m[0]]-m[1])-Math.abs(p[n[0]]-n[1]))[0];p[k[0]]=k[1];return true;}
const ellips=(p)=>Math.hypot(p.x/.30,p.y/.31,p.z/.265);
export function pasangRambut(R,D,t){const{c}=R,d=V(),kiri=D[0],kanan=D[1],bel=D[2],atas=D[3];c.G.updateMatrixWorld(true);
 for(const it of R.item){const{p,w}=it,sk=cl((-p.x-.08)/.2),sn=cl((p.x-.08)/.2),sb=cl((-p.z-.1)/.18),sa=Math.max(0,1-sk-sn-sb),jml=sk+sn+sb+sa;
  d.set(0,0,0).addScaledVector(kiri,sk/jml).addScaledVector(kanan,sn/jml).addScaledVector(bel,sb/jml).addScaledVector(atas,sa/jml).multiplyScalar(w*1.25);
  const q=p.clone().add(d),minim=Math.min(ellips(p),1.04),e=ellips(q);
  if(e<minim)q.multiplyScalar(minim/Math.max(e,1e-4));                       // tidak masuk ke kepala
  if(q.z>.18&&Math.abs(q.x)<.235&&q.y<.17&&Math.abs(p.x)>=.235)q.x=Math.sign(p.x)*.235; // tidak menutupi wajah
  if(q.y<.05){const b=c.badan.worldToLocal(c.h.localToWorld(q.clone()));
   const k1=dorong(b,BADAN,.035),k2=dorong(b,RANSEL,.035);if(k1||k2)q.copy(c.h.worldToLocal(c.badan.localToWorld(b)));}
  it.g.position.copy(q);it.g.rotation.set(it.r.x+d.z*w*2.2,it.r.y,it.r.z+d.x*w*2.6);}
 for(const{g,asal}of R.kain){const a=g.geometry.attributes.position;
  for(let i=0;i<a.count;i++){const x=asal[i*3],y=asal[i*3+1],z=asal[i*3+2],k=cl((-.34-y)/.2);if(!k||(x>.07&&z>0))continue;
   const r=Math.hypot(x,z)||1,kibar=angin(t)*k*k*(.022+.02*Math.sin(t*14+x*16+z*11)); // hanya ke luar, tidak pernah ke dalam badan
   const luar=Math.max(0,kibar);a.setXYZ(i,x+x/r*luar,y+luar*.5,z+z/r*luar);}
  a.needsUpdate=true;g.geometry.computeVertexNormals();}}
// ---------- tubuh ----------
// kaki menapak: telapak terendah tepat di lantai
export function tapak(c){c.G.position.y=0;c.G.updateMatrixWorld(true);const k=new THREE.Box3();let y=1e9;
 for(const s of[-1,1])y=Math.min(y,k.setFromObject(c['engkel'+s]).min.y);c.G.position.y=-y;c.G.updateMatrixWorld(true);}
// orang tidak saling tabrak (lingkaran di lantai)
export function pisahkan(daftar,jari=.4){for(let n=0;n<4;n++)for(let i=0;i<daftar.length;i++)for(let j=i+1;j<daftar.length;j++){
 const a=daftar[i].G.position,b=daftar[j].G.position,dx=b.x-a.x,dz=b.z-a.z,r=Math.hypot(dx,dz),kurang=2*jari-r;
 if(kurang>0&&r>1e-4){a.x-=dx/r*kurang/2;b.x+=dx/r*kurang/2;a.z-=dz/r*kurang/2;b.z+=dz/r*kurang/2;}}}
const tanganTembus=(c,s,semua)=>{const w=c['tangan'+s].localToWorld(V(0,-.08,0));
 return semua.some(o=>{const p=o.badan.worldToLocal(w.clone());return Math.abs(p.x)<.30&&p.y>-.05&&p.y<.66&&p.z>-.22&&p.z<.21;});};
// lengan dibuka sedikit demi sedikit sampai tangan keluar dari badan siapa pun
export function tangan(c,semua){let sisa=0;c.G.updateMatrixWorld(true);
 for(const s of[-1,1]){let n=0;while(tanganTembus(c,s,semua)&&n<14){c['lengan'+s].rotation.z+=s*.025;c.G.updateMatrixWorld(true);n++;}if(n===14)sisa++;}return sisa;}
// ---------- daun tertiup angin ----------
export function buatDaun(S,n,zAwal){reseed(31);const warna=['#d9912f','#8fae3c','#c8622c','#e3b83e'],geo=new THREE.SphereGeometry(.064,6,6);
 return Array.from({length:n},(_,i)=>{const g=mesh(geo,M(warna[i%4],{roughness:.8}),S);g.scale.set(1,.13,.52);
  return{g,p:V(-4+rnd()*4.5,.2+rnd()*2.4,zAwal+rnd()*5),v:V(.6+rnd(),0,(rnd()-.5)*.4),f:rnd()*7};});}
export function langkahDaun(daun,t,orang){for(const d of daun){const u=angin(t);
  d.v.x+=(u*2.2-d.v.x*1.1)*DT;d.v.y+=(-1.6-d.v.y*2.2+u*(1+1.2*Math.sin(t*7+d.f)))*DT;d.v.z+=(Math.sin(t*3+d.f)*.5-d.v.z)*DT;d.p.addScaledVector(d.v,DT);
  if(d.p.y<.012){d.p.y=.012;d.v.y=Math.abs(d.v.y)*.3;d.v.x*=.985;}            // lantai
  for(const c of orang){const o=c.G.position,dx=d.p.x-o.x,dz=d.p.z-o.z,r=Math.hypot(dx,dz);                 // badan orang
   if(r<.43&&d.p.y<2.3&&r>1e-4){d.p.x=o.x+dx/r*.43;d.p.z=o.z+dz/r*.43;const vn=(d.v.x*dx+d.v.z*dz)/r;if(vn<0){d.v.x-=1.4*vn*dx/r;d.v.z-=1.4*vn*dz/r;}}}}}
export const rekamDaun=(daun,t)=>daun.map(d=>[d.p.x,d.p.y,d.p.z,d.f+t*5*Math.min(1,d.v.length())]);
export const pasangDaun=(daun,R)=>daun.forEach((d,i)=>{const[x,y,z,f]=R[i];d.g.position.set(x,y,z);const tanah=y<.02;d.g.rotation.set(tanah?0:f,f*.7,tanah?0:f*.5);});
