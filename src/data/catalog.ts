/**
 * SAMPLE CATALOGUE (Option A: products live in code).
 *
 * Football jerseys p01–p15 and p24–p29 are the owner's Jersey Freak BD range (names and prices
 * copied from jerseyfreakbd.com on 2026-12-03; the owner authorised using that site's content).
 * Their photos come from `photos.generated.ts` (see scripts/fetch-photos.mjs and
 * docs/ASSET_LICENSES.md); until a photo is downloaded the product is drawn from the colours below,
 * which also drive the 3D jersey. Retro, cricket, Morise originals and accessories are still
 * sample products. `regularPrice` is only set where a real regular price exists.
 */
import type { Combo, JerseyDesign, KitType, Product, SizeOption, Team } from '../types';
import { PHOTOS } from './photos.generated';
import { JERSEY_NATION, type JerseyNationItem } from './jerseyNation.generated';

const ALL_TEAMS: Team[] = [
  { slug: 'real-madrid', name: 'Real Madrid', short: 'RMA', kind: 'club', sport: 'football', league: 'La Liga', colors: ['#FFFFFF', '#C9A13B'] },
  { slug: 'barcelona', name: 'FC Barcelona', short: 'FCB', kind: 'club', sport: 'football', league: 'La Liga', colors: ['#A50044', '#004D98'] },
  { slug: 'manchester-united', name: 'Manchester United', short: 'MUN', kind: 'club', sport: 'football', league: 'Premier League', colors: ['#DA291C', '#111111'] },
  { slug: 'liverpool', name: 'Liverpool', short: 'LIV', kind: 'club', sport: 'football', league: 'Premier League', colors: ['#C8102E', '#00B2A9'] },
  { slug: 'ac-milan', name: 'AC Milan', short: 'ACM', kind: 'club', sport: 'football', league: 'Serie A', colors: ['#FB090B', '#111111'] },
  { slug: 'al-ittihad', name: 'Al-Ittihad', short: 'ITT', kind: 'club', sport: 'football', league: 'Saudi Pro League', colors: ['#F2C500', '#111111'] },
  { slug: 'river-plate', name: 'River Plate', short: 'RIV', kind: 'club', sport: 'football', league: 'Liga Argentina', colors: ['#FFFFFF', '#E30613'] },
  { slug: 'sheffield-united', name: 'Sheffield United', short: 'SHU', kind: 'club', sport: 'football', league: 'Championship', colors: ['#EE2737', '#FFFFFF'] },
  { slug: 'arsenal', name: 'Arsenal', short: 'ARS', kind: 'club', sport: 'football', league: 'Premier League', colors: ['#EF0107', '#FFFFFF'] },
  { slug: 'chelsea', name: 'Chelsea', short: 'CHE', kind: 'club', sport: 'football', league: 'Premier League', colors: ['#034694', '#FFFFFF'] },
  { slug: 'manchester-city', name: 'Manchester City', short: 'MCI', kind: 'club', sport: 'football', league: 'Premier League', colors: ['#6CABDD', '#1C2C5B'] },
  { slug: 'aston-villa', name: 'Aston Villa', short: 'AVL', kind: 'club', sport: 'football', league: 'Premier League', colors: ['#670E36', '#95BFE5'] },
  { slug: 'newcastle-united', name: 'Newcastle United', short: 'NEW', kind: 'club', sport: 'football', league: 'Premier League', colors: ['#111111', '#FFFFFF'] },
  { slug: 'brighton', name: 'Brighton & Hove Albion', short: 'BHA', kind: 'club', sport: 'football', league: 'Premier League', colors: ['#0057B8', '#FFFFFF'] },
  { slug: 'crystal-palace', name: 'Crystal Palace', short: 'CRY', kind: 'club', sport: 'football', league: 'Premier League', colors: ['#1B458F', '#C4122E'] },
  { slug: 'atletico-madrid', name: 'Atlético Madrid', short: 'ATM', kind: 'club', sport: 'football', league: 'La Liga', colors: ['#CB3524', '#FFFFFF'] },
  { slug: 'bayern-munich', name: 'FC Bayern Munich', short: 'BAY', kind: 'club', sport: 'football', league: 'Bundesliga', colors: ['#DC052D', '#FFFFFF'] },
  { slug: 'juventus', name: 'Juventus', short: 'JUV', kind: 'club', sport: 'football', league: 'Serie A', colors: ['#111111', '#FFFFFF'] },
  { slug: 'inter-milan', name: 'Inter Milan', short: 'INT', kind: 'club', sport: 'football', league: 'Serie A', colors: ['#0068A8', '#111111'] },
  { slug: 'napoli', name: 'Napoli', short: 'NAP', kind: 'club', sport: 'football', league: 'Serie A', colors: ['#12A0D7', '#FFFFFF'] },
  { slug: 'roma', name: 'AS Roma', short: 'ROM', kind: 'club', sport: 'football', league: 'Serie A', colors: ['#8E1F2F', '#F0BC42'] },
  { slug: 'al-nassr', name: 'Al Nassr', short: 'NSR', kind: 'club', sport: 'football', league: 'Saudi Pro League', colors: ['#FCD116', '#1E3A8A'] },
  { slug: 'inter-miami', name: 'Inter Miami', short: 'MIA', kind: 'club', sport: 'football', league: 'MLS', colors: ['#F7B5CD', '#231F20'] },
  { slug: 'argentina', name: 'Argentina', short: 'ARG', kind: 'nation', sport: 'football', colors: ['#75AADB', '#FFFFFF'] },
  { slug: 'brazil', name: 'Brazil', short: 'BRA', kind: 'nation', sport: 'football', colors: ['#FFDF00', '#009C3B'] },
  { slug: 'portugal', name: 'Portugal', short: 'POR', kind: 'nation', sport: 'football', colors: ['#C8102E', '#046A38'] },
  { slug: 'germany', name: 'Germany', short: 'GER', kind: 'nation', sport: 'football', colors: ['#FFFFFF', '#111111'] },
  { slug: 'spain', name: 'Spain', short: 'ESP', kind: 'nation', sport: 'football', colors: ['#C60B1E', '#FFC400'] },
  { slug: 'morocco', name: 'Morocco', short: 'MAR', kind: 'nation', sport: 'football', colors: ['#C1272D', '#006233'] },
  { slug: 'canada', name: 'Canada', short: 'CAN', kind: 'nation', sport: 'football', colors: ['#D80621', '#FFFFFF'] },
  { slug: 'bangladesh-cricket', name: 'Bangladesh', short: 'BAN', kind: 'nation', sport: 'cricket', colors: ['#006A4E', '#F42A41'] },
];

