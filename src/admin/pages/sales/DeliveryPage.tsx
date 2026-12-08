import { useEffect, useState } from 'react';
import { DIVISIONS } from '../../../data/bangladesh';
import { taka } from '../../../lib/format';
import { useUi } from '../../../stores/ui';
import { adminApi, type DeliverySettings } from '../../services';
import { useAdminQuery, useMutate } from '../../hooks/useAdminQuery';
import { Btn, Card, Check, Loading, Notice, PageHeader, Pill, TextInput } from '../../components/ui';

/** Zones, fees and which of the 64 districts count as "Inside Dhaka". */
export const DeliveryPage = () => {
  const { data } = useAdminQuery(() => adminApi.delivery.get());
  const [d, setD] = useState<DeliverySettings>();
  const { run, busy } = useMutate();
  const toast = useUi((s) => s.toast);
  useEffect(() => { if (data) setD(data); }, [data]);
  if (!d) return <Loading rows={5} />;

  const setZone = (i: number, k: 'fee' | 'estimate', v: string) => setD({ ...d, zones: d.zones.map((z, j) => (j === i ? { ...z, [k]: k === 'fee' ? Number(v) : v } : z)) });
  const toggleDistrict = (name: string, inside: boolean) =>
    setD({ ...d, insideDhakaDistricts: inside ? [...d.insideDhakaDistricts, name] : d.insideDhakaDistricts.filter((x) => x !== name) });

  return (
    <>
      <PageHeader title="Delivery zones" intro="What delivery costs and how long it takes. The checkout picks the zone from the customer's district."
        actions={<Btn busy={busy} onClick={() => void run(() => adminApi.delivery.save(d)).then(() => toast({ text: 'Delivery settings saved.' }))}>Save</Btn>} />
      {adminApi.source === 'mock' ? <Notice tone="warn">Fees and times are still <b>placeholders</b> on the live shop (tagged "To be confirmed"). Confirm the real numbers here, then they need to be copied into the shop config until the backend is connected.</Notice> : <Notice>Checkout charges these fees. Saving updates the shop from the next page load.</Notice>}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {d.zones.map((z, i) => (
          <Card key={z.id} title={z.label} sub={z.id === 'inside-dhaka' ? `${d.insideDhakaDistricts.length} district${d.insideDhakaDistricts.length === 1 ? '' : 's'}` : `${64 - d.insideDhakaDistricts.length} districts`}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextInput label="Delivery fee, ৳" type="number" min={0} value={z.fee} onChange={(e) => setZone(i, 'fee', e.target.value)} />
              <TextInput label="Delivery time" value={z.estimate} onChange={(e) => setZone(i, 'estimate', e.target.value)} placeholder="1–2 days" />
            </div>
            <p className="a-help mt-3">Customers see “{z.label}: {taka(z.fee)}, {z.estimate}”.</p>
          </Card>
        ))}
        <Card title="Rules">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextInput label="Extra days for printed jerseys" type="number" min={0} value={d.printExtraDays} onChange={(e) => setD({ ...d, printExtraDays: Number(e.target.value) })} />
            <TextInput label="Free delivery over, ৳ (optional)" type="number" min={0} value={d.freeDeliveryOver ?? ''} onChange={(e) => setD({ ...d, freeDeliveryOver: e.target.value ? Number(e.target.value) : undefined })} />
          </div>
          <div className="mt-4"><Check label="Cash on Delivery in every district" checked={d.codEverywhere} onChange={(v) => setD({ ...d, codEverywhere: v })} help="Turn off to ask for a bKash/Nagad advance outside Dhaka (needs a payment gateway)." /></div>
        </Card>
        <Card title="Districts inside Dhaka zone" sub="Tick the districts that get the Inside Dhaka fee. Common choices: Dhaka, Gazipur, Narayanganj.">
          <div className="max-h-80 space-y-4 overflow-y-auto pr-2">
            {Object.entries(DIVISIONS).map(([div, ds]) => (
              <fieldset key={div}>
                <legend className="a-eyebrow mb-1.5">{div} <Pill className="ml-1">{ds.filter((x) => d.insideDhakaDistricts.includes(x)).length}/{ds.length}</Pill></legend>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {ds.map((name) => <Check key={name} label={name} checked={d.insideDhakaDistricts.includes(name)} onChange={(v) => toggleDistrict(name, v)} />)}
                </div>
              </fieldset>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
};
