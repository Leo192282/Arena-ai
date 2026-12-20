#!/usr/bin/env python3
"""
APK & EXE Dumper (Static Analyzer & Unpacker)
Pure Python standard library — dapat dijalankan langsung atau di-build menjadi .exe via PyInstaller.

Fitur:
- APK: Ekstrak isi ZIP dengan aman (anti zip-slip), daftar file, ringkasan DEX/SO/Manifest/META-INF, dump string dari classes*.dex.
- EXE (PE32/PE32+): Parse DOS/COFF/Optional header, tabel section + entropi, dump raw section ke folder, dump string ASCII/UTF-16.
- Output laporan lengkap dalam format JSON (report.json) dan teks.
- Mendukung mode CLI dan mode GUI (Tkinter).
"""

from __future__ import annotations

import argparse
import datetime
import json
import math
import os
import re
import struct
import sys
import zipfile
from collections import Counter
from pathlib import Path
from typing import Any


# ---------------------------------------------------------------------------
# Utilitas umum
# ---------------------------------------------------------------------------

MACHINE_TYPES = {
    0x014C: "x86 (IMAGE_FILE_MACHINE_I386)",
    0x8664: "x64 (IMAGE_FILE_MACHINE_AMD64)",
    0x01C0: "ARM",
    0xAA64: "ARM64",
    0x01C4: "ARM Thumb-2",
}

SUBSYSTEMS = {
    1: "Native",
    2: "Windows GUI",
    3: "Windows CUI (Console)",
    5: "OS/2 CUI",
    7: "POSIX CUI",
    9: "Windows CE GUI",
    10: "EFI Application",
    14: "Xbox",
}


def shannon_entropy(data: bytes) -> float:
    if not data:
        return 0.0
    counts = Counter(data)
    length = len(data)
    return round(-sum((c / length) * math.log2(c / length) for c in counts.values()), 4)


def extract_strings(data: bytes, min_len: int = 5, max_strings: int = 5000) -> list[str]:
    ascii_re = re.compile(rb"[\x20-\x7e]{%d,}" % min_len)
    results: list[str] = []
    for m in ascii_re.finditer(data):
        results.append(m.group(0).decode("ascii", errors="ignore"))
        if len(results) >= max_strings:
            break
    if len(results) < max_strings:
        utf16_re = re.compile(rb"(?:[\x20-\x7e]\x00){%d,}" % min_len)
        for m in utf16_re.finditer(data):
            results.append(m.group(0).decode("utf-16le", errors="ignore"))
            if len(results) >= max_strings:
                break
    return results


def safe_extract_zip(zf: zipfile.ZipFile, dest_dir: Path) -> list[str]:
    """Ekstrak ZIP sambil mencegah path traversal (Zip Slip)."""
    extracted: list[str] = []
    dest_resolved = dest_dir.resolve()
    for info in zf.infolist():
        target_path = (dest_dir / info.filename).resolve()
        if not str(target_path).startswith(str(dest_resolved) + os.sep) and target_path != dest_resolved:
            continue
        if info.is_dir():
            target_path.mkdir(parents=True, exist_ok=True)
            continue
        target_path.parent.mkdir(parents=True, exist_ok=True)
        with zf.open(info, "r") as src, open(target_path, "wb") as dst:
            while True:
                chunk = src.read(65536)
                if not chunk:
                    break
                dst.write(chunk)
        extracted.append(info.filename)
    return extracted


# ---------------------------------------------------------------------------
# APK Dumper
# ---------------------------------------------------------------------------

