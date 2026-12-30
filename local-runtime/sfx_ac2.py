"""sfx_ac2.py - synthesized SFX track for jobs/video03-ac-panjang (extended AC tour cut),
mixed under the narration. Same approach as sfx_ac.py: every effect is generated
procedurally with ffmpeg lavfi sources and placed on its cue word (+OFFSET 0.3 s,
the timeline vo_final.sh uses). Reads vo_clean.wav, writes vo_proc.wav + sfx.wav.

Run:  PATH=$HOME/.venvs/3dv/bin:$PATH python3 local-runtime/sfx_ac2.py
"""
import json, os, shutil, subprocess

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JOB = os.path.join(REPO, 'jobs', 'video03-ac-panjang')
FFMPEG = shutil.which('ffmpeg') or os.path.expanduser('~/.venvs/3dv/bin/ffmpeg')
OFFSET = 0.30

wdoc = json.load(open(os.path.join(JOB, 'words.json'), encoding='utf8'))
WORDS = wdoc['words'] if isinstance(wdoc, dict) else wdoc
DUR = float(wdoc.get('dur', 107.0)) + OFFSET + 1.3

def W(sid, word):
    for s, w, t0, _t1 in WORDS:
        if s == sid and w.lower().strip('.,:;!?') == word.lower():
            return t0 + OFFSET
    raise KeyError(f'{sid} {word}')

def fade_out(dur, vol, att=0.03, curve='exp'):
    return f"afade=t=in:st=0:d=0.008,afade=t=out:st={att}:d={max(0.02, dur-att):.3f}:curve={curve},volume={vol}"

def pop(vol=0.7):
    return ("sine=frequency=430:duration=0.10:sample_rate=48000", fade_out(0.10, vol))

def plip(vol=0.45):
    return ("sine=frequency=780:duration=0.16:sample_rate=48000", fade_out(0.16, vol, att=0.04))

def ding(freq, vol=0.55, dur=0.6):
    return (f"sine=frequency={freq}:duration={dur}:sample_rate=48000", fade_out(dur, vol))

def click(vol=0.9):
    return ("anoisesrc=d=0.05:color=white:sample_rate=48000",
            f"highpass=f=1800,afade=t=out:st=0:d=0.04:curve=exp,volume={vol}")

def whoosh(freq, dur, vol, in_d=0.3):
    out_st = max(0.05, dur - in_d - 0.3)
    return (f"anoisesrc=d={dur}:color=white:sample_rate=48000",
            f"bandpass=frequency={freq}:width_type=o:width=1.1,afade=t=in:st=0:d={in_d},"
            f"afade=t=out:st={out_st:.3f}:d={dur-out_st:.3f},volume={vol}")

def loop_noise(t0, t1, vol, chain):
    dur = t1 - t0
    return (f"anoisesrc=d={dur:.2f}:color=pink:sample_rate=48000",
            f"{chain},afade=t=in:st=0:d=0.35,afade=t=out:st={max(0.1, dur-0.45):.3f}:d=0.4,volume={vol}", t0)

def boing(vol=0.55):
    return ("aevalsrc=exprs='sin(2*PI*(170*t+300*t*t))':d=0.38:sample_rate=48000",
            f"afade=t=out:st=0.16:d=0.2:curve=exp,volume={vol}")

segs = []
def add(t, seg):
    segs.append((seg[0], seg[1], t))

t_waduh    = W('S01', 'Waduh')
t_kering   = W('S01', 'keringat')
t_oven     = W('S01', 'oven')
t_kotak    = W('S02', 'kotak')
t_evap     = W('S02', 'evaporator')
t_filter   = W('S03', 'Filternya')
t_sensor   = W('S03', 'Sensor')
t_komp     = W('S04', 'kompresor')
t_kond     = W('S05', 'kondensor')
t_dibuang  = W('S05', 'dibuang')
t_keluar   = W('S05', 'keluar')
t_ekspansi = W('S06', 'ekspansi')
t_nyuri    = W('S06', 'nyuri')
t_dingin   = W('S07', 'dingin')
t_mindah   = W('S07', 'mindahin')
t_netes    = W('S08', 'netes')
t_cuci     = W('S09', 'dicuci')
t_berapa   = W('S11', 'berapa')
t_like     = W('S12', 'Like')
t_kulkas   = W('S12', 'kulkas')

add(t_waduh, whoosh(520, 1.2, 0.30))                        # hot wind gust on the opening
for k in range(3):
    add(t_kering + 0.55 * k, plip())                        # sweat droplets
