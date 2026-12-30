import {buatChar} from './char';
const T='#e3a06c',P='#efb586',S='#cc8a5b',K='#b87548';
export const CEWEK=[
 {nama:'VINA',cewek:true,gaya:'cepol2',bentuk:'oval',mata:'besar',skin:P,rambut:'#3a1c14',alis:'#1c0c08',bibir:'#c4565c',pita:'#c4f0e6',kardigan:true,panjang:true,baju:'#ee8fb4',kerah:'#d96593',kerahLipat:'#fbf7f0',celana:'#2c3f74',sepatu:'#f1efe9'},
 {nama:'CINDY',cewek:true,gaya:'bob',bentuk:'bulat',mata:'besar',skin:K,rambut:'#1c0f0a',alis:'#140a06',bibir:'#b04a52',pita:'#8fd4ee',kardigan:true,panjang:true,baju:'#8b62c4',kerah:'#6a43a2',kerahLipat:'#fbf7f0',lengan:'#f4f1ea',celana:'#2c3f74',sepatu:'#f1efe9',tinggi:.96},
 {nama:'NADIA',cewek:true,gaya:'hijab',bentuk:'oval',mata:'almond',skin:T,rambut:'#20130d',alis:'#1c0c08',bibir:'#c4565c',hijab:'#c9a7d8',ciput:'#f4ecf7',bros:'#fff1a8',panjang:true,baju:'#8d6aa8',kerah:'#6f4f8a',rok:'#57456e',rokPanjang:true,sepatu:'#e9dccb',tahi:[.135,.01]},
 {nama:'SARI',cewek:true,gaya:'panjang',bentuk:'hati',mata:'besar',skin:P,rambut:'#2a1710',alis:'#1c0c08',bibir:'#c85560',pita:'#ff9db6',kardigan:true,panjang:true,baju:'#a8ddd0',kerah:'#6fb8a8',kerahLipat:'#fbf7f0',celana:'#34487c',sepatu:'#f1efe9',iris:'#6b3a1c'},
 {nama:'DINDA',cewek:true,gaya:'kuncir',bentuk:'bulat',mata:'bulat',skin:S,rambut:'#1d100a',alis:'#140a06',bibir:'#b84c54',pita:'#ffb534',baju:'#ffcf4a',kerah:'#e0a520',kerahLipat:'#fffdf2',garis:'#fffdf2',rok:'#2f7f79',sepatu:'#e4574c',bintik:true,tinggi:.93},
 {nama:'BU KANTIN',cewek:true,gaya:'tutupkepala',bentuk:'bulat',mata:'almond',skin:S,rambut:'#24130c',alis:'#140a06',bibir:'#a83c48',baju:'#8a4fb0',kerah:'#6c3890',kerahLipat:'#f6e6cf',celemek:'#f4c542',tulisan:'KANTIN',motif:true,panjang:true,rok:'#5b3a86',rokPanjang:true,sepatu:'#6b4430',tahi:[-.1,-.03],gemuk:1.14,kerut:false},
];
export const COWOK=[
 {nama:'RIO',skin:T,baju:'#c9493d',kerah:'#a93328',kerahLipat:'#f7efe2',lis:'#f7efe2',garis:'#f7efe2',celana:'#35568c',sepatu:'#2f9a8e',rambut:'#17100d',alis:'#120906'},
 {nama:'DIMAS',gaya:'belah',bentuk:'oval',mata:'almond',alisGaya:'tebal',skin:P,rambut:'#2b1a10',alis:'#1c0e07',baju:'#3f8f63',kerah:'#2b6b48',kerahLipat:'#eef5ea',celana:'#4b4f5c',sepatu:'#e7e2d6',hidungS:.85},
 {nama:'BIMO',gaya:'cepak',bentuk:'bulat',mata:'sipit',alisGaya:'tipis',skin:K,rambut:'#1c100a',alis:'#1c0e07',baju:'#e8862f',kerah:'#b86218',kerahLipat:'#fff1dd',garis:'#fff1dd',celana:'#3d5a48',sepatu:'#c23f38',gemuk:1.2,hidungS:1.15,tinggi:.95},
 {nama:'FAJAR',gaya:'jambul',bentuk:'kotak',mata:'biasa',skin:S,rambut:'#1a0f0a',alis:'#140a05',kacamata:true,baju:'#eceae4',kerah:'#c9c6bd',kerahLipat:'#ffffff',celana:'#6d7078',sepatu:'#2b2d33',tinggi:1.04},
 {nama:'PAK BUDI',gaya:'peci',bentuk:'kotak',mata:'biasa',alisGaya:'tebal',skin:K,rambut:'#1a0f0a',alis:'#140a05',kumis:'#1b0f0a',panjang:true,baju:'#7a4e2d',kerah:'#56351d',kerahLipat:'#d9b98a',celana:'#2f2f36',sepatu:'#2a1d14',hidungS:1.12,tinggi:1.06,gemuk:1.08},
 {nama:'KAKEK HARJO',gaya:'sepuh',bentuk:'oval',mata:'sipit',alisGaya:'tebal',skin:S,rambut:'#d9d6d0',alis:'#cfccc6',kumis:'#e6e3dd',kacamata:true,kerut:true,panjang:true,baju:'#8a9a7b',kerah:'#66755a',kerahLipat:'#e8e2cf',celana:'#5a4e40',sepatu:'#4a3426',tinggi:.97},
];
export function tokoh(o){const c=buatChar({celana:o.rok?(o.rokPanjang?o.rok:o.skin):undefined,...o,eks:{senyum:o.cewek?1:1.15,kelopak:o.cewek?.06:.12,pipi:o.pipi??(o.cewek?.15:.05)}});
 const w=o.gemuk||1,t=o.tinggi||1;
 if(w>1){c.badan.children.forEach(m=>{if(m.isMesh&&!m.isSkinnedMesh&&m.position.y<.64){m.scale.x*=w;m.scale.z*=w;}});for(const s of[-1,1])c['lengan'+s].position.x*=w;}
 if(o.cewek){c.badan.children.forEach(m=>{if(m.isMesh&&!m.isSkinnedMesh&&m.position.y<.64)m.scale.x*=.93;});}
 c.G.scale.setScalar(t);return c;}
