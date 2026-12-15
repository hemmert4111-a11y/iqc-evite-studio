-- Run this in your Supabase SQL Editor to set up:
-- 1) public.evites (customer e-vite drafts & Stripe-verified paid state)
-- 2) public.templates (admin-managed background templates)
-- 3) template-backgrounds storage bucket policies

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
  style_config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safe migration if public.evites already exists without style_config
alter table public.evites
  add column if not exists style_config jsonb not null default '{}'::jsonb;

alter table public.evites enable row level security;

drop policy if exists "Public can read evites by id" on public.evites;
create policy "Public can read evites by id"
  on public.evites
  for select
  using (true);

drop policy if exists "Public can insert draft evites" on public.evites;
create policy "Public can insert draft evites"
  on public.evites
  for insert
  with check (is_paid = false);

drop policy if exists "Public can update draft evite fields" on public.evites;
create policy "Public can update draft evite fields"
  on public.evites
  for update
  using (true)
  with check (is_paid = false);

-- ------------------------------------------------------------
-- Admin-managed background templates table
-- ------------------------------------------------------------
create table if not exists public.templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'Custom',
  subcategory text,
  is_featured boolean not null default false,
  image_url text not null,
  default_font text not null default 'serif',
  default_color text not null default '#1B3B2B',
  recommended_layout text not null default 'classic',
  aspect_ratio text not null default '5:7' check (aspect_ratio in ('5:7', '7:5', '9:16')),
  default_frame_id text,
  custom_frame_url text,
  frame_shape text,
  frame_mask_scale integer default 82,
  frame_position jsonb,
  created_at timestamptz not null default now()
);

-- Safe migration if public.templates already exists without pre-attached frame, spotlight, or aspect_ratio columns
alter table public.templates
  add column if not exists subcategory text,
  add column if not exists is_featured boolean not null default false,
  add column if not exists aspect_ratio text not null default '5:7',
  add column if not exists default_frame_id text,
  add column if not exists custom_frame_url text,
  add column if not exists frame_shape text,
  add column if not exists frame_mask_scale integer default 82,
  add column if not exists frame_position jsonb;

alter table public.templates enable row level security;

drop policy if exists "Public can read templates" on public.templates;
create policy "Public can read templates"
  on public.templates
  for select
  using (true);

drop policy if exists "Authenticated admin can insert templates" on public.templates;
create policy "Authenticated admin can insert templates"
  on public.templates
  for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated admin can update templates" on public.templates;
create policy "Authenticated admin can update templates"
  on public.templates
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated admin can delete templates" on public.templates;
create policy "Authenticated admin can delete templates"
  on public.templates
  for delete
  to authenticated
  using (true);

-- ------------------------------------------------------------
-- Reusable admin-saved custom picture frames library
-- ------------------------------------------------------------
create table if not exists public.custom_frames (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null default 'Custom',
  subcategory text,
  is_featured boolean not null default false,
  frame_url text not null,
  frame_shape text not null default 'circle',
  frame_mask_scale integer not null default 82,
  created_at timestamptz not null default now()
);

alter table public.custom_frames
  add column if not exists category text not null default 'Custom',
  add column if not exists subcategory text,
  add column if not exists is_featured boolean not null default false;

alter table public.custom_frames enable row level security;

drop policy if exists "Public can read custom_frames" on public.custom_frames;
create policy "Public can read custom_frames"
  on public.custom_frames
  for select
  using (true);

drop policy if exists "Authenticated admin can insert custom_frames" on public.custom_frames;
create policy "Authenticated admin can insert custom_frames"
  on public.custom_frames
  for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated admin can update custom_frames" on public.custom_frames;
create policy "Authenticated admin can update custom_frames"
  on public.custom_frames
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated admin can delete custom_frames" on public.custom_frames;
create policy "Authenticated admin can delete custom_frames"
  on public.custom_frames
  for delete
  to authenticated
  using (true);

