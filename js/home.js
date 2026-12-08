import { CAROUSEL_DISHES, GALLERY_PHOTOS, BUSINESS_INFO } from './data.js';
import { wrapCarouselIndex, formatSlideNumber, formatInr, escapeHtml } from './logic.js';
import { ICONS } from './icons.js';

function initHeroCrossfade() {
  const slides = Array.from(document.querySelectorAll('[data-hero-slide]'));
  const dots = Array.from(document.querySelectorAll('[data-hero-dot]'));
  if (slides.length === 0) return;

  let active = 0;
  let timer = null;

  const setFrame = (nextIdx) => {
    active = wrapCarouselIndex(nextIdx, slides.length);
    slides.forEach((slide, i) => slide.classList.toggle('is-active', i === active));
    dots.forEach((dot, i) => {
      dot.classList.toggle('is-active', i === active);
      dot.setAttribute('aria-selected', String(i === active));
    });
  };

  const restartTimer = () => {
    if (timer) window.clearInterval(timer);
    timer = window.setInterval(() => setFrame(active + 1), 6500);
  };

  dots.forEach((dot, i) => {
    dot.addEventListener('click', () => {
      setFrame(i);
      restartTimer();
    });
  });

  restartTimer();
}

function initScrollRevealStatement() {
  const section = document.getElementById('story-statement');
  if (!section) return;
  const words = Array.from(section.querySelectorAll('.reveal-word'));
  if (words.length === 0) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    words.forEach((w) => {
      w.style.opacity = '1';
    });
    return;
  }

  let rafPending = false;
  const update = () => {
    rafPending = false;
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight || 900;
    const startY = vh * 0.88;
    const endY = vh * 0.45 - rect.height;
    const progress = Math.max(0, Math.min(1, (startY - rect.top) / (startY - endY || 1)));

    const total = words.length;
    words.forEach((word, index) => {
      const start = (index / total) * 0.72;
      const end = Math.min(1, start + 0.24);
      const local = Math.max(0, Math.min(1, (progress - start) / (end - start || 1)));
      const opacity = 0.22 + local * 0.78;
      word.style.opacity = opacity.toFixed(3);
    });
  };

  const onScroll = () => {
    if (!rafPending) {
      rafPending = true;
      window.requestAnimationFrame(update);
    }
  };

  update();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
}

