import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateBookingPrice, DEFAULT_PRICES, clampHours } from './pricing';

test('base prices apply when hours <= included hours', () => {
  assert.equal(calculateBookingPrice(DEFAULT_PRICES.land, 1, false).total, 599);
  assert.equal(calculateBookingPrice(DEFAULT_PRICES.land, 2, false).total, 599);
  assert.equal(calculateBookingPrice(DEFAULT_PRICES.gov, 2, false).total, 499);
  assert.equal(calculateBookingPrice(DEFAULT_PRICES.med, 3, false).total, 699);
  assert.equal(calculateBookingPrice(DEFAULT_PRICES.visa, 4, false).total, 799);
  assert.equal(calculateBookingPrice(DEFAULT_PRICES.spec, 2, false).total, 599);
});

test('extra hours add fixed hourly rate beyond included hours', () => {
  const land4h = calculateBookingPrice(DEFAULT_PRICES.land, 4, false);
  assert.equal(land4h.extraHours, 2);
  assert.equal(land4h.extraCost, 498);
  assert.equal(land4h.total, 1097);

  const med6h = calculateBookingPrice(DEFAULT_PRICES.med, 6, false);
  assert.equal(med6h.extraHours, 3);
  assert.equal(med6h.total, 699 + 3 * 199);
});

test('urgent multiplier uses floor((price * 12 + 5) / 10)', () => {
  const landUrgent2h = calculateBookingPrice(DEFAULT_PRICES.land, 2, true);
  assert.equal(landUrgent2h.total, Math.floor((599 * 12 + 5) / 10)); // 719

  const govUrgent2h = calculateBookingPrice(DEFAULT_PRICES.gov, 2, true);
  assert.equal(govUrgent2h.total, Math.floor((499 * 12 + 5) / 10)); // 599

  const visaUrgent6h = calculateBookingPrice(DEFAULT_PRICES.visa, 6, true);
  const sub = 799 + 2 * 199; // 1197
  assert.equal(visaUrgent6h.total, Math.floor((sub * 12 + 5) / 10)); // 1436
});

test('clampHours restricts hours between 1 and 8', () => {
  assert.equal(clampHours(0), 1);
  assert.equal(clampHours(12), 8);
  assert.equal(clampHours(4.6), 5);
});
