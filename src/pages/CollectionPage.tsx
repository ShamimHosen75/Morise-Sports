import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { COLLECTIONS, collectionBySlug, type Collection } from '../data/collections';
import { EDITION_LABEL, PRODUCTS, TEAMS, teamBySlug } from '../data/catalog';
import { ProductGrid } from '../components/commerce/ProductCard';
import { Dialog } from '../components/ui/Dialog';
import { searchProducts } from '../components/layout/Chrome';
import { useDocumentTitle } from '../lib/hooks';
import { cn } from '../lib/format';
import type { Product } from '../types';
import { NotFound } from './ContentPages';

const SORTS = [
  { id: 'featured', label: 'Featured' },
  { id: 'new', label: 'Newest' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
  { id: 'name', label: 'Name A–Z' },
] as const;

const PRICE_BANDS = [
  { id: 'u800', label: 'Under ৳800', test: (p: number) => p < 800 },
  { id: '800-1200', label: '৳800 – ৳1,200', test: (p: number) => p >= 800 && p <= 1200 },
  { id: 'o1200', label: 'Over ৳1,200', test: (p: number) => p > 1200 },
];

type FilterKey = 'team' | 'edition' | 'sleeve' | 'size' | 'price' | 'stock';

const useFilters = (base: Product[]) => {
  const [params, setParams] = useSearchParams();
  const get = (k: FilterKey) => params.getAll(k);
  const toggle = (k: FilterKey, v: string) => {
    const next = new URLSearchParams(params);
    const cur = next.getAll(k);
    next.delete(k);
    (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]).forEach((x) => next.append(k, x));
    setParams(next, { replace: true });
  };
  const clear = () => {
    const next = new URLSearchParams();
    if (params.get('q')) next.set('q', params.get('q')!);
    if (params.get('sort')) next.set('sort', params.get('sort')!);
    setParams(next, { replace: true });
  };
  const sort = params.get('sort') ?? 'featured';
  const setSort = (s: string) => { const n = new URLSearchParams(params); n.set('sort', s); setParams(n, { replace: true }); };

  const options = useMemo(() => ({
    team: Array.from(new Set(base.map((p) => p.team).filter(Boolean))) as string[],
    edition: Array.from(new Set(base.map((p) => p.edition).filter(Boolean))) as string[],
    sleeve: Array.from(new Set(base.flatMap((p) => p.sleeves ?? []))),
    size: Array.from(new Set(base.flatMap((p) => p.sizes.map((s) => s.label)))),
  }), [base]);

  const filtered = useMemo(() => {
    const team = get('team'), edition = get('edition'), sleeve = get('sleeve'), size = get('size'), price = get('price'), stock = get('stock');
    let out = base.filter((p) =>
      (!team.length || (p.team && team.includes(p.team))) &&
      (!edition.length || (p.edition && edition.includes(p.edition))) &&
      (!sleeve.length || (p.sleeves ?? []).some((s) => sleeve.includes(s))) &&
      (!size.length || p.sizes.some((s) => s.inStock && size.includes(s.label))) &&
      (!price.length || price.some((b) => PRICE_BANDS.find((x) => x.id === b)?.test(p.price))) &&
      (!stock.length || p.sizes.some((s) => s.inStock)),
    );
    if (sort === 'price-asc') out = [...out].sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') out = [...out].sort((a, b) => b.price - a.price);
    if (sort === 'name') out = [...out].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'new') out = [...out].sort((a, b) => Number(!!b.isNew) - Number(!!a.isNew));
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, params]);

  const active: Array<{ k: FilterKey; v: string; label: string }> = [];
  (['team', 'edition', 'sleeve', 'size', 'price', 'stock'] as FilterKey[]).forEach((k) =>
    get(k).forEach((v) => active.push({ k, v, label: labelFor(k, v) })),
  );
  return { get, toggle, clear, sort, setSort, options, filtered, active };
};

