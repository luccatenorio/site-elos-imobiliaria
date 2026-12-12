/* =========================================================================
   ELOS IMOBILIÁRIA — interações
   Cada bloco é independente e falha em silêncio se o HTML dele não existir.
   Regra do design system: nada se move quando o usuário pede
   `prefers-reduced-motion: reduce`.
   ========================================================================= */

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const CAN_HOVER = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

/* ---------------------------------------------------------------- Ano ---- */
const yearEl = $('#year');
if (yearEl) yearEl.textContent = new Date().getFullYear();


/* ------------------------------------------- Scroll: header, progresso --- */
(() => {
  const header = $('#siteHeader');
  const progress = $('#scrollProgress span');
  const toTop = $('#toTop');
  const navLinks = $$('.main-nav .nav-link[href^="#"]');
  const sections = $$('section[id], main > [id]');
  let isScrolled = false;
  let ticking = false;

  /* O header flutua sobre o hero, então o hero precisa saber a altura dele
     para não nascer com o conteúdo escondido atrás da barra.
     Medimos SÓ no estado do topo — quando rola, o logo encolhe e o header
     diminui; se atualizássemos sempre, o hero pularia durante a rolagem. */
  function medirHeader() {
    if (!header || window.scrollY > 15) return;
    document.documentElement.style.setProperty('--header-h', `${Math.round(header.offsetHeight)}px`);
  }
  medirHeader();
  window.addEventListener('load', medirHeader);
  window.addEventListener('resize', medirHeader);
  if ('ResizeObserver' in window && header) {
    new ResizeObserver(medirHeader).observe(header);
  }

  function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, y / max) : 0;

    if (header) {
      header.style.setProperty('--header-scroll-ratio', ratio.toFixed(3));

      // Histerese para eliminar oscilações no header ao rolar
      if (!isScrolled && y > 60) {
        isScrolled = true;
        header.classList.add('is-scrolled');
      } else if (isScrolled && y <= 15) {
        isScrolled = false;
        header.classList.remove('is-scrolled');
      }
    }

    // Scroll Spy: Destaca automaticamente a aba/seção atual conforme o usuário rola a página
    if (navLinks.length && sections.length) {
      let currentSectionId = '';
      const scrollPos = y + 140;

      sections.forEach(sec => {
        const top = sec.offsetTop;
        const height = sec.offsetHeight;
        if (scrollPos >= top && scrollPos < top + height) {
          currentSectionId = sec.getAttribute('id');
        }
      });

      if (y < 80) currentSectionId = '';

      navLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (href === '#' || href === '') {
          link.classList.toggle('active', !currentSectionId);
        } else {
          link.classList.toggle('active', href === `#${currentSectionId}`);
        }
      });
    }

    if (progress) progress.style.width = `${ratio * 100}%`;
    if (toTop) toTop.classList.toggle('is-visible', y > 620);
    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
    });
  }
})();


/* --------------------------------------------------- Menu mobile / nav --- */
(() => {
  const toggle = $('#mobileToggle');
  const nav = $('#mainNav');
  const scrim = $('#navScrim');
  if (!toggle || !nav) return;

  function setOpen(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    document.body.classList.toggle('modal-open', open);
    document.body.classList.toggle('nav-open', open);

    const header = $('#siteHeader');
    if (header) header.classList.toggle('has-open-nav', open);

    if (scrim) {
      if (open) {
        scrim.hidden = false;
        requestAnimationFrame(() => scrim.classList.add('is-visible'));
      } else {
        scrim.classList.remove('is-visible');
        setTimeout(() => { scrim.hidden = true; }, 320);
      }
    }
  }

  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
  if (scrim) scrim.addEventListener('click', () => setOpen(false));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) setOpen(false);
  });

  // Dropdown: no mobile o primeiro toque abre o submenu em vez de navegar.
  $$('.has-dropdown > a').forEach(link => {
    link.addEventListener('click', (e) => {
      // Mesmo breakpoint do menu mobile no style.css — mudou lá, muda aqui.
      if (window.innerWidth <= 1180) {
        e.preventDefault();
        link.closest('.has-dropdown').classList.toggle('is-open');
      }
    });
  });

  // Qualquer link que leve a uma âncora fecha o menu.
  $$('.main-nav a').forEach(link => {
    link.addEventListener('click', () => {
      if (link.closest('.has-dropdown') && !link.closest('.dropdown')) return;
      setOpen(false);
    });
  });
})();


/* -------------------------------------------------- Reveal ao rolar ------ */
(() => {
  const targets = $$('[data-reveal]');
  if (!targets.length) return;

  // Google-First: conteúdo já nasce 100% visível no HTML/CSS (opacity: 1).
  // Apenas elementos abaixo da dobra atual recebem uma transição curta e sutil
  // (sem opacity: 0 e sem blur), eliminando espaços em branco e títulos sobrepostos.
  if (REDUCED_MOTION || !('IntersectionObserver' in window)) {
    targets.forEach(el => el.classList.add('is-visible'));
    return;
  }

  $$('[data-reveal-stagger]').forEach(group => {
    const step = Math.min(parseInt(group.dataset.revealStagger, 10) || 45, 55);
    $$('[data-reveal]', group).forEach((el, i) => {
      if (!el.style.getPropertyValue('--reveal-delay')) {
        el.style.setProperty('--reveal-delay', `${Math.min(i * step, 180)}ms`);
      }
    });
  });

  const reveal = (el) => {
    el.classList.add('is-visible');
    window.setTimeout(() => el.classList.remove('reveal-pending'), 520);
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      reveal(entry.target);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.01, rootMargin: '0px 0px 80px 0px' });

  const vh = window.innerHeight || 800;
  targets.forEach(el => {
    if (el.matches('.section-head, h1, h2, h3, .eyebrow, .eyebrow-line')) {
      el.classList.add('is-visible');
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.top <= vh * 0.95) {
      el.classList.add('is-visible');
      return;
    }
    el.classList.add('reveal-pending');
    observer.observe(el);
  });
})();


/* ------------------------------------------------------------- Hero ------ */
window.heroFeaturedItems = window.heroFeaturedItems || [
  {
    id: '',
    tagClass: 'tag-launch',
    tagText: 'Lançamento',
    title: 'Residencial Fernão Dias',
    location: 'Belo Horizonte - MG',
    priceLabel: 'Entrada a partir de',
    price: 'R$ 22.500',
    thumb1: 'https://picsum.photos/seed/elos-int1/600/440',
    thumb2: 'https://picsum.photos/seed/elos-int2/600/440',
    url: '#empreendimentos'
  },
  {
    id: '',
    tagClass: 'tag-ready',
    tagText: 'Pronto para morar',
    title: 'Residencial Vale das Águas',
    location: 'Contagem - MG',
    priceLabel: 'Unidades a partir de',
    price: 'R$ 289.000',
    thumb1: 'https://picsum.photos/seed/elos-int3/600/440',
    thumb2: 'https://picsum.photos/seed/elos-int4/600/440',
    url: '#empreendimentos'
  },
  {
    id: '',
    tagClass: 'tag-construction',
    tagText: 'Em construção',
    title: 'Residencial Vista Serra',
    location: 'Contagem e Região - MG',
    priceLabel: 'Unidades a partir de',
    price: 'R$ 298.900',
    thumb1: 'https://picsum.photos/seed/elos-int5/600/440',
    thumb2: 'https://picsum.photos/seed/elos-int6/600/440',
    url: '#empreendimentos'
  }
];
window.currentHeroPropName = 'Residencial Fernão Dias';

