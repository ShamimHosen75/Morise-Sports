// Admin-only server actions: connection checks, Steadfast booking, Claude writing, API keys.
// The caller's sign-in is checked against the admin list; keys are read with the service role and never returned.
import { createClient } from 'npm:@supabase/supabase-js@2';

const URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON = Deno.env.get('SUPABASE_ANON_KEY')!;
const GRAPH = 'https://graph.facebook.com/v23.0';
const STEADFAST = 'https://portal.packzy.com/api/v1';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
class Fail extends Error {}

const admin = createClient(URL, SERVICE, { auth: { persistSession: false } });

type Integration = { id: string; mode: 'test' | 'live'; fields: Record<string, string>; options: Record<string, boolean> };

const secretsFor = async (id: string) => {
  const { data } = await admin.from('integration_secrets').select('name, value').eq('integration', id);
  return Object.fromEntries((data ?? []).map((r) => [r.name, r.value])) as Record<string, string>;
};
const integration = async (id: string): Promise<Integration> => {
  const { data } = await admin.from('settings').select('value').eq('key', 'integrations').maybeSingle();
  const all = (data?.value ?? {}) as Record<string, Integration>;
  return all[id] ?? { id, mode: 'test', fields: {}, options: {} };
};
const getJson = async (res: Response) => { const t = await res.text(); try { return JSON.parse(t); } catch { return { raw: t.slice(0, 300) }; } };

