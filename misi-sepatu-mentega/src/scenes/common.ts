import {interpolate} from 'remotion';
import type {SceneTiming,Shot} from '../types';
import {stepAt} from '../three/IceStairTreadmill';
import type {Vec} from '../three/Primitives';
export const clamp={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
export function cue(s:SceneTiming,term:string,fallback:number){const clean=(x:string)=>x.toLowerCase().replace(/[^a-z0-9]/g,'');return Math.round((s.words.find(w=>clean(w.text).includes(clean(term)))?.start??s.duration*fallback)*30)}
export function fade(frame:number,start:number,duration:number){return interpolate(frame,[start,start+Math.max(1,duration)],[0,1],clamp)}
export const lerp=(a:number,b:number,t:number)=>a+(b-a)*Math.max(0,Math.min(1,t));
export const mix=(a:Vec,b:Vec,t:number):Vec=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
export function anchor(index:number):Vec{const p=stepAt(index);return [p[0],p[1]+.2,p[2]]}
export function base(position:Vec):Shot{return {pose:{position,face:'happy'},camera:[4,position[1]+3,position[2]+9],target:[0,position[1]+1.5,position[2]-.6],fov:39,treadOffset:0,reveal:false,showThrone:false,tv:'show',press:false,butter:false,snowOnNose:false,burst:0}}
