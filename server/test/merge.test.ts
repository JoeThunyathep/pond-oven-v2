import { describe, expect, it } from "vitest";
// @ts-expect-error the game's own file, plain JS
import { merge, pack, same, sane, unpack } from "../../js/cloud-merge.js";
type S = Record<string, any>;
const fresh = (x: S = {}) => ({ coins: 0, served: 0, met: {}, days: {}, best: {}, owned: {}, done: {}, paid: {}, decorOff: {}, hat: "hat-classic", look: { hair: "bob", skin: 1 }, names: { chef: "เชฟปิ๊ง", shop: "ร้านพิซซ่าริมบึง", asked: false }, tut: { seen: {}, off: false }, vol: 0.45, muted: false, ...x });
const P = (x: S = {}, daily: S = {}) => pack(fresh(x), daily);

describe("merge", () => {
  it("keeps device settings and the booth's nicknames on the device", () => {
    const p = P({ muted: true, sync: 4 }, { stamps: { a: true }, booth: { "2026-12-14": [{ name: "Ann" }] } });
    expect(JSON.stringify(p)).not.toMatch(/muted|vol|sync|Ann|booth/);
    expect(unpack(p, { vol: 0.9, muted: true, sync: 7 })).toMatchObject({ vol: 0.9, muted: true, sync: 7 });
  });
  it("adds up what both devices did since they last agreed", () => {
    const base = P({ coins: 100, served: 10, met: { na: 3 } });
    const r = merge(base, P({ coins: 40, served: 12, met: { na: 4, foo: 1 }, owned: { "hat-sage": 1 } }), P({ coins: 170, served: 13, met: { na: 5 } })).save;
    expect(r).toMatchObject({ coins: 110, served: 15, met: { na: 6, foo: 1 }, owned: { "hat-sage": 1 } });
  });
  it("never goes below zero, and never adds a guest's coins on top of the account's", () => {
    expect(merge(P({ coins: 100 }), P({ coins: 0 }), P({ coins: 20 })).save.coins).toBe(0);
    expect(merge(null, P({ coins: 100 }), P({ coins: 250 })).save.coins).toBe(250);
  });
  it("never loses a star, a score, an item, a tier or a stamp", () => {
    const r = merge(null, P({ days: { 1: 3, 2: 1 }, best: { 1: 190 }, owned: { a: 2, cat: true } }, { stamps: { x: true }, best: { d: { score: 80, seconds: 50 } } }), P({ days: { 1: 2, 2: 2, 3: 1 }, best: { 1: 150, 3: 90 }, owned: { a: 1, b: 3 } }, { stamps: { y: true }, best: { d: { score: 80, seconds: 40 } } }));
    expect(r.save.days).toEqual({ 1: 3, 2: 2, 3: 1 }); expect(r.save.best).toEqual({ 1: 190, 3: 90 }); expect(r.save.owned).toEqual({ a: 2, cat: true, b: 3 });
    expect(r.daily).toEqual({ stamps: { x: true, y: true }, awards: {}, best: { d: { score: 80, seconds: 40 } } });
  });
  it("keeps a guess bonus paid and its first-time line seen, whichever device had it", () => {
    const base = P({ coins: 50 }), here = P({ coins: 60, paid: { "b01-l06:2:g": 10 }, tut: { seen: { guess: true }, off: false } }), r = merge(base, here, P({ coins: 50, paid: { "b01-l06:2": 24 } })).save;
    expect(r).toMatchObject({ coins: 60, paid: { "b01-l06:2:g": 10, "b01-l06:2": 24 }, tut: { seen: { guess: true } } });
  });
  it("takes a choice from the side that changed it; the account wins when nobody can tell", () => {
    const base = P(), look = { hair: "braids", skin: 2 };
    expect(merge(base, P({ look }), P({ hat: "hat-sage" })).save).toMatchObject({ look, hat: "hat-sage" });
    expect(merge(base, P({ names: { chef: "A", shop: "ร้านพิซซ่าริมบึง", asked: true } }), P({ names: { chef: "เชฟปิ๊ง", shop: "B", asked: false } })).save.names).toEqual({ chef: "A", shop: "B", asked: true });
    expect(merge(null, P({ look }), P()).save.look).toEqual({ hair: "bob", skin: 1 });
    expect(merge(null, P({ look, hat: "x" }), P({ hat: "y" }), P()).save).toMatchObject({ look, hat: "y" }); // first meeting: the account's choice stands, where it made one
    expect(merge(P({ decorOff: { x: true } }), P(), P({ decorOff: { x: true, y: true } })).save.decorOff).toEqual({ y: true });
    expect(merge(base, P({ hero: "boy" }), P()).save.hero).toBe("boy"); expect(merge(base, P(), P({ later: [1] })).save.later).toEqual([1]);
  });
  it("takes the character and the outfit from the same side", () => {
    const base = P({ hero: "girl" }), a = { hair: "crop", skin: 1 }, b = { hair: "braids", skin: 3 };
    expect(merge(base, P({ hero: "boy", look: a }), P({ hero: "girl", look: b })).save).toMatchObject({ hero: "boy", look: a });
    expect(merge(base, P({ hero: "girl", hat: "x" }), P({ hero: "boy", look: a })).save).toMatchObject({ hero: "boy", look: a, hat: "x" });
    expect(merge(null, P({ hero: "berry" }), P({ hero: "boy", look: a }), base).save).toMatchObject({ hero: "boy", look: a }); // logged in from the welcome page: the account's chef comes back
    expect(merge(null, P({ hero: "boy", look: a }), P({ hero: "girl" }), base).save).toMatchObject({ hero: "boy", look: a });
  });
  it("doesn't bring back an item the game took back and refunded", () => expect(merge(P({ owned: { old: true, a: 1 } }), P({ owned: { a: 1 } }), P({ owned: { old: true, a: 2 } })).save.owned).toEqual({ a: 2 }));
  it("joins today's quests and keeps the newer day", () => {
    const q = (x: S) => ({ cycleStart: "2026-12-01", date: "2026-12-14", list: [{ id: "q1" }], credit: {}, streak: {}, claimed: {}, chest: false, dayStars: 0, ...x });
    expect(merge(null, P({ quests: q({ credit: { q1: { a: 1 } }, claimed: { q1: true } }) }), P({ quests: q({ credit: { q1: { b: 2 } }, chest: true }) })).save.quests).toMatchObject({ credit: { q1: { a: 1, b: 2 } }, claimed: { q1: true }, chest: true });
    expect(merge(null, P({ quests: q({ date: "2026-12-13" }) }), P({ quests: q({}) })).save.quests.date).toBe("2026-12-14");
  });
  it("keeps levels 21 and up when a page that knows only 20 levels is one of the two", () => {
    const upto = (n: number, v: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, v])), pond = { days: { ...upto(20, 2), 21: 3, 22: 1 }, best: { 21: 280 }, paid: { "b02-l21:0": 30, "b02-l22:2:g": 10 }, done: { hawaii: true }, coins: 900 };
    const base = P({ ...pond, coins: 800 }), old = P({ ...pond, coins: 820, days: { ...pond.days, 4: 3 } }), neu = P({ ...pond, days: { ...pond.days, 23: 2 }, done: { hawaii: true, morning: true } }); // the old page carries what it doesn't know
    for (const r of [merge(base, old, neu).save, merge(base, neu, old).save]) expect(r).toMatchObject({ coins: 920, days: { 4: 3, 20: 2, 21: 3, 22: 1, 23: 2 }, best: { 21: 280 }, paid: { "b02-l21:0": 30, "b02-l22:2:g": 10 }, done: { hawaii: true, morning: true } });
    const never = P({ days: upto(20, 3) }); for (const r of [merge(null, never, neu).save, merge(null, neu, never).save]) expect(r.days).toEqual({ ...upto(20, 3), 21: 3, 22: 1, 23: 2 }); // a device that has never seen the pond
    expect(sane(merge(base, old, neu), fresh())).toBe(true);
  });
  it("stays small after years of daily orders", () => {
    const days = Array.from({ length: 1500 }, (_, i) => new Date(Date.UTC(2026, 11, 14 + i)).toISOString().slice(0, 10)), all = { stamps: Object.fromEntries(days.map((d) => [d, true])), awards: Object.fromEntries(days.map((d) => [d.slice(0, 7) + ":7", true])), best: Object.fromEntries(days.map((d) => [d, { score: 90, seconds: 80 }])) };
    const p = P({ days: Object.fromEntries(Array.from({ length: 300 }, (_, i) => [i, 3])), paid: Object.fromEntries(Array.from({ length: 1200 }, (_, i) => ["b01-" + i, 33])), owned: Object.fromEntries(Array.from({ length: 200 }, (_, i) => ["c-item-name-" + i, true])) }, all);
    expect(p.daily.stamps[days.at(-1)!]).toBe(true); expect(Object.keys(p.daily.stamps).length).toBe(93); expect(JSON.stringify(p).length).toBeLessThan(48 * 1024 * 0.7); expect(same(merge(p, p, p), p)).toBe(true);
  });
  it("changes nothing when there is nothing to join", () => {
    const x = P({ coins: 50, days: { 1: 3 }, owned: { a: 2 }, met: { na: 2 }, decorOff: { z: true } }, { stamps: { d: true } });
    for (const b of [null, x]) expect(same(merge(b, x, x), x)).toBe(true);
    const y = P({ coins: 80, days: { 2: 1 } }), m = merge(x, x, y); expect(same(merge(y, m, y), m)).toBe(true);
    expect(({} as S).bad).toBeUndefined(); merge(null, JSON.parse('{"v":1,"save":{"met":{"__proto__":{"bad":1}}},"daily":{}}'), x); expect(({} as S).bad).toBeUndefined();
  });
});
