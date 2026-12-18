import os, shutil, subprocess, sys
from pathlib import Path
root=Path(__file__).resolve().parent
os.chdir(root)
for program in ('blender','ffmpeg'):
    if not shutil.which(program): sys.exit(program+' tidak ditemukan di PATH')
for source in ('build/budi_obby.blend','build/master.wav','build/sub.ass'):
    if not Path(source).exists(): sys.exit('File tidak ditemukan: '+source)
Path('out').mkdir(exist_ok=True)
Path('build/frames').mkdir(exist_ok=True)
subprocess.run(['blender','--background','build/budi_obby.blend','-a'],check=True)
subprocess.run(['ffmpeg','-y','-framerate','30','-pattern_type','glob','-i','build/frames/frame*.png','-c:v','libx264','-pix_fmt','yuv420p','build/video_only.mp4'],check=True)
subprocess.run(['ffmpeg','-y','-i','build/video_only.mp4','-i','build/master.wav','-vf','ass=build/sub.ass','-c:v','libx264','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-shortest','out/budi-obby-remote.mp4'],check=True)
