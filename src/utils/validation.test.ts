import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBookingPayload,
  buildUpiDeepLink,
  isPastDate,
  isValidIndianPincode,
  validateStep2,
  validateStep3,
  validateStep4,
  validateUtr,
} from './validation';
import type { BookingFormState } from '../types/booking';

function makeEmptyState(): BookingFormState {
  return {
    service: 'land',
    land: {
      propertyType: '',
      surveyOrPlotNumber: '',
      approximateSize: '',
      checks: [],
      frequency: '',
    },
    gov: { documentNeeded: '', forWhom: '', documentsAvailable: '' },
    med: { helpType: '', patientAge: '', mobility: '', facilityName: '' },
    visa: { documentNeeded: '', stage: '', courierNeeded: '' },
    spec: { taskDescription: '' },
    anythingElse: '',
    name: '',
    phone: '',
    email: '',
    country: '',
    familyName: '',
    familyPhone: '',
    area: '',
    city: '',
    localityArea: '',
    pincode: '',
    address: '',
    date: '',
    slot: '',
    hours: 2,
    urgency: 'standard',
    consent: false,
  };
}

test('isPastDate rejects past dates and allows today or future', () => {
  assert.equal(isPastDate('2026-12-12', '2026-12-13'), true);
  assert.equal(isPastDate('2026-12-13', '2026-12-13'), false);
  assert.equal(isPastDate('2026-12-20', '2026-12-13'), false);
});

test('isValidIndianPincode enforces 6 digits starting with 1-9', () => {
  assert.equal(isValidIndianPincode('507001'), true);
  assert.equal(isValidIndianPincode('507115'), true);
  assert.equal(isValidIndianPincode('007001'), false);
  assert.equal(isValidIndianPincode('50700'), false);
  assert.equal(isValidIndianPincode('5070012'), false);
});

test('validateStep2 enforces service-specific fields for land and med', () => {
  const landState = makeEmptyState();
  const landErrors = validateStep2(landState);
  assert.ok(landErrors['land.propertyType']);
  assert.ok(landErrors['land.checks']);

  landState.land = {
    propertyType: 'Residential plot',
    surveyOrPlotNumber: 'Plot 42 / Sy 188',
    approximateSize: '240 sq yds',
    checks: ['Boundary', 'Photos and video'],
    frequency: 'One-time check',
  };
  assert.deepEqual(validateStep2(landState), {});

  const medState = makeEmptyState();
  medState.service = 'med';
  medState.med = {
    helpType: 'Hospital visit',
    patientAge: '72',
    mobility: 'Needs light support',
    facilityName: 'Mamata General Hospital, Khammam',
  };
  assert.deepEqual(validateStep2(medState), {});
});

test('validateStep3 checks phone country code, city, area, 6-digit pincode, and address', () => {
  const state = makeEmptyState();
  state.name = 'Srinivas Rao';
  state.phone = '4085550142'; // missing +
  state.email = 'srinivas@example.com';
  state.country = 'United States';
  state.familyName = 'Venkateswara Rao';
  state.familyPhone = '9848012345';
  state.city = 'Khammam';
  state.area = 'Khammam';
  state.localityArea = 'Wyra Road';
  state.pincode = '5070'; // invalid 4-digit pincode
  state.address = 'H.No 4-2-118, Near SBI';

  const errs = validateStep3(state);
  assert.ok(errs.phone);
  assert.ok(errs.pincode);

  state.phone = '+1 408 555 0142';
  state.pincode = '507001';
  assert.deepEqual(validateStep3(state), {});

  state.service = 'spec';
  state.spec.taskDescription = 'Check electricity meter and water connection';
  state.date = '2026-12-15';
  state.slot = 'morning';
  const payload = buildBookingPayload(state);
  assert.equal(payload.area, 'Khammam');
  assert.equal(payload.details.city, 'Khammam');
  assert.equal(payload.details.localityArea, 'Wyra Road');
  assert.equal(payload.details.pincode, '507001');
});

test('validateStep4 rejects past date and missing consent', () => {
  const state = makeEmptyState();
  state.date = '2026-12-01';
  state.slot = 'morning';
  state.hours = 3;
  state.consent = false;

  const errs = validateStep4(state, '2026-12-13');
  assert.ok(errs.date);
  assert.ok(errs.consent);

  state.date = '2026-12-15';
  state.consent = true;
  assert.deepEqual(validateStep4(state, '2026-12-13'), {});
});

test('validateUtr and buildUpiDeepLink format correctly', () => {
  assert.ok(validateUtr(''));
  assert.ok(validateUtr('123'));
  assert.equal(validateUtr('432918273645'), null);

  const link = buildUpiDeepLink(1097, 'NM-261213-4821');
  assert.ok(link.startsWith('upi://pay?'));
  assert.ok(link.includes('pa=9347524217-2%40ybl'));
  assert.ok(link.includes('am=1097'));
  assert.ok(link.includes('tn=NM-261213-4821'));
});
