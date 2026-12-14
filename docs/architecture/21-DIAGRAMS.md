# 21 · Diagrams

## C4 context
```mermaid
flowchart LR
  staff[Agency staff / admin] -->|HTTPS, email+password| app[Agency Creative OS SPA]
  client[Client contact] -->|/q/:token link| app
  app -->|PostgREST / RPC / Storage| sb[(Supabase EU: Postgres, Auth, Storage, Edge Fn)]
  future[Future modules 01-06] -->|get_published_foundation| sb
```

## Containers
```mermaid
flowchart TB
  subgraph CF[Cloudflare Pages]
    spa[React SPA static build]
  end
  subgraph SB[Supabase eu-central-1]
    auth[Auth]
    rest[PostgREST + RPC]
    pg[(Postgres + RLS + triggers)]
    st[(Storage: client-files private)]
    fn[Edge Function client-upload]
  end
  spa --> auth & rest & st
  spa -->|anon token form| fn
  rest --> pg
  fn -->|service role, server only| pg & st
```

## Sequence · J2 client submits via link
```mermaid
sequenceDiagram
  participant A as Agency (admin/staff)
  participant DB as Postgres RPC
  participant C as Client browser (anon)
  A->>DB: create_questionnaire_link(client)
  DB-->>A: token (once); stores sha256(token)
  A->>C: sends URL /q/token
  C->>DB: get_questionnaire_by_token(token)
  DB-->>C: {client_name, schema_version, answers, status, expires_at}
  C->>DB: save_questionnaire_by_token(token, answers, submit=true)
  DB->>DB: drop unknown keys · check required · status=submitted · sync sources · audit
  A->>DB: get_client_overview(client)
  DB-->>A: checklist step 2 = Complete
```

## Sequence · J5 publish
```mermaid
sequenceDiagram
  participant S as Staff
  participant Ad as Admin
  participant DB as Postgres
  S->>DB: insert foundation_entries (draft) · approve_entry
  Ad->>DB: publish_foundation(client)
  DB->>DB: require submitted + 6 groups · snapshot → foundation_versions vN (immutable) · naming=required
  Ad->>DB: get_published_foundation(client) → Export JSON
```
