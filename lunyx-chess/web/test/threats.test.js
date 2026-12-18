import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { findThreats, checkedKing } from '../src/threats.js';

test('unguarded pawn is red and identifies attacker',()=>{
 const g=new Chess('4k3/8/8/8/8/3p4/4P3/K7 w - - 0 1');
 assert.deepEqual(findThreats(g,'w').find(t=>t.square==='e2'),{square:'e2',type:'p',attackers:['d3'],guarded:false,severity:'danger'});
});
test('defended pawn is amber (geometric protection)',()=>{
 const g=new Chess('4k3/8/8/8/8/3p4/4P3/K1N5 w - - 0 1');
 const t=findThreats(g,'w').find(t=>t.square==='e2');assert.equal(t.guarded,true);assert.equal(t.severity,'guarded');
});
test('queen gets critical classification',()=>{
 const g=new Chess('4k3/8/8/8/8/3p4/4Q3/4K3 w - - 0 1');
 assert.equal(findThreats(g,'w').find(t=>t.square==='e2').severity,'critical');
});
test('pinned attacker cannot legally capture',()=>{
 const g=new Chess('4k3/4n3/8/8/5P2/8/8/K3R3 w - - 0 1');
 assert.equal(findThreats(g,'w').some(t=>t.square==='f4'),false);
});
test('en passant target and turn are handled',()=>{
 const g=new Chess('4k3/8/8/3pP3/8/8/8/4K3 b - e3 0 1');
 const t=findThreats(g,'w').find(t=>t.square==='e5');assert.equal(t,undefined);
 const h=new Chess();for(const m of ['e4','a6','e5','d5'])h.move(m);
 assert.equal(findThreats(h,'b').find(t=>t.square==='d5').attackers[0],'e5');
});
test('check and checkmate locate the checked king',()=>{
 const g=new Chess();for(const m of ['f3','e5','g4','Qh4#'])g.move(m);
 assert.equal(checkedKing(g),'e1');assert.equal(g.isCheckmate(),true);assert.deepEqual(findThreats(g,'w'),[]);
});
