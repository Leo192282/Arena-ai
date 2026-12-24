"""Efek suara + musik latar, semua disintesis di sini (tanpa sampel luar). Waktu diambil dari web/timeline.json.
python tools/bunyi.py  -> audio/out/sfx.wav, musik.wav, campur.wav (48 kHz stereo)"""
import json, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, lfilter, resample_poly
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); TL = json.load(open(f'{A}/web/timeline.json')); SR = 48000; N = int(TL['total'] * SR); O = f'{A}/audio/out'; os.makedirs(O, exist_ok=True)
rg = np.random.default_rng(7); AD = {a['adegan']: a for a in TL['adegan']}
def W(s, w, n=0): return [k['t0'] for k in AD[s]['kata'] if k['w'] == w][n]
T0 = lambda s: AD[s]['t0']; T1 = lambda s: AD[s]['t1']
tt = lambda d: np.arange(int(d * SR)) / SR
sm = lambda x: (lambda t: t * t * t * (t * (t * 6 - 15) + 10))(np.clip(x, 0, 1)); ramp = lambda t, a, b: np.clip((t - a) / (b - a), 0, 1); lerp = lambda a, b, k: a + (b - a) * k
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
nz = lambda d: rg.standard_normal(int(d * SR))
nrm = lambda x: x / (np.abs(x).max() + 1e-9)
def fade(x, a=0.004, b=0.01): n, m = max(1, int(a * SR)), max(1, int(b * SR)); x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
def sapu(d, f, q=1.6):
    """noise lewat filter SVF yang frekuensinya bergerak: f(t) fungsi vektor"""
    x = nz(d); g = np.tan(np.pi * np.clip(f(np.linspace(0, 1, len(x))), 30, 15000) / SR); k = 1 / q; a = b = 0.0; y = np.empty(len(x))
    for i in range(len(x)): gi = g[i]; h = 1 / (1 + gi * (gi + k)); v1 = h * (a + gi * (x[i] - b)); v2 = b + gi * v1; a = 2 * v1 - a; b = 2 * v2 - b; y[i] = v1
    return y
class Trek:
    def __init__(s): s.b = np.zeros((N + SR * 4, 2))
    def put(s, t, x, g=1.0, pan=0.0):
        i = int(t * SR)
        if i < 0: x = x[-i:]; i = 0
        x = x[:len(s.b) - i]; th = (pan + 1) * np.pi / 4; s.b[i:i + len(x), 0] += x * g * np.cos(th) * 1.414; s.b[i:i + len(x), 1] += x * g * np.sin(th) * 1.414
