// Accounts and the online rankings (server/ = Worker pondoven-api, same address under /api). Always optional: the game never waits
// for this file, and when the server doesn't answer everything here steps aside and the game plays as before.
// Nothing about the player is sent before they open the login or look at the online rankings; the robot check (Turnstile) loads only with the login form.
import { wireCloud, cloudOn, cloudOff, cloudForget, cloudFlush, cloudState } from "./cloud-save.js?v=20261214r32";
const $ = (s, r = document) => r.querySelector(s);
const wasIn = () => /(^|; )pondoven_in=1/.test(document.cookie); // set by the server next to the login cookie: only then do we ask who this is
let me = null, hooks = {}, root = null, view = "", after = null, busy = false, offer = false; // offer: a new player is being asked to make an account (offerAccount)

// ── talking to the server ──
const SAY = {
  bad_email: "ดูอีเมลอีกทีนะ พิมพ์ครบไหม", bad_code: "รหัสไม่ตรง ลองดูอีกครั้งนะ", old_code: "รหัสนี้ใช้ไม่ได้แล้ว กดส่งรหัสใหม่นะ", bad_login: "อีเมลหรือรหัสผ่านไม่ตรง",
  not_human: "ตรวจว่าเป็นคนไม่ผ่าน ลองอีกครั้งนะ", mail_busy: "วันนี้ส่งอีเมลเต็มแล้ว ลองใหม่พรุ่งนี้นะ", mail_refused: "ส่งถึงอีเมลนี้ไม่ได้ ลองอีเมลอื่นนะ", mail_failed: "ส่งอีเมลไม่สำเร็จ ลองอีกครั้งนะ",
  name_english: "ใช้ได้เฉพาะตัวอังกฤษกับตัวเลขนะ", name_short: "สั้นไปนิด ใส่อย่างน้อย 3 ตัวนะ", name_long: "ยาวไปหน่อย ใส่ได้ไม่เกิน 16 ตัวนะ", name_shape: "เริ่มด้วยตัวอักษร และอย่าเว้นวรรคหรือใช้ _ - ติดกันนะ",
  name_number: "ใส่ตัวเลขได้ไม่เกิน 4 ตัวนะ", name_rude: "ลองใช้ชื่อที่น่ารักกว่านี้นะ", name_reserved: "ชื่อนี้สงวนไว้ ลองชื่ออื่นนะ", name_taken: "มีเชฟใช้ชื่อนี้แล้ว ลองชื่ออื่นนะ", name_wait: (r) => `เปลี่ยนชื่อได้สัปดาห์ละครั้ง รออีก ${r.days} วันนะ`,
  bad_current: "รหัสผ่านเดิมไม่ตรง ลองอีกครั้ง หรือกดลืมรหัสเดิมนะ", password_same: "เหมือนรหัสเดิมเลย ลองตั้งใหม่นะ",
  password_short: "ใส่อย่างน้อย 10 ตัวนะ", password_long: "ยาวไปหน่อย ใส่ได้ไม่เกิน 128 ตัว", password_weak: "เดาง่ายไปหน่อย ลองให้หลากหลายกว่านี้นะ", password_leaked: "รหัสนี้เคยหลุดจากเว็บอื่นแล้ว ใช้รหัสอื่นปลอดภัยกว่า",
  banned: "บัญชีนี้ถูกระงับจากกระดานอันดับ", too_many: (r) => (r.wait > 90 ? `ลองบ่อยไปหน่อย พักสัก ${Math.ceil(r.wait / 60)} นาทีนะ` : `ลองบ่อยไปหน่อย รอ ${r.wait || 60} วินาทีนะ`),
  paused: "ระบบบัญชีพักปรับปรุงอยู่ เล่นต่อได้ตามปกตินะ", login_first: "เข้าสู่ระบบก่อนนะ", login_again: "เพื่อความปลอดภัย เข้าสู่ระบบอีกครั้งก่อนนะ", offline: "ต่ออินเทอร์เน็ตไม่ได้ ลองอีกครั้งนะ",
};
const say = (e) => { const m = SAY[e.code]; return typeof m === "function" ? m(e) : m || "มีบางอย่างขัดข้อง ลองอีกครั้งนะ"; };
async function api(method, path, body, wait = 15000, keepalive = false) {
  let r, j; const ac = new AbortController(), t = setTimeout(() => ac.abort(), wait); // not AbortSignal.timeout: older phones that run the game don't have it
  try { r = await fetch("/api" + path, { method, keepalive, credentials: "same-origin", headers: body ? { "content-type": "application/json" } : {}, body: body && JSON.stringify(body), signal: ac.signal }); j = await r.json(); } catch (e) { throw { code: "offline" }; } finally { clearTimeout(t); }
  if (r.ok) return j;
  if (j?.error === "login_first") setMe(null);
  throw { ...j, code: j?.error || "offline" };
}
function setMe(m) { me = m; m ? cloudOn(m.tag) : cloudOff(); hooks.change?.(me); }

