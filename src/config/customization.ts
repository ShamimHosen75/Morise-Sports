/**
 * Jersey personalisation rules. Only options listed here are offered in the customizer.
 * Fees are placeholders until the owner confirms them (`placeholder: true`).
 */
export const CUSTOMIZATION = {
  placeholder: true,
  name: {
    maxLength: 12,
    /** Letters, space, dot, apostrophe and hyphen. */
    pattern: /^[A-Za-z .'-]*$/,
    fee: 150,
  },
  number: {
    min: 0,
    max: 99,
    fee: 100,
  },
  fonts: [
    { id: 'block', label: 'Classic Block', family: '"Barlow Condensed", Impact, sans-serif', weight: 800 },
    { id: 'modern', label: 'Modern', family: 'Manrope, system-ui, sans-serif', weight: 800 },
  ],
  colors: [
    { id: 'white', label: 'White', hex: '#FFFFFF' },
    { id: 'navy', label: 'Navy', hex: '#071526' },
    { id: 'lime', label: 'Lime', hex: '#C6FF32' },
    { id: 'gold', label: 'Gold', hex: '#D4AF37' },
    { id: 'black', label: 'Black', hex: '#111111' },
    { id: 'red', label: 'Red', hex: '#D7263D' },
  ],
  badges: [
    { id: 'league', label: 'League sleeve badge', fee: 200 },
    { id: 'champions', label: 'Champions sleeve badge', fee: 250 },
  ],
  disclaimer: 'The preview is a visualisation. Final print may vary slightly within production tolerance.',
} as const;

export type FontId = (typeof CUSTOMIZATION.fonts)[number]['id'];

export interface NameCheck {
  ok: boolean;
  message?: string;
}

export const validateName = (name: string): NameCheck => {
  if (name.length > CUSTOMIZATION.name.maxLength)
    return { ok: false, message: `Up to ${CUSTOMIZATION.name.maxLength} characters.` };
  if (!CUSTOMIZATION.name.pattern.test(name))
    return { ok: false, message: 'Use letters, spaces, dots, apostrophes or hyphens only.' };
  return { ok: true };
};

export const validateNumber = (num: string): NameCheck => {
  if (num === '') return { ok: true };
  if (!/^\d{1,2}$/.test(num)) return { ok: false, message: 'Numbers only, up to 2 digits.' };
  const n = Number(num);
  if (n < CUSTOMIZATION.number.min || n > CUSTOMIZATION.number.max)
    return { ok: false, message: `Choose ${CUSTOMIZATION.number.min}–${CUSTOMIZATION.number.max}.` };
  return { ok: true };
};

export const customizationFee = (c: { name: string; number: string; badge: string | null }): number => {
  let fee = 0;
  if (c.name.trim()) fee += CUSTOMIZATION.name.fee;
  if (c.number.trim()) fee += CUSTOMIZATION.number.fee;
  if (c.badge) fee += CUSTOMIZATION.badges.find((b) => b.id === c.badge)?.fee ?? 0;
  return fee;
};
