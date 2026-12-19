"""Simple Windows desktop interface for inspecting APK files."""
import os
from pathlib import Path
import queue
import threading
import tkinter as tk
from tkinter import filedialog, messagebox, ttk

from analyzer import analyze


def main():
    root = tk.Tk()
    root.title('APK Game Explorer')
    root.geometry('760x410')
    root.minsize(620, 390)
    frame = ttk.Frame(root, padding=18)
    frame.pack(fill='both', expand=True)
    ttk.Label(frame, text='APK Game Explorer', font=('Segoe UI', 17, 'bold')).grid(row=0, column=0, columnspan=3, sticky='w')
    ttk.Label(frame, text='Ekstrak APK dan analisis kode dengan alat yang Anda pasang sendiri.').grid(row=1, column=0, columnspan=3, sticky='w', pady=(2, 16))
    apk = tk.StringVar()
    output = tk.StringVar(value=str(Path.home() / 'Documents' / 'APK Game Explorer'))
    jadx = tk.StringVar()
    apktool = tk.StringVar()
    java = tk.StringVar(value='java')

    def add_row(row, label, variable, chooser):
        ttk.Label(frame, text=label).grid(row=row, column=0, sticky='w', pady=5)
        ttk.Entry(frame, textvariable=variable).grid(row=row, column=1, sticky='ew', padx=8)
        ttk.Button(frame, text='Pilih...', command=lambda: variable.set(chooser() or variable.get())).grid(row=row, column=2)

    add_row(2, 'File APK', apk, lambda: filedialog.askopenfilename(filetypes=[('APK', '*.apk')]))
    add_row(3, 'Folder hasil', output, filedialog.askdirectory)
    add_row(4, 'JADX (opsional)', jadx, lambda: filedialog.askopenfilename(filetypes=[('Executable', '*.exe'), ('Semua file', '*.*')]))
    add_row(5, 'Apktool JAR (opsional)', apktool, lambda: filedialog.askopenfilename(filetypes=[('Java archive', '*.jar')]))
    ttk.Label(frame, text='Java untuk Apktool').grid(row=6, column=0, sticky='w', pady=5)
    ttk.Entry(frame, textvariable=java).grid(row=6, column=1, sticky='ew', padx=8)
    ttk.Label(frame, text='Isi lokasi jadx.exe, bukan jadx.bat. Apktool memerlukan Java.').grid(row=7, column=0, columnspan=3, sticky='w', pady=(8, 0))
    status = tk.StringVar(value='Siap.')
    ttk.Label(frame, textvariable=status, wraplength=700).grid(row=9, column=0, columnspan=3, sticky='w', pady=12)
    frame.columnconfigure(1, weight=1)
    events = queue.Queue()

    def run():
        if not apk.get().strip() or not output.get().strip():
            messagebox.showerror('Input tidak lengkap', 'Pilih file APK dan folder hasil.')
            return
        values = (Path(apk.get()), Path(output.get()), Path(jadx.get()) if jadx.get().strip() else None,
                  Path(apktool.get()) if apktool.get().strip() else None, java.get().strip() or 'java')
        button.config(state='disabled')
        def worker():
            try:
                result = analyze(*values, progress=lambda text: events.put(('status', text)))
                events.put(('done', str(result)))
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
                    status.set('Selesai: ' + text + ' — periksa laporan.json untuk status alat.')
                    messagebox.showinfo('Selesai', 'Hasil: ' + text + '\nPeriksa laporan.json dan log alat untuk kesalahan.')
                else:
                    button.config(state='normal')
                    status.set('Gagal: ' + text)
                    messagebox.showerror('Gagal', text)
        except queue.Empty:
            pass
        root.after(100, poll)

    button = ttk.Button(frame, text='Mulai analisis', command=run)
    button.grid(row=8, column=0, sticky='w', pady=(14, 0))
    root.after(100, poll)
    root.mainloop()


if __name__ == '__main__':
    main()