def dump_apk(apk_path: Path, output_dir: Path, extract_files: bool = True, dump_strings: bool = True) -> dict[str, Any]:
    output_dir.mkdir(parents=True, exist_ok=True)
    report: dict[str, Any] = {
        "type": "APK",
        "file": str(apk_path),
        "size_bytes": apk_path.stat().st_size,
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "total_entries": 0,
        "has_manifest": False,
        "dex_files": [],
        "native_libs": [],
        "signatures": [],
        "entries_preview": [],
    }

    with zipfile.ZipFile(apk_path, "r") as zf:
        infos = zf.infolist()
        report["total_entries"] = len(infos)
        for info in infos:
            name = info.filename
            if name == "AndroidManifest.xml":
                report["has_manifest"] = True
            elif name.endswith(".dex"):
                report["dex_files"].append({"name": name, "size": info.file_size, "crc": f"0x{info.CRC:08x}"})
            elif name.startswith("lib/") and name.endswith(".so"):
                report["native_libs"].append({"name": name, "size": info.file_size})
            elif name.startswith("META-INF/") and name.upper().endswith((".RSA", ".DSA", ".EC", ".SF", ".MF")):
                report["signatures"].append(name)

            if len(report["entries_preview"]) < 100:
                report["entries_preview"].append({
                    "name": name,
                    "size": info.file_size,
                    "compressed_size": info.compress_size,
                    "crc": f"0x{info.CRC:08x}",
                })

        if extract_files:
            extract_dir = output_dir / "extracted"
            extracted = safe_extract_zip(zf, extract_dir)
            report["extracted_count"] = len(extracted)
            report["extracted_dir"] = str(extract_dir)

        if dump_strings and report["dex_files"]:
            strings_out = output_dir / "dex_strings.txt"
            total_written = 0
            with open(strings_out, "w", encoding="utf-8", errors="replace") as sf:
                for dex in report["dex_files"]:
                    dex_data = zf.read(dex["name"])
                    strs = extract_strings(dex_data, min_len=5, max_strings=3000)
                    sf.write(f"=== {dex['name']} ({len(strs)} strings) ===\n")
                    for s in strs:
                        sf.write(s + "\n")
                    total_written += len(strs)
            report["dex_strings_file"] = str(strings_out)
            report["dex_strings_count"] = total_written

    report_path = output_dir / "report.json"
    report_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    return report


# ---------------------------------------------------------------------------
# XAPK Dumper
# ---------------------------------------------------------------------------

def dump_xapk(xapk_path: Path, output_dir: Path, extract_files: bool = True, dump_strings: bool = True) -> dict[str, Any]:
    output_dir.mkdir(parents=True, exist_ok=True)
    report: dict[str, Any] = {
        "type": "XAPK",
        "file": str(xapk_path),
        "size_bytes": xapk_path.stat().st_size,
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "total_entries": 0,
        "manifest": None,
        "apk_files": [],
        "obb_files": [],
        "has_icon": False,
        "entries_preview": [],
    }

    with zipfile.ZipFile(xapk_path, "r") as zf:
        infos = zf.infolist()
        report["total_entries"] = len(infos)
        for info in infos:
            name = info.filename
            low = name.lower()
            if low == "manifest.json":
                try:
                    report["manifest"] = json.loads(zf.read(info).decode("utf-8", errors="replace"))
                except Exception:
                    report["manifest"] = {"error": "Gagal parse manifest.json"}
            elif low.endswith(".apk"):
                report["apk_files"].append({"name": name, "size": info.file_size, "crc": f"0x{info.CRC:08x}"})
            elif low.endswith(".obb"):
                report["obb_files"].append({"name": name, "size": info.file_size})
            elif low.endswith("icon.png"):
                report["has_icon"] = True

            if len(report["entries_preview"]) < 100:
                report["entries_preview"].append({
                    "name": name,
                    "size": info.file_size,
                    "compressed_size": info.compress_size,
                    "crc": f"0x{info.CRC:08x}",
                })

        if extract_files:
            extract_dir = output_dir / "extracted"
            extracted = safe_extract_zip(zf, extract_dir)
            report["extracted_count"] = len(extracted)
            report["extracted_dir"] = str(extract_dir)

            # Otomatis dump isi tiap APK yang ada di dalam XAPK
            if dump_strings and report["apk_files"]:
                apks_report = []
                for apk_entry in report["apk_files"]:
                    apk_extracted_path = extract_dir / apk_entry["name"]
                    if apk_extracted_path.is_file():
                        sub_out = output_dir / "apks_dumped" / apk_extracted_path.stem
                        sub_report = dump_apk(apk_extracted_path, sub_out, extract_files=True, dump_strings=True)
                        apks_report.append({
                            "apk": apk_entry["name"],
                            "dex_files": len(sub_report["dex_files"]),
                            "native_libs": len(sub_report["native_libs"]),
                            "output_dir": str(sub_out),
                        })
                report["apks_dumped"] = apks_report

    report_path = output_dir / "report.json"
    report_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    return report