// Phones often reload the page while the player is away reading the code (Instagram's browser does), so the code step survives that.
const STEP = "pond.login.v1", STEP_MS = 10 * 60000;
function step(v) { // { email, sentAt, open, reset } ; step(null) forgets it. reset: the code is for a new password
  try { if (v === undefined) { const s = JSON.parse(localStorage.getItem(STEP) || "null"); return s && typeof s.email === "string" && Date.now() - s.sentAt < STEP_MS ? s : null; } v ? localStorage.setItem(STEP, JSON.stringify(v)) : localStorage.removeItem(STEP); } catch (e) { /* private mode */ }
  return null;
}

/** call once at start; hooks: change(me), tap(), good(), bad(), cloud (see cloud-save.js; without it nothing is synced) */
export function initAccount(h = {}) {
  hooks = h; if (h.cloud) wireCloud(h.cloud, api); hooks.change?.(null); if (wasIn()) refresh();
  const s = step(); if (!s) return step(null);
  if (s.open) { const back = setInterval(() => { if (document.querySelector("#loading")) return; clearInterval(back); if ((!me || s.reset) && !view) openAccount(); }, 400); }
}
async function refresh() { try { setMe((await api("GET", "/me")).me); } catch (e) { /* no answer yet: again when the network is back or the dialog opens */ } return me; }
window.addEventListener("online", () => { if (!me && wasIn()) refresh(); });
/** null, or { email, name, banned, password } */
export const account = () => me;

// ── online rankings ──
/** which: "day" | "week" | "all" | "challenge" → { rows: [{ rank, name, score, levels, stars, pizzas, seconds, me }], me, total }; throws when offline */
export const getBoard = (which) => api("GET", "/board/" + which, undefined, 6000);

let run = null; // the play the server is timing
/** a level or the daily order begins. kind: "level" (with its number) | "daily" */
export function startPlay(kind, level) { run = me?.name && !me.banned ? api("POST", "/runs", { kind, level }).then((r) => r.id, () => null) : null; }
/** it ends: { stars } for a level, { score, seconds } for the daily order. Never throws; true when it counted */
export async function finishPlay(result) {
  const r = run; run = null; const id = r && (await r); if (!id) return false;
  for (let i = 0; i < 3; i++) {
    try { await api("POST", `/runs/${id}/finish`, result); return true; } catch (e) { if (e.code !== "offline") return false; await new Promise((ok) => setTimeout(ok, 2000 * (i + 1))); }
  }
  return false;
}
/** the level was left half way */
export function dropPlay() { run = null; }

