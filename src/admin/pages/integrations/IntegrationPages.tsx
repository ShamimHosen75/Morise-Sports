import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Copy, Trash2 } from 'lucide-react';
import { useUi } from '../../../stores/ui';
import { adminApi, type IntegrationId } from '../../services';
import { useAdminQuery, useMutate } from '../../hooks/useAdminQuery';
import { ago, day } from '../../lib';
import { EventsCard, IntegrationPage, IntegrationStatus, isConnected, keysStillNeeded } from '../../components/integration';
import { Btn, Card, Check, Empty, Loading, Notice, PageHeader, Segmented, TextInput } from '../../components/ui';

const HUB: { heading: string; items: { id: IntegrationId; name: string; text: string; to: string }[] }[] = [
  {
    heading: 'Payments', items: [
      { id: 'bkash', name: 'bKash', text: 'bKash wallet payments, e.g. an advance for printed jerseys.', to: '/admin/integrations/payments?gw=bkash' },
      { id: 'nagad', name: 'Nagad', text: 'Nagad wallet payments at checkout.', to: '/admin/integrations/payments?gw=nagad' },
      { id: 'sslcommerz', name: 'SSLCommerz', text: 'Visa, Mastercard, Amex, internet banking and other wallets.', to: '/admin/integrations/payments?gw=sslcommerz' },
    ],
  },
  { heading: 'Messaging', items: [{ id: 'whatsapp', name: 'WhatsApp Business', text: 'Order updates to customers, team alerts and replies from the dashboard (Cloud API).', to: '/admin/marketing/whatsapp' }] },
  {
    heading: 'Meta (Facebook and Instagram)', items: [
      { id: 'meta-pixel', name: 'Meta Pixel and Conversions API', text: 'Tracks visits, customizer use and WhatsApp orders for Facebook and Instagram ads.', to: '/admin/integrations/meta-pixel' },
      { id: 'meta-ads', name: 'Meta Ads reporting', text: 'Spend, clicks and purchases per ad campaign.', to: '/admin/marketing/meta-ads' },
      { id: 'meta-leads', name: 'Meta lead ads', text: 'Team-kit enquiries from lead forms arrive in Meta Leads.', to: '/admin/marketing/meta-leads' },
    ],
  },
  { heading: 'AI', items: [{ id: 'ai', name: 'AI automation (Claude)', text: 'Writes jersey descriptions in English and Bangla and drafts replies about sizes and printing.', to: '/admin/integrations/ai' }] },
  { heading: 'Analytics', items: [{ id: 'ga4', name: 'Google Analytics 4', text: 'Visits, product views, customizer use and WhatsApp orders.', to: '/admin/integrations/ga4' }] },
  { heading: 'Delivery', items: [{ id: 'steadfast', name: 'Steadfast courier', text: 'Book parcels from the order page with the cash to collect filled in.', to: '/admin/integrations/courier' }] },
  { heading: 'Developers', items: [{ id: 'webhooks', name: 'API & Webhooks', text: 'Send order events to other apps, like a Google Sheet.', to: '/admin/integrations/webhooks' }] },
];

