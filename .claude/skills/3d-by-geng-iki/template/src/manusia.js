// Gerak jalan seperti manusia: pola sendi dari siklus langkah asli (bukan gelombang sinus), berat badan berpindah.
import {THREE,mix,cl as cl0} from './util';
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const V=()=>new THREE.Vector3();
// kurva berulang yang halus (Catmull-Rom); k = [[persen siklus, nilai]]
function kurva(k){const n=k.length,a=(i)=>{const m=Math.floor(i/n);return[k[((i%n)+n)%n][0]+m,k[((i%n)+n)%n][1]];};
 return(u)=>{u=((u%1)+1)%1;let i=n-1;while(i>0&&k[i][0]>u)i--;const p0=a(i-1),p1=a(i),p2=a(i+1),p3=a(i+2),h=p2[0]-p1[0],s=(u-p1[0])/h,s2=s*s,s3=s2*s;
  const m1=(p2[1]-p0[1])/(p2[0]-p0[0])*h,m2=(p3[1]-p1[1])/(p3[0]-p1[0])*h;
  return(2*s3-3*s2+1)*p1[1]+(s3-2*s2+s)*m1+(-2*s3+3*s2)*p2[1]+(s3-s2)*m2;};}
const PINGGUL=kurva([[0,.50],[.12,.40],[.3,.07],[.5,-.18],[.62,-.07],[.73,.27],[.86,.54]]); // + = paha ke depan
const LUTUT=kurva([[0,.07],[.13,.31],[.36,.06],[.5,.17],[.62,.66],[.73,1.05],[.87,.48]]);
const TELAPAK=kurva([[0,-.27],[.09,0],[.25,0],[.42,.04],[.53,.34],[.62,.62],[.76,.17],[.9,-.08]]); // + = ujung kaki turun
// Telapak yang menapak DIAM di lantai (tidak meluncur); lutut dan pinggul dihitung mengikuti telapak (IK).
const PAHA=.32,BETIS=.27,TUMIT=.118,TUMPU=.6,TINGGI=.693;
const hl=(k)=>{k=cl(k);return k*k*(3-2*k);};
// posisi pergelangan kaki relatif pinggul untuk fase p (0 = tumit menyentuh lantai); L = jarak satu siklus
export function telapakDi(p,L){const A=TUMPU*L/2;
 if(p<TUMPU){const angkat=hl((p-.42)/.18);return{z:A-L*p+.03*angkat,y:TUMIT+.05*angkat,miring:p<.1?mix(-.22,0,hl(p/.1)):.46*angkat};}
 const s=(p-TUMPU)/(1-TUMPU),m=-L*(1-TUMPU),s2=s*s,s3=s2*s; // kurva Hermite: kecepatan menyambung mulus dengan fase tumpu
 return{z:(2*s3-3*s2+1)*(-A+.03)+(s3-2*s2+s)*m+(-2*s3+3*s2)*A+(s3-s2)*m,y:TUMIT+.05*(1-hl(s))+.042*Math.sin(Math.PI*s)**2,miring:mix(.46,-.22,hl(s/.85))};}
