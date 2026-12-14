# pondoven-api

Pond Oven's accounts and online rankings: one Cloudflare Worker on `pondoven.aspire-haus.com/api/*` with a D1 database (`pondoven`), in Joe's account
(Workers Paid, $5 a month, since 2026-12-14: needed to email players). Same address as the game, so the login cookie is first-party and there is no CORS.
It deploys by itself; `deploy/ship.sh` never touches it.

## How login works
- Email and a 6-digit code is sign-up, email confirmation and login in one. A password is optional, set from the account page after that. No account can exist with an unproven email.
- Changing the password takes the old one (`current`, 10 wrong ones per 15 minutes) or a login from the last 15 minutes. "Forgot password" is `POST /login/code` with `reset: true`: the same robot check, the same counters per
  inbox and visitor, the same answer and the same time for every address, but a mail goes only to one that has an account. The code logs in, and the page then asks for the new password. A new password logs the other devices out and is announced by mail.
- Better Auth does codes, sessions and cookies, called only through `auth.api.*`. Its own routes are not mounted. Sessions live in D1 and last 60 days from the last use.
- The public name (`player.name`) is English only, unique with look-alikes folded (`Duck1e` = `Duckie`), filtered in `src/names.ts`, and can change once a week.

## Against bots and spam
Turnstile on all login forms (hostname and action checked, closed when it doesn't answer) · Rate Limiting bindings per visitor · strict counters in D1 per visitor and per inbox
(`limit()` in `src/guard.ts`) · one code per 45 s, 5 an hour, 10 a day for an address · 5 wrong tries end a code, and only the browser that asked for it may try (`login_ticket`) · `MAIL_DAILY_CAP` for the whole game · domains that can't receive mail are refused ·
writes only from the game's own origin. The first 3,000 emails a month are in the plan, then $0.35 per 1,000.

## Scores
The game runs on the player's device, so a score can be forged by someone who tries. The server only accepts a play it opened itself, after enough real time for that many pizzas, with numbers the game can
produce, at most 60 an hour. `LEVEL_PIZZAS` in `src/scores.ts` must match the levels (`test/levels.test.ts` checks).

## Progress
`save` holds one JSON per account, packed by `js/cloud-merge.js`; the server only orders the writes (`rev`) and never reads inside. Two devices are merged on the device (`js/cloud-save.js`): counters add up what each
side did since they last agreed, stars and items never go down, choices come from the side that changed them. Device settings, booth nicknames and the play log are never uploaded. `prev` is the copy from a day or more ago:
to repair one player by hand, put it back into `data` and raise `rev`.

## Commands
- `npm i && npm test && npm run check` before every deploy. `npm run types` after changing `wrangler.jsonc`.
- Local: copy `.dev.vars.example` to `.dev.vars`, `npx wrangler d1 migrations apply pondoven --local`, `../deploy/build.sh`, `npm run dev`, open <http://localhost:8790>. Emails land in the log.
- Deploy: `npx wrangler d1 migrations apply pondoven --remote && npx wrangler deploy`. Back: `npx wrangler rollback`.
- Secrets: Doppler `suite-shared/dev_pond_oven` (`POND_AUTH_SECRET`, `POND_TURNSTILE_SECRET`, `POND_ADMIN_EMAILS`), sent by `tools/secrets.sh`. Changing `POND_AUTH_SECRET` logs everyone out.
- Back room for Joe: <https://pondoven.aspire-haus.com/api/admin> after logging in to the game with an address in `POND_ADMIN_EMAILS`: search players, clear a name for good, ban (a ban stays with the inbox after the account is deleted).
- Emergency switch, no game release needed (about 10 s): `npx wrangler deploy --var PAUSE:save` stops syncing, `PAUSE:login` stops new logins, `PAUSE:all` stops the whole API. Players notice nothing in a level: progress stays on the
  device, the rankings show the pond league, and everything catches up after a plain `npx wrangler deploy`.
- A lost or broken database: D1 Time Travel, `npx wrangler d1 time-travel restore pondoven --timestamp <RFC 3339>` (30 days).
