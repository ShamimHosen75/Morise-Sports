import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { taka } from '../../../lib/format';
import { adminApi } from '../../services';
import { LOW_STOCK } from '../../services/stats';
import { useAdminQuery } from '../../hooks/useAdminQuery';
import { Card, Loading, Notice, PageHeader, Pill } from '../../components/ui';

/** Which jerseys shoppers save most: a restock and drop-planning signal. */
export const WishlistPage = () => {
  const { data: counts } = useAdminQuery(() => adminApi.wishlist.counts());
  const { data: products } = useAdminQuery(() => adminApi.products.list());
  const { data: stock } = useAdminQuery(() => adminApi.stock.get());
  const rows = useMemo(() => products && counts && stock
    ? products.filter((p) => counts[p.id]).map((p) => {
      const sizes = Object.entries(stock[p.id] ?? {});
      return { p, saves: counts[p.id], low: sizes.filter(([, n]) => n <= LOW_STOCK).map(([s]) => s) };
    }).sort((a, b) => b.saves - a.saves).slice(0, 40)
    : undefined, [products, counts, stock]);
  const max = rows?.[0]?.saves ?? 1;
  return (
    <>
      <PageHeader title="Wishlist demand" intro="Jerseys shoppers saved for later, most saved first. A popular jersey that's low on stock is the first thing to restock." />
      <Notice>{adminApi.source === 'mock' ? "Wishlists live in each shopper's own browser today, so the counts need the backend. These are sample numbers." : 'Counted anonymously each time a shopper saves or removes a jersey. Shoppers’ own lists stay on their device.'}</Notice>
      <Card bodyClass="p-0">
        {!rows ? <div className="p-5"><Loading /></div> : (
          <ol>
            {rows.map(({ p, saves, low }, i) => (
              <li key={p.id} className="flex items-center gap-4 border-b border-line px-5 py-3 last:border-0">
                <span className="w-6 text-right font-display text-[1.3em] font-extrabold text-muted">{i + 1}</span>
                {p.photo && <img src={p.photo} alt="" className="h-11 w-11 rounded-btn bg-surface object-cover" loading="lazy" />}
                <div className="min-w-0 flex-1">
                  <Link to={`/admin/products/${p.id}`} className="font-semibold hover:underline">{p.name}</Link>
                  <div className="mt-1.5 h-1.5 max-w-xs rounded-full bg-fg/[0.07]"><div className="h-1.5 rounded-full" style={{ width: `${(saves / max) * 100}%`, background: 'var(--c1)' }} /></div>
                </div>
                <span className="hidden text-[0.88em] text-muted sm:block">{taka(p.price)}</span>
                {low.length > 0 && <Pill tone="warn">Low: {low.join(', ')}</Pill>}
                <b className="w-16 text-right tabular-nums">{saves} <span className="text-[0.75em] font-normal text-muted">saves</span></b>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </>
  );
};
