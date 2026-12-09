/* CND Shop — catalog bento layout, smooth filtering, details dialog & WAAPI accordions. */
(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const escape = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
    );

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  const categories = {
    ALL: 'All',
    OSINT: 'OSINT',
    AI: 'AI',
    TRADING: 'Trading',
    TOOLS: 'Tools',
    GAME: 'Games',
  };

  const icons = {
    OSINT: '<circle cx="10" cy="10" r="6"/><path d="m14.5 14.5 5.5 5.5M7 10h6m-3-3v6"/>',
    AI: '<path d="m8 5-6 7 6 7m8-14 6 7-6 7m-2-17-4 20"/>',
    TRADING: '<path d="M4 20V4m0 16h16M8 15l4-5 4 2 4-7m-5 0h5v5"/>',
    TOOLS: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3m6 0h4"/>',
    GAME: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01" stroke-linecap="round" stroke-width="3"/>',
  };

  const arrow =
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';

  const grid = $('#collection-grid');
  const filters = $('#filters');
  const search = $('#search');
  const dialog = $('#product-dialog');

  let activeCategory = 'ALL';
  let timer;
  let returnFocus;
  let scrollPosition = 0;

  const badgeLabels = {
    FLAGSHIP: 'Flagship',
    POPULAR: 'Popular',
    NEW: 'New',
  };

  const purchaseLink = (product, tier) => {
    const message = `Hi! I want to buy **${product.name}${tier ? ` (${tier.label})` : ''}** — ${tier ? tier.price : product.price} from CND Shop. I consent to immediate digital delivery and I understand that this ends the 14-day EU withdrawal right once delivery has started.`;
    return `https://t.me/${SHOP.tg.handle}?text=${encodeURIComponent(message)}`;
  };

  function productCard(product, index) {
    const price = product.tiers ? product.tiers[0].price : product.price;
    const proTier = product.tiers?.[1];
    const features = product.feat || product.tiers[0].feat;
    const badgeText = product.badge ? badgeLabels[product.badge] || product.badge : '';
    const num = String(index + 1).padStart(2, '0');
    const featureCount = index === 0 ? 4 : 3;

    return `<article class="product" data-id="${escape(product.id)}" data-category="${escape(product.cat)}"${product.badge ? ` data-badge="${escape(product.badge)}"` : ''}>
      <div class="product-top">
        <svg class="product-icon" viewBox="0 0 24 24" aria-hidden="true">${icons[product.cat]}</svg>
        <span>${categories[product.cat]}</span>
        ${badgeText ? `<span class="product-badge">${escape(badgeText)}</span>` : ''}
        <span class="product-index" aria-hidden="true">${num}</span>
      </div>
      <div class="product-head">
        <h3>${escape(product.name)}</h3>
        <p class="product-summary">${escape(product.summary || product.tagline)}</p>
      </div>
      <div class="product-body">
        <ul class="product-features">${features
          .slice(0, featureCount)
          .map((feature) => `<li>${escape(feature)}</li>`)
          .join('')}</ul>
        <div class="product-bottom">
          <div class="product-price">
            ${product.tiers ? '<span class="price-prefix">From </span>' : ''}${escape(price)}
            <span class="price-note">${
              proTier ? `BASIC free · PRO ${escape(proTier.price)}` : 'One-time · full source'
            }</span>
          </div>
          <button class="detail-button" type="button" data-product="${escape(product.id)}" aria-label="Details for ${escape(product.name)}">Details ${arrow}</button>
        </div>
      </div>
    </article>`;
  }

  grid.innerHTML = SHOP.products.map(productCard).join('');
  $('#catalog-total').textContent = SHOP.products.length;

  filters.innerHTML = Object.entries(categories)
    .map(([key, label]) => {
      const count =
        key === 'ALL'
          ? SHOP.products.length
          : SHOP.products.filter((product) => product.cat === key).length;
      return `<button type="button" class="filter${key === 'ALL' ? ' is-on' : ''}" data-category="${key}" aria-pressed="${key === 'ALL'}">${label} <span>${count}</span></button>`;
    })
    .join('');

  /* Pointer spotlight tracking on bento cards */
  grid.addEventListener('pointermove', (event) => {
    if (!finePointer.matches || event.pointerType === 'touch') return;
    const card = event.target.closest('.product');
    if (!card) return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${Math.round(event.clientX - rect.left)}px`);
    card.style.setProperty('--my', `${Math.round(event.clientY - rect.top)}px`);
  });

  function computeLayoutSpans(count, isUnfiltered) {
    if (isUnfiltered && count === 9) {
      return [7, 5, 4, 4, 4, 5, 7, 7, 5];
    }
    if (count === 1) return [12];
    if (count === 2) return [6, 6];
    if (count === 3) return [4, 4, 4];
    if (count === 4) return [6, 6, 6, 6];

    const spans = [];
    const pairs = count % 2 === 1 ? count - 3 : count;
    for (let i = 0; i < pairs; i += 2) {
      const row = i / 2;
      if (row % 2 === 0) spans.push(7, 5);
      else spans.push(5, 7);
    }
    if (count % 2 === 1) {
      spans.push(4, 4, 4);
    }
    return spans;
  }

  const spanClasses = ['span-4', 'span-5', 'span-6', 'span-7', 'span-12'];
  const cardAnims = new WeakMap();

  function filterProducts(animateChange = false) {
    const query = search.value.trim().toLowerCase();
    const isUnfiltered = activeCategory === 'ALL' && !query;
    const visibleCards = [];

    SHOP.products.forEach((product) => {
      const text = [
        product.name,
        product.cat,
        categories[product.cat],
        product.tagline,
        product.summary || '',
        product.desc || '',
        ...(product.feat || []),
        ...(product.tiers || []).flatMap((tier) => tier.feat),
      ]
        .join(' ')
        .toLowerCase();

      const matches =
        (activeCategory === 'ALL' || product.cat === activeCategory) &&
        (!query || text.includes(query));

      const card = grid.querySelector(`[data-id="${product.id}"]`);
      card.hidden = !matches;
      card.classList.remove(...spanClasses, 'is-featured', 'is-wide', 'is-solo', 'is-orphan');
      if (matches) visibleCards.push(card);
    });

    const spans = computeLayoutSpans(visibleCards.length, isUnfiltered);
    visibleCards.forEach((card, idx) => {
      const span = spans[idx] || 6;
      card.classList.add(`span-${span}`);

      if (isUnfiltered && visibleCards.length === 9 && idx === 0) {
        card.classList.add('is-featured');
      } else if (span === 12) {
        card.classList.add('is-solo');
      } else if (span === 7) {
        card.classList.add('is-wide');
      }

      if (visibleCards.length % 2 === 1 && idx === visibleCards.length - 1) {
        card.classList.add('is-orphan');
      }

      if (animateChange && !reducedMotion.matches && typeof card.animate === 'function') {
        cardAnims.get(card)?.cancel();
        const anim = card.animate(
          [
            { opacity: 0, transform: 'translateY(10px) scale(0.985)' },
            { opacity: 1, transform: 'translateY(0) scale(1)' },
          ],
          {
            duration: 240,
            delay: Math.min(idx * 30, 210),
            easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
            fill: 'backwards',
          },
        );
        cardAnims.set(card, anim);
      }
    });

    $('#collection-empty').hidden = visibleCards.length !== 0;
    $('#result-status').textContent =
      `${visibleCards.length} ${visibleCards.length === 1 ? 'product' : 'products'} found`;
    window.CNDChrome?.resizeScroll();
  }

  filters.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button || button.dataset.category === activeCategory) return;
    activeCategory = button.dataset.category;
    for (const filter of filters.children) {
      const selected = filter === button;
      filter.classList.toggle('is-on', selected);
      filter.setAttribute('aria-pressed', selected);
    }
    filterProducts(true);
  });

  search.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => filterProducts(true), 250);
  });

  search.addEventListener('search', () => {
    clearTimeout(timer);
    filterProducts(true);
  });

  $('#reset-filters').addEventListener('click', () => {
    search.value = '';
    const allBtn = filters.querySelector('[data-category="ALL"]');
    if (activeCategory !== 'ALL') {
      allBtn.click();
    } else {
      filterProducts(true);
    }
    search.focus();
  });

  /* ── Product Details Modal ──────────────────────────────────────────── */
  function tierMarkup(product, tier) {
    return `<section class="tier"><div class="tier-heading"><h3>${escape(tier.label)}</h3><span>${escape(tier.price)}</span></div><p class="tier-note">${escape(tier.note)}</p><ul>${tier.feat.map((feature) => `<li>${escape(feature)}</li>`).join('')}</ul><a class="button ${tier.free ? 'button-secondary' : 'button-primary'}" href="${escape(tier.free ? tier.link : purchaseLink(product, tier))}" target="_blank" rel="noopener">${tier.free ? 'Get BASIC free' : 'Buy PRO'} ${arrow}</a></section>`;
  }

  function openProduct(id) {
    const product = SHOP.products.find((item) => item.id === id);
    if (!product) return;
    returnFocus = document.activeElement;
    $('#detail-body').innerHTML =
      `<span class="detail-category">${categories[product.cat]}</span><h2 id="detail-title">${escape(product.name)}</h2><p class="detail-summary">${escape(product.summary || product.tagline)}</p>${product.desc ? `<p class="detail-description">${escape(product.desc)}</p>` : ''}${product.tiers ? `<div class="tiers">${product.tiers.map((tier) => tierMarkup(product, tier)).join('')}</div>` : `<h3 class="included-title">What’s included</h3><ul class="included-list">${product.feat.map((feature) => `<li>${escape(feature)}</li>`).join('')}</ul><div class="detail-purchase"><div class="product-price">${escape(product.price)}<span class="price-note">${escape(product.priceNote)}</span></div><a class="button button-primary" href="${escape(purchaseLink(product))}" target="_blank" rel="noopener">Buy via Telegram ${arrow}</a></div>`}<p class="delivery-note">Source code delivered via Telegram. Confirm payment and delivery with @${escape(SHOP.tg.handle)}.</p>`;
    scrollPosition = window.scrollY;
    window.CNDChrome?.stopScroll();
    document.documentElement.classList.add('dialog-open');
    document.body.style.top = `-${scrollPosition}px`;
    dialog.showModal();
    dialog.scrollTop = 0;
    $('#close-dialog').focus({ preventScroll: true });
  }

  grid.addEventListener('click', (event) => {
    const button = event.target.closest('[data-product]');
    if (button) openProduct(button.dataset.product);
  });

  $('#close-dialog').addEventListener('click', () => dialog.close());

  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const controls = [...dialog.querySelectorAll('button:not([disabled]), a[href]')];
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  let backdropDown = false;
  function outsideDialog(event) {
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  }

  dialog.addEventListener('pointerdown', (event) => {
    backdropDown = event.target === dialog && outsideDialog(event);
  });

  dialog.addEventListener('click', (event) => {
    if (backdropDown && event.target === dialog && outsideDialog(event)) dialog.close();
    backdropDown = false;
  });

  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('dialog-open');
    document.body.style.top = '';
    window.scrollTo(0, scrollPosition);
    window.CNDChrome?.startScroll();
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  });

  /* ── Custom Services Ledger & Smooth Accordions ─────────────────────── */
  $('#ledger').innerHTML = SHOP.services
    .map(
      (service) =>
        `<details class="service"><summary><span class="service-title-wrap">${escape(service.title)}</span><span class="service-price">From ${escape(service.items.reduce((lowest, item) => (parseFloat(item.price.slice(1)) < parseFloat(lowest.price.slice(1)) ? item : lowest)).price)}<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></span></summary><div class="service-content"><p>${escape(service.desc)}</p><ul>${service.items.map((item) => `<li><span>${escape(item.name)}</span><span>${escape(item.price)}</span></li>`).join('')}</ul><a class="text-link" href="${escape(SHOP.tg.url + '?text=' + encodeURIComponent(`Hi! I'd like to discuss ${service.title} with CND.`))}" target="_blank" rel="noopener">Request a quote ${arrow}</a></div></details>`,
    )
    .join('');

  const accordionState = new WeakMap();

  function bindSmoothDetails(container) {
    if (!container) return;
    container.querySelectorAll('details').forEach((details) => {
      if (details.open) details.dataset.state = 'open';
      const summary = details.querySelector('summary');
      const body = summary?.nextElementSibling;
      if (!summary || !body) return;

      summary.addEventListener('click', (event) => {
        if (reducedMotion.matches || typeof details.animate !== 'function') {
          requestAnimationFrame(() => {
            if (details.open) details.dataset.state = 'open';
            else delete details.dataset.state;
            window.CNDChrome?.resizeScroll();
          });
          return;
        }

        event.preventDefault();
        const prev = accordionState.get(details);
        if (prev) {
          prev.heightAnim?.cancel();
          prev.bodyAnim?.cancel();
        }

        const isClosing = details.open && details.dataset.state === 'open';
        const startHeight = details.offsetHeight;

        if (isClosing) {
          delete details.dataset.state;
          const endHeight = summary.offsetHeight;
          details.style.overflow = 'hidden';
          details.style.height = `${startHeight}px`;

          const heightAnim = details.animate(
            [{ height: `${startHeight}px` }, { height: `${endHeight}px` }],
            { duration: 220, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
          );
          const bodyAnim = body.animate(
            [
              { opacity: 1, transform: 'translateY(0)' },
              { opacity: 0, transform: 'translateY(-4px)' },
            ],
            { duration: 160, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'forwards' },
          );

          accordionState.set(details, { heightAnim, bodyAnim });

          heightAnim.onfinish = () => {
            details.open = false;
            details.style.height = '';
            details.style.overflow = '';
            bodyAnim.cancel();
            accordionState.delete(details);
            window.CNDChrome?.resizeScroll();
          };
          heightAnim.oncancel = () => {
            details.style.height = '';
            details.style.overflow = '';
          };
        } else {
          details.open = true;
          details.dataset.state = 'open';
          const endHeight = details.scrollHeight;
          details.style.overflow = 'hidden';
          details.style.height = `${startHeight}px`;

          const heightAnim = details.animate(
            [{ height: `${startHeight}px` }, { height: `${endHeight}px` }],
            { duration: 260, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
          );
          const bodyAnim = body.animate(
            [
              { opacity: 0, transform: 'translateY(-6px)' },
              { opacity: 1, transform: 'translateY(0)' },
            ],
            { duration: 240, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
          );

          accordionState.set(details, { heightAnim, bodyAnim });

          heightAnim.onfinish = () => {
            details.style.height = '';
            details.style.overflow = '';
            accordionState.delete(details);
            window.CNDChrome?.resizeScroll();
          };
          heightAnim.oncancel = () => {
            details.style.height = '';
            details.style.overflow = '';
          };
        }
      });
    });
  }

  bindSmoothDetails($('#ledger'));
  bindSmoothDetails($('.faq'));

  filterProducts(false);
})();
