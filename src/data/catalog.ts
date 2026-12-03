/**
 * SAMPLE CATALOGUE (Option A: products live in code).
 *
 * ⚠️ Prices, stock and descriptions here are demo values, not confirmed by the owner.
 * Product images are drawn procedurally from the colours below (no team crests, sponsor
 * logos or competitor photos are used). Replace with authorised photography and verified
 * product facts before launch. `regularPrice` is only set where a real regular price exists.
 */
import type { Combo, JerseyDesign, Product, SizeOption, Team } from '../types';

export const TEAMS: Team[] = [
  { slug: 'real-madrid', name: 'Real Madrid', short: 'RMA', kind: 'club', sport: 'football', league: 'La Liga', colors: ['#FFFFFF', '#C9A13B'] },
  { slug: 'barcelona', name: 'FC Barcelona', short: 'FCB', kind: 'club', sport: 'football', league: 'La Liga', colors: ['#A50044', '#004D98'] },
  { slug: 'manchester-united', name: 'Manchester United', short: 'MUN', kind: 'club', sport: 'football', league: 'Premier League', colors: ['#DA291C', '#111111'] },
  { slug: 'liverpool', name: 'Liverpool', short: 'LIV', kind: 'club', sport: 'football', league: 'Premier League', colors: ['#C8102E', '#00B2A9'] },
  { slug: 'arsenal', name: 'Arsenal', short: 'ARS', kind: 'club', sport: 'football', league: 'Premier League', colors: ['#EF0107', '#FFFFFF'] },
  { slug: 'manchester-city', name: 'Manchester City', short: 'MCI', kind: 'club', sport: 'football', league: 'Premier League', colors: ['#6CABDD', '#1C2C5B'] },
  { slug: 'ac-milan', name: 'AC Milan', short: 'ACM', kind: 'club', sport: 'football', league: 'Serie A', colors: ['#FB090B', '#111111'] },
  { slug: 'bayern', name: 'Bayern Munich', short: 'FCB', kind: 'club', sport: 'football', league: 'Bundesliga', colors: ['#DC052D', '#0066B2'] },
  { slug: 'argentina', name: 'Argentina', short: 'ARG', kind: 'nation', sport: 'football', colors: ['#75AADB', '#FFFFFF'] },
  { slug: 'brazil', name: 'Brazil', short: 'BRA', kind: 'nation', sport: 'football', colors: ['#FFDF00', '#009C3B'] },
  { slug: 'portugal', name: 'Portugal', short: 'POR', kind: 'nation', sport: 'football', colors: ['#C8102E', '#046A38'] },
  { slug: 'germany', name: 'Germany', short: 'GER', kind: 'nation', sport: 'football', colors: ['#FFFFFF', '#111111'] },
  { slug: 'bangladesh-cricket', name: 'Bangladesh', short: 'BAN', kind: 'nation', sport: 'cricket', colors: ['#006A4E', '#F42A41'] },
];

export const teamBySlug = (slug?: string): Team | undefined => TEAMS.find((t) => t.slug === slug);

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
    has3D: true,
    sizes: ADULT,
    sleeves: ['half', 'full'],
    fullSleeveFee: 100,
    description: editionCopy,
    details: ['Sample product information — to be replaced with supplier-verified details.', 'Machine wash cold, inside out.', 'Do not iron on printed areas.'],
    ...p,
  };
};

