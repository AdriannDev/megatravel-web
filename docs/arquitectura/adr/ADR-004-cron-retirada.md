# ADR-004 · Proceso diario de retirada (cron en Railway)

- Estado: **propuesto** (pendiente del Board, [MEG-66](/MEG/issues/MEG-66))
- Fecha: 2026-12-01 · Revisar en: spec de integración del Drive de cupos, o si hace falta un segundo proceso programado

## Decisión
Un **servicio cron de Railway**, en el mismo proyecto y con la misma imagen que la web, ejecuta `node scripts/retire-departures.ts` una vez al día:
- **Horario:** `5 5 * * *` (05:05 UTC, que son las 00:05 en `America/Lima`, si el Board confirma esa zona). Railway programa en UTC; si cambia la zona de `settings.timezone`, DevOps ajusta la expresión.
- **Qué hace:** en una transacción, pasa a `retirado` las salidas publicadas ya no disponibles por fecha y los programas publicados sin salidas disponibles. Escribe una fila en `state_changes` por cada cambio, con origen `automatico` y actor `retire-departures`. Termina con código 0 o, si hay error, con 1.
- **Idempotente:** si se ejecuta 2 veces, la segunda no cambia nada.
- **La web no depende del cron:** la lectura filtra siempre con `isDepartureAvailable` (spec 002, R3). Si el cron se retrasa o se salta un día, la web no muestra una salida vencida; solo se retrasa el estado guardado y su registro.
- **Variables:** `DATABASE_URL` referenciada a la del Postgres del mismo entorno. No hay secretos nuevos.

Se descarta:
- **Calcular solo al leer:** cubre RF-20, pero RF-22 pide que el programa pase a `retirado` y RF-48 pide un registro de lo retirado.
- **Retirar en el primer acceso del día** (al cargar una página): mete escrituras en lecturas públicas y depende de que alguien visite la web.
- **Cron externo** (GitHub Actions u otro): otra credencial de BD fuera de Railway.
- **`pg_cron`:** extensión de Postgres no confirmada en el Postgres de Railway, y saca la lógica de TypeScript y de los tests.

## Motivo y trade-offs
- Railway trae el cron integrado: no hay librería ni cola nueva, solo un servicio más con un comando de arranque.
- **Coste:** un servicio más que configurar, vigilar y pagar, aunque solo corre unos segundos al día. El precio y si el plan actual lo incluye: no confirmado.
- **Coste:** el horario está en UTC. Una zona con cambio de hora desplazaría la ejecución una hora; para Lima no aplica (sin horario de verano, no confirmado).
- Railway se salta una ejecución si la anterior sigue en marcha. Con una ejecución de segundos y una al día, no afecta.

## Impacto por agente
- **Backend:** escribe `scripts/retire-departures.ts` y su test contra la BD de test (spec 002, T7).
- **DevOps:** crea el servicio cron en `develop` y `production`, con el horario, el comando y `DATABASE_URL`. Configura una alerta si una ejecución falla, y documenta en `AGENTS.md` cómo lanzarlo a mano (T8).
- **Frontend:** nada. Lee el estado y el registro en 009.
- **Auditor:** revisa que el script solo cambia estados y no borra filas.

## Cómo revertir
Eliminar el servicio cron en Railway. La web sigue correcta porque filtra al leer; los programas sin salidas quedan `publicado` hasta que alguien los retire a mano. El script se puede seguir ejecutando a mano.

## Fuentes (consultadas el 2026-12-01)
- Railway, «Cron Jobs»: https://docs.railway.com/reference/cron-jobs. «Cron jobs are scheduled based on UTC»; «Scheduled runs must be at least 5 minutes apart»; «Scheduled services should exit as soon as they are done»; si la ejecución anterior sigue en marcha, «Railway will skip the new cron job». La página no habla de plan ni de precio (no confirmado).
- Spec 002: `docs/specs/002-modelo-contenido/spec.md` (R3, R5 y §7).
