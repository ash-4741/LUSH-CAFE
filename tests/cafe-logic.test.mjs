import test from 'node:test';
import assert from 'node:assert/strict';
import { MENU_ITEMS } from '../js/data.js';
import {
  wrapCarouselIndex,
  formatSlideNumber,
  filterMenuItems,
  calculateTastingBagTotals,
  formatInr,
  validateReservation,
  createBookingReference,
  validateContactInquiry,
  escapeHtml,
} from '../js/logic.js';

test('wrapCarouselIndex wraps cleanly in both directions', () => {
  assert.equal(wrapCarouselIndex(0, 5), 0);
  assert.equal(wrapCarouselIndex(5, 5), 0);
  assert.equal(wrapCarouselIndex(-1, 5), 4);
  assert.equal(wrapCarouselIndex(7, 5), 2);
  assert.equal(wrapCarouselIndex(0, 0), 0);
});

test('formatSlideNumber pads single-digit indices with a leading zero', () => {
  assert.equal(formatSlideNumber(1), '01');
  assert.equal(formatSlideNumber(5), '05');
  assert.equal(formatSlideNumber(12), '12');
});

test('filterMenuItems filters by category, search query, and vegOnly toggle', () => {
  const pizzas = filterMenuItems(MENU_ITEMS, 'pizzas-pasta', '');
  assert.ok(pizzas.length >= 3);
  assert.ok(pizzas.every((i) => i.category === 'pizzas-pasta'));

  const searchPaneer = filterMenuItems(MENU_ITEMS, 'all', 'paneer');
  assert.ok(searchPaneer.length >= 3);
  assert.ok(
    searchPaneer.every(
      (i) =>
        i.name.toLowerCase().includes('paneer') ||
        i.description.toLowerCase().includes('paneer')
    )
  );

  const vegMains = filterMenuItems(MENU_ITEMS, 'tandoor-mains', '', true);
  assert.ok(vegMains.length >= 2);
  assert.ok(vegMains.every((i) => i.dietary !== 'Non-Veg'));
});

test('calculateTastingBagTotals computes accurate item count and subtotal', () => {
  const totals = calculateTastingBagTotals([
    { item: MENU_ITEMS[0], quantity: 2 },
    { item: MENU_ITEMS[1], quantity: 1 },
  ]);
  assert.equal(totals.totalItems, 3);
  assert.equal(totals.subtotal, 990);
  assert.equal(formatInr(totals.subtotal), '₹990');
  assert.equal(formatInr(1250), '₹1,250');
});

test('validateReservation rejects empty inputs and accepts valid bookings', () => {
  const empty = validateReservation({
    name: '',
    phone: '',
    date: '',
    time: '',
    guests: 0,
    seating: '',
  });
  assert.equal(empty.valid, false);
  assert.ok(empty.errors.name);
  assert.ok(empty.errors.phone);
  assert.ok(empty.errors.date);
  assert.ok(empty.errors.guests);

  const valid = validateReservation({
    name: 'Aarav Verma',
    phone: '+91 98390 12345',
    date: '2026-12-10',
    time: '7:30 PM',
    guests: 4,
    seating: 'Open-Air Garden Lawn',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});

  const ref1 = createBookingReference('Aarav Verma', '9839012345', '2026-12-10');
  const ref2 = createBookingReference('Aarav Verma', '9839012345', '2026-12-10');
  assert.match(ref1, /^LUSH-\d{4}$/);
  assert.equal(ref1, ref2);
});

test('validateContactInquiry enforces name, email, and minimum message length', () => {
  const bad = validateContactInquiry({ name: 'A', email: 'not-an-email', message: 'hi' });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.name);
  assert.ok(bad.errors.email);
  assert.ok(bad.errors.message);

  const good = validateContactInquiry({
    name: 'Priya Tiwari',
    email: 'priya@example.com',
    message: 'Would love to host a birthday dinner for 18 guests in the garden.',
  });
  assert.equal(good.valid, true);
});

test('escapeHtml safely escapes untrusted user input', () => {
  assert.equal(
    escapeHtml('<script>alert("xss")</script>'),
    '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;'
  );
});
