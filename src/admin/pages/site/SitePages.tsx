/** Storefront editor: text and switches for the shop's pages (the reference's "Frontend Editor"). */
import { useEffect, useState, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';
import { ArrowDown, ArrowUp, ExternalLink } from 'lucide-react';
import { PRODUCTS } from '../../../data/catalog';
import { useUi } from '../../../stores/ui';
import { adminApi, type SiteContent } from '../../services';
import { useAdminQuery, useMutate } from '../../hooks/useAdminQuery';
import { day } from '../../lib';
import { Btn, Card, Check, LinkRow, Loading, Notice, PageHeader, Pill, TextArea, TextInput } from '../../components/ui';

const LIVE_NOTE = 'Changes are saved in this preview. The shop starts reading them once the backend is connected.';

/** Loads site content, keeps a local draft and gives a Save button. */
const useSiteDraft = () => {
  const { data } = useAdminQuery(() => adminApi.site.get());
  const [draft, setDraft] = useState<SiteContent>();
  const { run, busy } = useMutate();
  const toast = useUi((s) => s.toast);
  useEffect(() => { if (data) setDraft(data); }, [data]);
  const save = () => draft && run(() => adminApi.site.save(draft)).then(() => toast({ text: 'Saved.' }));
  return { draft, setDraft, save, busy };
};

const EditorPage = ({ title, intro, view, children }: { title: string; intro: string; view?: string; children: (d: SiteContent, set: (d: SiteContent) => void) => ReactNode }) => {
  const { draft, setDraft, save, busy } = useSiteDraft();
  return (
    <>
      <PageHeader title={title} intro={intro} back={{ to: '/admin/site', label: 'All pages' }}
        actions={<>
          {view && <a href={view} target="_blank" rel="noopener noreferrer" className="a-btn a-btn-outline">View page <ExternalLink className="h-3.5 w-3.5" /></a>}
          <Btn busy={busy} onClick={() => void save()}>Save</Btn>
        </>} />
      <Notice>{LIVE_NOTE}</Notice>
      {!draft ? <Loading rows={5} /> : children(draft, setDraft)}
    </>
  );
};

export const AllPages = () => {
  const { data } = useAdminQuery(() => adminApi.site.get());
  return (
    <>
      <PageHeader title="Storefront editor" intro="Change the words, links and sections shoppers see, without touching code." />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <LinkRow to="/admin/site/header" title="Header & announcement" sub={data?.announcement.visible ? `“${data.announcement.text}”` : 'Announcement bar is off'} />
        <LinkRow to="/admin/site/home" title="Home page" sub="Hero jerseys and which sections show" />
        <LinkRow to="/admin/site/cards" title="Product cards" sub="Tags and quick add on product tiles" />
        <LinkRow to="/admin/site/about" title="About" sub="/about" />
        <LinkRow to="/admin/site/contact" title="Contact" sub="Phone, email, address and hours" right={<Pill tone="warn">To confirm</Pill>} />
        <LinkRow to="/admin/site/footer" title="Footer & social links" sub="Footer text, Facebook, Instagram, TikTok" />
        {data && (['privacy', 'returns', 'delivery', 'terms'] as const).map((k) => (
          <LinkRow key={k} to={`/admin/site/policy/${k}`} title={data.policies[k].title} sub={`Updated ${day(data.policies[k].updatedAt)}`} right={k === 'returns' || k === 'delivery' ? <Pill tone="warn">To confirm</Pill> : undefined} />
        ))}
      </div>
    </>
  );
};

export const HeaderEditor = () => (
  <EditorPage title="Header & announcement" intro="The thin bar above the header and what the header shows." view="/">
    {(d, set) => (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Announcement bar">
          <div className="space-y-4">
            <Check label="Show the announcement bar" checked={d.announcement.visible} onChange={(v) => set({ ...d, announcement: { ...d.announcement, visible: v } })} />
            <TextInput label="Text" maxLength={110} value={d.announcement.text} onChange={(e) => set({ ...d, announcement: { ...d.announcement, text: e.target.value } })} help={`${d.announcement.text.length}/110. Keep it to one line on phones.`} />
            <TextInput label="Link (optional)" value={d.announcement.link ?? ''} onChange={(e) => set({ ...d, announcement: { ...d.announcement, link: e.target.value } })} placeholder="/delivery" />
          </div>
          <div className="mt-4 rounded-btn bg-navy px-3 py-2 text-center text-[0.8em] font-semibold text-white">{d.announcement.text || 'Preview'}</div>
        </Card>
        <Card title="Header buttons">
          <div className="space-y-3">
            <Check label="Search" checked={d.header.showSearch} onChange={(v) => set({ ...d, header: { ...d.header, showSearch: v } })} />
            <Check label="Wishlist" checked={d.header.showWishlist} onChange={(v) => set({ ...d, header: { ...d.header, showWishlist: v } })} />
            <Check label="Light / dark theme switch" checked={d.header.showThemeToggle} onChange={(v) => set({ ...d, header: { ...d.header, showThemeToggle: v } })} help="Light stays the default for every visitor." />
          </div>
        </Card>
      </div>
    )}
  </EditorPage>
);

const move = <T,>(xs: T[], i: number, d: -1 | 1) => { const ys = [...xs]; const j = i + d; if (j < 0 || j >= ys.length) return xs; [ys[i], ys[j]] = [ys[j], ys[i]]; return ys; };
const HERO_OK = PRODUCTS.filter((p) => (p.gallery?.length ?? 0) >= 2);

export const HomeEditor = () => (
  <EditorPage title="Home page" intro="Pick the jerseys in the stadium hero and choose which sections show, in what order." view="/">
    {(d, set) => (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Hero jerseys" sub="Shown turning in the stadium hero. Each needs a front and a back photo.">
          <ol className="space-y-2">
            {d.home.heroProductIds.map((id, i) => {
              const p = PRODUCTS.find((x) => x.id === id);
              return (
                <li key={id} className="flex items-center gap-3 rounded-btn border border-line p-2">
                  {p?.photo && <img src={p.photo} alt="" className="h-10 w-10 rounded-btn object-cover" />}
                  <span className="flex-1 text-[0.9em] font-semibold">{p?.name ?? id}</span>
                  <button className="a-btn a-btn-ghost min-h-[30px] px-1.5" aria-label="Move up" onClick={() => set({ ...d, home: { ...d.home, heroProductIds: move(d.home.heroProductIds, i, -1) } })}><ArrowUp className="h-4 w-4" /></button>
                  <button className="a-btn a-btn-ghost min-h-[30px] px-1.5" aria-label="Move down" onClick={() => set({ ...d, home: { ...d.home, heroProductIds: move(d.home.heroProductIds, i, 1) } })}><ArrowDown className="h-4 w-4" /></button>
                  <button className="a-btn a-btn-ghost min-h-[30px] px-2 text-danger" disabled={d.home.heroProductIds.length <= 1} onClick={() => set({ ...d, home: { ...d.home, heroProductIds: d.home.heroProductIds.filter((x) => x !== id) } })}>Remove</button>
                </li>
              );
            })}
          </ol>
          <label htmlFor="hero-add" className="a-label mt-4">Add a jersey</label>
          <select id="hero-add" className="a-input" value="" onChange={(e) => e.target.value && set({ ...d, home: { ...d.home, heroProductIds: [...d.home.heroProductIds, e.target.value].slice(0, 6) } })}>
            <option value="">Choose…</option>
            {HERO_OK.filter((p) => !d.home.heroProductIds.includes(p.id)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <p className="a-help">Up to 6.</p>
        </Card>
        <Card title="Sections">
          <ol className="space-y-2">
            {d.home.sections.map((s, i) => (
              <li key={s.id} className="flex items-center gap-2 rounded-btn border border-line p-2.5">
                <Check label={s.label} checked={s.visible} disabled={s.id === 'hero'} onChange={(v) => set({ ...d, home: { ...d.home, sections: d.home.sections.map((x) => (x.id === s.id ? { ...x, visible: v } : x)) } })} />
                <span className="ml-auto flex">
                  <button className="a-btn a-btn-ghost min-h-[30px] px-1.5" aria-label={`Move ${s.label} up`} disabled={i <= 1} onClick={() => set({ ...d, home: { ...d.home, sections: move(d.home.sections, i, -1) } })}><ArrowUp className="h-4 w-4" /></button>
                  <button className="a-btn a-btn-ghost min-h-[30px] px-1.5" aria-label={`Move ${s.label} down`} disabled={i === 0} onClick={() => set({ ...d, home: { ...d.home, sections: move(d.home.sections, i, 1) } })}><ArrowDown className="h-4 w-4" /></button>
                </span>
              </li>
            ))}
          </ol>
          <p className="a-help">The stadium hero always comes first.</p>
        </Card>
      </div>
    )}
  </EditorPage>
);

export const ProductCardsEditor = () => (
  <EditorPage title="Product cards" intro="What each jersey tile shows in shop grids." view="/shop">
    {(d, set) => {
      const c = d.productCards;
      const upd = (k: keyof typeof c, v: boolean) => set({ ...d, productCards: { ...c, [k]: v } });
      return (
        <Card title="On every card">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Check label="Team name" checked={c.showTeam} onChange={(v) => upd('showTeam', v)} />
            <Check label="Edition tag (Player, Master, Fan)" checked={c.showEditionTag} onChange={(v) => upd('showEditionTag', v)} />
            <Check label="3D tag" checked={c.show3dTag} onChange={(v) => upd('show3dTag', v)} />
            <Check label="New tag" checked={c.showNewTag} onChange={(v) => upd('showNewTag', v)} />
            <Check label="Quick add size picker" checked={c.quickAdd} onChange={(v) => upd('quickAdd', v)} />
          </div>
        </Card>
      );
    }}
  </EditorPage>
);

export const AboutEditor = () => (
  <EditorPage title="About" intro="The story on the About page." view="/about">
    {(d, set) => (
      <Card>
        <div className="space-y-4">
          <TextInput label="Heading" value={d.about.title} onChange={(e) => set({ ...d, about: { ...d.about, title: e.target.value } })} />
          <TextArea label="Text" rows={10} value={d.about.body} onChange={(e) => set({ ...d, about: { ...d.about, body: e.target.value } })} />
        </div>
      </Card>
    )}
  </EditorPage>
);

export const ContactEditor = () => (
  <EditorPage title="Contact" intro="Contact details shown on the Contact page and footer. They are placeholders until the owner confirms them." view="/contact">
    {(d, set) => {
      const upd = (k: keyof SiteContent['contact'], v: string) => set({ ...d, contact: { ...d.contact, [k]: v } });
      return (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card title="Page text"><TextArea label="Intro" value={d.contact.intro} onChange={(e) => upd('intro', e.target.value)} /></Card>
          <Card title="Contact details">
            <div className="grid grid-cols-1 gap-4">
              <TextInput label="Phone" value={d.contact.phone} onChange={(e) => upd('phone', e.target.value)} help="The WhatsApp order number is set on the WhatsApp settings page." />
              <TextInput label="Email" type="email" value={d.contact.email} onChange={(e) => upd('email', e.target.value)} />
              <TextInput label="Address" value={d.contact.address} onChange={(e) => upd('address', e.target.value)} />
              <TextInput label="Opening hours" value={d.contact.hours} onChange={(e) => upd('hours', e.target.value)} />
            </div>
          </Card>
        </div>
      );
    }}
  </EditorPage>
);

export const PolicyEditor = () => {
  const { policy = 'privacy' } = useParams();
  const key = (['privacy', 'returns', 'delivery', 'terms'].includes(policy) ? policy : 'privacy') as keyof SiteContent['policies'];
  const view = { privacy: '/privacy', returns: '/returns', delivery: '/delivery', terms: '/terms' }[key];
  return (
    <EditorPage title="Policy" intro="Plain-language policy text. Keep it short and specific: shoppers read it before paying cash on delivery." view={view}>
      {(d, set) => (
        <Card title={d.policies[key].title} sub={`Last updated ${day(d.policies[key].updatedAt)}`}>
          <div className="space-y-4">
            <TextInput label="Title" value={d.policies[key].title} onChange={(e) => set({ ...d, policies: { ...d.policies, [key]: { ...d.policies[key], title: e.target.value, updatedAt: new Date().toISOString() } } })} />
            <TextArea label="Text" rows={14} value={d.policies[key].body} onChange={(e) => set({ ...d, policies: { ...d.policies, [key]: { ...d.policies[key], body: e.target.value, updatedAt: new Date().toISOString() } } })}
              help={key === 'returns' ? 'Remember: personalised jerseys can’t be returned unless faulty.' : undefined} />
          </div>
        </Card>
      )}
    </EditorPage>
  );
};

export const FooterEditor = () => (
  <EditorPage title="Footer & social links" intro="Footer text and the social icons at the bottom of every page." view="/">
    {(d, set) => (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Footer text"><TextArea label="Text" rows={3} value={d.footer.text} onChange={(e) => set({ ...d, footer: { text: e.target.value } })} /></Card>
        <Card title="Social links" sub="Only filled-in links show as icons.">
          <div className="grid grid-cols-1 gap-4">
            {(Object.keys(d.socials) as (keyof SiteContent['socials'])[]).map((k) => (
              <TextInput key={k} label={k === 'x' ? 'X (Twitter)' : k[0].toUpperCase() + k.slice(1)} type="url" placeholder={`https://${k === 'x' ? 'x' : k}.com/morisesports`}
                value={d.socials[k]} onChange={(e) => set({ ...d, socials: { ...d.socials, [k]: e.target.value } })} />
            ))}
          </div>
        </Card>
      </div>
    )}
  </EditorPage>
);
