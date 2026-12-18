import { DEFAULT_PRICES, calculateBookingPrice } from './pricing';
import type {
  BookingPayload,
  BookingResponse,
  NotificationSummary,
  PaymentSubmitResponse,
  PriceTable,
  ServiceKey,
} from '../types/booking';

export const API_BASE = '';
export const MOCK = false;

const mockBookings = new Map<string, { amount: number; paid: boolean }>();

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchPrices(): Promise<{ prices: PriceTable; fromFallback: boolean }> {
  if (MOCK) {
    await delay(120);
    return { prices: DEFAULT_PRICES, fromFallback: false };
  }

  try {
    const res = await fetch(`${API_BASE}/api/prices`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      return { prices: DEFAULT_PRICES, fromFallback: true };
    }
    const data = (await res.json()) as Partial<PriceTable>;
    const merged: PriceTable = {
      land: data.land ?? DEFAULT_PRICES.land,
      gov: data.gov ?? DEFAULT_PRICES.gov,
      med: data.med ?? DEFAULT_PRICES.med,
      visa: data.visa ?? DEFAULT_PRICES.visa,
      spec: data.spec ?? DEFAULT_PRICES.spec,
    };
    return { prices: merged, fromFallback: false };
  } catch {
    return { prices: DEFAULT_PRICES, fromFallback: true };
  }
}

export async function createBooking(
  payload: BookingPayload,
  prices: PriceTable = DEFAULT_PRICES,
  idempotencyKey?: string,
): Promise<BookingResponse> {
  if (MOCK) {
    await delay(220);
    const rule = prices[payload.service as ServiceKey] ?? DEFAULT_PRICES.land;
    const { total } = calculateBookingPrice(rule, payload.hours, payload.urgency);
    const ref = `NM-${Math.floor(100000 + Math.random() * 900000)}`;
    mockBookings.set(ref, { amount: total, paid: false });
    return { ref, amount: total };
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (idempotencyKey) {
    headers['X-Idempotency-Key'] = idempotencyKey;
  }

  const res = await fetch(`${API_BASE}/api/bookings`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || 'Could not create your booking right now. Please try again.');
  }

  return (await res.json()) as BookingResponse;
}

export async function submitPaymentUtr(
  ref: string,
  utr: string,
): Promise<PaymentSubmitResponse> {
  if (MOCK) {
    await delay(200);
    const entry = mockBookings.get(ref);
    if (entry) entry.paid = true;
    return {
      ok: true,
      status: 'payment_verification_pending',
      assignedStatusLabel: 'Payment verification pending — helper will be assigned once verified',
    };
  }

  const res = await fetch(`${API_BASE}/api/bookings/${encodeURIComponent(ref)}/paid`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ utr }),
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || 'Unable to confirm payment reference. Please check and retry.');
  }

  return (await res.json()) as PaymentSubmitResponse;
}

export async function submitContactInquiry(
  payload: {
    name: string;
    email: string;
    phone: string;
    area: string;
    message: string;
  },
  idempotencyKey?: string,
): Promise<{
  ok: true;
  id: string;
  mailNotified?: boolean;
  notifications?: NotificationSummary;
}> {
  if (MOCK) {
    await delay(180);
    return { ok: true, id: `INQ-${Date.now().toString(36).toUpperCase()}` };
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
  if (idempotencyKey) {
    headers['X-Idempotency-Key'] = idempotencyKey;
  }

  const res = await fetch(`${API_BASE}/api/contact`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(errBody.error || 'Unable to send message right now. Please message us on WhatsApp.');
  }

  return (await res.json()) as {
    ok: true;
    id: string;
    mailNotified?: boolean;
    notifications?: NotificationSummary;
  };
}
