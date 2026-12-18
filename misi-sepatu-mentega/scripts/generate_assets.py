#!/usr/bin/env python3
"""Eight Indonesian voice clips, word timings, and entirely procedural music/SFX.
Edge TTS needs the network; --no-tts renders without narration instead of failing.
"""
from __future__ import annotations
import argparse,asyncio,json,math,random,re,shutil,struct,subprocess,wave
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];AUDIO=ROOT/'public/audio';DATA=ROOT/'src/data';FPS=30;RATE=22050
SCENES=[
('Di sebuah tempat aneh di atas awan, Raka terbangun di puncak gunung tangga es kaca yang menjulang sampai langit. Di depannya, cuma sepuluh langkah lagi, pintu portal pulang sudah bersinar terang benderang!',.4),
('Raka tersenyum percaya diri dan langsung melangkah maju dengan gaya pahlawan. Tapi baru satu langkah, kakinya langsung meluncur liar! Saat menengok ke bawah, ternyata sepatunya sudah tertukar dengan dua balok mentega yang meleleh!',.4),
('Tidak mau menyerah, Raka mengambil ancang-ancang dan berlari sekuat tenaga! Kakinya bergerak secepat kilat, syalnya berkibar kencang, tapi anehnya dia sama sekali tidak maju walau cuma satu senti!',.4),
('Oke, ganti strategi! Raka tiarap dan merangkak pelan-pelan seperti cicak ninja. Satu tangga, dua tangga, tiga tangga... keringat dingin menetes deras, dan ujung jarinya hampir menyentuh portal emas itu!',.5),
('Sedikit lagi! Tapi tepat di detik terakhir, sebutir salju mungil jatuh tepat di ujung hidungnya. Raka menarik napas dalam-dalam, berusaha mati-matian menahannya... lalu... HATCHIII!',.4),
('Raka menghantam tumpukan salju di bawah sambil pusing tujuh keliling. Tapi saat melihat ke samping tangga, matanya langsung melotot! Kenapa ada roda gigi raksasa dan kabel listrik kuning di gunung es ini?',.5),
('Kamera pun mundur jauh... dan ternyata, gunung es ini bukan tempat magis, melainkan treadmill raksasa! Portal emasnya cuma lampu neon dilakban! Dan listriknya dipakai menyalakan TV milik seekor Raja Penguin yang asyik menonton sinetron sambil makan popcorn!',.5),
('Tiba-tiba layar TV mati dan muncul tulisan baterai lemah karena Raka berhenti lari! Sang Raja Penguin dengan santai menekan tombol merah besar, tangga kembali berputar kencang, dan dia berteriak: Ayo lari lagi, sinetronku lagi seru-serunya!',1.2)]
def estimate(text,duration):
 words=re.findall(r'\S+',text);weights=[max(1,len(re.sub(r'[^\w]','',w))) for w in words];total=sum(weights);cur=0;out=[]
 for word,weight in zip(words,weights):
  end=cur+duration*weight/total;out.append({'text':word,'start':round(cur,4),'end':round(end,4)});cur=end
 return out
def duration_of(path,text):
 if shutil.which('ffprobe'):
  try:
   v=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(path)],text=True).strip())
   if math.isfinite(v) and v>0:return v,'ffprobe'
  except (ValueError,subprocess.SubprocessError):pass
 return max(4.5,len(text.split())*.44),'estimated'
async def narrate(i,text,skip=False):
 if skip:return None
 temp=AUDIO/f'scene_{i}.part';dest=AUDIO/f'scene_{i}.mp3';words=[]
 try:
  import edge_tts
  with temp.open('wb') as out:
   async for part in edge_tts.Communicate(text,'id-ID-ArdiNeural',rate='+1%',pitch='+0Hz',boundary='WordBoundary',connect_timeout=20,receive_timeout=60,max_retries=2).stream():
    if part['type']=='audio':out.write(part['data'])
    elif part['type']=='WordBoundary':words.append({'text':part['text'],'start':round(part['offset']/1e7,4),'end':round((part['offset']+part['duration'])/1e7,4)})
  if temp.stat().st_size<1000:raise ValueError('audio empty')
  temp.replace(dest);duration,source=duration_of(dest,text)
  if source=='estimated' and words:duration=max(duration,words[-1]['end']+.25)
  good=bool(words) and all(0<=w['start']<=w['end']<=duration+.2 for w in words) and all(words[j]['start']<=words[j+1]['start'] for j in range(len(words)-1))
  return {'duration':duration,'words':words if good else estimate(text,duration),'timingSource':'WordBoundary' if good else 'estimated-'+source,'audio':f'audio/scene_{i}.mp3'}
 except Exception as exc:
  print(f'WARNING: scene {i}: {type(exc).__name__}: {str(exc)[:200]} — no voice, subtitles estimated.',flush=True);return None
 finally:temp.unlink(missing_ok=True)
