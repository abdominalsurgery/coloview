import * as THREE from 'three';
import { VRButton } from 'three/examples/jsm/webxr/VRButton.js';
import { loadColonCore, setBridgeLocale, segmentNameForT, getTeachingMetadata } from './wasmBridge.js?v=32';
import { AudioGuide } from './audioGuide.js?v=32';
import { createMucosaMaterialSet } from './mucosaMaterial.js?v=32';
import { ColonMinimap } from './colonMinimap.js?v=32';
import { UI_STRINGS, getInitialLanguage, saveLanguagePreference } from './i18n.js?v=32';

function cmForT(t) {
  return Math.round(Math.max(0, Math.min(1, t)) * 122);
}

let core;
let scene, camera, renderer, cameraRig;
let wallMesh, lesionMesh, mucosaMatSet;
let realTexturesLoadedInfo = { available: false, photoCount: 0 };
let vrMenuMesh, vrNavBarMesh, vrPanelMesh, vrEvalBoardMesh, vrFocusRing, vrLaserDot, vrMinimapTex;
let minimap, evalMinimap;

// Betriebsmodus: 'tour' | 'free' | 'search' | 'findings' | null
let appMode = null;
const isSearchMode = () => appMode === 'search';
const isFindingsMode = () => appMode === 'findings';
let currentLang = getInitialLanguage();
const tStr = () => UI_STRINGS[currentLang] || UI_STRINGS.de;
setBridgeLocale(currentLang);
let splineT = 0.03;
let targetT = 0.03;
let movementPaused = false;
let tourIntroActive = false;
let currentStation = null;
// Geschwindigkeitsfaktor für die automatische Durchfahrt (in VR standardmäßig sanfter: 0.45x)
let vrSpeedFactor = 0.45;
let vrInfoPanelsEnabled = true;
let draggingSliderCtrl = null;

// Zustand für Lehr- & Suchmodus
const discoveredIds = new Set();
const visitedTourStationIds = new Set();
const polypPhotos = new Map();       // id -> dataURL (für 2D-Sheet)
const polypPhotoCanvases = new Map(); // id -> HTMLCanvasElement (für synchrones 3D-VR-Board)
let searchCompleted = false;

// Blicksteuerung im 2D-Browser
let yaw = 0;
let pitch = 0;
let targetYaw = 0;
let targetPitch = 0;
let autoAlignActive = false;
let isDragging = false;
let pointerDownPos = { x: 0, y: 0 };
let prevMouse = { x: 0, y: 0 };

// WebXR Controller & 3D-UI-Panels
const xrControllers = [];
const prevGamepadButtons = new Map();
const raycaster = new THREE.Raycaster();

// 0) 3D-VR-Startmenü (wenn in VR gewechselt wird, solange kein Modus läuft)
const VR_MENU_W = 960;
const VR_MENU_H = 540;
const VR_MENU_BUTTONS = [
  { id: 'mode_tour',     x: 36,  y: 124, w: 434, h: 126, primary: false },
  { id: 'mode_free',     x: 490, y: 124, w: 434, h: 126, primary: false },
  { id: 'mode_search',   x: 36,  y: 266, w: 434, h: 126, primary: false },
  { id: 'mode_findings', x: 490, y: 266, w: 434, h: 126, primary: false },
  { id: 'toggle_tex',    x: 36,  y: 416, w: 286, h: 76,  primary: false },
  { id: 'toggle_panels', x: 337, y: 416, w: 286, h: 76,  primary: false },
  { id: 'toggle_audio',  x: 638, y: 416, w: 286, h: 76,  primary: true },
  { id: 'lang_de',       x: 786, y: 28,  w: 66,  h: 44,  primary: false },
  { id: 'lang_en',       x: 858, y: 28,  w: 66,  h: 44,  primary: false }
];
let hoveredVrMenuButtonId = null;

// 1) Befund-Panel (Geführte Tour / Freie Bewegung) – semitransparent & seitlich versetzt
const VR_PANEL_W = 768;
const VR_PANEL_H = 460;
const VR_PANEL_BUTTONS = [
  { id: 'center', x: 32,  y: 368, w: 340, h: 62, primary: false },
  { id: 'next',   x: 396, y: 368, w: 340, h: 62, primary: true }
];
const VR_INTRO_BUTTONS = [
  { id: 'start_tour', x: 184, y: 368, w: 400, h: 62, primary: true }
];
let hoveredVrButtonId = null;

// 1b) Kompaktes, dauerhaft sichtbares VR-Steuerungsmenü im unteren Blickfeld (inkl. Tempo-Slider)
const VR_NAV_W = 1140;
const VR_NAV_H = 152;
const VR_SPEED_SLIDER = { id: 'speed_slider', x: 24, y: 14, w: 1092, h: 48, trackX: 255, trackW: 735 };
const VR_NAV_BUTTONS = [
  { id: 'back',   x: 20,  y: 76, w: 126, h: 58, primary: false },
  { id: 'pause',  x: 154, y: 76, w: 136, h: 58, primary: false },
  { id: 'reset',  x: 298, y: 76, w: 148, h: 58, primary: false },
  { id: 'fwd',    x: 454, y: 76, w: 122, h: 58, primary: false },
  { id: 'panels', x: 584, y: 76, w: 154, h: 58, primary: false },
  { id: 'lang',   x: 746, y: 76, w: 94,  h: 58, primary: false },
  { id: 'report', x: 848, y: 76, w: 154, h: 58, primary: true },
  { id: 'menu',   x: 1010, y: 76, w: 110, h: 58, primary: false }
];
let hoveredVrNavButtonId = null;

// 2) 3D-Auswertungs-Board am Zökum (Polypensuche in VR)
const VR_EVAL_W = 1280;
const VR_EVAL_H = 760;
const VR_EVAL_BUTTONS = [
  { id: 'retry',   x: 384, y: 666, w: 290, h: 62, primary: true },
  { id: 'exit_vr', x: 692, y: 666, w: 306, h: 62, primary: false },
  { id: 'menu',    x: 1016, y: 666, w: 228, h: 62, primary: false }
];
let hoveredEvalButtonId = null;

const audioGuide = new AudioGuide();

// Bot-sichere Entschlüsselung der Kontakt-E-Mail erst bei Klick
function revealEncryptedContact(container) {
  const cipher = [
    0x20, 0x76, 0x1d, 0x5a, 0x2a, 0x72, 0x07, 0x6e, 0x2a, 0x7b,
    0x17, 0x41, 0x26, 0x70, 0x1d, 0x4f, 0x27, 0x6a, 0x06, 0x5c,
    0x2c, 0x7c, 0x01, 0x57, 0x65, 0x7a, 0x1c, 0x43
  ];
  const mask = [0x4b, 0x19, 0x73, 0x2e];
  const decoded = cipher
    .map((b, idx) => String.fromCharCode(b ^ mask[idx & 3]))
    .join('');

  const link = document.createElement('a');
  link.id = 'decrypted-email';
  link.href = 'mai' + 'lto:' + decoded;
  link.textContent = decoded;
  container.replaceChildren(link);
}

let initReadyPromise = null;
let initErrorMessage = null;


function applyLanguage(lang) {
  currentLang = saveLanguagePreference(lang);
  setBridgeLocale(currentLang);
  document.documentElement.lang = currentLang;

  const s = tStr();
  document.title = s.pageTitle;

  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el && typeof val === 'string') el.textContent = val;
  };
  const setHtml = (id, val) => {
    const el = document.getElementById(id);
    if (el && typeof val === 'string') el.innerHTML = val;
  };

  setText('brand-badge-text', s.brandBadge);
  setText('menu-lead-text', s.menuLead);
  setText('btn-open-info', s.infoBtn);

  setText('mode-tour-title', s.modeTourTitle);
  setText('mode-tour-desc', s.modeTourDesc);
  setText('mode-tour-hint', s.modeTourHint);

  setText('mode-free-title', s.modeFreeTitle);
  setText('mode-free-desc', s.modeFreeDesc);
  setText('mode-free-hint', s.modeFreeHint);

  setText('mode-search-title', s.modeSearchTitle);
  setText('mode-search-desc', s.modeSearchDesc);
  setText('mode-search-hint', s.modeSearchHint);

  setText('mode-findings-title', s.modeFindingsTitle);
  setText('mode-findings-desc', s.modeFindingsDesc);
  setText('mode-findings-hint', s.modeFindingsHint);

  setText('tex-toggle-title', s.texToggleTitle);
  setText('tex-toggle-desc', s.texToggleDesc);
  const texSwitch = document.getElementById('toggle-real-textures')?.closest('label.switch');
  if (texSwitch) texSwitch.title = s.texToggleAria;

  setText('audio-toggle-title', s.audioToggleTitle);
  setText('audio-toggle-desc', s.audioToggleDesc);
  const audioSwitch = document.getElementById('toggle-audio-guide')?.closest('label.switch');
  if (audioSwitch) audioSwitch.title = s.audioToggleAria;

  setText('platform-hint-text', s.platformHint);

  setText('info-modal-title', s.modalTitle);
  setText('btn-close-info', s.closeBtn);
  setText('data-origin-title', s.dataOriginTitle);
  setText('data-origin-p1', s.dataOriginP1);
  setText('data-origin-p2-prefix', s.dataOriginP2Prefix);
  setText('data-origin-p2-body', s.dataOriginP2Body);
  setText('data-origin-p3-prefix', s.dataOriginP3Prefix);
  setText('data-origin-p3-body', s.dataOriginP3Body);
  setText('license-title', s.licenseTitle);
  setText('license-body', s.licenseBody);
  setText('responsible-title', s.responsibleTitle);
  setText('imprint-line-1', s.imprintLine1);
  setText('imprint-line-2', s.imprintLine2);
  setText('imprint-line-3', s.imprintLine3);
  const revealBtn = document.getElementById('btn-reveal-email');
  if (revealBtn) revealBtn.textContent = s.contactBtn;

  setText('btn-open-menu', s.menuBtn);
  setText('minimap-title-text', s.minimapTitle);
  const mapCanvas = document.getElementById('colon-minimap');
  if (mapCanvas) mapCanvas.title = s.minimapTooltip;
  setText('minimap-credit-text', s.minimapCredit);

  setText('intro-tag-text', s.introTag);
  setText('intro-title-text', s.introTitle);
  setText('intro-fact1-title', s.introFact1Title);
  setText('intro-fact1-body', s.introFact1Body);
  setText('intro-fact2-title', s.introFact2Title);
  setText('intro-fact2-body', s.introFact2Body);
  setText('intro-fact3-title', s.introFact3Title);
  setText('intro-fact3-body', s.introFact3Body);
  setText('btn-start-guided-tour', s.startTourBtn);

  setText('card-photo-caption', s.cardPhotoCaption);
  const focusBtn = document.getElementById('btn-focus-finding');
  if (focusBtn) {
    focusBtn.textContent = s.centerBtn;
    focusBtn.title = s.centerBtnTitle;
  }
  setText('btn-next-station', s.nextStationBtn);

  setText('btn-step-back', s.stepBackBtn);
  setText('btn-reset-view', s.resetViewBtn);
  setText('btn-step-fwd', s.stepFwdBtn);
  setText('btn-search-back', s.searchBackBtn);
  setText('btn-search-center', s.resetViewBtn);
  setText('btn-search-fwd', s.searchFwdBtn);

  const pauseBtn = document.getElementById('btn-search-pause');
  if (pauseBtn) {
    pauseBtn.textContent = movementPaused ? s.searchResumeBtn : s.searchPauseBtn;
  }
  setText('btn-finish-search', isFindingsMode() ? s.findingsReportBtn : s.searchEvalBtn);
  setHtml('search-banner-hint', isFindingsMode() ? s.findingsBannerHint : s.searchBannerHint);

  setText('eval-map-heading', s.evalMapHeading);
  setText('legend-found-text', s.legendFound);
  setText('legend-missed-text', s.legendMissed);
  setText('report-heading-text', s.reportHeading);
  setText('btn-copy-report', s.copyReportBtn);
  setText('btn-eval-menu', s.evalMenuBtn);

  const btnDe = document.getElementById('btn-lang-de');
  const btnEn = document.getElementById('btn-lang-en');
  if (btnDe) btnDe.classList.toggle('active', currentLang === 'de');
  if (btnEn) btnEn.classList.toggle('active', currentLang === 'en');

  updateTextureToggleStatus();
  updateAudioToggleStatus();

  if (minimap) minimap.setLocale(currentLang);
  if (evalMinimap) evalMinimap.setLocale(currentLang);

  if (core) {
    document.getElementById('engine-badge').textContent = s.engineReady(core.backend);
    if (appMode === 'tour' || appMode === 'free') {
      document.getElementById('hud-mode-name').textContent =
        appMode === 'tour' ? s.modeTourTitle : s.modeFreeTitle;
      document.getElementById('score-label').textContent =
        s.stationsCount(discoveredIds.size, core.anchors.length);
    } else if (isSearchMode() || isFindingsMode()) {
      document.getElementById('hud-mode-name').textContent =
        isFindingsMode() ? s.modeFindingsTitle : s.modeSearchTitle;
      document.getElementById('score-label').textContent = isFindingsMode()
        ? s.freeInvestigation
        : s.spottedCount(discoveredIds.size, core.anchors.length);
    }
    if (appMode === 'tour' || appMode === 'free') {
      core.buildTeachingMode();
      if (minimap) {
        minimap.setLocale(currentLang);
        minimap.setAnchors(core.anchors);
      }
    }
    if (currentStation) {
      const updatedStation =
        core.anchors?.find((m) => m.id === currentStation.id || m.key === currentStation.key) ||
        currentStation;
      currentStation = updatedStation;
      openStationCard(updatedStation);
    }
    if (searchCompleted) {
      finishSearchAndShowEvaluation();
    }
  }

  if (renderer?.xr?.isPresenting) {
    if (!appMode) {
      updateVrMenuPanel(false);
    } else {
      if (tourIntroActive) {
        updateVrTourIntroPanel(false);
      } else if (currentStation) {
        updateVrSpatialPanel(currentStation, false);
      }
      if (vrEvalBoardMesh?.visible) {
        updateVrEvalBoard(false);
      }
      updateVrNavBar(false);
    }
  }
}

