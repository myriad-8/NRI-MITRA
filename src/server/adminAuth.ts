import crypto from 'crypto';
import { SignJWT, jwtVerify } from 'jose';
import type {
  AdminBookingRecord,
  BookingStatus,
  BookingStatusHistoryEntry,
} from '../types/booking';
import type { RecordStore } from './store';
import { normalizeEnvValue } from './env';

export const ADMIN_TOKEN_EXPIRY_SECONDS = 12 * 60 * 60;
export const VALID_BOOKING_STATUSES: readonly BookingStatus[] = [
  'awaiting_payment',
  'payment_verification_pending',
  'payment_verified',
  'helper_assigned',
  'completed',
  'cancelled',
] as const;

export type StoredAdminCredential = {
  passwordHash: string;
  createdAt: string;
};

let fallbackJwtSecretHex: string | null = null;

export function getAdminJwtSecret(): Uint8Array {
  const configured = normalizeEnvValue(process.env.ADMIN_JWT_SECRET);
  if (configured) {
    return new TextEncoder().encode(configured);
  }
  if (!fallbackJwtSecretHex) {
    fallbackJwtSecretHex = crypto.randomBytes(32).toString('hex');
  }
  return new TextEncoder().encode(fallbackJwtSecretHex);
}

export async function signAdminToken(options?: {
  expiresIn?: string | number;
}): Promise<string> {
  const secret = getAdminJwtSecret();
  return new SignJWT({ role: 'admin' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(options?.expiresIn ?? '12h')
    .sign(secret);
}

export async function verifyAdminToken(token: string): Promise<boolean> {
  if (!token || typeof token !== 'string') {
    return false;
  }
  try {
    const secret = getAdminJwtSecret();
    const { payload } = await jwtVerify(token, secret, {
      algorithms: ['HS256'],
    });
    return payload.role === 'admin';
  } catch {
    return false;
  }
}

export function constantTimeStringEqual(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

export function hashAdminPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyHashedAdminPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export async function getAdminAuthMode(store: RecordStore): Promise<{
  mode: 'login' | 'setup';
  envConfigured: boolean;
  storageError?: string;
}> {
  const envPassword = normalizeEnvValue(process.env.ADMIN_PASSWORD);
  if (envPassword) {
    return { mode: 'login', envConfigured: true };
  }
  try {
    const stored = await store.get<StoredAdminCredential>('admin', 'credentials');
    return {
      mode: stored?.passwordHash ? 'login' : 'setup',
      envConfigured: false,
    };
  } catch (err) {
    return {
      mode: 'login',
      envConfigured: false,
      storageError:
        err instanceof Error ? err.message : 'Unable to reach persistent storage.',
    };
  }
}

export async function verifyAdminCredentials(
  store: RecordStore,
  candidatePassword: string,
): Promise<{ ok: boolean; unconfigured?: boolean }> {
  if (!candidatePassword || typeof candidatePassword !== 'string') {
    return { ok: false };
  }

  const envPassword = normalizeEnvValue(process.env.ADMIN_PASSWORD);
  if (envPassword) {
    return { ok: constantTimeStringEqual(candidatePassword, envPassword) };
  }

  const stored = await store.get<StoredAdminCredential>('admin', 'credentials');
  if (!stored?.passwordHash) {
    return { ok: false, unconfigured: true };
  }

  return { ok: verifyHashedAdminPassword(candidatePassword, stored.passwordHash) };
}

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
};

export function createLoginRateLimiter(options?: {
  maxAttempts?: number;
  windowMs?: number;
  now?: () => number;
}) {
  const maxAttempts = options?.maxAttempts ?? 5;
  const windowMs = options?.windowMs ?? 15 * 60 * 1000;
  const nowFn = options?.now ?? (() => Date.now());
  const buckets = new Map<string, { count: number; resetAt: number }>();

  function consume(ipKey: string): RateLimitResult {
    const key = ipKey || 'unknown';
    const current = nowFn();

    for (const [entryKey, entry] of buckets.entries()) {
      if (entry.resetAt <= current) {
        buckets.delete(entryKey);
      }
    }

    const existing = buckets.get(key);
    if (!existing || existing.resetAt <= current) {
      buckets.set(key, { count: 1, resetAt: current + windowMs });
      return {
        allowed: true,
        remaining: Math.max(0, maxAttempts - 1),
        retryAfterSeconds: Math.ceil(windowMs / 1000),
      };
    }

    if (existing.count >= maxAttempts) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - current) / 1000)),
      };
    }

    existing.count += 1;
    return {
      allowed: true,
      remaining: Math.max(0, maxAttempts - existing.count),
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - current) / 1000)),
    };
  }

  return { consume };
}

export function sortBookingsNewestFirst(bookings: AdminBookingRecord[]): AdminBookingRecord[] {
  return [...bookings].sort((a, b) => {
    const timeA = Date.parse(a.createdAt || '') || 0;
    const timeB = Date.parse(b.createdAt || '') || 0;
    if (timeB !== timeA) return timeB - timeA;
    return b.ref.localeCompare(a.ref);
  });
}

