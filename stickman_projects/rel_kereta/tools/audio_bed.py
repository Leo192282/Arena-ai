#!/usr/bin/env python3
"""Bangun audio lengkap: narasi + musik latar + efek suara (SFX) sintetis.

Semua suara dibuat sendiri dengan numpy (tanpa unduhan), jadi aman di sandbox.
Waktu kejadian diambil dari timeline.json / words.json supaya sinkron.

  python tools/audio_bed.py <project> [--out audio/mix.wav]
"""
from __future__ import annotations

import argparse
import json
import math
import wave
from pathlib import Path

import numpy as np

SR = 48000


# ---------------------------------------------------------------- utilitas
def t_audio(path: Path) -> np.ndarray:
    """Baca audio (mp3/wav) lewat ffmpeg → float32 mono @SR."""
    import subprocess
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def env_ad(n: int, a: float, d: float, sr: int = SR) -> np.ndarray:
    na, nd = int(a * sr), int(d * sr)
    e = np.ones(n, dtype=np.float32)
    if na > 0:
        e[:min(na, n)] = np.linspace(0, 1, min(na, n)) ** 1.5
    if nd > 0 and nd < n:
        e[n - nd:] *= np.linspace(1, 0, nd) ** 1.2
    return e


def lowpass(x: np.ndarray, cutoff: float, sr: int = SR) -> np.ndarray:
    """Lowpass satu kutub (cukup untuk rumble)."""
    a = math.exp(-2 * math.pi * cutoff / sr)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a) * x[i] + a * acc
        y[i] = acc
    return y


def lowpass_fast(x: np.ndarray, cutoff: float, sr: int = SR) -> np.ndarray:
    """Lowpass via FFT (jauh lebih cepat untuk potongan panjang)."""
    n = len(x)
    if n == 0:
        return x
    spec = np.fft.rfft(x)
    freqs = np.fft.rfftfreq(n, 1 / sr)
    gain = 1 / (1 + (freqs / max(cutoff, 1)) ** 2)
    return np.fft.irfft(spec * gain, n).astype(np.float32)


def highpass_fast(x: np.ndarray, cutoff: float, sr: int = SR) -> np.ndarray:
    n = len(x)
    if n == 0:
        return x
    spec = np.fft.rfft(x)
    freqs = np.fft.rfftfreq(n, 1 / sr)
    gain = (freqs / max(cutoff, 1)) ** 2 / (1 + (freqs / max(cutoff, 1)) ** 2)
    return np.fft.irfft(spec * gain, n).astype(np.float32)


def bandpass(x: np.ndarray, lo: float, hi: float) -> np.ndarray:
    return highpass_fast(lowpass_fast(x, hi), lo)


def add(buf: np.ndarray, sig: np.ndarray, at: float, gain: float = 1.0) -> None:
    i = int(at * SR)
    if i >= len(buf) or i + len(sig) <= 0:
        return
    j = min(len(buf), i + len(sig))
    buf[max(0, i):j] += sig[max(0, -i):j - i] * gain


def noise(n: int, seed: int) -> np.ndarray:
    return np.random.default_rng(seed).normal(0, 1, n).astype(np.float32)


# ---------------------------------------------------------------- SFX
def sfx_hammer(seed: int = 1) -> np.ndarray:
    n = int(0.16 * SR)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * 185 * t) * np.exp(-t * 32) * 0.6
    ring = np.sin(2 * np.pi * 1180 * t) * np.exp(-t * 55) * 0.5
    clank = bandpass(noise(n, seed), 900, 4200) * np.exp(-t * 90) * 0.7
    return (body + ring + clank).astype(np.float32)


def sfx_train(dur: float, seed: int = 2, clack_period: float = 0.52) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    rumble = lowpass_fast(noise(n, seed), 220) * 0.9
    rumble += lowpass_fast(noise(n, seed + 1), 90) * 1.2
    # clack-clack tiap sambungan
    clacks = np.zeros(n, dtype=np.float32)
    tt = 0.15
    while tt < dur:
        for off in (0.0, 0.16):
            i = int((tt + off) * SR)
            m = int(0.09 * SR)
            if i + m < n:
                tt2 = np.arange(m) / SR
                clacks[i:i + m] += bandpass(noise(m, int(tt * 1000) + 7), 380, 2400) * np.exp(-tt2 * 60) * 0.55
        tt += clack_period
    env = env_ad(n, 0.7, 1.0)
    return ((rumble * 0.55 + clacks) * env).astype(np.float32)


def sfx_horn(seed: int = 3) -> np.ndarray:
    n = int(1.0 * SR)
    t = np.arange(n) / SR
    vib = 1 + 0.004 * np.sin(2 * np.pi * 5.2 * t)
    x = (np.sin(2 * np.pi * 311 * t * vib) + 0.7 * np.sin(2 * np.pi * 370 * t * vib)
         + 0.3 * np.sin(2 * np.pi * 622 * t * vib))
    x = lowpass_fast(x.astype(np.float32), 1800)
    return (x * env_ad(n, 0.05, 0.35) * 0.35).astype(np.float32)


