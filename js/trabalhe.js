/* =========================================================================
   ELOS IMOBILIÁRIA — página Trabalhe Conosco
   Script próprio, separado do main.js: aquele carrega carrossel, hero e a
   integração com o Supabase, que não existem aqui.
   ========================================================================= */

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const $  = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

/* Número que recebe as candidaturas. Trocar aqui se mudar o RH. */
const WHATSAPP_RH = '5531992497076';


/* ---------------------------------------------------------------- Ano ---- */
const yearEl = $('#year');
if (yearEl) yearEl.textContent = new Date().getFullYear();


/* ------------------------------------------- Scroll: header e topo ------- */
(() => {
  const header = $('#siteHeader');
  const toTop = $('#toTop');
  let ticking = false;

  /* Igual à home: o header flutua sobre o topo escuro desta página, então
     medimos a altura dele (só no estado do topo) para a seção reservar
     espaço. Ver comentário em main.js. */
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
      header.classList.toggle('is-scrolled', y > 20);
    }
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


/* --------------------------------------------------- Menu mobile --------- */
(() => {
  const toggle = $('#mobileToggle');
  const nav = $('#mainNav');
  const scrim = $('#navScrim');
  const header = $('#siteHeader');
  if (!toggle || !nav) return;

  function setOpen(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    document.body.classList.toggle('modal-open', open);
    document.body.classList.toggle('nav-open', open);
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
  $$('.main-nav a').forEach(link => link.addEventListener('click', () => setOpen(false)));
})();


/* -------------------------------------------------- Reveal ao rolar ------ */
(() => {
  const targets = $$('[data-reveal]');
  if (!targets.length) return;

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


/* ------------------------------------------ Formulário de candidatura ---- */
(() => {
  const form = $('#applyForm');
  if (!form) return;

  const sucesso = $('#applySuccess');
  const fallback = $('#applyFallback');

  /* Máscara de telefone brasileiro: (31) 90000-0000 */
  const telefone = $('#a-telefone');
  if (telefone) {
    telefone.addEventListener('input', () => {
      const digitos = telefone.value.replace(/\D/g, '').slice(0, 11);
      let saida = digitos;
      if (digitos.length > 2) saida = `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
      if (digitos.length > 7) {
        const corte = digitos.length > 10 ? 7 : 6;
        saida = `(${digitos.slice(0, 2)}) ${digitos.slice(2, corte)}-${digitos.slice(corte)}`;
      }
      telefone.value = saida;
    });
  }

  const REGRAS = {
    'a-nome':     v => v.trim().split(/\s+/).length >= 2 || 'Digite seu nome e sobrenome.',
    'a-email':    v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'E-mail inválido.',
    'a-telefone': v => v.replace(/\D/g, '').length >= 10 || 'Telefone incompleto — inclua o DDD.',
    'a-idade':    v => {
      const n = parseInt(v, 10);
      if (!v.trim()) return 'Informe sua idade.';
      if (isNaN(n) || n < 16 || n > 90) return 'Idade deve estar entre 16 e 90.';
      return true;
    },
    'a-cidade':   v => v.trim().length >= 3 || 'Informe a cidade onde você mora.',
    'a-sobre':    v => v.trim().length >= 20 || 'Escreva pelo menos uma frase sobre você.',
  };

  function validarCampo(input) {
    const regra = REGRAS[input.id];
    if (!regra) return true;

    const resultado = regra(input.value);
    const campo = input.closest('.field');
    const msg = campo ? campo.querySelector('.field-error') : null;

    if (resultado === true) {
      if (campo) campo.classList.remove('has-error');
      if (msg) msg.textContent = '';
      return true;
    }
    if (campo) {
      campo.classList.remove('has-error');
      void campo.offsetWidth;              // reinicia o shake
      campo.classList.add('has-error');
    }
    if (msg) msg.textContent = resultado;
    return false;
  }

  Object.keys(REGRAS).forEach(id => {
    const input = document.getElementById(id);
    if (!input) return;
    input.addEventListener('blur', () => { if (input.value) validarCampo(input); });
    input.addEventListener('input', () => {
      const campo = input.closest('.field');
      if (campo && campo.classList.contains('has-error')) validarCampo(campo.querySelector('input, textarea'));
    });
  });

  function valor(id) {
    const el = document.getElementById(id);
    return el ? el.value.trim() : '';
  }

  function montarMensagem() {
    /* Sem backend ainda: a candidatura vai por WhatsApp já formatada.
       Quando houver tabela de candidatos no Supabase, trocar isto por um
       POST — ver directives/site_elos.md. */
    const linhas = [
      '*Nova candidatura — Trabalhe Conosco*',
      '',
      `*Nome:* ${valor('a-nome')}`,
      `*E-mail:* ${valor('a-email')}`,
      `*WhatsApp:* ${valor('a-telefone')}`,
      `*Idade:* ${valor('a-idade')}`,
      `*Cidade:* ${valor('a-cidade')}`,
      `*CRECI:* ${valor('a-creci')}`,
      `*Experiência:* ${valor('a-experiencia')}`,
      `*Disponibilidade:* ${valor('a-disponibilidade')}`,
      `*Veículo:* ${valor('a-veiculo')}`,
    ];

    const link = valor('a-link');
    if (link) linhas.push(`*Perfil:* ${link}`);

    linhas.push('', '*Sobre:*', valor('a-sobre'));
    return linhas.join('\n');
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const campos = Object.keys(REGRAS).map(id => document.getElementById(id)).filter(Boolean);
    let primeiroErro = null;

    campos.forEach(input => {
      if (!validarCampo(input) && !primeiroErro) primeiroErro = input;
    });

    if (primeiroErro) {
      primeiroErro.focus({ preventScroll: true });
      primeiroErro.scrollIntoView({ behavior: REDUCED_MOTION ? 'auto' : 'smooth', block: 'center' });
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    const originalBtnText = submitBtn ? submitBtn.textContent : 'Enviar candidatura';

    try {
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Enviando...';
      }

      // Envia os dados da candidatura para o CRM da Organização ELOS
      if (window.SupabaseService && typeof window.SupabaseService.submitContactForm === 'function') {
        const customAnswers = [
          { name: 'Idade', values: [valor('a-idade') || 'Não informado'] },
          { name: 'Cidade onde mora', values: [valor('a-cidade') || 'Não informado'] },
          { name: 'Possui CRECI?', values: [valor('a-creci') || 'Não informado'] },
          { name: 'Experiência com vendas', values: [valor('a-experiencia') || 'Não informado'] },
          { name: 'Disponibilidade', values: [valor('a-disponibilidade') || 'Não informado'] },
          { name: 'Tem veículo próprio?', values: [valor('a-veiculo') || 'Não informado'] },
          { name: 'LinkedIn / Instagram', values: [valor('a-link') || 'Não informado'] },
          { name: 'Sobre o candidato', values: [valor('a-sobre') || 'Não informado'] }
        ];

        await window.SupabaseService.submitContactForm({
          nome: valor('a-nome'),
          telefone: valor('a-telefone'),
          email: valor('a-email'),
          origin: 'Trabalhe Conosco',
          media: 'Formulário Trabalhe Conosco',
          customMetaAnswers: customAnswers
        });
      }
    } catch (err) {
      console.warn('Erro ao registrar candidatura no CRM ELOS:', err);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;
      }
    }

    const url = `https://wa.me/${WHATSAPP_RH}?text=${encodeURIComponent(montarMensagem())}`;
    if (fallback) fallback.href = url;

    // Bloqueador de pop-up pode barrar: por isso o link de resgate na tela.
    window.open(url, '_blank', 'noopener');

    form.querySelectorAll('.apply-fields, .btn, .apply-hint').forEach(el => { el.style.display = 'none'; });
    if (sucesso) sucesso.classList.add('is-visible');
  });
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

  wraps[0].classList.add('is-focused');
  renderFrame();
})();

