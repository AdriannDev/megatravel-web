# Megatravel web

<!-- Fuente única de reglas para todos los agentes (Codex lo lee directo; Claude vía CLAUDE.md). Máximo 150 líneas. Dueño: Arquitecto. -->

## Qué es
Web pública de programas de viaje de la agencia y CMS a medida para mantenerlos (Producto, Marketing y Administrador). Brief: `docs/producto/brief.md`.
Perfil: **M** (ver `docs/00-proyecto.md`). Marco del equipo: `C:/Users/KelingMireyaMachacua/dev/megatravel-windows/marco-equipo`.
Stack (ADR-001): 1 app Next.js 16 + React + Tailwind v4 + TypeScript · backend integrado (Server Actions y Route Handlers) + Drizzle · PostgreSQL en Railway · medios en Cloudflare R2. Tokens: `src/app/globals.css`. Preview de `develop`: https://megatravel-web-develop-develop.up.railway.app.
Rutas: web pública en `/` · CMS en `/admin`, en la misma app. **1 sola instancia** de la app (más instancias exigen ADR de caché compartida).

## Dónde está cada cosa
| Necesito | Archivo |
|---|---|
| Perfil y límites | `docs/00-proyecto.md` |
| Requisitos (`RF-xx`, `RNF-xx`) | `docs/producto/requisitos.md` |
| Reglas no negociables | `docs/arquitectura/constitucion.md` |
| Decisiones (stack, dependencias) | `docs/arquitectura/adr/` |
| Dónde va cada tipo de código | `docs/arquitectura/mapa-de-codigo.md` |
| Qué construir: spec, UX y API | `docs/specs/NNN-*/spec.md`, `ux.md`, `api.md` |
| Orden de las specs | `docs/roadmap.md` |
| Despliegue y rollback | `docs/ops/runbook.md` |

**Repositorio y Orca**
- En el repo va lo que un agente futuro necesita para construir: lo de la tabla de arriba, más el código y los tests.
- Orca guarda el Run, las tareas, dependencias, decisiones del Board, despachos y reportes. Lee `docs/ops/orca-windows.md` para lanzar por rol y conservar el modelo, esfuerzo y perfil definidos. Las referencias a Paperclip en documentos históricos describen el trabajo anterior.
- En Orca, las reglas de este archivo y de `docs/ops/orca-windows.md` prevalecen sobre las fichas y skills del marco cuando difieran.
- Fuente de estado: Orca durante el trabajo (tareas, informes y SHAs) y el mensaje del merge. `docs/estado.md` solo se actualiza al cerrar una spec o al publicar en producción, dentro del mismo commit de integración; no hay commits `record` por ola.

## Cómo se trabaja (siempre)
1. **El issue es tu contrato.** Su `Tipo` dice qué skill usar. Lee solo su *Lectura mínima*: no explores el repo.
2. **Nada sin spec aprobada** (o issue de ruta corta). Si falta algo, dilo en el issue; no lo inventes.
3. **Reutiliza antes de crear**: `graphify query` antes de escribir una función, componente, hook o tipo.
4. **Lo mínimo que cumple**: ninguna abstracción hasta el tercer uso real, ninguna capa sobre el framework, nada "por si acaso".
5. **Ninguna dependencia nueva sin ADR** aprobado por el Board.
6. **Tu alcance**: solo los archivos permitidos y dentro del presupuesto.
7. **Evidencia**: salida de tests, lint o build, o capturas. Nunca solo "listo".
8. **Trabaja en la rama de tu tarea.** Con las revisiones que exige el contrato aprobadas sobre el SHA (o con Check verde en tareas no sensibles), DevOps integra en `windows/continuidad` y hace push a `develop` sin gate ni autorización aparte. `main` y producción siguen siendo del Board. Usa el remoto `origin` y el runbook para identificar las ramas y los servicios de destino.
9. **No debilites la CI**: ni umbrales, ni tests saltados, ni `ignore` sin ADR.
10. **No leas ni edites** `.env*` (salvo `.env.example`) ni secretos; pide el nombre de la variable. Los lockfiles solo los actualiza DevOps, con el gestor de paquetes y con ADR.

