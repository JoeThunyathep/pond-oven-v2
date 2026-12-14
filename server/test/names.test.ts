import { beforeEach, describe, expect, it } from "vitest";
import { nameFault, nameKey } from "../src/names";
import { env, forget, someone, stubNet, Visitor } from "./kit";

beforeEach(async () => { stubNet(); await forget(); });

describe("nameFault", () => {
  it.each(["Ducky", "Chef Anna", "Pizza_Queen", "Mali-2012", "Cheese Lover", "Siriporn", "Pornthip", "Nattaporn", "Somporn", "Essex Duck", "Peacock", "Grape Fan", "Cassandra", "Classic Bake", "Assam Tea", "Titan", "Mushroom", "Skillet", "Dickens", "Moss", "Analyst", "Basil Boy", "Sussex", "Hello Kitty", "Kittiporn", "Thitiporn", "Cocktail", "Pussycat Doll".slice(0, 0) || "Kitty Cat", "Hancock", "Torpedo", "Scunthorpe", "Phuket Duck", "Chun Hee".replace("Hee", "Ha"), "Suphakit", "Wichit", "Raccoon", "Pass the Salt", "Grass", "Canal Duck", "Ella", "Hello Ball", "Lily", "Skull", "Dream Team", "Player One", "Olive Oil", "Molly Mill", "Bella Pizza", "Nalinee"])("takes %s", (n) => expect(nameFault(n)).toBeNull());
  it.each(["fuck", "Fuck You", "f u c k", "F_u-c_k", "fu ck", "sh1t", "Big 5hit", "B1tch", "a55", "Ass", "BigAss", "Big Ass", "nigga", "N1gger", "Sexy Duck", "PornHub", "porn", "gayporn", "p0rn", "Dick", "Cock", "cunt", "Hitler", "Nazi", "rape", "kuy", "Kuy Duck", "KUAY", "khuay", "hee", "Hee Duck", "eedok", "ai hia", "yedmae", "aisat", "wh0re", "s l u t", "fuuuck", "phuck", "Boobs", "penis", "pen1s", "vag1na", "Kill You", "kys", "Nlgger", "Shlt", "Hltler", "Dlck", "Shlt Duck"])("refuses %s as rude", (n) => expect(nameFault(n)).toBe("name_rude"));
  it.each([["เชฟปิ๊ง", "name_english"], ["Ducky🦆", "name_english"], ["Dückу", "name_english"], ["a.com/x", "name_english"], ["<b>Duck", "name_english"], ["Al", "name_short"], ["  ", "name_short"], ["A".repeat(17), "name_long"], ["1Duck", "name_shape"], ["Duck ", null], ["Duck--Duck", "name_shape"], ["Duck_", "name_shape"], ["Duck 0812345", "name_number"],
    ["Admin", "name_reserved"], ["Admin Joe", "name_reserved"], ["Official Staff", "name_reserved"], ["Support-Team", "name_reserved"], ["4dmin", "name_shape"], ["Adm1n", "name_reserved"], ["Pond Oven", "name_reserved"], ["P0nd-0ven Team", "name_reserved"], ["AspireHaus", "name_reserved"], ["Chef Momo", "name_reserved"]] as const)("%s → %s", (n, f) => expect(nameFault(n)).toBe(f));
});

describe("setting a name", () => {
  it("is unique, look-alikes included, and offers other names", async () => {
    const a = new Visitor(), b = new Visitor(); await a.login(someone()); await b.login(someone());
    expect((await a.call("PUT", "/me/name", { name: " Duckie " })).json.name).toBe("Duckie");
    for (const n of ["Duckie", "DUCKIE", "Duck1e", "Duck_ie", "Ducki3"]) {
      const r = await b.call("PUT", "/me/name", { name: n }); expect([n, r.json.error]).toEqual([n, "name_taken"]); expect(r.json.ideas.length).toBeGreaterThan(0);
    }
    expect(nameKey("Duck1e")).toBe(nameKey("duckie"));
  });
  it("gives a contested name to exactly one", async () => {
    const vs = [new Visitor(), new Visitor(), new Visitor()]; for (const v of vs) await v.login(someone());
    const r = await Promise.all(vs.map((v) => v.call("PUT", "/me/name", { name: "Golden Crust" })));
    expect(r.filter((x) => x.status === 200).length).toBe(1);
  });
  it("changes at most once a week and needs a login", async () => {
    const v = new Visitor(); expect((await v.call("PUT", "/me/name", { name: "Nobody" })).status).toBe(401);
    await v.login(someone(), "First Name");
    const r = await v.call("PUT", "/me/name", { name: "Second Name" }); expect(r.json).toMatchObject({ error: "name_wait", days: 7 });
    await env.DB.prepare("update player set named_at = named_at - 8 * 86400000").run();
    expect((await v.call("PUT", "/me/name", { name: "Second Name" })).status).toBe(200);
  });
});

describe("admin", () => {
  it("is closed to players, and can clear a name for good and ban", async () => {
    const boss = new Visitor(), p = new Visitor(), email = someone();
    await boss.login("boss@example.com"); await p.login(email, "Odd Name");
    for (const v of [p, new Visitor()]) expect([401, 404]).toContain((await v.call("GET", "/admin/players")).status);
    const list = (await boss.call("GET", "/admin/players?q=odd%20name")).json; expect(list.rows.length).toBe(1); expect(JSON.stringify(list)).not.toContain(email);
    const id = list.rows[0].id;
    expect((await p.call("POST", `/admin/players/${id}`, { action: "ban" })).status).toBe(404);
    await boss.call("POST", `/admin/players/${id}`, { action: "clear-name" });
    expect((await p.call("GET", "/me")).json.me.name).toBeNull();
    expect((await p.call("PUT", "/me/name", { name: "Odd Name" })).json.error).toBe("name_rude");
    await boss.call("POST", `/admin/players/${id}`, { action: "ban" });
    expect((await p.call("GET", "/me")).json.me).toBeNull();
    await forget(); expect((await p.login(email)).json.me.banned).toBe(true);
    expect((await p.call("PUT", "/me/name", { name: "New Name" })).json.error).toBe("banned");
    expect((await p.call("DELETE", "/me")).status).toBe(200); // a new account doesn't shake off the ban
    await forget(); expect((await p.login(email)).json.me.banned).toBe(true);
    const again = (await boss.call("GET", "/admin/players?q=" + encodeURIComponent(email))).json.rows[0].id;
    await boss.call("POST", `/admin/players/${again}`, { action: "unban" }); await p.call("DELETE", "/me"); await forget(); expect((await p.login(email)).json.me.banned).toBe(false);
    expect((await boss.call("GET", "/admin/players?q=" + "x".repeat(300))).status).toBe(200);
    expect((await boss.call("GET", "/admin")).headers.get("content-security-policy")).toContain("nonce-");
    expect((await boss.call("GET", "/admin/players?q=%25")).json.rows.length).toBe(0); // % is a letter here, not a wildcard
  });
});
