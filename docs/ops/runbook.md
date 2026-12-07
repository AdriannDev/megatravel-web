# Runbook

Lo mantiene DevOps. Solo pasos verificados.

## Entornos
| Entorno | URL | Cómo se despliega | Quién lo aprueba |
|---|---|---|---|
| Preview de `develop` | https://megatravel-web-develop-develop.up.railway.app | Push a `develop` | Integración de la ola |
| Producción | | Lanzamiento manual tras aprobación del Board | Board |

## Desplegar
1. Integra la ola aprobada y pasa la CI completa antes del push a `develop`.
2. En Railway, abre `mega-landing` → `develop` → `megatravel-web-develop` → Deployments. Comprueba que el SHA coincide y que el despliegue completó el pre-deploy y el healthcheck.
3. Ejecuta `curl -i https://megatravel-web-develop-develop.up.railway.app/api/health`. Debe devolver 200. Comprueba que `curl -i https://megatravel-web-develop-develop.up.railway.app/` devuelve 200 sin `Set-Cookie`.

## Rollback
1. Si falla el pre-deploy, revisa su log y confirma que el despliegue activo anterior sigue sirviendo en `/api/health`.
2. Si el fallo aparece tras activar un release, elige **Rollback** en el menú del último despliegue sano de Railway y comprueba de nuevo el healthcheck. Antes de volver a una versión anterior, verifica su compatibilidad con el esquema aplicado.

## Migraciones
- En Railway, el servicio web ejecuta `npm run db:migrate` desde **Settings → Deploy → Pre-Deploy Command**. Railway cancela el despliegue si falla el comando.
- Cada migración es reversible o lleva su estrategia en dos pasos en la spec. El rollback de la app conserva las migraciones aplicadas.

## Variables de entorno
Ver `.env.example`: nombre, formato y si es obligatoria.

En Railway, configura `DATABASE_URL` como referencia al Postgres del mismo entorno, por ejemplo `${{Postgres.DATABASE_URL}}`. El servidor comprueba que la variable existe y que Node ofrece `crypto.argon2` al arrancar.

## Backup diario de PostgreSQL (R14)

En Railway `mega-landing` → `develop`, usa un servicio privado `postgres-backup` con el repo de Megatravel, el directorio raíz `/ops/backup` y su `Dockerfile`. Durante la revisión, fija el SHA de la rama del issue. Tras integrar, usa `develop`. Configura **Cron Schedule** en `0 8 * * *` (03:00 en Lima), una sola réplica y **Restart Policy** en `Never`. El servicio termina al acabar cada copia.

Variables de `postgres-backup`:

