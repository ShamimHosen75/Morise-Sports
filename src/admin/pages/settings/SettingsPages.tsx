import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { WHATSAPP_IS_DEMO, STORE, DELIVERY_ZONES, RETURNS } from '../../../config/business';
import { CUSTOMIZATION } from '../../../config/customization';
import { useTheme } from '../../../stores/theme';
import { useUi } from '../../../stores/ui';
import { cn } from '../../../lib/format';
import { adminApi, type DeliverySettings, type IntegrationId, type NotificationSettings, type SiteContent } from '../../services';
import type { PublicSettings } from '../../../lib/shopData';
import { useAdminQuery, useMutate } from '../../hooks/useAdminQuery';
import { usePrefs } from '../../hooks/usePrefs';
import { when } from '../../lib';
import { SETTINGS_NAV } from '../../layout/nav';
import { IntegrationStatus, isConnected } from '../../components/integration';
import { Btn, Card, Check, Loading, PageHeader, Pill, TextInput } from '../../components/ui';
import { supabase } from '../../../lib/supabase';
import { useAdminUser } from '../../layout/Gate';

export const INTEGRATION_NAMES: [IntegrationId, string, string][] = [
  ['bkash', 'bKash', '/admin/integrations/payments'],
  ['nagad', 'Nagad', '/admin/integrations/payments'],
  ['sslcommerz', 'SSLCommerz', '/admin/integrations/payments'],
  ['whatsapp', 'WhatsApp Business', '/admin/marketing/whatsapp'],
  ['meta-pixel', 'Meta Pixel and Conversions API', '/admin/integrations/meta-pixel'],
  ['meta-ads', 'Meta Ads reporting', '/admin/marketing/meta-ads'],
  ['meta-leads', 'Meta lead ads', '/admin/marketing/meta-leads'],
  ['ai', 'AI automation (Claude)', '/admin/integrations/ai'],
  ['ga4', 'Google Analytics 4', '/admin/integrations/ga4'],
  ['steadfast', 'Steadfast courier', '/admin/integrations/courier'],
  ['webhooks', 'API and webhooks', '/admin/integrations/webhooks'],
];

const DESCRIPTIONS: Record<string, string> = {
  '/admin/settings/appearance': 'How the dashboard looks for you on this browser.',
  '/admin/settings/security': 'Sign-in, two-step login and signed-in devices.',
  '/admin/settings/notifications': 'WhatsApp alerts to the team for new orders, print jobs and low stock.',
  '/admin/marketing/social': 'Social pages, connected channels and orders from social links.',
  '/admin/marketing/campaigns': 'Tagged links for posts and ads, and orders per campaign.',
  '/admin/marketing/meta-ads': 'Spend and results from Facebook and Instagram ads.',
  '/admin/marketing/meta-leads': 'Leads from Facebook and Instagram lead forms.',
  '/admin/marketing/whatsapp': 'The order number, message wording and WhatsApp Business.',
  '/admin/marketing/automations': 'What happens automatically when an order moves on.',
  '/admin/integrations': 'Every connected service in one place.',
  '/admin/integrations/payments': 'bKash, Nagad and cards through SSLCommerz.',
  '/admin/integrations/ai': 'Claude writes jersey descriptions and reply drafts.',
  '/admin/integrations/meta-pixel': 'Track visits and orders for Facebook and Instagram ads.',
  '/admin/integrations/ga4': 'Visits, product views and orders in Google Analytics.',
  '/admin/integrations/courier': 'Book Steadfast parcels from the order page.',
  '/admin/integrations/webhooks': 'Send order events to other apps.',
};

