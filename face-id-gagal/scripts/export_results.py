#!/usr/bin/env python3
"""Transfer CI outputs using small Git blobs; the runner cannot directly write our checkout."""
import argparse,base64,hashlib,json,os,pathlib,urllib.request,zipfile
root=pathlib.Path('face-id-gagal');repo=os.environ['GITHUB_REPOSITORY'];token=os.environ['GITHUB_TOKEN']
parser=argparse.ArgumentParser();parser.add_argument('--only',choices=['assets','video','previews'],required=True);args=parser.parse_args()
def blob(data,label):
 body=json.dumps({'encoding':'base64','content':base64.b64encode(data).decode('ascii')}).encode()
 request=urllib.request.Request(f'https://api.github.com/repos/{repo}/git/blobs',data=body,headers={'Authorization':'Bearer '+token,'Accept':'application/vnd.github+json','Content-Type':'application/json'},method='POST')
 try:
  with urllib.request.urlopen(request,timeout=240) as response: sha=json.load(response)['sha']
 except Exception as exc:
  print(f'::error title=Export failed::{label}: {type(exc).__name__}: {exc}',flush=True);raise
 print(f'::notice title={label}::blob={sha} sha256={hashlib.sha256(data).hexdigest()} size={len(data)}',flush=True)
if args.only=='assets':
 assetzip=root/'out'/'generated-assets.zip';assetzip.parent.mkdir(exist_ok=True)
 with zipfile.ZipFile(assetzip,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
  for d in [root/'public'/'audio',root/'public'/'visual']:
   for p in sorted(d.rglob('*')):
    if p.is_file():z.write(p,p.relative_to(root))
  z.write(root/'src'/'data'/'timeline.json','src/data/timeline.json')
 blob(assetzip.read_bytes(),'Generated assets')
 timing=json.loads((root/'src'/'data'/'timeline.json').read_text())
 print('::notice title=Timing::'+json.dumps({'duration':timing['totalSeconds'],'frames':timing['totalFrames'],'timing':[s['timingSource'] for s in timing['scenes']]}),flush=True)
elif args.only=='video':
 path=root/'out'/'face-id-gagal.mp4';data=path.read_bytes();chunk_size=6*1024*1024
 print(f'::notice title=Rendered MP4::sha256={hashlib.sha256(data).hexdigest()} size={len(data)} chunks={(len(data)+chunk_size-1)//chunk_size}',flush=True)
 for i,start in enumerate(range(0,len(data),chunk_size)):blob(data[start:start+chunk_size],f'Video chunk {i:03d}')
else:
 for name in ['preview-hook.jpg','preview-icu.jpg','preview-twist.jpg']:
  p=root/'out'/name
  if p.exists():blob(p.read_bytes(),'Frame '+name)
