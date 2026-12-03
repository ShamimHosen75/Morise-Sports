/**
 * Removes the plain studio background from a product photo so the jersey sits directly on the site's card.
 *
 * The background colour is read from each of the photo's corners (or, for a photo already padded with
 * transparency, from the pixels next to that padding). Only a light, neutral colour (white or light
 * grey) counts as background; otherwise that part is left alone. Pixels connected to those
 * corners whose colour is close to the background are made transparent, so white areas inside a jersey
 * stay. The boundary gets a soft edge to avoid a light halo.
 */
import sharp from 'sharp';

const TOLERANCE = 18; // colour distance from the background that still counts as background
const FADE = 22; // boundary pixels up to TOLERANCE + FADE away fade from transparent to solid

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[s.length >> 1]; };

/** Returns { buffer (raw RGBA), info, removed } with the background made transparent. */
export const cutout = async (input, tolerance = TOLERANCE, { padded = false } = {}) => {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const n = w * h;
  const at = (i, c) => data[i * 4 + c];
  const clear = (i) => at(i, 3) < 16;

  // Each background patch is flood-filled with its own colour, so a soft gradient background still
  // comes out. Patches: the transparent padding (with the pixels next to it), or else the four corners.
  const groups = [];
  const seeds = [];
  for (let i = 0; i < n; i++) if (clear(i)) seeds.push(i);
  // A photo that is already transparent is left alone, unless it is one of our own earlier exports
  // (`padded`): a photo with its background box inside transparent padding.
  if (seeds.length > n * 0.01 && !padded) return { removed: 0 };
  if (seeds.length > n * 0.01) {
    const sample = [];
    for (const i of seeds) {
      const x = i % w;
      for (const j of [i - 1, i + 1, i - w, i + w]) {
        if (j < 0 || j >= n || Math.abs((j % w) - x) > 1 || clear(j)) continue;
        sample.push(j);
      }
    }
    groups.push({ seeds, sample });
  } else {
    for (const [cx, cy] of [[0, 0], [w - 6, 0], [0, h - 6], [w - 6, h - 6]]) {
      const p = [];
      for (let y = cy; y < cy + 6; y++) for (let x = cx; x < cx + 6; x++) p.push(y * w + x);
      groups.push({ seeds: p, sample: p });
    }
  }

  const isBg = new Uint8Array(n);
  const dist = new Float32Array(n).fill(Infinity);
  const queue = new Int32Array(n);
  for (const { seeds: gs, sample } of groups) {
    if (sample.length < 30) continue;
    const bg = [0, 1, 2].map((c) => median(sample.map((i) => at(i, c))));
    // Only a light, neutral background is removed.
    if (Math.min(...bg) < 170 || Math.max(...bg) - Math.min(...bg) > 30) continue;
    const d = (i) => Math.hypot(at(i, 0) - bg[0], at(i, 1) - bg[1], at(i, 2) - bg[2]);
    let head = 0, tail = 0;
    const seen = new Uint8Array(n);
    for (const i of gs) if (!seen[i]) { seen[i] = 1; queue[tail++] = i; }
    while (head < tail) {
      const i = queue[head++];
      isBg[i] = 1;
      const x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j < 0 || j >= n || seen[j]) continue;
        const dj = d(j);
        if (dj < dist[j]) dist[j] = dj;
        if (clear(j) || dj < tolerance) { seen[j] = 1; queue[tail++] = j; }
      }
    }
  }
  if (!isBg.some((v, i) => v && !clear(i))) return { removed: 0 };
  const out = Buffer.from(data);
  let removed = 0;
  for (let i = 0; i < n; i++) {
    if (isBg[i]) { if (!clear(i)) removed++; out[i * 4 + 3] = 0; continue; }
    const x = i % w;
    const touches = (x > 0 && isBg[i - 1]) || (x < w - 1 && isBg[i + 1]) || (i >= w && isBg[i - w]) || (i + w < n && isBg[i + w]);
    if (touches) out[i * 4 + 3] = Math.min(out[i * 4 + 3], Math.round(255 * Math.min(1, (dist[i] - tolerance) / FADE)));
  }
  // Drop small leftover specks (shadow bits, frame lines) that are not connected to the jersey.
  const comp = new Int32Array(n).fill(-1);
  const sizes = [];
  for (let s0 = 0; s0 < n; s0++) {
    if (comp[s0] !== -1 || out[s0 * 4 + 3] < 16) continue;
    const id = sizes.length;
    let head = 0, tail = 0;
    queue[tail++] = s0; comp[s0] = id;
    while (head < tail) {
      const i = queue[head++];
      const x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j < 0 || j >= n || comp[j] !== -1 || out[j * 4 + 3] < 16) continue;
        comp[j] = id; queue[tail++] = j;
      }
    }
    sizes.push(tail);
  }
  const biggest = Math.max(0, ...sizes);
  for (let i = 0; i < n; i++) if (comp[i] !== -1 && sizes[comp[i]] < biggest * 0.04) out[i * 4 + 3] = 0;
  return { buffer: out, info: { width: w, height: h, channels: 4 }, removed: removed / n };
};

/**
 * Cut out the background, then trim and fit into a transparent square WebP.
 * `tolerance` lowers how far from the background colour still counts as background (use a low value
 * for white jerseys on white). `crop` (fractions { left, top, width, height }) first cuts a framed flyer down to the jersey.
 */
export const toProductWebp = async (input, file, size = 900, crop, tolerance, opts) => {
  if (crop) {
    const { width, height } = await sharp(input).metadata();
    input = await sharp(input).extract({ left: Math.round(crop.left * width), top: Math.round(crop.top * height),
      width: Math.round(crop.width * width), height: Math.round(crop.height * height) }).png().toBuffer();
  }
  const cut = await cutout(input, tolerance, opts);
  const base = cut.buffer ? sharp(cut.buffer, { raw: cut.info }) : sharp(input);
  const trimmed = await base.trim({ threshold: 12 }).png().toBuffer();
  await sharp(trimmed)
    .resize(size, size, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
    .webp({ quality: 82, alphaQuality: 90 })
    .toFile(file);
  return cut.removed;
};