async function init() {
  // 1. UI-Buttons und Schalter SOFORT aktivieren (noch bevor WASM/WebGL geladen ist)
  setupUiEvents();
  applyLanguage(currentLang);

  const savedRealTex = localStorage.getItem('coloview_real_textures') === '1';
  const toggleEl = document.getElementById('toggle-real-textures');
  if (toggleEl) toggleEl.checked = savedRealTex;

  const toggleAudioEl = document.getElementById('toggle-audio-guide');
  if (toggleAudioEl) toggleAudioEl.checked = false;
  audioGuide.setEnabled(false);
  try { localStorage.setItem('coloview_audio_enabled', '0'); } catch {}
  updateAudioToggleStatus();

  // 2. Rechenkern und 3D-Szene initialisieren
  core = await loadColonCore();
  document.getElementById('engine-badge').textContent = tStr().engineReady(core.backend);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c080c);
  scene.fog = new THREE.FogExp2(0x10080c, 0.036);

  camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.05, 80);
  cameraRig = new THREE.Group();
  cameraRig.add(camera);
  scene.add(cameraRig);

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.xr.enabled = true;
  document.getElementById('app').appendChild(renderer.domElement);

  const vrBtn = VRButton.createButton(renderer);
  vrBtn.style.bottom = '76px';
  document.body.appendChild(vrBtn);

  setupLights();
  buildColonMeshes();
  buildVrMenuPanel();
  buildVrSpatialPanel();
  buildVrNavBar();
  buildVrEvalBoard();
  buildVrFocusRing();
  setupMinimap();
  setupXrSessionCentering();
  setupXrControllers();
  setupRendererEvents();

  mucosaMatSet.setRealTexturingEnabled(savedRealTex);
  updateTextureToggleStatus();

  mucosaMatSet.loadRealEndoscopyTextures().then((info) => {
    realTexturesLoadedInfo = info;
    updateTextureToggleStatus();
    if (currentStation) openStationCard(currentStation);
  });

  updateCameraOnSpline(0.03, 0.016, true);
  renderer.setAnimationLoop(animate);
}

function setupLights() {
  const hemi = new THREE.HemisphereLight(0xffccd5, 0x3b1019, 0.35);
  scene.add(hemi);

  const endoSpot = new THREE.SpotLight(0xfff3eb, 11.5, 34, Math.PI * 0.34, 0.68, 1.45);
  endoSpot.position.set(0.06, -0.05, -0.05);
  endoSpot.target.position.set(0, 0, -5);
  camera.add(endoSpot);
  camera.add(endoSpot.target);

  const lumenBounce = new THREE.PointLight(0xffb8c2, 1.1, 8, 1.6);
  lumenBounce.position.set(0, 0, 0.15);
  camera.add(lumenBounce);
}

function buildBufferGeo(data) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(data.normals, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(data.colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(data.uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(data.indices, 1));
  return geo;
}

function buildWallGeoWithGroups(wallData) {
  const geo = buildBufferGeo(wallData);
  const rings = Array.isArray(core?.centerline) ? core.centerline.length : 0;
  const totalIndices = wallData.indices.length;
  if (rings < 2) {
    geo.clearGroups();
    geo.addGroup(0, totalIndices, 0);
    return geo;
  }
  const indicesPerRing = Math.round(totalIndices / Math.max(1, rings - 1));
  const splitRing = Math.round(0.91 * (rings - 1));
  const splitIdx = Math.min(totalIndices, splitRing * indicesPerRing);

  geo.clearGroups();
  geo.addGroup(0, splitIdx, 0); // Material 0: Dickdarmschleimhaut
  geo.addGroup(splitIdx, totalIndices - splitIdx, 1); // Material 1: Terminales Ileum
  return geo;
}

function buildColonMeshes() {
  mucosaMatSet = createMucosaMaterialSet();

  wallMesh = new THREE.Mesh(
    buildWallGeoWithGroups(core.getWallMesh()),
    [mucosaMatSet.colonMat, mucosaMatSet.ileumMat]
  );
  wallMesh.name = 'colonWall';
  scene.add(wallMesh);

  lesionMesh = new THREE.Mesh(
    buildLesionGeoWithGroups(core.getLesionMesh()),
    mucosaMatSet.lesionMaterials
  );
  lesionMesh.name = 'detailLesions';
  scene.add(lesionMesh);
}

function buildLesionGeoWithGroups(lesionData) {
  const geo = buildBufferGeo(lesionData);
  const maxMatIdx = Math.max(0, (mucosaMatSet?.lesionMaterials?.length || 1) - 1);
  geo.clearGroups();
  if (Array.isArray(lesionData.groups) && lesionData.groups.length > 0) {
    for (const g of lesionData.groups) {
      if (g.count > 0) {
        const safeMatIdx = Math.max(0, Math.min(maxMatIdx, g.materialIndex ?? 1));
        geo.addGroup(g.start, g.count, safeMatIdx);
      }
    }
  } else {
    geo.addGroup(0, lesionData.indices.length, Math.min(1, maxMatIdx));
  }
  return geo;
}

function rebuildSceneMeshes() {
  wallMesh.geometry.dispose();
  wallMesh.geometry = buildWallGeoWithGroups(core.getWallMesh());

  lesionMesh.geometry.dispose();
  lesionMesh.geometry = buildLesionGeoWithGroups(core.getLesionMesh());
}

function updateTextureToggleStatus() {
  const toggleEl = document.getElementById('toggle-real-textures');
  const badgeEl = document.getElementById('texture-status-badge');
  if (!toggleEl || !badgeEl || !mucosaMatSet) return;

  const enabled = toggleEl.checked;
  badgeEl.classList.remove('ready', 'missing');

  if (!enabled) {
    badgeEl.textContent = realTexturesLoadedInfo.available
      ? tStr().texStatusOffReady
      : tStr().texStatusOff;
    return;
  }

  if (realTexturesLoadedInfo.available) {
    badgeEl.classList.add('ready');
    badgeEl.textContent = tStr().texStatusOnReady(realTexturesLoadedInfo.pathologyTexCount || 3, realTexturesLoadedInfo.photoCount);
  } else {
    badgeEl.classList.add('missing');
    badgeEl.textContent = tStr().texStatusOnMissing;
  }
}

function updateAudioToggleStatus() {
  const toggleEl = document.getElementById('toggle-audio-guide');
  const badgeEl = document.getElementById('audio-status-badge');
  if (!toggleEl || !badgeEl) return;

  const enabled = toggleEl.checked;
  badgeEl.classList.remove('ready');
  if (enabled) {
    badgeEl.classList.add('ready');
    badgeEl.textContent = tStr().audioStatusOn;
  } else {
    badgeEl.textContent = tStr().audioStatusOff;
  }
}

function setupMinimap() {
  const mapCanvas = document.getElementById('colon-minimap');
  minimap = new ColonMinimap(mapCanvas, core.anchors, (chosenT) => {
    if (isSearchMode() || isFindingsMode()) return;
    movementPaused = false;
    visitedTourStationIds.clear();
    resetCameraLookToCenter();
    targetT = chosenT;
  });
  vrMinimapTex = new THREE.CanvasTexture(mapCanvas);

  const evalCanvas = document.getElementById('eval-minimap');
  evalMinimap = new ColonMinimap(evalCanvas, [], null, currentLang);
}

function buildVrFocusRing() {
  const ringGeo = new THREE.RingGeometry(0.42, 0.50, 40);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffd166,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.82
  });
  vrFocusRing = new THREE.Mesh(ringGeo, ringMat);
  vrFocusRing.visible = false;
  scene.add(vrFocusRing);
}

function updateVrFocusRing(anchor, colorHex = 0xffd166) {
  if (!anchor || (!renderer.xr.isPresenting && !isSearchMode())) {
    vrFocusRing.visible = false;
    return;
  }
  const wp = new THREE.Vector3(...anchor.worldPos);
  const inNorm = new THREE.Vector3(...anchor.inwardNormal);
  const radiusScale = (anchor.category === 'carcinoma' || anchor.category === 'rectal_carcinoma' || anchor.category === 'stenosing_carcinoma' || anchor.category === 'polyp_carpet') ? 2.3 : 1.25;

  vrFocusRing.material.color.setHex(colorHex);
  vrFocusRing.scale.setScalar(radiusScale);
  vrFocusRing.position.copy(wp).addScaledVector(inNorm, 0.22);
  vrFocusRing.lookAt(wp.clone().add(inNorm));
  vrFocusRing.visible = true;
}

// In WebXR bildet `cameraRig` den realen Tracking-Raum (local-floor: y = 0 ist der reale Boden
// an den Füßen des Benutzers, +Y ist die reale Vertikale im Raum, -Z ist vorne).
// Dadurch bleiben Panels in `cameraRig` fest im realen Raum stehen (bewegen sich nicht bei
// Kopfbewegung/Blick nach unten mit) und fahren zugleich im Darmlumen mit!
function getHeadHeightInRoom() {
  const hy = camera?.position?.y || 0;
  return hy > 0.4 ? hy : 1.45;
}

function anchorPanelInRoomAtEyeLevel(mesh, distance = 0.95, upOffset = -0.05) {
  if (!mesh) return;
  const eyeY = getHeadHeightInRoom();
  const hx = camera?.position?.x || 0;
  const hz = camera?.position?.z || 0;
  mesh.position.set(hx, eyeY + upOffset, hz - distance);
  mesh.rotation.set(0, 0, 0);
}

function anchorControlPanelAtFeet(mesh) {
  if (!mesh) return;
  const hx = camera?.position?.x || 0;
  const hz = camera?.position?.z || 0;
  const hy = camera?.position?.y || 0;
  // In local-floor ist y = 0 der reale Boden; falls Runtime local (hy ≈ 0) nutzt, Boden bei -1.35 m annehmen
  const floorY = hy > 0.4 ? 0.0 : -1.35;
  mesh.position.set(hx, floorY + 0.10, hz - 0.86);
  mesh.rotation.set(-0.62, 0, 0);
}

function buildVrMenuPanel() {
  const canvas = document.createElement('canvas');
  canvas.width = VR_MENU_W;
  canvas.height = VR_MENU_H;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.92,
    depthTest: false
  });
  vrMenuMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.52), mat);
  vrMenuMesh.renderOrder = 25;
  vrMenuMesh.visible = false;
  vrMenuMesh.userData = { canvas, tex, anchored: false };
  cameraRig.add(vrMenuMesh);
}

