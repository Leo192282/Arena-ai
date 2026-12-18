import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Window } from 'happy-dom';
import { Chess } from 'chess.js';
import { findThreats, checkedKing } from '../src/threats.js';
import { animationDuration } from '../src/motion.js';

test('local game shows queen warning and setting persists', async t => {
 const window = new Window({url:'https://appassets.androidplatform.net/assets/'});
 window.document.write(await readFile(new URL('../index.html',import.meta.url),'utf8'));
 globalThis.window=window;globalThis.document=window.document;globalThis.localStorage=window.localStorage;
 let board,clicked;
 globalThis.__testDeps={Chess,findThreats,checkedKing,animationDuration,createBoard(_canvas,onSquare){
  clicked=onSquare;board={enabled:true,lastThreats:[],marks(){},screenPosition(){return {x:50,y:50}},setTheme(){},setView(){},flip(){},setPieces(){},spotlight(t){this.spot=t},setEffectsEnabled(on){this.enabled=on},setThreats(list){this.lastThreats=list}};return board;
 }};
 let source=await readFile(new URL('../src/main.js',import.meta.url),'utf8');
 source=source.replace("import './style.css';",'').replace("import { Chess } from 'chess.js';",'').replace("import { createBoard } from './board.js';",'').replace("import { findThreats, checkedKing } from './threats.js';",'').replace("import { animationDuration } from './motion.js';",'');
 source='const {Chess,createBoard,findThreats,checkedKing,animationDuration}=globalThis.__testDeps;\n'+source;
 t.mock.timers.enable({apis:['setTimeout']});
 await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
 const $=s=>window.document.querySelector(s);
 $('#sound').click(); // mute browser audio
 $('[data-mode="local"]').click();$('#start').click();
 const move=(from,to)=>{clicked(from);clicked(to);t.mock.timers.tick(850);};
 move('e2','e4');move('d7','d5');move('d1','h5');move('g7','g6');
 assert.equal($('#alert-banner').textContent,'RATU TERANCAM!');
 assert.equal(board.lastThreats.find(x=>x.square==='h5').severity,'critical');
 assert.equal(board.spot.square,'h5');
 $('#menu').click();$('#effects-toggle').click();
 assert.equal(board.enabled,false);assert.equal($('#effects-toggle').getAttribute('aria-checked'),'false');
 assert.equal(JSON.parse(window.localStorage.getItem('lunyx.chess.v1')).effectsOn,false);
 $('#close-menu').click();assert.equal(board.lastThreats.length,0);
 delete globalThis.__testDeps;delete globalThis.window;delete globalThis.document;delete globalThis.localStorage;
});
