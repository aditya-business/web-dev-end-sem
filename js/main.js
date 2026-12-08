import {
  HERO_MEDIA,
  PROPERTY_INFO,
  STAY_SPACES,
  VARANASI_ATTRACTIONS,
  WALKTHROUGH_SLIDES,
} from './data.js';
import {
  SCOOTY_RENTAL_DAILY_RATE_INR,
  buildGoogleMapsDirectionsUrl,
  calculateNights,
  createBookingReference,
  estimateStayTotalInr,
  estimateTotalWithScootyInr,
  filterSpaces,
  formatInr,
  validateInquiryForm,
} from './bookingLogic.js';

const SECTION_IDS = ['home', 'stays', 'attractions', 'gather', 'contact'];

const state = {
  activeSection: 'home',
  selectedCategory: 'all',
  checkIn: '2026-12-15',
  checkOut: '2026-12-17',
  guests: 2,
  tariffTier: 'any',
  attractionMode: 'all',
  featuredSaved: false,
  modalSpaceId: 'deluxe-ac-double',
  modalIncludeScooty: false,
  walkthroughIdx: 0,
  contactDirty: false,
};

// Reusable SVG icons (matching Lucide crisp geometric icons)
const ICONS = {
  star: '<svg class="icon-sm star-filled" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  check: '<svg class="icon-sm amenity-check-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
  users: '<svg class="icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  arrowRight: '<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
  mapPin: '<svg class="icon-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>',
  clock: '<svg class="icon-sm clock-amber" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  externalLink: '<svg class="icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>',
};

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function createRevealObserver() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
    return null;
  }

  return new IntersectionObserver(
    (entries, observer) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      }
    },
    { rootMargin: '-40px 0px', threshold: 0.05 }
  );
}

let revealObserver = null;

function observeReveals(container = document) {
  const els = container.querySelectorAll('.reveal');
  if (!revealObserver) {
    els.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  els.forEach((el) => {
    if (!el.classList.contains('is-visible')) {
      revealObserver.observe(el);
    }
  });
}

function setActiveSection(sectionId) {
  state.activeSection = sectionId;
  document.querySelectorAll('.pill-nav-link, .mobile-nav-link').forEach((link) => {
    const matches = link.dataset.section === sectionId;
    link.classList.toggle('is-active', matches);
  });
}

function initNavigationAndScroll() {
  const header = document.getElementById('site-header');
  const parallaxWrap = document.getElementById('hero-parallax-wrap');
  const mobileBtn = document.getElementById('mobile-menu-btn');
  const mobileDrawer = document.getElementById('mobile-drawer');
  const iconOpen = document.getElementById('mobile-icon-menu');
  const iconClose = document.getElementById('mobile-icon-close');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const setMobileMenu = (open) => {
    mobileDrawer.classList.toggle('is-open', open);
    mobileBtn.setAttribute('aria-expanded', String(open));
    mobileBtn.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    iconOpen.classList.toggle('is-hidden', open);
    iconClose.classList.toggle('is-hidden', !open);
  };

  mobileBtn.addEventListener('click', () => {
    const isOpen = mobileDrawer.classList.contains('is-open');
    setMobileMenu(!isOpen);
  });

  document.querySelectorAll('.mobile-nav-link').forEach((link) => {
    link.addEventListener('click', () => {
      setActiveSection(link.dataset.section || 'home');
      setMobileMenu(false);
    });
  });

  document.querySelectorAll('.pill-nav-link, .brand-link').forEach((link) => {
    link.addEventListener('click', () => {
      const target = link.dataset.section || 'home';
      setActiveSection(target);
    });
  });

  document.getElementById('quick-search-btn')?.addEventListener('click', () => {
    document.getElementById('hero-search-bar')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  const handleScroll = () => {
    const y = window.scrollY;
    header?.classList.toggle('is-scrolled', y > 48);

    if (parallaxWrap && !prefersReducedMotion) {
      const progress = Math.min(1, Math.max(0, y / 700));
      const offsetY = Math.round(progress * 48 * 100) / 100;
      parallaxWrap.style.transform = `translate3d(0, ${offsetY}px, 0)`;
    }
  };

  handleScroll();
  window.addEventListener('scroll', handleScroll, { passive: true });

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          setActiveSection(entry.target.id);
        }
      }
    },
    { rootMargin: '-35% 0px -50% 0px' }
  );

  for (const id of SECTION_IDS) {
    const el = document.getElementById(id);
    if (el) sectionObserver.observe(el);
  }

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileDrawer.classList.contains('is-open')) {
      setMobileMenu(false);
    }
  });
}