export function filterBookings(
  bookings: AdminBookingRecord[],
  filters: { status?: string; q?: string },
): AdminBookingRecord[] {
  const statusFilter = filters.status?.trim() || '';
  const query = filters.q?.trim().toLowerCase() || '';

  return bookings.filter((b) => {
    if (statusFilter && statusFilter !== 'all' && b.status !== statusFilter) {
      return false;
    }
    if (!query) return true;

    const familyPhone =
      b.details && typeof b.details.familyPhone === 'string' ? b.details.familyPhone : '';
    const familyName =
      b.details && typeof b.details.familyName === 'string' ? b.details.familyName : '';

    return (
      b.ref.toLowerCase().includes(query) ||
      b.name.toLowerCase().includes(query) ||
      b.phone.toLowerCase().includes(query) ||
      familyPhone.toLowerCase().includes(query) ||
      familyName.toLowerCase().includes(query)
    );
  });
}

export type AdminBookingActionInput = {
  action?:
    | 'verify_payment'
    | 'assign_helper'
    | 'mark_completed'
    | 'cancel_booking'
    | 'save_notes';
  status?: BookingStatus;
  helperName?: string;
  helperPhone?: string;
  internalNotes?: string;
};

export type AdminActionOutcome =
  | {
      ok: true;
      updated: AdminBookingRecord;
      emailEvent: 'payment_verified' | 'helper_assigned' | null;
    }
  | {
      ok: false;
      error: string;
    };

export function normalizeStatusHistory(existing: AdminBookingRecord): BookingStatusHistoryEntry[] {
  if (Array.isArray(existing.statusHistory) && existing.statusHistory.length > 0) {
    return existing.statusHistory.map((entry) => ({ ...entry }));
  }
  const initial: BookingStatusHistoryEntry[] = [
    {
      status: 'awaiting_payment',
      changedAt: existing.createdAt,
      note: 'Booking created',
    },
  ];
  if (existing.status !== 'awaiting_payment') {
    initial.push({
      status: existing.status,
      changedAt: existing.paidAt || existing.createdAt,
      note: existing.utr ? `UTR submitted: ${existing.utr}` : undefined,
    });
  }
  return initial;
}

export function applyAdminBookingAction(
  existing: AdminBookingRecord,
  input: AdminBookingActionInput,
  changedAt: string = new Date().toISOString(),
): AdminActionOutcome {
  const action =
    input.action ||
    (input.status === 'payment_verified'
      ? 'verify_payment'
      : input.status === 'helper_assigned'
        ? 'assign_helper'
        : input.status === 'completed'
          ? 'mark_completed'
          : input.status === 'cancelled'
            ? 'cancel_booking'
            : undefined);

  const hasNotesUpdate = typeof input.internalNotes === 'string';

  if (!action && !hasNotesUpdate) {
    return { ok: false, error: 'Specify an action or internalNotes update.' };
  }

  const next: AdminBookingRecord = {
    ...existing,
    details: { ...(existing.details || {}) },
    statusHistory: normalizeStatusHistory(existing),
    notificationState: existing.notificationState
      ? {
          ...existing.notificationState,
          upiByUtr: existing.notificationState.upiByUtr
            ? { ...existing.notificationState.upiByUtr }
            : {},
        }
      : { upiByUtr: {} },
  };

  if (hasNotesUpdate) {
    next.internalNotes = input.internalNotes!.trim();
  }

  if (action === 'save_notes' || !action) {
    return { ok: true, updated: next, emailEvent: null };
  }

  if (action === 'verify_payment') {
    next.status = 'payment_verified';
    next.statusHistory!.push({
      status: 'payment_verified',
      changedAt,
      note: 'Payment verified by admin',
    });
    return { ok: true, updated: next, emailEvent: 'payment_verified' };
  }

  if (action === 'assign_helper') {
    const helperName = typeof input.helperName === 'string' ? input.helperName.trim() : '';
    const helperPhone = typeof input.helperPhone === 'string' ? input.helperPhone.trim() : '';
    const phoneDigits = helperPhone.replace(/\D/g, '');
    if (helperName.length < 2) {
      return { ok: false, error: 'Please enter the assigned helper name.' };
    }
    if (phoneDigits.length < 7) {
      return { ok: false, error: 'Please enter a valid helper phone number.' };
    }
    next.helperName = helperName;
    next.helperPhone = helperPhone;
    next.status = 'helper_assigned';
    next.statusHistory!.push({
      status: 'helper_assigned',
      changedAt,
      helperName,
      helperPhone,
      note: `Assigned ${helperName} (${helperPhone})`,
    });
    return { ok: true, updated: next, emailEvent: 'helper_assigned' };
  }

  if (action === 'mark_completed') {
    next.status = 'completed';
    next.statusHistory!.push({
      status: 'completed',
      changedAt,
      note: 'Visit marked completed by admin',
    });
    return { ok: true, updated: next, emailEvent: null };
  }

  if (action === 'cancel_booking') {
    next.status = 'cancelled';
    next.statusHistory!.push({
      status: 'cancelled',
      changedAt,
      note: 'Booking cancelled by admin',
    });
    return { ok: true, updated: next, emailEvent: null };
  }

  return { ok: false, error: 'Unsupported booking action.' };
}
