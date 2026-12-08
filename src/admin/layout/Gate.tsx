import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Lock, ShieldAlert } from 'lucide-react';
import { Logo } from '../../components/ui/Logo';

/**
 * PREVIEW-ONLY passcode screen. This is NOT security: the code ships in the browser bundle.
 * Real protection needs a backend login (e.g. Supabase Auth + an admin role and row-level security).
 * Set VITE_ADMIN_PASSCODE to change the preview code.
 */
const PASSCODE = (import.meta.env.VITE_ADMIN_PASSCODE as string | undefined) || 'morise-admin';
const KEY = 'morise-admin-unlocked';

const isUnlocked = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } };
export const lockAdmin = () => { try { sessionStorage.removeItem(KEY); } catch { /* ignore */ } window.location.assign('/admin'); };

export const Gate = ({ children }: { children: ReactNode }) => {
  const [ok, setOk] = useState(isUnlocked);
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  if (ok) return <>{children}</>;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (code.trim() === PASSCODE) { try { sessionStorage.setItem(KEY, '1'); } catch { /* ignore */ } setOk(true); }
    else setErr('That code is not right.');
  };
  return (
    <div className="admin-root grid grid-cols-1 min-h-screen place-items-center bg-surface px-4 text-fg">
      <form onSubmit={submit} className="w-full max-w-sm rounded-panel border border-line bg-surface-2 p-6 shadow-e1">
        <Logo className="dark:rounded-btn dark:bg-white dark:px-2 dark:py-1" />
        <h1 className="a-h1 mt-5">Admin</h1>
        <p className="mt-1 text-muted">Enter the preview code to open the dashboard.</p>
        <div className="mt-4 flex gap-2 rounded-btn border border-amber-500/40 bg-amber-400/10 p-3 text-[0.85em]">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <span>Preview only, not secure. Real sign-in comes with the backend. Everything inside is sample data.</span>
        </div>
        <label htmlFor="admin-code" className="a-label mt-4">Preview code</label>
        <input id="admin-code" type="password" autoComplete="current-password" value={code} onChange={(e) => { setCode(e.target.value); setErr(''); }}
          className="a-input" aria-invalid={Boolean(err)} aria-describedby={err ? 'admin-code-err' : undefined} autoFocus />
        {err && <p id="admin-code-err" className="mt-1.5 text-[0.85em] font-semibold text-danger">{err}</p>}
        <button className="a-btn a-btn-primary mt-4 w-full"><Lock className="h-4 w-4" /> Open dashboard</button>
        <Link to="/" className="mt-3 block text-center text-[0.88em] font-semibold text-link hover:underline">Back to the shop</Link>
      </form>
    </div>
  );
};