| Variable | Configuración en `develop` |
|---|---|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` |
| `RAILWAY_ENVIRONMENT_NAME` | Variable automática de Railway. Define el prefijo `develop/` |
| `BACKUP_R2_ENDPOINT` | Endpoint HTTPS de R2 |
| `BACKUP_R2_BUCKET` | Bucket privado exclusivo de backups |
| `BACKUP_R2_ACCESS_KEY_ID` | ID de la credencial fija P3 |
| `BACKUP_R2_SECRET_ACCESS_KEY` | Clave de la credencial fija P3 |
| `BACKUP_R2_SESSION_TOKEN` | Opcional. Solo para credenciales temporales |

El Board crea la [credencial fija P3](https://developers.cloudflare.com/r2/api/tokens/) con permiso **Object Read & Write** limitado al bucket de backups. Carga las cuatro variables obligatorias `BACKUP_R2_*` solo en `postgres-backup`, retira las antiguas `R2_*` de backups de `postgres-backup` y de `megatravel-web-develop` y revoca la credencial anterior. Despliega un SHA compatible con la credencial fija.

En Cloudflare R2 → bucket de backups → **Settings**, el Board protege `develop/` contra borrado y sobrescritura durante 7 días con **Bucket Lock Rules** y configura su expiración a los 30 días con **Object Lifecycle Rules**. [Bloqueo de objetos](https://developers.cloudflare.com/r2/buckets/bucket-locks/) · [Ciclo de vida de objetos](https://developers.cloudflare.com/r2/buckets/object-lifecycles/).

En **Cron**, verifica la siguiente ejecución. En **Deployments**, conserva el ID y la hora de una ejecución programada con la línea `backup_ok`. La línea identifica el objeto por su clave `develop/…`, su SHA-256 y los conteos de `users` y `sessions` en el mismo snapshot que el `pg_dump`. Los tres datos quedan también como metadatos del objeto. Si el cron falla, revisa la conexión privada a Postgres, los permisos de la credencial y la respuesta de R2. Para revertir un cambio, restaura un despliegue compatible con la credencial configurada o desactiva el horario mientras corriges la configuración.

### Restaurar y verificar en una BD aparte

1. Elige una ejecución programada exitosa. Descarga su objeto desde R2 con acceso de lectura autorizado, por ejemplo con una URL firmada de corta duración para ese objeto, entregada por un canal seguro. Conserva el archivo en un directorio privado y usa el SHA-256 y los conteos de esa ejecución como valores esperados.
2. Prepara una base vacía en una instancia PostgreSQL 18 aislada, sin conexión con los servicios de la app. Define `RESTORE_DATABASE_URL` para esa base mediante el canal seguro del entorno. Define `ARCHIVE` con la ruta del archivo descargado y `EXPECTED_SHA256` con el hash registrado.
3. Ejecuta con el cliente PostgreSQL 18:

   ```sh
   set -eu
   printf '%s  %s\n' "$EXPECTED_SHA256" "$ARCHIVE" | sha256sum --check -
   date -u +'%Y-%m-%dT%H:%M:%SZ'
   time pg_restore --no-password --single-transaction --exit-on-error \
     --no-owner --no-privileges --dbname="$RESTORE_DATABASE_URL" "$ARCHIVE"
   psql -XqwAt --set=ON_ERROR_STOP=1 --dbname="$RESTORE_DATABASE_URL" \
     --command="SELECT 'users', count(*) FROM public.users UNION ALL SELECT 'sessions', count(*) FROM public.sessions;"
   ```

4. Compara ambos conteos con los del snapshot original. Registra la fecha UTC, el ID del cron, la clave del objeto, la duración de `pg_restore` y los conteos de origen y destino. Conserva solo esa evidencia en el runbook.

### Evidencia de `develop`

- La ejecución manual del 30 de noviembre de 2026 a las 19:16:28 UTC subió `develop/20261130T191627Z-XXjOibgO.dump` en 1 s. A las 20:05:10 UTC se verificó su SHA-256 y se restauró en 30 ms. Los conteos coincidieron con el origen (`users` 0→0, `sessions` 0→0). [Backup manual](https://railway.com/project/080ae9b6-c4e6-4589-85af-56ec26c11b89/service/338afa53-8842-4023-97c9-103d1451e90a?id=1c6e4e35-7660-44c8-96aa-f6fea060de1b&environmentId=d4e411ed-627f-4943-9b9c-06d0ab01681f) · [Restauración](https://railway.com/project/080ae9b6-c4e6-4589-85af-56ec26c11b89/service/338afa53-8842-4023-97c9-103d1451e90a?id=cb0e48a9-77b5-473a-83a0-b475df409830&environmentId=d4e411ed-627f-4943-9b9c-06d0ab01681f)
- El cron horario de prueba `c0bdecd5-4438-439e-8249-28622f689838` registró `backup_ok` el 30 de noviembre de 2026 a las 20:04:45 UTC. Subió `develop/20261130T200443Z-XXLfMGgG.dump` en 1 s, con SHA-256 `777f4b1f99d4c55c596bbdb16235856e1eec82469000c4ce161fc8be4812f3df`. [Backup programado](https://railway.com/project/080ae9b6-c4e6-4589-85af-56ec26c11b89/service/338afa53-8842-4023-97c9-103d1451e90a?id=a1b8d211-8439-4285-9372-f7ea92cb3eed&environmentId=d4e411ed-627f-4943-9b9c-06d0ab01681f)
- A las 20:06:05 UTC se descargó ese mismo objeto de R2, se verificó su SHA-256 y se restauró en un PostgreSQL 18 temporal, accesible solo por un socket privado del contenedor. `pg_restore` tardó 20 ms. Los conteos del snapshot y de la restauración coincidieron (`users` 0→0, `sessions` 0→0). [Restauración del objeto programado](https://railway.com/project/080ae9b6-c4e6-4589-85af-56ec26c11b89/service/338afa53-8842-4023-97c9-103d1451e90a?id=4b625a9c-0916-43c3-b354-4d719391b043&environmentId=d4e411ed-627f-4943-9b9c-06d0ab01681f)

## Cron de Mega Blog (R6, P3)

Tras la autorización del Board, crea el servicio privado `sync-mega-blog` en `mega-landing` → `develop`, separado de `retire-departures`. Usa el mismo repositorio, rama y SHA que la web, con Railpack y `npm run sync:blog` como **Start Command**. Aplica las migraciones desde el servicio web antes del primer cron. Configura una réplica, **Restart Policy** `Never` y **Cron Schedule** `15 5 * * *` UTC (00:15 Lima). [Cron de Railway](https://docs.railway.com/cron-jobs)

- Configura `DATABASE_URL` como `${{Postgres.DATABASE_URL}}`, las cuatro variables `R2_ENDPOINT`, `R2_BUCKET`, `R2_ACCESS_KEY_ID` y `R2_SECRET_ACCESS_KEY` con acceso de escritura al bucket de medios para guardar miniaturas, y `MEGA_BLOG_URL` con la URL HTTPS del blog en `www.megatravel.pe`. Railway define `RAILWAY_ENVIRONMENT_NAME` para las claves de miniaturas.
- La guarda usa el último éxito en `blog_sync_runs`. Si tiene menos de 120 horas, `sync:blog status=skipped items=0` termina con código 0. Un éxito registra `sync:blog status=ok items=N` y reemplaza los artículos. Un fallo de descarga o extracción, incluido obtener cero artículos válidos, conserva los artículos, registra el fallo y sale con código 1. Habilita las notificaciones de `Deployment.crashed` y revisa **Cron Runs** y **Deployments** ante un fallo. [Acciones de despliegue](https://docs.railway.com/deployments/deployment-actions)
- Lanza una ejecución manual con `railway cron run --project 080ae9b6-c4e6-4589-85af-56ec26c11b89 --environment develop --service sync-mega-blog --yes`. El disparo manual usa el Start Command configurado y aplica la guarda. Para saltarla, cambia temporalmente el Start Command a `npm run sync:blog -- --force`, despliega el mismo SHA y dispara una vez fuera del horario del cron y sin ejecuciones activas. Restablece `npm run sync:blog` y verifica el siguiente horario. [CLI de cron](https://docs.railway.com/cli/cron)

**Evidencia del cron y de la guarda** · pendiente de ejecución en develop. Registra el SHA, fecha UTC, ID y log de un éxito y de una segunda ejecución sin `--force` dentro de las 120 horas.

## Backup de medios (R11, P4)

Tras la autorización del Board, crea `media-backup` como servicio privado de `mega-landing` → `develop`, con raíz `/ops/media-backup` y su `Dockerfile`. Usa una réplica, **Restart Policy** `Never` y programa la copia diaria a las `0 9 * * *` UTC (04:00 Lima). El comando por defecto del contenedor hace la copia y termina. [Dockerfiles en Railway](https://docs.railway.com/builds/dockerfiles)

| Variables del contenedor | Configuración |
|---|---|
| `R2_ENDPOINT`, `R2_BUCKET` | Endpoint S3 HTTPS y bucket de medios del entorno |
| `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Credencial **Object Read Only** limitada al bucket de medios |
| `BACKUP_R2_ENDPOINT`, `BACKUP_R2_BUCKET` | Endpoint S3 HTTPS y bucket privado de backups |
| `BACKUP_R2_ACCESS_KEY_ID`, `BACKUP_R2_SECRET_ACCESS_KEY` | Credencial distinta con **Object Read & Write** limitada al bucket de backups |
| `R2_SESSION_TOKEN`, `BACKUP_R2_SESSION_TOKEN` | Solo para credenciales temporales |
| `RAILWAY_ENVIRONMENT_NAME` | Automática en Railway. Define `media/develop/` en `develop` |
| `DATABASE_URL` | Solo para el informe manual. Usa una conexión de lectura al PostgreSQL del mismo entorno |