function renderSpacesSection() {
  const nights = Math.max(1, calculateNights(state.checkIn, state.checkOut));
  const filtered = filterSpaces(STAY_SPACES, {
    category: state.selectedCategory,
    guests: state.guests,
    tariffTier: state.tariffTier,
  });

  // Update category tabs active state
  document.querySelectorAll('#stays-filter-tabs .filter-tab-btn').forEach((btn) => {
    btn.classList.toggle('is-active-obsidian', btn.dataset.category === state.selectedCategory);
  });

  // Sync hero dropdowns
  const heroCategoryEl = document.getElementById('hero-space-type');
  const heroCheckInEl = document.getElementById('hero-checkin');
  const heroCheckOutEl = document.getElementById('hero-checkout');
  const heroGuestsEl = document.getElementById('hero-guests');
  const heroTariffEl = document.getElementById('hero-tariff');
  if (heroCategoryEl) heroCategoryEl.value = state.selectedCategory;
  if (heroCheckInEl) heroCheckInEl.value = state.checkIn;
  if (heroCheckOutEl) heroCheckOutEl.value = state.checkOut;
  if (heroGuestsEl) heroGuestsEl.value = String(state.guests);
  if (heroTariffEl) heroTariffEl.value = state.tariffTier;

  // Update estimator summary bar
  const countEl = document.getElementById('estimator-count');
  const detailsEl = document.getElementById('estimator-details');
  const resetBtn = document.getElementById('reset-filters-btn');
  if (countEl) countEl.textContent = `Showing ${filtered.length} of ${STAY_SPACES.length} spaces`;
  if (detailsEl) {
    detailsEl.textContent = `Estimate for ${state.guests} ${
      state.guests === 1 ? 'guest' : 'guests'
    } across ${nights} ${nights === 1 ? 'night' : 'nights'}`;
  }
  const hasActiveFilters =
    state.selectedCategory !== 'all' || state.tariffTier !== 'any' || state.guests !== 2;
  if (resetBtn) resetBtn.classList.toggle('is-hidden', !hasActiveFilters);

  const scootyEstEl = document.getElementById('scooty-banner-est');
  if (scootyEstEl) {
    scootyEstEl.textContent = `${nights} ${nights === 1 ? 'day' : 'days'} · ${formatInr(
      SCOOTY_RENTAL_DAILY_RATE_INR * nights
    )} est.`;
  }

  const emptyEl = document.getElementById('spaces-empty-state');
  const emptyTitleEl = document.getElementById('empty-state-title');
  const gridEl = document.getElementById('spaces-grid');

  if (filtered.length === 0) {
    gridEl.innerHTML = '';
    gridEl.classList.add('is-hidden');
    emptyEl.classList.remove('is-hidden');
    if (emptyTitleEl) {
      emptyTitleEl.textContent = `No exact single-space match for ${state.guests} guests at that tariff`;
    }
    return;
  }

  emptyEl.classList.add('is-hidden');
  gridEl.classList.remove('is-hidden');

  gridEl.innerHTML = filtered
    .map((space, idx) => {
      const estimatedTotal = estimateStayTotalInr(space, nights, state.guests);
      const unitLabel =
        space.pricingUnit === 'bed'
          ? 'bed / night'
          : space.pricingUnit === 'session'
            ? 'day'
            : 'night';
      const delayMs = idx * 60;

      const delayClass = delayMs > 0 ? ` reveal-delay-${delayMs}` : '';

      const amenitiesHtml = space.amenities
        .map(
          (item) =>
            `<li class="amenity-item">${ICONS.check}<span>${escapeHtml(item)}</span></li>`
        )
        .join('');

      return `
        <article class="glass-card reveal${delayClass}">
          <div>
            <div class="card-media">
              <img src="${escapeHtml(space.image)}" alt="${escapeHtml(space.imageAlt)}" />
              <div class="card-media-scrim" aria-hidden="true"></div>
              <span class="card-top-badge">${escapeHtml(space.badgeText)}</span>
            </div>

            <div class="space-card-body">
              <div class="space-meta-row tabular-nums">
                <span>${escapeHtml(space.tagline)}</span>
                <span class="bento-rating-row">
                  ${ICONS.star}
                  <span class="rating-bold">${escapeHtml(space.rating)}</span>
                  <span>(${escapeHtml(space.reviewCount)})</span>
                </span>
              </div>

              <h3 class="space-title">${escapeHtml(space.name)}</h3>
              <p class="space-desc">${escapeHtml(space.description)}</p>

              <ul class="amenity-list">
                ${amenitiesHtml}
              </ul>
            </div>
          </div>

          <div class="space-card-footer">
            <div class="tabular-nums">
              <div class="price-row">
                <span class="price-amount">${escapeHtml(formatInr(space.ratePerNightInr))}</span>
                <span class="price-unit">/ ${unitLabel}</span>
              </div>
              <div class="guests-est-row">
                ${ICONS.users}
                <span>Up to ${escapeHtml(space.maxGuests)} · Est. ${escapeHtml(
                  formatInr(estimatedTotal)
                )} total</span>
              </div>
            </div>

            <button
              type="button"
              class="btn-navy"
              data-reserve-space="${escapeHtml(space.id)}"
            >
              <span>Reserve</span>
              ${ICONS.arrowRight}
            </button>
          </div>
        </article>
      `;
    })
    .join('');

  observeReveals(gridEl);
}

