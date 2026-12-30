import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
export {THREE};
export const cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export const mix=(a,b,k)=>a+(b-a)*k;
let seed=11;export const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
export const reseed=(s)=>{seed=s};
export const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.65,...o});
export function mesh(g,m,p,x=0,y=0,z=0){const o=new THREE.Mesh(g,typeof m==='string'?M(m):m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o;}
export function tex(w,h,fn,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t;}
// kotak membulat dengan radius berbeda menurut tinggi (bisect sepanjang arah dari pusat)
export function kotak(hx,hy,hz,rad,taper=()=>1,seg=64){
 const g=new THREE.BoxGeometry(2,2,2,seg,seg,seg),p=g.attributes.position;
 for(let i=0;i<p.count;i++){const d=new THREE.Vector3(p.getX(i)*hx,p.getY(i)*hy,p.getZ(i)*hz).normalize();const q=titik(d,hx,hy,hz,rad,taper);p.setXYZ(i,...q);}
 g.computeVertexNormals();return g;}
export function sdf(x,y,z,hx,hy,hz,rad,taper){
 if(rad.datar){const r=Math.min(rad(y/hy),hx,hy),t=taper(y/hy),e=.07;   // kepala: muka rata sampai dagu, lengkung hanya di garis luar
  const qx=Math.abs(x)-(hx*t-r),qy=Math.abs(y)-(hy-r),d=Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-r,a=d+e,b=Math.abs(z)-hz+e;
  return Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0)-e;}const r=Math.min(rad(y/hy),hx,hy,hz),t=taper(y/hy);
 const qx=Math.abs(x)-(hx*t-r),qy=Math.abs(y)-(hy-r),qz=Math.abs(z)-(hz*(.5+.5*t)-r);
 return Math.hypot(Math.max(qx,0),Math.max(qy,0),Math.max(qz,0))+Math.min(Math.max(qx,qy,qz),0)-r;}
export function titik(d,hx,hy,hz,rad,taper){let a=0,b=2;for(let i=0;i<26;i++){const l=(a+b)/2;if(sdf(d.x*l,d.y*l,d.z*l,hx,hy,hz,rad,taper)>0)b=l;else a=l;}return[d.x*a,d.y*a,d.z*a];}
// badan/anggota: kotak membulat sederhana
export const blok=(p,w,h,d,r,m,x=0,y=0,z=0,taper)=>mesh(taper?kotak(w/2,h/2,d/2,()=>r,taper,48):new RoundedBoxGeometry(w,h,d,5,Math.min(r,w/2.01,h/2.01,d/2.01)),m,p,x,y,z);
export const kapsul=(p,r,l,m,x=0,y=0,z=0)=>mesh(new THREE.CapsuleGeometry(r,l,10,28),m,p,x,y,z);
