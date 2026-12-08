import { validateContactInquiry, escapeHtml } from './logic.js';
import { ICONS } from './icons.js';

function initContactForm() {
  const container = document.getElementById('contact-form-container');
  if (!container) return;

  let formState = { name: '', email: '', message: '' };
  let errors = {};
  let submittedName = null;

  const render = () => {
    if (submittedName) {
      const firstName = escapeHtml(submittedName.split(' ')[0]);
      container.innerHTML = `
        <div class="contact-confirmed" data-testid="contact-confirmed">
          <div class="contact-confirmed__icon">${ICONS.check(28, 1.8)}</div>
          <h3 class="contact-confirmed__title">thank you, ${firstName}</h3>
          <p class="contact-confirmed__text">
            Your note has been received by our Harsh Nagar hospitality desk. We'll reply shortly,
            or you can reach us immediately at +91 80097 75533.
          </p>
          <button type="button" class="contact-confirmed__btn" id="contact-reset-btn">
            Send Another Message
          </button>
        </div>
      `;
      document.getElementById('contact-reset-btn')?.addEventListener('click', () => {
        submittedName = null;
        errors = {};
        render();
      });
      return;
    }

    container.innerHTML = `
      <form id="contact-inquiry-form" class="contact-form" novalidate>
        <div class="contact-form__row">
          <div>
            <label for="contact-name" class="contact-label">Name</label>
            <input
              id="contact-name"
              type="text"
              class="contact-input"
              value="${escapeHtml(formState.name)}"
              placeholder="Your full name"
            />
            ${errors.name ? `<p role="alert" class="contact-error">${escapeHtml(errors.name)}</p>` : ''}
          </div>
          <div>
            <label for="contact-email" class="contact-label">Email</label>
            <input
              id="contact-email"
              type="email"
              class="contact-input"
              value="${escapeHtml(formState.email)}"
              placeholder="you@example.com"
            />
            ${errors.email ? `<p role="alert" class="contact-error">${escapeHtml(errors.email)}</p>` : ''}
          </div>
        </div>

        <div>
          <label for="contact-message" class="contact-label">Comments / Events details</label>
          <textarea
            id="contact-message"
            rows="3"
            class="contact-input"
            placeholder="Tell us about your gathering, preferred date, or question..."
          >${escapeHtml(formState.message)}</textarea>
          ${errors.message ? `<p role="alert" class="contact-error">${escapeHtml(errors.message)}</p>` : ''}
        </div>

        <div class="contact-submit-wrap">
          <button
            type="submit"
            class="circular-cta circular-cta--light"
            aria-label="Submit contact inquiry"
          >
            <span class="circular-cta__inner">
              <span class="circular-cta__outer-ring animate-slow-orbit" aria-hidden="true"></span>
              <span class="circular-cta__inner-ring animate-reverse-orbit" aria-hidden="true"></span>
              <span class="circular-cta__halo" aria-hidden="true"></span>
              <span class="circular-cta__viewport">
                <span class="circular-cta__track">
                  <span class="circular-cta__slot"><span>SUBMIT</span></span>
                  <span class="circular-cta__slot" aria-hidden="true"><span>SUBMIT</span></span>
                </span>
              </span>
            </span>
          </button>
        </div>
      </form>
    `;

    const formEl = document.getElementById('contact-inquiry-form');
    formEl?.addEventListener('submit', (e) => {
      e.preventDefault();
      formState = {
        name: document.getElementById('contact-name')?.value || '',
        email: document.getElementById('contact-email')?.value || '',
        message: document.getElementById('contact-message')?.value || '',
      };

      const res = validateContactInquiry(formState);
      if (!res.valid) {
        errors = res.errors;
        render();
        return;
      }

      errors = {};
      submittedName = formState.name.trim();
      formState = { name: '', email: '', message: '' };
      render();
    });
  };

  render();
}

document.addEventListener('DOMContentLoaded', initContactForm);
