import fs from 'fs';
import path from 'path';
import { normalizeEnvValue } from './env';

export type StoreCollection = 'bookings' | 'inquiries' | 'idempotency' | 'admin';
export type StorageMode = 'supabase' | 'file';

export interface RecordStore {
  readonly mode: StorageMode;
  get<T = unknown>(collection: StoreCollection, id: string): Promise<T | null>;
  set<T = unknown>(collection: StoreCollection, id: string, value: T): Promise<void>;
  list<T = unknown>(collection: StoreCollection): Promise<T[]>;
}

type FileStoreData = Record<StoreCollection, Record<string, unknown>>;

const EMPTY_FILE_DATA: FileStoreData = {
  bookings: {},
  inquiries: {},
  idempotency: {},
  admin: {},
};

let warnedProductionFileFallback = false;

function getSupabaseConfig(): { url: string; serviceKey: string } | null {
  const url = normalizeEnvValue(process.env.SUPABASE_URL);
  const serviceKey = normalizeEnvValue(process.env.SUPABASE_SERVICE_KEY);
  if (!url || !serviceKey) {
    return null;
  }
  return {
    url: url.replace(/\/+$/, ''),
    serviceKey,
  };
}

export function getStorageMode(): StorageMode {
  return getSupabaseConfig() ? 'supabase' : 'file';
}

function createSupabaseStore(url: string, serviceKey: string): RecordStore {
  const endpoint = `${url}/rest/v1/records`;
  const authHeaders = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
  };

  return {
    mode: 'supabase',

    async get<T = unknown>(collection: StoreCollection, id: string): Promise<T | null> {
      const queryUrl = `${endpoint}?collection=eq.${encodeURIComponent(
        collection,
      )}&id=eq.${encodeURIComponent(id)}&select=data&limit=1`;

      const res = await fetch(queryUrl, {
        method: 'GET',
        headers: authHeaders,
      });

      if (!res.ok) {
        throw new Error(`Supabase read failed for ${collection} (HTTP ${res.status}).`);
      }

      const rows = (await res.json()) as Array<{ data?: T }>;
      if (!Array.isArray(rows) || rows.length === 0) {
        return null;
      }
      return (rows[0].data ?? null) as T | null;
    },

    async set<T = unknown>(collection: StoreCollection, id: string, value: T): Promise<void> {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          ...authHeaders,
          Prefer: 'resolution=merge-duplicates',
        },
        body: JSON.stringify({
          collection,
          id,
          data: value,
          updated_at: new Date().toISOString(),
        }),
      });

      if (!res.ok) {
        throw new Error(`Supabase write failed for ${collection} (HTTP ${res.status}).`);
      }
    },

    async list<T = unknown>(collection: StoreCollection): Promise<T[]> {
      const queryUrl = `${endpoint}?collection=eq.${encodeURIComponent(
        collection,
      )}&select=data&order=updated_at.desc&limit=1000`;

      const res = await fetch(queryUrl, {
        method: 'GET',
        headers: authHeaders,
      });

      if (!res.ok) {
        throw new Error(`Supabase list failed for ${collection} (HTTP ${res.status}).`);
      }

      const rows = (await res.json()) as Array<{ data?: T }>;
      if (!Array.isArray(rows)) {
        return [];
      }
      return rows
        .map((row) => row.data)
        .filter((item): item is T => item !== undefined && item !== null);
    },
  };
}

function createFileStore(filePath: string): RecordStore {
  if (process.env.NODE_ENV === 'production' && !warnedProductionFileFallback) {
    warnedProductionFileFallback = true;
    console.warn(
      '[NRI Mitra Store] SUPABASE_URL or SUPABASE_SERVICE_KEY is missing in production; falling back to local JSON file storage at data/store.json.',
    );
  }

  let operationQueue: Promise<void> = Promise.resolve();

  function enqueue<R>(task: () => Promise<R>): Promise<R> {
    const next = operationQueue.then(task, task);
    operationQueue = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }

  async function readData(): Promise<FileStoreData> {
    try {
      const raw = await fs.promises.readFile(filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<FileStoreData>;
      return {
        bookings:
          parsed.bookings && typeof parsed.bookings === 'object' ? { ...parsed.bookings } : {},
        inquiries:
          parsed.inquiries && typeof parsed.inquiries === 'object' ? { ...parsed.inquiries } : {},
        idempotency:
          parsed.idempotency && typeof parsed.idempotency === 'object'
            ? { ...parsed.idempotency }
            : {},
        admin:
          parsed.admin && typeof parsed.admin === 'object' ? { ...parsed.admin } : {},
      };
    } catch (err) {
      if ((err as NodeJS.ErrnoException)?.code === 'ENOENT') {
        return {
          bookings: { ...EMPTY_FILE_DATA.bookings },
          inquiries: { ...EMPTY_FILE_DATA.inquiries },
          idempotency: { ...EMPTY_FILE_DATA.idempotency },
          admin: { ...EMPTY_FILE_DATA.admin },
        };
      }
      throw err;
    }
  }

  async function writeData(data: FileStoreData): Promise<void> {
    const dir = path.dirname(filePath);
    await fs.promises.mkdir(dir, { recursive: true });
    const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
    await fs.promises.writeFile(tempPath, JSON.stringify(data, null, 2), 'utf8');
    await fs.promises.rename(tempPath, filePath);
  }

  return {
    mode: 'file',

    async get<T = unknown>(collection: StoreCollection, id: string): Promise<T | null> {
      return enqueue(async () => {
        const data = await readData();
        const col = data[collection] ?? {};
        if (!Object.prototype.hasOwnProperty.call(col, id)) {
          return null;
        }
        return structuredClone(col[id]) as T;
      });
    },

    async set<T = unknown>(collection: StoreCollection, id: string, value: T): Promise<void> {
      return enqueue(async () => {
        const data = await readData();
        if (!data[collection]) {
          data[collection] = {};
        }
        data[collection][id] = structuredClone(value);
        await writeData(data);
      });
    },

    async list<T = unknown>(collection: StoreCollection): Promise<T[]> {
      return enqueue(async () => {
        const data = await readData();
        const col = data[collection] ?? {};
        return Object.values(col).map((item) => structuredClone(item) as T);
      });
    },
  };
}

export function createStore(options?: { filePath?: string }): RecordStore {
  const supabase = getSupabaseConfig();
  if (supabase) {
    return createSupabaseStore(supabase.url, supabase.serviceKey);
  }
  const resolvedPath =
    options?.filePath ?? path.resolve(process.cwd(), 'data', 'store.json');
  return createFileStore(resolvedPath);
}

export async function get<T = unknown>(
  collection: StoreCollection,
  id: string,
): Promise<T | null> {
  return createStore().get<T>(collection, id);
}

export async function set<T = unknown>(
  collection: StoreCollection,
  id: string,
  value: T,
): Promise<void> {
  return createStore().set<T>(collection, id, value);
}

export async function list<T = unknown>(collection: StoreCollection): Promise<T[]> {
  return createStore().list<T>(collection);
}
