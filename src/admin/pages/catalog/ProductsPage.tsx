import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useUi } from '../../../stores/ui';
import { EDITION_LABEL, TEAMS, kitLabel } from '../../../data/catalog';
import { taka } from '../../../lib/format';
import { adminApi, type AdminProduct, type ProductStatus } from '../../services';
import { LOW_STOCK } from '../../services/stats';
import { useAdminQuery, useMutate } from '../../hooks/useAdminQuery';
import { DataTable, type Column } from '../../components/DataTable';
import { BtnLink, Card, ConfirmDialog, FilterTabs, Notice, PageHeader, Pill, SearchBox } from '../../components/ui';

export const ProductsPage = () => {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const status = (params.get('status') as ProductStatus | 'all' | null) ?? 'all';
  const [league, setLeague] = useState('all');
  const [edition, setEdition] = useState('all');
  const [printable, setPrintable] = useState('all');
  const { data } = useAdminQuery(() => adminApi.products.list());
  const { data: stock } = useAdminQuery(() => adminApi.stock.get());
  const { run, busy } = useMutate();
  const toast = useUi((s) => s.toast);
  const [toDelete, setToDelete] = useState<AdminProduct | null>(null);
  const confirmDelete = async () => {
    if (!toDelete) return;
    await run(() => adminApi.products.remove(toDelete.id));
    toast({ text: `${toDelete.name} deleted.` });
    setToDelete(null);
  };

  const leagues = useMemo(() => [...new Set(TEAMS.map((t) => t.league ?? (t.kind === 'nation' ? 'National teams' : 'Other')))].sort(), []);
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return data?.filter((p) =>
      (status === 'all' || p.status === status) &&
      (league === 'all' || (p.league ?? (TEAMS.find((t) => t.slug === p.team)?.kind === 'nation' ? 'National teams' : 'Other')) === league) &&
      (edition === 'all' || p.edition === edition) &&
      (printable === 'all' || (printable === 'yes') === p.customizable) &&
      (!s || [p.name, p.team ?? '', p.league ?? '', p.season ?? ''].some((x) => x.toLowerCase().includes(s))));
  }, [data, q, status, league, edition, printable]);

  const stockOf = (p: AdminProduct) => Object.values(stock?.[p.id] ?? {}).reduce((a, b) => a + b, 0);
  const lowOf = (p: AdminProduct) => Object.values(stock?.[p.id] ?? {}).filter((n) => n <= LOW_STOCK).length;

  const RowActions = ({ p, compact }: { p: AdminProduct; compact?: boolean }) => (
    <div className={compact ? 'mt-2 flex gap-2 md:hidden' : 'flex justify-end gap-1'}>
      <Link to={`/admin/products/${p.id}`} className="a-btn a-btn-outline min-h-[34px] px-2.5" aria-label={`Edit ${p.name}`} title="Edit"><Pencil className="h-4 w-4" /><span className={compact ? 'sr-only' : 'hidden xl:inline'}>Edit</span></Link>
      <button type="button" className="a-btn a-btn-outline min-h-[34px] px-2.5 text-danger" aria-label={`Delete ${p.name}`} title="Delete" onClick={() => setToDelete(p)}><Trash2 className="h-4 w-4" /><span className={compact ? 'sr-only' : 'hidden xl:inline'}>Delete</span></button>
    </div>
  );

  const columns: Column<AdminProduct>[] = [
    {
      key: 'name', header: 'Product', sort: (p) => p.name, cell: (p) => (
        <div className="flex items-center gap-3">
          {p.photo ? <img src={p.photo} alt="" className="h-12 w-12 shrink-0 rounded-btn bg-surface object-cover" loading="lazy" /> : <span className="h-12 w-12 shrink-0 rounded-btn bg-surface" />}
          <div className="min-w-0">
            <Link to={`/admin/products/${p.id}`} className="font-bold hover:underline">{p.name}</Link>
            <div className="mt-0.5 flex flex-wrap gap-1">
              {p.isNew && <span className="tag-new">New</span>}
              {p.customizable && <Pill tone="brand">Name & number</Pill>}
              {p.has3D && <Pill tone="info">3D</Pill>}
            </div>
            <RowActions p={p} compact />
          </div>
        </div>
      ),
    },
    { key: 'ed', header: 'Edition', hide: 'lg', sort: (p) => p.edition ?? '', cell: (p) => <div className="text-[0.9em]"><p>{p.edition ? EDITION_LABEL[p.edition] : p.type}</p><p className="text-muted">{[kitLabel(p.kit), p.season].filter(Boolean).join(' · ')}</p></div> },
    { key: 'league', header: 'League', hide: 'xl', sort: (p) => p.league ?? '', cell: (p) => <span className="text-[0.9em]">{p.league ?? '—'}</span> },
    { key: 'price', header: 'Price', align: 'right', sort: (p) => p.price, cell: (p) => <div><b>{taka(p.price)}</b>{p.priceToConfirm && <p><Pill tone="warn">To confirm</Pill></p>}</div> },
    { key: 'stock', header: 'Stock', align: 'right', hide: 'md', sort: stockOf, cell: (p) => <div><p className="font-semibold">{stockOf(p)}</p>{lowOf(p) > 0 && <p className="text-[0.78em] text-danger">{lowOf(p)} size{lowOf(p) > 1 ? 's' : ''} low</p>}</div> },
    { key: 'status', header: 'Status', hide: 'md', sort: (p) => p.status, cell: (p) => <Pill tone={p.status === 'active' ? 'ok' : p.status === 'draft' ? 'warn' : 'muted'}>{p.status === 'active' ? 'On the shop' : p.status === 'draft' ? 'Draft' : 'Hidden'}</Pill> },
    {
      key: 'actions', header: 'Actions', align: 'right', hide: 'md', cell: (p) => <RowActions p={p} />,
    },
  ];

  const count = (s: ProductStatus | 'all') => (s === 'all' ? data?.length : data?.filter((p) => p.status === s).length) ?? 0;

  return (
    <>
      <PageHeader title="All products" intro="Every jersey and item in the catalogue. Prices tagged To confirm were converted from rupees and still need a BDT price from the owner."
        actions={<BtnLink to="/admin/products/new" variant="dark"><Plus className="h-4 w-4" /> Add product</BtnLink>} />
      <Notice>{adminApi.source === 'mock' ? 'Edits here are saved in this preview only. The live shop still reads products from the code catalogue until the backend is connected.' : 'Changes show on the shop from the next page load. Hidden and draft products are not shown to shoppers.'}</Notice>
      <div className="mb-4 space-y-3">
        <FilterTabs value={status} onChange={(v) => { const p = new URLSearchParams(params); if (v === 'all') p.delete('status'); else p.set('status', v); setParams(p, { replace: true }); }}
          options={(['all', 'active', 'draft', 'hidden'] as const).map((s) => ({ value: s, label: s === 'all' ? 'All' : s === 'active' ? 'On the shop' : s === 'draft' ? 'Drafts' : 'Hidden', count: count(s) }))} />
        <div className="flex flex-wrap gap-3">
          <SearchBox className="w-full sm:w-72" value={q} onChange={setQ} placeholder="Search team, jersey or season" />
          <select aria-label="League" className="a-input w-auto" value={league} onChange={(e) => setLeague(e.target.value)}>
            <option value="all">All leagues</option>{leagues.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
          <select aria-label="Edition" className="a-input w-auto" value={edition} onChange={(e) => setEdition(e.target.value)}>
            <option value="all">All editions</option>{Object.entries(EDITION_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select aria-label="Name and number printing" className="a-input w-auto" value={printable} onChange={(e) => setPrintable(e.target.value)}>
            <option value="all">Printable or not</option><option value="yes">Name & number printing</option><option value="no">No printing</option>
          </select>
        </div>
      </div>
      <Card bodyClass="p-0">
        <DataTable rows={rows} columns={columns} rowKey={(p) => p.id} rowHref={(p) => `/admin/products/${p.id}`} caption="Products" empty="No products match." />
      </Card>
      <ConfirmDialog open={Boolean(toDelete)} title={`Delete ${toDelete?.name ?? 'product'}?`} busy={busy} confirmLabel="Delete product"
        body={<>It is removed from this list, the stock counts and the inventory. Past orders keep their details.{adminApi.source === 'mock' ? ' Reset sample data in Settings brings sample products back.' : ' This can’t be undone.'}</>}
        onCancel={() => setToDelete(null)} onConfirm={() => void confirmDelete()} />
    </>
  );
};
