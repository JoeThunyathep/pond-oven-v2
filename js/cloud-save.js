// Keeps a logged-in player's progress with the account (server: /api/me/save). The game saves on the device as always and never waits for this.
// Every save on the server has a number (rev). A write says which number it builds on; if another device was first, the server answers with its
// copy and the two are merged (js/cloud-merge.js). What another device did is taken over only on the title or welcome page, never in a level.
import { merge, pack, sane, unpack, same, V } from "./cloud-merge.js?v=20261214r28";
const META = "pond.cloud.v1", STASH = "pond.stash.v1";
const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
const write = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch (e) { /* full or private: we ask the server again next time */ } };

let game = null, api = null, owner = "", M = null, on = false, busy = null, again = false, waiting = false, timer = 0, last = 0, wait = 4000, state = "", at = 0, looked = 0;
/** g: { get(): { save, daily }, fresh: the save of a new game, adopt(save, daily): false when it could not and changed nothing, mark(rev), can(): on the title or welcome page with no dialog open?, restored() }; call: account.js api() */
export function wireCloud(g, call) {
  game = g; api = call;
  const away = () => { if (on && document.visibilityState === "hidden") leave(); else if (on && Date.now() - looked > 60000) sync(true); };
  document.addEventListener("visibilitychange", away); window.addEventListener("pagehide", () => on && leave()); window.addEventListener("online", () => on && sync(true));
}
/** Can this page read the account's save? `ver` is the game's own save version: migrate() would take a newer one for an ancient one and spoil it. */
const readable = (d) => d.v <= V && d.save?.ver === game.get().save.ver && sane(d, game.fresh);
const stuck = () => { cloudOff(); state = "reload"; }; // this page must not touch the account's save
const mine = () => { const { save, daily } = game.get(); return pack(save, daily); };
/** "saved" | "saving" | "offline" | "reload" (this page is too old or its save was refused) | "waiting" (another device's progress comes in on the title page) */
export const cloudState = () => ({ state, at });

/** who: the account's tag from /api/me. The progress on this device belongs to whoever logged in last, or to nobody yet. */
export function cloudOn(who) {
  if (!game || (on && owner === who)) return; on = true; owner = who; M = read(META); if (M?.owner !== who) state = ""; sync(true);
}
/** logged out: the progress stays on the device and stays marked as this account's */
export function cloudOff() { on = false; waiting = false; clearTimeout(timer); state = ""; }
/** the account is gone: the progress on this device belongs to nobody again */
export function cloudForget() { cloudOff(); M = null; write(META, null); game?.mark(null); }
/** the game saved something */
export function cloudTouch() { if (!on || timer || waiting) return; timer = setTimeout(() => { timer = 0; sync(false); }, Math.max(wait, last + 15000 - Date.now())); }
/** the title or welcome page is open: take over what had to wait */
export function cloudReady() { if (on && waiting && game.can()) sync(true); }
/** the game is busy (a level, an open dialog): remember it and look again until it isn't */
let poll = 0;
function hold() { waiting = true; state = "waiting"; clearInterval(poll); poll = setInterval(() => { if (!on || !waiting) clearInterval(poll); else if (!busy) cloudReady(); }, 1500); }
/** before logging out: try to get the last bit across, but don't keep the player waiting */
export const cloudFlush = () => (on ? Promise.race([sync(false), new Promise((ok) => setTimeout(ok, 4000))]) : null);

function agree(rev, data) { M = { owner, rev, base: data, sent: null }; game.mark(rev); write(META, M); state = "saved"; }

function sync(look) {
  if (busy) { again = again || look || "push"; return busy; }
  clearTimeout(timer); timer = 0;
  busy = run(look).catch((e) => { if (e?.code === "login_first") cloudOff(); else if (e?.code === "bad_request") stuck(); else { state = waiting ? "waiting" : "offline"; wait = Math.min(wait * 2, 120000); if (on) timer = setTimeout(() => { timer = 0; sync(true); }, wait); } })
    .finally(() => { busy = null; const a = again; again = false; if (a && on) sync(a === true); });
  return busy;
}

