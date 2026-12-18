#!/usr/bin/env python3
import base64, hashlib, json, os, pathlib, urllib.request, zipfile
root=pathlib.Path('face-id-gagal');repo=os.environ['GITHUB_REPOSITORY'];token=os.environ['GITHUB_TOKEN']
def export(path,label):
 data=path.read_bytes();print(f'::notice title=Export file size::{label}: {len(data)} bytes',flush=True);body=json.dumps({'encoding':'base64','content':base64.b64encode(data).decode('ascii')}).encode()
 request=urllib.request.Request(f'https://api.github.com/repos/{repo}/git/blobs',data=body,headers={'Authorization':'Bearer '+token,'Accept':'application/vnd.github+json','Content-Type':'application/json'},method='POST')
 try:
  with urllib.request.urlopen(request,timeout=240) as response: sha=json.load(response)['sha']
 except Exception as exc:
  print(f'::error title=Export failed::{label}: {type(exc).__name__}: {exc}',flush=True);raise
 print(f'::notice title={label}::blob={sha} sha256={hashlib.sha256(data).hexdigest()} size={len(data)}',flush=True)
assetzip=root/'out'/'generated-assets.zip';assetzip.parent.mkdir(exist_ok=True)
with zipfile.ZipFile(assetzip,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
 for dir in [root/'public'/'audio',root/'public'/'visual']:
  for p in sorted(dir.rglob('*')):
   if p.is_file():z.write(p,p.relative_to(root))
 z.write(root/'src'/'data'/'timeline.json','src/data/timeline.json')
export(assetzip,'Generated assets')
timing=json.loads((root/'src'/'data'/'timeline.json').read_text())
print('::notice title=Timing::'+json.dumps({'duration':timing['totalSeconds'],'frames':timing['totalFrames'],'timing':[s['timingSource'] for s in timing['scenes']]}),flush=True)
if (root/'out'/'face-id-gagal.mp4').exists():export(root/'out'/'face-id-gagal.mp4','Rendered MP4')
for name in ['preview-hook.jpg','preview-icu.jpg','preview-twist.jpg']:
 p=root/'out'/name
 if p.exists():export(p,'Frame '+name)
