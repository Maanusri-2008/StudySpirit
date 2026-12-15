create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  password_hash text not null,
  course text not null default '',
  daily_hours double precision not null,
  rest_days integer[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null,
  color text not null,
  exam_date timestamptz,
  finish_by timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  name text not null,
  difficulty text not null check (difficulty in ('Easy', 'Medium', 'Hard')),
  importance text not null check (importance in ('Low', 'Medium', 'High')),
  done boolean not null default false,
  done_at timestamptz,
  scheduled_date timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists subjects_user_id_idx on public.subjects(user_id);
create index if not exists topics_user_id_idx on public.topics(user_id);
create index if not exists topics_subject_id_idx on public.topics(subject_id);

alter table public.users enable row level security;
alter table public.subjects enable row level security;
alter table public.topics enable row level security;

grant usage on schema public to service_role;
grant all privileges on table public.users, public.subjects, public.topics to service_role;
