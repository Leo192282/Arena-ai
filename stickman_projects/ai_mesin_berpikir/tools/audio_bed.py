#!/usr/bin/env python3
"""Musik latar + SFX sintetis untuk ai_mesin_berpikir (tanpa aset berhak cipta).

  python tools/audio_bed.py [--out audio/mix.wav]

Semua suara dibuat dari numpy. Waktu kejadian diambil dari words.json/timeline.json.
Narasi tetap dominan: bed ≈ -24 dB relatif, SFX ≈ -18 dB.
"""
from __future__ import annotations

import argparse
import json
import subprocess
import wave
from pathlib import Path

import numpy as np

SR = 48000
P = Path(__file__).resolve().parent.parent


def read_audio(path: Path) -> np.ndarray:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def lowpass_fft(x, cutoff):
    n = len(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    X = np.fft.rfft(x)
    X *= 1.0 / (1.0 + (f / cutoff) ** 3)
    return np.fft.irfft(X, n).astype(np.float32)


def fade(x, a=0.02, d=0.05):
    n = len(x)
    na, nd = int(a * SR), int(d * SR)
    if na:
        x[:na] *= np.linspace(0, 1, na) ** 1.4
    if nd:
        x[-nd:] *= np.linspace(1, 0, nd) ** 1.3
    return x


def bell(freq, dur=1.8, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = (np.sin(2 * np.pi * freq * t) * np.exp(-t * 2.4)
         + 0.45 * np.sin(2 * np.pi * freq * 2.01 * t) * np.exp(-t * 4.0)
         + 0.2 * np.sin(2 * np.pi * freq * 3.02 * t) * np.exp(-t * 6.0))
    return (s * gain).astype(np.float32)


def whoosh(dur=0.7, seed=0, gain=1.0):
    n = int(dur * SR)
    rng = np.random.default_rng(seed)
    t = np.arange(n) / SR
    nz = rng.normal(0, 1, n).astype(np.float32)
    body = lowpass_fft(nz, 1400) * np.sin(np.pi * t / dur) ** 2
    body /= (np.max(np.abs(body)) + 1e-9)
    return (body * gain).astype(np.float32)


def tick(seed=0, gain=1.0):
    n = int(0.045 * SR)
    rng = np.random.default_rng(seed)
    t = np.arange(n) / SR
    s = rng.normal(0, 1, n) * np.exp(-t * 90)
    return (s / (np.max(np.abs(s)) + 1e-9) * 0.5 * gain).astype(np.float32)


def music_bed(dur: float) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n, dtype=np.float32)
    # progresi hangat: Dm9 – Bb∆ – F – C(add9) – Gm7 – A7 – Dm
    chords = [
        (146.83, [146.83, 220.00, 261.63, 329.63]),
        (116.54, [116.54, 174.61, 233.08, 293.66]),
        (174.61, [174.61, 261.63, 349.23, 440.00]),
        (130.81, [130.81, 196.00, 293.66, 392.00]),
        (98.00, [98.00, 146.83, 196.00, 233.08]),
        (110.00, [110.00, 164.81, 220.00, 277.18]),
        (146.83, [146.83, 220.00, 261.63, 349.23]),
    ]
    span = 7.0
    i = 0
    pos = 0.0
    while pos < dur:
        root, notes = chords[i % len(chords)]
        ln = span if (pos + span) <= dur else (dur - pos)
        m = int(ln * SR)
        tt = np.arange(m) / SR
        seg = np.zeros(m, dtype=np.float32)
        for k, f in enumerate(notes):
            for det in (-0.15, 0.15):
                seg += 0.16 / (k + 1) * np.sin(2 * np.pi * (f + det) * tt + k)
        # bass lembut
        seg += 0.20 * np.sin(2 * np.pi * root / 2 * tt)
        # tremolo pelan + envelope per chord
        seg *= (0.8 + 0.2 * np.sin(2 * np.pi * 0.18 * tt)) * np.sin(np.pi * tt / ln) ** 0.6
        out[int(pos * SR):int(pos * SR) + m] += seg.astype(np.float32)
        pos += span
        i += 1
    # pulse/hat lembut tiap 1.4s
    for k in range(int(dur / 1.4)):
        nn = int(0.09 * SR)
        tk = np.arange(nn) / SR
        s = np.random.default_rng(k).normal(0, 1, nn) * np.exp(-tk * 34)
        s = lowpass_fft(s.astype(np.float32), 5200) * 0.05
        st = int(k * 1.4 * SR)
        out[st:st + nn] += s[:max(0, min(nn, n - st))]
    out = lowpass_fft(out.astype(np.float32), 2600)
    out /= (np.sqrt(np.mean(out ** 2)) + 1e-9)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="audio/mix.wav")
    ap.add_argument("--proj", default=str(P))
    a = ap.parse_args()
    proj = Path(a.proj)
    tl = json.loads((proj / "timeline.json").read_text())
    words = json.loads((proj / "words.json").read_text())
    dur = float(tl["duration"])
    narr = read_audio(proj / "audio/narration.mp3")

    def wt(needle: str) -> float:
        for w in words:
            if w.get("w", "").lower().strip(".,?!").startswith(needle.lower()):
                return float(w["s"])
        return 0.0

    bed = music_bed(dur) * 0.085
    sfx = np.zeros(int(dur * SR) + SR * 3, dtype=np.float32)

    def add(sig, at, gain=1.0):
        st = int(max(0.0, at) * SR)
        en = min(len(sfx), st + len(sig))
        if en > st:
            sfx[st:en] += sig[:en - st] * gain

    # transisi antar adegan
    for k, sc in enumerate(tl["scenes"][1:], start=1):
        add(whoosh(0.75, seed=k, gain=1.0), float(sc["start"]) - 0.28, 0.30)

    # aksen sejarah
    for name, f, g in [("turing", 587.33, 0.30), ("eliza", 659.25, 0.26), ("Deep", 392.00, 0.32),
                       ("AlexNet", 523.25, 0.26), ("AlphaGo", 587.33, 0.28), ("Transformer", 698.46, 0.26),
                       ("ChatGPT", 783.99, 0.28), ("Seratus", 880.00, 0.30), ("sekarang", 659.25, 0.24)]:
        add(bell(f, 2.0, gain=1.0), wt(name), g)
    # tutup: akor lembut
    close = bell(293.66, 3.2, 1.0)
    close[:len(close)] += bell(440.0, 3.2, 0.7)[:len(close)]
    add(close, wt("bukan"), 0.30)

    # mesin tik ELIZA
    for k in range(26):
        add(tick(k, 1.0), wt("ELIZA") + 0.4 + k * 0.19, 0.12)
    # hitungan angka Deep Blue
    for k in range(12):
        add(tick(100 + k, 1.0), wt("ratusan") + k * 0.14, 0.09)
    # sparkle NEX menyala penuh
    for k in range(14):
        add(bell(1046.5 + k * 60, 0.7, 1.0), wt("belajar") - 0.8 + k * 0.09, 0.10)

    n = int(dur * SR)
    mix = np.zeros(n, dtype=np.float32)
    mix[:min(n, len(narr))] += narr[:n]
    mix += bed[:n] * 1.0
    mix += sfx[:n] * 0.55
    # kompresor lembut + batas
    peak = np.max(np.abs(mix)) + 1e-9
    mix = np.tanh(mix / peak * 1.15) / np.tanh(1.15)
    mix *= 0.92
    out = proj / a.out
    out.parent.mkdir(parents=True, exist_ok=True)
    stereo = np.stack([mix, mix], axis=1)
    with wave.open(str(out), "wb") as f:
        f.setnchannels(2)
        f.setsampwidth(2)
        f.setframerate(SR)
        f.writeframes((np.clip(stereo, -1, 1) * 32767).astype("<i2").tobytes())
    print(f"OK {out}  {dur:.2f}s")


if __name__ == "__main__":
    main()
