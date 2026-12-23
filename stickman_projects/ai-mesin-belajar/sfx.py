#!/usr/bin/env python3
"""SFX 100% prosedural (numpy) untuk "AI: MESIN YANG BELAJAR BERPIKIR".
Tidak memakai aset rekaman apa pun — semua bentuk gelombang dibuat dari kode,
sehingga bebas masalah lisensi (aturan produksi no. 7).

Pakai:  python3 sfx.py            # tulis audio/narration_sfx.mp3 + audio/sfx.wav
        python3 sfx.py --dry      # cuma cetak tabel cue
"""
from __future__ import annotations

import json
import math
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent
AUD = ROOT / "audio"
SR = 44100
NARR = AUD / "narration.mp3"
TL = json.load(open(ROOT / "timeline.json", encoding="utf-8"))
START = {s["id"]: float(s["start"]) for s in TL["scenes"]}


# ----------------------------------------------------------------------------- util
def env(n, kind="exp", k=6.0):
    t = np.linspace(0, 1, n, endpoint=False)
    if kind == "exp":
        return np.exp(-k * t)
    if kind == "ad":                                  # attack-decay
        a = np.minimum(t / 0.08, 1.0)
        return a * np.exp(-k * (t - 0.08) * (t > 0.08))
    if kind == "flat":
        return np.ones(n)
    return np.exp(-k * t)


def tone(f, dur, kind="sine", amp=0.5, vib=0.0, detune=0.0):
    n = int(SR * dur)
    t = np.arange(n) / SR
    ph = 2 * np.pi * f * t
    if vib:
        ph += 0.25 * np.sin(2 * np.pi * vib * t) * ph * 0.02
    if kind == "sine":
        w = np.sin(ph)
    elif kind == "tri":
        w = 2 / np.pi * np.arcsin(np.sin(ph))
    elif kind == "square":
        w = np.sign(np.sin(ph)) * 0.6
    elif kind == "noise":
        rng = np.random.default_rng(int(f) % 9999)
        w = rng.standard_normal(n) * 0.5
    else:
        w = np.sin(ph)
    if detune:
        w = w + 0.35 * np.sin(ph * (1 + detune))
    return amp * w


def sweep(f0, f1, dur, kind="sine", amp=0.5, curve=1.0):
    n = int(SR * dur)
    tt = (np.arange(n) / n) ** curve
    f = f0 + (f1 - f0) * tt
    ph = 2 * np.pi * np.cumsum(f) / SR
    w = np.sin(ph) if kind != "noise" else np.sign(np.sin(ph)) * 0.5
    return amp * w


def noise_burst(dur, amp=0.4, lp=0.25, hp=0.0, seed=1):
    """Desis ber-filter ordo-satu (low-pass / high-pass kasar)."""
    n = int(SR * dur)
    rng = np.random.default_rng(seed)
    x = rng.standard_normal(n)
    if lp:                                            # one-pole low-pass
        y = np.empty(n)
        a = math.exp(-2 * np.pi * lp)
        acc = 0.0
        for i in range(n):
            acc = a * acc + (1 - a) * x[i]
            y[i] = acc
        x = y * 3.2
    if hp:
        y = np.empty(n)
        a = math.exp(-2 * np.pi * hp)
        prev = 0.0
        for i in range(n):
            acc = a * prev + (1 - a) * x[i]
            y[i] = x[i] - acc
            prev = acc
        x = y
    return amp * x


def ring(f, dur, amp=0.5, decay=8.0):
    """Logam/kaca berdenting: harmonik tak selaras."""
    n = int(SR * dur)
    out = np.zeros(n)
    for mul, gain in ((1, 1.0), (2.76, 0.55), (5.4, 0.3), (8.93, 0.15)):
        out += gain * np.sin(2 * np.pi * f * mul * np.arange(n) / SR) * np.exp(-decay * mul ** 0.4 * np.arange(n) / SR)
    return amp * out


def click(dur=0.012, amp=0.5, seed=3):
    n = max(8, int(SR * dur))
    rng = np.random.default_rng(seed)
    return amp * rng.standard_normal(n) * np.exp(-np.linspace(0, 22, n))


# ----------------------------------------------------------------------------- SFX
def S(name):
    def deco(fn):
        REG[name] = fn
        return fn
    return deco


REG = {}


@S("whoosh")
def _():
    return sweep(180, 900, 0.42, amp=0.5) * env(int(SR * 0.42), "ad", 4.2)


