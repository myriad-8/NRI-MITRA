import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { createApiApp } from '../../server';
import { createStore, type RecordStore } from './store';

type CapturedResendCall = {
  from: string;
  to: string[];
  reply_to?: string;
  subject: string;
  text: string;
  html: string;
};

async function withTempDir<T>(run: (dir: string) => Promise<T>): Promise<T> {
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'nri-mitra-api-test-'));
  try {
    return await run(dir);
  } finally {
    await fs.promises.rm(dir, { recursive: true, force: true });
  }
}

async function withServer(
  run: (baseUrl: string, store: RecordStore) => Promise<void>,
  options?: { store?: RecordStore },
): Promise<void> {
  const prevSupabaseUrl = process.env.SUPABASE_URL;
  const prevSupabaseKey = process.env.SUPABASE_SERVICE_KEY;
  if (!options?.store) {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_KEY;
  }

  let tempDir: string | null = null;
  let store = options?.store;
  if (!store) {
    tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'nri-mitra-api-test-'));
    store = createStore({ filePath: path.join(tempDir, 'store.json') });
  }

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
    if (tempDir) {
      await fs.promises.rm(tempDir, { recursive: true, force: true });
    }
    if (!options?.store) {
      if (prevSupabaseUrl === undefined) delete process.env.SUPABASE_URL;
      else process.env.SUPABASE_URL = prevSupabaseUrl;
      if (prevSupabaseKey === undefined) delete process.env.SUPABASE_SERVICE_KEY;
      else process.env.SUPABASE_SERVICE_KEY = prevSupabaseKey;
    }
  }
}

const validBookingPayload = {
  service: 'land',
  hours: 2,
  urgency: false,
  date: '2026-12-24',
  slot: 'morning',
  name: 'Srinivas Rao',
  phone: '+1 408 555 0199',
  email: 'srinivas@example.com',
  country: 'United States',
  area: 'Khammam',
  details: {
    familyName: 'Lakshmi Devi',
    familyPhone: '+91 98480 22334',
    city: 'Khammam',
    localityArea: 'Mamillagudem',
    pincode: '507001',
    address: 'Plot 14, Bypass Road',
    propertyType: 'Open plot',
    surveyOrPlotNumber: 'SY-204/B',
  },
};

