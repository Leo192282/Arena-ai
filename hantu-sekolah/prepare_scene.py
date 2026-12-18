"""Simpan scene hasil script asli, lalu render beberapa frame uji."""
import bpy, pathlib, time, json
root=pathlib.Path.cwd(); out=root/'hantu-sekolah'/'build';out.mkdir(parents=True,exist_ok=True)
s=bpy.context.scene
assert all(bpy.data.objects.get(n) for n in ('C01_Raka','C02_Luna','C03_Kael','C04_Mika','C05_Zane','C06_Penjaga','C07_Nana','C08_Dimas','C09_Noel','C10_Bibi'))
assert (out/'subtitle.srt').exists()
assert sum(1 for line in (out/'subtitle.srt').read_text(encoding='utf8').splitlines() if '-->' in line)==22
s.render.resolution_x=1080;s.render.resolution_y=1920;s.render.resolution_percentage=100;s.render.fps=30
s.frame_start=1;s.frame_end=2700;s.render.image_settings.file_format='PNG';s.render.filepath='//frames/frame'
s.frame_set(1);bpy.ops.wm.save_as_mainfile(filepath=str(out/'hantu-sekolah.blend'))
s.render.resolution_x=360;s.render.resolution_y=640
if hasattr(s,'eevee'):s.eevee.taa_render_samples=8
for f in (100,220,375,820,1870,2240):
    s.frame_set(f);s.render.filepath=str(out/f'check_{f}.png');bpy.ops.render.render(write_still=True)
s.render.resolution_x=1080;s.render.resolution_y=1920
s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=90
s.frame_set(375);s.render.filepath=str(out/'check_HD_375.jpg')
t0=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=round(time.monotonic()-t0,2)
(out/'benchmark.json').write_text(json.dumps({'native_1080p_frame_seconds':elapsed,'samples':8}))
print('::notice title=Scene::10 procedural avatars, 22 subtitle cues, frames 1–2700, previews generated.')
