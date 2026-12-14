import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from "obscenity";
import { Fail, type Env } from "./env";

// The name everyone sees on the rankings. English letters only for now (Joe, 2026-12-14).
const SHAPE = /^[A-Za-z](?:[A-Za-z0-9]|[ _-](?=[A-Za-z0-9])){2,15}$/; // 3 to 16, starts with a letter, single separators inside

/** Folds what looks or reads alike: case, separators, digits used as letters, I and l. */
const FOLD: Record<string, string> = { "0": "o", "1": "l", i: "l", "3": "e", "4": "a", "5": "s", "7": "t", "8": "b", "9": "g" };
export const nameKey = (s: string) => s.toLowerCase().replace(/[ _-]/g, "").replace(/./g, (c) => FOLD[c] ?? c);
const READ: Record<string, string> = { ...FOLD, "1": "i", i: "i" };
const squash = (s: string) => s.toLowerCase().replace(/[ _-]/g, "").replace(/./g, (c) => READ[c] ?? c);
const likeL = (t: string) => t.replace(/l/g, "i"); // "Shlt": a small L reads as an I
const words = (s: string) => s.replace(/([a-z])(?=[A-Z])/g, "$1 ").toLowerCase().split(/[ _-]/).map((w) => w.replace(/./g, (c) => READ[c] ?? c));

const matcher = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers });
// Thai names and ordinary words that contain a bad one
const FINE = /(?:[a-z]{2,}(?:aporn|iporn|uporn|mporn|nporn|lporn|rporn|gporn|kporn|eporn))|porn(?:thip|chai|pan|pimol|sak|prapa|tip|napa|sawan|siri|nipa|wipa|pawee|phan|sri)|peacock|hancock|cockatoo|cockatiel|cocktail|dickens|essex|sussex|torpedo|skillet|matsushita|shitake|shiitake|scunthorpe/g;
const NOT_FINE = /gayporn|teenporn|kidporn|childporn|freeporn|hotporn|myporn|loveporn|iloveporn|bigporn|babyporn|watchporn/;
// Wrong anywhere in the name, even split up ("f u c k", "fu-ck")
const ANYWHERE = ["fuck", "phuck", "fuk", "shit", "cunt", "nigg", "bitch", "penis", "vagina", "pussy", "fagg", "whore", "slut", "asshole", "bastard", "hitler", "rapist", "blowjob", "dildo", "hentai", "pedoph", "molest", "motherf",
  "khuay", "kuay", "kuaay", "kvay", "yedmae", "yedma", "yedped", "eedok", "idokthong", "dokthong", "heetad", "heemae", "aihia", "aihear", "aihee", "aisat", "aisus", "aikwai", "ihia", "eehia", "chibhai", "chiphai", "junkrai", "janrai", "sonteen"];
// Wrong only as a word of its own ("hee" is in "cheese")
const ALONE = ["ass", "arse", "sex", "sexy", "sexo", "porn", "porno", "nude", "nudes", "naked", "boobs", "tits", "tit", "cock", "dick", "cum", "anal", "anus", "rape", "nazi", "kkk", "kys", "pedo", "xxx", "milf", "fag", "gook", "chink", "spic", "coon", "retard", "kuy", "kui", "hee", "hum", "hia", "yed", "yet", "sus", "meung", "mung", "goo", "ngo", "taw", "jim", "tad", "wtf", "stfu", "fck", "fuq", "kill", "suicide", "cocaine", "heroin"]
  .filter((w) => !["hum", "yet", "sus", "goo", "ngo", "taw", "jim", "tad", "kui", "mung"].includes(w)); // real words and names: too harmless to refuse

// Nobody may pose as the game, the team, or one of the game's own chefs
const RESERVED = ["admin", "administrator", "moderator", "mod", "support", "official", "staff", "system", "root", "owner", "developer", "dev", "team", "help", "security", "cloudflare", "null", "undefined", "anonymous", "deleted", "player", "guest", "you", "natlada", "ducklingsort", "floatopia", "cupmori", "moonpuff",
  "chefmomo", "chefplum", "chefclover", "chefbiscuit", "chefpuddle", "chefbubble", "grannysali"].map(nameKey);