/* ---------- connection checks (read-only, nothing sent to customers) ---------- */
const check = async (id: string): Promise<string> => {
  const s = await integration(id);
  const k = await secretsFor(id);
  const f = s.fields;
  switch (id) {
    case 'steadfast': {
      const r = await fetch(`${STEADFAST}/get_balance`, { headers: { 'Api-Key': k.apiKey, 'Secret-Key': k.secretKey, 'Content-Type': 'application/json' } });
      const j = await getJson(r);
      if (!r.ok || j.status !== 200) throw new Fail(`Steadfast refused the keys (${j.message ?? r.status}).`);
      return `Keys work. Balance ৳${j.current_balance ?? 0}.`;
    }
    case 'ai': {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST', headers: { 'x-api-key': k.apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({ model: f.model || 'claude-sonnet-5-5', max_tokens: 8, messages: [{ role: 'user', content: 'Say OK.' }] }),
      });
      const j = await getJson(r);
      if (!r.ok) throw new Fail(`Anthropic said: ${j.error?.message ?? r.status}`);
      return `Claude (${f.model || 'claude-sonnet-5-5'}) answered with the saved key.`;
    }
    case 'meta-pixel': {
      const r = await fetch(`${GRAPH}/${encodeURIComponent(f.pixelId)}?fields=name&access_token=${encodeURIComponent(k.capiToken)}`);
      const j = await getJson(r);
      if (!r.ok) throw new Fail(`Meta said: ${j.error?.message ?? r.status}`);
      return `Pixel “${j.name}” found. The server can send events.`;
    }
    case 'meta-ads': {
      const acct = f.adAccountId.startsWith('act_') ? f.adAccountId : `act_${f.adAccountId}`;
      const r = await fetch(`${GRAPH}/${acct}?fields=name,currency&access_token=${encodeURIComponent(k.accessToken)}`);
      const j = await getJson(r);
      if (!r.ok) throw new Fail(`Meta said: ${j.error?.message ?? r.status}`);
      return `Ad account “${j.name}” found (${j.currency}).`;
    }
    case 'meta-leads': {
      const r = await fetch(`${GRAPH}/${encodeURIComponent(f.pageId)}?fields=name&access_token=${encodeURIComponent(k.pageToken)}`);
      const j = await getJson(r);
      if (!r.ok) throw new Fail(`Meta said: ${j.error?.message ?? r.status}`);
      return `Facebook Page “${j.name}” found.`;
    }
    case 'whatsapp': {
      const r = await fetch(`${GRAPH}/${encodeURIComponent(f.phoneNumberId)}?fields=display_phone_number,verified_name&access_token=${encodeURIComponent(k.accessToken)}`);
      const j = await getJson(r);
      if (!r.ok) throw new Fail(`Meta said: ${j.error?.message ?? r.status}`);
      return `WhatsApp number ${j.display_phone_number} (${j.verified_name}) found.`;
    }
    case 'ga4': {
      if (!/^G-[A-Z0-9]+$/i.test(f.measurementId ?? '')) throw new Fail('The Measurement ID should look like G-XXXXXXXXXX.');
      if (!k.apiSecret) return 'Measurement ID looks right. Add the API secret to test sending events from the server.';
      const r = await fetch(`https://www.google-analytics.com/debug/mp/collect?measurement_id=${encodeURIComponent(f.measurementId)}&api_secret=${encodeURIComponent(k.apiSecret)}`, {
        method: 'POST', body: JSON.stringify({ client_id: 'morise.check', events: [{ name: 'connection_check', params: {} }] }),
      });
      const j = await getJson(r);
      if (!r.ok || j.validationMessages?.length) throw new Fail(`Google said: ${j.validationMessages?.[0]?.description ?? r.status}`);
      return 'Google accepted a test event.';
    }
    case 'bkash': {
      const base = s.mode === 'live' ? 'https://tokenized.pay.bka.sh/v1.2.0-beta' : 'https://tokenized.sandbox.bka.sh/v1.2.0-beta';
      const r = await fetch(`${base}/tokenized/checkout/token/grant`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', username: f.username, password: k.password },
        body: JSON.stringify({ app_key: f.appKey, app_secret: k.appSecret }),
      });
      const j = await getJson(r);
      if (!r.ok || !j.id_token) throw new Fail(`bKash said: ${j.statusMessage ?? j.msg ?? r.status}`);
      return `${s.mode === 'live' ? 'Live' : 'Sandbox'} token received.`;
    }
    case 'sslcommerz': {
      const host = s.mode === 'live' ? 'https://securepay.sslcommerz.com' : 'https://sandbox.sslcommerz.com';
      const body = new URLSearchParams({
        store_id: f.storeId, store_passwd: k.storePassword, total_amount: '10', currency: 'BDT', tran_id: `check-${Date.now()}`,
        success_url: 'https://example.com', fail_url: 'https://example.com', cancel_url: 'https://example.com', cus_name: 'Check', cus_email: 'check@example.com',
        cus_add1: 'Dhaka', cus_city: 'Dhaka', cus_country: 'Bangladesh', cus_phone: '01700000000', shipping_method: 'NO', product_name: 'Check',
        product_category: 'Check', product_profile: 'general',
      });
      const r = await fetch(`${host}/gwprocess/v4/api.php`, { method: 'POST', body });
      const j = await getJson(r);
      if (j.status !== 'SUCCESS') throw new Fail(`SSLCommerz said: ${j.failedreason ?? r.status}`);
      return `${s.mode === 'live' ? 'Live' : 'Sandbox'} store validated.`;
    }
    case 'nagad':
      return 'Keys saved. Nagad checks them on the first payment.';
    case 'webhooks':
      return 'The API is on.';
    default:
      throw new Fail('Unknown integration.');
  }
};

