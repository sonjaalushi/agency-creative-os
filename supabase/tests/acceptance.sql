-- SQL acceptance tests for Module 00 (brief §8). Runs against a seeded project and ROLLS BACK:
-- success is the error message 'ALL_ACCEPTANCE_TESTS_PASSED'; anything else is a failure.
-- Run: paste into the SQL editor / `supabase db execute`, or via the Supabase MCP execute_sql.
do $$
declare
  admin_id uuid; staff_id uuid; ryze uuid; empty_c uuid; n int; j jsonb; tok text; link uuid;
  e uuid; e2 uuid; ok boolean;
  procedure_name text;
begin
  select user_id into admin_id from public.memberships where email = 'admin@demo.agency';
  select user_id into staff_id from public.memberships where email = 'staff@demo.agency';
  select id into ryze from public.clients where name = 'RYZE — demo';
  if admin_id is null or ryze is null then raise exception 'FAIL: seed data missing'; end if;

  -- helper: act as a role
  -- (set local role + jwt claims; RLS and grants apply exactly as for API callers)

  ---------------------------------------------------------------- 1. anon cannot read tables
  execute 'set local role anon';
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  begin
    perform count(*) from public.clients;
    raise exception 'FAIL 1: anon could read clients';
  exception when insufficient_privilege then null; end;
  begin
    perform public.get_client_overview(ryze);
    raise exception 'FAIL 1b: anon could call get_client_overview';
  exception when insufficient_privilege then null; end;
  execute 'reset role';

  -- 1c. an authenticated user with no membership sees nothing
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', gen_random_uuid(), 'role', 'authenticated')::text, true);
  select count(*) into n from public.clients;
  if n <> 0 then raise exception 'FAIL 1c: non-member sees % clients', n; end if;
  execute 'reset role';

  ---------------------------------------------------------------- 2. links: scoped, revocable, expiring
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', staff_id, 'role', 'authenticated')::text, true);
  j := public.create_questionnaire_link(ryze);
  tok := j->>'token'; link := (j->>'link_id')::uuid;
  execute 'reset role';
  if (select token_hash from public.questionnaire_links where id = link) = tok then
    raise exception 'FAIL 2: plain token stored';
  end if;

  execute 'set local role anon';
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  j := public.get_questionnaire_by_token(tok);
  if j->>'client_name' <> 'RYZE — demo' then raise exception 'FAIL 2a: wrong client %', j->>'client_name'; end if;
  if (select array_agg(k order by k) from jsonb_object_keys(j) k)
     <> array['answers','client_name','expires_at','schema_version','status'] then
    raise exception 'FAIL 2b: token RPC returns extra keys %', j;
  end if;
  begin
    perform public.get_questionnaire_by_token(repeat('a', 64));
    raise exception 'FAIL 2c: unknown token accepted';
  exception when raise_exception then
    if sqlerrm <> 'link_invalid' then raise; end if;
  end;
  execute 'reset role';

  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', staff_id, 'role', 'authenticated')::text, true);
  perform public.revoke_questionnaire_link(link);
  execute 'reset role';
  execute 'set local role anon';
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  begin
    perform public.get_questionnaire_by_token(tok);
    raise exception 'FAIL 2d: revoked link still works';
  exception when raise_exception then
    if sqlerrm <> 'link_invalid' then raise; end if;
  end;
  execute 'reset role';

  -- expired link
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', staff_id, 'role', 'authenticated')::text, true);
  j := public.create_questionnaire_link(ryze);
  execute 'reset role';
  update public.questionnaire_links set expires_at = now() - interval '1 minute' where id = (j->>'link_id')::uuid;
  execute 'set local role anon';
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  begin
    perform public.save_questionnaire_by_token(j->>'token', '{}'::jsonb, false);
    raise exception 'FAIL 2e: expired link still works';
  exception when raise_exception then
    if sqlerrm <> 'link_invalid' then raise; end if;
  end;
  execute 'reset role';

  ---------------------------------------------------------------- 4. server rejects missing required fields
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', staff_id, 'role', 'authenticated')::text, true);
  empty_c := public.create_client('Acceptance test client', 'client_link');
  j := public.create_questionnaire_link(empty_c);
  execute 'reset role';
  execute 'set local role anon';
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  begin
    perform public.save_questionnaire_by_token(j->>'token', '{"brand_name":"X","website":"https://x.test"}'::jsonb, true);
    raise exception 'FAIL 4: submit with missing required accepted';
  exception when check_violation then
    if sqlerrm not like 'missing_required:%' then raise; end if;
  end;
  -- 3. a complete submit works and flips the checklist
  perform public.save_questionnaire_by_token(j->>'token',
    '{"brand_name":"X","website":"https://x.test","markets":["Germany"],"channels":["Meta"],"primary_kpi":"CPA","currency":"EUR",
      "guidelines_url":"https://x.test/guide","password":"should-be-dropped"}'::jsonb, true);
  execute 'reset role';
  if (select answers ? 'password' from public.questionnaire_responses where client_id = empty_c) then
    raise exception 'FAIL 10: unknown key stored';
  end if;
  if (select count(*) from public.sources where client_id = empty_c and origin = 'questionnaire') < 2 then
    raise exception 'FAIL 3b: questionnaire links not synced to Client assets';
  end if;
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', staff_id, 'role', 'authenticated')::text, true);
  j := public.get_client_overview(empty_c);
  if not (j->'checklist'->1->>'done')::boolean then raise exception 'FAIL 3: checklist not Complete after submit'; end if;

  ---------------------------------------------------------------- 6. publish blocked until all six groups approved
  begin
    execute 'reset role';
    execute 'set local role authenticated';
    perform set_config('request.jwt.claims', json_build_object('sub', admin_id, 'role', 'authenticated')::text, true);
    perform public.publish_foundation(empty_c);
    raise exception 'FAIL 6: publish allowed with no approved entries';
  exception when check_violation then
    if sqlerrm not like 'publish_blocked:%' then raise; end if;
  end;

  ---------------------------------------------------------------- 5. approved entries are immutable; propose edit = new draft
  select id into e from public.foundation_entries where client_id = ryze and type = 'audience' and status = 'approved' limit 1;
  begin
    update public.foundation_entries set label = 'Changed in place' where id = e;
    get diagnostics n = row_count;
    if n > 0 then raise exception 'FAIL 5: approved entry edited in place'; end if;
  exception when raise_exception then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;
  insert into public.foundation_entries (client_id, type, label, definition, supersedes_id)
    values (ryze, 'audience', 'Daily coffee drinkers (v2)', 'Edited definition', e) returning id into e2;
  perform public.approve_entry(e2);
  execute 'reset role';
  if (select status from public.foundation_entries where id = e) <> 'superseded' then
    raise exception 'FAIL 5b: superseded entry not marked';
  end if;
  begin  -- even the table owner cannot edit an approved entry (trigger, not just RLS)
    update public.foundation_entries set label = 'Owner edit' where id = e2;
    raise exception 'FAIL 5c: owner edited approved entry';
  exception when raise_exception then
    if sqlerrm like 'FAIL%' then raise; end if;
  end;

  ---------------------------------------------------------------- 9. staff cannot publish; admin can
  execute 'set local role authenticated';
  perform set_config('request.jwt.claims', json_build_object('sub', staff_id, 'role', 'authenticated')::text, true);
  begin
    perform public.publish_foundation(ryze);
    raise exception 'FAIL 9: staff published';
  exception when insufficient_privilege then null; end;

  ---------------------------------------------------------------- 7. v2 keeps v1 and resets naming
  perform public.mark_naming_set_up(ryze, 'https://example.com/naming-doc');
  perform set_config('request.jwt.claims', json_build_object('sub', admin_id, 'role', 'authenticated')::text, true);
  j := public.publish_foundation(ryze, 'acceptance v2');
  if (j->>'version_no')::int <> 2 then raise exception 'FAIL 7: expected v2, got %', j; end if;
  j := public.get_published_foundation(ryze, 1);
  if (j->>'version_no')::int <> 1 or jsonb_array_length(j->'groups'->'audience') <> 1 then
    raise exception 'FAIL 7b: v1 not retrievable';
  end if;
  if (select status from public.naming_setups where client_id = ryze) <> 'required' then
    raise exception 'FAIL 7c: naming not reset';
  end if;
  ---------------------------------------------------------------- 8. export shape has ids
  j := public.get_published_foundation(ryze);
  if j->>'published_at' is null or (j->'groups'->'audience'->0->>'id') is null or j->>'schema' <> 'foundation.v1' then
    raise exception 'FAIL 8: export shape %', j;
  end if;
  execute 'reset role';

  ---------------------------------------------------------------- 6b. versions immutable even for the owner
  begin
    update public.foundation_versions set notes = 'tampered' where client_id = ryze;
    raise exception 'FAIL 6b: version updated';
  exception when raise_exception then
    if sqlerrm not like 'foundation_versions are immutable%' then raise; end if;
  end;
  begin
    delete from public.foundation_versions where client_id = ryze;
    raise exception 'FAIL 6c: version deleted';
  exception when raise_exception then
    if sqlerrm not like 'foundation_versions are immutable%' then raise; end if;
  end;

  raise exception 'ALL_ACCEPTANCE_TESTS_PASSED';
end $$;
