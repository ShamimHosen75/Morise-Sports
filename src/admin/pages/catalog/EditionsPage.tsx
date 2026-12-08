import { useEffect, useState } from 'react';
import { PRODUCTS } from '../../../data/catalog';
import { useUi } from '../../../stores/ui';
import { adminApi, type EditionInfo } from '../../services';
import { useAdminQuery, useMutate } from '../../hooks/useAdminQuery';
import { Btn, Card, Loading, PageHeader, Pill, TextInput } from '../../components/ui';

/** Jersey versions replace the reference's "Fabrics": fit, fabric and care for each edition. */
export const EditionsPage = () => {
  const { data } = useAdminQuery(() => adminApi.editions.list());
  const [list, setList] = useState<EditionInfo[]>();
  const { run, busy } = useMutate();
  const toast = useUi((s) => s.toast);
  useEffect(() => { if (data) setList(data); }, [data]);
  const set = (id: string, k: keyof EditionInfo, v: string | number) => setList((l) => l?.map((e) => (e.id === id ? { ...e, [k]: v } : e)));

  return (
    <>
      <PageHeader title="Editions & fabrics" intro="Player, Master, Fan, Kids and Retro differ in cut and fabric. This copy appears on product pages and in the “Player vs Master vs Fan” guide."
        actions={list && <Btn busy={busy} onClick={() => void run(() => adminApi.editions.save(list)).then(() => toast({ text: 'Editions saved.' }))}>Save</Btn>} />
      {!list ? <Loading rows={5} /> : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {list.map((e) => (
            <Card key={e.id} title={e.label} action={<Pill>{PRODUCTS.filter((p) => p.edition === e.id).length} products</Pill>}>
              <div className="grid grid-cols-1 gap-4">
                <TextInput label="Name on the shop" value={e.label} onChange={(x) => set(e.id, 'label', x.target.value)} />
                <TextInput label="Fit" value={e.fit} onChange={(x) => set(e.id, 'fit', x.target.value)} />
                <TextInput label="Fabric" value={e.fabric} onChange={(x) => set(e.id, 'fabric', x.target.value)} />
                <TextInput label="Care" value={e.care} onChange={(x) => set(e.id, 'care', x.target.value)} />
                <TextInput label="Default full-sleeve extra, ৳" type="number" min={0} value={e.fullSleeveFee} onChange={(x) => set(e.id, 'fullSleeveFee', Number(x.target.value))} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
};
