#!/usr/bin/env bash
# Backup and restore drill for the Docker deployment (G-061 option A). Starts a throwaway Postgres container, applies every migration with
# `npm run migrate`, takes a custom-format `pg_dump`, restores it into a second database and compares every public table (row counts) and the
# table list. Prints the timings (the measured recovery time) and exits 1 on any difference. It touches only its own container, which it removes.
# Usage: bash scripts/docker/backup-restore-drill.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
NAME="buffr-drill-pg-$$"
WORK="$(mktemp -d)"
IMAGE="postgres:16-alpine"
now() { date +%s; }

docker run -d --name "$NAME" -e POSTGRES_USER=buffr -e POSTGRES_PASSWORD=drill -e POSTGRES_DB=buffrsandbox -p 127.0.0.1::5432 "$IMAGE" >/dev/null
cleanup() { docker rm -f "$NAME" >/dev/null 2>&1 || true; rm -r "$WORK"; }
trap cleanup EXIT

for _ in $(seq 1 60); do
  docker exec "$NAME" pg_isready -U buffr -d buffrsandbox >/dev/null 2>&1 && break
  sleep 1
done
docker exec "$NAME" pg_isready -U buffr -d buffrsandbox >/dev/null

PORT="$(docker port "$NAME" 5432/tcp | head -1 | sed 's/.*://')"
URL="postgres://buffr:drill@127.0.0.1:${PORT}/buffrsandbox"

T0=$(now)
(cd "$ROOT" && DATABASE_URL="$URL" npm run migrate --silent >/dev/null)
T1=$(now)

docker exec "$NAME" pg_dump -U buffr -Fc -f /tmp/drill.dump buffrsandbox
T2=$(now)

docker exec "$NAME" createdb -U buffr buffr_restore
docker exec "$NAME" pg_restore -U buffr -d buffr_restore --no-owner /tmp/drill.dump
T3=$(now)

# One line per public table: name and exact row count, in a stable order.
COUNTS="select table_name || ' ' || (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from %I.%I', table_schema, table_name), false, true, '')))[1]::text from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' order by table_name"
docker exec "$NAME" psql -U buffr -d buffrsandbox -Atc "$COUNTS" > "$WORK/source.txt"
docker exec "$NAME" psql -U buffr -d buffr_restore -Atc "$COUNTS" > "$WORK/restored.txt"

TABLES="$(wc -l < "$WORK/source.txt" | tr -d ' ')"
ROWS="$(awk '{s+=$2} END {print s+0}' "$WORK/source.txt")"
if diff -q "$WORK/source.txt" "$WORK/restored.txt" >/dev/null; then
  echo "backup-restore-drill: ok. ${TABLES} tables and ${ROWS} rows identical after restore. migrate $((T1 - T0))s, dump $((T2 - T1))s, restore $((T3 - T2))s (measured recovery time $((T3 - T1))s)"
else
  echo "backup-restore-drill: FAIL. source and restored databases differ:" >&2
  diff "$WORK/source.txt" "$WORK/restored.txt" >&2 || true
  exit 1
fi