# ---------------------------------------------------------------------------
# EXE / PE Dumper
# ---------------------------------------------------------------------------

def dump_pe(exe_path: Path, output_dir: Path, dump_sections: bool = True, dump_strings: bool = True) -> dict[str, Any]:
    output_dir.mkdir(parents=True, exist_ok=True)
    data = exe_path.read_bytes()
    file_size = len(data)

    if file_size < 0x40 or data[:2] != b"MZ":
        raise ValueError("File bukan PE/EXE yang valid (signature MZ tidak ditemukan).")

    e_lfanew = struct.unpack_from("<I", data, 0x3C)[0]
    if e_lfanew + 24 > file_size or data[e_lfanew : e_lfanew + 4] != b"PE\x00\x00":
        raise ValueError("Header PE (PE\\x00\\x00) tidak valid atau korup.")

    coff_offset = e_lfanew + 4
    machine, num_sections, timestamp, _, _, opt_hdr_size, characteristics = struct.unpack_from(
        "<HHIIIHH", data, coff_offset
    )

    opt_offset = coff_offset + 20
    opt_magic = struct.unpack_from("<H", data, opt_offset)[0] if opt_hdr_size >= 2 else 0
    is_pe64 = opt_magic == 0x20B

    entry_point = 0
    image_base = 0
    size_of_image = 0
    subsystem = 0
    if opt_hdr_size >= 68:
        entry_point = struct.unpack_from("<I", data, opt_offset + 16)[0]
        if is_pe64 and opt_hdr_size >= 72:
            image_base = struct.unpack_from("<Q", data, opt_offset + 24)[0]
            size_of_image = struct.unpack_from("<I", data, opt_offset + 56)[0]
            subsystem = struct.unpack_from("<H", data, opt_offset + 68)[0]
        else:
            image_base = struct.unpack_from("<I", data, opt_offset + 28)[0]
            size_of_image = struct.unpack_from("<I", data, opt_offset + 56)[0]
            subsystem = struct.unpack_from("<H", data, opt_offset + 68)[0]

    sec_table_offset = opt_offset + opt_hdr_size
    sections: list[dict[str, Any]] = []
    sections_dir = output_dir / "sections"
    if dump_sections:
        sections_dir.mkdir(parents=True, exist_ok=True)

    for i in range(num_sections):
        off = sec_table_offset + i * 40
        if off + 40 > file_size:
            break
        raw_name, v_size, v_addr, raw_size, raw_ptr, _, _, _, _, sec_chars = struct.unpack_from(
            "<8sIIIIIIHHI", data, off
        )
        name = raw_name.split(b"\x00", 1)[0].decode("ascii", errors="replace") or f"section_{i}"
        safe_name = re.sub(r"[^a-zA-Z0-9._-]", "_", name)
        sec_bytes = data[raw_ptr : raw_ptr + raw_size] if raw_ptr + raw_size <= file_size else b""
        ent = shannon_entropy(sec_bytes)

        sec_info: dict[str, Any] = {
            "name": name,
            "virtual_size": v_size,
            "virtual_address": f"0x{v_addr:08x}",
            "raw_size": raw_size,
            "raw_pointer": f"0x{raw_ptr:08x}",
            "characteristics": f"0x{sec_chars:08x}",
            "entropy": ent,
        }

        if dump_sections and sec_bytes:
            out_file = sections_dir / f"{i:02d}_{safe_name}.bin"
            out_file.write_bytes(sec_bytes)
            sec_info["dumped_file"] = str(out_file)

        sections.append(sec_info)

    compile_time = datetime.datetime.fromtimestamp(timestamp, tz=datetime.timezone.utc).isoformat()
    report: dict[str, Any] = {
        "type": "PE64 (EXE/DLL)" if is_pe64 else "PE32 (EXE/DLL)",
        "file": str(exe_path),
        "size_bytes": file_size,
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "machine": MACHINE_TYPES.get(machine, f"0x{machine:04x}"),
        "compile_time_utc": compile_time,
        "characteristics": f"0x{characteristics:04x}",
        "entry_point_rva": f"0x{entry_point:08x}",
        "image_base": f"0x{image_base:016x}" if is_pe64 else f"0x{image_base:08x}",
        "size_of_image": size_of_image,
        "subsystem": SUBSYSTEMS.get(subsystem, f"0x{subsystem:04x}"),
        "sections_count": len(sections),
        "sections": sections,
    }

    if dump_strings:
        strings_out = output_dir / "strings.txt"
        strs = extract_strings(data, min_len=5, max_strings=10000)
        strings_out.write_text("\n".join(strs), encoding="utf-8", errors="replace")
        report["strings_file"] = str(strings_out)
        report["strings_count"] = len(strs)

    report_path = output_dir / "report.json"
    report_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    return report


