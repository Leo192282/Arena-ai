import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { defaultGame } from '../data/defaultState';
import { ROOM_META } from '../data/config';
import { advanceNeeds, clampStat } from '../systems/needs';
import type { GameData, GameState, PetStats, RoomId } from '../types';

export const SAVE_KEY='lunyx.virtual-pet.v1';
function cleanSaved(raw:unknown, current:GameState):GameState {
 if(!raw||typeof raw!=='object')return current;
 const saved=raw as Partial<GameData>, defaults=defaultGame();
 const stats={...defaults.stats,...(saved.stats&&typeof saved.stats==='object'?saved.stats:{})};
 for(const k of Object.keys(stats) as (keyof PetStats)[])stats[k]=clampStat(stats[k]);
 const room=typeof saved.currentRoom==='string' && Object.hasOwn(ROOM_META,saved.currentRoom) ? saved.currentRoom as RoomId : defaults.currentRoom;
 const timestamp=typeof saved.lastSavedTimestamp==='number'&&Number.isFinite(saved.lastSavedTimestamp)?saved.lastSavedTimestamp:Date.now();
 return {...current,...saved,stats,currentRoom:room,lastSavedTimestamp:timestamp,
  petName:typeof saved.petName==='string'&&saved.petName.trim()?saved.petName.trim().slice(0,18):defaults.petName,
  settings:{...defaults.settings,...saved.settings},roomDecor:{...defaults.roomDecor,...saved.roomDecor},
  setRoom:current.setRoom,advance:current.advance,setPetName:current.setPetName,reset:current.reset};
}
export const useGameStore=create<GameState>()(persist((set,get)=>({
 ...defaultGame(),
 setRoom:(room)=>{if(Object.hasOwn(ROOM_META,room)){get().advance();set({currentRoom:room});}},
 advance:(now=Date.now())=>set(state=>{
  if(!Number.isFinite(now))return state;
  const seconds=Math.max(0,(now-state.lastSavedTimestamp)/1000);
  return {stats:advanceNeeds(state.stats,seconds,state.isSleeping,state.isLightOn),lastSavedTimestamp:now};
 }),
 setPetName:(name)=>{const trimmed=name.trim().slice(0,18);if(trimmed)set({petName:trimmed});},
 reset:()=>set(defaultGame()),
}),{
 name:SAVE_KEY,version:1,storage:createJSONStorage(()=>localStorage),merge:(persisted,current)=>cleanSaved(persisted,current),
 onRehydrateStorage:()=>state=>{state?.advance();},
}));