const labelFor = (k: FilterKey, v: string) =>
  k === 'team' ? teamBySlug(v)?.name ?? v
    : k === 'edition' ? EDITION_LABEL[v] ?? v
      : k === 'sleeve' ? (v === 'full' ? 'Full sleeve' : 'Half sleeve')
        : k === 'price' ? PRICE_BANDS.find((b) => b.id === v)?.label ?? v
          : k === 'stock' ? 'In stock' : `Size ${v}`;

const FilterGroup = ({ title, k, values, f }: { title: string; k: FilterKey; values: string[]; f: ReturnType<typeof useFilters> }) =>
  values.length > 1 ? (
    <fieldset className="border-b border-line py-4">
      <legend className="mb-2 text-sm font-extrabold">{title}</legend>
      <div className={cn(k === 'size' || k === 'sleeve' ? 'flex flex-wrap gap-2' : 'space-y-1')}>
        {values.map((v) =>
          k === 'size' || k === 'sleeve' ? (
            <button key={v} type="button" className="chip min-h-[40px] text-[13px]" aria-pressed={f.get(k).includes(v)} onClick={() => f.toggle(k, v)}>{labelFor(k, v).replace('Size ', '')}</button>
          ) : (
            <label key={v} className="flex min-h-[36px] cursor-pointer items-center gap-2.5 text-sm">
              <input type="checkbox" className="h-[18px] w-[18px] accent-navy dark:accent-lime" checked={f.get(k).includes(v)} onChange={() => f.toggle(k, v)} />
              {labelFor(k, v)}
            </label>
          ),
        )}
      </div>
    </fieldset>
  ) : null;

const Filters = ({ f }: { f: ReturnType<typeof useFilters> }) => (
  <div>
    <FilterGroup title="Team" k="team" values={f.options.team} f={f} />
    <FilterGroup title="Edition" k="edition" values={f.options.edition} f={f} />
    <FilterGroup title="Sleeve" k="sleeve" values={f.options.sleeve} f={f} />
    <FilterGroup title="Size" k="size" values={f.options.size} f={f} />
    <FilterGroup title="Price" k="price" values={PRICE_BANDS.map((b) => b.id)} f={f} />
    <fieldset className="py-4">
      <legend className="sr-only">Availability</legend>
      <label className="flex min-h-[36px] cursor-pointer items-center gap-2.5 text-sm font-semibold">
        <input type="checkbox" className="h-[18px] w-[18px] accent-navy dark:accent-lime" checked={f.get('stock').includes('1')} onChange={() => f.toggle('stock', '1')} />
        In stock only
      </label>
    </fieldset>
  </div>
);