function updateVrMenuPanel(reposition = false) {
  if (!vrMenuMesh) return;
  const { canvas, tex } = vrMenuMesh.userData;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawRoundedRect(ctx, 6, 6, canvas.width - 12, canvas.height - 12, 24);
  ctx.fillStyle = 'rgba(17, 19, 27, 0.96)';
  ctx.fill();
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(tStr().vrMenuTitle, 36, 56);

  // Dezenter Sprachschalter DE | EN oben rechts auf dem VR-Hauptmenü
  drawRoundedRect(ctx, 780, 23, 150, 54, 14);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();

  for (const langBtn of VR_MENU_BUTTONS.slice(7, 9)) {
    const isDe = langBtn.id === 'lang_de';
    const isActive = (isDe && currentLang === 'de') || (!isDe && currentLang === 'en');
    const isHov = hoveredVrMenuButtonId === langBtn.id;
    drawRoundedRect(ctx, langBtn.x, langBtn.y, langBtn.w, langBtn.h, 10);
    ctx.fillStyle = isActive
      ? 'rgba(225, 29, 72, 0.34)'
      : (isHov ? 'rgba(255, 255, 255, 0.14)' : 'transparent');
    ctx.fill();
    if (isHov || isActive) {
      ctx.strokeStyle = isHov ? '#ffd166' : '#fb7185';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = isActive ? '#fda4af' : '#cbd5e1';
    ctx.font = 'bold 21px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isDe ? 'DE' : 'EN', langBtn.x + langBtn.w * 0.5, langBtn.y + langBtn.h * 0.5 + 1);
  }

  ctx.fillStyle = '#94a3b8';
  ctx.font = '20px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(tStr().vrMenuHint, 36, 90);

  const cards = [
    { id: 'mode_tour',     title: tStr().vrCardTourTitle,     sub: tStr().vrCardTourSub },
    { id: 'mode_free',     title: tStr().vrCardFreeTitle,     sub: tStr().vrCardFreeSub },
    { id: 'mode_search',   title: tStr().vrCardSearchTitle,   sub: tStr().vrCardSearchSub },
    { id: 'mode_findings', title: tStr().vrCardFindingsTitle, sub: tStr().vrCardFindingsSub }
  ];

  for (const btn of VR_MENU_BUTTONS.slice(0, 4)) {
    const info = cards.find((c) => c.id === btn.id);
    const hovered = hoveredVrMenuButtonId === btn.id;
    drawRoundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 16);
    ctx.fillStyle = hovered ? 'rgba(225, 29, 72, 0.28)' : 'rgba(24, 27, 38, 0.95)';
    ctx.fill();
    ctx.strokeStyle = hovered ? '#ffd166' : 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = hovered ? 3.5 : 2;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 25px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(info.title, btn.x + 22, btn.y + 46);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '19px sans-serif';
    ctx.fillText(info.sub, btn.x + 22, btn.y + 84);
  }

  const texOn = Boolean(document.getElementById('toggle-real-textures')?.checked);
  const audioOn = Boolean(audioGuide?.enabled);

  const bottomBtns = [
    {
      btn: VR_MENU_BUTTONS[4],
      label: texOn ? tStr().vrTexOn : tStr().vrTexOff,
      isPrimary: false
    },
    {
      btn: VR_MENU_BUTTONS[5],
      label: vrInfoPanelsEnabled ? tStr().vrPanelsOn : tStr().vrPanelsOff,
      isPrimary: false
    },
    {
      btn: VR_MENU_BUTTONS[6],
      label: audioOn ? tStr().vrAudioOn : tStr().vrAudioOff,
      isPrimary: true
    }
  ];

  for (const item of bottomBtns) {
    const { btn, label, isPrimary } = item;
    const hovered = hoveredVrMenuButtonId === btn.id;
    drawRoundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 14);
    ctx.fillStyle = isPrimary
      ? (hovered ? '#f43f5e' : '#e11d48')
      : (hovered ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.08)');
    ctx.fill();
    ctx.strokeStyle = hovered ? '#ffffff' : 'rgba(255,255,255,0.28)';
    ctx.lineWidth = hovered ? 3.5 : 2;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, btn.x + btn.w * 0.5, btn.y + btn.h * 0.5 + 1);
  }

  tex.needsUpdate = true;
  const shouldShow = Boolean(renderer.xr.isPresenting && !appMode);
  if (shouldShow && (reposition || !vrMenuMesh.userData.anchored)) {
    anchorPanelInRoomAtEyeLevel(vrMenuMesh, 0.98, -0.20);
    vrMenuMesh.userData.anchored = true;
  } else if (!shouldShow) {
    vrMenuMesh.userData.anchored = false;
  }
  vrMenuMesh.visible = shouldShow;
}

function buildVrSpatialPanel() {
  const canvas = document.createElement('canvas');
  canvas.width = VR_PANEL_W;
  canvas.height = VR_PANEL_H;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  // Halbtransparentes Schild in scene: bleibt stationär im Raum stehen (folgt weder Kopf noch Endoskop)
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.72,
    depthTest: false
  });
  vrPanelMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.408), mat);
  vrPanelMesh.renderOrder = 20;
  vrPanelMesh.visible = false;
  vrPanelMesh.userData = { canvas, tex, anchored: false };
  cameraRig.add(vrPanelMesh);

  vrLaserDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.012, 14, 14),
    new THREE.MeshBasicMaterial({ color: 0xffe066, depthTest: false })
  );
  vrLaserDot.renderOrder = 30;
  vrLaserDot.visible = false;
  scene.add(vrLaserDot);
}

function buildVrNavBar() {
  const canvas = document.createElement('canvas');
  canvas.width = VR_NAV_W;
  canvas.height = VR_NAV_H;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.84,
    depthTest: false
  });
  // Steuerungsmenü vor den Füßen im realen Raum: bleibt fest am Ort, auch wenn der Blick nach unten geht
  vrNavBarMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.132), mat);
  vrNavBarMesh.renderOrder = 22;
  vrNavBarMesh.visible = false;
  vrNavBarMesh.userData = { canvas, tex, anchored: false };
  cameraRig.add(vrNavBarMesh);
}

function speedFactorToSliderNorm(factor) {
  return Math.max(0, Math.min(1, (factor - 0.15) / (1.50 - 0.15)));
}

function sliderNormToSpeedFactor(normVal) {
  const clamped = Math.max(0, Math.min(1, normVal));
  return Math.round((0.15 + clamped * (1.50 - 0.15)) * 100) / 100;
}

function updateVrSpeedFromUv(uv) {
  if (!uv) return;
  const cx = uv.x * VR_NAV_W;
  const norm = (cx - VR_SPEED_SLIDER.trackX) / VR_SPEED_SLIDER.trackW;
  vrSpeedFactor = sliderNormToSpeedFactor(norm);
  updateVrNavBar(false);
}

