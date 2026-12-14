import { Fail, type Env } from "./env";

/** → the lower-case address, or Fail. Plain ASCII only: look-alike domains are a phishing tool and nobody signs up with one here. */
export function cleanEmail(v: unknown) {
  const s = typeof v === "string" ? v.trim().toLowerCase() : "";
  if (s.length > 254 || !/^[a-z0-9](?:[a-z0-9._+'-]{0,62}[a-z0-9_+-])?@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/.test(s) || s.includes("..")) throw new Fail(400, "bad_email");
  return s;
}

/** One inbox, one key: "a.b+x@gmail.com" is "ab@gmail.com". For limits and bans only; the account keeps the address as typed. */
export function inbox(email: string) {
  const [name, host] = email.split("@"), base = name.split("+")[0] || name, gmail = host === "gmail.com" || host === "googlemail.com";
  return gmail ? `${base.replace(/\./g, "")}@gmail.com` : `${base}@${host}`;
}

/** A domain that can't receive mail is a typo or a bot. Saves the sender's reputation from bounces; unsure means yes. */
export async function canReceive(email: string) {
  const ask = async (type: string) => {
    const r = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(email.split("@")[1])}&type=${type}`, { headers: { accept: "application/dns-json" }, signal: AbortSignal.timeout(2500) });
    return (await r.json()) as { Status: number; Answer?: { type: number; data: string }[] };
  };
  try {
    const mx = await ask("MX");
    if (mx.Status === 3) return false; // no such domain
    if (mx.Status !== 0) return true;
    const rows = (mx.Answer || []).filter((a) => a.type === 15);
    if (rows.length) return !rows.every((a) => /^\d+\s+\.$/.test(a.data.trim())); // "0 ." = this domain takes no mail
    const a = await ask("A");
    return a.Status !== 0 || (a.Answer || []).some((x) => x.type === 1);
  } catch { return true; }
}

const page = (inner: string) => `<!doctype html><html><body style="margin:0;background:#e4c8a5;padding:24px 12px;font-family:-apple-system,'Segoe UI',Tahoma,sans-serif;color:#4a2212">
<table role="presentation" width="100%"><tr><td align="center"><table role="presentation" width="100%" style="max-width:440px;background:#fff3dc;border:2px solid #9b6d49;border-radius:20px"><tr><td style="padding:28px 24px;text-align:center">
<div style="font-size:24px;font-weight:700;color:#2a8c7a">Pond Oven</div>${inner}</td></tr></table></td></tr></table></body></html>`;

export async function sendMail(env: Env, to: string, subject: string, text: string, html: string) {
  // Never let a flood of requests run up the bill: one cap for the whole game per day (UTC).
  const day = new Date().toISOString().slice(0, 10), now = Math.floor(Date.now() / 1000);
  const r = await env.DB.prepare("insert into rate (key, n, reset_at) values (?1, 1, ?2) on conflict (key) do update set n = n + 1 returning n").bind("mail:" + day, now + 2 * 86400).first<{ n: number }>();
  if (r && r.n > Number(env.MAIL_DAILY_CAP)) { console.error("daily mail cap reached", r.n); throw new Fail(503, "mail_busy"); }
  try {
    const r = await env.EMAIL.send({ from: { email: env.MAIL_FROM, name: "Pond Oven" }, replyTo: env.MAIL_REPLY, to, subject, text, html: page(html) });
    console.log("mail sent", r.messageId);
  } catch (e) {
    const code = (e as { code?: string }).code || (e as Error).message;
    console.error("mail failed", code);
    await env.DB.prepare("insert into rate (key, n, reset_at) values (?1, 1, ?2) on conflict (key) do update set n = n + 1").bind("mailfail:" + day, now + 2 * 86400).run(); // shown on the admin page
    if (code === "E_DAILY_LIMIT_EXCEEDED") throw new Fail(503, "mail_busy"); // Cloudflare's own quota for a young account
    if (code === "E_RECIPIENT_SUPPRESSED" || code === "E_RECIPIENT_NOT_ALLOWED") throw new Fail(400, "mail_refused");
    throw new Fail(502, "mail_failed");
  }
}

export function codeMail(env: Env, to: string, code: string) {
  const text = `รหัสเข้า Pond Oven ของคุณคือ ${code}\nใช้ได้ 10 นาที อย่าบอกรหัสนี้กับใคร\nถ้าไม่ได้ขอรหัส ไม่ต้องทำอะไร\n\nYour Pond Oven code is ${code}\nIt works for 10 minutes. Don't share it with anyone.\nIf you didn't ask for it, ignore this email.\n\n${env.BASE_URL}`;
  const html = `<p style="font-size:16px;line-height:1.6;margin:16px 0 8px">รหัสเข้าเกมของคุณ<br><span style="font-size:14px;color:#8a5a3c">Your code</span></p>
<div style="font-size:36px;font-weight:700;letter-spacing:8px;background:#fff;border:2px dashed #d9a15e;border-radius:14px;padding:14px 0 14px 8px">${code}</div>
<p style="font-size:14px;line-height:1.7;margin:18px 0 0">ใช้ได้ 10 นาที อย่าบอกรหัสนี้กับใคร ถ้าไม่ได้ขอรหัส ไม่ต้องทำอะไร</p>
<p style="font-size:13px;line-height:1.6;margin:8px 0 0;color:#8a5a3c">It works for 10 minutes. Don't share it with anyone. If you didn't ask for it, ignore this email.</p>`;
  return sendMail(env, to, `${code} คือรหัสเข้า Pond Oven · Your code`, text, html);
}

export function passwordMail(env: Env, to: string) {
  const text = `รหัสผ่าน Pond Oven ของคุณเพิ่งถูกตั้งหรือเปลี่ยน\nถ้าไม่ใช่คุณ เข้าเกมด้วยรหัสทางอีเมล แล้วตั้งรหัสผ่านใหม่ทันที\n\nYour Pond Oven password was just set or changed.\nIf that wasn't you, log in with an email code and set a new password right away.\n\n${env.BASE_URL}`;
  return sendMail(env, to, "รหัสผ่านของคุณเปลี่ยนแล้ว · Your Pond Oven password changed", text, text.split("\n\n").slice(0, 2).map((p) => `<p style="font-size:15px;line-height:1.7">${p.replace(/\n/g, "<br>")}</p>`).join(""));
}
