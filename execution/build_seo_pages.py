#!/usr/bin/env python3
"""
Gera e unifica as subpáginas estratégicas de SEO do pacote 'Apartamento Sem Entrada em BH e Região'
para dentro do projeto principal 'site elos', aplicando:
  1. Design System oficial da Elos Imóveis (css/style.css?v=48 + Outfit + logos vetoriais SVG);
  2. Header translúcido e Footer corporativo unificados;
  3. WhatsApp oficial real (31) 99249-7076 em todos os links;
  4. Simulador Lateral conectado diretamente ao CRM Prospecta da ELOS (supabase-service.js + seo-page.js);
  5. Geração de sitemap.xml e robots.txt na raiz do site.
"""

from __future__ import annotations

import os
import re
from pathlib import Path

BASE_URL = "https://www.elosimobiliaria.com.br"
WA_NUMBER = "5531992497076"

SVG_SPRITE = """<svg style="display:none" aria-hidden="true" focusable="false">
  <symbol id="i-close" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></g></symbol>
  <symbol id="i-chevron-down" viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="i-chevron-up" viewBox="0 0 24 24"><polyline points="18 15 12 9 6 15" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="i-arrow-right" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="12" x2="19" y2="12"/><polyline points="13 6 19 12 13 18"/></g></symbol>
  <symbol id="i-phone" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></symbol>
  <symbol id="i-pin" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></g></symbol>
  <symbol id="i-shield" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></symbol>
  <symbol id="i-headset" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="2" y="13" width="4" height="7" rx="1"/><rect x="18" y="13" width="4" height="7" rx="1"/><path d="M20 20a4 4 0 0 1-4 4h-2"/></g></symbol>
  <symbol id="i-instagram" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></g></symbol>
  <symbol id="i-whatsapp" viewBox="0 0 448 512"><path fill="currentColor" d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z"/></symbol>
</svg>"""


def extract_tag(html: str, pattern: str, default: str = "") -> str:
    m = re.search(pattern, html, re.S | re.I)
    return m.group(1).strip() if m else default


def clean_internal_links(fragment: str, rel_prefix: str) -> str:
    # Substitui número placeholder de WhatsApp
    out = fragment.replace("55319XXXXXXXX", WA_NUMBER)
    # Redireciona páginas que vivem como seções na Home principal
    out = re.sub(r'(\.\./)+empreendimentos/index\.html', f'{rel_prefix}index.html#empreendimentos', out)
    out = re.sub(r'(\.\./)+sobre/index\.html', f'{rel_prefix}index.html#sobre', out)
    out = re.sub(r'(\.\./)+contato/index\.html', f'{rel_prefix}index.html#contato', out)
    # Converte classes antigas de FAQ/cards para o Design System unificado
    out = out.replace('class="faq"', 'class="faq-list"')
    out = re.sub(r'<details>', '<details class="faq-item">', out)
    out = re.sub(r'</summary><div>', '</summary><div class="faq-answer">', out)
    out = out.replace('class="grid g2"', 'class="seo-cards-grid"')
    out = out.replace('class="card card-link"', 'class="path-card"')
    out = out.replace('class="card"', 'class="path-card"')
    out = out.replace('class="more"', 'class="path-more"')
    out = out.replace('class="tag"', 'class="hero-form-badge"')
    return out


