import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { decodeJwt } from 'jose';
import { createApiApp } from '../../server';
import type { AdminBookingRecord } from '../types/booking';
import {
  applyAdminBookingAction,
  createLoginRateLimiter,
  filterBookings,
  signAdminToken,
  sortBookingsNewestFirst,
  verifyAdminToken,
} from './adminAuth';
import {
  formatAdminHelperAssignedEmail,
  formatAdminPaymentVerifiedEmail,
  formatCustomerHelperAssignedEmail,
  formatCustomerPaymentVerifiedEmail,
} from './mailer';
import { createStore, type RecordStore } from './store';

type CapturedResendCall = {
  from: string;
  to: string[];
  reply_to?: string;
  subject: string;
  text: string;
  html: string;
};

async function withServer(
  run: (baseUrl: string, store: RecordStore) => Promise<void>,
): Promise<void> {
  const prevSupabaseUrl = process.env.SUPABASE_URL;
  const prevSupabaseKey = process.env.SUPABASE_SERVICE_KEY;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_KEY;

  const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'nri-mitra-admin-test-'));
  const store = createStore({ filePath: path.join(tempDir, 'store.json') });
  const app = createApiApp(store);
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', () => resolve()));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    await run(baseUrl, store);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
    await fs.promises.rm(tempDir, { recursive: true, force: true });
    if (prevSupabaseUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = prevSupabaseUrl;
    if (prevSupabaseKey === undefined) delete process.env.SUPABASE_SERVICE_KEY;
    else process.env.SUPABASE_SERVICE_KEY = prevSupabaseKey;
  }
}

const sampleBookingPayload = {
  service: 'med',
  hours: 3,
  urgency: false,
  date: '2026-12-26',
  slot: 'morning',
  name: 'Anitha Reddy',
  phone: '+44 7700 900123',
  email: 'anitha@example.com',
  country: 'United Kingdom',
  area: 'Kothagudem',
  details: {
    familyName: 'Venkat Reddy',
    familyPhone: '+91 98481 44556',
    city: 'Kothagudem',
    localityArea: 'Writers Basti',
    pincode: '507101',
    address: 'H.No 4-2-18, Main Road',
    helpType: 'Doctor visit accompaniment',
    patientAge: '72',
    mobility: 'Can walk slowly',
  },
};

test('Admin JWT signing sets 12h expiry and verifies signature', async () => {
  const prevSecret = process.env.ADMIN_JWT_SECRET;
  process.env.ADMIN_JWT_SECRET = 'test_super_secret_key_for_admin_jwt_12345';
  try {
    const token = await signAdminToken();
    assert.equal(await verifyAdminToken(token), true);
    assert.equal(await verifyAdminToken(`${token}tampered`), false);
    assert.equal(await verifyAdminToken(''), false);

    const decoded = decodeJwt(token);
    assert.equal(decoded.role, 'admin');
    assert.ok(decoded.iat && decoded.exp);
    assert.equal(decoded.exp - decoded.iat, 12 * 60 * 60);
  } finally {
    if (prevSecret === undefined) delete process.env.ADMIN_JWT_SECRET;
    else process.env.ADMIN_JWT_SECRET = prevSecret;
  }
});

test('Login rate limiter enforces max 5 attempts per 15 minutes per IP', () => {
  let fakeNow = 1_700_000_000_000;
  const limiter = createLoginRateLimiter({
    maxAttempts: 5,
    windowMs: 15 * 60 * 1000,
    now: () => fakeNow,
  });

  for (let i = 1; i <= 5; i++) {
    const res = limiter.consume('203.0.113.10');
    assert.equal(res.allowed, true);
    assert.equal(res.remaining, 5 - i);
  }

  const blocked = limiter.consume('203.0.113.10');
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);
  assert.ok(blocked.retryAfterSeconds > 0);

  // Different IP is unaffected
  assert.equal(limiter.consume('203.0.113.11').allowed, true);

  // Window resets after 15 minutes
  fakeNow += 15 * 60 * 1000 + 1;
  assert.equal(limiter.consume('203.0.113.10').allowed, true);
});

