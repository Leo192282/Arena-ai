"""Re-create the Obby narration with the same Edge voice and scene settings."""
import asyncio
import importlib.util
import json
import subprocess
import zipfile
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'ardi-audio' / 'out'
OUT.mkdir(parents=True, exist_ok=True)
spec = importlib.util.spec_from_file_location('obby_audio', ROOT / 'obby-tersusah' / 'make_audio.py')
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

async def create(name, rate, pitch, text):
    target = OUT / f'{name}.mp3'
    for attempt in range(3):
        try:
            await edge_tts.Communicate(text, module.VOICE, rate=rate, pitch=pitch).save(str(target))
            if target.stat().st_size < 1000:
                raise RuntimeError('Output suara terlalu kecil')
            return
        except Exception:
            if attempt == 2:
                raise
            await asyncio.sleep(attempt + 2)

async def main():
    for line in module.LINES:
        await create(*line)
    listing = OUT / 'concat.txt'
    listing.write_text(''.join(f"file '{name}.mp3'\n" for name, *_ in module.LINES), encoding='utf-8')
    subprocess.run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',str(listing),'-c:a','libmp3lame','-q:a','3',str(OUT/'budi-obby-ardi-lengkap.mp3')],check=True)
    details = ['Narasi Budi Obby - dibuat ulang dengan Microsoft Edge TTS', 'Suara: id-ID-ArdiNeural', 'Ini bukan file TTS asli dari render. Sembilan adegan disintesis ulang dengan teks, rate dan pitch sesuai source aslinya. Tidak ada musik atau efek suara.', '']
    for name,rate,pitch,text in module.LINES:
        details.extend([f'{name}.mp3 | rate {rate} | pitch {pitch}',text,''])
    (OUT/'DAFTAR-ADEGAN.txt').write_text('\n'.join(details),encoding='utf-8')
    for mp3 in OUT.glob('*.mp3'):
        subprocess.run(['ffmpeg','-v','error','-i',str(mp3),'-f','null','-'],check=True)
    with zipfile.ZipFile(OUT/'budi-obby-ardi-per-adegan.zip','w',zipfile.ZIP_DEFLATED) as z:
        for name,*_ in module.LINES:
            z.write(OUT/f'{name}.mp3',arcname=f'{name}.mp3')
        z.write(OUT/'DAFTAR-ADEGAN.txt',arcname='DAFTAR-ADEGAN.txt')
    print(json.dumps({'files':[{'name':p.name,'size':p.stat().st_size} for p in OUT.glob('*.mp3')]}))
if __name__ == '__main__':
    asyncio.run(main())
