"""Synthesize per-scene music beds + SFX and mix the final soundtrack for town4-video.

- Voices: town4-video/audio/line01..14.wav placed at beat_start + 3.5s, RMS-normalized.
- Narrator VO: town4-video/audio/narr01..14_fit.wav at beat_start + 0.22s (trimmed + tempo-fitted to end before 3.5s).
- Music: procedurally synthesized beds per scene mood, -21 dB under voice RMS.
- SFX: bake sfx events -> catalog files (assets/sfx), plus synthesized cues
  (meow/purr/bell/boom/siren/laugh/heartbeat/wind/gliss/sparkle/trickle).
- Ambience beds per set at low level.
Output: town4-video/final_audio.wav (126 s, stereo 48 kHz) + music beds in town4-video/music/.
"""
import glob
import hashlib
import json
import os

import numpy as np
import soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt, sosfiltfilt

SR = 48000
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # town4-video/
SFXDIR = "/tmp/town3js/assets/sfx"
BAKES = "/home/user/town4/bakes"
rng = np.random.default_rng(42)


def mf(midi):
    return 440.0 * 2 ** ((midi - 69) / 12.0)


def lp(sig, fc, order=4):
    return sosfilt(butter(order, fc, btype="lowpass", fs=SR, output="sos"), sig)


def bp(sig, lo, hi, order=4):
    return sosfilt(butter(order, [lo, hi], btype="bandpass", fs=SR, output="sos"), sig)


def exp_env(n, tau, attack_s=0.004):
    t = np.arange(n) / SR
    e = np.exp(-t / tau)
    a = int(attack_s * SR)
    if a > 0:
        e[:a] *= np.linspace(0, 1, a)
    return e


