# 20 · Seams and contracts

| Seam | Contract artefact | Owner | Versioning | Test | When the other side fails |
|---|---|---|---|---|---|
| UI ⇄ DB tables (reads) | RLS policies + `src/lib/types.ts` | backend | additive columns only | SQL acceptance 1c; e2e J1/J3 | Error box + Retry |
| UI ⇄ RPC (writes) | function signatures in `20261214090100_foundation_rpc.sql` | backend | new name for breaking change | SQL acceptance; e2e | `friendlyError` maps codes (`missing_required`, `publish_blocked`, `forbidden`, `link_invalid`) |
| Client form ⇄ token RPCs (anon) | `get/save_questionnaire_by_token` (5-key payload) | backend | `schema_version` in payload | acceptance 2a–2e, 4; e2e J1/J2 | Standalone "no longer active" page |
| Questionnaire schema ⇄ server validation | `schema.ts` ⇄ `questionnaire_schema_versions` | product | bump `SCHEMA_VERSION` + migration | `schema.test.ts` (fitness) | CI fails |
| Client form ⇄ Edge `client-upload` | `{token,file_name,size,mime}` → `{path, upload_token}` | backend | additive | manual (time-box) | Form says "paste a link instead" |
| Foundation ⇄ future modules | `get_published_foundation` → `contracts/foundation.v1.schema.json` | backend | `schema: foundation.v1`; breaking → v2 RPC | e2e J3 validates export with ajv; acceptance 7/8 | Module shows "not published" |
| Repo ⇄ Cloudflare | `deploy.yml` | platform | — | CI | previous deployment keeps serving |
