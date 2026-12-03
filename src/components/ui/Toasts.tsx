import { Link } from 'react-router-dom';
import { X, Check, AlertCircle } from 'lucide-react';
import { useUi } from '../../stores/ui';

export const Toasts = () => {
  const toasts = useUi((s) => s.toasts);
  const dismiss = useUi((s) => s.dismiss);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[70] flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:items-end lg:px-6">
      {toasts.map((t) => (
        <div key={t.id} role="status" className="pointer-events-auto flex w-full max-w-sm animate-rise items-center gap-3 rounded-card bg-navy px-4 py-3 text-sm text-white shadow-e1 ring-1 ring-white/10">
          {t.tone === 'error' ? <AlertCircle className="h-5 w-5 shrink-0 text-red-400" /> : <Check className="h-5 w-5 shrink-0 text-lime" />}
          <span className="flex-1 font-semibold">{t.text}</span>
          {t.action && (
            <Link to={t.action.to} onClick={() => dismiss(t.id)} className="font-bold text-lime underline underline-offset-2">
              {t.action.label}
            </Link>
          )}
          <button onClick={() => dismiss(t.id)} aria-label="Dismiss" className="rounded p-1 hover:bg-white/10"><X className="h-4 w-4" /></button>
        </div>
      ))}
    </div>
  );
};
