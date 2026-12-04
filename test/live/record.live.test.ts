// Prints the record as the page will compute it, from every document in the private store. Run: npm run test:live
import { existsSync } from 'node:fs';
import { expect, it } from 'vitest';
import { DISPLAY_ORDER } from '../../src/lib/coverage';
import { buildRecord } from '../../src/lib/record';
import { weekendStore } from '../../src/lib/store';

for (const f of ['.env', '.env.local']) if (existsSync(f)) process.loadEnvFile(f);

it('builds the record from the stored weekends', async () => {
  const docs = await weekendStore.readAll();
  const mondays = docs.map((d) => d.monday);
  const rec = buildRecord(docs);
  const rows = DISPLAY_ORDER.map((t) => {
    const r = rec[t];
    const widest = [...r.graded].sort((a, b) => Math.abs(b.missBps) - Math.abs(a.missBps))[0];
    return `${t.padEnd(5)} graded ${String(r.graded.length).padStart(2)} · closer ${String(r.closer).padStart(2)} · median ${r.medianMissBps?.toFixed(0)} bps · ${r.first} → ${r.last} · refused ${r.refused.length} (${r.refused.map((x) => `${x.monday} ${x.reason}`).join('; ')}) · widest ${widest?.monday} ${widest?.missBps.toFixed(0)} · live ${r.live}`;
  });
  console.log(`${docs.length} documents, ${mondays[0]} → ${mondays.at(-1)}\n${rows.join('\n')}`);
  expect(docs.length).toBeGreaterThan(20);
}, 120_000);
