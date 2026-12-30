import numpy as np, wave, os, struct
OUT = os.path.join(os.path.dirname(__file__), '..', 'film', 'public', 'sfx')
os.makedirs(OUT, exist_ok=True)
SR = 22050
rng = np.random.default_rng(7)

def t(d): return np.arange(int(SR*d))/SR

def simpan(nama, x):
    x = np.clip(x, -1, 1)
    x = (x*0.92).astype(np.float32)
    w = wave.open(os.path.join(OUT, nama), 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((x*32767).astype('<i2').tobytes()); w.close()
    print('sfx', nama, round(len(x)/SR, 2), 's')

def env(d, a=0.01, rel=None, p=1.0):
    tt = t(d); e = np.minimum(tt/a, 1.0)
    if rel: e *= np.clip((d-tt)/rel, 0, 1)
    return e**p

def nada(freq, d, harm=(1.0,), dec=3.0, a=0.005):
    tt = t(d); s = np.zeros_like(tt)
    for i,h in enumerate(harm):
        s += h*np.sin(2*np.pi*freq*(i+1)*tt)
    return s*np.exp(-tt*dec)*np.minimum(tt/a, 1.0)

def noise(d):
    return rng.standard_normal(int(SR*d))

# 1) BEL SEKOLAH: dua nada + tremolo
d = 1.5; tt = t(d)
s = (np.sin(2*np.pi*988*tt) + 0.7*np.sin(2*np.pi*1318*tt)) * (0.55+0.45*np.sign(np.sin(2*np.pi*19*tt)))
s *= np.minimum(tt/0.01,1) * np.clip((d-tt)/0.35, 0, 1)
simpan('bell.wav', s*0.5)

# 2) WHOOSH transisi
d = 0.7; tt = t(d); x = noise(d)
k = np.cumsum(np.ones(len(x))); 
# lowpass sederhana dengan cutoff bergerak: pakai moving average berjendela berubah
out = np.zeros_like(x); w = (40+180*np.exp(-((tt-0.3)/0.22)**2)).astype(int)
for i in range(0, len(x), 256):
    j = min(len(x), i+256); ww = int(w[i])
    a = max(0, i-ww); out[i:j] = np.convolve(x[a:j], np.ones(ww)/ww, mode='same')[:j-i]
simpan('whoosh.wav', out/np.max(np.abs(out))*0.7 * np.exp(-((tt-0.3)/0.25)**2))

# 3) CHIME naik (C6 E6 G6 + C7)
d = 1.0; s = np.zeros(int(SR*d))
for i,f in enumerate([1047, 1319, 1568, 2093]):
    n = nada(f, 0.5, harm=(1, .35, .12), dec=5.0)
    st = int(SR*0.09*i); s[st:st+len(n)] += n*0.8
simpan('chime.wav', s*0.5)

# 4) POP
d = 0.16; tt = t(d); f = 420*np.exp(-((tt)/0.05)) + 180
s = np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-tt*26)
simpan('pop.wav', s*0.8)

# 5) BLIP tombol like/subscribe
d = 0.09; tt = t(d)
s = np.sin(2*np.pi*1400*tt)*np.exp(-tt*40) + 0.4*np.sin(2*np.pi*2100*tt)*np.exp(-tt*50)
simpan('blip.wav', s*0.7)

# 6) SPARKLE berkilau
d = 0.7; s = np.zeros(int(SR*d)); tt = t(d)
for i in range(26):
    f = rng.uniform(2200, 5200); st = rng.uniform(0, d-0.12)
    n = nada(f, 0.12, harm=(1,), dec=18.0)*rng.uniform(0.3, 0.9)
    k = int(SR*st); s[k:k+len(n)] += n
simpan('sparkle.wav', s*0.35)

# 7) UNLOCK: klik + clack logam
d = 0.5; tt = t(d); s = np.zeros(len(tt))
n1 = np.convolve(noise(0.03), np.ones(3)/3, 'same')*np.exp(-t(0.03)*200)
s[:len(n1)] += n1*0.9
st = int(SR*0.12); n2 = (np.sin(2*np.pi*180*t(0.09))*np.exp(-t(0.09)*55) + noise(0.09)[:int(SR*0.09)]*0.15*np.exp(-t(0.09)*45))
s[st:st+len(n2)] += n2*0.9
st2 = int(SR*0.3); n3 = np.sin(2*np.pi*2400*t(0.06))*np.exp(-t(0.06)*70)*0.25
s[st2:st2+len(n3)] += n3
simpan('unlock.wav', s*0.8)

# 8) TRRR: pintu lemari berderit
d = 0.85; tt = t(d)
f = 360 + 160*np.sin(2*np.pi*1.3*tt) + 60*tt
s = np.sin(2*np.pi*np.cumsum(f)/SR) * (0.5+0.5*np.sign(np.sin(2*np.pi*34*tt)))
s *= np.minimum(tt/0.05, 1)*np.clip((d-tt)/0.15, 0, 1)
s += noise(d)*0.08*np.exp(-tt*3)
simpan('trrr.wav', s*0.45)

# 9) ANGIN kencang (gust)
d = 1.6; tt = t(d); x = noise(d)
k = np.zeros_like(x); w2 = 90
lp = np.convolve(x, np.ones(w2)/w2, 'same')
lp2 = np.convolve(x, np.ones(18)/18, 'same')
s = (lp*1.6 + lp2*0.35) * np.exp(-((tt-0.65)/0.5)**2)
simpan('angin.wav', s/np.max(np.abs(s))*0.6)

# 10) RUMBLE kecil (kunci memanas)
d = 0.9; tt = t(d)
s = np.sin(2*np.pi*(70+30*np.sin(2*np.pi*3*tt))*tt)*np.exp(-((tt-0.4)/0.3)**2) + noise(d)*0.05*np.exp(-((tt-0.4)/0.3)**2)
simpan('rumble.wav', s*0.5)
