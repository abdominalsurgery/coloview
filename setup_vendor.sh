#!/usr/bin/env bash
set -e
mkdir -p vendor/three/jsm/webxr

echo "Lade Three.js r172 einmalig lokal nach vendor/three/ ..."
curl -fL "https://cdn.jsdelivr.net/npm/three@0.172.0/build/three.module.js" -o "vendor/three/three.module.js"
curl -fL "https://cdn.jsdelivr.net/npm/three@0.172.0/build/three.core.js" -o "vendor/three/three.core.js"
curl -fL "https://cdn.jsdelivr.net/npm/three@0.172.0/examples/jsm/webxr/VRButton.js" -o "vendor/three/jsm/webxr/VRButton.js"

echo "Fertig! Alle Three.js-Dateien liegen jetzt lokal unter vendor/three/."
