import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const python = process.env.PYTHON || path.join(root, '.venv', 'bin', 'python');
const worker = spawn(python, [path.join(root, 'tools', 'canvas_worker.py')], { stdio: ['pipe', 'pipe', 'inherit'], env: process.env });
let queue = [], id = 0, gradientId = 0;
let pending = Buffer.alloc(0);
const measureCache = new Map();

const fd = stream => stream._handle?.fd ?? stream.fd;
const pause = () => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,1);
function writeAll(stream, buffer) { let i = 0; while (i < buffer.length) { let n; try { n = fs.writeSync(fd(stream), buffer, i, buffer.length - i); } catch(e) { if(e.code==='EAGAIN'){pause();continue;} throw e; } if (n <= 0) {pause();continue;} i += n; } }
function request(data) {
  const line = Buffer.from(JSON.stringify(data) + '\n');
  writeAll(worker.stdin, line);
  while (true) {
    const end = pending.indexOf(10);
    if (end >= 0) {
      const response = JSON.parse(pending.subarray(0, end).toString()); pending = pending.subarray(end + 1);
      if (!response.ok) throw new Error(response.error + (response.trace ? '\n' + response.trace : ''));
      return response;
    }
    const buf = Buffer.alloc(65536); let n; try { n = fs.readSync(fd(worker.stdout), buf, 0, buf.length, null); } catch(e) { if(e.code==='EAGAIN'){pause();continue;} throw e; }
    if (n <= 0) { if(n===0) throw new Error('Canvas worker berhenti sebelum membalas'); pause(); continue; }
    pending = Buffer.concat([pending, buf.subarray(0, n)]);
  }
}

const defaults = { fillStyle:'#000000', strokeStyle:'#000000', globalAlpha:1, lineWidth:1, lineCap:'butt', lineJoin:'miter', miterLimit:10, font:'10px sans-serif', textAlign:'start', textBaseline:'alphabetic', globalCompositeOperation:'source-over', shadowColor:'rgba(0,0,0,0)', shadowBlur:0, shadowOffsetX:0, shadowOffsetY:0 };
const properties = Object.keys(defaults);
const pack = v => v instanceof Gradient ? { gradient:v.id } : v;

class Gradient {
  constructor(ctx, kind, coords) { this.id = ++gradientId; this.ctx = ctx; this.kind = kind; this.coords = coords; this.stops = []; }
  addColorStop(offset, color) { this.stops.push([offset, color]); }
  emit() { if (this.emitted) return; this.emitted = true; this.ctx.ensure(); queue.push([this.ctx.canvas.id, 'gradient', [this.id, this.kind, this.coords, this.stops]]); }
}