# ---------- bahan bunyi ----------
def whoosh(d=0.7, lo=300, hi=2600): u = np.linspace(0, 1, int(d * SR)); return nrm(sapu(d, lambda v: lo * (hi / lo) ** np.sin(np.pi * v ** 0.9)) * np.sin(np.pi * u) ** 1.6)
def pop(f=420, d=0.11): t = tt(d); return fade(np.sin(2 * np.pi * np.cumsum(f * (1 + 1.1 * np.exp(-((t - 0.03) / 0.03) ** 2) + t * 2.5)) / SR) * np.exp(-t * 38), 0.002)
def bel(f=880, d=1.4, k=3.6): t = tt(d); return fade(sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * k * q) for r, a, q in [(1, 1, 1), (2.0, .45, 1.6), (3.01, .22, 2.4), (5.4, .1, 5)]), 0.002, 0.05) / 1.6
def kilau(fs, dt=0.055, d=1.1): x = np.zeros(int((d + dt * len(fs)) * SR)); [x.__setitem__(slice(int(i * dt * SR), int(i * dt * SR) + int(d * SR)), x[int(i * dt * SR):int(i * dt * SR) + int(d * SR)] + bel(f, d, 5)) for i, f in enumerate(fs)]; return nrm(x)
def buk(f=95, d=0.22): t = tt(d); return nrm(np.sin(2 * np.pi * np.cumsum(f * (0.6 + 0.8 * np.exp(-t * 30))) / SR) * np.exp(-t * 22) + 0.35 * lp(nz(d), 900) * np.exp(-t * 60) * 3)
def halaman(d=0.42): t = tt(d); e = sum(a * np.exp(-((t - c) / w) ** 2) for c, w, a in [(0.05, .03, .6), (0.15, .05, 1), (0.25, .03, .7), (0.33, .02, .5)]); return fade(nrm(bp(nz(d), 1800, 7500) * e * (0.6 + 0.4 * np.abs(lp(nz(d), 60)) * 8)))
def klik(f=2200, d=0.05): t = tt(d); return nrm(np.sin(2 * np.pi * f * t) * np.exp(-t * 160) + 0.6 * bp(nz(d), 1500, 6000) * np.exp(-t * 220))
def langkah(): d = 0.13; t = tt(d); return nrm(lp(nz(d), 420) * np.exp(-t * 45) * 4 + 0.25 * bp(nz(d), 1200, 3500) * np.exp(-t * 70))
def kapur(d): t = tt(d); return fade(nrm(bp(nz(d), 2400, 6200) * (0.55 + 0.45 * np.sin(2 * np.pi * 27 * t + 2 * np.sin(9 * t))) * np.sin(np.pi * t / d) ** 0.4), 0.01, 0.02)
def setrum(d=0.45): t = tt(d); f = lerp(90, 1400, sm(t / d)); s = np.sin(2 * np.pi * np.cumsum(f) / SR + 3 * np.sin(2 * np.pi * 120 * t)); return fade(nrm(s * np.exp(-t * 5) + 0.5 * bp(nz(d), 2500, 9000) * np.exp(-t * 14) * (np.sin(2 * np.pi * 55 * t) > 0)), 0.003, 0.05)
def semut(d): return fade(nrm(bp(nz(d), 900, 8000)), 0.03, 0.08)
def ui(f, d=0.12): t = tt(d); return fade((np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 26), 0.002)
def dengung(d, f=60): t = tt(d); return fade(sum(a * np.sin(2 * np.pi * f * h * t) for h, a in [(1, .5), (2, 1), (4, .4), (6, .2)]) / 2, 0.25, 0.4)
def boing(): t = tt(0.55); return fade(np.sin(2 * np.pi * np.cumsum(190 * (1 + 0.28 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 4)) * (1 - 0.35 * t)) / SR) * np.exp(-t * 6.5), 0.004, 0.05)
def putar(ta, tb, w, lubang=24):
    """cakram berputar: desir + detak lubang, mengikuti kecepatan w(t) rad/s yang sama dengan animasi"""
    t = ta + tt(tb - ta); v = w(t); ph = np.cumsum(v) / SR * lubang / (2 * np.pi); c = np.where(np.diff(np.floor(ph), prepend=0) > 0)[0]; im = np.zeros(len(t)); im[c] = 1; kd = klik(1500, 0.03); tick = np.convolve(im, kd)[:len(t)]; hz = np.clip(v / 6, 0, 1.6); des = bp(nz(tb - ta), 180, 750) * hz * (0.75 + 0.25 * np.sin(np.cumsum(v) / SR)); return fade(tick * 0.28 * np.clip(v / 2, 0, 1) + des * 0.55, 0.3, 0.3)
X = Trek(); P = X.put
# ---------- perpindahan adegan, buku, caption ----------
C5 = [523.25, 659.25, 783.99, 987.77, 1318.5]
for s in range(1, 8):
    P(T1(s) - 0.5, whoosh(1.05, 260, 3400), 0.26); P(T1(s) - 0.42, kilau(C5, 0.06), 0.075, 0.2)