test('sortBookingsNewestFirst, filterBookings, and applyAdminBookingAction preserve statusHistory', () => {
  const older: AdminBookingRecord = {
    ref: 'NM-261201-1001',
    amount: 599,
    service: 'land',
    name: 'Kiran Kumar',
    phone: '+1 512 555 0101',
    email: 'kiran@example.com',
    country: 'United States',
    area: 'Khammam',
    date: '2026-12-20',
    slot: 'morning',
    urgency: false,
    hours: 2,
    details: { familyPhone: '+91 90001 11111' },
    status: 'awaiting_payment',
    createdAt: '2026-12-01T10:00:00.000Z',
  };
  const newer: AdminBookingRecord = {
    ...older,
    ref: 'NM-261215-2002',
    name: 'Padma Rao',
    phone: '+61 400 123 456',
    status: 'payment_verification_pending',
    createdAt: '2026-12-15T10:00:00.000Z',
  };

  const sorted = sortBookingsNewestFirst([older, newer]);
  assert.deepEqual(
    sorted.map((b) => b.ref),
    ['NM-261215-2002', 'NM-261201-1001'],
  );

  assert.equal(filterBookings(sorted, { status: 'payment_verification_pending' }).length, 1);
  assert.equal(filterBookings(sorted, { q: 'Padma' }).length, 1);
  assert.equal(filterBookings(sorted, { q: '1001' }).length, 1);
  assert.equal(filterBookings(sorted, { q: '400 123' }).length, 1);

  const badAssign = applyAdminBookingAction(newer, {
    action: 'assign_helper',
    helperName: '',
    helperPhone: '123',
  });
  assert.equal(badAssign.ok, false);

  const verified = applyAdminBookingAction(
    newer,
    { action: 'verify_payment', internalNotes: 'Matched SBI UTR' },
    '2026-12-15T11:00:00.000Z',
  );
  assert.equal(verified.ok, true);
  if (!verified.ok) return;
  assert.equal(verified.updated.status, 'payment_verified');
  assert.equal(verified.updated.internalNotes, 'Matched SBI UTR');
  assert.equal(verified.emailEvent, 'payment_verified');
  assert.equal(verified.updated.statusHistory?.length, 3);

  const assigned = applyAdminBookingAction(
    verified.updated,
    {
      action: 'assign_helper',
      helperName: 'Suresh Babu',
      helperPhone: '+91 98480 99887',
    },
    '2026-12-15T12:00:00.000Z',
  );
  assert.equal(assigned.ok, true);
  if (!assigned.ok) return;
  assert.equal(assigned.updated.status, 'helper_assigned');
  assert.equal(assigned.updated.helperName, 'Suresh Babu');
  assert.equal(assigned.updated.helperPhone, '+91 98480 99887');
  assert.equal(assigned.emailEvent, 'helper_assigned');
  assert.equal(assigned.updated.statusHistory?.length, 4);
  assert.equal(assigned.updated.statusHistory?.[3].changedAt, '2026-12-15T12:00:00.000Z');
});

