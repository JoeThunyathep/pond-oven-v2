import { Fail, type Env } from "./env";

export const MAX_SAVE = 48 * 1024; // a finished game is about 8 KB; browsers send at most 64 KB while a page closes
const DAY = 86400_000;
type Row = { rev: number; data: string; trail: string; at: number };
const full = (r: Row) => ({ rev: r.rev, at: r.at, trail: JSON.parse(r.trail) as string[], data: JSON.parse(r.data) as unknown });

/** since: the number the device already has; then only the number comes back */
export async function getSave(env: Env, userId: string, since: number) {
  const r = await env.DB.prepare("select rev, data, trail, at from save where user_id = ?").bind(userId).first<Row>();
  if (!r) return { rev: 0 };
  return r.rev === since ? { rev: r.rev, at: r.at } : full(r);
}

export async function putSave(env: Env, userId: string, b: Record<string, unknown>) {
  const { rev, by, data } = b as { rev: unknown; by: unknown; data: { v?: unknown; save?: unknown; daily?: unknown } };
  const obj = (v: unknown) => !!v && typeof v === "object" && !Array.isArray(v);
  if (!Number.isInteger(rev) || (rev as number) < 0 || typeof by !== "string" || !/^[\w-]{8,40}$/.test(by) || !obj(data) || !Number.isInteger(data.v) || !obj(data.save) || !obj(data.daily)) throw new Fail(400, "bad_request");
  const text = JSON.stringify(data), now = Date.now();
  // One statement each, so of two devices that build on the same number exactly one wins.
  const r = rev === 0
    ? await env.DB.prepare("insert into save (user_id, rev, data, trail, at) values (?1, 1, ?2, json_array(?3), ?4) on conflict (user_id) do nothing returning rev").bind(userId, text, by, now).first<{ rev: number }>()
    : await env.DB.prepare(`update save set rev = rev + 1, data = ?2, at = ?4,
        trail = (select json_group_array(value) from (select value from (select ?3 as value, -1 as k union all select value, key as k from json_each(save.trail)) order by k limit 10)),
        prev = case when prev_at is null or prev_at < ?4 - ${DAY} then data else prev end, prev_at = case when prev_at is null or prev_at < ?4 - ${DAY} then ?4 else prev_at end
        where user_id = ?1 and rev = ?5 returning rev`).bind(userId, text, by, now, rev).first<{ rev: number }>();
  return r ? { ok: true, rev: r.rev, at: now } : { ok: false };
}
