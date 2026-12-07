const fmt = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

/** ৳1,290 — taka sign, Indian digit grouping, no decimals. */
export const taka = (n: number): string => `৳${fmt.format(Math.round(n))}`;

/** Whole-percent saving, rounded down. Only call with an approved regular price. */
export const savePercent = (price: number, regular: number): number =>
  regular > price ? Math.floor(((regular - price) / regular) * 100) : 0;

export const cn = (...parts: Array<string | false | null | undefined>): string => parts.filter(Boolean).join(' ');

/** Whether a kit colour is light (white, cream), so a print on it should be dark. */
export const isLightColor = (hex: string) => {
  const n = parseInt(hex.replace('#', ''), 16);
  return 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 160;
};