export const teamBySlug = (slug?: string): Team | undefined => ALL_TEAMS.find((t) => t.slug === slug);

const ADULT: SizeOption[] = ['S', 'M', 'L', 'XL', 'XXL'].map((label) => ({ label, inStock: true }));
const withOut = (sizes: SizeOption[], out: string[]): SizeOption[] =>
  sizes.map((s) => ({ ...s, inStock: !out.includes(s.label) }));
const KIDS: SizeOption[] = ['4–5Y', '6–7Y', '8–9Y', '10–11Y', '12–13Y'].map((label) => ({ label, inStock: true }));
const ONE: SizeOption[] = [{ label: 'One size', inStock: true }];

const jersey = (
  p: Omit<Product, 'type' | 'customizable' | 'has3D' | 'sizes' | 'details' | 'description'> &
    Partial<Pick<Product, 'customizable' | 'has3D' | 'sizes' | 'details' | 'description'>> & { jersey: JerseyDesign },
): Product => {
  const editionCopy =
    p.edition === 'player'
      ? 'Player Edition: slim athletic cut and lightweight, breathable match fabric.'
      : p.edition === 'fan'
        ? 'Fan Edition: relaxed regular fit for everyday wear and match days.'
        : p.edition === 'retro'
          ? 'Retro: a classic design re-made for today, regular fit.'
          : p.edition === 'kids'
            ? 'Kids: sized for young fans, soft and easy-care.'
            : 'Training cut for warm-ups and practice.';
  return {
    type: 'jersey',
    customizable: true,
    has3D: false,
    sizes: ADULT,
    sleeves: ['half', 'full'],
    fullSleeveFee: 100,
    description: editionCopy,
    details: ['Sample product information — to be replaced with supplier-verified details.', 'Machine wash cold, inside out.', 'Do not iron on printed areas.'],
    ...p,
  };
};

