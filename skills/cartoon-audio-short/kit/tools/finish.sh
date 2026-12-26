#!/usr/bin/env bash
# Encode frames + mix -> mp4, then QA.   bash finish.sh "Title Of Short"
set -e; T="${1:-short}"; F="out/${T// /-}.mp4"
# two-pass loudnorm: single pass undershoots (measured -16 LUFS instead of -14)
LN="loudnorm=I=-14:TP=-1.5:LRA=7"
MJ=$(ffmpeg -hide_banner -nostats -i mix_raw.wav -af "$LN:print_format=json" -f null - 2>&1 | sed -n '/{/,/}/p')
g(){ echo "$MJ" | python3 -c "import sys,json;print(json.load(sys.stdin)['$1'])"; }
ffmpeg -v error -y -i mix_raw.wav -af "$LN:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true" -ar 48000 -ac 2 mix.wav
# linear trim onto -14 LUFS: loudnorm's linear mode leaves headroom when its own
# peak measurement is conservative, so top it up (never above TP -1.0 dBFS)
TRIM=$(ffmpeg -hide_banner -nostats -i mix.wav -af ebur128=peak=true -f null - 2>&1 | python3 -c "
import re,sys
t=sys.stdin.read()
i=float(re.findall(r'I:\\s*(-?[0-9.]+) LUFS',t)[-1]); p=float(re.findall(r'Peak:\\s*(-?[0-9.]+) dBFS',t)[-1])
print('%.2f' % min(-14.0 - i, -1.0 - p))")
[ "$TRIM" = "0.00" ] || ffmpeg -v error -y -i mix.wav -af "volume=${TRIM}dB" -ar 48000 -ac 2 mix_trim.wav && [ "$TRIM" = "0.00" ] || mv mix_trim.wav mix.wav
ffmpeg -v error -y -framerate 30 -i frames/f%04d.jpg -i mix.wav -map 0:v:0 -map 1:a:0 -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "$F"
ffprobe -v error -show_entries format=duration -show_entries stream=width,height,r_frame_rate -of compact "$F"
echo "--- QA (empty = no black/frozen spans)"; ffmpeg -i "$F" -vf "freezedetect=n=0.0005:d=0.4,blackdetect=d=0.05" -an -f null - 2>&1 | grep -E "freeze_start|black_start" || true
ffmpeg -i "$F" -af ebur128 -f null - 2>&1 | grep -E "^\s+I:" | tail -1
ffmpeg -v error -y -i "$F" -vf "fps=2,scale=180:-1,tile=10x4" -frames:v 1 out/qa_sheet.jpg; echo "$F"
