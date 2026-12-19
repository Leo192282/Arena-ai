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
            with self.assertRaises(ValueError):
                scan(path)


if __name__ == '__main__':
    unittest.main()
