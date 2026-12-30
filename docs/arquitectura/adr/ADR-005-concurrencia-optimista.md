# ADR-005 · Concurrencia optimista en el contenido del CMS

- Estado: **aceptado** (Board, [MEG-66](/MEG/issues/MEG-66), 2026-12-01)
- Fecha: 2026-12-01 · Revisar en: spec 009 (editor), si los conflictos son frecuentes

## Decisión
RF-33 se cumple con **una columna `version`** (entero, empieza en 1) en `programs` y `departures`, **sin dependencias nuevas**:
- El editor recibe la `version` al leer y la devuelve al guardar.
- La escritura hace `UPDATE … SET …, version = version + 1 WHERE id = $1 AND version = $2`. Si afecta 0 filas, la acción devuelve `{ error: "conflict" }` y no escribe nada.
- Las tablas hijas del programa (tarifas, suplementos, bloques) se guardan en la misma transacción que sube la `version` del programa. Si hay conflicto, nada se guarda.
- El cambio de cupo, el estado y la revisión del cupo de una salida también suben la `version` de la salida.
- El proceso de retirada (ADR-004) sube la `version`, así que un editor abierto sobre una salida retirada recibe un conflicto.

Se descarta:
- **Bloqueo al abrir el editor:** deja bloqueos huérfanos si se cierra la pestaña y necesita caducidad y una forma de liberarlos.
- **`updated_at` como versión:** dos guardados en el mismo milisegundo o con relojes distintos colarían el segundo.
- **«El último gana»:** incumple RF-33.
- **Fusión campo a campo:** más código y más casos de error para un equipo de pocos editores.

## Motivo y trade-offs
- Es el patrón más simple que avisa del segundo guardado: una columna y una condición en el `WHERE`.
- **Coste:** quien pierde el conflicto debe recargar y repetir su cambio. La interfaz (009) le enseña que alguien guardó antes. Con pocos editores, los conflictos serán raros.
- **Coste:** un cambio de cupo desde la fuente externa entre la lectura y el guardado del editor también da conflicto. Es lo que pide RF-33: no pisar sin aviso.

## Impacto por agente
- **Backend:** añade `version` en T1 y la comprueba en todas las escrituras de T4 y T5. Tests con dos escrituras sobre la misma versión.
- **Frontend (009):** envía la `version` en cada guardado y muestra el conflicto con una opción de recargar.
- **DevOps:** nada. **Auditor:** revisa que ninguna escritura de programa o salida omita la condición de `version`.

## Refinamiento para Operaciones (2026-12-21, spec 027)

En Operaciones trabajan hasta cuatro personas a la vez en la misma salida. Las altas (reservas, separaciones, pasajeros, notas, adjuntos, plazos y movimientos de cupo) ya no comprueban la versión de la salida ni de su operación: se ordenan con el bloqueo de fila y el cupo se comprueba dentro de la transacción. Las ediciones comprueban la versión de su propio registro. Los datos generales de la salida y el Panel de contenidos siguen como arriba. [Spec 027](../../specs/027-concurrencia-operaciones/spec.md)

## Cómo revertir
Quitar la condición del `WHERE` (pasa a «el último gana») y, en una migración, la columna. No afecta a otros datos.

## Fuentes (consultadas el 2026-12-01)
- `docs/producto/requisitos.md`, RF-33.
- Spec 002: `docs/specs/002-modelo-contenido/spec.md` (R9 y §7).
