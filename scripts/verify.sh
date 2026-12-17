#!/usr/bin/env bash
# Fast fitness functions. Run before every commit / by autopilot before stopping. CI runs the same.
set -euo pipefail
cd "$(dirname "$0")/.."
fail() { echo "✘ $1"; exit 1; }

echo "▶ typecheck";            npx tsc -b
echo "▶ unit + fitness tests";  npx vitest run --reporter=dot
echo "▶ build";                npx vite build --logLevel warn

echo "▶ no service-role key or secrets in frontend/build"
if grep -rEn "service_role|SERVICE_ROLE|sb_secret_" src 2>/dev/null; then fail "service-role/secret key referenced in frontend source"; fi
if grep -rEoq "sb_secret_[A-Za-z0-9_-]{20,}" dist; then fail "secret key in build output"; fi
for jwt in $(grep -rEoh "eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}" dist | sort -u); do
  echo "$jwt" | cut -d. -f2 | base64 -d 2>/dev/null | grep -q service_role && fail "service-role JWT in build output"
done

echo "▶ no credential columns in migrations"
if grep -iEn "^\s+(password|passwd|api_key|access_token|secret|refresh_token)\b" supabase/migrations/*.sql; then fail "credential-like column in schema"; fi

echo "▶ every table has agency_id and RLS"
for t in $(grep -ohE "create table public\.[a-z_]+" supabase/migrations/*.sql | awk -F. '{print $2}'); do
  [ "$t" = "questionnaire_schema_versions" ] && continue   # global reference data, read-only
  grep -qE "create table public\.$t \([^;]*agency_id" <(tr '\n' ' ' < <(cat supabase/migrations/*.sql)) || fail "$t has no agency_id"
  grep -q "alter table public.$t enable row level security" supabase/migrations/*.sql || fail "$t has no RLS"
done

echo "▶ published versions are immutable (trigger present)"
grep -q "foundation_versions_immutable" supabase/migrations/*.sql || fail "immutability trigger missing"

echo "▶ anon may execute only the token RPCs"
grep -E "grant execute .* to anon" supabase/migrations/*.sql | grep -vE "get_questionnaire_by_token|save_questionnaire_by_token" && fail "extra anon grant" || true

echo "▶ Every agent in .claude/agents/ pins a model"
for f in .claude/agents/*.md; do
  grep -Eq '^model: (opus|sonnet|haiku|inherit)$' "$f" || fail "$f has no model: line (opus|sonnet|haiku)"
done
echo "▶ AGENTS.md (Codex) matches CLAUDE.md (Claude Code)"
cmp -s CLAUDE.md AGENTS.md || fail "AGENTS.md and CLAUDE.md differ: edit one, copy to the other"

echo "✔ verify passed"
