"""
check_chars.py — Pemeriksaan KARAKTER & properti untuk "HANTU SEKOLAH JAM 12 MALAM".

Cara pakai di Blender:
  Tab Scripting -> Open -> check_chars.py -> Run Script (Alt+P)

Script ini TIDAK mengubah scene. Hanya mencetak:
  [OK] nama
  [MASALAH] nama - penjelasan
  [INFO] ... (catatan, bukan error)
Di akhir mencetak ringkasan jumlah OK / MASALAH.
"""
import bpy
import math
from mathutils import Vector

CHARS = ["C01_Raka", "C02_Luna", "C03_Kael", "C04_Mika", "C05_Zane",
         "C06_Penjaga", "C07_Nana", "C08_Dimas", "C09_Noel", "C10_Bibi"]
PROPS = ["Teddy_Prop", "C10_Teddy", "C05_Sunglasses"]
MIN_H, MAX_H = 1.4, 2.2          # toleransi tinggi karakter (target ~1.8 m)

# jawaban model bila root dirotasi 0 -> menghadap arah mana (sumbu lokal yang menunjuk depan)
_FACING_NAMES = {
    (0, 1): "menghadap +Y (BENAR)",
    (0, -1): "menghadap -Y (butuh rotasi model 180°)",
    (1, 0): "menghadap +X (butuh rotasi model -90°)",
    (-1, 0): "menghadap -X (butuh rotasi model +90°)",
}
# toleransi tebakan arah depan dari geometri (bila nama part tidak deskriptif)
_DIR_TOL = 0.9


def _descendants(ob):
    out = []
    for c in ob.children:
        out.append(c)
        out.extend(_descendants(c))
    return out


def _height(ob):
    zs = []
    for o in [ob] + _descendants(ob):
        if o.type != "MESH":
            continue
        for corner in o.bound_box:
            p = o.matrix_world @ Vector(corner)
            zs.append(p.z)
    if not zs:
        return 0.0
    return max(zs) - min(zs)


def _bbox_center(ob):
    """pusat bounding box lokal objek (dari bound_box, relatif ke origin objek)."""
    xs, ys, zs = [], [], []
    for c in ob.bound_box:
        xs.append(c[0]); ys.append(c[1]); zs.append(c[2])
    return (sum(xs) / 8.0, sum(ys) / 8.0, sum(zs) / 8.0)


def _guess_facing(root):
    """
    Tebak arah DEPAN model memakai nama part (kepala/mata/dada) atau bias geometri.
    Mengembalikan salah satu dari (0,1), (0,-1), (1,0), (-1,0) atau None.
    """
    parts = [c for c in _descendants(root) if c.type in ("MESH", "EMPTY")]
    if not parts:
        return None
    # 1) nama part yang jelas: "Muka"/"Face"/"Eyes"/"Dada"/"Front" -> sumbu +Y lokal
    for p in parts:
        nm = p.name.lower()
        if any(k in nm for k in ("muka", "face", "eye", "mata", "dada", "chest", "front", "depan")):
            # pakai offset objek terhadap root; kalau offset nol, anggap part-nya sendiri adalah wajah
            d = p.matrix_world.translation - root.matrix_world.translation
            if abs(d.x) > 0.05 or abs(d.y) > 0.05:
                return (1, 0) if abs(d.x) > abs(d.y) else (0, 1 if d.y > 0 else -1)
    # 2) part "BELAKANG"/"Back" -> depan kebalikan
    for p in parts:
        nm = p.name.lower()
        if "belakang" in nm or "back" in nm:
            d = p.matrix_world.translation - root.matrix_world.translation
            if abs(d.x) > 0.05 or abs(d.y) > 0.05:
                if abs(d.x) > abs(d.y):
                    return (-1, 0) if d.x > 0 else (1, 0)
                return (0, -1) if d.y > 0 else (0, 1)
    # 3) nama part dengan sumbu eksplisit: ..._DEPAN / _BACK / _L / _R
    for p in parts:
        nm = p.name.lower()
        if nm.endswith("_depan") or "_depan_" in nm:
            return (0, 1)
        if nm.endswith("_belakang") or "belakang" in nm:
            return (0, -1)
    return None