for s in range(2, 8): P(T1(s) - 1.25, whoosh(0.35, 500, 1500), 0.06, 0.3); P(T1(s) - 0.95, halaman(), 0.2, 0.25); P(T0(s) + 0.42, halaman(0.3), 0.09, 0.25); P(T0(s) + 0.62, buk(120), 0.17, 0.25)
CAP = [W(1, 'Sekarang'), W(1, 'cakram'), W(2, '1884,') + .05, W(2, 'Paul'), W(2, 'Ide'), W(3, '1926,') + .1, W(3, 'John'), W(3, 'gambar', 1), W(4, 'Philo'), W(4, '1927') + .25, W(4, 'Vladimir'), W(4, 'sistem'), W(5, '1936,') + .1, W(5, 'BBC'), W(5, 'elektronik') - .1, W(6, 'Warna') + .05, W(6, 'NTSC') - .05, W(6, '1953') + .05, W(7, 'layar') + .05, W(7, 'smart'), W(7, 'streaming,'), W(8, 'banyak'), W(8, 'terus')]
for i, t in enumerate(CAP): P(t, pop(400 + 45 * (i % 4)), 0.15)
for t in [W(2, '1884,') + .05, W(3, '1926,') + .1, W(4, '1927') + .25, W(5, '1936,') + .1, W(6, '1953') + .05]: P(t + 0.02, bel(1046.5, 1.2, 4.5), 0.055)
# ---------- 1. kamar ----------
P(0.45, whoosh(0.3, 500, 1800), 0.07, -0.3); P(0.75, whoosh(0.28, 500, 1600), 0.05, -0.2); P(W(1, 'Sekarang') + 0.0, whoosh(0.35, 400, 2000), 0.08, -0.5)
P(2.45, ui(784), 0.09, -0.6); P(3.45, ui(988), 0.09, -0.6); P(4.5, ui(1175), 0.09, -0.6); P(W(1, 'layar'), semut(0.9), 0.03, 0.6); P(W(1, 'nggak') - .05, whoosh(0.25, 400, 1200), 0.05); P(W(1, 'nggak') + .25, whoosh(0.25, 400, 1200), 0.05)
P(W(1, 'datar.') + 0.6, whoosh(0.3, 500, 1700), 0.1, 0.2); P(W(1, 'datar.') + 0.78, pop(300), 0.1, 0.2); P(W(1, 'dari', 1) - 0.15, halaman(0.5), 0.26); P(W(1, 'cakram') - 0.1, putar(0, 1.7, lambda t: 5 + 0 * t), 0.16); P(W(1, 'cakram') + 0.05, kilau([783.99, 987.77, 1174.7, 1568]), 0.06)
# ---------- 2. Nipkow ----------
wN = lambda t: lerp(lerp(1.3, 3.4, sm(ramp(t, W(2, 'Saat') - .4, W(2, 'Saat') + .8))), 0, sm(ramp(t, W(2, 'tapi') + .2, W(2, 'membuat') + .4)))
P(T0(2) + 0.2, putar(T0(2) + .2, W(2, 'membuat') + .5, wN), 0.3); a, b = W(2, 'membaca') - .55, W(2, 'Ide') - .1
for i in range(14): d = (b - a) / 14; P(a + i * d, kapur(d * 0.86), 0.055, lerp(-0.1, 0.3, i / 14))
P(b + 0.03, bel(1318.5, 1.1, 4), 0.07); P(W(2, 'belum') - .05, boing(), 0.13, -0.2)
for k in range(9): P(T0(2) + 0.9 + k * 1.0, klik(1900 if k % 2 else 1500, .04), 0.028, 0.5)
# ---------- 3. Baird ----------
P(T0(3) + 0.2, putar(T0(3) + .2, T1(3) - .3, lambda t: 5.4 + 0.3 * np.sin(t * 2), 12), 0.2, -0.15); P(W(3, 'gambar') - .38, setrum(), 0.13); P(W(3, 'gambar') - .3, dengung(T1(3) - W(3, 'gambar') - .2, 50), 0.035); P(T0(3) + .3, semut(W(3, 'gambar') - T0(3) - .6), 0.018)
for k in range(10): P(W(3, 'berkedip,') - .1 + k * 0.085, klik(900, .03), 0.05 * (1 if k % 2 else .6))
P(W(3, 'bergerak') + .05, kilau([659.25, 783.99, 987.77]), 0.06); P(W(3, 'bergerak,') + .1, kilau([783.99, 987.77, 1174.7, 1568], .07), 0.085)
# ---------- 4. elektronik ----------
wM = lambda t: lerp(4.2, 0, sm(ramp(t, W(4, 'punya') - .1, W(4, 'Karena') + .1))) * (1 + .35 * np.sin(t * 19) * ramp(t, W(4, 'punya') - .2, W(4, 'batas.')))
P(T0(4) + .2, putar(T0(4) + .2, W(4, 'Karena') + .2, wM, 20), 0.34)
for k in range(9): P(W(4, 'punya') + k * 0.12, klik(500 + 90 * (k % 3), .05), 0.1 * (1 - k / 12), 0.1 * (-1) ** k)
P(W(4, 'Karena') - .1, boing(), 0.1); P(W(4, 'Philo') + .3, dengung(W(4, 'Sementara') - W(4, 'Philo'), 60), 0.03, -0.3); P(W(4, 'gambar') - .12, setrum(0.6), 0.17); P(W(4, 'gambar') + .3, bel(1174.7, 1.6, 3), 0.08); t = tt(3.0); P(W(4, 'gambar') + .25, fade(np.sin(2 * np.pi * 440 * t) * (0.8 + .2 * np.sin(2 * np.pi * 6 * t)), .2, 1.2), 0.012)
P(W(4, 'Vladimir') + .3, dengung(T1(4) - W(4, 'Vladimir') - .5, 60), 0.03, 0.3); P(W(4, 'penerima') - .1, setrum(0.5), 0.12, 0.2); P(W(4, 'penerima') + .35, kilau([659.25, 880, 1046.5]), 0.06, 0.2)
# ---------- 5. BBC ----------
wB = lambda t: lerp(8, 0, sm(ramp(t, W(5, 'kemudian') - .5, W(5, 'sistem') + .95))); a, b = W(5, 'kemudian') + .1, W(5, 'sistem') + .95
P(T0(5) + .2, putar(T0(5) + .2, b, wB, 22), 0.17); P(W(5, 'BBC') - .02, kilau([523.25, 659.25, 783.99], .16, 1.5), 0.09); P(W(5, 'resolusi') - .1, semut(2.4), 0.022, .4)
d = b - a; t = tt(d); P(a, fade(nrm(lp(nz(d), 160, 3)) * np.sin(np.pi * t / d) ** .7, .05, .1), 0.3)
for k in range(12): P(a + d * (.5 - .5 * np.cos(np.pi * (k + .5) / 12)), klik(700, .05), 0.07)
P(b - .04, buk(80, .3), 0.3); P(b + .05, setrum(.3), 0.07, .4); P(b + .22, kilau([783.99, 987.77, 1318.5]), 0.08, .3); P(W(5, 'kamera,'), klik(1200, .06), 0.12, .1); P(W(5, 'kamera,') + .1, ui(1318), 0.06, .1); P(W(5, 'studio,') - .02, bel(880, .8, 6), 0.04)
# ---------- 6. warna ----------
P(W(6, 'Setelah') - .1, semut(W(6, 'NTSC') - W(6, 'Setelah') + .1), 0.05, -.2); P(W(6, 'percobaan,') + .1, setrum(.3), 0.06, -.2)
for k in range(5): P(W(6, 'Setelah') + .2 + k * .38, klik(1000 + 130 * k, .05), 0.09, -.3)
P(W(6, 'NTSC') - .02, kilau([523.25, 659.25, 783.99, 1046.5], .07), 0.1, -.1); P(W(6, 'disetujui') + .3, buk(110, .25), 0.22); P(W(6, 'bisa') + .25, ui(880, .2), 0.1, -.4); P(W(6, 'bisa') + .42, ui(880, .2), 0.1, .4)
for k in range(7): P(W(6, 'TV') + .1 + k * .33, ui([523, 659, 784][k % 3], .1), 0.035, -.4 if k % 2 else .4)
P(W(6, 'menggabungkan'), whoosh(.5, 400, 1800), 0.07); P(W(6, 'gambar') + .2, kilau([659.25, 783.99, 987.77]), 0.06)
# ---------- 7. modern ----------
def jalan(a, b, t0, t1, pan):
    u = np.linspace(0, 1, 2000); D = abs(b - a); d = D * np.where(u < .5, 2 * u * u * .6 + u * .4, 1 - (2 * (1 - u) ** 2 * .6 + (1 - u) * .4))
    for k in range(int(D / .25)): P(t0 + (t1 - t0) * u[np.searchsorted(d, min(D * .98, .12 + k * .25))], langkah(), 0.16 if k % 2 else 0.13, pan)
