#!/bin/sh
set -eu
umask 077
export LC_ALL=C

fail() {
  printf 'media_backup_error %s\n' "$1" >&2
  exit 1
}

dry_run=false
orphans_report=false
for option do
  case $option in
    --dry-run) dry_run=true ;;
    --orphans-report) orphans_report=true ;;
    *) fail 'Uso: backup-media.sh [--dry-run] [--orphans-report]' ;;
  esac
done

: "${R2_ENDPOINT:?Falta R2_ENDPOINT}"
: "${R2_BUCKET:?Falta R2_BUCKET}"
: "${R2_ACCESS_KEY_ID:?Falta R2_ACCESS_KEY_ID}"
: "${R2_SECRET_ACCESS_KEY:?Falta R2_SECRET_ACCESS_KEY}"

bucket_url() {
  endpoint=${1%/}
  case $endpoint in
    *[!a-z0-9.:/-]*) fail 'Endpoint R2 inválido' ;;
    https://*.r2.cloudflarestorage.com) ;;
    *) fail 'Endpoint R2 inválido' ;;
  esac
  case ${endpoint#https://} in
    *[!a-z0-9.-]*) fail 'Endpoint R2 inválido' ;;
  esac
  case $2 in
    *[!a-z0-9-]*) fail 'Nombre de bucket R2 inválido' ;;
  esac
  printf '%s/%s\n' "$endpoint" "$2"
}

source_url=$(bucket_url "$R2_ENDPOINT" "$R2_BUCKET")
if "$orphans_report"; then
  : "${DATABASE_URL:?Falta DATABASE_URL}"
else
  : "${RAILWAY_ENVIRONMENT_NAME:?Falta RAILWAY_ENVIRONMENT_NAME}"
  : "${BACKUP_R2_ENDPOINT:?Falta BACKUP_R2_ENDPOINT}"
  : "${BACKUP_R2_BUCKET:?Falta BACKUP_R2_BUCKET}"
  : "${BACKUP_R2_ACCESS_KEY_ID:?Falta BACKUP_R2_ACCESS_KEY_ID}"
  : "${BACKUP_R2_SECRET_ACCESS_KEY:?Falta BACKUP_R2_SECRET_ACCESS_KEY}"
  case $RAILWAY_ENVIRONMENT_NAME in
    *[!a-zA-Z0-9_-]*) fail 'Nombre de entorno Railway inválido para el prefijo R2' ;;
  esac
  backup_url=$(bucket_url "$BACKUP_R2_ENDPOINT" "$BACKUP_R2_BUCKET")
  [ "$source_url" != "$backup_url" ] || fail 'Origen y destino deben ser buckets distintos'
fi

work_dir=$(mktemp -d "${TMPDIR:-/tmp}/megatravel-media-backup.XXXXXXXX")
trap 'rm -rf -- "$work_dir"' EXIT
trap 'exit 1' HUP INT TERM

request() {
  case $1 in
    source) credentials=R2; session_token=${R2_SESSION_TOKEN:-} ;;
    backup) credentials=BACKUP_R2; session_token=${BACKUP_R2_SESSION_TOKEN:-} ;;
  esac
  shift
  if [ -n "$session_token" ]; then
    set -- --variable "%${credentials}_SESSION_TOKEN" \
      --expand-header "x-amz-security-token: {{${credentials}_SESSION_TOKEN}}" "$@"
  fi
  curl --disable --silent --show-error --globoff \
    --proto '=https' --connect-timeout 15 --max-time 300 \
    --aws-sigv4 'aws:amz:auto:s3' \
    --variable "%${credentials}_ACCESS_KEY_ID" --variable "%${credentials}_SECRET_ACCESS_KEY" \
    --expand-user "{{${credentials}_ACCESS_KEY_ID}}:{{${credentials}_SECRET_ACCESS_KEY}}" "$@"
}

