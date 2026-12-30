"""sfx_kulkas.py - synthesized SFX track for jobs/video04-kulkas-gaul (fridge tour cut),
mixed under the narration. Same approach as sfx_ac2.py: every effect is generated
procedurally with ffmpeg lavfi sources and placed on its cue word (+OFFSET 0.3 s,
the timeline vo_final.sh uses). Reads vo_clean.wav, writes vo_proc.wav + sfx.wav.

Run:  PATH=$HOME/.venvs/3dv/bin:$PATH python3 local-runtime/sfx_kulkas.py
"""
import json, os, shutil, subprocess

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JOB = os.path.join(REPO, 'jobs', 'video04-kulkas-gaul')
FFMPEG = shutil.which('ffmpeg') or os.path.expanduser('~/.venvs/3dv/bin/ffmpeg')
OFFSET = 0.30

wdoc = json.load(open(os.path.join(JOB, 'words.json'), encoding='utf8'))
WORDS = wdoc['words'] if isinstance(wdoc, dict) else wdoc
DUR = float(wdoc.get('dur', 124.3)) + OFFSET + 1.3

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

t_nyala    = W('S01', 'nyala')
t_nyuri1   = W('S01', 'nyuri')
t_evap     = W('S02', 'evaporator')
t_nyedot   = W('S02', 'nyedot')
t_thermo   = W('S03', 'thermostat')
t_lampu    = W('S03', 'lampu')
t_komp     = W('S04', 'kompresor')
t_dibuang  = W('S05', 'dibuang')
t_kond     = W('S05', 'kondensor')
t_kapiler  = W('S06', 'kapiler')
t_nyuri2   = W('S06', 'nyuri')
t_dingin   = W('S07', 'dingin')
t_mindah   = W('S07', 'mindahin')
t_ngembun  = W('S08', 'ngembun')
t_netes    = W('S08', 'netes')
t_mulu     = W('S09', 'mulu')
t_aman     = W('S09', 'aman')
t_semua    = W('S10', 'semuanya')
t_gajian   = W('S10', 'gajian')
t_cepet    = W('S11', 'cepet')
t_like     = W('S12', 'Like')
t_micro    = W('S12', 'microwave')

add(t_nyala, click())                                       # door latch releases
add(t_nyala, whoosh(700, 0.7, 0.45, in_d=0.10))             # door swings open
add(t_nyala + 0.85, ding(1175, 0.4, 0.4))                   # lamp pops on
add(t_nyala + 0.05, pop())                                  # TAG_hook
add(t_nyuri1, pop(0.6))                                     # heat-in arrow starts
add(t_evap, pop())                                          # TAG_evaporator
add(t_nyedot, whoosh(1000, 1.2, 0.45, in_d=0.4))            # evaporator sucks heat
add(t_thermo, ding(1175, 0.4, 0.35))                        # thermostat blip
add(t_thermo, pop(0.5))                                     # TAG_thermo (thermometer flips to 4 deg)
add(t_lampu, ding(1568, 0.4, 0.5))                          # lamp gag
add(t_lampu, pop(0.5))                                      # TAG_lampu
add(t_komp, pop())                                          # TAG_kompresor
add(t_komp, ding(65, 0.7, 0.5))                             # compressor thump
add(t_komp + 0.55, ding(65, 0.55, 0.5))
segs.append(loop_noise(t_komp, t_dibuang + 2.0, 0.15, "lowpass=f=420,tremolo=f=7:d=0.75"))  # refrigerant bubbling
add(t_dibuang, pop())                                       # TAG_buang
add(t_dibuang, whoosh(620, 0.75, 0.6, in_d=0.12))           # heat blast at the back
add(t_kond + 1.0, pop())                                    # TAG_kondensor
add(t_kapiler, whoosh(2400, 0.6, 0.4, in_d=0.08))           # capillary spray hiss
add(t_kapiler, pop(0.6))                                    # TAG_kapiler
add(t_nyuri2, pop())                                        # TAG_nyuri2
add(t_dingin - 0.6, whoosh(1300, 1.7, 0.45, in_d=0.55))     # cold wave at the punchline
add(t_mindah, ding(1318, 0.65))                             # punchline
add(t_mindah, ding(2637, 0.18, 0.4))
add(t_mindah, pop(0.5))                                     # TAG_punch + burst
for k in range(3):
    add(t_ngembun + 0.15 * k, plip(0.4))                    # condensate droplets appear
for k in range(6):
    add(t_netes + 0.7 * k, plip(0.4))                       # drips
add(t_mulu + 0.35, click(0.8))                              # door waggle: slam shut...
add(t_mulu + 0.8, whoosh(700, 0.45, 0.35, in_d=0.06))       # ...flings open...
add(t_mulu + 1.15, click(0.8))                              # ...shut again...
add(t_mulu + 1.55, whoosh(700, 0.45, 0.35, in_d=0.06))      # ...open again (ngemil tengah malem)
add(t_mulu, pop(0.5))                                       # TAG_waggle
add(t_aman + 0.35, click(0.9))                              # final door swing...
add(t_aman + 1.1, click(1.0))                               # ...and shut (lamp off)
add(t_semua, pop(0.5))                                      # TAG_24jam
add(t_gajian, ding(330, 0.35, 0.4))                         # sad 'no salary' womp
add(t_gajian + 0.18, ding(262, 0.35, 0.55))
add(t_cepet, boing())                                       # question to the audience
add(t_cepet + 0.05, pop(0.5))                               # TAG_soal
for k, f in enumerate((1568, 2093, 2637)):                  # sparkle arpeggio on the CTA
    add(t_like + 0.09 * k, ding(f, 0.45, 0.45))
add(t_like + 0.02, pop(0.6))                                # TAG_cta
for k in range(3):                                          # microwave beeps on the tease
    add(t_micro + 0.15 + 0.22 * k, ding(2093, 0.35, 0.16))
add(t_micro + 0.15, pop())                                  # TAG_micro + microwave pop-in
add(t_micro + 0.15, ding(1568, 0.25, 0.4))
segs.append(loop_noise(t_nyala, DUR - 0.3, 0.045, "lowpass=f=280"))   # fan/air bed
hum_dur = DUR - 0.3 - t_nyala
segs.append((f"sine=frequency=110:duration={hum_dur:.2f}:sample_rate=48000",
             f"afade=t=in:st=0:d=0.4,afade=t=out:st={max(0.1, hum_dur-0.4):.2f}:d=0.4,volume=0.07", t_nyala))  # fridge hum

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
for t, lbl in ((t_nyala, 'nyala'), (t_nyuri1, 'nyuri1'), (t_evap, 'evaporator'), (t_nyedot, 'nyedot'),
               (t_thermo, 'thermostat'), (t_lampu, 'lampu'), (t_komp, 'kompresor'), (t_dibuang, 'dibuang'),
               (t_kond, 'kondensor'), (t_kapiler, 'kapiler'), (t_nyuri2, 'nyuri2'), (t_dingin, 'dingin'),
               (t_mindah, 'mindahin'), (t_ngembun, 'ngembun'), (t_netes, 'netes'), (t_mulu, 'mulu'),
               (t_gajian, 'gajian'), (t_cepet, 'cepet'), (t_like, 'Like'), (t_micro, 'microwave')):
    print(f"  {lbl:11s} {t:6.2f}s")
