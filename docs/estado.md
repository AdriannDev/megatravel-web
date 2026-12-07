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

## Spec 009 · Ola 2 integrada en Windows

MEG-110 integró la ola en `windows/continuidad` desde `52fc88d`, en el orden de la tabla.

| Issue | Entrega | Referencia y SHA de origen | SHAs locales en orden |
|---|---|---|---|
| MEG-101 | Código MTPE asignado por la empresa y migración reversible `0004` | `windows/meg-101-mtpe` · `d3ce0cc` | `539e5b6`, `d3ce0cc` |
| MEG-104 | T6 · Catálogos de orígenes, navieras y tours | `refs/checkpoints/MEG-104` · `78414a2` | `f81ae0f`, `4b7fb0f`, `9d538a9`, `7f02668` |
| MEG-105 | T7 · Lecturas del editor, completitud y utilidades MTPE | `refs/checkpoints/MEG-105` · `40bb898` | `242accc`, `c4a95b2`, `dbd1476` |
| MEG-106 | T8 · Guardado de bloques y pegado | `windows/meg-106-t8` · `7976029` | `cfe6ac9`, `d79578e`, `f13286f` |
| MEG-107 | T9 · Navegación del CMS | `refs/checkpoints/MEG-107` · `1896020` | `5ba7463` |
| MEG-108 | T10 · Tablero de salidas de solo lectura | `refs/checkpoints/MEG-108` · `d37d1d4` | `432d7c1`, `b79147d` |

El Orquestador verificó los dictámenes de ronda 2 en `gate_9319a7034127`. MEG-101 quedó **APROBADO CON NOTAS**, sin P0 ni P1 (`task_fc5ae475f1b4`). MEG-106 quedó **APROBADO**, sin hallazgos (`task_3387c3b5128a`).

Con autorización del Orquestador, MEG-104 usa códigos MTPE explícitos en los datos de prueba afectados por `0004` y MEG-108 usa el `formatMtpe` compartido exigido por R21. La primera comprobación pasó los sensores y 383 pruebas, pero Vitest no pudo resolver el alias del formateador en la suite del tablero. `b79147d` aplica la importación relativa autorizada.

**P2 pendiente de MEG-101.** Acotar con `lock_timeout` o `statement_timeout` el `INSERT` de la segunda conexión en la prueba de reversión (`src/db/schema.test.ts:327`). Si reaparece la carrera, la sentencia puede quedar esperando más allá del plazo de Vitest.

### Evidencia local del 4 de diciembre de 2026

Validación sobre `b79147d386490c71e5081a3f7f650c34e6a71d3e` en Windows con Node `v24.22.1`, npm `11.19.1` y las dependencias instaladas del worktree.

| Comando | Resultado |
|---|---|
| `Entorno.ps1 -Accion Check` | Código `0`. Lint sin advertencias, TypeScript y Knip correctos, jscpd con 0 clones. Vitest `5.1.2` pasó 388 pruebas en 28 archivos. |
| `Entorno.ps1 -Accion Build` | Código `0`. Next.js `16.4.6` con Turbopack compiló, validó TypeScript, completó la generación estática (6/6) e incluyó la ruta dinámica `/admin`. |
| `graphify update .` | Código `0`. Grafo de 987 nodos, 1966 aristas y 69 comunidades. El ajuste de importación no cambió su estructura. Graphify omitió la extracción de seis archivos SQL por falta de `tree_sitter_sql`. |

## Spec 009 · Ola 3 integrada en Windows

El Orquestador resolvió el gate técnico `gate_3b1a836f8e6a` con los cuatro dictámenes favorables y autorizó integrar T12b antes de T12. DevOps partió de `windows/continuidad` en `c965233`, que incorpora dos commits de documentación de Orca sobre `8a63423`.

| Entrega | Rama y SHA aprobados | Dictamen | SHA del merge local |
|---|---|---|---|
| T11 · Clonado de programas | `windows/ola3-t11-clone` · `1f8b12d` | Auditor, R2 · **APROBADO** (`task_045a8d604f95`) | `cce2919` |
| T12b · Contratos para Inicio y Catálogos | `windows/ola3-t12b-inicio-contratos` · `bbbcdb5` | Auditor · **APROBADO CON NOTAS** (`task_be6328c41eba`) | `a758476` |
| T12 y T12c · Edición en Inicio | `windows/ola3-t12-inicio-edicion` · `b6a8f29` | Arquitecto · **APROBADO CON NOTAS** (`task_faa9b14bb153`) | `d83ccfe` |
| T13 · Edición de catálogos | `windows/ola3-t13-catalogos` · `2a4327a` | Arquitecto, R2 · **APROBADO** (`task_762bcee98c67`) | `b1f70e1` |
| T14 · Listado, alta, eliminación y búsqueda de programas | `windows/ola3-t14-programas` · `b771e04` | Arquitecto · **APROBADO CON NOTAS** (`task_b9244d005b57`) | `6aed9c2` |

El merge de T12b conservó las secciones de T11 y T12b en `docs/specs/009-cms-gestion-programas/api.md`. Fue el único conflicto. El orden de los merges resolvió T12 P2-1, la dependencia de los contratos de T12b.

El Orquestador registró los P2 y P3 en el issue `task_598d7d6a2d35` de Orca y llevó al Board los textos de `DUPLICATE_CODE` y de código MTPE inválido, y el momento de integrar los ajustes.

### Evidencia local del 4 de diciembre de 2026

Validación sobre `6aed9c28b7e38a83f764f913b1a425fb20ea86f2` en Windows con Node `v24.22.1` y npm `11.19.1`.

| Comando | Resultado |
|---|---|
| `Entorno.ps1 -Accion Check` | Código `0`. ESLint sin advertencias, TypeScript y Knip correctos, jscpd con 0 clones. Vitest `5.1.2` pasó 453 pruebas en 31 archivos. |
| `Entorno.ps1 -Accion Build` | Código `0`. Next.js `16.4.6` con Turbopack compiló, validó TypeScript, completó la generación estática (8/8) e incluyó `/admin`, `/admin/catalogos/[tipo]` y `/admin/programas`. |
| `graphify update .` | Código `0`. Grafo de 1096 nodos, 2333 aristas y 82 comunidades. Graphify omitió la extracción de seis archivos SQL por falta de `tree_sitter_sql`. |

## Spec 009 · Ajustes P2 de la Ola 3 integrados en Windows

El Board ratificó los textos MTPE y ordenó integrar los P2 antes de la Ola 4 en `gate_aa7557ba7198`. El Orquestador resolvió el gate técnico `gate_67ec2560dbd1` con los tres dictámenes favorables y confirmó `307bd86` como base de `windows/continuidad`. Los tres merges se hicieron con `--no-ff`, en el orden de la tabla y sin conflictos.

| Entrega | Rama y SHA aprobados | Dictamen | SHA del merge local |
|---|---|---|---|
| Backend | `windows/ajustes009-backend` · `aa991ef` | Auditor, R2 · **APROBADO** (`task_7cc1260f1ceb`) | `3d4ca35` |
| UX | `windows/ajustes009-ux` · `8a3dc57` | Arquitecto, R1 · **APROBADO** (`task_2bf1280f3a31`) | `419cacf` |
| Frontend | `windows/ajustes009-frontend` · `046dfb9` | Arquitecto, R1 · **APROBADO CON NOTAS** (`task_2bf1280f3a31`) | `2785316` |

| P2 cerrado | Ajuste integrado |
|---|---|
| T12 P2-2 | Los botones secundarios de Inicio usan `bg-cms-surface` y `text-cms-ink`. |
| T12b P2 | `batch.test.ts` ordena las transiciones por `changedAt`. |
| T14 P2-1 | `api.md` documenta `searchProgramsAction` y registra los archivos de T8 y T9 que modificó T14. |
| T14 P2-2 | `ux.md` §6 recoge los textos del código MTPE duplicado, vacío e inválido. |
| T14 P2-3 | El alta y la eliminación ofrecen «Ver datos actuales» cuando falla la confirmación de una escritura. La acción vuelve a leer los datos sin repetir la escritura. |
| Auditoría de Backend | `batch.test.ts:144–146` exige el actor en las dos filas que pueden empatar en `changedAt`. |

Los cinco P2 de `task_598d7d6a2d35` y el P2 adicional de Auditoría quedan cerrados. T12 P2-1 ya se había cerrado con el orden de integración de la Ola 3.

**P3 en backlog.** T12 conserva la nota sobre los hooks sustituidos en los tests y una región `role=status` por celda. En T13 quedan el primer recuento del diálogo de borrado y `flagKey` y `logoKey`, que se ignoran hasta las specs 005 y 010. En T14 quedan el tipo de retorno explícito de `createProgram`, la región de estado para «Guardando…», el `autoFocus` de Cancelar al eliminar, `aria-expanded` en la búsqueda y el borde `border-cms-border` de «Ver datos actuales» en `new.tsx:73`. También quedan los mensajes de merge imprecisos de `cce2919` y `6aed9c2`.

**Pendiente de QA.** Verificar en navegador T12, T13 y T14 con teclado, foco y ancho de 360 px. Comprobar el foco nativo del diálogo de alta y guardar capturas locales.

### Evidencia local del 4 de diciembre de 2026

Validación sobre `2785316dda667ab8ab203b9c122dfad099ee131c` en Windows con Node `v24.22.1` y npm `11.19.1`.

