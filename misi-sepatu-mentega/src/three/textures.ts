import * as THREE from 'three';
export type Tex='skin'|'hair'|'jacket'|'pants'|'scarf'|'ice'|'butter'|'wood'|'stone'|'carpet'|'tv'|'snow'|'gold'|'black'|'metal';
const palette:Record<Tex,[number,number,number]>={skin:[190,137,98],hair:[64,40,26],jacket:[20,139,153],pants:[95,60,44],scarf:[236,113,27],ice:[131,211,230],butter:[249,210,75],wood:[121,78,47],stone:[83,86,115],carpet:[156,27,56],tv:[30,41,69],snow:[222,240,255],gold:[219,161,31],black:[28,36,58],metal:[112,132,151]};
const cache=new Map<string,THREE.CanvasTexture>();
function pixelNoise(x:number,y:number,seed:number){let v=(x*374761393+y*668265263+seed*362437)|0;v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967295}
export function createPixelTexture(kind:Tex){return texture(kind,false)}
export function createBumpTexture(kind:Tex){return texture(kind,true)}
function texture(kind:Tex,bump:boolean){const key=kind+(bump?'b':'c'),existing=cache.get(key);if(existing)return existing;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=16;const ctx=canvas.getContext('2d')!,base=palette[kind],seed=Object.keys(palette).indexOf(kind)+1;
 for(let y=0;y<16;y++)for(let x=0;x<16;x++){const q=Math.floor(pixelNoise(x,y,seed)*4),edge=x===0||y===0||x===15||y===15;const level=(q-1.5)*11-(edge?24:0);if(bump){const v=100+q*20-(edge?32:0);ctx.fillStyle=`rgb(${v},${v},${v})`}else{const rgb=base.map(v=>Math.max(0,Math.min(255,v+level)));ctx.fillStyle=`rgb(${rgb.join(',')})`}ctx.fillRect(x,y,1,1)}
 const t=new THREE.CanvasTexture(canvas);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.colorSpace=bump?THREE.NoColorSpace:THREE.SRGBColorSpace;t.needsUpdate=true;cache.set(key,t);return t;
}
