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

Claude coordina y cubre Backend. Gemini 4 Neon se encarga de Arquitectura y QA. Cada alternativa está registrada por rol y se elige explícitamente al reintentar una tarea. La revisión sigue siendo cruzada. Arquitecto revisa a Frontend, UX y DevOps. Auditor revisa a Backend y las pruebas de QA. Las aprobaciones de spec, ADR y alcance corresponden al Board.

## Ejecutar y revisar

1. El Orquestador registra un contrato por tarea con objetivo, criterios, lectura, archivos, presupuesto, dependencias y evidencia. El Board resuelve las decisiones antes del despacho.
2. Usa un worktree nativo de Orca por tarea que escriba código, con rama `windows/<id>-<slug>` desde `windows/continuidad`. Instala dependencias mediante `npm ci`. Ejecuta `Entorno.ps1 -Accion Sesion` en ese worktree antes de usar Graphify o acceder a PostgreSQL.
3. Despacha mediante `Orca-Proyecto.ps1 -Accion Despachar -Rol <rol> -Tarea <id> -Worktree <selector>`. Orca lanza Claude Code y Antigravity con el modelo y el esfuerzo del rol. Codex arranca con su perfil fijo y Full Access. Si Orca solicita confirmación, espera la autorización y adjunta la tarea a esa misma terminal.
4. El autor entrega hechos, pendientes, archivos, comandos, resultados, SHA, contexto y siguiente paso. El Orquestador verifica el veredicto antes de abrir un dependiente. En olas habilitadas por el Board puede pedir el cierre de un gate al [Board Técnico Megatravel](board-tecnico.md). Se mantienen hasta dos rondas, independencia autor/revisor y severidades P0–P3.
5. Tras la revisión de la ola, DevOps integra en `windows/continuidad`, ejecuta `Entorno.ps1 -Accion Check` y `-Accion Build`, y registra evidencia y SHAs en `docs/estado.md`. QA usa la vista previa local y el navegador del worktree. Reserva la base de pruebas compartida para una comprobación completa a la vez.

Las credenciales quedan en Orca y la asociación de perfiles vive fuera del repositorio Git. Para cambiar el modelo de un intento, usa `-Alternativa` tras un handoff y cuando el modelo esté disponible en ese perfil. Cada cuenta mantiene sus límites y las cuatro asignaciones de Codex mantienen el perfil elegido aunque cambie la cuenta global de Orca.

## GitHub y Railway

El remoto `origin` apunta a [AdriannDev/megatravel-web](https://github.com/AdriannDev/megatravel-web). DevOps contrasta el SHA integrado con el remoto y publica el alcance autorizado. El destino de revisión en Railway es `mega-landing` → `develop` → `megatravel-web-develop`. Consulta [el runbook](runbook.md) para desplegar, comprobar migraciones y gestionar producción.
