import { MessageCircle } from 'lucide-react';
import { taka } from '../../../lib/format';
import { whatsappUrl } from '../../../lib/whatsapp';
import { adminApi, type CheckoutLead, type LeadStatus } from '../../services';
import { useAdminQuery, useMutate } from '../../hooks/useAdminQuery';
import { ago } from '../../lib';
import { DataTable, type Column } from '../../components/DataTable';
import { Card, Kpi, Notice, PageHeader } from '../../components/ui';

const STATUS: Record<LeadStatus, string> = { new: 'New', contacted: 'Contacted', converted: 'Became an order', lost: 'Not interested' };

/** People who filled in checkout but never sent the order on WhatsApp. */
export const LeadsPage = () => {
  const { data } = useAdminQuery(() => adminApi.leads.list());
  const { run } = useMutate();
  const nudge = (l: CheckoutLead) => {
    const text = `Hi ${l.name.split(' ')[0]}, this is Morise Sports. You left ${l.items.map((i) => `${i.name} (${i.size})`).join(', ')} at checkout. Want us to confirm it for you? Cash on Delivery is available.`;
    const url = whatsappUrl(text, '88' + l.phone.replace(/\D/g, ''));
    if (url) window.open(url, '_blank', 'noopener');
    if (l.status === 'new') void run(() => adminApi.leads.setStatus(l.id, 'contacted'));
  };
  const columns: Column<CheckoutLead>[] = [
    { key: 'when', header: 'Started', sort: (l) => l.createdAt, cell: (l) => <span className="whitespace-nowrap text-muted">{ago(l.createdAt)}</span> },
    { key: 'who', header: 'Shopper', sort: (l) => l.name, cell: (l) => <div><p className="font-semibold">{l.name}</p><p className="text-[0.82em] text-muted">{l.phone} · {l.district}</p></div> },
    { key: 'items', header: 'In the bag', hide: 'md', cell: (l) => <span className="text-[0.9em]">{l.items.map((i) => `${i.name} (${i.size})`).join(', ')}</span> },
    { key: 'value', header: 'Value', align: 'right', sort: (l) => l.value, cell: (l) => <b>{taka(l.value)}</b> },
    {
      key: 'status', header: 'Status', sort: (l) => l.status, cell: (l) => (
        <select aria-label={`Status for ${l.name}`} className="a-input min-h-[34px] w-auto" value={l.status} onChange={(e) => void run(() => adminApi.leads.setStatus(l.id, e.target.value as LeadStatus))}>
          {(Object.keys(STATUS) as LeadStatus[]).map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}
        </select>
      ),
    },
    { key: 'act', header: '', cell: (l) => <button className="a-btn a-btn-outline" onClick={() => nudge(l)}><MessageCircle className="h-4 w-4 text-wa" /> Message</button> },
  ];
  const open = data?.filter((l) => l.status === 'new' || l.status === 'contacted') ?? [];
  return (
    <>
      <PageHeader title="Checkout leads" intro="Shoppers who filled in the checkout form but didn't send their order on WhatsApp. A friendly message often saves the sale." />
      {adminApi.source === 'mock'
        ? <Notice>Needs the backend: the shop can only record these once checkout saves a draft before opening WhatsApp. The list below is sample data.</Notice>
        : <Notice>Saved as soon as a shopper types a valid mobile number at checkout. Marked Converted automatically when they place the order.</Notice>}
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Kpi label="Waiting for a message" value={data?.filter((l) => l.status === 'new').length ?? '–'} />
        <Kpi label="Open leads" value={open.length} />
        <Kpi label="Value still open" value={taka(open.reduce((s, l) => s + l.value, 0))} />
        <Kpi label="Became orders" value={data?.filter((l) => l.status === 'converted').length ?? '–'} tone="ok" />
      </div>
      <Card bodyClass="p-0"><DataTable rows={data} columns={columns} rowKey={(l) => l.id} caption="Checkout leads" /></Card>
    </>
  );
};
