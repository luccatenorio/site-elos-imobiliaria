#!/usr/bin/env python3
"""
Baixa e hospeda localmente em assets/img/parceiros/ as logos das construtoras
parceiras que antes apontavam para domínio externo de terceiro (alphaimoveisbh.com.br).
Preserva transparência RGBA e otimiza o tamanho dos arquivos.
"""

from __future__ import annotations

import io
import urllib.request
from pathlib import Path
from PIL import Image

PROJECT_ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = PROJECT_ROOT / "assets" / "img" / "parceiros"

PARTNERS = [
    ("vic-engenharia", "https://alphaimoveisbh.com.br/wp-content/uploads/2025/04/Vic-Engenharia.png"),
    ("mrv", "https://alphaimoveisbh.com.br/wp-content/uploads/2025/04/MRV.png"),
    ("quartzo", "https://alphaimoveisbh.com.br/wp-content/uploads/2025/04/Quartzo.png"),
    ("patrimar", "https://alphaimoveisbh.com.br/wp-content/uploads/2025/04/Patrimar.png"),
    ("pro-domo", "https://alphaimoveisbh.com.br/wp-content/uploads/2025/04/Pro-Domo.png"),
]


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for slug, url in PARTNERS:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=20) as resp:
            raw = resp.read()

        im = Image.open(io.BytesIO(raw))
        if im.mode not in ("RGBA", "RGB"):
            im = im.convert("RGBA")

        # Limita largura máxima a 360px (exibidas a ~140px no marquee = nitidez 2.5x retina)
        if im.width > 360:
            new_h = max(1, round(im.height * (360 / im.width)))
            im = im.resize((360, new_h), Image.Resampling.LANCZOS)

        png_path = OUT_DIR / f"{slug}.png"
        webp_path = OUT_DIR / f"{slug}.webp"
        im.save(png_path, format="PNG", optimize=True)
        im.save(webp_path, format="WEBP", quality=88, method=6)
        print(
            f"[OK] {slug}: {im.width}x{im.height} | "
            f"png={round(png_path.stat().st_size/1024,1)}KB | "
            f"webp={round(webp_path.stat().st_size/1024,1)}KB"
        )


if __name__ == "__main__":
    main()
