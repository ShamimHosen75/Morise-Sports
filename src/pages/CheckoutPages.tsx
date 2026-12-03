import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Check, ChevronDown, Copy, Lock } from 'lucide-react';
import { useCart } from '../stores/cart';
import { CartLines, EmptyBag } from '../components/layout/Chrome';
import { ProductArt } from '../components/art/ProductArt';
import { Placeholder } from '../components/ui/Placeholder';
import { WhatsAppIcon } from '../components/ui/icons';
import { cartTotals, describeCustomization, lineTotal, resolveLines } from '../lib/cart';
import { buildOrderMessage, whatsappUrl, type OrderCustomer } from '../lib/whatsapp';
import { DIVISIONS, isValidBdPhone, normalizeBdPhone } from '../data/bangladesh';
import { DELIVERY_ZONES, PAYMENT_METHODS, WHATSAPP_IS_DEMO, zoneForDistrict, type PaymentMethodId } from '../config/business';
import { useDocumentTitle } from '../lib/hooks';
import { taka, cn } from '../lib/format';
import type { CartLine } from '../types';

/* ---------------- Cart page ---------------- */
export const CartPage = () => {
  useDocumentTitle('Your bag');
  const lines = useCart((s) => s.lines);
  const t = cartTotals(lines);
  return (
    <div className="container-page py-8 md:py-12">
      <h1 className="text-[40px] md:text-[56px]">Your bag</h1>
      {!lines.length ? (
        <EmptyBag />
      ) : (
        <div className="mt-6 grid [&>*]:min-w-0 gap-8 lg:grid-cols-[1fr_380px]">
          <div><CartLines /></div>
          <aside className="card h-fit p-5 lg:sticky lg:top-24">
            <h2 className="text-2xl">Order summary</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><dt>Items ({t.items})</dt><dd>{taka(t.merchandise)}</dd></div>
              {t.customization > 0 && <div className="flex justify-between"><dt>Printing</dt><dd>{taka(t.customization)}</dd></div>}
              <div className="flex justify-between text-muted"><dt>Delivery</dt><dd>At checkout</dd></div>
              <div className="flex justify-between border-t border-line pt-3 text-lg font-extrabold"><dt>Subtotal</dt><dd>{taka(t.subtotal)}</dd></div>
            </dl>
            <Link to="/checkout" className="btn-primary mt-4 w-full">Checkout</Link>
            <Link to="/c/shop" className="mt-3 block text-center text-sm font-bold underline underline-offset-2">Continue shopping</Link>
          </aside>
        </div>
      )}
    </div>
  );
};

/* ---------------- Checkout ---------------- */
type Form = OrderCustomer & { payment: PaymentMethodId };
const EMPTY_FORM: Form = { name: '', phone: '', email: '', division: '', district: '', area: '', address: '', landmark: '', notes: '', payment: 'cod' };
const FORM_KEY = 'morise-checkout-form';
export const ORDER_KEY = 'morise-order-request';

type Errors = Partial<Record<keyof Form, string>>;

const validate = (f: Form): Errors => {
  const e: Errors = {};
  if (f.name.trim().length < 2) e.name = 'Please enter your full name.';
  if (!isValidBdPhone(f.phone)) e.phone = 'Enter a Bangladeshi mobile number, e.g. 01712345678.';
  if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = 'That email doesn’t look right.';
  if (!f.division) e.division = 'Choose your division.';
  if (!f.district) e.district = 'Choose your district.';
  if (f.area.trim().length < 2) e.area = 'Enter your area or upazila.';
  if (f.address.trim().length < 6) e.address = 'Enter your house, road and area.';
  return e;
};

const Field = ({ id, label, error, optional, children }: { id: string; label: string; error?: string; optional?: boolean; children: React.ReactNode }) => (
  <div>
    <label htmlFor={id} className="field-label">{label}{optional && <span className="font-semibold text-muted"> (optional)</span>}</label>
    {children}
    {error && <p id={`${id}-err`} className="field-error">{error}</p>}
  </div>
);

