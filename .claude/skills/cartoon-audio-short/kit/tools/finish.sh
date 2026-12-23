#!/usr/bin/env bash
# Encode frames + mix_raw.wav (from mix.py) -> mp4, then QA.   bash finish.sh "Title Of Short"
# Sound: ONE linear gain to about -14 LUFS, then a -1 dBFS peak limiter. Don't use loudnorm or a compressor here:
# they ride the volume and break the voice/music ratio that mix.py locked.
set -euo pipefail; export LC_ALL=C
T="${1:-short}"; F="out/${T//[ \/]/-}.mp4"; mkdir -p out
die() { echo "finish.sh: $*" >&2; exit 1; }
dur() { ffprobe -v error -show_entries format=duration -of csv=p=0 "$1"; }
lufs() { ffmpeg -hide_banner -nostats -i "$1" -vn -af "aformat=channel_layouts=stereo,ebur128" -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}'; }

[ -f mix_raw.wav ] || die "mix_raw.wav is missing. Run: python3 mix.py voice.mp3 music.wav sfx.wav"
# every frame must be there: ffmpeg stops at the first gap, which would silently cut the video short
WANT=$(dur mix_raw.wav | awk '{print int($1 * 30 + 0.5)}'); HAVE=0
while [ -f "$(printf 'frames/f%04d.jpg' "$HAVE")" ]; do HAVE=$((HAVE + 1)); done
[ "$HAVE" -ge $((WANT - 2)) ] || die "frames/ has $HAVE of $WANT frames in a row. Run: RESUME=1 node render.mjs frames \"0-$((WANT - 1))\""

I=$(lufs mix_raw.wav); G=$(awk -v i="$I" 'BEGIN{printf "%.2f", -14 - i}')
ffmpeg -v error -y -i mix_raw.wav -af "aformat=channel_layouts=stereo,volume=${G}dB,alimiter=limit=0.891:level=false" -ar 48000 mix.wav
ffmpeg -v error -y -framerate 30 -i frames/f%04d.jpg -i mix.wav -map 0:v:0 -map 1:a:0 -c:v libx264 -preset slow -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "$F"
ffprobe -v error -show_entries format=duration -show_entries stream=width,height,r_frame_rate -of compact "$F"

echo "--- QA: loudness (target about -14 LUFS)"
echo "mix_raw $I LUFS, gain $G dB -> final $(lufs "$F") LUFS"
echo "--- QA: black or frozen spans"
Q=$(ffmpeg -hide_banner -nostats -i "$F" -vf "freezedetect=n=0.0005:d=0.4,blackdetect=d=0.05" -an -f null - 2>&1) || die "the freeze/black check did not run: $(tail -3 <<<"$Q")"
grep -oE "(freeze_start|freeze_duration|black_start).*" <<<"$Q" || echo "none"
ROWS=$(dur "$F" | awk '{print int((int($1 * 2) + 10) / 10)}')   # 2 stills per second, the whole video
ffmpeg -v error -y -i "$F" -vf "fps=2,scale=180:-1,tile=10x$ROWS" -frames:v 1 out/qa_sheet.jpg
echo "out/qa_sheet.jpg"; echo "$F"
