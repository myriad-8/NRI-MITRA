import type {
  AdminBookingRecord,
  BookingStatus,
  NotificationSummary,
} from '../types/booking';

export class AdminAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AdminAuthError';
  }
}

export type AdminAuthStatusResponse = {
  mode: 'login' | 'setup';
  envConfigured: boolean;
  storageError?: string;
};

export type AdminLoginResponse = {
  token: string;
  expiresIn: number;
};

export type AdminPatchActionPayload =
  | { action: 'verify_payment'; internalNotes?: string }
  | { action: 'assign_helper'; helperName: string; helperPhone: string; internalNotes?: string }
  | { action: 'mark_completed'; internalNotes?: string }
  | { action: 'cancel_booking'; internalNotes?: string }
  | { action: 'save_notes'; internalNotes: string };

export type AdminPatchResponse = {
  ok: true;
  booking: AdminBookingRecord;
  notifications?: NotificationSummary;
};

export async function fetchAdminAuthStatus(): Promise<AdminAuthStatusResponse> {
  const res = await fetch('/api/admin/auth/status', {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Could not check admin login status.');
  }
  return (await res.json()) as AdminAuthStatusResponse;
}

export async function setupAdminPassword(password: string): Promise<AdminLoginResponse> {
  const res = await fetch('/api/admin/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ password }),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<AdminLoginResponse> & {
    error?: string;
  };
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Unable to set admin password.');
  }
  return { token: data.token, expiresIn: data.expiresIn ?? 43200 };
}

export async function loginAdmin(password: string): Promise<AdminLoginResponse> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ password }),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<AdminLoginResponse> & {
    error?: string;
  };
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Sign in failed.');
  }
  return { token: data.token, expiresIn: data.expiresIn ?? 43200 };
}

export async function fetchAdminBookings(
  token: string,
  filters?: { status?: BookingStatus | 'all'; q?: string },
): Promise<AdminBookingRecord[]> {
  const params = new URLSearchParams();
  if (filters?.status && filters.status !== 'all') {
    params.set('status', filters.status);
  }
  if (filters?.q && filters.q.trim()) {
    params.set('q', filters.q.trim());
  }
  const query = params.toString();
  const url = query ? `/api/admin/bookings?${query}` : '/api/admin/bookings';

  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
  });

  if (res.status === 401) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new AdminAuthError(err.error || 'Session expired. Please sign in again.');
  }

  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'Failed to load bookings.');
  }

  const data = (await res.json()) as { bookings: AdminBookingRecord[] };
  return Array.isArray(data.bookings) ? data.bookings : [];
}

export async function patchAdminBooking(
  token: string,
  ref: string,
  payload: AdminPatchActionPayload,
): Promise<AdminPatchResponse> {
  const res = await fetch(`/api/admin/bookings/${encodeURIComponent(ref)}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });

  if (res.status === 401) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new AdminAuthError(err.error || 'Session expired. Please sign in again.');
  }

  const data = (await res.json().catch(() => ({}))) as Partial<AdminPatchResponse> & {
    error?: string;
  };
  if (!res.ok || !data.booking) {
    throw new Error(data.error || 'Could not update booking.');
  }
  return data as AdminPatchResponse;
}
