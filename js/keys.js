// r29: the whole pizza can be made from the keyboard. The keys move a drawn hand and press it down, and every step receives the same down / move / up
// it gets from a finger, so scores, hints and sounds are the same. Nothing here knows how a step works, only where its things are.
//   dough: an arrow stretches that way · sauce, cheese: arrows move, hold Space to pour · toppings: 1-6 pick a bowl (half and half: left / right choose the half), or arrows + Space · oven: up, then Space
//   cutting: left / right turn the line, Space cuts · Enter: done / next · Backspace: undo
import { clamp } from "./util.js?v=20261214r34";

const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const STEPS = ["dough", "sauce", "cheese", "toppings", "oven", "slice"];
const HINT = {
  dough: ["กดลูกศรเพื่อยืดแป้ง", "Arrow keys stretch the dough"],
  sauce: ["ลูกศรเลื่อนมือ · กดเว้นวรรคค้างเพื่อทา", "Arrows move · hold Space to spread"],
  cheese: ["ลูกศรเลื่อนมือ · กดเว้นวรรคค้างเพื่อโรย", "Arrows move · hold Space to sprinkle"],
  toppings: ["กดเลข 1-6 เพื่อวางจากชาม", "Keys 1-6 drop a topping"],
  halves: ["ลูกศรซ้ายขวาเลือกครึ่ง · กดเลขเพื่อวางจากชาม", "Left / right pick a half · number keys drop a topping"],
  oven: ["กดลูกศรขึ้นเพื่อดันเข้าเตา", "Press Up to slide it in"],
  slice: ["ลูกศรซ้ายขวาหมุนเส้น · เว้นวรรคเพื่อหั่น", "Left / right turn the line · Space cuts"],
};
/** ctx: { G, $, scene(), guess(key), half (js/halves-ui.js), toast, done(), undo(), tutHide, reduced, drawHand, drawCutter, busyPointer() } */
export function createKeys(ctx) {
  const { G, $ } = ctx, held = new Set(); let on = false, name = "", x = 0, y = 0, down = false, ang = Math.PI / 2, stroke = null;
  const S = () => ctx.scene(), vis = (q) => { const e = $(q); return !!e && e.offsetParent !== null && !e.classList.contains("hide"); };
  const dialog = () => [...document.querySelectorAll(".modal:not(.hide), #intro:not(.hide)")].some((e) => e.offsetParent !== null || getComputedStyle(e).display !== "none");
  const enter = () => { if (name === G.scene) return; name = G.scene; held.clear(); x = G.L.px; y = G.L.py; down = false; stroke = null; ang = Math.PI / 2; on = false; };
  /** where the hand works: sauce and cheese never leave the crust, so a hand over a corner pours at the rim and its row stays straight */
  const at = () => { if (G.scene !== "sauce" && G.scene !== "cheese") return { x, y }; const R = G.L.R * 0.93 * Math.min(1, G.pizza.dough), dx = x - G.L.px, dy = y - G.L.py, d = Math.hypot(dx, dy), k = d > R ? R / d : 1; return { x: G.L.px + dx * k, y: G.L.py + dy * k }; };
  const lift = () => { if (down) { down = false; S().up?.(at()); } };
  /** forget everything that is pressed: the mouse took over, a dialog opened or the window lost the keyboard */
  function drop() { held.clear(); if (down || stroke) { down = false; stroke = null; const s = S(); if (s) (s.cancel || s.up)?.call(s, { x, y }); } }
  function cut() { const r = G.L.R * 1.18, cx = Math.cos(ang) * r, cy = Math.sin(ang) * r, p = { x: G.L.px, y: G.L.py }; S().down({ x: p.x - cx, y: p.y - cy }); S().move({ x: p.x + cx, y: p.y + cy }); S().up({ x: p.x + cx, y: p.y + cy }); }
  function press(e) {
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || G.trans || G.paused || dialog()) return;
    const a = document.activeElement, k = e.key, use = () => { e.preventDefault(); };
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    const onButton = a && a !== document.body && a.offsetParent !== null && a.matches("button, a, [tabindex]"); // a button the player walked to with Tab keeps Enter and Space
    if (k === "Enter" && !onButton && !e.repeat) { const q = { order: "#btn-take", result: "#btn-next", dayend: "#btn-de-next" }[G.scene]; if (q && vis(q)) { use(); $(q).click(); return; } }
    if (G.scene === "order" && ctx.guess?.(k)) { use(); return; } // three cards to choose from: 1-3, or the arrows and Enter
    if (G.scene === "serve" && (k === " " || k === "Enter") && !onButton && !e.repeat) { use(); S().down?.({ x: 195, y: 300 }); return; }
    if (!STEPS.includes(G.scene) || ctx.busyPointer()) return; enter();
    const mine = DIR[k] || k === " " || k === "Enter" || k === "Backspace" || (G.scene === "toppings" && /^[1-9]$/.test(k)); if (!mine || (onButton && (k === " " || k === "Enter"))) return; use();
    if (G.tut && vis("#tut")) { if (!e.repeat) ctx.tutHide(); return; } // the first key closes the tutorial card
    if (!on) { on = true; const h = HINT[G.scene === "toppings" && ctx.half?.on() ? "halves" : G.scene]; if (h && !(G.scene === "oven" && G.ov.phase !== "load")) ctx.toast(h[0], h[1]); }
    if (k === "Enter") { if (!e.repeat) { lift(); ctx.done(); } return; }
    if (k === "Backspace") { if (!e.repeat) ctx.undo(); return; }
    if (G.scene === "dough") { const d = DIR[k] || (k === " " ? [0, -1] : null); if (d && !stroke) { stroke = { d, t: 0 }; S().down({ x: G.L.px, y: G.L.py }); } return; }
    if (G.scene === "toppings" && /^[1-9]$/.test(k)) { const t = G.L.trays[+k - 1]; if (t && !down && !e.repeat) { S().down({ x: t.x, y: t.y }); S().up({ x: t.x, y: t.y }); } return; }
    if (G.scene === "oven") { if (e.repeat) return; if (G.ov.phase === "load" && (k === "ArrowUp" || k === " ")) S().slideIn(); else if (G.ov.phase === "bake" && (k === " " || k === "ArrowDown")) S().pull(); return; }
    if (G.scene === "slice" && k === " ") { if (!e.repeat) cut(); return; }
    if (G.scene === "toppings" && DIR[k]?.[0] && !down && ctx.half?.on()) { if (!e.repeat) ctx.half.choose(DIR[k][0] > 0 ? 1 : 0); }
    held.add(k);
  }
  function release(e) { held.delete(e.key); if (e.key === " ") lift(); }
  function update(dt) {
    if (!STEPS.includes(G.scene)) { if (name) { name = ""; on = false; held.clear(); stroke = null; down = false; } return; }
    if (!on || name !== G.scene) return;
    if ((held.size || down || stroke) && dialog()) { drop(); return; }
    if (stroke) { stroke.t += dt / 0.22; const r = Math.min(1, stroke.t) * G.L.R * 1.05; x = G.L.px + stroke.d[0] * r; y = G.L.py + stroke.d[1] * r; S().move({ x, y }); if (stroke.t >= 1) { stroke = null; S().up({ x, y }); } return; }
    let vx = 0, vy = 0; for (const k of held) if (DIR[k]) { vx += DIR[k][0]; vy += DIR[k][1]; }
    if (G.scene === "slice") { ang = (ang + (vx || vy) * dt * 1.1 + Math.PI) % Math.PI; return; }
    if (G.scene !== "sauce" && G.scene !== "cheese" && G.scene !== "toppings") return;
    const n = Math.hypot(vx, vy) || 1, v = G.L.R * 2.1 * dt, reach = G.L.R * 1.1; x += (vx / n) * v; y += (vy / n) * v;
    if (G.scene === "toppings") { x = clamp(x, G.wide ? G.wx0 : 8, G.wide ? G.wx1 : 382); y = clamp(y, G.L.py - reach, G.L.trayY + 10); }
    else { x = clamp(x, G.L.px - reach * 0.85, G.L.px + reach * 0.85); y = clamp(y, G.L.py - reach * 0.85, G.L.py + reach * 0.85); }
    if (held.has(" ") && !down) { down = true; S().down(at()); } else if (down) S().move(at());
  }
  function draw(c) {
    if (!on || name !== G.scene || G.tut) return;
    if (G.scene === "slice") { if (G.sliceFinished) return; const r = G.L.R * 1.18, cx = Math.cos(ang) * r, cy = Math.sin(ang) * r; c.save(); c.strokeStyle = "#9c7151"; c.lineWidth = 4; c.lineCap = "round"; c.setLineDash([8, 7]); c.beginPath(); c.moveTo(G.L.px - cx, G.L.py - cy); c.lineTo(G.L.px + cx, G.L.py + cy); c.stroke(); c.restore(); ctx.drawCutter(c, G.L.px + cx, G.L.py + cy, ang); return; }
    if (G.scene === "dough" ? stroke : G.scene !== "oven") { const p = at(); ctx.drawHand(c, p.x, p.y, 1, 0); }
  }
  addEventListener("keydown", press); addEventListener("keyup", release); addEventListener("blur", drop);
  addEventListener("click", (e) => { if (e.detail > 0 && STEPS.includes(G.scene)) e.target.closest?.("button")?.blur(); }, true); // a button pressed with the mouse gives Space and Enter back to the pizza
  return { update, draw, drop: () => { drop(); on = false; }, active: () => on };
}
