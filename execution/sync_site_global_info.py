#!/usr/bin/env python3
"""
Sincroniza de forma determinística e em UTF-8 puro:
  1. Todas as 15 páginas satélites de SEO + build_seo_pages.py:
     - css/style.css?v=48
     - CEP 30411-216 (rodapé e Schema JSON-LD)
     - Horário oficial Google: Seg. a sex., 9h às 20h · Sáb., 9h às 15h · Dom., fechado (rodapé e Schema JSON-LD)
     - Link para Política de Privacidade no rodapé
  2. Página trabalhe-conosco.html:
     - css/style.css?v=48 + símbolo SVG #i-headset
     - Espelhamento exato dos 6 capítulos de #nossa-historia a partir de index.html
       (adaptando o CTA de recrutamento para #formulario)
     - Rodapé com CEP 30411-216, horário oficial e link de Política de Privacidade
  3. sitemap.xml com a rota /politica-de-privacidade/
"""

from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

SEO_ROUTES = [
    "apartamento-sem-entrada-bh/index.html",
    "entrada-parcelada-sinal-baixo/index.html",
    "minha-casa-minha-vida-bh/index.html",
    "construtoras/index.html",
    "perguntas-frequentes/index.html",
    "apartamento-sem-entrada/contagem/index.html",
    "apartamento-sem-entrada/betim/index.html",
    "apartamento-sem-entrada/ribeirao-das-neves/index.html",
    "apartamento-sem-entrada/santa-luzia/index.html",
    "apartamento-sem-entrada/vespasiano/index.html",
    "blog/index.html",
    "blog/como-comprar-apartamento-sem-entrada/index.html",
    "blog/fgts-na-entrada-do-apartamento/index.html",
    "blog/nome-sujo-consegue-financiar-apartamento/index.html",
    "blog/quanto-preciso-ganhar-para-financiar-apartamento/index.html",
]


def sync_seo_page(rel_path: str) -> None:
    p_file = ROOT / rel_path
    if not p_file.exists():
        print(f"[SKIP] {rel_path}")
        return

    depth = len(Path(rel_path).parts) - 1
    prefix = "../" * depth
    html = p_file.read_text(encoding="utf-8")

    # 1. CSS cache-busting
    html = re.sub(r'css/style\.css\?v=\d+', 'css/style.css?v=48', html)

    # 2. CEP e Horário no JSON-LD e Rodapé
    html = html.replace("30411-110", "30411-216")
    html = html.replace('"closes": "18:00"', '"closes": "20:00"')
    html = html.replace('"closes": "13:00"', '"closes": "15:00"')
    html = html.replace(
        "Seg. a sex., 9h às 18h · Sáb., 9h às 13h",
        "Seg. a sex., 9h às 20h · Sáb., 9h às 15h · Dom., fechado",
    )

    # 3. Link de Política de Privacidade na lista do rodapé
    priv_li = f'<li><a href="{prefix}politica-de-privacidade/index.html">Política de Privacidade</a></li>'
    if "politica-de-privacidade/index.html" not in html:
        html = html.replace(
            f'<li><a href="{prefix}trabalhe-conosco.html">Trabalhe Conosco</a></li>',
            f'<li><a href="{prefix}trabalhe-conosco.html">Trabalhe Conosco</a></li>\n        {priv_li}',
        )
        html = html.replace(
            "<span>Todos os direitos reservados.</span>",
            f'<span>Todos os direitos reservados · <a href="{prefix}politica-de-privacidade/index.html">Política de Privacidade</a></span>',
        )

    p_file.write_text(html, encoding="utf-8")
    print(f"[OK SEO] {rel_path}")


