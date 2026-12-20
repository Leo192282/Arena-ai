#!/usr/bin/env python3
"""Audio bed untuk "Lubang Kecil di Jendela Pesawat": hum kabin + pad ambient + SFX sintetis.

  python tools/audio_bed.py .

Menghasilkan audio/mix.wav (narasi + musik + SFX) yang siap di-mux:
  ffmpeg -y -i exports/<video>.mp4 -i audio/mix.wav -map 0:v -map 1:a \
         -c:v copy -c:a aac -b:a 192k -t <durasi> exports/<final>.mp4
"""
from __future__ import annotations

import json
import math
import subprocess
import wave
from pathlib import Path

import numpy as np

SR = 48000
RNG = np.random.default_rng(7)


def read_audio(path: Path) -> np.ndarray:
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def lowpass(x: np.ndarray, cutoff: float) -> np.ndarray:
    n = len(x)
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    spec *= 1 / (1 + (f / cutoff) ** 2)
    return np.fft.irfft(spec, n).astype(np.float32)


def fade(x: np.ndarray, a: float = 0.02, d: float = 0.05) -> np.ndarray:
    n = len(x)
    na, nd = int(a * SR), int(d * SR)
    e = np.ones(n, dtype=np.float32)
    if na:
        e[:na] = np.linspace(0, 1, na) ** 1.4
    if nd:
        e[n - nd:] *= np.linspace(1, 0, nd) ** 1.2
    return x * e


def hum(dur: float) -> np.ndarray:
    """Dengung mesin pesawat: dua sinus rendah + desis udara."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    base = 47.0
    sig = (0.5 * np.sin(2 * np.pi * base * t)
           + 0.3 * np.sin(2 * np.pi * base * 2 * t + 0.7)
           + 0.16 * np.sin(2 * np.pi * base * 3 * t + 1.9))
    sig *= 1 + 0.07 * np.sin(2 * np.pi * 0.13 * t)
    air = lowpass(RNG.normal(0, 1, n).astype(np.float32), 900) * 0.55
    mix = sig.astype(np.float32) * 0.5 + air
    return fade(mix, 1.2, 1.6)


def pad(dur: float, freqs=(110.0, 164.8, 220.0, 277.2), level=0.16) -> np.ndarray:
    """Pad ambient hangat dengan detune halus."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    out = np.zeros(n, dtype=np.float32)
    for i, f in enumerate(freqs):
        lfo = 1 + 0.12 * np.sin(2 * np.pi * (0.07 + 0.02 * i) * t + i)
        out += (np.sin(2 * np.pi * f * t) * 0.5 + np.sin(2 * np.pi * (f * 1.004) * t) * 0.3 * lfo)
    out /= (len(freqs) * 0.8)
    return fade(out.astype(np.float32) * level, 1.5, 2.0)


def ding(freqs=(880, 1320), dur=1.1, level=0.5) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = np.zeros(n, dtype=np.float32)
    for i, f in enumerate(freqs):
        sig += np.sin(2 * np.pi * f * t) * np.exp(-t * (3.2 + i)) * (0.6 ** i)
    return fade(sig.astype(np.float32) * level, 0.004, 0.12)


def whoosh(dur=0.6, level=0.55, hp=500) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = RNG.normal(0, 1, n).astype(np.float32)
    body = noise - lowpass(noise, hp)
    shape = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.6
    return fade((body * shape).astype(np.float32) * level, 0.01, 0.15)


def boom(dur=1.6, level=0.6) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = np.sin(2 * np.pi * (55 - 18 * t / dur) * t) * np.exp(-t * 1.6)
    return fade(sig.astype(np.float32) * level, 0.005, 0.2)


def airflow(dur=2.4, level=0.4) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = RNG.normal(0, 1, n).astype(np.float32)
    band = lowpass(noise, 2400) - lowpass(noise, 300)
    shape = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.8
    return fade((band * shape).astype(np.float32) * level, 0.15, 0.4)


def shimmer(dur=2.0, level=0.22) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    sig = np.zeros(n, dtype=np.float32)
    for i, f in enumerate((1760, 2093, 2637)):
        sig += np.sin(2 * np.pi * f * t + i) * (0.5 ** i)
    trem = 0.6 + 0.4 * np.sin(2 * np.pi * 6 * t)
    return fade((sig * trem).astype(np.float32) * level, 0.2, 0.6)


def add(dst: np.ndarray, src: np.ndarray, at: float, gain: float = 1.0) -> None:
    i = int(at * SR)
    if i >= len(dst):
        return
    n = min(len(src), len(dst) - i)
    if n > 0:
        dst[i:i + n] += src[:n] * gain


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    words = json.loads((root / "words.json").read_text())
    narration = read_audio(root / "audio" / "narration.mp3")
    dur = len(narration) / SR

    def w(text: str, nth: int = 1) -> float:
        """Waktu absolut titik narasi (diselaraskan manual, lebih akurat daripada 'estimated')."""
        beats = {
            "panel": 20.30, "tekanan": 37.90, "delapan": 39.30, "menghubungkan": 43.30,
            "membuang": 54.70, "membeku": 60.70, "embun": 62.20, "bleed": 71.70,
            "sengaja": 73.20, "kerusakan": 78.90, "jernih": 80.40,
        }
        return beats.get(text, 0.0)

    total = int((dur + 1.6) * SR)
    mix = np.zeros(total, dtype=np.float32)

    # narasi
    add(mix, narration, 0.0, 1.0)

    # dengung kabin sepanjang video
    add(mix, hum(dur + 1.0), 0.0, 0.20)

    # pad: progresi akor sederhana per ~13 detik
    chords = [(110.0, 164.8, 220.0), (98.0, 146.8, 196.0), (87.3, 130.8, 174.6), (110.0, 164.8, 246.9)]
    seg = 13.0
    k = 0
    tt = 0.0
    while tt < dur:
        add(mix, pad(min(seg + 1.5, dur - tt + 1.5), chords[k % len(chords)], 0.13), tt, 0.8)
        tt += seg
        k += 1

    # SFX transisi & momen
    for t in (4.31, 12.58, 16.93, 29.47, 37.47, 41.70, 53.93, 66.30, 73.63):
        add(mix, whoosh(0.55, 0.30), max(0.0, t - 0.28), 0.9)

    add(mix, ding((1046, 1568), 1.2, 0.32), 19.95, 1.0)      # tiga panel muncul
    add(mix, boom(1.8, 0.40), 37.75, 1.0)                 # beda tekanan
    add(mix, airflow(2.6, 0.32), 43.20, 1.0)            # udara lewat lubang
    add(mix, shimmer(2.4, 0.16), 60.40, 1.0)                  # embun membeku
    add(mix, ding((1318, 1975), 1.4, 0.30), 71.60, 1.0)        # terungkap: bleed hole
    add(mix, ding((880, 1318), 1.6, 0.22), 79.00, 1.0)      # penutup

    # normalisasi + batas
    peak = float(np.max(np.abs(mix))) or 1.0
    mix = mix / peak * 0.92
    mix = np.tanh(mix * 1.15).astype(np.float32) * 0.95

    out = root / "audio" / "mix.wav"
    with wave.open(str(out), "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(SR)
        f.writeframes((mix * 32767).astype(np.int16).tobytes())
    print(f"OK → {out}  ({len(mix)/SR:.2f} s, narasi {dur:.2f} s)")


if __name__ == "__main__":
    main()