test('End-to-end API flows: booking -> UTR pending -> contact, plus idempotency', async () => {
  const prevKey = process.env.RESEND_API_KEY;
  const prevFrom = process.env.RESEND_FROM;
  const prevNotify = process.env.NOTIFY_EMAIL;
  const originalFetch = globalThis.fetch;

  const sentEmails: CapturedResendCall[] = [];

  process.env.RESEND_API_KEY = 're_test_integration';
  process.env.RESEND_FROM = 'NRI Mitra <notifications@nrimitra.app>';
  process.env.NOTIFY_EMAIL = 'sahithikrishna040307@gmail.com';

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url === 'https://api.resend.com/emails') {
      const parsed = JSON.parse(String(init?.body || '{}')) as CapturedResendCall;
      sentEmails.push(parsed);
      return new Response(JSON.stringify({ id: `re_mock_${sentEmails.length}` }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return originalFetch(input, init);
  }) as typeof fetch;

  try {
    await withServer(async (baseUrl) => {
      // 0. Health check reports file storage and boolean env flags
      const healthRes = await originalFetch(`${baseUrl}/api/health`);
      assert.equal(healthRes.status, 200);
      const healthJson = (await healthRes.json()) as {
        ok: boolean;
        storage: string;
        env: Record<string, boolean>;
      };
      assert.equal(healthJson.ok, true);
      assert.equal(healthJson.storage, 'file');
      assert.equal(healthJson.env.RESEND_API_KEY, true);
      assert.equal(healthJson.env.RESEND_FROM, true);
      assert.equal(healthJson.env.NOTIFY_EMAIL, true);
      assert.equal(healthJson.env.SUPABASE_URL, false);
      assert.equal(healthJson.env.SUPABASE_SERVICE_KEY, false);
      assert.deepEqual(
        Object.keys(healthJson.env).sort(),
        [
          'ADMIN_JWT_SECRET',
          'ADMIN_PASSWORD',
          'NOTIFY_EMAIL',
          'RESEND_API_KEY',
          'RESEND_FROM',
          'SUPABASE_SERVICE_KEY',
          'SUPABASE_URL',
        ],
      );
      for (const val of Object.values(healthJson.env)) {
        assert.equal(typeof val, 'boolean');
      }

      // 1. Create booking (sends admin + customer email)
      const bookingRes1 = await originalFetch(`${baseUrl}/api/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Idempotency-Key': 'bk-idem-1',
        },
        body: JSON.stringify(validBookingPayload),
      });
      assert.equal(bookingRes1.status, 201);
      const bookingJson1 = (await bookingRes1.json()) as {
        ref: string;
        amount: number;
        mailNotified: boolean;
        notifications: {
          admin: { sent: boolean; provider: string };
          customer: { sent: boolean; provider: string };
        };
      };

      assert.match(bookingJson1.ref, /^NM-\d{6}-\d{4}$/);
      assert.equal(bookingJson1.amount, 599);
      assert.equal(bookingJson1.mailNotified, true);
      assert.equal(bookingJson1.notifications.admin.sent, true);
      assert.equal(bookingJson1.notifications.customer.sent, true);
      assert.equal(sentEmails.length, 2);

      const adminBookingMail = sentEmails.find((m) =>
        m.to.includes('sahithikrishna040307@gmail.com'),
      )!;
      const customerBookingMail = sentEmails.find((m) =>
        m.to.includes('srinivas@example.com'),
      )!;
      assert.ok(adminBookingMail.text.includes(bookingJson1.ref));
      assert.ok(adminBookingMail.text.includes('507001'));
      assert.ok(adminBookingMail.text.includes('Mamillagudem'));
      assert.ok(adminBookingMail.text.includes('SY-204/B'));
      assert.ok(customerBookingMail.text.includes(bookingJson1.ref));
      assert.ok(customerBookingMail.text.includes('NEXT STEPS'));

      // 1b. Retrying with same X-Idempotency-Key returns same ref and sends 0 duplicate emails
      const bookingRes2 = await originalFetch(`${baseUrl}/api/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Idempotency-Key': 'bk-idem-1',
        },
        body: JSON.stringify(validBookingPayload),
      });
      assert.equal(bookingRes2.status, 201);
      const bookingJson2 = (await bookingRes2.json()) as { ref: string; mailNotified: boolean };
      assert.equal(bookingJson2.ref, bookingJson1.ref);
      assert.equal(bookingJson2.mailNotified, true);
      assert.equal(sentEmails.length, 2);

      // 2. Submit UPI UTR (sets payment_verification_pending, sends 2 emails)
      const paidRes1 = await originalFetch(`${baseUrl}/api/bookings/${bookingJson1.ref}/paid`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ utr: '432918273645' }),
      });
      assert.equal(paidRes1.status, 200);
      const paidJson1 = (await paidRes1.json()) as {
        ok: boolean;
        status: string;
        mailNotified: boolean;
      };
      assert.equal(paidJson1.ok, true);
      assert.equal(paidJson1.status, 'payment_verification_pending');
      assert.equal(paidJson1.mailNotified, true);
      assert.equal(sentEmails.length, 4);

      const upiEmails = sentEmails.slice(2);
      const adminUpiMail = upiEmails.find((m) =>
        m.to.includes('sahithikrishna040307@gmail.com'),
      )!;
      const customerUpiMail = upiEmails.find((m) => m.to.includes('srinivas@example.com'))!;
      assert.ok(adminUpiMail.text.includes('432918273645'));
      assert.ok(adminUpiMail.text.includes('Payment verification is pending'));
      assert.ok(customerUpiMail.text.includes('432918273645'));
      assert.ok(customerUpiMail.text.includes('Payment verification is pending'));

      // 2b. Duplicate UTR submission does not send duplicate emails
      const paidRes2 = await originalFetch(`${baseUrl}/api/bookings/${bookingJson1.ref}/paid`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ utr: '432918273645' }),
      });
      assert.equal(paidRes2.status, 200);
      assert.equal(sentEmails.length, 4);

      // 3. Contact Us form sends admin notification & supports idempotency
      const contactRes1 = await originalFetch(`${baseUrl}/api/contact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Idempotency-Key': 'inq-idem-1',
        },
        body: JSON.stringify({
          name: 'Meena',
          email: 'meena@example.com',
          phone: '+61 412 345 678',
          area: 'Palwancha',
          message: 'Looking for monthly check-ins for my mother in Palwancha.',
        }),
      });
      assert.equal(contactRes1.status, 201);
      const contactJson1 = (await contactRes1.json()) as {
        ok: boolean;
        id: string;
        mailNotified: boolean;
      };
      assert.equal(contactJson1.ok, true);
      assert.equal(contactJson1.mailNotified, true);
      assert.equal(sentEmails.length, 5);
      assert.equal(sentEmails[4].reply_to, 'meena@example.com');
      assert.ok(sentEmails[4].text.includes('Palwancha'));

      const contactRes2 = await originalFetch(`${baseUrl}/api/contact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Idempotency-Key': 'inq-idem-1',
        },
        body: JSON.stringify({
          name: 'Meena',
          email: 'meena@example.com',
          phone: '+61 412 345 678',
          area: 'Palwancha',
          message: 'Looking for monthly check-ins for my mother in Palwancha.',
        }),
      });
      assert.equal(contactRes2.status, 201);
      const contactJson2 = (await contactRes2.json()) as { id: string };
      assert.equal(contactJson2.id, contactJson1.id);
      assert.equal(sentEmails.length, 5);
    });
  } finally {
    globalThis.fetch = originalFetch;
    if (prevKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = prevKey;
    if (prevFrom === undefined) delete process.env.RESEND_FROM;
    else process.env.RESEND_FROM = prevFrom;
    if (prevNotify === undefined) delete process.env.NOTIFY_EMAIL;
    else process.env.NOTIFY_EMAIL = prevNotify;
  }
});

