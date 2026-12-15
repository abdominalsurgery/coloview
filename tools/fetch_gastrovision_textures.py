#!/usr/bin/env python3
"""
ColoView · GastroVision Textur- & Pathologie-Generator (v5)
===========================================================
Lädt frei verfügbare Koloskopie-Bilder aus dem Open-Access-Datensatz
"GastroVision" (Jha et al., OSF https://osf.io/84e7f/, Lizenz: CC BY 4.0)
herunter und bereitet sie lokal für ColoView auf:

  1. Artefaktfreie, 100 % nahtlose 3D-Schleimhaut-Texturen (512x512) in ./textures/
     - Automatische Auswahl der saubersten Schleimhaut-Bilder pro Klasse
     - Entfernung eingebrannter weißer Blitzreflexe (Multi-Scale-Inpainting)
     - Entfernung grüner/blauer Endoskop-UI-Balken & Eck-Overlays
     - Multiplikative Flat-Field-Helligkeitsnormalisierung
     - Toroidales Multi-Patch-Splatting für absolut nahtlose, organische Übergänge
       * colon_mucosa.jpg        (Gesunde Dickdarmschleimhaut)
       * ileum_mucosa.jpg        (Samtige Dünndarmschleimhaut / Terminales Ileum)
       * polyp_surface.jpg       (Echte Polypen-Oberfläche für 3D-Polypen)

  2. Radial zentrierte & am Rand weich ausgeblendete 3D-Pathologie-Texturen (512x512):
       * diverticula_surface.jpg (Echtes Divertikel-Ostium für die 12 3D-Sigmadivertikel)
       * carcinoma_surface.jpg   (Echte Kolonkarzinom-Oberfläche für das 3D-Karzinom)

  3. Sauber zugeschnittene klinische Referenzfotos (640x480) in ./textures/photos/
       * normal.jpg, diverticula.jpg, hyperplastic.jpg,
         pedunculated.jpg, carcinoma.jpg, terminal_ileum.jpg

Nutzung:
  python tools/fetch_gastrovision_textures.py
  oder mit lokalem Archiv:
  python tools/fetch_gastrovision_textures.py --source PFAD/ZUM/GastroVision.zip

Voraussetzungen:
  pip install pillow
"""

from __future__ import annotations

import argparse
import io
import json
import math
import os
import random
import sys
import urllib.error
import urllib.request
import zipfile
from pathlib import Path
from typing import Dict, List, Optional, Tuple

try:
    from PIL import Image, ImageChops, ImageEnhance, ImageFilter
except ImportError:
    print("[Fehler] Das Paket 'Pillow' ist nicht installiert.")
    print("Bitte installiere es einmalig mit:  pip install pillow")
    sys.exit(1)

OSF_NODE_ID = "84e7f"
OSF_API_ROOT = f"https://api.osf.io/v2/nodes/{OSF_NODE_ID}/files/osfstorage/"
USER_AGENT = "ColoView-TextureFetcher/2.0 (https://abdominalsurgery.com)"

CLASS_MATCHERS: Dict[str, List[str]] = {
    "normal": [
        "normal mucosa and vascular pattern in the large bowel",
        "normal mucosa and vasular pattern in the large bowel",
        "normal mucosa",
        "cecum",
    ],
    "diverticula": [
        "colon diverticula",
        "diverticula",
    ],
    "polyp": [
        "colon polyps",
        "colon polyp",
        "polyp",
    ],
    "carcinoma": [
        "colorectal cancer",
        "colon cancer",
        "carcinoma",
    ],
    "terminal_ileum": [
        "small bowel_terminal ileum",
        "terminal ileum",
        "ileum",
    ],
}

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def http_get_json(url: str) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=45) as resp:
        return json.loads(resp.read().decode("utf-8"))


def http_download_bytes(url: str, label: str = "") -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=180) as resp:
        total = resp.headers.get("Content-Length")
        total_int = int(total) if total and total.isdigit() else 0
        chunks: List[bytes] = []
        downloaded = 0
        while True:
            buf = resp.read(65536)
            if not buf:
                break
            chunks.append(buf)
            downloaded += len(buf)
            if total_int > 2_000_000:
                pct = (downloaded / total_int) * 100.0
                mb = downloaded / (1024 * 1024)
                tot_mb = total_int / (1024 * 1024)
                print(f"\r  {label}: {mb:.1f} / {tot_mb:.1f} MB ({pct:.0f}%)", end="", flush=True)
        if total_int > 2_000_000:
            print()
        return b"".join(chunks)


