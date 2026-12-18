"""
build_set.py — Membangun SET "HANTU SEKOLAH JAM 12 MALAM" (Bagian F).

Cara pakai di Blender:
  Tab Scripting -> Open -> pilih build_set.py -> Run Script (Alt+P)

Idempotent: aman dijalankan berulang (objek SET lama dihapus dulu, tidak ada objek ganda).
Semua koordinat dalam meter. Sumbu Y = arah jalan cerita.
Tidak ada objek di area |x| < 4 pada lorong (jalur jalan karakter).
"""
import bpy
import math

# ---------------------------------------------------------------- prefix milik SET
SET_PREFIXES = (
    "FLOOR_", "WALL_", "CEILING_", "DOOR_", "GATE_", "WINDOW_",
    "LIGHT_Lorong", "LIGHT_Halaman",
)

MAT_DEFS = {
    # nama material       (hex warna,  roughness, metallic, emission_power)
    "M_LantaiLorong":     ("#1B2030", 0.55, 0.0, 0.0),
    "M_DindingLorong":    ("#232A3D", 0.80, 0.0, 0.0),
    "M_Plafon":           ("#2A3145", 0.90, 0.0, 0.0),
    "M_LantaiHalaman":    ("#2B2F36", 0.85, 0.0, 0.0),
    "M_Pintu":            ("#6B4A2E", 0.65, 0.0, 0.0),
    "M_PintuBingkai":     ("#3A2A1C", 0.60, 0.0, 0.0),
    "M_PeganganPintu":    ("#C9A227", 0.35, 0.8, 0.0),
    "M_Gerbang":          ("#1F2633", 0.45, 0.6, 0.0),
    "M_Pagar":            ("#2B3242", 0.50, 0.5, 0.0),
    "M_Jendela":          ("#0E1626", 0.15, 0.2, 0.0),
    "M_LampuLorong":      ("#9FC4FF", 0.30, 0.0, 6.0),
    "M_LampuHalaman":     ("#7FA8E8", 0.30, 0.0, 4.0),
}


# ---------------------------------------------------------------- util mesh (tanpa bpy.ops)
def _link(ob, collection=None):
    (collection or bpy.context.scene.collection).objects.link(ob)


def _new_mesh(name, verts, faces):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    return me