test('Persistence across server restarts and save-before-email guarantee', async () => {
  const prevKey = process.env.RESEND_API_KEY;
  const prevSupabaseUrl = process.env.SUPABASE_URL;
  const prevSupabaseKey = process.env.SUPABASE_SERVICE_KEY;
  const originalFetch = globalThis.fetch;

  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_KEY;
  process.env.RESEND_API_KEY = 're_test_persist';

  let sentCount = 0;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input) === 'https://api.resend.com/emails') {
      sentCount += 1;
      return new Response(JSON.stringify({ id: `re_persist_${sentCount}` }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return originalFetch(input, init);
  }) as typeof fetch;

  try {
    await withTempDir(async (dir) => {
      const storePath = path.join(dir, 'store.json');
      let createdRef = '';

      // Server instance 1 creates booking
      const store1 = createStore({ filePath: storePath });
      await withServer(
        async (baseUrl) => {
          const res = await originalFetch(`${baseUrl}/api/bookings`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Idempotency-Key': 'restart-idem-1',
            },
            body: JSON.stringify(validBookingPayload),
          });
          assert.equal(res.status, 201);
          const json = (await res.json()) as { ref: string };
          createdRef = json.ref;
        },
        { store: store1 },
      );

      // Server instance 2 (fresh store reading the same store.json) serves idempotent retry & UTR submission
      const store2 = createStore({ filePath: storePath });
      await withServer(
        async (baseUrl) => {
          const retryRes = await originalFetch(`${baseUrl}/api/bookings`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Idempotency-Key': 'restart-idem-1',
            },
            body: JSON.stringify(validBookingPayload),
          });
          assert.equal(retryRes.status, 201);
          const retryJson = (await retryRes.json()) as { ref: string; mailNotified: boolean };
          assert.equal(retryJson.ref, createdRef);
          assert.equal(retryJson.mailNotified, true);
          assert.equal(sentCount, 2); // No duplicate emails sent after restart

          const paidRes = await originalFetch(`${baseUrl}/api/bookings/${createdRef}/paid`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ utr: '112233445566' }),
          });
          assert.equal(paidRes.status, 200);
          assert.equal(sentCount, 4);
        },
        { store: store2 },
      );

      const savedAfterRestart = await store2.get<{ utr?: string; status: string }>(
        'bookings',
        createdRef,
      );
      assert.ok(savedAfterRestart);
      assert.equal(savedAfterRestart.utr, '112233445566');
      assert.equal(savedAfterRestart.status, 'payment_verification_pending');
    });
  } finally {
    globalThis.fetch = originalFetch;
    if (prevKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = prevKey;
    if (prevSupabaseUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = prevSupabaseUrl;
    if (prevSupabaseKey === undefined) delete process.env.SUPABASE_SERVICE_KEY;
    else process.env.SUPABASE_SERVICE_KEY = prevSupabaseKey;
  }
});

