#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { setupDOM, flush, shutdown } from './canvas_node.mjs';

const project=path.resolve(path.dirname(new URL(import.meta.url).pathname),'..');
const skill=path.resolve(project,'../../.claude/skills/creative-aldi-stickman-animation');
const timeline=JSON.parse(fs.readFileSync(path.join(project,'timeline.json'),'utf8'));
const args=process.argv.slice(2); const opt=(k,d=null)=>{const i=args.indexOf(k);return i>=0&&args[i+1]!==undefined?args[i+1]:d;}; const flag=k=>args.includes(k);
const scene=opt('--scene'); const time=opt('--time'); const frameArg=opt('--frame'); const framesArg=opt('--frames'); const all=flag('--all');
const width=Number(opt('--width',timeline.width)),height=Number(opt('--height',timeline.height));
const out=opt('--out'); const force=flag('--force'); const start=Number(opt('--start',0)); const end=Number(opt('--end',timeline.totalFrames-1));
const format=opt('--format','jpeg'); const quality=Number(opt('--quality',95));
const dir=opt('--dir',path.join(project,'render','local',`${width}x${height}`));

setupDOM(pathToFileURL(project+'/').href,flag('--preview'));
await import(pathToFileURL(path.join(skill,'engine','runtime.js')).href);
const cfg=await window.__init({width,height});

function frameFor(sceneId,t){const sc=timeline.scenes.find(s=>s.id===sceneId);if(!sc)throw new Error('Adegan tidak ditemukan: '+sceneId);return Math.round((sc.start+Number(t))*timeline.fps);}
let frames=[];
if(all) frames=Array.from({length:end-start+1},(_,i)=>start+i);
else if(framesArg) frames=framesArg.split(',').map(x=>Number(x.trim()));
else if(frameArg!==null) frames=[Number(frameArg)];
else if(scene&&time!==null) frames=[frameFor(scene,time)];
else if(scene) {const sc=timeline.scenes.find(s=>s.id===scene);if(!sc)throw new Error('Adegan tidak ditemukan: '+scene);frames=[Math.round((sc.start+(sc.end-sc.start)/2)*timeline.fps)];}
else {console.log(JSON.stringify({width,height,backend:'lite',scenes:cfg.scenes,frames:timeline.totalFrames}));shutdown();process.exit(0);}
if(frames.some(f=>!Number.isFinite(f)||f<0||f>=timeline.totalFrames))throw new Error('Frame di luar timeline');
fs.mkdirSync(dir,{recursive:true});
let t0=performance.now(),done=0,skipped=0;
for(const frame of frames){
 const destination=out&&frames.length===1?out:path.join(dir,`f${String(frame).padStart(6,'0')}.${format==='png'?'png':'jpg'}`);
 if(!force&&fs.existsSync(destination)){skipped++;continue;}
 const r=await window.__renderTime(frame/timeline.fps);
 const canvas=window.__state.out || window.__state.main;
 const info=flush({canvas:canvas.id,path:destination,format,quality});
 if(info.width!==width||info.height!==height)throw new Error(`Dimensi frame salah: ${info.width}x${info.height}`);
 done++;
 if(!all||done===1||done%30===0||frame===frames.at(-1)) console.log(JSON.stringify({frame,scene:r.scene,backend:r.backend,width:info.width,height:info.height,bytes:info.bytes,elapsed:+((performance.now()-t0)/1000).toFixed(2),done,skipped}));
}
console.log(JSON.stringify({ok:true,frames:frames.length,done,skipped,backend:'lite',output:out||dir}));
shutdown();
