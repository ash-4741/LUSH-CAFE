import { calculateTastingBagTotals } from './logic.js';

const BAG_STORAGE_KEY = 'lush_tasting_bag_v1';
const BOOKING_STORAGE_KEY = 'lush_latest_booking_v1';

const listeners = new Set();

const state = {
  bagEntries: [],
  latestReservation: null,
  reservationOpen: false,
  bagOpen: false,
};

function loadInitialState() {
  try {
    const rawBag = window.localStorage.getItem(BAG_STORAGE_KEY);
    if (rawBag) {
      const parsed = JSON.parse(rawBag);
      if (Array.isArray(parsed)) {
        state.bagEntries = parsed.map((entry) => ({
          ...entry,
          item: {
            ...entry.item,
            image: String(entry.item?.image || '').replace(/^\/images\//, 'assets/images/'),
          },
        }));
      }
    }
    const rawBooking = window.localStorage.getItem(BOOKING_STORAGE_KEY);
    if (rawBooking) {
      state.latestReservation = JSON.parse(rawBooking);
    }
  } catch {
    // Ignore storage read errors in restricted contexts
  }
}

function persistBag() {
  try {
    window.localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(state.bagEntries));
  } catch {
    // Ignore storage write errors
  }
}

function notify() {
  const snapshot = getCafeState();
  listeners.forEach((fn) => fn(snapshot));
}

export function getCafeState() {
  const { totalItems, subtotal } = calculateTastingBagTotals(state.bagEntries);
  return {
    bagEntries: state.bagEntries,
    latestReservation: state.latestReservation,
    reservationOpen: state.reservationOpen,
    bagOpen: state.bagOpen,
    totalItems,
    subtotal,
  };
}

export function subscribeCafe(fn) {
  listeners.add(fn);
  fn(getCafeState());
  return () => listeners.delete(fn);
}

export function addToBag(item) {
  const existing = state.bagEntries.find((e) => e.item.id === item.id);
  if (existing) {
    state.bagEntries = state.bagEntries.map((e) =>
      e.item.id === item.id ? { ...e, quantity: e.quantity + 1 } : e
    );
  } else {
    state.bagEntries = [...state.bagEntries, { item, quantity: 1 }];
  }
  persistBag();
  notify();
}

export function updateBagQty(itemId, delta) {
  state.bagEntries = state.bagEntries
    .map((e) => (e.item.id === itemId ? { ...e, quantity: e.quantity + delta } : e))
    .filter((e) => e.quantity > 0);
  persistBag();
  notify();
}

export function clearBag() {
  state.bagEntries = [];
  persistBag();
  notify();
}

export function saveReservation(booking) {
  state.latestReservation = booking;
  try {
    window.localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(booking));
  } catch {
    // Ignore storage write errors
  }
  notify();
}

export function openReservation() {
  state.reservationOpen = true;
  notify();
}

export function closeReservation() {
  state.reservationOpen = false;
  notify();
}

export function openBag() {
  state.bagOpen = true;
  notify();
}

export function closeBag() {
  state.bagOpen = false;
  notify();
}

if (typeof window !== 'undefined') {
  loadInitialState();
}
