// Helper animasi: easing, keyframe, mulut bicara, pose dasar, IK lengan
import {THREE,cl,mix,blok,M} from '../gen/util.js';
import {rnd,reseed} from '../gen/util.js';

export const ss=(a,b,t)=>{const k=cl((t-a)/(b-a));return k*k*(3-2*k);};
export const kf=(t,keys)=>{if(t<=keys[0][0])return keys[0][1];for(let i=1;i<keys.length;i++){if(t<keys[i][0])return mix(keys[i-1][1],keys[i][1],ss(keys[i-1][0],keys[i][0],t));}return keys[keys.length-1][1];};
// keyframe vektor 3: keys = [[t,[x,y,z]],...]
export const kf3=(t,keys)=>{
  if(t<=keys[0][0])return keys[0][1].slice();
  for(let i=1;i<keys.length;i++){if(t<keys[i][0]){const k=ss(keys[i-1][0],keys[i][0],t);const a=keys[i-1][1],b=keys[i][1];return [mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)];}}
  return keys[keys.length-1][1].slice();
};
export const jendela=(t,a,b)=>ss(a,a+.12,t)*(1-ss(b-.12,b,t));
// bukaan mulut 0..1 dengan ritme suku kata (hanya untuk yang bicara)
export const omong=(t,a,b)=>jendela(t,a,b)*(.22+.78*Math.abs(Math.sin(t*13.1)*Math.sin(t*4.7+1)));
export const kedip=(t,arr)=>arr.some(k=>Math.abs(t-k)<.055);

// rok duduk menutup paha (dari contoh kelas)
export function pangku(c,o){const r=c.G.getObjectByName('rok');if(!r)return;r.visible=false;const m=M(o.rok||'#8c9098',{roughness:.9});blok(c.G,.5,.21,.42,.09,m,0,.72,.14);blok(c.G,.52,.5,.25,.09,m,0,.49,.34);}

// ransel punggung
export function ransel(c,warna,tali=true){const b=c.badan,m=M(warna,{roughness:.85}),t=M(new THREE.Color(warna).multiplyScalar(.7),{roughness:.85});
  blok(b,.46,.5,.2,.09,m,0,.37,-.27);blok(b,.34,.2,.07,.03,t,0,.25,-.39);
  if(tali)for(const s of[-1,1]){blok(b,.062,.4,.03,.012,m,s*.185,.45,.19);blok(b,.062,.05,.36,.02,m,s*.185,.665,.01);}}

// IK sederhana: putar lengan siku supaya pergelangan mendekati titik T (dunia)
export function jangkau(c,s,T){
  const u=c['lengan'+s],f=c['siku'+s],t=c['tangan'+s],P=new THREE.Vector3();let best=[-.45,0,s*.12,-1],e=1e9;reseed(77+s);
  const coba=(q)=>{u.rotation.set(q[0],q[1],q[2]);f.rotation.set(q[3],0,0);c.G.updateMatrixWorld(true);t.getWorldPosition(P);return P.distanceTo(T)+.012*(Math.abs(q[1])+Math.abs(q[2]-s*.12));};
  for(let i=0;i<2200;i++){const k=i<800?.7:i<1600?.2:.05,q=best.map(v=>v+(rnd()-.5)*k*2);q[0]=Math.max(-1.35,Math.min(.25,q[0]));q[1]=Math.max(-.85,Math.min(.85,q[1]));q[2]=Math.max(-.55,Math.min(.55,q[2]));q[3]=Math.max(-2.05,Math.min(-.18,q[3]));const d=coba(q);if(d<e){e=d;best=q;}}
  coba(best);
}

// ---- pose dasar berdiri santai (absolut, deterministik per t) ----
export function netral(c,t,amp=1){
  for(const s of[-1,1]){
    c['kaki'+s].rotation.set(0,0,s*.01);
    c['betis'+s].rotation.set(0,0,0);
    c['engkel'+s].rotation.set(0,0,0);
    c['lengan'+s].rotation.set(.04+.012*Math.sin(t*1.3+s)+.02*(amp-1),0,s*(.14+.012*Math.sin(t*1.1+s)));
    c['siku'+s].rotation.set(-.2-.02*Math.sin(t*1.4+s),0,0);
    c['tangan'+s].rotation.set(0,0,0);
    c.genggam(s,.3);
  }
  c.badan.position.set(0,.72+.005*amp*Math.sin(t*1.7),0);
  c.badan.rotation.set(.015+.008*amp*Math.sin(t*1.4),0,.008*amp*Math.sin(t*.9));
  c.kepala.rotation.set(.02*Math.sin(t*1.1),.045*Math.sin(t*.7),0);
}

// blend pose jalan (jalanHidup) dengan pose netral: w=0 netral, w=1 jalan penuh
const N_J=(c)=>({
  'kaki-1':[0,0,-.01],'kaki1':[0,0,.01],'betis-1':[0,0,0],'betis1':[0,0,0],'engkel-1':[0,0,0],'engkel1':[0,0,0],
  'lengan-1':[.04,0,-.14],'lengan1':[.04,0,.14],'siku-1':[-.2,0,0],'siku1':[-.2,0,0],'tangan-1':[0,0,0],'tangan1':[0,0,0],
  'badan':[.015,0,0],'kepala':[0,0,0],
});
export function blendJalan(c,w){
  if(w>=.999)return;
  const N=N_J(c);
  for(const k in N){const r=c[k].rotation;r.x=mix(N[k][0],r.x,w);r.y=mix(N[k][1],r.y,w);r.z=mix(N[k][2],r.z,w);}
  c.badan.position.y=mix(.72,c.badan.position.y,w);
  c.badan.position.x=mix(0,c.badan.position.x,w);
}

// wajah: bangun objek ekspresi standar
export function wajahBicara(c,base,mBuka,t,arrKedip){c.wajah({...base,buka:mBuka*.85,tutup:kedip(t,arrKedip)});}
export function wajahDiam(c,base,t,arrKedip){c.wajah({...base,buka:0,tutup:kedip(t,arrKedip)});}

// ---- cache wajah: hanya gambar ulang kalau ekspresi/mulut berubah (hemat besar) ----
export function wajahCached(c,E){
  const k=[E.buka||0,E.tutup?1:0,E.senyum??1,E.lebar??1,E.gx||0,E.gy||0,E.alis||0,E.pipi??0,E.kelopak??0,E.bulat?1:0].map(v=>Math.round(v*100)).join(',');
  if(c.__wk===k)return;
  c.__wk=k;
  c.wajah({...E,buka:E.buka||0});
}