def render_page(raw_html: str, rel_path: str) -> str:
    depth = len(Path(rel_path).parts) - 1
    p = "../" * depth

    title = extract_tag(raw_html, r"<title>(.*?)</title>", "Elos Imóveis")
    title = title.replace("| Elos", "| Elos Imóveis")
    desc = extract_tag(raw_html, r'<meta name="description" content="(.*?)"', "")
    canonical = extract_tag(raw_html, r'<link rel="canonical" href="(.*?)"', f"{BASE_URL}/{rel_path.replace('index.html', '')}")
    ld_json = extract_tag(raw_html, r'<script type="application/ld\+json">(.*?)</script>', "")
    if ld_json:
        ld_json = ld_json.replace("/assets/elos-logo.png", "/assets/img/brand/elos-imoveis-horizontal-colorido.png")
        ld_json = ld_json.replace("/assets/og-elos.png", "/assets/img/brand/perfil-instagram-1080.png")

    phero = extract_tag(raw_html, r'<div class="phero"><div class="wrap">(.*?)</div></div>', "")
    crumbs = extract_tag(phero, r'<nav class="crumbs"[^>]*>(.*?)</nav>', f'<a href="{p}index.html">Início</a>')
    crumbs = clean_internal_links(crumbs, p)
    eyebrow = extract_tag(phero, r'<span class="eyebrow">(.*?)</span>', "Guia Elos Imóveis")
    h1 = extract_tag(phero, r"<h1>(.*?)</h1>", title)
    hero_p = extract_tag(phero, r"<p>(.*?)</p>", desc)

    # Captura conteúdo principal (article.prose ou primeira section após phero)
    article_body = extract_tag(raw_html, r'<article class="prose">(.*?)</article>', "")
    if not article_body:
        sec_match = re.search(r'</div></div>\s*<section[^>]*>(.*?)</section>', raw_html, re.S)
        if sec_match:
            inner = sec_match.group(1)
            # Remove wrapper .wrap / .narrow externo mantendo o miolo
            inner = re.sub(r'^\s*<div class="(?:wrap|narrow)">(.*)</div>\s*$', r"\1", inner, flags=re.S)
            article_body = inner

    article_body = clean_internal_links(article_body, p)

    # Pré-seleciona cidade caso seja página de cidade
    default_city = "Belo Horizonte"
    for city in ("Contagem", "Betim", "Ribeirão das Neves", "Santa Luzia", "Vespasiano"):
        if city.lower() in h1.lower() or city.lower().replace("ã", "a") in rel_path.lower():
            default_city = city
            break

    cities_opts = "\n".join(
        f'                  <option value="{c}"{" selected" if c == default_city else ""}>{c}</option>'
        for c in ("Belo Horizonte", "Contagem", "Betim", "Santa Luzia", "Ribeirão das Neves", "Vespasiano", "Nova Lima")
    )

    ld_block = f'<script type="application/ld+json">{ld_json}</script>' if ld_json else ""

    nav_sem_entrada = ' active" aria-current="page' if rel_path.startswith(("apartamento-sem-entrada", "entrada-parcelada")) else ""
    nav_mcmv = ' active" aria-current="page' if rel_path.startswith("minha-casa-minha-vida") else ""
    nav_guias = ' active" aria-current="page' if rel_path.startswith(("blog/", "perguntas-frequentes/", "construtoras/")) else ""

    return f"""<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{canonical}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="theme-color" content="#0E2A47">
<meta name="geo.region" content="BR-MG">
<meta name="geo.placename" content="{default_city}">
<meta property="og:site_name" content="Elos Imóveis">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:type" content="article">
<meta property="og:locale" content="pt_BR">
<meta property="og:url" content="{canonical}">
<meta property="og:image" content="{BASE_URL}/assets/img/brand/perfil-instagram-1080.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="{p}assets/img/brand/icone-app-512.svg?v=12">
<link rel="icon" type="image/png" href="{p}assets/img/favicon-elos.png?v=12">
<link rel="apple-touch-icon" href="{p}assets/img/favicon-elos.png?v=12">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700;800&family=Poppins:wght@500;600;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{p}css/style.css?v=48">
{ld_block}
</head>
<body>

<a class="skip-link" href="#conteudo">Pular para o conteúdo</a>

{SVG_SPRITE}

<header class="site-header" id="siteHeader">
  <div class="container header-inner">
    <a href="{p}index.html" class="logo" aria-label="Elos Imóveis — início">
      <img class="logo-dark" src="{p}assets/img/brand/elos-imoveis-horizontal-colorido.svg?v=12" alt="Elos Imóveis" width="216" height="60" fetchpriority="high">
      <img class="logo-light" src="{p}assets/img/brand/elos-imoveis-horizontal-negativo.svg?v=12" alt="" aria-hidden="true" width="216" height="60" fetchpriority="high">
    </a>

    <nav class="main-nav" id="mainNav" aria-label="Navegação principal">
      <ul>
        <li><a href="{p}index.html" class="nav-link">Home</a></li>
        <li><a href="{p}index.html#empreendimentos" class="nav-link">Imóveis</a></li>
        <li><a href="{p}apartamento-sem-entrada-bh/index.html" class="nav-link{nav_sem_entrada}">Sem Entrada</a></li>
        <li><a href="{p}minha-casa-minha-vida-bh/index.html" class="nav-link{nav_mcmv}">Minha Casa Minha Vida</a></li>
        <li><a href="{p}blog/index.html" class="nav-link{nav_guias}">Guias</a></li>
        <li><a href="{p}index.html#sobre" class="nav-link">Quem Somos</a></li>
        <li><a href="{p}index.html#contato" class="nav-link">Contato</a></li>
      </ul>

      <div class="mobile-nav-foot">
        <a href="https://wa.me/{WA_NUMBER}" class="btn btn-primary btn-block" target="_blank" rel="noopener">
          <svg class="icon icon-sm" aria-hidden="true"><use href="#i-whatsapp"/></svg> Falar no WhatsApp
        </a>
        <p><svg class="icon icon-xs" aria-hidden="true"><use href="#i-phone"/></svg> (31) 99249-7076</p>
      </div>
    </nav>

    <a href="#simular" class="btn btn-elos header-cta">
      Simular Grátis
      <svg class="icon icon-xs btn-arrow" aria-hidden="true"><use href="#i-arrow-right"/></svg>
    </a>

    <button class="mobile-toggle" id="mobileToggle" aria-label="Abrir menu" aria-expanded="false" aria-controls="mainNav">
      <span class="burger"><i></i><i></i><i></i></span>
    </button>
  </div>
</header>

<div class="nav-scrim" id="navScrim" hidden></div>

<main id="conteudo">
  <section class="seo-hero">
    <div class="container seo-hero-inner">
      <nav class="seo-crumbs" aria-label="Trilha de navegação">{crumbs}</nav>
      <span class="eyebrow eyebrow-light">{eyebrow}</span>
      <h1>{h1}</h1>
      <p>{hero_p}</p>
      <div class="seo-hero-actions">
        <a href="#simular" class="btn btn-elos">
          Fazer simulação gratuita
          <svg class="icon icon-xs btn-arrow" aria-hidden="true"><use href="#i-arrow-right"/></svg>
        </a>
        <a href="{p}index.html#empreendimentos" class="btn btn-ghost">Ver apartamentos disponíveis</a>
      </div>
    </div>
  </section>

  <section class="seo-body">
    <div class="container seo-layout">
      <article class="seo-prose">
        {article_body}
      </article>

      <aside class="seo-aside" id="simular">
        <form class="hero-form-card" id="seoSimForm" novalidate>
          <div id="seoFormBody">
            <div class="hero-form-head">
              <span class="hero-form-badge">
                <img src="{p}assets/img/brand/elos-imoveis-simbolo-colorido.svg" alt="" width="20" height="10">
                Simulação Gratuita
              </span>
              <h2>Descubra quanto você pode financiar</h2>
              <p>Simulação rápida e gratuita, direto com os especialistas da Elos.</p>
            </div>

            <div class="hero-form-fields">
              <div class="field">
                <label for="sf-nome">Seu nome</label>
                <input type="text" id="sf-nome" name="nome" placeholder="Como podemos te chamar?" autocomplete="name" required>
                <small class="field-error"></small>
              </div>

              <div class="field">
                <label for="sf-telefone">WhatsApp com DDD</label>
                <input type="tel" id="sf-telefone" name="telefone" placeholder="(31) 90000-0000" autocomplete="tel" inputmode="numeric" required>
                <small class="field-error"></small>
              </div>

              <div class="hero-form-row2">
                <div class="field">
                  <label for="sf-renda">Renda bruta</label>
                  <input type="text" id="sf-renda" name="renda" placeholder="Ex.: R$ 4.500" inputmode="numeric" required>
                  <small class="field-error"></small>
                </div>

                <div class="field">
                  <label for="sf-fgts">Tem FGTS?</label>
                  <div class="select-wrap">
                    <select id="sf-fgts" name="fgts">
                      <option value="Sim">Sim</option>
                      <option value="Não">Não</option>
                      <option value="Não sei">Não sei</option>
                    </select>
                    <svg class="icon icon-xs select-caret" aria-hidden="true"><use href="#i-chevron-down"/></svg>
                  </div>
                </div>
              </div>

              <div class="field">
                <label for="sf-regiao">Região desejada</label>
                <div class="select-wrap">
                  <select id="sf-regiao" name="regiao">
{cities_opts}
                  </select>
                  <svg class="icon icon-xs select-caret" aria-hidden="true"><use href="#i-chevron-down"/></svg>
                </div>
              </div>

              <button type="submit" class="btn btn-elos btn-block">
                Ver minha simulação
                <svg class="icon icon-xs btn-arrow" aria-hidden="true"><use href="#i-arrow-right"/></svg>
              </button>
            </div>

            <p class="hero-form-trust">
              <svg class="icon icon-xs" aria-hidden="true"><use href="#i-shield"/></svg>
              Sem consulta ao CPF · Atendimento humano
            </p>
          </div>

          <div class="hero-sim-result" id="seoSimResult" role="status" aria-live="polite">
            <img class="hero-sim-mascot" src="{p}assets/img/brand/elo-credito-aprovado.png" alt="Mascote Elô comemorando simulação" width="84" height="100" loading="lazy">
            <h3>Simulação concluída!</h3>
            <div class="hero-sim-box" id="seoSimBox"></div>
            <p class="hero-sim-note">Um corretor especialista da Elos já recebeu seus dados para apresentar as melhores opções.</p>
            <div class="hero-sim-actions">
              <a href="https://wa.me/{WA_NUMBER}" id="seoSimWaBtn" target="_blank" rel="noopener" class="btn btn-wa-solid btn-block">
                <svg class="icon icon-sm" aria-hidden="true"><use href="#i-whatsapp"/></svg>
                Falar agora no WhatsApp
              </a>
              <button type="button" class="btn-sim-reset" id="btnSeoSimReset">Refazer simulação</button>
            </div>
          </div>
        </form>
      </aside>
    </div>
  </section>

  <section class="section-cta">
    <div class="container cta-inner">
      <div class="cta-text">
        <p class="eyebrow eyebrow-light">Pronto para dar o próximo passo?</p>
        <h2 class="text-light">Veja os apartamentos disponíveis agora no portfólio da Elos.</h2>
      </div>
      <div class="cta-actions">
        <a href="{p}index.html#empreendimentos" class="btn btn-gold">Ver empreendimentos <svg class="icon icon-xs btn-arrow" aria-hidden="true"><use href="#i-arrow-right"/></svg></a>
        <a href="https://wa.me/{WA_NUMBER}?text=Ol%C3%A1%2C%20Elos!%20Vim%20pelo%20site%20e%20quero%20ver%20apartamentos%20sem%20entrada." class="btn btn-ghost" target="_blank" rel="noopener"><svg class="icon icon-sm" aria-hidden="true"><use href="#i-whatsapp"/></svg> Chamar no WhatsApp</a>
      </div>
    </div>
  </section>
</main>

<footer class="site-footer">
  <div class="container footer-grid">
    <div class="footer-brand">
      <div class="footer-brand-logo-wrap">
        <img src="{p}assets/img/brand/elos-imoveis-horizontal-negativo.svg?v=12" alt="Elos Imóveis" width="196" height="55" loading="lazy">
      </div>
      <p>Especialista em apartamentos sem entrada ou com sinal baixo, Minha Casa Minha Vida e aprovação de crédito em Belo Horizonte e região.</p>
      <div class="footer-social">
        <a href="https://www.instagram.com/elosnegociosimobiliarios/" target="_blank" rel="noopener" aria-label="Instagram oficial da Elos Imóveis"><svg class="icon" aria-hidden="true"><use href="#i-instagram"/></svg></a>
        <a href="https://wa.me/{WA_NUMBER}" target="_blank" rel="noopener" aria-label="WhatsApp da Elos Imóveis"><svg class="icon" aria-hidden="true"><use href="#i-whatsapp"/></svg></a>
      </div>
    </div>

    <div class="footer-col">
      <h4>Guias &amp; Compra</h4>
      <ul>
        <li><a href="{p}apartamento-sem-entrada-bh/index.html">Apartamento sem entrada</a></li>
        <li><a href="{p}entrada-parcelada-sinal-baixo/index.html">Entrada parcelada</a></li>
        <li><a href="{p}minha-casa-minha-vida-bh/index.html">Minha Casa Minha Vida</a></li>
        <li><a href="{p}construtoras/index.html">Construtoras parceiras</a></li>
        <li><a href="{p}perguntas-frequentes/index.html">Perguntas frequentes</a></li>
        <li><a href="{p}blog/index.html">Blog &amp; Dicas</a></li>
        <li><a href="{p}trabalhe-conosco.html">Trabalhe Conosco</a></li>
        <li><a href="{p}politica-de-privacidade/index.html">Política de Privacidade</a></li>
      </ul>
    </div>

    <div class="footer-col">
      <h4>Regiões</h4>
      <ul>
        <li><a href="{p}apartamento-sem-entrada-bh/index.html">Belo Horizonte</a></li>
        <li><a href="{p}apartamento-sem-entrada/contagem/index.html">Contagem</a></li>
        <li><a href="{p}apartamento-sem-entrada/betim/index.html">Betim</a></li>
        <li><a href="{p}apartamento-sem-entrada/ribeirao-das-neves/index.html">Ribeirão das Neves</a></li>
        <li><a href="{p}apartamento-sem-entrada/santa-luzia/index.html">Santa Luzia</a></li>
        <li><a href="{p}apartamento-sem-entrada/vespasiano/index.html">Vespasiano</a></li>
      </ul>
    </div>

    <div class="footer-col footer-col-contact">
      <h4>Atendimento</h4>
      <p><svg class="icon icon-sm" aria-hidden="true"><use href="#i-pin"/></svg> Rua Pedra Bonita, 703 - Prado, Belo Horizonte/MG · CEP 30411-216</p>
      <p><svg class="icon icon-sm" aria-hidden="true"><use href="#i-phone"/></svg> <a href="tel:+5531992497076">(31) 99249-7076</a></p>
      <p><svg class="icon icon-sm" aria-hidden="true"><use href="#i-headset"/></svg> Seg. a sex., 9h às 20h · Sáb., 9h às 15h · Dom., fechado</p>
      <p><svg class="icon icon-sm" aria-hidden="true"><use href="#i-shield"/></svg> CRECI 9272-J · CNPJ 58.923.318/0001-24</p>
    </div>

    <div class="footer-map">
      <iframe title="Elos Imóveis — Rua Pedra Bonita, 703, Prado, Belo Horizonte" src="https://www.google.com/maps?q=Rua+Pedra+Bonita,+703+-+Prado,+Belo+Horizonte+-+MG&z=16&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
    </div>
  </div>

  <div class="footer-bottom">
    <div class="container footer-bottom-inner">
      <span>© <span id="year"></span> ELOS ASSESSORIA IMOBILIÁRIA — CRECI 9272-J · CNPJ 58.923.318/0001-24.</span>
      <span>Todos os direitos reservados · <a href="{p}politica-de-privacidade/index.html">Política de Privacidade</a></span>
    </div>
  </div>
</footer>

<a href="https://wa.me/{WA_NUMBER}?text=Ol%C3%A1%2C%20Elos!%20Vim%20pelo%20site%20e%20quero%20saber%20mais%20sobre%20os%20apartamentos." class="whatsapp-float" target="_blank" rel="noopener" aria-label="Falar com corretor no WhatsApp">
  <span class="wa-pulse" aria-hidden="true"></span>
  <svg class="icon" aria-hidden="true"><use href="#i-whatsapp"/></svg>
  <span class="wa-label">Falar no WhatsApp</span>
</a>

<button class="to-top" id="toTop" aria-label="Voltar ao topo">
  <svg class="icon icon-sm" aria-hidden="true"><use href="#i-chevron-up"/></svg>
</button>

<script src="{p}js/supabase-service.js?v=4"></script>
<script src="{p}js/seo-page.js?v=2"></script>
</body>
</html>
"""