function initDishCarousel() {
  const section = document.getElementById('dish-carousel');
  if (!section) return;

  const prevPeekBtn = document.getElementById('carousel-peek-prev');
  const nextPeekBtn = document.getElementById('carousel-peek-next');
  const prevPeekImg = prevPeekBtn?.querySelector('img');
  const nextPeekImg = nextPeekBtn?.querySelector('img');
  const plateEl = document.getElementById('carousel-plate');
  const plateImg = plateEl?.querySelector('img');
  const metaEl = document.getElementById('carousel-meta');
  const titleEl = document.getElementById('carousel-title');
  const subEl = document.getElementById('carousel-subtitle');
  const priceEl = document.getElementById('carousel-price');
  const linkEl = document.getElementById('carousel-link');
  const indexEl = document.getElementById('carousel-current-index');
  const totalEl = document.getElementById('carousel-total-index');
  const progressFill = document.getElementById('carousel-progress-fill');
  const prevBtn = document.getElementById('carousel-prev-btn');
  const nextBtn = document.getElementById('carousel-next-btn');

  const total = CAROUSEL_DISHES.length;
  let activeIndex = 0;
  let animating = false;

  if (totalEl) totalEl.textContent = formatSlideNumber(total);

  const applyDish = (idx) => {
    const prevDish = CAROUSEL_DISHES[wrapCarouselIndex(idx - 1, total)];
    const currentDish = CAROUSEL_DISHES[idx];
    const nextDish = CAROUSEL_DISHES[wrapCarouselIndex(idx + 1, total)];

    if (prevPeekImg) {
      prevPeekImg.src = prevDish.image;
      prevPeekImg.alt = prevDish.title;
    }
    if (prevPeekBtn) {
      prevPeekBtn.setAttribute('aria-label', `View previous dish: ${prevDish.title}`);
    }

    if (nextPeekImg) {
      nextPeekImg.src = nextDish.image;
      nextPeekImg.alt = nextDish.title;
    }
    if (nextPeekBtn) {
      nextPeekBtn.setAttribute('aria-label', `View next dish: ${nextDish.title}`);
    }

    if (plateImg) {
      plateImg.src = currentDish.image;
      plateImg.alt = currentDish.title;
    }
    if (titleEl) titleEl.textContent = currentDish.title;
    if (subEl) subEl.textContent = currentDish.subtitle;
    if (priceEl) priceEl.textContent = formatInr(currentDish.price);
    if (linkEl) linkEl.setAttribute('href', `menu.html#${currentDish.menuCategory}`);
    if (indexEl) indexEl.textContent = formatSlideNumber(idx + 1);
    if (progressFill) progressFill.style.width = `${((idx + 1) / total) * 100}%`;
  };

  const transitionTo = (direction) => {
    if (animating) return;
    animating = true;
    activeIndex = wrapCarouselIndex(activeIndex + direction, total);

    const leaveClass = direction > 0 ? 'is-leaving-next' : 'is-leaving-prev';
    const enterClass = direction > 0 ? 'is-entering-next' : 'is-entering-prev';

    plateEl?.classList.add(leaveClass);
    metaEl?.classList.add('is-transitioning');

    window.setTimeout(() => {
      applyDish(activeIndex);
      plateEl?.classList.remove(leaveClass);
      plateEl?.classList.add(enterClass);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          plateEl?.classList.remove(enterClass);
          metaEl?.classList.remove('is-transitioning');
          animating = false;
        });
      });
    }, 180);
  };

  applyDish(0);

  prevBtn?.addEventListener('click', () => transitionTo(-1));
  nextBtn?.addEventListener('click', () => transitionTo(1));
  prevPeekBtn?.addEventListener('click', () => transitionTo(-1));
  nextPeekBtn?.addEventListener('click', () => transitionTo(1));

  window.addEventListener('keydown', (e) => {
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement ||
      e.target instanceof HTMLSelectElement
    ) {
      return;
    }
    if (e.key === 'ArrowRight') transitionTo(1);
    if (e.key === 'ArrowLeft') transitionTo(-1);
  });
}

