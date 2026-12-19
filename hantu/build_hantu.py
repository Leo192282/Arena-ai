"""hantu/build_hantu.py — pembangun scene Blender 3D "HANTU SEKOLAH JAM 12 MALAM".

Entry point (dipanggil dari hantu_build.py di root):
  - Set 3D: halaman + gerbang + lorong 10x30 (6 pintu berbingkai, jendela, papan nama, plafon + lampu)
  - 10 karakter R15 3D (hantu/characters.py) + Teddy_Prop, C10_Teddy, C05_Sunglasses, EyeGlow
  - Animasi tersinkron ke timeline (hantu/anim.py)
  - Kamera per-shot dengan marker timeline + lampu sinematik
  - Render setting EEVEE + AgX/Filmic + Compositor Glare (bloom), kompatibel 3.6 & 4.2+
"""
import math
import bpy
from mathutils import Vector, Euler

from . import kit as K
from . import anim as A
from . import characters as C
from . import motion as MOT

R = math.radians
RES_X, RES_Y = 1080, 1920
FPS = 30


# ------------------------------------------------------------------ set 3D
def build_set(col):
    M = K.mat
    m_floor_l = M("M_LantaiLorong", "#1C2333", 0.35, coat=0.4, noise=0.25, noise_scale=140)
    m_floor_h = M("M_LantaiHalaman", "#252A31", 0.7, coat=0.1, noise=0.35, noise_scale=90)
    m_wall = M("M_DindingLorong", "#242C40", 0.82, coat=0.05, noise=0.35, noise_scale=70)
    m_wall_low = M("M_DindingBawah", "#1A2133", 0.7, noise=0.3)
    m_ceil = M("M_Plafon", "#2C3448", 0.9, noise=0.25)
    m_door = M("M_Pintu", "#6A4A2C", 0.55, coat=0.25, noise=0.3, noise_scale=180)
    m_frame = M("M_PintuBingkai", "#3B2C1D", 0.55, coat=0.2)
    m_gold = M("M_GerangPintu", "#C9A227", 0.28, metal=0.95, coat=0.25)
    m_glass = M("M_Jendela", "#0F1A30", 0.06, coat=0.95, spec=0.9, emission="#4C6FA8", emit=0.4)
    m_gate = M("M_Gerbang", "#1F2633", 0.42, coat=0.35, metal=0.55)
    m_fence = M("M_Pagar", "#2B3242", 0.5, metal=0.5)
    m_lamp = M("M_LampuBadan", "#9FC4FF", 0.3, emission="#BFD8FF", emit=7.0)
    m_moon = M("M_Bulan", "#DCE6FF", 0.4, emission="#CFE0FF", emit=6.0)
    m_sign = M("M_PapanNama", "#16233B", 0.35, coat=0.4)
    m_sign_txt = M("M_PapanTeks", "#F2C14E", 0.35, emission="#F2C14E", emit=2.2)
    m_poster = M("M_Poster", "#3B4A66", 0.6, emission="#3B4A66", emit=0.5)

    # ---- lantai
    K.box("FLOOR_LORONG", (10.0, 30.0, 0.20), (0, 15.0, -0.10), m_floor_l, col=col, bevel=0.0)
    K.box("FLOOR_HALAMAN", (14.0, 12.0, 0.20), (0, -6.0, -0.10), m_floor_h, col=col, bevel=0.0)
    # garis ubin lorong (tipis, tidak menghalangi)
    for i, y in enumerate(range(3, 30, 3)):
        K.box("FLOOR_LINE_%02d" % i, (9.9, 0.05, 0.012), (0, float(y), 0.006),
              M("M_Ubin", "#111726", 0.4, coat=0.3), col=col, bevel=0.0)
    # hamparan karpet merah tipis di tengah lorong (estetika sekolah)
    K.box("FLOOR_RUNNER", (1.6, 26.0, 0.012), (0, 15.0, 0.007),
          M("M_Karpet", "#3A1620", 0.95, coat=0.0, noise=0.5, noise_scale=220), col=col, bevel=0.0)

    # ---- dinding & plafon
    K.box("WALL_L", (0.22, 30.0, 3.50), (-5.11, 15.0, 1.75), m_wall, col=col, bevel=0.02)
    K.box("WALL_R", (0.22, 30.0, 3.50), (5.11, 15.0, 1.75), m_wall, col=col, bevel=0.02)
    K.box("WALL_BACK", (10.44, 0.22, 3.50), (0, 30.11, 1.75), m_wall, col=col, bevel=0.02)
    # wainscot (panel dinding bawah) supaya ada kedalaman
    K.box("WALL_L_BAWAH", (0.06, 30.0, 1.05), (-4.97, 15.0, 0.525), m_wall_low, col=col, bevel=0.01)
    K.box("WALL_R_BAWAH", (0.06, 30.0, 1.05), (4.97, 15.0, 0.525), m_wall_low, col=col, bevel=0.01)
    K.box("WALL_L_LIST", (0.08, 30.0, 0.07), (-4.96, 15.0, 1.08), m_frame, col=col, bevel=0.01)
    K.box("WALL_R_LIST", (0.08, 30.0, 0.07), (4.96, 15.0, 1.08), m_frame, col=col, bevel=0.01)
    K.box("CEILING_LORONG", (10.44, 30.4, 0.16), (0, 15.1, 3.575), m_ceil, col=col, bevel=0.0)
    # balok plafon
    for i, y in enumerate((4.0, 10.0, 16.0, 22.0, 28.0)):
        K.box("CEILING_BEAM_%02d" % i, (10.3, 0.22, 0.18), (0, y, 3.42), m_ceil, col=col, bevel=0.02)

    # ---- fasad depan (y = 0) dengan bukaan x -4.2..4.2
    K.box("WALL_FRONT_L", (0.83, 0.22, 3.50), (-4.615, -0.11, 1.75), m_wall, col=col, bevel=0.02)
    K.box("WALL_FRONT_R", (0.83, 0.22, 3.50), (4.615, -0.11, 1.75), m_wall, col=col, bevel=0.02)
    K.box("WALL_FRONT_TOP", (8.40, 0.22, 0.80), (0, -0.11, 3.10), m_wall, col=col, bevel=0.02)
    # papan nama sekolah di atas bukaan
    K.box("SIGN_BOARD", (5.2, 0.16, 0.62), (0, -0.30, 3.24), m_sign, col=col, bevel=0.05, segs=4)
    K.box("SIGN_TEXT", (3.9, 0.05, 0.20), (0, -0.39, 3.26), m_sign_txt, col=col, bevel=0.02)
    for sgn, t in ((-1, "L"), (1, "R")):
        K.box("SIGN_LAMP" + t, (0.14, 0.14, 0.10), (sgn * 2.5, -0.42, 3.02), m_lamp, col=col, bevel=0.03)

    # ---- 6 pintu kelas (3 kiri, 3 kanan), y = 5, 15, 25
    idx = 0
    for sgn, side in ((-1, "L"), (1, "R")):
        for y in (5.0, 15.0, 25.0):
            idx += 1
            x = 5.0 * sgn
            cx = x - 0.10 * sgn                         # panel pintu masuk 0.10 m ke dalam dinding
            # kusen
            K.box("DOOR_%02d_KUSEN_T" % idx, (0.20, 1.36, 0.14), (cx + 0.03 * sgn, y, 2.26), m_frame, col=col, bevel=0.03)
            for dy in (-0.61, 0.61):
                K.box("DOOR_%02d_KUSEN_%s" % (idx, "A" if dy < 0 else "B"), (0.20, 0.14, 2.30),
                      (cx + 0.03 * sgn, y + dy, 1.15), m_frame, col=col, bevel=0.03)
            # daun pintu
            K.box("DOOR_%02d" % idx, (0.10, 1.02, 2.10), (cx, y, 1.05), m_door, col=col, bevel=0.03, segs=3)
            # panel hias pintu (2 panel cekung)
            for k2, zz in enumerate((0.65, 1.45)):
                K.box("DOOR_%02d_PANEL%d" % (idx, k2), (0.03, 0.70, 0.52), (cx - 0.06 * sgn, y, zz), m_frame,
                      col=col, bevel=0.03)
            # jendela kecil pintu
            K.box("DOOR_%02d_JENDELA" % idx, (0.03, 0.46, 0.44), (cx - 0.065 * sgn, y, 1.76), m_glass, col=col, bevel=0.02)
            # gagang emas
            K.box("DOOR_%02d_GAGANG" % idx, (0.06, 0.12, 0.08), (cx - 0.09 * sgn, y + 0.36, 1.02), m_gold,
                  col=col, bevel=0.02)
            K.cyl("DOOR_%02d_GAGANG_LEMPENG" % idx, 0.035, 0.025, (cx - 0.10 * sgn, y + 0.36, 1.02), m_gold,
                  axis="X", col=col, segs=14)
            # nomor kelas di atas pintu
            K.box("DOOR_%02d_NOMOR" % idx, (0.03, 0.26, 0.16), (cx - 0.07 * sgn, y, 2.44), m_sign_txt, col=col, bevel=0.01)

    # ---- jendela tinggi di dinding (sela pintu)
    for i, (sgn, y) in enumerate(((-1, 10.0), (1, 10.0), (-1, 20.0), (1, 20.0))):
        x = 5.0 * sgn
        K.box("WINDOW_%02d" % i, (0.05, 1.70, 1.05), (x - 0.05 * sgn, y, 2.10), m_glass, col=col, bevel=0.02)
        K.box("WINDOW_%02d_FRAME_A" % i, (0.09, 1.86, 0.10), (x - 0.06 * sgn, y, 2.67), m_frame, col=col, bevel=0.02)
        K.box("WINDOW_%02d_FRAME_B" % i, (0.09, 1.86, 0.10), (x - 0.06 * sgn, y, 1.53), m_frame, col=col, bevel=0.02)
        K.box("WINDOW_%02d_MULLION" % i, (0.09, 0.07, 1.05), (x - 0.06 * sgn, y, 2.10), m_frame, col=col, bevel=0.02)
        # poster kecil di bawah jendela
        K.box("POSTER_%02d" % i, (0.04, 0.60, 0.80), (x - 0.04 * sgn, y, 1.05), m_poster, col=col, bevel=0.01)

    # ---- gerbang sekolah di y = -3 (pilar x ±4.4)
    for sgn, t in ((-1, "L"), (1, "R")):
        K.box("GATE_PILAR_" + t, (0.62, 0.62, 2.60), (sgn * 4.4, -3.0, 1.30), m_gate, col=col, bevel=0.06, segs=4)
        K.box("GATE_PILAR_CAP_" + t, (0.78, 0.78, 0.16), (sgn * 4.4, -3.0, 2.68), m_gate, col=col, bevel=0.05, segs=4)
        K.box("GATE_LAMP_" + t, (0.30, 0.30, 0.34), (sgn * 4.4, -3.0, 2.94), m_lamp, col=col, bevel=0.08, segs=4)
    K.box("GATE_TOPBAR", (9.5, 0.34, 0.30), (0, -3.0, 2.42), m_gate, col=col, bevel=0.05, segs=4)
    K.box("GATE_PAGAR_L", (2.4, 0.14, 1.55), (-5.8, -3.0, 0.775), m_fence, col=col, bevel=0.03)
    K.box("GATE_PAGAR_R", (2.4, 0.14, 1.55), (5.8, -3.0, 0.775), m_fence, col=col, bevel=0.03)
    for i in range(5):
        for sgn in (-1, 1):
            K.box("GATE_TIANG_%s%d" % ("L" if sgn < 0 else "R", i), (0.09, 0.22, 1.80),
                  (sgn * (4.75 + i * 0.49), -3.0, 0.90), m_gate, col=col, bevel=0.02)

    # ---- halaman: pohon + bangku + pagar sisi (di luar |x| > 4.5 supaya jalur bebas)
    m_trunk = M("M_BatangPohon", "#3A2A1C", 0.8, noise=0.4)
    m_leaf = M("M_Daun", "#14301F", 0.8, noise=0.4)
    for sgn, t in ((-1, "L"), (1, "R")):
        K.cyl("TREE_TRUNK_" + t, 0.16, 2.4, (sgn * 6.2, -8.6, 1.2), m_trunk, col=col, segs=14, bevel=0.02)
        K.sph("TREE_LEAF_A_" + t, 1.05, (sgn * 6.2, -8.6, 2.9), m_leaf, col=col, scale=(1, 1, 0.9))
        K.sph("TREE_LEAF_B_" + t, 0.75, (sgn * 6.0, -8.3, 3.5), m_leaf, col=col)
        K.sph("TREE_LEAF_C_" + t, 0.65, (sgn * 6.4, -8.9, 3.4), m_leaf, col=col)
        # bangku
        K.box("BENCH_SEAT_" + t, (1.6, 0.42, 0.08), (sgn * 5.6, -5.2, 0.46), m_frame, col=col, bevel=0.03)
        K.box("BENCH_BACK_" + t, (1.6, 0.08, 0.40), (sgn * 5.6, -5.45, 0.72), m_frame, col=col, bevel=0.03)
        for dy in (-0.6, 0.6):
            K.box("BENCH_LEG_%s%s" % (t, "A" if dy < 0 else "B"), (0.08, 0.34, 0.46),
                  (sgn * 5.6 + dy, -5.2, 0.23), m_gate, col=col, bevel=0.02)
    # pagar kiri-kanan halaman
    for sgn, t in ((-1, "L"), (1, "R")):
        K.box("YARD_FENCE_" + t, (0.14, 12.0, 1.35), (sgn * 7.0, -6.0, 0.675), m_fence, col=col, bevel=0.02)
        for i in range(7):
            K.box("YARD_POST_%s%d" % (t, i), (0.24, 0.24, 1.55), (sgn * 7.0, -11.5 + i * 1.9, 0.775), m_gate,
                  col=col, bevel=0.03)

    # ---- langit malam: bulan + awan tipis
    K.sph("MOON", 1.15, (-6.5, 42.0, 12.5), m_moon, col=col, rings=14, segs=20)
    m_cloud = M("M_Awan", "#3A4460", 0.9, emission="#2B3550", emit=0.25)
    for i, (x, y, z, r) in enumerate(((-7.0, 44.0, 9.5, 2.4), (5.5, 46.0, 11.0, 3.0), (0.5, 47.0, 13.5, 2.1))):
        K.sph("CLOUD_%d" % i, r, (x, y, z), m_cloud, col=col, scale=(1.9, 0.5, 0.45), rings=10, segs=16)

    # ---- lampu: LIGHT_Lorong WAJIB (0,15,3) 800 W biru dingin + armatur
    ld = bpy.data.lights.new("LIGHT_Lorong", "POINT")
    ld.energy = 800.0
    ld.color = (0.62, 0.78, 1.0)
    ld.shadow_soft_size = 0.35
    try:
        ld.use_shadow = True
    except Exception:
        pass
    lo = bpy.data.objects.new("LIGHT_Lorong", ld)
    col.objects.link(lo)
    lo.location = Vector((0.0, 15.0, 3.0))
    K.cyl("LIGHT_Lorong_HOUSING", 0.24, 0.10, (0, 15.0, 3.42), m_lamp, col=col, segs=18, bevel=0.02)
    K.cyl("LIGHT_Lorong_ROD", 0.02, 0.18, (0, 15.0, 3.5), m_gate, col=col, segs=8)

    # lampu plafon tambahan tiap 6 m (fill, non-animated)
    for i, y in enumerate((3.0, 9.0, 15.0, 21.0, 27.0)):
        if abs(y - 15.0) < 0.1:
            continue
        K.cyl("CEIL_LAMP_%02d" % i, 0.20, 0.08, (0, y, 3.42), m_lamp, col=col, segs=16, bevel=0.02)
    # lampu halaman
    ld2 = bpy.data.lights.new("LIGHT_Halaman", "POINT")
    ld2.energy = 320.0
    ld2.color = (0.60, 0.74, 1.0)
    ld2.shadow_soft_size = 0.6
    lo2 = bpy.data.objects.new("LIGHT_Halaman", ld2)
    col.objects.link(lo2)
    lo2.location = Vector((0.0, -6.0, 3.6))
    K.cyl("LIGHT_Halaman_HOUSING", 0.22, 0.10, (0, -6.0, 4.0), m_lamp, col=col, segs=16)
    K.cyl("LIGHT_Halaman_POLE", 0.07, 4.0, (0, -6.0, 2.0), m_gate, col=col, segs=12)
    print("[set] 3D set dibuat")
    return col