const RESERVED_WORD = ["admin", "official", "staff", "support", "system", "developer"].map(nameKey);
const RESERVED_IN = ["aspirehaus", "pondoven", "administrator", "moderator", "gamemaster"].map(nameKey);

export type NameFault = "name_shape" | "name_short" | "name_long" | "name_english" | "name_number" | "name_rude" | "name_reserved";
export function nameFault(raw: string): NameFault | null {
  const s = raw.trim();
  if (/[^A-Za-z0-9 _-]/.test(s)) return "name_english";
  if (s.length < 3) return "name_short";
  if (s.length > 16) return "name_long";
  if (!SHAPE.test(s)) return "name_shape";
  if ((s.match(/[0-9]/g) || []).length > 4) return "name_number"; // no phone numbers or birthdays
  const rest = (t: string) => (NOT_FINE.test(t) ? t : t.replace(FINE, " "));
  const flat = squash(s), parts = words(s);
  for (const [f, ws, anywhere, alone] of [[flat, parts, ANYWHERE, ALONE], [likeL(flat), parts.map(likeL), ANYWHERE.map(likeL), ALONE.map(likeL)]] as [string, string[], string[], string[]][]) {
    if (anywhere.some((w) => rest(f).includes(w)) || ws.some((w) => alone.includes(w)) || alone.includes(f)) return "name_rude";
    if (matcher.hasMatch(rest(f)) || matcher.hasMatch(rest(ws.join(" ")))) return "name_rude";
  }
  if (matcher.hasMatch(rest(s.toLowerCase()))) return "name_rude";
  const key = nameKey(s);
  if (RESERVED.includes(key) || s.split(/[ _-]/).some((w) => RESERVED_WORD.includes(nameKey(w))) || RESERVED_IN.some((r) => key.includes(r))) return "name_reserved";
  return null;
}

const CHANGE_DAYS = 7;
export async function setName(env: Env, userId: string, raw: unknown) {
  const name = typeof raw === "string" ? raw.trim().replace(/ +/g, " ") : "";
  const fault = nameFault(name);
  if (fault) throw new Fail(400, fault);
  const now = Date.now(), key = nameKey(name);
  const old = await env.DB.prepare("select name, name_key, named_at, status from player where user_id = ?").bind(userId).first<{ name: string | null; name_key: string | null; named_at: number | null; status: string }>();
  if (old?.status === "banned") throw new Fail(403, "banned");
  if (old?.name === name) return name;
  if (old?.name && old.named_at && now - old.named_at < CHANGE_DAYS * 86400_000) throw new Fail(409, "name_wait", { days: Math.ceil((old.named_at + CHANGE_DAYS * 86400_000 - now) / 86400_000) });
  if (await env.DB.prepare("select 1 from blocked_name where name_key = ?").bind(key).first()) throw new Fail(400, "name_rude");
  try {
    await env.DB.prepare(`insert into player (user_id, name, name_key, named_at) values (?1, ?2, ?3, ?4)
      on conflict (user_id) do update set name = ?2, name_key = ?3, named_at = ?4 where status = 'ok'`).bind(userId, name, key, now).run();
  } catch (e) {
    if (/unique/i.test(String(e))) throw new Fail(409, "name_taken", { ideas: await ideas(env, name) });
    throw e;
  }
  return name;
}
async function ideas(env: Env, name: string) {
  const base = name.slice(0, 13).replace(/[ _-]+$/, ""), out: string[] = [];
  for (let i = 0; i < 6 && out.length < 3; i++) {
    const n = `${base} ${10 + (crypto.getRandomValues(new Uint8Array(1))[0] % 90)}`;
    if (!out.includes(n) && !nameFault(n) && !(await env.DB.prepare("select 1 from player where name_key = ?").bind(nameKey(n)).first())) out.push(n);
  }
  return out;
}