/* ---------- Steadfast booking ---------- */
const bookCourier = async (orderId: string) => {
  const { data: row } = await admin.from('orders').select('*').eq('id', orderId).single();
  if (!row) throw new Fail('Order not found.');
  const o = row.data as Record<string, any>;
  if (o.courier) throw new Fail(`Already booked: ${o.courier.trackingCode}.`);
  const s = await integration('steadfast');
  const k = await secretsFor('steadfast');
  if (!k.apiKey || !k.secretKey) throw new Fail('Add the Steadfast keys first.');
  const cod = o.payment === 'cod' ? row.total : 0;
  let booking;
  if (s.mode === 'test') {
    // Test mode: prove the keys work but don't create a real parcel.
    await check('steadfast');
    booking = { provider: 'steadfast', consignmentId: `TEST-${Date.now().toString().slice(-8)}`, trackingCode: `TEST${crypto.randomUUID().slice(0, 8).toUpperCase()}`, bookedAt: new Date().toISOString(), codAmount: cod, test: true };
  } else {
    const c = o.customer;
    const r = await fetch(`${STEADFAST}/create_order`, {
      method: 'POST', headers: { 'Api-Key': k.apiKey, 'Secret-Key': k.secretKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        invoice: row.number, recipient_name: c.name, recipient_phone: c.phone,
        recipient_address: [c.address, c.area, c.district].filter(Boolean).join(', ').slice(0, 250), cod_amount: cod,
        note: (o.lines as any[]).map((l) => `${l.qty}x ${l.name} ${l.size}`).join('; ').slice(0, 250),
      }),
    });
    const j = await getJson(r);
    if (!r.ok || j.status !== 200 || !j.consignment) throw new Fail(`Steadfast said: ${j.message ?? JSON.stringify(j.errors ?? j).slice(0, 160)}`);
    booking = { provider: 'steadfast', consignmentId: String(j.consignment.consignment_id), trackingCode: j.consignment.tracking_code, bookedAt: new Date().toISOString(), codAmount: cod, test: false };
  }
  o.courier = booking;
  await admin.from('orders').update({ data: o }).eq('id', orderId);
  return booking;
};

/* ---------- Claude ---------- */
const ai = async (kind: string, context: string) => {
  const s = await integration('ai');
  const k = await secretsFor('ai');
  if (!k.apiKey) throw new Fail('Connect AI automation first.');
  const system = kind === 'description'
    ? 'You write product descriptions for Morise Sports, a jersey shop in Bangladesh. Write 2–3 short sentences in plain English about fit, fabric and who it suits, then one line in Bangla. No prices, no made-up facts, no emojis, no marketing hype.'
    : 'You draft WhatsApp replies for Morise Sports, a jersey shop in Bangladesh that sells with Cash on Delivery. Be friendly, short (under 60 words) and specific. Never promise prices, stock or dates you were not given; offer to check instead.';
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', headers: { 'x-api-key': k.apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: s.fields.model || 'claude-sonnet-5-5', max_tokens: 400, system, messages: [{ role: 'user', content: context.slice(0, 2000) }] }),
  });
  const j = await getJson(r);
  if (!r.ok) throw new Fail(`Anthropic said: ${j.error?.message ?? r.status}`);
  return (j.content ?? []).filter((c: any) => c.type === 'text').map((c: any) => c.text).join('').trim();
};

/* ---------- API keys ---------- */
const sha256 = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))).map((b) => b.toString(16).padStart(2, '0')).join('');
const makeKey = async (name: string, scopes: { orders: boolean; products: boolean }) => {
  const secret = `msk_${crypto.randomUUID().replace(/-/g, '')}${crypto.randomUUID().replace(/-/g, '').slice(0, 8)}`;
  const id = `k${Date.now().toString(36)}`;
  const key = { id, name: String(name).slice(0, 60), prefix: secret.slice(0, 8), scopes: { orders: Boolean(scopes?.orders), products: Boolean(scopes?.products) }, createdAt: new Date().toISOString() };
  await admin.from('integration_secrets').insert({ integration: 'apikey', name: await sha256(secret), value: JSON.stringify(key) });
  await admin.from('records').insert({ kind: 'apikey', id, data: key });
  return { key, secret };
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const auth = req.headers.get('Authorization') ?? '';
    const user = createClient(URL, ANON, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
    const { data: isAdmin } = await user.rpc('is_admin');
    if (isAdmin !== true) return json({ error: 'Admins only.' }, 403);
    const body = await req.json();
    switch (body.action) {
      case 'check': return json({ message: await check(String(body.id)) });
      case 'book-courier': return json(await bookCourier(String(body.orderId)));
      case 'ai': return json({ text: await ai(String(body.kind), String(body.context ?? '')) });
      case 'make-key': return json(await makeKey(body.name, body.scopes));
      default: return json({ error: 'Unknown action.' }, 400);
    }
  } catch (e) {
    const msg = e instanceof Fail ? e.message : 'Something went wrong on the server.';
    if (!(e instanceof Fail)) console.error(e);
    return json({ error: msg }, e instanceof Fail ? 422 : 500);
  }
});