P(W(7, 'TV') - .1, whoosh(.3, 500, 1800), 0.07, -.3); P(T0(7) + .8, dengung(3.0, 60), 0.025, -.4); P(W(7, 'besar'), semut(.5), 0.02, -.4)
jalan(-.5, .66, W(7, 'perlahan') + .1, W(7, 'datar') + .1, 0); jalan(.66, 1.93, W(7, 'LED.') + .25, W(7, 'TV', 1) + .15, .15); P(W(7, 'datar') + .25, whoosh(.3, 500, 2200), 0.07, -.2); P(W(7, 'LCD'), ui(988), 0.05); P(W(7, 'LED.'), ui(1175), 0.05)
for w, fs in [('aplikasi,', [784, 988, 1175]), ('streaming,', [880, 1046.5, 1318]), ('internet.', [988, 1175, 1568])]: [P(W(7, w) + .02 + i * .09, ui(f), 0.075, -.15) for i, f in enumerate(fs)]
P(W(7, 'berubah') - .5, whoosh(.9, 260, 1900), 0.13); P(W(7, 'intinya') - .1, ui(523, .25), 0.08); P(W(7, 'intinya') + .02, ui(784, .25), 0.08)
for i, w in enumerate(['kamera', 'sinyal,', 'layar,', 'program.']): P(W(7, w) - .04, bel([659.25, 783.99, 987.77, 1318.5][i], 1.0, 4.5), 0.1, -.1); P(W(7, w) - .04, pop(420 + 70 * i), 0.09, -.1)
# ---------- 8. penutup ----------
for i, t in enumerate([W(8, 'Nipkow,') + .05, W(8, 'Baird,') + .02, W(8, 'Farnsworth') + .05, W(8, 'Zworykin,') + .05, W(8, 'banyak') + .05, W(8, 'insinyur') + .15, W(8, 'penyiaran') + .25]):
    x = [-.5, -.35, -.18, .18, 0, .35, .5][i]; f = [523.25, 587.33, 659.25, 783.99, 880, 987.77, 1046.5][i]; P(t - .1, pop(340 + 40 * i), 0.17, x); P(t - .06, whoosh(.32, 600, 2200), 0.05, x); P(t + .48, bel(f, .9, 5.5), 0.085, x); P(t + .48, buk(170, .12), 0.09, x)