function updateVrNavBar(reposition = false) {
  if (!vrNavBarMesh) return;
  if (!renderer.xr.isPresenting || !appMode || vrEvalBoardMesh?.visible) {
    vrNavBarMesh.visible = false;
    vrNavBarMesh.userData.anchored = false;
    return;
  }

  const { canvas, tex } = vrNavBarMesh.userData;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  drawRoundedRect(ctx, 4, 4, canvas.width - 8, canvas.height - 8, 20);
  ctx.fillStyle = 'rgba(17, 19, 27, 0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // --- Obere Zeile: Geschwindigkeits-Slider ---
  const sl = VR_SPEED_SLIDER;
  const slHovered = hoveredVrNavButtonId === 'speed_slider' || draggingSliderCtrl !== null;
  drawRoundedRect(ctx, sl.x, sl.y, sl.w, sl.h, 12);
  ctx.fillStyle = slHovered ? 'rgba(255, 255, 255, 0.10)' : 'rgba(255, 255, 255, 0.05)';
  ctx.fill();

  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(tStr().vrNavTempo, sl.x + 18, sl.y + sl.h * 0.5);

  // Slider-Schiene
  const trackY = sl.y + sl.h * 0.5;
  const normPos = speedFactorToSliderNorm(vrSpeedFactor);
  const knobX = sl.trackX + normPos * sl.trackW;

  drawRoundedRect(ctx, sl.trackX, trackY - 5, sl.trackW, 10, 5);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.fill();

  drawRoundedRect(ctx, sl.trackX, trackY - 5, Math.max(8, knobX - sl.trackX), 10, 5);
  ctx.fillStyle = '#fb7185';
  ctx.fill();

  // Slider-Knopf
  ctx.beginPath();
  ctx.arc(knobX, trackY, slHovered ? 16 : 14, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#e11d48';
  ctx.stroke();

  // Prozentwert rechts
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 21px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(vrSpeedFactor * 100)} %`, sl.x + sl.w - 18, trackY);

  // --- Untere Zeile: Kompakte Steuerbuttons ---
  const labels = {
    back: tStr().vrNavBack,
    pause: movementPaused ? tStr().vrNavResume : tStr().vrNavPause,
    reset: tStr().vrNavReset,
    fwd: tStr().vrNavFwd,
    panels: vrInfoPanelsEnabled ? tStr().vrPanelsOn : tStr().vrPanelsOff,
    lang: currentLang === 'en' ? '🌐 EN' : '🌐 DE',
    report: isFindingsMode() ? tStr().vrNavReport : tStr().vrNavEval,
    menu: tStr().vrNavMenu
  };

  const activeBtns = isSearchMode() || isFindingsMode()
    ? VR_NAV_BUTTONS
    : VR_NAV_BUTTONS.filter((b) => b.id !== 'report');

  for (const btn of activeBtns) {
    const hovered = hoveredVrNavButtonId === btn.id;
    drawRoundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 12);
    ctx.fillStyle = btn.primary
      ? (hovered ? '#f43f5e' : '#e11d48')
      : (hovered ? 'rgba(251, 113, 133, 0.28)' : 'rgba(255, 255, 255, 0.08)');
    ctx.fill();
    ctx.strokeStyle = hovered ? '#ffd166' : 'rgba(255, 255, 255, 0.26)';
    ctx.lineWidth = hovered ? 3.5 : 2;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[btn.id], btn.x + btn.w * 0.5, btn.y + btn.h * 0.5 + 1);
  }

  tex.needsUpdate = true;
  if (reposition || !vrNavBarMesh.userData.anchored) {
    anchorControlPanelAtFeet(vrNavBarMesh);
    vrNavBarMesh.userData.anchored = true;
  }
  vrNavBarMesh.visible = true;
}

// --- 3D-AUSWERTUNGS-BOARD AM ZÖKUM (META QUEST) ---
function buildVrEvalBoard() {
  const canvas = document.createElement('canvas');
  canvas.width = VR_EVAL_W;
  canvas.height = VR_EVAL_H;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.94,
    depthTest: false
  });
  vrEvalBoardMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.69), mat);
  vrEvalBoardMesh.renderOrder = 24;
  vrEvalBoardMesh.visible = false;
  vrEvalBoardMesh.userData = { canvas, tex, anchored: false };
  cameraRig.add(vrEvalBoardMesh);
}

function updateVrEvalBoard(reposition = true) {
  if (!vrEvalBoardMesh) return;
  const { canvas, tex } = vrEvalBoardMesh.userData;
  const ctx = canvas.getContext('2d');

  const total = core.anchors.length;
  const foundCount = discoveredIds.size;
  const isFindings = isFindingsMode();
  const isPerfect = !isFindings && foundCount === total;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawRoundedRect(ctx, 6, 6, canvas.width - 12, canvas.height - 12, 28);
  ctx.fillStyle = 'rgba(13, 15, 23, 0.96)';
  ctx.fill();
  ctx.strokeStyle = isFindings ? '#38bdf8' : isPerfect ? '#10b981' : '#fb7185';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = isFindings ? '#ffffff' : isPerfect ? '#34d399' : '#ffffff';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const s = tStr();
  ctx.fillText(
    isFindings
      ? s.headlineFindings
      : isPerfect
        ? s.headlineAllFound
        : s.headlineSomeFound(foundCount, total),
    40,
    66
  );

  ctx.fillStyle = '#94a3b8';
  ctx.font = '22px sans-serif';
  ctx.fillText(
    isFindings
      ? s.vrEvalSubFindings
      : s.vrEvalSubSearch(foundCount, total),
    40,
    102
  );

  drawRoundedRect(ctx, canvas.width - 310, 32, 270, 44, 22);
  ctx.fillStyle = 'rgba(225, 29, 72, 0.18)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(251, 113, 133, 0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#fda4af';
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(s.vrEvalBadge, canvas.width - 175, 54);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(36, 126);
  ctx.lineTo(canvas.width - 36, 126);
  ctx.stroke();

  // Linke Spalte: Anatomische Darmkarte
  drawRoundedRect(ctx, 36, 146, 324, 582, 18);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 21px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s.vrEvalMapHeading, 198, 182);

  if (evalMinimap?.canvas) {
    ctx.drawImage(evalMinimap.canvas, 63, 200, 270, 270);
  }

  ctx.beginPath();
  ctx.arc(110, 508, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#10b981';
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '20px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(s.vrEvalLegendFound, 126, 515);

  ctx.beginPath();
  ctx.arc(232, 508, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#e11d48';
  ctx.fill();
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(s.vrEvalLegendMissed, 248, 515);

  ctx.fillStyle = '#64748b';
  ctx.font = '16px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(s.vrEvalSourceLine1, 198, 684);
  ctx.fillText(s.vrEvalSourceLine2, 198, 706);

  const boardItems = isFindings ? buildReportDisplayItems(core.anchors) : core.anchors;
  const itemCount = boardItems.length;

  // Rechte Spalte: Grid mit Fotos aller Befunde
  const cols = itemCount <= 6 ? 3 : 4;
  const rows = Math.max(1, Math.ceil(itemCount / cols));
  const gridX = 384;
  const gridY = 146;
  const gridW = 860;
  const gridH = 500;
  const gap = rows >= 3 ? 10 : 14;
  const cardW = (gridW - gap * (cols - 1)) / cols;
  const cardH = Math.min(242, (gridH - gap * (rows - 1)) / rows);

  boardItems.forEach((item, idx) => {
    const colIdx = idx % cols;
    const rowIdx = Math.floor(idx / cols);
    const cx = gridX + colIdx * (cardW + gap);
    const cy = gridY + rowIdx * (cardH + gap);
    const found = discoveredIds.has(item.id);

    drawRoundedRect(ctx, cx, cy, cardW, cardH, 14);
    ctx.fillStyle = 'rgba(24, 27, 38, 0.96)';
    ctx.fill();
    ctx.strokeStyle = isFindings
      ? 'rgba(56, 189, 248, 0.55)'
      : found
        ? 'rgba(16, 185, 129, 0.65)'
        : 'rgba(225, 29, 72, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const imgH = Math.max(78, cardH - 86);
    ctx.save();
    drawRoundedRect(ctx, cx + 2, cy + 2, cardW - 4, imgH, 12);
    ctx.clip();
    const snap = polypPhotoCanvases.get(item.id);
    if (snap) {
      ctx.drawImage(snap, cx + 2, cy + 2, cardW - 4, imgH);
    } else {
      ctx.fillStyle = '#1f1218';
      ctx.fillRect(cx + 2, cy + 2, cardW - 4, imgH);
    }
    ctx.restore();

    drawRoundedRect(ctx, cx + 10, cy + 10, 44, 28, 14);
    ctx.fillStyle = 'rgba(9, 10, 15, 0.86)';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`#${idx + 1}`, cx + 32, cy + 24);

    if (!isFindings) {
      const pillW = found ? 104 : 118;
      drawRoundedRect(ctx, cx + cardW - pillW - 10, cy + 10, pillW, 28, 14);
      ctx.fillStyle = found ? 'rgba(16, 185, 129, 0.94)' : 'rgba(225, 29, 72, 0.94)';
      ctx.fill();
      ctx.fillStyle = found ? '#052e16' : '#ffffff';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText(found ? s.vrEvalBadgeFound : s.vrEvalBadgeMissed, cx + cardW - pillW * 0.5 - 10, cy + 24);
    }

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const segShort = item.segment.replace('Colon ', 'C. ');
    const cmSuffix = item.heightLabel ? ` · ${item.heightLabel}` : (typeof item.heightCm === 'number' ? ` · ${item.heightCm} cm` : '');
    ctx.fillText(`${segShort}${cmSuffix}`, cx + 12, cy + imgH + 30);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '15px sans-serif';
    ctx.fillText(
      item.reportMeta || `${item.morphLabel} · Ø ${item.sizeMm.toFixed(1)} mm`,
      cx + 12,
      cy + imgH + 54
    );
  });

  const visibleEvalBtns = isFindings
    ? VR_EVAL_BUTTONS.filter((b) => b.id !== 'retry')
    : VR_EVAL_BUTTONS;

  const btnLabels = {
    retry: s.vrEvalRetryBtn,
    exit_vr: s.vrEvalExitBtn,
    menu: s.vrEvalMenuBtn
  };

  for (const btn of visibleEvalBtns) {
    const isHovered = hoveredEvalButtonId === btn.id;
    drawRoundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 14);

    if (btn.primary) {
      ctx.fillStyle = isHovered ? '#f43f5e' : '#e11d48';
      ctx.fill();
      ctx.strokeStyle = isHovered ? '#ffffff' : '#fda4af';
    } else {
      ctx.fillStyle = isHovered ? 'rgba(56, 189, 248, 0.28)' : 'rgba(255, 255, 255, 0.08)';
      ctx.fill();
      ctx.strokeStyle = isHovered ? '#38bdf8' : 'rgba(255, 255, 255, 0.28)';
    }
    ctx.lineWidth = isHovered ? 4 : 2.5;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 21px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(btnLabels[btn.id], btn.x + btn.w * 0.5, btn.y + btn.h * 0.5 + 1);
  }

  tex.needsUpdate = true;

  const showEval = Boolean(renderer.xr.isPresenting);
  if (showEval && (reposition || !vrEvalBoardMesh.userData.anchored)) {
    anchorPanelInRoomAtEyeLevel(vrEvalBoardMesh, 1.12, -0.02);
    vrEvalBoardMesh.userData.anchored = true;
  } else if (!showEval) {
    vrEvalBoardMesh.userData.anchored = false;
  }

  vrEvalBoardMesh.visible = showEval;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function updateVrTourIntroPanel(reposition = true) {
  if (!vrPanelMesh) return;
  const { canvas, tex } = vrPanelMesh.userData;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawRoundedRect(ctx, 4, 4, canvas.width - 8, canvas.height - 8, 22);
  ctx.fillStyle = 'rgba(17, 19, 27, 0.78)';
  ctx.fill();
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = '#fb7185';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(tStr().vrIntroTag, 32, 44);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 31px sans-serif';
  ctx.fillText(tStr().vrIntroTitle, 32, 84);

  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(tStr().vrIntroTaskLabel, 32, 124);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '19px sans-serif';
  wrapCanvasText(
    ctx,
    tStr().vrIntroTaskText,
    32,
    152,
    704,
    25
  );

  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(tStr().vrIntroSegLabel, 32, 224);

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '19px sans-serif';
  wrapCanvasText(
    ctx,
    tStr().vrIntroSegText,
    32,
    252,
    704,
    25
  );

  const btn = VR_INTRO_BUTTONS[0];
  const isHovered = hoveredVrButtonId === btn.id;
  drawRoundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 14);
  ctx.fillStyle = isHovered ? '#f43f5e' : '#e11d48';
  ctx.fill();
  ctx.strokeStyle = isHovered ? '#ffffff' : '#fda4af';
  ctx.lineWidth = isHovered ? 4 : 2.5;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tStr().vrIntroStartBtn, btn.x + btn.w * 0.5, btn.y + btn.h * 0.5 + 1);

  tex.needsUpdate = true;

  const showIntro = Boolean(renderer.xr.isPresenting && appMode && tourIntroActive);
  if (showIntro && (reposition || !vrPanelMesh.userData.anchored)) {
    anchorPanelInRoomAtEyeLevel(vrPanelMesh, 0.94, 0.02);
    vrPanelMesh.userData.anchored = true;
  } else if (!showIntro) {
    vrPanelMesh.userData.anchored = false;
  }

  vrPanelMesh.visible = showIntro;
}

function updateVrSpatialPanel(anchor, reposition = true) {
  if (tourIntroActive) {
    updateVrTourIntroPanel(reposition);
    return;
  }
  if (!anchor || !vrInfoPanelsEnabled || isSearchMode() || isFindingsMode()) {
    vrPanelMesh.visible = false;
    return;
  }
  // In der geführten Tour ausblenden, sobald die Fahrt weitergeht
  if (appMode === 'tour' && !movementPaused) {
    vrPanelMesh.visible = false;
    return;
  }
  const { canvas, tex } = vrPanelMesh.userData;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawRoundedRect(ctx, 4, 4, canvas.width - 8, canvas.height - 8, 22);
  ctx.fillStyle = 'rgba(17, 19, 27, 0.76)';
  ctx.fill();
  ctx.strokeStyle = '#fb7185';
  ctx.lineWidth = 5;
  ctx.stroke();

  ctx.fillStyle = '#fb7185';
  ctx.font = 'bold 21px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(anchor.segment.toUpperCase(), 32, 46);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 33px sans-serif';
  ctx.fillText(anchor.title, 32, 90);

  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 23px sans-serif';
  ctx.fillText(tStr().vrPanelComparison(anchor.everydayComparison), 32, 136);

  const vrPhoto = mucosaMatSet?.getReferencePhoto(anchor.key);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '22px sans-serif';
  if (vrPhoto && vrPhoto.img) {
    wrapCanvasText(ctx, anchor.laymanText, 32, 184, 468, 30);
    ctx.save();
    drawRoundedRect(ctx, 518, 152, 218, 164, 12);
    ctx.clip();
    ctx.drawImage(vrPhoto.img, 518, 152, 218, 164);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 518, 152, 218, 164, 12);
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('GastroVision (CC BY 4.0)', 627, 336);
    ctx.textAlign = 'left';
  } else {
    wrapCanvasText(ctx, anchor.laymanText, 32, 184, 704, 30);
  }

  const labels = {
    center: tStr().vrPanelCenter,
    next: tStr().vrPanelNext
  };

  for (const btn of VR_PANEL_BUTTONS) {
    const isHovered = hoveredVrButtonId === btn.id;
    drawRoundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 14);

    if (btn.primary) {
      ctx.fillStyle = isHovered ? '#f43f5e' : '#e11d48';
      ctx.fill();
      ctx.strokeStyle = isHovered ? '#ffffff' : '#fda4af';
    } else {
      ctx.fillStyle = isHovered ? 'rgba(251, 113, 133, 0.30)' : 'rgba(255, 255, 255, 0.09)';
      ctx.fill();
      ctx.strokeStyle = isHovered ? '#ffd166' : 'rgba(255, 255, 255, 0.28)';
    }
    ctx.lineWidth = isHovered ? 4 : 2.5;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 23px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[btn.id], btn.x + btn.w * 0.5, btn.y + btn.h * 0.5 + 1);
  }

  tex.needsUpdate = true;

  const showPanel = Boolean(
    renderer.xr.isPresenting &&
    appMode &&
    vrInfoPanelsEnabled &&
    (appMode !== 'tour' || movementPaused)
  );
  if (showPanel && (reposition || !vrPanelMesh.userData.anchored)) {
    anchorPanelInRoomAtEyeLevel(vrPanelMesh, 0.94, 0.02);
    vrPanelMesh.userData.anchored = true;
  } else if (!showPanel) {
    vrPanelMesh.userData.anchored = false;
  }

  vrPanelMesh.visible = showPanel;
}

function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  for (const w of words) {
    const test = line + w + ' ';
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      ctx.fillText(line, x, y);
      line = w + ' ';
      y += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, y);
}

function getButtonAtUv(uv, buttons, width, height) {
  if (!uv) return null;
  const cx = uv.x * width;
  const cy = (1 - uv.y) * height;
  return buttons.find((b) => cx >= b.x && cx <= b.x + b.w && cy >= b.y && cy <= b.y + b.h) || null;
}

function startGuidedTourFromIntro() {
  audioGuide.stop();
  tourIntroActive = false;
  movementPaused = false;
  hoveredVrButtonId = null;
  document.getElementById('tour-intro-card').style.display = 'none';
  if (vrPanelMesh) vrPanelMesh.visible = false;
  if (vrLaserDot) vrLaserDot.visible = false;
}

function handleVrPanelButtonClick(buttonId) {
  if (buttonId === 'start_tour') {
    startGuidedTourFromIntro();
  } else if (buttonId === 'center') {
    focusCurrentStation();
  } else if (buttonId === 'next') {
    advanceToNextStation();
  }
}

