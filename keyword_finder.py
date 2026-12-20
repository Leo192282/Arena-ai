#!/usr/bin/env python3
"""
Game Keyword & Resource Finder (Static Scanner)
Mencari referensi string/lokasi terkait keyword (coin, gems, gold, diamond, dll.)
di dalam file APK, XAPK, EXE, DLL, maupun folder hasil ekstrak.

Pure Python standard library — mendukung mode GUI (Tkinter) dan CLI.
"""

from __future__ import annotations

import argparse
import datetime
import json
import re
import sys
import zipfile
from pathlib import Path
from typing import Any


DEFAULT_KEYWORDS = [
    "coin",
    "coins",
    "gem",
    "gems",
    "gold",
    "diamond",
    "diamonds",
    "money",
    "cash",
    "currency",
    "balance",
    "credit",
    "token",
    "reward",
    "shop",
    "price",
    "crystal",
    "energy",
    "score",
    "level",
    "health",
    "wallet",
]

ARCHIVE_EXTS = {".apk", ".xapk", ".zip", ".jar"}
MAX_MATCHES_PER_FILE = 200
MAX_TOTAL_MATCHES = 5000


def build_pattern(keywords: list[str]) -> re.Pattern[bytes]:
    cleaned = [k.strip() for k in keywords if k.strip()]
    if not cleaned:
        cleaned = DEFAULT_KEYWORDS
    escaped = [re.escape(k.encode("utf-8", errors="ignore")) for k in cleaned]
    return re.compile(rb"(?i)(" + b"|".join(escaped) + rb")")


def extract_context(data: bytes, start: int, end: int, radius: int = 32) -> str:
    lo = max(0, start - radius)
    hi = min(len(data), end + radius)
    snippet = data[lo:hi]
    return "".join(chr(b) if 32 <= b < 127 else "." for b in snippet)


def scan_bytes(
    source_name: str,
    data: bytes,
    pattern: re.Pattern[bytes],
    max_matches: int = MAX_MATCHES_PER_FILE,
) -> list[dict[str, Any]]:
    hits: list[dict[str, Any]] = []
    for m in pattern.finditer(data):
        hits.append({
            "source": source_name,
            "keyword": m.group(1).decode("utf-8", errors="replace").lower(),
            "offset": f"0x{m.start():08x}",
            "context": extract_context(data, m.start(), m.end()),
        })
        if len(hits) >= max_matches:
            break
    return hits


def scan_target(target: Path, keywords: list[str], max_total: int = MAX_TOTAL_MATCHES) -> dict[str, Any]:
    pattern = build_pattern(keywords)
    all_hits: list[dict[str, Any]] = []
    files_scanned = 0

    def _scan_file(path: Path, display_prefix: str = "") -> None:
        nonlocal files_scanned
        if len(all_hits) >= max_total:
            return
        name = f"{display_prefix}{path.name}" if display_prefix else str(path)
        ext = path.suffix.lower()

        if ext in ARCHIVE_EXTS:
            try:
                with zipfile.ZipFile(path, "r") as zf:
                    for info in zf.infolist():
                        if info.is_dir() or len(all_hits) >= max_total:
                            continue
                        if info.file_size > 50 * 1024 * 1024:
                            continue
                        try:
                            entry_data = zf.read(info)
                        except Exception:
                            continue
                        files_scanned += 1
                        entry_name = f"{name}!/{info.filename}"
                        hits = scan_bytes(entry_name, entry_data, pattern)
                        all_hits.extend(hits[: max_total - len(all_hits)])
            except zipfile.BadZipFile:
                pass
            return

        if path.stat().st_size > 100 * 1024 * 1024:
            return
        try:
            data = path.read_bytes()
        except Exception:
            return
        files_scanned += 1
        hits = scan_bytes(name, data, pattern)
        all_hits.extend(hits[: max_total - len(all_hits)])

    if target.is_file():
        _scan_file(target)
    elif target.is_dir():
        for f in target.rglob("*"):
            if f.is_file():
                _scan_file(f)
                if len(all_hits) >= max_total:
                    break
    else:
        raise FileNotFoundError(f"Target tidak ditemukan: {target}")

    summary_by_keyword: dict[str, int] = {}
    for h in all_hits:
        kw = h["keyword"]
        summary_by_keyword[kw] = summary_by_keyword.get(kw, 0) + 1

    return {
        "target": str(target),
        "timestamp": datetime.datetime.now(datetime.timezone.utc).isoformat(),
        "keywords": [k.strip() for k in keywords if k.strip()],
        "files_scanned": files_scanned,
        "total_matches": len(all_hits),
        "summary_by_keyword": dict(sorted(summary_by_keyword.items(), key=lambda x: -x[1])),
        "matches": all_hits,
    }


