// Half and half: one pizza, a recipe on the left half and another on the right. Everything that knows about the two sides is here: what each side needs, which side
// a piece lies on, what counts, and the drawn guide. The order keeps its usual shape (order.recipe = the left one, order.need = both sides added up), so whatever
// asks only for names and counts needs to know nothing. order.halves = [{ recipe, need }, { recipe, need }], left first; orders without it are ordinary.
// The middle line stands upright, where the first cut goes, so no slice ever mixes the two.
export const MID = 0.07; // pizza units: a piece that lies on the line counts for the side that asks for it
const SHARE = 0.55;      // half a pizza holds a little more than half the pieces (3 + 3, not 3 + 2)

/** the two sides of an order, from the recipes' own counts */
export function makeHalves(left, right, RECIPES, cnt) {
  return [left, right].map((recipe) => ({ recipe, need: Object.fromEntries(Object.entries(RECIPES[recipe].need).map(([t, n]) => [t, Math.max(2, Math.round(n * cnt * SHARE))])) }));
}
export const addUp = (halves) => { const out = {}; for (const h of halves) for (const t in h.need) out[t] = (out[t] || 0) + h.need[t]; return out; };
/** "ซ้าย" / "ขวา" */
export const SIDE = [{ th: "ซ้าย", en: "left" }, { th: "ขวา", en: "right" }];
const sidesFor = (halves, type) => [0, 1].filter((s) => type in halves[s].need);
export const sideAt = (x) => (x < 0 ? 0 : 1);

/**
 * What lies where. tops = [{ type, x, y }].
 * → { have: [{type: n}, {type: n}], m (pieces that count), tot, extra (too many on a side), wrong (in neither recipe), astray: [index] (on the other recipe's side) }
 */
export function tally(halves, tops) {
  const have = [{}, {}], astray = [], mid = []; let wrong = 0;
  const put = (s, t) => { have[s][t] = (have[s][t] || 0) + 1; };
  tops.forEach((p, i) => {
    const ok = sidesFor(halves, p.type); if (!ok.length) { wrong++; return; }
    if (Math.abs(p.x) <= MID) { if (ok.length === 2) mid.push(p); else put(ok[0], p.type); return; }
    const s = sideAt(p.x); if (ok.includes(s)) put(s, p.type); else astray.push(i);
  });
  for (const p of mid) { const s = [0, 1].find((k) => (have[k][p.type] || 0) < halves[k].need[p.type]) ?? sideAt(p.x); put(s, p.type); } // on the line and asked for by both: to the side that still lacks one
  let m = 0, tot = 0, extra = 0;
  halves.forEach((h, s) => { for (const t in h.need) { const n = have[s][t] || 0; m += Math.min(n, h.need[t]); tot += h.need[t]; extra += Math.max(0, n - h.need[t]); } });
  return { have, m, tot, extra, wrong, astray };
}
/** the request is met: nothing lies on the wrong side, and neither side was left (nearly) bare */
export function halvesOk(halves, tops) {
  const T = tally(halves, tops); if (T.astray.length) return false;
  return halves.every((h, s) => { const n = Object.values(h.need).reduce((a, v) => a + v, 0); let got = 0; for (const t in h.need) got += Math.min(T.have[s][t] || 0, h.need[t]); return got * 2 >= n; });
}
export const sideDone = (halves, T, s) => Object.entries(halves[s].need).every(([t, n]) => (T.have[s][t] || 0) === n);
/** the side a piece of this kind belongs on: the one at hand when both want it, -1 = neither */
export function homeOf(halves, T, type, at) { const ok = sidesFor(halves, type); if (!ok.length) return -1; if (ok.length === 1) return ok[0]; const short = ok.filter((s) => (T.have[s][type] || 0) < halves[s].need[type]); return short.includes(at) || !short.length ? at : short[0]; }

/** a free place on side s, as far from the other pieces as it gets */
export function spotOn(s, tops, rim, random = Math.random) {
  let best = null, far = -1;
  for (let k = 0; k < 36; k++) {
    const a = random() * Math.PI * 2, q = Math.sqrt(random()) * rim, x = Math.cos(a) * q, y = Math.sin(a) * q; if (Math.abs(x) < 0.15 || sideAt(x) !== s) continue;
    const d = tops.reduce((m, t) => Math.min(m, Math.hypot(t.x - x, t.y - y)), 9); if (d > far) { far = d; best = { u: x, v: y }; }
  }
  return best || { u: s ? 0.4 : -0.4, v: 0 };
}

// ── drawing ──
/** the little pizza with one half filled, for the order card and the chips: side 0, 1, or undefined = both, each in its colour */
export function halfIcon(side) {
  const L = side === 1 ? "#F6E3BE" : "#D8402F", R = side === 0 ? "#F6E3BE" : side === 1 ? "#D8402F" : "#7FB84A";
  return `<svg viewBox="0 0 24 24" class="ri hf" aria-hidden="true"><path d="M12 2.5a9.5 9.5 0 0 0 0 19Z" fill="${L}"/><path d="M12 2.5a9.5 9.5 0 0 1 0 19Z" fill="${R}"/><circle cx="12" cy="12" r="9.5" fill="none" stroke="#6B3E2A" stroke-width="2"/><path d="M12 3v18" stroke="#FFF3DC" stroke-width="2.2"/><path d="M12 3v18" stroke="#6B3E2A" stroke-width="1" stroke-dasharray="2.4 2"/></svg>`;
}
/**
 * The guide on the pizza while its toppings go on: the half that is being made stays bright, the other one rests in soft shade, and a stitched line divides them.
 * o = { x, y, r (radius of the sauce), lit: 0 | 1 | -1 (both), t, still }
 */
export function drawGuide(c, o) {
  const { x, y, r } = o;
  if (o.lit >= 0) { const a = o.lit ? Math.PI / 2 : -Math.PI / 2; c.save(); c.fillStyle = "rgba(74,34,18,.30)"; c.beginPath(); c.arc(x, y, r, a, a + Math.PI); c.closePath(); c.fill();
    c.strokeStyle = "rgba(255,243,220,.95)"; c.lineWidth = 3.5; c.lineCap = "round"; const k = o.still ? 0.8 : 0.65 + 0.3 * Math.sin(o.t * 3.2); c.globalAlpha = k; const b = a + Math.PI; c.beginPath(); c.arc(x, y, r + 3, b + 0.06, b + Math.PI - 0.06); c.stroke(); c.restore(); }
  c.save(); c.lineCap = "round"; c.strokeStyle = "rgba(90,40,20,.75)"; c.lineWidth = 6; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x, y + r); c.stroke();
  c.strokeStyle = "#FFF3DC"; c.lineWidth = 3.2; c.setLineDash([9, 8]); c.beginPath(); c.moveTo(x, y - r + 3); c.lineTo(x, y + r - 3); c.stroke(); c.restore();
}
/** the mark on a bowl: which half it is for (both when the two recipes share it) */
export function drawBadge(c, x, y, sides) {
  c.save(); c.fillStyle = "#FFF3DC"; c.beginPath(); c.arc(x, y, 10, 0, Math.PI * 2); c.fill();
  c.fillStyle = "#2A8C7A"; for (const s of sides) { const a = s ? -Math.PI / 2 : Math.PI / 2; c.beginPath(); c.arc(x, y, 10, a, a + Math.PI); c.closePath(); c.fill(); }
  c.strokeStyle = "rgba(107,62,42,.9)"; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 10, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.moveTo(x, y - 10); c.lineTo(x, y + 10); c.stroke(); c.restore();
}
export const sidesOf = sidesFor;
