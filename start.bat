@echo off
setlocal
cd /d "%~dp0"
if exist dsa-os.exe if /i not "%~1"=="build" goto run
where gcc >nul 2>nul
if errorlevel 1 (
 echo Install MinGW-w64 GCC and add its bin folder to PATH. See README.md.
 pause
 exit /b 1
)
gcc -std=c11 -O2 backend\*.c backend\vendor\cJSON.c -o dsa-os.exe -lws2_32
if errorlevel 1 (
 echo Compilation failed. Close any running DSA-OS before rebuilding.
 pause
 exit /b 1
)
:run
start "" /min powershell.exe -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Milliseconds 850; Start-Process 'http://127.0.0.1:8080/'"
dsa-os.exe
if errorlevel 1 pause