function renderAttractionsSection() {
  document.querySelectorAll('#attractions-filter-tabs .filter-tab-btn').forEach((btn) => {
    btn.classList.toggle('is-active-navy', btn.dataset.mode === state.attractionMode);
  });

  const items =
    state.attractionMode === 'all'
      ? VARANASI_ATTRACTIONS
      : VARANASI_ATTRACTIONS.filter((item) => item.mode === state.attractionMode);

  const gridEl = document.getElementById('attractions-grid');
  gridEl.innerHTML = items
    .map((spot, idx) => {
      const delayMs = idx * 50;
      const delayClass = delayMs > 0 ? ` reveal-delay-${delayMs}` : '';
      const routeHref = buildGoogleMapsDirectionsUrl(
        spot.destinationQuery || `${spot.name}, Varanasi, Uttar Pradesh`,
        spot.travelMode || 'walking'
      );
      return `
        <article class="glass-card reveal${delayClass}">
          <div>
            <div class="card-media">
              <img src="${escapeHtml(spot.image)}" alt="${escapeHtml(spot.imageAlt)}" />
              <div class="card-media-scrim card-media-scrim--deep" aria-hidden="true"></div>
              <div class="attraction-badges tabular-nums">
                <span class="distance-pill">
                  ${ICONS.mapPin}
                  ${escapeHtml(spot.distanceKm)}
                </span>
                <span class="time-pill">${escapeHtml(spot.travelTime)}</span>
              </div>
            </div>

            <div class="space-card-body">
              <h3 class="space-title">${escapeHtml(spot.name)}</h3>
              <p class="space-desc">${escapeHtml(spot.summary)}</p>
            </div>
          </div>

          <div class="attraction-footer">
            <span class="bento-rating-row">
              ${ICONS.clock}
              ${escapeHtml(spot.bestTime)}
            </span>
            <a
              href="${escapeHtml(routeHref)}"
              target="_blank"
              rel="noopener noreferrer"
              class="route-link"
              data-route-attraction="${escapeHtml(spot.id)}"
              aria-label="Route from Pushkar Stays to ${escapeHtml(spot.name)}"
            >
              <span>Route</span>
              ${ICONS.externalLink}
            </a>
          </div>
        </article>
      `;
    })
    .join('');

  observeReveals(gridEl);
}

