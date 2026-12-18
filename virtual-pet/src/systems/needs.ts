import { MAX_OFFLINE_SECONDS, NEED_DECAY, SLEEP_ENERGY_GAIN } from '../data/config';
import type { PetMood, PetStats } from '../types';
export const clampStat = (n:number):number => Number.isFinite(n) ? Math.max(0,Math.min(100,n)) : 100;
export function advanceNeeds(stats:PetStats, seconds:number, sleeping:boolean, lightOn:boolean):PetStats {
 const elapsed=Number.isFinite(seconds)?Math.max(0,Math.min(MAX_OFFLINE_SECONDS,seconds)):0;
 const sleepingInDark=sleeping&&!lightOn;
 const next={...stats};
 for(const key of Object.keys(NEED_DECAY) as (keyof PetStats)[]){
  const delta=key==='energy'&&sleepingInDark ? SLEEP_ENERGY_GAIN : -NEED_DECAY[key]*(sleepingInDark ? .5 : 1);
  next[key]=clampStat(stats[key]+delta*elapsed);
 }
 return next;
}
export function moodFor(stats:PetStats,isSleeping:boolean,illness:string|null):PetMood {
 if(isSleeping)return 'sleepy';if(illness)return 'sick';if(stats.energy<20)return 'sleepy';
 if(stats.hunger<20)return 'hungry';if(stats.cleanliness<20)return 'dirty';
 if(stats.fun<25)return 'sad';return stats.fun>70?'happy':'neutral';
}