export const PRODUCTS: Product[] = [
  // Football clubs
  jersey({ id: 'p01', slug: 'real-madrid-home-26-27-player', name: 'Real Madrid Home Jersey 26/27', sport: 'football', team: 'real-madrid', edition: 'player', kit: 'home', season: '26/27', price: 1290, isNew: true,
    jersey: { base: '#F7F7F5', secondary: '#E9E6DC', trim: '#C9A13B', pattern: 'plain', collar: 'crew' } }),
  jersey({ id: 'p02', slug: 'barcelona-home-26-27-fan', name: 'Barcelona Home Jersey 26/27', sport: 'football', team: 'barcelona', edition: 'fan', kit: 'home', season: '26/27', price: 990, isNew: true,
    jersey: { base: '#A50044', secondary: '#1B3D8F', trim: '#EDBB00', pattern: 'stripes', collar: 'crew' } }),
  jersey({ id: 'p03', slug: 'manchester-united-home-26-27-player', name: 'Manchester United Home Jersey 26/27', sport: 'football', team: 'manchester-united', edition: 'player', kit: 'home', season: '26/27', price: 1290,
    jersey: { base: '#D11A1A', secondary: '#B01414', trim: '#111111', pattern: 'pinstripe', collar: 'polo' }, sizes: withOut(ADULT, ['S']) }),
  jersey({ id: 'p04', slug: 'liverpool-home-26-27-fan', name: 'Liverpool Home Jersey 26/27', sport: 'football', team: 'liverpool', edition: 'fan', kit: 'home', season: '26/27', price: 990,
    jersey: { base: '#C8102E', secondary: '#A30D25', trim: '#00B2A9', pattern: 'shoulders', collar: 'v' } }),
  jersey({ id: 'p05', slug: 'arsenal-home-26-27-fan', name: 'Arsenal Home Jersey 26/27', sport: 'football', team: 'arsenal', edition: 'fan', kit: 'home', season: '26/27', price: 990,
    jersey: { base: '#EF0107', secondary: '#FFFFFF', trim: '#063672', pattern: 'shoulders', collar: 'crew' } }),
  jersey({ id: 'p06', slug: 'manchester-city-home-26-27-player', name: 'Manchester City Home Jersey 26/27', sport: 'football', team: 'manchester-city', edition: 'player', kit: 'home', season: '26/27', price: 1290,
    jersey: { base: '#6CABDD', secondary: '#5C9BCB', trim: '#1C2C5B', pattern: 'plain', collar: 'v' } }),
  jersey({ id: 'p07', slug: 'ac-milan-home-26-27-fan', name: 'AC Milan Home Jersey 26/27', sport: 'football', team: 'ac-milan', edition: 'fan', kit: 'home', season: '26/27', price: 990,
    jersey: { base: '#FB090B', secondary: '#111111', trim: '#111111', pattern: 'stripes', collar: 'crew' } }),
  jersey({ id: 'p08', slug: 'bayern-home-26-27-fan', name: 'Bayern Munich Home Jersey 26/27', sport: 'football', team: 'bayern', edition: 'fan', kit: 'home', season: '26/27', price: 990,
    jersey: { base: '#DC052D', secondary: '#B8001F', trim: '#FFFFFF', pattern: 'chevron', collar: 'crew' }, sizes: withOut(ADULT, ['XXL']) }),
  jersey({ id: 'p09', slug: 'real-madrid-away-26-27-fan', name: 'Real Madrid Away Jersey 26/27', sport: 'football', team: 'real-madrid', edition: 'fan', kit: 'away', season: '26/27', price: 990,
    jersey: { base: '#1E2A52', secondary: '#2B3A6B', trim: '#C9A13B', pattern: 'halves', collar: 'v' } }),
  jersey({ id: 'p10', slug: 'liverpool-third-26-27-player', name: 'Liverpool Third Jersey 26/27', sport: 'football', team: 'liverpool', edition: 'player', kit: 'third', season: '26/27', price: 1290, isNew: true,
    jersey: { base: '#0B1E2E', secondary: '#123247', trim: '#00B2A9', pattern: 'sash', collar: 'crew' } }),

  // Nations
  jersey({ id: 'p11', slug: 'argentina-home-26-fan', name: 'Argentina Home Jersey 2026', sport: 'football', team: 'argentina', edition: 'fan', kit: 'home', season: '2026', price: 1090, isNew: true,
    jersey: { base: '#FFFFFF', secondary: '#75AADB', trim: '#111111', pattern: 'stripes', collar: 'crew' } }),
  jersey({ id: 'p12', slug: 'brazil-home-26-player', name: 'Brazil Home Jersey 2026', sport: 'football', team: 'brazil', edition: 'player', kit: 'home', season: '2026', price: 1290,
    jersey: { base: '#FFDF00', secondary: '#F4CF00', trim: '#009C3B', pattern: 'plain', collar: 'v' } }),
  jersey({ id: 'p13', slug: 'portugal-home-26-fan', name: 'Portugal Home Jersey 2026', sport: 'football', team: 'portugal', edition: 'fan', kit: 'home', season: '2026', price: 1090,
    jersey: { base: '#C8102E', secondary: '#046A38', trim: '#FFD100', pattern: 'halves', collar: 'polo' } }),
  jersey({ id: 'p14', slug: 'germany-home-26-fan', name: 'Germany Home Jersey 2026', sport: 'football', team: 'germany', edition: 'fan', kit: 'home', season: '2026', price: 1090,
    jersey: { base: '#FFFFFF', secondary: '#111111', trim: '#DD0000', pattern: 'chevron', collar: 'crew' } }),
  jersey({ id: 'p15', slug: 'argentina-home-26-kids', name: 'Argentina Home Kids Jersey 2026', sport: 'football', team: 'argentina', edition: 'kids', kit: 'home', season: '2026', price: 790, sizes: KIDS, sleeves: ['half'],
    jersey: { base: '#FFFFFF', secondary: '#75AADB', trim: '#111111', pattern: 'stripes', collar: 'crew' } }),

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

export const productById = (id: string) => PRODUCTS.find((p) => p.id === id);
export const productBySlug = (slug: string) => PRODUCTS.find((p) => p.slug === slug);

/** Products featured in the stadium hero. */
export const HERO_PRODUCT_IDS = ['p01', 'p02', 'p19', 'p22'];

/** Combos. Prices are sample values. Each combo needs an end date. */
export const COMBOS: Combo[] = [
  { slug: 'matchday-starter', title: 'Matchday Starter', description: 'Any fan jersey look: Morise Strike jersey, match shorts and grip socks.', productIds: ['p22', 'a01', 'a02'], price: 1290, endsAt: '2027-01-31' },
  { slug: 'training-pack', title: 'Training Pack', description: 'Pulse training jersey, shorts, shin guards and bottle.', productIds: ['p23', 'a01', 'a04', 'a06'], price: 1590, endsAt: '2027-02-28' },
  { slug: 'eid-cricket-pack', title: 'Cricket Fan Pack', description: 'Bangladesh ODI jersey and Morise cap.', productIds: ['p19', 'a07'], price: 1190, endsAt: '2026-11-30' },
];

export const EDITION_LABEL: Record<string, string> = {
  player: 'Player Edition',
  fan: 'Fan Edition',
  kids: 'Kids',
  retro: 'Retro',
  training: 'Training',
  custom: 'Custom Team',
};