@S("whoosh_down")
def _():
    return sweep(900, 160, 0.5, amp=0.5) * env(int(SR * 0.5), "ad", 4.0)


@S("blip")
def _():
    return tone(880, 0.09, "sine", 0.5) * env(int(SR * 0.09), "exp", 14)


@S("ui_blip")
def _():
    d = tone(1320, 0.07, "sine", 0.45) * env(int(SR * 0.07), "exp", 18)
    return np.concatenate([d, tone(1760, 0.06, "sine", 0.35) * env(int(SR * 0.06), "exp", 20)])


@S("bloop")
def _():
    return sweep(220, 700, 0.22, amp=0.55, curve=0.6) * env(int(SR * 0.22), "exp", 7)


@S("boing")
def _():
    n = int(SR * 0.45)
    t = np.arange(n) / SR
    return 0.55 * np.sin(2 * np.pi * (300 + 240 * np.exp(-14 * t)) * t) * np.exp(-6 * t)


@S("bonk")
def _():
    return sweep(420, 90, 0.26, amp=0.6, curve=0.7) * env(int(SR * 0.26), "exp", 9)


@S("page")
def _():
    return noise_burst(0.22, 0.5, lp=0.55, hp=0.12, seed=11) * env(int(SR * 0.22), "ad", 7)


@S("type")
def _():
    out = []
    for i in range(5):
        out.append(np.concatenate([np.zeros(int(SR * (0.055 + 0.012 * (i % 2)))), click(0.014, 0.55, seed=i + 2)]))
    return np.concatenate(out)


@S("chime")
def _():
    return ring(660, 0.7, 0.5, 6.5)


@S("ding")
def _():
    a = tone(1046, 0.16, "sine", 0.5) * env(int(SR * 0.16), "exp", 12)
    b = tone(1568, 0.34, "sine", 0.42) * env(int(SR * 0.34), "exp", 8)
    out = np.zeros(len(a) + len(b) + int(SR * 0.05))
    out[: len(a)] += a
    out[int(SR * 0.11): int(SR * 0.11) + len(b)] += b
    return out


@S("magic")
def _():
    out = np.zeros(int(SR * 0.9))
    for i, f in enumerate((1320, 1760, 2217, 2637, 3520)):
        seg = tone(f, 0.5, "sine", 0.34) * env(int(SR * 0.5), "exp", 9)
        st = int(SR * (0.05 + i * 0.07))
        out[st: st + len(seg)] += seg
    return out


@S("boot")
def _():
    a = tone(330, 0.12, "square", 0.3) * env(int(SR * 0.12), "exp", 10)
    b = tone(495, 0.18, "square", 0.26) * env(int(SR * 0.18), "exp", 8)
    return np.concatenate([a, b])


@S("beep_down")
def _():
    out = []
    for f in (880, 660, 520):
        out.append(tone(f, 0.14, "sine", 0.42) * env(int(SR * 0.14), "exp", 9))
        out.append(np.zeros(int(SR * 0.05)))
    return np.concatenate(out)


@S("wind")
def _():
    n = int(SR * 3.4)
    x = noise_burst(3.4, 0.55, lp=0.045, hp=0.02, seed=7)
    return x * env(n, "ad", 1.35)


@S("cheer")
def _():
    n = int(SR * 1.7)
    x = noise_burst(1.7, 0.6, lp=0.32, hp=0.06, seed=21)
    e = np.sin(np.linspace(0, np.pi, n)) ** 0.7
    return x * e * (1 + 0.25 * np.sin(2 * np.pi * 3.1 * np.arange(n) / SR))


@S("gasp")
def _():
    n = int(SR * 0.6)
    x = noise_burst(0.6, 0.5, lp=0.28, hp=0.1, seed=31)
    return x * np.linspace(0.1, 1, n) * env(n, "exp", 3.4)


@S("rain")
def _():
    out = np.zeros(int(SR * 1.25))
    for i in range(11):
        seg = tone(1200 + 90 * (i % 4), 0.045, "sine", 0.3) * env(int(SR * 0.045), "exp", 26)
        st = int(SR * i * 0.1)
        out[st: st + len(seg)] += seg
    return out


@S("count")
def _():
    out = np.zeros(int(SR * 1.5))
    for i in range(13):
        seg = click(0.011, 0.4, seed=i + 40)
        st = int(SR * i * 0.11 * max(0.35, 1 - i * 0.05))
        out[st: st + len(seg)] += seg
    return out


@S("riser")
def _():
    n = int(SR * 1.9)
    return sweep(120, 1400, 1.9, amp=0.55, curve=2.2) * np.linspace(0.05, 1, n)