window.initHeroSlider = function() {
  const slides = $$('.hero-slide');
  const dotsWrap = $('#heroDots');
  if (!slides.length || !dotsWrap) return;

  if (window.heroTimer) clearInterval(window.heroTimer);

  const AUTOPLAY_MS = 7000;
  let index = 0;
  let paused = false;

  const propTag = $('#heroPropTag');
  const propTitle = $('#heroPropTitle');
  const propLoc = $('#heroPropLocation');
  const propPriceLabel = $('#heroPropPriceLabel');
  const propPrice = $('#heroPropPrice');
  const propThumb1 = $('#heroPropThumb1');
  const propThumb2 = $('#heroPropThumb2');
  const propBtn = $('#heroPropBtn');
  const propThumbsWrap = $('#heroShowcaseThumbs');

  function syncShowcase(idx) {
    const items = window.heroFeaturedItems || [];
    const item = items[idx] || items[0];
    if (!item) return;

    window.currentHeroPropName = item.title || 'Destaque do Site';

    if (propTag) {
      propTag.className = `tag ${item.tagClass || 'tag-construction'}`;
      propTag.innerHTML = `<i class="tag-dot"></i>${item.tagText || 'Em destaque'}`;
    }
    if (propTitle) propTitle.textContent = item.title || 'Empreendimento Elos';
    if (propLoc) propLoc.textContent = item.location || 'Belo Horizonte e Região - MG';
    if (propPriceLabel) propPriceLabel.textContent = item.priceLabel || 'Valor a partir de';
    if (propPrice) propPrice.textContent = item.price || 'Sob consulta';
    if (propThumb1 && item.thumb1) {
      propThumb1.src = item.thumb1;
      propThumb1.alt = `Foto 1 — ${item.title}`;
    }
    if (propThumb2 && item.thumb2) {
      propThumb2.src = item.thumb2;
      propThumb2.alt = `Foto 2 — ${item.title}`;
    }
    if (propBtn) {
      propBtn.dataset.id = item.id || '';
      propBtn.dataset.url = item.url || '#empreendimentos';
    }
    if (propThumbsWrap) {
      propThumbsWrap.dataset.id = item.id || '';
    }
  }

  function handleOpenActiveHeroProp(e) {
    const targetId = e.currentTarget.dataset.id;
    if (targetId && typeof window.openEnterpriseById === 'function') {
      e.preventDefault();
      window.openEnterpriseById(targetId);
      return;
    }
    const fallbackUrl = e.currentTarget.dataset.url || '#empreendimentos';
    if (fallbackUrl.startsWith('#')) {
      e.preventDefault();
      const sec = $(fallbackUrl);
      if (sec) sec.scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
    } else if (fallbackUrl && fallbackUrl !== '#') {
      window.location.href = fallbackUrl;
    }
  }

  if (propBtn && !propBtn.dataset.bound) {
    propBtn.dataset.bound = 'true';
    propBtn.addEventListener('click', handleOpenActiveHeroProp);
  }
  if (propThumbsWrap && !propThumbsWrap.dataset.bound) {
    propThumbsWrap.dataset.bound = 'true';
    propThumbsWrap.addEventListener('click', handleOpenActiveHeroProp);
  }

  // Limpa dots antigos
  dotsWrap.innerHTML = '';

  // Dots com barra de preenchimento
  slides.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.className = 'dot' + (i === 0 ? ' is-active' : '');
    dot.type = 'button';
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-label', `Ir para o destaque ${i + 1}`);
    dot.setAttribute('aria-selected', String(i === 0));
    dot.innerHTML = '<i></i>';
    dot.addEventListener('click', () => goTo(i));
    dotsWrap.appendChild(dot);
  });
  const dots = Array.from(dotsWrap.children);

  function restartDotFill(dot) {
    if (!dot) return;
    const bar = dot.firstElementChild;
    if (!bar || REDUCED_MOTION) return;
    bar.style.animation = 'none';
    void bar.offsetWidth;
    bar.style.animation = '';
  }

  function goTo(next) {
    const target = (next + slides.length) % slides.length;

    slides.forEach((s, idx) => {
      const active = idx === target;
      s.classList.toggle('is-active', active);
      s.setAttribute('aria-hidden', String(!active));
    });

    dots.forEach((d, idx) => {
      const active = idx === target;
      d.classList.toggle('is-active', active);
      d.setAttribute('aria-selected', String(active));
    });

    index = target;
    syncShowcase(index);
    if (dots[index]) restartDotFill(dots[index]);
    restart();
  }

  function restart() {
    clearInterval(window.heroTimer);
    if (REDUCED_MOTION || slides.length < 2) return;
    window.heroTimer = setInterval(() => { if (!paused) goTo(index + 1); }, AUTOPLAY_MS);
  }

  const prev = $('#heroPrev');
  const next = $('#heroNext');
  if (prev) {
    const newPrev = prev.cloneNode(true);
    prev.parentNode.replaceChild(newPrev, prev);
    newPrev.addEventListener('click', () => goTo(index - 1));
  }
  if (next) {
    const newNext = next.cloneNode(true);
    next.parentNode.replaceChild(newNext, next);
    newNext.addEventListener('click', () => goTo(index + 1));
  }

  const showcase = $('#heroPropertyShowcase');
  if (showcase && !showcase.dataset.hoverBound) {
    showcase.dataset.hoverBound = 'true';
    showcase.addEventListener('mouseenter', () => { paused = true; });
    showcase.addEventListener('mouseleave', () => { paused = false; });
  }

  const heroForm = $('#heroLeadForm');
  if (heroForm && !heroForm.dataset.focusBound) {
    heroForm.dataset.focusBound = 'true';
    heroForm.addEventListener('focusin', () => { paused = true; });
    heroForm.addEventListener('focusout', () => { paused = false; });
  }

  syncShowcase(0);
  if (dots[0]) restartDotFill(dots[0]);
  restart();
};

window.initHeroSlider();


/* --------------------- Simulador & Captura Hero (Direto pro CRM ELOS) ---- */
(() => {
  const form = $('#heroLeadForm');
  if (!form) return;

  const fieldsWrap = $('#heroFormBody');
  const resultWrap = $('#heroSimResult');
  const simSummaryBox = $('#heroSimBox');
  const simWaBtn = $('#heroSimWaBtn');
  const resetBtn = $('#btnHeroSimReset');
  const phoneInput = $('#hf-telefone');
  const rendaInput = $('#hf-renda');

  // Máscara de telefone brasileiro: (31) 90000-0000
  if (phoneInput) {
    phoneInput.addEventListener('input', () => {
      const digits = phoneInput.value.replace(/\D/g, '').slice(0, 11);
      let out = digits;
      if (digits.length > 2) out = `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
      if (digits.length > 7) {
        const cut = digits.length > 10 ? 7 : 6;
        out = `(${digits.slice(0, 2)}) ${digits.slice(2, cut)}-${digits.slice(cut)}`;
      }
      phoneInput.value = out;
    });
  }

  // Máscara amigável de moeda (R$ 4.500)
  if (rendaInput) {
    rendaInput.addEventListener('input', () => {
      const digits = rendaInput.value.replace(/\D/g, '').slice(0, 7);
      if (!digits) {
        rendaInput.value = '';
        return;
      }
      const num = parseInt(digits, 10);
      rendaInput.value = 'R$ ' + num.toLocaleString('pt-BR');
    });
  }

  function parseCurrencyNumber(str) {
    const digits = String(str || '').replace(/\D/g, '');
    return digits ? parseInt(digits, 10) : 0;
  }

  const HERO_RULES = {
    'hf-nome': v => v.trim().length >= 3 || 'Informe seu nome.',
    'hf-telefone': v => v.replace(/\D/g, '').length >= 10 || 'Informe o WhatsApp com DDD.',
    'hf-renda': v => parseCurrencyNumber(v) >= 1000 || 'Informe a renda familiar aproximada.'
  };

  function validateHeroField(input) {
    const rule = HERO_RULES[input.id];
    if (!rule) return true;
    const res = rule(input.value);
    const field = input.closest('.field');
    const errEl = field ? field.querySelector('.field-error') : null;

    if (res === true) {
      if (field) field.classList.remove('has-error');
      if (errEl) errEl.textContent = '';
      return true;
    }
    if (field) {
      field.classList.remove('has-error');
      void field.offsetWidth;
      field.classList.add('has-error');
    }
    if (errEl) errEl.textContent = res;
    return false;
  }

  Object.keys(HERO_RULES).forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('blur', () => { if (el.value) validateHeroField(el); });
    el.addEventListener('input', () => {
      const f = el.closest('.field');
      if (f && f.classList.contains('has-error')) validateHeroField(el);
    });
  });

  // Faixas oficiais Minha Casa Minha Vida 2026 (área urbana)
  const FAIXAS_MCMV = [
    { max: 3200, nome: 'Minha Casa Minha Vida — Faixa 1', teto: 'imóveis de até R$ 275 mil (maior subsídio do governo)' },
    { max: 5000, nome: 'Minha Casa Minha Vida — Faixa 2', teto: 'imóveis de até R$ 275 mil com subsídio e juros reduzidos' },
    { max: 9600, nome: 'Minha Casa Minha Vida — Faixa 3', teto: 'imóveis de até R$ 400 mil com taxas reduzidas' },
    { max: 13000, nome: 'Minha Casa Minha Vida — Faixa 4', teto: 'imóveis de até R$ 600 mil' }
  ];

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const requiredEls = ['hf-nome', 'hf-telefone', 'hf-renda']
      .map(id => document.getElementById(id))
      .filter(Boolean);

    const allValid = requiredEls.every(el => validateHeroField(el));
    if (!allValid) return;

    const nome = $('#hf-nome')?.value.trim() || '';
    const telefone = $('#hf-telefone')?.value.trim() || '';
    const rendaNum = parseCurrencyNumber($('#hf-renda')?.value || '');
    const rendaFmt = rendaNum.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
    const fgts = $('#hf-fgts')?.value || 'Não informado';
    const regiao = $('#hf-regiao')?.value || 'Belo Horizonte e Região';
    const propAtiva = window.currentHeroPropName || 'Vitrine Principal';

    const parcelaMax = Math.round(rendaNum * 0.30);
    const parcelaFmt = parcelaMax.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
    const faixa = FAIXAS_MCMV.find(f => rendaNum <= f.max) || null;
    const enquadramentoTexto = faixa
      ? `${faixa.nome} (${faixa.teto})`
      : 'Financiamento SBPE / Direto com Construtora (entrada facilitada)';

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalHtml = submitBtn ? submitBtn.innerHTML : 'Ver minha simulação grátis';

    try {
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Calculando e registrando...';
      }

      const customMetaAnswers = [
        { name: 'Renda Familiar Bruta', values: [rendaFmt] },
        { name: 'Possui FGTS?', values: [fgts] },
        { name: 'Região de Interesse', values: [regiao] },
        { name: 'Pré-análise Simulador', values: [`${enquadramentoTexto} | Parcela est. até ${parcelaFmt}`] },
        { name: 'Imóvel em Destaque na Tela', values: [propAtiva] }
      ];

      const resumoMensagem = `Simulação Topo do Site — Renda: ${rendaFmt} | FGTS: ${fgts} | Região: ${regiao} | Enquadramento: ${enquadramentoTexto}`;

      if (window.SupabaseService && typeof window.SupabaseService.submitContactForm === 'function') {
        await window.SupabaseService.submitContactForm({
          nome,
          telefone,
          email: '',
          atendimento: 'WhatsApp',
          horario: 'O quanto antes',
          mensagem: resumoMensagem,
          origin: 'Site Elos - Simulador Topo',
          media: 'Simulador Financiamento Hero',
          customMetaAnswers
        });
      }

      if (simSummaryBox) {
        let html = `Parcela máxima aproximada: <strong>${parcelaFmt}/mês</strong> (até 30% da renda).<br>`;
        html += faixa
          ? `Pela renda informada, seu perfil se enquadra no <strong>${faixa.nome}</strong>, para ${faixa.teto}.`
          : `Seu perfil atende linhas <strong>SBPE e condições especiais na planta</strong> com entrada parcelada.`;
        if (fgts.toLowerCase() === 'sim') {
          html += `<br>Com saldo de <strong>FGTS</strong>, é possível abater ou até zerar a entrada à vista.`;
        }
        simSummaryBox.innerHTML = html;
      }

      if (simWaBtn) {
        const waMsg = `Olá, Elos! Sou ${nome}. Acabei de simular no site (renda de ${rendaFmt}, FGTS: ${fgts}, região: ${regiao}) e quero receber opções de apartamentos sem entrada ou com sinal baixo.`;
        simWaBtn.href = `https://wa.me/5531992497076?text=${encodeURIComponent(waMsg)}`;
      }

      if (fieldsWrap) fieldsWrap.style.display = 'none';
      if (resultWrap) resultWrap.classList.add('is-visible');
    } catch (err) {
      console.error('Erro ao registrar simulação no CRM ELOS:', err);
      alert('Não conseguimos concluir o envio automático agora. Por favor, tente novamente ou chame nossa equipe diretamente pelo botão de WhatsApp.');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalHtml;
      }
    }
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (resultWrap) resultWrap.classList.remove('is-visible');
      if (fieldsWrap) fieldsWrap.style.display = '';
      if (rendaInput) {
        rendaInput.value = '';
        rendaInput.focus();
      }
    });
  }
})();


