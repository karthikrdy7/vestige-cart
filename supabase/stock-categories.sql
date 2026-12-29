alter table public.products
  add column if not exists category text;

create table if not exists public.stock_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 60),
  created_at timestamptz not null default now()
);

create unique index if not exists stock_categories_user_name_ci
  on public.stock_categories (user_id, lower(name));

alter table public.stock_categories enable row level security;

drop policy if exists "Users can view their stock categories" on public.stock_categories;
create policy "Users can view their stock categories"
  on public.stock_categories
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can add their stock categories" on public.stock_categories;
create policy "Users can add their stock categories"
  on public.stock_categories
  for insert to authenticated
  with check (auth.uid() = user_id);

grant select, insert on table public.stock_categories to authenticated;
