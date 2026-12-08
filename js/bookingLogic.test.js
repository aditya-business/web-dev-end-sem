import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PUSHKAR_STAYS_ORIGIN,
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
import { VARANASI_ATTRACTIONS } from './data.js';

const SAMPLE_SPACES = [
  { id: 'dorm', name: 'AC Curtain-Privacy Bunk Dorm', category: 'dorm', ratePerNightInr: 399, maxGuests: 6, pricingUnit: 'bed' },
  { id: 'private', name: 'Deluxe AC Double Room', category: 'private', ratePerNightInr: 1199, maxGuests: 2, pricingUnit: 'room' },
  { id: 'balcony-queen', name: 'Kashi Balcony Queen Suite', category: 'private', ratePerNightInr: 1499, maxGuests: 2, pricingUnit: 'room' },
  { id: 'suite', name: 'Family Suite', category: 'private', ratePerNightInr: 1850, maxGuests: 4, pricingUnit: 'room' },
  { id: 'kitchen', name: 'Kitchen Access', category: 'gathering', ratePerNightInr: 299, maxGuests: 6, pricingUnit: 'session' },
  { id: 'hall', name: 'Gathering Lounge', category: 'gathering', ratePerNightInr: 2200, maxGuests: 16, pricingUnit: 'session' },
];

test('calculateNights computes exact date differences and rejects invalid ranges', () => {
  assert.equal(calculateNights('2026-12-10', '2026-12-13'), 3);
  assert.equal(calculateNights('2026-12-10', '2026-12-10'), 0);
  assert.equal(calculateNights('2026-12-14', '2026-12-12'), 0);
});

test('filterSpaces filters by category, guest capacity, and tariff tier', () => {
  const budgetDorm = filterSpaces(SAMPLE_SPACES, { category: 'dorm', guests: 1, tariffTier: 'budget' });
  assert.deepEqual(budgetDorm.map((s) => s.id), ['dorm']);

  const forThreeGuests = filterSpaces(SAMPLE_SPACES, { category: 'private', guests: 3, tariffTier: 'any' });
  assert.deepEqual(forThreeGuests.map((s) => s.id), ['suite']);

  const groupTier = filterSpaces(SAMPLE_SPACES, { category: 'all', guests: 4, tariffTier: 'group' });
  assert.deepEqual(groupTier.map((s) => s.id), ['suite', 'hall']);
});

test('estimateStayTotalInr and scooty rental add-on price rooms, dorms, kitchen access, and scooty correctly', () => {
  assert.equal(SCOOTY_RENTAL_DAILY_RATE_INR, 400);
  assert.equal(estimateStayTotalInr(SAMPLE_SPACES[0], 2, 3), 2394);
  assert.equal(estimateStayTotalInr(SAMPLE_SPACES[1], 2, 2), 2398);
  assert.equal(estimateStayTotalInr(SAMPLE_SPACES[2], 2, 2), 2998);
  assert.equal(estimateStayTotalInr(SAMPLE_SPACES[4], 2, 4), 598);
  assert.equal(estimateTotalWithScootyInr(SAMPLE_SPACES[1], 2, 2, false), 2398);
  assert.equal(estimateTotalWithScootyInr(SAMPLE_SPACES[1], 2, 2, true), 3198);
});

test('validateInquiryForm catches missing/invalid fields and accepts complete valid submissions', () => {
  const invalid = validateInquiryForm({
    fullName: 'A',
    phone: '123',
    email: 'bad-email',
    checkIn: '2026-12-12',
    checkOut: '2026-12-10',
    guests: 0,
    spaceId: 'private',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.fullName);
  assert.ok(invalid.errors.phone);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.checkOut);
  assert.ok(invalid.errors.guests);

  const valid = validateInquiryForm({
    fullName: 'Aarav Mishra',
    phone: '+91 91511 15183',
    email: 'aarav@example.com',
    checkIn: '2026-12-15',
    checkOut: '2026-12-17',
    guests: 2,
    spaceId: 'private',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});

test('formatInr and createBookingReference format deterministically', () => {
  assert.equal(formatInr(1450), '₹1,450');
  assert.equal(createBookingReference('Shalu Kumari', '2026-12-15'), 'PSK-SHA-1215');
});

test('buildGoogleMapsDirectionsUrl creates Pushkar Stays origin directions for each attraction', () => {
  const sampleUrl = new URL(
    buildGoogleMapsDirectionsUrl('Dashashwamedh Ghat & Ganga Aarti, Varanasi', 'driving')
  );
  assert.equal(sampleUrl.origin, 'https://www.google.com');
  assert.equal(sampleUrl.pathname, '/maps/dir/');
  assert.equal(sampleUrl.searchParams.get('api'), '1');
  assert.equal(sampleUrl.searchParams.get('origin'), 'Pushkar Stays, Badi Piyari, Varanasi');
  assert.equal(
    sampleUrl.searchParams.get('destination'),
    'Dashashwamedh Ghat & Ganga Aarti, Varanasi'
  );
  assert.equal(sampleUrl.searchParams.get('travelmode'), 'driving');

  const expectedDestinations = [
    'Beniya Bagh Park & Kabir Chaura, Varanasi',
    'Kashi Vishwanath Temple Corridor, Varanasi',
    'Dashashwamedh Ghat & Ganga Aarti, Varanasi',
    'Subah-e-Banaras Sunrise Boat Ride, Varanasi',
    'Nepali Temple (Kathwala Mandir) & Lalita Ghat, Varanasi',
    'Varanasi Junction (BSB) & Airport Transfers, Varanasi',
  ];

  assert.deepEqual(
    VARANASI_ATTRACTIONS.map((s) => s.destinationQuery),
    expectedDestinations
  );

  for (const spot of VARANASI_ATTRACTIONS) {
    const attractionUrl = new URL(buildGoogleMapsDirectionsUrl(spot.destinationQuery, spot.travelMode));
    assert.equal(attractionUrl.searchParams.get('origin'), PUSHKAR_STAYS_ORIGIN);
    assert.equal(attractionUrl.searchParams.get('destination'), spot.destinationQuery);
  }
});
