import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Lock, LogIn, ShieldAlert } from 'lucide-react';
import { create } from 'zustand';
import { Logo } from '../../components/ui/Logo';
import { supabase } from '../../lib/supabase';

/**
 * With the backend: email + password sign-in (Supabase Auth). Only emails listed in the
 * `admin_users` table are let in, and the database enforces the same rule on every read and write.
 * Without the backend (local sample data): a preview passcode, which is NOT security.
 */
const PASSCODE = (import.meta.env.VITE_ADMIN_PASSCODE as string | undefined) || 'morise-admin';
const KEY = 'morise-admin-unlocked';

export const useAdminUser = create<{ email: string | null; set: (email: string | null) => void }>()((set) => ({ email: null, set: (email) => set({ email }) }));

const isUnlocked = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } };
export const lockAdmin = async () => {
  if (supabase) await supabase.auth.signOut();
  try { sessionStorage.removeItem(KEY); } catch { /* ignore */ }
  window.location.assign('/admin');
};

const Shell = ({ children, title, intro }: { children: ReactNode; title: string; intro: string }) => (
  <div className="admin-root grid min-h-screen grid-cols-1 place-items-center bg-surface px-4 text-fg">
    <div className="w-full max-w-sm rounded-panel border border-line bg-surface-2 p-6 shadow-e1">
      <Logo className="dark:rounded-btn dark:bg-white dark:px-2 dark:py-1" />
      <h1 className="a-h1 mt-5">{title}</h1>
      <p className="mt-1 text-muted">{intro}</p>
      {children}
      <Link to="/" className="mt-3 block text-center text-[0.88em] font-semibold text-link hover:underline">Back to the shop</Link>
    </div>
  </div>
);

const device = () => {
  const ua = navigator.userAgent;
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iPhone' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'Mac' : 'Linux';
  const br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  return `${br} on ${os}`;
};

