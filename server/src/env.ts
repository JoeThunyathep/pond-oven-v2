export interface Env {
  DB: D1Database;
  EMAIL: SendEmail;
  RL_AUTH: RateLimit;
  RL_API: RateLimit;
  BASE_URL: string;
  MAIL_FROM: string;
  MAIL_REPLY: string;
  MAIL_DAILY_CAP: string;
  TURNSTILE_SITEKEY: string;
  TURNSTILE_HOSTS: string;
  TURNSTILE_ACTION: string;
  AUTH_SECRET: string;
  TURNSTILE_SECRET: string;
  ADMIN_EMAILS: string;
  /** The emergency switch: "" | "save" | "login" | "all" */
  PAUSE: string;
}

/** An answer the game can show: `code` is what js/account.js translates. */
export class Fail extends Error {
  constructor(public status: 400 | 401 | 403 | 404 | 409 | 413 | 415 | 429 | 502 | 503, public code: string, public extra: Record<string, unknown> = {}) { super(code); }
}