c = W(8, 'semuanya') - .1; P(c, halaman(.4), 0.14); P(c + .5, buk(105), 0.24); g = W(8, 'saja.') + .1; P(g, whoosh(.35, 500, 2000), 0.1, -.2); P(g + .34, kilau([783.99, 1046.5, 1318.5, 1568], .05), 0.12, -.1); P(W(8, 'saja.') + .8, buk(90, .3), 0.2); P(W(8, 'saja.') + .78, whoosh(.6, 300, 2600), 0.12)
for i in range(3): P(W(8, 'saja.') + .87 + i * .14, pop(420 + 80 * i), 0.13)
# ---------- musik latar ----------
M = Trek(); hz = lambda m: 440 * 2 ** ((m - 69) / 12); mem = {}
def cache(f):
    def g(*a):
        if (f.__name__, a) not in mem: mem[(f.__name__, a)] = f(*a)
        return mem[(f.__name__, a)]
    return g
@cache
def petik(m, d=1.6, br=0.5):
    f = hz(m); L = SR / f - 0.5; n = int(L); fr = L - n; e = lp(rg.uniform(-1, 1, n + 2), 1200 + 5200 * br); x = np.zeros(int(d * SR)); x[:len(e)] = e; g = 0.996 ** (220 / f) if f > 220 else 0.9965; c = np.zeros(n + 3); c[0] = 1; c[n] -= g * .5 * (1 - fr); c[n + 1] -= g * .5; c[n + 2] -= g * .5 * fr; return fade(nrm(lfilter([1], c, x)), .002, .3)
