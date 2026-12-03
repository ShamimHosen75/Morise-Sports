import { cn } from '../../lib/format';

/**
 * Supplied logo, unchanged. Its wordmark is navy, so on dark surfaces it sits on a
 * white chip (design system §1) until a reversed logo is supplied.
 */
export const Logo = ({ onDark = false, className }: { onDark?: boolean; className?: string }) => (
  <span className={cn('inline-flex items-center', onDark && 'rounded-btn bg-white px-2.5 py-1.5', className)}>
    <img src="/logo.png" alt="Morise Sports" width={600} height={200} className="h-8 w-auto md:h-9" />
  </span>
);
