"""Inspect Android ELF libraries without executing them."""
from __future__ import annotations

import hashlib
import json
from pathlib import Path
import struct
import threading
import queue

CHUNK = 1024 * 1024
MAX_MATCHES = 1000
MAX_STRING = 512
KEYWORDS = ('aim', 'ball', 'billiard', 'cue', 'shot', 'pool', 'physics', 'trajectory')
MACHINES = {3: 'x86', 40: 'ARM', 62: 'x86-64', 183: 'AArch64'}


def scan(path: Path, progress=lambda text: None) -> dict:
    size = path.stat().st_size
    if size < 20:
        raise ValueError('File terlalu kecil untuk header ELF.')
    digest = hashlib.sha256()
    matches = []
    run = bytearray()
    run_start = 0
    truncated_run = False
    overflow = False
    offset = 0
    with path.open('rb') as f:
        header = f.read(20)
        if header[:4] != b'\x7fELF':
            raise ValueError('File bukan ELF yang valid (magic tidak cocok).')
        elf_class, encoding = header[4], header[5]
        if elf_class not in (1, 2) or encoding not in (1, 2):
            raise ValueError('Kelas atau byte order ELF tidak dikenal.')
        machine = struct.unpack(('<' if encoding == 1 else '>') + 'H', header[18:20])[0]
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
        'format': 'ELF',
        'kelas': '32-bit' if elf_class == 1 else '64-bit',
        'byte_order': 'little-endian' if encoding == 1 else 'big-endian',
        'arsitektur': MACHINES.get(machine, f'tidak dikenal (e_machine={machine})'),
        'kata_kunci': list(KEYWORDS),
        'batas_hasil': MAX_MATCHES,
        'hasil_dipotong': overflow,
        'string_menurut_file_offset': matches,
        'catatan': 'Offset adalah posisi byte dalam file, bukan RVA atau alamat runtime. String cocok tidak membuktikan fungsinya.',
    }


def main():
    import tkinter as tk
    from tkinter import filedialog, messagebox, ttk

    root = tk.Tk()
    root.title('Pemeriksa File Game')
    root.geometry('700x270')
    root.minsize(560, 260)
    outer = ttk.Frame(root, padding=18)
    outer.pack(fill='both', expand=True)
    ttk.Label(outer, text='Pemeriksa File Game (.so)', font=('Segoe UI', 16, 'bold')).pack(anchor='w')
    ttk.Label(outer, text='File diperiksa secara lokal dan tidak dijalankan.').pack(anchor='w', pady=(4, 14))
    row = ttk.Frame(outer)
    row.pack(fill='x')
    selected = tk.StringVar()
    ttk.Entry(row, textvariable=selected).pack(side='left', fill='x', expand=True)
    ttk.Button(row, text='Pilih file .so', command=lambda: selected.set(
        filedialog.askopenfilename(filetypes=[('Pustaka Android', '*.so'), ('Semua file', '*.*')]) or selected.get())).pack(side='left', padx=(8, 0))
    status = tk.StringVar(value='Pilih file .so untuk mulai.')
    events = queue.Queue()

    def start():
        if not selected.get().strip():
            messagebox.showerror('File belum dipilih', 'Pilih file .so terlebih dahulu.')
            return
        path = Path(selected.get())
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
                result = scan(path, lambda msg: events.put(('status', msg)))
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
