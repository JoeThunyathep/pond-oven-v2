// The recipe book: every pizza of the game with its toppings, how to make it perfect, who loves it and the best level with it. One page lies over whatever is on
// screen (home, level book, order), so nothing under it is entered again: closing it leaves an order exactly as it was.
// The pure part (firstLevelOf, reached, countsFor, fansOf, bestOf, tipsFor) reads the levels and the save and keeps nothing. createRecipes(ctx) is the page.
import { RECIPES, TOPPINGS, TOP_ORDER, CUSTOMERS, GUESTS, CORNERS, SPECIALS, dayDef, dayOrders, buildOrder, DAY_COUNT } from "./content.js?v=20261214r30";

// ── what the levels say
let seen = null;
const scan = () => { if (!seen) { seen = {}; for (let n = 1; n <= DAY_COUNT; n++) for (const o of dayOrders(n)) { if (o.halves) continue; /* half a pizza is not the recipe */ const L = (seen[o.recipe] ||= []); if (!L.includes(n)) L.push(n); } } return seen; };
/** every level with this recipe on its orders, first one first (the festival recipes have none) */
export const levelsOf = (id) => scan()[id] || [];
export const firstLevelOf = (id) => levelsOf(id)[0] || Infinity;
/** the book's order: as the levels bring them, the festival recipes last */
export const RECIPE_LIST = Object.keys(RECIPES).map((id, k) => [id, firstLevelOf(id), k]).sort((a, b) => (a[1] === b[1] ? a[2] - b[2] : a[1] - b[1])).map((x) => x[0]);
export const cornerOf = (id) => CORNERS.find((c) => c.id === RECIPES[id]?.festival) || null;

