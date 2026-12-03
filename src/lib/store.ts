// One JSON document per weekend in private Vercel Blob storage (D-008): `weekends/{monday}.json`.
import 'server-only';
import { get, list, put } from '@vercel/blob';
import type { WeekendDoc } from './types';

export interface WeekendStore {
  read(monday: string): Promise<WeekendDoc | null>;
  write(doc: WeekendDoc): Promise<void>;
}

/** A store under one prefix. Live weekends use `weekends/`; rehearsals use `rehearsal/` so they can never be read as live. */
export function blobStoreAt(prefix: string): WeekendStore {
  const pathOf = (monday: string) => `${prefix}${monday}.json`;
  return {
    async read(monday) {
      const r = await get(pathOf(monday), { access: 'private', useCache: false });
      if (!r || r.statusCode !== 200) return null;
      return JSON.parse(await new Response(r.stream).text()) as WeekendDoc;
    },
    async write(doc) {
      await put(pathOf(doc.monday), JSON.stringify(doc, null, 2), {
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: 'application/json',
      });
    },
  };
}

export const blobStore = blobStoreAt('weekends/');

/** Every stored Monday, oldest first. */
export async function listMondays(): Promise<string[]> {
  const out: string[] = [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: 'weekends/', cursor });
    for (const b of page.blobs) {
      const m = /weekends\/(\d{4}-\d{2}-\d{2})\.json$/.exec(b.pathname);
      if (m) out.push(m[1]);
    }
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return out.sort();
}
