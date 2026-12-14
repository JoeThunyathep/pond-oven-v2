// ── v5c cookbook page art: 3 colour tiers made in code from ONE full-colour Codex scene (port of sepia.py compose3) ──
// unplayed ≈ 30 % saturation + cream wash (soft pastel), current ≈ 60 % + light wash, cleared = full colour (1.1 sat).
// Tier images and per-level masks are pre-rendered once (canvas) and composites are cached per progress state:
// nothing is filtered per frame. The tier change on a first clear is a ~0.8 s widening-circle reveal.
import { makeCanvas } from "./util.js?v=20261214r33";
const T = { done: [1.1, 0.0, 1.0], cur: [0.6, 0.16, 1.03], todo: [0.28, 0.46, 1.05] };
const CREAM = [250, 238, 214];
const cache = { src: null, tiers: {}, masks: null, comp: new Map(), outside: null };
// Another book, the same painting in other colours: lotus = dusk over the pond. A teal cover and ribbon, greens that lean to water, reds to the rose of the flowers.
// Made once, when one of its pages is opened.
const unit = (v) => Math.max(0, Math.min(1, v));
const LOOK = { lotus(d, i, x, y) {
  const r = d[i], g = d[i + 1], b = d[i + 2], w = unit((Math.max(r, g, b) - Math.min(r, g, b) - 34) / 70), red = w * unit((r - g - 46) / 60);
  if (red && ((x < 84 && y < 520) || x < 40 || x > 1004 || y > 1494)) { d[i] = r * (1 - red) + (r * 0.16 + 14) * red; d[i + 1] = g * (1 - red) + (r * 0.56 + 12) * red; d[i + 2] = b * (1 - red) + (r * 0.54 + 16) * red; return; } // the leather and the ribbon
  const green = w * unit((g - r + 40) / 40); d[i] = r - 62 * green - 4; d[i + 1] = g + 6 * green + 26 * red; d[i + 2] = b + 66 * green + 58 * red + 5;
} };
function recolour(src, fn) { const c = makeCanvas(src.width, src.height), g = c.getContext("2d"); g.drawImage(src, 0, 0); const id = g.getImageData(0, 0, c.width, c.height), kx = 1024 / c.width, ky = 1536 / c.height; for (let i = 0, n = 0; i < id.data.length; i += 4, n++) fn(id.data, i, (n % c.width) * kx, Math.floor(n / c.width) * ky); g.putImageData(id, 0, 0); return c; }
function tiersOf(look) { const k = LOOK[look] ? look : ""; if (!cache.tiers[k]) { const img = k ? recolour(cache.src, LOOK[k]) : cache.src; cache.tiers[k] = { done: tierImg(img, T.done), cur: tierImg(img, T.cur), todo: tierImg(img, T.todo) }; } return cache.tiers[k]; }
function tierImg(src, [sat, wash, br]) {
  const W = src.width, H = src.height, c = makeCanvas(W, H), g = c.getContext("2d");
  g.drawImage(src, 0, 0);
  const id = g.getImageData(0, 0, W, H), d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], gg = d[i + 1], b = d[i + 2], l = r * 0.3 + gg * 0.59 + b * 0.11;
    d[i] = Math.min(255, (l + (r - l) * sat) * br * (1 - wash) + CREAM[0] * wash);
    d[i + 1] = Math.min(255, (l + (gg - l) * sat) * br * (1 - wash) + CREAM[1] * wash);
    d[i + 2] = Math.min(255, (l + (b - l) * sat) * br * (1 - wash) + CREAM[2] * wash);
  }
  g.putImageData(id, 0, 0);
  return c;
}
// nearest-anchor (Voronoi) masks at low resolution, box-blurred (feather), upscaled with smoothing when drawn
function buildMasks(W, H, zones, rect) {
  const k = 8, w = Math.ceil(W / k), h = Math.ceil(H / k), n = zones.length;
  const anchors = []; zones.forEach((z, i) => [z.node, ...z.extra].forEach(([x, y]) => anchors.push([x / k, y / k, i])));
  const own = new Int8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x * k, Y = y * k;
    if (X < rect[0] || Y < rect[1] || X > rect[2] || Y > rect[3]) { own[y * w + x] = -1; continue; }
    let best = 0, bd = 1e9; for (const [ax, ay, i] of anchors) { const d = (ax - x) ** 2 + (ay - y) ** 2; if (d < bd) { bd = d; best = i; } }
    own[y * w + x] = best;
  }
  const blur = (a) => { const t = new Float32Array(a.length); for (let pass = 0; pass < 3; pass++) { const r = 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, c = 0; for (let dx = -r; dx <= r; dx++) { const xx = x + dx; if (xx >= 0 && xx < w) { s += a[y * w + xx]; c++; } } t[y * w + x] = s / c; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, c = 0; for (let dy = -r; dy <= r; dy++) { const yy = y + dy; if (yy >= 0 && yy < h) { s += t[yy * w + x]; c++; } } a[y * w + x] = s / c; } } return a; };
  const toCanvas = (a) => { const c = makeCanvas(w, h), g = c.getContext("2d"), id = g.createImageData(w, h); for (let i = 0; i < a.length; i++) { id.data[i * 4 + 3] = Math.round(a[i] * 255); } g.putImageData(id, 0, 0); return c; };
  const masks = []; for (let i = 0; i < n; i++) { const a = new Float32Array(w * h); for (let j = 0; j < a.length; j++) a[j] = own[j] === i ? 1 : 0; masks.push(toCanvas(blur(a))); }
  const o = new Float32Array(w * h); for (let j = 0; j < o.length; j++) o[j] = own[j] === -1 ? 1 : 0;
  return { masks, outside: toCanvas(blur(o)) };
}
export function prepareTiers(img, zones, rect) {
  if (cache.src) return; cache.src = img;
  const m = buildMasks(img.width, img.height, zones, rect); cache.masks = m.masks; cache.outside = m.outside;
}
function masked(tier, mask) {
  const W = tier.width, H = tier.height;
  const c = makeCanvas(W, H), g = c.getContext("2d");
  g.drawImage(tier, 0, 0); g.globalCompositeOperation = "destination-in"; g.imageSmoothingQuality = "high"; g.drawImage(mask, 0, 0, W, H);
  return c;
}
/** composite for states e.g. ["done","done","cur","todo","todo"] in the colours of a book (its slug) (cached) */
export function composite(states, look = "") {
  const key = look + ":" + states.join(","), tiers = cache.comp.has(key) ? null : tiersOf(look);
  if (cache.comp.has(key)) return cache.comp.get(key);
  const base = tiers.todo, W = base.width, H = base.height, c = makeCanvas(W, H), g = c.getContext("2d");
  g.drawImage(base, 0, 0);
  g.drawImage(masked(tiers.done, cache.outside), 0, 0);
  states.forEach((s, i) => { if (s !== "todo") g.drawImage(masked(tiers[s], cache.masks[i]), 0, 0); });
  if (cache.comp.size > 12) cache.comp.delete(cache.comp.keys().next().value);
  cache.comp.set(key, c);
  return c;
}
