@echo off
setlocal
py -3 -m venv .venv
if errorlevel 1 exit /b 1
call .venv\Scripts\activate.bat
python -m pip install -r requirements-build.txt
if errorlevel 1 exit /b 1
python -m PyInstaller --noconfirm --clean --onefile --windowed --name APKGameExplorer app.py
if errorlevel 1 exit /b 1
echo Hasil: dist\APKGameExplorer.exe
