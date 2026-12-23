#!/usr/bin/env python3
"""Gabung VO per adegan (audio/vo/s00..s08.mp3) jadi narration.mp3 dengan jeda antar adegan.

Menghasilkan:
  audio/narration.wav        — master narasi 48 kHz mono
  audio/narration.mp3        — versi mp3 (dipakai pipeline)
  audio/clip_offsets.json    — {sid: {start, end, dur}} waktu absolut tiap adegan

  python tools/vo_assemble.py [--gap 0.30] [--fade 0.03]
"""
from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 48000
P = Path(__file__).resolve().parent.parent
IDS = sorted(f.stem for f in (P / "audio/vo").glob("s*.mp3"))


def pcm_f32(path: Path) -> np.ndarray:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR),
                          "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def main() -> int:
    gap = 0.30
    fade = 0.03
    tempo = 1.0
    args = sys.argv[1:]
    for i, a in enumerate(args):
        if a == "--gap":
            gap = float(args[i + 1])
        if a == "--fade":
            fade = float(args[i + 1])
        if a == "--tempo":
            tempo = float(args[i + 1])

    clips = {sid: pcm_f32(P / f"audio/vo/{sid}.mp3") for sid in IDS}
    nf = int(SR * fade)
    win = np.hanning(2 * nf)
    for sid, x in clips.items():
        x[:nf] *= win[:nf]
        x[-nf:] *= win[nf:]

    sil = np.zeros(int(SR * gap), dtype=np.float32)
    parts, offsets, t = [], {}, 0.0
    for i, sid in enumerate(IDS):
        x = clips[sid]
        if i:
            parts.append(sil)
            t += len(sil) / SR
        dur = len(x) / SR
        offsets[sid] = {"start": round(t, 4), "end": round(t + dur, 4), "dur": round(dur, 4)}
        parts.append(x)
        t += dur

    mix = np.concatenate(parts)
    peak = float(np.max(np.abs(mix))) or 1.0
    mix = mix * (0.94 / peak)
    pcm = (mix * 32767).astype(np.int16).tobytes()
    wav = P / "audio/narration.wav"
    raw = P / "audio/narration_raw.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1",
                    "-i", "pipe:0", "-c:a", "pcm_s16le", str(raw)], input=pcm, check=True)
    # tempo: atempo mempertahankan nada, hanya mengubah kecepatan
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(raw), "-filter:a", f"atempo={tempo:.4f}",
                    "-c:a", "pcm_s16le", str(wav)], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(wav), "-c:a", "libmp3lame",
                    "-b:a", "192k", str(P / "audio/narration.mp3")], check=True)
    if tempo != 1.0:
        for o in offsets.values():
            o["start"] = round(o["start"] / tempo, 4)
            o["end"] = round(o["end"] / tempo, 4)
            o["dur"] = round(o["dur"] / tempo, 4)
    (P / "audio/clip_offsets.json").write_text(json.dumps(offsets, indent=2))
    total = len(mix) / SR / tempo
    print(f"total {total:.3f} s")
    for sid in IDS:
        o = offsets[sid]
        print(f"  {sid}  {o['start']:7.2f} → {o['end']:7.2f}  ({o['dur']:.2f} s)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
