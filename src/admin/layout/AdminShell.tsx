import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, ExternalLink, Lock, Menu, Search, Store, X } from 'lucide-react';
import { Logo } from '../../components/ui/Logo';
import { ThemeToggle } from '../../components/layout/Header';
import { cn } from '../../lib/format';
import { adminApi } from '../services';
import { SampleBadge } from '../components/ui';
import { usePrefs } from '../hooks/usePrefs';
import { lockAdmin, useAdminUser } from './Gate';
import { NAV, type NavGroup } from './nav';

const isIn = (g: NavGroup, path: string) =>
  g.to === '/admin' ? path === '/admin' : Boolean((g.to && path.startsWith(g.to)) || g.children?.some((c) => path === c.to || (c.to !== '/admin/site' && path.startsWith(c.to + '/'))));

const settingsActive = (path: string) => /^\/admin\/(settings|marketing|integrations)/.test(path);

const SidebarNav = ({ compact, onNavigate }: { compact: boolean; onNavigate?: () => void }) => {
  const { pathname } = useLocation();
  const [open, setOpen] = useState<Record<string, boolean>>({});
  return (
    <nav aria-label="Admin" className="space-y-0.5">
      {NAV.map((g) => {
        const Icon = g.icon;
        const active = g.label === 'Settings' ? settingsActive(pathname) : isIn(g, pathname);
        if (!g.children) {
          return (
            <NavLink key={g.label} to={g.to!} end={g.to === '/admin'} onClick={onNavigate} title={compact ? g.label : undefined}
              className={() => cn('a-nav-link', active && 'active', compact && 'justify-center px-0')}>
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              {!compact && <span>{g.label}</span>}
              {compact && <span className="sr-only">{g.label}</span>}
            </NavLink>
          );
        }
        if (compact) {
          return (
            <Link key={g.label} to={g.children[0].to} onClick={onNavigate} title={g.label} className={cn('a-nav-link justify-center px-0', active && 'active')}>
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" /><span className="sr-only">{g.label}</span>
            </Link>
          );
        }
        const expanded = open[g.label] ?? active;
        return (
          <div key={g.label}>
            <button onClick={() => setOpen((o) => ({ ...o, [g.label]: !expanded }))} aria-expanded={expanded}
              className={cn('a-nav-link w-full', active && !expanded && 'bg-fg/[0.06] text-fg')}>
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              <span className="flex-1 text-left">{g.label}</span>
              <ChevronDown className={cn('h-4 w-4 text-muted transition', expanded && 'rotate-180')} aria-hidden="true" />
            </button>
            {expanded && (
              <div className="mb-1 ml-[18px] mt-0.5 space-y-0.5 border-l border-line pl-2.5">
                {g.children.map((c) => (
                  <NavLink key={c.to} to={c.to} end onClick={onNavigate} className={({ isActive }) => cn('a-subnav-link', isActive && 'active')}>
                    <span className="flex-1">{c.label}</span>
                    {c.badge && <span className="rounded-full bg-lime px-1.5 text-[0.7em] font-extrabold text-navy">{c.badge}</span>}
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
};

const SidebarFooter = ({ compact }: { compact: boolean }) => {
  const email = useAdminUser((s) => s.email);
  return (
  <div className="space-y-0.5 border-t border-line p-3">
    <Link to="/" className={cn('a-nav-link', compact && 'justify-center px-0')} title="Back to store"><Store className="h-[18px] w-[18px]" />{!compact && 'Back to store'}</Link>
    <button onClick={() => void lockAdmin()} className={cn('a-nav-link w-full text-danger hover:text-danger', compact && 'justify-center px-0')} title={email ? 'Sign out' : 'Lock admin'}>
      <Lock className="h-[18px] w-[18px]" />{!compact && (email ? 'Sign out' : 'Lock admin')}
    </button>
    {!compact && (
      <div className="mt-2 flex items-center gap-2.5 rounded-btn px-2 py-1.5">
        <span className="grid grid-cols-1 h-8 w-8 place-items-center rounded-full bg-navy text-[0.85em] font-extrabold uppercase text-lime dark:bg-lime dark:text-navy">{email?.[0] ?? 'M'}</span>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-[0.88em] font-bold">{email ? email.split('@')[0] : 'Shop owner'}</p>
          <p className="truncate text-[0.75em] text-muted" title={email ?? undefined}>{email ?? 'Preview login'}</p>
        </div>
        <span className="a-pill border-line text-muted">Admin</span>
      </div>
    )}
  </div>
  );
};

const GlobalSearch = () => {
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const s = q.trim();
    if (!s) return;
    navigate(/^ms-?\d+$/i.test(s) ? `/admin/orders?q=${encodeURIComponent(s)}` : /^[0-9+ ]{6,}$/.test(s) ? `/admin/orders?q=${encodeURIComponent(s)}` : `/admin/products?q=${encodeURIComponent(s)}`);
  };
  return (
    <form onSubmit={submit} role="search" className="relative w-full max-w-md">
      <label htmlFor="admin-search" className="sr-only">Search orders, products or phone</label>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
      <input id="admin-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order no., phone, team or jersey…" className="a-input !pl-9" />
    </form>
  );
};

export const AdminShell = () => {
  const { prefs } = usePrefs();
  const compact = prefs.sidebar === 'icons';
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { setMobileOpen(false); window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="admin-root min-h-screen bg-surface text-fg" data-text={prefs.textSize}>
      <a href="#admin-main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:rounded-btn focus:bg-lime focus:px-4 focus:py-2 focus:font-bold focus:text-navy">Skip to content</a>

      {/* Desktop sidebar */}
      <aside className={cn('fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-line bg-bg lg:flex', compact ? 'w-[68px]' : 'w-[260px]')}>
        <div className={cn('flex h-16 shrink-0 items-center gap-2 border-b border-line', compact ? 'justify-center' : 'px-4')}>
          {compact ? <span className="grid grid-cols-1 h-9 w-9 place-items-center rounded-btn bg-navy font-display text-lg font-extrabold text-lime dark:bg-lime dark:text-navy">M</span> : (
            <><Logo className="dark:rounded-btn dark:bg-white dark:px-2 dark:py-1 [&_img]:h-7" /><span className="a-pill border-navy/20 bg-navy text-lime dark:border-lime/40">Admin</span></>
          )}
        </div>
        <div className="flex-1 overflow-y-auto p-3"><SidebarNav compact={compact} /></div>
        <SidebarFooter compact={compact} />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-navy/55" onClick={() => setMobileOpen(false)} aria-hidden="true" />
          <aside className="absolute inset-y-0 left-0 flex w-[86%] max-w-[300px] animate-drawer-left flex-col bg-bg" aria-label="Admin menu">
            <div className="flex h-14 items-center justify-between border-b border-line px-4">
              <Logo className="dark:rounded-btn dark:bg-white dark:px-2 dark:py-1 [&_img]:h-7" />
              <button onClick={() => setMobileOpen(false)} className="icon-btn" aria-label="Close menu"><X className="h-5 w-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-3"><SidebarNav compact={false} onNavigate={() => setMobileOpen(false)} /></div>
            <SidebarFooter compact={false} />
          </aside>
        </div>
      )}

      <div className={cn('flex min-h-screen flex-col', compact ? 'lg:pl-[68px]' : 'lg:pl-[260px]')}>
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-bg/95 px-4 backdrop-blur md:px-6">
          <button onClick={() => setMobileOpen(true)} className="icon-btn -ml-2 lg:hidden" aria-label="Open admin menu"><Menu className="h-5 w-5" /></button>
          <GlobalSearch />
          <div className="ml-auto flex items-center gap-1.5">
            {adminApi.source === 'mock' && <span className="hidden sm:inline-flex" title="Shown on every page until a real backend is connected. Nothing here is a real order."><SampleBadge /></span>}
            <ThemeToggle />
            <a href="/" target="_blank" rel="noopener noreferrer" className="a-btn a-btn-outline hidden md:inline-flex"><Store className="h-4 w-4" /> View store <ExternalLink className="h-3.5 w-3.5" /></a>
          </div>
        </header>
        <main id="admin-main" className="mx-auto w-full max-w-[1320px] flex-1 px-4 py-6 md:px-6 md:py-8 xl:px-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
