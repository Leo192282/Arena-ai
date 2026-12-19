"""APK extraction and optional static analysis helpers."""
from __future__ import annotations

import json
import os
from pathlib import Path, PurePosixPath
import stat
import subprocess
import zipfile

MAX_FILES = 100_000
MAX_TOTAL_BYTES = 4 * 1024**3
MAX_FILE_BYTES = 1024**3


def extract_apk(apk: Path, destination: Path) -> list[str]:
    """Extract an APK without allowing archive entries to escape its folder."""
    names: list[str] = []
    seen: set[str] = set()
    total = 0
    with zipfile.ZipFile(apk) as archive:
        entries = archive.infolist()
        if len(entries) > MAX_FILES:
            raise ValueError('Terlalu banyak file di dalam APK.')
        for entry in entries:
            name = entry.filename.replace('\\', '/')
            path = PurePosixPath(name)
            parts = path.parts
            if (not parts or path.is_absolute() or any(p in ('.', '..') or ':' in p for p in parts)
                    or any(p.endswith((' ', '.')) for p in parts)):
                raise ValueError(f'Path arsip tidak aman: {entry.filename}')
            if stat.S_ISLNK(entry.external_attr >> 16):
                raise ValueError(f'Symlink tidak diizinkan: {entry.filename}')
            key = '/'.join(parts).casefold()
            if key in seen:
                raise ValueError(f'Path duplikat dalam APK: {entry.filename}')
            seen.add(key)
            if entry.file_size > MAX_FILE_BYTES:
                raise ValueError(f'File terlalu besar: {entry.filename}')
            total += entry.file_size
            if total > MAX_TOTAL_BYTES:
                raise ValueError('Ukuran hasil ekstraksi melebihi batas 4 GiB.')
        destination.mkdir(parents=True, exist_ok=False)
        for entry in entries:
            parts = PurePosixPath(entry.filename.replace('\\', '/')).parts
            target = destination.joinpath(*parts)
            if entry.is_dir():
                target.mkdir(parents=True, exist_ok=True)
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            with archive.open(entry) as source, target.open('xb') as output:
                remaining = entry.file_size
                while remaining:
                    chunk = source.read(min(1024 * 1024, remaining))
                    if not chunk:
                        raise ValueError(f'File tidak lengkap: {entry.filename}')
                    output.write(chunk)
                    remaining -= len(chunk)
                if source.read(1):
                    raise ValueError(f'Ukuran file tidak cocok: {entry.filename}')
            names.append('/'.join(parts))
    return names


def describe_files(names: list[str]) -> dict:
    lower = [name.lower() for name in names]
    return {
        'jumlah_file': len(names),
        'dex': [n for n in names if n.lower().endswith('.dex')],
        'library_native': [n for n in names if n.lower().endswith('.so')],
        'indikasi_unity': any('libunity.so' in n or 'global-metadata.dat' in n for n in lower),
        'indikasi_unreal': any('libunreal.so' in n or 'libue4.so' in n for n in lower),
        'manifest_ada': 'androidmanifest.xml' in lower,
    }


def run_tool(command: list[str], log: Path) -> int:
    # No shell: APK paths and tool paths are passed as arguments, not commands.
    with log.open('w', encoding='utf-8') as output:
        result = subprocess.run(command, stdout=output, stderr=subprocess.STDOUT,
                                stdin=subprocess.DEVNULL, check=False,
                                creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    return result.returncode


def analyze(apk: Path, output_root: Path, jadx: Path | None = None,
            apktool: Path | None = None, java: str = 'java', progress=lambda text: None) -> Path:
    if not apk.is_file() or apk.suffix.lower() != '.apk':
        raise ValueError('Pilih file APK yang ada.')
    output_root.mkdir(parents=True, exist_ok=True)
    import tempfile
    folder = Path(tempfile.mkdtemp(prefix=apk.stem + '_', dir=output_root))
    raw = folder / 'original'
    progress('Mengekstrak APK...')
    names = extract_apk(apk, raw)
    report = describe_files(names)
    report['apk'] = str(apk.resolve())
    report['alat'] = {}
    if jadx:
        progress('Menjalankan JADX...')
        try:
            code = run_tool([str(jadx), '-d', str(folder / 'jadx'), str(apk)], folder / 'jadx.log')
            report['alat']['jadx'] = {'path': str(jadx), 'exit_code': code}
        except OSError as exc:
            report['alat']['jadx'] = {'path': str(jadx), 'error': str(exc)}
    else:
        report['alat']['jadx'] = 'Tidak dikonfigurasi; dekompilasi Java dilewati.'
    if apktool:
        progress('Menjalankan Apktool...')
        try:
            code = run_tool([java, '-jar', str(apktool), 'd', '-f', str(apk), '-o', str(folder / 'apktool')], folder / 'apktool.log')
            report['alat']['apktool'] = {'path': str(apktool), 'exit_code': code}
        except OSError as exc:
            report['alat']['apktool'] = {'path': str(apktool), 'error': str(exc)}
    else:
        report['alat']['apktool'] = 'Tidak dikonfigurasi; decoding resource dan smali dilewati.'
    (folder / 'laporan.json').write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding='utf-8')
    return folder
