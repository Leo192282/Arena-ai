"""Start a temporary Paper test server and exercise the actual plugin commands."""
import json, urllib.request, hashlib, subprocess, pathlib, tempfile, queue, threading, time, sys

UA = 'LeoClearLag-CI/1.0 (https://github.com/Leo192282/Arena-ai)'
def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=60) as response:
        return response.read()

builds = json.loads(get('https://fill.papermc.io/v3/projects/paper/versions/26.4/builds'))
build = next(b for b in builds if b['id'] == 53)
download = build['downloads']['server:default']
archive = get(download['url'])
assert hashlib.sha256(archive).hexdigest() == download['checksums']['sha256'], 'Paper server checksum mismatch'
jar = pathlib.Path('target/LeoClearLag-1.0.0.jar').resolve()
with tempfile.TemporaryDirectory() as directory:
    root = pathlib.Path(directory)
    (root / 'paper.jar').write_bytes(archive)
    (root / 'plugins/LeoClearLag').mkdir(parents=True)
    (root / 'plugins/LeoClearLag-1.0.0.jar').write_bytes(jar.read_bytes())
    (root / 'plugins/LeoClearLag/config.yml').write_text('auto-enabled: false\ninterval-seconds: 600\nminimum-item-age-seconds: 1\nwarning-seconds: [60, 10]\nworlds: []\nallowed-materials: [COBBLESTONE]\nprotect-metadata: true\n')
    (root / 'eula.txt').write_text('eula=true\n')
    (root / 'server.properties').write_text('server-ip=127.0.0.1\nserver-port=0\nonline-mode=false\nview-distance=3\nsimulation-distance=3\nspawn-protection=0\n')
    p = subprocess.Popen(['java','-Xms512M','-Xmx2G','-jar','paper.jar','--nogui'], cwd=root, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1)
    lines = queue.Queue()
    def reader():
        for line in p.stdout:
            print(line, end='', flush=True)
            lines.put(line)
    threading.Thread(target=reader, daemon=True).start()
    def wait_for(text, timeout=240):
        end = time.monotonic()+timeout
        while time.monotonic() < end:
            if p.poll() is not None: raise RuntimeError(f'Server exited {p.returncode} waiting for {text}')
            try: line = lines.get(timeout=1)
            except queue.Empty: continue
            if text in line: return line
        raise RuntimeError(f'Timed out waiting for {text}')
    def send(cmd):
        print('TEST COMMAND:',cmd,flush=True); p.stdin.write(cmd+'\n'); p.stdin.flush()
    try:
        wait_for('Done (')
        send('leoclearlag status'); wait_for('Otomatis: nonaktif',30)
        send('leoclearlag reload'); wait_for('Konfigurasi dimuat ulang',30)
        send('execute in minecraft:overworld run forceload add 0 0'); wait_for('Marked',30)
        send('execute in minecraft:overworld run summon minecraft:item 0 200 0 {Item:{id:"minecraft:cobblestone",count:1}}'); wait_for('Summoned new',30)
        time.sleep(4)
        send('leoclearlag clear'); wait_for('Ketik /leoclearlag confirm',30)
        send('leoclearlag confirm'); result=wait_for('entitas item dihapus',30)
        if '1 entitas item dihapus' not in result: raise RuntimeError('Expected one cleared cobblestone: '+result)
        send('stop'); p.wait(timeout=60)
        if p.returncode != 0: raise RuntimeError(f'Server exit {p.returncode}')
    finally:
        if p.poll() is None: p.kill(); p.wait()
