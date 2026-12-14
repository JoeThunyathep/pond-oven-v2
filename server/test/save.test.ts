import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_SAVE } from "../src/saves";
import { env, forget, someone, stubNet, Visitor } from "./kit";
beforeEach(async () => { stubNet(); await forget(); });
const data = (coins: number) => ({ v: 1, save: { coins }, daily: {} }), by = () => crypto.randomUUID();

describe("/me/save", () => {
  it("needs a login, belongs to one account and goes with it", async () => {
    const a = new Visitor(), b = new Visitor(); expect((await a.call("GET", "/me/save")).status).toBe(401); expect((await a.call("PUT", "/me/save", { rev: 0, by: by(), data: data(1) })).status).toBe(401);
    await a.login(someone()); await b.login(someone()); expect((await a.call("GET", "/me/save")).json).toEqual({ rev: 0 });
    await a.call("PUT", "/me/save", { rev: 0, by: by(), data: data(7) });
    expect((await b.call("GET", "/me/save")).json).toEqual({ rev: 0 }); expect((await a.call("GET", "/me/save")).json).toMatchObject({ rev: 1, data: data(7) });
    expect(Object.keys((await a.call("GET", "/me/save?since=1")).json).sort()).toEqual(["at", "rev"]);
    await a.call("DELETE", "/me"); expect((await env.DB.prepare(`select count(*) as n from save where user_id not in (select id from "user")`).first<{ n: number }>())!.n).toBe(0);
  });
  it("lets one of several writes on the same number win, and remembers who wrote", async () => {
    const a = new Visitor(); await a.login(someone()); const ids = [by(), by(), by()];
    expect((await Promise.all(ids.map((id, i) => a.call("PUT", "/me/save", { rev: 0, by: id, data: data(i) })))).filter((r) => r.json.ok).length).toBe(1);
    expect((await Promise.all(ids.map((id, i) => a.call("PUT", "/me/save", { rev: 1, by: id, data: data(i) })))).filter((r) => r.json.ok).length).toBe(1);
    const last = by(); for (let r = 2; r < 15; r++) expect((await a.call("PUT", "/me/save", { rev: r, by: r === 14 ? last : by(), data: data(r) })).json).toMatchObject({ ok: true, rev: r + 1 });
    const s = (await a.call("GET", "/me/save")).json; expect(s.trail[0]).toBe(last); expect(s.trail.length).toBe(10);
  });
  it("refuses what isn't a save", async () => {
    const a = new Visitor(); await a.login(someone());
    for (const b of [{}, { rev: 0, by: by(), data: [] }, { rev: -1, by: by(), data: data(1) }, { rev: 0, by: "x", data: data(1) }, { rev: 0, by: by(), data: { v: 1, save: [], daily: {} } }, { rev: "0", by: by(), data: data(1) }]) expect((await a.call("PUT", "/me/save", b)).status).toBe(400);
    expect((await a.call("PUT", "/me/save", { rev: 0, by: by(), data: { v: 1, save: { x: "x".repeat(MAX_SAVE) }, daily: {} } })).status).toBe(413);
    expect((await a.call("PUT", "/me/save", { rev: 0, by: by(), data: { v: 1, save: { x: "ก".repeat(10000) }, daily: {} } })).json.ok).toBe(true);
  });
});

