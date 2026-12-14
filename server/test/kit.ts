import { createExecutionContext, waitOnExecutionContext } from "cloudflare:test";
import { env as raw } from "cloudflare:workers";
import { vi } from "vitest";
import { app } from "../src/index";
import type { Env } from "../src/env";

export const ORIGIN = "https://pondoven.aspire-haus.com";
export const mails: { to: string; subject: string; text: string; html: string }[] = [];
export const net = { turnstile: { success: true, hostname: "pondoven.aspire-haus.com", action: "login" } as Record<string, unknown>, mx: "10 mx.example.com." as string | null, nx: false, leaked: "" };
export const env: Env = {
  ...(raw as unknown as Env), // a local .dev.vars must not change what is tested:
  BASE_URL: ORIGIN, MAIL_REPLY: "r@example.com", TURNSTILE_HOSTS: "pondoven.aspire-haus.com", TURNSTILE_ACTION: "login", TURNSTILE_SITEKEY: "k", AUTH_SECRET: "test-secret-test-secret-test-secret-1", TURNSTILE_SECRET: "t", ADMIN_EMAILS: "Boss@example.com",
  EMAIL: { send: async (m: { to: string; subject: string; text: string; html: string }) => { mails.push(m); return { messageId: "x" }; } } as unknown as SendEmail,
  PAUSE: "", RL_AUTH: { limit: async () => ({ success: true }) } as RateLimit, RL_API: { limit: async () => ({ success: true }) } as RateLimit,
};
export function stubNet() {
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const u = String(input instanceof Request ? input.url : input);
    if (u.includes("turnstile")) return Response.json(net.turnstile);
    if (u.includes("dns-query")) return Response.json(net.nx ? { Status: 3 } : { Status: 0, Answer: net.mx ? [{ type: 15, data: net.mx }] : [] });
    if (u.includes("pwnedpasswords")) return new Response(net.leaked);
    throw new Error("unexpected fetch " + u);
  });
}

/** One visitor with their own cookies and address. */
export class Visitor {
  jar = new Map<string, string>();
  raw: string[] = [];
  constructor(public ip = `10.${[0, 0, 0].map(() => Math.floor(Math.random() * 250)).join(".")}`) {}
  async call(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
    const h = new Headers({ origin: ORIGIN, "cf-connecting-ip": this.ip, ...headers });
    if (body !== undefined) h.set("content-type", headers["content-type"] || "application/json");
    if (this.jar.size) h.set("cookie", [...this.jar].map(([k, v]) => `${k}=${v}`).join("; "));
    const ctx = createExecutionContext();
    const res = await app.fetch(new Request(ORIGIN + "/api" + path, { method, headers: h, body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body) }), env, ctx);
    await waitOnExecutionContext(ctx);
    this.raw = res.headers.getSetCookie();
    for (const c of this.raw) { const [kv] = c.split(";"), i = kv.indexOf("="); if (/max-age=0/i.test(c) || !kv.slice(i + 1)) this.jar.delete(kv.slice(0, i)); else this.jar.set(kv.slice(0, i), kv.slice(i + 1)); }
    const text = await res.text();
    return { status: res.status, headers: res.headers, text, json: text.startsWith("{") ? JSON.parse(text) : null };
  }
  async askCode(email: string, reset?: boolean) { const r = await this.call("POST", "/login/code", { email, human: "t", reset }); return { ...r, code: r.status === 200 ? mails.at(-1)!.subject.slice(0, 6) : "" }; }
  async login(email: string, name?: string) {
    const { code } = await this.askCode(email), r = await this.call("POST", "/login/verify", { email, code });
    if (name) await this.call("PUT", "/me/name", { name });
    return r;
  }
}
let n = 0;
export const someone = () => `p${++n}.${Math.random().toString(36).slice(2, 8)}@example.com`;
export const forget = () => env.DB.prepare("delete from rate").run();
