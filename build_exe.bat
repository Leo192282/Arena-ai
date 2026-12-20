@echo off
setlocal
echo === Build APK ^& EXE Dumper menjadi dumper.exe ===
python --version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python tidak ditemukan. Install Python 3.x terlebih dahulu.
    pause
    exit /b 1
)

echo Menginstall PyInstaller...
python -m pip install --upgrade pyinstaller
if errorlevel 1 (
    echo [ERROR] Gagal menginstall PyInstaller.
    pause
    exit /b 1
)

echo Membungkus dumper.py menjadi dist\dumper.exe ...
python -m PyInstaller --onefile --windowed --name dumper dumper.py
if errorlevel 1 (
    echo [ERROR] Build gagal.
    pause
    exit /b 1
)

echo.
echo [SUKSES] File executable selesai dibuat di: dist\dumper.exe
pause