add(t_oven + 0.1, pop())                                    # TAG_panas
add(t_oven + 0.1, ding(880, 0.25, 0.35))
add(t_kotak, click())                                       # remote click
add(t_kotak, whoosh(850, 0.95, 0.55, in_d=0.15))            # fan spin-up
add(t_evap, pop())                                          # TAG_evaporator
add(t_filter, whoosh(900, 0.5, 0.35, in_d=0.08))            # filter slides out
add(t_filter, pop(0.6))                                     # TAG_filter
add(t_sensor, ding(1175, 0.4, 0.35))                        # sensor blip
add(t_sensor, pop(0.5))                                     # TAG_sensor
add(t_komp, pop())                                          # TAG_kompresor
add(t_komp, ding(65, 0.7, 0.5))                             # compressor thump
add(t_komp + 0.55, ding(65, 0.55, 0.5))
segs.append(loop_noise(t_komp, t_keluar + 0.4, 0.15, "lowpass=f=420,tremolo=f=7:d=0.75"))  # refrigerant bubbling
add(t_kond, pop())                                          # TAG_kondensor
add(t_dibuang, pop())                                       # TAG_buang
add(t_dibuang, whoosh(620, 0.75, 0.6, in_d=0.12))           # heat blast outside
add(t_ekspansi, whoosh(2400, 0.6, 0.4, in_d=0.08))          # expansion spray hiss
add(t_ekspansi, pop(0.6))                                   # TAG_ekspansi
add(t_nyuri, pop())                                         # TAG_nyuri
add(t_dingin - 0.6, whoosh(1300, 1.7, 0.45, in_d=0.55))     # cold air arrives
add(t_dingin, ding(1568, 0.5))                              # thermometer flips to 24°
add(t_mindah, ding(1318, 0.65))                             # punchline
add(t_mindah, ding(2637, 0.18, 0.4))
add(t_mindah, pop(0.5))                                     # TAG_punch + burst
for k in range(6):
    add(t_netes + 0.7 * k, plip(0.4))                       # drain drips
add(t_cuci, ding(1318, 0.45, 0.5))                          # washed filter sparkle
add(t_cuci + 0.12, ding(1760, 0.4, 0.5))
add(t_cuci + 0.05, pop(0.5))                                # TAG_cuci
add(t_berapa, boing())                                      # question to the audience
add(t_berapa + 0.05, pop(0.5))                              # TAG_soal
for k, f in enumerate((1568, 2093, 2637)):                  # sparkle arpeggio on the CTA
    add(t_like + 0.09 * k, ding(f, 0.45, 0.45))
add(t_like + 0.02, pop(0.6))                                # TAG_cta
add(t_kulkas + 0.15, pop())                                 # fridge tease
add(t_kulkas + 0.15, ding(2093, 0.3, 0.4))
segs.append(loop_noise(t_kotak, DUR - 0.3, 0.05, "lowpass=f=280"))   # fan air bed
hum_dur = DUR - 0.3 - t_kotak
segs.append((f"sine=frequency=95:duration={hum_dur:.2f}:sample_rate=48000",
             f"afade=t=in:st=0:d=0.4,afade=t=out:st={max(0.1, hum_dur-0.4):.2f}:d=0.4,volume=0.09", t_kotak))  # mains hum

cmd = [FFMPEG, '-y', '-loglevel', 'error']
graph = []
for i, (src, chain, t0) in enumerate(segs):
    cmd += ['-f', 'lavfi', '-i', src]
    ms = int(t0 * 1000)
    graph.append(f"[{i}:a]{chain},adelay={ms}[e{i}]")
graph.append(''.join(f"[e{i}]" for i in range(len(segs))) +
             f"amix=inputs={len(segs)}:normalize=0:duration=longest,alimiter=limit=0.92[sfx]")
cmd += ['-filter_complex', ';'.join(graph), '-map', '[sfx]', '-ar', '48000', '-ac', '1',
        os.path.join(JOB, 'sfx.wav')]
subprocess.run(cmd, check=True)

mix = [FFMPEG, '-y', '-loglevel', 'error',
       '-i', os.path.join(JOB, 'vo_clean.wav'), '-i', os.path.join(JOB, 'sfx.wav'),
       '-filter_complex', "[0:a]volume=1.0[vo];[1:a]volume=0.9[sfx];"
                          "[vo][sfx]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.89[mix]",
       '-map', '[mix]', '-ar', '48000', '-ac', '1', os.path.join(JOB, 'vo_proc.wav')]
subprocess.run(mix, check=True)

print(f"SFX done: {len(segs)} segments, DUR~{DUR:.1f}s")
for t, lbl in ((t_waduh, 'waduh'), (t_kering, 'keringat'), (t_kotak, 'kotak'), (t_evap, 'evaporator'),
               (t_filter, 'filternya'), (t_sensor, 'sensor'), (t_komp, 'kompresor'), (t_kond, 'kondensor'),
               (t_dibuang, 'dibuang'), (t_ekspansi, 'ekspansi'), (t_nyuri, 'nyuri'), (t_dingin, 'dingin'),
               (t_mindah, 'mindahin'), (t_netes, 'netes'), (t_cuci, 'dicuci'), (t_berapa, 'berapa'),
               (t_like, 'Like'), (t_kulkas, 'kulkas')):
    print(f"  {lbl:11s} {t:6.2f}s")
