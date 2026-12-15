import * as THREE from 'three';

function createProceduralMucosaTextures(size = 512) {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d');

  cCtx.fillStyle = '#fff5f6';
  cCtx.fillRect(0, 0, size, size);

  const drawBranch = (ctx, x, y, angle, length, width, depth, alphaScale = 1.0) => {
    if (depth <= 0 || length < 3) return;
    const x2 = x + Math.cos(angle) * length;
    const y2 = y + Math.sin(angle) * length;

    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        ctx.beginPath();
        ctx.moveTo(x + ox, y + oy);
        ctx.lineTo(x2 + ox, y2 + oy);
        ctx.strokeStyle =
          depth > 2
            ? `rgba(185, 58, 76, ${0.22 * alphaScale})`
            : `rgba(205, 72, 88, ${0.14 * alphaScale})`;
        ctx.lineWidth = width;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }

    const spread = 0.42 + Math.random() * 0.25;
    drawBranch(ctx, x2, y2, angle - spread, length * 0.76, width * 0.72, depth - 1, alphaScale);
    drawBranch(ctx, x2, y2, angle + spread, length * 0.74, width * 0.72, depth - 1, alphaScale);
  };

  for (let i = 0; i < 18; i++) {
    drawBranch(
      cCtx,
      Math.random() * size,
      Math.random() * size,
      Math.random() * Math.PI * 2,
      26 + Math.random() * 18,
      2.2,
      5,
      1.0
    );
  }

  const heightData = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const macro = Math.sin(u * 4 + Math.cos(v * 3)) * Math.cos(v * 4);
      const micro = Math.sin(u * 18 + v * 11) * 0.35 + Math.cos(u * 23 - v * 19) * 0.35;
      heightData[y * size + x] = macro * 0.6 + micro * 0.4;
    }
  }

  const normalCanvas = document.createElement('canvas');
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext('2d');
  const nImg = nCtx.createImageData(size, size);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');
  const rImg = rCtx.createImageData(size, size);

  const strength = 1.6;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const ym = (y - 1 + size) % size;
      const yp = (y + 1) % size;

      const dx = (heightData[y * size + xp] - heightData[y * size + xm]) * strength;
      const dy = (heightData[yp * size + x] - heightData[ym * size + x]) * strength;
      const len = Math.hypot(dx, dy, 1.0);

      const idx = (y * size + x) * 4;
      nImg.data[idx + 0] = ((-dx / len) * 0.5 + 0.5) * 255;
      nImg.data[idx + 1] = ((-dy / len) * 0.5 + 0.5) * 255;
      nImg.data[idx + 2] = ((1.0 / len) * 0.5 + 0.5) * 255;
      nImg.data[idx + 3] = 255;

      const h = heightData[y * size + x];
      const roughVal = Math.max(45, Math.min(135, Math.round(85 + h * 32)));
      rImg.data[idx + 0] = roughVal;
      rImg.data[idx + 1] = roughVal;
      rImg.data[idx + 2] = roughVal;
      rImg.data[idx + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const wrapAndRepeat = (canvas, isSRGB = false, repX = 36, repY = 4) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repX, repY);
    if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  return {
    stylizedWallMap: wrapAndRepeat(colorCanvas, true, 36, 4),
    stylizedLesionMap: wrapAndRepeat(colorCanvas, true, 2, 2),
    normalMapWall: wrapAndRepeat(normalCanvas, false, 36, 4),
    normalMapLesion: wrapAndRepeat(normalCanvas, false, 2, 2),
    roughnessMapWall: wrapAndRepeat(roughCanvas, false, 36, 4),
    roughnessMapLesion: wrapAndRepeat(roughCanvas, false, 2, 2)
  };
}

