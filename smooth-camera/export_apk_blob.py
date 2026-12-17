"""Export an already-built, non-secret debug APK via Git's blob API (manual CI only)."""
import base64
import hashlib
import json
import os
import pathlib
import urllib.request

path = pathlib.Path('smooth-camera/app/build/outputs/apk/debug/app-debug.apk')
data = path.read_bytes()
body = json.dumps({'encoding': 'base64', 'content': base64.b64encode(data).decode('ascii')}).encode()
repo = os.environ['GITHUB_REPOSITORY']
request = urllib.request.Request(
    'https://api.github.com/repos/' + repo + '/git/blobs', data=body,
    headers={'Authorization': 'Bearer ' + os.environ['GITHUB_TOKEN'],
             'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json'},
    method='POST')
with urllib.request.urlopen(request, timeout=120) as response:
    sha = json.load(response)['sha']
print('::notice title=APK export::blob=' + sha + ' sha256=' + hashlib.sha256(data).hexdigest() + ' size=' + str(len(data)))
