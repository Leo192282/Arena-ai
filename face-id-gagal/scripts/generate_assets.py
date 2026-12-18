#!/usr/bin/env python3
"""Generate Indonesian narration, timing, and synthesized sound without paid keys."""
from __future__ import annotations
import argparse, asyncio, json, math, random, re, shutil, struct, subprocess, wave, zlib
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
AUDIO=ROOT/'public'/'audio'; DATA=ROOT/'src'/'data'; FPS=30; RATE=44100
VOICE='id-ID-ArdiNeural'
SCENES=[
 ('Sejak pulang dari kecelakaan tiga hari lalu... Face ID HP-ku tidak mau mengenaliku.',.4),
 ('Dokter bilang aku cuma gegar otak ringan. Tidak ada satu pun luka di wajahku. Jadi aku masuk pakai PIN. Tapi... anjingku menggeram setiap aku mendekat. Dan istriku selalu memelukku terlalu erat sambil berbisik... Syukurlah kamu masih di sini.',.4),
 ('Merasa ada yang aneh, malam ini aku membuka folder Baru Dihapus di galeriku. Ada satu video, direkam tepat di hari kecelakaanku. Begitu aku putar...',.5),
 ('Terdengar suara monitor ICU... berhenti berbunyi. Di layar, istriku menangis di samping jasad pria... dengan wajahku sendiri.',1.2),
 ('Tiba-tiba HP-ku bergetar. Satu pesan masuk darinya. Jangan keluar dari kamar mandi. Yang asli tidak selamat. Dan kamu... sudah yang keempat.',.6),
 ('Belum sempat aku berteriak, pandanganku langsung gelap. Lalu sebuah teks muncul di depan mataku...',2.2),
]

