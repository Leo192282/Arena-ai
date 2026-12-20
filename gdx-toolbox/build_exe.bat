@echo off
REM ============================================================
REM  GDX-Toolbox v2.0 - build GDX-Toolbox.exe (Windows one-file)
REM  Jalankan dari folder gdx-toolbox (butuh Python 3.9+ di PATH)
REM ============================================================
setlocal
cd /d "%~dp0"

echo [1/3] Memastikan Python...
python --version >nul 2>&1
if errorlevel 1 (
    echo ERROR: Python tidak ditemukan. Install dari https://www.python.org/downloads/
    echo        Centang "Add python.exe to PATH" saat instalasi.
    exit /b 1
)

echo [2/3] Install PyInstaller...
python -m pip install --upgrade pyinstaller
if errorlevel 1 (
    echo ERROR: gagal install PyInstaller. Cek koneksi internet.
    exit /b 1
)

echo [3/3] Build executable...
python -m PyInstaller --onefile --name GDX-Toolbox --distpath dist --workpath build gdx.py
if errorlevel 1 (
    echo ERROR: build gagal. Lihat pesan error di atas.
    exit /b 1
)

echo.
echo ============================================================
echo  SELESAI: dist\GDX-Toolbox.exe
echo  Pakai:   GDX-Toolbox.exe unpack game.apk
echo           GDX-Toolbox.exe apply game.exe --profile game.cheats.json
echo ============================================================
endlocal
