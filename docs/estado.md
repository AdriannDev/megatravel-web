# Estado del proyecto

Punto de control para retomar el trabajo. Se actualiza **solo al cerrar una spec o al publicar en producción**, dentro del mismo commit de integración. Durante el trabajo, el estado vive en Orca (tareas, informes y SHAs) y en los mensajes de merge de `windows/continuidad`. El detalle por ola hasta el 7 de diciembre de 2026 está en `git show ea12d29:docs/estado.md`.

## Specs

| Spec | Estado | Último merge en `windows/continuidad` | Pendiente |
|---|---|---|---|
| 001 · Fundaciones | En `main` | `7518c81` (`main`) | — |
| 001b · Datos y acceso al CMS | En `main` | `7518c81` (`main`) | Crear el primer Administrador en `develop` por el canal seguro (MEG-52) |
| 002 · Modelo de contenido y API | En `main` | `7518c81` (`main`) | Activar el cron `retire-departures` en `production` (Board) |
| 009 · CMS: gestión de programas | Hecha en `develop` | `a994379` (T19) · ajustes P2 `0c03ab6` | — |
| 003 · Web: listado, buscador y filtros | Hecha en `develop` | `1a58d56` (Parte 2, ola 3) | — |
| 004 · Web: detalle del programa | Hecha en `develop` | `585458c` (Parte 2, ola 3) | — |
| 005 · Medios y promoción | Hecha en `develop`, con el montaje del §11 | `a6ca657` | Migración 0006 en `production`; comprobar la respuesta `412` de R2 en el cliente; cerrar los ajustes P2 |
| 013 · Home | En curso | `342fe57` (ola 1) | Ola 2: T3a, T3b y T4 |

## Producción

- `main` está en `7518c81`. PR en borrador #15 `develop → main`, sin fusionar.
- Antes de fusionar: backup restaurable de la base de `production`, que está en la migración `0002`, y variables de R2 y Railway de `production`. Lo decide el Board.

## Siguiente paso

Terminar la ola 2 de la spec 013 e integrarla sin gate según `docs/ops/orca-windows.md`. Al cerrar la 013, actualizar esta tabla en el mismo commit de integración.
