# Orquestación de Megatravel en Orca

Las tareas, dependencias, despachos, reportes y decisiones viven en Orca. Las specs, ADR, reglas y evidencia que debe perdurar viven en Git.

## Equipo y flujo — pendiente

El equipo pasa a 4 agentes: **Orquestador**, **Backend**, **Implementación** y **UI/UX**. Los modelos, perfiles, skills, el flujo de despacho, la revisión y la integración se definirán con las nuevas instrucciones.

## GitHub y Railway

El remoto `origin` apunta a [AdriannDev/megatravel-web](https://github.com/AdriannDev/megatravel-web). Cada integración se contrasta con el SHA del remoto y se publica en `develop`. La publicación en producción y el merge a `main` requieren autorización del Board. El destino de revisión en Railway es `mega-landing` → `develop` → `megatravel-web-develop`. Consulta [el runbook](runbook.md) para desplegar, comprobar migraciones y gestionar producción.
