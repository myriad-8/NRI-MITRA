import type { BookingFormState, BookingPayload, ServiceKey } from '../types/booking';

export type FieldErrors = Record<string, string>;

export const UPI_ID = '9347524217-2@ybl';
export const UPI_PAYEE_NAME = 'NRI Mitra';
export const WHATSAPP_NUMBER = '919346788188';
export const DISPLAY_PHONE = '+91 93467 88188';

export function getTodayLocalISO(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function isPastDate(dateStr: string, todayIso: string = getTodayLocalISO()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return true;
  return dateStr < todayIso;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

export function isValidPhoneWithCountryCode(phone: string): boolean {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, '');
  return trimmed.startsWith('+') && digits.length >= 9 && digits.length <= 15;
}

export function isValidPhoneNumber(phone: string): boolean {
  const digits = phone.trim().replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export function isValidIndianPincode(pincode: string): boolean {
  return /^[1-9][0-9]{5}$/.test(pincode.trim());
}

export function validateStep1(state: BookingFormState): FieldErrors {
  const errors: FieldErrors = {};
  if (!state.service) {
    errors.service = 'Please select the service you need.';
  }
  return errors;
}

export function validateStep2(state: BookingFormState): FieldErrors {
  const errors: FieldErrors = {};
  const service = state.service;

  if (service === 'land') {
    if (!state.land.propertyType) {
      errors['land.propertyType'] = 'Select the property type.';
    }
    if (!state.land.surveyOrPlotNumber.trim()) {
      errors['land.surveyOrPlotNumber'] = 'Enter the survey, patta, or plot number.';
    }
    if (!state.land.approximateSize.trim()) {
      errors['land.approximateSize'] = 'Enter the approximate size (e.g., 200 sq yds or 1.5 acres).';
    }
    if (state.land.checks.length === 0) {
      errors['land.checks'] = 'Choose at least one check for our helper to carry out.';
    }
    if (!state.land.frequency) {
      errors['land.frequency'] = 'Select how often you need this check.';
    }
  } else if (service === 'gov') {
    if (!state.gov.documentNeeded) {
      errors['gov.documentNeeded'] = 'Select what document or work is needed.';
    }
    if (!state.gov.forWhom) {
      errors['gov.forWhom'] = 'Select who this paperwork is for.';
    }
    if (!state.gov.documentsAvailable.trim()) {
      errors['gov.documentsAvailable'] = 'List what supporting documents are currently available.';
    }
  } else if (service === 'med') {
    if (!state.med.helpType) {
      errors['med.helpType'] = 'Select the type of medical support needed.';
    }
    const age = Number(state.med.patientAge);
    if (!state.med.patientAge.trim() || !Number.isFinite(age) || age < 1 || age > 115) {
      errors['med.patientAge'] = 'Enter a valid patient age between 1 and 115.';
    }
    if (!state.med.mobility) {
      errors['med.mobility'] = 'Select the patient’s current mobility.';
    }
    if (!state.med.facilityName.trim()) {
      errors['med.facilityName'] = 'Enter the hospital, clinic, or diagnostic lab name.';
    }
  } else if (service === 'visa') {
    if (!state.visa.documentNeeded) {
      errors['visa.documentNeeded'] = 'Select the passport, OCI, or visa service needed.';
    }
    if (!state.visa.stage) {
      errors['visa.stage'] = 'Select the current stage of the application.';
    }
    if (!state.visa.courierNeeded) {
      errors['visa.courierNeeded'] = 'Choose whether local courier handling is needed.';
    }
  } else if (service === 'spec') {
    if (state.spec.taskDescription.trim().length < 12) {
      errors['spec.taskDescription'] = 'Please describe the task in at least a short sentence.';
    }
  }

  return errors;
}

export function validateStep3(state: BookingFormState): FieldErrors {
  const errors: FieldErrors = {};

  if (!state.name.trim()) {
    errors.name = 'Enter your full name.';
  }
  if (!isValidPhoneWithCountryCode(state.phone)) {
    errors.phone = 'Include your country code, for example +1 408 555 0142.';
  }
  if (!isValidEmail(state.email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!state.country.trim()) {
    errors.country = 'Select or enter your country of residence.';
  }
  if (!state.familyName.trim()) {
    errors.familyName = 'Enter the name of the family member or local contact.';
  }
  if (!isValidPhoneNumber(state.familyPhone)) {
    errors.familyPhone = 'Enter a valid local contact phone number.';
  }
  const resolvedCity = state.city || state.area;
  if (!resolvedCity) {
    errors.city = 'Select a city (Khammam, Kothagudem, or Palwancha).';
  }
  if (state.localityArea.trim().length < 2) {
    errors.localityArea = 'Enter the area, colony, or locality name.';
  }
  if (!isValidIndianPincode(state.pincode)) {
    errors.pincode = 'Enter a valid 6-digit Indian pincode (for example, 507001).';
  }
  if (state.address.trim().length < 8) {
    errors.address = 'Enter the house/door number, street, or landmark.';
  }

  return errors;
}

export function validateStep4(
  state: BookingFormState,
  todayIso: string = getTodayLocalISO(),
): FieldErrors {
  const errors: FieldErrors = {};

  if (!state.date) {
    errors.date = 'Choose a preferred visit date.';
  } else if (isPastDate(state.date, todayIso)) {
    errors.date = 'Please pick today or a future date.';
  }
  if (!state.slot) {
    errors.slot = 'Select a preferred time slot.';
  }
  if (!Number.isInteger(state.hours) || state.hours < 1 || state.hours > 8) {
    errors.hours = 'Hours must be between 1 and 8.';
  }
  if (!state.consent) {
    errors.consent = 'Please confirm the booking terms and actuals policy before continuing.';
  }

  return errors;
}

export function validateUtr(utr: string): string | null {
  const cleaned = utr.trim();
  if (!cleaned) {
    return 'Enter your UPI transaction ID (UTR) after paying.';
  }
  if (!/^[a-zA-Z0-9-]{6,40}$/.test(cleaned)) {
    return 'Enter a valid UPI transaction reference (6 to 40 letters or digits).';
  }
  return null;
}

export function buildBookingPayload(state: BookingFormState): BookingPayload {
  const service = state.service as ServiceKey;
  let serviceDetails: Record<string, unknown> = {};

  if (service === 'land') serviceDetails = { ...state.land };
  if (service === 'gov') serviceDetails = { ...state.gov };
  if (service === 'med') serviceDetails = { ...state.med };
  if (service === 'visa') serviceDetails = { ...state.visa };
  if (service === 'spec') serviceDetails = { ...state.spec };

  const resolvedCity = (state.city || state.area) as BookingPayload['area'];

  return {
    service,
    name: state.name.trim(),
    phone: state.phone.trim(),
    email: state.email.trim(),
    country: state.country.trim(),
    area: resolvedCity,
    date: state.date,
    slot: state.slot as BookingPayload['slot'],
    urgency: state.urgency === 'urgent',
    hours: state.hours,
    details: {
      ...serviceDetails,
      anythingElse: state.anythingElse.trim(),
      familyName: state.familyName.trim(),
      familyPhone: state.familyPhone.trim(),
      city: resolvedCity,
      localityArea: state.localityArea.trim(),
      pincode: state.pincode.trim(),
      address: state.address.trim(),
    },
  };
}

export function buildUpiDeepLink(amount: number, ref: string): string {
  const params = new URLSearchParams({
    pa: UPI_ID,
    pn: UPI_PAYEE_NAME,
    am: String(amount),
    cu: 'INR',
    tn: ref,
  });
  return `upi://pay?${params.toString()}`;
}

export function buildWhatsAppLink(message?: string): string {
  const base = `https://wa.me/${WHATSAPP_NUMBER}`;
  if (!message) return base;
  return `${base}?text=${encodeURIComponent(message)}`;
}
