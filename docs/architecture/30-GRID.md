# 30 · Grid (layers × concerns)

| Layer | Security | Privacy | Reliability | Performance | Quality | Observability | Cost |
|---|---|---|---|---|---|---|---|
| UI | CSP, no-referrer, no service key (verify.sh) | token URL never logged/referrer'd | error + retry states | 1 bundle ~180 kB gz; query cache 15 s | tsc strict, e2e J1–J3 | browser console only (Phase 1) | free (Pages) |
| API/RPC | role check in every RPC; anon = 2 RPCs only | anon payload = 5 keys | transactional RPCs | indexed lookups by client_id | SQL acceptance suite | audit_events | free tier |
| Data | RLS on all tables; immutable versions; entries guard; no credential columns | EU region; private bucket; agency_id tenancy | constraints + triggers | indexes on client_id/status | fitness: agency_id+RLS per table | audit_events append-only | 500 MB DB free |
| Platform | secrets in env/CI only | — | Pages keeps last good deploy | CDN | CI verify gate | Supabase logs, CF analytics | $0 at launch |
| AI | N/A — no LLM in Phase 1 | N/A | N/A | N/A | N/A | N/A | N/A |
| Integrations | N/A — registry only, status locked to `unconnected` | IDs/names only | N/A | N/A | N/A | N/A | N/A |