@S("powerup")
def _():
    n = int(SR * 1.35)
    a = sweep(180, 1500, 1.1, amp=0.5, curve=1.8) * np.linspace(0.1, 1, int(SR * 1.1))
    b = ring(880, 1.0, 0.55, 4.2)
    out = np.zeros(n)
    out[: len(a)] += a
    out[int(SR * 1.0): int(SR * 1.0) + len(b)] += b[: n - int(SR * 1.0)]
    return out


@S("error")
def _():
    n = int(SR * 0.34)
    t = np.arange(n) / SR
    return 0.5 * (np.sign(np.sin(2 * np.pi * 160 * t)) + np.sign(np.sin(2 * np.pi * 168 * t))) * 0.6 * env(n, "exp", 7)


@S("scratch")
def _():
    n = int(SR * 0.5)
    t = np.arange(n) / SR
    x = noise_burst(0.5, 0.6, lp=0.4, hp=0.15, seed=57)
    mod = 1 + 0.8 * np.sin(2 * np.pi * 26 * t)
    return x * mod * env(n, "exp", 5.5)


@S("thud")
def _():
    return sweep(150, 55, 0.3, amp=0.6, curve=0.6) * env(int(SR * 0.3), "exp", 11)


@S("boom_soft")
def _():
    n = int(SR * 1.3)
    m = int(SR * 1.2)
    a = sweep(90, 42, 1.2, amp=0.62, curve=0.7) * env(m, "exp", 3.4)
    out = np.zeros(n)
    out[: len(a)] += a
    out[: int(SR * 0.75)] += ring(330, 0.75, 0.22, 5.0)[: int(SR * 0.75)]
    return out


@S("hum")
def _():
    n = int(SR * 1.1)
    t = np.arange(n) / SR
    return 0.3 * (np.sin(2 * np.pi * 110 * t) + 0.5 * np.sin(2 * np.pi * 220 * t)) * env(n, "ad", 3.0)


@S("stone")
def _():
    n = int(SR * 0.2)
    t = np.arange(n) / SR
    out = 0.5 * np.sin(2 * np.pi * 2400 * t) * np.exp(-46 * t)
    c = click(0.02, 0.4, seed=71)
    out[: len(c)] += c
    return out


# ----------------------------------------------------------------------------- cues
def g(sid, local):
    return round(START[sid] + local, 3)


