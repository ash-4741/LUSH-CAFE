import { BUSINESS_INFO, SEATING_ZONES, TIME_SLOTS } from './data.js';
import {
  formatInr,
  validateReservation,
  createBookingReference,
  escapeHtml,
} from './logic.js';
import { ICONS } from './icons.js';
import {
  getCafeState,
  subscribeCafe,
  openReservation,
  closeReservation,
  saveReservation,
  openBag,
  closeBag,
  updateBagQty,
  clearBag,
} from './store.js';

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function initHeaderAndMobileMenu() {
  const header = document.getElementById('site-header');
  const brand = document.getElementById('header-brand');
  const isHomeHeader = header?.classList.contains('site-header--home');

  const updateScroll = () => {
    if (!header) return;
    const scrolled = window.scrollY > 60;
    header.classList.toggle('is-scrolled', scrolled);
    if (brand) {
      brand.classList.toggle('brand-wordmark--compact', scrolled);
      if (isHomeHeader) {
        brand.classList.toggle('brand-wordmark--light', !scrolled);
        brand.classList.toggle('brand-wordmark--sage', scrolled);
      }
    }
  };

  updateScroll();
  window.addEventListener('scroll', updateScroll, { passive: true });

  const mobileTrigger = document.getElementById('mobile-menu-open');
  const mobileOverlay = document.getElementById('mobile-overlay');
  const mobileClose = document.getElementById('mobile-menu-close');

  const setMobileOpen = (open) => {
    if (!mobileOverlay || !mobileTrigger) return;
    mobileOverlay.hidden = !open;
    mobileTrigger.setAttribute('aria-expanded', String(open));
    if (open) {
      requestAnimationFrame(() => mobileOverlay.classList.add('is-open'));
      document.body.classList.add('no-scroll');
    } else {
      mobileOverlay.classList.remove('is-open');
      document.body.classList.remove('no-scroll');
    }
  };

  mobileTrigger?.addEventListener('click', () => setMobileOpen(true));
  mobileClose?.addEventListener('click', () => setMobileOpen(false));

  mobileOverlay?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setMobileOpen(false));
  });

  mobileOverlay?.querySelector('[data-open-reservation]')?.addEventListener('click', () => {
    setMobileOpen(false);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileOverlay && !mobileOverlay.hidden) {
      setMobileOpen(false);
    }
  });
}

