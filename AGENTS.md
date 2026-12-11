# Megatravel web

<!-- Fuente única de reglas para todos los agentes (Codex lo lee directo; Claude vía CLAUDE.md). Máximo 150 líneas. -->

## Qué es
Web pública de programas de viaje de la agencia y CMS a medida para mantenerlos (Producto, Marketing y Administrador). Brief: `docs/producto/brief.md`.
Perfil: **M** (ver `docs/00-proyecto.md`).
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

En el repo va lo que un agente futuro necesita para construir: lo de la tabla de arriba, más el código y los tests. Las referencias a roles, Paperclip, graphify o al marco de equipo en specs, ADR y roadmap son históricas.

## Flujo de trabajo — pendiente
<!-- Se define con el nuevo equipo de 4 agentes (Orquestador, Backend, Implementación, UI/UX) y sus skills. Ver `docs/ops/orca-windows.md`. -->

## Cómo se trabaja (siempre)
1. **La tarea es tu contrato.** Lee solo su *Lectura mínima*: no explores el repo.
2. **Nada sin spec aprobada** (o tarea de ruta corta). Si falta algo, dilo en la tarea; no lo inventes.
3. **Reutiliza antes de crear**: consulta codebase-memory (`search_graph`) antes de escribir una función, componente, hook o tipo.
4. **Lo mínimo que cumple**: ninguna abstracción hasta el tercer uso real, ninguna capa sobre el framework, nada "por si acaso".
5. **Ninguna dependencia nueva sin ADR** aprobado por el Board.
6. **Tu alcance**: solo los archivos permitidos y dentro del presupuesto.
7. **Evidencia**: salida de tests, lint o build, o capturas. Nunca solo "listo".
8. **Trabaja en la rama de tu tarea.** `main` y producción son del Board. Usa el remoto `origin` y el runbook para identificar las ramas y los servicios de destino.
9. **No debilites la CI**: ni umbrales, ni tests saltados, ni `ignore` sin ADR.
10. **No leas ni edites** `.env*` (salvo `.env.example`) ni secretos; pide el nombre de la variable. Los lockfiles solo se actualizan con el gestor de paquetes y con ADR.

## Cómo respondes
- **Formato**: solo la plantilla de tu skill. No repites el contrato, no explicas teoría ni resumes lo que ya está enlazado.
- **Comentarios**: 15 líneas como máximo, salvo las tablas de evidencia.
- **Preguntas al Board**: solo sobre spec, ADR, alcance o requisitos y producción/`main`, con opciones concretas.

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

## Contexto (semáforo)
- **Verde** (< 40 % de 200k): trabaja.
- **Amarillo** (40–50 %): termina el paso, haz el handoff y cierra.
- **Rojo** (compactación): handoff con "Contexto: compactado" y cierra.

Una tarea que no cabe en una sesión estaba mal dimensionada.

## Handoff y commits
- **Handoff**: **Hecho · Pendiente · Archivos tocados · Comandos y resultado · Siguiente paso · Contexto**, con rama y SHA.
- **Commits**: Conventional Commits, en inglés, en imperativo, **sin Co-Authored-By ni menciones a herramientas de IA**.

## Comandos
<!-- Solo comandos verificados. -->
- Instalar: `npm ci` (Node 24)
- Desarrollo: `npm run dev`
- Tests rápidos (zona App Router): `npm test -- src/app`
- Sensores rápidos (lint, tipos, jscpd, knip): `npm run lint && npm run typecheck && npm run dup && npm run knip`
- CI completa: `npm ci && npm run check && npm run build`
- Build: `npm run build`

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
<!-- Solo lo que difiera de los defaults del formateador. -->
- Estructura: ver `docs/arquitectura/mapa-de-codigo.md`.

## codebase-memory

El código se consulta con el MCP **codebase-memory** (grafo de funciones, componentes, rutas, llamadas e imports del repo indexado).

- Ante una pregunta de código, usa `search_graph` (símbolos por nombre o patrón) antes de grep o de leer archivos; lee archivos solo en las líneas que el grafo ya localizó. Usa `get_code_snippet` para el código exacto de un símbolo.
- Usa `trace_path` para quién llama a qué, flujo de datos e impacto; `get_architecture` para una vista general.
- Para texto literal, config, comentarios o Markdown, grep o `search_code` encajan mejor que el grafo.
- Tras modificar código, `detect_changes` muestra qué símbolos afecta el diff. Si el repo no está indexado, ejecuta `index_repository` con su ruta.
- Incluye esta regla en el prompt de cada subagente que explore código.

## Gotchas
<!-- Comportamientos no obvios del entorno; lo que un agente hizo mal más de una vez. -->
- Conserva el `AGENTS.md` del repo al usar `create-next-app`, que genera uno propio.
- Mantén `@types/node` en la misma versión mayor que Node. Con `@types/node@^20`, `vitest@5` no instala.
- `npm run dev` y `npm start` requieren `DATABASE_URL` y Node 24.7 o posterior con `crypto.argon2`. Para `npm run check`, configura `TEST_DATABASE_URL` con un Postgres 18 exclusivo para pruebas.
- Next.js proporciona `NEXT_RUNTIME` y `NEXT_PHASE` a la instrumentación.
