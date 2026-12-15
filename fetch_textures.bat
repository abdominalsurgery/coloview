@echo off
setlocal
cd /d "%~dp0"

where python >nul 2>nul
if errorlevel 1 (
    echo [Fehler] Python wurde nicht gefunden. Bitte installiere Python 3.9+ und fuehre "pip install pillow" aus.
    exit /b 1
)

python tools\fetch_gastrovision_textures.py %*
