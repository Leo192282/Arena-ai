"""Tambahkan ambience horor/SFX prosedural tanpa mengubah durasi, kata, atau frame."""
import math, shutil, struct, subprocess, sys, wave
from pathlib import Path

if len(sys.argv) not in (3, 4):
    raise SystemExit('Pemakaian: python enhance_audio.py INPUT.mp4 OUTPUT.mp4 [path_ffmpeg]')
source, output = map(Path, sys.argv[1:3])
ffmpeg = sys.argv[3] if len(sys.argv) == 4 else shutil.which('ffmpeg')
if not ffmpeg or not source.exists():
    raise SystemExit('FFmpeg atau video input tidak ditemukan')
root = Path(__file__).resolve().parent
out = root / 'build' / 'horror_atmosphere.wav'
out.parent.mkdir(exist_ok=True)
sr = 22050

def decay(t, start, rate):
    return math.exp(-(t-start)*rate) if t >= start else 0.0

with wave.open(str(out), 'wb') as f:
    f.setnchannels(1); f.setsampwidth(2); f.setframerate(sr)
    for sec in range(90):
        data = bytearray()
        for i in range(sr):
            t = sec+i/sr
            if t < 5: gain=.034
            elif t < 24: gain=.009
            elif t < 40: gain=.014
            elif t < 54: gain=.020 + .001*(t-40)
            elif t < 72: gain=.008
            elif t < 87: gain=.012
            else: gain=.034
            low = math.sin(2*math.pi*53*t)+.45*math.sin(2*math.pi*53.4*t)
            wind = .32*math.sin(2*math.pi*147*t+2.8*math.sin(2*math.pi*.09*t))
            sample = gain*(low+wind)
            if 24 <= t < 34.5:
                phase=(t-24)%0.53
                sample += .024*math.exp(-phase*20)*math.sin(2*math.pi*(78-30*phase)*phase)
            for start in (46,87):
                e=decay(t,start,7)
                if 0 <= t-start < 1.4:
                    sample += .075*e*(math.sin(2*math.pi*123*t)+.4*math.sin(2*math.pi*311*t))
            data += struct.pack('<h', int(max(-1,min(1,sample))*32767))
        f.writeframesraw(data)
output.parent.mkdir(parents=True, exist_ok=True)
subprocess.run([str(ffmpeg),'-v','error','-y','-i',str(source),'-i',str(out),
    '-filter_complex','[0:a][1:a]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[a]',
    '-map','0:v:0','-map','[a]','-c:v','copy','-c:a','aac','-b:a','160k','-movflags','+faststart','-shortest',str(output)],check=True)
print('Atmosfer ditambahkan; video dan frame tidak dienkode ulang.')