def sfx_screech(seed: int = 4) -> np.ndarray:
    n = int(1.5 * SR)
    t = np.arange(n) / SR
    f = 2600 + 700 * np.sin(2 * np.pi * 3.5 * t) + 300 * t
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.35
    x += bandpass(noise(n, seed), 2200, 6500) * 0.35
    return (x * np.exp(-t * 1.6)).astype(np.float32)


def sfx_crash(seed: int = 5) -> np.ndarray:
    n = int(1.8 * SR)
    t = np.arange(n) / SR
    thud = np.sin(2 * np.pi * 58 * t) * np.exp(-t * 4) * 0.9
    debris = bandpass(noise(n, seed), 200, 5000) * np.exp(-t * 3.2) * 0.6
    return (thud + debris).astype(np.float32)


def sfx_cricket(seed: int = 6) -> np.ndarray:
    n = int(0.55 * SR)
    t = np.arange(n) / SR
    chirp = np.sin(2 * np.pi * 4300 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 42 * t))
    return (chirp * env_ad(n, 0.01, 0.2) * 0.18).astype(np.float32)


def sfx_scrape(seed: int = 7) -> np.ndarray:
    n = int(1.1 * SR)
    t = np.arange(n) / SR
    x = bandpass(noise(n, seed), 700, 3500) * (0.55 + 0.45 * np.sin(2 * np.pi * 3.1 * t))
    return (x * env_ad(n, 0.08, 0.4) * 0.3).astype(np.float32)


def sfx_gravel(seed: int = 8) -> np.ndarray:
    n = int(1.6 * SR)
    t = np.arange(n) / SR
    x = bandpass(noise(n, seed), 400, 2600) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 7 * t)))
    return (x * env_ad(n, 0.1, 0.6) * 0.18).astype(np.float32)


def sfx_whoosh(seed: int = 9, dur: float = 0.45) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = bandpass(noise(n, seed), 500, 7000)
    return (x * np.sin(np.pi * t / dur) ** 2 * 0.3).astype(np.float32)


# ---------------------------------------------------------------- musik
NOTE = {'A1': 55.0, 'A2': 110.0, 'C3': 130.81, 'E3': 164.81, 'F2': 87.31,
        'G2': 98.0, 'B2': 123.47, 'D3': 146.83, 'C4': 261.63, 'E4': 329.63,
        'A3': 220.0, 'F3': 174.61, 'G3': 196.0, 'D4': 293.66, 'B3': 246.94}


def tone(freq: float, dur: float, kind: str = 'pad', gain: float = 1.0) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    if kind == 'pad':
        x = (np.sin(2 * np.pi * freq * t) + 0.45 * np.sin(2 * np.pi * freq * 1.005 * t)
             + 0.2 * np.sin(2 * np.pi * freq * 2 * t))
        e = env_ad(n, 0.45, 0.7)
    elif kind == 'pluck':
        x = (np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 2 * t)
             + 0.15 * np.sin(2 * np.pi * freq * 3 * t))
        e = np.exp(-t * 4.2)
    else:  # bass
        x = np.sin(2 * np.pi * freq * t) + 0.25 * np.sin(2 * np.pi * freq * 2 * t)
        e = env_ad(n, 0.02, 0.25)
    return (x * e * gain).astype(np.float32)


def kick(dur: float = 0.4) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 95 * np.exp(-t * 22) + 42
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) * 0.75).astype(np.float32)


CHORDS = [
    ('Am', ['A2', 'C3', 'E3'], 'A2'),
    ('F', ['F2', 'A2', 'C3'], 'F2'),
    ('C', ['C3', 'E3', 'G3'], 'G2'),
    ('G', ['G2', 'B2', 'D3'], 'G2'),
]


def music_bed(dur: float, bpm: float = 74.0) -> np.ndarray:
    beat = 60.0 / bpm
    bar = beat * 4
    buf = np.zeros(int(dur * SR), dtype=np.float32)
    t = 0.0
    k = 0
    while t < dur:
        name, notes, bass = CHORDS[k % 4]
        # pad
        for nm in notes:
            add(buf, tone(NOTE[nm], bar * 1.05, 'pad', 0.16), t)
        # bass
        add(buf, tone(NOTE[bass] / 2, beat * 1.8, 'bass', 0.30), t)
        # arpeggio 8th
        arp = notes + [notes[0]]
        for i in range(8):
            nm = arp[i % len(arp)]
            add(buf, tone(NOTE[nm] * 2, beat * 0.45, 'pluck', 0.075), t + i * beat / 2)
        # kick di ketukan 1 & 3
        add(buf, kick(), t, 0.5)
        add(buf, kick(), t + bar / 2, 0.45)
        t += bar
        k += 1
    return buf