def _box_data(sx, sy, sz):
    x, y, z = sx / 2.0, sy / 2.0, sz / 2.0
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z),
         (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
         (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return v, f


def _cyl_data(radius, depth, segments=24, axis="Z"):
    v, f = [], []
    h = depth / 2.0
    for i in range(segments):
        a = 2.0 * math.pi * i / segments
        c, s = math.cos(a) * radius, math.sin(a) * radius
        if axis == "Z":
            v.append((c, s, -h)); v.append((c, s, h))
        elif axis == "Y":
            v.append((c, -h, s)); v.append((c, h, s))
        else:
            v.append((-h, c, s)); v.append((h, c, s))
    for i in range(segments):
        a = 2 * i; b = 2 * ((i + 1) % segments)
        f.append((a, b, b + 1, a + 1))
    f.append(tuple(2 * i for i in range(segments))[::-1])
    f.append(tuple(2 * i + 1 for i in range(segments)))
    return v, f


def _mat(name):
    m = bpy.data.materials.get(name)
    if m:
        return m
    hexcol, rough, metal, emit = MAT_DEFS[name]
    return make_mat(name, hexcol, rough, metal, emit)


def _hex_lin(h):
    h = h.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255.0
        c = c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
        out.append(c)
    return (out[0], out[1], out[2], 1.0)


def _set_in(node, names, value):
    for n in names:
        if n in node.inputs:
            node.inputs[n].default_value = value
            return True
    return False


def make_mat(name, hexcol, rough=0.6, metal=0.0, emit=0.0):
    m = bpy.data.materials.get(name)
    if m is None:
        m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf is None:
        for n in nt.nodes:
            if n.type == "BSDF_PRINCIPLED":
                bsdf = n
                break
    if bsdf is not None:
        col = _hex_lin(hexcol)
        _set_in(bsdf, ["Base Color"], col)
        _set_in(bsdf, ["Roughness"], rough)
        _set_in(bsdf, ["Metallic"], metal)
        if emit > 0.0:
            _set_in(bsdf, ["Emission Color", "Emission"], col)
            _set_in(bsdf, ["Emission Strength"], emit)
    m.diffuse_color = _hex_lin(hexcol)
    return m


def add_box(name, size, loc=(0, 0, 0), mat=None, rot=(0, 0, 0)):
    v, f = _box_data(*size)
    me = _new_mesh(name, v, f)
    ob = bpy.data.objects.new(name, me)
    ob.location = loc
    ob.rotation_euler = rot
    if mat is not None:
        me.materials.append(_mat(mat) if isinstance(mat, str) else mat)
    _link(ob)
    return ob


def add_cyl(name, radius, depth, loc=(0, 0, 0), mat=None, axis="Z", segments=24, rot=(0, 0, 0)):
    v, f = _cyl_data(radius, depth, segments, axis)
    me = _new_mesh(name, v, f)
    ob = bpy.data.objects.new(name, me)
    ob.location = loc
    ob.rotation_euler = rot
    if mat is not None:
        me.materials.append(_mat(mat) if isinstance(mat, str) else mat)
    _link(ob)
    return ob


# ---------------------------------------------------------------- pembersihan (idempotent)
def _subtree(ob):
    out = [ob]
    for c in getattr(ob, "children", []):
        out.extend(_subtree(c))
    return out


def purge_set():
    """Hapus objek SET lama beserta anak-anaknya (aman dijalankan berulang)."""
    removed = 0
    for ob in list(bpy.data.objects):
        if ob.name.startswith(SET_PREFIXES):
            for d in _subtree(ob):
                try:
                    bpy.data.objects.remove(d, do_unlink=True)
                    removed += 1
                except Exception:
                    pass
    for coll in (bpy.data.meshes, bpy.data.lights, bpy.data.cameras):
        for blk in list(coll):
            if blk.users == 0:
                coll.remove(blk)
    return removed


# ---------------------------------------------------------------- bloom adaptif
def enable_bloom(sc):
    """Blender 3.6-4.1: eevee.use_bloom. Blender 4.2+ (EEVEE Next): Compositor Glare FOG_GLOW."""
    ee = sc.eevee
    if hasattr(ee, "use_bloom"):
        ee.use_bloom = True
        for attr, val in (("bloom_intensity", 0.08), ("bloom_threshold", 1.0),
                          ("bloom_radius", 6.5), ("bloom_knee", 0.5)):
            if hasattr(ee, attr):
                try:
                    setattr(ee, attr, val)
                except Exception:
                    pass
        return "EEVEE use_bloom"
    # ---- Blender 4.2+ : Compositor
    try:
        sc.use_nodes = True
        nt = sc.node_tree
        if nt is None:
            return "tidak ada compositor"
        for n in list(nt.nodes):
            nt.nodes.remove(n)
        rl = nt.nodes.new("CompositorNodeRLayers")
        gl = nt.nodes.new("CompositorNodeGlare")
        co = nt.nodes.new("CompositorNodeComposite")
        gl.glare_type = "FOG_GLOW"
        for attr, val in (("quality", "MEDIUM"), ("threshold", 1.2), ("size", 7), ("mix", 0.0)):
            if hasattr(gl, attr):
                try:
                    setattr(gl, attr, val)
                except Exception:
                    pass
        rl.location = (-400, 0); gl.location = (-100, 0); co.location = (200, 0)
        nt.links.new(rl.outputs["Image"], gl.inputs["Image"])
        nt.links.new(gl.outputs["Image"], co.inputs["Image"])
        return "Compositor Glare FOG_GLOW"
    except Exception as e:
        print("[WARN] bloom compositor gagal:", e)
        return "gagal"


# ---------------------------------------------------------------- world malam
def build_world(sc):
    w = bpy.data.worlds.get("World_Malam")
    if w is None:
        w = bpy.data.worlds.new("World_Malam")
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes.get("Background")
    if bg is None:
        for n in nt.nodes:
            if n.type == "BACKGROUND":
                bg = n
                break
    if bg is not None:
        bg.inputs[0].default_value = (0.006, 0.010, 0.028, 1.0)   # biru malam pekat
        bg.inputs[1].default_value = 0.30
    sc.world = w


# ---------------------------------------------------------------- bangun SET
def build_set():
    sc = bpy.context.scene
    n_old = purge_set()

    # ---------------- material
    for nm in MAT_DEFS:
        _mat(nm)

    # ---------------- lantai lorong 10 x 30 (x -5..5, y 0..30)
    add_box("FLOOR_LORONG", (10.0, 30.0, 0.10), (0.0, 15.0, -0.05), "M_LantaiLorong")
    # garis lantai tipis bergaya ubin (ornamen, tidak menghalangi)
    for i, y in enumerate(range(3, 30, 3)):
        add_box("FLOOR_LINE_%02d" % i, (10.0, 0.04, 0.012), (0.0, float(y), 0.006), "M_DindingLorong")

    # ---------------- lantai halaman 14 x 12 (x -7..7, y -12..0)
    add_box("FLOOR_HALAMAN", (14.0, 12.0, 0.10), (0.0, -6.0, -0.05), "M_LantaiHalaman")
    # jalur setapak menuju gerbang (tipis, rata)
    add_box("FLOOR_SETAPAK", (6.4, 9.0, 0.012), (0.0, -6.5, 0.006), "M_LantaiLorong")

    # ---------------- dinding lorong x = -5 dan x = +5
    add_box("WALL_L", (0.20, 30.0, 3.50), (-5.10, 15.0, 1.75), "M_DindingLorong")
    add_box("WALL_R", (0.20, 30.0, 3.50), (5.10, 15.0, 1.75), "M_DindingLorong")
    add_box("WALL_BACK", (10.20, 0.20, 3.50), (0.0, 30.10, 1.75), "M_DindingLorong")
    # plafon 3.5 m
    add_box("CEILING_LORONG", (10.20, 30.20, 0.15), (0.0, 15.10, 3.575), "M_Plafon")

    # ---------------- fasad depan (y = 0) dengan pintu masuk lebar x -4.2..4.2
    add_box("WALL_FRONT_L", (0.80, 0.20, 3.50), (-4.60, -0.10, 1.75), "M_DindingLorong")
    add_box("WALL_FRONT_R", (0.80, 0.20, 3.50), (4.60, -0.10, 1.75), "M_DindingLorong")
    add_box("WALL_FRONT_TOP", (8.40, 0.20, 0.80), (0.0, -0.10, 3.10), "M_DindingLorong")

    # ---------------- 6 pintu kelas (3 kiri, 3 kanan), jarak rata y = 5, 15, 25
    door_y = (5.0, 15.0, 25.0)
    idx = 0
    for side, x in (("L", -5.0), ("R", 5.0)):
        for y in door_y:
            idx += 1
            nm = "DOOR_%02d" % idx
            sgn = 1.0 if side == "L" else -1.0     # arah masuk ke dinding
            cx = x + sgn * 0.09                    # 0.09 dari muka dinding
            add_box(nm + "_SLAB", (0.08, 1.00, 2.05), (cx, y, 1.025), "M_Pintu")
            add_box(nm + "_FRAME_T", (0.14, 1.24, 0.10), (cx - sgn * 0.02, y, 2.10), "M_PintuBingkai")
            add_box(nm + "_FRAME_A", (0.14, 0.12, 2.14), (cx - sgn * 0.02, y - 0.56, 1.07), "M_PintuBingkai")
            add_box(nm + "_FRAME_B", (0.14, 0.12, 2.14), (cx - sgn * 0.02, y + 0.56, 1.07), "M_PintuBingkai")
            # jendela kecil di pintu
            add_box(nm + "_JENDELA", (0.03, 0.46, 0.46), (cx - sgn * 0.045, y, 1.55), "M_Jendela")
            # gagang pintu emas
            add_box(nm + "_GAGANG", (0.05, 0.10, 0.10), (cx - sgn * 0.06, y + 0.36, 1.00), "M_PeganganPintu")

    # ---------------- jendela lorong (tinggi, di dinding kiri-kanan sela pintu)
    for i, (x, y) in enumerate(((-5.0, 10.0), (5.0, 10.0), (-5.0, 20.0), (5.0, 20.0))):
        add_box("WINDOW_%02d" % i, (0.06, 1.80, 1.10), (x + (0.03 if x < 0 else -0.03), y, 2.30), "M_Jendela")

    # ---------------- gerbang sekolah di y = -3 (pilar di x = -4.4 dan +4.4)
    add_box("GATE_PILAR_L", (0.55, 0.55, 2.70), (-4.40, -3.0, 1.35), "M_Gerbang")
    add_box("GATE_PILAR_R", (0.55, 0.55, 2.70), (4.40, -3.0, 1.35), "M_Gerbang")
    add_box("GATE_TOPBAR", (9.35, 0.30, 0.30), (0.0, -3.0, 2.55), "M_Gerbang")
    add_box("GATE_TOPI_L", (0.75, 0.75, 0.16), (-4.40, -3.0, 2.78), "M_Gerbang")
    add_box("GATE_TOPI_R", (0.75, 0.75, 0.16), (4.40, -3.0, 2.78), "M_Gerbang")
    # pagar kiri-kanan gerbang (sampai tepi halaman x = ±7)
    for side, x0 in (("L", -7.0), ("R", 4.70)):
        add_box("GATE_PAGAR_%s" % side, (2.30, 0.12, 1.60), (x0 + 1.15, -3.0, 0.80), "M_Pagar")
        for k in range(5):
            add_box("GATE_TIANG_%s%d" % (side, k), (0.10, 0.20, 1.90),
                    (x0 + 0.25 + k * 0.5, -3.0, 0.95), "M_Gerbang")

    # ---------------- lampu
    # LIGHT_Lorong : Point Light di (0, 15, 3), energi 800, biru dingin  (wajib, dikeyframe flicker())
    ld = bpy.data.lights.new("LIGHT_Lorong", "POINT")
    ld.energy = 800.0
    ld.color = (0.62, 0.78, 1.0)
    ld.shadow_soft_size = 0.5
    lo = bpy.data.objects.new("LIGHT_Lorong", ld)
    lo.location = (0.0, 15.0, 3.0)
    _link(lo)
    # lampu halaman (penerang gerbang, redup)
    ld2 = bpy.data.lights.new("LIGHT_Halaman", "POINT")
    ld2.energy = 250.0
    ld2.color = (0.60, 0.74, 1.0)
    ld2.shadow_soft_size = 0.8
    lo2 = bpy.data.objects.new("LIGHT_Halaman", ld2)
    lo2.location = (0.0, -6.0, 3.4)
    _link(lo2)
    # rumah lampu (mesh kecil, emisif) di plafon agar terlihat sumber cahaya
    add_cyl("LIGHT_Lorong_HOUSING", 0.22, 0.10, (0.0, 15.0, 3.42), "M_LampuLorong")
    add_cyl("LIGHT_Halaman_HOUSING", 0.22, 0.10, (0.0, -6.0, 3.90), "M_LampuHalaman")
    add_box("GATE_LAMPU_L", (0.30, 0.30, 0.30), (-4.40, -3.0, 2.95), "M_LampuHalaman")
    add_box("GATE_LAMPU_R", (0.30, 0.30, 0.30), (4.40, -3.0, 2.95), "M_LampuHalaman")

    # ---------------- world + render + bloom
    build_world(sc)
    for eng in ("BLENDER_EEVEE_NEXT", "BLENDER_EEVEE"):
        try:
            sc.render.engine = eng
            break
        except Exception:
            continue
    sc.render.resolution_x = 1080
    sc.render.resolution_y = 1920
    sc.render.fps = 30
    sc.frame_start = 1
    sc.frame_end = 2700
    mode = enable_bloom(sc)

    # ---------------- mulai di frame 1
    sc.frame_set(1)

    print("=" * 62)
    print(" SET 'HANTU SEKOLAH JAM 12 MALAM' SELESAI DIBANGUN")
    print(" objek SET lama dihapus :", n_old)
    print(" engine render          :", sc.render.engine)
    print(" bloom                  :", mode)
    print(" lorong 10x30 m, plafon 3.5 m, 6 pintu, gerbang y=-3")
    print(" LIGHT_Lorong           : (0, 15, 3), 800 W, biru dingin")
    print("=" * 62)


if __name__ == "__main__":
    build_set()
