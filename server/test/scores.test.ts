import { beforeEach, describe, expect, it } from "vitest";
import { dailyPizzas, dateOf, weekOf } from "../src/scores";
import { env, forget, someone, stubNet, Visitor } from "./kit";

beforeEach(async () => { stubNet(); await forget(); });
const back = (s: number) => env.DB.prepare("update run set started_at = started_at - ? where finished_at is null").bind(s * 1000).run();
async function play(v: Visitor, level: number, stars: number, secs = 120) { const { id } = (await v.call("POST", "/runs", { kind: "level", level })).json; await back(secs); return v.call("POST", `/runs/${id}/finish`, { stars }); }

describe("scores", () => {
  it("counts Bangkok days and Monday weeks", () => {
    expect(dateOf(Date.parse("2026-12-13T17:00:00Z"))).toBe("2026-12-14"); expect(dateOf(Date.parse("2026-12-13T16:59:59Z"))).toBe("2026-12-13");
    expect(weekOf(Date.parse("2026-12-13T16:59:59Z"))).toBe("2026-12-07"); expect(weekOf(Date.parse("2026-12-13T17:00:00Z"))).toBe("2026-12-14");
    expect(dailyPizzas("2026-12-14")).toBe(1); expect(dailyPizzas("2026-12-13")).toBe(3);
  });
  it("needs a login and a name, and gives the same totals as the game", async () => {
    const v = new Visitor(); expect((await v.call("POST", "/runs", { kind: "level", level: 1 })).status).toBe(401);
    await v.login(someone()); expect((await v.call("POST", "/runs", { kind: "level", level: 1 })).json.error).toBe("name_first");
    await v.call("PUT", "/me/name", { name: "Oven Star" });
    expect((await play(v, 1, 2)).status).toBe(200); expect((await play(v, 1, 3)).status).toBe(200); expect((await play(v, 3, 1)).status).toBe(200); expect((await play(v, 2, 0)).status).toBe(200);
    const all = (await v.call("GET", "/board/all")).json.me, day = (await v.call("GET", "/board/day")).json.me;
    expect(all).toMatchObject({ name: "Oven Star", levels: 2, stars: 4, pizzas: 9, score: 4 * 40 + 2 * 25 + 9 * 5, me: true });
    expect(day).toMatchObject({ levels: 3, stars: 6, pizzas: 9 }); expect((await v.call("GET", "/board/week")).json.me.score).toBe(day.score);
  });
  it("ranks the Lotus Pond, and book 1 as before", async () => {
    const v = new Visitor(); await v.login(someone(), "Pond Chef");
    for (const [level, stars] of [[20, 2], [21, 3], [30, 1]]) expect((await play(v, level, stars)).status).toBe(200);
    expect((await v.call("GET", "/board/all")).json.me).toMatchObject({ levels: 3, stars: 6, pizzas: 3 + 3 + 4 });
  });
  it("refuses made-up plays", async () => {
    const v = new Visitor(), w = new Visitor(); await v.login(someone(), "Fast Hands"); await w.login(someone(), "Other Hands");
    expect((await play(v, 1, 3, 5)).json.error).toBe("too_fast");
    for (const level of [0, 31, 1.5, "1", null]) expect((await v.call("POST", "/runs", { kind: "level", level })).status).toBe(400);
    const { id } = (await v.call("POST", "/runs", { kind: "level", level: 1 })).json; await back(60);
    for (const stars of [-1, 4, 99, "3", null, 1e9]) expect((await v.call("POST", `/runs/${id}/finish`, { stars })).json.error).toBe("bad_score");
    expect((await w.call("POST", `/runs/${id}/finish`, { stars: 3 })).status).toBe(404); // someone else's play
    const twice = await Promise.all([1, 2, 3].map(() => v.call("POST", `/runs/${id}/finish`, { stars: 3 })));
    expect(twice.filter((r) => r.status === 200).length).toBe(1);
    expect((await v.call("GET", "/board/all")).json.me.stars).toBe(3);
    const old = (await v.call("POST", "/runs", { kind: "level", level: 1 })).json.id; await back(4 * 3600);
    expect((await v.call("POST", `/runs/${old}/finish`, { stars: 3 })).json.error).toBe("run_closed");
  });
  it("keeps one play open at a time", async () => {
    const v = new Visitor(); await v.login(someone(), "Many Ovens"); const ids: string[] = [];
    for (let i = 0; i < 5; i++) ids.push((await v.call("POST", "/runs", { kind: "level", level: 1 })).json.id); await back(90);
    const r = await Promise.all(ids.map((id) => v.call("POST", `/runs/${id}/finish`, { stars: 3 })));
    expect(r.map((x) => x.status)).toEqual([404, 404, 404, 404, 200]);
  });
  it("keeps the best daily order and ranks by score, then time", async () => {
    const a = new Visitor(), b = new Visitor(); await a.login(someone(), "Anna Bakes"); await b.login(someone(), "Bob Bakes");
    const daily = async (v: Visitor, score: number, seconds: number) => { const { id } = (await v.call("POST", "/runs", { kind: "daily" })).json; await back(400); return v.call("POST", `/runs/${id}/finish`, { score, seconds }); };
    await daily(a, 90, 100); await daily(a, 80, 50); await daily(b, 90, 80);
    const r = (await a.call("GET", "/board/challenge")).json; const mine = r.rows.filter((x: { name: string }) => / Bakes$/.test(x.name));
    expect(mine.map((x: { name: string; score: number; seconds: number }) => [x.name, x.score, x.seconds])).toEqual([["Bob Bakes", 90, 80], ["Anna Bakes", 90, 100]]);
    expect((await daily(a, 101, 100)).json.error).toBe("bad_score"); expect((await daily(a, 100, 5000)).json.error).toBe("bad_score"); expect((await daily(a, 100, 1)).json.error).toBe("bad_score");
  });
  it("shows names only: no email, no account id; banned players vanish", async () => {
    const v = new Visitor(), email = someone(); await v.login(email, "Soon Gone"); await play(v, 5, 3);
    const open = await new Visitor().call("GET", "/board/all"); expect(open.text).toContain("Soon Gone"); expect(open.text).not.toContain("@"); expect(open.text).not.toContain("uid"); expect(open.json.me).toBeNull();
    await env.DB.prepare("update player set status = 'banned' where name = 'Soon Gone'").run();
    expect((await new Visitor().call("GET", "/board/all")).text).not.toContain("Soon Gone");
    expect((await v.call("POST", "/runs", { kind: "level", level: 1 })).json.error).toBe("banned");
  });
});
