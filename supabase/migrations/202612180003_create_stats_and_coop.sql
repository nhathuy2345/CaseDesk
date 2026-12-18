create table if not exists public.case_stats (
  slug text primary key,
  total_solved integer not null default 0,
  ranks jsonb not null default '{"S":0,"A":0,"B":0,"C":0}'::jsonb,
  wrong_by_step jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.coop_rooms (
  room_code text primary key,
  slug text not null default '',
  pinned jsonb not null default '[]'::jsonb,
  current_step integer not null default 0,
  solved boolean not null default false,
  rank text,
  members jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
