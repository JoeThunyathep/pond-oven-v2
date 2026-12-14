import { randomBytes } from "node:crypto";
import { Hono, type Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { isAPIError } from "better-auth/api";
import { makeAuth, need, SESSION_DAYS, checkPassword, setPassword, whoami } from "./auth";
import { canReceive, cleanEmail, codeMail, inbox, mailFull, passwordMail } from "./email";
import { Fail, type Env } from "./env";
import { body, clientIp, flood, human, keyed, limit, mailLimit, sameOrigin } from "./guard";
import { setName } from "./names";
import { getSave, MAX_SAVE, putSave } from "./saves";
import { board, finishRun, startRun } from "./scores";
import { adminPage, act, players } from "./admin";

type C = Context<{ Bindings: Env }>;
const app = new Hono<{ Bindings: Env }>().basePath("/api");

app.use("*", async (c, next) => {
  await flood(c.env.RL_API, c.req.raw);
  const off = c.env.PAUSE, path = c.req.path;
  if (off === "all" || (off === "save" && path.startsWith("/api/me/save")) || (off === "login" && path.startsWith("/api/login/"))) throw new Fail(503, "paused", { wait: 300 });
  if (c.req.method !== "GET" && c.req.method !== "HEAD") sameOrigin(c.req.raw, c.env);
  await next();
  c.header("cache-control", "no-store");
  c.header("x-content-type-options", "nosniff");
  c.header("referrer-policy", "no-referrer");
  c.header("strict-transport-security", "max-age=31536000");
  if (!c.res.headers.has("content-security-policy")) c.header("content-security-policy", "default-src 'none'; frame-ancestors 'none'");
});

app.onError((e, c) => {
  if (e instanceof Fail) {
    if (typeof e.extra.wait === "number") c.header("retry-after", String(e.extra.wait));
    return c.json({ error: e.code, ...e.extra }, e.status);
  }
  console.error("unexpected", e.message, e.stack);
  return c.json({ error: "try_later" }, 500);
});
app.notFound((c) => c.json({ error: "not_found" }, 404));

const isAdmin = (env: Env, email: string) => (env.ADMIN_EMAILS || "").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean).includes(email);

async function profile(env: Env, id: string, email: string) {
  const [p, a] = await env.DB.batch([
    env.DB.prepare("select name, status from player where user_id = ?").bind(id),
    env.DB.prepare(`select 1 as x from account where "userId" = ? and "providerId" = 'credential'`).bind(id),
  ]);
  const row = p.results[0] as { name: string | null; status: string } | undefined;
  return { tag: keyed(env, "owner", id).slice(0, 16), email, name: row?.name ?? null, banned: row?.status === "banned", password: a.results.length > 0, admin: isAdmin(env, email) || undefined };
}

/** Hands the login cookie on, and nothing else: the session token itself never appears in a body that a script can read. */
async function loggedIn(c: C, res: Response, email: string) {
  const { user } = (await res.json()) as { user: { id: string } };
  // A ban stays with the inbox, also after the account was deleted and made anew.
  if (await c.env.DB.prepare("select 1 from banned_email where email_key = ?").bind(keyed(c.env, "ban", inbox(email))).first())
    await c.env.DB.prepare("insert into player (user_id, status) values (?1, 'banned') on conflict (user_id) do update set status = 'banned'").bind(user.id).run();
  for (const v of res.headers.getSetCookie()) c.header("set-cookie", v, { append: true });
  mark(c, c.env, true);
  return c.json({ me: await profile(c.env, user.id, email) });
}

// ── Open to everyone ──
app.get("/config", (c) => c.json({ turnstile: { sitekey: c.env.TURNSTILE_SITEKEY, action: c.env.TURNSTILE_ACTION } }));

app.get("/me", async (c) => {
  const me = await whoami(c.env, c.req.raw, true);
  mark(c, c.env, !!me);
  if (!me) return c.json({ me: null });
  for (const v of me.cookies) c.header("set-cookie", v, { append: true });
  return c.json({ me: await profile(c.env, me.id, me.email) });
});

app.get("/board/:which", async (c) => {
  const me = await whoami(c.env, c.req.raw);
  return c.json(await board(c.env, c.req.param("which"), me?.id ?? null));
});

// Tells the page that a login cookie (which it can't read) exists, so only players who logged in ever call /api/me on opening the game.
// Set by the server on purpose: Safari clears what a page stores itself after a week away.
const mark = (c: C, env: Env, on: boolean) => (on ? setCookie(c, "pondoven_in", "1", { path: "/", secure: env.BASE_URL.startsWith("https:"), sameSite: "Lax", maxAge: SESSION_DAYS * 86400 }) : deleteCookie(c, "pondoven_in", { path: "/", secure: env.BASE_URL.startsWith("https:") }));
const ticketCookie = (env: Env) => (env.BASE_URL.startsWith("https:") ? "__Secure-pondoven.login" : "pondoven.login");

