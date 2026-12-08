import { useState } from 'react';
import { MessageCircle, Sparkles } from 'lucide-react';
import { whatsappUrl } from '../../../lib/whatsapp';
import { useUi } from '../../../stores/ui';
import { cn } from '../../../lib/format';
import { adminApi, type InboxMessage } from '../../services';
import { useAdminQuery, useMutate } from '../../hooks/useAdminQuery';
import { ago } from '../../lib';
import { isConnected } from '../../components/integration';
import { Btn, Card, Empty, FilterTabs, Loading, PageHeader, Pill } from '../../components/ui';

const TOPIC: Record<InboxMessage['topic'], string> = { size: 'Size', delivery: 'Delivery', print: 'Printing', stock: 'Stock', order: 'Order', other: 'Other' };
const CHANNEL: Record<InboxMessage['channel'], string> = { whatsapp: 'WhatsApp', 'contact-form': 'Contact form', messenger: 'Messenger' };

const SUGGEST: Record<InboxMessage['topic'], string> = {
  size: 'Thanks for asking! For your height and weight we suggest {size}. Player Version runs slim, so size up if you like a looser fit. Size guide: /guides/size',
  delivery: 'Inside Dhaka 1–2 days, outside Dhaka 2–4 days, Cash on Delivery everywhere. Printed jerseys need 2 extra days.',
  print: 'Yes! Name up to 12 letters and a number 0–99, heat-pressed. Wash inside out in cold water and it lasts. We send a preview before printing.',
  stock: 'Let me check that size for you and get back in a few minutes.',
  order: 'Thanks! Please send your order number (MS-…) and we will check it right away.',
  other: 'Thanks for your message! We will get back to you shortly.',
};

export const MessagesPage = () => {
  const { data } = useAdminQuery(() => adminApi.messages.list());
  const { data: integrations } = useAdminQuery(() => adminApi.integrations.all());
  const [filter, setFilter] = useState<'all' | 'unread' | 'unreplied'>('unreplied');
  const [open, setOpen] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const { run } = useMutate();
  const rows = data?.filter((m) => filter === 'all' || (filter === 'unread' ? !m.read : !m.replied));
  const current = data?.find((m) => m.id === open);
  const aiOn = isConnected(integrations?.ai);
  const [drafting, setDrafting] = useState(false);
  const toast = useUi((s) => s.toast);
  const draft = async (m: InboxMessage) => {
    setDrafting(true);
    try { setReply(await adminApi.ai.write('reply', `Customer ${m.name} asked about ${m.topic}: ${m.text}`)); }
    catch (e) { toast({ text: e instanceof Error ? e.message : 'AI could not draft a reply.', tone: 'error' }); }
    finally { setDrafting(false); }
  };

  const select = (m: InboxMessage) => { setOpen(m.id); setReply(''); if (!m.read) void run(() => adminApi.messages.markRead(m.id)); };
  const send = () => {
    if (!current || !current.phone) return;
    const url = whatsappUrl(reply, '88' + current.phone.replace(/\D/g, ''));
    if (url) window.open(url, '_blank', 'noopener');
    void run(() => adminApi.messages.markReplied(current.id));
  };

  return (
    <>
      <PageHeader title="Messages" intro="Questions from WhatsApp, Messenger and the contact form in one place. Most are about sizes, printing and delivery." />
      <FilterTabs value={filter} onChange={setFilter} options={[
        { value: 'unreplied', label: 'Needs a reply', count: data?.filter((m) => !m.replied).length },
        { value: 'unread', label: 'Unread', count: data?.filter((m) => !m.read).length },
        { value: 'all', label: 'All', count: data?.length },
      ]} />
      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <Card bodyClass="p-0">
          {!rows ? <div className="p-5"><Loading /></div> : !rows.length ? <Empty>All caught up.</Empty> : (
            <ul>
              {rows.map((m) => (
                <li key={m.id}>
                  <button onClick={() => select(m)} className={cn('flex w-full gap-3 border-b border-line px-5 py-3 text-left hover:bg-fg/[0.03]', open === m.id && 'bg-fg/[0.05]')}>
                    <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', m.read ? 'bg-transparent' : 'bg-link')} aria-label={m.read ? undefined : 'Unread'} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2"><b className="truncate">{m.name}</b><span className="shrink-0 text-[0.78em] text-muted">{ago(m.createdAt)}</span></span>
                      <span className="mt-0.5 block truncate text-[0.88em] text-muted">{m.text}</span>
                      <span className="mt-1 flex gap-1.5"><Pill>{CHANNEL[m.channel]}</Pill><Pill tone="info">{TOPIC[m.topic]}</Pill>{m.replied && <Pill tone="ok">Replied</Pill>}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title={current ? current.name : 'Pick a message'} sub={current ? `${CHANNEL[current.channel]} · ${current.phone ?? ''} · ${ago(current.createdAt)}` : undefined}>
          {!current ? <Empty>Choose a message on the left to read and reply.</Empty> : (
            <>
              <p className="rounded-card bg-surface p-4 leading-relaxed">{current.text}</p>
              <label htmlFor="reply" className="a-label mt-5">Reply</label>
              <textarea id="reply" rows={5} className="a-input" value={reply} onChange={(e) => setReply(e.target.value)} />
              <div className="mt-3 flex flex-wrap gap-2">
                <Btn variant="outline" onClick={() => setReply(SUGGEST[current.topic].replace('{size}', 'L'))}>Use a saved answer</Btn>
                <Btn variant="outline" busy={drafting} disabled={!aiOn} title={aiOn ? '' : 'Connect AI automation first'} onClick={() => void draft(current)}><Sparkles className="h-4 w-4" /> Draft with AI</Btn>
                <Btn variant="primary" className="ml-auto" disabled={!reply.trim() || !current.phone} onClick={send}><MessageCircle className="h-4 w-4" /> Send on WhatsApp</Btn>
              </div>
              <p className="a-help mt-2">Opens WhatsApp with your reply filled in. Drafts are always shown to you before sending.</p>
            </>
          )}
        </Card>
      </div>
    </>
  );
};
