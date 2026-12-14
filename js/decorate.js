// The player's decorations: where each piece stands in the three painted rooms, the special corners (garland, snow), and the decorating page
// (scene "decor"): the room itself is the page, the catalogue is a low tray that folds away. Saves, prices and bonuses live in game.js / content.js / perks.js.
import { SHOP, CORNERS } from "./content.js?v=20261214r31";
import { PERKS, DECOR_PERKS, BONUS_CAP, bonusTotal, decorLine, tierOf, perkLine, STAT_ICON } from "./perks.js?v=20261214r31";
import { IMG, imgURL } from "./assets.js?v=20261214r31";
import { drawGlow, ell, circ, rr } from "./art.js?v=20261214r31";
import { PAL } from "./config.js?v=20261214r31";
import { TAU, clamp, lerp, easeOutBack, easeInOutCubic, makeCanvas } from "./util.js?v=20261214r31";

export const PIECES = SHOP.filter((it) => it.kind === "decor" && it.img);
const item = (id) => PIECES.find((it) => it.id === id);
// Per painting, in its own image px: bottom centre (x, y) and height h of every piece; hang = fixed to the wall or the awning, floor = casts a shadow.
// wall = plain rows above the awning (they continue the wall when the view goes higher), awning = the row the garland hangs from, base = the last row worth seeing above the tray.
const ROOMS = {
  shop: { img: "bg-shop", wall: 170, awning: 250, base: 1300, oven: [762, 700, 105], spots: { // phone: order and serve
    "decor-bunting": { x: 250, y: 352, h: 72, hang: 1 }, "decor-painting": { x: 472, y: 392, h: 150, hang: 1 }, "decor-lantern": { x: 700, y: 400, h: 260, hang: 1 },
    "decor-herb": { x: 610, y: 792, h: 120 }, "decor-lemon": { x: 806, y: 1024, h: 320, floor: 1 }, "decor-board": { x: 188, y: 1056, h: 232, floor: 1 },
    "decor-stool": { x: 292, y: 1128, h: 166, floor: 1 }, "decor-cat": { x: 694, y: 1136, h: 166, floor: 1 }, "decor-lotus": { x: 800, y: 1236, h: 178, floor: 1 } } },
  wide: { img: "bg-shop-wide", wall: 66, awning: 126, base: 936, oven: [1380, 490, 115], spots: {
    "decor-bunting": { x: 358, y: 256, h: 81, hang: 1 }, "decor-painting": { x: 668, y: 422, h: 170, hang: 1 }, "decor-lantern": { x: 1228, y: 306, h: 196, hang: 1 },
    "decor-herb": { x: 1222, y: 588, h: 125 }, "decor-board": { x: 222, y: 800, h: 220, floor: 1 }, "decor-lemon": { x: 1488, y: 800, h: 320, floor: 1 },
    "decor-stool": { x: 372, y: 928, h: 152, floor: 1 }, "decor-cat": { x: 1192, y: 928, h: 152, floor: 1 }, "decor-lotus": { x: 1366, y: 930, h: 154, floor: 1 } } },
  port: { img: "bg-shop-portrait", wall: 46, awning: 108, base: 1232, oven: [769, 684, 99], spots: { // phone and tablet: home and the decorating page
    "decor-bunting": { x: 262, y: 396, h: 72, hang: 1 }, "decor-lantern": { x: 506, y: 352, h: 250, hang: 1 }, "decor-painting": { x: 668, y: 416, h: 158, hang: 1 },
    "decor-herb": { x: 596, y: 828, h: 128 }, "decor-stool": { x: 346, y: 1044, h: 166, floor: 1 }, "decor-cat": { x: 482, y: 1050, h: 172, floor: 1 }, "decor-lotus": { x: 614, y: 1044, h: 154, floor: 1 },
    "decor-board": { x: 226, y: 1222, h: 206, floor: 1 }, "decor-lemon": { x: 846, y: 1062, h: 310, floor: 1 } } },
};
const shown = (save, id) => { const it = item(id); return !!it && (it.cosmetic ? !!save.owned[id] && !save.decorOff[id] : save.decorEq === id); };
const BONUS_EN = { coinMult: "Coins from every tray", patience: "Bonus time on hard levels", doughTol: "Easier dough", bakeWindow: "Wider perfect bake", sauceRing: "Wider sauce ring", sauceSpeed: "Faster sauce", bonusToppingChance: "Chance of bonus herbs" }; // perks.js has the Thai lines only
const POP = 0.46, OUT = 0.2, SPIN = (id) => id.length * 1.7;

