import { MENU_CATEGORIES, MENU_ITEMS } from './data.js';
import { filterMenuItems, formatInr, escapeHtml } from './logic.js';
import { ICONS } from './icons.js';
import { addToBag, subscribeCafe } from './store.js';

function initMenuPage() {
  const tabsEl = document.getElementById('menu-tabs');
  const groupsEl = document.getElementById('menu-groups');
  const searchInput = document.getElementById('menu-search');
  const vegBtn = document.getElementById('veg-only-btn');
  const shortlistLabel = document.getElementById('shortlist-btn-label');

  if (!tabsEl || !groupsEl) return;

  let selectedCategory = 'all';
  let searchQuery = '';
  let vegOnly = false;
  let justAddedId = null;
  let addedTimer = null;

  const itemById = new Map(MENU_ITEMS.map((item) => [item.id, item]));

  const renderTabs = () => {
    const tabs = [{ id: 'all', label: 'all dishes' }, ...MENU_CATEGORIES];
    tabsEl.innerHTML = tabs
      .map((cat) => {
        const active = selectedCategory === cat.id;
        return `
          <button
            type="button"
            role="tab"
            aria-selected="${active}"
            data-category-tab="${escapeHtml(cat.id)}"
            class="menu-tab${active ? ' is-active' : ''}"
          >
            ${escapeHtml(cat.label)}
          </button>
        `;
      })
      .join('');
  };

  const renderMenuGroups = () => {
    const filtered = filterMenuItems(MENU_ITEMS, selectedCategory, searchQuery, vegOnly);
    const activeCats =
      selectedCategory === 'all'
        ? MENU_CATEGORIES
        : MENU_CATEGORIES.filter((c) => c.id === selectedCategory);

    const groups = activeCats
      .map((cat) => ({
        ...cat,
        items: filtered.filter((item) => item.category === cat.id),
      }))
      .filter((group) => group.items.length > 0);

    if (groups.length === 0) {
      groupsEl.innerHTML = `
        <div class="menu-empty">
          <p class="menu-empty__title">no matching dishes found</p>
          <p class="menu-empty__text">Try clearing your search or switching back to all dishes.</p>
          <button type="button" class="menu-empty__btn" id="menu-reset-filters">Reset Filters</button>
        </div>
      `;
      document.getElementById('menu-reset-filters')?.addEventListener('click', () => {
        selectedCategory = 'all';
        searchQuery = '';
        vegOnly = false;
        if (searchInput) searchInput.value = '';
        vegBtn?.classList.remove('is-active');
        vegBtn?.setAttribute('aria-pressed', 'false');
        renderTabs();
        renderMenuGroups();
      });
      return;
    }

    groupsEl.innerHTML = groups
      .map(
        (group) => `
        <div id="${escapeHtml(group.id)}" class="menu-group">
          <div class="menu-group__head">
            <h2 class="menu-group__title">${escapeHtml(group.label)}</h2>
            <p class="menu-group__tagline">${escapeHtml(group.tagline)}</p>
          </div>
          <div class="menu-grid">
            ${group.items
              .map((item) => {
                const isAdded = justAddedId === item.id;
                const dietClass =
                  item.dietary === 'Non-Veg' ? 'dish-card__dietary--nonveg' : 'dish-card__dietary--veg';
                return `
                  <article class="dish-card">
                    <div>
                      <div class="dish-card__media">
                        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" loading="lazy" />
                      </div>
                      <div class="dish-card__top">
                        <h3 class="dish-card__name">${escapeHtml(item.name)}</h3>
                        <span class="dish-card__price tabular-nums">${formatInr(item.price)}</span>
                      </div>
                      <div class="dish-card__badges">
                        <span class="${dietClass}">${escapeHtml(item.dietary)}</span>
                        ${
                          item.signature
                            ? `<span aria-hidden="true">·</span><span class="dish-card__signature">House Signature</span>`
                            : ''
                        }
                      </div>
                      <p class="dish-card__desc">${escapeHtml(item.description)}</p>
                      ${item.notes ? `<p class="dish-card__notes">${escapeHtml(item.notes)}</p>` : ''}
                    </div>
                    <div class="dish-card__actions">
                      <button
                        type="button"
                        data-add-item="${escapeHtml(item.id)}"
                        aria-label="Add ${escapeHtml(item.name)} to shortlist"
                        class="add-shortlist-btn${isAdded ? ' is-added' : ''}"
                      >
                        ${isAdded ? `${ICONS.check(14, 1.8)} Added` : `${ICONS.plus(14, 1.6)} Add to Shortlist`}
                      </button>
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>
        </div>
      `
      )
      .join('');
  };

  tabsEl.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-category-tab]') : null;
    if (!btn) return;
    selectedCategory = btn.getAttribute('data-category-tab') || 'all';
    renderTabs();
    renderMenuGroups();
  });

  searchInput?.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderMenuGroups();
  });

  vegBtn?.addEventListener('click', () => {
    vegOnly = !vegOnly;
    vegBtn.classList.toggle('is-active', vegOnly);
    vegBtn.setAttribute('aria-pressed', String(vegOnly));
    renderMenuGroups();
  });

  groupsEl.addEventListener('click', (e) => {
    const btn = e.target instanceof Element ? e.target.closest('[data-add-item]') : null;
    if (!btn) return;
    const item = itemById.get(btn.getAttribute('data-add-item'));
    if (!item) return;

    addToBag(item);
    justAddedId = item.id;
    renderMenuGroups();

    if (addedTimer) window.clearTimeout(addedTimer);
    addedTimer = window.setTimeout(() => {
      if (justAddedId === item.id) {
        justAddedId = null;
        renderMenuGroups();
      }
    }, 1100);
  });

  subscribeCafe(({ totalItems, subtotal }) => {
    if (!shortlistLabel) return;
    shortlistLabel.textContent =
      totalItems > 0 ? `Shortlist (${totalItems}) · ${formatInr(subtotal)}` : `Shortlist (0)`;
  });

  renderTabs();
  renderMenuGroups();

  // Support deep links like menu.html#starters or menu.html#beverages
  const hash = window.location.hash.replace(/^#/, '');
  if (hash) {
    const targetSection = document.getElementById(hash);
    if (targetSection) {
      requestAnimationFrame(() => targetSection.scrollIntoView({ behavior: 'smooth' }));
    }
  }
}

document.addEventListener('DOMContentLoaded', initMenuPage);
