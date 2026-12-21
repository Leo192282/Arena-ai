"""APK/XAPK archive dumper.

This application intentionally treats APK/XAPK files as archives. It extracts
files only; it does not install, patch, sign, decompile, or bypass protections.
The same module provides a small Indonesian GUI and a command-line interface.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import stat
import sys
import threading
import zipfile
from datetime import datetime, timezone
from dataclasses import dataclass, field
from pathlib import Path, PurePosixPath
from typing import Callable, Iterable, Optional


APP_NAME = "APK/XAPK Dumper"
CHUNK_SIZE = 1024 * 1024
SUPPORTED_EXTENSIONS = {".apk", ".xapk", ".apks", ".apkm", ".zip"}
WINDOWS_DRIVE = re.compile(r"^[A-Za-z]:$")
REPORT_FILENAME = "coin-diamond-report.json"
REPORT_MAX_FILE_BYTES = 64 * 1024 * 1024
REPORT_MAX_TOTAL_BYTES = 512 * 1024 * 1024
REPORT_MAX_FINDINGS = 1000
REPORT_MAX_FINDINGS_PER_FILE = 80
REPORT_MAX_EVIDENCE_CHARS = 240
REPORT_BINARY_EXTENSIONS = {
    ".arsc",
    ".asset",
    ".bin",
    ".bundle",
    ".bytes",
    ".class",
    ".data",
    ".dat",
    ".dex",
    ".dll",
    ".exe",
    ".native",
    ".odex",
    ".resources",
    ".so",
    ".vdex",
    ".wasm",
}
REPORT_TEXT_EXTENSIONS = {
    ".asm",
    ".cfg",
    ".conf",
    ".config",
    ".csv",
    ".gradle",
    ".htm",
    ".html",
    ".ini",
    ".java",
    ".js",
    ".json",
    ".kt",
    ".lua",
    ".md",
    ".properties",
    ".py",
    ".smali",
    ".txt",
    ".ts",
    ".xml",
    ".yaml",
    ".yml",
}
REPORT_SKIP_ARCHIVE_EXTENSIONS = {".apk", ".apkm", ".apks", ".xapk", ".zip"}
REPORT_KEYWORDS = {
    "coin": ("coin", "coins", "koin", "gold", "money", "currency", "credit", "credits"),
    "diamond": (
        "diamond",
        "diamonds",
        "berlian",
        "gem",
        "gems",
        "crystal",
        "crystals",
        "ruby",
        "rubies",
    ),
}


class ExtractionCancelled(Exception):
    """Raised when the user cancels an extraction."""


class ArchiveError(Exception):
    """Raised for an archive that cannot be safely extracted."""


@dataclass
class ExtractionStats:
    """Counters returned by :func:`extract_archive`."""

    archive: Path
    destination: Path
    archive_kind: str
    entries: int = 0
    files: int = 0
    directories: int = 0
    bytes_written: int = 0
    skipped_unsafe: int = 0
    nested_archives: list[Path] = field(default_factory=list)


@dataclass(frozen=True)
class Progress:
    """Progress information delivered to the GUI callback."""

    archive_name: str
    entry_index: int
    entry_count: int
    bytes_written: int
    bytes_total: int
    message: str

    @property
    def fraction(self) -> float:
        if self.bytes_total > 0:
            return min(1.0, self.bytes_written / self.bytes_total)
        if self.entry_count > 0:
            return min(1.0, self.entry_index / self.entry_count)
        return 0.0


ProgressCallback = Callable[[Progress], None]
ReportProgressCallback = Callable[[str, int, int], None]


def detect_archive_kind(path: Path) -> str:
    """Return a human-readable archive kind based on the filename/content."""

    suffix = path.suffix.lower()
    if suffix == ".xapk":
        return "XAPK"
    if suffix == ".apks":
        return "APKS (split APK)"
    if suffix == ".apkm":
        return "APKM"
    if suffix == ".apk":
        return "APK"
    if suffix == ".zip":
        return "ZIP"
    return "ZIP archive"


def _normalise_member_name(member_name: str) -> Optional[Path]:
    """Convert a zip member to a safe relative path.

    Zip member names always use forward slashes, but malicious archives can
    contain absolute paths, parent traversal, Windows drive prefixes, or
    backslashes. Those names are skipped rather than being allowed outside the
    selected destination.
    """

    name = member_name.replace("\\", "/")
    pure = PurePosixPath(name)
    if pure.is_absolute() or not name:
        return None

    parts = [part for part in pure.parts if part not in ("", ".")]
    if not parts or any(part == ".." for part in parts):
        return None
    if WINDOWS_DRIVE.match(parts[0]):
        return None
    return Path(*parts)


def _is_symlink(info: zipfile.ZipInfo) -> bool:
    """Detect Unix symlink entries in a zip file."""

    mode = (info.external_attr >> 16) & 0xFFFF
    return stat.S_IFMT(mode) == stat.S_IFLNK


def _safe_destination(root: Path, relative: Path) -> Path:
    """Resolve a destination and assert that it stays below ``root``."""

    root_resolved = root.resolve()
    destination = (root_resolved / relative).resolve()
    try:
        destination.relative_to(root_resolved)
    except ValueError as exc:
        raise ArchiveError(f"Unsafe archive path: {relative}") from exc
    return destination


def _check_cancel(cancel_event: Optional[threading.Event]) -> None:
    if cancel_event is not None and cancel_event.is_set():
        raise ExtractionCancelled()


def _emit_progress(
    callback: Optional[ProgressCallback],
    *,
    archive_name: str,
    entry_index: int,
    entry_count: int,
    bytes_written: int,
    bytes_total: int,
    message: str,
) -> None:
    if callback is None:
        return
    callback(
        Progress(
            archive_name=archive_name,
            entry_index=entry_index,
            entry_count=entry_count,
            bytes_written=bytes_written,
            bytes_total=bytes_total,
            message=message,
        )
    )


def _extract_one_zip(
    archive_path: Path,
    destination: Path,
    stats: ExtractionStats,
    *,
    progress_callback: Optional[ProgressCallback] = None,
    cancel_event: Optional[threading.Event] = None,
) -> None:
    """Extract one zip archive into ``destination`` without zip-slip."""

    try:
        archive = zipfile.ZipFile(archive_path, "r")
    except (OSError, zipfile.BadZipFile) as exc:
        raise ArchiveError(f"File bukan arsip ZIP yang valid: {archive_path.name}") from exc

    try:
        infos = archive.infolist()
        entry_count = len(infos)
        bytes_total = sum(max(0, info.file_size) for info in infos if not info.is_dir())
        bytes_written_for_archive = 0
        destination.mkdir(parents=True, exist_ok=True)

        for index, info in enumerate(infos, start=1):
            _check_cancel(cancel_event)
            stats.entries += 1
            relative = _normalise_member_name(info.filename)
            if relative is None or _is_symlink(info):
                stats.skipped_unsafe += 1
                _emit_progress(
                    progress_callback,
                    archive_name=archive_path.name,
                    entry_index=index,
                    entry_count=entry_count,
                    bytes_written=bytes_written_for_archive,
                    bytes_total=bytes_total,
                    message=f"Lewati path tidak aman: {info.filename}",
                )
                continue

            target = _safe_destination(destination, relative)
            if info.is_dir() or info.filename.endswith(("/", "\\")):
                target.mkdir(parents=True, exist_ok=True)
                stats.directories += 1
                _emit_progress(
                    progress_callback,
                    archive_name=archive_path.name,
                    entry_index=index,
                    entry_count=entry_count,
                    bytes_written=bytes_written_for_archive,
                    bytes_total=bytes_total,
                    message=f"Folder: {relative}",
                )
                continue

            target.parent.mkdir(parents=True, exist_ok=True)
            try:
                source = archive.open(info, "r")
                with source, target.open("wb") as output:
                    while True:
                        _check_cancel(cancel_event)
                        chunk = source.read(CHUNK_SIZE)
                        if not chunk:
                            break
                        output.write(chunk)
                        stats.bytes_written += len(chunk)
                        bytes_written_for_archive += len(chunk)
                        _emit_progress(
                            progress_callback,
                            archive_name=archive_path.name,
                            entry_index=index,
                            entry_count=entry_count,
                            bytes_written=bytes_written_for_archive,
                            bytes_total=bytes_total,
                            message=f"Ekstrak: {relative}",
                        )
            except RuntimeError as exc:
                if "password" in str(exc).lower() or "encrypted" in str(exc).lower():
                    raise ArchiveError(
                        f"Arsip terenkripsi dan tidak bisa dibuka: {info.filename}"
                    ) from exc
                raise
            stats.files += 1
            _emit_progress(
                progress_callback,
                archive_name=archive_path.name,
                entry_index=index,
                entry_count=entry_count,
                bytes_written=bytes_written_for_archive,
                bytes_total=bytes_total,
                message=f"Selesai: {relative}",
            )
    finally:
        archive.close()


def _find_nested_apks(destination: Path) -> list[Path]:
    """Find APK files extracted from an outer XAPK/APKS/APKM container."""

    found: list[Path] = []
    for candidate in destination.rglob("*"):
        if candidate.is_file() and candidate.suffix.lower() == ".apk":
            found.append(candidate)
    return sorted(found, key=lambda item: str(item).lower())


def _nested_destination(destination: Path, apk_path: Path) -> Path:
    """Choose a readable, collision-resistant folder for a nested APK."""

    relative = apk_path.relative_to(destination)
    stem = relative.name.rsplit(".", 1)[0] or "apk"
    parent = destination / "_apk_contents" / relative.parent
    candidate = parent / stem
    suffix = 2
    while candidate.exists():
        candidate = parent / f"{stem}_{suffix}"
        suffix += 1
    return candidate


def extract_archive(
    archive_path: Path | str,
    destination: Path | str,
    *,
    extract_nested: bool = True,
    overwrite: bool = False,
    progress_callback: Optional[ProgressCallback] = None,
    cancel_event: Optional[threading.Event] = None,
) -> ExtractionStats:
    """Safely extract an APK/XAPK-compatible archive.

    ``destination`` is created if needed. A non-empty destination is rejected
    by default; set ``overwrite=True`` to allow writing into it. Nested APKs from containers are
    unpacked beneath ``_apk_contents`` when ``extract_nested`` is enabled.
    """

    source = Path(archive_path).expanduser()
    destination_path = Path(destination).expanduser()
    if not source.is_file():
        raise FileNotFoundError(f"File input tidak ditemukan: {source}")
    if not zipfile.is_zipfile(source):
        raise ArchiveError("APK/XAPK harus berupa arsip ZIP yang valid.")

    destination_path.mkdir(parents=True, exist_ok=True)
    if any(destination_path.iterdir()) and not overwrite:
        raise FileExistsError(
            f"Folder output sudah berisi file: {destination_path}. "
            "Gunakan overwrite=True untuk melanjutkan."
        )

    stats = ExtractionStats(
        archive=source,
        destination=destination_path,
        archive_kind=detect_archive_kind(source),
    )
    _extract_one_zip(
        source,
        destination_path,
        stats,
        progress_callback=progress_callback,
        cancel_event=cancel_event,
    )

    if extract_nested:
        nested_apks = _find_nested_apks(destination_path)
        for nested in nested_apks:
            _check_cancel(cancel_event)
            nested_target = _nested_destination(destination_path, nested)
            nested_stats = ExtractionStats(
                archive=nested,
                destination=nested_target,
                archive_kind="APK (nested)",
            )
            _extract_one_zip(
                nested,
                nested_target,
                nested_stats,
                progress_callback=progress_callback,
                cancel_event=cancel_event,
            )
            stats.entries += nested_stats.entries
            stats.files += nested_stats.files
            stats.directories += nested_stats.directories
            stats.bytes_written += nested_stats.bytes_written
            stats.skipped_unsafe += nested_stats.skipped_unsafe
            stats.nested_archives.append(nested)

    return stats


def _report_patterns() -> dict[str, re.Pattern[str]]:
    """Build case-insensitive patterns for the report aliases."""

    return {
        group: re.compile(
            r"(?<![A-Za-z0-9])(?:"
            + "|".join(sorted((re.escape(alias) for alias in aliases), key=len, reverse=True))
            + r")(?![A-Za-z0-9])",
            re.IGNORECASE,
        )
        for group, aliases in REPORT_KEYWORDS.items()
    }


def _matching_keywords(
    value: str,
    patterns: dict[str, re.Pattern[str]],
) -> Iterable[tuple[str, str, int]]:
    for group, pattern in patterns.items():
        for match in pattern.finditer(value):
            yield group, match.group(0), match.start()


def _clip_report_evidence(value: str) -> str:
    evidence = " ".join(value.strip().split())
    if len(evidence) <= REPORT_MAX_EVIDENCE_CHARS:
        return evidence
    return evidence[: REPORT_MAX_EVIDENCE_CHARS - 1] + "…"


def _add_report_finding(
    findings: list[dict[str, object]],
    finding_keys: set[tuple[object, ...]],
    keyword_counts: dict[str, int],
    *,
    category: str,
    keyword: str,
    matched_term: str,
    path: str,
    evidence: str,
    confidence: str,
    line: Optional[int] = None,
    offset: Optional[int] = None,
) -> bool:
    """Add a de-duplicated, bounded report finding."""

    if len(findings) >= REPORT_MAX_FINDINGS:
        return False
    if line is not None:
        location: object = (category, keyword, path, line, _clip_report_evidence(evidence))
    else:
        location = (category, keyword, path, offset, _clip_report_evidence(evidence))
    if location in finding_keys:
        return True
    finding_keys.add(location)
    finding: dict[str, object] = {
        "keyword": keyword,
        "matched_term": matched_term,
        "category": category,
        "confidence": confidence,
        "path": path,
        "evidence": _clip_report_evidence(evidence),
    }
    if line is not None:
        finding["line"] = line
    if offset is not None:
        finding["offset"] = offset
    findings.append(finding)
    keyword_counts[keyword] += 1
    return True


def _iter_binary_strings(data: bytes) -> Iterable[tuple[int, str]]:
    """Yield printable ASCII and UTF-16LE strings with their byte offsets."""

    ascii_pattern = re.compile(rb"[ -~]{3,}")
    for match in ascii_pattern.finditer(data):
        yield match.start(), match.group().decode("ascii", errors="replace")

    utf16_pattern = re.compile(rb"(?:[ -~]\x00){3,}")
    for match in utf16_pattern.finditer(data):
        try:
            yield match.start(), match.group().decode("utf-16le", errors="replace")
        except UnicodeDecodeError:
            continue


def _report_file_is_text(path: Path, data: bytes) -> bool:
    if path.suffix.lower() in REPORT_BINARY_EXTENSIONS:
        return False
    if path.suffix.lower() in REPORT_TEXT_EXTENSIONS:
        return b"\x00" not in data[:4096]
    if not data:
        return True
    sample = data[:8192]
    return sample.count(b"\x00") == 0 and all(byte in (9, 10, 13) or byte >= 32 for byte in sample)


def _iter_report_files(root: Path) -> list[Path]:
    files: list[Path] = []
    for candidate in root.rglob("*"):
        if not candidate.is_file() or candidate.is_symlink():
            continue
        if candidate.name == REPORT_FILENAME:
            continue
        # The original container is kept for reference, but its compressed
        # bytes are not useful for a string report. Its contents are already
        # available in the extracted directories.
        if candidate.suffix.lower() in REPORT_SKIP_ARCHIVE_EXTENSIONS:
            continue
        files.append(candidate)
    return sorted(files, key=lambda item: str(item).lower())


def build_asset_report(
    output_directory: Path | str,
    *,
    source: Optional[Path | str] = None,
    archive_kind: Optional[str] = None,
    progress_callback: Optional[ReportProgressCallback] = None,
    cancel_event: Optional[threading.Event] = None,
) -> dict[str, object]:
    """Build a JSON-friendly heuristic report for currency references.

    The report searches extracted filenames and printable strings in text,
    DEX, native, and other asset files. It reports candidate *references*;
    it cannot prove where a game's live balance is stored, especially when the
    balance is calculated in memory or fetched from a server.
    """

    root = Path(output_directory).expanduser().resolve()
    if not root.is_dir():
        raise FileNotFoundError(f"Folder hasil tidak ditemukan: {root}")

    patterns = _report_patterns()
    files = _iter_report_files(root)
    findings: list[dict[str, object]] = []
    finding_keys: set[tuple[object, ...]] = set()
    keyword_counts = {group: 0 for group in REPORT_KEYWORDS}
    files_with_matches: set[str] = set()
    read_errors: list[dict[str, str]] = []
    skipped_large = 0
    skipped_total_limit = 0
    bytes_scanned = 0
    files_scanned = 0
    findings_truncated = False

    for index, candidate in enumerate(files, start=1):
        _check_cancel(cancel_event)
        relative = candidate.relative_to(root).as_posix()
        filename_match = False
        for group, matched_term, _offset in _matching_keywords(relative, patterns):
            added = _add_report_finding(
                findings,
                finding_keys,
                keyword_counts,
                category="filename",
                keyword=group,
                matched_term=matched_term,
                path=relative,
                evidence=f"Nama/path file: {relative}",
                confidence="high",
            )
            filename_match = True
            if not added:
                findings_truncated = True
                break
        if filename_match:
            files_with_matches.add(relative)

        try:
            size = candidate.stat().st_size
        except OSError as exc:
            read_errors.append({"path": relative, "error": str(exc)})
            if progress_callback is not None:
                progress_callback(relative, index, len(files))
            continue

        if size > REPORT_MAX_FILE_BYTES:
            skipped_large += 1
            if progress_callback is not None:
                progress_callback(relative, index, len(files))
            continue
        if bytes_scanned + size > REPORT_MAX_TOTAL_BYTES:
            skipped_total_limit += 1
            if progress_callback is not None:
                progress_callback(relative, index, len(files))
            continue

        try:
            data = candidate.read_bytes()
        except OSError as exc:
            read_errors.append({"path": relative, "error": str(exc)})
            if progress_callback is not None:
                progress_callback(relative, index, len(files))
            continue

        bytes_scanned += len(data)
        files_scanned += 1
        file_finding_count = 0
        if _report_file_is_text(candidate, data):
            text = data.decode("utf-8-sig", errors="replace")
            for line_number, line in enumerate(text.splitlines(), start=1):
                for group, matched_term, _offset in _matching_keywords(line, patterns):
                    if file_finding_count >= REPORT_MAX_FINDINGS_PER_FILE:
                        findings_truncated = True
                        break
                    added = _add_report_finding(
                        findings,
                        finding_keys,
                        keyword_counts,
                        category="text_reference",
                        keyword=group,
                        matched_term=matched_term,
                        path=relative,
                        evidence=line,
                        confidence="medium",
                        line=line_number,
                    )
                    if added:
                        file_finding_count += 1
                    else:
                        findings_truncated = True
                        break
                if file_finding_count >= REPORT_MAX_FINDINGS_PER_FILE or len(findings) >= REPORT_MAX_FINDINGS:
                    break
        else:
            for offset, string in _iter_binary_strings(data):
                for group, matched_term, _match_offset in _matching_keywords(string, patterns):
                    if file_finding_count >= REPORT_MAX_FINDINGS_PER_FILE:
                        findings_truncated = True
                        break
                    added = _add_report_finding(
                        findings,
                        finding_keys,
                        keyword_counts,
                        category="binary_string",
                        keyword=group,
                        matched_term=matched_term,
                        path=relative,
                        evidence=string,
                        confidence="medium",
                        offset=offset,
                    )
                    if added:
                        file_finding_count += 1
                    else:
                        findings_truncated = True
                        break
                if file_finding_count >= REPORT_MAX_FINDINGS_PER_FILE or len(findings) >= REPORT_MAX_FINDINGS:
                    break

        if file_finding_count:
            files_with_matches.add(relative)
        if progress_callback is not None:
            progress_callback(relative, index, len(files))

    report: dict[str, object] = {
        "report_version": 1,
        "report_file": REPORT_FILENAME,
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "source_file": Path(source).name if source else None,
        "archive_kind": archive_kind,
        "output_directory": str(root),
        "scope": "Heuristik nama file dan string yang terlihat di hasil ekstraksi.",
        "keywords": {group: list(aliases) for group, aliases in REPORT_KEYWORDS.items()},
        "summary": {
            "files_found": len(files),
            "files_scanned": files_scanned,
            "files_with_matches": len(files_with_matches),
            "bytes_scanned": bytes_scanned,
            "matches_by_keyword": keyword_counts,
            "findings": len(findings),
        },
        "limits": {
            "max_file_bytes": REPORT_MAX_FILE_BYTES,
            "max_total_bytes": REPORT_MAX_TOTAL_BYTES,
            "max_findings": REPORT_MAX_FINDINGS,
            "max_findings_per_file": REPORT_MAX_FINDINGS_PER_FILE,
            "files_skipped_as_too_large": skipped_large,
            "files_skipped_after_total_limit": skipped_total_limit,
            "findings_truncated": findings_truncated,
        },
        "findings": findings,
        "read_errors": read_errors,
        "limitations": [
            "Coin/diamond yang tersimpan di server, database, atau hanya muncul saat runtime tidak dapat dipastikan dari APK.",
            "Hasil ini adalah kandidat lokasi referensi, bukan bukti nilai mata uang atau cara mengubahnya.",
        ],
    }
    return report


def write_asset_report(
    output_directory: Path | str,
    *,
    source: Optional[Path | str] = None,
    archive_kind: Optional[str] = None,
    progress_callback: Optional[ReportProgressCallback] = None,
    cancel_event: Optional[threading.Event] = None,
) -> Path:
    """Write :data:`REPORT_FILENAME` into an extraction directory."""

    root = Path(output_directory).expanduser().resolve()
    report = build_asset_report(
        root,
        source=source,
        archive_kind=archive_kind,
        progress_callback=progress_callback,
        cancel_event=cancel_event,
    )
    report_path = root / REPORT_FILENAME
    temporary = root / f".{REPORT_FILENAME}.tmp"
    temporary.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    temporary.replace(report_path)
    return report_path


def _format_bytes(value: int) -> str:
    units = ("B", "KB", "MB", "GB", "TB")
    amount = float(max(0, value))
    for unit in units:
        if amount < 1024 or unit == units[-1]:
            if unit == "B":
                return f"{int(amount)} {unit}"
            return f"{amount:.1f} {unit}"
        amount /= 1024
    return f"{value} B"


def _default_destination(source: Path) -> Path:
    return source.parent / f"{source.stem}_dumped"


def _run_cli(args: argparse.Namespace) -> int:
    source = Path(args.input).expanduser().resolve()
    destination = (
        Path(args.output).expanduser().resolve()
        if args.output
        else _default_destination(source).resolve()
    )

    if destination.exists() and any(destination.iterdir()) and not args.overwrite:
        print(
            f"Folder output sudah berisi file: {destination}\n"
            "Gunakan --overwrite jika memang ingin menambahkan/mengganti isinya.",
            file=sys.stderr,
        )
        return 2

    def show_progress(progress: Progress) -> None:
        if progress.bytes_total:
            percent = progress.fraction * 100
            print(f"\r{percent:6.2f}%  {progress.message}", end="", flush=True)
        else:
            print(f"\r{progress.message}", end="", flush=True)

    try:
        stats = extract_archive(
            source,
            destination,
            extract_nested=not args.no_nested,
            overwrite=args.overwrite,
            progress_callback=show_progress,
        )
    except ExtractionCancelled:
        print("\nDibatalkan.", file=sys.stderr)
        return 130
    except (ArchiveError, OSError) as exc:
        print(f"Gagal: {exc}", file=sys.stderr)
        return 1

    report_path: Optional[Path] = None
    if args.report:
        def show_report_progress(path: str, index: int, total: int) -> None:
            print(f"\rAnalisis {index}/{total}: {path}", end="", flush=True)

        try:
            report_path = write_asset_report(
                destination,
                source=source,
                archive_kind=stats.archive_kind,
                progress_callback=show_report_progress,
            )
        except (ExtractionCancelled, OSError) as exc:
            print(f"\nGagal membuat laporan: {exc}", file=sys.stderr)
            return 1

    print(
        "\nSelesai. "
        f"{stats.files} file, {stats.directories} folder, "
        f"{_format_bytes(stats.bytes_written)} diekstrak ke:\n{destination}"
    )
    if stats.nested_archives:
        print(f"APK di dalam container: {len(stats.nested_archives)}")
    if stats.skipped_unsafe:
        print(f"Path tidak aman yang dilewati: {stats.skipped_unsafe}")
    if report_path is not None:
        print(f"Laporan JSON: {report_path}")
    return 0


def make_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="APK-Dumper",
        description="Bongkar isi APK/XAPK/APKS/APKM sebagai arsip ZIP.",
    )
    parser.add_argument("input", help="File .apk, .xapk, .apks, .apkm, atau .zip")
    parser.add_argument("-o", "--output", help="Folder output (default: <nama>_dumped)")
    parser.add_argument(
        "--no-nested",
        action="store_true",
        help="Jangan bongkar APK yang ada di dalam XAPK/APKS/APKM",
    )
    parser.add_argument(
        "--overwrite",
        action="store_true",
        help="Izinkan menulis ke folder output yang sudah berisi file",
    )
    parser.add_argument(
        "--report",
        action="store_true",
        help="Buat coin-diamond-report.json dari hasil ekstraksi",
    )
    return parser


def _launch_gui() -> None:
    import tkinter as tk
    from tkinter import filedialog, messagebox, ttk
    from tkinter.scrolledtext import ScrolledText

    class DumperApp(tk.Tk):
        def __init__(self) -> None:
            super().__init__()
            self.title(APP_NAME)
            self.geometry("780x620")
            self.minsize(700, 520)
            self.configure(bg="#f4f6fb")

            self.input_var = tk.StringVar()
            self.output_var = tk.StringVar()
            self.nested_var = tk.BooleanVar(value=True)
            self.overwrite_var = tk.BooleanVar(value=False)
            self.report_var = tk.BooleanVar(value=True)
            self.status_var = tk.StringVar(value="Pilih file APK atau XAPK untuk mulai.")
            self.detail_var = tk.StringVar(value="Belum ada file yang dipilih")
            self.report_status_var = tk.StringVar(value="Laporan dibuat dari nama file dan string yang terlihat.")
            self.progress_var = tk.DoubleVar(value=0)
            self.cancel_event = threading.Event()
            self.worker: Optional[threading.Thread] = None
            self.last_output: Optional[Path] = None
            self.last_report: Optional[Path] = None
            self.analysis_menu: Optional[object] = None
            self._build_style(ttk)
            self._build_menu(tk)
            self._build_ui(tk, ttk, filedialog, messagebox, ScrolledText)

        def _build_menu(self, tk_module: object) -> None:
            menubar = tk_module.Menu(self)

            file_menu = tk_module.Menu(menubar, tearoff=False)
            file_menu.add_command(label="Pilih file…", command=self._pick_input)
            file_menu.add_command(label="Pilih folder output…", command=self._pick_output)
            file_menu.add_separator()
            file_menu.add_command(label="Keluar", command=self._close)
            menubar.add_cascade(label="File", menu=file_menu)

            analysis_menu = tk_module.Menu(menubar, tearoff=False)
            analysis_menu.add_command(
                label="Buat laporan coin/diamond JSON",
                command=self._start_report,
                accelerator="Ctrl+R",
                state="disabled",
            )
            analysis_menu.add_command(
                label="Buka folder hasil",
                command=self._open_output,
                state="disabled",
            )
            self.analysis_menu = analysis_menu
            menubar.add_cascade(label="Analisis", menu=analysis_menu)

            help_menu = tk_module.Menu(menubar, tearoff=False)
            help_menu.add_command(
                label="Tentang laporan",
                command=self._show_report_about,
            )
            menubar.add_cascade(label="Bantuan", menu=help_menu)
            self.configure(menu=menubar)
            self.bind_all("<Control-r>", lambda _event: self._start_report())

        @staticmethod
        def _build_style(ttk_module: object) -> None:
            style = ttk_module.Style()
            try:
                style.theme_use("vista")
            except tk.TclError:
                try:
                    style.theme_use("clam")
                except tk.TclError:
                    pass
            style.configure("Title.TLabel", font=("Segoe UI", 20, "bold"), foreground="#18243a")
            style.configure("Subtitle.TLabel", font=("Segoe UI", 10), foreground="#5c667a")
            style.configure("Card.TLabelframe", padding=12)
            style.configure("Card.TLabelframe.Label", font=("Segoe UI", 10, "bold"), foreground="#24334d")
            style.configure("Accent.TButton", font=("Segoe UI", 10, "bold"), padding=(16, 8))
            style.configure("Small.TLabel", font=("Segoe UI", 9), foreground="#5c667a")

        def _build_ui(self, tk_module: object, ttk_module: object, filedialog_module: object, messagebox_module: object, scrolled_text: object) -> None:
            self.filedialog = filedialog_module
            self.messagebox = messagebox_module
            self.tk_module = tk_module
            self.ttk_module = ttk_module

            outer = ttk_module.Frame(self, padding=(28, 24, 28, 20))
            outer.pack(fill="both", expand=True)
            outer.columnconfigure(0, weight=1)
            outer.rowconfigure(4, weight=1)

            header = ttk_module.Frame(outer)
            header.grid(row=0, column=0, sticky="ew", pady=(0, 18))
            ttk_module.Label(header, text="APK/XAPK Dumper", style="Title.TLabel").pack(anchor="w")
            ttk_module.Label(
                header,
                text="Ekstrak isi APK, XAPK, APKS, atau APKM tanpa instalasi tambahan.",
                style="Subtitle.TLabel",
            ).pack(anchor="w", pady=(4, 0))

            files = ttk_module.LabelFrame(outer, text="File dan folder", style="Card.TLabelframe")
            files.grid(row=1, column=0, sticky="ew", pady=(0, 12))
            files.columnconfigure(1, weight=1)
            ttk_module.Label(files, text="File input").grid(row=0, column=0, sticky="w", padx=(0, 10), pady=5)
            self.input_entry = ttk_module.Entry(files, textvariable=self.input_var)
            self.input_entry.grid(row=0, column=1, sticky="ew", pady=5)
            self.pick_input_button = ttk_module.Button(files, text="Pilih file…", command=self._pick_input)
            self.pick_input_button.grid(row=0, column=2, padx=(10, 0), pady=5)
            ttk_module.Label(files, text="Folder output").grid(row=1, column=0, sticky="w", padx=(0, 10), pady=5)
            self.output_entry = ttk_module.Entry(files, textvariable=self.output_var)
            self.output_entry.grid(row=1, column=1, sticky="ew", pady=5)
            self.pick_output_button = ttk_module.Button(files, text="Pilih folder…", command=self._pick_output)
            self.pick_output_button.grid(row=1, column=2, padx=(10, 0), pady=5)
            ttk_module.Label(files, textvariable=self.detail_var, style="Small.TLabel").grid(
                row=2, column=1, columnspan=2, sticky="w", pady=(4, 0)
            )

            options = ttk_module.LabelFrame(outer, text="Opsi", style="Card.TLabelframe")
            options.grid(row=2, column=0, sticky="ew", pady=(0, 12))
            ttk_module.Checkbutton(
                options,
                text="Bongkar APK yang ada di dalam XAPK/APKS/APKM",
                variable=self.nested_var,
            ).pack(anchor="w", pady=2)
            ttk_module.Checkbutton(
                options,
                text="Izinkan output yang sudah berisi file",
                variable=self.overwrite_var,
            ).pack(anchor="w", pady=2)

            analysis = ttk_module.LabelFrame(outer, text="Analisis & laporan", style="Card.TLabelframe")
            analysis.grid(row=3, column=0, sticky="ew", pady=(0, 12))
            analysis.columnconfigure(0, weight=1)
            ttk_module.Checkbutton(
                analysis,
                text="Buat laporan JSON lokasi referensi coin/diamond setelah ekstrak",
                variable=self.report_var,
            ).grid(row=0, column=0, sticky="w", pady=2)
            ttk_module.Label(
                analysis,
                textvariable=self.report_status_var,
                style="Small.TLabel",
            ).grid(row=1, column=0, sticky="w", pady=(3, 0))
            report_actions = ttk_module.Frame(analysis)
            report_actions.grid(row=0, column=1, rowspan=2, sticky="e", padx=(12, 0))
            self.report_button = ttk_module.Button(
                report_actions,
                text="Buat laporan JSON",
                command=self._start_report,
                state="disabled",
            )
            self.report_button.pack(side="left")
            self.open_report_button = ttk_module.Button(
                report_actions,
                text="Buka laporan",
                command=self._open_report,
                state="disabled",
            )
            self.open_report_button.pack(side="left", padx=(8, 0))

            activity = ttk_module.LabelFrame(outer, text="Aktivitas", style="Card.TLabelframe")
            activity.grid(row=4, column=0, sticky="nsew", pady=(0, 12))
            activity.columnconfigure(0, weight=1)
            activity.rowconfigure(1, weight=1)
            self.progress = ttk_module.Progressbar(activity, variable=self.progress_var, maximum=100)
            self.progress.grid(row=0, column=0, sticky="ew", pady=(0, 8))
            self.log = scrolled_text(activity, height=10, state="disabled", wrap="word", font=("Consolas", 9))
            self.log.grid(row=1, column=0, sticky="nsew")

            footer = ttk_module.Frame(outer)
            footer.grid(row=5, column=0, sticky="ew")
            footer.columnconfigure(0, weight=1)
            ttk_module.Label(footer, textvariable=self.status_var, style="Small.TLabel").grid(
                row=0, column=0, sticky="w"
            )
            self.open_button = ttk_module.Button(footer, text="Buka hasil", command=self._open_output, state="disabled")
            self.open_button.grid(row=0, column=1, padx=(8, 0))
            self.start_button = ttk_module.Button(footer, text="Mulai bongkar", style="Accent.TButton", command=self._start)
            self.start_button.grid(row=0, column=2, padx=(8, 0))

            self.input_var.trace_add("write", self._input_changed)
            self.protocol("WM_DELETE_WINDOW", self._close)

        def _append_log(self, text: str) -> None:
            self.log.configure(state="normal")
            self.log.insert("end", text.rstrip() + "\n")
            self.log.see("end")
            self.log.configure(state="disabled")

        def _pick_input(self) -> None:
            path = self.filedialog.askopenfilename(
                title="Pilih APK atau XAPK",
                filetypes=[
                    ("APK/XAPK/APKS/APKM", "*.apk *.xapk *.apks *.apkm"),
                    ("Semua file ZIP", "*.zip"),
                    ("Semua file", "*.*"),
                ],
            )
            if path:
                self.input_var.set(path)

        def _pick_output(self) -> None:
            initial = self.output_var.get() or None
            path = self.filedialog.askdirectory(title="Pilih folder output", initialdir=initial)
            if path:
                self.output_var.set(path)

        def _input_changed(self, *_args: object) -> None:
            raw = self.input_var.get().strip().strip('"')
            if not raw:
                self.detail_var.set("Belum ada file yang dipilih")
                return
            source = Path(raw)
            if source.is_file():
                try:
                    size = _format_bytes(source.stat().st_size)
                except OSError:
                    size = "ukuran tidak diketahui"
                self.detail_var.set(f"{detect_archive_kind(source)}  •  {size}")
                if not self.output_var.get().strip():
                    self.output_var.set(str(_default_destination(source)))
            else:
                self.detail_var.set("File tidak ditemukan")

        def _set_controls(self, enabled: bool) -> None:
            state = "normal" if enabled else "disabled"
            for widget in (
                self.pick_input_button,
                self.pick_output_button,
                self.input_entry,
                self.output_entry,
            ):
                widget.configure(state=state)
            self.start_button.configure(state="normal")

        def _set_analysis_available(self, enabled: bool) -> None:
            state = "normal" if enabled else "disabled"
            self.report_button.configure(state=state)
            if self.analysis_menu is not None:
                self.analysis_menu.entryconfig("Buat laporan coin/diamond JSON", state=state)
                self.analysis_menu.entryconfig("Buka folder hasil", state=state)

        def _start(self) -> None:
            if self.worker and self.worker.is_alive():
                self.cancel_event.set()
                self.status_var.set("Membatalkan…")
                self.start_button.configure(state="disabled")
                return

            source_text = self.input_var.get().strip().strip('"')
            output_text = self.output_var.get().strip().strip('"')
            if not source_text:
                self.messagebox.showwarning(APP_NAME, "Pilih file APK atau XAPK terlebih dahulu.")
                return
            source = Path(source_text).expanduser()
            if not source.is_file():
                self.messagebox.showerror(APP_NAME, f"File tidak ditemukan:\n{source}")
                return
            if not output_text:
                output_text = str(_default_destination(source))
                self.output_var.set(output_text)
            destination = Path(output_text).expanduser()
            run_overwrite = self.overwrite_var.get()
            if destination.exists() and any(destination.iterdir()) and not run_overwrite:
                proceed = self.messagebox.askyesno(
                    APP_NAME,
                    "Folder output sudah berisi file. Tetap lanjut?\n"
                    "File yang sama bisa ditimpa.",
                )
                if not proceed:
                    return
                run_overwrite = True

            run_nested = self.nested_var.get()
            run_report = self.report_var.get()
            self.cancel_event.clear()
            self.progress_var.set(0)
            self.last_report = None
            self.open_button.configure(state="disabled")
            self.open_report_button.configure(state="disabled")
            self._set_analysis_available(False)
            self.start_button.configure(text="Batal", state="normal")
            self._set_controls(False)
            self.status_var.set("Memulai…")
            self._append_log(f"Input: {source}")
            self._append_log(f"Output: {destination}")
            self.worker = threading.Thread(
                target=self._extract_worker,
                args=(source, destination, run_nested, run_overwrite, run_report),
                daemon=True,
            )
            self.worker.start()

        def _extract_worker(
            self,
            source: Path,
            destination: Path,
            extract_nested: bool,
            overwrite: bool,
            generate_report: bool,
        ) -> None:
            def on_progress(progress: Progress) -> None:
                self.after(0, self._progress_update, progress)

            try:
                stats = extract_archive(
                    source,
                    destination,
                    extract_nested=extract_nested,
                    overwrite=overwrite,
                    progress_callback=on_progress,
                    cancel_event=self.cancel_event,
                )
            except ExtractionCancelled:
                self.after(0, self._finished, None, "cancelled")
            except (ArchiveError, OSError, zipfile.BadZipFile) as exc:
                self.after(0, self._finished, exc, "error")
            else:
                report_path: Optional[Path] = None
                if generate_report:
                    self.after(0, self._report_started)

                    def on_report_progress(path: str, index: int, total: int) -> None:
                        self.after(0, self._report_progress_update, path, index, total)

                    try:
                        report_path = write_asset_report(
                            destination,
                            source=source,
                            archive_kind=stats.archive_kind,
                            progress_callback=on_report_progress,
                            cancel_event=self.cancel_event,
                        )
                    except ExtractionCancelled:
                        self.after(0, self._finished, None, "cancelled")
                        return
                    except OSError as exc:
                        self.after(0, self._finished, (stats, exc), "report_error")
                        return
                self.after(0, self._finished, (stats, report_path), "success")

        def _report_started(self) -> None:
            self.progress_var.set(0)
            self.status_var.set("Menganalisis referensi coin/diamond…")
            self.report_status_var.set("Sedang mencari nama file dan string yang terlihat…")

        def _report_progress_update(self, path: str, index: int, total: int) -> None:
            self.progress_var.set((index / total * 100) if total else 100)
            self.status_var.set(f"Analisis {index}/{total}: {path}")

        def _progress_update(self, progress: Progress) -> None:
            self.progress_var.set(progress.fraction * 100)
            self.status_var.set(progress.message)
            # Avoid filling the log with one line per 1 MB chunk.
            if progress.entry_index == progress.entry_count or progress.bytes_written == 0:
                self._append_log(progress.message)

        def _start_report(self) -> None:
            if self.worker and self.worker.is_alive():
                return
            if self.last_output is None or not self.last_output.is_dir():
                self.messagebox.showwarning(
                    APP_NAME,
                    "Ekstrak file terlebih dahulu agar folder hasil bisa dianalisis.",
                )
                return

            source_text = self.input_var.get().strip().strip('"')
            source = Path(source_text).expanduser() if source_text else None
            archive_kind = detect_archive_kind(source) if source and source.is_file() else None
            self.cancel_event.clear()
            self.progress_var.set(0)
            self.open_report_button.configure(state="disabled")
            self._set_analysis_available(False)
            self.start_button.configure(text="Batal", state="normal")
            self._set_controls(False)
            self._report_started()
            self.worker = threading.Thread(
                target=self._report_worker,
                args=(self.last_output, source, archive_kind),
                daemon=True,
            )
            self.worker.start()

        def _report_worker(
            self,
            output_directory: Path,
            source: Optional[Path],
            archive_kind: Optional[str],
        ) -> None:
            def on_progress(path: str, index: int, total: int) -> None:
                self.after(0, self._report_progress_update, path, index, total)

            try:
                report_path = write_asset_report(
                    output_directory,
                    source=source,
                    archive_kind=archive_kind,
                    progress_callback=on_progress,
                    cancel_event=self.cancel_event,
                )
            except ExtractionCancelled:
                self.after(0, self._finished, None, "cancelled")
            except OSError as exc:
                self.after(0, self._finished, exc, "error")
            else:
                self.after(0, self._finished, report_path, "report_success")

        def _show_report_about(self) -> None:
            self.messagebox.showinfo(
                "Tentang laporan",
                "Laporan JSON mencari kandidat referensi coin/diamond dari nama file "
                "dan string yang terlihat di hasil ekstraksi.\n\n"
                "Laporan tidak dapat memastikan saldo yang disimpan di server atau "
                "nilai yang hanya muncul saat aplikasi berjalan.",
            )

        def _finished(self, result: object, state: str) -> None:
            self._set_controls(True)
            self.start_button.configure(text="Mulai bongkar", state="normal")
            if state == "cancelled":
                self.progress_var.set(0)
                self.status_var.set("Dibatalkan.")
                self._set_analysis_available(self.last_output is not None)
                self._append_log("Proses dibatalkan oleh pengguna.")
                return
            if state == "error":
                self.status_var.set("Gagal.")
                self._set_analysis_available(self.last_output is not None)
                self._append_log(f"Gagal: {result}")
                self.messagebox.showerror(APP_NAME, str(result))
                return
            if state == "report_error":
                stats, error = result
                assert isinstance(stats, ExtractionStats)
                self.last_output = stats.destination
                self.progress_var.set(100)
                self._set_analysis_available(True)
                self.open_button.configure(state="normal")
                self.report_status_var.set("Ekstrak selesai, tetapi laporan JSON gagal dibuat.")
                self.status_var.set("Ekstrak selesai; laporan gagal.")
                self._append_log(f"Gagal membuat laporan JSON: {error}")
                self.messagebox.showwarning(APP_NAME, f"Ekstrak selesai, tetapi laporan gagal dibuat:\n{error}")
                return
            if state == "report_success":
                self.last_report = result
                self.progress_var.set(100)
                self._set_analysis_available(True)
                self.open_report_button.configure(state="normal")
                self.report_status_var.set(f"Laporan siap: {result}")
                self.status_var.set("Laporan JSON selesai.")
                self._append_log(f"Laporan JSON: {result}")
                self.messagebox.showinfo(APP_NAME, f"Laporan JSON sudah dibuat di:\n{result}")
                return

            stats, report_path = result
            assert isinstance(stats, ExtractionStats)
            self.last_output = stats.destination
            self.last_report = report_path
            self.progress_var.set(100)
            self._set_analysis_available(True)
            self.open_button.configure(state="normal")
            self.status_var.set(f"Selesai — {stats.files} file diekstrak.")
            self._append_log(
                f"Selesai: {stats.files} file, {_format_bytes(stats.bytes_written)} → {stats.destination}"
            )
            if stats.nested_archives:
                self._append_log(f"APK di dalam container dibongkar: {len(stats.nested_archives)}")
            if stats.skipped_unsafe:
                self._append_log(f"Path tidak aman dilewati: {stats.skipped_unsafe}")
            if report_path is not None:
                self.open_report_button.configure(state="normal")
                self.report_status_var.set(f"Laporan siap: {report_path}")
                self._append_log(f"Laporan JSON: {report_path}")
            else:
                self.report_status_var.set("Ekstrak selesai. Klik Buat laporan JSON untuk menganalisis.")
            self.messagebox.showinfo(APP_NAME, f"Selesai.\n\nHasil disimpan di:\n{stats.destination}")

        def _open_output(self) -> None:
            if self.last_output is None:
                return
            try:
                os.startfile(self.last_output)  # type: ignore[attr-defined]
            except AttributeError:
                # Useful when the module is smoke-tested on Linux/macOS.
                import subprocess

                subprocess.Popen(["xdg-open", str(self.last_output)])
            except OSError as exc:
                self.messagebox.showerror(APP_NAME, f"Tidak bisa membuka folder:\n{exc}")

        def _open_report(self) -> None:
            if self.last_report is None:
                return
            try:
                os.startfile(self.last_report)  # type: ignore[attr-defined]
            except AttributeError:
                import subprocess

                subprocess.Popen(["xdg-open", str(self.last_report)])
            except OSError as exc:
                self.messagebox.showerror(APP_NAME, f"Tidak bisa membuka laporan:\n{exc}")

        def _close(self) -> None:
            if self.worker and self.worker.is_alive():
                self.cancel_event.set()
                self.status_var.set("Membatalkan sebelum keluar…")
                self.after(100, self._close)
                return
            self.destroy()

    app = DumperApp()
    app.mainloop()


def main(argv: Optional[Iterable[str]] = None) -> int:
    arguments = list(sys.argv[1:] if argv is None else argv)
    if arguments:
        return _run_cli(make_parser().parse_args(arguments))
    _launch_gui()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
