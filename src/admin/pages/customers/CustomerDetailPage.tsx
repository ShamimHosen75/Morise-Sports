import { Link, useParams } from 'react-router-dom';
import { MessageCircle, Phone } from 'lucide-react';
import { taka } from '../../../lib/format';
import { adminApi } from '../../services';
import { useAdminQuery } from '../../hooks/useAdminQuery';
import { day, STATUS_LABEL, STATUS_TONE, when } from '../../lib';
import { Card, Empty, Facts, Kpi, Loading, PageHeader, Pill } from '../../components/ui';

export const CustomerDetailPage = () => {
  const { phone = '' } = useParams();
  const { data, loading } = useAdminQuery(() => adminApi.customers.get(phone), [phone]);
  if (loading) return <Loading rows={6} />;
  if (!data) return <Empty><p className="font-bold text-fg">Customer not found.</p><Link to="/admin/customers" className="text-link underline">All customers</Link></Empty>;
  const { customer: c, orders } = data;
  const printed = orders.flatMap((o) => o.lines).filter((l) => l.customization);
  return (
    <>
      <PageHeader title={c.name} back={{ to: '/admin/customers', label: 'All customers' }} intro={`${c.phone} · ${c.district}, ${c.division} · customer since ${day(c.firstOrderAt)}`}
        actions={<>
          <a href={`tel:${c.phone}`} className="a-btn a-btn-outline"><Phone className="h-4 w-4" /> Call</a>
          <a href={`https://wa.me/88${c.phone}`} target="_blank" rel="noopener noreferrer" className="a-btn a-btn-outline"><MessageCircle className="h-4 w-4 text-wa" /> WhatsApp</a>
        </>} />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Orders" value={c.orders} />
        <Kpi label="Delivered" value={c.delivered} tone="ok" />
        <Kpi label="Cancelled or returned" value={c.cancelled} tone={c.cancelled ? 'bad' : undefined} />
        <Kpi label="Spent" value={taka(c.spent)} />
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card title="Orders" bodyClass="p-0">
          <ul>
            {orders.map((o) => (
              <li key={o.id}>
                <Link to={`/admin/orders/${o.id}`} className="flex items-center gap-3 border-b border-line px-5 py-3 last:border-0 hover:bg-fg/[0.03]">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{o.number} <span className="font-normal text-muted">· {when(o.createdAt)}</span></p>
                    <p className="truncate text-[0.84em] text-muted">{o.lines.map((l) => `${l.name} (${l.size})`).join(', ')}</p>
                  </div>
                  <b className="tabular-nums">{taka(o.total)}</b>
                  <Pill tone={STATUS_TONE[o.status]}>{STATUS_LABEL[o.status]}</Pill>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <div className="space-y-5">
          <Card title="Details">
            <Facts items={[['Phone', c.phone], ['District', c.district], ['Division', c.division], ['Favourite team', c.favouriteTeam ?? '—'], ['Last order', day(c.lastOrderAt)]]} />
          </Card>
          <Card title="Names printed">
            {!printed.length ? <p className="text-[0.9em] text-muted">No printed jerseys yet.</p> : (
              <ul className="flex flex-wrap gap-2">
                {printed.map((l, i) => <li key={i} className="rounded-btn bg-navy px-2.5 py-1 font-display text-[1.1em] font-extrabold uppercase text-white">{l.customization!.name} <span className="text-lime">{l.customization!.number}</span></li>)}
              </ul>
            )}
            <p className="a-help mt-2">Handy for repeat orders: the same name and number on a new season's kit.</p>
          </Card>
        </div>
      </div>
    </>
  );
};
