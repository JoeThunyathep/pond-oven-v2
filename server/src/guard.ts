import { createHmac } from "node:crypto";
import { Fail, type Env } from "./env";

/** Keyed hash: without AUTH_SECRET the database alone gives away no address, email or code. `use` keeps the purposes apart. */
export const keyed = (env: Env, use: string, s: string) => createHmac("sha256", env.AUTH_SECRET).update(`${use}:${s}`).digest("hex");

export function clientIp(req: Request) {
  const ip = req.headers.get("cf-connecting-ip") || "none";
  if (!ip.includes(":")) return ip;
  // One home gets a whole IPv6 /64, so count that as one visitor.
  const [head, tail] = ip.split("::"), h = head.split(":").filter(Boolean), t = tail ? tail.split(":").filter(Boolean) : [];
  const full = ip.includes("::") ? [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill("0"), ...t] : h;
  return full.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":");
}

/** Codes one visitor may ask for. A phone network puts many people behind one IPv4 address; an IPv6 visitor has plenty of their own.
 *  Raise the IPv4 numbers here before an event where everyone signs up on one Wi-Fi. */
export async function mailLimit(env: Env, req: Request) {
  const ip = clientIp(req), v6 = ip.includes(":");
  await limit(env, "code-ip", ip, v6 ? 10 : 60, 3600);
  await limit(env, "code-ip-day", ip, v6 ? 20 : 300, 86400);
  if (v6) await limit(env, "code-net-day", ip.split(":").slice(0, 3).join(":"), 60, 86400);
}

/** Strict counter in D1: at most `max` per `seconds` for this key. One statement, so parallel requests can't slip past. */
export async function limit(env: Env, name: string, id: string, max: number, seconds: number) {
  const now = Math.floor(Date.now() / 1000), key = `${name}:${keyed(env, "rate", id).slice(0, 24)}`;
  const r = await env.DB.prepare(
    `insert into rate (key, n, reset_at) values (?1, 1, ?2)
     on conflict (key) do update set n = case when reset_at <= ?3 then 1 else n + 1 end, reset_at = case when reset_at <= ?3 then excluded.reset_at else reset_at end
     returning n, reset_at`).bind(key, now + seconds, now).first<{ n: number; reset_at: number }>();
  if (r && r.n > max) throw new Fail(429, "too_many", { wait: Math.max(1, r.reset_at - now) });
}

/** The cheap first gate (per Cloudflare location, approximate): sheds floods before they reach D1 or Turnstile. */
export async function flood(rl: RateLimit, req: Request) {
  if (!(await rl.limit({ key: clientIp(req) })).success) throw new Fail(429, "too_many", { wait: 60 });
}

/** Cookies are SameSite=Lax; this also refuses a write that another site starts. */
export function sameOrigin(req: Request, env: Env) {
  if (req.headers.get("origin") !== env.BASE_URL) throw new Fail(403, "bad_origin");
}

const MAX_BODY = 4096;
export async function body(req: Request, max = MAX_BODY): Promise<Record<string, unknown>> {
  if (!(req.headers.get("content-type") || "").toLowerCase().startsWith("application/json")) throw new Fail(415, "bad_request");
  if (Number(req.headers.get("content-length") || 0) > max) throw new Fail(413, "bad_request");
  const buf = await req.arrayBuffer();
  if (buf.byteLength > max) throw new Fail(413, "bad_request");
  let v: unknown;
  try { v = JSON.parse(new TextDecoder().decode(buf)); } catch { throw new Fail(400, "bad_request"); }
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Fail(400, "bad_request");
  return v as Record<string, unknown>;
}

export async function human(env: Env, req: Request, token: unknown) {
  if (typeof token !== "string" || !token || token.length > 2048) throw new Fail(403, "not_human");
  let r: { success: boolean; hostname?: string; action?: string; "error-codes"?: string[] };
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(8000),
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: token, remoteip: req.headers.get("cf-connecting-ip") || undefined }),
    });
    r = await res.json();
  } catch { throw new Fail(503, "try_later"); } // no answer from Turnstile: closed, never open
  const hosts = env.TURNSTILE_HOSTS.split(",");
  if (!r.success || !hosts.includes(r.hostname || "") || (r.action ?? "") !== env.TURNSTILE_ACTION) {
    console.warn("turnstile refused", { codes: r["error-codes"], hostname: r.hostname, action: r.action });
    throw new Fail(403, "not_human");
  }
}
