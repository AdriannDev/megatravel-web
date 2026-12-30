# Runbook

Solo pasos verificados.

## Entornos
| Entorno | URL | Cómo se despliega | Quién lo aprueba |
|---|---|---|---|
| Preview de `develop` | https://megatravel-web-develop-develop.up.railway.app | Push a `develop` | Integración de la ola |
| Producción | | Lanzamiento manual tras aprobación del Board | Board |

## Desplegar
1. Integra la ola aprobada y pasa la CI completa antes del push a `develop`.
2. En Railway, abre `mega-landing` → `develop` → `megatravel-web-develop` → Deployments. Comprueba que el SHA coincide y que el despliegue completó el pre-deploy y el healthcheck.
3. Ejecuta `curl -i https://megatravel-web-develop-develop.up.railway.app/api/health`. Debe devolver 200. Comprueba que `curl -i https://megatravel-web-develop-develop.up.railway.app/` devuelve 200 sin `Set-Cookie`.

### Evidencia de la publicación 005 en `develop`

El 7 de diciembre de 2026 a las 03:03:46 UTC, `git push origin windows/continuidad:develop` avanzó de `28be6f8` a `96775bcbe84d9e66fa5d1363b762f984eaa5352d`. Antes del push, la preflight de R2 devolvió `204` y permitió el origen de la app, `PUT`, `content-type` e `if-none-match`. Queda pendiente comprobar la respuesta `412` en el cliente.

El despliegue web `2c0c6765-aaeb-4080-8ebf-0b8e71a6cc3d` terminó en `SUCCESS` con ese SHA. A las 03:05:01 UTC, `npm run db:migrate` registró `migrations applied successfully!` tras incorporar `0005_media` y `0006_media_video_uploads`. A las 03:05:36 UTC, `/api/health` y `/` devolvieron `200`, y `/` respondió sin `Set-Cookie`.

El 7 de diciembre de 2026 a las 06:43:49 UTC, el push de los ajustes de la spec 005 avanzó `develop` por fast-forward de `96775bc` a `a3e360b521c83abe771a823e8c589ebf331caf3b`. Railway creó el despliegue `09b4a6e0-2d62-4e49-bb1c-4b319adb827d` a las 06:43:50 UTC y se observó `SUCCESS` a las 06:44:48 UTC. El pre-deploy terminó a las 06:44:40 UTC sin migraciones nuevas, con `0006_media_video_uploads` ya aplicada. A las 06:45:01 UTC, `/api/health` devolvió `200`. A las 06:45:02 UTC, `/` devolvió `200` sin `Set-Cookie`.

#### Montaje público y retirada de la vista previa

El 7 de diciembre de 2026 a las 15:34:19 UTC, `git push origin windows/continuidad:develop` avanzó `develop` por fast-forward de `a3e360b` a `e20ec4159871a9b497f963f9b004800d1149ea02`. Railway creó el despliegue `744c058f-e572-4ae2-ba87-880ff6f38abe` a las 15:34:21 UTC. A las 15:35:22 UTC se confirmó `SUCCESS` con el SHA publicado.

El pre-deploy `npm run db:migrate` registró `migrations applied successfully!` a las 15:35:15 UTC. El diff de `drizzle/` frente al despliegue anterior quedó vacío. `0006_media_video_uploads` era la última migración aplicada. A las 15:35:37 UTC, `GET /api/health` devolvió `200`. A las 15:35:38 UTC, `GET /` devolvió `200` sin `Set-Cookie`.

El manifiesto del build `.next/server/app-paths-manifest.json` confirma que se retiró `/admin/programas/[id]/vista-previa`. A las 15:35:38 UTC, un `GET` a esa ruta con un UUID de prueba y sin sesión devolvió `307` hacia `/admin/login`. El CMS rechazó el inicio de sesión, por lo que quedó pendiente medir el `404` autenticado. El coordinador autorizó usar el manifiesto y el `307` como evidencia para esta publicación.

## Rollback
1. Si falla el pre-deploy, revisa su log y confirma que el despliegue activo anterior sigue sirviendo en `/api/health`.
2. Si el fallo aparece tras activar un release, elige **Rollback** en el menú del último despliegue sano de Railway y comprueba de nuevo el healthcheck. Antes de volver a una versión anterior, verifica su compatibilidad con el esquema aplicado.

