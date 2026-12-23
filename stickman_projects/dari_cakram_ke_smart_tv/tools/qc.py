"""QC file final: durasi, resolusi, fps, bitrate, audio, dan contact sheet dari MP4."""
import json, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw

proj = Path(__file__).resolve().parents[1]
mp4 = Path(sys.argv[1]) if len(sys.argv) > 1 else next((proj / 'exports').glob('*.mp4'))
out = proj / 'render/qc'
out.mkdir(parents=True, exist_ok=True)

def ffprobe(*args):
    r = subprocess.run(['ffprobe', '-v', 'error', *args], capture_output=True, text=True)
    return r.stdout.strip()

info = json.loads(ffprobe('-show_format', '-show_streams', '-of', 'json', str(mp4)))
v = next(s for s in info['streams'] if s['codec_type'] == 'video')
a = next((s for s in info['streams'] if s['codec_type'] == 'audio'), None)
dur = float(info['format']['duration'])
res = {
    'file': str(mp4), 'size_mb': round(mp4.stat().st_size / 1e6, 2),
    'duration_s': round(dur, 2), 'w': v['width'], 'h': v['height'],
    'fps': v['r_frame_rate'], 'vcodec': v['codec_name'], 'vbitrate_mbps': round(int(v.get('bit_rate', 0)) / 1e6, 2),
    'acodec': a['codec_name'] if a else None, 'asr': a['sample_rate'] if a else None,
    'channels': a['channels'] if a else None,
}
print(json.dumps(res, indent=2, ensure_ascii=False))

# contact sheet dari MP4 (1 frame tiap ~4,8 s)
n = 8 * 4
W, H = 240, 427
sheet = Image.new('RGB', (8 * W, 4 * (H + 14)), '#111')
d = ImageDraw.Draw(sheet)
for i in range(n):
    t = dur * (i + 0.5) / n
    f = out / f'qc_{i:02d}.jpg'
    subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{t:.2f}', '-i', str(mp4), '-frames:v', '1', '-q:v', '3', str(f)], check=True)
    im = Image.open(f).resize((W, H))
    x, y = (i % 8) * W, (i // 8) * (H + 14)
    sheet.paste(im, (x, y + 14))
    d.text((x + 3, y + 1), f'{t:05.1f}s', fill='#ffd23f')
sheet.save(out / 'contact_sheet.jpg', quality=86)
print('contact sheet →', out / 'contact_sheet.jpg')
(out / 'qc_report.json').write_text(json.dumps(res, indent=2, ensure_ascii=False))
