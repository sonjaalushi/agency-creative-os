-- Module 00 · Client Foundation — schema, RLS, triggers.
-- Rules: every table has agency_id; RLS on every table; published versions immutable;
-- no column stores passwords, access tokens or API keys (token_hash is a SHA-256 hash).

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------- helpers
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------- tables
create table public.agencies (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid generated always as (id) stored,
  name text not null check (length(name) between 1 and 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid()
);

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  email text,
  role text not null check (role in ('agency_admin','agency_staff')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  unique (agency_id, user_id)
);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete cascade,
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role text not null check (role in ('agency_admin','agency_staff')),
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  unique (agency_id, email)
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id) on delete restrict,
  name text not null check (length(name) between 1 and 200),
  website text check (website is null or website ~* '^https?://'),
  status text not null default 'active' check (status in ('active','archived')),
  is_demo boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid()
);
create index on public.clients (agency_id);

-- The questionnaire definition lives in src/questionnaire/schema.ts. The server keeps the
-- required/allowed key lists per schema_version here; a fitness test keeps them equal.
create table public.questionnaire_schema_versions (
  version int primary key,
  required_keys text[] not null,
  allowed_keys text[] not null,
  link_fields jsonb not null,           -- answer key -> source category (Client assets)
  created_at timestamptz not null default now()
);

create table public.questionnaire_responses (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id),
  client_id uuid not null unique references public.clients(id) on delete cascade,
  schema_version int not null references public.questionnaire_schema_versions(version),
  answers jsonb not null default '{}'::jsonb check (jsonb_typeof(answers) = 'object'),
  status text not null check (status in ('draft','awaiting_client','submitted')),
  entry_route text not null check (entry_route in ('client_link','manual')),
  submitted_at timestamptz,
  submitted_by_label text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid()
);

create table public.questionnaire_links (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id),
  client_id uuid not null references public.clients(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  last_opened_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid()
);
create index on public.questionnaire_links (client_id);

create table public.sources (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id),
  client_id uuid not null references public.clients(id) on delete cascade,
  category text not null check (length(category) between 1 and 100),
  title text not null check (length(title) between 1 and 300),
  url text check (url is null or url ~* '^https?://'),
  storage_path text,
  file_name text,
  mime text,
  size bigint check (size is null or size between 0 and 52428800),
  origin text not null check (origin in ('questionnaire','agency')),
  field_key text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  check (url is not null or storage_path is not null or origin = 'questionnaire'),
  check (storage_path is null or storage_path like client_id::text || '/%')
);
create index on public.sources (client_id, origin);

create table public.account_associations (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id),
  client_id uuid not null references public.clients(id) on delete cascade,
  type text not null check (type in ('meta_ad_account','meta_instagram_page','partner_advertiser',
                                      'triple_whale','atria','tiktok','script_destination')),
  display_name text not null check (length(display_name) between 1 and 200),
  provider_ref text check (provider_ref is null or length(provider_ref) <= 500),
  relationship text check (relationship is null or length(relationship) <= 300),
  -- Phase 1: registering is not connecting. Nothing can mark an account connected.
  status text not null default 'unconnected' check (status = 'unconnected'),
  notes text check (notes is null or length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid()
);
create index on public.account_associations (client_id);

create table public.foundation_entries (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id),
  client_id uuid not null references public.clients(id) on delete cascade,
  type text not null check (type in ('audience','persona','main_angle','sub_angle','ump','ums')),
  label text not null check (length(label) between 1 and 120),
  definition text not null check (length(definition) between 1 and 4000),
  parent_id uuid references public.foundation_entries(id),
  product_scope text not null default 'all' check (length(product_scope) between 1 and 200),
  evidence_source_ids uuid[] not null default '{}',
  evidence_urls text[] not null default '{}',
  confidence text not null default 'low' check (confidence in ('low','medium','high')),
  review_notes text check (review_notes is null or length(review_notes) <= 4000),
  status text not null default 'draft' check (status in ('draft','approved','rejected','superseded')),
  supersedes_id uuid references public.foundation_entries(id),
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  check (type = 'sub_angle' or parent_id is null)
);
create index on public.foundation_entries (client_id, status);

