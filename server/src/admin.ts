import type { Context } from "hono";
import { inbox } from "./email";
import { Fail, type Env } from "./env";
import { keyed } from "./guard";

const mask = (email: string) => email.replace(/^(.{1,2})[^@]*/, "$1***");

export async function players(env: Env, q: string) {
  const find = q.trim().toLowerCase().slice(0, 100);
  const [list, sum] = await env.DB.batch([
    env.DB.prepare(`select u.id, u.email, u."createdAt" as joined, p.name, coalesce(p.status, 'ok') as status, coalesce(t.score, 0) as score, coalesce(t.pizzas, 0) as pizzas
      from "user" u left join player p on p.user_id = u.id left join tally t on t.user_id = u.id and t.period = 'all'
      where ?1 = '' or instr(lower(p.name), ?1) > 0 or instr(u.email, ?1) > 0 order by u."createdAt" desc limit 100`).bind(find),
    env.DB.prepare(`select (select count(*) from "user") as accounts, (select count(*) from player where name is not null) as named, (select count(*) from player where status = 'banned') as banned,
      (select coalesce(sum(n), 0) from rate where key = 'mail:' || date('now')) as mails, (select coalesce(sum(n), 0) from rate where key = 'mailfail:' || date('now')) as fails`),
  ]);
  return { sum: sum.results[0], rows: (list.results as { email: string }[]).map((r) => ({ ...r, email: mask(r.email) })) };
}

export async function act(env: Env, id: string, action: unknown) {
  const p = await env.DB.prepare(`select u.id, u.email, p.name_key from "user" u left join player p on p.user_id = u.id where u.id = ?`).bind(id).first<{ email: string; name_key: string | null }>();
  if (!p) throw new Fail(404, "not_found");
  const mail = keyed(env, "ban", inbox(p.email));
  if (action === "ban") {
    await env.DB.batch([
      env.DB.prepare("insert into player (user_id, status) values (?1, 'banned') on conflict (user_id) do update set status = 'banned'").bind(id),
      env.DB.prepare("insert or ignore into banned_email (email_key, at) values (?, ?)").bind(mail, Date.now()),
      env.DB.prepare(`delete from session where "userId" = ?`).bind(id),
    ]);
  } else if (action === "unban") await env.DB.batch([
    env.DB.prepare("update player set status = 'ok' where user_id = ?").bind(id), env.DB.prepare("delete from banned_email where email_key = ?").bind(mail),
  ]);
  else if (action === "clear-name") { // the name leaves the rankings, nobody can take it again, and the player picks another
    if (p.name_key) await env.DB.batch([
      env.DB.prepare("insert or ignore into blocked_name (name_key, at) values (?, ?)").bind(p.name_key, Date.now()),
      env.DB.prepare("update player set name = null, name_key = null, named_at = null where user_id = ?").bind(id),
    ]);
  } else throw new Fail(400, "bad_request");
  console.log("admin", action, id);
  return { ok: true };
}

export function adminPage(c: Context) {
  const nonce = crypto.randomUUID().replace(/-/g, "");
  c.header("content-security-policy", `default-src 'none'; connect-src 'self'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; frame-ancestors 'none'; base-uri 'none'`);
  c.header("x-robots-tag", "noindex");
  return c.html(`<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Pond Oven · หลังบ้าน</title>
<style nonce="${nonce}">
*{box-sizing:border-box}body{margin:0;background:#f3e3cb;color:#4a2212;font:16px/1.5 -apple-system,"Segoe UI",Tahoma,sans-serif;padding:16px}main{max-width:860px;margin:auto}h1{font-size:22px;margin:0 0 4px}
#sum{color:#7a5238;margin:0 0 14px}input{width:100%;font:inherit;padding:10px 14px;border:2px solid #c8a581;border-radius:12px;background:#fff}
.p{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;background:#fff8ea;border:1px solid #dcc09a;border-radius:14px;padding:12px 14px;margin:10px 0}.p>div{flex:1 1 220px;min-width:0}.p b{font-size:17px}.p small{display:block;color:#7a5238;overflow-wrap:anywhere}
button{font:inherit;min-height:44px;padding:0 14px;border-radius:12px;border:1px solid #9b6d49;background:#fff;color:#4a2212;cursor:pointer}button.bad{background:#b03a2a;border-color:#b03a2a;color:#fff}.off{opacity:.62}
</style><main><h1>Pond Oven · หลังบ้าน</h1><p id="sum">กำลังโหลด…</p><input id="q" type="search" placeholder="ค้นหาชื่อหรืออีเมล" aria-label="ค้นหาชื่อหรืออีเมล"><div id="list"></div></main>
<script nonce="${nonce}">
const $=(s)=>document.querySelector(s),el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
async function load(){const r=await fetch("/api/admin/players?q="+encodeURIComponent($("#q").value));
 if(!r.ok){$("#list").replaceChildren();$("#sum").textContent=r.status===429?"เรียกถี่ไป รอสักครู่":"เข้าเกมแล้ว login ด้วยอีเมลของแอดมินก่อน แล้วเปิดหน้านี้ใหม่";return}
 const d=await r.json();$("#sum").textContent="บัญชี "+d.sum.accounts+" · ตั้งชื่อแล้ว "+d.sum.named+" · ระงับ "+d.sum.banned+" · อีเมลที่ส่งวันนี้ "+d.sum.mails+(d.sum.fails?" (ไม่สำเร็จ "+d.sum.fails+")":"");
 $("#list").replaceChildren(...d.rows.map((p)=>{const row=el("div",null,"p"+(p.status==="banned"?" off":"")),i=el("div");i.append(el("b",p.name||"(ยังไม่ตั้งชื่อ)"),el("small",p.email+" · "+p.score+" คะแนน · "+p.pizzas+" ถาด · "+(p.status==="banned"?"ถูกระงับ":"ปกติ")));row.append(i);
  const b=(t,a,c,q)=>{const x=el("button",t,c);x.onclick=async()=>{if(q&&!confirm(q))return;x.disabled=true;const r=await fetch("/api/admin/players/"+p.id,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:a})});if(!r.ok)alert("ทำไม่สำเร็จ");load()};row.append(x)};
  if(p.name)b("ลบชื่อ","clear-name","","ลบชื่อ “"+p.name+"” และห้ามใช้ชื่อนี้อีก?");p.status==="banned"?b("เลิกระงับ","unban"):b("ระงับ","ban","bad","ระงับผู้เล่นคนนี้?");return row}))}
let t;$("#q").oninput=()=>{clearTimeout(t);t=setTimeout(load,300)};load();
</script></html>`);
}
