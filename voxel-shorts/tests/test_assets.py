import importlib.util,math,pathlib,tempfile,unittest,wave
ROOT=pathlib.Path(__file__).resolve().parents[1]
s=importlib.util.spec_from_file_location('assets',ROOT/'scripts/generate_assets.py');g=importlib.util.module_from_spec(s);s.loader.exec_module(g)
class AssetsTest(unittest.TestCase):
 def test_estimated_words(self):
  w=g.estimate('Steve melihat keju raksasa!',4.2);self.assertEqual(len(w),4);self.assertEqual(w[0]['start'],0);self.assertAlmostEqual(w[-1]['end'],4.2,places=3);self.assertTrue(all(x['start']<=x['end'] for x in w))
 def test_wav_files(self):
  with tempfile.TemporaryDirectory() as tmp:
   p=pathlib.Path(tmp);g.sound(p,1.0)
   for name in ['bgm_sneaky','sfx_step','sfx_alert','sfx_tick','sfx_hmm','sfx_sneeze','sfx_twist','sfx_stomach','sfx_quake','sfx_crack','sfx_fall','sfx_whoosh','sfx_dragon']:
    with wave.open(str(p/(name+'.wav'))) as f:self.assertEqual(f.getframerate(),22050);self.assertGreater(f.getnframes(),0)
 def test_six_scenes(self):
  self.assertEqual(set(g.STORIES),{'statue','cheese'});self.assertTrue(all(len(v)==6 for v in g.STORIES.values()))
if __name__=='__main__':unittest.main()