En `BACKUP_R2_BUCKET` → **Settings**, aplica **Bucket Lock Rules** de 7 días y expiración a los 30 días con **Object Lifecycle Rules**, ambas sobre `media/develop/`. Configura el prefijo de cada otro entorno por separado. Comprueba que el bucket es privado y que el origen y destino son distintos. [Permisos R2](https://developers.cloudflare.com/r2/api/tokens/) · [Bucket Lock](https://developers.cloudflare.com/r2/buckets/bucket-locks/) · [Lifecycle](https://developers.cloudflare.com/r2/buckets/object-lifecycles/)

La copia conserva la clave completa del origen tras `media/{env}/`. Por ejemplo, `develop/banners/a.webp` queda en `media/develop/develop/banners/a.webp`. Guarda el SHA-256 de los bytes en `x-amz-meta-sha256`, junto con `Content-Type` y `Cache-Control` cuando el origen los informa. Un objeto existente con metadato SHA-256 válido se omite. Si Lifecycle expira una copia y el objeto sigue en origen, el primer cron que detecte su ausencia vuelve a copiarlo.

- Ejecuta `--dry-run` con las variables de copia para comprobar el listado y el acceso al destino sin escribir en los buckets. `media_backup_dry_run would_copy=N` cuenta los objetos faltantes y `media_backup_ok copied=0 skipped=M` cuenta los existentes en `skipped`.
- En la primera ejecución real, conserva el ID, hora UTC y `media_backup_ok copied=N skipped=M`. Comprueba que una segunda ejecución con el mismo inventario termina con `copied=0`. Ante una salida distinta de cero, revisa el estado del cron y los permisos antes de reintentar. Si necesitas revertir la activación, pausa el horario y conserva las reglas de retención y los objetos copiados.

### Restaurar y verificar en un bucket privado de prueba

1. Elige un objeto de una ejecución exitosa y anota su clave de backup. Usa una URL GET firmada de corta duración para descargarlo. La clave de restauración es la clave de backup sin el prefijo `media/{env}/`.
2. En un directorio privado, carga la URL como `RESTORE_DOWNLOAD_URL` mediante el canal seguro y verifica los bytes con el contenido de `x-amz-meta-sha256` de la respuesta.

   ```sh
   set -eu
   expected_sha256=$(curl --disable --fail --silent --show-error --proto '=https' \
     --variable '%RESTORE_DOWNLOAD_URL' --expand-url '{{RESTORE_DOWNLOAD_URL}}' \
     --output media-object --write-out '%header{x-amz-meta-sha256}')
   printf '%s  %s\n' "$expected_sha256" media-object | sha256sum --check -
   ```

3. Con una credencial de restauración autorizada, sube `media-object` al bucket privado de prueba bajo la clave original. Conserva el `Content-Type` y `Cache-Control` del backup y usa una clave libre. Descarga lo restaurado a `media-restored` desde ese bucket y ejecuta `printf '%s  %s\n' "$expected_sha256" media-restored | sha256sum --check -`. Registra fecha UTC, ID del cron, clave de backup, clave restaurada y los dos resultados del hash.

### Leer el informe de huérfanos

Ejecuta el contenedor con `--orphans-report` y las cuatro variables `R2_*` de origen y `DATABASE_URL`, desde un entorno con acceso a PostgreSQL. Admite `--orphans-report --dry-run` con el mismo resultado. Cada `media_orphan key=...` identifica una clave codificada para URL sin fila en `media_assets`, miniatura vigente en `blog_posts` ni ticket de vídeo sin expirar. `media_orphans count=N` es el total. El informe solo lee R2 y PostgreSQL.

Contrasta las claves con los logs privados que contienen `media_r2_delete_orphan` y revisa la edad del objeto. Una subida o sincronización en curso puede aparecer antes de registrar su fila. Repite el informe tras finalizar esas operaciones antes de clasificar un candidato.

**Evidencia de copia, informe y restauración** · pendiente de ejecución en develop.
