"""Inspect Android ELF libraries without executing them."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path
import struct
import threading
import queue
import tempfile
import zipfile

CHUNK = 1024 * 1024
MAX_MATCHES = 1000
MAX_STRING = 512
KEYWORDS = ('aim', 'ball', 'billiard', 'cue', 'shot', 'pool', 'physics', 'trajectory')
MACHINES = {3: 'x86', 40: 'ARM', 62: 'x86-64', 183: 'AArch64'}


def scan(path: Path, progress=lambda text: None) -> dict:
    size = path.stat().st_size
    digest = hashlib.sha256()
    matches = []
    run = bytearray()
    run_start = 0
    truncated_run = False
    overflow = False
    offset = 0
    with path.open('rb') as f:
        header = f.read(20)
        is_elf = header[:4] == b'\x7fELF'
        elf_class = header[4] if len(header) > 4 else None
        encoding = header[5] if len(header) > 5 else None
        header_valid = is_elf and len(header) >= 20 and elf_class in (1, 2) and encoding in (1, 2)
        machine = struct.unpack(('<' if encoding == 1 else '>') + 'H', header[18:20])[0] if header_valid else None
        f.seek(0)

        def finish():
            nonlocal truncated_run, overflow
            if len(run) >= 4:
                text = run.decode('ascii')
                if any(word in text.lower() for word in KEYWORDS):
                    if len(matches) < MAX_MATCHES:
                        matches.append({'file_offset_hex': hex(run_start), 'teks': text,
                                        'string_dipotong': truncated_run})
                    else:
                        overflow = True
            run.clear()
            truncated_run = False

        while True:
            data = f.read(CHUNK)
            if not data:
                break
            digest.update(data)
            for i, byte in enumerate(data):
                if 32 <= byte <= 126:
                    if not run and not truncated_run:
                        run_start = offset + i
                    if len(run) < MAX_STRING:
                        run.append(byte)
                    else:
                        truncated_run = True
                else:
                    finish()
            offset += len(data)
            progress(f'Memeriksa {offset:,} / {size:,} byte...')
        finish()
    if offset != size:
        raise ValueError('Ukuran file berubah saat dibaca; coba lagi.')
    return {
        'nama_file': path.name,
        'ukuran_byte': size,
        'sha256': digest.hexdigest(),
        'header_awal_hex': header.hex(),
        'format': 'ELF (header awal saja)' if header_valid else ('ELF (header tidak lengkap atau tidak dikenal)' if is_elf else 'tidak dikenal (bukan header ELF)'),
        'kelas': ('32-bit' if elf_class == 1 else '64-bit') if header_valid else None,
        'byte_order': ('little-endian' if encoding == 1 else 'big-endian') if header_valid else None,
        'arsitektur': MACHINES.get(machine, f'tidak dikenal (e_machine={machine})') if header_valid else None,
        'kata_kunci': list(KEYWORDS),
        'batas_hasil': MAX_MATCHES,
        'hasil_dipotong': overflow,
        'string_menurut_file_offset': matches,
        'catatan': 'Offset adalah posisi byte dalam file, bukan RVA atau alamat runtime. String cocok tidak membuktikan fungsinya. Header tidak dikenal tidak membuktikan enkripsi atau penyebab lain.',
    }


MAX_LIBRARY_BYTES = 1024 ** 3
MAX_APK_ENTRIES = 100_000


def list_libraries(apk: Path) -> list[str]:
    with zipfile.ZipFile(apk) as archive:
        entries = archive.infolist()
        if len(entries) > MAX_APK_ENTRIES:
            raise ValueError('Terlalu banyak entri dalam APK.')
        names = [entry.filename for entry in entries if not entry.is_dir() and entry.filename.lower().endswith('.so')]
        if len(names) != len(set(names)):
            raise ValueError('APK berisi nama pustaka duplikat.')
        return names


def scan_apk_library(apk: Path, library: str, progress=lambda text: None) -> dict:
    with zipfile.ZipFile(apk) as archive:
        matches = [entry for entry in archive.infolist() if entry.filename == library and not entry.is_dir()]
        if len(matches) != 1 or not library.lower().endswith('.so'):
            raise ValueError('Pustaka tidak ditemukan atau namanya duplikat di APK.')
        entry = matches[0]
        if entry.file_size > MAX_LIBRARY_BYTES:
            raise ValueError('Pustaka melebihi batas 1 GiB.')
        if entry.flag_bits & 1:
            raise ValueError('Pustaka dalam APK dienkripsi dan tidak dapat dibaca.')
        # Never use the archive name as a filesystem path.
        with tempfile.TemporaryDirectory(prefix='pemeriksa_game_') as temp:
            path = Path(temp) / 'library.so'
            total = 0
            with archive.open(entry) as source, path.open('wb') as output:
                while True:
                    data = source.read(CHUNK)
                    if not data:
                        break
                    total += len(data)
                    if total > entry.file_size or total > MAX_LIBRARY_BYTES:
                        raise ValueError('Ukuran pustaka tidak sesuai.')
                    output.write(data)
                    progress(f'Membaca pustaka dari APK: {total:,} / {entry.file_size:,} byte...')
            if total != entry.file_size:
                raise ValueError('Pustaka tidak terbaca seluruhnya.')
            report = scan(path, progress)
            report['nama_file'] = library.rsplit('/', 1)[-1]
            report['sumber_apk'] = apk.name
            report['path_di_apk'] = library
            return report


def main():
    import tkinter as tk
    from tkinter import filedialog, messagebox, ttk

    root = tk.Tk()
    root.title('Pemeriksa File Game')
    root.geometry('740x350')
    root.minsize(560, 320)
    outer = ttk.Frame(root, padding=18)
    outer.pack(fill='both', expand=True)
    ttk.Label(outer, text='Pemeriksa File Game (APK / .so)', font=('Segoe UI', 16, 'bold')).pack(anchor='w')
    ttk.Label(outer, text='File diperiksa secara lokal dan tidak dijalankan.').pack(anchor='w', pady=(4, 14))
    row = ttk.Frame(outer)
    row.pack(fill='x')
    selected = tk.StringVar()
    library = tk.StringVar()
    status = tk.StringVar(value='Pilih APK atau file .so untuk mulai.')
    ttk.Entry(row, textvariable=selected, state='readonly').pack(side='left', fill='x', expand=True)
    ttk.Label(outer, text='Pustaka .so di dalam APK:').pack(anchor='w', pady=(12, 2))
    libraries = ttk.Combobox(outer, textvariable=library, state='disabled')
    libraries.pack(fill='x')

    def choose():
        filename = filedialog.askopenfilename(filetypes=[('APK dan pustaka Android', '*.apk *.so'), ('Semua file', '*.*')])
        if not filename:
            return
        selected.set(filename)
        library.set('')
        libraries['values'] = ()
        libraries.config(state='disabled')
        if Path(filename).suffix.lower() == '.apk':
            try:
                names = list_libraries(Path(filename))
                if not names:
                    status.set('APK tidak berisi file .so.')
                    return
                libraries['values'] = names
                libraries.config(state='readonly')
                preferred = next((name for name in names if name.lower().startswith('lib/arm64-v8a/libgame') and name.lower().endswith('.so')), names[0])
                library.set(preferred)
                status.set(f'Ditemukan {len(names)} file .so. Periksa pilihan sebelum melanjutkan.')
            except (OSError, ValueError, zipfile.BadZipFile) as exc:
                status.set('Gagal membaca APK: ' + str(exc))
                messagebox.showerror('Gagal membaca APK', str(exc))
        else:
            status.set('File .so dipilih.')

    ttk.Button(row, text='Pilih APK / .so', command=choose).pack(side='left', padx=(8, 0))
    events = queue.Queue()

    def start():
        if not selected.get().strip():
            messagebox.showerror('File belum dipilih', 'Pilih APK atau file .so terlebih dahulu.')
            return
        path = Path(selected.get())
        library_name = library.get()
        if path.suffix.lower() == '.apk' and not library_name:
            messagebox.showerror('Pustaka belum dipilih', 'Pilih file .so di dalam APK.')
            return
        destination = filedialog.asksaveasfilename(title='Simpan laporan', defaultextension='.json',
                       initialfile='laporan_native.json', filetypes=[('JSON', '*.json')])
        if not destination:
            return
        if path.resolve() == Path(destination).resolve():
            messagebox.showerror('Lokasi tidak valid', 'Jangan timpa file yang sedang diperiksa.')
            return
        button.config(state='disabled')
        def worker():
            try:
                progress = lambda msg: events.put(('status', msg))
                result = scan_apk_library(path, library_name, progress) if path.suffix.lower() == '.apk' else scan(path, progress)
                Path(destination).write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding='utf-8')
                events.put(('done', destination))
            except Exception as exc:
                events.put(('error', str(exc)))
        threading.Thread(target=worker, daemon=True).start()

    def poll():
        try:
            while True:
                kind, text = events.get_nowait()
                if kind == 'status':
                    status.set(text)
                elif kind == 'done':
                    button.config(state='normal')
                    status.set('Selesai: ' + text)
                    messagebox.showinfo('Selesai', 'Kirim file laporan ini:\n' + text)
                else:
                    button.config(state='normal')
                    status.set('Gagal: ' + text)
                    messagebox.showerror('Gagal', text)
        except queue.Empty:
            pass
        root.after(150, poll)

    button = ttk.Button(outer, text='Periksa dan simpan laporan', command=start)
    button.pack(anchor='w', pady=(18, 0))
    ttk.Label(outer, textvariable=status, wraplength=650).pack(anchor='w', pady=(12, 0))
    root.after(150, poll)
    root.mainloop()


if __name__ == '__main__':
    main()