def make_timeline(clips):
 frames=[max(math.ceil((clip['duration']+(max(SCENES[i][1],2.5) if i==4 else SCENES[i][1]))*FPS),240) for i,clip in enumerate(clips)]
 # Guarantee 72 seconds without truncating or changing voice speed.
 missing=max(0,2160-sum(frames))
 for i in range(missing):frames[i%len(frames)]+=1
 cursor=0;scenes=[]
 for i,clip in enumerate(clips):
  scenes.append({'id':i+1,'text':SCENES[i][0],'audio':clip['audio'],'duration':round(clip['duration'],4),'audioFrames':math.ceil(clip['duration']*FPS),'pauseAfter':SCENES[i][1],'actualPauseAfter':round(frames[i]/FPS-clip['duration'],3),'startFrame':cursor,'durationFrames':frames[i],'words':clip['words'],'timingSource':clip['timingSource']});cursor+=frames[i]
 return {'title':'Misi Sepatu Mentega','fps':FPS,'width':1080,'height':1920,'totalFrames':cursor,'totalSeconds':round(cursor/FPS,3),'voice':'id-ID-ArdiNeural','voiceRate':'+1%','voicePitch':'+0Hz','scenes':scenes}
def write_wav(path,dur,fn):
 n=int(RATE*dur);buf=bytearray()
 with wave.open(str(path),'wb') as f:
  f.setnchannels(1);f.setsampwidth(2);f.setframerate(RATE)
  for i in range(n):
   x=max(-1.,min(1.,fn(i/RATE,dur)));buf.extend(struct.pack('<h',int(x*32767)))
   if len(buf)>=32768:f.writeframesraw(buf);buf.clear()
  if buf:f.writeframesraw(buf)
def make_audio(length,folder=AUDIO):
 folder.mkdir(parents=True,exist_ok=True);rng=random.Random(7321);pi=math.pi;s=math.sin
 def env(t,d,fade=.04):return min(1,t/fade,max(0,(d-t)/.18))
 def tune(t,d,notes,tempo):
  beat=int(t*tempo);local=(t*tempo)%1;freq=notes[beat%len(notes)]
  return min(1,t/1.5,(d-t)/1.5)*((.10*s(2*pi*freq*t)+.04*s(2*pi*freq*2*t))*math.exp(-local*4)+.035*s(2*pi*freq*.5*t))
 write_wav(folder/'bgm_adventure.wav',length+1,lambda t,d:tune(t,d,[196,246.94,293.66,329.63,293.66,246.94,220,174.61],2.8))
 write_wav(folder/'bgm_royal.wav',length+1,lambda t,d:tune(t,d,[146.83,185,220,293.66,261.63,220,174.61,196],2.2))
 effects={
 'sparkle':(1.1,lambda t,d:.15*s(2*pi*(950*t+900*t*t))*env(t,d)*math.exp(-2*t)),
 'slip':(.8,lambda t,d:(.18*s(2*pi*(250*t+800*t*t))+.06*rng.uniform(-1,1))*env(t,d)),
 'patter':(2.5,lambda t,d:(.16*s(2*pi*130*t)+.11*rng.uniform(-1,1))*math.exp(-25*((t*6)%1))*env(t,d)),
 'inhale':(1.25,lambda t,d:(.12*rng.uniform(-1,1)+.07*s(2*pi*180*t))*max(0,s(2*pi*1.6*t))*(t/d)*env(t,d)),
 'sneeze':(.85,lambda t,d:(.35*rng.uniform(-1,1)+.16*s(2*pi*145*t))*math.exp(-3.5*t)),
 'slide':(1.7,lambda t,d:(.14*rng.uniform(-1,1)+.08*s(2*pi*(180*t+200*t*t)))*env(t,d)),
 'crash':(.95,lambda t,d:(.22*rng.uniform(-1,1)+.2*s(2*pi*80*t))*math.exp(-5*t)),
 'boom':(1.7,lambda t,d:(.25*s(2*pi*(85*t-15*t*t))+.09*rng.uniform(-1,1))*math.exp(-2*t)),
 'lowbat':(1.2,lambda t,d:.18*s(2*pi*810*t)*(1 if (t%.35)<.16 else 0)*env(t,d)),
 'button':(.55,lambda t,d:(.15*rng.uniform(-1,1)*math.exp(-25*t)+.19*s(2*pi*1200*t)*math.exp(-6*t)))}
 for name,(dur,fn) in effects.items():write_wav(folder/f'sfx_{name}.wav',dur,fn)
async def main(no_tts=False):
 AUDIO.mkdir(parents=True,exist_ok=True);DATA.mkdir(parents=True,exist_ok=True);clips=[]
 for i,(text,_) in enumerate(SCENES,1):
  clip=await narrate(i,text,no_tts)
  if clip is None:
   dur=max(4.5,len(text.split())*.44);clip={'duration':dur,'words':estimate(text,dur),'timingSource':'estimated-no-voice','audio':None}
  print(f"Scene {i}: {clip['duration']:.2f}s ({clip['timingSource']})",flush=True);clips.append(clip)
 timeline=make_timeline(clips);make_audio(timeline['totalSeconds']);(DATA/'timeline.json').write_text(json.dumps(timeline,ensure_ascii=False,indent=2)+'\n')
 print(f"Total: {timeline['totalSeconds']:.3f} seconds, {timeline['totalFrames']} frames @ 30fps",flush=True)
 if timeline['totalFrames']<1950:raise RuntimeError('Durasi di bawah 65 detik')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--no-tts',action='store_true');asyncio.run(main(p.parse_args().no_tts))