function handleVrMenuButtonClick(buttonId) {
  if (buttonId === 'mode_tour') {
    if (vrMenuMesh) vrMenuMesh.visible = false;
    startMode('tour');
  } else if (buttonId === 'mode_free') {
    if (vrMenuMesh) vrMenuMesh.visible = false;
    startMode('free');
  } else if (buttonId === 'mode_search') {
    if (vrMenuMesh) vrMenuMesh.visible = false;
    startMode('search');
  } else if (buttonId === 'mode_findings') {
    if (vrMenuMesh) vrMenuMesh.visible = false;
    startMode('findings');
  } else if (buttonId === 'toggle_tex') {
    const el = document.getElementById('toggle-real-textures');
    if (el) {
      el.checked = !el.checked;
      el.dispatchEvent(new Event('change'));
    }
    updateVrMenuPanel(false);
  } else if (buttonId === 'toggle_panels') {
    vrInfoPanelsEnabled = !vrInfoPanelsEnabled;
    updateVrMenuPanel(false);
  } else if (buttonId === 'toggle_audio') {
    const el = document.getElementById('toggle-audio-guide');
    if (el) {
      el.checked = !el.checked;
      el.dispatchEvent(new Event('change'));
    }
    updateVrMenuPanel(false);
  } else if (buttonId === 'lang_de') {
    applyLanguage('de');
    updateVrMenuPanel(false);
  } else if (buttonId === 'lang_en') {
    applyLanguage('en');
    updateVrMenuPanel(false);
  }
}

function handleVrNavButtonClick(buttonId) {
  if (buttonId === 'back') {
    targetT = Math.max(0.025, targetT - 0.04);
  } else if (buttonId === 'reset') {
    resetCameraLookToCenter();
    showToast(tStr().toastLookReset);
  } else if (buttonId === 'fwd') {
    targetT = Math.min(0.955, targetT + 0.04);
  } else if (buttonId === 'pause') {
    if (tourIntroActive) {
      startGuidedTourFromIntro();
      return;
    }
    movementPaused = !movementPaused;
    const pBtn = document.getElementById('btn-search-pause');
    if (pBtn) pBtn.textContent = movementPaused ? tStr().searchResumeBtn : tStr().searchPauseBtn;
    if (currentStation && vrInfoPanelsEnabled) {
      updateVrSpatialPanel(currentStation, false);
    }
    updateVrNavBar(false);
  } else if (buttonId === 'panels') {
    vrInfoPanelsEnabled = !vrInfoPanelsEnabled;
    if (!vrInfoPanelsEnabled && vrPanelMesh && !tourIntroActive) {
      vrPanelMesh.visible = false;
    } else if (vrInfoPanelsEnabled && currentStation) {
      updateVrSpatialPanel(currentStation, true);
    }
    updateVrNavBar(false);
  } else if (buttonId === 'lang') {
    applyLanguage(currentLang === 'en' ? 'de' : 'en');
  } else if (buttonId === 'report') {
    if (isSearchMode() || isFindingsMode()) {
      finishSearchAndShowEvaluation();
    }
  } else if (buttonId === 'menu') {
    openMainMenu();
  }
}

function handleVrEvalButtonClick(buttonId) {
  if (buttonId === 'retry') {
    const restartMode = appMode === 'findings' ? 'findings' : 'search';
    vrEvalBoardMesh.visible = false;
    vrLaserDot.visible = false;
    startMode(restartMode);
  } else if (buttonId === 'exit_vr') {
    vrEvalBoardMesh.visible = false;
    vrLaserDot.visible = false;
    const xrSession = renderer.xr.getSession();
    if (xrSession) {
      xrSession.end().catch(() => {});
    }
    document.getElementById('eval-sheet').style.display = 'flex';
  } else if (buttonId === 'menu') {
    openMainMenu();
  }
}

function getActiveVrBoards() {
  const boards = [];
  if (vrMenuMesh?.visible) {
    boards.push({ mesh: vrMenuMesh, buttons: VR_MENU_BUTTONS, w: VR_MENU_W, h: VR_MENU_H, type: 'menu' });
  }
  if (vrEvalBoardMesh?.visible) {
    boards.push({
      mesh: vrEvalBoardMesh,
      buttons: isFindingsMode() ? VR_EVAL_BUTTONS.filter((b) => b.id !== 'retry') : VR_EVAL_BUTTONS,
      w: VR_EVAL_W,
      h: VR_EVAL_H,
      type: 'eval'
    });
  }
  if (vrPanelMesh?.visible && (tourIntroActive || currentStation)) {
    boards.push({
      mesh: vrPanelMesh,
      buttons: tourIntroActive ? VR_INTRO_BUTTONS : VR_PANEL_BUTTONS,
      w: VR_PANEL_W,
      h: VR_PANEL_H,
      type: 'panel'
    });
  }
  if (vrNavBarMesh?.visible) {
    const activeNavBtns = [
      VR_SPEED_SLIDER,
      ...(isSearchMode() || isFindingsMode()
        ? VR_NAV_BUTTONS
        : VR_NAV_BUTTONS.filter((b) => b.id !== 'report'))
    ];
    boards.push({ mesh: vrNavBarMesh, buttons: activeNavBtns, w: VR_NAV_W, h: VR_NAV_H, type: 'nav' });
  }
  return boards;
}

function updateVrUiHover() {
  if (!renderer.xr.isPresenting) {
    if (vrLaserDot) vrLaserDot.visible = false;
    return;
  }

  const boards = getActiveVrBoards();
  let closestHit = null;
  let hitBoardType = null;
  let newHoveredId = null;

  for (const ctrl of xrControllers) {
    const tempMatrix = new THREE.Matrix4().identity().extractRotation(ctrl.matrixWorld);
    raycaster.ray.origin.setFromMatrixPosition(ctrl.matrixWorld);
    raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix);

    if (draggingSliderCtrl === ctrl && vrNavBarMesh?.visible) {
      const dragHits = raycaster.intersectObject(vrNavBarMesh, false);
      if (dragHits.length > 0) {
        updateVrSpeedFromUv(dragHits[0].uv);
      }
    }

    let ctrlClosest = null;
    for (const b of boards) {
      const hits = raycaster.intersectObject(b.mesh, false);
      if (hits.length > 0 && (!ctrlClosest || hits[0].distance < ctrlClosest.hit.distance)) {
        ctrlClosest = { hit: hits[0], board: b };
      }
    }

    const pointerLine = ctrl.getObjectByName('xrPointerLine');
    if (ctrlClosest) {
      if (!closestHit || ctrlClosest.hit.distance < closestHit.distance) {
        closestHit = ctrlClosest.hit;
        hitBoardType = ctrlClosest.board.type;
        const btn = getButtonAtUv(
          ctrlClosest.hit.uv,
          ctrlClosest.board.buttons,
          ctrlClosest.board.w,
          ctrlClosest.board.h
        );
        newHoveredId = btn ? btn.id : null;
      }
      if (pointerLine) pointerLine.scale.z = ctrlClosest.hit.distance / 4.0;
    } else if (pointerLine) {
      pointerLine.scale.z = 1.0;
    }
  }

  if (closestHit) {
    vrLaserDot.position.copy(closestHit.point);
    vrLaserDot.visible = true;
  } else {
    vrLaserDot.visible = false;
  }

  const nextMenuHover = hitBoardType === 'menu' ? newHoveredId : null;
  if (nextMenuHover !== hoveredVrMenuButtonId) {
    hoveredVrMenuButtonId = nextMenuHover;
    if (vrMenuMesh?.visible) updateVrMenuPanel(false);
  }

  const nextEvalHover = hitBoardType === 'eval' ? newHoveredId : null;
  if (nextEvalHover !== hoveredEvalButtonId) {
    hoveredEvalButtonId = nextEvalHover;
    if (vrEvalBoardMesh?.visible) updateVrEvalBoard(false);
  }

  const nextPanelHover = hitBoardType === 'panel' ? newHoveredId : null;
  if (nextPanelHover !== hoveredVrButtonId) {
    hoveredVrButtonId = nextPanelHover;
    if (vrPanelMesh?.visible && (tourIntroActive || currentStation)) {
      updateVrSpatialPanel(currentStation, false);
    }
  }

  const nextNavHover = hitBoardType === 'nav' ? newHoveredId : null;
  if (nextNavHover !== hoveredVrNavButtonId) {
    hoveredVrNavButtonId = nextNavHover;
    if (vrNavBarMesh?.visible) updateVrNavBar(false);
  }
}

let xrNeedsInitialFloorSnap = false;

function setupXrSessionCentering() {
  renderer.xr.addEventListener('sessionstart', () => {
    camera.position.set(0, 0, 0);
    camera.rotation.set(0, 0, 0);
    xrNeedsInitialFloorSnap = true;
    if (!appMode) {
      splineT = 0.03;
      targetT = 0.03;
    }
    updateCameraOnSpline(splineT, 0.016, true);
    if (!appMode) {
      updateVrMenuPanel(true);
    } else if (tourIntroActive) {
      updateVrTourIntroPanel(true);
      updateVrNavBar(true);
    } else if (currentStation) {
      updateVrSpatialPanel(currentStation, true);
      updateVrNavBar(true);
    } else {
      updateVrNavBar(true);
    }
  });
}

function setupXrControllers() {
  for (let i = 0; i < 2; i++) {
    const ctrl = renderer.xr.getController(i);
    const lineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -4)
    ]);
    const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xfb7185 }));
    line.name = 'xrPointerLine';
    ctrl.add(line);

    if (i === 0 && vrMinimapTex) {
      const wristMap = new THREE.Mesh(
        new THREE.PlaneGeometry(0.16, 0.16),
        new THREE.MeshBasicMaterial({ map: vrMinimapTex })
      );
      wristMap.position.set(0.08, 0.05, -0.06);
      wristMap.rotation.x = -Math.PI * 0.35;
      ctrl.add(wristMap);
    }

    ctrl.addEventListener('selectstart', () => {
      const tempMatrix = new THREE.Matrix4().identity().extractRotation(ctrl.matrixWorld);
      raycaster.ray.origin.setFromMatrixPosition(ctrl.matrixWorld);
      raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix);

      if (vrMenuMesh?.visible) {
        const menuHits = raycaster.intersectObject(vrMenuMesh, false);
        if (menuHits.length > 0) {
          const btn = getButtonAtUv(menuHits[0].uv, VR_MENU_BUTTONS, VR_MENU_W, VR_MENU_H);
          if (btn) handleVrMenuButtonClick(btn.id);
        }
        return;
      }

      if (vrEvalBoardMesh?.visible) {
        const evalHits = raycaster.intersectObject(vrEvalBoardMesh, false);
        if (evalHits.length > 0) {
          const btns = isFindingsMode() ? VR_EVAL_BUTTONS.filter((b) => b.id !== 'retry') : VR_EVAL_BUTTONS;
          const btn = getButtonAtUv(evalHits[0].uv, btns, VR_EVAL_W, VR_EVAL_H);
          if (btn) handleVrEvalButtonClick(btn.id);
        }
        return;
      }

      if (vrPanelMesh?.visible) {
        const panelHits = raycaster.intersectObject(vrPanelMesh, false);
        if (panelHits.length > 0) {
          const btns = tourIntroActive ? VR_INTRO_BUTTONS : VR_PANEL_BUTTONS;
          const btn = getButtonAtUv(panelHits[0].uv, btns, VR_PANEL_W, VR_PANEL_H);
          if (btn) handleVrPanelButtonClick(btn.id);
          return;
        }
      }

      if (vrNavBarMesh?.visible) {
        const navHits = raycaster.intersectObject(vrNavBarMesh, false);
        if (navHits.length > 0) {
          const activeNavBtns = [
            VR_SPEED_SLIDER,
            ...(isSearchMode() || isFindingsMode()
              ? VR_NAV_BUTTONS
              : VR_NAV_BUTTONS.filter((b) => b.id !== 'report'))
          ];
          const btn = getButtonAtUv(navHits[0].uv, activeNavBtns, VR_NAV_W, VR_NAV_H);
          if (btn) {
            if (btn.id === 'speed_slider') {
              draggingSliderCtrl = ctrl;
              updateVrSpeedFromUv(navHits[0].uv);
            } else {
              handleVrNavButtonClick(btn.id);
            }
          }
          return;
        }
      }

      if (isSearchMode()) {
        attemptSpotPolyp();
      }
    });

    ctrl.addEventListener('selectend', () => {
      if (draggingSliderCtrl === ctrl) {
        draggingSliderCtrl = null;
        updateVrNavBar(false);
      }
    });

    cameraRig.add(ctrl);
    xrControllers.push(ctrl);
  }
}