## Diagnóstico de fallos y cabeceras
- **Registro:** cada fallo del servidor que la página absorbe deja una línea `<operación> <tipo> <código>`, por ejemplo `SessionShell Error ECONNREFUSED`. Los códigos de cinco caracteres suelen ser SQLSTATE de PostgreSQL; `ECONNREFUSED`, `ETIMEDOUT` o `ENOTFOUND` indican que la app no llega a la BD. La línea omite consultas, parámetros y datos personales.
- **BD caída:** el Panel muestra «No pudimos cargar esta sección» sin menú, y «Reintentar» lo recupera cuando vuelve la BD. La portada y las fichas que estén en caché siguen respondiendo. Revisa el servicio PostgreSQL del entorno y `/api/health`.
- **Login limitado:** tras 30 fallos en 15 min desde una misma IP, ese origen queda en espera hasta 15 min. Reiniciar la app también vacía el contador.
- **Marcos:** `X-Frame-Options` y `frame-ancestors 'self'` impiden mostrar la web o el Panel dentro de un iframe de otro dominio. Para permitir un dominio, cambia ambas cabeceras en `next.config.ts`.

## Migraciones
- En Railway, el servicio web ejecuta las migraciones desde **Settings → Deploy → Pre-Deploy Command**. En `production` el comando es `npm run db:migrate`. Railway cancela el despliegue si falla el comando.
- Cada migración es reversible o lleva su estrategia en dos pasos en la spec. El rollback de la app conserva las migraciones aplicadas.

### Spec 021 · Expansión y contracción del catálogo

