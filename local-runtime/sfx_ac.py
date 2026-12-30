"""sfx_ac.py - synthesized SFX track for jobs/video02-ac-gaul, mixed under the narration.

Reads the job's words.json, places every effect on its cue word (+OFFSET 0.3 s, the same
timeline vo_final.sh uses), renders sfx.wav with ffmpeg lavfi sources, then mixes it
conservatively under vo_clean.wav -> vo_proc.wav (the file vo_final.sh consumes).
All effects are generated procedurally (sine/noise bursts) - no samples needed.

Run:  PATH=$HOME/.venvs/3dv/bin:$PATH python3 local-runtime/sfx_ac.py
"""
import json, os, shutil, subprocess, sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JOB = os.path.join(REPO, 'jobs', 'video02-ac-gaul')
FFMPEG = shutil.which('ffmpeg') or os.path.expanduser('~/.venvs/3dv/bin/ffmpeg')
OFFSET = 0.30

wdoc = json.load(open(os.path.join(JOB, 'words.json'), encoding='utf8'))
WORDS = wdoc['words'] if isinstance(wdoc, dict) else wdoc
DUR = float(wdoc.get('dur', 40.0)) + OFFSET + 1.3 if isinstance(wdoc, dict) else 41.6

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

segs = []  # (lavfi_source, filter_chain, start_abs_seconds)
def add(t, seg):
    segs.append((seg[0], seg[1], t))

t_waduh   = W('S01', 'Waduh')
t_kering  = W('S01', 'keringat')
t_oven    = W('S01', 'oven')
t_kotak   = W('S02', 'kotak')
t_nyuri   = W('S02', 'nyuri')
t_komp    = W('S03', 'Kompresor')
t_dibuang = W('S03', 'dibuang')
t_keluar  = W('S03', 'keluar')
t_dingin  = W('S03', 'dingin')
t_mindah  = W('S03', 'mindahin')
t_berapa  = W('S04', 'berapa')
t_like    = W('S05', 'Like')
t_kulkas  = W('S05', 'kulkas')

add(t_waduh, whoosh(520, 1.2, 0.30))                       # hot wind gust on the opening
for k in range(3):
    add(t_kering + 0.55 * k, plip())                       # sweat droplets
add(t_oven + 0.1, pop())                                   # TAG_panas
add(t_oven + 0.1, ding(880, 0.25, 0.35))                   # soft accent under the pop
add(t_kotak, click())                                      # remote click
add(t_kotak, whoosh(850, 0.95, 0.55, in_d=0.15))           # fan spin-up
add(t_nyuri, pop())                                        # TAG_nyuri
segs.append(loop_noise(t_komp, t_keluar + 0.4, 0.15, "lowpass=f=420,tremolo=f=7:d=0.75"))  # refrigerant bubbling
add(t_dibuang, pop())                                      # TAG_buang
add(t_dibuang, whoosh(620, 0.75, 0.6, in_d=0.12))          # heat blast outside
add(t_dingin - 0.6, whoosh(1300, 1.7, 0.45, in_d=0.55))    # cold air arrives
add(t_dingin, ding(1568, 0.5))                             # thermometer flips to 24°
add(t_mindah, ding(1318, 0.65))                            # punchline
add(t_mindah, ding(2637, 0.18, 0.4))
add(t_mindah, pop(0.5))                                    # TAG_punch + burst
add(t_berapa, boing())                                     # question to the audience
add(t_berapa + 0.05, pop(0.5))                             # TAG_soal
for k, f in enumerate((1568, 2093, 2637)):                 # sparkle arpeggio on the CTA
    add(t_like + 0.09 * k, ding(f, 0.45, 0.45))
add(t_like + 0.02, pop(0.6))                               # TAG_cta
add(t_kulkas + 0.15, pop())                                # fridge tease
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
    graph.append(f"[{i}:a]{chain},adelay={ms}|{ms}[e{i}]")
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
for t, lbl in ((t_waduh,'waduh'),(t_kering,'keringat'),(t_kotak,'kotak'),(t_nyuri,'nyuri'),
               (t_komp,'kompresor'),(t_dibuang,'dibuang'),(t_dingin,'dingin'),(t_mindah,'mindahin'),
               (t_berapa,'berapa'),(t_like,'Like'),(t_kulkas,'kulkas')):
    print(f"  {lbl:10s} {t:5.2f}s")
