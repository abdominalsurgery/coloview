// Adaptierte anatomische Übersichtskarte nach Henry Gray, "Anatomy of the Human Body" (1918, Plate 1085, Public Domain)
const MINIMAP_LABELS = {
  de: {
    transverse: 'Transversum',
    ascending: 'Ascendens',
    cecum: 'Zökum',
    ileum: 'Ileum',
    descending: 'Descendens',
    sigmoid: 'Sigma',
    rectum: 'Rektum'
  },
  en: {
    transverse: 'Transverse',
    ascending: 'Ascending',
    cecum: 'Cecum',
    ileum: 'Ileum',
    descending: 'Descending',
    sigmoid: 'Sigmoid',
    rectum: 'Rectum'
  }
};

export class ColonMinimap {
  constructor(canvas, anchors, onSelectT, lang = 'de') {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.anchors = anchors || [];
    this.onSelectT = onSelectT;
    this.lang = lang === 'en' ? 'en' : 'de';

    this.pathPoints = [
      { t: 0.00, x: 0.50, y: 0.90 }, // Rektum distal
      { t: 0.075, x: 0.52, y: 0.83 }, // Rektumampulle
      { t: 0.15, x: 0.62, y: 0.79 }, // Übergang Rektum-Sigma
      { t: 0.23, x: 0.73, y: 0.73 }, // Sigmaschlinge (Divertikulose)
      { t: 0.31, x: 0.79, y: 0.63 }, // Proximales Sigma
      { t: 0.42, x: 0.80, y: 0.48 }, // Colon descendens
      { t: 0.50, x: 0.78, y: 0.26 }, // Flexura lienalis
      { t: 0.60, x: 0.53, y: 0.32 }, // Colon transversum
      { t: 0.70, x: 0.25, y: 0.28 }, // Flexura hepatica
      { t: 0.78, x: 0.23, y: 0.49 }, // Colon ascendens
      { t: 0.89, x: 0.25, y: 0.68 }, // Zökum / Bauhin-Klappe
      { t: 0.955, x: 0.32, y: 0.675 }, // Terminales Ileum
      { t: 1.00, x: 0.39, y: 0.685 }  // Terminales Ileum proximal
    ];

    this.stationScreenCoords = [];
    this.bgLayer = this.prerenderEngravingBackground();

    if (this.canvas && this.onSelectT) {
      this.canvas.addEventListener('click', (e) => this.handleClick(e));
    }
  }

  setAnchors(anchors) {
    this.anchors = anchors || [];
  }

  setLocale(lang) {
    this.lang = lang === 'en' ? 'en' : 'de';
    this.bgLayer = this.prerenderEngravingBackground();
  }

  sampleMapPoint(t) {
    const clamped = Math.max(0, Math.min(1, t));
    for (let i = 0; i < this.pathPoints.length - 1; i++) {
      const a = this.pathPoints[i];
      const b = this.pathPoints[i + 1];
      if (clamped >= a.t && clamped <= b.t) {
        const u = (clamped - a.t) / Math.max(1e-5, b.t - a.t);
        const su = u * u * (3 - 2 * u);
        return {
          x: a.x + (b.x - a.x) * su,
          y: a.y + (b.y - a.y) * su,
          dx: b.x - a.x,
          dy: b.y - a.y
        };
      }
    }
    const last = this.pathPoints[this.pathPoints.length - 1];
    return { x: last.x, y: last.y, dx: 0, dy: 1 };
  }