/* --------------------------------------- Parallax (mouse e scroll) ------- */
(() => {
  if (REDUCED_MOTION) return;

  // Mouse: camadas do hero acompanham o cursor de leve.
  const mouseLayers = $$('[data-parallax]');
  if (mouseLayers.length && CAN_HOVER) {
    let raf = null;
    let mx = 0, my = 0;

    window.addEventListener('mousemove', (e) => {
      mx = (e.clientX / window.innerWidth - 0.5) * 2;   // -1 .. 1
      my = (e.clientY / window.innerHeight - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(apply);
    }, { passive: true });

    function apply() {
      mouseLayers.forEach(layer => {
        const amount = parseFloat(layer.dataset.parallax) || 14;
        layer.style.transform = `translate3d(${-mx * amount}px, ${-my * amount}px, 0)`;
      });
      raf = null;
    }
  }

  // Scroll: fundo fotográfico desliza mais devagar que a página.
  const bgLayers = $$('[data-parallax-bg]');
  if (bgLayers.length) {
    let ticking = false;

    function updateBg() {
      const vh = window.innerHeight;
      bgLayers.forEach(layer => {
        const section = layer.parentElement;
        const box = section.getBoundingClientRect();
        if (box.bottom < -200 || box.top > vh + 200) return;
        const amount = parseFloat(layer.dataset.parallaxBg) || 50;
        const progress = (box.top + box.height / 2 - vh / 2) / vh;  // ~ -1 .. 1
        layer.style.transform = `translate3d(0, ${-progress * amount}px, 0)`;
      });
      ticking = false;
    }

    window.addEventListener('scroll', () => {
      if (!ticking) { ticking = true; requestAnimationFrame(updateBg); }
    }, { passive: true });
    updateBg();
  }
})();


/* ------------------------------------------------- Contadores (stats) ---- */
(() => {
  // O seletor é o atributo, não a classe: o contador escreve via textContent,
  // então precisa mirar num elemento sem irmãos (ex.: a nota tem uma estrela
  // ao lado, e o número mora num <span> interno).
  const numbers = $$('[data-count]');
  if (!numbers.length) return;

  function format(value, decimals) {
    return value.toLocaleString('pt-BR', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }

  function run(el) {
    const target = parseFloat(el.dataset.count) || 0;
    const decimals = parseInt(el.dataset.decimals, 10) || 0;
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';

    if (REDUCED_MOTION) {
      el.textContent = prefix + format(target, decimals) + suffix;
      return;
    }

    const duration = 950;
    const start = performance.now();

    function frame(now) {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      const current = p < 1 ? target * (0.25 + 0.75 * eased) : target;
      el.textContent = prefix + format(current, decimals) + suffix;
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if (REDUCED_MOTION) {
    numbers.forEach(run);
    return;
  }

  /* Por que não IntersectionObserver aqui:
     no celular a página nasce curta — as imagens ainda não carregaram e os
     empreendimentos ainda estão vindo do Supabase — então a faixa de números
     cai dentro da primeira tela e o observer dispara na hora. Quando a pessoa
     rola até lá, a contagem já acabou e ela nunca vê a animação.

     Aqui a posição é conferida de verdade a cada scroll, contra o layout do
     momento. Se o bloco se mover porque o conteúdo carregou, a checagem
     seguinte pega a posição nova. Cada número dispara uma vez só. */
  let pendentes = numbers.slice();
  let agendado = false;

  function verificar() {
    agendado = false;
    const vh = window.innerHeight;

    pendentes = pendentes.filter(el => {
      const box = el.getBoundingClientRect();
      // Precisa estar confortavelmente dentro da tela, não só encostando
      // na borda — assim a animação começa com o bloco já à vista.
      const visivel = box.top < vh * 0.85 && box.bottom > vh * 0.15;
      if (!visivel) return true;
      run(el);
      return false;
    });

    if (!pendentes.length) {
      window.removeEventListener('scroll', agendar);
      window.removeEventListener('resize', agendar);
    }
  }

  function agendar() {
    if (agendado) return;
    agendado = true;
    requestAnimationFrame(verificar);
  }

  window.addEventListener('scroll', agendar, { passive: true });
  window.addEventListener('resize', agendar);

  // Checagem inicial só depois do layout assentar: se a faixa já estiver
  // visível de largada (tela grande, página curta), anima mesmo sem rolar.
  if (document.readyState === 'complete') {
    agendar();
  } else {
    window.addEventListener('load', agendar, { once: true });
  }
})();


/* ------------------------------------------- Empreendimentos: abas ------- */
(() => {
  const tabsWrap = $('#empTabs');
  const track = $('#empCards');
  if (!tabsWrap || !track) return;

  const buttons = $$('.tab-btn', tabsWrap);
  if (!buttons.length) return;

  tabsWrap.style.setProperty('--tab-count', buttons.length);

  function activate(tab, { scroll = false } = {}) {
    const btn = buttons.find(b => b.dataset.tab === tab) || buttons[0];
    const idx = buttons.indexOf(btn);

    buttons.forEach(b => {
      const on = b === btn;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });
    tabsWrap.style.setProperty('--tab-index', idx);

    // Consulta os cards DINAMICAMENTE para incluir imóveis do Supabase
    const currentCards = $$('.property-card', track);

    // Fade out -> troca de visibilidade -> fade in em cascata.
    currentCards.forEach(card => card.classList.add('is-filtering'));

    setTimeout(() => {
      let visible = 0;
      currentCards.forEach(card => {
        const cardTab = card.dataset.tab;
        const show = btn.dataset.tab === 'todos' || cardTab === btn.dataset.tab;
        card.style.display = show ? '' : 'none';
        if (show) {
          card.style.transitionDelay = REDUCED_MOTION ? '' : `${visible * 10}ms`;
          visible += 1;
        } else {
          card.style.transitionDelay = '';
        }
      });

      requestAnimationFrame(() => {
        currentCards.forEach(card => card.classList.remove('is-filtering'));
      });
      setTimeout(() => currentCards.forEach(card => { card.style.transitionDelay = ''; }), 300);

      track.scrollTo({ left: 0, behavior: 'auto' });
      track.dispatchEvent(new Event('scroll'));
    }, REDUCED_MOTION ? 0 : 20);

    if (scroll) {
      const sectionEmp = document.getElementById('empreendimentos');
      if (sectionEmp) {
        sectionEmp.scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth', block: 'start' });
      }
    }
  }

  window.activateEnterpriseTab = activate;

  buttons.forEach(btn => btn.addEventListener('click', () => activate(btn.dataset.tab)));

  // Links do dropdown "Imóveis" caem direto na aba correspondente.
  $$('[data-jump-tab]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      activate(link.dataset.jumpTab, { scroll: true });
    });
  });

  activate('construcao');
})();


/* ------------------------------------ Carrosséis: setas, arrasto, trilho - */
(() => {
  const tracks = $$('[data-drag-scroll]');

  function step(track) {
    const card = track.querySelector(':scope > *:not([style*="display: none"])');
    const width = card ? card.getBoundingClientRect().width : 300;
    return width + 24;
  }

  function updateRail(track) {
    const rail = document.querySelector(`[data-rail-for="${track.id}"]`);
    const maxScroll = track.scrollWidth - track.clientWidth;

    const prevBtn = document.querySelector(`[data-carousel-prev="${track.id}"]`);
    const nextBtn = document.querySelector(`[data-carousel-next="${track.id}"]`);
    if (prevBtn) prevBtn.disabled = track.scrollLeft <= 2;
    if (nextBtn) nextBtn.disabled = track.scrollLeft >= maxScroll - 2;

    if (!rail) return;
    if (maxScroll <= 0) { rail.style.width = '100%'; rail.style.marginLeft = '0'; return; }
    const thumb = Math.max((track.clientWidth / track.scrollWidth) * 100, 14);
    const pos = (track.scrollLeft / maxScroll) * (100 - thumb);
    rail.style.width = `${thumb}%`;
    rail.style.marginLeft = `${pos}%`;
  }

  $$('[data-carousel-prev]').forEach(btn => {
    btn.addEventListener('click', () => {
      const track = document.getElementById(btn.dataset.carouselPrev);
      if (track) track.scrollBy({ left: -step(track), behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
    });
  });
  $$('[data-carousel-next]').forEach(btn => {
    btn.addEventListener('click', () => {
      const track = document.getElementById(btn.dataset.carouselNext);
      if (track) track.scrollBy({ left: step(track), behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
    });
  });

  tracks.forEach(track => {
    let down = false, moved = false, startX = 0, startScroll = 0;

    track.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch') return;   // toque já rola nativamente
      down = true; moved = false;
      startX = e.clientX;
      startScroll = track.scrollLeft;
    });

    track.addEventListener('pointermove', (e) => {
      if (!down) return;
      const delta = e.clientX - startX;
      if (!moved && Math.abs(delta) > 5) {
        moved = true;
        track.classList.add('is-dragging');
        track.setPointerCapture(e.pointerId);
      }
      if (moved) track.scrollLeft = startScroll - delta;
    });

    function release() {
      down = false;
      if (moved) setTimeout(() => track.classList.remove('is-dragging'), 30);
      moved = false;
    }
    track.addEventListener('pointerup', release);
    track.addEventListener('pointercancel', release);
    track.addEventListener('mouseleave', release);

    track.addEventListener('scroll', () => updateRail(track), { passive: true });
    updateRail(track);
    window.addEventListener('resize', () => updateRail(track));
  });
})();


/* --------------------------------------------------- Favoritar imóvel ---- */
$$('.fav-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const on = btn.getAttribute('aria-pressed') === 'true';
    btn.setAttribute('aria-pressed', String(!on));
  });
});


/* ------------------------------------------------------ Busca / chips ---- */
(() => {
  const form = $('#searchForm');
  if (!form) return;

  $$('.chip', form).forEach(chip => {
    chip.addEventListener('click', () => chip.classList.toggle('is-active'));
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    // Sem backend ainda: leva o usuário para a vitrine de empreendimentos.
    const alvo = document.getElementById('empreendimentos');
    if (alvo) alvo.scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
  });
})();


