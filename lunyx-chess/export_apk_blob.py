import base64, hashlib, json, os, pathlib, urllib.request
p=pathlib.Path('lunyx-chess/android/app/build/outputs/apk/debug/app-debug.apk')
data=p.read_bytes(); body=json.dumps({'encoding':'base64','content':base64.b64encode(data).decode('ascii')}).encode()
req=urllib.request.Request('https://api.github.com/repos/'+os.environ['GITHUB_REPOSITORY']+'/git/blobs',data=body,headers={'Authorization':'Bearer '+os.environ['GITHUB_TOKEN'],'Accept':'application/vnd.github+json','Content-Type':'application/json'},method='POST')
with urllib.request.urlopen(req,timeout=120) as response: sha=json.load(response)['sha']
print('::notice title=Chess APK export::blob='+sha+' sha256='+hashlib.sha256(data).hexdigest()+' size='+str(len(data)))

preview=pathlib.Path('lunyx-chess/web/smoke-preview.png')
if preview.exists():
    raw=preview.read_bytes()
    body=json.dumps({'encoding':'base64','content':base64.b64encode(raw).decode('ascii')}).encode()
    req=urllib.request.Request('https://api.github.com/repos/'+os.environ['GITHUB_REPOSITORY']+'/git/blobs',data=body,headers={'Authorization':'Bearer '+os.environ['GITHUB_TOKEN'],'Accept':'application/vnd.github+json','Content-Type':'application/json'},method='POST')
    with urllib.request.urlopen(req,timeout=120) as response: preview_sha=json.load(response)['sha']
    print('::notice title=Chess browser preview::blob='+preview_sha+' size='+str(len(raw)))
