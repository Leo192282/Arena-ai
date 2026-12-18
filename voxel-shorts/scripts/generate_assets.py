#!/usr/bin/env python3
"""Indonesian narration with word timings, offline subtitles fallback and procedural audio."""
import argparse,asyncio,json,math,random,re,shutil,struct,subprocess,wave
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]; AUDIO=ROOT/'public/audio'; DATA=ROOT/'src/data';FPS=30;RATE=22050
STORIES={
'statue':[
('Steve nyasar ke kota bawah tanah misterius yang seluruh warganya adalah penjaga blok tanah super galak!',.3),
('Sialnya, tanpa sengaja kaki Steve menginjak satu-satunya blok rumput keramat di kota itu!',.3),
('Biar tidak ditangkap, Steve langsung membeku pura-pura jadi patung dengan pose paling konyol selama lima jam penuh!',.4),
('Sang kepala penjaga mendekat... menatap wajah Steve lima senti di depan hidungnya... sampai tiba-tiba...',.4),
('HATCHIII! Topeng tanah si penjaga terpental lepas... dan ternyata isinya pemain culun yang sama-sama nyasar!',.5),
('Mendengar itu, seluruh patung di kota ikut melepas topeng dan berteriak lega... karena ternyata mereka semua sesama pemain nyasar yang takut bergerak sejak tahun lalu!',1.2)],
'cheese':[
('Steve terbangun di pulau melayang yang seluruh bloknya terbuat dari keju raksasa!',.5),
('Wanginya bikin lapar. Baru saja Steve mau mencicipi, perutnya tiba-tiba keroncongan keras!',.4),
('Suara itu mengguncang pulau! Blok keju mulai retak dan berjatuhan.',.4),
('Steve terpeleset ke tepi pulau dan hampir jatuh ke dalam kekosongan!',.4),
('Setelah berhasil naik, Steve mengintip ke bawah... lalu wajahnya langsung pucat.',.5),
('Ternyata itu bukan pulau! Pulau keju itu hanyalah camilan di atas sendok raksasa milik Ender Dragon!',1.5)]}
def estimate(text,duration):
 ws=re.findall(r'\S+',text);weights=[max(1,len(re.sub(r'[^\w]','',w))) for w in ws];total=sum(weights);cursor=0;out=[]
 for w,n in zip(ws,weights):
  end=cursor+duration*n/total;out.append({'text':w,'start':round(cursor,4),'end':round(end,4)});cursor=end
 return out
def probe(path):
 p=subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(path)],capture_output=True,text=True,check=True)
 return float(p.stdout.strip())
async def voice(path,text,disabled):
 if disabled:return None
 tmp=path.with_suffix('.tmp');words=[]
 try:
  import edge_tts
  with tmp.open('wb') as output:
   async for part in edge_tts.Communicate(text,'id-ID-ArdiNeural',rate='+4%',boundary='WordBoundary',connect_timeout=20,receive_timeout=45,max_retries=2).stream():
    if part['type']=='audio':output.write(part['data'])
    elif part['type']=='WordBoundary':words.append({'text':part['text'],'start':round(part['offset']/1e7,4),'end':round((part['offset']+part['duration'])/1e7,4)})
  if tmp.stat().st_size<1000:raise ValueError('empty audio')
  duration=probe(tmp);tmp.replace(path)
  valid=bool(words) and all(0<=x['start']<=x['end']<=duration+.2 for x in words) and all(words[j]['start']<=words[j+1]['start'] for j in range(len(words)-1))
  return {'duration':duration,'words':words if valid else estimate(text,duration),'source':'WordBoundary' if valid else 'estimated','audio':str(path.relative_to(ROOT/'public'))}
 except Exception as e:
  print('TTS tidak tersedia; subtitle estimasi tanpa narasi:',type(e).__name__,str(e)[:180],flush=True);return None
 finally:tmp.unlink(missing_ok=True)
def wav(path,duration,fn):
 n=int(duration*RATE);buf=bytearray()
 with wave.open(str(path),'wb') as f:
  f.setnchannels(1);f.setsampwidth(2);f.setframerate(RATE)
  for i in range(n):
   x=max(-1,min(1,fn(i/RATE,duration)));buf+=struct.pack('<h',int(x*32767))
   if len(buf)>=32768:f.writeframesraw(buf);buf.clear()
  if buf:f.writeframesraw(buf)
