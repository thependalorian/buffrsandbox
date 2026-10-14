#!/usr/bin/env bash
# Test database harness (G-002). Resolves DATABASE_URL the same way the app
# does (env first, then repo .env.local, then .env, then docker-compose default),
# verifies connectivity, then applies any pending migrations so integration
# tests always run against a complete schema. Idempotent: safe to run before
# every test invocation.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

url="${DATABASE_URL:-}"
if [ -z "$url" ]; then
  for f in .env.local .env; do
    if [ -f "$f" ]; then
      url="$(grep -E '^DATABASE_URL=' "$f" | head -1 | cut -d= -f2- | tr -d '"'\'' ' || true)"
      [ -n "$url" ] && break
    fi
  done
fi
if [ -z "$url" ]; then
  url="postgres://buffr:buffr@localhost:5432/buffrsandbox"
fi

# Never echo credentials: report host/database only.
safe="$(printf '%s' "$url" | sed -E 's#//[^@]+@#//***@#')"
echo "provision-test-db: target=${safe}"

export DATABASE_URL="$url"
node -e '
const { Client } = require("pg");
const c = new Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 8000 });
c.connect()
  .then(() => c.query("SELECT current_database() AS db, version() AS v"))
  .then((r) => { console.log("provision-test-db: connected db=" + r.rows[0].db); return c.end(); })
  .then(() => process.exit(0))
  .catch((e) => { console.error("provision-test-db: cannot reach test database: " + e.message); process.exit(1); });
'

npm run migrate -w @buffrsandbox/db > /tmp/provision-migrate.log 2>&1 || {
  echo "provision-test-db: migrate failed:" >&2
  tail -20 /tmp/provision-migrate.log >&2
  exit 1
}
applied="$(grep -c '^apply ' /tmp/provision-migrate.log || true)"
echo "provision-test-db: ready (migrations applied this run: ${applied})"
