#!/usr/bin/env python3
"""Expand Iris includes and compile/link every shader pair using glslangValidator."""
import os, pathlib, re, shutil, subprocess, tempfile
root=pathlib.Path(__file__).resolve().parents[1]/'shaderpack'/'shaders'
validator=os.environ.get('GLSLANG_VALIDATOR') or shutil.which('glslangValidator')
if not validator: raise SystemExit('glslangValidator not found; set GLSLANG_VALIDATOR')
pattern=re.compile(r'^\s*#include\s+"(/[\w./-]+)"\s*$',re.M)
def expand(path,stack=()):
    path=path.resolve()
    if path in stack: raise ValueError(f'circular include: {path}')
    if not path.is_relative_to(root): raise ValueError(f'include escapes shaderpack: {path}')
    text=path.read_text(encoding='utf-8')
    return pattern.sub(lambda m:expand(root / m.group(1).lstrip('/'),stack+(path,)),text)
programs=sorted(p.stem for p in root.glob('*.vsh'))
assert programs and set(programs)=={p.stem for p in root.glob('*.fsh')},'Unpaired shader programs'
with tempfile.TemporaryDirectory() as d:
    for mode in (0,1):
        for name in programs:
            files=[]
            for suffix,ext in [('vsh','vert'),('fsh','frag')]:
                text=expand(root/f'{name}.{suffix}')
                assert text.startswith('#version 120\n')
                text=text.replace('#define SOFT_SHADOWS 1 // [0 1]',f'#define SOFT_SHADOWS {mode} // [0 1]')
                out=pathlib.Path(d)/f'{name}-{mode}.{ext}';out.write_text(text);files.append(str(out))
            result=subprocess.run([validator,'-l',*files],capture_output=True,text=True)
            if result.returncode:
                print(result.stdout,result.stderr);raise SystemExit(f'Failed {name}, SOFT_SHADOWS={mode}')
            print('OK',name,'soft_shadows=',mode)
