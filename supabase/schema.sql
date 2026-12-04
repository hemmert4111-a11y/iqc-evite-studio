-- Run this in your Supabase SQL Editor to create the evites table
-- matching the IQC Digital E-Vite Studio data model.

create table if not exists public.evites (
  id text primary key,
  template_id text not null default 'invite-bg',
  title text not null default '',
  date_time text not null default '',
  location text not null default '',
  details text not null default '',
  font_style text not null default 'serif',
  text_color text not null default '#1B3B2B',
  is_paid boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.evites enable row level security;

-- Allow anyone with an e-vite ID to read it (needed for shareable links & preview)
create policy "Public can read evites by id"
  on public.evites
  for select
  using (true);

-- Allow creating a draft e-vite (locked by default)
create policy "Public can insert draft evites"
  on public.evites
  for insert
  with check (is_paid = false);

-- Allow updating draft details without self-marking is_paid = true
-- (Your Netlify Stripe webhook should use the Supabase Service Role key to set is_paid = true)
create policy "Public can update draft evite fields"
  on public.evites
  for update
  using (true)
  with check (is_paid = false);