const KIT_LABEL: Record<KitType, string> = { home: 'Home', away: 'Away', third: 'Third', special: 'Special' };

/** One product per kit of a Player Version family, with its photo gallery from public/products/kits/. */
const kitFamily = (
  team: string,
  teamName: string,
  prefix: string,
  group: string,
  kits: { id: string; kit: KitType; photos: number; jersey: JerseyDesign }[],
): Product[] =>
  kits.map(({ id, kit, photos, jersey: design }) => {
    const gallery = Array.from({ length: photos }, (_, i) => `/products/kits/${prefix}-${kit}-${i + 1}.webp`);
    return jersey({
      id, slug: `${team}-${kit}-player-version-26-27`, name: `${teamName} ${KIT_LABEL[kit]} Player Version 26/27`,
      sport: 'football', team, edition: 'player', kit, season: '26/27', price: 1150, isNew: true, sleeves: ['half'],
      photo: gallery[0], gallery, variantGroup: group, jersey: design,
    });
  });

export const kitLabel = (k?: KitType) => (k ? KIT_LABEL[k] : '');

/** Other kits of the same family, in Home / Away / Third order (includes the product itself). */
export const variantsOf = (p: Product): Product[] =>
  p.variantGroup ? PRODUCTS.filter((x) => x.variantGroup === p.variantGroup).sort((a, b) => KIT_ORDER.indexOf(a.kit!) - KIT_ORDER.indexOf(b.kit!)) : [];
const KIT_ORDER: KitType[] = ['home', 'away', 'third', 'special'];


/**
 * The Jersey Nation 26/27 club range (thejerseynation.in, authorised by its owner; see
 * docs/ASSET_LICENSES.md). Prices there are in Indian rupees; they are converted at about 1.40 BDT per
 * INR and rounded to a price ending in 90, then tagged "To be confirmed" until the owner sets BDT prices.
 */
const INR_TO_BDT = 1.4;
const toBdt = (inr: number) => Math.round((inr * INR_TO_BDT) / 100) * 100 - 10;
const JN_EDITION = {
  fan: { label: 'Fan Kit', copy: 'Fan Version set: jersey and matching shorts. Regular fit, true to size, durable everyday fabric with embroidered or woven logos.' },
  master: { label: 'Master Version', copy: 'Master Version: premium fan-style quality with stitched detailing. Regular fit, true to size.' },
  player: { label: 'Player Version', copy: 'Player Version: slim athletic cut in ultra-light match fabric with heat-pressed logos. Size up if you prefer a looser fit.' },
} as const;
const darken = (hex: string, f = 0.85) =>
  '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');

const jerseyNation = (it: JerseyNationItem, id: string): Product => {
  const team = ALL_TEAMS.find((t) => t.slug === it.team)!;
  const ed = JN_EDITION[it.edition];
  const full = it.fullSleeveInr ? Math.round(((it.fullSleeveInr - it.priceInr) * INR_TO_BDT) / 50) * 50 : 0;
  return jersey({
    id, slug: `${it.team}-${it.kit}-${ed.label.toLowerCase().replace(/ /g, '-')}-26-27`,
    name: `${team.name} ${KIT_LABEL[it.kit]} ${ed.label} 26/27`,
    sport: 'football', team: it.team, edition: it.edition, kit: it.kit, season: '26/27',
    price: toBdt(it.priceInr), priceToConfirm: true, isNew: true,
    sleeves: full ? ['half', 'full'] : ['half'], ...(full ? { fullSleeveFee: full } : {}),
    photo: it.gallery[0], gallery: it.gallery, variantGroup: `${it.team}-${it.edition}-26-27`,
    jersey: { base: it.color, secondary: darken(it.color), trim: team.colors[1], pattern: 'plain', collar: 'crew' },
    description: ed.copy,
    details: [
      `${team.name} ${KIT_LABEL[it.kit]} kit, 2026/27 season.`,
      it.edition === 'fan' ? 'Set includes the jersey and matching shorts.' : 'Jersey only.',
      'Price converted from the supplier’s INR price; to be confirmed.',
      'Machine wash cold, inside out. Do not iron on printed areas.',
    ],
  });
};

