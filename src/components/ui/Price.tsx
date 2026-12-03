import { savePercent, taka, cn } from '../../lib/format';

interface Props {
  price: number;
  regular?: number;
  size?: 'm' | 'l';
  className?: string;
}

/** Shows "Save x%" only when an approved regular price exists. */
export const Price = ({ price, regular, size = 'm', className }: Props) => {
  const save = regular ? savePercent(price, regular) : 0;
  return (
    <span className={cn('inline-flex flex-wrap items-baseline gap-x-2', className)}>
      <span className={cn('font-extrabold', size === 'l' ? 'text-[26px]' : 'text-[17px]')}>{taka(price)}</span>
      {save > 0 && regular && (
        <>
          <s className="text-sm text-muted">{taka(regular)}</s>
          <span className="text-xs font-bold text-danger">Save {save}%</span>
        </>
      )}
    </span>
  );
};
