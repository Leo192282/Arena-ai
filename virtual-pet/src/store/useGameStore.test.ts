import { beforeEach,afterEach,describe,expect,it,vi } from 'vitest';
import { useGameStore,SAVE_KEY } from './useGameStore';
import { defaultGame } from '../data/defaultState';
describe('persistent store',()=>{
 beforeEach(()=>{vi.useFakeTimers();vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));localStorage.clear();useGameStore.getState().reset();});
 afterEach(()=>{vi.useRealTimers();localStorage.clear();});
 it('supports all five rooms, name changes and reset',()=>{for(const room of ['living_room','kitchen','bathroom','bedroom','backyard'] as const){useGameStore.getState().setRoom(room);expect(useGameStore.getState().currentRoom).toBe(room);}useGameStore.getState().setPetName('  Bimo  ');expect(useGameStore.getState().petName).toBe('Bimo');useGameStore.getState().setPetName(' ');expect(useGameStore.getState().petName).toBe('Bimo');useGameStore.getState().reset();expect(useGameStore.getState().currentRoom).toBe('living_room');});
 it('advances elapsed time rather than counting timer ticks',()=>{vi.advanceTimersByTime(10000);useGameStore.getState().advance();expect(useGameStore.getState().stats.fun).toBeCloseTo(84.6);expect(JSON.parse(localStorage.getItem(SAVE_KEY)!).state.stats.fun).toBeCloseTo(84.6);});
 it('rehydrates, applies offline progress exactly once and updates saved timestamp',async()=>{
  const time=Date.now();const old={...defaultGame(time-100000),currentRoom:'kitchen'};localStorage.setItem(SAVE_KEY,JSON.stringify({state:old,version:1}));await useGameStore.persist.rehydrate();
  expect(useGameStore.getState().stats.hunger).toBeCloseTo(77);expect(useGameStore.getState().currentRoom).toBe('kitchen');expect(useGameStore.getState().lastSavedTimestamp).toBe(time);
  await useGameStore.persist.rehydrate();expect(useGameStore.getState().stats.hunger).toBeCloseTo(77);
 });
 it('handles missing and invalid saved values',async()=>{localStorage.setItem(SAVE_KEY,JSON.stringify({state:{currentRoom:'unknown',stats:{fun:400,hunger:-4},lastSavedTimestamp:Date.now()},version:1}));await useGameStore.persist.rehydrate();expect(useGameStore.getState().currentRoom).toBe('living_room');expect(useGameStore.getState().stats.fun).toBe(100);expect(useGameStore.getState().stats.hunger).toBe(0);});
});