-- ------------------------------------------------------------
-- Reusable admin-saved custom elements & stickers library
-- ------------------------------------------------------------
create table if not exists public.custom_elements (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  element_url text not null,
  media_type text not null default 'image',
  item_kind text not null default 'element',
  category text not null default 'General / Accents',
  subcategory text,
  default_animation text not null default 'none',
  is_featured boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.custom_elements
  add column if not exists item_kind text not null default 'element';

alter table public.custom_elements enable row level security;

drop policy if exists "Public can read custom_elements" on public.custom_elements;
create policy "Public can read custom_elements"
  on public.custom_elements
  for select
  using (true);

drop policy if exists "Authenticated admin can insert custom_elements" on public.custom_elements;
create policy "Authenticated admin can insert custom_elements"
  on public.custom_elements
  for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated admin can update custom_elements" on public.custom_elements;
create policy "Authenticated admin can update custom_elements"
  on public.custom_elements
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated admin can delete custom_elements" on public.custom_elements;
create policy "Authenticated admin can delete custom_elements"
  on public.custom_elements
  for delete
  to authenticated
  using (true);

-- ------------------------------------------------------------
-- Reusable admin-published custom animated particle overlays
-- ------------------------------------------------------------
create table if not exists public.custom_particle_overlays (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sprite_url text not null,
  motion_pattern text not null default 'gentle-fall',
  include_sparkles boolean not null default true,
  particle_size integer not null default 26,
  particle_density integer not null default 28,
  particle_speed numeric(4, 2) not null default 1.00,
  category text not null default 'Holidays',
  subcategory text,
  is_featured boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.custom_particle_overlays enable row level security;

drop policy if exists "Public can read custom_particle_overlays" on public.custom_particle_overlays;
create policy "Public can read custom_particle_overlays"
  on public.custom_particle_overlays
  for select
  using (true);

drop policy if exists "Authenticated admin can insert custom_particle_overlays" on public.custom_particle_overlays;
create policy "Authenticated admin can insert custom_particle_overlays"
  on public.custom_particle_overlays
  for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated admin can update custom_particle_overlays" on public.custom_particle_overlays;
create policy "Authenticated admin can update custom_particle_overlays"
  on public.custom_particle_overlays
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated admin can delete custom_particle_overlays" on public.custom_particle_overlays;
create policy "Authenticated admin can delete custom_particle_overlays"
  on public.custom_particle_overlays
  for delete
  to authenticated
  using (true);

-- ------------------------------------------------------------
-- Public storage bucket for template backgrounds
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('template-backgrounds', 'template-backgrounds', true)
on conflict (id) do nothing;

drop policy if exists "Public read template-backgrounds" on storage.objects;
create policy "Public read template-backgrounds"
  on storage.objects
  for select
  using (bucket_id = 'template-backgrounds');

drop policy if exists "Authenticated upload template-backgrounds" on storage.objects;
create policy "Authenticated upload template-backgrounds"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'template-backgrounds');

drop policy if exists "Authenticated update template-backgrounds" on storage.objects;
create policy "Authenticated update template-backgrounds"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'template-backgrounds')
  with check (bucket_id = 'template-backgrounds');

drop policy if exists "Authenticated delete template-backgrounds" on storage.objects;
create policy "Authenticated delete template-backgrounds"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'template-backgrounds');

-- ------------------------------------------------------------
-- Built-In Studio Analytics & Activity Events (`public.studio_analytics_events`)
-- Anonymous per-tab session tracking (no cookies or PII).
-- Public visitors (`anon`) may INSERT anonymized events only;
-- SELECT and DELETE are strictly restricted to authenticated Admins.
-- ------------------------------------------------------------
create table if not exists public.studio_analytics_events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  session_id text not null,
  event_type text not null,
  category text,
  label text,
  device_type text not null default 'desktop',
  referrer text not null default 'direct',
  is_admin boolean not null default false
);

create index if not exists studio_analytics_events_created_at_idx
  on public.studio_analytics_events (created_at desc);

create index if not exists studio_analytics_events_event_type_idx
  on public.studio_analytics_events (event_type);

alter table public.studio_analytics_events enable row level security;

drop policy if exists "Anyone can insert studio analytics events" on public.studio_analytics_events;
create policy "Anyone can insert studio analytics events"
  on public.studio_analytics_events
  for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Authenticated admin can read studio analytics events" on public.studio_analytics_events;
create policy "Authenticated admin can read studio analytics events"
  on public.studio_analytics_events
  for select
  to authenticated
  using (true);

drop policy if exists "Authenticated admin can delete studio analytics events" on public.studio_analytics_events;
create policy "Authenticated admin can delete studio analytics events"
  on public.studio_analytics_events
  for delete
  to authenticated
  using (true);
