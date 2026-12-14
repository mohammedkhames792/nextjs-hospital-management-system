export const dynamic = "force-dynamic";

/** Liveness probe. The app is frontend-only (data lives in the browser), so there is nothing else to check. */
export function GET() {
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