function initReservationModal() {
  const modal = document.getElementById('reservation-modal');
  if (!modal) return;

  const panel = modal.querySelector('.modal-panel');
  const closeBtn = modal.querySelector('[data-close-reservation]');
  const body = document.getElementById('reservation-modal-body');

  let formState = {
    name: '',
    phone: '',
    date: getTodayIso(),
    time: '7:30 PM',
    guests: 2,
    seating: SEATING_ZONES[0],
    notes: '',
  };
  let errors = {};
  let confirmed = null;

  const render = () => {
    const { latestReservation } = getCafeState();

    if (confirmed) {
      const firstName = escapeHtml(confirmed.name.split(' ')[0]);
      body.innerHTML = `
        <div class="res-confirmed" data-testid="reservation-confirmed">
          <div class="res-confirmed__badge">${ICONS.check(28, 1.8)}</div>
          <div>
            <p class="res-confirmed__kicker">Reservation Confirmed</p>
            <h3 class="res-confirmed__heading">we look forward to hosting you, ${firstName}</h3>
            <p class="res-confirmed__ref tabular-nums">
              Booking Reference: <strong style="color:#000000;font-weight:600">${escapeHtml(confirmed.reference)}</strong>
            </p>
          </div>

          <div class="res-confirmed__summary">
            <div>
              <span class="res-confirmed__label">Date &amp; Time</span>
              <span class="tabular-nums" style="font-weight:500">${escapeHtml(confirmed.date)} · ${escapeHtml(confirmed.time)}</span>
            </div>
            <div>
              <span class="res-confirmed__label">Party Size</span>
              <span class="tabular-nums" style="font-weight:500">${confirmed.guests} ${confirmed.guests === 1 ? 'Guest' : 'Guests'}</span>
            </div>
            <div class="res-confirmed__full">
              <span class="res-confirmed__label">Seating Preference</span>
              <span style="font-weight:500">${escapeHtml(confirmed.seating)}</span>
            </div>
          </div>

          <p class="res-hours-hint">
            Need to adjust your table? Call us directly at
            <a href="${BUSINESS_INFO.phoneHref}" style="text-decoration:underline;color:#000000">${BUSINESS_INFO.phoneDisplay}</a>.
          </p>

          <div class="res-confirmed__actions">
            <button type="button" class="btn-pill-dark" data-res-done>Done</button>
            <button type="button" class="btn-pill-outline" data-res-another>Book Another</button>
          </div>
        </div>
      `;

      body.querySelector('[data-res-done]')?.addEventListener('click', handleClose);
      body.querySelector('[data-res-another]')?.addEventListener('click', () => {
        confirmed = null;
        formState = { ...formState, name: '', phone: '', notes: '' };
        errors = {};
        render();
      });
      return;
    }

    const lastBanner = latestReservation
      ? `
        <div class="res-last-banner">
          <span>Last confirmed: <strong>${escapeHtml(latestReservation.reference)}</strong> (${escapeHtml(latestReservation.date)} · ${escapeHtml(latestReservation.time)})</span>
          <button type="button" class="res-last-banner__btn" data-view-last-booking>View</button>
        </div>
      `
      : '';

    const timeOptions = TIME_SLOTS.map(
      (slot) =>
        `<option value="${escapeHtml(slot)}"${formState.time === slot ? ' selected' : ''}>${escapeHtml(slot)}</option>`
    ).join('');

    const guestOptions = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16]
      .map(
        (n) =>
          `<option value="${n}"${formState.guests === n ? ' selected' : ''}>${n} ${n === 1 ? 'Guest' : 'Guests'}</option>`
      )
      .join('');

    const seatingButtons = SEATING_ZONES.map(
      (zone) => `
        <button
          type="button"
          class="seating-btn${formState.seating === zone ? ' is-active' : ''}"
          data-seating-zone="${escapeHtml(zone)}"
        >
          ${escapeHtml(zone)}
        </button>
      `
    ).join('');

    body.innerHTML = `
      ${lastBanner}
      <form id="reservation-form" class="res-form" novalidate>
        <div class="res-grid-2">
          <div>
            <label for="res-name" class="res-label">Full Name</label>
            <input id="res-name" type="text" class="res-input" value="${escapeHtml(formState.name)}" placeholder="Aarav Verma" />
            ${errors.name ? `<p role="alert" class="res-error">${escapeHtml(errors.name)}</p>` : ''}
          </div>
          <div>
            <label for="res-phone" class="res-label">Phone Number</label>
            <input id="res-phone" type="tel" class="res-input tabular-nums" value="${escapeHtml(formState.phone)}" placeholder="+91 98390 12345" />
            ${errors.phone ? `<p role="alert" class="res-error">${escapeHtml(errors.phone)}</p>` : ''}
          </div>
        </div>

        <div class="res-grid-3">
          <div>
            <label for="res-date" class="res-label">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/></svg>
              Date
            </label>
            <input id="res-date" type="date" class="res-input tabular-nums" value="${escapeHtml(formState.date)}" />
            ${errors.date ? `<p role="alert" class="res-error">${escapeHtml(errors.date)}</p>` : ''}
          </div>
          <div>
            <label for="res-time" class="res-label">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              Time
            </label>
            <select id="res-time" class="res-input tabular-nums">${timeOptions}</select>
          </div>
          <div>
            <label for="res-guests" class="res-label">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              Guests
            </label>
            <select id="res-guests" class="res-input tabular-nums">${guestOptions}</select>
          </div>
        </div>

        <div>
          <span class="res-label">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>
            Seating Area
          </span>
          <div class="seating-grid">${seatingButtons}</div>
        </div>

        <div>
          <label for="res-notes" class="res-label">Special Occasion or Note (Optional)</label>
          <textarea id="res-notes" rows="2" class="res-input" placeholder="Anniversary table near the lawn lights, birthday cake...">${escapeHtml(formState.notes)}</textarea>
        </div>

        <div class="res-submit-row">
          <span class="res-hours-hint">Open Daily · 1:00 PM – 12:30 AM</span>
          <button type="submit" class="btn-pill-dark">Confirm Reservation</button>
        </div>
      </form>
    `;

    body.querySelector('[data-view-last-booking]')?.addEventListener('click', () => {
      confirmed = latestReservation;
      render();
    });

    body.querySelectorAll('[data-seating-zone]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncInputs();
        formState.seating = btn.getAttribute('data-seating-zone') || SEATING_ZONES[0];
        body.querySelectorAll('[data-seating-zone]').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
        });
      });
    });

    const formEl = body.querySelector('#reservation-form');
    formEl?.addEventListener('submit', (e) => {
      e.preventDefault();
      syncInputs();
      const result = validateReservation(formState);
      if (!result.valid) {
        errors = result.errors;
        render();
        return;
      }
      const reference = createBookingReference(formState.name, formState.phone, formState.date);
      const booking = {
        ...formState,
        name: formState.name.trim(),
        phone: formState.phone.trim(),
        reference,
        createdAt: new Date().toISOString(),
      };
      saveReservation(booking);
      confirmed = booking;
      errors = {};
      render();
    });
  };

  const syncInputs = () => {
    const nameEl = body.querySelector('#res-name');
    const phoneEl = body.querySelector('#res-phone');
    const dateEl = body.querySelector('#res-date');
    const timeEl = body.querySelector('#res-time');
    const guestsEl = body.querySelector('#res-guests');
    const notesEl = body.querySelector('#res-notes');
    if (nameEl) formState.name = nameEl.value;
    if (phoneEl) formState.phone = phoneEl.value;
    if (dateEl) formState.date = dateEl.value;
    if (timeEl) formState.time = timeEl.value;
    if (guestsEl) formState.guests = Number(guestsEl.value);
    if (notesEl) formState.notes = notesEl.value;
  };

  const handleClose = () => {
    errors = {};
    closeReservation();
  };

  closeBtn?.addEventListener('click', handleClose);
  modal.addEventListener('click', handleClose);
  panel?.addEventListener('click', (e) => e.stopPropagation());

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) {
      handleClose();
    }
  });

  subscribeCafe(({ reservationOpen }) => {
    const wasHidden = modal.hidden;
    modal.hidden = !reservationOpen;
    if (reservationOpen && wasHidden) {
      render();
      document.body.classList.add('no-scroll');
    } else if (!reservationOpen && !wasHidden) {
      document.body.classList.remove('no-scroll');
    }
  });
}

