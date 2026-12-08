// Called by database triggers (pg_net) when an order is placed or changes status, or a return or message arrives.
// Sends webhooks, team WhatsApp alerts, customer WhatsApp updates (when turned on) and server-side purchase events.
import { createClient } from 'npm:@supabase/supabase-js@2';

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const GRAPH = 'https://graph.facebook.com/v23.0';

type Integration = { mode: 'test' | 'live'; fields: Record<string, string>; options: Record<string, boolean> };
const setting = async <T,>(key: string): Promise<T | undefined> => (await admin.from('settings').select('value').eq('key', key).maybeSingle()).data?.value as T | undefined;
const secrets = async (id: string) => Object.fromEntries(((await admin.from('integration_secrets').select('name, value').eq('integration', id)).data ?? []).map((r) => [r.name, r.value])) as Record<string, string>;
const taka = (n: number) => `৳${Math.round(n).toLocaleString('en-US')}`;
const fill = (t: string, v: Record<string, string>) => t.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
const sha256 = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))).map((b) => b.toString(16).padStart(2, '0')).join('');
const wa = (phone: string) => { const d = phone.replace(/\D/g, ''); return d.startsWith('880') ? d : d.startsWith('0') ? `88${d}` : d; };

const WEBHOOK_LABEL: Record<string, string> = {
  'order.created': 'Order placed', 'order.confirmed': 'Order confirmed', 'order.shipped': 'Order shipped', 'order.delivered': 'Order delivered',
  'order.cancelled': 'Order cancelled', 'order.packed': 'Print done', 'return.created': 'Return requested', 'message.created': 'Contact message', 'stock.low': 'Low stock',
};

