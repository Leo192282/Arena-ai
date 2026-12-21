import io
import json
import tempfile
import threading
import unittest
import zipfile
from pathlib import Path

from src.apk_dumper import (
    ArchiveError,
    ExtractionCancelled,
    extract_archive,
    write_asset_report,
)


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

    def test_asset_report_finds_filename_text_and_binary_references(self) -> None:
        with tempfile.TemporaryDirectory() as temp_dir:
            root = Path(temp_dir)
            output = root / "output"
            (output / "assets").mkdir(parents=True)
            (output / "config").mkdir()
            (output / "lib").mkdir()
            (output / "assets" / "coin_icon.png").write_bytes(b"PNG data")
            (output / "config" / "economy.json").write_text(
                '{"coin_reward": 10, "diamond_cost": 5}\n', encoding="utf-8"
            )
            (output / "lib" / "classes.dex").write_bytes(b"binary prefix Reward: diamond suffix")

            report_path = write_asset_report(output, source=root / "demo.apk", archive_kind="APK")
            report = json.loads(report_path.read_text(encoding="utf-8"))

            self.assertEqual(report["report_file"], "coin-diamond-report.json")
            self.assertEqual(report["archive_kind"], "APK")
            self.assertGreaterEqual(report["summary"]["matches_by_keyword"]["coin"], 2)
            self.assertGreaterEqual(report["summary"]["matches_by_keyword"]["diamond"], 2)
            categories = {finding["category"] for finding in report["findings"]}
            self.assertIn("filename", categories)
            self.assertIn("text_reference", categories)
            self.assertIn("binary_string", categories)
            self.assertNotIn("coin-diamond-report.json", {finding["path"] for finding in report["findings"]})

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
