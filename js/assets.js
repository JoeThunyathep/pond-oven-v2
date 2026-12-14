// Image preloader + derived caches (topping sprites with soft shadows, bowls, cheese stamps).
// Art: hand-drawn style images made with AI image tools (Codex CLI image_generation), −15% orange.
import { TOPPINGS, TOP_ORDER, CUSTOMERS, SHOP, LOOKS, LOOK_TABS, SPECIALS } from "./content.js?v=20261214r34";
import { HEROES, heroKeys } from "./heroes.js?v=20261214r34";
import { makeCanvas, rng } from "./util.js?v=20261214r34";

const BASE = "assets/img/";
const LIST = {
  "bg-shop": "bg-shop.webp", "bg-shop-wide": "bg-shop-wide.webp", "bg-shop-portrait": "bg-shop-portrait.webp?v=20261214r34", "bg-shop-front": "bg-shop-front.webp", "bg-table": "bg-table.webp", "bg-desk": "bg-desk.webp?v=20261214r34", "bg-oven": "bg-oven.webp", "table-wood": "table-wood.webp", "table-gingham": "table-gingham.webp",
  chef: "chef.webp", "chef-nohat": "chef-nohat.webp", peel: "peel.webp", plate: "plate.webp", dough: "dough.webp",
};
// customers: <id>-happy | -neutral | -meh
Object.values(CUSTOMERS).forEach((c) => ["happy", "neutral", "meh"].forEach((m) => { LIST[`${c.sprite}-${m}`] = `cust-${c.sprite}-${m}.webp`; }));
// v4: painted melted-mozzarella patches, used as stamps on the pizza
export const CHEESE_KEYS = ["a-0", "a-1", "a-2", "b-0", "b-1", "b-2"];
CHEESE_KEYS.forEach((k) => { LIST["cheese-" + k] = `cheese-${k}.webp`; });
TOP_ORDER.forEach((t) => { const T = TOPPINGS[t]; if (T.book) return; /* a later book's: LAZY, see ensureTops */ LIST["top-" + t] = T.sprite + ".webp"; if (T.bowl) LIST["bowl-" + t] = T.bowl + ".webp"; });
// v5c: cookbook page art, drawn UI kit (Codex), FX v2 sprites
LIST["book/b01-page"] = "book/b01-page.webp";
["world-lotus", "world-wheat", "world-mushroom", "world-castle"].forEach((k) => { LIST["book/" + k] = `book/${k}.webp`; });
LIST["cheese-bowl"] = "cheese-bowl.webp";
["sparkle", "twinkle", "puff", "puff2", "splat", "drop", "steam", "steam2", "conf-pink", "conf-green", "star", "coin", "stamp-star", "tap-ripple"].forEach((k) => { LIST["fx/" + k] = `fx/${k}.webp`; });
["ui-back", "ui-cog", "ui-tasks", "ui-coin", "ui-star", "ui-star0", "ui-lock", "ui-tabL", "ui-tabR", "ribbon", "label", "seal-gold", "seal-red", "seal-king", "lock-envelope", "lock-frame", "lock-parchment", "sparkle", "twinkle", "sign-wood", "coin-plaque",
  "ing-0", "ing-1", "ing-2", "ing-3", "ing-4", "ing-5", "tile-daily", "tile-tools", "tile-ducks", "tile-settings", "ico-empty"].forEach((k) => { LIST["ui/" + k] = `ui/${k}.webp`; });
SHOP.forEach((it) => { if (it.img && !LIST[it.img]) LIST[it.img] = it.img + ".webp"; });
// v6 creator: the layered human chef. Boot loads body + skin mask + the free default layers; every other layer and all tiles
// load on demand (equipped ones are fetched right after the save is read, the rest when the creator opens).
LIST["chef/l-body"] = "chef/l-body.webp"; LIST["chef/l-skinmask"] = "chef/l-skinmask.webp";
const LAZY = { "creator/chef-stage": "creator/chef-stage.webp?v=20261214r34" };
// r7: fetch page art / distant worlds / other customer reaction poses when their screen is requested.
for (const key of Object.keys(LIST)) {
  if ((Object.values(CUSTOMERS).some(c => c.sprite !== "na" && key.startsWith(c.sprite + "-") && !key.endsWith("-happy"))) || key.startsWith("book/") || ["bg-desk","bg-table","bg-oven"].includes(key)) {
    LAZY[key] = LIST[key]; delete LIST[key];
  }
}
TOP_ORDER.forEach((t) => { if (TOPPINGS[t].book) LAZY["top-" + t] = TOPPINGS[t].sprite + ".webp"; });
const DEFAULT_LAYERS = new Set(["hair-bob", "hat-chef", "top-starter", "bot-khaki", "shoes-sneaker"]);
LOOKS.forEach((it) => {
  if (it.layer) { const k = "chef/l-" + it.layer, f = `chef/l-${it.layer}.webp?v=20261214r34`; if (DEFAULT_LAYERS.has(it.layer)) LIST[k] = f; else LAZY[k] = f; }
  if (it.tile) LAZY["chef/" + it.tile] = `chef/${it.tile}.webp?v=20261214r34`;
});
LOOK_TABS.forEach((t) => { LAZY["chef/t-ico-" + t.k] = `chef/t-${({ hair: "hair", hat: "hat", top: "top", bottom: "bot", shoes: "shoes", acc: "acc" })[t.k]}-${t.ico}.webp`; });
SPECIALS.forEach((d) => { LAZY["album/" + d.id] = `album/${d.id}.webp`; });
// batch 13: special-guest customer sprites (one pose each), fetched when a level with a guest is opened
SPECIALS.forEach((d) => { if (d.guest) LAZY[`g-${d.id}-neutral`] = `cust-g-${d.id}.webp`; });
// r20: drawn gesture frames (hello ×2, cheer), fetched with the customer who needs them
export const POSES = ["wave1", "wave2", "cheer"];
[...Object.values(CUSTOMERS).map((c) => c.sprite), ...SPECIALS.filter((d) => d.guest).map((d) => "g-" + d.id)].forEach((k) => POSES.forEach((m) => { LAZY[`${k}-${m}`] = `cust-${k}-${m}.webp`; }));

