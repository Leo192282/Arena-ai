#!/usr/bin/env python3
"""Generate stub .so files for X11/GL libs missing in this sandbox (no apt network)."""
import os, re, subprocess, sys

BPYLIB = os.path.expanduser("~/.venvs/3dv/lib/python3.11/site-packages/bpy")
OUT = os.path.expanduser("~/.venvs/3dv/xstubs")
TARGETS = {
    "libXrender.so.1":  r"^XRender",
    "libXfixes.so.3":   r"^XFixes",
    "libXi.so.6":       r"^(_Xi|XI[A-Z]|X(CloseDevice|FreeDeviceList|FreeDeviceState|GetExtensionVersion|ListInputDevices|OpenDevice|QueryDeviceState|SelectExtensionEvent)$)",
    "libXt.so.6":       r"^(Xt|applicationShellWidgetClass|topLevelShellWidgetClass)",
    "libxkbcommon.so.0": r"^xkb_",
    "libSM.so.6":       r"^_?Sm",
    "libICE.so.6":      r"^_?Ice",
    "libGL.so.1":       r"^(__gl|gl[A-Z0-9]|glX)",
}

def dynsyms(path):
    """yield (bind, type, ndx, name) from readelf"""
    try:
        out = subprocess.run(["readelf", "-s", "--dyn-syms", "-W", path],
                             capture_output=True, text=True, timeout=120).stdout
    except Exception:
        return
    for line in out.splitlines():
        m = re.match(r"\s*\d+:\s+[0-9a-f]+\s+\d+\s+(\S+)\s+\S+\s+\S+\s+(\S+)\s+(\S+)", line)
        if m:
            typ, ndx, name = m.groups()
            yield typ, ndx, name

# 1) symbols already provided by present libs (system + bundled bpy libs)
defined = set()
candidates = []
for root, dirs, files in os.walk(BPYLIB):
    for f in files:
        if ".so" in f:
            candidates.append(os.path.join(root, f))
# system libs resolved by ldd
ldd = subprocess.run(["ldd", os.path.join(BPYLIB, "__init__.so")],
                     capture_output=True, text=True).stdout
syslibs = re.findall(r"=>\s+(\S+)", ldd)
_pyexe = os.path.realpath(os.path.expanduser("~/.venvs/3dv/bin/python"))
_lddpy = subprocess.run(["ldd", _pyexe], capture_output=True, text=True).stdout
syslibs += re.findall(r"=>\s+(\S+)", _lddpy) + [_pyexe]
for p in candidates + syslibs:
    if not os.path.exists(p):
        continue
    for typ, ndx, name in dynsyms(p):
        if ndx != "UND":
            defined.add(name.split("@")[0])

# 2) undefined symbols from bpy binaries matching each missing lib's prefixes
und = {}  # name -> (type, version)
for p in candidates:
    for typ, ndx, name in dynsyms(p):
        if ndx == "UND" and "@" not in name.split("@")[0]:
            base, _, ver = name.partition("@")
            if base and base not in defined and base != "__tls_get_addr":
                und.setdefault(base, (typ, ver or ""))

os.makedirs(OUT, exist_ok=True)
for lib, pat in TARGETS.items():
    rx = re.compile(pat)
    syms = [(n, t, v) for n, (t, v) in und.items() if rx.match(n)]
    lines = []
    vers = {}
    for n, t, v in sorted(syms):
        lines.append(f"char {n}[256];" if t == "OBJECT" else f"long {n}(void){{return 0;}}")
        if v and not v.startswith(("GLIBC", "GLIBCXX", "CXXABI", "GCC")):
            vers.setdefault(v, []).append(n)
    src = os.path.join(OUT, lib + ".c")
    dst = os.path.join(OUT, lib)
    open(src, "w").write("\n".join(lines) + "\n")
    cmd = ["gcc", "-shared", "-fPIC", f"-Wl,-soname,{lib}"]
    if len(vers) == 1:
        ver, names = next(iter(vers.items()))
        vs = os.path.join(OUT, lib + ".vscript")
        open(vs, "w").write(ver + " {\n  global:\n" + "".join(f"    {n};\n" for n in sorted(names)) + "  local: *;\n};\n")
        cmd.append(f"-Wl,--version-script={vs}")
    cmd += ["-o", dst, src]
    subprocess.run(cmd, check=True)
    print(f"{lib}: {len(syms)} stubs -> {dst}")
