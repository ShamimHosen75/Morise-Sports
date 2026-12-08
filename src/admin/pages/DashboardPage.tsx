import { Link } from 'react-router-dom';
import { AlertTriangle, Banknote, Boxes, ClipboardCheck, Plus, Printer, ReceiptText } from 'lucide-react';
import { taka } from '../../lib/format';
import { adminApi } from '../services';
import { LOW_STOCK } from '../services/stats';
import { useAdminQuery } from '../hooks/useAdminQuery';
import { ago, greeting, STATUS_LABEL, STATUS_TONE } from '../lib';
import { BtnLink, Card, Empty, Kpi, Loading, Notice, Pill } from '../components/ui';
import { AreaChart, BarList, SplitBar, StackedColumns, TableView } from '../components/charts/Charts';

const shortDay = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

export const DashboardPage = () => {
  const { data: s } = useAdminQuery(() => adminApi.dashboard());
  const { data: recent } = useAdminQuery(() => adminApi.orders.list());
  const { data: products } = useAdminQuery(() => adminApi.products.list());
  const { data: stock } = useAdminQuery(() => adminApi.stock.get());

  const low = products && stock
    ? products.flatMap((p) => Object.entries(stock[p.id] ?? {}).filter(([, n]) => n <= LOW_STOCK).map(([size, n]) => ({ p, size, n }))).sort((a, b) => a.n - b.n).slice(0, 6)
    : undefined;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="a-h1">{greeting()}, Morise</h1>
          <p className="mt-2 text-muted">How the shop is doing. Sales count once an order is confirmed. Times are Bangladesh time.</p>
        </div>
        <div className="flex gap-2">
          <BtnLink to="/admin/inventory">Add stock</BtnLink>
          <BtnLink to="/admin/products/new" variant="dark"><Plus className="h-4 w-4" /> New product</BtnLink>
        </div>
      </div>

      {adminApi.source === 'mock' && (
        <Notice tone="warn">
          <b>Sample data.</b> These orders, customers and messages are made up so you can try every screen. Real WhatsApp orders will show here once the shop has a backend.
        </Notice>
      )}

      {!s ? <Loading rows={6} /> : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            <Kpi label="Active products" value={s.activeProducts} to="/admin/products" />
            <Kpi label="Draft products" value={s.draftProducts} to="/admin/products?status=draft" />
            <Kpi label="Low-stock sizes" value={s.lowStockSizes} hint={`${LOW_STOCK} or fewer left`} to="/admin/inventory?filter=low" />
            <Kpi label="Sold-out sizes" value={s.soldOutSizes} tone={s.soldOutSizes ? 'bad' : undefined} to="/admin/inventory?filter=out" />
            <Kpi label="Orders (all time)" value={s.ordersAllTime} to="/admin/orders" />
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi label="Sales today" icon={<Banknote className="h-4 w-4" />} value={taka(s.salesToday)} hint={`${s.confirmedToday} confirmed · ${s.placedToday} placed today`} />
            <Kpi label="Sales, last 30 days" icon={<ReceiptText className="h-4 w-4" />} value={taka(s.sales30)} hint={`${s.orders30} orders · avg ${taka(s.orders30 ? s.sales30 / s.orders30 : 0)}`} />
            <Kpi label="Pieces in stock" icon={<Boxes className="h-4 w-4" />} value={s.piecesInStock.toLocaleString('en-IN')} hint={`${taka(s.stockValue)} at selling price`} />
            <Kpi label="To confirm / flagged" icon={<ClipboardCheck className="h-4 w-4" />} value={`${s.toConfirm} / ${s.flagged}`} hint="Waiting on WhatsApp · flagged in Risk review" to="/admin/orders?status=requested" />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
            <Card title="Sales" sub="Confirmed orders, last 30 days">
              <AreaChart ariaLabel="Confirmed sales per day for the last 30 days" format={taka}
                points={s.salesByDay.map((d) => ({ label: shortDay(d.date), value: d.total, sub: `${d.orders} orders` }))} />
              <TableView head={['Day', 'Orders', 'Sales']} rows={s.salesByDay.map((d) => [shortDay(d.date), d.orders, taka(d.total)])} />
            </Card>
            <Card title="By league" sub="Last 30 days">
              <BarList format={taka} items={s.byLeague.map((l) => ({ label: l.label, value: l.total, note: `${l.pieces} pieces` }))} />
            </Card>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            <Card title="Print jobs" sub="Name and number printing" action={<Link to="/admin/print" className="font-bold text-link hover:underline">Print queue</Link>}>
              <div className="flex items-center gap-4">
                <span className="grid grid-cols-1 h-12 w-12 place-items-center rounded-card bg-navy text-lime"><Printer className="h-6 w-6" /></span>
                <div>
                  <p className="font-display text-[2em] font-extrabold leading-none">{s.printWaiting}</p>
                  <p className="text-[0.85em] text-muted">jerseys waiting to be printed or checked</p>
                </div>
              </div>
              <p className="mt-4 text-[0.9em]"><b>{s.printShare}%</b> of jerseys sold in the last 30 days had a name or number.</p>
            </Card>
            <Card title="Size demand" sub="Jerseys sold, last 30 days">
              <StackedColumns ariaLabel="Jerseys sold by size, half and full sleeve" series={['Half sleeve', 'Full sleeve']}
                data={s.sizeDemand.map((d) => ({ label: d.size, a: d.half, b: d.full }))} />
            </Card>
            <Card title="Where orders go" sub="Last 30 days">
              <SplitBar a={{ label: 'Inside Dhaka', value: s.zoneSplit.inside }} b={{ label: 'Outside Dhaka', value: s.zoneSplit.outside }} />
              <ul className="mt-4 space-y-1.5 text-[0.9em]">
                {s.topDistricts.map((d) => <li key={d.label} className="flex justify-between"><span>{d.label}</span><b className="tabular-nums">{d.orders}</b></li>)}
              </ul>
            </Card>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_360px]">
            <Card title="Recent orders" action={<Link to="/admin/orders" className="font-bold text-link hover:underline">All orders</Link>} bodyClass="p-0">
              {!recent ? <div className="p-5"><Loading /></div> : (
                <ul>
                  {recent.slice(0, 7).map((o) => (
                    <li key={o.id}>
                      <Link to={`/admin/orders/${o.id}`} className="flex items-center gap-3 border-b border-line px-5 py-3 hover:bg-fg/[0.03]">
                        <div className="min-w-0 flex-1">
                          <p className="font-bold">{o.number} <span className="font-normal text-muted">· {o.customer.name}</span></p>
                          <p className="truncate text-[0.82em] text-muted">{o.lines.map((l) => l.name).join(', ')} · {o.customer.district}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold tabular-nums">{taka(o.total)}</p>
                          <p className="text-[0.78em] text-muted">{ago(o.createdAt)}</p>
                        </div>
                        <Pill tone={STATUS_TONE[o.status]} className="hidden sm:inline-flex">{STATUS_LABEL[o.status]}</Pill>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <div className="space-y-5">
              <Card title="Low stock" sub={`Sizes with ${LOW_STOCK} or fewer left`} action={<Link to="/admin/inventory?filter=low" className="font-bold text-link hover:underline">All stock</Link>} bodyClass="p-0">
                {!low ? <div className="p-5"><Loading /></div> : !low.length ? <Empty>Every size is well stocked.</Empty> : (
                  <ul>
                    {low.map(({ p, size, n }) => (
                      <li key={p.id + size} className="flex items-center gap-3 border-b border-line px-5 py-2.5 last:border-0">
                        {p.photo && <img src={p.photo} alt="" className="h-10 w-10 shrink-0 rounded-btn bg-surface object-cover" loading="lazy" />}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[0.9em] font-semibold">{p.name}</p>
                          <p className="text-[0.8em] text-muted">Size {size}</p>
                        </div>
                        <Pill tone={n === 0 ? 'bad' : 'warn'}>{n === 0 ? 'Sold out' : `${n} left`}</Pill>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
              <Card title="Top teams" sub="Pieces sold, last 30 days">
                <BarList format={(n) => `${n}`} items={s.topTeams.map((t) => ({ label: t.label, value: t.pieces }))} />
              </Card>
              {s.flagged > 0 && (
                <Link to="/admin/risk" className="flex items-center gap-3 rounded-card border border-danger/30 bg-danger/5 p-4 text-[0.9em] hover:border-danger/60">
                  <AlertTriangle className="h-5 w-5 text-danger" />
                  <span><b>{s.flagged} new orders look risky.</b> Check them before confirming.</span>
                </Link>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
};