// The real engine (js/cloud-save.js) on several devices against the real server code. One device acts at a time; answers get lost on purpose.
type Dev = { store: Map<string, string>; mod: any; save: Record<string, any>; ev: Record<string, (() => void)[]>; v: Visitor; scene: string; lose: boolean; drop?: boolean; full?: boolean; offline: boolean };
const START = { ver: "5c", coins: 0, served: 0, met: {}, days: {}, best: {}, owned: {}, names: { chef: "c", shop: "s", asked: false } };
let cur: Dev;
async function boot(d: Dev) { // a page load: new module state, the save comes from the device
  cur = d; d.ev = {}; vi.resetModules(); d.save = JSON.parse(d.store.get("save") || JSON.stringify(START)); d.mod = await import("../../js/cloud-save.js" as string);
  const keep = () => d.store.set("save", JSON.stringify(d.save));
  d.mod.wireCloud({ fresh: START, get: () => ({ save: d.save, daily: {} }), adopt: (s: any) => { if (s?.explode) return false; d.save = structuredClone(s || START); keep(); return true; }, can: () => d.scene === "title", mark: (r: number | null) => { if (r == null) delete d.save.sync; else d.save.sync = r; keep(); } },
    async (m: string, p: string, b?: unknown) => { if (d.offline || (d.drop && m === "PUT")) { d.drop = false; throw { code: "offline" }; } const r = await d.v.call(m, p, b); if (d.lose && m === "PUT") { d.lose = false; throw { code: "offline" }; } if (r.status !== 200) throw { code: r.json.error }; return r.json; });
}
const device = (v: Visitor): Dev => ({ store: new Map(), v, scene: "title", lose: false, offline: false, ev: {}, save: {}, mod: null });
const use = (d: Dev) => { cur = d; }, keep = (d: Dev) => d.store.set("save", JSON.stringify(d.save));
const settle = async (d: Dev) => { use(d); await d.mod.cloudFlush(); await new Promise((r) => setTimeout(r, 5)); };
const look = async (d: Dev) => { use(d); d.ev.online?.forEach((f) => f()); await settle(d); await settle(d); };
const stored = async (v: Visitor) => (await v.call("GET", "/me/save")).json.data.save;

describe("the emergency switch", () => {
  afterEach(() => { env.PAUSE = ""; });
  it("stops only what it names", async () => {
    const a = new Visitor(), email = someone(); await a.login(email); const st = async () => [(await a.call("GET", "/me")).status, (await a.call("GET", "/me/save")).status, (await a.call("GET", "/board/all")).status, (await a.call("POST", "/login/verify", { email, code: "1" })).status];
    expect(await st()).toEqual([200, 200, 200, 400]); env.PAUSE = "save"; expect(await st()).toEqual([200, 503, 200, 400]); env.PAUSE = "login"; expect(await st()).toEqual([200, 200, 200, 503]); env.PAUSE = "all"; expect(await st()).toEqual([503, 503, 503, 503]);
  });
});

