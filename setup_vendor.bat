@echo off
setlocal

cd /d "%~dp0"

if not exist "vendor\three\jsm\webxr" (
    mkdir "vendor\three\jsm\webxr"
)

echo Lade Three.js r172 einmalig lokal nach vendor\three\ ...

curl.exe -fL "https://cdn.jsdelivr.net/npm/three@0.172.0/build/three.module.js" -o "vendor\three\three.module.js"
if errorlevel 1 goto :err

curl.exe -fL "https://cdn.jsdelivr.net/npm/three@0.172.0/build/three.core.js" -o "vendor\three\three.core.js"
if errorlevel 1 goto :err

curl.exe -fL "https://cdn.jsdelivr.net/npm/three@0.172.0/examples/jsm/webxr/VRButton.js" -o "vendor\three\jsm\webxr\VRButton.js"
if errorlevel 1 goto :err

echo.
echo Fertig! Alle Three.js-Dateien liegen jetzt lokal unter vendor\three\.
exit /b 0

:err
echo.
echo [Fehler] Download fehlgeschlagen. Bitte Internetverbindung pruefen.
exit /b 1
