#!/usr/bin/env bash
# Runs a command with TEST_DATABASE_URL pointing at the Railway develop test-only Postgres.
# The URL is built inside the child shell from Railway variables and is never printed.
exec railway run --project 080ae9b6-c4e6-4589-85af-56ec26c11b89 --environment develop --service Postgres-iSEH -- \
  bash -c 'export TEST_DATABASE_URL="postgresql://${PGUSER}:${PGPASSWORD}@${RAILWAY_TCP_PROXY_DOMAIN}:${RAILWAY_TCP_PROXY_PORT}/${PGDATABASE}"; unset DATABASE_URL PGPASSWORD POSTGRES_PASSWORD; exec "$@"' _ "$@"
