@echo off
echo Stopping Portfolio AI Twin Backend and Portfolio 3D Frontend...
taskkill /FI "WINDOWTITLE eq Portfolio*" /T /F >nul 2>&1
if %errorlevel% equ 0 (
    echo Portfolio servers stopped.
) else (
    echo No running Portfolio server windows were found.
)
timeout /t 2 /nobreak >nul