/** What the owner still needs to confirm before launch. With the backend, read from the saved settings. */
const setupItems = (live?: { pub: PublicSettings; site: SiteContent; delivery: DeliverySettings }) => [
  { done: live ? Boolean(live.pub.whatsappNumber) : !WHATSAPP_IS_DEMO, label: 'Real WhatsApp order number', to: '/admin/marketing/whatsapp' },
  { done: live ? live.delivery.zones.some((z, i) => z.fee !== DELIVERY_ZONES[i]?.fee || z.estimate !== DELIVERY_ZONES[i]?.estimate) : !DELIVERY_ZONES.some((z) => z.placeholder), label: 'Delivery fees and times', to: '/admin/delivery' },
  { done: live ? live.site.policies.returns.body.trim() !== RETURNS.summary : !RETURNS.placeholder, label: 'Return and exchange terms', to: '/admin/site/policy/returns' },
  { done: !CUSTOMIZATION.placeholder, label: 'Name, number and badge print prices', to: '/admin/editions' },
  { done: live ? live.site.contact.phone !== STORE.phone.value && live.site.contact.email !== STORE.email.value : !STORE.phone.placeholder && !STORE.email.placeholder, label: 'Shop phone, email and address', to: '/admin/site/contact' },
  { done: !STORE.catalogIsSample, label: 'Confirmed BDT prices (some converted from rupees)', to: '/admin/products' },
  { done: false, label: 'White logo for dark backgrounds', to: '/admin/media' },
  { done: adminApi.source === 'remote', label: 'Backend for real orders and admin login', to: '/admin/settings/security' },
];

