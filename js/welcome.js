// r24: the welcome page, shown once to a brand-new save before the home page. Two small steps on one painted stage: pick the chef (seven characters), then
// name the chef and the shop. The character is drawn on the game canvas with the same rig as everywhere else; cards, fields and the sign are DOM.
// game.js hands over what it owns (save, makeDuck, sounds …) as one object, so this file never imports it back.
import { HEROES, heroDef, heroKeys } from "./heroes.js?v=20261214r34";
import { LOOK_DEFAULT } from "./content.js?v=20261214r34";
import { IMG, loadLazy } from "./assets.js?v=20261214r34";
import { clamp, lerp, easeOutBack } from "./util.js?v=20261214r34";
import { drawGlow } from "./art.js?v=20261214r34";
import { fx } from "./fx.js?v=20261214r34";
import { play, talk, lookAt } from "./rig.js?v=20261214r34";

const CHEFS = ["เชฟปิ๊ง", "เชฟต้น", "เชฟข้าวปั้น", "เชฟโมจิ", "เชฟส้มโอ", "เชฟบัวลอย", "เชฟขนมปัง", "เชฟถั่วพู", "เชฟลูกชุบ", "เชฟน้ำผึ้ง"];
const SHOPS = ["ร้านพิซซ่าริมบึง", "เตาอุ่นริมน้ำ", "พิซซ่าบ้านเป็ด", "ครัวดอกบัว", "เตาฟืนหอมกรุ่น", "พิซซ่าก้าบก้าบ", "บ้านแป้งนุ่ม", "ครัวชีสยืด", "เตาอิฐใต้ต้นหลิว"];
const DICE = `<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><g stroke="#6b3e2a" stroke-width="2.2" stroke-linejoin="round"><path d="M7.2 8.4 22.5 5.6c1.3-.2 2.4.6 2.6 1.9l2.5 14.6c.2 1.3-.6 2.4-1.9 2.6L10.6 27.4c-1.3.2-2.4-.6-2.6-1.9L5.3 11c-.2-1.3.6-2.4 1.9-2.6Z" fill="#fffaf0"/></g><g fill="#c8432f"><circle cx="11.4" cy="12.9" r="2"/><circle cx="20.4" cy="11.2" r="2"/><circle cx="16.4" cy="16.6" r="2"/><circle cx="12.8" cy="21.8" r="2"/><circle cx="21.8" cy="20.2" r="2"/></g></svg>`;
const SOUND = `<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="#6B3E2A" d="M4 9h4l5-4v14l-5-4H4z"/><path class="on" fill="none" stroke="#6B3E2A" stroke-width="2" stroke-linecap="round" d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/><path class="off" fill="none" stroke="#C8432F" stroke-width="2.4" stroke-linecap="round" d="M16 9l5 6M21 9l-5 6"/></svg>`;

/** one portrait card, the same on the welcome page and in Dress-up; u = picture ("" while it loads), i = its turn to pop in */
const cardHTML = (h, on, u, i, txt = (th) => th) => `<button class="wl-c ${h.sprite ? "wd" : "wh"}${on ? " on" : ""}" role="radio" data-id="${h.id}" aria-checked="${on}" tabindex="${on ? 0 : -1}" aria-label="${h.th} · ${h.kind[0]} · ${h.en}, ${h.kind[1]}" style="--tint:${h.tint};--i:${i}"><span class="wl-p">${u ? `<img src="${u}" alt="">` : ""}</span><b>${txt(h.th, h.en)}${h.sprite ? "" : `<small>${txt(h.kind[0], h.kind[1])}</small>`}</b><i class="ck" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg></i></button>`;