test('Payment verified & helper assigned emails match NRI Mitra template and include required details', () => {
  const base = {
    ref: 'NM-261218-7777',
    amount: 699,
    service: 'med' as const,
    name: 'Anitha Reddy',
    phone: '+44 7700 900123',
    email: 'anitha@example.com',
    country: 'United Kingdom',
    area: 'Kothagudem',
    date: '2026-12-26',
    slot: 'morning',
    urgency: false,
    hours: 3,
    details: sampleBookingPayload.details,
    utr: '654321987654',
    paidAt: '2026-12-18T10:00:00.000Z',
    createdAt: '2026-12-18T09:00:00.000Z',
  };

  const custPaid = formatCustomerPaymentVerifiedEmail(base);
  assert.ok(custPaid.subject.includes('Payment Received'));
  assert.ok(custPaid.text.includes('Payment received'));
  assert.ok(custPaid.html.includes('Payment Received'));
  assert.ok(custPaid.html.includes('#143D34'));

  const adminPaid = formatAdminPaymentVerifiedEmail(base);
  assert.ok(adminPaid.text.includes('NM-261218-7777'));

  const custHelper = formatCustomerHelperAssignedEmail({
    ...base,
    helperName: 'Ramesh Goud',
    helperPhone: '+91 98480 55443',
  });
  assert.ok(custHelper.subject.includes('Ramesh Goud'));
  assert.ok(custHelper.text.includes('Ramesh Goud'));
  assert.ok(custHelper.text.includes('+91 98480 55443'));
  assert.ok(custHelper.html.includes('Ramesh Goud'));
  assert.ok(custHelper.html.includes('+91 98480 55443'));

  const adminHelper = formatAdminHelperAssignedEmail({
    ...base,
    helperName: 'Ramesh Goud',
    helperPhone: '+91 98480 55443',
  });
  assert.ok(adminHelper.text.includes('Ramesh Goud'));
  assert.ok(adminHelper.text.includes('+91 98480 55443'));
});

