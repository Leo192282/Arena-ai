"""Narasi Edge TTS sesuai teks dan frame DIALOG di roblox_story.py."""
import ast, asyncio, json, math, os, shutil, struct, subprocess, wave
from pathlib import Path
import edge_tts

ROOT=Path(__file__).resolve().parent.parent
os.chdir(ROOT)
OUT=ROOT/'hantu-sekolah'/'build'; OUT.mkdir(parents=True,exist_ok=True)
tree=ast.parse((ROOT/'roblox_story.py').read_text(encoding='utf8'))
node=next(n for n in tree.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='DIALOG' for t in n.targets))
lines=[]
for item in node.value.elts:
    start,end,who,text=(ast.literal_eval(item.elts[i]) for i in range(4))
    lines.append((start,end,who,text))
assert len(lines)==22
# Dua suara dasar bahasa Indonesia; tiap karakter punya kombinasi pitch/rate/EQ sendiri.
profiles={
 'RAKA':('id-ID-ArdiNeural','+2%','-7Hz'), 'LUNA':('id-ID-GadisNeural','+2%','-9Hz'),
 'KAEL':('id-ID-ArdiNeural','+4%','-17Hz'), 'MIKA':('id-ID-GadisNeural','+12%','+20Hz'),
 'ZANE':('id-ID-ArdiNeural','+3%','+3Hz'), 'SHADOW':('id-ID-ArdiNeural','+0%','-24Hz'),
 'NANA':('id-ID-GadisNeural','+7%','+9Hz'), 'DIMAS':('id-ID-ArdiNeural','+12%','+18Hz'),
 'NOEL':('id-ID-ArdiNeural','+3%','-12Hz'), 'BIBI':('id-ID-GadisNeural','+4%','+16Hz'),
}
voice_filters={
 'RAKA':'equalizer=f=220:t=q:w=1:g=2', 'LUNA':'equalizer=f=2200:t=q:w=1:g=-1',
 'KAEL':'equalizer=f=140:t=q:w=1:g=3', 'MIKA':'equalizer=f=3000:t=q:w=1:g=2',
 'ZANE':'equalizer=f=950:t=q:w=1:g=-2', 'SHADOW':'lowpass=f=4000,aecho=0.8:0.4:75:0.13',
 'NANA':'equalizer=f=1800:t=q:w=1:g=2', 'DIMAS':'equalizer=f=2700:t=q:w=1:g=1.5',
 'NOEL':'equalizer=f=300:t=q:w=1:g=2.5', 'BIBI':'equalizer=f=2300:t=q:w=1:g=1.5',
}

sem=asyncio.Semaphore(4)
async def make(i,item):
    _,_,who,text=item;voice,rate,pitch=profiles[who];dest=OUT/f'voice_{i:02d}.mp3'
    async with sem:
        for attempt in range(3):
            try:
                await asyncio.wait_for(edge_tts.Communicate(text,voice,rate=rate,pitch=pitch).save(str(dest)),timeout=35)
                if dest.stat().st_size>1000:return dest
                raise RuntimeError('empty voice')
            except Exception:
                if attempt==2:raise
                await asyncio.sleep(1+attempt)

def duration(p):
    return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',str(p)],text=True).strip())

def tempo_filter(ratio):
    steps=[]
    while ratio>2:steps.append(2.0);ratio/=2
    while ratio<.5:steps.append(.5);ratio/=.5
    steps.append(ratio)
    return ','.join('atempo=%.6f'%v for v in steps)

def music(path):
    rate=16000;length=90
    with wave.open(str(path),'wb') as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(rate)
        for s in range(length):
            tone=65.4 if s<24 else 73.4 if s<54 else 82.4
            buf=bytearray()
            for i in range(rate):
                t=s+i/rate; amp=.045*(.7+.3*math.sin(2*math.pi*.12*t))
                sample=amp*(math.sin(2*math.pi*tone*t)+.3*math.sin(2*math.pi*tone*1.5*t))
                buf+=struct.pack('<h',int(max(-1,min(1,sample))*32767))
            w.writeframesraw(buf)
async def main():
    files=await asyncio.gather(*(make(i+1,item) for i,item in enumerate(lines)))
    # Buang jeda hening panjang, bukan kata; kurangi percepatan yang dibutuhkan.
    trimmed=[]
    for i,path in enumerate(files):
        dest=OUT/f'voice_trim_{i+1:02d}.wav'
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(path),'-af',
            'silenceremove=stop_periods=-1:stop_duration=0.28:stop_threshold=-48dB',
            '-ar','44100','-ac','1',str(dest)],check=True)
        if duration(dest)<.15: raise RuntimeError(f'Trim terlalu pendek: {path}')
        trimmed.append(dest)
    bg=OUT/'background.wav';music(bg)
    inputs=[];filters=[];labels=[];metrics=[]
    for i,(item,path) in enumerate(zip(lines,trimmed)):
        a,b,who,text=item;slot=(b-a)/30;length=duration(path);tempo=max(1.0,length/max(.1,slot-.08))
        inputs.extend(['-i',str(path)]);delay=round(a/30*1000)
        filters.append(f'[{i}:a]{tempo_filter(tempo)},{voice_filters[who]},apad,atrim=0:{slot:.4f},adelay={delay}:all=1[v{i}]')
        labels.append(f'[v{i}]');metrics.append({'speaker':who,'frame_start':a,'frame_end':b,'source_seconds':round(duration(files[i]),3),'trimmed_seconds':round(length,3),'slot_seconds':round(slot,3),'tempo':round(tempo,3)})
    inputs.extend(['-i',str(bg)]);filters.append(f'[{len(files)}:a]volume=0.30[bg]');labels.append('[bg]')
    filters.append(''.join(labels)+f'amix=inputs={len(labels)}:duration=longest:normalize=0,highpass=f=75,alimiter=limit=0.9[out]')
    subprocess.run(['ffmpeg','-v','error','-y',*inputs,'-filter_complex',';'.join(filters),'-map','[out]','-t','90','-ar','44100','-ac','2',str(OUT/'master.wav')],check=True)
    (OUT/'voice_report.json').write_text(json.dumps(metrics,ensure_ascii=False,indent=2),encoding='utf8')
    def ass_time(t):
        cs=round(t*100);h,cs=divmod(cs,360000);m,cs=divmod(cs,6000);s,cs=divmod(cs,100)
        return f'{h}:{m:02}:{s:02}.{cs:02}'
    header='''[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\nWrapStyle: 2\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Default,DejaVu Sans,58,&H00FFFFFF,&H0000FFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,4,1,2,55,55,240,1\nStyle: Hook,DejaVu Sans,68,&H0000FFFF,&H0000FFFF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,5,2,8,60,60,180,1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n'''
    for a,b,who,text in lines:
        text=text.replace('{',r'\{').replace('}',r'\}')
        header+=f'Dialogue: 0,{ass_time(a/30)},{ass_time(b/30)},Default,,0,0,0,,{text}\n'
    header+='Dialogue: 1,0:00:00.00,0:00:03.00,Hook,,0,0,0,,JANGAN MASUK SEKOLAH\\NJAM 12 MALAM\n'
    header+='Dialogue: 1,0:01:27.00,0:01:30.00,Hook,,0,0,0,,PART 2?\n'
    (OUT/'subtitles.ass').write_text(header,encoding='utf8')
    print('::notice title=Voice timing::'+json.dumps({'clips':len(files),'maximum_tempo':max(m['tempo'] for m in metrics),'sped_up':sum(m['tempo']>1.01 for m in metrics)},separators=(',',':')))
if __name__=='__main__':asyncio.run(main())
