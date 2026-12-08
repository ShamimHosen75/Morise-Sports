import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CUSTOMIZATION_PROCESSING, DELIVERY_ZONES, RETURNS, STORE, WHATSAPP_IS_DEMO } from '../config/business';
import { CUSTOMIZATION } from '../config/customization';
import { Placeholder } from '../components/ui/Placeholder';
import { WhatsAppIcon } from '../components/ui/icons';
import { whatsappUrl } from '../lib/whatsapp';
import { useDocumentTitle } from '../lib/hooks';
import { taka, cn } from '../lib/format';
import { SHOP } from '../lib/shopData';
import { supabase } from '../lib/supabase';
import { isValidBdPhone, normalizeBdPhone } from '../data/bangladesh';

/** Owner-written text from the admin: blank lines start new paragraphs. */
const Paras = ({ text }: { text: string }) => <>{text.split(/\n\s*\n/).map((t, i) => <p key={i} className="whitespace-pre-line">{t.trim()}</p>)}</>;
const policy = (k: 'privacy' | 'returns' | 'delivery' | 'terms') => SHOP.site?.policies[k];

/* ---------- Forms that send to the admin ---------- */
const ContactForm = () => {
  const [f, setF] = useState({ name: '', phone: '', topic: 'other', text: '' });
  const [state, setState] = useState<'idle' | 'busy' | 'sent' | 'error'>('idle');
  const [err, setErr] = useState('');
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.name.trim().length < 2) return setErr('Please enter your name.');
    if (f.phone && !isValidBdPhone(f.phone)) return setErr('Enter a Bangladeshi mobile number, e.g. 01712345678.');
    if (f.text.trim().length < 5) return setErr('Please write your message.');
    setErr(''); setState('busy');
    const { error } = await supabase!.rpc('send_message', { p: { ...f, phone: f.phone ? normalizeBdPhone(f.phone) : '' } });
    setState(error ? 'error' : 'sent');
  };
  if (state === 'sent') return <p role="status" className="not-prose mt-6 rounded-opt border border-success/40 bg-success/5 p-4 text-sm font-semibold">Thanks, {f.name.split(' ')[0]}! We got your message and will reply soon.</p>;
  return (
    <form onSubmit={(e) => void send(e)} noValidate className="not-prose mt-8 space-y-3 rounded-card border border-line p-5">
      <h2 className="text-2xl">Send us a message</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-bold">Name<input className="field mt-1" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></label>
        <label className="block text-sm font-bold">Mobile (optional)<input className="field mt-1" type="tel" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} autoComplete="tel" placeholder="01XXXXXXXXX" /></label>
      </div>
      <label className="block text-sm font-bold">About
        <select className="field mt-1" value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })}>
          <option value="size">Sizes</option><option value="print">Name &amp; number printing</option><option value="stock">Stock</option>
          <option value="order">An order</option><option value="delivery">Delivery</option><option value="other">Something else</option>
        </select>
      </label>
      <label className="block text-sm font-bold">Message<textarea className="field mt-1 py-3" rows={4} value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} /></label>
      {(err || state === 'error') && <p role="alert" className="text-sm font-semibold text-danger">{err || 'Couldn’t send. Please try again or message us on WhatsApp.'}</p>}
      <button className="btn-primary" disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : 'Send message'}</button>
    </form>
  );
};