| Comando | Resultado |
|---|---|
| `Entorno.ps1 -Accion Check` | Código `0`. ESLint sin advertencias, TypeScript y Knip correctos y jscpd con 0 clones. Vitest `5.1.2` pasó 456 pruebas en 31 archivos. |
| `Entorno.ps1 -Accion Build` | Código `0`. Next.js `16.4.6` con Turbopack compiló, validó TypeScript y generó 8 de 8 páginas. El build incluyó `/admin`, `/admin/catalogos/[tipo]` y `/admin/programas`. |
| `graphify update .` | Código `0`. Grafo de 1104 nodos, 2339 aristas y 82 comunidades. Graphify omitió la extracción de seis archivos SQL por falta de `tree_sitter_sql`. |

## Spec 009 · Ola 4 integrada en Windows

El Orquestador resolvió el gate técnico `gate_3d10fc344a45` con seis dictámenes favorables y cero P0 o P1. DevOps integró desde `windows/continuidad` en `86f4e88`, con `git merge --no-ff` y en el orden de la tabla.

| Entrega | Rama y SHA aprobados | Dictamen | SHA del merge local |
|---|---|---|---|
| T15b · Contratos de operaciones en lote | `windows/ola4-t15b-lote-contratos` · `979ddb0` | Auditor, R2 · **APROBADO** (`task_d569d275cad5`) | `9fd2592` |
| Ajustes de QA | `windows/ola4-qa-ajustes` · `b88fc51` | Arquitecto, R1 · **APROBADO CON NOTAS** (`task_7f2bdadb8f73`) | `fc8fc23` |
| T16b · Campos del programa | `windows/ola4-t16b-programa-campos` · `a06b143` | Auditor, R2 · **APROBADO** (`task_fefe54e1daec`) | `f5f72ec` |
| T16 · Editor de programas | `windows/ola4-t16-editor` · `d88f16b` | Arquitecto, R2 · **APROBADO CON NOTAS** (`task_afd88dc93ed1`) | `5bc7ad8` |
| T15c · Anticipación de retiro en la búsqueda | `windows/ola4-t15c-anticipacion` · `3764e98` | Auditor · **APROBADO** (`task_74163d1601b5`) | `9a62c2c` |
| T15 · Acciones en lote y alta rápida de salidas | `windows/ola4-t15-lote` · `4194575` | Arquitecto, R1 · **APROBADO CON NOTAS** (`task_b02fa18442ad`) | `d3db2f9` |

Los dos conflictos se limitaron a las últimas filas de `docs/specs/009-cms-gestion-programas/api.md`. La tabla conserva las entradas de T15b, T16b y T15c en ese orden. La fila de T16b recoge la retirada del límite de longitud de `origin`.

| Hallazgo de QA cerrado | Ajuste integrado |
|---|---|
| QA-01 | El alta de programas valida al enviar, muestra los mensajes del CMS y enfoca el primer campo inválido. |
| QA-02 | El diálogo de eliminación de programas enfoca «Cancelar» al abrirse. El diálogo nativo devuelve el foco al disparador al cerrar con Escape. |

### Ajustes P2 y P3 pendientes de la Ola 4

| Entrega | Ajustes pendientes |
|---|---|
| T15b | Reducir las dos consultas por salida bajo `FOR UPDATE` en `src/lib/content/delete.ts:110`. |
| Ajustes de QA | Validar al salir del campo en `new.tsx` con `onBlur`. En `page.test.tsx`, cubrir MTPE inválido, días o noches fuera de rango y el foco del disparador antes de `showModal()`. |
| QA-O4-02 · P2 | El foco de «Cancelar» cae en `BODY` al resolverse `previewDelete` en el diálogo «Eliminar». |
| T16 | Acotar la lectura global de salidas del bloque 2. Dar a «Reintentar» y «Volver a Programas» en `page.tsx` un área interactiva de 44 × 44 px y foco visible. Cubrir `Departures`, el bloque 3 y `returnHref` con pruebas. Alinear el mensaje de número fuera de rango de `general.tsx` con UX §6. |
| T15 | Sustituir los avisos nativos de `reportValidity()` en `alta.tsx` y `lote.tsx` por los mensajes y estados de campo de UX §6. Mostrar «Ver datos actuales» ante un error de conexión. Incluir «oculta en la web» cuando el cupo es cero y mostrar la etiqueta de estado en los conflictos. Dar al enlace «Ver borrador» un área interactiva de 44 × 44 px y foco visible. |
| T16 · P3 | Cerrar «Ir al bloque» con Escape y devolver el foco al control que lo abre. |

El Board tiene pendiente decidir sobre las sugerencias de ciudades por país.

### Evidencia local del 4 de diciembre de 2026

Validación sobre `d3db2f9b2a64cca264b14a8de6c43b5b5b9dc8a2` en Windows con Node `v24.22.1` y npm `11.19.1`.

| Comando | Resultado |
|---|---|
| `git diff --exit-code 4194575 HEAD` | Código `0`. El árbol integrado coincidió con el SHA aprobado de T15 antes del commit de documentación y grafo. |
| `Entorno.ps1 -Accion Check` | Código `0`. ESLint sin advertencias, TypeScript y Knip correctos y jscpd con 0 clones. Vitest `5.1.2` pasó 492 pruebas en 32 archivos. |
| `Entorno.ps1 -Accion Build` | Código `0`. Next.js `16.4.6` con Turbopack compiló, validó TypeScript y generó 9 de 9 páginas. El build incluyó `/admin`, `/admin/catalogos/[tipo]`, `/admin/programas` y `/admin/programas/[id]`. |
| `graphify update .` | Código `0`. Grafo de 1193 nodos, 2670 aristas y 84 comunidades. Graphify omitió la extracción de seis archivos SQL por falta de `tree_sitter_sql`. |

## Spec 009 · Ola 5 · Fix QA-O4-01 integrado en Windows

DevOps integró la corrección del cierre de los diálogos de programas antes de navegar. El merge se hizo con `--no-ff` desde `windows/continuidad` en `70dfac6`, sin conflictos.

| Entrega | Rama y SHA aprobados | Dictamen | SHA del merge local |
|---|---|---|---|
| QA-O4-01 · Cierre de diálogos de programas antes de navegar | `windows/ola5-fix-qa-o4-01` · `5c54be5b8da066491392a30b9b22506e9ea1b917` | Arquitecto, R1 · **APROBADO** sin hallazgos (`task_307200b2840c`, despacho `ctx_91fc2646e9ec`) | `c1e3c5ca912040756da27f581c0c102e99633bbc` |

### Evidencia local del 4 de diciembre de 2026

Validación del merge en Windows con Node `v24.22.1` y npm `11.19.1`.

| Comando | Resultado |
|---|---|
| `git diff --exit-code 5c54be5 HEAD -- src` | Código `0`. El árbol de `src` coincide con el SHA aprobado. |
| `Entorno.ps1 -Accion Check -Worktree (Get-Location).Path` | Código `0`. ESLint, TypeScript y Knip correctos. jscpd detectó 0 clones. Vitest `5.1.2` pasó 496 pruebas en 32 archivos. |
| `Entorno.ps1 -Accion Build -Worktree (Get-Location).Path` | Código `0`. Next.js `16.4.6` con Turbopack compiló, validó TypeScript y generó 9 de 9 páginas, incluidos el listado y el editor de programas. |
| `graphify update .` | Código `0`. Grafo de 1202 nodos, 2680 aristas y 77 comunidades. Graphify omitió seis archivos SQL por falta de `tree_sitter_sql`. |

## Spec 009 · Ola 5 · T17 y T18 integradas en Windows

El gate técnico `gate_6b8ef1a4ca91` se cerró con los dos dictámenes favorables de Arquitectura y cero P0 o P1. DevOps integró ambas entregas en un solo merge `--no-ff` desde `windows/continuidad` en `13cbabf`. El SHA aprobado de T17 es ancestro del SHA aprobado de T18.

| Entrega | Rama y SHA aprobados | Dictamen | SHA del merge local |
|---|---|---|---|
| T17 · Bloques 4–6 del editor | `windows/ola5-t17-bloques-4-6` · `104e5607fe74af84cf6d49de2fb55e488dfc87f3` | Arquitecto, R2 · **APROBADO** (`task_1110dd212382`, despacho `ctx_97719fa2c732`) | `87fc095113ca528eb4a62aa436c23f026ee5bee6` |
| T18 · Bloques 7–9 del editor e historial de automatizaciones | `windows/ola5-t18-bloques-7-9` · `473f91f532984ba59c49bb9dd21c167e04cc6bde` | Arquitecto, R2 · **APROBADO** (`task_bb7f444b930d`, despacho `ctx_1a154b436a23`) | `87fc095113ca528eb4a62aa436c23f026ee5bee6` |

### Ajustes P2 y P3 pendientes de la Ola 5

| Entrega | Ajustes pendientes |
|---|---|
| T17 · P2 | Evitar que el foco vuelva al bloque con error de validación cuando cambien otros errores de campo en `editor.tsx:116-126`. Cubrir los avisos de medios de los bloques 4–5 con pruebas. |
| T17 · P3 | Mostrar un mensaje específico al pegar un día duplicado en `block-5.tsx`. Revisar el presupuesto orientativo de 400 líneas de la spec ante el tamaño del diff `70dfac6..104e560` (+688/−35). |
| T18 · P3 | Acotar la carga del historial de cupos desde 1970 en `automatizaciones/page.tsx` y usar `settings.timezone` donde se fija `America/Lima`. Resolver el importe que queda vacío al limpiar el campo en `block-7.tsx:56`. |
| Documentación · P3 | Documentar la escritura parcial de `embedUrl` y `notesKeepInMind` en `docs/specs/009-cms-gestion-programas/api.md`. |

Al cierre de T17 y T18, T19 seguía bloqueada por P4.

### Evidencia local del 5 de diciembre de 2026

Validación del merge en Windows con Node `v24.22.1` y npm `11.19.1`.

