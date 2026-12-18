import './style.css';
import { Chess } from 'chess.js';
import { createBoard } from './board.js';
import { findThreats, checkedKing } from './threats.js';
import { animationDuration } from './motion.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const KEY='lunyx.chess.v1';let game=new Chess(), board,selected=null,last=null,hintMove=null,promotion=null,worker=null,thinking=false,soundOn=true,view='3d',pendingMode='ai',effectsOn=true,animating=false,moveGeneration=0,threats=[],threatPreview=false;
let options={mode:'ai',level:3,color:'w',theme:'walnut'};
const on=(id,event,handler)=>$(id).addEventListener(event,handler);
function toast(value){const t=$('#toast');t.textContent=value;t.classList.remove('hidden');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.add('hidden'),2400);}
function playSound(type='move'){if(!soundOn)return;try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const ctx=new A(),osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.setValueAtTime(type==='capture'?280:420,ctx.currentTime);osc.frequency.exponentialRampToValueAtTime(190,ctx.currentTime+.08);gain.gain.setValueAtTime(.055,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.10);osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+.11);osc.onended=()=>ctx.close();}catch{}}
for(let n=1;n<=10;n++){const o=document.createElement('option');o.value=n;o.textContent=`Level ${n} · ${n<=3?'Santai':n<=6?'Menengah':n<=8?'Sulit':'Ahli'}`;$('#difficulty').append(o);}
function save(){try{localStorage.setItem(KEY,JSON.stringify({pgn:game.pgn(),options,view,soundOn,effectsOn}));}catch{toast('Penyimpanan lokal tidak tersedia.');}}
function restore(){try{const x=JSON.parse(localStorage.getItem(KEY)||'null');if(!x||!x.options)return false;const g=new Chess();if(x.pgn)g.loadPgn(x.pgn);game=g;options={mode:x.options.mode==='local'?'local':'ai',level:Math.max(1,Math.min(10,Number(x.options.level)||3)),color:x.options.color==='b'?'b':'w',theme:['walnut','ivory','forest','slate','blue','rose','mono'].includes(x.options.theme)?x.options.theme:'walnut'};view=x.view==='2d'?'2d':'3d';soundOn=x.soundOn!==false;effectsOn=x.effectsOn!==false;return true;}catch{return false;}}
function syncMenu(){pendingMode=options.mode;$$('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===pendingMode));$('#difficulty').value=String(options.level);$('#difficulty').disabled=pendingMode==='local';$('#color').value=options.color;$('#color').disabled=pendingMode==='local';$('#theme').value=options.theme;syncEffectToggle();$('#resume').classList.toggle('hidden',!game.history().length);}
function syncEffectToggle(){const b=$('#effects-toggle');b.setAttribute('aria-checked',String(effectsOn));b.textContent=effectsOn?'AKTIF':'MATI';}
function stopWorker(){if(worker){worker.terminate();worker=null;}thinking=false;}
function update(){
 const turn=game.turn(),isAi=options.mode==='ai'&&turn!==options.color&&!game.isGameOver();
 $('#white-name').textContent=options.mode==='local'?'Pemain putih':options.color==='w'?'Kamu':'Komputer';$('#black-name').textContent=options.mode==='local'?'Pemain hitam':options.color==='b'?'Kamu':'Komputer';
 $('#white-turn').classList.toggle('on',turn==='w');$('#black-turn').classList.toggle('on',turn==='b');
 $('#subhead').textContent=options.mode==='ai'?`Komputer · Level ${options.level}`:'Dua pemain';
 const name=turn==='w'?'Putih':'Hitam';let status=thinking?'Komputer berpikir…':`Giliran ${name.toLowerCase()}`;
 if(game.isCheck())status+=` · Skak!`;if(game.isCheckmate())status='Skakmat';else if(game.isStalemate())status='Remis · Jalan buntu';else if(game.isThreefoldRepetition())status='Remis · Tiga kali pengulangan';else if(game.isInsufficientMaterial())status='Remis · Materi tidak cukup';else if(game.isDraw())status='Remis';
 $('#status').textContent=status;$('#sound').textContent=soundOn?'♫':'♪';$('#undo').disabled=thinking||animating||!game.history().length;$('#hint').disabled=thinking||animating||game.isGameOver()||isAi;$('#view').disabled=false;
 const moves=selected?game.moves({square:selected,verbose:true}):[];board.marks(selected,moves,last,hintMove);board.setThreats(threats,checkedKing(game),selected,threatPreview);
}
function showResult(){if(!game.isGameOver())return;let title='Permainan remis',detail='Tidak ada pemenang kali ini.';if(game.isCheckmate()){title=(game.turn()==='w'?'Hitam':'Putih')+' menang!';detail='Skakmat. Permainan berakhir.';}else if(game.isStalemate())detail='Jalan buntu: tidak ada langkah legal.';else if(game.isThreefoldRepetition())detail='Posisi berulang tiga kali.';else if(game.isInsufficientMaterial())detail='Tidak cukup bidak untuk skakmat.';$('#result-title').textContent=title;$('#result-description').textContent=detail;$('#result-panel').classList.remove('hidden');}
function audioEffect(kind){
 if(!soundOn||!effectsOn)return;
 try{const A=window.AudioContext||window.webkitAudioContext;if(!A)return;const ctx=new A();const now=ctx.currentTime;
  function tone(freq,end,start,duration,type='sine',volume=.065){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,now+start);o.frequency.exponentialRampToValueAtTime(end,now+start+duration);g.gain.setValueAtTime(.001,now+start);g.gain.exponentialRampToValueAtTime(volume,now+start+.015);g.gain.exponentialRampToValueAtTime(.001,now+start+duration);o.connect(g);g.connect(ctx.destination);o.start(now+start);o.stop(now+start+duration+.01);}
  if(kind==='pawn')tone(980,720,0,.12,'sine',.035);
  if(kind==='queen'){tone(100,55,0,.20,'sine',.12);tone(90,50,.25,.24,'sine',.12);}
  if(kind==='impact'){tone(140,45,0,.22,'triangle',.16);tone(520,100,0,.09,'sawtooth',.035);}
  if(kind==='check'||kind==='mate'){tone(160,45,0,.55,'sine',.16);tone(520,245,.03,.45,'triangle',.04);}
  setTimeout(()=>ctx.close(),1200);
 }catch{}
}
function animateClass(el,name){el.classList.remove(name);void el.offsetWidth;el.classList.add(name);}
function dramaticAlert(text,kind,threat){if(!effectsOn)return;const target=threat?.square||checkedKing(game);if(target){const at=board.screenPosition(target);$('#board-stage').style.transformOrigin=`${at.x}% ${at.y}%`;}else $('#board-stage').style.transformOrigin='center';$('#alert-banner').textContent=text;animateClass($('#alert-banner'),'show');animateClass($('#vignette'),'flash');animateClass($('#board-stage'),'drama');if(threat)board.spotlight(threat);audioEffect(kind);}
function recalculateThreats(){const show=options.mode==='local'||game.turn()===options.color;threats=effectsOn&&show?findThreats(game,game.turn()):[];}
function afterMoveEffects(){
 recalculateThreats();threatPreview=true;update();const token=moveGeneration;setTimeout(()=>{if(token===moveGeneration){threatPreview=false;update();}},1000);
 if(!effectsOn)return;
 if(game.isCheckmate())dramaticAlert('SKAKMAT!', 'mate');
 else if(game.isCheck())dramaticAlert('SKAK!', 'check');
 else {const queen=threats.find(t=>t.type==='q');if(queen)dramaticAlert('RATU TERANCAM!', 'queen',queen);else if(threats.length)audioEffect('pawn');}
}
function applyMove(move){let result;try{result=game.move(move);}catch{toast('Langkah tidak valid.');return false;}
 selected=null;hintMove=null;last={from:result.from,to:result.to};const mate=game.isCheckmate(),king=checkedKing(game);const duration=animationDuration(result,effectsOn,mate);const token=++moveGeneration;animating=true;threats=[];threatPreview=false;
 board.setPieces(game,result,{effects:effectsOn,mate,king,onImpact:()=>{audioEffect('impact');animateClass($('#board-stage'),'impact');}});
 if(!result.captured||!effectsOn)playSound(result.captured?'capture':'move');save();update();
 setTimeout(()=>{if(token!==moveGeneration)return;animating=false;afterMoveEffects();if(game.isGameOver()){setTimeout(()=>{if(token===moveGeneration&&game.isGameOver())showResult();},effectsOn&&mate?850:450);}else scheduleAi();},duration+30);
 return true;
}
function onSquare(square){
 if(thinking||animating||game.isGameOver()||!$('#menu-panel').classList.contains('hidden')||!$('#promotion-panel').classList.contains('hidden'))return;
 if(options.mode==='ai'&&game.turn()!==options.color)return;
 const p=game.get(square);
 if(selected){const moves=game.moves({square:selected,verbose:true}).filter(m=>m.to===square);if(moves.length){if(moves.some(m=>m.promotion)){promotion={from:selected,to:square};$('#promotion-panel').classList.remove('hidden');return;}applyMove({from:selected,to:square});return;}}
 selected=p&&p.color===game.turn()?square:null;hintMove=null;update();
}
function requestMove(forHint=false){
 if(worker||game.isGameOver())return;thinking=true;update();
 try{
  worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});const expected=game.fen();
  worker.onmessage=e=>{const result=e.data;stopWorker();if(game.fen()!==expected){update();return;}if(result.error||!result.move){toast('Tidak bisa menghitung langkah.');update();return;}if(forHint){hintMove=result.move;update();toast('Petunjuk ditandai di papan.');}else if(applyMove(result.move))update();};
  worker.onerror=()=>{stopWorker();toast('Mesin catur tidak dapat dimulai.');update();};worker.postMessage({fen:expected,level:forHint?6:options.level});
 }catch{stopWorker();toast('Mesin catur tidak dapat dimulai.');update();}
}
function scheduleAi(){if(options.mode==='ai'&&!game.isGameOver()&&game.turn()!==options.color)setTimeout(()=>{if($('#menu-panel').classList.contains('hidden')&&!thinking&&game.turn()!==options.color)requestMove();},350);}
function setMode(mode){pendingMode=mode;$$('[data-mode]').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));$('#difficulty').disabled=mode==='local';$('#color').disabled=mode==='local';}
function showMenu(){stopWorker();moveGeneration++;animating=false;threatPreview=false;board.setPieces(game);recalculateThreats();syncMenu();$('#result-panel').classList.add('hidden');$('#menu-panel').classList.remove('hidden');update();}
try{board=createBoard($('#board'),onSquare);$('#loading').classList.add('hidden');}
catch(error){$('#loading').textContent='Papan 3D tidak tersedia pada perangkat ini (WebGL).';console.error(error);throw error;}
const restored=restore();board.setEffectsEnabled(effectsOn);recalculateThreats();board.setTheme(options.theme);board.setView(view);board.setPieces(game);update();syncMenu();
if(restored && game.history().length) $('#resume').classList.remove('hidden');
on('#menu','click',showMenu);on('#close-menu','click',()=>{$('#menu-panel').classList.add('hidden');scheduleAi();});on('#resume','click',()=>{$('#menu-panel').classList.add('hidden');scheduleAi();});
$$('[data-mode]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
on('#start','click',()=>{stopWorker();moveGeneration++;animating=false;threats=[];threatPreview=false;game=new Chess();options={mode:pendingMode,level:Number($('#difficulty').value),color:$('#color').value,theme:$('#theme').value};selected=null;last=null;hintMove=null;board.setTheme(options.theme);board.setPieces(game);$('#menu-panel').classList.add('hidden');save();update();scheduleAi();});
on('#undo','click',()=>{if(thinking||animating)return;moveGeneration++;threatPreview=false;const first=game.undo();if(options.mode==='ai' && first && game.turn()!==options.color)game.undo();selected=null;hintMove=null;const h=game.history({verbose:true});last=h.length?{from:h.at(-1).from,to:h.at(-1).to}:null;board.setPieces(game);recalculateThreats();save();update();});
on('#hint','click',()=>requestMove(true));on('#view','click',()=>{view=view==='3d'?'2d':'3d';board.setView(view);save();toast(view==='2d'?'Tampilan 2D':'Tampilan 3D');});on('#flip','click',()=>board.flip());on('#sound','click',()=>{soundOn=!soundOn;save();update();toast(soundOn?'Suara aktif':'Suara dimatikan');});
$$('[data-piece]').forEach(b=>b.addEventListener('click',()=>{if(!promotion)return;const m={...promotion,promotion:b.dataset.piece};promotion=null;$('#promotion-panel').classList.add('hidden');applyMove(m);}));
on('#cancel-promotion','click',()=>{promotion=null;$('#promotion-panel').classList.add('hidden');});on('#result-close','click',()=>$('#result-panel').classList.add('hidden'));on('#result-new','click',showMenu);

on('#effects-toggle','click',()=>{effectsOn=!effectsOn;board.setEffectsEnabled(effectsOn);recalculateThreats();syncEffectToggle();save();update();});
