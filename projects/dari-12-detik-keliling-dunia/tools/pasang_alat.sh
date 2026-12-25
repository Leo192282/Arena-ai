#!/usr/bin/env bash
# Pasang alat render ke /tmp/t (hilang kalau sandbox di-reset; jalankan ulang). Tidak butuh root.
set -e; T=${1:-/tmp/t}; mkdir -p $T/n $T/libs $T/bin; cd $T
[ -d venv ] || python3 -m venv venv || python3 -m venv --without-pip venv
[ -x venv/bin/pip ] && venv/bin/pip -q install numpy scipy soundfile pillow imageio-ffmpeg espeakng_loader || python3 -m pip -q install --target venv/lib/python3.11/site-packages numpy scipy soundfile pillow imageio-ffmpeg
ln -sf "$(venv/bin/python3 -c 'import imageio_ffmpeg as i;print(i.get_ffmpeg_exe())')" bin/ffmpeg
cd n; [ -f package.json ] || npm init -y >/dev/null; npm i --silent --ignore-scripts playwright-core@1.49 playwright@1.49 @sparticuz/chromium@131
cat > buka.cjs <<'J'
const fs=require('fs'),z=require('zlib'),p=require('path'),{execSync}=require('child_process');const b=p.join(__dirname,'node_modules/@sparticuz/chromium/bin');
for(const f of fs.readdirSync(b)){const d=z.brotliDecompressSync(fs.readFileSync(p.join(b,f)));if(f.startsWith('chromium')){fs.writeFileSync('/tmp/chromium',d);fs.chmodSync('/tmp/chromium',0o755);}else{const o=`/tmp/_${f}.tar`;fs.writeFileSync(o,d);execSync(`tar xf ${o} -C ${f.startsWith('swiftshader')?'/tmp':process.argv[2]}`);fs.unlinkSync(o);}console.log('buka',f);}
J
node buka.cjs $T/libs; ls $T/libs | head