/* ------------------------------------------ Formulário multi-etapa ------- */
(() => {
  const form = $('#contactForm');
  if (!form) return;

  const panels = $$('.contact-panel', form);
  const steps = $$('.step', form);
  const fill = $('#contactProgressFill');
  const success = $('#contactSuccess');
  let current = 0;

  /* Máscara de telefone brasileiro: (31) 90000-0000 */
  const phone = $('#c-telefone');
  if (phone) {
    phone.addEventListener('input', () => {
      const digits = phone.value.replace(/\D/g, '').slice(0, 11);
      let out = digits;
      if (digits.length > 2) out = `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
      if (digits.length > 7) {
        const cut = digits.length > 10 ? 7 : 6;
        out = `(${digits.slice(0, 2)}) ${digits.slice(2, cut)}-${digits.slice(cut)}`;
      }
      phone.value = out;
    });
  }

  const RULES = {
    'c-nome':     v => v.trim().length >= 3 || 'Digite seu nome completo.',
    'c-telefone': v => v.replace(/\D/g, '').length >= 10 || 'Telefone incompleto — inclua o DDD.',
    'c-email':    v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'E-mail inválido.',
  };

  function validateField(input) {
    const rule = RULES[input.id];
    if (!rule) return true;

    const result = rule(input.value);
    const field = input.closest('.field');
    const msg = field ? field.querySelector('.field-error') : null;

    if (result === true) {
      if (field) field.classList.remove('has-error');
      if (msg) msg.textContent = '';
      return true;
    }
    if (field) {
      field.classList.remove('has-error');
      void field.offsetWidth;              // reinicia o shake
      field.classList.add('has-error');
    }
    if (msg) msg.textContent = result;
    return false;
  }

  Object.keys(RULES).forEach(id => {
    const input = document.getElementById(id);
    if (!input) return;
    input.addEventListener('blur', () => { if (input.value) validateField(input); });
    input.addEventListener('input', () => {
      const field = input.closest('.field');
      if (field && field.classList.contains('has-error')) validateField(input);
    });
  });

  function show(index) {
    panels[current].classList.remove('is-active');
    current = index;
    panels[current].classList.add('is-active');

    steps.forEach((step, i) => {
      step.classList.toggle('is-active', i === current);
      step.classList.toggle('is-done', i < current);
    });
    if (fill) fill.style.transform = `scaleX(${(current + 1) / panels.length})`;

    const firstInput = panels[current].querySelector('input, select, textarea');
    if (firstInput) firstInput.focus({ preventScroll: true });
  }

  $$('[data-next]', form).forEach(btn => {
    btn.addEventListener('click', () => {
      const inputs = $$('input, select', panels[current]);
      const ok = inputs.every(input => validateField(input));
      if (ok && current < panels.length - 1) show(current + 1);
    });
  });

  $$('[data-prev]', form).forEach(btn => {
    btn.addEventListener('click', () => { if (current > 0) show(current - 1); });
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Valida os campos da última etapa antes do envio
    const currentInputs = $$('input, select, textarea', panels[current]);
    const ok = currentInputs.every(input => validateField(input));
    if (!ok) return;

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn ? submitBtn.textContent : 'Enviar';

    try {
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Enviando...';
      }

      const formData = {
        nome: $('#c-nome')?.value || '',
        telefone: $('#c-telefone')?.value || '',
        email: $('#c-email')?.value || '',
        atendimento: $('#c-atendimento')?.value || '',
        horario: $('#c-horario')?.value || '',
        mensagem: $('#c-mensagem')?.value || ''
      };

      if (window.SupabaseService && typeof window.SupabaseService.submitContactForm === 'function') {
        await window.SupabaseService.submitContactForm(formData);
      }

      // Esconde painéis e exibe tela de sucesso
      $$('.contact-panel, .contact-steps, .contact-progress', form)
        .forEach(el => { el.style.display = 'none'; });
      if (success) success.classList.add('is-visible');
    } catch (err) {
      console.error('Erro ao enviar formulário do site para o CRM:', err);
      alert('Ocorreu um problema ao enviar seus dados. Por favor, tente novamente ou entre em contato diretamente pelo WhatsApp.');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      }
    }
  });
})();


/* ------------------------- Corretores: magnetização estilo dock (macOS) --- */
(() => {
  const grid = $('.brokers-grid');
  const cards = $$('.brokers-grid .broker-item');
  if (!grid || !cards.length || !CAN_HOVER || REDUCED_MOTION) return;

  const EFFECT_RADIUS = 190;
  const MAX_SCALE = 1.12;
  const MIN_SCALE = 1;
  const LIFT = 10;

  let pointer = null;
  let scales = cards.map(() => MIN_SCALE);
  let raf = null;

  function targetScales() {
    if (!pointer) return cards.map(() => MIN_SCALE);
    const gridBox = grid.getBoundingClientRect();

    return cards.map(card => {
      const box = card.getBoundingClientRect();
      const cx = box.left - gridBox.left + box.width / 2;
      const cy = box.top - gridBox.top + box.height / 2;
      const distance = Math.hypot(pointer.x - cx, pointer.y - cy);
      if (distance >= EFFECT_RADIUS) return MIN_SCALE;

      const theta = (distance / EFFECT_RADIUS) * Math.PI;
      const falloff = (1 + Math.cos(theta)) / 2;
      return MIN_SCALE + falloff * (MAX_SCALE - MIN_SCALE);
    });
  }

  function tick() {
    const targets = targetScales();
    const lerp = pointer ? 0.22 : 0.16;
    let moving = false;

    scales = scales.map((scale, i) => {
      const next = scale + (targets[i] - scale) * lerp;
      if (Math.abs(targets[i] - next) > 0.001) moving = true;
      return next;
    });

    scales.forEach((scale, i) => {
      cards[i].style.transform = `translateY(${-(scale - 1) * LIFT}px) scale(${scale})`;
      cards[i].style.zIndex = Math.round(scale * 10);
    });

    raf = (moving || pointer) ? requestAnimationFrame(tick) : null;
  }

  function ensureAnimating() { if (!raf) raf = requestAnimationFrame(tick); }

  grid.addEventListener('mousemove', (e) => {
    const gridBox = grid.getBoundingClientRect();
    pointer = { x: e.clientX - gridBox.left, y: e.clientY - gridBox.top };
    ensureAnimating();
  });
  grid.addEventListener('mouseleave', () => { pointer = null; ensureAnimating(); });
})();


/* ------------------------------------------- Depoimentos: modal ---------- */
(() => {
  const modal = $('#testimonialModal');
  if (!modal) return;

  const modalStars = $('#modalStars');
  const modalText = $('#modalText');
  const modalAvatar = $('#modalAvatar');
  const modalName = $('#modalName');
  const modalLocation = $('#modalLocation');
  let lastFocused = null;

  function open(card) {
    if (card.closest('.is-dragging')) return;   // não abrir logo após arrastar

    if (modalStars) modalStars.innerHTML = card.querySelector('.stars').innerHTML;
    if (modalText) modalText.textContent = card.querySelector('p').textContent;
    // Nem todo autor tem foto — alguns usam a inicial colorida como o Google.
    const avatar = card.querySelector('.testimonial-author img');
    if (modalAvatar) {
      if (avatar) {
        modalAvatar.src = avatar.src;
        modalAvatar.hidden = false;
      } else {
        modalAvatar.hidden = true;
      }
    }
    if (modalName) modalName.textContent = card.querySelector('.testimonial-author strong').textContent;
    if (modalLocation) modalLocation.textContent = card.querySelector('.testimonial-author span').textContent;

    lastFocused = card;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    modal.querySelector('.testimonial-modal-close').focus();
  }

  function close() {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    if (lastFocused) lastFocused.focus();
  }

  $$('.testimonial-card').forEach(card => {
    card.addEventListener('click', () => open(card));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(card); }
    });
  });

  $$('[data-modal-close]', modal).forEach(el => el.addEventListener('click', close));

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) close();
  });
})();


/* ------------------------------ Diferenciais: borda que se desenha ------- */
/* O <rect> é medido em PIXELS REAIS do card. viewBox normalizado distorce os
   cantos arredondados e faz o traço "vazar" para fora (bug já corrigido antes). */
(() => {
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function build() {
    $$('.highlight-box:not(.diff-card)').forEach(box => {
      const existing = box.querySelector('.highlight-ring');
      if (existing) existing.remove();

      const w = box.offsetWidth;
      const h = box.offsetHeight;
      if (!w || !h) return;

      const radius = parseFloat(getComputedStyle(box).borderRadius) || 14;
      const gap = 4;   // a linha corre AO REDOR do card, 4px afastada

      const ring = document.createElementNS(SVG_NS, 'svg');
      ring.setAttribute('class', 'highlight-ring');
      ring.setAttribute('viewBox', `0 0 ${w + gap * 2} ${h + gap * 2}`);
      ring.setAttribute('aria-hidden', 'true');

      const rect = document.createElementNS(SVG_NS, 'rect');
      rect.setAttribute('x', '2');
      rect.setAttribute('y', '2');
      rect.setAttribute('width', Math.max(w + gap * 2 - 4, 0));
      rect.setAttribute('height', Math.max(h + gap * 2 - 4, 0));
      rect.setAttribute('rx', Math.max(radius + gap - 1, 0));
      // Sem isto o traço nasce com o dashoffset de fallback do CSS e "desenha
      // sozinho" ao carregar a página, porque a transição já está ativa.
      rect.style.transition = 'none';

      ring.appendChild(rect);
      box.prepend(ring);

      const length = rect.getTotalLength();   // pathLength="100" não funciona aqui
      rect.style.strokeDasharray = `${length} ${length}`;
      rect.style.setProperty('--ring-length', length);

      // Força o recálculo com a transição desligada e só então devolve o
      // controle ao CSS — assim o hover continua animando normalmente.
      void getComputedStyle(rect).strokeDashoffset;
      rect.style.transition = '';
    });
  }

  build();
  window.addEventListener('load', build);

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(build, 200);
  });
})();


/* --------------------------------------------- Spotlight de cursor ------- */
(() => {
  if (!CAN_HOVER || REDUCED_MOTION) return;

  $$('.spotlight').forEach(el => {
    el.addEventListener('pointermove', (e) => {
      const box = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - box.left}px`);
      el.style.setProperty('--my', `${e.clientY - box.top}px`);
    });
  });
})();