// Erzeugt direkt aus einem echten Endoskopie-Foto eine feine Normal-Map für organisches Lichtspiel
function buildNormalMapFromImage(img, repX, repY, clamp = false, strength = 1.8) {
  const size = 256;
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = size;
  srcCanvas.height = size;
  const sCtx = srcCanvas.getContext('2d');
  sCtx.drawImage(img, 0, 0, size, size);
  const srcData = sCtx.getImageData(0, 0, size, size).data;

  const lum = new Float32Array(size * size);
  for (let i = 0; i < size * size; i++) {
    lum[i] = (0.299 * srcData[i * 4] + 0.587 * srcData[i * 4 + 1] + 0.114 * srcData[i * 4 + 2]) / 255.0;
  }

  const outCanvas = document.createElement('canvas');
  outCanvas.width = size;
  outCanvas.height = size;
  const oCtx = outCanvas.getContext('2d');
  const outImg = oCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const xm = clamp ? Math.max(0, x - 1) : (x - 1 + size) % size;
      const xp = clamp ? Math.min(size - 1, x + 1) : (x + 1) % size;
      const ym = clamp ? Math.max(0, y - 1) : (y - 1 + size) % size;
      const yp = clamp ? Math.min(size - 1, y + 1) : (y + 1) % size;

      const dx = (lum[y * size + xp] - lum[y * size + xm]) * strength;
      const dy = (lum[yp * size + x] - lum[ym * size + x]) * strength;
      const len = Math.hypot(dx, dy, 1.0);

      const idx = (y * size + x) * 4;
      outImg.data[idx + 0] = ((-dx / len) * 0.5 + 0.5) * 255;
      outImg.data[idx + 1] = ((-dy / len) * 0.5 + 0.5) * 255;
      outImg.data[idx + 2] = ((1.0 / len) * 0.5 + 0.5) * 255;
      outImg.data[idx + 3] = 255;
    }
  }
  oCtx.putImageData(outImg, 0, 0);

  const tex = new THREE.CanvasTexture(outCanvas);
  const wrap = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repX, repY);
  tex.needsUpdate = true;
  return tex;
}