test('Protected admin API: 401 auth guard, 429 rate limit, bookings CRUD, emails, and failure resilience', async () => {
  const prevPass = process.env.ADMIN_PASSWORD;
  const prevSecret = process.env.ADMIN_JWT_SECRET;
  const prevResend = process.env.RESEND_API_KEY;
  const prevNotify = process.env.NOTIFY_EMAIL;
  const originalFetch = globalThis.fetch;

  process.env.ADMIN_PASSWORD = 'NriMitraTestPass!99';
  process.env.ADMIN_JWT_SECRET = 'integration_jwt_secret_key_for_admin_tests';
  process.env.RESEND_API_KEY = 're_admin_test';
  process.env.NOTIFY_EMAIL = 'sahithikrishna040307@gmail.com';

  const sentEmails: CapturedResendCall[] = [];
  let failEmails = false;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input) === 'https://api.resend.com/emails') {
      if (failEmails) {
        return new Response(JSON.stringify({ message: 'Simulated Resend outage' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      const parsed = JSON.parse(String(init?.body || '{}')) as CapturedResendCall;
      sentEmails.push(parsed);
      return new Response(JSON.stringify({ id: `re_adm_${sentEmails.length}` }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return originalFetch(input, init);
  }) as typeof fetch;

  try {
    await withServer(async (baseUrl, store) => {
      // 1. Unauthenticated /api/admin/* must return 401 + X-Robots-Tag noindex + helmet headers
      const unauthRes = await originalFetch(`${baseUrl}/api/admin/bookings`);
      assert.equal(unauthRes.status, 401);
      assert.ok(unauthRes.headers.get('x-robots-tag')?.includes('noindex'));
      assert.equal(unauthRes.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(unauthRes.headers.get('x-powered-by'), null);

      const unauthPatch = await originalFetch(`${baseUrl}/api/admin/bookings/NM-000000-0000`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'verify_payment' }),
      });
      assert.equal(unauthPatch.status, 401);

      // 2. Auth status reports login mode (never leaks password)
      const statusRes = await originalFetch(`${baseUrl}/api/admin/auth/status`);
      assert.equal(statusRes.status, 200);
      const statusJson = (await statusRes.json()) as Record<string, unknown>;
      assert.deepEqual(statusJson, { mode: 'login', envConfigured: true });

      // 3. Create 2 bookings via public API & submit UTR on second one
      const b1Res = await originalFetch(`${baseUrl}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...sampleBookingPayload, name: 'First Customer' }),
      });
      const b1 = (await b1Res.json()) as { ref: string };
      await new Promise((r) => setTimeout(r, 10));

      const b2Res = await originalFetch(`${baseUrl}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sampleBookingPayload),
      });
      const b2 = (await b2Res.json()) as { ref: string };

      await originalFetch(`${baseUrl}/api/bookings/${b2.ref}/paid`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ utr: '887766554433' }),
      });

      const emailsBeforeAdminActions = sentEmails.length;

      // 4. Rate limiting on /api/admin/login (5 attempts allowed per 15 min, 6th returns 429)
      for (let i = 0; i < 5; i++) {
        const badLogin = await originalFetch(`${baseUrl}/api/admin/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Forwarded-For': '198.51.100.77',
          },
          body: JSON.stringify({ password: 'wrong-password' }),
        });
        assert.equal(badLogin.status, 401);
      }
      const rateLimited = await originalFetch(`${baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-For': '198.51.100.77',
        },
        body: JSON.stringify({ password: 'NriMitraTestPass!99' }),
      });
      assert.equal(rateLimited.status, 429);

      // 5. Valid login from another IP succeeds and returns 12h JWT
      const loginRes = await originalFetch(`${baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-For': '198.51.100.88',
        },
        body: JSON.stringify({ password: 'NriMitraTestPass!99' }),
      });
      assert.equal(loginRes.status, 200);
      const { token } = (await loginRes.json()) as { token: string };
      assert.ok(token);

      // 6. GET /api/admin/bookings returns newest first and filters properly
      const listRes = await originalFetch(`${baseUrl}/api/admin/bookings`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(listRes.status, 200);
      const listJson = (await listRes.json()) as { bookings: AdminBookingRecord[] };
      assert.deepEqual(
        listJson.bookings.map((b) => b.ref),
        [b2.ref, b1.ref],
      );

      const filteredRes = await originalFetch(
        `${baseUrl}/api/admin/bookings?status=payment_verification_pending&q=Anitha`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const filteredJson = (await filteredRes.json()) as { bookings: AdminBookingRecord[] };
      assert.equal(filteredJson.bookings.length, 1);
      assert.equal(filteredJson.bookings[0].ref, b2.ref);

      // 7. PATCH verify_payment -> sets payment_verified, emails customer "Payment received" + admin copy
      const verifyRes = await originalFetch(`${baseUrl}/api/admin/bookings/${b2.ref}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'verify_payment', internalNotes: 'UTR confirmed' }),
      });
      assert.equal(verifyRes.status, 200);
      const verifyJson = (await verifyRes.json()) as {
        ok: boolean;
        booking: AdminBookingRecord;
      };
      assert.equal(verifyJson.booking.status, 'payment_verified');
      assert.equal(verifyJson.booking.internalNotes, 'UTR confirmed');

      const verifyEmails = sentEmails.slice(emailsBeforeAdminActions);
      assert.equal(verifyEmails.length, 2);
      assert.ok(
        verifyEmails.some(
          (m) => m.to.includes('anitha@example.com') && m.text.includes('Payment received'),
        ),
      );
      assert.ok(
        verifyEmails.some((m) => m.to.includes('sahithikrishna040307@gmail.com')),
      );

      // 8. PATCH assign_helper -> saves helper, emails customer helper details + admin copy
      const assignRes = await originalFetch(`${baseUrl}/api/admin/bookings/${b2.ref}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'assign_helper',
          helperName: 'Prakash Rao',
          helperPhone: '+91 98480 66778',
        }),
      });
      assert.equal(assignRes.status, 200);
      const assignJson = (await assignRes.json()) as { booking: AdminBookingRecord };
      assert.equal(assignJson.booking.status, 'helper_assigned');
      assert.equal(assignJson.booking.helperName, 'Prakash Rao');
      assert.equal(assignJson.booking.helperPhone, '+91 98480 66778');

      const assignEmails = sentEmails.slice(emailsBeforeAdminActions + 2);
      assert.equal(assignEmails.length, 2);
      assert.ok(
        assignEmails.some(
          (m) =>
            m.to.includes('anitha@example.com') &&
            m.text.includes('Prakash Rao') &&
            m.text.includes('+91 98480 66778'),
        ),
      );
      assert.ok(
        assignEmails.some(
          (m) =>
            m.to.includes('sahithikrishna040307@gmail.com') &&
            m.text.includes('Prakash Rao'),
        ),
      );

      // 9. Email outage must NOT block status changes (mark_completed + verify_payment on b1)
      failEmails = true;
      const b1VerifyRes = await originalFetch(`${baseUrl}/api/admin/bookings/${b1.ref}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'verify_payment' }),
      });
      assert.equal(b1VerifyRes.status, 200);
      const b1VerifyJson = (await b1VerifyRes.json()) as {
        booking: AdminBookingRecord;
        notifications: { admin: { sent: boolean }; customer: { sent: boolean } };
      };
      assert.equal(b1VerifyJson.booking.status, 'payment_verified');
      assert.equal(b1VerifyJson.notifications.customer.sent, false);

      const completeRes = await originalFetch(`${baseUrl}/api/admin/bookings/${b2.ref}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: 'mark_completed' }),
      });
      assert.equal(completeRes.status, 200);
      const completeJson = (await completeRes.json()) as { booking: AdminBookingRecord };
      assert.equal(completeJson.booking.status, 'completed');
      assert.ok((completeJson.booking.statusHistory?.length ?? 0) >= 5);

      const persistedB2 = await store.get<AdminBookingRecord>('bookings', b2.ref);
      assert.equal(persistedB2?.status, 'completed');
    });
  } finally {
    globalThis.fetch = originalFetch;
    if (prevPass === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = prevPass;
    if (prevSecret === undefined) delete process.env.ADMIN_JWT_SECRET;
    else process.env.ADMIN_JWT_SECRET = prevSecret;
    if (prevResend === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = prevResend;
    if (prevNotify === undefined) delete process.env.NOTIFY_EMAIL;
    else process.env.NOTIFY_EMAIL = prevNotify;
  }
});

test('First-run setup claim works when ADMIN_PASSWORD is unset and locks afterwards', async () => {
  const prevPass = process.env.ADMIN_PASSWORD;
  delete process.env.ADMIN_PASSWORD;

  try {
    await withServer(async (baseUrl) => {
      const status1 = await fetch(`${baseUrl}/api/admin/auth/status`);
      assert.deepEqual(await status1.json(), { mode: 'setup', envConfigured: false });

      const setupRes = await fetch(`${baseUrl}/api/admin/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: 'InitialAdminPass!1' }),
      });
      assert.equal(setupRes.status, 201);
      const { token } = (await setupRes.json()) as { token: string };
      assert.ok(token);

      // Re-claiming setup is blocked (403)
      const secondSetup = await fetch(`${baseUrl}/api/admin/setup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: 'AnotherPassword!2' }),
      });
      assert.equal(secondSetup.status, 403);

      // Subsequent login works with claimed password
      const loginRes = await fetch(`${baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: 'InitialAdminPass!1' }),
      });
      assert.equal(loginRes.status, 200);
    });
  } finally {
    if (prevPass === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = prevPass;
  }
});

