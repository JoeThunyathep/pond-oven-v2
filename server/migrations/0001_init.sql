-- Better Auth 1.7 tables (compiled with getMigrations; keep the names and cases as they are)
create table "user" ("id" text not null primary key, "name" text not null, "email" text not null unique, "emailVerified" integer not null, "image" text, "createdAt" date not null, "updatedAt" date not null);
create table "session" ("id" text not null primary key, "expiresAt" date not null, "token" text not null unique, "createdAt" date not null, "updatedAt" date not null, "ipAddress" text, "userAgent" text, "userId" text not null references "user" ("id") on delete cascade);
create table "account" ("id" text not null primary key, "accountId" text not null, "providerId" text not null, "userId" text not null references "user" ("id") on delete cascade, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" date, "refreshTokenExpiresAt" date, "scope" text, "password" text, "createdAt" date not null, "updatedAt" date not null);
create table "verification" ("id" text not null primary key, "identifier" text not null, "value" text not null, "expiresAt" date not null, "createdAt" date not null, "updatedAt" date not null);
create index "session_userId_idx" on "session" ("userId");
create index "account_userId_idx" on "account" ("userId");
create index "verification_identifier_idx" on "verification" ("identifier");

-- The public side of a player. name_key is the name with look-alike characters folded, so "Duck1e" can't pose as "Duckie".
create table player (
  user_id text primary key references "user" ("id") on delete cascade,
  name text, name_key text unique, named_at integer,
  status text not null default 'ok' check (status in ('ok', 'banned'))
);
create table blocked_name (name_key text primary key, at integer not null);

-- One play. The server opens it and closes it, so a score needs real time between the two.
create table run (
  id text primary key, user_id text not null references "user" ("id") on delete cascade,
  kind text not null check (kind in ('level', 'daily')), level integer, date text not null,
  started_at integer not null, finished_at integer
);
create index run_open on run (finished_at, started_at);

create table level_best (
  user_id text not null references "user" ("id") on delete cascade, level integer not null, stars integer not null,
  primary key (user_id, level)
) without rowid;
-- period: 'all', 'd:2026-12-14' or 'w:2026-12-14' (the Monday), Bangkok time
create table tally (
  user_id text not null references "user" ("id") on delete cascade, period text not null,
  levels integer not null default 0, stars integer not null default 0, pizzas integer not null default 0,
  score integer generated always as (stars * 40 + levels * 25 + pizzas * 5) stored, at integer not null,
  primary key (user_id, period)
) without rowid;
create index tally_rank on tally (period, score desc, at);
create table daily_best (
  user_id text not null references "user" ("id") on delete cascade, date text not null,
  score integer not null, seconds integer not null, at integer not null,
  primary key (user_id, date)
) without rowid;
create index daily_rank on daily_best (date, score desc, seconds, at);

create table rate (key text primary key, n integer not null, reset_at integer not null) without rowid;
create index rate_reset on rate (reset_at);
