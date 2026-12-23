-- =====================================================================
-- COQUETTE PINK LILY BIRTHDAY BOOK ECOSYSTEM - SUPABASE SCHEMA
-- Run this script in your Supabase Project -> SQL Editor -> Click 'Run'
-- =====================================================================

-- 1. Table: birthday_config (Stores slide 1-4 data, music, envelope settings, etc.)
create table if not exists public.birthday_config (
  id text primary key default 'main',
  general jsonb not null default '{}'::jsonb,
  slide1 jsonb not null default '{}'::jsonb,
  slide2 jsonb not null default '{}'::jsonb,
  slide3 jsonb not null default '{}'::jsonb,
  admin_pin text default '1234',
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 2. Table: friends_wishes (Stores birthday wishes submitted by friends)
create table if not exists public.friends_wishes (
  id text primary key,
  name text not null,
  relation text default 'Teman Baik',
  sticker text default '🌸',
  message text not null,
  photo_url text default '',
  approved boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- 3. Enable Row Level Security (RLS)
alter table public.birthday_config enable row level security;
alter table public.friends_wishes enable row level security;

-- 4. Policies for birthday_config
create policy "Allow public read on birthday_config"
  on public.birthday_config for select
  using (true);

create policy "Allow all update on birthday_config"
  on public.birthday_config for all
  using (true)
  with check (true);

-- 5. Policies for friends_wishes
create policy "Allow public read on friends_wishes"
  on public.friends_wishes for select
  using (true);

create policy "Allow public insert on friends_wishes"
  on public.friends_wishes for insert
  with check (true);

create policy "Allow all update on friends_wishes"
  on public.friends_wishes for all
  using (true)
  with check (true);

-- 6. Storage Bucket for Media Uploads (Photos & Music)
insert into storage.buckets (id, name, public)
values ('birthday-media', 'birthday-media', true)
on conflict (id) do nothing;

create policy "Allow public read on birthday-media"
  on storage.objects for select
  using (bucket_id = 'birthday-media');

create policy "Allow public upload to birthday-media"
  on storage.objects for insert
  with check (bucket_id = 'birthday-media');

create policy "Allow update and delete on birthday-media"
  on storage.objects for all
  using (bucket_id = 'birthday-media');

-- 7. Grant schema and table permissions to roles
grant usage on schema public to anon, authenticated, service_role;
grant all on table public.birthday_config to anon, authenticated, service_role;
grant all on table public.friends_wishes to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