def match_category(folder_or_path: str) -> Optional[str]:
    norm = folder_or_path.lower().replace("\\", "/")
    if "gastric" in norm or "esophag" in norm or "stomach" in norm or "duodenal" in norm:
        return None
    for cat, patterns in CLASS_MATCHERS.items():
        for pat in patterns:
            if pat in norm:
                return cat
    return None


def crop_endoscopy_frame(img: Image.Image, safe_inset: float = 0.11) -> Image.Image:
    """
    Erkennt den eigentlichen Schleimhaut-Bildbereich (rötlich-warme Pixel ohne
    schwarze Endoskopmaske und ohne grüne/blaue Statusbalken am Bildrand) und
    schneidet sauber nach innen zu.
    """
    rgb = img.convert("RGB")
    w, h = rgb.size
    small = rgb.resize((max(32, w // 4), max(32, h // 4)), Image.Resampling.BILINEAR)
    sw, sh = small.size
    spx = small.load()

    mask = Image.new("L", (sw, sh), 0)
    mpx = mask.load()
    for y in range(sh):
        for x in range(sw):
            r, g, b = spx[x, y]
            # Gültiges Gewebe: nicht schwarz und keine grüne/türkise/blaue UI-Box
            if r > 32 and r >= g * 0.95 and r >= b * 0.95:
                mpx[x, y] = 255

    bbox = mask.getbbox()
    if bbox:
        left = int(bbox[0] * (w / sw))
        top = int(bbox[1] * (h / sh))
        right = int(bbox[2] * (w / sw))
        bottom = int(bbox[3] * (h / sh))
        bw, bh = right - left, bottom - top
        if bw > w * 0.35 and bh > h * 0.35:
            pad_x = int(bw * safe_inset)
            pad_y = int(bh * safe_inset)
            # Unten links etwas mehr Sicherheitsrand gegen Olympus/Pentax-Statusbalken
            rgb = rgb.crop((
                min(w - 16, left + pad_x),
                min(h - 16, top + pad_y),
                max(left + pad_x + 16, right - pad_x),
                max(top + pad_y + 16, bottom - int(bh * max(safe_inset, 0.12))),
            ))
    return rgb


def remove_specular_glare(img: Image.Image) -> Image.Image:
    """
    Entfernt eingebrannte weiße Blitzreflexe (Specular Highlights), weiße
    Schriftreste und grüne/blaue UI-Fragmente mittels Multi-Scale-Inpainting.
    """
    rgb = img.convert("RGB")
    w, h = rgb.size
    px = rgb.load()

    mask = Image.new("L", (w, h), 0)
    mpx = mask.load()
    artifact_count = 0

    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            mx = max(r, g, b)
            mn = min(r, g, b)
            sat = mx - mn
            is_glare = (mx > 208 and sat < 72) or (mn > 172 and sat < 62)
            is_ui_color = (g > r * 1.03 and g > 55) or (b > r * 1.03 and b > 55)
            is_pure_black = mx < 16
            if is_glare or is_ui_color or is_pure_black:
                mpx[x, y] = 255
                artifact_count += 1

    if artifact_count == 0 or artifact_count > (w * h * 0.70):
        return rgb

    dilated = mask.filter(ImageFilter.MaxFilter(9))
    soft_mask = dilated.filter(ImageFilter.GaussianBlur(radius=3.2))
    inv_mask = ImageChops.invert(dilated)
    valid_rgb = Image.composite(rgb, Image.new("RGB", (w, h), (0, 0, 0)), inv_mask)

    filled = rgb.copy()
    fpx = filled.load()
    dpx = dilated.load()

    for radius in (26, 13, 6):
        blur_col = valid_rgb.filter(ImageFilter.GaussianBlur(radius=radius))
        blur_w = inv_mask.filter(ImageFilter.GaussianBlur(radius=radius))
        bpx = blur_col.load()
        wpx = blur_w.load()
        for y in range(h):
            for x in range(w):
                if dpx[x, y] > 10:
                    wv = wpx[x, y]
                    if wv > 6:
                        scale = 255.0 / wv
                        br, bg, bb = bpx[x, y]
                        fpx[x, y] = (
                            int(min(255, br * scale)),
                            int(min(255, bg * scale)),
                            int(min(255, bb * scale)),
                        )

    return Image.composite(filled, rgb, soft_mask)


def flat_field_equalize(img: Image.Image, strength: float = 0.85) -> Image.Image:
    """
    Entfernt starke Lichtkegel-Verläufe und dunkle Ecken multiplikativ,
    während die echte Kapillar- und Schleimhaut-Mikrostruktur erhalten bleibt.
    """
    rgb = img.convert("RGB")
    w, h = rgb.size
    radius = max(18, min(w, h) // 5)
    low_freq = rgb.filter(ImageFilter.GaussianBlur(radius=radius))
    mr, mg, mb = low_freq.resize((1, 1), Image.Resampling.BILINEAR).getpixel((0, 0))

    px = rgb.load()
    lpx = low_freq.load()
    out = Image.new("RGB", (w, h))
    opx = out.load()

    for y in range(h):
        for x in range(w):
            r, g, b = px[x, y]
            lr, lg, lb = lpx[x, y]
            nr = r * (mr / max(28.0, float(lr)))
            ng = g * (mg / max(20.0, float(lg)))
            nb = b * (mb / max(18.0, float(lb)))
            opx[x, y] = (
                int(max(0, min(255, r * (1.0 - strength) + nr * strength))),
                int(max(0, min(255, g * (1.0 - strength) + ng * strength))),
                int(max(0, min(255, b * (1.0 - strength) + nb * strength))),
            )
    return out


def compute_mean_rgb(img: Image.Image) -> Tuple[int, int, int]:
    return img.convert("RGB").resize((1, 1), Image.Resampling.BILINEAR).getpixel((0, 0))


def score_mucosa_quality(img: Image.Image) -> float:
    """
    Bewertet ein zugeschnittenes Endoskopiebild danach, wie gut es sich als
    saubere, gleichmäßig ausgeleuchtete Schleimhaut-Quelle eignet.
    """
    small = img.convert("RGB").resize((64, 64), Image.Resampling.BILINEAR)
    px = small.load()
    n = 64 * 64
    glare = 0
    dark = 0
    mucosa_good = 0
    lum_sum = 0.0
    lum_sq = 0.0

    for y in range(64):
        for x in range(64):
            r, g, b = px[x, y]
            mx = max(r, g, b)
            mn = min(r, g, b)
            lum = 0.299 * r + 0.587 * g + 0.114 * b
            lum_sum += lum
            lum_sq += lum * lum
            if (mx > 210 and (mx - mn) < 70) or mn > 175:
                glare += 1
            elif lum < 42:
                dark += 1
            elif r > g * 1.12 and r > b * 1.12:
                mucosa_good += 1

    mean_lum = lum_sum / n
    std_lum = math.sqrt(max(0.0, (lum_sq / n) - mean_lum * mean_lum))
    # Belohne saubere Schleimhautfarbe, bestrafe Blitzreflexe, dunkle Löcher & extreme Kontrastsprünge
    score = (
        (mucosa_good / n) * 1.8
        - (glare / n) * 4.0
        - (dark / n) * 2.5
        - (std_lum / 128.0) * 0.7
    )
    return score


def extract_clean_subpatches(img: Image.Image, count: int = 3) -> List[Image.Image]:
    """
    Sucht im Bild die gleichmäßigsten, hellsten Schleimhaut-Ausschnitte ohne dunkle Lumenlöcher.
    """
    clean = crop_endoscopy_frame(img, safe_inset=0.11)
    w, h = clean.size
    side = max(96, int(min(w, h) * 0.52))
    candidates: List[Tuple[float, Image.Image]] = []

    step_x = max(16, (w - side) // 3) if w > side else 1
    step_y = max(16, (h - side) // 3) if h > side else 1

    for y in range(0, max(1, h - side + 1), step_y):
        for x in range(0, max(1, w - side + 1), step_x):
            sub = clean.crop((x, y, min(w, x + side), min(h, y + side)))
            candidates.append((score_mucosa_quality(sub), sub))

    candidates.sort(key=lambda item: item[0], reverse=True)
    return [c[1] for c in candidates[:count]] if candidates else [clean]


def make_organic_seamless_tile(
    images: List[Image.Image],
    size: int = 512,
    seed: int = 42,
    color_boost: float = 1.03,
) -> Image.Image:
    """
    Synthetisiert eine 100 % nahtlose, organische 3D-Textur ohne gerade Kachelkanten
    oder Blitzartefakte mittels Toroidal Multi-Patch Weighted Splatting.
    """
    # Beste Quell-Patches aus den saubersten Bildern auswählen
    ranked_imgs = sorted(
        [(score_mucosa_quality(crop_endoscopy_frame(im)), im) for im in images],
        key=lambda item: item[0],
        reverse=True,
    )
    top_imgs = [im for _, im in ranked_imgs[: max(1, min(4, len(ranked_imgs)))]]

    prepared_patches: List[Image.Image] = []
    for im in top_imgs:
        for sub in extract_clean_subpatches(im, count=2):
            deglared = remove_specular_glare(sub)
            eq = flat_field_equalize(deglared, strength=0.86)
            prepared_patches.append(eq)

    # Einheitlichen Ziel-Mittelton berechnen, damit Patches aus mehreren Bildern perfekt verschmelzen
    avg_r = sum(compute_mean_rgb(p)[0] for p in prepared_patches) / len(prepared_patches)
    avg_g = sum(compute_mean_rgb(p)[1] for p in prepared_patches) / len(prepared_patches)
    avg_b = sum(compute_mean_rgb(p)[2] for p in prepared_patches) / len(prepared_patches)

    harmonized: List[Image.Image] = []
    for p in prepared_patches:
        pr, pg, pb = compute_mean_rgb(p)
        sr = avg_r / max(20.0, float(pr))
        sg = avg_g / max(15.0, float(pg))
        sb = avg_b / max(15.0, float(pb))
        pw, ph = p.size
        ppx = p.load()
        adj = Image.new("RGB", (pw, ph))
        apx = adj.load()
        for y in range(ph):
            for x in range(pw):
                r, g, b = ppx[x, y]
                apx[x, y] = (
                    int(max(0, min(255, r * sr))),
                    int(max(0, min(255, g * sg))),
                    int(max(0, min(255, b * sb))),
                )
        harmonized.append(adj)

    rng = random.Random(seed)
    acc_r = [0.0] * (size * size)
    acc_g = [0.0] * (size * size)
    acc_b = [0.0] * (size * size)
    acc_w = [0.0] * (size * size)

    # C2-stetige runde Raised-Cosine-Gewichtsmaske (exakt 0 am Kreisrand -> null Kanten!)
    patch_diam = int(size * 0.50)
    half_p = patch_diam / 2.0
    radial_w = [0.0] * (patch_diam * patch_diam)
    for py in range(patch_diam):
        dy = (py + 0.5 - half_p) / half_p
        for px_i in range(patch_diam):
            dx = (px_i + 0.5 - half_p) / half_p
            dist = math.hypot(dx, dy)
            if dist < 1.0:
                c = 0.5 * (1.0 + math.cos(dist * math.pi))
                radial_w[py * patch_diam + px_i] = c * c

    grid = 6
    step = size / grid
    for gy in range(grid):
        for gx in range(grid):
            src = harmonized[(gy * grid + gx) % len(harmonized)]
            sw, sh = src.size
            crop_s = min(sw, sh, max(96, int(min(sw, sh) * rng.uniform(0.65, 0.95))))
            sx = rng.randint(0, max(0, sw - crop_s))
            sy = rng.randint(0, max(0, sh - crop_s))
            patch = src.crop((sx, sy, sx + crop_s, sy + crop_s)).resize(
                (patch_diam, patch_diam), Image.Resampling.BICUBIC
            )
            rot = rng.choice([0, 90, 180, 270])
            if rot:
                patch = patch.rotate(rot)
            if rng.random() > 0.5:
                patch = patch.transpose(Image.Transpose.FLIP_LEFT_RIGHT)

            ppx = patch.load()
            ox = int((gx + 0.5) * step + rng.uniform(-step * 0.34, step * 0.34) - half_p)
            oy = int((gy + 0.5) * step + rng.uniform(-step * 0.34, step * 0.34) - half_p)

            for py in range(patch_diam):
                ty = (oy + py) % size
                row_off = ty * size
                prow_off = py * patch_diam
                for px_i in range(patch_diam):
                    w = radial_w[prow_off + px_i]
                    if w <= 1e-4:
                        continue
                    tx = (ox + px_i) % size
                    idx = row_off + tx
                    r, g, b = ppx[px_i, py]
                    acc_r[idx] += r * w
                    acc_g[idx] += g * w
                    acc_b[idx] += b * w
                    acc_w[idx] += w

    out = Image.new("RGB", (size, size))
    opx = out.load()
    for y in range(size):
        row_off = y * size
        for x in range(size):
            idx = row_off + x
            w = acc_w[idx]
            if w > 1e-5:
                opx[x, y] = (
                    int(max(0, min(255, acc_r[idx] / w))),
                    int(max(0, min(255, acc_g[idx] / w))),
                    int(max(0, min(255, acc_b[idx] / w))),
                )
            else:
                opx[x, y] = (int(avg_r), int(avg_g), int(avg_b))

    out = flat_field_equalize(out, strength=0.45)
    out = ImageEnhance.Color(out).enhance(color_boost)
    return out


def make_centered_lesion_texture(
    images: List[Image.Image],
    edge_target_rgb: Tuple[int, int, int],
    mode: str = "carcinoma",
    size: int = 512,
) -> Image.Image:
    """
    Erzeugt eine radial zentrierte 3D-Pathologie-Textur (für 3D-Divertikel oder 3D-Karzinom):
    - Entfernt Blitzreflexe & Endoskop-Ränder
    - Zentriert bei 'diverticula' auf das dunkelste zentrale Ostium im Bild
    - Blendet den Außenrand (r = 0.72..1.0) weich in den Grundton der gesunden
      Darmschleimhaut über, sodass der 3D-Befund nahtlos in die Darmwand übergeht.
    """
    best_img = max(images, key=lambda im: score_mucosa_quality(crop_endoscopy_frame(im)))
    clean = remove_specular_glare(crop_endoscopy_frame(best_img, safe_inset=0.11))
    w, h = clean.size

    if mode == "diverticula":
        # Suche den dunkelsten lokalen Schwerpunkt in der inneren Bildmitte (Divertikel-Ostium)
        gray = clean.convert("L").filter(ImageFilter.GaussianBlur(radius=max(6, min(w, h) // 24)))
        gpx = gray.load()
        best_val = 999
        cx, cy = w // 2, h // 2
        for y in range(int(h * 0.25), int(h * 0.75), 4):
            for x in range(int(w * 0.25), int(w * 0.75), 4):
                v = gpx[x, y]
                if v < best_val:
                    best_val = v
                    cx, cy = x, y
        half_side = int(min(w, h) * 0.38)
        left = max(0, min(w - 2 * half_side, cx - half_side))
        top = max(0, min(h - 2 * half_side, cy - half_side))
        sq = clean.crop((left, top, left + 2 * half_side, top + 2 * half_side))
    else:
        side = int(min(w, h) * 0.86)
        left = (w - side) // 2
        top = (h - side) // 2
        sq = clean.crop((left, top, left + side, top + side))

    tex = sq.resize((size, size), Image.Resampling.LANCZOS)
    tex = flat_field_equalize(tex, strength=0.35)

    # Außenrand weich auf den gesunden Schleimhautton (edge_target_rgb) faden
    px = tex.load()
    er, eg, eb = edge_target_rgb
    half = size / 2.0
    for y in range(size):
        dy = (y + 0.5 - half) / half
        for x in range(size):
            dx = (x + 0.5 - half) / half
            dist = math.hypot(dx, dy)
            if dist > 0.68:
                t = min(1.0, (dist - 0.68) / 0.30)
                fade = t * t * (3.0 - 2.0 * t)
                r, g, b = px[x, y]
                px[x, y] = (
                    int(r * (1.0 - fade) + er * fade),
                    int(g * (1.0 - fade) + eg * fade),
                    int(b * (1.0 - fade) + eb * fade),
                )

    return tex


def make_reference_photo(img: Image.Image, width: int = 640, height: int = 480) -> Image.Image:
    clean = crop_endoscopy_frame(img, safe_inset=0.11)
    w, h = clean.size
    target_ratio = width / height
    cur_ratio = w / max(1, h)
    if cur_ratio > target_ratio:
        new_w = int(h * target_ratio)
        left = (w - new_w) // 2
        clean = clean.crop((left, 0, left + new_w, h))
    else:
        new_h = int(w / target_ratio)
        top = (h - new_h) // 2
        clean = clean.crop((0, top, w, top + new_h))
    return clean.resize((width, height), Image.Resampling.LANCZOS)


def collect_from_local_dir(src_dir: Path, max_per_class: int) -> Dict[str, List[Tuple[str, bytes]]]:
    found: Dict[str, List[Tuple[str, bytes]]] = {k: [] for k in CLASS_MATCHERS}
    for root, _, filenames in os.walk(src_dir):
        cat = match_category(root)
        if not cat or len(found[cat]) >= max_per_class:
            continue
        for fn in sorted(filenames):
            if Path(fn).suffix.lower() not in IMAGE_EXTS:
                continue
            p = Path(root) / fn
            found[cat].append((fn, p.read_bytes()))
            if len(found[cat]) >= max_per_class:
                break
    return found


def collect_from_zip_bytes(zip_bytes: bytes, max_per_class: int) -> Dict[str, List[Tuple[str, bytes]]]:
    found: Dict[str, List[Tuple[str, bytes]]] = {k: [] for k in CLASS_MATCHERS}
    with zipfile.ZipFile(io.BytesIO(zip_bytes), "r") as zf:
        for name in sorted(zf.namelist()):
            if name.endswith("/"):
                continue
            if Path(name).suffix.lower() not in IMAGE_EXTS:
                continue
            cat = match_category(name)
            if not cat or len(found[cat]) >= max_per_class:
                continue
            found[cat].append((Path(name).name, zf.read(name)))
    return found


def list_osf_folder(url: str) -> List[dict]:
    items: List[dict] = []
    next_url: Optional[str] = url
    while next_url:
        payload = http_get_json(next_url)
        items.extend(payload.get("data", []))
        next_url = payload.get("links", {}).get("next")
    return items


def collect_from_osf(max_per_class: int, cache_zip: Optional[Path] = None) -> Dict[str, List[Tuple[str, bytes]]]:
    print(f"Frage OSF-Repository GastroVision (https://osf.io/{OSF_NODE_ID}/) ab ...")
    root_items = list_osf_folder(OSF_API_ROOT)

    found: Dict[str, List[Tuple[str, bytes]]] = {k: [] for k in CLASS_MATCHERS}
    archive_candidates: List[Tuple[str, str]] = []

    def walk_osf(items: List[dict], prefix: str = "") -> None:
        for item in items:
            attrs = item.get("attributes", {})
            kind = attrs.get("kind")
            name = attrs.get("name", "")
            full_path = f"{prefix}/{name}".strip("/")
            links = item.get("links", {})

            if kind == "folder":
                cat = match_category(full_path)
                sub_url = item.get("relationships", {}).get("files", {}).get("links", {}).get("related", {}).get("href")
                if not sub_url:
                    continue
                if cat:
                    if len(found[cat]) >= max_per_class:
                        continue
                    print(f"  Lade Klasse '{cat}' aus OSF-Ordner '{full_path}' ...")
                    sub_items = list_osf_folder(sub_url)
                    for sub in sub_items:
                        s_attrs = sub.get("attributes", {})
                        s_name = s_attrs.get("name", "")
                        if s_attrs.get("kind") == "file" and Path(s_name).suffix.lower() in IMAGE_EXTS:
                            dl_url = sub.get("links", {}).get("download")
                            if dl_url:
                                found[cat].append((s_name, http_download_bytes(dl_url, s_name)))
                                if len(found[cat]) >= max_per_class:
                                    break
                else:
                    if full_path.count("/") < 2:
                        walk_osf(list_osf_folder(sub_url), full_path)
            elif kind == "file" and name.lower().endswith(".zip"):
                dl_url = links.get("download")
                if dl_url:
                    archive_candidates.append((name, dl_url))

    walk_osf(root_items)

    if sum(len(v) for v in found.values()) == 0 and archive_candidates:
        archive_candidates.sort(key=lambda x: (0 if "gastro" in x[0].lower() else 1, x[0]))
        arc_name, arc_url = archive_candidates[0]
        print(f"GastroVision liegt als ZIP-Archiv vor ({arc_name}). Lade Archiv herunter ...")
        raw_zip = http_download_bytes(arc_url, arc_name)
        if cache_zip:
            cache_zip.parent.mkdir(parents=True, exist_ok=True)
            cache_zip.write_bytes(raw_zip)
            print(f"  Archiv zwischengespeichert unter: {cache_zip}")
        found = collect_from_zip_bytes(raw_zip, max_per_class)

    return found


def decode_images(samples: List[Tuple[str, bytes]]) -> List[Tuple[str, Image.Image]]:
    decoded: List[Tuple[str, Image.Image]] = []
    for name, raw in samples:
        try:
            decoded.append((name, Image.open(io.BytesIO(raw)).convert("RGB")))
        except Exception:
            continue
    return decoded


def build_textures_and_photos(collected: Dict[str, List[Tuple[str, bytes]]], out_dir: Path) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    photos_dir = out_dir / "photos"
    photos_dir.mkdir(parents=True, exist_ok=True)

    manifest = {
        "dataset": "GastroVision",
        "version": 2,
        "citation": "Jha, D. et al. GastroVision: A Multi-class Endoscopy Image Dataset for Computer Aided Gastrointestinal Disease Detection (2023)",
        "source_url": f"https://osf.io/{OSF_NODE_ID}/",
        "license": "CC BY 4.0",
        "textures": {},
        "photos": {},
    }

    decoded_by_cat = {cat: decode_images(items) for cat, items in collected.items()}

    # 1. Nahtlose 3D-Schleimhaut-Texturen (glare-free + toroidales Multi-Patch-Splatting)
    colon_mean_rgb = (195, 118, 112)

    if decoded_by_cat.get("normal"):
        print("  Erzeuge nahtlose 3D-Textur: colon_mucosa.jpg ...")
        imgs = [im for _, im in decoded_by_cat["normal"]]
        colon_tile = make_organic_seamless_tile(imgs, size=512, seed=101, color_boost=1.02)
        colon_mean_rgb = compute_mean_rgb(colon_tile)
        colon_tile.save(out_dir / "colon_mucosa.jpg", format="JPEG", quality=90, optimize=True)
        manifest["textures"]["colon_mucosa.jpg"] = {"category": "normal", "samples_used": len(imgs)}

    if decoded_by_cat.get("terminal_ileum"):
        print("  Erzeuge nahtlose 3D-Textur: ileum_mucosa.jpg ...")
        imgs = [im for _, im in decoded_by_cat["terminal_ileum"]]
        ileum_tile = make_organic_seamless_tile(imgs, size=512, seed=202, color_boost=1.03)
        ileum_tile.save(out_dir / "ileum_mucosa.jpg", format="JPEG", quality=90, optimize=True)
        manifest["textures"]["ileum_mucosa.jpg"] = {"category": "terminal_ileum", "samples_used": len(imgs)}

    if decoded_by_cat.get("polyp"):
        print("  Erzeuge nahtlose 3D-Polypen-Textur: polyp_surface.jpg ...")
        imgs = [im for _, im in decoded_by_cat["polyp"]]
        polyp_tile = make_organic_seamless_tile(imgs, size=512, seed=303, color_boost=1.08)
        polyp_tile.save(out_dir / "polyp_surface.jpg", format="JPEG", quality=90, optimize=True)
        manifest["textures"]["polyp_surface.jpg"] = {"category": "polyp", "samples_used": len(imgs)}

    # 2. Radial zentrierte & am Rand weich ausgeblendete 3D-Pathologie-Texturen
    if decoded_by_cat.get("diverticula"):
        print("  Erzeuge 3D-Divertikel-Textur: diverticula_surface.jpg ...")
        imgs = [im for _, im in decoded_by_cat["diverticula"]]
        div_tex = make_centered_lesion_texture(imgs, colon_mean_rgb, mode="diverticula", size=512)
        div_tex.save(out_dir / "diverticula_surface.jpg", format="JPEG", quality=90, optimize=True)
        manifest["textures"]["diverticula_surface.jpg"] = {"category": "diverticula", "samples_used": len(imgs)}

    if decoded_by_cat.get("carcinoma"):
        print("  Erzeuge 3D-Karzinom-Textur: carcinoma_surface.jpg ...")
        imgs = [im for _, im in decoded_by_cat["carcinoma"]]
        carc_tex = make_centered_lesion_texture(imgs, colon_mean_rgb, mode="carcinoma", size=512)
        carc_tex.save(out_dir / "carcinoma_surface.jpg", format="JPEG", quality=90, optimize=True)
        manifest["textures"]["carcinoma_surface.jpg"] = {"category": "carcinoma", "samples_used": len(imgs)}

        print("  Erzeuge nahtlose 3D-Stenosekarzinom-Textur: stenosing_carcinoma_surface.jpg ...")
        sten_tex = make_organic_seamless_tile(imgs, size=512, seed=404, color_boost=1.08)
        sten_tex.save(out_dir / "stenosing_carcinoma_surface.jpg", format="JPEG", quality=90, optimize=True)
        manifest["textures"]["stenosing_carcinoma_surface.jpg"] = {"category": "carcinoma", "samples_used": len(imgs)}

    # 3. Sauber zugeschnittene Referenzfotos für die Infokarten
    photo_map = [
        ("rectal_carcinoma.jpg", "carcinoma", 1),
        ("normal.jpg", "normal", 0),
        ("diverticula.jpg", "diverticula", 0),
        ("hyperplastic.jpg", "polyp", 0),
        ("polyp_carpet.jpg", "polyp", 2),
        ("pedunculated.jpg", "polyp", 1),
        ("carcinoma.jpg", "carcinoma", 0),
        ("stenosing_carcinoma.jpg", "carcinoma", 2),
        ("terminal_ileum.jpg", "terminal_ileum", 0),
    ]

    for out_name, cat, idx in photo_map:
        items = decoded_by_cat.get(cat, [])
        if not items:
            continue
        ranked = sorted(items, key=lambda pair: score_mucosa_quality(crop_endoscopy_frame(pair[1])), reverse=True)
        src_name, best_im = ranked[min(idx, len(ranked) - 1)]
        photo = make_reference_photo(best_im, width=640, height=480)
        photo.save(photos_dir / out_name, format="JPEG", quality=88, optimize=True)
        manifest["photos"][out_name] = {"category": cat, "source_file": src_name}
        print(f"  [OK] Befundfoto gespeichert: textures/photos/{out_name} (Quelle: {src_name})")

    manifest_path = out_dir / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nFertig! Manifest geschrieben: {manifest_path}")
    print("Lade jetzt den aktualisierten Ordner 'textures/' zusammen mit 'src/', 'wasm/' und 'index.html' auf deinen Server.")


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Lädt GastroVision-Koloskopiebilder (CC BY 4.0) und erzeugt nahtlose 3D-Texturen für ColoView."
    )
    parser.add_argument(
        "--source",
        type=str,
        default=None,
        help="Optionaler lokaler Pfad zu einem bereits geladenen GastroVision-ZIP oder Ordner.",
    )
    parser.add_argument(
        "--out",
        type=str,
        default=None,
        help="Zielordner für die Texturen (Standard: ./textures neben index.html).",
    )
    parser.add_argument(
        "--max-per-class",
        type=int,
        default=12,
        help="Anzahl Kandidatenbilder pro Klasse für optimale Texturauswahl (Standard: 12).",
    )
    args = parser.parse_args()

    project_root = Path(__file__).resolve().parent.parent
    out_dir = Path(args.out) if args.out else (project_root / "textures")

    try:
        if args.source:
            src = Path(args.source)
            if not src.exists():
                print(f"[Fehler] Quelle nicht gefunden: {src}")
                sys.exit(1)
            if src.is_file() and src.suffix.lower() == ".zip":
                print(f"Lese lokales Archiv: {src}")
                collected = collect_from_zip_bytes(src.read_bytes(), args.max_per_class)
            else:
                print(f"Durchsuche lokalen Ordner: {src}")
                collected = collect_from_local_dir(src, args.max_per_class)
        else:
            cache_zip = project_root / "tools" / "cache" / "GastroVision.zip"
            if cache_zip.exists():
                print(f"Nutze zwischengespeichertes Archiv: {cache_zip}")
                collected = collect_from_zip_bytes(cache_zip.read_bytes(), args.max_per_class)
            else:
                collected = collect_from_osf(args.max_per_class, cache_zip=cache_zip)
    except urllib.error.URLError as exc:
        print(f"\n[Fehler] Netzwerkzugriff auf OSF fehlgeschlagen: {exc}")
        print(f"Tipp: Lade das Archiv manuell von https://osf.io/{OSF_NODE_ID}/ herunter und starte:")
        print("      python tools/fetch_gastrovision_textures.py --source PFAD/ZUM/ARCHIV.zip")
        sys.exit(1)

    total = sum(len(v) for v in collected.values())
    if total == 0:
        print("[Fehler] Es konnten keine passenden Koloskopie-Klassen gefunden werden.")
        sys.exit(1)

    print(f"\n{total} Beispielbilder aus {sum(1 for v in collected.values() if v)} Befundklassen geladen. Synthetisiere artefaktfreie Texturen ...")
    build_textures_and_photos(collected, out_dir)


if __name__ == "__main__":
    main()
