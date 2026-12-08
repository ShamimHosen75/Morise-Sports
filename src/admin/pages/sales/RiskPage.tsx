import { Link } from 'react-router-dom';
import { taka } from '../../../lib/format';
import { adminApi } from '../../services';
import { useAdminQuery, useMutate } from '../../hooks/useAdminQuery';
import { ago } from '../../lib';
import { Btn, Card, Empty, Loading, PageHeader, Pill } from '../../components/ui';

const REASON: Record<string, string> = {
  'past-cancels': 'Cancelled or returned before', 'invalid-phone': 'Phone number not valid', 'high-cod': 'Big COD amount',
  'short-address': 'Address too short', duplicate: 'Duplicate within an hour',
};

/** Cash on Delivery fake-order screening before staff confirm. */
export const RiskPage = () => {
  const { data } = useAdminQuery(() => adminApi.risk.list());
  const { run, busy } = useMutate();
  return (
    <>
      <PageHeader title="Risk review" intro="New Cash on Delivery orders that look risky: fake or wrong numbers, people who refused parcels before, duplicates and very large amounts. Call before you confirm, so riders don't come back with refused parcels." />
      <Card bodyClass="p-0" title="Flagged orders" sub="Highest risk first. Only unconfirmed or just-confirmed orders are checked.">
        {!data ? <div className="p-5"><Loading /></div> : !data.length ? <Empty>No risky orders right now.</Empty> : (
          <ul>
            {data.map(({ order: o, flag }) => (
              <li key={o.id} className="flex flex-wrap items-center gap-4 border-b border-line px-5 py-4 last:border-0">
                <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full font-extrabold tabular-nums ${flag.score >= 50 ? 'bg-danger/15 text-danger' : 'bg-amber-400/20 text-amber-700 dark:text-amber-300'}`} title="Risk score out of 100">{flag.score}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold"><Link to={`/admin/orders/${o.id}`} className="text-link hover:underline">{o.number}</Link> · {o.customer.name} <span className="font-normal text-muted">· {o.customer.phone} · {o.customer.district}</span></p>
                  <div className="mt-1 flex flex-wrap gap-1.5">{flag.reasons.map((r) => <Pill key={r} tone="bad">{REASON[r]}</Pill>)}</div>
                </div>
                <div className="text-right text-[0.9em]"><p className="font-bold">{taka(o.total)}</p><p className="text-muted">{ago(o.createdAt)}</p></div>
                <div className="flex gap-2">
                  <a href={`tel:${o.customer.phone}`} className="a-btn a-btn-outline">Call</a>
                  {o.status === 'requested' && <Btn variant="primary" busy={busy} onClick={() => void run(() => adminApi.orders.setStatus(o.id, 'confirmed', 'Checked in risk review'))}>Confirm</Btn>}
                  <Btn variant="outline" busy={busy} onClick={() => void run(() => adminApi.orders.setStatus(o.id, 'cancelled', 'Cancelled in risk review'))}>Cancel</Btn>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
};
