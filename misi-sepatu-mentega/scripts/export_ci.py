"""Send checked CI outputs as small git blobs; annotate hashes for retrieval."""
import base64,hashlib,json,os,pathlib,sys,urllib.request,zipfile,io
root=pathlib.Path('misi-sepatu-mentega');repo=os.environ['GITHUB_REPOSITORY'];token=os.environ['GITHUB_TOKEN'];mode=sys.argv[1]
def send(data,label):
 body=json.dumps({'encoding':'base64','content':base64.b64encode(data).decode()}).encode();req=urllib.request.Request(f'https://api.github.com/repos/{repo}/git/blobs',data=body,headers={'Authorization':'Bearer '+token,'Accept':'application/vnd.github+json','Content-Type':'application/json'},method='POST')
 try:
  with urllib.request.urlopen(req,timeout=240) as r:sha=json.load(r)['sha']
 except Exception as e:print(f'::error title=Export failed::{label}: {e}',flush=True);raise
 print(f'::notice title={label}::blob={sha} sha256={hashlib.sha256(data).hexdigest()} size={len(data)}',flush=True)
if mode=='video':data=(root/'out/misi-sepatu-mentega.mp4').read_bytes()
elif mode in ('assets','previews'):
 buf=io.BytesIO()
 with zipfile.ZipFile(buf,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=5) as z:
  paths=[root/'public/audio',root/'src/data'] if mode=='assets' else [root/'out/previews']
  for d in paths:
   for p in sorted(d.rglob('*')):
    if p.is_file():z.write(p,p.relative_to(root))
 data=buf.getvalue()
else:raise SystemExit('bad mode')
size=6*1024*1024
for start in range(0,len(data),size):send(data[start:start+size],f'{mode} chunk {start//size:03}')
print(f'::notice title={mode} summary::sha256={hashlib.sha256(data).hexdigest()} size={len(data)} chunks={(len(data)+size-1)//size}',flush=True)
if mode=='assets':
 t=json.loads((root/'src/data/timeline.json').read_text());print('::notice title=Timeline::'+json.dumps({'seconds':t['totalSeconds'],'frames':t['totalFrames'],'timing':[s['timingSource'] for s in t['scenes']]}),flush=True)
