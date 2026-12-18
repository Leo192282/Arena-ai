import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pieceMotion, animationDuration } from '../src/motion.js';
const start={x:-1,z:2},end={x:1,z:1};
test('every piece starts and lands exactly, upright',()=>{
 for(const type of ['p','r','n','b','q','k']){
  const first=pieceMotion(type,0,start,end),last=pieceMotion(type,1,start,end);
  for(const [a,b] of [[first.x,start.x],[first.z,start.z],[first.y,0],[last.x,end.x],[last.z,end.z],[last.y,0],[last.spin,0],[last.tiltX,0],[last.tiltZ,0]])assert.ok(Math.abs(a-b)<1e-9,type);
 }
});
test('distinct styles: knight jumps highest and follows an L path',()=>{
 const all=['p','r','n','b','q','k'].map(t=>pieceMotion(t,.4,start,end));
 assert.equal(new Set(all.map(p=>JSON.stringify(p))).size,6);
 assert.ok(all[2].y>all[0].y*4);assert.notEqual(all[2].x,all[0].x);assert.notEqual(all[2].z,all[0].z);
});
test('duration respects capture and mate, even with effects disabled',()=>{
 const move={piece:'n',captured:'p'};assert.ok(animationDuration(move,true,true)>animationDuration(move,true,false));assert.ok(animationDuration(move,true,false)>animationDuration(move,false,false));assert.ok(animationDuration(move,false,false)>0);
});