  prerenderEngravingBackground() {
    const w = this.canvas.width;
    const h = this.canvas.height;
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const ctx = off.getContext('2d');

    const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.48, 12, w * 0.5, h * 0.5, w * 0.68);
    bgGrad.addColorStop(0, '#181c28');
    bgGrad.addColorStop(1, '#0d0f16');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
    ctx.lineWidth = 1;
    for (let gx = 24; gx < w; gx += 28) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
    }
    for (let gy = 24; gy < h; gy += 28) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    }

    // Terminales Ileum & Appendix vermiformis
    ctx.save();
    ctx.strokeStyle = '#64748b';
    ctx.fillStyle = '#332934';
    ctx.lineWidth = 1.8;

    ctx.beginPath();
    ctx.moveTo(w * 0.38, h * 0.66);
    ctx.quadraticCurveTo(w * 0.31, h * 0.65, w * 0.26, h * 0.66);
    ctx.lineTo(w * 0.26, h * 0.70);
    ctx.quadraticCurveTo(w * 0.31, h * 0.69, w * 0.38, h * 0.71);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(w * 0.28, h * 0.74);
    ctx.bezierCurveTo(w * 0.33, h * 0.79, w * 0.36, h * 0.75, w * 0.38, h * 0.80);
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#3f2e3a';
    ctx.stroke();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = '#7c8ba1';
    ctx.stroke();
    ctx.restore();

    // Haustrierte Dickdarm-Silhouette
    const steps = 110;
    const leftPts = [];
    const rightPts = [];

    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * 0.91;
      const p = this.sampleMapPoint(t);
      const len = Math.hypot(p.dx, p.dy) || 1;
      const nx = -p.dy / len;
      const ny = p.dx / len;

      const baseHalfW = (11 + 8 * t) * (w / 260);
      const haustraMask = t > 0.10 && t < 0.96 ? 1.0 : 0.25;
      const haustraBulge = haustraMask * (3.2 * (w / 260)) * Math.abs(Math.sin(t * 58));
      const halfW = baseHalfW + haustraBulge;

      leftPts.push({ x: p.x * w + nx * halfW, y: p.y * h + ny * halfW, t });
      rightPts.push({ x: p.x * w - nx * halfW, y: p.y * h - ny * halfW, t });
    }

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(leftPts[0].x, leftPts[0].y);
    for (let i = 1; i < leftPts.length; i++) ctx.lineTo(leftPts[i].x, leftPts[i].y);
    for (let i = rightPts.length - 1; i >= 0; i--) ctx.lineTo(rightPts[i].x, rightPts[i].y);
    ctx.closePath();

    ctx.fillStyle = '#34232d';
    ctx.fill();
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = '#94a3b8';
    ctx.stroke();

    // Haustrenfalten-Schraffur
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.22)';
    ctx.lineWidth = 1.0;
    for (let i = 8; i < steps - 4; i += 3) {
      if (Math.sin((i / steps) * 58) > 0.65) {
        ctx.beginPath();
        ctx.moveTo(leftPts[i].x, leftPts[i].y);
        ctx.quadraticCurveTo(
          (leftPts[i].x + rightPts[i].x) * 0.5,
          (leftPts[i].y + rightPts[i].y) * 0.5 + 3,
          rightPts[i].x,
          rightPts[i].y
        );
        ctx.stroke();
      }
    }

    // Taenia libera
    ctx.beginPath();
    for (let i = 12; i <= steps - 4; i++) {
      const p = this.sampleMapPoint(i / steps);
      const px = p.x * w;
      const py = p.y * h;
      if (i === 12) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
    ctx.lineWidth = 2.0;
    ctx.setLineDash([4, 2]);
    ctx.stroke();
    ctx.restore();

    // Abschnittsbeschriftungen
    const lbl = MINIMAP_LABELS[this.lang] || MINIMAP_LABELS.de;
    ctx.fillStyle = 'rgba(203, 213, 225, 0.68)';
    ctx.font = '600 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(lbl.transverse, w * 0.52, h * 0.18);
    ctx.fillText(lbl.ascending, w * 0.12, h * 0.48);
    ctx.fillText(lbl.cecum, w * 0.14, h * 0.72);
    ctx.fillText(lbl.ileum, w * 0.41, h * 0.61);
    ctx.fillText(lbl.descending, w * 0.90, h * 0.44);
    ctx.fillText(lbl.sigmoid, w * 0.86, h * 0.77);
    ctx.fillText(lbl.rectum, w * 0.50, h * 0.97);

    return off;
  }

  render(currentT, yawRad, discoveredIds, activeStationId, showPins = true) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(this.bgLayer, 0, 0);

    ctx.save();
    ctx.beginPath();
    const tubeSteps = Math.max(2, Math.round(currentT * 90));
    for (let i = 0; i <= tubeSteps; i++) {
      const t = (i / tubeSteps) * currentT;
      const p = this.sampleMapPoint(t);
      if (i === 0) ctx.moveTo(p.x * w, p.y * h);
      else ctx.lineTo(p.x * w, p.y * h);
    }
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();

    this.stationScreenCoords = [];
    for (const anchor of this.anchors) {
      const isDiscovered = discoveredIds.has(anchor.id);
      if (!showPins && !isDiscovered) continue;

      const p = this.sampleMapPoint(anchor.t);
      const sx = p.x * w;
      const sy = p.y * h;
      this.stationScreenCoords.push({ id: anchor.id, t: anchor.t, x: sx, y: sy });

      const isActive = activeStationId === anchor.id;
      const fill = isDiscovered ? '#10b981' : 'rgba(255, 255, 255, 0.22)';
      const stroke = isDiscovered ? '#a7f3d0' : '#cbd5e1';

      ctx.beginPath();
      ctx.arc(sx, sy, isActive ? 7.5 : 5.8, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.lineWidth = isActive ? 2.2 : 1.4;
      ctx.strokeStyle = stroke;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(anchor.id), sx, sy);
    }

    const tip = this.sampleMapPoint(currentT);
    const tx = tip.x * w;
    const ty = tip.y * h;
    const baseAngle = Math.atan2(tip.dy, tip.dx) - yawRad;

    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(baseAngle);

    const coneGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
    coneGrad.addColorStop(0, 'rgba(253, 224, 71, 0.72)');
    coneGrad.addColorStop(1, 'rgba(253, 224, 71, 0.0)');
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 24, -0.45, 0.45);
    ctx.closePath();
    ctx.fillStyle = coneGrad;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = '#fde047';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#090a0f';
    ctx.stroke();
    ctx.restore();
  }

  renderSearchEvaluation(polyps, discoveredIds, highlightedId = null) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(this.bgLayer, 0, 0);

    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= 90; i++) {
      const p = this.sampleMapPoint((i / 90) * 0.96);
      if (i === 0) ctx.moveTo(p.x * w, p.y * h);
      else ctx.lineTo(p.x * w, p.y * h);
    }
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 2.6;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.restore();

    for (const polyp of polyps) {
      const p = this.sampleMapPoint(polyp.t);
      const sx = p.x * w;
      const sy = p.y * h;
      const found = discoveredIds.has(polyp.id);
      const isHighlighted = highlightedId === polyp.id;

      if (isHighlighted) {
        ctx.beginPath();
        ctx.arc(sx, sy, 14, 0, Math.PI * 2);
        ctx.fillStyle = found ? 'rgba(16, 185, 129, 0.28)' : 'rgba(244, 63, 94, 0.28)';
        ctx.fill();
      }

      ctx.beginPath();
      ctx.arc(sx, sy, isHighlighted ? 9.5 : 7.8, 0, Math.PI * 2);
      ctx.fillStyle = found ? '#10b981' : '#e11d48';
      ctx.fill();
      ctx.lineWidth = isHighlighted ? 2.5 : 1.6;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(polyp.id), sx, sy);
    }
  }

  handleClick(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    const cx = (e.clientX - rect.left) * scaleX;
    const cy = (e.clientY - rect.top) * scaleY;

    for (const st of this.stationScreenCoords) {
      if (Math.hypot(cx - st.x, cy - st.y) < 16) {
        this.onSelectT(st.t);
        return;
      }
    }

    let bestT = null;
    let bestDist = 24;
    for (let i = 0; i <= 100; i++) {
      const t = i / 100;
      const p = this.sampleMapPoint(t);
      const d = Math.hypot(cx - p.x * this.canvas.width, cy - p.y * this.canvas.height);
      if (d < bestDist) {
        bestDist = d;
        bestT = t;
      }
    }
    if (bestT !== null) {
      this.onSelectT(bestT);
    }
  }
}