// ── robot check ──
let cfg = null, widget = null, token = "", waiting = [];
async function loadCheck() {
  if (!cfg?.turnstile) cfg = await api("GET", "/config"); if (!cfg.turnstile) throw { code: "offline" };
  if (!window.turnstile) await new Promise((ok, no) => {
    const s = document.createElement("script"); s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.async = true; s.onload = ok; s.onerror = () => { s.remove(); no({ code: "offline" }); }; document.head.append(s);
  });
}
async function mountCheck() {
  token = ""; widget = null; const box = $(".ac-check", root), v = view; if (!box) return;
  try { await loadCheck(); } catch (e) { if (view === v) fault(e); return; }
  if (view !== v || !box.isConnected) return;
  widget = window.turnstile.render(box, {
    sitekey: cfg.turnstile.sitekey, action: cfg.turnstile.action || undefined, appearance: "interaction-only", size: "flexible", language: "th", theme: "light",
    callback: (t) => { token = t; waiting.splice(0).forEach((f) => f(t)); }, "expired-callback": () => { token = ""; }, "error-callback": () => { waiting.splice(0).forEach((f) => f("")); return true; },
  });
}
function unmountCheck() { if (widget !== null) try { window.turnstile?.remove(widget); } catch (e) { /* gone */ } widget = null; token = ""; waiting.splice(0).forEach((f) => f("")); }
/** one pass per request: hand it out, then ask for a fresh one */
async function pass() {
  if (widget === null) await mountCheck();
  const t = token || (await new Promise((ok) => { waiting.push(ok); setTimeout(() => ok(""), 45000); }));
  token = ""; if (!t) throw { code: "not_human" };
  return t;
}
const freshCheck = () => { if (widget !== null) try { window.turnstile.reset(widget); } catch (e) { /* gone */ } };

