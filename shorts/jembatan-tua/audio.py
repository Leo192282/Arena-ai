"""Synthesized music bed + SFX stems for "Jembatan yang Tidak Pernah Dilewati".
Writes music.wav and sfx.wav only; mix.py sets the levels (music at 50% of the voice)."""
import numpy as np, wave

SR = 48000
DUR = 670 / 30
N = int(DUR * SR)
rng = np.random.default_rng(11)

def save(path, x):
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

def env(n, a=0.005, r=0.2):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / r)

def lp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)

def hp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 - 1 / (1 + (f / cutoff) ** 4); return np.fft.irfft(X, len(x)).astype(np.float32)

def place(buf, sig, t0, gain=1.0):
    i = int(t0 * SR); j = min(N, i + len(sig))
    if i < N and j > i: buf[i:j] += sig[: j - i] * gain

midi = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------------- music: a quiet, rustic loop that stops on the twist ----------------
music = np.zeros(N, np.float32)
BPM = 96; beat = 60 / BPM
MUSIC_END = 18.90   # "Karena nggak pernah ada yang nginjak." — the bed stops, a drone takes over

# cues below are authored on the old 20.77 s edit; map them onto the new voice timing
WARP = [(0, 146, 0, 176), (147, 237, 176, 281), (238, 301, 281, 357), (302, 451, 357, 503), (452, 556, 503, 606), (557, 622, 606, 669)]
def wn(t):  # old seconds -> new seconds
    f = t * 30
    for o0, o1, n0, n1 in WARP:
        if o0 <= f <= o1: return (n0 + (f - o0) * (n1 - n0) / (o1 - o0)) / 30
    return t
MUSIC_END_N = wn(MUSIC_END)

def pluck(f, dur=0.5, bright=0.55):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum((bright ** k) * np.sin(2 * np.pi * f * (k + 1) * t) / (k + 1) for k in range(6))
    return (s * env(n, 0.003, dur * 0.4)).astype(np.float32)

def pad(fs, dur):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for f in fs:
        s += np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2 * t)
    a = np.minimum(1, t / 0.35) * np.clip((dur - t) / 0.5, 0, 1)
    return lp_fast((s * a).astype(np.float32), 1400) / (len(fs) * 2.2)

def shaker():
    n = int(0.09 * SR); t = np.arange(n) / SR
    return (hp_fast(rng.standard_normal(n).astype(np.float32), 5200) * np.exp(-t * 45) * 0.5).astype(np.float32)

# Am - F - C - G, arpeggiated; no drums, so it stays folk and calm
prog = [(57, [57, 60, 64]), (53, [53, 57, 60]), (48, [48, 52, 55]), (55, [55, 59, 62])]
bar = 0; tt = 0.0
while tt < MUSIC_END_N:
    root, ch = prog[bar % 4]
    place(music, pad([midi(m) for m in ch], beat * 4 * 1.02), tt, 0.055)
    for b in range(8):                                   # eighth-note arpeggio
        tb = tt + b * beat / 2
        if tb >= MUSIC_END: break
        m = ch[b % 3] + (12 if b in (2, 5) else 0)
        place(music, pluck(midi(m), 0.42, 0.5), tb, 0.13)
        if b % 2 == 1: place(music, shaker(), tb, 0.06)
    place(music, pluck(midi(root - 12), 0.7, 0.35), tt, 0.20)   # bass on the downbeat
    bar += 1; tt += beat * 4
MUSIC_END_N = wn(MUSIC_END)
i0 = int((MUSIC_END_N - 0.10) * SR); music[i0:] *= np.linspace(1, 0, max(1, N - i0)) ** 6
dn = int((DUR - MUSIC_END_N) * SR); td = np.arange(dn) / SR      # low drone under the last line
drone = (np.sin(2 * np.pi * 55 * td) + 0.5 * np.sin(2 * np.pi * 82.4 * td)) * np.minimum(1, td / 1.0)
place(music, lp_fast(drone.astype(np.float32), 500), wn(MUSIC_END), 0.07)
music[: int(0.25 * SR)] *= np.linspace(0, 1, int(0.25 * SR))    # gentle in