list_source_keys() {
  token=''
  while :; do
    set --
    if [ -n "$token" ]; then
      set -- --data-urlencode "continuation-token=$token"
    fi
    status=$(request source --get --data 'list-type=2&encoding-type=url' "$@" \
      --output "$work_dir/list.xml" --write-out '%{http_code}' "$source_url")
    [ "$status" = 200 ] || fail "ListObjectsV2 origen HTTP $status"

    # Los valores de Key vienen codificados para URL. Validar la página antes de usar las claves.
    : > "$work_dir/page"
    next_token=$(awk -v keys="$work_dir/page" '
      BEGIN { RS = "<" }
      /^ListBucketResult[ >]/ { opened = 1 }
      /^\/ListBucketResult>/ { closed = 1 }
      /^EncodingType>url$/ { encoded = 1 }
      /^KeyCount>[0-9]+$/ { expected = substr($0, 10) }
      /^IsTruncated>(true|false)$/ { truncated = substr($0, 13) }
      /^NextContinuationToken>/ { next_token = substr($0, 23) }
      /^Key>/ {
        key = substr($0, 5)
        rest = key
        gsub(/%[0-9A-Fa-f][0-9A-Fa-f]/, "", rest)
        if (key == "" || rest ~ /[^A-Za-z0-9_~.\/-]/) { invalid = 1; exit }
        gsub(/%2[Ff]/, "/", key)
        path = key
        gsub(/%2[Ee]/, ".", path)
        if (path ~ /(^|\/)\.{1,2}(\/|$)/) { invalid = 1; exit }
        print key >> keys
        count++
      }
      END {
        if (invalid || !opened || !closed || !encoded || expected == "" || count + 0 != expected + 0) exit 1
        if (truncated == "false") exit
        if (truncated != "true" || next_token == "" || count == 0) exit 1
        gsub(/&amp;/, "\\&", next_token)
        print next_token
      }
    ' "$work_dir/list.xml") || fail 'Respuesta ListObjectsV2 inválida'
    cat "$work_dir/page"
    [ -n "$next_token" ] || break
    [ "$next_token" != "$token" ] || fail 'ListObjectsV2 repitió el token de paginación'
    token=$next_token
  done
}

list_source_keys > "$work_dir/source-keys"

if "$orphans_report"; then
  # Miniaturas del blog y vídeos en trámite pueden tener uso sin una fila en media_assets.
  PGCONNECT_TIMEOUT=15 PGOPTIONS='-c default_transaction_read_only=on -c statement_timeout=30000' \
    psql -XqwAt --set=ON_ERROR_STOP=1 --dbname="$DATABASE_URL" --command="
      SELECT encode(convert_to(object_key, 'UTF8'), 'hex') FROM public.media_assets WHERE object_key IS NOT NULL
      UNION SELECT encode(convert_to(image_key, 'UTF8'), 'hex') FROM public.blog_posts WHERE image_key IS NOT NULL
      UNION SELECT encode(convert_to(object_key, 'UTF8'), 'hex') FROM public.media_video_uploads WHERE expires_at > now()
    " > "$work_dir/referenced" 2>/dev/null || fail 'Falló la consulta de referencias en PostgreSQL'

  awk '
    BEGIN {
      for (i = 1; i < 128; i++) hex[sprintf("%c", i)] = sprintf("%02x", i)
    }
    FILENAME == ARGV[1] { referenced[$0] = 1; next }
    {
      key_hex = ""
      for (i = 1; i <= length($0); i++) {
        char = substr($0, i, 1)
        if (char == "%") {
          key_hex = key_hex tolower(substr($0, i + 1, 2))
          i += 2
        } else key_hex = key_hex hex[char]
      }
      if (!(key_hex in referenced)) {
        print "media_orphan key=" $0
        count++
      }
    }
    END { printf "media_orphans count=%d\n", count }
  ' "$work_dir/referenced" "$work_dir/source-keys"
  exit 0
fi

status=$(request backup --head --output /dev/null --write-out '%{http_code}' "$backup_url")
[ "$status" = 200 ] || fail "HeadBucket destino HTTP $status"

copied=0
skipped=0
would_copy=0
carriage_return=$(printf '\r')
while IFS= read -r key; do
  destination="$backup_url/media/$RAILWAY_ENVIRONMENT_NAME/$key"
  head=$(request backup --head --output /dev/null --write-out '%{http_code} %header{x-amz-meta-sha256}' "$destination")
  case ${head%% *} in
    200)
      checksum=${head#* }
      case $checksum in *[!0-9a-f]*) fail 'SHA-256 inválido en el objeto de backup' ;; esac
      [ "${#checksum}" -eq 64 ] || fail 'Falta SHA-256 en el objeto de backup'
      skipped=$((skipped + 1))
      continue
      ;;
    404) ;;
    *) fail "HeadObject destino HTTP ${head%% *}" ;;
  esac

  if "$dry_run"; then
    would_copy=$((would_copy + 1))
    continue
  fi

  request source --output "$work_dir/object" \
    --write-out '%{http_code}\n%header{content-type}\n%header{cache-control}\n' \
    "$source_url/$key" > "$work_dir/object-info"
  {
    IFS= read -r status
    IFS= read -r content_type
    IFS= read -r cache_control
  } < "$work_dir/object-info"
  status=${status%"$carriage_return"}
  content_type=${content_type%"$carriage_return"}
  cache_control=${cache_control%"$carriage_return"}
  [ "$status" = 200 ] || fail "GetObject origen HTTP $status"
  checksum=$(sha256sum < "$work_dir/object")
  checksum=${checksum%% *}
  set --
  if [ -n "$content_type" ]; then set -- --header "Content-Type: $content_type" "$@"; fi
  if [ -n "$cache_control" ]; then set -- --header "Cache-Control: $cache_control" "$@"; fi
  status=$(request backup --output /dev/null --write-out '%{http_code}' \
    --header 'If-None-Match: *' --header "x-amz-content-sha256: $checksum" \
    --header "x-amz-meta-sha256: $checksum" "$@" --upload-file "$work_dir/object" "$destination")
  [ "$status" = 200 ] || fail "PutObject destino HTTP $status"
  copied=$((copied + 1))
done < "$work_dir/source-keys"

if "$dry_run"; then printf 'media_backup_dry_run would_copy=%s\n' "$would_copy"; fi
printf 'media_backup_ok copied=%s skipped=%s\n' "$copied" "$skipped"