// ── what the save says. Nothing new is stored: `days` (stars per level), `best` (points per level) and `done` (recipes served) are enough, so an old player's book is full on the first day.
const openLevel = (save) => { let n = 1; while (save.days?.[n] >= 1) n++; return Math.min(n, DAY_COUNT); };
/** met: the level that brings it is open, its festival corner is open, or it was served before (stars: all the player's stars) */
export function reached(save, id, stars = 0) { const c = cornerOf(id); return !!save.done?.[id] || (c ? stars >= c.stars : firstLevelOf(id) <= openLevel(save) || levelsOf(id).some((n) => save.days?.[n] >= 1)); }
/** the pieces an order of level n asks for */
export const countsFor = (id, n) => buildOrder(dayDef(n), "na", id, [], () => 0).need;
export const fansOf = (id) => [...Object.entries(CUSTOMERS), ...Object.entries(GUESTS)].filter(([, d]) => d.fav.includes(id)).map(([k]) => k);
/** the best level with this recipe: { n, stars, avg } (avg = points per pizza in that level, 0 when an old save doesn't know), or null. The save has no score per recipe. */
export function bestOf(save, id) {
  let b = null; for (const n of levelsOf(id)) { const stars = save.days?.[n] || 0; if (!stars) continue; const avg = Math.round((save.best?.[n] || 0) / dayDef(n).orders); if (!b || stars > b.stars || (stars === b.stars && avg > b.avg)) b = { n, stars, avg }; }
  return b;
}
/** how to make it perfect; with an order, what this guest asked for counts */
export function tipsFor(reqs = []) {
  const has = (t) => reqs.find((r) => r.type === t), n = has("slices")?.n || 8;
  return [
    ["dough", "แป้ง", has("thin") ? "แป้งบาง! แผ่ให้ถึงวงกลมวงนอกสุด" : "แผ่ให้ถึงเส้นวงกลมพอดี", !!has("thin")],
    ["sauce", "ซอส", "ทาให้ทั่ว แต่อย่าให้เลอะขอบ", false],
    ["cheese", "ชีส", has("cheese") ? "ชีสเยอะ! โรยซ้ำให้หนาทั้งถาด" : "โรยให้ทั่วจนไม่เหลือช่องว่าง", !!has("cheese")],
    ["top", "หน้า", has("half") ? "ครึ่งใครครึ่งมัน! วางให้อยู่ฝั่งของตัวเอง" : "วางให้ครบพอดี ไม่ขาด ไม่เกิน", !!has("half")],
    ["oven", "อบ", has("crisp") ? "กรอบพิเศษ! เอาออกช่วงท้ายของช่องเขียว" : "เอาออกตอนเข็มอยู่กลางช่องเขียว", !!has("crisp")],
    ["slice", "หั่น", `ปาดผ่านกลาง ${n / 2} ครั้ง ได้ ${n} ชิ้นเท่า ๆ กัน`, n !== 8],
  ];
}
const NOTE = {
  sauce: "น้อยแต่อร่อย ซอสทั่วถาดคือหัวใจของสูตรนี้", tomato: "มะเขือเทศสุกกำลังดี วางห่าง ๆ กัน จะได้เจอทุกคำ", cheesy: "ชีสคือพระเอก โรยให้ทั่วแล้วจะยืดได้ทุกคำ",
  basil: "โหระพาเยอะกว่ามะเขือเทศ หอมตั้งแต่ยังไม่เปิดเตา", margherita: "สูตรเต็มสูตรแรก ที่เชฟทุกคนต้องทำเป็น", pepper: "พริกหยวกไม่เผ็ดนะ กรุบและหวานนิด ๆ",
  cornpep: "ข้าวโพดชิ้นเล็ก นับให้ดีก่อนส่งเข้าเตา", corn: "ข้าวโพดเยอะที่สุดในตำรา วางให้ทั่ว อย่ากองตรงกลาง", veggie: "ผักสามแปลงในถาดเดียว วางสลับสีแล้วสวยมาก",
  knight: "อิ่มแบบอัศวิน เห็ดกับข้าวโพดต้องมาเต็ม", olive: "มะกอกเค็มมัน ตัดด้วยพริกหยวกกรุบ ๆ", wizard: "เผ็ดจริง! ถ้าลูกค้าบอกว่าไม่เผ็ด ให้เว้นพริกไว้",
  mushroom: "กลิ่นป่าเต็มถาด ปิดท้ายด้วยใบโหระพา", seafood: "กุ้งตัวโตจากเรือกัปตันหอย หอมใบโหระพา", shrimpbasil: "พริกใส่น้อยกว่าอย่างอื่น แค่ให้เผ็ดนิด ๆ",
  sweet: "หวานฉ่ำเหมือนขนม มะเขือเทศช่วยตัดรสไม่ให้เลี่ยน", shrimppine: "เค็มจากทะเล หวานจากผลไม้ อร่อยจนราชายังขอ", royal: "หกอย่าง อย่างละนิด ครบทุกหน้าในตำรา",
  hawaii: "แฮมเค็มนิด สับปะรดฉ่ำหน่อย คู่นี้ไม่เคยทะเลาะกัน", sausage: "ไส้กรอกหอมควัน กัดแล้วเจอข้าวโพดหวานทุกคำ", morning: "กระเทียมเจียวหอม ๆ ต้องมาก่อน พริกค่อยตาม",
  lotus: "ฝานรากบัวให้เห็นรู วางห่าง ๆ แล้วจะกรุบทุกชิ้น", pond: "ทั้งบึงในถาดเดียว รากบัว ผักบุ้ง แล้วก็กุ้ง", catch: "ปลาหมึกไม่ชอบเตานาน เอาออกตอนช่องเขียวพอดีนะ",
  broccoli: "วางบรอกโคลีให้ตั้ง ๆ เหมือนป่าจิ๋ว แล้วซ่อนกุ้งไว้ข้างใน", pumpkin: "ฟักทองหวานมัน ตัดกับโหระพาหอม ชีสสดวางทีละก้อน", feast: "ของดีจากเรือสามลำ ส้ม เขียว ขาว ครบในถาดเดียว",
  krathong: "สูตรงานลอยกระทง อร่อยใต้แสงโคม", winter: "สูตรหน้าหนาว กินแล้วอุ่นถึงขนหาง",
};

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// ── the pictures: a finished pizza painted by the game's own renderPizza, once per recipe. Every <canvas class="rb-pz" data-id data-dark> gets its copy.
/** ctx: { newPizza, renderPizza, scatter(need, seed), makeCanvas, ensureTops(list), hasTops(list) }. A later book's toppings may not be loaded yet: a silhouette does without them (and isn't kept as the picture), a met recipe waits for them. */
export function createPizzaPics(ctx) {
  const S = 340, made = {}, dark = {}; let wait = [], run = 0;
  function bake(id) {
    const P = ctx.newPizza(RECIPE_LIST.indexOf(id) * 31 + 7), g = P.sauceCv.getContext("2d"), N = P.sauceCv.width;
    Object.assign(P, { stage: "slice", dough: 1, bake: 0.95, sauceAmt: 1, cheeseAmt: 1, topR: 0.135 });
    g.fillStyle = "rgb(208,58,42)"; g.beginPath(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * Math.PI * 2, r = (N / 2.6) * (0.82 + 0.014 * Math.sin(5 * a) + 0.01 * Math.sin(9 * a + 1)); g.lineTo(N / 2 + Math.cos(a) * r, N / 2 + Math.sin(a) * r); } g.fill();
    P.csites.forEach((c, k) => { c.on = !c.layer2 && k % 8 !== 3; c.born = -9; });
    P.toppings = ctx.scatter(RECIPES[id].need, RECIPE_LIST.indexOf(id) * 17 + 3).map((t) => ({ type: t.type, x: t.u, y: t.v, rot: t.rot, s: 1, k: 1 }));
    const big = ctx.makeCanvas(S * 1.22, S * 1.22); ctx.renderPizza(big, P, 0);
    const c = ctx.makeCanvas(S, S); c.getContext("2d").drawImage(big, -(big.width - S) / 2, -(big.height - S) / 2); return c;
  }
  const whole = (id) => ctx.hasTops(Object.keys(RECIPES[id].need)), pic = (id) => made[id] || (whole(id) ? (made[id] = bake(id)) : bake(id));
  function shade(id) { // not met yet: only its shape, in brown ink
    if (dark[id]) return dark[id]; const c = ctx.makeCanvas(S, S), g = c.getContext("2d"); g.drawImage(pic(id), 0, 0); g.globalCompositeOperation = "source-in";
    const f = g.createRadialGradient(S * 0.42, S * 0.36, 10, S / 2, S / 2, S * 0.5); f.addColorStop(0, "#a98563"); f.addColorStop(1, "#7a5338"); g.fillStyle = f; g.fillRect(0, 0, S, S); return (dark[id] = c);
  }
  const asked = {}; // recipe → its toppings are on the way; they are asked for once per paint, so a failed download is tried again the next time the page is opened
  const late = (cv) => { const id = cv.dataset.id; if (cv.dataset.dark || whole(id)) return false; (asked[id] ||= ctx.ensureTops(Object.keys(RECIPES[id].need)).finally(() => { delete asked[id]; })).then((ok) => { if (ok && cv.isConnected && !cv.classList.contains("ok")) { wait.push(cv); if (!run) run = requestAnimationFrame(step); } }); return true; };
  const draw = (cv) => { const src = cv.dataset.dark ? shade(cv.dataset.id) : pic(cv.dataset.id), g = cv.getContext("2d"); g.imageSmoothingQuality = "high"; g.clearRect(0, 0, cv.width, cv.height); g.drawImage(src, 0, 0, cv.width, cv.height); cv.classList.add("ok"); };
  const step = () => { run = 0; const t0 = performance.now(); while (wait.length && performance.now() - t0 < 12) { const cv = wait.shift(); if (cv.isConnected && !late(cv)) draw(cv); } if (wait.length) run = requestAnimationFrame(step); };
  /** paint the pizzas inside root: those already baked at once, the others a few per frame */
  return { paint(root) { root.querySelectorAll("canvas.rb-pz:not(.ok)").forEach((cv) => { if (made[cv.dataset.id]) draw(cv); else wait.push(cv); }); if (wait.length && !run) run = requestAnimationFrame(step); } };
}
export const pizzaTag = (id, px, off = false) => `<canvas class="rb-pz" width="${px}" height="${px}" data-id="${id}"${off ? ' data-dark="1"' : ""} aria-hidden="true"></canvas>`;

