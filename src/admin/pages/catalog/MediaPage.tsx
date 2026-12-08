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
  const [uploading, setUploading] = useState(false);
  const [uploaded, setUploaded] = useState<string[]>([]);
  const upload = async (list: FileList | null) => {
    if (!list?.length) return;
    setUploading(true);
    try { for (const f of Array.from(list)) { const url = await adminApi.media.upload(f); setUploaded((u) => [url, ...u]); } toast({ text: 'Uploaded.' }); }
    catch (e) { toast({ text: e instanceof Error ? e.message : 'Upload failed.', tone: 'error' }); }
    finally { setUploading(false); }
  };
  const copy = (f: string) => { void navigator.clipboard?.writeText(f); toast({ text: 'Photo address copied.' }); };

  return (
    <>
      <PageHeader title="Media library" intro="Product photos in the shop. Copy a photo's address to use it on another product." actions={adminApi.media.canUpload ? (
        <label className="a-btn a-btn-dark cursor-pointer"><Upload className="h-4 w-4" /> {uploading ? 'Uploading…' : 'Upload photos'}
          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="sr-only" disabled={uploading} onChange={(e) => { void upload(e.target.files); e.target.value = ''; }} />
        </label>
      ) : <Btn variant="outline" disabled title="Needs the backend"><Upload className="h-4 w-4" /> Upload</Btn>} />
      <Notice>{adminApi.media.canUpload ? 'Uploaded photos appear at the top. Copy the address and add it to a product, or upload straight from the product page.' : 'Uploading needs file storage, which comes with the backend.'} Photos follow the shop's rules: products and flat-lays only, no people.</Notice>
      {uploaded.length > 0 && (
        <Card className="mb-4" title="Just uploaded" bodyClass="p-4">
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
            {uploaded.map((f) => (
              <li key={f} className="overflow-hidden rounded-btn border border-line bg-surface">
                <img src={f} alt="" className="aspect-square w-full object-cover" />
                <button className="a-btn a-btn-ghost w-full min-h-[32px] text-[0.8em]" onClick={() => copy(f)}><Copy className="h-3.5 w-3.5" /> Copy address</button>
              </li>
            ))}
          </ul>
        </Card>
      )}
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