# ------------------------------------------------------------------ lampu sinematik
def build_lights(col, switch_f=1):
    lights = {}
    lights["lorong"] = bpy.data.objects["LIGHT_Lorong"]
    lights["halaman"] = bpy.data.objects["LIGHT_Halaman"]
    # key bulan dingin dari atas-belakang (rim utara)
    moon = K.add_light(col, "MoonKey", "SUN", (-6, 18, 14), 1.25, color=(0.62, 0.74, 1.0), rot=(R(52), 0, R(24)))
    lights["moon"] = moon
    # fill halaman dari depan (kamera -Y) supaya wajah karakter terbaca
    fh = K.add_light(col, "YardFill", "AREA", (0.0, -11.0, 4.6), 900, color=(0.80, 0.86, 1.0), size=9.0,
                     rot=(R(58), 0, 0))
    lights["yard_fill"] = fh
    # fill lorong: area di atas pintu masuk memancar ke +Y
    fl = K.add_light(col, "HallFill", "AREA", (0.0, 1.0, 3.2), 420, color=(0.82, 0.88, 1.0), size=6.0,
                     rot=(R(-72), 0, 0))
    lights["hall_fill"] = fl
    # rim hangat dari ujung lorong (belakang Penjaga)
    rim = K.add_light(col, "HallRim", "POINT", (0.0, 27.5, 2.6), 260, color=(1.0, 0.62, 0.36), radius=0.8)
    lights["hall_rim"] = rim
    # titik lampu plafon lembut tiap 6 m (fill lembut)
    for i, y in enumerate((3.0, 9.0, 21.0, 27.0)):
        K.add_light(col, "HallLamp_%02d" % i, "POINT", (0, y, 3.15), 160, color=(0.72, 0.82, 1.0), radius=0.5)
    # lampu sorot gerbang (hangat) + lampu isi halaman dari dalam gerbang
    for sgn, t in ((-1, "L"), (1, "R")):
        K.add_light(col, "GateLampLight_" + t, "POINT", (sgn * 4.4, -3.15, 2.9), 95, color=(1.0, 0.80, 0.58), radius=0.3)
    K.add_light(col, "GateFill", "AREA", (0.0, 1.6, 3.0), 260, color=(0.86, 0.90, 1.0), size=6.0,
                rot=(R(-105), 0, 0))
    return lights


