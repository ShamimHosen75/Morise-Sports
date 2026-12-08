import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Download } from 'lucide-react';
import { adminApi } from '../../services';
import { LOW_STOCK } from '../../services/stats';
import { useAdminQuery, useMutate } from '../../hooks/useAdminQuery';
import { downloadCsv } from '../../lib';
import { Btn, Card, Empty, FilterTabs, Loading, PageHeader, SearchBox } from '../../components/ui';
import { cn } from '../../../lib/format';

type Filter = 'all' | 'low' | 'out';

/** Stock count per size. Type a number and leave the box to save it. */
export const InventoryPage = () => {
  const [params, setParams] = useSearchParams();
  const filter = (params.get('filter') as Filter | null) ?? 'all';
  const [q, setQ] = useState('');
  const { data: products } = useAdminQuery(() => adminApi.products.list());
  const { data: stock } = useAdminQuery(() => adminApi.stock.get());
  const { run } = useMutate();

  const rows = useMemo(() => {
    if (!products || !stock) return undefined;
    const s = q.trim().toLowerCase();
    return products.filter((p) => {
      const counts = Object.values(stock[p.id] ?? {});
      return (!s || p.name.toLowerCase().includes(s)) &&
        (filter === 'all' || (filter === 'out' ? counts.some((n) => n === 0) : counts.some((n) => n > 0 && n <= LOW_STOCK)));
    });
  }, [products, stock, q, filter]);

  const exportCsv = () => products && stock && downloadCsv('morise-stock.csv', [
    ['Product', 'Size', 'In stock'],
    ...products.flatMap((p) => Object.entries(stock[p.id] ?? {}).map(([size, n]) => [p.name, size, n])),
  ]);

  return (
    <>
      <PageHeader title="Inventory" intro={`How many of each size you have. Sizes at ${LOW_STOCK} or fewer show as low stock; 0 shows as sold out on the shop.`}
        actions={<Btn variant="outline" onClick={exportCsv}><Download className="h-4 w-4" /> Export CSV</Btn>} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <FilterTabs value={filter} onChange={(v) => { const p = new URLSearchParams(params); if (v === 'all') p.delete('filter'); else p.set('filter', v); setParams(p, { replace: true }); }}
          options={[{ value: 'all', label: 'All' }, { value: 'low', label: 'Low stock' }, { value: 'out', label: 'Sold-out sizes' }]} />
        <SearchBox className="w-full sm:w-72" value={q} onChange={setQ} placeholder="Find a product" />
      </div>
      <Card bodyClass="p-0">
        {!rows || !stock ? <div className="p-5"><Loading /></div> : !rows.length ? <Empty>Nothing matches.</Empty> : (
          <ul>
            {rows.slice(0, 80).map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-4 border-b border-line px-5 py-3 last:border-0">
                <div className="flex min-w-[220px] flex-1 items-center gap-3">
                  {p.photo && <img src={p.photo} alt="" className="h-10 w-10 rounded-btn bg-surface object-cover" loading="lazy" />}
                  <Link to={`/admin/products/${p.id}`} className="min-w-0 font-semibold hover:underline">{p.name}</Link>
                </div>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(stock[p.id] ?? {}).map(([size, n]) => (
                    <label key={size} className="flex flex-col items-center gap-1 text-[0.75em] font-bold text-muted">
                      {size}
                      <input type="number" min={0} defaultValue={n} key={`${p.id}-${size}-${n}`}
                        aria-label={`${p.name} size ${size} stock`}
                        onBlur={(e) => { const v = Number(e.target.value); if (v !== n && v >= 0) void run(() => adminApi.stock.set(p.id, size, v)); }}
                        className={cn('a-input min-h-[34px] w-16 text-center tabular-nums', n === 0 && 'border-danger/50 text-danger', n > 0 && n <= LOW_STOCK && 'border-amber-500/60')} />
                    </label>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
        {rows && rows.length > 80 && <p className="border-t border-line px-5 py-3 text-[0.85em] text-muted">Showing 80 of {rows.length}. Search to narrow down.</p>}
      </Card>
    </>
  );
};
