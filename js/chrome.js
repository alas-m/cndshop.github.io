/* CND Shop — shared chrome: Lenis scroll, liquid water-drop nav, tooltips & page transitions. */
(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const mainEl = document.querySelector('main');
  let lenis = null;

  /* ── Lenis Smooth Scroll ─────────────────────────────────────────────── */
  function setupScroll() {
    if (lenis) {
      lenis.destroy();
      lenis = null;
    }
    if (!reducedMotion.matches && window.Lenis) {
      lenis = new window.Lenis({
        autoRaf: true,
        anchors: { offset: -112 },
        duration: 0.82,
      });
    }
  }
  setupScroll();
  reducedMotion.addEventListener('change', setupScroll);

  function scrollToTarget(target) {
    const el = typeof target === 'string' ? document.querySelector(target) : target;
    if (!el) return;
    if (lenis) {
      lenis.scrollTo(el, { offset: -112 });
    } else {
      el.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start' });
    }
  }

  /* ── Liquid Water-Drop Navigation Controller ─────────────────────────── */
  const nav = document.querySelector('.header-nav');
  const navLinks = nav ? [...nav.querySelectorAll('.nav-link')] : [];
  const dropMain = nav?.querySelector('.nav-drop-main') || null;
  const dropTrail = nav?.querySelector('.nav-drop-trail') || null;
  const dropSheen = nav?.querySelector('.nav-drop-sheen') || null;

  let activeLink = navLinks.find((l) => l.classList.contains('is-active')) || navLinks[0] || null;
  let rafId = 0;
  let lastTs = 0;
  let spyLockUntil = 0;
  let arriveTimer = 0;

  const mainState = { x: 0, w: 0, vx: 0, vw: 0 };
  const trailState = { x: 0, w: 0, vx: 0, vw: 0 };

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function stepSpring(cur, vel, target, stiffness, damping, dt) {
    const force = (target - cur) * stiffness;
    const accel = force - vel * damping;
    const nextVel = vel + accel * dt;
    const nextCur = cur + nextVel * dt;
    return [nextCur, nextVel];
  }

  function applyDropVisuals() {
    if (!dropMain || !dropSheen) return;
    const mw = Math.max(0, mainState.w);
    const mx = mainState.x;
    dropMain.style.width = `${mw.toFixed(2)}px`;
    dropMain.style.transform = `translate3d(${mx.toFixed(2)}px, 0, 0)`;

    dropSheen.style.width = `${mw.toFixed(2)}px`;
    dropSheen.style.transform = `translate3d(${mx.toFixed(2)}px, 0, 0)`;

    if (dropTrail) {
      if (reducedMotion.matches) {
        dropTrail.style.opacity = '0';
        return;
      }
      dropTrail.style.opacity = '1';
      const tw = Math.max(0, trailState.w);
      const tx = trailState.x;
      const speed = Math.abs(trailState.vx);
      const scaleY = clamp(1 - speed * 0.00045, 0.78, 1);
      dropTrail.style.width = `${tw.toFixed(2)}px`;
      dropTrail.style.transform = `translate3d(${tx.toFixed(2)}px, 0, 0) scaleY(${scaleY.toFixed(3)})`;
    }
  }

  function measureActive() {
    if (!activeLink || !nav) return null;
    const x = activeLink.offsetLeft;
    const w = activeLink.offsetWidth;
    if (w <= 0) return null;
    return { x, w };
  }

  function snapDrop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    const rect = measureActive();
    if (!rect) return;
    mainState.x = rect.x;
    mainState.w = rect.w;
    mainState.vx = 0;
    mainState.vw = 0;
    trailState.x = rect.x;
    trailState.w = rect.w;
    trailState.vx = 0;
    trailState.vw = 0;
    applyDropVisuals();
  }

  function tickDrop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = clamp((ts - lastTs) / 1000, 0.004, 0.032);
    lastTs = ts;

    const target = measureActive();
    if (!target) {
      rafId = 0;
      return;
    }

    if (reducedMotion.matches) {
      snapDrop();
      return;
    }

    // Crisp leading drop + slower liquid trail bridged by #nav-goo SVG filter
    [mainState.x, mainState.vx] = stepSpring(mainState.x, mainState.vx, target.x, 340, 28, dt);
    [mainState.w, mainState.vw] = stepSpring(mainState.w, mainState.vw, target.w, 340, 28, dt);

    [trailState.x, trailState.vx] = stepSpring(trailState.x, trailState.vx, mainState.x, 150, 19, dt);
    [trailState.w, trailState.vw] = stepSpring(trailState.w, trailState.vw, mainState.w, 150, 19, dt);

    applyDropVisuals();

    const settledMain =
      Math.abs(target.x - mainState.x) < 0.12 &&
      Math.abs(target.w - mainState.w) < 0.12 &&
      Math.abs(mainState.vx) < 0.5 &&
      Math.abs(mainState.vw) < 0.5;
    const settledTrail =
      Math.abs(mainState.x - trailState.x) < 0.15 &&
      Math.abs(mainState.w - trailState.w) < 0.15 &&
      Math.abs(trailState.vx) < 0.5 &&
      Math.abs(trailState.vw) < 0.5;

    if (settledMain && settledTrail) {
      mainState.x = target.x;
      mainState.w = target.w;
      mainState.vx = 0;
      mainState.vw = 0;
      trailState.x = target.x;
      trailState.w = target.w;
      trailState.vx = 0;
      trailState.vw = 0;
      applyDropVisuals();
      rafId = 0;
      lastTs = 0;
      return;
    }

    rafId = requestAnimationFrame(tickDrop);
  }

  function startDropAnimation() {
    if (reducedMotion.matches) {
      snapDrop();
      return;
    }
    if (!rafId) {
      lastTs = 0;
      rafId = requestAnimationFrame(tickDrop);
    }
  }

  function setActiveNav(nextLink, opts = {}) {
    if (!nextLink || !navLinks.includes(nextLink)) return;
    const changed = nextLink !== activeLink;
    activeLink = nextLink;

    const mode = nextLink.getAttribute('href')?.startsWith('#') ? 'location' : 'page';
    for (const link of navLinks) {
      const isTarget = link === nextLink;
      link.classList.toggle('is-active', isTarget);
      if (isTarget) link.setAttribute('aria-current', mode);
      else link.removeAttribute('aria-current');
    }

    hideTooltip();

    if (opts.instant || reducedMotion.matches) {
      snapDrop();
    } else if (changed || !rafId) {
      startDropAnimation();
    }
  }

  if (nav && navLinks.length) {
    requestAnimationFrame(() => snapDrop());
    document.fonts?.ready?.then(() => {
      if (!rafId) snapDrop();
    });
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver(() => {
        if (!rafId) snapDrop();
      });
      ro.observe(nav);
      navLinks.forEach((l) => ro.observe(l));
    } else {
      window.addEventListener('resize', () => {
        if (!rafId) snapDrop();
      });
    }
  }

  /* ── 1000ms Delayed Tooltip for Inactive Icon-Only Nav Tabs ──────────── */
  let tooltipEl = null;
  let tooltipTimer = 0;
  let tooltipTarget = null;

  function ensureTooltip() {
    if (tooltipEl) return tooltipEl;
    tooltipEl = document.createElement('div');
    tooltipEl.className = 'nav-tooltip';
    tooltipEl.setAttribute('role', 'tooltip');
    tooltipEl.hidden = true;
    document.body.appendChild(tooltipEl);
    return tooltipEl;
  }

  function hideTooltip() {
    clearTimeout(tooltipTimer);
    tooltipTimer = 0;
    tooltipTarget = null;
    if (tooltipEl) {
      tooltipEl.classList.remove('is-visible');
      tooltipEl.hidden = true;
    }
  }

  function showTooltip(link) {
    const label = link.dataset.tooltip || link.getAttribute('aria-label') || '';
    if (!label || link.classList.contains('is-active')) return;
    const tip = ensureTooltip();
    tip.textContent = label;
    tip.hidden = false;
    const rect = link.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const top = rect.bottom + 10;
    tip.style.left = `${Math.round(cx)}px`;
    tip.style.top = `${Math.round(top)}px`;
    requestAnimationFrame(() => {
      if (tooltipTarget === link) tip.classList.add('is-visible');
    });
  }

  if (nav && navLinks.length) {
    nav.addEventListener('pointerenter', (e) => {
      if (!finePointer.matches || e.pointerType === 'touch') return;
      const link = e.target.closest('.nav-link');
      if (!link || link.classList.contains('is-active')) return;
      clearTimeout(tooltipTimer);
      tooltipTarget = link;
      tooltipTimer = setTimeout(() => showTooltip(link), 1000);
    }, true);

    nav.addEventListener('pointerleave', (e) => {
      const link = e.target.closest('.nav-link');
      if (link && link === tooltipTarget) hideTooltip();
    }, true);

    nav.addEventListener('pointerdown', hideTooltip);
    nav.addEventListener('focusout', hideTooltip);
    window.addEventListener('scroll', hideTooltip, { passive: true });
  }

  /* ── Index Section Navigation & Scroll-Spy ───────────────────────────── */
  const sectionIds = ['collection', 'workbench', 'faq'];
  const hashNavLinks = navLinks.filter((l) => l.getAttribute('href')?.startsWith('#'));

  if (hashNavLinks.length) {
    hashNavLinks.forEach((link) => {
      link.addEventListener('click', (e) => {
        const hash = link.getAttribute('href');
        const target = hash ? document.querySelector(hash) : null;
        if (!target) return;
        e.preventDefault();
        spyLockUntil = performance.now() + 780;
        setActiveNav(link);
        scrollToTarget(target);

        clearTimeout(arriveTimer);
        document.querySelectorAll('.is-arrived').forEach((el) => el.classList.remove('is-arrived'));
        target.classList.add('is-arrived');
        arriveTimer = setTimeout(() => target.classList.remove('is-arrived'), 420);
      });
    });

    const observed = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);
    if ('IntersectionObserver' in window && observed.length) {
      const observer = new IntersectionObserver(
        (entries) => {
          if (performance.now() < spyLockUntil) return;
          for (const entry of entries) {
            if (entry.isIntersecting) {
              const match = hashNavLinks.find((l) => l.hash === `#${entry.target.id}`);
              if (match) setActiveNav(match);
            }
          }
        },
        { rootMargin: '-18% 0px -62% 0px', threshold: 0 },
      );
      observed.forEach((el) => observer.observe(el));

      // Ensure bottommost section (#faq) activates cleanly when scrolled near page end
      window.addEventListener(
        'scroll',
        () => {
          if (performance.now() < spyLockUntil) return;
          const doc = document.documentElement;
          if (window.scrollY < 140) {
            const first = hashNavLinks[0];
            if (first && first !== activeLink) setActiveNav(first);
            return;
          }
          if (window.innerHeight + window.scrollY >= doc.scrollHeight - 48) {
            const last = hashNavLinks[hashNavLinks.length - 1];
            if (last && last !== activeLink) setActiveNav(last);
          }
        },
        { passive: true },
      );
    }
  }

  /* ── Smooth Cross-Page Transitions ───────────────────────────────────── */
  if (mainEl) {
    requestAnimationFrame(() => mainEl.classList.add('is-entered'));
  }

  window.addEventListener('pageshow', () => {
    if (mainEl) {
      mainEl.classList.remove('is-leaving');
      mainEl.classList.add('is-entered');
    }
  });

  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    const anchor = e.target.closest('a[href]');
    if (!anchor) return;
    if (anchor.target && anchor.target !== '_self') return;
    if (anchor.hasAttribute('download')) return;

    const rawHref = anchor.getAttribute('href') || '';
    if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) {
      return;
    }

    let url;
    try {
      url = new URL(anchor.href, window.location.href);
    } catch {
      return;
    }
    if (url.origin !== window.location.origin) return;
    if (url.pathname === window.location.pathname && url.hash) return;
    if (url.href === window.location.href) {
      e.preventDefault();
      return;
    }

    if (reducedMotion.matches || !mainEl) return;

    e.preventDefault();
    hideTooltip();

    if (anchor.classList.contains('nav-link')) {
      setActiveNav(anchor);
    }

    mainEl.classList.add('is-leaving');
    setTimeout(() => {
      window.location.href = url.href;
    }, 165);
  });

  /* ── Legal Page TOC Scroll-Spy ───────────────────────────────────────── */
  const tocLinks = [...document.querySelectorAll('.legal-toc a[href^="#"]')];
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const sections = tocLinks
      .map((link) => {
        const id = link.getAttribute('href')?.slice(1);
        const target = id ? document.getElementById(id) : null;
        return target ? { link, target } : null;
      })
      .filter(Boolean);

    if (sections.length) {
      const setTocActive = (activeItem) => {
        sections.forEach(({ link }) => {
          link.classList.toggle('is-active', link === activeItem);
        });
      };
      setTocActive(sections[0].link);

      const tocObserver = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              const found = sections.find((s) => s.target === entry.target);
              if (found) setTocActive(found.link);
            }
          }
        },
        { rootMargin: '-18% 0px -68% 0px', threshold: 0 },
      );
      sections.forEach(({ target }) => tocObserver.observe(target));
    }
  }

  window.CNDChrome = {
    stopScroll: () => lenis?.stop(),
    startScroll: () => lenis?.start(),
    resizeScroll: () => lenis?.resize(),
    scrollTo: scrollToTarget,
    setActiveNav,
  };
})();
