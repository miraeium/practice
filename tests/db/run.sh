#!/usr/bin/env bash
# 로컬 Postgres 16으로 마이그레이션·RLS·함수 테스트 (Supabase 역할을 흉내 냄)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PGBIN="${PGBIN:-/usr/lib/postgresql/16/bin}"
WORK="$(mktemp -d)"
PORT="${PGPORT_TEST:-54329}"
if [ "$(id -u)" = "0" ]; then RUNAS="su postgres -s /bin/bash -c"; chown -R postgres "$WORK"; else RUNAS="bash -c"; fi
cleanup() { $RUNAS "$PGBIN/pg_ctl -D $WORK/data -m immediate stop" >/dev/null 2>&1 || true; rm -rf "$WORK"; }
trap cleanup EXIT
$RUNAS "$PGBIN/initdb -D $WORK/data -A trust -U postgres >/dev/null"
$RUNAS "$PGBIN/pg_ctl -D $WORK/data -o '-p $PORT -k $WORK' -l $WORK/log start -w >/dev/null"
PSQL=(psql -h "$WORK" -p "$PORT" -U postgres -v ON_ERROR_STOP=1 -q -X)
"${PSQL[@]}" -c "create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;"
"${PSQL[@]}" -f "$ROOT/supabase/migrations/0001_init.sql"
"${PSQL[@]}" -f "$ROOT/tests/db/test.sql"
echo "DB tests: OK"