def main() -> None:
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", required=True, help="Diretório extraído do zip SEO")
    parser.add_argument("--target", required=True, help="Diretório raiz do projeto site elos")
    args = parser.parse_args()

    src_root = Path(args.source).resolve()
    dst_root = Path(args.target).resolve()

    routes = [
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

    generated = []
    for rel in routes:
        src_file = src_root / rel
        if not src_file.exists():
            print(f"[SKIP] {rel}")
            continue
        raw = src_file.read_text(encoding="utf-8")
        out_html = render_page(raw, rel)
        dst_file = dst_root / rel
        dst_file.parent.mkdir(parents=True, exist_ok=True)
        dst_file.write_text(out_html, encoding="utf-8")
        generated.append(rel)

    # Gera sitemap.xml completo para o Google
    urls = [
        f"{BASE_URL}/",
        f"{BASE_URL}/trabalhe-conosco.html",
    ] + [f"{BASE_URL}/{r.replace('index.html', '')}" for r in generated]

    sitemap_items = "\n".join(f"  <url><loc>{u}</loc><changefreq>weekly</changefreq></url>" for u in urls)
    sitemap_xml = f"""<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
{sitemap_items}
</urlset>
"""
    (dst_root / "sitemap.xml").write_text(sitemap_xml, encoding="utf-8")

    robots_txt = f"""User-agent: *
Allow: /

Sitemap: {BASE_URL}/sitemap.xml
"""
    (dst_root / "robots.txt").write_text(robots_txt, encoding="utf-8")
    print(f"Geradas {len(generated)} páginas estratégicas de SEO + sitemap.xml + robots.txt com sucesso.")


if __name__ == "__main__":
    main()
