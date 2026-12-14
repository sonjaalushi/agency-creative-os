# ADR 0005 · Questionnaire defined once in code, versioned in DB
Status: accepted

| Option | Verdict |
|---|---|
| **`src/questionnaire/schema.ts` renders both forms; server keeps required/allowed/link lists per `schema_version`; fitness test keeps them equal** | ✅ One file to edit + one migration; server validation without shipping TS to Postgres |
| Form builder stored in DB (JSON schema rendered dynamically) | ✗ Rejected: more moving parts; Chantal does not need to edit questions without a developer yet |