// ── Login ── same answer whether or not the address has an account
// { reset: true } = "forgot my password": the same code, limits and answer, but the mail goes only to an address that has an account.
// The page then logs in with the code and sets the new password (PUT /me/password accepts a fresh login instead of the old one).
app.post("/login/code", async (c) => {
  const env = c.env, req = c.req.raw;
  await flood(env.RL_AUTH, req);
  const b = await body(req), email = cleanEmail(b.email);
  await human(env, req, b.human);
  await mailLimit(env, req);
  const box = inbox(email);
  await limit(env, "code-gap", box, 1, 45);
  await limit(env, "code-hour", box, 5, 3600);
  await limit(env, "code-day", box, 10, 86400);
  if (!(await canReceive(email))) throw new Fail(400, "bad_email");
  if (b.reset === true && (await mailFull(env))) throw new Fail(503, "mail_busy");
  const { auth, outbox } = makeAuth(env);
  await auth.api.sendVerificationOTP({ body: { email, type: "sign-in" } });
  if (!outbox.code) throw new Fail(503, "try_later");
  const ticket = randomBytes(24).toString("base64url"), now = Math.floor(Date.now() / 1000);
  await env.DB.prepare("insert into login_ticket (email_key, ticket, expires_at) values (?1, ?2, ?3) on conflict (email_key) do update set ticket = ?2, expires_at = ?3").bind(keyed(env, "ticket-for", email), keyed(env, "ticket", ticket), now + 600).run();
  setCookie(c, ticketCookie(env), ticket, { path: "/api/login", httpOnly: true, secure: env.BASE_URL.startsWith("https:"), sameSite: "Strict", maxAge: 600 });
  if (b.reset === true) c.executionCtx.waitUntil(resetMail(env, email, outbox.code)); // after the answer, so neither its time nor a mail error tells who has an account
  else await codeMail(env, email, outbox.code);
  return c.json({ ok: true });
});

async function resetMail(env: Env, email: string, code: string) {
  try { if (await env.DB.prepare(`select 1 from "user" where email = ?`).bind(email).first()) await codeMail(env, email, code, true); } catch { /* sendMail has logged and counted it */ }
}

app.post("/login/verify", async (c) => {
  const env = c.env, req = c.req.raw;
  await flood(env.RL_AUTH, req);
  const b = await body(req), email = cleanEmail(b.email), otp = typeof b.code === "string" ? b.code.replace(/\s/g, "") : "";
  if (!/^\d{6}$/.test(otp)) throw new Fail(400, "bad_code");
  await limit(env, "verify-ip", clientIp(req), 40, 600);
  // Only the browser that asked for the code may try it. Without this a stranger could burn the owner's 5 tries from anywhere.
  const ticket = getCookie(c, ticketCookie(env)) || "";
  if (!ticket || !(await env.DB.prepare("select 1 from login_ticket where email_key = ? and ticket = ? and expires_at > ?").bind(keyed(env, "ticket-for", email), keyed(env, "ticket", ticket), Math.floor(Date.now() / 1000)).first())) throw new Fail(400, "old_code");
  try {
    const res = await makeAuth(env).auth.api.signInEmailOTP({ body: { email, otp }, headers: new Headers({ origin: env.BASE_URL }), asResponse: true }).then(ok);
    deleteCookie(c, ticketCookie(env), { path: "/api/login", secure: env.BASE_URL.startsWith("https:") });
    return await loggedIn(c, res, email);
  } catch (e) {
    throw translate(e, { INVALID_OTP: "bad_code", OTP_EXPIRED: "old_code", TOO_MANY_ATTEMPTS: "old_code" }, "bad_code");
  }
});

app.post("/login/password", async (c) => {
  const env = c.env, req = c.req.raw;
  await flood(env.RL_AUTH, req);
  const b = await body(req), email = cleanEmail(b.email), password = typeof b.password === "string" ? b.password : "";
  if (!password || password.length > 128) throw new Fail(401, "bad_login");
  await human(env, req, b.human);
  await limit(env, "pw-ip", clientIp(req), 30, 900);
  await limit(env, "pw-pair", `${clientIp(req)} ${email}`, 10, 900);
  await limit(env, "pw-email", email, 60, 3600); // many visitors on one account; the owner can still log in with an emailed code
  try {
    return await loggedIn(c, await makeAuth(env).auth.api.signInEmail({ body: { email, password }, headers: new Headers({ origin: env.BASE_URL }), asResponse: true }).then(ok), email);
  } catch (e) {
    throw translate(e, {}, "bad_login", 401);
  }
});

/** asResponse turns a refusal into a 4xx Response; make it an exception again */
async function ok(res: Response) {
  if (res.ok) return res;
  const b = (await res.json().catch(() => ({}))) as { code?: string };
  throw Object.assign(new Error(b.code || "refused"), { code: b.code, status: res.status });
}
function translate(e: unknown, map: Record<string, string>, other: string, status: 400 | 401 = 400) {
  if (e instanceof Fail) return e;
  const x = e as { code?: string; status?: number; body?: { code?: string } }, code = x.code || x.body?.code || "";
  if (!isAPIError(e) && !(typeof x.status === "number" && x.status < 500)) return e as Error;
  return new Fail(status, map[code] || other);
}