function populateSpaceSelects() {
  const contactSelect = document.getElementById('contact-space');
  const modalSelect = document.getElementById('modal-space');

  if (contactSelect) {
    contactSelect.innerHTML = STAY_SPACES.map(
      (space) =>
        `<option value="${escapeHtml(space.id)}">${escapeHtml(space.name)} (${escapeHtml(
          formatInr(space.ratePerNightInr)
        )})</option>`
    ).join('');
    contactSelect.value = state.modalSpaceId;
  }

  if (modalSelect) {
    modalSelect.innerHTML = STAY_SPACES.map((space) => {
      const unit = space.pricingUnit === 'bed' ? 'bed' : space.pricingUnit === 'session' ? 'day' : space.pricingUnit;
      return `<option value="${escapeHtml(space.id)}">${escapeHtml(space.name)} — ${escapeHtml(
        formatInr(space.ratePerNightInr)
      )} / ${unit}</option>`;
    }).join('');
    modalSelect.value = state.modalSpaceId;
  }
}

function getFormValues(prefix) {
  return {
    fullName: document.getElementById(`${prefix}-fullname`)?.value || '',
    phone: document.getElementById(`${prefix}-phone`)?.value || '',
    email: document.getElementById(`${prefix}-email`)?.value || '',
    spaceId: document.getElementById(`${prefix}-space`)?.value || STAY_SPACES[0].id,
    checkIn: document.getElementById(`${prefix}-checkin`)?.value || '',
    checkOut: document.getElementById(`${prefix}-checkout`)?.value || '',
    guests: Number(document.getElementById(`${prefix}-guests`)?.value || 1),
    includeScooty: Boolean(document.getElementById(`${prefix}-scooty-addon`)?.checked),
    notes: document.getElementById(`${prefix}-notes`)?.value || '',
  };
}

function updateLiveTotal(prefix) {
  const values = getFormValues(prefix);
  const space = STAY_SPACES.find((s) => s.id === values.spaceId) || STAY_SPACES[0];
  const nights = Math.max(1, calculateNights(values.checkIn, values.checkOut));
  const safeGuests = Number.isFinite(values.guests) && values.guests > 0 ? values.guests : 1;
  const totalInr = estimateTotalWithScootyInr(space, nights, safeGuests, values.includeScooty);

  const amountEl = document.getElementById(`${prefix}-total-amount`);
  const nightsEl = document.getElementById(`${prefix}-total-nights`);
  if (amountEl) amountEl.textContent = formatInr(totalInr);
  if (nightsEl) {
    const scootySuffix = values.includeScooty ? ' + scooty rental' : '';
    nightsEl.textContent = `(${nights} ${nights === 1 ? 'night' : 'nights'}${scootySuffix})`;
  }
}

function renderFieldErrors(prefix, errors) {
  const fields = ['fullName', 'phone', 'email', 'checkIn', 'checkOut', 'guests'];
  const idMap = {
    fullName: 'fullname',
    phone: 'phone',
    email: 'email',
    checkIn: 'checkin',
    checkOut: 'checkout',
    guests: 'guests',
  };
  for (const field of fields) {
    const errEl = document.getElementById(`error-${prefix}-${idMap[field]}`);
    if (!errEl) continue;
    const msg = errors[field] || '';
    errEl.textContent = msg;
    errEl.classList.toggle('is-hidden', !msg);
  }
}

