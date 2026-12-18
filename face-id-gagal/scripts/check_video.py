import json,pathlib,subprocess
root=pathlib.Path(__file__).resolve().parents[1];path=root/'out'/'face-id-gagal.mp4';timeline=json.loads((root/'src/data/timeline.json').read_text())
raw=subprocess.run(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(path)],check=True,capture_output=True,text=True);data=json.loads(raw.stdout)
video=next(s for s in data['streams'] if s['codec_type']=='video');audio=next(s for s in data['streams'] if s['codec_type']=='audio')
assert (video['width'],video['height'])==(1080,1920),video
assert video['codec_name']=='h264' and video['pix_fmt'] in ('yuv420p','yuvj420p') and video['avg_frame_rate']=='30/1',video
assert audio['codec_name']=='aac',audio
actual=float(data['format']['duration']);assert abs(actual-timeline['totalSeconds'])<.15,(actual,timeline['totalSeconds'])
print('::notice title=Video verified::'+json.dumps({'duration':actual,'width':video['width'],'height':video['height'],'fps':video['avg_frame_rate'],'video':video['codec_name'],'audio':audio['codec_name'],'size':path.stat().st_size}))
