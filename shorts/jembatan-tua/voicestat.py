#!/usr/bin/env python3
"""Rough timbre read-out for a voiceover take: pitch + how much low end it has.
usage: python3 voicestat.py file.mp3 [...]"""
import subprocess, sys
import numpy as np

def load(p, sr=16000):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", p, "-ac", "1", "-ar", str(sr),
                          "-f", "f32le", "-"], capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32), sr

for p in sys.argv[1:]:
    x, sr = load(p)
    fr, hop, f0 = 640, 320, []
    for i in range(0, len(x) - fr, hop):
        w = x[i:i + fr]
        if np.sqrt(np.mean(w ** 2)) < 0.02:
            continue
        w = w - w.mean()
        c = np.correlate(w, w, "full")[fr - 1:]
        k = np.argmax(c[int(sr / 320):int(sr / 70)]) + int(sr / 320)
        if c[k] > 0.3 * c[0]:
            f0.append(sr / k)
    spec = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2
    f = np.fft.rfftfreq(len(x), 1 / sr)
    low = spec[(f > 40) & (f < 200)].sum()
    mid = spec[(f > 200) & (f < 1000)].sum()
    high = spec[(f > 1000) & (f < 4000)].sum()
    print("%-28s %5.2fs  F0 %3.0f Hz (%3.0f-%3.0f)  low/mid/high %3.0f/%3.0f/%3.0f%%"
          % (p.split("/")[-1], len(x) / sr, np.median(f0),
             np.percentile(f0, 10), np.percentile(f0, 90),
             100 * low / (low + mid + high), 100 * mid / (low + mid + high),
             100 * high / (low + mid + high)))
