"""Rakit narasi: rapatkan jeda, atur tempo (rubberband, nada tetap), sisipkan ketukan, tulis master + timeline + transkrip.
Isi ucapan tidak diubah. TEMPO=1.03 RAPAT=0.15 python tools/suara.py
Waktu kata = hitungan: jeda asli rekaman dipasangkan ke batas kata (DTW + tanda baca), lalu dibagi menurut suku kata di antara jeda."""
import json, os, re, subprocess, numpy as np, soundfile as sf
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); FPS = 30; SR = 24000
TEMPO = float(os.environ.get('TEMPO', 1.03)); RAPAT = float(os.environ.get('RAPAT', .15)); LEAD, TAIL = .4, 3.0
GAP = {i: .62 for i in range(1, 7)}; GAP[7] = 1.05                      # 7 = ketukan sebelum "Jadi HP itu hasil kerja banyak orang"
KETUK = {(1, 'bata.'): .75, (3, '1983'): .5, (4, 'isinya'): .5, (4, "Christmas'."): .6, (8, 'lo,'): .5}   # jeda minimum setelah kata ini
UCAP = {'HP': 'hape', '1973.': 'seribu sembilan ratus tujuh puluh tiga', '1973,': 'seribu sembilan ratus tujuh puluh tiga', '8000X': 'delapan ribu eks', '1983': 'seribu sembilan ratus delapan puluh tiga', '3.995': 'tiga ribu sembilan ratus sembilan puluh lima', '30': 'tiga puluh', '1992.': 'seribu sembilan ratus sembilan puluh dua', '1011': 'sepuluh sebelas', '1994,': 'seribu sembilan ratus sembilan puluh empat', '899': 'delapan ratus sembilan puluh sembilan', '9': 'sembilan', '29': 'dua puluh sembilan', '2007,': 'dua ribu tujuh', '1,4': 'satu koma empat', 'SMS.': 'es em es', 'GSM': 'ji es em', 'GSM,': 'ji es em', 'IBM': 'ai bi em', '4G': 'empat ji', '5G,': 'lima ji', 'iPhone': 'aifon', 'Bell': 'bel', 'Steve': 'stif', 'Jobs': 'jobs', 'Apple': 'epel', 'HTC': 'eic ti si', 'stylus,': 'stailus', 'nge-charge-nya': 'nge cas nya', 'smartphone': 'smart fon', 'Google': 'gugel', 'Store': 'stor', 'DynaTAC': 'dainatek', 'York': 'york'}
suku = lambda w: max(1, len(re.findall(r'[aeiou]+', UCAP.get(w, w).lower().replace('ai', 'a').replace('au', 'a')))) + .15 * len(re.sub(r'[^a-z]', '', UCAP.get(w, w).lower())) / 3
def hening(x):
    n = SR // 100; e = np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1)); v = np.where(e > .0075)[0]; a, b = v[0] * n, (v[-1] + 1) * n; r = []; k = 0
    for j in range(v[0], v[-1] + 1):
        if e[j] < .0075: k += 1
        else:
            if k >= 14: r.append(((j - k) * n, j * n))
            k = 0
    i = 0                                                                # letupan napas < 0,1 s di antara dua jeda = bagian dari jeda
    while i < len(r) - 1:
        if r[i + 1][0] - r[i][1] < .1 * SR: r[i] = (r[i][0], r[i + 1][1]); r.pop(i + 1)
        else: i += 1
    return a, b, r
