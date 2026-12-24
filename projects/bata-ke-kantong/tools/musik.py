"""Musik latar saja (TANPA efek suara, sesuai brief): disintesis di sini, volume turun otomatis saat Leo bicara.
python tools/musik.py -> audio/out/campur.wav (48 kHz stereo). GM = gain musik."""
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
class Trek:
    def __init__(s): s.b = np.zeros((N + SR * 4, 2))
    def put(s, t, x, g=1.0, pan=0.0):
        i = int(t * SR)
        if i < 0: x = x[-i:]; i = 0
        x = x[:len(s.b) - i]; th = (pan + 1) * np.pi / 4; s.b[i:i + len(x), 0] += x * g * np.cos(th) * 1.414; s.b[i:i + len(x), 1] += x * g * np.sin(th) * 1.414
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
M.b = gema(M.b, .012); v, sr = sf.read(f'{A}/audio/voice_master.wav'); v = resample_poly(v, SR, sr); V = np.zeros(N); V[:min(N, len(v))] = v[:N]
e = np.sqrt(np.maximum(lp(V ** 2, 6, 1), 0)); k = np.clip(e / .06, 0, 1); from scipy.ndimage import maximum_filter1d, uniform_filter1d; k = uniform_filter1d(maximum_filter1d(k, int(.35 * SR)), int(.3 * SR))
mus = M.b[:N] * (1 - .42 * k)[:, None]; f0 = np.minimum(1, np.arange(N) / SR / .8) * np.minimum(1, (N - np.arange(N)) / SR / 1.2); mus *= f0[:, None]
GM = float(os.environ.get('GM', .56)); mus *= GM; mix = V[:, None] + mus
db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9); bic = k > .8; print(f'suara {db(V[bic]):.1f} dB | musik saat bicara {db(mus[bic]):.1f} | musik di jeda {db(mus[k < .1]):.1f} | puncak musik {np.abs(mus).max():.2f} campur {np.abs(mix).max():.2f}')
for n, x in [('musik', mus), ('campur', mix)]: sf.write(f'{O}/{n}.wav', x / max(1, np.abs(x).max() / .98), SR, subtype='PCM_16')