// the player's own character: only the chosen one is fetched at the start, the others when a character picker opens
HEROES.forEach((h) => heroKeys(h.id).forEach((k) => { LAZY[k] = `${k}.webp?v=20261214r34`; }));

export const IMG = {};
export const TOP = {}; // type → { img: canvas (sprite, max side = TOP_PX), sh: shadow canvas, w, h }
export const BOWL = {}; // type → canvas (painted bowl; new toppings get a bowl composed from bowls-1 + piled sprites)
export const TOP_PX = 160;
// v4: cheese stamp variants, pre-tinted once (no ctx.filter): raw (pale, freshly melted), gold (as painted,
// golden spots), burnt (dark), sh (soft cast-shadow silhouette). Each: { raw, gold, burnt, sh, w, h } (w/h = aspect).
export const CHEESE = [];
export const CHEESE_PX = 200;
function tinted(im, w, h, pad, fn) {
  const c = makeCanvas(w + pad * 2, h + pad * 2), g = c.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(im, pad, pad, w, h);
  if (fn) { g.globalCompositeOperation = "source-atop"; fn(g, c.width, c.height); }
  return c;
}
function buildCheese() {
  CHEESE_KEYS.forEach((k) => {
    const im = IMG["cheese-" + k]; if (!im) return;
    const sc = CHEESE_PX / Math.max(im.width, im.height), w = Math.round(im.width * sc), h = Math.round(im.height * sc), pad = 8;
    const gold = tinted(im, w, h, pad, (g, W, H) => { g.fillStyle = "rgba(238,168,78,.1)"; g.fillRect(0, 0, W, H); }); // as painted, a touch warmer
    // raw = freshly melted: toasted spots washed to warm cream, painted creamy detail kept
    const raw = tinted(im, w, h, pad, (g, W, H) => { g.fillStyle = "rgba(253,241,206,.5)"; g.fillRect(0, 0, W, H); });
    const burnt = tinted(im, w, h, pad, (g, W, H) => { g.fillStyle = "rgba(112,48,16,.52)"; g.fillRect(0, 0, W, H); });
    const sh = makeCanvas(w + pad * 2, h + pad * 2), s = sh.getContext("2d");
    s.shadowColor = "rgba(110,30,12,.6)"; s.shadowBlur = 5; s.shadowOffsetX = 2000;
    s.drawImage(im, pad - 2000, pad, w, h);
    CHEESE.push({ raw, gold, burnt, sh, w: w + pad * 2, h: h + pad * 2, core: Math.max(w, h) });
  });
}
function buildTop(t) {
  const im = IMG["top-" + t]; if (!im) return;
  const k = TOP_PX / Math.max(im.width, im.height);
  const w = Math.round(im.width * k), h = Math.round(im.height * k), pad = 16;
  const spr = makeCanvas(w + pad * 2, h + pad * 2), g = spr.getContext("2d");
  g.imageSmoothingQuality = "high";
  g.drawImage(im, pad, pad, w, h);
  // soft shadow: blurred dark silhouette (shadowBlur via far-offset trick, works on iOS without ctx.filter)
  const sh = makeCanvas(w + pad * 2, h + pad * 2), s = sh.getContext("2d");
  s.shadowColor = "rgba(70,32,14,.55)"; s.shadowBlur = 7; s.shadowOffsetX = 2000;
  s.drawImage(im, pad - 2000, pad, w, h);
  TOP[t] = { img: spr, sh, w: w + pad * 2, h: h + pad * 2, core: Math.max(w, h) };
}
// Bowl for a topping that has no painted bowl: take the painted bowl of bowls-1, paint its inside as an
// empty cream bowl, then pile the topping's own sprites in it (clipped to the bowl's opening).
function buildBowl(t) {
  if (IMG["bowl-" + t]) { BOWL[t] = IMG["bowl-" + t]; return; }
  const base = IMG["bowl-corn"] || IMG["bowl-pepper"], T = TOP[t];
  if (!base || !T) return;
  const c = makeCanvas(base.width, base.height), g = c.getContext("2d");
  g.drawImage(base, 0, 0);
  // opening of bowls-1 (measured on the 268×293 art): centre (134, 121), radii 113 × 105
  const cx = 134 * base.width / 268, cy = 121, rx = 113 * base.width / 268, ry = 105;
  g.save(); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.clip();
  const gr = g.createRadialGradient(cx, cy + 14, 10, cx, cy, rx);
  gr.addColorStop(0, "#F3E3C6"); gr.addColorStop(0.75, "#E9D2AE"); gr.addColorStop(1, "#C9A47A");
  g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
  const R = rng(t.length * 97 + t.charCodeAt(0));
  const pile = [];
  for (let i = 0; i < 11; i++) { const a = R() * Math.PI * 2, q = Math.sqrt(R()) * 0.7; pile.push([cx + Math.cos(a) * q * rx, cy + 8 + Math.sin(a) * q * ry, R() * Math.PI * 2]); }
  pile.sort((a, b) => a[1] - b[1]);
  const sz = rx * 0.95, k = sz / T.core;
  pile.forEach(([x, y, rot]) => {
    g.save(); g.translate(x + 3, y + 5); g.rotate(rot); g.globalAlpha = 0.7; g.drawImage(T.sh, -T.w * k / 2, -T.h * k / 2, T.w * k, T.h * k); g.restore();
    g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(T.img, -T.w * k / 2, -T.h * k / 2, T.w * k, T.h * k); g.restore();
  });
  // inner wall shadow at the top of the opening (depth)
  const sh = g.createLinearGradient(0, cy - ry, 0, cy - ry * 0.35);
  sh.addColorStop(0, "rgba(120,70,30,.35)"); sh.addColorStop(1, "rgba(120,70,30,0)");
  g.fillStyle = sh; g.fillRect(0, cy - ry, c.width, ry);
  g.restore();
  g.strokeStyle = "rgba(150,100,60,.35)"; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.stroke();
  BOWL[t] = c;
}
const NOIMG = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
// r12: a mood pose a customer never shipped (guests have one painted pose) falls back to its neutral pose; a truly unknown key is a clear pixel, never a broken-image box
export const imgURL = (key) => { const f = LIST[key] || LAZY[key] || LAZY[String(key).replace(/-(happy|meh|burnt|spicy)$/, "-neutral")]; return f ? BASE + f : NOIMG; };
export const hasImg = (key) => !!IMG[key];

