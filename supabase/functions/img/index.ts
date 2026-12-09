// Proxy immagini del sito pietredirapolano.com (solo wp-content/uploads) con CORS, per il PDF del listino.
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'GET, OPTIONS' };
const OK = /^https:\/\/www\.pietredirapolano\.com\/wp-content\/uploads\/[^?#]+\.(jpe?g|png|webp)$/i;
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const u = new URL(req.url).searchParams.get('u') || '';
  if (!OK.test(u)) return new Response('URL non ammesso', { status: 400, headers: CORS });
  const r = await fetch(u);
  if (!r.ok) return new Response('Immagine non trovata', { status: r.status, headers: CORS });
  return new Response(r.body, { headers: { ...CORS, 'Content-Type': r.headers.get('content-type') || 'image/jpeg', 'Cache-Control': 'public, max-age=604800' } });
});
