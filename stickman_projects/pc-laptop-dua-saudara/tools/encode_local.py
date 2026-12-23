#!/usr/bin/env python3
"""Encode frame Lite3D + narasi menjadi MP4 H.264/AAC tanpa Chromium."""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import subprocess
from pathlib import Path

PROJECT = Path(__file__).resolve().parents[1]
LOCAL = PROJECT / '.tools' / 'ffmpeg' / 'bin'


def binary(name):
    local=LOCAL/name
    if local.exists(): return str(local)
    found=shutil.which(name)
    if found: return found
    subprocess.run([str(PROJECT/'tools'/'build_ffmpeg.sh')],check=True)
    return str(local)


def next_version(folder,stem):
    folder.mkdir(parents=True,exist_ok=True)
    versions=[]
    for p in folder.glob(f'{stem}_v*.mp4'):
        m=re.search(r'_v(\d+)\.mp4$',p.name)
        if m: versions.append(int(m.group(1)))
    return folder/f'{stem}_v{max(versions,default=0)+1}.mp4'


def probe(path):
    data=subprocess.check_output([binary('ffprobe'),'-v','error','-show_streams','-show_format','-of','json',str(path)],text=True)
    return json.loads(data)


def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--frames-dir',type=Path,default=PROJECT/'render'/'local'/'1080x1920')
    ap.add_argument('--output',type=Path)
    ap.add_argument('--bitrate',default='3M')
    ap.add_argument('--audio-bitrate',default='192k')
    ap.add_argument('--overwrite',action='store_true')
    a=ap.parse_args()
    tl=json.loads((PROJECT/'timeline.json').read_text(encoding='utf-8'))
    count=tl['totalFrames']; frames=a.frames_dir
    missing=[i for i in range(count) if not (frames/f'f{i:06d}.jpg').exists()]
    if missing: raise SystemExit(f'{len(missing)} frame hilang; pertama: {missing[:10]}')
    stem=re.sub(r'[^\w\-]+','_',tl['title']).strip('_') or 'video'
    out=a.output or next_version(PROJECT/'exports',stem)
    if out.exists() and not a.overwrite: raise SystemExit(f'Output sudah ada: {out}; gunakan --overwrite')
    out.parent.mkdir(parents=True,exist_ok=True)
    cmd=[binary('ffmpeg'),'-hide_banner','-loglevel','error','-y','-framerate',str(tl['fps']),'-start_number','0','-i',str(frames/'f%06d.jpg'),'-i',str(PROJECT/tl['audio']),'-map','0:v:0','-map','1:a:0','-c:v','libopenh264','-b:v',a.bitrate,'-pix_fmt','yuv420p','-r',str(tl['fps']),'-c:a','aac','-b:a',a.audio_bitrate,'-ar','48000','-movflags','+faststart','-shortest','-metadata',f'title={tl["title"]}','-metadata','comment=Visual kode; Lite3D software + Skia CPU; narasi Bahasa Indonesia',str(out)]
    subprocess.run(cmd,check=True)
    data=probe(out); video=next(s for s in data['streams'] if s['codec_type']=='video'); audio=next(s for s in data['streams'] if s['codec_type']=='audio')
    duration=float(data['format']['duration']); frames_actual=int(video.get('nb_frames',0))
    if (video['width'],video['height'],video['r_frame_rate'],video['codec_name'])!=(tl['width'],tl['height'],f'{tl["fps"]}/1','h264'): raise SystemExit(f'Format video salah: {video}')
    if frames_actual!=count: raise SystemExit(f'Frame MP4 {frames_actual} != timeline {count}')
    if abs(duration-tl['duration'])>.08: raise SystemExit(f'Durasi MP4 {duration} != timeline {tl["duration"]}')
    if audio['codec_name']!='aac': raise SystemExit(f'Audio bukan AAC: {audio}')
    sha=hashlib.sha256(); size=out.stat().st_size
    with out.open('rb') as f:
        for block in iter(lambda:f.read(1024*1024),b''): sha.update(block)
    meta={'file':out.name,'size':size,'sha256':sha.hexdigest(),'duration':duration,'frames':frames_actual,'fps':tl['fps'],'width':video['width'],'height':video['height'],'videoCodec':video['codec_name'],'audioCodec':audio['codec_name'],'audioChannels':audio.get('channels'),'audioSampleRate':audio.get('sample_rate'),'backend':'lite','raster':'Skia CPU'}
    (out.parent/'LATEST.txt').write_text(out.name+'\n',encoding='utf-8')
    (out.parent/'metadata.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(meta,ensure_ascii=False,indent=2))

if __name__=='__main__': main()
