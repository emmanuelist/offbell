// Weekend documents in Upstash Redis (D-014, superseding the Blob store of D-008). One JSON string per weekend at
// `{ns}:{monday}`, and the set of stored Mondays at `{ns}:mondays`, so reading every weekend costs two commands
// (SMEMBERS, then one MGET) however many weekends there are. The free Blob tier ran out because each page render
// read every weekend as its own request.
import 'server-only';
import { Redis } from '@upstash/redis';
import type { WeekendDoc } from './types';

export interface WeekendStore {
  read(monday: string): Promise<WeekendDoc | null>;
  write(doc: WeekendDoc): Promise<void>;
}

/** The commands the store uses: the Upstash client, or a stand-in in tests. */
export interface KvLike {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<unknown>;
  sadd(key: string, member: string): Promise<number>;
  smembers(key: string): Promise<string[]>;
  mget(keys: string[]): Promise<(string | null)[]>;
}

let client: KvLike | null = null;
/** Reads UPSTASH_REDIS_REST_URL/TOKEN (or KV_REST_API_URL/TOKEN). Values come back as the raw JSON strings we wrote. */
function kv(): KvLike {
  if (!client) {
    const r = Redis.fromEnv({ automaticDeserialization: false, enableTelemetry: false });
    client = {
      get: (k) => r.get<string>(k),
      set: (k, v) => r.set(k, v),
      sadd: (k, m) => r.sadd(k, m),
      smembers: (k) => r.smembers<string[]>(k),
      mget: (ks) => r.mget<(string | null)[]>(ks),
    };
  }
  return client;
}

/** A store under one namespace. Live weekends use `weekends`; rehearsals use `rehearsal` so they can never be read as live. */
export function kvStoreAt(ns: string, db: () => KvLike = kv): WeekendStore & { readAll(): Promise<WeekendDoc[]> } {
  const keyOf = (monday: string) => `${ns}:${monday}`;
  const setKey = `${ns}:mondays`;
  return {
    async read(monday) {
      const raw = await db().get(keyOf(monday));
      return raw == null ? null : (JSON.parse(raw) as WeekendDoc);
    },
    async write(doc) {
      // The document first, then its Monday in the set, so the set never names a document that isn't there.
      await db().set(keyOf(doc.monday), JSON.stringify(doc));
      await db().sadd(setKey, doc.monday);
    },
    /** Every stored weekend, oldest first. */
    async readAll() {
      const mondays = (await db().smembers(setKey)).sort();
      if (!mondays.length) return [];
      const raws = await db().mget(mondays.map(keyOf));
      return raws.filter((r): r is string => r != null).map((r) => JSON.parse(r) as WeekendDoc);
    },
  };
}

/**
 * Development only: `OFFBELL_STORE_NAMESPACE=rehearsal npm run dev` shows the rehearsal store, to check pages against a
 * real rehearsal reading and its real devnet memo. Production builds always use `weekends`.
 */
export const WEEKEND_NS = process.env.NODE_ENV === 'development' && process.env.OFFBELL_STORE_NAMESPACE === 'rehearsal' ? 'rehearsal' : 'weekends';
/** Rehearsal memos are prefixed `rehearsal:` so they can never pass as a live proof. */
export const MEMO_PREFIX = WEEKEND_NS === 'rehearsal' ? 'rehearsal:' : '';

export const weekendStore = kvStoreAt(WEEKEND_NS);
