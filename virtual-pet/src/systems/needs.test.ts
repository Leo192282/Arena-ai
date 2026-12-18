import { describe, expect, it } from 'vitest';
import { advanceNeeds, moodFor } from './needs';
const full={fun:100,hunger:100,toilet:100,cleanliness:100,energy:100};
describe('needs engine',()=>{
 it('applies specified awake rates and clamps',()=>{const result=advanceNeeds(full,1000,false,true);expect(result.fun).toBeCloseTo(60);expect(result.hunger).toBeCloseTo(70);expect(result.toilet).toBeCloseTo(65);expect(result.cleanliness).toBeCloseTo(75);expect(result.energy).toBeCloseTo(70);});
 it('recovers energy only sleeping in darkness and halves other decay',()=>{const result=advanceNeeds({...full,energy:10},100,true,false);expect(result.energy).toBeCloseTo(50);expect(result.fun).toBeCloseTo(98);expect(advanceNeeds({...full,energy:10},100,true,true).energy).toBeCloseTo(7);});
 it('caps elapsed offline time to one day, ignoring negative or invalid elapsed',()=>{const stats={fun:100,hunger:100,toilet:100,cleanliness:100,energy:5};expect(advanceNeeds(stats,999999,true,false)).toEqual(advanceNeeds(stats,86400,true,false));expect(advanceNeeds(stats,-10,false,true)).toEqual(stats);expect(advanceNeeds(stats,NaN,false,true)).toEqual(stats);});
 it('derives moods from real status',()=>{expect(moodFor({...full,hunger:2},false,null)).toBe('hungry');expect(moodFor(full,true,null)).toBe('sleepy');expect(moodFor(full,false,'fever')).toBe('sick');});
});
