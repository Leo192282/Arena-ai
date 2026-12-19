import hashlib
from pathlib import Path
import tempfile
import unittest
from native_inspector import scan


class InspectorTests(unittest.TestCase):
    def test_elf_and_file_offset(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / 'test.so'
            header = b'\x7fELF\x02\x01' + b'\0' * 12 + b'\xb7\x00'
            data = header + b'\0aim_target\0ignore\0'
            path.write_bytes(data)
            result = scan(path)
            self.assertEqual(result['arsitektur'], 'AArch64')
            self.assertEqual(result['sha256'], hashlib.sha256(data).hexdigest())
            self.assertEqual(result['string_menurut_file_offset'][0]['file_offset_hex'], hex(21))

    def test_invalid_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / 'bad.so'
            path.write_bytes(b'x' * 32)
            report = scan(path)
            self.assertEqual(report['format'], 'tidak dikenal (bukan header ELF)')
            self.assertEqual(report['header_awal_hex'], (b'x' * 20).hex())
            self.assertIsNone(report['arsitektur'])


if __name__ == '__main__':
    unittest.main()

class ApkTests(unittest.TestCase):
    def test_find_and_scan_apk_library(self):
        import zipfile
        from native_inspector import list_libraries, scan_apk_library
        with tempfile.TemporaryDirectory() as tmp:
            apk = Path(tmp) / 'game.apk'
            name = 'lib/arm64-v8a/libgame.so'
            data = b'\x7fELF\x02\x01' + b'\0' * 12 + b'\xb7\x00' + b'\0aim_target\0'
            with zipfile.ZipFile(apk, 'w') as z:
                z.writestr(name, data)
                z.writestr('classes.dex', b'dex')
            self.assertEqual(list_libraries(apk), [name])
            report = scan_apk_library(apk, name)
            self.assertEqual(report['path_di_apk'], name)
            self.assertEqual(report['sha256'], hashlib.sha256(data).hexdigest())
            self.assertEqual(report['arsitektur'], 'AArch64')

    def test_reject_duplicate_libraries(self):
        import zipfile
        import warnings
        from native_inspector import list_libraries
        with tempfile.TemporaryDirectory() as tmp:
            apk = Path(tmp) / 'game.apk'
            with warnings.catch_warnings():
                warnings.simplefilter('ignore', UserWarning)
                with zipfile.ZipFile(apk, 'w') as z:
                    z.writestr('lib/a.so', b'1')
                    z.writestr('lib/a.so', b'2')
            with self.assertRaises(ValueError):
                list_libraries(apk)
