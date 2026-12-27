"""Efek suara + musik latar, semua disintesis di sini (tanpa sampel luar). Waktu dari web/timeline.json, volume turun saat Leo bicara.
python tools/bunyi.py -> audio/out/sfx.wav, musik.wav, campur.wav (48 kHz stereo). GM = gain musik, GX = gain efek."""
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
# ---------- bahan khusus video ini ----------
def mesin(d, f=70): t = tt(d); u = t / d; g = np.exp(-((u - .5) / .2) ** 2); dp = f * (1.07 - .14 * sm(ramp(u, .35, .65))); return fade(nrm((.6 * lp(nz(d), 700) * 3 + sum(np.sin(2 * np.pi * np.cumsum(dp * h) / SR) / h for h in (1, 2, 3, 5)) * .5) * g), .05, .1)
def klakson(d=.32): t = tt(d); return fade(np.tanh(1.5 * sum(np.sin(2 * np.pi * f * t) + .5 * np.sin(4 * np.pi * f * t) for f in (349, 440))) * .7, .015, .06)
def dering(d=.9): t = tt(d); return fade(nrm(sum(a * np.sin(2 * np.pi * f * t) for f, a in [(1180, 1), (1420, .8), (2650, .3)]) * (.35 + .65 * (np.sin(2 * np.pi * 21 * t) > 0)) * np.minimum(1, (d - t) * 6)), .004, .1)
def dtmf(k, d=.1): t = tt(d); a, b = [(697, 1209), (770, 1336), (852, 1477), (941, 1336), (697, 1477), (770, 1209), (852, 1336)][k % 7]; return fade(.5 * (np.sin(2 * np.pi * a * t) + np.sin(2 * np.pi * b * t)), .004, .012)
def nada(f0, f1, d): t = tt(d); f = f0 * (f1 / f0) ** (t / d); return fade(np.sin(2 * np.pi * np.cumsum(f) / SR) * (.7 + .3 * np.sin(2 * np.pi * 9 * t)), .03, .08)
def ketik(): t = tt(.05); return nrm(bp(nz(.05), 1100, 4200) * np.exp(-t * 130) + .5 * np.sin(2 * np.pi * 240 * t) * np.exp(-t * 110))
def getar(d): t = tt(d); return fade(nrm(np.tanh(2 * np.sin(2 * np.pi * 145 * t)) * (np.sin(2 * np.pi * 2.6 * t) > -.3) + .1 * lp(nz(d), 900)), .01, .04)
def tepuk(d, n):
    x = np.zeros(int((d + .1) * SR))
    for _ in range(n): c = bp(nz(.04), 900 + 500 * rg.random(), 3600) * np.exp(-tt(.04) * 120); u = rg.random() ** .8; i = int(u * d * SR); x[i:i + len(c)] += c * (.4 + .6 * rg.random()) * (1 - u) ** .7
    return nrm(x)
