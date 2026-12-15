# ColoView · 3D und WebXR Koloskopie

Interaktive, selbst gehostete 3D- und WebXR-Visualisierung des menschlichen Dickdarms für Desktop-Browser, Smartphones und Meta Quest. ColoView lädt im laufenden Betrieb **keinerlei Daten von externen Servern oder CDNs.** Sämtliche Bibliotheken, Texturen, Rechenkerne und optionale Sprachdateien liegen lokal im Projektverzeichnis.

## Funktionsumfang

* **Vier Untersuchungsmodi:**

  * **Geführte Tour:** Automatische Kamerafahrt zu 9 anatomischen und pathologischen Referenzstationen vom Rektum bis ins terminale Ileum mit einleitender Übersichtstafel, sanfter Blickausrichtung, Alltags-Größenvergleichen und optionalen Audiokommentaren.
  * **Freie Bewegung:** Manuelle Navigation per Mausrad, Tastatur (`W`/`S` oder Pfeiltasten), VR-Controller oder Klick auf die anatomische Darmkarte.
  * **Polypenjagd:** Zufällig platzierte Polypen erkennen und per Mausklick, Leertaste oder Quest-Controller-Trigger markieren – inklusive Foto-Auswertung und Zuordnung auf der Darmkarte.
  * **Zufällige Pathologien:** Freie Untersuchung mit zufällig generierter blander Sigmadivertikulose, einzelnen Polypen, Polypenrasen sowie Rektum- oder subtotal stenosierendem Kolonkarzinom und automatisch erzeugtem Befundbericht.
* **Desktop-, Smartphone- und WebXR-Unterstützung:**

  * Responsive 2D-Oberfläche mit einklappbarer Befundtafel auf Smartphones.
  * Meta-Quest-Modus (WebXR) mit stationär im Raum verankerten Tafeln, Boden-Steuerungsleiste vor den Füßen, stufenlosem Geschwindigkeits-Slider (15 %–150 %) und ein-/ausschaltbaren Infotafeln.
* **Hybrider Rechenkern (C++20 / WebAssembly + JavaScript-Fallback):** Prozedurale Geometrie- und Pathologie-Generierung wahlweise über den kompilierten C++20-WebAssembly-Kern (`wasm/colon\_core.wasm`) oder den integrierten JavaScript-Kompatibilitätskern.

## Projektstruktur

```text
coloview/
├── index.html                        # Hauptseite, UI-Layout, Styling und Importmap
├── README.md                         # Projektdokumentation
├── LICENSE                           # PolyForm Noncommercial License 1.0.0
├── .gitignore                        # Git-Ausschlüsse (node\_modules, dist, temporäre Dateien)
├── .htaccess                         # MIME-Typen für .wasm und .js auf Apache-Servern
├── package.json                      # Lokale Entwicklungs- und Build-Abhängigkeiten (Vite, Three.js)
├── vite.config.js                    # Vite-Konfiguration (relative Basispfade)
├── build.bat                         # Windows-Build-Skript für C++20 -> WebAssembly (Emscripten)
├── build\_wasm.sh                     # Linux/macOS-Build-Skript für C++20 -> WebAssembly
├── setup\_vendor.bat                  # Windows-Skript zum lokalen Ablegen von Three.js r172
├── setup\_vendor.sh                   # Linux/macOS-Skript zum lokalen Ablegen von Three.js r172
├── fetch\_textures.bat                # Windows-Starter zum Aufbereiten der GastroVision-Texturen
├── cpp/
│   └── colon\_core.cpp                # C++20-Rechenkern (Spline, Darmwand, Pathologien, Ankerpunkte)
├── src/
│   ├── main.js                       # Three.js-Szene, WebXR-Steuerung, Kameraführung und UI-Logik
│   ├── wasmBridge.js                 # WebAssembly-Loader und vollständiger JavaScript-Fallback-Kern
│   ├── mucosaMaterial.js             # Prozedurale \& foto-basierte Schleimhaut- und Pathologie-Shader
│   ├── colonMinimap.js               # Interaktive anatomische Übersichtskarte (nach H. Gray, 1918)
│   └── audioGuide.js                 # Optionaler Audio-Player für Stationskommentare
├── tools/
│   └── fetch\_gastrovision\_textures.py # Python-Hilfsskript für GastroVision-Texturen (CC BY 4.0)
├── vendor/
│   └── three/                        # Lokale Three.js-Bibliothek (three.module.js, three.core.js, VRButton.js)
├── wasm/                             # Kompilierter WebAssembly-Kern (colon\_core.js, colon\_core.wasm)
├── textures/                         # Optionale lokale Schleimhaut- und Befundtexturen
└── audio/                            # Optionale lokale MP3-Sprachkommentare
```

## Einrichtung und Inbetriebnahme

1. **Lokale Three.js-Dateien bereitstellen:**
Führe einmalig `setup\_vendor.bat` (Windows) bzw. `./setup\_vendor.sh` (Linux/macOS) aus, damit `three.module.js`, `three.core.js` und `VRButton.js` unter `vendor/three/` liegen.
2. **WebAssembly-Rechenkern kompilieren (optional, empfohlen):**
Mit installiertem [Emscripten SDK](https://emscripten.org/) `build.bat` bzw. `./build\_wasm.sh` ausführen, um `wasm/colon\_core.js` und `wasm/colon\_core.wasm` aus `cpp/colon\_core.cpp` zu erzeugen. Ohne kompilierte `.wasm`-Dateien nutzt ColoView automatisch den JavaScript-Kern.
3. **Optionale Endoskopie-Texturen aufbereiten:**
Mit Python 3.9+ und `Pillow` (`pip install pillow`) `fetch\_textures.bat` bzw. `python tools/fetch\_gastrovision\_textures.py` ausführen, um lokal anonymisierte Texturen aus dem Open-Access-Datensatz *GastroVision* (CC BY 4.0) unter `textures/` abzulegen.
4. **Optionale Sprachkommentare hinterlegen:**
Im Ordner `audio/` können bei Bedarf eigene MP3-Dateien abgelegt werden (`tour\_intro.mp3`, `station\_1\_rektumkarzinom.mp3`, `station\_1\_gesund.mp3`, `station\_2\_divertikel.mp3`, `station\_3\_hyperplastisch.mp3`, `station\_7\_polypenrasen.mp3`, `station\_4\_gestielt.mp3`, `station\_5\_karzinom.mp3`, `station\_8\_stenosekarzinom.mp3`, `station\_6\_ileum.mp3`).
5. **Starten / Hosting:**
Den gesamten Ordner auf einen beliebigen Webserver (HTTPS empfohlen, für Meta Quest WebXR erforderlich) hochladen oder lokal per `npm install \&\& npm run dev` starten.

## Datenquellen und Danksagung

* **Endoskopie-Texturen und Referenzfotos (optional):** Open-Access-Datensatz *GastroVision* (Jha, D. et al., Bærum Hospital Norwegen und Karolinska University Hospital Schweden; Repository: `osf.io/84e7f`, Lizenz: **CC BY 4.0**).
* **Anatomische Übersichtskarte:** Adaptiert nach einer gemeinfreien Zeichnung aus *Henry Gray: Anatomy of the Human Body (1918, Plate 1085, Public Domain)*.

## Lizenz

Dieses Projekt steht unter der **PolyForm Noncommercial License 1.0.0** ([polyformproject.org/licenses/noncommercial/1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0/)).
Die Software darf für nicht-kommerzielle Zwecke (z. B. Forschung, Lehre und Schulungszwecke) frei verwendet, kopiert und angepasst werden. Der kommerzielle Einsatz ist untersagt.