test('Email failure resilience: saves booking/UTR/inquiry before sending even when Resend fails', async () => {
  const prevKey = process.env.RESEND_API_KEY;
  const originalFetch = globalThis.fetch;

  process.env.RESEND_API_KEY = 're_test_failing';
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input) === 'https://api.resend.com/emails') {
      return new Response(JSON.stringify({ message: 'Resend upstream error' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return originalFetch(input, init);
  }) as typeof fetch;

  try {
    await withServer(async (baseUrl, store) => {
      const bookingRes = await originalFetch(`${baseUrl}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(validBookingPayload),
      });
      assert.equal(bookingRes.status, 201);
      const bookingJson = (await bookingRes.json()) as {
        ref: string;
        mailNotified: boolean;
        notifications: {
          admin: { sent: boolean; error?: string };
          customer: { sent: boolean; error?: string };
        };
      };
      assert.match(bookingJson.ref, /^NM-\d{6}-\d{4}$/);
      assert.equal(bookingJson.mailNotified, false);
      assert.equal(bookingJson.notifications.admin.sent, false);
      assert.equal(bookingJson.notifications.admin.error, 'Resend upstream error');
      assert.equal(bookingJson.notifications.customer.sent, false);

      // Booking is saved in store even though email failed
      const persistedBooking = await store.get<{ ref: string }>('bookings', bookingJson.ref);
      assert.equal(persistedBooking?.ref, bookingJson.ref);

      const paidRes = await originalFetch(`${baseUrl}/api/bookings/${bookingJson.ref}/paid`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ utr: '998877665544' }),
      });
      assert.equal(paidRes.status, 200);
      const paidJson = (await paidRes.json()) as {
        ok: boolean;
        status: string;
        mailNotified: boolean;
      };
      assert.equal(paidJson.ok, true);
      assert.equal(paidJson.status, 'payment_verification_pending');
      assert.equal(paidJson.mailNotified, false);

      const contactRes = await originalFetch(`${baseUrl}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Rajesh',
          email: 'rajesh@example.com',
          message: 'Testing email failure resilience for contact form.',
        }),
      });
      assert.equal(contactRes.status, 201);
      const contactJson = (await contactRes.json()) as {
        ok: boolean;
        id: string;
        mailNotified: boolean;
      };
      assert.equal(contactJson.ok, true);
      assert.equal(contactJson.mailNotified, false);

      const persistedInquiry = await store.get<{ id: string }>('inquiries', contactJson.id);
      assert.equal(persistedInquiry?.id, contactJson.id);

      // Partial failure recovery: admin succeeds, customer fails -> retry sends only customer
      let callCount = 0;
      const retriedRecipients: string[] = [];
      globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
        if (String(input) === 'https://api.resend.com/emails') {
          callCount += 1;
          const payload = JSON.parse(String(init?.body || '{}')) as { to: string[] };
          retriedRecipients.push(...payload.to);
          if (callCount === 2) {
            return new Response(JSON.stringify({ message: 'Temporary customer failure' }), {
              status: 500,
              headers: { 'Content-Type': 'application/json' },
            });
          }
          return new Response(JSON.stringify({ id: `re_partial_${callCount}` }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return originalFetch(input, init);
      }) as typeof fetch;

      const partial1 = await originalFetch(`${baseUrl}/api/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Idempotency-Key': 'partial-idem-1',
        },
        body: JSON.stringify(validBookingPayload),
      });
      const partialJson1 = (await partial1.json()) as {
        mailNotified: boolean;
        notifications: { admin: { sent: boolean }; customer: { sent: boolean } };
      };
      assert.equal(partialJson1.mailNotified, false);
      assert.equal(partialJson1.notifications.admin.sent, true);
      assert.equal(partialJson1.notifications.customer.sent, false);

      const partial2 = await originalFetch(`${baseUrl}/api/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Idempotency-Key': 'partial-idem-1',
        },
        body: JSON.stringify(validBookingPayload),
      });
      const partialJson2 = (await partial2.json()) as {
        mailNotified: boolean;
        notifications: { admin: { sent: boolean }; customer: { sent: boolean } };
      };
      assert.equal(partialJson2.mailNotified, true);
      assert.equal(partialJson2.notifications.admin.sent, true);
      assert.equal(partialJson2.notifications.customer.sent, true);
      assert.deepEqual(retriedRecipients, [
        'sahithikrishna040307@gmail.com',
        'srinivas@example.com',
        'srinivas@example.com',
      ]);
    });
  } finally {
    globalThis.fetch = originalFetch;
    if (prevKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = prevKey;
  }
});