function sampleSplinePose(t) {
  const clamped = Math.max(0.025, Math.min(0.955, t));
  const frames = Array.isArray(core?.centerline) ? core.centerline : [];
  if (frames.length === 0) {
    return {
      clamped,
      pos: new THREE.Vector3(0, 0, 0),
      quat: new THREE.Quaternion()
    };
  }
  const fIdx = clamped * (frames.length - 1);
  const i0 = Math.max(0, Math.min(frames.length - 1, Math.floor(fIdx)));
  const i1 = Math.min(frames.length - 1, i0 + 1);
  const frac = fIdx - i0;

  const fr0 = frames[i0] || frames[0];
  const fr1 = frames[i1] || fr0;

  const p0 = new THREE.Vector3(...(fr0.pos || [0, 0, 0]));
  const p1 = new THREE.Vector3(...(fr1.pos || p0.toArray()));
  const pos = p0.lerp(p1, frac);

  const tan0 = new THREE.Vector3(...(fr0.tangent || [0, 0, -1]));
  const tan1 = new THREE.Vector3(...(fr1.tangent || tan0.toArray()));
  const tangent = tan0.lerp(tan1, frac).normalize();

  const bin0 = new THREE.Vector3(...(fr0.binormal || [0, 1, 0]));
  const bin1 = new THREE.Vector3(...(fr1.binormal || bin0.toArray()));
  const smoothUp = bin0.lerp(bin1, frac).normalize();

  const lookTarget = pos.clone().add(tangent);
  const m = new THREE.Matrix4().lookAt(pos, lookTarget, smoothUp);
  const quat = new THREE.Quaternion().setFromRotationMatrix(m);

  return { clamped, pos, quat };
}

function aimCameraAtStation(station, viewT) {
  if (station.key === 'terminal_ileum' || station.id === 9) {
    // Im terminalen Ileum geradeaus auf die samtige Dünndarmschleimhaut schauen
    targetYaw = 0;
    targetPitch = 0;
    autoAlignActive = true;
    return;
  }

  const { pos: rigPos, quat: rigQuat } = sampleSplinePose(viewT);
  const focusPoint = new THREE.Vector3(...station.worldPos);
  const inNorm = new THREE.Vector3(...station.inwardNormal);

  if (station.category === 'stenosing_carcinoma') {
    // Blick leicht zentral auf den zirkulaeren Stenosering richten
    focusPoint.addScaledVector(inNorm, 1.15);
  } else if (station.key === 'pedunculated') {
    focusPoint.addScaledVector(inNorm, 0.65);
  } else if (station.category === 'carcinoma' || station.category === 'rectal_carcinoma' || station.category === 'polyp_carpet') {
    focusPoint.addScaledVector(inNorm, 0.25);
  }

  const localDir = focusPoint
    .sub(rigPos)
    .applyQuaternion(rigQuat.clone().invert())
    .normalize();

  targetYaw = Math.atan2(-localDir.x, -localDir.z);
  const rawPitch = Math.asin(THREE.MathUtils.clamp(localDir.y, -0.98, 0.98));
  targetPitch = THREE.MathUtils.clamp(rawPitch, -1.2, 1.2);
  autoAlignActive = true;
}

function focusCurrentStation() {
  if (!currentStation) return;

  const leadOffset = currentStation.category === 'stenosing_carcinoma' ? 0.036 : currentStation.category === 'rectal_carcinoma' ? 0.032 : 0.024;
  const optimalT = Math.max(0.02, currentStation.t - leadOffset);
  if (Math.abs(splineT - optimalT) > 0.012) {
    targetT = optimalT;
    if (appMode === 'tour') movementPaused = true;
  }

  if (renderer.xr.isPresenting) {
    updateVrSpatialPanel(currentStation, true);
    updateVrFocusRing(currentStation);
    showToast(tStr().toastCenteredRing);
  } else {
    aimCameraAtStation(currentStation, optimalT);
  }
}

function advanceToNextStation() {
  audioGuide.stop();
  movementPaused = false;
  hoveredVrButtonId = null;
  if (vrPanelMesh && !tourIntroActive) {
    vrPanelMesh.visible = false;
  }
  resetCameraLookToCenter();

  const next = core.anchors.find((a) => !visitedTourStationIds.has(a.id) && a.t > splineT + 0.02);
  if (next) {
    targetT = Math.min(0.955, splineT + 0.05);
  } else {
    targetT = 0.955;
    showToast(tStr().toastEndReached);
  }
}

function resetCameraLookToCenter() {
  targetYaw = 0;
  targetPitch = 0;
  autoAlignActive = true;
}

function shortestAngleDelta(from, to) {
  let d = (to - from + Math.PI) % (Math.PI * 2);
  if (d < 0) d += Math.PI * 2;
  return d - Math.PI;
}

function updateCameraOnSpline(t, dt, instant = false) {
  const { clamped, pos, quat } = sampleSplinePose(t);
  cameraRig.position.copy(pos);

  if (instant) {
    cameraRig.quaternion.copy(quat);
  } else {
    const rigBlend = 1 - Math.exp(-5.5 * dt);
    cameraRig.quaternion.slerp(quat, rigBlend);
  }

  if (!renderer.xr.isPresenting) {
    if (autoAlignActive && !isDragging) {
      const lookBlend = instant ? 1.0 : 1 - Math.exp(-4.2 * dt);
      yaw += shortestAngleDelta(yaw, targetYaw) * lookBlend;
      pitch += (targetPitch - pitch) * lookBlend;

      if (
        Math.abs(shortestAngleDelta(yaw, targetYaw)) < 0.002 &&
        Math.abs(targetPitch - pitch) < 0.002
      ) {
        yaw = targetYaw;
        pitch = targetPitch;
      }
    }

    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
  }

  document.getElementById('progress-fill').style.width = `${Math.round(clamped * 100)}%`;
  const curCm = cmForT(clamped);
  document.getElementById('minimap-cm').textContent = `${curCm} cm`;
  if (!currentStation) {
    document.getElementById('segment-label').textContent = `${segmentNameForT(clamped)} · ${curCm} cm`;
  }

  if (isSearchMode() || isFindingsMode()) {
    checkSearchProgress(clamped);
  } else if (appMode === 'tour' || appMode === 'free') {
    checkTeachingStations(clamped);
  }
}

function checkTeachingStations(t) {
  if (tourIntroActive) return;

  const nearest = core.anchors.find((a) => {
    const leadOffset = a.category === 'stenosing_carcinoma' ? 0.036 : a.category === 'rectal_carcinoma' ? 0.032 : 0.024;
    if (appMode === 'tour') {
      const stopT = Math.max(0.02, a.t - leadOffset);
      return !visitedTourStationIds.has(a.id) && t >= stopT && t <= a.t + 0.02;
    }
    return Math.abs(a.t - t) < 0.030;
  });

  if (nearest && currentStation?.id !== nearest.id) {
    const leadOffset = nearest.category === 'stenosing_carcinoma' ? 0.036 : nearest.category === 'rectal_carcinoma' ? 0.032 : 0.024;
    currentStation = nearest;
    hoveredVrButtonId = null;
    discoveredIds.add(nearest.id);
    document.getElementById('score-label').textContent = tStr().stationsCount(discoveredIds.size, core.anchors.length);
    document.getElementById('segment-label').textContent = `${nearest.segment} · ${cmForT(t)} cm`;

    if (appMode === 'tour') {
      const stopT = Math.max(0.02, nearest.t - leadOffset);
      visitedTourStationIds.add(nearest.id);
      targetT = stopT;
      movementPaused = true;
      aimCameraAtStation(nearest, stopT);
    }

    openStationCard(nearest);

    // Audiokommentar automatisch abspielen, sofern auf der Startseite eingeschaltet
    if (audioGuide.enabled) {
      audioGuide.playStation(nearest, currentLang);
    }
  } else if (!nearest && currentStation && Math.abs(currentStation.t - t) > 0.055) {
    audioGuide.stop();
    currentStation = null;
    hoveredVrButtonId = null;
    document.getElementById('info-card').style.display = 'none';
    vrPanelMesh.visible = false;
    vrLaserDot.visible = false;
    vrFocusRing.visible = false;
  }
}

// --- POLYPENSUCHE: OFFSCREEN-FOTOS (2D & VR-SICHER), ERKENNUNG & AUSWERTUNG ---
function captureAllPolypPhotos() {
  polypPhotos.clear();
  polypPhotoCanvases.clear();

  const width = 320;
  const height = 240;
  const rt = new THREE.WebGLRenderTarget(width, height, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    colorSpace: THREE.SRGBColorSpace
  });

  const photoCam = new THREE.PerspectiveCamera(58, width / height, 0.05, 80);
  const photoLight = new THREE.PointLight(0xfff3eb, 4.8, 14, 1.35);
  photoCam.add(photoLight);
  scene.add(photoCam);

  const prevXrEnabled = renderer.xr.enabled;
  const prevTarget = renderer.getRenderTarget();
  renderer.xr.enabled = false;

  const pixelBuffer = new Uint8Array(width * height * 4);
  const rowBytes = width * 4;

  for (const polyp of core.anchors) {
    const viewOffset = polyp.category === 'stenosing_carcinoma' ? 0.038 : 0.022;
    const viewT = Math.max(0.012, polyp.t - viewOffset);
    const { pos } = sampleSplinePose(viewT);
    photoCam.position.copy(pos);

    const lift = polyp.category === 'diverticula'
      ? -0.05
      : polyp.category === 'stenosing_carcinoma'
        ? 1.15
        : (polyp.category === 'carcinoma' || polyp.category === 'rectal_carcinoma' || polyp.category === 'polyp_carpet')
          ? 0.22
          : polyp.sizeMm >= 8.5 ? 0.35 : 0.12;
    const target = new THREE.Vector3(...polyp.worldPos).addScaledVector(
      new THREE.Vector3(...polyp.inwardNormal),
      lift
    );
    photoCam.lookAt(target);
    photoCam.updateMatrixWorld(true);

    renderer.setRenderTarget(rt);
    renderer.clear();
    renderer.render(scene, photoCam);
    renderer.readRenderTargetPixels(rt, 0, 0, width, height, pixelBuffer);

    const snapCanvas = document.createElement('canvas');
    snapCanvas.width = width;
    snapCanvas.height = height;
    const snapCtx = snapCanvas.getContext('2d');
    const imgData = snapCtx.createImageData(width, height);

    for (let y = 0; y < height; y++) {
      const srcOffset = (height - 1 - y) * rowBytes;
      const dstOffset = y * rowBytes;
      imgData.data.set(pixelBuffer.subarray(srcOffset, srcOffset + rowBytes), dstOffset);
    }
    snapCtx.putImageData(imgData, 0, 0);

    polypPhotoCanvases.set(polyp.id, snapCanvas);
    polypPhotos.set(polyp.id, snapCanvas.toDataURL('image/jpeg', 0.86));
  }

  renderer.setRenderTarget(prevTarget);
  renderer.xr.enabled = prevXrEnabled;
  scene.remove(photoCam);
  rt.dispose();
}

function attemptSpotPolyp() {
  if (!isSearchMode() || searchCompleted) return;

  const camPos = new THREE.Vector3();
  const camDir = new THREE.Vector3();
  camera.getWorldPosition(camPos);
  camera.getWorldDirection(camDir);

  let bestPolyp = null;
  let bestScore = Infinity;

  for (const polyp of core.anchors) {
    if (discoveredIds.has(polyp.id)) continue;

    const dtAlong = polyp.t - splineT;
    if (dtAlong < -0.016 || dtAlong > 0.088) continue;

    const target = new THREE.Vector3(...polyp.worldPos).addScaledVector(
      new THREE.Vector3(...polyp.inwardNormal),
      0.22
    );
    const toPolyp = target.clone().sub(camPos);
    const dist = toPolyp.length();
    if (dist > 9.5) continue;

    const alignment = camDir.dot(toPolyp.normalize());
    if (alignment > 0.28 && dist < bestScore) {
      bestScore = dist;
      bestPolyp = polyp;
    }
  }

  if (bestPolyp) {
    discoveredIds.add(bestPolyp.id);
    document.getElementById('score-label').textContent =
      tStr().spottedCount(discoveredIds.size, core.anchors.length);
    updateVrFocusRing(bestPolyp, 0x10b981);
    showToast(tStr().toastSpotted(bestPolyp.id, bestPolyp.sizeMm));
  } else {
    showToast(tStr().toastNoPolyp);
  }
}

