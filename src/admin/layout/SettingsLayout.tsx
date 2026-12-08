import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { cn } from '../../lib/format';
import { SETTINGS_NAV } from './nav';

/** Settings, Marketing and Integrations share an inner menu, as in the reference admin. */
export const SettingsLayout = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const all = SETTINGS_NAV.flatMap((s) => s.items);
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
      <div className="lg:hidden">
        <label htmlFor="settings-section" className="a-label">Settings section</label>
        <select id="settings-section" className="a-input" value={all.find((i) => i.to === pathname)?.to ?? '/admin/settings'} onChange={(e) => navigate(e.target.value)}>
          {SETTINGS_NAV.map((s, i) => (
            <optgroup key={i} label={s.heading ?? 'General'}>
              {s.items.map((it) => <option key={it.to} value={it.to}>{it.label}</option>)}
            </optgroup>
          ))}
        </select>
      </div>
      <nav aria-label="Settings" className="hidden self-start rounded-card border border-line bg-bg p-2.5 lg:sticky lg:top-24 lg:block">
        {SETTINGS_NAV.map((s, i) => (
          <div key={i} className={cn(i > 0 && 'mt-3')}>
            {s.heading && <p className="a-eyebrow mb-1 px-2.5">{s.heading}</p>}
            {s.items.map((it) => {
              const Icon = it.icon;
              return (
                <NavLink key={it.to} to={it.to} end className={({ isActive }) => cn('a-nav-link', isActive && 'active')}>
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="flex-1">{it.label}</span>
                  {it.badge && <span className="rounded-full bg-lime px-1.5 text-[0.7em] font-extrabold text-navy">{it.badge}</span>}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="min-w-0"><Outlet /></div>
    </div>
  );
};
