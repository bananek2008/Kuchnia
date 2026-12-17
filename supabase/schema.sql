-- CookForever database schema. Run in Supabase SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  role text not null default 'user' check (role in ('user','admin')),
  created_at timestamptz not null default now()
);
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  description text,
  created_at timestamptz not null default now()
);
create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  excerpt text,
  description text,
  image_url text,
  prep_minutes integer,
  cook_minutes integer,
  servings numeric,
  difficulty text check (difficulty in ('easy','medium','hard')),
  ingredients jsonb not null default '[]'::jsonb,
  steps jsonb not null default '[]'::jsonb,
  tags text[] not null default '{}',
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.recipe_categories (
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  primary key(recipe_id,category_id)
);
create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id,recipe_id)
);
create table if not exists public.ratings (
  user_id uuid not null references auth.users(id) on delete cascade,
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  rating smallint not null check(rating between 1 and 5),
  created_at timestamptz not null default now(),
  primary key(user_id,recipe_id)
);
create table if not exists public.error_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  recipe_id uuid references public.recipes(id) on delete set null,
  message text not null,
  status text not null default 'new' check(status in ('new','in_progress','resolved')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.recipes enable row level security;
alter table public.recipe_categories enable row level security;
alter table public.favorites enable row level security;
alter table public.ratings enable row level security;
alter table public.error_reports enable row level security;
create policy "published recipes readable" on public.recipes for select using (published = true or auth.uid() in (select id from public.profiles where role='admin'));
create policy "categories readable" on public.categories for select using (true);
create policy "published recipe categories readable" on public.recipe_categories for select using (exists(select 1 from public.recipes r where r.id=recipe_id and r.published=true));
create policy "users manage own favorites" on public.favorites for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "users manage own ratings" on public.ratings for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "users create reports" on public.error_reports for insert with check (auth.uid()=user_id);
create policy "users view own reports" on public.error_reports for select using (auth.uid()=user_id or auth.uid() in (select id from public.profiles where role='admin'));
-- No sample recipes, categories, ratings, or reports are inserted.
