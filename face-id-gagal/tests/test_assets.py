import importlib.util, json, math, pathlib, tempfile, unittest, wave
root=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('generator',root/'scripts'/'generate_assets.py')
g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
class AssetTests(unittest.TestCase):
 def test_word_estimation_is_monotonic_and_covers_clip(self):
  words=g.estimate_words('Satu kata untuk dicoba.',3.7)
  self.assertEqual(len(words),4);self.assertEqual(words[0]['start'],0);self.assertAlmostEqual(words[-1]['end'],3.7,places=3)
  self.assertTrue(all(0<=x['start']<=x['end']<=3.7 for x in words))
 def test_timeline_has_no_overlap_and_full_end_countdown(self):
  clips=[{'duration':5.03,'words':g.estimate_words(text,5.03),'timingSource':'estimated'} for text,_ in g.SCENES]
  out=g.timeline_for(clips);cursor=0
  for s in out['scenes']:
   self.assertEqual(s['startFrame'],cursor);self.assertGreaterEqual(s['audioFrames']/g.FPS,s['duration']);cursor+=s['durationFrames']
  self.assertEqual(cursor,out['totalFrames']);self.assertEqual(out['scenes'][-1]['actualPauseAfter'],4.5)
 def test_sound_and_grain_headers(self):
  with tempfile.TemporaryDirectory() as tmp:
   path=pathlib.Path(tmp);g.create_sfx(1.0,path);g.create_grain(path/'grain.png')
   for name in ['bgm_drone.wav','sfx_faceid_fail.wav','sfx_tap.wav','sfx_whoosh.wav','sfx_growl.wav','sfx_ekg_beep.wav','sfx_flatline.wav','sfx_notif.wav','sfx_glitch.wav','sfx_powerdown.wav']:
    with wave.open(str(path/name),'rb') as f:self.assertEqual(f.getframerate(),44100);self.assertGreater(f.getnframes(),0)
   self.assertEqual((path/'grain.png').read_bytes()[:8],b'\x89PNG\r\n\x1a\n')
if __name__=='__main__':unittest.main()
