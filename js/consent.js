// Privacy and cookies: told once, in a few words, before the first play (and once to players from before this page), and kept in Settings.
// The game stores only what it needs to run, so there is nothing to switch off; the only thing this file keeps is when the player agreed, to which text.
// It stays on this device and never goes to an account. A new text in privacy.html that changes what is stored: raise POLICY, and everyone is asked again.
export const POLICY = "2026-12-14";
const KEY = "pond.consent.v1", $ = (s, r = document) => r.querySelector(s);
let said = null, root = null, A = null, timer = 0, opener = null;
/** when this player agreed to the present text (ms), or 0 */
export function agreedAt() { if (said) return said; try { const c = JSON.parse(localStorage.getItem(KEY) || "null"); return c?.v === POLICY && Number.isFinite(c.at) ? c.at : 0; } catch (e) { return 0; } }
const day = (o) => new Date(agreedAt()).toLocaleDateString("th-TH", o);

const COOKIE = `<svg class="cs-cookie" viewBox="0 0 64 64" aria-hidden="true"><path d="M33 5c2 6 6 8 11 7 0 6 4 10 12 10 3 4 4 8 3 13-2 14-14 24-28 23C16 57 5 46 6 31 7 17 18 6 33 5Z" fill="#e2a558" stroke="#8a5326" stroke-width="3" stroke-linejoin="round"/><path d="M13 36c2 9 9 15 18 16" fill="none" stroke="#f5cd8d" stroke-width="3.2" stroke-linecap="round"/><g fill="#6b3a1e"><ellipse cx="24" cy="21" rx="4.2" ry="3.6"/><ellipse cx="39" cy="28" rx="4" ry="4.4"/><ellipse cx="23" cy="37" rx="4.4" ry="4"/><ellipse cx="38" cy="45" rx="4.2" ry="3.5"/><circle cx="50" cy="36" r="2.6"/><circle cx="31" cy="30" r="1.9"/></g></svg>`;
const row = (img, th) => `<li><img src="assets/img/ui/${img}.webp" alt=""><span>${th}</span></li>`;
const TEXT = `<ul class="ac-perks">${row("ui-tipjar", "ร้าน คะแนน การตั้งค่า และบันทึกการเล่น อยู่ในเครื่องนี้")}${row("ui-lock", "ถ้าเข้าสู่ระบบ เราเก็บเซฟบน Cloudflare ด้วย ใช้แค่คุกกี้ที่จำเป็น")}${row("ico-duck", "ไม่มีโฆษณา ไม่มีการติดตาม")}</ul>`;
const LINK = `<a class="tut-link ac-link" href="privacy.html" target="_blank" rel="noopener">อ่านนโยบายทั้งหมด · Full policy</a>`;

function open(asking) {
  if (!root) { root = document.createElement("div"); root.id = "consent"; root.className = "modal hide"; document.body.append(root);
    root.addEventListener("pointerdown", (e) => e.stopPropagation());
    addEventListener("keydown", (e) => { if (root.classList.contains("hide")) return; e.stopImmediatePropagation(); if (!root.contains(e.target)) { e.preventDefault(); $(".ac-go", root).focus(); } else if (e.key === "Escape" && !$("#cs-yes", root)) close(); }, true); } // the page behind has keys of its own
  opener = document.activeElement;
  root.innerHTML = `<div class="nm-card ac-card in" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="cs-title"><div class="set-ribbon" id="cs-title">${asking ? "คุกกี้กับเป็ด" : "ความเป็นส่วนตัว"}</div>
    <div class="cs-art"><img src="assets/img/ui/tile-ducks.webp" alt="">${COOKIE}</div>
    <p class="ac-lead">${asking ? "ก่อนเปิดร้าน ขอเล่าให้ฟังนิดนึงนะ" : agreedAt() ? `ยอมรับเมื่อ ${day({ day: "numeric", month: "long", year: "numeric" })}` : "เกมเก็บอะไรไว้บ้าง"}</p>${TEXT}
    ${asking ? `<button class="btn mint ac-go" id="cs-yes" type="button">ตกลง ยอมรับ · I agree</button>${LINK}<p class="ac-note"><span lang="en">Your shop is saved on this device. If you log in, we also keep it in our database at Cloudflare and use only necessary cookies. No ads or tracking.</span><br>อายุต่ำกว่า 13 ปี ให้ผู้ปกครองช่วยกดนะ</p>`
    : `<button class="btn mint ac-go" id="cs-x" type="button">ปิด</button>${LINK}<div class="ac-two"><button class="tut-link ac-link" id="cs-log" type="button">ลบบันทึกการเล่น</button>${A.account() ? '<button class="tut-link ac-link" id="cs-bye" type="button">ลบบัญชี</button>' : ""}</div>`}</div>`;
  const on = (q, f) => $(q, root)?.addEventListener("click", (e) => { e.stopPropagation(); A.tap?.(); f(e.currentTarget); });
  on("#cs-yes", () => { said = Date.now(); try { localStorage.setItem(KEY, JSON.stringify({ v: POLICY, at: said })); } catch (e) { /* private mode: for this visit */ } clearInterval(timer); label(); close(); });
  on("#cs-x", close);
  on("#cs-log", (b) => { if (b.dataset.sure) { A.clearLog(); b.textContent = "ลบแล้ว"; b.disabled = true; } else { b.dataset.sure = 1; b.textContent = "แตะอีกครั้งเพื่อลบ"; setTimeout(() => { if (!b.disabled) { delete b.dataset.sure; b.textContent = "ลบบันทึกการเล่น"; } }, 3000); } });
  on("#cs-bye", () => { close(); A.leaveAccount(); });
  root.classList.remove("hide"); $(".ac-card", root).focus({ preventScroll: true });
}
function close() { root.classList.add("hide"); if (opener?.isConnected) opener.focus?.({ preventScroll: true }); }
function label() { const b = $("#btn-privacy b"); if (b) b.textContent = agreedAt() ? "ยอมรับ " + day({ day: "numeric", month: "short" }) : "ดูรายละเอียด"; }

/** a: { calm(): on the title or welcome page with nothing open, quiet: the checks don't want to be asked, account(), leaveAccount(), clearLog(), tap() } */
export function initConsent(a) {
  A = a; label(); $("#btn-privacy")?.addEventListener("click", (e) => { e.stopPropagation(); A.tap?.(); open(false); });
  if (agreedAt() || a.quiet) return;
  timer = setInterval(() => { if (a.calm()) open(true); }, 400); // also when the phone's Back button closed it without an answer
}
