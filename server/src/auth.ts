import { scrypt, randomBytes, timingSafeEqual } from "node:crypto";
import { betterAuth } from "better-auth";
import { emailOTP, isPasswordCompromised } from "better-auth/plugins";
import { Fail, type Env } from "./env";
import { keyed } from "./guard";

// scrypt at OWASP's 32 MiB setting (N 2^15, r 8, p 3). node:crypto is native in Workers; the library would pick its slow JS version.
const N = 32768, R = 8, P = 3;
const derive = (pw: string, salt: Buffer) => new Promise<Buffer>((ok, no) => scrypt(pw.normalize("NFKC"), salt, 64, { N, r: R, p: P, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k as Buffer))));
export async function hashPassword(pw: string) { const salt = randomBytes(16); return `s1:${salt.toString("hex")}:${(await derive(pw, salt)).toString("hex")}`; }
export async function verifyPassword({ hash, password }: { hash: string; password: string }) {
  const [v, salt, key] = hash.split(":");
  if (v !== "s1" || !salt || !key) return false;
  return timingSafeEqual(await derive(password, Buffer.from(salt, "hex")), Buffer.from(key, "hex"));
}

export const SESSION_DAYS = 60;
const FRESH_SECONDS = 15 * 60;

/**
 * Better Auth does codes, sessions and cookies. It is only ever called through auth.api.* below; its own HTTP routes are
 * not mounted, so nothing it adds in an update becomes public by itself.
 * An account starts with an emailed code, so no account exists with an unproven email. A password is an extra the owner can
 * add after that (sign-up by password is off, which also rules out someone "reserving" another person's address).
 */
export function makeAuth(env: Env) {
  const outbox: { code?: string } = {};
  const auth = betterAuth({
    database: env.DB,
    secret: env.AUTH_SECRET,
    baseURL: env.BASE_URL,
    basePath: "/api/auth",
    trustedOrigins: [env.BASE_URL],
    logger: { level: "error" },
    telemetry: { enabled: false },
    rateLimit: { enabled: false }, // src/guard.ts counts instead: per address and per email, strict
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 10, maxPasswordLength: 128, password: { hash: hashPassword, verify: verifyPassword } },
    session: { expiresIn: SESSION_DAYS * 86400, updateAge: 86400, freshAge: FRESH_SECONDS, cookieCache: { enabled: false } },
    verification: { storeIdentifier: { hash: async (id) => keyed(env, "verification", id) } },
    advanced: { cookiePrefix: "pondoven", useSecureCookies: env.BASE_URL.startsWith("https:"), defaultCookieAttributes: { httpOnly: true, sameSite: "lax", path: "/api" } },
    // The sessions table needs neither the visitor's address nor their browser.
    databaseHooks: { session: { create: { before: async (s) => ({ data: { ...s, ipAddress: "", userAgent: "" } }) } } },
    plugins: [emailOTP({ otpLength: 6, expiresIn: 600, allowedAttempts: 5, storeOTP: { hash: async (otp) => keyed(env, "code", otp) }, sendVerificationOTP: async ({ otp }) => { outbox.code = otp; } })],
  });
  return { auth, outbox };
}

export interface Me { id: string; email: string; fresh: boolean; token: string; cookies: string[] }

/** Who is asking? Reads the session from D1 each time, so a logout or a ban works at once. */
export async function whoami(env: Env, req: Request, refresh = false): Promise<Me | null> {
  if (!req.headers.get("cookie")?.includes("pondoven.session_token=")) return null;
  const { response, headers } = await makeAuth(env).auth.api.getSession({ headers: req.headers, query: { disableRefresh: !refresh }, returnHeaders: true });
  if (!response) return null;
  return {
    id: response.user.id, email: response.user.email, token: response.session.token, cookies: headers.getSetCookie(),
    fresh: Date.now() - new Date(response.session.createdAt).getTime() < FRESH_SECONDS * 1000,
  };
}
export async function need(env: Env, req: Request, fresh = false) {
  const me = await whoami(env, req);
  if (!me) throw new Fail(401, "login_first");
  if (fresh && !me.fresh) throw new Fail(403, "login_again");
  return me;
}

export async function checkPassword(env: Env, me: Me, pw: unknown) {
  const row = await env.DB.prepare(`select password from account where "userId" = ? and "providerId" = 'credential'`).bind(me.id).first<{ password: string }>();
  if (typeof pw !== "string" || !pw || pw.length > 128 || !row || !(await verifyPassword({ hash: row.password, password: pw }))) throw new Fail(400, "bad_current");
}

export async function setPassword(env: Env, me: Me, pw: unknown) {
  if (typeof pw !== "string" || pw.length < 10) throw new Fail(400, "password_short");
  if (pw.length > 128) throw new Fail(400, "password_long");
  if (pw.toLowerCase().includes(me.email.split("@")[0]) || new Set(pw).size < 5) throw new Fail(400, "password_weak");
  // Only the first 5 characters of the password's SHA-1 leave the Worker. If that service is down, go on without it.
  if (await isPasswordCompromised(pw).catch(() => false)) throw new Fail(400, "password_leaked");
  const ctx = await makeAuth(env).auth.$context, hash = await hashPassword(pw);
  const has = (await ctx.internalAdapter.findAccounts(me.id)).some((a) => a.providerId === "credential");
  if (has) await ctx.internalAdapter.updatePassword(me.id, hash);
  else await ctx.internalAdapter.linkAccount({ userId: me.id, providerId: "credential", accountId: me.id, password: hash });
  await env.DB.prepare(`delete from session where "userId" = ? and token <> ?`).bind(me.id, me.token).run(); // other devices log in again
}
