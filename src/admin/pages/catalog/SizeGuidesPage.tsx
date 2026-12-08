import { useEffect, useState } from 'react';
import { useUi } from '../../../stores/ui';
import { adminApi, type SizeGuide } from '../../services';
import { useAdminQuery, useMutate } from '../../hooks/useAdminQuery';
import { Btn, Card, Loading, Notice, PageHeader, TextInput } from '../../components/ui';

export const SizeGuidesPage = () => {
  const { data } = useAdminQuery(() => adminApi.sizeGuides.list());
  const [guides, setGuides] = useState<SizeGuide[]>();
  const { run, busy } = useMutate();
  const toast = useUi((s) => s.toast);
  useEffect(() => { if (data) setGuides(data); }, [data]);
  const setCell = (g: string, r: number, c: number, v: string) =>
    setGuides((gs) => gs?.map((x) => (x.id === g ? { ...x, rows: x.rows.map((row, i) => (i === r ? { ...row, values: row.values.map((y, j) => (j === c ? v : y)) } : row)) } : x)));

  return (
    <>
      <PageHeader title="Size guides" intro="Measurements shown on the Size guide page and product pages. Most returns are size swaps, so accurate charts save money."
        actions={guides && <Btn busy={busy} onClick={() => void run(() => adminApi.sizeGuides.save(guides)).then(() => toast({ text: 'Size guides saved.' }))}>Save</Btn>} />
      <Notice tone="warn">These measurements are samples. Replace them with the supplier's real numbers before going live.</Notice>
      {!guides ? <Loading rows={5} /> : (
        <div className="space-y-5">
          {guides.map((g) => (
            <Card key={g.id} title={g.name} sub={`For ${g.appliesTo} · ${g.unit === 'inch' ? 'inches' : 'cm'}`}>
              <div className="overflow-x-auto">
                <table className="a-table">
                  <thead><tr><th>Size</th>{g.columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
                  <tbody>
                    {g.rows.map((row, r) => (
                      <tr key={row.size}>
                        <td className="font-bold">{row.size}</td>
                        {row.values.map((v, c) => (
                          <td key={c}><input aria-label={`${g.name} ${row.size} ${g.columns[c]}`} className="a-input min-h-[34px] w-24" value={v} onChange={(e) => setCell(g.id, r, c, e.target.value)} /></td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <TextInput className="mt-4" label="Note under the chart" value={g.note ?? ''} onChange={(e) => setGuides((gs) => gs?.map((x) => (x.id === g.id ? { ...x, note: e.target.value } : x)))} />
            </Card>
          ))}
        </div>
      )}
    </>
  );
};
