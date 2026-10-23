/* ============================================================
 * CND SHOP — engine v4 · ATELIER
 * collection tiles · specimen sheet · workbench ledger
 * hairline altar · aurora parallax · cursor · reveals
 * Catalog data lives in data.js — this file only renders it.
 * ============================================================ */
(function () {
  'use strict';

  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const TG = SHOP.tg;
  const CATS = ['ALL', ...Array.from(new Set(SHOP.products.map(p => p.cat)))];
  const num = i => String(i + 1).padStart(2, '0');
  let lenis = null;

  /* ================= helpers ================= */

  function tgLink(product, tier) {
    const price = tier ? tier.price : product.price;
    const suffix = tier ? ' (' + tier.label + ')' : '';
    const msg = encodeURIComponent(
      'Hi! I want to buy **' + product.name + suffix + '** — ' + price + ' from CND Shop. ' +
      'I consent to immediate digital delivery and I understand that this ends the 14-day ' +
      'EU withdrawal right once delivery has started.'
    );
    return 'https://t.me/' + TG.handle + '?text=' + msg;
  }

  /* ================= collection ================= */

  const gridEl = $('#collection-grid');
  const filtersEl = $('#filters');
  const emptyEl = $('#collection-empty');

  function tile(p, i) {
    const free = p.tiers && p.tiers.some(t => t.free);
    const price = p.tiers
      ? (free ? '$0 +' : p.tiers.find(t => !t.free).price)
      : p.price;
    return (
      '<button class="relique" type="button" data-cat="' + p.cat + '" data-idx="' + i + '"' +
        ' aria-haspopup="dialog" aria-label="' + p.name + ' — open the specimen sheet">' +
        '<span class="relique-top">' +
          '<span class="relique-mark">' +
            '<span class="relique-orb"><i class="fa-solid ' + p.icon + '" aria-hidden="true"></i></span>' +
            (p.badge ? '<span class="relique-flag">' + p.badge + '</span>' : '') +
          '</span>' +
          '<span class="relique-no" aria-hidden="true">' + num(i) + '</span>' +
        '</span>' +
        '<span class="relique-cat">' + p.cat + '</span>' +
        '<h3 class="relique-name">' + p.name + '</h3>' +
        '<p class="relique-line">' + p.tagline + '</p>' +
        '<span class="relique-foot">' +
          '<span class="relique-price' + (free ? ' is-free' : '') + '">' + price + '</span>' +
          '<span class="relique-open">sheet <i class="fa-solid fa-arrow-up-right" aria-hidden="true"></i></span>' +
        '</span>' +
      '</button>'
    );
  }

  function buildCollection() {
    gridEl.innerHTML = SHOP.products.map(tile).join('');
    filtersEl.innerHTML = CATS.map(cat => {
      const n = cat === 'ALL' ? SHOP.products.length : SHOP.products.filter(p => p.cat === cat).length;
      return '<button class="pill' + (cat === 'ALL' ? ' is-on' : '') + '" type="button" data-cat="' + cat +
        '" aria-pressed="' + (cat === 'ALL') + '">' + cat + '<span class="pill-n">' + String(n).padStart(2, '0') + '</span></button>';
    }).join('');
  }

  /* pointer-pooled light inside every tile */
  function initTileLight() {
    if (!finePointer) return;
    gridEl.addEventListener('pointermove', e => {
      const t = e.target.closest('.relique');
      if (!t) return;
      const r = t.getBoundingClientRect();
      t.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      t.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
    }, { passive: true });
  }

  function initFilter() {
    filtersEl.addEventListener('click', e => {
      const pill = e.target.closest('.pill');
      if (!pill || pill.classList.contains('is-on')) return;
      const cat = pill.dataset.cat;

      $$('.pill', filtersEl).forEach(b => {
        const on = b === pill;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-pressed', String(on));
      });

      let shown = 0;
      $$('.relique', gridEl).forEach(el => {
        const show = cat === 'ALL' || el.dataset.cat === cat;
        if (show) {
          el.classList.remove('is-out');
          el.style.animation = 'none';
          void el.offsetWidth;
          el.style.animation = '';
          el.style.animationDelay = Math.min(shown * 55, 440) + 'ms';
          shown++;
        } else {
          el.classList.add('is-out');
        }
      });
      emptyEl.hidden = shown > 0;
    });
  }

  /* ================= workbench ledger ================= */

  function svcLink(svc) {
    const msg = encodeURIComponent('Hi! I want to commission a build: **' + svc.title + '** (CND Shop workbench).');
    return 'https://t.me/' + TG.handle + '?text=' + msg;
  }

  function buildLedger() {
    $('#ledger').innerHTML = SHOP.services.map((svc, i) =>
      '<a class="ledger-row" href="' + svcLink(svc) + '" target="_blank" rel="noopener" data-rise data-tg' +
        ' aria-label="' + svc.title + ' — request a quote in Telegram">' +
        '<span class="ledger-no">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<span class="ledger-name"><i class="fa-solid ' + svc.icon + '" aria-hidden="true"></i>' + svc.title + '</span>' +
        '<span class="ledger-desc">' + svc.desc + '</span>' +
        '<span class="ledger-go">quote <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></span>' +
      '</a>'
    ).join('');
  }

  /* ================= specimen sheet ================= */

  const spec = $('#spec');
  const specBody = $('#spec-body');
  let lastFocus = null;

  function tierCard(tier, p) {
    const isFree = !!tier.free;
    const href = isFree && tier.link ? tier.link : tgLink(p, tier);
    return (
      '<div class="tier' + (tier.hot ? ' tier--hot' : '') + '">' +
        '<div class="tier-head"><span class="tier-label">' + tier.label + '</span>' +
          (tier.hot ? '<span class="tier-tag">best value</span>' : '') + '</div>' +
        '<div class="tier-price">' + tier.price + '</div>' +
        '<div class="tier-note">' + tier.note + '</div>' +
        '<ul class="tier-feats">' + tier.feat.map(f => '<li>' + f + '</li>').join('') + '</ul>' +
        '<a class="btn ' + (isFree ? 'btn--ghost' : 'btn--accent') + '" href="' + href + '" target="_blank" rel="noopener">' +
          '<span class="btn-label">' + (isFree ? 'get free' : 'buy ' + tier.price) + '</span>' +
          '<span class="btn-label btn-label--clone" aria-hidden="true">' + (isFree ? 'open repo →' : 'telegram →') + '</span>' +
        '</a>' +
      '</div>'
    );
  }

  function openSpec(idx) {
    const p = SHOP.products[idx];
    if (!p) return;
    lastFocus = document.activeElement;
    let d = 0;
    const stamp = () => { d += 0.055; return 'style="--d:' + d.toFixed(2) + 's"'; };

    const tiers = p.tiers
      ? '<div class="spec-tiers">' + p.tiers.map(t => tierCard(t, p)).join('') + '</div>'
      : '<div class="spec-buy">' +
          '<div class="spec-price"><span class="num">' + p.price + '</span>' +
            '<span class="note">' + p.priceNote + '</span></div>' +
          '<a class="btn btn--accent btn--large" href="' + tgLink(p) + '" target="_blank" rel="noopener">' +
            '<span class="btn-label">buy via telegram</span>' +
            '<span class="btn-label btn-label--clone" aria-hidden="true">opens @' + TG.handle + ' →</span>' +
          '</a>' +
        '</div>';

    specBody.innerHTML =
      '<div class="spec-meta" ' + stamp() + '>' +
        '<span class="lit">no. ' + num(idx) + '</span><span class="dotsep">·</span>' +
        '<span>' + p.cat + '</span>' +
        (p.badge ? '<span class="dotsep">·</span><span class="lit">' + p.badge + '</span>' : '') +
        '<span class="dotsep">·</span><span>full source</span>' +
      '</div>' +
      '<h2 class="spec-name" id="spec-name" ' + stamp() + '>' + p.name + '</h2>' +
      '<p class="spec-tagline" ' + stamp() + '>' + p.tagline + '</p>' +
      '<div class="spec-rule"></div>' +
      (p.desc ? '<p class="spec-desc" ' + stamp() + '>' + p.desc + '</p>' : '') +
      (p.feat ? '<ul class="spec-feats" ' + stamp() + '>' + p.feat.map(f => '<li>' + f + '</li>').join('') + '</ul>' : '') +
      '<div ' + stamp() + '>' + tiers + '</div>';

    spec.hidden = false;
    document.body.style.overflow = 'hidden';
    if (lenis) lenis.stop();
    $('.spec-close', spec).focus();
    document.addEventListener('keydown', onSpecKey);
  }

  function closeSpec() {
    spec.hidden = true;
    specBody.innerHTML = '';
    document.body.style.overflow = '';
    if (lenis) lenis.start();
    document.removeEventListener('keydown', onSpecKey);
    if (lastFocus) lastFocus.focus();
  }

  function onSpecKey(e) { if (e.key === 'Escape') closeSpec(); }

  spec.addEventListener('click', e => { if (e.target.closest('[data-spec-close]')) closeSpec(); });
  gridEl.addEventListener('click', e => {
    const t = e.target.closest('.relique');
    if (t) openSpec(parseInt(t.dataset.idx, 10));
  });

  /* ================= hairline altar ================= */

  function initArtifact() {
    const stage = $('#artifact-stage');
    const svg = $('#artifact-svg');
    const read = $('#artifact-read');
    if (!stage || !svg || !read) return;
    if (typeof HL === 'undefined' || typeof Artifact === 'undefined') {
      stage.style.display = 'none';
      return;
    }
    HL.inject(document);
    Artifact.mount({ stage, svg, read }, 0.5);
  }

  /* ================= chrome ================= */

  function initLenis() {
    if (reduced || typeof Lenis === 'undefined') return;
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true });
    (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || a.closest('.spec')) return;
      const t = document.querySelector(a.getAttribute('href'));
      if (!t) return;
      e.preventDefault();
      lenis.scrollTo(t, { offset: -72, duration: 1.25 });
    });
  }

  function initProgress() {
    const fill = $('#scroll-progress-fill');
    if (!fill) return;
    const upd = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      fill.style.width = (h > 0 ? (window.scrollY / h) * 100 : 0) + '%';
    };
    window.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    upd();
  }

  function initCursor() {
    if (!finePointer || reduced) return;
    const dot = $('.cursor-dot'), ring = $('.cursor-ring');
    if (!dot || !ring) return;
    let rx = -100, ry = -100, tx = -100, ty = -100;
    window.addEventListener('mousemove', e => {
      tx = e.clientX; ty = e.clientY;
      dot.style.transform = 'translate(' + tx + 'px,' + ty + 'px)';
    }, { passive: true });
    (function follow() {
      rx += (tx - rx) * 0.15; ry += (ty - ry) * 0.15;
      ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px)';
      requestAnimationFrame(follow);
    })();
    document.addEventListener('mouseover', e => {
      if (e.target.closest('a, button, summary, .relique, .ledger-row, [data-hairline]')) ring.classList.add('is-hover');
    });
    document.addEventListener('mouseout', e => {
      if (e.target.closest('a, button, summary, .relique, .ledger-row, [data-hairline]')) ring.classList.remove('is-hover');
    });
  }

  function initReveal() {
    const els = $$('[data-rise]');
    if (!('IntersectionObserver' in window) || reduced) {
      els.forEach(el => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    els.forEach(el => io.observe(el));
  }

  function initCounters() {
    const els = $$('[data-count]');
    if (!els.length) return;
    const run = el => {
      const to = parseInt(el.dataset.to, 10);
      const pad = parseInt(el.dataset.pad || '0', 10);
      if (reduced) { el.textContent = String(to).padStart(pad, '0'); return; }
      const t0 = performance.now(), dur = 1400;
      (function step(t) {
        const p = Math.min((t - t0) / dur, 1);
        el.textContent = String(Math.round(to * (1 - Math.pow(1 - p, 3)))).padStart(pad, '0');
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    };
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { run(en.target); io.unobserve(en.target); } });
    }, { threshold: 0.5 });
    els.forEach(el => io.observe(el));
  }

  function initMagnetic() {
    if (!finePointer || reduced) return;
    $$('.magnetic').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = 'translate(' + dx * 0.22 + 'px,' + dy * 0.16 + 'px)';
      });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  }

  function initFaq() {
    $$('.faq-item').forEach(item => {
      item.addEventListener('toggle', () => {
        const body = $('.faq-body', item);
        if (!body) return;
        if (item.open) {
          body.style.height = '0px';
          body.style.transition = 'height 0.4s cubic-bezier(0.22,0.61,0.24,1)';
          requestAnimationFrame(() => { body.style.height = body.scrollHeight + 'px'; });
          setTimeout(() => { body.style.height = 'auto'; }, 430);
        } else {
          body.style.height = body.scrollHeight + 'px';
          requestAnimationFrame(() => { body.style.height = '0px'; });
        }
      });
    });
  }

  /* ================= boot ================= */

  buildCollection();
  buildLedger();
  initArtifact();
  initTileLight();
  initFilter();
  initLenis();
  initProgress();
  initCursor();
  initReveal();
  initCounters();
  initMagnetic();
  initFaq();
})();
