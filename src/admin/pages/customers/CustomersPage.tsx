import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download } from 'lucide-react';
import { taka } from '../../../lib/format';
import { adminApi, type Customer } from '../../services';
import { useAdminQuery } from '../../hooks/useAdminQuery';
import { day, downloadCsv } from '../../lib';
import { DataTable, type Column } from '../../components/DataTable';
import { Btn, Card, Kpi, PageHeader, Pill, SearchBox } from '../../components/ui';

const columns: Column<Customer>[] = [
  { key: 'name', header: 'Customer', sort: (c) => c.name, cell: (c) => <div><Link to={`/admin/customers/${encodeURIComponent(c.phone)}`} className="font-bold hover:underline">{c.name}</Link><p className="text-[0.82em] text-muted">{c.phone}</p></div> },
  { key: 'district', header: 'District', sort: (c) => c.district, hide: 'md', cell: (c) => c.district },
  { key: 'team', header: 'Favourite team', hide: 'lg', sort: (c) => c.favouriteTeam ?? '', cell: (c) => c.favouriteTeam ?? '—' },
  { key: 'orders', header: 'Orders', align: 'right', sort: (c) => c.orders, cell: (c) => <span>{c.orders}{c.orders > 1 && <Pill tone="ok" className="ml-1.5">Repeat</Pill>}</span> },
  { key: 'spent', header: 'Spent', align: 'right', sort: (c) => c.spent, cell: (c) => <b>{taka(c.spent)}</b> },
  { key: 'refused', header: 'Cancelled', align: 'right', hide: 'lg', sort: (c) => c.cancelled, cell: (c) => (c.cancelled ? <span className="font-bold text-danger">{c.cancelled}</span> : '0') },
  { key: 'last', header: 'Last order', sort: (c) => c.lastOrderAt, hide: 'md', cell: (c) => <span className="text-muted">{day(c.lastOrderAt)}</span> },
];

/** Customers are built from orders, keyed by phone number (there are no shopper accounts). */
export const CustomersPage = () => {
  const { data } = useAdminQuery(() => adminApi.customers.list());
  const [q, setQ] = useState('');
  const rows = useMemo(() => { const s = q.trim().toLowerCase(); return data?.filter((c) => !s || [c.name, c.phone, c.district, c.favouriteTeam ?? ''].some((x) => x.toLowerCase().includes(s))); }, [data, q]);
  const repeat = data?.filter((c) => c.orders > 1).length ?? 0;
  return (
    <>
      <PageHeader title="All customers" intro="Everyone who has ordered, grouped by phone number. Shoppers don't need an account."
        actions={<Btn variant="outline" onClick={() => data && downloadCsv('morise-customers.csv', [['Name', 'Phone', 'District', 'Orders', 'Spent', 'Favourite team'], ...data.map((c) => [c.name, c.phone, c.district, c.orders, c.spent, c.favouriteTeam ?? ''])])}><Download className="h-4 w-4" /> Export CSV</Btn>} />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Customers" value={data?.length ?? '–'} />
        <Kpi label="Ordered again" value={repeat} hint={data?.length ? `${Math.round((repeat / data.length) * 100)}% of customers` : undefined} />
        <Kpi label="Outside Dhaka" value={data?.filter((c) => c.district !== 'Dhaka').length ?? '–'} />
        <Kpi label="Refused a parcel" value={data?.filter((c) => c.cancelled > 0).length ?? '–'} tone="bad" />
      </div>
      <SearchBox className="mb-4 w-full sm:w-80" value={q} onChange={setQ} placeholder="Name, phone, district or team" />
      <Card bodyClass="p-0"><DataTable rows={rows} columns={columns} rowKey={(c) => c.phone} rowHref={(c) => `/admin/customers/${encodeURIComponent(c.phone)}`} caption="Customers" /></Card>
    </>
  );
};
