# ADR 0002 · Backend + DB: Supabase (Postgres, Auth, Storage, RLS, RPC), EU
Status: accepted

| Option | Verdict |
|---|---|
| **Supabase, eu-central-1** | ✅ Real Postgres + auth + private storage in one free tier; security enforced in the DB |
| Custom API (Quarkus/Spring) + managed Postgres | ✗ Rejected: a server to host and pay for; 3 h deadline |