// ── the dialog ──
const X = '<button class="set-x ac-x" id="ac-x" type="button" aria-label="ปิด · Close"><svg viewBox="0 0 24 24" width="20" height="20"><path d="M6 6l12 12M18 6 6 18" stroke="#6B3E2A" stroke-width="3" stroke-linecap="round"/></svg></button>';
const form = { email: "", sentAt: 0, reset: false, forgot: false }; // reset: the code was asked for to set a new password. forgot: it was right, and the new password comes next
const perk = (img, th) => `<li><img src="assets/img/ui/${img}.webp" alt=""><span>${th}</span></li>`;
const VIEWS = {
  offer: () => ({ title: "เก็บร้านไว้ไหม?", x: false, html: `${face()}<p class="ac-lead">เปิดร้านแล้ว! สร้างบัญชีไว้<br>ร้านของเราจะได้ไม่หาย</p>
    <ul class="ac-perks">${perk("ui-tipjar", "เหรียญกับของแต่งร้านไม่หาย")}${perk("tile-tools", "เล่นต่อได้ทั้งมือถือและคอม")}${perk("tile-rank", "มีชื่อบนกระดานอันดับ")}</ul>
    <button class="btn mint ac-go" type="button" data-to="login">สร้างบัญชีฟรี</button><p class="ac-note">ใช้แค่อีเมล ไม่ต้องตั้งรหัสผ่าน<br>มีบัญชีแล้วก็กดปุ่มนี้ได้เลย</p>
    <button class="tut-link ac-link" id="ac-x" type="button" data-to="risk">ข้ามไปก่อน</button>` }),
  risk: () => ({ title: "ไม่สร้างบัญชีนะ?", x: false, html: `${face(true)}<p class="ac-lead">ร้านจะอยู่ในเครื่องนี้ที่เดียว<br><b class="ac-warn">เซฟอาจหายและกู้คืนไม่ได้</b> ถ้า</p>
    <ul class="ac-risks"><li>ล้างข้อมูลเบราว์เซอร์</li><li>เปลี่ยนเครื่องหรือเบราว์เซอร์</li><li>ไม่ได้เข้ามาเล่นนาน ๆ</li></ul>
    <button class="btn mint ac-go" type="button" data-to="login">สร้างบัญชีดีกว่า</button><button class="btn cream ac-skip" id="ac-x" type="button" data-act="close">เข้าใจแล้ว เล่นเลย</button>
    <p class="ac-note">เปลี่ยนใจทีหลังได้ที่ ตั้งค่า › บัญชีออนไลน์</p>` }),
  login: () => ({ title: offer ? "สร้างบัญชี" : "เข้าสู่ระบบ", html: `<p class="ac-lead">${offer ? "ใส่อีเมลของคุณ<br>เราจะส่งรหัส 6 หลักไปให้ แค่นั้นเอง" : "เซฟร้านไว้เล่นต่อได้ทุกเครื่อง<br>และมีชื่อบนกระดานอันดับ<br>ไม่มีบัญชีก็เล่นได้เหมือนเดิม"}</p>
    <label class="nm-l" for="ac-email">อีเมล</label><input id="ac-email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" maxlength="254" enterkeyhint="send" placeholder="name@example.com">
    <div class="ac-check"></div><div class="nm-err" role="alert"></div><button class="btn mint ac-go" type="submit">ส่งรหัสให้ฉัน</button>
    <button class="tut-link ac-link" type="button" data-to="password">ใช้รหัสผ่านแทน</button>
    <p class="ac-note">อีเมลใช้เข้าสู่ระบบเท่านั้น ไม่โชว์ให้ใครเห็น<br>อายุต่ำกว่า 13 ปี ให้ผู้ปกครองสมัครให้<br><a href="privacy.html" target="_blank" rel="noopener">ความเป็นส่วนตัว</a></p>` }),
  password: () => ({ title: "ใช้รหัสผ่าน", html: `<label class="nm-l" for="ac-email">อีเมล</label><input id="ac-email" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="254" enterkeyhint="next">
    <label class="nm-l" for="ac-pw">รหัสผ่าน</label><input id="ac-pw" type="password" autocomplete="current-password" maxlength="128" enterkeyhint="go">
    <div class="ac-check"></div><div class="nm-err" role="alert"></div><button class="btn mint ac-go" type="submit">เข้าสู่ระบบ</button>
    <div class="ac-two"><button class="tut-link ac-link" type="button" data-to="forgot">ลืมรหัสผ่าน?</button><button class="tut-link ac-link" type="button" data-to="login">ใช้รหัสทางอีเมล</button></div>` }),
  forgot: () => ({ title: "ลืมรหัสผ่าน", html: `<p class="ac-lead">ใส่อีเมลที่ใช้สมัครไว้<br>เราจะส่งรหัส 6 หลักให้ตั้งรหัสผ่านใหม่</p>
    <label class="nm-l" for="ac-email">อีเมล</label><input id="ac-email" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="254" enterkeyhint="send" placeholder="name@example.com">
    <div class="ac-check"></div><div class="nm-err" role="alert"></div><button class="btn mint ac-go" type="submit">ส่งรหัสให้ฉัน</button>
    <button class="tut-link ac-link" type="button" data-to="${me ? "newpw" : "password"}">กลับ</button>` }),
  code: () => ({ title: "ดูอีเมลของคุณ", html: `<p class="ac-lead">${form.reset ? "ถ้าอีเมลนี้มีบัญชี รหัส 6 หลักกำลังไปที่" : "ส่งรหัส 6 หลักไปที่"}<br><b class="ac-to" data-noglue></b></p>
    <input id="ac-code" class="ac-code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*" enterkeyhint="go" aria-label="รหัส 6 หลัก" placeholder="······">
    <div class="nm-err" role="alert"></div><button class="btn mint ac-go" type="submit">ยืนยัน</button>
    <p class="ac-note">ไม่เจอ? ลองดูในจดหมายขยะ<br>${form.reset ? "หรือดูว่าใช้อีเมลนี้สมัครหรือเปล่า<br>" : ""}รหัสใช้ได้ 10 นาที</p><div class="ac-check"></div>
    <div class="ac-two"><button class="tut-link ac-link" type="button" data-act="resend">ส่งรหัสใหม่</button><button class="tut-link ac-link" type="button" data-to="${form.reset ? "forgot" : "login"}">เปลี่ยนอีเมล</button></div>` }),
  name: () => ({ title: me?.name ? "เปลี่ยนชื่อบนกระดาน" : "ตั้งชื่อบนกระดาน", html: `<p class="ac-lead">ชื่อนี้ทุกคนจะเห็นบนกระดานอันดับ<br>อย่าใช้ชื่อจริงหรือเบอร์โทรนะ</p>
    <input id="ac-name" type="text" autocomplete="nickname" autocapitalize="words" spellcheck="false" maxlength="16" enterkeyhint="done" aria-label="ชื่อบนกระดาน" placeholder="Pizza Duck" lang="en">
    <div class="nm-err" role="alert"></div><div class="ac-ideas" data-noglue></div><button class="btn mint ac-go" type="submit">ใช้ชื่อนี้</button>
    <p class="ac-note">ภาษาอังกฤษ 3–16 ตัว${me?.name ? " · เปลี่ยนได้สัปดาห์ละครั้ง" : ""}</p>${me?.name ? "" : '<button class="tut-link ac-link" type="button" data-act="close">ไว้ทีหลัง</button>'}` }),
  home: () => ({ title: "บัญชีของฉัน", html: `<div class="ac-me"><b data-noglue></b><span data-noglue></span><em class="ac-save"></em></div><p class="ac-lead ac-ban hide">${SAY.banned}</p><div class="nm-err" role="alert"></div>
    <div class="ac-list"><button class="btn cream" type="button" data-to="name">${me?.name ? "เปลี่ยนชื่อบนกระดาน" : "ตั้งชื่อบนกระดาน"}</button><button class="btn cream" type="button" data-to="newpw">${me?.password ? "เปลี่ยนรหัสผ่าน" : "ตั้งรหัสผ่าน"}</button><button class="btn mint" type="button" data-act="logout">ออกจากระบบ</button></div>
    <div class="ac-two"><button class="tut-link ac-link" type="button" data-act="everywhere">ออกจากทุกเครื่อง</button><button class="tut-link ac-link" type="button" data-to="bye">ลบบัญชี</button></div>` }),
  newpw: () => ({ title: form.forgot ? "ตั้งรหัสผ่านใหม่" : me?.password ? "เปลี่ยนรหัสผ่าน" : "ตั้งรหัสผ่าน", html: `<p class="ac-lead">${form.forgot ? "ยืนยันอีเมลแล้ว ตั้งรหัสใหม่ได้เลย" : "ถ้าลืม ใช้รหัสทางอีเมลแทนได้เสมอ"}<br>เครื่องอื่นจะต้องเข้าสู่ระบบใหม่</p><input class="ac-hidden" type="email" autocomplete="username" tabindex="-1" aria-hidden="true">
    ${asksOld() ? `<label class="nm-l" for="ac-old">รหัสผ่านเดิม</label><input id="ac-old" type="password" autocomplete="current-password" maxlength="128" enterkeyhint="next"><button class="tut-link ac-link" type="button" data-to="forgot">ลืมรหัสเดิม?</button>` : ""}
    <label class="nm-l" for="ac-pw">รหัสผ่านใหม่ อย่างน้อย 10 ตัว</label><input id="ac-pw" type="password" autocomplete="new-password" maxlength="128" enterkeyhint="done"><label class="ac-peek"><input type="checkbox" id="ac-peek">โชว์รหัสที่พิมพ์</label>
    <div class="nm-err" role="alert"></div><button class="btn mint ac-go" type="submit">บันทึก</button><button class="tut-link ac-link" type="button" data-to="home">กลับ</button>` }),
  bye: () => ({ title: "ลบบัญชี?", html: `<p class="ac-lead">อีเมล เซฟในบัญชี ชื่อบนกระดาน และคะแนนออนไลน์จะถูกลบถาวร กู้คืนไม่ได้<br>เหรียญและด่านในเครื่องนี้ยังอยู่ครบ</p>
    <div class="nm-err" role="alert"></div><div class="nm-btns"><button class="btn cream" type="button" data-to="home">ไม่ลบ</button><button class="btn coral ac-go" type="submit">ลบถาวร</button></div>` }),
};
// Changing a password needs the old one, unless a mailed code was right in the last minutes (the server takes a login of the last 15). Kept for this tab: phones reload the page at any time.
const PROOF = "pond.proof.v1";
function proof(v) { try { if (v === undefined) { const [tag, at] = (sessionStorage.getItem(PROOF) || "").split(" "); return !!me && tag === me.tag && Date.now() - at < 14 * 60000; } v ? sessionStorage.setItem(PROOF, v + " " + Date.now()) : sessionStorage.removeItem(PROOF); } catch (e) { /* private mode: then the old password is asked for */ } return false; }
const asksOld = () => !!me?.password && !proof();
const face = (sad) => { const u = hooks.face?.(sad) || "assets/img/ui/tile-ducks.webp"; return `<div class="ac-face${sad ? " sad" : ""}"><img src="${u}" alt=""></div>`; };
const fault = (e) => { const el = $(".nm-err", root); if (el) el.textContent = typeof e === "string" ? e : say(e); };
let popped = 0;
const CHECKED = ["login", "password", "forgot"]; // the forms with the robot check
function go(v, note) {
  unmountCheck(); view = v; if (v === "home") form.forgot = false; const { title, html, x } = VIEWS[v]();
  const f = $("form", root); f.innerHTML = (x === false ? "" : X) + `<div class="set-ribbon" id="ac-title">${title}</div>` + html; f.classList.remove("in"); void f.offsetWidth; f.classList.add("in"); clearTimeout(popped); popped = setTimeout(() => f.classList.remove("in"), 450); // or it would pop in again each time the phone's keyboard closes
  const email = $("#ac-email", f); if (email) email.value = form.email || me?.email || "";
  if (v === "code") { $(".ac-to", f).textContent = form.email; tick(); }
  if (v === "home") { $(".ac-me b", f).textContent = me?.name || "ยังไม่ตั้งชื่อ"; $(".ac-me span", f).textContent = me?.email || ""; $(".ac-ban", f).classList.toggle("hide", !me?.banned); if (me?.banned) $('[data-to="name"]', f).remove(); }
  if (v === "home") saved();
  if (v === "name" && me?.name) $("#ac-name", f).value = me.name;
  if (v === "newpw") $(".ac-hidden", f).value = me?.email || "";
  if (note) fault(note);
  if (CHECKED.includes(v)) mountCheck();
  if (!matchMedia("(pointer: coarse)").matches) ($("input:not(.ac-hidden)", f) || $(".ac-go", f))?.focus({ preventScroll: true });
}
function saved() { // how the progress is doing, kept fresh while the page is open
  const el = root && $(".ac-save", root); if (!el) return; const { state, at } = cloudState(), t = at ? new Date(at).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }) : "";
  const line = { saved: `เซฟร้านไว้ในบัญชีแล้ว${t ? " · " + t : ""}`, saving: "กำลังเซฟร้าน…", offline: "ยังเซฟขึ้นบัญชีไม่ได้ จะลองใหม่เอง", reload: "เซฟขึ้นบัญชีไม่ได้ ลองเปิดเกมใหม่อีกครั้งนะ", waiting: "มีความคืบหน้าจากเครื่องอื่น จะรวมให้ที่หน้าแรก" }[state] || ""; if (el.textContent !== line) el.textContent = line; setTimeout(saved, 1000);
}
let timer = 0;
function tick() { // the server takes one request per 45 s for an address
  clearTimeout(timer); const b = root && $('[data-act="resend"]', root); if (!b || view !== "code") return;
  const left = Math.ceil((form.sentAt + 46000 - Date.now()) / 1000); b.disabled = left > 0; b.textContent = left > 0 ? `ส่งใหม่ได้ใน ${left} วิ` : "ส่งรหัสใหม่"; if (left > 0) timer = setTimeout(tick, 500);
}
async function work(fn) {
  if (busy) return; busy = true; const f = $("form", root), v = view; f.classList.add("busy"); fault("");
  try { await fn(); } catch (e) {
    if (!root || view !== v) return;
    if (e.code === "login_again") { const back = view; form.email = me?.email || ""; after = () => go(back); form.reset = false; go("login", e); return; }
    if (e.code === "login_first") { go("login", e); return; }
    hooks.bad?.(); fault(e); f.classList.remove("shake"); void f.offsetWidth; f.classList.add("shake");
    if (e.ideas?.length) { const box = $(".ac-ideas", f); box.replaceChildren(...e.ideas.map((n) => { const b = document.createElement("button"); b.type = "button"; b.className = "ac-idea"; b.textContent = n; b.onclick = () => { $("#ac-name", f).value = n; box.replaceChildren(); fault(""); }; return b; })); }
    if (v === "code") { const c = $("#ac-code", f); if (c && (e.code === "bad_code" || e.code === "old_code")) { c.value = ""; c.focus(); } }
  } finally { busy = false; f?.classList.remove("busy"); if (CHECKED.includes(view)) freshCheck(); }
}
async function sendCode() {
  const human = await pass(); await api("POST", "/login/code", { email: form.email, human, reset: form.reset }); form.sentAt = Date.now(); step({ email: form.email, sentAt: form.sentAt, open: true, reset: form.reset });
}
function entered(m, byCode) { step(null); setMe(m); hooks.good?.(); const next = after; after = null; form.forgot = !!byCode && form.reset; form.reset = false; proof(byCode ? m.tag : null); if (form.forgot) go("newpw"); else if (next) next(); else if (!m.name && !m.banned) go("name"); else closeAccount(); }
async function mailMe(reset) { form.reset = reset; form.email = $("#ac-email", root).value.trim(); if (!/^\S+@\S+\.\S+$/.test(form.email)) throw { code: "bad_email" }; await sendCode(); go("code"); }
const SUBMIT = {
  login: () => mailMe(false), forgot: () => mailMe(true),
  password: async () => { form.email = $("#ac-email", root).value.trim(); const password = $("#ac-pw", root).value; if (!/^\S+@\S+\.\S+$/.test(form.email)) throw { code: "bad_email" }; if (!password) throw { code: "bad_login" }; const human = await pass(); entered((await api("POST", "/login/password", { email: form.email, password, human })).me); },
  code: async () => { const code = $("#ac-code", root).value.replace(/\D/g, ""); if (code.length !== 6) throw { code: "bad_code" }; entered((await api("POST", "/login/verify", { email: form.email, code })).me, true); },
  name: async () => { const { name } = await api("PUT", "/me/name", { name: $("#ac-name", root).value }); setMe({ ...me, name }); hooks.good?.(); closeAccount(); },
  newpw: async () => { const password = $("#ac-pw", root).value, old = $("#ac-old", root); if (old && !old.value) throw { code: "bad_current" }; if (password.length < 10) throw { code: "password_short" }; await api("PUT", "/me/password", old ? { current: old.value, password } : { password }); proof(null); setMe({ ...me, password: true }); hooks.good?.(); go("home", "บันทึกแล้ว"); $(".nm-err", root).classList.add("ok"); },
  bye: async () => { await api("DELETE", "/me"); cloudForget(); setMe(null); closeAccount(); },
};
const ACT = {
  close: () => closeAccount(),
  resend: () => work(async () => { $(".ac-check", root).hidden = false; await sendCode(); unmountCheck(); fault("ส่งรหัสใหม่แล้ว"); $(".nm-err", root).classList.add("ok"); tick(); }),
  logout: () => work(async () => { await cloudFlush(); await api("POST", "/logout", {}); setMe(null); closeAccount(); }),
  everywhere: () => work(async () => { await cloudFlush(); await api("POST", "/logout/everywhere", {}); setMe(null); closeAccount(); }),
};
function build() {
  root = document.createElement("div"); root.id = "account"; root.className = "modal hide";
  root.innerHTML = '<form class="nm-card ac-card" role="dialog" aria-modal="true" aria-labelledby="ac-title" novalidate></form>'; document.body.append(root);
  const f = $("form", root);
  f.addEventListener("submit", (e) => { e.preventDefault(); if (SUBMIT[view]) work(SUBMIT[view]); });
  f.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b || busy) return; if (b.classList.contains("ac-x")) return leave(); if (b.dataset.to) { const to = b.dataset.to, em = $("#ac-email", f); if (em) form.email = em.value.trim(); if (to === "login" || to === "forgot") { after = null; step(null); } go(to); } else if (b.dataset.act) ACT[b.dataset.act](); });
  f.addEventListener("pointerdown", (e) => { if (e.target.closest("button")) hooks.tap?.(); });
  f.addEventListener("input", (e) => { if (e.target.id === "ac-peek") { for (const i of ["#ac-old", "#ac-pw"]) if ($(i, f)) $(i, f).type = e.target.checked ? "text" : "password"; return; } const el = $(".nm-err", f); el.textContent = ""; el.classList.remove("ok"); if (e.target.id === "ac-code") { e.target.value = e.target.value.replace(/\D/g, ""); if (e.target.value.length === 6) f.requestSubmit(); } });
  root.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Escape") leave(); }); // the game has its own keys
  root.addEventListener("pointerdown", (e) => e.stopPropagation());
}
let opener = null, onClose = null;
/** the cross, Escape and the phone's Back button. A new player who turns the account down sees once what that means */
const leave = () => (busy ? null : offer && !me && view !== "risk" ? go("risk") : closeAccount());
/** A new shop was just named: an account, or go on without one? done() runs when the player has chosen, at once when there is nothing to ask (logged in, or no server). */
export async function offerAccount(done) {
  if (me || wasIn()) return done();
  if (!cfg?.turnstile) try { cfg = await api("GET", "/config", undefined, 2500); } catch (e) { /* no server */ }
  if (me || view || !cfg?.turnstile) return done();
  try { openAccount(() => { offer = false; done(); }, "home", true); } catch (e) { console.error(e); offer = false; onClose = null; closeAccount(); done(); } // the game goes on whatever happens here
}
/** opens the login, or the account page when logged in (to: straight to one of its steps, like "name"). done() runs when the dialog closes */
export function openAccount(done, to = "home", asking = false) {
  if (!root) build(); onClose = done || null; opener = document.activeElement; after = null; form.reset = form.forgot = false; offer = asking; root.classList.remove("hide");
  const s = step(); if (s && (!me || s.reset)) { form.email = s.email; form.sentAt = s.sentAt; form.reset = !!s.reset; step({ ...s, open: true }); return go("code"); }
  if (asking) return go("offer");
  go(me ? to : "login");
  if (!me && wasIn()) refresh().then((m) => { if (m && view === "login" && !busy) go(to); });
}
export function closeAccount() { if (!root || root.classList.contains("hide")) return; unmountCheck(); clearTimeout(timer); const s = step(); if (s) step(me ? null : { ...s, open: false }); view = ""; root.classList.add("hide"); $("form", root).innerHTML = ""; opener?.focus?.(); const f = onClose; onClose = null; f?.(); }
