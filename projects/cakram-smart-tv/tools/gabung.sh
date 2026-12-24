#!/usr/bin/env bash
# gabung.sh <folder_frame> <keluaran.mp4> [crf]  -> frame + audio/out/campur.wav jadi MP4 siap unggah (-14 LUFS, puncak -1 dBTP)
set -euo pipefail
F=$1; OUT=$2; CRF=${3:-20}; cd "$(dirname "$0")/.."; A=audio/out/campur.wav
I=$(ffmpeg -hide_banner -nostats -i "$A" -af ebur128 -f null - 2>&1 | awk '/I:/{v=$2} END{print v}'); G=$(awk "BEGIN{print -14-($I)}"); echo "kenyaringan awal $I LUFS, gain $G dB"
ffmpeg -hide_banner -loglevel error -y -i "$A" -af "volume=${G}dB,aresample=192000,alimiter=limit=0.84:level=disabled:attack=3:release=60,aresample=48000" -c:a pcm_s16le audio/out/final.wav
ffmpeg -hide_banner -loglevel error -y -framerate 30 -i "$F/f%05d.jpg" -i audio/out/final.wav -map 0:v -map 1:a -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf "$CRF" -profile:v high -g 60 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart "$OUT"
(ffmpeg -hide_banner -i "$OUT" 2>&1 || true) | grep -E 'Duration|Stream'; ls -l "$OUT"
