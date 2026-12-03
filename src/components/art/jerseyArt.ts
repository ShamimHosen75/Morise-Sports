/**
 * Procedural product art.
 *
 * There is no licensed photography or 3D scanning yet, so every product image is drawn
 * from its configured colours. The same `drawJersey` function produces the 2D card art,
 * the 2D customizer fallback AND the 3D model texture, so 2D and 3D always match.
 * No team crests, sponsor marks or third-party artwork are drawn.
 */
import type { Collar, ItemDesign, JerseyDesign, ProductType, Sleeve } from '../../types';

export interface PrintSpec {
  name: string;
  number: string;
  fontFamily: string;
  fontWeight: number;
  color: string;
  badge?: boolean;
}

export interface DrawOptions {
  side: 'front' | 'back';
  sleeve?: Sleeve;
  print?: PrintSpec;
  /** Bake soft fabric shading (2D images). Off for 3D textures, where lights do the shading. */
  shade?: boolean;
  /** Draw outline of the name/number print zone (customizer hint). */
  showPrintZone?: boolean;
}

type Pt = [number, number];

/** Silhouette in a 1000×1000 box. */
const outline = (sleeve: Sleeve): Pt[] =>
  sleeve === 'full'
    ? [[395, 70], [258, 112], [150, 230], [70, 520], [28, 860], [140, 880], [205, 560], [246, 400], [236, 950], [764, 950], [754, 400], [795, 560], [860, 880], [972, 860], [930, 520], [850, 230], [742, 112], [605, 70]]
    : [[395, 70], [252, 110], [120, 210], [30, 395], [168, 462], [240, 360], [232, 950], [768, 950], [760, 360], [832, 462], [970, 395], [880, 210], [748, 110], [605, 70]];

const neckDepth = (collar: Collar, side: 'front' | 'back') => (side === 'back' ? 22 : collar === 'v' ? 120 : collar === 'polo' ? 40 : 62);

const tracePath = (ctx: CanvasRenderingContext2D, sleeve: Sleeve, collar: Collar, side: 'front' | 'back') => {
  const pts = outline(sleeve);
  const d = neckDepth(collar, side);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    const [x, y] = pts[i];
    const [px, py] = pts[i - 1];
    // Slightly rounded corners by using quadratic curves through midpoints.
    const mx = (px + x) / 2;
    const my = (py + y) / 2;
    ctx.quadraticCurveTo(px, py, mx, my);
    if (i === pts.length - 1) ctx.quadraticCurveTo(x, y, x, y);
  }
  // Neckline back to start
  if (collar === 'v' && side === 'front') {
    ctx.lineTo(500, 70 + d);
    ctx.lineTo(395, 70);
  } else {
    ctx.quadraticCurveTo(500, 70 + d * 1.6, 395, 70);
  }
  ctx.closePath();
};