# ---------------------------------------------------------------- utama
def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('project')
    ap.add_argument('--out', default='audio/mix.wav')
    ap.add_argument('--music-db', type=float, default=-15.0)
    ap.add_argument('--sfx-db', type=float, default=-6.0)
    a = ap.parse_args()
    proj = Path(a.project).resolve()
    tl = json.loads((proj / 'timeline.json').read_text())
    dur = tl['duration']
    scenes = {s['id']: s for s in tl['scenes']}

    def g(tid: str, off: float = 0.0) -> float:
        return scenes[tid]['start'] + off

    nar = t_audio(proj / tl['audio'])
    n = int(dur * SR)
    mix = np.zeros(n, dtype=np.float32)
    mix[:min(len(nar), n)] += nar[:n]

    # ---- musik latar
    bed = music_bed(dur)
    bed *= 10 ** (a.music_db / 20) / max(1e-6, np.max(np.abs(bed)))
    # ducking lembut: turunkan 3 dB saat narasi ramai (selalu ada), naik di 4 dtk terakhir
    duck = np.full(n, 0.72, dtype=np.float32)
    tail = int(4.0 * SR)
    duck[-tail:] = np.linspace(0.72, 1.0, tail)
    add(mix, bed, 0, 1.0)
    mix[-len(bed):] *= 1.0  # (no-op, jaga bentuk)
    mix = mix * 1.0
    # terapkan ducking hanya pada bagian musik
    music_only = np.zeros(n, dtype=np.float32)
    music_only[:len(bed)] = bed[:n]
    mix -= music_only
    mix += music_only * duck

    # ---- SFX per adegan
    scale = 10 ** (a.sfx_db / 20)
    # s01: palu
    for i, off in enumerate([1.6, 2.15, 2.7, 3.25, 3.8, 4.35, 4.9]):
        add(mix, sfx_hammer(10 + i), g('s01', off), 0.85 * scale)
    add(mix, sfx_gravel(11), g('s01', 0.3), 0.8 * scale)
    # s02: mandor membentak → hentakan alat + langkah kerikil
    add(mix, sfx_scrape(12), g('s02', 3.1), 0.7 * scale)
    add(mix, sfx_hammer(13), g('s02', 5.6), 0.6 * scale)
    # s03: tawa (pakai scrape ringan sebagai ambience kerja) + kerikil
    add(mix, sfx_gravel(14), g('s03', 0.4), 0.7 * scale)
    add(mix, sfx_hammer(15), g('s03', 6.7), 0.7 * scale)
    # s04: malam — jangkrik, besi dibongkar
    t_night = g('s04')
    tt = 0.2
    while tt < 8.5:
        add(mix, sfx_cricket(int(tt * 100) + 20), t_night + tt, 0.9 * scale)
        tt += 0.95
    add(mix, sfx_scrape(16), t_night + 1.6, 0.75 * scale)
    add(mix, sfx_scrape(17), t_night + 2.4, 0.6 * scale)
    # s05: kereta + klakson + rem + benturan
    t5 = g('s05')
    add(mix, sfx_train(9.5, 30), t5 + 0.2, 0.95 * scale)
    add(mix, sfx_horn(31), t5 + 1.0, 0.8 * scale)
    add(mix, sfx_horn(32), t5 + 6.0, 0.55 * scale)
    add(mix, sfx_screech(33), t5 + 9.6, 0.75 * scale)
    add(mix, sfx_crash(34), t5 + 10.6, 0.95 * scale)
    add(mix, sfx_train(6.0, 35, 0.75), t5 + 11.4, 0.5 * scale)
    # s06: shimmer panas — scrape halus + gravel
    add(mix, sfx_gravel(36), g('s06', 0.5), 0.55 * scale)
    add(mix, sfx_scrape(37), g('s06', 4.0), 0.45 * scale)
    # s07: kantor — kereta lewat jauh
    add(mix, sfx_train(6.0, 38, 0.7), g('s07', 0.4), 0.35 * scale)
    # s08: kereta melintas mulus + klakson jauh
    t8 = g('s08')
    add(mix, sfx_train(9.5, 39, 0.5), t8 + 0.4, 0.85 * scale)
    add(mix, sfx_horn(40), t8 + 3.0, 0.45 * scale)
    # transisi whoosh tipis
    for sid in ['s01', 's02', 's04', 's05', 's06', 's07', 's08']:
        add(mix, sfx_whoosh(50 + len(sid)), g(sid) - 0.16, 0.35 * scale)

    # ---- normalisasi & tulis
    peak = np.max(np.abs(mix))
    if peak > 0:
        mix = mix / peak * 0.93
    out = proj / a.out
    out.parent.mkdir(parents=True, exist_ok=True)
    pcm = (np.clip(mix, -1, 1) * 32767).astype('<i2')
    with wave.open(str(out), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f'OK audio mix → {out}  ({dur:.2f}s, {out.stat().st_size / 1e6:.1f} MB)')


if __name__ == '__main__':
    main()
