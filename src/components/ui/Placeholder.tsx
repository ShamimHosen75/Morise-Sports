/**
 * Marked business data the owner hasn't confirmed yet. The owner asked (2026-12-03) for these tags
 * ("To be confirmed", "Demo number", "Sample price"...) not to be shown on the site, so it renders
 * nothing; the call sites stay so the unconfirmed values remain easy to find in code.
 */
export const Placeholder = (_props: { show?: boolean; label?: string }) => null;