const drawPattern = (ctx: CanvasRenderingContext2D, j: JerseyDesign, sleeve: Sleeve) => {
  ctx.fillStyle = j.base;
  ctx.fillRect(0, 0, 1000, 1000);
  ctx.fillStyle = j.secondary;
  switch (j.pattern) {
    case 'stripes': {
      const w = 74;
      for (let x = 500 - w / 2 - w * 2 * 4; x < 1000; x += w * 2) ctx.fillRect(x, 0, w, 1000);
      break;
    }
    case 'pinstripe': {
      for (let x = 500 - 6 * 40; x < 1000; x += 40) ctx.fillRect(x, 0, 6, 1000);
      break;
    }
    case 'hoops': {
      for (let y = 180; y < 1000; y += 140) ctx.fillRect(0, y, 1000, 62);
      break;
    }
    case 'sash': {
      ctx.save();
      ctx.translate(500, 520);
      ctx.rotate(-Math.PI / 4.4);
      ctx.fillRect(-900, -70, 1800, 140);
      ctx.restore();
      break;
    }
    case 'halves': {
      ctx.fillRect(500, 0, 500, 1000);
      break;
    }
    case 'chevron': {
      ctx.beginPath();
      ctx.moveTo(150, 250); ctx.lineTo(500, 470); ctx.lineTo(850, 250);
      ctx.lineTo(850, 340); ctx.lineTo(500, 560); ctx.lineTo(150, 340);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'shoulders': {
      // Sleeves and shoulder yoke in secondary colour.
      ctx.fillRect(0, 0, sleeve === 'full' ? 246 : 240, 1000);
      ctx.fillRect(sleeve === 'full' ? 754 : 760, 0, 300, 1000);
      break;
    }
    case 'plain':
    default: {
      // Subtle tonal panel down the middle
      ctx.globalAlpha = 0.35;
      ctx.fillRect(380, 0, 240, 1000);
      ctx.globalAlpha = 1;
    }
  }
};

const drawTrim = (ctx: CanvasRenderingContext2D, j: JerseyDesign, sleeve: Sleeve, side: 'front' | 'back') => {
  ctx.strokeStyle = j.trim;
  ctx.lineCap = 'round';
  // Collar band
  const d = neckDepth(j.collar, side);
  ctx.lineWidth = j.collar === 'polo' ? 34 : 24;
  ctx.beginPath();
  if (j.collar === 'v' && side === 'front') {
    ctx.moveTo(392, 72); ctx.lineTo(500, 70 + d - 8); ctx.lineTo(608, 72);
  } else {
    ctx.moveTo(392, 72); ctx.quadraticCurveTo(500, 70 + d * 1.6 - 6, 608, 72);
  }
  ctx.stroke();
  if (j.collar === 'polo' && side === 'front') {
    ctx.fillStyle = j.trim;
    ctx.fillRect(488, 92, 24, 90);
    ctx.fillStyle = j.base;
    ctx.beginPath(); ctx.arc(500, 130, 6, 0, Math.PI * 2); ctx.arc(500, 160, 6, 0, Math.PI * 2); ctx.fill();
  }
  // Cuffs
  ctx.lineWidth = 26;
  ctx.beginPath();
  if (sleeve === 'full') {
    ctx.moveTo(38, 840); ctx.lineTo(132, 856);
    ctx.moveTo(962, 840); ctx.lineTo(868, 856);
  } else {
    ctx.moveTo(44, 384); ctx.lineTo(160, 440);
    ctx.moveTo(956, 384); ctx.lineTo(840, 440);
  }
  ctx.stroke();
  // Hem band
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = j.trim;
  ctx.fillRect(232, 930, 536, 20);
  ctx.globalAlpha = 1;
};

const drawShade = (ctx: CanvasRenderingContext2D) => {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const g = ctx.createLinearGradient(0, 0, 1000, 0);
  g.addColorStop(0, 'rgba(0,0,0,0.28)');
  g.addColorStop(0.24, 'rgba(0,0,0,0.08)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.06)');
  g.addColorStop(0.76, 'rgba(0,0,0,0.08)');
  g.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1000, 1000);
  const v = ctx.createLinearGradient(0, 0, 0, 1000);
  v.addColorStop(0, 'rgba(255,255,255,0.08)');
  v.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, 1000, 1000);
  // Soft fold lines
  ctx.strokeStyle = 'rgba(0,0,0,0.07)';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(330, 420); ctx.quadraticCurveTo(360, 700, 320, 930);
  ctx.moveTo(680, 440); ctx.quadraticCurveTo(650, 690, 690, 930);
  ctx.stroke();
  ctx.restore();
};

/** Luminance check so the print zone hint is visible on any base colour. */
const isLight = (hex: string) => {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 160;
};

const drawPrint = (ctx: CanvasRenderingContext2D, j: JerseyDesign, p: PrintSpec, showZone: boolean) => {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  if (showZone) {
    ctx.setLineDash([14, 12]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = isLight(j.base) ? 'rgba(7,21,38,0.35)' : 'rgba(198,255,50,0.6)';
    ctx.strokeRect(300, 190, 400, 96);
    ctx.strokeRect(330, 310, 340, 330);
    ctx.setLineDash([]);
  }
  const outlineCol = isLight(p.color) ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.25)';
  if (p.name) {
    const name = p.name.toUpperCase();
    let size = 92;
    ctx.font = `${p.fontWeight} ${size}px ${p.fontFamily}`;
    // Shrink long names to fit the print zone (max width 400)
    const w = ctx.measureText(name).width;
    if (w > 400) size = Math.max(44, Math.floor((size * 400) / w));
    ctx.font = `${p.fontWeight} ${size}px ${p.fontFamily}`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = outlineCol;
    ctx.strokeText(name, 500, 272);
    ctx.fillStyle = p.color;
    ctx.fillText(name, 500, 272);
  }
  if (p.number) {
    ctx.font = `${p.fontWeight} 340px ${p.fontFamily}`;
    ctx.lineWidth = 6;
    ctx.strokeStyle = outlineCol;
    ctx.strokeText(p.number, 500, 620);
    ctx.fillStyle = p.color;
    ctx.fillText(p.number, 500, 620);
  }
  ctx.restore();
};

