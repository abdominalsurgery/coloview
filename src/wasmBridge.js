export function cmForT(t) {
  return Math.round(Math.max(0, Math.min(1, t)) * 122);
}

let activeLocale = 'de';

const TEACHING_METADATA_BY_LOCALE = {
  de: [
    {
      id: 1,
      key: 'rectal_carcinoma',
      category: 'rectal_carcinoma',
      segment: 'Rektum',
      title: 'Rektumkarzinom',
      subtitle: 'Exophytisch-ulzerierter Enddarmtumor (ca. 8 cm ab ano)',
      sizeMm: 26.0,
      everydayComparison: 'Kirsche / Kastanie (ca. 26 mm)',
      audioFile: './audio/station_1_rektumkarzinom.mp3',
      laymanText:
        'Im unteren bis mittleren Mastdarm (Rektum, ca. 8 cm ab ano) wächst ein blumenkohlartiger, zentral geschwürig zerfallener Tumor in das Darmlumen vor. Aufgrund der Nähe zum Schließmuskel und den dann auch unterschiedlichen Therapiestrategien erfordert ein Rektumkarzinom eine besonders sorgfältige Stadieneinteilung.'
    },
    {
      id: 2,
      key: 'normal',
      category: 'normal',
      segment: 'Rektosigmoidaler Übergang',
      title: 'Normale Darmschleimhaut',
      subtitle: 'Gesunder Referenzbefund (ca. 16 cm ab ano)',
      sizeMm: 0,
      everydayComparison: 'Glatte Pfirsichhaut (keine Vorwölbung)',
      audioFile: './audio/station_1_gesund.mp3',
      laymanText:
        'So sieht eine gesunde Dickdarmschleimhaut aus: blass-rosafarben, feucht glänzend, mit feinen durchschimmernden Blutgefäßen und regelmäßigen halbmondförmigen Falten (Haustren).'
    },
    {
      id: 3,
      key: 'diverticula',
      category: 'diverticula',
      segment: 'Colon sigmoideum (Sigma)',
      title: 'Ausgeprägte Sigmadivertikulose',
      subtitle: 'Zahlreiche reizlose Wandausstülpungen im Sigma (ca. 28 cm ab ano)',
      sizeMm: 7.0,
      everydayComparison: 'Kirschkerne / kleine Erbsen (ca. 5–8 mm)',
      audioFile: './audio/station_2_divertikel.mp3',
      laymanText:
        'Bei einer blanden Sigmadivertikulose finden sich im S-förmigen Dickdarm zahlreiche reizlose Taschen, die sich nach außen aus der Darmwand wölben – oft begleitet von kräftigeren Muskelfalten. Sie sind meist harmlos, sollten aber nicht mit Polypen verwechselt werden.'
    },
    {
      id: 4,
      key: 'hyperplastic',
      category: 'polyp',
      segment: 'Colon descendens',
      title: 'Hyperplastischer Polyp',
      subtitle: 'Kleine, meist gutartige Schleimhaut-Erhebung (ca. 45 cm ab ano)',
      sizeMm: 4.5,
      everydayComparison: 'Kleines Reiskorn (ca. 4–5 mm)',
      audioFile: './audio/station_3_hyperplastisch.mp3',
      laymanText:
        'Ein flacher, blass-weißlicher Schleimhautbuckel von der Größe eines Reiskorns bei ca. 45 cm ab ano. Hyperplastische Polypen im absteigenden Dickdarm sind in der Regel harmlos.'
    },
    {
      id: 5,
      key: 'polyp_carpet',
      category: 'polyp_carpet',
      segment: 'Colon descendens / Flexura lienalis',
      title: 'Polypenrasen (Polypose-Areal)',
      subtitle: 'Beetförmige Ansammlung dicht stehender Polypen (ca. 59 cm ab ano)',
      sizeMm: 36.0,
      everydayComparison: 'Brombeere / Himbeer-Beet (ca. 35–40 mm Areal)',
      audioFile: './audio/station_7_polypenrasen.mp3',
      laymanText:
        'Hier stehen zahlreiche kleine sessile und kurz gestielte Adenomknospen rasenartig dicht nebeneinander auf einem gemeinsamen Schleimhautareal (ca. 59 cm ab ano). Solche Polypenrasen werden in der Regel schrittweise mittels endoskopischer Mukosaresektion (EMR) abgetragen.'
    },
    {
      id: 6,
      key: 'pedunculated',
      category: 'polyp',
      segment: 'Colon transversum',
      title: 'Kleiner gestielter Polyp (Adenom)',
      subtitle: 'Typische Krebsvorstufe am Schleimhautstiel (ca. 73 cm ab ano)',
      sizeMm: 9.0,
      everydayComparison: 'Heidelbeere am Stiel (ca. 9 mm)',
      audioFile: './audio/station_4_gestielt.mp3',
      laymanText:
        'Dieser Polyp wächst wie ein kleiner Pilz an einem Stiel ins Darminnere (ca. 73 cm ab ano). Solche Adenome können über Jahre bösartig werden – deshalb werden sie bei der Darmspiegelung direkt mit der Schlinge entfernt.'
    },
    {
      id: 7,
      key: 'carcinoma',
      category: 'carcinoma',
      segment: 'Colon ascendens',
      title: 'Umschriebenes Kolonkarzinom',
      subtitle: 'Lokal begrenzter Darmtumor ohne Stenose (ca. 90 cm ab ano)',
      sizeMm: 22.0,
      everydayComparison: 'Walnuss / 2-Euro-Münze (ca. 22 mm)',
      audioFile: './audio/station_5_karzinom.mp3',
      laymanText:
        'Im aufsteigenden Dickdarm bei ca. 90 cm ab ano hat sich aus einem früheren Polypen ein lokal begrenzter, zentral ulzerierter Tumor gebildet, etwa so groß wie eine Walnuss. Er engt den Darm noch nicht ein.'
    },
    {
      id: 8,
      key: 'stenosing_carcinoma',
      category: 'stenosing_carcinoma',
      segment: 'Proximales Colon ascendens',
      title: 'Subtotal stenosierendes Kolonkarzinom',
      subtitle: 'Zirkulär wachsender Tumor mit hochgradiger Lumeneinengung (ca. 102 cm ab ano)',
      sizeMm: 38.0,
      everydayComparison: 'Enger Tumorring (Restlumen ca. 7–8 mm)',
      audioFile: './audio/station_8_stenosekarzinom.mp3',
      laymanText:
        'Bei ca. 102 cm ab ano wächst ein fortgeschrittener Tumor ringförmig (zirkulär) um die gesamte Darmwand und engt den Durchgang hochgradig ein (subtotale Stenose). Das Endoskop kann den schmalen Restkanal gerade noch passieren.'
    },
    {
      id: 9,
      key: 'terminal_ileum',
      category: 'normal',
      segment: 'Terminales Ileum (Dünndarm)',
      title: 'Terminales Ileum (Untersuchungsende)',
      subtitle: 'Samtige Dünndarmschleimhaut hinter der Bauhin-Klappe (ca. 117 cm ab ano)',
      sizeMm: 0,
      everydayComparison: 'Feiner Samt mit engen Ringfalten',
      audioFile: './audio/station_6_ileum.mp3',
      laymanText:
        'Nach dem Passieren der Ileozökalklappe (Bauhin-Klappe) blickt das Koloskop bei ca. 117 cm ab ano in den letzten Abschnitt des Dünndarms. Die Schleimhaut wirkt durch feine Darmzotten und enge Kerckring-Falten deutlich samtiger – ein sicheres Zeichen für eine vollständige Dickdarmspiegelung.'
    }
  ],
  en: [
    {
      id: 1,
      key: 'rectal_carcinoma',
      category: 'rectal_carcinoma',
      segment: 'Rectum',
      title: 'Rectal Carcinoma',
      subtitle: 'Exophytic, ulcerated rectal tumor (~8 cm from anal verge)',
      sizeMm: 26.0,
      everydayComparison: 'Cherry / chestnut (~26 mm)',
      audioFile: './audio/station_1_rektumkarzinom.mp3',
      laymanText:
        'In the lower to mid rectum (~8 cm from the anal verge), a cauliflower-like tumor with central ulceration protrudes into the lumen. Because of its proximity to the anal sphincter and distinct treatment pathways, rectal carcinoma requires careful staging.'
    },
    {
      id: 2,
      key: 'normal',
      category: 'normal',
      segment: 'Rectosigmoid Junction',
      title: 'Normal Colonic Mucosa',
      subtitle: 'Healthy reference finding (~16 cm from anal verge)',
      sizeMm: 0,
      everydayComparison: 'Smooth peach skin (no protrusion)',
      audioFile: './audio/station_1_gesund.mp3',
      laymanText:
        'Healthy colonic mucosa appears pale pink and moist with a delicate submucosal vascular network and regular semilunar folds (haustra).'
    },
    {
      id: 3,
      key: 'diverticula',
      category: 'diverticula',
      segment: 'Sigmoid Colon',
      title: 'Pronounced Sigmoid Diverticulosis',
      subtitle: 'Numerous uninflamed outpouchings in the sigmoid (~28 cm from anal verge)',
      sizeMm: 7.0,
      everydayComparison: 'Cherry pits / small peas (~5–8 mm)',
      audioFile: './audio/station_2_divertikel.mp3',
      laymanText:
        'In bland sigmoid diverticulosis, small outpouchings bulge outward through the sigmoid wall—often accompanied by prominent muscular folds. They are typically benign but should not be mistaken for polyps.'
    },
    {
      id: 4,
      key: 'hyperplastic',
      category: 'polyp',
      segment: 'Descending Colon',
      title: 'Hyperplastic Polyp',
      subtitle: 'Small, typically benign mucosal elevation (~45 cm from anal verge)',
      sizeMm: 4.5,
      everydayComparison: 'Grain of rice (~4–5 mm)',
      audioFile: './audio/station_3_hyperplastisch.mp3',
      laymanText:
        'A flat, pale mucosal elevation about the size of a grain of rice at ~45 cm from the anal verge. Hyperplastic polyps in the descending colon are usually benign.'
    },
    {
      id: 5,
      key: 'polyp_carpet',
      category: 'polyp_carpet',
      segment: 'Descending Colon / Splenic Flexure',
      title: 'Polyp Carpet (Polyposis Patch)',
      subtitle: 'Lawn-like cluster of closely packed polyps (~59 cm from anal verge)',
      sizeMm: 36.0,
      everydayComparison: 'Blackberry / raspberry patch (~35–40 mm area)',
      audioFile: './audio/station_7_polypenrasen.mp3',
      laymanText:
        'Numerous small sessile and short-stalked adenomatous buds sit densely together across a mucosal patch (~59 cm from the anal verge). Such polyp carpets are typically removed piecemeal via endoscopic mucosal resection (EMR).'
    },
    {
      id: 6,
      key: 'pedunculated',
      category: 'polyp',
      segment: 'Transverse Colon',
      title: 'Small Pedunculated Polyp (Adenoma)',
      subtitle: 'Classic premalignant lesion on a stalk (~73 cm from anal verge)',
      sizeMm: 9.0,
      everydayComparison: 'Blueberry on a stem (~9 mm)',
      audioFile: './audio/station_4_gestielt.mp3',
      laymanText:
        'This polyp projects into the lumen on a stalk like a small mushroom (~73 cm from the anal verge). Adenomas can undergo malignant transformation over time and are therefore removed with a snare during colonoscopy.'
    },
    {
      id: 7,
      key: 'carcinoma',
      category: 'carcinoma',
      segment: 'Ascending Colon',
      title: 'Circumscribed Colon Carcinoma',
      subtitle: 'Localized bowel tumor without stenosis (~90 cm from anal verge)',
      sizeMm: 22.0,
      everydayComparison: 'Walnut / large coin (~22 mm)',
      audioFile: './audio/station_5_karzinom.mp3',
      laymanText:
        'In the ascending colon (~90 cm from the anal verge), a localized, centrally ulcerated tumor—roughly the size of a walnut—has developed without narrowing the lumen.'
    },
    {
      id: 8,
      key: 'stenosing_carcinoma',
      category: 'stenosing_carcinoma',
      segment: 'Proximal Ascending Colon',
      title: 'Subtotal Stenosing Colon Carcinoma',
      subtitle: 'Annular tumor with high-grade luminal narrowing (~102 cm from anal verge)',
      sizeMm: 38.0,
      everydayComparison: 'Tight tumor ring (residual lumen ~7–8 mm)',
      audioFile: './audio/station_8_stenosekarzinom.mp3',
      laymanText:
        'At ~102 cm from the anal verge, an annular tumor encircles the bowel wall and causes high-grade luminal narrowing (subtotal stenosis). The colonoscope can just pass the remaining narrow channel.'
    },
    {
      id: 9,
      key: 'terminal_ileum',
      category: 'normal',
      segment: 'Terminal Ileum (Small Bowel)',
      title: 'Terminal Ileum (End of Exam)',
      subtitle: 'Velvety small-bowel mucosa beyond the ileocecal valve (~117 cm from anal verge)',
      sizeMm: 0,
      everydayComparison: 'Fine velvet with delicate circular folds',
      audioFile: './audio/station_6_ileum.mp3',
      laymanText:
        'After passing the ileocecal (Bauhin) valve at ~117 cm from the anal verge, the colonoscope views the distal small intestine. Fine villi and delicate folds give a velvety appearance—confirming complete ileocolonoscopy.'
    }
  ]
};

