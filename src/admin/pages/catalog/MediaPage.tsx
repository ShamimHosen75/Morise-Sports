import { useMemo, useState } from 'react';
import { Copy, Upload } from 'lucide-react';
import { useUi } from '../../../stores/ui';
import { adminApi } from '../../services';
import { useAdminQuery } from '../../hooks/useAdminQuery';
import { Btn, Card, Loading, Notice, PageHeader, Pill, SearchBox } from '../../components/ui';

/** Every product photo already in the shop, with where it's used. */
export const MediaPage = () => {
  const { data } = useAdminQuery(() => adminApi.products.list());
  const [q, setQ] = useState('');
  const toast = useUi((s) => s.toast);
  const files = useMemo(() => {
    if (!data) return undefined;
    const map = new Map<string, string[]>();
    data.forEach((p) => p.gallery.concat(p.photo ? [p.photo] : []).forEach((f) => map.set(f, [...new Set([...(map.get(f) ?? []), p.name])])));
    const s = q.trim().toLowerCase();
    return [...map.entries()].filter(([f, used]) => !s || f.toLowerCase().includes(s) || used.some((u) => u.toLowerCase().includes(s)));
  }, [data, q]);
  const copy = (f: string) => { void navigator.clipboard?.writeText(f); toast({ text: 'Photo address copied.' }); };

  return (
    <>
      <PageHeader title="Media library" intro="Product photos in the shop. Copy a photo's address to use it on another product." actions={<Btn variant="outline" disabled title="Needs file storage (backend)"><Upload className="h-4 w-4" /> Upload</Btn>} />
      <Notice>Uploading needs file storage, which comes with the backend. Photos follow the shop's rules: products and flat-lays only, no people.</Notice>
      <SearchBox className="mb-4 w-full sm:w-80" value={q} onChange={setQ} placeholder="Search by team or file name" />
      <Card bodyClass="p-4">
        {!files ? <Loading /> : (
          <>
            <p className="mb-3 text-[0.85em] text-muted">{files.length} photos</p>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
              {files.slice(0, 120).map(([f, used]) => (
                <li key={f} className="overflow-hidden rounded-btn border border-line bg-surface">
                  <img src={f} alt={used[0]} className="aspect-square w-full object-cover" loading="lazy" />
                  <div className="p-2">
                    <p className="truncate text-[0.75em] font-semibold" title={used.join(', ')}>{used[0]}</p>
                    <div className="mt-1 flex items-center justify-between gap-1">
                      <Pill>{used.length > 1 ? `${used.length} products` : f.split('.').pop()?.toUpperCase()}</Pill>
                      <button className="a-btn a-btn-ghost min-h-[28px] px-1.5" onClick={() => copy(f)} aria-label={`Copy address of ${f}`}><Copy className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </>
  );
};
