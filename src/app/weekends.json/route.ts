// The public feed of every stored weekend (DATA_CONTRACTS "Public JSON"): readings, grades, fingerprints and devnet
// proofs exactly as stored, with the source credits. CORS open, so anyone can build on it or check it.
import { feedFrom } from '@/lib/feed';
import { loadWeekends } from '@/lib/page-data';

export async function GET() {
  const { docs, error } = await loadWeekends();
  if (error) return Response.json({ error: `The weekend store couldn't be read: ${error}` }, { status: 503, headers: { 'access-control-allow-origin': '*' } });
  return Response.json(feedFrom(docs), { headers: { 'access-control-allow-origin': '*' } });
}