def duration_of(path:Path)->float:
    probe=shutil.which('ffprobe')
    if not probe: raise RuntimeError('ffprobe tidak ditemukan. Install FFmpeg (ffmpeg + ffprobe).')
    result=subprocess.run([probe,'-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(path)],check=True,capture_output=True,text=True)
    duration=float(result.stdout.strip())
    if not math.isfinite(duration) or duration<=0: raise ValueError(f'Durasi audio tidak valid: {path}')
    return duration

def estimate_words(text:str,duration:float)->list[dict]:
    words=re.findall(r'\S+',text);weights=[max(1,len(re.sub(r'[^\w]','',w))) for w in words];total=sum(weights);pos=0.0;out=[]
    for word,weight in zip(words,weights):
        end=pos+duration*weight/total;out.append({'text':word,'start':round(pos,4),'end':round(end,4)});pos=end
    return out

def timeline_for(clips:list[dict])->dict:
    cursor=0;scenes=[]
    for i,clip in enumerate(clips):
        duration=clip['duration'];pause=SCENES[i][1]
        # The final countdown needs three readable beats and a half-second shutdown.
        tail=max(pause,4.5) if i==5 else pause
        audio_frames=math.ceil(duration*FPS);frames=audio_frames+math.ceil(tail*FPS)
        scenes.append({'id':i+1,'text':SCENES[i][0],'audio':f'audio/scene_{i+1}.mp3','duration':round(duration,4),'audioFrames':audio_frames,'pauseAfter':pause,'actualPauseAfter':tail,'durationFrames':frames,'startFrame':cursor,'timingSource':clip['timingSource'],'words':clip['words']})
        cursor+=frames
    return {'title':'Face ID Gagal','fps':FPS,'width':1080,'height':1920,'totalFrames':cursor,'totalSeconds':round(cursor/FPS,3),'voice':VOICE,'voiceRate':'-6%','voicePitch':'-2Hz','scenes':scenes}

async def narrate(index:int,text:str)->dict:
    import edge_tts
    path=AUDIO/f'scene_{index}.mp3';tmp=path.with_suffix('.part');words=[];size=0
    try:
        with tmp.open('wb') as out:
            async for chunk in edge_tts.Communicate(text,VOICE,rate='-6%',pitch='-2Hz',boundary='WordBoundary',connect_timeout=20,receive_timeout=60,max_retries=3).stream():
                if chunk['type']=='audio': out.write(chunk['data']);size+=len(chunk['data'])
                elif chunk['type']=='WordBoundary':
                    start=chunk['offset']/10_000_000;end=start+chunk['duration']/10_000_000
                    if chunk['text'].strip():words.append({'text':chunk['text'],'start':round(start,4),'end':round(end,4)})
        if size<1000:raise RuntimeError(f'Edge TTS menghasilkan audio terlalu kecil untuk adegan {index}')
        tmp.replace(path);duration=duration_of(path)
        # Reject absent or unusable boundaries, never label estimates as measured.
        usable=bool(words) and all(0<=w['start']<=w['end']<=duration+.2 for w in words) and all(words[j]['start']<=words[j+1]['start'] for j in range(len(words)-1))
        if not usable: words=estimate_words(text,duration)
        print(f'Adegan {index}: {duration:.2f}s, {len(words)} kata, '+('WordBoundary' if usable else 'estimasi'))
        return {'duration':duration,'words':words,'timingSource':'WordBoundary' if usable else 'estimated'}
    finally:
        tmp.unlink(missing_ok=True)

def write_wav(path:Path,duration:float,fn)->None:
    total=int(RATE*duration)
    with wave.open(str(path),'wb') as out:
        out.setnchannels(1);out.setsampwidth(2);out.setframerate(RATE);buffer=bytearray()
        for i in range(total):
            value=max(-1.0,min(1.0,fn(i/RATE,i,total)))
            buffer.extend(struct.pack('<h',int(value*32767)))
            if len(buffer)>=32768:out.writeframesraw(buffer);buffer.clear()
        if buffer:out.writeframesraw(buffer)

def create_sfx(duration:float,folder:Path=AUDIO)->None:
    folder.mkdir(parents=True,exist_ok=True);rng=random.Random(4682)
    sin=math.sin;pi=math.pi
    def envelope(t,d,fadein=.025,fadeout=.12):return min(1,t/fadein if fadein else 1,max(0,(d-t)/fadeout))
    def drone(t,i,n):
        dur=n/RATE;fade=min(1,t/2,max(0,(dur-t)/2))
        return fade*(.13*sin(2*pi*55*t)+.07*sin(2*pi*82.41*t+0.6*sin(t*.11))+.04*sin(2*pi*110*t)+.018*sin(2*pi*164.81*t)*(.5+.5*sin(t*.13)))
    def fail(t,i,n):
        burst=(0<=t<.16) or (.23<=t<.39);return (.24*sin(2*pi*115*t)+.10*sin(2*pi*170*t))*(1 if burst else 0)*envelope(t,n/RATE)
    def tap(t,i,n):return .25*sin(2*pi*(1100*t-1500*t*t))*math.exp(-26*t)
    def whoosh(t,i,n):return (rng.uniform(-1,1)*.25+.12*sin(2*pi*(115*t+400*t*t)))*sin(pi*min(1,t/(n/RATE)))**1.4
    def growl(t,i,n):
        # Raspy, amplitude-modulated low tones: a stylized synthetic growl,
        # not a recording of a dog. No third-party audio is needed.
        phase=2*pi*(72*t+3*sin(2*pi*2.1*t)/(2*pi*2.1))
        rasp=sin(phase)+.55*sin(2*phase)+.27*sin(3*phase)
        breath=.11*rng.uniform(-1,1)
        return (.18*rasp+breath)*(.65+.35*sin(2*pi*7.3*t))*envelope(t,n/RATE,.12,.30)
    def beep(t,i,n):return .24*sin(2*pi*880*t)*envelope(t,n/RATE,.012,.08)
    def flatline(t,i,n):return .20*sin(2*pi*880*t)*envelope(t,n/RATE,.02,.75)
    def notif(t,i,n):
        phase=0 if t<.13 else .17; d=t-phase
        return (.18*sin(2*pi*(970 if phase==0 else 1250)*d)*math.exp(-14*max(d,0)) if d>=0 else 0)+(.035*sin(2*pi*110*t) if .31<t<.48 else 0)
    def glitch(t,i,n):return (.19*rng.uniform(-1,1)+.11*sin(2*pi*(70*t+1100*t*t)))*envelope(t,n/RATE,.006,.15)
    def power(t,i,n):return .28*sin(2*pi*(115*t-32*t*t))*envelope(t,n/RATE,.02,.65)
    for name,dur,fn in [('bgm_drone.wav',duration+1,drone),('sfx_faceid_fail.wav',.46,fail),('sfx_tap.wav',.18,tap),('sfx_whoosh.wav',.65,whoosh),('sfx_growl.wav',1.15,growl),('sfx_ekg_beep.wav',.23,beep),('sfx_flatline.wav',3.0,flatline),('sfx_notif.wav',.55,notif),('sfx_glitch.wav',.70,glitch),('sfx_powerdown.wav',1.4,power)]:
        write_wav(folder/name,dur,fn)

def create_grain(path:Path)->None:
    # Small lossless grayscale PNG made with the Python standard library.
    rng=random.Random(149);width=height=128
    raw=b''.join(b'\x00'+bytes(rng.randrange(256) for _ in range(width)) for _ in range(height))
    def chunk(kind:bytes,data:bytes)->bytes:
        return struct.pack('!I',len(data))+kind+data+struct.pack('!I',zlib.crc32(kind+data)&0xffffffff)
    png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('!IIBBBBB',width,height,8,0,0,0,0))+chunk(b'IDAT',zlib.compress(raw,9))+chunk(b'IEND',b'')
    path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(png)

async def main():
    AUDIO.mkdir(parents=True,exist_ok=True);DATA.mkdir(parents=True,exist_ok=True)
    if not shutil.which('ffprobe'):raise RuntimeError('FFmpeg/ffprobe wajib tersedia di PATH.')
    clips=[]
    for i,(text,_) in enumerate(SCENES,1): clips.append(await narrate(i,text))
    timeline=timeline_for(clips);create_sfx(timeline['totalSeconds']);create_grain(ROOT/'public'/'visual'/'grain.png')
    encoded=json.dumps(timeline,ensure_ascii=False,indent=2)+'\n'
    for dest in [AUDIO/'timeline.json',DATA/'timeline.json']: dest.write_text(encoded,encoding='utf-8')
    print(f"Selesai: {timeline['totalSeconds']:.2f}s ({timeline['totalFrames']} frame).")
    if any(c['timingSource']=='estimated' for c in clips):print('PERINGATAN: sebagian timing subtitle adalah estimasi, bukan WordBoundary.')
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__);parser.parse_args()
    try:asyncio.run(main())
    except (Exception,KeyboardInterrupt) as exc:raise SystemExit(f'Gagal membuat aset: {exc}') from exc
