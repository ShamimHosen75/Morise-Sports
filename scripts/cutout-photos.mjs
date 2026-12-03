/**
 * Makes the background of existing product photos transparent, in place.
 * Run: `node scripts/cutout-photos.mjs public/products/kits` (folders or .webp files).
 * Used for photos that have no downloadable original (the owner's uploaded kit photos); the fetch
 * scripts already apply the same cut-out to the photos they download.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { toProductWebp } from './lib/cutout.mjs';

const files = process.argv.slice(2).flatMap((p) =>
  statSync(p).isDirectory() ? readdirSync(p).filter((f) => f.endsWith('.webp')).map((f) => join(p, f)) : [p]);
for (const f of files) {
  const removed = await toProductWebp(readFileSync(f), f, 900, undefined, undefined, { padded: true });
  console.log(removed ? 'ok' : 'background kept (not plain light):', f);
}
