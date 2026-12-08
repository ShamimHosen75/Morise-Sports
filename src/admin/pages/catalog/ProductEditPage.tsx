import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ExternalLink, Sparkles, Trash2, Upload } from 'lucide-react';
import { EDITION_LABEL, TEAMS } from '../../../data/catalog';
import { useUi } from '../../../stores/ui';
import type { Edition, KitType, Sleeve, Sport } from '../../../types';
import { adminApi, type AdminProduct } from '../../services';
import { useAdminQuery, useMutate } from '../../hooks/useAdminQuery';
import { isConnected } from '../../components/integration';
import { Btn, Card, Check, ConfirmDialog, Empty, Loading, PageHeader, Pill, Select, SplitLayout, TextArea, TextInput } from '../../components/ui';

const ADULT = ['S', 'M', 'L', 'XL', 'XXL'];
const KIDS = ['4–5Y', '6–7Y', '8–9Y', '10–11Y', '12–13Y'];

const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\w\s/-]/g, '').replace(/[\s/]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');

const blank = (): Omit<AdminProduct, 'id'> => ({
  slug: '', name: '', type: 'jersey', sport: 'football', price: 0, priceToConfirm: false, status: 'draft',
  sizes: ADULT.map((label) => ({ label, inStock: true })), sleeves: ['half'], fullSleeveFee: 100, customizable: true, has3D: false, isNew: true,
  gallery: [], description: '', edition: 'fan', kit: 'home', season: '26/27',
});

export const ProductEditPage = () => {
  const { id } = useParams();
  const isNew = !id;
  const navigate = useNavigate();
  const toast = useUi((s) => s.toast);
  const { data: existing, loading } = useAdminQuery(() => (id ? adminApi.products.get(id) : Promise.resolve(undefined)), [id]);
  const { data: integrations } = useAdminQuery(() => adminApi.integrations.all());
  const [p, setP] = useState<Omit<AdminProduct, 'id'>>(blank);
  const [photoUrl, setPhotoUrl] = useState('');
  const [askDelete, setAskDelete] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { run, busy } = useMutate();

  useEffect(() => { if (existing) setP(existing); else if (isNew) setP(blank()); }, [existing, isNew]);
  if (!isNew && loading) return <Loading rows={8} />;
  if (!isNew && !existing) return <Empty><p className="font-bold text-fg">Product not found.</p><Link to="/admin/products" className="text-link underline">All products</Link></Empty>;

  const set = <K extends keyof AdminProduct>(k: K, v: AdminProduct[K]) => setP((x) => ({ ...x, [k]: v }));
  const sizeSet = p.sizes.some((s) => KIDS.includes(s.label)) ? 'kids' : p.sizes.length === 1 ? 'one' : 'adult';
  const setSizeSet = (k: string) => set('sizes', (k === 'kids' ? KIDS : k === 'one' ? ['One size'] : ADULT).map((label) => ({ label, inStock: true })));
  const toggleSleeve = (s: Sleeve, on: boolean) => set('sleeves', on ? [...new Set([...p.sleeves, s])] : p.sleeves.filter((x) => x !== s));
  const team = TEAMS.find((t) => t.slug === p.team);
  const aiReady = isConnected(integrations?.ai);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!p.name.trim()) errs.name = 'Give the product a name.';
    if (!(p.price > 0)) errs.price = 'Set a price in taka.';
    if (p.regularPrice !== undefined && p.regularPrice <= p.price) errs.regularPrice = 'The regular price must be higher than the price, or leave it empty.';
    if (!p.sizes.length) errs.sizes = 'Pick at least one size.';
    if (p.status === 'active' && !p.photo) errs.photo = 'Products need a photo before they go on the shop.';
    setErrors(errs);
    if (Object.keys(errs).length) { toast({ text: 'Fix the highlighted fields.', tone: 'error' }); return; }
    const data = { ...p, slug: p.slug || slugify(p.name), league: team?.league };
    if (isNew) {
      const created = await run(() => adminApi.products.create(data));
      toast({ text: `${data.name} added as ${data.status === 'active' ? 'live' : 'a draft'}.` });
      if (created) navigate(`/admin/products/${created.id}`, { replace: true });
    } else {
      await run(() => adminApi.products.update(id!, data));
      toast({ text: 'Product saved.' });
    }
  };

  const [uploading, setUploading] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      for (const file of Array.from(files)) {
        const url = await adminApi.media.upload(file);
        setP((x) => ({ ...x, gallery: [...x.gallery, url], photo: x.photo ?? url }));
      }
    } catch (e) { toast({ text: e instanceof Error ? e.message : 'Upload failed.', tone: 'error' }); }
    finally { setUploading(false); }
  };
  const writeWithAi = async () => {
    setAiBusy(true);
    try {
      const context = [p.name, p.edition && EDITION_LABEL[p.edition], team?.name, p.kit && `${p.kit} kit`, p.season && `season ${p.season}`,
        p.customizable && 'name and number printing available', p.sleeves.length && `sleeves: ${p.sleeves.join(', ')}`].filter(Boolean).join('; ');
      set('description', await adminApi.ai.write('description', context));
    } catch (e) { toast({ text: e instanceof Error ? e.message : 'AI could not write this.', tone: 'error' }); }
    finally { setAiBusy(false); }
  };
  const addPhoto = () => {
    const url = photoUrl.trim();
    if (!url) return;
    const gallery = [...p.gallery, url];
    setP((x) => ({ ...x, gallery, photo: x.photo ?? url }));
    setPhotoUrl('');
  };

  return (
    <form onSubmit={(e) => void submit(e)} noValidate>
      <PageHeader title={isNew ? 'Add product' : p.name || 'Product'} back={{ to: '/admin/products', label: 'All products' }}
        status={!isNew && <Pill tone={p.status === 'active' ? 'ok' : p.status === 'draft' ? 'warn' : 'muted'}>{p.status === 'active' ? 'On the shop' : p.status === 'draft' ? 'Draft' : 'Hidden'}</Pill>}
        actions={<>
          {!isNew && p.status === 'active' && !existing?.createdInAdmin && <a href={`/product/${p.slug}`} target="_blank" rel="noopener noreferrer" className="a-btn a-btn-outline">View on shop <ExternalLink className="h-3.5 w-3.5" /></a>}
          {!isNew && <Btn type="button" variant="outline" className="text-danger" onClick={() => setAskDelete(true)}><Trash2 className="h-4 w-4" /> Delete</Btn>}
          <Btn busy={busy}>{isNew ? 'Add product' : 'Save'}</Btn>
        </>} />
      <ConfirmDialog open={askDelete} title={`Delete ${p.name || 'this product'}?`} busy={busy} confirmLabel="Delete product"
        body={<>It is removed from the product list, the stock counts and the inventory. Past orders keep their details.</>}
        onCancel={() => setAskDelete(false)}
        onConfirm={() => void (async () => { await run(() => adminApi.products.remove(id!)); toast({ text: `${p.name} deleted.` }); navigate('/admin/products', { replace: true }); })()} />
      <SplitLayout
        main={<>
          <Card title="Basics">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <TextInput className="md:col-span-2" label="Name" value={p.name} onChange={(e) => set('name', e.target.value)} placeholder="Real Madrid Home Player Version 26/27" aria-invalid={Boolean(errors.name)} help={errors.name && <span className="text-danger">{errors.name}</span>} />
              <Select label="Sport" value={p.sport} onChange={(e) => set('sport', e.target.value as Sport)} options={[{ value: 'football', label: 'Football' }, { value: 'cricket', label: 'Cricket' }, { value: 'training', label: 'Training' }, { value: 'accessories', label: 'Accessories' }]} />
              <Select label="Type" value={p.type} onChange={(e) => set('type', e.target.value)} options={['jersey', 'shorts', 'socks', 'tracksuit', 'ball', 'bag', 'bottle', 'cap', 'shin-guards', 'bat'].map((t) => ({ value: t, label: t[0].toUpperCase() + t.slice(1).replace('-', ' ') }))} />
              <Select label="Team" value={p.team ?? ''} onChange={(e) => set('team', e.target.value || undefined)}
                options={[{ value: '', label: 'No team' }, ...TEAMS.map((t) => ({ value: t.slug, label: `${t.name}${t.league ? ` · ${t.league}` : ''}` }))]} help={team && `League: ${team.league ?? 'National team'}`} />
              <Select label="Edition" value={p.edition ?? ''} onChange={(e) => set('edition', (e.target.value || undefined) as Edition | undefined)}
                options={[{ value: '', label: 'None' }, ...Object.entries(EDITION_LABEL).map(([value, label]) => ({ value, label }))]} />
              <Select label="Kit" value={p.kit ?? ''} onChange={(e) => set('kit', (e.target.value || undefined) as KitType | undefined)}
                options={[{ value: '', label: 'None' }, { value: 'home', label: 'Home' }, { value: 'away', label: 'Away' }, { value: 'third', label: 'Third' }, { value: 'special', label: 'Special' }]} />
              <TextInput label="Season" value={p.season ?? ''} onChange={(e) => set('season', e.target.value)} placeholder="26/27" />
            </div>
          </Card>

          <Card title="Description" action={
            <button type="button" className="a-btn a-btn-outline" disabled={!aiReady || aiBusy} title={aiReady ? '' : 'Connect AI automation first'}
              onClick={() => void writeWithAi()}>
              <Sparkles className="h-4 w-4" /> {aiBusy ? 'Writing…' : 'Write with AI'}
            </button>}>
            <TextArea label="Shown on the product page" rows={5} value={p.description} onChange={(e) => set('description', e.target.value)} help={!aiReady && <>“Write with AI” turns on once <Link to="/admin/integrations/ai" className="text-link underline">AI automation</Link> is connected.</>} />
          </Card>

          <Card title="Photos" sub="Front first, then back and close-ups. The back photo is what lets the customizer show this jersey.">
            {errors.photo && <p className="mb-3 text-[0.88em] font-semibold text-danger">{errors.photo}</p>}
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
              {p.gallery.map((g, i) => (
                <figure key={g + i} className="group relative overflow-hidden rounded-btn border border-line bg-surface">
                  <img src={g} alt={`Photo ${i + 1}`} className="aspect-square w-full object-cover" loading="lazy" />
                  {g === p.photo && <span className="absolute left-1 top-1"><Pill tone="brand">Main</Pill></span>}
                  <div className="absolute inset-x-1 bottom-1 flex justify-between opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
                    <button type="button" className="a-btn a-btn-outline min-h-[28px] px-2 text-[0.75em]" onClick={() => set('photo', g)}>Main</button>
                    <button type="button" className="a-btn a-btn-outline min-h-[28px] px-2" aria-label={`Remove photo ${i + 1}`}
                      onClick={() => setP((x) => { const gallery = x.gallery.filter((_, j) => j !== i); return { ...x, gallery, photo: x.photo === g ? gallery[0] : x.photo }; })}><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                </figure>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <label htmlFor="photo-url" className="sr-only">Photo address</label>
              <input id="photo-url" className="a-input" placeholder="/products/kits/real-madrid-home-1.webp or pick from the Media library" value={photoUrl} onChange={(e) => setPhotoUrl(e.target.value)} />
              <Btn type="button" variant="outline" onClick={addPhoto}>Add</Btn>
            </div>
            {adminApi.media.canUpload ? (
              <label className="a-btn a-btn-outline mt-3 cursor-pointer">
                <Upload className="h-4 w-4" /> {uploading ? 'Uploading…' : 'Upload photos'}
                <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="sr-only" disabled={uploading} onChange={(e) => { void upload(e.target.files); e.target.value = ''; }} />
              </label>
            ) : <p className="a-help">Uploading new photos needs file storage, which comes with the backend. For now, add photos already in the shop.</p>}
            {adminApi.media.canUpload && <p className="a-help">JPG, PNG or WebP up to 5 MB. Square photos on a plain background look best. No people.</p>}
          </Card>
        </>}
        side={<>
          <Card title="Status">
            <Select label="Where it shows" value={p.status} onChange={(e) => set('status', e.target.value as AdminProduct['status'])}
              options={[{ value: 'active', label: 'On the shop' }, { value: 'draft', label: 'Draft (not shown)' }, { value: 'hidden', label: 'Hidden' }]} />
            <div className="mt-4 space-y-3">
              <Check label="Mark as New" checked={p.isNew} onChange={(v) => set('isNew', v)} />
              <Check label="Name & number printing" help="Shows the customizer on this jersey." checked={p.customizable} onChange={(v) => set('customizable', v)} />
              <Check label="3D view" checked={p.has3D} onChange={(v) => set('has3D', v)} />
            </div>
          </Card>
          <Card title="Price">
            <div className="space-y-4">
              <TextInput label="Price, ৳" type="number" min={0} value={p.price || ''} onChange={(e) => set('price', Number(e.target.value))} aria-invalid={Boolean(errors.price)} help={errors.price && <span className="text-danger">{errors.price}</span>} />
              <TextInput label="Regular price, ৳ (optional)" type="number" min={0} value={p.regularPrice ?? ''} onChange={(e) => set('regularPrice', e.target.value ? Number(e.target.value) : undefined)}
                help={errors.regularPrice ? <span className="text-danger">{errors.regularPrice}</span> : 'Only if there is a real regular price. Never invented to show a discount.'} />
              <Check label="Price still to be confirmed" help="The shop shows a “To be confirmed” tag." checked={p.priceToConfirm} onChange={(v) => set('priceToConfirm', v)} />
            </div>
          </Card>
          <Card title="Sizes & sleeves">
            <Select label="Size set" value={sizeSet} onChange={(e) => setSizeSet(e.target.value)} options={[{ value: 'adult', label: 'Adult S–XXL' }, { value: 'kids', label: 'Kids 4–13Y' }, { value: 'one', label: 'One size' }]} />
            {errors.sizes && <p className="mt-1 text-[0.85em] text-danger">{errors.sizes}</p>}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {p.sizes.map((s, i) => (
                <button key={s.label} type="button" aria-pressed={s.inStock} onClick={() => set('sizes', p.sizes.map((x, j) => (j === i ? { ...x, inStock: !x.inStock } : x)))}
                  className={`a-pill min-h-[30px] px-3 ${s.inStock ? 'border-navy bg-navy text-white dark:border-lime dark:bg-lime dark:text-navy' : 'border-line text-muted line-through'}`}>{s.label}</button>
              ))}
            </div>
            <p className="a-help">Tap a size to mark it sold out. Exact counts are on <Link to="/admin/inventory" className="text-link underline">Inventory</Link>.</p>
            {p.type === 'jersey' && (
              <div className="mt-4 space-y-3 border-t border-line pt-4">
                <Check label="Half sleeve" checked={p.sleeves.includes('half')} onChange={(v) => toggleSleeve('half', v)} />
                <Check label="Full sleeve" checked={p.sleeves.includes('full')} onChange={(v) => toggleSleeve('full', v)} />
                {p.sleeves.includes('full') && <TextInput label="Full sleeve extra, ৳" type="number" min={0} value={p.fullSleeveFee ?? 0} onChange={(e) => set('fullSleeveFee', Number(e.target.value))} />}
              </div>
            )}
          </Card>
          <Card title="Kit family">
            <TextInput label="Family id" value={p.variantGroup ?? ''} onChange={(e) => set('variantGroup', e.target.value || undefined)} placeholder="real-madrid-player-26-27"
              help="Home, Away and Third kits with the same id get a kit switcher on the product page." />
          </Card>
        </>}
      />
    </form>
  );
};