export function jalanHidup(c,sik,w,t,g,L){const f=sik*2*Math.PI,H=TINGGI-.004*Math.cos(2*f);
 const kotak=new THREE.Box3();
 for(const k of[-1,1]){const u=sik+(k>0?.5:0),q=telapakDi(((u%1)+1)%1,L);
  const pasang=(y)=>{const dy=H-y,r=Math.min(Math.hypot(q.z,dy),PAHA+BETIS-.001);
   const tekuk=Math.acos(cl((r*r-PAHA*PAHA-BETIS*BETIS)/(2*PAHA*BETIS),-1,1)),paha=Math.atan2(q.z,dy)+Math.acos(cl((PAHA*PAHA+r*r-BETIS*BETIS)/(2*PAHA*r),-1,1));
   c['kaki'+k].position.y=H;c['kaki'+k].rotation.set(-paha,0,k*.008);c['betis'+k].rotation.x=tekuk;c['engkel'+k].rotation.x=q.miring+paha-tekuk;};
  let y=q.y;pasang(y);
  for(let n=0;n<3;n++){c.G.updateMatrixWorld(true);const bawah=kotak.setFromObject(c['engkel'+k]).min.y-c.G.getWorldPosition(V()).y;if(bawah>-.002)break;y-=bawah;pasang(y);}} // sol sepatu tidak masuk lantai
 // berat badan pindah ke kaki tumpuan (kiri = -x menapak di paruh pertama), pinggang dan bahu berputar berlawanan
 const geser=-Math.sin(f)*.016*g.goyang,napas=Math.sin(t*1.9+g.fase*9)*.006;
 c.badan.position.set(geser,.72+H-.70+napas,0);
 c.badan.rotation.set(g.condong+.012*Math.cos(2*f-.6),-Math.cos(f)*.05*g.goyang,Math.sin(f-.25)*.014*g.goyang);
 // lengan: ayunan ke depan lebih besar, siku menekuk saat di depan, pergelangan menyusul
 for(const s of[-1,1]){const fs=f+(s>0?Math.PI:0),a=Math.cos(fs-.22),depan=Math.max(0,a),x=(a>0?a*.30:a*.2)*g.ayun;
  c['lengan'+s].rotation.set(x-.03,s*.05,s*(.125+.02*Math.sin(fs)));
  c['siku'+s].rotation.set(-.2-.34*Math.pow(Math.max(0,Math.cos(fs-2.7)),1.4)*g.ayun-.04*depan,0,0);
  c['tangan'+s].rotation.set(-.16*Math.cos(fs-1.0)*g.ayun,s*.06,-s*.07);c.genggam(s,.32+.05*Math.sin(fs-1.3));}
 // kepala dijaga tetap stabil (melawan putaran badan)
 c.kepala.rotation.set(-g.condong*.8+.012*Math.sin(2*f),-c.badan.rotation.y*.85,-c.badan.rotation.z*.9);}
// tangan ikut "bicara": g 0..1
export function gestur(c,s,g,t){if(g<=0)return;const u=c['lengan'+s].rotation,e=c['siku'+s].rotation,h=c['tangan'+s].rotation,n=Math.sin(t*8.2),m=Math.sin(t*5.1+1);
 u.x=mix(u.x,-.42-.09*n,g);u.z=mix(u.z,s*(.24+.05*m),g);e.x=mix(e.x,-1.5-.22*n,g);h.x=mix(h.x,-.12+.2*m,g);h.y=mix(h.y,-s*(.9+.25*n),g);c.genggam(s,mix(.32,.08,g));}
// rok mengikuti kaki sehingga lutut dan betis tidak menembus kain
export function rokIkut(c){const r=c.G.getObjectByName('rok');if(!r)return;const a=r.geometry.attributes.position,asal=r.userData.asal||(r.userData.asal=a.array.slice());
 c.G.updateMatrixWorld(true);
 const kaki=[-1,1].map(k=>[c['kaki'+k],c['betis'+k],c['engkel'+k]].map(o=>c.G.worldToLocal(o.getWorldPosition(V()))));
 const zDi=(t,y)=>{const[p,l,e]=t;if(y>=p.y)return p.z;const[m,n]=y>l.y?[p,l]:[l,e];return mix(m.z,n.z,cl((m.y-y)/Math.max(m.y-n.y,1e-3)));};
 for(let i=0;i<a.count;i++){const x=asal[i*3],y=asal[i*3+1],z=asal[i*3+2],gy=y+r.position.y,bebas=cl((.72-gy)/.3),kn=cl(.5+x/.22);
  const zl=zDi(kaki[0],gy),zr=zDi(kaki[1],gy),ikut=mix(zl,zr,kn),depan=Math.max(zl,zr),belakang=Math.min(zl,zr),lebar=cl(1-Math.abs(x)/.34);
  let q=z+ikut*.35*bebas;
  if(z>0)q=mix(q,Math.max(q,mix(ikut,depan,.6)+.115),bebas*lebar);else q=mix(q,Math.min(q,mix(ikut,belakang,.6)-.115),bebas*lebar);
  a.setZ(i,q);}
 a.needsUpdate=true;r.geometry.computeVertexNormals();}