export const IntegrationsHub = () => {
  const { data } = useAdminQuery(() => adminApi.integrations.all());
  const { run, busy } = useMutate();
  const all = HUB.flatMap((h) => h.items);
  const connected = data ? all.filter((i) => isConnected(data[i.id])).length : 0;
  const live = data ? all.filter((i) => isConnected(data[i.id]) && data[i.id].mode === 'live').length : 0;
  return (
    <>
      <PageHeader title="Integrations" intro={`${connected} of ${all.length} connected, ${live} live. Each connection starts in test mode and is switched to Live on its page. Secret keys belong on the server, never in the browser.`}
        actions={<Btn variant="outline" busy={busy} onClick={() => void run(async () => { for (const i of all) await adminApi.integrations.check(i.id); })}>Check all connections</Btn>} />
      {!data ? <Loading rows={6} /> : HUB.map((h) => (
        <section key={h.heading} className="mb-6">
          <h2 className="a-eyebrow mb-2">{h.heading}</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {h.items.map((i) => {
              const need = keysStillNeeded(data[i.id]);
              return (
                <Link key={i.id} to={i.to} className="flex flex-col rounded-card border border-line bg-surface-2 p-4 transition hover:border-fg/30">
                  <div className="flex items-start justify-between gap-2"><p className="font-bold">{i.name}</p><IntegrationStatus state={data[i.id]} /></div>
                  <p className="mt-1.5 flex-1 text-[0.85em] text-muted">{i.text}</p>
                  <p className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-[0.82em]">
                    <span className="text-muted">{need ? `Keys still needed: ${need}` : data[i.id].lastCheck ? `Checked ${ago(data[i.id].lastCheck!.at)}` : 'Not checked yet'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
};

const PAYMENT_FORMS = {
  bkash: {
    title: 'bKash', formSub: 'bKash merchant portal > Tokenized checkout', fields: [{ key: 'appKey', label: 'App key' }, { key: 'username', label: 'Username' }],
    secrets: [{ key: 'appSecret', label: 'App secret' }, { key: 'password', label: 'Password' }],
  },
  nagad: { title: 'Nagad', formSub: 'Nagad merchant portal', fields: [{ key: 'merchantId', label: 'Merchant ID' }], secrets: [{ key: 'publicKey', label: 'Nagad public key' }, { key: 'privateKey', label: 'Merchant private key' }] },
  sslcommerz: { title: 'SSLCommerz', formSub: 'SSLCommerz merchant panel > API credentials', fields: [{ key: 'storeId', label: 'Store ID' }], secrets: [{ key: 'storePassword', label: 'Store password' }] },
} as const;

/** bKash / Nagad "Send money" at checkout: works with a personal or merchant number, no API keys needed. */
const SendMoneyCard = () => {
  const { data } = useAdminQuery(() => adminApi.publicSettings.get());
  const [v, setV] = useState<{ bkash: boolean; nagad: boolean; bkashNumber: string; nagadNumber: string }>();
  const { run, busy } = useMutate();
  const toast = useUi((s) => s.toast);
  if (data && !v) setV({ bkash: Boolean(data.payments?.bkash), nagad: Boolean(data.payments?.nagad), bkashNumber: data.bkashNumber ?? '', nagadNumber: data.nagadNumber ?? '' });
  if (!v) return null;
  const valid = (n: string) => /^01[3-9]\d{8}$/.test(n.replace(/\D/g, ''));
  const save = async () => {
    if ((v.bkash && !valid(v.bkashNumber)) || (v.nagad && !valid(v.nagadNumber))) { toast({ text: 'Enter the 11-digit number for each method you turn on.', tone: 'error' }); return; }
    await run(() => adminApi.publicSettings.save({ bkashNumber: v.bkashNumber.replace(/\D/g, ''), nagadNumber: v.nagadNumber.replace(/\D/g, ''), payments: { bkash: v.bkash, nagad: v.nagad } }));
    toast({ text: 'Payment options saved. Checkout shows them from the next page load.' });
  };
  return (
    <Card className="mb-5" title="bKash and Nagad “Send money” at checkout" sub="The customer sends the total to your number and types the transaction ID. Staff check it in the bKash or Nagad app before confirming the order. No API keys needed.">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Check label="Offer bKash Send money" checked={v.bkash} onChange={(c) => setV({ ...v, bkash: c })} />
          <TextInput label="bKash number" inputMode="tel" placeholder="01XXXXXXXXX" value={v.bkashNumber} onChange={(e) => setV({ ...v, bkashNumber: e.target.value })} />
        </div>
        <div className="space-y-2">
          <Check label="Offer Nagad Send money" checked={v.nagad} onChange={(c) => setV({ ...v, nagad: c })} />
          <TextInput label="Nagad number" inputMode="tel" placeholder="01XXXXXXXXX" value={v.nagadNumber} onChange={(e) => setV({ ...v, nagadNumber: e.target.value })} />
        </div>
      </div>
      <Btn className="mt-4" busy={busy} onClick={() => void save()}>Save payment options</Btn>
    </Card>
  );
};

export const PaymentsPage = () => {
  const initial = (new URLSearchParams(window.location.search).get('gw') as keyof typeof PAYMENT_FORMS | null) ?? 'bkash';
  const [gw, setGw] = useState<keyof typeof PAYMENT_FORMS>(PAYMENT_FORMS[initial] ? initial : 'bkash');
  const f = PAYMENT_FORMS[gw];
  return (
    <>
      {adminApi.source === 'remote' && <SendMoneyCard />}
      <div className="mb-4"><Segmented label="Payment gateway" value={gw} onChange={setGw} options={[{ value: 'bkash', label: 'bKash' }, { value: 'nagad', label: 'Nagad' }, { value: 'sslcommerz', label: 'SSLCommerz' }]} /></div>
      <IntegrationPage key={gw} id={gw} title={`Payment gateways · ${f.title}`}
        intro="The shop takes Cash on Delivery today. Online payment is optional; a common use is a small advance for personalised jerseys, which can't be returned."
        notice="Payment gateways need the backend: the payment is created and verified on the server, never in the browser."
        formTitle={`Connect ${f.title}`} formSub={f.formSub} fields={[...f.fields]} secrets={[...f.secrets]}
        options={[{ key: 'advanceForPrint', label: 'Ask for an advance on printed jerseys', help: 'Plain jerseys stay Cash on Delivery.' }]}
        testHelp="Payments go to the gateway's sandbox. No real money moves." checkHelp="Asks the gateway for a sandbox token with the saved keys. Charges nothing." />
    </>
  );
};

export const AiPage = () => (
  <IntegrationPage id="ai" title="AI automation" intro="Claude, Anthropic's AI, helps write jersey descriptions in English and Bangla and drafts replies to customer messages about sizes, printing and delivery."
    formTitle="Connect Claude" formSub="console.anthropic.com > API keys"
    fields={[{ key: 'model', label: 'Model', placeholder: 'claude-sonnet-5-5', help: 'Sonnet 5.5 is a good balance of quality and cost for descriptions and replies.' }]}
    secrets={[{ key: 'apiKey', label: 'Anthropic API key', help: 'Starts with sk-ant-. Usage is billed by Anthropic to the account the key belongs to.' }]}
    options={[
      { key: 'descriptions', label: 'Write product descriptions', help: 'A “Write with AI” button on the product form.' },
      { key: 'replies', label: 'Draft replies to messages', help: 'A “Draft with AI” button in Messages. Every draft is shown to a person first.' },
    ]}
    belowForm={<Card title="Shop facts the AI may use" sub="Delivery times and charges, return rules, sizes, print options. The AI never invents facts that are not here.">
      <p className="text-[0.9em] text-muted">Taken from Delivery zones, Size guides, Editions and the Returns policy, so there's one place to keep them right.</p>
    </Card>}
    testHelp="Writing buttons return a sample draft; Claude is not called and nothing is billed." checkHelp="Sends one tiny request to Claude with the saved key and model." />
);

export const MetaPixelPage = () => (
  <IntegrationPage id="meta-pixel" title="Meta Pixel & Datasets" intro="The Meta Pixel on the shop's pages and the Conversions API from the server, so Facebook and Instagram ads see every visit and WhatsApp order."
    formTitle="Pixel and Conversions API" formSub="Meta Events Manager > Data sources"
    fields={[{ key: 'pixelId', label: 'Pixel / Dataset ID', help: 'The same number is the Pixel ID and the Dataset ID.' }, { key: 'testEventCode', label: 'Test event code (optional)', help: 'While set, server events show under Test events only.' }]}
    secrets={[{ key: 'capiToken', label: 'Conversions API access token', help: 'Events Manager > the dataset > Settings > Conversions API > Generate access token.' }]}
    options={[{ key: 'serverPurchases', label: 'Send orders from the server too', help: 'Counted once with the browser Pixel: both use the order number as the event id.' }]}
    testHelp="The Pixel is not put on shop pages, and server events go only to Events Manager > Test events." checkHelp="Reads the Pixel with the Conversions API token, to prove the server can send events to it."
    side={<EventsCard events={[
      { name: 'PageView', when: 'Every page', where: 'Browser' }, { name: 'ViewContent', when: 'Product page', where: 'Browser' },
      { name: 'CustomizeProduct', when: 'Name or number added in the customizer', where: 'Browser' }, { name: 'AddToCart', when: 'Add to bag', where: 'Browser' },
      { name: 'InitiateCheckout', when: 'Checkout opened', where: 'Browser' }, { name: 'Contact', when: 'Order sent on WhatsApp', where: 'Both' },
      { name: 'Purchase', when: 'Order confirmed by staff', where: 'Server' },
    ]} />} />
);

export const Ga4Page = () => (
  <IntegrationPage id="ga4" title="Google Analytics 4" intro="The GA4 tag on every shop page: visits, product views, customizer use, add to bag and WhatsApp orders."
    formTitle="Connect Google Analytics" formSub="GA4 > Admin > Data streams > Web"
    fields={[{ key: 'measurementId', label: 'Measurement ID', placeholder: 'G-XXXXXXXXXX', help: 'From the web data stream. Saving puts the tag on every page.' }]}
    secrets={[{ key: 'apiSecret', label: 'Measurement Protocol API secret (optional)', help: 'Lets Check connection send a test event and the server send confirmed orders.' }]}
    testHelp="The GA4 tag is not put on shop pages, so no visit or sale is recorded. Check connection still sends a test event." checkHelp="Has Google validate a test event for this measurement ID."
    side={<EventsCard events={[
      { name: 'page_view', when: 'Every page', where: 'Browser' }, { name: 'view_item', when: 'Product page', where: 'Browser' },
      { name: 'customize_jersey', when: 'Name or number added', where: 'Browser' }, { name: 'add_to_cart', when: 'Add to bag', where: 'Browser' },
      { name: 'begin_checkout', when: 'Checkout opened', where: 'Browser' }, { name: 'whatsapp_order', when: 'Order sent on WhatsApp', where: 'Browser' },
      { name: 'purchase', when: 'Order confirmed by staff', where: 'Server' },
    ]} />} />
);

export const CourierPage = () => (
  <IntegrationPage id="steadfast" title="Steadfast courier" intro="Book a Steadfast parcel from the order page in one click, with the cash to collect filled in, and read its delivery status back."
    notice={<>Keys are <b>environment variables on the server</b> (<code className="font-mono">STEADFAST_API_KEY</code>, <code className="font-mono">STEADFAST_SECRET_KEY</code>), so they can't be typed here. Pathao and RedX can be added the same way.</>}
    formTitle="Connect Steadfast" formSub="Steadfast merchant portal > API"
    secrets={[{ key: 'apiKey', label: 'API key', serverOnly: true }, { key: 'secretKey', label: 'Secret key', serverOnly: true }]}
    options={[{ key: 'booking', label: 'Book parcels with Steadfast', help: 'Shows Book courier on confirmed, printing and packed orders.' }]}
    testHelp="Book courier makes a practice booking (MOCK-…); nothing is sent to Steadfast." checkHelp="Reads the merchant balance from Steadfast with the saved keys. Books nothing."
    side={<Card title="How booking works">
      <ol className="list-decimal space-y-2 pl-5 text-[0.9em]">
        <li>Confirm the order (and finish printing), then press Book courier on it.</li>
        <li>Cash on Delivery orders send the total to collect; paid orders send ৳0.</li>
        <li>The consignment and tracking code are saved on the order.</li>
        <li>The Shipped WhatsApp message includes the tracking code.</li>
      </ol>
    </Card>} />
);

const WEBHOOK_EVENTS = ['Order placed', 'Order confirmed', 'Print done', 'Order shipped', 'Order delivered', 'Order cancelled', 'Return requested', 'Low stock', 'Contact message'];

const WebhooksBody = () => {
  const { data: hooks } = useAdminQuery(() => adminApi.webhooks.list());
  const { data: keys } = useAdminQuery(() => adminApi.webhooks.keys());
  const [url, setUrl] = useState('');
  const [desc, setDesc] = useState('');
  const [events, setEvents] = useState<string[]>(['Order placed']);
  const [keyName, setKeyName] = useState('');
  const [scopes, setScopes] = useState({ orders: true, products: true });
  const [secret, setSecret] = useState<string | null>(null);
  const { run, busy } = useMutate();
  const toast = useUi((s) => s.toast);

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^https:\/\/[^\s]+$/.test(url)) { toast({ text: 'The endpoint must start with https://', tone: 'error' }); return; }
    await run(() => adminApi.webhooks.add({ url, description: desc, events }));
    setUrl(''); setDesc('');
  };
  return (
    <div className="space-y-5">
      <Card title="Webhook endpoints" sub="Each event is POSTed as JSON and signed" bodyClass="p-0">
        {!hooks ? <div className="p-5"><Loading /></div> : !hooks.length ? <Empty>No endpoints yet.</Empty> : (
          <ul>{hooks.map((h) => (
            <li key={h.id} className="flex items-center gap-3 border-b border-line px-5 py-3 last:border-0">
              <div className="min-w-0 flex-1"><p className="truncate font-mono text-[0.88em] font-bold">{h.url}</p><p className="text-[0.8em] text-muted">{h.description || 'No description'} · {h.events.join(', ')} · added {day(h.createdAt)}</p></div>
              <button className="a-btn a-btn-ghost text-danger" aria-label="Remove endpoint" onClick={() => void run(() => adminApi.webhooks.remove(h.id))}><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}</ul>
        )}
        <form onSubmit={(e) => void add(e)} className="border-t border-line p-5">
          <p className="a-label">Add an endpoint</p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <TextInput label="Endpoint URL" placeholder="https://example.com/morise" value={url} onChange={(e) => setUrl(e.target.value)} help="Where to POST events. Must be https." />
            <TextInput label="Description (optional)" placeholder="e.g. Google Sheet sync" value={desc} onChange={(e) => setDesc(e.target.value)} />
          </div>
          <p className="a-label mt-4">Events</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {WEBHOOK_EVENTS.map((ev) => <Check key={ev} label={ev} checked={events.includes(ev)} onChange={(v) => setEvents(v ? [...events, ev] : events.filter((x) => x !== ev))} />)}
          </div>
          <Btn className="mt-4" busy={busy} disabled={!events.length}>Add endpoint</Btn>
        </form>
      </Card>
      <Card title="Recent deliveries"><Empty>Nothing sent yet.</Empty></Card>
      <Card title="API keys" sub="Read only. Send as: Authorization: Bearer <key>">
        {keys && keys.length > 0 && <ul className="mb-4 space-y-1.5 text-[0.88em]">{keys.map((k) => <li key={k.id} className="flex justify-between gap-3"><span><b>{k.name}</b> <span className="font-mono text-muted">{k.prefix}…</span></span><span className="text-muted">{[k.scopes.orders && 'orders', k.scopes.products && 'products'].filter(Boolean).join(', ')} · {day(k.createdAt)}</span></li>)}</ul>}
        {secret && (
          <div className="mb-4 rounded-btn border border-success/40 bg-success/10 p-3 text-[0.88em]">
            <p className="font-bold">Copy this key now. It won't be shown again.</p>
            <p className="mt-1 flex items-center gap-2 font-mono">{secret}<button className="a-btn a-btn-ghost min-h-[28px] px-1.5" aria-label="Copy key" onClick={() => void navigator.clipboard?.writeText(secret)}><Copy className="h-3.5 w-3.5" /></button></p>
          </div>
        )}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <TextInput label="Key name" value={keyName} onChange={(e) => setKeyName(e.target.value)} help="Which app or person will use it." />
          <div><p className="a-label">Can read</p><div className="space-y-2">
            <Check label="Orders (with customer details)" checked={scopes.orders} onChange={(v) => setScopes({ ...scopes, orders: v })} />
            <Check label="Products and stock" checked={scopes.products} onChange={(v) => setScopes({ ...scopes, products: v })} />
          </div></div>
        </div>
        <Btn className="mt-4" disabled={!keyName.trim() || (!scopes.orders && !scopes.products)} busy={busy}
          onClick={() => void run(() => adminApi.webhooks.makeKey(keyName.trim(), scopes)).then((r) => { if (r) { setSecret(r.secret); setKeyName(''); } })}>Make API key</Btn>
      </Card>
      <Card title="For developers">
        <p className="text-[0.9em]">Read endpoints (JSON, newest first, up to 100 per page), available once the backend is live:</p>
        <pre className="mt-2 overflow-x-auto rounded-btn bg-navy p-3 text-[0.8em] text-white">{`curl -H "Authorization: Bearer msk_…" https://morise-sports.vercel.app/api/v1/orders?status=requested&limit=50
curl -H "Authorization: Bearer msk_…" https://morise-sports.vercel.app/api/v1/products?limit=100&offset=0`}</pre>
        <p className="mt-2 text-[0.85em] text-muted">Each webhook carries X-Morise-Event, X-Morise-Timestamp and X-Morise-Signature (HMAC-SHA256 of timestamp + "." + raw body with the endpoint's signing secret).</p>
      </Card>
    </div>
  );
};

export const WebhooksPage = () => (
  <>
    <Notice>{adminApi.source === 'mock' ? "The API and webhooks need the backend. Endpoints and keys saved here are kept for when it's connected; nothing is sent yet." : 'Each event is sent as a JSON POST with an X-Morise-Event header naming the event. API keys work with the /functions/v1/api endpoint (see docs/BACKEND.md).'}</Notice>
    <IntegrationPage id="webhooks" title="API & Webhooks" intro="Connect other apps: webhooks tell them the moment something happens, and an API key lets them read orders and products."
      formTitle="Settings" formSub="Webhooks are signed; keys are read only"
      options={[{ key: 'enabled', label: 'API on', help: 'Turn off to stop every key at once.' }]}
      testHelp="Order, print and message events are logged but not sent to webhooks." checkHelp="Looks at the newest delivery to every active webhook."
      belowForm={<WebhooksBody />} />
  </>
);
