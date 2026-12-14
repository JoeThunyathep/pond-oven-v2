-- The browser that asked for a code gets a ticket; only the newest ticket for an address may try codes. Keys are HMACs, never the address.
create table login_ticket (email_key text primary key, ticket text not null, expires_at integer not null) without rowid;
-- A ban outlives the account, so deleting it and signing up again doesn't lift it.
create table banned_email (email_key text primary key, at integer not null) without rowid;
create index run_mine on run (user_id, finished_at);
