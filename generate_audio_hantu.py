#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
generate_audio_hantu.py — BGM + SFX prosedural untuk "HANTU SEKOLAH JAM 12 MALAM" -> build/hantu_audio.wav
90 dtk, 48 kHz stereo, 100% numpy (tanpa sampel).
Peta waktu mengikuti docs AUDIO_GUIDE: 0:00 drone | 0:05 santai | 0:24 langkah | 0:40 tegang + hit 0:46 |
0:54 hening lalu haru-lucu | 1:13 music break | 1:14 record scratch/bruh punchline | 1:27 stinger.
"""
import math
import wave
from pathlib import Path
import numpy as np

SR = 48000
DUR = 90.0
N = int(SR * DUR)
ROOT = Path(__file__).resolve().parent
OUT = ROOT / "build" / "hantu_audio.wav"
rng = np.random.default_rng(20261218)

L = np.zeros(N, dtype=np.float32)
R = np.zeros(N, dtype=np.float32)


def add(buf, t0, sig, gain=1.0, pan=0.0):
    i0 = int(t0 * SR)
    if i0 >= N:
        return
    sig = np.asarray(sig, dtype=np.float32) * gain
    n = min(len(sig), N - i0)
    gl = math.cos((pan + 1) * math.pi / 4)
    gr = math.sin((pan + 1) * math.pi / 4)
    buf[0][i0:i0 + n] += sig[:n] * gl
    buf[1][i0:i0 + n] += sig[:n] * gr


BUF = (L, R)


def env(n, a=0.01, r=0.05):
    e = np.ones(n, dtype=np.float32)
    ka = max(1, int(a * SR)); kr = max(1, int(r * SR))
    ka = min(ka, n); kr = min(kr, n)
    e[:ka] *= np.linspace(0, 1, ka)
    e[-kr:] *= np.linspace(1, 0, kr)
    return e


def tone(f, d, wave="sine", vol=1.0, a=0.01, r=0.05):
    n = int(d * SR)
    t = np.arange(n) / SR
    if wave == "sine":
        x = np.sin(2 * np.pi * f * t)
    elif wave == "saw":
        x = 2 * ((f * t) % 1) - 1
    elif wave == "square":
        x = np.sign(np.sin(2 * np.pi * f * t))
    else:
        x = np.sin(2 * np.pi * f * t)
    return (x * env(n, a, r) * vol).astype(np.float32)


def noise(d, vol=1.0, a=0.005, r=0.05):
    n = int(d * SR)
    return (rng.standard_normal(n) * env(n, a, r) * vol).astype(np.float32)


def lowpass(x, alpha=0.05):
    y = np.zeros_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc += alpha * (x[i] - acc)
        y[i] = acc
    return y


def kick(vol=1.0):
    d = 0.22
    n = int(d * SR)
    t = np.arange(n) / SR
    f = 110 * np.exp(-t * 18) + 42
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 12)
    return (x * vol).astype(np.float32)


def hat(vol=1.0):
    x = noise(0.06, vol, 0.001, 0.04)
    return lowpass(x, 0.5) - lowpass(x, 0.05)


def step_sfx(vol=0.5):
    n = int(0.12 * SR)
    t = np.arange(n) / SR
    x = np.sin(2 * np.pi * (90 * np.exp(-t * 20) + 40) * t) * np.exp(-t * 28)
    x += 0.3 * rng.standard_normal(n) * np.exp(-t * 60)
    return (x * vol).astype(np.float32)


# ---------------------------------------------------------------- 1) DRONE 0-5 dtk + ekor
d = 5.2
n = int(d * SR)
t = np.arange(n) / SR
drone = (np.sin(2 * np.pi * 55 * t) * 0.6 + np.sin(2 * np.pi * 82.5 * t) * 0.35 +
         np.sin(2 * np.pi * 55.5 * t) * 0.4) * env(n, 0.4, 1.2)
add(BUF, 0.0, drone, 0.30)
# detak lampu kedip
for tt in np.arange(0.1, 5.0, 0.13):
    add(BUF, float(tt), tone(1200, 0.03, "square", 0.25), 0.06)

# ---------------------------------------------------------------- 2) MUSIK SANTAI 5-24 dtk (vlog, 100 BPM)
bpm = 100.0
beat = 60.0 / bpm
chords = [(220.0, 277.2, 329.6), (196.0, 246.9, 293.7), (174.6, 220.0, 261.6), (196.0, 246.9, 293.7)]
t0 = 5.0
i = 0
while t0 + beat * 2 < 24.0:
    ch = chords[i % len(chords)]
    for f in ch:
        add(BUF, t0, tone(f, beat * 1.8, "sine", 0.30, 0.02, 0.2), 0.12, pan=-0.2 + 0.2 * (i % 3))
    add(BUF, t0, kick(0.5), 0.22)
    add(BUF, t0 + beat * 0.5, hat(0.3), 0.10, pan=0.3)
    add(BUF, t0 + beat, kick(0.3), 0.14)
    t0 += beat * 2
    i += 1

# ---------------------------------------------------------------- 3) LANGKAH KAKI 24-34.5 dtk (march)
for k in range(0, 63):
    tt = 24.0 + k * 0.32
    add(BUF, tt, step_sfx(0.5), 0.30, pan=-0.3 if k % 2 else 0.3)

# ---------------------------------------------------------------- 4) TEGANG 34-54 dtk
d = 20.0
n = int(d * SR)
t = np.arange(n) / SR
tens = (np.sin(2 * np.pi * 65 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.25 * t)) *
        np.sin(2 * np.pi * 0.12 * t)) * env(n, 0.6, 1.0)
add(BUF, 34.0, tens, 0.22)
# langkah Penjaga pelan 40-51.5 dtk
for k in range(0, 24):
    add(BUF, 40.0 + k * 0.44, step_sfx(0.8), 0.36, pan=0.0)
# hit horor saat Dimas teriak (frame 1380 -> 46.0 dtk)
n = int(1.2 * SR)
t = np.arange(n) / SR
hit = (np.sin(2 * np.pi * 48 * t) * np.exp(-t * 3.2) +
       0.5 * rng.standard_normal(n) * np.exp(-t * 9))
add(BUF, 46.0, hit.astype(np.float32), 0.55)
for k in range(3):
    add(BUF, 47.6 + k * 0.3, tone(180, 0.25, "saw", 0.4, 0.005, 0.1), 0.10)

# ---------------------------------------------------------------- 5) HENING Saat Penjaga bicara 54.3-57 dtk, lalu haru-lucu 57-72
for f in (261.6, 329.6, 392.0, 523.2):
    add(BUF, 57.0, tone(f, 2.4, "sine", 0.28, 0.3, 0.8), 0.10)
t0 = 57.0
i = 0
melody = [(261.6, 0.55), (329.6, 0.55), (392.0, 0.55), (349.2, 0.55),
          (329.6, 0.55), (293.7, 0.55), (261.6, 0.9)]
while t0 < 71.0:
    for f, dd in melody:
        if t0 >= 71.0:
            break
        add(BUF, t0, tone(f, dd * 0.9, "sine", 0.5, 0.03, 0.15), 0.12, pan=0.2 * math.sin(t0))
        t0 += dd
    i += 1
    if i % 2 == 0:
        for f in (130.8, 196.0):
            add(BUF, t0 - 0.4, tone(f, 1.2, "sine", 0.3, 0.05, 0.4), 0.10)

# ---------------------------------------------------------------- 6) BREAK + RECORD SCRATCH + BRUH 1:13-1:16
add(BUF, 73.2, noise(0.35, 0.6, 0.002, 0.05), 0.3)
n = int(0.18 * SR)
t = np.arange(n) / SR
scr = np.sin(2 * np.pi * (2400 * np.exp(-t * 9) + 300) * t) * np.exp(-t * 8)
add(BUF, 73.35, scr.astype(np.float32), 0.35)
add(BUF, 73.6, tone(98, 0.4, "saw", 0.6, 0.01, 0.2), 0.22)   # "bruh" low horn
add(BUF, 73.9, tone(110, 0.3, "saw", 0.4, 0.01, 0.15), 0.18)

# ---------------------------------------------------------------- 7) ENDING 75-90: musik ringan + stinger 1:27
t0 = 75.0
i = 0
while t0 < 86.0:
    ch = chords[i % len(chords)]
    for f in ch:
        add(BUF, t0, tone(f, 1.2, "sine", 0.25, 0.05, 0.4), 0.09)
    t0 += 1.2
    i += 1
# stinger saat mata menyala (frame 2600 -> 86.67)
n = int(2.0 * SR)
t = np.arange(n) / SR
sting = (np.sin(2 * np.pi * 62 * t) * 0.7 + np.sin(2 * np.pi * 124 * t) * 0.4 +
         np.sin(2 * np.pi * 186 * t) * 0.25) * np.exp(-t * 1.2)
sting += 0.4 * rng.standard_normal(n) * np.exp(-t * 5)
add(BUF, 86.6, sting.astype(np.float32), 0.45)
add(BUF, 86.6, tone(880, 0.12, "square", 0.4, 0.001, 0.05), 0.12)

# ---------------------------------------------------------------- master
st = np.stack(BUF, axis=1)
peak = np.abs(st).max()
if peak > 0:
    st = st / peak * 0.82
# fade out 1.5 dtk
fade = int(1.5 * SR)
st[-fade:] *= np.linspace(1, 0, fade)[:, None]
OUT.parent.mkdir(exist_ok=True)
with wave.open(str(OUT), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(st, -1, 1) * 32767).astype(np.int16).tobytes())
print("[audio]", OUT, "%.1f dtk, %.0f KB" % (DUR, OUT.stat().st_size / 1024))