app.post("/logout", async (c) => {
  if (await whoami(c.env, c.req.raw)) {
    const { headers } = await makeAuth(c.env).auth.api.signOut({ headers: c.req.raw.headers, returnHeaders: true });
    mark(c, c.env, false);
    for (const v of headers.getSetCookie()) c.header("set-cookie", v, { append: true });
  }
  return c.json({ ok: true });
});

// ── The player's own account ──
app.post("/logout/everywhere", async (c) => {
  const me = await need(c.env, c.req.raw);
  const { headers } = await makeAuth(c.env).auth.api.signOut({ headers: c.req.raw.headers, returnHeaders: true });
  await c.env.DB.prepare(`delete from session where "userId" = ?`).bind(me.id).run();
  mark(c, c.env, false);
  for (const v of headers.getSetCookie()) c.header("set-cookie", v, { append: true });
  return c.json({ ok: true });
});

app.put("/me/name", async (c) => {
  const me = await need(c.env, c.req.raw), b = await body(c.req.raw);
  await limit(c.env, "name", me.id, 20, 600);
  return c.json({ name: await setName(c.env, me.id, b.name) });
});

app.put("/me/password", async (c) => {
  const me = await need(c.env, c.req.raw), b = await body(c.req.raw);
  // The old password, or a login of the last 15 minutes. A wrong old one is refused either way.
  if (b.current !== undefined) { await limit(c.env, "pw-current", me.id, 10, 900); await checkPassword(c.env, me, b.current); if (b.current === b.password) throw new Fail(400, "password_same"); }
  else if (!me.fresh) throw new Fail(403, "login_again");
  await limit(c.env, "pw-set", me.id, 10, 3600);
  await setPassword(c.env, me, b.password);
  c.executionCtx.waitUntil(passwordMail(c.env, me.email).catch(() => {}));
  return c.json({ ok: true });
});

app.delete("/me", async (c) => {
  const me = await need(c.env, c.req.raw, true);
  const { headers } = await makeAuth(c.env).auth.api.signOut({ headers: c.req.raw.headers, returnHeaders: true });
  await c.env.DB.batch([
    c.env.DB.prepare(`delete from "user" where id = ?`).bind(me.id), // everything else goes with it (on delete cascade)
    c.env.DB.prepare("delete from login_ticket where email_key = ?").bind(keyed(c.env, "ticket-for", me.email)),
  ]);
  mark(c, c.env, false);
  for (const v of headers.getSetCookie()) c.header("set-cookie", v, { append: true });
  return c.json({ ok: true });
});

// ── Progress ── a device without this account's number gets the whole save
app.get("/me/save", async (c) => { const me = await need(c.env, c.req.raw); return c.json(await getSave(c.env, me.id, Number(c.req.query("since")) || 0)); });
app.put("/me/save", async (c) => {
  const me = await need(c.env, c.req.raw), b = await body(c.req.raw, MAX_SAVE);
  await limit(c.env, "save", me.id, 400, 3600);
  return c.json(await putSave(c.env, me.id, b));
});

// ── Scores ──
app.post("/runs", async (c) => {
  const me = await need(c.env, c.req.raw), b = await body(c.req.raw);
  await limit(c.env, "runs", me.id, 60, 3600);
  return c.json(await startRun(c.env, me.id, b));
});
app.post("/runs/:id/finish", async (c) => {
  const me = await need(c.env, c.req.raw), b = await body(c.req.raw);
  await limit(c.env, "ends", me.id, 80, 3600);
  return c.json(await finishRun(c.env, me.id, c.req.param("id"), b));
});

// ── Joe's back room ── the page is empty without an admin login
app.get("/admin", (c) => adminPage(c));
const admin = async (c: C) => { const me = await need(c.env, c.req.raw); if (!isAdmin(c.env, me.email)) throw new Fail(404, "not_found"); return me; };
app.get("/admin/players", async (c) => { await admin(c); return c.json(await players(c.env, c.req.query("q") || "")); });
app.post("/admin/players/:id", async (c) => { await admin(c); return c.json(await act(c.env, c.req.param("id"), (await body(c.req.raw)).action)); });

async function tidy(env: Env) {
  const now = Date.now(), iso = new Date(now).toISOString(), day = (n: number) => new Date(now - n * 86400_000).toISOString().slice(0, 10);
  await env.DB.batch([
    env.DB.prepare("delete from rate where reset_at < ?").bind(Math.floor(now / 1000)),
    env.DB.prepare("delete from login_ticket where expires_at < ?").bind(Math.floor(now / 1000)),
    env.DB.prepare(`delete from verification where "expiresAt" < ?`).bind(iso),
    env.DB.prepare(`delete from session where "expiresAt" < ?`).bind(iso),
    env.DB.prepare("delete from run where started_at < ?").bind(now - 7 * 86400_000),
    env.DB.prepare("delete from tally where (period like 'd:%' or period like 'w:%') and substr(period, 3) < ?").bind(day(60)),
    env.DB.prepare("delete from daily_best where date < ?").bind(day(60)),
  ]);
}

export { app };
export default {
  fetch: app.fetch,
  scheduled: (_e, env, ctx) => ctx.waitUntil(tidy(env)),
} satisfies ExportedHandler<Env>;