def format_report_text(report: dict[str, Any], limit: int = 100) -> str:
    lines = [
        "=== Hasil Scan Keyword ===",
        f"Target        : {report['target']}",
        f"File di-scan  : {report['files_scanned']}",
        f"Total ketemu  : {report['total_matches']}",
        "",
        "Ringkasan per keyword:",
    ]
    for kw, count in report["summary_by_keyword"].items():
        lines.append(f"  - {kw:12s}: {count}")
    lines += ["", f"Detail lokasi (maks {limit} pertama):"]
    for h in report["matches"][:limit]:
        lines.append(f"[{h['keyword']}] {h['source']} @ {h['offset']} -> {h['context']}")
    if report["total_matches"] > limit:
        lines.append(f"... ({report['total_matches'] - limit} hasil lainnya tersimpan di laporan JSON)")
    return "\n".join(lines)


def save_report(report: dict[str, Any], out_dir: Path) -> tuple[Path, Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    json_path = out_dir / "keyword_report.json"
    txt_path = out_dir / "keyword_report.txt"
    json_path.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    txt_path.write_text(format_report_text(report, limit=report["total_matches"]), encoding="utf-8")
    return json_path, txt_path


def launch_gui() -> None:
    import tkinter as tk
    from tkinter import filedialog, messagebox, scrolledtext

    root = tk.Tk()
    root.title("Keyword Finder (Coin / Gems / dll.)")
    root.geometry("760x560")

    target_var = tk.StringVar()
    keywords_var = tk.StringVar(value=", ".join(DEFAULT_KEYWORDS))

    def browse_file() -> None:
        path = filedialog.askopenfilename(
            title="Pilih file APK / XAPK / EXE",
            filetypes=[("APK / XAPK / EXE / DLL", "*.apk *.xapk *.exe *.dll *.zip"), ("All files", "*.*")],
        )
        if path:
            target_var.set(path)

    def browse_dir() -> None:
        path = filedialog.askdirectory(title="Pilih folder untuk di-scan")
        if path:
            target_var.set(path)

    def do_scan() -> None:
        t = target_var.get().strip()
        if not t:
            messagebox.showwarning("Peringatan", "Pilih file atau folder terlebih dahulu.")
            return
        kws = [k.strip() for k in keywords_var.get().split(",") if k.strip()]
        try:
            report = scan_target(Path(t), kws)
            out_dir = Path(t).parent / (Path(t).stem + "_keywords")
            json_path, txt_path = save_report(report, out_dir)
            log_box.delete("1.0", tk.END)
            log_box.insert(tk.END, format_report_text(report, limit=150))
            log_box.insert(tk.END, f"\n\nLaporan tersimpan di:\n- {json_path}\n- {txt_path}")
            messagebox.showinfo("Selesai", f"Ditemukan {report['total_matches']} hasil!\nDisimpan di:\n{out_dir}")
        except Exception as exc:
            messagebox.showerror("Error", str(exc))

    frame = tk.Frame(root, padx=12, pady=12)
    frame.pack(fill=tk.BOTH, expand=True)

    tk.Label(frame, text="File / Folder Target:").grid(row=0, column=0, sticky="w")
    tk.Entry(frame, textvariable=target_var, width=58).grid(row=1, column=0, padx=(0, 6), pady=4, sticky="ew")
    btn_frame = tk.Frame(frame)
    btn_frame.grid(row=1, column=1, pady=4)
    tk.Button(btn_frame, text="File...", command=browse_file).pack(side=tk.LEFT, padx=(0, 4))
    tk.Button(btn_frame, text="Folder...", command=browse_dir).pack(side=tk.LEFT)

    tk.Label(frame, text="Keyword (pisahkan dengan koma):").grid(row=2, column=0, sticky="w", pady=(8, 0))
    tk.Entry(frame, textvariable=keywords_var).grid(row=3, column=0, columnspan=2, pady=4, sticky="ew")

    tk.Button(frame, text="Cari Sekarang", command=do_scan, bg="#16a34a", fg="white", pady=6).grid(
        row=4, column=0, columnspan=2, sticky="ew", pady=(10, 10)
    )

    log_box = scrolledtext.ScrolledText(frame, height=18, font=("Consolas", 9))
    log_box.grid(row=5, column=0, columnspan=2, sticky="nsew")

    frame.columnconfigure(0, weight=1)
    frame.rowconfigure(5, weight=1)
    root.mainloop()


def main() -> int:
    parser = argparse.ArgumentParser(description="Static Keyword Finder (coin, gems, gold, dll.)")
    parser.add_argument("target", nargs="?", help="Path ke file (.apk/.xapk/.exe/.dll) atau folder")
    parser.add_argument("-k", "--keywords", help="Daftar keyword dipisahkan koma")
    parser.add_argument("-o", "--output", help="Folder output untuk laporan JSON/TXT")
    parser.add_argument("--gui", action="store_true", help="Jalankan dalam mode GUI")
    args = parser.parse_args()

    if args.gui or not args.target:
        launch_gui()
        return 0

    kws = [k.strip() for k in args.keywords.split(",")] if args.keywords else DEFAULT_KEYWORDS
    target = Path(args.target)
    report = scan_target(target, kws)
    out_dir = Path(args.output) if args.output else target.parent / (target.stem + "_keywords")
    json_path, txt_path = save_report(report, out_dir)
    print(format_report_text(report, limit=50))
    print(f"\nLaporan:\n- {json_path}\n- {txt_path}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
