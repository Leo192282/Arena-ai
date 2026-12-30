// "Tiga Detik, Satu Suara": copy any voice for three seconds. ~53 s, vertical, Indonesian.
import {clamp,ease,INK} from '/studio/util.js';
import {shot} from '/studio/director.js';
import {HERO,PEOPLE} from '/studio/cast.js';
import {hold} from '/studio/held.js';
export default function(vo){
  const L=i=>vo.lines[i].start, E=i=>vo.lines[i].end, W=(i,w)=>vo.lines[i].words.find(q=>q[0].toLowerCase().startsWith(w))[1];
  return {
  title:'Tiga Detik, Satu Suara', dur:vo.dur, lines:vo.lines,
  music:[{t:0,mood:'playful'},{t:L(1)-.1,mood:'curious'},{t:L(5)-.1,mood:'tense'},{t:L(8)-.1,mood:'none'},{t:L(8)+.5,mood:'warm'},{t:W(9,'tiga')-L(9),mood:'epic',g:1.15}],
  cast:{you:HERO, pakrt:PEOPLE.boss, ibu:PEOPLE.mum},
  shots:[
   // hook part 1: you stand in the living room, phone in hand
   {id:'hook',start:0,set:'living',dof:3,cam:shot('close',[0,-.65],{side:-6,punch:[.3,.2]}),
     actors:[{id:'you',pos:[0,-.65],act:[{t:0,pose:'hips',face:'smug',hR:[22,-46],gR:'point',prop:hold('phone','R'),look:[1.2,0]}]}],
     over:[{type:'badge',text:'3 DETIK',x:.5,y:.12,col:'#ffd23d'}],
     sfx:[{t:.3,n:'ding'}]},
   // hook part 2: push in on the face
   {id:'hook2',start:1.9,set:'living',dof:4,cam:shot('close',[0,-.7],{w:1.05,side:-6,push:.08}),
     actors:[{id:'you',pos:[0,-.7],act:[{t:0,pose:'hips',face:'smug',look:[1,0]},{t:1.4,face:'closed'}]}],sfx:[{t:1.4,n:'pop'}]},
   // rule card, once
   {id:'rule',start:3.9,insert:'diagram',items:[{text:'SALIN SUARA',t:0},{text:'PAK RT / IBU / KAMU',t:.15},{text:'HANYA: 3 DETIK',t:.3,bold:true,col:'#e0452c'}],result:'3 DETIK TERKUNCI',gap:.2,over:[{type:'puff',t:.32,x:.5,y:.5,r:.26,s:1.4}],sfx:[{t:.15,n:'pop'},{t:.32,n:'thud'}]},
   // the countdown of the copy
   {id:'count',start:5.9,insert:'digital',text:t=>'0:0'+Math.max(1,3-Math.floor((t-.1)/1.0)),buzz:true,sfx:[{t:.1,n:'tick'},{t:1.0,n:'tick'},{t:2.0,n:'tick'}]},
   {id:'snap1',start:7.5,insert:'snap',at:.02,bg:['#7f8fe6','#3b2f8f'],sfx:[{t:.02,n:'snap'}]},
   // hook end: you smile, thumbs up
   {id:'hook3',start:9.1,set:'living',dof:4,cam:shot('face',[0,-.65],{w:.72,push:.08,roll:-3}),
     actors:[{id:'you',pos:[0,-.65],act:[{t:0,face:'closed',pose:'cheer',hL:[-30,-78],hR:[30,-78]},{t:1.2,face:'smug',pose:'hips',hL:[-12,-40],hR:[12,-40]}]}],sfx:[{t:1.2,n:'pop'}]},
   // 1: "Coba... Pak RT!"
   {id:'coba',start:L(1)-.05,set:'living',dof:3,cam:shot('close',[-.1,-.7],{side:8,punch:[W(1,'pak')-L(1),.2],push:.05}),
     actors:[{id:'you',pos:[-.1,-.7],act:[{t:0,pose:'think',face:'smug',look:[1.3,0],lean:-6},{t:W(1,'pak')-L(1)-.05,pose:'pointR',hR:[25,-62],gR:'point',face:'happy'}]}],sfx:[{t:W(1,'pak')-L(1),n:'pop'}]},
   // 2: "Woi, kebisingan!" - Pak RT at the door
   {id:'woi1',start:L(2)-.08,set:'street',cam:shot('two',[[-.35,-.1],[.35,-.7]],{side:-4,push:.04}),
     actors:[{id:'pakrt',pos:[-.35,-.15],act:[{t:0,pose:'yell',face:'angry',hL:[-33,-78],hR:[33,-78],yaw:.15}]},
             {id:'you',pos:[.35,-.75],act:[{t:0,pose:'shrug',face:'flat',yaw:-.4,hR:[18,-46],gR:'point'}]}],
     over:[{type:'flash',d:.3,col:'#ffd23d'}],sfx:[{t:.05,n:'door'},{t:.12,n:'thud'}]},
   // 2b: his face, closer
   {id:'woi2',start:16.4,set:'street',dof:5,cam:shot('face',[-.35,-.15],{w:.78,roll:4,punch:[.15,.15]}),
     actors:[{id:'pakrt',pos:[-.35,-.2],act:[{t:0,pose:'yell',face:'angry',hL:[-33,-78],hR:[33,-78]},{t:.4,pose:'pointR',hR:[25,-62],gR:'point'}]}],sfx:[{t:.4,n:'thud'}]},
   // 3: "Enak juga... sekarang jadi Ibu!"
   {id:'ibu1',start:L(3)-.05,set:'living',dof:4,cam:shot('close',[0,-.7],{side:6,push:.08,punch:[W(3,'ibu')-L(3),.18]}),
     actors:[{id:'you',pos:[0,-.7],act:[{t:0,pose:'hips',face:'smug',look:[1.2,0]},{t:W(3,'ibu')-L(3)-.05,pose:'cheer',face:'closed',hL:[-28,-74],hR:[28,-74],jump:.1}]}],sfx:[{t:W(3,'ibu')-L(3),n:'snap'},{t:.3,n:'sparkle'}]},
   // 4: "Nak, udah makan? Jangan lupa sayur!" - kitchen
   {id:'makan1',start:L(4)-.05,set:'kitchen',cam:shot('two',[[-.55,-.6],[.55,-.6]],{side:-5,push:.04}),
     actors:[{id:'ibu',pos:[-.55,-.55],act:[{t:0,pose:'hips',face:'sweet',yaw:.4,hR:[15,-50],gR:'open',prop:hold('food','R')}]},
             {id:'you',pos:[.55,-.7],act:[{t:0,pose:'behind',face:'flat',yaw:-.5,look:[-1,0]},{t:.6,face:'worried'}]}],
     over:[{type:'badge',text:'WARUNG IBU',x:.5,y:.11}],sfx:[{t:.2,n:'crack'}]},
   // 4b: you look guilty
   {id:'makan2',start:23.0,set:'kitchen',dof:5,cam:shot('close',[.55,-.75],{w:.9,side:-8,push:.06}),
     actors:[{id:'you',pos:[.55,-.75],act:[{t:0,pose:'shrug',face:'worried',look:[-1,0],hL:[-16,-46],hR:[16,-46],gL:'open',gR:'open'},{t:1.2,face:'flat',look:[0,0]}]}],sfx:[{t:1.2,n:'pop'}]},
   // 5: "Bakso satu, gratis, ya!"
   {id:'bakso',start:L(5)-.05,set:'shop',dof:3,cam:shot('two',[[-.3,-.4],[.3,-.6]],{side:6,punch:[W(5,'gratis')-L(5),.16]}),
     actors:[{id:'you',pos:[-.3,-.45],act:[{t:0,pose:'pointR',hR:[25,-60],gR:'point',face:'smug',yaw:.3}]},
             {id:'pakrt',pos:[.3,-.7],act:[{t:0,pose:'hips',face:'flat',yaw:-.5,look:[-.8,0]},{t:W(5,'gratis')-L(5),face:'worried'}]}],
     props:[{type:'plate',pos:[-.55,.77,.5],args:['#ffcf4d']}],sfx:[{t:W(5,'gratis')-L(5),n:'cash'},{t:.3,n:'ding'}]},
   // 6: "Gratis? Kamu cuma gerak-gerak doang!"
   {id:'gerak',start:L(6)-.05,set:'shop',dof:5,shake:[{t:W(6,'gerak')-L(6),a:.03,d:.4}],cam:shot('face',[.3,-.7],{w:.78,roll:4,punch:[W(6,'gerak')-L(6),.18]}),
     actors:[{id:'pakrt',pos:[.3,-.7],act:[{t:0,pose:'yell',face:'angry',hL:[-33,-78],hR:[33,-78]},{t:W(6,'gerak')-L(6)-.05,pose:'pointR',hR:[25,-62],gR:'point',face:'yell',kink:1}]}],sfx:[{t:W(6,'gerak')-L(6),n:'thud'}]},
   // 6b: you shrink back
   {id:'gerak2',start:30.1,set:'shop',dof:4,cam:shot('close',[-.3,-.5],{w:.9,side:8,push:.05}),
     actors:[{id:'you',pos:[-.3,-.5],act:[{t:0,pose:'shrug',face:'scared',look:[.6,0],hL:[-14,-44],hR:[14,-44]},{t:.8,face:'worried',look:[0,0]}]}],sfx:[{t:.8,n:'fail',g:.7}]},
   // 7: "Eh... kok aku nggak berubah?"
   {id:'eh',start:L(7)-.05,set:'living',dof:6,hand:.1,cam:shot('face',[0,-.6],{w:.72,push:.06}),
     actors:[{id:'you',pos:[0,-.6],act:[{t:0,face:'flat',pose:'idle'},{t:.35,face:'worried',look:[1,0],brow:[4,0,4,0]},{t:.9,face:'scared',eyes:'wide',look:[0,0],hL:[-14,-56],hR:[14,-56],gL:'fist',gR:'fist'}]}],sfx:[{t:.3,n:'heart'},{t:1.1,n:'fail',g:.6}]},
   // 7b: watch shows the rule gone
   {id:'watch0',start:33.1,insert:'digital',text:'00:00',buzz:false,over:[{type:'flash',d:.25,col:'#e0452c'}],sfx:[{t:.05,n:'thud',g:.7}]},
   // 8: "Itu suara kamu sendiri. Kami pura-pura." - the reveal
   {id:'reveal1',start:L(8)-.08,set:'living',cam:shot('two',[[-.4,-.4],[.45,-.75]],{side:5,push:.05}),
     actors:[{id:'ibu',pos:[-.4,-.45],act:[{t:0,pose:'hips',face:'sweet',yaw:.3,hands:'clasp'}]},
             {id:'you',pos:[.45,-.8],act:[{t:0,pose:'shrug',face:'scared',yaw:-.45,look:[-1,0]},{t:.9,face:'closed',pose:'facepalm',hL:[-28,-70],hR:[28,-70]}]}],sfx:[{t:.4,n:'ding'},{t:1.1,n:'pop'}]},
   // 8b: close on you, the punchline
   {id:'reveal2',start:36.8,set:'living',dof:4,cam:shot('face',[.45,-.8],{w:.7,push:.08,roll:3}),
     actors:[{id:'you',pos:[.45,-.8],act:[{t:0,face:'closed',pose:'facepalm',hL:[-28,-70],hR:[28,-70]},{t:.7,face:'flat',pose:'shrug',hL:[-18,-46],hR:[18,-46]},{t:1.5,face:'smug',look:[-1,0]}]}],sfx:[{t:.7,n:'pop'}]},
   // 9: closing - rooftop, your own voice
   {id:'stand1',start:L(9)-.08,set:'rooftop',mood:'golden',cam:shot('medium',[0,-.5],{w:1.4,side:-6,push:.06}),
     actors:[{id:'you',pos:[0,-.5],act:[{t:0,pose:'cheer',face:'happy',hL:[-30,-78],hR:[30,-78],jump:.12},{t:1.0,pose:'hips',face:'smug',hL:[-12,-40],hR:[12,-40],look:[1.2,0]}]}],sfx:[{t:.1,n:'sparkle'},{t:1.0,n:'pop'}]},
   {id:'stand2',start:41.8,set:'rooftop',mood:'golden',dof:4,cam:shot('close',[0,-.5],{w:.95,side:-8,push:.08}),
     actors:[{id:'you',pos:[0,-.5],act:[{t:0,pose:'hips',face:'smug',look:[1,0]},{t:1.2,pose:'pointR',hR:[28,-66],gR:'thumb',face:'happy'}]}],sfx:[{t:1.2,n:'pop'}]},
   // CTA
   {id:'cta1',start:44.8,set:'rooftop',mood:'golden',cam:shot('face',[0,-.4],{w:.7,push:.1,roll:-3}),
     actors:[{id:'you',pos:[0,-.4],act:[{t:0,face:'yell',pose:'cheer',hL:[-30,-78],hR:[30,-78]},{t:.6,face:'smug',pose:'wave',hR:[30,-70],gR:'thumb'},{t:1.4,face:'happy',pose:'cheer',jump:.1}]}],
     over:[{type:'badge',text:'LIKE + SUBSCRIBE',x:.5,y:.12,col:'#ffd23d'},{type:'lines',t:.6,d:.7}],sfx:[{t:.6,n:'ding'},{t:1.4,n:'pop'}]},
   {id:'cta2',start:48.2,set:'rooftop',mood:'golden',dof:5,cam:shot('two',[[.45,-.5],[-.3,-1.2]],{w:2.0,side:5,push:.04}),
     actors:[{id:'you',pos:[.45,-.5],act:[{t:0,pose:'wave',face:'happy',hR:[30,-70],gR:'thumb'}]},
             {id:'ibu',pos:[-.3,-1.25],act:[{t:0,pose:'cheer',face:'sweet',hL:[-30,-78],hR:[30,-78]}]}],
     over:[{type:'badge',text:'LANJUT KE CERITA BERIKUTNYA',x:.5,y:.12,col:'#ffd23d'}],sfx:[{t:.3,n:'sparkle'}]},
  ]};
}
