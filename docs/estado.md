# Estado del proyecto
[MEG-64](/MEG/issues/MEG-64) · Decisiones del prototipo aprobadas en [MEG-57](/MEG/issues/MEG-57) e integradas en `81a3d3b`.

## Spec 001b · Ola 1 integrada

| Issue | Entrega | SHA de integración |
|---|---|---|
| [MEG-42](/MEG/issues/MEG-42) | Spec 001b aprobada y ADR-003 aceptado | `fff3103` |
| [MEG-43](/MEG/issues/MEG-43) | T1 · Base de datos y health | `6d26e45` |

## Spec 001b · Ola 2 integrada

| Issue | Entrega | SHA de integración |
|---|---|---|
| [MEG-45](/MEG/issues/MEG-45) | T2 · Esquema, migración y contraseñas | `694beaa` |
| [MEG-46](/MEG/issues/MEG-46) | T3 · Despliegue y preview de `develop` en Railway | `6d6949a` |

## Spec 001b · Ola 3 integrada

| Issue | Entrega | SHA de integración |
|---|---|---|
| [MEG-48](/MEG/issues/MEG-48) | T4 · Sesiones, DAL, login/logout y contrato API | `3523a9c` |
| [MEG-49](/MEG/issues/MEG-49) | T5 · Comando `admin:create` para el primer Administrador | `983429d` |

## Spec 001b · Ola 4 integrada

| Issue | Entrega | SHA de integración |
|---|---|---|
| [MEG-53](/MEG/issues/MEG-53) | T8 · Mapa de código de datos y autenticación | `3edb129` |
| [MEG-52](/MEG/issues/MEG-52) | T7 · Backups y prueba de restauración en `develop` | `94bbe89` |
| [MEG-51](/MEG/issues/MEG-51) | T6 · Login, logout, `noindex` y guardián del CMS | `75640b7` |

La creación del primer Administrador en `develop` queda pendiente del canal seguro indicado en MEG-52.

## Spec 001b · Corrección R7 integrada

| Issue | Entrega | SHA de integración |
|---|---|---|
| [MEG-61](/MEG/issues/MEG-61) | R7 · Redirección HTTP 307 del CMS con sesión inválida | `dc5b993` |

La ronda 2 de QA de la spec 001b se sigue en [MEG-58](/MEG/issues/MEG-58).

## Spec 002 · Ola 1 integrada

| Issue | Entrega | SHA de integración |
|---|---|---|
| [MEG-66](/MEG/issues/MEG-66) | Spec 002 aprobada, ADR-004 y ADR-005 aceptados, y roadmap | `2f4a1e3` |
| [MEG-70](/MEG/issues/MEG-70) | T1 · Esquema de catálogo y migración 0001 | `5ffe516` |
| [MEG-71](/MEG/issues/MEG-71) | T2 · Reglas puras y tiempo | `e1a1750` |

## Spec 002 · Ola 2 integrada

| Issue | Entrega | SHA de integración |
|---|---|---|
| [MEG-73](/MEG/issues/MEG-73) | T3 · Taxonomías, promociones y migración 0002 | `f68e3fd` |
| [MEG-74](/MEG/issues/MEG-74) | T4 · Permisos y alta de programas | `e20f2e2` |

## Spec 002 · Ola 3 integrada

| Issue | Entrega | SHA de integración |
|---|---|---|
| [MEG-76](/MEG/issues/MEG-76) | T5 · Salidas y cupos | `2911830` |
| [MEG-79](/MEG/issues/MEG-79) | T6 · Promociones y eliminación | `f3346f2` |
| [MEG-77](/MEG/issues/MEG-77) | T7 · Proceso de retirada | `edf1629` |

## Spec 002 · Ola 4 integrada

| Issue | Entrega | SHA de integración |
|---|---|---|
| [MEG-81](/MEG/issues/MEG-81) | T8 · Cron de retirada en Railway | `0024674` |
| [MEG-82](/MEG/issues/MEG-82) | T9 · Exportación JSON y contrato | `0478e70` |

Pendiente tras el merge: activar el cron de retirada en `production` (T8), previa aprobación del Board.

## Spec 002 · Corrección QA-01 integrada

| Issue | Entrega | SHA de integración |
|---|---|---|
| [MEG-85](/MEG/issues/MEG-85) | QA-01 (R2) · Comentario sobre el cupo cero | `8d90b35` |

## Spec 002 · Corrección A-01 integrada

| Issue | Entrega | SHA de integración |
|---|---|---|
| [MEG-88](/MEG/issues/MEG-88) | A-01 · Filtrado de errores de base de datos en las acciones del CMS | `766b1b5` |

## Spec 002 · Ajustes P2 integrados

| Issue | Entrega | SHA de integración |
|---|---|---|
| [MEG-90](/MEG/issues/MEG-90) | A-02 y A-03 · `cross-spawn` 7.1.2 y `esbuild` 0.25.12 para `@esbuild-kit/core-utils` | `1f6c51d` |

**A-04.** El Arquitecto acepta `pricedLines` como excepción a la regla de tres y cierra el hallazgo. Si `program_rates` y `supplements` dejan de compartir la misma estructura, se define cada tabla por separado en ese mismo cambio. [Revisión de MEG-90](/MEG/issues/MEG-90#comment-e04e7f1c-b1cc-4931-872e-30d5cebfe70f)

## Siguiente paso · Decisión del Board sobre la spec 002

El Auditor cerró la ronda 2 con «Aprobado con notas» sobre `1ae0ef9`. El Board decide el merge a `main`. [Dictamen de MEG-87](/MEG/issues/MEG-87#document-dictamen)

## Spec 009 · Ola 1 integrada

| Issue | Entrega | SHA de integración |
|---|---|---|
| [MEG-102](/MEG/issues/MEG-102) | Spec 009 y Enmienda 1 aprobadas | `fccf7bc` |
| [MEG-93](/MEG/issues/MEG-93) | Roadmap · 001b y 002 hechas | `6b83982` |
| [MEG-95](/MEG/issues/MEG-95) | T1 · Contrato de UX para el CMS | `7d130ec` |
| [MEG-96](/MEG/issues/MEG-96) | T2 · Tokens del CMS | `247dd37` |
| [MEG-97](/MEG/issues/MEG-97) | T3 · Esquema y migración 0003 | `0020b09` |
| [MEG-98](/MEG/issues/MEG-98) | T4 · Consultas e indicadores de Inicio | `5bf1a05` |
| [MEG-99](/MEG/issues/MEG-99) | T5 · Operaciones en lote y alta rápida de salidas | `4187c0f` |

El Orquestador crea la ola 2 de la spec 009 con T6–T8 (Backend, tras T3) y T9–T10 (Frontend, tras T1, T2 y T4). [MEG-101](/MEG/issues/MEG-101) entra en esa ola con la migración `0004`.
