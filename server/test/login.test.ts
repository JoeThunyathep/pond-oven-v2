import { beforeEach, describe, expect, it, vi } from "vitest";
import { env, forget, mails, net, someone, stubNet, Visitor } from "./kit";

beforeEach(async () => { stubNet(); net.turnstile = { success: true, hostname: "pondoven.aspire-haus.com", action: "login" }; net.mx = "10 mx.example.com."; net.nx = false; net.leaked = ""; await forget(); });

describe("login with a code", () => {
  it("signs up, stays logged in, logs out", async () => {
    const v = new Visitor(), email = someone(), r = await v.login(email.toUpperCase());
    expect(r.status).toBe(200);
    expect(r.json.me).toMatchObject({ email, name: null, password: false });
    expect(r.text).not.toContain("token");
    const cookie = v.jar.size && [...v.jar.keys()][0];
    expect(cookie).toBe("__Secure-pondoven.session_token");
    expect((await v.call("GET", "/me")).json.me.email).toBe(email);
    const copy = new Map(v.jar);
    expect((await v.call("POST", "/logout", {})).status).toBe(200);
    expect(v.jar.size).toBe(0);
    v.jar = copy; // a stolen copy of the cookie is dead after logout
    expect((await v.call("GET", "/me")).json.me).toBeNull();
  });
  it("sends a cookie scripts and other sites can't use", async () => {
    const v = new Visitor(), email = someone(), { code } = await v.askCode(email);
    await v.call("POST", "/login/verify", { email, code });
    const c = v.raw.find((x) => x.includes("session_token"))!;
    expect(c).toMatch(/HttpOnly/i); expect(c).toMatch(/Secure/); expect(c).toMatch(/SameSite=Lax/i); expect(c).toMatch(/Path=\/api/);
  });
  it("answers the same for a known and an unknown address", async () => {
    const email = someone(); await new Visitor().login(email); await forget();
    const a = await new Visitor().askCode(email), b = await new Visitor().askCode(someone());
    expect([a.status, a.text]).toEqual([b.status, b.text]);
  });
  it("sends a mail whose code can be read in any mail program: every text has its own color", async () => {
    const email = someone(), v = new Visitor(), { code } = await v.askCode(email), m = mails.at(-1)!; expect(m.text).toContain(code); expect(m.html).toContain(code);
    await v.call("POST", "/login/verify", { email, code }); await v.call("PUT", "/me/password", { password: "river-oven-42-duck" }); expect(mails.at(-1)!.subject).toMatch(/password/); const changed = mails.at(-1)!;
    await forget(); const again = await v.askCode(email, true); expect(mails.at(-1)!.subject).toMatch(/ตั้งรหัสผ่านใหม่/); expect(mails.at(-1)!.html).toContain(again.code);
    for (const html of [m.html, changed.html, mails.at(-1)!.html]) for (const [, tag, attrs, text] of html.replace(/^.*?<body/s, "<body").matchAll(/<(\w+)([^>]*)>([^<]+)/g)) if (text.trim() && tag !== "br") expect([text.trim().slice(0, 20), /[;"]color:#/.test(attrs)]).toEqual([text.trim().slice(0, 20), true]);
  });
  it("uses a code once, and drops it after 5 wrong tries", async () => {
    const v = new Visitor(), email = someone(), { code } = await v.askCode(email), bad = code === "000000" ? "111111" : "000000";
    expect((await v.call("POST", "/login/verify", { email, code })).status).toBe(200);
    expect((await v.call("POST", "/login/verify", { email, code })).status).toBe(400);
    await forget();
    const again = (await v.askCode(email)).code, wrong = again === bad ? "222222" : bad;
    for (let i = 0; i < 5; i++) expect((await v.call("POST", "/login/verify", { email, code: wrong })).json.error).toBe("bad_code");
    expect((await v.call("POST", "/login/verify", { email, code: again })).json.error).toBe("old_code");
  });
  it("keeps no readable code, address or email in the database", async () => {
    const v = new Visitor(), email = someone(), { code } = await v.askCode(email);
    const rows = JSON.stringify([(await env.DB.prepare("select * from verification").all()).results, (await env.DB.prepare("select * from login_ticket").all()).results, (await env.DB.prepare("select * from rate").all()).results]);
    expect(rows).not.toContain(code); expect(rows).not.toContain(email); expect(rows).not.toContain(v.ip);
    await v.call("POST", "/login/verify", { email, code });
    expect(await env.DB.prepare(`select "ipAddress" as ip, "userAgent" as ua from session`).first()).toEqual({ ip: "", ua: "" });
  });
});

describe("bots and spam", () => {
  it("refuses without a Turnstile pass, or with one for another site or form", async () => {
    const v = new Visitor(), before = mails.length;
    expect((await v.call("POST", "/login/code", { email: someone() })).json.error).toBe("not_human");
    for (const t of [{ success: false }, { success: true, hostname: "evil.com", action: "login" }, { success: true, hostname: "pondoven.aspire-haus.com", action: "other" }]) {
      net.turnstile = t;
      expect((await v.call("POST", "/login/code", { email: someone(), human: "t" })).json.error).toBe("not_human");
      expect((await v.call("POST", "/login/password", { email: someone(), password: "whatever-123", human: "t" })).json.error).toBe("not_human");
    }
    expect(mails.length).toBe(before);
  });
  it("stays closed when Turnstile doesn't answer", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("down"));
    expect((await new Visitor().call("POST", "/login/code", { email: someone(), human: "t" })).status).toBe(503);
  });
  it("sends one address at most one code per 45 s and 5 per hour, from any number of visitors", async () => {
    const email = someone();
    expect((await new Visitor().askCode(email)).status).toBe(200);
    const r = await new Visitor().askCode(email);
    expect(r.status).toBe(429); expect(r.json.wait).toBeGreaterThan(0); expect(r.headers.get("retry-after")).toBeTruthy();
    for (let i = 0; i < 4; i++) { await env.DB.prepare("delete from rate where key like 'code-gap:%'").run(); expect((await new Visitor().askCode(email)).status).toBe(200); }
    await env.DB.prepare("delete from rate where key like 'code-gap:%'").run();
    expect((await new Visitor().askCode(email)).status).toBe(429);
  });
  it("sees through aliases of one inbox", async () => {
    const sent = await Promise.all(["ducky.pond@gmail.com", "duckypond@gmail.com", "d.u.c.k.y.pond+1@gmail.com", "duckypond+x@googlemail.com"].map((e) => new Visitor().askCode(e)));
    expect(sent.filter((r) => r.status === 200).length).toBe(1);
  });
  it("lets nobody but the asking browser try a code, so a stranger can't burn the tries", async () => {
    const email = someone(), v = new Visitor(), x = new Visitor(), { code } = await v.askCode(email);
    await x.askCode(someone()); // has a ticket, but for another address
    for (let i = 0; i < 30; i++) expect((await x.call("POST", "/login/verify", { email, code: i < 25 ? "123456" : code })).json.error).toBe("old_code");
    expect((await v.call("POST", "/login/verify", { email, code })).status).toBe(200);
  });
  it("takes one of many parallel right codes, and counts parallel wrong ones", async () => {
    const email = someone(), v = new Visitor(), { code } = await v.askCode(email);
    const r = await Promise.all(Array.from({ length: 6 }, () => v.call("POST", "/login/verify", { email, code })));
    expect(r.filter((x) => x.status === 200).length).toBe(1);
  });
  it("lets only one of many parallel requests through", async () => {
    const email = someone(), before = mails.length;
    const all = await Promise.all(Array.from({ length: 8 }, () => new Visitor().call("POST", "/login/code", { email, human: "t" })));
    expect(all.filter((r) => r.status === 200).length).toBe(1); expect(mails.length).toBe(before + 1);
  });
  it("limits one visitor, also when they hop inside their IPv6 block", async () => {
    let last = 0;
    for (let i = 0; i < 11; i++) last = (await new Visitor(`2001:db8:1:2::${i + 1}`).askCode(someone())).status;
    expect(last).toBe(429);
    const codes = []; for (let i = 0; i < 70; i++) codes.push((await new Visitor(`2001:db8:9:${(i % 20).toString(16)}::1`).askCode(someone())).status); // many /64s of one /48
    expect(codes.filter((s) => s === 200).length).toBe(60);
  });
  it("stops at the daily mail cap", async () => {
    await env.DB.prepare("insert into rate (key, n, reset_at) values (?, 950, 9999999999)").bind("mail:" + new Date().toISOString().slice(0, 10)).run();
    expect((await new Visitor().askCode(someone())).json.error).toBe("mail_busy");
  });
  it("refuses addresses that can't get mail or aren't addresses", async () => {
    net.nx = true; expect((await new Visitor().askCode("a@nope-nope.com")).json.error).toBe("bad_email");
    net.nx = false; net.mx = "0 ."; expect((await new Visitor().askCode("a@example.com")).json.error).toBe("bad_email");
    net.mx = "10 mx.example.com.";
    for (const e of ["", "x", "a@b", "a b@c.com", "a@b..com", "a@exa\nmple.com", "ä@b.com", "a@b.com,c@d.com", "<a@b.com>", "a%b@example.com", "a@b.xn--p1ai", ["a@b.com"], null]) expect((await new Visitor().call("POST", "/login/code", { email: e, human: "t" })).json.error).toBe("bad_email");
  });
  it("refuses writes from other sites, forms and oversized bodies", async () => {
    const v = new Visitor(); await v.login(someone());
    for (const origin of ["https://evil.com", "https://aspire-haus.com", "null", ""]) expect((await v.call("PUT", "/me/name", { name: "Ducky" }, { origin })).json.error).toBe("bad_origin");
    expect((await v.call("PUT", "/me/name", "name=Ducky", { "content-type": "application/x-www-form-urlencoded" })).status).toBe(415);
    expect((await v.call("PUT", "/me/name", { name: "x".repeat(5000) })).status).toBe(413);
    expect((await v.call("GET", "/auth/get-session")).status).toBe(404); // the library's own routes are not mounted
    expect((await v.call("POST", "/auth/sign-up/email", { email: someone(), password: "long-enough-1", name: "x" })).status).toBe(404);
  });
});

describe("password", () => {
  const pw = "river-oven-42-duck";
  it("can be added after the email is proven, then works for login", async () => {
    const v = new Visitor(), other = new Visitor(), email = someone();
    await other.login(email); await forget(); await v.login(email);
    expect((await v.call("PUT", "/me/password", { password: pw })).status).toBe(200);
    expect(mails.at(-1)!.subject).toMatch(/password changed/);
    expect((await other.call("GET", "/me")).json.me).toBeNull(); // other devices are out
    expect((await v.call("GET", "/me")).json.me.password).toBe(true);
    const w = new Visitor();
    expect((await w.call("POST", "/login/password", { email, password: pw, human: "t" })).json.me.email).toBe(email);
    const no = await w.call("POST", "/login/password", { email, password: pw + "x", human: "t" }), nobody = await w.call("POST", "/login/password", { email: someone(), password: pw, human: "t" });
    expect([no.status, no.text]).toEqual([401, '{"error":"bad_login"}']); expect([nobody.status, nobody.text]).toEqual([no.status, no.text]);
    expect((await v.call("PUT", "/me/password", { password: pw + "-new" })).status).toBe(200);
    expect((await w.call("POST", "/login/password", { email, password: pw, human: "t" })).status).toBe(401);
    expect((await env.DB.prepare(`select password from account where "userId" = (select id from "user" where email = ?)`).bind(email).first<{ password: string }>())!.password).not.toContain(pw);
  });
  it("refuses short, weak and leaked ones, and an old session", async () => {
    const v = new Visitor(), email = someone(); await v.login(email);
    expect((await v.call("PUT", "/me/password", { password: "short" })).json.error).toBe("password_short");
    expect((await v.call("PUT", "/me/password", { password: "aaaaaaaaaaaaa" })).json.error).toBe("password_weak");
    const sha = [...new Uint8Array(await crypto.subtle.digest("SHA-1", new TextEncoder().encode(pw)))].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    net.leaked = sha.slice(5) + ":12";
    expect((await v.call("PUT", "/me/password", { password: pw })).json.error).toBe("password_leaked");
    net.leaked = "";
    await env.DB.prepare(`update session set "createdAt" = ?`).bind(new Date(Date.now() - 3600_000).toISOString()).run();
    expect((await v.call("PUT", "/me/password", { password: pw })).json.error).toBe("login_again");
    expect((await v.call("DELETE", "/me")).json.error).toBe("login_again");
  });
  it("can be changed with the old one, also long after the login", async () => {
    const v = new Visitor(), email = someone(), old = async () => { await env.DB.prepare(`update session set "createdAt" = ?`).bind(new Date(Date.now() - 3600_000).toISOString()).run(); }, put = async (b: unknown) => (await v.call("PUT", "/me/password", b)).json;
    await v.login(email); expect(await put({ current: pw, password: pw + "-2" })).toEqual({ error: "bad_current" }); // there is none yet
    await put({ password: pw }); await old();
    expect(await put({ password: pw + "-2" })).toEqual({ error: "login_again" });
    for (const current of ["", "wrong-password", null, 5, "x".repeat(200)]) expect(await put({ current, password: pw + "-2" })).toEqual({ error: "bad_current" });
    expect(await put({ current: pw, password: pw })).toEqual({ error: "password_same" });
    expect(await put({ current: pw, password: "short" })).toEqual({ error: "password_short" });
    expect(await put({ current: pw, password: pw + "-2" })).toEqual({ ok: true });
    expect((await v.call("GET", "/me")).json.me.email).toBe(email);
    expect((await new Visitor().call("POST", "/login/password", { email, password: pw, human: "t" })).status).toBe(401);
    expect((await new Visitor().call("POST", "/login/password", { email, password: pw + "-2", human: "t" })).status).toBe(200);
  });
  it("gives someone at an open game 10 guesses at the old one", { timeout: 30000 }, async () => {
    const v = new Visitor(); await v.login(someone()); await v.call("PUT", "/me/password", { password: pw });
    for (let i = 0; i < 10; i++) expect((await v.call("PUT", "/me/password", { current: "guess-" + i, password: pw + "-2" })).json.error).toBe("bad_current");
    expect((await v.call("PUT", "/me/password", { current: pw, password: pw + "-2" })).status).toBe(429);
    await v.call("GET", "/me"); expect((await v.call("PUT", "/me/password", { password: pw + "-3" })).status).toBe(200); // the mailed code (a fresh login) still works
  });
  it("stops guessing: 10 tries for one visitor, 60 an hour for everyone", { timeout: 30000 }, async () => {
    const email = someone(), one = new Visitor(), owner = new Visitor(); await owner.login(email); await owner.call("PUT", "/me/password", { password: pw });
    const guess = async (v: Visitor, i: number) => (await v.call("POST", "/login/password", { email, password: "guess-" + i, human: "t" })).status;
    for (let i = 0; i < 10; i++) expect(await guess(one, i)).toBe(401);
    expect(await guess(one, 10)).toBe(429);
    expect((await new Visitor().call("POST", "/login/password", { email, password: pw, human: "t" })).status).toBe(200); // the owner is not locked out by that
    let last = 0; for (let i = 0; i < 55; i++) last = await guess(new Visitor(), i);
    expect(last).toBe(429);
  });
});

describe("forgot password", () => {
  const pw = "river-oven-42-duck", ask = (v: Visitor, email: string, human: unknown = "t") => v.call("POST", "/login/code", { email, human, reset: true });
  it("mails a code, then a new password replaces the lost one and the other devices are out", async () => {
    const a = new Visitor(), email = someone(); await a.login(email); await a.call("PUT", "/me/password", { password: pw }); await forget();
    const v = new Visitor(), { code } = await v.askCode(email, true);
    expect((await v.call("POST", "/login/verify", { email, code })).json.me).toMatchObject({ email, password: true });
    expect((await v.call("PUT", "/me/password", { password: pw + "-new" })).status).toBe(200);
    expect(mails.at(-1)!.subject).toMatch(/password changed/);
    expect((await a.call("GET", "/me")).json.me).toBeNull();
    expect((await a.call("POST", "/login/password", { email, password: pw, human: "t" })).status).toBe(401);
    expect((await a.call("POST", "/login/password", { email, password: pw + "-new", human: "t" })).status).toBe(200);
  });
  it("mails nothing to an address without an account, and nobody can tell", async () => {
    const email = someone(), nobody = someone(); await new Visitor().login(email); await forget();
    const a = new Visitor(), b = new Visitor(), before = mails.length, shape = (r: { status: number; text: string }, v: Visitor) => [r.status, r.text, v.raw.map((c) => c.replace(/=[^;]+/, "="))];
    const ra = shape(await ask(a, email), a); expect(mails.length).toBe(before + 1); expect(mails.at(-1)!.to).toBe(email);
    const rb = shape(await ask(b, nobody), b); expect(mails.length).toBe(before + 1); expect(rb).toEqual(ra);
    const wrong = async (v: Visitor, e: string) => { const out = []; for (let i = 0; i < 8; i++) out.push((await v.call("POST", "/login/verify", { email: e, code: "00000" + i })).text); return out; };
    const bad = await wrong(a, email); expect(await wrong(b, nobody)).toEqual(bad); expect(bad[5]).toContain("old_code");
    expect(await env.DB.prepare(`select 1 from "user" where email = ?`).bind(nobody).first()).toBeNull();
  });
  it("says so to everyone when the day's mails are used up", async () => {
    const email = someone(); await new Visitor().login(email); await forget();
    await env.DB.prepare("insert into rate (key, n, reset_at) values (?, 950, 9999999999)").bind("mail:" + new Date().toISOString().slice(0, 10)).run();
    for (const e of [email, someone()]) expect((await ask(new Visitor(), e)).json).toEqual({ error: "mail_busy" });
  });
  it("hides a mail that fails, too", async () => {
    const email = someone(); await new Visitor().login(email); await forget();
    const send = vi.spyOn(env.EMAIL, "send").mockRejectedValue(Object.assign(new Error("no"), { code: "E_RECIPIENT_SUPPRESSED" }));
    expect((await ask(new Visitor(), email)).text).toBe('{"ok":true}'); expect(send).toHaveBeenCalledTimes(1); send.mockRestore();
  });
  it("has the same gates as the login code: a robot check, and one shared count per inbox", async () => {
    const email = someone(), before = mails.length; await new Visitor().login(email);
    expect((await ask(new Visitor(), email)).status).toBe(429); // a login code went there a moment ago
    await forget(); expect((await ask(new Visitor(), email, null)).json.error).toBe("not_human");
    for (let i = 0; i < 5; i++) { await env.DB.prepare("delete from rate where key like 'code-gap:%'").run(); expect((await ask(new Visitor(), email)).status).toBe(200); }
    await env.DB.prepare("delete from rate where key like 'code-gap:%'").run();
    expect((await ask(new Visitor(), email)).status).toBe(429); expect((await new Visitor().askCode(email)).status).toBe(429);
    expect(mails.length).toBe(before + 6);
  });
});

describe("account", () => {
  it("logs out everywhere and deletes everything", async () => {
    const a = new Visitor(), b = new Visitor(), email = someone();
    await a.login(email, "Waddle Queen"); await forget(); await b.login(email);
    await a.call("POST", "/logout/everywhere", {});
    expect((await b.call("GET", "/me")).json.me).toBeNull();
    await forget(); await b.login(email);
    expect((await b.call("DELETE", "/me")).status).toBe(200);
    expect(b.jar.size).toBe(0);
    for (const t of ["player", "run", "tally", "level_best", "daily_best", "save"]) expect((await env.DB.prepare(`select count(*) as n from ${t} where user_id not in (select id from "user")`).first<{ n: number }>())!.n).toBe(0);
    expect(await env.DB.prepare(`select 1 from "user" where email = ?`).bind(email).first()).toBeNull();
  });
});
