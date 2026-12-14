// r20: the pizza seen at an angle (on the peel, in the oven, served at the counter). The flat painting is split into crust + sauce, cheese and
// toppings; each layer is laid on the tilted plane at its own height, so the crust has a baked side wall, the bed sits inside the rim and the
// toppings stand up from the cheese. The result is cached per pizza version: only a change of the pizza itself re-composes it.
import { TAU, clamp, mix, rng, makeCanvas } from "./util.js?v=20261214r28";
import { renderPizza } from "./art.js?v=20261214r28";

const SPAN = 2.6, CRUST_H = 0.125, BED = 0.845; // flat canvas = 2.6 dough units wide; heights in dough units
let cache = null;
const pool = {}; // scratch canvases are kept and reused: a bake re-composes the pizza many times, and fresh 900 px canvases each time would churn memory on phones
function scratch(name, w, h) { let c = pool[name]; if (!c) c = pool[name] = makeCanvas(w, h); const g = c.getContext("2d"); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } else { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, w, h); } return c; }

function tinted(name, src, stops) { // the layer's silhouette filled with a vertical gradient (painted texture stays faintly visible)
  const c = scratch(name, src.width, src.height), g = c.getContext("2d");
  g.drawImage(src, 0, 0); g.globalCompositeOperation = "source-atop";
  if (Array.isArray(stops)) { const gr = g.createLinearGradient(0, 0, src.width, 0); stops.forEach(([k, col]) => gr.addColorStop(k, col)); g.fillStyle = gr; } else g.fillStyle = stops;
  g.fillRect(0, 0, src.width, src.height); return c;
}
function sliceLayer(name, src, rays, sep, U, skip = -1) { // flat layer → the same layer with its slices eased apart
  const S = src.width, c = scratch(name, S, S), g = c.getContext("2d"), gap = sep * U + U * 0.006;
  g.save(); g.translate(S / 2, S / 2);
  rays.forEach((a0, i) => { if (i === skip) return; const a1 = i + 1 < rays.length ? rays[i + 1] : rays[0] + TAU, m = (a0 + a1) / 2;
    g.save(); g.translate(Math.cos(m) * gap, Math.sin(m) * gap); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, U * 1.28, a0, a1); g.closePath(); g.clip(); g.drawImage(src, -S / 2, -S / 2); g.restore(); });
  g.restore(); return c;
}
function compose(P, size, sy, t, cut) {
  const S = size, U = S / SPAN, up = Math.sqrt(1 - sy * sy), d = P.dough * U, b = P.bake;
  let base = scratch("base", S, S), cheese = scratch("cheese", S, S), top = scratch("top", S, S);
  const sq = P.squash, wb = P.wobble; P.squash = 0; P.wobble = 0;
  renderPizza(base, P, t, "base"); renderPizza(cheese, P, t, "cheese"); renderPizza(top, P, t, "top");
  P.squash = sq; P.wobble = wb;
  if (cut) { base = sliceLayer("base2", base, cut.rays, cut.sep, U, cut.skip); cheese = sliceLayer("cheese2", cheese, cut.rays, cut.sep, U, cut.skip); top = sliceLayer("top2", top, cut.rays, cut.sep, U, cut.skip); }
  const T = CRUST_H * U * up, m = Math.ceil(T + U * 0.12), H = Math.ceil(S * sy + m), cy = H - (S * sy) / 2, cx = S / 2;
  const out = scratch("out", S, H), g = out.getContext("2d"); g.imageSmoothingQuality = "high";
  const lay = (im, z, k = 1, a = 1) => { g.globalAlpha = a; g.setTransform(k, 0, 0, sy * k, cx, cy - z); g.drawImage(im, -S / 2, -S / 2); g.globalAlpha = 1; };
  // side wall: dark toasted foot → golden belly → pale lit shoulder, bulging in the middle like risen dough
  const belly = b > 1.08 ? mix("#B97433", "#4b2412", clamp((b - 1.08) / 0.5)) : mix("#EBCB90", "#D68A36", clamp(b)), foot = mix(belly, "#4a230f", 0.62), lit = mix(belly, "#FFE9BC", 0.45);
  const wall = (name, col) => tinted(name, base, [[0, mix(col, "#3a1a0a", 0.3)], [0.3, col], [0.62, col], [1, mix(col, "#3a1a0a", 0.38)]]);
  const ink = tinted("ink", base, "#5b2e18"); lay(ink, -U * 0.012, 0.972); // hand-drawn foot line
  const wF = wall("wF", foot), wB = wall("wB", belly), wL = wall("wL", lit), n = Math.round(clamp(T / 1.6, 7, 22));
  for (let i = 0; i < n; i++) { const q = i / n, k = 0.955 + 0.047 * Math.sin(Math.PI * (0.12 + 0.76 * q)), z = T * q;
    if (q < 0.5) { lay(wF, z, k); lay(wB, z, k, clamp(q * 2)); } else { lay(wB, z, k); lay(wL, z, k, clamp((q - 0.5) * 1.5)); } }
  { // toasted blisters and flour on the visible side of the crust
    const R = rng(Math.floor((P.csites?.[0]?.rot || 1) * 1e4)); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-atop";
    for (let i = 0; i < 46; i++) { const a = R() * Math.PI, z = T * (0.12 + R() * 0.75), r = U * (0.014 + R() * 0.034), x = cx + Math.cos(a) * d * 0.995, y = cy + Math.sin(a) * d * 0.995 * sy - z, dark = R() < 0.62;
      const sg = g.createRadialGradient(x, y, 0, x, y, r); sg.addColorStop(0, dark ? `rgba(112,52,18,${0.22 + 0.4 * clamp(b)})` : "rgba(255,240,205,.55)"); sg.addColorStop(1, dark ? "rgba(112,52,18,0)" : "rgba(255,240,205,0)"); g.fillStyle = sg; g.save(); g.translate(x, y); g.scale(Math.max(0.35, Math.abs(Math.sin(a))) * 1.5, 0.8); g.translate(-x, -y); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore(); }
    g.restore();
  }
  lay(base, T); // the rim's top
  // inside the rim: the far inner wall, then the sunken bed with cheese and toppings on it
  const bedZ = T * 0.66, ellipse = (r, z) => { g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.ellipse(cx, cy - z, r, r * sy, 0, 0, TAU); };
  g.save(); ellipse(d * BED, T); g.clip();
  const iw = g.createLinearGradient(0, cy - T - d * BED * sy, 0, cy - T - d * BED * sy + T * 0.8); iw.addColorStop(0, mix(belly, "#5a2a12", 0.3)); iw.addColorStop(1, mix(belly, "#3a1608", 0.62));
  g.fillStyle = iw; if (!cut) g.fillRect(0, 0, S, H);
  lay(base, bedZ);
  const under = tinted("under", cheese, "rgba(150,78,28,.82)"), ch = U * 0.034 * up, cn = Math.max(2, Math.round(ch / 1.4));
  for (let i = 0; i < cn; i++) lay(under, bedZ + (ch * i) / cn);
  lay(cheese, bedZ + ch);
  ellipse(d * BED * 1.01, T); const sh = g.createLinearGradient(0, cy - T - d * BED * sy, 0, cy - T + d * BED * sy); // the rim's shade falls on the far bed, light pools in front
  sh.addColorStop(0, "rgba(70,24,8,.42)"); sh.addColorStop(0.16, "rgba(70,24,8,.08)"); sh.addColorStop(0.55, "rgba(255,226,168,.10)"); sh.addColorStop(1, "rgba(70,24,8,.10)"); g.fillStyle = sh; if (cut && cut.skip >= 0) g.globalCompositeOperation = "source-atop"; g.fill(); g.globalCompositeOperation = "source-over"; // nothing to shade where a slice is missing
  g.restore();
  const tz = bedZ + ch, th = U * 0.052 * up, tn = Math.max(3, Math.round(th / 1.3)), tSide = tinted("tSide", top, "rgba(116,52,20,.32)"), tSoft = tinted("tSoft", top, "rgba(60,22,8,1)");
  lay(tSoft, tz - U * 0.02, 1.004, 0.22); for (let i = 0; i < tn; i++) lay(tSide, tz + (th * i) / tn); lay(top, tz + th);
  // one light for everything: warm from the fire behind, cooler brown towards the viewer, a soft sheen along the far rim
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-atop";
  const lg = g.createLinearGradient(0, cy - T - d * sy, 0, cy + d * sy); lg.addColorStop(0, "rgba(255,206,128,.20)"); lg.addColorStop(0.45, "rgba(255,206,128,0)"); lg.addColorStop(1, "rgba(96,36,8,.15)");
  g.fillStyle = lg; g.fillRect(0, 0, S, H);
  if (!cut) { g.lineCap = "round"; g.strokeStyle = "rgba(255,243,208,.5)"; g.lineWidth = d * 0.026; g.beginPath(); g.ellipse(cx, cy - T, d * 0.93, d * 0.93 * sy, 0, Math.PI * 1.12, Math.PI * 1.62); g.stroke(); }
  g.globalCompositeOperation = "source-over";
  return { cv: out, cx, cy: cy - T * 0.4, S, H, d };
}
/** (x, y) = middle of the pizza on screen, S = width of the flat canvas in stage units, sy = vertical squash of the plane. */
export function drawTiltedPizza(c, P, flat, x, y, S, sy, t, cut = null) {
  const size = Math.min(900, flat.width), key = [Math.round(P.bake * 22), P.toppings.length, P.dough.toFixed(2), size, sy, cut ? cut.rays.length + ":" + cut.sep.toFixed(2) + ":" + (cut.skip ?? -1) : ""].join("|"); // the bake shows in ~25 shades, not 16 times a second
  if (!cache || cache.P !== P || cache.key !== key) cache = { P, key, im: compose(P, size, sy, t, cut) };
  const im = cache.im, k = S / im.S, r = im.d * k;
  c.save(); c.translate(x, y + r * 0.06); c.scale(1, sy); // contact shadow
  const gr = c.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 1.14); gr.addColorStop(0, "rgba(60,24,8,.55)"); gr.addColorStop(0.78, "rgba(60,24,8,.34)"); gr.addColorStop(1, "rgba(60,24,8,0)");
  c.fillStyle = gr; c.beginPath(); c.arc(0, 0, r * 1.14, 0, TAU); c.fill(); c.restore();
  c.save(); c.imageSmoothingQuality = "high"; c.drawImage(im.cv, x - im.cx * k, y - im.cy * k, im.S * k, im.H * k); c.restore();
}