def sync_trabalhe_conosco() -> None:
    index_html = (ROOT / "index.html").read_text(encoding="utf-8")
    trab_path = ROOT / "trabalhe-conosco.html"
    trab_html = trab_path.read_text(encoding="utf-8")

    # Extrai #nossa-historia atualizado do index.html
    m = re.search(
        r'(<section class="section-stories" id="nossa-historia".*?</section>)',
        index_html,
        flags=re.S,
    )
    if not m:
        raise RuntimeError("Seção #nossa-historia não encontrada em index.html")

    stories_block = m.group(1)
    # Adapta cabeçalho lateral e CTAs para o contexto de recrutamento em Trabalhe Conosco
    stories_block = stories_block.replace(
        '<p class="eyebrow-gold">Quem constrói a Elos</p>\n'
        '          <h2 id="storiesTitle">Histórias reais de quem vive o mercado imobiliário na prática</h2>\n'
        '          <p>Por trás de cada chave entregue há profissionais que transformaram a própria vida com método, seriedade e compromisso verdadeiro com cada família.</p>',
        '<p class="eyebrow-gold">Trajetórias Reais na Elos</p>\n'
        '          <h2 id="storiesTitle">Quem lidera hoje começou exatamente onde você está</h2>\n'
        '          <p>Conheça as histórias reais de quem entrou no mercado imobiliário buscando uma oportunidade e construiu carreira, liberdade financeira e liderança na Elos.</p>',
    )
    stories_block = stories_block.replace(
        '<p>Quer construir sua carreira ao lado de líderes que formam talentos na prática?</p>\n'
        '          <a href="trabalhe-conosco.html" class="stories-rail-link">\n'
        '            Conhecer oportunidades na Elos',
        '<p>Pronto para escrever o próximo capítulo junto com a nossa equipe?</p>\n'
        '          <a href="#formulario" class="stories-rail-link">\n'
        '            Preencher minha candidatura',
    )
    stories_block = stories_block.replace(
        '<a href="#simular" class="story-next-btn">\n'
        '                    Simular com nossa equipe',
        '<a href="#formulario" class="story-next-btn">\n'
        '                    Quero fazer parte desse time',
    )

    trab_html = re.sub(
        r'<section class="section-stories" id="nossa-historia".*?</section>',
        lambda _: stories_block,
        trab_html,
        flags=re.S,
    )

    # CSS version
    trab_html = re.sub(r'css/style\.css\?v=\d+', 'css/style.css?v=48', trab_html)

    # Adiciona #i-headset no sprite SVG se ausente
    if 'id="i-headset"' not in trab_html:
        trab_html = trab_html.replace(
            '<symbol id="i-shield"',
            '<symbol id="i-headset" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="2" y="13" width="4" height="7" rx="1"/><rect x="18" y="13" width="4" height="7" rx="1"/><path d="M20 20a4 4 0 0 1-4 4h-2"/></g></symbol>\n  <symbol id="i-shield"',
        )

    # CEP, Horário e Política de Privacidade no rodapé
    trab_html = trab_html.replace("30411-110", "30411-216")
    if "9h às 20h" not in trab_html:
        trab_html = trab_html.replace(
            '<p><svg class="icon icon-sm" aria-hidden="true"><use href="#i-phone"/></svg> <a href="tel:+5531992497076">(31) 99249-7076</a></p>',
            '<p><svg class="icon icon-sm" aria-hidden="true"><use href="#i-phone"/></svg> <a href="tel:+5531992497076">(31) 99249-7076</a></p>\n      <p><svg class="icon icon-sm" aria-hidden="true"><use href="#i-headset"/></svg> Seg. a sex., 9h às 20h · Sáb., 9h às 15h · Dom., fechado</p>',
        )
    if "politica-de-privacidade/index.html" not in trab_html:
        trab_html = trab_html.replace(
            '<li><a href="index.html#contato">Contato</a></li>',
            '<li><a href="index.html#contato">Contato</a></li>\n        <li><a href="politica-de-privacidade/index.html">Política de Privacidade</a></li>',
        )
        trab_html = trab_html.replace(
            "<span>Todos os direitos reservados.</span>",
            '<span>Todos os direitos reservados · <a href="politica-de-privacidade/index.html">Política de Privacidade</a></span>',
        )

    trab_path.write_text(trab_html, encoding="utf-8")
    print("[OK] trabalhe-conosco.html")


def sync_build_script_and_sitemap() -> None:
    b_path = ROOT / "execution" / "build_seo_pages.py"
    if b_path.exists():
        b_txt = b_path.read_text(encoding="utf-8")
        b_txt = re.sub(r'css/style\.css\?v=\d+', 'css/style.css?v=48', b_txt)
        b_txt = b_txt.replace("30411-110", "30411-216")
        b_txt = b_txt.replace(
            "Seg. a sex., 9h às 18h · Sáb., 9h às 13h",
            "Seg. a sex., 9h às 20h · Sáb., 9h às 15h · Dom., fechado",
        )
        if "politica-de-privacidade/index.html" not in b_txt:
            b_txt = b_txt.replace(
                '<li><a href="{p}trabalhe-conosco.html">Trabalhe Conosco</a></li>',
                '<li><a href="{p}trabalhe-conosco.html">Trabalhe Conosco</a></li>\n        <li><a href="{p}politica-de-privacidade/index.html">Política de Privacidade</a></li>',
            )
            b_txt = b_txt.replace(
                "<span>Todos os direitos reservados.</span>",
                '<span>Todos os direitos reservados · <a href="{p}politica-de-privacidade/index.html">Política de Privacidade</a></span>',
            )
        b_path.write_text(b_txt, encoding="utf-8")
        print("[OK] execution/build_seo_pages.py")

    s_path = ROOT / "sitemap.xml"
    if s_path.exists():
        s_txt = s_path.read_text(encoding="utf-8")
        priv_url = "  <url><loc>https://www.elosimobiliaria.com.br/politica-de-privacidade/</loc><changefreq>monthly</changefreq></url>"
        if "politica-de-privacidade/" not in s_txt:
            s_txt = s_txt.replace("</urlset>", f"{priv_url}\n</urlset>")
            s_path.write_text(s_txt, encoding="utf-8")
            print("[OK] sitemap.xml")


def main() -> None:
    for route in SEO_ROUTES:
        sync_seo_page(route)
    sync_trabalhe_conosco()
    sync_build_script_and_sitemap()


if __name__ == "__main__":
    main()
