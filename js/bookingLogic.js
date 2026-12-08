export function calculateNights(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 1;
  const start = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  const diffMs = end.getTime() - start.getTime();
  const nights = Math.round(diffMs / (1000 * 60 * 60 * 24));
  return nights > 0 ? nights : 0;
}

export function matchesTariffTier(rateInr, tier) {
  switch (tier) {
    case 'budget':
      return rateInr <= 800;
    case 'standard':
      return rateInr > 800 && rateInr <= 1800;
    case 'group':
      return rateInr >= 1500;
    case 'any':
    default:
      return true;
  }
}

export function filterSpaces(spaces, criteria) {
  return spaces.filter((space) => {
    if (criteria.category !== 'all' && space.category !== criteria.category) {
      return false;
    }
    if (space.pricingUnit === 'room' && criteria.guests > space.maxGuests) {
      return false;
    }
    if (!matchesTariffTier(space.ratePerNightInr, criteria.tariffTier)) {
      return false;
    }
    return true;
  });
}

export const SCOOTY_RENTAL_DAILY_RATE_INR = 400;

export function estimateStayTotalInr(space, nights, guests) {
  const safeNights = Math.max(1, nights);
  const safeGuests = Math.max(1, guests);
  if (space.pricingUnit === 'bed') {
    return space.ratePerNightInr * safeNights * safeGuests;
  }
  if (space.pricingUnit === 'session') {
    return space.ratePerNightInr * safeNights;
  }
  const roomsNeeded = Math.max(1, Math.ceil(safeGuests / space.maxGuests));
  return space.ratePerNightInr * safeNights * roomsNeeded;
}

export function estimateTotalWithScootyInr(
  space,
  nights,
  guests,
  includeScootyRental,
  scootyDailyRateInr = SCOOTY_RENTAL_DAILY_RATE_INR
) {
  const baseTotal = estimateStayTotalInr(space, nights, guests);
  if (!includeScootyRental) return baseTotal;
  const safeNights = Math.max(1, nights);
  return baseTotal + scootyDailyRateInr * safeNights;
}

export function validateInquiryForm(input) {
  const errors = {};

  if (!input.fullName || input.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }

  const digitsOnly = (input.phone || '').replace(/[^\d]/g, '');
  if (!digitsOnly || digitsOnly.length < 10 || digitsOnly.length > 15) {
    errors.phone = 'Enter a valid 10-digit phone or WhatsApp number.';
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!input.email || !emailPattern.test(input.email.trim())) {
    errors.email = 'Enter a valid email address for confirmation.';
  }

  if (!input.checkIn) {
    errors.checkIn = 'Select a check-in date.';
  }
  if (!input.checkOut) {
    errors.checkOut = 'Select a check-out date.';
  } else if (input.checkIn && calculateNights(input.checkIn, input.checkOut) < 1) {
    errors.checkOut = 'Check-out must be at least 1 night after check-in.';
  }

  if (!Number.isFinite(input.guests) || input.guests < 1 || input.guests > 20) {
    errors.guests = 'Guest count must be between 1 and 20.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function formatInr(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function createBookingReference(fullName, checkIn) {
  const cleanPrefix = (fullName || '')
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase()
    .slice(0, 3)
    .padEnd(3, 'K');
  const datePart = checkIn ? checkIn.replace(/-/g, '').slice(4) : '0000';
  return `PSK-${cleanPrefix}-${datePart}`;
}

export const PUSHKAR_STAYS_ORIGIN = 'Pushkar Stays, Badi Piyari, Varanasi';

export function buildGoogleMapsDirectionsUrl(
  destination,
  travelMode = 'walking',
  origin = PUSHKAR_STAYS_ORIGIN
) {
  const url = new URL('https://www.google.com/maps/dir/');
  url.searchParams.set('api', '1');
  url.searchParams.set('origin', origin);
  url.searchParams.set('destination', destination);
  if (travelMode) {
    url.searchParams.set('travelmode', travelMode);
  }
  return url.toString();
}