export const CheckoutPage = () => {
  useDocumentTitle('Checkout');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const cartLines = useCart((s) => s.lines);
  const buyNow = useCart((s) => s.buyNow);
  const isBuyNow = params.get('buy') === 'now' && !!buyNow;
  const lines: CartLine[] = isBuyNow ? [buyNow!] : cartLines;
  const rows = resolveLines(lines);
  const totals = cartTotals(lines);

  const [f, setF] = useState<Form>(() => {
    try { return { ...EMPTY_FORM, ...JSON.parse(sessionStorage.getItem(FORM_KEY) ?? '{}') }; } catch { return EMPTY_FORM; }
  });
  const [errors, setErrors] = useState<Errors>({});
  const [summaryOpen, setSummaryOpen] = useState(false);
  useEffect(() => { try { sessionStorage.setItem(FORM_KEY, JSON.stringify(f)); } catch { /* ignore */ } }, [f]);

  const zone = f.district ? zoneForDistrict(f.district) : null;
  const deliveryFee = zone?.fee ?? 0;
  const total = totals.subtotal + deliveryFee;
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF((x) => ({ ...x, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate(f);
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) { document.getElementById(`co-${first}`)?.focus(); return; }
    const payment = PAYMENT_METHODS.find((p) => p.id === f.payment)!;
    const message = buildOrderMessage({
      customer: { ...f, phone: normalizeBdPhone(f.phone) },
      lines: rows,
      deliveryLabel: zone!.label,
      deliveryFee,
      paymentLabel: payment.label,
    });
    try { sessionStorage.setItem(ORDER_KEY, JSON.stringify({ message, total, buyNow: isBuyNow, at: Date.now() })); } catch { /* ignore */ }
    navigate('/order/request');
  };

  if (!rows.length) return <div className="container-page py-12"><h1 className="text-[40px]">Checkout</h1><EmptyBag /></div>;

  const districts = f.division ? DIVISIONS[f.division] : [];
  const inv = (k: keyof Form) => ({ 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `co-${k}-err` : undefined });

  const summary = (
    <div>
      <ul className="divide-y divide-line">
        {rows.map(({ line, product }) => (
          <li key={line.key} className="flex gap-3 py-3">
            <div className="image-well relative h-16 w-16 shrink-0 rounded-btn p-1">
              <ProductArt product={product} size={160} />
              <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-navy px-1 text-[11px] font-bold text-white dark:bg-lime dark:text-navy">{line.qty}</span>
            </div>
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-bold leading-snug">{product.name}</p>
              <p className="text-muted">Size {line.size}{line.sleeve ? ` · ${line.sleeve === 'full' ? 'Full' : 'Half'} sleeve` : ''}</p>
              {line.customization && <p className="text-link">{describeCustomization(line.customization)}</p>}
            </div>
            <span className="text-sm font-bold">{taka(lineTotal(line))}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-3 space-y-2 border-t border-line pt-3 text-sm">
        <div className="flex justify-between"><dt>Items</dt><dd>{taka(totals.merchandise)}</dd></div>
        {totals.customization > 0 && <div className="flex justify-between"><dt>Printing</dt><dd>{taka(totals.customization)}</dd></div>}
        <div className="flex justify-between"><dt>Delivery {zone && `(${zone.label})`}</dt><dd>{zone ? <>{taka(deliveryFee)}<Placeholder show={zone.placeholder} /></> : <span className="text-muted">Choose district</span>}</dd></div>
        <div className="flex justify-between border-t border-line pt-3 text-lg font-extrabold"><dt>Estimated total</dt><dd>{taka(total)}</dd></div>
      </dl>
    </div>
  );

  return (
    <div className="container-page py-8 md:py-12">
      <h1 className="text-[40px] md:text-[56px]">Checkout</h1>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted"><Lock className="h-4 w-4" /> Guest checkout. Your details stay on this device until you send them to us on WhatsApp.</p>
      {isBuyNow && <p className="mt-3 rounded-opt bg-cyan/10 p-3 text-sm font-semibold">Buying one item now. Your bag is unchanged.</p>}

      {/* Mobile collapsible summary */}
      <div className="card mt-5 lg:hidden">
        <button className="flex w-full items-center justify-between p-4 font-bold" aria-expanded={summaryOpen} onClick={() => setSummaryOpen((v) => !v)}>
          <span>{summaryOpen ? 'Hide' : 'Show'} order summary</span>
          <span className="flex items-center gap-2">{taka(total)} <ChevronDown className={cn('h-4 w-4 transition', summaryOpen && 'rotate-180')} /></span>
        </button>
        {summaryOpen && <div className="border-t border-line px-4 pb-4">{summary}</div>}
      </div>

      <div className="mt-6 grid [&>*]:min-w-0 gap-8 lg:grid-cols-[1fr_400px]">
        <form onSubmit={submit} noValidate className="space-y-8">
          <section className="space-y-4" aria-labelledby="s1">
            <h2 id="s1" className="text-3xl">1 · Contact</h2>
            <Field id="co-name" label="Full name" error={errors.name}>
              <input id="co-name" className="field" autoComplete="name" value={f.name} onChange={(e) => set('name', e.target.value)} {...inv('name')} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="co-phone" label="Mobile number" error={errors.phone}>
                <input id="co-phone" className="field" type="tel" inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" value={f.phone} onChange={(e) => set('phone', e.target.value)} {...inv('phone')} />
              </Field>
              <Field id="co-email" label="Email" optional error={errors.email}>
                <input id="co-email" className="field" type="email" autoComplete="email" value={f.email} onChange={(e) => set('email', e.target.value)} {...inv('email')} />
              </Field>
            </div>
          </section>

          <section className="space-y-4" aria-labelledby="s2">
            <h2 id="s2" className="text-3xl">2 · Delivery</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="co-division" label="Division" error={errors.division}>
                <select id="co-division" className="field" value={f.division} onChange={(e) => { set('division', e.target.value); set('district', ''); }} {...inv('division')}>
                  <option value="">Select division</option>
                  {Object.keys(DIVISIONS).map((d) => <option key={d}>{d}</option>)}
                </select>
              </Field>
              <Field id="co-district" label="District" error={errors.district}>
                <select id="co-district" className="field" value={f.district} disabled={!f.division} onChange={(e) => set('district', e.target.value)} {...inv('district')}>
                  <option value="">{f.division ? 'Select district' : 'Choose division first'}</option>
                  {districts.map((d) => <option key={d}>{d}</option>)}
                </select>
              </Field>
            </div>
            <Field id="co-area" label="Area / upazila / thana" error={errors.area}>
              <input id="co-area" className="field" autoComplete="address-level3" value={f.area} onChange={(e) => set('area', e.target.value)} {...inv('area')} />
            </Field>
            <Field id="co-address" label="Full address (house, road)" error={errors.address}>
              <textarea id="co-address" rows={2} className="field py-3" autoComplete="street-address" value={f.address} onChange={(e) => set('address', e.target.value)} {...inv('address')} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="co-landmark" label="Landmark" optional>
                <input id="co-landmark" className="field" value={f.landmark} onChange={(e) => set('landmark', e.target.value)} />
              </Field>
              <Field id="co-notes" label="Order notes" optional>
                <input id="co-notes" className="field" value={f.notes} onChange={(e) => set('notes', e.target.value)} />
              </Field>
            </div>
            {zone ? (
              <p className="rounded-opt bg-surface p-3 text-sm"><strong>{zone.label}:</strong> delivery {taka(zone.fee)}, usually {zone.estimate}.<Placeholder show={zone.placeholder} /></p>
            ) : (
              <p className="text-sm text-muted">Delivery: {DELIVERY_ZONES.map((z) => `${z.label} ${taka(z.fee)}`).join(' · ')}</p>
            )}
          </section>

          <section className="space-y-3" aria-labelledby="s3">
            <h2 id="s3" className="text-3xl">3 · Payment</h2>
            <div className="grid gap-2" role="radiogroup" aria-labelledby="s3">
              {PAYMENT_METHODS.map((m) => (
                <label key={m.id} className="opt">
                  <input type="radio" name="payment" value={m.id} checked={f.payment === m.id} onChange={() => set('payment', m.id)} className="h-5 w-5 accent-navy dark:accent-lime" />
                  <span>
                    <span className="block font-bold">{m.label}</span>
                    <span className="block text-[13px] font-normal text-muted">{m.description}</span>
                  </span>
                </label>
              ))}
              <p className="text-[13px] text-muted">bKash and Nagad are not available yet.</p>
            </div>
          </section>

          <div className="rounded-opt border border-cyan/40 bg-cyan/5 p-4 text-sm">
            <p className="font-bold">How ordering works</p>
            <p className="mt-1 text-fg/85">Next, we prepare your order as a WhatsApp message. Send it to us and we’ll reply to confirm stock, delivery and the final total. <strong>Your order is confirmed only when Morise Sports replies.</strong></p>
          </div>
          <button type="submit" className="btn-primary w-full text-base">Review order on WhatsApp · {taka(total)}</button>
        </form>

        <aside className="card hidden h-fit p-5 lg:sticky lg:top-24 lg:block">
          <h2 className="text-2xl">Order summary</h2>
          {summary}
        </aside>
      </div>
    </div>
  );
};

/* ---------------- WhatsApp hand-off ---------------- */
export const OrderRequestPage = () => {
  useDocumentTitle('Send your order');
  const clear = useCart((s) => s.clear);
  const setBuyNow = useCart((s) => s.setBuyNow);
  const [copied, setCopied] = useState(false);
  const [cleared, setCleared] = useState(false);
  const data = useMemo(() => {
    try { return JSON.parse(sessionStorage.getItem(ORDER_KEY) ?? 'null') as { message: string; total: number; buyNow: boolean } | null; } catch { return null; }
  }, []);
  if (!data) return (
    <div className="container-page py-16 text-center">
      <h1 className="text-[40px]">No order in progress</h1>
      <p className="mt-2 text-muted">Start from your bag to prepare an order.</p>
      <Link to="/cart" className="btn-primary mt-6">Go to bag</Link>
    </div>
  );
  const wa = whatsappUrl(data.message);
  const copy = async () => {
    try { await navigator.clipboard.writeText(data.message); }
    catch {
      const ta = document.createElement('textarea'); ta.value = data.message; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };
  return (
    <div className="container-page max-w-3xl py-8 md:py-12">
      <p className="eyebrow text-link">Almost done</p>
      <h1 className="mt-1 text-[40px] md:text-[56px]">Send your order on WhatsApp</h1>
      <div className="mt-4 flex gap-3 rounded-opt border border-amber-400/50 bg-amber-50 p-4 text-sm text-amber-950 dark:bg-amber-400/10 dark:text-amber-100">
        <AlertTriangle className="h-5 w-5 shrink-0" />
        <p><strong>Your order is not confirmed yet.</strong> Opening WhatsApp doesn’t place the order. Please press Send in WhatsApp, then wait for Morise Sports to reply with confirmation.</p>
      </div>
      <ol className="mt-6 space-y-2 text-sm">
        <li><strong>1.</strong> Tap “Open WhatsApp”. Your order message is already written.</li>
        <li><strong>2.</strong> Press Send in WhatsApp.</li>
        <li><strong>3.</strong> We reply to confirm stock, delivery and the total. Pay the rider on delivery.</li>
      </ol>
      <div className="mt-6 flex flex-col gap-3 md:flex-row">
        {wa ? (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-wa flex-1 text-base"><WhatsAppIcon /> Open WhatsApp</a>
        ) : (
          <div className="flex-1">
            <button className="btn-wa w-full" disabled><WhatsAppIcon /> Open WhatsApp</button>
            <p className="mt-1 text-[13px] text-muted">The store’s WhatsApp number isn’t set up yet<Placeholder label="needs number" />. Copy your details instead.</p>
          </div>
        )}
        <button onClick={copy} className="btn-outline flex-1">{copied ? <><Check className="h-4 w-4" /> Copied</> : <><Copy className="h-4 w-4" /> Copy order details</>}</button>
      </div>
      <h2 className="mt-8 text-2xl">Your message</h2>
      <pre className="mt-2 max-h-[420px] overflow-auto whitespace-pre-wrap rounded-card border border-line bg-surface p-4 font-body text-sm leading-relaxed">{data.message}</pre>
      <div className="mt-6 rounded-card border border-line p-4 text-sm">
        <p className="font-bold">Sent it?</p>
        <p className="mt-1 text-muted">{data.buyNow ? 'Your bag was not changed.' : 'You can clear your bag on this device once you’ve sent the message.'}</p>
        {!data.buyNow && (
          <button className="btn-outline btn-sm mt-3" disabled={cleared} onClick={() => { clear(); setCleared(true); }}>{cleared ? 'Bag cleared' : 'Clear my bag'}</button>
        )}
        {data.buyNow && <button className="sr-only" onClick={() => setBuyNow(null)}>Reset</button>}
      </div>
      <p className="mt-6 text-sm text-muted">Need to change something? <Link to={data.buyNow ? "/checkout?buy=now" : "/checkout"} className="font-bold text-link underline">Back to checkout</Link></p>
      {WHATSAPP_IS_DEMO && <p className="mt-4 text-[13px] text-muted">This preview uses a dummy WhatsApp number<Placeholder label="Demo number" />. Messages won’t reach Morise Sports until the real number is set.</p>}
    </div>
  );
};
