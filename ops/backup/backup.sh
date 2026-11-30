#!/bin/sh
set -eu
umask 077

: "${DATABASE_URL:?Falta DATABASE_URL}"
: "${RAILWAY_ENVIRONMENT_NAME:?Falta RAILWAY_ENVIRONMENT_NAME}"
: "${BACKUP_R2_ENDPOINT:?Falta BACKUP_R2_ENDPOINT}"
: "${BACKUP_R2_BUCKET:?Falta BACKUP_R2_BUCKET}"
: "${BACKUP_R2_ACCESS_KEY_ID:?Falta BACKUP_R2_ACCESS_KEY_ID}"
: "${BACKUP_R2_SECRET_ACCESS_KEY:?Falta BACKUP_R2_SECRET_ACCESS_KEY}"

endpoint=${BACKUP_R2_ENDPOINT%/}
case ${endpoint#https://} in
  *[!a-z0-9.-]*) printf '%s\n' 'Endpoint R2 inválido' >&2; exit 1 ;;
  *.r2.cloudflarestorage.com) ;;
  *) printf '%s\n' 'Endpoint R2 inválido' >&2; exit 1 ;;
esac
case $BACKUP_R2_BUCKET in
  *[!a-z0-9-]*) printf '%s\n' 'Nombre de bucket R2 inválido' >&2; exit 1 ;;
esac
case $RAILWAY_ENVIRONMENT_NAME in
  *[!a-zA-Z0-9_-]*) printf '%s\n' 'Nombre de entorno Railway inválido para el prefijo R2' >&2; exit 1 ;;
esac

started=$(date +%s)
work_dir=$(mktemp -d /tmp/megatravel-backup.XXXXXXXX)
trap 'rm -rf -- "$work_dir"' EXIT
trap 'exit 1' HUP INT TERM
export BACKUP_ARCHIVE="$work_dir/backup.dump"
export PGCONNECT_TIMEOUT=15

# El conteo y pg_dump leen el mismo snapshot aunque cambie la BD durante la copia.
psql -XqwAt --set=ON_ERROR_STOP=1 --dbname="$DATABASE_URL" > "$work_dir/counts" <<'SQL'
BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
SELECT pg_export_snapshot() AS snapshot \gset
\setenv BACKUP_SNAPSHOT :snapshot
\! pg_dump --format=custom --no-password --lock-wait-timeout=30s --snapshot="$BACKUP_SNAPSHOT" --file="$BACKUP_ARCHIVE" --dbname="$DATABASE_URL"
\if :SHELL_ERROR
\quit
\endif
SELECT (SELECT count(*) FROM public.users) || ' ' || (SELECT count(*) FROM public.sessions);
COMMIT;
SQL

if ! read -r users sessions < "$work_dir/counts" || [ ! -s "$BACKUP_ARCHIVE" ]; then
  printf '%s\n' 'Falló la creación del backup de PostgreSQL' >&2
  exit 1
fi

object="$RAILWAY_ENVIRONMENT_NAME/$(date -u +%Y%m%dT%H%M%SZ)-${work_dir##*.}.dump"
sha256=$(sha256sum < "$BACKUP_ARCHIVE")
sha256=${sha256%% *}
set --
if [ -n "${BACKUP_R2_SESSION_TOKEN:-}" ]; then
  set -- --variable '%BACKUP_R2_SESSION_TOKEN' \
    --expand-header 'x-amz-security-token: {{BACKUP_R2_SESSION_TOKEN}}'
fi
http_status=$(curl --disable --silent --show-error --fail --output /dev/null \
  --proto '=https' --connect-timeout 15 --max-time 300 --retry 2 --retry-max-time 300 \
  --aws-sigv4 'aws:amz:auto:s3' \
  --variable '%BACKUP_R2_ACCESS_KEY_ID' --variable '%BACKUP_R2_SECRET_ACCESS_KEY' \
  --expand-user '{{BACKUP_R2_ACCESS_KEY_ID}}:{{BACKUP_R2_SECRET_ACCESS_KEY}}' \
  "$@" \
  --header "x-amz-content-sha256: $sha256" --header "x-amz-meta-sha256: $sha256" \
  --header "x-amz-meta-users: $users" --header "x-amz-meta-sessions: $sessions" \
  --upload-file "$BACKUP_ARCHIVE" --write-out '%{http_code}' \
  "$endpoint/$BACKUP_R2_BUCKET/$object")
if [ "$http_status" != 200 ]; then
  printf 'R2 devolvió HTTP %s al guardar el backup\n' "$http_status" >&2
  exit 1
fi

printf 'backup_ok object=%s sha256=%s users=%s sessions=%s seconds=%s\n' \
  "$object" "$sha256" "$users" "$sessions" "$(($(date +%s) - started))"