function initHeroControls() {
  const spaceSelect = document.getElementById('hero-space-type');
  const checkInInput = document.getElementById('hero-checkin');
  const checkOutInput = document.getElementById('hero-checkout');
  const guestsSelect = document.getElementById('hero-guests');
  const tariffSelect = document.getElementById('hero-tariff');
  const searchForm = document.getElementById('hero-search-form');
  const heartBtn = document.getElementById('featured-heart-btn');

  spaceSelect?.addEventListener('change', (e) => {
    state.selectedCategory = e.target.value;
    renderSpacesSection();
  });

  checkInInput?.addEventListener('change', (e) => {
    state.checkIn = e.target.value;
    renderSpacesSection();
    if (!state.contactDirty) {
      document.getElementById('contact-checkin').value = state.checkIn;
      updateLiveTotal('contact');
    }
  });

  checkOutInput?.addEventListener('change', (e) => {
    state.checkOut = e.target.value;
    renderSpacesSection();
    if (!state.contactDirty) {
      document.getElementById('contact-checkout').value = state.checkOut;
      updateLiveTotal('contact');
    }
  });

  guestsSelect?.addEventListener('change', (e) => {
    state.guests = Number(e.target.value);
    renderSpacesSection();
    if (!state.contactDirty) {
      document.getElementById('contact-guests').value = String(state.guests);
      updateLiveTotal('contact');
    }
  });

  tariffSelect?.addEventListener('change', (e) => {
    state.tariffTier = e.target.value;
    renderSpacesSection();
  });

  searchForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    document.getElementById('stays')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  heartBtn?.addEventListener('click', () => {
    state.featuredSaved = !state.featuredSaved;
    heartBtn.classList.toggle('is-saved', state.featuredSaved);
    heartBtn.setAttribute('aria-pressed', String(state.featuredSaved));
    heartBtn.setAttribute(
      'aria-label',
      state.featuredSaved ? 'Remove from saved stays' : 'Save featured stay'
    );
  });
}

function initSpacesAndAttractionsControls() {
  const resetFilters = () => {
    state.selectedCategory = 'all';
    state.tariffTier = 'any';
    state.guests = 2;
    renderSpacesSection();
  };

  document.getElementById('stays-filter-tabs')?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-category]');
    if (!btn) return;
    state.selectedCategory = btn.dataset.category;
    renderSpacesSection();
  });

  document.getElementById('reset-filters-btn')?.addEventListener('click', resetFilters);
  document.getElementById('empty-reset-btn')?.addEventListener('click', resetFilters);
  document.getElementById('empty-group-btn')?.addEventListener('click', () => {
    openBookingModal('gathering-commons');
  });

  document.getElementById('spaces-grid')?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-reserve-space]');
    if (!btn) return;
    openBookingModal(btn.dataset.reserveSpace);
  });

  document.getElementById('add-scooty-btn')?.addEventListener('click', () => {
    openBookingModal(state.modalSpaceId, true);
  });

  document.getElementById('attractions-filter-tabs')?.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-mode]');
    if (!btn) return;
    state.attractionMode = btn.dataset.mode;
    renderAttractionsSection();
  });
}

