import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, MessageCircle, Phone, Printer, Truck } from 'lucide-react';
import { taka } from '../../../lib/format';
import { whatsappUrl } from '../../../lib/whatsapp';
import { useUi } from '../../../stores/ui';
import { adminApi, type AdminOrder, type OrderStatus, type PrintStage, type WhatsAppTemplates } from '../../services';
import { nextStatuses, riskFor } from '../../services/stats';
import { useAdminQuery, useMutate } from '../../hooks/useAdminQuery';
import { fillTemplate, PAYMENT_LABEL, PRINT_LABEL, STATUS_LABEL, STATUS_TONE, when } from '../../lib';
import { Btn, Card, Empty, Facts, Loading, PageHeader, Pill } from '../../components/ui';

const RISK_TEXT = {
  'past-cancels': 'This phone number has cancelled or returned before.',
  'invalid-phone': 'The phone number is not a valid Bangladeshi mobile number.',
  'high-cod': 'Large Cash on Delivery amount (৳5,000 or more).',
  'short-address': 'The address is very short. Ask for a full address.',
  duplicate: 'Another order from this phone within an hour.',
} as const;

const ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  confirmed: 'Confirm order', printing: 'Start printing', packed: 'Mark packed', shipped: 'Mark shipped', delivered: 'Mark delivered', cancelled: 'Cancel order', returned: 'Mark returned',
};

const toWaNumber = (phone: string) => '88' + phone.replace(/\D/g, '').replace(/^88/, '');

const templateVars = (o: AdminOrder) => ({
  name: o.customer.name.split(' ')[0],
  order: o.number,
  total: taka(o.total),
  cod: o.payment === 'cod' ? taka(o.total) : '৳0',
  estimate: o.zone === 'inside-dhaka' ? '1–2 days' : '2–4 days',
  tracking: o.courier?.trackingCode ?? '(not booked yet)',
  print: o.lines.filter((l) => l.customization).map((l) => `${l.customization!.name || '—'} #${l.customization!.number || '—'} (${l.customization!.font}, ${l.customization!.color})`).join('; ') || 'no printing',
});

const PrintSlip = ({ o }: { o: AdminOrder }) => (
  <div className="hidden print:block">
    <h1 className="text-3xl">{o.number}</h1>
    <p>{o.customer.name} · {o.customer.phone} · {o.customer.district}</p>
    {o.lines.filter((l) => l.customization).map((l, i) => (
      <div key={i} style={{ border: '2px solid #000', padding: 12, marginTop: 12 }}>
        <p><b>{l.name}</b> · Size {l.size}{l.sleeve ? ` · ${l.sleeve} sleeve` : ''}</p>
        <p style={{ fontSize: 40, fontWeight: 800 }}>{l.customization!.name} {l.customization!.number}</p>
        <p>Font: {l.customization!.font} · Colour: {l.customization!.color}{l.customization!.badge ? ` · Badge: ${l.customization!.badge}` : ''}</p>
      </div>
    ))}
  </div>
);

