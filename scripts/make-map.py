#!/usr/bin/env python3
"""
Mappa statica di "Dove siamo" (Closing.astro), fatta con le tile standard di
OpenStreetMap e tonalizzata sulla palette del sito: fondo inchiostro, strade in
avorio spento, scritte appena visibili. Niente embed di terze parti, niente cookie.

Uso (dalla cartella web/):
    python3 scripts/make-map.py

Per un altro indirizzo (es. Via Buonarroti 1) basta cambiare LAT/LON qui sotto
(e il testo alternativo in Closing.astro) e rilanciare. Il punto esatto va al
centro di entrambe le immagini: il pin del sito è disegnato al centro.

Dipendenze: python3 con Pillow, numpy e scipy, `cwebp` (Homebrew) per il WebP.

Regole d'uso delle tile OSM (https://operations.osmfoundation.org/policies/tiles/):
User-Agent generico, poche tile, scaricate una alla volta, cache locale per non
riscaricarle a ogni prova. Attribuzione "© OpenStreetMap contributors" nel sito.
"""

import io
import math
import os
import subprocess
import sys
import tempfile
import time
import urllib.request

import numpy as np
from scipy import ndimage
from PIL import Image

# ---------------------------------------------------------------- dati ----
# Corso Acqui 181/C, Alessandria. Nominatim non conosce il civico 181/C: si usa
# il nodo OSM più vicino con indirizzo, "181a, Corso Acqui" (node 3237897956,
# Bar Family), quartiere Cristo. Fonte: nominatim.openstreetmap.org.
LAT = 44.8984047
LON = 8.5966713
ZOOM = 17

# (nome file, larghezza, altezza) in pixel, entrambi centrati sul punto.
CROPS = [
    ("map-landscape.webp", 1600, 1000),  # colonna desktop e tablet
    ("map-portrait.webp", 1000, 1000),   # telefono
]
MIN_ROAD_PX = 4000  # sotto questa area un pezzo bianco è un alone, non una strada
QUALITY = 72  # qualità WebP; ogni file deve restare sotto ~80 KB

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.normpath(os.path.join(HERE, "..", "src", "assets"))
CACHE = os.path.join(tempfile.gettempdir(), "osm-tile-cache")
UA = "map-snapshot-script/1.0"
TILE = 256

# Palette del sito
INK = np.array([14, 13, 12], dtype=np.float32)        # #0e0d0c
BLOCK = np.array([27, 25, 23], dtype=np.float32)      # isolati/edifici, appena sopra il fondo
STREET = np.array([124, 118, 109], dtype=np.float32)   # vie: avorio spento
MAJOR = np.array([168, 160, 148], dtype=np.float32)   # corsi principali: un tono sopra
LABEL = np.array([82, 78, 72], dtype=np.float32)      # scritte sul fondo: sottili


