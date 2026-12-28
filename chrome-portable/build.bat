@echo off
REM Build Chrome.exe on Windows. Tries, in order: zig cc, MinGW gcc, MSVC cl.
setlocal
cd /d "%~dp0src"
if not exist ..\dist mkdir ..\dist
set OUT=..\dist\Chrome.exe

where zig >nul 2>&1 && (
  zig cc -target x86_64-windows-gnu -O2 -s -Wl,--subsystem,windows -o "%OUT%" launcher.c app.rc -lshell32
  goto :done
)
where x86_64-w64-mingw32-gcc >nul 2>&1 && (
  x86_64-w64-mingw32-gcc -mwindows -O2 -s -o "%OUT%" launcher.c app.rc -lshell32
  goto :done
)
where gcc >nul 2>&1 && (
  gcc -mwindows -O2 -s -o "%OUT%" launcher.c app.rc -lshell32
  goto :done
)
where cl >nul 2>&1 && (
  rc /fo app.res app.rc
  cl /O2 /Fe"%OUT%" launcher.c app.res /link /SUBSYSTEM:WINDOWS shell32.lib
  goto :done
)
echo Compiler tidak ditemukan. Install Zig ^(https://ziglang.org^) atau MinGW-w64.
exit /b 1

:done
echo OK -^> %OUT%
endlocal
