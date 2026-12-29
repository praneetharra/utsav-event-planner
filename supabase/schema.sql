-- Utsav event planner: database schema, as applied to the "stateless-apps" Supabase project.
-- Applied as migrations utsav_event_planner_schema, utsav_lock_trigger_functions and
-- utsav_guard_agreement_ticks. Everything uses the utsav_ prefix so other apps can share the project.
-- Sample data (18 demo accounts, password demo123, 18 portfolios, 2 events, shares, messages) was
-- added separately and is not part of this file.

create table public.utsav_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('customer','vendor')),
  name text not null default '',
  city text not null default '',
  created_at timestamptz not null default now()
);

create table public.utsav_vendors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete cascade,
  business text not null default '', phone text not null default '', email text not null default '',
  city text not null default '', area text not null default '', about text not null default '',
  created_at timestamptz not null default now()
);

create table public.utsav_portfolios (
  id uuid primary key default gen_random_uuid(),
  vendor_id uuid not null references public.utsav_vendors(id) on delete cascade,
  title text not null, cat text not null default 'other', city text not null default '', area text not null default '',
  price numeric not null default 0, unit text not null default 'per event', descr text not null default '',
  highlights jsonb not null default '[]', images jsonb not null default '[]',
  created_at timestamptz not null default now()
);

-- An event keeps its sub-events, sections, guest lists and which vendors are in each section in `subs`.
create table public.utsav_events (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  owner_name text not null default '', type text not null default 'other', name text not null,
  date text not null default '', city text not null default '', budget numeric not null default 0,
  subs jsonb not null default '[]',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

-- scope 'event': the whole event. scope 'arr': one vendor in one section (sub, sec, pid).
create table public.utsav_shares (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.utsav_events(id) on delete cascade,
  scope text not null check (scope in ('event','arr')),
  sub text, sec text, pid uuid,
  email text not null check (email = lower(email)),
  name text not null default '', role text not null check (role in ('view','manage')),
  by_user uuid default auth.uid(), by_name text not null default '',
  created_at timestamptz not null default now()
);

-- One row per vendor added to a section: the brief, list, photos and agreement worked out with that vendor.
-- ctx copies the event details the vendor and any helper need, since they can't read the event itself.
create table public.utsav_arrangements (
  event_id uuid not null references public.utsav_events(id) on delete cascade,
  sub text not null, sec text not null,
  pid uuid not null references public.utsav_portfolios(id) on delete cascade,
  ctx jsonb not null default '{}', brief jsonb not null default '{}', list jsonb not null default '[]',
  refs jsonb not null default '[]', deal jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (event_id, sub, sec, pid)
);

create table public.utsav_messages (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null, sub text not null, sec text not null, pid uuid not null,
  by_side text not null check (by_side in ('customer','vendor')),
  name text not null default '',
  body text not null check (length(body) between 1 and 4000),
  author uuid not null default auth.uid() references auth.users(id) on delete cascade,
  at timestamptz not null default now(),
  foreign key (event_id, sub, sec, pid) references public.utsav_arrangements(event_id, sub, sec, pid) on delete cascade
);

-- Access helpers (security definer, so policies can look across tables).
-- utsav_ev_role(event): 'owner', 'manage', 'view' or null.
-- utsav_arr_role(event, sub, sec, portfolio): 'owner', 'manage', 'vendor', 'view' or null.
--   See the migration for the full bodies; summary:
--   owner = events.customer_id is the caller; manage/view = a share with scope 'event' for the caller's email;
--   vendor = the portfolio belongs to the caller's vendor listing; a share with scope 'arr' gives view/manage on one arrangement.

-- Triggers:
--   utsav_on_auth_user_created: a sign-up with user metadata utsav_role = customer or vendor gets a profile,
--     and vendors a listing, from the name, city, business and phone given at sign-up.
--   utsav_arrangement_guard: vendors can't change brief, list or ctx; each side controls only its own
--     agreement tick, the other side's tick is kept while terms stay the same and cleared when they change.

-- Policies (row level security on every table):
--   profiles: own row only.  vendors, portfolios: everyone reads; owners write their own.
--   events: read if utsav_ev_role is set; insert own; update owner or manage; delete owner.
--   shares: read your own (by email) or if you own/manage the event; write if you own/manage the event.
--   arrangements: read if utsav_arr_role is set; insert/delete if you own/manage the event; update owner, manage or vendor.
--   messages: read if utsav_arr_role is set; insert as yourself if owner, manage or vendor (vendor side only for vendors).
--   storage bucket utsav-photos: public read, each person uploads to a folder named by their user id.