def _issues_for_char(ob):
    issues = []
    if ob.type != "EMPTY":
        issues.append("root bukan Empty (tipe %s)" % ob.type)
    if len(ob.children) == 0 and not _descendants(ob):
        issues.append("tidak punya child model (model bukan child dari root)")
    # rotasi root harus 0
    rr = ob.rotation_euler
    if abs(rr.x) > 1e-4 or abs(rr.y) > 1e-4 or abs(rr.z) > 1e-4:
        issues.append("rotasi root tidak nol (%.1f°, %.1f°, %.1f°) — model harus diputar, bukan root"
                      % tuple(math.degrees(a) for a in rr))
    # scale root = 1
    sc_ = ob.scale
    if abs(sc_.x - 1) > 1e-3 or abs(sc_.y - 1) > 1e-3 or abs(sc_.z - 1) > 1e-3:
        issues.append("scale root bukan 1 (%.3f, %.3f, %.3f)" % tuple(sc_))
    # tinggi
    h = _height(ob)
    if h < 0.5:
        issues.append("tinggi model tidak terbaca (kemungkinan tidak ada mesh child)")
    elif h < MIN_H or h > MAX_H:
        issues.append("tinggi %.2f m di luar rentang %.1f-%.1f m (target ~1.8 m)" % (h, MIN_H, MAX_H))
    # z dasar (jangan melayang/ tenggelam)
    base_z = ob.matrix_world.translation.z
    for c in _descendants(ob):
        if c.type == "MESH":
            base_z = min(base_z, min((c.matrix_world @ Vector(k)).z for k in c.bound_box))
    if base_z < -0.15 or base_z > 0.25:
        issues.append("dasar model z=%.2f (seharusnya 0..0.2, jangan melayang/tenggelam)" % base_z)
    return issues


def run():
    n_ok = n_bad = 0

    def out(ok, name, msg=""):
        nonlocal n_ok, n_bad
        if ok:
            n_ok += 1
            print("[OK] %s" % name)
        else:
            n_bad += 1
            print("[MASALAH] %s - %s" % (name, msg))

    # ---- cek karakter
    facing_report = []
    for nm in CHARS:
        ob = bpy.data.objects.get(nm)
        if ob is None:
            out(False, nm, "objek tidak ditemukan di scene")
            continue
        issues = _issues_for_char(ob)
        f = _guess_facing(ob)
        if f is None:
            facing_report.append((nm, "tidak bisa ditebak dari nama part — cek manual"))
        else:
            facing_report.append((nm, _FACING_NAMES.get(f, str(f))))
            if f != (0, 1):
                issues.insert(0, "root rotasi 0 -> %s" % _FACING_NAMES[f])
        if issues:
            out(False, nm, "; ".join(issues))
        else:
            out(True, nm)

    # ---- objek tambahan
    for nm in PROPS:
        ob = bpy.data.objects.get(nm)
        if ob is None:
            out(False, nm, "objek tidak ditemukan di scene")
        else:
            out(True, nm)

    # ---- material EyeGlow
    m = bpy.data.materials.get("EyeGlow")
    if m is None:
        out(False, "EyeGlow", "material tidak ditemukan")
    else:
        has_bsdf = any(n.type == "BSDF_PRINCIPLED" for n in m.node_tree.nodes) if m.node_tree else False
        if not has_bsdf:
            out(False, "EyeGlow", "material ada tapi tidak punya Principled BSDF")
        else:
            out(True, "EyeGlow")

    # ---- light LIGHT_Lorong
    L = bpy.data.objects.get("LIGHT_Lorong") or bpy.data.lights.get("LIGHT_Lorong")
    if L is None:
        out(False, "LIGHT_Lorong", "light tidak ditemukan")
    else:
        data = L.data if hasattr(L, "data") else L
        if getattr(data, "type", "?") != "POINT":
            out(False, "LIGHT_Lorong", "bukan Point Light (tipe %s)" % getattr(data, "type", "?"))
        else:
            out(True, "LIGHT_Lorong")

    # ---- laporan arah (informasi)
    print("---- ARAH DEPAN MODEL (root rotasi 0) ----")
    for nm, desc in facing_report:
        print("[INFO] %s : %s" % (nm, desc))

    # ---- ringkasan scene (tidak mengubah)
    sc = bpy.context.scene
    print("---- RINGKASAN ----")
    print("[INFO] objek total: %d | mesh: %d | material: %d" %
          (len(bpy.data.objects), len(bpy.data.meshes), len(bpy.data.materials)))
    print("[INFO] frame: %d..%d | fps: %d | resolusi: %dx%d" %
          (sc.frame_start, sc.frame_end, sc.render.fps, sc.render.resolution_x, sc.render.resolution_y))
    print("=== KESIMPULAN: %d OK, %d MASALAH %s" % (n_ok, n_bad, "✅" if n_bad == 0 else "❌"))


if __name__ == "__main__":
    run()