# ---------------------------------------------------------------------------
# Dispatcher
# ---------------------------------------------------------------------------

def run_dump(input_path: Path, output_dir: Path, no_extract: bool = False, no_strings: bool = False) -> dict[str, Any]:
    if not input_path.is_file():
        raise FileNotFoundError(f"File tidak ditemukan: {input_path}")

    ext = input_path.suffix.lower()
    if ext == ".xapk":
        return dump_xapk(input_path, output_dir, extract_files=not no_extract, dump_strings=not no_strings)
    if ext == ".apk":
        return dump_apk(input_path, output_dir, extract_files=not no_extract, dump_strings=not no_strings)
    if ext in (".exe", ".dll", ".sys"):
        return dump_pe(input_path, output_dir, dump_sections=not no_extract, dump_strings=not no_strings)

    # Deteksi berdasarkan magic bytes jika ekstensi tidak biasa
    with open(input_path, "rb") as f:
        magic = f.read(4)
    if magic.startswith(b"PK\x03\x04"):
        return dump_apk(input_path, output_dir, extract_files=not no_extract, dump_strings=not no_strings)
    if magic.startswith(b"MZ"):
        return dump_pe(input_path, output_dir, dump_sections=not no_extract, dump_strings=not no_strings)

    raise ValueError(f"Format file tidak didukung: {input_path.name} (dukung: .apk, .xapk, .exe, .dll)")


def format_summary(report: dict[str, Any]) -> str:
    lines = [
        f"=== Hasil Dump: {report['type']} ===",
        f"File       : {report['file']}",
        f"Ukuran     : {report['size_bytes']:,} bytes",
    ]
    if report["type"] == "XAPK":
        manifest = report.get("manifest") or {}
        if isinstance(manifest, dict) and manifest.get("package_name"):
            lines.append(f"Package    : {manifest.get('package_name')} (v{manifest.get('version_name', '?')})")
        lines += [
            f"Total Entry: {report['total_entries']}",
            f"APK Files  : {len(report['apk_files'])}",
            f"OBB Files  : {len(report['obb_files'])}",
            f"Icon       : {'Ada' if report['has_icon'] else 'Tidak ada'}",
        ]
        if "extracted_dir" in report:
            lines.append(f"Extracted  : {report['extracted_count']} file -> {report['extracted_dir']}")
        if report.get("apks_dumped"):
            lines.append("Sub-APK    :")
            for item in report["apks_dumped"]:
                lines.append(f"  - {item['apk']} (dex={item['dex_files']}, so={item['native_libs']})")
    elif report["type"] == "APK":
        lines += [
            f"Total Entry: {report['total_entries']}",
            f"Manifest   : {'Ada' if report['has_manifest'] else 'Tidak ada'}",
            f"DEX Files  : {len(report['dex_files'])}",
            f"Native .so : {len(report['native_libs'])}",
            f"Signatures : {len(report['signatures'])}",
        ]
        if "extracted_dir" in report:
            lines.append(f"Extracted  : {report['extracted_count']} file -> {report['extracted_dir']}")
        if "dex_strings_file" in report:
            lines.append(f"DEX Strings: {report['dex_strings_count']} -> {report['dex_strings_file']}")
    else:
        lines += [
            f"Machine    : {report['machine']}",
            f"Subsystem  : {report['subsystem']}",
            f"Entry Point: {report['entry_point_rva']}",
            f"Image Base : {report['image_base']}",
            f"Compile UTC: {report['compile_time_utc']}",
            f"Sections   : {report['sections_count']}",
        ]
        for s in report["sections"]:
            lines.append(f"  - {s['name']:10s} | raw={s['raw_size']:8d} | virt={s['virtual_size']:8d} | ent={s['entropy']:.2f}")
        if "strings_file" in report:
            lines.append(f"Strings    : {report['strings_count']} -> {report['strings_file']}")
    return "\n".join(lines)


