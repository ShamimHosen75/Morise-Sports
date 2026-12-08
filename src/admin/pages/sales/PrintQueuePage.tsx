import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { adminApi, type PrintStage } from '../../services';
import { useAdminQuery, useMutate } from '../../hooks/useAdminQuery';
import { ago, PRINT_LABEL } from '../../lib';
import { Empty, Loading, PageHeader, Pill } from '../../components/ui';

const STAGES: PrintStage[] = ['todo', 'printing', 'qc', 'done'];
const HELP: Record<PrintStage, string> = {
  todo: 'Confirmed orders waiting for the heat press',
  printing: 'On the press now',
  qc: 'Check spelling, number, colour and placement',
  done: 'Ready to pack',
};

/** Name and number printing board. Only confirmed (not cancelled) orders appear. */
export const PrintQueuePage = () => {
  const { data } = useAdminQuery(() => adminApi.orders.list({ printOnly: true }));
  const { run } = useMutate();
  const jobs = data
    ?.filter((o) => !['requested', 'cancelled', 'returned'].includes(o.status))
    .flatMap((o) => o.lines.map((l, i) => ({ o, l, i })).filter((x) => x.l.customization))
    // Finished jobs from delivered orders are history; keep the Done column to the last few days.
    .filter((x) => x.l.printStage !== 'done' || ['confirmed', 'printing', 'packed'].includes(x.o.status));

  return (
    <>
      <PageHeader title="Print queue" intro="Every jersey with a name, number or badge to print. Move each job along as it goes through the press and quality check. Printing is not offered on unconfirmed orders." />
      {!jobs ? <Loading rows={6} /> : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {STAGES.map((stage) => {
            const list = jobs.filter((j) => (j.l.printStage ?? 'todo') === stage);
            return (
              <section key={stage} className="flex flex-col rounded-card border border-line bg-bg" aria-labelledby={`stage-${stage}`}>
                <header className="border-b border-line px-4 py-3">
                  <h2 id={`stage-${stage}`} className="flex items-center justify-between font-body text-[1em] font-bold normal-case">
                    {PRINT_LABEL[stage]} <Pill>{list.length}</Pill>
                  </h2>
                  <p className="text-[0.8em] text-muted">{HELP[stage]}</p>
                </header>
                <ul className="flex-1 space-y-2.5 p-3">
                  {!list.length && <li><Empty>Nothing here.</Empty></li>}
                  {list.map(({ o, l, i }) => {
                    const c = l.customization!;
                    const idx = STAGES.indexOf(stage);
                    return (
                      <li key={o.id + i} className="rounded-btn border border-line bg-surface-2 p-3">
                        <div className="flex items-start justify-between gap-2">
                          <Link to={`/admin/orders/${o.id}`} className="text-[0.85em] font-bold text-link hover:underline">{o.number}</Link>
                          <span className="text-[0.75em] text-muted">{ago(o.createdAt)}</span>
                        </div>
                        <div className="mt-2 rounded-btn bg-navy px-3 py-2 text-center font-display text-[1.6em] font-extrabold uppercase leading-none text-white">
                          {c.name || <span className="text-white/40">no name</span>} <span className="text-lime">{c.number}</span>
                        </div>
                        <p className="mt-2 text-[0.82em] font-semibold">{l.name}</p>
                        <p className="text-[0.78em] text-muted">Size {l.size}{l.sleeve === 'full' ? ' · full sleeve' : ''} · {c.font} · {c.color}{c.badge ? ` · ${c.badge} badge` : ''}</p>
                        <div className="mt-2 flex justify-between">
                          <button className="a-btn a-btn-ghost min-h-[30px] px-2 text-[0.8em]" disabled={idx === 0} onClick={() => void run(() => adminApi.orders.setPrintStage(o.id, i, STAGES[idx - 1]))} aria-label={`Move ${o.number} back to ${PRINT_LABEL[STAGES[Math.max(0, idx - 1)]]}`}>
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                          {idx < STAGES.length - 1 && (
                            <button className="a-btn a-btn-outline min-h-[30px] px-2.5 text-[0.8em]" onClick={() => void run(() => adminApi.orders.setPrintStage(o.id, i, STAGES[idx + 1]))}>
                              {PRINT_LABEL[STAGES[idx + 1]]} <ChevronRight className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
};
