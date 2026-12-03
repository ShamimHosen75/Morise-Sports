import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, Heart, Menu, Moon, Search, ShoppingBag, Sun } from 'lucide-react';
import { Logo } from '../ui/Logo';
import { NAV } from '../../data/collections';
import { useCart } from '../../stores/cart';
import { useWishlist } from '../../stores/wishlist';
import { useUi } from '../../stores/ui';
import { useTheme } from '../../stores/theme';
import { cn } from '../../lib/format';

export const ThemeToggle = ({ className }: { className?: string }) => {
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';
  return (
    <button onClick={toggle} className={cn('icon-btn', className)} aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'} title={dark ? 'Light theme' : 'Dark theme'}>
      {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
};

const BagButton = () => {
  const count = useCart((s) => s.lines.reduce((n, l) => n + l.qty, 0));
  const pulse = useUi((s) => s.bagPulse);
  const setCartOpen = useUi((s) => s.setCartOpen);
  return (
    <button onClick={() => setCartOpen(true)} className="icon-btn" aria-label={`Bag, ${count} item${count === 1 ? '' : 's'}`}>
      <ShoppingBag className="h-5 w-5" />
      {count > 0 && (
        <span key={pulse} className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] animate-pop place-items-center rounded-full bg-lime px-1 text-[11px] font-extrabold text-navy">
          {count}
        </span>
      )}
    </button>
  );
};

const DesktopNav = () => {
  const [open, setOpen] = useState<string | null>(null);
  const timer = useRef<number>();
  const loc = useLocation();
  useEffect(() => setOpen(null), [loc.pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);
  const hover = (label: string | null) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(label), 150);
  };
  return (
    <nav aria-label="Main" className="hidden lg:block">
      <ul className="flex items-center gap-0.5 xl:gap-1">
        {NAV.map((item) => (
          <li key={item.label} className="relative" onMouseEnter={() => item.children && hover(item.label)} onMouseLeave={() => hover(null)}>
            {item.children ? (
              <>
                <button
                  className={cn('flex items-center gap-1 rounded-btn px-2 py-2 text-[14px] font-semibold hover:bg-fg/5 xl:px-3 xl:text-[15px]', open === item.label && 'bg-fg/5')}
                  aria-expanded={open === item.label}
                  aria-haspopup="true"
                  onClick={() => setOpen(open === item.label ? null : item.label)}
                >
                  {item.label}
                  <ChevronDown className={cn('h-4 w-4 transition', open === item.label && 'rotate-180')} />
                </button>
                {open === item.label && (
                  <div className="absolute left-0 top-full z-50 w-64 animate-rise pt-2">
                    <ul className="card p-2 shadow-e1">
                      <li>
                        <Link to={item.to} className="block rounded-btn px-3 py-2.5 text-sm font-bold hover:bg-fg/5">All {item.label.toLowerCase()}</Link>
                      </li>
                      {item.children.map((c) => (
                        <li key={c.label}>
                          <Link to={c.to} className="block rounded-btn px-3 py-2.5 text-sm font-semibold text-fg/85 hover:bg-fg/5 hover:text-fg">{c.label}</Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            ) : (
              <NavLink
                to={item.to}
                className={({ isActive }) => cn('block rounded-btn px-2 py-2 text-[14px] font-semibold hover:bg-fg/5 xl:px-3 xl:text-[15px]', isActive && 'underline decoration-lime decoration-[3px] underline-offset-8')}
              >
                {item.label}
              </NavLink>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
};

export const Header = () => {
  const setMenuOpen = useUi((s) => s.setMenuOpen);
  const setSearchOpen = useUi((s) => s.setSearchOpen);
  const wishCount = useWishlist((s) => s.ids.length);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  return (
    <header className={cn('sticky top-0 z-40 border-b bg-bg/95 backdrop-blur transition-shadow', scrolled ? 'border-line shadow-sm' : 'border-transparent')}>
      <div className="container-page flex h-16 items-center gap-2 lg:h-[72px]">
        <button className="icon-btn -ml-2 lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open menu">
          <Menu className="h-6 w-6" />
        </button>
        <Link to="/" className="mr-auto shrink-0 lg:mr-3 xl:mr-6" aria-label="Morise Sports home">
          <Logo className="dark:rounded-btn dark:bg-white dark:px-2.5 dark:py-1.5" />
        </Link>
        <DesktopNav />
        <div className="ml-auto flex items-center">
          <button className="icon-btn" onClick={() => setSearchOpen(true)} aria-label="Search">
            <Search className="h-5 w-5" />
          </button>
          <ThemeToggle />
          <Link to="/wishlist" className="icon-btn hidden sm:inline-flex" aria-label={`Wishlist, ${wishCount} saved`}>
            <Heart className="h-5 w-5" />
            {wishCount > 0 && <span className="absolute right-0.5 top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-navy px-1 text-[11px] font-extrabold text-white dark:bg-lime dark:text-navy">{wishCount}</span>}
          </Link>
          <BagButton />
        </div>
      </div>
    </header>
  );
};