test('POST /api/admin/test-email requires admin token and returns exact Resend response or error', async () => {
  const prevPass = process.env.ADMIN_PASSWORD;
  const prevSecret = process.env.ADMIN_JWT_SECRET;
  const prevResend = process.env.RESEND_API_KEY;
  const prevFrom = process.env.RESEND_FROM;
  const prevNotify = process.env.NOTIFY_EMAIL;
  const originalFetch = globalThis.fetch;

  process.env.ADMIN_PASSWORD = 'AdminTestEmail!99';
  process.env.ADMIN_JWT_SECRET = 'jwt_secret_for_test_email_endpoint_123';
  process.env.NOTIFY_EMAIL = 'sahithikrishna040307@gmail.com';
  process.env.RESEND_FROM = 'NRI Mitra <onboarding@resend.dev>';

  let mode: 'ok' | 'resend_403' = 'ok';
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input) === 'https://api.resend.com/emails') {
      const parsed = JSON.parse(String(init?.body || '{}')) as { to: string[] };
      assert.deepEqual(parsed.to, ['sahithikrishna040307@gmail.com']);
      if (mode === 'resend_403') {
        return new Response(
          JSON.stringify({
            statusCode: 403,
            name: 'validation_error',
            message: 'You can only send testing emails to your own email address.',
          }),
          { status: 403, headers: { 'Content-Type': 'application/json' } },
        );
      }
      return new Response(JSON.stringify({ id: 're_diag_12345' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return originalFetch(input, init);
  }) as typeof fetch;

  try {
    await withServer(async (baseUrl) => {
      // Unauthenticated request rejected with 401
      const unauth = await originalFetch(`${baseUrl}/api/admin/test-email`, { method: 'POST' });
      assert.equal(unauth.status, 401);

      const loginRes = await originalFetch(`${baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: 'AdminTestEmail!99' }),
      });
      const { token } = (await loginRes.json()) as { token: string };

      // Missing RESEND_API_KEY -> 503 with clear error
      delete process.env.RESEND_API_KEY;
      const missingRes = await originalFetch(`${baseUrl}/api/admin/test-email`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(missingRes.status, 503);
      const missingJson = (await missingRes.json()) as {
        ok: boolean;
        sent: boolean;
        provider: string;
        error: string;
      };
      assert.equal(missingJson.ok, false);
      assert.equal(missingJson.sent, false);
      assert.equal(missingJson.provider, 'unconfigured');
      assert.ok(missingJson.error.includes('RESEND_API_KEY'));

      // Quoted RESEND_API_KEY -> normalized and returns exact Resend 200 response
      process.env.RESEND_API_KEY = '  "re_test_diag_key"  ';
      mode = 'ok';
      const okRes = await originalFetch(`${baseUrl}/api/admin/test-email`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(okRes.status, 200);
      const okJson = (await okRes.json()) as {
        ok: boolean;
        sent: boolean;
        recipient: string;
        messageId: string;
        statusCode: number;
        resend: { id: string };
      };
      assert.equal(okJson.ok, true);
      assert.equal(okJson.sent, true);
      assert.equal(okJson.recipient, 'sahithikrishna040307@gmail.com');
      assert.equal(okJson.messageId, 're_diag_12345');
      assert.equal(okJson.statusCode, 200);
      assert.deepEqual(okJson.resend, { id: 're_diag_12345' });

      // Resend error -> returns 502 with exact Resend error payload
      mode = 'resend_403';
      const errRes = await originalFetch(`${baseUrl}/api/admin/test-email`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(errRes.status, 502);
      const errJson = (await errRes.json()) as {
        ok: boolean;
        sent: boolean;
        statusCode: number;
        resend: { statusCode: number; name: string; message: string };
        error: string;
      };
      assert.equal(errJson.ok, false);
      assert.equal(errJson.sent, false);
      assert.equal(errJson.statusCode, 403);
      assert.equal(errJson.resend.name, 'validation_error');
      assert.ok(errJson.error.includes('only send testing emails'));
    });
  } finally {
    globalThis.fetch = originalFetch;
    if (prevPass === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = prevPass;
    if (prevSecret === undefined) delete process.env.ADMIN_JWT_SECRET;
    else process.env.ADMIN_JWT_SECRET = prevSecret;
    if (prevResend === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = prevResend;
    if (prevFrom === undefined) delete process.env.RESEND_FROM;
    else process.env.RESEND_FROM = prevFrom;
    if (prevNotify === undefined) delete process.env.NOTIFY_EMAIL;
    else process.env.NOTIFY_EMAIL = prevNotify;
  }
});