const KIT_ORDER_JN: KitType[] = ['home', 'away', 'third'];
const ED_ORDER: JerseyNationItem['edition'][] = ['player', 'master', 'fan'];
const JN_PRODUCTS: Product[] = [...JERSEY_NATION]
  .sort((a, b) => a.team.localeCompare(b.team) || ED_ORDER.indexOf(a.edition) - ED_ORDER.indexOf(b.edition) || KIT_ORDER_JN.indexOf(a.kit) - KIT_ORDER_JN.indexOf(b.kit))
  .map((it, i) => jerseyNation(it, `jn${String(i + 1).padStart(3, '0')}`));

const ALL_PRODUCTS: Product[] = [
  // Football clubs (Jersey Freak BD range: names and prices from jerseyfreakbd.com, 2026-12-03)
  jersey({ id: 'p01', slug: 'real-madrid-away-26-27-player-full', name: 'Real Madrid 26/27 Away Jersey Full Sleeve - Player Edition', sport: 'football', team: 'real-madrid', edition: 'player', kit: 'away', season: '26/27', price: 1290, isNew: true, sleeves: ['full'],
    jersey: { base: '#1E2A52', secondary: '#2B3A6B', trim: '#C9A13B', pattern: 'plain', collar: 'v' } }),
  jersey({ id: 'p02', slug: 'barcelona-away-25-26-fan', name: 'Barcelona Away 2025/26 Jersey Fan Edition', sport: 'football', team: 'barcelona', edition: 'fan', kit: 'away', season: '25/26', price: 850, sleeves: ['half'],
    jersey: { base: '#E9E2D0', secondary: '#D8CFB8', trim: '#A50044', pattern: 'plain', collar: 'crew' } }),
  jersey({ id: 'p03', slug: 'manchester-united-home-25-26-fan', name: 'Manchester United 25-26 Home Fan Half', sport: 'football', team: 'manchester-united', edition: 'fan', kit: 'home', season: '25/26', price: 850, sleeves: ['half'],
    jersey: { base: '#D11A1A', secondary: '#B01414', trim: '#FFFFFF', pattern: 'plain', collar: 'polo' } }),
  jersey({ id: 'p04', slug: 'liverpool-away-25-26-fan', name: 'Liverpool Away 25-26 Fan Half', sport: 'football', team: 'liverpool', edition: 'fan', kit: 'away', season: '25/26', price: 850, sleeves: ['half'],
    jersey: { base: '#F4F4F0', secondary: '#E3E3DD', trim: '#C8102E', pattern: 'plain', collar: 'crew' } }),
  jersey({ id: 'p05', slug: 'manchester-united-third-25-26-player', name: 'Manchester United 25-26 Third Player Half', sport: 'football', team: 'manchester-united', edition: 'player', kit: 'third', season: '25/26', price: 1150, sleeves: ['half'],
    jersey: { base: '#F2EFE6', secondary: '#E2DED2', trim: '#111111', pattern: 'pinstripe', collar: 'crew' } }),
  jersey({ id: 'p06', slug: 'real-madrid-black-concept-25-26-player', name: 'Real Madrid 25-26 Black Concept Player Edition Half', sport: 'football', team: 'real-madrid', edition: 'player', kit: 'special', season: '25/26', price: 1150, sleeves: ['half'],
    jersey: { base: '#111111', secondary: '#1C1C1C', trim: '#C9A13B', pattern: 'plain', collar: 'crew' } }),
  jersey({ id: 'p07', slug: 'ac-milan-home-26-27-player', name: 'AC Milan 26-27 Home Kit Player Half Sleeve Jersey', sport: 'football', team: 'ac-milan', edition: 'player', kit: 'home', season: '26/27', price: 1150, isNew: true, sleeves: ['half'],
    jersey: { base: '#FB090B', secondary: '#111111', trim: '#111111', pattern: 'stripes', collar: 'crew' } }),
  jersey({ id: 'p08', slug: 'ac-milan-away-26-27-player', name: 'AC Milan 2026/27 Away Kit Player Version', sport: 'football', team: 'ac-milan', edition: 'player', kit: 'away', season: '26/27', price: 1150, isNew: true, sleeves: ['half'],
    jersey: { base: '#F7F7F5', secondary: '#E9E9E4', trim: '#FB090B', pattern: 'plain', collar: 'crew' } }),
  jersey({ id: 'p09', slug: 'al-ittihad-anniversary-25-26-player', name: 'Al-Ittihad FC 2025/26 Anniversary Player Version', sport: 'football', team: 'al-ittihad', edition: 'player', kit: 'special', season: '25/26', price: 1150, sleeves: ['half'],
    jersey: { base: '#111111', secondary: '#F2C500', trim: '#F2C500', pattern: 'stripes', collar: 'crew' } }),
  jersey({ id: 'p10', slug: 'river-plate-25-26-player', name: 'River Plate 2025/26 Player Kit Half', sport: 'football', team: 'river-plate', edition: 'player', kit: 'away', season: '25/26', price: 1150, sleeves: ['half'],
    jersey: { base: '#F7F7F5', secondary: '#E30613', trim: '#111111', pattern: 'sash', collar: 'crew' } }),
  jersey({ id: 'p24', slug: 'sheffield-united-home-24-25-fan', name: 'Sheffield United 24-25 Home Fan Half', sport: 'football', team: 'sheffield-united', edition: 'fan', kit: 'home', season: '24/25', price: 850, sleeves: ['half'],
    jersey: { base: '#EE2737', secondary: '#FFFFFF', trim: '#111111', pattern: 'stripes', collar: 'crew' } }),

  // Player Version 26/27 kit families (photos supplied by the owner, 2026-12-03). Each kit is its own
  // product so the cart, WhatsApp order and URL name the exact kit; `variantGroup` links them so the
  // product page can switch Home / Away / Third. Price follows the other 26/27 player half-sleeve jerseys.
  ...kitFamily('real-madrid', 'Real Madrid', 'rm', 'real-madrid-player-26-27', [
    { id: 'p30', kit: 'home', photos: 2, jersey: { base: '#F7F7F5', secondary: '#ECECE8', trim: '#0F4D3F', pattern: 'plain', collar: 'crew' } },
    { id: 'p31', kit: 'away', photos: 3, jersey: { base: '#0F4D45', secondary: '#13574E', trim: '#EDE6D2', pattern: 'plain', collar: 'v' } },
    { id: 'p32', kit: 'third', photos: 2, jersey: { base: '#D4567A', secondary: '#C94A6F', trim: '#F4E9D8', pattern: 'plain', collar: 'v' } },
  ]),
  ...kitFamily('barcelona', 'FC Barcelona', 'fcb', 'barcelona-player-26-27', [
    { id: 'p33', kit: 'home', photos: 3, jersey: { base: '#A50044', secondary: '#1D3C8F', trim: '#0B1A3A', pattern: 'stripes', collar: 'crew' } },
    { id: 'p34', kit: 'away', photos: 3, jersey: { base: '#16131F', secondary: '#4B2A8A', trim: '#C9A86A', pattern: 'plain', collar: 'crew' } },
    { id: 'p35', kit: 'third', photos: 3, jersey: { base: '#3FE0D0', secondary: '#36CDBE', trim: '#1B2A5C', pattern: 'plain', collar: 'crew' } },
  ]),

  // The Jersey Nation 26/27 club range (see JN_PRODUCTS above)
  ...JN_PRODUCTS,

  // Nations (World Cup 2026)
  jersey({ id: 'p11', slug: 'argentina-home-26-player', name: 'Argentina 2026 World Cup Home Kit Player Version Half', sport: 'football', team: 'argentina', edition: 'player', kit: 'home', season: '2026', price: 1190, isNew: true, sleeves: ['half'],
    jersey: { base: '#FFFFFF', secondary: '#75AADB', trim: '#111111', pattern: 'stripes', collar: 'crew' } }),
  jersey({ id: 'p12', slug: 'brazil-away-26-player', name: 'Brazil World Cup 2026 Away Kit Player Edition', sport: 'football', team: 'brazil', edition: 'player', kit: 'away', season: '2026', price: 1190, isNew: true, sleeves: ['half'],
    jersey: { base: '#0B3D91', secondary: '#0A3480', trim: '#FFDF00', pattern: 'plain', collar: 'v' } }),
  jersey({ id: 'p13', slug: 'portugal-home-26-player', name: 'Portugal World Cup 2026 Home Kit Player Edition', sport: 'football', team: 'portugal', edition: 'player', kit: 'home', season: '2026', price: 1190, sleeves: ['half'],
    jersey: { base: '#C8102E', secondary: '#046A38', trim: '#FFD100', pattern: 'plain', collar: 'polo' } }),
  jersey({ id: 'p14', slug: 'germany-away-26-player-full', name: 'Germany World Cup 2026 Away Kit Player Edition Full Sleeve', sport: 'football', team: 'germany', edition: 'player', kit: 'away', season: '2026', price: 1290, sleeves: ['full'],
    jersey: { base: '#111111', secondary: '#1C1C1C', trim: '#DD0000', pattern: 'chevron', collar: 'crew' } }),
  jersey({ id: 'p25', slug: 'argentina-terrace-icons-26-player', name: 'Argentina Terrace Icons Kit WC-26 Player Version Half', sport: 'football', team: 'argentina', edition: 'player', kit: 'away', season: '2026', price: 1190, sleeves: ['half'],
    jersey: { base: '#1B2A4A', secondary: '#75AADB', trim: '#FFFFFF', pattern: 'plain', collar: 'crew' } }),
  jersey({ id: 'p26', slug: 'spain-home-26-champion', name: 'Spain World Cup Home Kit 2026 Champion Jersey', sport: 'football', team: 'spain', edition: 'player', kit: 'home', season: '2026', price: 1190, sleeves: ['half'],
    jersey: { base: '#C60B1E', secondary: '#A80919', trim: '#FFC400', pattern: 'plain', collar: 'crew' } }),
  jersey({ id: 'p27', slug: 'morocco-away-26', name: 'Morocco 2026 World Cup Away Jersey', sport: 'football', team: 'morocco', edition: 'player', kit: 'away', season: '2026', price: 1190, sleeves: ['half'],
    jersey: { base: '#F7F7F5', secondary: '#E9E9E4', trim: '#C1272D', pattern: 'plain', collar: 'crew' } }),
  jersey({ id: 'p28', slug: 'canada-home-26-player', name: 'Canada 2026 World Cup Home Kit Player Half', sport: 'football', team: 'canada', edition: 'player', kit: 'home', season: '2026', price: 1190, sleeves: ['half'],
    jersey: { base: '#D80621', secondary: '#B8051C', trim: '#FFFFFF', pattern: 'plain', collar: 'crew' } }),
  jersey({ id: 'p15', slug: 'argentina-home-26-kids', name: 'Argentina World Cup 2026 Home Kit Kids', sport: 'football', team: 'argentina', edition: 'kids', kit: 'home', season: '2026', price: 950, sizes: KIDS, sleeves: ['half'],
    jersey: { base: '#FFFFFF', secondary: '#75AADB', trim: '#111111', pattern: 'stripes', collar: 'crew' } }),
  jersey({ id: 'p29', slug: 'brazil-away-26-kids', name: 'Brazil World Cup 2026 Away Kit Kids', sport: 'football', team: 'brazil', edition: 'kids', kit: 'away', season: '2026', price: 950, sizes: KIDS, sleeves: ['half'],
    jersey: { base: '#0B3D91', secondary: '#0A3480', trim: '#FFDF00', pattern: 'plain', collar: 'v' } }),

  // Retro
  jersey({ id: 'p16', slug: 'brazil-retro-1970', name: 'Brazil Retro 1970 Jersey', sport: 'football', team: 'brazil', edition: 'retro', kit: 'home', season: '1970', price: 1190, sleeves: ['half'],
    jersey: { base: '#FFDF00', secondary: '#FFDF00', trim: '#009C3B', pattern: 'plain', collar: 'crew' } }),
  jersey({ id: 'p17', slug: 'ac-milan-retro-1994', name: 'AC Milan Retro 1994 Jersey', sport: 'football', team: 'ac-milan', edition: 'retro', kit: 'home', season: '1994', price: 1190, sleeves: ['half', 'full'],
    jersey: { base: '#FB090B', secondary: '#111111', trim: '#FFFFFF', pattern: 'stripes', collar: 'polo' }, sizes: withOut(ADULT, ['M']) }),
  jersey({ id: 'p18', slug: 'manchester-united-retro-1999', name: 'Manchester United Retro 1999 Jersey', sport: 'football', team: 'manchester-united', edition: 'retro', kit: 'home', season: '1999', price: 1190, sleeves: ['half'],
    jersey: { base: '#D11A1A', secondary: '#D11A1A', trim: '#FFFFFF', pattern: 'plain', collar: 'polo' } }),

  // Cricket
  jersey({ id: 'p19', slug: 'bangladesh-cricket-odi-26-fan', name: 'Bangladesh Cricket ODI Jersey 2026', sport: 'cricket', team: 'bangladesh-cricket', edition: 'fan', kit: 'home', season: '2026', price: 890, isNew: true, sleeves: ['half', 'full'],
    jersey: { base: '#006A4E', secondary: '#F42A41', trim: '#F42A41', pattern: 'sash', collar: 'polo' } }),
  jersey({ id: 'p20', slug: 'bangladesh-cricket-t20-26-player', name: 'Bangladesh Cricket T20 Jersey 2026', sport: 'cricket', team: 'bangladesh-cricket', edition: 'player', kit: 'special', season: '2026', price: 1190, sleeves: ['half', 'full'],
    jersey: { base: '#0A5C44', secondary: '#F42A41', trim: '#FFFFFF', pattern: 'chevron', collar: 'v' } }),
  jersey({ id: 'p21', slug: 'bangladesh-cricket-kids', name: 'Bangladesh Cricket Kids Jersey 2026', sport: 'cricket', team: 'bangladesh-cricket', edition: 'kids', kit: 'home', season: '2026', price: 690, sizes: KIDS, sleeves: ['half'],
    jersey: { base: '#006A4E', secondary: '#F42A41', trim: '#F42A41', pattern: 'sash', collar: 'polo' } }),

  // Morise originals (fully customizable team kits)
  jersey({ id: 'p22', slug: 'morise-strike-custom-jersey', name: 'Morise Strike Custom Team Jersey', sport: 'football', edition: 'custom', kit: 'home', price: 690, isNew: true,
    jersey: { base: '#071526', secondary: '#C6FF32', trim: '#00CFEA', pattern: 'chevron', collar: 'v' },
    description: 'Morise original team jersey for clubs, schools and office teams. Add names and numbers for every player.' }),
  jersey({ id: 'p23', slug: 'morise-pulse-training-top', name: 'Morise Pulse Training Jersey', sport: 'training', edition: 'training', price: 590,
    jersey: { base: '#0E2A47', secondary: '#00CFEA', trim: '#C6FF32', pattern: 'hoops', collar: 'crew' },
    description: 'Light training jersey for practice and the gym.' }),

  // Sportswear & accessories
  { id: 'a01', slug: 'morise-match-shorts', name: 'Morise Match Shorts', type: 'shorts', sport: 'accessories', price: 450, sizes: ADULT, customizable: false, has3D: false,
    item: { base: '#071526', secondary: '#C6FF32', trim: '#FFFFFF' }, description: 'Lightweight match shorts with elastic waist and drawcord.', details: ['Sample product information.'] },
  { id: 'a02', slug: 'morise-grip-socks', name: 'Morise Grip Football Socks', type: 'socks', sport: 'accessories', price: 290, sizes: [{ label: 'Free size', inStock: true }], customizable: false, has3D: false,
    item: { base: '#FFFFFF', secondary: '#071526', trim: '#C6FF32' }, description: 'Knee-length socks with grip sole.', details: ['Sample product information.'] },
  { id: 'a03', slug: 'training-football-size-5', name: 'Training Football (Size 5)', type: 'ball', sport: 'accessories', price: 950, sizes: [{ label: 'Size 5', inStock: true }, { label: 'Size 4', inStock: false }], customizable: false, has3D: false,
    item: { base: '#FFFFFF', secondary: '#071526', trim: '#C6FF32' }, description: 'Machine-stitched training ball for turf and grass.', details: ['Sample product information.'] },
  { id: 'a04', slug: 'morise-shin-guards', name: 'Morise Shin Guards', type: 'shin-guards', sport: 'accessories', price: 390, sizes: [{ label: 'S', inStock: true }, { label: 'M', inStock: true }, { label: 'L', inStock: true }], customizable: false, has3D: false,
    item: { base: '#C6FF32', secondary: '#071526', trim: '#00CFEA' }, description: 'Light shin guards with foam backing.', details: ['Sample product information.'] },
  { id: 'a05', slug: 'morise-kit-bag', name: 'Morise Kit Bag', type: 'bag', sport: 'accessories', price: 1250, sizes: ONE, customizable: false, has3D: false,
    item: { base: '#0D2340', secondary: '#C6FF32', trim: '#00CFEA' }, description: 'Duffel bag with shoe compartment.', details: ['Sample product information.'] },
  { id: 'a06', slug: 'morise-sports-bottle', name: 'Morise Sports Bottle 750 ml', type: 'bottle', sport: 'accessories', price: 350, sizes: ONE, customizable: false, has3D: false,
    item: { base: '#00CFEA', secondary: '#071526', trim: '#C6FF32' }, description: 'BPA-free squeeze bottle.', details: ['Sample product information.'] },
  { id: 'a07', slug: 'morise-cap', name: 'Morise Sports Cap', type: 'cap', sport: 'accessories', price: 450, sizes: ONE, customizable: false, has3D: false,
    item: { base: '#071526', secondary: '#C6FF32', trim: '#FFFFFF' }, description: 'Curved-peak cap with adjustable strap.', details: ['Sample product information.'] },
  { id: 'a08', slug: 'english-willow-cricket-bat', name: 'Cricket Bat (Kashmir Willow)', type: 'bat', sport: 'accessories', price: 2490, sizes: [{ label: 'SH', inStock: true }, { label: 'Size 6', inStock: true }], customizable: false, has3D: false,
    item: { base: '#E8C98F', secondary: '#071526', trim: '#C6FF32' }, description: 'Kashmir willow bat for practice and club cricket.', details: ['Sample product information.'] },
  { id: 'a09', slug: 'morise-tracksuit', name: 'Morise Tracksuit', type: 'tracksuit', sport: 'training', price: 1890, sizes: ADULT, customizable: false, has3D: false,
    item: { base: '#071526', secondary: '#00CFEA', trim: '#C6FF32' }, description: 'Zip jacket and tapered pants.', details: ['Sample product information.'] },
];

