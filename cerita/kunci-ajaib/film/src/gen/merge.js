// Optimasi lingkungan statis: gabung mesh per-signature material + WELD (hapus simpul duplikat)
// Tujuan: kurangi draw call dan jumlah vertex yang dirasterisasi (software GL sangat mahal per vertex).
import * as THREE from 'three';

const K_UNCHANGED=['#d2322c','#f6f3ec','#fff2dc','#b9a390','#ffe9c4','#eef3ff','#bcd2ff','#b59a84','#ffdfae','#dce8ff','#ff7a1a','#e8dfc8'];
function sigMaterial(m){
  if(!m)return 'none';
  if(m.__sig)return m.__sig;
  const c=m.color&&m.color.getHexString?m.color.getHexString():'';
  const map=m.map&&m.map.uuid?m.map.uuid:'';
  const bump=m.bumpMap&&m.bumpMap.uuid?m.bumpMap.uuid:'';
  let sig=[m.type,c,map,bump,Math.round((m.roughness||0)*20),Math.round((m.metalness||0)*20),m.transparent?1:0,m.side||0,m.opacity??1,m.depthWrite?1:0,(m.emissive?m.emissive.getHexString():''),Math.round((m.emissiveIntensity||0)*10)].join('|');
  if(m.map)m.__sig=sig;
  return sig;
}

function weld(geo){
  // hapus simpul duplikat (posisi+nor+uv sama) → kurangi overload vertex di software GL
  const p=geo.attributes.position,n=geo.attributes.normal,u=geo.attributes.uv;
  if(!p)return geo;
  const map=new Map(),remap=new Uint32Array(p.count);
  const out={p:[],n:[],u:[]};
  const K=(i)=>{
    const a=Math.round(p.getX(i)*1e4)+','+Math.round(p.getY(i)*1e4)+','+Math.round(p.getZ(i)*1e4);
    const b=n?Math.round(n.getX(i)*100)+','+Math.round(n.getY(i)*100)+','+Math.round(n.getZ(i)*100):'';
    const c=u?Math.round(u.getX(i)*1e3)+','+Math.round(u.getY(i)*1e3):'';
    return a+'|'+b+'|'+c;
  };
  const idx=[];
  const src=[];
  if(geo.index){for(let i=0;i<geo.index.count;i++)src.push(geo.index.getX(i));}
  else{for(let i=0;i<p.count;i++)src.push(i);}
  let nv=0;
  for(const i of src){
    const k=K(i);let j=map.get(k);
    if(j===undefined){j=nv++;map.set(k,j);out.p.push(p.getX(i),p.getY(i),p.getZ(i));if(n)out.n.push(n.getX(i),n.getY(i),n.getZ(i));if(u)out.u.push(u.getX(i),u.getY(i));}
    idx.push(j);
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(out.p,3));
  if(n)g.setAttribute('normal',new THREE.Float32BufferAttribute(out.n,3));
  if(u)g.setAttribute('uv',new THREE.Float32BufferAttribute(out.u,2));
  g.setIndex(idx);
  g.computeBoundingSphere();g.computeBoundingBox();
  return g;
}

// parent: THREE.Object3D yang anak-anaknya mau di-merge. skipFn(o) → true = jangan disentuh
export function mergeAnak(parent,skipFn){
  if(!parent||!parent.children)return 0;
  const buckets=new Map();
  const hidup=[];
  for(const o of [...parent.children]){
    if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh)continue;
    if(o.children.length)continue;
    if(skipFn&&skipFn(o))continue;
    if(o.material&&(o.material.map||o.material.__dinamis))continue; // material ber-texture bisa berubah per frame → jangan di-merge
    const key=sigMaterial(o.material)+'|'+(o.geometry.attributes.uv?'u':'-')+'|'+(o.geometry.index?'i':'n')+'|1'+'|'+(o.frustumCulled?1:0);
    if(!buckets.has(key))buckets.set(key,[]);
    buckets.get(key).push(o);
    hidup.push(o);
  }
  let removed=0;
  // tetap rakit per bucket: bucket berisi 1 mesh tetap di-weld juga (hemat vertex)
  for(const [,arr] of buckets){
    try{
      const mat=arr[0].material;
      const hasUV=arr.every(o=>o.geometry.attributes.uv), hasNor=arr.every(o=>o.geometry.attributes.normal);
      if(!hasNor){continue;}
      const posA=[],norA=[],uvA=[];
      for(const o of arr){
        o.updateMatrix();
        let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry;
        const p=g.attributes.position.clone();p.applyMatrix4(o.matrix);posA.push(p.array);
        const nn=g.attributes.normal.clone();nn.applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(o.matrix));norA.push(nn.array);
        if(hasUV)uvA.push(g.attributes.uv.array.slice());
      }
      const cat=(as)=>{let L=0;for(const a of as)L+=a.length;const r=new Float32Array(L);let off=0;for(const a of as){r.set(a,off);off+=a.length;}return r;};
      const big=new THREE.BufferGeometry();
      big.setAttribute('position',new THREE.BufferAttribute(cat(posA),3));
      big.setAttribute('normal',new THREE.BufferAttribute(cat(norA),3));
      if(hasUV)big.setAttribute('uv',new THREE.BufferAttribute(cat(uvA),2));
      const wg=weld(big);
      const mm=new THREE.Mesh(wg,mat);
      mm.castShadow=arr[0].castShadow;mm.receiveShadow=arr[0].receiveShadow;
      mm.frustumCulled=false;
      // posisi mesh besar di origin parent (karena sudah di-bake matrix lokal)
      parent.add(mm);
      for(const o of arr)parent.remove(o);
      removed+=arr.length-1;
    }catch(e){/* bucket bermasalah → biarkan */ }
  }
  return removed;
}

// Merge mesh polos di dalam grup karakter (rambut, kancing, dsb) → hemat draw call.
// Tidak menyentuh mesh ber-texture (wajah) dan tidak menyentuh grup (anak punya.children>0).
export function mergeTokoh(c){
  let n=0;
  for(const g of [c.h,c.badan,c.kepala]){
    if(g&&g.children)n+=mergeAnak(g);
  }
  return n;
}