export const TEACHING_METADATA = TEACHING_METADATA_BY_LOCALE.de.map((item) => ({ ...item }));

export function getTeachingMetadata(id) {
  const list = TEACHING_METADATA_BY_LOCALE[activeLocale] || TEACHING_METADATA_BY_LOCALE.de;
  return list.find((m) => m.id === id) || null;
}

export function setBridgeLocale(lang) {
  activeLocale = lang === 'en' ? 'en' : 'de';
  TEACHING_METADATA.splice(0, TEACHING_METADATA.length, ...TEACHING_METADATA_BY_LOCALE[activeLocale]);
}

export function segmentNameForT(t) {
  if (activeLocale === 'en') {
    if (t < 0.12) return 'Rectum';
    if (t < 0.31) return 'Sigmoid Colon';
    if (t < 0.49) return 'Descending Colon';
    if (t < 0.69) return 'Transverse Colon';
    if (t < 0.86) return 'Ascending Colon';
    if (t < 0.915) return 'Cecum / Ileocecal Valve';
    return 'Terminal Ileum';
  }
  if (t < 0.12) return 'Rektum';
  if (t < 0.31) return 'Colon sigmoideum (Sigma)';
  if (t < 0.49) return 'Colon descendens';
  if (t < 0.69) return 'Colon transversum';
  if (t < 0.86) return 'Colon ascendens';
  if (t < 0.915) return 'Zökum / Bauhin-Klappe';
  return 'Terminales Ileum';
}

function localizedMorphLabel(category, defaultDe, defaultEn) {
  if (activeLocale === 'en') return defaultEn;
  return defaultDe;
}

function formatLesionTitle(morphLabel, id, heightCm, sizeMm = null, isCarpet = false) {
  if (activeLocale === 'en') {
    if (isCarpet) return `${morphLabel} #${id} at ${heightCm} cm (~${sizeMm.toFixed(0)} mm)`;
    if (typeof sizeMm === 'number' && sizeMm > 0) {
      return `${morphLabel} #${id} at ${heightCm} cm (Ø ${sizeMm.toFixed(1)} mm)`;
    }
    return `${morphLabel} #${id} at ${heightCm} cm`;
  }
  if (isCarpet) return `${morphLabel} #${id} bei ${heightCm} cm (ca. ${sizeMm.toFixed(0)} mm)`;
  if (typeof sizeMm === 'number' && sizeMm > 0) {
    return `${morphLabel} #${id} bei ${heightCm} cm (Ø ${sizeMm.toFixed(1)} mm)`;
  }
  return `${morphLabel} #${id} bei ${heightCm} cm`;
}

export async function loadColonCore() {
  try {
    const moduleUrl = new URL('../wasm/colon_core.js', import.meta.url).href;
    const factory = (await import(/* @vite-ignore */ moduleUrl)).default;
    const mod = await factory();
    mod._build_teaching_mode();

    // Prüfen, ob die .wasm-Datei bereits den aktuellen Stand (9 Stationen inkl. Rektumkarzinom,
    // Polypenrasen und Stenosekarzinom) enthält; falls noch eine ältere .wasm auf dem Server liegt,
    // automatisch den vollständigen JS-Rechenkern nutzen, bis build.bat ausgeführt wurde.
    const hasV9Abi =
      typeof mod._get_lesion_carcinoma_index_end === 'function' &&
      typeof mod._build_findings_mode === 'function' &&
      mod._get_anchor_count() === TEACHING_METADATA.length;

    if (!hasV9Abi) {
      console.warn('[ColonCore] Ältere wasm/colon_core.wasm erkannt – nutze vollständigen JS-Kern (für C++20/WASM bitte build.bat ausführen).');
      return createJsFallbackCore();
    }

    const wrapper = createWasmWrapper(mod);
    if (!Array.isArray(wrapper.centerline) || wrapper.centerline.length < 2) {
      console.warn('[ColonCore] WASM-Centerline leer – starte JS-Kompatibilitätskern.');
      return createJsFallbackCore();
    }

    console.info('[ColonCore] C++20-WebAssembly-Rechenkern aktiv.');
    return wrapper;
  } catch (err) {
    console.warn('[ColonCore] WASM noch nicht gebaut – starte JS-Kompatibilitätskern. Für C++: build.bat / ./build_wasm.sh', err);
    return createJsFallbackCore();
  }
}

