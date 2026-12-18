import importlib.util,pathlib,tempfile,unittest,wave
ROOT=pathlib.Path(__file__).resolve().parents[1];spec=importlib.util.spec_from_file_location('generator',ROOT/'scripts/generate_assets.py');g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
class GeneratorTests(unittest.TestCase):
 def test_duration_and_no_clipping(self):
  clips=[{'duration':5.0,'words':g.estimate(text,5.0),'timingSource':'estimated','audio':None} for text,_ in g.SCENES];t=g.make_timeline(clips);self.assertEqual(len(t['scenes']),8);self.assertGreaterEqual(t['totalFrames'],2160);p=0
  for s in t['scenes']:
   self.assertEqual(s['startFrame'],p);self.assertGreaterEqual(s['durationFrames']/30,s['duration']+s['pauseAfter']);p+=s['durationFrames']
  self.assertEqual(p,t['totalFrames']);self.assertGreaterEqual(t['scenes'][4]['actualPauseAfter'],2.5)
 def test_estimate(self):
  w=g.estimate('Raka berlari lagi!',5);self.assertEqual(w[0]['start'],0);self.assertEqual(w[-1]['end'],5);self.assertTrue(all(x['start']<=x['end'] for x in w))
 def test_audio(self):
  with tempfile.TemporaryDirectory() as t:
   p=pathlib.Path(t);g.make_audio(1,p)
   for name in ['bgm_adventure','bgm_royal','sfx_sparkle','sfx_slip','sfx_patter','sfx_inhale','sfx_sneeze','sfx_slide','sfx_crash','sfx_boom','sfx_lowbat','sfx_button']:
    with wave.open(str(p/(name+'.wav'))) as f:self.assertEqual(f.getframerate(),22050);self.assertGreater(f.getnframes(),0)
 def test_no_useframe(self):
  for p in (ROOT/'src').rglob('*.*'):
   if p.suffix in ('.ts','.tsx'):self.assertNotIn('useFrame(',p.read_text())
if __name__=='__main__':unittest.main()