## Cómo respondes
- **Formato**: solo la plantilla de tu skill. No repites el contrato, no explicas teoría ni resumes lo que ya está enlazado.
- **Comentarios**: 15 líneas como máximo, salvo las tablas de evidencia.
- **Preguntas al Board**: solo sobre spec, ADR, alcance o requisitos y producción/`main`. Agrúpalas en una decisión de Orca con opciones concretas; el Orquestador bloquea solo las tareas afectadas. Las olas de una spec aprobada, las integraciones y las excepciones de presupuesto por archivos generados (lockfile, snapshot de Drizzle, `graphify-out`) no pasan por el Board: las decide el Orquestador.
- Las propuestas de mejora van en la "Salud del proceso" del dictamen pre-merge.

## Severidad y veredictos (únicos para todo el equipo)
| Nivel | Significa | Efecto |
|---|---|---|
| **P0** | Caída, pérdida o corrupción de datos, seguridad o permisos, flujo principal inusable | Bloquea |
| **P1** | Incumple un criterio (`R`, `UX` o API) o rompe el contrato | Bloquea |
| **P2** | Fallo menor con alternativa, o desviación de token o copy | No bloquea: va al issue de ajustes de la spec |
| **P3** | Cosmético o mejora | No bloquea: va al backlog |

**Veredictos:**
- `APROBADO`: sin hallazgos.
- `APROBADO CON NOTAS`: solo P2 o P3.
- `CAMBIOS REQUERIDOS`: hay algún P0 o P1.

**Revisión según el riesgo** (el contrato indica `Sensible: sí/no` y el motivo; en caso de duda, `sí`):
- **Sensible**: datos o migraciones, permisos o autenticación, seguridad, integraciones externas (R2, RSS, Railway) o validación de entradas externas. Revisión cruzada: el Auditor revisa Backend y el Arquitecto la infraestructura de DevOps.
- **No sensible**: UI, tokens, copy, docs, tests o refactor sin cambio de comportamiento. Sin revisión cruzada: el autor entrega el Check completo en verde y la QA de la spec lo verifica.

**Rondas:**
- Como máximo **2** por revisión o verificación. La 2.ª solo comprueba los hallazgos de la 1.ª; algo nuevo solo bloquea si es una regresión.
- Si tras la 2.ª queda un P0 o P1, no hay verificación extra ni escalado a la usuaria: decide el Arquitecto (o el Auditor si revisó el Arquitecto) en una sola decisión vinculante. La tarea de corrección la verifica el mismo revisor solo en ese punto.
- Solo va al Board si la decisión cambia un requisito o el alcance.

## Contexto (semáforo)
- **Verde** (< 40 % de 200k): trabaja.
- **Amarillo** (40–50 %): termina el paso, haz el handoff y cierra.
- **Rojo** (compactación): handoff con "Contexto: compactado" y cierra.

Una tarea que no cabe en una sesión estaba mal dimensionada.

## Handoff (al cerrar cada run)
- **Reporte de Orca**: **Hecho · Pendiente · Archivos tocados · Comandos y resultado · Siguiente paso · Contexto**.
- **Rama**: indica rama, SHA local y veredicto cuando corresponda. Usa los reportes del despacho para hacer el handoff.
- **Commits**: Conventional Commits, en inglés, en imperativo, **sin Co-Authored-By ni menciones a herramientas de IA**.

## Comandos
<!-- Los rellena DevOps en la spec 001. Solo comandos verificados. -->
- Instalar: `npm ci` (Node 24)
- Desarrollo: `npm run dev`
- Tests rápidos (zona App Router): `npm test -- src/app`
- Sensores rápidos (lint, tipos, jscpd, knip): `npm run lint && npm run typecheck && npm run dup && npm run knip`
- CI completa: `npm ci && npm run check && npm run build`
- Build: `npm run build`
- Check en Windows: `Entorno.ps1 -Accion Check -PostgresDesechable` (cada Check usa su propio PostgreSQL, así que se admiten Checks simultáneos). Una vez por SHA: el autor ejecuta el Check completo; el revisor de una tarea sensible solo los sensores rápidos y los tests de la zona; DevOps un Check y un Build sobre el resultado integrado.

## Cron de retirada en Railway

