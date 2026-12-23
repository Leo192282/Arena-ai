#!/bin/bash
# Render penuh 720p → encode → mux audio mix_final → exports/
set -e
source /home/user/.local/share/sa-sandbox/env.sh
cd /home/user/Arena-ai/stickman_projects
SA=/home/user/Arena-ai/.claude/skills/creative-aldi-stickman-animation/scripts/sa.py
P=ai_mesin_berpikir

echo "=== 1/3 render 720p ==="
python3 -u /home/user/Arena-ai/.claude/skills/creative-aldi-stickman-animation/scripts/render.py $P --res 720p

echo "=== 2/3 encode ==="
python3 -u $SA encode $P --res 720p --name ai_mesin_720p

echo "=== 3/3 mux audio ==="
VID=$(ls -t $P/exports/*.mp4 | head -1)
echo "video: $VID"
ffmpeg -y -v error -i "$VID" -i $P/audio/mix_final.wav -map 0:v -map 1:a \
  -c:v copy -c:a aac -b:a 160k -movflags +faststart -shortest \
  $P/exports/AI_MESIN_YANG_BELAJAR_BERPIKIR_720p.mp4
ffprobe -v error -show_entries format=duration -of csv=p=0 $P/exports/AI_MESIN_YANG_BELAJAR_BERPIKIR_720p.mp4
echo "=== SELESAI 720p ==="