CUES = [
    # (waktu global, nama sfx, gain, pan 0=tengah -1..1)
    (g("s01", 0.55), "whoosh", 0.30, 0.0),
    (g("s01", 3.05), "blip", 0.16, 0.25),
    (g("s01", 6.15), "bloop", 0.20, 0.30),
    (g("s01", 6.60), "magic", 0.13, 0.30),
    (g("s01", 7.60), "ui_blip", 0.12, 0.30),
    (g("s01", 11.55), "riser", 0.14, 0.20),
    (g("s01", 12.55), "boing", 0.20, 0.20),
    (g("s01", 13.45), "bonk", 0.13, 0.20),
    (g("s01", 15.50), "blip", 0.10, -0.20),
    (g("s01", 24.35), "page", 0.22, -0.10),
    (g("s01", 24.85), "whoosh", 0.30, 0.0),

    (g("s02", 0.20), "whoosh_down", 0.24, 0.0),
    (g("s02", 2.95), "type", 0.20, -0.25),
    (g("s02", 6.55), "chime", 0.16, 0.0),
    (g("s02", 8.60), "boot", 0.14, 0.25),
    (g("s02", 11.85), "blip", 0.11, -0.20),
    (g("s02", 16.65), "bonk", 0.16, 0.28),
    (g("s02", 17.85), "thud", 0.12, 0.28),
    (g("s02", 20.55), "ding", 0.15, 0.0),
    (g("s02", 22.90), "whoosh_down", 0.20, 0.0),
    (g("s02", 23.60), "page", 0.16, 0.10),

    (g("s03", 0.30), "whoosh", 0.26, 0.0),
    (g("s03", 3.70), "page", 0.18, 0.0),
    (g("s03", 5.75), "ui_blip", 0.10, -0.20),
    (g("s03", 6.40), "ui_blip", 0.10, -0.10),
    (g("s03", 7.60), "ui_blip", 0.10, 0.10),
    (g("s03", 9.50), "ui_blip", 0.10, 0.20),
    (g("s03", 12.25), "chime", 0.18, 0.0),
    (g("s03", 13.05), "hum", 0.14, 0.0),
    (g("s03", 17.55), "boing", 0.16, 0.30),
    (g("s03", 18.45), "error", 0.13, 0.30),
    (g("s03", 20.60), "whoosh", 0.18, 0.0),
    (g("s03", 27.25), "ding", 0.18, 0.0),
    (g("s03", 29.15), "boot", 0.16, 0.28),
    (g("s03", 30.40), "blip", 0.11, 0.28),
    (g("s03", 37.55), "magic", 0.20, 0.25),

    (g("s04", 0.25), "whoosh", 0.22, 0.0),
    (g("s04", 4.30), "boot", 0.18, 0.0),
    (g("s04", 5.35), "type", 0.16, 0.0),
    (g("s04", 9.45), "blip", 0.10, 0.20),
    (g("s04", 11.25), "chime", 0.12, -0.20),
    (g("s04", 13.55), "bonk", 0.14, 0.20),
    (g("s04", 14.40), "wind", 0.20, 0.0),
    (g("s04", 19.45), "thud", 0.16, 0.0),
    (g("s04", 21.15), "wind", 0.26, 0.0),
    (g("s04", 23.45), "beep_down", 0.22, 0.0),
    (g("s04", 26.55), "whoosh_down", 0.18, 0.0),

    (g("s05", 0.25), "whoosh", 0.24, 0.0),
    (g("s05", 1.55), "blip", 0.12, 0.0),
    (g("s05", 4.35), "stone", 0.16, -0.20),
    (g("s05", 7.35), "stone", 0.16, 0.15),
    (g("s05", 10.55), "ding", 0.22, 0.0),
    (g("s05", 11.15), "cheer", 0.20, 0.0),
    (g("s05", 18.05), "whoosh", 0.14, 0.0),
    (g("s05", 21.85), "rain", 0.16, 0.10),
    (g("s05", 22.55), "count", 0.13, 0.10),
    (g("s05", 25.25), "bonk", 0.22, 0.0),
    (g("s05", 27.10), "boing", 0.14, 0.0),

    (g("s06", 0.25), "whoosh", 0.24, 0.0),
    (g("s06", 2.60), "chime", 0.14, 0.0),
    (g("s06", 6.35), "riser", 0.16, -0.15),
    (g("s06", 7.25), "ding", 0.20, -0.15),
    (g("s06", 9.50), "ui_blip", 0.13, -0.10),
    (g("s06", 11.80), "magic", 0.14, -0.10),
    (g("s06", 13.45), "whoosh", 0.22, 0.0),
    (g("s06", 17.75), "stone", 0.18, 0.20),
    (g("s06", 19.55), "stone", 0.16, 0.20),
    (g("s06", 20.15), "ding", 0.18, 0.20),
    (g("s06", 21.05), "cheer", 0.22, 0.0),
    (g("s06", 24.85), "bonk", 0.14, 0.20),
    (g("s06", 26.35), "powerup", 0.30, 0.0),
    (g("s06", 27.85), "magic", 0.22, 0.0),
    (g("s06", 28.90), "chime", 0.18, 0.0),

    (g("s07", 0.25), "whoosh", 0.24, 0.0),
    (g("s07", 3.45), "page", 0.18, 0.0),
    (g("s07", 7.15), "hum", 0.16, 0.20),
    (g("s07", 8.45), "blip", 0.10, 0.20),
    (g("s07", 10.60), "scratch", 0.24, 0.0),
    (g("s07", 13.50), "error", 0.22, 0.0),
    (g("s07", 14.95), "whoosh_down", 0.18, 0.0),
    (g("s07", 16.60), "rain", 0.14, 0.15),
    (g("s07", 19.90), "whoosh", 0.22, 0.0),
    (g("s07", 24.20), "blip", 0.14, -0.20),
    (g("s07", 25.05), "count", 0.16, 0.0),
    (g("s07", 26.60), "ding", 0.16, 0.0),
    (g("s07", 27.40), "count", 0.18, 0.0),
    (g("s07", 28.75), "ding", 0.22, 0.0),
    (g("s07", 31.55), "whoosh", 0.16, 0.0),
    (g("s07", 32.35), "blip", 0.12, 0.0),

    (g("s08", 0.25), "whoosh", 0.22, 0.0),
    (g("s08", 2.95), "ui_blip", 0.12, -0.25),
    (g("s08", 3.85), "ui_blip", 0.12, -0.10),
    (g("s08", 5.15), "ui_blip", 0.12, 0.05),
    (g("s08", 7.75), "blip", 0.10, 0.20),
    (g("s08", 8.45), "blip", 0.10, 0.20),
    (g("s08", 9.25), "blip", 0.10, 0.20),
    (g("s08", 10.25), "blip", 0.10, 0.20),
    (g("s08", 12.35), "type", 0.18, 0.10),
    (g("s08", 14.15), "magic", 0.13, 0.10),
    (g("s08", 15.45), "page", 0.13, 0.25),
    (g("s08", 17.05), "page", 0.13, 0.25),
    (g("s08", 18.65), "page", 0.13, 0.25),
    (g("s08", 20.25), "page", 0.13, 0.25),
    (g("s08", 23.90), "error", 0.18, 0.0),
    (g("s08", 25.65), "bonk", 0.14, 0.20),
    (g("s08", 27.55), "scratch", 0.14, 0.20),
    (g("s08", 29.45), "thud", 0.14, 0.0),

    (g("s09", 0.30), "whoosh_down", 0.20, 0.0),
    (g("s09", 2.15), "page", 0.20, -0.15),
    (g("s09", 6.40), "chime", 0.12, 0.0),
    (g("s09", 7.55), "blip", 0.10, 0.0),
    (g("s09", 8.85), "blip", 0.10, 0.0),
    (g("s09", 18.45), "chime", 0.16, 0.0),
    (g("s09", 19.90), "boom_soft", 0.26, 0.0),
    (g("s09", 20.35), "magic", 0.16, 0.0),
]


