import { Link } from 'react-router-dom';
import { adminApi, type ReturnRequest, type ReturnStatus } from '../../services';
import { useAdminQuery, useMutate } from '../../hooks/useAdminQuery';
import { day } from '../../lib';
import { DataTable, type Column } from '../../components/DataTable';
import { Card, Notice, PageHeader, Pill } from '../../components/ui';

const REASON: Record<ReturnRequest['reason'], string> = {
  'too-small': 'Too small', 'too-large': 'Too large', 'wrong-item': 'Wrong item sent', 'print-fault': 'Print mistake', defect: 'Faulty', 'changed-mind': 'Changed mind',
};
const STATUS: Record<ReturnStatus, string> = { requested: 'Requested', approved: 'Approved', received: 'Item received', resolved: 'Resolved', rejected: 'Rejected' };

export const ReturnsPage = () => {
  const { data } = useAdminQuery(() => adminApi.returns.list());
  const { run } = useMutate();
  const columns: Column<ReturnRequest>[] = [
    { key: 'order', header: 'Order', sort: (r) => r.orderNumber, cell: (r) => <Link to={`/admin/orders/${r.orderId}`} className="font-bold text-link hover:underline">{r.orderNumber}</Link> },
    { key: 'date', header: 'Asked', sort: (r) => r.createdAt, hide: 'md', cell: (r) => <span className="text-muted">{day(r.createdAt)}</span> },
    { key: 'who', header: 'Customer', cell: (r) => <div><p className="font-semibold">{r.customer}</p><p className="text-[0.82em] text-muted">{r.phone}</p></div> },
    {
      key: 'item', header: 'Jersey', hide: 'lg', cell: (r) => (
        <div><p>{r.productName}</p><p className="text-[0.82em] text-muted">Size {r.size}{r.newSize ? ` → ${r.newSize}` : ''}</p>
          {r.personalised && <Pill tone="brand" className="mt-1">Personalised</Pill>}</div>
      ),
    },
    { key: 'type', header: 'Type', cell: (r) => <div><p className="font-semibold">{r.type === 'exchange' ? 'Size exchange' : 'Refund'}</p><p className="text-[0.82em] text-muted">{REASON[r.reason]}</p></div> },
    {
      key: 'status', header: 'Status', sort: (r) => r.status, cell: (r) => (
        <select aria-label={`Status for ${r.orderNumber}`} className="a-input min-h-[34px] w-auto" value={r.status} onChange={(e) => void run(() => adminApi.returns.setStatus(r.id, e.target.value as ReturnStatus))}>
          {(Object.keys(STATUS) as ReturnStatus[]).map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}
        </select>
      ),
    },
  ];
  return (
    <>
      <PageHeader title="Returns & exchanges" intro="Size swaps and refunds. Most jersey returns are size exchanges, so check the size guide notes when a size comes back often." />
      <Notice>Rule from the shop's policy: <b>personalised jerseys can't be returned unless the print or jersey is faulty.</b> Return terms are still marked "To be confirmed" until the owner sets them.</Notice>
      <Card bodyClass="p-0"><DataTable rows={data} columns={columns} rowKey={(r) => r.id} caption="Returns" empty="No return requests." /></Card>
    </>
  );
};
