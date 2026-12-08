/**
 * Collections are saved filters over the catalogue (see docs/SITEMAP.md).
 * Adding a sport or a collection means adding data here, not new pages.
 */
import type { Product } from '../types';
import { COMBOS, PRODUCTS, TEAMS, teamBySlug } from './catalog';

export interface Collection {
  slug: string;
  title: string;
  eyebrow: string;
  blurb: string;
  match: (p: Product) => boolean;
}

const isJersey = (p: Product) => p.type === 'jersey';

const ALL_COLLECTIONS: Collection[] = [
  { slug: 'shop', title: 'Shop all', eyebrow: 'Everything', blurb: 'Jerseys, sportswear and gear in one place.', match: () => true },
  { slug: 'football', title: 'Football', eyebrow: 'Football', blurb: 'Club and national team jerseys, plus everything for match day.', match: (p) => p.sport === 'football' },
  { slug: 'clubs', title: 'Club jerseys', eyebrow: 'Football', blurb: 'Home, away and third kits from the big leagues.', match: (p) => isJersey(p) && teamBySlug(p.team)?.kind === 'club' },
  { slug: 'national-teams', title: 'National teams', eyebrow: 'Football', blurb: 'Wear your country’s colours.', match: (p) => isJersey(p) && p.sport === 'football' && teamBySlug(p.team)?.kind === 'nation' },
  { slug: 'cricket', title: 'Cricket', eyebrow: 'Cricket', blurb: 'Bangladesh cricket jerseys and cricket gear.', match: (p) => p.sport === 'cricket' || p.type === 'bat' },
  { slug: 'jerseys', title: 'All jerseys', eyebrow: 'Jerseys', blurb: 'Every jersey we stock, with name and number printing on most.', match: isJersey },
  { slug: 'player-edition', title: 'Player Edition', eyebrow: 'Jerseys', blurb: 'Slim athletic cut and lightweight match fabric.', match: (p) => p.edition === 'player' },
  { slug: 'master-version', title: 'Master Version', eyebrow: 'Jerseys', blurb: 'Premium fan-style quality with stitched detailing.', match: (p) => p.edition === 'master' },
  { slug: 'fan-edition', title: 'Fan Edition', eyebrow: 'Jerseys', blurb: 'Relaxed regular fit for everyday wear.', match: (p) => p.edition === 'fan' },
  { slug: 'retro', title: 'Retro jerseys', eyebrow: 'Jerseys', blurb: 'Classic designs, made again.', match: (p) => p.edition === 'retro' },
  { slug: 'kids', title: 'Kids’ jerseys', eyebrow: 'Jerseys', blurb: 'Sized for young fans.', match: (p) => p.edition === 'kids' },
  { slug: 'customized', title: 'Custom team jerseys', eyebrow: 'Jerseys', blurb: 'Jerseys you can print with names and numbers.', match: (p) => p.customizable },
  { slug: 'sportswear', title: 'Sportswear', eyebrow: 'Sportswear', blurb: 'Training tops, shorts and tracksuits.', match: (p) => p.sport === 'training' || p.type === 'shorts' || p.type === 'tracksuit' },
  { slug: 'accessories', title: 'Accessories', eyebrow: 'Gear', blurb: 'Balls, socks, shin guards, bags and bottles.', match: (p) => p.sport === 'accessories' },
  { slug: 'new-arrivals', title: 'New arrivals', eyebrow: 'Just landed', blurb: 'The latest kits and gear.', match: (p) => !!p.isNew },
];

/** Collections with at least one listed product (a collection of products without photos is hidden). */
export const COLLECTIONS: Collection[] = ALL_COLLECTIONS.filter((c) => PRODUCTS.some(c.match));

export const collectionBySlug = (slug: string) => COLLECTIONS.find((c) => c.slug === slug);

const ALL_NAV = [
  { label: 'Football', to: '/c/football', children: [
    { label: 'Club jerseys', to: '/c/clubs' },
    { label: 'National teams', to: '/c/national-teams' },
    { label: 'Player Edition', to: '/c/player-edition' },
    { label: 'Master Version', to: '/c/master-version' },
    { label: 'Fan Edition', to: '/c/fan-edition' },
    { label: 'Retro', to: '/c/retro' },
  ] },
  { label: 'Cricket', to: '/c/cricket', children: [
    { label: 'Bangladesh cricket', to: '/team/bangladesh-cricket' },
    { label: 'Cricket gear', to: '/c/cricket' },
  ] },
  { label: 'Jerseys', to: '/c/jerseys', children: [
    { label: 'All jerseys', to: '/c/jerseys' },
    { label: 'Kids', to: '/c/kids' },
    { label: 'Custom team jerseys', to: '/c/customized' },
    { label: 'Quality guide', to: '/guides/quality' },
    { label: 'Size guide', to: '/guides/size' },
  ] },
  { label: 'Sportswear', to: '/c/sportswear' },
  { label: 'Accessories', to: '/c/accessories' },
  { label: 'Customize', to: '/customize' },
  { label: 'Offers', to: '/offers' },
];

/** A link is shown only when its collection or team has listed products. */
const live = (to: string) => {
  const [, kind, slug] = to.split('/');
  if (kind === 'c') return COLLECTIONS.some((c) => c.slug === slug);
  if (kind === 'team') return TEAMS.some((t) => t.slug === slug);
  if (kind === 'offers') return COMBOS.length > 0;
  return true;
};

type NavItem = { label: string; to: string; children?: { label: string; to: string }[] };
const build = (items: NavItem[]): NavItem[] =>
  items.filter((n) => live(n.to)).map((n) => (n.children?.length ? { ...n, children: n.children.filter((c) => live(c.to)) } : { label: n.label, to: n.to }));

export const NAV: NavItem[] = build(ALL_NAV);

/** Re-checks collections and the menu after the catalogue or the admin's menu changes. */
export const refreshCollections = (menu?: NavItem[]) => {
  COLLECTIONS.splice(0, COLLECTIONS.length, ...ALL_COLLECTIONS.filter((c) => PRODUCTS.some(c.match)));
  NAV.splice(0, NAV.length, ...build(menu ?? ALL_NAV));
};