/* ------------------------------------------- Parceiros: faixa infinita --- */
(() => {
  const track = $('#partnersMarquee .marquee-track');
  if (!track || REDUCED_MOTION) return;
  // Duplica o conteúdo: a animação anda -50% e emenda sem costura.
  track.innerHTML += track.innerHTML;
})();


/* =========================================================================
   INTEGRAÇÃO SUPABASE CRM — Carregamento Dinâmico de Imóveis da Elos
   ========================================================================= */
(() => {
  let allEnterprises = [];
  let currentModalPhotos = [];
  let currentPhotoIndex = 0;
  let activePropertyId = null;

  // Seletores do Modal de Detalhes
  const modal = $('#propertyModal');
  const modalTitle = $('#pModalTitle');
  const modalLocation = $('#pModalLocation span');
  const modalTag = $('#pModalTag');
  const modalConstructor = $('#pModalConstructor');
  const modalExchangeBadge = $('#pModalExchangeBadge');
  const modalPrice = $('#pModalPrice');
  const modalBed = $('#pModalBed span');
  const modalBath = $('#pModalBath span');
  const modalArea = $('#pModalArea span');
  const modalParking = $('#pModalParking span');
  const modalExchangeDetails = $('#pModalExchangeDetails');
  const modalDesc = $('#pModalDesc');
  const modalWaBtn = $('#pModalWaBtn');
  const modalShareBtn = $('#pModalShareBtn');
  const modalMainImg = $('#pModalMainImg');
  const modalImgCount = $('#pModalImgCount');
  const modalThumbs = $('#pModalThumbs');
  const modalPrevBtn = $('#pModalPrevImg');
  const modalNextBtn = $('#pModalNextImg');

  window.openEnterpriseById = function(id) {
    if (!id || !allEnterprises.length) return;
    const found = allEnterprises.find(p => p.id === id || p.id.toLowerCase() === String(id).toLowerCase());
    if (found) openModal(found);
  };

  function openModal(item, updateUrl = true) {
    if (!modal) return;
    activePropertyId = item.id;
    currentModalPhotos = item.photos && item.photos.length > 0 ? item.photos : ['assets/img/brand/elos-imoveis-vertical-colorido.png'];
    currentPhotoIndex = 0;

    // Atualiza a URL no navegador para permitir compartilhamento direto da rota do imóvel
    if (updateUrl && window.history && window.history.pushState) {
      const newUrl = `${window.location.origin}${window.location.pathname}?imovel=${item.id}`;
      window.history.pushState({ imovelId: item.id }, '', newUrl);
    }

    // Pré-carrega todas as imagens do modal em memória para transição instantânea
    currentModalPhotos.forEach(src => {
      if (src && typeof src === 'string' && src.startsWith('http')) {
        const img = new Image();
        img.src = src;
      }
    });

    if (modalTitle) modalTitle.textContent = item.name;
    if (modalLocation) modalLocation.textContent = item.region || 'Belo Horizonte e Região - MG';
    
    if (modalTag) {
      modalTag.className = `tag ${item.statusTag.class}`;
      modalTag.innerHTML = `<i class="tag-dot"></i>${item.statusTag.text}`;
    }

    if (modalConstructor) {
      if (item.constructorName) {
        modalConstructor.querySelector('span').textContent = item.constructorName;
        modalConstructor.style.display = 'inline-flex';
      } else {
        modalConstructor.style.display = 'none';
      }
    }

    if (modalExchangeBadge) {
      modalExchangeBadge.style.display = item.acceptsExchange ? 'inline-block' : 'none';
    }

    if (modalPrice) modalPrice.textContent = item.priceFormatted;

    const bedText = item.bedrooms > 0 ? `${item.bedrooms} quarto${item.bedrooms > 1 ? 's' : ''}` : '2 a 3 quartos';
    const bathText = item.bathrooms > 0 ? `${item.bathrooms} banho${item.bathrooms > 1 ? 's' : ''}` : '1 a 2 banhos';
    const areaText = item.areaUseful ? `${item.areaUseful} m²` : 'Sob consulta';
    const parkText = item.parkingSpots > 0 ? `${item.parkingSpots} vaga${item.parkingSpots > 1 ? 's' : ''}` : 'Sob consulta';

    if (modalBed) modalBed.textContent = bedText;
    if (modalBath) modalBath.textContent = bathText;
    if (modalArea) modalArea.textContent = areaText;
    if (modalParking) modalParking.textContent = parkText;

    if (modalExchangeDetails) {
      if (item.acceptsExchange && item.exchangeDetails) {
        modalExchangeDetails.querySelector('span').textContent = item.exchangeDetails;
        modalExchangeDetails.style.display = 'block';
      } else {
        modalExchangeDetails.style.display = 'none';
      }
    }

    if (modalDesc) {
      modalDesc.textContent = item.description || 'Entre em contato com nossos corretores para saber mais detalhes sobre este empreendimento exclusivo da Elos Imobiliária.';
    }

    if (modalWaBtn) {
      const shareUrl = `${window.location.origin}${window.location.pathname}?imovel=${item.id}`;
      const msg = `Olá! Vi o imóvel "${item.name}" no site da Elos Imobiliária (${shareUrl}), tenho interesse e gostaria de receber mais informações.`;
      modalWaBtn.href = `https://wa.me/5531992497076?text=${encodeURIComponent(msg)}`;
    }

    renderRelatedEnterprises(item.id);

    updateGallery();

    modal.hidden = false;
    modal.scrollTop = 0;
    requestAnimationFrame(() => modal.classList.add('is-open'));
    document.body.classList.add('modal-open');
  }

  function renderRelatedEnterprises(currentId) {
    const modalRelatedGrid = $('#pModalRelatedGrid');
    if (!modalRelatedGrid) return;
    modalRelatedGrid.innerHTML = '';
    
    const relatedList = allEnterprises
      .filter(p => p.id !== currentId)
      .slice(0, 3);

    const section = $('#pModalRelatedSection');
    if (relatedList.length === 0) {
      if (section) section.style.display = 'none';
      return;
    } else {
      if (section) section.style.display = 'block';
    }

    relatedList.forEach(relItem => {
      const card = document.createElement('article');
      card.className = 'property-card';
      const cover = (relItem.photos && relItem.photos[0]) || 'assets/img/brand/elos-imoveis-vertical-colorido.png';

      card.innerHTML = `
        <div class="property-card-media">
          <span class="tag ${relItem.statusTag.class}"><i class="tag-dot"></i>${relItem.statusTag.text}</span>
          <img src="${cover}" alt="${relItem.name}" loading="lazy">
          <div class="media-scrim"></div>
        </div>
        <div class="property-card-body">
          <h3>${relItem.name}</h3>
          <p class="property-location">
            <svg class="icon icon-xs" aria-hidden="true"><use href="#i-pin"/></svg> <span>${relItem.region || 'Belo Horizonte - MG'}</span>
          </p>
          <div class="property-price-label">Valor a partir de</div>
          <div class="property-price">${relItem.priceFormatted}</div>
        </div>
      `;

      card.addEventListener('click', () => {
        openModal(relItem, true);
        if (modal) modal.scrollTop = 0;
      });

      modalRelatedGrid.appendChild(card);
    });
  }

  function closeModal(updateUrl = true) {
    if (!modal) return;
    modal.classList.remove('is-open');
    document.body.classList.remove('modal-open');
    activePropertyId = null;

    // Limpa a URL removendo o parâmetro do imóvel quando fecha o modal
    if (updateUrl && window.history && window.history.pushState) {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.has('imovel') || urlParams.has('id')) {
        const cleanUrl = `${window.location.origin}${window.location.pathname}`;
        window.history.pushState({}, '', cleanUrl);
      }
    }

    setTimeout(() => { modal.hidden = true; }, 300);
  }

  function updateGallery() {
    if (!modalMainImg || currentModalPhotos.length === 0) return;

    const targetUrl = currentModalPhotos[currentPhotoIndex];
    modalMainImg.src = targetUrl;
    modalMainImg.style.opacity = '1';

    if (modalImgCount) {
      modalImgCount.textContent = `${currentPhotoIndex + 1} / ${currentModalPhotos.length}`;
    }

    if (modalPrevBtn && modalNextBtn) {
      modalPrevBtn.style.display = currentModalPhotos.length > 1 ? 'flex' : 'none';
      modalNextBtn.style.display = currentModalPhotos.length > 1 ? 'flex' : 'none';
    }

    if (modalThumbs) {
      modalThumbs.innerHTML = '';
      if (currentModalPhotos.length > 1) {
        modalThumbs.style.display = 'flex';
        currentModalPhotos.forEach((url, idx) => {
          const thumb = document.createElement('div');
          thumb.className = `ppage-thumb ${idx === currentPhotoIndex ? 'is-active' : ''}`;
          thumb.innerHTML = `<img src="${url}" alt="Miniatura ${idx + 1}" loading="eager" decoding="async">`;
          thumb.addEventListener('click', () => {
            currentPhotoIndex = idx;
            updateGallery();
          });
          modalThumbs.appendChild(thumb);
        });
      } else {
        modalThumbs.style.display = 'none';
      }
    }
  }

  // Touch Swipe para trocar fotos deslizando no celular
  const mainImgWrap = $('.ppage-main-img-wrap');
  if (mainImgWrap) {
    let touchStartX = 0;
    let touchEndX = 0;

    mainImgWrap.addEventListener('touchstart', (e) => {
      if (e.touches && e.touches.length > 0) {
        touchStartX = e.touches[0].clientX;
      }
    }, { passive: true });

    mainImgWrap.addEventListener('touchend', (e) => {
      if (e.changedTouches && e.changedTouches.length > 0) {
        touchEndX = e.changedTouches[0].clientX;
        const diffX = touchEndX - touchStartX;
        if (Math.abs(diffX) > 35 && currentModalPhotos.length > 1) {
          if (diffX < 0) {
            currentPhotoIndex = (currentPhotoIndex + 1) % currentModalPhotos.length;
          } else {
            currentPhotoIndex = (currentPhotoIndex - 1 + currentModalPhotos.length) % currentModalPhotos.length;
          }
          updateGallery();
        }
      }
    }, { passive: true });
  }

  if (modalShareBtn) {
    modalShareBtn.addEventListener('click', () => {
      if (!activePropertyId) return;
      const shareUrl = `${window.location.origin}${window.location.pathname}?imovel=${activePropertyId}`;
      const btnSpan = modalShareBtn.querySelector('span');

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareUrl).then(() => {
          if (btnSpan) {
            const originalText = btnSpan.textContent;
            btnSpan.textContent = 'Link Copiado com Sucesso! 📋';
            setTimeout(() => { btnSpan.textContent = originalText; }, 2500);
          }
        }).catch(() => {
          prompt('Copie o link do imóvel para enviar ao cliente:', shareUrl);
        });
      } else {
        prompt('Copie o link do imóvel para enviar ao cliente:', shareUrl);
      }
    });
  }

  if (modalPrevBtn) {
    modalPrevBtn.addEventListener('click', () => {
      currentPhotoIndex = (currentPhotoIndex - 1 + currentModalPhotos.length) % currentModalPhotos.length;
      updateGallery();
    });
  }

  if (modalNextBtn) {
    modalNextBtn.addEventListener('click', () => {
      currentPhotoIndex = (currentPhotoIndex + 1) % currentModalPhotos.length;
      updateGallery();
    });
  }

  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-pmodal-close]')) {
      closeModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (modal && !modal.hidden && modal.classList.contains('is-open')) {
      if (e.key === 'Escape') {
        closeModal();
      } else if (e.key === 'ArrowLeft' && currentModalPhotos.length > 1) {
        currentPhotoIndex = (currentPhotoIndex - 1 + currentModalPhotos.length) % currentModalPhotos.length;
        updateGallery();
      } else if (e.key === 'ArrowRight' && currentModalPhotos.length > 1) {
        currentPhotoIndex = (currentPhotoIndex + 1) % currentModalPhotos.length;
        updateGallery();
      }
    }
  });

  /**
   * Verifica se há um ID de imóvel na URL e abre o modal diretamente (Deep Linking)
   */
  function checkUrlDeepLink() {
    if (!allEnterprises || allEnterprises.length === 0) return;
    const urlParams = new URLSearchParams(window.location.search);
    const sharedId = urlParams.get('imovel') || urlParams.get('id') || (window.location.hash ? window.location.hash.replace('#imovel-', '') : null);

    if (sharedId) {
      const foundItem = allEnterprises.find(p => p.id === sharedId || p.id.toLowerCase() === sharedId.toLowerCase());
      if (foundItem) {
        setTimeout(() => {
          openModal(foundItem, false);
          const sectionEmp = $('#empreendimentos');
          if (sectionEmp) {
            sectionEmp.scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
          }
        }, 200);
      }
    }
  }

  // Listener para navegação via botões voltar/avançar do navegador
  window.addEventListener('popstate', () => {
    const urlParams = new URLSearchParams(window.location.search);
    const currentId = urlParams.get('imovel') || urlParams.get('id');
    if (currentId && allEnterprises.length > 0) {
      const foundItem = allEnterprises.find(p => p.id === currentId);
      if (foundItem) {
        openModal(foundItem, false);
      }
    } else {
      if (modal && !modal.hidden && modal.classList.contains('is-open')) {
        closeModal(false);
      }
    }
  });

  /**
   * Renderiza os cards de imóveis dinâmicos na vitrine
   */
  function renderProperties(list) {
    const track = $('#empCards');
    if (!track) return;

    if (!list || list.length === 0) {
      track.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 48px 24px; background: var(--white); border-radius: var(--r-lg); border: 1px dashed var(--gray-300);">
          <p style="font-size: 1.1rem; font-weight: 600; color: var(--navy-900); margin-bottom: 12px;">Nenhum imóvel encontrado para os filtros aplicados.</p>
          <button type="button" class="btn btn-outline" id="btnResetSearch">Ver todos os imóveis</button>
        </div>
      `;
      const btnReset = $('#btnResetSearch');
      if (btnReset) {
        btnReset.addEventListener('click', () => {
          renderProperties(allEnterprises);
          const form = $('#searchForm');
          if (form) form.reset();
          $$('.chip.is-active').forEach(c => c.classList.remove('is-active'));
        });
      }
      return;
    }

    // Conta índice dentro de cada aba para dar prioridade máxima APENAS aos primeiros cards visíveis!
    // Isso evita que 75+ fotos fora da tela disputem banda com os 4 cards da primeira dobra.
    const tabCounters = { construcao: 0, lancamento: 0, prontos: 0 };

    track.innerHTML = list.map(item => {
      const tabIdx = tabCounters[item.statusTab] || 0;
      tabCounters[item.statusTab] = tabIdx + 1;
      const isVisibleFold = tabIdx < 6;
      const isTopPriority = item.statusTab === 'construcao' && tabIdx < 4;

      const bedText = item.bedrooms > 0 ? `${item.bedrooms} quarto${item.bedrooms > 1 ? 's' : ''}` : '2 a 3 quartos';
      const bathText = item.bathrooms > 0 ? `${item.bathrooms} banho${item.bathrooms > 1 ? 's' : ''}` : '1 a 2 banhos';
      const areaText = item.areaUseful ? `${item.areaUseful} m²` : 'Sob consulta';
      const parkText = item.parkingSpots > 0 ? `${item.parkingSpots} vaga${item.parkingSpots > 1 ? 's' : ''}` : 'Sob consulta';

      return `
        <article class="property-card" data-id="${item.id}" data-tab="${item.statusTab}">
          <div class="property-card-media">
            <span class="tag ${item.statusTag.class}"><i class="tag-dot"></i>${item.statusTag.text}</span>
            <button type="button" class="fav-btn" aria-label="Salvar ${item.name} nos favoritos" aria-pressed="false">
              <svg class="icon icon-sm" aria-hidden="true"><use href="#i-heart"/></svg>
            </button>
            <img src="${item.mainPhoto}" alt="${item.name}" loading="${isVisibleFold ? 'eager' : 'lazy'}" fetchpriority="${isTopPriority ? 'high' : 'auto'}" decoding="async">
            <span class="media-scrim" aria-hidden="true"></span>
          </div>
          <div class="property-card-body">
            <h3>${item.name}</h3>
            <p class="property-location"><svg class="icon icon-xs" aria-hidden="true"><use href="#i-pin"/></svg> ${item.region}</p>
            <ul class="property-specs">
              <li><svg class="icon icon-xs" aria-hidden="true"><use href="#i-bed"/></svg> ${bedText}</li>
              <li><svg class="icon icon-xs" aria-hidden="true"><use href="#i-bath"/></svg> ${bathText}</li>
              <li><svg class="icon icon-xs" aria-hidden="true"><use href="#i-expand"/></svg> ${areaText}</li>
              <li><svg class="icon icon-xs" aria-hidden="true"><use href="#i-car"/></svg> ${parkText}</li>
            </ul>
            <p class="property-price-label">Valor a partir de</p>
            <p class="property-price">${item.priceFormatted}</p>
            <span class="badge-outline">${item.acceptsExchange ? 'Aceita permuta' : 'Financiamento facilitado'}</span>
            <button type="button" class="btn btn-outline btn-block btn-open-details" data-id="${item.id}">
              Saiba mais <svg class="icon icon-xs btn-arrow" aria-hidden="true"><use href="#i-arrow-right"/></svg>
            </button>
          </div>
        </article>
      `;
    }).join('');

    // Eventos de clique no card inteiro (imagem, título, corpo ou botão "Saiba mais")
    $$('.property-card', track).forEach(card => {
      const preloadTargetPhotos = () => {
        const id = card.dataset.id;
        const item = allEnterprises.find(p => p.id === id);
        if (item && item.photos) {
          item.photos.forEach(src => {
            if (src && typeof src === 'string' && src.startsWith('http')) {
              const img = new Image();
              img.src = src;
              if (img.decode) img.decode().catch(() => {});
            }
          });
        }
      };

      card.addEventListener('mouseenter', preloadTargetPhotos, { once: true });
      card.addEventListener('touchstart', preloadTargetPhotos, { once: true, passive: true });

      card.addEventListener('click', (e) => {
        // Se o clique for no botão de favoritar, ignora a abertura do modal
        if (e.target.closest('.fav-btn')) return;

        const id = card.dataset.id;
        const item = allEnterprises.find(p => p.id === id);
        if (item) openModal(item);
      });
    });

    // Eventos dos botões de favoritar
    $$('.fav-btn', track).forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const on = btn.getAttribute('aria-pressed') === 'true';
        btn.setAttribute('aria-pressed', String(!on));
      });
    });

    // Re-aplica a filtragem da aba ativa nos novos cards
    const activeTabBtn = $('#empTabs .tab-btn.is-active');
    if (activeTabBtn && typeof window.activateEnterpriseTab === 'function') {
      window.activateEnterpriseTab(activeTabBtn.dataset.tab);
    }
  }

  /**
   * Atualiza os slides do Hero Híbrido (fundo fotográfico + Card Vitrine sincronizado)
   * preservando o H1 estratégico e o formulário conectado ao CRM.
   */
  function updateHeroSlides(list, heroCustom = []) {
    const heroSlides = $('#heroSlides');
    if (!heroSlides) return;

    if (heroCustom && heroCustom.length > 0) {
      const mappedItems = heroCustom.map((item) => {
        const bgImg = item.bg_image_url || 'assets/img/brand/elos-imoveis-vertical-colorido.png';
        const cardTop = item.card_image_top || bgImg;
        const cardBottom = item.card_image_bottom || cardTop;
        const badgeRaw = (item.badge_text || 'Em construção').replace(/^[•\s]+/, '');
        const badgeLower = badgeRaw.toLowerCase();
        const tagClass = badgeLower.includes('pronto')
          ? 'tag-ready'
          : badgeLower.includes('lança') || badgeLower.includes('lanca')
            ? 'tag-launch'
            : 'tag-construction';

        const matchingProp = item.enterprise_id ? list.find(p => p.id === item.enterprise_id) : null;
        const propId = matchingProp ? matchingProp.id : '';

        return {
          bg: bgImg,
          id: propId,
          tagClass,
          tagText: badgeRaw,
          title: item.title || 'Empreendimento Elos',
          location: item.location || 'Belo Horizonte e Região - MG',
          priceLabel: item.price_prefix || 'Valor a partir de',
          price: item.price_value ? window.SupabaseService.formatCurrency(item.price_value) : 'Sob consulta',
          thumb1: cardTop,
          thumb2: cardBottom,
          url: item.button_view_url || '#empreendimentos'
        };
      });

      window.heroFeaturedItems = mappedItems;
      heroSlides.innerHTML = mappedItems.map((m, idx) => `
        <article class="hero-slide ${idx === 0 ? 'is-active' : ''}" aria-hidden="${idx === 0 ? 'false' : 'true'}">
          <div class="hero-slide-bg" style="background-image:url('${m.bg}')"></div>
          <div class="hero-overlay"></div>
          <div class="hero-glow" aria-hidden="true"></div>
        </article>
      `).join('');

      if (typeof window.initHeroSlider === 'function') {
        window.initHeroSlider();
      }
      return;
    }

    const featured = [];
    const seenIds = new Set();

    for (const item of list) {
      const nameUpper = (item.name || '').toUpperCase();
      // Ignora o loteamento Águas Residence nos destaques do topo
      if (nameUpper.includes('AGUAS RESIDENCE') || nameUpper.includes('LOTEAMENTO')) continue;

      if (item.photos && item.photos.length > 0 && !seenIds.has(item.id)) {
        featured.push(item);
        seenIds.add(item.id);
        if (featured.length >= 3) break;
      }
    }

    if (featured.length === 0) return;

    const mappedFeatured = featured.map((item) => {
      const bgPhoto = item.photos[0] || item.mainPhoto;
      const thumb1 = item.mainPhoto || item.photos[0];
      const thumb2 = item.photos[1] || item.photos[0] || item.mainPhoto;

      return {
        bg: bgPhoto,
        id: item.id,
        tagClass: item.statusTag.class,
        tagText: item.statusTag.text,
        title: item.name,
        location: item.region || 'Belo Horizonte e Região - MG',
        priceLabel: 'Valor a partir de',
        price: item.priceFormatted,
        thumb1,
        thumb2,
        url: '#empreendimentos'
      };
    });

    window.heroFeaturedItems = mappedFeatured;
    heroSlides.innerHTML = mappedFeatured.map((m, idx) => `
      <article class="hero-slide ${idx === 0 ? 'is-active' : ''}" aria-hidden="${idx === 0 ? 'false' : 'true'}">
        <div class="hero-slide-bg" style="background-image:url('${m.bg}')"></div>
        <div class="hero-overlay"></div>
        <div class="hero-glow" aria-hidden="true"></div>
      </article>
    `).join('');

    if (typeof window.initHeroSlider === 'function') {
      window.initHeroSlider();
    }
  }

  /**
   * Conecta os campos de busca aos imóveis do Supabase (Desktop & Mobile Modal)
   */
  function bindSearchFilters() {
    const desktopForm = $('#searchForm');
    const mobileForm = $('#mobileSearchForm');
    const searchModal = $('#searchModal');
    const openBtn = $('#btnOpenSearchModal');
    const closeBtn = $('#searchModalClose');
    const backdrop = $('#searchModalBackdrop');

    function openSearchModal() {
      if (!searchModal) return;
      searchModal.classList.add('is-open');
      searchModal.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    }

    function closeSearchModal() {
      if (!searchModal) return;
      searchModal.classList.remove('is-open');
      searchModal.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
    }

    if (openBtn) openBtn.addEventListener('click', openSearchModal);
    if (closeBtn) closeBtn.addEventListener('click', closeSearchModal);
    if (backdrop) backdrop.addEventListener('click', closeSearchModal);

    // Toggle de chips no form do modal mobile
    if (mobileForm) {
      $$('.chip', mobileForm).forEach(chip => {
        chip.addEventListener('click', () => {
          chip.classList.toggle('is-active');
        });
      });
    }

    function applyFilter(targetForm) {
      if (!targetForm) return;

      const isMobile = targetForm.id === 'mobileSearchForm';
      const prefix = isMobile ? 'mf-' : 'f-';

      const statusVal = $(`#${prefix}finalidade`) ? $(`#${prefix}finalidade`).value : 'todos';
      const tipo = $(`#${prefix}tipo`) ? $(`#${prefix}tipo`).value : 'Todos os tipos';
      const cidade = $(`#${prefix}cidade`) ? $(`#${prefix}cidade`).value : 'Todas as regiões';
      const bairro = $(`#${prefix}bairro`) ? $(`#${prefix}bairro`).value.toLowerCase().trim() : '';
      const quartosVal = $(`#${prefix}quartos`) ? $(`#${prefix}quartos`).value : 'Qualquer';
      const banheirosVal = $(`#${prefix}banheiros`) ? $(`#${prefix}banheiros`).value : 'Qualquer';
      const minVal = $(`#${prefix}min`) ? parseFloat($(`#${prefix}min`).value.replace(/\D/g, '')) : 0;
      const maxVal = $(`#${prefix}max`) ? parseFloat($(`#${prefix}max`).value.replace(/\D/g, '')) : 0;

      const activeChips = $$('.chip.is-active', targetForm).map(c => c.dataset.chip);

      // Ao aplicar filtro, muda para a aba "todos" para não esconder resultados de outro status
      if (typeof window.activateEnterpriseTab === 'function' && statusVal === 'todos') {
        window.activateEnterpriseTab('todos');
      }

      const filtered = allEnterprises.filter(item => {
        if (statusVal !== 'todos' && item.statusTab !== statusVal) return false;
        if (tipo !== 'Todos os tipos' && item.propertyType.toLowerCase() !== tipo.toLowerCase()) return false;
        if (cidade !== 'Todas as regiões') {
          const region = (item.region || '').toLowerCase();
          if (!region.includes(cidade.toLowerCase())) return false;
        }
        if (bairro.length > 0) {
          const textSearch = `${item.name} ${item.region} ${item.description}`.toLowerCase();
          if (!textSearch.includes(bairro)) return false;
        }
        if (quartosVal !== 'Qualquer') {
          const minQuartos = parseInt(quartosVal, 10);
          if (item.bedrooms > 0 && item.bedrooms < minQuartos) return false;
        }
        if (banheirosVal !== 'Qualquer') {
          const minBanhos = parseInt(banheirosVal, 10);
          if (item.bathrooms > 0 && item.bathrooms < minBanhos) return false;
        }
        if (minVal > 0 && item.price > 0 && item.price < minVal) return false;
        if (maxVal > 0 && item.price > 0 && item.price > maxVal) return false;

        if (activeChips.length > 0) {
          for (const chip of activeChips) {
            if (chip === 'permuta' && !item.acceptsExchange) return false;
            if ((chip === 'construcao' || chip === 'lancamento' || chip === 'prontos') && item.statusTab !== chip) return false;
          }
        }

        return true;
      });

      renderProperties(filtered);

      if (isMobile) closeSearchModal();

      const sectionEmp = $('#empreendimentos');
      if (sectionEmp) {
        sectionEmp.scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
      }
    }

    if (desktopForm) {
      desktopForm.addEventListener('submit', (e) => {
        e.preventDefault();
        applyFilter(desktopForm);
      });
    }

    if (mobileForm) {
      mobileForm.addEventListener('submit', (e) => {
        e.preventDefault();
        applyFilter(mobileForm);
      });
    }

    // Atalhos rápidos de filtro por cidade (rodapé e seção Onde Atuamos)
    $$('[data-filter-city]').forEach(link => {
      link.addEventListener('click', (e) => {
        const city = link.dataset.filterCity;
        const selectCity = $('#f-cidade');
        if (city && selectCity && desktopForm) {
          e.preventDefault();
          desktopForm.reset();
          $$('.chip.is-active', desktopForm).forEach(c => c.classList.remove('is-active'));
          selectCity.value = city;
          applyFilter(desktopForm);
        }
      });
    });
  }

  /* Pré-carrega SÓ as capas dos primeiros imóveis.
     -------------------------------------------------------------------
     A versão anterior baixava todas as fotos de todos os imóveis de uma
     vez. Medido na home publicada: 61 imagens, 97 MB. O efeito era o
     oposto do pretendido — as 8 capas que o visitante realmente vê
     disputavam banda com dezenas de fotos de galerias que ele talvez
     nunca abrisse, e chegavam por último.

     As fotos restantes de cada imóvel são buscadas no hover/toque do
     card (ver `preloadTargetPhotos`) e ao abrir a tela de detalhe. */
  const CAPAS_PRE_CARREGADAS = 8;

  function aggressivePreloadImages(enterprises) {
    if (!enterprises || !Array.isArray(enterprises)) return;

    enterprises.slice(0, CAPAS_PRE_CARREGADAS).forEach((item, idx) => {
      const capa = item.mainPhoto || (item.photos && item.photos[0]);
      if (!capa || typeof capa !== 'string' || !capa.startsWith('http')) return;

      const img = new Image();
      img.decoding = 'async';
      if (idx < 3) img.fetchPriority = 'high';   // as que aparecem na 1ª tela
      img.src = capa;
    });
  }

  /**
   * Inicializa o carregamento dos imóveis
   */
  async function init() {
    if (window.SupabaseService && typeof window.SupabaseService.fetchSupabaseEnterprises === 'function') {
      let filtersBound = false;
      const cachedData = typeof window.SupabaseService.getCachedEnterprises === 'function'
        ? window.SupabaseService.getCachedEnterprises()
        : null;
      const cachedHero = typeof window.SupabaseService.getCachedHeroProperties === 'function'
        ? (window.SupabaseService.getCachedHeroProperties() || [])
        : [];

      // 1. Renderização instantânea (0ms) se já houver cache local!
      if (cachedData && cachedData.length > 0) {
        allEnterprises = cachedData;
        aggressivePreloadImages(allEnterprises);
        renderProperties(allEnterprises);
        updateHeroSlides(allEnterprises, cachedHero);
        bindSearchFilters();
        filtersBound = true;
        checkUrlDeepLink();
      }

      // 2. Busca fresca em paralelo (sem cascata de await!)
      const [data, heroCustom] = await Promise.all([
        window.SupabaseService.fetchSupabaseEnterprises(),
        typeof window.SupabaseService.fetchSupabaseHeroProperties === 'function'
          ? window.SupabaseService.fetchSupabaseHeroProperties()
          : Promise.resolve([])
      ]);

      if (data && data.length > 0) {
        const changed = !cachedData || JSON.stringify(cachedData) !== JSON.stringify(data);
        allEnterprises = data;

        if (changed) {
          aggressivePreloadImages(allEnterprises);
          renderProperties(allEnterprises);
          updateHeroSlides(allEnterprises, heroCustom);
        }
        if (!filtersBound) {
          bindSearchFilters();
          checkUrlDeepLink();
        }
      }
    }
  }

  // Inicia após o carregamento do DOM
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();