def ruangan(d, f): return fade(nrm(lp(nz(d), f, 2)), .6, .6)
def kayu(): return nrm(np.concatenate([buk(150, .14), buk(110, .3)]) + .5 * np.concatenate([bp(nz(.14), 600, 3000) * np.exp(-tt(.14) * 40), bp(nz(.3), 500, 2600) * np.exp(-tt(.3) * 26)]))
def bola(f=1): return nrm(sum(a * np.sin(2 * np.pi * h * f * tt(.5)) * np.exp(-tt(.5) * k) for h, a, k in [(1480, 1, 9), (2220, .5, 12), (2960, .3, 18)]))
X = Trek(); P = X.put; C5 = [523.25, 659.25, 783.99, 987.77, 1318.5]
# ---------- perpindahan, buku, caption ----------
tN = W(1, 'New') + .12; P(tN - .5, whoosh(1.05, 260, 3400), .12); P(tN - .42, kilau(C5, .06), .05, .2)
for s in range(2, 8): P(T1(s) - .5, whoosh(1.05, 260, 3400), .24); P(T1(s) - .42, kilau(C5, .06), .07, .2); P(T1(s) - 1.25, whoosh(.35, 500, 1500), .06, .3); P(T1(s) - .95, halaman(), .18, .25)
for s in range(3, 8): P(T0(s) + .42, halaman(.3), .09, .25); P(T0(s) + .62, buk(120), .16, .25)
P(T0(2) - .3, whoosh(.55, 300, 1700), .1); P(tN + .42, halaman(.3), .09, .25); P(tN + .62, buk(120), .16, .25)
CAP = [W(1, 'Sekarang'), W(1, 'mirip'), W(2, 'Martin'), W(2, 'Joel'), W(2, 'aku'), W(3, 'DynaTAC'), W(3, '1983'), W(3, '30'), W(4, 'Nokia'), W(4, 'SMS.'), W(5, 'IBM'), W(5, 'sentuh,'), W(6, 'iPhone'), W(6, 'App'), W(6, 'Android'), W(7, 'prosesor,'), W(7, 'RAM,'), W(7, 'baterai'), W(7, 'sensor'), W(8, 'banyak'), W(8, 'batanya,') - .75, W(8, 'semua')]
for i, t in enumerate(CAP): P(t, pop(400 + 45 * (i % 4)), .13)
for t in [W(2, '1973,'), W(3, '1983'), W(4, '1992.'), W(5, '1994,'), W(6, '2007,')]: P(t + .02, bel(1046.5, 1.2, 4.5), .055)
# ---------- 1. kamar ----------
P(.45, whoosh(.3, 500, 1800), .07, -.3); P(.78, whoosh(.28, 500, 1600), .05, -.2); P(W(1, 'Sekarang') + .15, whoosh(.35, 400, 2000), .08, .4); P(W(1, 'Sekarang') + .5, kilau([783.99, 1046.5]), .05, .4)
P(W(1, 'langsung') + .05, ui(988, .2), .1, .3); P(W(1, 'langsung') + .15, ui(1318, .2), .1, .3); P(W(1, 'dicek,') + .1, ui(988, .2), .08, .3); P(W(1, 'dicek,') + .2, ui(1318, .2), .08, .3)
for k in range(4): P(W(1, 'dicek,') - .3 + k * .22, klik(1700, .03), .03, .3)
P(W(1, 'Tapi') + .1, whoosh(.25, 500, 1500), .05); b = W(1, 'HP', 1); P(b + .05, whoosh(.3, 400, 1500), .07, -.4); P(b + .28, buk(150, .16), .14, -.4)
n = W(1, 'nggak'); P(n + .14, buk(125, .16), .17, -.1); P(n + .5, buk(115, .16), .17, -.1); P(W(1, 'kantong.') + .15, boing(), .1, -.1); P(W(1, 'Bentuknya') + .1, whoosh(.32, 400, 1700), .08, -.4)
b = W(1, 'bata.') + .34; P(b, whoosh(.5, 400, 3000), .13, -.4); P(b + .26, kilau([783.99, 987.77, 1318.5, 1568], .05), .11, -.4); P(W(1, 'Yuk,') + .2, buk(150, .14), .1, -.4); P(W(1, 'Yuk,') + .1, whoosh(.3, 500, 1700), .08, .2)
P(W(1, 'mundur') + .02, halaman(.5), .24); P(W(1, 'jalanan') - .02, halaman(.55), .16)
for i in range(6): P(W(1, 'jalanan') + .06 + i * .07, pop(360 + 60 * i, .08), .08, (-1) ** i * .2)
# ---------- Manhattan: deru kota tipis, mobil lewat, langkah, telepon ----------
d = W(2, 'Joel') - .14 - tN; P(tN, ruangan(d, 260), .06); a = W(2, 'dan') - .06; P(a, ruangan(T1(2) - a, 260), .06); P(tN + .3, klakson(.16), .035, .5); P(tN + .52, klakson(.3), .035, .5)
for t, pa, f in [(tN + .1, -.4, 74), (T0(2) + 1.2, .4, 66), (T0(2) + 3.4, -.4, 80), (T0(2) + 6.2, .4, 70), (T0(2) + 9.6, -.3, 62), (a + .6, .4, 72), (a + 2.6, -.4, 78)]: P(t, mesin(2.3, f), .09, pa)
P(W(2, 'waktu') + .1, klakson(.2), .02, -.7)
t = T0(2) + .1; k = 0
while t < W(2, 'berdiri') + .3: P(t, langkah(), .13, lerp(-.5, -.1, k / 12)); t += .37; k += 1
P(W(2, 'prototipe') - .1, whoosh(.3, 400, 1600), .07); P(W(2, 'prototipe') + .02, kilau([783.99, 987.77, 1318.5]), .07); P(W(2, 'Timnya') + .12, pop(330), .12, .4)
b0, b1 = W(2, 'sembilan') + .4, W(2, 'bikinnya.')
for i in range(8): P(b0 + (b1 - b0) * i / 8, halaman(.24), .1 + .008 * i, .4)
P(b1 + .1, whoosh(.3, 500, 2000), .07, .4); m = W(2, 'menelepon')
for i in range(7): P(m - .42 + i * .105, dtmf(i), .055, -.2)
J = W(2, 'Joel') - .14; P(J - .02, whoosh(.3, 500, 2400), .09); P(J - .55, dering(.5), .05, .1); P(J + .02, dering(.42), .085, -.3); P(J + .42, klik(900, .07), .16, -.3); P(J + .45, buk(160, .12), .1, -.3); P(a - .1, whoosh(.3, 500, 2400), .09)
P(W(2, 'aku') - .02, kilau([659.25, 783.99, 1046.5]), .06); P(W(2, 'sungguhan.') + .1, bel(783.99, 1.2, 4), .05)
# ---------- 3. toko 1983 ----------
bk = W(3, 'datang.') + .02; t = T0(3) + .55; k = 0
while t < bk - .1: P(t, klik(1900 if k % 2 else 1500, .035), .06, .2); u = (t - T0(3)) / (bk - T0(3)); t += lerp(.22, .1, min(1, u * 2)) if u < .8 else .17; k += 1
P(bk - .06, kayu(), .18); P(bk + .02, kilau([523.25, 659.25, 783.99, 1046.5], .06), .11); P(W(3, '8000X') + .1, bel(1568, .9, 5), .045)
h = W(3, 'seharga') + .1; P(h, whoosh(.3, 500, 2000), .09, .1); P(h + .24, klik(1300, .06), .14, .1); P(h + .3, bola(), .1, .1); P(h + .42, bola(1.335), .1, .1); P(W(3, '3.995') + 1.3, boing(), .07, .3)
g = W(3, 'Beratnya') + .28; P(g, whoosh(.45, 200, 900), .12, .1); P(W(3, 'hampir') + .1, buk(70, .3), .16, .1); P(W(3, 'satu') + .1, buk(64, .3), .14, .1); q0, q1 = W(3, 'cuma'), W(3, 'ngobrol,') + .3; P(q0, nada(720, 190, q1 - q0), .035, -.4)
for i in range(3): P(q1 + i * .16, ui(520, .11), .08, -.4)
P(W(3, 'nge-charge-nya') + .05, buk(130, .18), .17); q0, q1 = W(3, 'sepuluh', 1) - .1, W(3, 'jam.') + .55; P(q0, nada(200, 860, q1 - q0), .035, -.4)
for i in range(9): P(q0 + (q1 - q0) * i / 9, klik(1900 if i % 2 else 1500, .035), .06, .2)
P(q1, kilau([659.25, 987.77, 1318.5]), .09, -.4); P(W(3, 'dari') - .02, whoosh(.4, 400, 1500), .07); u0, u1 = W(3, 'sini,') - .05, W(3, 'mulai')
for i in range(14): P(u0 + (u1 - u0) * i / 14, pop(300 + 34 * i, .08), .075, .5 * np.sin(i * 2.4))
P(u1, kilau(C5, .055), .1); P(W(3, 'dibuka.') + .05, bel(1046.5, 1.2, 4), .05)
# ---------- 4. SMS ----------
P(T0(4) + .3, semut(1.2), .012); P(W(4, 'Nokia') - .02, kilau([659.25, 783.99, 1046.5]), .08); P(W(4, 'jadi') + .1, dengung(W(4, 'Sinyalnya') - W(4, 'jadi') - .2, 52), .03, .2)
for i in range(5): P(W(4, 'diproduksi') - .1 + i * .32, klik(620, .06), .07, .4 - .2 * i)
for i in range(13): P(W(4, 'Sinyalnya') + .1 + i * .115, ui([880, 1174.7, 1318.5][i * i % 3], .06), .04, lerp(0, .6, i / 13))
tk, kr = W(4, 'Pesan') + .35, W(4, 'ke', 1) - .05; sp = W(4, 'isinya') + .12
for i in range(15): P(tk + (kr - .35 - tk) * (i + .5) / 15, ketik(), .13 + .03 * (i % 3), -.5)
P(kr - .28, klik(1200, .06), .16, -.5); P(kr, whoosh(.5, 500, 2600), .13, -.2); P(kr + .3, kilau([783.99, 1046.5], .08), .05, .2); P(sp - .05, getar(.75), .06, .4)
for i, f in enumerate([1046.5, 1046.5, 1318.5]): P(sp + i * .15, ui(f, .16), .11, .4)
for w, c in [("'Merry", 6), ("Christmas'.", 9)]: [P(W(4, w) + i * .045, ui(1568, .04), .035, .3) for i in range(c)]
r = W(4, "Christmas'.") + .5; [P(r + i * .13, bel(f, .8, 6), .05, .3) for i, f in enumerate([659.25, 659.25, 659.25, 783.99, 523.25, 587.33, 659.25])]
P(W(4, 'tapi'), pop(520), .1, .2)
for i in range(11): P(W(4, 'sekarang') - .1 + i * .09, pop(430 + 40 * (i % 5), .08), .075, .6 * np.sin(i * 2.1)); 
P(W(4, 'sekarang') + .1, ui(1318, .2), .06, .2); P(W(4, 'kebiasaan') + .1, ui(1318, .2), .06, .2)
# ---------- 5. IBM Simon ----------
P(W(5, 'muncul.') - .25, whoosh(.35, 400, 1800), .08); P(W(5, 'muncul.') - .1, kilau([523.25, 783.99, 1046.5]), .08); P(W(5, 'Layarnya'), ui(660, .2), .07); P(W(5, 'sentuh,') + .1, ui(1175, .15), .12); P(W(5, 'sentuh,') + .1, klik(1500, .04), .08)
for i, w in enumerate(['kalender,', 'buku', 'catatan,', 'email,', 'fax.']): P(W(5, w) + .02, pop(380 + 50 * i), .15, -.4 + .2 * i); P(W(5, w) + .05, bel([659.25, 783.99, 880, 987.77, 1174.7][i], .7, 7), .055, -.4 + .2 * i)
t = W(5, 'fax.') + .15; [P(t + i * .09, fade(np.sign(np.sin(2 * np.pi * f * tt(.09))) * .5, .004, .01), .018, .4) for i, f in enumerate([1100, 2100, 1300, 1800])]
P(W(5, 'pertama.') + .05, kilau(C5, .055), .09); h = W(5, 'harganya') + .25; P(h, whoosh(.3, 500, 2000), .09); P(h + .24, klik(1300, .06), .14); P(h + .3, bola(), .1); P(h + .42, bola(1.335), .1); P(W(5, '899') + .95, boing(), .08, .3)
g = W(5, 'beratnya') + .15; P(g, whoosh(.35, 250, 1100), .09, .1); P(W(5, 'setengah'), buk(90, .22), .13, .1); P(W(5, 'dan') + .1, pop(330), .13, -.4); P(W(5, 'baterainya') + .12, buk(140, .16), .15); q0, q1 = W(5, 'baterainya') + .25, W(5, 'satu') - .15; P(q0, nada(720, 180, q1 - q0), .04, -.4)
for i in range(3): P(q1 + .02 + i * .14, ui(500, .1), .08, -.4)
P(W(5, 'satu') + .22, nada(420, 90, .4), .07)
# ---------- 6. iPhone ----------
t = W(6, '9') + .05; k = 0
while t < W(6, 'Jobs') + .25: P(t, langkah(), .12, lerp(-.8, -.4, k / 6)); t += .33; k += 1
nk = W(6, 'memperkenalkan') + .35; P(nk - .45, whoosh(.9, 200, 2600), .1); P(nk + .1, dengung(.7, 70), .05); P(nk + .62, buk(85, .3), .15); P(nk + .3, kilau(C5, .055), .1); P(nk + .5, tepuk(2.0, 260), .06); P(W(6, 'di') - .05, ui(880, .25), .1); P(W(6, 'di') + .05, ui(1318.5, .25), .1)
c = W(6, 'multi-touch,'); P(c, whoosh(.4, 600, 2600), .08); P(c, klik(1500, .04), .08); P(c + .72, whoosh(.36, 2400, 600), .07); l = W(6, 'tanpa') + .45; P(l, whoosh(.4, 700, 3200), .13, .3); P(l + .75, klik(2600, .06), .1, .7); P(l + .87, klik(2300, .05), .06, .7)
P(W(6, 'tombol') + .1, klik(800, .07), .17); P(W(6, 'Dirilis') + .05, tepuk(1.7, 240), .06); P(W(6, 'Dirilis') + .05, kilau([783.99, 1046.5, 1318.5]), .08); r = np.random.default_rng(31); i = 0
for kol, n in enumerate([2, 2, 1, 1, 1, 1, 2, 2]):
    for j in range(n): r.random(); u = j * .42 + r.random() * .3; P(W(6, 'dalam') + .2 + u * 1.6 + .4, buk(130 + 12 * i, .13), .075, -.6 + .17 * kol); i += 1