def ruang(x, p, g):
    """Jeda di antara dua potongan: pakai nada ruangan dari rekaman itu sendiri (bukan nol mutlak), supaya tidak terdengar terputus."""
    n = int(g * SR); s = x[p[0]:p[1]].copy()
    if len(s) < 2 * SR // 100 or n <= 0: return np.zeros(n)
    if len(s) >= n: a0 = (len(s) - n) // 2; r = s[a0:a0 + n].copy()
    else: r = np.resize(s, n)
    f = min(int(.03 * SR), n // 2); r[:f] *= np.linspace(0, 1, f); r[-f:] *= np.linspace(1, 0, f)
    return r
def pasang(words, T, H):
    """DP: tiap jeda -> batas kata, dari waktu kata DTW (selaras_kata.py) + tanda baca. Koma/titik tanpa jeda juga dihukum."""
    n, m = len(words), len(H); C = np.full((m + 1, n + 1), 1e9); C[0, 0] = 0; P = {}; tb = [0] + [1.0 if w[-1] in '.:?' else .45 if w[-1] in ',' else 0 for w in words[:-1]] + [0]; tb = [max(q, .45 if j < n and words[j][0] == "'" else 0) for j, q in enumerate(tb)]; lewat = np.cumsum(tb)
    for i in range(1, m + 1):
        d = (H[i - 1][1] - H[i - 1][0]) / SR
        for k in range(i, n):
            c = abs(T[k] - H[i - 1][1] / SR) * 1.6 + (0 if tb[k] else (.75 if d > .24 else .3)); C[i, k], P[i, k] = min((C[i - 1, j] + c + (lewat[k - 1] - lewat[j] if j < k else 0), j) for j in range(i - 1, k))
    k = min(range(m, n), key=lambda k: C[m, k] + lewat[n - 1] - lewat[k]); B = [n]
    for i in range(m, 0, -1): B.append(k); k = P[i, k]
    return B[::-1]
K = {q['adegan']: q['kata'] for q in json.load(open(f'{R}/audio/kata_per_adegan.json'))}
N = json.load(open(f'{R}/naskah/narasi.json')); out = [np.zeros(int(LEAD * SR))]; t = LEAD; sc = []; SM = {}
for d in N:
    k = d['adegan']; x, r = sf.read(f'{R}/audio/mentah/s{k}.wav'); assert r == SR and x.ndim == 1; words = d['narasi'].split(); a, b, H = hening(x); T = [q['t0'] for q in K[k]]; B = pasang(words, T, H); c = np.concatenate([[0], np.cumsum([suku(w) for w in words])]); st = [a] + [q for _, q in H]; en = [p for p, _ in H] + [b]; parts = []; W = []; tt = 0; j0 = 0; fr = []
    segs = [x[max(0, st[i] - int(.02 * SR)):en[i] + int(.02 * SR)].copy() for i in range(len(B))]; ln = np.array([len(q) for q in segs])
    sf.write('/tmp/_a.wav', np.concatenate(segs), SR); subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', '/tmp/_a.wav', '-af', f'rubberband=tempo={TEMPO}:pitch=1:transients=smooth:formant=preserved:pitchq=quality', '-ar', str(SR), '-c:a', 'pcm_s16le', '/tmp/_b.wav'], check=True); Y, _ = sf.read('/tmp/_b.wav')
    edg = np.concatenate([[0], np.cumsum(ln)]) / ln.sum() * len(Y)                      # satu lintasan tempo untuk seluruh adegan: tanpa sambungan per potongan
    for i, k1 in enumerate(B):
        y = Y[int(round(edg[i])):int(round(edg[i + 1]))].copy(); f = int(.008 * SR); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f); L = len(y) / SR
        q = c[j0:k1 + 1] - c[j0]; q = q / q[-1] * L; W += [{'w': words[j], 't0': tt + q[j - j0], 't1': tt + q[j - j0 + 1]} for j in range(j0, k1)]; parts.append(y); tt += L; fr.append(' '.join(words[j0:k1]))
        if i < len(H): g = (H[i][1] - H[i][0]) / SR; g = max(min(g, .14) + max(0, g - .14) * RAPAT - .04, KETUK.get((k, words[k1 - 1]), 0)); parts.append(ruang(x, H[i], g)); tt += int(g * SR) / SR
        j0 = k1
    y = np.concatenate(parts); SM[k] = (len(x) / SR, tt, len(words) / tt * 60, fr); sc.append({'adegan': k, 'judul': d['judul'], 'suara0': round(t, 3), 'suara1': round(t + len(y) / SR, 3), 'kata': [{'w': q['w'], 't0': round(t + q['t0'], 3), 't1': round(t + q['t1'], 3)} for q in W]}); out.append(y); t += len(y) / SR
    if k in GAP: out.append(np.zeros(int(GAP[k] * SR))); t += GAP[k]
out.append(np.zeros(int(TAIL * SR))); m = np.concatenate(out); total = len(m) / SR
for i, s in enumerate(sc): s['t0'] = 0 if i == 0 else round((sc[i - 1]['suara1'] + s['suara0']) / 2, 3); s['t1'] = round(total, 3) if i == len(sc) - 1 else round((s['suara1'] + sc[i + 1]['suara0']) / 2, 3)
F = int(np.ceil(total * FPS)); h = SR // FPS; e = np.array([np.sqrt((m[i * h:(i + 1) * h] ** 2).mean()) if (i + 1) * h <= len(m) else 0 for i in range(F)]); e = np.clip(e / np.percentile(e[e > .01], 90), 0, 1)
sf.write(f'{R}/audio/voice_master.wav', m, SR, subtype='PCM_16'); json.dump({'fps': FPS, 'total': round(total, 3), 'frames': F, 'adegan': sc, 'env': [round(float(q), 2) for q in e]}, open(f'{R}/web/timeline.json', 'w'), ensure_ascii=False)
ts = lambda t: f'{int(t // 60):02d}:{t % 60:06.3f}'
open(f'{R}/naskah/transkrip.txt', 'w').write(''.join(f"[{ts(s['suara0'])} - {ts(s['suara1'])}] {s['adegan']}. {s['judul']}\n{' '.join(q['w'] for q in s['kata'])}\n\n" for s in sc))
for k, (a, b, w, fr) in SM.items(): print(f'{k} asli {a:.2f} -> {b:.2f} s, {w:.0f} kata/menit'); print('    ' + ' | '.join(fr)) if os.environ.get('RINCI') else None
print(f'TEMPO {TEMPO} RAPAT {RAPAT}: total {total:.2f} s, {F} frame, bicara {sum(len(d["narasi"].split()) for d in N) / sum(v[1] for v in SM.values()) * 60:.0f} kata/menit')