/* ------------------------------------------- Instagram: feed real -------- */
/* Se `assets/data/instagram.json` existir (gerado por
   execution/sync_instagram.py), troca as fotos de exemplo pelos posts reais.
   Sem o arquivo, não faz nada — o HTML já tem o fallback. */
(() => {
  const grid = document.getElementById('instagramGrid');
  if (!grid) return;

  const PERFIL = 'https://www.instagram.com/elosnegociosimobiliarios/';

  fetch('assets/data/instagram.json', { cache: 'no-cache' })
    .then(resposta => (resposta.ok ? resposta.json() : Promise.reject(resposta.status)))
    .then(feed => {
      const posts = (feed.posts || []).slice(0, 6);
      if (!posts.length) return;

      const perfil = feed.profileUrl || PERFIL;
      const fragmento = document.createDocumentFragment();

      posts.forEach(post => {
        // Montado com a API do DOM, não com innerHTML: a legenda vem do
        // Instagram e é conteúdo de terceiro.
        const link = document.createElement('a');
        link.className = 'insta-item';
        link.href = perfil;
        link.target = '_blank';
        link.rel = 'noopener';
        link.setAttribute(
          'aria-label',
          post.caption
            ? `Publicação no Instagram: ${post.caption}`
            : 'Ver o Instagram da Elos Imobiliária'
        );

        const img = document.createElement('img');
        img.src = post.image;
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';

        const overlay = document.createElement('span');
        overlay.className = 'insta-overlay';
        overlay.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-instagram"/></svg>';

        link.append(img, overlay);
        fragmento.appendChild(link);
      });

      grid.replaceChildren(fragmento);
    })
    .catch(() => {
      /* Ainda não há feed sincronizado — segue com as fotos do HTML. */
    });
})();


