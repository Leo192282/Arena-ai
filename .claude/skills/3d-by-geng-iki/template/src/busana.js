// Pilih baju otomatis sesuai adegan. Wajah, rambut, dan kulit karakter tidak diubah.
const BAJU=['sabuk','nama','lambang','baju','kerah','kerahLipat','lis','garis','lengan','celana','rok','rokPanjang','kardigan','panjang','motif','celemek','tulisan','sepatu','dasi','saku'];
export const HARI=['minggu','senin','selasa','rabu','kamis','jumat','sabtu'];
const KATA=[['olahraga',/olahraga|senam|lari pagi|main bola|lapangan/],['ibadah',/ngaji|masjid|mushola|sholat|salat|tarawih|lebaran/],['tidur',/tidur|bangun pagi|kasur|kamar malam|begadang/],['pesta',/pesta|kondangan|nikah|ulang tahun|acara resmi/],['sekolah',/sekolah|kelas|upacara|ujian|guru|murid|siswa|perpustakaan|kantin/],['rumah',/rumah|teras|dapur|ruang tamu|santai|main|jalan|warung|taman|pasar/]];
// "menulis di sekolah" -> 'sekolah'. Mengembalikan null kalau tidak dikenali (tanyakan ke pengguna).
export function adeganDari(teks){const t=String(teks).toLowerCase();const k=KATA.find(([,r])=>r.test(t));return k?k[0]:null;}
const seragam=(cewek,jenjang,hari)=>{const hitam='#23232a';
 const bawah=(w)=>cewek?{rok:w,celana:w,rokPanjang:true}:{celana:w};
 if(hari==='jumat')return{baju:'#c3a06a',kerah:'#8f6f42',kerahLipat:'#d6b782',dasi:'#c8382f',saku:'#6b4a26',...bawah('#6a4a2c'),sepatu:hitam};
 if(hari==='rabu'||hari==='kamis')return{baju:'#2f6f8f',motif:true,kerah:'#1f4f68',kerahLipat:'#1f4f68',...bawah(jenjang==='sd'?'#b8302c':jenjang==='smp'?'#27457c':'#8c9098'),sepatu:hitam};
 if(hari==='sabtu')return olahraga();
 const w={sd:'#b8302c',smp:'#27457c',sma:'#8c9098'}[jenjang];
 return{baju:'#f6f5f0',kerah:'#d9d8d2',kerahLipat:'#ffffff',sabuk:true,lambang:true,saku:'#d9d8d2',...bawah(w),sepatu:hitam};};
const olahraga=()=>({baju:'#2a9d8f',kerah:'#1d6f66',kerahLipat:'#f4f4ee',lis:'#f4f4ee',garis:'#f4f4ee',celana:'#22304f',sepatu:'#f1efe9'});
export function busana(tokohAsli,adegan,{hari='senin',jenjang='sma'}={}){
 const o={...tokohAsli};for(const k of BAJU)delete o[k];const c=!!o.cewek,warna=tokohAsli.baju;
 const peran=tokohAsli.peran||'murid';let b;
 if(adegan==='sekolah'){
  if(peran==='guru')b={baju:'#7a4e2d',motif:true,panjang:true,kerah:'#56351d',kerahLipat:'#d9b98a',celana:'#2f2f36',...(c?{rok:'#2f2f36',rokPanjang:true}:{}),sepatu:'#2a1d14'};
  else if(peran==='penjual')b={baju:'#8a4fb0',kerah:'#6c3890',kerahLipat:'#f6e6cf',celemek:'#f4c542',tulisan:'KANTIN',motif:true,panjang:true,rok:'#5b3a86',celana:'#5b3a86',rokPanjang:true,sepatu:'#6b4430'};
  else{b=seragam(c,jenjang,hari);if(o.gaya==='hijab'){o.hijab=hari==='jumat'?'#6a4a2c':hari==='sabtu'?'#22304f':'#f6f5f0';o.ciput='#ffffff';}}}
 else if(adegan==='olahraga')b=olahraga();
 else if(adegan==='tidur')b={baju:c?'#e9a8c8':'#7fa8d8',motif:true,panjang:true,kerah:c?'#c47ba0':'#5a7fb0',kerahLipat:'#fdfbf6',celana:c?'#c47ba0':'#5a7fb0',sepatu:'#efe7da'};
 else if(adegan==='ibadah'){b={baju:c?'#f1ece2':'#f7f6f0',kerah:'#d8d2c4',kerahLipat:'#ffffff',panjang:true,celana:'#3a4150',sepatu:'#6b4a34'};
  if(c){Object.assign(b,{rok:'#d8d2c4',celana:'#d8d2c4',rokPanjang:true});Object.assign(o,{gaya:'hijab',hijab:o.hijab||'#e8e1d3',ciput:'#f7f3ea'});}else o.gaya='peci';}
 else if(adegan==='pesta')b={baju:c?'#a8395a':'#3b4f7a',motif:true,panjang:true,kerah:'#2c2740',kerahLipat:'#e8cf8a',celana:'#2a2a33',...(c?{rok:'#5a2338',celana:'#5a2338',rokPanjang:true}:{}),sepatu:'#2a1d14'};
 else b={baju:warna,kerah:tokohAsli.kerah,kerahLipat:'#f7efe2',celana:c?'#34487c':'#4b4f5c',sepatu:'#f1efe9'};
 if(b.sabuk)b.nama=(tokohAsli.nama||'').split(' ')[0];
 return{...o,...b};}
