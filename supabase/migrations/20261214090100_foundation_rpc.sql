-- Module 00 · Client Foundation — business rules as RPC functions (security definer).
-- Each function checks membership/role itself; table writes are revoked from clients.

-- Column-level edit rights on clients (name + website only).
revoke update on public.clients from authenticated;
grant update (name, website) on public.clients to authenticated;

-- ---------------------------------------------------------------- questionnaire schema v1
-- Must equal REQUIRED_KEYS / ALLOWED_KEYS / LINK_FIELDS in src/questionnaire/schema.ts (fitness test).
insert into public.questionnaire_schema_versions (version, required_keys, allowed_keys, link_fields) values (
  1,
  array['brand_name','website','markets','channels','primary_kpi','currency'],
  array['brand_name','website','markets','channels','guidelines_url','products','proof_points',
        'claims_restrictions','audiences','angles','competitors_direct','competitors_indirect',
        'own_landing_pages','competitor_landing_pages','primary_kpi','currency','attribution',
        'winning_creatives','failed_tests','naming_convention_url','asset_folders','customer_research',
        'product_evidence','accounts_to_register','script_destination','files'],
  '{"website":"Brand landing pages","guidelines_url":"Brand guidelines","own_landing_pages":"Brand landing pages",
    "competitor_landing_pages":"Competitor landing pages","winning_creatives":"Winning creatives",
    "naming_convention_url":"Naming convention","asset_folders":"Asset folders & scripts",
    "customer_research":"Customer research","product_evidence":"Product evidence & restrictions"}'::jsonb
);

-- ---------------------------------------------------------------- internal helpers (not callable by clients)
create or replace function public._audit(p_agency uuid, p_client uuid, p_action text, p_entity text,
  p_entity_id uuid, p_label text default null, p_detail jsonb default '{}'::jsonb) returns void
language sql security definer set search_path = public as $$
  insert into public.audit_events (agency_id, client_id, actor, actor_label, action, entity, entity_id, detail)
  values (p_agency, p_client, auth.uid(),
          coalesce(p_label, (select email from public.memberships where user_id = auth.uid() and agency_id = p_agency)),
          p_action, p_entity, p_entity_id, p_detail);
$$;

create or replace function public._client_agency(p_client uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select agency_id from public.clients where id = p_client;
$$;

-- Raises unless the caller is a member (or admin when p_admin) of the client's agency.
create or replace function public._require_member(p_client uuid, p_admin boolean default false) returns uuid
language plpgsql stable security definer set search_path = public as $$
declare a uuid;
begin
  a := public._client_agency(p_client);
  if a is null or not public.is_member(a) then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if p_admin and not public.is_admin(a) then
    raise exception 'forbidden: agency_admin role required' using errcode = '42501';
  end if;
  return a;
end $$;

create or replace function public._missing_required(p_version int, p_answers jsonb) returns text[]
language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(k order by k), '{}')
  from unnest((select required_keys from public.questionnaire_schema_versions where version = p_version)) as k
  where p_answers -> k is null
     or jsonb_typeof(p_answers -> k) = 'null'
     or (jsonb_typeof(p_answers -> k) = 'string' and btrim(p_answers ->> k) = '')
     or (jsonb_typeof(p_answers -> k) = 'array' and jsonb_array_length(p_answers -> k) = 0);
$$;

-- Keeps only allowed keys; rejects non-objects and oversized payloads.
create or replace function public._clean_answers(p_version int, p_answers jsonb) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare allowed text[]; result jsonb := '{}'::jsonb; k text;
begin
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then
    raise exception 'answers must be a JSON object' using errcode = '22023';
  end if;
  if length(p_answers::text) > 200000 then
    raise exception 'answers too large' using errcode = '22023';
  end if;
  select allowed_keys into allowed from public.questionnaire_schema_versions where version = p_version;
  for k in select jsonb_object_keys(p_answers) loop
    if k = any(allowed) then
      result := result || jsonb_build_object(k, p_answers -> k);
    end if;
  end loop;
  return result;
end $$;