# ------------------------------------------------------------------ kamera
def build_cameras(sc, col, switch_f=1):
    cams = []
    tgt = K.empty("CamTarget", (0, 14, 1.4), col=col, size=0.5)
    for i, (f, pos, look, lens, end) in enumerate(A.CAM_SHOTS):
        cd = bpy.data.cameras.new("CAM_%02d" % i)
        cd.lens = float(lens)
        cd.sensor_width = 36.0
        cd.sensor_fit = "HORIZONTAL"     # FOV horizontal 36 mm -> sama dengan kamera 2D (1080 px)
        try:
            cd.clip_start = 0.05
            cd.clip_end = 200.0
        except Exception:
            pass
        co = bpy.data.objects.new("CAM_%02d" % i, cd)
        col.objects.link(co)
        co.location = Vector(pos)
        c = co.constraints.new("TRACK_TO")
        c.target = tgt
        c.track_axis = "TRACK_NEGATIVE_Z"
        c.up_axis = "UP_Y"
        cams.append(dict(f=f, cam=co, end=end))
    # close-up dialog (tipe "cu"): kamera di depan karakter
    for (a, b, who, txt, shot) in A.DIALOG:
        if not shot:
            continue
        kw = {} if shot == "cu" else dict(shot)
        dist = kw.get("dist", 3.0)
        side = kw.get("side", 0.0)
        lens = kw.get("lens", 50)
        h = kw.get("h", 1.55)
        p = TL.pos_at(who, (a + b) // 2)
        rz = p[3]
        fwd = Vector((-math.sin(rz), math.cos(rz), 0.0))
        right = Vector((math.cos(rz), math.sin(rz), 0.0))
        pos = Vector((p[0], p[1], 0.0)) + fwd * dist + right * side
        pos.z = h
        # cegah kamera menembus dinding lorong (|x| < 4.7)
        if p[1] >= 0:
            pos.x = max(-4.65, min(4.65, pos.x))
        cd = bpy.data.cameras.new("CAM_CU_%d" % len(cams))
        cd.lens = float(lens)
        cd.sensor_width = 36.0
        cd.sensor_fit = "HORIZONTAL"     # FOV horizontal 36 mm -> sama dengan kamera 2D (1080 px)
        co = bpy.data.objects.new("CAM_CU_%d" % len(cams), cd)
        col.objects.link(co)
        co.location = pos
        c = co.constraints.new("TRACK_TO")
        c.target = tgt
        c.track_axis = "TRACK_NEGATIVE_Z"
        c.up_axis = "UP_Y"
        # keyframe target mengikuti posisi karakter saat dialog (supaya framing pas)
        cams.append(dict(f=a, cam=co, end=None, target=(p[0], p[1], h - 0.10), cu=(a, b)))
    # target umum dianimasikan untuk shot utama + close-up
    cams.sort(key=lambda c: c["f"])
    # bangun ulang daftar target per rentang
    shots = []
    for i, c in enumerate(cams):
        nxt = cams[i + 1]["f"] - 1 if i + 1 < len(cams) else A.END
        shots.append((c["f"], nxt, c))
    # key target: untuk tiap shot, set nilai di awal & akhir (CONSTANT antar shot)
    base_targets = {}
    for (f0, f1, c) in shots:
        if "cu" in c:
            base_targets[f0] = c["target"]
        else:
            base_targets[f0] = None
    # nilai target shot utama: cari di CAM_SHOTS
    main_by_f = {c[0]: c[2] for c in A.CAM_SHOTS}
    last = Vector((0, 14, 1.4))
    for (f0, f1, c) in shots:
        if "cu" in c:
            tv = Vector(c["target"])
        else:
            tv = Vector(main_by_f.get(c["f"], tuple(last)))
        last = tv
        K.key(tgt, "location", f0, tv, "CONSTANT")
        K.key(tgt, "location", f1, tv, "CONSTANT")
    # marker timeline -> kamera aktif
    for i, (f0, f1, c) in enumerate(shots):
        m = sc.timeline_markers.new("shot%02d" % i, frame=f0)
        m.camera = c["cam"]
        if c.get("end"):
            co = c["cam"]
            K.key(co, "location", f0, Vector(co.location), "BEZIER")
            K.key(co, "location", f1, Vector(c["end"]), "BEZIER")
    sc.camera = shots[0][2]["cam"]
    print("[camera] %d kamera, %d marker" % (len(cams), len(shots)))
    return cams


# ------------------------------------------------------------------ render setting
def setup_render(sc):
    engines = []
    try:
        engines = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items]
    except Exception:
        pass
    for eng in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"):
        if not engines or eng in engines:
            try:
                sc.render.engine = eng
                break
            except Exception:
                continue
    sc.render.resolution_x = RES_X
    sc.render.resolution_y = RES_Y
    sc.render.resolution_percentage = 100
    sc.render.fps = FPS
    sc.render.fps_base = 1.0
    sc.render.film_transparent = False
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    sc.render.image_settings.compression = 15
    try:
        sc.render.use_motion_blur = False
    except Exception:
        pass
    ee = sc.eevee
    for attr, val in (("taa_render_samples", 32), ("use_shadows", True), ("use_gtao", True),
                      ("gtao_distance", 0.7), ("use_soft_shadows", True), ("use_ssr", True),
                      ("use_bloom", False), ("shadow_cube_size", "1024"), ("shadow_cascade_size", "2048")):
        if hasattr(ee, attr):
            try:
                setattr(ee, attr, val)
            except Exception:
                pass
    # color management
    for vt in ("AgX", "Filmic"):
        try:
            sc.view_settings.view_transform = vt
            break
        except Exception:
            continue
    for look in ("AgX - Medium High Contrast", "Medium High Contrast", "None"):
        try:
            sc.view_settings.look = look
            break
        except Exception:
            continue
    try:
        sc.view_settings.exposure = 0.35
        sc.view_settings.gamma = 1.0
    except Exception:
        pass
    # compositor: bloom halus (Glare FOG_GLOW) — API 3.x/4.x (scene.node_tree) & 5.x (compositing_node_group)
    nt = None
    try:
        sc.use_nodes = True
        nt = sc.node_tree
    except Exception:
        try:
            nt = bpy.data.node_groups.new("Compositor_Hantu", "CompositorNodeTree")
            sc.compositing_node_group = nt
        except Exception as e:
            print("[warn] compositor node group gagal:", e)
            nt = None
    try:
        if nt is None:
            raise RuntimeError("node_tree tidak tersedia")
        nt.nodes.clear()
        rl = nt.nodes.new("CompositorNodeRLayers"); rl.location = (-360, 0)
        gl = nt.nodes.new("CompositorNodeGlare"); gl.location = (-40, 0)
        try:
            gl.glare_type = "FOG_GLOW"
        except Exception:
            pass
        for attr, val in (("threshold", 1.6), ("mix", -0.72), ("size", 6)):
            try:
                setattr(gl, attr, val)
            except Exception:
                pass
        try:
            gl.quality = "MEDIUM"
        except Exception:
            pass
        nt.links.new(rl.outputs["Image"], gl.inputs["Image"])
        # keluaran: Blender 3.x/4.x pakai CompositorNodeComposite;
        # Blender 5.x menghapus node itu -> pakai NodeGroupOutput + interface group
        out_node = None
        try:
            out_node = nt.nodes.new("CompositorNodeComposite"); out_node.location = (280, 0)
            out_sock = out_node.inputs["Image"]
        except Exception:
            out_node = None
        if out_node is None:
            try:
                if hasattr(nt, "interface"):
                    nt.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
                out_node = nt.nodes.new("NodeGroupOutput"); out_node.location = (280, 0)
                out_sock = out_node.inputs[0]
                sc.compositing_node_group = nt
            except Exception as e:
                print("[warn] compositor output gagal:", e)
                out_node = None
        if out_node is not None:
            nt.links.new(gl.outputs["Image"], out_sock)
    except Exception as e:
        print("[warn] compositor bloom gagal:", e)
    # world malam biru gelap (gradient halus lewat Background node)
    w = bpy.data.worlds.get("World_Malam") or bpy.data.worlds.new("World_Malam")
    w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    if bg is not None:
        bg.inputs[0].default_value = (0.010, 0.016, 0.040, 1.0)
        bg.inputs[1].default_value = 0.55
    sc.world = w
    sc.frame_start = 1
    sc.frame_end = A.END
    sc.frame_set(1)