test('Health check without Resend key & globalErrorHandler returns friendly JSON errors', async () => {
  const prevKey = process.env.RESEND_API_KEY;
  delete process.env.RESEND_API_KEY;

  const failingStore: RecordStore = {
    mode: 'file',
    async get() {
      return null;
    },
    async set() {
      throw new Error('Disk quota exceeded');
    },
    async list() {
      return [];
    },
  };

  try {
    await withServer(
      async (baseUrl) => {
        const healthRes = await fetch(`${baseUrl}/api/health`);
        assert.equal(healthRes.status, 200);
        const healthJson = (await healthRes.json()) as {
          ok: boolean;
          storage: string;
          env: Record<string, boolean>;
        };
        assert.equal(healthJson.ok, true);
        assert.equal(healthJson.storage, 'file');
        assert.equal(healthJson.env.RESEND_API_KEY, false);

        // Malformed JSON -> 400 friendly JSON
        const badJsonRes = await fetch(`${baseUrl}/api/bookings`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '{"service": ',
        });
        assert.equal(badJsonRes.status, 400);
        assert.deepEqual(await badJsonRes.json(), {
          error: 'Invalid JSON request body.',
        });

        // Unhandled store write error -> 500 friendly JSON (never HTML stack trace)
        const errorRes = await fetch(`${baseUrl}/api/bookings`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(validBookingPayload),
        });
        assert.equal(errorRes.status, 500);
        const errorJson = (await errorRes.json()) as { error: string };
        assert.ok(errorJson.error.includes('Something went wrong'));
        assert.ok(!errorJson.error.includes('Disk quota exceeded'));
      },
      { store: failingStore },
    );
  } finally {
    if (prevKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = prevKey;
  }
});
