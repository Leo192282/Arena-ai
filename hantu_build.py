#!/usr/bin/env python3
"""hantu_build.py — entry point Blender untuk "HANTU SEKOLAH JAM 12 MALAM".

  1) Bangun scene 3D (set + 10 karakter R15 + animasi + kamera + lampu + render)
  2) Simpan build/hantu/hantu-sekolah.blend
  3) Render beberapa frame uji ke build/hantu/checks/check_*.png

Pakai (Blender 3.6 / 4.0-4.3+, headless):
  xvfb-run -a blender --background --factory-startup --python-exit-code 1 --python hantu_build.py
  # atau di UI Blender: Tab Scripting -> Open -> hantu_build.py -> Run Script
"""
import os
import sys
import traceback

ROOT = os.path.dirname(os.path.abspath(__file__))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

import bpy  # noqa: E402

OUT = os.path.join(ROOT, "build", "hantu")
CHECKS = os.path.join(OUT, "checks")
CHECK_FRAMES = [int(x) for x in os.environ.get("HANTU_CHECK_FRAMES", "30,300,760,820,1035,1090,1094,1098,1600,1845,2620").split(",") if x.strip()]
DO_CHECKS = os.environ.get("HANTU_CHECKS", "1") != "0"


def main():
    os.makedirs(CHECKS, exist_ok=True)
    from hantu import build_hantu
    tl = build_hantu.build(clean=True)
    blend = os.path.join(OUT, "hantu-sekolah.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend)
    print("[OK] .blend tersimpan:", blend)
    print("[timeline] march=%s shadow_walk=%s bibi_run=%s shadow_leave=%s" %
          (tl.log.get("march"), tl.log.get("shadow_walk"), tl.log.get("bibi_run"), tl.log.get("shadow_leave")))

    # validasi posisi (samakan dengan validate() roblox_story)
    bad = []
    for f in range(1, 2701, 5):
        P = {k: tl.pos_at(k, f) for k in tl.kf}
        for i, a in enumerate(tl.kf):
            pa = P[a]
            if pa[1] >= 0 and abs(pa[0]) > 4.3:
                bad.append((f, a, "TEMBUS DINDING"))
            if pa[1] > 30 or pa[1] < -25:
                bad.append((f, a, "KELUAR SET"))
            if abs(pa[2]) > 0.2:
                bad.append((f, a, "MELAYANG/TENGGELAM"))
            for b in list(tl.kf)[i + 1:]:
                if ((pa[0] - P[b][0]) ** 2 + (pa[1] - P[b][1]) ** 2) ** 0.5 < 1.2:
                    bad.append((f, "%sx%s" % (a, b), "TABRAKAN"))
    print("=== VALIDASI:", "AMAN" if not bad else "%d MASALAH" % len(bad))
    for b in bad[:30]:
        print("  ", b)

    if DO_CHECKS:
        sc = bpy.context.scene
        sc.render.resolution_x = 360
        sc.render.resolution_y = 640
        try:
            sc.eevee.taa_render_samples = 8
        except Exception:
            pass
        for f in CHECK_FRAMES:
            sc.frame_set(f)
            # kamera aktif mengikuti marker
            marker = None
            for m in sc.timeline_markers:
                if m.frame <= f and (marker is None or m.frame > marker.frame):
                    marker = m
            if marker is not None and marker.camera is not None:
                sc.camera = marker.camera
            sc.render.filepath = os.path.join(CHECKS, "check_%04d.png" % f)
            bpy.ops.render.render(write_still=True)
            print("[check] frame %d -> %s (cam %s)" % (f, sc.render.filepath, sc.camera.name if sc.camera else "-"))
        sc.render.resolution_x = 1080
        sc.render.resolution_y = 1920
    print("[SELESAI] hantu_build")


if __name__ == "__main__":
    try:
        main()
    except Exception:
        traceback.print_exc()
        sys.exit(1)