# ------------------------------------------------------------------ entry point
TL = None


def build(clean=True):
    global TL
    if clean:
        for ob in list(bpy.data.objects):
            try:
                bpy.data.objects.remove(ob, do_unlink=True)
            except Exception:
                pass
        for m in list(bpy.data.materials):
            try:
                bpy.data.materials.remove(m)
            except Exception:
                pass
        for c in list(bpy.data.collections):
            try:
                bpy.data.collections.remove(c)
            except Exception:
                pass
        for mk in list(bpy.context.scene.timeline_markers):
            try:
                bpy.context.scene.timeline_markers.remove(mk)
            except Exception:
                pass
    sc = bpy.context.scene
    C_SET = bpy.data.collections.new("SET_HANTU")
    C_CHAR = bpy.data.collections.new("Characters")
    C_LIGHT = bpy.data.collections.new("Lights")
    C_CAM = bpy.data.collections.new("Cameras")
    for c in (C_SET, C_CHAR, C_LIGHT, C_CAM):
        sc.collection.children.link(c)
    TL = A.Timeline()
    build_set(C_SET)
    C.build_all(C_CHAR)
    A.apply(TL)
    MOT.apply(TL)
    build_lights(C_LIGHT)
    build_cameras(sc, C_CAM)
    setup_render(sc)
    print("[build] scene selesai: %d objek, %d material" % (len(bpy.data.objects), len(bpy.data.materials)))
    return TL