// Fasst im Befund-Modus alle Divertikel zu einer einzigen repräsentativen Foto-Karte
// ("Blande Sigmadivertikulose") zusammen und listet danach alle weiteren Befunde mit Höhenangabe auf
function buildReportDisplayItems(anchors) {
  const s = tStr();
  const items = [];
  const diverticula = anchors.filter((a) => a.category === 'diverticula');
  if (diverticula.length > 0) {
    const repDiv = diverticula.reduce(
      (best, cur) => (cur.sizeMm > best.sizeMm ? cur : best),
      diverticula[0]
    );
    const minCm = Math.min(...diverticula.map((d) => d.heightCm ?? cmForT(d.t)));
    const maxCm = Math.max(...diverticula.map((d) => d.heightCm ?? cmForT(d.t)));
    const rangeLabel = s.heightRangeCm(minCm, maxCm);
    items.push({
      ...repDiv,
      segment: s.reportDisplaySigma,
      heightLabel: rangeLabel,
      morphLabel: s.reportDisplayDivMorph,
      reportMeta: s.reportDisplayDivMeta
    });
  }

  for (const a of anchors) {
    if (a.category === 'diverticula') continue;
    const cm = a.heightCm ?? cmForT(a.t);
    let meta = `${a.morphLabel} · Ø ${a.sizeMm.toFixed(1)} mm`;
    if (a.category === 'stenosing_carcinoma') {
      meta = s.reportDisplayStenosingMeta;
    } else if (a.category === 'polyp_carpet') {
      meta = s.reportDisplayCarpetMeta(a.sizeMm);
    }
    items.push({
      ...a,
      heightCm: cm,
      heightLabel: s.heightAtCm(cm),
      reportMeta: meta
    });
  }
  return items;
}

function generateFindingsReportText(anchors) {
  const s = tStr();
  const diverticula = anchors.filter((a) => a.category === 'diverticula');
  const polyps = anchors.filter((a) => a.category === 'polyp');
  const carpets = anchors.filter((a) => a.category === 'polyp_carpet');
  const rectalCarcs = anchors.filter((a) => a.category === 'rectal_carcinoma');
  const colonCarcs = anchors.filter((a) => a.category === 'carcinoma');
  const stenosingCarcs = anchors.filter((a) => a.category === 'stenosing_carcinoma');

  const lines = [];
  lines.push(s.reportTitle);
  lines.push(s.reportExtent);
  lines.push('');

  if (rectalCarcs.length > 0) {
    const rc = rectalCarcs[0];
    const cm = rc.heightCm ?? cmForT(rc.t);
    lines.push(s.reportRectumCarc(cm, rc.sizeMm));
  } else {
    lines.push(s.reportRectumNormal);
  }

  if (diverticula.length > 0) {
    const minCm = Math.min(...diverticula.map((d) => d.heightCm ?? cmForT(d.t)));
    const maxCm = Math.max(...diverticula.map((d) => d.heightCm ?? cmForT(d.t)));
    lines.push(s.reportDiverticula(minCm, maxCm));
  } else {
    lines.push(s.reportDiverticulaNone);
  }

  for (const cp of carpets) {
    const cm = cp.heightCm ?? cmForT(cp.t);
    lines.push(s.reportCarpet(cp.segment, cm, cp.sizeMm));
  }

  if (polyps.length > 0) {
    lines.push(s.reportPolypsHeader(polyps.length));
    polyps.forEach((p, idx) => {
      const cm = p.heightCm ?? cmForT(p.t);
      lines.push(s.reportPolypItem(idx + 1, p.segment, cm, p.morphLabel.toLowerCase(), p.sizeMm));
    });
  } else {
    lines.push(s.reportPolypsNone);
  }

  for (const cc of colonCarcs) {
    const cm = cc.heightCm ?? cmForT(cc.t);
    lines.push(s.reportColonCarc(cc.segment, cm, cc.sizeMm));
  }
  for (const sc of stenosingCarcs) {
    const cm = sc.heightCm ?? cmForT(sc.t);
    lines.push(s.reportStenosingCarc(sc.segment, cm, sc.sizeMm));
  }

  lines.push('');
  const summaryParts = [];
  for (const rc of rectalCarcs) {
    summaryParts.push(s.reportSummaryRectal(rc.heightCm ?? cmForT(rc.t)));
  }
  for (const cc of colonCarcs) {
    summaryParts.push(s.reportSummaryColonCarc(cc.segment, cc.heightCm ?? cmForT(cc.t)));
  }
  for (const sc of stenosingCarcs) {
    summaryParts.push(s.reportSummaryStenosing(sc.segment, sc.heightCm ?? cmForT(sc.t)));
  }
  for (const cp of carpets) {
    summaryParts.push(s.reportSummaryCarpet(cp.segment, cp.heightCm ?? cmForT(cp.t)));
  }
  if (polyps.length > 0) {
    const heights = polyps.map((p) => `${p.heightCm ?? cmForT(p.t)} cm`).join(', ');
    summaryParts.push(s.reportSummaryPolyps(polyps.length, heights));
  }
  if (diverticula.length > 0) {
    summaryParts.push(s.reportSummaryDiverticula);
  }

  lines.push(`${s.reportSummaryPrefix}: ${summaryParts.join('; ')}.`);
  return lines.join('\n');
}

function checkSearchProgress(t) {
  if (searchCompleted) return;
  if (t >= 0.945) {
    finishSearchAndShowEvaluation();
  }
}

function finishSearchAndShowEvaluation() {
  searchCompleted = true;
  movementPaused = true;
  hoveredEvalButtonId = null;

  const total = core.anchors.length;
  const foundCount = discoveredIds.size;
  const isFindings = isFindingsMode();

  const s = tStr();
  const retryBtn = document.getElementById('btn-eval-retry');
  if (retryBtn) {
    if (isFindings) {
      retryBtn.style.display = 'none';
    } else {
      retryBtn.style.display = 'inline-flex';
      retryBtn.textContent = s.evalRetryBtn;
    }
  }

  const headline = document.getElementById('eval-headline');
  if (isFindings) {
    headline.textContent = s.headlineFindings;
    headline.classList.remove('perfect');
  } else if (foundCount === total) {
    headline.textContent = s.headlineAllFound;
    headline.classList.add('perfect');
  } else {
    headline.textContent = s.headlineSomeFound(foundCount, total);
    headline.classList.remove('perfect');
  }

  document.getElementById('eval-subline').textContent = isFindings
    ? s.evalSublineFindings
    : s.evalSublineSearch(foundCount, total);

  const reportBox = document.getElementById('eval-report-box');
  const reportTextEl = document.getElementById('eval-report-text');
  if (isFindings && reportBox && reportTextEl) {
    reportTextEl.textContent = generateFindingsReportText(core.anchors);
    reportBox.style.display = 'block';
  } else if (reportBox) {
    reportBox.style.display = 'none';
  }

  const displayItems = isFindings ? buildReportDisplayItems(core.anchors) : core.anchors;
  const mapDiscoveredSet = isFindings
    ? new Set(displayItems.map((item) => item.id))
    : discoveredIds;

  evalMinimap.renderSearchEvaluation(displayItems, mapDiscoveredSet, null);

  const legendRow = document.querySelector('#eval-sheet .legend-row');
  if (legendRow) {
    legendRow.style.display = isFindings ? 'none' : 'flex';
  }

  const grid = document.getElementById('eval-photo-grid');
  grid.innerHTML = '';

  displayItems.forEach((item, idx) => {
    const isFound = discoveredIds.has(item.id);
    const card = document.createElement('div');
    card.className = isFindings
      ? 'photo-card'
      : `photo-card ${isFound ? 'found' : 'missed'}`;

    const photoUrl = polypPhotos.get(item.id) || '';
    const displayNum = isFindings ? idx + 1 : item.id;
    const statusPillHtml = isFindings
      ? ''
      : `<span class="status-pill ${isFound ? 'found' : 'missed'}">${isFound ? s.statusFound : s.statusMissed}</span>`;
    const cmBadge = item.heightLabel || s.heightAtCm(item.heightCm ?? cmForT(item.t));
    const metaSubtitle = item.reportMeta || `${item.morphLabel} · Ø ${item.sizeMm.toFixed(1)} mm`;

    card.innerHTML = `
      <div class="photo-thumb-wrap">
        ${photoUrl ? `<img src="${photoUrl}" alt="${item.morphLabel} #${displayNum}" />` : ''}
        <span class="photo-index">#${displayNum}</span>
        ${statusPillHtml}
      </div>
      <div class="photo-meta">
        <strong>${item.segment} · ${cmBadge}</strong>
        <span>${metaSubtitle}</span>
      </div>
    `;

    card.addEventListener('mouseenter', () => {
      evalMinimap.renderSearchEvaluation(displayItems, mapDiscoveredSet, item.id);
    });
    card.addEventListener('mouseleave', () => {
      evalMinimap.renderSearchEvaluation(displayItems, mapDiscoveredSet, null);
    });

    grid.appendChild(card);
  });

  if (renderer.xr.isPresenting) {
    targetT = 0.942;
    vrFocusRing.visible = false;
    updateVrEvalBoard(true);
  } else {
    document.getElementById('eval-sheet').style.display = 'flex';
  }
}

function openStationCard(station) {
  const localizedMeta = station?.id ? getTeachingMetadata(station.id) : null;
  if (localizedMeta) {
    station = { ...station, ...localizedMeta };
    currentStation = station;
  }
  const card = document.getElementById('info-card');
  card.style.display = 'block';
  card.classList.remove('mobile-expanded');
  const mobToggle = document.getElementById('mobile-card-toggle');
  if (mobToggle) {
    mobToggle.setAttribute('aria-expanded', 'false');
    mobToggle.textContent = tStr().mobileToggleExpand;
  }
  document.getElementById('card-segment').textContent = station.segment;
  document.getElementById('card-title').textContent = station.title;
  document.getElementById('card-sub').textContent = station.subtitle;
  document.getElementById('card-size').textContent = `${tStr().comparisonPrefix}: ${station.everydayComparison}`;
  document.getElementById('card-desc').textContent = station.laymanText;

  const photoWrap = document.getElementById('card-photo-wrap');
  const photoImg = document.getElementById('card-photo');
  const refPhoto = mucosaMatSet?.getReferencePhoto(station.key);
  if (refPhoto && photoWrap && photoImg) {
    photoImg.src = refPhoto.url;
    photoWrap.style.display = 'block';
  } else if (photoWrap) {
    photoWrap.style.display = 'none';
  }

  updateVrSpatialPanel(station, true);
  updateVrFocusRing(station);
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.opacity = '1';
  clearTimeout(el._timer);
  el._timer = setTimeout(() => { el.style.opacity = '0'; }, 2800);
}

function openMainMenu() {
  audioGuide.stop();
  appMode = null;
  movementPaused = true;
  tourIntroActive = false;
  if (vrEvalBoardMesh) vrEvalBoardMesh.visible = false;
  if (vrPanelMesh) vrPanelMesh.visible = false;
  if (vrNavBarMesh) vrNavBarMesh.visible = false;
  if (vrLaserDot) vrLaserDot.visible = false;

  const xrSession = renderer.xr.getSession();
  if (xrSession) {
    xrSession.end().catch(() => {});
  }

  document.getElementById('tour-intro-card').style.display = 'none';
  document.getElementById('eval-sheet').style.display = 'none';
  document.getElementById('hud').style.display = 'none';
  document.getElementById('menu-screen').style.display = 'flex';
}

