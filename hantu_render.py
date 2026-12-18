#!/usr/bin/env python3
"""hantu_render.py — render satu blok frame dari .blend (dipanggil workflow paralel).

Env:
  HANTU_BLEND    path .blend        (default build/hantu/hantu-sekolah.blend)
  HANTU_START    frame awal (1)
  HANTU_END      frame akhir (2700)
  HANTU_RES      lebar render (1080)
  HANTU_PERCENT  persentase (100)
  HANTU_SAMPLES  taa_render_samples (32)
  HANTU_OUT      folder output PNG  (build/hantu/frames)
"""
import os
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)
import bpy  # noqa: E402


def main():
    blend = os.path.abspath(os.environ.get("HANTU_BLEND", os.path.join(ROOT, "build", "hantu", "hantu-sekolah.blend")))
    if os.path.exists(blend) and not bpy.data.filepath:
        bpy.ops.wm.open_mainfile(filepath=blend)
    sc = bpy.context.scene
    start = int(os.environ.get("HANTU_START", "1"))
    end = int(os.environ.get("HANTU_END", str(sc.frame_end)))
    res = int(os.environ.get("HANTU_RES", "1080"))
    pct = int(os.environ.get("HANTU_PERCENT", "100"))
    samples = int(os.environ.get("HANTU_SAMPLES", "32"))
    out = os.path.abspath(os.environ.get("HANTU_OUT", os.path.join(ROOT, "build", "hantu", "frames")))
    os.makedirs(out, exist_ok=True)
    sc.frame_start = start
    sc.frame_end = end
    sc.render.resolution_x = res
    sc.render.resolution_y = int(round(res * 1920.0 / 1080.0))
    sc.render.resolution_percentage = pct
    try:
        sc.eevee.taa_render_samples = samples
    except Exception:
        pass
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    sc.render.image_settings.compression = 12
    sc.render.filepath = os.path.join(out, "frame_")
    print("[render] frame %d..%d @ %dx%d (%d%%, %d samples) -> %s" %
          (start, end, sc.render.resolution_x, sc.render.resolution_y, pct, samples, out))
    bpy.ops.render.render(animation=True)
    print("[render] selesai %d..%d" % (start, end))


if __name__ == "__main__":
    main()
