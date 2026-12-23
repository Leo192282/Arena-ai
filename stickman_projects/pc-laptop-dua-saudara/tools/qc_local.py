#!/usr/bin/env python3
"""QC frame 1080p, caption, identitas Leo, audio, dan contact sheet."""
from __future__ import annotations

import argparse
import json
import shutil
import subprocess
import wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

PROJECT=Path(__file__).resolve().parents[1]
SKILL=PROJECT.parents[1]/'.claude'/'skills'/'creative-aldi-stickman-animation'


def binary(name):
    p=PROJECT/'.tools'/'ffmpeg'/'bin'/name
    return str(p) if p.exists() else shutil.which(name)


def probe(path):
    ffprobe=binary('ffprobe')
    if not ffprobe: raise RuntimeError('ffprobe tidak tersedia')
    return json.loads(subprocess.check_output([ffprobe,'-v','error','-show_streams','-show_format','-of','json',str(path)],text=True))


def relative(path):
    try: return str(Path(path).resolve().relative_to(PROJECT))
    except ValueError: return str(path)


def contact(frames,folder,tl):
    folder.mkdir(parents=True,exist_ok=True)
    samples=[150,724,1383,2153,3214,3706,5057,5650]
    sheet=Image.new('RGB',(1080,1000),(15,23,42)); draw=ImageDraw.Draw(sheet)
    font=ImageFont.truetype(str(SKILL/'assets'/'fonts'/'Poppins-Bold.ttf'),18)
    colors={}
    for i,f in enumerate(samples):
        path=frames/f'f{f:06d}.jpg'
        im=Image.open(path).convert('RGB'); im=im.resize((270,480),Image.Resampling.LANCZOS)
        x=(i%4)*270; y=(i//4)*500; sheet.paste(im,(x,y)); draw.text((x+10,y+481),f'S{i+1:02d}  •  {f/30:.1f}s',font=font,fill='#e2f6ff')
        a=np.asarray(im,dtype=np.int16); orange=((a[:,:,0]>210)&(a[:,:,1]>75)&(a[:,:,1]<155)&(a[:,:,2]<65)).sum(); blue=((a[:,:,0]<85)&(a[:,:,1]>70)&(a[:,:,1]<145)&(a[:,:,2]>180)).sum(); colors[f's{i+1:02d}']={'orange':int(orange),'blue':int(blue)}
    path=folder/'contact_sheet.jpg'; sheet.save(path,quality=94)
    return path,colors


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--frames-dir',type=Path,default=PROJECT/'render'/'local'/'1080x1920')
    ap.add_argument('--video',type=Path)
    ap.add_argument('--out',type=Path,default=PROJECT/'qc')
    a=ap.parse_args(); a.out.mkdir(parents=True,exist_ok=True)
    tl=json.loads((PROJECT/'timeline.json').read_text(encoding='utf-8')); captions=json.loads((PROJECT/'captions.json').read_text(encoding='utf-8'))
    missing=[]; black=[]; frozen=[]; errors=[]; prev=None; run=0; longest=0; longest_start=0; cur_start=0
    for i in range(tl['totalFrames']):
        p=a.frames_dir/f'f{i:06d}.jpg'
        if not p.exists(): missing.append(i); continue
        try:
            with Image.open(p) as im:
                if im.size!=(tl['width'],tl['height']): errors.append({'frame':i,'error':f'dimensi {im.size}'})
                im=im.convert('L').resize((160,284),Image.Resampling.BILINEAR); arr=np.asarray(im,dtype=np.float32)
            if arr.mean()<8 and arr.std()<5: black.append(i)
            if prev is not None:
                diff=float(np.abs(arr-prev).mean())
                if diff<.05:
                    if run==0: cur_start=i-1
                    run+=1
                    if run>longest: longest=run; longest_start=cur_start
                else:
                    if run>=30: frozen.append({'start':cur_start,'end':i-1,'frames':run+1})
                    run=0
            prev=arr
        except Exception as e: errors.append({'frame':i,'error':str(e)})
    if run>=30: frozen.append({'start':cur_start,'end':tl['totalFrames']-1,'frames':run+1})
    bad_caps=[c for c in captions if len(c['text'].split())>3 or c['end']<=c['start'] or c['start']<0 or c['end']>tl['duration']]
    overlap=[(x['text'],y['text']) for x,y in zip(captions,captions[1:]) if x['end']>y['start']]
    with wave.open(str(PROJECT/tl['audio']),'rb') as w:
        audio={'duration':w.getnframes()/w.getframerate(),'channels':w.getnchannels(),'sampleRate':w.getframerate(),'sampleWidth':w.getsampwidth()}
    sheet,leo=contact(a.frames_dir,a.out,tl)
    video=probe(a.video) if a.video and a.video.exists() else None
    if video and 'filename' in video.get('format',{}): video['format']['filename']=relative(video['format']['filename'])
    ok=not missing and not errors and not black and not frozen and not bad_caps and not overlap
    report={'ok':ok,'framesExpected':tl['totalFrames'],'framesMissing':missing,'frameErrors':errors,'blackFrames':black,'frozenRuns':frozen,'longestNearIdenticalRun':{'start':longest_start,'frames':longest+1 if longest else 0},'captions':{'count':len(captions),'maxWords':max(len(c['text'].split()) for c in captions),'invalid':bad_caps,'overlap':overlap},'audio':audio,'leoColorSamples':leo,'contactSheet':relative(sheet),'video':video,'backend':'lite','raster':'Skia CPU'}
    (a.out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'ok':ok,'frames':tl['totalFrames'],'missing':len(missing),'black':len(black),'frozenRuns':len(frozen),'captionCount':len(captions),'contactSheet':str(sheet),'report':str(a.out/'report.json')},ensure_ascii=False,indent=2))
    if not ok: raise SystemExit(1)

if __name__=='__main__': main()
