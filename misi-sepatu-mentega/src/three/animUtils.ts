export const clamp01=(x:number)=>Math.min(1,Math.max(0,x));
export const easeInOut=(x:number)=>{x=clamp01(x);return x*x*(3-2*x)};
export const easeOutBack=(x:number)=>{x=clamp01(x)-1;return 1+2.70158*x*x*x+1.70158*x*x};
export const easeInBack=(x:number)=>{x=clamp01(x);return 2.70158*x*x*x-1.70158*x*x};
export const easeOutBounce=(x:number)=>{x=clamp01(x);const n=7.5625,d=2.75;if(x<1/d)return n*x*x;if(x<2/d){x-=1.5/d;return n*x*x+.75}if(x<2.5/d){x-=2.25/d;return n*x*x+.9375}x-=2.625/d;return n*x*x+.984375};
export function squashStretch(amount:number):[number,number,number]{const y=Math.max(.3,1+amount),x=1/Math.sqrt(y);return [x,y,x]}
export const breathCycle=(frame:number,speed=.08)=>Math.sin(frame*speed)*.022;
export function blinkFactor(frame:number,seed=0){const t=((frame+seed*31)%95+95)%95;const blink=(n:number)=>n<3?1-n/3:n<7?(n-3)/4:1;return Math.min(blink(t),Math.floor((frame+seed*31)/95)%3===1?blink(t-11):1)}
export const secondaryWave=(frame:number,delay:number,amp:number,freq:number)=>Math.sin((frame-delay)*freq)*amp;
export function runCycle(frame:number,speed=.28,intensity=1){const t=frame*speed,s=Math.sin(t),c=Math.cos(t);return {hip:Math.abs(c)*.10*intensity,leftThigh:s*.8*intensity,rightThigh:-s*.8*intensity,leftKnee:Math.max(0,-s)*1.1*intensity,rightKnee:Math.max(0,s)*1.1*intensity,leftArm:-s*.72*intensity,rightArm:s*.72*intensity,leftElbow:(.5+Math.max(0,s)*.48)*intensity,rightElbow:(.5+Math.max(0,-s)*.48)*intensity,torso:s*.10*intensity,head:c*.06*intensity}}
