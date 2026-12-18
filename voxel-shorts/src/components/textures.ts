import * as THREE from 'three';
type Kind='skin'|'shirt'|'pants'|'shoe'|'hair'|'dirt'|'grass'|'stone'|'cheese'|'dragon'|'metal'|'torch'|'pink'|'lime'|'orange'|'purple';
const colors:Record<Kind,[number,number,number]>={skin:[186,132,93],shirt:[0,170,170],pants:[51,51,170],shoe:[65,65,75],hair:[61,37,28],dirt:[117,77,50],grass:[71,150,55],stone:[104,106,111],cheese:[245,189,54],dragon:[37,29,52],metal:[160,170,189],torch:[227,124,27],pink:[202,78,115],lime:[117,158,49],orange:[205,116,40],purple:[116,79,174]};
function hash(x:number,y:number,s:number){let a=(x*374761393+y*668265263+s*362437)|0;a=(a^(a>>>13))*1274126177;return ((a^(a>>>16))>>>0)/4294967295}
function create(kind:Kind){const size=16,data=new Uint8Array(size*size*4),base=colors[kind],seed=Object.keys(colors).indexOf(kind)+1;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const i=(y*size+x)*4;let delta=(hash(x,y,seed)-.5)*32;
  if(kind==='cheese' && ((x-4)**2+(y-5)**2<4||(x-12)**2+(y-11)**2<3))delta=-53;
  if(kind==='stone'&&(y===4||y===11||((x===4||x===12)&&y%7<4)))delta-=27;
  if(kind==='shirt'&&(x===4||x===12))delta-=9;
  for(let k=0;k<3;k++)data[i+k]=Math.max(0,Math.min(255,base[k]+delta));data[i+3]=255;
 }
 const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;
}
export const textures=Object.fromEntries((Object.keys(colors) as Kind[]).map(k=>[k,create(k)])) as Record<Kind,THREE.DataTexture>;
export type TextureKind=Kind;