// Attach downloaded photos (only those actually present in public/products/).
for (const p of ALL_PRODUCTS) {
  const photo = PHOTOS[p.id];
  if (photo) p.photo = photo;
}

/**
 * Products on sale. Only products with a real photo are listed: the site never shows a drawn jersey.
 * The others above (retro, cricket, Morise originals, gear) come back as soon as a photo is added.
 */
export const PRODUCTS: Product[] = ALL_PRODUCTS.filter((p) => p.photo);

/** Teams that have at least one listed product. */
export const TEAMS: Team[] = ALL_TEAMS.filter((t) => PRODUCTS.some((p) => p.team === t.slug));

/** Swaps in the catalogue loaded from the database (keeps the same arrays so every import sees it). */
export const replaceCatalog = (products: Product[]) => {
  PRODUCTS.splice(0, PRODUCTS.length, ...products);
  TEAMS.splice(0, TEAMS.length, ...ALL_TEAMS.filter((t) => PRODUCTS.some((p) => p.team === t.slug)));
};

/** Every known team, listed or not (the admin's team picker). */
export const ALL_TEAM_LIST: readonly Team[] = ALL_TEAMS;

export const productById = (id: string) => PRODUCTS.find((p) => p.id === id);
export const productBySlug = (slug: string) => PRODUCTS.find((p) => p.slug === slug);

/** Products featured in the hero (each has front and back photos). */
export const HERO_PRODUCT_IDS = ['p33', 'p30', 'p31', 'p35'];

/** Combos. Prices are sample values. Each combo needs an end date and only listed products. */
export const COMBOS: Combo[] = [];

export const EDITION_LABEL: Record<string, string> = {
  player: 'Player Edition',
  master: 'Master Version',
  fan: 'Fan Edition',
  kids: 'Kids',
  retro: 'Retro',
  training: 'Training',
  custom: 'Custom Team',
};