function initShortlistDrawer() {
  const drawer = document.getElementById('shortlist-drawer');
  if (!drawer) return;

  const panel = drawer.querySelector('.drawer-panel');
  const closeBtn = drawer.querySelector('[data-close-bag]');
  const body = document.getElementById('shortlist-drawer-body');
  const foot = document.getElementById('shortlist-drawer-foot');

  const renderDrawer = ({ bagEntries, totalItems, subtotal }) => {
    if (bagEntries.length === 0) {
      body.innerHTML = `
        <div class="drawer-empty">
          <p class="drawer-empty__title">your shortlist is empty</p>
          <p class="drawer-empty__sub">Add dishes from our menu to plan your evening order or estimate your table bill.</p>
        </div>
      `;
      foot.hidden = true;
      foot.innerHTML = '';
      return;
    }

    body.innerHTML = `
      <ul>
        ${bagEntries
          .map(
            ({ item, quantity }) => `
            <li class="drawer-item">
              <div class="drawer-item__img">
                <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy" />
              </div>
              <div class="drawer-item__info">
                <p class="drawer-item__name">${escapeHtml(item.name)}</p>
                <p class="drawer-item__price tabular-nums">${formatInr(item.price)}</p>
              </div>
              <div class="drawer-qty">
                <button type="button" class="drawer-qty__btn" data-qty-dec="${escapeHtml(item.id)}" aria-label="Decrease quantity of ${escapeHtml(item.name)}">
                  ${ICONS.minus(14, 1.8)}
                </button>
                <span class="drawer-qty__num tabular-nums">${quantity}</span>
                <button type="button" class="drawer-qty__btn" data-qty-inc="${escapeHtml(item.id)}" aria-label="Increase quantity of ${escapeHtml(item.name)}">
                  ${ICONS.plus(14, 1.8)}
                </button>
              </div>
            </li>
          `
          )
          .join('')}
      </ul>
    `;

    body.querySelectorAll('[data-qty-dec]').forEach((btn) => {
      btn.addEventListener('click', () => updateBagQty(btn.getAttribute('data-qty-dec'), -1));
    });
    body.querySelectorAll('[data-qty-inc]').forEach((btn) => {
      btn.addEventListener('click', () => updateBagQty(btn.getAttribute('data-qty-inc'), 1));
    });

    foot.hidden = false;
    foot.innerHTML = `
      <div class="drawer-total-row">
        <span class="drawer-total-label">Estimated Total (${totalItems} ${totalItems === 1 ? 'dish' : 'dishes'})</span>
        <span class="drawer-total-amount tabular-nums" data-testid="bag-subtotal">${formatInr(subtotal)}</span>
      </div>
      <div class="drawer-foot__actions">
        <button type="button" class="btn-pill-dark" data-drawer-reserve>Reserve Table</button>
        <button type="button" class="btn-pill-outline" data-drawer-clear style="padding:0.875rem 1rem;font-size:11px;letter-spacing:1.5px">Clear</button>
      </div>
    `;

    foot.querySelector('[data-drawer-reserve]')?.addEventListener('click', () => {
      closeBag();
      openReservation();
    });
    foot.querySelector('[data-drawer-clear]')?.addEventListener('click', () => clearBag());
  };

  closeBtn?.addEventListener('click', closeBag);
  drawer.addEventListener('click', closeBag);
  panel?.addEventListener('click', (e) => e.stopPropagation());

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !drawer.hidden) {
      closeBag();
    }
  });

  subscribeCafe((snapshot) => {
    const wasHidden = drawer.hidden;
    drawer.hidden = !snapshot.bagOpen;
    renderDrawer(snapshot);
    if (snapshot.bagOpen && wasHidden) {
      document.body.classList.add('no-scroll');
    } else if (!snapshot.bagOpen && !wasHidden) {
      document.body.classList.remove('no-scroll');
    }
  });
}

function initGlobalTriggers() {
  document.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target : null;
    if (!target) return;

    if (target.closest('[data-open-reservation]')) {
      openReservation();
      return;
    }

    if (target.closest('[data-open-bag]')) {
      openBag();
    }
  });

  const yearEl = document.getElementById('footer-year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initHeaderAndMobileMenu();
  initReservationModal();
  initShortlistDrawer();
  initGlobalTriggers();
});
