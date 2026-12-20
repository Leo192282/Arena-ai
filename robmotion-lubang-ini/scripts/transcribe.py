"""RobMotion — transkripsi VO per kata (faster-whisper, CPU) → words.json untuk caption & potongan.

Pakai:  python -I scripts/transcribe.py <audio> <keluaran.json> [model=medium] [bahasa=id]
Audio dibaca lewat ffmpeg (tidak butuh PyAV), jadi semua format yang dibaca ffmpeg bisa dipakai.
"""
import json
import subprocess
import sys

import numpy as np
from faster_whisper import WhisperModel

audio, out = sys.argv[1], sys.argv[2]
model_name = sys.argv[3] if len(sys.argv) > 3 else "medium"
lang = sys.argv[4] if len(sys.argv) > 4 else "id"

raw = subprocess.run(["ffmpeg", "-v", "error", "-i", audio, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], capture_output=True, check=True).stdout
pcm = np.frombuffer(raw, dtype=np.float32)
model = WhisperModel(model_name, device="cpu", compute_type="int8")
segs, info = model.transcribe(pcm, language=lang, word_timestamps=True, vad_filter=False, beam_size=5)
words, text = [], []
for s in segs:
    text.append(s.text.strip())
    for w in s.words:
        words.append({"w": w.word.strip(), "s": round(w.start, 3), "e": round(w.end, 3)})
with open(out, "w", encoding="utf-8") as f:
    json.dump({"duration": round(info.duration, 3), "text": " ".join(text), "words": words}, f, ensure_ascii=False, indent=1)
print(" ".join(text))
print(f"{len(words)} kata, durasi {info.duration:.2f} dtk → {out}")
