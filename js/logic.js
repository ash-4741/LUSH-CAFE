/**
 * Pure decoupled business logic for Lush Garden & Cafe (zero dependencies).
 */

export function wrapCarouselIndex(index, total) {
  if (total <= 0) return 0;
  return ((index % total) + total) % total;
}

export function formatSlideNumber(oneBasedIndex) {
  const clamped = Math.max(0, Math.floor(oneBasedIndex));
  return clamped < 10 ? `0${clamped}` : String(clamped);
}

export function filterMenuItems(items, category, searchQuery, vegOnly = false) {
  const normalizedQuery = (searchQuery || '').trim().toLowerCase();
  return items.filter((item) => {
    if (category !== 'all' && item.category !== category) {
      return false;
    }
    if (vegOnly && item.dietary === 'Non-Veg') {
      return false;
    }
    if (!normalizedQuery) return true;
    return (
      item.name.toLowerCase().includes(normalizedQuery) ||
      item.description.toLowerCase().includes(normalizedQuery) ||
      (item.notes ? item.notes.toLowerCase().includes(normalizedQuery) : false)
    );
  });
}

export function calculateTastingBagTotals(entries) {
  return entries.reduce(
    (acc, entry) => {
      const qty = Math.max(0, Math.floor(entry.quantity));
      return {
        totalItems: acc.totalItems + qty,
        subtotal: acc.subtotal + entry.item.price * qty,
      };
    },
    { totalItems: 0, subtotal: 0 }
  );
}

export function formatInr(amount) {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function validateReservation(input) {
  const errors = {};

  if (!input.name || input.name.trim().length < 2) {
    errors.name = 'Please enter your full name.';
  }

  const digits = (input.phone || '').replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 13) {
    errors.phone = 'Please enter a valid 10-digit phone number.';
  }

  if (!input.date || !/^\d{4}-\d{2}-\d{2}$/.test(input.date)) {
    errors.date = 'Please select a reservation date.';
  }

  if (!input.time || input.time.trim().length === 0) {
    errors.time = 'Please choose an evening or afternoon time slot.';
  }

  if (!Number.isFinite(input.guests) || input.guests < 1 || input.guests > 20) {
    errors.guests = 'Party size must be between 1 and 20 guests.';
  }

  if (!input.seating || input.seating.trim().length === 0) {
    errors.seating = 'Please pick your preferred garden seating area.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function createBookingReference(name, phone, date) {
  const seed = `${name.trim().toLowerCase()}|${phone.replace(/\D/g, '')}|${date}`;
  let hash = 5381;
  for (let i = 0; i < seed.length; i += 1) {
    hash = ((hash << 5) + hash + seed.charCodeAt(i)) >>> 0;
  }
  const code = String((hash % 9000) + 1000);
  return `LUSH-${code}`;
}

export function validateContactInquiry(input) {
  const errors = {};

  if (!input.name || input.name.trim().length < 2) {
    errors.name = 'Please share your name.';
  }

  if (!input.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    errors.email = 'Please provide a valid email address.';
  }

  if (!input.message || input.message.trim().length < 8) {
    errors.message = 'Please add a short note or event detail (at least 8 characters).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
