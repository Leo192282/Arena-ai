import {interpolate} from 'remotion';
import type {SceneTiming} from './types';
export const FPS=30;
export const clamp={extrapolateLeft:'clamp',extrapolateRight:'clamp'} as const;
const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
export function cue(scene:SceneTiming,term:string,fallback:number):number {
 const word=scene.words.find(w=>normalize(w.text).includes(normalize(term)));
 return word?Math.round(word.start*FPS):Math.round(scene.audioFrames*fallback);
}
export function fade(frame:number,start:number,length=12){return interpolate(frame,[start,start+length],[0,1],clamp)}
export function atProgress(frame:number,total:number,a:number,b:number){return interpolate(frame,[0,Math.max(1,total)],[a,b],clamp)}
export const palette={red:'#ff2a4b',cyan:'#00e5ff',green:'#00ff88',paper:'#f5f7fa',muted:'#8d9cab',dark:'#05070b'};
