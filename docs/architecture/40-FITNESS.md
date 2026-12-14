# 40 · Fitness functions

| Check | Protects | Tool | Threshold | Where |
|---|---|---|---|---|
| Typecheck | UI ⇄ types | `tsc -b` strict | 0 errors | verify.sh, CI |
| Schema ⇄ server lists | ADR 0005 | `schema.test.ts` | equal | verify.sh, CI |
| No credential fields in questionnaire | brief §2 | `schema.test.ts` | 0 | verify.sh, CI |
| Secret heuristic | account registry | `secrets.test.ts` | pass | verify.sh, CI |
| No service-role key in src/dist | ADR 0002 | grep + JWT decode | 0 | verify.sh, CI |
| No credential columns | brief §8.10 | grep migrations | 0 | verify.sh, CI |
| agency_id + RLS on every table | tenancy | grep migrations | all tables | verify.sh, CI |
| Immutability trigger present | ADR 0006 | grep | present | verify.sh, CI |
| anon grants = token RPCs only | brief §8.1 | grep | 2 | verify.sh, CI |
| SQL acceptance (§8 checks 1–10) | rules | `supabase/tests/acceptance.sql` | `ALL_ACCEPTANCE_TESTS_PASSED` | after each migration |
| Smoke journeys J1–J3 | end-to-end | Playwright | 3/3 | after deploy (`BASE_URL=…`) |