describe("the sync engine", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", { getItem: (k: string) => cur.store.get(k) ?? null, setItem: (k: string, v: string) => { if (cur.full && k.includes("stash")) throw new Error("QuotaExceededError"); cur.store.set(k, v); }, removeItem: (k: string) => cur.store.delete(k) });
    const on = (e: string, f: () => void) => (cur.ev[e] ||= []).push(f);
    vi.stubGlobal("document", { visibilityState: "visible", addEventListener: on }); vi.stubGlobal("window", { addEventListener: on });
  });
  afterEach(() => vi.unstubAllGlobals());
  const account = async (n: number) => { const email = someone(), vs: Visitor[] = []; for (let i = 0; i < n; i++) { const v = new Visitor(); await forget(); await v.login(email); vs.push(v); } return { vs, tag: (await vs[0].call("GET", "/me")).json.me.tag as string }; };
  const login = async (d: Dev, tag: string) => { await boot(d); use(d); d.mod.cloudOn(tag); await settle(d); await settle(d); };

  it("brings the shop to an empty device, also after the first one was wiped", async () => {
    const { vs, tag } = await account(2), a = device(vs[0]), b = device(vs[1]);
    a.store.set("save", JSON.stringify({ ...START, coins: 120, days: { 1: 3 }, owned: { cat: true } })); await login(a, tag);
    await login(b, tag); expect(b.save).toMatchObject({ coins: 120, days: { 1: 3 }, owned: { cat: true } });
    a.store.clear(); await login(a, tag); expect(a.save).toMatchObject({ coins: 120, days: { 1: 3 } });
  });
  it("waits with another device's progress until the title page", async () => {
    const { vs, tag } = await account(2), a = device(vs[0]), b = device(vs[1]); await login(a, tag); await login(b, tag);
    a.save.coins += 50; keep(a); await settle(a);
    b.scene = "cheese"; b.save.days = { 2: 1 }; keep(b); await look(b); expect(b.save.coins).toBe(0); expect(b.mod.cloudState().state).toBe("waiting");
    b.scene = "title"; use(b); b.mod.cloudReady(); await settle(b); await settle(b); expect(b.save).toMatchObject({ coins: 50, days: { 2: 1 } }); expect(await stored(vs[0])).toMatchObject({ coins: 50, days: { 2: 1 } });
  });
  it("doesn't count twice when an answer is lost, or after logging out and in", async () => {
    const { vs, tag } = await account(1), a = device(vs[0]); await login(a, tag);
    a.save.coins = 100; keep(a); a.lose = true; await settle(a); a.save.coins += 5; keep(a); await boot(a); use(a); a.mod.cloudOn(tag); await settle(a); await settle(a);
    expect(a.save.coins).toBe(105); expect((await stored(vs[0])).coins).toBe(105);
    for (let i = 0; i < 3; i++) { use(a); a.mod.cloudOff(); a.mod.cloudOn(tag); await settle(a); await settle(a); } expect((await stored(vs[0])).coins).toBe(105);
  });
  it("counts right when the network dies between taking over and writing back", async () => {
    const { vs, tag } = await account(2), a = device(vs[0]), b = device(vs[1]); await login(a, tag); await login(b, tag);
    b.save.coins += 50; keep(b); await settle(b); a.save.coins += 10; keep(a); a.drop = true; await look(a); await look(a); await look(b); await look(a);
    expect([a.save.coins, b.save.coins, (await stored(vs[0])).coins]).toEqual([60, 60, 60]);
  });
  it("leaves the account alone when its save is from another version of the game", async () => {
    const { vs, tag } = await account(2), a = device(vs[0]), b = device(vs[1]); await login(b, tag); // an old tab
    a.store.set("save", JSON.stringify({ ...START, ver: "6", coins: 900 })); await forget(); const r = (await vs[0].call("GET", "/me/save")).json.rev;
    await vs[0].call("PUT", "/me/save", { rev: r, by: by(), data: { v: 1, save: { ...START, ver: "6", coins: 900 }, daily: {} } });
    b.save.coins = 5; keep(b); await look(b); expect(b.save).toMatchObject({ ver: "5c", coins: 5 }); expect(b.mod.cloudState().state).toBe("reload"); expect(await stored(vs[0])).toMatchObject({ ver: "6", coins: 900 });
  });
  it("takes over nothing broken, and sends nothing broken", async () => {
    for (const bad of [{ coins: -5 }, { coins: "9" }, { coins: 1e12 }, { days: { 1: 9 } }, { days: [] }, { owned: { a: "x" } }, { names: "x" }, { met: { na: null } }, { explode: true }]) {
      const { vs, tag } = await account(2), b = device(vs[1]); await vs[0].call("PUT", "/me/save", { rev: 0, by: by(), data: { v: 1, save: { ...START, ...bad }, daily: {} } });
      b.store.set("save", JSON.stringify({ ...START, coins: 33, days: { 1: 2 } })); await login(b, tag); expect([bad, b.save.coins, b.save.days, b.mod.cloudState().state]).toEqual([bad, 33, { 1: 2 }, "reload"]);
    }
    const { vs, tag } = await account(1), a = device(vs[0]); await login(a, tag); a.save.coins = 12; keep(a); await settle(a); a.save.coins = NaN; keep(a); await settle(a); expect((await stored(vs[0])).coins).toBe(12);
  });
  it("keeps two people on one device apart", async () => {
    const x = await account(1), y = await account(1), d = device(x.vs[0]); d.store.set("save", JSON.stringify({ ...START, coins: 300 })); await login(d, x.tag);
    d.offline = true; d.save.coins = 310; keep(d); await settle(d); d.offline = false; use(d); d.mod.cloudOff(); // the last 10 never reached the account
    d.v = y.vs[0]; await login(d, y.tag); expect(d.save.coins).toBe(0); d.save.coins = 7; keep(d); await settle(d); use(d); d.mod.cloudOff();
    d.v = x.vs[0]; await login(d, x.tag); expect(d.save.coins).toBe(310); expect((await stored(x.vs[0])).coins).toBe(310); expect((await stored(y.vs[0])).coins).toBe(7);
  });
  it("doesn't swap players when the last one's shop can't be put aside", async () => {
    const x = await account(1), y = await account(1), d = device(x.vs[0]); d.store.set("save", JSON.stringify({ ...START, coins: 300 })); await login(d, x.tag); use(d); d.mod.cloudOff();
    await y.vs[0].call("PUT", "/me/save", { rev: 0, by: by(), data: { v: 1, save: { ...START, coins: 8 }, daily: {} } });
    d.v = y.vs[0]; d.full = true; await login(d, y.tag); expect(d.save.coins).toBe(300); expect(d.mod.cloudState().state).toBe("reload"); expect((await stored(y.vs[0])).coins).toBe(8);
    d.full = false; await login(d, y.tag); expect(d.save.coins).toBe(8); use(d); d.mod.cloudOff(); d.v = x.vs[0]; await login(d, x.tag); expect(d.save.coins).toBe(300);
  });
  it("goes on when the server was switched off for a while", async () => {
    const { vs, tag } = await account(1), a = device(vs[0]); await login(a, tag); env.PAUSE = "save"; a.save.coins = 40; keep(a); await settle(a); expect(a.mod.cloudState().state).toBe("offline"); expect(a.save.coins).toBe(40);
    env.PAUSE = ""; await look(a); expect((await stored(vs[0])).coins).toBe(40);
  });
  it("doesn't lose coins to a second tab that slept", async () => {
    const { vs, tag } = await account(1), a = device(vs[0]), t = device(vs[0]); t.store = a.store; await login(a, tag); await login(t, tag);
    a.save.coins = 200; keep(a); await settle(a); t.save.days = { 1: 1 }; keep(t); // the old tab writes its stale copy over the device's
    await login(a, tag); expect((await stored(vs[0]))).toMatchObject({ coins: 200, days: { 1: 1 } });
  });
  it("adds up right over random play on three devices with lost answers, reloads and dead networks", { timeout: 60000 }, async () => {
    let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let round = 0; round < 3; round++) {
      const { vs, tag } = await account(3), ds = vs.map(device); for (const d of ds) await login(d, tag); let coins = 0, served = 0; const days: Record<string, number> = {};
      for (let i = 0; i < 60; i++) {
        const d = ds[Math.floor(R() * 3)], r = R(); use(d); if (i % 20 === 0) await forget();
        if (r < 0.5) { const n = 1 + Math.floor(R() * 30), l = 1 + Math.floor(R() * 9), s = 1 + Math.floor(R() * 3); d.save.coins += n; coins += n; d.save.served++; served++; d.save.days[l] = Math.max(d.save.days[l] || 0, s); days[l] = Math.max(days[l] || 0, s); keep(d); }
        else if (r < 0.75) { d.lose = R() < 0.3; d.drop = !d.lose && R() < 0.4; await settle(d); } else if (r < 0.85) { d.offline = !d.offline; } else if (r < 0.93) { d.scene = d.scene === "title" ? "oven" : "title"; if (d.scene === "title") { d.mod.cloudReady(); await settle(d); } } else { d.scene = "title"; await boot(d); use(d); d.mod.cloudOn(tag); await settle(d); }
      }
      await forget(); for (const d of [...ds, ...ds]) { d.offline = d.lose = d.drop = false; d.scene = "title"; await boot(d); use(d); d.mod.cloudOn(tag); await settle(d); await settle(d); }
      for (const d of ds) expect({ coins: d.save.coins, served: d.save.served, days: d.save.days }).toEqual({ coins, served, days }); expect(await stored(vs[0])).toMatchObject({ coins, served, days });
    }
  });
});
