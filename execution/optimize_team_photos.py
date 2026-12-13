#!/usr/bin/env python3
"""
Otimiza e padroniza as fotos oficiais das lideranças da Elos Imobiliária
para a seção 3D 'Histórias que Constroem a Elos' (assets/img/equipe/).

Gera:
  - <slug>.webp e <slug>.jpg (retrato editorial <= 960x1200, ~60-160 KB)
  - <slug>-thumb.webp e <slug>-thumb.jpg (avatar 160x160 focado no rosto, ~5-12 KB)
"""

from __future__ import annotations

import json
import urllib.request
from pathlib import Path
from PIL import Image, ImageOps

PROJECT_ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = PROJECT_ROOT / "assets" / "img" / "equipe"
DOWNLOADS = Path(r"C:\Users\Christian\Downloads")

NATALIA_URL = "https://i.ibb.co/PsJyjkqm/Whats-App-Image-2026-01-27-at-16-50-01.jpg"

SOURCES: list[dict[str, str]] = [
    {
        "slug": "christian-1",
        "path": str(DOWNLOADS / "Christian (2).jpeg"),
        "crop_y": "0.22",
    },
    {
        "slug": "christian-2",
        "path": str(DOWNLOADS / "Christian (1).jpeg"),
        "crop_y": "0.28",
        "pre_crop": "0.04,0.16,0.92,0.92",
    },
    {
        "slug": "marcos-prates",
        "path": r"C:\Users\Christian\.gemini\antigravity\brain\f75b7e6e-84d7-484b-8c2b-608c659b0f12\.user_uploaded\media_1797140423196.png",
        "crop_y": "0.0",
        "thumb_crop": "0.08,0.04,0.86,0.52",
    },
    {
        "slug": "thiago-della",
        "path": str(DOWNLOADS / "thiago.jpeg"),
        "crop_y": "0.20",
    },
    {
        "slug": "natalia-moreira",
        "url": NATALIA_URL,
        "crop_y": "0.22",
    },
    {
        "slug": "rodolfo-roldan",
        "path": str(DOWNLOADS / "rodolfo.jpeg"),
        "crop_y": "0.35",
        "pre_crop": "0.0,0.13,1.0,1.0",
    },
    {
        "slug": "wesley-1",
        "path": str(DOWNLOADS / "WESLEY.jpeg"),
        "crop_y": "0.20",
    },
    {
        "slug": "wesley-2",
        "path": str(DOWNLOADS / "wesley (2).jpeg"),
        "crop_y": "0.20",
    },
]


def load_image(entry: dict[str, str], tmp_dir: Path) -> Image.Image:
    if "path" in entry and Path(entry["path"]).exists():
        img = Image.open(entry["path"])
    elif "url" in entry:
        tmp_file = tmp_dir / f"{entry['slug']}_raw.jpg"
        if not tmp_file.exists():
            req = urllib.request.Request(
                entry["url"],
                headers={"User-Agent": "Mozilla/5.0"},
            )
            with urllib.request.urlopen(req, timeout=20) as resp:
                tmp_file.write_bytes(resp.read())
        img = Image.open(tmp_file)
    else:
        raise FileNotFoundError(f"Fonte não encontrada para {entry['slug']}: {entry}")

    img = ImageOps.exif_transpose(img)
    if img.mode != "RGB":
        img = img.convert("RGB")
    if "pre_crop" in entry:
        l, t, r, b = [float(x) for x in entry["pre_crop"].split(",")]
        w, h = img.size
        img = img.crop((int(w * l), int(h * t), int(w * r), int(h * b)))
    return img


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    tmp_dir = PROJECT_ROOT / ".tmp"
    tmp_dir.mkdir(parents=True, exist_ok=True)

    manifest: dict[str, dict[str, int | float]] = {}

    for item in SOURCES:
        slug = item["slug"]
        crop_y = float(item.get("crop_y", "0.22"))
        im = load_image(item, tmp_dir)

        # Padroniza em proporção retrato editorial 4:5 (880x1100) ou mantém até 960x1200
        # Usar ImageOps.fit em 880x1100 garante que todos os 5 cards 3D tenham a MESMA geometria
        # arquitetônica sem pulos de altura durante as transições 3D!
        portrait = ImageOps.fit(
            im,
            (880, 1100),
            method=Image.Resampling.LANCZOS,
            centering=(0.5, crop_y),
        )

        webp_path = OUT_DIR / f"{slug}.webp"
        jpg_path = OUT_DIR / f"{slug}.jpg"
        portrait.save(webp_path, format="WEBP", quality=84, method=6)
        portrait.save(jpg_path, format="JPEG", quality=84, optimize=True, progressive=True)

        # Avatar 160x160 para trilho lateral e pílulas mobile
        thumb_src = im
        if "thumb_crop" in item:
            l, t, r, b = [float(x) for x in item["thumb_crop"].split(",")]
            tw, th = im.size
            thumb_src = im.crop((int(tw * l), int(th * t), int(tw * r), int(th * b)))
        thumb = ImageOps.fit(
            thumb_src,
            (160, 160),
            method=Image.Resampling.LANCZOS,
            centering=(0.5, crop_y),
        )
        thumb_webp = OUT_DIR / f"{slug}-thumb.webp"
        thumb_jpg = OUT_DIR / f"{slug}-thumb.jpg"
        thumb.save(thumb_webp, format="WEBP", quality=82, method=6)
        thumb.save(thumb_jpg, format="JPEG", quality=82, optimize=True)

        manifest[slug] = {
            "width": portrait.width,
            "height": portrait.height,
            "webp_kb": round(webp_path.stat().st_size / 1024, 1),
            "jpg_kb": round(jpg_path.stat().st_size / 1024, 1),
            "thumb_webp_kb": round(thumb_webp.stat().st_size / 1024, 1),
        }
        print(f"[OK] {slug}: {manifest[slug]}")

    print("\nResumo JSON:")
    print(json.dumps(manifest, indent=2))


if __name__ == "__main__":
    main()
