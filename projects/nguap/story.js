// "Nguap": every time you yawn, you steal one memory from the person next to you. ~92 s, vertical, Indonesian.
import {clamp,ease,INK} from '/studio/util.js';
import {shot} from '/studio/director.js';
import {HERO,PEOPLE} from '/studio/cast.js';
import {hold} from '/studio/held.js';
import {cyl,grp} from '/studio/sets.js';
export default function(vo){
  const L=i=>vo.lines[i].start, E=i=>vo.lines[i].end, W=(i,w)=>vo.lines[i].words.find(q=>q[0].toLowerCase().startsWith(w))[1];
  const coin=(col)=>grp(cyl(.05,.1,.05,'#ffe27a',[0,.05,0]),cyl(.05,.05,.001,col,[0,.075,0]));
  return {
  title:'Nguap', dur:vo.dur, lines:vo.lines,
  music:[{t:0,mood:'playful'},{t:L(4)-.1,mood:'curious'},{t:L(7)-.1,mood:'tense'},{t:L(12)-.1,mood:'none'},{t:L(13)-.05,mood:'epic',g:1.15}],
  cast:{you:HERO, friend:PEOPLE.friend, teacher:PEOPLE.teacher, ibu:PEOPLE.mum},
  props:{coin},
  shots:[
   // 0: hook - living room, two shot, you yawn
   {id:'hook1',start:0,set:'living',dof:3,cam:shot('two',[[-.5,-.6],[.5,-.55]],{side:5,push:.04}),
     actors:[{id:'friend',pos:[-.5,-.6],act:[{t:0,pose:'hips',face:'happy',yaw:.3,hR:[15,-50],gR:'open'}]},
             {id:'you',pos:[.5,-.6],act:[{t:0,pose:'hips',face:'flat',yaw:-.2,look:[-.6,0]},{t:.7,face:'closed',yaw:-.6,look:[-.6,0.3],hL:[-14,-44],hR:[14,-44],gL:'open',gR:'open'}]}],
     over:[{type:'badge',text:'1 NGUAP = 1 KENANGAN',x:.5,y:.11,col:'#ffd23d'}],sfx:[{t:.7,n:'pop'}]},
   {id:'hook2',start:2.3,set:'living',dof:4,cam:shot('close',[.5,-.65],{w:1.1,side:5,push:.06}),
     actors:[{id:'you',pos:[.5,-.65],act:[{t:0,face:'closed',pose:'hips',hL:[-14,-44],hR:[14,-44],gL:'open',gR:'open',jump:.1},{t:.9,face:'worried',eyes:'wide',look:[-.8,0]}]}],sfx:[{t:.1,n:'whoosh'},{t:.9,n:'sparkle'}]},
   // rule card once
   {id:'rule',start:L(1)-3.5,insert:'diagram',items:[{text:'NGUAP',t:0},{text:'KELUAR: SATU KENANGAN',t:.15},{text:'TIDAK TAHU YANG MANA',t:.3,bold:true,col:'#e0452c'}],result:'KENANGAN TERPINDAH',gap:.2,over:[{type:'puff',t:.32,x:.5,y:.5,r:.26,s:1.4}],sfx:[{t:.15,n:'pop'},{t:.32,n:'thud'}]},
   // 1: you yawn with a friend
   {id:'nguap1',start:L(1)-.05,set:'living',dof:3,cam:shot('two',[[-.45,-.55],[.5,-.65]],{side:6,punch:[W(1,'nguap')-L(1),.15]}),
     actors:[{id:'friend',pos:[-.45,-.6],act:[{t:0,pose:'hips',face:'happy',yaw:.4,hR:[16,-50],gR:'open'},{t:.7,face:'worried'}]},
             {id:'you',pos:[.5,-.7],act:[{t:0,pose:'idle',face:'flat',yaw:-.4},{t:W(1,'nguap')-L(1)-.05,face:'closed',hL:[-14,-44],hR:[14,-44],gL:'open',gR:'open',yaw:-.5}]}],
     over:[{type:'freeze',t:W(1,'nguap')-L(1)+.15,d:.9,out:.1}],sfx:[{t:W(1,'nguap')-L(1),n:'whoosh'}]},
   {id:'nguap1b',start:L(1)+2.2,set:'living',dof:4,cam:shot('close',[.5,-.7],{w:.9,side:6,push:.06}),
     actors:[{id:'you',pos:[.5,-.7],act:[{t:0,face:'closed',hL:[-14,-44],hR:[14,-44],gL:'open',gR:'open',look:[-.7,0]},{t:1.0,face:'smug',look:[.8,0]}]}],sfx:[{t:1.0,n:'sparkle'}]},
   // 2: friend blurts the memory, then forgets
   {id:'kucing',start:L(2)-.05,set:'living',dof:4,cam:shot('close',[-.5,-.65],{w:1.0,side:-6,push:.05}),
     actors:[{id:'friend',pos:[-.5,-.65],act:[{t:0,pose:'yell',face:'happy',hL:[-30,-70],hR:[30,-70]},{t:1.2,face:'worried',brow:[4,0,4,0],look:[.8,0]}]}],sfx:[{t:.2,n:'pop'}]},
   {id:'kucing2',start:L(2)+2.4,set:'living',dof:5,cam:shot('face',[-.5,-.7],{w:.8,side:-8,push:.06}),
     actors:[{id:'friend',pos:[-.5,-.7],act:[{t:0,face:'flat',look:[0,0],hL:[-12,-46],hR:[12,-46]},{t:.8,face:'worried',brow:[4,0,4,0],look:[.8,0]}]}],sfx:[{t:.8,n:'fail',g:.6}]},
   // 3: the memory in your head, coin in palm
   {id:'coin1',start:L(3)-.05,set:'living',dof:5,cam:shot('close',[.5,-.6],{w:.9,side:6,punch:[W(3,'ingat')-L(3),.15]}),
     actors:[{id:'you',pos:[.5,-.6],act:[{t:0,pose:'clasp',face:'smug',hL:[-12,-56],hR:[12,-56],gL:'fist',gR:'fist',look:[1.2,0]},{t:W(3,'ingat')-L(3)-.05,face:'closed'}],prop:hold('coin','R')}],sfx:[{t:W(3,'ingat')-L(3),n:'sparkle'}]},
   {id:'coin2',start:L(3)+2.3,set:'living',dof:5,cam:shot('face',[.5,-.65],{w:.72,push:.08}),
     actors:[{id:'you',pos:[.5,-.65],act:[{t:0,face:'smug',hL:[-12,-56],hR:[12,-56],gL:'fist',gR:'fist'},{t:1.2,face:'closed',pose:'cheer',hL:[-28,-74],hR:[28,-74],jump:.08}]}],sfx:[{t:1.2,n:'pop'}]},
   // 4: day two, classroom, teacher stops
   {id:'hari2',start:L(4)-.05,set:'classroom',cam:shot('two',[[-.15,-1.9],[.6,-.9]],{side:-5,push:.04}),
     actors:[{id:'teacher',pos:[-.15,-1.9],act:[{t:0,pose:'pointUp',face:'flat',yaw:-.1},{t:.9,pose:'hips',face:'worried',look:[.8,0],hL:[-14,-46],hR:[14,-46]}]},
             {id:'you',pos:[.6,-.9],act:[{t:0,pose:'idle',face:'flat',yaw:-.4,look:[-.5,0]},{t:1.0,face:'scared',look:[-.5,0],hL:[-14,-44],hR:[14,-44],gL:'open',gR:'open'}]}],
     over:[{type:'badge',text:'HARI KE-2',x:.5,y:.12}],sfx:[{t:.3,n:'pop'}]},
   {id:'hari2b',start:L(4)+4.0,set:'classroom',dof:4,cam:shot('close',[.6,-.95],{w:1.0,side:6,push:.05}),
     actors:[{id:'you',pos:[.6,-1.0],act:[{t:0,face:'scared',look:[-.4,0],hL:[-14,-44],hR:[14,-44],gL:'open',gR:'open'},{t:1.0,face:'smug',look:[1.2,0]}]}],sfx:[{t:1.0,n:'sparkle'}]},
   // 5: teacher's confused face
   {id:'ngajar',start:L(5)-.05,set:'classroom',dof:5,cam:shot('face',[-.15,-1.9],{w:.75,roll:3,push:.06}),
     actors:[{id:'teacher',pos:[-.15,-1.9],act:[{t:0,pose:'hips',face:'worried',look:[.8,0.4]},{t:.8,face:'flat',brow:[4,0,4,0],look:[0,0]}]}],sfx:[{t:.8,n:'fail',g:.6}]},
   {id:'ngajar2',start:L(5)+2.4,set:'classroom',dof:5,cam:shot('close',[-.15,-1.95],{w:.9,side:-6,push:.06}),
     actors:[{id:'teacher',pos:[-.15,-1.95],act:[{t:0,face:'flat',pose:'shrug',hL:[-16,-46],hR:[16,-46],look:[.8,0]},{t:.8,face:'worried',brow:[4,0,4,0]}]}],sfx:[{t:.8,n:'pop'}]},
   // 6: coins piling, you rich
   {id:'kaya',start:L(6)-.05,set:'bedroom',dof:4,cam:shot('close',[0,-.45],{w:1.0,side:-6,push:.06}),
     actors:[{id:'you',pos:[0,-.5],act:[{t:0,pose:'clasp',face:'smug',hL:[-12,-56],hR:[12,-56],gL:'fist',gR:'fist'},{t:1.4,face:'closed',pose:'cheer',hL:[-28,-74],hR:[28,-74],jump:.08}]}],
     props:[{type:'coin',id:'c',pos:[.5,.5,.3],args:['#7fd4ff'],act:[{t:0,pos:[.4,.4,.3],size:1}]}],
     over:[{type:'badge',text:'KOIN KENANGAN',x:.5,y:.11}],sfx:[{t:.3,n:'sparkle'},{t:1.4,n:'thud'}]},
   {id:'kaya2',start:L(6)+3.2,set:'bedroom',dof:5,cam:shot('face',[0,-.5],{w:.78,push:.06}),
     actors:[{id:'you',pos:[0,-.5],act:[{t:0,face:'smug',hL:[-12,-56],hR:[12,-56],gL:'fist',gR:'fist'},{t:.8,face:'worried',eyes:'wide',look:[1.2,0],hL:[-18,-50],hR:[18,-50]}]}],sfx:[{t:.8,n:'thud'}]},
   // 7: it gets heavy
   {id:'berat',start:L(7)-.05,set:'bedroom',dof:6,hand:.1,cam:shot('face',[0,-.45],{w:.75,push:.05}),
     actors:[{id:'you',pos:[0,-.45],act:[{t:0,face:'worried',pose:'idle',hL:[-20,-66],hR:[20,-66],gL:'relax',gR:'relax'},{t:.9,face:'scared',eyes:'wide',look:[0,0],sweat:1,hL:[-24,-68],hR:[24,-68]}]}],sfx:[{t:.9,n:'heart'}]},
   {id:'berat2',start:L(7)+3.6,set:'bedroom',dof:6,hand:.1,cam:shot('close',[0,-.45],{w:.9,push:.06}),
     actors:[{id:'you',pos:[0,-.45],act:[{t:0,face:'scared',eyes:'wide',look:[0,0],sweat:1},{t:.7,face:'yell',pose:'panic',hL:[-30,-78],hR:[30,-78]}]}],sfx:[{t:.7,n:'thud'}]},
   // 8: day ten, next to mom
   {id:'hari10',start:L(8)-.05,set:'living',cam:shot('two',[[-.5,-.55],[.45,-.75]],{side:5,push:.04}),
     actors:[{id:'ibu',pos:[-.5,-.6],act:[{t:0,pose:'hips',face:'sweet',yaw:.3,hR:[14,-50],gR:'open'},{t:.9,face:'flat',look:[.8,0]}]},
             {id:'you',pos:[.45,-.8],act:[{t:0,pose:'idle',face:'flat',yaw:-.4,look:[-.6,0]},{t:1.0,face:'closed',hL:[-14,-44],hR:[14,-44],gL:'open',gR:'open',look:[-.6,0.3]}]}],
     over:[{type:'badge',text:'HARI KE-10',x:.5,y:.12}],sfx:[{t:.3,n:'pop'},{t:1.0,n:'whoosh'}]},
   {id:'hari10b',start:L(8)+3.8,set:'living',dof:4,cam:shot('close',[-.5,-.65],{w:.95,side:-6,push:.05}),
     actors:[{id:'ibu',pos:[-.5,-.65],act:[{t:0,pose:'hips',face:'flat',look:[.8,0],hL:[-14,-46],hR:[14,-46]},{t:.9,face:'sweet',look:[.8,0]}]}],sfx:[{t:.9,n:'pop'}]},
   // 9: mom asks why you're crying
   {id:'menangis',start:L(9)-.05,set:'living',dof:4,cam:shot('face',[-.5,-.6],{w:.78,side:-6,push:.06}),
     actors:[{id:'ibu',pos:[-.5,-.65],act:[{t:0,pose:'hips',face:'sweet',look:[.8,0],hL:[-16,-50],hR:[16,-50],gL:'open',gR:'open'},{t:.9,face:'worried',brow:[4,0,4,0]}]}],
     over:[{type:'lines',t:.5,d:.7}],sfx:[{t:.5,n:'heart'}]},
   // 10: the birthday memory you hold
   {id:'ultah',start:L(10)-.05,set:'living',dof:5,cam:shot('close',[.5,-.6],{w:.9,side:6,punch:[W(10,'ingat')-L(10),.15]}),
     actors:[{id:'you',pos:[.5,-.6],act:[{t:0,face:'closed',pose:'clasp',hL:[-12,-56],hR:[12,-56],gL:'fist',gR:'fist',look:[1.2,0.3],tear:1},{t:1.4,face:'smug',pose:'cheer',hL:[-26,-74],hR:[26,-74],jump:.08}]}],
     sfx:[{t:W(10,'ingat')-L(10),n:'sparkle'}]},
   {id:'ultah2',start:L(10)+3.4,set:'living',dof:4,cam:shot('two',[[-.5,-.5],[.5,-.65]],{side:5,push:.05}),
     actors:[{id:'ibu',pos:[-.5,-.55],act:[{t:0,pose:'hips',face:'flat',yaw:.3,look:[.8,0]}]},
             {id:'you',pos:[.5,-.7],act:[{t:0,face:'closed',pose:'cheer',hL:[-26,-74],hR:[26,-74],jump:.08},{t:.9,face:'smug',look:[-.6,0]}]}],sfx:[{t:.9,n:'pop'}]},
   // 11: you try to return it, shatter
   {id:'kembali',start:L(11)-.05,set:'living',dof:4,cam:shot('two',[[-.5,-.6],[.45,-.8]],{side:-5,push:.05}),
     actors:[{id:'ibu',pos:[-.5,-.6],act:[{t:0,pose:'hips',face:'flat',yaw:.3,look:[.8,0]}]},
             {id:'you',pos:[.45,-.8],act:[{t:0,pose:'pointR',hR:[28,-62],gR:'point',face:'worried',yaw:-.5,look:[-.8,0]},{t:1.4,face:'yell',pose:'panic',hL:[-30,-78],hR:[30,-78]}]}],
     over:[{type:'flash',d:.3,col:'#e0452c'},{type:'puff',t:1.3,x:.5,y:.5,r:.3,s:1.6}],sfx:[{t:.3,n:'whoosh'},{t:1.3,n:'crack'}]},
   {id:'kembali2',start:L(11)+3.4,set:'living',dof:5,cam:shot('close',[.45,-.85],{w:.9,side:6,push:.06}),
     actors:[{id:'you',pos:[.45,-.85],act:[{t:0,face:'yell',pose:'panic',hL:[-30,-78],hR:[30,-78],look:[-.6,0]},{t:.8,face:'worried',look:[-.6,0.3]}]}],sfx:[{t:.8,n:'fail',g:.7}]},
   {id:'shatter',start:E(11)-.55,insert:'snap',at:0,bg:['#3b2f8f','#1a1040'],over:[{type:'flash',d:.35,col:'#e0452c'}],sfx:[{t:.05,n:'crack'}]},
   // 12: the turn - one memory was always yours
   {id:'turn',start:L(12)-.08,set:'living',dof:3,cam:shot('close',[0,-.6],{side:-6,push:.08}),
     actors:[{id:'you',pos:[0,-.6],act:[{t:0,face:'scared',pose:'clasp',hL:[-14,-56],hR:[14,-56],gL:'fist',gR:'fist',look:[1.2,0]},{t:1.2,face:'closed',pose:'cheer',hL:[-28,-74],hR:[28,-74],jump:.1}]}],
     over:[{type:'badge',text:'SELALU PUNYA KAMU',x:.5,y:.12,col:'#ffd23d'}],sfx:[{t:1.2,n:'sparkle'}]},
   {id:'turn2',start:L(12)+3.39,set:'living',dof:3,cam:shot('two',[[-.45,-.5],[.45,-.75]],{side:5,push:.06}),
     actors:[{id:'ibu',pos:[-.45,-.55],act:[{t:0,pose:'cheer',face:'happy',hL:[-30,-78],hR:[30,-78],jump:.08}]},
             {id:'you',pos:[.45,-.8],act:[{t:0,face:'closed',pose:'cheer',hL:[-28,-74],hR:[28,-74],jump:.1},{t:1.2,face:'smug',pose:'hips',hL:[-12,-40],hR:[12,-40],look:[-.6,0]}]}],
     over:[{type:'badge',text:'KENANGAN KAMU',x:.5,y:.12,col:'#ffd23d'}],sfx:[{t:.3,n:'sparkle'},{t:1.2,n:'pop'}]},
   {id:'turn3',start:L(12)+6.59,set:'living',mood:'golden',dof:4,cam:shot('close',[.45,-.8],{w:.85,side:6,push:.08}),
     actors:[{id:'you',pos:[.45,-.8],act:[{t:0,face:'smug',look:[-.6,0],hL:[-12,-40],hR:[12,-40]},{t:1.0,face:'closed',pose:'cheer',hL:[-28,-74],hR:[28,-74],jump:.08}]}],sfx:[{t:1.0,n:'sparkle'}]},
   // 13: closing - rooftop
   {id:'end1',start:L(13)-.08,set:'rooftop',mood:'golden',cam:shot('medium',[0,-.5],{w:1.4,side:-6,push:.06}),
     actors:[{id:'you',pos:[0,-.5],act:[{t:0,pose:'cheer',face:'happy',hL:[-30,-78],hR:[30,-78],jump:.12},{t:1.0,pose:'hips',face:'smug',hL:[-12,-40],hR:[12,-40],look:[1.2,0]},{t:2.2,pose:'pointR',hR:[28,-66],gR:'thumb',face:'happy'}]}],sfx:[{t:.1,n:'sparkle'},{t:2.2,n:'pop'}]},
   {id:'end2',start:L(13)+3.2,set:'rooftop',mood:'golden',dof:4,cam:shot('close',[0,-.5],{w:.95,side:-8,push:.08}),
     actors:[{id:'you',pos:[0,-.5],act:[{t:0,pose:'hips',face:'smug',look:[1,0]},{t:1.2,pose:'pointR',hR:[28,-66],gR:'thumb',face:'happy'}]}],sfx:[{t:1.2,n:'pop'}]},
   {id:'cta',start:E(13)-3.4,set:'rooftop',mood:'golden',cam:shot('face',[0,-.4],{w:.7,push:.1,roll:-3}),
     actors:[{id:'you',pos:[0,-.4],act:[{t:0,face:'yell',pose:'cheer',hL:[-30,-78],hR:[30,-78]},{t:.6,face:'smug',pose:'wave',hR:[30,-70],gR:'thumb'},{t:1.4,face:'happy',pose:'cheer',jump:.1}]}],
     over:[{type:'badge',text:'LIKE + SUBSCRIBE',x:.5,y:.12,col:'#ffd23d'},{type:'lines',t:.6,d:.7}],sfx:[{t:.6,n:'ding'},{t:1.4,n:'pop'}]},
   {id:'cta2',start:E(13)-1.2,set:'rooftop',mood:'golden',dof:5,cam:shot('two',[[.45,-.5],[-.3,-1.2]],{w:2.0,side:5,push:.04}),
     actors:[{id:'you',pos:[.45,-.5],act:[{t:0,pose:'wave',face:'happy',hR:[30,-70],gR:'thumb'}]},
             {id:'ibu',pos:[-.3,-1.25],act:[{t:0,pose:'cheer',face:'sweet',hL:[-30,-78],hR:[30,-78]}]}],
     over:[{type:'badge',text:'LANJUT KE CERITA BERIKUTNYA',x:.5,y:.12,col:'#ffd23d'}],sfx:[{t:.3,n:'sparkle'}]},
  ]};
}
