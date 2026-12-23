import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const project=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
const words=JSON.parse(fs.readFileSync(path.join(project,'words.json'),'utf8'));
const timeline=JSON.parse(fs.readFileSync(path.join(project,'timeline.json'),'utf8'));
const norm=s=>String(s).toLowerCase().replace(/[^\p{L}\p{N}']/gu,'');
const noop=()=>{};
function object(p={}){return {pos:[0,0,0],rot:[0,0,0],scale:1,visible:true,...p};}
function character(p={}){const o=object(p);for(const k of ['act','move','face','turn','talk','show','scaleKeys','reach'])o[k]=()=>o;return o;}
const world={objects:[],byId:{},group:object,box:object,plane:object,wall:object,cylinder:object,cone:object,sphere:object,extrude:object,mesh:object,sprite:object,light:object,particles:object,character,attach:noop,worldPos:()=>[0,0,0]};
const props={room:()=>({back:object(),left:object(),right:object(),group:object()}),windowOn:object,doorOn:object,frameOn:object,wallDecal:object,table:object,chair:object,lamp:object};
const cam={shot:noop,hold:noop,at:noop,shake:noop};
for(const sc of timeline.scenes){
 const mod=await import(pathToFileURL(path.join(project,sc.file)).href+'?v='+Date.now());
 const local=words.filter(w=>w.end>sc.start-.05&&w.start<sc.end+.05).map(w=>({...w,start:w.start-sc.start,end:w.end-sc.start}));
 const at=(word,nth=1)=>{let c=0;for(const w of local)if(norm(w.text)===norm(word)&&++c===nth)return w.start;return 0;};
 const span=phrase=>{const toks=phrase.split(/\s+/).map(norm);for(let i=0;i<=local.length-toks.length;i++)if(toks.every((t,j)=>norm(local[i+j].text)===t))return [local[i].start,local[i+toks.length-1].end];return [0,sc.end-sc.start];};
 const S={W:world,cam,props,duration:sc.end-sc.start,width:1080,height:1920,fps:30,words:local,at,span,M:{},rand:()=>.5,pop:(t,a,d)=>Math.max(0,Math.min(1,(t-a)/d)),prog:(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)))};
 const hooks=mod.default(S)||{};
 if(hooks.update)for(const t of [0,(sc.end-sc.start)/2,sc.end-sc.start])hooks.update(t);
 if(!mod.meta||mod.meta.mode!=='3d')throw new Error(sc.id+' bukan 3D');
 console.log('OK',sc.id,'3D scene builds',Math.round(S.duration*100)/100+'s');
}
