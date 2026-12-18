import base64,json,os,pathlib,urllib.request
p=pathlib.Path('virtual-pet/smoke-preview.png')
if p.exists():
 body=json.dumps({'encoding':'base64','content':base64.b64encode(p.read_bytes()).decode('ascii')}).encode()
 req=urllib.request.Request('https://api.github.com/repos/'+os.environ['GITHUB_REPOSITORY']+'/git/blobs',data=body,headers={'Authorization':'Bearer '+os.environ['GITHUB_TOKEN'],'Accept':'application/vnd.github+json','Content-Type':'application/json'},method='POST')
 with urllib.request.urlopen(req,timeout=120) as response: sha=json.load(response)['sha']
 print('::notice title=Piko browser preview::blob='+sha)