| Comando | Resultado |
|---|---|
| `git merge --no-ff windows/ola5-t18-bloques-7-9` | Código `0`. Merge sin conflictos. |
| `git diff --exit-code 473f91f HEAD -- 'src/app/admin/programas/[id]' src/app/admin/automatizaciones` | Código `0`. Ambas rutas coinciden con el SHA aprobado. |
| `Entorno.ps1 -Accion Check -Worktree (Get-Location).Path` | Código `0`. ESLint, TypeScript y Knip correctos. jscpd detectó 0 clones. Vitest `5.1.2` pasó 521 pruebas en 35 archivos. |
| `Entorno.ps1 -Accion Build -Worktree (Get-Location).Path` | Código `0`. Next.js `16.4.6` con Turbopack compiló, validó TypeScript y generó 10 de 10 páginas. El build incluyó `/admin/automatizaciones` y `/admin/programas/[id]`. |
| `graphify update .` | Código `0`. Grafo de 1288 nodos, 2922 aristas y 84 comunidades. Graphify omitió seis archivos SQL por falta de `tree_sitter_sql`. |

## Specs 003 y 004 · Parte 1 · Ola 1 integrada en Windows

El Board cerró el gate técnico `gate_b09025468932` (decisión `msg_90290e3eb327`). DevOps aplicó cuatro merges `--no-ff` sin conflictos en `windows/continuidad` desde `e2297f99aa39d19b502b34808654b6dea111030c`. La publicación corresponde a P4.

| Entrega | Rama y SHA aprobados | Aprobación | SHA del merge local |
|---|---|---|---|
| Specs 003 y 004 · Parte 1 | `windows/spec003-004-minimas` · `ac70e9486c854448417165fec58c1bff5c5881f2` | Aprobación del Board registrada por Arquitectura | `5014a2fb797fb61b1fbbc2bc7252b7aa7301d149` |
| 003 T2 · Tokens de color público | `windows/spec003-t2-tokens` · `4b2d66448a8b57fae6a1764dee3c40ca3802e33b` | Arquitecto, R1 · **APROBADO** (`task_6ba5e2190c93`) | `48a7e1b82e5c0a07ef52ff1948d5a87d71614935` |
| 003 T3 · Formatos reutilizables | `windows/spec003-t3-format` · `4b8f62e7a86cd924c6bd2d6f2badbe3d3b775a95` | Arquitecto, R1 · **APROBADO** (`task_790fc6c339a1`) | `eee049df0d46142aa8415679123fb051259e7894` |
| 004 T2 · Vídeos embebidos | `windows/spec004-t2-embed` · `47d16f574779a154a13e9c8fe63b1b5ad20da336` | Auditor, R2 · **APROBADO** (`task_14db911dc6a1`) | `a227108eff079e10450f39b5b5ca57e1882eba19` |

### Evidencia local del 5 de diciembre de 2026

Validación de `a227108` en Windows con Node `v24.22.1` y npm `11.19.1`.

| Comando | Resultado |
|---|---|
| `git diff --exit-code` por entrega | Código `0` en las cuatro comparaciones. Los archivos de ambas specs y los archivos de código y pruebas de T2/T3/T2 coinciden con sus SHA aprobados. |
| `Entorno.ps1 -Accion Check -Worktree (Get-Location).Path` · primer intento | Código `1`. ESLint, TypeScript y Knip pasaron. jscpd detectó 0 clones. Vitest `5.1.2` pasó las 582 pruebas, con 36 de 37 archivos aprobados. El `afterAll` de `scripts/admin-create.test.ts` agotó el límite de 10 000 ms. |
| `Entorno.ps1 -Accion Check -Worktree (Get-Location).Path` · segundo intento | Código `1`. Antes de arrancar, PostgreSQL informó 0 sesiones en la base de pruebas y las bases temporales de `admin-create`. ESLint, TypeScript y Knip pasaron. jscpd detectó 0 clones. Vitest pasó 581 de 582 pruebas en 36 de 37 archivos. La prueba de rollback de la migración `0004` en `src/db/schema.test.ts:229` agotó el límite de 30 000 ms. |
| `Entorno.ps1 -Accion Build -Worktree (Get-Location).Path` | Código `0`. Next.js `16.4.6` con Turbopack compiló, validó TypeScript y generó 10 de 10 páginas. |
| `graphify update .` | Código `0`. Grafo de código de 1361 nodos, 3064 aristas y 93 comunidades. Graphify omitió seis archivos SQL por falta de `tree_sitter_sql` y no extrajo símbolos de los dos archivos de pruebas nuevos. |

`scripts/admin-create.test.ts`, `src/db/schema.test.ts` y las migraciones coinciden con el SHA base `e2297f9`. Queda pendiente un Check completo en verde antes de P4.

## Specs 003 y 004 · Parte 1 · Ola 2 integrada en Windows

El Board cerró el gate técnico `gate_d4b4abbad1b4`. DevOps aplicó tres merges `--no-ff` sin conflictos en `windows/continuidad` desde `03140fd24301cfd5131d6787c8f94622a2e1376d`. El Arquitecto aprobó las tres entregas con notas y registró 0 hallazgos P0 o P1.

| Entrega | Rama y SHA aprobados | Revisión | SHA del merge local |
|---|---|---|---|
| 003 T4 · ProgramCard | `windows/spec003-card` · `ec4c2d8f13595fc88eb215155dadd9f68a4cfe33` | `task_d34f2a054ea8` | `3503bd0c058ffd87f33b28ba3211f468235f722b` |
| 004 T3 · DeparturesCalendar | `windows/spec004-t3-calendar` · `b3f91a62485013ca4e036c149e0508a78ecff45f` | `task_e7009f486c74` | `6b85b594654a58feab6a8c13477274a0fbf94982` |
| 004 T4 · ProgramActionBar y VisualResource | `windows/spec004-t4-actions` · `6186dcbbbe5b23b25eb7781e9e2e419aeedb7f5e` | `task_82894bcdccd9` | `0eecbb1df2eb864249bb5f863bdb6f09125589e9` |

### Evidencia local del 5 de diciembre de 2026

Validación de `0eecbb1` en Windows con Node `v24.22.1` y npm `11.19.1`.

| Comando | Resultado |
|---|---|
| `git diff --exit-code` por entrega | Código `0` en las tres comparaciones. Los archivos integrados coinciden con sus SHA aprobados. |
| `Entorno.ps1 -Accion Check -PostgresDesechable -Worktree (Get-Location).Path` | Código `0`. ESLint, TypeScript y Knip pasaron. jscpd detectó 0 clones. Vitest `5.1.2` pasó 623 pruebas en 41 archivos en 95,62 s. La instancia desechable se apagó correctamente. |
| `Entorno.ps1 -Accion Build -Worktree (Get-Location).Path` | Código `0`. Next.js `16.4.6` con Turbopack compiló, validó TypeScript y generó 10 de 10 páginas. |
| `graphify update .` | Código `0`. Grafo de 1403 nodos, 3174 aristas y 90 comunidades. Graphify omitió seis archivos SQL por falta de `tree_sitter_sql` y no extrajo símbolos de `visual-resource.test.tsx`. |

### Ajustes de revisión