-- Rebuilds the questionnaire-origin rows in `sources` from the answers (links + uploaded files).
create or replace function public._sync_questionnaire_sources(p_client uuid, p_version int, p_answers jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare lf jsonb; k text; cat text; v jsonb; line text; f jsonb;
begin
  delete from public.sources where client_id = p_client and origin = 'questionnaire';
  select link_fields into lf from public.questionnaire_schema_versions where version = p_version;
  for k, cat in select key, value #>> '{}' from jsonb_each(lf) loop
    v := p_answers -> k;
    continue when v is null or jsonb_typeof(v) <> 'string';
    for line in select btrim(x) from regexp_split_to_table(v #>> '{}', '\s*\n\s*') as x loop
      continue when line = '' or line !~* '^https?://\S+$';
      insert into public.sources (client_id, agency_id, category, title, url, origin, field_key)
      values (p_client, public._client_agency(p_client), cat, left(line, 300), left(line, 2000), 'questionnaire', k);
    end loop;
  end loop;
  if jsonb_typeof(p_answers -> 'files') = 'array' then
    for f in select * from jsonb_array_elements(p_answers -> 'files') loop
      continue when (f ->> 'path') is null or (f ->> 'path') not like p_client::text || '/%';
      insert into public.sources (client_id, agency_id, category, title, storage_path, file_name, mime, size, origin, field_key)
      values (p_client, public._client_agency(p_client), 'Uploaded files', left(coalesce(f ->> 'name', 'file'), 300),
              f ->> 'path', left(f ->> 'name', 300), left(f ->> 'mime', 200),
              least(greatest(coalesce((f ->> 'size')::bigint, 0), 0), 52428800), 'questionnaire', f ->> 'field');
    end loop;
  end if;
end $$;

-- Core save used by both routes.
create or replace function public._save_answers(p_client uuid, p_answers jsonb, p_submit boolean,
  p_route text, p_label text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r public.questionnaire_responses; clean jsonb; missing text[];
begin
  select * into r from public.questionnaire_responses where client_id = p_client for update;
  if r is null then raise exception 'not_found' using errcode = 'P0002'; end if;
  clean := public._clean_answers(r.schema_version, p_answers);
  missing := public._missing_required(r.schema_version, clean);
  if p_submit and array_length(missing, 1) > 0 then
    raise exception 'missing_required: %', array_to_string(missing, ', ') using errcode = '23514',
      detail = array_to_string(missing, ',');
  end if;
  update public.questionnaire_responses
     set answers = clean,
         status = case when p_submit then 'submitted' else status end,
         entry_route = case when p_submit then p_route else entry_route end,
         submitted_at = case when p_submit then now() else submitted_at end,
         submitted_by_label = case when p_submit then p_label else submitted_by_label end
   where id = r.id;
  perform public._sync_questionnaire_sources(p_client, r.schema_version, clean);
  if p_submit then
    perform public._audit(r.agency_id, p_client, 'submit', 'questionnaire_responses', r.id, p_label,
                          jsonb_build_object('route', p_route));
  end if;
  return jsonb_build_object('status', case when p_submit then 'submitted' else r.status end,
                            'missing_required', to_jsonb(missing));
end $$;

-- ---------------------------------------------------------------- public RPCs: context + clients
create or replace function public.my_context() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'user_id', auth.uid(),
    'email', (select email from auth.users where id = auth.uid()),
    'memberships', coalesce((select jsonb_agg(jsonb_build_object('agency_id', m.agency_id, 'agency_name', a.name, 'role', m.role))
                             from public.memberships m join public.agencies a on a.id = m.agency_id
                             where m.user_id = auth.uid()), '[]'::jsonb));
$$;

create or replace function public.create_client(p_name text, p_route text, p_website text default null,
  p_agency_id uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare a uuid; c uuid; resp uuid;
begin
  if p_route not in ('client_link','manual') then
    raise exception 'route must be client_link or manual' using errcode = '22023';
  end if;
  a := coalesce(p_agency_id, (select agency_id from public.memberships where user_id = auth.uid()
                               order by created_at limit 1));
  if a is null or not public.is_member(a) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  insert into public.clients (agency_id, name, website) values (a, btrim(p_name), nullif(btrim(p_website), ''))
    returning id into c;
  insert into public.questionnaire_responses (client_id, agency_id, schema_version, answers, status, entry_route)
    values (c, a, (select max(version) from public.questionnaire_schema_versions),
            jsonb_strip_nulls(jsonb_build_object('brand_name', btrim(p_name), 'website', nullif(btrim(p_website), ''))),
            case when p_route = 'manual' then 'draft' else 'awaiting_client' end, p_route)
    returning id into resp;
  insert into public.naming_setups (client_id, agency_id, status) values (c, a, 'required');
  perform public._audit(a, c, 'create', 'clients', c, null, jsonb_build_object('route', p_route));
  return c;
end $$;

create or replace function public.archive_client(p_client uuid) returns void
language plpgsql security definer set search_path = public as $$
declare a uuid;
begin
  a := public._require_member(p_client, true);
  update public.clients set status = 'archived', archived_at = now() where id = p_client;
  update public.questionnaire_links set revoked_at = now() where client_id = p_client and revoked_at is null;
  perform public._audit(a, p_client, 'archive', 'clients', p_client);
end $$;

-- ---------------------------------------------------------------- questionnaire links
create or replace function public.create_questionnaire_link(p_client uuid, p_days int default 30) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare a uuid; tok text; l public.questionnaire_links;
begin
  a := public._require_member(p_client);
  if (select status from public.clients where id = p_client) = 'archived' then
    raise exception 'client is archived' using errcode = '22023';
  end if;
  if p_days < 1 or p_days > 90 then raise exception 'expiry must be 1-90 days' using errcode = '22023'; end if;
  update public.questionnaire_links set revoked_at = now() where client_id = p_client and revoked_at is null;
  tok := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.questionnaire_links (client_id, agency_id, token_hash, expires_at)
    values (p_client, a, encode(extensions.digest(tok, 'sha256'), 'hex'), now() + make_interval(days => p_days))
    returning * into l;
  update public.questionnaire_responses set status = 'awaiting_client'
    where client_id = p_client and status = 'draft';
  perform public._audit(a, p_client, 'link_created', 'questionnaire_links', l.id);
  -- The plain token is returned once and never stored.
  return jsonb_build_object('link_id', l.id, 'token', tok, 'expires_at', l.expires_at);
end $$;

create or replace function public.revoke_questionnaire_link(p_link uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c uuid; a uuid;
begin
  select client_id into c from public.questionnaire_links where id = p_link;
  a := public._require_member(c);
  update public.questionnaire_links set revoked_at = now() where id = p_link and revoked_at is null;
  perform public._audit(a, c, 'link_revoked', 'questionnaire_links', p_link);
end $$;

-- Resolves a token to its link; generic error for unknown, expired or revoked (no enumeration).
create or replace function public._link_for_token(p_token text) returns public.questionnaire_links
language plpgsql security definer set search_path = public, extensions as $$
declare l public.questionnaire_links;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    raise exception 'link_invalid' using errcode = 'P0001';
  end if;
  select * into l from public.questionnaire_links
   where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex');
  if l is null or l.revoked_at is not null or l.expires_at <= now()
     or (select status from public.clients where id = l.client_id) = 'archived' then
    raise exception 'link_invalid' using errcode = 'P0001';
  end if;
  return l;
end $$;

-- anon: returns ONLY this client's brand name, schema version and answers.
create or replace function public.get_questionnaire_by_token(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare l public.questionnaire_links; r public.questionnaire_responses;
begin
  l := public._link_for_token(p_token);
  update public.questionnaire_links set last_opened_at = now() where id = l.id;
  select * into r from public.questionnaire_responses where client_id = l.client_id;
  return jsonb_build_object(
    'client_name', (select name from public.clients where id = l.client_id),
    'schema_version', r.schema_version,
    'answers', r.answers,
    'status', case when r.status = 'submitted' then 'submitted' else 'open' end,
    'expires_at', l.expires_at);
end $$;

create or replace function public.save_questionnaire_by_token(p_token text, p_answers jsonb, p_submit boolean default false)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare l public.questionnaire_links;
begin
  l := public._link_for_token(p_token);
  if (select status from public.questionnaire_responses where client_id = l.client_id) = 'submitted' then
    raise exception 'already_submitted' using errcode = 'P0001';
  end if;
  return public._save_answers(l.client_id, p_answers, p_submit, 'client_link', 'Client (questionnaire link)');
end $$;

-- Agency route (manual entry). Agency may keep editing after submit.
create or replace function public.save_questionnaire(p_client uuid, p_answers jsonb, p_submit boolean default false)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare a uuid;
begin
  a := public._require_member(p_client);
  return public._save_answers(p_client, p_answers, p_submit, 'manual',
    (select email from public.memberships where user_id = auth.uid() and agency_id = a));
end $$;

-- ---------------------------------------------------------------- foundation review + publish
create or replace function public.approve_entry(p_entry uuid) returns void
language plpgsql security definer set search_path = public as $$
declare e public.foundation_entries; a uuid;
begin
  select * into e from public.foundation_entries where id = p_entry for update;
  if e is null then raise exception 'not_found' using errcode = 'P0002'; end if;
  a := public._require_member(e.client_id);
  if e.status <> 'draft' then raise exception 'only draft entries can be approved' using errcode = '22023'; end if;
  if e.type = 'sub_angle' and e.parent_id is null then
    raise exception 'a sub-angle needs a parent main angle' using errcode = '23514';
  end if;
  if e.supersedes_id is not null then
    update public.foundation_entries set status = 'superseded' where id = e.supersedes_id and status = 'approved';
  end if;
  update public.foundation_entries set status = 'approved', reviewed_by = auth.uid(), reviewed_at = now()
   where id = p_entry;
  perform public._audit(a, e.client_id, 'approve', 'foundation_entries', p_entry);
end $$;

create or replace function public.reject_entry(p_entry uuid, p_notes text default null) returns void
language plpgsql security definer set search_path = public as $$
declare e public.foundation_entries; a uuid;
begin
  select * into e from public.foundation_entries where id = p_entry for update;
  if e is null then raise exception 'not_found' using errcode = 'P0002'; end if;
  a := public._require_member(e.client_id);
  if e.status <> 'draft' then raise exception 'only draft entries can be rejected' using errcode = '22023'; end if;
  update public.foundation_entries
     set status = 'rejected', reviewed_by = auth.uid(), reviewed_at = now(),
         review_notes = coalesce(nullif(btrim(p_notes), ''), review_notes)
   where id = p_entry;
  perform public._audit(a, e.client_id, 'reject', 'foundation_entries', p_entry);
end $$;

create or replace function public.publish_foundation(p_client uuid, p_notes text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare a uuid; missing text[]; vno int; snap jsonb; v public.foundation_versions; c public.clients;
begin
  a := public._require_member(p_client, true);
  select * into c from public.clients where id = p_client for update;
  if (select status from public.questionnaire_responses where client_id = p_client) <> 'submitted' then
    raise exception 'publish_blocked: questionnaire not submitted' using errcode = '23514';
  end if;
  select coalesce(array_agg(t), '{}') into missing
    from unnest(array['audience','persona','main_angle','sub_angle','ump','ums']) t
   where not exists (select 1 from public.foundation_entries
                      where client_id = p_client and type = t and status = 'approved');
  if array_length(missing, 1) > 0 then
    raise exception 'publish_blocked: no approved entry for %', array_to_string(missing, ', ') using errcode = '23514';
  end if;
  vno := coalesce((select max(version_no) from public.foundation_versions where client_id = p_client), 0) + 1;
  snap := jsonb_build_object(
    'schema', 'foundation.v1',
    'client', jsonb_build_object('id', c.id, 'name', c.name, 'website', c.website),
    'version_no', vno,
    'published_at', now(),
    'published_by', auth.uid(),
    'notes', p_notes,
    'groups', (
      select jsonb_object_agg(t, coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', e.id, 'type', e.type, 'label', e.label, 'definition', e.definition, 'parent_id', e.parent_id,
          'product_scope', e.product_scope, 'evidence_source_ids', to_jsonb(e.evidence_source_ids),
          'evidence_urls', to_jsonb(e.evidence_urls), 'confidence', e.confidence,
          'review_notes', e.review_notes, 'supersedes_id', e.supersedes_id, 'approved_at', e.reviewed_at)
          order by e.created_at)
        from public.foundation_entries e where e.client_id = p_client and e.type = t and e.status = 'approved'), '[]'::jsonb))
      from unnest(array['audience','persona','main_angle','sub_angle','ump','ums']) t));
  insert into public.foundation_versions (client_id, agency_id, version_no, snapshot, published_by, notes)
    values (p_client, a, vno, snap, auth.uid(), p_notes) returning * into v;
  update public.naming_setups
     set status = 'required', foundation_version_id = v.id, reviewed_by = null, reviewed_at = null
   where client_id = p_client;
  perform public._audit(a, p_client, 'publish', 'foundation_versions', v.id, null, jsonb_build_object('version_no', vno));
  return jsonb_build_object('version_id', v.id, 'version_no', vno, 'published_at', v.published_at);
end $$;

-- The read contract for future modules (contracts/foundation.v1.schema.json).
create or replace function public.get_published_foundation(p_client uuid, p_version_no int default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v public.foundation_versions;
begin
  perform public._require_member(p_client);
  select * into v from public.foundation_versions
   where client_id = p_client and (p_version_no is null or version_no = p_version_no)
   order by version_no desc limit 1;
  if v is null then raise exception 'not_found: no published foundation' using errcode = 'P0002'; end if;
  return v.snapshot || jsonb_build_object('version_id', v.id, 'published_at', v.published_at);
end $$;

-- ---------------------------------------------------------------- naming
create or replace function public.mark_naming_set_up(p_client uuid, p_document_ref text) returns void
language plpgsql security definer set search_path = public as $$
declare a uuid; vid uuid;
begin
  a := public._require_member(p_client);
  select id into vid from public.foundation_versions where client_id = p_client order by version_no desc limit 1;
  if vid is null then raise exception 'publish a foundation version first' using errcode = '23514'; end if;
  if p_document_ref is null or btrim(p_document_ref) = '' then
    raise exception 'document reference required' using errcode = '23514';
  end if;
  update public.naming_setups
     set status = 'set_up', document_ref = btrim(p_document_ref), foundation_version_id = vid,
         reviewed_by = auth.uid(), reviewed_at = now()
   where client_id = p_client;
  perform public._audit(a, p_client, 'naming_set_up', 'naming_setups', vid);
end $$;

create or replace function public.return_naming_to_draft(p_client uuid) returns void
language plpgsql security definer set search_path = public as $$
declare a uuid;
begin
  a := public._require_member(p_client);
  update public.naming_setups set status = 'required', reviewed_by = null, reviewed_at = null where client_id = p_client;
  perform public._audit(a, p_client, 'naming_required', 'naming_setups', null);
end $$;

-- ---------------------------------------------------------------- overview (checklist + card counts)
create or replace function public.get_client_overview(p_client uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r public.questionnaire_responses; n public.naming_setups; lv public.foundation_versions;
        cnt jsonb; has_link boolean; ever_link boolean; missing text[]; steps jsonb;
        ok_aud boolean; ok_ang boolean; ok_mech boolean;
begin
  perform public._require_member(p_client);
  select * into r from public.questionnaire_responses where client_id = p_client;
  select * into n from public.naming_setups where client_id = p_client;
  select * into lv from public.foundation_versions where client_id = p_client order by version_no desc limit 1;
  select coalesce(jsonb_object_agg(type, c), '{}') into cnt
    from (select type, count(*) c from public.foundation_entries where client_id = p_client and status = 'approved' group by type) x;
  has_link := exists (select 1 from public.questionnaire_links where client_id = p_client and revoked_at is null and expires_at > now());
  ever_link := exists (select 1 from public.questionnaire_links where client_id = p_client);
  missing := public._missing_required(r.schema_version, r.answers);
  ok_aud := coalesce((cnt->>'audience')::int, 0) > 0 and coalesce((cnt->>'persona')::int, 0) > 0;
  ok_ang := coalesce((cnt->>'main_angle')::int, 0) > 0 and coalesce((cnt->>'sub_angle')::int, 0) > 0;
  ok_mech := coalesce((cnt->>'ump')::int, 0) > 0 and coalesce((cnt->>'ums')::int, 0) > 0;
  steps := jsonb_build_array(
    jsonb_build_object('key','shared','label','Questionnaire shared or completed manually',
      'done', ever_link or r.status = 'submitted' or (r.entry_route = 'manual' and r.answers <> '{}'::jsonb and r.updated_at > r.created_at)),
    jsonb_build_object('key','submitted','label','Questionnaire answered / submitted','done', r.status = 'submitted'),
    jsonb_build_object('key','audience','label','Audience & persona defined','done', ok_aud),
    jsonb_build_object('key','angles','label','Main angles & sub-angles defined','done', ok_ang),
    jsonb_build_object('key','mechanisms','label','Problem & solution mechanisms reviewed','done', ok_mech),
    jsonb_build_object('key','published','label','Final foundation published','done', lv.id is not null),
    jsonb_build_object('key','naming','label','Naming convention set up','done', n.status = 'set_up'));
  return jsonb_build_object(
    'checklist', steps,
    'questionnaire', jsonb_build_object('status', r.status, 'entry_route', r.entry_route, 'submitted_at', r.submitted_at,
        'submitted_by_label', r.submitted_by_label, 'missing_required', to_jsonb(missing), 'has_active_link', has_link,
        'schema_version', r.schema_version),
    'client_assets', (select count(*) from public.sources where client_id = p_client and origin = 'questionnaire'),
    'source_library', (select count(*) from public.sources where client_id = p_client and origin = 'agency'),
    'accounts', jsonb_build_object(
        'total', (select count(*) from public.account_associations where client_id = p_client),
        'connected', (select count(*) from public.account_associations where client_id = p_client and status = 'connected')),
    'foundation', jsonb_build_object('latest_version_no', lv.version_no, 'published_at', lv.published_at,
        'approved_counts', cnt,
        'pending', (select count(*) from public.foundation_entries where client_id = p_client and status = 'draft')),
    'naming', jsonb_build_object('status', n.status, 'document_ref', n.document_ref, 'reviewed_at', n.reviewed_at,
        'foundation_version_no', (select version_no from public.foundation_versions where id = n.foundation_version_id)));
end $$;

-- ---------------------------------------------------------------- staff invitations
create or replace function public.invite_member(p_email text, p_role text default 'agency_staff') returns void
language plpgsql security definer set search_path = public as $$
declare a uuid; u uuid; em text := lower(btrim(p_email));
begin
  select agency_id into a from public.memberships where user_id = auth.uid() and role = 'agency_admin' order by created_at limit 1;
  if a is null then raise exception 'forbidden: agency_admin role required' using errcode = '42501'; end if;
  if p_role not in ('agency_admin','agency_staff') then raise exception 'invalid role' using errcode = '22023'; end if;
  insert into public.invitations (agency_id, email, role) values (a, em, p_role)
    on conflict (agency_id, email) do update set role = excluded.role;
  select id into u from auth.users where lower(email) = em;
  if u is not null then
    insert into public.memberships (agency_id, user_id, email, role) values (a, u, em, p_role)
      on conflict (agency_id, user_id) do update set role = excluded.role;
    update public.invitations set accepted_at = now() where agency_id = a and email = em;
  end if;
  perform public._audit(a, null, 'invite', 'invitations', null, null, jsonb_build_object('email', em, 'role', p_role));
end $$;

-- New sign-ups get a membership only if they were invited.
create or replace function public.accept_invitations() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.memberships (agency_id, user_id, email, role, created_by)
    select i.agency_id, new.id, lower(new.email), i.role, i.created_by
      from public.invitations i where lower(i.email) = lower(new.email) and i.accepted_at is null
    on conflict (agency_id, user_id) do nothing;
  update public.invitations set accepted_at = now() where lower(email) = lower(new.email) and accepted_at is null;
  return new;
end $$;
create trigger on_auth_user_created_accept_invites after insert on auth.users
  for each row execute function public.accept_invitations();

-- ---------------------------------------------------------------- grants
-- Nothing is executable by default; then grant exactly what each role needs.
revoke execute on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

grant execute on function public.get_questionnaire_by_token(text) to anon, authenticated;
grant execute on function public.save_questionnaire_by_token(text, jsonb, boolean) to anon, authenticated;

grant execute on function public.is_member(uuid), public.is_admin(uuid), public.my_context(),
  public.create_client(text, text, text, uuid), public.archive_client(uuid),
  public.create_questionnaire_link(uuid, int), public.revoke_questionnaire_link(uuid),
  public.save_questionnaire(uuid, jsonb, boolean), public.approve_entry(uuid), public.reject_entry(uuid, text),
  public.publish_foundation(uuid, text), public.get_published_foundation(uuid, int),
  public.mark_naming_set_up(uuid, text), public.return_naming_to_draft(uuid),
  public.get_client_overview(uuid), public.invite_member(text, text)
  to authenticated;

-- Trigger functions run as table owner; they do not need grants.

-- ---------------------------------------------------------------- private storage
insert into storage.buckets (id, name, public, file_size_limit)
values ('client-files', 'client-files', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;

-- Agency members read/write files under {client_id}/… of their own agency's clients.
create policy client_files_select on storage.objects for select to authenticated
  using (bucket_id = 'client-files' and public.is_member(public._client_agency(((storage.foldername(name))[1])::uuid)));
create policy client_files_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'client-files' and public.is_member(public._client_agency(((storage.foldername(name))[1])::uuid)));
create policy client_files_delete on storage.objects for delete to authenticated
  using (bucket_id = 'client-files' and public.is_member(public._client_agency(((storage.foldername(name))[1])::uuid)));
grant execute on function public._client_agency(uuid) to authenticated;
