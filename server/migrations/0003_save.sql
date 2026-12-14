-- A player's progress, as js/cloud-merge.js packs it. The server never reads inside: it only keeps the order of writes.
-- trail: the ids of the last writes, so a device whose answer got lost can tell that its write arrived. prev: the copy from a day or more ago, for repairs by hand.
create table save (
  user_id text primary key references "user" ("id") on delete cascade,
  rev integer not null, data text not null, trail text not null, at integer not null, prev text, prev_at integer
) without rowid;