- En `mega-landing` → `develop`, el servicio `retire-departures` usa el mismo repositorio y rama `develop` que la web, con Railpack. Ejecuta `npm run retire:departures` a las `5 5 * * *` (05:05 UTC, 00:05 en Lima) con `${{Postgres.DATABASE_URL}}` como `DATABASE_URL`. Railway salta una ejecución si la anterior sigue activa.
- Con el servicio desplegado, lánzalo desde una CLI autenticada con `railway cron run --project 080ae9b6-c4e6-4589-85af-56ec26c11b89 --environment develop --service retire-departures --yes`. Usa `railway cron list` con los mismos selectores para obtener el ID del despliegue y `railway logs --deployment --lines 50 <ID>` con esos selectores para ver la salida. [CLI de Railway](https://docs.railway.com/cli/cron).
- Para verificar R5, consulta `SELECT count(*) FROM state_changes WHERE source='automatico'` antes y después de cada ejecución. Si hubo retiros, comprueba que las filas nuevas tienen actor `retire-departures`. La segunda ejecución debe terminar con código `0`, `departures=0`, `programs=0` y el mismo recuento.
- El cron usa la política de reinicio `Never`. Una salida con error aparece como `CRASHED` en Cron Runs y activa la alerta `Deployment.crashed`. Activa el correo y las notificaciones en la aplicación desde tu cuenta de Railway. [Acciones de despliegue](https://docs.railway.com/deployments/deployment-actions).
- Para activar en `production`, espera el merge del Board, comprueba que el despliegue web incluye el script y que se aplicaron `0001` y `0002`, y obtén la aprobación del Board para el despliegue. Configura el cron con el mismo repositorio, rama `main`, commit y builder (Railpack) que la web. Usa el mismo comando y horario que en `develop` y `${{Postgres-MNSV.DATABASE_URL}}` como `DATABASE_URL` del servicio.

## Cron de Mega Blog y backup de medios en Railway

- `sync-mega-blog` está activo en `develop`, separado de `retire-departures`. Ejecuta `npm run sync:blog` a las `15 5 * * *` UTC (00:15 Lima), con guarda de 120 h, `MEGA_BLOG_URL` y alerta `Deployment.crashed`. Para forzar una ejecución manual, usa `npm run sync:blog -- --force` según el [runbook](docs/ops/runbook.md#cron-de-mega-blog-r6-p3).
- `media-backup` está disponible en `develop` bajo demanda y sin cron. Usa `/ops/media-backup/Dockerfile`, credenciales de solo lectura en el bucket de medios y un `R2_ENDPOINT` S3 HTTPS sin ruta ni bucket. El [runbook](docs/ops/runbook.md#backup-de-medios-r11-p4) describe cómo ejecutar `--dry-run` y `--orphans-report`.

## Convenciones
<!-- Solo lo que difiera de los defaults del formateador. Se rellena en la spec 001. -->
- Ramas locales: `windows/continuidad` (integración de DevOps) ← `windows/<id>-<slug>` (worktree por tarea).
- Estructura: ver `docs/arquitectura/mapa-de-codigo.md`.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.

## Gotchas
<!-- Comportamientos no obvios del entorno; lo que un agente hizo mal más de una vez. -->
- Conserva el `AGENTS.md` del repo al usar `create-next-app`, que genera uno propio.
- Mantén `@types/node` en la misma versión mayor que Node. Con `@types/node@^20`, `vitest@5` no instala.
- `npm run dev` y `npm start` requieren `DATABASE_URL` y Node 24.7 o posterior con `crypto.argon2`. Para `npm run check`, configura `TEST_DATABASE_URL` con un Postgres 18 exclusivo para pruebas.
- Next.js proporciona `NEXT_RUNTIME` y `NEXT_PHASE` a la instrumentación.

## Continuidad en Orca

- Lee `docs/ops/orca-windows.md` antes de despachar o tomar una tarea de Orca. Consulta la ficha de tu rol indicada en el equipo local. El worktree de integración parte del checkpoint `30fa64d` de la spec 009. Los commits de la ola 2 viven en `refs/checkpoints/MEG-*`.
- Desde el worktree de tu tarea, usa `C:/Users/KelingMireyaMachacua/dev/megatravel-windows/Entorno.ps1 -Accion Sesion` para cargar Graphify y las conexiones locales. En una terminal nueva, ejecuta este paso en la misma llamada que necesite las variables de conexión.