create table public.foundation_versions (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id),
  client_id uuid not null references public.clients(id),
  version_no int not null check (version_no >= 1),
  snapshot jsonb not null,
  published_at timestamptz not null default now(),
  published_by uuid,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  unique (client_id, version_no)
);

create table public.naming_setups (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id),
  client_id uuid not null unique references public.clients(id) on delete cascade,
  foundation_version_id uuid references public.foundation_versions(id),
  document_ref text check (document_ref is null or length(document_ref) <= 1000),
  status text not null default 'required' check (status in ('required','set_up')),
  reviewed_by uuid,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid()
);

create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid not null references public.agencies(id),
  client_id uuid references public.clients(id) on delete cascade,
  actor uuid,
  actor_label text,
  action text not null,
  entity text not null,
  entity_id uuid,
  detail jsonb not null default '{}'::jsonb,
  at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid()
);
create index on public.audit_events (client_id, at desc);

-- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array['agencies','memberships','invitations','clients','questionnaire_responses',
    'questionnaire_links','sources','account_associations','foundation_entries','naming_setups','audit_events']
  loop
    execute format('create trigger touch_%1$s before update on public.%1$s
                    for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------- integrity triggers
-- Published versions are immutable.
create or replace function public.block_version_change() returns trigger
language plpgsql as $$
begin
  raise exception 'foundation_versions are immutable (% blocked)', tg_op using errcode = 'P0001';
end $$;
create trigger foundation_versions_immutable before update or delete on public.foundation_versions
  for each row execute function public.block_version_change();
create trigger foundation_versions_no_truncate before truncate on public.foundation_versions
  for each statement execute function public.block_version_change();

-- Audit events are append-only.
create trigger audit_events_append_only before update or delete on public.audit_events
  for each row execute function public.block_version_change();

-- Reviewed entries are never edited in place: the only allowed change is approved -> superseded.
create or replace function public.guard_entry_update() returns trigger
language plpgsql as $$
begin
  if old.status = 'draft' then
    return new;
  end if;
  if old.status = 'approved' and new.status = 'superseded'
     and (to_jsonb(new) - array['status','updated_at']) = (to_jsonb(old) - array['status','updated_at']) then
    return new;
  end if;
  raise exception 'entry % is % and cannot be edited in place; propose an edit instead', old.id, old.status
    using errcode = 'P0001';
end $$;
create trigger foundation_entries_guard before update on public.foundation_entries
  for each row execute function public.guard_entry_update();

create or replace function public.guard_entry_delete() returns trigger
language plpgsql as $$
begin
  if old.status <> 'draft' then
    raise exception 'only draft entries can be deleted' using errcode = 'P0001';
  end if;
  return old;
end $$;
create trigger foundation_entries_guard_delete before delete on public.foundation_entries
  for each row execute function public.guard_entry_delete();

-- Sub-angles must point at a main angle of the same client; superseding stays within type + client.
create or replace function public.check_entry_links() returns trigger
language plpgsql as $$
declare p record;
begin
  if new.parent_id is not null then
    select type, client_id into p from public.foundation_entries where id = new.parent_id;
    if p is null or p.type <> 'main_angle' or p.client_id <> new.client_id then
      raise exception 'parent_id must reference a main_angle of the same client' using errcode = '23514';
    end if;
  end if;
  if new.supersedes_id is not null then
    select type, client_id into p from public.foundation_entries where id = new.supersedes_id;
    if p is null or p.type <> new.type or p.client_id <> new.client_id then
      raise exception 'supersedes_id must reference an entry of the same type and client' using errcode = '23514';
    end if;
  end if;
  return new;
end $$;
create trigger foundation_entries_links before insert or update on public.foundation_entries
  for each row execute function public.check_entry_links();

-- Child rows inherit agency_id from their client (callers cannot forge it).
create or replace function public.set_agency_from_client() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  select agency_id into new.agency_id from public.clients where id = new.client_id;
  if new.agency_id is null then
    raise exception 'unknown client' using errcode = '23503';
  end if;
  return new;
end $$;
do $$
declare t text;
begin
  foreach t in array array['questionnaire_responses','questionnaire_links','sources','account_associations',
    'foundation_entries','foundation_versions','naming_setups']
  loop
    execute format('create trigger agency_from_client before insert or update of client_id, agency_id on public.%1$s
                    for each row execute function public.set_agency_from_client()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------- membership helpers
create or replace function public.is_member(p_agency uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.memberships where agency_id = p_agency and user_id = auth.uid());
$$;

create or replace function public.is_admin(p_agency uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.memberships
                 where agency_id = p_agency and user_id = auth.uid() and role = 'agency_admin');
$$;

-- ---------------------------------------------------------------- RLS
alter table public.agencies enable row level security;
alter table public.memberships enable row level security;
alter table public.invitations enable row level security;
alter table public.clients enable row level security;
alter table public.questionnaire_schema_versions enable row level security;
alter table public.questionnaire_responses enable row level security;
alter table public.questionnaire_links enable row level security;
alter table public.sources enable row level security;
alter table public.account_associations enable row level security;
alter table public.foundation_entries enable row level security;
alter table public.foundation_versions enable row level security;
alter table public.naming_setups enable row level security;
alter table public.audit_events enable row level security;

-- anon gets nothing on tables; it may only call the token RPCs (granted below).
revoke all on all tables in schema public from anon;

create policy agencies_select on public.agencies for select to authenticated using (public.is_member(id));
create policy memberships_select on public.memberships for select to authenticated using (public.is_member(agency_id));
create policy invitations_select on public.invitations for select to authenticated using (public.is_admin(agency_id));
create policy schema_select on public.questionnaire_schema_versions for select to authenticated using (true);

create policy clients_select on public.clients for select to authenticated using (public.is_member(agency_id));
-- Create / archive go through RPCs. Members may edit name + website.
create policy clients_update on public.clients for update to authenticated
  using (public.is_member(agency_id)) with check (public.is_member(agency_id));

create policy responses_select on public.questionnaire_responses for select to authenticated using (public.is_member(agency_id));
create policy links_select on public.questionnaire_links for select to authenticated using (public.is_member(agency_id));

create policy sources_select on public.sources for select to authenticated using (public.is_member(agency_id));
create policy sources_insert on public.sources for insert to authenticated
  with check (public.is_member(agency_id) and origin = 'agency');
create policy sources_update on public.sources for update to authenticated
  using (public.is_member(agency_id) and origin = 'agency') with check (public.is_member(agency_id) and origin = 'agency');
create policy sources_delete on public.sources for delete to authenticated
  using (public.is_member(agency_id) and origin = 'agency');

create policy accounts_select on public.account_associations for select to authenticated using (public.is_member(agency_id));
create policy accounts_insert on public.account_associations for insert to authenticated with check (public.is_member(agency_id));
create policy accounts_update on public.account_associations for update to authenticated
  using (public.is_member(agency_id)) with check (public.is_member(agency_id));
create policy accounts_delete on public.account_associations for delete to authenticated using (public.is_member(agency_id));

create policy entries_select on public.foundation_entries for select to authenticated using (public.is_member(agency_id));
create policy entries_insert on public.foundation_entries for insert to authenticated
  with check (public.is_member(agency_id) and status = 'draft' and reviewed_by is null);
create policy entries_update on public.foundation_entries for update to authenticated
  using (public.is_member(agency_id) and status = 'draft')
  with check (public.is_member(agency_id) and status = 'draft' and reviewed_by is null);
create policy entries_delete on public.foundation_entries for delete to authenticated
  using (public.is_member(agency_id) and status = 'draft');

create policy versions_select on public.foundation_versions for select to authenticated using (public.is_member(agency_id));
create policy naming_select on public.naming_setups for select to authenticated using (public.is_member(agency_id));
create policy audit_select on public.audit_events for select to authenticated using (public.is_member(agency_id));

-- Writes to these tables only happen inside security-definer RPCs.
revoke insert, update, delete on public.agencies, public.memberships, public.invitations,
  public.questionnaire_schema_versions, public.questionnaire_responses, public.questionnaire_links,
  public.foundation_versions, public.naming_setups, public.audit_events from authenticated;
revoke insert, delete on public.clients from authenticated;
revoke update (agency_id, status, archived_at, is_demo, created_by, created_at) on public.clients from authenticated;