const ReturnForm = () => {
  const [f, setF] = useState({ orderNumber: '', phone: '', type: 'exchange', reason: 'too-small', newSize: '' });
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
  const [err, setErr] = useState('');
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^ms-?\d+$/i.test(f.orderNumber.trim())) return setErr('Enter your order number, e.g. MS-1042.');
    if (!isValidBdPhone(f.phone)) return setErr('Enter the mobile number used for the order.');
    setErr(''); setState('busy');
    const num = f.orderNumber.trim().toUpperCase().replace(/^MS-?/, 'MS-');
    const { error } = await supabase!.rpc('request_return', { p: { ...f, orderNumber: num, phone: normalizeBdPhone(f.phone) } });
    if (error) {
      setState('idle');
      setErr(error.message.includes('not found') ? 'We couldn’t find that order with this mobile number.' : error.message.includes('already') ? 'There is already an open request for this order.' : 'Couldn’t send. Please try again or message us on WhatsApp.');
      return;
    }
    setState('sent');
  };
  if (state === 'sent') return <p role="status" className="not-prose mt-6 rounded-opt border border-success/40 bg-success/5 p-4 text-sm font-semibold">Request sent. We’ll contact you on WhatsApp with the next steps.</p>;
  return (
    <form onSubmit={(e) => void send(e)} noValidate className="not-prose mt-6 space-y-3 rounded-card border border-line p-5">
      <h2 className="text-2xl">Request an exchange or return</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-bold">Order number<input className="field mt-1 uppercase" value={f.orderNumber} onChange={(e) => setF({ ...f, orderNumber: e.target.value })} placeholder="MS-1042" /></label>
        <label className="block text-sm font-bold">Mobile used for the order<input className="field mt-1" type="tel" inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="01XXXXXXXXX" /></label>
        <label className="block text-sm font-bold">I want
          <select className="field mt-1" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option value="exchange">An exchange</option><option value="refund">A refund</option></select>
        </label>
        <label className="block text-sm font-bold">Reason
          <select className="field mt-1" value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })}>
            <option value="too-small">Too small</option><option value="too-large">Too large</option><option value="wrong-item">Wrong item</option>
            <option value="print-fault">Print fault</option><option value="defect">Fabric or stitching fault</option><option value="changed-mind">Changed my mind</option>
          </select>
        </label>
        {f.type === 'exchange' && <label className="block text-sm font-bold">New size (optional)<input className="field mt-1" value={f.newSize} onChange={(e) => setF({ ...f, newSize: e.target.value })} placeholder="L" /></label>}
      </div>
      {err && <p role="alert" className="text-sm font-semibold text-danger">{err}</p>}
      <button className="btn-primary" disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : 'Send request'}</button>
    </form>
  );
};

