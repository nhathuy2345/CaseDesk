create table if not exists public.cases (
  id text primary key,
  code text not null,
  title text not null,
  status text not null check (status in ('DRAFT', 'IN_RESEARCH', 'PUBLISHED')),
  deleted_at timestamptz,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists cases_status_idx
  on public.cases (status)
  where deleted_at is null;

create index if not exists cases_deleted_at_idx
  on public.cases (deleted_at);

create or replace function public.set_cases_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists cases_set_updated_at on public.cases;
create trigger cases_set_updated_at
before update on public.cases
for each row execute procedure public.set_cases_updated_at();

alter table public.cases enable row level security;
