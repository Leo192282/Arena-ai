import tempfile
import unittest
import zipfile
from pathlib import Path

from analyzer import analyze, describe_files, extract_apk


class AnalyzerTests(unittest.TestCase):
    def test_extract_and_report(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            apk = root / 'game.apk'
            with zipfile.ZipFile(apk, 'w') as z:
                z.writestr('classes.dex', b'dex')
                z.writestr('lib/arm64-v8a/libunity.so', b'native')
            result = analyze(apk, root / 'out')
            self.assertEqual((result / 'original/classes.dex').read_bytes(), b'dex')
            self.assertIn('"indikasi_unity": true', (result / 'laporan.json').read_text())
            self.assertEqual(describe_files(['classes.dex'])['dex'], ['classes.dex'])

    def test_reject_unsafe_and_duplicate_paths(self):
        for paths in [('../escape',), ('C:/evil',), ('a', 'A'), ('a\\..\\escape',)]:
            with self.subTest(paths=paths), tempfile.TemporaryDirectory() as tmp:
                root = Path(tmp)
                apk = root / 'bad.apk'
                with zipfile.ZipFile(apk, 'w') as z:
                    for name in paths:
                        z.writestr(name, b'x')
                with self.assertRaises(ValueError):
                    extract_apk(apk, root / 'out')
                self.assertFalse((root / 'escape').exists())

    def test_missing_tool_is_reported(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            apk = root / 'game.apk'
            with zipfile.ZipFile(apk, 'w') as z:
                z.writestr('classes.dex', b'dex')
            result = analyze(apk, root / 'out', jadx=root / 'missing')
            self.assertIn('"error"', (result / 'laporan.json').read_text())


if __name__ == '__main__':
    unittest.main()
