-- Resumify AI — Supabase PostgreSQL Schema
-- Run this script once in your Supabase Dashboard -> SQL Editor

create table if not exists public.users (
  id text primary key,
  email text unique not null,
  full_name text not null,
  password_hash text not null,
  password_salt text not null,
  reset_code_hash text,
  reset_code_expires_at text,
  profile jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.resumes (
  id text primary key,
  user_id text not null references public.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_resumes_user_updated
  on public.resumes(user_id, updated_at desc);

create table if not exists public.cover_letters (
  id text primary key,
  user_id text not null references public.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_cover_letters_user_updated
  on public.cover_letters(user_id, updated_at desc);

create table if not exists public.applications (
  id text primary key,
  user_id text not null references public.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists idx_applications_user_updated
  on public.applications(user_id, updated_at desc);

create table if not exists public.interviews (
  id text primary key,
  user_id text not null references public.users(id) on delete cascade,
  data jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_interviews_user_created
  on public.interviews(user_id, created_at desc);

create table if not exists public.saved_jobs (
  user_id text not null references public.users(id) on delete cascade,
  job_id text not null,
  saved_at timestamptz not null default now(),
  primary key (user_id, job_id)
);

create table if not exists public.activities (
  id text primary key,
  user_id text not null references public.users(id) on delete cascade,
  data jsonb not null,
  timestamp timestamptz not null default now()
);

create index if not exists idx_activities_user_ts
  on public.activities(user_id, timestamp desc);

-- Enable Row-Level Security on all tables so direct anon client access is blocked.
-- The Resumify AI backend authenticates requests and accesses Supabase with the server-side Service Role key.
alter table public.users enable row level security;
alter table public.resumes enable row level security;
alter table public.cover_letters enable row level security;
alter table public.applications enable row level security;
alter table public.interviews enable row level security;
alter table public.saved_jobs enable row level security;
alter table public.activities enable row level security;