function initContactForm() {
  const formEl = document.getElementById('contact-form');
  const confirmEl = document.getElementById('contact-confirmation');
  const resetBtn = document.getElementById('contact-confirm-reset');

  document.getElementById('contact-checkin').value = state.checkIn;
  document.getElementById('contact-checkout').value = state.checkOut;
  document.getElementById('contact-guests').value = String(state.guests);
  updateLiveTotal('contact');

  formEl?.addEventListener('input', () => {
    state.contactDirty = true;
    updateLiveTotal('contact');
  });

  formEl?.addEventListener('change', () => {
    state.contactDirty = true;
    updateLiveTotal('contact');
  });

  formEl?.addEventListener('submit', (e) => {
    e.preventDefault();
    const values = getFormValues('contact');
    const result = validateInquiryForm(values);
    if (!result.valid) {
      renderFieldErrors('contact', result.errors);
      return;
    }

    renderFieldErrors('contact', {});
    const ref = createBookingReference(values.fullName, values.checkIn);
    const space = STAY_SPACES.find((s) => s.id === values.spaceId) || STAY_SPACES[0];
    const nights = Math.max(1, calculateNights(values.checkIn, values.checkOut));
    const totalInr = estimateTotalWithScootyInr(space, nights, values.guests, values.includeScooty);
    const scootyText = values.includeScooty ? ' + Scooty Rental (₹400/day)' : '';

    document.getElementById('contact-confirm-ref').textContent = ref;
    document.getElementById('contact-confirm-summary').innerHTML =
      `Thank you, <strong>${escapeHtml(values.fullName)}</strong>. Your request for ` +
      `<strong>${escapeHtml(space.name)}${escapeHtml(scootyText)}</strong> (${escapeHtml(values.checkIn)} to ${escapeHtml(
        values.checkOut
      )}, ${escapeHtml(values.guests)} ${values.guests === 1 ? 'guest' : 'guests'}) is ready. ` +
      `Estimated tariff: <strong class="tabular-nums">${escapeHtml(formatInr(totalInr))}</strong>.`;

    const waText = `Hello Pushkar Stays, my booking inquiry reference is ${ref} for ${space.name}${scootyText} (${values.checkIn} to ${values.checkOut}, ${values.guests} guests). Name: ${values.fullName}`;
    document.getElementById('contact-confirm-whatsapp').href =
      `https://wa.me/919151115183?text=${encodeURIComponent(waText)}`;

    formEl.classList.add('is-hidden');
    confirmEl.classList.remove('is-hidden');
  });

  resetBtn?.addEventListener('click', () => {
    confirmEl.classList.add('is-hidden');
    formEl.classList.remove('is-hidden');
  });
}

function syncBodyModalLock() {
  const bookingOpen = document.getElementById('booking-modal')?.classList.contains('is-open');
  const walkthroughOpen = document.getElementById('walkthrough-modal')?.classList.contains('is-open');
  document.body.classList.toggle('is-modal-open', Boolean(bookingOpen || walkthroughOpen));
}

function closeMobileDrawerIfOpen() {
  const mobileDrawer = document.getElementById('mobile-drawer');
  const mobileBtn = document.getElementById('mobile-menu-btn');
  const iconOpen = document.getElementById('mobile-icon-menu');
  const iconClose = document.getElementById('mobile-icon-close');
  if (mobileDrawer?.classList.contains('is-open')) {
    mobileDrawer.classList.remove('is-open');
    mobileBtn?.setAttribute('aria-expanded', 'false');
    mobileBtn?.setAttribute('aria-label', 'Open navigation menu');
    iconOpen?.classList.remove('is-hidden');
    iconClose?.classList.add('is-hidden');
  }
}

function openBookingModal(spaceId, includeScooty = false) {
  closeMobileDrawerIfOpen();
  if (spaceId) state.modalSpaceId = spaceId;
  state.modalIncludeScooty = Boolean(includeScooty);
  const modal = document.getElementById('booking-modal');
  const formEl = document.getElementById('modal-form');
  const confirmEl = document.getElementById('booking-modal-confirm');

  document.getElementById('modal-space').value = state.modalSpaceId;
  document.getElementById('modal-checkin').value = state.checkIn;
  document.getElementById('modal-checkout').value = state.checkOut;
  document.getElementById('modal-guests').value = String(state.guests);
  const modalScootyEl = document.getElementById('modal-scooty-addon');
  if (modalScootyEl) modalScootyEl.checked = state.modalIncludeScooty;
  renderFieldErrors('modal', {});
  updateLiveTotal('modal');

  confirmEl.classList.add('is-hidden');
  formEl.classList.remove('is-hidden');
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  syncBodyModalLock();
}

function closeBookingModal() {
  const modal = document.getElementById('booking-modal');
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  syncBodyModalLock();
}