export const OrderDetailPage = () => {
  const { id = '' } = useParams();
  const { data: o, loading } = useAdminQuery(() => adminApi.orders.get(id), [id]);
  const { data: all } = useAdminQuery(() => adminApi.orders.list());
  const { data: templates } = useAdminQuery(() => adminApi.templates.get());
  const { run, busy } = useMutate();
  const toast = useUi((s) => s.toast);
  const [note, setNote] = useState('');

  if (loading) return <Loading rows={6} />;
  if (!o) return <Empty><p className="font-bold text-fg">Order not found.</p><Link to="/admin/orders" className="text-link underline">Back to orders</Link></Empty>;

  const flag = all ? riskFor(o, all) : null;
  const vars = templateVars(o);
  const send = (key: keyof WhatsAppTemplates) => {
    if (!templates) return;
    const url = whatsappUrl(fillTemplate(templates[key], vars), toWaNumber(o.customer.phone));
    if (url) window.open(url, '_blank', 'noopener');
  };
  const setStatus = async (s: OrderStatus) => { await run(() => adminApi.orders.setStatus(o.id, s)); toast({ text: `${o.number}: ${STATUS_LABEL[s]}` }); };
  const book = async () => { const b = await run(() => adminApi.orders.bookCourier(o.id)); if (b) toast({ text: `Steadfast ${b.test ? 'test ' : ''}booking ${b.consignmentId}` }); };
  const hasPrint = o.lines.some((l) => l.customization);

  return (
    <>
      <PrintSlip o={o} />
      <div className="print:hidden">
        <PageHeader title={o.number} back={{ to: '/admin/orders', label: 'Orders' }}
          intro={<>Placed {when(o.createdAt)} · {PAYMENT_LABEL[o.payment]}{o.trxId && <> · TrxID <b className="font-mono">{o.trxId}</b> (check it in the {o.payment === 'nagad' ? 'Nagad' : 'bKash'} app)</>}{o.paid && <> · <b>paid {taka(o.paid.amount)}</b></>}{o.couponCode && <> · coupon <b>{o.couponCode}</b></>}{o.campaign && <> · campaign <b>{o.campaign}</b></>}</>}
          status={<Pill tone={STATUS_TONE[o.status]}>{STATUS_LABEL[o.status]}</Pill>}
          actions={<>
            {nextStatuses(o).map((s) => (
              <Btn key={s} variant={s === 'cancelled' || s === 'returned' ? 'outline' : 'primary'} busy={busy} onClick={() => void setStatus(s)}>{ACTION_LABEL[s]}</Btn>
            ))}
          </>} />

        {flag && (
          <div className="mb-5 flex gap-3 rounded-card border border-danger/30 bg-danger/5 p-4 text-[0.9em]">
            <AlertTriangle className="h-5 w-5 shrink-0 text-danger" />
            <div>
              <p className="font-bold">Check before confirming (risk score {flag.score})</p>
              <ul className="mt-1 list-disc pl-5">{flag.reasons.map((r) => <li key={r}>{RISK_TEXT[r]}</li>)}</ul>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-5">
            <Card title="Items" action={hasPrint && <Btn variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print job slip</Btn>} bodyClass="p-0">
              <ul>
                {o.lines.map((l, i) => (
                  <li key={i} className="flex flex-wrap gap-4 border-b border-line px-5 py-4 last:border-0">
                    <div className="min-w-0 flex-1">
                      <Link to={`/admin/products/${l.productId}`} className="font-bold hover:underline">{l.name}</Link>
                      <p className="text-[0.85em] text-muted">Size {l.size}{l.sleeve ? ` · ${l.sleeve === 'full' ? 'Full' : 'Half'} sleeve` : ''} · Qty {l.qty} · {taka(l.unitPrice)} each</p>
                      {l.customization && (
                        <div className="mt-2 flex flex-wrap items-center gap-3 rounded-btn border border-line bg-surface p-3">
                          <span className="rounded-btn bg-navy px-3 py-1.5 font-display text-[1.4em] font-extrabold uppercase leading-none text-white">
                            {l.customization.name || '—'} <span className="text-lime">{l.customization.number}</span>
                          </span>
                          <span className="text-[0.85em] text-muted">{l.customization.font} · {l.customization.color}{l.customization.badge ? ` · ${l.customization.badge} badge` : ''} · +{taka(l.customizationFee)}</span>
                          <label className="ml-auto flex items-center gap-2 text-[0.85em] font-semibold">
                            Print
                            <select className="a-input min-h-[34px] w-auto" value={l.printStage ?? 'todo'} disabled={o.status === 'cancelled'}
                              onChange={(e) => void run(() => adminApi.orders.setPrintStage(o.id, i, e.target.value as PrintStage))}>
                              {(Object.keys(PRINT_LABEL) as PrintStage[]).map((s) => <option key={s} value={s}>{PRINT_LABEL[s]}</option>)}
                            </select>
                          </label>
                        </div>
                      )}
                    </div>
                    <p className="font-bold tabular-nums">{taka((l.unitPrice + l.customizationFee) * l.qty)}</p>
                  </li>
                ))}
              </ul>
              <div className="space-y-1 border-t border-line px-5 py-4 text-[0.92em]">
                <p className="flex justify-between"><span className="text-muted">Subtotal</span><span className="tabular-nums">{taka(o.subtotal)}</span></p>
                <p className="flex justify-between"><span className="text-muted">Delivery ({o.zone === 'inside-dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'})</span><span className="tabular-nums">{taka(o.deliveryFee)}</span></p>
                {o.discount > 0 && <p className="flex justify-between"><span className="text-muted">Coupon {o.couponCode}</span><span className="tabular-nums">−{taka(o.discount)}</span></p>}
                <p className="flex justify-between pt-1 text-[1.1em] font-extrabold"><span>Total</span><span className="tabular-nums">{taka(o.total)}</span></p>
              </div>
            </Card>

            <Card title="WhatsApp replies" sub="Opens WhatsApp with the message filled in. Edit the wording on the WhatsApp settings page.">
              <div className="flex flex-wrap gap-2">
                {([['confirmed', 'Confirm order'], ['printProof', 'Send print proof'], ['shipped', 'Shipped + tracking'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled']] as const).map(([k, label]) => (
                  (k !== 'printProof' || hasPrint) && <Btn key={k} variant="outline" onClick={() => send(k)}><MessageCircle className="h-4 w-4 text-wa" /> {label}</Btn>
                ))}
              </div>
            </Card>

            <Card title="Timeline">
              <ol className="space-y-3 border-l-2 border-line pl-4">
                {[...o.history].reverse().map((h, i) => (
                  <li key={i} className="relative">
                    <span className="absolute -left-[23px] top-1 h-3 w-3 rounded-full border-2 border-surface-2" style={{ background: i === 0 ? 'var(--c1)' : 'rgb(var(--line))' }} />
                    <p className="font-semibold">{STATUS_LABEL[h.status]}</p>
                    <p className="text-[0.82em] text-muted">{when(h.at)}{h.note ? ` · ${h.note}` : ''}</p>
                  </li>
                ))}
              </ol>
            </Card>
          </div>

          <div className="space-y-5">
            <Card title="Customer" action={<Link to={`/admin/customers/${encodeURIComponent(o.customer.phone)}`} className="font-bold text-link hover:underline">Profile</Link>}>
              <Facts items={[
                ['Name', o.customer.name],
                ['Phone', o.customer.phone],
                ['Address', `${o.customer.address}${o.customer.area ? `, ${o.customer.area}` : ''}`],
                ['District', `${o.customer.district}, ${o.customer.division}`],
                ...(o.landmark ? [['Landmark', o.landmark] as [string, string]] : []),
                ...(o.email ? [['Email', o.email] as [string, string]] : []),
              ]} />
              <div className="mt-4 flex gap-2">
                <a href={`tel:${o.customer.phone}`} className="a-btn a-btn-outline flex-1"><Phone className="h-4 w-4" /> Call</a>
                <a href={`https://wa.me/${toWaNumber(o.customer.phone)}`} target="_blank" rel="noopener noreferrer" className="a-btn a-btn-outline flex-1"><MessageCircle className="h-4 w-4 text-wa" /> WhatsApp</a>
              </div>
            </Card>

            <Card title="Courier" sub="Steadfast">
              {o.courier ? (
                <>
                  <Facts items={[
                    ['Consignment', <span className="font-mono">{o.courier.consignmentId}</span>],
                    ['Tracking', <span className="font-mono">{o.courier.trackingCode}</span>],
                    ['Cash to collect', taka(o.courier.codAmount)],
                    ['Booked', when(o.courier.bookedAt)],
                  ]} />
                  {o.courier.test && <p className="mt-3"><Pill tone="warn">Test booking: nothing was sent to Steadfast</Pill></p>}
                </>
              ) : ['confirmed', 'printing', 'packed'].includes(o.status) ? (
                <>
                  <p className="text-[0.9em] text-muted">Book a parcel with {o.payment === 'cod' ? <b className="text-fg">{taka(o.total)} cash to collect</b> : 'nothing to collect'}.</p>
                  <Btn className="mt-3 w-full" busy={busy} onClick={() => void book()}><Truck className="h-4 w-4" /> Book courier</Btn>
                </>
              ) : <p className="text-[0.9em] text-muted">Confirm the order before booking a parcel.</p>}
            </Card>

            <Card title="Staff notes">
              {o.notes && <p className="mb-3 whitespace-pre-line text-[0.9em]">{o.notes}</p>}
              <label htmlFor="order-note" className="sr-only">Add a note</label>
              <textarea id="order-note" rows={3} className="a-input" placeholder="e.g. Customer wants delivery after 5 pm" value={note} onChange={(e) => setNote(e.target.value)} />
              <Btn className="mt-2" variant="outline" disabled={!note.trim()} onClick={() => void run(() => adminApi.orders.addNote(o.id, note.trim())).then(() => setNote(''))}>Add note</Btn>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
};
