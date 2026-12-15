@echo off
setlocal

cd /d "%~dp0"

where em++ >nul 2>nul
if errorlevel 1 (
    if defined EMSDK (
        if exist "%EMSDK%\emsdk_env.bat" (
            call "%EMSDK%\emsdk_env.bat" >nul
        )
    )
)

where em++ >nul 2>nul
if errorlevel 1 (
    echo [Fehler] em++ wurde nicht gefunden.
    echo Bitte fuehre zuvor "emsdk_env.bat" aus oder starte build.bat im Emscripten Command Prompt.
    exit /b 1
)

if not exist "wasm" (
    mkdir "wasm"
)

echo Kompiliere cpp\colon_core.cpp nach wasm\colon_core.js ...

call em++ cpp/colon_core.cpp ^
  -O3 -std=c++20 ^
  -s WASM=1 ^
  -s MODULARIZE=1 ^
  -s EXPORT_ES6=1 ^
  -s ALLOW_MEMORY_GROWTH=1 ^
  -s "EXPORTED_FUNCTIONS=['_malloc','_free','_build_teaching_mode','_build_search_mode','_build_findings_mode','_get_wall_vertex_count','_get_wall_index_count','_get_wall_positions','_get_wall_normals','_get_wall_colors','_get_wall_uvs','_get_wall_indices','_get_lesion_vertex_count','_get_lesion_index_count','_get_lesion_positions','_get_lesion_normals','_get_lesion_colors','_get_lesion_uvs','_get_lesion_indices','_get_lesion_diverticula_index_end','_get_lesion_polyp_index_end','_get_lesion_carcinoma_index_end','_get_centerline_count','_get_centerline_frame','_get_anchor_count','_get_anchor_data']" ^
  -s "EXPORTED_RUNTIME_METHODS=['HEAPF32','HEAPU32']" ^
  -o wasm/colon_core.js

if errorlevel 1 (
    echo.
    echo [Fehler] Kompilierung fehlgeschlagen!
    exit /b 1
)

echo.
echo WASM-Rechenkern erfolgreich gebaut: wasm\colon_core.js
exit /b 0
