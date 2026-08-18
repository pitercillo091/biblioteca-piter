#!/usr/bin/env python3
"""Comprimir carátulas locales SIN tocar el servidor Plex"""
from PIL import Image
import os, glob

COVERS_DIR = r"E:\PROYECTOS\PROYECTOS HERMES\biblioteca-piter\assets\covers"
MAX_WIDTH = 300
QUALITY = 65

files = glob.glob(os.path.join(COVERS_DIR, "*.jpg"))
print(f"Procesando {len(files)} carátulas...")

total_before = sum(os.path.getsize(f) for f in files)

for i, f in enumerate(files):
    try:
        img = Image.open(f)
        if img.width > MAX_WIDTH:
            ratio = MAX_WIDTH / img.width
            img = img.resize((MAX_WIDTH, int(img.height * ratio)), Image.LANCZOS)
        img.save(f, "JPEG", quality=QUALITY, optimize=True)
    except Exception as e:
        print(f"  Error en {os.path.basename(f)}: {e}")

total_after = sum(os.path.getsize(f) for f in files)
pct = (1 - total_after / total_before) * 100

print(f"\nAntes:  {total_before / 1024 / 1024:.1f} MB")
print(f"Después: {total_after / 1024 / 1024:.1f} MB")
print(f"Reducción: {pct:.0f}%")