# ---------------------------------------------------------------- tile ----
def world_px(lat, lon, z):
    n = TILE * 2 ** z
    x = (lon + 180.0) / 360.0 * n
    y = (1.0 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2.0 * n
    return x, y


def fetch(z, x, y):
    path = os.path.join(CACHE, str(z), str(x), f"{y}.png")
    if not os.path.exists(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        url = f"https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=30) as r:
            data = r.read()
        with open(path, "wb") as f:
            f.write(data)
        time.sleep(0.3)  # sequenziale e lento
        print(f"  tile {z}/{x}/{y}")
    return Image.open(path).convert("RGB")


def stitch(w, h):
    """Mosaico w×h con il punto esattamente al centro."""
    cx, cy = world_px(LAT, LON, ZOOM)
    left, top = cx - w / 2, cy - h / 2
    tx0, ty0 = int(left // TILE), int(top // TILE)
    tx1, ty1 = int((left + w) // TILE), int((top + h) // TILE)
    canvas = Image.new("RGB", ((tx1 - tx0 + 1) * TILE, (ty1 - ty0 + 1) * TILE))
    for ty in range(ty0, ty1 + 1):
        for tx in range(tx0, tx1 + 1):
            canvas.paste(fetch(ZOOM, tx, ty), ((tx - tx0) * TILE, (ty - ty0) * TILE))
    ox, oy = left - tx0 * TILE, top - ty0 * TILE
    # ritaglio al pixel intero; lo scarto (<1 px) è invisibile
    return canvas.crop((round(ox), round(oy), round(ox) + w, round(oy) + h))


# -------------------------------------------------------------- toning ----
def tone(img):
    """
    Lo stile OSM ha fondo beige chiaro, strade bianche o gialle/arancio,
    edifici un poco più scuri, scritte scure con un alone bianco. Qui:
      - strade → avorio spento (i corsi principali un tono sopra), con i nomi
        delle vie incisi in inchiostro dentro la strada;
      - fondo, verde, acqua → inchiostro; edifici appena percettibili;
      - scritte sul fondo → velatura sottile, senza il loro alone bianco;
      - icone e nomi colorati dei punti d'interesse → spariscono.
    """
    a = np.asarray(img).astype(np.float32)
    r = a[..., 0]
    lum = a @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    mx, mn = a.max(-1), a.min(-1)
    sat = (mx - mn) / np.maximum(mx, 1)

    # Quanto un pixel è "strada" (morbido, anche sui bordi antialias):
    # bianco puro, giallo/arancio chiaro delle strade principali (il grigio
    # neutro è l'area residenziale, quindi resta fondo).
    t_white = np.clip((mn - 240) / 12, 0, 1)
    t_major = np.clip((r - 236) / 10, 0, 1) * np.clip((sat - 0.1) / 0.08, 0, 1) * np.clip((lum - 185) / 25, 0, 1)
    t = np.maximum(t_white, t_major)

    # Zona strada (binaria): pixel di strada + scritte scure, chiusura per
    # riempire le lettere, apertura con un disco per togliere aloni sottili e
    # stradine di servizio, poi solo le parti grandi (la rete stradale):
    # le parole isolate sul fondo e i loro aloni restano fuori.
    disk = lambda rad: (np.add.outer(np.arange(-rad, rad + 1) ** 2, np.arange(-rad, rad + 1) ** 2) <= rad * rad)
    cand = (t > 0.5) | ((lum < 150) & (sat < 0.35))
    road = ndimage.binary_closing(cand, structure=disk(1))
    road = ndimage.binary_opening(road, structure=disk(2))
    lab, n = ndimage.label(road)
    sizes = ndimage.sum(road, lab, range(1, n + 1))
    road = np.isin(lab, 1 + np.flatnonzero(sizes >= MIN_ROAD_PX))
    road = ndimage.binary_dilation(road, structure=disk(2))  # i bordi li fa la rampa t
    road = ndimage.gaussian_filter(road.astype(np.float32), 0.7)

    major = ndimage.gaussian_filter(ndimage.grey_dilation(t_major, footprint=disk(3)), 1.0)
    base = STREET + (MAJOR - STREET) * np.clip(major * 1.4, 0, 1)[..., None]
    on_road = INK + (base - INK) * t[..., None]

    # Fuori strada: inchiostro, isolati appena sopra, scritte grigie velate.
    block = np.clip((236 - lum) / 20, 0, 1) * np.clip((0.2 - sat) / 0.2, 0, 1)
    label = np.clip((160 - lum) / 90, 0, 1) * np.clip((0.35 - sat) / 0.15, 0, 1)
    off_road = INK + (BLOCK - INK) * (block * (1 - label))[..., None]
    off_road = off_road + (LABEL - off_road) * label[..., None]

    out = off_road + (on_road - off_road) * road[..., None]
    return Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8))


def save_webp(img, path):
    with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tmp:
        img.save(tmp.name)
    subprocess.run(
        ["cwebp", "-quiet", "-q", str(QUALITY), "-m", "6", "-sharp_yuv", tmp.name, "-o", path],
        check=True,
    )
    os.unlink(tmp.name)
    print(f"  {os.path.relpath(path)}  {img.width}×{img.height}  {os.path.getsize(path) // 1024} KB")


def main():
    print(f"Punto {LAT}, {LON} · zoom {ZOOM}")
    for name, w, h in CROPS:
        img = tone(stitch(w, h))
        save_webp(img, os.path.join(OUT_DIR, name))
        if "--raw" in sys.argv:
            stitch(w, h).save(os.path.join(tempfile.gettempdir(), "raw-" + name.replace(".webp", ".png")))


if __name__ == "__main__":
    main()