async function run(look) {
  if (M && M.owner && M.owner !== owner) { if (!(await swap())) return; }
  else if (!M) M = { owner, rev: 0, base: null, sent: null };
  for (let i = 0; i < 5 && on; i++) {
    let local = mine();
    const sound = M.rev === 0 || game.get().save.sync === M.rev; // false: another tab or a lost write left this save behind the note about it
    if (look || M.sent || !sound || !M.rev) {
      const c = await api("GET", "/me/save?since=" + (sound && !M.sent ? M.rev : 0)); looked = Date.now(); if (!on) return; at = c.at || at;
      if (c.data && !readable(c.data)) return stuck();
      if (c.data) { // the account has something this device hasn't seen
        local = mine();
        const base = !sound ? null : M.sent && c.trail.includes(M.sent.by) ? M.sent.data : M.base, all = merge(base, local, c.data, pack(game.fresh, null));
        if (!same(all, local)) {
          if (!game.can()) return hold();
          waiting = false; if (!game.adopt(unpack(all, game.get().save), all.daily)) return stuck();
        }
        agree(c.rev, c.data);
      } else if (c.rev && !M.sent) state = "saved";
      else if (!c.rev) M = { ...M, rev: 0, base: null, sent: null };
      look = false; local = mine();
    }
    if (M.rev && same(local, M.base)) { state = "saved"; wait = 4000; return; }
    if (!sane(local, game.fresh)) return stuck();
    state = "saving"; const r = await put(local, false); if (!on) return;
    last = Date.now(); wait = 4000;
    if (r.ok) { at = r.at; agree(r.rev, local); if (same(mine(), local)) return; cloudTouch(); return; }
    M = { ...M, sent: null }; look = true; // another device was first
  }
}
async function put(data, keep) {
  const by = crypto.randomUUID?.() || String(Math.random()).slice(2); M = { ...M, sent: { by, data } }; write(META, M);
  return api("PUT", "/me/save", { rev: M.rev, by, data }, 15000, keep);
}
/** the page is closing: one last write. Its answer may never arrive, so `sent` remembers it until the next visit finds out */
function leave() {
  if (busy || waiting || !M || M.owner !== owner || M.sent || (M.rev && game.get().save.sync !== M.rev)) return; const local = mine(); if ((M.rev && same(local, M.base)) || !sane(local, game.fresh)) return;
  clearTimeout(timer); timer = 0; busy = put(local, true).then((r) => { if (r.ok) { at = r.at; agree(r.rev, local); } else M = { ...M, sent: null }; }, () => {}).finally(() => { busy = null; again = false; if (on) cloudTouch(); });
}
/** someone else logged in on this device: put the last player's progress aside and open theirs */
async function swap() {
  if (!game.can()) { hold(); return false; }
  const c = await api("GET", "/me/save?since=0"); if (!on) return false; if (c.data && !readable(c.data)) { stuck(); return false; } if (!game.can()) { hold(); return false; }
  waiting = false; const all = read(STASH) || {}, old = game.get(), back = all[owner], synced = (e) => e.meta?.base && same(pack(e.save, e.daily), e.meta.base); all[M.owner] = { save: old.save, daily: old.daily, meta: M, at: Date.now() };
  write(STASH, Object.fromEntries(Object.entries(all).sort((a, b) => b[1].at - a[1].at).filter(([who, e], i) => i < 4 || who === owner || !synced(e)))); // an old one may go only when its account has it all
  if (!same(read(STASH)?.[M.owner], JSON.parse(JSON.stringify(all[M.owner])))) { stuck(); return false; } // no room: then the last player's shop stays where it is
  if (back) { if (!game.adopt(unpack(pack(back.save, back.daily), old.save), back.daily)) { stuck(); return false; } M = back.meta; game.mark(back.save.sync); } else { if (!game.adopt(c.data ? unpack(c.data, old.save) : null, c.data?.daily || null)) { stuck(); return false; } M = { owner, rev: 0, base: null, sent: null }; if (c.data) agree(c.rev, c.data); else game.mark(null); }
  write(META, M); const left = read(STASH) || {}; delete left[owner]; write(STASH, left); return true; // only now is the copy of this player's shop no longer needed
}
