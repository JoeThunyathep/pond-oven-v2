import { unglue } from "./textfix.js?v=20261214r34";
import { PondAI } from "./pond-ai.js?v=20261214r34";
import { createBrain, criticMarkup } from "./pond-ai-ui.js?v=20261214r34";
import { generateSecretOrder, SECRET_CHIPS, TOPPING_TH } from "./secret-menu.js?v=20261214r34";
import { GAME_TITLE, TAGLINE_TH, TAGLINE_EN, VERSION, STORAGE_KEY, PAL, CHEF, STEPS, INSTR, WEIGHTS, BAKE, BG } from "./config.js?v=20261214r34";
import { REWARDS, TOPPINGS, TOP_ORDER, BASE_TOPS, TOP_PITCH, RECIPES, recipeName, CUSTOMERS, REQ_PENALTY, reqText, dayDef, dayOrders, DAY_COUNT, SHOP, SHOP_RENAME, difficulty, CORNERS, buildOrder, helloLine, LOOKS, LOOK_TABS, LOOK_DEFAULT, SKINS, CHEF_ON_PLATE, CHEF_SPR, SPECIALS, GUESTS, custDef } from "./content.js?v=20261214r34";
import { ZONES, ZONE_RECT } from "./levels/book01.js?v=20261214r34";
import { LEVELS, PAGES, BOOK1_END, bookOfLevel, bookOfPage, pagesOf, pageInBook, lastPage, starsOf } from "./books.js?v=20261214r34";
import { halfIcon, halvesOk, spotOn } from "./halves.js?v=20261214r34";
import { createHalf } from "./halves-ui.js?v=20261214r34";
import { createPondPage } from "./pond-page.js?v=20261214r34";
import { PERKS, LOOK_PERKS, DECOR_TOTAL_CAP, bonusTotal, decorTotal, lookLine, getPerkFrom, tierOf, perkLine, STAT_ICON } from "./perks.js?v=20261214r34";
import { questState, questEvent, questText, progressOf, allDone, REWARD, dateStr } from "./quests.js?v=20261214r34";
import { fx, fxInit, fxUpdate, fxDraw, fxCount, fxReduced, fxQuality, fxClear, FX_MAX } from "./fx.js?v=20261214r34";
import { prepareTiers, composite } from "./cookbook.js?v=20261214r34";
import { getStorePrice, restorePurchases, parentalGate, TIPS } from "./store.js?v=20261214r34";
import { clamp, lerp, TAU, easeOutBack, easeInOutCubic, rng, spring, makeCanvas, rgba } from "./util.js?v=20261214r34";
import { drawRig, rigReady, rigFor, makeActor, stepActor, poseOf, play, talk, lookAt, chew } from "./rig.js?v=20261214r34";
import { drawTiltedPizza } from "./pizza3d.js?v=20261214r34";
import { newBite, stepBite, drawBite, lifted, verdictAt } from "./bite.js?v=20261214r34";
import { renderPizza, drawFire, drawGlow, drawPeel, drawPlate, drawHeart, drawGlint, drawRays, drawDuckSprite, hatRise, drawToppingSprite, coverRect, ell, circ, rr } from "./art.js?v=20261214r34";
import { createDecorate, drawPieces, drawCorner } from "./decorate.js?v=20261214r34";
import { createKeys } from "./keys.js?v=20261214r34";
import { createFriends, heartsFor } from "./friends.js?v=20261214r34";
import { createRecipes, createPizzaPics } from "./recipebook.js?v=20261214r34";
import { createGuess, pickGuess } from "./guess.js?v=20261214r34";
import { POSES, IMG, BOWL, preload, imgURL, loadLazy, ensureTops, hasTops } from "./assets.js?v=20261214r34";
import { HEROES, heroDef, heroKeys } from "./heroes.js?v=20261214r34";
import { createKeyboard } from "./keyboard.js?v=20261214r34";
import { createWelcome, createHeroPicker } from "./welcome.js?v=20261214r34";
import { Audio } from "./audio.js?v=20261214r34";
import { initAccount, openAccount, offerAccount, account, startPlay, finishPlay, dropPlay } from "./account.js?v=20261214r34";
import { initConsent } from "./consent.js?v=20261214r34";
import { renderOnline } from "./rankings-online.js?v=20261214r34";
import { cloudTouch, cloudReady } from "./cloud-save.js?v=20261214r34";
import { track, events as playLog, exportJSON as playLogJSON, clearEvents as clearPlayLog } from "./analytics.js?v=20261214r34";

const $ = (s) => document.querySelector(s);
const cv = $("#cv");
const ctx = cv.getContext("2d");
const stageEl = $("#stage");
const audio = new Audio();

// ── save ───────────────────────────────────────────────────
// v5 adds: days {n: bestStars}, best {n: bestTotal}, owned {itemId}, hat / plate (equipped), decorOff {itemId}
const DEFAULT_SAVE = { coins: 0, xp: 0, done: {}, served: 0, met: {}, vol: 0.45, muted: false, music: true, haptics: true,
  days: {}, best: {}, owned: {}, hat: "hat-classic", plate: "plate-classic", decorOff: {},
  // v5b: first-play tutorial {seen, off}, corner = active festival id
  tut: { seen: {}, off: false }, corner: null, chefHi: false,
  // v5c: days = Book 1 level index → best stars; decorEq = equipped decor (perk slot); quests = daily decree state;
  // bonusStars = quest stars (star corners only); paid = coins already paid per order key (retry-safe);
  // unlockSeen = the L20 unlock card was shown once; reduceMotion; ver
  decorEq: "decor-none", quests: null, bonusStars: 0, paid: {}, unlockSeen: false, reduceMotion: false, ver: "5c",
  // loop r3: crispTip = the one-time extra-crispy tip card was shown
  crispTip: false,
  // v5c creator: the chef's look (cosmetic only — never read by perks or scoring). skin 0..5, slot ids from LOOKS
  look: structuredClone(LOOK_DEFAULT),
  // v6: names {chef, shop, asked}; asked = the gentle first-play name card was shown once
  names: { chef: "เชฟปิ๊ง", shop: "ร้านพิซซ่าริมบึง", asked: false },
  // r24: hero = the player's main character (heroes.js); welcomed = the welcome page is done (every save from before it counts as done)
  hero: "girl", welcomed: false };
let save = structuredClone(DEFAULT_SAVE);
// v6 names: chef 1–12, shop 1–16 visible characters; Thai (with combining marks), English letters, digits, single spaces only.
const NAME_DEF = { chef: "เชฟปิ๊ง", shop: "ร้านพิซซ่าริมบึง" };
const NAME_MAX = { chef: 12, shop: 16 };
const THAI_MARKS = /[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/; // vowels above/below + tone marks: they do not count as a character
const NAME_OK = /^[\u0E01-\u0E30\u0E32\u0E33\u0E40-\u0E46\u0E31\u0E34-\u0E3A\u0E47-\u0E4EA-Za-z0-9 ]+$/;
const BAD_WORDS = ["fuck", "shit", "bitch", "cunt", "dick", "pussy", "slut", "whore", "nigg", "fag", "porn", "sex", "rape", "nazi", "asshole", "bastard", "cock", "ควย", "หี", "เหี้ย", "สัส", "สัด", "แม่ง", "มึง", "กู", "ไอ้", "อีดอก", "ตอแหล", "เย็ด", "แตด", "ชาติหมา", "ระยำ", "ห่า", "จัญไร", "เสือก", "ส้นตีน", "ปัญญาอ่อน", "โง่", "ควาย"];
function nameLen(s) { let n = 0; for (const ch of s) if (!THAI_MARKS.test(ch)) n++; return n; }
/** → { ok, name, err } ; err is a gentle Thai hint */
function checkName(kind, raw) {
  const s = String(raw == null ? "" : raw).normalize("NFC").replace(/\s+/g, " ").trim();
  if (!s) return { ok: false, err: "ใส่ชื่ออย่างน้อย 1 ตัวนะ" };
  if (!NAME_OK.test(s)) return { ok: false, err: "ใช้ได้เฉพาะตัวอักษรไทย อังกฤษ ตัวเลข และเว้นวรรคนะ" };
  if (nameLen(s) > NAME_MAX[kind]) return { ok: false, err: `ชื่อยาวไปหน่อย ใส่ได้ไม่เกิน ${NAME_MAX[kind]} ตัวนะ` };
  const flat = s.toLowerCase().replace(/[ 0-9]/g, "");
  if (BAD_WORDS.some((w) => flat.includes(w))) return { ok: false, err: "ลองใช้ชื่อที่น่ารักกว่านี้นะ" };
  return { ok: true, name: s };
}
function sanitizeNames(n) {
  const o = n && typeof n === "object" ? n : {};
  const pick = (k) => { const r = typeof o[k] === "string" ? checkName(k, o[k]) : null; return r && r.ok ? r.name : NAME_DEF[k]; };
  return { chef: pick("chef"), shop: pick("shop"), asked: !!o.asked };
}
// v5/v5b → v5c silent migration: one mode (drop mode), 12 days → 20 levels (progress kept proportionally),
// renamed shop items become tier-1 perk items, the old single daily goal is dropped (decrees replace it).
const rewardProg = (id, sv = save) => { const R = REWARDS[id]; if (!R) return null; const d = sv.days || {}; let have = 0;
  if (R.t === "clear") have = d[R.n] >= 1 ? 1 : 0; else if (R.t === "all") { for (let k = 1; k <= R.n; k++) if (d[k] >= 1) have++; /* levels 1 to n: a later book takes nothing back */ } else for (let k = 1; k <= DAY_COUNT; k++) if (d[k] === 3) have++;
  const need = R.t === "clear" ? 1 : R.n; return { met: have >= need, have, need, ...R }; };
function migrate(o) {
  const out = { ...structuredClone(DEFAULT_SAVE), ...o };
  if (!o.tut) out.tut = { seen: {}, off: (o.served || 0) > 0 };
  if (o.ver !== "5c") {
    delete out.mode; delete out.daily;
    const old = o.days || {}; let k = 0; while (old[k + 1] >= 1) k++;
    const nd = {}, cleared = Math.min(20, Math.floor((k * 20) / 12));
    for (let j = 1; j <= cleared; j++) nd[j] = Math.max(1, old[Math.min(12, Math.ceil((j * 12) / 20))] || 1);
    out.days = nd; out.best = {};
    const own = {};
    for (const id in o.owned || {}) { const nid = SHOP_RENAME[id] || id; if (SHOP.find((i) => i.id === nid)) own[nid] = PERKS[nid] ? 1 : true; }
    out.owned = own;
    out.hat = SHOP_RENAME[o.hat] || o.hat || "hat-classic"; out.plate = SHOP_RENAME[o.plate] || o.plate || "plate-classic";
    if (!SHOP.find((i) => i.id === out.hat) || !(own[out.hat] || out.hat === "hat-classic")) out.hat = "hat-classic";
    if (!SHOP.find((i) => i.id === out.plate) || !(own[out.plate] || out.plate === "plate-classic")) out.plate = "plate-classic";
    if (own["decor-lantern"]) out.decorEq = "decor-lantern";
    out.ver = "5c";
  }
  // v5c creator: additive — fill missing look fields; an unknown or unowned item falls back to that slot's free default
  const lk = { ...LOOK_DEFAULT, ...(o.look && typeof o.look === "object" ? o.look : {}) };
  lk.skin = Number.isInteger(lk.skin) && lk.skin >= 0 && lk.skin < SKINS.length ? lk.skin : LOOK_DEFAULT.skin;
  LOOK_TABS.forEach((t) => { const it = LOOKS.find((i) => i.id === lk[t.k] && i.kind === t.kind); if (!it || !((it.price === 0 && !REWARDS[it.id]) || out.owned[it.id] || rewardProg(it.id, out)?.met)) lk[t.k] = LOOK_DEFAULT[t.k]; });
  { const cc = lk.col && typeof lk.col === "object" ? lk.col : {}; lk.col = {}; LOOK_TABS.forEach((t) => { const v = Math.floor(+cc[t.k]); lk.col[t.k] = v >= 1 && v <= 3 ? v : 0; }); }
  lk.fav = !!lk.fav;
  out.look = lk;
  // v6: the layered chef replaced the v5c look pieces. Anything bought from the old sheet is refunded once, in coins.
  const OLD_PRICE = { "c-hat-baker": 100, "c-hat-polka": 160, "c-hat-sage": 100, "c-hat-crown": 150, "c-apron-mint": 120, "c-apron-rose": 120, "c-shirt-stripe": 100, "c-shorts-brown": 100, "c-pants-black": 120, "c-skirt-cream": 120, "c-pants-hound": 100, "c-pants-check": 100, "c-sneakers": 100, "c-boots": 150, "c-acc-tomato": 80 };
  for (const id of Object.keys(out.owned || {})) if (id.startsWith("c-") && !LOOKS.find((i) => i.id === id)) { out.coins = (out.coins | 0) + (OLD_PRICE[id] || 0); delete out.owned[id]; }
  // v6: chef + shop names (player-chosen, validated on input; an old or tampered save falls back to the defaults)
  out.names = sanitizeNames(o.names);
  out.hero = heroDef(o.hero).id; out.welcomed = o.welcomed !== false;
  return out;
}
try {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) save = migrate(JSON.parse(raw));
  if (save.hat && !PERKS[save.hat]) save.hat = "hat-classic"; // r8: the skills slot only holds skills (looks live in Dress-up)
} catch (e) { /* private mode */ }
function keepSave() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } }
function persist() { keepSave(); cloudTouch(); }
/** cloud save: the account's progress replaces this device's (js/cloud-save.js already merged the two). null = a fresh shop. Only on the title or welcome page. */
function adoptSave(o, daily) {
  const { vol, muted, music, haptics, reduceMotion } = save; let next;
  try { next = o ? migrate(structuredClone(o)) : { ...structuredClone(DEFAULT_SAVE), vol, muted, music, haptics, reduceMotion }; } catch (e) { return false; } // a save the game can't read changes nothing here
  try { localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: Date.now(), save, daily: dailyStore() })); } catch (e) { /* storage full: the account still has both sides */ }
  save = next; if (save.hat && !PERKS[save.hat]) save.hat = "hat-classic";
  keepSave(); try { localStorage.setItem(DAILY_KEY, JSON.stringify({ ...dailyStore(), stamps: {}, awards: {}, best: {}, ...daily })); } catch (e) { /* ignore */ }
  if (G.scene === "welcome" && o) { save.welcomed = true; keepSave(); } // whoever has an account's shop is past the welcome page
  const open = () => { applyNames(); setCoins(); if (G.scene === "title") enterScene("title"); else if (G.scene === "welcome") goto("title"); if (o) toast("ร้านของคุณกลับมาแล้ว!", "Your shop is back"); };
  loadHero(save.hero).then(open, open); // the chef's pictures first, as at the start
  return true;
}
const BACKUP_KEY = "dkp.save.backup"; // this device's save as it was before the last takeover, for repairs by hand
const cloudHooks = () => (boothMode ? null : { fresh: DEFAULT_SAVE, get: () => ({ save, daily: dailyStore() }), adopt: adoptSave, can: () => ["title", "welcome"].includes(G.scene) && !G.trans && !document.querySelector(".modal:not(.hide):not(#account)"), mark: (rev) => { if (rev == null) delete save.sync; else save.sync = rev; keepSave(); } });
const unlockedDay = () => { let n = 1; while (save.days[n] >= 1) n++; return n; }; // next day opens with ≥1 star
const shopItem = (id) => SHOP.find((i) => i.id === id);
const owns = (id) => !!save.owned[id] || shopItem(id)?.price === 0;
const lookItem = (id) => LOOKS.find((i) => i.id === id);
const ownsLook = (id) => { const it = lookItem(id); return !!it && ((it.price === 0 && !REWARDS[id]) || !!save.owned[id] || !!rewardProg(id)?.met); }; // free items always owned; reward outfits open by play // free items always owned
const getPerk = (stat) => getPerkFrom(save, stat);
const LV = (n) => LEVELS[Math.min(n, DAY_COUNT) - 1];
const levelStars = () => Object.entries(save.days).reduce((a, [k, v]) => a + (+k <= DAY_COUNT ? v || 0 : 0), 0);
const reduced = () => save.reduceMotion || matchMedia("(prefers-reduced-motion: reduce)").matches;
const hatImg = () => { const it = shopItem(save.hat); return it && it.img ? IMG[it.img] : null; };
const plateKey = () => shopItem(save.plate)?.img || "plate";
const totalStars = () => levelStars() + (save.bonusStars || 0); // star corners count quest bonus stars too
const cornerOpen = (c) => totalStars() >= c.stars;
const activeCorner = () => { const c = CORNERS.find((k) => k.id === save.corner); return c && cornerOpen(c) ? c : null; };
// difficulty knobs of the level being played (one mode; perks applied once when the level starts)
const DF = () => (G.day && G.day.diff) || difficulty(dayDef(1));
function withPerks(D) {
  const out = { ...D, bake: D.bake.slice() };
  out.tol = D.tol * (1 + getPerk("doughTol"));
  const w = getPerk("bakeWindow"), c = (D.bake[0] + D.bake[1]) / 2, h = Math.max((D.bake[1] - D.bake[0]) / 2 * (1 + w), (D.rate || BAKE.rate) * 0.70 / 2);
  out.bake = [+(c - h).toFixed(3), +(c + h).toFixed(3)];
  return out;
}
// ── v5c daily decrees (js/quests.js): what the player has unlocked decides which quests are doable ──
let todayOverride = null;
const todayStr = () => todayOverride || dateStr();
function questCtx() {
  const un = unlockedDay(), tops = new Set(), ducks = new Set(), reqs = new Set(), recipes = [];
  for (let n = 1; n <= Math.min(un, DAY_COUNT); n++) { const d = dayDef(n); d.tops.forEach((t) => tops.add(t)); d.cust.forEach((c) => ducks.add(c)); d.reqs.forEach((r) => reqs.add(r)); }
  LEVELS.forEach((L) => { if (L.unlocks && save.days[L.index] >= 1) recipes.push(L.unlocks); });
  return { unlocked: un, tops, ducks, reqs, recipes, festival: CORNERS.some((c) => totalStars() >= c.stars) };
}
function quests() { const Q = questState(save, questCtx(), todayStr()); return Q; }

// ── haptics (feature-detected; iOS Safari has none → visuals+audio always paired) ──
const canVibrate = typeof navigator.vibrate === "function";
function buzz(p) {
  if (!canVibrate || !save.haptics) return;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
  try { navigator.vibrate(p); } catch (e) { /* ignore */ }
}

// ── global state ───────────────────────────────────────────
const G = {
  scene: "boot", t: 0, W: 390, H: 760, s: 1, ox: 0, oy: 0, dpr: 1, vw: 0, vh: 0,
  shake: 0, trans: null, step: -1, cust: null, chef: null, pizza: null, score: null,
  ptr: null, bgs: {}, L: {}, sceneT: 0, toppingIcons: {},
};
const parts = [];
const aiDirector = new PondAI.Director();
let aiForced = false, aiDue = false, aiSessionOrders = 0, aiFirstDay, brain;
function aiPizza() {
  const P = G.pizza; if (!P) return null;
  return { dough:P.dough, topR:P.topR, sauceCov:coverage(P.sauceGrid,covRad()), cheeseCov:coverage(P.cheeseGrid,covRad()), cheese2:P.cheese2||0, spill:P.spill, cheeseAmt:P.cheeseAmt,
    sauce:'sauce', cheese:'cheese', toppings:P.toppings.map(t=>({type:t.type,x:t.x,y:t.y})), bake:P.bake, cuts:P.cuts.map(k=>({...k})) };
}
function aiState(withPizza=true) { return {scene:G.scene, forced:aiForced, pizza:withPizza?aiPizza():null, craving:G.order?.craving||null, critic:G.aiCritic||null, faceBottom:G.mini ? G.oy+(miniCard().y+miniCard().s+12)*G.s : 0, profile:{...aiDirector.profile}, adaptation:G.aiAdaptation||aiDirector.adaptation()}; }
function forceCraving(on=true) {
  aiForced=!!on;
  if (aiForced && G.scene==='order' && !G.memory && !G.order.craving) { makeCraving(G.order); fillBubble(G.cust.def,G.order); layoutCustomer(); orderChips(); }
  brain?.update(); return aiForced;
}
/** the bowls a mood order can choose from: all of book 1, and in book 2 what the boat has brought so far, the new ones first */
const pantry = () => (G.day?.def.book > 1 ? [...G.day.def.tops.filter((t) => TOPPINGS[t].book), ...BASE_TOPS].filter(hasTop) : BASE_TOPS), hasTop = (t) => hasTops([t]);
function makeCraving(order) {
  if ((order.guess || order.halves) && !aiForced) return; // a guess order stays one (js/guess.js): never both; half and half is there to be made. The test switch wins
  guess.drop();
  if(!order.classic) order.classic={need:order.need,reqs:order.reqs,trays:order.trays};
  order.craving=PondAI.generateCravingOrder({seed:G.day.n*137+G.day.i*37+aiDirector.profile.ordersSeen*11,available:pantry(),profile:aiDirector.profile,adaptation:G.aiAdaptation});
  order.need={};order.reqs=[];order.pantryPage=0;order.trays=pantry().slice(0,5);
  layoutTrays();
  $('#o-name').innerHTML=`<span class="o-who">${G.cust.def.th}</span><span class="o-rc">${order.craving.tag}</span>`;
}


// ── layout ─────────────────────────────────────────────────
function insets() {
  const cs = getComputedStyle($("#safe-probe"));
  return { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
}
// polish-1202: small grey sub-lines never render under 12 px. The stage scales by s (360-wide phones: s≈0.92), so on a
// scaled-down stage every 11.5–12.9 px CSS size is lifted to 12/s (≤ 13 px) — 390+ screens keep the designed sizes.
const WIDE_MIN = 1060;
let minTextS = 1;
function minText(s) {
  const want = s < 0.995 ? Math.min(13, 12 / s) : 0; if (want === minTextS) return; minTextS = want;
  for (const sh of document.styleSheets) { let rules; try { rules = sh.cssRules; } catch { continue; }
    for (const r of rules) { const st = r.style; if (!st || !st.fontSize) continue;
      if (st.__fs == null) { const m = /^(\d+(?:\.\d+)?)px$/.exec(st.fontSize); st.__fs = m && +m[1] >= 11.5 && +m[1] < 12.95 ? st.fontSize : ""; }
      if (!st.__fs) continue;
      st.setProperty("font-size", want ? Math.max(parseFloat(st.__fs), want).toFixed(2) + "px" : st.__fs, st.getPropertyPriority("font-size")); } }
}
function resize() {
  const vw = window.innerWidth, vh = window.innerHeight; if (keys.hold(vw, vh)) return;
  const ins = insets();
  const aw = vw - ins.l - ins.r, ah = vh - ins.t - ins.b;
  let s = aw / 390, H = ah / s;
  // polish-1202: tablets / wide screens get the phone's proportions (≥ 780 logical px tall) instead of a squashed 640 column, so every
  // screen (book, shop list, creator grid) keeps its phone layout at one consistent scale; small landscape-ish phones keep the 640 floor
  const minH = aw >= 600 ? 780 : 640;
  // round 2: landscape windows (≥ 1.15:1) drive the UI scale from the window HEIGHT (stage ≈ 700 design px tall, never below ~0.9×) and never wider than the window;
  // phones / portrait tablets keep the live rules exactly. The painted scene stays full-bleed (cover) as before.
  // r20: every wide layout is drawn for at least WIDE_MIN design px across. Squarer windows (1.15 … 1.6:1) used to get only 740-1000 and the cards
  // ran into each other, so there the scale follows the width and the extra height goes to the scene.
  G.wide = aw >= 760 && aw / ah >= 1.15;
  if (G.wide) { s = Math.min(ah / 640, aw / WIDE_MIN); H = ah / s; } // round 3: ~1.22× live's scale at 1920×1080 (stage 640 design px tall)
  else if (H < minH) { H = minH; s = ah / minH; }
  G.vw = vw; G.vh = vh; G.s = s; G.H = H;
  G.ox = ins.l + (aw - 390 * s) / 2; G.oy = ins.t + (ah - H * s) / 2;
  G.dpr = Math.min(window.devicePixelRatio || 1, 3);
  cv.width = Math.round(vw * G.dpr); cv.height = Math.round(vh * G.dpr);
  stageEl.style.height = H + "px";
  stageEl.style.transform = `translate(${G.ox}px, ${G.oy}px) scale(${s})`;
  // v5 safe area (stage px): buttons sit ≥ max(inset-bottom + 16px, 32px) above the screen bottom,
  // the HUD ≥ 10px below the safe-area top. The stage already starts below the top inset / ends above the bottom one.
  const sb = Math.max(14, (Math.max(ins.b + 16, 32) - ins.b - Math.max(0, G.vh - G.oy - H * s - ins.b)) / s); // loop r3: ≥ inset+16 on notched phones (unchanged 32px when inset is 0)
  const st = Math.max(8, (10 - Math.max(0, G.oy - ins.t)) / s);
  G.sb = sb; G.st = st;
  document.documentElement.style.setProperty("--sb", sb.toFixed(1) + "px");
  document.documentElement.style.setProperty("--st", st.toFixed(1) + "px");
  document.documentElement.style.setProperty("--s", s.toFixed(4));
  minText(s);
  const L = G.L;
  L.W = 390; L.H = H;
  // play area between the instruction card (top) and the bowls / bottom bar
  const topY = st + 162, botY = sb + 168;
  L.px = 188; L.py = Math.round((topY + H - botY) / 2);
  L.R = Math.max(96, Math.min(136, Math.floor((H - botY - topY) / 2 - 4))); // polish-1202: a bigger, more appetising pizza
  L.trayY = H - sb - 112;
  if (G.wide) { // round 3: widescreen work area — HUD along the top, big pizza centred, bowls in a row on the table, progress / Done flank the bowls
    const ex = extents(), top = st + 92;
    L.px = 195; L.trayY = Math.round(H - sb - 62);
    const bh = 84 * 1.07, limit = L.trayY - bh / 2 - 8;
    L.R = Math.floor(Math.min(0.255 * H, (limit - top - 6) / 2.32));
    L.py = Math.round((top + limit) / 2);
    G.wx0 = Math.max(ex.x0 + 16, 195 - 570); G.wx1 = Math.min(ex.x1 - 16, 195 + 570); // ultrawide: keep the work area to ≈ 1140 design px
    const rs = document.documentElement.style;
    rs.setProperty("--wx0", G.wx0.toFixed(1) + "px"); rs.setProperty("--wx1", (390 - G.wx1).toFixed(1) + "px");
    // r20: three columns along the top: order card | steps + instruction (centred on the pizza) | purse, home, gear
    const half = Math.min(210, 195 - (G.wx0 + 250 + 10), G.wx1 - 214 - 10 - 195), ix0 = 195 - half, ix1 = 195 + half;
    rs.setProperty("--ordw", Math.round(Math.min(330, ix0 - 10 - G.wx0)) + "px");
    rs.setProperty("--dcl", Math.round(Math.min(65, G.wx1 - 664)) + "px"); rs.setProperty("--ix0", ix0.toFixed(1) + "px"); rs.setProperty("--ix1", (390 - ix1).toFixed(1) + "px");
  }
  syncWide();
  layoutTrays();
  document.documentElement.style.setProperty("--toast", Math.round(L.py - 36) + "px");
  // background art placement (cover-fit to the whole viewport) + anchors derived from the images
  const e = extents(), so0 = BG.shop.oven;
  L.bgShop = coverRect(BG.W, BG.H, e, BG.shop.focusX, { imgY: BG.shop.counterY, y: Math.max(455, Math.round(H * 0.583)) });
  if (IMG["bg-shop-wide"]) { const im = IMG["bg-shop-wide"]; L.bgRoom = coverRect(im.width, im.height, e, im.width / 2); }
  // r10 (Nadda: "ห้องยักษ์"): phone portrait title gets its own human-scale painted room (counter at the chef's waist, window left, oven right)
  L.tt = G.wide ? null : titleFit();
  L.bgPort = IMG["bg-shop-portrait"] ? (() => { const im = IMG["bg-shop-portrait"], r = coverRect(im.width, im.height, e, im.width / 2); let k = r.w / im.width;
    if (L.tt) { const fy = ovInv(L.tt.feet - 4), k2 = Math.max(k, (e.y1 - fy) / (im.height - 1000)); if (r.y + 1000 * k > fy || k2 > k) { k = k2; Object.assign(r, { w: im.width * k, h: im.height * k, x: 195 - im.width * k / 2, y: Math.min(e.y0, Math.max(fy - 1000 * k, e.y1 - im.height * k)) }); } } // r24: short windows: the floor always starts behind the shoes
    return { ...r, k, toX: (ix) => r.x + ix * k, toY: (iy) => r.y + iy * k }; })() : null;
  L.bgTable = coverRect(BG.W, BG.H, e, BG.table.focusX);
  L.bgOven = coverRect(BG.W, BG.H, e, BG.oven.focusX);
  // shop diorama (shop scene): the whole painted shop, image rows 120–1060, fitted into the top part of the screen
  { const top = st + 34, k = Math.max(390 / BG.W, (H * 0.43) / 940); L.bgDio = { k, x: 195 - 470 * k, y: top - 120 * k, toX: (ix) => 195 + (ix - 470) * k, toY: (iy) => top + (iy - 120) * k, w: BG.W * k, h: BG.H * k }; }
  L.counterY = Math.round(L.bgShop.toY(BG.shop.counterY));
  // r8: phone title framing — the painted room is lifted so the stone floor band rises behind «เริ่มเลย!»;
  // the counter's base (image row 1003) sits ~40px above the characters' feet, so Chef Ping + Uncle Na stand ON the floor in front of it
  { const coverK = Math.max((e.x1 - e.x0) / BG.W, (e.y1 - e.y0) / BG.H), feet = Math.min(H - sb - 214, H * 0.745), base = feet - Math.max(30, Math.min(44, H * 0.05));
    const k = Math.max(coverK, (e.y1 - base) / (BG.H - 1003)), oy = Math.min(e.y0, base - 1003 * k), ox = Math.min(e.x0, Math.max(e.x1 - BG.W * k, 195 - BG.shop.focusX * k));
    L.bgTitle = { x: ox, y: oy, k, w: BG.W * k, h: BG.H * k, toX: (ix) => ox + ix * k, toY: (iy) => oy + iy * k };
    L.ovenT = { x: L.bgTitle.toX(so0.x), y: L.bgTitle.toY(so0.y), r: so0.r * k }; }
  { const fy = ovInv(G.H - sb - 86), coverK = Math.max((e.x1 - e.x0) / BG.W, (e.y1 - e.y0) / BG.H); // r14: phone order/serve room — feet row FLOOR_PHONE lands on the feet line
    const k = Math.max(coverK, (e.y1 - fy) / (BG.H - FLOOR_PHONE)), oy = Math.min(e.y0, fy - FLOOR_PHONE * k), ox = Math.min(e.x0, Math.max(e.x1 - BG.W * k, 195 - BG.shop.focusX * k));
    L.bgOrd = { x: ox, y: oy, k, w: BG.W * k, h: BG.H * k, toX: (ix) => ox + ix * k, toY: (iy) => oy + iy * k }; }
  const so = BG.shop.oven;
  L.oven = { x: L.bgShop.toX(so.x), y: L.bgShop.toY(so.y), r: so.r * L.bgShop.k };
  // oven close-up scene: mouth geometry from the painted oven
  const bo = L.bgOven, O = BG.oven;
  L.ovenC = { x: bo.toX(O.x), archY: bo.toY(O.archY), r: O.r * bo.k, fireY: bo.toY(O.fireY) };
  L.ovenC.mw = L.ovenC.r * 2; L.ovenC.mh = bo.toY(O.floorY) - (L.ovenC.archY - L.ovenC.r);
  L.ovenBase = bo.toY(O.floorY);
  L.mouthY = Math.min(lerp(L.ovenC.fireY, L.ovenBase, 0.5), L.ovenBase - L.R * (G.wide ? 0.952 : 0.56) * 0.55 * 1.1 - 8); // r20: the whole crust rests inside, never cut by the ledge
  L.gaugeY = Math.round(bo.toY(O.ledgeY)); if (G.wide) L.gaugeY = Math.min(L.gaugeY, Math.round(H - sb - 112)); // round 3: never behind the Take-out button on very wide windows
  L.peelY = Math.min(H - sb - 126, Math.max(L.gaugeY + 150, L.ovenBase + 160)); if (G.wide) L.peelY = Math.min(L.peelY, Math.round(H - sb - 168)); // round 4: the big pizza on the peel stays fully on screen
  // result
  L.resY = Math.round(st + 70 + 142 + (H - st - 70 - 142 - sb - 250) / 2);
  L.resR = Math.max(80, Math.min(112, Math.floor((H - st - 70 - 142 - sb - 250) / 2)));
  G.bgs = {};
  allocPizzaCanvas();
  if (G.cust && (G.scene === "order" || G.scene === "serve")) layoutCustomer();
  if (G.scene === "result") layoutResult();
  if (G.scene === "album") friends.draw();
  if (G.scene === "shop") layoutShopChef();
  if (G.scene === "title") layoutTitle();
  if (G.scene === "shop") fitShopTitle();
  if (G.scene === "welcome") SCENES.welcome.layout();
  if (G.scene === "decor") decorate.layout();
  recipes.layout();
  if (G.chef && G.chef.peek) placePeek(G.chef);
  if (STEP_SCENES.includes(G.scene)) { placeInstr(); if (G.tut) placeTut(); if (!$("#btn-undo").classList.contains("hide")) placeUndo(); }
  if (G.scene === "cookbook" || G.scene === "result") { clearTimeout(G.refit); G.refit = setTimeout(() => { if (G.scene === "result") blurShop(); else if (G.scene === "cookbook" && !G.trans) renderCookbook(); }, 80); } // drawn for one size: draw them again
  if (G.scene === "creator") { G.crL = crLayout(); const C = G.crL.chef; if (G.chef) { G.chef.x = C.x; G.chef.y = C.feet; G.chef.scale = C.h / DUCK_H; } renderCreator(); }
  $("#rotate").classList.toggle("hide", !(vw > vh && vh < 520 && matchMedia("(pointer: coarse)").matches));
}
// bowls for the current order (5 or 6 across the bottom)
function syncWide() { document.body.classList.toggle("wide43", !!G.wide && G.vw / G.vh < 1.5); document.body.classList.toggle("wide", !!G.wide); document.body.classList.toggle("wsteps", !!G.wide && STEP_SCENES.includes(G.scene)); }
function layoutTrays() {
  const L = G.L, list = G.order ? G.order.trays : BASE_TOPS.slice(0, 5), n = list.length, w = 390 / n;
  L.bowlW = Math.min(72, w - 6);
  L.trays = list.map((type, i) => ({ type, x: Math.round(w * (i + 0.5)), y: L.trayY }));
  if (G.wide) { // widescreen: a row of bowls on the table, spread by the window width (progress pill and Done keep ≥ 170 px each side)
    const avail = G.wx1 - G.wx0 - 2 * 176, gap = clamp(avail / n, 72, 104);
    L.bowlW = Math.min(84, gap - 10);
    L.trays = list.map((type, i) => ({ type, x: Math.round(195 + (i - (n - 1) / 2) * gap), y: L.trayY }));
    const lx = 195 - (n * gap) / 2 - 12;
    document.documentElement.style.setProperty("--progw", clamp(lx - G.wx0 - 8, 150, 230).toFixed(0) + "px");
  }
  const lab = $("#tray-labels");
  $('#ai-pantry').style.top=(L.trayY-72)+'px';
  { const n=Math.ceil(pantry().length/5), k=G.order?.pantryPage||0; $('#ai-pantry').textContent=n>2 ? `ชามชุดต่อไป ${k+1}/${n} ›` : k ? '‹ กลับหน้าผักริมบึง' : 'หน้าชุดพิเศษ ›'; }
  lab.style.top = (L.trayY + 34) + "px";
  lab.classList.toggle("six", n > 5);
  lab.innerHTML = L.trays.map((t) => `<span style="left:${t.x}px">${TOPPINGS[t.type].label || TOPPINGS[t.type].th}</span>`).join("");
}
function extents(sc = 1) { return { x0: -G.ox / G.s, y0: -G.oy / G.s, x1: (G.vw - G.ox) / G.s, y1: (G.vh - G.oy) / G.s }; }
// polish-1202 (batch 12): where the painted art does not reach the screen edge (tall phones) its edge rows are stretched out — no flat band / seam
const titleFrame = () => G.scene === "title" && !G.wide && G.L.bgTitle;
const portTitle = () => G.scene === "title" && !G.wide && G.L.bgPort; // r10: portrait room art on the phone title // r8: phone title uses its own lifted room framing
// r14: floor anchoring. The painted room is drawn with cover-fit + the r13 parallax overscale (1.035 about client y = 0.62·vh); characters never sit by
// viewport % any more — their feet are placed from the rendered image rows of the stone floor, so they stay planted on every window shape.
const ROOM_SCENES = ["title", "shop", "order", "serve"], FLOOR_WIDE = 768, FLOOR_PHONE = 1040; // image rows of the stone floor (bg-shop-wide / bg-shop)
const roomScene = (sc) => G.wide && ROOM_SCENES.includes(sc);
const frameKey = (sc) => G.wide ? (roomScene(sc) ? "R" : "S") : sc === "title" ? "T" : (sc === "order" || sc === "serve") ? "O" : "S";
const ovY0 = () => (G.vh * 0.62 - G.oy) / G.s;
const ovY = (y) => ovY0() + (y - ovY0()) * 1.035;   // painted y → where it is drawn at rest
const ovInv = (y) => ovY0() + (y - ovY0()) / 1.035; // wanted drawn y → painted y
const orderFrame = () => !G.wide && (G.scene === "order" || G.scene === "serve") && G.L.bgOrd;
const shopR = () => titleFrame() ? G.L.bgTitle : orderFrame() || G.L.bgShop;
function orderFoot() { // stage y of the customer's feet on the stone floor
  const base = G.H - G.sb - 86;
  if (G.wide && G.L.bgRoom) return clamp(ovY(G.L.bgRoom.toY(FLOOR_WIDE)), base - 18, G.H - G.sb - 64);
  return base;
}
function counterNow() { return G.wide && G.L.bgRoom ? Math.round(ovY(G.L.bgRoom.toY(612))) : G.scene === "serve" && G.L.bgOrd ? Math.round(G.L.bgOrd.toY(BG.shop.counterY)) : G.L.counterY; }
function edgeFill(g, im, r) {
  const e = extents(); if (!im) return;
  if (r.y > e.y0 + 0.5) { g.drawImage(im, 0, 0, im.width, 3, r.x, e.y0 - 1, r.w, r.y - e.y0 + 2); g.fillStyle = "rgba(90,45,25,.18)"; g.fillRect(r.x, e.y0 - 1, r.w, r.y - e.y0 + 2); }
  const by = r.y + r.h; if (by < e.y1 - 0.5) { g.drawImage(im, 0, im.height - 3, im.width, 3, r.x, by - 1, r.w, e.y1 - by + 2); }
}
// round 4: the painted rooms are up-scaled ~2× on big windows — a gentle unsharp mask on the cached background (never on phones) brings the edges back
function sharpenBg(c) {
  const w = c.width, h = c.height; if (w * h > 4300000) return;
  try {
    const sm = makeCanvas(w >> 1, h >> 1), sg = sm.getContext("2d"); sg.imageSmoothingQuality = "high"; sg.drawImage(c, 0, 0, sm.width, sm.height);
    const bl = makeCanvas(w, h), bg2 = bl.getContext("2d"); bg2.imageSmoothingQuality = "high"; bg2.drawImage(sm, 0, 0, w, h);
    const g = c.getContext("2d"), a = g.getImageData(0, 0, w, h), b = bg2.getImageData(0, 0, w, h), d = a.data, e = b.data, amt = 0.6;
    for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) { const v = d[i + j] + (d[i + j] - e[i + j]) * amt; d[i + j] = v < 0 ? 0 : v > 255 ? 255 : v; }
    g.putImageData(a, 0, 0);
  } catch (err) { /* keep the unsharpened background */ }
}
function bg(name) { const c = bg0(name); if (G.wide && !c._sh) { c._sh = 1; sharpenBg(c); } return c; }
function bg0(name) {
  if (G.bgs[name]) return G.bgs[name];
  const k = Math.min(G.dpr, 2), k0 = k * G.s;
  const c = makeCanvas(G.vw * k, G.vh * k), g = c.getContext("2d");
  g.setTransform(k * G.s, 0, 0, k * G.s, k * G.ox, k * G.oy);
  g.imageSmoothingQuality = "high";
  const L = G.L;
  if (roomScene(G.scene) && ["shop", "dio", "counter"].includes(name)) {
    if (name !== "counter") { const r = L.bgRoom; g.drawImage(IMG["bg-shop-wide"], r.x, r.y, r.w, r.h); vignette(g, extents()); }
    return (G.bgs[name] = c);
  }
  if (portTitle() && ["shop", "counter"].includes(name)) { // r10: phone title = the portrait room (no separate counter overlay)
    if (name === "shop") { const r = L.bgPort, im = IMG["bg-shop-portrait"]; edgeFill(g, im, r); g.drawImage(im, r.x, r.y, r.w, r.h); vignette(g, extents()); }
    return (G.bgs[name] = c);
  }
  if (name === "welcome") { SCENES.welcome.paintRoom(g); vignette(g, extents()); return (G.bgs[name] = c); }
  if (name === "table") {
    // polish-1202 (batch 4/8): the prep steps keep the painted shop around them — the shop scene (softly dimmed) behind,
    // the painted prep table (cloth, rolling pin, basil, lamp) fitted to the width under the pizza, its ends feathered.
    const e = extents(), rs = L.bgShop, im = IMG["bg-table"];
    edgeFill(g, IMG["bg-shop"], rs); g.drawImage(IMG["bg-shop"], rs.x, rs.y, rs.w, rs.h);
    g.fillStyle = "rgba(90,45,25,.22)"; g.fillRect(e.x0, e.y0, e.x1 - e.x0, e.y1 - e.y0);
    if (G.wide && IMG["table-wood"] && IMG["table-gingham"]) { drawWideTable(g, e, k0); vignette(g, e); G.bgs[name] = c; return c; }
    const k = 402 / im.width, w = im.width * k, h = im.height * k, x = 195 - w / 2, y = Math.round(L.py - h * 0.6);
    const tc = makeCanvas(Math.ceil(w), Math.ceil(h)), tg = tc.getContext("2d"); tg.imageSmoothingQuality = "high"; tg.drawImage(im, 0, 0, w, h);
    tg.globalCompositeOperation = "destination-in";
    const fg = tg.createLinearGradient(0, 0, 0, h); fg.addColorStop(0, "rgba(0,0,0,0)"); fg.addColorStop(0.07, "#000"); fg.addColorStop(0.93, "#000"); fg.addColorStop(1, "rgba(0,0,0,0)");
    tg.fillStyle = fg; tg.fillRect(0, 0, w, h);
    g.save(); g.shadowColor = "rgba(60,25,10,.35)"; g.shadowBlur = 18; g.drawImage(tc, x, y); g.restore();
  }
  else if (name === "shop") { const r = shopR(); edgeFill(g, IMG["bg-shop"], r); g.drawImage(IMG["bg-shop"], r.x, r.y, r.w, r.h); }
  else if (name === "counter") { // counter + items layer, drawn over the customer
    const r = shopR(), im = IMG["bg-shop-front"];
    g.drawImage(im, r.x, r.toY(BG.shop.frontTop), im.width * r.k, im.height * r.k);
  } else if (name === "creator") { // v5c creator stage: the staged shop plate, chef lifted out (cream until it has loaded)
    const e = extents(), r = (G.crL || crLayout()).stage, im = IMG["creator/chef-stage"];
    g.fillStyle = "#E9B9A0"; g.fillRect(e.x0, e.y0, e.x1 - e.x0, e.y1 - e.y0);
    if (im) { edgeFill(g, im, { x: r.x, y: r.y, w: 1024 * r.k, h: 1536 * r.k }); g.drawImage(im, r.x, r.y, 1024 * r.k, 1536 * r.k); }
  } else if (name === "oven") { const r = L.bgOven; edgeFill(g, IMG["bg-oven"], r); g.drawImage(IMG["bg-oven"], r.x, r.y, r.w, r.h); }
  else if (name === "book") { // cookbook: warm dark desk behind the book
    const e = extents(), gr = g.createRadialGradient(195, (e.y0 + e.y1) * 0.35, 20, 195, (e.y0 + e.y1) * 0.4, (e.y1 - e.y0) * 0.8);
    gr.addColorStop(0, "#5b3a29"); gr.addColorStop(1, "#2c1b14"); g.fillStyle = gr; g.fillRect(e.x0, e.y0, e.x1 - e.x0, e.y1 - e.y0);
    const dk = IMG["bg-desk"]; // polish-1202: painted lamp-lit desk (props at the edges) instead of flat dark bands beside the book on tablets
    if (dk) { const w = e.x1 - e.x0, h = e.y1 - e.y0, sc = Math.max(w / dk.width, h / dk.height), dw = dk.width * sc, dh = dk.height * sc;
      g.drawImage(dk, e.x0 + (w - dw) / 2, e.y0 + (h - dh) / 2, dw, dh); }
  } else if (name === "dio") { // shop scene: whole shop as a diorama at the top + decor placed in it
    const r = L.bgShop; if (G.wide) edgeFill(g, IMG["bg-shop"], r); g.drawImage(IMG["bg-shop"], r.x, r.y, r.w, r.h);
    if (!G.wide) { const d = L.bgDio; g.drawImage(IMG["bg-shop"], d.x, d.y, d.w, d.h); } // round 4b: desktop — no narrow diorama strip over the full-bleed room
  }
  if (name !== "counter" && name !== "book") vignette(g, extents());
  G.bgs[name] = c;
  return c;
}
// round 3: widescreen prep table — a wide wooden counter in the room with a gingham cloth laid across most of its width (tiles cut from the painted prep-table art)
function drawWideTable(g, e, kpx) {
  const L = G.L, yT = Math.round(G.st + 88), W = e.x1 - e.x0, cx = (e.x0 + e.x1) / 2, ks = 0.6;
  const pat = (im) => { const p = g.createPattern(im, "repeat"); p.setTransform(new DOMMatrix([ks, 0, 0, ks, e.x0, yT])); return p; };
  // counter top (wood) with a soft lip against the room
  g.save();
  g.fillStyle = "rgba(60,28,14,.3)"; g.fillRect(e.x0, yT - 10, W, 12);
  g.fillStyle = pat(IMG["table-wood"]); g.fillRect(e.x0 - 1, yT, W + 2, e.y1 - yT + 2);
  const lip = g.createLinearGradient(0, yT, 0, yT + 34); lip.addColorStop(0, "rgba(70,30,14,.55)"); lip.addColorStop(1, "rgba(70,30,14,0)");
  g.fillStyle = lip; g.fillRect(e.x0 - 1, yT, W + 2, 34);
  g.fillStyle = "rgba(255,226,170,.55)"; g.fillRect(e.x0 - 1, yT - 1.5, W + 2, 2);
  g.restore();
  // gingham cloth: slightly wavy top edge, hemmed, dropping a soft shadow on the wood
  const ultra = W > 1150, mx = ultra ? -8 : clamp(W * 0.035, 22, 60), x0 = e.x0 + mx, x1 = e.x1 - mx, y0 = yT + 24, yb = e.y1 + 30;
  const path = () => { g.beginPath(); g.moveTo(x0, yb); g.lineTo(x0, y0 + 2);
    for (let i = 0; i <= 40; i++) { const t = i / 40; g.lineTo(x0 + (x1 - x0) * t, y0 + Math.sin(t * 17 + 0.6) * 1.6 + Math.sin(t * 41) * 0.9); }
    g.lineTo(x1, yb); g.closePath(); };
  g.save(); g.shadowColor = "rgba(50,20,8,.5)"; g.shadowBlur = 16 * kpx; g.shadowOffsetY = 5 * kpx;
  g.fillStyle = "#EFA48C"; path(); g.fill(); g.restore();
  g.save(); path(); g.clip(); g.fillStyle = pat(IMG["table-gingham"]); g.fillRect(x0, y0 - 6, x1 - x0, yb - y0 + 8);
  // cloth shading: darker toward the hem, warm lamp light pooled around the pizza
  const sh = g.createLinearGradient(x0, 0, x1, 0); sh.addColorStop(0, "rgba(120,40,20,.22)"); sh.addColorStop(0.06, "rgba(120,40,20,0)"); sh.addColorStop(0.94, "rgba(120,40,20,0)"); sh.addColorStop(1, "rgba(120,40,20,.22)");
  g.fillStyle = sh; g.fillRect(x0, y0 - 6, x1 - x0, yb - y0 + 8);
  const tp = g.createLinearGradient(0, y0, 0, y0 + 40); tp.addColorStop(0, "rgba(120,40,20,.28)"); tp.addColorStop(1, "rgba(120,40,20,0)");
  g.fillStyle = tp; g.fillRect(x0, y0 - 6, x1 - x0, 46);
  const gl = g.createRadialGradient(L.px, L.py, L.R * 0.3, L.px, L.py, L.R * 3.2); gl.addColorStop(0, "rgba(255,236,190,.30)"); gl.addColorStop(1, "rgba(255,236,190,0)");
  g.fillStyle = gl; g.fillRect(x0, y0 - 6, x1 - x0, yb - y0 + 8);
  g.fillStyle = "rgba(255,238,215,.10)"; g.fillRect(x0, y0 - 6, x1 - x0, yb - y0 + 8); // calm the cloth red a touch
  const dk = g.createRadialGradient(cx, L.py, W * 0.18, cx, L.py, W * 0.62); dk.addColorStop(0, "rgba(90,35,18,0)"); dk.addColorStop(1, "rgba(90,35,18,.34)");
  g.fillStyle = dk; g.fillRect(x0, y0 - 6, x1 - x0, yb - y0 + 8);
  g.restore();
  // round wooden pizza board under the pizza (same wood as the counter), soft shadow + rim
  { const br = L.R * 1.2, bx = L.px, by = L.py + 4;
    g.save(); g.shadowColor = "rgba(50,20,8,.45)"; g.shadowBlur = 18 * kpx; g.shadowOffsetY = 6 * kpx; g.fillStyle = "#C98A5A"; g.beginPath(); g.arc(bx, by, br, 0, TAU); g.fill(); g.restore();
    g.save(); g.beginPath(); g.arc(bx, by, br, 0, TAU); g.clip();
    const wp = g.createPattern(IMG["table-wood"], "repeat"); wp.setTransform(new DOMMatrix([0.75, 0, 0, 0.75, bx - br, by - br])); g.fillStyle = wp; g.fillRect(bx - br, by - br, br * 2, br * 2);
    const rg = g.createRadialGradient(bx - br * 0.25, by - br * 0.3, br * 0.2, bx, by, br); rg.addColorStop(0, "rgba(255,230,180,.16)"); rg.addColorStop(0.8, "rgba(70,30,12,0)"); rg.addColorStop(1, "rgba(70,30,12,.38)");
    g.fillStyle = rg; g.fillRect(bx - br, by - br, br * 2, br * 2); g.restore();
    g.save(); g.strokeStyle = "rgba(95,48,24,.75)"; g.lineWidth = 2.5; g.beginPath(); g.arc(bx, by, br, 0, TAU); g.stroke();
    g.strokeStyle = "rgba(255,226,175,.35)"; g.lineWidth = 1.5; g.beginPath(); g.arc(bx, by, br - 3.5, 0, TAU); g.stroke(); g.restore(); }
  g.save(); g.strokeStyle = "rgba(150,56,34,.45)"; g.lineWidth = 2; path(); g.stroke(); g.restore();
}
function vignette(g, e) {
  const cx = (e.x0 + e.x1) / 2, cy = (e.y0 + e.y1) / 2;
  const v = g.createRadialGradient(cx, cy * 0.9, Math.min(e.x1 - e.x0, e.y1 - e.y0) * 0.45, cx, cy, Math.max(e.x1 - e.x0, e.y1 - e.y0) * 0.75);
  v.addColorStop(0, "rgba(90,40,20,0)"); v.addColorStop(1, "rgba(90,40,20,.22)");
  g.fillStyle = v; g.fillRect(e.x0, e.y0, e.x1 - e.x0, e.y1 - e.y0);
}
// ── pizza model ────────────────────────────────────────────
const PN = 40, PSPAN = 2.6; // coverage grid over [-1.3,1.3]
function newPizza(seed) {
  const R = rng(seed);
  const P = {
    stage: "dough", dough: G.wide ? 0.72 : 0.38, wobble: 0, squash: 0, sqv: 0, bake: 0,
    sauceCv: makeCanvas(512, 512), cheeseCv: makeCanvas(512, 512), sauceAmt: 0, cheeseAmt: 0,
    sauceGrid: new Uint8Array(PN * PN), cheeseGrid: new Uint8Array(PN * PN), cheeseCnt: new Uint8Array(PN * PN), spill: 0,
    cheeseLvl: new Uint8Array(PN * PN), // v5: how many times each cell got cheese (extra-cheese request)
    toppings: [], topR: 0.115, cuts: [], sep: 0, falling: [], scores: {},
    flour: [], gloss: [], blisters: [], char: [], dirty: true,
  };
  for (let i = 0; i < 22; i++) P.flour.push([R() * TAU, Math.sqrt(R()) * 0.8, 0.008 + R() * 0.018]);
  for (let i = 0; i < 7; i++) { const a = R() * TAU, q = 0.2 + R() * 0.5; P.gloss.push([Math.cos(a) * q, Math.sin(a) * q, 0.05 + R() * 0.07, 0.015 + R() * 0.02, R() * 3]); }
  for (let i = 0; i < 16; i++) { const a = R() * TAU, q = Math.sqrt(R()) * 0.72; P.blisters.push([Math.cos(a) * q, Math.sin(a) * q, 0.04 + R() * 0.05]); }
  for (let i = 0; i < 30; i++) P.char.push([R() * TAU, 0.9 + R() * 0.08, 0.012 + R() * 0.026]);
  // v4: mozzarella stamp sites on a jittered hex lattice. A site melts into a painted patch once the player has
  // sprinkled enough of the coverage cells around it (visual only; coverage/scoring still use cheeseGrid).
  // A smooth noise field picks big vs small patches so the sauce peeks through between clumps.
  P.csites = [];
  const SP = 0.25, ph = R() * 6;
  for (let row = -6; row <= 6; row++) for (let col = -6; col <= 6; col++) {
    const u = (col + (row & 1) * 0.5) * SP + (R() - 0.5) * 0.07, v = row * SP * 0.866 + (R() - 0.5) * 0.07;
    if (Math.hypot(u, v) > 0.95) { R(); R(); R(); continue; }
    const nz = 0.5 + 0.26 * Math.sin(u * 8.3 + ph) * Math.sin(v * 7.6 + 0.7) + 0.18 * Math.sin(u * 4.1 - v * 5.3 + 2.1);
    const big = nz + (R() - 0.5) * 0.25 >= 0.45;
    P.csites.push({ u, v, rot: R() * TAU, s: big ? 0.92 + R() * 0.22 : 0.6 + R() * 0.14, i: Math.floor(R() * 6), on: false, born: 0 });
  }
  // v5: second, offset layer of smaller patches that melt in where the cheese is piled up (extra cheese)
  const n1 = P.csites.length;
  for (let k = 0; k < n1; k++) { const st = P.csites[k]; P.csites.push({ u: st.u + 0.125, v: st.v + 0.07, rot: R() * TAU, s: 0.55 + R() * 0.2, i: Math.floor(R() * 6), on: false, born: 0, layer2: true }); }
  return P;
}
function allocPizzaCanvas() {
  const S = Math.min(1100, Math.ceil(PSPAN * G.L.R * G.s * G.dpr));
  G.pcv = makeCanvas(S, S);
  if (G.pizza) G.pizza.dirty = true;
}
const u2p = (u) => ((u + PSPAN / 2) / PSPAN) * 512; // pizza units → paint px
function markGrid(grid, u, v, r) {
  const cs = PSPAN / PN;
  const i0 = Math.max(0, Math.floor((u - r + 1.3) / cs)), i1 = Math.min(PN - 1, Math.floor((u + r + 1.3) / cs));
  const j0 = Math.max(0, Math.floor((v - r + 1.3) / cs)), j1 = Math.min(PN - 1, Math.floor((v + r + 1.3) / cs));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const cx = -1.3 + (i + 0.5) * cs, cy = -1.3 + (j + 0.5) * cs;
    if ((cx - u) ** 2 + (cy - v) ** 2 <= r * r) grid[j * PN + i] = 1;
  }
}
function coverage(grid, rad, min = 1) {
  const cs = PSPAN / PN; let n = 0, m = 0;
  for (let j = 0; j < PN; j++) for (let i = 0; i < PN; i++) {
    const cx = -1.3 + (i + 0.5) * cs, cy = -1.3 + (j + 0.5) * cs;
    if (cx * cx + cy * cy <= rad * rad) { n++; if (grid[j * PN + i] >= min) m++; }
  }
  return n ? m / n : 0;
}
// v5 extra cheese, independent of drag speed: remember how much cheese it took to first cover the pizza (95%),
// then "extra" = 2.2× that amount (0..1 progress; ≥0.75 counts as met). The second layer of painted patches melts
// in where a cell got ~1.8× the average landings it had at that moment.
function cheeseExtra(P, cov) {
  if (!P.fullAmt && cov >= 0.95) {
    const cs = PSPAN / PN, rad = covRad(); let n = 0, sum = 0;
    for (let j = 0; j < PN; j++) for (let i = 0; i < PN; i++) { const cx = -1.3 + (i + 0.5) * cs, cy = -1.3 + (j + 0.5) * cs; if (cx * cx + cy * cy <= rad * rad) { n++; sum += P.cheeseLvl[j * PN + i]; } }
    P.fullAmt = Math.max(1, P.cheeseAmt); P.lvlX = Math.max(4, Math.round((sum / Math.max(1, n)) * 1.8));
  }
  return P.fullAmt && cov >= 0.95 ? clamp((P.cheeseAmt / P.fullAmt - 1) / 1.2) : 0;
}
function markLvl(grid, u, v, r) {
  const cs = PSPAN / PN;
  const i0 = Math.max(0, Math.floor((u - r + 1.3) / cs)), i1 = Math.min(PN - 1, Math.floor((u + r + 1.3) / cs));
  const j0 = Math.max(0, Math.floor((v - r + 1.3) / cs)), j1 = Math.min(PN - 1, Math.floor((v + r + 1.3) / cs));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const cx = -1.3 + (i + 0.5) * cs, cy = -1.3 + (j + 0.5) * cs;
    if ((cx - u) ** 2 + (cy - v) ** 2 <= r * r && grid[j * PN + i] < 250) grid[j * PN + i]++;
  }
}
const covRad = () => G.pizza.dough * DF().covK;

// ── particles ──────────────────────────────────────────────
function emit(type, x, y, o = {}) {
  if (reduced()) return;
  if (parts.length + fxCount() >= FX_MAX) { if (!parts.length) return; parts.shift(); } // v5c: ≤ 40 particles on screen in total
  parts.push({ type, x, y, vx: o.vx || 0, vy: o.vy || 0, g: o.g || 0, life: 0, max: o.max || 1, size: o.size || 1, rot: o.rot || 0, vr: o.vr || 0, col: o.col || "#fff", drag: o.drag || 0, tx: o.tx, ty: o.ty });
}
function burst(type, x, y, n, sp = 120, o = {}) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, v = sp * (0.4 + Math.random() * 0.6);
    emit(type, x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, max: (o.max || 0.7) * (0.7 + Math.random() * 0.6), size: (o.size || 1) * (0.6 + Math.random() * 0.7), rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 8, g: o.g || 0, col: o.col, drag: o.drag ?? 2 });
  }
}
function updateParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    p.life += dt;
    if (p.life >= p.max) { parts.splice(i, 1); continue; }
    if (p.type === "coinfly") {
      const k = easeInOutCubic(clamp(p.life / p.max));
      p.x = lerp(p.sx ?? (p.sx = p.x), p.tx, k); p.y = lerp(p.sy ?? (p.sy = p.y), p.ty, k) - Math.sin(k * Math.PI) * 80;
      continue;
    }
    p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt;
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
  }
}
function drawParts(c) {
  for (const p of parts) {
    const k = p.life / p.max;
    c.save();
    switch (p.type) {
      case "flour": c.fillStyle = `rgba(255,252,242,${0.75 * (1 - k)})`; circ(c, p.x, p.y, p.size * 6 * (1 + k * 1.6)); c.fill(); break;
      case "sparkle": drawGlint(c, p.x, p.y, p.size * Math.sin(k * Math.PI), p.col === "#fff" ? "#FFF0B8" : p.col); break;
      case "heart": c.globalAlpha = 1 - k * k; drawHeart(c, p.x, p.y, p.size * (0.6 + 0.4 * Math.min(1, k * 5)), PAL.heart); break;
      case "steam": { // v4: soft swaying wisp (radial puff, taller than wide) instead of a hard white disc
        const r = p.size * (8 + k * 16), x = p.x + Math.sin(p.life * 3.2 + p.max * 9) * 7 * k;
        const gr = c.createRadialGradient(x, p.y, 0, x, p.y, r);
        gr.addColorStop(0, `rgba(255,250,240,${0.3 * Math.sin(k * Math.PI)})`); gr.addColorStop(1, "rgba(255,250,240,0)");
        c.fillStyle = gr; ell(c, x, p.y, r * 0.8, r * 1.25); c.fill(); break;
      }
      case "smoke": { // r7: soft warm wisp (radial, taller than wide) instead of a hard grey disc
        const r = p.size * (8 + k * 18), x = p.x + Math.sin(p.life * 2.6 + p.max * 7) * 9 * k;
        const gr = c.createRadialGradient(x, p.y, 0, x, p.y, r);
        gr.addColorStop(0, `rgba(150,120,100,${0.32 * Math.sin(k * Math.PI)})`); gr.addColorStop(1, "rgba(150,120,100,0)");
        c.fillStyle = gr; ell(c, x, p.y, r * 0.7, r * 1.3); c.fill(); break;
      }
      case "crumb": c.globalAlpha = 1 - k; c.fillStyle = p.col; c.translate(p.x, p.y); c.rotate(p.rot); rr(c, -p.size * 3, -p.size * 1.2, p.size * 6, p.size * 2.4, p.size); c.fill(); break;
      case "drop": c.globalAlpha = 1 - k; c.fillStyle = p.col; circ(c, p.x, p.y, p.size * 3.5); c.fill(); break;
      case "coin": case "coinfly": {
        c.globalAlpha = p.type === "coin" ? 1 - k * k : 1;
        c.translate(p.x, p.y); c.scale(Math.cos(p.life * 9) * 0.5 + 0.6, 1);
        c.fillStyle = PAL.gold; c.strokeStyle = PAL.outline; c.lineWidth = 2; circ(c, 0, 0, 8 * p.size); c.fill(); c.stroke();
        c.fillStyle = "rgba(255,255,255,.6)"; circ(c, -2.5, -2.5, 2.4 * p.size); c.fill(); break;
      }
      case "dust": c.globalAlpha = Math.sin(k * Math.PI) * .48; c.fillStyle = p.col; circ(c, p.x, p.y, 1.8 * p.size); c.fill(); break;
      case "ring": c.strokeStyle = rgba(p.col, 1 - k); c.lineWidth = 4 * (1 - k) + 1; circ(c, p.x, p.y, p.size * (10 + k * 60)); c.stroke(); break;
      case "x": c.globalAlpha = 1 - k; c.strokeStyle = PAL.deepCoral; c.lineWidth = 5; c.lineCap = "round"; c.translate(p.x, p.y - k * 20); c.beginPath(); c.moveTo(-8, -8); c.lineTo(8, 8); c.moveTo(8, -8); c.lineTo(-8, 8); c.stroke(); break;
    }
    c.restore();
  }
}

// ── ducks ──────────────────────────────────────────────────
const DUCK_H = 205; // sprite height (stage px) at scale 1
function makeDuck(look, x, y, scale) {
  return { look, x, y, scale, t: Math.random() * 10, blink: 0, nextBlink: 1 + Math.random() * 2, mouth: 0, flap: 0, flapV: 0, sq: 0, sqv: 0, walk: 0, tilt: 0, mood: "neutral", bigEyes: false, tx: x, walking: false, hop: 0, actor: makeActor() };
}
function updateDuck(d, dt) {
  d.t += dt; stepActor(d.actor, dt, d.mood);
  d.entrance = Math.min(1, (d.entrance ?? 1) + dt / .85);
  d.nextBlink -= dt;
  if (d.nextBlink < 0) { d.blink = 1; d.nextBlink = 2.2 + Math.random() * 2.5; }
  d.blink = Math.max(0, d.blink - dt * 7);
  d.mouth = Math.max(0, d.mouth - dt * 3.2);
  [d.sq, d.sqv] = spring(d.sq, d.sqv, 0, 260, 11, dt);
  [d.flap, d.flapV] = spring(d.flap, d.flapV, 0, 120, 7, dt);
  if (d.walking) {
    const left = d.tx - d.x, v = clamp(Math.abs(left) * 4.6, 46, 350), was = Math.floor(d.walk / Math.PI); // r20: a real waddle — steady steps, easing in at the counter
    d.x = Math.abs(left) <= v * dt ? d.tx : d.x + Math.sign(left) * v * dt;
    d.walk += dt * (5.5 + v * 0.026);
    d.tilt = reduced() ? 0 : Math.sin(d.walk) * .06 * Math.min(1, Math.abs(left) / 24);
    if (Math.floor(d.walk / Math.PI) !== was && !reduced()) { d.sqv += 0.9; if (Math.abs(left) > 20) fx("puff", d.x - 10, d.y - 4, { n: 1, sp: 14, size: 0.34 }); }
    if (Math.abs(d.tx - d.x) < 0.5) { d.x = d.tx; d.walking = false; d.tilt = 0; d.sqv -= 2; }
  } else d.tilt *= 1 - dt * 8;
  d.hop = Math.max(0, d.hop - dt);
}
function duckImg(d) {
  const k = d.look.sprite;
  if (k === "chef") return IMG.chef;
  if (k === "human") return chefArt(save.look) || IMG.chef; // r8: Dress-up is the only source of the chef look; skills never change her hat
  return IMG[`${k}-${d.mood}`] || IMG[`${k}-neutral`] || IMG[`${k}-happy`];
}
const duckH = (d) => DUCK_H * d.scale * (d.look === HUMAN && heroDuck() ? 0.86 : 1); // a duck chef is a head shorter than the children
// ── r20: living characters (rig.js). Ducks swap to their drawn hello / cheer frames; the layered human chef lifts her own arms (any outfit). ──
function loadPoses(sprite) { if (sprite !== "human" && sprite !== "chef") loadLazy(POSES.map((m) => `${sprite}-${m}`).filter(rigFor)); }
const CHEF_RIG = { u: 1000, ax: 275, fy: 994, e: [[225, 222, 29, 31], [326, 220, 28, 31]], nk: [275, 312, 40], es: [1.12, 1.16], w: [[190, 385, 100, 600], [360, 385, 450, 600]], wr: 46 };
const BOY_EYES = [[224, 221.5, 29, 30], [331, 219, 27.5, 30]]; // his eyes sit a little further apart
// Her arm is one bendable strip: the painted arm is straightened along its bone once per outfit, then laid along a curved bone every frame, so sleeve,
// skin and pencil outline bend together at the shoulder and the elbow without a seam.
const ARM = { axis: [[197, 350], [172, 412], [147, 480], [117, 550], [92, 632]], poly: [[176, 336], [204, 334], [222, 368], [219, 424], [210, 446], [206, 454], [198, 500], [185, 560], [166, 655], [40, 655], [50, 520], [120, 402], [150, 356]], hw: 62, ds: 3 };
const mx = (x, r) => (r ? 546 - x : x);
const BONE = (() => { // rest positions + angles every ds px (left arm; the right one is mirrored)
  const out = [], A = ARM.axis; let carry = 0;
  for (let i = 0; i + 1 < A.length; i++) { const dx = A[i + 1][0] - A[i][0], dy = A[i + 1][1] - A[i][1], n = Math.hypot(dx, dy); for (let q = carry; q < n; q += ARM.ds) out.push([A[i][0] + (dx * q) / n, A[i][1] + (dy * q) / n, Math.atan2(dy, dx) - Math.PI / 2]); carry = (carry + Math.ceil((n - carry) / ARM.ds) * ARM.ds) - n; }
  const sm = out.map((o) => o[2]); for (let k = 0; k < 3; k++) for (let i = 1; i + 1 < sm.length; i++) sm[i] = (sm[i - 1] + sm[i] + sm[i + 1]) / 3; out.forEach((o, i) => { o[2] = sm[i]; }); return out;
})();
function chefParts(art) { // torso without arms + the straightened arms, cut once per outfit
  if (art.rig) return art.rig;
  const P = art.parts, W = art.width, H = art.height, path = (g, r) => { g.beginPath(); ARM.poly.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](mx(x, r), y)); g.closePath(); };
  const strip = (r) => { const cut = makeCanvas(W, H), g = cut.getContext("2d"); path(g, r); g.clip(); g.drawImage(P.low, 0, 0);
    const c = makeCanvas(ARM.hw * 2, (BONE.length + 2) * ARM.ds), q = c.getContext("2d"); q.imageSmoothingQuality = "high";
    BONE.forEach(([x, y, a], i) => { q.save(); q.beginPath(); q.rect(0, i * ARM.ds, ARM.hw * 2, ARM.ds + 1); q.clip(); q.translate(ARM.hw, i * ARM.ds); q.rotate(r ? a : -a); q.translate(-mx(x, r), -y); q.drawImage(cut, 0, 0); q.restore(); }); return c; };
  const torso = (sides) => { const c = makeCanvas(W, H), g = c.getContext("2d"); g.drawImage(P.low, 0, 0); g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000";
    sides.forEach((r) => { g.save(); g.beginPath(); g.rect(0, 356, W, H); g.clip(); path(g, r); g.fill(); g.restore(); }); return c; };
  const px = (x, y) => { const d = art.getContext("2d").getImageData(x - 5, y - 2, 10, 4).data; let a = [0, 0, 0], n2 = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { a = [a[0] + d[i], a[1] + d[i + 1], a[2] + d[i + 2]]; n2++; } return n2 ? a.map((v) => v / n2 / 255) : [0.9, 0.7, 0.5]; };
  let lid = [[0.9, 0.7, 0.5], [0.9, 0.7, 0.5]]; try { lid = [px(262, 236), px(290, 236)]; } catch (e) { /* ignore */ }
  return (art.rig = { torso: [torso([0]), torso([1]), torso([0, 1])], strip: [strip(0), strip(1)], lid });
}
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function drawArm(g, im, r, a1, a2) { // a1 = lift at the shoulder, a2 = bend at the elbow (radians)
  const n = BONE.length, s = r ? -1 : 1, D = ARM.ds, th = (i) => BONE[i][2] + a1 * sst(0.02, 0.26, i / n) + a2 * sst(0.34, 0.64, i / n); let x = mx(BONE[0][0], r), y = BONE[0][1];
  const put = []; for (let i = 0; i < n; i++) { const a = th(i) * s; put.push([x, y, a]); x -= Math.sin(a) * D; y += Math.cos(a) * D; }
  for (const i of put.keys()) { const [qx, qy, a] = put[i], turn = Math.abs(th(Math.min(n - 1, i + 1)) - th(Math.max(0, i - 1))) / 2, o = i ? 0.6 + turn * 30 : 0, y0 = Math.max(0, i * D - o), h = Math.min(im.height, (i + 1) * D + o) - y0; // neighbours overlap more where the bone turns, so the outer side of a bend stays closed
    g.save(); g.translate(qx, qy); g.rotate(a); g.drawImage(im, 0, y0, ARM.hw * 2, h, -ARM.hw, y0 - i * D, ARM.hw * 2, h); g.restore(); }
}
let chefLive = null;
function chefFrame(art, A) { // the art itself at rest; a fresh composite while an arm is up or she is talking
  const up = A.act === "wave" || A.act === "cheer", open = A.talk > 0 || A.act === "cheer"; if (!art.parts || (!up && !open)) return art;
  const P = art.parts, R = chefParts(art), W = art.width, H = art.height; if (!chefLive) { chefLive = makeCanvas(W, H); chefLive._rigLive = true; }
  const c = chefLive, g = c.getContext("2d"), at = A.at, end = A.act === "cheer" ? 1.42 : 1.68, e = up ? easeInOutCubic(clamp(at / 0.22)) * easeInOutCubic(clamp((end - at) / 0.2)) : 0, wv = Math.sin(at * TAU * 2.6);
  const cheer = A.act === "cheer", both = cheer && !P.acc, hand = !P.acc && A.hand ? 1 : 0, arm = (r) => drawArm(g, R.strip[r], r, e * (cheer ? 1.75 + 0.1 * wv : 0.98 + 0.05 * wv), e * (cheer ? 0.62 + 0.16 * wv : 1.62 + 0.3 * wv));
  const arms = () => { arm(hand); if (both) arm(1 - hand); };
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  if (P.under) g.drawImage(P.under.c, 0, P.under.dy);
  if (!up) g.drawImage(P.low, 0, 0); else { g.drawImage(R.torso[both ? 2 : hand], 0, 0); if (e < 0.35) arms(); }
  if (open) { // a small open smile over the drawn one
    const k = A.act === "cheer" ? 1 : clamp(0.35 + 0.65 * Math.abs(Math.sin(A.t * 12))), x = 279, y = 258; g.save(); g.translate(x, y); g.fillStyle = `rgb(${R.lid[0].map((v) => Math.round(v * 255)).join(",")})`; g.beginPath(); g.ellipse(0, 4, 20, 9, 0, 0, TAU); g.fill();
const hh = 7 + 15 * k, M = new Path2D(); M.moveTo(-16, -1); M.quadraticCurveTo(0, 4, 16, -1); M.bezierCurveTo(17, hh * 1.25, -17, hh * 1.25, -16, -1); M.closePath(); g.fillStyle = "#8f2f26"; g.fill(M); g.save(); g.clip(M); g.fillStyle = "#f08a7c"; g.beginPath(); g.ellipse(0, hh * 1.02, 11, 7, 0, 0, TAU); g.fill(); g.restore(); g.strokeStyle = "#6b2c1c"; g.lineWidth = 2.6; g.lineJoin = "round"; g.stroke(M); g.restore(); }
  g.drawImage(P.high, 0, 0); if (up && e >= 0.35) arms(); if (P.acc) g.drawImage(P.acc, 0, 0);
  c._rigVer = (c._rigVer || 0) + 1; return c;
}
/** what to draw for duck d right now: { im, R, m } (R = null → plain sprite) */
function livePose(d) {
  const k = d.look.sprite, m = poseOf(d.actor, d.mood);
  if (k === "human") { const art = chefArt(save.look); if (!art) return { im: IMG.chef, R: null, m }; const im = chefFrame(art, d.actor); if (im !== art) { m.wl = 0; m.wr = 0; } else { m.wl *= 0.5; m.wr *= 0.5; } return { im, R: { ...CHEF_RIG, ...(heroBody() === "chef/l-body" ? null : { e: BOY_EYES }), lid: chefParts(art).lid }, m }; }
  if (k === "chef") return { im: IMG.chef, R: null, m };
  let key = m.frame && IMG[`${k}-${m.frame}`] ? `${k}-${m.frame}` : "";
  if (!key) { if (m.frame) { m.wl = m.wr = 0.2 * m.wv; } const md = d.actor.talk > 0 && d.mood === "neutral" ? "happy" : d.mood; key = IMG[`${k}-${md}`] ? `${k}-${md}` : IMG[`${k}-neutral`] ? `${k}-neutral` : `${k}-happy`; }
  return { im: IMG[key], R: rigFor(key) || rigFor(`${k}-neutral`), m };
}
/** paint callback for drawDuckSprite: origin at the feet, h = body height on the stage */
function livePaint(d) {
  if (reduced()) return null; const L = livePose(d); if (!L.im || !L.R) return null;
  // r20: a new drawn frame melts in over the last one for a moment, so hello and cheer never pop
  const A = d.actor, now = G.t; if (A.im && A.im !== L.im && L.R.u !== 1000) { A.old = { im: A.im, R: A.R }; A.oldT = now; } A.im = L.im; A.R = L.R;
  const mix = A.old ? clamp((now - A.oldT) / 0.13) : 1; if (mix >= 1) A.old = null;
  return (c, h) => { const k = h / L.R.u; c.save(); c.translate(0, -(L.R.u === 1000 ? 6 : 2) * k); if (A.old) { drawRig(c, A.old.im, A.old.R, L.m, k); c.globalAlpha *= 0.1 + 0.9 * mix; }
    const ok = drawRig(c, L.im, L.R, L.m, k); if (!ok) c.drawImage(L.im, -L.R.ax * k, -L.R.fy * k, L.im.width * k, L.im.height * k); /* no WebGL2: the drawn frames still play */ c.restore(); return true; };
}
/** a head-and-shoulders crop of the living character: art rect (sx, sy, sw) → box (x, y, w) of the already clipped context */
function liveCrop(c, d, sx, sy, sw, x, y, w) {
  if (reduced()) return false; const L = livePose(d); if (!L.im || !L.R) return false; const base = duckImg(d) || L.im, k = w / sw, bx = L.R.u === 1000 ? L.R.ax : base.width / 2, by = L.R.u === 1000 ? L.R.fy : 718;
  c.save(); c.translate(x + (bx - sx) * k, y + (by - sy) * k); const ok = drawRig(c, L.im, L.R, L.m, k); c.restore(); return ok;
}
/** r20: the two ducks that live inside the page layout (title, result) act on a canvas of their own; the box keeps the old layout rules */
function drawDuckBox(sel, d) {
  const el = $(sel), cvs = el && el.firstElementChild; if (!cvs || !d || !el.offsetWidth) return; const W = el.offsetWidth, H = el.offsetHeight, q = Math.min(3, G.s * G.dpr), cw = Math.round(W * 1.9 * q), ch = Math.round(H * 1.3 * q);
  if (cvs.width !== cw || cvs.height !== ch) { cvs.width = cw; cvs.height = ch; }
  const c = cvs.getContext("2d"), im = duckImg(d); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cw, ch); if (!im) return; c.setTransform(q, 0, 0, q, 0, 0);
  d.x = W * 0.95; d.y = H * 1.22; d.scale = Math.min(H * 0.97, (W * im.height) / im.width) / DUCK_H; d.entrance = 1; drawDuckS(c, d);
}
const greet = (d) => { if (d && d.actor) { play(d.actor, "wave"); talk(d.actor, 1.4); } };
function drawDuckS(c, d, shadow = true) {
  // waddle bob while walking, slow idle breathing otherwise; hop arc on happy
  // v5c push2: idle breathing is squash-only (feet stay planted); only walking/hops lift the body
  // Breathing changes the silhouette around planted feet; walking and happy hops use smooth arcs.
  const rm = reduced(), bob = !rm && d.walking ? Math.abs(Math.sin(d.walk)) * 8 : 0;
  const hopY = !rm && d.hop > 0 ? Math.sin((1 - d.hop / 0.45) * Math.PI) * 26 : 0;
  // fake blink = tiny vertical squash; quack = flap spring drives a quick stretch + wiggle
  const sq = rm ? 0 : d.sq + (d.walking || rm ? 0 : Math.sin(d.t * TAU / 3.1) * 0.026) + d.blink * 0.018 - d.flap * 0.006 + (d.mood === "meh" ? 0.02 : 0);
  if (d.peek) { if (!d.away) drawChefBadge(c, d, bob + hopY); return; }
  drawDuckSprite(c, duckImg(d), {
    x: d.x + (rm ? 0 : (1 - easeInOutCubic(d.entrance ?? 1)) * 34), y: d.y, h: duckH(d), lift: bob + hopY, sq: rm ? 0 : clamp(d.sq - d.flap * 0.006, -0.075, 0.075), shadow, paint: livePaint(d), hat: d.look.sprite === "chef" ? hatImg() : null,
    tilt: rm ? 0 : d.tilt + Math.sin(d.t * 5) * d.mouth * .008 + (d.walking ? 0 : Math.sin(d.t * 1.05) * .0045) + (d.mood === "meh" ? -.015 : 0),
  });
}
// polish-1202: the corner chef is a clean, intentional bust in a round wooden frame (no figure cut at the thighs by the screen edge
// or half-hidden behind a panel). Sits just above the bottom safe area in the peek's corner; bobs a touch on a happy hop.
const BADGE_R = 44;
function drawChefBadge(c, d, lift = 0) {
  const art = duckImg(d); if (!art) return;
  const R = G.wide ? BADGE_R : 40, left = d.x < 195, cx = G.wide ? (left ? G.wx0 + R : G.wx1 - R) : left ? R + 10 : 390 - R - 10, // r14: slimmer phone badge — never touches the centred Let's-cook button
    cy = G.H - G.sb - R - 16 - lift * 0.5;
  c.save();
  c.shadowColor = "rgba(60,25,10,.35)"; c.shadowBlur = 8; c.shadowOffsetY = 3;
  c.beginPath(); c.arc(cx, cy, R + 4, 0, TAU); c.fillStyle = "#8A5A3A"; c.fill();
  c.shadowColor = "transparent";
  const gr = c.createRadialGradient(cx, cy - R * 0.3, R * 0.2, cx, cy, R); gr.addColorStop(0, "#FFF6E4"); gr.addColorStop(1, "#F1D9B4");
  c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fillStyle = gr; c.fill();
  c.clip();
  const W = art.width, H = art.height, hb = heroDuck() && duckBust(heroDuck(), art), sw = hb ? hb.w : W * 0.84, sh = sw * 1.08, sx = hb ? hb.x : (W - sw) / 2, sy = hb ? hb.y : 0; // hat tip to shoulders
  const k = 1.86 * R / sw, sq = 1 + (d.sq || 0) * 0.5;
  c.translate(cx, cy + R + 2); c.scale(1 / sq, sq);
  if (!liveCrop(c, d, sx, sy, sw, -sw * k / 2, -2 * R + 3, sw * k)) c.drawImage(art, sx, sy, sw, sh, -sw * k / 2, -2 * R + 3, sw * k, sh * k);
  c.restore();
  c.save(); c.beginPath(); c.arc(cx, cy, R + 0.5, 0, TAU); c.lineWidth = 2; c.strokeStyle = "#5A3A2E"; c.stroke();
  c.beginPath(); c.arc(cx, cy, R + 4, 0, TAU); c.lineWidth = 1.5; c.strokeStyle = "#5A3A2E"; c.stroke();
  c.beginPath(); c.arc(cx, cy, R - 2.5, Math.PI * 1.1, Math.PI * 1.6); c.lineWidth = 2; c.strokeStyle = "rgba(255,250,236,.7)"; c.stroke();
  c.restore();
}
function quackDuck(d, happy = true) {
  d.mouth = 1; d.sqv += happy ? -3.5 : -1.5; d.flapV += happy ? 9 : 3;
  if (happy) greet(d); else talk(d.actor, 0.8);
  if (d.look.sprite === "human") { d.mouth = 0; d.flapV *= 0.4; audio.plink(happy ? 1.15 : 0.9); return; } // the human chef doesn't quack
  audio.quack(d.look.pitch || 1, happy);
}
// ── v6 creator: the layered human chef (style B). One base body + layers drawn in this order on a shared canvas:
// body (skin-tinted) → top → bottom → shoes → hair → hat → held item. The hair is clipped above the hat's crown so hats
// always sit OVER the hair (hair art itself never contains a hat). Any missing layer is simply skipped (never a broken
// composite); a missing look piece falls back to the free defaults and is fetched in the background.
// r24: the chef is whoever the player chose. HUMAN reads the save, so every scene that holds it follows a change at once; a duck whose art is not here (yet) is drawn as the girl.
const heroDuck = () => { const k = heroDef(save.hero).sprite; return k && IMG[k + "-neutral"] ? k : null; };
const heroBody = (id = save.hero) => { const b = heroDef(id).body; return b && IMG[b] ? b : "chef/l-body"; };
const HUMAN = { get sprite() { return heroDuck() || "human"; }, get pitch() { return heroDef(save.hero).pitch; } };
const loadHero = (id) => loadLazy(heroKeys(id));
/** head and shoulders of a duck chef in art pixels: { x, y, w }. The canvas is empty above a duck without a tall hat, so it starts at the first painted row (found once per picture) and ends a fixed way below the eyes. */
const topRow = new Map();
function duckBust(k, im) {
  if (!topRow.has(im)) { let y = 0; try { const c = makeCanvas(im.width >> 2, im.height >> 2), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height).data; let i = 3; while (i < d.length && d[i] < 40) i += 4; y = Math.floor(i / 4 / c.width) * 4; } catch (e) { /* keep the canvas top */ } topRow.set(im, y); }
  const R = rigFor(k + "-neutral"), e = R && R.e, ey = e ? (e[0][1] + e[1][1]) / 2 : im.height * 0.36, ex = ((e ? (e[0][0] + e[1][0]) / 2 : im.width / 2) + im.width / 2) / 2, y = topRow.get(im) - 14, w = (ey + 225 - y) / 1.2; return { x: ex - w / 2, y, w };
}
// polish-1202: corner peeks (order / oven / serve / level end) use the player's layered chef. The art is 550×1000 with the body
// spanning ±0.195·h around the centre; the peek shows the top `show` part (head, torso, held item) with nothing cut at the side.
const PEEK_S = 1.25, PEEK_HALF = 0.2 * DUCK_H * PEEK_S;
function chefPeek(side, s = PEEK_S, show = 0.5) {
  const d = makeDuck(HUMAN, 0, 0, s); d.peek = { side, s, show }; placePeek(d); return d;
}
function placePeek(d) { // on desktop windows the chef avatar always sits in the same (bottom-right) corner
  const { side, s, show } = d.peek, h = DUCK_H * s, half = 0.2 * h;
  d.x = side === "L" && !G.wide ? half + 4 : 390 - half - 4; d.y = G.H - G.sb + h * (1 - show);
}
const SKIN_BASE = [236, 176, 121]; // mean skin colour of the body layer (measured on chef/l-skinmask)
const LAYER_ORDER = ["bottom", "top", "shoes", "hair", "hat", "acc"]; // polish-1202: tops overlap bottoms
let chefArtCache = {}, chefLayerAsked = {};
const layerKey = (it) => it && it.layer ? "chef/l-" + it.layer : null;
function lookLayerKeys(look) { return LAYER_ORDER.map((k) => layerKey(lookItem(look[k]))).filter(Boolean); }
function wantLayers(look) { // fetch what is missing once; rebuild the sprites when it arrives
  const need = lookLayerKeys(look).filter((k) => !IMG[k] && !chefLayerAsked[k]);
  if (!need.length) return;
  need.forEach((k) => { chefLayerAsked[k] = 1; });
  loadLazy(need).then(() => { chefArtCache = {}; chefHeadKey = ""; });
}
// ── v6 stage 2: colour variants. 3 per piece + the original, computed from the art itself (no extra files): the piece's main hue is
// rotated onto a target hue; near-white / grey pieces (toque, cream tee, sneakers) are tinted instead; outlines stay brown. Hair uses
// natural-ish shades (honey, black, pastel pink). Cached per image + variant.
const TARGET_HUES = [338, 205, 155, 268, 46, 18];
// polish-1202: variants recolour only the piece's main fabric (or main hair) by multiplying a target colour onto the art's own
// luminance; outlines, alpha and accent prints are untouched (no hue rotation, no white→clear, no fringe).
const HAIR_VARS = [{ t: [196, 140, 74], sw: "#C48C4A" }, { t: [70, 50, 42], sw: "#46322A" }, { t: [238, 164, 182], sw: "#EEA4B6" }];
const hueDiff = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
function rgb2hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let h = 0, s = 0;
  if (d > 0) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; } return [h, s, l]; }
function hsl2rgb(h, s, l) { h = ((h % 360) + 360) % 360; const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2; let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; } else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; } return [(r + m) * 255, (g + m) * 255, (b + m) * 255]; }
const anaCache = new WeakMap(), varCache = {};
function analyze(img) { // dominant hue (alpha/saturation weighted, outlines + near-white ignored)
  if (anaCache.has(img)) return anaCache.get(img);
  const sw = 96, sh = Math.max(8, Math.round((96 * img.height) / img.width)), c = makeCanvas(sw, sh), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, sw, sh);
  let out = { hue: 0, neutral: true, avg: [200, 170, 130] };
  try {
    const d = g.getImageData(0, 0, sw, sh).data; let vx = 0, vy = 0, wsum = 0, n = 0, chroma = 0; const sum = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 200) continue; const [h, s, l] = rgb2hsl(d[i], d[i + 1], d[i + 2]); if (l < 0.3) continue; n++; sum[0] += d[i]; sum[1] += d[i + 1]; sum[2] += d[i + 2];
      if (s > 0.3 && l < 0.88) { chroma++; vx += Math.cos((h * Math.PI) / 180) * s; vy += Math.sin((h * Math.PI) / 180) * s; wsum += s; }
    }
    if (n) out = { hue: wsum ? ((Math.atan2(vy, vx) * 180) / Math.PI + 360) % 360 : 0, neutral: chroma / n < 0.2, avg: sum.map((v) => v / n) };
  } catch (e) { /* tainted (file://) → treated as neutral */ }
  anaCache.set(img, out); return out;
}
const hashStr = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); };
// polish-1202 A: tints that can't look clean are dropped (multi-colour prints, white jackets, very dark or heavily textured cloth)
const NO_VAR = new Set(["c-top-jacket", "c-top-pizza", "c-top-lotus", "c-top-street", "c-top-sailor", "c-bottom-sailor", "c-bottom-track"]);
function variantsFor(it, img) { // 3 variants for a piece: [{t:[r,g,b], sw}]
  if (!it || !it.layer || !img || NO_VAR.has(it.id)) return [];
  if (it.kind === "c-hair") return HAIR_VARS;
  const a = analyze(img), out = [], st = hashStr(it.id) % TARGET_HUES.length;
  for (let k = 0; k < TARGET_HUES.length && out.length < 3; k++) { const th = TARGET_HUES[(st + k) % TARGET_HUES.length]; if (a.neutral || hueDiff(th, a.hue) >= 55) out.push(th); }
  return out.map((th) => { const t = a.neutral ? hsl2rgb(th, 0.62, 0.8) : hsl2rgb(th, 0.5, 0.6); return { t, sw: `rgb(${t.map(Math.round).join(",")})` }; });
}
// polish-1203: the recolor works on the piece's FABRIC only and leaves the painted outline alone. The old mask recoloured every outline
// pixel lighter than L .30, so the half-lit side of the brown outline turned dark blue/green/purple while the rest stayed brown (ragged,
// two-tone, fringed edge) and anti-aliased rim pixels came out as a mix of tinted and untinted. Now every pixel near the silhouette is
// UNMIXED: P = (1-k)·fabric + k·ink, where fabric = the local fabric colour just inside the rim (normalised blur of the interior) and
// ink = the piece's own outline colour. The fabric part is tinted, the ink part is kept as painted → one clean brown outline in every colour.
const rimBlur = (src, W, H, r) => { // separable box blur (running sum), r px
  const tmp = new Float32Array(src.length), out = new Float32Array(src.length), n = 2 * r + 1;
  for (let y = 0; y < H; y++) { const o = y * W; let a = 0; for (let x = -r; x <= r; x++) a += src[o + Math.min(W - 1, Math.max(0, x))];
    for (let x = 0; x < W; x++) { tmp[o + x] = a / n; a += src[o + Math.min(W - 1, x + r + 1)] - src[o + Math.max(0, x - r)]; } }
  for (let x = 0; x < W; x++) { let a = 0; for (let y = -r; y <= r; y++) a += tmp[Math.min(H - 1, Math.max(0, y)) * W + x];
    for (let y = 0; y < H; y++) { out[y * W + x] = a / n; a += tmp[Math.min(H - 1, y + r + 1) * W + x] - tmp[Math.max(0, y - r) * W + x]; } }
  return out;
};
function edgeDist(inside, W, H) { // chamfer distance (px) from each inside pixel to the nearest outside pixel (0 outside)
  const d = new Float32Array(inside.length), INF = 1e5, A = 1, B = 1.4142;
  for (let i = 0; i < d.length; i++) d[i] = inside[i] ? INF : 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!d[i]) continue; let v = d[i];
    v = Math.min(v, (x > 0 ? d[i - 1] : 0) + A, (y > 0 ? d[i - W] : 0) + A, (x > 0 && y > 0 ? d[i - W - 1] : 0) + B, (x < W - 1 && y > 0 ? d[i - W + 1] : 0) + B); d[i] = v; }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (!d[i]) continue; let v = d[i];
    v = Math.min(v, (x < W - 1 ? d[i + 1] : 0) + A, (y < H - 1 ? d[i + W] : 0) + A, (x < W - 1 && y < H - 1 ? d[i + W + 1] : 0) + B, (x > 0 && y < H - 1 ? d[i + W - 1] : 0) + B); d[i] = v; }
  return d;
}
const OUTLINE_BROWN = [114, 60, 26]; // the painted outline colour shared by every piece (measured: starter tee, chef toque, khaki shorts …)
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function recolored(it, v, img, k) { // → drawable (the original image when v === 0)
  if (!img || !v) return img;
  const ck = k + "~" + v; if (varCache[ck]) return varCache[ck];
  const sp = variantsFor(it, img)[v - 1]; if (!sp) return img;
  try {
    const c = makeCanvas(img.width, img.height), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0);
    const id = g.getImageData(0, 0, c.width, c.height), d = id.data, hair = it.kind === "c-hair", a = analyze(img), N = d.length / 4, W = c.width, H = c.height;
    const lum = new Float32Array(N), wt = new Float32Array(N); let ls = 0, ws = 0;
    for (let p = 0, i = 0; p < N; p++, i += 4) {
      if (d[i + 3] === 0) continue;
      const L = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255, [h, s] = rgb2hsl(d[i], d[i + 1], d[i + 2]);
      let line = hair ? Math.min(1, Math.max(0, (0.16 - L) / 0.08)) : Math.min(1, Math.max(0, (0.3 - L) / 0.12));
      if (line && !hair) line *= 1 - sstep(8, 14, hueDiff(h, 24)); // dark folds/shadows of red, blue … cloth are fabric (tinted), only the brown ink stays as painted
      const sel = hair ? 1 : a.neutral ? 1 - Math.min(1, Math.max(0, (s - 0.22) / 0.18)) : Math.min(1, Math.max(0, (s - 0.12) / 0.12)) * (1 - Math.min(1, Math.max(0, (hueDiff(h, a.hue) - 28) / 18)));
      lum[p] = L; wt[p] = sel * (1 - line); if (wt[p] > 0.5 && d[i + 3] > 200) { ls += L; ws++; }
    }
    const mean = ws ? ls / ws : 0.6, T = sp.t;
    let rimTf = () => null;
    const shade = (L) => { const sh = L / mean; return [0, 1, 2].map((j) => { let v2 = T[j] * sh; if (sh > 1) v2 = T[j] + (255 - T[j]) * Math.min(0.55, (sh - 1) * 0.9); return Math.min(255, v2); }); }; // highlights lift towards white but never blow out (thin light slivers, stitching on dark cloth)
    // rim unmixing (not for hair: its outline is the hair itself)
    const ink = OUTLINE_BROWN; let rimK = null, rimF = null, rimOn = null;
    const Wz = Math.max(3, Math.round(H * 0.009)); // rim zone (px): ≈ 2.5× the painted outline's thickness
    if (!hair) {
      // the pass runs on the piece's bounding box only (the art canvases are mostly empty)
      let x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const R = Math.max(2, Wz), pad = R + 3; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W - 1, x1 + pad); y1 = Math.min(H - 1, y1 + pad);
      const sw = x1 - x0 + 1, sh = y1 - y0 + 1, M = sw * sh;
      rimK = new Float32Array(N); rimF = new Float32Array(N * 3); rimOn = new Uint8Array(N);
      rimTf = (p) => shade((rimF[p * 3] * 0.3 + rimF[p * 3 + 1] * 0.59 + rimF[p * 3 + 2] * 0.11) / 255);
      if (x1 >= x0 && y1 >= y0) {
        const idx = (q) => ((y0 + ((q / sw) | 0)) * W + x0 + (q % sw)); // sub index → full pixel index
        const ins = new Uint8Array(M); for (let q = 0; q < M; q++) ins[q] = d[idx(q) * 4 + 3] > 128 ? 1 : 0;
        const de = edgeDist(ins, sw, sh);
        const fr = new Float32Array(M), fg = new Float32Array(M), fb = new Float32Array(M), fw = new Float32Array(M);
        for (let q = 0; q < M; q++) { const p = idx(q), i = p * 4; if (ins[q] && de[q] > Wz && wt[p] > 0.5 && d[i + 3] > 200) { fr[q] = d[i]; fg[q] = d[i + 1]; fb[q] = d[i + 2]; fw[q] = 1; } }
        const br = rimBlur(fr, sw, sh, R), bg = rimBlur(fg, sw, sh, R), bb = rimBlur(fb, sw, sh, R), bw = rimBlur(fw, sw, sh, R);
        const reach = Wz + 2, kb = Math.max(0.8, Wz * 0.22); // pixels within kb px of the edge are always outline
        for (let q = 0; q < M; q++) {
          const p = idx(q), i = p * 4;
          if (!ins[q]) { if (d[i + 3]) { rimK[p] = 1; rimF[p * 3] = ink[0]; rimF[p * 3 + 1] = ink[1]; rimF[p * 3 + 2] = ink[2]; } continue; } // anti-aliased outer rim = outline
          if (de[q] > reach) continue;
          if (bw[q] < 0.02) { // thin parts (straps, laces, slivers): no fabric reference nearby → outline = what is dark, the rest is fabric tinted by its own light
            const Lp0 = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255; rimOn[p] = 1; rimK[p] = 1 - sstep(0.3, 0.46, Lp0); rimF[p * 3] = d[i]; rimF[p * 3 + 1] = d[i + 1]; rimF[p * 3 + 2] = d[i + 2]; continue; }
          rimOn[p] = 1;
          const F = [br[q] / bw[q], bg[q] / bw[q], bb[q] / bw[q]], u = [F[0] - ink[0], F[1] - ink[1], F[2] - ink[2]], uu = u[0] * u[0] + u[1] * u[1] + u[2] * u[2];
          let kk = 0;
          if (uu > 1600) { const kp = ((F[0] - d[i]) * u[0] + (F[1] - d[i + 1]) * u[1] + (F[2] - d[i + 2]) * u[2]) / uu; kk = Math.min(1, Math.max(0, (kp - 0.12) / 0.7)); }
          const Lf = (F[0] * 0.3 + F[1] * 0.59 + F[2] * 0.11) / 255, Lp = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
          kk = Math.max(kk, (1 - sstep(kb, kb + 1.6, de[q])) * sstep(0.02, 0.12, Lf - Lp)); // the outermost px count as outline only if darker than the fabric
          kk *= 1 - sstep(Wz, reach, de[q]); // eases into the interior path
          rimK[p] = kk; rimF[p * 3] = F[0]; rimF[p * 3 + 1] = F[1]; rimF[p * 3 + 2] = F[2];
        }
      }
    }
    for (let p = 0, i = 0; p < N; p++, i += 4) {
      const kk = rimK ? rimK[p] : 0; let w = wt[p];
      if (rimK && rimOn[p] && kk < 1) w = Math.max(w, (1 - kk) * sstep(mean * 0.85, mean, lum[p])); // near-white highlights beside the outline are fabric too (no cream specks)
      if (!w && !kk) continue;
      const tt = w ? shade(lum[p]) : null;
      for (let j = 0; j < 3; j++) {
        const std = w ? d[i + j] * (1 - w) + tt[j] * w : d[i + j];
        if (!kk) { d[i + j] = std; continue; }
        const tf = rimTf(p), lp = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255, inkv = Math.min(255, ink[j] * Math.min(1.2, Math.max(0.9, lp / 0.27))), // the outline keeps a little of its painted wobble
          rim = tf[j] * (1 - kk) + inkv * kk, m = sstep(0, 0.25, kk);
        d[i + j] = std * (1 - m) + rim * m;
      }
    }
    g.putImageData(id, 0, 0); return (varCache[ck] = c);
  } catch (e) { return img; }
}
function chefArt(look, toolHat = null, hero = save.hero) {
  const bodyK = heroBody(hero), body = IMG[bodyK]; if (!body) return null;
  wantLayers(look);
  const skin = SKINS[look.skin] ? look.skin : 2;
  const cols = look.col || {};
  const keys = LAYER_ORDER.map((s) => { const k = layerKey(lookItem(look[s])); return k && IMG[k] ? k : "-"; });
  const tool = toolHat && toolHat !== "hat-classic" ? shopItem(toolHat) : null;
  if (tool && IMG[tool.img]) {
    const tk = "chef/tool-" + toolHat;
    if (!IMG[tk]) { const c = makeCanvas(body.width, body.height), g = c.getContext("2d"), im = IMG[tool.img];
      const h = 174, w = h * im.width / im.height;
      g.drawImage(im, 267 - w / 2, 174 - h, w, h); IMG[tk] = c; }
    keys[4] = tk;
  }
  const key = bodyK + "|" + skin + "|" + keys.map((k, i) => (k !== "-" && cols[LAYER_ORDER[i]] > 0 ? k + "~" + cols[LAYER_ORDER[i]] : k)).join("|"); if (chefArtCache[key]) return chefArtCache[key];
  const srcs = keys.map((k, i) => (k === "-" ? null : k.startsWith("chef/tool-") ? IMG[k] : recolored(lookItem(look[LAYER_ORDER[i]]), cols[LAYER_ORDER[i]] | 0, IMG[k], k)));
  const W = body.width, H = body.height;
  const c = makeCanvas(W, H), g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(body, 0, 0, W, H);
  const to = SKINS[skin].to, mask = IMG[(bodyK !== "chef/l-body" && heroDef(hero).mask) || "chef/l-skinmask"] || IMG["chef/l-skinmask"];
  if (to && mask) {
    try {
      const mc = makeCanvas(W, H), mg = mc.getContext("2d", { willReadFrequently: true }); mg.drawImage(mask, 0, 0, W, H);
      const md = mg.getImageData(0, 0, W, H).data, id = g.getImageData(0, 0, W, H), d = id.data;
      // polish-1202: luminance-preserving skin tint (line art + shading kept); blush/redness damped on darker tones
      const W3 = [0.3, 0.59, 0.11], bl = SKIN_BASE[0] * W3[0] + SKIN_BASE[1] * W3[1] + SKIN_BASE[2] * W3[2], kd = skin >= 3 ? 0.45 : 0.6;
      for (let i = 0; i < d.length; i += 4) {
        const m = md[i + 3] / 255; if (m <= 0) continue;
        const lr0 = (d[i] * W3[0] + d[i + 1] * W3[1] + d[i + 2] * W3[2]) / bl, lr = lr0 > 1 ? 1 + (lr0 - 1) * 0.45 : lr0; // highlights compressed: light tones never blow out to white
        for (let j = 0; j < 3; j++) {
          let dv = (d[i + j] / SKIN_BASE[j] - lr0) * kd;
          if (skin >= 3) dv = j === 0 ? dv * 1.3 : j === 1 ? dv * 0.6 : Math.min(dv, 0) * 0.5; // blush on deep tones stays a warm rosy brown (never mauve)
          const t = Math.min(255, to[j] * (lr + dv)); d[i + j] = d[i + j] * (1 - m) + t * m;
        }
      }
      g.putImageData(id, 0, 0);
    } catch (e) { /* tainted canvas (file://): keep the painted skin */ }
  }
  // r20: the same layers kept apart for the arms (low = body + clothes, high = hair + hat, acc = held item)
  const parts = { low: makeCanvas(W, H), high: makeCanvas(W, H), acc: null, under: null }, lowG = parts.low.getContext("2d"), highG = parts.high.getContext("2d");
  const keep = (im, i) => { const s = LAYER_ORDER[i]; if (s === "acc") { parts.acc = makeCanvas(W, H); parts.acc.getContext("2d").drawImage(im, 0, 0, W, H); } else (s === "hair" || s === "hat" ? highG : lowG).drawImage(im, 0, 0, W, H); };
  const draw = (k, i) => { const im = srcs[i]; if (im) { g.drawImage(im, 0, 0, W, H); keep(im, i); } };
  const hatK = keys[4], hairK = keys[3], shoeI = LAYER_ORDER.indexOf("shoes"), shoeK = keys[shoeI];
  if (shoeK !== "-" && !/sandal/.test(shoeK)) { // polish-1202: bare toes never poke out of a shoe
    try {
      const sh = srcs[shoeI], yr = shoeRows(sh, W, H);
      if (yr) { const mc = makeCanvas(W, H), mg = mc.getContext("2d"); mg.fillRect(0, Math.round(yr[0] + (yr[1] - yr[0]) * 0.38), W, H); mg.globalCompositeOperation = "destination-out"; mg.drawImage(sh, 0, 0, W, H);
        g.globalCompositeOperation = "destination-out"; g.drawImage(mc, 0, 0); g.globalCompositeOperation = "source-over"; }
    } catch (e) { /* ignore */ }
  }
  let under = null, overHat = null; lowG.drawImage(c, 0, 0);
  keys.forEach((k, i) => {
    if (k === "-") return;
    if (LAYER_ORDER[i] === "hair" && /straw/.test(hatK)) { // r20: the wide brim sits behind the face; the hair beside it belongs in front of the brim, starting right under its front edge
      try { const hc = makeCanvas(W, H), hg = hc.getContext("2d", { willReadFrequently: true }); hg.drawImage(IMG[hatK], 0, 0, W, H); const hd = hg.getImageData(0, 0, W, 320).data, edge = new Float32Array(W).fill(-1);
        for (let x = 0; x < W; x++) { let on = false; for (let y = 40; y < 300; y++) { const o = hd[(y * W + x) * 4 + 3] > 60; if (o) on = true; else if (on) { if (y > 120 && y < 230) edge[x] = y; break; } } }
        let l = -1, r = -1; for (let x = 273; x >= 0 && edge[x] > 0; x--) l = x; for (let x = 273; x < W && edge[x] > 0; x++) r = x;
        if (l >= 0) { const fc = makeCanvas(W, H), fg = fc.getContext("2d"); fg.drawImage(srcs[i], 0, 0, W, H); fg.globalCompositeOperation = "destination-out"; fg.beginPath(); fg.moveTo(0, 0); fg.lineTo(W, 0); fg.lineTo(W, edge[r] + 6); for (let x = r; x >= l; x -= 3) fg.lineTo(x, edge[x] - 3); fg.lineTo(0, edge[l] + 6); fg.closePath(); fg.fill(); overHat = fc; return; }
      } catch (e) { /* fall through to the plain cut */ }
    }
    if (LAYER_ORDER[i] === "hair" && hatK !== "-" && !/bandana/.test(hatK) && !/afro/.test(k)) { // a big afro keeps its full volume: the hat sits in it (no notch) // hair under a hat: nothing of it above the hat's crown line
      const hc = makeCanvas(W, H), hg = hc.getContext("2d", { willReadFrequently: true }); hg.drawImage(srcs[i], 0, 0, W, H);
      try {
        const hd = (() => { const t = makeCanvas(W, H), tg = t.getContext("2d", { willReadFrequently: true }); tg.drawImage(IMG[hatK], 0, 0, W, H); return tg.getImageData(0, 0, W, H).data; })();
        // polish-1202: soft, shaped cut — the clear depth follows the hat's crown and eases out past its sides over T px
        // (no rectangular notch through big hair like the afro puffs), with a feathered edge F px tall
        const top = new Float32Array(W).fill(-1), YM = Math.round(H * 0.6);
        for (let x = 0; x < W; x++) for (let y = 0; y < YM; y++) if (hd[(y * W + x) * 4 + 3] > 40) { top[x] = y + 2; break; }
        let x0 = -1, x1 = -1; for (let x = 0; x < W; x++) if (top[x] > 0) { if (x0 < 0) x0 = x; x1 = x; }
        if (x0 >= 0) {
          const T = /pony/.test(k) ? 1 : (x1 - x0) * 0.22, F = 7, depth = new Float32Array(W);
          for (let x = 0; x < W; x++) {
            if (/pony/.test(k) && x > 310) { const u = Math.min(1, (x - 310) / 48); depth[x] = 122 * (1 - Math.sqrt(1 - (1 - u) ** 2)); continue; } // r20: a ponytail keeps its root and swings out from behind the hat
            if (top[x] > 0) depth[x] = top[x];
            else { const d = x < x0 ? x0 - x : x > x1 ? x - x1 : 0, e = x < x0 ? top[x0] : top[x1]; depth[x] = d && d < T ? e * Math.sqrt(1 - (d / T) ** 2) * (1 - d / T * 0.35) : 0; }
          }
          const id = hg.getImageData(0, 0, W, YM), d = id.data, cut = new Uint8Array(W * YM);
          for (let x = 0; x < W; x++) { const D = depth[x]; if (D <= 0) continue; const y1 = Math.min(YM, Math.ceil(D + F));
            for (let y = 0; y < y1; y++) { const k = Math.min(1, Math.max(0, (D - y) / F + 0.5)); if (k > 0) { const q = y * W + x; if (d[q * 4 + 3] >= 30) cut[q] = 1; d[q * 4 + 3] *= 1 - k;
              if (k < 1) { const f = 1 - 0.5 * (1 - Math.abs(2 * k - 1)); d[q * 4] *= f; d[q * 4 + 1] *= f * 0.92; d[q * 4 + 2] *= f * 0.85; } } } } // inked cut edge (matches the pencil outline)
          // no floating slivers: small hair islands left by the cut (bun tips, stray strands) are dropped
          const N = W * YM, lab = new Int32Array(N).fill(-1), sizes = [], touched = [], stack = []; let big = 0;
          for (let p0 = 0; p0 < N; p0++) { if (lab[p0] >= 0 || d[p0 * 4 + 3] < 30) continue; const id0 = sizes.length; let n = 0, t = 0; lab[p0] = id0; stack.push(p0);
            while (stack.length) { const q = stack.pop(); n++; if (cut[q]) t = 1; const qx = q % W, qy = (q - qx) / W;
              for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = qx + dx, ny = qy + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= YM) continue; const r = ny * W + nx; if (cut[r]) t = 1; if (lab[r] < 0 && d[r * 4 + 3] >= 30) { lab[r] = id0; stack.push(r); } } }
            sizes.push(n); touched.push(t); big = Math.max(big, n); }
          // a cut-off island (touched by the cut, not reaching down into the visible hair, small) is dropped with its faint fringe
          const reach = new Uint8Array(sizes.length); for (let x = 0; x < W; x++) { const l = lab[(YM - 1) * W + x]; if (l >= 0) reach[l] = 1; }
          const drop = sizes.map((n, l) => !/pony/.test(k) && touched[l] && !reach[l] && n < big * 0.3);
          if (drop.some(Boolean)) for (let p0 = 0; p0 < N; p0++) { const l = lab[p0];
            if (l >= 0) { if (drop[l]) d[p0 * 4 + 3] = 0; }
            else if (d[p0 * 4 + 3] > 0) { const qx = p0 % W, qy = (p0 - qx) / W; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const nx = qx + dx, ny = qy + dy; if (nx >= 0 && ny >= 0 && nx < W && ny < YM) { const m = lab[ny * W + nx]; if (m >= 0 && drop[m]) { d[p0 * 4 + 3] = 0; dy = 9; break; } } } } }
          hg.putImageData(id, 0, 0);
          if (/bun/.test(k)) { // polish-1202: a bun / tail under a hat peeks out below the brim (behind the head) instead of vanishing
            const oc = makeCanvas(W, YM), og = oc.getContext("2d", { willReadFrequently: true }); og.drawImage(srcs[i], 0, 0, W, H);
            const od = og.getImageData(0, 0, W, YM), o = od.data;
            let hx0 = W, hx1 = -1; for (let y = 0; y < YM; y++) for (let x = 0; x < W; x++) if (o[(y * W + x) * 4 + 3] > 30) { if (x < hx0) hx0 = x; if (x > hx1) hx1 = x; }
            const bun = /bun/.test(k), cx = bun ? (hx0 + hx1) / 2 : (x0 + x1) / 2, hw = bun ? (hx1 - hx0) * 0.22 : (x1 - x0) * 0.2, keep = new Uint8Array(W * YM); let dyAll = 0, any = false;
            const brimAt = (xa, xb) => { let m = 0; for (let x = Math.max(0, xa); x <= Math.min(W - 1, xb); x++) for (let y = YM - 1; y >= 0; y--) if (hd[(y * W + x) * 4 + 3] > 40) { m = Math.max(m, y); break; } return m; };
            for (const side of [-1, 1]) { // each bun / the tail separately
              let c0 = YM, c1 = -1, n = 0, nc = 0, a0 = W, a1 = -1;
              for (let y = 0; y < YM; y++) for (let x = 0; x < W; x++) { if ((x - cx) * side <= hw) continue; const q = (y * W + x) * 4; if (o[q + 3] <= 30) continue;
                if (d[q + 3] < o[q + 3] * 0.5) { nc++; if (y < c0) c0 = y; if (y > c1) c1 = y; if (x < a0) a0 = x; if (x > a1) a1 = x; } }
              if (c1 - c0 < 8) continue;
              if (bun) { // the whole bun (from its top down to the lowest cut row) moves below the brim; its leftover wedges leave the hair
                let b0 = YM; for (let y = 0; y <= c1; y++) for (let x = 0; x < W; x++) if ((x - cx) * side > hw && o[(y * W + x) * 4 + 3] > 30) { b0 = Math.min(b0, y); n++; }
                if (nc < Math.max(120, n * 0.03)) continue; // untouched by the hat: leave it as drawn (any real cut moves the whole bun — no flat-topped buns)
                // the bun's own bottom: rows below its widest point until it necks in (side hair below is not the bun)
                let mw = 0, my = b0, bEnd = c1;
                for (let y = b0; y < YM; y++) { let w = 0; for (let x = 0; x < W; x++) if ((x - cx) * side > hw && o[(y * W + x) * 4 + 3] > 30) w++;
                  if (w > mw) { mw = w; my = y; } else if (y > my && w < mw * 0.55) { bEnd = Math.max(c1, y); break; } }
                let sx = 0, sn = 0; for (let x = 0; x < W; x++) if ((x - cx) * side > hw && o[(my * W + x) * 4 + 3] > 30) { sx += x; sn++; }
                const bR = mw * 0.56, bcx = sn ? sx / sn : cx + side * (hw + mw / 2), bcy = b0 + mw * 0.5; // the round bun itself (no strand hanging off it)
                for (let y = 0; y <= Math.max(c1 + 2, bEnd) && y < YM; y++) for (let x = 0; x < W; x++) if ((x - cx) * side > hw) { const q = y * W + x; if (y < bEnd - 1 || y <= c1 + 2) { if (o[q * 4 + 3] > 30 && y < bEnd - 1 && (x - bcx) ** 2 + (y - bcy) ** 2 < bR * bR) keep[q] = 1; d[q * 4 + 3] = 0; } }
                c1 = bEnd;
                const br = brimAt(a0 - 10, a1 + 10); dyAll = Math.max(dyAll, br - b0 - (c1 - b0) * 0.55); any = true;
              } else { // the tail: only its cut top slides down under the brim
                for (let y = c0; y <= c1; y++) for (let x = 0; x < W; x++) if ((x - cx) * side > hw) { const q = y * W + x; if (o[q * 4 + 3] > 30 && d[q * 4 + 3] < o[q * 4 + 3] * 0.5) keep[q] = 1; }
                const br = brimAt(a0, a1); dyAll = Math.max(dyAll, br - c0 - (c1 - c0) * 0.45); any = true; }
            }
            if (any && bun) { // leftover locks the bun move cut loose (a stub under the ear) leave the hair too
              const lb = new Int32Array(W * YM).fill(-1), sz = [], st = []; let mx = 0;
              for (let p0 = 0; p0 < W * YM; p0++) { if (d[p0 * 4 + 3] < 30 || lb[p0] >= 0) continue; const l = sz.length; let n = 0; lb[p0] = l; st.push(p0);
                while (st.length) { const q = st.pop(); n++; const qx = q % W, qy = (q - qx) / W;
                  for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = qx + ax, ny = qy + ay; if (nx < 0 || ny < 0 || nx >= W || ny >= YM) continue; const r = ny * W + nx; if (d[r * 4 + 3] >= 30 && lb[r] < 0) { lb[r] = l; st.push(r); } } }
                sz.push(n); mx = Math.max(mx, n); }
              const reach = new Uint8Array(sz.length); for (let x = 0; x < W; x++) { const l = lb[(YM - 1) * W + x]; if (l >= 0) reach[l] = 1; }
              for (let q = 0; q < W * YM; q++) { const l = lb[q]; if (l >= 0 && !reach[l] && sz[l] < mx * 0.08 && Math.abs(q % W - cx) > hw) d[q * 4 + 3] = 0;
                else if (l < 0 && d[q * 4 + 3] > 0 && Math.abs(q % W - cx) > hw) { const qx = q % W, qy = (q - qx) / W; let near = -1; for (let ay = -2; ay <= 2 && near < 0; ay++) for (let ax = -2; ax <= 2; ax++) { const nx = qx + ax, ny = qy + ay; if (nx >= 0 && ny >= 0 && nx < W && ny < YM && lb[ny * W + nx] >= 0) { near = lb[ny * W + nx]; break; } } if (near >= 0 && !reach[near] && sz[near] < mx * 0.08) d[q * 4 + 3] = 0; } }
            }
            if (any && bun) { // only each bun's main blob moves (no stray strands / stubs under the ear)
              const lb = new Int32Array(W * YM).fill(-1), sz = [], sd = [], st = [];
              for (let p0 = 0; p0 < W * YM; p0++) { if (!keep[p0] || lb[p0] >= 0) continue; const l = sz.length; let n = 0; lb[p0] = l; st.push(p0);
                while (st.length) { const q = st.pop(); n++; const qx = q % W, qy = (q - qx) / W;
                  for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = qx + ax, ny = qy + ay; if (nx < 0 || ny < 0 || nx >= W || ny >= YM) continue; const r = ny * W + nx; if (keep[r] && lb[r] < 0) { lb[r] = l; st.push(r); } } }
                sz.push(n); sd.push((p0 % W) < cx ? 0 : 1); }
              const best = [-1, -1]; sz.forEach((n, l) => { if (best[sd[l]] < 0 || n > sz[best[sd[l]]]) best[sd[l]] = l; });
              for (let q = 0; q < W * YM; q++) if (keep[q] && lb[q] !== best[0] && lb[q] !== best[1]) keep[q] = 0; }
            if (any) { for (let q = 0; q < W * YM; q++) if (!keep[q]) o[q * 4 + 3] = 0; og.putImageData(od, 0, 0); hg.putImageData(id, 0, 0); under = { c: oc, dy: Math.round(Math.max(0, dyAll)) }; }
          }
        }
      } catch (e) { /* ignore */ }
      g.drawImage(hc, 0, 0); keep(hc, i); return;
    }
    draw(k, i);
    if (LAYER_ORDER[i] === "hat" && overHat) { g.drawImage(overHat, 0, 0); keep(overHat, i); }
  });
  if (under) { g.globalCompositeOperation = "destination-over"; g.drawImage(under.c, 0, under.dy); g.globalCompositeOperation = "source-over"; }
  parts.under = under; c.parts = parts;
  return (chefArtCache[key] = c);
}
const shoeRowCache = new WeakMap();
function shoeRows(im, W, H) {
  if (shoeRowCache.has(im)) return shoeRowCache.get(im);
  const c = makeCanvas(W, H), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data; let y0 = -1, y1 = -1;
  for (let y = 0; y < H; y++) { let any = false; for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 60) { any = true; break; } if (any) { if (y0 < 0) y0 = y; y1 = y; } }
  const r = y0 < 0 ? null : [y0, y1]; shoeRowCache.set(im, r); return r;
}
// small head crop of the human chef (cookbook "you are here" pin) — head region of the sprite (fractions of W/H)
let chefHeadKey = "", chefHeadURLc = "";
let chefBodyKey = "", chefBodyURLc = "";
const lookKey = (look, id) => heroBody(id) + "|" + look.skin + "|" + LAYER_ORDER.map((k) => look[k] + "~" + (look.col?.[k] | 0)).join("|");
function chefBodyURL() { // whole chef, trimmed to the body box (79..468 × 0..1000 of the 550×1000 art), 2× for crisp small use
  const dk = heroDuck(); if (dk) return imgURL(dk + "-happy");
  const art = chefArt(save.look); if (!art) return imgURL("chef");
  const key = lookKey(save.look); if (key === chefBodyKey) return chefBodyURLc;
  const c = makeCanvas(115, 240), g = c.getContext("2d"); g.imageSmoothingQuality = "high";
  g.drawImage(art, 35, 0, 480, 1000, 0, 0, 115, 240);
  try { chefBodyKey = key; return (chefBodyURLc = c.toDataURL()); } catch (e) { return imgURL("chef"); }
}
/** portrait of any character (90×108 times k), or null while its art is not here */
function heroFace(id, look, k = 1, mood = "happy") {
  const c = makeCanvas(90 * k, 108 * k), g = c.getContext("2d"), dk = heroDef(id).sprite; g.imageSmoothingQuality = "high";
  if (dk) { const im = IMG[dk + "-" + mood] || IMG[dk + "-happy"] || IMG[dk + "-neutral"]; if (!im) return null; const b = duckBust(dk, im); g.drawImage(im, b.x, b.y, b.w, b.w * 1.2, 0, 0, c.width, c.height); return c; }
  const art = chefArt(look, null, id); if (!art) return null;
  const W = art.width, sw = W * 0.64; g.drawImage(art, W * 0.18, 0, sw, sw * 1.2, 0, 0, c.width, c.height); // hat tip included
  return c;
}
const heroHead = (id, look, k, mood) => { const c = heroFace(id, look, k, mood); return c ? c.toDataURL() : ""; };
const drawnHero = () => (heroDef(save.hero).sprite && !heroDuck() ? "girl" : save.hero); // who is on screen: the girl stands in for a duck whose art is missing
function chefHeadURL() {
  const key = heroDuck() || lookKey(save.look); if (key === chefHeadKey) return chefHeadURLc;
  const u = heroHead(drawnHero(), save.look); if (!u) return imgURL("chef");
  chefHeadKey = key; return (chefHeadURLc = u);
}

// ── DOM helpers ────────────────────────────────────────────
const show = (id, on = true) => $(id).classList.toggle("hide", !on);
function animIn(el, cls = "in") { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
// polish-1203: purchase confirm — EVERY coin spend (dress-the-chef tiles, shop buy + upgrade) asks first. Shows the item, the price and the coins left,
// Cancel (default focus, Esc, tap outside, phone Back) spends nothing; Confirm spends and then runs the purchase. A Confirm tap within 350 ms of the card
// opening is ignored so a double-tap on a tile can never buy by accident.
// Review: every string is filled in ONE language (html lang, via uiLang/txt — the same th/en pairs the rest of the game already keeps).
// No bilingual concatenation. The old "ตอนนี้มี N เหรียญ · you have" line mixed English into the Thai UI, overflowed at 360, and the
// mid-dot separator was rewritten by textfix as U+00A0 (NBSP) which KabKab at weight 300 draws as tofu. data-noglue keeps textfix off the card.
// Not-enough coins uses the same card: one OK button, how many coins you are short, never a real-money offer.
let buyAsk = null;
function uiLang() { return (document.documentElement.getAttribute("lang") || "th").toLowerCase().startsWith("en") ? "en" : "th"; }
function txt(th, en) { return uiLang() === "en" ? (en || th) : th; }
function setUiLang(l) {
  document.documentElement.setAttribute("lang", String(l || "th").toLowerCase().startsWith("en") ? "en" : "th");
  if (buyAsk) fillBuyCard(buyAsk.mode, buyAsk.info);
  SCENES.welcome.words();
  if (G.scene === "decor") decorate.render();
  return uiLang();
}
function fillBuyCard(mode, { th, en = "", price, img = "" }) {
  const short = mode === "short", have = save.coins, left = have - price, need = Math.max(0, price - have), name = txt(th, en);
  $("#buyconfirm .buy-card").classList.toggle("short", short);
  $("#buy-title").textContent = short ? txt("เหรียญไม่พอ", "Not enough coins") : txt("ซื้อชิ้นนี้ไหม?", "Buy this?");
  $("#buy-name").textContent = name;
  $("#buy-price-l").textContent = txt("ราคา", "Price");
  $("#buy-left-l").textContent = txt("เหลือหลังซื้อ", "Coins left");
  $("#buy-price").textContent = price;
  $("#buy-left").textContent = left;
  $("#buy-have").textContent = short ? txt(`เหรียญไม่พอ ขาดอีก ${need} เหรียญ`, `Not enough coins. You need ${need} more coins.`) : txt(`ตอนนี้มี ${have} เหรียญ`, `You have ${have} coins`);
  $("#btn-buy-x").textContent = txt("ยกเลิก", "Cancel");
  $("#btn-buy-ok").textContent = short ? txt("ตกลง", "OK") : txt("ยืนยัน", "Confirm");
  $("#btn-buy-x").classList.toggle("hide", short);
  const pic = $("#buy-img"); if (img) { pic.src = img; pic.parentElement.classList.remove("none"); } else { pic.removeAttribute("src"); pic.parentElement.classList.add("none"); }
  $("#btn-buy-ok").setAttribute("aria-label", short
    ? txt(`ตกลง เหรียญไม่พอ ขาดอีก ${need} เหรียญ`, `OK, not enough coins, you need ${need} more coins`)
    : txt(`ยืนยันซื้อ ${name} ราคา ${price} เหรียญ`, `Confirm, buy ${name} for ${price} coins`));
  $("#btn-buy-x").setAttribute("aria-label", txt("ยกเลิก การซื้อนี้ไม่เสียเหรียญ", "Cancel, this purchase will not spend coins"));
}
function openBuy(mode, info, yes) {
  if (buyAsk) return;
  fillBuyCard(mode, info);
  buyAsk = { yes, mode, info, opener: document.activeElement, at: performance.now() };
  show("#buyconfirm"); animIn($("#buyconfirm .buy-card"));
  if (mode === "short") audio.error(); else audio.tap();
  (mode === "short" ? $("#btn-buy-ok") : $("#btn-buy-x")).focus({ preventScroll: true });
}
function askBuy(info, yes) { openBuy("confirm", info, yes); }
function askShort(info) { openBuy("short", info, null); }
function closeBuy(ok) {
  if (!buyAsk) return false;
  if (ok && buyAsk.mode === "confirm" && performance.now() - buyAsk.at < 350) return false;
  const a = buyAsk; buyAsk = null; show("#buyconfirm", false);
  try { if (a.opener && a.opener.isConnected && a.opener.focus) a.opener.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  if (ok && a.mode === "confirm" && a.yes) a.yes(); else audio.tap();
  return true;
}
function buyFocusables() { return buyAsk && buyAsk.mode === "short" ? [$("#btn-buy-ok")] : [$("#btn-buy-x"), $("#btn-buy-ok")]; }
function wireBuyConfirm() {
  wireBtn("#btn-buy-ok", () => closeBuy(true)); wireBtn("#btn-buy-x", () => closeBuy(false));
  $("#buyconfirm").addEventListener("click", (e) => { if (e.target === $("#buyconfirm")) closeBuy(false); });
  document.addEventListener("keydown", (e) => {
    if (!buyAsk) return;
    if (e.key === "Escape" || e.key === "Esc") { e.preventDefault(); e.stopPropagation(); closeBuy(false); return; }
    if (e.key === "Tab") { const f = buyFocusables(), i = Math.max(0, f.indexOf(document.activeElement)); e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); }
  }, true);
}
let toastTimer = 0;
function toast(th, en = "", kind = "good") {
  const el = $("#toast");
  $("#toast-th").textContent = th; $("#toast-en").textContent = en;
  el.className = kind; el.style.top = STEP_SCENES.includes(G.scene) ? "" : (G.st + 70) + "px"; el.style.maxWidth = ""; el.style.whiteSpace = "";
  // loop r1: on the prep steps the toast is a solid chalk chip sitting just ABOVE the pizza (never over it)
  if (["dough", "sauce", "cheese", "toppings", "slice"].includes(G.scene)) {
    el.classList.add("board"); el.classList.remove("hide");
    el.style.top = Math.max(G.st + 4, Math.round(G.L.py - G.L.R * Math.max(1, G.pizza?.dough || 1) - 6 - el.offsetHeight)) + "px";
    const card = $("#instr"), low = G.L.py + G.L.R * Math.max(1, G.pizza?.dough || 1) + 8; // r32: no room above the pizza on short phones: the chip goes below it, so the instruction stays readable
    if (!G.wide && card.offsetHeight && el.offsetTop < card.offsetTop + card.offsetHeight - 2 && low + el.offsetHeight < (G.scene === "toppings" ? G.L.trayY - 34 : $("#bottom").offsetTop - 6)) el.style.top = Math.round(low) + "px";
  }
  if (G.scene === "dayend") { // r32: below the level's card, so the stars and the score stay in view
    el.classList.remove("hide"); const card = $(".de-card"), btns = $(".de-btns"), Y = (v) => (v - G.oy) / G.s, low = Y(card.getBoundingClientRect().bottom) + 10; if (low + el.offsetHeight < Y(btns.getBoundingClientRect().top) - 6) el.style.top = Math.round(low) + "px";
  }
  el.style.left = ""; toastAvoidCard(); toastAvoidSay();
  animIn(el);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hide"), 950);
}
// fix1201 r2: …nor on the customer portrait card (top-right): slide it left of the card, wrapping a long line if needed
function toastAvoidCard() {
  const t = $("#toast");
  if (!G.mini || !t.classList.contains("board") || tutOn()) return;
  const R = miniCard(), gap = 8;
  const box = () => ({ w: t.offsetWidth, h: t.offsetHeight, y: t.offsetTop, x: t.offsetLeft - t.offsetWidth / 2 });
  let b = box();
  if (!(b.x + b.w > R.x - gap && b.y < R.y + R.s + gap && b.y + b.h > R.y - gap)) return;
  const room = R.x - gap - 6;
  if (b.w > room) { // too wide for the space left of the card: a smaller line first, then wrap; the bottom edge stays above the pizza
    const bottom = b.y + b.h; t.classList.add("tight"); b = box();
    if (b.w > room) { t.style.maxWidth = room + "px"; t.style.whiteSpace = "normal"; b = box(); }
    t.style.top = Math.max(G.st + 4, bottom - b.h) + "px"; b = box();
  }
  t.style.left = Math.round(Math.min(195, R.x - gap - b.w / 2)) + "px";
}
// loop r2: the step toast chip must not sit on the customer's quip bubble — measure both (stage px) and
// slide the chip left (it stays above the pizza); if it still can't clear, drop it just below the bubble
function toastAvoidSay() {
  const t = $("#toast"), q = $("#say");
  if (t.classList.contains("hide") || q.classList.contains("hide") || !t.classList.contains("board")) return;
  const tw = t.offsetWidth, th = t.offsetHeight, ty = t.offsetTop, tx = t.offsetLeft - tw / 2; // translateX(-50%) is not in offsetLeft
  const qx = q.offsetLeft, qy = q.offsetTop, qw = q.offsetWidth, qh = q.offsetHeight, gap = 10; // 10: covers the chip's 1.08× pop-in
  const hit = (x) => x < qx + qw + gap && x + tw > qx - gap && ty < qy + qh + gap && ty + th > qy - gap;
  if (!hit(tx)) return;
  const nx = qx - gap - tw; // left of the bubble
  if (nx >= 6) { t.style.left = Math.round(nx + tw / 2) + "px"; return; }
  // fix1201 r2: the bubble now shares the strip above the pizza with the chip (it sits beside the portrait card):
  // the chip keeps its slot (never pushed onto the pizza) and the quip bubble steps aside — the card's face still reacts
  clearTimeout(sayTimer); q.classList.add("hide");
}
function setCoins(bump) {
  $("#coin-n").textContent = save.coins;
  $("#coins").classList.toggle("zero", save.coins <= 0 && !["serve", "result", "shop", "decor"].includes(G.scene)); // review: no "0" coin pill before the first coins
  if (bump) animIn($("#coins"), "bump");
}
function setProgress(p, ready) {
  $("#bar-fill").style.width = Math.round(clamp(p) * 100) + "%";
  $("#pct").textContent = Math.round(clamp(p) * 100) + "%";
  $("#btn-done").classList.toggle("off", !ready);
}
const hasReq = (type) => !!(G.order && G.order.reqs.find((r) => r.type === type));
const wantsCheese = () => hasReq("cheese") || !!G.order?.craving?.constraints?.includes("cheesy"); // r32: a mood order for lots of cheese is played like the request
const getReq = (type) => G.order && G.order.reqs.find((r) => r.type === type);
const sliceCuts = () => { const r = getReq("slices"); return G.order?.craving?.secret ? G.order.craving.slices / 2 : r ? r.n / 2 : 4; };
// r2b slicing guide: one faint dotted guide per needed cut, evenly spaced from the vertical (8 → 4 guides, 6 → 3, 4 → 2).
// A drawn cut close to a free guide snaps onto it (exact angle, through the centre). Tolerance 12°, widened by the plate-daisy perk.
const SNAP_DEG = 12, SNAP_OFF = 0.22;
const sliceGuides = () => { const n = sliceCuts(); return Array.from({ length: n }, (_, k) => (Math.PI / 2 + (k * Math.PI) / n) % Math.PI); };
const angDiff = (a, b) => { const d = Math.abs(a - b) % Math.PI; return Math.min(d, Math.PI - d); };
function snapGuide(ang, off) {
  const P = G.pizza, fg = getPerk("forgiveSliceDeg") || 0, tol = ((SNAP_DEG + fg) * Math.PI) / 180;
  if (off > SNAP_OFF + fg / 120) return -1; // too far from the centre to count as "on" a guide
  let best = -1, bd = tol;
  sliceGuides().forEach((g, i) => { const d = angDiff(ang, g); if (d <= bd && !P.cuts.some((k) => angDiff(k.ang, g) < 0.01)) { bd = d; best = i; } });
  return best;
}
const doughTarget = () => (hasReq("thin") ? 1.12 : 1);
function setInstr(key) {
  orderChips();
  let i = INSTR[key];
  if(G.order?.craving && key==='slice') i={th:'หั่นผ่านกลางให้เท่ากัน · เลือกจำนวนชิ้นได้',en:'Choose your cuts, then tap Done'};
  if(G.order?.craving?.secret && key==='slice') i={th:`หั่น ${G.order.craving.slices} ชิ้นตามเมนูลับ · ผ่านกลางให้เท่ากัน`,en:`${G.order.craving.slices / 2} cuts through the middle, then tap Done`};
  if(G.dq && key==='slice') i={th:'หั่นผ่านกลางให้เท่ากัน · ตามจำนวนชิ้นที่จำไว้',en:'Cut through the middle, as you remember'};
  if(G.order?.craving && key==='cheese') i={th:'โรยชีสตามใจ · เสร็จแล้วแตะปุ่ม',en:'Layer as much cheese as you like'};
  if (key === "dough" && hasReq("thin")) i = INSTR.doughThin;
  if (key === "cheese" && wantsCheese()) i = INSTR.cheeseX;
  if (key === "toppings" && half.on()) i = INSTR.toppingsHalf;
  if (key === "oven2" && hasReq("crisp")) i = INSTR.oven2c;
  const c = sliceCuts(), fill = (t) => t.replace("{c}", c).replace("{n}", c * 2);
  $("#i-th").textContent = fill(i.th); $("#i-en").textContent = fill(i.en);
  const step = G.step;
  $("#dots").innerHTML = STEPS.map((s, k) => `<span class="dot ${k < step ? "done" : k === step ? "cur" : ""}"><b>${s.th}</b></span>`).join("");
  animIn($("#instr"));
}
function drawFace(def) {
  // order-card icon = head crop of the customer sprite
  const f = $("#face"), c = f.getContext("2d"), im = IMG[def.sprite + "-neutral"] || IMG[def.sprite + "-happy"];
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, f.width, f.height);
  if (!im) return;
  const [cx, cy, sz] = def.face;
  c.imageSmoothingQuality = "high";
  c.drawImage(im, cx - sz / 2, cy - sz / 2, sz, sz, 0, 0, f.width, f.height);
}
// little request icon (inline SVG / topping sprite with a "no" slash) — same look on the card, HUD and result
// ── r12: Secret Menu icons — thin-stroke inline SVG in the game palette (cocoa #6B3E2A · amber #C88A2E · sage #5F7A4A); no OS emoji ──
const SMI = {
  spark: '<img class="smi" src="assets/img/ui/ico-slice.webp" alt="">',
  flame: '<svg class="ri smi" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8c.9 3.7 5.6 5.5 5.6 10.4a5.6 5.6 0 0 1-11.2 0c0-2.6 1.6-4.4 2.7-5.5.1 1.7.9 2.6 1.9 2.8-.3-2.8-.2-5.5 1-7.7Z" fill="#C88A2E" fill-opacity=".3" stroke="#C88A2E" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 12.6c.6 1.5 2 2.1 2 3.7a2 2 0 0 1-4 0c0-1 .6-1.6 1-2.2.4-.5.8-.9 1-1.5Z" fill="none" stroke="#6B3E2A" stroke-width="1.2" stroke-linejoin="round"/></svg>',
  pizza: '<svg class="smi smi-b" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.6 7.2a12.6 12.6 0 0 1 16.8 0L12 21.2Z" fill="#F2C45A" fill-opacity=".55" stroke="#6B3E2A" stroke-width="1.4" stroke-linejoin="round"/><path d="M5 9.4a10.4 10.4 0 0 1 14 0" fill="none" stroke="#C88A2E" stroke-width="1.5" stroke-linecap="round"/><circle cx="9.6" cy="11.8" r="1.35" fill="none" stroke="#6B3E2A" stroke-width="1.1"/><circle cx="14.2" cy="12.6" r="1.35" fill="none" stroke="#6B3E2A" stroke-width="1.1"/><circle cx="12" cy="16" r="1.1" fill="none" stroke="#5F7A4A" stroke-width="1.1"/></svg>',
  wheel(n) { const lines = Array.from({ length: n / 2 }, (_, k) => { const a = (k / (n / 2)) * Math.PI; return '<path d="M' + (12 - Math.cos(a) * 8.6).toFixed(2) + " " + (12 - Math.sin(a) * 8.6).toFixed(2) + "L" + (12 + Math.cos(a) * 8.6).toFixed(2) + " " + (12 + Math.sin(a) * 8.6).toFixed(2) + '"/>'; }).join("");
    return '<svg class="ri smi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.6" fill="#F2C45A" fill-opacity=".28" stroke="#6B3E2A" stroke-width="1.4"/><g stroke="#C88A2E" stroke-width="1.3" stroke-linecap="round">' + lines + '</g><circle cx="12" cy="12" r="1.5" fill="none" stroke="#5F7A4A" stroke-width="1.2"/></svg>'; },
};
function reqIcon(r) {
  const svg = (p) => `<svg viewBox="0 0 24 24" class="ri">${p}</svg>`;
  const no = '<path d="M4 20 20 4" stroke="#C8432F" stroke-width="3" stroke-linecap="round"/>';
  switch (r.type) {
    case "slices": { const n = r.n, lines = Array.from({ length: n / 2 }, (_, k) => { const a = (k / (n / 2)) * Math.PI; return `<path d="M${12 - Math.cos(a) * 9} ${12 - Math.sin(a) * 9}L${12 + Math.cos(a) * 9} ${12 + Math.sin(a) * 9}"/>`; }).join("");
      return svg(`<circle cx="12" cy="12" r="9.5" fill="#F2C45A" stroke="#6B3E2A" stroke-width="2"/><circle cx="12" cy="12" r="7" fill="#D8402F"/><g stroke="#FFF3DC" stroke-width="1.6" stroke-linecap="round">${lines}</g>`); }
    case "nospicy": case "nox": return `<span class="ri-img"><img src="${G.toppingIcons[r.top || "chili"]}" alt="">${svg(no)}</span>`;
    case "thin": return svg('<ellipse cx="12" cy="14" rx="10" ry="4.5" fill="#F3DDB0" stroke="#6B3E2A" stroke-width="2"/><path d="M5 7h14M5 7l2-2M5 7l2 2M19 7l-2-2M19 7l-2 2" stroke="#6B3E2A" stroke-width="1.8" stroke-linecap="round" fill="none"/>');
    case "crisp": return svg('<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3 0-6 1-9Z" fill="#E8894C" stroke="#6B3E2A" stroke-width="1.8" stroke-linejoin="round"/>');
    case "half": return halfIcon();
    case "cheese": return svg('<path d="M3 17 21 17 21 11 8 6 3 11Z" fill="#F4D176" stroke="#6B3E2A" stroke-width="1.8" stroke-linejoin="round"/><circle cx="9" cy="13" r="1.6" fill="#E5B44D"/><circle cx="15" cy="14" r="1.3" fill="#E5B44D"/><path d="M18 3v5M15.5 5.5h5" stroke="#2A8C7A" stroke-width="2" stroke-linecap="round"/>');
  }
  return "";
}
// ── r19: Memory + Speed Challenge (ออเดอร์พิเศษประจำวัน only): recipe hidden while cooking, live stopwatch, one 4 s peek (−5) ──
const DQ_ICO = {
  clock: '<svg class="dqi" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.2" r="7.4" fill="#FFF9EC" stroke="#6B3E2A" stroke-width="1.6"/><path d="M12 13.2V9.4M9.8 3.4h4.4M18.4 6.2l1.3-1.3" fill="none" stroke="#6B3E2A" stroke-width="1.6" stroke-linecap="round"/><path d="M12 13.2l2.3 1.5" fill="none" stroke="#C88A2E" stroke-width="1.6" stroke-linecap="round"/></svg>',
  eye: '<svg class="dqi" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.8 12.2C5 8 8.3 6 12 6s7 2 9.2 6.2C19 16.4 15.7 18.4 12 18.4S5 16.4 2.8 12.2Z" fill="#FFF9EC" stroke="#6B3E2A" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="12.2" r="3.1" fill="#C88A2E" fill-opacity=".35" stroke="#6B3E2A" stroke-width="1.4"/></svg>',
};
const dqFmt = (s) => { s = Math.max(0, Math.floor(s)); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); };
function dqRender() {
  const S = G.order.craving, q = G.dq, pk = q.peekLeft > 0;
  let html = `<div class="dq-row"><span class="dq-time">${DQ_ICO.clock}<b id="dq-t">${dqFmt(G.cookT || 0)}</b></span>`;
  if (pk) html += `<span class="dq-time dq-left">${DQ_ICO.eye}<b id="dq-pk">${Math.ceil(q.peekLeft)}วิ</b></span>`;
  else html += q.peeked ? `<button type="button" class="dq-peek" id="dq-peek" disabled>${DQ_ICO.eye}แอบดูแล้ว (-5)</button>` : `<button type="button" class="dq-peek" id="dq-peek">${DQ_ICO.eye}แอบดูโพย (1)</button>`;
  html += "</div>";
  if (pk) html += `<div class="dq-recipe">${Object.entries(S.need).map(([t, n]) => `<span class="chip"><img src="${G.toppingIcons[t]}" alt="">×${n}</span>`).join("")}<span class="chip dqb">${SMI.flame}${S.bakeTh}</span><span class="chip dqb">${SMI.wheel(S.slices)}${S.slices} ชิ้น</span></div>`;
  $("#o-chips").innerHTML = html;
  placeInstr();
}
function dqTick(dt) {
  const q = G.dq; if (!q) return;
  const t = $("#dq-t"); if (t) { const s = dqFmt(G.cookT || 0); if (t.textContent !== s) t.textContent = s; }
  if (q.peekLeft > 0) {
    q.peekLeft -= dt;
    if (q.peekLeft <= 0) { q.peekLeft = 0; orderChips(); }
    else { const e = $("#dq-pk"); if (e) { const v = Math.ceil(q.peekLeft) + "วิ"; if (e.textContent !== v) e.textContent = v; } }
  }
}
function orderChips() {
  if (!G.order) return;
  if (G.dq) { dqRender(); return; }
  if(G.order.craving) {
    const S=G.order.craving;
    if(S.secret) { const cnt=toppingCounts(), live=G.step>=3;
      $('#o-chips').innerHTML=Object.entries(S.need).map(([t,n])=>{const have=cnt[t]||0;return `<span class="chip ${live?(have===n?'ok':have>n?'over':''):''}" data-t="${t}"><img src="${G.toppingIcons[t]}" alt="">${live?have+'/'+n:'×'+n}</span>`;}).join(''); }
    else $('#o-chips').innerHTML='<span class="ai-free">เลือกหน้าได้ตามใจเชฟ</span>';
    placeInstr();
    return;
  }
  const need = G.order.need, counts = toppingCounts(), live = G.step >= 3;
  if (G.memory) { // memory decree: no counts are shown, only a '?' memory card
    const reqs = G.order.reqs.map((r) => `<span class="chip req">${reqIcon(r)}<em>${reqText(r).th}</em></span>`);
    $("#o-chips").innerHTML = `<span class="chip mem"><b>?</b><em>วางจากความจำ</em></span>` + reqs.join("");
    placeInstr();
    return;
  }
  const chips = Object.entries(need).map(([t, n]) => {
    const have = counts[t] || 0;
    const cls = live ? (have === n ? "ok" : have > n ? "over" : "") : "";
    return `<span class="chip ${cls}" data-t="${t}"><img src="${G.toppingIcons[t]}" alt="">${live ? have + "/" + n : "×" + n}</span>`;
  });
  // off-recipe toppings currently on the pizza: red chip with a slash (they cost points until dragged off)
  if (live) for (const t in counts) if (!(t in need)) chips.push(`<span class="chip wrong" data-t="${t}"><img src="${G.toppingIcons[t]}" alt="">×${counts[t]}</span>`);
  const two = half.on(), reqs = G.order.reqs.filter((r) => !two || r.type !== "half").map((r) => `<span class="chip req">${reqIcon(r)}<em>${reqText(r).th}</em></span>`); // the two rows say it already
  $("#order").classList.toggle("two", two);
  $("#o-chips").innerHTML = two ? half.chips(live, chips.slice(Object.keys(need).length).join(""), reqs.join("")) : chips.join("") + reqs.join("");
  // the order panel may wrap to two chip rows: keep the instruction card just below it
  placeInstr();
}
function placeInstr() { const oh = $("#order").offsetHeight; if (oh) $("#instr").style.top = Math.round(G.st + Math.max(58, oh) + 8) + "px"; }
/** recipe pieces not on the pizza yet: [[type, how many], …] */
function missingTops() { if (half.on()) return half.missing(); /* each half by itself */ const cnt = toppingCounts(); return Object.entries(G.order.need).map(([t, n]) => [t, n - (cnt[t] || 0)]).filter((x) => x[1] > 0); }
function toppingCounts() {
  const c = {};
  if (G.pizza) G.pizza.toppings.forEach((p) => { c[p.type] = (c[p.type] || 0) + 1; });
  return c;
}
// ── customer voice: mini portrait reacts + a short speech bubble beside it ──
let sayTimer = 0;
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function say(kind, force = false) {
  const def = G.cust && G.cust.def; if (!def) return;
  const now = G.t;
  if (!force && G.lastSay && now - G.lastSay < 1.4) return; // don't chatter on every tap
  G.lastSay = now;
  const [th, en] = kind === "hello" && G.order ? orderLine(def, G.order) : pick(def[kind] || def.good);
  $("#say-th").textContent = th; $("#say-en").textContent = en;
  const el = $("#say"); el.classList.remove("hide"); animIn(el); requestAnimationFrame(toastAvoidSay);
  clearTimeout(sayTimer); sayTimer = setTimeout(() => el.classList.add("hide"), 2300);
  const m = G.mini;
  if (m) { react(kind === "good" ? "happy" : kind === "oops" || kind === "spicy" ? "meh" : "neutral"); quackDuck(m, kind === "good"); m.actor.act = null; talk(m.actor, 1.6); play(m.actor, kind === "good" ? "nod" : kind === "oops" ? "shake" : ""); }
}

// fix1201: every star in the UI is a hand-drawn sprite (no vector / glyph stars). Small = ui-star / ui-star0 (map kit),
// big = fx/star with a dimmed copy underneath as the empty slot.
const miniStars = (n) => [0, 1, 2].map((k) => `<img class="mstar" src="${imgURL(k < n ? "ui/ui-star" : "ui/ui-star0")}" alt="">`).join("");
const STAR_STEP = 280; // ms between stars (effects board row 5)
// big stars that pop in one by one with a ray burst + rising C–E–G; returns the ms when the last star has landed
function popStars(box, n, t0, scene) {
  const src = imgURL("fx/star");
  box.innerHTML = [0, 1, 2].map((i) => `<span class="rs${i < n ? " got" : ""}"><img class="st0" src="${src}" alt=""><i class="ray"></i><img class="st1" src="${src}" alt=""></span>`).join("");
  [...box.querySelectorAll(".rs.got")].forEach((el, i) => setTimeout(() => {
    if (G.scene !== scene) return;
    el.classList.add("on"); audio.star(i); buzz(10);
    if (!reduced()) { const p = domXY(el); fx("twinkle", p.x, p.y, { n: 2, sp: 70 }); }
  }, t0 + i * STAR_STEP));
  return t0 + Math.max(0, n - 1) * STAR_STEP + 420;
}
// coins fly (DOM sprites, so they stay above the result card) from the "+N" chip to the HUD coin plaque, 500 ms each,
// 90 ms apart, ≤ 8; the counter ticks from the old to the new total over 900 ms. save.coins was already paid in serve.
function flyCoins(fromEl, pay, t0) {
  const to = save.coins, from = to - pay, num = $("#coin-n");
  if (!(pay > 0)) { setCoins(); return; }
  num.textContent = from;
  setTimeout(() => {
    if (G.scene !== "result") { setCoins(); return; }
    const S0 = domXY(fromEl), S = { x: S0.x, y: S0.y - (fromEl.offsetHeight || 24) / 2 - 16 }, T = plaqueXY() /* polish-1202: coins pop out above the «+N» pill, never over it */, k = Math.min(8, Math.max(2, Math.round(pay / 4)));
    if (!reduced()) for (let i = 0; i < k; i++) setTimeout(() => flyCoin(S, T, i), i * 90);
    const start = performance.now() + (reduced() ? 0 : 100);
    const tick = (now) => {
      const q = clamp((now - start) / 900), v = Math.round(from + (to - from) * q);
      if (G.scene !== "result" || q >= 1) { setCoins(true); return; }
      num.textContent = v; requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, t0);
}
function flyCoin(S, T, i) {
  if (G.scene !== "result") return;
  const im = document.createElement("img"); im.className = "fly-coin"; im.src = imgURL("fx/coin"); im.alt = "";
  stageEl.appendChild(im);
  const sx = S.x + (Math.random() - 0.5) * 24, sy = S.y - Math.random() * 6, arc = 60 + Math.random() * 40, t0 = performance.now();
  const step = (now) => {
    const k = clamp((now - t0) / 500), e = easeInOutCubic(k);
    const x = lerp(sx, T.x, e), y = lerp(sy, T.y, e) - Math.sin(e * Math.PI) * arc, sc = 1 - 0.3 * e;
    im.style.transform = `translate(${(x - 11).toFixed(1)}px,${(y - 11).toFixed(1)}px) scale(${sc.toFixed(3)})`;
    if (k < 1 && G.scene === "result") requestAnimationFrame(step);
    else { im.remove(); if (k >= 1) { audio.coin(i); if (i === 0) animIn($("#coins"), "bump"); } }
  };
  requestAnimationFrame(step);
}
// slow pastel confetti: 26 pieces drifting down over ~2.4 s (skipped with reduced motion inside fx)
function slowConfetti(scene) {
  for (let i = 0; i < 26; i++) fx("conf", 16 + Math.random() * 358, G.st + 60 + Math.random() * (G.H * 0.5), { slow: true, delay: i * 0.04 });
}

// ── buttons: squash/overshoot + click sound ─────────────────
function wireBtn(id, fn) {
  const el = $(id);
  el.addEventListener("pointerdown", (e) => { e.stopPropagation(); el.classList.remove("pop"); el.classList.add("press"); audio.tap(); buzz(6); tapRipple(e); });
  const release = () => { if (el.classList.contains("press")) { el.classList.remove("press"); animIn(el, "pop"); } };
  el.addEventListener("pointerup", release);
  el.addEventListener("pointerleave", () => el.classList.remove("press"));
  el.addEventListener("pointercancel", () => el.classList.remove("press"));
  el.addEventListener("click", (e) => { e.stopPropagation(); fn(e); });
}

// ── transitions (storybook circle wipe) ─────────────────────
function goto(scene, wipe = true) {
  if (G.trans) return;
  if (scene === "cookbook" && !IMG["book/b01-page"]) {
    loadLazy(["book/b01-page", "bg-desk"]).then(() => goto(scene, wipe)); return;
  }
  if (buyAsk) closeBuy(false);
  if (!wipe) { enterScene(scene); return; }
  G.trans = { t: 0, dur: 0.45, to: scene, swapped: false };
  audio.whoosh();
}
function updateTrans(dt) {
  const tr = G.trans; if (!tr) return;
  tr.t += dt;
  if (!tr.swapped && tr.t >= tr.dur / 2) { tr.swapped = true; enterScene(tr.to); }
  if (tr.t >= tr.dur) G.trans = null;
}
function drawTrans(c) {
  const tr = G.trans; if (!tr) return;
  const k = tr.t / tr.dur;
  const open = k < 0.5 ? 1 - easeInOutCubic(k * 2) : easeInOutCubic((k - 0.5) * 2);
  const maxR = Math.hypot(G.vw, G.vh) / G.s;
  const cx = 195, cy = G.H / 2;
  const r = open * maxR * 0.75;
  const e = extents();
  c.save();
  c.beginPath(); c.rect(e.x0, e.y0, e.x1 - e.x0, e.y1 - e.y0); c.arc(cx, cy, Math.max(0.1, r), 0, TAU, true);
  c.fillStyle = PAL.cream; c.fill();
  if (r > 1) { c.strokeStyle = PAL.outline; c.lineWidth = 5; circ(c, cx, cy, r); c.stroke(); }
  if (open < 0.12) { // little duck footprint stamp in the middle
    c.globalAlpha = 1 - open / 0.12;
    c.fillStyle = PAL.coral;
    for (let i = 0; i < 3; i++) { c.save(); c.translate(cx - 18 + i * 18, cy + (i % 2 ? -6 : 6)); c.rotate(-0.3 + i * 0.3); ell(c, 0, 0, 7, 9); c.fill(); c.restore(); }
  }
  c.restore();
}

// ── scenes ─────────────────────────────────────────────────
const COOK = ["#hud", "#order", "#instr"];
const UI_SETS = {
  title: ["#title-ui", "#hud"], cookbook: ["#hud", "#cookbook"], shop: ["#hud", "#shop"], decor: ["#hud", "#decor"], dayend: ["#hud", "#dayend"],
  order: ["#hud"],
  dough: [...COOK, "#bottom"], sauce: [...COOK, "#bottom"], cheese: [...COOK, "#bottom"],
  toppings: [...COOK, "#bottom", "#tray-labels"], oven: COOK, slice: [...COOK, "#bottom"],
  serve: ["#hud"], result: ["#hud"],
  creator: ["#hud", "#creator"], album: ["#hud", "#album"], welcome: ["#welcome"],
};
const ALL_UI = ["#ai-pantry", "#title-ui", "#hud", "#order", "#instr", "#bottom", "#tray-labels", "#btn-pull", "#bubble", "#btn-take", "#result", "#cookbook", "#intro", "#dayend", "#shop", "#decor", "#say", "#btn-peek", "#mem-peek", "#creator", "#album", "#btn-undo", "#welcome", "#btn-recipes"];
const STEP_SCENES = ["dough", "sauce", "cheese", "toppings", "oven", "slice"];

function enterScene(name) {
  brain?.close();
  if (frameKey(name) !== frameKey(G.scene) || ["title", "shop"].includes(name) !== ["title", "shop"].includes(G.scene)) G.bgs = {}; // room art has a separate perspective from cooking scenes
  G.prevScene = G.scene; // fix1201: the cookbook re-opens on the current level's page unless we come back from the shop
  G.scene = name; G.sceneT = 0; G.ptr = null; syncWide();
  ALL_UI.forEach((id) => show(id, false));
  (UI_SETS[name] || []).forEach((id) => show(id, true));
  $("#btn-done").classList.remove("pulse");
  // coin pill opens the shop only from calm screens (never mid-pizza)
  $("#coins").classList.add("tappable"); // polish-1202 (batch 5): the coin pill answers a tap on every screen
  $("#coins").classList.toggle("zero", save.coins <= 0 && !["serve", "result", "shop", "decor"].includes(name));
  { const qb = $("#btn-quests"); if (qb) { qb.querySelector(".q-badge")?.remove(); qb.insertAdjacentHTML("beforeend", questBadge()); } show("#btn-quests", ["title", "cookbook"].includes(name)); }
  navButtons(name);
  if (name === "title") renderHomeDaily(); if (name === "title" || name === "welcome") setTimeout(cloudReady, 600);
  show("#timer", STEP_SCENES.includes(name) && !!(G.day && G.day.def.time));
  if (G.tut) tutHide();
  show("#chef-say", false);
  const S = SCENES[name];
  if (S && S.enter) S.enter();
  if (STEP_SCENES.includes(name)) tutShow(name === "toppings" && half.on() && !save.tut.seen.half ? "half" : name);
}

function startCustomer() {
  const order = G.day.orders[G.day.i];
  const def = custDef(order.cust);
  G.order = order;
  G.dq = G.day?.daily && order.craving?.secret ? { peeked: false, peekLeft: 0 } : null; // r19: Memory + Speed Challenge state (daily trays only)
  G.cust = makeDuck({ sprite: def.sprite, pitch: def.pitch }, extents().x0 - 70 /* r20: in from the pond side, the way the guests face */, orderFoot(), def.guest ? 0.94 : 1.12); // batch 13: ducklings stand a little smaller than the grown-up regulars
  G.cust.def = def;
  G.cust.tx = CUST_X; G.cust.walking = true; loadPoses(def.sprite);
  G.pizza = newPizza(save.served * 7 + 3);
  G.pizza.dirty = true;
  // v5c memory quest: the armed decree turns this order into a memory order (preview → hide → place from memory)
  G.memory = null; G.memResult = null;
  if (G.memArm && !G.day.secret && !order.halves) { // a memory order waits for the next whole pizza
    const A = G.memArm; G.memArm = null; G.memLast = A;
    if (A.recipe && RECIPES[A.recipe] && Object.keys(RECIPES[A.recipe].need).every((t) => G.day.def.tops.includes(t))) {
      const o = buildOrder(G.day.def, order.cust, A.recipe, [], rng(7)); Object.assign(order, o); G.order = order;
    }
    const base = A.previewS || (G.day.n > 10 ? 4 : 5);
    G.memory = { previewS: base + getPerk("memoryPreviewS"), peeks: 0, targets: memTargets(order.need, save.served * 13 + G.day.n), qid: A.qid };
  }
  guess.arm(order, !!G.memory || aiForced);
  // herb pot perk: some orders get a free bonus herb (+points when the toppings are right)
  const hc = getPerk("bonusToppingChance"); G.herb = hc && Math.random() < hc ? 2 + (tierOf(save, "decor-herb") || 1) : 0;
  G.aiAdaptation=aiDirector.adaptation(); G.aiCritic=null;
  // Introduce it on tray two of the first day played, then every third served tray.
  if(!aiFirstDay) aiFirstDay=G.day;
  if ((G.day===aiFirstDay && G.day.i===1) || (aiSessionOrders>1 && (aiSessionOrders-1)%3===0)) aiDue=true;
  // r32: a mood order never takes the place of a tray with a request, the royal order, or a tray that is tried again; it waits for the next plain one. Nor of an order that says only a feeling, nor of a half-and-half one
  if (!G.memory && !order.craving && (aiForced || (aiDue && !order.guess && !order.halves && !order.reqs.length && !G.day.def.royal && G.day.again !== G.day.i))) { aiDue=false; makeCraving(order); }
  layoutTrays();
  fillBubble(def, order); layoutCustomer();
  G.step = -1;
  G.score = null;
  G.lastSay = 0;
  drawFace(def);
  $("#o-name").innerHTML = `<span class="o-who"><b>${def.th}</b></span><span class="o-rc">${order.halves ? "พิซซ่าครึ่ง-ครึ่ง" : RECIPES[order.recipe].th}</span>`; // loop r1: name line + recipe line (no dangling "ลุงนา ·")
  if(order.craving) $('#o-name .o-rc').textContent=order.craving.tag;
  orderChips();
}

// Fix v3: the customer stands IN FRONT of the counter (no depth occlusion), whole body visible.
// Per viewport height: feet sit above the "Let's cook" button, the speech bubble sits above the hat,
// and on short phones the bubble scales down (CSS `scale`, origin bottom-centre) before the customer shrinks.
const CUST_X = 212, SERVE_CUST_X = 128, SERVE_PLATE_X = 282;
const BUB_TAIL = 18, BUB_GAP = 8;
// review fix: the order line matches the order (recipe / toppings / requests); returning ducks get "back again" lines
const orderLine = (def, order) => helloLine(def, order, (save.met[order.cust] || 0) > 0, G.day.n + G.day.i);
function fillBubble(def, order) {
  const rec = recipeName(order);
  $("#b-name").textContent = def.th; $("#b-role").textContent = def.roleTh;
  $("#b-day").textContent = `ถาด ${G.day.i + 1}/${G.day.orders.length}`;
  const [th, en] = orderLine(def, order);
  $("#b-line").textContent = th; $("#b-line-en").textContent = en;
  $("#rc-th").textContent = "พิซซ่า" + rec.th; $("#rc-en").textContent = rec.en;
  const items = Object.entries(order.need).map(([t, n]) => `<div class="rc-item"><img src="${G.toppingIcons[t]}" alt=""><b>×${n}</b><span>${TOPPINGS[t].label || TOPPINGS[t].th}</span></div>`);
  $("#rc-items").innerHTML = order.halves && !order.craving ? half.card() : items.join(""); if (order.halves) { $("#rc-th").textContent = "พิซซ่าครึ่ง-ครึ่ง"; $("#rc-en").textContent = rec.en; }
  $("#rc-reqs").innerHTML = order.reqs.filter((r) => r.type !== "half").map((r) => { const t = reqText(r); return `<div class="rq">${reqIcon(r)}<span>${t.th}<small>${t.en}</small></span></div>`; }).join("");
  $("#rc-reqs").classList.toggle("hide", !$("#rc-reqs").childElementCount);
  $('#bubble').classList.toggle('ai-craving',!!order.craving);
  if(order.craving) {
    $('#b-line').textContent=order.craving.text; $('#b-line-en').textContent='';
    $('#rc-th').textContent=order.craving.tag; $('#rc-en').textContent='แต่งรสและจัดหน้าได้ตามใจ';
    $('#rc-items').innerHTML=''; $('#rc-reqs').classList.add('hide');
    if(order.craving.secret) { const S=order.craving; $('#rc-th').textContent=S.name; $('#rc-en').textContent=`ออเดอร์พิเศษประจำวัน · ${S.bakeTh} · ${S.slices} ชิ้น`;
      $('#rc-items').innerHTML=Object.entries(S.need).map(([t,n])=>`<div class="rc-item"><img src="${G.toppingIcons[t]}" alt=""><b>×${n}</b><span>${TOPPINGS[t].th}</span></div>`).join(''); }
  }
  $("#bubble").classList.toggle("dq", !!G.dq);
  const mem = !!G.memory;
  $("#bubble").classList.toggle("memory", mem);
  guess.fill();
  if (mem) { $("#b-line").textContent = "จำหน้าพิซซ่านี้ให้ดีนะ! เดี๋ยวจะซ่อนแล้ว"; $("#b-line-en").textContent = "Memory decree: remember the toppings!"; drawMemPreview($("#mem-cv")); $("#mem-q").classList.add("hide"); $("#mem-n").textContent = Math.ceil(G.memory.previewS); }
}
// ── v5c memory quest helpers ──
function memTargets(need, seed) {
  const R = rng(seed), out = [];
  for (const t in need) for (let i = 0; i < need[t]; i++) {
    let best = null, bd = -1;
    for (let k = 0; k < 18; k++) { const a = R() * TAU, q = Math.sqrt(R()) * 0.7, u = Math.cos(a) * q, v = Math.sin(a) * q; let md = 9; out.forEach((o) => { md = Math.min(md, Math.hypot(o.u - u, o.v - v)); }); if (md > bd) { bd = md; best = { type: t, u, v, rot: R() * TAU }; } }
    out.push(best);
  }
  return out;
}
function drawMemPreview(cvEl) {
  const c = cvEl.getContext("2d"), W = cvEl.width, r = W * 0.45, cx = W / 2;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, W);
  c.fillStyle = "#DEB068"; c.strokeStyle = PAL.outline; c.lineWidth = 5; circ(c, cx, cx, r); c.fill(); c.stroke();
  c.fillStyle = "#C9442F"; circ(c, cx, cx, r * 0.86); c.fill();
  c.fillStyle = "rgba(255,240,205,.92)"; const R = rng(3);
  for (let i = 0; i < 26; i++) { const a = R() * TAU, q = Math.sqrt(R()) * r * 0.74; c.beginPath(); c.ellipse(cx + Math.cos(a) * q, cx + Math.sin(a) * q, r * 0.13, r * 0.1, R() * 3, 0, TAU); c.fill(); }
  const k = r / 1; // targets are in pizza units (dough radius ≈ 1)
  G.memory.targets.forEach((t) => drawToppingSprite(c, t.type, cx + t.u * k * 0.98, cx + t.v * k * 0.98, G.pizza.topR * k * 1.05, t.rot));
}
function memScore() {
  const M = G.memory, P = G.pizza, used = new Set(), tolR = 0.24;
  let sum = 0;
  for (const t of M.targets) {
    let bi = -1, bd = 9;
    P.toppings.forEach((p, i) => { if (p.type !== t.type || used.has(i)) return; const d = Math.hypot(p.x - t.u, p.y - t.v); if (d < bd) { bd = d; bi = i; } });
    if (bi >= 0) { used.add(bi); sum += clamp(1 - Math.max(0, bd - tolR) / tolR); }
  }
  const acc = M.targets.length ? Math.round((sum / M.targets.length) * 100) : 0;
  const cnt = toppingCounts(), need = G.order.need;
  const countOk = Object.keys(need).every((t) => cnt[t] === need[t]) && Object.keys(cnt).every((t) => t in need);
  const typesOk = Object.keys(need).every((t) => cnt[t] > 0) && Object.keys(cnt).every((t) => t in need);
  return { acc, countOk, typesOk, types: Object.keys(need).length, peeks: M.peeks };
}
function peekMemory() {
  const M = G.memory; if (!M || G.scene !== "toppings") return;
  M.peeks++;
  drawMemPreview($("#mem-peek-cv"));
  $("#mem-peek-note").textContent = M.peeks === 1 ? "ดูซ้ำได้ 1 ครั้ง ไม่เสียคะแนน" : "ดูซ้ำ −5 คะแนน";
  show("#mem-peek"); animIn($("#mem-peek"));
  clearTimeout(G.peekT); G.peekT = setTimeout(() => show("#mem-peek", false), 1700);
  $("#btn-peek small").textContent = "ครั้งต่อไป −5";
}
function layoutCustomer() {
  const d = G.cust; if (!d) return;
  const H = G.H, b = $("#bubble");
  const hidden = b.classList.contains("hide");
  if (hidden) { b.style.visibility = "hidden"; b.classList.remove("hide"); }
  const bh = b.offsetHeight || 240; // layout px = stage px (the stage is scaled as a whole)
  if (hidden) { b.classList.add("hide"); b.style.visibility = ""; }
  const BUB_TOP = G.st + 58;
  b.style.setProperty("--top", BUB_TOP + "px");
  const foot = orderFoot(); // r14: feet on the painted stone floor (image-anchored), clear of the Let's cook button
  const minH = DUCK_H * 0.95, maxH = DUCK_H * 1.4;
  const room = (bs) => foot - (BUB_TOP + bh * bs + BUB_TAIL + BUB_GAP);
  let bs = 1;
  if (room(1) < minH) bs = clamp((foot - minH - BUB_TOP - BUB_TAIL - BUB_GAP) / bh, 0.72, 1);
  const ch = clamp(room(bs), DUCK_H * 0.75, maxH);
  d.scale = ch / DUCK_H; d.y = foot;
  // wide sprites (Granny Sali) shift so their box clears the chef peek (order: chef bottom-left; serve: bottom-right)
  const im = duckImg(d), half = (im.width / im.height) * ch / 2;
  if (G.scene === "serve") d.x = clamp(SERVE_CUST_X - (G.wide ? 64 : 0), half - 8 - (G.wide ? 400 : 0), 390 - half);
  else { const cx = Math.min(390 - half + 10, Math.max(CUST_X, PEEK_HALF * 2 + 10 + half)); if (d.walking) d.tx = cx; else d.x = cx; }
  const bottom = foot - ch - BUB_TAIL - BUB_GAP; // bubble box bottom (tail tip sits BUB_GAP above the hat)
  b.style.scale = bs === 1 ? "" : bs.toFixed(3);
  b.style.top = Math.round(Math.max(BUB_TOP - bh * (1 - bs), bottom - bh)) + "px";
  G.L.bubBottom = bottom;
}

function beginStep(i) {
  G.step = i;
  const id = STEPS[i].id;
  enterScene(id);
}
function nextStep() {
  const i = G.step + 1;
  if (i >= STEPS.length) { goto("serve"); return; }
  const id = STEPS[i].id;
  if (id === "oven" || id === "slice") { G.step = i; goto(id); return; }
  stepJuice();
  beginStep(i);
}
function stepJuice() {
  const L = G.L;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; emit("sparkle", L.px + Math.cos(a) * L.R * 1.1, L.py + Math.sin(a) * L.R * 1.1, { vx: Math.cos(a) * 40, vy: Math.sin(a) * 40, max: 0.7, size: 1.2, drag: 2 }); }
  audio.star(G.step % 3);
  G.pizza.sqv -= 3;
  buzz([10, 30, 10]);
}

// pointer → stage coords
function toStage(e) { return { x: (e.clientX - G.ox) / G.s, y: (e.clientY - G.oy) / G.s }; }
function toU(p) { return { u: (p.x - G.L.px) / G.L.R, v: (p.y - G.L.py) / G.L.R }; }

const pizzaRender = () => {
  const P = G.pizza;
  if (P.dirty || P.wobble > 0.002 || Math.abs(P.squash) > 0.002) {
    renderPizza(G.pcv, P, G.t);
    P.dirty = false; P.ver = (P.ver || 0) + 1;
  }
};
function drawPizzaAt(c, x, y, scale = 1, sy = 1) {
  const R = G.L.R * scale, S = PSPAN * R;
  if (sy < 0.99) { drawTiltedPizza(c, G.pizza, G.pcv, x, y, S, sy, G.t); return; } // r20: seen at an angle the pizza has a real crust edge
  c.save(); c.translate(x, y); c.scale(1, sy);
  c.drawImage(G.pcv, -S / 2, -S / 2, S, S);
  c.restore();
}

// ── individual scenes ──────────────────────────────────────
const SCENES = {};

// r24: the home page in an upright window. Everything is measured from the stage height (never from window px), so any phone gets a place for each
// piece: tiles, daily card and Start from the bottom up, the logo from the top down, the characters in what is left.
// r25: the logo always stands in the middle: the chef on its right, Uncle Na on its left. It is as wide as it can be while the chef stays whole and big:
// either it fits between the two of them, or there is room for her below it.
const TITLE_TALL = 790, LOGO_H = 1.096; // logo + hanging sign: height per width
const logoTall = (w) => w * 0.822 + Math.max(w * 0.84, 162) * 0.3256; // the sign never gets narrower than a 16-letter shop name needs (css: .logo-panel)
function titleFit() {
  const H = G.H, u = clamp((H - 640) / 170), side = H < TITLE_TALL, room = Math.min(64, Math.max(0, extents().x1 - 390 - 6));
  const tb = Math.max(10, G.sb - 2 - lerp(10, 0, u)), th = lerp(76, 95, u), db = tb + th + 4, dh = lerp(66, 78, u), sb = db + dh + lerp(9, 12, u), sh = lerp(68, 84, u);
  const feet = Math.round(H - sb - sh - 7), ly = G.st + 48, cx = 313 + room, beside = 2 * (cx - 39 - 195), below = (feet - 258 - ly) / LOGO_H;
  const over = side ? (feet - ly - (heroDuck() ? 192 : 172)) / LOGO_H : 290; // on short screens the speech bubble still fits between the sign and Uncle Na's hat
  const lw = clamp(Math.min(Math.max(beside, below), over), 136, 290);
  return { side, tb, th, db, dh, sb, sh, feet, lw, lx: 195 - lw / 2, ly, cx, room, top: lw > beside + 1 ? ly + logoTall(lw) + 4 : G.st + 62 };
}
function layoutTitle() { // r23: everything that depends on the window's shape is set here, on entry and on every resize (the chef used to keep the wide x on a phone-shaped window)
  const el = $("#title-ui"), T = G.L.tt;
  el.classList.toggle("side", !!T && T.side);
  const w = T ? T.lw : clamp(G.H * 0.345, 222, 282), v = T ? { lx: T.lx, ly: T.ly, lw: w, tb: T.tb, th: T.th, db: T.db, dh: T.dh, bb: T.sb, bh: T.sh } : { lx: 195 - w / 2, ly: G.st + 10, lw: w };
  v.sw = Math.max(w * 0.84, 162); v.sh = v.sw * 0.3256; // Safari makes the sign taller than its aspect-ratio when it has padding: give it both sides
  for (const k in v) el.style.setProperty("--t-" + k, v[k].toFixed(1) + "px");
  fitShopName();
  if (!G.chef) return;
  if (G.wide) layoutTitleChef(); else layoutTitlePhone();
  if (!$("#chef-say").classList.contains("hide")) positionChefSpeech();
}
function layoutTitlePhone() { // phones and upright tablets: whole figures, shoes on the stone floor just above the Start sign
  const ch = G.chef, T = G.L.tt, td = $("#title-duck");
  ch.y = T.feet; ch.scale = clamp(T.feet - T.top, 150, T.room > 30 ? 285 : 262) / DUCK_H; ch.x = T.cx;
  if (heroDuck()) ch.scale = Math.min(ch.scale, Math.max((T.feet - T.ly - logoTall(T.lw) - 3) / 0.97, (T.cx - 195 - Math.max(T.lw * 0.84, 162) / 2 - 3) / 0.256) / 0.86 / DUCK_H); // a duck is wider than the children: it stays below the shop sign or beside it
  if (td) { td.style.bottom = Math.round(G.H - T.feet - 4) + "px"; td.style.left = Math.round(14 - T.room * 0.7) + "px"; }
}
function layoutTitleChef() {
  const ch = G.chef; if (!ch) return;
  ch.x = 440; ch.scale = 300 / DUCK_H;
  // r14: both title characters stand on the same painted stone-floor row of the wide room (image-anchored, incl. the r13 overscale)
  ch.y = Math.round(clamp(ovY(G.L.bgRoom ? G.L.bgRoom.toY(FLOOR_WIDE) : G.H * .84), G.H * .76, G.H - 56));
  const td = $("#title-duck"); if (td) { td.style.bottom = Math.round(G.H - ch.y - 4) + "px"; td.style.left = ""; }
}
SCENES.title = {
  enter() {
    G.chef = makeDuck(IMG["chef/l-body"] ? HUMAN : CHEF, 238, 0, 1); layoutTitle();
    G.chef.idleBob = true; G.chef.entrance = 0; G.chef.actor.hand = 1; // her hello never hides behind the speech bubble on her left
    requestAnimationFrame(() => { if (G.scene === "title") layoutTitle(); }); // again once the sign is measurable
    $("#t-title").textContent = GAME_TITLE;
    $("#t-shopname").textContent = save.names.shop;
    $("#t-sub").textContent = TAGLINE_EN;
    G.day = null; G.cust = null; G.order = null;
    G.tduck = makeDuck({ sprite: CUSTOMERS.na.sprite, pitch: 0.85 }, 0, 0, 1); G.tduck.mood = "happy"; loadPoses(CUSTOMERS.na.sprite);
    syncSoundIcon();
    G.chefLine = save.chefHi ? 1 + Math.floor(Math.random() * 2) : 0; save.chefHi = true; persist();
    applyNames();
    setTimeout(() => { if (G.scene === "title" && !G.trans && $("#namecard").classList.contains("hide")) checkRewards(); }, 3400);
    setTimeout(() => { if (G.scene === "title" && !G.trans) { chefSay(G.chefLine); greet(G.chef); } }, 900);
    setTimeout(() => { if (G.scene === "title" && G.tduck) { lookAt(G.tduck.actor, 0.9, -0.2, 2.4); greet(G.tduck); } }, 2300);
    // v6: ask the names once, gently, a moment after the chef has said hello
  },
  update(dt) {
    updateDuck(G.chef, dt); updateDuck(G.tduck, dt);
    if (G.sceneT > 5 && Math.random() < dt * 0.09) { const a = Math.random() < 0.5 ? G.chef : G.tduck, b = a === G.chef ? G.tduck : G.chef; greet(a); lookAt(b.actor, b === G.chef ? -0.9 : 0.9, 0, 1.8); } // now and then one of them says hello to the other
    drawDuckBox("#title-duck", G.tduck);
  },
  down(p) {
    const ch = G.chef;
    if (Math.abs(p.x - ch.x) < 70 * ch.scale && p.y < ch.y && p.y > ch.y - duckH(ch)) {
      quackDuck(ch, true); ch.hop = 0.45; buzz(12);
      burst("heart", ch.x, ch.y - duckH(ch) * 0.75, 3, 90, { max: 1.1, size: 1.1, g: -40 });
      chefSay(++G.chefLine);
    }
  },
};
// r24: the welcome page (js/welcome.js), shown once to a brand-new save
const keys = createKeyboard({ G, cv, changed: () => { if (G.scene === "welcome") SCENES.welcome.layout(); }, naming: () => G.scene === "welcome" && SCENES.welcome.state().step === 2 });
SCENES.welcome = createWelcome({ G, keys, $, audio, save: () => save, persist, buzz, show, animIn, wireBtn, goto, tapRipple, reduced, txt, uiLang, checkName, applyNames, applySettings, extents, ovInv,
  makeDuck, updateDuck, drawDuckS, duckH, HUMAN, heroHead, lookLayerKeys, drawAtmos, groundShadow, burst, track, offer: (done) => (boothMode ? done() : offerAccount(done)) });
const heroUI = createHeroPicker({ G, $, audio, save: () => save, buzz, show, animIn, wireBtn, tapRipple, heroHead, heroDuck, lookFor: (id) => lookFor(id), lookKey, lookLayerKeys, setHero: (id) => setHero(id), bonus: () => LOOK_TABS.some((t) => LOOK_PERKS[save.look[t.k]]) });
function quackDuckSilent(d) { d.flapV += 4; d.sqv -= 1; }

SCENES.order = {
  enter() {
    startCustomer();
    G.chef = chefPeek("L"); // polish-1202: the player's own chef peeks bottom-left (whole head in view), clear of the customer
    G.orderShown = false; G.waitT = 0; G.waitAt = 5; G.waitN = 0;
  },
  update(dt) {
    updateDuck(G.cust, dt); updateDuck(G.chef, dt); if (G.orderShown) this.wait(dt);
    if (!G.orderShown && !G.cust.walking) {
      G.orderShown = true;
      quackDuck(G.cust, true);
      const b = $("#bubble");
      b.classList.remove("in"); void b.offsetWidth; b.classList.add("in"); show("#bubble"); layoutCustomer();
      show("#btn-recipes", !G.memory && !G.day.secret); // a look-up in the recipe book, except where the recipe has to be remembered
      if (G.memory) G.memT = G.memory.previewS; // the take button appears after the preview hides
      else if (!guess.active()) setTimeout(() => { if (G.scene === "order" && !guess.active()) { show("#btn-take"); animIn($("#btn-take"), "pop"); } }, 450);
      fx("sparkle", G.cust.x, G.cust.y - duckH(G.cust) * 0.8, { n: 5, sp: 90 });
    }
    if (G.memory && G.memT > 0) {
      G.memT -= dt; $("#mem-n").textContent = Math.max(0, Math.ceil(G.memT));
      if (G.memT <= 0) { $("#mem-q").classList.remove("hide"); animIn($("#mem-q"), "pop"); audio.plink(0.9); show("#btn-take"); animIn($("#btn-take"), "pop"); }
    }
  },
  wait(dt) { // r32: a guest who waits does something now and then: smells the oven, looks around the shop, sways, or turns to the chef, who waves back
    G.waitT += dt; if (G.waitT < G.waitAt || reduced()) return; const A = G.cust.actor, n = G.waitN++ % 4; G.waitAt = G.waitT + 4.5 + Math.random() * 3; if (A.act) return;
    if (n === 0) { lookAt(A, 0.9, -0.2, 1.5); play(A, "sniff"); } else if (n === 1) { lookAt(A, -0.9, -0.5, 1.1); setTimeout(() => { if (G.scene === "order") lookAt(A, 0.8, -0.6, 1.1); }, 1200); }
    else if (n === 2) play(A, "dance"); else { lookAt(A, -0.6, 0.8, 1.4); play(A, "nod"); if (G.chef) setTimeout(() => { if (G.scene === "order" && G.chef) greet(G.chef); }, 450); }
  },
  draw(c) { shopDynamic(c); },
  down(p) {
    const d = G.cust;
    if (!d.walking && Math.abs(p.x - d.x) < 70 && p.y > d.y - duckH(d) && p.y < d.y) { quackDuck(d, true); d.hop = 0.45; burst("heart", d.x, d.y - duckH(d) * 0.8, 2, 60, { max: 1, g: -30 }); }
  },
};

// DOUGH ───────────
SCENES.dough = {
  enter() {
    setInstr("dough"); G.pizza.stage = "dough"; G.autoT = 0; G.cookT = 0; this.prog();
    G.mini = makeDuck({ sprite: G.cust.def.sprite, pitch: G.cust.def.pitch }, 0, 0, 1); G.mini.moodT = 0;
    setTimeout(() => { if (G.scene === "dough") say(hasReq("thin") ? "hello" : "good", true); }, 500);
  },
  band() { const t = doughTarget(); return [t - 0.05, t + 0.07]; },
  prog() { const P = G.pizza, t = doughTarget();
    if (P.dough >= t && !P.doughSnap) { P.dough = t; P.doughSnap = true; P.snapAt = G.t; tutHide(); audio.ding(); buzz(18); stepJuiceSmall(); }
    setProgress(clamp((P.dough - (G.wide ? 0.72 : 0.38)) / (t - (G.wide ? 0.72 : 0.38))), P.dough >= t - 0.06); },
  update(dt) {
    const P = G.pizza, [lo, hi] = this.band();
    P.wobble = Math.max(0, P.wobble - dt * 0.12);
    [P.squash, P.sqv] = spring(P.squash, P.sqv, 0, 300, 10, dt);
    if (!G.ptr && P.dough >= lo && P.dough <= hi) {
      G.autoT += dt;
      if (G.autoT > 0.7) this.finish();
    } else G.autoT = 0;
  },
  finish() {
    if (G.scene !== "dough") return;
    const P = G.pizza;
    // full marks within ±0.03 of the ring (scaled by the day's + mode's tolerance), falling off linearly after that
    P.scores.dough = doughScoreF(Math.abs(P.dough - doughTarget()), DF().tol);
    if (P.scores.dough >= 0.95) toast("แป้งสวยมาก!", "Perfect dough!");
    else if (P.scores.dough >= 0.7) toast("แป้งพร้อมแล้ว", "Dough ready");
    else toast("แป้งยังไม่ถึงวงนะ", "Not quite the ring", "warn");
    say(P.scores.dough >= 0.85 ? "good" : "oops", true);
    P.stage = "sauce"; P.dirty = true; P.wobble = 0.02;
    nextStep();
  },
  draw(c) {
    const L = G.L, P = G.pizza;
    // target ring + tolerance band
    const [lo, hi] = this.band(), T = doughTarget(), ok = P.dough >= lo && P.dough <= hi;
    c.save();
    c.strokeStyle = ok ? "rgba(42,140,122,.35)" : "rgba(255,243,220,.4)"; c.lineWidth = L.R * 0.12;
    circ(c, L.px, L.py, L.R * (T + 0.01)); c.stroke();
    c.setLineDash([10, 8]); c.lineDashOffset = -G.t * 20;
    c.strokeStyle = ok ? PAL.mint : PAL.outline; c.lineWidth = 3.5;
    circ(c, L.px, L.py, L.R * T); c.stroke();
    if (T > 1) { c.setLineDash([3, 9]); c.globalAlpha = 0.5; c.lineWidth = 2; circ(c, L.px, L.py, L.R); c.stroke(); }
    c.restore();
    pizzaRender(); drawPizzaAt(c, L.px, L.py);
    if (P.doughSnap && G.t - P.snapAt < .65) { c.save(); c.strokeStyle = "#e5ba65"; c.shadowColor = "#ffe5a4"; c.shadowBlur = 18; c.lineWidth = 5 * (1 - (G.t-P.snapAt)/.65); circ(c,L.px,L.py,L.R*T); c.stroke(); c.restore(); }
    if (!G.ptr && P.dough < 0.6) { // hint hand arrows
      const k = (G.t % 1.4) / 1.4;
      c.save(); c.globalAlpha = Math.sin(k * Math.PI);
      for (let i = 0; i < 4; i++) {
        const a = i * TAU / 4 + 0.6, r0 = L.R * (0.45 + k * 0.45);
        c.translate(0, 0);
        c.fillStyle = PAL.cream; c.strokeStyle = PAL.outline; c.lineWidth = 2.5;
        c.save(); c.translate(L.px + Math.cos(a) * r0, L.py + Math.sin(a) * r0); c.rotate(a);
        c.beginPath(); c.moveTo(10, 0); c.lineTo(-6, -9); c.lineTo(-6, 9); c.closePath(); c.fill(); c.stroke(); c.restore();
      }
      c.restore();
    }
  },
  down(p) {
    const P = G.pizza, L = G.L;
    G.ptr = { ...p, last: Math.hypot(p.x - L.px, p.y - L.py), acc: 0 };
    P.sqv += 2.2; P.dough = Math.min(doughTarget() + 0.16, P.dough + 0.01); P.wobble = Math.min(0.05, P.wobble + 0.015);
    fx("puff", p.x, p.y, { n: 3, sp: 55 });
    audio.squish(1 + (P.dough - 0.6) * 0.3); buzz(8);
    this.prog();
  },
  move(p) {
    const P = G.pizza, L = G.L, pt = G.ptr; if (!pt) return;
    const dist = Math.hypot(p.x - L.px, p.y - L.py);
    const dd = dist - pt.last;
    pt.last = dist;
    if (dd > 0 && dist < L.R * 1.6) {
      const T = doughTarget(), slow = P.dough > T ? 0.15 : P.dough > T - 0.1 ? 0.7 : 1;
      const g = (dd / L.R) * 0.42 * slow;
      P.dough = P.doughSnap ? T : Math.min(T + 0.12, P.dough + g);
      P.wobble = Math.min(0.06, P.wobble + g * 0.25);
      pt.acc += g;
      if (pt.acc > 0.05) { pt.acc = 0; audio.squish(0.9 + P.dough * 0.3); buzz(5); fx("puff", p.x, p.y, { n: 1, sp: 30, size: 0.8 }); }
      this.prog();
    }
  },
  up() {
    G.ptr = null; G.pizza.sqv -= 1.6; G.pizza.wobble = Math.min(0.06, G.pizza.wobble + 0.02);
    const P = G.pizza;
    if (P.dough > this.band()[1]) toast("ใหญ่ไปนิดนะ", "A bit too big", "warn");
  },
};

// SAUCE ───────────
SCENES.sauce = {
  enter() { setInstr("sauce"); G.pizza.stage = "sauce"; this.prog(); },
  prog() { const cov = coverage(G.pizza.sauceGrid, covRad()); G.pizza.sauceCov = cov; setProgress(cov / DF().sauceNeed, cov >= 0.7); if (cov >= 0.985 && !G.ptr) this.finish(); },
  update(dt) {
    const P = G.pizza;
    P.wobble = Math.max(0, P.wobble - dt * 0.1);
    [P.squash, P.sqv] = spring(P.squash, P.sqv, 0, 300, 10, dt);
  },
  finish() {
    const P = G.pizza;
    const cov = coverage(P.sauceGrid, covRad());
    P.scores.sauce = sauceScoreF(cov, P.spill, DF());
    if (P.scores.sauce > 0.85) toast("ซอสเนียนกริบ!", "Saucy!");
    say(P.scores.sauce >= 0.8 ? "good" : "oops", true);
    nextStep();
  },
  dab(u, v) {
    const P = G.pizza, d = P.dough, r = Math.hypot(u, v);
    if (r > d * (0.95 + getPerk("sauceRing"))) { P.spill += 0.04; if (P.spill >= 0.16 && !P.spillWarned) { P.spillWarned = true; toast("ซอสเลอะขอบแล้ว ทาด้านในนะ", "Keep the sauce off the crust", "warn"); } if (Math.random() < 0.25) fx("drop", G.L.px + u * G.L.R, G.L.py + v * G.L.R, { n: 1, sp: 60, a: Math.atan2(v, u) }); return; }
    const g = P.sauceCv.getContext("2d");
    const br = 0.15 * (1 + getPerk("sauceSpeed")); // hat-bolt: a wider brush = faster sauce
    g.save();
    g.beginPath(); g.arc(256, 256, (d * 0.88 / PSPAN) * 512, 0, TAU); g.clip();
    const x = u2p(u), y = u2p(v), R = (br / PSPAN) * 512;
    const shade = Math.random();
    const col = shade < 0.5 ? [216, 64, 47] : [196, 50, 36];
    const gr = g.createRadialGradient(x, y, 0, x, y, R);
    gr.addColorStop(0, `rgba(${col},0.95)`); gr.addColorStop(0.65, `rgba(${col},0.85)`); gr.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
    g.restore();
    markGrid(P.sauceGrid, u, v, br * 0.82);
    P.sauceAmt++; P.dirty = true;
  },
  stroke(a, b) {
    const L = G.L;
    const A = toU(a), B = toU(b);
    const len = Math.hypot(B.u - A.u, B.v - A.v);
    const n = Math.max(1, Math.ceil(len / 0.045));
    for (let i = 1; i <= n; i++) this.dab(lerp(A.u, B.u, i / n), lerp(A.v, B.v, i / n));
    if (len > 0.02) { G.pizza.sqv += reduced() ? 0 : .035; audio.sauceA(); if (Math.random() < 0.18) fx("drop", b.x, b.y, { n: 1, sp: 110, vy: -60 }); if (Math.random() < 0.05) fx("splat", b.x + (Math.random() - 0.5) * 20, b.y + (Math.random() - 0.5) * 20, { size: 0.7 }); }
  },
  draw(c) {
    const L = G.L;
    pizzaRender(); drawPizzaAt(c, L.px, L.py);
    if (G.ptr) drawLadle(c, G.ptr.x, G.ptr.y);
    else if (G.pizza.sauceAmt === 0) { // swirl hint
      const a = G.t * 3;
      drawLadle(c, L.px + Math.cos(a) * L.R * 0.45, L.py + Math.sin(a) * L.R * 0.45, 0.6);
    }
  },
  down(p) { G.ptr = { ...p }; this.dab(toU(p).u, toU(p).v); audio.sauceA(); buzz(5); G.pizza.sqv += 0.8; this.prog(); },
  move(p) {
    const pt = G.ptr; if (!pt) return;
    this.stroke(pt, p); pt.x = p.x; pt.y = p.y;
    G.lastBuzz = G.lastBuzz || 0; if (G.t - G.lastBuzz > 0.25) { buzz(4); G.lastBuzz = G.t; }
    this.prog();
  },
  up() { G.ptr = null; this.prog(); },
};
function drawLadle(c, x, y, alpha = 1) {
  c.save(); c.globalAlpha = alpha; c.translate(x, y);
  c.strokeStyle = PAL.outline; c.lineWidth = 3;
  c.fillStyle = "#D1A474"; c.save(); c.rotate(-0.7); rr(c, -5, -78, 10, 60, 5); c.fill(); c.stroke(); c.restore();
  c.fillStyle = "#E8E2D8"; ell(c, 0, 0, 20, 16); c.fill(); c.stroke();
  c.fillStyle = PAL.tomato; ell(c, 0, 1, 15, 11); c.fill();
  c.fillStyle = "rgba(255,255,255,.5)"; ell(c, -5, -3, 5, 2.4, -0.3); c.fill();
  c.restore();
}

// CHEESE ──────────
SCENES.cheese = {
  enter() { setInstr("cheese"); G.pizza.stage = "cheese"; G.emitT = 0; this.prog(); },
  prog() {
    const P = G.pizza, cov = coverage(P.cheeseGrid, covRad()), x = wantsCheese();
    P.cheeseCov = cov; P.cheese2 = cheeseExtra(P, cov);
    setProgress(x ? Math.min(cov / DF().cheeseNeed, 0.5 + P.cheese2 / 0.85 * 0.5) : cov / DF().cheeseNeed, cov >= 0.7);
    if (!G.order.craving && (x ? P.cheese2 >= 1 : cov >= 0.985) && !G.ptr && P.falling.length === 0) this.finish();
  },
  finish() {
    if (G.scene !== "cheese") return;
    const P = G.pizza;
    P.scores.cheese = clamp(coverage(P.cheeseGrid, covRad()) / DF().cheeseNeed);
    P.cheese2 = cheeseExtra(P, coverage(P.cheeseGrid, covRad()));
    if (wantsCheese()) { if (P.cheese2 >= 0.75) toast("ชีสเยอะสะใจ!", "Extra cheesy!"); else toast("ชีสยังไม่เยอะพอนะ", "Needs more cheese", "warn"); }
    else if (P.scores.cheese > 0.85) toast("ชีสเยิ้ม ๆ!", "So cheesy!");
    say(P.scores.cheese >= 0.8 && (!wantsCheese() || P.cheese2 >= 0.75) ? "good" : "oops", true);
    P.falling.length = 0;
    nextStep();
  },
  update(dt) {
    const P = G.pizza;
    [P.squash, P.sqv] = spring(P.squash, P.sqv, 0, 300, 10, dt);
    if (G.ptr) {
      G.emitT += dt;
      while (G.emitT > 0.022) {
        G.emitT -= 0.022;
        const c = toU(G.ptr);
        for (let k = 0; k < 2; k++) {
          const a = Math.random() * TAU, q = Math.sqrt(Math.random()) * 0.2;
          P.falling.push({ u: c.u + Math.cos(a) * q, v: c.v + Math.sin(a) * q - 0.02, t: 0, dur: 0.18 + Math.random() * 0.12, rot: Math.random() * TAU, len: 0.05 + Math.random() * 0.04 });
        }
      }
    }
    if (P.lastBorn && G.t - P.lastBorn < 0.32) P.dirty = true; // patch fade-in
    let landed = false;
    for (let i = P.falling.length - 1; i >= 0; i--) {
      const f = P.falling[i]; f.t += dt;
      if (f.t >= f.dur) { P.falling.splice(i, 1); this.land(f); landed = true; }
    }
    if (landed) { this.prog(); if (G.t - (G.cheesePuffT || 0) > .22 && G.ptr) { G.cheesePuffT = G.t; P.sqv += reduced() ? 0 : .15; fx("puff", G.ptr.x, G.ptr.y, { size:.24, sp:16 }); } }
  },
  land(f) {
    const P = G.pizza, r = Math.hypot(f.u, f.v), L = G.L;
    if (r > P.dough * 0.93) { if (Math.random() < 0.3) emit("crumb", L.px + f.u * L.R, L.py + f.v * L.R, { vx: f.u * 30, vy: f.v * 30 + 10, max: 0.6, col: "#F6DC93", size: 1, rot: f.rot, drag: 3 }); return; }
    const g = P.cheeseCv.getContext("2d");
    const x = u2p(f.u), y = u2p(f.v), k = 512 / PSPAN;
    // v4: raw shred where it landed (melts away after the cheese step); the painted patches come from csites
    const cs = PSPAN / PN, ci = Math.min(PN * PN - 1, Math.floor((f.v + 1.3) / cs) * PN + Math.floor((f.u + 1.3) / cs));
    const n = P.cheeseCnt[ci]++;
    if (n < 2) {
      g.save();
      g.beginPath(); g.arc(256, 256, (P.dough * 0.85 / PSPAN) * 512, 0, TAU); g.clip(); // stay inside the crust
      g.translate(x, y); g.rotate(f.rot);
      const len = f.len * k * 0.5, w = 0.022 * k;
      g.fillStyle = "#FBEBC2"; g.strokeStyle = "rgba(196,150,80,.45)"; g.lineWidth = 1;
      rr(g, -len / 2, -w / 2, len, w, w / 2); g.fill(); g.stroke();
      g.fillStyle = "rgba(255,255,246,.6)"; rr(g, -len / 2 + 2, -w / 2 + 1, len * 0.5, w * 0.3, w * 0.15); g.fill();
      g.restore();
    }
    markGrid(P.cheeseGrid, f.u, f.v, 0.075);
    markLvl(P.cheeseLvl, f.u, f.v, 0.075);
    P.cheeseAmt++; P.dirty = true;
    for (const st of P.csites) {
      if (st.on || Math.abs(st.u - f.u) > 0.2 || Math.abs(st.v - f.v) > 0.2) continue;
      let hit = 0, tot = 0;
      for (let dv = -2; dv <= 2; dv++) for (let du = -2; du <= 2; du++) {
        const i = Math.floor((st.u + 1.3) / cs) + du, j = Math.floor((st.v + 1.3) / cs) + dv;
        if (i < 0 || j < 0 || i >= PN || j >= PN || du * du + dv * dv > 5) continue;
        tot++; if (st.layer2 ? P.cheeseLvl[j * PN + i] >= (P.lvlX || 999) : P.cheeseGrid[j * PN + i]) hit++;
      }
      if (hit >= tot * 0.5) { st.on = true; st.born = G.t; P.lastBorn = G.t; }
    }
    if (Math.random() < 0.08) emit("crumb", L.px + f.u * L.R, L.py + f.v * L.R, { vx: (Math.random() - 0.5) * 60, vy: -40, g: 200, max: 0.4, col: "#F6DC93", size: 0.7, rot: f.rot, vr: 6 });
  },
  draw(c) {
    const L = G.L, P = G.pizza;
    pizzaRender(); drawPizzaAt(c, L.px, L.py);
    for (const f of P.falling) {
      const k = f.t / f.dur, h = (1 - k) * 34, sc = 1 + (1 - k) * 0.7;
      const x = L.px + f.u * L.R, y = L.py + f.v * L.R - h;
      c.save(); c.translate(x, y); c.rotate(f.rot + k * 2); c.scale(sc, sc);
      const len = f.len * L.R, w = 0.024 * L.R;
      c.fillStyle = "#F6DF95"; c.strokeStyle = "rgba(190,145,70,.85)"; c.lineWidth = 1;
      rr(c, -len / 2, -w / 2, len, w, w / 2); c.fill(); c.stroke();
      c.restore();
    }
    const at = G.ptr || (P.cheeseAmt === 0 ? { x: L.px + Math.sin(G.t * 2) * L.R * 0.5, y: L.py - 10, hint: true } : null);
    if (at) drawCheeseBlock(c, at.x, at.y - 40, at.hint ? 0.88 : 1);
  },
  down(p) { G.ptr = { ...p, t0: G.t }; G.emitT = 0.03; buzz(5); audio.cheeseA(); },
  move(p) {
    const h = G.ptr; if (!h) return; const L = G.L, P = G.pizza, d = Math.hypot(p.x - h.x, p.y - h.y); if (d > 1.5) audio.cheeseA();
    // r32: cheese also falls along the way, not only with time, so a quick stroke leaves a trail instead of a few shreds
    const step = L.R * 0.06; let k = step - (h.run || 0); h.run = ((h.run || 0) + d) % step;
    for (; k <= d && P.falling.length < 160; k += step) { const q = k / d, a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 0.14, c = toU({ x: lerp(h.x, p.x, q), y: lerp(h.y, p.y, q) }); P.falling.push({ u: c.u + Math.cos(a) * r, v: c.v + Math.sin(a) * r - 0.02, t: 0, dur: 0.18 + Math.random() * 0.12, rot: Math.random() * TAU, len: 0.05 + Math.random() * 0.04 }); }
    h.x = p.x; h.y = p.y;
  }, // one grater stroke per ≥90 ms of movement
  up() {
    // quick taps barely drop any cheese: remind the player it's press-and-hold
    if (G.ptr && G.t - G.ptr.t0 < 0.22 && (!G.holdHintT || G.t - G.holdHintT > 4)) { G.holdHintT = G.t; toast("กดค้างไว้นะ แล้วค่อยลาก", "Press and hold, then drag", "warn"); }
    G.ptr = null;
  },
};
function drawCheeseBlock(c, x, y, a) {
  // loop mockups-in: grated-cheese bowl (approved B) in place of the painted white wedge
  const im = IMG["cheese-bowl"];
  c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(-0.15 + Math.sin(G.t * 20) * (G.ptr ? 0.05 : 0));
  if (im) {
    const w = 80, h = w * im.height / im.width;
    c.fillStyle = "rgba(90,40,20,.22)"; ell(c, 2, h * 0.36, w * 0.42, 8); c.fill();
    c.imageSmoothingQuality = "high";
    c.drawImage(im, -w / 2, -h / 2, w, h);
  } else {
    c.strokeStyle = PAL.outline; c.lineWidth = 3;
    c.fillStyle = "#F4D176";
    c.beginPath(); c.moveTo(-26, 12); c.lineTo(26, 12); c.lineTo(26, -6); c.lineTo(-10, -22); c.lineTo(-26, -6); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#F8E5AA"; c.beginPath(); c.moveTo(-26, -6); c.lineTo(-10, -22); c.lineTo(26, -6); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#E5B44D"; [[-14, 2, 4], [6, 4, 3], [16, -1, 2.5]].forEach(([hx, hy, hr]) => { circ(c, hx, hy, hr); c.fill(); });
  }
  c.restore();
}

// TOPPINGS ────────
SCENES.toppings = {
  enter() {
    setInstr("toppings"); G.pizza.stage = "toppings"; G.pizza.shredA = 1; G.held = null; half.enter(); layoutTrays(); orderChips(); this.prog();
    if(G.order.craving) { show('#ai-pantry'); $('#i-th').textContent=G.order.craving.secret?(G.dq?'วางหน้าตามสูตรที่จำไว้':'วางหน้าตามออเดอร์พิเศษ'):'เลือกหน้าแล้วจัดวางตามใจเชฟ'; $('#i-en').textContent=G.order.craving.secret?'กระจายให้ทั่ว · ใส่เพิ่มได้ตามใจ':G.aiAdaptation.hint; }
    if (G.memory) { show("#btn-peek"); $("#btn-peek small").textContent = G.memory.peeks ? "ครั้งต่อไป −5" : "ไม่เสียคะแนน 1 ครั้ง"; $("#i-th").textContent = "วางท็อปปิ้งจากความจำ ให้ครบและตรงที่"; $("#i-en").textContent = "Place the toppings from memory"; }
  },
  prog() {
    if(G.order.craving?.secret) { const need=G.order.craving.need, cnt=toppingCounts(); let m=0,tot=0; for(const t in need){m+=Math.min(cnt[t]||0,need[t]);tot+=need[t];} G.pizza.topStats={m:1,tot:1,extra:0,wrong:0}; setProgress(G.dq?Math.min(1,G.pizza.toppings.length/6):m/tot,G.pizza.toppings.length>0); orderChips(); return; }
    if(G.order.craving) { G.pizza.topStats={m:1,tot:1,extra:0,wrong:0}; setProgress(Math.min(1,G.pizza.toppings.length/6),true); orderChips(); return; }
    const rec = G.order.need, cnt = toppingCounts();
    let m = 0, tot = 0, extra = 0, wrong = 0;
    for (const t in rec) { m += Math.min(cnt[t] || 0, rec[t]); tot += rec[t]; extra += Math.max(0, (cnt[t] || 0) - rec[t]); }
    for (const t in cnt) if (!(t in rec)) wrong += cnt[t];
    let astray = 0; if (half.on()) { const T = half.tally(); ({ m, tot, extra, wrong } = T); astray = T.astray.length; } // two recipes: each side is counted by itself
    G.pizza.topStats = { m, tot, extra, wrong, astray };
    if (G.memory) { const placed = G.pizza.toppings.length; setProgress(placed / tot, placed / tot >= 0.5); orderChips(); return; }
    const perfect = m === tot && extra === 0 && wrong === 0;
    setProgress(m / tot, m / tot >= 0.5);
    $("#btn-done").classList.toggle("pulse", perfect);
    if (perfect && !G.pizza.topPerfectShown) { G.pizza.topPerfectShown = true; toast("ครบตามสูตร!", "Recipe complete!"); audio.ding(); stepJuiceSmall(); say("good", true); }
    if (!perfect) G.pizza.topPerfectShown = false;
    orderChips();
  },
  finish() {
    if (G.scene !== "toppings") return;
    if(G.order.craving) {G.pizza.scores.toppings=PondAI.spatialBalance(aiPizza()).score/100;G.pizza.offRecipe={};G.held=null;nextStep();return;}
    const st = G.pizza.topStats;
    // review fix: the first "done" with off-recipe pieces still on is held back once with a clear hint (they cost points)
    if (!G.memory && st.wrong > 0 && !G.pizza.offWarned) {
      G.pizza.offWarned = true; audio.wrongA(); buzz([20, 40, 20]);
      toast("ยังมีของนอกสูตรบนพิซซ่า แตะชิ้นที่มีวงแดงเพื่อเอาออก", "Off-recipe piece still on · tap it to remove", "warn");
      const ch = document.querySelector("#o-chips"); if (ch) animIn(ch, "shake");
      return;
    }
    if (st.astray && !G.pizza.sideWarned) { // the same for a piece on the wrong half
      G.pizza.sideWarned = true; audio.wrongA(); buzz([20, 40, 20]); toast("ยังมีชิ้นที่อยู่ผิดครึ่ง แตะชิ้นที่มีวงเพื่อย้าย", "A piece is on the wrong half · tap the ringed one", "warn"); const ch = document.querySelector("#o-chips"); if (ch) animIn(ch, "shake");
      return;
    }
    // r32: the same for a piece that is still missing (it costs the third star)
    const lack = G.memory || G.pizza.missWarned ? [] : missingTops();
    if (lack.length) {
      G.pizza.missWarned = true; audio.wrongA(); buzz([20, 40, 20]); const [t, n] = lack[0], where = half.on() ? half.where(lack) : ["", ""]; // which half it belongs to
      toast(lack.length > 1 ? `${where[0]}ยังขาดอีก ${lack.reduce((a, x) => a + x[1], 0)} ชิ้น` : `${where[0]}ยังขาด${TOPPINGS[t].th} ${n} ชิ้น`, (lack.length > 1 ? "Some toppings are missing" : `${n} more ${TOPPINGS[t].en || t}`) + where[1], "warn");
      const ch = document.querySelector("#o-chips"); if (ch) animIn(ch, "shake");
      return;
    }
    // v5: off-recipe pieces left on the pizza clearly cost points (−15 each on the toppings part) and are listed on the result
    G.pizza.scores.toppings = clamp(st.m / st.tot - (DF().extraPen ?? 0.07) * st.extra - 0.15 * st.wrong);
    if (G.memory) { G.memResult = memScore(); G.pizza.scores.toppings = clamp(0.5 * G.pizza.scores.toppings + 0.5 * G.memResult.acc / 100); show("#btn-peek", false); show("#mem-peek", false); }
    G.pizza.offRecipe = Object.fromEntries(Object.entries(toppingCounts()).filter(([t]) => !(t in G.order.need)));
    G.held = null;
    say(st.m === st.tot && !st.wrong && !st.extra && !st.astray ? "good" : "oops", true);
    nextStep();
  },
  update(dt) {
    const P = G.pizza;
    [P.squash, P.sqv] = spring(P.squash, P.sqv, 0, 300, 10, dt);
    if (P.shredA > 0) { P.shredA = Math.max(0, P.shredA - dt * 1.6); P.dirty = true; } // v4: raw shreds melt into the patches
    let anim = false;
    for (const p of P.toppings) {
      if (p.s !== 1) {
        [p.s, p.sv] = spring(p.s, p.sv || 0, 1, 380, 14, dt);
        if (Math.abs(p.s - 1) < 0.003 && Math.abs(p.sv) < 0.02) p.s = 1;
        anim = true;
      }
    }
    if (anim) P.dirty = true;
  },
  draw(c) {
    const L = G.L;
    pizzaRender(); drawPizzaAt(c, L.px, L.py); const two = half.on(); if (two) half.draw(c);
    // trays
    const rec = G.order.need;
    // review fix: off-recipe pieces still on the pizza get a pulsing coral ring (tap or drag them off)
    if (!G.memory && !G.order.craving) {
      const rr = G.pizza.topR * L.R * 1.25, pulse = reduced() ? 1 : 0.75 + 0.25 * Math.sin(G.t * 6);
      c.save(); c.strokeStyle = PAL.deepCoral; c.lineWidth = 3; c.setLineDash([5, 4]); c.globalAlpha = pulse;
      for (const t of G.pizza.toppings) if (!(t.type in rec)) { circ(c, L.px + t.x * L.R, L.py + t.y * L.R, rr); c.stroke(); }
      c.restore();
    }
    L.trays.forEach((t, i) => {
      const needed = t.type in rec && !G.memory && !two;
      c.save(); c.translate(t.x, t.y);
      const bw = L.bowlW, im = BOWL[t.type]; if (!im) { c.restore(); return; }
      const bh = bw * im.height / im.width;
      c.fillStyle = "rgba(90,40,20,.24)"; ell(c, 2, bh * 0.42, bw * 0.46, 9); c.fill();
      c.imageSmoothingQuality = "high";
      c.drawImage(im, -bw / 2, -bh / 2 - 2, bw, bh);
      if (two && t.type in rec) half.badge(c, t.type, bw * 0.375, -bh * 0.4); // which half it is for
      else if (needed) { // little mint check badge for recipe items
        const bx = bw * 0.375, by = -bh * 0.4;
        c.fillStyle = PAL.mint; c.strokeStyle = "rgba(107,62,42,.8)"; c.lineWidth = 2; circ(c, bx, by, 9); c.fill(); c.stroke();
        c.strokeStyle = "#fff"; c.lineWidth = 2.6; c.beginPath(); c.moveTo(bx - 4.5, by); c.lineTo(bx - 1, by + 3.5); c.lineTo(bx + 4.5, by - 3); c.stroke();
      } else if (!G.memory && G.order.reqs.some((r) => r.top === t.type || (r.type === "nospicy" && TOPPINGS[t.type].spicy))) {
        const bx = bw * 0.375, by = -bh * 0.4; // "customer said no" badge
        c.fillStyle = PAL.deepCoral; c.strokeStyle = "rgba(107,62,42,.8)"; c.lineWidth = 2; circ(c, bx, by, 9); c.fill(); c.stroke();
        c.strokeStyle = "#fff"; c.lineWidth = 2.6; c.beginPath(); c.moveTo(bx - 3.5, by - 3.5); c.lineTo(bx + 3.5, by + 3.5); c.moveTo(bx + 3.5, by - 3.5); c.lineTo(bx - 3.5, by + 3.5); c.stroke();
      }
      c.restore();
    });
    if (G.held) {
      const h = G.held;
      // lifted piece: bigger, shadow further away
      drawToppingSprite(c, h.type, h.x, h.y, G.pizza.topR * L.R * 1.3, h.rot);
    }
  },
  down(p) {
    const L = G.L, P = G.pizza;
    const tray = L.trays.find((t) => Math.abs(p.x - t.x) < L.bowlW / 2 + 3 && Math.abs(p.y - t.y) < 40);
    if (tray) {
      G.held = { type: tray.type, x: p.x, y: p.y - 26, rot: Math.random() * TAU, from: "tray", sx: p.x, sy: p.y, moved: false };
      audio.pop(1.1); buzz(6);
      return;
    }
    // pick existing piece off the pizza
    let best = -1, bd = 1e9;
    P.toppings.forEach((t, i) => { const d = Math.hypot(L.px + t.x * L.R - p.x, L.py + t.y * L.R - p.y); if (d < bd) { bd = d; best = i; } });
    if (best >= 0 && bd < P.topR * L.R * 1.6) {
      const t = P.toppings.splice(best, 1)[0];
      G.held = { type: t.type, x: p.x, y: p.y - 26, rot: t.rot, from: "pizza", back: t, sx: p.x, sy: p.y, moved: false };
      P.dirty = true; audio.pop(0.9); buzz(6); this.prog();
    } else if (half.on()) half.touch(p);
  },
  move(p) {
    const h = G.held; if (!h) return;
    h.x = p.x; h.y = p.y - 26;
    if (Math.hypot(p.x - h.sx, p.y - h.sy) > 10) h.moved = true;
  },
  cancel() { const h = G.held; G.held = null; if (h && h.back) { G.pizza.toppings.push(h.back); G.pizza.dirty = true; this.prog(); } },
  up(p) {
    const h = G.held; if (!h) return;
    G.held = null;
    const L = G.L, P = G.pizza;
    let x = h.x, y = h.y;
    if (h.from === "pizza" && !h.moved && !G.memory && !G.order.craving && !(h.type in G.order.need)) { // review fix: a tap removes an off-recipe piece
      burst("flour", x, y, 5, 60, { max: 0.5 }); audio.pop(0.7); this.prog();
      toast("เอาออกแล้ว", "Removed", "warn"); return;
    }
    if (h.from === "pizza" && !h.moved && half.on() && h.type in G.order.need) { P.toppings.push(half.tapPiece(h.back)); P.dirty = true; this.prog(); return; } // half and half: a tap chooses the half, or sends a stray piece home
    if (h.from === "tray" && !h.moved) { // tap on tray: piece hops to a free spot
      const spot = half.on() ? half.spot() : freeSpot();
      x = L.px + spot.u * L.R; y = L.py + spot.v * L.R;
    }
    const u = (x - L.px) / L.R, v = (y - L.py) / L.R;
    if (Math.hypot(u, v) < P.dough * 0.84) this.place(h.type, u, v, h.rot);
    else {
      burst("flour", x, y, 5, 60, { max: 0.5 });
      audio.pop(0.7); if (h.from === "tray" && Math.hypot(u, v) < P.dough * 1.15) toast("ขอบวางไม่ได้ วางด้านในนะ", "Not on the crust", "warn");
      if (h.from === "pizza") toast("เอาออกแล้ว", "Removed", "warn");
    }
  },
  place(type, u, v, rot) {
    const P = G.pizza, L = G.L;
    P.toppings.push({ type, x: u, y: v, rot, s: 1.6, sv: 0, k: 0.9 + Math.random() * 0.2 });
    P.dirty = true; P.sqv += reduced() ? 0 : .7;
    const rec = G.order.need;
    const cnt = toppingCounts();
    const px = L.px + u * L.R, py = L.py + v * L.R;
    fx("puff", px, py, {n:2,size:.35,sp:25});
    if (G.memory || G.order.craving) { audio.toppingA(TOP_PITCH[type] || 1); buzz(10); fx("pop", px, py, { size: 0.8 }); this.prog(); return; } // from memory: no hints
    const side = half.on() ? half.landed(type, u) : "";
    if (side === "astray") { audio.wrongA(); buzz([20, 40, 20]); react("meh"); fx("pop", px, py, { size: 0.8 }); this.prog(); return; }
    if (!(type in rec)) {
      emit("x", px, py, { max: 0.8 }); audio.wrongA(); buzz([20, 40, 20]);
      const asked = G.order.reqs.find((r) => r.top === type || (r.type === "nospicy" && TOPPINGS[type].spicy));
      if (asked) toast(reqText(asked).th + "!", "The customer said no!", "warn");
      else toast("ไม่อยู่ในสูตร แตะหรือลากออกนะ", "Not in the recipe · tap or drag it off", "warn");
      say(TOPPINGS[type].spicy && hasReq("nospicy") ? "spicy" : "oops", true);
      setTimeout(() => { const ch = document.querySelector("#o-chips"); if (ch) animIn(ch, "shake"); }, 0);
    } else {
      const pitch = TOP_PITCH[type] || 1;
      audio.toppingA(pitch); if (cnt[type] <= rec[type]) audio.correctA(cnt[type]); buzz(10);
      const over = side ? side === "extra" : cnt[type] > rec[type]; // half and half counts each side by itself
      if (cnt[type] === rec[type]) react("happy"); else if (over) react("meh"); // fix1201 r2: the customer card reacts
      fx("pop", px, py, { size: 0.9 }); fx("sparkle", px, py, { n: 2, sp: 60, size: 0.8 });
      if (over) toast("เกินสูตรแล้ว", "Too many!", "warn");
    }
    this.prog();
  },
};
// r29: one step back, for a piece or a cut that landed wrong
function canUndo() { const P = G.pizza; return !!P && !G.trans && ((G.scene === "toppings" && P.toppings.length > 0 && !G.held) || (G.scene === "slice" && P.cuts.length > 0 && !G.sliceFinished)); }
function syncUndo() {
  const on = canUndo() || (G.scene === "toppings" && !!G.held && G.pizza.toppings.length > 0), el = $("#btn-undo"); if (on === el.classList.contains("hide")) { show("#btn-undo", on); if (on) { placeUndo(); animIn(el, "pop"); } }
}
function placeUndo() { // left edge, just above the bowls (toppings) or the progress bar (cutting)
  const bar = $("#bottom"), el = $("#btn-undo"), top = G.scene === "toppings" && !G.wide ? G.L.trayY - 86 : bar.offsetTop - el.offsetHeight - 8; el.style.left = (G.wide ? Math.round(G.wx0) : 8) + "px"; el.style.top = Math.round(top) + "px";
}
function undoStep() {
  if (!canUndo()) return; const P = G.pizza, L = G.L; let x = L.px, y = L.py;
  if (G.scene === "toppings") { const t = P.toppings.pop(); x += t.x * L.R; y += t.y * L.R; burst("flour", x, y, 5, 60, { max: 0.5 }); } else { P.cuts.pop(); P.sep = 0; G.sliceDoneT = 0; G.guideLit = null; P.ver = (P.ver || 0) + 1; }
  P.dirty = true; audio.pop(0.7); buzz(8); SCENES[G.scene].prog(); syncUndo();
}
function stepJuiceSmall() { const L = G.L; burst("sparkle", L.px, L.py, 10, 180, { max: 0.8, size: 1.2 }); }
function freeSpot() {
  const P = G.pizza;
  let best = null, bs = -1;
  for (let k = 0; k < 24; k++) {
    const a = Math.random() * TAU, q = Math.sqrt(Math.random()) * P.dough * 0.72;
    const u = Math.cos(a) * q, v = Math.sin(a) * q;
    let md = 9;
    P.toppings.forEach((t) => { md = Math.min(md, Math.hypot(t.x - u, t.y - v)); });
    if (md > bs) { bs = md; best = { u, v }; }
  }
  return best;
}

// OVEN ────────────
SCENES.oven = {
  enter() {
    setInstr("oven"); G.pizza.stage = "oven"; G.pizza.shredA = 0; G.pizza.dirty = true;
    G.ov = { phase: "load", y: G.L.peelY, vy: 0, k: 0, outT: 0, zone: "" };
    G.chef = chefPeek("R", 1.1);
    show("#btn-pull", false);
  },
  update(dt) {
    const ov = G.ov, L = G.L, P = G.pizza, Z = bakeZone();
    if (G.chef) { updateDuck(G.chef, dt); G.chef.lookX = 1; }
    const mouthY = L.mouthY;
    if (ov.phase === "load") {
      if (!G.ptr) [ov.y, ov.vy] = spring(ov.y, ov.vy, L.peelY, 160, 14, dt);
    } else if (ov.phase === "slide") {
      ov.k = Math.min(1, ov.k + dt * 2.6);
      ov.y = lerp(ov.y0, mouthY, easeInOutCubic(ov.k));
      if (ov.k >= 1) {
        ov.phase = "bake"; audio.thud(); audio.fireStart(); buzz(25); G.shake = reduced() ? 0 : 1.5;
        if (G.tut) tutHide();
        setTimeout(() => { if (G.scene === "oven" && G.ov.phase === "bake") tutShow("oven2"); }, 600);
        setInstr("oven2"); show("#btn-pull"); animIn($("#btn-pull"), "pop");
        burst("sparkle", L.px, mouthY, 8, 120, { max: 0.6, col: "#F5CF84" });
      }
    } else if (ov.phase === "bake") {
      const prev = P.bake;
      if (G.tut && !$("#tut").classList.contains("hide")) return;
      P.bake += (DF().rate || BAKE.rate) * dt; // loop r1: needle speed rises with the level
      P.dirtyT = (P.dirtyT || 0) + dt; if (P.dirtyT > 0.06) { P.dirty = true; P.dirtyT = 0; }
      if (Math.random() < dt * 9) audio.crackle();
      if (prev < Z.lo - 0.22 && P.bake >= Z.lo - 0.22 && G.mini) { play(G.mini.actor, "sniff"); if (G.chef) play(G.chef.actor, "sniff"); } // the smell reaches the guest just before it is done
      if (prev < Z.lo && P.bake >= Z.lo) { audio.plink(1.5); buzz(12); toast(hasReq("crisp") ? "อีกนิดให้กรอบ…" : "ตอนนี้แหละ!", hasReq("crisp") ? "A bit more for crispy…" : "Now!"); }
      if (hasReq("crisp") && prev < Z.clo && P.bake >= Z.clo) { audio.plinkCrisp(); buzz(12); toast("กรอบแล้ว เอาออก!", "Crispy now!"); }
      if (prev < Z.hi && P.bake >= Z.hi) { audio.warnTick(1); audio.error(); toast("ใกล้ไหม้แล้ว! รีบเอาออก", "Almost burnt · take it out!", "warn"); react("meh"); } // review: clear pre-burn warning (+ gauge label / hot button below)
      $("#btn-pull").classList.toggle("hot", P.bake >= Z.hi && P.bake < BAKE.burnt);
      if (prev < BAKE.burnt - 0.05 && P.bake >= BAKE.burnt - 0.05) { audio.warnTick(2); buzz(8); } // loop r2: nearly burnt
      if (P.bake > 0.55 && Math.random() < dt * 3) fx("steam", L.px + (Math.random() - 0.5) * 120, mouthY - 30, { size: 0.9 });
      if (P.bake > BAKE.burnt && Math.random() < dt * 8) emit("smoke", L.px + (Math.random() - 0.5) * 100, mouthY - 40, { vy: -50, vx: (Math.random() - 0.5) * 30, max: 1.6, size: 1 });
      if (P.bake >= BAKE.max) this.pull();
    } else if (ov.phase === "out") {
      ov.outT += dt;
      ov.y = lerp(mouthY, L.peelY, easeOutBack(clamp(ov.outT / 0.55)));
      // v4 quick win: hot pizza keeps steaming on the peel
      if (ov.outT > 0.35 && Math.random() < dt * 6) fx("steam", L.px + (Math.random() - 0.5) * L.R * 1.1, ov.y - 10 + (Math.random() - 0.5) * L.R * 0.3, { size: 1 });
      if (ov.outT > 1.5 && !ov.done) { ov.done = true; nextStep(); }
    }
  },
  pull() {
    const ov = G.ov, P = G.pizza, Z = bakeZone(); if (ov.phase !== "bake") return;
    // review fix: a clearly-too-early tap (still raw) no longer ends the bake — the button stays, with a hint
    if (P.bake < Z.lo - 0.15) { audio.pop(0.8); buzz(8); toast("ยังดิบอยู่ รออีกนิดนะ", "Still raw · wait for the green", "warn"); animIn($("#btn-pull"), "pop"); return; }
    $("#btn-pull").classList.remove("hot");
    ov.phase = "out"; ov.outT = 0; audio.fireStop(); audio.whoosh(); show("#btn-pull", false);
    const b = P.bake;
    const s = bakeScoreF(b, Z, DF());
    P.scores.bake = s;
    P.crispOk = b >= Z.clo && b <= Z.chi;
    P.dirty = true;
    const L = G.L, crisp = hasReq("crisp");
    if (s === 1) {
      ov.zone = "perfect"; audio.ding(); buzz([15, 40, 15, 40, 30]); setTimeout(() => { fx("sparkle", L.px, L.peelY - 20, { n: 6, sp: 170, size: 1.2 }); fx("twinkle", L.px, L.peelY - 20, { n: 4, sp: 120, size: 1.1 }); }, 300);
      if (crisp && !P.crispOk) toast("สุกดี แต่ยังไม่กรอบพิเศษ", "Good, but not extra crispy", "warn"); else toast(crisp ? "กรอบกำลังดี!" : "สุกกำลังดี!", crisp ? "Perfectly crispy!" : "Perfect bake!");
    }
    else if (b < Z.lo) { ov.zone = "under"; toast("ยังไม่ค่อยสุกนะ", "A little underbaked", "warn"); audio.error(); }
    else if (b <= BAKE.burnt) { ov.zone = "over"; toast("เกรียมไปนิด…", "A bit overdone", "warn"); audio.error(); }
    else { ov.zone = "burnt"; toast("ไหม้แล้ว…", "Oops, burnt", "warn"); audio.error(); for (let i = 0; i < 8; i++) setTimeout(() => emit("smoke", L.px + (Math.random() - 0.5) * 120, L.peelY - 20, { vy: -60, max: 1.5 }), i * 80); }
    setTimeout(() => { if (G.scene === "oven") say(s === 1 && (!crisp || P.crispOk) ? "good" : "oops", true); }, 650);
    setTimeout(() => { for (let i = 0; i < 4; i++) fx("steam", L.px + (Math.random() - 0.5) * 140, L.peelY - 14, { size: 1.15 }); if (!reduced()) G.shake = Math.max(G.shake, 4); }, 450); // one gentle bump
  },
  draw(c) {
    const L = G.L, ov = G.ov, P = G.pizza, O = L.ovenC;
    const mouthY = L.mouthY;
    const fireK = ov.phase === "bake" ? 1.1 : 0.8;
    drawFire(c, O.x, O.fireY, O.r * 0.42, O.r * 0.7, G.t, fireK);
    const inside = ov.phase === "bake" || ov.phase === "slide" || (ov.phase === "out" && ov.outT < 0.3);
    const k = clamp((L.peelY - ov.y) / (L.peelY - mouthY));
    const sc = lerp(0.9, 0.56, k) * (G.wide ? 1.7 : 1); // round 4: on desktop windows the pizza on the peel / in the oven is ~1.8× (the oven mouth is huge there)
    if (inside) {
      c.save();
      // clip to mouth opening while inside
      const mr = O.r * 0.97;
      if (ov.phase === "bake") { c.beginPath(); c.moveTo(O.x - mr, L.ovenBase); c.lineTo(O.x - mr, O.archY); c.arc(O.x, O.archY, mr, Math.PI, 0); c.lineTo(O.x + mr, L.ovenBase); c.closePath(); c.clip(); }
      if (ov.phase !== "bake") drawPeel(c, L.px, ov.y, L.R * sc * clamp(P.dough, 0.75, 1.1), 0.55);
      drawPizzaAt(c, L.px, ov.y, sc, 0.55);
      // fire glow on pizza
      c.globalCompositeOperation = "lighter";
      const gl = c.createRadialGradient(O.x, O.fireY, 10, O.x, O.fireY, O.r * 1.1);
      gl.addColorStop(0, `rgba(232,140,76,${0.13 + Math.sin(G.t * 7.3) * 0.02 + Math.sin(G.t * 12.1) * 0.015})`); gl.addColorStop(1, "rgba(232,140,76,0)");
      c.fillStyle = gl; c.fillRect(O.x - O.r * 1.2, O.archY - O.r, O.r * 2.4, L.ovenBase - O.archY + O.r + 20);
      c.restore();
    } else {
      drawPeel(c, L.px, ov.y, L.R * sc * clamp(P.dough, 0.75, 1.1), 0.55);
      drawPizzaAt(c, L.px, ov.y, sc, 0.55);
      if (ov.phase === "load" && !G.ptr) { // swipe-up hint
        const t = (G.t % 1.2) / 1.2;
        c.save(); c.globalAlpha = Math.sin(t * Math.PI);
        c.fillStyle = PAL.cream; c.strokeStyle = PAL.outline; c.lineWidth = 3;
        const ay = ov.y - L.R * 0.7 - t * 40;
        c.beginPath(); c.moveTo(L.px, ay - 18); c.lineTo(L.px + 18, ay + 4); c.lineTo(L.px + 7, ay + 4); c.lineTo(L.px + 7, ay + 20); c.lineTo(L.px - 7, ay + 20); c.lineTo(L.px - 7, ay + 4); c.lineTo(L.px - 18, ay + 4); c.closePath(); c.fill(); c.stroke();
        c.restore();
      }
    }
    if (G.chef) drawDuckS(c, G.chef);
    if (ov.phase === "bake") drawGauge(c);
    else if (ov.phase === "out") { if (!G.wide) drawGauge(c); else if (ov.outT < 0.5) { c.save(); c.globalAlpha = 1 - ov.outT / 0.5; drawGauge(c); c.restore(); } } // round 4: the gauge fades away instead of sitting on the big pizza
  },
  down(p) {
    const ov = G.ov, L = G.L;
    if (ov.phase === "bake" && G.tut) { tutHide(); return; } // r29: the needle waits for the tutorial card, so a tap anywhere closes it
    if (ov.phase === "load" && Math.abs(p.y - ov.y) < L.R * 0.9 && Math.abs(p.x - L.px) < L.R * 1.1) { G.ptr = { ...p, y0: ov.y, py: p.y, t: G.t }; audio.tap(); buzz(5); }
    else if (ov.phase === "bake") G.ptr = { ...p, py: p.y, t: G.t, swipe: true };
  },
  move(p) {
    const ov = G.ov, pt = G.ptr; if (!pt) return;
    if (ov.phase === "load" && !pt.swipe) {
      ov.y = Math.min(G.L.peelY + 20, pt.y0 + (p.y - pt.py));
      ov.vy = 0;
      if (G.L.peelY - ov.y > 110) this.slideIn();
    }
    pt.x = p.x; pt.y = p.y;
  },
  cancel() { G.ptr = null; }, // the peel springs back, the bake goes on
  up(p) {
    const ov = G.ov, pt = G.ptr; G.ptr = null; if (!pt) return;
    if (ov.phase === "load" && G.L.peelY - ov.y > 55) this.slideIn();
    else if (ov.phase === "bake" && pt.swipe && p.y - pt.py > 60) this.pull();
  },
  slideIn() {
    const ov = G.ov; if (ov.phase !== "load") return;
    G.ptr = null; ov.phase = "slide"; ov.k = 0; ov.y0 = ov.y; audio.whoosh(); buzz(15);
  },
};
// perfect zone of the current day; crisp = late part of it (extra-crispy request)
function bakeZone() {
  const zone=G.order?.craving?[G.order.craving.bakeTarget-.04,G.order.craving.bakeTarget+.04]:G.day?DF().bake:[BAKE.perfectLo,BAKE.perfectHi];
  const mid = (zone[0] + zone[1]) / 2, half = Math.max((zone[1] - zone[0]) / 2, (DF().rate || BAKE.rate) * .70 / 2);
  const lo = mid - half, hi = mid + half;
  return { lo, hi, clo: lo + (hi - lo) * 0.6, chi: hi + 0.03 };
}
function drawGauge(c) {
  const L = G.L, P = G.pizza, Z = bakeZone();
  const x0 = 48, x1 = 342, y = L.gaugeY, h = 22;
  const bx = (b) => x0 + (clamp(b / BAKE.max)) * (x1 - x0);
  c.save();
  c.fillStyle = "rgba(90,40,20,.3)"; rr(c, x0 - 6, y - h / 2 - 3, x1 - x0 + 12, h + 10, 16); c.fill();
  c.fillStyle = PAL.cream; c.strokeStyle = PAL.outline; c.lineWidth = 3;
  rr(c, x0 - 6, y - h / 2 - 6, x1 - x0 + 12, h + 12, 16); c.fill(); c.stroke();
  c.save(); rr(c, x0, y - h / 2, x1 - x0, h, 11); c.clip();
  const zones = [[0, Z.lo, "#EDD7A6"], [Z.lo, Z.hi, "#5CC2A9"], [Z.hi, BAKE.burnt, "#DB9B66"], [BAKE.burnt, BAKE.max, "#7A4A30"]];
  zones.forEach(([a, b, col]) => { c.fillStyle = col; c.fillRect(bx(a), y - h / 2, bx(b) - bx(a) + 0.5, h); });
  if (hasReq("crisp")) { c.fillStyle = "#2F9E84"; c.fillRect(bx(Z.clo), y - h / 2, bx(Math.min(Z.chi, Z.hi)) - bx(Z.clo), h); c.fillStyle = "rgba(255,255,255,.3)"; for (let k = 0; k < 4; k++) c.fillRect(bx(Z.clo) + k * 7 + ((G.t * 14) % 7), y - h / 2, 2.5, h); }
  c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(x0, y - h / 2, x1 - x0, 5);
  c.restore();
  c.strokeStyle = PAL.outline; c.lineWidth = 2.5; rr(c, x0, y - h / 2, x1 - x0, h, 11); c.stroke();
  // labels drawn as tiny icons (no canvas text): under = dough dot, perfect = star, burnt = smoke
  drawHeart(c, (bx(Z.lo) + bx(Z.hi)) / 2, y + 1, 0.72, "#FFF6E4");
  c.fillStyle = "rgba(255,255,255,.75)"; circ(c, (bx(BAKE.burnt) + bx(BAKE.max)) / 2 - 3, y + 1, 3.5); c.fill(); circ(c, (bx(BAKE.burnt) + bx(BAKE.max)) / 2 + 3, y - 2, 4.5); c.fill();
  // loop r1: the extra-crispy band gets a bracket + "กรอบ" label (flame) above the late part of the green zone
  if (hasReq("crisp")) {
    const ax = bx(Z.clo), bx2 = bx(Math.min(Z.chi, Z.hi)), ty = y - h / 2 - 10;
    c.strokeStyle = "#1E6A5C"; c.lineWidth = 2.5; c.lineCap = "round";
    c.beginPath(); c.moveTo(ax, ty + 6); c.lineTo(ax, ty); c.lineTo(bx2, ty); c.lineTo(bx2, ty + 6); c.stroke();
    const mx = (ax + bx2) / 2;
    c.font = '400 15px "KabKab Rounded", system-ui'; c.textAlign = "center"; c.textBaseline = "alphabetic";
    const tw = c.measureText("กรอบ").width, lw = tw + 26;
    c.fillStyle = PAL.cream; rr(c, mx - lw / 2, ty - 27, lw, 22, 11); c.fill(); c.strokeStyle = "#1E6A5C"; c.lineWidth = 2; c.stroke();
    // little flame
    const fx0 = mx - lw / 2 + 11, fy0 = ty - 10;
    c.fillStyle = "#E8894C"; c.beginPath(); c.moveTo(fx0, fy0 - 12); c.quadraticCurveTo(fx0 + 7, fy0 - 5, fx0 + 5, fy0 - 1); c.quadraticCurveTo(fx0, fy0 + 3, fx0 - 5, fy0 - 1); c.quadraticCurveTo(fx0 - 6, fy0 - 6, fx0, fy0 - 12); c.fill();
    c.fillStyle = "#1E6A5C"; c.fillText("กรอบ", mx + 6, ty - 10);
  }
  // needle
  const nx = bx(P.bake);
  c.fillStyle = PAL.outline;
  c.beginPath(); c.moveTo(nx, y - h / 2 + 2); c.lineTo(nx - 9, y - h / 2 - 14); c.lineTo(nx + 9, y - h / 2 - 14); c.closePath(); c.fill();
  c.fillStyle = PAL.cream; c.strokeStyle = PAL.outline; c.lineWidth = 2.5;
  rr(c, nx - 3, y - h / 2 - 2, 6, h + 4, 3); c.fill(); c.stroke();
  // review: pre-burn cue — the orange band pulses coral with a «ใกล้ไหม้!» tag above it
  if (G.ov && G.ov.phase === "bake" && P.bake > Z.hi && P.bake < BAKE.burnt) {
    const a = reduced() ? 0.9 : 0.55 + 0.4 * Math.abs(Math.sin(G.t * 9)), ax = bx(Z.hi), bx2 = bx(BAKE.burnt);
    c.strokeStyle = `rgba(200,67,47,${a})`; c.lineWidth = 4; rr(c, ax - 4, y - h / 2 - 5, bx2 - ax + 8, h + 10, 10); c.stroke();
    c.font = '400 15px "KabKab Rounded", system-ui'; c.textAlign = "center"; c.textBaseline = "alphabetic";
    const mx = Math.min(x1 - 40, (ax + bx2) / 2), tw = c.measureText("ใกล้ไหม้!").width + 18;
    c.fillStyle = PAL.deepCoral; rr(c, mx - tw / 2, y - h / 2 - 40, tw, 24, 12); c.fill();
    c.fillStyle = "#FFF6E6"; c.fillText("ใกล้ไหม้!", mx, y - h / 2 - 22);
  }
  const inPerfect = P.bake >= Z.lo && P.bake <= Z.hi;
  if (inPerfect) { c.strokeStyle = `rgba(92,194,169,${0.5 + Math.sin(G.t * 12) * 0.4})`; c.lineWidth = 4; rr(c, x0 - 10, y - h / 2 - 10, x1 - x0 + 20, h + 20, 18); c.stroke(); }
  c.restore();
}

// SLICE ───────────
SCENES.slice = {
  enter() { setInstr("slice"); G.pizza.stage = "slice"; G.pizza.dirty = true; G.trail = null; G.sliceFinished = false; G.sliceDoneT = 0; G.guideLit = null; this.prog(); },
  prog() { const n = G.pizza.cuts.length, need = sliceCuts(); setProgress(G.dq ? (n > 0 ? 1 : 0) : n / need, G.order.craving ? n>0 : n >= need); },
  update(dt) {
    const P = G.pizza;
    [P.squash, P.sqv] = spring(P.squash, P.sqv, 0, 300, 10, dt);
    if (G.guideLit) { G.guideLit.t -= dt; if (G.guideLit.t <= 0) G.guideLit = null; }
    if (!G.order.craving && P.cuts.length >= sliceCuts()) {
      P.sep = Math.min(1, P.sep + dt * 2.5);
      G.sliceDoneT = (G.sliceDoneT || 0) + dt;
      if (G.sliceDoneT > 1.1 && !G.sliceFinished) this.finish();
    }
  },
  finish() {
    if (G.sliceFinished) return;
    G.sliceFinished = true;
    const P = G.pizza;
    P.scores.slice = sliceScore();
    P.sliceOk = P.cuts.length === sliceCuts();
    say(P.scores.slice >= 0.8 ? "good" : "oops", true);
    nextStep();
  },
  draw(c) {
    const L = G.L, P = G.pizza;
    pizzaRender();
    drawSliced(c, L.px, L.py, 1, 1);
    this.drawGuides(c);
    if (G.trail) {
      const t = G.trail;
      c.save(); c.strokeStyle = "#9c7151"; c.lineWidth = 4; c.setLineDash([8, 7]); c.lineCap = "round";
      c.beginPath(); c.moveTo(t.x0, t.y0); c.lineTo(t.x1, t.y1); c.stroke(); c.restore();
      drawCutter(c, t.x1, t.y1, Math.atan2(t.y1 - t.y0, t.x1 - t.x0));
    } else if (P.cuts.length === 0) {
      const k = (G.t % 1.6) / 1.6;
      const a = sliceHintAng();
      const x = L.px + Math.cos(a) * L.R * (-1.2 + k * 2.4), y = L.py + Math.sin(a) * L.R * (-1.2 + k * 2.4);
      c.save(); c.globalAlpha = Math.sin(k * Math.PI) * 0.8; drawCutter(c, x, y, a); c.restore();
    }
  },
  // faint dotted guides for the cuts still to make; the one a swipe would snap to brightens, a snapped one flashes
  drawGuides(c) {
    if (G.dq) return; // r19: the dotted guides would reveal the hidden slice count (snapping still helps invisibly)
    const L = G.L, P = G.pizza; if (G.sliceFinished || P.cuts.length >= sliceCuts()) return;
    const R = L.R * P.dough * 1.06, gs = sliceGuides();
    let aim = -1; const t = G.trail;
    if (t) { const dx = t.x1 - t.x0, dy = t.y1 - t.y0, len = Math.hypot(dx, dy); if (len > L.R * 0.5) { let a = Math.atan2(dy, dx); if (a < 0) a += Math.PI; aim = snapGuide(a % Math.PI, Math.abs((L.px - t.x0) * dy - (L.py - t.y0) * dx) / len / L.R); } }
    c.save(); c.lineCap = "round"; c.setLineDash([0.1, 10]); // round dots, like a pencil-dotted line in the recipe book
    gs.forEach((g, i) => {
      const lit = G.guideLit && G.guideLit.i === i ? G.guideLit.t / 0.6 : 0, used = P.cuts.some((k) => angDiff(k.ang, g) < 0.01);
      if (used && !lit) return;
      const on = i === aim ? 1 : lit;
      const ux = Math.cos(g), uy = Math.sin(g), r0 = L.R * 0.1; // two half-lines out from the centre (no dot pile-up where guides cross)
      c.beginPath(); c.moveTo(L.px + ux * r0, L.py + uy * r0); c.lineTo(L.px + ux * R, L.py + uy * R); c.moveTo(L.px - ux * r0, L.py - uy * r0); c.lineTo(L.px - ux * R, L.py - uy * R);
      c.strokeStyle = `rgba(107,62,42,${0.3 + 0.15 * on})`; c.lineWidth = 5 + on * 2; c.stroke(); // soft ink halo so the dots read on pale cheese
      c.strokeStyle = `rgba(255,248,232,${0.78 + 0.22 * on})`; c.lineWidth = 3 + on * 1.6; c.stroke();
    });
    c.restore();
  },
  cancel() { G.trail = null; G.ptr = null; },
  down(p) { G.trail = { x0: p.x, y0: p.y, x1: p.x, y1: p.y }; G.ptr = { ...p }; },
  move(p) { if (G.trail) { G.trail.x1 = p.x; G.trail.y1 = p.y; if (Math.random() < 0.3) audio.swish(); } },
  up(p) {
    const t = G.trail; G.trail = null; G.ptr = null; if (!t) return;
    t.x1 = p.x; t.y1 = p.y;
    this.cut(t);
  },
  cut(t) {
    const L = G.L, P = G.pizza;
    if (G.sliceFinished) return; if (P.cuts.length >= 6) { toast("หั่นครบแล้ว กดย้อนถ้าอยากแก้", "Enough cuts · undo to change one", "warn"); return; }
    const dx = t.x1 - t.x0, dy = t.y1 - t.y0, len = Math.hypot(dx, dy);
    const d0 = Math.hypot(t.x0 - L.px, t.y0 - L.py), d1 = Math.hypot(t.x1 - L.px, t.y1 - L.py);
    if (len < L.R * 0.9) { if (len > 12) toast("ปาดให้ยาวผ่านพิซซ่านะ", "Swipe all the way across", "warn"); return; }
    const off = Math.abs((L.px - t.x0) * dy - (L.py - t.y0) * dx) / len; // distance centre→line
    const proj = ((L.px - t.x0) * dx + (L.py - t.y0) * dy) / (len * len);
    if (off > L.R * 0.45 || proj < 0.1 || proj > 0.9 || Math.min(d0, d1) > L.R * 1.6) { toast("ลองปาดให้ผ่านกลางพิซซ่า", "Cut through the middle", "warn"); audio.error(); return; }
    let ang = Math.atan2(dy, dx); if (ang < 0) ang += Math.PI; if (ang >= Math.PI) ang -= Math.PI;
    const gi = snapGuide(ang, off / L.R);
    if (gi >= 0) { ang = sliceGuides()[gi]; P.cuts.push({ ang, off: 0, snap: true }); G.guideLit = { i: gi, t: 0.6 }; audio.plink(1.25); }
    else P.cuts.push({ ang, off: off / L.R });
    audio.chop(); buzz(18); G.shake = reduced() ? 0 : 1.2; P.sqv += 1.2;
    for (let i = 0; i < 10; i++) {
      const k = Math.random() * 2 - 1;
      emit("crumb", L.px + Math.cos(ang) * L.R * k, L.py + Math.sin(ang) * L.R * k, { vx: (Math.random() - 0.5) * 120, vy: -60 - Math.random() * 60, g: 320, max: 0.7, col: Math.random() < 0.5 ? "#DEB068" : "#F6DC93", size: 0.8, rot: Math.random() * 6, vr: 8 });
    }
    for (let i = 0; i < 3; i++) emit("steam", L.px + (Math.random() - 0.5) * L.R, L.py + (Math.random() - 0.5) * L.R, { vy: -40, max: 1.2 });
    const n = P.cuts.length, need = sliceCuts();
    toast(n >= need ? `หั่นครบ ${need * 2} ชิ้น!` : `หั่นแล้ว ${n}/${need}`, n >= need ? `${need * 2} slices!` : `${n} / ${need} cuts`, "good");
    if (n >= need) { audio.ding(); burst("sparkle", L.px, L.py, 14, 200, { max: 0.9, size: 1.2 }); G.sliceDoneT = 0; }
    this.prog();
  },
};
// the idle cutter / tutorial hand sweep along a real guide (never across one at an odd angle)
function sliceHintAng() { const gs = sliceGuides(), g = gs[1 % gs.length]; return g > Math.PI / 2 ? g - Math.PI : g; }
function drawCutter(c, x, y, a) {
  c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2);
  c.strokeStyle = PAL.outline; c.lineWidth = 3;
  c.fillStyle = "#D1A474"; rr(c, -6, 14, 12, 46, 6); c.fill(); c.stroke();
  c.fillStyle = "#C8432F"; rr(c, -4, 8, 8, 10, 3); c.fill(); c.stroke();
  const g = c.createRadialGradient(-5, -5, 2, 0, 0, 18);
  g.addColorStop(0, "#FFFFFF"); g.addColorStop(1, "#AEB5BB");
  c.fillStyle = g; circ(c, 0, 0, 17); c.fill(); c.stroke();
  c.fillStyle = PAL.outline; circ(c, 0, 0, 3.5); c.fill();
  c.restore();
}
function cutRays() {
  const rays = [];
  G.pizza.cuts.forEach((k) => { rays.push(k.ang, k.ang + Math.PI); });
  return rays.sort((a, b) => a - b);
}
function drawSliced(c, x, y, scale, sy, skip = -1) {
  const P = G.pizza, L = G.L;
  const R = L.R * scale, S = PSPAN * R;
  if (!P.cuts.length) { drawPizzaAt(c, x, y, scale, sy); return; }
  const rays = cutRays();
  if (sy < 0.99) { drawTiltedPizza(c, P, G.pcv, x, y, S, sy, G.t, { rays, sep: P.sep * 0.028, skip }); return; }
  c.save(); c.translate(x, y); c.scale(1, sy);
  for (let i = 0; i < rays.length; i++) {
    const a0 = rays[i], a1 = i + 1 < rays.length ? rays[i + 1] : rays[0] + TAU;
    const m = (a0 + a1) / 2;
    const gap = 1 + P.sep * R * 0.028;
    c.save();
    c.translate(Math.cos(m) * gap, Math.sin(m) * gap);
    c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R * 1.3, a0, a1); c.closePath(); c.clip();
    c.drawImage(G.pcv, -S / 2, -S / 2, S, S);
    // cut edge shading
    c.strokeStyle = "rgba(120,40,20,.45)"; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(Math.cos(a0) * R * P.dough, Math.sin(a0) * R * P.dough); c.lineTo(0, 0); c.lineTo(Math.cos(a1) * R * P.dough, Math.sin(a1) * R * P.dough); c.stroke();
    c.restore();
  }
  c.restore();
}
function sliceScore() {
  const P = G.pizza, n = P.cuts.length;
  if (!n) return 0;
  const rays = cutRays();
  const ideal = TAU / rays.length;
  let dev = 0;
  for (let i = 0; i < rays.length; i++) {
    const g = (i + 1 < rays.length ? rays[i + 1] : rays[0] + TAU) - rays[i];
    dev += Math.abs(g - ideal);
  }
  const avgOff = P.cuts.reduce((s, k) => s + k.off, 0) / n;
  // plate-daisy perk: forgive one small slip per pizza (the worst gap, up to N degrees)
  const fg = getPerk("forgiveSliceDeg"); if (fg) { let worst = 0; for (let i = 0; i < rays.length; i++) { const g = (i + 1 < rays.length ? rays[i + 1] : rays[0] + TAU) - rays[i]; worst = Math.max(worst, Math.abs(g - ideal)); } dev = Math.max(0, dev - Math.min(worst, fg * Math.PI / 180) * 2); }
  return sliceScoreF(n, sliceCuts(), dev, avgOff, DF());
}
// ── v5b pure scoring helpers (shared by the game and the balance check hook) ──
function doughScoreF(dev, tol) { return clamp(1 - Math.max(0, dev - 0.03 * tol) / (0.27 * tol)); }
function sauceScoreF(cov, spill, D) { return clamp(clamp(cov / D.sauceNeed) - Math.min(0.3, spill * D.spill)); }
function bakeScoreF(b, Z, D) { if (b > BAKE.burnt) return 0; /* loop r3b: a real burn (dark zone) scores 0 for bake */ return b < Z.lo ? clamp(1 - (Z.lo - b) / D.bakeUnder) : b <= Z.hi ? 1 : clamp(1 - (b - Z.hi) / D.bakeOver); }
function sliceScoreF(n, need, dev, avgOff, D) {
  const count = n === need ? 1 : n < need ? n / need * 0.85 : Math.max(0.6, 1 - (n - need) * 0.15);
  const even = clamp(1 - dev / TAU * D.sliceEven), centred = clamp(1 - avgOff * D.sliceCentre), [a, b, c, d] = D.sliceW;
  return clamp(count * (a + b * even) * (c + d * centred));
}

// SERVE ───────────
// Final reaction: happy only if ≥85 AND not burnt AND complete (all recipe toppings, baked through);
// a burnt or incomplete pizza is capped at neutral (or meh below 60).
function reactionTier(total, burnt, complete) {
  if (total >= 85 && !burnt && complete) return "happy";
  return total >= 60 ? "neutral" : "meh";
}
// loop r1: why a request failed (shown on the result list, Thai)
function reqMissWhy(q) {
  const r = q.r, P = G.pizza;
  switch (r.type) {
    case "crisp": return P.bake > bakeZone().chi ? "เอาออกช้าไปนิด" : "ต้องเอาออกช่วงเขียวเข้มท้ายช่อง";
    case "slices": return `หั่นได้ ${P.cuts.length * 2} ชิ้น ต้อง ${r.n}`;
    case "nospicy": return "ยังมีพริกอยู่";
    case "nox": return `ยังมี${TOPPINGS[r.top]?.th || ""}อยู่`;
    case "thin": return "แป้งต้องแผ่ถึงวงนอกสุด";
    case "cheese": return "ชีสยังไม่หนาพอ โรยซ้ำอีก";
    case "half": return P.topStats?.astray ? `มี ${P.topStats.astray} ชิ้นอยู่ผิดครึ่ง` : "มีครึ่งที่หน้ายังโล่ง";
    default: return "ยังไม่ตรงคำขอ";
  }
}
// request checks → [{ r, ok }]
function judgeRequests(P) {
  const cnt = toppingCounts();
  return G.order.reqs.map((r) => {
    let ok = true;
    if (r.type === "slices") ok = P.cuts.length === r.n / 2;
    else if (r.type === "nospicy") ok = !cnt.chili;
    else if (r.type === "nox") ok = !cnt[r.top];
    else if (r.type === "thin") ok = Math.abs(P.dough - 1.12) <= 0.06;
    else if (r.type === "crisp") ok = !!P.crispOk;
    else if (r.type === "cheese") ok = (P.cheese2 || 0) >= 0.75;
    else if (r.type === "half") ok = halvesOk(G.order.halves, P.toppings);
    return { r, ok };
  });
}
const servePlate = () => ({ x: SERVE_PLATE_X + (G.wide ? 62 : 0), y: counterNow() + (G.wide ? 2 : -6), r: G.L.R * serveK() * G.pizza.dough, sy: 0.42 });
function beakXY(d) { // where the beak is on the stage, from the eyes of the frame being drawn
  const L = livePose(d), R = L.R; if (!R) return null; const k = duckH(d) / R.u, e = R.e, bx = e ? lerp(e[0][0], e[1][0], d.def?.guest ? 0.62 : 0.72) + R.u * (d.def?.guest ? 0 : 0.035) /* the small guests face us, the regulars look to the right */ : R.nk[0] + 30, by = e ? (e[0][1] + e[1][1]) / 2 + R.u * 0.075 : R.nk[1] - 60;
  return { x: d.x + (bx - R.ax) * k, y: d.y - (R.fy - by) * k };
}
const serveK = () => G.wide ? Math.min(0.86, 118 / G.L.R) : 0.62; // the served pizza sits on the counter next to the guest, never wider than the guest is tall
SCENES.serve = {
  enter() {
    const P = G.pizza, sc = P.scores, D = G.day.def;
    const sub = {};
    for (const k in WEIGHTS) sub[k] = clamp(sc[k] ?? 0);
    let base = 0; for (const k in WEIGHTS) base += WEIGHTS[k] * sub[k];
    const critic=PondAI.evaluatePizza(aiPizza(),G.order.craving); G.aiCritic=critic;
    const craving=!!G.order.craving;
    const reqs = judgeRequests(P);
    const pen = reqs.filter((q) => !q.ok).length * REQ_PENALTY;
    const M = G.memory ? (G.memResult || memScore()) : null;
    const peekPen = M ? Math.max(0, M.peeks - 1) * 5 : 0; // one free peek, then −5 each
    let total = Math.max(0, Math.round(base) - pen - peekPen);
    const st = P.topStats || { m: 0, tot: 1 };
    // perks (clamped): plate score bonus + herb pot bonus ≤ +5 points in total
    let perkPts = Math.round(total * getPerk("scoreBonusPct"));
    if (G.herb && st.m >= st.tot && !st.wrong) perkPts += G.herb;
    perkPts = Math.min(5, perkPts); total = Math.min(100, total + perkPts);
    if(craving) {total=critic.total;perkPts=0;}
    const burnt = P.bake > BAKE.burnt /* r32: the dark zone of the gauge, as drawn; until then only the bake score falls */, raw = P.bake < bakeZone().lo - 0.25;
    const complete = (craving ? true : M ? M.typesOk : st.m >= st.tot) && !raw && P.cuts.length > 0;
    if (burnt) total = Math.min(total, 64);
    // r19 Memory + Speed Challenge: speed bonus (≤45 s +5 · ≤75 s +3 · ≤105 s +1) and −5 for the one peek, final clamped 0..100
    let dq = null;
    if (G.dq) { const acc = total, sec = Math.round(G.cookT || 0), speed = sec <= 45 ? 5 : sec <= 75 ? 3 : sec <= 105 ? 1 : 0, peek = G.dq.peeked ? 5 : 0; total = Math.max(0, Math.min(100, acc + speed - peek)); dq = { acc, sec, speed, peek }; }
    const tier = reactionTier(total, burnt, complete);
    const relief = D.royal ? getPerk("royalStarRelief") : 0, TH = D.stars.map((v) => v - relief); // gold plate: royal order only
    let stars = total >= TH[2] ? 3 : total >= TH[1] ? 2 : total >= TH[0] ? 1 : 0;
    if (tier !== "happy") stars = Math.min(stars, 2);
    const scorched = P.bake > BAKE.burnt; // loop r2: a really burnt bake (dark gauge zone) caps the order at 1★
    if (burnt || scorched) stars = Math.min(stars, 1);
    // polish-1202 (batch 6): the number and the stars always agree — a capped order shows a score just under the next star line
    for (let k = 2; k >= 0; k--) if (stars <= k && total >= TH[k]) total = Math.max(0, Math.ceil(TH[k]) - 1);
    const limit = D.time ? D.time * (1 + getPerk("patience")) * (G.aiAdaptation?.patience||1) : 0;
    const fast = !!(limit && stars >= 1 && G.cookT <= limit);
    const page = PAGES[D.page - 1], tip = !craving && !G.order.halves && page && G.order.recipe === page.recipe ? getPerk("newRecipeTip") : 0;
    const coins = Math.ceil((5 + Math.round(total / 5) + (stars === 3 ? 5 : 0) + (fast ? 8 : 0)) * (1 + getPerk("coinMult"))) + tip;
    // v5c retry fix: per order of a level only the BEST attempt pays — a retry pays the difference (min 0)
    const key = `${D.id}:${G.day.i}`, before = save.paid[key] || 0, pay = G.day.replay ? (G.day.replayPaid[G.day.i] ? 0 : Math.ceil(coins * .35)) : Math.max(0, coins - before);
    G.day.replayPaid[G.day.i] = true;
    save.paid[key] = Math.max(before, coins);
    const recId = G.order.recipe, whole = !craving && !G.order.halves; // half a pizza doesn't count as the recipe served
    const isNew = whole && !save.done[recId];
    G.score = { miss: craving || M ? [] : missingTops(), parts: sub, total, stars, coins, pay, paidBefore: before, isNew, tier, happy: tier === "happy", burnt, scorched, complete, reqs, pen, peekPen, perkPts, tip, fast, time: Math.round(G.cookT || 0), limit: Math.round(limit), off: P.offRecipe || {}, memory: M, craving, critic, dq };
    G.day.results.push({ sec: dq ? dq.sec : 0, cust: G.order.cust, recipe: recId, dishName:craving?(G.order.craving.name||critic.dishName):G.order.halves?recipeName(G.order).th:null, total, stars, coins, pay, tier, parts: sub }); // loop r3: parts → day-end practice line
    track("order_result", { level: D.n, order: G.day.i + 1, stars, total, burnt: !!burnt });
    if (pay > 0) track("coins_earned", { n: pay, src: "order" });
    if(whole) save.done[recId] = true; save.coins += pay; save.served++; save.met[G.order.cust] = (save.met[G.order.cust] || 0) + 1;
    { const mn = save.met[G.order.cust], hn = heartsFor(mn); if (custDef(G.order.cust) && hn > heartsFor(mn - 1)) G.score.friend = { id: G.order.cust, h: hn }; } // r29: this serving earned a heart
    // daily decrees (retry-safe: each order key counts once, best attempt)
    const Q = quests(), newest = questCtx().recipes.slice(-1)[0];
    G.questDone = questEvent(Q, "order", { key, stars, total, cust: G.order.cust, recipe: recId, counts: toppingCounts(), reqs: reqs.map((q) => ({ type: q.r.type, n: q.r.n, ok: q.ok })),
      slices: P.cuts.length * 2, parts: sub, fast, happy: tier === "happy", wrong: (st.wrong || 0) > 0, festival: !!G.order.festival, newestRecipe: whole && !!newest && recId === newest,
      memory: M && { ...M, previewS: G.memory.previewS, perkS: getPerk("memoryPreviewS") } });
    aiDirector.update(aiPizza(),critic,{seconds:G.cookT||0,accuracy:craving?critic.total/100:total/100}); aiSessionOrders++;
    persist();
    G.cust.x = SERVE_CUST_X; G.cust.walking = false; G.cust.tilt = 0; G.cust.mood = "neutral";
    G.mini = null; show("#say", false);
    layoutCustomer();
    pizzaRender(); G.bite = reduced() || !livePose(G.cust).R ? null : newBite(G.pcv, cutRays(), P.dough, tier); G.beak = null; Object.assign(G.cust.actor, { act: null, talk: 0, chew: 0 }); // the hello from the order page may have stopped half way
    // r29: the guest eats a slice before the verdict
    G.reactAt = G.bite ? verdictAt(tier) : 0.7;
    G.serveT = 0; G.reacted = false; fx("puff", SERVE_PLATE_X, counterNow(), { n: 3, size: .6, sp: 35 });
    G.chef = chefPeek("R"); // peeks bottom-right while the customer stands left
  },
  update(dt) {
    updateDuck(G.cust, dt); updateDuck(G.chef, dt);
    G.serveT += dt;
    const d = G.cust, L = G.L, s = G.score;
    if (G.bite && reduced() && !G.reacted) { G.bite = null; G.reactAt = Math.max(0.7, G.serveT); G.cust.tilt = 0; } // motion switched off during the meal
    if (G.bite) this.eat(dt);
    if (!G.reacted && G.serveT > G.reactAt) {
      G.reacted = true;
      d.mood = s.tier;
      if (s.tier === "happy") {
        quackDuck(d, true); play(d.actor, "cheer"); d.hop = 0.45; buzz([20, 40, 20]); if (G.chef) play(G.chef.actor, "cheer");
        setTimeout(() => { if (G.scene === "serve") { d.hop = 0.45; d.sqv -= 2.5; } }, 520);
        burst("heart", d.x, d.y - duckH(d) * 1.0, 7, 130, { max: 1.6, size: 1.3, g: -60, drag: 1.5 });
      } else if (s.tier === "neutral") { quackDuck(d, !s.burnt); play(d.actor, s.burnt ? "shake" : "nod"); d.sqv -= 1.2; buzz(12); }
      else { quackDuck(d, false); play(d.actor, "shake"); buzz(15); }
      // fix1201: the coins now arc to the counter on the result screen (flyCoins), after the stars
    }
    if (G.reacted && s.tier === "happy" && Math.random() < dt * 3) emit("heart", d.x + (Math.random() - 0.5) * 80, d.y - duckH(d) * 0.9, { vy: -50, vx: (Math.random() - 0.5) * 30, max: 1.4, size: 0.9 });
    if (Math.random() < dt * 4) emit("steam", SERVE_PLATE_X + (Math.random() - 0.5) * 50, counterNow() - 8, { vy: -40, max: 1.2, size: 0.8 });
    if (G.serveT > G.reactAt + 1.6 && G.scene === "serve" && !G.trans) { if (G.chef && G.chef.peek) { G.chef.away = true; render(); } goto("result", false); } // polish-1202: the blurred result backdrop has no half-hidden chef badge behind the buttons
  },
  eat(dt) {
    const d = G.cust, A = d.actor, was = G.serveT - dt;
    stepBite(G.bite, dt, {
      open: () => talk(A, 0.17),
      bite: (n, last) => { chew(A, last ? 0.42 : 0.3); d.sqv += 0.7; audio.nom(last); buzz(8);
        const b = G.beak; if (b) for (let i = 0; i < 6; i++) emit("crumb", b.x + 4, b.y, { vx: (Math.random() - 0.4) * 90, vy: -50 - Math.random() * 50, g: 320, max: 0.55, col: i % 2 ? "#D9983F" : "#F6DC93", size: 0.9, rot: Math.random() * TAU, vr: 6 }); },
    });
    if (G.serveT < G.reactAt) { lookAt(A, 0.9, G.bite.t < 0.9 ? 0.7 : 0.35, 0.2); const k = clamp(G.bite.t / 0.35) * (1 - clamp((G.bite.t - 0.5) / 0.4)); d.tilt = 0.05 * k; } // leans over the plate for the slice
    else if (was < G.reactAt) d.tilt = 0;
    const now = beakXY(d); if (now) G.beak = G.beak ? { x: lerp(G.beak.x, now.x, Math.min(1, dt * 14)), y: lerp(G.beak.y, now.y, Math.min(1, dt * 14)) } : now;
  },
  draw(c) { if (G.cust) drawDuckS(c, G.cust); if (G.bite && G.beak) drawBite(c, G.bite, servePlate(), G.beak); },
  down() { // a tap moves on: first to the verdict, then to the score
    if (G.serveT < 0.35) return;
    if (!G.reacted) { G.serveT = G.reactAt; if (G.bite) { G.bite.t = Math.max(G.bite.t, G.reactAt); G.bite.gone = 1; G.cust.tilt = 0; } } else if (G.serveT > G.reactAt + 0.45) G.serveT = G.reactAt + 1.61;
  },
};

// RESULT ──────────
// loop r1: the score block (stars / score / chips) always sits ABOVE the next/share buttons (measured, so 1–3 chip
// rows never slide under the plank), and the pizza is fitted between the speech bubble and that block.
function layoutResult() {
  if (G.scene !== "result") return;
  const rb = $(".r-bottom"), nb = $("#btn-next"), sh = $("#btn-share"), bub = $(".r-bubble");
  if (!rb || !nb.offsetParent) return;
  if (G.wide) { // round 4: two columns — the plate on the left, the order card / stars / score / buttons on the right
    const colTop = G.st + 88, colBot = G.H - G.sb - 26, R0 = 160;
    G.L.resX = 195 - 196;
    for (const q of ["#result-duck", "#result-duck-sh"]) { const e = $(q); if (e) Object.assign(e.style, { left: "", top: "", width: "", height: "" }); } // the phone layout's numbers don't belong here
    bub.style.top = colTop + "px";
    $('#result').classList.remove('ai-tight');
    if(G.order.craving && colTop+bub.offsetHeight+rb.offsetHeight+12 > Math.min(nb.offsetTop,sh.offsetTop)-10) $('#result').classList.add('ai-tight');
    rb.style.top = Math.round(colTop + bub.offsetHeight + 12) + "px"; rb.style.bottom = "auto";
    const pd0 = Math.max(1, G.pizza?.dough || 1), k0 = 0.9 * pd0 * 1.25 * 1.04;
    G.L.resR = Math.round(Math.min(R0, (colBot - colTop) / 2 / k0));
    G.L.resY = Math.round((colTop + colBot) / 2 + 6);
    placeHeatToggle(); return;
  }
  G.L.resX = 195;
  rb.style.top="auto";
  const btnTop = Math.min(nb.offsetTop, sh.offsetParent ? sh.offsetTop : 1e9);
  rb.style.bottom = Math.round(G.H - btnTop + 10) + "px";
  const top = bub.offsetTop + bub.offsetHeight + 8, bot = rb.offsetTop - 6;
  const portrait = $("#result-duck"), short = G.H < 720, portraitH = Math.max(short ? 54 : 84, Math.min(156, bot - top - 24 - (short ? 34 : 0))); // r12: short phones keep a slot under the customer for the AI-check toggle
  Object.assign(portrait.style, {top:(top+12)+"px",height:portraitH+"px",width:(portraitH*.82)+"px"});
  const dsh = $("#result-duck-sh"); if (dsh) Object.assign(dsh.style, {left:(16 + portraitH * .82 * .08) + "px", top:(top + 12 + portraitH - 9) + "px", width:(portraitH * .82 * .84) + "px", height:"15px"});
  const pd = Math.max(1, G.pizza?.dough || 1), k = 0.9 * pd * 1.25 * 1.04; // plate radius = resR × k
  const base = layout0Res();
  G.L.resR = Math.max(G.order.craving ? 32 : G.wide ? 46 : 44, Math.min(base.R, Math.floor((bot - top) / 2 / k))); // round 3: wide windows (stage 640 tall) shrink the pizza rather than overlap the retry button
  G.L.resY = Math.round((top + bot) / 2);
  { // r12: the customer stands BESIDE the plate (never on it): shrink + shift the plate right of the portrait box
    const duckW = portraitH * .82, maxPr = (390 - 6 - 8 - duckW - 6) / 2;
    if (G.L.resR * k > maxPr) G.L.resR = Math.max(G.order.craving ? 32 : 46, Math.floor(maxPr / k));
    G.L.resX = Math.round(390 - 8 - G.L.resR * k);
    portrait.style.left = "6px"; G.L.duckBottom = top + 12 + portraitH;
    const dsh = $("#result-duck-sh"); if (dsh) dsh.style.left = Math.round(6 + duckW * .08) + "px";
  }
  placeHeatToggle();
}
// loop r1: freeze what the share card shows at the moment the result opens (finished sliced pizza on the plate,
// score/stars/tier, customer, recipe), so the card always matches this result even if state moves on later
const SNAP_N = 680, SNAP_PR = 300;
function snapShare() {
  pizzaRender();
  const c = makeCanvas(SNAP_N, SNAP_N), g = c.getContext("2d"), m = SNAP_N / 2;
  drawPlate(g, m, m + 8, SNAP_PR, 1, true, plateKey());
  drawSliced(g, m, m, (SNAP_PR * 0.8 / Math.max(1, G.pizza.dough)) / G.L.R, 1);
  G.shareSnap = { img: c, score: { ...G.score }, def: G.cust.def, name: recipeName(G.order) };
}
function layout0Res() { const H = G.H, st = G.st, sb = G.sb; return { R: Math.max(80, Math.min(112, Math.floor((H - st - 70 - 142 - sb - 250) / 2))) }; }
function blurShop() {
  let src = bg("shop"); const steps = [];
  for (let i = 0; i < 4; i++) { const c2 = makeCanvas(src.width / 2, src.height / 2); const g2 = c2.getContext("2d"); g2.imageSmoothingQuality = "high"; g2.drawImage(src, 0, 0, c2.width, c2.height); steps.push(c2); src = c2; }
  for (let i = steps.length - 2; i >= 0; i--) { const c2 = makeCanvas(steps[i].width, steps[i].height); const g2 = c2.getContext("2d"); g2.imageSmoothingQuality = "high"; g2.drawImage(src, 0, 0, c2.width, c2.height); src = c2; }
  G.blur = src;
}
SCENES.result = {
  enter() {
    const s = G.score, def = G.cust.def, rec = recipeName(G.order);
    // blurred snapshot of the shop behind the popup
    // progressive down- then up-scaling = smooth, cheap blur (ctx.filter is not reliable on iOS)
    blurShop();
    loadPoses(def.sprite); G.cust.mood = s.tier; G.cust.walking = false;
    show("#result");
    $("#result").classList.toggle("ai-result",!!s.craving);
    const shout = s.isNew && !s.burnt && !s.scorched && s.stars >= 1; // a burnt pizza is never cheered as a new recipe
    $("#r-rib").textContent = shout ? "สูตรใหม่!" : "เสิร์ฟแล้ว!";
    $("#r-rib-en").textContent = shout ? "New recipe!" : "Served!";
    // review fix: the line matches the score — "top" praise only at ≥ 92, a burnt pizza gets its own lines, no repeat in a row
    const lk = s.burnt || s.scorched ? "burnt" : s.tier === "happy" ? (s.total >= 92 ? "top" : "happy") : s.tier;
    const pool = def[lk] || def[s.tier], prevLine = (G.lastLine ||= {})[def.th];
    const lines = pool.length > 1 ? pool.filter((l) => l[0] !== prevLine) : pool, [lth, len] = lines[(save.served + G.day.i) % lines.length]; G.lastLine[def.th] = lth; // in turn, not by chance: the same tray always reads the same
    $("#r-line").innerHTML = `<b>${def.th}:</b> “${lth}”<small>${len}</small>`;
    $("#r-name").innerHTML = `${G.order.halves ? rec.th.split(" ").map((w, i) => `<span class="hf-w">${i ? "" : "พิซซ่า"}${w}</span>`).join(" ") : "พิซซ่า" + rec.th}<small>${rec.en}</small>`;
    $("#r-xp").textContent = `ถาด ${G.day.i + 1}/${G.day.orders.length}`;
    animIn($(".r-bubble")); animIn($("#r-xp"));
    // fix1201 (effects board row 5): stars every 280 ms with a ray burst + C–E–G, short fanfare after the last star,
    // then the coins arc from the "+N" chip to the plaque while the counter ticks up; slow pastel confetti for ≥ 1 star
    const starsEnd = popStars($("#r-stars"), s.stars, 500, "result");
    $("#r-score").innerHTML = `คะแนน <b>${s.total}</b>/100 <span class="r-c"><i class="coin"></i>+${s.pay}</span>${s.paidBefore ? `<small class="r-paid">${G.day.replay ? "เล่นซ้ำ · รับเหรียญ 35%" : "ได้เหรียญตามรอบที่ดีที่สุด"}</small>` : ""}`;
    { const rq = $("#r-dq"); rq.classList.toggle("hide", !s.dq);
      if (s.dq) { const sp = s.dq.speed; rq.innerHTML = `<span class="dq-time">${DQ_ICO.clock}<b>เวลา ${dqFmt(s.dq.sec)}</b></span>` + (sp ? `<span class="dq-badge ok">${sp >= 5 ? "ไวมาก" : sp >= 3 ? "ไว" : "ทันเวลา"} +${sp}</span>` : "") + (s.dq.peek ? `<span class="dq-badge bad">${DQ_ICO.eye}แอบดูโพย -5</span>` : ""); } else rq.innerHTML = ""; }
    setTimeout(() => { if (G.scene === "result") audio.fanfare(s.stars >= 1 && s.total >= 60); }, s.stars ? starsEnd - 200 : 500);
    flyCoins($("#r-score .r-c"), s.pay, starsEnd - 120);
    if (s.stars >= 1) setTimeout(() => { if (G.scene === "result") slowConfetti(); }, 700);
    const lab = { dough: "แป้ง", sauce: "ซอส", cheese: "ชีส", toppings: "ท็อปปิ้ง", bake: "อบ", slice: "หั่น" };
    // polish-1202 (batch 5): fewer, bigger pills — all great = one pill; otherwise the best step + up to two to practise
    // r32: what to practise is what cost the most points, not the lowest percentage; a mood order is judged by its own five parts
    const P5 = s.craving ? s.critic.breakdown.map((d) => ({ n: d.label, w: d.weight * 100, v: d.score / 100 })) : Object.keys(WEIGHTS).map((k) => ({ n: lab[k], w: WEIGHTS[k], v: s.parts[k] }));
    P5.forEach((d) => { d.lost = d.w * (1 - d.v); d.pc = Math.round(d.v * 100); });
    const weak = P5.filter((d) => d.lost >= 1.5).sort((a, b) => b.lost - a.lost).slice(0, 2), best = [...P5].sort((a, b) => b.v - a.v)[0], missed = s.miss.length > 0 || s.reqs.some((q) => !q.ok);
    let html = weak.length ? `<span class="rb ok">เก่งสุด: ${best.n} <b>${best.pc}</b></span>` + weak.map((d) => `<span class="rb">${s.craving ? "" : "ฝึก"}${d.n} <b>${d.pc}</b></span>`).join("")
      : missed ? "" : `<span class="rb ok">ทุกขั้นเยี่ยม <b>${Math.round(P5.reduce((a, d) => a + d.pc, 0) / P5.length)}</b></span>`;
    const extra = [];
    for (const t in s.off) extra.push(`<span class="bad"><img src="${G.toppingIcons[t]}" alt="">นอกสูตร ${TOPPINGS[t].th} ×${s.off[t]}</span>`);
    s.miss.forEach(([t, n]) => extra.push(`<span class="bad"><img src="${G.toppingIcons[t]}" alt="">ขาด${TOPPINGS[t].th} ×${n}</span>`));
    s.reqs.forEach((q) => extra.push(`<span class="${q.ok ? "ok" : "bad"}">${reqIcon(q.r)}${reqText(q.r).th}${q.ok ? " ทำได้" : `: ${reqMissWhy(q)} −${REQ_PENALTY}`}</span>`));
    if (s.scorched) extra.push(`<span class="bad">ไหม้ — ลองเอาออกเร็วขึ้น · สูงสุด 1 ดาว</span>`);
    else if (s.burnt) extra.push(`<span class="bad">ไหม้</span>`);
    if (G.day.def.time) extra.push(`<span class="${s.fast ? "ok" : ""}">เวลา ${s.time} วิ${s.fast ? " · โบนัส +8" : s.time <= s.limit ? " · ได้โบนัสเมื่อมีดาว" : ` (เป้า ${s.limit})`}</span>`);
    if (s.memory) extra.push(`<span class="${s.memory.acc >= 70 ? "ok" : "bad"}">จำแม่น ${s.memory.acc}%${s.peekPen ? ` · ดูซ้ำ −${s.peekPen}` : ""}</span>`);
    if (s.perkPts) extra.push(`<span class="ok">ของจากร้าน +${s.perkPts}</span>`);
    if (s.tip) extra.push(`<span class="ok">ทิปเขียงไม้ +${s.tip}</span>`);
    if (s.friend) extra.push(`<span class="ok fr-chip"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.2C5.4 15.9 2.2 12.5 2.2 8.5c0-2.8 2.1-4.9 4.8-4.9 2 0 3.7 1.1 5 3 1.3-1.9 3-3 5-3 2.7 0 4.8 2.1 4.8 4.9 0 4-3.2 7.4-9.8 12.7z" fill="#E4606D" stroke="#8A3A34" stroke-width="1.8" stroke-linejoin="round"/></svg>หัวใจดวงที่ ${s.friend.h} กับ${custDef(s.friend.id).th}</span>`);
    if (extra.length) html += `<div class="r-extra">${extra.join("")}</div>`;
    if(s.craving) {
      $('#r-rib').textContent='นักชิมริมบึง'; $('#r-rib-en').textContent='Pond taster';
      $('#r-name').textContent=G.order.craving.secret?G.order.craving.name:s.critic.dishName; $('#r-line').textContent=s.critic.review;
      if(G.order.craving.secret) $('#r-rib').textContent='ออเดอร์พิเศษ';
      void criticMarkup;
    }
    // r17 (Nadda): no visible AI UI — the on-device analyzer speaks through the duck customer instead
    G.heatOn=false; G.heatM=null; G.heatA=0; html='<div class="classic-break">'+html+'</div>';
    $('#result').classList.remove('heat-on');
    if (s.craving) { const line=duckComment(s); if(line){ $('#r-line').textContent=line; if(s.critic) s.critic.review=line; } }
    G.shareQuote = s.craving ? s.critic.review : lth;
    $("#r-break").innerHTML = html;
    show("#btn-retry", !G.day.daily && s.stars <= 2);
    // loop r2: below the level's 2★ the retry reads as "try this tray again" (same single-order retry)
    $("#btn-retry span").innerHTML = s.stars < 2 ? "ลองถาดนี้อีกครั้ง<small>Retry this order</small>" : "ลองใหม่ให้ดีขึ้น<small>Try again for more stars</small>";
    // polish-1202: no toast over the result card — a finished decree is announced on the level-end card (#de-daily) and the map board dot
    if (G.questDone && G.questDone.length) { G.questKeep = [...(G.questKeep || []), ...G.questDone]; G.questDone = null; }
    const last = G.day.i + 1 >= G.day.orders.length;
    if (G.day.daily && last) finishDaily();
    $("#btn-next").innerHTML = G.day.daily ? (last ? "ดูผลออเดอร์พิเศษ<small>Challenge result</small>" : "ถาดต่อไป<small>Next order</small>") : G.day.secret ? "กลับตำรา<small>Back to cookbook</small>" : last ? "สรุปด่าน<small>Day summary</small>" : "ถาดต่อไป<small>Next order</small>";
    layoutResult(); requestAnimationFrame(layoutResult);
    if (window.ResizeObserver && !G.resWatch) { G.resWatch = new ResizeObserver(() => layoutResult()); G.resWatch.observe($(".r-bubble")); G.resWatch.observe($(".r-bottom")); } // a line that wraps later (Thai line breaks, fonts) moves the rest with it
    snapShare();
    G.resPop = 0;
    setTimeout(() => { if (G.scene !== "result") return; quackDuck(G.cust, s.tier === "happy"); if (s.tier === "happy") { play(G.cust.actor, "cheer"); G.cust.hop = 0.45; } }, 300);
    G.cheerAt = 4;
  },
  update(dt) {
    G.resPop = Math.min(1, G.resPop + dt * 2.2);
    updateDuck(G.cust, dt); drawDuckBox("#result-duck", G.cust);
    if (G.score.tier === "happy" && (G.cheerAt -= dt) < 0) { G.cheerAt = 4 + Math.random() * 3; play(G.cust.actor, G.score.stars === 3 && Math.random() < 0.45 ? "dance" : Math.random() < 0.6 ? "cheer" : "wave"); } else if (Math.random() < dt * 0.5) lookAt(G.cust.actor, 0.8, 0.5, 1.2); // a happy guest keeps celebrating, and peeks at the pizza
    const L = G.L, X = L.resX ?? 195;
    if (G.score.tier !== "happy") return; // loop r1: celebration VFX only for the happy tier
    if (Math.random() < dt * 2) { const a = Math.random() * TAU; fx(Math.random() < 0.5 ? "sparkle" : "twinkle", X + Math.cos(a) * L.resR * 1.3, L.resY + Math.sin(a) * L.resR * 1.1, { sp: 10 }); }
    if (Math.random() < dt * 0.9) emit("heart", X + (Math.random() < 0.5 ? -1 : 1) * (L.resR + 30), L.resY + (Math.random() - 0.3) * 60, { vy: -30, max: 1.8, size: 1.1 });
  },
  draw(c) {
    const L = G.L, X = L.resX ?? 195;
    const e = extents();
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); bgXf(c); c.imageSmoothingEnabled = true; c.drawImage(G.blur, 0, 0, cv.width, cv.height); c.restore();
    c.fillStyle = "rgba(250,228,200,.28)"; c.fillRect(e.x0, e.y0, e.x1 - e.x0, e.y1 - e.y0);
    drawAtmos(c, "result");
    const pop = easeOutBack(G.resPop);
    c.save(); c.translate(fgX(), fgY()); // r13: plate + glow live on the foreground layer
    const glow = c.createRadialGradient(X, L.resY, 10, X, L.resY, L.resR * 2.2);
    glow.addColorStop(0, "rgba(250,238,198,.7)"); glow.addColorStop(1, "rgba(250,238,198,0)");
    c.fillStyle = glow; circ(c, X, L.resY, L.resR * 2.2); c.fill();
    // v4: painted floral plate; the pizza is scaled to sit inside the rim (rim + flowers stay visible)
    const pk = 0.9, pd = Math.max(1, G.pizza.dough), pr = L.resR * pk * pd * 1.25;
    if (G.score.tier === "happy") drawRays(c, X, L.resY, pr * 1.04, pr * 1.04 + 56 * pop, G.t, 16, "rgba(244,209,118,.55)");
    c.save(); c.translate(X, L.resY); c.scale(pop, pop); c.translate(-X, -L.resY);
    // r12: the plate sits on the counter, never floats; r13: the contact shadow slides opposite the 3D tilt
    groundShadow(c, X - (DEP.ry / TILT_MAX) * pr * 0.07, L.resY + pr * 0.93 + (DEP.rx / TILT_MAX) * pr * 0.04, pr * (0.96 + Math.abs(DEP.ry) / TILT_MAX * 0.03), pr * 0.15);
    if (!plateCv) drawResPlateGroup(c, X, L.resY, pr, pk);
    c.restore(); c.restore();
    if (plateCv) drawResPlate(X, L.resY, pr, pk, pop);
  },
};

// ── v5: Day map ───────────────────────────────────────────
const faceCache = {};
function faceURL(id) { // head crop of a customer as a small data URL (map / intro / day end)
  if (faceCache[id]) return faceCache[id];
  const def = custDef(id), im = def && IMG[def.sprite + "-happy"]; if (!im) return "";
  const c = makeCanvas(96, 96), g = c.getContext("2d"), [cx, cy, sz] = def.face;
  g.imageSmoothingQuality = "high"; g.drawImage(im, cx - sz / 2, cy - sz / 2, sz, sz, 0, 0, 96, 96);
  return (faceCache[id] = c.toDataURL());
}
const dayStarsTotal = (d) => d.stars.map((v) => v * d.orders); // day-total thresholds for 1/2/3 stars
const LOCK_SVG = '<svg viewBox="0 0 24 24" width="22" height="22"><rect x="5" y="10" width="14" height="10" rx="3" fill="#E9D9BF" stroke="#6B3E2A" stroke-width="2"/><path d="M8 10V8a4 4 0 0 1 8 0v2" fill="none" stroke="#6B3E2A" stroke-width="2"/></svg>';
// ── v5c: Cookbook level select (D4, banner B) ─────────────────
// One page = 5 levels on the Codex scene; 3 colour tiers per level zone (js/cookbook.js), drawn UI kit (Codex),
// recipe banner (red ribbon + parchment strip + gold seal), tile bar (icon set C). No emoji / glyph icons.
const UI = (k) => imgURL("ui/" + k);
const OL = "-1px -1px 0 #4a2212,1px -1px 0 #4a2212,-1px 1px 0 #4a2212,1px 1px 0 #4a2212,0 -1.2px 0 #4a2212,0 1.2px 0 #4a2212,-1.2px 0 0 #4a2212,1.2px 0 0 #4a2212,0 1.5px 2px rgba(60,25,10,.55)";
const curLevel = () => Math.min(unlockedDay(), DAY_COUNT);
function levelState(n) { return save.days[n] >= 1 ? "done" : n === curLevel() && !(save.days[n] >= 1) ? "cur" : "todo"; }
function pageStates(page, override) { return [1, 2, 3, 4, 5].map((k) => { const n = (page - 1) * 5 + k; return override && override[n] ? override[n] : levelState(n); }); }
function ingIcon(spec) {
  const [kind, k] = spec.split(":");
  if (kind === "ui") return UI(k);
  if (kind === "top") return G.toppingIcons[k];
  if (kind === "req") return "data:image/svg+xml;utf8," + encodeURIComponent(reqIcon(k === "slices" ? { type: k, n: 6 } : { type: k }).replace('class="ri"', 'xmlns="http://www.w3.org/2000/svg" width="64" height="64"'));
  return "";
}
function cbLayout() {
  const H = G.H, sb = G.sb, st = G.st, pageTop = st + 62;
  if (G.wide) {
    const ph = Math.min(H - sb - pageTop - 118, 535), pw = ph * 2 / 3; // r16: room for the shared dock
    const kb = Math.min(1.25, ((G.wx1-G.wx0)-pw-90)/390), colW = 390*kb;
    const left = 195-(pw+48+colW)/2, dx = left+pw+48+colW/2-195;
    const bannerTop = pageTop + (ph-250*kb)/2 + 12;
    return {pageTop,ph,pw,left,dx,kb,bannerTop,tilesTop:bannerTop+212};
  }
  // r8 (Nadda): on phones the painted map is the hero (~2/3 of the screen) and the parchment dock stays compact (~23%)
  const bannerTop = Math.round(H - sb - 200), room = bannerTop - 10 - pageTop, ph = Math.max(300, Math.min(567, room)), pw = ph * 2 / 3;
  return {pageTop:pageTop + Math.max(0, (room - ph) / 2),ph,pw,left:(390-pw)/2,kb:1,bannerTop,tilesTop:bannerTop+116,compact:true};
}
function renderCookbook(anim) {
  const page = G.cbPage, book = bookOfPage(page), inBook = `หน้า ${pageInBook(page)}/${pagesOf(book).count}`, end = lastPage(save.days), Lt = cbLayout(), k = Lt.pw / 374, el = $("#cookbook");
  const firstN = (page - 1) * 5 + 1, cur = curLevel();
  if (!G.cbSelected || LV(G.cbSelected).page !== page) G.cbSelected = Math.max(firstN, Math.min(cur, firstN+4));
  const selected = G.cbSelected, selectedOrder = dayOrders(selected)[0];
  const coinHTML = `<div class="cb-coin${save.coins > 0 ? "" : " zero"}" style="top:${G.st}px"><img src="${UI("ui-coin")}" alt=""><b id="cb-coins">${save.coins}</b></div>`;
  let h = `<button class="cb-rb" id="cb-back" style="left:12px;top:${G.st + 4}px" aria-label="back"><img src="${UI("ui-back")}" alt=""></button>
`; void coinHTML; // r16: coins · decrees · settings live in the shared #hud (same spot as the homepage)
  h += `<div class="cb-page" style="left:${Lt.left}px;top:${Lt.pageTop}px;width:${Lt.pw}px;height:${Lt.ph}px"><canvas id="cb-cv"></canvas></div>`;
  h += `<button class="cb-head lab" id="cb-head" style="top:${Lt.pageTop + 6 * k}px;width:${Math.round(300 * k)}px;height:${Math.round(70 * k)}px;padding:${(6 * k).toFixed(1)}px ${(16 * k).toFixed(1)}px">
    <b class="ink" style="font-size:${(17 * k).toFixed(1)}px">ตำราพิซซ่าของราชาเป็ด</b>
    <span class="ink" style="font-size:${Math.max(Math.min(13, 12 / Math.min(1, G.s)), 12 * k).toFixed(1)}px">${k >= 0.95 ? `เล่ม ${book.id} · ${book.th} · ` : book.id === 1 ? "เล่ม 1 · " : `${book.th} · `}<img src="${UI("ui-star")}" alt=""> ${starsOf(book, save.days)}/${book.levels.length * 3}${Lt.compact ? ` · ${inBook}` : k < 0.8 ? "" : " · ดูชั้นตำรา"}</span></button>`;
  for (let i = 0; i < 5; i++) {
    const n = firstN + i, L = LV(n), z = ZONES[i], x = Lt.left + (z.node[0] / 1024) * Lt.pw, y = Lt.pageTop + (z.node[1] / 1536) * Lt.ph;
    const stt = levelState(n), stars = save.days[n] || 0;
    let nh = `<button class="node ${stt}${n === selected ? " selected" : ""}" data-n="${n}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--k:${(Lt.compact ? 0.84 : Math.max(0.92 * k, 48 / (46 * G.s))).toFixed(3)}"><span class="nn">${n}</span>`;
    if (stt === "done") { const ns = Math.max(1, Math.min(3, stars)); for (let j = 0; j < ns; j++) { const o = j - (ns - 1) / 2; nh += `<img class="st" src="${UI("ui-star")}" style="left:${23 + o * 15 - 8}px;top:${-17 + Math.abs(o) * 2.4}px" alt="">`; } } // r12: earned stars sit in one tight centred row (gentle arc) on the top edge
    if (stt === "todo") nh += `<img class="lk" src="${UI("ui-lock")}" alt="">`;
    if (stt === "cur") nh += `<span class="ring" aria-hidden="true"></span>`;
    if (stt === "cur") nh += `<img class="spk s1" src="${UI("sparkle")}" alt=""><img class="spk s2" src="${UI("twinkle")}" alt=""><img class="spk s3" src="${UI("sparkle")}" alt="">`;
    if (L.royal) nh += `<img class="royal-seal" src="${UI("seal-gold")}" alt="">`;
    nh += `<span class="nm lab ink">${L.th}</span></button>`;
    h += nh;
  }
  // fix1201: "you are here" marker (Chef Ping's head + paper label + bobbing ink pointer), placed beside the node after layout
  const curN = levelState(cur) === "cur" ? cur : 0, curPage = curN ? LV(curN).page : 0;
  // polish-1202 (C): no «เล่นอยู่ตรงนี้» tag — the player's own chef (current look, small, whole body) stands beside the current node
  if (curN && curPage === page) h += `<div class="here" id="cb-here" aria-hidden="true"><img class="hb" src="${chefBodyURL()}" alt=""></div>`;
  h += `<div class="cb-bot" style="left:0;top:0;width:390px;height:${G.H}px;transform-origin:195px ${Lt.bannerTop}px;transform:${Lt.dx ? `translateX(${Lt.dx}px) ` : ""}scale(${Lt.kb.toFixed(4)})">`;
  // page-corner tabs (fix1201: a dot + hint on the tab that leads to the page with the current level)
  const tabY = Lt.bannerTop - 26, toCur = curPage && curPage !== page ? (curPage > page ? "r" : "l") : "";
  h += `<button class="cb-tab l${page === 1 ? " off" : ""}${toCur === "l" ? " has-cur" : ""}" id="cb-prev" style="top:${tabY}px" aria-label="previous page"><img src="${UI("ui-tabL")}" alt="">${toCur === "l" ? `<i class="tab-dot"></i>` : ""}</button>
    <button class="cb-tab r${page >= end ? " off" : ""}${toCur === "r" ? " has-cur" : ""}" id="cb-next" style="top:${tabY}px" aria-label="next page"><img src="${UI("ui-tabR")}" alt="">${toCur === "r" ? `<i class="tab-dot"></i>` : ""}</button>`;
  if (toCur) h += `<span class="tab-hint lab ${toCur}" style="top:${tabY - 8}px"><b class="ink">${toCur === "r" ? "ด่านที่เล่นอยู่ →" : "← ด่านที่เล่นอยู่"}</b></span>`;
  // recipe banner B
  const B = Lt.bannerTop, rec = { th: selectedOrder.halves ? "ครึ่ง-ครึ่ง" : RECIPES[selectedOrder.recipe].th, need: selectedOrder.halves ? selectedOrder.need : RECIPES[selectedOrder.recipe].need };
  h += `<div class="cb-recipe-frame" style="top:${B-14}px;height:${Lt.compact ? 338 : 250}px"></div>`;
  h += `<div class="bn-strip" style="top:${B + 56}px"></div>
    <div class="bn-ribbon" data-level="${selected}" style="top:${B}px"><b class="ink">ด่าน ${selected} · ${LV(selected).th}</b></div>`;
  h += `<div class="cb-selected-recipe" style="top:${B+66}px"><span>พิซซ่า${rec.th}</span><div>${Object.entries(rec.need).map(([t,n])=>`<span class="cb-ingredient"><img src="${G.toppingIcons[t]}" alt="">${TOPPINGS[t].th} ×${n}</span>`).join("") || '<span class="cb-ingredient">แป้ง · ซอส · ชีส</span>'}</div></div>`;
  h += `<button id="cb-play" class="btn plank cb-play" style="top:${B+150}px">เล่นด่าน ${selected}</button>`;
  // tile bar (icon set C)
  const tile = (id, img, th, en, hot) => `<button class="tile${hot ? " hot" : ""}" id="${id}"><img src="${["tile-dress","tile-names","tile-rank","tile-recipes"].includes(img) ? `assets/img/ui/${img}.webp?v=20261214r34` : UI(img)}" alt=""><b>${th}</b><small>${en}</small>${id === "t-daily" ? questBadge() : ""}</button>`;
  h += Lt.compact ? `</div>` : `<div class="cb-foot" style="top:${Lt.tilesTop}px">${curN ? `ด่านที่เล่นอยู่: ด่าน ${curN} · ${LV(curN).th}` : "ผ่านครบทุกด่านแล้ว หน้าต่อไปกำลังตามมา"} · ${inBook}</div></div>`;
  // r16 (Nadda): the 4-button dock uses the SAME geometry as the homepage (.t-tiles, bottom-centre)
  h += `<div class="tiles t-tiles cb-dock">${tile("t-dress", "tile-dress", "แต่งตัวเชฟ", "Dress up")}${tile("t-tools", "tile-tools", "สกิลเชฟ", "Skills")}${tile("t-ducks", "tile-ducks", "สมุดลูกค้า", "Customers")}${tile("t-rank", "tile-rank", "อันดับ", "Rankings")}${tile("t-recipes", "tile-recipes", "สูตรพิซซ่า", "Recipes")}</div>`;
  el.innerHTML = h;
  { // r7: the page arrows sit under the book (not inside the right-hand column); the title centres on the page
    const tabsY = Lt.pageTop + Lt.ph - 54;
    el.querySelectorAll(".cb-tab, .tab-hint").forEach((t) => el.appendChild(t));
    const tl = $("#cb-prev"), tr = $("#cb-next");
    Object.assign(tl.style, { left: Lt.left + 6 + "px", right: "auto", top: tabsY + "px" }); Object.assign(tr.style, { left: Lt.left + Lt.pw - 54 + "px", right: "auto", top: tabsY + "px" });
    el.querySelectorAll(".tab-hint").forEach((t) => { const r = t.classList.contains("r"); Object.assign(t.style, r ? { left: "auto", right: (390 - (Lt.left + Lt.pw - 56)) + "px" } : { left: (Lt.left + 56) + "px", right: "auto" }, { top: (tabsY + 10) + "px" }); });
    $("#cb-head").style.left = Lt.left + Lt.pw / 2 + "px";
  }
  el.classList.toggle("cb-compact", !!Lt.compact);
  if (!Lt.compact) { const t = $("#cb-tasks"), sb = $("#cb-secret"); if (t && sb) Object.assign(sb.style, { right: "auto", left: Math.round(t.offsetLeft - sb.offsetWidth - 14) + "px" }); } // r11: wide — the secret-menu pill sits left of the decree scroll
  if (Lt.compact) { // r8: one compact dock — level + recipe on the left, «เล่นด่าน X» on the right, the 4 tiles below
    const B = Lt.bannerTop, S = (sel, st) => { const n = el.querySelector(sel); if (n) Object.assign(n.style, st); };
    S(".cb-recipe-frame", { top: B + "px", height: Math.max(150, G.H - B - 4) + "px" });
    const rb = el.querySelector(".bn-ribbon b"); if (rb) { const fit = () => { let fs = 18; rb.style.fontSize = ""; const rg = document.createRange(); rg.selectNodeContents(rb); while (fs > 11 && (rb.scrollWidth > rb.clientWidth + 0.5 || rg.getBoundingClientRect().width > rb.getBoundingClientRect().width - 1)) rb.style.fontSize = --fs + "px"; }; fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (rb.isConnected) fit(); }); } // r14: longer storybook names — re-fit once the Thai font is in, down to 11 px
    S(".bn-ribbon", { top: B + 10 + "px" }); S(".cb-selected-recipe", { top: B + 42 + "px" });
    S("#cb-play", { top: B + 13 + "px", left: "auto", right: "16px", width: "136px" });
    // r10 (Nadda, level 10): the ingredient pills get their own full-width row under «title + เล่นด่าน X» (wrap, never clipped)
    { const pills = el.querySelector(".cb-selected-recipe > div"), bot = el.querySelector(".cb-bot");
      if (pills && bot) { pills.classList.add("cb-pills"); bot.appendChild(pills); pills.style.top = B + 72 + "px";
        if (pills.scrollHeight > 26) pills.classList.add("two"); } }
    S(".cb-bot .tiles", { top: Lt.tilesTop + "px" });
  }
  // page art
  const cvEl = $("#cb-cv"), dpr = Math.min(G.dpr, 2.5);
  cvEl.width = Math.round(Lt.pw * dpr); cvEl.height = Math.round(Lt.ph * dpr);
  const g = cvEl.getContext("2d"); g.imageSmoothingQuality = "high";
  const now = composite(pageStates(page), book.slug);
  if (anim && LV(anim.n).page === page) cbAnimate(g, cvEl, anim, now, Lt);
  else g.drawImage(now, 0, 0, cvEl.width, cvEl.height);
  placeLabels(); placeHere();
  // wiring
  el.querySelectorAll(".node").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); const n = +b.dataset.n; audio.tap(); buzz(6); tapRipple(e);
    if (n > unlockedDay()) { toast("ผ่านด่านก่อนหน้าก่อนนะ", "Clear the level before first", "warn"); animIn(b, "shake"); return; }
    G.cbSelected = n; renderCookbook(); openIntro(n); }));
  const W = (id, fn) => wireBtn(id, fn);
  W("#cb-back", () => goto("title"));
  W("#cb-play", () => { if (selected > unlockedDay()) { toast("ผ่านด่านก่อนหน้าก่อนนะ", "", "warn"); return; } openIntro(selected); });
  W("#t-dress", () => { G.creatorBack = "cookbook"; goto("creator"); }); W("#t-rank", () => openRankings()); W("#t-recipes", () => recipes.open($("#t-recipes")));
  W("#t-tools", () => { G.shopBack = "cookbook"; goto("shop"); }); W("#t-ducks", () => { G.albumBack = "cookbook"; goto("album"); });
  W("#cb-head", () => openShelf());
  W("#cb-prev", () => { if (G.cbPage > 1) cbTurn(-1); });
  W("#cb-next", () => { if (G.cbPage < lastPage(save.days)) cbTurn(1); }); // r13: 3D storybook page-turn
}
// fix1201: put the "you are here" marker beside the current node on the side with the most room: try right / left at a
// few heights and keep the first spot that stays inside the page and touches no other node, star, lock, name, tab or head.
// polish-1202: a level name sits under its node — unless that lands on the next ring / name (short phones), then it moves beside the node
function placeLabels() {
  const nodes = [...document.querySelectorAll("#cookbook .node")], page = $(".cb-page"); if (!nodes.length || !page) return;
  const R = (e) => e.getBoundingClientRect(), pr = R(page);
  const rect = (e) => { const b = R(e); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; };
  const ring = (n) => { const b = R(n); const cx = b.left + b.width / 2, cy = b.top + b.height / 2, r = Math.max(b.width, b.height) / 2 + 5; return { l: cx - r, t: cy - r, r: cx + r, b: cy + r }; };
  const pad = (q, m) => ({ l: q.l - m, t: q.t - m, r: q.r + m, b: q.b + m });
  // polish-1202: clearance — every node's ring, stars, padlock and seal are obstacles (with a margin), not just the ring
  const rings = nodes.map((n) => [pad(ring(n), 3), ...[...n.querySelectorAll(".st,.lk,.royal-seal")].map((e) => pad(rect(e), 3))]);
  const ov = (a, b) => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
  const placed = [];
  nodes.forEach((n, i) => {
    const nm = n.querySelector(".nm"); if (!nm) return;
    let best = null;
    for (const cls of ["", "ab", "bs", "ls", "sr", "sl", "br", "bl", "ar", "al"]) {
      nm.classList.remove("sr", "sl", "br", "bl", "ab", "ar", "al", "bs", "ls"); if (cls) nm.classList.add(cls);
      const b = pad(rect(nm), 4); let cost = 0;
      rings.forEach((rg, j) => rg.forEach((q, m) => { if (j !== i || m > 0) cost += ov(b, q); })); placed.forEach((q) => { cost += ov(b, q); });
      cost += (Math.max(0, pr.left + 22 - b.l) + Math.max(0, b.r - (pr.right - 10)) + Math.max(0, b.b - (pr.bottom - 6))) * 60;
      if (!best || cost < best.cost) best = { cost, cls }; if (cost === 0) break;
    }
    nm.classList.remove("sr", "sl", "br", "bl", "ab", "ar", "al", "bs", "ls"); if (best.cls) nm.classList.add(best.cls);
    placed.push(rect(nm));
  });
}
function placeHere() {
  const m = $("#cb-here"); if (!m) return;
  const node = $("#cookbook .node.cur"); if (!node) { m.remove(); return; }
  const el = $("#cookbook"), base = el.getBoundingClientRect(), sc = G.s || 1;
  const R = (e) => { const b = e.getBoundingClientRect(); return { x: (b.left - base.left) / sc, y: (b.top - base.top) / sc, w: b.width / sc, h: b.height / sc }; };
  const page = R($(".cb-page")), nr = R(node);
  const obs = [];
  el.querySelectorAll(".node").forEach((n) => { if (n !== node) obs.push(R(n)); n.querySelectorAll(".st,.lk,.royal-seal,.nm").forEach((c) => obs.push(R(c))); });
  el.querySelectorAll("#cb-head,.cb-tab,.tab-hint,.bn-ribbon,.tiles,.bn-strip,.cb-foot").forEach((c) => obs.push(R(c)));
  const hit = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  m.classList.remove("left"); const mw = Math.max(m.offsetWidth, 32), mh = Math.max(m.offsetHeight, 66); // the sprite may still be decoding — never measure it as 0
  const cy = nr.y + nr.h / 2, inset = 8, padL = 20; // the red bookmark ribbon covers the page's left edge
  let best = null;
  fit: for (const dx of [0, 10, 22]) for (const dy of [0, 12, -12, 24, -24, 36, -36, 48, -48, 60, -60, 72, -72]) for (const side of ["right", "left"]) {
    const x = side === "right" ? nr.x + nr.w + 6 + dx : nr.x - 6 - mw - dx, y = cy - mh / 2 + dy, box = { x, y, w: mw, h: mh };
    const out = Math.max(0, page.x + padL - x) + Math.max(0, x + mw - (page.x + page.w - inset)) + Math.max(0, page.y + inset - y) + Math.max(0, y + mh - (page.y + page.h - inset));
    const cost = obs.reduce((a, o) => a + hit(box, o), 0) + out * 40;
    if (!best || cost < best.cost) best = { cost, x, y, side };
    if (cost === 0) break fit;
  }
  m.style.left = best.x.toFixed(1) + "px"; m.style.top = best.y.toFixed(1) + "px";
  m.classList.toggle("left", best.side === "left");
  G.hereFit = { side: best.side, cost: Math.round(best.cost) };
}
// first clear: the zone fills from the old tier to the new one in a widening circle from its node (~0.8 s)
function cbAnimate(g, cvEl, anim, now, Lt) {
  const before = composite(pageStates(LV(anim.n).page, { [anim.n]: "cur", [anim.n + 1]: "todo" }), bookOfLevel(anim.n).slug);
  const i = (anim.n - 1) % 5, z = ZONES[i], cx = (z.node[0] / 1024) * cvEl.width, cy = (z.node[1] / 1536) * cvEl.height;
  const t0 = performance.now(), dur = reduced() ? 400 : 850, R = Math.hypot(cvEl.width, cvEl.height) * 0.75;
  g.drawImage(before, 0, 0, cvEl.width, cvEl.height);
  setTimeout(() => { audio.arp(); }, 250);
  const spk = $("#cookbook").querySelector(`.node[data-n="${anim.n}"]`);
  if (spk && !reduced()) spk.classList.add("filled");
  const step = (t) => {
    const k = clamp((t - t0 - 250) / dur), e = 1 - Math.pow(1 - k, 3);
    g.drawImage(before, 0, 0, cvEl.width, cvEl.height);
    if (reduced()) { g.globalAlpha = e; g.drawImage(now, 0, 0, cvEl.width, cvEl.height); g.globalAlpha = 1; }
    else { g.save(); g.beginPath(); g.arc(cx, cy, Math.max(1, R * e), 0, TAU); g.clip(); g.drawImage(now, 0, 0, cvEl.width, cvEl.height); g.restore(); }
    if (k < 1 && document.body.contains(cvEl)) requestAnimationFrame(step);
    else if (anim.done) anim.done();
  };
  requestAnimationFrame(step);
}
function questBadge() { const Q = quests(); const ready = Q.list.filter((q) => progressOf(Q, q) >= q.target && !Q.claimed[q.id]).length + (allDone(Q) && !Q.chest ? 1 : 0); return ready ? `<i class="q-badge">${ready}</i>` : ""; }
SCENES.cookbook = {
  enter() {
    prepareTiers(IMG["book/b01-page"], ZONES, ZONE_RECT);
    // fix1201: entering the map always opens the page with the current level (paging inside one visit, or a trip to
    // the tools shop and back, keeps the page the player chose)
    if (!G.cbPage || G.prevScene !== "shop") G.cbPage = LV(curLevel()).page;
    const anim = G.cbAnim; G.cbAnim = null;
    if (anim) G.cbPage = LV(anim.n).page;
    G.cust = null; G.mini = null; G.day = G.day || null;
    if (anim) anim.done = () => { if (anim.then) setTimeout(anim.then, 250); };
    renderCookbook(anim);
    if (!anim) { const then = G.cbThen || (pondPage.due() ? pondPage.open : null); G.cbThen = null; if (then) setTimeout(() => { if (G.scene === "cookbook" && !G.trans) then(); }, 350); } // book 1 was finished before there was a book 2: say once that it is open
  },
  update() {},
  draw() {},
};
function veil(c, a) { const e = extents(); c.fillStyle = `rgba(250,232,205,${a})`; c.fillRect(e.x0, e.y0, e.x1 - e.x0, e.y1 - e.y0); }
const TIER_TH = { easy: "ง่าย", medium: "กลาง", hard: "ยาก", royal: "ถาดของราชา" };
async function openIntro(n) {
  const d = dayDef(n), tot = dayStarsTotal(d), prev = n > 1 ? dayDef(n - 1) : null;
  if (d.intro && CUSTOMERS[d.intro]) await loadLazy([CUSTOMERS[d.intro].sprite+"-happy"]);
  $("#in-rib").innerHTML = `ด่าน ${n}<small>${TIER_TH[d.tier]}</small>`;
  $("#in-title").innerHTML = `${d.th}<small>${d.en}</small>`;
  const by = CUSTOMERS[d.by]; $("#in-story").classList.toggle("by", !!by); if (by) await loadLazy([by.sprite + "-happy"]);
  $("#in-story").innerHTML = by ? `<img src="${faceURL(d.by)}" alt=""><span><b>${by.th}:</b> “${d.story[0]}”<small>${d.story[1]}</small></span>` : `<b>${save.names.chef}:</b> “${d.story[0]}”<small>${d.story[1]}</small>`;
  ensureTops(d.tops); // a later book's pictures: on their way while the player reads
  $("#in-goal").innerHTML = `เป้าหมาย: เสิร์ฟ ${d.orders} ถาด<small>Goal: serve ${d.orders} pizzas${d.time ? ` · bonus coins under ${Math.round(d.time * (1 + getPerk("patience")))}s (optional)` : ""}</small>`;
  // review (dr eggbot): the star goal before each level = average score per pizza for 1/2/3 stars (same thresholds as the result)
  $("#in-stars").innerHTML = `<em class="in-sg">ดาวของด่านนี้ · คะแนนเฉลี่ยต่อถาด<small>Stars · average score per pizza</small></em>` + d.stars.map((v, i) => `<span>${miniStars(i + 1)}<b>${v}+</b></span>`).join("");
  const nw = [];
  if (d.intro) nw.push(`<span><img class="dc-face" src="${faceURL(d.intro)}" alt="">ลูกค้าใหม่ ${CUSTOMERS[d.intro].th}</span>`);
  const newTops = prev ? d.tops.filter((t) => !prev.tops.includes(t)) : [];
  if (newTops.length) nw.push(`<span>${newTops.map((t) => `<img src="${G.toppingIcons[t]}" alt="">`).join("")}ของใหม่ ${newTops.map((t) => TOPPINGS[t].th).join(" ")}</span>`);
  const newReqs = d.book > 1 ? d.reqs.filter((t) => !LEVELS.some((L) => L.index < n && L.reqs.includes(t))) : prev ? d.reqs.filter((t) => !prev.reqs.includes(t)) : d.reqs;
  newReqs.forEach((t) => { const r = t === "slices" ? { type: t, n: 6 } : t === "nox" ? { type: t, top: "onion" } : { type: t }; nw.push(`<span>${reqIcon(r)}คำขอใหม่ ${t === "nox" ? "ไม่ใส่บางอย่าง" : reqText(r).th}</span>`); });
  if (d.unlocks) nw.push(`<span><img src="${UI("seal-gold")}" alt="">ผ่านแล้วได้สูตร ${RECIPES[d.unlocks].th}</span>`);
  const gv = dayOrders(n, null, guestsOpen()).find((o) => o.guest);
  if (gv) { const gd = GUESTS[gv.cust]; nw.push(`<span><img class="dc-face" src="${imgURL("album/" + gv.cust)}" alt="">ลูกค้าพิเศษ ${gd.th} จะแวะมา</span>`); loadGuests([gv]); }
  if (G.memArm) nw.push(`<span>${STAT_ICON.eye}ถาดความจำ: ออเดอร์แรกจะให้จำหน้าพิซซ่า</span>`);
  $("#in-new").innerHTML = nw.join("");
  $("#in-new").classList.toggle("hide", !nw.length);
  G.introDay = n;
  show("#intro"); animIn($(".intro-card"));
}
// batch 13: special guests unlock like the other specials (clear their level); an unlocked guest visits later levels (dayOrders)
const guestsOpen = () => SPECIALS.filter((d) => d.guest && save.days[d.level] >= 1);
function guestReady(id) { // one painted pose → the three mood keys; head crop measured from the sprite itself
  const im = IMG["g-" + id + "-neutral"], def = GUESTS[id]; if (!im || !def) return false;
  IMG["g-" + id + "-happy"] = IMG["g-" + id + "-meh"] = im;
  if (!def.face[2]) def.face = [Math.round(im.width / 2), Math.round(im.height * 0.3), Math.round(im.height * 0.5)];
  return true;
}
function loadGuests(orders) {
  const ids = [...new Set(orders.filter((o) => o.guest).map((o) => o.cust))];
  return loadLazy(ids.map((id) => "g-" + id + "-neutral")).then(() => ids.forEach(guestReady)).catch(() => {});
}
const traysOf = (orders) => [...new Set(orders.flatMap((o) => o.trays))];
async function startDay(n) {
  const def = dayDef(n), fest = activeCorner(); ensureTops(def.tops); // the other bowls (a mood order may want them) come along, the needed ones are waited for below
  let orders = dayOrders(n, fest ? fest.id : null, guestsOpen());
  await loadLazy(["bg-table", "bg-oven", ...[...new Set(orders.filter(o => !o.guest).map(o => CUSTOMERS[o.cust]?.sprite).filter(Boolean))].flatMap(sprite => ["happy","neutral","meh"].map(m => sprite+"-"+m))]);
  if (!(await ensureTops(traysOf(orders)))) { toast("ยังโหลดวัตถุดิบไม่ครบ ลองกดเริ่มอีกครั้งนะ", "Some ingredients didn't load · please try again", "warn"); return; } // an order without its pictures can't be cooked
  if (orders.some((o) => o.guest && !IMG["g-" + o.cust + "-happy"])) { // sprite not here yet: fetch it, then start (falls back to regulars on failure)
    loadGuests(orders).then(() => { if (orders.some((o) => o.guest && !guestReady(o.cust))) orders = dayOrders(n, fest ? fest.id : null); startDayWith(n, def, orders); });
    return;
  }
  startDayWith(n, def, orders);
}
function startDayWith(n, def, orders) {
  const ask = pickGuess(n, orders, def); if (ask) orders[ask.i].guess = ask; // at most one order a level says only a feeling
  G.day = { n, def, orders, i: 0, results: [], replay: (save.days[n] || 0) > 0, replayPaid: {}, diff: withPerks(difficulty(def)) };
  show("#intro", false);
  track("level_start", { level: n, replay: (save.days[n] || 0) > 0 }); startPlay("level", n);
  goto("order");
}

// ── v5c: level clear (stamp, stars, coins; retry-safe) ─────────
SCENES.dayend = {
  enter() {
    const D = G.day, d = D.def, tot = dayStarsTotal(d);
    const total = D.results.reduce((a, r) => a + r.total, 0), earned = D.results.reduce((a, r) => a + (r.pay ?? r.coins), 0);
    const relief = d.royal ? getPerk("royalStarRelief") * d.orders : 0;
    const stars = tot.filter((v) => total >= v - relief).length;
    const prev = save.days[D.n] || 0, wasOpen = unlockedDay();
    const bonus = Math.max(0, stars - prev) * 10; // star bonus only for NEW stars (never re-earned by retrying)
    save.days[D.n] = Math.max(prev, stars); save.best[D.n] = Math.max(save.best[D.n] || 0, total); save.coins += bonus;
    const firstClear = prev === 0 && stars >= 1;
    // fix1201 r2: first clear of level 1 tops the level's coins up to at least 100, so a new player can buy one item (shop prices unchanged)
    const gift = firstClear && D.n === 1 ? Math.max(20, 100 - (earned + bonus)) : 0; save.coins += gift;
    const page3 = PAGES.some((P) => [1, 2, 3, 4, 5].every((k) => save.days[(P.page - 1) * 5 + k] === 3));
    G.questDone = questEvent(quests(), "level", { key: d.id, stars, prevStars: prev, firstClear, index: D.n, royal: !!d.royal, page3 });
    persist(); setCoins(bonus + gift > 0);
    G.dayResult = { n: D.n, total, stars, bonus, earned, firstClear, gift };
    track("level_complete", { level: D.n, stars, total, coins: earned + bonus + gift }); finishPlay({ stars });
    setTimeout(() => { if (["result", "dayend", "cookbook"].includes(G.scene)) checkRewards(); }, 2200);
    if (bonus > 0) track("coins_earned", { n: bonus, src: "level_stars" });
    if (gift > 0) track("coins_earned", { n: gift, src: "level_gift" });
    // fix1201 r2: the level shows ONE name everywhere (map node, footer, intro, day-end): Thai name first + small English
    $("#de-rib").innerHTML = `${stars === 0 ? "จบ" : "ผ่าน"}ด่าน ${D.n}${stars === 0 ? "" : "!"}<small>${d.th}</small>`;
    popStars($("#de-stars"), stars, 400, "dayend");
    $("#de-total").innerHTML = `คะแนนรวม <b>${total}</b><small>1 ดาว ${tot[0]} · 2 ดาว ${tot[1]} · 3 ดาว ${tot[2]}</small>`;
    const lines = [["ไม่เป็นไรนะ ลองอีกครั้งกัน เชฟเชื่อว่าทำได้!", "That's okay, let's try again!"], ["ผ่านแล้ว! ด่านต่อไปเปิดแล้วนะ", "Cleared! The next level is open."],
      ["เก่งมาก! ลองเก็บ 3 ดาวไหม", "Great! Try for 3 stars?"], ["สุดยอดเลยเชฟ! ลูกค้าติดใจทุกคน", "Amazing! Every customer loved it."]];
    $("#de-line").innerHTML = `<b>${save.names.chef}:</b> “${lines[stars][0]}”<small>${lines[stars][1]}</small>`;
    // loop r3: "step to practise" = the lowest average part over this level's trays, only when it is below 0.9
    { const PL = { dough: ["แป้ง", "Dough"], sauce: ["ทาซอส", "Sauce"], cheese: ["โรยชีส", "Cheese"], toppings: ["วางท็อปปิ้ง", "Toppings"], bake: ["อบ", "Bake"], slice: ["หั่น", "Slice"] };
      const rs = D.results.filter((r) => r.parts), avg = {};
      for (const k in PL) { const v = rs.map((r) => r.parts[k]).filter((x) => typeof x === "number"); if (v.length) avg[k] = v.reduce((a, x) => a + x, 0) / v.length; }
      const low = Object.keys(avg).sort((x, y) => WEIGHTS[y] * (1 - avg[y]) - WEIGHTS[x] * (1 - avg[x]))[0]; // r32: the step that cost the most points
      $("#de-tip").innerHTML = low && avg[low] < 0.9 ? `ขั้นที่ควรฝึก: <b>${PL[low][0]}</b><small>Step to practise: ${PL[low][1]}</small>` : "";
      show("#de-tip", !!(low && avg[low] < 0.9)); }
    $("#de-list").innerHTML = D.results.map((r) => `<div class="de-row"><img class="dc-face" src="${faceURL(r.cust)}" alt=""><span>${r.dishName || "พิซซ่า"+RECIPES[r.recipe].th}</span><b>${r.total}</b><span class="dc-stars">${miniStars(r.stars)}</span></div>`).join("");
    $("#de-coins").innerHTML = `<i class="coin"></i>+${earned}${bonus ? ` <span>โบนัสดาวใหม่ +${bonus}</span>` : ""}${gift ? ` <span>ของขวัญด่านแรก +${gift}</span>` : ""}`;
    const opened = unlockedDay() > wasOpen && unlockedDay() <= DAY_COUNT && bookOfLevel(unlockedDay()) === bookOfLevel(D.n) ? unlockedDay() : 0; // the first level of a new book has its own card
    const nd = opened ? dayDef(opened) : null, gotRec = firstClear && d.unlocks;
    $("#de-new").innerHTML = (gotRec ? `<span><img src="${UI("seal-gold")}" alt="">ได้สูตรใหม่ในตำรา: ${RECIPES[d.unlocks].th}</span>` : "") +
      (opened ? `<span>เปิดด่าน ${opened} แล้ว!</span>${nd.intro ? `<img class="dc-face" src="${faceURL(nd.intro)}" alt=""><span>${CUSTOMERS[nd.intro].th}กำลังมา</span>` : ""}` : "");
    $("#de-new").classList.toggle("hide", !opened && !gotRec);
    const canNext = stars >= 1 || (save.days[D.n] || 0) >= 1;
    show("#btn-de-next", canNext);
    $("#btn-de-next").innerHTML = D.n >= DAY_COUNT ? "ดูตำรา<small>Cookbook</small>" : firstClear && d.royal ? "พบราชา<small>See the King</small>" : "ด่านต่อไป<small>Next level</small>";
    $("#btn-de-retry").classList.toggle("mint", stars === 0); $("#btn-de-retry").classList.toggle("cream", stars > 0);
    $("#btn-de-retry").innerHTML = stars <= 2 ? "ลองใหม่ให้ดีขึ้น<small>Try for more stars</small>" : "เล่นอีกครั้ง<small>Retry</small>";
    $("#de-daily").innerHTML = (G.questDone = [...(G.questDone || []), ...(G.questKeep || [])], G.questKeep = null, G.questDone && G.questDone.length) ? `<div class="dg done"><span class="dg-txt"><b>ราชโองการสำเร็จ ${G.questDone.length} ข้อ</b><small>ไปรับรางวัลที่กระดานราชโองการ</small></span></div>` : "";
    // royal wax stamp drops onto the card (stamp-star sprites inside the seal)
    const sealEl = $("#de-stamp");
    sealEl.innerHTML = stars ? `<img class="seal" src="${UI("seal-red")}" alt=""><span class="ss">${[0, 1, 2].map((i) => `<img src="${imgURL("fx/stamp-star")}" class="${i < stars ? "" : "off"}" alt="">`).join("")}</span>` : "";
    sealEl.classList.toggle("hide", !stars);
    if (stars) setTimeout(() => { if (G.scene !== "dayend") return; animIn(sealEl, "drop"); setTimeout(() => { audio.stamp(); buzz(20); const p = domXY(sealEl); fx("puff", p.x, p.y + 10, { n: 5, sp: 70, size: 0.9 }); }, reduced() ? 50 : 380); }, 900);
    if (firstClear) G.cbAnim = { n: D.n };
    if (firstClear && d.royal && !save.unlockSeen) G.pendingUnlock = true;
    audio.fanfare(stars >= 1);
    if (stars >= 1) setTimeout(() => { if (G.scene === "dayend") slowConfetti(); }, 1300);
    G.chef = null; G.cust = null; G.mini = null;
    // polish-1202: the player's chef stands on the floor between the card and the buttons (full body, never under a button)
    setTimeout(() => { if (G.scene !== "dayend") return;
      const card = $(".de-card").getBoundingClientRect(), btns = $(".de-btns").getBoundingClientRect(), Y = (cy) => (cy - G.oy) / G.s;
      if (G.wide) { // round 4: Chef stands beside the card on desktop windows (left of it, feet on the floor above the buttons)
        const feetW = Y(btns.top) - 6, hW = Math.min(DUCK_H * 1.5, feetW - (G.st + 84)), xr = (card.left - G.ox) / G.s;
        G.chef = makeDuck(HUMAN, Math.round(xr - (heroDuck() ? 0.33 : 0.2) * hW - 40), Math.round(feetW), hW / DUCK_H); G.chef.idleBob = true; G.chef.actor.hand = 0; if (stars >= 1) { const ch = G.chef; setTimeout(() => { play(ch.actor, "cheer"); ch.hop = 0.45; }, 700); setTimeout(() => greet(ch), 4200); } return;
      }
      const top = Y(card.bottom) + 6, feet = Y(btns.top) - 4, h = Math.min(DUCK_H * 1.15, feet - top);
      if (h < DUCK_H * 0.55) return;
      G.chef = makeDuck(HUMAN, 390 - (heroDuck() ? 0.33 : 0.2) * h - 12, feet, h / DUCK_H); G.chef.idleBob = true; if (stars >= 1) { const ch = G.chef; setTimeout(() => { play(ch.actor, "wave"); ch.hop = 0.45; }, 700); } }, 60);
  },
  react(dt) { // the chef lives with the result: dances for three stars, looks at the card and nods for one or two, shakes it off and waves for none
    const ch = G.chef, R = G.dayResult; if (!ch || !R || reduced()) return; ch.deT = (ch.deT ?? 3.2) - dt; if (ch.deT > 0 || ch.actor.act) return; ch.deT = 3.6 + Math.random() * 2.4; ch.deN = (ch.deN || 0) + 1;
    if (R.stars === 3) { const k = ch.deN % 3; play(ch.actor, k === 1 ? "dance" : k === 2 ? "cheer" : "wave"); if (k === 2) ch.hop = 0.45; }
    else if (R.stars) { lookAt(ch.actor, G.wide ? 0.9 : -0.5, -0.7, 1.4); play(ch.actor, ch.deN % 2 ? "nod" : "dance"); }
    else if (ch.deN === 1) { lookAt(ch.actor, -0.4, 0.8, 1.2); play(ch.actor, "shake"); } else greet(ch);
  },
  update(dt) { if (G.chef) { updateDuck(G.chef, dt); this.react(dt); } if (Math.random() < dt * 1.5) fx("sparkle", Math.random() * 390, G.st + 40 + Math.random() * 200, { sp: 10 }); },
  draw(c) { shopDynamic(c); veil(c, 0.3); if (G.chef) drawDuckS(c, G.chef); },
};

// ── v5c: Chef's tools shop — perk equip system (coins only) + v5 cosmetics + tip jar (UI only) ──
let shopTab = "hat";
const classicHatURL = () => {
  if (faceCache.hat) return faceCache.hat;
  const c = makeCanvas(130, 95), g = c.getContext("2d"); g.drawImage(IMG.chef, 90, 0, 260, 190, 0, 0, 130, 95);
  return (faceCache.hat = c.toDataURL());
};
const itemImg = (it) => (it.img ? imgURL(it.img) : it.kind === "hat" ? classicHatURL() : "");
const equippedId = (kind) => (kind === "decor" ? save.decorEq : save[kind]);
// polish-1202 (batch 9): placed cosmetic decor (lemon tree …) — the plain-shop slot never says «ร้านโล่ง» while something stands in the shop
const placedDecor = () => decorate.placed().filter((it) => it.cosmetic);
function slotHTML(kind) {
  const pd = kind === "decor" && save.decorEq === "decor-none" ? placedDecor() : [];
  if (pd.length) return `<div class="slot"><img src="${itemImg(pd[0])}" alt=""><span><b>${pd[0].th}</b><span class="sl"><em>${pd.length > 1 ? `วางอยู่ ${pd.length} ชิ้น` : "วางในร้านอยู่"}</em></span></span></div>`;
  const it = shopItem(equippedId(kind)) || shopItem(kind === "decor" ? "decor-none" : kind + "-classic"), t = tierOf(save, it.id);
  const line = PERKS[it.id] ? `${STAT_ICON[PERKS[it.id].ico]}<em>${kind === "decor" ? "+" + Math.round(PERKS[it.id].tiers[Math.max(1, t) - 1] * 100) + "%" : perkLine(it.id, t).replace(/^[^+−\d]*/, "")}</em>` : `<em>${it.price ? "ของแต่งสวย" : "ของเริ่มต้น"}</em>`;
  return `<div class="slot">${it.img || kind === "hat" ? `<img src="${itemImg(it)}" alt="">` : `<span class="slot-empty"><img src="${imgURL("ui/ico-empty")}" alt=""></span>`}<span><b>${it.th}</b><span class="sl">${line}</span></span></div>`;
}
// loop r1: one atmosphere line per cosmetic card ("ไม่มีพลัง" is said once in the tab header instead of on every row)
const SHOP_MOOD = {
  "hat-classic": "เล่นด้วยฝีมือล้วน ๆ ไม่มีโบนัส", "hat-polka": "ลายจุดชมพู สดใสทั้งครัว",
  "plate-classic": "จานขาวเรียบ เข้ากับทุกสูตร",
};
const SHOP_HEAD = {
  hat: ["สกิล", "สกิลเชฟช่วยเล่นนิดหน่อย · ชุดและหมวกของเชฟเปลี่ยนได้ที่ «แต่งตัวเชฟ» เท่านั้น"],
  plate: ["จาน", "จานพลังช่วยเรื่องลูกค้า · จานเรียบเป็นของเริ่มต้น"],
};
function renderShop() {
  updateShopCaption();
  document.querySelectorAll("#shop-tabs .tab").forEach((t) => t.classList.toggle("on", t.dataset.k === shopTab));
  $("#loadout").innerHTML = `<button class="lo-chef" id="lo-chef" aria-label="แต่งตัวเชฟ"><img src="${chefHeadURL()}" alt=""><span>แต่งตัว</span></button>` + ["hat", "plate", "decor"].map(slotHTML).join("");
  $("#lo-chef").addEventListener("click", () => { audio.tap(); G.creatorBack = "shop"; goto("creator"); });
  const items = SHOP.filter((it) => it.kind === shopTab && (!it.img || IMG[it.img]) && !(it.kind === "hat" && !PERKS[it.id] && it.price)); // r8: no look-only hats here (Dress-up owns hats)
  const row = (it) => {
    const P = PERKS[it.id], t = tierOf(save, it.id), own = P ? t > 0 : owns(it.id);
    const on = equippedId(it.kind) === it.id;
    const pips = P ? `<span class="pips">${[1, 2, 3].map((k) => `<i class="${k <= t ? "on" : ""}"></i>`).join("")}</span>` : "";
    let eff;
    if (P) eff = `${STAT_ICON[P.ico]}<span>${perkLine(it.id, Math.max(1, t))}${t > 0 && t < 3 ? ` <b class="nx">→ ขั้น ${t + 1}: ${perkLine(it.id, t + 1).match(/[+−]?[\d.]+\s?(%|วิ|°|เหรียญ|คะแนน)?/g)?.[0] || ""}</b>` : ""}</span>`;
    else eff = `<span class="mood">${SHOP_MOOD[it.id] || (it.price ? "ของแต่งสวย" : "ของเริ่มต้น")}</span>`;
    let btn;
    if (P && !own) btn = `<button class="buy buyp${save.coins < P.cost[0] ? " poor" : ""}" data-id="${it.id}" data-a="buy">ซื้อ<small><i class="coin"></i>${P.cost[0]}</small></button>`;
    else if (!P && !own) btn = `<button class="buy buyp${save.coins < it.price ? " poor" : ""}" data-id="${it.id}" data-a="buy">ซื้อ<small><i class="coin"></i>${it.price}</small></button>`;
    else if (!on) btn = `<button class="buy use" data-id="${it.id}" data-a="wear">ใส่</button>`;
    else if (P && t < 3) btn = `<button class="buy up${save.coins < P.cost[t] ? " poor" : ""}" data-id="${it.id}" data-a="up">อัปขั้น ${t + 1}<small><i class="coin"></i>${P.cost[t]}</small></button>`;
    else btn = `<button class="buy on" data-id="${it.id}" data-a="none">${P ? "ขั้นสูงสุด" : "ใส่อยู่"}</button>`;
    const img = it.img || it.kind === "hat" ? `<img src="${itemImg(it)}" alt="">` : `<span class="slot-empty big"><img src="${imgURL("ui/ico-empty")}" alt=""></span>`;
    return `<div class="prow${on ? " on" : ""}${G.shopTry === it.id ? " try" : ""}"><button class="pic" data-try="${it.id}" aria-label="${txt("ลองดู", "Preview")} ${it.th}">${img}</button><div class="pt"><b>${it.th} ${pips}</b><span class="eff">${eff}</span></div>${btn}</div>`;
  };
  const hd = SHOP_HEAD[shopTab];
  // fix1201 shop: coin shop = play coins only; two sections — looks only (no perk) first, then chef's tools (perks)
  const looks = items.filter((it) => !PERKS[it.id]), tools = items.filter((it) => PERKS[it.id]);
  const sec = (th) => `<div class="shop-sec"><b>${th}</b></div>`;
  $("#shop-grid").innerHTML = (hd ? `<div class="shop-sub">${hd[1]}</div>` : "") +
    (looks.length ? sec(shopTab === "hat" ? "ไม่ใช้สกิล · เล่นได้ทุกด่าน" : "แต่งอย่างเดียว · 0% โบนัส") + looks.map(row).join("") : "") +
    (tools.length ? sec(shopTab === "hat" ? "สกิลเชฟ · ช่วยเล่น" : "เครื่องมือเชฟ · ช่วยเล่น", "Chef's tools · small help") + tools.map(row).join("") : "") +
    `<div class="shop-note">ใส่ได้หมวดละ 1 ชิ้น · อัปเกรด 3 ขั้น · ไม่มีของก็ผ่านทุกด่าน</div>`;
  $("#shop-grid").querySelectorAll("[data-try]").forEach(b => b.addEventListener("click", () => {
    G.shopTry = b.dataset.try; audio.tap(); if (!reduced()) G.chef.hop = .45;
    const scroll = $("#shop-grid").scrollTop; renderShop(); $("#shop-grid").scrollTop = scroll;
  }));
  $("#shop-grid").querySelectorAll(".buy").forEach((b) => b.addEventListener("click", (e) => { tapRipple(e); shopAction(b.dataset.id, b.dataset.a); }));
  $("#shop-grid").scrollTop = 0; moreCue();
}
// fix1201 shop: "more below" cue — soft fade + small label while the list still has rows below the fold
function moreCue() {
  const g = $("#shop-grid"), more = g.scrollHeight - g.clientHeight - g.scrollTop > 8;
  g.classList.toggle("more", more); show("#shop-more", false); // polish-1202 (batch 5): a soft fade says "more below"; no pill over the last row
}
// fix1201 shop: «สนับสนุนเชฟปิ๊ง» — books 3–5 + tip jar (same demo handlers + store.js prices), opened from the shop header
function openSupport() {
  $("#sup-book-price").textContent = getStorePrice("full_unlock");
  if (!$("#sup-tips").dataset.on) { $("#sup-tips").innerHTML = tipJarHTML(); wireTips($("#sup-tips")); $("#sup-tips").dataset.on = 1; }
  show("#support"); $(".sup-panel").scrollTop = 0; animIn($(".sup-panel")); audio.tap();
}
function shopAction(id, act) {
  const it = shopItem(id); if (!it || act === "none") return;
  const P = PERKS[id];
  audio.tap(); buzz(6);
  if (act === "buy" || act === "up") { // polish-1203: ask before any coins leave the purse
    const t = tierOf(save, id), cost = act === "buy" ? (P ? P.cost[0] : it.price) : P.cost[t];
    if (save.coins < cost) { askShort({ th: act === "up" ? `${it.th} ขั้น ${t + 1}` : it.th, en: act === "up" ? `${it.en}, tier ${t + 1}` : it.en, price: cost, img: itemImg(it) }); return; }
    askBuy({ th: act === "up" ? `${it.th} ขั้น ${t + 1}` : it.th, en: act === "up" ? `${it.en}, tier ${t + 1}` : it.en, price: cost, img: itemImg(it) }, () => shopApply(id, act));
    return;
  }
  shopApply(id, act);
}
function shopApply(id, act) {
  const it = shopItem(id); if (!it) return;
  const P = PERKS[id];
  const pay = (n) => { if (save.coins < n) { askShort({ th: it.th, en: it.en, price: n, img: itemImg(it) }); return false; } save.coins -= n; track("coins_spent", { item: id, n, act }); return true; };
  const wear = () => { if (it.kind === "decor") save.decorEq = id; else save[it.kind] = id; };
  if (act === "buy") {
    if (!pay(P ? P.cost[0] : it.price)) return;
    save.owned[id] = P ? 1 : true; if (it.cosmetic) delete save.decorOff[id]; else wear();
    audio.fanfare(true); toast("ได้ของใหม่แล้ว!", "Bought!");
    if (G.scene === "shop") for (let i = 0; i < 8; i++) fx("sparkle", 195 + (Math.random() - 0.5) * 200, G.L.bgDio.toY(700) + (Math.random() - 0.5) * 160, { sp: 30 });
  } else if (act === "up") {
    const t = tierOf(save, id); if (!pay(P.cost[t])) return;
    save.owned[id] = t + 1; audio.fanfare(true); toast(`อัปเป็นขั้น ${t + 1} แล้ว!`, `Upgraded to tier ${t + 1}`);
    if (G.scene === "shop") for (let i = 0; i < 8; i++) fx("star", 195 + (Math.random() - 0.5) * 200, G.L.bgDio.toY(700) + (Math.random() - 0.5) * 160, { sp: 40 });
  } else if (act === "wear") wear();
  else if (act === "off") save.decorEq = "decor-none";
  else if (act === "clear") { placedDecor().forEach((d) => (save.decorOff[d.id] = true)); save.decorEq = "decor-none"; }
  else if (act === "toggle") { if (save.decorOff[id]) delete save.decorOff[id]; else save.decorOff[id] = true; }
  if (it.kind === "hat" && G.chef) { G.chef.hop = 0.45; quackDuck(G.chef, true); }
  G.shopTry = null; persist(); setCoins(true); G.bgs = {};
  if (G.scene !== "decor") renderShop(); else if (act === "buy" || act === "up") decorate.bought(id);
}
// v5c push5: keep "ร้านเครื่องมือเชฟ" on one line on any phone/font — shrink 1px at a time (20 → ≥14px) until it fits
function fitShopTitle() {
  const t = $(".shop-rib .rib-t"); if (!t) return;
  let fs = 20; t.style.fontSize = "";
  while (fs > 14 && t.scrollWidth > t.clientWidth + 0.5) t.style.fontSize = --fs + "px";
}
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (G.scene === "shop") fitShopTitle(); fitShopName(); });
function layoutShopChef() {
  const ch = G.chef; if (!ch) return;
  $(".shop-panel").style.top = (G.wide ? G.st + 80 : G.st + 216) + "px";
  if (G.wide) { // r20: the chef and her name plate share the free strip right of the panel, whatever its width
    const cx = Math.round(390 + Math.min(G.wx1 - 390, 320) / 2), foot = Math.min(orderFoot(), G.H - G.sb - 74);
    ch.x = cx; ch.y = foot; ch.scale = Math.min(430, foot - (G.st + 196)) / DUCK_H;
    document.documentElement.style.setProperty("--shopcx", cx + "px");
  } else { ch.x = 83; ch.y = G.st + 200; ch.scale = 142 / DUCK_H; }
}
function updateShopCaption() { // the chef's name with the skill she uses, or the thing being tried on
  const it = shopItem(G.shopTry || (shopTab === "plate" ? save.plate : save.hat)) || shopItem("hat-classic"), none = it.id === "hat-classic";
  $("#shop-preview-caption").innerHTML = `${G.shopTry ? it.th : save.names.chef}<small>${G.shopTry ? "ลองดูอยู่" : none ? "ยังไม่ได้ใส่สกิล" : it.th}</small>`;
}
// the decorating page (js/decorate.js): the decoration and corner tabs of the shop page open it
const decorate = createDecorate({ G, $, audio, txt, lang: uiLang, reduced, extents, toClient: (x, y) => ({ x: G.ox + x * G.s, y: G.oy + y * G.s }), fx, buzz, persist, totalStars, cornerOpen, activeCorner,
  save: () => save, act: (id, a) => shopAction(id, a), ripple: (e) => tapRipple(e), atmos: (c) => drawAtmos(c, "decor") });
SCENES.decor = decorate.scene;
SCENES.shop = {
  enter() {
    const L = G.L;
    G.shopTry = null;
    G.chef = makeDuck(HUMAN, 0, 0, 1); G.chef.entrance = 0;
    layoutShopChef();
    G.cust = null;
    renderShop();
    fitShopTitle(); requestAnimationFrame(fitShopTitle);
  },
  update(dt) { if (G.chef) updateDuck(G.chef, dt); },
  draw(c) {
    if (G.wide) shopDynamic(c); else { drawFestival(c); drawDecor(c, G.L.bgDio, "shop"); }
    if (G.chef) { drawDuckS(c, G.chef); if (shopTab === "plate") { const h = duckH(G.chef); const dk = heroDuck(); drawPlate(c, G.chef.x, G.chef.y - h * (dk ? 0.29 : 0.43), h * (dk ? 0.17 : 0.19), 0.8, false, shopItem(G.shopTry || save.plate)?.img || "plate"); } } // she shows the plate you are looking at
  },
  down(p) { const ch = G.chef; if (ch) if (Math.abs(p.x - ch.x) < 60 && p.y < ch.y && p.y > ch.y - duckH(ch)) { quackDuck(ch, true); ch.hop = 0.45; burst("heart", ch.x, ch.y - duckH(ch) * 0.8, 3, 90, { max: 1.1, g: -40 }); } },
};
// ── v5c: Chef creator «แต่งตัวเชฟ» (scene "creator") — cosmetic looks only, play coins only, no perks ──
// Stage = the staged shop plate with the painted chef lifted out (creator/chef-stage.webp); the chef is drawn on top
// with the current look. Bottom sheet: skin row, category tabs (the open tab shows ONLY its category), item tiles.
let lookTab = "hair";
const LOOK_SLOT = Object.fromEntries(LOOK_TABS.map((t) => [t.kind, t.k]));
const COIN_IMG = () => UI("ui-coin");
function crLayout() {
  if (G.wide) { // round 4: desktop — the chef stands big on the painted rug in the middle, names + skin on the left, the look grid on the right
    const H = G.H, sb = G.sb, st = G.st, e = extents(), k = Math.max((e.x1 - e.x0) / 1024, (e.y1 - e.y0) / 1536), P = CHEF_ON_PLATE;
    const rugFeet = P.y + 1000 * P.k, pTop = Math.round(st + 62), pH = Math.round(H - sb - pTop - 6);
    const x = clamp(195 - 512 * k, e.x1 - 1024 * k, e.x0), y = clamp(H - sb - 84 - rugFeet * k, e.y1 - 1536 * k, e.y0);
    const feet = Math.round(y + rugFeet * k), h = Math.min(0.66 * H, feet - (st + 78));
    return { panelTop: pTop, skinTop: Math.round(st + 74 + 118), panelH: pH, stage: { x, y, k }, chef: { x: 195, feet, h, painted: false } };
  }
  const H = G.H, sb = G.sb, st = G.st, panelH = Math.round(clamp(H - sb - st - 300, 376, 394)) /* two full tile rows always show */, panelTop = Math.round(H - sb - panelH + 14), skinTop = st + 62; // r24: names and title on the left, skin colours on the right, the whole height between them is the chef's
  const e = extents(), k = Math.max((e.x1 - e.x0) / 1024, (e.y1 - e.y0) / 1536); // polish-1202: the stage covers the full width (tablets: no flat band at the side)
  const x = clamp(195 - 500 * k, e.x1 - 1024 * k, e.x0), y = e.y0;
  // the chef: as painted on the rug when there is room; on short screens smaller, feet just above the skin row
  const P = CHEF_ON_PLATE, full = 1000 * P.k * k, feet0 = y + (P.y + 1000 * P.k) * k, top0 = st + 62;
  const feet = Math.min(feet0, panelTop - 7), h = Math.min(full, feet - top0);
  return { panelTop, skinTop, panelH, stage: { x, y, k }, chef: { x: x + (P.x + CHEF_SPR.w * P.k / 2) * k, feet, h, painted: h >= full - 0.5 && feet === feet0 } };
}
const tileKey = (it) => it && it.tile ? "chef/" + it.tile : null;
function lookTiles() { const a = LOOKS.filter((it) => it.kind === LOOK_TABS.find((t) => t.k === lookTab).kind && (!it.tile || IMG[tileKey(it)])); return [...a.filter((it) => REWARDS[it.id]), ...a.filter((it) => !REWARDS[it.id])]; } // v6 s3: reward outfits first
// r24: changing the character later, from Dress-up. The picker itself is in js/welcome.js.
const lookFor = (id) => { // the two dolls share one wardrobe; only an untouched starting haircut changes with the character
  const a = heroDef(save.hero), b = heroDef(id), hair = (h) => (h.look && h.look.hair) || LOOK_DEFAULT.hair; if (!b.look || a === b) return save.look;
  const other = HEROES.filter((h) => h.look && h !== b).map(hair); return other.includes(save.look.hair) ? { ...save.look, hair: hair(b), col: { ...save.look.col, hair: 0 } } : save.look; };
let heroAsk = 0;
async function setHero(id) {
  const h = heroDef(id), my = ++heroAsk; if (h.id === save.hero) { if (G.chef) quackDuck(G.chef, true); return; }
  await loadHero(h.id); if (my !== heroAsk) return; const old = heroDef(save.hero); // a quicker second tap wins
  if (h.sprite && !IMG[h.sprite + "-neutral"]) { toast("ตัวนี้ยังมาไม่ถึง ลองใหม่อีกครั้งนะ", "Not here yet, please try again", "warn"); return; }
  if (h.look) save.look = { ...lookFor(h.id) }; if (save.names.chef === old.chef) save.names.chef = h.chef; // a name the player never changed follows the character
  save.hero = h.id; persist(); applyNames();
  const ch = G.chef; if (ch && G.scene === "creator") { ch.actor.im = ch.actor.old = null; quackDuck(ch, true); play(ch.actor, "cheer"); if (!reduced()) fx("puff", ch.x, ch.y - 24, { n: 8, sp: 130, size: 1.7 }); }
}
const PEN = '<svg class="t-pen" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 20l1.2-4.6L15.6 5a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8 4 20z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M13.8 6.8l3.4 3.4" stroke="currentColor" stroke-width="1.8"/></svg>';
function renderCreator() {
  const el = $("#creator"), Lc = G.crL || (G.crL = crLayout());
  $("#cr-skin").style.top = Lc.skinTop + "px";
  $("#cr-panel").style.top = Lc.panelTop + "px"; $("#cr-panel").style.height = Lc.panelH + "px";
  $("#cr-skin-sw").innerHTML = SKINS.map((k, i) => `<button class="sw${save.look.skin === i ? " on" : ""}" data-i="${i}" style="background:${k.sw}" aria-label="skin ${i + 1}"></button>`).join("");
  $("#cr-tabs").innerHTML = LOOK_TABS.map((t) => `<button class="crt${t.k === lookTab ? " on" : ""}" data-k="${t.k}" aria-label="${t.en}"><span class="crt-i">${IMG["chef/t-ico-" + t.k] ? `<img src="${imgURL("chef/t-ico-" + t.k)}" alt="">` : ""}</span><b>${t.th}</b></button>`).join("");
  const items = lookTiles(), cur = save.look[lookTab];
  $("#cr-grid").innerHTML = items.map((it) => {
    const own = ownsLook(it.id), on = cur === it.id;
    const rp = rewardProg(it.id), cv = on ? save.look.col?.[lookTab] | 0 : 0;
    const art = it.tile ? `<img class="ti" src="${cv && tileColored(it, cv) || imgURL(tileKey(it))}" alt="">` : `<span class="tl" data-noglue><b>${it.th}</b></span>`;
    const lp = LOOK_PERKS[it.id], perkBadge = lp ? `<span class="pkp">+${Math.round(lp.v * 100)}%</span>` : "";
    // r24: the picture has the card to itself, price / lock / state sit on a strip below it
    const foot = on ? `<span class="crf on">ใส่อยู่</span>` : own ? `<span class="crf own">มีแล้ว</span>`
      : rp ? `<span class="crf rwp"><img src="${UI("ui-lock")}" alt="">${rp.pill}${rp.t === "stars3" ? ` ${rp.have}/${rp.need}` : ""}</span>`
      : `<span class="crf${save.coins < it.price ? " poor" : ""}"><img src="${COIN_IMG()}" alt="">${it.price}</span>`;
    return `<button class="crti${on ? " on" : ""}${own ? "" : " locked"}${rp ? " rw" : ""}" data-id="${it.id}" aria-label="${it.en}${lp ? " · " + lookLine(it.id) : ""}${own ? "" : rp ? " · " + rp.en : " · " + it.price}"><span class="crp">${art}${perkBadge}</span>${foot}</button>`;
  }).join("");
  const sel = lookItem(cur);
  const vs = sel && sel.layer ? variantsFor(sel, IMG["chef/l-" + sel.layer]) : [], cc = save.look.col?.[lookTab] | 0, base = sel && sel.layer && IMG["chef/l-" + sel.layer] ? analyze(IMG["chef/l-" + sel.layer]).avg.map(Math.round) : [200, 170, 130];
  const lp = sel && LOOK_PERKS[sel.id];
  $("#cr-name").innerHTML = (sel ? `<span class="cn-t"><b>${sel.th}</b><small>${lp ? "ของแต่ง + โบนัสเล็ก" : "แต่งอย่างเดียว · 0% โบนัส"}</small>${lp ? `<em class="cn-pk">${lookLine(sel.id)}</em>` : ""}</span>` : "") + (vs.length ? `<span class="cn-c" aria-label="สี · Colour">${[`rgb(${base})`, ...vs.map((v) => v.sw)].map((c, i) => `<button class="cc${cc === i ? " on" : ""}" data-v="${i}" aria-label="สี ${i + 1}"><i style="background:${c}"></i></button>`).join("")}</span>` : "");
  $("#cr-name").querySelectorAll(".cc").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); tapRipple(e); audio.tap(); buzz(5); setLook({ col: { ...save.look.col, [lookTab]: +b.dataset.v } }); }));
  $("#btn-cr-fav").classList.toggle("on", !!save.look.fav);
  { // polish-1202: the grid only fades when it really scrolls (the fade leaves once you reach the bottom); a grid that fits has no fade
    const gr = $("#cr-grid"), fit = () => { const more = gr.scrollHeight > gr.clientHeight + 4 && gr.scrollTop + gr.clientHeight < gr.scrollHeight - 6; gr.classList.toggle("more", more); };
    requestAnimationFrame(fit); if (!gr.dataset.w) { gr.dataset.w = 1; gr.addEventListener("scroll", fit, { passive: true }); } }
  $("#cr-names").innerHTML = [["chef", "ชื่อเชฟ"], ["shop", "ชื่อร้าน"]].map(([k, l]) => `<button class="nmb" data-k="${k}"><small>${l}</small><b>${esc(save.names[k])}</b>${PEN}</button>`).join("");
  el.querySelectorAll(".nmb b").forEach((b) => { let fs = G.wide ? 19 : 16; const set = () => b.style.setProperty("font-size", fs + "px", "important"); set(); while (fs > 12 && b.scrollWidth > b.clientWidth) { fs--; set(); } });
  el.querySelectorAll(".nmb").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); tapRipple(e); audio.tap(); openNameCard(false); }));
  el.querySelectorAll(".sw").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); tapRipple(e); audio.tap(); buzz(6); setLook({ skin: +b.dataset.i }); }));
  el.querySelectorAll(".crt").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); tapRipple(e); audio.tap(); lookTab = b.dataset.k; renderCreator(); $("#cr-grid").scrollTop = 0; }));
  el.querySelectorAll(".crti").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); tapRipple(e); lookTap(b.dataset.id, b); }));
  heroUI.sync(); // r24: the «ตัวละคร» button, and what a duck gets instead of the wardrobe (js/welcome.js)
}
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// ── v6 names: gentle first-play card + edit from the dress-the-chef screen ──
let nameFirst = false;
function fitShopName() { // the shop name hangs under the logo on its own wooden sign: shrink it until it fits one line
  const b = $("#t-th"), p = $(".logo-panel"); if (!b || !p || !p.clientWidth) return;
  const cs = getComputedStyle(p), avail = p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  let fs = Math.round(Math.min(26, p.clientWidth * 0.1)); const min = 13; b.style.fontSize = fs + "px"; b.classList.remove("ell");
  while (fs > min && b.scrollWidth > avail + 0.5) b.style.fontSize = --fs + "px";
  if (b.scrollWidth > avail + 0.5) b.classList.add("ell");
}
function applyNames() {
  const n = save.names;
  const t = $("#t-shopname"); if (t) t.textContent = n.shop;
  fitShopName(); requestAnimationFrame(fitShopName);
  document.querySelectorAll(".cn").forEach((e) => { e.textContent = n.chef; });
  if (G.scene === "creator") renderCreator();
  syncSettingsNames(); if (!$("#rankings").classList.contains("hide")) renderRankings();
}
function openNameCard(first) {
  nameFirst = !!first;
  $("#nm-chef").value = save.names.chef; $("#nm-shop").value = save.names.shop; $("#nm-err").textContent = "";
  $("#nm-rib").firstChild.textContent = first ? "ตั้งชื่อกันไหม?" : "เปลี่ยนชื่อ";
  show("#namecard"); animIn($("#namecard .nm-card"));
  if (first) { save.names.asked = true; persist(); }
}
function closeNameCard() { show("#namecard", false); }
function nameCardOk() {
  const a = checkName("chef", $("#nm-chef").value), b = checkName("shop", $("#nm-shop").value);
  if (!a.ok || !b.ok) { $("#nm-err").textContent = !a.ok ? "ชื่อเชฟ: " + a.err : "ชื่อร้าน: " + b.err; audio.error(); animIn($("#namecard .nm-card"), "shake"); return; }
  save.names.chef = a.name; save.names.shop = b.name; save.names.asked = true; persist(); closeNameCard(); applyNames(); audio.fanfare(false); toast("จำชื่อแล้วนะ", "Saved");
}
function nameCardDefault() { save.names = { chef: NAME_DEF.chef, shop: NAME_DEF.shop, asked: true }; persist(); closeNameCard(); applyNames(); }
const tileCol = {};
function tileColored(it, v) { const img = IMG[tileKey(it)], lay = it.layer && IMG["chef/l-" + it.layer]; if (!img || !lay) return null; const k = tileKey(it) + "~" + v; if (tileCol[k] === undefined) { const c = recolored(it, v, img, k); tileCol[k] = c && c !== img ? c.toDataURL() : null; } return tileCol[k]; }
// reward outfits: announce each one once when its condition is first met (also catches players who already qualify)
function checkRewards() {
  const seen = save.rewardSeen || (save.rewardSeen = {}), fresh = LOOKS.filter((i) => REWARDS[i.id] && !seen[i.id] && rewardProg(i.id).met);
  if (!fresh.length) return; fresh.forEach((i) => { seen[i.id] = 1; }); persist();
  toast("ปลดล็อกชุดรางวัลใหม่! " + fresh.map((i) => i.th).slice(0, 2).join(" · "), "New reward outfit · see Dress the chef");
}
function setLook(o, quiet) {
  const prevHat = save.look.hat;
  Object.assign(save.look, o); persist();
  if (G.scene === "creator") {
    renderCreator();
    const ch = G.chef; if (ch && !quiet) { ch.hop = reduced() ? 0 : 0.4; play(ch.actor, Math.random() < 0.5 ? "cheer" : "wave"); talk(ch.actor, 0.9); ch.sqv -= 2; if (o.hat && o.hat !== prevHat && !reduced()) burst("sparkle", ch.x, ch.y - duckH(ch) * 0.9, 6, 90, { max: 0.9 }); }
  }
}
function lookTap(id, btn) {
  const it = lookItem(id); if (!it) return;
  const slot = LOOK_SLOT[it.kind];
  if (ownsLook(id)) { audio.tap(); buzz(6); if (save.look[slot] !== id) setLook({ [slot]: id, col: { ...save.look.col, [slot]: 0 } }); return; }
  const rp = rewardProg(id);
  if (rp) { toast("ปลดล็อกได้เมื่อ " + rp.th + (rp.t === "stars3" ? ` (ตอนนี้ ${rp.have}/${rp.need})` : rp.t === "all" ? ` (ตอนนี้ ${rp.have}/${rp.need})` : ""), "Reward · " + rp.en, "warn"); audio.error(); if (btn) animIn(btn, "shake"); return; }
  track("purchase_tap", { id, price: it.price, kind: "look" });
  if (save.coins < it.price) { askShort({ th: it.th, en: it.en, price: it.price, img: IMG[tileKey(it)] ? imgURL(tileKey(it)) : "" }); if (btn) animIn(btn, "shake"); return; }
  askBuy({ th: it.th, en: it.en, price: it.price, img: IMG[tileKey(it)] ? imgURL(tileKey(it)) : "" }, () => lookBuy(id, it, slot)); // polish-1203: confirm first
}
function lookBuy(id, it, slot) {
  if (save.coins < it.price || ownsLook(id)) return;
  save.coins -= it.price; save.owned[id] = true;
  track("coins_spent", { item: id, n: it.price, act: "look" });
  setCoins(true); audio.fanfare(true); buzz(12);
  setLook({ [slot]: id, col: { ...save.look.col, [slot]: 0 } });
  toast("ได้ของใหม่แล้ว!", "Bought!");
}
SCENES.creator = {
  enter() {
    G.cust = null; G.mini = null; G.crL = crLayout(); lookTab = "hair";
    const C = G.crL.chef;
    G.chef = makeDuck(HUMAN, C.x, C.feet, C.h / DUCK_H);
    track("unlock_view", { what: "creator" });
    renderCreator(); checkRewards();
    // stage + tiles load on demand; the stage canvas is rebuilt once they arrive (tiles that fail are simply left out)
    loadLazy(["creator/chef-stage", ...LOOK_TABS.map((t) => "chef/t-ico-" + t.k), ...LOOKS.filter((i) => i.tile).map((i) => tileKey(i)), ...LOOKS.filter((i) => i.layer).map((i) => "chef/l-" + i.layer)])
      .then(() => { delete G.bgs.creator; if (G.scene === "creator") renderCreator(); });
  },
  update(dt) { updateDuck(G.chef, dt); },
  draw(c) { const C = G.crL.chef; drawDuckS(c, G.chef, !C.painted); },
  down(p) {
    const ch = G.chef; if (!ch) return;
    if (Math.abs(p.x - ch.x) < 60 && p.y < ch.y && p.y > ch.y - duckH(ch)) { ch.hop = reduced() ? 0 : 0.45; audio.plink(1.1); burst("heart", ch.x, ch.y - duckH(ch) * 0.8, 3, 90, { max: 1.1, g: -40 }); }
  },
};
function creatorBack() { goto(G.creatorBack || "title"); }

// ── v5c: Duck customer book «สมุดลูกค้าเป็ด» (scene "album") — regulars by play count, specials by clearing levels.
// Nothing here is sold, nothing is random.
function alScrollCue() { // round 5: desktop — fade + chevron at the bottom of the customers book while more rows are below
  const l = $("#al-list"), pn = $(".al-panel"); if (!l || !pn) return;
  pn.classList.toggle("more", G.wide && l.scrollHeight - l.scrollTop - l.clientHeight > 12);
}
if (!window.__alCue) { window.__alCue = 1; const l0 = $("#al-list"); if (l0) l0.addEventListener("scroll", alScrollCue, { passive: true }); window.addEventListener("resize", () => setTimeout(alScrollCue, 60)); }
const friends = createFriends({ G, $, show, animIn, save: () => save, persist, track, audio, setCoins, reduced, UI, custDef, makeDuck, updateDuck, drawDuckBox, greet, play, talk, lookAt, loadLazy, loadPoses, loadGuests, refresh: () => { if (G.scene === "album") renderAlbum(); } });
// the recipe book over any page, and the orders that say only a feeling
const pizzaPics = createPizzaPics({ newPizza, renderPizza, scatter: memTargets, makeCanvas, ensureTops, hasTops });
const half = createHalf({ G, $, audio, buzz, toast, reduced, drawHand,
  ring: (c, t, col) => { c.save(); c.strokeStyle = col; c.lineWidth = 3.5; c.setLineDash([5, 4]); c.globalAlpha = reduced() ? 1 : 0.75 + 0.25 * Math.sin(G.t * 6); circ(c, G.L.px + t.x * G.L.R, G.L.py + t.y * G.L.R, G.pizza.topR * G.L.R * 1.25); c.stroke(); c.restore(); } });
const recipes = createRecipes({ G, $, show, animIn, audio, buzz, track, save: () => save, stars: totalStars, pics: pizzaPics, reqIcon, faceURL, imgURL, UI, home: navHome,
  order: () => { const o = G.scene === "order" && G.order; return o ? { recipe: guess.active() || o.craving ? null : o.recipe, need: o.need, reqs: o.reqs, level: G.day.n, halves: o.craving ? null : o.halves } : null; } });
const guess = createGuess({ G, $, audio, track, save: () => save, persist, setCoins, pics: pizzaPics, UI, layout: layoutCustomer,
  happy: (first) => { const d = G.cust; quackDuck(d, true); d.mood = "happy"; play(d.actor, "cheer"); buzz([20, 40, 20]); if (!reduced()) { d.hop = 0.45; burst("heart", d.x, d.y - duckH(d) * 0.8, first ? 6 : 3, 110, { max: 1.4, size: 1.2, g: -50, drag: 1.5 }); } if (G.chef && first) play(G.chef.actor, "cheer"); },
  sad: () => { const d = G.cust; quackDuck(d, false); d.actor.act = null; play(d.actor, "shake"); buzz(15); },
  solved: () => { G.cust.mood = "neutral"; fillBubble(G.cust.def, G.order); layoutCustomer(); animIn($("#bubble")); show("#btn-take"); animIn($("#btn-take"), "pop"); } });
function renderAlbum() {
  const reg = Object.entries(CUSTOMERS).map(([id, c]) => {
    const n = save.met[id] || 0, src = imgURL(c.sprite + "-happy");
    return `<${n ? "button type=\"button\"" : "div"} class="al-card${n ? "" : " off"}" data-id="${id}"><span class="al-art"><img loading="lazy" src="${src}" alt=""></span>
      <b>${n ? c.th : "ยังไม่เคยเจอ"}</b><small>${n ? (`<span class="al-role">${c.roleTh}</span><span class="al-hab">` + ({na:"ชอบเล่าเรื่องนาข้าว",sali:"จำกลิ่นขนมอบได้เสมอ",klah:"ปกป้องทุกคำอร่อย",mali:"ชอบแบ่งพิซซ่าให้เพื่อน",foo:"ชิมสูตรลับหลังเสกคาถา",hoi:"หิวทุกครั้งที่เรือเข้า"})[id] + "</span>") : "เงาลับริมบึง"}</small>
      <span class="al-n">${n ? `เจอแล้ว ${n} ครั้ง<small>Seen ${n} time${n > 1 ? "s" : ""}</small>` : `เล่นต่อเพื่อพบ<small>Keep playing</small>`}</span>${n ? friends.cardBits(id) : ""}</${n ? "button" : "div"}>`;
  }).join("");
  const sp = SPECIALS.filter((d) => IMG["album/" + d.id]).map((d, i) => {
    const open = save.days[d.level] >= 1, hide = !open && d.mystery;
    const fr = open && d.guest; // the twelve guests who come to the counter make friends; the six album-only specials do not visit
    return `<${fr ? "button type=\"button\"" : "div"} class="al-card sp${open ? "" : " off"}" data-id="${d.id}"><span class="al-art"><img loading="lazy" src="${open ? imgURL("album/" + d.id) : d.guest ? imgURL("g-"+d.id+"-neutral") : imgURL(Object.values(CUSTOMERS)[i % 6].sprite+"-happy")}" alt=""></span>
      <b>${hide ? "ยังไม่รู้" : d.th}</b><small>${open ? (d.desc || d.bio || "เพื่อนต่างถิ่น แวะมาชิมสูตรโปรด") : "เพื่อนลับที่รอพบเชฟ"}</small>
      <span class="al-n">${open ? `ปลดล็อกแล้ว<small>Unlocked</small>` : `<img class="al-lk" src="${UI("ui-lock")}" alt="">ผ่านด่าน ${d.level}<small>Clear level ${d.level}</small>`}</span>${fr ? friends.cardBits(d.id) : ""}</${fr ? "button" : "div"}>`;
  }).join("");
  $("#al-list").innerHTML = `<div class="al-sec"><b>ประจำร้าน</b><small>${Object.keys(CUSTOMERS).filter((id) => save.met[id]).length}/${Object.keys(CUSTOMERS).length}</small></div><div class="al-grid">${reg}</div>
    <div class="al-sec"><b>ลูกค้าพิเศษ</b><small>${SPECIALS.filter((d) => save.days[d.level] >= 1).length}/${SPECIALS.length} · ผ่านด่านเพื่อพบ</small></div><div class="al-grid">${sp}</div>
    <div class="al-foot">ลูกค้าพิเศษมาเองเมื่อผ่านด่าน · ไม่มีขาย ไม่มีสุ่ม<small>Specials come by clearing levels · never sold, never random</small></div>`;
}
SCENES.album = {
  enter() {
    G.cust = null; G.mini = null; G.chef = null; friends.close();
    $("#al-list").innerHTML = ""; renderAlbum();
    loadLazy(SPECIALS.map((d) => "album/" + d.id)).then(() => { if (G.scene === "album") renderAlbum(); });
    $("#al-list").scrollTop = 0; requestAnimationFrame(alScrollCue); setTimeout(alScrollCue, 400);
  },
  update(dt) { friends.update(dt); },
  draw(c) { veil(c, 0.5); },
};

// ── tip jar "เลี้ยงพิซซ่าเชฟเป็ด" (UI only: gives nothing, charges nothing; Settings + shop page only) ──
function tipJarHTML() {
  return `<div class="tipjar"><div class="tj-h"><b>เลี้ยงพิซซ่าเชฟเป็ด</b><small>ขอบคุณที่ช่วยเลี้ยงพิซซ่าเชฟเป็ด · ไม่มีของหรือเหรียญเพิ่ม เล่นครบเหมือนเดิม</small></div><div class="tj-row">${TIPS.map((t, i) => `<button class="tj" data-tip="${t.id}"><span class="tj-pz pz${i}"></span><b>${t.th}</b><em>${getStorePrice(t.id)}</em><small class="tj-soon">เร็ว ๆ นี้<br>ยังไม่เปิดขาย</small></button>`).join("")}</div></div>`;
}
function wireTips(root) { root.querySelectorAll(".tj").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); tapRipple(e); audio.tap(); tipTap(b.dataset.tip); })); }
async function tipTap(id) {
  // TODO(parental gate): await parentalGate() before any real purchase; demo shows a note + thank-you preview only.
  const t = TIPS.find((x) => x.id === id); track("tip_tap", { id });
  $("#thanks-tier").textContent = `${t.th} · ${getStorePrice(id)}`;
  show("#thanks"); animIn($("#thanks .th-card"));
  audio.quack(1.2, true); setTimeout(() => audio.fanfare(true), 250);
}
// ── unlock card (P0-1): from a locked book, settings or the shop button. The royal order opens book 2 instead (js/pond-page.js) ──
function openUnlock(from) {
  $("#ul-buy").innerHTML = `เปิดตำราเล่ม 3–5 · ${getStorePrice("full_unlock")}<small>เร็ว ๆ นี้ · ยังไม่เปิดขาย</small>`;
  show("#unlock"); animIn($("#unlock .ul-card")); audio.fanfare(true); track("unlock_view", { from });
}
function demoNote(th, en) { $("#demo-th").textContent = th; $("#demo-en").textContent = en; show("#demo"); animIn($("#demo .dm-card")); audio.plink(); }
// King duck praises after the page-4 fill (drawn seal art; no King sprite yet)
function kingPraise(then) {
  show("#king"); animIn($("#king .kg-card")); audio.quack(0.7, true); setTimeout(() => audio.fanfare(true), 300);
  G.kingThen = then;
}
// ── the bookshelf and the card that opens book 2 (js/pond-page.js) ──
const pondPage = createPondPage({ G, $, show, animIn, audio, toast, save: () => save, persist, UI, imgURL, buy: openUnlock,
  /** to a book's page with the level at hand; with n also that level's card */
  go: (book, n) => { const P = pagesOf(book), cur = LV(curLevel()).page, page = cur >= P.from && cur <= P.to ? cur : P.from, d = page - G.cbPage, then = n ? () => openIntro(n) : null;
    if (G.scene !== "cookbook") { G.cbThen = then; goto("cookbook"); return; } if (d) { G.cbPage = page - Math.sign(d); cbTurn(Math.sign(d)); } if (then) setTimeout(then, reduced() ? 100 : 520); } });
const openShelf = () => pondPage.shelf();
/** the royal order is done: the King's praise, then book 2 */
const royalEnd = () => { G.pendingUnlock = false; kingPraise(() => pondPage.open()); };
// ── duck friends book (who you've met) ──
function openDucks() {
  const met = questCtx().ducks;
  const LOCK_ART = ["lock-envelope", "lock-frame", "lock-parchment"];
  $("#ducks-list").innerHTML = Object.entries(CUSTOMERS).map(([id, c], i) => met.has(id) ? `<div class="dk"><img src="${faceURL(id)}" alt=""><b>${c.th}</b><small><span class="nw">${c.roleTh} ·</span> <span class="nw">${c.en}</span></small></div>`
    : `<div class="dk off"><img src="${UI(LOCK_ART[i % 3])}" alt=""><b>ยังไม่เจอ</b><small>ด่าน ${LEVELS.find((L) => L.cust.includes(id))?.index || "?"}</small></div>`).join("");
  show("#ducks"); animIn($("#ducks .dk-card"));
}
// ── daily decree board "ราชโองการประจำวัน" ──
function questIcon(q) {
  if (q.type === "memory") return STAT_ICON.eye;
  if (q.type === "use_topping") return `<img src="${G.toppingIcons[q.params.t]}" alt="">`;
  if (q.type === "serve_duck") return `<img src="${faceURL(q.params.d)}" alt="">`;
  if (q.type.startsWith("req_") || q.type === "serve_slices") return reqIcon(q.type === "serve_slices" ? { type: "slices", n: q.params.n } : q.type === "req_nox" ? { type: "nox", top: "onion" } : q.type === "req_nospicy" ? { type: "nospicy", top: "chili" } : { type: q.type.slice(4) });
  return `<img src="${UI("ui-star")}" alt="">`;
}
function openQuests() { renderQuests(); show("#quests"); animIn($("#quests .q-card")); }
function renderQuests() {
  const Q = quests();
  $("#q-day").textContent = `วันที่ ${Q.day} จาก 30`;
  $("#q-list").innerHTML = Q.list.map((q) => {
    const pr = progressOf(Q, q), done = pr >= q.target, cl = Q.claimed[q.id], [th, en] = questText(q);
    const rw = `<span class="q-rw"><img src="${UI("ui-coin")}" alt="">${q.reward.coins}${q.reward.stars ? ` <img src="${UI("ui-star")}" alt="">+${q.reward.stars}` : ""}</span>`;
    let btn;
    if (cl) btn = `<button class="qb got" disabled>รับแล้ว<small>Claimed</small></button>`;
    else if (done) btn = `<button class="qb claim" data-q="${q.id}">รับรางวัล<small>Claim</small></button>`;
    else if (q.type === "memory") btn = `<button class="qb play" data-play="${q.id}">เล่นภารกิจนี้<small>Play</small></button>`;
    else btn = `<span class="qb prog">${pr}/${q.target}</span>`;
    return `<div class="q-item${done ? " done" : ""}${cl ? " claimed" : ""}"><span class="q-ico">${questIcon(q)}</span><span class="q-txt"><b>${th}</b><small>${en}</small><span class="q-bar"><i style="width:${Math.round((pr / q.target) * 100)}%"></i></span></span><span class="q-side">${rw}${btn}</span></div>`;
  }).join("");
  const all = allDone(Q);
  $("#q-chest").innerHTML = `<img src="${UI("seal-gold")}" alt=""><span class="qc-t"><b>หีบของพระราชา</b><small>ทำครบ 3 ข้อ · <img src="${UI("ui-coin")}" alt="">${REWARD.chest.coins} <img src="${UI("ui-star")}" alt="">+${REWARD.chest.stars}</small></span>` +
    (Q.chest ? `<button class="qb got" disabled>รับแล้ว</button>` : all ? `<button class="qb claim" id="q-chest-btn">เปิดหีบ</button>` : `<span class="qb prog">${Q.list.filter((q) => Q.claimed[q.id]).length}/3</span>`);
  $("#q-list").querySelectorAll(".qb.claim").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); tapRipple(e); claimQuest(b.dataset.q); }));
  $("#q-list").querySelectorAll(".qb.play").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); tapRipple(e); playMemoryQuest(b.dataset.play); }));
  const cb = $("#q-chest-btn"); if (cb) cb.addEventListener("click", (e) => { e.stopPropagation(); tapRipple(e); claimChest(); });
}
function claimQuest(id) {
  const Q = quests(), q = Q.list.find((x) => x.id === id); if (!q || Q.claimed[id] || progressOf(Q, q) < q.target) return;
  Q.claimed[id] = true; save.coins += q.reward.coins; track("coins_earned", { n: q.reward.coins, src: "decree" }); save.bonusStars = (save.bonusStars || 0) + (q.reward.stars || 0);
  persist(); setCoins(true); audio.fanfare(true); buzz([10, 30, 10]); toast("รับรางวัลแล้ว!", `+${q.reward.coins} coins${q.reward.stars ? " · +1 bonus star" : ""}`);
  const cbc = $("#cb-coins"); if (cbc) cbc.textContent = save.coins;
  renderQuests();
}
function claimChest() {
  const Q = quests(); if (Q.chest || !allDone(Q)) return;
  Q.chest = true; save.coins += REWARD.chest.coins; track("coins_earned", { n: REWARD.chest.coins, src: "chest" }); save.bonusStars = (save.bonusStars || 0) + REWARD.chest.stars;
  persist(); setCoins(true); audio.fanfare(true); toast("เปิดหีบของพระราชาแล้ว!", `+${REWARD.chest.coins} coins · +1 bonus star`);
  const cbc = $("#cb-coins"); if (cbc) cbc.textContent = save.coins;
  renderQuests();
}
function playMemoryQuest(id) {
  const Q = quests(), q = Q.list.find((x) => x.id === id); if (!q) return;
  G.memArm = { qid: id, previewS: q.params.previewS || null, recipe: q.params.recipe || null };
  show("#quests", false);
  const n = curLevel();
  if (G.scene !== "cookbook") { G.cbThen = () => openIntro(n); goto("cookbook"); } else openIntro(n);
}
// stage-space helpers for FX anchored to DOM elements
function domXY(el) { const r = el.getBoundingClientRect(); return { x: (r.x + r.width / 2 - G.ox) / G.s, y: (r.y + r.height / 2 - G.oy) / G.s }; }
function plaqueXY() { const el = $("#coins"); if (el && el.offsetParent) return domXY(el); return { x: 330, y: G.st + 26 }; }
// ink tap ripple (hand-drawn brush ring) at the finger; DOM so it shows over buttons and modals; ≤ 3 at once
let ripples = 0;
function tapRipple(e) {
  if (reduced() || ripples >= 3 || !e || e.clientX == null) return;
  const r = document.createElement("img"); r.src = imgURL("fx/tap-ripple"); r.className = "ripple"; r.alt = "";
  r.style.left = e.clientX + "px"; r.style.top = e.clientY + "px"; document.body.appendChild(r); ripples++;
  setTimeout(() => { r.remove(); ripples--; }, 420);
}
// the placed pieces (js/decorate.js) in whichever painted room is on screen; kept inside the window, also where a wide or short one crops the painting
function drawDecor(c, r, room) {
  const e = extents(), m = depthOn() ? 14 : 2; // the backdrop layer is drawn a little larger and shifts with the pointer
  drawPieces(c, save, room, r, { t: reduced() ? 0 : G.t, still: reduced(), view: { x0: e.x0 + m, x1: e.x1 - m, y0: e.y0, y1: e.y1 - m } });
}

// shared shop drawing: living light over the painted shop (oven fire, lamps, fairy bulbs) + decor + customer
function shopDynamic(c, noCust = false) {
  const L = G.L, pt = portTitle(), room = pt || roomScene(G.scene), B = pt ? L.bgPort : room ? L.bgRoom : shopR();
  const O = pt ? { x:B.toX(769), y:B.toY(684), r:66 * B.k } : room ? { x:B.x+B.w*.815, y:B.y+B.h*.515, r:B.w*.045 } : titleFrame() ? L.ovenT : { x: B.toX(BG.shop.oven.x), y: B.toY(BG.shop.oven.y), r: BG.shop.oven.r * B.k };
  if (room) {
    c.save(); c.globalCompositeOperation = "lighter";
    drawGlow(c, O.x, O.y, O.r * 1.5, reduced() ? .22 : .22 + Math.sin(G.t * 2.1) * .035, "236,150,90"); c.restore();
    drawFestival(c, B.y + (pt ? 108 : 126) * (pt ? B.k : B.w / 1672)); drawDecor(c, pt ? B : { x: B.x, y: B.y, k: B.w / 1672 }, pt ? "port" : "wide");
    if (G.cust && G.scene !== "title" && !noCust) drawDuckS(c, G.cust);
    return;
  }
  c.save(); c.globalCompositeOperation = "lighter";
  const rm = reduced(), t = rm ? 0.5 : G.t; // r2b: soft slow flicker (no strobe); reduced motion → steady light, still fire
  drawGlow(c, O.x, O.y, O.r * 1.5, rm ? 0.31 : 0.31 + Math.sin(t * 2.3) * 0.035 + Math.sin(t * 3.9 + 1.1) * 0.025 + Math.sin(t * 6.1 + 2.4) * 0.012, "236,150,90");
  BG.shop.lamps.forEach(([x, y], i) => drawGlow(c, B.toX(x), B.toY(y), 70 * B.k * 1.6, 0.2 + Math.sin(t * 1.3 + i) * 0.04));
  BG.shop.bulbs.forEach(([x, y], i) => drawGlow(c, B.toX(x), B.toY(y), 15, 0.35 + Math.sin(t * 2 + i * 1.7) * 0.22));
  c.restore();
  drawFire(c, O.x, O.y + O.r * 0.35, O.r * 0.35, O.r * 0.55, t, 0.55);
  drawFestival(c); drawDecor(c, B, "shop");
  if (G.cust && G.scene !== "title" && !noCust) drawDuckS(c, G.cust);
}

// ── v5b: first-play tutorial (each step once; finger hint + Thai line + small English; skippable; replayable) ──
const TUT = {
  half: ["แตะครึ่งที่จะทำก่อน แล้วแตะชามหรือลากหน้าของครึ่งนั้นมาวาง", "Tap a half first, then add that half's toppings"],
  dough:    ["ลากจากกลางแป้งออกไป จนแป้งถึงเส้นวงกลม", "Drag outward until the dough reaches the circle"],
  sauce:    ["วนเป็นวงกลมไปเรื่อย ๆ ทาซอสให้ทั่วแป้ง", "Swirl round and round"],
  cheese:   ["กดค้างไว้ ชีสจะโรยลงมา แล้วลากไปให้ทั่ว", "Press and HOLD, then drag: cheese falls while you hold"],
  toppings: ["ลากของจากชามมาวางบนพิซซ่า ให้ครบตามการ์ด", "Drag from a bowl onto the pizza, as on the card"],
  oven:     ["ลากไม้พายขึ้นไป ดันพิซซ่าเข้าเตา", "Drag the peel up into the oven"],
  oven2:    ["รอเข็มเข้าช่องสีเขียว แล้วกด “เอาออก!”", "When the needle is in the green, tap Take out!"],
  slice:    ["ปาดเป็นเส้นตรงผ่านกลางพิซซ่า", "Swipe straight through the middle"],
};
// loop r3: one-time chalk tip before the oven step of the first extra-crispy order ever (flag in the save; no art)
TUT.crisptip = ["อบกรอบพิเศษ = เอาออกตอนเข็มอยู่ช่วงเขียวเข้มท้ายช่อง", "Extra crispy = take it out while the needle is in the dark green at the end of the zone"];
function tutShow(key) {
  const tip = key === "oven" && !save.crispTip && hasReq("crisp");
  if (tip) { save.crispTip = true; persist(); key = "crisptip"; }
  else if ((save.tut.off && key !== "half") || save.tut.seen[key]) return; // half and half is new to everybody, so its card also comes to players who skipped the lessons long ago
  else { save.tut.seen[key] = true; persist(); }
  G.tut = { key, touched: false, t: 0 };
  $("#tut-th").textContent = TUT[key][0]; $("#tut-en").textContent = TUT[key][1];
  const el = $("#tut");
  $(".tut-rib").innerHTML = tip ? "เคล็ดลับ<small>Tip</small>" : "บทสอน<small>How to play</small>";
  show("#btn-tut-skip", !tip);
  show("#tut"); document.body.classList.add("tut-on"); // the tutorial card says it once — the HUD instruction line waits
  placeTut(); requestAnimationFrame(() => requestAnimationFrame(() => { if (G.tut) placeTut(); })); // again once the Thai line breaks are in
  animIn(el);
}
function placeTut() { // sit in free table space: below the pizza (above the progress bar) — except toppings (bowls there) and oven
  const key = G.tut.key, el = $("#tut"), ins = $("#instr"), L = G.L, h = el.offsetHeight, below = L.py + L.R * 1.12, barTop = G.H - G.sb - 64;
  if (["toppings", "half", "oven", "oven2", "crisptip"].includes(key) || barTop - below < h) el.style.top = Math.round(ins.offsetTop + ins.offsetHeight + 30) + "px";
  else el.style.top = Math.round(Math.max(below, barTop - h - 6)) + "px";
  if (document.body.classList.contains("wsteps")) { const o = $("#order"); el.style.setProperty("--tutt", Math.round(Math.max(G.st + 96, (o.offsetHeight || 0) + G.st + 22)) + "px"); } // r20: wide: right under the order card, however many rows it has
}
function tutHide() { if (G.tut?.key === "half") half.enter(); G.tut = null; show("#tut", false); document.body.classList.remove("tut-on"); }
function drawHand(c, x, y, a = 1, press = 0) {
  c.save(); c.globalAlpha = a; c.translate(x, y); c.rotate(-0.35);
  if (press > 0) { c.strokeStyle = `rgba(42,140,122,${0.85 * (1 - press * 0.6)})`; c.lineWidth = 4; circ(c, 0, 0, 10 + press * 16); c.stroke(); }
  c.fillStyle = "#FFF3DC"; c.strokeStyle = PAL.outline; c.lineWidth = 3;
  rr(c, -8, 0, 16, 44, 8); c.fill(); c.stroke();                 // index finger (tip at 0,0)
  rr(c, -20, 30, 42, 40, 15); c.fill(); c.stroke();               // palm
  c.fillStyle = "#FFF3DC"; ell(c, -20, 44, 7, 12, -0.5); c.fill(); c.stroke(); // thumb
  rr(c, -8, 0, 16, 44, 8); c.fill();                              // finger over the palm seam
  c.beginPath(); c.moveTo(-8, 40); c.lineTo(-8, 8); c.arc(0, 8, 8, Math.PI, 0); c.lineTo(8, 40); c.stroke();
  c.fillStyle = "rgba(247,176,177,.8)"; ell(c, 0, 6, 4.5, 3); c.fill(); // nail blush
  c.restore();
}
function drawTut(c) {
  const T = G.tut; if (!T || T.touched || G.ptr) return;
  const L = G.L, t = T.t;
  const loop = (p) => (t % p) / p;
  const lerpP = (a, b, k) => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) });
  let p = null, press = 0, a = 1, label = null;
  if (T.key === "dough") { const k = loop(1.5), an = Math.floor(t / 1.5) * 1.9 + 0.6, r = L.R * (0.2 + 0.75 * easeInOutCubic(Math.min(1, k * 1.25)));
    p = { x: L.px + Math.cos(an) * r, y: L.py + Math.sin(an) * r }; press = k < 0.15 ? k / 0.15 : 0; a = Math.sin(Math.min(1, k * 1.1) * Math.PI) * 0.6 + 0.4; }
  else if (T.key === "sauce") { const an = t * 3.2; p = { x: L.px + Math.cos(an) * L.R * 0.45, y: L.py + Math.sin(an) * L.R * 0.45 }; }
  else if (T.key === "cheese") {
    const k = loop(2.8), s0 = { x: L.px - L.R * 0.45, y: L.py - L.R * 0.25 };
    if (k < 0.3) { p = s0; press = k / 0.3; label = "กดค้างไว้…"; }
    else if (k < 0.92) { const q = (k - 0.3) / 0.62; p = { x: s0.x + L.R * 0.9 * (0.5 - 0.5 * Math.cos(q * Math.PI * 3)), y: s0.y + L.R * 0.55 * q }; press = 1; label = "แล้วลาก!";
      if (Math.random() < 0.5) emit("crumb", p.x + (Math.random() - 0.5) * 18, p.y + 4, { vy: 30, max: 0.35, col: "#F6DC93", size: 0.8, rot: Math.random() * 3 }); }
    else { p = { x: s0.x + L.R * 0.9, y: s0.y + L.R * 0.55 - (k - 0.92) * 300 }; a = 1 - (k - 0.92) / 0.08; }
  } else if (T.key === "half") { const k = loop(1.5), s = Math.floor(t / 1.5) % 2 ? -1 : 1; p = { x: L.px + s * L.R * 0.42, y: L.py + 4 }; press = k < 0.5 ? k / 0.5 : 0; a = k > 0.85 ? (1 - k) / 0.15 : 1; if (press > 0.6) half.choose(s > 0 ? 1 : 0, true); /* the demo lights the half it taps */ }
  else if (T.key === "toppings") {
    const tray = L.trays.find((tr) => tr.type in G.order.need) || L.trays[0]; if (!tray) return;
    const k = loop(1.8); p = lerpP({ x: tray.x, y: tray.y }, { x: L.px, y: L.py }, easeInOutCubic(Math.min(1, k * 1.3))); press = k < 0.12 ? 1 : 0; a = k > 0.85 ? (1 - k) / 0.15 : 1;
    if (k > 0.05 && k < 0.8) drawToppingSprite(c, tray.type, p.x, p.y - 22, G.pizza.topR * L.R * 1.2, 0.4);
  } else if (T.key === "oven") { if (!G.ov || G.ov.phase !== "load") return; const k = loop(1.4); p = { x: L.px + 40, y: G.ov.y - k * 150 }; press = k < 0.15 ? 1 : 0; a = k > 0.8 ? (1 - k) / 0.2 : 1; }
  else if (T.key === "oven2") { const b = $("#btn-pull"); if (b.classList.contains("hide")) return; const r = b.getBoundingClientRect(); const k = loop(1.1);
    p = { x: (r.x + r.width * 0.62 - G.ox) / G.s, y: (r.y + r.height * 0.55 - G.oy) / G.s + (k < 0.3 ? 0 : 8) }; press = k > 0.3 && k < 0.6 ? (k - 0.3) / 0.3 : 0; }
  else if (T.key === "slice") { const k = loop(1.6), an = sliceHintAng(), d = L.R * (-1.15 + 2.3 * easeInOutCubic(k)); p = { x: L.px + Math.cos(an) * d, y: L.py + Math.sin(an) * d }; a = Math.sin(k * Math.PI) * 0.7 + 0.3;
    c.save(); c.globalAlpha = 0.6 * a; c.strokeStyle = "#fff"; c.lineWidth = 4; c.setLineDash([8, 7]); c.beginPath(); c.moveTo(L.px - Math.cos(an) * L.R * 1.15, L.py - Math.sin(an) * L.R * 1.15); c.lineTo(p.x, p.y); c.stroke(); c.restore(); }
  if (!p) return;
  drawHand(c, p.x, p.y, a, press);
  if (label) { c.save(); c.font = '400 17px "KabKab Rounded", system-ui'; c.textAlign = "center"; c.lineWidth = 5; c.strokeStyle = "#FFF3DC"; c.fillStyle = PAL.mint; c.strokeText(label, p.x, p.y - 22); c.fillText(label, p.x, p.y - 22); c.restore(); }
}

// ── v5b: Chef Ping's opening line on the title (speech bubble + gentle quack, Thai first) ──
const CHEF_LINES = [
  ["เตาอุ่นแล้ว มาอบกัน!", "Pizza for pond friends!"],
  ["พร้อมอบให้เพื่อนเป็ดไหม?", "Let's bake together!"],
  ["เพื่อนเป็ดรอชิมอยู่นะ", "The ducks are hungry!"],
];
function chefSay(i) {
  const [th0, en0] = CHEF_LINES[i % CHEF_LINES.length], ch = G.chef; if (!ch) return;
  const nm = save.names.chef, th = th0.replace("เชฟปิ๊ง", nm), en = en0.replace("Chef Ping", /[\u0E00-\u0E7F]/.test(nm) ? "your chef" : nm);
  $("#chef-say b").textContent = nm;
  $("#chef-th").textContent = th; $("#chef-en").textContent = en;
  const el = $("#chef-say");
  show("#chef-say");
  positionChefSpeech(); requestAnimationFrame(() => requestAnimationFrame(() => { if (G.scene === "title") positionChefSpeech(); })); // again once the Thai line breaks are in
  animIn(el);
  quackDuck(ch, true); ch.hop = .45;
}
function positionChefSpeech() {
  const ch = G.chef, el = $("#chef-say"); if (!ch) return;
  // polish-1202: the bubble sits BESIDE the chef's head (left of it), never over the face or hat; tail points right at her
  const lgo = $(".logo"), lgB = lgo && lgo.offsetHeight ? lgo.offsetTop + lgo.offsetHeight + 6 : G.st + 196;
  const im = duckImg(ch), hh = duckH(ch), cw = (im.width / im.height) * hh, headTop = ch.y - hh * 0.98;
  const right = Math.round(ch.x - cw * (heroDuck() ? 0.5 : 0.27)), wB = Math.max(150, Math.min(228, right - 10));
  el.style.width = wB + "px"; el.style.left = Math.max(8, right - wB) + "px"; el.classList.add("side");
  const sb = $("#btn-start"), td = $("#title-duck"), fit = () => { let top = Math.max(lgB, headTop + hh * 0.06); if (sb && sb.offsetHeight) top = Math.min(top, sb.offsetTop - el.offsetHeight - 8); return top; }; // r20: never over the Start sign (very wide windows)
  // r24: never over Uncle Na's hat either: drop the small English line first, then shrink the Thai one
  const th = $("#chef-th"), low = !G.wide && td && td.offsetHeight ? td.offsetTop + td.offsetHeight * 0.04 + 3 : 1e9; el.classList.remove("tight"); th.style.fontSize = "";
  if (fit() + el.offsetHeight > low) { el.classList.add("tight"); for (let fs = 14.5; fs >= 12.5 && fit() + el.offsetHeight > low; fs -= 0.5) th.style.fontSize = fs + "px"; }
  el.style.top = Math.round(fit()) + "px";
}

// star-unlocked corner that is switched on, over the painted room: y = where the room's own string hangs (default: just under the HUD)
function drawFestival(c, y = 0) { const f = activeCorner(); if (f) drawCorner(c, f, extents(), Math.max(y, G.st + 66), reduced() ? 0 : G.t); }

// ── main loop ──────────────────────────────────────────────
let last = performance.now();
// ── r12: Living Watercolor micro-motion (canvas only: gradients + tiny arcs, no blur filters; reduced motion = still) ──
function groundShadow(c, x, y, rx, ry) { // soft elliptical watercolor contact shadow
  c.save(); c.translate(x, y); c.scale(1, ry / rx);
  const gr = c.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, "rgba(70,34,18,.42)"); gr.addColorStop(0.55, "rgba(70,34,18,.24)"); gr.addColorStop(0.85, "rgba(80,40,22,.08)"); gr.addColorStop(1, "rgba(80,40,22,0)");
  c.fillStyle = gr; c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore();
}
function drawAtmos(c, sc) { // diagonal pond-window sunbeams + golden dust motes (+ gentle oven-light pulse on the result backdrop)
  const e = extents(), W = e.x1 - e.x0, H = e.y1 - e.y0, rm = reduced(), t = rm ? 0 : G.t, low = G.fps && G.fps < 40, k = sc === "result" ? 0.8 : 1;
  c.save();
  const beam = (xa, xb, ya, yb, a, ph) => {
    const al = a * k * (1 + Math.sin(t * 0.45 + ph) * 0.18), g = c.createLinearGradient(e.x0 + W * xa, e.y0, e.x0 + W * (xb + 0.3), e.y0 + H * 0.9);
    g.addColorStop(0, "rgba(255,238,188," + al.toFixed(3) + ")"); g.addColorStop(0.55, "rgba(255,226,160," + (al * 0.45).toFixed(3) + ")"); g.addColorStop(1, "rgba(255,226,160,0)");
    c.fillStyle = g; c.beginPath(); c.moveTo(e.x0 + W * xa, e.y0); c.lineTo(e.x0 + W * xb, e.y0); c.lineTo(e.x0 + W * yb, e.y0 + H * 0.92); c.lineTo(e.x0 + W * ya, e.y0 + H * 0.92); c.closePath(); c.fill();
  };
  beam(0.0, 0.17, 0.3, 0.64, 0.15, 0); beam(0.22, 0.29, 0.62, 0.78, 0.09, 2.1);
  const N = low ? 7 : 14;
  for (let i = 0; i < N; i++) {
    const s = 0.6 + (i % 5) * 0.2, u = (i * 0.618034) % 1, v = (i * 0.754878 + 0.13) % 1;
    const px = (((u + t * 0.004 * s + Math.sin(t * 0.3 + i * 1.3) * 0.012) % 1) + 1) % 1, py = (v + t * 0.007 * s) % 1;
    const d = (px - (0.06 + py * 0.5)) / 0.2, w = Math.exp(-d * d), tw = 0.55 + 0.45 * Math.sin(t * 0.9 + i * 1.7), a = (0.14 + 0.5 * w) * tw * k, r = 1.1 + (i % 3) * 0.55;
    const x = e.x0 + W * px, y = e.y0 + H * py;
    c.fillStyle = "rgba(255,226,150," + (a * 0.28).toFixed(3) + ")"; c.beginPath(); c.arc(x, y, r * 2.6, 0, TAU); c.fill();
    c.fillStyle = "rgba(255,236,176," + a.toFixed(3) + ")"; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  if (sc === "result") { // oven firelight bleeding through the blurred shop: very slow alpha breathing
    c.globalCompositeOperation = "lighter";
    drawGlow(c, e.x0 + W * (G.wide ? 0.84 : 0.9), e.y0 + H * (G.wide ? 0.56 : 0.62), Math.min(W, H) * 0.42, rm ? 0.16 : 0.16 + Math.sin(G.t * 1.9) * 0.03 + Math.sin(G.t * 3.3 + 1) * 0.015, "236,150,90");
  }
  c.restore();
}
let steamBlob = null;
function drawWisps(c, x, y, R, A) { // 4-5 translucent cream steam curls rising slowly off a fresh pizza
  if (reduced() || A < 0.03 || R < 20) return;
  const t = G.t, n = G.fps && G.fps < 40 ? 3 : 5;
  c.save(); c.lineCap = c.lineJoin = "round";
  if (!steamBlob) { steamBlob = makeCanvas(96, 96); const g = steamBlob.getContext("2d"), gr = g.createRadialGradient(48, 48, 0, 48, 48, 47); gr.addColorStop(0, "rgba(255,250,240,.85)"); gr.addColorStop(0.4, "rgba(255,248,234,.42)"); gr.addColorStop(1, "rgba(255,246,228,0)"); g.fillStyle = gr; g.fillRect(0, 0, 96, 96); }
  for (let i = 0; i < n; i++) { // r20: each curl is a string of soft puffs that swell, swirl and thin out (no ribbon edges)
    const ph = (t * 0.16 + i / n + (i % 2) * 0.06) % 1, f = Math.pow(Math.sin(ph * Math.PI), 1.2) * A, bx = x + (i - (n - 1) / 2) * R * 0.36, by = y - R * 0.28 - ph * R * 0.6, len = R * 0.85;
    for (let k = 0; k < 13; k++) { const h = k / 12, sw = Math.sin(h * 4.6 + t * 1.1 + i * 1.9) * R * 0.1 * (0.25 + h), r = R * (0.075 + 0.13 * h), al = f * (0.30 - 0.22 * h) * Math.min(1, h * 5 + 0.25);
      if (al > 0.01) { c.globalAlpha = al; c.drawImage(steamBlob, bx + sw - r, by - h * len - r, r * 2, r * 2); } }
  }
  c.restore();
}
function updateAmbient(dt) {
  if (reduced() || !["title", "shop", "order", "serve", "oven", "slice"].includes(G.scene)) return;
  G.ambientT = (G.ambientT || 0) - dt;
  if (G.ambientT > 0) return;
  G.ambientT = 1.3;
  const pt = portTitle(), room = !pt && roomScene(G.scene), B = pt ? G.L.bgPort : room ? G.L.bgRoom : shopR();
  const x = pt ? B.toX(262) : room ? B.x + B.w * .23 : B.toX(220), y = pt ? B.toY(560) : room ? B.y + B.h * .43 : B.toY(470);
  if (["title", "shop", "order"].includes(G.scene)) {
    emit("dust", x + Math.sin(G.t) * 45, y + Math.cos(G.t * .7) * 60, { vx:4, vy:-5, max:4, size:.65, col:"#fff1c5" });
    const O = pt ? {x:B.toX(769),y:B.toY(650)} : room ? {x:B.x+B.w*.815,y:B.y+B.h*.47} : titleFrame() ? G.L.ovenT : {x:B.toX(BG.shop.oven.x),y:B.toY(BG.shop.oven.y)};
    fx("steam", O.x, O.y, {size:.55,alpha:.23});
  }
  if (["slice", "serve"].includes(G.scene) && G.pizza?.bake > .65) fx("steam", G.L.px, G.L.py - 25, { size:.55, alpha:.3 });
}
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (G.paused) { render(); requestAnimationFrame(frame); return; } // settings open: the kitchen waits
  G.t += dt; G.sceneT += dt;
  const S = SCENES[G.scene];
  if (S && S.update) S.update(dt);
  cookKeys.update(dt);
  if (STEP_SCENES.includes(G.scene)) {
    syncUndo();
    G.cookT = (G.cookT || 0) + dt;
    if (G.dq) dqTick(dt);
    if (G.tut) G.tut.t += dt;
    if (G.mini) { { const R = miniCard(), h = G.held || G.ptr; // r29: the guest's eyes follow your hand
      if (h && Number.isFinite(h.x)) { const dx = h.x - R.x - R.s / 2, dy = h.y - R.y - R.s / 2, n = Math.hypot(dx, dy) || 1; lookAt(G.mini.actor, dx / n, dy / n, 0.35); } else if (G.mini.actor.lookT <= 0 && Math.random() < dt * 0.8) lookAt(G.mini.actor, -0.9, 0.7, 1.5); }
       updateDuck(G.mini, dt); G.mini.popT = (G.mini.popT ?? 9) + dt; if (G.mini.moodT > 0 && (G.mini.moodT -= dt) <= 0) G.mini.mood = "neutral"; }
    if (G.day && G.day.def.time) { const lim = Math.round(G.day.def.time * (1 + getPerk("patience")) * (G.aiAdaptation?.patience||1)), n = Math.floor(G.cookT); if (n !== G.timerN) { G.timerN = n; $("#timer-n").textContent = n + "/" + lim; $("#timer").classList.toggle("late", n > lim); } }
  }
  // fps sample (QA + auto quality: below 45 fps the FX counts halve)
  G.fpsN = (G.fpsN || 0) + 1; G.fpsT = (G.fpsT || 0) + (now - (G.fpsLast || now)) / 1000; G.fpsLast = now;
  if (G.fpsT >= 1) { G.fps = G.fpsN / G.fpsT; G.fpsN = 0; G.fpsT = 0; fxQuality(G.fps); }
  updateAmbient(dt);
  depthUpdate(dt);
  updateParts(dt); fxUpdate(dt);
  updateTrans(dt);
  G.shake = Math.max(0, G.shake - dt * 30);
  brain?.update();
  render();
  requestAnimationFrame(frame);
}
// ── r13: 2.5D storybook diorama ───────────────────────────
// Three paper layers on title / order / result: the painted backdrop (overscaled 1.035 around a point low in the room so
// the floor under the ducks barely moves, shifted up to ±5 px), the light/atmos layer (still) and the foreground ducks +
// plate (±7 px with the pointer). Spring-damped, driven by the mouse, a touch drag or (if the browser offers it) device
// tilt; reduced motion = flat and still. On the result the plated pizza is painted into its own canvas (#res-plate) that
// tilts in real CSS 3D (perspective · rotateX · rotateY, clamped ±10°) under the pointer / finger and springs back.
const DEPTH_SCENES = ["title", "order", "result", "welcome"], BG_OVER = 1.035, BG_SHIFT = [5, 3.5], FG_SHIFT = [7, 5], TILT_MAX = 10;
const DEP = { tx: 0, ty: 0, x: 0, y: 0, vx: 0, vy: 0, trx: 0, try: 0, rx: 0, ry: 0, vrx: 0, vry: 0, touchAt: -9, ori0: null, hover: false, css: "" };
const plateCv = document.getElementById("res-plate");
function depthOn() { return DEPTH_SCENES.includes(G.scene) && !reduced(); }
function fgX() { return depthOn() ? (DEP.x * FG_SHIFT[0]) / G.s : 0; }
function fgY() { return depthOn() ? (G.scene === "result" ? DEP.y * FG_SHIFT[1] : -DEP.y * BG_SHIFT[1]) / G.s : 0; } // r14: ducks move vertically WITH the floor (feet stay planted); result keeps its own plate parallax
function bgXf(c) { // device-space transform for the painted backdrop (call right after setTransform(identity))
  if (!depthOn()) return;
  const ox = cv.width / 2, oy = cv.height * 0.62, d = G.dpr;
  c.translate(ox - DEP.x * BG_SHIFT[0] * d, oy - DEP.y * BG_SHIFT[1] * d); c.scale(BG_OVER, BG_OVER); c.translate(-ox, -oy);
}
function depthAim(cx, cy) {
  DEP.tx = clamp((cx / G.vw - 0.5) * 2, -1, 1); DEP.ty = clamp((cy / G.vh - 0.5) * 2, -1, 1);
  const P = G.scene === "result" && G.resPlate;
  if (P && P.r > 10) { const dx = (cx - P.sx) / P.r, dy = (cy - P.sy) / P.r, inside = dx * dx + dy * dy < 1.35 * 1.35;
    DEP.hover = inside; DEP.try = inside ? clamp(dx, -1, 1) * TILT_MAX : 0; DEP.trx = inside ? -clamp(dy, -1, 1) * TILT_MAX : 0; }
}
function depthRelease() { DEP.tx = DEP.ty = DEP.trx = DEP.try = 0; DEP.hover = false; }
addEventListener("pointermove", (e) => { // r20: the characters follow the pointer with their eyes
  const px = (e.clientX - G.ox) / G.s, py = (e.clientY - G.oy) / G.s, see = (d, x, y) => { if (d && d.actor) lookAt(d.actor, (px - x) / 170, (py - y) / 200, 1.6); };
  if (G.cust && (G.scene === "order" || G.scene === "serve")) see(G.cust, G.cust.x, G.cust.y - duckH(G.cust) * 0.75);
  if (G.chef && !G.chef.peek) see(G.chef, G.chef.x, G.chef.y - duckH(G.chef) * 0.78);
  for (const [sel, d, on] of [["#title-duck", G.tduck, G.scene === "title"], ["#result-duck", G.cust, G.scene === "result"]]) if (on && d) { const el = $(sel); see(d, el.offsetLeft + el.offsetWidth / 2, el.offsetTop + el.offsetHeight * 0.25); }
}, { passive: true, capture: true });
addEventListener("pointermove", (e) => { if (!depthOn()) return; if (e.pointerType === "touch") { if (!e.buttons && !e.pressure) return; DEP.touchAt = G.t; } depthAim(e.clientX, e.clientY); }, { passive: true, capture: true });
addEventListener("pointerdown", (e) => { if (depthOn() && e.pointerType === "touch") { DEP.touchAt = G.t; depthAim(e.clientX, e.clientY); } }, { passive: true, capture: true });
for (const ev of ["pointerup", "pointercancel"]) addEventListener(ev, (e) => { if (e.pointerType === "touch") depthRelease(); }, { passive: true, capture: true });
addEventListener("pointerout", (e) => { if (!e.relatedTarget && e.pointerType !== "touch") depthRelease(); }, { passive: true });
addEventListener("blur", depthRelease);
addEventListener("deviceorientation", (e) => { // optional gentle tilt (Android etc.; iOS without a permission prompt simply never fires)
  if (!depthOn() || e.gamma == null || e.beta == null || G.t - DEP.touchAt < 2.5) return;
  if (!DEP.ori0) DEP.ori0 = [e.gamma, e.beta];
  DEP.ori0[0] += (e.gamma - DEP.ori0[0]) * 0.004; DEP.ori0[1] += (e.beta - DEP.ori0[1]) * 0.004; // slow re-centre
  DEP.tx = clamp((e.gamma - DEP.ori0[0]) / 16, -1, 1); DEP.ty = clamp((e.beta - DEP.ori0[1]) / 16, -1, 1);
}, { passive: true });
function depthUpdate(dt) {
  if (!depthOn()) { DEP.x = DEP.y = DEP.vx = DEP.vy = DEP.rx = DEP.ry = DEP.vrx = DEP.vry = 0; DEP.tx = DEP.ty = DEP.trx = DEP.try = 0; }
  else {
    if (G.scene !== "result") DEP.trx = DEP.try = 0;
    const K = 60, D = 2 * Math.sqrt(K) * 0.9, KT = 95, DT = 2 * Math.sqrt(KT) * 0.72, n = dt > 0.02 ? 2 : 1, h = dt / n;
    for (let i = 0; i < n; i++) {
      DEP.vx += ((DEP.tx - DEP.x) * K - DEP.vx * D) * h; DEP.x += DEP.vx * h;
      DEP.vy += ((DEP.ty - DEP.y) * K - DEP.vy * D) * h; DEP.y += DEP.vy * h;
      DEP.vrx += ((DEP.trx - DEP.rx) * KT - DEP.vrx * DT) * h; DEP.rx = clamp(DEP.rx + DEP.vrx * h, -TILT_MAX, TILT_MAX);
      DEP.vry += ((DEP.try - DEP.ry) * KT - DEP.vry * DT) * h; DEP.ry = clamp(DEP.ry + DEP.vry * h, -TILT_MAX, TILT_MAX);
    }
    for (const [p, v] of [["x", "vx"], ["y", "vy"], ["rx", "vrx"], ["ry", "vry"]]) if (Math.abs(DEP[p] - DEP["t" + p]) < 0.0005 && Math.abs(DEP[v]) < 0.002) { DEP[p] = DEP["t" + p]; DEP[v] = 0; }
  }
  const css = [(DEP.x).toFixed(3), (DEP.y).toFixed(3), fgX().toFixed(2), fgY().toFixed(2), DEP.rx.toFixed(2), DEP.ry.toFixed(2)].join(",");
  if (css !== DEP.css) { DEP.css = css; const v = css.split(","), st = document.documentElement.style;
    st.setProperty("--par-x", v[0]); st.setProperty("--par-y", v[1]); st.setProperty("--fgx", v[2] + "px"); st.setProperty("--fgy", v[3] + "px");
    st.setProperty("--tilt-x", v[4] + "deg"); st.setProperty("--tilt-y", v[5] + "deg"); }
}
function drawResPlateGroup(c, X, Y, pr, pk) { // plate + pizza + AI check + glaze + steam (stage coordinates)
  const L = G.L;
  drawPlate(c, X, Y + 4, pr, 1, true, plateKey());
  pizzaRender(); // re-paint after a resize (the pizza canvas is re-allocated on resize)
  drawSliced(c, X, Y, (L.resR * pk) / L.R, 1);
  const tm = Math.min(1, Math.hypot(DEP.rx, DEP.ry) / TILT_MAX);
  if (tm > 0.02) { // r13: warm glaze highlight that slides across the cheese as the plate tilts toward the window light
    const pz = L.resR * pk * Math.max(1, G.pizza.dough || 1), hx = X + (DEP.ry / TILT_MAX) * pz * 0.42 - pz * 0.18, hy = Y - (DEP.rx / TILT_MAX) * pz * 0.42 - pz * 0.22;
    c.save(); c.beginPath(); c.arc(X, Y, pz * 1.02, 0, TAU); c.clip(); c.globalCompositeOperation = "lighter";
    const gl = c.createRadialGradient(hx, hy, 0, hx, hy, pz * 0.95); gl.addColorStop(0, "rgba(255,232,180," + (0.16 * tm).toFixed(3) + ")"); gl.addColorStop(0.5, "rgba(255,214,150," + (0.06 * tm).toFixed(3) + ")"); gl.addColorStop(1, "rgba(255,214,150,0)");
    c.fillStyle = gl; c.fillRect(X - pz * 1.1, Y - pz * 1.1, pz * 2.2, pz * 2.2); c.restore();
  }
  if (G.heatM) { G.heatA = clamp((G.heatA || 0) + (G.heatOn ? 1 : -1) * 0.06, 0, 1); if (G.heatA > 0.01) drawHeat(c, X, Y, L.resR * pk, G.heatA); }
  drawWisps(c, X, Y, pr * 0.86, 1 - 0.55 * (G.heatA || 0)); // r12: fresh-baked steam
}
function drawResPlate(X, Y, pr, pk, pop) { // the plated pizza on its own 3D-tilting canvas, between #cv and the result UI
  const el = plateCv, s = G.s, d = Math.min(G.dpr, 2.5), w = Math.ceil(pr * s * 2.7), h = Math.ceil(pr * s * 3.35), cx = w / 2, cy = h - w / 2;
  if (el.style.display === "none" || !el.style.display) el.style.display = "block";
  if (el._w !== w || el._h !== h || el._d !== d) { el._w = w; el._h = h; el._d = d; el.width = Math.round(w * d); el.height = Math.round(h * d);
    el.style.width = w + "px"; el.style.height = h + "px"; el.style.transformOrigin = cx + "px " + cy + "px"; }
  const sx = G.ox + (X + fgX()) * s, sy = G.oy + (Y + fgY()) * s;
  G.resPlate = { sx, sy, r: pr * s * pop };
  const tf = "translate(" + (sx - cx).toFixed(2) + "px," + (sy - cy).toFixed(2) + "px) perspective(800px) rotateX(" + DEP.rx.toFixed(2) + "deg) rotateY(" + DEP.ry.toFixed(2) + "deg)";
  if (el._tf !== tf) { el._tf = tf; el.style.transform = tf; }
  let op = 1; const tr = G.trans; if (tr) { const k = tr.t / tr.dur; op = clamp((k < 0.5 ? 1 - easeInOutCubic(k * 2) : easeInOutCubic((k - 0.5) * 2)) * 1.6); }
  const ops = op.toFixed(2); if (el._op !== ops) { el._op = ops; el.style.opacity = ops; }
  const g = el.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, el.width, el.height);
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
  g.setTransform(d * s, 0, 0, d * s, (cx - X * s) * d, (cy - Y * s) * d);
  g.translate(X, Y); g.scale(pop, pop); g.translate(-X, -Y);
  drawResPlateGroup(g, X, Y, pr, pk);
}
let cbTurnA = null;
function cbTurn(dir) { // r13: ~320 ms 3D storybook page-turn — the old page lifts off the spine and turns away over the new one
  if (cbTurnA) cbTurnA.finish();
  const el = $("#cookbook"), oldPage = el.querySelector(".cb-page"), oldCv = oldPage && oldPage.querySelector("canvas");
  let leaf = null;
  if (oldPage && oldCv && oldCv.width && !reduced() && el.animate) {
    leaf = document.createElement("div"); leaf.className = "cb-page cb-leaf " + (dir > 0 ? "fwd" : "back"); leaf.setAttribute("aria-hidden", "true"); leaf.style.cssText = oldPage.style.cssText;
    const c = document.createElement("canvas"); c.width = oldCv.width; c.height = oldCv.height; c.getContext("2d").drawImage(oldCv, 0, 0); leaf.appendChild(c);
    const f = document.createElement("i"); f.className = "cb-fold"; leaf.appendChild(f);
  }
  G.cbPage += dir; audio.whoosh(); renderCookbook();
  if (!leaf) return;
  const page = el.querySelector(".cb-page"), under = document.createElement("i"); under.className = "cb-under " + (dir > 0 ? "fwd" : "back"); under.style.cssText = page.style.cssText;
  page.after(under, leaf); el.classList.add("cb-turning");
  const T = 320, E = "cubic-bezier(.42,.08,.32,1)", sg = dir > 0 ? -1 : 1, kids = [leaf, under, leaf.querySelector(".cb-fold")];
  const anims = [
    leaf.animate([{ transform: "perspective(1200px) rotateY(0deg)", opacity: 1 }, { transform: "perspective(1200px) rotateY(" + sg * 58 + "deg)", opacity: 1, offset: 0.62 }, { transform: "perspective(1200px) rotateY(" + sg * 92 + "deg)", opacity: 0 }], { duration: T, easing: E }),
    under.animate([{ opacity: 0.55 }, { opacity: 0 }], { duration: T, easing: "ease-out" }),
    kids[2].animate([{ backgroundPosition: dir > 0 ? "100% 0" : "0% 0", opacity: 0.25 }, { backgroundPosition: dir > 0 ? "0% 0" : "100% 0", opacity: 1 }], { duration: T, easing: E }),
  ];
  const done = () => { if (cbTurnA !== A) return; cbTurnA = null; leaf.remove(); under.remove(); el.classList.remove("cb-turning"); };
  const A = { finish() { anims.forEach((a) => { try { a.finish(); } catch (e) { /* ignore */ } }); done(); } };
  cbTurnA = A; anims[0].finished.then(done, done);
}

function render() {
  const sc = G.scene;
  const shx = G.shake ? (Math.random() - 0.5) * G.shake : 0, shy = G.shake ? (Math.random() - 0.5) * G.shake : 0;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  if (sc === "cookbook" && !G.trans && !parts.length && !fxCount() && G.cbDrawn) return; // static page behind the DOM book
  G.cbDrawn = sc === "cookbook";
  const bgName = { title: "shop", order: "shop", serve: "shop", result: "shop", cookbook: "book", dayend: "shop", shop: "dio", oven: "oven", creator: "creator", album: "shop", welcome: "welcome" }[sc] || "table";
  const dOn = depthOn();
  if (sc !== "result" && sc !== "decor") { if (dOn) { ctx.save(); bgXf(ctx); } ctx.drawImage(bg(bgName), shx * G.dpr * G.s, shy * G.dpr * G.s, cv.width, cv.height); if (dOn) ctx.restore(); }
  const k = G.s * G.dpr, base = () => ctx.setTransform(k, 0, 0, k, (G.ox + shx * G.s) * G.dpr, (G.oy + shy * G.s) * G.dpr);
  const back = () => { ctx.setTransform(1, 0, 0, 1, 0, 0); bgXf(ctx); ctx.transform(k, 0, 0, k, (G.ox + shx * G.s) * G.dpr, (G.oy + shy * G.s) * G.dpr); }; // r13: painted backdrop layer (overscaled + shifted)
  base();
  if (plateCv && sc !== "result" && plateCv.style.display !== "none") plateCv.style.display = "none";
  const S = SCENES[sc];
  if (sc === "welcome") S.draw(ctx, back, base);
  else if (sc === "title") {
    back(); shopDynamic(ctx); base();
    drawCounterLayer();
    drawAtmos(ctx, "title");
    ctx.save(); ctx.translate(fgX(), fgY()); // r13: foreground duck layer
    if (G.chef && !G.wide) { const c = ctx, x = G.chef.x, y = G.chef.y - 2; c.save(); c.translate(x, y); c.scale(1, 0.2); // r8: firmer contact shadow on the stone floor
      const gr = c.createRadialGradient(0, 0, 0, 0, 0, 46); gr.addColorStop(0, "rgba(70,34,18,.34)"); gr.addColorStop(0.6, "rgba(70,34,18,.16)"); gr.addColorStop(1, "rgba(70,34,18,0)");
      c.fillStyle = gr; c.beginPath(); c.arc(0, 0, 46, 0, Math.PI * 2); c.fill(); c.restore(); }
    drawDuckS(ctx, G.chef);
    ctx.restore();
  } else if (sc === "order" || sc === "serve") {
    // Fix v3: no bg-shop-front occlusion here — the customer stands in front of the counter, fully visible.
    if (sc === "serve") {
      shopDynamic(ctx, true); // the room and its decorations stay behind the plate
      const L = G.L, k = serveK(), x = SERVE_PLATE_X + (G.wide ? 62 : 0), y = counterNow() + (G.wide ? 2 : -6); // round 4: bigger served pizza on desktop windows
      // v4: painted plate under the served pizza (pizza ≈ 80% of the plate radius so the floral rim shows)
      drawPlate(ctx, x, y + L.R * k * 0.1, L.R * k * Math.max(1, G.pizza.dough) * 1.27, 0.42, true, plateKey());
      drawSliced(ctx, x, y, k, 0.42, lifted(G.bite));
    }
    drawAtmos(ctx, sc);
    if (sc === "order") { back(); shopDynamic(ctx, true); base(); ctx.save(); ctx.translate(fgX(), fgY()); if (G.cust) drawDuckS(ctx, G.cust); drawDuckS(ctx, G.chef); ctx.restore(); }
    else S.draw(ctx);
    if (sc === "serve" && G.pizza?.bake > 0.55) drawWisps(ctx, SERVE_PLATE_X + (G.wide ? 62 : 0), counterNow() + (G.wide ? 2 : -6), G.L.R * serveK() * 0.8, 0.9);
    if (sc !== "order") drawDuckS(ctx, G.chef);
  } else if (S && S.draw) { S.draw(ctx); if (sc === "slice" && G.pizza?.bake > 0.55 && G.L.px != null) drawWisps(ctx, G.L.px, G.L.py, G.L.R * Math.max(1, G.pizza.dough || 1) * 0.8, 0.85); }
  if (STEP_SCENES.includes(sc)) cookKeys.draw(ctx);
  if (G.mini && STEP_SCENES.includes(sc)) drawMini(ctx);
  if (G.tut && STEP_SCENES.includes(sc)) drawTut(ctx);
  drawParts(ctx);
  fxDraw(ctx);
  drawTrans(ctx);
}
// fix1201 r2: the customer keeps watching while you cook — a small hand-drawn portrait card in the empty top-right
// corner of the play area (below the instruction card, clear of the pizza, trays, buttons and gauge). The face swaps
// with the mood: neutral by default, a short happy pop when a step goes well / a topping matches the card, a short
// meh wobble when something is off (off-recipe topping, near-burn, a weak step). Reduced motion: swap only.
const CARD = 58;
// true only while a tutorial card actually covers the card's corner (a tutorial at the bottom leaves it visible)
const tutOn = () => {
  const t = $("#tut"); if (!G.tut || t.classList.contains("hide")) return false;
  const b = t.getBoundingClientRect(), top = (b.top - G.oy) / G.s, bot = (b.bottom - G.oy) / G.s, R = miniCard();
  return top < R.y + R.s + 8 && bot > R.y - 8 && (b.right - G.ox) / G.s > R.x - 8;
};
function miniCard() {
  const el = $("#instr"), ib = el && el.offsetHeight ? el.offsetTop + el.offsetHeight : G.st + 154;
  if (G.wide && STEP_SCENES.includes(G.scene)) return { x: Math.round(G.wx1 - CARD), y: Math.round(G.st + 66), s: CARD }; // round 3: under the coin pill, top-right
  return { x: 390 - CARD - 8, y: Math.round(ib + 8), s: CARD };
}
function react(mood) {
  const m = G.mini; if (!m) return;
  m.mood = mood; m.moodT = mood === "neutral" ? 0 : 1.6; m.popT = 0; m.popK = mood;
}
function drawMini(c) {
  const m = G.mini, def = G.cust && G.cust.def; if (!m || !def) return;
  placeSay();
  if (tutOn()) return; // the tutorial card sits over this corner: hide instead of overlapping
  const im = IMG[`${def.sprite}-${m.mood}`] || IMG[`${def.sprite}-neutral`]; if (!im) return;
  const R = miniCard(), [fx0, fy0, fs] = def.face, rm = reduced();
  const t = m.popT ?? 9, k = clamp(t / 0.42);
  let sc = 1, dx = 0, rot = -0.035;
  if (!rm && k < 1) {
    if (m.popK === "happy") sc = 1 + 0.14 * Math.sin(Math.PI * k) * (1 - k * 0.4);
    else if (m.popK === "meh") { dx = Math.sin(k * Math.PI * 5) * 3 * (1 - k); rot += Math.sin(k * Math.PI * 4) * 0.03 * (1 - k); }
  }
  const cx = R.x + R.s / 2 + dx, cy = R.y + R.s / 2;
  c.save(); c.translate(cx, cy); c.rotate(rot); c.scale(sc, sc);
  const h = R.s / 2;
  c.fillStyle = "rgba(107,62,42,.28)"; rr(c, -h + 1, -h + 3, R.s, R.s, 14); c.fill(); // soft drop shadow
  c.fillStyle = "#FFF6E6"; rr(c, -h, -h, R.s, R.s, 14); c.fill();
  c.save(); rr(c, -h + 3, -h + 3, R.s - 6, R.s - 6, 11); c.clip();
  c.fillStyle = m.mood === "happy" ? "#E5F4EC" : m.mood === "meh" ? "#FBE3DA" : "#F6E7CB"; c.fillRect(-h, -h, R.s, R.s);
  c.imageSmoothingQuality = "high";
  if (!liveCrop(c, m, fx0 - fs / 2, fy0 - fs / 2, fs, -h + 3, -h + 3, R.s - 6)) c.drawImage(im, fx0 - fs / 2, fy0 - fs / 2, fs, fs, -h + 3, -h + 3, R.s - 6, R.s - 6);
  c.restore();
  c.strokeStyle = "#6B3E2A"; c.lineWidth = 2; c.lineJoin = "round"; rr(c, -h, -h, R.s, R.s, 14); c.stroke();
  c.restore();
}
function placeSay() { // the speech bubble sits to the left of the portrait card, its tail corner pointing at it
  const R = miniCard(), right = Math.round(390 - R.x + 4) + "px", bottom = Math.round(G.H - (R.y + R.s - 2)) + "px", el = $("#say");
  if (right + bottom !== G.sayPos) { G.sayPos = right + bottom; Object.assign(el.style, { right, bottom }); }
}
function drawCounterLayer() {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); bgXf(ctx); // r13: glued to the painted backdrop layer
  ctx.drawImage(bg("counter"), 0, 0, cv.width, cv.height);
  ctx.restore();
}

// ── input ──────────────────────────────────────────────────
let activeId = null;
const cookKeys = createKeys({ G, $, half, guess: (k) => guess.key(k), scene: () => SCENES[G.scene], toast, tutHide, drawHand, drawCutter, undo: undoStep, busyPointer: () => activeId !== null,
  done: () => { const b = $("#btn-done"); if (G.scene === "oven") SCENES.oven.pull(); else if (!b.classList.contains("off")) SCENES[G.scene].finish(); } });
cv.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  if (activeId !== null || G.trans) return;
  activeId = e.pointerId; cookKeys.drop();
  try { cv.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  if (G.tut) G.tut.touched = true;
  const S = SCENES[G.scene];
  if (S && S.down) S.down(toStage(e));
});
cv.addEventListener("pointermove", (e) => {
  if (e.pointerId !== activeId) return;
  e.preventDefault();
  const S = SCENES[G.scene];
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
  if (S && S.move) for (const ev of evs.length ? evs : [e]) S.move(toStage(ev));
});
const endPtr = (e) => {
  if (e.pointerId !== activeId) return;
  activeId = null;
  const S = SCENES[G.scene];
  if (e.type === "pointercancel" && S && S.cancel) S.cancel(); // r29: the phone took the touch away (call, edge swipe): nothing is placed or cut
  else if (S && S.up) S.up(toStage(e));
};
cv.addEventListener("pointerup", endPtr);
cv.addEventListener("pointercancel", endPtr);

// ── settings & buttons ─────────────────────────────────────
function syncSoundIcon() {
  $("#snd-waves").style.display = save.muted ? "none" : "";
  $("#snd-x").style.display = save.muted ? "" : "none";
}
function applySettings() {
  audio.setVolume(save.vol); audio.setMuted(save.muted); audio.setMusic(save.music);
  $("#set-sound").checked = !save.muted; $("#set-music").checked = save.music;
  $("#set-vol").value = Math.round(save.vol * 100);
  $("#set-vib").checked = save.haptics;
  syncSoundIcon();
}
function openSettings() {
  show("#settings"); applySettings(); G.paused = true;
  document.body.classList.add("set-open"); $(".set-panel").scrollTop = 0; // loop r1: full scrim, HUD hidden behind it
  show("#btn-tomap", G.scene !== "cookbook");
  $("#set-rm").checked = !!save.reduceMotion;
  syncSettingsNames(true);
  if (!$("#set-tips").dataset.on) { $("#set-tips").innerHTML = tipJarHTML(); wireTips($("#set-tips")); $("#set-tips").dataset.on = 1; }
  audio.fireStop();
}
function closeSettings() {
  show("#settings", false); G.paused = false; document.body.classList.remove("set-open");
  if (G.scene === "oven" && G.ov && G.ov.phase === "bake") audio.fireStart();
}
// ── r9: chef & shop name inside Settings (live save) ──
function syncSettingsNames(force) {
  const c = $("#set-chef"), sh = $("#set-shop"); if (!c) return;
  if (force || document.activeElement !== c) c.value = save.names.chef;
  if (force || document.activeElement !== sh) sh.value = save.names.shop;
  if (force) { $("#set-name-err").textContent = ""; c.classList.remove("bad"); sh.classList.remove("bad"); }
}
function wireSettingsNames() {
  [["#set-chef", "chef"], ["#set-shop", "shop"]].forEach(([id, k]) => {
    const el = $(id);
    el.addEventListener("pointerdown", (e) => e.stopPropagation());
    el.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") el.blur(); });
    el.addEventListener("input", () => {
      const r = checkName(k, el.value), err = $("#set-name-err");
      el.classList.toggle("bad", !r.ok);
      if (!r.ok) { err.textContent = (k === "chef" ? "ชื่อเชฟ: " : "ชื่อร้าน: ") + r.err; return; }
      err.textContent = ""; if (save.names[k] === r.name) return;
      save.names[k] = r.name; save.names.asked = true; persist(); applyNames();
    });
    el.addEventListener("blur", () => { el.classList.remove("bad"); el.value = save.names[k]; $("#set-name-err").textContent = ""; });
  });
}
// ── r9: Rankings · ลีกเชฟริมบึง (Duckling Sort leaderboard structure). Fully offline: rivals are fixed in-game chefs,
// the player's score comes only from this device's save + local play log. score = stars×40 + levels×25 + pizzas×5 + coins÷10
const RK_RIVALS = [ // [chef, shop, avatar, levels, stars, pizzas, coins, activity 0..1]
  ["เชฟมะลิ", "ร้านเตาฟืนบัวหลวง", "rosie", 20, 58, 96, 1400, .9], ["Chef Momo", "Momo's Crust", "momo", 19, 52, 84, 900, .75],
  ["เชฟข้าวปั้น", "ร้านชีสยืดริมน้ำ", "bobby", 17, 46, 72, 700, .6], ["Chef Plum", "Plum and Basil", "plum", 15, 40, 63, 520, .8],
  ["เชฟน้ำผึ้ง", "ร้านพิซซ่าใต้ต้นไทร", "sunny", 13, 34, 54, 450, .5], ["Chef Clover", "Clover Kitchen", "clover", 11, 28, 46, 380, .65],
  ["เชฟถั่วแระ", "ร้านแป้งบางกรอบ", "avocado", 9, 23, 38, 300, .45], ["Chef Biscuit", "Biscuit Slice", "biscuit", 7, 17, 29, 240, .7],
  ["เชฟบัวลอย", "ร้านเตาอิฐบ้านสวน", "berry", 5, 12, 21, 160, .4], ["Chef Puddle", "Puddle Pies", "puddle", 4, 9, 15, 120, .55],
  ["เชฟเมฆ", "ร้านขนมปังเมฆ", "snowy", 2, 5, 8, 60, .35], ["Chef Bubble", "Bubble Bakes", "bubble", 1, 2, 4, 30, .3],
];
const rkScore = (o) => o.stars * 40 + o.levels * 25 + o.pizzas * 5 + Math.floor(o.coins / 10);
const rkHash = (str) => { let h = 2166136261; for (const ch of str) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
function rkPeriodStart(p) { const d = new Date(); d.setHours(0, 0, 0, 0); if (p === "week") d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
function rkPlayer(p) {
  if (p === "all") return { levels: Object.entries(save.days).filter(([k, v]) => +k <= DAY_COUNT && v >= 1).length, stars: totalStars(), pizzas: save.served | 0, coins: Math.max(0, save.coins | 0) };
  const t0 = rkPeriodStart(p), o = { levels: 0, stars: 0, pizzas: 0, coins: 0 };
  for (const e of playLog()) { if (!(e.t >= t0)) continue;
    if (e.e === "level_complete") { o.levels++; o.stars += e.stars | 0; o.coins += Math.max(0, e.coins | 0); }
    else if (e.e === "order_result") o.pizzas++; }
  return o;
}
function rkRival(r, p) {
  if (p === "all") return { levels: r[3], stars: r[4], pizzas: r[5], coins: r[6] };
  const key = p === "day" ? dateStr() : "w" + rkPeriodStart("week"), x = rkHash(r[0] + key), act = r[7];
  const plays = Math.round((p === "day" ? 4 : 15) * act * (0.35 + 0.9 * x));
  return { levels: plays, stars: Math.round(plays * (1.6 + act)), pizzas: plays * 4 + Math.round(x * 3), coins: plays * Math.round(38 + 30 * act) };
}
let rkTab = "all";
const RK_MEDAL = { 1: ["#F2C45A", "#C9962E", "#D9564A"], 2: ["#E4E2DA", "#A9A69B", "#6F9BC4"], 3: ["#E3A672", "#B07040", "#7FA36A"] };
const rkMedal = (n) => { const [f, s, rb] = RK_MEDAL[n]; return `<svg viewBox="0 0 40 44" width="34" height="38" aria-hidden="true"><path d="M12 2h7l3 12h-7zM28 2h-7l-3 12h7z" fill="${rb}" stroke="#6B3E2A" stroke-width="1.6" stroke-linejoin="round"/><circle cx="20" cy="27" r="13" fill="${f}" stroke="#6B3E2A" stroke-width="2"/><circle cx="20" cy="27" r="9" fill="none" stroke="${s}" stroke-width="1.6"/><text x="20" y="32" text-anchor="middle" font-size="13" fill="#5A3A2E" font-family="KabKab Rounded, sans-serif">${n}</text></svg>`; };
const RK_ICO = {
  flag: '<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M5 18V3" stroke="#6B3E2A" stroke-width="1.8" stroke-linecap="round"/><path d="M5.6 3.5h10l-2.6 3.6 2.6 3.6h-10z" fill="#E98A7B" stroke="#6B3E2A" stroke-width="1.4" stroke-linejoin="round"/></svg>',
  pizza: '<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M3 4.5Q10 1.5 17 4.5L10 18.5z" fill="#F7D488" stroke="#6B3E2A" stroke-width="1.4" stroke-linejoin="round"/><path d="M3 4.5Q10 1.5 17 4.5l-.9 1.9Q10 3.8 3.9 6.4z" fill="#D9A15E"/><circle cx="9" cy="8" r="1.5" fill="#D9564A"/><circle cx="12" cy="11" r="1.3" fill="#D9564A"/><circle cx="10" cy="13.8" r="1" fill="#7FA36A"/></svg>',
  crown: '<svg viewBox="0 0 24 18" width="20" height="15" aria-hidden="true"><path d="M2 15 3.5 4l5 5L12 2l3.5 7 5-5L22 15z" fill="#F2C45A" stroke="#6B3E2A" stroke-width="1.6" stroke-linejoin="round"/></svg>',
};
const rkIco = (k) => k === "star" ? `<img src="${UI("ui-star")}" alt="">` : k === "coin" ? `<img src="${UI("ui-coin")}" alt="">` : RK_ICO[k];
const fmtN = (n) => Number(n).toLocaleString("en-US");
function rkBoard(p) {
  if (p === "challenge") {
    const best = dailyStore().best[dailyDate()] || {score:0, seconds:9999};
    const rows = RK_RIVALS.map((r,i) => ({i,chef:r[0],shop:r[1],av:imgURL("album/"+r[2]),levels:0,stars:0,pizzas:0,coins:0,score:Math.round(55+rkHash(dailyDate()+r[0])*44),seconds:Math.round(80+rkHash(r[0]+dailyDate())*200)}));
    const mine = {me:true,chef:save.names.chef,shop:save.names.shop,av:chefHeadURL(),levels:0,stars:0,pizzas:0,coins:0,...best};
    rows.push(mine); rows.sort((a,b)=>b.score-a.score || a.seconds-b.seconds); rows.forEach((r,i)=>r.rank=i+1); return {rows,mine};
  }
  const rows = RK_RIVALS.map((r, i) => { const o = rkRival(r, p); return { i, chef: r[0], shop: r[1], av: imgURL("album/" + r[2]), ...o, score: rkScore(o) }; });
  const me = rkPlayer(p), mine = { me: true, chef: save.names.chef, shop: save.names.shop, av: chefHeadURL(), ...me, score: rkScore(me) };
  rows.push(mine); rows.sort((a, b) => b.score - a.score || (a.me ? -1 : b.me ? 1 : a.i - b.i));
  rows.forEach((r, k) => { r.rank = k + 1; });
  return { rows, mine };
}
let rkWhere = "online"; // the online board first; the pond league is always there too, and takes over when the server doesn't answer
function renderRankings() {
  document.querySelectorAll(".rk-where button").forEach((b) => { const on = b.dataset.w === rkWhere; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
  document.querySelectorAll(".rk-tabs button").forEach((b) => { const on = b.dataset.p === rkTab; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
  if (rkWhere !== "online") return renderLeague();
  const tab = rkTab, still = () => rkWhere === "online" && rkTab === tab && !$("#rankings").classList.contains("hide");
  renderOnline(tab, { $, esc, fmtN, medal: rkMedal, ico: rkIco, imgURL, myFace: chefHeadURL, wire: wireBtn, still, again: () => { if (!$("#rankings").classList.contains("hide")) renderRankings(); } })
    .then((ok) => { if (!ok) { rkWhere = "pond"; renderRankings(); $("#rk-foot").textContent = "ตอนนี้ออฟไลน์ · นี่คือลีกเชฟในเกม นับจากเครื่องนี้"; } });
}
function renderLeague() {
  const { rows, mine } = rkBoard(rkTab), pl = { all: "", day: "วันนี้", week: "สัปดาห์นี้", challenge: "ออเดอร์พิเศษ" }[rkTab];
  document.querySelectorAll(".rk-tabs button").forEach((b) => { const on = b.dataset.p === rkTab; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
  const ahead = rows[mine.rank - 2];
  const chase = mine.rank === 1 ? `${RK_ICO.crown}<span>คุณอยู่อันดับ 1 ของบึงแล้ว!</span>`
    : `${rkIco("star")}<span>ตามหลังอันดับ ${ahead.rank} (<span class="rk-nw">${esc(ahead.chef)}</span>) อยู่ <b>${fmtN(ahead.score - mine.score + (ahead.score === mine.score ? 1 : 0))}</b> คะแนน</span>`;
  $("#rk-me").innerHTML = `<div class="rk-me-top"><span class="rk-pic"><img src="${mine.av}" alt=""></span>
    <span class="rk-who"><b>${esc(mine.chef)}</b><span class="rk-shop">${esc(mine.shop)}</span><em>ลีกเชฟริมบึง${pl ? " · " + pl : ""}</em></span>
    <span class="rk-pos"><b>#${mine.rank}</b><span class="rk-sc"><img src="assets/img/ui/tile-rank.webp?v=20261214r34" alt="">${fmtN(mine.score)}</span></span></div>
    <div class="rk-stats">${rkTab === "challenge" ? `<span>${rkIco("star")}<b>${mine.score}/100</b><small>คะแนนดีที่สุด</small></span><span>${rkIco("flag")}<b>${mine.seconds === 9999 ? "—" : mine.seconds + " วิ"}</b><small>เวลา</small></span><span>${rkIco("coin")}<b>${mine.rank===1?500:mine.rank===2?300:mine.rank===3?150:mine.rank<=10?50:0}</b><small>รางวัลเหรียญ</small></span>` : `<span>${rkIco("star")}<b>${fmtN(mine.stars)}</b><small>ดาวรวม</small></span><span>${rkIco("pizza")}<b>${fmtN(mine.pizzas)}</b><small>พิซซ่าที่อบ</small></span><span>${rkIco("coin")}<b>${fmtN(mine.coins)}</b><small>เหรียญสะสม</small></span>`}</div>
    <div class="rk-chase">${chase}</div>`;
  const row = (r) => `<div data-rank="${r.rank}" class="rk-row${r.me ? " me" : ""}${r.rank <= 3 ? " top" + r.rank : ""}"><span class="rk-n">${r.rank <= 3 ? rkMedal(r.rank) : r.rank}</span>
    <span class="rk-av${r.me ? " chef" : ""}"><img src="${r.av}" alt=""></span>
    <span class="rk-nm"><b>${esc(r.chef)}${r.me ? '<i class="rk-you">คุณ</i>' : ""}</b><span class="rk-shop">${esc(r.shop)}</span>
      <span class="rk-mini">${rkTab === "challenge" ? `<span>${r.score}/100 คะแนน</span><span>${r.seconds===9999?"—":r.seconds+" วิ"}</span>` : `<span>${rkIco("flag")}${r.levels}</span><span>${rkIco("star")}${r.stars}</span><span>${rkIco("pizza")}${r.pizzas}</span>`}</span></span>
    <span class="rk-pill">${fmtN(r.score)}${rkTab === "challenge" ? `<small> · ${r.rank===1?500:r.rank===2?300:r.rank===3?150:r.rank<=10?50:0} เหรียญ</small>` : ""}</span></div>`;
  let h = rows.map(row).join("");
  const list = $("#rk-list"); list.innerHTML = h;
  $("#rk-foot").textContent = rkTab === "challenge" ? "คะแนนความแม่นยำ · เวลาใช้ตัดสินเมื่อคะแนนเท่ากัน · รางวัลจำลอง" : (rkTab === "all" ? "" : "นับจากการเล่นในเครื่องนี้" + (rkTab === "day" ? "วันนี้" : "ตั้งแต่วันจันทร์") + " · ") + "คะแนน = ดาว×40 + ด่าน×25 + พิซซ่า×5 + เหรียญ÷10";
  requestAnimationFrame(() => { const me = list.querySelector(".rk-row.me"); if (me) list.scrollTop = Math.max(0, me.offsetTop - list.offsetTop - list.clientHeight / 2 + me.offsetHeight / 2); });
}
function openRankings() {
  rkTab = "all"; rkWhere = "online"; show("#rankings"); renderRankings(); animIn($("#rankings .rk-panel"));
  G.paused = true; document.body.classList.add("set-open"); track("rankings_view", {});
}
function closeRankings() { show("#rankings", false); G.paused = false; if ($("#settings").classList.contains("hide")) document.body.classList.remove("set-open"); }
function wireRankings() {
  document.querySelectorAll(".rk-where button").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); if (rkWhere === b.dataset.w) return; audio.tap(); buzz(5); rkWhere = b.dataset.w; renderRankings(); }));
  wireBtn("#btn-account", () => openAccount());
  initAccount({ tap: () => { audio.tap(); buzz(5); }, good: () => audio.fanfare(false), bad: () => audio.error(), face: (sad) => heroHead(drawnHero(), save.look, 2, sad ? "meh" : "happy"), cloud: cloudHooks(), change: (me) => { $("#btn-account b").textContent = me ? me.name || "ตั้งชื่อบนกระดาน" : "เข้าสู่ระบบ"; $("#wel-account").textContent = me ? "" : "มีบัญชีแล้ว? เข้าสู่ระบบ"; } });
  wireBtn("#wel-account", () => openAccount());
  initConsent({ calm: () => ["title", "welcome"].includes(G.scene) && !G.trans && !G.tut && !document.querySelector("#loading, .modal:not(.hide)"), quiet: QA_ENABLED && localStorage.getItem("pond.qa.consent") !== "ask", account, leaveAccount: () => openAccount(null, "bye"), clearLog: clearPlayLog, tap: () => { audio.tap(); buzz(5); } });
  wireBtn("#daily-x", closeDaily); wireBtn("#rk-x", closeRankings); wireBtn("#rk-ok", closeRankings);
  document.querySelectorAll(".rk-tabs button").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); if (rkTab === b.dataset.p) return; audio.tap(); buzz(5); rkTab = b.dataset.p;
    const l = $("#rk-list"); l.classList.remove("swap"); void l.offsetWidth; renderRankings(); l.classList.add("swap"); }));
  $("#rankings").addEventListener("pointerdown", (e) => { if (e.target.id === "rankings") closeRankings(); });
}
// r20: back + home on every page. Menus, the order page and the result pages carry the pair at the top left; while cooking the order card
// lives there, so the home button sits next to the gear. Leaving a level that is under way asks first.
const NAV_PAIR = ["cookbook", "shop", "decor", "creator", "album", "order", "result", "dayend"];
function navButtons(name) {
  const cooking = STEP_SCENES.includes(name);
  show("#nav-l", NAV_PAIR.includes(name)); show("#nav-home2", cooking || name === "serve");
  show("#nav-back", name !== "result" && name !== "dayend");
  document.body.classList.toggle("cooking", cooking);
}
const levelUnderWay = () => !!G.day && (STEP_SCENES.includes(G.scene) || G.scene === "serve" || G.scene === "result" || (G.scene === "order" && G.day.i > 0));
function askLeave() { G.paused = true; audio.fireStop(); show("#leave"); animIn($("#leave .lv-card")); }
function closeLeave() { show("#leave", false); G.paused = false; if (G.scene === "oven" && G.ov && G.ov.phase === "bake") audio.fireStart(); }
function navHome() { if (G.trans) return; if (levelUnderWay()) askLeave(); else leaveTo("title"); }
function navBack() {
  if (G.trans) return; const S = G.scene;
  if (S === "creator") creatorBack(); else if (S === "decor") goto("shop"); else if (S === "shop") goto(G.shopBack === "title" ? "title" : "cookbook"); else if (S === "album") goto(G.albumBack || "title");
  else if (S === "cookbook") goto("title"); else if (levelUnderWay()) askLeave(); else leaveTo("cookbook");
}
function wireNav() {
  wireBtn("#nav-back", navBack); wireBtn("#nav-home", navHome); wireBtn("#nav-home2", navHome);
  wireBtn("#leave-x", closeLeave); wireBtn("#leave-map", () => { closeLeave(); leaveTo("cookbook"); }); wireBtn("#leave-home", () => { closeLeave(); leaveTo("title"); });
}
/** leaving the level-end page another way than «next» keeps the royal unlock waiting for the next visit to the cookbook */
function keepUnlock() { if (G.scene !== "dayend" || !G.pendingUnlock) return; if (G.cbAnim) G.cbAnim.then = royalEnd; else G.cbThen = royalEnd; }
function leaveTo(scene) { keepUnlock(); if (STEP_SCENES.includes(G.scene) || G.scene === "order") { track("quit_step", { step: G.scene, level: G.day && G.day.n }); dropPlay(); } closeSettings(); audio.fireStop(); show("#sharebox", false); G.mini = null; goto(scene); }
function afterLevel(n) {
  // back to the cookbook: a first clear fills its zone with colour, then the next level card (or the L20 unlock moment)
  const next = n + 1 <= DAY_COUNT ? () => openIntro(n + 1) : null;
  const unlockFlow = G.pendingUnlock ? royalEnd : null;
  if (G.cbAnim) G.cbAnim.then = unlockFlow || next; else G.cbThen = unlockFlow || next;
  goto("cookbook");
}

// ── r11: เมนูลับ AI (AI Secret Menu) — prompt → playable order, 100% on-device (js/secret-menu.js) ──
let secretDraft = null, secretBack = false;
const escH = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
function secretTrays(S) { const t = Object.keys(S.need).filter((k) => TOP_ORDER.includes(k)); for (const k of TOP_ORDER) if (t.length < 5 && !t.includes(k)) t.push(k);
  if (dailyRun) { const R = rng(Math.floor(rkHash(dailyRun.date + S.name + t.join()) * 1e9) || 1); for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } } // r19: bowl order must not reveal which toppings are in the recipe
  return t; }
function metCustomers() { const m = Object.keys(save.met || {}).filter((k) => CUSTOMERS[k] && save.met[k] > 0); return m.length ? m : ["na"]; }
function openSecret() {
  brain?.close(); secretBack = !document.querySelector("#settings").classList.contains("hide");
  show("#secret"); G.paused = true; animIn($("#secret .sm-panel"));
  $("#sm-chips").innerHTML = SECRET_CHIPS.map((c) => '<button class="sm-chip" data-p="' + escH(c) + '">' + escH(c) + "</button>").join("");
  if (!secretDraft) { $("#sm-card").classList.add("hide"); $("#secret").classList.remove("has-card"); }
  track("secret_menu_open", {});
  setTimeout(() => { if (!matchMedia("(pointer: coarse)").matches) $("#sm-input").focus(); }, 80);
}
function closeSecret() { show("#secret", false); G.paused = false; }
async function makeSecret(prompt) {
  const S = generateSecretOrder(prompt, { available: TOP_ORDER.filter((t) => !TOPPINGS[t].book || questCtx().tops.has(t)), met: metCustomers() });
  const def = custDef(S.cust) || custDef("na"); if (!custDef(S.cust)) S.cust = "na";
  try { await loadLazy(["happy", "neutral", "meh"].map((m) => def.sprite + "-" + m)); } catch { /* portrait falls back to the ribbon */ }
  secretDraft = S; renderSecretCard(S, def);
  track("secret_menu_generate", { fallback: S.fallback, themes: S.themes.join(",") });
}
function renderSecretCard(S, def) {
  const face = faceURL(S.cust);
  const pills = Object.entries(S.need).map(([t, n]) => '<span class="sm-pill"><img src="' + G.toppingIcons[t] + '" alt="">' + TOPPINGS[t].th + " <b>×" + n + "</b></span>").join("");
  const bake = '<span class="sm-pill sm-meta">' + SMI.flame + S.bakeTh + "</span>", sl = '<span class="sm-pill sm-meta">' + SMI.wheel(S.slices) + S.slices + " ชิ้น</span>";
  $("#sm-card").innerHTML = '<div class="sm-order">' + (face ? '<img class="sm-face" src="' + face + '" alt="">' : "") + '<div class="sm-ot"><small>ออเดอร์จาก AI ในเครื่อง</small><b class="sm-name">' + escH(S.name) + '</b><p class="sm-quote"><span>' + escH(def.th) + ":</span> “" + escH(S.quote) + "”</p></div></div>" +
    '<div class="sm-pills">' + pills + bake + sl + "</div>" +
    '<div class="sm-why"><b>เหตุผล AI:</b> ' + escH(S.reason) + "</div>" +
    '<button id="sm-bake" class="btn plank">อบเมนูนี้เลย! ' + SMI.pizza + "</button>";
  $("#sm-card").classList.remove("hide"); $("#secret").classList.add("has-card"); animIn($("#sm-card"));
  wireBtn("#sm-bake", () => startSecret(secretDraft));
}
async function startSecret(S) {
  if (!S) return;
  const n = 1, base = dayDef(n);
  const def = { ...base, id: "ai-secret", time: 0, orders: 1, reqs: [], royal: false };
  const o0 = dayOrders(n).find((o) => !o.guest) || dayOrders(1)[0];
  const order = { ...o0, cust: S.cust, guest: false, festival: null };
  delete order.classic;
  await Promise.all([ensureTops(Object.keys(S.need)), loadLazy(["bg-table", "bg-oven", ...["happy", "neutral", "meh"].map((m) => custDef(S.cust).sprite + "-" + m)])]); delete order.halves;
  order.craving = { ...S }; order.need = {}; order.reqs = []; order.pantryPage = 0; order.trays = secretTrays(S);
  closeSecret(); if (secretBack) closeSettings?.();
  secretDraft = null; G.memArm = G.memArm || null;
  const daily = dailyRun;
  const orders = [order];
  if (daily?.count === 3) for (let i=1;i<3;i++) { const next = dailyRecipe(i, daily.practice); orders.push({...order, cust:next.cust, craving:next, trays:secretTrays(next)}); }
  await loadLazy(orders.flatMap(o => ["happy", "neutral", "meh"].map(m => custDef(o.cust).sprite + "-" + m)));
  G.day = { n, def, orders, i: 0, results: [], replay: false, replayPaid: {}, diff: difficulty(def), secret: true, daily };
  if (daily) daily.started = Date.now(); if (daily && !daily.practice && !boothMode) startPlay("daily"); else dropPlay();
  track("secret_menu_bake", { themes: S.themes.join(",") });
  goto("order");
}

// Daily challenges are deterministic for a Bangkok calendar date, independent of save progress.
const DAILY_KEY = "pond.daily.r15";
const dailyDate = () => new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Bangkok",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
function dailyStore() { try { const x=JSON.parse(localStorage.getItem(DAILY_KEY)); return {stamps:x?.stamps||{}, awards:x?.awards||{}, best:x?.best||{}, booth:x?.booth||{}}; } catch { return {stamps:{},awards:{},best:{},booth:{}}; } }
function saveDaily(x) { localStorage.setItem(DAILY_KEY,JSON.stringify(x)); cloudTouch(); }
const DAILY_MODE_NAME = "ออเดอร์พิเศษประจำวัน"; // r16: one-line rename for the daily mode
const boothMode = new URLSearchParams(location.search).get("booth") === "1";
let dailyRun=null, boothName="";
function dailyInfo() { const date=dailyDate(), names=["อาทิตย์","จันทร์","อังคาร","พุธ","พฤหัสบดี","ศุกร์","เสาร์"], keys=["sun","mon","tue","wed","thu","fri","sat"], override=new URLSearchParams(location.search).get("day"), actual=new Date(date+"T12:00:00Z").getUTCDay(), day=keys.includes(override)?keys.indexOf(override):actual; return {date,day,label:names[day],format:[1,4].includes(day)?"memory":[2,5].includes(day)?"special":"triple", count:[0,3,6].includes(day)?3:1}; }
function dailyRecipe(i=0, practice=false) { const d=dailyInfo(), seed=practice?dailyRun.practiceSeed:d.date; const S=generateSecretOrder(`${seed}-${d.day}-${i}`, {met:["na","sali","klah","mali","foo","hoi"]}); S.name=["พิซซ่าริมบึง", "พิซซ่ายิ้มอุ่น", "พิซซ่าดาวน้อย"][i%3]; S.quote=S.text=["เดินเล่นริมบึงจนท้องร้อง ขอสูตรอุ่น ๆ หน่อยนะก๊าบ", "วันนี้จะเอาพิซซ่าไปแบ่งเพื่อน ช่วยอบให้หน่อยนะก๊าบ", "แวะมาหาของอร่อยหลังสวน ขอถาดพิเศษหน่อยนะก๊าบ"][rkHash(seed+String(i))*3|0]; return S; }
// The duck's reply on mood and daily orders: first whether the asked flavour was met, then one thing about the tray.
// Only the bake the order asked for is praised. `C.bake` is there on daily orders, whose "golden" is filed under `soft` in `constraints`.
const MOOD_MET = { rain: "ได้ชีสอุ่น ๆ สมใจเลย", garden: "ได้ผักสดกรุบ ๆ สมใจเลย", picnic: "หวานละมุนสมใจเลย", rest: "กลมกล่อมสมใจเลย", pond: "ได้ของจากในน้ำสมใจเลย", grill: "หอมควันสมใจเลย", secret: "รสตรงสูตรที่ขอเลย" };
const MOOD_NEAR = { rain: "รสชีสยังไม่เด่นอย่างที่ขอ", garden: "รสผักสดยังไม่เด่นอย่างที่ขอ", picnic: "ยังไม่หวานละมุนอย่างที่ขอ", rest: "ยังไม่กลมกล่อมอย่างที่ขอ", pond: "รสยังไม่สดชื่นอย่างที่ขอ", grill: "ยังไม่หอมควันอย่างที่ขอ", secret: "รสยังไม่ตรงสูตรที่ขอ" };
const BAKE_HIT = { soft: "อบนุ่มพอดีเลย!", golden: "อบเหลืองกรอบพอดีเลย!", crisp: "ขอบกรอบหอมดีเลย!" };
function moodComment(s, P, C) {
  const ev = s.critic, n = (P.toppings || []).length, side = ev.spatial.side, flavor = ev.alignment;
  const want = C.bake || (C.constraints?.includes("crisp") ? "crisp" : "soft"), Z = bakeZone(), bakeOk = P.bake >= Z.lo && P.bake <= Z.hi; // the green band the player saw
  const bakeOff = P.bake < C.bakeTarget ? (want === "soft" ? "แป้งยังไม่ค่อยสุก อบอีกนิดน้า" : "แป้งยังนุ่มไปนิด อบอีกหน่อยน้า") : want === "soft" ? "อบนานไปนิด เลยไม่ค่อยนุ่มน้า" : "อบนานไปนิดน้า";
  const burnt = s.scorched || s.burnt, miss = ev.misses[0] || (n && flavor < 80 ? MOOD_NEAR[C.mood] || "รสยังไม่ตรงใจที่ขอ" : "");
  if (miss) { const lead = miss + (miss.endsWith("ๆ") ? " " : "") + "นะก๊าบ ";
    if (miss.length > 40) return lead.trim(); // a long list of what is missing is enough for one bubble
    if (burnt) return lead + "แถมขอบไหม้ไปนิด เอาออกไวขึ้นน้า";
    if (!n) return lead + "ถาดยังโล่งอยู่เลย ขอหน้าเยอะ ๆ น้า";
    return lead + (bakeOk ? (miss.includes("แต่") ? "ยังดีที่" : "แต่") + BAKE_HIT[want] : "แถม" + bakeOff); }
  if (!n) return "ถาดนี้ยังโล่ง ๆ อยู่เลยก๊าบ คราวหน้าขอหน้าเยอะ ๆ นะ!";
  const lead = (MOOD_MET[C.mood] || "รสตรงใจที่ขอเลย") + "ก๊าบ ";
  if (burnt) return lead + "แต่ขอบไหม้ไปนิด เอาออกไวขึ้นน้า";
  if (side && ev.spatial.score < 70) return lead + "แต่หน้ากองไปทาง" + side + "หน่อยน้า";
  if (!bakeOk) return lead + "แต่" + bakeOff;
  if (n < 5 && !C.secret /* a daily recipe says how many */) return lead + BAKE_HIT[want] + " ขอหน้าเพิ่มอีกนิดน้า";
  return lead + BAKE_HIT[want];
}
function duckComment(s) {
  try {
    if (G.order?.craving && s.critic) return moodComment(s, G.pizza || {}, G.order.craving);
    const P=G.pizza||{}, tops=P.toppings||[], ev=PondAI.evaluatePizza(P, (G.order&&G.order.craving)||null), sp=ev.spatial||{}, pt=s.parts||{};
    const bakeOk=(pt.bake??1)>=0.75, side=sp.side;
    if (s.scorched||s.burnt) return "ขอบไหม้ไปนิดนะก๊าบ คราวหน้าเอาออกจากเตาเร็วขึ้นหน่อยน้า แต่หน้าน่ากินมาก!";
    if (!tops.length) return "ถาดนี้ยังโล่งๆ อยู่เลยก๊าบ คราวหน้าขอหน้าเยอะๆ นะ!";
    if (side) return "ท็อปปิ้งแอบมากองอยู่ทาง"+side+"หน่อยนะก๊าบ แต่"+(bakeOk?"กรอบหอมดีเลย!":"กินเพลินมาก!");
    if (tops.length<5) return "อร่อยนะก๊าบ คราวหน้าขอเพิ่มหน้าอีกนิด กินเพลินมาก!";
    if (!bakeOk) return "แป้งยังนุ่มไปนิดก๊าบ อบอีกหน่อยจะกรอบหอมกว่านี้!";
    if ((pt.cheese??1)<0.7) return "หน้าสวยมากก๊าบ ขอชีสอีกนิดจะยืดฟินสุดๆ!";
    if ((sp.score??100)>=70) return "หน้าพิซซ่าวางสวยทั่วแผ่นเลย หอมชีสสุดๆ ก๊าบ!";
    return "อร่อยมากก๊าบ วางหน้าให้กระจายอีกนิดจะสวยเป๊ะเลย!";
  } catch (e) { return ""; }
}
function renderHomeDaily() { const el=$("#t-daily"); if(!el) return; const d=dailyInfo(); const f={memory:"จำสูตร · จับเวลา",special:"จำสูตร · จับเวลา",triple:"3 ถาดติด · จับเวลา"}[d.format]; $("#t-daily-name").textContent=""+DAILY_MODE_NAME; $("#t-daily-rule").textContent=`วัน${d.label} · ${f}`; tickHomeDaily(); if(!G.hdTimer) G.hdTimer=setInterval(tickHomeDaily,1000); }
function tickHomeDaily() { const n=new Date(), m=new Date(n); m.setHours(24,0,0,0); const s=Math.max(0,Math.floor((m-n)/1000)), p=(x)=>String(x).padStart(2,"0"); const t=$("#t-daily-time"); if(t) t.textContent=`${p(Math.floor(s/3600))}:${p(Math.floor(s/60)%60)}:${p(s%60)}`; }
function openDaily() { const d=dailyInfo(), db=dailyStore(), month=d.date.slice(0,7), count=Object.keys(db.stamps).filter(x=>x.startsWith(month)).length, days=new Date(+month.slice(0,4),+month.slice(5),0).getDate();
  const format={memory:"จำสูตร + จับเวลา",special:"จำสูตร + จับเวลา",triple:"3 ถาดติด · จำสูตร + จับเวลา"}[d.format];
  const recipe=dailyRecipe(), guest=CUSTOMERS[recipe.cust];
  $("#daily-content").innerHTML=`<div class="daily-columns"><section class="daily-story"><div class="daily-pill">วัน${d.label} · ${format}</div><div class="daily-guest"><img src="${imgURL(guest.sprite+"-happy")}" alt=""><div><small>แขกคนพิเศษวันนี้</small><h3>${esc(guest.th)}</h3><p>${esc(recipe.quote)}</p></div></div><div class="daily-recipe"><small>สูตรลับของวันนี้</small><b>${esc(recipe.name)}</b><div class="daily-ingredients"><span>จำสูตรตอนรับออเดอร์</span><span>ตอนทำจะซ่อนสูตร</span><span>จับเวลา</span></div></div><button class="btn jade big daily-cta" id="daily-start">เริ่มทำออเดอร์พิเศษ</button></section><section class="daily-book"><h3>สมุดตราประทับรายวัน</h3><p>${month} · สะสม ${count} ดวง<br>พลาดวันไหนก็ไม่เป็นไร</p><div class="daily-grid">${Array.from({length:days},(_,i)=>{const key=month+"-"+String(i+1).padStart(2,"0"); return `<div class="daily-slot${db.stamps[key]?" stamped":""}${key===d.date?" today":""}"><span>${i+1}</span>${key===d.date?'<small>วันนี้</small>':""}${db.stamps[key]?'<svg viewBox="0 0 24 24" aria-label="ตราเป็ด"><circle cx="12" cy="12" r="9"/><path d="M6 14q1-6 6-6t6 6q-2 3-6 3t-6-3M10 11h.1M14 11h.1M10 13l2 1 2-1"/></svg>':""}</div>`}).join("")}</div><div class="daily-milestones">${[[7,150],[14,350],[28,800]].map(([n,c])=>`<span class="${count>=n?'reached':''}"><b>${n} ดวง</b><small>+${c} เหรียญ</small></span>`).join("")}</div></section></div>`;
  show("#daily"); G.paused=true; $("#daily-start").onclick=()=>startDaily(false); }
function closeDaily(){show("#daily",false);G.paused=false;}
function startDaily(practice) { const d=dailyInfo(); dailyRun={...d,practice,practiceSeed:String(Date.now())}; closeDaily(); startSecret(dailyRecipe(0,practice)); }
function finishDaily() { const run=G.day.daily; if(run.finished)return; run.finished=true; run.score=Math.max(0,Math.min(100,Math.round(G.day.results.reduce((a,r)=>a+r.total,0)/G.day.results.length))); run.seconds=Math.round(G.day.results.reduce((a,r)=>a+(r.sec||0),0)); const db=dailyStore(); if(!run.practice) { finishPlay({ score: run.score, seconds: run.seconds }); db.stamps[run.date]=true; const old=db.best[run.date]; if(!old||run.score>old.score||(run.score===old.score&&run.seconds<old.seconds))db.best[run.date]={score:run.score,seconds:run.seconds}; const month=run.date.slice(0,7), cnt=Object.keys(db.stamps).filter(x=>x.startsWith(month)).length; for(const [n,coins] of [[7,150],[14,350],[28,800]]) {const key=month+":"+n;if(cnt>=n&&!db.awards[key]){db.awards[key]=true;save.coins+=coins;persist();}} if(boothMode){(db.booth[run.date]||=[]).push({name:boothName,score:run.score,seconds:run.seconds});} saveDaily(db); } }
function showDailyResult(){const run=G.day.daily, board=rkBoard("challenge"), rivals=board.rows.filter(x=>!x.me), position=rivals.filter(x=>x.score>run.score||(x.score===run.score&&x.seconds<=run.seconds)).length, ahead=position?rivals[position-1]:null, booth=dailyStore().booth[run.date]||[], sorted=[...booth].sort((a,b)=>b.score-a.score||a.seconds-b.seconds), rank=sorted.indexOf(booth[booth.length-1])+1; $("#daily-content").innerHTML=`<div class="daily-pill">${run.practice?"ฝึกซ้อม · ไม่จัดอันดับ":"ผลออเดอร์พิเศษประจำวัน"}</div><h3>คะแนน ${run.score}/100</h3><p>${run.seconds} วินาที · ${ahead?`อีก ${Math.max(0,ahead.score-run.score+1)} คะแนน แซงอันดับ #${position}!`:"คุณอยู่อันดับ 1 แล้ว!"}</p>${boothMode?`<div class="booth-rank"><small>อันดับบูธ</small><b>#${rank}</b><span>จาก ${sorted.length} คน</span></div><div class="booth-board" aria-label="อันดับผู้เล่นบูธ">${sorted.map((entry,i)=>`<div${entry===booth[booth.length-1]?' class="me"':''}><b>#${i+1}</b><span>${esc(entry.name)}</span><span>${entry.score} · ${entry.seconds} วิ</span></div>`).join("")}</div><div class="booth-qr-frame"><div id="booth-qr"></div><p>สแกนเล่นต่อบนมือถือ</p></div><button id="booth-next" class="btn jade big daily-cta">เริ่มรอบผู้เล่นคนถัดไป</button>`:`<button id="daily-retry" class="btn jade big daily-cta">ลองอีกครั้ง</button><button id="daily-practice" class="daily-link">ลองโจทย์สุ่มรอบใหม่ · ฝึกซ้อม</button><button id="daily-rank" class="daily-link">ดูอันดับออเดอร์พิเศษ</button>`}`; show("#daily"); G.paused=true; if(boothMode){renderBoothQR();$("#booth-next").onclick=openBooth;}else{$("#daily-retry").onclick=()=>startDaily(false);$("#daily-practice").onclick=()=>startDaily(true);$("#daily-rank").onclick=()=>{closeDaily();openRankings();rkTab="challenge";renderRankings();};} }
function openBooth(){show("#namecard",false); show("#tut",false); $("#daily-content").innerHTML='<div class="booth-welcome"><h3>ใส่ชื่อเล่นก่อนเริ่มทำออเดอร์พิเศษ</h3><p>ยินดีต้อนรับเชฟคนใหม่ พร้อมอบพิซซ่าไหม?</p><input id="booth-name" maxlength="20" placeholder="ชื่อเล่น" autocomplete="off"><button id="booth-start" class="btn jade big daily-cta">เริ่มทำออเดอร์พิเศษ</button></div>'; show("#daily");G.paused=true;$("#booth-start").onclick=()=>{boothName=$("#booth-name").value.trim()||"เชฟเป็ด";startDaily(false);};}
function renderBoothQR() { $("#booth-qr").innerHTML=window.pondQR(); }

// ── r11: แผนที่วิเคราะห์พิซซ่า AI (watercolor heatmap + 3 measured metrics) ──
let heatOnDefault = false; G.heatOn = heatOnDefault;
function heatMetrics() {
  const P = G.pizza, s = G.score, c = s.critic, C = G.order.craving, R0 = Math.max(0.1, P.dough || 1);
  const dots = P.toppings.map((t) => ({ u: t.x / R0, v: t.y / R0 }));
  const balance = dots.length ? c.spatial.score : 0;
  const z = C ? [C.bakeTarget - 0.05, C.bakeTarget + 0.05] : [bakeZone().lo, bakeZone().hi], b = P.bake || 0, mid = (z[0] + z[1]) / 2, half = (z[1] - z[0]) / 2;
  const bake = b > BAKE.burnt ? clamp(0.4 - (b - BAKE.burnt) * 2) : b >= z[0] && b <= z[1] ? 1 - 0.1 * Math.abs(b - mid) / Math.max(0.01, half) : clamp(0.88 - (Math.abs(b - mid) - half) / 0.3);
  const need = C?.secret ? C.need : C ? null : G.order.need;
  let match;
  if (need && Object.keys(need).length) {
    const cnt = toppingCounts(), tot = Object.values(need).reduce((a, v) => a + v, 0); let got = 0, extra = 0;
    for (const t in need) got += Math.min(cnt[t] || 0, need[t]);
    for (const t in cnt) extra += t in need ? Math.max(0, cnt[t] - need[t]) : cnt[t];
    match = clamp(got / tot - extra * 0.04);
  } else match = c.alignment / 100;
  if (!C && s.reqs.length) match = match * 0.8 + 0.2 * s.reqs.filter((q) => q.ok).length / s.reqs.length;
  const want = C?.secret ? C.slices : (G.order.reqs.find((r) => r.type === "slices")?.n || 0), even = (c.breakdown.find((d) => d.id === "slice")?.score || 0) / 100;
  const slice = P.cuts.length ? (want ? (P.cuts.length * 2 === want ? 1 : 0.55) : 1) * (0.5 + 0.5 * even) : 0;
  const mood = clamp(0.6 * match + 0.4 * slice);
  // sparse zones: sample three rings; a spot far from every topping gets a rose wash
  const bare = [];
  [[0.22, 5], [0.5, 9], [0.76, 13]].forEach(([q, n], ri) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + ri * 0.4, u = Math.cos(a) * q, v = Math.sin(a) * q;
    const d = dots.length ? Math.min(...dots.map((o) => Math.hypot(o.u - u, o.v - v))) : 1; const k = clamp((d - 0.3) / 0.3); if (k > 0.05) bare.push([u, v, k]); } });
  const M = { balance: Math.round(balance), bake: Math.round(bake * 100), mood: Math.round(mood * 100), side: c.spatial.side, over: b > z[1], under: b < z[0], burnt: b > BAKE.burnt, crisp: b >= 1, n: dots.length, dots, bare };
  const p1 = !M.n ? "ถาดยังโล่ง ลองวางท็อปปิ้งให้ทั่ว" : M.side && M.balance < 80 ? "ท็อปปิ้งเอนไปทาง" + M.side + " ลองเกลี่ยให้ทั่ว" : M.balance >= 80 ? "ท็อปปิ้งกระจายสมดุลทั้ง 4 ด้าน" : M.balance >= 60 ? "หน้ากระจายดี ยังเกาะกลุ่มนิดหน่อย" : "หน้ายังเกาะกลุ่ม ลองเว้นระยะให้เท่ากัน";
  const p2 = M.burnt ? "ขอบเกรียมไปหน่อย" : M.bake >= 85 ? (M.crisp ? "ขอบกรอบกำลังดี" : C?.bake === "soft" ? "ขอบนุ่มกำลังดี" : "ขอบเหลืองกรอบกำลังดี") : M.under ? "ขอบยังอ่อนไปนิด" : "อบเกินไปนิด";
  M.verdict = M.mood < 60 ? p1 + " · ลองตามสูตรและหั่นให้ครบ" : p1 + " " + p2 + "!";
  return M;
}
function heatMarkup(m) {
  return '<div class="ai-heat"><div class="ai-heat-row"><span class="hm hb"><i></i>กระจายหน้า <b>' + m.balance + '%</b></span><span class="hm hk"><i></i>ความสุกขอบ <b>' + m.bake + '%</b></span><span class="hm hf"><i></i>ความฟินเป็ด <b>' + m.mood + '%</b></span></div><div class="ai-legend" aria-label="สัญลักษณ์แผนที่"><span class="lg-h">AI ตรวจ</span><span class="lg-d"><i></i>หน้าแน่น</span><span class="lg-r"><i></i>ช่องว่าง</span><span class="lg-s"><i></i>ขอบสุก</span></div><div class="ai-verdict">' + escH(m.verdict) + "</div></div>";
}
function heatBlob(c, x, y, r, rgb, a) { const gr = c.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(" + rgb + "," + a + ")"); gr.addColorStop(0.55, "rgba(" + rgb + "," + (a * 0.55).toFixed(3) + ")"); gr.addColorStop(1, "rgba(" + rgb + ",0)"); c.fillStyle = gr; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function drawHeat(c, X, Y, R0, A) {
  const m = G.heatM, rr = R0 * Math.max(0.5, G.pizza.dough || 1), R = rng(97);
  c.save(); c.globalAlpha = A;
  c.beginPath(); c.arc(X, Y, rr * 1.05, 0, TAU); c.clip();
  c.globalCompositeOperation = "multiply"; // watercolor glaze: pigment darkens the paper, never neon
  if (!m.n) heatBlob(c, X, Y, rr, "214,128,104", 0.62);
  m.bare.forEach(([u, v, k]) => heatBlob(c, X + u * rr + (R() - 0.5) * rr * 0.06, Y + v * rr + (R() - 0.5) * rr * 0.06, rr * 0.32, "220,128,104", 0.7 * k));
  m.dots.forEach((d) => { const j = (R() - 0.5) * rr * 0.05; heatBlob(c, X + d.u * rr + j, Y + d.v * rr - j, rr * 0.3, "236,160,52", 0.72); });
  c.globalCompositeOperation = "source-over";
  m.bare.forEach(([u, v, k]) => heatBlob(c, X + u * rr, Y + v * rr, rr * 0.26, "226,140,116", 0.34 * k));
  m.dots.forEach((d) => heatBlob(c, X + d.u * rr, Y + d.v * rr, rr * 0.24, "242,184,84", 0.34));
  m.dots.forEach((d) => heatBlob(c, X + d.u * rr, Y + d.v * rr, rr * 0.1, "255,230,160", 0.3));
  const ring = m.burnt || m.over && m.bake < 85 ? "200,108,86" : m.bake >= 80 ? "120,160,104" : "214,170,96";
  for (let i = 0; i < 4; i++) { c.strokeStyle = "rgba(" + ring + "," + (0.34 - i * 0.07).toFixed(2) + ")"; c.lineWidth = rr * (0.06 + i * 0.045); c.beginPath(); c.arc(X + (R() - 0.5) * 2, Y + (R() - 0.5) * 2, rr * (0.94 - i * 0.012), 0, TAU); c.stroke(); }
  c.restore();
  // r12: hand-drawn watercolor contours so ON vs OFF reads from the back row: amber rings round topping clusters, dashed rose rings round clear gaps, a sage/amber/rose crust line
  c.save(); c.globalAlpha = A; c.beginPath(); c.arc(X, Y, rr * 1.06, 0, TAU); c.clip(); c.lineJoin = c.lineCap = "round";
  const lw = Math.max(1.5, rr * 0.017), wob = (cx, cy, r0, ph, amp) => { c.beginPath(); for (let k = 0; k <= 48; k++) { const a = (k / 48) * TAU, r = r0 * (1 + amp * Math.sin(a * 3 + ph) + amp * 0.6 * Math.sin(a * 5 + ph * 1.7)); k ? c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : c.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } c.closePath(); };
  m.dots.forEach((d, i) => {
    const cx = X + d.u * rr, cy = Y + d.v * rr, ph = R() * TAU, near = m.dots.filter((o, j) => j !== i && Math.hypot(o.u - d.u, o.v - d.v) < 0.3).length >= 2;
    c.strokeStyle = "rgba(150,92,24,.72)"; c.lineWidth = lw * 1.1; wob(cx, cy, rr * 0.2, ph, 0.07); c.stroke();
    if (near) { c.strokeStyle = "rgba(188,122,32,.4)"; c.lineWidth = lw * 0.85; wob(cx, cy, rr * 0.3, ph + 1.3, 0.09); c.stroke(); }
  });
  c.setLineDash([lw * 2.6, lw * 2.2]); c.strokeStyle = "rgba(188,88,72,.7)"; c.lineWidth = lw;
  m.bare.filter((b) => b[2] > 0.45).sort((a, b) => b[2] - a[2]).slice(0, 5).forEach(([u, v, k]) => { wob(X + u * rr, Y + v * rr, rr * (0.16 + 0.07 * k), R() * TAU, 0.08); c.stroke(); });
  c.setLineDash([]);
  const crust = m.burnt || m.over && m.bake < 85 ? "190,92,72" : m.bake >= 80 ? "86,126,70" : "196,140,52";
  c.strokeStyle = "rgba(" + crust + ",.82)"; c.lineWidth = lw * 1.35; wob(X, Y, rr * 0.965, 0.6, 0.012); c.stroke();
  c.strokeStyle = "rgba(" + crust + ",.45)"; c.lineWidth = lw * 0.9; wob(X, Y, rr * 0.885, 2.1, 0.018); c.stroke();
  c.restore();
  if (A < 0.98 && A > 0.02) { // r12: a watercolor scan band sweeps across the pizza as the AI check turns on
    c.save(); c.beginPath(); c.arc(X, Y, rr * 1.05, 0, TAU); c.clip();
    const sx = X - rr * 1.1 + A * rr * 2.2, sg = c.createLinearGradient(sx - rr * 0.32, 0, sx + rr * 0.06, 0);
    sg.addColorStop(0, "rgba(255,244,214,0)"); sg.addColorStop(0.85, "rgba(255,240,200,.55)"); sg.addColorStop(1, "rgba(120,160,104,.7)");
    c.fillStyle = sg; c.fillRect(sx - rr * 0.32, Y - rr * 1.1, rr * 0.38, rr * 2.2); c.restore();
  }
  // reticle: radial rings + quadrant ticks (measurement guides, ink-brown, very light)
  c.save(); c.globalAlpha = A * 0.8; c.strokeStyle = "rgba(90,58,46,.42)"; c.lineWidth = 1.1; c.setLineDash([3, 5]);
  c.beginPath(); c.arc(X, Y, rr * 0.5, 0, TAU); c.stroke(); c.setLineDash([]);
  c.lineWidth = 1.6; c.strokeStyle = "rgba(90,58,46,.5)";
  for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + Math.PI / 4; c.beginPath(); c.arc(X, Y, rr * 1.1, a - 0.32, a + 0.32); c.stroke();
    const t = q * Math.PI / 2; c.beginPath(); c.moveTo(X + Math.cos(t) * rr * 1.04, Y + Math.sin(t) * rr * 1.04); c.lineTo(X + Math.cos(t) * rr * 1.14, Y + Math.sin(t) * rr * 1.14); c.stroke(); }
  c.restore();
}
function placeHeatToggle() {
  const b = $("#ai-heat-toggle"); if (!b || !G.pizza || G.scene !== "result") return;
  const pd = Math.max(1, G.pizza.dough || 1), pr = G.L.resR * 0.9 * pd * 1.25, X = G.L.resX ?? 195, w = b.offsetWidth || 110;
  let left = G.wide ? X - w / 2 : Math.max(8, Math.min(390 - 8 - w, X - w / 2)); let top = G.wide ? G.L.resY + pr * 1.07 : G.L.resY + pr * 1.06; if (!G.wide && G.H < 720 && G.L.duckBottom) { left = 8; top = G.L.duckBottom + 6; } // r12: phone toggle sits centred under the plate, off the pizza
  if (!G.wide && !(G.H < 720 && G.L.duckBottom)) { // short phones (e.g. 375x667): keep the toggle clear of the result stars
    const stars = $("#r-stars");
    if (stars && stars.offsetHeight) { const lim = stars.offsetTop + (stars.offsetParent === b.offsetParent ? 0 : stars.offsetParent.offsetTop) - 6 - b.offsetHeight; if (top > lim) { top = lim; left = Math.max(8, Math.min(left, 8 + 0)); if (8 + w + 4 > X - pr) left = Math.max(8, Math.min(390 - 8 - w, X - w / 2)); } }
  }
  b.style.left = Math.round(left) + "px"; b.style.top = Math.round(top) + "px";
  b.classList.toggle("on", !!G.heatOn); b.setAttribute("aria-pressed", String(!!G.heatOn)); b.innerHTML = "AI ตรวจหน้า · <em>" + (G.heatOn ? "เปิด" : "ปิด") + "</em>";
}
function wireSecret() {
  wireBtn("#sm-x", closeSecret);
  wireBtn("#sm-go", () => makeSecret($("#sm-input").value));
  const inp = $("#sm-input");
  inp.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); makeSecret(inp.value); } if (e.key === "Escape") closeSecret(); });
  $("#sm-chips").addEventListener("click", (e) => { const b = e.target.closest(".sm-chip"); if (!b) return; audio.tap(); inp.value = b.dataset.p; makeSecret(b.dataset.p); });
  document.addEventListener("pond:secret", () => openDaily());
  wireBtn("#ai-heat-toggle", () => { G.heatOn = !G.heatOn; heatOnDefault = G.heatOn; $("#result").classList.toggle("heat-on", G.heatOn); placeHeatToggle(); track("heatmap_toggle", { on: G.heatOn }); });
}
function wireUI() {
  brain=createBrain(aiState,forceCraving);
  wireSecret(); recipes.wire(); guess.wire(); pondPage.wire(wireBtn);
  wireBtn('#ai-pantry',()=>{
    if(G.scene!=='toppings'||!G.order.craving)return;
    const P=pantry(); G.order.pantryPage=((G.order.pantryPage||0)+1)%Math.ceil(P.length/5); G.order.trays=G.order.craving.secret&&!G.order.pantryPage?secretTrays(G.order.craving):P.slice(G.order.pantryPage*5,G.order.pantryPage*5+5); G.held=null; layoutTrays();
  });
  wireBtn("#btn-start", () => { audio.unlock(); goto("cookbook"); });
  wireBtn("#btn-sound", () => { save.muted = !save.muted; persist(); applySettings(); if (!save.muted) audio.plink(); });
  wireBtn("#btn-take", () => { show("#bubble", false); show("#btn-take", false); G.step = 0; goto("dough"); });
  wireBtn("#btn-done", () => { const S = SCENES[G.scene]; if (S && S.finish) S.finish(); });
  wireBtn("#btn-pull", () => SCENES.oven.pull());
  wireBtn("#btn-peek", () => peekMemory());
  wireBtn("#btn-undo", () => undoStep());
  addEventListener("keydown", (e) => { if ((e.key === "z" || e.key === "Z") && (e.ctrlKey || e.metaKey) && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName) && !G.paused && !document.querySelector(".modal:not(.hide)") && canUndo()) { e.preventDefault(); undoStep(); } });
  { const oc = $("#o-chips"); oc.addEventListener("pointerdown", (e) => { if (e.target.closest("#dq-peek")) e.stopPropagation(); });
    oc.addEventListener("click", (e) => { const b = e.target.closest("#dq-peek"); if (!b || b.disabled || !G.dq || G.dq.peeked) return; e.stopPropagation(); audio.tap(); G.dq.peeked = true; G.dq.peekLeft = 4; orderChips(); track("daily_peek", {}); }); }
  wireBtn("#btn-next", () => { if (G.day.daily) { if (G.day.i + 1 < G.day.orders.length) { G.day.i++; goto("order"); } else showDailyResult(); return; } if (G.day.secret) { G.day = null; goto("cookbook"); return; } if (G.day.i + 1 < G.day.orders.length) { G.day.i++; goto("order"); } else goto("dayend"); });
  wireBtn("#btn-share", () => { track("share_tap", { step: "open" }); openShare(); });
  wireBtn("#btn-share-close", () => show("#sharebox", false));
  wireBtn("#btn-share-go", () => { track("share_tap", { step: "send" }); doShare(); });
  wireBtn("#btn-gear", () => openSettings());
  wireBtn("#btn-quests", () => openQuests());
  wireBtn("#t-daily-play", () => openDaily());
  wireBtn("#coins", () => {
    if (["title", "cookbook", "dayend"].includes(G.scene)) { G.shopBack = G.scene; goto("shop"); return; }
    if (G.scene === "shop") return;
    if (G.scene === "decor") { goto("shop"); return; }
    // mid-level: a small tip under the pill (never over the card), the shop opens after the level
    let t = $("#coin-tip"); if (!t) { t = document.createElement("div"); t.id = "coin-tip"; $("#hud").appendChild(t); }
    t.textContent = `มี ${save.coins} เหรียญ · ไปหน้าสกิลเชฟได้หลังจบด่าน`; t.classList.remove("hide"); animIn(t);
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.add("hide"), 1800);
  });
  wireBtn("#btn-shop-t", () => { G.shopBack = "title"; goto("shop"); });
  // v5c creator + customer book
  wireBtn("#btn-creator-t", () => { G.creatorBack = "title"; goto("creator"); });
  wireBtn("#btn-album-t", () => { G.albumBack = "title"; goto("album"); });
  wireBtn("#t-th", () => openNameCard(false)); wireBtn("#btn-rank-t", () => openRankings()); wireRankings(); wireSettingsNames();
  // polish-1202: dress-up from the shop = the chef portrait in the loadout (#lo-chef)
  wireBtn("#cr-back", () => creatorBack());
  wireBtn("#btn-nm-ok", nameCardOk); wireBtn("#btn-nm-def", nameCardDefault);
  wireBuyConfirm();
  $("#namecard").addEventListener("pointerdown", (e) => { if (e.target === $("#namecard")) closeNameCard(); });
  ["#nm-chef", "#nm-shop"].forEach((id) => $(id).addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") nameCardOk(); }));
  wireBtn("#al-back", () => goto(G.albumBack || "title")); friends.wire();
  $("#al-list").addEventListener("click", (e) => { const b = e.target.closest("button.al-card"); if (b) { audio.tap(); friends.open(b.dataset.id, b); } });
  wireBtn("#btn-cr-fav", () => { setLook({ fav: !save.look.fav }, true); save.look.fav ? toast("เก็บเป็นชุดโปรดแล้ว", "Saved as a favourite") : toast("เอาออกจากชุดโปรดแล้ว", "Removed from favourites"); });
  wireBtn("#btn-cr-save", () => { persist(); audio.fanfare(true); toast("บันทึกแล้ว", "Saved"); setTimeout(() => { if (G.scene === "creator") creatorBack(); }, 650); });
  wireBtn("#btn-support", () => openSupport());
  $("#sup-x").addEventListener("click", () => { audio.tap(); show("#support", false); });
  $("#support").addEventListener("click", (e) => { if (e.target.id === "support") show("#support", false); });
  wireBtn("#btn-sup-books", () => openUnlock("shop"));
  $("#shop-grid").addEventListener("scroll", moreCue, { passive: true });
  wireBtn("#btn-shop-back", () => goto(G.shopBack === "title" ? "title" : "cookbook"));
  wireBtn("#btn-in-back", () => { show("#intro", false); G.memArm = null; });
  wireBtn("#btn-in-go", () => startDay(G.introDay));
  wireBtn("#btn-de-map", () => afterLevel(DAY_COUNT + 1));
  wireBtn("#btn-de-retry", () => startDay(G.day.n));
  wireBtn("#btn-de-next", () => afterLevel(G.day.n));
  document.querySelectorAll("#shop-tabs .tab").forEach((t) => t.addEventListener("click", (e) => { audio.tap(); tapRipple(e); if (["decor", "corner"].includes(t.dataset.k)) { G.decorTab = t.dataset.k; goto("decor"); return; } shopTab = t.dataset.k; G.shopTry = null; renderShop(); }));
  decorate.wire();
  wireBtn("#btn-close", () => closeSettings());
  wireBtn("#btn-retry", () => { G.day.results.pop(); G.day.again = G.day.i; if (G.memory) G.memArm = G.memLast; goto("order"); });
  wireBtn("#btn-tut-ok", () => { tutHide(); });
  wireBtn("#btn-tut-skip", () => { save.tut.off = true; persist(); tutHide(); toast("ข้ามบทสอนแล้ว", "Tutorial skipped"); });
  wireBtn("#btn-tut-replay", () => { save.tut = { seen: {}, off: false }; persist(); toast("บทสอนจะแสดงอีกครั้งตอนทำพิซซ่า", "Tutorial will play again"); closeSettings(); });
  wireNav();
  wireBtn("#btn-home", () => leaveTo("title"));
  wireBtn("#btn-tomap", () => leaveTo("cookbook"));
  // v5c modals
  wireBtn("#btn-q-close", () => { show("#quests", false); if (G.scene === "cookbook") renderCookbook(); });
  wireBtn("#btn-sh-close", () => show("#shelf", false));
  wireBtn("#btn-dk-close", () => show("#ducks", false));
  wireBtn("#btn-th-ok", () => show("#thanks", false));
  wireBtn("#btn-dm-ok", () => show("#demo", false));
  wireBtn("#btn-kg-ok", () => { show("#king", false); const t = G.kingThen; G.kingThen = null; if (t) t(); });
  wireBtn("#ul-buy", async () => { track("purchase_tap", { id: "full_unlock" }); await parentalGate(); demoNote("เดโม · ยังไม่เปิดขาย", "Demo · not on sale yet"); }); // TODO(StoreKit): purchase('full_unlock')
  wireBtn("#ul-later", () => show("#unlock", false));
  wireBtn("#ul-restore", async () => { track("purchase_tap", { id: "restore" }); await restorePurchases(); demoNote("เดโม · ยังไม่มีการซื้อให้กู้คืน", "Demo · nothing to restore yet"); });
  wireBtn("#set-restore", async () => { track("purchase_tap", { id: "restore" }); await restorePurchases(); demoNote("เดโม · ยังไม่มีการซื้อให้กู้คืน", "Demo · nothing to restore yet"); });
  wireBtn("#set-books", () => { closeSettings(); openUnlock("settings"); });
  // fix1201 r2: local play log — copy (or download) the JSON; «ลบ» needs a second tap within 3 s
  wireBtn("#set-log", async () => {
    const json = playLogJSON(), n = playLog().length;
    let ok = false;
    try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(json); ok = true; } } catch (e) { ok = false; }
    if (!ok) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([json], { type: "application/json" })); a.download = "pond-oven-play-log.json"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
    toast(ok ? `คัดลอกข้อมูลการเล่นแล้ว (${n})` : `บันทึกไฟล์ข้อมูลการเล่นแล้ว (${n})`, ok ? "Play log copied" : "Play log downloaded");
  });
  let logClearT = 0;
  wireBtn("#set-log-clear", () => {
    const b = $("#set-log-clear");
    if (Date.now() - logClearT > 3000) { logClearT = Date.now(); b.textContent = "แตะอีกครั้งเพื่อลบ"; setTimeout(() => { b.textContent = "ลบ"; }, 3000); return; }
    logClearT = 0; clearPlayLog(); b.textContent = "ลบ"; toast("ลบข้อมูลการเล่นแล้ว", "Play log cleared");
  });
  ["#quests", "#shelf", "#ducks", "#thanks", "#demo", "#unlock"].forEach((id) => $(id).addEventListener("pointerdown", (e) => { if (e.target === $(id)) show(id, false); }));
  $("#set-sound").addEventListener("change", (e) => { save.muted = !e.target.checked; persist(); applySettings(); });
  $("#set-music").addEventListener("change", (e) => { save.music = e.target.checked; persist(); applySettings(); });
  $("#set-vol").addEventListener("input", (e) => { save.vol = e.target.value / 100; persist(); audio.setVolume(save.vol); audio.plink(); });
  $("#set-vib").addEventListener("change", (e) => { save.haptics = e.target.checked; persist(); buzz(20); });
  $("#set-rm").addEventListener("change", (e) => { save.reduceMotion = e.target.checked; persist(); applyMotion(); });
  if (!canVibrate) $("#row-vib small").textContent = "พร้อมเมื่ออุปกรณ์รองรับ";
  $("#set-note").textContent = `${GAME_TITLE} ${VERSION} · ${TAGLINE_TH}`;
  $("#settings").addEventListener("pointerdown", (e) => { if (e.target.id === "settings") closeSettings(); });
  $("#set-x").addEventListener("click", () => { audio.tap(); closeSettings(); });
  $("#sharebox").addEventListener("pointerdown", (e) => { if (e.target.id === "sharebox") show("#sharebox", false); });
}
function applyMotion() { const r = reduced(); document.body.classList.toggle("rm", r); document.body.classList.toggle("reduced-motion", r); fxReduced(r); if (r) { parts.length = 0; fxClear(); G.shake = 0; } }

// ── v5: shareable recipe card (canvas → PNG; Web Share with files when supported, else download) ──
function roundRect(g, x, y, w, h, r) { rr(g, x, y, w, h, r); }
function renderShareCard() {
  const W=810,H=1080,c=makeCanvas(W,H),g=c.getContext("2d"),S=G.shareSnap || {score:G.score,def:G.cust.def,name:recipeName(G.order)},s=S.score;
  const F='"KabKab Rounded", sans-serif';
  g.fillStyle="#fff3dc";g.fillRect(0,0,W,H);
  g.strokeStyle="#9b6d49";g.lineWidth=5;rr(g,20,20,W-40,H-40,28);g.stroke();
  g.textAlign="center";g.fillStyle="#4a2212";
  const line=(t,y,sz,max=W-90)=>{g.font=`400 ${sz}px ${F}`;g.fillText(t,W/2,y,max);};
  const face=heroFace(drawnHero(),save.look,2); // r24: the player's own chef signs the card
  if(face){g.save();g.beginPath();g.arc(110,118,62,0,TAU);g.fillStyle=heroDef(drawnHero()).tint;g.fill();g.clip();g.drawImage(face,48,52,124,148.8);g.restore();g.lineWidth=5;g.strokeStyle="#8f5730";g.beginPath();g.arc(110,118,62,0,TAU);g.stroke();}
  line(save.names.shop,91,43,W-400);line(save.names.chef,139,27,W-400); { const lg=$("#t-logo"); if(lg&&lg.complete&&lg.naturalWidth) g.drawImage(lg,W-192,46,150,150*lg.naturalHeight/lg.naturalWidth); } // the game's logo opposite the chef
  line(s.craving?s.critic.dishName:"พิซซ่า"+S.name.th,204,35);
  if(S.img) g.drawImage(S.img,155,224,500,500);
  g.fillStyle="#5a3a2e";rr(g,532,244,216,90,23);g.fill();
  g.fillStyle="#fff3dc";g.font=`400 38px ${F}`;g.fillText(`${s.total}/100`,640,300);
  const im=IMG[`${S.def.sprite}-${s.tier}`] || IMG[`${S.def.sprite}-happy`];
  if(im){const h=260,w=h*im.width/im.height;g.drawImage(im,72+(200-w)/2,698,w,h);}
  g.fillStyle="#4a2212";g.textAlign="left";g.font=`400 30px ${F}`;g.fillText(S.def.th,302,762,430);
  const quote=unglue(G.shareQuote || $("#r-line").textContent).trim();
  // Wrap by grapheme so Thai reactions keep their vowel marks and generous footer spacing.
  const chars=[...new Intl.Segmenter("th",{granularity:"grapheme"}).segment(quote)].map(x=>x.segment);
  g.font=`400 24px ${F}`;let text="",y=809,rows=0;
  for(const ch of chars){if(g.measureText(text+ch).width>423){g.fillText(text,302,y);y+=36;text="";if(++rows===3)break;}text+=ch;}
  if(rows<3)g.fillText(text,302,y);
  for(let i=0;i<3;i++)drawStar(g,380+i*85,686,29,i<s.stars);
  g.textAlign="center";g.fillStyle="#5a3a2e";line("อบด้วยใจ ให้เพื่อนริมบึง",996,25);
  line("natlada-haus.github.io/pond-oven-v2",1032,22);
  return c;
}
let _grainPat = null;
function grain(g) {
  if (!_grainPat) { const t = makeCanvas(120, 120), x = t.getContext("2d"), R = rng(5); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(110,70,40,${R() * 0.12})`; x.fillRect(R() * 120, R() * 120, 1.5, 1.5); } _grainPat = t; }
  return g.createPattern(_grainPat, "repeat");
}
function drawStar(g, x, y, r, on) {
  // review: share card uses the hand-drawn fx/star sprite too (no vector stars); empty slot = faded copy
  const im = IMG["fx/star"];
  if (im) { const k = (r * 2.3) / Math.max(im.width, im.height); g.save(); g.globalAlpha = on ? 1 : 0.28; g.drawImage(im, x - im.width * k / 2, y - im.height * k / 2, im.width * k, im.height * k); g.restore(); return; }
  g.save(); g.translate(x, y); g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  g.closePath(); g.fillStyle = on ? "#F2C45A" : "#E9D9BF"; g.fill(); g.strokeStyle = "#6B3E2A"; g.lineWidth = 6; g.lineJoin = "round"; g.stroke(); g.restore();
}
function openShare() {
  const c = renderShareCard();
  G.shareCanvas = c; G.shareFile = null;
  const url = c.toDataURL("image/jpeg", .88);
  $("#share-img").src = url;
  const canFiles = !!(navigator.canShare && navigator.share);
  $("#share-go-th").textContent = canFiles ? "แชร์รูป" : "บันทึกรูป"; $("#share-go-en").textContent = canFiles ? "Share" : "Save image";
  show("#sharebox");
  // build the file synchronously from the same PNG data URL (toBlob's callback can stall), so it is ready
  // before the tap and navigator.share runs inside the user gesture
  const bin = atob(url.slice(url.indexOf(",") + 1)), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  G.shareFile = new File([bytes], `pond-oven-v2-${G.order.recipe}.jpg`, { type: "image/jpeg" });
}
function doShare() {
  const f = G.shareFile; if (!f) return;
  const rec = recipeName(G.order);
  const data = { files: [f], title: "Pond Oven", text: `พิซซ่า${rec.th} · Pond Oven` };
  if (navigator.canShare && navigator.share && navigator.canShare(data)) {
    navigator.share(data).then(() => { G.shared = (G.shared || 0) + 1; }, () => { /* cancelled */ });
  } else {
    const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    G.shared = (G.shared || 0) + 1;
  }
}

// ── iOS: no scroll / zoom / double-tap / rubber band ───────
function lockGestures() {
  // polish-1203: a touch that starts inside anything that really scrolls vertically (marked .scroll, or overflow-y auto/scroll with more content than
  // room) is never cancelled — the dress-the-chef item grid was missing the .scroll mark, so every touchmove on it was swallowed here.
  const ok = (t) => {
    if (!t || !t.closest) return false;
    if (t.closest("input, label.row, button, .scroll")) return true;
    for (let n = t; n && n !== document.body && n.nodeType === 1; n = n.parentElement) {
      const oy = getComputedStyle(n).overflowY;
      if ((oy === "auto" || oy === "scroll") && n.scrollHeight > n.clientHeight + 1) return true;
    }
    return false;
  };
  document.addEventListener("touchmove", (e) => { if (!ok(e.target)) e.preventDefault(); }, { passive: false });
  document.addEventListener("gesturestart", (e) => e.preventDefault());
  document.addEventListener("dblclick", (e) => e.preventDefault());
  let lastTouch = 0;
  document.addEventListener("touchend", (e) => { const n = Date.now(); if (n - lastTouch < 300 && !ok(e.target) && !(e.target.closest && e.target.closest("button"))) e.preventDefault(); lastTouch = n; }, { passive: false }); // v5c: quick taps on buttons are never eaten (buttons use touch-action: manipulation)
  document.addEventListener("contextmenu", (e) => e.preventDefault());
}

const QA_ENABLED = (() => { try { return /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && localStorage.getItem("pond.qa.r7") === "enabled"; } catch { return false; } })();

// ── test hook ──────────────────────────────────────────────
function exposeHook() {
  if (!QA_ENABLED) return;
  const toClient = (x, y) => ({ x: G.ox + x * G.s, y: G.oy + y * G.s });
  window.__game = {
    forceCraving, ai:aiState,
    get audio() { return audio; },
    get scene() { return G.scene; },
    get busy() { return !!G.trans; },
    get hereFit() { return G.hereFit ?? null; },
    // Fix v3 QA: order-scene geometry in client px (bubble incl. tail, customer head/feet, chef box)
    layout() {
      const d = G.cust, ch = G.chef, b = $("#bubble").getBoundingClientRect();
      const w = (im, h) => (im.width / im.height) * h;
      const bs = parseFloat($("#bubble").style.scale) || 1;
      return {
        bubbleTailBottom: Math.round(b.bottom + 15 * bs * G.s), headTop: Math.round(toClient(0, d.y - duckH(d)).y),
        feet: Math.round(toClient(0, d.y).y), custLeft: Math.round(toClient(d.x - w(duckImg(d), duckH(d)) / 2, 0).x),
        chefRight: Math.round(toClient(ch.x + w(duckImg(ch), duckH(ch)) / 2, 0).x), chefTop: Math.round(toClient(0, ch.y - duckH(ch)).y),
        bubbleScale: bs, custScale: +d.scale.toFixed(2),
        // r14 QA: client y where the counter plinth meets the stone floor (rest pose) + the corner chef badge circle
        baseY: Math.round(toClient(0, ovY(G.wide && G.L.bgRoom ? G.L.bgRoom.toY(728) : G.L.bgOrd ? G.L.bgOrd.toY(1003) : 0)).y),
        badge: (() => { if (!ch || !ch.peek) return null; const R = G.wide ? BADGE_R : 40, left = ch.x < 195, cx = G.wide ? (left ? G.wx0 + R : G.wx1 - R) : left ? R + 10 : 390 - R - 10, cy = G.H - G.sb - R - 16, a = toClient(cx - R - 4, cy - R - 4), b = toClient(cx + R + 4, cy + R + 4); return { l: Math.round(a.x), t: Math.round(a.y), r: Math.round(b.x), b: Math.round(b.y) }; })(),
      };
    },
    state() {
      const P = G.pizza;
      return {
        scene: G.scene, step: G.step, stepId: STEPS[G.step]?.id ?? null, transitioning: !!G.trans, paused: !!G.paused,
        ai: aiState(),
        customer: G.order?.cust ?? null, customerName: G.cust?.def.en ?? null, recipe: G.order?.recipe ?? null,
        need: G.order ? G.order.need : null, reqs: G.order ? G.order.reqs : [], halves: G.order?.halves || null, trays: G.order ? G.order.trays : [],
        day: G.day ? { n: G.day.n, i: G.day.i, orders: G.day.orders.length, results: G.day.results } : null, dayResult: G.dayResult || null,
        coins: save.coins, served: save.served, days: save.days, unlocked: unlockedDay(),
        hat: save.hat, plate: save.plate, owned: save.owned,
        dough: P?.dough, sauce: P ? coverage(P.sauceGrid, covRad()) : 0, cheese: P ? coverage(P.cheeseGrid, covRad()) : 0, cheese2: P?.cheese2 ?? 0,
        toppings: toppingCounts(), bake: P?.bake, ovenPhase: G.ov?.phase ?? null, cuts: P?.cuts.length ?? 0, sliceCuts: G.order ? sliceCuts() : 4,
        scores: P?.scores, result: G.score, audioReady: audio.ready, muted: save.muted, miniVisible: !!G.mini, shared: G.shared || 0,
        bakeZone: bakeZone(), corner: save.corner, totalStars: totalStars(), levelStars: levelStars(), bonusStars: save.bonusStars, paid: save.paid,
        memory: G.memory ? { previewS: G.memory.previewS, peeks: G.memory.peeks, targets: G.memory.targets } : null, memResult: G.memResult, fps: G.fps || 0, fx: fxCount(), particles: parts.length,
        cbPage: G.cbPage || null, equipped: { hat: save.hat, plate: save.plate, decor: save.decorEq }, reduced: reduced(), ver: save.ver,
      };
    },
    async seat(id) { const o = G.day.orders[0]; o.cust = id; o.guest = !CUSTOMERS[id]; if (o.guest) await loadGuests([o]); G.day.i = 0; goto("order"); },
    welcome: () => (G.scene === "welcome" ? SCENES.welcome.state() : null), hero: () => ({ id: save.hero, drawn: HUMAN.sprite, on: G.chef ? (G.chef.look === HUMAN ? HUMAN.sprite : G.chef.look.sprite) : null, body: heroBody(), names: { ...save.names }, welcomed: save.welcomed }),
    toClient, rigReady, royalPending() { G.pendingUnlock = true; },
    fill() { const P = G.pizza; if (G.scene === "toppings" && half.on()) { G.order.halves.forEach((h, s) => { for (const [t, n] of Object.entries(h.need)) for (let k = 0; k < n; k++) { const q = spotOn(s, P.toppings, 0.66); SCENES.toppings.place(t, q.u, q.v, k * 2.4); } }); setTimeout(() => G.scene === "toppings" && SCENES.toppings.finish(), 700); } else if (G.scene === "toppings") { let i = 0; for (const [t, n] of Object.entries(G.order.need)) for (let k = 0; k < n; k++, i++) { const a = i * 2.4, r = 0.16 + 0.13 * Math.sqrt(i); SCENES.toppings.place(t, Math.cos(a) * r, Math.sin(a) * r, a); } setTimeout(() => G.scene === "toppings" && SCENES.toppings.finish(), 700); } if (G.scene === "slice" && !P.cuts.length) P.cuts = sliceGuides().map((ang) => ({ ang, off: 0, snap: true })); },
    blink(k) { for (const d of [G.cust, G.chef, G.tduck, G.mini]) if (d) d.actor.hold = k; },
    guess: () => guess.state(), pickCard: (id) => guess.choose(id), recipes: () => recipes.state(), openRecipes: () => recipes.open(), guessFor: (n) => pickGuess(n, dayOrders(n, activeCorner()?.id || null, guestsOpen())), herb: () => G.herb, saved: () => structuredClone(save), aiOrders: (n) => (n === undefined ? aiSessionOrders : (aiSessionOrders = n)),
    /** r29: hold the serve scene at second t of the meal (null = let it run, undefined = only ask) → seconds eaten so far, or null without a meal */
    serveTo(t) { if (t === null) G.paused = false; else if (t !== undefined && G.scene === "serve") { G.paused = true; for (let n = 0; n < 400 && G.serveT < t; n++) { const dt = 1 / 60; G.t += dt; SCENES.serve.update(dt); updateParts(dt); fxUpdate(dt); } render(); } return G.bite ? G.bite.t : null; },
    burn() { if (G.pizza) { G.pizza.bake = BAKE.burnt + 0.12; } },
    /** jump to the level's end with this many stars */
    endDay(stars) { const D = G.day, t = dayStarsTotal(D.def), tot = stars ? t[stars - 1] : 0, n = D.orders.length; D.results = D.orders.map((o) => ({ sec: 0, cust: o.cust, recipe: o.recipe, total: Math.ceil(tot / n), stars, coins: 5, pay: 5, tier: "happy", parts: {} })); goto("dayend"); },
    actNow(who) { const d = who === "chef" ? G.chef : who === "mini" ? G.mini : G.cust; return d?.actor.act || ""; },
    act(who, name, at) { const d = who === "chef" ? G.chef : who === "title" ? G.tduck : who === "mini" ? G.mini : G.cust; if (!d) return null; play(d.actor, name); d.actor.act = name; d.actor.at = at || 0; return d.look.sprite; },
    freeze(on) { G.freeze = on; },
    chefSay: (i) => chefSay(i),
    people() { const o = {}; for (const [n, d] of [["chef", G.chef], ["cust", G.cust], ["tduck", G.tduck], ["mini", G.mini]]) if (d) o[n] = { x: d.x, y: d.y, scale: d.scale * 100 }; if (G.ov) o.peel = { y: G.ov.y }; return o; },
    // v5c push5 QA: Chef Ping's sprite box (client px, without bob/hop) + the worn hat's rise above it
    chefPNG(look) { const a = chefArt({ ...save.look, ...look, col: { ...(look && look.col) } }); return a ? a.toDataURL("image/png") : null; },
    lookItems: () => LOOKS.map((i) => ({ id: i.id, kind: i.kind, layer: i.layer || null, slot: LOOK_SLOT[i.kind], nv: i.layer && IMG["chef/l-" + i.layer] ? variantsFor(i, IMG["chef/l-" + i.layer]).length : 0 })),
    loadAllLayers() { return loadLazy(LOOKS.filter((i) => i.layer).map((i) => "chef/l-" + i.layer)).then(() => { chefArtCache = {}; return true; }); },
    chefHash() { const a = G.chef ? duckImg(G.chef) : chefArt(save.look); if (!a) return null; const u = a.toDataURL(); let h = 0; for (let i = 0; i < u.length; i += 7) h = (h * 31 + u.charCodeAt(i)) | 0; return h + ":" + u.length; },
    chefBox() {
      const ch = G.chef; if (!ch) return null;
      const im = duckImg(ch), h = duckH(ch), w = (im.width / im.height) * h, a = toClient(ch.x - w / 2, ch.y - h), b = toClient(ch.x + w / 2, ch.y);
      return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y, rise: ch.look === HUMAN ? 0 : hatRise(hatImg(), h) * G.s, human: ch.look === HUMAN && !heroDuck(), barBottom: toClient(0, G.st + 66).y, hat: save.hat };
    },
    geom() {
      const L = G.L;
      return {
        scale: G.s,
        pizza: { ...toClient(L.px, L.py), R: L.R * G.s },
        trays: L.trays.map((t) => ({ type: t.type, ...toClient(t.x, t.y) })),
        peel: toClient(L.px, G.ov ? G.ov.y : L.peelY),
        oven: toClient(L.px, L.ovenBase - L.ovenC.mh * 0.5),
        customer: G.cust ? toClient(G.cust.x, G.cust.y - duckH(G.cust) * 0.7) : null,
        mini: G.mini ? (() => { const R = miniCard(), p = toClient(R.x, R.y); return { ...p, w: R.s * G.s, h: R.s * G.s, mood: G.mini.mood, hidden: tutOn() }; })() : null,
      };
    },
    // QA helpers (the gesture test still plays through the UI; these only seed state)
    playLog: () => playLog(),
    autoStep(full) { const S = SCENES[G.scene], P=G.pizza; if (P && (G.order?.craving || (full && G.scene !== "toppings" && G.scene !== "slice"))) { if(G.scene==="dough") P.dough=doughTarget(); if(G.scene==="sauce" || G.scene==="cheese") { for(let y=-.8;y<=.8;y+=.10) for(let x=-.8;x<=.8;x+=.10) if(Math.hypot(x,y)<P.dough*.82) { if(G.scene==="sauce") S.dab(x,y); else S.land({u:x,v:y,rot:0,len:.12}); } } if(G.scene==="toppings") { const all=Object.entries(G.order.craving.need || Object.fromEntries(G.order.trays.slice(0, 4).map((t, i) => [t, 4 - (i % 2)]))).flatMap(([type,n])=>Array(n).fill(type)); all.forEach((type,i)=>{const a=i*2.39996,r=.25+.4*Math.sqrt(i/all.length);S.place(type,Math.cos(a)*r,Math.sin(a)*r,a);}); } if(G.scene==="slice") P.cuts=Array.from({length:sliceCuts()},(_,i)=>({ang:i*Math.PI/sliceCuts(),off:0,snap:true})); } if (G.scene === "oven") { const ov = G.ov; $("#tut:not(.hide)") && tutHide(); if (ov.phase === "load") S.slideIn(); else if (ov.phase === "bake") { const Z = bakeZone(); if (P.bake <= Z.hi) P.bake = (Z.lo + Z.hi) / 2; S.pull(); } return; } if (P) P.missWarned = true; if (S && S.finish) S.finish(); },
    resetSave() { save = structuredClone(DEFAULT_SAVE); persist(); setCoins(); },
    setHero: (id) => setHero(id), openHeroes: () => heroUI.open(),
    seedCoins(n) { save.coins = n; persist(); setCoins(); },
    setLang: setUiLang, uiLang,
    // v5c creator / album QA hooks
    giveCoins(n) { save.coins += n; persist(); setCoins(); return save.coins; },
    setLook(o) { setLook(o || {}, true); return { ...save.look }; },
    getLook() { return { ...save.look }; },
    ownsLook,
    decorTotal: () => decorTotal(save), bonusTotal: () => bonusTotal(save), lookPerks: () => LOOK_PERKS,
    clearLevel(n) { save.days[n] = Math.max(save.days[n] || 0, 1); persist(); if (G.scene === "album") renderAlbum(); },
    setMet(id, n) { save.met[id] = n; persist(); if (G.scene === "album") renderAlbum(); },
    looks: () => LOOKS.map((i) => ({ id: i.id, kind: i.kind, price: i.price, tile: i.tile, shown: !i.tile || !!IMG[tileKey(i)] })),
    get lookTab() { return lookTab; }, decor: () => decorate.geom(),
    goto: (sc) => goto(sc),
    openSecret: () => openSecret(), makeSecret: (p) => makeSecret(p), heat: () => G.heatM, openIntro: (n) => openIntro(n), startDay: (n) => startDay(n), // batch 13 QA
    toOrder(i) { if (G.day) { G.day.i = i; goto("order"); } return G.day && G.day.orders.map((o) => o.cust + (o.guest ? "*" : "")); },
    unlockDays(n) { for (let k = 1; k < n; k++) save.days[k] = Math.max(save.days[k] || 0, 1); persist(); },
    reactionTier,
    // v5b hooks
    get tut() { return { visible: !$("#tut").classList.contains("hide"), key: G.tut?.key ?? null, off: save.tut.off, seen: save.tut.seen }; },
    getPerk, perks: () => ({ doughTol: getPerk("doughTol"), bakeWindow: getPerk("bakeWindow"), coinMult: getPerk("coinMult"), scoreBonusPct: getPerk("scoreBonusPct"), sauceSpeed: getPerk("sauceSpeed") }),
    quests() { const Q = quests(); return { day: Q.day, list: Q.list.map((q) => ({ id: q.id, type: q.type, params: q.params, target: q.target, prog: progressOf(Q, q), claimed: !!Q.claimed[q.id], text: questText(q)[0] })), chest: Q.chest }; },
    armMemory(qid) { G.memArm = { qid: qid || "test", previewS: null, recipe: null }; },
    migrate, half: () => half.state(), levels: () => LEVELS.map((L) => ({ id: L.id, index: L.index, page: L.page, tier: L.tier, th: L.th, stars: L.stars, bake: L.bake, orders: dayDef(L.index).orders })),
    setToday(d) { todayOverride = d; },
    seedStars(n) { for (let k = 1; k <= DAY_COUNT && n > 0; k++) { const v = Math.min(3, n); save.days[k] = v; n -= v; } persist(); },
    totalStars,
    ordersFor(n) { const f = activeCorner(); return dayOrders(n, f ? f.id : null).map((o) => o.recipe); },
    zoneFor(n) { const D = withPerks(difficulty(dayDef(n))); return { bake: D.bake, width: +(D.bake[1] - D.bake[0]).toFixed(3), rate: D.rate, tol: +D.tol.toFixed(3) }; },
    // balance check: a "good player" (small, realistic errors) per step → order total, using the game's own scoring functions
    // no-perk "average player" check: every level must reach ≥1 star without shop items
    // loop r1: honest model of the level's pressure. One order of the real day (seed picks which), so topping
    // counts, special requests and the crisp window are the ones a player actually meets. "avg" ≈ 2.3× the errors of "good".
    scoreSim(n, m, seed = 1) {
      const d = dayDef(n), D = difficulty(d), Rn = rng(seed * 101 + n), j = (a) => (Rn() * 2 - 1) * a, avg = m === "avg", e = avg ? 2.3 : 1;
      const os = dayOrders(n), o = os[(seed - 1) % os.length], k = clamp(((d.difficulty ?? 10) - 10) / 55);
      const has = (t) => o.reqs.some((r) => r.type === t);
      const Z = { lo: D.bake[0], hi: D.bake[1] }; Z.clo = Z.lo + (Z.hi - Z.lo) * 0.6; Z.chi = Z.hi + 0.03;
      // bake: human timing error in SECONDS (late bias + spread; avg ≈ 0.1 s late ± up to 0.5 s, good ≈ 0.05 s ± 0.25 s),
      // so a faster needle = a bigger miss in bake units
      const target = has("crisp") ? (Z.clo + Z.hi) / 2 : (Z.lo + Z.hi) / 2, b = target + (0.05 * e + (j(0.25 * e) + j(0.25 * e)) / 2 * 1.4) * D.rate;
      // toppings: the exact count of every recipe topping; slips (one piece short / one extra) grow with the piece count
      const pieces = Object.values(o.need).reduce((a, v) => a + v, 0);
      let short = 0, extra = 0; const slipP = (avg ? 0.08 + 0.02 * k : 0.015 + 0.01 * k) * pieces;
      for (let q = 0; q < 3; q++) if (Rn() < slipP / 3) { if (Rn() < 0.5) short++; else extra++; }
      const top = clamp((pieces - short) / pieces - D.extraPen * extra);
      // special requests: crisp is judged from the simulated pull; others missed at a realistic rate (−12 each)
      const missP = avg ? 0.25 + 0.25 * k : 0.05 + 0.05 * k;
      let pen = 0; for (const r of o.reqs) { const ok = r.type === "crisp" ? b >= Z.clo && b <= Z.chi : Rn() >= missP; if (!ok) pen += REQ_PENALTY; }
      const p = { dough: doughScoreF(Math.abs(j(0.04 * e)), D.tol), sauce: sauceScoreF(0.95 - 0.03 * (e - 1) + j(0.03), (0.4 + Rn() * 0.6) * e, D), cheese: clamp((0.92 - 0.03 * (e - 1) + j(0.05)) / D.cheeseNeed),
        toppings: top, bake: bakeScoreF(b, Z, D), slice: sliceScoreF(4, 4, (0.25 + Rn() * 0.35) * e, (0.05 + Rn() * 0.08) * e, D) };
      let t = 0; for (const key in WEIGHTS) t += WEIGHTS[key] * p[key];
      return { total: Math.max(0, Math.round(t - pen)), parts: p, pen, reqs: o.reqs.map((r) => r.type), rate: D.rate };
    },
    shareBlob() { const u = renderShareCard().toDataURL("image/jpeg", .88), b = new Blob([Uint8Array.from(atob(u.split(",")[1]), (ch) => ch.charCodeAt(0))], { type: "image/jpeg" }); return { type: b.type, size: b.size }; },
  };
  window.__pond = window.__game; // v5c: same hooks under the studio's name
}

// polish-1202 (batch 9): the browser / phone Back button walks back through the game (sheet → screen → map → title) instead of leaving it
function wireHistory() {
  try { history.replaceState({ po: 1 }, ""); history.pushState({ po: 2 }, ""); } catch (e) { return; }
  const guard = () => { try { history.pushState({ po: 2 }, ""); } catch (e) { /* ignore */ } };
  window.addEventListener("popstate", () => {
    const ov = [...document.querySelectorAll(".modal:not(.hide), #intro:not(.hide)")].pop();
    if (ov) { guard(); if (ov.id === "namecard" && nameFirst) return; const x = ov.querySelector("#btn-in-back,#sup-x,#btn-sh-close,#btn-q-close,#btn-close,[id$='-close'],[id$='-x']"); if (x) x.click(); else show("#" + ov.id, false); return; }
    if (G.trans) { guard(); return; }
    const S = G.scene;
    if (S === "title" || (S === "welcome" && !SCENES.welcome.back())) { history.back(); return; }
    guard(); if (S === "welcome") return;
    if (S === "creator") creatorBack(); else if (S === "decor") goto("shop"); else if (S === "shop") $("#btn-shop-back").click(); else if (S === "album") $("#al-back").click();
    else if (S === "cookbook") goto("title"); else if (S === "dayend" || S === "result") { /* use the buttons */ } else openSettings();
  });
}

// ── boot ───────────────────────────────────────────────────
export async function boot() {
  document.title = `${GAME_TITLE} — ${TAGLINE_TH}`;
  lockGestures();
  exposeHook();
  // Load core/title art; cookbook pages, kitchen backgrounds and reaction poses load on demand.
  const fill = $("#load-fill");
  await preload((p) => { fill.style.width = Math.round(p * 100) + "%"; });
  TOP_ORDER.forEach((t) => { G.toppingIcons[t] = imgURL("top-" + t); });
  wireUI(); wireHistory();
  applyNames();
  resize();
  window.addEventListener("resize", resize);
  document.querySelectorAll(".modal .scroll, .modal.scroll, .daily-panel").forEach((e) => { // r24: long cards fade at the bottom while there is more to read
    const cue = () => { const more = /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight - e.scrollTop - e.clientHeight > 14; if (more !== e.classList.contains("more-below")) { e.style.setProperty("--pb", getComputedStyle(e).paddingBottom); e.classList.toggle("more-below", more); } };
    e.addEventListener("scroll", cue, { passive: true }); new ResizeObserver(cue).observe(e); new MutationObserver(() => requestAnimationFrame(cue)).observe(e, { childList: true, subtree: true }); });
  window.addEventListener("orientationchange", () => setTimeout(resize, 200));
  if (window.visualViewport) window.visualViewport.addEventListener("resize", resize);
  // first touch anywhere unlocks WebAudio (iOS requires a user gesture)
  const unlock = () => audio.unlock(); // Never reset form controls during their native click/change sequence.
  ["pointerdown", "touchend", "click"].forEach((ev) => window.addEventListener(ev, unlock, { capture: true, passive: true }));
  if (QA_ENABLED) window.__game.settings = () => ({ muted:audio.muted, musicOn:audio.musicOn, musicPlaying:!!audio._musicSrc, sfxGain:audio.master?.gain.value, musicGain:audio.musMaster?.gain.value, reduced:reduced(), particles:parts.length+fxCount(), haptics:save.haptics });
  applySettings();
  applyMotion();
  matchMedia("(prefers-reduced-motion: reduce)").addEventListener?.("change", applyMotion);
  fxInit(IMG, () => parts.length);
  setCoins();
  // QA / demo debug params: ?debug=l20 (jump to level 20), ?debug=unlock (the L20 unlock moment), ?debug=all (open every level)
  if (QA_ENABLED) await loadLazy(["book/b01-page", "bg-desk"]);
  const dbg = QA_ENABLED ? new URLSearchParams(location.search).get("debug") : null;
  if (dbg === "l20" || dbg === "unlock" || dbg === "all") { for (let k = 1; k < (dbg === "all" ? DAY_COUNT : BOOK1_END); k++) save.days[k] = Math.max(save.days[k] || 0, dbg === "all" ? 1 : 2); }
  if (dbg === "unlock") { G.cbAnim = { n: BOOK1_END, then: royalEnd }; save.days[BOOK1_END] = 2; enterScene("cookbook"); }
  else if (dbg === "l20") { enterScene("cookbook"); setTimeout(() => openIntro(BOOK1_END), 300); }
  else if (dbg === "all") enterScene("cookbook");
  else { const first = !save.welcomed && new URLSearchParams(location.search).get("booth") !== "1"; await loadHero(save.hero); enterScene(first ? "welcome" : "title"); } // only the player's own character is fetched before the first page
  if (new URLSearchParams(location.search).get("booth") === "1") { save.tut.off = true; save.names.asked = true; setTimeout(openBooth, 600); }
  const ld = $("#loading"); ld.classList.add("out"); setTimeout(() => ld.remove(), 400);
  requestAnimationFrame(frame);
}
