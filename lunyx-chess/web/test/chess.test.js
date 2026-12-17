import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';

test('opening and invalid move',()=>{const g=new Chess(); assert.equal(g.moves().length,20);assert.throws(()=>g.move('e5'));g.move('e4');g.move('e5');assert.equal(g.turn(),'w');});
test('castling moves both king and rook',()=>{const g=new Chess('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');g.move('O-O');assert.equal(g.get('g1').type,'k');assert.equal(g.get('f1').type,'r');});
test('en passant and undo',()=>{const g=new Chess();for(const m of ['e4','a6','e5','d5','exd6'])g.move(m);assert.equal(g.get('d6').type,'p');assert.equal(g.get('d5'),undefined);g.undo();assert.equal(g.get('d5').color,'b');});
test('promotion and checkmate',()=>{const g=new Chess('7k/P7/8/8/8/8/8/K7 w - - 0 1');g.move({from:'a7',to:'a8',promotion:'q'});assert.equal(g.get('a8').type,'q');const m=new Chess();for(const s of ['f3','e5','g4','Qh4#'])m.move(s);assert.equal(m.isCheckmate(),true);});
test('pgn preserves state and repetition',()=>{const g=new Chess();for(const s of ['Nf3','Nf6','Ng1','Ng8','Nf3','Nf6','Ng1','Ng8'])g.move(s);assert.equal(g.isThreefoldRepetition(),true);const h=new Chess();h.loadPgn(g.pgn());assert.equal(h.fen(),g.fen());assert.equal(h.isThreefoldRepetition(),true);});
test('AI worker produces legal move',async()=>{let reply;globalThis.self={postMessage:r=>{reply=r;}};await import('../src/worker.js');const g=new Chess();self.onmessage({data:{fen:g.fen(),level:4}});assert.ok(reply.move);assert.ok(g.move(reply.move));delete globalThis.self;});
