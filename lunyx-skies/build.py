#!/usr/bin/env python3
"""Produce a deterministic shaderpack ZIP with shaders/ at archive root."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo
base=Path(__file__).resolve().parent
source=base/'shaderpack'
out=base/'download'/'Lunyx-Skies-0.1.zip'
files=sorted(p for p in source.rglob('*') if p.is_file())
assert files and (source/'shaders'/'final.fsh').is_file()
out.parent.mkdir(parents=True,exist_ok=True)
with ZipFile(out,'w',compression=ZIP_DEFLATED,compresslevel=9) as z:
    for path in files:
        info=ZipInfo(path.relative_to(source).as_posix(),(2020,1,1,0,0,0))
        info.compress_type=ZIP_DEFLATED;info.external_attr=0o644<<16
        z.writestr(info,path.read_bytes())
with ZipFile(out) as z:
    assert z.testzip() is None and 'shaders/final.fsh' in z.namelist()
    assert all(n.startswith('shaders/') for n in z.namelist())
print(f'{out}: {out.stat().st_size} bytes, {len(files)} files')