def tone(freq, dur, kind="sine", tau=1.0, vib=0.0, gain=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = np.full(n, float(freq))
    if vib:
        f = f * (1 + vib * np.sin(2 * np.pi * 5.2 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    if kind == "sine":
        s = np.sin(ph)
    elif kind == "piano":
        s = np.zeros(n)
        for k, (g, tk) in enumerate([(1, tau), (0.55, tau * 0.7), (0.28, tau * 0.45), (0.12, tau * 0.28), (0.05, tau * 0.18)], 1):
            s += g * np.sin(k * ph + 0.3 * k) * np.exp(-t / tk)
    elif kind == "pluck":
        s = np.sin(ph) + 0.4 * np.sin(2 * ph) * np.exp(-t / (tau * 0.5)) + 0.15 * np.sin(3 * ph) * np.exp(-t / (tau * 0.3))
        s = s * np.exp(-t / tau)
    elif kind == "tri":
        s = np.zeros(n)
        for k in (1, 3, 5, 7, 9):
            s += (((-1) ** ((k - 1) // 2)) / (k * k)) * np.sin(k * ph)
        s = s * np.exp(-t / (tau * 3))
    elif kind == "violin":
        s = np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.22 * np.sin(3 * ph) + 0.1 * np.sin(4 * ph)
        e = np.ones(n)
        a = int(0.22 * SR); r = int(0.3 * SR)
        e[:a] *= np.linspace(0, 1, a) ** 1.5
        e[-r:] *= np.linspace(1, 0, r) ** 1.5
        s = s * e
    else:
        s = np.sin(ph)
    return gain * s


class Buf:
    def __init__(self, dur=9.0):
        self.dur = dur
        self.x = np.zeros((int(dur * SR), 2))

    def add(self, sig, t0, gain=1.0, pan=0.0):
        i0 = int(t0 * SR)
        if i0 >= len(self.x):
            return
        n = min(len(sig), len(self.x) - i0)
        if n <= 0:
            return
        gl = np.cos((pan + 1) * np.pi / 4)
        gr = np.sin((pan + 1) * np.pi / 4)
        self.x[i0:i0 + n, 0] += gain * gl * sig[:n]
        self.x[i0:i0 + n, 1] += gain * gr * sig[:n]

    def pad(self, midis, t0, dur, gain=0.16, attack_frac=0.35):
        n = int(dur * SR)
        t = np.arange(n) / SR
        e = np.ones(n)
        a = max(1, int(dur * attack_frac * SR)); r = max(1, int(dur * 0.3 * SR))
        e[:a] = 0.5 - 0.5 * np.cos(np.pi * np.arange(a) / a)
        e[-r:] *= 0.5 + 0.5 * np.cos(np.pi * np.arange(r) / r)
        s = np.zeros(n)
        for m in midis:
            s += np.sin(2 * np.pi * mf(m) * t) + 0.4 * np.sin(2 * np.pi * mf(m) * 2 * t)
        self.add(s * e, t0, gain)

    def fade_edges(self, fade=0.09):
        n = int(fade * SR)
        w = 0.5 - 0.5 * np.cos(np.pi * np.arange(n) / n)
        self.x[:n] *= w[:, None]
        self.x[-n:] *= w[::-1][:, None]


# ------------------------------------------------------------------ music beds
def bed_mocking(b):
    seq = [69, 64, 60, 64, 69, 64, 60, 57, 65, 64, 60, 64, 62, 60, 57, 55]
    for i, m in enumerate(seq):
        b.add(tone(mf(m), 0.22, "pluck", 0.16), i * 0.227 + 0.05, 0.5, pan=-0.15)
    for i in range(8):
        b.add(tone(mf(45), 0.4, "sine", 0.25), i * 1.13, 0.5)


def bed_tense(b):
    b.pad([38, 45, 50], 0, 9, 0.20, 0.15)
    b.pad([62, 69], 1.0, 8, 0.05, 0.4)
    for t0 in np.arange(0.4, 9, 1.0):
        b.add(tone(52, 0.22, "sine", 0.09), float(t0), 0.85)


def bed_sad_piano(b):
    notes = [(57, 0.2), (64, 1.3), (60, 2.4), (59, 3.6), (57, 4.8), (55, 6.0), (52, 7.2)]
    for m, t0 in notes:
        b.add(tone(mf(m), 2.4, "piano", 0.85), t0, 0.55, pan=0.1)
    b.pad([45, 52, 57], 0, 9, 0.05, 0.2)


def bed_warm_guitar(b):
    chords = [[48, 52, 55, 60], [43, 47, 50, 55], [45, 48, 52, 57], [41, 45, 48, 53]]
    for ci, ch in enumerate(chords):
        t0 = ci * 2.25
        pat = ch + ch[::-1]
        for j, m in enumerate(pat):
            b.add(tone(mf(m), 0.7, "pluck", 0.5), t0 + j * 0.27, 0.42, pan=(-0.3 + 0.6 * j / 7))


def bed_sad_guitar(b):
    chords = [[45, 48, 52, 57], [41, 45, 48, 53], [48, 52, 55, 60], [40, 44, 47, 52]]
    for ci, ch in enumerate(chords):
        t0 = ci * 2.25
        pat = [ch[0], ch[2], ch[3], ch[2], ch[1], ch[2], ch[3], ch[2]]
        for j, m in enumerate(pat):
            b.add(tone(mf(m), 0.9, "pluck", 0.65), t0 + j * 0.27, 0.4, pan=(0.25 - 0.5 * j / 7))


def bed_warm_swell(b):
    b.pad([48, 52, 55, 60], 0, 9, 0.22, 0.45)
    for m, t0 in [(76, 1.2), (79, 2.6), (81, 4.2), (79, 5.8), (76, 7.2)]:
        b.add(tone(mf(m), 1.6, "piano", 1.1), t0, 0.3, pan=0.2)


def bed_dark_bass(b):
    pat = [33, 33, 36, 33, 33, 33, 39, 38]
    for i in range(16):
        m = pat[i % 8]
        b.add(tone(mf(m), 0.3, "sine", 0.16), i * 0.55, 0.8 if i % 4 == 0 else 0.55)
    b.pad([38, 51], 0.5, 8, 0.07, 0.3)


def bed_sad_violin(b):
    mel = [(76, 0.3), (74, 1.9), (72, 3.5), (71, 5.0), (69, 6.6)]
    for m, t0 in mel:
        b.add(tone(mf(m), 1.7, "violin", vib=0.006), t0, 0.5, pan=0.08)
    b.pad([45, 52, 57], 0, 9, 0.07, 0.25)


def bed_soft_piano(b):
    for m, t0 in [(76, 0.8), (79, 3.1), (81, 5.5), (79, 7.4)]:
        b.add(tone(mf(m), 3.0, "piano", 1.4), t0, 0.34, pan=-0.1)
    b.pad([48, 55], 0, 9, 0.04, 0.3)


def bed_boom_majestic(b):
    n = int(3.5 * SR); t = np.arange(n) / SR
    swell = (np.sin(2 * np.pi * mf(38) * t) + 0.5 * np.sin(2 * np.pi * mf(50) * t)) * (t / 3.5) ** 2 * 0.20
    b.add(swell, 0, 1.0)
    b.pad([48, 52, 55, 60, 64], 4.35, 4.65, 0.30, 0.25)
    for t0 in (4.4, 6.1):
        b.add(tone(mf(36), 1.6, "piano", 0.7), t0, 0.6)


def bed_orchestra(b):
    arp = [60, 64, 67, 72, 67, 64]
    for i in range(18):
        m = arp[i % 6]
        b.add(tone(mf(m), 0.5, "pluck", 0.4), i * 0.5, 0.4, pan=(-0.25 + 0.5 * ((i // 6) % 2)))
    b.pad([48, 52, 55, 60], 0, 9, 0.14, 0.3)
    for m, t0 in [(84, 5.3), (88, 6.4), (84, 7.6)]:
        b.add(tone(mf(m), 1.2, "piano", 1.0), t0, 0.22, pan=0.3)


def bed_nervous(b):
    seq = [45, 52, 57, 52]
    for i in range(86):
        m = seq[i % 4]
        b.add(tone(mf(m), 0.12, "pluck", 0.07), i * 0.103 + 0.05, 0.34)
    b.pad([33, 40], 0, 8.2, 0.10, 0.15)


def bed_cello(b):
    b.pad([38, 45], 0, 9, 0.035, 0.4)
    notes = [(50, 4.6, 1.8), (45, 6.3, 1.7), (41, 7.9, 1.1)]
    for m, t0, dd in notes:
        n = int(dd * SR); t = np.arange(n) / SR
        s = (np.sin(2 * np.pi * mf(m) * t) + 0.5 * np.sin(2 * np.pi * mf(m) * 2 * t)
             + 0.22 * np.sin(2 * np.pi * mf(m) * 3 * t))
        e = np.ones(n); a = int(0.35 * SR); r = int(0.4 * SR)
        e[:a] *= np.linspace(0, 1, a); e[-r:] *= np.linspace(1, 0, r)
        b.add(s * e, t0, 0.55, pan=0.05)


def bed_piano_fade(b):
    chords = [[48, 52, 55, 60], [45, 48, 52, 57], [41, 45, 48, 53], [43, 47, 50, 55]]
    for ci, ch in enumerate(chords):
        t0 = ci * 2.25
        for j, m in enumerate(ch + [ch[1]]):
            b.add(tone(mf(m), 1.4, "piano", 0.9), t0 + j * 0.42, 0.42, pan=(-0.2 + 0.4 * j / 4))


BEDS = [bed_mocking, bed_tense, bed_sad_piano, bed_warm_guitar, bed_sad_guitar, bed_warm_swell,
        bed_dark_bass, bed_sad_violin, bed_soft_piano, bed_boom_majestic, bed_orchestra,
        bed_nervous, bed_cello, bed_piano_fade]


# ------------------------------------------------------------------ synth SFX
def s_meow(pitch=1.0, dur=0.55):
    n = int(dur * SR); t = np.arange(n) / SR; u = t / dur
    f = pitch * (620 + 320 * np.sin(np.pi * np.clip(u * 1.15, 0, 1)) - 180 * u ** 2)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.18 * np.sin(3 * ph)
    e = np.ones(n); a = int(0.07 * SR); r = int(0.18 * SR)
    e[:a] *= np.linspace(0, 1, a); e[-r:] *= np.linspace(1, 0, r)
    return bp(s * e, 350, 2600)


def s_purr(dur=1.8):
    n = int(dur * SR); t = np.arange(n) / SR
    am = 0.35 + 0.65 * (0.5 + 0.5 * np.sin(2 * np.pi * 23 * t))
    s = (np.sin(2 * np.pi * 88 * t) + 0.4 * np.sin(2 * np.pi * 176 * t)) * am
    s += lp(rng.standard_normal(n), 320) * 0.35 * am
    e = np.ones(n); a = int(0.3 * SR); r = int(0.5 * SR)
    e[:a] *= np.linspace(0, 1, a); e[-r:] *= np.linspace(1, 0, r)
    return s * e


def s_bell(f=740.0, dur=2.4):
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for mult, g, tau in [(1, 1, 1.1), (2.74, 0.55, 0.7), (5.43, 0.3, 0.4), (8.21, 0.15, 0.22)]:
        s += g * np.sin(2 * np.pi * f * mult * t) * np.exp(-t / tau)
    return s


def s_boom(dur=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    f = 34 + 66 * np.exp(-t * 4)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-t / 0.38) + lp(rng.standard_normal(n), 400) * np.exp(-t / 0.12) * 0.7
    return s


def s_siren(dur=2.4):
    n = int(dur * SR); t = np.arange(n) / SR
    f = np.where((t // 0.42) % 2 == 0, 660.0, 880.0)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) + 0.3 * np.sin(3 * ph)
    e = np.ones(n); a = int(0.15 * SR); r = int(0.3 * SR)
    e[:a] *= np.linspace(0, 1, a); e[-r:] *= np.linspace(1, 0, r)
    return lp(s * e, 2600)


def s_laugh():
    out = []
    f0s = [200, 185, 172, 160, 150]
    for f0 in f0s:
        n = int(0.15 * SR); t = np.arange(n) / SR
        f = f0 * np.linspace(1.15, 0.8, n)
        ph = 2 * np.pi * np.cumsum(f) / SR
        s = np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.08 * rng.standard_normal(n)
        e = np.sin(np.pi * np.arange(n) / n) ** 1.5
        out.append(bp(s * e, 450, 2000))
        out.append(np.zeros(int(0.035 * SR)))
    return np.concatenate(out)


def s_heartbeat(dur=4.6):
    out = np.zeros(int(dur * SR))
    t0 = 0.1
    while t0 < dur - 0.4:
        for dt, g in [(0, 1.0), (0.17, 0.65)]:
            seg = tone(52, 0.16, "sine", 0.05) + 0.3 * tone(104, 0.16, "sine", 0.04)
            i0 = int((t0 + dt) * SR)
            out[i0:i0 + len(seg)] += g * seg
        t0 += 1.05
    return lp(out, 220)


def s_wind(dur=9.0, swell=True):
    n = int(dur * SR); t = np.arange(n) / SR
    s = lp(rng.standard_normal(n), 380)
    if swell:
        s *= 0.55 + 0.45 * np.sin(2 * np.pi * 0.09 * t - 1.2)
    e = np.ones(n); a = int(0.8 * SR); r = int(1.2 * SR)
    e[:a] *= np.linspace(0, 1, a); e[-r:] *= np.linspace(1, 0, r)
    return s * e


def s_gliss_down(dur=0.95):
    n = int(dur * SR); t = np.arange(n) / SR; u = t / dur
    f = 850 * np.exp(-1.9 * u) + 120
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) + 0.3 * np.sin(2 * ph)
    e = np.ones(n); a = int(0.03 * SR); r = int(0.25 * SR)
    e[:a] *= np.linspace(0, 1, a); e[-r:] *= np.linspace(1, 0, r)
    return s * e


def s_sparkle(dur=0.75):
    n = int(dur * SR); t = np.arange(n) / SR; u = t / dur
    f = 1400 + 2200 * u
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) + 0.4 * np.sin(2 * ph) * np.sin(2 * np.pi * 9 * t)
    e = np.sin(np.pi * np.clip(u, 0, 1)) ** 1.2
    return s * e


def s_trickle(dur=4.0):
    n = int(dur * SR)
    s = bp(rng.standard_normal(n), 1700, 5200) * 0.4
    R = np.random.default_rng(7)
    for _ in range(26):
        t0 = R.uniform(0, dur - 0.1)
        seg = tone(R.uniform(1200, 1900), 0.07, "sine", 0.02) * R.uniform(0.3, 0.8)
        i0 = int(t0 * SR)
        s[i0:i0 + len(seg)] += seg
    e = np.ones(n); r = int(0.6 * SR); e[-r:] *= np.linspace(1, 0, r)
    return s * e


CUES = {  # scene_idx -> [(synth_fn_key, args, t_local, gain)]
    0: [("laugh", (), 1.1, 0.5), ("laugh", (), 2.85, 0.4)],
    3: [("trickle", (), 0.1, 0.35)],
    5: [("purr", (), 4.64, 0.85)],
    7: [("bell", (740.0,), 0.3, 0.5), ("bell", (740.0,), 0.8, 0.45), ("bell", (587.0,), 1.3, 0.5)],
    8: [("wind", (), 0.0, 0.5)],
    9: [("boom", (), 4.28, 1.0)],
    10: [("sparkle", (), 5.28, 0.7)],
    11: [("gliss", (), 4.21, 0.6), ("siren", (), 4.0, 0.28)],
    12: [("heartbeat", (), 4.4, 0.55), ("wind", (), 0.0, 0.3)],
    13: [("wind", (), 0.0, 0.25)],
}
SYNTH = {"meow": s_meow, "purr": s_purr, "bell": s_bell, "boom": s_boom, "siren": s_siren,
         "laugh": s_laugh, "heartbeat": s_heartbeat, "wind": s_wind, "gliss": s_gliss_down,
         "sparkle": s_sparkle, "trickle": s_trickle}


# ------------------------------------------------------------------ helpers
def rms_db(x):
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)


def peak_norm(x, db=-1.2):
    p = np.max(np.abs(x)) + 1e-12
    return x * (10 ** (db / 20)) / p


def to48(sig, sr):
    if sr == SR:
        return sig
    g = np.gcd(SR, sr)
    return resample_poly(sig, SR // g, sr // g)


def load_mono48(path):
    x, sr = sf.read(path, always_2d=False)
    if x.ndim > 1:
        x = x[:, 0]
    return to48(x.astype(np.float64), sr)


_cat_cache = {}


def catalog(name, t):
    if name not in _cat_cache:
        files = sorted(glob.glob(os.path.join(SFXDIR, name + "_*.wav"))) or \
                sorted(glob.glob(os.path.join(SFXDIR, name + ".wav")))
        _cat_cache[name] = files
    files = _cat_cache[name]
    if not files:
        return None
    h = int(hashlib.md5(f"{name}{round(t * 10)}".encode()).hexdigest()[:6], 16)
    return peak_norm(load_mono48(files[h % len(files)]), -1.5)


# ------------------------------------------------------------------ mix
def main():
    os.makedirs(os.path.join(HERE, "music"), exist_ok=True)
    total = 126.0
    mix = np.zeros((int(total * SR), 2))
    voice_rms_target = -16.5

    def place(sig_stereo, t0, gain=1.0):
        i0 = int(t0 * SR)
        n = min(len(sig_stereo), len(mix) - i0)
        if n > 0:
            mix[i0:i0 + n] += gain * sig_stereo[:n]
        return n

    def place5(scene, sig, t_local, gain=1.0):
        place(np.column_stack([sig, sig]) if sig.ndim == 1 else sig, scene * 9 + t_local, gain)

    report = []
    for scene in range(14):
        # music
        b = Buf(9.0)
        BEDS[scene](b)
        if scene == 13:  # piano fade master envelope
            t = np.arange(len(b.x)) / SR
            b.x *= (1 - 0.82 * (t / 9.0) ** 1.3)[:, None]
        b.fade_edges()
        sf.write(os.path.join(HERE, "music", f"scene{scene:02d}.wav"), b.x, SR)
        bed_st = b.x
        place(bed_st, scene * 9, 1.0)  # placeholder gain; rescaled below via second pass is messy -> scale now:
        # undo and place scaled (bed RMS -> voice-21dB)
        mix[int(scene * 9 * SR):int(scene * 9 * SR) + len(bed_st)] -= bed_st
        v_rms_db = voice_rms_target
        g = 10 ** ((v_rms_db - 21 - rms_db(bed_st)) / 20)
        place(bed_st, scene * 9, g)

        # ambience
        set_name = json.load(open(f"{BAKES}/seg{scene:02d}.json"))["set"]
        amb_name = {"school_front": "amb_street", "driveway": "amb_suburb"}.get(set_name, "amb_night")
        amb = None
        try:
            amb = load_mono48(os.path.join(SFXDIR, amb_name + ".wav"))
        except Exception:
            pass
        if amb is not None and len(amb) > SR // 2:
            seg = np.resize(amb, int(9 * SR))
            # loop crossfade-ish: simple fade edges
            w = np.ones(len(seg)); nn = int(0.4 * SR)
            w[:nn] *= np.linspace(0, 1, nn); w[-nn:] *= np.linspace(1, 0, nn)
            seg = seg * w
            ga = 10 ** ((-44 - rms_db(seg)) / 20)
            place5(scene, seg, 0, ga)

        # narrator VO (0-3.5s window, trimmed + tempo-fitted beforehand)
        npath = os.path.join(HERE, "audio", f"narr{scene + 1:02d}_fit.wav")
        if os.path.exists(npath):
            nv = load_mono48(npath)
            nv = peak_norm(nv, -1.2)
            act = np.abs(nv) > 10 ** (-40 / 20)
            nr = rms_db(nv[act]) if act.sum() > 100 else rms_db(nv)
            nv *= 10 ** ((-17.0 - nr) / 20)
            nv = peak_norm(nv, -1.0)
            a = int(0.03 * SR)
            nv[:a] *= np.linspace(0, 1, a); nv[-a:] *= np.linspace(1, 0, a)
            place5(scene, nv, 0.22, 1.0)

        # voice
        vpath = os.path.join(HERE, "audio", f"line{scene + 1:02d}.wav")
        v = load_mono48(vpath)
        v = peak_norm(v, -1.2)
        # RMS over active region
        act = np.abs(v) > 10 ** (-40 / 20)
        vr = rms_db(v[act]) if act.sum() > 100 else rms_db(v)
        v *= 10 ** ((voice_rms_target - vr) / 20)
        v = peak_norm(v, -1.0)
        a = int(0.03 * SR)
        v[:a] *= np.linspace(0, 1, a); v[-a:] *= np.linspace(1, 0, a)
        place5(scene, v, 3.5, 1.0)
        report.append((scene, round(vr, 1), round(float(rms_db(bed_st * g)), 1)))

        # bake sfx events
        bake = json.load(open(f"{BAKES}/seg{scene:02d}.json"))
        for e in bake.get("effects") or []:
            if e.get("kind") != "sfx":
                continue
            nm = e.get("name", "")
            tt = float(e.get("t", 0)); gn = float(e.get("gain", 0.5))
            if nm == "meow":
                place5(scene, peak_norm(s_meow(1.0 + 0.08 * ((scene % 3) - 1)), -1.0), tt, gn * 1.5)
            elif nm == "ding":
                s = catalog("ui_pop", tt)
                if s is not None:
                    place5(scene, s, tt, gn)
            else:
                s = catalog(nm, tt)
                if s is not None:
                    place5(scene, s, tt, gn * 0.9)
                else:
                    print(f"  ! no catalog sfx for {nm!r} seg{scene}")

        # synth cues
        for key, args, tt, gn in CUES.get(scene, []):
            s = SYNTH[key](*args)
            place5(scene, peak_norm(s, -1.0), tt, gn)

    # master: gentle saturation + peak normalize + end fade
    mix = np.tanh(mix * 1.12) / np.tanh(1.12)
    mix = peak_norm(mix, -1.0)
    nn = int(0.9 * SR)
    mix[-nn:] *= np.linspace(1, 0, nn)[:, None]
    out = os.path.join(HERE, "final_audio.wav")
    sf.write(out, mix.astype(np.float32), SR)
    print("wrote", out, f"{len(mix)/SR:.1f}s peak {20*np.log10(np.max(np.abs(mix))):.1f}dB rms {rms_db(mix):.1f}dB")
    for sc, vr, br in report:
        print(f"scene {sc:02d}: voiceRawRMS {vr} dBFS, bedRMS {br} dBFS")


if __name__ == "__main__":
    main()