const drawBadge = (ctx: CanvasRenderingContext2D, sleeve: Sleeve) => {
  // A neutral sleeve patch (no real competition artwork).
  const [x, y] = sleeve === 'full' ? [880, 330] : [880, 290];
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#C6FF32';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(x, y, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#071526';
  ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
};

/** Draws a jersey into a canvas of any size (art is laid out in a 1000×1000 box). */
export const drawJersey = (canvas: HTMLCanvasElement, j: JerseyDesign, o: DrawOptions) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const sleeve = o.sleeve ?? 'half';
  ctx.save();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.scale(canvas.width / 1000, canvas.height / 1000);
  // Mirror the back so sleeves line up when viewed from behind in 3D.
  tracePath(ctx, sleeve, j.collar, o.side);
  ctx.save();
  ctx.clip();
  drawPattern(ctx, j, sleeve);
  drawTrim(ctx, j, sleeve, o.side);
  if (o.side === 'front') {
    // Neutral chest placeholders (no crests or sponsor marks).
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = j.trim;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(612, 250); ctx.lineTo(668, 250); ctx.lineTo(668, 300); ctx.quadraticCurveTo(640, 328, 612, 300); ctx.closePath();
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (o.side === 'back' && o.print) drawPrint(ctx, j, o.print, !!o.showPrintZone);
  if (o.print?.badge && o.side === 'front') drawBadge(ctx, sleeve);
  if (o.shade) drawShade(ctx);
  ctx.restore();
  // Outline
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  tracePath(ctx, sleeve, j.collar, o.side);
  ctx.stroke();
  ctx.restore();
};

/* ---------- Non-jersey items ---------- */