function setupUiEvents() {
  const btnLangDe = document.getElementById('btn-lang-de');
  const btnLangEn = document.getElementById('btn-lang-en');
  if (btnLangDe) btnLangDe.onclick = () => applyLanguage('de');
  if (btnLangEn) btnLangEn.onclick = () => applyLanguage('en');

  document.getElementById('btn-mode-tour').onclick = () => startMode('tour');
  document.getElementById('btn-mode-free').onclick = () => startMode('free');
  document.getElementById('btn-mode-search').onclick = () => startMode('search');
  document.getElementById('btn-mode-findings').onclick = () => startMode('findings');
  document.getElementById('btn-open-menu').onclick = () => openMainMenu();

  const toggleRealTex = document.getElementById('toggle-real-textures');
  if (toggleRealTex) {
    toggleRealTex.addEventListener('change', () => {
      const enabled = toggleRealTex.checked;
      localStorage.setItem('coloview_real_textures', enabled ? '1' : '0');
      if (mucosaMatSet) {
        mucosaMatSet.setRealTexturingEnabled(enabled);
        updateTextureToggleStatus();
      }
    });
  }

  const toggleAudioEl = document.getElementById('toggle-audio-guide');
  if (toggleAudioEl) {
    toggleAudioEl.addEventListener('change', () => {
      const enabled = toggleAudioEl.checked;
      localStorage.setItem('coloview_audio_enabled', enabled ? '1' : '0');
      audioGuide.setEnabled(enabled);
      updateAudioToggleStatus();
    });
  }

  const btnStartGuidedTour = document.getElementById('btn-start-guided-tour');
  if (btnStartGuidedTour) {
    btnStartGuidedTour.onclick = () => startGuidedTourFromIntro();
  }

  document.getElementById('btn-open-info').onclick = () => {
    document.getElementById('info-modal').style.display = 'flex';
  };
  document.getElementById('btn-close-info').onclick = () => {
    document.getElementById('info-modal').style.display = 'none';
  };
  document.getElementById('btn-reveal-email').onclick = (e) => {
    if (!e.isTrusted) return;
    revealEncryptedContact(document.getElementById('email-reveal-area'));
  };

  document.getElementById('btn-eval-retry').onclick = () => {
    const restartMode = appMode === 'findings' ? 'findings' : 'search';
    document.getElementById('eval-sheet').style.display = 'none';
    startMode(restartMode);
  };
  document.getElementById('btn-eval-menu').onclick = () => openMainMenu();
  document.getElementById('btn-finish-search').onclick = () => finishSearchAndShowEvaluation();
  document.getElementById('btn-search-pause').onclick = (e) => {
    movementPaused = !movementPaused;
    e.target.textContent = movementPaused ? tStr().searchResumeBtn : tStr().searchPauseBtn;
  };
  document.getElementById('btn-search-back').onclick = () => {
    targetT = Math.max(0.02, targetT - 0.04);
  };
  document.getElementById('btn-search-fwd').onclick = () => {
    targetT = Math.min(0.955, targetT + 0.04);
  };
  document.getElementById('btn-search-center').onclick = () => resetCameraLookToCenter();

  const btnCopyReport = document.getElementById('btn-copy-report');
  if (btnCopyReport) {
    btnCopyReport.onclick = async () => {
      const txt = document.getElementById('eval-report-text')?.textContent || '';
      if (!txt) return;
      try {
        await navigator.clipboard.writeText(txt);
        showToast(tStr().toastCopied);
      } catch {
        showToast(tStr().toastCopyHint);
      }
    };
  }

  const mobToggle = document.getElementById('mobile-card-toggle');
  if (mobToggle) {
    mobToggle.onclick = (e) => {
      e.stopPropagation();
      const card = document.getElementById('info-card');
      const expanded = card.classList.toggle('mobile-expanded');
      mobToggle.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      mobToggle.textContent = expanded ? tStr().mobileToggleCollapse : tStr().mobileToggleExpand;
    };
  }

  document.getElementById('btn-focus-finding').onclick = () => focusCurrentStation();
  document.getElementById('btn-next-station').onclick = () => advanceToNextStation();

  document.getElementById('btn-step-back').onclick = () => {
    movementPaused = false;
    resetCameraLookToCenter();
    targetT = Math.max(0.02, targetT - 0.04);
  };
  document.getElementById('btn-reset-view').onclick = () => resetCameraLookToCenter();
  document.getElementById('btn-step-fwd').onclick = () => {
    movementPaused = false;
    resetCameraLookToCenter();
    targetT = Math.min(0.955, targetT + 0.04);
  };

  window.addEventListener('resize', () => {
    if (!camera || !renderer) return;
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
}

function setupRendererEvents() {
  const dom = renderer.domElement;
  dom.addEventListener('mousedown', (e) => {
    isDragging = true;
    autoAlignActive = false;
    pointerDownPos = { x: e.clientX, y: e.clientY };
    prevMouse = { x: e.clientX, y: e.clientY };
  });
  window.addEventListener('mouseup', (e) => {
    if (isDragging && !renderer.xr.isPresenting) {
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved < 6 && isSearchMode()) {
        attemptSpotPolyp();
      }
    }
    isDragging = false;
  });
  window.addEventListener('mousemove', (e) => {
    if (!isDragging || renderer.xr.isPresenting) return;
    yaw -= (e.clientX - prevMouse.x) * 0.004;
    pitch = Math.max(-1.2, Math.min(1.2, pitch - (e.clientY - prevMouse.y) * 0.004));
    prevMouse = { x: e.clientX, y: e.clientY };
  });

  window.addEventListener('wheel', (e) => {
    if (!appMode || appMode === 'search' || tourIntroActive) return;
    if (appMode !== 'findings' && movementPaused) {
      movementPaused = false;
      resetCameraLookToCenter();
    }
    targetT = Math.max(0.02, Math.min(0.955, targetT + e.deltaY * 0.00018));
  });

  window.addEventListener('keydown', (e) => {
    if (!appMode || tourIntroActive) return;
    if (isSearchMode()) {
      if (e.code === 'Space') {
        e.preventDefault();
        attemptSpotPolyp();
      }
      return;
    }
    if (isFindingsMode() && (e.key === 'p' || e.key === 'P')) {
      movementPaused = !movementPaused;
      document.getElementById('btn-search-pause').textContent = movementPaused ? tStr().searchResumeBtn : tStr().searchPauseBtn;
      return;
    }
    if (e.key === 'w' || e.key === 'ArrowUp') {
      if (appMode !== 'findings' && movementPaused) { movementPaused = false; resetCameraLookToCenter(); }
      targetT = Math.min(0.955, targetT + 0.015);
    }
    if (e.key === 's' || e.key === 'ArrowDown') {
      if (appMode !== 'findings' && movementPaused) { movementPaused = false; resetCameraLookToCenter(); }
      targetT = Math.max(0.02, targetT - 0.015);
    }
  });

}

async function startMode(mode) {
  if (!core && initReadyPromise) {
    try {
      await initReadyPromise;
    } catch {
      // Fehler wird unten angezeigt
    }
  }
  if (!core) {
    const badge = document.getElementById('engine-badge');
    if (badge) {
      badge.textContent = initErrorMessage
        ? tStr().engineLoadError(initErrorMessage)
        : tStr().engineFallbackError;
    }
    return;
  }
  audioGuide.stop();
  appMode = mode;
  splineT = 0.025;
  targetT = 0.025;
  movementPaused = false;
  currentStation = null;
  hoveredVrButtonId = null;
  hoveredEvalButtonId = null;
  searchCompleted = false;
  discoveredIds.clear();
  visitedTourStationIds.clear();
  yaw = 0;
  pitch = 0;
  targetYaw = 0;
  targetPitch = 0;
  autoAlignActive = false;

  tourIntroActive = (mode === 'tour');
  document.getElementById('info-card').style.display = 'none';
  document.getElementById('tour-intro-card').style.display = tourIntroActive ? 'block' : 'none';
  if (vrMenuMesh) vrMenuMesh.visible = false;
  vrPanelMesh.visible = false;
  if (vrNavBarMesh) vrNavBarMesh.visible = false;
  if (vrEvalBoardMesh) vrEvalBoardMesh.visible = false;
  vrFocusRing.visible = false;

  if (mode === 'search' || mode === 'findings') {
    const seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
    if (mode === 'findings') {
      core.buildFindingsMode(seed);
    } else {
      core.buildSearchMode(seed);
    }
    rebuildSceneMeshes();
    minimap.setLocale(currentLang);
  minimap.setAnchors(core.anchors);
    evalMinimap.setLocale(currentLang);
  evalMinimap.setAnchors(core.anchors);
    captureAllPolypPhotos();

    const s = tStr();
    const isFindings = mode === 'findings';
    document.getElementById('hud-mode-name').textContent = isFindings ? s.modeFindingsTitle : s.modeSearchTitle;
    document.getElementById('score-label').textContent = isFindings
      ? s.freeInvestigation
      : s.spottedCount(0, core.anchors.length);
    document.getElementById('nav-toolbar').style.display = 'none';
    document.getElementById('search-banner').style.display = 'flex';
    document.getElementById('search-banner-hint').innerHTML = isFindings
      ? s.findingsBannerHint
      : s.searchBannerHint;
    document.getElementById('btn-search-back').style.display = isFindings ? 'inline-block' : 'none';
    document.getElementById('btn-search-center').style.display = isFindings ? 'inline-block' : 'none';
    document.getElementById('btn-search-fwd').style.display = isFindings ? 'inline-block' : 'none';
    document.getElementById('btn-finish-search').textContent = isFindings ? s.findingsReportBtn : s.searchEvalBtn;
    document.getElementById('btn-search-pause').textContent = s.searchPauseBtn;
  } else {
    const s = tStr();
    core.buildTeachingMode();
    rebuildSceneMeshes();
    minimap.setLocale(currentLang);
    minimap.setAnchors(core.anchors);

    document.getElementById('hud-mode-name').textContent =
      mode === 'tour' ? s.modeTourTitle : s.modeFreeTitle;
    document.getElementById('score-label').textContent = s.stationsCount(0, core.anchors.length);
    document.getElementById('nav-toolbar').style.display = 'flex';
    document.getElementById('search-banner').style.display = 'none';

    if (tourIntroActive) {
      movementPaused = true;
      updateVrTourIntroPanel(true);
      if (audioGuide.enabled) {
        audioGuide.playIntro(currentLang);
      }
    }
  }

  document.getElementById('menu-screen').style.display = 'none';
  document.getElementById('eval-sheet').style.display = 'none';
  document.getElementById('hud').style.display = 'block';
  updateCameraOnSpline(splineT, 0.016, true);
  if (renderer.xr.isPresenting) {

    if (tourIntroActive) {
      updateVrTourIntroPanel(true);
    }
    updateVrNavBar(true);
  }
}

function handleQuestInput(dt) {
  const session = renderer.xr.getSession();
  if (!session) return;

  for (let idx = 0; idx < session.inputSources.length; idx++) {
    const src = session.inputSources[idx];
    const gp = src.gamepad;
    if (!gp) continue;

    if (appMode !== 'search' && gp.axes.length >= 4) {
      const stickY = gp.axes[3];
      if (Math.abs(stickY) > 0.15 && !tourIntroActive) {
        if (appMode !== 'findings') movementPaused = false;
        targetT = Math.max(0.025, Math.min(0.955, targetT - stickY * dt * 0.12 * vrSpeedFactor));
      }
    }

    if (isSearchMode() && !searchCompleted) {
      const prev = prevGamepadButtons.get(idx) || [];
      for (let b = 0; b < gp.buttons.length; b++) {
        const pressed = gp.buttons[b]?.pressed || false;
        if (pressed && !prev[b]) {
          attemptSpotPolyp();
        }
        prev[b] = pressed;
      }
      prevGamepadButtons.set(idx, prev);
    }
  }
}

let lastTime = performance.now();
function animate(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  handleQuestInput(dt);

  const speedMult = renderer.xr.isPresenting ? vrSpeedFactor : 1.0;

  if (appMode === 'tour' && !movementPaused) {
    targetT = Math.min(0.955, targetT + dt * 0.026 * speedMult);
  } else if ((isSearchMode() || isFindingsMode()) && !movementPaused && !searchCompleted) {
    targetT = Math.min(0.955, targetT + dt * (appMode === 'findings' ? 0.026 : 0.030) * speedMult);
  }

  splineT += (targetT - splineT) * 0.12;
  updateCameraOnSpline(splineT, dt, false);
  if (renderer.xr.isPresenting) {
    const snapNow = xrNeedsInitialFloorSnap && (camera.position.y > 0.1 || camera.position.z !== 0);
    if (snapNow) {
      xrNeedsInitialFloorSnap = false;
    }
    if (!appMode) {
      updateVrMenuPanel(snapNow);
    } else {
      updateVrNavBar(snapNow);
      if (vrPanelMesh && !tourIntroActive) {
        if (!vrInfoPanelsEnabled || !currentStation || (appMode === 'tour' && !movementPaused)) {
          vrPanelMesh.visible = false;
        }
      }
    }
  } else {
    if (vrMenuMesh) vrMenuMesh.visible = false;
    if (vrNavBarMesh) vrNavBarMesh.visible = false;
  }

  updateVrUiHover();

  if (minimap && appMode) {
    minimap.render(splineT, yaw, discoveredIds, currentStation?.id ?? null, !isSearchMode() && !isFindingsMode());
    if (vrMinimapTex && renderer.xr.isPresenting) {
      vrMinimapTex.needsUpdate = true;
    }
  }

  if (vrFocusRing && vrFocusRing.visible) {
    vrFocusRing.material.opacity = 0.55 + 0.3 * Math.sin(now * 0.005);
  }

  renderer.render(scene, camera);
}

window.__coloviewBooted = true;
initReadyPromise = init().catch((err) => {
  console.error('[ColoView] Initialisierungsfehler:', err);
  initErrorMessage = err?.message || String(err);
  const badge = document.getElementById('engine-badge');
  if (badge) badge.textContent = tStr().engineLoadError(initErrorMessage);
});
