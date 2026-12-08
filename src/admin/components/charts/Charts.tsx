/** Small SVG charts in the shop's colours. Each has hover values and a table view, so nothing depends on colour alone. */
import { useId, useRef, useState, type ReactNode } from 'react';
import { cn } from '../../../lib/format';

const niceMax = (v: number) => {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
};
const compact = (n: number) => (n >= 1e5 ? `${(n / 1e5).toFixed(n >= 1e6 ? 0 : 1)}L` : n >= 1000 ? `${Math.round(n / 100) / 10}k` : String(Math.round(n)));

/** <details> table under a chart for screen readers and anyone who prefers numbers. */
export const TableView = ({ head, rows }: { head: string[]; rows: (string | number)[][] }) => (
  <details className="mt-3 text-[0.85em]">
    <summary className="cursor-pointer font-semibold text-muted hover:text-fg">Show as a table</summary>
    <div className="mt-2 max-h-64 overflow-auto rounded-btn border border-line">
      <table className="a-table">
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={j ? 'text-right tabular-nums' : ''}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  </details>
);

interface Point { label: string; value: number; sub?: string }

/** Area line over time with a crosshair tooltip. */
export const AreaChart = ({ points, format, height = 220, ariaLabel }: { points: Point[]; format: (n: number) => string; height?: number; ariaLabel: string }) => {
  const W = 640, H = height, L = 48, R = 12, T = 12, B = 26;
  const max = niceMax(Math.max(...points.map((p) => p.value)));
  const x = (i: number) => L + (i * (W - L - R)) / Math.max(1, points.length - 1);
  const y = (v: number) => T + (H - T - B) * (1 - v / max);
  const [hover, setHover] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const gid = useId().replace(/:/g, '');
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  const area = `${line} L${x(points.length - 1)},${y(0)} L${x(0)},${y(0)} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const labelEvery = Math.ceil(points.length / 7);

  const onMove = (e: React.PointerEvent) => {
    const r = svg.current?.getBoundingClientRect();
    if (!r) return;
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - L) / (W - L - R)) * (points.length - 1));
    setHover(Math.max(0, Math.min(points.length - 1, i)));
  };

  const h = hover !== null ? points[hover] : null;
  return (
    <div className="relative">
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-none select-none" role="img" aria-label={ariaLabel}
        onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
        <defs>
          <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--c1)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--c1)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="var(--grid)" strokeWidth={1} />
            <text x={L - 8} y={y(t) + 4} textAnchor="end" className="fill-muted text-[11px]">৳{compact(t)}</text>
          </g>
        ))}
        {points.map((p, i) => i % labelEvery === 0 && (
          <text key={p.label} x={x(i)} y={H - 6} textAnchor="middle" className="fill-muted text-[11px]">{p.label}</text>
        ))}
        <path d={area} fill={`url(#${gid})`} />
        <path d={line} fill="none" stroke="var(--c1)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {hover !== null && (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={T} y2={y(0)} stroke="rgb(var(--fg) / .35)" strokeDasharray="3 3" />
            <circle cx={x(hover)} cy={y(points[hover].value)} r={5} fill="var(--c1)" stroke="rgb(var(--surface-2))" strokeWidth={2} />
          </g>
        )}
      </svg>
      {h && hover !== null && (
        <div className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-btn border border-line bg-surface-2 px-3 py-2 text-[0.82em] shadow-e1"
          style={{ left: `${(x(hover) / W) * 100}%` }}>
          <p className="font-bold">{h.label}</p>
          <p className="tabular-nums">{format(h.value)}</p>
          {h.sub && <p className="text-muted">{h.sub}</p>}
        </div>
      )}
    </div>
  );
};

/** Ranked horizontal bars with the value written at the end. */
export const BarList = ({ items, format, sub }: { items: { label: string; value: number; note?: string }[]; format: (n: number) => string; sub?: ReactNode }) => {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-3.5">
      {items.map((it) => (
        <li key={it.label} title={`${it.label}: ${format(it.value)}`}>
          <div className="flex items-baseline justify-between gap-3 text-[0.9em]">
            <span className="truncate font-semibold">{it.label}</span>
            <span className="shrink-0 tabular-nums">{format(it.value)}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-fg/[0.07]">
            <div className="h-2 rounded-full" style={{ width: `${Math.max(2, (it.value / max) * 100)}%`, background: 'var(--c1)' }} />
          </div>
          {it.note && <p className="mt-1 text-[0.78em] text-muted">{it.note}</p>}
        </li>
      ))}
      {sub}
    </ul>
  );
};

/** Two-part stacked columns (e.g. half vs full sleeve per size) with a legend. */
export const StackedColumns = ({ data, series, ariaLabel }: { data: { label: string; a: number; b: number }[]; series: [string, string]; ariaLabel: string }) => {
  const max = niceMax(Math.max(1, ...data.map((d) => d.a + d.b)));
  const [hover, setHover] = useState<number | null>(null);
  return (
    <div>
      <div className="mb-3 flex gap-4 text-[0.82em]">
        {series.map((s, i) => (
          <span key={s} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: i ? 'var(--c2)' : 'var(--c1)' }} />{s}</span>
        ))}
      </div>
      <div className="flex h-40 items-end gap-3" role="img" aria-label={ariaLabel}>
        {data.map((d, i) => {
          const total = d.a + d.b;
          return (
            <div key={d.label} className="relative flex h-full flex-1 flex-col items-center justify-end" onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
              {hover === i && (
                <div className="absolute bottom-full z-10 mb-1 whitespace-nowrap rounded-btn border border-line bg-surface-2 px-2.5 py-1.5 text-[0.78em] shadow-e1">
                  <b>{d.label}</b> · {series[0]} {d.a} · {series[1]} {d.b}
                </div>
              )}
              <span className="mb-1 text-[0.78em] font-semibold tabular-nums">{total}</span>
              <div className="flex w-full max-w-[44px] flex-col gap-[2px]" style={{ height: `${(total / max) * 100}%` }}>
                {d.b > 0 && <div className="rounded-t-[4px]" style={{ flex: d.b, background: 'var(--c2)' }} />}
                {d.a > 0 && <div className={cn(d.b > 0 ? '' : 'rounded-t-[4px]')} style={{ flex: d.a, background: 'var(--c1)' }} />}
              </div>
              <span className="mt-1.5 text-[0.82em] font-bold">{d.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Split bar for a two-way share (Inside vs Outside Dhaka). */
export const SplitBar = ({ a, b }: { a: { label: string; value: number }; b: { label: string; value: number } }) => {
  const total = Math.max(1, a.value + b.value);
  const pa = Math.round((a.value / total) * 100);
  return (
    <div>
      <div className="flex h-3 gap-[2px] overflow-hidden rounded-full">
        <div style={{ width: `${pa}%`, background: 'var(--c1)' }} />
        <div style={{ width: `${100 - pa}%`, background: 'var(--c2)' }} />
      </div>
      <div className="mt-2 flex justify-between text-[0.85em]">
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: 'var(--c1)' }} />{a.label} <b className="tabular-nums">{pa}%</b></span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: 'var(--c2)' }} />{b.label} <b className="tabular-nums">{100 - pa}%</b></span>
      </div>
    </div>
  );
};
