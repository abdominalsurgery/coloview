# ColoView · 3D & WebXR Colonoscopy Simulator (DE / EN)

[![DOI](https://zenodo.org/badge/github/1497815432.svg)](https://doi.org/10.5281/zenodo.25286892)

*Sprache / Language:* **Deutsch** · [**English**](#english-documentation)

## Deutsch

Interaktive, selbst gehostete 3D- und WebXR-Visualisierung des menschlichen Dickdarms für Desktop-Browser, Smartphones und Meta Quest. ColoView lädt im laufenden Betrieb **keinerlei Daten von externen Servern oder CDNs** – sämtliche Bibliotheken, Texturen, Rechenkerne und optionalen Sprachdateien liegen lokal im Projektverzeichnis.

### Funktionsumfang

* **Zweisprachige Oberfläche (`DE` / `EN`):** Automatische Erkennung der Browsersprache beim Start (Standard: Deutsch) sowie manueller `DE | EN`-Schalter oben rechts im Hauptmenü für alle Texte, Befundkarten, Darmkarten, Befundberichte und Audiokommentare.

* **Vier Untersuchungsmodi:**

  * **Geführte Tour:** Automatische Kamerafahrt zu 9 anatomischen und pathologischen Referenzstationen vom Rektum bis ins terminale Ileum mit einleitender Übersichtstafel, sanfter Blickausrichtung, Alltags-Größenvergleichen und optionalen Audiokommentaren.

  * **Freie Bewegung:** Manuelle Navigation per Mausrad, Tastatur (`W`/`S` oder Pfeiltasten), VR-Controller oder Klick auf die anatomische Darmkarte.

  * **Polypenjagd:** Zufällig platzierte Polypen erkennen und per Mausklick, Leertaste oder Quest-Controller-Trigger markieren – inklusive Foto-Auswertung und Zuordnung auf der Darmkarte.

  * **Zufällige Pathologien:** Freie Untersuchung mit zufällig generierter blander Sigmadivertikulose, einzelnen Polypen, Polypenrasen sowie Rektum- oder subtotal stenosierendem Kolonkarzinom und automatisch erzeugtem Befundbericht.

* **Desktop-, Smartphone- und WebXR-Unterstützung:**

  * Responsive 2D-Oberfläche mit einklappbarer Befundtafel auf Smartphones.

  * Meta-Quest-Modus (WebXR) mit stationär im Raum verankerten Infotafeln, Boden-Steuerungsleiste vor den Füßen, stufenlosem Geschwindigkeits-Slider (15 %–150 %) und ein-/ausschaltbaren Infotafeln.

* **Hybrider Rechenkern (C++20 / WebAssembly + JavaScript-Fallback):** Prozedurale Geometrie- und Pathologie-Generierung wahlweise über den kompilierten C++20-WebAssembly-Kern (`wasm/colon_core.wasm`) oder den integrierten JavaScript-Kompatibilitätskern.

### Projektstruktur

```
coloview/
├── index.html                        # Hauptseite, UI-Layout, Styling und Importmap
├── README.md                         # Zweisprachige Projektdokumentation (DE / EN)
├── LICENSE                           # PolyForm Noncommercial License 1.0.0
├── .gitignore                        # Git-Ausschlüsse (node_modules, dist, temporäre Dateien)
├── .htaccess                         # MIME-Typen für .wasm und .js auf Apache-Servern
├── package.json                      # Lokale Entwicklungs- und Build-Abhängigkeiten (Vite, Three.js)
├── vite.config.js                    # Vite-Konfiguration (relative Basispfade)
├── build.bat                         # Windows-Build-Skript für C++20 -> WebAssembly (Emscripten)
├── build_wasm.sh                     # Linux/macOS-Build-Skript für C++20 -> WebAssembly
├── setup_vendor.bat                  # Windows-Skript zum lokalen Ablegen von Three.js r172
├── setup_vendor.sh                   # Linux/macOS-Skript zum lokalen Ablegen von Three.js r172
├── fetch_textures.bat                # Windows-Starter zum Aufbereiten der GastroVision-Texturen
├── cpp/
│   └── colon_core.cpp                # C++20-Rechenkern (Spline, Darmwand, Pathologien, Ankerpunkte)
├── src/
│   ├── main.js                       # Three.js-Szene, WebXR-Steuerung, Kameraführung und UI-Logik
│   ├── i18n.js                       # Zweisprachiges Wörterbuch (DE / EN) & Browserspracherkennung
│   ├── wasmBridge.js                 # WebAssembly-Loader und vollständiger JavaScript-Fallback-Kern
│   ├── mucosaMaterial.js             # Prozedurale & foto-basierte Schleimhaut- und Pathologie-Shader
│   ├── colonMinimap.js               # Interaktive anatomische Übersichtskarte (nach H. Gray, 1918)
│   └── audioGuide.js                 # Optionaler Audio-Player für deutsche & englische MP3-Kommentare
├── tools/
│   └── fetch_gastrovision_textures.py # Python-Hilfsskript für GastroVision-Texturen (CC BY 4.0)
├── vendor/
│   └── three/                        # Lokale Three.js-Bibliothek (three.module.js, three.core.js, VRButton.js)
├── wasm/                             # Kompilierter WebAssembly-Kern (colon_core.js, colon_core.wasm)
├── textures/                         # Optionale lokale Schleimhaut- und Befundtexturen
└── audio/
    ├── *.mp3                         # Optionale deutsche MP3-Sprachkommentare
    └── en/*.mp3                      # Optionale englische MP3-Sprachkommentare

```

### Einrichtung und Inbetriebnahme

1. **Lokale Three.js-Dateien bereitstellen:**
   Führe einmalig `setup_vendor.bat` (Windows) bzw. `./setup_vendor.sh` (Linux/macOS) aus, damit `three.module.js`, `three.core.js` und `VRButton.js` unter `vendor/three/` liegen.

2. **WebAssembly-Rechenkern kompilieren (optional, empfohlen):**
   Mit installiertem [Emscripten SDK](https://emscripten.org/) `build.bat` bzw. `./build_wasm.sh` ausführen, um `wasm/colon_core.js` und `wasm/colon_core.wasm` aus `cpp/colon_core.cpp` zu erzeugen. Ohne kompilierte `.wasm`-Dateien nutzt ColoView automatisch den JavaScript-Kern.

3. **Optionale Endoskopie-Texturen aufbereiten:**
   Mit Python 3.9+ und `Pillow` (`pip install pillow`) `fetch_textures.bat` bzw. `python tools/fetch_gastrovision_textures.py` ausführen, um lokal anonymisierte Texturen aus dem Open-Access-Datensatz *GastroVision* (CC BY 4.0) unter `textures/` abzulegen.

4. **Optionale Sprachkommentare hinterlegen:**

   * **Deutsch (`audio/`):** `tour_intro.mp3`, `station_1_rektumkarzinom.mp3`, `station_1_gesund.mp3`, `station_2_divertikel.mp3`, `station_3_hyperplastisch.mp3`, `station_7_polypenrasen.mp3`, `station_4_gestielt.mp3`, `station_5_karzinom.mp3`, `station_8_stenosekarzinom.mp3`, `station_6_ileum.mp3`

   * **Englisch (`audio/en/`):** `tour_intro.mp3`, `station_1_rectal_carcinoma.mp3`, `station_1_normal_mucosa.mp3`, `station_2_diverticula.mp3`, `station_3_hyperplastic_polyp.mp3`, `station_7_polyp_carpet.mp3`, `station_4_pedunculated_polyp.mp3`, `station_5_colon_carcinoma.mp3`, `station_8_stenosing_carcinoma.mp3`, `station_6_terminal_ileum.mp3`

5. **Starten / Hosting:**
   Den gesamten Ordner auf einen beliebigen Webserver (HTTPS empfohlen, für Meta Quest WebXR erforderlich) hochladen oder lokal per `npm install && npm run dev` starten.

## English Documentation

Interactive, self-hosted 3D and WebXR visualization of the human colon for desktop browsers, smartphones, and Meta Quest. ColoView makes **zero external server or CDN requests** at runtime—all libraries, textures, compute engines, and optional audio files are hosted locally in the project directory.

### Key Features

* **Bilingual Interface (`DE` / `EN`):** Automatic browser language detection on startup (defaulting to German if unspecified) plus a `DE | EN` toggle in the top-right corner of the main menu covering all UI labels, info panels, anatomical maps, endoscopy reports, and audio guides.

* **Four Examination Modes:**

  * **Guided Tour:** Automated camera transit to 9 anatomical and pathological reference stations from the rectum to the terminal ileum, complete with an introductory overview panel, smooth target alignment, everyday size comparisons, and optional voiceover commentary.

  * **Free Navigation:** Manual exploration via mouse wheel, keyboard (`W`/`S` or arrow keys), VR controller thumbstick, or direct clicks on the anatomical colon map.

  * **Polyp Hunt:** Spot randomly placed polyps and mark them via mouse click, spacebar, or Quest controller trigger—complete with snapshot evaluation and localization on the colon map.

  * **Random Pathologies:** Free examination featuring randomly generated bland sigmoid diverticulosis, discrete polyps, polyp carpets, and rectal or subtotal stenosing colon carcinoma, accompanied by an auto-generated endoscopy report.

* **Desktop, Mobile, and WebXR Support:**

  * Responsive 2D layout with collapsible finding cards on smartphones.

  * Meta Quest (WebXR) cockpit with room-anchored info panels, a foot-level control bar, a continuous speed slider (15%–150%), and toggleable info panels.

* **Hybrid Compute Core (C++20 / WebAssembly + JavaScript Fallback):** Procedural bowel and lesion geometry generation powered either by the compiled C++20 WebAssembly core (`wasm/colon_core.wasm`) or the built-in JavaScript compatibility engine.

### Setup & Deployment

1. **Provide Local Three.js Files:**
   Run `setup_vendor.bat` (Windows) or `./setup_vendor.sh` (Linux/macOS) once to place `three.module.js`, `three.core.js`, and `VRButton.js` inside `vendor/three/`.

2. **Compile WebAssembly Core (Optional, Recommended):**
   With the [Emscripten SDK](https://emscripten.org/) installed, run `build.bat` or `./build_wasm.sh` to compile `cpp/colon_core.cpp` into `wasm/colon_core.js` and `wasm/colon_core.wasm`. If `.wasm` binaries are absent, ColoView automatically falls back to the JavaScript engine.

3. **Prepare Optional Endoscopy Textures:**
   With Python 3.9+ and `Pillow` (`pip install pillow`), run `fetch_textures.bat` or `python tools/fetch_gastrovision_textures.py` to generate locally anonymized textures from the open-access *GastroVision* dataset (CC BY 4.0) under `textures/`.

4. **Add Optional Audio Guides:**

   * **English (`audio/en/`):** `tour_intro.mp3`, `station_1_rectal_carcinoma.mp3`, `station_1_normal_mucosa.mp3`, `station_2_diverticula.mp3`, `station_3_hyperplastic_polyp.mp3`, `station_7_polyp_carpet.mp3`, `station_4_pedunculated_polyp.mp3`, `station_5_colon_carcinoma.mp3`, `station_8_stenosing_carcinoma.mp3`, `station_6_terminal_ileum.mp3`

   * **German (`audio/`):** `tour_intro.mp3`, `station_1_rektumkarzinom.mp3`, `station_1_gesund.mp3`, `station_2_divertikel.mp3`, `station_3_hyperplastisch.mp3`, `station_7_polypenrasen.mp3`, `station_4_gestielt.mp3`, `station_5_karzinom.mp3`, `station_8_stenosekarzinom.mp3`, `station_6_ileum.mp3`

5. **Run / Self-Host:**
   Upload the entire folder to any static web server (HTTPS required for Meta Quest WebXR) or start locally via `npm install && npm run dev`.

## Datenquellen & Danksagung / Data Sources & Credits

* **Endoscopy Textures & Reference Photos (Optional) / Endoskopie-Texturen und Referenzfotos:** Open-access *GastroVision* dataset (Jha, D. et al., Bærum Hospital Norway & Karolinska University Hospital Sweden; Repository: `osf.io/84e7f`, License: **CC BY 4.0**).

* **Anatomical Overview Map / Anatomische Übersichtskarte:** Adapted from a public-domain plate in *Henry Gray: Anatomy of the Human Body (1918, Plate 1085, Public Domain)*.

## Lizenz / License

This project is licensed under the **PolyForm Noncommercial License 1.0.0** ([polyformproject.org/licenses/noncommercial/1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0/)).

Die Software darf für nicht-kommerzielle Zwecke (z. B. Forschung, Lehre und Schulungszwecke) frei verwendet, kopiert und angepasst werden; der kommerzielle Einsatz ist untersagt. / May be freely used, copied, and modified for noncommercial purposes (such as research, teaching, and training); commercial use is strictly prohibited.