export const SettingsOverview = () => {
  const { data } = useAdminQuery(() => adminApi.integrations.all());
  const { run, busy } = useMutate();
  const toast = useUi((s) => s.toast);
  const connected = data ? INTEGRATION_NAMES.filter(([id]) => isConnected(data[id])).length : 0;
  const live = data ? INTEGRATION_NAMES.filter(([id]) => isConnected(data[id]) && data[id].mode === 'live').length : 0;
  const checkAll = async () => {
    if (!data) return;
    await run(async () => { for (const [id] of INTEGRATION_NAMES) if (Object.values(data[id].secrets).some(Boolean) || Object.values(data[id].fields).some(Boolean)) await adminApi.integrations.check(id); });
    toast({ text: 'Checked every connection with saved keys.' });
  };
  const { data: pub } = useAdminQuery(() => adminApi.publicSettings.get());
  const { data: site } = useAdminQuery(() => adminApi.site.get());
  const { data: delivery } = useAdminQuery(() => adminApi.delivery.get());
  const items = setupItems(adminApi.source === 'remote' && pub && site && delivery ? { pub, site, delivery } : undefined);
  const reset = async () => { await adminApi.resetSampleData(); window.location.reload(); };

  return (
    <>
      <PageHeader title="Settings" intro="Marketing, WhatsApp, payments, AI and the other services the shop connects to, plus what's left to set up before launch." />
      <Card className="mb-5" title="Before launch" sub={`${items.filter((i) => i.done).length} of ${items.length} done. The shop tags these "To be confirmed" until they are.`}>
        <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
          {items.map((i) => (
            <li key={i.label}>
              <Link to={i.to} className="flex items-center gap-2.5 rounded-btn border border-line px-3 py-2.5 text-[0.9em] hover:border-fg/30">
                {i.done ? <CheckCircle2 className="h-4 w-4 shrink-0 text-success" /> : <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />}
                <span className={cn('flex-1', i.done && 'text-muted line-through')}>{i.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Card>
      <Card className="mb-6" title="Connections" sub={`${connected} of ${INTEGRATION_NAMES.length} connected · ${live} live`} action={<Link to="/admin/integrations" className="font-bold text-link hover:underline">All integrations</Link>}>
        {!data ? <Loading /> : (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {INTEGRATION_NAMES.map(([id, name, to]) => (
              <li key={id}><Link to={to} className="flex min-h-[48px] flex-wrap items-center justify-between gap-2 rounded-btn border border-line px-3 py-2 text-[0.9em] font-semibold hover:border-fg/30">{name}<IntegrationStatus state={data[id]} /></Link></li>
            ))}
          </ul>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
          <Btn variant="outline" busy={busy} onClick={() => void checkAll()}>Check all connections</Btn>
          <p className="max-w-lg text-[0.82em] text-muted">Runs a read-only check on every integration with saved keys. Nothing is sent to customers. Each connection starts in test mode.</p>
        </div>
      </Card>
      {SETTINGS_NAV.map((s, i) => (
        <section key={i} className="mb-6">
          <h2 className="a-eyebrow mb-2">{s.heading ?? 'General'}</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {s.items.filter((it) => it.to !== '/admin/settings').map((it) => (
              <Link key={it.to} to={it.to} className="rounded-card border border-line bg-surface-2 p-4 transition hover:border-fg/30">
                <p className="flex items-center gap-2 font-bold"><it.icon className="h-4 w-4 text-muted" />{it.label}</p>
                <p className="mt-1 text-[0.85em] text-muted">{DESCRIPTIONS[it.to]}</p>
              </Link>
            ))}
          </div>
        </section>
      ))}
      {adminApi.source === 'mock' && (
        <Card title="Sample data" sub="Start again with fresh sample orders, stock and messages. Only affects this browser.">
          <Btn variant="danger" onClick={() => void reset()}>Reset sample data</Btn>
        </Card>
      )}
    </>
  );
};

const Choice = ({ selected, onSelect, title, sub, preview }: { selected: boolean; onSelect: () => void; title: string; sub: string; preview: React.ReactNode }) => (
  <button type="button" role="radio" aria-checked={selected} onClick={onSelect}
    className={cn('rounded-card border-2 p-3 text-left transition', selected ? 'border-navy dark:border-lime' : 'border-line hover:border-fg/30')}>
    <div className="h-20 overflow-hidden rounded-btn border border-line bg-surface">{preview}</div>
    <p className="mt-3 flex items-center gap-2 font-bold"><span className={cn('h-3.5 w-3.5 rounded-full border-2', selected ? 'border-navy bg-navy dark:border-lime dark:bg-lime' : 'border-line')} />{title}</p>
    <p className="ml-5.5 mt-0.5 pl-[22px] text-[0.84em] text-muted">{sub}</p>
  </button>
);

export const AppearancePage = () => {
  const { prefs, setPrefs } = usePrefs();
  const { theme, set: setTheme } = useTheme();
  const [draft, setDraft] = useState(prefs);
  const toast = useUi((s) => s.toast);
  return (
    <>
      <PageHeader title="Appearance" intro="How the dashboard looks for you. Saved on this browser only, so each person and device can choose their own." />
      <Card>
        <p className="a-label">Sidebar</p>
        <div role="radiogroup" aria-label="Sidebar" className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Choice selected={draft.sidebar === 'full'} onSelect={() => setDraft({ ...draft, sidebar: 'full' })} title="Full" sub="Icons and names. Best on most screens."
            preview={<div className="flex h-full"><div className="w-1/3 space-y-1.5 border-r border-line p-2">{[0, 1, 2, 3].map((i) => <div key={i} className={cn('h-1.5 rounded', i === 2 ? 'bg-navy dark:bg-lime' : 'bg-fg/15')} />)}</div></div>} />
          <Choice selected={draft.sidebar === 'icons'} onSelect={() => setDraft({ ...draft, sidebar: 'icons' })} title="Icons only" sub="A narrow sidebar that leaves more room for tables."
            preview={<div className="flex h-full"><div className="flex w-8 flex-col items-center gap-1.5 border-r border-line p-2">{[0, 1, 2, 3].map((i) => <div key={i} className={cn('h-1.5 w-1.5 rounded-full', i === 2 ? 'bg-navy dark:bg-lime' : 'bg-fg/20')} />)}</div></div>} />
        </div>
        <p className="a-label mt-6">Text size</p>
        <div role="radiogroup" aria-label="Text size" className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <Choice selected={draft.textSize === 'standard'} onSelect={() => setDraft({ ...draft, textSize: 'standard' })} title="Standard" sub="The usual size."
            preview={<p className="p-3 text-[14px]">Order MS-1042 · ৳1,290</p>} />
          <Choice selected={draft.textSize === 'larger'} onSelect={() => setDraft({ ...draft, textSize: 'larger' })} title="Larger" sub="Everything a little bigger, easier to read."
            preview={<p className="p-3 text-[16px]">Order MS-1042 · ৳1,290</p>} />
        </div>
        <p className="a-label mt-6">Theme</p>
        <div className="flex gap-2">
          {(['light', 'dark'] as const).map((t) => <button key={t} type="button" aria-pressed={theme === t} onClick={() => setTheme(t)} className={cn('a-btn', theme === t ? 'a-btn-dark' : 'a-btn-outline')}>{t === 'light' ? 'Light' : 'Dark'}</button>)}
        </div>
        <p className="a-help">Shared with the shop on this browser. Shoppers still get light by default.</p>
        <Btn className="mt-6" onClick={() => { setPrefs(draft); toast({ text: 'Appearance saved.' }); }}>Save appearance</Btn>
      </Card>
    </>
  );
};

const LiveSecurity = () => {
  const db = supabase!;
  const toast = useUi((s) => s.toast);
  const me = useAdminUser((s) => s.email);
  const { data: signIns } = useAdminQuery(() => adminApi.security.signIns());
  const [team, setTeam] = useState<string[]>();
  const [newEmail, setNewEmail] = useState('');
  const [pw, setPw] = useState('');
  const [factor, setFactor] = useState<{ id: string; verified: boolean } | null>(null);
  const [enroll, setEnroll] = useState<{ id: string; qr: string; secret: string } | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const loadTeam = async () => { const { data } = await db.from('admin_users').select('email').order('created_at'); setTeam((data ?? []).map((r) => r.email as string)); };
  const loadFactor = async () => { const { data } = await db.auth.mfa.listFactors(); const f = data?.totp.find((x) => x.status === 'verified'); setFactor(f ? { id: f.id, verified: true } : null); };
  useEffect(() => { void loadTeam(); void loadFactor(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const act = async (fn: () => Promise<{ error: { message: string } | null }>, okText: string) => {
    setBusy(true); const { error } = await fn(); setBusy(false);
    toast(error ? { text: error.message, tone: 'error' } : { text: okText });
    return !error;
  };
  const addAdmin = async () => {
    const e = newEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) { toast({ text: 'That email doesn’t look right.', tone: 'error' }); return; }
    if (await act(async () => db.from('admin_users').insert({ email: e }), `${e} can now set up an admin account.`)) { setNewEmail(''); void loadTeam(); }
  };
  const startEnroll = async () => {
    // Clear half-finished setups first so a new QR code can be made.
    const { data } = await db.auth.mfa.listFactors();
    for (const f of data?.all ?? []) if (f.status !== 'verified') await db.auth.mfa.unenroll({ factorId: f.id });
    const r = await db.auth.mfa.enroll({ factorType: 'totp', friendlyName: `Morise admin ${Date.now()}` });
    if (r.error) { toast({ text: r.error.message, tone: 'error' }); return; }
    setEnroll({ id: r.data.id, qr: r.data.totp.qr_code, secret: r.data.totp.secret });
  };
  const finishEnroll = async () => {
    if (!enroll) return;
    if (await act(async () => db.auth.mfa.challengeAndVerify({ factorId: enroll.id, code: code.trim() }), 'Two-step login is on.')) { setEnroll(null); setCode(''); void loadFactor(); }
  };
  return (
    <>
      <PageHeader title="Login security" intro="Who can open the dashboard, your password, two-step login and signed-in devices." />
      <div className="space-y-5">
        <Card title="Admin team" sub="Only these emails can open the dashboard. A new person opens /admin, picks “First time? Set up account” and uses this email.">
          {!team ? <Loading /> : (
            <ul className="mb-4 divide-y divide-line rounded-btn border border-line">
              {team.map((e) => (
                <li key={e} className="flex items-center justify-between gap-3 px-3 py-2 text-[0.9em]">
                  <span className="min-w-0 truncate font-semibold">{e}{e === me && <span className="ml-2 text-muted">(you)</span>}</span>
                  {e !== me && <Btn variant="ghost" className="text-danger" onClick={() => void act(async () => db.from('admin_users').delete().eq('email', e), `${e} removed.`).then(() => loadTeam())}>Remove</Btn>}
                </li>
              ))}
            </ul>
          )}
          <div className="flex max-w-lg flex-wrap items-end gap-2">
            <TextInput className="min-w-[220px] flex-1" label="Add an admin by email" type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="staff@example.com" />
            <Btn busy={busy} onClick={() => void addAdmin()}>Add</Btn>
          </div>
        </Card>
        <Card title="Two-step login" sub="A 6-digit code from an app on your phone (Google Authenticator, Microsoft Authenticator or 1Password), after your password.">
          {factor ? (
            <div className="flex flex-wrap items-center gap-3"><Pill tone="ok">On</Pill>
              <Btn variant="outline" onClick={() => void act(async () => db.auth.mfa.unenroll({ factorId: factor.id }), 'Two-step login is off.').then(() => loadFactor())}>Turn off</Btn></div>
          ) : enroll ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[180px_1fr]">
              <img src={enroll.qr} alt="QR code for your authenticator app" className="h-[180px] w-[180px] rounded-btn bg-white p-2" />
              <div className="max-w-sm">
                <p className="text-[0.9em]">Scan this with your authenticator app, or type the key <code className="break-all font-mono">{enroll.secret}</code>. Then enter the 6-digit code it shows.</p>
                <TextInput className="mt-3" label="Code" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
                <Btn className="mt-3" busy={busy} disabled={code.length !== 6} onClick={() => void finishEnroll()}>Turn on</Btn>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3"><Pill>Off</Pill><Btn onClick={() => void startEnroll()}>Set up two-step login</Btn></div>
          )}
        </Card>
        <Card title="Password">
          <div className="grid max-w-md grid-cols-1 gap-4">
            <TextInput label="New password" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} help="At least 10 characters. A short sentence works well." />
          </div>
          <Btn className="mt-4" busy={busy} disabled={pw.length < 10} onClick={() => void act(async () => db.auth.updateUser({ password: pw }), 'Password changed.').then((ok) => ok && setPw(''))}>Change password</Btn>
        </Card>
        <Card title="Signed-in devices" sub="Lost a phone, or signed in on a shared computer? Sign those devices out.">
          <div className="flex flex-wrap gap-2">
            <Btn variant="outline" onClick={() => void act(async () => db.auth.signOut({ scope: 'others' }), 'Other devices are signed out.')}>Log out of other devices</Btn>
            <Btn variant="danger" onClick={() => void db.auth.signOut({ scope: 'global' }).then(() => window.location.assign('/admin'))}>Log out of all devices</Btn>
          </div>
        </Card>
        <Card title="Recent sign-ins" bodyClass="p-0">
          {!signIns ? <div className="p-5"><Loading /></div> : !signIns.length ? <p className="p-5 text-muted">No sign-ins yet.</p> : (
            <div className="overflow-x-auto">
              <table className="a-table">
                <thead><tr><th>When</th><th>Device</th><th>Account</th></tr></thead>
                <tbody>{signIns.map((x) => <tr key={x.at}><td>{when(x.at)}</td><td>{x.device}</td><td>{x.place}</td></tr>)}</tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </>
  );
};

export const SecurityPage = () => {
  const { data } = useAdminQuery(() => adminApi.security.signIns());
  if (adminApi.source === 'remote') return <LiveSecurity />;
  return (
    <>
      <PageHeader title="Login security" intro="Who can open the dashboard and from where." />
      <div className="mb-5 flex gap-3 rounded-card border border-amber-500/40 bg-amber-400/10 p-4 text-[0.92em]">
        <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600" />
        <div>
          <p className="font-bold">The admin is behind a preview code only. That is not real security.</p>
          <p className="mt-1">The shop has no server yet, so anyone who knows the code can open this preview, and nothing here is real data. Real sign-in needs the backend: staff accounts with email and password, two-step login, an admin role and database rules so shoppers can never read orders. The controls below show how it will work.</p>
        </div>
      </div>
      <div className="space-y-5">
        <Card title="Two-step login" sub="A 6-digit code from an app on your phone, after your password.">
          <p className="flex items-center gap-2"><Pill>Off</Pill> Turns on with real accounts. Admins will have to keep it on.</p>
        </Card>
        <Card title="Password">
          <div className="grid grid-cols-1 max-w-md gap-4">
            <TextInput label="Current password" type="password" disabled />
            <TextInput label="New password" type="password" disabled help="At least 12 characters. A short sentence works well." />
          </div>
          <Btn className="mt-4" disabled>Change password</Btn>
        </Card>
        <Card title="Signed-in devices" sub="Lost a phone, or signed in on a shared computer? Sign those devices out.">
          <div className="flex flex-wrap gap-2"><Btn variant="outline" disabled>Log out of other devices</Btn><Btn variant="danger" disabled>Log out of all devices</Btn></div>
        </Card>
        <Card title="Recent sign-ins" sub="Sample of what the log will show." bodyClass="p-0">
          {!data ? <div className="p-5"><Loading /></div> : (
            <div className="overflow-x-auto">
              <table className="a-table">
                <thead><tr><th>When</th><th>Device</th><th>Where</th><th>Result</th></tr></thead>
                <tbody>{data.map((s) => <tr key={s.at}><td>{when(s.at)}</td><td>{s.device}</td><td>{s.place}</td><td><Pill tone={s.ok ? 'ok' : 'bad'}>{s.ok ? 'Signed in' : 'Wrong password'}</Pill></td></tr>)}</tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </>
  );
};

const EVENT_LABEL: Record<keyof NotificationSettings['events'], [string, string]> = {
  newOrder: ['New order request', 'Someone sent an order from the shop.'],
  printReady: ['Print job waiting', 'A confirmed order has a name or number to print.'],
  lowStock: ['Low stock', 'A size drops to 3 or fewer.'],
  newMessage: ['New customer message', 'From the contact form or Messenger.'],
  riskFlag: ['Risky order', 'A new order is flagged in Risk review.'],
  returnRequest: ['Return or exchange request', 'A customer asked to swap or return.'],
};

export const NotificationsPage = () => {
  const { data } = useAdminQuery(() => adminApi.notifications.get());
  const [n, setN] = useState<NotificationSettings>();
  const [numbers, setNumbers] = useState('');
  const { run, busy } = useMutate();
  const toast = useUi((s) => s.toast);
  useEffect(() => { if (data) { setN(data); setNumbers(data.teamNumbers.join(', ')); } }, [data]);
  if (!n) return <Loading rows={5} />;
  const save = () => run(() => adminApi.notifications.save({ ...n, teamNumbers: numbers.split(/[,\n]/).map((x) => x.trim()).filter(Boolean) })).then(() => toast({ text: 'Notifications saved.' }));
  return (
    <>
      <PageHeader title="Notifications" intro="Alerts to the shop team. WhatsApp alerts need WhatsApp Business connected; email needs the backend." />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Who gets alerts">
          <div className="space-y-4">
            <TextInput label="Team WhatsApp numbers" placeholder="01XXXXXXXXX, 01XXXXXXXXX" value={numbers} onChange={(e) => setNumbers(e.target.value)} help="Separate numbers with commas." />
            <TextInput label="Email (optional)" type="email" value={n.email} onChange={(e) => setN({ ...n, email: e.target.value })} />
          </div>
        </Card>
        <Card title="Alert me when">
          <div className="space-y-3">
            {(Object.keys(EVENT_LABEL) as (keyof NotificationSettings['events'])[]).map((k) => (
              <Check key={k} label={EVENT_LABEL[k][0]} help={EVENT_LABEL[k][1]} checked={n.events[k]} onChange={(v) => setN({ ...n, events: { ...n.events, [k]: v } })} />
            ))}
          </div>
        </Card>
      </div>
      <Btn className="mt-5" busy={busy} onClick={() => void save()}>Save notifications</Btn>
    </>
  );
};
