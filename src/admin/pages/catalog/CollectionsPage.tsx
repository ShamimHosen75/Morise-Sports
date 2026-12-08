import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, ExternalLink } from 'lucide-react';
import { COLLECTIONS } from '../../../data/collections';
import { PRODUCTS } from '../../../data/catalog';
import { useUi } from '../../../stores/ui';
import { adminApi, type MenuItem } from '../../services';
import { useAdminQuery, useMutate } from '../../hooks/useAdminQuery';
import { Btn, Card, Check, Loading, PageHeader, Pill } from '../../components/ui';

const move = <T,>(xs: T[], i: number, d: -1 | 1) => { const ys = [...xs]; const j = i + d; if (j < 0 || j >= ys.length) return xs; [ys[i], ys[j]] = [ys[j], ys[i]]; return ys; };

/** Collections are saved filters over the catalogue; the menu decides which appear in the header. */
export const CollectionsPage = () => {
  const { data } = useAdminQuery(() => adminApi.menu.get());
  const [menu, setMenu] = useState<MenuItem[]>();
  const { run, busy } = useMutate();
  const toast = useUi((s) => s.toast);
  useEffect(() => { if (data) setMenu(data); }, [data]);

  return (
    <>
      <PageHeader title="Collections & menu" intro="Collections group jerseys automatically (by league, edition, team type and more). The menu is what shoppers see in the header."
        actions={menu && <Btn busy={busy} onClick={() => void run(() => adminApi.menu.save(menu)).then(() => toast({ text: 'Menu saved.' }))}>Save menu</Btn>} />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
        <Card title="Collections" sub={`${COLLECTIONS.length} live collections. A collection with no products is hidden automatically.`} bodyClass="p-0">
          <ul>
            {COLLECTIONS.map((c) => {
              const n = PRODUCTS.filter(c.match).length;
              return (
                <li key={c.slug} className="flex items-center gap-3 border-b border-line px-5 py-3 last:border-0">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{c.title} <span className="a-eyebrow ml-1">{c.eyebrow}</span></p>
                    <p className="truncate text-[0.84em] text-muted">{c.blurb}</p>
                  </div>
                  <Pill>{n} products</Pill>
                  <a href={c.slug === 'shop' ? '/shop' : `/c/${c.slug}`} target="_blank" rel="noopener noreferrer" className="a-btn a-btn-ghost" aria-label={`Open ${c.title} on the shop`}><ExternalLink className="h-4 w-4" /></a>
                </li>
              );
            })}
          </ul>
        </Card>
        <Card title="Header menu" sub="Reorder or hide items. Changes apply when the backend is connected.">
          {!menu ? <Loading /> : (
            <ol className="space-y-3">
              {menu.map((m, i) => (
                <li key={m.id} className="rounded-btn border border-line p-3">
                  <div className="flex items-center gap-2">
                    <Check label={<span className="font-bold">{m.label}</span>} checked={m.visible} onChange={(v) => setMenu(menu.map((x) => (x.id === m.id ? { ...x, visible: v } : x)))} />
                    <span className="ml-auto flex">
                      <button className="a-btn a-btn-ghost min-h-[30px] px-1.5" aria-label={`Move ${m.label} up`} onClick={() => setMenu(move(menu, i, -1))}><ArrowUp className="h-4 w-4" /></button>
                      <button className="a-btn a-btn-ghost min-h-[30px] px-1.5" aria-label={`Move ${m.label} down`} onClick={() => setMenu(move(menu, i, 1))}><ArrowDown className="h-4 w-4" /></button>
                    </span>
                  </div>
                  {m.children.length > 0 && (
                    <ul className="ml-6 mt-2 space-y-1.5 border-l border-line pl-3">
                      {m.children.map((c) => (
                        <li key={c.id}><Check label={<span className="font-normal">{c.label} <span className="text-[0.85em] text-muted">{c.to}</span></span>} checked={c.visible}
                          onChange={(v) => setMenu(menu.map((x) => (x.id === m.id ? { ...x, children: x.children.map((y) => (y.id === c.id ? { ...y, visible: v } : y)) } : x)))} /></li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>
    </>
  );
};