const Listing = ({ title, eyebrow, blurb, base, crumbs }: { title: string; eyebrow: string; blurb?: string; base: Product[]; crumbs?: Array<{ to: string; label: string }> }) => {
  useDocumentTitle(title);
  const f = useFilters(base);
  const [open, setOpen] = useState(false);
  return (
    <div>
      <div className="border-b border-line bg-surface">
        <div className="container-page py-8 md:py-12">
          <nav aria-label="Breadcrumb" className="text-[13px] text-muted">
            <ol className="flex flex-wrap gap-1.5">
              <li><Link to="/" className="hover:underline">Home</Link> /</li>
              {crumbs?.map((c) => <li key={c.to}><Link to={c.to} className="hover:underline">{c.label}</Link> /</li>)}
              <li aria-current="page" className="font-semibold text-fg">{title}</li>
            </ol>
          </nav>
          <p className="eyebrow mt-4 text-link">{eyebrow}</p>
          <h1 className="mt-1 text-[40px] md:text-[64px]">{title}</h1>
          {blurb && <p className="mt-2 max-w-xl text-muted">{blurb}</p>}
        </div>
      </div>
      <div className="container-page py-6 md:py-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted" aria-live="polite"><strong className="text-fg">{f.filtered.length}</strong> product{f.filtered.length === 1 ? '' : 's'}</p>
          <div className="flex items-center gap-2">
            <button className="btn-outline btn-sm lg:hidden" onClick={() => setOpen(true)}><SlidersHorizontal className="h-4 w-4" /> Filters{f.active.length ? ` (${f.active.length})` : ''}</button>
            <label htmlFor="sort" className="sr-only">Sort by</label>
            <select id="sort" value={f.sort} onChange={(e) => f.setSort(e.target.value)} className="field min-h-[40px] w-auto py-0 pr-8 text-sm font-semibold">
              {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </div>
        </div>
        {f.active.length > 0 && (
          <div className="mb-5 flex flex-wrap items-center gap-2">
            {f.active.map((a) => (
              <button key={a.k + a.v} onClick={() => f.toggle(a.k, a.v)} className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-fg/10 px-3 text-[13px] font-bold" aria-label={`Remove filter ${a.label}`}>
                {a.label} <X className="h-3.5 w-3.5" />
              </button>
            ))}
            <button onClick={f.clear} className="text-[13px] font-bold underline">Clear all</button>
          </div>
        )}
        <div className="grid [&>*]:min-w-0 gap-8 lg:grid-cols-[240px_1fr]">
          <aside className="hidden lg:block" aria-label="Filters"><Filters f={f} /></aside>
          <div>
            {f.filtered.length ? (
              <ProductGrid products={f.filtered} />
            ) : (
              <div className="rounded-card border border-dashed border-line px-6 py-16 text-center">
                <h2 className="text-3xl">No products match</h2>
                <p className="mt-2 text-muted">Try removing a filter, or browse a team below.</p>
                {f.active.length > 0 && <button onClick={f.clear} className="btn-primary mt-5">Clear filters</button>}
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  {TEAMS.slice(0, 6).map((t) => <Link key={t.slug} to={`/team/${t.slug}`} className="chip">{t.name}</Link>)}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <Dialog open={open} onClose={() => setOpen(false)} title="Filters" variant="right"
        footer={<div className="flex gap-2"><button className="btn-outline flex-1" onClick={f.clear}>Clear</button><button className="btn-primary flex-1" onClick={() => setOpen(false)}>Show {f.filtered.length}</button></div>}>
        <div className="px-5"><Filters f={f} /></div>
      </Dialog>
    </div>
  );
};

export const CollectionPage = () => {
  const { slug = 'shop' } = useParams();
  const c: Collection | undefined = collectionBySlug(slug);
  const base = useMemo(() => (c ? PRODUCTS.filter(c.match) : []), [c]);
  if (!c) return <NotFound />;
  return <Listing key={slug} title={c.title} eyebrow={c.eyebrow} blurb={c.blurb} base={base} crumbs={slug === 'shop' ? [] : [{ to: '/c/shop', label: 'Shop' }]} />;
};

export const TeamPage = () => {
  const { slug = '' } = useParams();
  const t = teamBySlug(slug);
  const base = useMemo(() => PRODUCTS.filter((p) => p.team === slug), [slug]);
  if (!t) return <NotFound />;
  return <Listing key={slug} title={t.name} eyebrow={t.kind === 'club' ? `${t.league ?? 'Club'}` : t.sport === 'cricket' ? 'Cricket' : 'National team'} blurb={`${t.name} jerseys${t.sport === 'football' ? ' and kits' : ''}. Add a name and number to most.`} base={base} crumbs={[{ to: t.sport === 'cricket' ? '/c/cricket' : t.kind === 'club' ? '/c/clubs' : '/c/national-teams', label: t.sport === 'cricket' ? 'Cricket' : t.kind === 'club' ? 'Clubs' : 'National teams' }]} />;
};

export const SearchPage = () => {
  const [params] = useSearchParams();
  const q = params.get('q') ?? '';
  const base = useMemo(() => searchProducts(q), [q]);
  return <Listing key={q} title={q ? `“${q}”` : 'Search'} eyebrow="Search results" base={base} />;
};

export const ALL_COLLECTIONS = COLLECTIONS;