@cache
def marimba(m, d=0.9): f = hz(m); t = tt(d); return fade(np.sin(2 * np.pi * f * t) * np.exp(-t * 6.5) + .32 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 20) + .1 * np.sin(2 * np.pi * f * 9.6 * t) * np.exp(-t * 55), .002, .1)
@cache
def musikbox(m, d=1.6): f = hz(m); t = tt(d); return fade(np.sin(2 * np.pi * f * t) * np.exp(-t * 3.6) + .4 * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t * 7) + .15 * np.sin(2 * np.pi * f * 6.2 * t) * np.exp(-t * 22), .002, .2)
@cache
def bas(m, d=0.6): f = hz(m); t = tt(d); return fade(np.tanh(1.4 * (np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t))) * np.exp(-t * 3.2), .006, .08)
@cache
def pad(ms, d): t = tt(d); x = sum(np.sin(2 * np.pi * hz(m) * c * t + p) + .35 * np.sin(4 * np.pi * hz(m) * c * t) for m in ms for c, p in [(1.0015, 0), (.9985, 1.3)]); return fade(x / len(ms) / 2, d * .25, d * .3)
@cache
def topi(d=0.05): t = tt(d); return nrm(hp(nz(d), 7000) * np.exp(-t * 90))
@cache
def kik(): t = tt(.2); return fade(np.sin(2 * np.pi * np.cumsum(48 + 90 * np.exp(-t * 40)) / SR) * np.exp(-t * 16), .002)
@cache
def jentik(): d = .12; t = tt(d); return nrm(bp(nz(d), 1400, 3800) * np.exp(-t * 55))
CH = {'C': (48, 0, 4, 7), 'Am': (45, 0, 3, 7), 'F': (41, 0, 4, 7), 'G': (43, 0, 4, 7), 'Dm': (50, 0, 3, 7), 'Em': (40, 0, 3, 7), 'A7': (45, 0, 4, 10), 'D7': (50, 0, 4, 10), 'G7': (43, 0, 4, 10), 'Bb': (46, 0, 4, 7), 'Gm': (43, 0, 3, 7)}
SEC = [(1, 'C Am F G C', 'santai'), (2, 'Am F C G Am F C G', 'kotak'), (3, 'C A7 D7 G7 C A7 G7', 'stride'), (4, 'Am Am F G Am F C G F G', 'arp'), (5, 'F Bb C F Dm Gm C F', 'mars'), (6, 'C Em F G C Em F G', 'cerah'), (7, 'Am F C G Am F C G', 'pop'), (8, 'C G Am F C G Am F G C', 'hangat')]
MEL = {'santai': [(0, 0), (1.5, 1), (2, 2), (3.5, 1)], 'kotak': [(0, 2), (1, 1), (1.5, 0), (2.5, 1), (3, 2)], 'cerah': [(0, 0), (.5, 1), (1.5, 2), (2.5, 1), (3, 2), (3.5, 3)], 'hangat': [(0, 2), (1.5, 1), (2.5, 0), (3, 1)]}
for s, pr, gy in SEC:
    pr = pr.split(); a, b = T0(s), T1(s); B = (b - a) / len(pr); q = B / 4
    for i, c in enumerate(pr):
        r, *iv = CH[c]; t0 = a + i * B; at = lambda x: t0 + x * q; tri = [60 + ((r + v - 60) % 12) for v in iv]; tri.sort(); up = tri + [tri[0] + 12]; akhir = s == 8 and i == len(pr) - 1
        if s in (1, 4, 8) or gy == 'kotak': M.put(t0, pad(tuple(tri), round(B * 1.15, 3)), .10 if s != 4 else .13)
        if akhir: [M.put(t0 + j * .09, petik(m, 3.0), .2, -.3 + j * .15) for j, m in enumerate([48, 55, 60, 64, 67, 72])]; M.put(t0, bas(36, 1.6), .2); continue
        if gy in MEL: [M.put(at(x), (musikbox if gy in ('kotak', 'hangat') else marimba)(up[k] + 12), .13 if gy != 'kotak' else .11, .25) for x, k in MEL[gy] if not (i % 4 == 3 and x > 2.4)]
        if gy in ('santai', 'cerah', 'hangat'): [M.put(at(x), petik(tri[j % 3], 1.2), .13, -.3) for j, x in enumerate([0, .5, 1, 1.5, 2, 2.5, 3, 3.5])] if gy != 'santai' else [M.put(at(x) + j * .012, petik(m, .9), .1, -.3) for x in (1, 3) for j, m in enumerate(tri)]
        if gy == 'kotak': [M.put(at(x), petik(r + 12 + v, 1.6, .3), .1, -.2) for x, v in [(0, 0), (1, 7), (2, 12), (3, 7)]]
        if gy == 'stride': [M.put(at(x), bas(r - 12 + v, .35), .2) for x, v in [(0, 0), (2, 7 if r > 41 else 12)]]; [M.put(at(x), petik(m, .4, .7), .09, -.2) for x in (1, 3) for m in tri]; [M.put(at(x), marimba(up[k] + 12, .5), .14, .25) for x, k in [(0, 0), (.67, 1), (1, 2), (2, 3), (2.67, 2), (3, 1)][:6 if i % 2 == 0 else 4]]
        if gy == 'arp': [M.put(at(j * .5), petik(([*tri, tri[0] + 12, tri[1] + 12, tri[0] + 12, tri[2], tri[1]])[j] + (12 if i > 4 else 0), .8, .8), .105, .35 * np.sin(j)) for j in range(8)]; [M.put(at(x), topi(), .03, .3) for x in (1, 3)] if i > 3 else None
        if gy == 'mars': [M.put(at(x), bas(r - 12 + v, .4), .2) for x, v in [(0, 0), (2, 7 if r < 46 else -5)]]; [M.put(at(x), petik(m, .5, .6), .085, -.25) for x in (1, 3) for m in tri]; [M.put(at(x), marimba(up[k] + 12, .7), .13, .25) for x, k in [(0, 2), (1, 2), (1.5, 3), (2, 2), (3, 1)][:5 if i % 2 == 0 else 3]]; [M.put(at(x), jentik(), .035) for x in (1, 3)]
        if gy in ('santai', 'arp', 'cerah', 'pop', 'hangat', 'kotak'): [M.put(at(x), bas(r - 12 if r > 43 else r, .7), .17) for x in ((0, 2.5) if gy in ('cerah', 'pop') else (0,))]
        if gy in ('cerah', 'pop'): [M.put(at(x), kik(), .2) for x in (0, 2)]; [M.put(at(x), jentik(), .06, .1) for x in (1, 3)]; [M.put(at(x + .5), topi(), .035, .3) for x in range(4)]
        if gy == 'pop': [M.put(at(x), petik(m, .5, .9), .07, -.3) for x in (.5, 1.5, 2.5, 3.5) for m in tri]; [M.put(at(x), marimba(up[k] + 12, .6), .12, .3) for x, k in [(0, 0), (.75, 2), (1.5, 1), (2.25, 3), (3, 2)]]
