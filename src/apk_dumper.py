"""APK/XAPK archive dumper.

This application intentionally treats APK/XAPK files as archives. It extracts
files only; it does not install, patch, sign, decompile, or bypass protections.
The same module provides a small Indonesian GUI and a command-line interface.
"""

from __future__ import annotations

import argparse
import os
import re
import stat
import sys
import threading
import zipfile
from dataclasses import dataclass, field
from pathlib import Path, PurePosixPath
from typing import Callable, Iterable, Optional


APP_NAME = "APK/XAPK Dumper"
CHUNK_SIZE = 1024 * 1024
SUPPORTED_EXTENSIONS = {".apk", ".xapk", ".apks", ".apkm", ".zip"}
WINDOWS_DRIVE = re.compile(r"^[A-Za-z]:$")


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

    print(
        "\nSelesai. "
        f"{stats.files} file, {stats.directories} folder, "
        f"{_format_bytes(stats.bytes_written)} diekstrak ke:\n{destination}"
    )
    if stats.nested_archives:
        print(f"APK di dalam container: {len(stats.nested_archives)}")
    if stats.skipped_unsafe:
        print(f"Path tidak aman yang dilewati: {stats.skipped_unsafe}")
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
            self.status_var = tk.StringVar(value="Pilih file APK atau XAPK untuk mulai.")
            self.detail_var = tk.StringVar(value="Belum ada file yang dipilih")
            self.progress_var = tk.DoubleVar(value=0)
            self.cancel_event = threading.Event()
            self.worker: Optional[threading.Thread] = None
            self.last_output: Optional[Path] = None
            self._build_style(ttk)
            self._build_ui(tk, ttk, filedialog, messagebox, ScrolledText)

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
            outer.rowconfigure(3, weight=1)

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

            activity = ttk_module.LabelFrame(outer, text="Aktivitas", style="Card.TLabelframe")
            activity.grid(row=3, column=0, sticky="nsew", pady=(0, 12))
            activity.columnconfigure(0, weight=1)
            activity.rowconfigure(1, weight=1)
            self.progress = ttk_module.Progressbar(activity, variable=self.progress_var, maximum=100)
            self.progress.grid(row=0, column=0, sticky="ew", pady=(0, 8))
            self.log = scrolled_text(activity, height=10, state="disabled", wrap="word", font=("Consolas", 9))
            self.log.grid(row=1, column=0, sticky="nsew")

            footer = ttk_module.Frame(outer)
            footer.grid(row=4, column=0, sticky="ew")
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
            self.cancel_event.clear()
            self.progress_var.set(0)
            self.open_button.configure(state="disabled")
            self.start_button.configure(text="Batal", state="normal")
            self._set_controls(False)
            self.status_var.set("Memulai…")
            self._append_log(f"Input: {source}")
            self._append_log(f"Output: {destination}")
            self.worker = threading.Thread(
                target=self._extract_worker,
                args=(source, destination, run_nested, run_overwrite),
                daemon=True,
            )
            self.worker.start()

        def _extract_worker(
            self,
            source: Path,
            destination: Path,
            extract_nested: bool,
            overwrite: bool,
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
                self.after(0, self._finished, stats, "success")

        def _progress_update(self, progress: Progress) -> None:
            self.progress_var.set(progress.fraction * 100)
            self.status_var.set(progress.message)
            # Avoid filling the log with one line per 1 MB chunk.
            if progress.entry_index == progress.entry_count or progress.bytes_written == 0:
                self._append_log(progress.message)

        def _finished(self, result: object, state: str) -> None:
            self._set_controls(True)
            self.start_button.configure(text="Mulai bongkar", state="normal")
            if state == "cancelled":
                self.progress_var.set(0)
                self.status_var.set("Dibatalkan.")
                self._append_log("Proses dibatalkan oleh pengguna.")
                return
            if state == "error":
                self.status_var.set("Gagal.")
                self._append_log(f"Gagal: {result}")
                self.messagebox.showerror(APP_NAME, str(result))
                return

            stats = result
            assert isinstance(stats, ExtractionStats)
            self.last_output = stats.destination
            self.progress_var.set(100)
            self.status_var.set(f"Selesai — {stats.files} file diekstrak.")
            self._append_log(
                f"Selesai: {stats.files} file, {_format_bytes(stats.bytes_written)} → {stats.destination}"
            )
            if stats.nested_archives:
                self._append_log(f"APK di dalam container dibongkar: {len(stats.nested_archives)}")
            if stats.skipped_unsafe:
                self._append_log(f"Path tidak aman dilewati: {stats.skipped_unsafe}")
            self.open_button.configure(state="normal")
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