function createWasmWrapper(mod) {
  const ptr12 = mod._malloc(12 * 4);
  const ptr11 = mod._malloc(11 * 4);

  function extractBufferGroup(prefix) {
    const vCount = mod[`_get_${prefix}_vertex_count`]();
    const iCount = mod[`_get_${prefix}_index_count`]();
    const pPtr = mod[`_get_${prefix}_positions`]() >> 2;
    const nPtr = mod[`_get_${prefix}_normals`]() >> 2;
    const cPtr = mod[`_get_${prefix}_colors`]() >> 2;
    const uvPtr = mod[`_get_${prefix}_uvs`]() >> 2;
    const idxPtr = mod[`_get_${prefix}_indices`]() >> 2;

    return {
      positions: new Float32Array(mod.HEAPF32.buffer, pPtr << 2, vCount * 3).slice(),
      normals: new Float32Array(mod.HEAPF32.buffer, nPtr << 2, vCount * 3).slice(),
      colors: new Float32Array(mod.HEAPF32.buffer, cPtr << 2, vCount * 3).slice(),
      uvs: new Float32Array(mod.HEAPF32.buffer, uvPtr << 2, vCount * 2).slice(),
      indices: new Uint32Array(mod.HEAPU32.buffer, idxPtr << 2, iCount).slice()
    };
  }

  function readCenterline() {
    const ringCount = typeof mod._get_centerline_count === 'function' ? mod._get_centerline_count() : 0;
    const list = [];
    for (let i = 0; i < ringCount; i++) {
      mod._get_centerline_frame(i, ptr12);
      const f = new Float32Array(mod.HEAPF32.buffer, ptr12, 12);
      if (f.some((v) => !Number.isFinite(v))) continue;
      list.push({
        pos: [f[0], f[1], f[2]],
        tangent: [f[3], f[4], f[5]],
        normal: [f[6], f[7], f[8]],
        binormal: [f[9], f[10], f[11]]
      });
    }
    return list;
  }

  function formatDynamicAnchor(id, t, sizeMm, morphType, categoryCode, worldPos, inwardNormal) {
    const segment = segmentNameForT(t);
    const heightCm = cmForT(t);

    if (categoryCode === 0) {
      const morphLabel = localizedMorphLabel('diverticula', 'Sigmadivertikel', 'Sigmoid Diverticulum');
      return {
        id,
        t,
        heightCm,
        sizeMm,
        category: 'diverticula',
        morphLabel,
        segment,
        title: formatLesionTitle(morphLabel, id, heightCm),
        worldPos,
        inwardNormal
      };
    }
    if (categoryCode === 2) {
      const morphLabel = localizedMorphLabel('carcinoma', 'Umschriebenes Kolonkarzinom', 'Circumscribed Colon Carcinoma');
      return {
        id,
        t,
        heightCm,
        sizeMm,
        category: 'carcinoma',
        morphLabel,
        segment,
        title: formatLesionTitle(morphLabel, id, heightCm, sizeMm),
        worldPos,
        inwardNormal
      };
    }
    if (categoryCode === 3) {
      const morphLabel = localizedMorphLabel('rectal_carcinoma', 'Rektumkarzinom', 'Rectal Carcinoma');
      return {
        id,
        t,
        heightCm,
        sizeMm,
        category: 'rectal_carcinoma',
        morphLabel,
        segment,
        title: formatLesionTitle(morphLabel, id, heightCm, sizeMm),
        worldPos,
        inwardNormal
      };
    }
    if (categoryCode === 4) {
      const morphLabel = localizedMorphLabel('stenosing_carcinoma', 'Subtotal stenosierendes Karzinom', 'Subtotal Stenosing Carcinoma');
      return {
        id,
        t,
        heightCm,
        sizeMm,
        category: 'stenosing_carcinoma',
        morphLabel,
        segment,
        title: formatLesionTitle(morphLabel, id, heightCm),
        worldPos,
        inwardNormal
      };
    }
    if (categoryCode === 5) {
      const morphLabel = localizedMorphLabel('polyp_carpet', 'Polypenrasen', 'Polyp Carpet');
      return {
        id,
        t,
        heightCm,
        sizeMm,
        category: 'polyp_carpet',
        morphLabel,
        segment,
        title: formatLesionTitle(morphLabel, id, heightCm, sizeMm, true),
        worldPos,
        inwardNormal
      };
    }
    const morphLabel = morphType === 1
      ? localizedMorphLabel('polyp', 'Gestielter Polyp', 'Pedunculated Polyp')
      : localizedMorphLabel('polyp', 'Sessiler Polyp', 'Sessile Polyp');
    return {
      id,
      t,
      heightCm,
      sizeMm,
      category: 'polyp',
      morphLabel,
      segment,
      title: formatLesionTitle(morphLabel, id, heightCm, sizeMm),
      worldPos,
      inwardNormal
    };
  }

  function readAnchors(isDynamic) {
    const anchorCount = mod._get_anchor_count();
    const list = [];
    for (let i = 0; i < anchorCount; i++) {
      mod._get_anchor_data(i, ptr11);
      const a = new Float32Array(mod.HEAPF32.buffer, ptr11, 11);
      const id = Math.round(a[0]);
      const t = a[1];
      const sizeMm = a[2];
      const morphType = Math.round(a[3]);
      const categoryCode = Math.round(a[4]);
      const worldPos = [a[5], a[6], a[7]];
      const inwardNormal = [a[8], a[9], a[10]];

      if (isDynamic) {
        list.push(formatDynamicAnchor(id, t, sizeMm, morphType, categoryCode, worldPos, inwardNormal));
      } else {
        const meta = getTeachingMetadata(id) || TEACHING_METADATA.find((m) => m.id === id);
        list.push({
          ...meta,
          t,
          heightCm: cmForT(t),
          sizeMm,
          worldPos,
          inwardNormal
        });
      }
    }
    return list;
  }

  const state = {
    backend: 'C++20 / WebAssembly',
    centerline: readCenterline(),
    anchors: readAnchors(false),
    buildTeachingMode() {
      mod._build_teaching_mode();
      state.anchors = readAnchors(false);
    },
    buildSearchMode(seed) {
      mod._build_search_mode(seed >>> 0);
      state.anchors = readAnchors(true);
    },
    buildFindingsMode(seed) {
      if (typeof mod._build_findings_mode === 'function') {
        mod._build_findings_mode(seed >>> 0);
        state.anchors = readAnchors(true);
      } else {
        const fb = createJsFallbackCore();
        fb.buildFindingsMode(seed);
        state.anchors = fb.anchors;
        state.getWallMesh = fb.getWallMesh;
        state.getLesionMesh = fb.getLesionMesh;
      }
    },
    getWallMesh: () => extractBufferGroup('wall'),
    getLesionMesh: () => {
      const data = extractBufferGroup('lesion');
      const total = data.indices.length;
      const divEnd =
        typeof mod._get_lesion_diverticula_index_end === 'function'
          ? mod._get_lesion_diverticula_index_end()
          : 0;
      const polypEnd =
        typeof mod._get_lesion_polyp_index_end === 'function'
          ? mod._get_lesion_polyp_index_end()
          : total;
      const carcEnd =
        typeof mod._get_lesion_carcinoma_index_end === 'function'
          ? mod._get_lesion_carcinoma_index_end()
          : total;
      return {
        ...data,
        groups: [
          { start: 0, count: Math.max(0, divEnd), materialIndex: 0 },
          { start: divEnd, count: Math.max(0, polypEnd - divEnd), materialIndex: 1 },
          { start: polypEnd, count: Math.max(0, carcEnd - polypEnd), materialIndex: 2 },
          { start: carcEnd, count: Math.max(0, total - carcEnd), materialIndex: 3 }
        ]
      };
    }
  };

  return state;
}

