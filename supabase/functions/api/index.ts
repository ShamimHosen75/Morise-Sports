// Read-only API for other apps (e.g. a Google Sheet). Auth: "Authorization: Bearer msk_..." from Admin > API & Webhooks.
//   GET /functions/v1/api/orders?since=2026-12-01   (needs the Orders scope)
//   GET /functions/v1/api/products                  (needs the Products scope)
import { createClient } from 'npm:@supabase/supabase-js@2';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' } });
const sha256 = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))).map((b) => b.toString(16).padStart(2, '0')).join('');

Deno.serve(async (req) => {
  if (req.method !== 'GET') return json({ error: 'Use GET.' }, 405);
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim();
  if (!token.startsWith('msk_')) return json({ error: 'Missing API key.' }, 401);
  const { data: k } = await admin.from('integration_secrets').select('value').eq('integration', 'apikey').eq('name', await sha256(token)).maybeSingle();
  if (!k) return json({ error: 'Unknown API key.' }, 401);
  const key = JSON.parse(k.value) as { scopes: { orders: boolean; products: boolean } };
  const path = new URL(req.url).pathname.split('/').filter(Boolean).pop();
  if (path === 'orders') {
    if (!key.scopes.orders) return json({ error: 'This key can’t read orders.' }, 403);
    const since = new URL(req.url).searchParams.get('since');
    let q = admin.from('orders').select('id, number, created_at, status, total, data').order('created_at', { ascending: false }).limit(500);
    if (since && !Number.isNaN(Date.parse(since))) q = q.gte('created_at', new Date(since).toISOString());
    const { data } = await q;
    return json((data ?? []).map((r) => ({ id: r.id, number: r.number, createdAt: r.created_at, status: r.status, total: r.total, ...r.data })));
  }
  if (path === 'products') {
    if (!key.scopes.products) return json({ error: 'This key can’t read products.' }, 403);
    const [{ data: p }, { data: s }] = await Promise.all([admin.from('products').select('id, status, data').order('position'), admin.from('stock').select('product_id, size, qty')]);
    return json((p ?? []).map((r) => ({ id: r.id, status: r.status, name: r.data.name, slug: r.data.slug, price: r.data.price, stock: Object.fromEntries((s ?? []).filter((x) => x.product_id === r.id).map((x) => [x.size, x.qty])) })));
  }
  return json({ error: 'Not found. Use /orders or /products.' }, 404);
});