/* ------------------------------------------- Quem Somos: Animação Baralho --- */
(() => {
  const stack = document.getElementById('aboutCardStack');
  if (!stack) return;

  const cards = Array.from(stack.querySelectorAll('.about-card'));
  if (cards.length < 2) return;

  let activeIndex = 0;
  let isAnimating = false;
  let timer = null;

  function shuffle() {
    if (isAnimating) return;
    isAnimating = true;

    const topCard = cards[activeIndex];
    const nextIndex = (activeIndex + 1) % cards.length;
    const nextCard = cards[nextIndex];

    topCard.classList.add('is-shuffling');

    setTimeout(() => {
      topCard.classList.remove('is-top', 'is-shuffling');
      topCard.classList.add('is-back');

      nextCard.classList.remove('is-back');
      nextCard.classList.add('is-top');

      activeIndex = nextIndex;
      isAnimating = false;
    }, 700);
  }

  stack.addEventListener('click', () => {
    shuffle();
    restartTimer();
  });

  function startTimer() {
    if (REDUCED_MOTION) return;
    timer = setInterval(shuffle, 4500);
  }

  function restartTimer() {
    if (timer) clearInterval(timer);
    startTimer();
  }

  startTimer();

  stack.addEventListener('mouseenter', () => { if (timer) clearInterval(timer); });
  stack.addEventListener('mouseleave', () => { restartTimer(); });
})();


