// What goes to the account, and how two devices' progress becomes one. Pure functions: server/test/merge.test.ts checks them.
// Three saves meet: `base` (what both sides last agreed on, or null), `mine` (this device) and `theirs` (the account).
export const V = 1; // shape of { v, save, daily }; a client never touches data from a newer shape
const DEVICE = ["vol", "muted", "music", "haptics", "reduceMotion", "sync"]; // belongs to the device, never uploaded
const COUNT = ["coins", "served", "bonusStars", "xp"]; // went up by 5 here and down by 2 there: both happened
const COUNTS = ["met"]; // the same, one per key
const BEST = ["days", "best", "paid", "done", "rewardSeen"]; // per key, the better one; nothing is ever lost
const ONCE = ["unlockSeen", "crispTip", "chefHi", "welcomed"]; // true stays true
const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const keys = (...os) => [...new Set(os.flatMap((o) => (isObj(o) ? Object.keys(o) : [])))].filter((k) => k !== "__proto__" && k !== "constructor");
const num = (v) => (Number.isFinite(v) ? v : v === true ? 1 : 0);
/** same content, whatever the key order */
export const same = (a, b) => canon(a) === canon(b);
const canon = (v) => JSON.stringify(v, (k, x) => (isObj(x) ? Object.fromEntries(Object.keys(x).sort().map((q) => [q, x[q]])) : x)) ?? "";

/** the newest n dates (or months) of a daily list: the game shows this month only, and the save must not grow for ever */
const newest = (o, n) => Object.fromEntries(Object.entries(o || {}).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, n));
/** the part of this device's progress that belongs to the account. The booth's nicknames stay here: they are other people's. */
export function pack(save, daily) {
  const s = {}; for (const k in save) if (!DEVICE.includes(k)) s[k] = save[k];
  return JSON.parse(JSON.stringify({ v: V, save: s, daily: { stamps: newest(daily?.stamps, 93), awards: newest(daily?.awards, 18), best: newest(daily?.best, 31) } }));
}
/** the account's save on this device: everything from the account, the device's own settings from here */
export function unpack(data, save) { const s = { ...data.save }; for (const k of DEVICE) { delete s[k]; if (save && k in save) s[k] = save[k]; } return s; }

/** Is this a save the game can use? Types as in a new game, numbers in range. Anything else is neither taken over nor sent. */
export function sane(data, fresh) {
  if (!isObj(data) || !isObj(data.save) || !isObj(data.daily)) return false;
  const s = data.save, whole = (v, hi) => Number.isInteger(v) && v >= 0 && v <= hi, all = (o, f) => o === undefined || (isObj(o) && Object.values(o).every(f));
  for (const k in fresh) { // null in a new game means "nothing yet": any plain value may come later
    const d = fresh[k], v = s[k]; if (DEVICE.includes(k) || d === null || d === undefined || v === undefined) continue;
    if (isObj(d) ? !isObj(v) : typeof v !== typeof d) return false;
  }
  return COUNT.every((k) => s[k] === undefined || whole(s[k], 1e9)) && all(s.met, (v) => whole(v, 1e9)) && all(s.days, (v) => whole(v, 3)) && all(s.best, (v) => Number.isFinite(v) && v >= 0 && v < 1e6)
    && all(s.paid, (v) => Number.isFinite(v) && v >= 0 && v < 1e6) && all(s.owned, (v) => v === true || whole(v, 3)) && all(s.names, (v) => typeof v === "boolean" || (typeof v === "string" && v.length <= 80))
    && (s.quests == null || (isObj(s.quests) && (s.quests.list === undefined || Array.isArray(s.quests.list)))) && all(data.daily.stamps, () => true) && all(data.daily.awards, () => true) && all(data.daily.best, (v) => isObj(v) && Number.isFinite(v.score) && Number.isFinite(v.seconds));
}