function initBookingModal() {
  const modal = document.getElementById('booking-modal');
  const formEl = document.getElementById('modal-form');
  const confirmEl = document.getElementById('booking-modal-confirm');

  document.getElementById('header-book-btn')?.addEventListener('click', () => openBookingModal());
  document.getElementById('featured-book-btn')?.addEventListener('click', () => {
    openBookingModal(STAY_SPACES[0].id);
  });
  document.getElementById('gather-book-btn')?.addEventListener('click', () => {
    openBookingModal('gathering-commons');
  });
  document.getElementById('footer-book-btn')?.addEventListener('click', () => openBookingModal());
  document.getElementById('booking-modal-close')?.addEventListener('click', closeBookingModal);

  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeBookingModal();
  });

  formEl?.addEventListener('input', () => updateLiveTotal('modal'));
  formEl?.addEventListener('change', () => updateLiveTotal('modal'));

  formEl?.addEventListener('submit', (e) => {
    e.preventDefault();
    const values = getFormValues('modal');
    const result = validateInquiryForm(values);
    if (!result.valid) {
      renderFieldErrors('modal', result.errors);
      return;
    }

    renderFieldErrors('modal', {});
    const ref = createBookingReference(values.fullName, values.checkIn);
    const space = STAY_SPACES.find((s) => s.id === values.spaceId) || STAY_SPACES[0];
    const nights = Math.max(1, calculateNights(values.checkIn, values.checkOut));
    const totalInr = estimateTotalWithScootyInr(space, nights, values.guests, values.includeScooty);
    const scootyText = values.includeScooty ? ' + Scooty Rental (₹400/day)' : '';

    document.getElementById('modal-confirm-ref').textContent = ref;
    document.getElementById('modal-confirm-summary').innerHTML =
      `We have prepared your direct stay request for <strong>${escapeHtml(space.name)}${escapeHtml(scootyText)}</strong> ` +
      `(${escapeHtml(values.checkIn)} to ${escapeHtml(values.checkOut)}, ${escapeHtml(
        values.guests
      )} ${values.guests === 1 ? 'guest' : 'guests'}) — estimated ` +
      `<strong class="tabular-nums">${escapeHtml(formatInr(totalInr))}</strong>.`;

    const waText = `Hello Pushkar Stays, my booking ref is ${ref} for ${space.name}${scootyText} (${values.checkIn} to ${values.checkOut}, ${values.guests} guests). Name: ${values.fullName}`;
    document.getElementById('modal-confirm-whatsapp').href =
      `https://wa.me/919151115183?text=${encodeURIComponent(waText)}`;

    formEl.classList.add('is-hidden');
    confirmEl.classList.remove('is-hidden');
  });
}

function renderWalkthroughSlide() {
  const slide = WALKTHROUGH_SLIDES[state.walkthroughIdx];
  const img = document.getElementById('walkthrough-image');
  const counter = document.getElementById('walkthrough-counter');
  const title = document.getElementById('walkthrough-title');
  const caption = document.getElementById('walkthrough-caption');

  if (img) {
    img.src = slide.image;
    img.alt = slide.title;
  }
  if (counter) {
    counter.textContent = `${state.walkthroughIdx + 1} / ${WALKTHROUGH_SLIDES.length} · Pushkar Stays Walkthrough`;
  }
  if (title) title.textContent = slide.title;
  if (caption) caption.textContent = slide.caption;

  document.querySelectorAll('#walkthrough-thumbs .walkthrough-thumb').forEach((thumb, idx) => {
    thumb.classList.toggle('is-active', idx === state.walkthroughIdx);
  });
}

function openWalkthroughModal() {
  closeMobileDrawerIfOpen();
  const modal = document.getElementById('walkthrough-modal');
  renderWalkthroughSlide();
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  syncBodyModalLock();
}

function closeWalkthroughModal() {
  const modal = document.getElementById('walkthrough-modal');
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  syncBodyModalLock();
}