function createJsFallbackCore() {
  const RINGS = 460;
  const SEGS = 56;
  const STRIDE = SEGS + 1;
  const ctrl = [
    [0.0, -18.0, 10.0], [-2.5, -15.0, 5.0], [-8.5, -12.0, 8.0],
    [-12.0, -8.0, 1.0], [-11.5, -2.0, -2.0], [-11.0, 8.0, -2.5],
    [-10.5, 16.0, -1.0], [-4.0, 14.5, 3.5], [3.5, 13.5, 4.0],
    [10.5, 15.5, -0.5], [11.5, 7.0, -2.0], [11.5, -3.0, -1.5],
    [11.0, -7.5, 0.2], [6.6, -6.8, 1.7], [2.4, -5.6, 2.4]
  ];

  const SIGMOID_DIVERTICULA = [
    [0.165,  0.50, 0.0085, 0.23, 0.80, 0.31],
    [0.177, -1.35, 0.0095, 0.25, 0.92, 0.35],
    [0.189,  2.15, 0.0082, 0.22, 0.76, 0.29],
    [0.200, -0.25, 0.0105, 0.27, 0.98, 0.39],
    [0.211,  1.25, 0.0092, 0.24, 0.86, 0.34],
    [0.221, -2.20, 0.0095, 0.25, 0.92, 0.36],
    [0.231,  0.22, 0.0110, 0.28, 1.05, 0.41],
    [0.240, -1.10, 0.0098, 0.26, 0.95, 0.37],
    [0.250,  1.78, 0.0090, 0.24, 0.88, 0.34],
    [0.261, -0.52, 0.0102, 0.26, 0.96, 0.38],
    [0.273,  2.55, 0.0088, 0.23, 0.82, 0.32],
    [0.286, -1.70, 0.0092, 0.24, 0.86, 0.33]
  ];

  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = (a) => Math.hypot(a[0], a[1], a[2]);
  const norm = (a) => { const l = len(a); return l > 1e-6 ? mul(a, 1 / l) : [0, 1, 0]; };
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  };
  const rotAxis = (v, axis, ang) => {
    const c = Math.cos(ang), s = Math.sin(ang);
    return add(add(mul(v, c), mul(cross(axis, v), s)), mul(axis, dot(axis, v) * (1 - c)));
  };
  const angDiff = (a, b) => {
    let d = ((a - b + Math.PI) % (2 * Math.PI));
    if (d < 0) d += 2 * Math.PI;
    return d - Math.PI;
  };

  function makeRng(seed) {
    let s = (seed >>> 0) || 0x6D2B79F5;
    return () => {
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
      return ((s >>> 8) / 16777216);
    };
  }

  function evalSpline(t) {
    const n = ctrl.length;
    const sc = Math.min(0.9999, Math.max(0, t)) * (n - 1);
    const idx = Math.floor(sc);
    const u = sc - idx, u2 = u * u, u3 = u2 * u;
    const p0 = ctrl[Math.max(0, idx - 1)];
    const p1 = ctrl[idx];
    const p2 = ctrl[Math.min(n - 1, idx + 1)];
    const p3 = ctrl[Math.min(n - 1, idx + 2)];
    return [0, 1, 2].map((k) =>
      0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u3)
    );
  }

  const centerline = [];
  for (let i = 0; i < RINGS; i++) {
    centerline.push({ pos: evalSpline(i / (RINGS - 1)), tangent: [0, 1, 0], normal: [1, 0, 0], binormal: [0, 0, 1] });
  }
  for (let i = 0; i < RINGS; i++) {
    const prev = centerline[Math.max(0, i - 1)].pos;
    const next = centerline[Math.min(RINGS - 1, i + 1)].pos;
    centerline[i].tangent = norm(sub(next, prev));
  }
  centerline[0].normal = norm(cross(centerline[0].tangent, [0, 0, 1]));
  centerline[0].binormal = cross(centerline[0].tangent, centerline[0].normal);
  for (let i = 1; i < RINGS; i++) {
    const t0 = centerline[i - 1].tangent, t1 = centerline[i].tangent;
    const ax = cross(t0, t1);
    if (len(ax) > 1e-6) {
      const ang = Math.acos(Math.max(-1, Math.min(1, dot(t0, t1))));
      centerline[i].normal = norm(rotAxis(centerline[i - 1].normal, norm(ax), ang));
    } else {
      centerline[i].normal = centerline[i - 1].normal;
    }
    centerline[i].binormal = cross(t1, centerline[i].normal);
  }

  let activeDiverticula = [];
  let hasRectalCarcinomaWall = false;
  let rectalCarcinomaT = 0.068;
  let rectalCarcinomaTheta = -0.35;
  let hasCarcinomaWall = false;
  let carcinomaT = 0.735;
  let carcinomaTheta = 0.25;
  let hasStenosingWall = false;
  let stenosingT = 0.835;
  let stenosingTheta = 0.15;

  let wallPositions, wallNormals, wallColors, wallUvs, wallIndices;
  let lesionPositions, lesionNormals, lesionColors, lesionUvs, lesionIndices;
  let lesionGroups = [];
  let anchors = [];

  function evalWall(t, th) {
    const ileumBlend = smoothstep(0.895, 0.930, t);
    const colonBlend = 1.0 - ileumBlend;
    const bauhinLip = Math.exp(-(((t - 0.908) / 0.011) ** 2));
    const sigmaHyp = activeDiverticula.length > 0 ? (smoothstep(0.145, 0.175, t) * (1 - smoothstep(0.285, 0.315, t))) : 0;

    const phaseWarp = 0.75 * Math.sin(t * 23.0 + Math.cos(th * 2.0));
    const colonBaseR = 2.24 + 0.36 * Math.min(t, 0.89) - 0.14 * sigmaHyp;
    const ileumBaseR = 1.48;
    let r = lerp(colonBaseR, ileumBaseR, ileumBlend) - 0.36 * bauhinLip;

    const taeniaeAngle = 3 * th + 0.42 * Math.sin(t * 16);
    const interTaeniae = 0.58 + 0.42 * Math.cos(taeniaeAngle);
    r += colonBlend * 0.16 * Math.cos(taeniaeAngle);

    const hw = Math.sin(t * 162 + phaseWarp);
    const hCrest = Math.pow(Math.max(0, hw), 2.55);
    const hPouch = Math.pow(Math.max(0, -hw), 1.6);
    r += colonBlend * (-(0.36 + 0.11 * sigmaHyp) * hCrest + 0.11 * hPouch) * interTaeniae;

    const sw2 = Math.sin(t * 365 + phaseWarp * 1.35);
    r -= colonBlend * 0.06 * (0.45 + 0.55 * interTaeniae) * Math.pow(Math.max(0, sw2), 2.1);

    const kw = Math.sin(t * 520 + phaseWarp * 0.65);
    r -= ileumBlend * 0.12 * Math.pow(Math.max(0, kw), 2.2);

    const villi = Math.sin(th * 26 + t * 290) * Math.cos(th * 19 - t * 210);
    r += ileumBlend * 0.022 * villi;

    const vasc = colonBlend * 0.036 * Math.sin(th * 14 + t * 90) * Math.cos(th * 7 - t * 40);
    const sulcusAo = colonBlend * (hPouch * 0.15 * interTaeniae + Math.max(0, -sw2) * 0.045) + ileumBlend * Math.max(0, -kw) * 0.075;
    const crestHi = colonBlend * hCrest * interTaeniae * 0.055;

    const colonCol = [
      Math.min(1.0, 0.92 - sulcusAo * 0.85 + crestHi + vasc),
      Math.max(0.22, 0.56 - sulcusAo * 1.25 + crestHi * 0.85 - vasc * 0.4),
      Math.max(0.22, 0.54 - sulcusAo * 1.20 + crestHi * 0.85 - vasc * 0.4)
    ];
    const ileumCol = [0.93 - sulcusAo + 0.03 * villi, 0.64 - sulcusAo * 1.05 + 0.025 * villi, 0.55 - sulcusAo * 1.05 + 0.02 * villi];
    let col = [0, 1, 2].map((k) => lerp(colonCol[k], ileumCol[k], ileumBlend));

    if (bauhinLip > 0.05) {
      const vc = [0.95, 0.76, 0.58];
      col = [0, 1, 2].map((k) => lerp(col[k], vc[k], 0.35 * bauhinLip));
    }

    for (const [t0, th0, tRad, thRad, depth] of activeDiverticula) {
      const d2 = ((t - t0) / tRad) ** 2 + (angDiff(th, th0) / thRad) ** 2;
      if (d2 < 1.65) {
        const pouch = Math.exp(-d2 * 2.35);
        r += depth * pouch;
        col = [col[0] * (1 - 0.56 * pouch), col[1] * (1 - 0.62 * pouch), col[2] * (1 - 0.62 * pouch)];
      }
    }
    if (hasRectalCarcinomaWall) {
      const d2r = ((t - rectalCarcinomaT) / 0.020) ** 2 + (angDiff(th, rectalCarcinomaTheta) / 0.62) ** 2;
      if (d2r < 1.5) {
        const sw = Math.exp(-d2r * 2.0);
        r -= 0.16 * sw;
        col = [col[0] * (1 - 0.45 * sw) + 0.72 * 0.45 * sw, col[1] * (1 - 0.45 * sw) + 0.30 * 0.45 * sw, col[2] * (1 - 0.45 * sw) + 0.33 * 0.45 * sw];
      }
    }
    if (hasCarcinomaWall) {
      const d2c = ((t - carcinomaT) / 0.022) ** 2 + (angDiff(th, carcinomaTheta) / 0.54) ** 2;
      if (d2c < 1.5) {
        const sw = Math.exp(-d2c * 2.0);
        r -= 0.16 * sw;
        col = [col[0] * (1 - 0.45 * sw) + 0.76 * 0.45 * sw, col[1] * (1 - 0.45 * sw) + 0.34 * 0.45 * sw, col[2] * (1 - 0.45 * sw) + 0.36 * 0.45 * sw];
      }
    }
    if (hasStenosingWall) {
      const dts = (t - stenosingT) / 0.026;
      const d2s = dts * dts;
      if (d2s < 2.2) {
        const pinch = Math.exp(-d2s * 2.1);
        const asym = 1.0 + 0.14 * Math.cos(th - stenosingTheta);
        r -= 0.78 * pinch * asym;
        col = [col[0] * (1 - 0.48 * pinch) + 0.68 * 0.48 * pinch, col[1] * (1 - 0.48 * pinch) + 0.24 * 0.48 * pinch, col[2] * (1 - 0.48 * pinch) + 0.27 * 0.48 * pinch];
      }
    }

    if (t < 0.012) {
      r *= Math.sin((t / 0.012) * (Math.PI * 0.5));
    } else if (t > 0.972) {
      const cf = Math.min(1, Math.max(0, (t - 0.972) / 0.028));
      r *= Math.cos(cf * (Math.PI * 0.5));
    }

    return { r: Math.max(0, r), col };
  }

  function recomputeNormals(pos, nrm, idx, weldRings = 0, weldStride = 0) {
    nrm.fill(0);
    for (let k = 0; k < idx.length; k += 3) {
      const i0 = idx[k], i1 = idx[k + 1], i2 = idx[k + 2];
      const p0 = [pos[i0 * 3], pos[i0 * 3 + 1], pos[i0 * 3 + 2]];
      const p1 = [pos[i1 * 3], pos[i1 * 3 + 1], pos[i1 * 3 + 2]];
      const p2 = [pos[i2 * 3], pos[i2 * 3 + 1], pos[i2 * 3 + 2]];
      const fn = cross(sub(p1, p0), sub(p2, p0));
      for (const v of [i0, i1, i2]) {
        nrm[v * 3] += fn[0];
        nrm[v * 3 + 1] += fn[1];
        nrm[v * 3 + 2] += fn[2];
      }
    }
    if (weldRings > 0 && weldStride > 1) {
      const sc = weldStride - 1;
      for (let i = 0; i < weldRings; i++) {
        const i0 = (i * weldStride) * 3, i1 = (i * weldStride + sc) * 3;
        const nx = nrm[i0] + nrm[i1], ny = nrm[i0 + 1] + nrm[i1 + 1], nz = nrm[i0 + 2] + nrm[i1 + 2];
        nrm[i0] = nrm[i1] = nx; nrm[i0 + 1] = nrm[i1 + 1] = ny; nrm[i0 + 2] = nrm[i1 + 2] = nz;
      }
    }
    for (let v = 0; v < nrm.length; v += 3) {
      const n = norm([nrm[v], nrm[v + 1], nrm[v + 2]]);
      nrm[v] = n[0]; nrm[v + 1] = n[1]; nrm[v + 2] = n[2];
    }
  }

  function samplePoint(t, th) {
    const ring = Math.max(0, Math.min(RINGS - 1, Math.round(t * (RINGS - 1))));
    const f = centerline[ring];
    const { r } = evalWall(t, th);
    const rad = add(mul(f.normal, Math.cos(th)), mul(f.binormal, Math.sin(th)));
    const up = mul(rad, -1);
    const ref = Math.abs(up[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const side1 = norm(cross(up, ref));
    const side2 = cross(up, side1);
    return { pos: add(f.pos, mul(rad, r)), inNorm: up, side1, side2 };
  }

  function rebuildWall() {
    const totalVerts = RINGS * STRIDE;
    wallPositions = new Float32Array(totalVerts * 3);
    wallNormals = new Float32Array(totalVerts * 3);
    wallColors = new Float32Array(totalVerts * 3);
    wallUvs = new Float32Array(totalVerts * 2);
    const idxArr = [];

    for (let i = 0; i < RINGS; i++) {
      const t = i / (RINGS - 1);
      const f = centerline[i];
      for (let j = 0; j <= SEGS; j++) {
        const vFrac = j / SEGS;
        const th = vFrac * Math.PI * 2;
        const { r, col } = evalWall(t, th);
        const rad = add(mul(f.normal, Math.cos(th)), mul(f.binormal, Math.sin(th)));
        const p = add(f.pos, mul(rad, r));
        const vIdx = i * STRIDE + j;
        wallPositions.set(p, vIdx * 3);
        wallColors.set(col, vIdx * 3);
        wallUvs[vIdx * 2 + 0] = t;
        wallUvs[vIdx * 2 + 1] = vFrac;
      }
    }
    for (let i = 0; i < RINGS - 1; i++) {
      for (let j = 0; j < SEGS; j++) {
        const a = i * STRIDE + j, b = (i + 1) * STRIDE + j, c = (i + 1) * STRIDE + j + 1, d = i * STRIDE + j + 1;
        idxArr.push(a, b, c, a, c, d);
      }
    }
    wallIndices = new Uint32Array(idxArr);
    recomputeNormals(wallPositions, wallNormals, wallIndices, RINGS, STRIDE);
  }

  function appendQuadGrid(lp, lc, luv, li, rings, segs, winding, evalVertex) {
    const baseV = lp.length / 3;
    for (let i = 0; i <= rings; i++) {
      const v = i / rings;
      for (let j = 0; j <= segs; j++) {
        const uFrac = j / segs;
        const { pos, col, uv } = evalVertex(v, uFrac, uFrac * Math.PI * 2);
        lp.push(...pos); lc.push(...col); luv.push(...uv);
      }
    }
    const stride = segs + 1;
    for (let i = 0; i < rings; i++) {
      for (let j = 0; j < segs; j++) {
        const a = baseV + i * stride + j, b = baseV + (i + 1) * stride + j;
        const c = baseV + (i + 1) * stride + j + 1, d = baseV + i * stride + j + 1;
        if (winding === 'adc') {
          li.push(a, d, c, a, c, b);
        } else {
          li.push(a, b, c, a, c, d);
        }
      }
    }
  }

  function appendPedunculated(lp, lc, luv, li, t0, th0, headDiamMm, bendPhase) {
    const { pos: rawBase, inNorm: up, side1, side2 } = samplePoint(t0, th0);
    const base = sub(rawBase, mul(up, 0.04));
    const headR = Math.max(0.16, Math.min(0.82, headDiamMm / 20.0));
    const totalH = headR * 2.55 + 0.20;
    const stalkR = Math.max(0.09, headR * 0.34);

    appendQuadGrid(lp, lc, luv, li, 26, 30, 'adc', (v, uFrac, u) => {
      const h = v * totalH;
      let pr = v < 0.44
        ? (stalkR * 1.45) - (stalkR * 0.55) * Math.sin((v / 0.44) * Math.PI)
        : (stalkR * 0.90) + (headR * 0.88) * Math.cos(((v - 0.44) / 0.56 - 0.5) * Math.PI);
      if (v > 0.96) pr *= (1 - v) / 0.04;
      const bend = add(mul(side1, bendPhase * v * v), mul(side2, 0.04 * Math.sin(v * Math.PI)));
      const hm = smoothstep(0.42, 0.56, v);
      const gyrus = Math.abs(Math.sin(u * 6 + v * 22) * Math.cos(u * 4 - v * 17));
      const rad = add(mul(side1, Math.cos(u)), mul(side2, Math.sin(u)));
      const pos = add(add(base, mul(up, h)), add(bend, mul(rad, pr * (1 + hm * 0.15 * (gyrus - 0.4)))));
      const sv = (1 - hm) * 0.04 * Math.sin(u * 6 + v * 4);
      const gs = hm * (0.5 - gyrus) * 0.22;
      return {
        pos,
        col: [
          (0.91 + sv) * (1 - hm) + (0.84 - gs) * hm,
          (0.56 - sv * 0.5) * (1 - hm) + (0.28 - gs * 0.8) * hm,
          (0.54 - sv * 0.5) * (1 - hm) + (0.31 - gs * 0.7) * hm
        ],
        uv: [uFrac * 2.0, v * 2.0]
      };
    });
  }

  function appendSessile(lp, lc, luv, li, t0, th0, diamMm, rotPhase, pale = false) {
    const { pos: rawC, inNorm: up, side1, side2 } = samplePoint(t0, th0);
    const center = sub(rawC, mul(up, 0.03));
    const baseR = Math.max(0.14, Math.min(0.65, diamMm / 20.0));
    const domeH = baseR * 0.95;

    appendQuadGrid(lp, lc, luv, li, 18, 26, 'adc', (v, uFrac, u) => {
      const ang = v * Math.PI * 0.5;
      const br = baseR * Math.cos(ang), bh = domeH * Math.sin(ang);
      const ser = 0.014 * Math.sin(u * 10 + rotPhase) * Math.sin(v * Math.PI);
      const dir = add(mul(side1, Math.cos(u + rotPhase)), mul(side2, Math.sin(u + rotPhase)));
      const pos = add(add(center, mul(dir, br + ser)), mul(up, bh + ser * 0.7));
      const pm = smoothstep(0.1, 0.75, v);
      const col = pale
        ? [lerp(0.91, 0.97, pm), lerp(0.56, 0.84, pm), lerp(0.54, 0.83, pm)]
        : [lerp(0.91, 0.85, pm), lerp(0.56, 0.33, pm), lerp(0.54, 0.35, pm)];
      return { pos, col, uv: [0.5 + 0.48 * (1 - v) * Math.cos(u), 0.5 + 0.48 * (1 - v) * Math.sin(u)] };
    });
  }

  function appendPolypCarpet(lp, lc, luv, li, t0, th0, seed) {
    const rand = makeRng(seed);
    const { pos: rawC, inNorm: up, side1, side2 } = samplePoint(t0, th0);
    const baseC = sub(rawC, mul(up, 0.03));

    appendQuadGrid(lp, lc, luv, li, 16, 32, 'abc', (v, uFrac, u) => {
      const dir = add(mul(side1, Math.cos(u)), mul(side2, Math.sin(u)));
      const oval = 1.0 + 0.22 * Math.cos(u * 2.0 + 0.5);
      const rad = v * 1.12 * oval;
      const plateau = (1.0 - smoothstep(0.55, 1.0, v)) * 0.11;
      const pos = add(add(baseC, mul(dir, rad)), mul(up, plateau));
      const ef = smoothstep(0.72, 1.0, v);
      return {
        pos,
        col: [lerp(0.87, 0.91, ef), lerp(0.42, 0.56, ef), lerp(0.43, 0.54, ef)],
        uv: [0.5 + 0.48 * v * Math.cos(u), 0.5 + 0.48 * v * Math.sin(u)]
      };
    });

    const count = 16;
    const goldenAngle = 2.3999632;
    for (let k = 0; k < count; k++) {
      const frac = (k + 0.35) / count;
      const rNorm = Math.sqrt(frac) * 0.82;
      const ang = k * goldenAngle + (-0.22 + rand() * 0.44);
      const pt = Math.max(0.02, Math.min(0.96, t0 + rNorm * Math.cos(ang) * 0.017));
      const pth = th0 + rNorm * Math.sin(ang) * 0.46;
      const diamMm = k < 4 ? (5.8 + rand() * 1.8) : (3.2 + rand() * 2.6);
      if (k === 1 || k === 3) {
        appendPedunculated(lp, lc, luv, li, pt, pth, diamMm, -0.18 + rand() * 0.36);
      } else {
        appendSessile(lp, lc, luv, li, pt, pth, diamMm, rand() * Math.PI * 2, false);
      }
    }
  }

  function finalizeLesions(lp, lc, luv, li) {
    lesionPositions = new Float32Array(lp);
    lesionNormals = new Float32Array(lp.length);
    lesionColors = new Float32Array(lc);
    lesionUvs = new Float32Array(luv);
    lesionIndices = new Uint32Array(li);
    recomputeNormals(lesionPositions, lesionNormals, lesionIndices);
  }

  function appendDiverticulum(lp, lc, luv, li, t0, th0, outerR) {
    const { pos: center, inNorm: up, side1, side2 } = samplePoint(t0, th0);
    appendQuadGrid(lp, lc, luv, li, 14, 28, 'abc', (v, uFrac, u) => {
      const rad = lerp(outerR * 0.24, outerR * 1.22, v);
      const collar = Math.exp(-(((v - 0.46) / 0.23) ** 2)) * 0.15;
      const funnel = (1 - smoothstep(0, 0.44, v)) * -0.40;
      const taper = smoothstep(0.75, 1, v) * -0.05;
      const pleat = 0.020 * Math.sin(u * 9) * Math.sin(v * Math.PI);
      const dir = add(mul(side1, Math.cos(u)), mul(side2, Math.sin(u)));
      const pos = add(add(center, mul(dir, rad)), mul(up, collar + funnel + taper + pleat));
      const dd = smoothstep(0, 0.55, v);
      const rt = Math.exp(-(((v - 0.46) / 0.22) ** 2)) * 0.08;
      return { pos, col: [0.28 + 0.62 * dd + rt, 0.12 + 0.43 * dd - rt * 0.4, 0.13 + 0.40 * dd - rt * 0.4], uv: [0.5 + 0.48 * v * Math.cos(u), 0.5 + 0.48 * v * Math.sin(u)] };
    });
  }

  function appendRectalCarcinoma(lp, lc, luv, li, t0, th0) {
    const { pos: rawC, inNorm: up, side1, side2 } = samplePoint(t0, th0);
    const center = sub(rawC, mul(up, 0.05));
    appendQuadGrid(lp, lc, luv, li, 42, 48, 'abc', (v, uFrac, u) => {
      const lobule = 1 + 0.24 * Math.cos(u * 3 + 0.7) + 0.11 * Math.sin(u * 5);
      const rad = v * 1.32 * lobule;
      const wallPeak = Math.exp(-(((v - 0.50) / 0.26) ** 2));
      const craterFloor = (1 - smoothstep(0.18, 0.44, v)) * 0.34;
      const caul = 0.86 + 0.28 * Math.sin(u * 9 + v * 14) * Math.cos(u * 5 - v * 10);
      let h = 0.92 * wallPeak * caul + craterFloor;
      if (v > 0.84) h *= 1 - smoothstep(0.84, 1.0, v);
      const dir = add(mul(side1, Math.cos(u)), mul(side2, Math.sin(u)));
      const pos = add(add(center, mul(dir, rad)), mul(up, h));
      const um = 1 - smoothstep(0.18, 0.42, v);
      const em = smoothstep(0.76, 1.0, v);
      const tc = [0.62, 0.13, 0.17], uc = [0.86, 0.73, 0.45], mc = [0.90, 0.55, 0.53];
      const col = [0, 1, 2].map((k) => lerp(lerp(tc[k], uc[k], um), mc[k], em));
      return { pos, col, uv: [0.5 + 0.48 * v * Math.cos(u), 0.5 + 0.48 * v * Math.sin(u)] };
    });
  }

  function appendCarcinoma(lp, lc, luv, li, t0, th0) {
    const { pos: rawC, inNorm: up, side1, side2 } = samplePoint(t0, th0);
    const center = sub(rawC, mul(up, 0.05));
    appendQuadGrid(lp, lc, luv, li, 38, 44, 'abc', (v, uFrac, u) => {
      const oval = 1 + 0.18 * Math.cos(u * 2 + 0.4);
      const rad = v * 1.14 * oval;
      const wallPeak = Math.exp(-(((v - 0.56) / 0.24) ** 2));
      const centerFill = (1 - smoothstep(0.28, 0.55, v)) * 0.34;
      const nod = 0.85 + 0.26 * Math.sin(u * 7 + v * 14) * Math.cos(u * 5 - v * 9);
      let h = 0.64 * wallPeak * nod + centerFill;
      if (v > 0.85) h *= 1 - smoothstep(0.85, 1.0, v);
      const dir = add(mul(side1, Math.cos(u)), mul(side2, Math.sin(u)));
      const pos = add(add(center, mul(dir, rad)), mul(up, h));
      const um = 1 - smoothstep(0.24, 0.48, v);
      const em = smoothstep(0.76, 1.0, v);
      const tc = [0.66, 0.15, 0.19], uc = [0.84, 0.71, 0.46], mc = [0.90, 0.55, 0.53];
      const col = [0, 1, 2].map((k) => lerp(lerp(tc[k], uc[k], um), mc[k], em));
      return { pos, col, uv: [0.5 + 0.48 * v * Math.cos(u), 0.5 + 0.48 * v * Math.sin(u)] };
    });
  }

  function appendStenosingCarcinoma(lp, lc, luv, li, t0, th0) {
    const halfSpan = 0.030;
    appendQuadGrid(lp, lc, luv, li, 40, 56, 'abc', (v, uFrac, u) => {
      const t = Math.max(0.01, Math.min(0.97, t0 - halfSpan + v * 2 * halfSpan));
      const ring = Math.max(0, Math.min(RINGS - 1, Math.round(t * (RINGS - 1))));
      const f = centerline[ring];
      const edgeProfile = Math.sin(v * Math.PI);
      const stenosisMask = Math.pow(edgeProfile, 0.72);
      const biasDir = add(mul(f.normal, Math.cos(th0)), mul(f.binormal, Math.sin(th0)));
      const lumenShift = mul(biasDir, -0.16 * stenosisMask);
      const radial = add(mul(f.normal, Math.cos(u)), mul(f.binormal, Math.sin(u)));
      const { r: wallR } = evalWall(t, u);
      const lobe = Math.abs(Math.sin(u * 5 + v * 11) * Math.cos(u * 3 - v * 7));
      const targetR = 0.70 + 0.15 * lobe;
      const r = lerp(wallR + 0.05, targetR, stenosisMask);
      const pos = add(add(f.pos, lumenShift), mul(radial, r));
      const ef = 1 - smoothstep(0.08, 0.24, edgeProfile);
      const fm = smoothstep(0.55, 0.85, lobe) * stenosisMask;
      const tc = [0.58, 0.12, 0.16], fc = [0.84, 0.70, 0.44], mc = [0.90, 0.55, 0.53];
      const col = [0, 1, 2].map((k) => lerp(lerp(tc[k], fc[k], 0.55 * fm), mc[k], ef));
      return { pos, col, uv: [uFrac * 3.0, v * 2.0] };
    });
  }

  function buildTeachingMode() {
    activeDiverticula = SIGMOID_DIVERTICULA.slice();
    hasRectalCarcinomaWall = true;
    rectalCarcinomaT = 0.068;
    rectalCarcinomaTheta = -0.35;
    hasCarcinomaWall = true;
    carcinomaT = 0.735;
    carcinomaTheta = 0.25;
    hasStenosingWall = true;
    stenosingT = 0.835;
    stenosingTheta = 0.15;
    rebuildWall();

    const lp = [], lc = [], luv = [], li = [];
    for (const [t0, th0, , , , outerR] of activeDiverticula) {
      appendDiverticulum(lp, lc, luv, li, t0, th0, outerR);
    }
    const divEnd = li.length;

    appendSessile(lp, lc, luv, li, 0.365, 0.40, 4.5, 0.0, true);
    appendPolypCarpet(lp, lc, luv, li, 0.485, -0.30, 0x51A7B3);
    appendPedunculated(lp, lc, luv, li, 0.600, -0.50, 9.0, 0.15);
    const polypEnd = li.length;

    appendRectalCarcinoma(rectalCarcinomaT, rectalCarcinomaTheta);
    appendCarcinoma(carcinomaT, carcinomaTheta);
    const carcEnd = li.length;

    appendStenosingCarcinoma(stenosingT, stenosingTheta);

    lesionGroups = [
      { start: 0, count: divEnd, materialIndex: 0 },
      { start: divEnd, count: polypEnd - divEnd, materialIndex: 1 },
      { start: polypEnd, count: carcEnd - polypEnd, materialIndex: 2 },
      { start: carcEnd, count: li.length - carcEnd, materialIndex: 3 }
    ];
    finalizeLesions(lp, lc, luv, li);

    const anchorSpecs = [
      [1, 0.068, -0.35, 26.0],
      [2, 0.130,  0.00,  0.0],
      [3, 0.231,  0.22,  7.0],
      [4, 0.365,  0.40,  4.5],
      [5, 0.485, -0.30, 36.0],
      [6, 0.600, -0.50,  9.0],
      [7, 0.735,  0.25, 22.0],
      [8, 0.835,  0.15, 38.0],
      [9, 0.955,  0.00,  0.0]
    ];
    anchors = anchorSpecs.map(([id, t, th, sizeMm]) => {
      const meta = getTeachingMetadata(id) || TEACHING_METADATA.find((m) => m.id === id);
      if (id === 9) {
        const endFrame = centerline[Math.round(0.985 * (RINGS - 1))];
        return { ...meta, t, heightCm: cmForT(t), sizeMm, worldPos: endFrame.pos, inwardNormal: mul(endFrame.tangent, -1) };
      }
      const { pos, inNorm } = samplePoint(t, th);
      return { ...meta, t, heightCm: cmForT(t), sizeMm, worldPos: pos, inwardNormal: inNorm };
    });
  }

  function buildSearchMode(seed) {
    activeDiverticula = [];
    hasRectalCarcinomaWall = false;
    hasCarcinomaWall = false;
    hasStenosingWall = false;
    rebuildWall();

    const rand = makeRng(seed);
    const count = 5 + Math.floor(rand() * 3);
    const tMin = 0.12;
    const tMax = 0.85;
    const span = (tMax - tMin) / count;

    const lp = [], lc = [], luv = [], li = [];
    anchors = [];

    for (let i = 0; i < count; i++) {
      const slotStart = tMin + i * span;
      const t = slotStart + span * (0.16 + rand() * 0.68);
      const th = -Math.PI + rand() * (Math.PI * 2);
      const sizeMm = Math.round((4.5 + rand() * 11.0) * 10) / 10;
      const isPedunculated = sizeMm >= 8.5 && rand() > 0.25;
      const heightCm = cmForT(t);

      const { pos, inNorm } = samplePoint(t, th);
      anchors.push({
        id: i + 1,
        t,
        heightCm,
        sizeMm,
        category: 'polyp',
        morphLabel: isPedunculated ? localizedMorphLabel('polyp', 'Gestielter Polyp', 'Pedunculated Polyp') : localizedMorphLabel('polyp', 'Sessiler Polyp', 'Sessile Polyp'),
        segment: segmentNameForT(t),
        title: formatLesionTitle(isPedunculated ? localizedMorphLabel('polyp', 'Gestielter Polyp', 'Pedunculated Polyp') : localizedMorphLabel('polyp', 'Sessiler Polyp', 'Sessile Polyp'), i + 1, heightCm, sizeMm),
        worldPos: pos,
        inwardNormal: inNorm
      });

      if (isPedunculated) {
        appendPedunculated(lp, lc, luv, li, t, th, sizeMm, -0.22 + rand() * 0.44);
      } else {
        appendSessile(lp, lc, luv, li, t, th, sizeMm, rand() * Math.PI * 2, false);
      }
    }

    lesionGroups = [
      { start: 0, count: 0, materialIndex: 0 },
      { start: 0, count: li.length, materialIndex: 1 },
      { start: li.length, count: 0, materialIndex: 2 },
      { start: li.length, count: 0, materialIndex: 3 }
    ];
    finalizeLesions(lp, lc, luv, li);
  }

  function buildFindingsMode(seed) {
    const rand = makeRng(seed);

    // 1. Blande Sigmadivertikulose (3 bis 7 Divertikel)
    activeDiverticula = [];
    const divCount = 3 + Math.floor(rand() * 5);
    for (let i = 0; i < divCount; i++) {
      let t = 0.16, th = 0.0;
      for (let attempt = 0; attempt < 30; attempt++) {
        t = 0.155 + rand() * 0.133;
        th = -Math.PI + rand() * (Math.PI * 2);
        const ok = activeDiverticula.every(
          (d) => Math.abs(d[0] - t) >= 0.015 || Math.abs(angDiff(d[1], th)) >= 0.55
        );
        if (ok) break;
      }
      const sc = 0.82 + rand() * 0.36;
      activeDiverticula.push([t, th, 0.0092 * sc, 0.24 * sc, 0.85 * sc, 0.34 * sc]);
    }

    // 2. Zufaelliger Karzinom-Typ (0 = Rektumkarzinom, 1 = Umschriebenes Kolonkarzinom, 2 = Subtotal stenosierend)
    hasRectalCarcinomaWall = false;
    hasCarcinomaWall = false;
    hasStenosingWall = false;

    const carcinomaVariant = Math.floor(rand() * 3);
    let chosenCarcT = 0.735;
    let chosenCarcSizeMm = 23.0;

    if (carcinomaVariant === 0) {
      hasRectalCarcinomaWall = true;
      rectalCarcinomaT = 0.050 + rand() * 0.055;
      rectalCarcinomaTheta = -Math.PI + rand() * (Math.PI * 2);
      chosenCarcT = rectalCarcinomaT;
      chosenCarcSizeMm = Math.round((21.0 + rand() * 7.0) * 10) / 10;
    } else if (carcinomaVariant === 1) {
      hasCarcinomaWall = true;
      carcinomaT = 0.35 + rand() * 0.47;
      carcinomaTheta = -Math.PI + rand() * (Math.PI * 2);
      chosenCarcT = carcinomaT;
      chosenCarcSizeMm = Math.round((18.5 + rand() * 7.0) * 10) / 10;
    } else {
      hasStenosingWall = true;
      stenosingT = 0.36 + rand() * 0.46;
      stenosingTheta = -Math.PI + rand() * (Math.PI * 2);
      chosenCarcT = stenosingT;
      chosenCarcSizeMm = Math.round((34.0 + rand() * 10.0) * 10) / 10;
    }

    // 3. Ein zufaelliger Polypenrasen
    let carpetT = 0.48;
    let carpetTheta = 0.0;
    for (let attempt = 0; attempt < 40; attempt++) {
      carpetT = 0.32 + rand() * 0.50;
      carpetTheta = -Math.PI + rand() * (Math.PI * 2);
      if (Math.abs(carpetT - chosenCarcT) >= 0.085) break;
    }
    const carpetSizeMm = Math.round((32.0 + rand() * 10.0) * 10) / 10;
    const carpetSeed = Math.floor(rand() * 0xffffffff) >>> 0;

    // 4. 2 bis 4 einzelne Polypen unterschiedlicher Groesse
    const polypSpecs = [];
    const polypCount = 2 + Math.floor(rand() * 3);
    for (let i = 0; i < polypCount; i++) {
      let t = 0.55, th = 0.0;
      for (let attempt = 0; attempt < 40; attempt++) {
        t = 0.14 + rand() * 0.71;
        th = -Math.PI + rand() * (Math.PI * 2);
        if (Math.abs(t - chosenCarcT) < 0.065) continue;
        if (Math.abs(t - carpetT) < 0.060) continue;
        if (activeDiverticula.some((d) => Math.abs(d[0] - t) < 0.022 && Math.abs(angDiff(d[1], th)) < 0.65)) continue;
        if (polypSpecs.some((p) => Math.abs(p.t - t) < 0.035 && Math.abs(angDiff(p.th, th)) < 0.70)) continue;
        break;
      }
      const sizeMm = Math.round((4.5 + rand() * 10.5) * 10) / 10;
      const isPedunculated = sizeMm >= 8.5 && rand() > 0.25;
      polypSpecs.push({ t, th, sizeMm, isPedunculated, phase: isPedunculated ? (-0.22 + rand() * 0.44) : (rand() * Math.PI * 2) });
    }

    rebuildWall();

    const lp = [], lc = [], luv = [], li = [];
    anchors = [];

    for (const [t0, th0, , , , outerR] of activeDiverticula) {
      appendDiverticulum(lp, lc, luv, li, t0, th0, outerR);
      const { pos, inNorm } = samplePoint(t0, th0);
      const divMm = Math.round(outerR * 20.0 * 10) / 10;
      anchors.push({
        id: 0,
        t: t0,
        heightCm: cmForT(t0),
        sizeMm: divMm,
        category: 'diverticula',
        morphLabel: localizedMorphLabel('diverticula', 'Sigmadivertikel', 'Sigmoid Diverticulum'),
        segment: segmentNameForT(t0),
        title: '',
        worldPos: pos,
        inwardNormal: inNorm
      });
    }
    const divEnd = li.length;

    for (const p of polypSpecs) {
      if (p.isPedunculated) {
        appendPedunculated(lp, lc, luv, li, p.t, p.th, p.sizeMm, p.phase);
      } else {
        appendSessile(lp, lc, luv, li, p.t, p.th, p.sizeMm, p.phase, false);
      }
      const { pos, inNorm } = samplePoint(p.t, p.th);
      const morphLabel = p.isPedunculated ? localizedMorphLabel('polyp', 'Gestielter Polyp', 'Pedunculated Polyp') : localizedMorphLabel('polyp', 'Sessiler Polyp', 'Sessile Polyp');
      anchors.push({
        id: 0,
        t: p.t,
        heightCm: cmForT(p.t),
        sizeMm: p.sizeMm,
        category: 'polyp',
        morphLabel,
        segment: segmentNameForT(p.t),
        title: '',
        worldPos: pos,
        inwardNormal: inNorm
      });
    }
    appendPolypCarpet(lp, lc, luv, li, carpetT, carpetTheta, carpetSeed);
    {
      const { pos, inNorm } = samplePoint(carpetT, carpetTheta);
      anchors.push({
        id: 0,
        t: carpetT,
        heightCm: cmForT(carpetT),
        sizeMm: carpetSizeMm,
        category: 'polyp_carpet',
        morphLabel: localizedMorphLabel('polyp_carpet', 'Polypenrasen', 'Polyp Carpet'),
        segment: segmentNameForT(carpetT),
        title: '',
        worldPos: pos,
        inwardNormal: inNorm
      });
    }
    const polypEnd = li.length;

    if (carcinomaVariant === 0) {
      appendRectalCarcinoma(lp, lc, luv, li, rectalCarcinomaT, rectalCarcinomaTheta);
      const { pos, inNorm } = samplePoint(rectalCarcinomaT, rectalCarcinomaTheta);
      anchors.push({
        id: 0,
        t: rectalCarcinomaT,
        heightCm: cmForT(rectalCarcinomaT),
        sizeMm: chosenCarcSizeMm,
        category: 'rectal_carcinoma',
        morphLabel: localizedMorphLabel('rectal_carcinoma', 'Rektumkarzinom', 'Rectal Carcinoma'),
        segment: segmentNameForT(rectalCarcinomaT),
        title: '',
        worldPos: pos,
        inwardNormal: inNorm
      });
    } else if (carcinomaVariant === 1) {
      appendCarcinoma(lp, lc, luv, li, carcinomaT, carcinomaTheta);
      const { pos, inNorm } = samplePoint(carcinomaT, carcinomaTheta);
      anchors.push({
        id: 0,
        t: carcinomaT,
        heightCm: cmForT(carcinomaT),
        sizeMm: chosenCarcSizeMm,
        category: 'carcinoma',
        morphLabel: localizedMorphLabel('carcinoma', 'Umschriebenes Kolonkarzinom', 'Circumscribed Colon Carcinoma'),
        segment: segmentNameForT(carcinomaT),
        title: '',
        worldPos: pos,
        inwardNormal: inNorm
      });
    }
    const carcEnd = li.length;

    if (carcinomaVariant === 2) {
      appendStenosingCarcinoma(lp, lc, luv, li, stenosingT, stenosingTheta);
      const { pos, inNorm } = samplePoint(stenosingT, stenosingTheta);
      anchors.push({
        id: 0,
        t: stenosingT,
        heightCm: cmForT(stenosingT),
        sizeMm: chosenCarcSizeMm,
        category: 'stenosing_carcinoma',
        morphLabel: localizedMorphLabel('stenosing_carcinoma', 'Subtotal stenosierendes Karzinom', 'Subtotal Stenosing Carcinoma'),
        segment: segmentNameForT(stenosingT),
        title: '',
        worldPos: pos,
        inwardNormal: inNorm
      });
    }

    anchors.sort((a, b) => a.t - b.t);
    anchors.forEach((a, idx) => {
      a.id = idx + 1;
      a.title = formatLesionTitle(a.morphLabel, a.id, a.heightCm);
    });

    lesionGroups = [
      { start: 0, count: divEnd, materialIndex: 0 },
      { start: divEnd, count: polypEnd - divEnd, materialIndex: 1 },
      { start: polypEnd, count: carcEnd - polypEnd, materialIndex: 2 },
      { start: carcEnd, count: li.length - carcEnd, materialIndex: 3 }
    ];
    finalizeLesions(lp, lc, luv, li);
  }

  buildTeachingMode();

  return {
    backend: 'JS-Fallback (bereit für C++20/WASM)',
    centerline,
    get anchors() { return anchors; },
    buildTeachingMode,
    buildSearchMode,
    buildFindingsMode,
    getWallMesh: () => ({ positions: wallPositions, normals: wallNormals, colors: wallColors, uvs: wallUvs, indices: wallIndices }),
    getLesionMesh: () => ({ positions: lesionPositions, normals: lesionNormals, colors: lesionColors, uvs: lesionUvs, indices: lesionIndices, groups: lesionGroups })
  };
}