/**
 * The page. ctx: { G, $, show, animIn, audio, buzz, track, save(), stars(), pics, reqIcon, reqText, faceURL, imgURL, UI, order(), home(), reduced }
 * order() → { recipe, need, reqs, level } of the order on screen, or null; its recipe is null while it must not be told (guess and mood orders).
 */
export function createRecipes(ctx) {
  const { G, $, UI } = ctx; let on = false, cur = null, view = "index", ord = null, from = null, was = false;
  const root = () => $("#recipes"), wide = () => !!G.wide;
  const can = (id) => reached(ctx.save(), id, ctx.stars()) || mine(id);
  /** what the order on screen asks of this recipe: { type: n }, its own half of a half-and-half one, or null when it is not on the order */
  const mine = (id) => (!ord ? null : ord.halves ? ord.halves.find((h) => h.recipe === id)?.need || null : ord.recipe === id ? ord.need : null);
  const level = () => ord?.level || openLevel(ctx.save());
  const star = (n) => [1, 2, 3].map((k) => `<img class="mstar" src="${UI(k <= n ? "ui-star" : "ui-star0")}" alt="">`).join("");
  const where = (id) => { const c = cornerOf(id); return c ? { th: `${c.stars} ดาว`, long: `เก็บดาวให้ครบ ${c.stars} ดวง แล้วเปิด${c.th}` } : { th: `ด่าน ${firstLevelOf(id)}`, long: `จะได้เจอในด่าน ${firstLevelOf(id)}` }; };

  function index() {
    const met = RECIPE_LIST.filter(can).length;
    $("#rb-count").innerHTML = `เจอแล้ว ${met} จาก ${RECIPE_LIST.length} สูตร`;
    $("#rb-grid").innerHTML = RECIPE_LIST.map((id) => { const R = RECIPES[id], k = can(id), b = k && bestOf(ctx.save(), id), w = where(id);
      return `<button type="button" class="rb-it${k ? "" : " off"}${id === cur ? " sel" : ""}" data-id="${id}" aria-label="${k ? `${esc(R.th)} · ${esc(R.en)}` : `สูตรที่ยังไม่เจอ · ${esc(w.long)}`}"><span class="rb-ph">${pizzaTag(id, 172, !k)}${k ? "" : `<img class="rb-lk" src="${UI("ui-lock")}" alt="">`}</span><b>${k ? esc(R.th) : "ยังไม่เจอ"}</b><span class="rb-sub">${k ? (b ? star(b.stars) : ctx.save().done?.[id] ? "เคยเสิร์ฟแล้ว" : "ยังไม่เคยเสิร์ฟ") : esc(w.th)}</span></button>`; }).join("");
    ctx.pics.paint($("#rb-grid"));
  }
  function ingredients(id) {
    const asked = mine(id), need = asked || countsFor(id, level());
    const out = TOP_ORDER.filter((t) => t in RECIPES[id].need);
    return `<h3>วัตถุดิบ<em>${asked ? (ord.halves ? "ครึ่งถาดของออเดอร์นี้" : "จำนวนของออเดอร์นี้") : `จำนวนในด่าน ${level()}`}</em></h3><div class="rb-ings">${out.map((t) => `<div class="rb-ing${need[t] ? "" : " none"}"><img src="${G.toppingIcons[t]}" alt=""><b>${need[t] ? "×" + need[t] : "ไม่ใส่"}</b><span>${TOPPINGS[t].th}</span></div>`).join("")}</div>${asked ? "" : `<p class="rb-hint">แต่ละด่านใช้ไม่เท่ากัน ดูเลขจริงที่การ์ดออเดอร์นะ</p>`}`;
  }
  function fans(id) {
    const sv = ctx.save(), known = (g) => (CUSTOMERS[g] ? sv.met?.[g] > 0 : sv.days?.[SPECIALS.find((s) => s.id === g)?.level] >= 1), all = fansOf(id), yes = all.filter(known), no = all.length - yes.length;
    if (!all.length) return `<p class="rb-none">ใคร ๆ ก็ชอบสูตรนี้</p>`;
    return `<div class="rb-fans">${yes.map((g) => `<span class="rb-fan"><img src="${CUSTOMERS[g] ? ctx.faceURL(g) : ctx.imgURL("album/" + g)}" alt=""><i>${esc((CUSTOMERS[g] || GUESTS[g]).th)}</i></span>`).join("")}${no ? `<span class="rb-fan off"><img src="assets/img/ui/ico-duck.webp" alt=""><i>อีก ${no} ตัวที่ยังไม่เจอ</i></span>` : ""}</div>`;
  }
  const ICON = { dough: () => `<img src="${UI("ing-0")}" alt="">`, sauce: () => `<img class="cutl" src="${UI("ing-1")}" alt="">`, cheese: () => `<img src="${UI("ing-2")}" alt="">`, top: () => `<img src="${UI("ing-3")}" alt="">`, oven: () => ctx.reqIcon({ type: "crisp" }), slice: () => `<img src="assets/img/ui/ico-slice.webp" alt="">` };
  function card() {
    const id = cur, R = RECIPES[id], el = $("#rb-card"); if (!R) return;
    if (!can(id)) {
      const w = where(id), n = firstLevelOf(id);
      el.innerHTML = `<div class="rb-far"><span class="rb-pic">${pizzaTag(id, 340, true)}<i>?</i></span><h2 id="rb-name">สูตรนี้ยังเป็นความลับ<span class="rb-en">A secret for now</span></h2><p><img src="${UI("ui-lock")}" alt="">${esc(w.long)}</p>${Number.isFinite(n) ? `<p class="rb-lv">“${esc(dayDef(n).th)}”</p>` : ""}</div>`;
    } else {
      const b = bestOf(ctx.save(), id), tips = tipsFor(mine(id) ? ord.reqs : []);
      el.innerHTML = `<div class="rb-top"><span class="rb-pic">${pizzaTag(id, 340)}</span><div class="rb-tt"><h2 id="rb-name">${esc(R.th)}<span class="rb-en">${esc(R.en)}</span></h2><p class="rb-best">${b ? `<span>${star(b.stars)}</span><span>ดีที่สุด: ด่าน ${b.n}${b.avg ? ` · ${b.avg} คะแนน` : ""}</span>` : ctx.save().done?.[id] ? "เคยเสิร์ฟแล้ว รอดาวดวงแรกอยู่!" : "ยังไม่เคยเสิร์ฟ ไปลองอบกัน!"}</p><p class="rb-note">${NOTE[id] || ""}</p></div></div>
        <section class="rb-s1">${ingredients(id)}</section>
        <section class="rb-s2"><h3>ทำให้เพอร์เฟกต์</h3><ul class="rb-tips">${tips.map(([k, n, t, ask]) => `<li class="${ask ? "ask" : ""}"><span class="rb-ic">${ICON[k]()}</span><b>${n}</b><span class="rb-tx">${t}</span></li>`).join("")}</ul></section>
        <section class="rb-s3"><h3>ใครชอบสูตรนี้</h3>${fans(id)}</section>`;
    }
    ctx.pics.paint(el); $("#rb-page2").scrollTop = 0;
    document.querySelectorAll("#rb-grid .rb-it").forEach((x) => x.classList.toggle("sel", x.dataset.id === id));
  }
  function setView(v) { view = v; root().dataset.view = v; $("#rb-arrows").classList.toggle("hide", v !== "card" && !wide()); cue(); }
  /** a page that goes on below its edge fades out there. (The game's own .more-below sticks inside the scroller, and Safari leaves it hanging over the middle of these pages.) */
  function cue() { for (const k of [1, 2]) { const e = $("#rb-page" + k); $("#rb-fade" + k).classList.toggle("on", !!e.offsetParent && e.scrollHeight - e.scrollTop - e.clientHeight > 14); } }
  function pick(id, quiet) { cur = id; card(); setView("card"); if (!quiet) { ctx.audio.tap(); ctx.buzz(6); ctx.animIn($("#rb-card"), "turn"); } }
  function turn(d) { const i = RECIPE_LIST.indexOf(cur); pick(RECIPE_LIST[(i + d + RECIPE_LIST.length) % RECIPE_LIST.length], true); ctx.audio.whoosh(); ctx.animIn($("#rb-card"), "turn"); if (wide()) $("#rb-grid .rb-it.sel")?.scrollIntoView({ block: "center" }); }

  /** open over the current page. An order opens on its own recipe, the other pages on the list */
  function open(el) {
    if (on || G.trans) return; on = true; from = el || null; ord = ctx.order(); was = !!G.paused; G.paused = true;
    const n = ord?.level || openLevel(ctx.save()), start = ord?.recipe || RECIPE_LIST.filter(can).sort((a, b) => Math.abs(firstLevelOf(a) - n) - Math.abs(firstLevelOf(b) - n))[0] || RECIPE_LIST[0];
    cur = start; layout(); index(); card(); setView(ord?.recipe ? "card" : "index"); ctx.show("#recipes"); cue(); ctx.animIn($("#rb-book")); $("#rb-page1").scrollTop = 0; $("#rb-x").focus({ preventScroll: true });
    if (wide() || view === "index") $("#rb-grid .rb-it.sel")?.scrollIntoView({ block: "center" });
    ctx.track("recipes_open", { from: G.scene });
  }
  function close() { if (!on) return; on = false; ord = null; ctx.show("#recipes", false); G.paused = was; if (from?.isConnected) from.focus({ preventScroll: true }); from = null; }
  /** one step back: from a recipe to the list on a phone, else out of the book. A book opened on the order's recipe closes at once. */
  function back() { if (!wide() && view === "card" && !ord?.recipe) { setView("index"); $(`#rb-grid .rb-it[data-id="${cur}"]`)?.focus({ preventScroll: true }); $("#rb-grid .rb-it.sel")?.scrollIntoView({ block: "center" }); } else close(); }
  function layout() { const st = $("#rb-stage"), S = $("#stage"); st.style.height = S.style.height; st.style.transform = S.style.transform; if (on) setView(view); }

  function keydown(e) {
    if (!on) return; const k = e.key, f = [...root().querySelectorAll("button")].filter((b) => b.offsetParent && !b.classList.contains("hide")), a = document.activeElement, stop = () => { e.preventDefault(); e.stopPropagation(); };
    if (k === "Escape" || k === "Backspace") { stop(); back(); return; }
    if (k === "Tab") { const i = f.indexOf(a); stop(); f[e.shiftKey ? (i <= 0 ? f.length - 1 : i - 1) : (i + 1) % f.length]?.focus(); return; }
    if (!/^Arrow/.test(k)) { e.stopPropagation(); return; } stop();
    const it = [...document.querySelectorAll("#rb-grid .rb-it")], i = it.indexOf(a), d = k === "ArrowLeft" ? -1 : k === "ArrowRight" ? 1 : 0;
    if (view === "card" && i < 0) { if (d) turn(d); else $("#rb-page2").scrollBy(0, k === "ArrowDown" ? 80 : -80); return; }
    const cols = Math.max(1, it.filter((x) => x.offsetTop === it[0].offsetTop).length), j = i < 0 ? it.findIndex((x) => x.dataset.id === cur) : Math.max(0, Math.min(it.length - 1, i + (d || (k === "ArrowDown" ? cols : -cols)))); it[j]?.focus();
  }
  function wire() {
    const tap = (id, fn) => $(id).addEventListener("click", (e) => { e.stopPropagation(); ctx.audio.tap(); ctx.buzz(5); fn(e.currentTarget); });
    tap("#rb-x", back); tap("#rb-home", () => { close(); ctx.home(); }); tap("#rb-prev", () => turn(-1)); tap("#rb-next", () => turn(1)); tap("#btn-recipes", open); tap("#btn-recipes-t", open); tap("#rb-list", () => { setView("index"); $("#rb-grid .rb-it.sel")?.scrollIntoView({ block: "center" }); });
    $("#rb-grid").addEventListener("click", (e) => { const b = e.target.closest(".rb-it"); if (b) { e.stopPropagation(); pick(b.dataset.id); } });
    for (const k of [1, 2]) { $("#rb-page" + k).addEventListener("scroll", cue, { passive: true }); new ResizeObserver(cue).observe($("#rb-page" + k)); new ResizeObserver(cue).observe($("#rb-page" + k).firstElementChild); }
    $("#rb-book").addEventListener("animationend", cue); // a page that is turning measures taller than it is
    document.addEventListener("keydown", keydown, true);
  }
  return { open, close, back, pick, layout, wire, isOpen: () => on, state: () => ({ open: on, view, cur, level: level(), met: RECIPE_LIST.filter(can) }) };
}
