#!/usr/bin/env python3
"""Assemble the narration track and lock the scene timeline.

Narration is recorded per scene (vo/S1..S8.mp3) so every scene gets its own
dramatic pause. Raw takes run 176.3 s, which with gaps overflows the hard 179 s
cap, so the whole track is played at 1.10x with atempo: pitch and words are
untouched, only the pace tightens (~163 s).

writes vo.wav (48k mono) + work/scenes.json
"""
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SR, ATEMPO = 48000, 1.10
LEAD, GAP, TAIL, FPS = 0.35, 0.30, 0.60, 30
N = 8


def dur(p):
    """duration in seconds without ffprobe (only ffmpeg is installed here)"""
    out = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(p)], capture_output=True, text=True).stderr
    h, m, sec = out.split("Duration: ")[1].split(",")[0].strip().split(":")
    return int(h) * 3600 + int(m) * 60 + float(sec)


clips = []
for i in range(1, N + 1):
    src, dst = ROOT / f"vo/S{i}.mp3", ROOT / f"vo/S{i}_a.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src),
                    "-af", f"atempo={ATEMPO}", "-ar", str(SR), "-ac", "1", str(dst)], check=True)
    clips.append((i, dst, dur(dst)))

scenes, t = [], LEAD
for i, p, d in clips:
    scenes.append({"shot": f"S{i}", "start": round(t, 3), "dur": round(d, 3), "end": round(t + d, 3),
                   "frames": [round(t * FPS), round((t + d) * FPS) - 1]})
    t += d + GAP
total = t - GAP + TAIL

# one continuous track: pad -> clip -> gap -> clip ... -> tail
parts, filt = [], []
cur = LEAD
filt.append(f"aevalsrc=0:d={LEAD}:s={SR}[a0]")
parts.append("[a0]")
for idx, (i, p, d) in enumerate(clips, start=1):
    parts.append(f"[{idx}:a]")
parts.append(f"aevalsrc=0:d={TAIL}:s={SR}[atail]")
inputs = ["-i", str(ROOT / "vo/S1_a.wav")]
args = []
for i in range(1, N + 1):
    args += ["-i", str(ROOT / f"vo/S{i}_a.wav")]
args += ["-f", "lavfi", "-i", f"aevalsrc=0:d={LEAD}:s={SR}", "-f", "lavfi", "-i", f"aevalsrc=0:d={TAIL}:s={SR}"]

# simpler and exact: concatenate via python (no filter graph surprises)
import numpy as np
def load(p):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                         capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32)

chunks = [np.zeros(int(LEAD * SR), np.float32)]
for i, p, d in clips:
    chunks.append(load(p))
    chunks.append(np.zeros(int(GAP * SR), np.float32))
chunks[-1] = np.zeros(int(TAIL * SR), np.float32)
buf = np.concatenate(chunks)
Path(ROOT / "vo.raw").write_bytes(buf.tobytes())
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", str(ROOT / "vo.raw"),
                "-c:a", "pcm_s16le", str(ROOT / "vo.wav")], check=True)
(ROOT / "vo.raw").unlink()

timeline = {"fps": FPS, "atempo": ATEMPO, "total": round(total, 3), "frames": int(round(total * FPS)),
            "scenes": scenes}
(ROOT / "work/scenes.json").write_text(json.dumps(timeline, indent=1))
print(f"vo.wav = {len(buf) / SR:.2f}s   frames = {int(round(total * FPS))}")
for s in scenes:
    print(f"  {s['shot']}  {s['start']:7.2f}-{s['end']:7.2f}s  f {s['frames'][0]:5d}-{s['frames'][1]:5d}")