1. **Preparar el corte.** En la ventana autorizada de la instancia única, pausa y drena las escrituras del CMS, las importaciones y los trabajos que alteren el catálogo antes del pre-deploy. Mantén la pausa mientras la versión anterior sigue sirviendo lecturas y hasta validar la versión nueva. Actualiza el inventario de solo lectura, comprueba las referencias y las zonas derivadas, y entrega a Producto los textos de vuelo dudosos de programas publicados para su decisión antes del corte.
2. **Verificar el respaldo.** Ejecuta el servicio `postgres-backup` del entorno con las escrituras en pausa. Registra la ejecución, la clave del objeto, el SHA-256 y los conteos del snapshot. Aplica el procedimiento de [restauración aislada](#restaurar-y-verificar-en-una-bd-aparte) y compara también programas por estado, referencias legadas, zonas, salidas, suma de cupos y programas con `embed_url`. Conserva en privado la exportación por ID con los valores originales de destino, categoría, vuelo y zona efectiva.
3. **Expandir y activar.** El pre-deploy aplica [`0015`](../../drizzle/0015_program_adjustments_expand.sql). Verifica `destination`, `flight_label_typed`, la restricción de dos etiquetas y la materialización de zonas inequívocas. Si necesitas comprobar la repetición, ejecuta solo la última sentencia de la migración, desde el comentario que precede a `WITH latest_batch_event`, en una transacción mientras sigue la pausa y antes de aplicar las decisiones de Producto. Debe conservar las relaciones, versiones y filas de auditoría. Si se interrumpió la pausa, reconcilia los cambios con el inventario y con las zonas registradas en la auditoría antes de seguir. Aplica las decisiones de Producto con el mecanismo de escritura auditada y comprueba el evento de lote `0015_program_adjustments_expand` y el incremento de versión por programa afectado.
4. **Validar y reabrir.** Comprueba el healthcheck, invalida la caché del catálogo y verifica fichas, JSON, CMS, búsquedas y Operaciones. Descarga la plantilla actual de programas, reemplaza los CSV que incluyan `categoria` y vuelve a previsualizar las importaciones pendientes antes de confirmar. Compara los conteos y las muestras de programas y salidas con el respaldo, incluidas las cuotas y los videos de borradores. Reabre las escrituras cuando estén verificadas las lecturas y escrituras del modelo nuevo.
5. **Contraer en otro despliegue.** Tras verificar la expansión y la activación del modelo nuevo en `develop`, obtén aprobación para el segundo corte. Pausa y drena escrituras, repite el respaldo y la restauración verificada, y confirma que el código activo usa ya el modelo nuevo. La migración posterior elimina las referencias, los maestros de destino y categoría de programa y el texto libre de vuelo. Tras el despliegue verifica las mismas superficies, los conteos y las restricciones activas antes de reabrir.

**Rollback de la expansión.** Si falla el pre-deploy, confirma el healthcheck de la versión anterior. Si hay que volver al código anterior, conserva la expansión mientras el esquema siga siendo compatible. Si también hay que retirarla, pausa y drena escrituras, comprueba que los datos escritos con el modelo nuevo se hayan reconciliado con el legado y ejecuta [`0015…down.sql`](../../drizzle/rollback/0015_program_adjustments_expand.down.sql) en una sola transacción. Retira las zonas que registró el lote, deja las versiones en su valor más alto y registra la reversión en el historial. Revisa el journal, las referencias originales, los conteos y la caché antes de reabrir.

**Rollback de la contracción.** Mantén la pausa y restaura el respaldo verificado en una base aislada, o reconstruye tablas, columnas y FK legadas con la exportación comprobada. Reconcilia las escrituras posteriores por ID y verifica referencias, versiones, auditoría, caché y conteos antes de volver a un código que dependa de esas estructuras.

## Administrador de la preview (develop)

Configura estas variables en el servicio web de `develop` en Railway. Producción debe dejar ambas sin definir.

- `ADMIN_BOOTSTRAP_EMAIL` identifica la cuenta Administrador de la preview.
- `ADMIN_BOOTSTRAP_PASSWORD_HASH` contiene el hash Argon2id en formato PHC generado por `hashPassword`. Guarda el valor completo, incluidos los caracteres `$`.

El **Pre-Deploy Command** de `develop` ejecuta `npm run db:migrate && npm run admin:bootstrap`. Con ambas variables, crea la cuenta si el correo aún no existe. En los siguientes despliegues conserva la contraseña, el rol, el estado y las sesiones de la cuenta.

Para recuperar la cuenta de forma explícita, genera el hash desde la raíz del repo con Bash y Node 24.7 o posterior.

```bash
(
  IFS= read -rs -p 'Nueva contraseña: ' preview_password &&
    printf '\n' >&2 &&
    printf '%s' "$preview_password" | node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --input-type=module -e '
      import { readFileSync } from "node:fs";
      import { hashPassword } from "./src/lib/auth/password.ts";
      console.log(await hashPassword(readFileSync(0, "utf8")));
    '
)
```

Actualiza `ADMIN_BOOTSTRAP_PASSWORD_HASH` en Railway y despliega el servicio web de `develop` para aplicar la variable. Ejecuta dentro de ese servicio, con sus variables de entorno, `npm run admin:bootstrap -- --recover`. La recuperación instala el nuevo hash, restaura el rol Administrador y el acceso, limpia el bloqueo, revoca las sesiones y registra el cambio en una transacción. Si el correo configurado no existe, el comando termina con `ACCOUNT_NOT_FOUND`.

## Variables de entorno
Ver `.env.example`: nombre, formato y si es obligatoria.

En Railway, configura `DATABASE_URL` como referencia al Postgres del mismo entorno, por ejemplo `${{Postgres.DATABASE_URL}}`. El servidor comprueba que la variable existe y que Node ofrece `crypto.argon2` al arrancar.

Las variables `*_ENDPOINT` de R2 apuntan a la raíz HTTPS del servicio S3 de la cuenta, con formato `https://<cuenta>.r2.cloudflarestorage.com`. Omite la ruta, el nombre del bucket y la barra final. Configura el bucket en su variable `*_BUCKET`.

| Variables del servicio web | Configuración |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Origen público HTTPS, sin ruta, parámetros ni barra final. Se usa para compartir enlaces, generar las URLs canónicas, el sitemap y `robots.txt`. |
| `PROGRAMS_API_TOKEN` | Credencial de servidor para activar `/api/v1/programas`. Genera 32 bytes aleatorios en el gestor de secretos y codifícalos en base64url sin relleno (43 caracteres). |
| `PROGRAMS_API_TOKEN_PREVIOUS` | Slot opcional para rotación. Usa el mismo formato y déjalo vacío fuera de la ventana de rotación. |
| `SEO_INDEXABLE` | Indexación desactivada por defecto (`0`). Configura `SEO_INDEXABLE=1` solo en el servicio del dominio público de producción. La vista previa de Railway conserva `noindex`. |
| `ANALYTICS_PROVIDER` | `off` por defecto y hasta que se apruebe el texto de `/privacidad`. Después se puede activar `ga4` en el dominio de producción con indexación habilitada. |
| `ANALYTICS_SITE_ID` | ID de medición requerido con `ga4`. Usa `G-` seguido de 10 letras mayúsculas o dígitos. Déjalo vacío mientras el proveedor esté apagado. |
| `R2_ENDPOINT` | Endpoint S3 HTTPS de la cuenta de los buckets de medios y adjuntos |
| `R2_PRIVATE_BUCKET` | Bucket privado de adjuntos de Operaciones, sin dominio público |
| `R2_PRIVATE_ACCESS_KEY_ID`, `R2_PRIVATE_SECRET_ACCESS_KEY` | Credencial **Object Read & Write** limitada al bucket de adjuntos |

La cobertura del bucket de adjuntos por `media-backup` queda pendiente.

## API de programas para terceros (020)

### Activación y rotación

1. Configura `NEXT_PUBLIC_SITE_URL` con el origen HTTPS del entorno antes de compilar y desplegar la web. Inyecta `PROGRAMS_API_TOKEN` como secreto del servicio de la web y mantén una instancia. Configura el consumidor con la misma credencial en su servidor. Valida primero en un entorno autorizado. Para producción, espera la aprobación de release del Board.
2. Tras desplegar, comprueba ambas rutas y el drenaje de logs. Las rutas v1 devuelven `503` si la credencial activa o el origen faltan, o si un valor configurado es inválido. Revisa la tasa de `5xx` y `429` con los registros de ruta parametrizada, estado, duración y resultado.
3. Para rotación normal, mueve el secreto vigente a `PROGRAMS_API_TOKEN_PREVIOUS`, configura uno nuevo como activo y despliega. Comprueba que ambos obtienen `200` desde servidor. Cambia el consumidor, comprueba su siguiente sincronización y elimina el slot anterior dentro de 24 h. Confirma `401` con el anterior y `200` con el nuevo tras desplegar.
4. Si sospechas una filtración, reemplaza la credencial activa y elimina la anterior en el mismo despliegue. Actualiza el consumidor y comprueba `401` para la credencial revocada y `200` para la nueva.

### Verificación desde servidor

Sustituye el origen y el MTPE de ejemplo por valores del entorno autorizado. Carga el valor de `<token-del-entorno>` en `API_TOKEN` desde el gestor de secretos en un shell sin trazas. Pasa la cabecera por la entrada estándar de `curl`.

```bash
API_ORIGIN=https://catalog.example
API_CODE=12345
programs_get() {
  printf 'header = "Authorization: Bearer %s"\n' "$API_TOKEN" | curl --silent --show-error --config - "$@"
}
programs_get --dump-header - --output /dev/null "$API_ORIGIN/api/v1/programas?limite=1"
programs_get --dump-header - --output /dev/null "$API_ORIGIN/api/v1/programas/$API_CODE?secciones=general"
```

- Espera `200` en ambas consultas con `Cache-Control: private, no-cache`, `Vary: Authorization, Origin` y `ETag`. Repite una consulta idéntica con `--header 'If-None-Match: <etag-capturado>'` usando el valor completo, incluido `W/` y las comillas. Espera `304` sin cuerpo y con los mismos encabezados.
- Consulta sin Bearer y espera `401` con `WWW-Authenticate: Bearer realm="programas"`. Con Bearer vigente y `--header 'Origin: https://consumer.example'`, espera `403` sin encabezados CORS. Consulta un MTPE positivo sin asignar y espera `404`.
- Verifica que el registro de las consultas incluye el estado esperado y omite credenciales, cabeceras, URLs entrantes, parámetros, cuerpos e IDs. Limita las pruebas de carga a entornos autorizados.

### Conciliación del consumidor

1. Al iniciar y cada día, recorre todas las páginas sin `modificadosDesde`. Repite con el mismo límite y filtro si recibes `409`, comenzando sin cursor. Conserva la vista completa anterior hasta terminar y retira después los MTPE ausentes. Revalida todas las fichas con sus ETags, incluidas las de resumen idéntico, y retira las que devuelvan `404`.
2. Entre conciliaciones, toma el `Date` de la primera página. Guarda esa marca solo al completar las páginas y resolver las fichas. En el siguiente recorrido envía `modificadosDesde` con la marca previa menos al menos dos minutos y deduplica por MTPE. Si falta una marca válida, concilia el catálogo completo. Para `429`, respeta `Retry-After`.
3. Mantén la conciliación diaria y la revalidación de fichas para detectar bajas, vencimientos y cambios en medios, plantillas o documentos fuera del filtro incremental. [Contrato de sincronización](../specs/020-api-programas/api.md#sincronización)

## Base de datos de pruebas (develop)

- Servicio `Postgres-iSEH` en `mega-landing` → `develop`: Postgres 18 **solo para tests**, separado de `Postgres` (la base de la app). Tiene proxy TCP público para correr los tests desde un equipo local o un worker.
- Los tests crean y borran su propio esquema (`megatravel_test_schema_*`), así que varios procesos pueden usarla a la vez.
- Ejecuta cualquier comando con `TEST_DATABASE_URL` apuntando a esa base mediante `scripts/with-test-db.sh` (requiere la CLI de Railway autenticada). El script arma la URL dentro del proceso hijo y no la imprime:
  `bash scripts/with-test-db.sh npx vitest run src/app --hookTimeout=60000 --testTimeout=60000`
- Por la latencia con Railway, usa `--hookTimeout=60000 --testTimeout=60000` en local (con el límite por defecto de 5 s, unos 8 tests de BD se agotan). La CI no lo necesita: usa su propio Postgres temporal.
- El volumen es pequeño: el 12 de diciembre de 2026 la suite completa lo llenó con WAL (`No space left on device`, SQLSTATE `53100`) mientras los datos ocupaban unos 80 MB. Desde entonces la base tiene `ALTER SYSTEM SET max_wal_size = '160MB'` y `min_wal_size = '64MB'`. Si vuelve a pasar, comprueba `pg_ls_waldir()` y ejecuta `CHECKPOINT` antes de ampliar el volumen.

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

### Evidencia del cron y de la guarda en `develop`

Railpack desplegó `96775bcbe84d9e66fa5d1363b762f984eaa5352d` en el servicio privado, con una réplica, horario `15 5 * * *` UTC y reinicio `Never`. Ambas ejecuciones del 7 de diciembre de 2026 terminaron en `EXITED`.

| Hora UTC de inicio | Despliegue | ID de cron | Resultado |
|---|---|---|---|
| 03:09:16 | `907cd48c-a9d5-4f1b-bdaa-460f0b44211b` | `d214e823-f5cd-4476-b1de-2fd12d3ee7c6` | `sync:blog status=ok items=6` con el comando forzado. |
| 03:14:50 | `3ab72392-3912-4bf4-888e-d0bb2d200a53` | `e5c9dd35-0c64-455c-829d-50b5fd3f4c4c` | `sync:blog status=skipped items=0`, tras restablecer `npm run sync:blog`. |

La usuaria confirmó que recibió por correo la alerta `Deployment.crashed`.

## Backup de medios (R11, P4)

El Board mantuvo `media-backup` como herramienta bajo demanda el 7 de diciembre de 2026 (enmienda R11). Las fotos y los vídeos cuentan con el respaldo de la biblioteca de Marketing.

En `mega-landing` → `develop`, usa el servicio privado `media-backup`, con raíz `/ops/media-backup` y su `Dockerfile`. Mantén una réplica, **Restart Policy** `Never` y **Cron Schedule** vacío. [Dockerfiles en Railway](https://docs.railway.com/builds/dockerfiles)

| Variables del contenedor | Configuración |
|---|---|
| `R2_ENDPOINT`, `R2_BUCKET` | Endpoint S3 HTTPS sin ruta ni bucket, y nombre del bucket de medios del entorno |
| `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` | Credencial **Object Read Only** limitada al bucket de medios |
| `BACKUP_R2_ENDPOINT`, `BACKUP_R2_BUCKET` | Endpoint S3 HTTPS sin ruta ni bucket, y nombre del bucket privado de backups |
| `BACKUP_R2_ACCESS_KEY_ID`, `BACKUP_R2_SECRET_ACCESS_KEY` | Credencial distinta con **Object Read & Write** limitada al bucket de backups |
| `R2_SESSION_TOKEN`, `BACKUP_R2_SESSION_TOKEN` | Solo para credenciales temporales |
| `RAILWAY_ENVIRONMENT_NAME` | Automática en Railway. Define `media/develop/` en `develop` |
| `DATABASE_URL` | Solo para el informe manual. Usa una conexión de lectura al PostgreSQL del mismo entorno |

En una copia manual, el contenedor conserva la clave completa del origen tras `media/{env}/`. Por ejemplo, `develop/banners/a.webp` queda en `media/develop/develop/banners/a.webp`. Guarda el SHA-256 en `x-amz-meta-sha256`, junto con `Content-Type` y `Cache-Control` cuando el origen los informa. Omite los objetos con metadato SHA-256 válido.

### Ejecutar manualmente en Railway

1. En **Settings** → **Deploy** → **Custom Start Command**, elige `/usr/local/bin/megatravel-media-backup --dry-run` para simular la copia o `/usr/local/bin/megatravel-media-backup --orphans-report` para generar el informe. Configura el acceso R2 de origen y destino para `--dry-run`, o el acceso R2 de origen y PostgreSQL para `--orphans-report`. El comando sin argumentos realiza una copia. [Comando de arranque en Railway](https://docs.railway.com/deployments/start-command)
2. Aplica los cambios del servicio para iniciar un despliegue sin horario. Para repetir el mismo modo con la misma configuración, usa **Redeploy** sobre ese despliegue. Revisa el estado y los logs en **Deployments** y registra el ID y el resultado. [Acciones de despliegue](https://docs.railway.com/deployments/deployment-actions)
3. `--dry-run` comprueba el listado y el acceso al bucket privado de destino sin escribir en los buckets. En los logs, `media_backup_dry_run would_copy=N` cuenta los objetos faltantes y `media_backup_ok copied=0 skipped=M` registra los omitidos.
4. Tras un informe, vuelve a configurar el comando con `--dry-run`. Mantén pulsada la tecla **Alt** al hacer clic en **Deploy** para guardar el cambio sin iniciar otro despliegue. [Cambios pendientes en Railway](https://docs.railway.com/deployments/staged-changes)

### Leer el informe de huérfanos

Para `--orphans-report`, configura las cuatro variables `R2_*` de origen y `DATABASE_URL` con acceso de lectura a PostgreSQL. Cada `media_orphan key=...` identifica una clave codificada para URL sin fila en `media_assets`, miniatura vigente en `blog_posts` ni ticket de vídeo sin expirar. `media_orphans count=N` es el total. El informe solo lee R2 y PostgreSQL.

Contrasta las claves con los logs privados que contienen `media_r2_delete_orphan` y revisa la edad del objeto. Una subida o sincronización en curso puede aparecer antes de registrar su fila. Repite el informe tras finalizar esas operaciones antes de clasificar un candidato.

### Evidencia de copia, informe y restauración en `develop`

Railway construyó el Dockerfile en `/ops/media-backup` para `96775bcbe84d9e66fa5d1363b762f984eaa5352d`, con una réplica y reinicio `Never`. El ensayo del 7 de diciembre de 2026 a las 03:09:16 UTC usó el despliegue `45bbfd74-68e5-4bb4-92ab-18763c87329f` y el cron `cacd1f28-d523-409d-9ccc-42bd8e0d2eac`. Terminó en `CRASHED` con `media_backup_error Endpoint R2 inválido`. Se retiró el horario `0 9 * * *` y el despliegue pasó al historial. `railway cron list` confirmó que el servicio quedó sin cron.

Al guardar `DATABASE_URL`, Railway desplegó de nuevo el mismo SHA sin horario (`4601b99f-fcf7-48b2-bb8d-c6f18f0e5243`). El 7 de diciembre de 2026 a las 03:54:20 UTC, ese ensayo volvió a registrar `media_backup_error Endpoint R2 inválido`. El despliegue pasó al historial. Una comprobación local con `railway run` confirmó que las dos variables de endpoint que inyectó la CLI pasaban la validación de formato del script.

Tras una actualización de `R2_ENDPOINT`, Railway desplegó sin horario `3f0b40cc-eff1-4ba0-a055-5e769ec8d795` en el mismo SHA. A las 03:59:09 UTC, el ensayo registró `media_backup_dry_run would_copy=6` y `media_backup_ok copied=0 skipped=0`. El ensayo manual del despliegue `15b53abe-ffd8-45d0-ad2e-7411e00432be` confirmó el mismo resultado a las 04:03:03 UTC. El diagnóstico confirmó que el endpoint de origen del backup y el de la web tenían el mismo host. El de la web incluía una ruta.

La primera copia manual, disparada bajo la instrucción anterior a la comunicación de la decisión del Board, registró `media_backup_ok copied=6 skipped=0` a las 04:04:24 UTC. El cron `12f24c36-9731-4961-a21f-c806a07bf3e6` del despliegue `ad235182-41c2-4c69-a5a7-f05e5840dfd2` terminó en `EXITED`. Al recibir la decisión del Board se retiró el horario y ese despliegue pasó al historial. Se conservan los seis objetos de la copia manual.

El despliegue manual `e230de9d-cb9d-4742-a8be-72151f72d2e2` ejecutó una vez `--orphans-report` sin horario. A las 04:05:26 UTC registró `media_orphans count=6`. Las seis claves correspondían a miniaturas `.webp` de Mega Blog. La configuración del servicio quedó sin horario y en modo `--dry-run`. [Informe de huérfanos](https://railway.com/project/080ae9b6-c4e6-4589-85af-56ec26c11b89/service/b153ff45-e18f-40be-ba3c-f69c12524b8b?id=e230de9d-cb9d-4742-a8be-72151f72d2e2&environmentId=d4e411ed-627f-4943-9b9c-06d0ab01681f)

### Corrección de R2_ENDPOINT en `develop`

La corrección en `megatravel-web-develop` se aplicó el 7 de diciembre de 2026 a las 04:16:10 UTC. Los despliegues de esta comprobación usaron el SHA publicado `96775bcbe84d9e66fa5d1363b762f984eaa5352d`.

| Verificación | Hora UTC | Evidencia |
|---|---|---|
| Formato y coincidencia | 04:21:37 | `railway run` confirmó HTTPS, sufijo `.r2.cloudflarestorage.com` e igualdad en la web y `sync-mega-blog`. Ruta, barra final, espacios y mayúsculas dieron `false` en ambos servicios. |
| Web | 04:16:58, 04:19:56–57 | El despliegue `b25f3f77-fe80-421d-b13a-2e24e12f9da3` alcanzó `SUCCESS` tras el cambio. `/api/health` y `/` devolvieron `200`, y `/` respondió sin `Set-Cookie`. |
| Sincronización forzada | 04:21:51–55 | El cron `5a7f1392-be07-4743-b0cb-d9584d0a75a4` del despliegue `abc1b11d-62d1-4243-8d46-440b16b586f3` terminó en `EXITED` y registró `sync:blog status=ok items=6`. |
| Programación de Mega Blog | 04:22:39 | El despliegue `04ffe138-0a0d-4f37-9f49-d045c6df1769` alcanzó `SUCCESS` con `npm run sync:blog` y `15 5 * * *`. |
| Inventario R2 | 04:22:20 | `ListObjectsV2` con la credencial de solo lectura de `media-backup` devolvió seis miniaturas actualizadas durante la sincronización en `develop/mega-blog/` y seis antiguas en `<bucket>/develop/mega-blog/`. |
| Informe de huérfanos | 04:22:58, 04:23:38 | El despliegue manual `5279a049-bef8-41a8-a144-ee1b012995b1` ejecutó `--orphans-report` una vez, sin cron, y registró `media_orphans count=6`. Se verificó la vuelta a `--dry-run` sin horario. [Informe de huérfanos](https://railway.com/project/080ae9b6-c4e6-4589-85af-56ec26c11b89/service/b153ff45-e18f-40be-ba3c-f69c12524b8b?id=5279a049-bef8-41a8-a144-ee1b012995b1&environmentId=d4e411ed-627f-4943-9b9c-06d0ab01681f) |

El informe identificó como huérfanas las seis claves antiguas del inventario. En las claves siguientes, `<bucket>` oculta el nombre del bucket configurado.

- `<bucket>/develop/mega-blog/7d5e9740df74046ec3da0320beced208.webp`
- `<bucket>/develop/mega-blog/93724c4a7aa4221c5b4ddf74d77f1a4d.webp`
- `<bucket>/develop/mega-blog/be688022bdfa13190bae8bee0d78b8d7.webp`
- `<bucket>/develop/mega-blog/dc2f7b59f7f2b847ec02fa34e5cfe072.webp`
- `<bucket>/develop/mega-blog/e531d0abea0ed9b0729416c5bbea62ae.webp`
- `<bucket>/develop/mega-blog/eaa6e2dc4dea7f1fe61f11e739caf29c.webp`

#### Limpieza de miniaturas huérfanas en `develop`

El 7 de diciembre de 2026 se borraron las seis claves autorizadas por el Board en el bucket de medios de `develop`.

| Paso | Hora UTC | Evidencia |
|---|---|---|
| Comprobación y borrado | 04:35:38–41 | El script temporal ejecutado con `railway run --environment develop --service sync-mega-blog` comprobó la lista de seis claves y el prefijo `<bucket>/develop/mega-blog/`. Las seis devolvieron `HEAD 200` antes del borrado y `DeleteObject 204`. |
| Verificación en R2 | 04:35:43–45 | Las seis claves borradas devolvieron `HEAD 404`. Las seis miniaturas vigentes bajo `develop/mega-blog/` devolvieron `HEAD 200`. |
| Informe de huérfanos | 04:36:29 | Una ejecución manual de `--orphans-report` sin cron registró `media_orphans count=0`. El despliegue `d9612b22-46dd-458f-953d-df343160b3f8` terminó en `SUCCESS`. [Informe de huérfanos](https://railway.com/project/080ae9b6-c4e6-4589-85af-56ec26c11b89/service/b153ff45-e18f-40be-ba3c-f69c12524b8b?id=d9612b22-46dd-458f-953d-df343160b3f8&environmentId=d4e411ed-627f-4943-9b9c-06d0ab01681f) |
| Restablecimiento de `media-backup` | 04:36:55 | Se confirmó `--dry-run` sin horario ni despliegue adicional. |

## Carga inicial de programas (RF-45)

Producto es responsable de reconciliar los aproximadamente 70 MTPE activos y sus salidas antes del lanzamiento de v1. Usa las mismas plantillas y pasos primero en un entorno de QA con datos sintéticos. La carga del inventario real y la aprobación de Producto son el cierre de RF-45. Véanse la [spec 011](../specs/011-importacion/spec.md) y su [acta de QA](../specs/011-importacion/qa.md).

### Preparar y cargar

1. Prepara el inventario por MTPE. Registra título, número de salidas esperadas, fechas, precios, cupos iniciales, anticipación de retiro y qué fichas y salidas deben publicarse. Conserva los CSV y Word de origen en almacenamiento privado autorizado. Registra en el acta de carga los totales y las discrepancias, con responsable y fecha de resolución.
2. En **Programas (MTPE) → Importar programas (CSV)**, descarga la plantilla vacía. Usa CSV UTF-8, hasta 1 MiB y 100 programas por lote. Detecta los MTPE ya presentes antes de separar las altas. Previsualiza y comprueba los totales y la correspondencia fila–MTPE. Corrige todos los errores antes de **Aplicar importación**. Usa **Abrir borrador** en el resultado y registra los MTPE creados.
3. Abre cada ficha. Si hay un Word, elige **Importar Word**, analiza el `.docx` de hasta 10 MiB y coteja su MTPE con el del editor. Revisa los bloques y los campos marcados **Revisar**. Selecciona únicamente los bloques comprobados, usa **Usar bloques seleccionados** y revisa los cambios locales antes de guardar. Completa manualmente los campos pendientes y los contenidos fuera de los bloques admitidos, como medios, archivos y condiciones. Usa **Publicar programa** en cada ficha revisada. Si la ficha ya está publicada, comprueba el efecto público en la confirmación de **Guardar cambios**.
4. En **Salidas y cupos → Importar / Exportar CSV**, usa **Descargar plantilla vacía** para altas con `salida_id` y `version` vacíos. Usa hasta 1 MiB y 500 salidas por lote. Guarda en **CSV UTF-8** si editas en Excel. Verifica las fechas (`AAAA-MM-DD` o `DD/MM/AAAA`) y revisa cómo se interpretó el precio en la vista previa. Indica `cupo_inicial` en cada alta, incluido `0` donde corresponda. Para actualizar salidas existentes, filtra el listado y elige **Exportar para editar**. Conserva `salida_id`, `version`, MTPE y fecha de salida. Deja `cupo_inicial` vacío en las ediciones y ajusta cupos en **Operaciones**. Usa **Exportar reporte** para conciliar la vista filtrada.
5. En cada lote de salidas, previsualiza, coteja altas, cambios, valores previos y propuestos y el efecto sobre salidas publicadas. Corrige las filas con error y vuelve a previsualizar. Confirma con el mismo archivo dentro de los 15 minutos de la vista previa. Ante un conflicto, usa **Volver a previsualizar** y revisa los valores actuales antes de confirmar. Registra el resultado por fila y abre el listado filtrado para comprobar los borradores.

### Conciliar y publicar

1. Por MTPE, compara los totales y el detalle con el inventario. Comprueba fechas, precios y anticipación de retiro. En **Operaciones**, comprueba que el cupo inicial y su historial coincidan con la fuente, incluidos los casos con cero cupos. Verifica en la auditoría las altas y cambios y resuelve las diferencias antes de publicar. Si una fila ya se aplicó, descarga la vista actual para cualquier corrección posterior.
2. Publica las salidas elegibles desde el flujo habitual. Abre `/programas/<MTPE>` y comprueba que las fechas y los precios visibles coincidan con la selección. Registra por MTPE los resultados del CMS, Operaciones y la web, junto con las diferencias y su resolución.
3. Ejecuta el ensayo de retirada con una salida sintética vencida en un entorno aislado. Comprueba el número de cambios automáticos y el actor `retire-departures` en la primera ejecución. La segunda debe cerrar con código `0`, `departures=0`, `programs=0` y el mismo recuento de auditoría. Para la carga real, consulta las [instrucciones del cron](../../AGENTS.md#cron-de-retirada-en-railway).
4. Producto confirma el cierre cuando el inventario, el CMS, Operaciones y el catálogo público cuadran, y cada diferencia que afecte la publicación está resuelta.

### Revisar incidencias y muestras privadas

- Marca los MTPE duplicados o sin ficha de origen, referencias de catálogo ambiguas, documentos con MTPE incorrecto, campos sin revisar, salidas repetidas o vencidas, diferencias de precio o cupo y fichas públicas inaccesibles. Para cada incidencia anota MTPE, fila o bloque, resultado esperado, resultado observado, responsable y resolución.
- Para contrastar Word reales con expectativas por bloque, Producto prepara los archivos y `expectations.json` en un directorio privado fuera del repositorio. El manifiesto es una lista JSON con `file` (ruta relativa al directorio) y `blocks` por muestra. Para cada bloque que se quiera verificar incluye su identificador y `confidence` o `data`. El ensayo usa el parser sin consultar el catálogo del CMS. Con `IMPORT_WORD_FIXTURES_DIR` apuntando a ese directorio y `CI` sin definir, ejecuta `npx vitest run src/lib/imports/word.test.ts -t "contrasta muestras privadas y publica solo recuentos" --disableConsoleIntercept`. Registra solo los recuentos y tipos de discrepancia en el acta.
