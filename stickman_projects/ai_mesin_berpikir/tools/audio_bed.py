#!/usr/bin/env python3
"""Musik latar + SFX per adegan untuk ai_mesin_berpikir (numpy murni, tanpa aset berhak cipta).

SFX ditempel ke momen yang tepat memakai words.json (timing kata hasil align2.py).

  python tools/audio_bed.py            → audio/mix.wav (lalu loudnorm oleh pemanggil)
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


# ------------------------------------------------------------------ util
def read_audio(path: Path) -> np.ndarray:
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def lp(x, cutoff):
    n = len(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    X = np.fft.rfft(x)
    X *= 1.0 / (1.0 + (f / cutoff) ** 3)
    return np.fft.irfft(X, n).astype(np.float32)


def hp(x, cutoff):
    n = len(x)
    f = np.fft.rfftfreq(n, 1 / SR)
    X = np.fft.rfft(x)
    X *= 1.0 / (1.0 + (cutoff / np.maximum(f, 1e-6)) ** 3)
    return np.fft.irfft(X, n).astype(np.float32)


def bp(x, lo, hi):
    return hp(lp(x, hi), lo)


def env_ad(n, a=0.005, d=0.05, power=2.0):
    e = np.ones(n, dtype=np.float32)
    na, nd = int(a * SR), int(d * SR)
    if na:
        e[:min(na, n)] = np.linspace(0, 1, min(na, n)) ** power
    if nd and nd < n:
        e[n - nd:] *= np.linspace(1, 0, nd) ** power
    return e


def norm(x):
    m = np.max(np.abs(x)) + 1e-9
    return (x / m).astype(np.float32)


# ------------------------------------------------------------------ SFX
def sfx_beep(f=880, dur=0.16, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * t) * np.exp(-t * 18) + 0.35 * np.sin(2 * np.pi * f * 2.02 * t) * np.exp(-t * 26)
    return norm(s) * gain


def sfx_notif(gain=1.0):
    a = sfx_beep(1046, 0.12)
    b = sfx_beep(1396, 0.16)
    out = np.zeros(len(a) + len(b) + int(0.06 * SR), dtype=np.float32)
    out[:len(a)] += a
    out[int(0.10 * SR):int(0.10 * SR) + len(b)] += b
    return norm(out) * gain


def sfx_click(f=2200, dur=0.05, gain=1.0, seed=0):
    n = int(dur * SR)
    rng = np.random.default_rng(seed)
    t = np.arange(n) / SR
    s = (rng.normal(0, 1, n).astype(np.float32) * np.exp(-t * 140)
         + 0.6 * np.sin(2 * np.pi * f * t) * np.exp(-t * 90))
    return norm(bp(s, 400, 8000)) * gain


def sfx_wood(f=520, dur=0.22, gain=1.0, seed=1):
    """klik bidak catur / batu go: klik pendek + resonansi kayu."""
    n = int(dur * SR)
    rng = np.random.default_rng(seed)
    t = np.arange(n) / SR
    s = rng.normal(0, 1, n).astype(np.float32) * np.exp(-t * 220)
    s += 0.8 * np.sin(2 * np.pi * f * t) * np.exp(-t * 45)
    s += 0.32 * np.sin(2 * np.pi * f * 1.63 * t) * np.exp(-t * 60)
    return norm(bp(s, 180, 3600)) * gain


def sfx_type(dur=1.2, rate=13.0, gain=1.0, seed=3):
    n = int(dur * SR)
    out = np.zeros(n, dtype=np.float32)
    rng = np.random.default_rng(seed)
    t = 0.0
    while t < dur - 0.05:
        c = sfx_click(2600 + rng.integers(-400, 400), 0.035, 1.0, int(rng.integers(0, 9999)))
        i0 = int(t * SR)
        i1 = min(n, i0 + len(c))
        out[i0:i1] += c[:i1 - i0]
        t += (1.0 / rate) * (0.75 + 0.5 * rng.random())
    return norm(out) * gain


def sfx_wind(dur=4.0, gain=1.0, seed=5):
    n = int(dur * SR)
    rng = np.random.default_rng(seed)
    t = np.arange(n) / SR
    nz = lp(rng.normal(0, 1, n).astype(np.float32), 900)
    lfo = 0.55 + 0.45 * np.sin(2 * np.pi * 0.13 * t + 0.7)
    s = nz * lfo * np.sin(np.pi * t / dur) ** 0.8
    return norm(s) * gain


def sfx_murmur(dur=3.0, gain=1.0, seed=7):
    n = int(dur * SR)
    rng = np.random.default_rng(seed)
    t = np.arange(n) / SR
    base = bp(rng.normal(0, 1, n).astype(np.float32), 200, 2400)
    mod = 0.35 + 0.65 * np.abs(np.sin(2 * np.pi * 0.7 * t + rng.random()))
    s = base * mod * np.sin(np.pi * t / dur)
    return norm(s) * gain


def sfx_buzz(dur=0.5, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.sign(np.sin(2 * np.pi * 116 * t)) * 0.5 + 0.2 * np.sin(2 * np.pi * 233 * t)
    s = lp(s.astype(np.float32), 1400)
    return norm(s * env_ad(n, 0.01, dur * 0.5)) * gain


def sfx_whoosh(dur=0.6, gain=1.0, seed=11):
    n = int(dur * SR)
    rng = np.random.default_rng(seed)
    t = np.arange(n) / SR
    s = lp(rng.normal(0, 1, n).astype(np.float32), 1600) * np.sin(np.pi * t / dur) ** 2
    return norm(s) * gain


def sfx_bell(f=523.25, dur=2.0, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = (np.sin(2 * np.pi * f * t) * np.exp(-t * 2.2)
         + 0.45 * np.sin(2 * np.pi * f * 2.01 * t) * np.exp(-t * 3.6)
         + 0.18 * np.sin(2 * np.pi * f * 3.02 * t) * np.exp(-t * 5.5))
    return norm(s) * gain


def sfx_hum(dur=3.0, gain=1.0, f=58.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2 * t) + 0.15 * np.sin(2 * np.pi * f * 3 * t)
    s *= 0.8 + 0.2 * np.sin(2 * np.pi * 0.6 * t)
    return norm(lp(s.astype(np.float32), 500) * np.sin(np.pi * t / dur)) * gain


# ------------------------------------------------------------------ musik
def music_bed(dur: float) -> np.ndarray:
    n = int(dur * SR)
    out = np.zeros(n, dtype=np.float32)
    chords = [
        (146.83, [146.83, 220.00, 261.63, 329.63]),   # Dm9
        (116.54, [116.54, 174.61, 233.08, 293.66]),   # Bb
        (174.61, [174.61, 261.63, 349.23, 440.00]),   # F
        (130.81, [130.81, 196.00, 293.66, 392.00]),   # Cadd9
        (98.00, [98.00, 146.83, 196.00, 233.08]),     # Gm7
        (110.00, [110.00, 164.81, 220.00, 277.18]),   # A7
        (146.83, [146.83, 220.00, 261.63, 349.23]),
    ]
    span, pos, i = 7.0, 0.0, 0
    while pos < dur:
        root, notes = chords[i % len(chords)]
        ln = min(span, dur - pos)
        m = int(ln * SR)
        tt = np.arange(m) / SR
        seg = np.zeros(m, dtype=np.float32)
        for k, f in enumerate(notes):
            for det in (-0.14, 0.14):
                seg += 0.16 / (k + 1) * np.sin(2 * np.pi * (f + det) * tt + k)
        seg += 0.20 * np.sin(2 * np.pi * root / 2 * tt)
        seg *= (0.8 + 0.2 * np.sin(2 * np.pi * 0.18 * tt)) * np.sin(np.pi * tt / ln) ** 0.6
        out[int(pos * SR):int(pos * SR) + m] += seg
        pos += span
        i += 1
    for k in range(int(dur / 1.4)):
        nn = int(0.09 * SR)
        tk = np.arange(nn) / SR
        s = lp(np.random.default_rng(k).normal(0, 1, nn).astype(np.float32), 5200) * np.exp(-tk * 34) * 0.05
        st = int(k * 1.4 * SR)
        out[st:st + nn] += s[:max(0, min(nn, n - st))]
    out = lp(out.astype(np.float32), 2600)
    return out / (np.sqrt(np.mean(out ** 2)) + 1e-9)


# ------------------------------------------------------------------ main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="audio/mix.wav")
    a = ap.parse_args()
    proj = P
    tl = json.loads((proj / "timeline.json").read_text())
    words = json.loads((proj / "words.json").read_text())
    dur = float(tl["duration"])
    narr = read_audio(proj / "audio/narration.mp3")

    sc = {s["id"]: (float(s["start"]), float(s["end"])) for s in tl["scenes"]}

    def wt(word: str, nth: int = 1, after: float = 0.0) -> float:
        """Waktu kata; `after` membatasi ke adegan yang dimaksud (kata bisa muncul di adegan lain)."""
        c = 0
        target = word.lower().strip(".,?!…")
        for w in words:
            if float(w["start"]) < after:
                continue
            if w["text"].lower().strip(".,?!…") == target:
                c += 1
                if c == nth:
                    return float(w["start"])
        return -1.0
    sfx = np.zeros(int(dur * SR) + SR * 4, dtype=np.float32)

    def add(sig, at, gain=1.0):
        if at is None or at < 0:
            return
        st = int(max(0.0, at) * SR)
        en = min(len(sfx), st + len(sig))
        if en > st:
            sfx[st:en] += sig[:en - st] * gain

    # ---- transisi antar adegan
    for k, s in enumerate(tl["scenes"][1:], start=1):
        add(sfx_whoosh(0.7, 1.0, seed=k), float(s["start"]) - 0.3, 0.22)

    # ---- s00 kamar Leo: notifikasi HP, buku terbuka
    add(sfx_notif(1.0), wt("jawab") - 0.4 if wt("jawab") > 0 else 3.2, 0.26)
    add(sfx_notif(0.9), wt("NEX") - 0.3 if wt("NEX") > 0 else 7.0, 0.20)
    add(sfx_whoosh(1.1, 1.0, 31), wt("buku") - 0.2 if wt("buku") > 0 else sc["s00"][1] - 4, 0.28)
    add(sfx_bell(880, 1.4), wt("lalu") if wt("lalu") > 0 else 17.0, 0.18)

    # ---- s01 Turing: mesin ketik, kertas, jam
    add(sfx_type(2.6, 9.0, 1.0, 41), sc["s01"][0] + 0.6, 0.24)
    add(sfx_whoosh(0.5, 0.8, 42), wt("kertas") - 0.1 if wt("kertas") > 0 else sc["s01"][0] + 5, 0.18)
    for k in range(4):
        add(sfx_click(1500, 0.06, 1.0, 60 + k), (wt('lima', 1, sc['s01'][0]) if wt('lima', 1, sc['s01'][0]) > 0 else sc["s01"][0] + 12) + k * 0.9, 0.14)
    add(sfx_bell(392.0, 2.2), wt("1954") if wt("1954") > 0 else sc["s01"][1] - 4, 0.24)

    # ---- s02 Dartmouth: pena, kertas, kerumunan
    add(sfx_type(1.6, 7.0, 1.0, 51), (wt("proposal") if wt("proposal") > 0 else sc["s02"][0]) - 0.2, 0.18)
    add(sfx_whoosh(0.6, 0.9, 52), (wt("artificial") if wt("artificial") > 0 else sc["s02"][0] + 10) - 0.2, 0.20)
    add(sfx_murmur(3.4, 1.0, 53), (wt('musim', 1, sc['s03'][0]) if wt('musim', 1, sc['s03'][0]) > 0 else sc["s02"][0] + 16), 0.16)
    add(sfx_wood(430, 0.25, 1.0, 54), wt("logic") if wt("logic") > 0 else sc["s02"][1] - 6, 0.16)

    # ---- s03 ELIZA: terminal, tik, angin musim dingin
    add(sfx_beep(1200, 0.14), (wt("ELIZA") if wt("ELIZA") > 0 else sc["s03"][0] + 4) - 0.15, 0.20)
    add(sfx_type(3.2, 11.0, 1.0, 61), (wt("ELIZA") if wt("ELIZA") > 0 else sc["s03"][0] + 4) + 0.5, 0.22)
    add(sfx_murmur(2.4, 1.0, 62), (wt("banyak") if wt("banyak") > 0 else sc["s03"][0] + 8), 0.14)
    add(sfx_wind(7.0, 1.0, 63), (wt('musim', 1, sc['s03'][0]) if wt('musim', 1, sc['s03'][0]) > 0 else sc["s03"][1] - 7) - 0.4, 0.26)

    # ---- s04 Deep Blue: hum mesin, klik bidak, angka
    add(sfx_hum(5.0, 1.0, 58), (wt("Deep") if wt("Deep") > 0 else sc["s04"][0]) - 0.5, 0.14)
    for k in range(6):
        add(sfx_wood(520, 0.22, 1.0, 70 + k), (wt("Komputer") if wt("Komputer") > 0 else sc["s04"][0] + 3) + k * 0.55, 0.20)
    add(sfx_bell(523.25, 1.8), wt('Skornya', 1, sc['s04'][0]) if wt('Skornya', 1, sc['s04'][0]) > 0 else sc["s04"][0] + 7, 0.22)
    for k in range(10):
        add(sfx_click(2400, 0.04, 1.0, 90 + k), (wt("ratusan") if wt("ratusan") > 0 else sc["s04"][1] - 8) + k * 0.13, 0.10)

    # ---- s05 AlexNet & AlphaGo: shutter, batu go, sorak
    for k in range(5):
        add(sfx_click(1800, 0.08, 1.0, 110 + k), sc["s05"][0] + 0.8 + k * 0.45, 0.16)  # kamera/scan gambar
    add(sfx_bell(587.33, 1.8), wt("AlexNet") if wt("AlexNet") > 0 else sc["s05"][0] + 7, 0.20)
    for k in range(6):
        add(sfx_wood(620, 0.20, 1.0, 120 + k), (wt("AlphaGo") if wt("AlphaGo") > 0 else sc["s05"][0] + 13) + k * 0.6, 0.18)
    add(sfx_murmur(3.6, 1.0, 121), (wt('Dua', 1, sc['s05'][0]) if wt('Dua', 1, sc['s05'][0]) > 0 else sc["s05"][1] - 6), 0.18)
    for k in range(8):
        add(sfx_beep(1400 + k * 90, 0.10), (wt('belajar', 1, sc['s05'][0]) if wt('belajar', 1, sc['s05'][0]) > 0 else sc["s05"][1] - 3) + k * 0.11, 0.10)

    # ---- s06 Transformer & ChatGPT: tik keyboard, notifikasi pengguna
    add(sfx_type(2.2, 10.0, 1.0, 131), sc["s06"][0] + 0.5, 0.16)
    add(sfx_bell(698.46, 1.8), wt("Transformer") if wt("Transformer") > 0 else sc["s06"][0] + 7, 0.20)
    add(sfx_type(2.0, 12.0, 1.0, 132), (wt("ChatGPT") if wt("ChatGPT") > 0 else sc["s06"][0] + 14), 0.16)
    add(sfx_notif(1.0), wt('Satu', 1, sc['s06'][0]) if wt('Satu', 1, sc['s06'][0]) > 0 else sc["s06"][0] + 15, 0.22)
    add(sfx_notif(1.0), wt("Seratus") if wt("Seratus") > 0 else sc["s06"][0] + 18, 0.24)

    # ---- s07 sekarang: klik UI, error, agent
    add(sfx_click(2100, 0.05, 1.0, 141), (wt("GPT") if wt("GPT") > 0 else sc["s07"][0] + 3), 0.16)
    add(sfx_click(2300, 0.05, 1.0, 142), (wt('Claude', 1, sc['s07'][0]) if wt('Claude', 1, sc['s07'][0]) > 0 else sc["s07"][0] + 6), 0.14)
    add(sfx_whoosh(0.5, 0.8, 143), (wt("agent") if wt("agent") > 0 else sc["s07"][0] + 12) - 0.15, 0.16)
    add(sfx_buzz(0.45, 1.0), (wt("salah") if wt("salah") > 0 else sc["s07"][1] - 5), 0.20)
    add(sfx_whoosh(0.6, 0.9, 144), (wt('bulan', 1, sc['s07'][0]) if wt('bulan', 1, sc['s07'][0]) > 0 else sc["s07"][0] + 18), 0.14)

    # ---- s08 penutup: halaman ditutup + akor
    add(sfx_whoosh(0.8, 1.0, 151), wt('bukan', 1, sc['s08'][0]) if wt('bukan', 1, sc['s08'][0]) > 0 else sc["s08"][0] + 1, 0.22)
    add(sfx_bell(293.66, 3.0), (wt('tujuh', 1, sc['s08'][0]) if wt('tujuh', 1, sc['s08'][0]) > 0 else sc["s08"][0] + 5), 0.22)
    add(sfx_bell(440.0, 3.2), wt("kendali") if wt("kendali") > 0 else sc["s08"][1] - 3, 0.24)

    # ---- gag & beat baru naskah revisi 2
    add(sfx_beep(980, 0.12), (wt('robot', 1, sc['s02'][0]) if wt('robot', 1, sc['s02'][0]) > 0 else sc["s02"][0] + 12), 0.14)
    add(sfx_bell(1046.5, 1.2), (wt('sulap', 1, sc['s02'][0]) if wt('sulap', 1, sc['s02'][0]) > 0 else sc["s02"][1] - 2), 0.16)
    add(sfx_click(700, 0.07), (wt('hemat', 1, sc['s03'][0]) if wt('hemat', 1, sc['s03'][0]) > 0 else sc["s03"][1] - 6), 0.18)
    for k in range(4):
        add(sfx_click(1500 + k * 130, 0.05, 1.0, 200 + k),
            (wt('kalkulator', 1, sc['s04'][0]) if wt('kalkulator', 1, sc['s04'][0]) > 0 else sc["s04"][1] - 5) + k * 0.22, 0.16)
    add(sfx_bell(830.6, 1.2), (wt('liat', 1, sc['s05'][0]) if wt('liat', 1, sc['s05'][0]) > 0 else sc["s05"][0] + 10), 0.16)
    add(sfx_whoosh(0.5, 1.0, 210), (wt('truk', 1, sc['s06'][0]) if wt('truk', 1, sc['s06'][0]) > 0 else sc["s06"][0] + 12) - 0.35, 0.20)
    add(sfx_buzz(0.40), (wt('truk', 1, sc['s06'][0]) if wt('truk', 1, sc['s06'][0]) > 0 else sc["s06"][0] + 12) + 0.15, 0.18)
    add(sfx_bell(1174.7, 1.0), (wt('Serius', 1, sc['s06'][0]) if wt('Serius', 1, sc['s06'][0]) > 0 else sc["s06"][1] - 2), 0.16)
    for k in range(5):
        add(sfx_click(1900, 0.04, 1.0, 220 + k),
            (wt('Versi', 1, sc['s07'][0]) if wt('Versi', 1, sc['s07'][0]) > 0 else sc["s07"][0] + 15) + k * 0.55, 0.11)
    add(sfx_buzz(0.55), (wt('ngeyel', 1, sc['s07'][0]) if wt('ngeyel', 1, sc['s07'][0]) > 0 else sc["s07"][1] - 6), 0.20)

    n = int(dur * SR)
    bed = music_bed(dur) * 0.082
    mix = np.zeros(n, dtype=np.float32)
    mix[:min(n, len(narr))] += narr[:n]
    mix += bed[:n]
    mix += sfx[:n] * 0.55
    peak = np.max(np.abs(mix)) + 1e-9
    mix = np.tanh(mix / peak * 1.12) / np.tanh(1.12) * 0.93

    out = proj / a.out
    stereo = np.stack([mix, mix], axis=1)
    with wave.open(str(out), "wb") as f:
        f.setnchannels(2)
        f.setsampwidth(2)
        f.setframerate(SR)
        f.writeframes((np.clip(stereo, -1, 1) * 32767).astype("<i2").tobytes())
    print(f"OK {out}  {dur:.2f}s")


if __name__ == "__main__":
    main()