P(W(6, '1,4'), kilau(C5 + [1568], .05), .12); P(W(6, '1,4') + .1, tepuk(2.2, 320), .075); P(W(6, 'App') - .02, whoosh(.5, 500, 2800), .11)
for i in range(14): P(W(6, 'App') + .03 * i + .05, pop(400 + 30 * i, .07), .06, .6 * np.sin(i * 1.7))
h = W(6, 'HTC') - .35; P(h, whoosh(.45, 300, 2000), .12, .4); P(h + .5, buk(105, .24), .18, .4); P(W(6, 'Dream') + .15, whoosh(.25, 700, 2200), .08, .3); P(W(6, 'Dream') + .4, klik(1100, .06), .16, .3); P(W(6, 'Android') + .05, kilau([659.25, 880, 1046.5, 1318.5]), .09, .3); P(W(6, 'Android') + .1, tepuk(1.1, 150), .05)
# ---------- 7. isi HP ----------
b = W(7, 'isinya?') - .1; P(b, whoosh(1.1, 200, 1800), .14); P(b + .05, klik(700, .07), .15); P(b + 1.1, buk(110, .2), .14, -.4); P(b + .3, kilau(C5, .07), .08); P(b, dengung(T1(7) - b - 1.2, 55), .014)
for i, (w, f) in enumerate([('prosesor,', 523.25), ('RAM,', 587.33), ('penyimpanan', 659.25), ('layar', 698.46), ('baterai', 783.99), ('kamera,', 880), ('modem', 987.77), ('sensor', 1046.5)]): P(W(7, w) - .3, whoosh(.36, 500, 2200), .09, -.2); P(W(7, w) - .01, bel(f, 1.0, 5), .085, -.2); P(W(7, w), klik(1200, .05), .08, -.2)
for i in range(12): P(W(7, 'otak') + i * .1, ui([1046, 1318, 1568, 1175][i * 7 % 4], .05), .022, .4 * np.sin(i))
for i in range(5): P(W(7, 'biar') + .05 + i * .07, pop(420 + 50 * i, .08), .09, -.4 + .15 * i); P(W(7, 'buat') + .15 + i * .16, pop(620 - 45 * i, .08), .07, -.2)
P(W(7, 'baterai') + .1, setrum(.4), .05, -.2); P(W(7, 'kamera,') + .3, klik(1000, .05), .16, -.2); P(W(7, 'kamera,') + .36, klik(1500, .05), .12, -.2)
for i in range(6): P(W(7, 'sinyal') + i * .2, ui(1318 if i % 2 else 988, .09), .045, .1)
P(W(7, 'otomatis') - .05, whoosh(.45, 400, 1800), .11, -.3); P(W(7, 'muter.') + .05, klik(1100, .06), .12, -.3); j = W(7, 'dijejelin') - .05
for i in range(7): P(j + i * .06 + .2, pop(640 - 50 * i, .08), .1, .3 * np.sin(i * 2)); P(j + .3 + i * .06, klik(900 + 60 * i, .04), .06)
P(W(7, 'dalam') - .02, whoosh(.55, 1800, 300), .13); P(W(7, 'dalam') + .5, buk(120, .22), .15); P(W(7, 'dalam') + .52, klik(1400, .06), .16); P(W(7, 'badan') - .1, whoosh(.5, 400, 1900), .08); P(W(7, 'tipis.') + .05, bel(1568, 1.0, 5), .06); P(W(7, 'tipis.') + .25, whoosh(.45, 400, 1900), .07)
# ---------- 8. penutup ----------
P(T0(8) + .35, halaman(.45), .16)
for i, t in enumerate([W(8, 'Cooper') - .05, W(8, 'Nokia') - .05, W(8, 'IBM') - .05, W(8, 'Apple') - .05, W(8, 'Android'), W(8, 'semua')]):
    x = [-.5, -.3, -.1, .1, .3, .5][i]; f = [523.25, 587.33, 659.25, 783.99, 880, 1046.5][i]; P(t - .1, pop(340 + 40 * i), .16, x); P(t - .06, whoosh(.36, 600, 2200), .05, x); P(t + .45, bel(f, .9, 5.5), .08, x); P(t + .45, buk(170, .12), .09, x)
P(W(8, 'pengen'), kilau(C5, .1, 1.4), .07); q = W(8, 'aja.') + .25; P(q, halaman(.4), .14); P(q + .42, buk(105), .24); P(W(8, 'sekecil') + .1, getar(.5), .035, .4); P(W(8, 'pun'), getar(.4), .035, .4); P(W(8, 'seperlunya,') + .25, klik(1000, .06), .13, .4); P(W(8, 'seperlunya,') + .3, nada(880, 440, .22), .04, .4)
g = W(8, 'ya.') + .05; P(g, whoosh(.35, 500, 2000), .1, -.2); P(g + .3, kilau([783.99, 1046.5, 1318.5, 1568], .05), .12, -.1); P(g + 1.0, buk(90, .3), .2); P(g + .98, whoosh(.6, 300, 2600), .12)
for i in range(3): P(g + 1.07 + i * .14, pop(420 + 80 * i), .13)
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
