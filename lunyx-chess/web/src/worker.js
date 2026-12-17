import { Chess } from 'chess.js';
const value={p:100,n:320,b:330,r:500,q:900,k:0};
let deadline=0,nodes=0;
function evaluate(game){
 if(game.isCheckmate())return -100000;
 if(game.isDraw())return 0;
 let sum=0;
 for(const row of game.board())for(const p of row){if(!p)continue;const f=p.square.charCodeAt(0)-97,r=Number(p.square[1])-1;const center=3.5-(Math.abs(f-3.5)+Math.abs(r-3.5))/2;let v=value[p.type]+(p.type==='p'?center*5+(p.color==='w'?r:7-r)*3:p.type==='n'||p.type==='b'?center*8:0);sum+=(p.color===game.turn()?1:-1)*v;}
 return sum;
}
function order(moves){return moves.sort((a,b)=>((value[b.captured]||0)+(b.promotion?800:0))-((value[a.captured]||0)+(a.promotion?800:0)));}
function search(game,depth,alpha,beta){
 if((++nodes&127)===0 && performance.now()>deadline)throw new Error('timeout');
 if(depth===0 || game.isGameOver())return evaluate(game);
 let best=-Infinity;
 for(const m of order(game.moves({verbose:true}))){game.move(m);let score;try{score=-search(game,depth-1,-beta,-alpha);}finally{game.undo();}best=Math.max(best,score);alpha=Math.max(alpha,score);if(alpha>=beta)break;}
 return best;
}
self.onmessage=e=>{
 try{
  const {fen,level=4}=e.data,game=new Chess(fen),all=order(game.moves({verbose:true}));if(!all.length){self.postMessage({move:null});return;}
  const strength=Math.max(1,Math.min(10,Number(level)||1));
  if(strength===1){const m=all[Math.floor(Math.random()*all.length)];self.postMessage({move:{from:m.from,to:m.to,promotion:m.promotion}});return;}
  const maxDepth=strength<4?1:strength<7?2:strength<10?3:4;deadline=performance.now()+[0,80,100,160,240,350,500,700,900,1200,1800][strength];nodes=0;
  let ranked=all.map(m=>({m,score:0}));
  for(let depth=1;depth<=maxDepth;depth++){
   const round=[];
   try{for(const {m} of ranked){if(performance.now()>deadline)throw new Error('timeout');game.move(m);let score;try{score=-search(game,depth-1,-Infinity,Infinity);}finally{game.undo();}round.push({m,score});}ranked=round.sort((a,b)=>b.score-a.score);}catch{break;}
  }
  const margin=[0,1000,400,230,150,100,70,45,25,10,0][strength],best=ranked[0].score,choices=ranked.filter(x=>x.score>=best-margin).slice(0,Math.max(1,11-strength));const selected=choices[Math.floor(Math.random()*choices.length)].m;
  self.postMessage({move:{from:selected.from,to:selected.to,promotion:selected.promotion},nodes});
 }catch(err){self.postMessage({error:err.message||'AI error'});}
};
