/**
 * Imports the 26/27 club jerseys from The Jersey Nation (thejerseynation.in), converts their photos
 * to WebP in public/products/jn/ and writes src/data/jerseyNation.generated.ts.
 * Run: `node scripts/fetch-jersey-nation.mjs`
 *
 * The site's owner authorised this use (see docs/ASSET_LICENSES.md). Before committing, look at every
 * image in public/products/jn/: no people, models or avatars may appear on the site. Put the file name
 * (without .webp) of any such photo in EXCLUDE and run again.
 *
 * What is imported: Fan Kit, Master Version and Player Version of every club, Home / Away / Third.
 * Skipped: "<Player> Version" name-printed jerseys (the site's own name & number printing covers them),
 * the separate "(Full Sleeves)" listings (they become a full-sleeve option on the matching product), and
 * Real Madrid / FC Barcelona Player Version (already on the site with the owner's own photos).
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { toProductWebp } from './lib/cutout.mjs';

const COLLECTION = 'https://thejerseynation.in/collections/new-clubs-26-27-jerseys/products.json?limit=250';
const OUT = 'public/products/jn';
const SIZE = 900;
/** Only near-exact background colour is removed, so white jerseys on white keep their edges. */
const TOLERANCE = 6;
/** Photos on a soft grey gradient that need a wider match (their jerseys have no large white edges). */
const TOLERANCE_FOR = { 'newcastle-united-home-player-1': 16, 'newcastle-united-home-player-2': 10 };

/** Photos (file names without .webp) that show a person or are unusable. Reviewed by eye. */
const EXCLUDE = new Set([]);

const CLUBS = {
  'AC Milan': 'ac-milan', 'Al Nassr': 'al-nassr', Arsenal: 'arsenal', 'Aston Villa': 'aston-villa',
  'Atletico Madrid': 'atletico-madrid', Brighton: 'brighton', Chelsea: 'chelsea', 'Crystal Palace': 'crystal-palace',
  'FC Barcelona': 'barcelona', 'FC Bayern Munich': 'bayern-munich', 'Inter Miami': 'inter-miami', 'Inter Milan': 'inter-milan',
  Juventus: 'juventus', Liverpool: 'liverpool', 'Manchester City': 'manchester-city', 'Manchester United': 'manchester-united',
  Napoli: 'napoli', 'Newcastle United': 'newcastle-united', 'Real Madrid': 'real-madrid', Roma: 'roma',
};
const EDITION = { Kit: 'fan', 'Master Version': 'master', 'Player Version': 'player' };
const cleanClub = (s) =>
  s.replace('F.C Barcelona', 'FC Barcelona').replace('FC. Bayern', 'FC Bayern').replace(/^Ac Milan/, 'AC Milan').trim();

const tmp = join(tmpdir(), 'morise-jn');
mkdirSync(tmp, { recursive: true });
const listing = join(tmp, 'products.json');
execFileSync('curl', ['-fsSL', '--retry', '3', '-o', listing, COLLECTION]);
const { products } = JSON.parse(readFileSync(listing, 'utf8'));

// Kits that also come as a full-sleeve listing: club|kit -> prices per version (INR).
const fullSleeve = {};
for (const p of products) {
  const m = p.title.match(/^(.+?)\s+(Home|Away|Third)\s+26\/27\s+\(Full Sleeves\)/);
  if (!m) continue;
  const prices = {};
  for (const v of p.variants) {
    const ed = /Player/.test(v.title) ? 'player' : 'master';
    prices[ed] = Number(v.price);
  }
  fullSleeve[`${cleanClub(m[1])}|${m[2].toLowerCase()}`] = prices;
}

const items = [];
for (const p of products) {
  const title = p.title.trim();
  if (/Version -/.test(title) || /Full Sleeves/.test(title)) continue;
  const m = title.match(/^(.+?)\s+(Home|Away|Third)\s+(?:26\/27\s+)?(Kit|Master Version|Player Version)/);
  if (!m) { console.warn('skipped (unrecognised title):', title); continue; }
  const club = cleanClub(m[1]);
  const kit = m[2].toLowerCase();
  const edition = EDITION[m[3]];
  const team = CLUBS[club];
  if (!team) { console.warn('skipped (unknown club):', title); continue; }
  if (edition === 'player' && (team === 'real-madrid' || team === 'barcelona')) continue;
  items.push({ team, club, kit, edition, title, priceInr: Number(p.variants[0].price),
    fullSleeveInr: fullSleeve[`${club}|${kit}`]?.[edition], images: p.images.map((i) => i.src.split('?')[0]) });
}

mkdirSync(OUT, { recursive: true });
for (const f of readdirSync(OUT)) if (f.endsWith('.webp')) rmSync(join(OUT, f));

const rows = [];
for (const it of items) {
  const base = `${it.team}-${it.kit}-${it.edition}`;
  const gallery = [];
  for (const [i, url] of it.images.entries()) {
    const name = `${base}-${i + 1}`;
    if (EXCLUDE.has(name)) continue;
    const raw = join(tmp, name + url.slice(url.lastIndexOf('.')));
    try {
      execFileSync('curl', ['-fsSL', '--retry', '3', '-o', raw, url]);
      const removed = await toProductWebp(raw, join(OUT, `${name}.webp`), SIZE, undefined, TOLERANCE_FOR[name] ?? TOLERANCE);
      if (!removed) console.warn('background kept (not plain light):', name);
      gallery.push(`/products/jn/${name}.webp`);
    } catch (e) {
      console.error('failed', name, e.message.split('\n')[0]);
    }
  }
  if (!gallery.length) continue;
  // Main colour of the front photo (centre of the chest) drives the drawn fallback and 3D texture.
  const { data } = await sharp(join(OUT, gallery[0].split('/').pop()))
    .extract({ left: 330, top: 330, width: 240, height: 240 }).flatten({ background: '#ffffff' }).resize(1, 1).raw()
    .toBuffer({ resolveWithObject: true });
  const color = '#' + [...data.subarray(0, 3)].map((n) => n.toString(16).padStart(2, '0')).join('').toUpperCase();
  rows.push({ team: it.team, kit: it.kit, edition: it.edition, title: it.title, priceInr: it.priceInr,
    ...(it.fullSleeveInr ? { fullSleeveInr: it.fullSleeveInr } : {}), color, gallery });
  console.log('ok', base, gallery.length);
}

writeFileSync('src/data/jerseyNation.generated.ts', `/**
 * GENERATED by scripts/fetch-jersey-nation.mjs. Do not edit by hand.
 * The Jersey Nation 26/27 club jerseys: source title, price in INR, full-sleeve price in INR (if offered),
 * main colour of the front photo, and the WebP gallery in public/products/jn/.
 */
import type { KitType } from '../types';

export interface JerseyNationItem {
  team: string;
  kit: KitType;
  edition: 'fan' | 'master' | 'player';
  title: string;
  priceInr: number;
  fullSleeveInr?: number;
  color: string;
  gallery: string[];
}

export const JERSEY_NATION: JerseyNationItem[] = ${JSON.stringify(rows, null, 2)};
`);
console.log(`${rows.length} products, ${rows.reduce((n, r) => n + r.gallery.length, 0)} photos written`);
