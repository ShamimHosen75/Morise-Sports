import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '../../lib/format';
import { Empty, Loading } from './ui';

export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  /** Value used for sorting; the column is sortable when set. */
  sort?: (row: T) => string | number;
  align?: 'right' | 'left';
  /** Hide on narrow screens; the rest of the row stays readable. */
  hide?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const HIDE = { sm: 'hidden sm:table-cell', md: 'hidden md:table-cell', lg: 'hidden lg:table-cell', xl: 'hidden xl:table-cell' };

interface Props<T> {
  rows: T[] | undefined;
  columns: Column<T>[];
  rowKey: (row: T) => string;
  rowHref?: (row: T) => string;
  empty?: ReactNode;
  pageSize?: number;
  caption?: string;
}

/** Sortable, paginated table. Less important columns drop away on phones instead of side-scrolling. */
export const DataTable = <T,>({ rows, columns, rowKey, rowHref, empty = 'Nothing here yet.', pageSize = 25, caption }: Props<T>) => {
  const navigate = useNavigate();
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [page, setPage] = useState(0);

  const sorted = useMemo(() => {
    if (!rows || !sort) return rows ?? [];
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.sort) return rows;
    return [...rows].sort((a, b) => {
      const x = col.sort!(a), y = col.sort!(b);
      return (x < y ? -1 : x > y ? 1 : 0) * sort.dir;
    });
  }, [rows, sort, columns]);

  if (!rows) return <div className="p-5"><Loading /></div>;
  if (!rows.length) return <Empty>{empty}</Empty>;

  const pages = Math.ceil(sorted.length / pageSize);
  const p = Math.min(page, pages - 1);
  const shown = sorted.slice(p * pageSize, (p + 1) * pageSize);

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="a-table">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" className={cn(c.hide && HIDE[c.hide], c.align === 'right' && 'text-right', c.className)}
                  aria-sort={sort?.key === c.key ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}>
                  {c.sort ? (
                    <button className="inline-flex items-center gap-1 uppercase hover:text-fg" onClick={() => setSort((s) => ({ key: c.key, dir: s?.key === c.key && s.dir === 1 ? -1 : 1 }))}>
                      {c.header}
                      {sort?.key === c.key && (sort.dir === 1 ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />)}
                    </button>
                  ) : c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => {
              const href = rowHref?.(row);
              return (
                <tr key={rowKey(row)} className={cn(href && 'is-link')} onClick={href ? (e) => { if (!(e.target as HTMLElement).closest('a,button,input,select,label')) navigate(href); } : undefined}>
                  {columns.map((c) => (
                    <td key={c.key} className={cn(c.hide && HIDE[c.hide], c.align === 'right' && 'text-right tabular-nums', c.className)}>{c.cell(row)}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-[0.85em] text-muted">
          <span>{p * pageSize + 1}–{Math.min((p + 1) * pageSize, sorted.length)} of {sorted.length}</span>
          <div className="flex gap-2">
            <button className="a-btn a-btn-outline min-h-[32px]" disabled={p === 0} onClick={() => setPage(p - 1)}>Previous</button>
            <button className="a-btn a-btn-outline min-h-[32px]" disabled={p >= pages - 1} onClick={() => setPage(p + 1)}>Next</button>
          </div>
        </div>
      )}
    </div>
  );
};