const BackendGate = ({ children }: { children: ReactNode }) => {
  const db = supabase!;
  const [state, setState] = useState<'loading' | 'out' | 'in' | 'denied' | 'recovery' | 'mfa' | 'signup'>('loading');
  const [code, setCode] = useState('');
  const setUser = useAdminUser((s) => s.set);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const check = async (sessionEmail: string | undefined, fresh: boolean) => {
      if (!sessionEmail) { setUser(null); setState('out'); return; }
      const { data: aal } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal && aal.nextLevel === 'aal2' && aal.currentLevel !== 'aal2') { setUser(sessionEmail); setState('mfa'); return; }
      const { data } = await db.rpc('is_admin');
      if (data !== true) { setUser(sessionEmail); setState('denied'); return; }
      setUser(sessionEmail);
      setState('in');
      if (fresh) void db.rpc('log_sign_in', { p_device: device() });
    };
    void db.auth.getSession().then(({ data }) => check(data.session?.user.email, false));
    const { data: sub } = db.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') { setState('recovery'); return; }
      if (event === 'SIGNED_IN') void check(session?.user.email, true);
      if (event === 'SIGNED_OUT') { setUser(null); setState('out'); }
    });
    return () => sub.subscription.unsubscribe();
  }, [db, setUser]);

  const signIn = async (e: FormEvent) => {
    e.preventDefault();
    setErr(''); setNote(''); setBusy(true);
    const { error } = await db.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) setErr(error.message === 'Invalid login credentials' ? 'Email or password is not right.' : error.message);
  };
  const verifyCode = async (e: FormEvent) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    const { data: f } = await db.auth.mfa.listFactors();
    const factor = f?.totp.find((x) => x.status === 'verified');
    const r = factor ? await db.auth.mfa.challengeAndVerify({ factorId: factor.id, code: code.trim() }) : { error: { message: 'No authenticator found.' } };
    setBusy(false);
    if (r.error) { setErr('That code is not right. Use the newest code in your app.'); return; }
    const { data: admin } = await db.rpc('is_admin');
    setState(admin === true ? 'in' : 'denied');
    if (admin === true) void db.rpc('log_sign_in', { p_device: device() });
  };
  const signUp = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 10) { setErr('Use at least 10 characters.'); return; }
    setErr(''); setBusy(true);
    const { data, error } = await db.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: `${window.location.origin}/admin` } });
    setBusy(false);
    if (error) setErr(error.message);
    else if (!data.session) setNote('Check your email and open the link to finish. Then sign in here.');
  };
  const forgot = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setErr('Type your email first, then press Forgot password.'); return; }
    setErr(''); setBusy(true);
    const { error } = await db.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/admin` });
    setBusy(false);
    if (error) setErr(error.message); else setNote('If that email is an admin, a link to set a new password is on its way.');
  };
  const setNewPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (password.length < 10) { setErr('Use at least 10 characters.'); return; }
    setBusy(true);
    const { error } = await db.auth.updateUser({ password });
    setBusy(false);
    if (error) setErr(error.message);
    else { setPassword(''); const { data } = await db.auth.getSession(); const { data: admin } = await db.rpc('is_admin'); setUser(data.session?.user.email ?? null); setState(admin === true ? 'in' : 'denied'); }
  };

  if (state === 'in') return <>{children}</>;
  if (state === 'loading') return <div className="admin-root grid min-h-screen place-items-center bg-surface text-muted">Loading…</div>;
  if (state === 'denied') return (
    <Shell title="No admin access" intro="This account is signed in but isn't on the admin list. Ask the owner to add your email.">
      <button className="a-btn a-btn-outline mt-4 w-full" onClick={() => void lockAdmin()}>Sign out</button>
    </Shell>
  );
  if (state === 'mfa') return (
    <Shell title="Two-step login" intro="Enter the 6-digit code from your authenticator app.">
      <form onSubmit={(e) => void verifyCode(e)} noValidate>
        <label htmlFor="admin-code" className="a-label mt-4">Code</label>
        <input id="admin-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="a-input tracking-[0.3em]" value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, '')); setErr(''); }} autoFocus />
        {err && <p role="alert" className="mt-1.5 text-[0.85em] font-semibold text-danger">{err}</p>}
        <button className="a-btn a-btn-primary mt-4 w-full" disabled={busy || code.length !== 6}>Verify</button>
        <button type="button" className="mt-2 block w-full text-center text-[0.85em] font-semibold text-muted hover:text-fg" onClick={() => void lockAdmin()}>Use another account</button>
      </form>
    </Shell>
  );
  if (state === 'signup') return (
    <Shell title="Set up your admin account" intro="For staff the owner has added. Use the email the owner added and choose a password.">
      <form onSubmit={(e) => void signUp(e)} noValidate>
        <label htmlFor="admin-email" className="a-label mt-4">Email</label>
        <input id="admin-email" type="email" autoComplete="username" className="a-input" value={email} onChange={(e) => { setEmail(e.target.value); setErr(''); }} autoFocus />
        <label htmlFor="admin-password" className="a-label mt-3">New password</label>
        <input id="admin-password" type="password" autoComplete="new-password" className="a-input" value={password} onChange={(e) => { setPassword(e.target.value); setErr(''); }} />
        <p className="a-help">At least 10 characters.</p>
        {err && <p role="alert" className="mt-1.5 text-[0.85em] font-semibold text-danger">{err}</p>}
        {note && <p role="status" className="mt-1.5 text-[0.85em] font-semibold text-success">{note}</p>}
        <button className="a-btn a-btn-primary mt-4 w-full" disabled={busy}>Create account</button>
        <button type="button" className="mt-2 block w-full text-center text-[0.85em] font-semibold text-muted hover:text-fg" onClick={() => { setState('out'); setErr(''); setNote(''); }}>I already have an account</button>
      </form>
    </Shell>
  );
  if (state === 'recovery') return (
    <Shell title="New password" intro="Choose a new password for the admin.">
      <form onSubmit={(e) => void setNewPassword(e)} noValidate>
        <label htmlFor="admin-new" className="a-label mt-4">New password</label>
        <input id="admin-new" type="password" autoComplete="new-password" className="a-input" value={password} onChange={(e) => { setPassword(e.target.value); setErr(''); }} autoFocus />
        {err && <p className="mt-1.5 text-[0.85em] font-semibold text-danger">{err}</p>}
        <button className="a-btn a-btn-primary mt-4 w-full" disabled={busy}>Save password</button>
      </form>
    </Shell>
  );
  return (
    <Shell title="Admin" intro="Sign in to manage orders, products and the shop.">
      <form onSubmit={(e) => void signIn(e)} noValidate>
        <label htmlFor="admin-email" className="a-label mt-4">Email</label>
        <input id="admin-email" type="email" autoComplete="username" className="a-input" value={email} onChange={(e) => { setEmail(e.target.value); setErr(''); }} autoFocus />
        <label htmlFor="admin-password" className="a-label mt-3">Password</label>
        <input id="admin-password" type="password" autoComplete="current-password" className="a-input" value={password} onChange={(e) => { setPassword(e.target.value); setErr(''); }}
          aria-invalid={Boolean(err)} aria-describedby={err ? 'admin-err' : undefined} />
        {err && <p id="admin-err" role="alert" className="mt-1.5 text-[0.85em] font-semibold text-danger">{err}</p>}
        {note && <p role="status" className="mt-1.5 text-[0.85em] font-semibold text-success">{note}</p>}
        <button className="a-btn a-btn-primary mt-4 w-full" disabled={busy}><LogIn className="h-4 w-4" /> {busy ? 'Signing in…' : 'Sign in'}</button>
        <div className="mt-2 flex justify-between gap-2 text-[0.85em] font-semibold text-muted">
          <button type="button" className="hover:text-fg" onClick={() => void forgot()}>Forgot password?</button>
          <button type="button" className="hover:text-fg" onClick={() => { setState('signup'); setErr(''); setNote(''); }}>First time? Set up account</button>
        </div>
      </form>
    </Shell>
  );
};

const PreviewGate = ({ children }: { children: ReactNode }) => {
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
    <Shell title="Admin" intro="Enter the preview code to open the dashboard.">
      <form onSubmit={submit}>
        <div className="mt-4 flex gap-2 rounded-btn border border-amber-500/40 bg-amber-400/10 p-3 text-[0.85em]">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <span>Preview only, not secure. Everything inside is sample data.</span>
        </div>
        <label htmlFor="admin-code" className="a-label mt-4">Preview code</label>
        <input id="admin-code" type="password" autoComplete="current-password" value={code} onChange={(e) => { setCode(e.target.value); setErr(''); }}
          className="a-input" aria-invalid={Boolean(err)} aria-describedby={err ? 'admin-code-err' : undefined} autoFocus />
        {err && <p id="admin-code-err" className="mt-1.5 text-[0.85em] font-semibold text-danger">{err}</p>}
        <button className="a-btn a-btn-primary mt-4 w-full"><Lock className="h-4 w-4" /> Open dashboard</button>
      </form>
    </Shell>
  );
};

export const Gate = ({ children }: { children: ReactNode }) => (supabase ? <BackendGate>{children}</BackendGate> : <PreviewGate>{children}</PreviewGate>);