class Context {
  constructor(canvas) { this.canvas = canvas; this.reset(); }
  reset() { this.values = { ...defaults }; this.stack = []; }
  ensure() { const c = this.canvas; if (c.sentW !== c.width || c.sentH !== c.height) { queue.push([c.id, 'resize', [c.width, c.height]]); c.sentW = c.width; c.sentH = c.height; } }
  emit(name, args=[]) { this.ensure(); queue.push([this.canvas.id, name, args]); }
  save() { this.stack.push({ ...this.values }); this.emit('save'); }
  restore() { if (this.stack.length) this.values = this.stack.pop(); this.emit('restore'); }
  beginPath() { this.emit('beginPath'); }
  moveTo(...a) { this.emit('moveTo', a); }
  lineTo(...a) { this.emit('lineTo', a); }
  quadraticCurveTo(...a) { this.emit('quadraticCurveTo', a); }
  bezierCurveTo(...a) { this.emit('bezierCurveTo', a); }
  closePath() { this.emit('closePath'); }
  rect(...a) { this.emit('rect', a); }
  roundRect(...a) { this.emit('roundRect', a); }
  arc(...a) { this.emit('arc', a); }
  arcTo(...a) { this.emit('arcTo', a); }
  ellipse(...a) { this.emit('ellipse', a); }
  fill(...a) { this.emit('fill', a); }
  stroke(...a) { this.emit('stroke', a); }
  clip(...a) { this.emit('clip', a); }
  fillRect(...a) { this.emit('fillRect', a); }
  strokeRect(...a) { this.emit('strokeRect', a); }
  clearRect(...a) { this.emit('clearRect', a); }
  translate(...a) { this.emit('translate', a); }
  scale(...a) { this.emit('scale', a); }
  rotate(...a) { this.emit('rotate', a); }
  transform(...a) { this.emit('transform', a); }
  setTransform(...a) { this.emit('setTransform', a); }
  resetTransform() { this.emit('setTransform', [1,0,0,1,0,0]); }
  createLinearGradient(...a) { return new Gradient(this,'linear',a); }
  createRadialGradient(...a) { return new Gradient(this,'radial',a); }
  drawImage(image,...a) { if (!image || !image.id) return; this.emit('drawImage', [image.id,...a]); }
  fillText(...a) { this.emit('fillText', a); }
  strokeText(...a) { this.emit('strokeText', a); }
  measureText(text) { const key = this.font + '\u0000' + text; if (measureCache.has(key)) return { width:measureCache.get(key) }; const r = request({op:'measure',font:this.font,text:String(text)}); measureCache.set(key,r.width); return {width:r.width}; }
  getImageData() { throw new Error('getImageData tidak diperlukan oleh backend raster ini'); }
  putImageData() { throw new Error('putImageData tidak diperlukan oleh backend raster ini'); }
}
for (const key of properties) Object.defineProperty(Context.prototype,key,{ get(){return this.values[key];}, set(v){ if (key==='fillStyle' || key==='strokeStyle') { if (v instanceof Gradient) v.emit(); } if (key==='globalAlpha' && (typeof v!=='number'||!Number.isFinite(v))) return; if (key==='lineWidth' && (!Number.isFinite(v)||v<=0)) return; this.values[key]=v; this.emit('set',[key,pack(v)]); } });

export class Canvas {
  constructor(width=300,height=150) { this.id=++id; this.w=width; this.h=height; this.sentW=null; this.sentH=null; this.ctx=null; }
  get width(){return this.w;} set width(v){v=Math.max(0,Math.floor(v)||0); if(v!==this.w){this.w=v;if(this.ctx)this.ctx.reset();if(v===0){queue.push([this.id,'resize',[this.w,this.h]]);this.sentW=this.w;this.sentH=this.h;}}}
  get height(){return this.h;} set height(v){v=Math.max(0,Math.floor(v)||0); if(v!==this.h){this.h=v;if(this.ctx)this.ctx.reset();if(v===0){queue.push([this.id,'resize',[this.w,this.h]]);this.sentW=this.w;this.sentH=this.h;}}}
  getContext(type) { if(type!=='2d')return null; return this.ctx || (this.ctx=new Context(this)); }
  toDataURL(type='image/png',quality=.95) { const r=flush({canvas:this.id,format:type==='image/jpeg'?'jpeg':'png',quality:Math.round(quality*100),base64:true}); return `data:${type};base64,${r.base64}`; }
}

export function flush(options={}) {
  const commands=queue; queue=[];
  return request({op:'frame',commands,...options});
}
export function shutdown() { try { request({op:'quit'}); } finally { worker.stdin.end(); } }
export function setupDOM(project, preview=false) {
  globalThis.HTMLCanvasElement=Canvas;
  globalThis.document={createElement(tag){if(tag==='canvas')return new Canvas();throw new Error('DOM tidak tersedia: '+tag);},getElementById(id){if(id==='c')return this.main || (this.main=new Canvas());return null;},fonts:{add(){}},body:{}};
  globalThis.location={search:'?project='+encodeURIComponent(project)+(preview?'&preview=1':'')};
  globalThis.window=globalThis;
  globalThis.FontFace=class {constructor(){} async load(){return this;}};
  globalThis.Image=class {async decode(){throw new Error('Image browser tidak dipakai oleh backend lokal');}};
  globalThis.fetch=async (url)=>{ const u=new URL(String(url)); if(u.protocol!=='file:') throw new Error('URL nonlokal ditolak: '+url); const p=decodeURIComponent(u.pathname); if(!fs.existsSync(p))return {ok:false,status:404}; return {ok:true,status:200,json:async()=>{const data=JSON.parse(fs.readFileSync(p,'utf8'));if(p.endsWith('/timeline.json')&&data.backend3d==='auto')data.backend3d='lite';return data;},text:async()=>fs.readFileSync(p,'utf8')}; };
}