| Destino | Entrega | Hallazgo |
|---|---|---|
| Spec 005 · P2 aplazado | 003 T4 | `program-card.tsx:35–45`: el marcador se ve detrás de una imagen transparente. Aplazado por decisión del Orquestador. |
| Ajustes de 003 · P2 | 003 T4 | `program-card.tsx:118,120`: los enlaces usan `<a>` donde corresponde `next/link`. |
| [Resuelto](#ajustes-p2-integrados-en-windows) · P2 | 004 T4 | `action-bar.tsx:82–87`: usar una sola nota «Disponible próximamente» y referenciarla con `aria-describedby`. |
| [Resuelto](#ajustes-p2-integrados-en-windows) · P2 | 004 T4 | `action-bar.test.tsx:16–87`: comprobar Escape y el retorno de foco. |
| Backlog · P3 | 003 T4 | `program-card.tsx:37`: aplicar `aria-hidden` de forma condicional. |
| Backlog · P3 | 004 T3 | `departures-calendar.tsx:98`: usar `bg-web-surface` en el estado vacío. |
| Backlog · P3 | 004 T3 | `departures-calendar.test.tsx:11–23`: cubrir `pricePrevious: null`. |
| Backlog · P3 | 004 T4 | `action-bar.tsx:92–106`: el panel desplaza «Compartir» a 768 px. |

## Specs 003 y 004 · Parte 1 integrada en Windows

El Board cerró el gate técnico `gate_e6167d6ee124`. DevOps integró 004 T5 en `windows/continuidad` desde `e28a147230dfe47f7a084a22d609bdeba7d37085` con `git merge --no-ff`.

| Ola | Entrega | SHA aprobado | Dictamen | SHA del merge local |
|---|---|---|---|---|
| 1 | Specs 003 y 004 · Parte 1 | `ac70e9486c854448417165fec58c1bff5c5881f2` | Aprobación del Board registrada por Arquitectura | `5014a2fb797fb61b1fbbc2bc7252b7aa7301d149` |
| 1 | 003 T2 · Tokens de color público | `4b2d66448a8b57fae6a1764dee3c40ca3802e33b` | Arquitecto, R1 · **APROBADO** (`task_6ba5e2190c93`) | `48a7e1b82e5c0a07ef52ff1948d5a87d71614935` |
| 1 | 003 T3 · Formatos reutilizables | `4b8f62e7a86cd924c6bd2d6f2badbe3d3b775a95` | Arquitecto, R1 · **APROBADO** (`task_790fc6c339a1`) | `eee049df0d46142aa8415679123fb051259e7894` |
| 1 | 004 T2 · Vídeos embebidos | `47d16f574779a154a13e9c8fe63b1b5ad20da336` | Auditor, R2 · **APROBADO** (`task_14db911dc6a1`) | `a227108eff079e10450f39b5b5ca57e1882eba19` |
| 2 | 003 T4 · ProgramCard | `ec4c2d8f13595fc88eb215155dadd9f68a4cfe33` | Arquitecto · **APROBADO CON NOTAS** (`task_d34f2a054ea8`) | `3503bd0c058ffd87f33b28ba3211f468235f722b` |
| 2 | 004 T3 · DeparturesCalendar | `b3f91a62485013ca4e036c149e0508a78ecff45f` | Arquitecto · **APROBADO CON NOTAS** (`task_e7009f486c74`) | `6b85b594654a58feab6a8c13477274a0fbf94982` |
| 2 | 004 T4 · ProgramActionBar y VisualResource | `6186dcbbbe5b23b25eb7781e9e2e419aeedb7f5e` | Arquitecto · **APROBADO CON NOTAS** (`task_82894bcdccd9`) | `0eecbb1df2eb864249bb5f863bdb6f09125589e9` |
| 3 | 004 T5 · ProgramDetail | `0d61eb610f66f361181edfdaa503b8bba25a7731` | Arquitecto · **APROBADO CON NOTAS** (`task_5c6c8e612e16`) | `a55305145111cee0fcc1982273e8d633e3394f4f` |

### Evidencia local del 5 de diciembre de 2026

Validación de `a553051` en Windows con Node `v24.22.1` y npm `11.19.1`.

| Comando | Resultado |
|---|---|
| `git diff --exit-code 0d61eb6 a553051` | Código `0`. El árbol del merge coincide con el SHA aprobado de 004 T5. |
| `Entorno.ps1 -Accion Check -PostgresDesechable -Worktree (Get-Location).Path` | Código `0`. ESLint, TypeScript y Knip pasaron. jscpd detectó 0 clones. Vitest `5.1.2` pasó 629 pruebas en 42 archivos en 108,46 s. La instancia desechable se apagó correctamente. |
| `Entorno.ps1 -Accion Build -Worktree (Get-Location).Path` | Código `0`. Next.js `16.4.6` con Turbopack compiló, validó TypeScript y generó 10 de 10 páginas. |
| `graphify update .` | Código `0`. El grafo de código quedó con 1423 nodos, 3254 aristas y 97 comunidades. Graphify omitió seis archivos SQL por falta de `tree_sitter_sql`. |

P4 de la spec 009 quedó cumplido con la integración local de las specs 003 y 004 Parte 1. Esta integración desbloqueó T19.

### Ajustes de revisión de 004 T5

| Nivel | Hallazgo | Destino |
|---|---|---|
| P2 | `program-detail.tsx:91` y `program-detail-sections.tsx:16`. `VisualResource` solicita el preload de `heroImage` antes de las imágenes reales (RNF-08). | [Resuelto](#ajustes-p2-integrados-en-windows) |
| P2 | Las capturas `detalle-{360,768,1280}.png` omiten las secciones 3–8 y queda pendiente confirmar `[FIG]`. | [Cierre de las capturas en T19](#spec-009--ola-5--t19-integrada-en-windows). |
| P3 | `program-detail-sections.tsx:23,31`. Revisar el uso de `border-collapse`. | Backlog |
| P3 | `program-detail.tsx:90`. Usar `figure` para el recurso visual. | Backlog |

## Spec 009 · Ola 5 · T19 integrada en Windows

El Board cerró el gate técnico `gate_08aec14973dd` para integrar T19 localmente. Arquitectura emitió **APROBADO CON NOTAS** en ronda 1 (`task_0f11ee73060a`, despacho `ctx_6f1d24ceaa5d`), con 0 P0, 0 P1, 3 P2 y 2 P3.

| Entrega | Rama y SHA aprobados | SHA del merge en `windows/continuidad` |
|---|---|---|
| T19 · Vista previa | `windows/ola5-t19-vista-previa` · `c5179baed336db560d5248ece7bc7833f40c004e` | `a9943793af26ba1af8602037a308dd23dbcac002` |

### Evidencia local del 5 de diciembre de 2026

Validación en Windows con Node `v24.22.1` y npm `11.19.1`.

| Comando | Resultado |
|---|---|
| `git merge --no-ff windows/ola5-t19-vista-previa` | Código `0`. Merge sin conflictos desde `4b5a2c6d1592a3393a3c0b82165f1ea795fa5e5d`. |
| `git diff --exit-code c5179ba a994379` | Código `0`. El árbol del merge coincide con el SHA aprobado. |
| `Entorno.ps1 -Accion Check -PostgresDesechable -Worktree (Get-Location).Path` | Código `0`. ESLint, TypeScript y Knip pasaron. jscpd detectó 0 clones. Vitest `5.1.2` pasó 633 pruebas en 43 archivos en 109,95 s. PostgreSQL desechable se apagó correctamente. |
| `Entorno.ps1 -Accion Build -Worktree (Get-Location).Path` | Código `0`. Next.js `16.4.6` con Turbopack compiló, validó TypeScript y generó 11 de 11 páginas. Incluyó `/admin/programas/[id]/vista-previa`. |

### Ajustes de revisión de T19

| Nivel | Hallazgo | Destino |
|---|---|---|
| P2 | A la pestaña inactiva de `vista-previa/page.tsx:19` le faltan `bg-cms-surface text-cms-ink`. | [Resuelto](#ajustes-p2-integrados-en-windows) |
| P2 | `vista-previa/page.tsx:22,60–68` omite «Solo lectura» para el rol Marketing. | [Resuelto](#ajustes-p2-integrados-en-windows) |
| P2 | Faltan aserciones para el enlace «Vista previa» de `_editor/editor.tsx:202–204`, y para las salidas vacías y «Copiar enlace» desactivado en `vista-previa/page.test.tsx:41–83`. | [Resuelto](#ajustes-p2-integrados-en-windows) |
| P3 | Al `h1` de `vista-previa/page.tsx:54` le faltan `text-xl font-semibold`. | Backlog |
| P3 | Los encabezados saltan de `h1` a `h3` en modo card en `vista-previa/page.tsx:58,72`. | Backlog |

El cotejo visual de T19 a 360, 768 y 1280 px cerró el P2 de 004 T5 sobre las capturas de las secciones 3–8. `[FIG]` sigue sin confirmar en Figma.

La publicación de T19 en `develop` requiere una autorización aparte.

## Ajustes P2 integrados en Windows

El Board cerró el gate técnico `gate_ea476f62a532`. Arquitectura emitió **APROBADO CON NOTAS** en ronda 1 (`task_e7969d006f15`, despacho `ctx_db8b0205491e`), con 0 P0, 0 P1, 0 P2 y 1 P3. DevOps integró los ajustes en `windows/continuidad` desde `c1e972a66702f57358c17d503e1c77bc7b58bdeb`.

| Rama y SHA aprobados | SHA del merge local |
|---|---|
| `windows/ajustes-p2-003-004-t19` · `4c6eed376ed0410d22c83a3d8d4c4c9c5bc63137` | `0c03ab6575c3fea4858a56b43c70c27eefa3c98a` |

### Evidencia local del 5 de diciembre de 2026

Validación en Windows con Node `v24.22.1` y npm `11.19.1`.

| Comando | Resultado |
|---|---|
| `git merge --no-ff 4c6eed3` y `git diff --exit-code 4c6eed3 0c03ab6` | Ambos con código `0`. El merge se aplicó sin conflictos y su árbol coincide con el SHA aprobado. |
| `Entorno.ps1 -Accion Check -PostgresDesechable -Worktree (Get-Location).Path` | Código `0`. ESLint, TypeScript y Knip pasaron. jscpd detectó 0 clones. Vitest `5.1.2` pasó 636 pruebas en 43 archivos en 175,76 s. PostgreSQL desechable se apagó correctamente. |
| `Entorno.ps1 -Accion Build -Worktree (Get-Location).Path` | Código `0`. Next.js `16.4.6` con Turbopack compiló, validó TypeScript y generó 11 de 11 páginas. Incluyó `/admin/programas/[id]/vista-previa`. |

### Backlog

| Nivel | Entrega | Hallazgo |
|---|---|---|
| P3 | 004 T5 | En `program-detail.test.tsx:26–27`, usar URLs distintas para `heroImage` y `gallery`, y comprobar que el preload se aplica solo a `heroImage`. |

## Specs 003 y 004 · Parte 2 · Ola 1 integrada en Windows

El Board cerró el gate técnico `gate_162875f67093` con 0 P0 y 0 P1 sobre los SHA aprobados. DevOps integró las cuatro entregas en este orden, con `git merge --no-ff` en `windows/continuidad` desde `14ff2c18f564ab728fa2747dec6974863c6b4960`.

| Entrega | Rama y SHA aprobados | Dictamen | SHA del merge local |
|---|---|---|---|
| Specs 003 y 004 · Parte 2 | `windows/spec003-004-parte2` · `c6583811329d7b4e99eb1d3cdd75cc7ca5a062fd` | Specs aprobadas por el Board | `0a036eac88a70dd9077a940f1c92b801a2bfd5ea` |
| 003 T6 · Invalidación de caché pública | `windows/p2-003-t6-cache` · `ddf869e4dd3112fe87856722731d4987922d705f` | Auditor, R2 · **APROBADO** (`task_79d85c77e3f2`) | `697f9e9af82c7e6b7bc3c4f3aec6977dad8791c7` |
| 003 T7 · Capa de datos del catálogo público | `windows/p2-003-t7-catalogo` · `a368f50ac2f4ab9a89a8ed313fbc8ca24c688995` | Auditor, R2 · **APROBADO** (`task_a46cd0c12752`). El gate `gate_8211108a8a04` autorizó 695 líneas en cuatro archivos. | `e7664408e4a83c3d5cfb34d1ea888ddccfcbf13f` |
| 004 T7 · Enlaces internos de `ProgramCard` | `windows/p2-004-t7-card-link` · `1438cf81d8ba40e4bcbc4f8a6cc507e4a30ef281` | Arquitecto, R1 · **APROBADO** (`task_cef9014b42df`) | `5ffa38c4ba4f86c79cfaae5dddd73bf991d01f05` |

### Evidencia local del 5 de diciembre de 2026

Validación de `5ffa38c` en Windows con Node `v24.22.1` y npm `11.19.1`.

| Comando | Resultado |
|---|---|
| `git merge --no-ff` | Código `0` en los cuatro merges. `docs/roadmap.md` conservó la spec 009 como hecha y las entradas de 003 y 004 Parte 2 en la fusión automática. |
| `git -c core.whitespace=cr-at-eol diff --check 14ff2c1 5ffa38c` | Código `0`. La comprobación predeterminada señaló los finales CRLF presentes en los archivos aprobados `public-catalog.ts` y `public-catalog.test.ts`. |
| `Entorno.ps1 -Accion Check -PostgresDesechable -Worktree (Get-Location).Path` | Código `0`. ESLint, TypeScript y Knip pasaron. jscpd detectó 0 clones. Vitest `5.1.2` pasó 703 pruebas en 45 archivos en 144,17 s. PostgreSQL desechable se detuvo correctamente. |
| `Entorno.ps1 -Accion Build -Worktree (Get-Location).Path` | Código `0`. Next.js `16.4.6` con Turbopack compiló, validó TypeScript y generó 11 de 11 páginas. |

### Ajustes P2/P3

004 T7 resolvió el P2 de 003 T4 sobre los enlaces internos de `ProgramCard` con `next/link`. Los tres dictámenes finales de la ola quedaron sin hallazgos P2/P3.

## Spec 005 · Ola 1 integrada en Windows

El Board cerró el gate técnico `gate_6daa2f4ec921` con 0 P0 y 0 P1 sobre los SHA aprobados. DevOps integró las cinco entregas en este orden con `git merge --no-ff` en `windows/continuidad` desde `f75f2d703d8c0271dd6254b21ed78a60036aa18a`.

| Entrega | Rama y SHA aprobados | Dictamen | SHA del merge local |
|---|---|---|---|
| 005 T1 · Spec y ADR-006 | `windows/spec005-medios` · `5ba667a4234033c91fb0e1e2fef93578f3d7ea76` | Arquitecto · **APROBADO CON NOTAS** (`task_02df11a6c4d0`), con la enmienda `gate_b000dc81575d` registrada en el cierre del gate técnico | `b4759315a6ebe97188ff208a3328db6f1708178b` |
| 005 T3 · Esquema de medios y migración `0005` | `windows/s005-t3-schema` · `ace473e809f876a9f3c18cce86230b81c5702cb7` | Auditor, R2 · **APROBADO CON NOTAS** (`task_e8ad6fe5cc05`) | `e20408839469ece0c3c7412469d5ede1222162c3` |
| 005 T4 · Validación de medios | `windows/s005-t4-validate` · `7296034feaed62cedf85512892ec064da0334fa9` | Auditor · P1 de IPv6 cerrado (`task_550c655ae8dd`), **APROBADO** en el gate técnico | `1a7664e1ffbfbf8dfa27a9be0b3725b049f1d404` |
| 005 T4 · Extracción HTML de Mega Blog | `windows/s005-t4-blog` · `421d8ff0acccb7fae388566c908428f1b3e09ed3` | Auditor · **APROBADO** (`task_50a4e23aa91d`) | `f4648293e77a03a716a154c801309e27250ceb54` |
| 005 T4 · Reglas de banners | `windows/s005-t4-reglas` · `fe4816f7bbc9bf4c7c59af2b6dd5bf117ed1b861` | Auditor · Sin P0/P1 en reglas (`task_31944ec3358e`), **APROBADO** en el gate técnico | `f7935b51391b025c74d05f0a377aa8fce5923e6c` |

El Orquestador difirió T2 (`windows/s005-t2-deps` · `a435470b18ddd64ae140df59bd07262b5b9877d8`, **APROBADO** por Auditor en `task_a444b23af542`) para integrarla con T5 en la Ola 2. Knip detectaría tres dependencias sin uso hasta T5.

### Evidencia local del 6 de diciembre de 2026

Validación de `f7935b5` en Windows con Node `v24.22.1` y npm `11.19.1`.

| Comando | Resultado |
|---|---|
| `git merge --no-ff` | Los cinco merges quedaron registrados. El único conflicto fue en `docs/roadmap.md`. Se conservaron todas las filas y la entrada 005 se alineó con la enmienda de Mega Blog por HTML. |
| `git -c core.whitespace=cr-at-eol diff --check f75f2d7 f7935b5` | Código `0`. Los archivos de cada entrega coinciden con su SHA aprobado. |
| `Entorno.ps1 -Accion Check -PostgresDesechable -Worktree (Get-Location).Path` | Código `0`. Pasaron ESLint, TypeScript y Knip. jscpd detectó 0 clones. Vitest `5.1.2` pasó 750 pruebas en 48 archivos en 278,52 s. PostgreSQL desechable se apagó correctamente. |
| `Entorno.ps1 -Accion Build -Worktree (Get-Location).Path` | Código `0`. Next.js `16.4.6` con Turbopack compiló en 3,7 s, validó TypeScript y generó 11 de 11 páginas. |

### Ajustes P2/P3

| Nivel | Entrega | Hallazgo |
|---|---|---|
| P2 | 005 T1 | En `docs/specs/005-medios-promocion/ux.md:16,98`, UX-8 menciona una galería mixta en el detalle. La galería admite solo imágenes y el vídeo del programa va en el recurso visual. |
| P2 | 005 T3 | En `docs/specs/005-medios-promocion/spec.md:92`, aclarar que el SHA-256 puede ser nulo en vídeos R2 según el flujo de T5 descrito en la línea 119. |

Los dictámenes de la ola no registraron P3.

Después de aplicar `0005`, cualquier reversión de `0004` requiere revertir primero `0005`. T5 y T8 definen los límites de bytes y píxeles retirados de `src/lib/media/validate.ts`.

## Specs 003 y 004 · Parte 2 · Ola 2 integrada en Windows

El Orquestador cerró el gate técnico `gate_161830912080` con 0 P0 y 0 P1 tras la decisión del Board sobre R20 y la revisión de su enmienda. DevOps integró las tres entregas en este orden con `git merge --no-ff` en `windows/continuidad` desde `db95dec56911944a283ce98c01c6b17126283a45`, que ya incluía la Ola 1 de la spec 005.

| Entrega | Rama y SHA aprobados | Dictamen | SHA del merge local |
|---|---|---|---|
| 003 T8 · `PublicShell` y `CatalogFilters` | `windows/p2-003-t8-shell` · `4ad79f89271c2fc42539bdc49bc7827677dbb7b8` | Arquitecto, R1 · **APROBADO CON NOTAS** (`task_74be8656cd60`) | `7d437baad882b06da880909945295067fc1e8e53` |
| 004 T8 · Cargador de detalle público y configuración de agencia | `windows/p2-004-t8-detalle` · `43b5158710086daa3d86f1afa56e162be5d63106` | **APROBADO** por decisión del Board en `gate_4b5e881ac3e9`, opción (a), con la enmienda `a6fd2c1`. El Auditor cerró en R2 los P1 de R17 y del límite de 60 s (`task_0f5f88aa940b`). | `0520a57fcc20244a40e76b8a9931825ec3d749f3` |
| 004 · Enmienda de R20 | `windows/p2-004-r20` · `a6fd2c18acc1f9f3265a092f676df2cd7a021124` | Ruta corta del Arquitecto (`task_265eb72ea32b`), revisada por el Orquestador. Cierra el P1 contractual de R20 y permite la caché en cargadores internos sin anidación. | `026e2eb48d2af753bea16e636ccee7a183097cc6` |

### Evidencia local del 6 de diciembre de 2026

Validación de `026e2eb` en Windows con Node `v24.22.1` y npm `11.19.1`.

| Comando | Resultado |
|---|---|
| `git merge --no-ff` | Código `0` en los tres merges. La fusión automática de `docs/roadmap.md` conservó todas las filas y añadió la enmienda de R20. |
| `git -c core.whitespace=cr-at-eol diff --check db95dec 026e2eb` | Código `0`. Los archivos de entrega coinciden con sus SHA aprobados y el único cambio en el roadmap es la nueva fila de ruta corta. |
| `Entorno.ps1 -Accion Check -PostgresDesechable -Worktree (Get-Location).Path` | Código `0`. Pasaron ESLint, TypeScript y Knip. jscpd detectó 0 clones. Vitest `5.1.2` pasó 803 pruebas en 51 archivos en 220,56 s. PostgreSQL desechable se apagó correctamente. |
| `Entorno.ps1 -Accion Build -Worktree (Get-Location).Path` | Código `0`. Next.js `16.4.6` con Turbopack compiló en 1455 ms, validó TypeScript y generó 11 de 11 páginas. |
| `graphify update .` | Código `0`. La extracción AST incorporó `PublicShell`, `CatalogFilters` y `getPublishedProgramDetail`. Graphify avisó que omitió siete archivos SQL por falta del analizador y que `site-shell.test.tsx` no produjo símbolos. |

### Ajustes P2/P3

Los dictámenes de la ola no registraron P2. Los dos P3 de 003 T8 pasan al backlog.

| Nivel | Archivo | Hallazgo |
|---|---|---|
| P3 | `src/components/programs/catalog-filters.test.tsx:1` | Ampliar la cobertura de envío, navegación, Escape, estado pendiente y facetas vacías. |
| P3 | `src/components/programs/catalog-filters.tsx:132` | Añadir relleno vertical a los chips que ocupan varias líneas a 360 px. |

La integración local deja disponibles las entregas para 003 T9 y 004 T9. QA de T9 comprobará el comportamiento visual a 360, 768 y 1280 px.

## Specs 003 y 004 · Parte 2 · Ola 3 integrada en Windows

El Orquestador cerró el gate técnico `gate_26ce5ee62aa9` con 0 P0 y 0 P1 en los SHA aprobados. DevOps integró las tres entregas en este orden con `git merge --no-ff` en `windows/continuidad` desde `b666cd97a909fc6766dd156e223c21a78e233a01`.

| Entrega | Rama y SHA aprobados | Dictamen | SHA del merge local |
|---|---|---|---|
| 003 T9 · Portada del catálogo público con listado, búsqueda, filtros y estados de carga, vacío y error | `windows/p2-003-t9-portada` · `d0bcd9113d2bc2364b482266f362c0962aff78d3` | Arquitecto, ronda 1 · **APROBADO** (`task_311370a0f683`) | `1a58d563a3227d7611e000842b6b54386cc3ab4d` |
| 004 T9a · Ficha pública, foco de UX-9 y reintento de UX-10 | `windows/p2-004-t9-ruta` · `5961de56fcb44cb571d583f577068cdf095bba4b` | Arquitecto, ronda 2 · **APROBADO** (`task_7c85fd6d4559`). Cerró el P1 de desplazamiento al entrar sin fragmento (`task_a3ac21d7f011`). | `1a597770f1795788a0b9fd9604a74a4302a0e661` |
| 004 T9b · HTTP 404 de programas no disponibles | `windows/p2-004-t9-404` · `e6c30a0155acc152c3e69f91c49d587cec1e5f21` | Auditor, ronda extra autorizada por el Board · **APROBADO** (`task_616b58ebfccd`). La ronda 1 detectó P1 de HTML inicial y caché (`task_0ed27007b3b8`). La ronda 2 comprobó la corrección del HTML y escaló el P1 de caché con `--hostname` (`task_aa3354e93900`). | `585458c2ece7c86d6c0d28c1c1c7a67cc3eecfba` |

### Decisiones del Board

- `task_dbcd25a9d93c`. El Board encargó al Arquitecto definir el 404 de R16. La enmienda `35c2eb5` documentó el proxy para GET y HEAD en `/programas/:codigo`, el sondeo de disponibilidad por loopback al Route Handler con caché y la reescritura a `/programas/no-disponible`.
- `task_3056b263e14c`. El Board dividió T9 en T9a (Frontend, revisión del Arquitecto) y T9b (Backend, revisión del Auditor) para mantener ambas entregas dentro del perfil M. La enmienda quedó en `39c8e4f`. El commit base `4f1821c` ya estaba incluido tras el merge de T9a.
- `task_7c6f9c5a0834`. El Board autorizó una ronda extra limitada al P1 de R20/RNF-07. En Next.js 16.4.6, el arranque con `--hostname` convierte la reescritura en externa. La respuesta 404 conserva `Cache-Control` con `no-store` mediante la configuración del destino.

### Evidencia local del 6 de diciembre de 2026

Validación de `585458c` en Windows con Node `v24.22.1` y npm `11.19.1`.

| Comando | Resultado |
|---|---|
| `git merge --no-ff` | Código `0` en los tres merges, sin conflictos. Los cambios de cada entrega coinciden con los SHA aprobados. |
| `git -c core.whitespace=cr-at-eol diff --check b666cd9 585458c` | Código `0`. |
| `Entorno.ps1 -Accion Check -PostgresDesechable -Worktree (Get-Location).Path` | Código `0`. Pasaron ESLint, TypeScript y Knip. jscpd detectó 0 clones. Vitest `5.1.2` pasó 852 pruebas en 56 archivos en 128,58 s. PostgreSQL desechable se apagó correctamente. |
| `Entorno.ps1 -Accion Build -Worktree (Get-Location).Path` | Código `0`. Next.js `16.4.6` con Turbopack compiló en 3,2 s, validó TypeScript y generó 13 de 13 páginas. `/` y `/programas/[codigo]` quedaron con prerenderizado parcial. |

| Ruta | GET / HEAD en `next start --port 3048` | GET / HEAD en `next start --port 3049 --hostname 127.0.0.1` |
|---|---|---|
| `/` | 200 / 200 | 200 / 200 |
| `/programas/abc` | 404 / 404 con `no-store` | 404 / 404 con `no-store` |
| `/admin` | 307 / 307 a `/admin/login` | 307 / 307 a `/admin/login` |

### QA pendiente

QA verificará en el build integrado la portada y la ficha a 360, 768 y 1280 px, la navegación por teclado, el foco y desplazamiento de UX-9, el reintento de UX-10 y la vista de programa no disponible.

## Spec 005 · Ola 2 integrada en Windows

El gate técnico `gate_0205bbd2c7de` quedó resuelto con 0 P0 y 0 P1 en los cuatro SHA revisados. DevOps integró T6 y luego T7 con `git merge --no-ff` en `windows/continuidad`, desde `adeae69ced2c8adc2a683cb6ee22b9de49157f30`. T6 ya incluía los merges de T2 y T5.

| Entrega | Rama y SHA aprobados | Dictamen | SHA del merge local |
|---|---|---|---|
| 005 T2 · Dependencias y configuración de imágenes | `windows/s005-t2-deps` · `a435470b18ddd64ae140df59bd07262b5b9877d8` | Auditor, ronda extra autorizada por el Board · **APROBADO** (`task_a444b23af542`) | `a3ff9f0fade0348c39188d16303ed1d7592abe73` |
| 005 T5 · Almacenamiento R2 y optimización de imágenes | `windows/s005-t5-storage` · `9366e478c4eafd6674956ab5e28129de941a8c9c` | Auditor, ronda 2 · **APROBADO** (`task_c5196410ef31`) | `edce81a00d866048f62a22bcf742712edfe445c6` |
| 005 T6 · Cargadores de medios de programa | `windows/s005-t6-program-media` · `e88662d6d117688ced2acca0406a8ef5fe05b13f` | Auditor, ronda 2 · **APROBADO** (`task_872b48a6b59c`) | `ab58653e37ac1f4cbb0d50992c308da998fde35e` |
| 005 T7 · Imágenes adaptables de tarjeta y detalle | `windows/s005-t7-card` · `ef0da98d191ebffb6d8aa313ceb9943804643351` | Arquitecto, ronda 1 · **APROBADO CON NOTAS** (`task_1b3b58052654`) | `2946225dedf6951cf01d158d7e39ffb660bc1fc2` |

### Evidencia local del 6 de diciembre de 2026

Validación de `2946225` en Windows con Node `v24.22.1` y npm `11.19.1`.

| Comando | Resultado |
|---|---|
| `git merge --no-ff` | Código `0` en los dos merges, sin conflictos. El árbol del merge de T6 coincide con `e88662d` y los cinco archivos de T7 coinciden con `ef0da98`. |
| `git -c core.whitespace=cr-at-eol diff --check adeae69 2946225` | Código `0`. |
| `npm ci` | Código `0`, 456 paquetes instalados y un aviso de vulnerabilidad baja. El `package-lock.json` en disco conservó el blob de T2 `81dfeda22b5a6ac90a0ac4fcafb2809ab3abf4d6`. |
| `Entorno.ps1 -Accion Check -PostgresDesechable -Worktree (Get-Location).Path` | Código `0`. Pasaron ESLint, TypeScript y Knip. jscpd detectó 0 clones. Vitest `5.1.2` pasó 937 pruebas en 61 archivos en 508,52 s. PostgreSQL desechable se apagó correctamente. |
| `Entorno.ps1 -Accion Build` | Código `0`. Next.js `16.4.6` con Turbopack compiló en 3,9 s, validó TypeScript y generó 13 de 13 páginas. `/` y `/programas/[codigo]` quedaron con prerenderizado parcial. |

### Ajustes P2 y backlog

| Nivel | Entrega | Hallazgo |
|---|---|---|
| P2 | 005 T7 | El collage de Experiencias de pasajeros debe usar una columna a 360 px, según `ux.md §3`. |
| P2 | 005 T1 | Alinear UX-8 con el flujo de detalle. La galería admite imágenes y el vídeo se muestra en el recurso visual. |
| P2 | 005 T3 | Aclarar en `spec.md:92` que el SHA-256 puede ser nulo en los vídeos R2. |
| P3 | 005 T7 | Añadir al backlog la exclusión de `?` en la regex de rutas locales de `ProgramCard`. |

### Pendientes de las olas siguientes

- T8 debe enviar `If-None-Match: *`, `Content-Type` y `Content-Length` en el PUT de vídeo.
- El CORS del bucket R2 debe permitir PUT con `content-type` e `if-none-match` desde `APP_ORIGIN`. El cliente debe poder recibir y tolerar la respuesta `412`.
- T8 debe comprobar `program_media.write` antes de acceder a la base de datos.
- Las páginas públicas deben filtrar por programas publicados y vigentes al usar `getProgramMedia`.

## Spec 005 · Ola 3 integrada en Windows

El Board cerró el gate técnico con 0 P0 y 0 P1 en las tres entregas. DevOps integró T8, T9 y T10 en ese orden con `git merge --no-ff` en `windows/continuidad` desde `62df7fb93aa6c1432a5fcb504e8e92a9eeca4671`.

| Entrega | Rama y SHA aprobados | Dictamen | SHA del merge local |
|---|---|---|---|
| 005 T8 · Medios | `windows/s005-t8-assets` · `146d41e1296b125a00b3dd1f973137fb4978a123` | Auditor, ronda 2 de verificación de la implementación · **APROBADO CON NOTAS** (`task_f8dbe414b572`) | `f4f106ebbb4c3c4c912b6e3d82dc9efeabba5771` |
| 005 T9 · Banners | `windows/s005-t9-banners` · `7839c970aa87f405d4463124fbf1d97ae5007039` | Auditor, ronda 2 (`task_f07a318d4a08`) · **APROBADO CON NOTAS** tras la decisión del Board (`task_b9ef3fed2527`) | `9b2a2c1d43947b4eadbafa9fe48dd91b91ca1158` |
| 005 T10 · Mega Blog | `windows/s005-t10-blog` · `cd8e53dd74749f00caec8b88165542e00688a947` | Auditor, verificación extra autorizada por el Board · **APROBADO** (`task_791bf2296854`) | `ad7df965174aa229d2e2bfbbf80fea01e2ec8219` |

### Decisiones del Board

- **T8.** Excepción de hasta 520 líneas frente a `62df7fb` para la primera corrección (`task_1d0c7ce8614e`). El Board encargó al Arquitecto el diseño `cb460db` para el borrado y la confirmación de vídeo (`task_70cdc0dc46a1`). Aprobó 320 líneas para implementarlo (`task_52b511bcae4f`) y amplió el tope a 340 frente a `cb460db`, con `drizzle/meta/*` fuera del cómputo, para corregir el 404 de `GetObject` y documentar el huérfano como P2 (`task_f31b8d02cb13`). El Auditor verificó 338 de 340 líneas.
- **T9.** Excepción de hasta 420 líneas frente a `62df7fb`, con 419 en `7839c97` (`task_859a6204a399`). Tras la ronda 2, el Board reclasificó de P1 a P3 el hallazgo de los años 0000–0099 (`task_b9ef3fed2527`).
- **T10.** El Board aprobó la verificación extra del P0 de reutilización de sockets y elevó el tope de 510 a 530 líneas frente a `62df7fb` (`task_740d81e0a1c7`, `task_cad55646f9c9`). El Auditor verificó 529 de 530 líneas.

### Evidencia local del 6 de diciembre de 2026

Validación de `ad7df96` en Windows con Node `v24.22.1` y npm `11.19.1`.

| Comando | Resultado |
|---|---|
| `git merge --no-ff` | Tres merges en el orden previsto. El único conflicto fue el historial de `api.md` entre T8 y T9. Se conservaron los contratos de borrado y confirmación de vídeo, los contratos de banners y las tres entradas del historial. Los demás archivos coinciden con sus entregas aprobadas. |
| `git -c core.whitespace=cr-at-eol diff --check 62df7fb ad7df96` | Código `0`. |
| `git diff 62df7fb -- package-lock.json` y diff de las migraciones 0000–0005 | Sin diferencias. Se añadieron `0006_media_video_uploads.sql` y su snapshot y se actualizó `_journal.json`. |
| `npm ci` | Código `0`, 456 paquetes instalados. npm informó una vulnerabilidad de severidad baja y avisos sobre los scripts de instalación de `esbuild`. El hash del lockfile siguió siendo `81dfeda22b5a6ac90a0ac4fcafb2809ab3abf4d6`. |
| `Entorno.ps1 -Accion Check -PostgresDesechable -Worktree (Get-Location).Path` | Código `0`. Pasaron ESLint, TypeScript y Knip. jscpd detectó 0 clones. Vitest `5.1.2` pasó 1021 pruebas en 67 archivos en 179,64 s. PostgreSQL desechable se apagó correctamente. |
| `Entorno.ps1 -Accion Build` | Código `0`. Next.js `16.4.6` con Turbopack compiló en 2,5 s, validó TypeScript y generó 14 de 14 páginas. |
| `Entorno.ps1 -Accion Migrar` | Código `0`. La base local tenía pendientes la tabla y el índice de 0006. Tras migrar, se verificaron `media_video_uploads`, `media_video_uploads_expires_at_idx` y el registro de 0006 en `drizzle.__drizzle_migrations`. |

### Ajustes P2 y backlog

| Nivel | Entrega | Hallazgo |
|---|---|---|
| P2 | 005 T8 | Tras rechazar un vídeo, una nueva subida dentro de los 300 s de vigencia del PUT firmado puede dejar un objeto huérfano en R2. Va al issue de ajustes de la 005. [Contrato de API](specs/005-medios-promocion/api.md#borrado-de-medios-y-confirmación-de-vídeo) |
| P2 | 005 T9 | Añadir un desempate estable al ordenar banners con el mismo `position`. Va al issue de ajustes de la 005. |
| P3 | 005 T9 | Añadir al backlog los años 0000–0099 en `countdownEndsAt` e `isDate` (`startsOn` y `endsOn`). |
| P3 | 005 T10 | Añadir al backlog la duplicación de `mediaEnv` con `assets.ts`. |

### Pendientes de las olas siguientes

- T13 debe barrer los objetos de R2 sin fila en `media_assets`, incluidos los huérfanos de vídeo y los registrados como `media_r2_delete_orphan`.
- Aplicar la migración 0006 en `develop` y `production` al publicar.
- El CORS del bucket R2 debe permitir PUT con `content-type` e `if-none-match` desde `APP_ORIGIN`. El cliente debe poder recibir y tolerar la respuesta `412`.
- Las páginas públicas deben filtrar por programas publicados y vigentes al usar `getProgramMedia`.

## Spec 005 · Ola 4 integrada en Windows

El Board autorizó integrar la Ola 4 el 6 de diciembre de 2026 tras la aprobación de T12. DevOps integró T11, T12 y T13 en ese orden con `git merge --no-ff` en `windows/continuidad` desde `a91dc214ae893bc25df6ed84016e4f8e9aed7b6e`. Las tres entregas cerraron su revisión con 0 P0 y 0 P1.

| Entrega | Rama y SHA aprobados | Dictamen | SHA del merge local |
|---|---|---|---|
| 005 T11 · Componentes de promoción | `windows/s005-t11-promo` · `84c662244691d97ccf4edd65a371e9f621642993` | Arquitecto, ronda 1 · **APROBADO CON NOTAS** (`task_f761511041cf`) | `90b3b3044771476c1d7f51f2e3503df532d313c4` |
| 005 T12 · Sección de Mega Blog | `windows/s005-t12-blog-section` · `c775eed64654a5b49b8cbc341526c3a608379f2e` | Arquitecto, ronda 1 · **APROBADO CON NOTAS** (`task_1fc65937c734`) | `9d576cadef7b85d4c6fbd89c10b038fbc815b4ba` |
| 005 T13 · Operación en fase local | `windows/s005-t13-ops` · `0b568cde3dabf03c31d99adbf6aaa795c670ab46` | Auditor, ronda 1 · **APROBADO** (`task_0114f472680b`) | `68767d4bfb07fedd4aea6bb9a5b054fa3197931f` |

### Decisión del Board

El Board acotó T13 a una fase local (`task_cd40767f43de`). La ejecución de los cron y la verificación con buckets reales se reservan para una fase posterior en `develop`, sujeta a autorización del Board.

### Evidencia local del 6 de diciembre de 2026

Validación de `68767d4` en Windows con Node `v24.22.1` y npm `11.19.1`.

| Comando | Resultado |
|---|---|
| `git merge-tree --write-tree` y `git merge --no-ff` | Tres merges con código `0` y sin conflictos. Se verificaron los SHA antes de cada merge, los padres de cada commit y la coincidencia de su árbol con `merge-tree`. |
| `git -c core.whitespace=cr-at-eol diff --check a91dc21 68767d4` | Código `0`. El diff de `package-lock.json` y las migraciones quedó vacío frente a `a91dc21`. |
| `npm ci` | Código `0`, 456 paquetes instalados. npm informó una vulnerabilidad baja y avisos de scripts de instalación de `esbuild`. El lockfile conservó el blob `81dfeda22b5a6ac90a0ac4fcafb2809ab3abf4d6`. |
| `Entorno.ps1 -Accion Check -PostgresDesechable -Worktree (Get-Location).Path` | Código `0`. Pasaron ESLint, TypeScript y Knip. jscpd detectó 0 clones. Vitest `5.1.2` pasó 1036 pruebas en 69 archivos en 197,69 s. PostgreSQL desechable se apagó correctamente. |
| `Entorno.ps1 -Accion Build` | Código `0`. Next.js `16.4.6` con Turbopack compiló en 2,9 s, validó TypeScript y generó 14 de 14 páginas. |

### Backlog P3

| Entrega | Hallazgo |
|---|---|
| 005 T11 | La regex de ruta relativa está repetida y admite caracteres de control ASCII. Reutilizar `safeLinkUrl`. |
| 005 T11 | El bucle de Tab del popup debe incluir `video[controls]` cuando no hay `linkUrl`. |
| 005 T11 | Revisar `px-2` en «Ver promoción». |
| 005 T12 | `vista-previa/page.test.tsx:82` deja `passengerPhotos` vacío y no comprueba que `vista-previa/page.tsx:77` lo reenvíe a `ProgramDetail`. |

### Evidencia de T13 en `develop` del 7 de diciembre de 2026

El Board autorizó la publicación en `develop` (`task_f593090428ae`). El push avanzó de `28be6f8` a `96775bcbe84d9e66fa5d1363b762f984eaa5352d` tras confirmar la preflight de R2. El despliegue web `2c0c6765-aaeb-4080-8ebf-0b8e71a6cc3d` aplicó las migraciones 0005 y 0006. Las rutas `/api/health` y `/` devolvieron `200`, y `/` respondió sin `Set-Cookie`.

Mega Blog sincronizó seis artículos a las 03:09 UTC y devolvió `status=skipped items=0` a las 03:14 UTC con su comando habitual. La usuaria confirmó la entrega por correo de `Deployment.crashed`. [Publicación](ops/runbook.md#evidencia-de-la-publicación-005-en-develop) · [Cron de Mega Blog](ops/runbook.md#evidencia-del-cron-y-de-la-guarda-en-develop)

Por decisión del Board, la copia diaria de medios y la prueba de restauración quedaron sin activar. La biblioteca de contenido de Marketing ya respalda las fotos y los vídeos. Antes de recibir esa decisión, el ensayo de `media-backup` detectó seis objetos y una única copia manual guardó los seis. Se retiró el horario y se conservó el servicio. El informe de solo lectura devolvió `media_orphans count=6`, todos correspondientes a miniaturas de Mega Blog. [Backup de medios](ops/runbook.md#evidencia-de-copia-informe-y-restauración-en-develop)

#### Corrección del P1 de R2_ENDPOINT

La verificación confirmó que la web y `sync-mega-blog` usan el mismo endpoint raíz de R2. El despliegue web posterior al cambio alcanzó `SUCCESS` y ambas rutas devolvieron `200`. A las 04:21 UTC, el cron forzado registró `status=ok items=6`. R2 confirmó las seis miniaturas bajo `develop/mega-blog/` y el informe de huérfanos devolvió únicamente las seis claves antiguas con el prefijo del bucket. Se conservaron esos objetos y se restableció el horario habitual de Mega Blog a las 05:15 UTC. [Evidencia de la corrección](ops/runbook.md#corrección-de-r2_endpoint-en-develop)

El 7 de diciembre de 2026 se borraron las seis miniaturas huérfanas de Mega Blog en R2 `develop`. Las seis vigentes devolvieron `HEAD 200`, el informe registró `media_orphans count=0` y `media-backup` quedó en `--dry-run` sin horario. [Evidencia de la limpieza](ops/runbook.md#limpieza-de-miniaturas-huérfanas-en-develop)

### Pendientes para cerrar la spec 005

- Aplicar la migración 0006 en `production` cuando corresponda.
- Comprobar la respuesta `412` de R2 en el cliente.
- Publicar y verificar el [montaje del §11](#spec-005--montaje-público-y-retirada-de-la-vista-previa), ya integrado en Windows.
- Cerrar el issue de ajustes P2 de la spec 005.

## Spec 005 · Ajustes P2 integrados

Integración local del 7 de diciembre de 2026 en `windows/continuidad` desde `5eae8eb`.

| Rama | SHA aprobado | Veredicto | Commit de integración |
|---|---|---|---|
| `windows/ajustes005-frontend` | `51081624d373eb5962b9d91b931dcfae104a2866` | **APROBADO** · Arquitecto | `9614cd2` |
| `windows/ajustes005-backend` | `66d934a9a3a3d6a861338c0a7787e158e42e1c37` | **APROBADO** · Auditor, ronda 2 | `9614cd2` |
| `windows/ajustes005-spec` | `b35dac1952b1bed7e6c60f9168e1c859979f80eb` | **APROBADO** | `9614cd2` |
| `windows/ajustes005-ops` | `c8e336d758c00b99bb1d030b34cf730ce181d8a9` | **APROBADO** | `9614cd2` |

### Evidencia local

| Comando | Resultado |
|---|---|
| `git merge-tree --write-tree`, `git merge --no-ff` y `git diff --check 5eae8eb 9614cd2` | Código `0`. El merge de las cuatro ramas coincide con el árbol simulado y conserva el lockfile y las migraciones. |
| `npm run check` con `TEST_DATABASE_URL` | Código `1` en base e integración. Pasaron ESLint, TypeScript, jscpd y Knip. Vitest repitió las diez pruebas fallidas de `admin-create`, `retire-departures` y `sync-mega-blog`. Los timeouts de hooks bajaron de 13 a 8 y todos los de la integración ya aparecían en la base. Pasaron 1026 de 1036 pruebas en la base y 1044 de 1054 en la integración. |
| `npm test -- --no-file-parallelism` sobre las 23 suites que usan `TEST_DATABASE_URL` | Código `1`. Pasaron 20 suites y 498 de 508 pruebas. Se repitieron los diez fallos de los scripts y no hubo timeouts de hooks. |
| `npm run build` | Código `0`. Next.js `16.4.6` validó TypeScript y generó 14 de 14 páginas. |
| `graphify update .` | Código `0`. El grafo de código quedó en 2044 nodos y 5206 aristas. Graphify informó que ocho archivos SQL quedaron fuera por falta de `tree_sitter_sql`. |

## Spec 005 · Montaje público y retirada de la vista previa

El 7 de diciembre de 2026, DevOps integró la cadena aprobada en `windows/continuidad` desde `eb05e9398c0effcf467ead42c651063d00811e8d`. El merge `a6ca657edbcad5f8100e544cabaa7bdc7d462d28` coincide con el árbol simulado y quedó sin conflictos.

| Rama | SHA aprobado | Revisión |
|---|---|---|
| `windows/montaje-backend` | `b129e8543a4bca14d013ce45da71e8318a136b6b` | Auditor, ronda 2 · **APROBADO** |
| `windows/montaje-frontend` | `de2f0cbded2d7f99591871a677fb3b031ec7e605` | Arquitecto · **APROBADO CON NOTAS** |
| `windows/montaje-retirada` | `92bee3e0c8daa63d2c621f5c87d8893d3b091af2` | Auditor · **APROBADO CON NOTAS** |

| Comando | Resultado |
|---|---|
| `git merge-tree --write-tree`, `git merge --no-ff` y `git diff --check` | Código `0`. El diff de migraciones y lockfile frente a `develop` (`a3e360b`) quedó vacío. |
| `npm ci` y `next typegen` | Código `0`. Tras reinstalar las dependencias del lockfile y regenerar los tipos de Next.js, desaparecieron los errores de tipos de la ruta retirada y del mock de `page.test.tsx` del listado CMS. |
| `npm run check` con el PostgreSQL local | Código `1`. Pasaron ESLint, TypeScript, jscpd (0 clones) y Knip. Vitest pasó 1055 de 1065 pruebas. Fallaron las mismas diez pruebas de `admin-create` (7), `retire-departures` (2) y `sync-mega-blog` (1) que en la base. Hubo 16 timeouts de hooks frente a 13 en la base. |
| `npm run build` | Código `0`. Next.js `16.4.6` compiló y generó las 13 páginas previstas. El manifiesto ya no lista `/admin/programas/[id]/vista-previa`. |
| `graphify update .` | Código `0`. El grafo quedó en 2076 nodos y 5269 aristas. Se verificó que ya no contiene `previewProgram` ni la ruta retirada. Ocho archivos SQL quedaron fuera por falta de `tree_sitter_sql`. |
| `Entorno.ps1 -Accion Check -PostgresDesechable -Worktree (Get-Location).Path` | Código `0`. Pasaron ESLint, TypeScript, jscpd y Knip. Vitest pasó las 1065 pruebas en 68 archivos, incluidas las suites afectadas por el entorno local. PostgreSQL se apagó correctamente. |


## Spec 013 · Ola 1 integrada

Integración del 7 de diciembre de 2026 en `windows/continuidad`, desde `3d21cdee89afb3f0bba84319baf9052d528ed756`.

| Tarea | Rama | SHA aprobado | Merge |
|---|---|---|---|
| T1a · Esquema y migración 0007 | `windows/s013-t1a` | `0406bda` | `f10ca09` |
| T1b · Fin de día y banners sin recorte | `windows/s013-t1b` | `10de207` | `9e65e9b` |
| T2 · Tokens de la home e Inter | `windows/s013-t2` | `ace5c2c` | `342fe57` |

Punto de restauración anterior a la migración. El cron `034bf46f-2c7b-4e8c-887d-305684a86109` de `postgres-backup` registró `backup_ok` el 7 de diciembre de 2026 a las 08:00:06 UTC. Objeto `develop/20261207T080002Z-XXGikBbk.dump`, SHA-256 `822932701eb41437643977b751727c5323850e1afc6e47a38543baabd84cfd2e`.

| Verificación | Resultado |
|---|---|
| `npm ci` (Node 24.22.1) | Código `0`. El lockfile coincide con la base. |
| `Entorno.ps1 -Accion Check -PostgresDesechable` (PostgreSQL 18.7) | Código `0`. ESLint, TypeScript, jscpd (0 clones) y Knip pasaron. Vitest pasó 1086 pruebas en 68 archivos. |
| `npm run db:migrate` y `npm run build` (otro PostgreSQL 18.7 desechable) | Ambos con código `0`. La consulta a Drizzle encontró un registro para la 0007 con el hash esperado, la tabla `banner_slides` y la columna `banners.countdown_enabled`. Next.js prerenderizó 13 páginas. |
| `graphify update .` | Código `0`. El grafo quedó en 2123 nodos y 5445 aristas. La consulta encontró `endOfDayIn` y `bannerSlides`. Nueve archivos SQL quedaron fuera por falta de `tree_sitter_sql`. |

Siguiente paso de la spec tras verificar la publicación en `develop`: Ola 2 (T3a, T3b y T4).
