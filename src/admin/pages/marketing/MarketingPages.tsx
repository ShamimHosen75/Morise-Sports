import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Copy, ExternalLink, Trash2, Zap } from 'lucide-react';
import { WHATSAPP_IS_DEMO, WHATSAPP_NUMBER } from '../../../config/business';
import { taka } from '../../../lib/format';
import { useUi } from '../../../stores/ui';
import { adminApi, type AutomationSettings, type Campaign, type WhatsAppTemplates } from '../../services';
import { isSale } from '../../services/stats';
import { useAdminQuery, useMutate } from '../../hooks/useAdminQuery';
import { day, fillTemplate } from '../../lib';
import { IntegrationPage, IntegrationStatus, isConnected } from '../../components/integration';
import { DataTable, type Column } from '../../components/DataTable';
import { Btn, Card, Check, Empty, Kpi, Notice, PageHeader, Pill, Segmented, Select, TextArea, TextInput } from '../../components/ui';

const SHOP_URL = 'https://morise-sports.vercel.app';

/* ---------- Social overview ---------- */

export const SocialPage = () => {
  const { data: site } = useAdminQuery(() => adminApi.site.get());
  const { data: orders } = useAdminQuery(() => adminApi.orders.list());
  const { data: integ } = useAdminQuery(() => adminApi.integrations.all());
  const tagged = orders?.filter((o) => o.campaign && new Date(o.createdAt).getTime() > Date.now() - 30 * 864e5) ?? [];
  const bySource = tagged.reduce<Record<string, number>>((m, o) => ({ ...m, [o.campaign!]: (m[o.campaign!] ?? 0) + 1 }), {});
  return (
    <>
      <PageHeader title="Social overview" intro="The shop's social pages and what they brought in over the last 30 days." />
      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label="Orders from social links" value={tagged.length} hint="Links with a campaign tag" />
        <Kpi label="Sales from social links" value={taka(tagged.filter(isSale).reduce((s, o) => s + o.total, 0))} />
        <Kpi label="WhatsApp chats" value="—" hint="Needs WhatsApp Business" />
        <Kpi label="Meta leads" value="—" hint="Needs Meta lead ads" />
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Social pages" sub="Shown as icons in the shop footer" action={<Link to="/admin/site/footer" className="font-bold text-link hover:underline">Edit links</Link>}>
          {site && (
            <ul className="space-y-2 text-[0.92em]">
              {Object.entries(site.socials).map(([k, v]) => (
                <li key={k} className="flex justify-between gap-3">
                  <span className="font-semibold capitalize">{k === 'x' ? 'X' : k}</span>
                  {v ? <a href={v} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 truncate text-link hover:underline">{v.replace(/^https?:\/\//, '')}<ExternalLink className="h-3 w-3" /></a> : <span className="text-muted">Not added</span>}
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="Orders by source" sub="From tagged links, last 30 days" action={<Link to="/admin/marketing/campaigns" className="font-bold text-link hover:underline">Campaigns</Link>}>
          {!Object.keys(bySource).length ? <Empty>No tagged orders yet. Share links from Campaigns in posts and ads.</Empty> : (
            <ul className="space-y-2 text-[0.92em]">{Object.entries(bySource).sort((a, b) => b[1] - a[1]).map(([k, n]) => <li key={k} className="flex justify-between"><span className="font-mono">{k}</span><b>{n}</b></li>)}</ul>
          )}
        </Card>
      </div>
      <Card className="mt-5" title="Connected channels">
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {([['whatsapp', 'WhatsApp Business', '/admin/marketing/whatsapp'], ['meta-pixel', 'Meta Pixel and Conversions API', '/admin/integrations/meta-pixel'], ['meta-ads', 'Meta Ads reporting', '/admin/marketing/meta-ads'], ['meta-leads', 'Meta lead ads', '/admin/marketing/meta-leads']] as const).map(([id, name, to]) => (
            <li key={id}><Link to={to} className="flex flex-wrap items-center justify-between gap-2 rounded-btn border border-line px-3 py-2.5 text-[0.9em] font-semibold hover:border-fg/30">{name}<IntegrationStatus state={integ?.[id]} /></Link></li>
          ))}
        </ul>
      </Card>
    </>
  );
};

/* ---------- Campaigns ---------- */

const blankCampaign = (): Campaign => ({ id: '', name: '', channel: 'facebook', tag: '', landing: '/', running: true });

export const CampaignsPage = () => {
  const { data } = useAdminQuery(() => adminApi.campaigns.list());
  const { data: orders } = useAdminQuery(() => adminApi.orders.list());
  const [c, setC] = useState<Campaign>(blankCampaign);
  const { run, busy } = useMutate();
  const toast = useUi((s) => s.toast);
  const link = (x: Campaign) => `${SHOP_URL}${x.landing.startsWith('/') ? x.landing : `/${x.landing}`}?utm_source=${x.channel}&utm_campaign=${x.tag}`;
  const statsFor = (x: Campaign) => { const os = orders?.filter((o) => o.campaign === x.tag && isSale(o)) ?? []; return { n: os.length, sales: os.reduce((s, o) => s + o.total, 0) }; };
  const totals = useMemo(() => (data ?? []).reduce((t, x) => { const s = statsFor(x); return { n: t.n + s.n, sales: t.sales + s.sales }; }, { n: 0, sales: 0 }), [data, orders]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const tag = (c.tag || c.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!c.name.trim() || !tag) { toast({ text: 'Give the campaign a name.', tone: 'error' }); return; }
    await run(() => adminApi.campaigns.save({ ...c, tag, id: c.id || `cp${Date.now()}` }));
    toast({ text: 'Campaign saved. Copy its link to use in posts.' });
    setC(blankCampaign());
  };

  const columns: Column<Campaign>[] = [
    { key: 'name', header: 'Campaign', sort: (x) => x.name, cell: (x) => <div><p className="font-bold">{x.name}</p><p className="font-mono text-[0.78em] text-muted">{x.tag}</p></div> },
    { key: 'where', header: 'Where', hide: 'md', cell: (x) => <span className="capitalize">{x.channel}</span> },
    { key: 'dates', header: 'Dates', hide: 'lg', cell: (x) => <span className="text-[0.88em] text-muted">{x.startsAt ? day(x.startsAt) : '—'} → {x.endsAt ? day(x.endsAt) : 'open'}</span> },
    { key: 'orders', header: 'Orders', align: 'right', sort: (x) => statsFor(x).n, cell: (x) => statsFor(x).n },
    { key: 'sales', header: 'Sales', align: 'right', sort: (x) => statsFor(x).sales, cell: (x) => <b>{taka(statsFor(x).sales)}</b> },
    { key: 'state', header: 'State', cell: (x) => <Pill tone={x.running ? 'ok' : 'muted'}>{x.running ? 'Running' : 'Stopped'}</Pill> },
    {
      key: 'act', header: '', cell: (x) => (
        <div className="flex justify-end gap-1">
          <button className="a-btn a-btn-ghost" onClick={() => { void navigator.clipboard?.writeText(link(x)); toast({ text: 'Link copied.' }); }}><Copy className="h-4 w-4" /> Link</button>
          <button className="a-btn a-btn-ghost" onClick={() => setC(x)}>Edit</button>
          <button className="a-btn a-btn-ghost text-danger" aria-label={`Delete ${x.name}`} onClick={() => void run(() => adminApi.campaigns.remove(x.id))}><Trash2 className="h-4 w-4" /></button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Campaigns" intro="Tagged links for posts, ads and influencers, so you can see which ones bring orders. Orders count once confirmed; cancelled and returned ones are left out." />
      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi label="Running campaigns" value={data?.filter((x) => x.running).length ?? '–'} />
        <Kpi label="Orders from campaigns" value={totals.n} />
        <Kpi label="Sales from campaigns" value={taka(totals.sales)} />
        <Kpi label="Budget planned" value={taka((data ?? []).reduce((s, x) => s + (x.budget ?? 0), 0))} />
      </div>
      <Card className="mb-5" bodyClass="p-0"><DataTable rows={data} columns={columns} rowKey={(x) => x.id} empty="No campaigns yet. Add one below to get its link." /></Card>
      <Card title={c.id ? `Edit ${c.name}` : 'New campaign'}>
        <form onSubmit={(e) => void submit(e)} className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <TextInput label="Campaign name" value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} placeholder="Champions League nights" />
          <Select label="Where it runs" value={c.channel} onChange={(e) => setC({ ...c, channel: e.target.value as Campaign['channel'] })}
            options={['facebook', 'instagram', 'tiktok', 'whatsapp', 'youtube', 'other'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }))} />
          <TextInput label="Campaign tag" value={c.tag} onChange={(e) => setC({ ...c, tag: e.target.value })} placeholder="ucl-nights" help="Goes in the link as utm_campaign. Made from the name if empty." />
          <TextInput label="Landing page" value={c.landing} onChange={(e) => setC({ ...c, landing: e.target.value })} placeholder="/c/clubs" help="The page the link opens, e.g. /team/argentina." />
          <TextInput label="Coupon code (optional)" value={c.coupon ?? ''} onChange={(e) => setC({ ...c, coupon: e.target.value.toUpperCase() })} help="Orders using it count for this campaign too." />
          <TextInput label="Budget, ৳ (optional)" type="number" min={0} value={c.budget ?? ''} onChange={(e) => setC({ ...c, budget: e.target.value ? Number(e.target.value) : undefined })} />
          <TextInput label="Starts (optional)" type="date" value={c.startsAt ?? ''} onChange={(e) => setC({ ...c, startsAt: e.target.value })} />
          <TextInput label="Ends (optional)" type="date" value={c.endsAt ?? ''} onChange={(e) => setC({ ...c, endsAt: e.target.value })} />
          <TextArea label="Notes (optional)" className="md:col-span-2" rows={2} value={c.notes ?? ''} onChange={(e) => setC({ ...c, notes: e.target.value })} />
          <Check label="Running" checked={c.running} onChange={(v) => setC({ ...c, running: v })} />
          <div className="flex gap-2 md:col-span-2">
            <Btn busy={busy}>{c.id ? 'Save campaign' : 'Add campaign'}</Btn>
            {c.id && <Btn type="button" variant="ghost" onClick={() => setC(blankCampaign())}>Cancel</Btn>}
          </div>
        </form>
      </Card>
    </>
  );
};

/* ---------- Meta Ads ---------- */

const MetaAdsReport = () => {
  const [range, setRange] = useState<'7' | '30' | 'month' | 'last'>('30');
  const { data } = useAdminQuery(() => adminApi.integrations.all());
  const ok = isConnected(data?.['meta-ads']);
  return (
    <div className="mb-5">
      <div className="mb-3 flex flex-wrap gap-2">
        {([['7', 'Last 7 days'], ['30', 'Last 30 days'], ['month', 'This month'], ['last', 'Last month']] as const).map(([v, l]) => (
          <button key={v} onClick={() => setRange(v)} className={`a-btn ${range === v ? 'a-btn-dark' : 'a-btn-outline'} rounded-full`}>{l}</button>
        ))}
      </div>
      {!ok ? <Notice>Connect the ad account below to see spend, clicks and purchases here. Still needed: Ad account ID, Marketing API access token.</Notice> : (
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Kpi label="Spend" value="৳4,820" hint="Sample numbers in test mode" /><Kpi label="Link clicks" value="1,236" /><Kpi label="Purchases" value="18" /><Kpi label="Cost per purchase" value="৳268" />
        </div>
      )}
    </div>
  );
};

export const MetaAdsPage = () => (
  <IntegrationPage id="meta-ads" title="Meta Ads" intro="What Facebook and Instagram ads cost and what they brought in, per campaign."
    above={<MetaAdsReport />}
    formTitle="Connect the ad account" formSub="Meta Business Settings > Ad accounts"
    fields={[{ key: 'adAccountId', label: 'Ad account ID', placeholder: 'act_1234567890' }]}
    secrets={[{ key: 'accessToken', label: 'Marketing API access token', help: 'A System User token with the ads_read permission on this ad account.' }]}
    testHelp="The Meta Ads page shows sample numbers instead of the real report." checkHelp="Reads the ad account's name, status and currency with the saved token."
    belowForm={<p className="text-[0.85em] text-muted"><Pill>Read only</Pill> The dashboard only reads results. Ads are still made and paid for in Meta Ads Manager.</p>} />
);

/* ---------- Meta Leads ---------- */

export const MetaLeadsPage = () => (
  <IntegrationPage id="meta-leads" title="Meta Leads" intro="Leads from Facebook and Instagram lead forms, e.g. team-kit enquiries for clubs and schools ordering 10+ printed jerseys."
    above={<>
      <div className="mb-5 grid grid-cols-3 gap-3">
        <Kpi label="Waiting for a call" value={0} /><Kpi label="Latest 100 leads" value={0} /><Kpi label="Became customers" value={0} />
      </div>
      <Card className="mb-5" title="Leads" sub="Newest first"><Empty>No leads yet. They appear here as soon as someone sends a lead form.</Empty></Card>
    </>}
    formTitle="Connect the Facebook Page" formSub="The Page your lead ads run from"
    fields={[{ key: 'pageId', label: 'Facebook Page ID' }]}
    secrets={[
      { key: 'pageToken', label: 'Page access token', help: 'A long-lived Page token with leads_retrieval and pages_manage_metadata.' },
      { key: 'appSecret', label: 'App secret', help: 'Meta app > App settings > Basic. Used to check that webhooks come from Meta.' },
    ]}
    testHelp={'Leads still arrive (use Meta’s Lead Ads Testing Tool) and are marked "Test lead".'} checkHelp="Reads the Facebook Page with the saved Page token, and makes sure the app secret is saved."
    side={<Card title="Webhook" sub="Meta app > Webhooks > Page > leadgen"><p className="text-[0.9em] text-muted">Needs the backend: a server address Meta can send leads to.</p></Card>} />
);

/* ---------- WhatsApp ---------- */

const TEMPLATE_LABEL: Record<keyof WhatsAppTemplates, string> = {
  placed: 'Order received', confirmed: 'Order confirmed', printProof: 'Print proof', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled',
};
const SAMPLE_VARS = { name: 'Tanvir', order: 'MS-1042', total: '৳1,520', cod: '৳1,520', estimate: '1–2 days', tracking: 'SF8K2M1Q', print: 'TANVIR #10 (Classic Block, White)' };

/** The shop's WhatsApp number: saved in the database with the backend, else the VITE_WHATSAPP_NUMBER setting. */
const OrderNumberCard = () => {
  const remote = adminApi.source === 'remote';
  const { data } = useAdminQuery(() => adminApi.publicSettings.get());
  const [num, setNum] = useState('');
  const { run, busy } = useMutate();
  const toast = useUi((s) => s.toast);
  useEffect(() => { if (data) setNum(data.whatsappNumber ?? ''); }, [data]);
  const current = remote ? (data?.whatsappNumber || '') : WHATSAPP_NUMBER;
  const save = async () => {
    let d = num.replace(/\D/g, '');
    if (d.startsWith('01')) d = `88${d}`;
    if (!/^8801[3-9]\d{8}$/.test(d)) { toast({ text: 'Enter a Bangladeshi WhatsApp number, e.g. 01712345678.', tone: 'error' }); return; }
    await run(() => adminApi.publicSettings.save({ whatsappNumber: d }));
    setNum(d);
    toast({ text: 'WhatsApp number saved. The shop uses it from the next page load.' });
  };
  return (
    <Card title="Order number" sub="Where the shop's “Order on WhatsApp” buttons send customers">
      <div className="flex flex-wrap items-center gap-3">
        <p className="font-mono text-[1.2em] font-bold">{current ? `+${current}` : 'Not set'}</p>
        {remote ? (current ? <Pill tone="ok">Live</Pill> : <Pill tone="bad">Not set yet</Pill>) : WHATSAPP_IS_DEMO ? <Pill tone="bad">Demo number, not Morise Sports</Pill> : <Pill tone="ok">Live</Pill>}
      </div>
      {remote ? (
        <div className="mt-3 flex max-w-md flex-wrap items-end gap-2">
          <TextInput className="min-w-[200px] flex-1" label="WhatsApp number" inputMode="tel" placeholder="01XXXXXXXXX" value={num} onChange={(e) => setNum(e.target.value)} />
          <Btn busy={busy} onClick={() => void save()}>Save</Btn>
        </div>
      ) : (
        <p className="a-help mt-2">Change it with the <code className="font-mono">VITE_WHATSAPP_NUMBER</code> setting in Vercel (digits with 880), then redeploy. This is the most important launch step.</p>
      )}
    </Card>
  );
};

const WhatsAppTop = () => {
  const { data } = useAdminQuery(() => adminApi.templates.get());
  const [t, setT] = useState<WhatsAppTemplates>();
  const [preview, setPreview] = useState<keyof WhatsAppTemplates>('confirmed');
  const { run, busy } = useMutate();
  const toast = useUi((s) => s.toast);
  useEffect(() => { if (data) setT(data); }, [data]);
  return (
    <div className="mb-5 space-y-5">
      <OrderNumberCard />
      {t && (
        <Card title="Message wording" sub="Used by the reply buttons on each order. {name}, {order}, {total}, {cod}, {estimate}, {tracking} and {print} are filled in."
          action={<Btn busy={busy} onClick={() => void run(() => adminApi.templates.save(t)).then(() => toast({ text: 'Messages saved.' }))}>Save messages</Btn>}>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {(Object.keys(TEMPLATE_LABEL) as (keyof WhatsAppTemplates)[]).map((k) => (
                <TextArea key={k} label={TEMPLATE_LABEL[k]} rows={3} value={t[k]} onFocus={() => setPreview(k)} onChange={(e) => setT({ ...t, [k]: e.target.value })} />
              ))}
            </div>
            <div>
              <p className="a-label">Preview: {TEMPLATE_LABEL[preview]}</p>
              <div className="rounded-card bg-[#e7f8df] p-4 text-[0.9em] text-[#111] dark:bg-[#0b3d2e] dark:text-white">
                <p className="whitespace-pre-line rounded-btn bg-white p-3 shadow-sm dark:bg-[#005c4b]">{fillTemplate(t[preview], SAMPLE_VARS)}</p>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};

export const WhatsAppPage = () => (
  <IntegrationPage id="whatsapp" title="WhatsApp" intro="Orders arrive on WhatsApp today. Set the order number and the wording staff send. Connect WhatsApp Business (Cloud API) later to send updates automatically."
    above={<WhatsAppTop />}
    formTitle="Connect WhatsApp Business" formSub="From Meta's WhatsApp Manager > API setup"
    fields={[
      { key: 'phoneNumberId', label: 'Phone number ID', help: 'Not the phone number: the long ID shown beside it.' },
      { key: 'businessAccountId', label: 'WhatsApp Business Account ID' },
      { key: 'testNumber', label: 'Test number (test mode)', placeholder: '+8801XXXXXXXXX', help: 'Your own WhatsApp. In test mode every message goes here instead of the customer.' },
    ]}
    secrets={[
      { key: 'accessToken', label: 'Access token', help: 'A permanent System User token, not the 24-hour test token.' },
      { key: 'appSecret', label: 'App secret', help: 'Used to check incoming webhooks.' },
    ]}
    testHelp="Every message (order updates, team alerts, replies) goes to the test number instead of the customer." checkHelp="Reads the phone number from WhatsApp with the saved token. Sends nothing to anyone." />
);

/* ---------- Automations ---------- */

const EVENTS: { key: keyof AutomationSettings['whatsappOn']; label: string }[] = [
  { key: 'placed', label: 'Order placed' }, { key: 'confirmed', label: 'Order confirmed' }, { key: 'printing', label: 'Printing started' },
  { key: 'shipped', label: 'Order shipped' }, { key: 'delivered', label: 'Order delivered' }, { key: 'cancelled', label: 'Order cancelled' },
];

export const AutomationsPage = () => {
  const { data } = useAdminQuery(() => adminApi.automations.get());
  const { data: integ } = useAdminQuery(() => adminApi.integrations.all());
  const { data: notif } = useAdminQuery(() => adminApi.notifications.get());
  const { data: hooks } = useAdminQuery(() => adminApi.webhooks.list());
  const [a, setA] = useState<AutomationSettings>();
  const [mode, setMode] = useState<'flow' | 'switches'>('flow');
  const { run, busy } = useMutate();
  const toast = useUi((s) => s.toast);
  useEffect(() => { if (data) setA(data); }, [data]);
  if (!a) return null;
  const waOk = isConnected(integ?.whatsapp);
  const Chip = ({ label, on, note }: { label: string; on: boolean; note: string }) => (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-[0.8em]">
      <span className={`h-1.5 w-1.5 rounded-full ${on ? 'bg-success' : 'bg-fg/25'}`} /> <b>{label}</b> <span className="text-muted">· {note}</span>
    </span>
  );
  return (
    <>
      <PageHeader title="Automations" intro="What happens on its own when an order moves on. Every automation needs its service connected first." />
      <Segmented label="View" value={mode} onChange={setMode} options={[{ value: 'flow', label: 'Workflows' }, { value: 'switches', label: 'Switches' }]} />
      {mode === 'flow' ? (
        <Card className="mt-4" title="Workflows" sub="When this happens, then these run" bodyClass="p-0">
          <ul>
            {EVENTS.map((e) => (
              <li key={e.key} className="flex flex-wrap items-center gap-3 border-b border-line px-5 py-3.5 last:border-0">
                <span className="flex w-44 items-center gap-2 font-bold"><Zap className="h-4 w-4 text-muted" />{e.label}</span>
                <span className="flex flex-1 flex-wrap gap-2">
                  <Chip label="WhatsApp to the customer" on={a.whatsappOn[e.key] && waOk} note={!waOk ? 'WhatsApp not connected' : a.whatsappOn[e.key] ? 'On' : 'Off'} />
                  {(e.key === 'placed' || e.key === 'cancelled') && <Chip label="Alert to the team" on={Boolean(notif?.teamNumbers.length)} note={notif?.teamNumbers.length ? `${notif.teamNumbers.length} numbers` : 'No team number'} />}
                  {e.key === 'printing' && <Chip label="Print proof" on={a.whatsappOn.printing && waOk} note="Name & number preview" />}
                  {e.key === 'placed' && <Chip label="Purchase to Meta (server)" on={a.metaPurchase && isConnected(integ?.['meta-pixel'])} note={isConnected(integ?.['meta-pixel']) ? 'On' : 'No Conversions API token'} />}
                  <Chip label="Webhooks" on={Boolean(hooks?.length)} note={`${hooks?.length ?? 0} endpoints`} />
                </span>
              </li>
            ))}
          </ul>
          <p className="border-t border-line px-5 py-3 text-[0.82em] text-muted">Wording is set on the <Link to="/admin/marketing/whatsapp" className="text-link underline">WhatsApp</Link> page, team alerts on <Link to="/admin/settings/notifications" className="text-link underline">Notifications</Link>, webhooks on <Link to="/admin/integrations/webhooks" className="text-link underline">API & Webhooks</Link>.</p>
        </Card>
      ) : (
        <Card className="mt-4" title="Switch automations on or off">
          <p className="a-label">WhatsApp message to the customer when</p>
          <p className="a-help mb-3">Uses the wording on the WhatsApp page.{!waOk && ' Needs WhatsApp Business connected before anything is sent.'}</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {EVENTS.map((e) => <Check key={e.key} label={e.label} checked={a.whatsappOn[e.key]} onChange={(v) => setA({ ...a, whatsappOn: { ...a.whatsappOn, [e.key]: v } })} />)}
          </div>
          <hr className="my-5 border-line" />
          <p className="a-label">Meta</p>
          <Check label="Send each placed order to Meta as a Purchase" help="Through the Conversions API, so ads get credit even when the browser blocks the Pixel. Counted once with the Pixel." checked={a.metaPurchase} onChange={(v) => setA({ ...a, metaPurchase: v })} />
          <hr className="my-5 border-line" />
          <p className="a-label">AI</p>
          <Check label="Answer customers' WhatsApp questions with AI" help="Sizes, delivery and printing questions only. Needs AI automation connected first." checked={a.aiReplies} disabled={!isConnected(integ?.ai)} onChange={(v) => setA({ ...a, aiReplies: v })} />
          <Btn className="mt-5" busy={busy} onClick={() => void run(() => adminApi.automations.save(a)).then(() => toast({ text: 'Automations saved.' }))}>Save automations</Btn>
        </Card>
      )}
    </>
  );
};