export function createWelcome(A) {
  const { G, $, audio, txt } = A, save = () => A.save();
  let root = null, roomKey = "", step = 1, sel = "girl", token = 0, greetT = 0, busy = false, popT = 9;
  const heads = {}, typed = { chef: false, shop: false }, gone = new Set(), H = () => heroDef(sel);
  const bi = (th, en) => (A.uiLang() === "en" ? `${en}` : `${th}<small>${en}</small>`);

  function build() {
    root = $("#welcome");
    root.insertAdjacentHTML("afterbegin", `<div id="wl-sign"><b id="wl-s1"></b><span id="wl-s2"></span><small id="wl-s3"></small></div>
      <div id="wl-say" data-noglue><span></span><small></small></div>
      <div id="wl-tray"><div id="wl-pick" class="wl-cards" role="radiogroup"></div>
        <div id="wl-form" class="hide">
          <label for="wl-chef" id="wl-l1"></label><span class="wl-f"><input id="wl-chef" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" enterkeyhint="next"><button class="wl-dice" data-k="chef">${DICE}</button></span>
          <label for="wl-shop" id="wl-l2"></label><span class="wl-f"><input id="wl-shop" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" enterkeyhint="done"><button class="wl-dice" data-k="shop">${DICE}</button></span>
          <div id="wl-err" role="status"></div></div></div>
      <div id="wl-name" aria-live="polite"><b></b><small></small></div>
      <button id="wl-back" class="cb-rb hide"><img src="assets/img/ui/ui-back.webp" alt=""></button>
      <button id="wl-sound" class="cb-rb">${SOUND}</button>
      <button id="wl-go" class="btn plank big"></button>`);
    new MutationObserver(() => { if (G.scene === "welcome") layout(); }).observe($("#wel-account"), { childList: true, characterData: true, subtree: true }); // room is only made for it when there is something in it
    A.wireBtn("#wl-go", () => (step === 1 ? toStep(2) : finish()));
    A.wireBtn("#wl-back", () => toStep(1));
    A.wireBtn("#wl-sound", () => { const s = save(); s.muted = !s.muted; A.persist(); A.applySettings(); words(); if (!s.muted) audio.plink(); });
    root.querySelectorAll(".wl-dice").forEach((b) => b.addEventListener("click", () => { const k = b.dataset.k, el = $("#wl-" + k), L = (k === "chef" ? CHEFS : SHOPS).filter((n) => n !== el.value);
      el.value = L[Math.floor(Math.random() * L.length)]; typed[k] = true; audio.plink(1.2); A.buzz(6); if (!A.reduced()) A.animIn(b, "roll"); names(); }));
    ["chef", "shop"].forEach((k) => { const el = $("#wl-" + k);
      el.addEventListener("input", () => { typed[k] = true; names(); });
      el.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key !== "Enter" || e.isComposing) return; e.preventDefault(); if (k === "chef") $("#wl-shop").focus(); else { el.blur(); finish(); } }); });
    root.addEventListener("mousedown", (e) => { if (A.keys.typing() && e.target.closest("button")) e.preventDefault(); }); // a tap on the dice or the big button leaves the keyboard, and so the page, where it is
    addEventListener("keydown", (e) => { // arrows walk along the characters from anywhere on the page
      if (G.scene !== "welcome" || G.trans || busy || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "Escape" && step === 2) { toStep(1); return; } if (step !== 1) return;
      const L = shown(), i = L.findIndex((h) => h.id === sel), d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (d) { e.preventDefault(); pick(L[(i + d + L.length) % L.length].id, true); } else if (e.key === "Enter" && !(e.target.closest && e.target.closest("button:not(.wl-c)"))) { e.preventDefault(); toStep(2); }
    });
  }
  const shown = () => HEROES.filter((h) => !gone.has(h.id)); // a character whose picture cannot be loaded is not offered

  // ── pictures ──
  const lookOf = (h) => ({ ...structuredClone(LOOK_DEFAULT), ...h.look });
  function cards() {
    const el = $("#wl-pick"), L = shown();
    el.innerHTML = L.map((h, i) => cardHTML(h, h.id === sel, heads[h.id], i, txt)).join("");
    el.querySelectorAll(".wl-c").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); A.tapRipple(e); A.buzz(6); pick(b.dataset.id); }));
  }
  function head(h) { // fill one card as soon as its picture is here
    if (!(heads[h.id] = A.heroHead(h.id, lookOf(h), 2))) { gone.add(h.id); cards(); return; }
    const p = root.querySelector(`.wl-c[data-id="${h.id}"] .wl-p`); if (p) p.innerHTML = `<img src="${heads[h.id]}" alt="">`;
  }
  async function pictures() {
    await Promise.all(HEROES.map((h) => loadLazy(h.sprite ? [h.sprite + "-neutral", h.sprite + "-happy"] : [...heroKeys(h.id), ...A.lookLayerKeys(lookOf(h))]).then(() => { if (h.body && !IMG[h.body]) gone.add(h.id); if (gone.has(h.id)) cards(); else head(h); })));
    for (const h of HEROES) await loadLazy(heroKeys(h.id)); // the gestures, one character after the other
  }

  // ── words ──
  function words() {
    const h = H(), s = save();
    const en = A.uiLang() === "en";
    $("#wl-s1").textContent = step === 1 ? txt("ยินดีต้อนรับ!", "Welcome!") : $("#wl-shop").value.trim() || "…";
    $("#wl-s2").textContent = step === 1 ? txt("เลือกเชฟประจำร้านกัน", "Who will run the oven?") : txt("ป้ายหน้าร้านของเรา", "The sign over our door");
    $("#wl-s3").textContent = en ? "" : step === 1 ? "Who will run the oven?" : "The sign over our door";
    $("#wl-name").innerHTML = step === 1 ? `<b>${txt(h.th, h.en)}</b>${en ? "" : `<small>${h.en}</small>`}` : "<b></b>"; if (step === 2) $("#wl-name b").textContent = $("#wl-chef").value.trim() || "…";
    const line = step === 1 ? h.say : ["ตั้งชื่อให้หน่อยนะ", "What will you call us?"];
    $("#wl-say span").textContent = txt(line[0], line[1]); $("#wl-say small").textContent = A.uiLang() === "en" ? "" : line[1];
    $("#wl-go").innerHTML = step === 1 ? bi("เลือกคนนี้!", "This one!") : (A.uiLang() === "en" ? "Open up!" : bi("เปิดร้านเลย!", "Open the shop"));
    if (step === 1 && h.sprite) $("#wl-go").innerHTML = bi("เลือกตัวนี้!", "This one!");
    $("#wl-l1").innerHTML = bi("ชื่อเชฟ", "Chef’s name"); $("#wl-l2").innerHTML = bi("ชื่อร้าน", "Shop name");
    $("#wl-pick").setAttribute("aria-label", txt("เลือกตัวละคร", "Choose your character")); $("#wl-back").setAttribute("aria-label", "กลับ · Back");
    $("#wl-sound").setAttribute("aria-label", "เสียง · Sound"); $("#wl-sound").setAttribute("aria-pressed", String(!s.muted)); $("#wl-sound").classList.toggle("mute", !!s.muted);
    root.querySelectorAll(".wl-dice").forEach((b) => b.setAttribute("aria-label", txt("สุ่มชื่อ", "Random name")));
    fit();
  }
  function fit() { // long names shrink to one line on the board and on the ribbon
    for (const [q, max, min] of [["#wl-s1", G.L.wl ? G.L.wl.fs : 26, 10], ["#wl-name b", 24, 12], ["#wl-chef", G.wide ? 20 : 18, 12], ["#wl-shop", G.wide ? 20 : 18, 12]]) { const e = $(q); if (!e) continue; let f = max; e.style.fontSize = f + "px"; while (f > min && e.scrollWidth > e.clientWidth + 0.5) e.style.fontSize = --f + "px"; }
  }
  function check(show) {
    const a = A.checkName("chef", $("#wl-chef").value), b = A.checkName("shop", $("#wl-shop").value), err = !a.ok ? txt("ชื่อเชฟ: ", "Chef: ") + a.err : !b.ok ? txt("ชื่อร้าน: ", "Shop: ") + b.err : "";
    $("#wl-err").textContent = err; $("#wl-chef").classList.toggle("bad", !a.ok); $("#wl-shop").classList.toggle("bad", !b.ok);
    if (err && show) { audio.error(); A.animIn($("#wl-tray"), "shake"); $(a.ok ? "#wl-shop" : "#wl-chef").focus({ preventScroll: true }); }
    return err ? null : { chef: a.name, shop: b.name };
  }
  function names() { check(false); words(); if (A.keys.typing()) layout(); }

  // ── the stage ──
  /** every size and place for this window; resize() asks again */
  function layout() {
    const H0 = G.H, e = A.extents(), W = G.wide, st = G.st, sb = G.sb, v = {}, u = clamp((H0 - 640) / 200), q = W ? clamp((H0 - 640) / 260) : 0;
    const low = !W && H0 < 720; // no room for the spoken line
    if (W) {
      const n = shown().length, cw = lerp(90, 98, q), gap = 8, ch = lerp(106, 118, q), tw = n * cw + (n - 1) * gap + 28, gw = 232, th = ch + 22, all = tw + 16 + gw, x0 = 195 - all / 2;
      Object.assign(v, { tx: x0, tw, th, tb: Math.max(14, sb - 4), gx: x0 + tw + 16, gw, gh: 88, cw, ch });
      v.gb = v.tb + (th - v.gh) / 2; v.cx = 195; v.nx = 195;
    } else {
      const r1 = lerp(58, 74, u), r2 = lerp(76, 94, u);
      Object.assign(v, { tx: 12, tw: 366, r1, r2, th: r1 + r2 + 7 + 22 + (low ? 9 : 32), gw: 236, gh: lerp(58, 74, u), gx: 77, gb: Math.max(10, sb - 10) });
      v.tb = v.gb + v.gh + 7; v.cx = 195; v.nx = 195;
    }
    const link = step === 1 && !!$("#wel-account").textContent; const lh = 40 / Math.min(1, G.s); /* 40 px on the screen, also on a small phone */ if (link && !W) { const up = Math.max(0, lh + 3 - v.gb); v.gb += up; v.tb += up; } else if (link) { v.gh = 82; v.gb = Math.max(lh + 3, v.tb + v.th - v.gh); }
    const top = H0 - v.tb - v.th, sh = W ? lerp(126, 150, q) : lerp(94, 132, clamp((H0 - 640) / 90)), sw = W ? sh * 2.2 : Math.min(268, sh * 2.8), sy = W ? st : Math.max(4, st - 4);
    v.nw = W ? 224 : 208; v.nh = W ? 66 : lerp(54, 64, u); v.ny = top - v.nh + (W ? 4 : low ? 6 : 12);
    const feet = Math.round(v.ny + (low ? 6 : 4)), tall = Math.min(feet - (sy + sh) - (low ? 4 : 12), W ? 420 : 360);
    Object.assign(v, { sx: 195 - sw / 2, sy, sw, sh, feet, tall, fs: Math.round(sh * 0.235) });
    // the painted room, moved so that its stone floor starts behind the shoes (both rooms are drawn 3.5 % larger: ovInv)
    const im = IMG[W ? "bg-shop-wide" : "bg-shop-portrait"] || IMG["bg-shop"], row = W ? 748 : 1004, fy = A.ovInv(feet - 2), k = Math.max((e.x1 - e.x0) / im.width, (e.y1 - e.y0) / im.height, (e.y1 - fy) / (im.height - row) * 0.72, (fy - e.y0) / row); // the last bit of floor, behind the tray, is the painted stones mirrored
    v.room = { im, k, w: im.width * k, h: im.height * k, x: clamp(195 - im.width * k / 2, e.x1 - im.width * k, e.x0), y: Math.min(e.y0, fy - row * k) };
    const o = W ? [0.815, 0.515, 0.045] : [769 / 1024, 684 / 1536, 66 / 1024]; v.oven = { x: v.room.x + v.room.w * o[0], y: v.room.y + v.room.h * o[1], r: v.room.w * o[2] };
    const kb = step === 2 && A.keys.typing(); if (kb) overKeyboard(v, H0, W);
    const rk = [v.room.x, v.room.y, k, G.vw, G.vh].join(); if (rk !== roomKey) { roomKey = rk; delete G.bgs.welcome; } G.L.wl = v; $("#wl-pick").classList.toggle("one", W);
    root.className = `${G.scene === "welcome" ? "" : "hide "}s${step} ${W ? "w" : low ? "p low" : "p"}${kb ? " kb" : ""}`;
    const px = (q2, o2) => { const el = $(q2); for (const p in o2) el.style[p] = o2[p] == null ? "" : o2[p].toFixed(1) + "px"; };
    px("#wl-sign", { left: v.sx, top: v.sy, width: v.sw, height: v.sh }); px("#wl-tray", { left: v.tx, width: v.tw, height: v.th, bottom: v.tb });
    px("#wl-name", { left: v.nx - v.nw / 2, top: v.ny, width: v.nw, height: v.nh }); px("#wl-go", { left: v.gx, width: v.gw, height: v.gh, bottom: v.gb });
    px("#wel-account", { left: v.gx - 10, width: v.gw + 20, height: lh, bottom: v.gb - lh - 1 });
    for (const c of ["cw", "ch", "r1", "r2"]) root.style.setProperty("--" + c, v[c] ? v[c].toFixed(1) + "px" : "0px");
    stand(); say(); fit();
  }
  /** while typing: the form and the big button sit on top of the keyboard, the chef looks over the form */
  function overKeyboard(v, H0, W) {
    const w = A.keys.view(), top = (w.top - G.oy) / G.s, bottom = Math.min(H0, (w.bottom - G.oy) / G.s), er = $("#wl-err"), eh = er.textContent ? Math.max(24, er.scrollHeight) : 0;
    v.th = W ? 106 + eh : 160 + eh; v.gh = W ? 74 : 56; v.gb = H0 - bottom + (W ? 14 : 6); v.tb = W ? H0 - bottom + 8 : v.gb + v.gh + 6; if (W) v.gb = v.tb + (v.th - v.gh) / 2;
    const space = H0 - v.tb - v.th - top - 10, part = H().sprite ? 0.56 : 0.42; v.hidden = space < 62; v.tall = clamp(space / part, 120, v.tall); v.feet = top + 8 + v.tall;
  }
  function stand() { // feet on the floor, the whole figure between the board and the ribbon
    const d = G.chef, v = G.L.wl; if (!d || !v) return; d.x = v.cx; d.y = v.feet; d.scale = 1; d.scale = (v.tall * (H().sprite ? 0.94 : 1)) / A.duckH(d);
  }
  function say() { // wide windows: a speech bubble beside the head; phones: one line in the tray
    const b = $("#wl-say"), v = G.L.wl, d = G.chef; if (!v) return;
    if (!G.wide) { Object.assign(b.style, { left: v.tx + 10 + "px", width: v.tw - 20 + "px", top: G.H - v.tb - v.th + 14 + "px" }); return; }
    const h = d ? A.duckH(d) : v.tall; Object.assign(b.style, { left: v.cx + h * (H().sprite ? 0.4 : 0.26) + "px", width: "", top: v.feet - h * 0.86 + "px" });
  }
  const sound = (h) => { if (h.sprite) audio.quack(h.pitch, true); else audio.plink(h.id === "boy" ? 0.95 : 1.15); };
  function act(big) { // hello or hooray
    const d = G.chef; if (!d) return; play(d.actor, big ? "cheer" : "wave"); talk(d.actor, 1.4); greetT = 6 + Math.random() * 4;
  }
  function dress(h) { const s = save(); s.hero = h.id; s.look = lookOf(h); }
  async function pick(id, focus) {
    if (busy || step !== 1) return; const same = id === sel, h = heroDef(id), my = ++token; sel = id;
    root.querySelectorAll(".wl-c").forEach((b) => { const on = b.dataset.id === id; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus({ preventScroll: true }); });
    await loadLazy(h.sprite ? [h.sprite + "-neutral", h.sprite + "-happy"] : heroKeys(id)); if (my !== token || G.scene !== "welcome") return;
    dress(h); words(); stand(); say(); loadLazy(heroKeys(id)).then(() => { if (my === token && G.scene === "welcome") act(Math.random() < 0.4); });
    sound(h); const d = G.chef, v = G.L.wl; d.actor.old = null; d.actor.im = null; d.actor.act = null;
    if (!A.reduced()) { if (!same) { popT = 0; fx("puff", v.cx, v.feet - 30, { n: 9, sp: 150, size: 2.1 }); A.animIn($("#wl-name"), "in"); A.animIn($("#wl-say"), "in"); } d.sqv -= 3; }
  }
  function toStep(n) {
    if (busy || n === step) return; const d = G.chef;
    step = n; $("#wl-err").textContent = "";
    if (n === 2) { const h = H(); for (const k of ["chef", "shop"]) if (!typed[k]) $("#wl-" + k).value = h[k]; act(true); sound(h); } else { audio.plink(0.9); act(false); if (document.activeElement && root.contains(document.activeElement)) document.activeElement.blur(); }
    A.show("#wl-pick", n === 1); A.show("#wl-form", n === 2); A.show("#wl-back", n === 2);
    $("#wl-chef").classList.remove("bad"); $("#wl-shop").classList.remove("bad"); words(); layout();
    if (d && !A.reduced()) { A.animIn($("#wl-tray"), "in"); A.animIn($("#wl-sign"), "in"); }
    if (n === 1) root.querySelector(".wl-c.on")?.focus({ preventScroll: true }); else $("#wl-go").focus({ preventScroll: true });
  }
  function finish() {
    if (busy) return; const r = check(true); if (!r) return; busy = true; const s = save();
    dress(H()); s.names = { chef: r.chef, shop: r.shop, asked: true }; s.welcomed = true; A.persist(); A.applyNames();
    if (document.activeElement) document.activeElement.blur(); A.track("welcome_done", { hero: s.hero });
    audio.fanfare(true); A.buzz([12, 40, 12]); act(true); if (!A.reduced()) { const v = G.L.wl; for (let i = 0; i < 4; i++) fx("conf", v.cx + (i - 1.5) * 60, v.feet - v.tall * 0.9, { n: 4 }); }
    setTimeout(() => A.offer(() => { busy = false; if (G.scene === "welcome") A.goto("title"); }), A.reduced() ? 250 : 1150); // an account to keep the shop in, or go on without one (js/account.js)
  }

  return {
    enter() {
      if (!root) build();
      G.day = null; G.cust = null; G.order = null; G.mini = null; step = 1; busy = false; sel = heroDef(save().hero).id; dress(H()); popT = 9; greetT = 3.5;
      G.chef = A.makeDuck(A.HUMAN, 195, 0, 1); G.chef.entrance = 1;
      A.show("#wl-pick", true); A.show("#wl-form", false); A.show("#wl-back", false);
      cards(); layout(); words(); pictures(); requestAnimationFrame(() => { if (G.scene === "welcome") layout(); });
      document.fonts?.ready.then(() => { if (G.scene === "welcome") fit(); });
      setTimeout(() => { if (G.scene === "welcome" && G.chef) act(false); }, 800);
    },
    layout() { if (root) layout(); },
    words() { if (root && G.scene === "welcome") { cards(); words(); } },
    back() { if (step !== 2) return false; toStep(1); return true; },
    update(dt) {
      const d = G.chef; if (!d) return; A.updateDuck(d, dt); popT += dt; greetT -= dt;
      if (greetT < 0) { act(false); if (step === 1) lookAt(d.actor, 0, 0.8, 1.2); }
      if (!A.reduced() && Math.random() < dt * 0.5) { const o = G.L.wl.oven; fx("steam", o.x, o.y - o.r, { size: 0.55, alpha: 0.23 }); }
    },
    paintRoom(g) { const r = G.L.wl.room, e = A.extents(), by = r.y + r.h; g.drawImage(r.im, r.x, r.y, r.w, r.h); if (by < e.y1) { g.save(); g.translate(0, by * 2 - 1); g.scale(1, -1); g.drawImage(r.im, r.x, r.y, r.w, r.h); g.restore(); g.drawImage(r.im, r.x, r.y, r.w, r.h); } },
    draw(c, back, base) {
      const v = G.L.wl, d = G.chef; if (!v || !d) return; const rm = A.reduced(), o = v.oven;
      back(); c.save(); c.globalCompositeOperation = "lighter"; drawGlow(c, o.x, o.y, o.r * 1.6, rm ? 0.24 : 0.24 + Math.sin(G.t * 2.1) * 0.04, "236,150,90"); c.restore(); base();
      A.drawAtmos(c, "title");
      if (!v.hidden) drawGlow(c, v.cx, v.feet - v.tall * 0.52, v.tall * 0.78, 0.4, "255,244,214"); // a warm light behind the chosen one
      A.groundShadow(c, v.cx, v.feet - 3, v.tall * 0.27, v.tall * 0.045);
      if (v.hidden) return;
      const k = rm ? 1 : easeOutBack(clamp(popT / 0.36)); c.save(); if (k !== 1) { c.translate(v.cx, v.feet); c.scale(0.72 + 0.28 * k, 0.6 + 0.4 * k); c.translate(-v.cx, -v.feet); }
      A.drawDuckS(c, d, false); c.restore();
    },
    down(p) { const d = G.chef, h = A.duckH(d); if (Math.abs(p.x - d.x) < h * 0.34 && p.y < d.y && p.y > d.y - h) { sound(H()); d.sqv -= 3; act(Math.random() < 0.5); A.burst("heart", d.x, d.y - h * 0.8, 3, 90, { max: 1.1, g: -40 }); } },
    /** for the checks: who is on the stage and the box the figure fills (stage px) */
    state() { const d = G.chef, v = G.L.wl, s = H(); return { step, sel, v, heads: Object.keys(heads).filter((k) => heads[k]).length, sprite: d && d.look.sprite, feet: v.feet, top: v.feet - (d ? A.duckH(d) : 0), half: (d ? A.duckH(d) : 0) * (s.sprite ? 0.33 : 0.2) }; },
  };
}