function initWalkthroughModal() {
  const modal = document.getElementById('walkthrough-modal');
  const thumbsWrap = document.getElementById('walkthrough-thumbs');

  if (thumbsWrap) {
    thumbsWrap.innerHTML = WALKTHROUGH_SLIDES.map(
      (slide, idx) => `
        <button
          type="button"
          class="walkthrough-thumb${idx === 0 ? ' is-active' : ''}"
          data-slide-idx="${idx}"
          aria-label="View slide ${idx + 1}: ${escapeHtml(slide.title)}"
        >
          <img src="${escapeHtml(slide.image)}" alt="" />
        </button>
      `
    ).join('');

    thumbsWrap.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-slide-idx]');
      if (!btn) return;
      state.walkthroughIdx = Number(btn.dataset.slideIdx);
      renderWalkthroughSlide();
    });
  }

  document.getElementById('hero-walkthrough-btn')?.addEventListener('click', openWalkthroughModal);
  document.getElementById('bento-story-card')?.addEventListener('click', openWalkthroughModal);
  document.getElementById('walkthrough-close')?.addEventListener('click', (e) => {
    e.stopPropagation();
    closeWalkthroughModal();
  });

  document.getElementById('walkthrough-prev')?.addEventListener('click', (e) => {
    e.stopPropagation();
    state.walkthroughIdx =
      (state.walkthroughIdx - 1 + WALKTHROUGH_SLIDES.length) % WALKTHROUGH_SLIDES.length;
    renderWalkthroughSlide();
  });

  document.getElementById('walkthrough-next')?.addEventListener('click', (e) => {
    e.stopPropagation();
    state.walkthroughIdx = (state.walkthroughIdx + 1) % WALKTHROUGH_SLIDES.length;
    renderWalkthroughSlide();
  });

  // Mobile touch swipe support inside the walkthrough photo frame
  const mediaFrame = modal?.querySelector('.walkthrough-media-frame');
  let touchStartX = null;
  mediaFrame?.addEventListener(
    'touchstart',
    (e) => {
      if (e.target.closest('button')) return;
      touchStartX = e.changedTouches[0]?.clientX ?? null;
    },
    { passive: true }
  );
  mediaFrame?.addEventListener(
    'touchend',
    (e) => {
      if (touchStartX === null) return;
      const touchEndX = e.changedTouches[0]?.clientX ?? touchStartX;
      const dx = touchEndX - touchStartX;
      touchStartX = null;
      if (Math.abs(dx) > 40) {
        if (dx < 0) {
          state.walkthroughIdx = (state.walkthroughIdx + 1) % WALKTHROUGH_SLIDES.length;
        } else {
          state.walkthroughIdx =
            (state.walkthroughIdx - 1 + WALKTHROUGH_SLIDES.length) % WALKTHROUGH_SLIDES.length;
        }
        renderWalkthroughSlide();
      }
    },
    { passive: true }
  );

  document.getElementById('walkthrough-book-btn')?.addEventListener('click', () => {
    closeWalkthroughModal();
    openBookingModal();
  });

  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeWalkthroughModal();
  });
}

function initGlobalModalKeys() {
  window.addEventListener('keydown', (e) => {
    const bookingOpen = document.getElementById('booking-modal')?.classList.contains('is-open');
    const walkthroughOpen = document
      .getElementById('walkthrough-modal')
      ?.classList.contains('is-open');

    if (e.key === 'Escape') {
      if (bookingOpen) closeBookingModal();
      if (walkthroughOpen) closeWalkthroughModal();
    } else if (walkthroughOpen && e.key === 'ArrowRight') {
      state.walkthroughIdx = (state.walkthroughIdx + 1) % WALKTHROUGH_SLIDES.length;
      renderWalkthroughSlide();
    } else if (walkthroughOpen && e.key === 'ArrowLeft') {
      state.walkthroughIdx =
        (state.walkthroughIdx - 1 + WALKTHROUGH_SLIDES.length) % WALKTHROUGH_SLIDES.length;
      renderWalkthroughSlide();
    }
  });
}

function initFooterYear() {
  const el = document.getElementById('footer-year');
  if (el) el.textContent = String(new Date().getFullYear());
}

document.addEventListener('DOMContentLoaded', () => {
  revealObserver = createRevealObserver();
  populateSpaceSelects();
  initNavigationAndScroll();
  initHeroControls();
  initSpacesAndAttractionsControls();
  renderSpacesSection();
  renderAttractionsSection();
  initContactForm();
  initBookingModal();
  initWalkthroughModal();
  initGlobalModalKeys();
  initFooterYear();
  observeReveals(document);
});
