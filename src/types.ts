export type Sport = 'football' | 'cricket' | 'training' | 'accessories';
export type Edition = 'player' | 'master' | 'fan' | 'kids' | 'retro' | 'training' | 'custom';
export type Sleeve = 'half' | 'full';
export type KitType = 'home' | 'away' | 'third' | 'special';
export type Pattern = 'plain' | 'stripes' | 'hoops' | 'sash' | 'halves' | 'pinstripe' | 'chevron' | 'shoulders';
export type Collar = 'crew' | 'v' | 'polo';

export type ProductType =
  | 'jersey'
  | 'shorts'
  | 'socks'
  | 'ball'
  | 'bottle'
  | 'bag'
  | 'shin-guards'
  | 'cap'
  | 'bat'
  | 'tracksuit';

/** Colours and pattern used to draw a jersey (2D art and 3D texture share this). */
export interface JerseyDesign {
  base: string;
  secondary: string;
  trim: string;
  pattern: Pattern;
  collar: Collar;
}

/** Colours used to draw a non-jersey product. */
export interface ItemDesign {
  base: string;
  secondary: string;
  trim: string;
}

export interface SizeOption {
  label: string;
  inStock: boolean;
}

export interface Team {
  slug: string;
  name: string;
  short: string;
  kind: 'club' | 'nation';
  sport: 'football' | 'cricket';
  league?: string;
  colors: [string, string];
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  type: ProductType;
  sport: Sport;
  team?: string; // team slug
  edition?: Edition;
  kit?: KitType;
  season?: string;
  price: number;
  /** Only set when an approved regular price exists. Never invented to show a discount. */
  regularPrice?: number;
  /** Price converted from another currency and not yet confirmed by the owner; the UI tags it "To be confirmed". */
  priceToConfirm?: boolean;
  sizes: SizeOption[];
  sleeves?: Sleeve[];
  /** Extra charge for full sleeve, if offered. */
  fullSleeveFee?: number;
  customizable: boolean;
  has3D: boolean;
  isNew?: boolean;
  jersey?: JerseyDesign;
  item?: ItemDesign;
  /** Real product photo (front view), served from /public. Falls back to drawn art when absent. */
  photo?: string;
  /** Extra real photos (front first, then back and close-ups). When set, the product page shows these. */
  gallery?: string[];
  /** Kits of the same jersey (e.g. Home / Away / Third) share a group id; the product page lets shoppers switch between them. */
  variantGroup?: string;
  description: string;
  details: string[];
}

export interface Customization {
  name: string;
  number: string;
  font: string;
  color: string;
  badge: string | null;
}

export interface CartLine {
  key: string;
  productId: string;
  size: string;
  sleeve?: Sleeve;
  qty: number;
  unitPrice: number;
  customization?: Customization;
  customizationFee: number;
  /** Lines added as one Matchday Kit share a group id. */
  kitGroup?: string;
}

export interface Combo {
  slug: string;
  title: string;
  description: string;
  productIds: string[];
  price: number;
  /** ISO date. Combos always need an end date and render an Ended state after it. */
  endsAt: string;
}