// ── Dress-up: change the character later ──
// The button #btn-cr-hero under the names opens a sheet with the seven portraits. A duck wears its own outfit, so over the wardrobe it gets a card with the same
// portraits and three poses. game.js calls sync() whenever Dress-up is drawn.
export function createHeroPicker(A) {
  const { $, G, audio } = A, cache = new Map(), POSE = [["wave", "ทักทาย"], ["cheer", "ดีใจ"], ["flap", "กระพือปีก"]]; let sheet = null, card = null, asked = false, mark = "";
  const face = (h) => { // portraits follow the clothes the two children wear right now
    if (h.sprite) { if (!IMG[h.sprite + "-neutral"]) return null; } else if (h.body && !IMG[h.body]) return null;
    const look = h.sprite ? null : A.lookFor(h.id), k = h.sprite || A.lookKey(look, h.id); if (look) { const need = A.lookLayerKeys(look).filter((q) => !IMG[q]); if (need.length) { loadLazy(need).then(() => { if (need.every((q) => IMG[q])) redraw(); }); return ""; } }
    if (!cache.has(k)) cache.set(k, A.heroHead(h.id, look, 2)); return cache.get(k); };
  const opened = () => sheet && !sheet.classList.contains("hide");
  function fill(el) { // a character whose picture is missing is not offered
    const now = A.save().hero; el.innerHTML = HEROES.map((h, i) => { const u = face(h); return u == null ? "" : cardHTML(h, h.id === now, u, i); }).join("");
    el.querySelectorAll(".wl-c").forEach((b) => { b.addEventListener("click", (e) => { e.stopPropagation(); A.tapRipple(e); A.buzz(6); choose(b.dataset.id); });
      b.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const L = [...el.querySelectorAll(".wl-c")]; L[(L.indexOf(b) + d + L.length) % L.length].focus(); }); });
  }
  const art = () => { if (asked) return; asked = true; loadLazy(HEROES.flatMap((h) => (h.sprite ? [h.sprite + "-neutral", h.sprite + "-happy"] : heroKeys(h.id)))).then(() => { redraw(); asked = HEROES.every((h) => !h.sprite || IMG[h.sprite + "-neutral"]); }); }; // once; again later only if something did not arrive
  function redraw() { mark = ""; if (opened()) fill(sheet.querySelector(".wl-cards")); if (G.scene === "creator") sync(); }
  async function choose(id) {
    const el = opened() ? sheet : card; el.querySelectorAll(".wl-c").forEach((b) => { const on = b.dataset.id === id; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
    await A.setHero(id); if (opened()) setTimeout(close, 260); // the new chef cheers on the rug, so get out of the way
  }
  function close() { A.show("#heropick", false); $("#btn-cr-hero")?.focus({ preventScroll: true }); }
  function open() {
    if (!sheet) { sheet = document.createElement("div"); sheet.id = "heropick"; sheet.className = "modal hide"; sheet.innerHTML = `<div class="hp-card" role="dialog" aria-modal="true" aria-label="เลือกตัวละคร · Choose your character"><div class="set-ribbon">เลือกตัวละคร<small>Choose your character</small></div><div class="wl-cards" role="radiogroup" aria-label="ตัวละคร"></div><p>ปิ๊งกับต้นแต่งตัวได้ทุกชิ้น น้องเป็ดใส่ชุดเก่งของตัวเอง</p><button id="hp-x" class="btn cream">ปิด</button></div>`;
      document.body.appendChild(sheet); A.wireBtn("#hp-x", close); sheet.addEventListener("pointerdown", (e) => { if (e.target === sheet) close(); }); addEventListener("keydown", (e) => { if (e.key === "Escape" && opened()) close(); }); }
    sheet.querySelector(".wl-cards").classList.toggle("one", G.wide); sheet.classList.toggle("w", G.wide); fill(sheet.querySelector(".wl-cards")); art(); A.show("#heropick"); A.animIn(sheet.querySelector(".hp-card")); audio.pop(1.1); sheet.querySelector(".wl-c.on")?.focus({ preventScroll: true });
  }
  function sync() {
    const b = $("#btn-cr-hero"), el = $("#creator"), duck = A.heroDuck(), h = heroDef(A.save().hero); el.classList.toggle("duck", !!duck); if (sheet) { sheet.classList.toggle("w", G.wide); sheet.querySelector(".wl-cards").classList.toggle("one", G.wide); }
    if (b) { b.classList.toggle("hide", !!duck); el.classList.toggle("short", !duck && !G.wide && $("#cr-panel").offsetTop < G.st + 249); /* very short phones: no room under the names, so the button takes the place of the page title */ b.onclick = (e) => { e.stopPropagation(); A.tapRipple(e); A.buzz(6); open(); }; const im = b.querySelector("img"), u = face(h); if (im && u) im.src = u; b.style.setProperty("--tint", h.tint); }
    if (!duck) { if (card) card.classList.add("hide"); mark = ""; return; } art();
    if (!card) { card = document.createElement("div"); card.id = "cr-duck"; card.innerHTML = `<div class="cd-h"><b></b><small></small></div><div class="wl-cards" role="radiogroup" aria-label="ตัวละคร"></div><div class="cd-p"></div><p>อยากแต่งตัว เลือกปิ๊งหรือต้นได้เลย</p>`; el.appendChild(card);
      card.querySelector(".cd-p").innerHTML = POSE.map(([k, th]) => `<button class="btn cream" data-k="${k}">${th}</button>`).join(""); card.querySelectorAll(".cd-p button").forEach((q) => q.addEventListener("click", (e) => { e.stopPropagation(); A.tapRipple(e); const d = G.chef; if (!d) return; d.actor.act = null; play(d.actor, q.dataset.k); d.sqv -= 2; audio.quack(heroDef(A.save().hero).pitch, q.dataset.k !== "flap"); })); }
    card.classList.remove("hide"); card.querySelector(".cd-h b").textContent = `${h.th} · ${h.kind[0]}`; card.querySelector(".cd-h small").textContent = "ใส่ชุดเก่งของตัวเองมาแล้ว";
    card.querySelector("p").innerHTML = "อยากแต่งตัว เลือกปิ๊งหรือต้นได้เลย" + (A.bonus() ? "<br>โบนัสจากชุดที่ใส่ไว้ยังอยู่เหมือนเดิม" : "");
    const p = $("#cr-panel"); Object.assign(card.style, { left: p.offsetLeft + "px", top: p.offsetTop + "px", width: p.offsetWidth + "px", height: p.offsetHeight + "px" }); // exactly where the wardrobe would be
    const m = h.id + HEROES.map((q) => (face(q) ? 1 : 0)).join(""); if (m !== mark) { mark = m; fill(card.querySelector(".wl-cards")); }
  }
  return { open, sync };
}