# ---------- gema ringan & campuran ----------
def gema(x, w, d=0.9): n = int(d * SR); e = np.exp(-np.arange(n) / SR * 6.5); from scipy.signal import fftconvolve; r = np.stack([fftconvolve(x[:, c], hp(lp(rg.standard_normal(n), 5200), 250) * e)[:len(x)] for c in (0, 1)], 1); return x + r * w
X.b = gema(X.b, .011); M.b = gema(M.b, .012); v, sr = sf.read(f'{A}/audio/voice_master.wav'); v = resample_poly(v, SR, sr); V = np.zeros(N); V[:min(N, len(v))] = v[:N]
e = np.sqrt(np.maximum(lp(V ** 2, 6, 1), 0)); k = np.clip(e / .06, 0, 1); from scipy.ndimage import maximum_filter1d, uniform_filter1d; k = uniform_filter1d(maximum_filter1d(k, int(.35 * SR)), int(.3 * SR))
mus = M.b[:N] * (1 - .42 * k)[:, None]; fx = X.b[:N] * (1 - .22 * k)[:, None]; f0 = np.minimum(1, np.arange(N) / SR / .8) * np.minimum(1, (N - np.arange(N)) / SR / 1.2); mus *= f0[:, None]; fx *= np.minimum(1, (N - np.arange(N)) / SR / .15)[:, None]
GM, GX = float(os.environ.get('GM', .56)), float(os.environ.get('GX', 1.3)); mus *= GM; fx *= GX; mix = V[:, None] + mus + fx
db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9); bic = k > .8; print(f'suara {db(V[bic]):.1f} dB | musik saat bicara {db(mus[bic]):.1f} | efek saat bicara {db(fx[bic]):.1f} | musik di jeda {db(mus[k < .1]):.1f} | efek di jeda {db(fx[k < .1]):.1f} | puncak efek {np.abs(fx).max():.2f} musik {np.abs(mus).max():.2f} campur {np.abs(mix).max():.2f}')
for n, x in [('sfx', fx), ('musik', mus), ('campur', mix)]: sf.write(f'{O}/{n}.wav', x / max(1, np.abs(x).max() / .98), SR, subtype='PCM_16')