# ---------------------------------------------------------------------------
# GUI (Tkinter)
# ---------------------------------------------------------------------------

def launch_gui() -> None:
    import tkinter as tk
    from tkinter import filedialog, messagebox, scrolledtext

    root = tk.Tk()
    root.title("APK, XAPK & EXE Dumper")
    root.geometry("720x520")

    file_var = tk.StringVar()
    out_var = tk.StringVar()

    def browse_file() -> None:
        path = filedialog.askopenfilename(
            title="Pilih file APK, XAPK, atau EXE",
            filetypes=[("APK / XAPK / EXE / DLL", "*.apk *.xapk *.exe *.dll *.sys"), ("All files", "*.*")],
        )
        if path:
            file_var.set(path)
            if not out_var.get():
                out_var.set(str(Path(path).with_suffix("")) + "_dumped")

    def browse_out() -> None:
        path = filedialog.askdirectory(title="Pilih folder output")
        if path:
            out_var.set(path)

    def do_dump() -> None:
        inp = file_var.get().strip()
        out = out_var.get().strip()
        if not inp:
            messagebox.showwarning("Peringatan", "Pilih file APK atau EXE terlebih dahulu.")
            return
        if not out:
            out = str(Path(inp).with_suffix("")) + "_dumped"
            out_var.set(out)
        try:
            report = run_dump(Path(inp), Path(out))
            log_box.delete("1.0", tk.END)
            log_box.insert(tk.END, format_summary(report))
            log_box.insert(tk.END, f"\n\nLaporan JSON tersimpan di:\n{Path(out) / 'report.json'}")
            messagebox.showinfo("Selesai", f"Berhasil di-dump ke:\n{out}")
        except Exception as exc:
            messagebox.showerror("Error", str(exc))

    frame = tk.Frame(root, padx=12, pady=12)
    frame.pack(fill=tk.BOTH, expand=True)

    tk.Label(frame, text="File Target (.apk / .exe / .dll):").grid(row=0, column=0, sticky="w")
    tk.Entry(frame, textvariable=file_var, width=60).grid(row=1, column=0, padx=(0, 6), pady=4, sticky="ew")
    tk.Button(frame, text="Pilih File...", command=browse_file).grid(row=1, column=1, pady=4)

    tk.Label(frame, text="Folder Output:").grid(row=2, column=0, sticky="w", pady=(8, 0))
    tk.Entry(frame, textvariable=out_var, width=60).grid(row=3, column=0, padx=(0, 6), pady=4, sticky="ew")
    tk.Button(frame, text="Pilih Folder...", command=browse_out).grid(row=3, column=1, pady=4)

    tk.Button(frame, text="Bongkar / Dump Sekarang", command=do_dump, bg="#2563eb", fg="white", pady=6).grid(
        row=4, column=0, columnspan=2, sticky="ew", pady=(12, 10)
    )

    log_box = scrolledtext.ScrolledText(frame, height=16, font=("Consolas", 9))
    log_box.grid(row=5, column=0, columnspan=2, sticky="nsew")

    frame.columnconfigure(0, weight=1)
    frame.rowconfigure(5, weight=1)
    root.mainloop()


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

def main() -> int:
    parser = argparse.ArgumentParser(description="APK & EXE Dumper (Static Analyzer & Unpacker)")
    parser.add_argument("input", nargs="?", help="Path ke file .apk, .exe, atau .dll")
    parser.add_argument("-o", "--output", help="Folder output hasil dump")
    parser.add_argument("--no-extract", action="store_true", help="Jangan ekstrak isi APK / raw section EXE")
    parser.add_argument("--no-strings", action="store_true", help="Jangan dump string")
    parser.add_argument("--gui", action="store_true", help="Jalankan dalam mode GUI")
    args = parser.parse_args()

    if args.gui or not args.input:
        launch_gui()
        return 0

    inp = Path(args.input)
    out = Path(args.output) if args.output else Path(str(inp.with_suffix("")) + "_dumped")
    report = run_dump(inp, out, no_extract=args.no_extract, no_strings=args.no_strings)
    print(format_summary(report))
    print(f"\nLaporan JSON: {out / 'report.json'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
