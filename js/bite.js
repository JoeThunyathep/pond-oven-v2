// r29: the guest really eats. At the counter one slice lifts off the plate on strings of cheese, flies to the beak and is eaten in bites before the
// verdict. A guest who does not like it takes one bite and puts the slice back. This file only knows time and geometry; the scene in game.js
// tells it where the plate and the beak are, and draws the guest.
import { TAU, clamp, lerp, makeCanvas, easeInOutCubic } from "./util.js?v=20261214r32";

const LIFT = 0.4, HOLD = 1.02, SPAN = 2.6;           // seconds: leaves the plate, reaches the beak; the flat pizza canvas is 2.6 dough units wide
const BITES = { happy: [1.1, 1.5, 1.9], neutral: [1.1, 1.58], meh: [1.1] };
const LEFT = { happy: [0.36, 0.68, 1], neutral: [0.34, 0.66], meh: [0.26] }; // how much of the slice is gone after each bite (from the tip)
const TAIL = { happy: 0.36, neutral: 0.5, meh: 0.5 }; // chewing time between the last bite and the verdict
export const verdictAt = (tier) => BITES[tier][BITES[tier].length - 1] + TAIL[tier];

/** rays = sorted cut angles; flat = the flat pizza canvas; dough = its radius in dough units. Returns null when there is nothing to lift. */
export function newBite(flat, rays, dough, tier) {
  if (!flat || !rays || rays.length < 4 || !BITES[tier]) return null;
  // the slice whose tip already points at the guest (the guest stands on the left), a little to the front so the gap shows
  let i = 0, best = 9; rays.forEach((a, k) => { const b = k + 1 < rays.length ? rays[k + 1] : rays[0] + TAU, m = (a + b) / 2, d = Math.abs(Math.atan2(Math.sin(m - 0.3), Math.cos(m - 0.3))); if (d < best) { best = d; i = k; } });
  const a0 = rays[i], a1 = i + 1 < rays.length ? rays[i + 1] : rays[0] + TAU, mid = (a0 + a1) / 2, half = Math.min(1.2, (a1 - a0) / 2);
  const U = 190, len = U * Math.max(0.5, dough) * 1.03, hh = Math.ceil(Math.sin(half) * len) + 14, art = makeCanvas(Math.ceil(len) + 16, hh * 2 + 12), g = art.getContext("2d"), S = U * SPAN;
  const face = makeCanvas(art.width, art.height), f = face.getContext("2d"); f.imageSmoothingQuality = "high";
  f.translate(6, hh); f.save(); f.beginPath(); f.moveTo(0, 0); f.arc(0, 0, U * 1.3, -half, half); f.closePath(); f.clip(); f.rotate(-mid); f.drawImage(flat, -S / 2, -S / 2, S, S); f.restore();
  const side = makeCanvas(art.width, art.height), s = side.getContext("2d"); s.drawImage(face, 0, 0); s.globalCompositeOperation = "source-in"; s.fillStyle = "#B9762F"; s.fillRect(0, 0, side.width, side.height);
  for (let k = 8; k > 0; k--) g.drawImage(side, 0, k); g.drawImage(face, 0, 0); // the slice has a baked edge
  return { t: 0, i, mid, tier, art, len, ox: 6, oy: hh, unit: U * Math.max(0.5, dough), gone: 0, bit: 0, buf: makeCanvas(art.width, art.height), seed: rays.length };
}

/** one step of time; calls on.open just before a bite, on.bite(n, last) as the beak closes */
export function stepBite(B, dt, on = {}) {
  const T = BITES[B.tier], was = B.t; B.t += dt;
  for (const [n, at] of T.entries()) {
    if (was < at - 0.17 && B.t >= at - 0.17) on.open?.(n);
    if (was < at && B.t >= at) { B.bit = n + 1; B.gone = LEFT[B.tier][n]; carve(B); on.bite?.(n, n === T.length - 1); }
  }
}
function carve(B) { // the slice minus what has been eaten: a scalloped edge, like a real bite
  const c = B.buf, g = c.getContext("2d"), x = B.ox + B.gone * B.len, r = B.len * 0.13; g.clearRect(0, 0, c.width, c.height); if (B.gone >= 1) return;
  g.globalCompositeOperation = "source-over"; g.drawImage(B.art, 0, 0); g.globalCompositeOperation = "destination-out"; g.fillRect(0, 0, x - r * 0.45, c.height);
  for (let y = B.oy - r * 5; y <= B.oy + r * 5; y += r * 1.35) { g.beginPath(); g.arc(x - r * 0.45, y, r, 0, TAU); g.fill(); }
  g.globalCompositeOperation = "source-over";
}
/** which slice is missing from the plate right now (−1 = none) */
export const lifted = (B) => (B && B.t > LIFT - 0.04 ? B.i : -1);

/** plate = { x, y, r, sy } (middle, dough radius, squash of the plane); beak = { x, y } */
export function drawBite(c, B, plate, beak) {
  if (!B || lifted(B) < 0 || B.gone >= 1) return;
  const last = BITES[B.tier][BITES[B.tier].length - 1], back = B.tier === "happy" ? 0 : easeInOutCubic(clamp((B.t - last - 0.3) / 0.5)); // not finished: it goes back to its place
  const k = easeInOutCubic(clamp((B.t - LIFT) / (HOLD - LIFT))) * (1 - back), sc = (plate.r / (B.unit)) * lerp(1, 0.92, k), eaten = B.gone * B.len * sc;
  const hx = plate.x, hy = plate.y, bob = k === 1 ? Math.sin(B.t * 9) * 1.2 : 0;
  const x = lerp(hx, beak.x, k), y = lerp(hy, beak.y, k) - Math.sin(Math.PI * k) * plate.r * 0.55 + bob, a = lerp(B.mid, 0.16 + Math.sin(B.t * 7) * 0.02, k), sy = lerp(plate.sy, 0.86, k);
  if (k > 0.02 && k < 0.62 && !back) strings(c, B, plate, x, y, a, sc, sy, k);
  c.save(); c.translate(x, y); c.scale(1, sy); c.rotate(a); c.scale(sc, sc); c.imageSmoothingQuality = "high";
  c.drawImage(B.gone ? B.buf : B.art, -B.ox - (B.gone ? (eaten / sc) * k : 0), -B.oy); c.restore();
}
function strings(c, B, plate, x, y, a, sc, sy, k) { // melted cheese pulls into strings, thins and snaps
  const n = 5, len = B.len * sc, w = (1 - k / 0.62); c.save(); c.lineCap = "round";
  for (let i = 0; i < n; i++) { const q = 0.22 + i * 0.14, snap = 0.3 + ((i * 37 + B.seed * 11) % 10) / 30; if (k > snap) continue;
    const x0 = plate.x + Math.cos(B.mid) * plate.r * q, y0 = plate.y + Math.sin(B.mid) * plate.r * q * plate.sy, x1 = x + Math.cos(a) * len * q, y1 = y + Math.sin(a) * len * q * sy;
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) * 0.5 + Math.min(y0, y1) * 0.5 + 7, x1, y1);
    c.strokeStyle = "rgba(196,132,48,.55)"; c.lineWidth = 1.2 + 4 * w; c.stroke(); c.strokeStyle = "#FCE6A6"; c.lineWidth = 0.6 + 2.8 * w; c.stroke(); }
  c.restore();
}