# ----------------------------------------------------------------------------- mix
def place(buf, snd, at, gain, pan=0.0):
    L, R = buf
    st = max(0, int(at * SR))
    en = min(len(L), st + len(snd))
    if en <= st:
        return
    seg = snd[: en - st] * gain
    if pan == 0.0:
        L[st:en] += seg
        R[st:en] += seg
    else:
        gl, gr = math.sqrt(0.5 * (1 - pan)), math.sqrt(0.5 * (1 + pan))
        L[st:en] += seg * gl
        R[st:en] += seg * gr


def main() -> int:
    if "--dry" in sys.argv:
        for t, n, gn, pn in CUES:
            print(f"{t:8.2f}s  {n:12} gain {gn:.2f} pan {pn:+.2f}")
        print(f"total cue: {len(CUES)}")
        return 0

    n_total = int(TL["duration"] * SR) + SR // 2
    buf = [np.zeros(n_total, dtype=np.float64), np.zeros(n_total, dtype=np.float64)]
    for t, name, gn, pn in CUES:
        place(buf, REG[name](), t, gn, pn)
    sfx = np.stack(buf)

    # decode narasi → wav stereo
    tmp = AUD / "_narr.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(NARR), "-ar", str(SR), "-ac", "2", str(tmp)], check=True)
    with wave.open(str(tmp), "rb") as w:
        raw = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float64) / 32768.0
    narr = raw.reshape(-1, 2) if w.getnchannels() == 2 else np.stack([raw, raw], 1)
    L = max(narr.shape[0], sfx.shape[1])
    a = np.zeros((L, 2)); b = np.zeros((L, 2))
    a[: narr.shape[0]] = narr
    b[: sfx.shape[1]] = sfx.T
    pk_n = float(np.abs(a).max()) or 1.0
    pk_s = float(np.abs(b).max()) or 1.0
    b = b / pk_s * (pk_n * 0.26)      # SFX ± -11,7 dB di bawah puncak VO (aturan: di bawah narasi)
    import numpy as _np
    _b = float(_np.abs(b).max()); _a = float(_np.abs(a).max()) or 1.0
    print(f"puncak VO {_a:.3f} | puncak SFX {_b:.3f} → SFX {'-' + f'{20*math.log10(_b/_a):.1f}' if _b > 0 else 'senyap'} dB vs VO")
    mix = np.clip(a + b, -1, 1)

    out_wav = AUD / "sfx_mix.wav"
    with wave.open(str(out_wav), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((mix * 32767).astype("<i2").tobytes())
    out_mp3 = AUD / "narration_sfx.mp3"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(out_wav), "-t", f'{TL["duration"]:.4f}',
                    "-codec:a", "libmp3lame", "-q:a", "2", str(out_mp3)], check=True)
    tmp.unlink(missing_ok=True)
    info = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nk=1:nw=1",
                           str(out_mp3)], capture_output=True, text=True).stdout.strip()
    print(f"{len(CUES)} cue SFX prosedural → {out_mp3.relative_to(ROOT)}  ({float(info):.2f}s)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