export const drawItem = (canvas: HTMLCanvasElement, type: ProductType, d: ItemDesign) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.save();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.scale(canvas.width / 1000, canvas.height / 1000);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const outlineStroke = () => { ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.stroke(); };
  switch (type) {
    case 'shorts': {
      ctx.beginPath();
      ctx.moveTo(250, 220); ctx.lineTo(750, 220); ctx.lineTo(830, 760); ctx.lineTo(560, 790); ctx.lineTo(500, 470); ctx.lineTo(440, 790); ctx.lineTo(170, 760); ctx.closePath();
      ctx.fillStyle = d.base; ctx.fill(); outlineStroke();
      ctx.fillStyle = d.secondary; ctx.fillRect(250, 220, 500, 50);
      ctx.strokeStyle = d.secondary; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(760, 300); ctx.lineTo(815, 740); ctx.moveTo(240, 300); ctx.lineTo(185, 740); ctx.stroke();
      break;
    }
    case 'socks': {
      for (const dx of [-120, 120]) {
        ctx.save(); ctx.translate(500 + dx, 0);
        ctx.beginPath();
        ctx.moveTo(-70, 140); ctx.lineTo(70, 140); ctx.lineTo(70, 680); ctx.quadraticCurveTo(70, 760, 150, 790); ctx.lineTo(170, 860); ctx.quadraticCurveTo(0, 880, -70, 820); ctx.closePath();
        ctx.fillStyle = d.base; ctx.fill(); outlineStroke();
        ctx.fillStyle = d.secondary; ctx.fillRect(-70, 140, 140, 70);
        ctx.fillStyle = d.trim; ctx.fillRect(-70, 230, 140, 24);
        ctx.restore();
      }
      break;
    }
    case 'ball': {
      ctx.beginPath(); ctx.arc(500, 500, 330, 0, Math.PI * 2);
      const g = ctx.createRadialGradient(400, 380, 40, 500, 500, 340);
      g.addColorStop(0, '#FFFFFF'); g.addColorStop(1, '#D5DCE5');
      ctx.fillStyle = g; ctx.fill(); outlineStroke();
      const pent = (cx: number, cy: number, r: number, rot: number) => {
        ctx.beginPath();
        for (let i = 0; i < 5; i++) { const a = rot + (i * 2 * Math.PI) / 5; const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
        ctx.closePath(); ctx.fillStyle = d.secondary; ctx.fill();
      };
      pent(500, 500, 95, -Math.PI / 2);
      for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5 + Math.PI / 5; pent(500 + 245 * Math.cos(a), 500 + 245 * Math.sin(a), 70, a); }
      ctx.strokeStyle = d.trim; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(500, 500, 330, -0.3, 0.6); ctx.stroke();
      break;
    }
    case 'bottle': {
      ctx.beginPath(); ctx.roundRect(370, 260, 260, 600, 60); ctx.fillStyle = d.base; ctx.fill(); outlineStroke();
      ctx.fillStyle = d.secondary; ctx.beginPath(); ctx.roundRect(400, 150, 200, 130, 30); ctx.fill();
      ctx.fillRect(470, 100, 60, 60);
      ctx.fillStyle = d.trim; ctx.fillRect(370, 470, 260, 60);
      break;
    }
    case 'bag': {
      ctx.strokeStyle = d.secondary; ctx.lineWidth = 30; ctx.beginPath(); ctx.moveTo(380, 380); ctx.quadraticCurveTo(500, 180, 620, 380); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(170, 360, 660, 380, 120); ctx.fillStyle = d.base; ctx.fill(); outlineStroke();
      ctx.fillStyle = d.secondary; ctx.fillRect(170, 520, 660, 30);
      ctx.fillStyle = d.trim; ctx.beginPath(); ctx.roundRect(420, 600, 160, 70, 18); ctx.fill();
      break;
    }
    case 'shin-guards': {
      for (const dx of [-130, 130]) {
        ctx.beginPath(); ctx.ellipse(500 + dx, 500, 110, 290, 0, 0, Math.PI * 2); ctx.fillStyle = d.base; ctx.fill(); outlineStroke();
        ctx.fillStyle = d.secondary; ctx.beginPath(); ctx.ellipse(500 + dx, 520, 60, 200, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = d.trim; ctx.fillRect(470 + dx, 260, 60, 20);
      }
      break;
    }
    case 'cap': {
      ctx.beginPath(); ctx.moveTo(220, 600); ctx.quadraticCurveTo(230, 260, 520, 250); ctx.quadraticCurveTo(780, 260, 790, 600); ctx.closePath();
      ctx.fillStyle = d.base; ctx.fill(); outlineStroke();
      ctx.beginPath(); ctx.moveTo(500, 600); ctx.quadraticCurveTo(820, 560, 900, 680); ctx.quadraticCurveTo(700, 700, 500, 660); ctx.closePath(); ctx.fillStyle = d.secondary; ctx.fill();
      ctx.fillStyle = d.trim; ctx.beginPath(); ctx.arc(520, 262, 20, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = d.secondary; ctx.font = '800 90px "Barlow Condensed", Impact, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('M', 500, 500);
      break;
    }
    case 'bat': {
      ctx.save(); ctx.translate(500, 500); ctx.rotate(-0.5);
      ctx.fillStyle = d.secondary; ctx.beginPath(); ctx.roundRect(-28, -420, 56, 260, 20); ctx.fill();
      ctx.fillStyle = d.trim; for (let i = 0; i < 6; i++) ctx.fillRect(-28, -400 + i * 40, 56, 10);
      ctx.beginPath(); ctx.roundRect(-85, -170, 170, 560, 40); ctx.fillStyle = d.base; ctx.fill(); outlineStroke();
      ctx.fillStyle = d.secondary; ctx.fillRect(-85, -120, 170, 40);
      ctx.restore();
      break;
    }
    case 'tracksuit': {
      // Jacket
      ctx.beginPath();
      ctx.moveTo(380, 120); ctx.lineTo(250, 160); ctx.lineTo(150, 300); ctx.lineTo(110, 620); ctx.lineTo(200, 630); ctx.lineTo(250, 420); ctx.lineTo(250, 660); ctx.lineTo(750, 660); ctx.lineTo(750, 420); ctx.lineTo(800, 630); ctx.lineTo(890, 620); ctx.lineTo(850, 300); ctx.lineTo(750, 160); ctx.lineTo(620, 120); ctx.quadraticCurveTo(500, 190, 380, 120); ctx.closePath();
      ctx.fillStyle = d.base; ctx.fill(); outlineStroke();
      ctx.strokeStyle = d.secondary; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(500, 170); ctx.lineTo(500, 660); ctx.stroke();
      ctx.strokeStyle = d.trim; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(190, 250); ctx.lineTo(140, 600); ctx.moveTo(810, 250); ctx.lineTo(860, 600); ctx.stroke();
      ctx.fillStyle = d.base; ctx.fillRect(300, 680, 400, 40);
      ctx.beginPath(); ctx.moveTo(300, 720); ctx.lineTo(700, 720); ctx.lineTo(680, 960); ctx.lineTo(540, 960); ctx.lineTo(500, 790); ctx.lineTo(460, 960); ctx.lineTo(320, 960); ctx.closePath(); ctx.fill(); outlineStroke();
      break;
    }
    default: {
      ctx.fillStyle = d.base; ctx.fillRect(250, 250, 500, 500);
    }
  }
  ctx.restore();
};
