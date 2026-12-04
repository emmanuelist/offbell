// One weekend's stored document as JSON: what the proof check on the weekend page hashes, and what anyone can
// download to recompute the fingerprint themselves (DATA_CONTRACTS "WeekendDoc", "Canonical JSON").
import { attributionFor } from '@/lib/attribution';
import { FINGERPRINT_OF } from '@/lib/feed';
import { loadWeekend, weekendParams } from '@/lib/weekend-page';

export const generateStaticParams = weekendParams;

export async function GET(_req: Request, ctx: RouteContext<'/weekend/[monday]/data.json'>) {
  const { monday } = await ctx.params;
  const { doc } = await loadWeekend(monday);
  if (!doc) return Response.json({ error: `No weekend is stored for Monday ${monday}.` }, { status: 404 });
  return Response.json(
    {
      attribution: attributionFor([doc]),
      fingerprint: {
        algorithm: 'sha256',
        of: FINGERPRINT_OF,
        memo: doc.proof ? `offbell:v1:${doc.monday}:${doc.fingerprint} on Solana devnet, transaction ${doc.proof.signature}` : null,
      },
      weekend: doc,
    },
    { headers: { 'access-control-allow-origin': '*' } },
  );
}
