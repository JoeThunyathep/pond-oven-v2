import { Fail, type Env } from "./env";

// Pizzas per level: js/levels/ through dayDef(n).orders. test/levels.test.ts fails when the game changes them.
// Only ever add at the end: pages that are still open know fewer levels, and theirs must keep their numbers.
export const LEVEL_PIZZAS = [2, 2, 3, 3, 3, 3, 3, 3, 3, 4, 3, 3, 3, 4, 4, 4, 4, 4, 5, 3, /* book 2 */ 3, 4, 4, 4, 4, 3, 4, 4, 5, 4];
// The game runs on the player's device, so a score can't be proven. What the server does hold them to: a play it opened
// itself, enough real time for that many pizzas, numbers the game can produce, and a limit on plays per hour.
const SECONDS_PER_PIZZA = 12;
const OPEN_FOR = 3 * 3600_000;

const bkk = (t: number) => new Date(t + 7 * 3600_000);
export const dateOf = (t: number) => bkk(t).toISOString().slice(0, 10);
export const weekOf = (t: number) => { const d = bkk(t); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
/** Sunday, Wednesday and Saturday are three-pizza days (dailyInfo() in js/game.js) */
export const dailyPizzas = (date: string) => ([0, 3, 6].includes(new Date(date + "T12:00:00Z").getUTCDay()) ? 3 : 1);

const int = (v: unknown, lo: number, hi: number) => { if (!Number.isInteger(v) || (v as number) < lo || (v as number) > hi) throw new Fail(400, "bad_score"); return v as number; };

async function named(env: Env, userId: string) {
  const p = await env.DB.prepare("select name, status from player where user_id = ?").bind(userId).first<{ name: string | null; status: string }>();
  if (p?.status === "banned") throw new Fail(403, "banned");
  if (!p?.name) throw new Fail(409, "name_first");
}

export async function startRun(env: Env, userId: string, b: Record<string, unknown>) {
  await named(env, userId);
  const kind = b.kind === "daily" ? "daily" : b.kind === "level" ? "level" : null;
  if (!kind) throw new Fail(400, "bad_request");
  const level = kind === "level" ? int(b.level, 1, LEVEL_PIZZAS.length) : null, now = Date.now(), id = crypto.randomUUID();
  await env.DB.batch([ // one pizza oven per player: a new play ends the one that was left open
    env.DB.prepare("delete from run where user_id = ? and finished_at is null").bind(userId),
    env.DB.prepare("insert into run (id, user_id, kind, level, date, started_at) values (?, ?, ?, ?, ?, ?)").bind(id, userId, kind, level, dateOf(now), now),
  ]);
  return { id };
}

export async function finishRun(env: Env, userId: string, id: string, b: Record<string, unknown>) {
  await named(env, userId);
  const now = Date.now();
  const run = await env.DB.prepare("select kind, level, date, started_at, finished_at from run where id = ? and user_id = ?").bind(id, userId).first<{ kind: string; level: number; date: string; started_at: number; finished_at: number | null }>();
  if (!run) throw new Fail(404, "no_run");
  if (run.finished_at) throw new Fail(409, "run_closed");
  const spent = now - run.started_at, pizzas = run.kind === "level" ? LEVEL_PIZZAS[run.level - 1] : dailyPizzas(run.date);
  if (spent > OPEN_FOR) throw new Fail(409, "run_closed");
  const stars = run.kind === "level" ? int(b.stars, 0, 3) : 0, score = run.kind === "daily" ? int(b.score, 0, 100) : 0, seconds = run.kind === "daily" ? int(b.seconds, 0, 10800) : 0;
  const shut = await env.DB.prepare("update run set finished_at = ?1 where id = ?2 and finished_at is null returning id").bind(now, id).first();
  if (!shut) throw new Fail(409, "run_closed");
  if (spent < pizzas * SECONDS_PER_PIZZA * 1000) throw new Fail(400, "too_fast");

  if (run.kind === "daily") {
    if (seconds * 1000 > spent + 5000 || seconds < pizzas * 8) throw new Fail(400, "bad_score");
    await env.DB.prepare(`insert into daily_best (user_id, date, score, seconds, at) values (?1, ?2, ?3, ?4, ?5)
      on conflict (user_id, date) do update set score = ?3, seconds = ?4, at = ?5 where ?3 > score or (?3 = score and ?4 < seconds)`).bind(userId, run.date, score, seconds, now).run();
    return { ok: true };
  }
  const bump = env.DB.prepare(`insert into tally (user_id, period, levels, stars, pizzas, at) values (?1, ?2, ?3, ?4, ?5, ?6)
    on conflict (user_id, period) do update set levels = levels + ?3, stars = stars + ?4, pizzas = pizzas + ?5, at = ?6`);
  const cleared = stars > 0 ? 1 : 0;
  await env.DB.batch([
    env.DB.prepare("insert into level_best (user_id, level, stars) values (?1, ?2, ?3) on conflict (user_id, level) do update set stars = max(stars, ?3)").bind(userId, run.level, stars),
    bump.bind(userId, "d:" + dateOf(now), cleared, stars, pizzas, now),
    bump.bind(userId, "w:" + weekOf(now), cleared, stars, pizzas, now),
    // all time: each level counts once, with its best stars; pizzas keep adding up
    env.DB.prepare(`insert into tally (user_id, period, levels, stars, pizzas, at)
      select ?1, 'all', count(*) filter (where stars > 0), sum(stars), ?2, ?3 from level_best where user_id = ?1
      on conflict (user_id, period) do update set levels = excluded.levels, stars = excluded.stars, pizzas = pizzas + ?2, at = ?3`).bind(userId, pizzas, now),
  ]);
  return { ok: true };
}

const TOP = 50;
export async function board(env: Env, which: string, userId: string | null) {
  const now = Date.now();
  if (which === "challenge") {
    const date = dateOf(now);
    const q = `select p.user_id as uid, p.name, b.score, b.seconds, row_number() over (order by b.score desc, b.seconds, b.at) as rank
      from daily_best b join player p on p.user_id = b.user_id where b.date = ?1 and p.status = 'ok' and p.name is not null`;
    return pack(env, q, [date], userId, { board: which, date });
  }
  const period = which === "all" ? "all" : which === "day" ? "d:" + dateOf(now) : which === "week" ? "w:" + weekOf(now) : null;
  if (!period) throw new Fail(400, "bad_request");
  const q = `select p.user_id as uid, p.name, t.score, t.levels, t.stars, t.pizzas, row_number() over (order by t.score desc, t.at) as rank
    from tally t join player p on p.user_id = t.user_id where t.period = ?1 and p.status = 'ok' and p.name is not null and t.score > 0`;
  return pack(env, q, [period], userId, { board: which });
}
async function pack(env: Env, q: string, args: string[], userId: string | null, head: Record<string, unknown>) {
  type Row = { uid: string; rank: number } & Record<string, unknown>;
  const { results } = await env.DB.prepare(`with r as (${q}) select r.*, (select count(*) from r) as total from r where rank <= ${TOP} or uid = ?2 order by rank`).bind(...args, userId || "").all<Row & { total: number }>();
  const total = results[0]?.total ?? 0;
  // The account id stays on the server.
  const clean = results.map(({ uid, total: _t, ...r }) => ({ ...r, me: uid === userId }));
  return { ...head, total, rows: clean.filter((r) => r.rank <= TOP), me: clean.find((r) => r.me) ?? null };
}
