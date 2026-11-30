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

- Ejecución manual del 30 de noviembre de 2026 a las 19:16:28 UTC. `backup_ok` confirmó la subida de `develop/20261130T191627Z-XXjOibgO.dump` en 1 s, con 0 filas en `users` y 0 en `sessions`. [Log de Railway](https://railway.com/project/080ae9b6-c4e6-4589-85af-56ec26c11b89/service/338afa53-8842-4023-97c9-103d1451e90a?id=1c6e4e35-7660-44c8-96aa-f6fea060de1b&environmentId=d4e411ed-627f-4943-9b9c-06d0ab01681f).
- Pendientes la primera ejecución programada y la restauración de su objeto en una BD aislada.
