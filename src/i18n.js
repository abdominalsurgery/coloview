const STORAGE_KEY = 'coloview_lang';

export function detectBrowserLanguage() {
  try {
    const candidates = [];
    if (Array.isArray(navigator?.languages)) {
      candidates.push(...navigator.languages);
    }
    if (typeof navigator?.language === 'string' && navigator.language) {
      candidates.push(navigator.language);
    }
    for (const raw of candidates) {
      const code = String(raw || '').trim().toLowerCase();
      if (!code) continue;
      if (code.startsWith('en')) return 'en';
      if (code.startsWith('de')) return 'de';
    }
  } catch {
    // Fallback auf Deutsch
  }
  return 'de';
}

export function getInitialLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'de') {
      return saved;
    }
  } catch {
    // Ignorieren
  }
  return detectBrowserLanguage();
}

export function saveLanguagePreference(lang) {
  const normalized = lang === 'en' ? 'en' : 'de';
  try {
    localStorage.setItem(STORAGE_KEY, normalized);
  } catch {
    // Ignorieren
  }
  return normalized;
}

export const UI_STRINGS = {
  de: {
    pageTitle: 'ColoView · 3D und WebXR Koloskopie',
    brandBadge: '3D · WebXR',
    menuLead:
      'Interaktive 3D-Visualisierung des Dickdarms für Desktop-Browser und Meta Quest. Wähle einen Modus für die geführte Tour, freie Erkundung oder Polypenjagd.',
    infoBtn: 'ℹ️ Info',
    modeTourTitle: 'Geführte Tour',
    modeTourDesc:
      'Automatische Kamerafahrt zu allen 9 Befund-Stationen mit sanfter Ausrichtung, Audio-Guide und Alltags-Größenvergleichen.',
    modeTourHint: 'Zur Orientierung →',
    modeFreeTitle: 'Freie Bewegung',
    modeFreeDesc:
      'Steuere das Koloskop selbst per Scrollrad, Tastatur, Quest-Thumbstick oder direkt über die anatomische Darmkarte.',
    modeFreeHint: 'Alle Referenzbefunde frei ansteuern →',
    modeSearchTitle: 'Polypenjagd',
    modeSearchDesc:
      'Fahre durch den Darm und klicke (oder drücke am Quest-Controller), sobald du einen der zufällig platzierten Polypen entdeckst.',
    modeSearchHint: 'Mit Foto-Auswertung und Darmkarte →',
    modeFindingsTitle: 'Zufällige Pathologien',
    modeFindingsDesc:
      'Fahre frei durch den Darm mit zufälliger Sigmadivertikulose, Polypen, Polypenrasen sowie Rektum- oder stenosierendem Kolonkarzinom.',
    modeFindingsHint: 'Befundbericht mit Fotos →',
    texToggleTitle: 'Echte Schleimhauttexturierung / Befundfotos',
    texToggleDesc:
      'Schaltet reale Endoskopie-Texturen und Befundfotos (GastroVision, CC BY 4.0) zu oder ab.',
    texToggleAria: 'Echte Endoskopie-Texturierung ein- oder ausschalten',
    texStatusOff: 'Stilisierte Darstellung aktiv',
    texStatusOffReady: 'Stilisierte Darstellung aktiv (GastroVision-Texturen bereit)',
    texStatusOnReady: (pathCount, photoCount) =>
      `Aktiv · Schleimhaut-, ${pathCount} Pathologie-Texturen und ${photoCount} Fotos geladen`,
    texStatusOnMissing:
      'Aktiviert, aber noch keine Dateien in ./textures/ (bitte fetch_textures.bat ausführen)',
    audioToggleTitle: 'Audiokommentare',
    audioToggleDesc:
      'Spielt bei aktivierter Option automatisch die erklärenden Sprachkommentare an den Stationen ab.',
    audioToggleAria: 'Audiokommentare ein- oder ausschalten',
    audioStatusOn: 'Audiokommentare eingeschaltet',
    audioStatusOff: 'Audiokommentare ausgeschaltet',
    engineInit: 'Initialisiere Rechenkern...',
    engineReady: (backend) => `Rechenkern: ${backend} · WebXR bereit`,
    engineLoadError: (msg) => `Fehler beim Laden: ${msg}`,
    engineFallbackError:
      'Rechenkern konnte nicht geladen werden (bitte Browser-Konsole F12 prüfen).',
    scriptError:
      'Skript-Fehler: ./src/main.js oder ./src/wasmBridge.js konnte nicht geladen werden (Dateinamen und Ordner prüfen).',
    platformHint: 'Desktop (Maus/Tastatur) und Meta Quest (WebXR)',

    modalTitle: 'Info',
    closeBtn: '✕ Schließen',
    dataOriginTitle: 'Herkunft der 3D-, Textur- und Kartendaten',
    dataOriginP1:
      'Die dreidimensionale Darmgeometrie sowie sämtliche pathologischen Modelle werden vollständig prozedural generiert. Es erfolgt kein Zugriff auf externe Server oder CDNs. Alle Bibliotheken und Dateien liegen lokal auf diesem Server.',
    dataOriginP2Prefix: 'Optionale echte Endoskopie-Texturen und Befundfotos:',
    dataOriginP2Body:
      'Bei aktivierter Texturierung nutzt ColoView lokal aufbereitete, anonymisierte Aufnahmen aus dem Open-Access-Datensatz GastroVision (Jha, D. et al., Bærum Hospital Norwegen und Karolinska University Hospital Schweden; Repository: osf.io/84e7f, Lizenz: CC BY 4.0).',
    dataOriginP3Prefix: 'Anatomische Übersichtskarte:',
    dataOriginP3Body:
      'Adaptiert nach einer gemeinfreien Zeichnung aus Henry Gray: Anatomy of the Human Body (1918, Plate 1085, Public Domain).',
    licenseTitle: 'Lizenz',
    licenseBody:
      'Diese Software steht unter der PolyForm Noncommercial License 1.0.0. Sie darf von allen jederzeit für nicht-kommerzielle Zwecke (z. B. Forschung, Lehre und Schulungszwecke) frei verwendet, kopiert und angepasst werden. Der kommerzielle Einsatz ist strikt untersagt (insbesondere Verkauf, kostenpflichtige Bereitstellung oder Nutzung im Rahmen kommerzieller Beratungs- und Dienstleistungen).',
    responsibleTitle: 'Verantwortlich',
    imprintLine1: 'Dieses Tool wurde gebaut und zur Verfügung gestellt von',
    imprintLine2: 'abdominalsurgery.com',
    imprintLine3: 'c/o Bruns, Dalbekstieg 13, 21029 Börnsen',
    contactBtn: '✉️ Kontakt',

    menuBtn: '☰ Menü',
    minimapTitle: 'Darmkarte',
    minimapTooltip: 'Klicke auf einen Abschnitt',
    minimapCredit: 'Vorlage: H. Gray, Anatomy (1918, Public Domain)',
    introTag: 'Geführte Tour · Überblick',
    introTitle: 'Der menschliche Dickdarm (Kolon)',
    introFact1Title: 'Aufgabe im Verdauungssystem',
    introFact1Body:
      'Der Dickdarm entzieht dem unverdaulichen Nahrungsbrei Wasser und Elektrolyte, dickt den Darminhalt ein und beherbergt die natürliche Darmflora (Mikrobiom).',
    introFact2Title: 'Länge und Untersuchungsstrecke',
    introFact2Body:
      'Insgesamt misst der Dickdarm etwa 1,2 bis 1,5 Meter. In dieser virtuellen Darmspiegelung folgen wir dem Weg vom Darmausgang rund 120 cm weit bis in den letzten Abschnitt des Dünndarms.',
    introFact3Title: 'Anatomische Abschnitte (vom Ausgang zum Dünndarm)',
    introFact3Body:
      'Mastdarm (Rektum) → S-Darm (Sigma) → absteigender Dickdarm (Colon descendens) → querer Dickdarm (Colon transversum) → aufsteigender Dickdarm (Colon ascendens) → Blinddarm (Zökum) mit Übergang ins terminale Ileum.',
    startTourBtn: '▶ Tour starten',
    mobileToggleExpand: '▼ Info',
    mobileToggleCollapse: '▲ Zuklappen',
    cardPhotoCaption: 'Klinisches Referenzfoto · GastroVision (CC BY 4.0)',
    comparisonPrefix: 'Alltagsvergleich',
    centerBtn: '🎯 Zentrieren',
    centerBtnTitle: 'Kamera wieder auf diesen Befund ausrichten',
    nextStationBtn: 'Weiter →',
    stepBackBtn: '◀ Zurück (S)',
    searchBackBtn: '◀ Zurück',
    searchFwdBtn: 'Vor ▶',
    resetViewBtn: '⊙ Geradeaus',
    stepFwdBtn: 'Vor ▶ (W)',
    searchPauseBtn: '⏸ Pause',
    searchResumeBtn: '▶ Weiter',
    searchEvalBtn: 'Auswertung',
    findingsReportBtn: 'Befundbericht',
    searchBannerHint: 'Polyp entdeckt? <strong>Klicken</strong> oder <strong>Quest-Trigger</strong> drücken',
    findingsBannerHint: 'Maus ziehen: Umschauen · Scrollen / W / S: Fahren',
    stationsCount: (found, total) => `Stationen: ${found} / ${total}`,
    spottedCount: (found, total) => `Erkannt: ${found} / ${total}`,
    freeInvestigation: 'Freie Untersuchung',
    toastCenteredRing: 'Befund zentriert und durch Fokusring markiert.',
    toastEndReached: 'Ende der Untersuchung im terminalen Ileum erreicht!',
    toastLookReset: 'Blickrichtung auf Geradeaus ausgerichtet.',
    toastSpotted: (id, sizeMm) => `✓ Polyp #${id} erkannt (${sizeMm.toFixed(1)} mm)!`,
    toastNoPolyp: 'Kein neuer Polyp im aktuellen Sichtfeld.',
    toastCopied: 'Befundbericht in die Zwischenablage kopiert.',
    toastCopyHint: 'Befundbericht markiert – mit Strg+C kopieren.',

    evalTitleDefault: 'Auswertung',
    evalSublineDefault:
      'Reihenfolge der Polypen vom Rektum bis ins terminale Ileum mit Zuordnung auf der Darmkarte.',
    evalSublineSearch: (found, total) =>
      `${found} von ${total} zufällig platzierten Polypen im Durchgang entdeckt · Zuordnung vom Rektum bis ins terminale Ileum.`,
    evalSublineFindings:
      'Endoskopische Befundübersicht mit Aufnahmen aus dem Durchgang vom Rektum bis ins terminale Ileum.',
    evalRetryBtn: '↻ Neue Polypensuche',
    evalRetryVrBtn: '↻ Neue Polypenjagd',
    evalMenuBtn: '☰ Zum Menü',
    evalMapHeading: 'Zuordnung auf der Darmkarte',
    legendFound: 'Erkannt',
    legendMissed: 'Übersehen',
    reportHeading: '📋 Koloskopie-Befundbericht',
    copyReportBtn: '📋 Befund kopieren',
    headlineFindings: "Hättest Du's erkannt?",
    headlineAllFound: 'Alle Polypen erkannt!',
    headlineSomeFound: (found, total) => `${found} von ${total} Polypen erkannt`,
    statusFound: 'Erkannt',
    statusMissed: 'Übersehen',
    heightAtCm: (cm) => `bei ${cm} cm`,
    heightRangeCm: (minCm, maxCm) => (minCm === maxCm ? `bei ${minCm} cm` : `${minCm}–${maxCm} cm`),
    reportDisplaySigma: 'Colon sigmoideum (Sigma)',
    reportDisplayDivMorph: 'Blande Sigmadivertikulose',
    reportDisplayDivMeta: 'Blande Sigmadivertikulose · reizlose Ostien',
    reportDisplayStenosingMeta: 'Subtotal stenosierendes Karzinom · Restlumen ca. 7–8 mm',
    reportDisplayCarpetMeta: (mm) => `Polypenrasen · Areal ca. ${mm.toFixed(0)} mm`,
    vrEvalMapHeading: 'Zuordnung auf der Darmkarte',
    vrEvalLegendFound: 'Erkannt',
    vrEvalLegendMissed: 'Übersehen',
    vrEvalSourceLine1: 'Vorlage: H. Gray, Anatomy',
    vrEvalSourceLine2: '(1918, Public Domain)',
    vrEvalBadgeFound: 'ERKANNT',
    vrEvalBadgeMissed: 'ÜBERSEHEN',
    vrEvalRetryBtn: '↻ Neue Polypenjagd',

    vrMenuTitle: 'ColoView · VR-Hauptmenü',
    vrMenuHint: 'Wähle einen Modus mit dem Controller-Strahl und Trigger:',
    vrCardTourTitle: '🎧 Geführte Tour',
    vrCardTourSub: '9 Stationen mit Einführung und Audio',
    vrCardFreeTitle: '🧭 Freie Bewegung',
    vrCardFreeSub: 'Eigenständig vor, zurück und umschauen',
    vrCardSearchTitle: '🔍 Polypenjagd',
    vrCardSearchSub: 'Zufallspolypen markieren und auswerten',
    vrCardFindingsTitle: '🩺 Zufällige Pathologien',
    vrCardFindingsSub: 'Divertikel, Polypen, Karzinom und Befund',
    vrTexOn: '🎨 Texturen: AN',
    vrTexOff: '🎨 Texturen: AUS',
    vrPanelsOn: '💬 Tafeln: AN',
    vrPanelsOff: '🚫 Tafeln: AUS',
    vrAudioOn: '🔊 Audio: AN',
    vrAudioOff: '🔇 Audio: AUS',
    vrNavTempo: '🐢 Tempo',
    vrNavBack: '◀ Zurück',
    vrNavPause: '⏸ Pause',
    vrNavResume: '▶ Weiter',
    vrNavReset: '⊙ Geradeaus',
    vrNavFwd: 'Vor ▶',
    vrNavReport: '📋 Befund',
    vrNavEval: '✓ Auswerten',
    vrNavMenu: '☰ Menü',
    vrPanelComparison: (cmp) => `Größenvergleich: ${cmp}`,
    vrPanelCenter: '🎯 Zentrieren',
    vrPanelNext: 'Weiter →',
    vrIntroTag: 'GEFÜHRTE TOUR · ÜBERBLICK',
    vrIntroTitle: 'Der menschliche Dickdarm (Kolon)',
    vrIntroTaskLabel: 'Aufgabe & Länge (ca. 1,2–1,5 m):',
    vrIntroTaskText:
      'Entzieht dem Nahrungsbrei Wasser und Elektrolyte, dickt den Stuhl ein und beherbergt die Darmflora. Untersuchungsstrecke: ca. 120 cm.',
    vrIntroSegLabel: 'Abschnitte:',
    vrIntroSegText:
      'Rektum → Sigma → Colon descendens → Colon transversum → Colon ascendens → Zökum → Terminales Ileum.',
    vrIntroStartBtn: '▶ Tour starten',
    vrEvalBadge: 'ColoView · VR-Befund',
    vrEvalSubFindings:
      'Blande Sigmadivertikulose, Polypen, Polypenrasen und Karzinombefund · Befund im Browser',
    vrEvalSubSearch: (found, total) =>
      `Auswertung im terminalen Ileum · Reihenfolge vom Rektum bis zum Dünndarm (${found}/${total})`,
    vrEvalExitBtn: '🚪 VR beenden und Befund',
    vrEvalMenuBtn: '☰ Zum Menü',

    reportTitle: 'VIRTUELLE ILEOKOLOSKOPIE – BEFUNDBERICHT',
    reportExtent:
      'Untersuchungsausmaß: Vollständige Ileokoloskopie bis in das terminale Ileum (117 cm ab ano) mit Darstellung regelrechter Zottenschleimhaut.',
    reportRectumCarc: (cm, mm) =>
      `• Rektum: Exophytisch-ulzeriertes Rektumkarzinom bei ${cm} cm ab ano (Ø ${mm.toFixed(1)} mm) mit vulnerabler Oberfläche und zentralem Fibrinbelag.`,
    reportRectumNormal: '• Rektum: Regelrechte Rektumschleimhaut ohne Raumforderung.',
    reportDiverticula: (minCm, maxCm) =>
      `• Colon sigmoideum (ca. ${minCm}–${maxCm} cm ab ano): Blande Sigmadivertikulose mit reizlosen Divertikelostien ohne Umgebungsrötung, Ödem oder Entzündungszeichen.`,
    reportDiverticulaNone:
      '• Colon sigmoideum: Regelrechte Haustrierung ohne Nachweis von Divertikeln.',
    reportCarpet: (seg, cm, mm) =>
      `• Polypenrasen: Beetförmiger Polypenrasen im ${seg} bei ${cm} cm ab ano (Ausdehnung ca. ${mm.toFixed(0)} mm) aus zahlreichen dicht stehenden sessilen und kurz gestielten Adenomknospen.`,
    reportPolypsHeader: (count) => `• Kolonpolypen: Nachweis von ${count} weiteren Polypen:`,
    reportPolypItem: (idx, seg, cm, morphLower, mm) =>
      `  – Polyp ${idx} im ${seg} bei ${cm} cm ab ano (${morphLower}, Ø ${mm.toFixed(1)} mm)`,
    reportPolypsNone: '• Kolonpolypen: Kein Nachweis einzelner polypöser Schleimhautveränderungen.',
    reportColonCarc: (seg, cm, mm) =>
      `• Kolonkarzinom: Im ${seg} bei ${cm} cm ab ano zeigt sich ein umschriebenes, exophytisch-ulzeriertes Kolonkarzinom (Ø ${mm.toFixed(1)} mm) ohne relevante Lumenstenose.`,
    reportStenosingCarc: (seg, cm, mm) =>
      `• Stenosierendes Kolonkarzinom: Im ${seg} bei ${cm} cm ab ano findet sich ein zirkulär wachsendes, subtotal stenosierendes Kolonkarzinom (Länge ca. ${mm.toFixed(0)} mm) mit hochgradiger Lumeneinengung (Restlumen ca. 7–8 mm, mit dem Endoskop gerade noch passierbar).`,
    reportSummaryRectal: (cm) =>
      `Exophytisches Rektumkarzinom bei ${cm} cm ab ano (Indikation zur Biopsie, Staging-Diagnostik und Tumorboard-Vorstellung)`,
    reportSummaryColonCarc: (seg, cm) =>
      `Umschriebenes Kolonkarzinom im ${seg} bei ${cm} cm ab ano (Indikation zur Biopsie und onkologischen Resektion)`,
    reportSummaryStenosing: (seg, cm) =>
      `Subtotal stenosierendes Kolonkarzinom im ${seg} bei ${cm} cm ab ano (Indikation zur Biopsie und zeitnahen chirurgischen Therapie)`,
    reportSummaryCarpet: (seg, cm) =>
      `Polypenrasen im ${seg} bei ${cm} cm ab ano (Indikation zur endoskopischen Mukosaresektion)`,
    reportSummaryPolyps: (count, heights) =>
      `${count} Kolonpolyp(en) bei ${heights} ab ano mit Indikation zur Polypektomie`,
    reportSummaryDiverticula: 'Blande Sigmadivertikulose ohne Therapiebedarf',
    reportSummaryPrefix: 'Zusammenfassende Beurteilung'
  },

  en: {
    pageTitle: 'ColoView · 3D and WebXR Colonoscopy',
    brandBadge: '3D · WebXR',
    menuLead:
      'Interactive 3D visualization of the large intestine for desktop browsers, smartphones, and Meta Quest. Choose a mode for a guided tour, free exploration, or polyp hunt.',
    infoBtn: 'ℹ️ Info',
    modeTourTitle: 'Guided Tour',
    modeTourDesc:
      'Automated camera navigation to all 9 reference stations with gentle alignment, audio guide, and everyday size comparisons.',
    modeTourHint: 'For orientation →',
    modeFreeTitle: 'Free Navigation',
    modeFreeDesc:
      'Steer the colonoscope yourself using the scroll wheel, keyboard, Quest thumbstick, or directly via the anatomical colon map.',
    modeFreeHint: 'Explore all reference findings freely →',
    modeSearchTitle: 'Polyp Hunt',
    modeSearchDesc:
      'Advance through the colon and click (or press the Quest controller trigger) whenever you spot one of the randomly placed polyps.',
    modeSearchHint: 'With photo review and colon map →',
    modeFindingsTitle: 'Random Pathologies',
    modeFindingsDesc:
      'Navigate through the colon with randomized sigmoid diverticulosis, polyps, polyp carpet, and rectal or stenosing colon carcinoma.',
    modeFindingsHint: 'Findings report with photos →',
    texToggleTitle: 'Real Mucosa Texturing / Reference Photos',
    texToggleDesc:
      'Toggles real endoscopy textures and reference photos (GastroVision, CC BY 4.0) on or off.',
    texToggleAria: 'Toggle real endoscopy texturing on or off',
    texStatusOff: 'Stylized rendering active',
    texStatusOffReady: 'Stylized rendering active (GastroVision textures ready)',
    texStatusOnReady: (pathCount, photoCount) =>
      `Active · Mucosa, ${pathCount} pathology textures, and ${photoCount} photos loaded`,
    texStatusOnMissing:
      'Enabled, but no files found in ./textures/ (please run fetch_textures.bat)',
    audioToggleTitle: 'Audio Commentary',
    audioToggleAria: 'Toggle audio commentary on or off',
    audioToggleDesc:
      'Automatically plays spoken station commentary when enabled.',
    audioStatusOn: 'Audio commentary enabled',
    audioStatusOff: 'Audio commentary disabled',
    engineInit: 'Initializing compute core...',
    engineReady: (backend) => `Core: ${backend} · WebXR ready`,
    engineLoadError: (msg) => `Loading error: ${msg}`,
    engineFallbackError:
      'Compute core could not be loaded (please check browser console F12).',
    scriptError:
      'Script error: ./src/main.js or ./src/wasmBridge.js could not be loaded (check file names and folders).',
    platformHint: 'Desktop (Mouse/Keyboard) and Meta Quest (WebXR)',

    modalTitle: 'Info',
    closeBtn: '✕ Close',
    dataOriginTitle: 'Origin of 3D, Texture, and Map Data',
    dataOriginP1:
      'The 3D colon geometry and all pathological models are generated procedurally. No external servers or CDNs are contacted. All libraries and files are hosted locally on this server.',
    dataOriginP2Prefix: 'Optional real endoscopy textures and reference photos:',
    dataOriginP2Body:
      'When texturing is enabled, ColoView uses locally prepared, de-identified images from the open-access GastroVision dataset (Jha, D. et al., Bærum Hospital Norway and Karolinska University Hospital Sweden; repository: osf.io/84e7f, license: CC BY 4.0).',
    dataOriginP3Prefix: 'Anatomical overview map:',
    dataOriginP3Body:
      'Adapted from a public-domain illustration in Henry Gray: Anatomy of the Human Body (1918, Plate 1085, Public Domain).',
    licenseTitle: 'License',
    licenseBody:
      'This software is licensed under the PolyForm Noncommercial License 1.0.0. Anyone may freely use, copy, and modify it for noncommercial purposes (such as research, teaching, and training). Commercial use is strictly prohibited (including selling, providing paid access, or using it within commercial consulting or services).',
    responsibleTitle: 'Responsible Party',
    imprintLine1: 'This tool was built and provided by',
    imprintLine2: 'abdominalsurgery.com',
    imprintLine3: 'c/o Bruns, Dalbekstieg 13, 21029 Börnsen',
    contactBtn: '✉️ Contact',

    menuBtn: '☰ Menu',
    minimapTitle: 'Colon Map',
    minimapTooltip: 'Click a segment',
    minimapCredit: 'Source: H. Gray, Anatomy (1918, Public Domain)',
    introTag: 'Guided Tour · Overview',
    introTitle: 'The Human Large Intestine (Colon)',
    introFact1Title: 'Role in the Digestive System',
    introFact1Body:
      'The colon absorbs water and electrolytes from indigestible chyme, compacts stool, and hosts the gut microbiome.',
    introFact2Title: 'Length and Examination Distance',
    introFact2Body:
      'Overall, the large intestine measures roughly 1.2 to 1.5 meters. In this virtual colonoscopy, we follow the path from the anal verge about 120 cm into the distal small bowel.',
    introFact3Title: 'Anatomical Segments (Anal Verge to Small Bowel)',
    introFact3Body:
      'Rectum → Sigmoid colon → Descending colon → Transverse colon → Ascending colon → Cecum with transition into the terminal ileum.',
    startTourBtn: '▶ Start Tour',
    mobileToggleExpand: '▼ Info',
    mobileToggleCollapse: '▲ Collapse',
    cardPhotoCaption: 'Clinical Reference Photo · GastroVision (CC BY 4.0)',
    comparisonPrefix: 'Everyday comparison',
    centerBtn: '🎯 Center',
    centerBtnTitle: 'Re-align camera toward this finding',
    nextStationBtn: 'Next →',
    stepBackBtn: '◀ Back (S)',
    searchBackBtn: '◀ Back',
    searchFwdBtn: 'Forward ▶',
    resetViewBtn: '⊙ Straight Ahead',
    stepFwdBtn: 'Forward ▶ (W)',
    searchPauseBtn: '⏸ Pause',
    searchResumeBtn: '▶ Resume',
    searchEvalBtn: 'Evaluate',
    findingsReportBtn: 'Findings Report',
    searchBannerHint: 'Polyp spotted? <strong>Click</strong> or press <strong>Quest Trigger</strong>',
    findingsBannerHint: 'Drag mouse: Look around · Scroll / W / S: Move',
    stationsCount: (found, total) => `Stations: ${found} / ${total}`,
    spottedCount: (found, total) => `Spotted: ${found} / ${total}`,
    freeInvestigation: 'Free Exploration',
    toastCenteredRing: 'Finding centered and highlighted with focus ring.',
    toastEndReached: 'End of examination reached in the terminal ileum!',
    toastLookReset: 'View aligned straight ahead.',
    toastSpotted: (id, sizeMm) => `✓ Polyp #${id} spotted (${sizeMm.toFixed(1)} mm)!`,
    toastNoPolyp: 'No new polyp in current field of view.',
    toastCopied: 'Findings report copied to clipboard.',
    toastCopyHint: 'Findings report selected – press Ctrl+C to copy.',

    evalTitleDefault: 'Evaluation',
    evalSublineDefault:
      'Sequence of polyps from rectum to terminal ileum mapped onto the anatomical colon map.',
    evalSublineSearch: (found, total) =>
      `${found} of ${total} randomly placed polyps spotted during passage · Mapped from rectum to terminal ileum.`,
    evalSublineFindings:
      'Endoscopic findings overview with snapshots from the passage from rectum to terminal ileum.',
    evalRetryBtn: '↻ New Polyp Hunt',
    evalRetryVrBtn: '↻ New Polyp Hunt',
    evalMenuBtn: '☰ Main Menu',
    evalMapHeading: 'Colon Map Placement',
    legendFound: 'Spotted',
    legendMissed: 'Missed',
    reportHeading: '📋 Colonoscopy Findings Report',
    copyReportBtn: '📋 Copy Report',
    headlineFindings: 'Would You Have Spotted It?',
    headlineAllFound: 'All Polyps Spotted!',
    headlineSomeFound: (found, total) => `${found} of ${total} Polyps Spotted`,
    statusFound: 'Spotted',
    statusMissed: 'Missed',
    heightAtCm: (cm) => `at ${cm} cm`,
    heightRangeCm: (minCm, maxCm) => (minCm === maxCm ? `at ${minCm} cm` : `${minCm}–${maxCm} cm`),
    reportDisplaySigma: 'Sigmoid Colon',
    reportDisplayDivMorph: 'Bland Sigmoid Diverticulosis',
    reportDisplayDivMeta: 'Bland sigmoid diverticulosis · uninflamed orifices',
    reportDisplayStenosingMeta: 'Subtotal stenosing carcinoma · residual lumen ~7–8 mm',
    reportDisplayCarpetMeta: (mm) => `Polyp carpet · area ~${mm.toFixed(0)} mm`,
    vrEvalMapHeading: 'Colon Map Placement',
    vrEvalLegendFound: 'Spotted',
    vrEvalLegendMissed: 'Missed',
    vrEvalSourceLine1: 'Source: H. Gray, Anatomy',
    vrEvalSourceLine2: '(1918, Public Domain)',
    vrEvalBadgeFound: 'SPOTTED',
    vrEvalBadgeMissed: 'MISSED',
    vrEvalRetryBtn: '↻ New Polyp Hunt',

    vrMenuTitle: 'ColoView · VR Main Menu',
    vrMenuHint: 'Select a mode using the controller ray and trigger:',
    vrCardTourTitle: '🎧 Guided Tour',
    vrCardTourSub: '9 stations with overview and audio',
    vrCardFreeTitle: '🧭 Free Navigation',
    vrCardFreeSub: 'Move forward/back and look around freely',
    vrCardSearchTitle: '🔍 Polyp Hunt',
    vrCardSearchSub: 'Spot random polyps and review results',
    vrCardFindingsTitle: '🩺 Random Pathologies',
    vrCardFindingsSub: 'Diverticula, polyps, carcinoma, and report',
    vrTexOn: '🎨 Textures: ON',
    vrTexOff: '🎨 Textures: OFF',
    vrPanelsOn: '💬 Panels: ON',
    vrPanelsOff: '🚫 Panels: OFF',
    vrAudioOn: '🔊 Audio: ON',
    vrAudioOff: '🔇 Audio: OFF',
    vrNavTempo: '🐢 Speed',
    vrNavBack: '◀ Back',
    vrNavPause: '⏸ Pause',
    vrNavResume: '▶ Resume',
    vrNavReset: '⊙ Straight',
    vrNavFwd: 'Fwd ▶',
    vrNavReport: '📋 Report',
    vrNavEval: '✓ Evaluate',
    vrNavMenu: '☰ Menu',
    vrPanelComparison: (cmp) => `Size comparison: ${cmp}`,
    vrPanelCenter: '🎯 Center',
    vrPanelNext: 'Next →',
    vrIntroTag: 'GUIDED TOUR · OVERVIEW',
    vrIntroTitle: 'The Human Large Intestine (Colon)',
    vrIntroTaskLabel: 'Role & Length (~1.2–1.5 m):',
    vrIntroTaskText:
      'Absorbs water and electrolytes, compacts stool, and hosts the gut microbiome. Exam distance: ~120 cm.',
    vrIntroSegLabel: 'Segments:',
    vrIntroSegText:
      'Rectum → Sigmoid → Descending colon → Transverse colon → Ascending colon → Cecum → Terminal ileum.',
    vrIntroStartBtn: '▶ Start Tour',
    vrEvalBadge: 'ColoView · VR Report',
    vrEvalSubFindings:
      'Sigmoid diverticulosis, polyps, polyp carpet, and carcinoma · Report in browser',
    vrEvalSubSearch: (found, total) =>
      `Evaluation in terminal ileum · Order from rectum to small bowel (${found}/${total})`,
    vrEvalExitBtn: '🚪 Exit VR & Report',
    vrEvalMenuBtn: '☰ Main Menu',

    reportTitle: 'VIRTUAL ILEOCOLONOSCOPY – FINDINGS REPORT',
    reportExtent:
      'Extent of examination: Complete ileocolonoscopy into the terminal ileum (117 cm from anal verge) showing normal villous mucosa.',
    reportRectumCarc: (cm, mm) =>
      `• Rectum: Exophytic, ulcerated rectal carcinoma at ${cm} cm from anal verge (Ø ${mm.toFixed(1)} mm) with friable surface and central fibrin exudate.`,
    reportRectumNormal: '• Rectum: Normal rectal mucosa without mass lesion.',
    reportDiverticula: (minCm, maxCm) =>
      `• Sigmoid colon (~${minCm}–${maxCm} cm from anal verge): Bland sigmoid diverticulosis with uninflamed diverticular orifices, no surrounding erythema, edema, or acute inflammation.`,
    reportDiverticulaNone:
      '• Sigmoid colon: Normal haustration without diverticula.',
    reportCarpet: (seg, cm, mm) =>
      `• Polyp carpet: Carpet-like polyp lesion in ${seg} at ${cm} cm from anal verge (extent ~${mm.toFixed(0)} mm) composed of numerous closely packed sessile and short-stalked adenomatous buds.`,
    reportPolypsHeader: (count) => `• Colonic polyps: ${count} additional polyp(s) identified:`,
    reportPolypItem: (idx, seg, cm, morphLower, mm) =>
      `  – Polyp ${idx} in ${seg} at ${cm} cm from anal verge (${morphLower}, Ø ${mm.toFixed(1)} mm)`,
    reportPolypsNone: '• Colonic polyps: No individual polypoid mucosal lesions identified.',
    reportColonCarc: (seg, cm, mm) =>
      `• Colon carcinoma: Circumscribed, exophytic-ulcerated colon carcinoma in ${seg} at ${cm} cm from anal verge (Ø ${mm.toFixed(1)} mm) without high-grade luminal stenosis.`,
    reportStenosingCarc: (seg, cm, mm) =>
      `• Stenosing carcinoma: Annular, subtotal stenosing carcinoma in ${seg} at ${cm} cm from anal verge (length ~${mm.toFixed(0)} mm) with high-grade luminal narrowing (residual lumen ~7–8 mm, barely passable by the colonoscope).`,
    reportSummaryRectal: (cm) =>
      `Exophytic rectal carcinoma at ${cm} cm from anal verge (indicated for biopsy, staging workup, and multidisciplinary tumor board)`,
    reportSummaryColonCarc: (seg, cm) =>
      `Circumscribed carcinoma in ${seg} at ${cm} cm from anal verge (indicated for biopsy and oncologic resection)`,
    reportSummaryStenosing: (seg, cm) =>
      `Subtotal stenosing carcinoma in ${seg} at ${cm} cm from anal verge (indicated for biopsy and timely surgical management)`,
    reportSummaryCarpet: (seg, cm) =>
      `Polyp carpet in ${seg} at ${cm} cm from anal verge (indicated for endoscopic mucosal resection)`,
    reportSummaryPolyps: (count, heights) =>
      `${count} colonic polyp(s) at ${heights} from anal verge indicated for polypectomy`,
    reportSummaryDiverticula: 'Bland sigmoid diverticulosis without need for intervention',
    reportSummaryPrefix: 'Impression'
  }
};