function makePhysicalMucosaMat(map, normalMap, roughnessMap, enableAntiTiling = false) {
  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    map,
    normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughnessMap,
    roughness: 0.42,
    metalness: 0.0,
    clearcoat: 0.72,
    clearcoatRoughness: 0.16,
    sheen: 0.4,
    sheenColor: new THREE.Color(0xff9eb0)
  });

  const antiTilingUniform = { value: 0.0 };
  mat.userData.antiTilingUniform = antiTilingUniform;

  mat.customProgramCacheKey = () => (enableAntiTiling ? 'mucosa-antitiling-v8' : 'mucosa-standard-v8');

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uAntiTiling = antiTilingUniform;

    // Uniform uAntiTiling immer deklarieren (auch fuer Pathologie-Materialien ohne Anti-Tiling)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <common>',
      `#include <common>
uniform float uAntiTiling;`
    );

    if (enableAntiTiling) {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>

// Prozedurales Schleimhaut-Hoehenfeld fuer realistische Faeltelung & feines Mukosa-Relief
float evalMucosalMicroHeight(vec2 uv) {
  // uv.x laeuft entlang des Darms (0..22), uv.y um den Umfang (0..3)
  float theta = uv.y * 2.0943951; // 2*PI / 3
  float taeniae = 0.58 + 0.42 * cos(3.0 * theta + 0.45 * sin(uv.x * 0.75));
  float warp = 1.65 * sin(uv.x * 0.48 + cos(uv.y * 1.9)) * cos(uv.y * 1.4 - sin(uv.x * 0.37));

  // Feine quere Schleimhautfalten (Plicae) auf den Haustrenflanken
  float plicaPrimary = pow(max(0.0, sin(uv.x * 16.5 + warp)), 2.2) * taeniae;
  float plicaFine = sin(uv.x * 46.0 + warp * 1.6 + sin(uv.y * 9.0) * 1.2) * 0.35;

  // Feine innominate Mukosa-Furchen (Gitterstruktur der Dickdarmschleimhaut)
  float gridA = sin(uv.x * 115.0 + uv.y * 55.0 + warp);
  float gridB = cos(uv.x * 95.0 - uv.y * 72.0 - warp * 0.8);
  float innominate = gridA * gridB * 0.22;

  return plicaPrimary * 0.65 + plicaFine * 0.22 + innominate * 0.13;
}

vec3 perturbMucosalNormal(vec3 surfPos, vec3 surfNorm, vec2 uv, float strength) {
  float h0 = evalMucosalMicroHeight(uv);
  float hx = evalMucosalMicroHeight(uv + vec2(0.0025, 0.0));
  float hy = evalMucosalMicroHeight(uv + vec2(0.0, 0.0025));
  float dHdx = (hx - h0) / 0.0025;
  float dHdy = (hy - h0) / 0.0025;

  vec3 dPosX = dFdx(surfPos);
  vec3 dPosY = dFdy(surfPos);
  vec2 dUvX = dFdx(uv);
  vec2 dUvY = dFdy(uv);

  float dHds = dHdx * dUvX.x + dHdy * dUvY.x;
  float dHdt = dHdx * dUvX.y + dHdy * dUvY.y;

  vec3 r1 = cross(dPosY, surfNorm);
  vec3 r2 = cross(surfNorm, dPosX);
  float det = dot(dPosX, r1);
  if (abs(det) < 1e-7) return surfNorm;

  vec3 surfGrad = sign(det) * (dHds * r1 + dHdt * r2);
  return normalize(abs(det) * surfNorm - strength * surfGrad);
}`
        )
        .replace(
          '#include <map_fragment>',
          `
          #ifdef USE_MAP
            vec4 sampledDiffuseColor = texture2D( map, vMapUv );
            if (uAntiTiling > 0.5) {
              // Dual-UV organisches Anti-Tiling (bricht jede sichtbare Kachel-Wiederholung auf)
              vec2 uvRot = vec2(-vMapUv.y * 0.79 + 0.37, vMapUv.x * 0.83 + 0.19);
              vec4 sampledAlt = texture2D( map, uvRot );
              float blendMask = 0.5 + 0.5 * sin(vMapUv.x * 2.1 + cos(vMapUv.y * 2.4)) * cos(vMapUv.y * 1.9 - sin(vMapUv.x * 1.7));
              blendMask = smoothstep(0.15, 0.85, blendMask);
              sampledDiffuseColor = mix(sampledDiffuseColor, sampledAlt, blendMask * 0.58);

              // Subtile Tiefenschattierung in den feinen Schleimhautfaeltelungen
              float microH = evalMucosalMicroHeight(vMapUv);
              float foldShade = clamp(0.88 + microH * 0.24, 0.78, 1.12);
              sampledDiffuseColor.rgb *= foldShade;
            }
            diffuseColor *= sampledDiffuseColor;
          #endif
          `
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
          #include <roughnessmap_fragment>
          if (uAntiTiling > 0.5) {
            float mH = evalMucosalMicroHeight(vMapUv);
            // Feuchterer Schleimfilm auf Faltenkaemmen, etwas tiefere Streuung in den Furchen
            roughnessFactor = clamp(roughnessFactor - mH * 0.14, 0.22, 0.68);
          }
          `
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
          #include <normal_fragment_maps>
          if (uAntiTiling > 0.5) {
            normal = perturbMucosalNormal(-vViewPosition, normal, vMapUv, 0.014);
          }
          `
        );
    }

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `
      #include <lights_fragment_end>
      float fresnel = pow(1.0 - saturate(dot(normalize(vViewPosition), normal)), 2.8);
      float fresnelStrength = (uAntiTiling > 0.5) ? 0.58 : 1.0;
      reflectedLight.directDiffuse += vec3(0.22, 0.045, 0.055) * fresnel * fresnelStrength;
      `
    );
  };

  return mat;
}

function loadTextureWithNormalSafe(url, repX, repY, clamp = false, normalStrength = 1.7) {
  return new Promise((resolve) => {
    const img = new Image();
    const isExternal = (url.startsWith('http://') || url.startsWith('https://')) && !url.startsWith(window.location.origin);
    if (isExternal) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      const tex = new THREE.Texture(img);
      const wrap = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
      tex.wrapS = wrap;
      tex.wrapT = wrap;
      tex.repeat.set(repX, repY);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;

      const nrm = buildNormalMapFromImage(img, repX, repY, clamp, normalStrength);
      resolve({ map: tex, normalMap: nrm, img });
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function preloadImageSafe(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ url, img });
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

export function createMucosaMaterialSet() {
  const proc = createProceduralMucosaTextures(512);

  // Darmwand-Materialien (mit GPU-Anti-Tiling)
  const colonMat = makePhysicalMucosaMat(proc.stylizedWallMap, proc.normalMapWall, proc.roughnessMapWall, true);
  const ileumMat = makePhysicalMucosaMat(proc.stylizedWallMap, proc.normalMapWall, proc.roughnessMapWall, true);

  // Dedizierte Pathologie-Materialien:
  // 0 = Divertikel, 1 = Einzelpolypen & Polypenrasen, 2 = Lokale Karzinome (Rektum/Kolon), 3 = Zirkulaeres Stenosekarzinom
  const diverticulaMat = makePhysicalMucosaMat(proc.stylizedLesionMap, proc.normalMapLesion, proc.roughnessMapLesion, false);
  const polypMat = makePhysicalMucosaMat(proc.stylizedLesionMap, proc.normalMapLesion, proc.roughnessMapLesion, false);
  const carcinomaMat = makePhysicalMucosaMat(proc.stylizedLesionMap, proc.normalMapLesion, proc.roughnessMapLesion, false);
  const stenosingCarcinomaMat = makePhysicalMucosaMat(proc.stylizedLesionMap, proc.normalMapLesion, proc.roughnessMapLesion, false);

  let realTexturingEnabled = false;
  let loadedRealTextures = null;

  function applyCurrentMode() {
    const hasReal = Boolean(loadedRealTextures && loadedRealTextures.colon);
    const useReal = realTexturingEnabled && hasReal;

    colonMat.userData.antiTilingUniform.value = useReal ? 1.0 : 0.0;
    ileumMat.userData.antiTilingUniform.value = useReal ? 1.0 : 0.0;

    if (useReal) {
      const { colon, ileum, diverticula, polyp, carcinoma, stenosingCarcinoma } = loadedRealTextures;

      colonMat.map = colon.map;
      colonMat.normalMap = colon.normalMap;
      colonMat.color.setRGB(1.34, 1.32, 1.32);
      colonMat.normalScale.set(0.78, 0.78);
      colonMat.roughness = 0.36;
      colonMat.clearcoat = 0.80;
      colonMat.clearcoatRoughness = 0.13;

      const il = ileum || colon;
      ileumMat.map = il.map;
      ileumMat.normalMap = il.normalMap;
      ileumMat.color.setRGB(1.32, 1.32, 1.32);
      ileumMat.normalScale.set(0.85, 0.85);
      ileumMat.roughness = 0.42;
      ileumMat.clearcoat = 0.58;
      ileumMat.clearcoatRoughness = 0.18;

      const dv = diverticula || colon;
      diverticulaMat.map = dv.map;
      diverticulaMat.normalMap = dv.normalMap;
      diverticulaMat.color.setRGB(1.34, 1.34, 1.34);
      diverticulaMat.normalScale.set(0.60, 0.60);
      diverticulaMat.clearcoat = 0.65;

      const pl = polyp || colon;
      polypMat.map = pl.map;
      polypMat.normalMap = pl.normalMap;
      polypMat.color.setRGB(1.32, 1.32, 1.32);
      polypMat.normalScale.set(0.68, 0.68);
      polypMat.clearcoat = 0.72;

      const ca = carcinoma || polyp || colon;
      carcinomaMat.map = ca.map;
      carcinomaMat.normalMap = ca.normalMap;
      carcinomaMat.color.setRGB(1.28, 1.28, 1.28);
      carcinomaMat.normalScale.set(0.85, 0.85);
      carcinomaMat.roughness = 0.56;
      carcinomaMat.clearcoat = 0.40;

      // Nahtlose kachelbare Karzinom-Textur für das 360°-zirkuläre Stenosekarzinom
      const st = stenosingCarcinoma || polyp || colon;
      stenosingCarcinomaMat.map = st.map;
      stenosingCarcinomaMat.normalMap = st.normalMap;
      stenosingCarcinomaMat.color.setRGB(1.26, 1.24, 1.24);
      stenosingCarcinomaMat.normalScale.set(0.88, 0.88);
      stenosingCarcinomaMat.roughness = 0.58;
      stenosingCarcinomaMat.clearcoat = 0.38;
    } else {
      colonMat.map = proc.stylizedWallMap;
      colonMat.normalMap = proc.normalMapWall;
      colonMat.color.setRGB(1.0, 1.0, 1.0);
      colonMat.normalScale.set(0.45, 0.45);
      colonMat.clearcoat = 0.72;

      ileumMat.map = proc.stylizedWallMap;
      ileumMat.normalMap = proc.normalMapWall;
      ileumMat.color.setRGB(1.0, 1.0, 1.0);
      ileumMat.normalScale.set(0.55, 0.55);
      ileumMat.clearcoat = 0.60;

      for (const m of [diverticulaMat, polypMat, carcinomaMat, stenosingCarcinomaMat]) {
        m.map = proc.stylizedLesionMap;
        m.normalMap = proc.normalMapLesion;
        m.color.setRGB(1.0, 1.0, 1.0);
        m.normalScale.set(0.45, 0.45);
        m.roughness = 0.42;
        m.clearcoat = 0.72;
      }
    }

    for (const m of [colonMat, ileumMat, diverticulaMat, polypMat, carcinomaMat, stenosingCarcinomaMat]) {
      m.needsUpdate = true;
    }
  }

  async function loadRealEndoscopyTextures() {
    let manifest = null;
    try {
      const resp = await fetch('./textures/manifest.json?v=11', { cache: 'no-cache', credentials: 'same-origin' });
      if (resp.ok) manifest = await resp.json();
    } catch {
      manifest = null;
    }

    const [colon, ileum, diverticula, polyp, carcinoma, stenosingCarcinoma] = await Promise.all([
      loadTextureWithNormalSafe('./textures/colon_mucosa.jpg?v=11', 22, 3, false, 1.5),
      loadTextureWithNormalSafe('./textures/ileum_mucosa.jpg?v=11', 14, 3, false, 1.9),
      loadTextureWithNormalSafe('./textures/diverticula_surface.jpg?v=11', 1, 1, true, 1.6),
      loadTextureWithNormalSafe('./textures/polyp_surface.jpg?v=11', 1, 1, false, 2.0),
      loadTextureWithNormalSafe('./textures/carcinoma_surface.jpg?v=11', 1, 1, true, 2.4),
      loadTextureWithNormalSafe('./textures/stenosing_carcinoma_surface.jpg?v=11', 1, 1, false, 2.4)
    ]);

    const photoKeys = [
      'rectal_carcinoma',
      'normal',
      'diverticula',
      'hyperplastic',
      'polyp_carpet',
      'pedunculated',
      'carcinoma',
      'stenosing_carcinoma',
      'terminal_ileum'
    ];
    const photos = new Map();
    const photoResults = await Promise.all(
      photoKeys.map(async (k) => [k, await preloadImageSafe(`./textures/photos/${k}.jpg?v=11`)])
    );
    for (const [k, res] of photoResults) {
      if (res) photos.set(k, res);
    }

    const pathologyTexCount = [diverticula, polyp, carcinoma, stenosingCarcinoma].filter(Boolean).length;

    if (colon || ileum || pathologyTexCount > 0 || photos.size > 0) {
      loadedRealTextures = {
        colon,
        ileum,
        diverticula,
        polyp,
        carcinoma,
        stenosingCarcinoma,
        manifest,
        photos
      };
    } else {
      loadedRealTextures = null;
    }

    applyCurrentMode();
    return {
      available: Boolean(loadedRealTextures && loadedRealTextures.colon),
      photoCount: photos.size,
      pathologyTexCount,
      manifest
    };
  }

  return {
    colonMat,
    ileumMat,
    lesionMaterials: [diverticulaMat, polypMat, carcinomaMat, stenosingCarcinomaMat],
    loadRealEndoscopyTextures,
    setRealTexturingEnabled(enabled) {
      realTexturingEnabled = Boolean(enabled);
      applyCurrentMode();
    },
    isRealTexturingEnabled() {
      return realTexturingEnabled;
    },
    hasRealTextures() {
      return Boolean(loadedRealTextures && loadedRealTextures.colon);
    },
    getReferencePhoto(stationKey) {
      if (!realTexturingEnabled || !loadedRealTextures) return null;
      const direct = loadedRealTextures.photos.get(stationKey);
      if (direct) return direct;
      if (stationKey === 'rectal_carcinoma' || stationKey === 'stenosing_carcinoma') {
        return loadedRealTextures.photos.get('carcinoma') || null;
      }
      if (stationKey === 'polyp_carpet') {
        return loadedRealTextures.photos.get('pedunculated') || loadedRealTextures.photos.get('hyperplastic') || null;
      }
      return null;
    }
  };
}
