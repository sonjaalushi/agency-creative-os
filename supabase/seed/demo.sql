-- DEMO DATA ONLY. Fictional. Run once on an empty project (see README "Seed demo data").
-- Replace __ADMIN_PASSWORD__ / __STAFF_PASSWORD__ before running; never commit real passwords.
do $$
declare
  ag uuid := gen_random_uuid();
  admin_id uuid := gen_random_uuid();
  staff_id uuid := gen_random_uuid();
  ryze uuid; empty_c uuid; s1 uuid;
  e_aud uuid; e_per uuid; e_energy uuid; e_life uuid; e_sub uuid; e_ump uuid; e_ums uuid;
begin
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, email_change,
    email_change_token_new, recovery_token)
  values
    ('00000000-0000-0000-0000-000000000000', admin_id, 'authenticated', 'authenticated', 'admin@demo.agency',
     extensions.crypt('__ADMIN_PASSWORD__', extensions.gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}', '{"name":"Chantal (demo admin)"}', now(), now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', staff_id, 'authenticated', 'authenticated', 'staff@demo.agency',
     extensions.crypt('__STAFF_PASSWORD__', extensions.gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}', '{"name":"Demo staff"}', now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values
    (gen_random_uuid(), admin_id, admin_id::text, jsonb_build_object('sub', admin_id::text, 'email', 'admin@demo.agency', 'email_verified', true), 'email', now(), now(), now()),
    (gen_random_uuid(), staff_id, staff_id::text, jsonb_build_object('sub', staff_id::text, 'email', 'staff@demo.agency', 'email_verified', true), 'email', now(), now(), now());

  insert into public.agencies (id, name) values (ag, 'Performance Creative Agency');
  insert into public.memberships (agency_id, user_id, email, role) values
    (ag, admin_id, 'admin@demo.agency', 'agency_admin'),
    (ag, staff_id, 'staff@demo.agency', 'agency_staff');

  -- act as the demo admin for the RPCs below
  perform set_config('request.jwt.claims', json_build_object('sub', admin_id, 'role', 'authenticated')::text, true);

  ryze := public.create_client('RYZE — demo', 'client_link', 'https://www.ryzesuperfoods.com/', ag);
  update public.clients set is_demo = true where id = ryze;
  perform public._save_answers(ryze, jsonb_build_object(
    'brand_name', 'RYZE — demo',
    'website', 'https://www.ryzesuperfoods.com/',
    'markets', jsonb_build_array('United States', 'Canada'),
    'channels', jsonb_build_array('Meta', 'TikTok', 'Google / YouTube'),
    'products', jsonb_build_array(jsonb_build_object('name', 'Mushroom coffee (demo)', 'price', '40', 'currency', 'USD', 'subscription', true)),
    'proof_points', 'DEMO DATA — fictional proof points for the walkthrough.',
    'claims_restrictions', 'DEMO DATA — no medical or efficacy claims.',
    'audiences', 'Daily coffee drinkers; reluctant switchers; wellness routine builders (demo).',
    'angles', 'Energy; lifestyle; coffee replacement (demo).',
    'competitors_direct', jsonb_build_array(jsonb_build_object('name', 'Demo competitor A', 'url', 'https://example.com/a')),
    'own_landing_pages', 'https://www.ryzesuperfoods.com/',
    'primary_kpi', 'CPA',
    'currency', 'USD',
    'attribution', 'Meta 7-day click / 1-day view',
    'accounts_to_register', 'Demo account — unconnected (reporting only)'
  ), true, 'client_link', 'Client (questionnaire link) — demo');

  insert into public.sources (client_id, category, title, url, origin)
    values (ryze, 'Research', 'DEMO-S1 · Illustrative customer research note', 'https://example.com/demo-s1', 'agency')
    returning id into s1;
  insert into public.account_associations (client_id, type, display_name, provider_ref, relationship, notes)
    values (ryze, 'meta_ad_account', 'Demo account — unconnected', 'Not registered with provider', 'Reporting only', 'Demo data');

  insert into public.foundation_entries (client_id, type, label, definition, product_scope, evidence_source_ids, confidence)
    values (ryze, 'audience', 'Daily coffee drinkers', 'A recurring coffee habit; combine with life stage only where relevant.', 'All products', array[s1], 'medium')
    returning id into e_aud;
  insert into public.foundation_entries (client_id, type, label, definition, product_scope, evidence_source_ids, confidence)
    values (ryze, 'persona', 'Reluctant coffee switcher', 'Wants to change the habit without losing taste or ritual.', 'All products', array[s1], 'medium')
    returning id into e_per;
  insert into public.foundation_entries (client_id, type, label, definition, product_scope, evidence_source_ids, confidence)
    values (ryze, 'main_angle', 'Energy', 'Broad energy-related customer interest; no implied efficacy.', 'All products', array[s1], 'medium')
    returning id into e_energy;
  insert into public.foundation_entries (client_id, type, label, definition, product_scope, evidence_source_ids, confidence)
    values (ryze, 'main_angle', 'Lifestyle', 'Routine and product choice.', 'All products', array[s1], 'medium')
    returning id into e_life;
  insert into public.foundation_entries (client_id, type, label, definition, parent_id, product_scope, evidence_source_ids, confidence)
    values (ryze, 'sub_angle', 'Coffee replacement', 'Alternative to a familiar drink.', e_life, 'All products', array[s1], 'medium')
    returning id into e_sub;
  insert into public.foundation_entries (client_id, type, label, definition, product_scope, evidence_source_ids, confidence)
    values (ryze, 'ump', 'Habit friction', 'Switching can feel difficult if a familiar ritual must change.', 'All products', array[s1], 'low')
    returning id into e_ump;
  insert into public.foundation_entries (client_id, type, label, definition, product_scope, evidence_source_ids, confidence, review_notes)
    values (ryze, 'ums', 'Coffee alternative', 'Product formulation and preparation; verify specifications before claim approval.', 'All products', array[s1], 'low',
            'Verify specifications before any claim is approved.')
    returning id into e_ums;

  perform public.approve_entry(e_aud); perform public.approve_entry(e_per); perform public.approve_entry(e_energy);
  perform public.approve_entry(e_life); perform public.approve_entry(e_sub); perform public.approve_entry(e_ump);
  perform public.approve_entry(e_ums);
  perform public.publish_foundation(ryze, 'Demo v1 — illustrative, not a validated customer foundation.');

  empty_c := public.create_client('Empty client — demo', 'manual', null, ag);
  update public.clients set is_demo = true where id = empty_c;
end $$;