const sendWebhooks = async (event: string, payload: unknown) => {
  const label = WEBHOOK_LABEL[event];
  if (!label) return;
  const { data } = await admin.from('records').select('data').eq('kind', 'webhook');
  await Promise.allSettled((data ?? []).map((r) => r.data as { url: string; events: string[] }).filter((h) => h.events.includes(label) && h.url.startsWith('https://'))
    .map((h) => fetch(h.url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Morise-Event': event }, body: JSON.stringify({ event, at: new Date().toISOString(), data: payload }), signal: AbortSignal.timeout(8000) })));
};

const whatsapp = async () => {
  const all = await setting<Record<string, Integration>>('integrations');
  const s = all?.whatsapp; const k = await secrets('whatsapp');
  if (!s?.fields.phoneNumberId || !k.accessToken) return null;
  return async (to: string, body: string) => {
    const target = s.mode === 'test' ? s.fields.testNumber : to;
    if (!target) return;
    const r = await fetch(`${GRAPH}/${s.fields.phoneNumberId}/messages`, {
      method: 'POST', headers: { Authorization: `Bearer ${k.accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', to: wa(target), type: 'text', text: { body } }),
    });
    if (!r.ok) console.error('whatsapp', r.status, await r.text());
  };
};

const purchaseEvents = async (row: any) => {
  const all = await setting<Record<string, Integration>>('integrations');
  const o = row.data;
  const pixel = all?.['meta-pixel']; const pk = await secrets('meta-pixel');
  if (pixel?.fields.pixelId && pk.capiToken && pixel.options.serverPurchases !== false) {
    const body: Record<string, unknown> = {
      data: [{
        event_name: 'Purchase', event_time: Math.floor(Date.now() / 1000), event_id: row.number, action_source: 'website',
        user_data: { ph: [await sha256(wa(o.customer.phone))], ct: [await sha256(String(o.customer.district).toLowerCase().replace(/\s/g, ''))], country: [await sha256('bd')] },
        custom_data: { currency: 'BDT', value: row.total, order_id: row.number, content_ids: o.lines.map((l: any) => l.productId), content_type: 'product' },
      }],
    };
    if (pixel.mode === 'test' && pixel.fields.testEventCode) body.test_event_code = pixel.fields.testEventCode;
    if (pixel.mode === 'live' || pixel.fields.testEventCode) {
      const r = await fetch(`${GRAPH}/${pixel.fields.pixelId}/events?access_token=${encodeURIComponent(pk.capiToken)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (!r.ok) console.error('capi', r.status, await r.text());
    }
  }
  const ga = all?.ga4; const gk = await secrets('ga4');
  if (ga?.mode === 'live' && ga.fields.measurementId && gk.apiSecret) {
    await fetch(`https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(ga.fields.measurementId)}&api_secret=${encodeURIComponent(gk.apiSecret)}`, {
      method: 'POST', body: JSON.stringify({ client_id: `order.${row.number}`, events: [{ name: 'purchase', params: { transaction_id: row.number, currency: 'BDT', value: row.total, items: o.lines.map((l: any) => ({ item_id: l.productId, item_name: l.name, price: l.unitPrice + l.customizationFee, quantity: l.qty })) } }] }),
    });
  }
};

const handleOrder = async (id: string, status: string, created: boolean) => {
  const { data: row } = await admin.from('orders').select('*').eq('id', id).single();
  if (!row) return;
  const o = row.data;
  const event = created ? 'order.created' : `order.${status}`;
  await sendWebhooks(event, { id: row.id, number: row.number, status: row.status, createdAt: row.created_at, ...o });

  const send = await whatsapp();
  const notif = await setting<{ teamNumbers: string[]; events: Record<string, boolean> }>('notifications');
  const autos = await setting<{ whatsappOn: Record<string, boolean>; metaPurchase: boolean }>('automations');
  const templates = await setting<Record<string, string>>('templates');
  const delivery = await setting<{ zones: { id: string; estimate: string }[] }>('delivery');
  const vars = {
    name: String(o.customer.name).split(' ')[0], order: row.number, total: taka(row.total), cod: o.payment === 'cod' ? taka(row.total) : '৳0',
    estimate: delivery?.zones.find((z) => z.id === o.zone)?.estimate ?? '', tracking: o.courier?.trackingCode ?? '',
    print: o.lines.filter((l: any) => l.customization).map((l: any) => [l.customization.name, l.customization.number].filter(Boolean).join(' ')).join(', '),
  };
  if (send && created && notif?.events.newOrder) {
    const text = `New order ${row.number}: ${taka(row.total)} from ${o.customer.name} (${o.customer.district}). ${o.lines.length} item(s).`;
    await Promise.allSettled(notif.teamNumbers.map((n) => send(n, text)));
  }
  const key = created ? 'placed' : status;
  if (send && autos?.whatsappOn?.[key] && templates?.[key]) await send(o.customer.phone, fill(templates[key], vars));
  if (!created && status === 'confirmed' && autos?.metaPurchase !== false) await purchaseEvents(row);

  // Low stock alert after a new order.
  if (created) {
    const ids = o.lines.map((l: any) => l.productId);
    const { data: low } = await admin.from('stock').select('product_id, size, qty').in('product_id', ids).lte('qty', 3);
    const hit = (low ?? []).filter((s) => o.lines.some((l: any) => l.productId === s.product_id && l.size === s.size));
    if (hit.length) {
      await sendWebhooks('stock.low', hit);
      if (send && notif?.events.lowStock) await Promise.allSettled(notif.teamNumbers.map((n) => send(n, `Low stock: ${hit.map((h) => `${h.product_id} ${h.size} (${h.qty} left)`).join(', ')}`)));
    }
  }
};

const handleRecord = async (kind: string, id: string) => {
  const { data: r } = await admin.from('records').select('data').eq('kind', kind).eq('id', id).single();
  if (!r) return;
  await sendWebhooks(`${kind}.created`, r.data);
  const send = await whatsapp();
  const notif = await setting<{ teamNumbers: string[]; events: Record<string, boolean> }>('notifications');
  const on = kind === 'message' ? notif?.events.newMessage : notif?.events.returnRequest;
  if (send && on) {
    const d = r.data as any;
    const text = kind === 'message' ? `New message from ${d.name}${d.phone ? ` (${d.phone})` : ''}: ${String(d.text).slice(0, 200)}` : `Return request for ${d.orderNumber}: ${d.productName} ${d.size}, ${d.reason}.`;
    await Promise.allSettled(notif!.teamNumbers.map((n) => send(n, text)));
  }
};

Deno.serve(async (req) => {
  const token = req.headers.get('x-hook-token') ?? '';
  const { data: t } = await admin.from('integration_secrets').select('value').eq('integration', 'system').eq('name', 'hookToken').maybeSingle();
  if (!t?.value || token !== t.value) return new Response('forbidden', { status: 403 });
  try {
    const b = await req.json();
    if (b.table === 'orders') await handleOrder(b.id, b.status, b.op === 'INSERT');
    else if (b.table === 'records' && (b.kind === 'message' || b.kind === 'return')) await handleRecord(b.kind, b.id);
    return new Response('ok');
  } catch (e) {
    console.error(e);
    return new Response('error', { status: 500 });
  }
});
