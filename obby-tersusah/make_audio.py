import asyncio, json, math, os, shutil, struct, subprocess, wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent
os.chdir(ROOT)
B = Path('build'); B.mkdir(exist_ok=True)
VOICE = 'id-ID-ArdiNeural'
LINES = [
 ('sc1','+12%','+3Hz','Budi baru aja bangun dan langsung nemuin Obby paling gila sedunia! Di bawahnya lautan lava, dan di ujung sana ada peti emas bertuliskan Hadiah Rahasia!'),
 ('sc2','+16%','+5Hz','Budi langsung nekat lari! Baru injak balok pertama, eh licin banget! Dia hampir nyemplung sambil gaya balet dadakan!'),
 ('sc3','+16%','+4Hz','Belum selesai! Dua palu raksasa berayun secepat kilat! Budi pasang mode ninja, nunduk, lompat, wush! Hampir aja gepeng!'),
 ('sc4','+0%','-3Hz','Tinggal satu rintangan: jembatan setipis lidi! Satu langkah, dua langkah, jangan lihat ke bawah!'),
 ('sc5','+12%','+3Hz','Akhirnya! Budi mendarat mulus di depan peti emas! Dia buka tutupnya, pasti isinya sejuta koin nih!'),
 ('sc6','+6%','+0Hz','Tunggu dulu, kok isinya cuma remote TV?! Tiba-tiba lampu menyala, lava mati, dan berubah jadi karpet ruang tamu!'),
 ('sc7a','+10%','+1Hz','Ternyata di sebelah peti, Riko si Admin lagi santai rebahan di sofa!'),
 ('sc7b','-4%','-11Hz','Wah, makasih ya Budi udah ambilin remote TV-ku, soalnya aku mager banget bangun.'),
 ('sc7c','+18%','+6Hz','Mendengar itu, Budi nggak bisa berkata-kata, dan langsung pingsan!'),
]
def wav(path, samples, sr=22050):
    with wave.open(str(path),'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
        w.writeframes(b''.join(struct.pack('<h',max(-32767,min(32767,int(x*32767)))) for x in samples))
def duration(path, estimate):
    if path.suffix == '.wav':
        with wave.open(str(path),'rb') as w: return w.getnframes()/w.getframerate()
    probe=shutil.which('ffprobe')
    if not probe: return estimate
    try: return float(subprocess.check_output([probe,'-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',str(path)],text=True).strip())
    except (ValueError,subprocess.SubprocessError): return estimate
async def synth(line):
    name,rate,pitch,text=line
    estimate=max(2.0,len(text.split())/2.7)
    mp3=B/(name+'.mp3'); mp3.unlink(missing_ok=True)
    try:
        import edge_tts
        await asyncio.wait_for(edge_tts.Communicate(text,VOICE,rate=rate,pitch=pitch).save(str(mp3)),timeout=18)
        if not mp3.stat().st_size: raise RuntimeError('empty TTS')
        return mp3, duration(mp3,estimate), 'edge-tts'
    except Exception as e:
        mp3.unlink(missing_ok=True)
        path=B/(name+'.wav'); wav(path,[0]*int(estimate*22050))
        print(name, 'fallback hening:',type(e).__name__)
        return path,estimate,'silent-fallback'
def asstime(t):
    cs=max(0,round(t*100)); h,cs=divmod(cs,360000); m,cs=divmod(cs,6000); s,cs=divmod(cs,100)
    return f'{h}:{m:02}:{s:02}.{cs:02}'
async def main():
    results=await asyncio.gather(*(synth(line) for line in LINES))
    scenes=[]; start=0
    for idx,(line,(path,dur,source)) in enumerate(zip(LINES,results)):
        if idx: start += 1.2 if idx==6 else .35
        scenes.append({'id':line[0],'text':line[3],'start':round(start,3),'duration':round(dur,3),'end':round(start+dur,3),'audio':str(path),'source':source})
        start+=dur
    total=start+0.5
    (B/'timeline.json').write_text(json.dumps({'fps':30,'duration':round(total,3),'scenes':scenes},ensure_ascii=False,indent=2),encoding='utf-8')
    header='''[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\nWrapStyle: 2\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Default,Arial,64,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,5,2,2,70,70,280,1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n'''
    for scene in scenes:
        words=scene['text'].split(); chunks=[words[i:i+4] for i in range(0,len(words),4)]
        done=0
        for group in chunks:
            t0=scene['start']+scene['duration']*done/len(words); done+=len(group)
            t1=scene['start']+scene['duration']*done/len(words)
            text=' '.join(group).replace('{',r'\{').replace('}',r'\}')
            header+=f'Dialogue: 0,{asstime(t0)},{asstime(t1)},Default,,0,0,0,,{text}\n'
    (B/'sub.ass').write_text(header,encoding='utf-8')
    sr=22050
    notes=[220,277.18,329.63,415.3,329.63,277.18,246.94,293.66]
    wav(B/'bgm.wav',(0.14*math.sin(2*math.pi*notes[int(i/sr*2)%len(notes)]*i/sr)*math.exp(-2*(i/sr*2%1)) for i in range(int(total*sr))))
    for j,name in enumerate(['slip','whoosh','sparkle','switch','oof']):
        length=.48 if name!='sparkle' else .8
        def effect():
            for i in range(int(sr*length)):
                t=i/sr; env=max(0,1-t/length)**2
                f=([420-300*t,150+900*t,1100+700*math.sin(15*t),210+1400*(t>.08),110-60*t][j])
                yield .38*env*math.sin(2*math.pi*f*t)
        wav(B/(name+'.wav'),effect())
    ff=shutil.which('ffmpeg')
    if ff:
        inputs=[]; filters=[]
        for idx,s in enumerate(scenes):
            inputs += ['-i',s['audio']]; filters.append(f'[{idx}:a]adelay={round(s["start"]*1000)}:all=1[v{idx}]')
        n=len(scenes); inputs+=['-i',str(B/'bgm.wav')]; filters.append(f'[{n}:a]volume=0.1[bg]'); tags=''.join(f'[v{i}]' for i in range(n))+'[bg]'
        for k,(name,scene_idx,frac) in enumerate([('slip',1,.55),('whoosh',2,.48),('sparkle',4,.65),('switch',5,.5),('oof',8,.75)]):
            s=scenes[scene_idx]; offset=round((s['start']+s['duration']*frac)*1000); inputs+=['-i',str(B/(name+'.wav'))]; filters.append(f'[{n+1+k}:a]adelay={offset}:all=1[s{k}]'); tags+=f'[s{k}]'
        filters.append(f'{tags}amix=inputs={n+6}:duration=longest:normalize=0,highpass=f=85,loudnorm=I=-14:TP=-1[out]')
        subprocess.run([ff,'-y','-v','error',*inputs,'-filter_complex',';'.join(filters),'-map','[out]','-t',str(total),'-ar','44100','-ac','2',str(B/'master.wav')],check=True)
    else:
        wav(B/'master.wav',(0 for _ in range(int(total*sr))))
        print('ffmpeg tidak ada: master.wav hening, campuran audio belum dibuat.')
    print(f'Durasi {total:.2f} detik; {sum(s["source"]=="edge-tts" for s in scenes)}/9 VO.')
if __name__=='__main__': asyncio.run(main())