const Page = ({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) => {
  useDocumentTitle(title);
  return (
    <div>
      <div className="border-b border-line bg-surface">
        <div className="container-page max-w-4xl py-10 md:py-14">
          <p className="eyebrow text-link">{eyebrow}</p>
          <h1 className="mt-1 text-[40px] md:text-[60px]">{title}</h1>
        </div>
      </div>
      <div className="prose-page container-page max-w-4xl py-8 md:py-12">{children}</div>
    </div>
  );
};

const Owner = () => <Placeholder label="Owner to confirm" />;

/* ---------- Size guide ---------- */
const ADULT = [
  ['S', 96, 70], ['M', 102, 72], ['L', 108, 74], ['XL', 114, 76], ['XXL', 120, 78],
];
const KIDS = [
  ['4–5Y', 64, 46], ['6–7Y', 70, 50], ['8–9Y', 76, 54], ['10–11Y', 82, 58], ['12–13Y', 88, 62],
];

export const SizeTable = ({ kids = false }: { kids?: boolean }) => {
  const [unit, setUnit] = useState<'cm' | 'in'>('cm');
  const rows = kids ? KIDS : ADULT;
  const v = (n: number) => (unit === 'cm' ? n : Math.round((n / 2.54) * 10) / 10);
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-sm text-muted">Body chest and jersey length.<Owner /></p>
        <div className="inline-flex rounded-full border border-line p-0.5" role="group" aria-label="Units">
          {(['cm', 'in'] as const).map((u) => (
            <button key={u} onClick={() => setUnit(u)} aria-pressed={unit === u} className={cn('min-h-[36px] rounded-full px-3 text-sm font-bold', unit === u && 'bg-navy text-white dark:bg-lime dark:text-navy')}>{u}</button>
          ))}
        </div>
      </div>
      <table className="w-full text-left text-sm">
        <thead><tr className="border-b border-line"><th className="py-2">Size</th><th>Chest ({unit})</th><th>Length ({unit})</th></tr></thead>
        <tbody>
          {rows.map(([s, c, l]) => (
            <tr key={s as string} className="border-b border-line/60"><td className="py-2.5 font-bold">{s}</td><td>{v(c as number)}</td><td>{v(l as number)}</td></tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-[13px] text-muted">Measure around the fullest part of your chest. Player Edition is a slim cut: if you’re between sizes, choose the larger one.</p>
    </div>
  );
};

export const SizeGuidePage = () => (
  <Page eyebrow="Help" title="Size guide">
    <h2>Adults</h2>
    <SizeTable />
    <h2>Kids</h2>
    <SizeTable kids />
  </Page>
);

export const QualityGuidePage = () => (
  <Page eyebrow="Help" title="Player vs Fan edition">
    <p>Most club and national jerseys come in two versions. Here is the general difference. Each product page shows the edition you’re buying.</p>
    <div className="not-prose mt-6 overflow-x-auto">
      <table className="w-full min-w-[520px] text-left text-sm">
        <thead><tr className="border-b border-line"><th className="py-2"></th><th>Player Edition</th><th>Fan Edition</th></tr></thead>
        <tbody>
          {[
            ['Fit', 'Slim, athletic', 'Relaxed, regular'],
            ['Fabric', 'Lightweight, breathable match fabric', 'Soft, durable everyday fabric'],
            ['Details', 'Usually heat-applied', 'Usually stitched or printed'],
            ['Best for', 'Playing, training', 'Everyday wear, watching the match'],
            ['Sizing', 'Size up if between sizes', 'True to size'],
          ].map(([k, a, b]) => <tr key={k} className="border-b border-line/60"><th className="py-2.5 pr-3">{k}</th><td className="pr-3">{a}</td><td>{b}</td></tr>)}
        </tbody>
      </table>
    </div>
    <p className="mt-4 text-sm text-muted">General guidance only. Exact fabric and finish depend on each jersey’s supplier.<Owner /></p>
    <p><Link to="/c/player-edition">Shop Player Edition</Link> · <Link to="/c/fan-edition">Shop Fan Edition</Link></p>
  </Page>
);

/* ---------- Policies ---------- */
export const DeliveryPage = () => (
  <Page eyebrow="Help" title="Delivery">
    <p>We deliver across Bangladesh with Cash on Delivery.</p>
    <h2>Fees and times</h2>
    <ul>
      {DELIVERY_ZONES.map((z) => <li key={z.id}><strong>{z.label}:</strong> {taka(z.fee)}, usually {z.estimate}<Placeholder show={z.placeholder} /></li>)}
      <li><strong>Printed jerseys:</strong> allow {CUSTOMIZATION_PROCESSING.value} for printing<Placeholder show={CUSTOMIZATION_PROCESSING.placeholder} /></li>
    </ul>
    {policy('delivery') ? <><h2>Details</h2><Paras text={policy('delivery')!.body} /></> : <>
      <h2>How your order is confirmed</h2>
      <p>After checkout you send your order to us on WhatsApp. We reply to confirm stock, delivery fee and the final total. Your order is confirmed only when we reply.</p>
    </>}
  </Page>
);

export const ReturnsPage = () => (
  <Page eyebrow="Help" title="Returns & exchange">
    {policy('returns') ? <Paras text={policy('returns')!.body} /> : <p>{RETURNS.summary}<Placeholder show={RETURNS.placeholder} /></p>}
    <h2>How to request an exchange</h2>
    {supabase ? <ReturnForm /> : <p>Message us on WhatsApp with your name, phone number and a photo of the item. We’ll explain the next steps.</p>}
    <h2>Personalised jerseys</h2>
    <p>Jerseys printed with a name or number are made for you, so they can only be returned if there is a fault.</p>
  </Page>
);

const FAQS = [
  ['How do I order?', 'Add items to your bag and go to checkout. We prepare your order as a WhatsApp message. Send it, and we reply to confirm.'],
  ['Can I pay on delivery?', 'Yes. Cash on Delivery is available across Bangladesh.'],
  ['Is my order confirmed when WhatsApp opens?', 'No. Please press Send in WhatsApp. Your order is confirmed only when Morise Sports replies.'],
  ['Can I print any name and number?', `Names up to ${CUSTOMIZATION.name.maxLength} letters (A–Z, space, . ' -) and numbers ${CUSTOMIZATION.number.min}–${CUSTOMIZATION.number.max}, on jerseys marked “Name & number printing”.`],
  ['Does the 3D preview show the exact print?', CUSTOMIZATION.disclaimer],
  ['Do I need an account?', 'No. Checkout works as a guest. Your bag and wishlist are saved on your device.'],
  ['Can I turn the animations off?', 'Yes. Choose “Less motion” in the footer. Every product can still be browsed, customized and ordered.'],
];

export const FaqPage = () => (
  <Page eyebrow="Help" title="FAQ">
    <div className="not-prose divide-y divide-line rounded-card border border-line">
      {FAQS.map(([q, a]) => (
        <details key={q} className="group p-4">
          <summary className="cursor-pointer list-none font-bold">{q}</summary>
          <p className="mt-2 text-fg/85">{a}</p>
        </details>
      ))}
    </div>
  </Page>
);

export const AboutPage = () => SHOP.site ? (
  <Page eyebrow="Company" title={SHOP.site.about.title}>
    <p className="font-display text-3xl font-extrabold uppercase leading-none">{STORE.tagline} <span className="text-link">{STORE.slogan}</span></p>
    <Paras text={SHOP.site.about.body} />
  </Page>
) : (
  <Page eyebrow="Company" title="About Morise Sports">
    <p className="font-display text-3xl font-extrabold uppercase leading-none">{STORE.tagline} <span className="text-link">{STORE.slogan}</span></p>
    <p>Morise Sports brings football and cricket jerseys, custom name and number printing, sportswear and gear to fans across Bangladesh.</p>
    <p className="text-sm text-muted">Our full story, address and trade licence will appear here.<Owner /></p>
  </Page>
);

export const ContactPage = () => {
  const wa = whatsappUrl('Hello Morise Sports!');
  return (
    <Page eyebrow="Company" title="Contact">
      {SHOP.site?.contact.intro && <p>{SHOP.site.contact.intro}</p>}
      <ul>
        <li><strong>WhatsApp:</strong> {wa ? <><a href={wa} target="_blank" rel="noopener noreferrer">Chat with us</a>{WHATSAPP_IS_DEMO && <Placeholder label="Demo number" />}</> : <>number coming soon<Placeholder label="needs number" /></>}</li>
        <li><strong>Phone:</strong> {STORE.phone.value}<Placeholder show={STORE.phone.placeholder} label="Demo number" /></li>
        <li><strong>Email:</strong> {STORE.email.value}<Placeholder show={STORE.email.placeholder} /></li>
        <li><strong>Address:</strong> {STORE.address.value}<Placeholder show={STORE.address.placeholder} /></li>
        <li><strong>Hours:</strong> {STORE.hours.value}<Placeholder show={STORE.hours.placeholder} /></li>
      </ul>
      {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-wa not-prose mt-4 no-underline"><WhatsAppIcon /> Message us</a>}
      {supabase && <ContactForm />}
    </Page>
  );
};

const PolicyPage = ({ k }: { k: 'privacy' | 'terms' }) => {
  const p = policy(k)!;
  return (
    <Page eyebrow="Legal" title={p.title}>
      <Paras text={p.body} />
      <p className="text-sm text-muted">Last updated {new Date(p.updatedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.</p>
    </Page>
  );
};

export const PrivacyPage = () => policy('privacy') ? <PolicyPage k="privacy" /> : (
  <Page eyebrow="Legal" title="Privacy">
    <p>This website does not have accounts and does not store your personal details on a server.</p>
    <ul>
      <li>Your bag, wishlist and checkout form are saved only in your browser on this device.</li>
      <li>When you choose to send an order, your details go to Morise Sports through WhatsApp, under WhatsApp’s own terms.</li>
      <li>We use your details only to confirm and deliver your order.</li>
    </ul>
    <p className="text-sm text-muted">Full policy pending legal review.<Owner /></p>
  </Page>
);

export const TermsPage = () => policy('terms') ? <PolicyPage k="terms" /> : (
  <Page eyebrow="Legal" title="Terms">
    <ul>
      <li>Prices are in Bangladeshi taka (BDT). The total is confirmed by Morise Sports before delivery.</li>
      <li>An order is accepted only when Morise Sports confirms it on WhatsApp.</li>
      <li>Product illustrations and 3D previews are visualisations. Final products and prints may vary slightly.</li>
    </ul>
    <p className="text-sm text-muted">Full terms pending legal review.<Owner /></p>
  </Page>
);

export const NotFound = () => {
  useDocumentTitle('Page not found');
  return (
    <div className="stadium-bg text-white">
      <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
        <p className="font-display text-[120px] font-extrabold leading-none text-lime">404</p>
        <h1 className="mt-2 text-[40px]">Offside! This page isn’t here.</h1>
        <p className="mt-2 text-white/70">The link may be old or mistyped.</p>
        <div className="mt-6 flex gap-3">
          <Link to="/" className="btn-primary">Back to home</Link>
          <Link to="/c/shop" className="btn-outline-light">Shop all</Link>
        </div>
      </div>
    </div>
  );
};