/** where piece `id` is drawn when painting `room` lies at R {x, y, k}; kept whole inside view v (stage px) when one is given */
function pieceRect(room, id, R, v) {
  const P = ROOMS[room].spots[id], im = IMG[item(id).img]; if (!P || !im) return null;
  const h = P.h * R.k, w = h * im.width / im.height; let x = R.x + P.x * R.k, y = R.y + P.y * R.k;
  if (v) { x = v.x1 - v.x0 < w + 12 ? (v.x0 + v.x1) / 2 : clamp(x, v.x0 + w / 2 + 6, v.x1 - w / 2 - 6); if (P.floor) y = Math.min(y, v.y1 - 8); }
  return { x: x - w / 2, y: y - h, w, h, cx: x, foot: y, P, im };
}
/** draws the placed pieces, walls first, then the floor from back to front. o: { t, view, ghost: previewed id, ids, anim, still } */
export function drawPieces(c, save, room, R, o) {
  if (!IMG[ROOMS[room].img]) return;
  const list = (o.ids || PIECES.map((p) => p.id).filter((id) => shown(save, id))).map((id) => [id, pieceRect(room, id, R, o.view)]).filter((q) => q[1]);
  list.sort((a, b) => (a[1].P.hang ? 0 : a[1].P.floor ? 2 : 1) - (b[1].P.hang ? 0 : b[1].P.floor ? 2 : 1) || a[1].foot - b[1].foot);
  for (const [id, q] of list) {
    const ghost = o.ghost === id, a = o.anim?.get(id); let sx = 1, sy = 1, lift = 0, rot = 0, al = 1;
    if (a && !o.still) { // pops up from its spot, squashes a little, settles; leaves by shrinking into it
      if (a.out) { const k = clamp(a.t / OUT); sx = sy = 1 - k; al = 1 - k * 0.6; }
      else { const k = clamp(a.t / POP), b = easeOutBack(k); sy = Math.max(0.05, b); sx = Math.max(0.05, 1 + (1 - b) * (k < 0.4 ? -0.7 : 0.9)); }
    }
    if (ghost && !o.still) { if (q.P.hang) rot = Math.sin(o.t * 2.2) * 0.03; else lift = (0.5 + 0.5 * Math.sin(o.t * 3.4)) * q.h * 0.05; }
    const py = q.P.hang ? q.y : q.foot; // hanging pieces grow from their hook, the others from the ground
    c.save(); c.globalAlpha = al;
    if (q.P.floor) { c.fillStyle = "rgba(80,36,18,.22)"; ell(c, q.cx, q.foot - 2, q.w * 0.42 * sx * (1 - lift / q.h), q.h * 0.05); c.fill(); }
    if (ghost) { // the duck farm's placing frame: green dashes around the spot
      c.save(); c.lineWidth = 2.4; c.setLineDash([7, 5]); c.lineDashOffset = o.still ? 0 : -o.t * 12; rr(c, q.x - 4, q.y - 4, q.w + 8, q.h + 8, 10);
      c.fillStyle = "rgba(74,190,120,.2)"; c.fill(); c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 4.6; c.stroke(); c.strokeStyle = "#2f9a5f"; c.lineWidth = 2.4; c.stroke(); c.restore();
    }
    c.translate(q.cx, py - lift); c.rotate(rot); c.scale(sx, sy); c.imageSmoothingQuality = "high";
    c.drawImage(q.im, -q.w / 2, q.y - py, q.w, q.h);
    if (id === "decor-lantern") { c.globalCompositeOperation = "lighter"; drawGlow(c, 0, q.h * 0.88, q.h * 0.5, 0.22 + (o.still ? 0 : Math.sin(o.t * 1.7) * 0.04)); }
    c.restore();
  }
}
/** special corner over a painted room: tint and a garland of lanterns, or of cool bulbs with snow. e = view, y = where the string hangs */
export function drawCorner(c, f, e, y, t) {
  const W = e.x1 - e.x0, H = e.y1 - e.y0, n = Math.max(9, Math.round(W / 44)), step = W / n, hang = (x) => y + 14 + Math.sin(((x - e.x0) / 400) * Math.PI * 3) * 9;
  c.save();
  c.fillStyle = f.tint; c.fillRect(e.x0, e.y0, W, H);
  c.strokeStyle = "rgba(107,62,42,.75)"; c.lineWidth = 2;
  c.beginPath(); for (let x = e.x0 - 10; x <= e.x1 + 10; x += 10) c.lineTo(x, hang(x)); c.stroke();
  for (let i = 0; i < n; i++) {
    const x = e.x0 + (i + 0.5) * step;
    c.save(); c.translate(x, hang(x)); c.rotate(Math.sin(t * 1.6 + i) * 0.08);
    if (f.id === "lantern") {
      c.globalCompositeOperation = "lighter"; drawGlow(c, 0, 16, 26, 0.18 + Math.sin(t * 2 + i) * 0.05); c.globalCompositeOperation = "source-over";
      c.strokeStyle = PAL.outline; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 5); c.stroke();
      c.fillStyle = ["#E8735A", "#F2C45A", "#F49286"][i % 3]; ell(c, 0, 16, 10, 12); c.fill(); c.stroke();
      c.strokeStyle = "rgba(107,62,42,.45)"; c.beginPath(); c.moveTo(0, 4); c.lineTo(0, 28); c.moveTo(-6, 6); c.quadraticCurveTo(-10, 16, -6, 26); c.moveTo(6, 6); c.quadraticCurveTo(10, 16, 6, 26); c.stroke();
      c.fillStyle = "#F2C45A"; c.strokeStyle = PAL.outline; rr(c, -5, 26, 10, 4, 2); c.fill(); c.stroke();
    } else {
      c.globalCompositeOperation = "lighter"; drawGlow(c, 0, 6, 14, 0.3 + Math.sin(t * 2 + i * 1.7) * 0.2, "170,210,255"); c.globalCompositeOperation = "source-over";
      c.fillStyle = i % 2 ? "#DCEBFF" : "#FFFFFF"; c.strokeStyle = PAL.outline; c.lineWidth = 1.5; ell(c, 0, 7, 4.5, 6); c.fill(); c.stroke();
    }
    c.restore();
  }
  if (f.id === "winter") { // gentle snow
    c.fillStyle = "rgba(255,255,255,.85)";
    for (let i = 0, m = Math.min(110, Math.round(W * H / 5600)); i < m; i++) { const w = W + 10, x = (((i * 97.3 + Math.sin(t * 0.7 + i) * 14) % w) + w) % w, sy = (t * (18 + (i % 5) * 6) + i * 71) % (H + 20); circ(c, e.x0 - 5 + x, e.y0 - 10 + sy, 1.4 + (i % 3) * 0.8); c.fill(); }
  }
  c.restore();
}