/* ------------------- Histórias que Constroem a Elos: Scrollytelling 3D --- */
(() => {
  const section = document.getElementById('nossa-historia');
  if (!section) return;

  const wraps = Array.from(section.querySelectorAll('.story-card-wrap'));
  if (!wraps.length) return;

  const cards = wraps.map(w => w.querySelector('.story-card-3d'));
  const chapterBtns = Array.from(section.querySelectorAll('.story-chapter-btn'));
  const pillBtns = Array.from(section.querySelectorAll('.story-pill-btn'));
  const mobileScroller = section.querySelector('.stories-mobile-scroller');
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  let activeIdx = 0;
  let rafId = 0;
  let isNearViewport = true;

  function setActiveChapter(idx) {
    if (idx === activeIdx && wraps[idx].classList.contains('is-focused')) return;
    activeIdx = idx;

    wraps.forEach((w, i) => w.classList.toggle('is-focused', i === idx));

    chapterBtns.forEach((btn, i) => {
      const active = i === idx;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-current', active ? 'step' : 'false');
    });

    pillBtns.forEach((btn, i) => {
      const active = i === idx;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-current', active ? 'step' : 'false');
      if (active && mobileScroller) {
        const targetLeft = btn.offsetLeft - (mobileScroller.clientWidth / 2) + (btn.offsetWidth / 2);
        mobileScroller.scrollTo({
          left: Math.max(0, targetLeft),
          behavior: REDUCED_MOTION ? 'auto' : 'smooth'
        });
      }
    });
  }

  function renderFrame() {
    rafId = 0;
    const vh = window.innerHeight || 800;
    const isMobile = window.innerWidth <= 980;
    const focalY = isMobile ? vh * 0.46 : vh * 0.50;

    // Progresso global da seção para a barra dourada lateral
    const firstRect = wraps[0].getBoundingClientRect();
    const lastRect = wraps[wraps.length - 1].getBoundingClientRect();
    const totalSpan = Math.max(1, (lastRect.bottom - firstRect.top) - vh * 0.35);
    const travelled = focalY - firstRect.top;
    const progress = Math.min(1, Math.max(0.12, travelled / totalSpan));
    section.style.setProperty('--stories-progress', progress.toFixed(3));

    let bestIdx = activeIdx;
    let bestScore = Infinity;

    wraps.forEach((wrap, i) => {
      const card = cards[i];
      if (!card) return;
      const rect = wrap.getBoundingClientRect();

      let t = 0;
      if (rect.top > focalY) {
        t = Math.min(1, (rect.top - focalY) / (vh * 0.62));
      } else if (rect.bottom < focalY) {
        t = -Math.min(1, (focalY - rect.bottom) / (vh * 0.58));
      }

      const distScore = Math.abs(t) + (t === 0 ? Math.abs((rect.top + rect.height * 0.35) - focalY) / (vh * 4) : 0);
      if (distScore < bestScore) {
        bestScore = distScore;
        bestIdx = i;
      }

      if (REDUCED_MOTION) {
        card.style.transform = '';
        card.style.opacity = '1';
        return;
      }

      const sign = t < 0 ? -1 : 1;
      const eased = sign * Math.pow(Math.abs(t), 1.32);
      const absE = Math.abs(eased);

      const tiltX = (!isMobile && card._tiltX) ? card._tiltX : 0;
      const tiltY = (!isMobile && card._tiltY) ? card._tiltY : 0;

      const rotX = (eased * (isMobile ? 5.2 : 8.4)) + tiltX;
      const rotY = (isMobile ? 0 : eased * -2.4) + tiltY;
      const transZ = -(absE * (isMobile ? 46 : 104));
      const transY = eased * (isMobile ? 14 : 26);
      const scale = 1 - absE * (isMobile ? 0.042 : 0.064);
      const opacity = 1 - absE * (isMobile ? 0.36 : 0.58);

      card.style.transform = `translate3d(0, ${transY.toFixed(1)}px, ${transZ.toFixed(1)}px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      card.style.opacity = opacity.toFixed(3);
    });

    setActiveChapter(bestIdx);
  }

  function requestTick() {
    if (!isNearViewport || rafId) return;
    rafId = window.requestAnimationFrame(renderFrame);
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        isNearViewport = entry.isIntersecting;
        if (isNearViewport) requestTick();
      });
    }, { rootMargin: '280px 0px 280px 0px' });
    io.observe(section);
  }

  window.addEventListener('scroll', requestTick, { passive: true });
  window.addEventListener('resize', requestTick, { passive: true });

  // Tilt 3D interativo com o cursor no Desktop
  if (canHover && !REDUCED_MOTION) {
    cards.forEach(card => {
      if (!card) return;
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / Math.max(1, r.width);
        const py = (e.clientY - r.top) / Math.max(1, r.height);
        card.style.setProperty('--glare-x', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--glare-y', `${(py * 100).toFixed(1)}%`);
        card._tiltX = (0.5 - py) * 4.2;
        card._tiltY = (px - 0.5) * 4.8;
        card.classList.add('is-tilting');
        requestTick();
      });
      card.addEventListener('mouseleave', () => {
        card._tiltX = 0;
        card._tiltY = 0;
        card.classList.remove('is-tilting');
        requestTick();
      });
    });
  }

  // Navegação direta pelos capítulos (Desktop, Mobile e botão "Próxima história")
  function scrollToStory(index) {
    const target = wraps[index];
    if (!target) return;
    setActiveChapter(index);
    target.scrollIntoView({
      behavior: REDUCED_MOTION ? 'auto' : 'smooth',
      block: 'start'
    });
  }

  chapterBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => scrollToStory(idx));
  });
  pillBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => scrollToStory(idx));
  });
  section.querySelectorAll('[data-story-goto]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.getAttribute('data-story-goto'), 10);
      if (!Number.isNaN(idx)) scrollToStory(idx);
    });
  });

  // Alternador tátil 3D para líderes com 2 fotos (Christian e Wesley)
  section.querySelectorAll('[data-dual-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const stage = btn.closest('.story-portrait-stage');
      if (!stage) return;
      const layers = Array.from(stage.querySelectorAll('.story-photo-layer'));
      if (layers.length < 2) return;

      const currentIdx = layers.findIndex(l => l.classList.contains('is-current'));
      const nextIdx = (currentIdx + 1) % layers.length;

      layers.forEach((l, i) => l.classList.toggle('is-current', i === nextIdx));

      const previewImg = btn.querySelector('.story-dual-thumb img');
      const otherIdx = (nextIdx + 1) % layers.length;
      const thumbs = [btn.getAttribute('data-thumb-0'), btn.getAttribute('data-thumb-1')];
      if (previewImg && thumbs[otherIdx]) {
        previewImg.src = thumbs[otherIdx];
      }

      const labelStrong = btn.querySelector('.story-float-text strong');
      const counter = btn.querySelector('.story-dual-indicator');
      if (labelStrong) {
        labelStrong.textContent = nextIdx === 0 ? 'Ver 2ª foto da trajetória' : 'Voltar para a 1ª foto';
      }
      if (counter) {
        counter.textContent = `${nextIdx + 1}/${layers.length}`;
      }
    });
  });

  // Inicializa pose inicial
  wraps[0].classList.add('is-focused');
  renderFrame();
})();


