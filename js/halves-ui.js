// Half and half in the kitchen: what the order card, the chips and the toppings step do when the order has two sides. The rules are in js/halves.js; game.js only asks.
// The player taps a half to work on it (it stays bright, the other one rests in shade) and then its bowls; a dragged piece lands where it is dropped. A piece on the wrong
// half gets a ring: a tap sends it over to its own side.
import { SIDE, tally, spotOn, homeOf, sideDone, sideAt, sidesOf, halfIcon, drawGuide, drawBadge } from "./halves.js?v=20261214r33";
import { RECIPES, TOPPINGS } from "./content.js?v=20261214r33";

/** ctx: { G, $, audio, buzz, toast, animIn, reduced, drawHand, ring(c, piece, colour) } */
export function createHalf(ctx) {
  const { G } = ctx; let side = 0, told = [false, false];
  const on = () => !!G.order?.halves && !G.order.craving && !G.memory, H = () => G.order.halves, T = () => tally(H(), G.pizza.toppings);
  const inner = () => G.pizza.dough * 0.84; // where a topping may lie
  function enter() { side = 0; told = [false, false]; }
  function choose(s, quiet) { if (s === side) return; side = s; if (quiet) return; ctx.audio.pop(1.2); ctx.buzz(6); }
  /** the order card: both recipes side by side, divided like the pizza */
  const card = () => `<div class="hf-card">${H().map((h, s) => `<div class="hf-col"><b class="hf-n">${halfIcon(s)}<span>${RECIPES[h.recipe].th}</span></b><div class="hf-in">${Object.entries(h.need).map(([t, n]) => `<span class="hf-it"><img src="${G.toppingIcons[t]}" alt=""><b>×${n}</b><i>${TOPPINGS[t].label || TOPPINGS[t].th}</i></span>`).join("")}</div></div>`).join("")}</div>`;
  /** the chips at the top while cooking: one row for each half */
  function chips(live, wrong, reqs) {
    const N = live ? T() : null;
    return H().map((h, s) => `<span class="hf-row${live && s === side ? " at" : ""}">${halfIcon(s)}${Object.entries(h.need).map(([t, n]) => { const have = N ? N.have[s][t] || 0 : 0; return `<span class="chip ${live ? (have === n ? "ok" : have > n ? "over" : "") : ""}" data-t="${t}"><img src="${G.toppingIcons[t]}" alt="">${live ? have + "/" + n : "×" + n}</span>`; }).join("")}</span>`).join("") + wrong + reqs;
  }
  /** for a tapped bowl: a free place on the half at hand */
  const spot = () => spotOn(side, G.pizza.toppings, G.pizza.dough * 0.72);
  /** a piece landed: → "ok" | "extra" | "astray" | "off"; the words for it, and the way on when a half is finished */
  function landed(type, x) {
    choose(Math.abs(x) < 0.02 ? side : sideAt(x), true); const N = T(), k = G.pizza.toppings.length - 1;
    if (!sidesOf(H(), type).length) return "off";
    if (N.astray.includes(k)) { const s = homeOf(H(), N, type, side); ctx.toast(`${TOPPINGS[type].th}เป็นของครึ่ง${SIDE[s].th} แตะชิ้นนั้นเพื่อย้าย`, `It goes on the ${SIDE[s].en} half · tap it to move it`, "warn"); return "astray"; }
    if ((N.have[side][type] || 0) > H()[side].need[type]) return "extra";
    if (sideDone(H(), N, side) && !told[side] && !sideDone(H(), N, 1 - side)) { told[side] = true; ctx.toast(`ครึ่ง${SIDE[side].th}ครบแล้ว! แตะครึ่ง${SIDE[1 - side].th}ต่อเลย`, `That half is done! Now tap the ${SIDE[1 - side].en} one`); }
    return "ok";
  }
  /** a touch on the pizza where no piece lies chooses that half. p = stage point; → taken? */
  function touch(p) { const L = G.L, u = (p.x - L.px) / L.R, v = (p.y - L.py) / L.R; if (Math.hypot(u, v) > G.pizza.dough) return false; choose(sideAt(u)); return true; }
  /** a tap on a piece: on the wrong half it hops over to its own one, else it stays where it was and its half is chosen. piece = the one just lifted off; → where it goes */
  function tapPiece(piece) {
    const N = tally(H(), [...G.pizza.toppings, piece]); if (!N.astray.includes(G.pizza.toppings.length)) { choose(sideAt(piece.x)); return piece; }
    const s = homeOf(H(), N, piece.type, sideAt(piece.x)), q = spotOn(s, G.pizza.toppings, G.pizza.dough * 0.72); choose(s, true); ctx.audio.pop(1.3); return { ...piece, x: q.u, y: q.v, s: 1.6, sv: 0 };
  }
  /** what is still missing, each half by itself: [[type, how many, side], …]. A piece that only lies on the wrong half is not missing, it has its own words */
  function missing() { const N = T(), tops = G.pizza.toppings, stray = {}; for (const i of N.astray) stray[tops[i].type] = (stray[tops[i].type] || 0) + 1;
    return H().flatMap((h, s) => Object.entries(h.need).map(([t, n]) => { let k = Math.max(0, n - (N.have[s][t] || 0)); const d = Math.min(k, stray[t] || 0); if (d) { stray[t] -= d; k -= d; } return [t, k, s]; })).filter((x) => x[1] > 0); }
  /** "ครึ่งซ้าย" when all of it belongs to one half: [Thai, English] */
  const where = (lack) => (lack.length && lack.every((x) => x[2] === lack[0][2]) ? [`ครึ่ง${SIDE[lack[0][2]].th}`, ` on the ${SIDE[lack[0][2]].en} half`] : ["", ""]);
  function draw(c) {
    const L = G.L, N = T(), h = G.held, sides = h ? sidesOf(H(), h.type) : null, lit = sides ? (sides.length === 1 ? sides[0] : -1) : side;
    drawGuide(c, { x: L.px, y: L.py, r: L.R * inner(), lit, t: G.t, still: ctx.reduced() });
    for (const i of N.astray) ctx.ring(c, G.pizza.toppings[i], "#F2A23A");
    if (!h && !G.tut && sideDone(H(), N, side) && !sideDone(H(), N, 1 - side)) { const k = ctx.reduced() ? 0.5 : (G.t % 1.2) / 1.2, x = L.px + (side ? -1 : 1) * L.R * 0.4; ctx.drawHand(c, x, L.py + 6, 0.95, k < 0.45 ? k / 0.45 : 0); } // this half is ready: the hand shows the other one
  }
  const badge = (c, type, x, y) => drawBadge(c, x, y, sidesOf(H(), type));
  return { on, enter, choose, card, chips, spot, landed, touch, tapPiece, missing, where, draw, badge, tally: T, side: () => side, state: () => (on() ? { side, ...T() } : null) };
}