/** the decorating page. api = what it needs from game.js (the save is read through a getter: it is replaced on reset) */
export function createDecorate(api) {
  const { G, $, audio, txt, reduced } = api, room = () => (G.wide ? "wide" : "port"), T = () => (reduced() ? 0 : G.t);
  const S = { tab: "decor", sel: null, try: null, folded: false, cam: null, from: null, ct: 1, anim: new Map(), drag: null, pan: null };
  const save = () => api.save(), corner = (id) => CORNERS.find((c) => c.id === id);
  const isOwned = (it) => (PERKS[it.id] ? tierOf(save(), it.id) > 0 : !!save().owned[it.id]);
  const visible = () => { const tr = S.tab === "decor" && S.try, base = PIECES.map((p) => p.id).filter((id) => shown(save(), id)); // lantern and herb pot share one place: trying one takes the other away
    return tr && !base.includes(tr) ? [...base.filter((id) => !(PERKS[tr] && PERKS[id])), tr] : base; };
  const activeF = () => (S.tab === "corner" && S.try ? corner(S.try) : api.activeCorner());
  const trayTop = () => (S.folded ? api.extents().y1 : $("#decor .dc-tray").offsetTop);

  // ── camera: the whole width of the painting above the tray, nudged up or down so the chosen piece is in sight ──
  function target() {
    const e = api.extents(), im = IMG[ROOMS[room()].img], y1 = trayTop(), k = Math.max((e.x1 - e.x0) / im.width, (y1 - e.y0) / im.height), hud = G.st + 60;
    const lo = y1 - im.height * k, hi = e.y0 + ROOMS[room()].wall * k, rest = S.folded ? (G.wide ? y1 - ROOMS.wide.base * k : (lo + e.y0) / 2) : S.tab === "corner" ? hi : y1 - ROOMS[room()].base * k - 6; // the corners hang from the awning
    let y = clamp(S.pan ?? rest, lo, hi); const R = { x: (e.x0 + e.x1) / 2 - im.width * k / 2, y, k };
    const id = S.tab === "decor" && S.pan == null && S.sel, q = id && pieceRect(room(), id, R, view());
    if (q) { const top = hud + (q.P.hang ? 4 : 30), bot = y1 - (q.P.hang ? 38 : 12); if (q.foot > bot) y -= q.foot - bot; if (q.y + (q.foot > bot ? bot - q.foot : 0) < top) y += top - (q.y + (q.foot > bot ? bot - q.foot : 0)); }
    return { ...R, y: clamp(y, lo, hi) };
  }
  function aim(jump) { if (G.scene !== "decor") return; const to = target(); if (jump || !S.cam || reduced()) { S.cam = to; S.ct = 1; } else { S.from = { ...S.cam }; S.ct = 0; } S.to = to; }
  function layout() { // also from resize(): the tray spans the window, whatever the stage does
    const e = api.extents(), d = $("#decor").style; d.setProperty("--dcx0", e.x0.toFixed(1) + "px"); d.setProperty("--dcw", (e.x1 - e.x0).toFixed(1) + "px"); d.setProperty("--dcb", Math.max(0, e.y1 - G.H).toFixed(1) + "px");
    S.pan = null; aim(true); edges();
  }
  function edges() { const r = $("#dc-row"), max = r.scrollWidth - r.clientWidth; r.classList.toggle("fl", r.scrollLeft > 6); r.classList.toggle("fr", max - r.scrollLeft > 6); }

  // ── tray ──
  const coin = `<img src="${imgURL("ui/ui-coin")}" alt="">`, star = `<img src="${imgURL("ui/ui-star")}" alt="">`;
  function bonus(it, long) { const P = PERKS[it.id], t = Math.max(1, tierOf(save(), it.id)); const D = P || DECOR_PERKS[it.id], v = D ? "+" + Math.round((P ? P.tiers[t - 1] : D.v) * 100) + "%" : ""; return !D || !long ? v : txt(P ? perkLine(it.id, t) : decorLine(it.id), `${BONUS_EN[D.stat]} ${v}`); }
  const price = (it) => (PERKS[it.id] ? PERKS[it.id].cost[0] : it.price);
  let thumbs = {};
  function cornerThumb(c) { // a little window onto the room with that corner on
    const im = IMG["bg-shop-portrait"]; if (thumbs[c.id] || !im) return thumbs[c.id] || "";
    const cv = makeCanvas(216, 168), g = cv.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(im, 60, 330, 432, 336, 0, 0, 216, 168); g.scale(1.35, 1.35); drawCorner(g, c, { x0: 0, y0: 0, x1: 160, y1: 125 }, 6, 2.4);
    return (thumbs[c.id] = cv.toDataURL());
  }
  function cards() {
    if (S.tab === "corner") return CORNERS.map((c) => { const open = api.cornerOpen(c), on = open && save().corner === c.id;
      return card(c.id, txt(c.th, c.en), cornerThumb(c), on ? ["on", txt("เปิดอยู่", "On")] : open ? ["own", txt("เปิดได้", "Ready")] : ["", `${star}${api.totalStars()}/${c.stars}`], "", "dc-big"); }).join("");
    const none = !PIECES.some((p) => shown(save(), p.id));
    return PIECES.filter((it) => IMG[it.img]).map((it) => { const own = isOwned(it), on = shown(save(), it.id), p = price(it);
      return card(it.id, txt(it.th, it.en), imgURL(it.img), on ? ["on", txt("วางอยู่", "Placed")] : own ? ["own", txt("มีแล้ว", "Owned")] : [save().coins < p ? "poor" : "", coin + p], bonus(it)); }).join("") +
      `<button class="dc-card dc-none${none ? " on" : ""}" data-id="" aria-label="${txt("เก็บของแต่งทั้งหมด", "Put everything away")}"><span class="crp"><img src="${imgURL("ui/ico-empty")}" alt=""></span><span class="crf${none ? " on" : ""}">${none ? txt("ร้านโล่ง", "Empty") : txt("เก็บหมด", "Clear")}</span></button>`;
  }
  const card = (id, name, src, [cls, strip], chip, big = "") => `<button class="dc-card ${big}${cls === "on" ? " on" : ""}${S.sel === id ? " sel" : ""}${S.try === id ? " try" : ""}" data-id="${id}" aria-label="${name}"><span class="crp"><img src="${src}" alt="">${chip ? `<i class="dc-chip">${chip}</i>` : ""}</span><span class="crf ${cls}">${strip}</span></button>`;
  const btn = (a, label, cls) => `<button class="btn ${cls}" data-a="${a}">${label}</button>`;
  function info() {
    const total = Math.round(bonusTotal(save()) * 100), cap = Math.round(BONUS_CAP * 100), X = `<button class="dc-x" data-a="x" aria-label="${txt("ไม่เอา", "Cancel")}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></button>`;
    if (S.tab === "corner") { const c = corner(S.sel); if (!c) return `<div class="dc-t"><b>${txt("เก็บดาว เปิดมุมใหม่ให้ร้าน", "Collect stars to open corners")}</b><span>${txt(`มีดาวทั้งหมด ${api.totalStars()} ดวง`, `You have ${api.totalStars()} stars`)}</span></div>`;
      const open = api.cornerOpen(c), on = open && save().corner === c.id;
      return `<div class="dc-t"><b>${txt(c.th, c.en)}</b><span>${open ? txt(c.sub.split(" · ").pop(), c.subEn) : txt(`ต้องมี ${c.stars} ดาว · มีแล้ว ${api.totalStars()}`, `Needs ${c.stars} stars, you have ${api.totalStars()}`)}</span></div>` + (open ? btn("corner", on ? txt("ปิดมุม", "Turn off") : txt("เปิดมุมนี้", "Turn on"), on ? "cream" : "mint") : X); }
    const it = item(S.sel); if (!it) return `<div class="dc-t"><b>${txt("แตะของแต่งเพื่อลองวางในร้าน", "Tap a piece to try it in the shop")}</b><span>${txt(`โบนัสรวมตอนนี้ +${total}% (สูงสุด +${cap}%)`, `Bonus now +${total}% (max +${cap}%)`)}</span></div>`;
    const P = PERKS[it.id], t = tierOf(save(), it.id), own = isOwned(it), on = shown(save(), it.id), D = P || DECOR_PERKS[it.id];
    const head = `<div class="dc-t${P && own ? " dc-own" : ""}"><b>${txt(it.th, it.en)}${uiEn(it)}${P && own ? `<i class="dc-tier">${txt("ขั้น", "Tier")} ${t}</i>` : ""}</b><span>${D ? STAT_ICON[D.ico] : ""}<em>${bonus(it, true)}</em></span></div>`;
    if (!own) return head + X + btn("buy", `${txt("ซื้อ", "Buy")} ${coin}${price(it)}`, "mint" + (save().coins < price(it) ? " poor" : ""));
    return head + btn("toggle", on ? txt("เก็บ", "Put away") : txt("วาง", "Place"), (on ? "cream" : "mint") + (P && t < 3 ? " dc-alt" : "")) + (P && t < 3 ? btn("up", `${txt(`ขั้น ${t + 1}`, `Tier ${t + 1}`)} ${coin}${P.cost[t]}`, "mint" + (save().coins < P.cost[t] ? " poor" : "")) : "");
  }
  const uiEn = (it) => (api.lang() === "en" ? "" : `<i class="dc-en">${it.en}</i>`);
  function render() {
    const row = $("#dc-row"), x = row.scrollLeft;
    document.querySelectorAll("#dc-tabs .tab").forEach((b) => { b.classList.toggle("on", b.dataset.k === S.tab); b.setAttribute("aria-pressed", b.dataset.k === S.tab); b.textContent = b.dataset.k === "corner" ? txt("มุมพิเศษ", "Corners") : txt("ของแต่งร้าน", "Decorations"); });
    row.innerHTML = cards(); row.scrollLeft = x; $("#dc-info").innerHTML = info(); $("#decor").classList.toggle("folded", S.folded);
    show("#dc-tag", !!S.try); $("#dc-tag").textContent = txt("ลองวางดู", "Preview"); $("#dc-fold").setAttribute("aria-label", txt("พับถาด ดูร้านเต็มจอ", "Fold the tray")); $("#dc-open b").textContent = txt("ของแต่ง", "Decorate");
    if (S.sel) reveal(row.querySelector(`[data-id="${S.sel}"]`)); edges();
  }
  const show = (q, on) => $(q).classList.toggle("hide", !on);
  function reveal(b) { const r = $("#dc-row"); if (!b) return; const l = b.offsetLeft - 46, rt = b.offsetLeft + b.offsetWidth + 46 - r.clientWidth, to = r.scrollLeft > l ? l : r.scrollLeft < rt ? rt : null; if (to != null) r.scrollTo({ left: to, behavior: reduced() ? "auto" : "smooth" }); }

  // ── the room answers ──
  const view = () => { const e = api.extents(); return { x0: e.x0, x1: e.x1, y1: Infinity }; }; // squarer windows crop the painting at the sides: pieces stay inside
  const rect = (id) => S.cam && pieceRect(room(), id, S.cam, view());
  function appear(id) { S.anim.set(id, { t: 0 }); audio.pop(1.15); setTimeout(() => audio.plink(1), 130); api.buzz(10); }
  function leave(id) { S.anim.set(id, { t: 0, out: true }); audio.pop(0.7); }
  function dust(id, kind = "puff", n = 4) { const q = rect(id); if (q && !reduced()) for (let i = 0; i < n; i++) api.fx(kind, q.cx + (Math.random() - 0.5) * q.w, q.P.hang ? q.y + q.h * 0.4 : q.foot - 4, { sp: 34, size: 0.8 }); }
  /** after something in the save changed: whatever came pops in, whatever went shrinks away */
  function refresh(before) { const now = visible(); now.filter((id) => !before.includes(id)).forEach((id) => { appear(id); dust(id); }); before.filter((id) => !now.includes(id)).forEach(leave); render(); S.pan = null; aim(); }
  function pick(id) {
    const before = visible();
    if (S.tab === "corner") { const c = corner(id), open = api.cornerOpen(c);
      if (open) { S.sel = id; S.try = null; toggleCorner(id); return; }
      const off = S.try === id; S.sel = S.try = off ? null : id; audio.plink(off ? 0.8 : 1); render(); return; }
    const it = item(id);
    if (!it) { S.sel = S.try = null; audio.tap(); if (PIECES.some((p) => shown(save(), p.id))) api.act("decor-none", "clear"); refresh(before); return; }
    if (isOwned(it)) { S.sel = id; S.try = null; api.act(id, shown(save(), id) ? (it.cosmetic ? "toggle" : "off") : it.cosmetic ? "toggle" : "wear"); refresh(before); return; }
    const off = S.try === id; S.sel = S.try = off ? null : id; refresh(before);
  }
  function toggleCorner(id) { const s = save(); s.corner = s.corner === id ? null : id; api.persist(); if (s.corner) { audio.fanfare(true); const e = api.extents(); for (let i = 0; i < 8; i++) api.fx("star", lerp(e.x0 + 30, e.x1 - 30, Math.random()), G.st + 80 + Math.random() * 90, { sp: 30 }); } else audio.pop(0.7); render(); }
  function act(a) {
    const before = visible(), id = S.sel;
    if (a === "x") { S.sel = S.try = null; refresh(before); }
    else if (a === "corner") toggleCorner(id);
    else if (a === "toggle") pick(id);
    else if (a === "buy" || a === "up") api.act(id, a); // asks first (the purchase card), then bought() runs
  }
  function bought(id) { S.try = null; S.sel = id; S.anim.set(id, { t: 0 }); render(); dust(id, "star", 6); S.pan = null; aim(); }
  function fold(on) { if (S.folded === on) return; S.folded = on; S.pan = null; audio.whoosh(); render(); aim(); }
  function setTab(k) { if (S.tab === k) return; const before = visible(); S.tab = k; S.sel = S.try = null; $("#dc-row").scrollLeft = 0; refresh(before); }

  const scene = {
    enter() { const k = G.decorTab || "decor"; G.decorTab = null; Object.assign(S, { tab: k, sel: null, try: null, folded: false, pan: null, drag: null }); S.anim.clear(); G.chef = null; G.cust = null; $("#dc-row").scrollLeft = 0; render(); layout(); },
    update(dt) {
      for (const [id, a] of S.anim) { a.t += dt; if (a.t > (a.out ? OUT : POP)) S.anim.delete(id); }
      if (S.ct < 1) { S.ct = Math.min(1, S.ct + dt / 0.42); const k = easeInOutCubic(S.ct); for (const p of ["x", "y", "k"]) S.cam[p] = lerp(S.from[p], S.to[p], k); }
    },
    draw(c) {
      const e = api.extents(), R = S.cam, D = ROOMS[room()], im = IMG[D.img], t = T(), still = reduced(); if (!R || !im) return;
      c.imageSmoothingQuality = "high";
      if (R.y > e.y0) { const h = R.y - e.y0 + 1, s = h / R.k; c.save(); c.translate(0, R.y * 2); c.scale(1, -1); c.drawImage(im, 0, 0, im.width, s, R.x, R.y, im.width * R.k, h); c.restore(); } // the wall goes on above the painting
      c.drawImage(im, R.x, R.y, im.width * R.k, im.height * R.k);
      c.save(); c.globalCompositeOperation = "lighter"; drawGlow(c, R.x + D.oven[0] * R.k, R.y + D.oven[1] * R.k, D.oven[2] * R.k * 1.5, 0.24 + (still ? 0 : Math.sin(t * 2.1) * 0.035), "236,150,90"); c.restore();
      api.atmos(c);
      const f = activeF(); const gy = R.y + D.awning * R.k; if (f) drawCorner(c, f, e, gy > e.y0 - 60 ? Math.max(gy, G.st + 56) : gy, t);
      const ids = visible(); for (const [id, a] of S.anim) if (a.out && !ids.includes(id)) ids.push(id);
      drawPieces(c, save(), room(), R, { t, ids, anim: S.anim, ghost: S.tab === "decor" ? S.try : null, still, view: view() });
      tag();
    },
    down(p) { S.drag = { y: p.y, y0: S.cam.y, moved: false }; },
    move(p) { const d = S.drag; if (!d) return; if (!d.moved && Math.abs(p.y - d.y) < 7) return; d.moved = true; S.pan = d.y0 + p.y - d.y; S.ct = 1; S.cam = target(); S.pan = S.cam.y; },
    up(p) { const d = S.drag; S.drag = null; if (!d || d.moved) return; const before = visible();
      if (S.folded) { fold(false); return; }
      const hit = S.tab === "decor" && before.filter((id) => { const q = rect(id); return q && p.x > q.x - 4 && p.x < q.x + q.w + 4 && p.y > q.y - 4 && p.y < q.foot + 4; }).sort((a, b) => rect(a).w * rect(a).h - rect(b).w * rect(b).h)[0];
      if (hit) { S.anim.set(hit, { t: 0.12 }); audio.plink(1.1); if (hit !== S.sel) { if (S.try && S.try !== hit) S.try = null; S.sel = hit; refresh(before); } } else if (S.sel) { S.sel = S.try = null; refresh(before); } },
  };
  let tagTf = "";
  function tag() { // "preview" flag pinned to the piece; a corner has no spot of its own, so the flag hangs under the garland
    if (!S.try) return; const e = api.extents(), el = $("#dc-tag"), w = el.offsetWidth, q = S.tab === "decor" && rect(S.try);
    const x = q ? clamp(q.cx - w / 2, e.x0 + 8, e.x1 - w - 8) : (e.x0 + e.x1) / 2 - w / 2, y = !q ? G.st + 118 : q.P.hang ? q.foot + 8 : Math.max(G.st + 60, q.y - 34), tf = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    if (tf !== tagTf) el.style.transform = tagTf = tf;
  }
  function wire() {
    $("#dc-row").addEventListener("click", (e) => { const b = e.target.closest(".dc-card"); if (b) { api.ripple(e); pick(b.dataset.id); } });
    $("#dc-row").addEventListener("scroll", edges, { passive: true });
    $("#dc-row").addEventListener("wheel", (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { $("#dc-row").scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    $("#dc-info").addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b) { audio.tap(); act(b.dataset.a); } });
    document.querySelectorAll("#dc-tabs .tab").forEach((b) => b.addEventListener("click", () => { audio.tap(); setTab(b.dataset.k); }));
    $("#dc-fold").addEventListener("click", () => fold(true)); $("#dc-open").addEventListener("click", () => fold(false));
  }
  /** QA: client px of every visible piece and of the tray */
  const geom = () => { const o = {}; for (const id of visible()) { const q = rect(id), a = api.toClient(q.x, q.y), b = api.toClient(q.x + q.w, q.foot); o[id] = { x: a.x, y: a.y, r: b.x, b: b.y }; } return { pieces: o, tray: api.toClient(0, trayTop()).y, try: S.try, sel: S.sel, folded: S.folded, moving: S.ct < 1 || S.anim.size > 0 }; };
  return { scene, layout, bought, wire, geom, render, placed: () => PIECES.filter((p) => shown(save(), p.id)) };
}