const count = (b, m, t) => Math.max(0, b === undefined ? Math.max(num(m), num(t)) : num(t) + num(m) - num(b));
const better = (m, t) => (m === undefined ? t : t === undefined ? m : num(t) > num(m) ? t : m);
const each = (f, b, m, t) => Object.fromEntries(keys(m, t).map((k) => [k, f(b?.[k], m?.[k], t?.[k])]));
const choiceIsTheirs = (hasBase, b, m, t) => t !== undefined && (m === undefined || (hasBase ? same(m, b) : !(b !== undefined && same(t, b))));
/** a choice (hat, name, look): this device's if it was changed here, else the account's. On a first meeting (no base) `b` is the game's default:
 *  the account's choice stands, unless the account never made one */
const choice = (hasBase, b, m, t) => (choiceIsTheirs(hasBase, b, m, t) ? t : m);

function quests(b, m, t) {
  if (!m || !t) return m || t;
  if (m.date !== t.date) return String(m.date || "") > String(t.date || "") ? m : t;
  if (!same(m.list?.map((q) => q.id), t.list?.map((q) => q.id))) return t;
  return { ...t, credit: Object.fromEntries(keys(m.credit, t.credit).map((q) => [q, each((_, x, y) => better(x, y), null, m.credit?.[q], t.credit?.[q])])), streak: each((_, x, y) => better(x, y), null, m.streak, t.streak),
    claimed: { ...t.claimed, ...m.claimed }, chest: !!(m.chest || t.chest), dayStars: Math.max(num(m.dayStars), num(t.dayStars)) };
}

/** fresh: the save of a brand-new game, to tell a choice from a default */
export function merge(base, mine, theirs, fresh = null) {
  const has = !!base, b = (base || fresh)?.save || {}, m = mine.save, t = theirs.save, s = {};
  for (const k of keys(m, t)) {
    if (COUNT.includes(k)) s[k] = count(has ? num(b[k]) : undefined, m[k], t[k]);
    else if (COUNTS.includes(k)) s[k] = each((x, y, z) => count(has ? num(x) : undefined, y, z), b[k], m[k], t[k]);
    else if (BEST.includes(k)) s[k] = each((_, y, z) => better(y, z), null, m[k], t[k]);
    else if (ONCE.includes(k)) s[k] = !!(m[k] || t[k]);
    else if (k === "owned") { // the higher tier; a thing the game took back (and refunded) on either side stays gone
      s[k] = {}; for (const id of keys(m[k], t[k])) if (!(has && b[k]?.[id] && (!m[k]?.[id] || !t[k]?.[id]))) s[k][id] = better(m[k]?.[id], t[k]?.[id]);
    } else if (k === "quests") s[k] = quests(b[k], m[k], t[k]);
    else if (k === "names") { s[k] = each((x, y, z) => choice(has, x, y, z), b[k], m[k], t[k]); s[k].asked = !!(m[k]?.asked || t[k]?.asked); }
    else if (k === "tut") s[k] = { ...t[k], seen: { ...t[k]?.seen, ...m[k]?.seen }, off: !!(m[k]?.off || t[k]?.off) };
    else if (k === "decorOff") { // a set: an item is off or it isn't listed
      s[k] = {}; for (const id of keys(m[k], t[k])) if (has && !!m[k]?.[id] !== !!b[k]?.[id] ? m[k]?.[id] : t[k]?.[id]) s[k][id] = m[k]?.[id] || t[k]?.[id];
    } else s[k] = choice(has, b[k], m[k], t[k]); // hat, plate, decorEq, corner, ver and whatever comes later
  }
  // The character and the outfit belong together (changing one can change the other's hair): both from the same side.
  const duo = (o) => (o.hero === undefined && o.look === undefined ? undefined : { hero: o.hero, look: o.look }); if (!choiceIsTheirs(has, duo(b), duo(m), duo(t))) { s.hero = m.hero; s.look = m.look; } else { s.hero = t.hero; s.look = t.look; }
  const dm = mine.daily || {}, dt = theirs.daily || {}, finer = (x, y) => (!x ? y : !y ? x : y.score > x.score || (y.score === x.score && y.seconds < x.seconds) ? y : x);
  return JSON.parse(JSON.stringify({ v: V, save: s, daily: { stamps: newest({ ...dt.stamps, ...dm.stamps }, 93), awards: newest({ ...dt.awards, ...dm.awards }, 18), best: newest(each((_, x, y) => finer(x, y), null, dm.best, dt.best), 31) } }));
}
