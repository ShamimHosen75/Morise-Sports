import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../../lib/format';

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  /** right/left drawers, bottom sheet on mobile, or centred full dialog */
  variant?: 'right' | 'left' | 'center' | 'full';
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  hideTitle?: boolean;
}

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/** Accessible modal/drawer: focus trap, Esc to close, scroll lock, focus restore. */
export const Dialog = ({ open, onClose, title, variant = 'right', children, footer, className, hideTitle }: Props) => {
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const body = document.body;
    const prevOverflow = body.style.overflow;
    body.style.overflow = 'hidden';
    const t = window.setTimeout(() => {
      const first = panel.current?.querySelector<HTMLElement>('[data-autofocus]') ?? panel.current?.querySelector<HTMLElement>(FOCUSABLE);
      first?.focus();
    }, 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); closeRef.current(); }
      if (e.key === 'Tab' && panel.current) {
        const els = Array.from(panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
        if (!els.length) return;
        const first = els[0], last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('keydown', onKey);
      body.style.overflow = prevOverflow;
      prev?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  const pos = {
    right: 'right-0 top-0 h-full w-full max-w-md animate-drawer-right',
    left: 'left-0 top-0 h-full w-[88%] max-w-sm animate-drawer-left',
    center: 'inset-x-0 bottom-0 max-h-[90vh] w-full animate-sheet rounded-t-panel md:inset-auto md:left-1/2 md:top-1/2 md:max-h-[85vh] md:w-[min(720px,92vw)] md:-translate-x-1/2 md:-translate-y-1/2 md:animate-fade md:rounded-panel',
    full: 'inset-0 h-full w-full animate-fade',
  }[variant];

  return createPortal(
    <div className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 animate-fade bg-navy/55 backdrop-blur-[1px]" onClick={onClose} aria-hidden="true" />
      <div ref={panel} role="dialog" aria-modal="true" aria-label={title} className={cn('absolute flex flex-col bg-bg text-fg shadow-e1', pos, className)}>
        <div className={cn('flex items-center justify-between gap-4 border-b border-line px-5 py-3', hideTitle && 'sr-only')}>
          <h2 className="text-2xl">{title}</h2>
          <button onClick={onClose} className="icon-btn -mr-2" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="border-t border-line p-4 pb-safe">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
};
