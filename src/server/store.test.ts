import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { createStore, getStorageMode } from './store';

test('getStorageMode returns file when Supabase env vars are missing and supabase when configured', () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_KEY;
  try {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_KEY;
    assert.equal(getStorageMode(), 'file');

    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_SERVICE_KEY = 'sb_secret_test';
    assert.equal(getStorageMode(), 'supabase');
  } finally {
    if (prevUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = prevUrl;
    if (prevKey === undefined) delete process.env.SUPABASE_SERVICE_KEY;
    else process.env.SUPABASE_SERVICE_KEY = prevKey;
  }
});

test('file store persists across separate store instances and supports upsert', async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_KEY;
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_KEY;

  const tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'nrimitra-store-'));
  const filePath = path.join(tmpDir, 'data', 'store.json');

  try {
    const store1 = createStore({ filePath });
    assert.equal(store1.mode, 'file');
    assert.equal(await store1.get('bookings', 'NM-1'), null);

    await store1.set('bookings', 'NM-1', { ref: 'NM-1', status: 'awaiting_payment' });
    await store1.set('inquiries', 'INQ-1', { id: 'INQ-1', name: 'Asha' });
    await store1.set('idempotency', 'bk:k1', { ref: 'NM-1' });

    // Read back from a fresh store instance (simulating server restart)
    const store2 = createStore({ filePath });
    const booking = await store2.get<{ ref: string; status: string }>('bookings', 'NM-1');
    assert.deepEqual(booking, { ref: 'NM-1', status: 'awaiting_payment' });
    assert.deepEqual(await store2.get('inquiries', 'INQ-1'), { id: 'INQ-1', name: 'Asha' });
    assert.deepEqual(await store2.get('idempotency', 'bk:k1'), { ref: 'NM-1' });

    // Upsert overwrites existing key cleanly
    await store2.set('bookings', 'NM-1', { ref: 'NM-1', status: 'payment_verification_pending' });
    assert.deepEqual(await store2.get('bookings', 'NM-1'), {
      ref: 'NM-1',
      status: 'payment_verification_pending',
    });

    await store2.set('bookings', 'NM-2', { ref: 'NM-2', status: 'awaiting_payment' });
    const listed = await store2.list<{ ref: string }>('bookings');
    assert.equal(listed.length, 2);
  } finally {
    await fs.promises.rm(tmpDir, { recursive: true, force: true });
    if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl;
    if (prevKey !== undefined) process.env.SUPABASE_SERVICE_KEY = prevKey;
  }
});

test('supabase store sends REST GET and Prefer: resolution=merge-duplicates POST upsert', async () => {
  const prevUrl = process.env.SUPABASE_URL;
  const prevKey = process.env.SUPABASE_SERVICE_KEY;
  const originalFetch = globalThis.fetch;

  process.env.SUPABASE_URL = 'https://proj.supabase.co/';
  process.env.SUPABASE_SERVICE_KEY = 'sb_service_key_test';

  const calls: Array<{ url: string; method: string; headers: Record<string, string>; body?: string }> =
    [];

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method || 'GET';
    const headers = (init?.headers || {}) as Record<string, string>;
    const body = init?.body ? String(init.body) : undefined;
    calls.push({ url, method, headers, body });

    if (method === 'GET') {
      return new Response(
        JSON.stringify([{ data: { ref: 'NM-999', amount: 599 } }]),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    return new Response('', { status: 201 });
  }) as typeof fetch;

  try {
    const store = createStore();
    assert.equal(store.mode, 'supabase');

    await store.set('bookings', 'NM-999', { ref: 'NM-999', amount: 599 });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, 'https://proj.supabase.co/rest/v1/records');
    assert.equal(calls[0].method, 'POST');
    assert.equal(calls[0].headers.Prefer, 'resolution=merge-duplicates');
    assert.equal(calls[0].headers.apikey, 'sb_service_key_test');
    assert.equal(calls[0].headers.Authorization, 'Bearer sb_service_key_test');

    const parsedBody = JSON.parse(calls[0].body!) as {
      collection: string;
      id: string;
      data: { ref: string; amount: number };
      updated_at: string;
    };
    assert.equal(parsedBody.collection, 'bookings');
    assert.equal(parsedBody.id, 'NM-999');
    assert.deepEqual(parsedBody.data, { ref: 'NM-999', amount: 599 });
    assert.ok(parsedBody.updated_at);

    const fetched = await store.get<{ ref: string; amount: number }>('bookings', 'NM-999');
    assert.equal(calls.length, 2);
    assert.equal(
      calls[1].url,
      'https://proj.supabase.co/rest/v1/records?collection=eq.bookings&id=eq.NM-999&select=data&limit=1',
    );
    assert.deepEqual(fetched, { ref: 'NM-999', amount: 599 });

    const listed = await store.list<{ ref: string; amount: number }>('bookings');
    assert.equal(calls.length, 3);
    assert.equal(
      calls[2].url,
      'https://proj.supabase.co/rest/v1/records?collection=eq.bookings&select=data&order=updated_at.desc&limit=1000',
    );
    assert.deepEqual(listed, [{ ref: 'NM-999', amount: 599 }]);
  } finally {
    globalThis.fetch = originalFetch;
    if (prevUrl === undefined) delete process.env.SUPABASE_URL;
    else process.env.SUPABASE_URL = prevUrl;
    if (prevKey === undefined) delete process.env.SUPABASE_SERVICE_KEY;
    else process.env.SUPABASE_SERVICE_KEY = prevKey;
  }
});
