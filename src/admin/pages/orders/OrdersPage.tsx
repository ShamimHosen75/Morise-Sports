import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download, Printer } from 'lucide-react';
import { taka } from '../../../lib/format';
import { adminApi, type AdminOrder, type OrderStatus } from '../../services';
import { useAdminQuery } from '../../hooks/useAdminQuery';
import { downloadCsv, PAYMENT_LABEL, STATUS_LABEL, STATUS_TONE, when } from '../../lib';
import { DataTable, type Column } from '../../components/DataTable';
import { Btn, Card, Check, FilterTabs, PageHeader, Pill, SearchBox } from '../../components/ui';

const TABS: (OrderStatus | 'all')[] = ['all', 'requested', 'confirmed', 'printing', 'packed', 'shipped', 'delivered', 'cancelled', 'returned'];

const columns: Column<AdminOrder>[] = [
  { key: 'no', header: 'Order', sort: (o) => o.number, cell: (o) => <Link to={`/admin/orders/${o.id}`} className="font-bold text-link hover:underline">{o.number}</Link> },
  { key: 'date', header: 'Placed', sort: (o) => o.createdAt, hide: 'md', cell: (o) => <span className="whitespace-nowrap text-muted">{when(o.createdAt)}</span> },
  { key: 'cust', header: 'Customer', sort: (o) => o.customer.name, cell: (o) => <div><p className="font-semibold">{o.customer.name}</p><p className="text-[0.82em] text-muted">{o.customer.phone}</p></div> },
  { key: 'district', header: 'District', sort: (o) => o.customer.district, hide: 'lg', cell: (o) => o.customer.district },
  {
    key: 'items', header: 'Items', hide: 'xl', cell: (o) => (
      <div className="max-w-[260px]">
        <p className="truncate">{o.lines.map((l) => `${l.name} (${l.size})`).join(', ')}</p>
        {o.lines.some((l) => l.customization) && <Pill tone="brand" className="mt-1"><Printer className="h-3 w-3" /> Print</Pill>}
      </div>
    ),
  },
  { key: 'total', header: 'Total', align: 'right', sort: (o) => o.total, cell: (o) => <b>{taka(o.total)}</b> },
  { key: 'pay', header: 'Payment', hide: 'lg', cell: (o) => <span className="text-[0.88em]">{PAYMENT_LABEL[o.payment]}</span> },
  { key: 'status', header: 'Status', sort: (o) => o.status, cell: (o) => <Pill tone={STATUS_TONE[o.status]}>{STATUS_LABEL[o.status]}</Pill> },
];

export const OrdersPage = () => {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('q') ?? '');
  const status = (params.get('status') as OrderStatus | null) ?? 'all';
  const [zone, setZone] = useState<'all' | 'inside-dhaka' | 'outside-dhaka'>('all');
  const [printOnly, setPrintOnly] = useState(false);
  const { data: all } = useAdminQuery(() => adminApi.orders.list());
  const { data: rows } = useAdminQuery(() => adminApi.orders.list({ status, search, zone, printOnly }), [status, search, zone, printOnly]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: all?.length ?? 0 };
    all?.forEach((o) => { c[o.status] = (c[o.status] ?? 0) + 1; });
    return c;
  }, [all]);

  const exportCsv = () => rows && downloadCsv('morise-orders.csv', [
    ['Order', 'Placed', 'Customer', 'Phone', 'District', 'Address', 'Items', 'Total', 'Payment', 'Status'],
    ...rows.map((o) => [o.number, o.createdAt, o.customer.name, o.customer.phone, o.customer.district, `${o.customer.address}, ${o.customer.area}`,
      o.lines.map((l) => `${l.qty}× ${l.name} ${l.size}${l.customization ? ` [${l.customization.name} ${l.customization.number}]` : ''}`).join('; '), o.total, PAYMENT_LABEL[o.payment], STATUS_LABEL[o.status]]),
  ]);

  return (
    <>
      <PageHeader title="Orders" intro="Every order request sent from the shop. Confirm on WhatsApp or by phone, print names and numbers, then book the courier."
        actions={<Btn variant="outline" onClick={exportCsv}><Download className="h-4 w-4" /> Export CSV</Btn>} />
      <div className="mb-4 space-y-3">
        <FilterTabs value={status} onChange={(v) => { const p = new URLSearchParams(params); if (v === 'all') p.delete('status'); else p.set('status', v); setParams(p, { replace: true }); }}
          options={TABS.map((t) => ({ value: t, label: t === 'all' ? 'All' : STATUS_LABEL[t], count: counts[t] ?? 0 }))} />
        <div className="flex flex-wrap items-center gap-3">
          <SearchBox className="w-full sm:w-80" value={search} onChange={setSearch} placeholder="Order no., name, phone, district or jersey" />
          <select aria-label="Delivery zone" className="a-input w-auto" value={zone} onChange={(e) => setZone(e.target.value as typeof zone)}>
            <option value="all">All zones</option>
            <option value="inside-dhaka">Inside Dhaka</option>
            <option value="outside-dhaka">Outside Dhaka</option>
          </select>
          <Check label="Only orders with printing" checked={printOnly} onChange={setPrintOnly} />
        </div>
      </div>
      <Card bodyClass="p-0">
        <DataTable rows={rows} columns={columns} rowKey={(o) => o.id} rowHref={(o) => `/admin/orders/${o.id}`} caption="Orders" empty="No orders match these filters." />
      </Card>
    </>
  );
};