function initEatSipHover() {
  const cards = document.querySelectorAll('[data-eatsip-card]');
  cards.forEach((card) => {
    const medallion = card.querySelector('.eatsip-medallion');
    if (!medallion) return;

    const setHover = (hovered) => {
      card.classList.toggle('is-hovered', hovered);
      if (!hovered) {
        medallion.style.transform = 'translate3d(0px, 0px, 0) scale(0.72)';
      } else {
        medallion.style.transform = 'translate3d(0px, 0px, 0) scale(1)';
      }
    };

    card.addEventListener('mouseenter', () => setHover(true));
    card.addEventListener('mouseleave', () => setHover(false));
    card.addEventListener('focus', () => setHover(true));
    card.addEventListener('blur', () => setHover(false));
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width - 0.5;
      const relY = (e.clientY - rect.top) / rect.height - 0.5;
      const dx = (relX * 26).toFixed(1);
      const dy = (relY * 22).toFixed(1);
      medallion.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1)`;
    });
  });
}

function initGallery() {
  const section = document.getElementById('gallery');
  if (!section) return;

  // Parallax columns on scroll
  const slowCol = section.querySelector('[data-parallax-slow]');
  const fastCol = section.querySelector('[data-parallax-fast]');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!prefersReduced && (slowCol || fastCol)) {
    let rafPending = false;
    const updateParallax = () => {
      rafPending = false;
      if (window.innerWidth < 768) {
        if (slowCol) slowCol.style.transform = '';
        if (fastCol) fastCol.style.transform = '';
        return;
      }
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight || 900;
      const progress = Math.max(0, Math.min(1, (vh - rect.top) / (vh + rect.height || 1)));
      if (slowCol) {
        const y = 32 - progress * 64;
        slowCol.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      }
      if (fastCol) {
        const y = -24 + progress * 62;
        fastCol.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      }
    };
    const onScroll = () => {
      if (!rafPending) {
        rafPending = true;
        window.requestAnimationFrame(updateParallax);
      }
    };
    updateParallax();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
  }

  // Reveal mid-gallery editorial title on scroll
  const interludeTitle = section.querySelector('.gallery-interlude__title');
  if (interludeTitle) {
    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              interludeTitle.classList.add('is-visible');
              obs.disconnect();
            }
          });
        },
        { threshold: 0.35 }
      );
      obs.observe(interludeTitle);
    } else {
      interludeTitle.classList.add('is-visible');
    }
  }

  // Load More expandable gallery photos
  const extraContainer = document.getElementById('gallery-extra');
  const moreWrap = document.getElementById('gallery-more-wrap');
  const loadMoreBtn = document.getElementById('gallery-load-more');

  loadMoreBtn?.addEventListener('click', () => {
    if (!extraContainer) return;
    const extraPhotos = GALLERY_PHOTOS.slice(12);
    extraContainer.innerHTML = extraPhotos
      .map(
        (photo) => `
          <button
            type="button"
            class="collage-card"
            data-photo-id="${escapeHtml(photo.id)}"
            aria-label="Inspect photo: ${escapeHtml(photo.caption)}"
          >
            <div class="collage-card__frame aspect-4-3">
              <img src="${escapeHtml(photo.src)}" alt="${escapeHtml(photo.alt)}" loading="lazy" />
              <div class="collage-card__overlay">
                <span class="collage-card__caption">${escapeHtml(photo.caption)}</span>
              </div>
            </div>
          </button>
        `
      )
      .join('');
    extraContainer.hidden = false;

    if (moreWrap) {
      moreWrap.innerHTML = `
        <a
          href="${BUSINESS_INFO.instagramUrl}"
          target="_blank"
          rel="noopener noreferrer"
          class="gallery-more__btn"
        >
          ${ICONS.instagram(24, 1.4)}
          <span class="gallery-more__label">Follow on Instagram</span>
          <span class="gallery-more__dots" aria-hidden="true">
            <span class="gallery-more__dot"></span>
            <span class="gallery-more__dot"></span>
            <span class="gallery-more__dot"></span>
          </span>
        </a>
      `;
    }
  });

  // Lightbox modal
  const lightbox = document.getElementById('gallery-lightbox');
  const lightboxDialog = lightbox?.querySelector('.lightbox-dialog');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxZone = document.getElementById('lightbox-zone');
  const lightboxClose = document.getElementById('lightbox-close');

  const photoMap = new Map(GALLERY_PHOTOS.map((p) => [p.id, p]));

  const openLightbox = (photo) => {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = photo.src;
    lightboxImg.alt = photo.alt;
    if (lightboxCaption) lightboxCaption.textContent = photo.caption;
    if (lightboxZone) lightboxZone.textContent = `Lush Garden & Cafe · ${photo.zone}`;
    lightbox.setAttribute('aria-label', photo.caption);
    lightbox.hidden = false;
    document.body.classList.add('no-scroll');
  };

  const closeLightbox = () => {
    if (!lightbox) return;
    lightbox.hidden = true;
    document.body.classList.remove('no-scroll');
  };

  section.addEventListener('click', (e) => {
    const target = e.target instanceof Element ? e.target.closest('[data-photo-id]') : null;
    if (!target) return;
    const photo = photoMap.get(target.getAttribute('data-photo-id'));
    if (photo) openLightbox(photo);
  });

  lightboxClose?.addEventListener('click', closeLightbox);
  lightbox?.addEventListener('click', closeLightbox);
  lightboxDialog?.addEventListener('click', (e) => e.stopPropagation());

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox && !lightbox.hidden) {
      closeLightbox();
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initHeroCrossfade();
  initScrollRevealStatement();
  initDishCarousel();
  initEatSipHover();
  initGallery();
});
