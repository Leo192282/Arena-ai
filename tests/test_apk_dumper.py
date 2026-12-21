import io
import tempfile
import threading
import unittest
import zipfile
from pathlib import Path

from src.apk_dumper import ArchiveError, ExtractionCancelled, extract_archive


class ArchiveExtractionTests(unittest.TestCase):
    def make_nested_apk(self) -> bytes:
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, "w") as archive:
            archive.writestr("AndroidManifest.xml", b"manifest")
            archive.writestr("assets/hello.txt", b"hello")
        return buffer.getvalue()

    def test_xapk_extracts_outer_and_nested_apk(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            source = root / "demo.xapk"
            with zipfile.ZipFile(source, "w") as archive:
                archive.writestr("manifest.json", '{"package_name":"demo"}')
                archive.writestr("base.apk", self.make_nested_apk())

            destination = root / "output"
            stats = extract_archive(source, destination)

            self.assertEqual(stats.archive_kind, "XAPK")
            self.assertEqual(len(stats.nested_archives), 1)
            self.assertEqual((destination / "manifest.json").read_text(), '{"package_name":"demo"}')
            self.assertEqual(
                (destination / "_apk_contents" / "base" / "assets" / "hello.txt").read_text(),
                "hello",
            )

    def test_zip_slip_and_symlink_are_skipped(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            source = root / "unsafe.apk"
            with zipfile.ZipFile(source, "w") as archive:
                archive.writestr("../outside.txt", "should not escape")
                archive.writestr("safe.txt", "safe")
                symlink = zipfile.ZipInfo("link")
                symlink.external_attr = (0o120777 << 16) | 0o777
                symlink.create_system = 3
                archive.writestr(symlink, "../../outside.txt")

            destination = root / "output"
            stats = extract_archive(source, destination, extract_nested=False)

            self.assertEqual((destination / "safe.txt").read_text(), "safe")
            self.assertFalse((root / "outside.txt").exists())
            self.assertEqual(stats.skipped_unsafe, 2)

    def test_nonempty_destination_requires_overwrite(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            source = root / "demo.apk"
            with zipfile.ZipFile(source, "w") as archive:
                archive.writestr("file.txt", "new")
            destination = root / "output"
            destination.mkdir()
            (destination / "old.txt").write_text("old")

            with self.assertRaises(FileExistsError):
                extract_archive(source, destination, extract_nested=False)
            extract_archive(source, destination, extract_nested=False, overwrite=True)
            self.assertEqual((destination / "file.txt").read_text(), "new")

    def test_invalid_archive_is_rejected(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            source = root / "not-an-apk.apk"
            source.write_text("not a zip")
            with self.assertRaises(ArchiveError):
                extract_archive(source, root / "output")

    def test_cancellation_is_honoured(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            source = root / "demo.apk"
            with zipfile.ZipFile(source, "w") as archive:
                archive.writestr("file.txt", "content")
            cancel = threading.Event()
            cancel.set()
            with self.assertRaises(ExtractionCancelled):
                extract_archive(source, root / "output", cancel_event=cancel)


if __name__ == "__main__":
    unittest.main()
