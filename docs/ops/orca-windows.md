# Orquestación de Megatravel en Orca

El Orquestador coordina el trabajo en el Run vigente de **Megatravel**. Los contratos, dependencias, despachos, reportes y decisiones viven en Orca. Las specs, ADR, reglas y evidencia que debe perdurar viven en Git. [Guía local del coordinador](C:/Users/KelingMireyaMachacua/dev/megatravel-windows/orquestacion/COORDINAR.md)

## Equipo

| Rol | Modelo y esfuerzo | Perfil |
|---|---|---|
| Orquestador | Claude Opus 5.5 · high | Claude Code |
| Arquitecto | Gemini 4 Neon · high | Antigravity |
| Backend | Claude Opus 5.5 · medium | Claude Code |
| QA | Gemini 4 Neon · medium | Antigravity |
| Frontend | GPT‑6.2 Sol · xhigh | Codex-A |
| UX/UI | GPT‑6.2 Astra · medium | Codex-B |
| DevOps | GPT‑6.2 Sol · high | Codex-A |
| Auditor | GPT‑6.2 Sol · high | Codex-B |

Claude coordina y cubre Backend. Gemini 4 Neon se encarga de Arquitectura y QA. Cada alternativa está registrada por rol y se elige explícitamente al reintentar una tarea. La revisión es cruzada solo en tareas sensibles (ver «Revisión según el riesgo» en `AGENTS.md`): Auditor revisa a Backend y las pruebas que QA añada al repo; Arquitecto revisa la infraestructura de DevOps. Las tareas no sensibles se cierran con el Check verde del autor y la QA de la spec. Las aprobaciones de spec, ADR, alcance y producción corresponden al Board.

## Ejecutar y revisar

1. El Orquestador registra un contrato por tarea con objetivo, criterios, lectura, archivos, presupuesto, dependencias, evidencia y `Sensible: sí/no` con su motivo. Solo crea tarea de revisión para las sensibles. Las olas de una spec aprobada se despachan sin nueva autorización del Board.
2. Usa un worktree nativo de Orca por tarea que escriba código, con rama `windows/<id>-<slug>` desde `windows/continuidad`. Instala dependencias mediante `npm ci`. Ejecuta `Entorno.ps1 -Accion Sesion` en ese worktree antes de usar Graphify o acceder a PostgreSQL.
3. Despacha mediante `Orca-Proyecto.ps1 -Accion Despachar -Rol <rol> -Tarea <id> -Worktree <selector>`. Orca lanza Claude Code y Antigravity con el modelo y el esfuerzo del rol. Codex arranca con su perfil fijo y Full Access. Si Orca solicita confirmación, espera la autorización y adjunta la tarea a esa misma terminal.
4. El autor entrega hechos, pendientes, archivos, comandos (con el Check completo), resultados, SHA, contexto y siguiente paso. En tareas sensibles, el revisor emite su veredicto sobre ese SHA con los sensores rápidos y los tests de la zona, sin repetir el Check completo. Rondas y severidades según `AGENTS.md`.
5. En cuanto las tareas de la ola tienen su revisión aprobada (o su Check verde si no son sensibles), el Orquestador despacha la integración sin gate. DevOps integra en `windows/continuidad`, ejecuta una vez `Entorno.ps1 -Accion Check -PostgresDesechable` y `-Accion Build`, hace push a `develop` y deja la evidencia en su informe de Orca. Solo actualiza `docs/estado.md` al cerrar la spec. Se admiten Checks simultáneos. QA usa la vista previa local y el navegador del worktree.

Las credenciales quedan en Orca y la asociación de perfiles vive fuera del repositorio Git. Para cambiar el modelo de un intento, usa `-Alternativa` tras un handoff y cuando el modelo esté disponible en ese perfil. Cada cuenta mantiene sus límites y las cuatro asignaciones de Codex mantienen el perfil elegido aunque cambie la cuenta global de Orca.

## GitHub y Railway

El remoto `origin` apunta a [AdriannDev/megatravel-web](https://github.com/AdriannDev/megatravel-web). DevOps contrasta el SHA integrado con el remoto y publica en `develop` cada integración. La publicación en producción y el merge a `main` requieren autorización del Board. El destino de revisión en Railway es `mega-landing` → `develop` → `megatravel-web-develop`. Consulta [el runbook](runbook.md) para desplegar, comprobar migraciones y gestionar producción.
