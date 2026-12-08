import { useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { taka } from '../../../lib/format';
import { useUi } from '../../../stores/ui';
import { adminApi, type Coupon } from '../../services';
import { useAdminQuery, useMutate } from '../../hooks/useAdminQuery';
import { day } from '../../lib';
import { DataTable, type Column } from '../../components/DataTable';
import { Btn, Card, Check, Notice, PageHeader, Pill, Select, TextInput } from '../../components/ui';

const describe = (c: Coupon) => (c.kind === 'percent' ? `${c.value}% off` : c.kind === 'fixed' ? `${taka(c.value)} off` : 'Free delivery');
const blank = (): Coupon => ({ id: '', code: '', kind: 'fixed', value: 100, minOrder: 1000, uses: 0, endsAt: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10), active: true });

export const CouponsPage = () => {
  const { data } = useAdminQuery(() => adminApi.coupons.list());
  const { run, busy } = useMutate();
  const toast = useUi((s) => s.toast);
  const [draft, setDraft] = useState<Coupon>(blank);
  const set = <K extends keyof Coupon>(k: K, v: Coupon[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const expired = (c: Coupon) => new Date(c.endsAt) < new Date();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const code = draft.code.trim().toUpperCase();
    if (!/^[A-Z0-9-]{3,20}$/.test(code)) { toast({ text: 'Use 3–20 letters, numbers or dashes for the code.', tone: 'error' }); return; }
    if (data?.some((c) => c.code === code && c.id !== draft.id)) { toast({ text: `${code} already exists.`, tone: 'error' }); return; }
    await run(() => adminApi.coupons.save({ ...draft, code, id: draft.id || `c${Date.now()}`, endsAt: new Date(draft.endsAt).toISOString() }));
    toast({ text: `Coupon ${code} saved.` });
    setDraft(blank());
  };

  const columns: Column<Coupon>[] = [
    { key: 'code', header: 'Code', sort: (c) => c.code, cell: (c) => <div><p className="font-mono font-bold">{c.code}</p>{c.note && <p className="text-[0.8em] text-muted">{c.note}</p>}</div> },
    { key: 'what', header: 'Discount', cell: (c) => <div><p className="font-semibold">{describe(c)}</p><p className="text-[0.8em] text-muted">Orders from {taka(c.minOrder)}</p></div> },
    { key: 'uses', header: 'Used', align: 'right', sort: (c) => c.uses, cell: (c) => `${c.uses}${c.limit ? ` / ${c.limit}` : ''}` },
    { key: 'ends', header: 'Ends', sort: (c) => c.endsAt, hide: 'md', cell: (c) => day(c.endsAt) },
    { key: 'state', header: 'State', cell: (c) => expired(c) ? <Pill>Ended</Pill> : c.active ? <Pill tone="ok">Active</Pill> : <Pill tone="warn">Paused</Pill> },
    {
      key: 'act', header: '', cell: (c) => (
        <div className="flex justify-end gap-1">
          <button className="a-btn a-btn-ghost" onClick={() => setDraft({ ...c, endsAt: c.endsAt.slice(0, 10) })}>Edit</button>
          <button className="a-btn a-btn-ghost text-danger" aria-label={`Delete ${c.code}`} onClick={() => void run(() => adminApi.coupons.remove(c.id))}><Trash2 className="h-4 w-4" /></button>
        </div>
      ),
    },
  ];
  return (
    <>
      <PageHeader title="Coupons" intro="Discount codes for matchday posts, team orders and campaigns. Every coupon needs an end date, like combos on the shop." />
      <Notice>The checkout doesn't take coupon codes yet. Codes saved here are ready for when it does; until then staff can apply them by hand when confirming on WhatsApp.</Notice>
      <Card bodyClass="p-0" className="mb-5"><DataTable rows={data} columns={columns} rowKey={(c) => c.id} caption="Coupons" /></Card>
      <Card title={draft.id ? `Edit ${draft.code}` : 'New coupon'}>
        <form onSubmit={(e) => void submit(e)} className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <TextInput label="Code" required value={draft.code} onChange={(e) => set('code', e.target.value.toUpperCase())} placeholder="MATCHDAY100" help="Customers type this. Letters and numbers." />
          <Select label="Type" value={draft.kind} onChange={(e) => set('kind', e.target.value as Coupon['kind'])}
            options={[{ value: 'fixed', label: 'Taka off' }, { value: 'percent', label: 'Percent off' }, { value: 'free-delivery', label: 'Free delivery' }]} />
          {draft.kind !== 'free-delivery' && <TextInput label={draft.kind === 'percent' ? 'Percent' : 'Amount, ৳'} type="number" min={1} max={draft.kind === 'percent' ? 90 : undefined} value={draft.value} onChange={(e) => set('value', Number(e.target.value))} />}
          <TextInput label="Minimum order, ৳" type="number" min={0} value={draft.minOrder} onChange={(e) => set('minOrder', Number(e.target.value))} />
          <TextInput label="Use limit (optional)" type="number" min={1} value={draft.limit ?? ''} onChange={(e) => set('limit', e.target.value ? Number(e.target.value) : undefined)} />
          <TextInput label="Ends" type="date" required value={draft.endsAt.slice(0, 10)} onChange={(e) => set('endsAt', e.target.value)} />
          <TextInput label="Note (optional)" className="md:col-span-2" value={draft.note ?? ''} onChange={(e) => set('note', e.target.value)} placeholder="Where it's shared" />
          <div className="flex items-end"><Check label="Active" checked={draft.active} onChange={(v) => set('active', v)} /></div>
          <div className="flex gap-2 md:col-span-3">
            <Btn busy={busy}>{draft.id ? 'Save coupon' : 'Add coupon'}</Btn>
            {draft.id && <Btn type="button" variant="ghost" onClick={() => setDraft(blank())}>Cancel</Btn>}
          </div>
        </form>
      </Card>
    </>
  );
};