def sound(folder,length):
 folder.mkdir(parents=True,exist_ok=True);rng=random.Random(729);pi=math.pi;sin=math.sin
 def env(t,d):return min(1,t/.03,max(0,(d-t)/.15))
 notes=[130.81,155.56,196,174.61,146.83,116.54,155.56,196]
 def music(t,d):
  beat=int(t*3.2);x=(t*3.2)%1;f=notes[beat%len(notes)];pulse=(1 if sin(2*pi*f*t)>0 else -1)*.045*math.exp(-4*x)
  return (pulse+.036*sin(2*pi*f/2*t)+.018*sin(2*pi*f*2*t)*math.exp(-5*x))*min(1,t/1.3,(d-t)/1.3)
 def noise(t,d):return rng.uniform(-1,1)*env(t,d)
 wav(folder/'bgm_sneaky.wav',length+1,music)
 effects={
 'sfx_step':(.28,lambda t,d:(.22*sin(2*pi*90*t)+.12*rng.uniform(-1,1))*math.exp(-12*t)),
 'sfx_alert':(.55,lambda t,d:.22*sin(2*pi*(800*t+350*t*t))*env(t,d)),
 'sfx_tick':(.12,lambda t,d:(.16*sin(2*pi*1800*t)+.07*rng.uniform(-1,1))*math.exp(-35*t)),
 'sfx_hmm':(.95,lambda t,d:.16*sin(2*pi*95*t+1.5*sin(2*pi*4*t))*env(t,d)),
 'sfx_sneeze':(1.05,lambda t,d:(.30*rng.uniform(-1,1)+.13*sin(2*pi*(180*t-40*t*t)))*math.exp(-3*t)),
 'sfx_twist':(1.3,lambda t,d:(.24*sin(2*pi*(100*t-25*t*t))+.08*rng.uniform(-1,1))*math.exp(-2*t)),
 'sfx_stomach':(1.35,lambda t,d:(.19*sin(2*pi*(65*t+3*sin(9*t)))+.08*rng.uniform(-1,1))*env(t,d)),
 'sfx_quake':(1.8,lambda t,d:(.16*sin(2*pi*43*t)+.12*rng.uniform(-1,1))*env(t,d)),
 'sfx_crack':(.55,lambda t,d:.3*rng.uniform(-1,1)*math.exp(-9*t)),
 'sfx_fall':(.9,lambda t,d:(.16*sin(2*pi*(700*t-300*t*t))+.08*rng.uniform(-1,1))*env(t,d)),
 'sfx_whoosh':(1.2,lambda t,d:(.18*rng.uniform(-1,1)+.08*sin(2*pi*(80*t+150*t*t)))*sin(pi*t/d)**2),
 'sfx_dragon':(1.8,lambda t,d:(.16*sin(2*pi*(57*t+2*sin(8*t)))+.12*rng.uniform(-1,1))*env(t,d))}
 for name,(duration,fn) in effects.items():wav(folder/(name+'.wav'),duration,fn)
async def main(no_tts):
 for story,scenes in STORIES.items():
  folder=AUDIO/story;folder.mkdir(parents=True,exist_ok=True);cursor=0;timeline=[]
  for i,(text,pause) in enumerate(scenes):
   result=await voice(folder/f'scene_{i+1}.mp3',text,no_tts)
   if result is None:
    duration=max(3.6,len(text.split())/2.5);result={'duration':duration,'words':estimate(text,duration),'source':'estimated-no-voice','audio':None}
   frames=max(math.ceil((result['duration']+pause)*FPS),216 if story=='cheese' else 195)
   timeline.append({'id':i+1,'text':text,'audio':result['audio'],'duration':result['duration'],'audioFrames':math.ceil(result['duration']*FPS),'startFrame':cursor,'durationFrames':frames,'pauseAfter':pause,'words':result['words'],'timingSource':result['source']});cursor+=frames
  out={'title':story,'fps':FPS,'totalFrames':cursor,'totalSeconds':cursor/FPS,'scenes':timeline};DATA.mkdir(parents=True,exist_ok=True);(DATA/f'{story}.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');sound(folder,cursor/FPS)
  print(story,round(cursor/FPS,2),[s['timingSource'] for s in timeline],flush=True)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--no-tts',action='store_true');asyncio.run(main(p.parse_args().no_tts))
