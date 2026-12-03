/* =========================================================================
   ELOS IMÓVEIS — Script das Páginas Estratégicas de Guias & SEO Local
   Controla header translúcido, menu mobile, reveal, voltar ao topo e o
   Simulador Lateral integrado diretamente ao CRM Prospecta da ELOS.
   ========================================================================= */

(() => {
  const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  // Ano no rodapé
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // Header translúcido -> vidro ao rolar
  const header = $('#siteHeader');
  const toTop = $('#toTop');

  function medirHeader() {
    if (!header || window.scrollY > 15) return;
    document.documentElement.style.setProperty('--header-h', `${Math.round(header.offsetHeight)}px`);
  }
  medirHeader();
  window.addEventListener('load', medirHeader);
  window.addEventListener('resize', medirHeader);

  let isScrolled = false;
  function onScroll() {
    const y = window.scrollY;
    if (header) {
      if (!isScrolled && y > 50) {
        isScrolled = true;
        header.classList.add('is-scrolled');
      } else if (isScrolled && y <= 15) {
        isScrolled = false;
        header.classList.remove('is-scrolled');
      }
    }
    if (toTop) toTop.classList.toggle('is-visible', y > 500);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
    });
  }

  // Menu mobile
  const toggle = $('#mobileToggle');
  const nav = $('#mainNav');
  const scrim = $('#navScrim');
  if (toggle && nav) {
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
    $$('.main-nav a').forEach(a => a.addEventListener('click', () => setOpen(false)));
  }

  // Simulador Lateral conectado ao CRM ELOS
  const form = $('#seoSimForm');
  if (!form) return;

  const fieldsWrap = $('#seoFormBody');
  const resultWrap = $('#seoSimResult');
  const simBox = $('#seoSimBox');
  const simWaBtn = $('#seoSimWaBtn');
  const resetBtn = $('#btnSeoSimReset');
  const phoneInput = $('#sf-telefone');
  const rendaInput = $('#sf-renda');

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

  if (rendaInput) {
    rendaInput.addEventListener('input', () => {
      const digits = rendaInput.value.replace(/\D/g, '').slice(0, 7);
      if (!digits) { rendaInput.value = ''; return; }
      rendaInput.value = 'R$ ' + parseInt(digits, 10).toLocaleString('pt-BR');
    });
  }

  function parseCurrencyNumber(str) {
    const digits = String(str || '').replace(/\D/g, '');
    return digits ? parseInt(digits, 10) : 0;
  }

  const RULES = {
    'sf-nome': v => v.trim().length >= 3 || 'Informe seu nome.',
    'sf-telefone': v => v.replace(/\D/g, '').length >= 10 || 'Informe seu WhatsApp com DDD.',
    'sf-renda': v => parseCurrencyNumber(v) >= 1000 || 'Informe a renda familiar aproximada.'
  };

  function validate(input) {
    const rule = RULES[input.id];
    if (!rule) return true;
    const res = rule(input.value);
    const field = input.closest('.field');
    const errEl = field ? field.querySelector('.field-error') : null;
    if (res === true) {
      if (field) field.classList.remove('has-error');
      if (errEl) errEl.textContent = '';
      return true;
    }
    if (field) field.classList.add('has-error');
    if (errEl) errEl.textContent = res;
    return false;
  }

  const FAIXAS = [
    { max: 3200, nome: 'Minha Casa Minha Vida — Faixa 1', teto: 'imóveis de até R$ 275 mil (maior subsídio)' },
    { max: 5000, nome: 'Minha Casa Minha Vida — Faixa 2', teto: 'imóveis de até R$ 275 mil com subsídio' },
    { max: 9600, nome: 'Minha Casa Minha Vida — Faixa 3', teto: 'imóveis de até R$ 400 mil' },
    { max: 13000, nome: 'Minha Casa Minha Vida — Faixa 4', teto: 'imóveis de até R$ 600 mil' }
  ];

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const req = ['sf-nome', 'sf-telefone', 'sf-renda'].map(id => document.getElementById(id)).filter(Boolean);
    if (!req.every(validate)) return;

    const nome = $('#sf-nome')?.value.trim() || '';
    const telefone = $('#sf-telefone')?.value.trim() || '';
    const rendaNum = parseCurrencyNumber($('#sf-renda')?.value || '');
    const rendaFmt = rendaNum.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
    const fgts = $('#sf-fgts')?.value || 'Não informado';
    const regiao = $('#sf-regiao')?.value || 'Belo Horizonte e Região';
    const pageTitle = document.title.split('|')[0].trim();

    const parcelaFmt = Math.round(rendaNum * 0.30).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
    const faixa = FAIXAS.find(f => rendaNum <= f.max) || null;
    const enquadramento = faixa ? `${faixa.nome} (${faixa.teto})` : 'Financiamento SBPE / Direto com Construtora';

    const btn = form.querySelector('button[type="submit"]');
    const oldHtml = btn ? btn.innerHTML : 'Simular grátis';

    try {
      if (btn) { btn.disabled = true; btn.textContent = 'Calculando...'; }

      if (window.SupabaseService && typeof window.SupabaseService.submitContactForm === 'function') {
        await window.SupabaseService.submitContactForm({
          nome,
          telefone,
          email: '',
          atendimento: 'WhatsApp',
          horario: 'O quanto antes',
          mensagem: `Simulação Guia (${pageTitle}) — Renda: ${rendaFmt} | FGTS: ${fgts} | Região: ${regiao}`,
          origin: `Site Elos - Guia (${pageTitle})`,
          media: 'Simulador Página SEO',
          customMetaAnswers: [
            { name: 'Renda Familiar Bruta', values: [rendaFmt] },
            { name: 'Possui FGTS?', values: [fgts] },
            { name: 'Região de Interesse', values: [regiao] },
            { name: 'Pré-análise Simulador', values: [`${enquadramento} | Parcela est. até ${parcelaFmt}`] },
            { name: 'Página de Origem (SEO)', values: [pageTitle] }
          ]
        });
      }

      if (simBox) {
        let html = `Parcela máxima aproximada: <strong>${parcelaFmt}/mês</strong>.<br>`;
        html += faixa
          ? `Você pode se enquadrar no <strong>${faixa.nome}</strong> (${faixa.teto}).`
          : `Atendimento via linha <strong>SBPE e condições diretas na planta</strong>.`;
        if (fgts.toLowerCase() === 'sim') html += `<br>Seu <strong>FGTS</strong> ajuda a reduzir ou zerar a entrada.`;
        simBox.innerHTML = html;
      }

      if (simWaBtn) {
        const waMsg = `Olá, Elos! Sou ${nome}. Vi a página "${pageTitle}", simulei renda de ${rendaFmt} (FGTS: ${fgts}, região: ${regiao}) e quero ver opções de apartamentos.`;
        simWaBtn.href = `https://wa.me/5531992497076?text=${encodeURIComponent(waMsg)}`;
      }

      if (fieldsWrap) fieldsWrap.style.display = 'none';
      if (resultWrap) resultWrap.classList.add('is-visible');
    } catch (err) {
      console.error('Erro ao registrar simulação:', err);
      alert('Ocorreu um problema no envio. Chame nossa equipe diretamente pelo botão de WhatsApp.');
    } finally {
      if (btn) { btn.disabled = false; btn.innerHTML = oldHtml; }
    }
  });

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (resultWrap) resultWrap.classList.remove('is-visible');
      if (fieldsWrap) fieldsWrap.style.display = '';
    });
  }
})();