# ---------------- sfx ----------------
sfx = np.zeros(N, np.float32)
def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)

def thunk(f0=90, d=0.3):
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * np.cumsum(f0 + 60 * np.exp(-t * 26)) / SR) * np.exp(-t * 12)).astype(np.float32)

def step():   # boot on old planks
    s = thunk(120, 0.16) * 0.8
    n = len(s); s[: int(0.05 * SR)] += hp_fast(noise(0.05), 1800)[: int(0.05 * SR)] * 0.25
    return lp_fast(s, 2600)

def creak(d=0.6, f0=140):
    n = int(d * SR); t = np.arange(n) / SR
    rate = f0 * (1 + 0.35 * np.sin(2 * np.pi * 1.3 * t / d))
    ph = np.cumsum(rate) / SR; pulses = (np.mod(ph, 1) < 0.08).astype(np.float32)
    s = lp_fast(pulses * (0.6 + 0.4 * rng.random(n).astype(np.float32)), 2200) * np.sin(np.pi * t / d)
    return hp_fast(s, 200) * 2.5

def leaves(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (hp_fast(lp_fast(noise(d), 6000), 2500) * (0.3 + 0.3 * np.sin(2 * np.pi * 0.7 * t) ** 2)
            * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.4)).astype(np.float32)

def wind(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 700) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.23 * t))
            * np.minimum(1, t / 0.8) * np.minimum(1, (d - t) / 0.8)).astype(np.float32)

def water(d):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 900) * 0.5 + hp_fast(lp_fast(noise(d), 3000), 1200) * 0.18
            * (0.6 + 0.4 * np.sin(2 * np.pi * 0.4 * t))).astype(np.float32)

def whoosh(d=0.5):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), 1500) * np.sin(np.pi * t / d) ** 2 * 0.6).astype(np.float32)

def sting():
    n = int(1.8 * SR); t = np.arange(n) / SR
    low = np.sin(2 * np.pi * 41 * t) * np.exp(-t * 1.6) * 1.1
    hit = lp_fast(noise(1.8), 800) * np.exp(-t * 5) * 0.7
    return (low + hit).astype(np.float32)

def tick():    # a leaf touching the planks
    n = int(0.09 * SR); t = np.arange(n) / SR
    return (hp_fast(noise(0.09), 2600) * np.exp(-t * 60) * 0.5 + np.sin(2 * np.pi * 900 * t) * np.exp(-t * 80) * 0.2).astype(np.float32)

F = lambda f: wn(f / 30)
# the traders walk up and stop at the edge (f34-96)
for k in range(6): place(sfx, step(), wn(1.13) + k * 0.58, 0.55 - k * 0.03)
place(sfx, whoosh(0.45), F(238), 0.22)                 # settle into the prayer two-shot
place(sfx, leaves(3.0), wn(10.45), 0.30)                   # "bertahun-tahun"
place(sfx, wind(4.6), wn(10.55), 0.16)
place(sfx, creak(0.55, 130), wn(12.90), 0.42)              # he leans in
place(sfx, creak(0.45, 165), wn(14.35), 0.30)              # …and loses his nerve
place(sfx, whoosh(0.8), wn(15.30), 0.40)                   # crane up over the standing bridge
place(sfx, water(3.4), wn(15.45), 0.22)
place(sfx, thunk(72, 0.55), wn(18.06), 0.85)               # "Kokoh." — solid as stone
place(sfx, sting(), wn(18.90), 0.55)                       # the twist
place(sfx, tick(), wn(20.30), 0.35)                        # one leaf lands; nobody else does

save("music.wav", music)
save("sfx.wav", sfx)
print("stems ok: music.wav sfx.wav  dur=%.2fs  music_end=%.2fs" % (DUR, MUSIC_END_N))
