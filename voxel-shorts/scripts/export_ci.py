"""Export modest chunks as Git blobs; report SHA-256 for reliable reconstruction."""
import base64,hashlib,json,os,pathlib,sys,urllib.request,zipfile,io
repo=os.environ['GITHUB_REPOSITORY'];token=os.environ['GITHUB_TOKEN'];root=pathlib.Path('voxel-shorts');mode=sys.argv[1]
def send(data,label):
 body=json.dumps({'encoding':'base64','content':base64.b64encode(data).decode()}).encode();request=urllib.request.Request(f'https://api.github.com/repos/{repo}/git/blobs',data=body,headers={'Authorization':'Bearer '+token,'Accept':'application/vnd.github+json','Content-Type':'application/json'},method='POST')
 try:
  with urllib.request.urlopen(request,timeout=240) as r:sha=json.load(r)['sha']
 except Exception as e:print(f'::error title=Export failed::{label}: {e}',flush=True);raise
 print(f'::notice title={label}::blob={sha} sha256={hashlib.sha256(data).hexdigest()} size={len(data)}',flush=True)
if mode in ('assets','previews'):
 buf=io.BytesIO()
 with zipfile.ZipFile(buf,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=5) as z:
  paths=[root/'public/audio',root/'src/data'] if mode=='assets' else [root/'out/previews']
  for d in paths:
   for p in sorted(d.rglob('*')):
    if p.is_file():z.write(p,p.relative_to(root))
 data=buf.getvalue();size=6*1024*1024
 for i in range(0,len(data),size):send(data[i:i+size],f'{mode} chunk {i//size:03}')
 print(f'::notice title={mode} summary::sha256={hashlib.sha256(data).hexdigest()} size={len(data)} chunks={(len(data)+size-1)//size}',flush=True)
elif mode in ('statue','cheese'):
 path=root/'out'/('steve-patung.mp4' if mode=='statue' else 'steve-cheese.mp4');data=path.read_bytes();size=6*1024*1024
 for i in range(0,len(data),size):send(data[i:i+size],f'{mode} chunk {i//size:03}')
 print(f'::notice title={mode} summary::sha256={hashlib.sha256(data).hexdigest()} size={len(data)} chunks={(len(data)+size-1)//size}',flush=True)
else:raise SystemExit('invalid mode')