function load(key) {
  return new Promise((res) => {
    const im = new Image();
    im.decoding = "async";
    im.onload = () => { const done = () => { IMG[key] = im; res(); }; im.decode ? im.decode().then(done, done) : done(); };
    im.onerror = () => res(); // degrade gracefully: missing art is simply skipped by the callers
    im.src = BASE + (LIST[key] || LAZY[key]);
  });
}

export async function preload(onProgress) {
  const keys = Object.keys(LIST);
  let n = 0;
  await Promise.all(keys.map((k) => load(k).then(() => { n++; onProgress && onProgress(n / keys.length); })));
  buildCheese();
  TOP_ORDER.forEach(buildTop);
  TOP_ORDER.forEach(buildBowl);
}
// v5c: on-demand art (creator / album). Resolves when every key has loaded or failed; failed keys stay out of IMG
// so callers can skip that item (never a grey box), and are asked for again the next time.
const lazyP = {};
export function loadLazy(keys) { return Promise.all(keys.map((k) => lazyP[k] || (lazyP[k] = IMG[k] ? Promise.resolve() : load(k).then(() => { if (!IMG[k]) delete lazyP[k]; })))); }
/** the toppings of a later book, fetched and cut the first time they are needed. → true when every one of them can be drawn; a picture that failed is asked for again the next time */
export const hasTops = (list) => list.every((t) => TOP[t]);
export async function ensureTops(list) {
  const want = list.filter((t) => !TOP[t]); if (!want.length) return true;
  await loadLazy(want.map((t) => "top-" + t)); want.forEach((t) => { if (!TOP[t]) { buildTop(t); buildBowl(t); } }); return hasTops(list);
}
// small data-URL icon per topping (order chips / recipe card)
export function toppingIcon(t) {
  const T = TOP[t]; if (!T) return "";
  const c = makeCanvas(64, 64), g = c.getContext("2d"), k = 54 / Math.max(T.w, T.h) * 1.12;
  g.drawImage(T.img, 32 - T.w * k / 2, 32 - T.h * k / 2, T.w * k, T.h * k);
  return c.toDataURL();
}
export function bowlIcon(t) {
  const b = BOWL[t]; if (!b) return "";
  const c = makeCanvas(120, 130), g = c.getContext("2d"), k = Math.min(120 / b.width, 130 / b.height);
  g.drawImage(b, 60 - b.width * k / 2, 65 - b.height * k / 2, b.width * k, b.height * k);
  return c.toDataURL();
}
