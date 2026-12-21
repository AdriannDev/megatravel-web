# Spec 027 · Varias personas trabajando a la vez en una salida de Operaciones

Estado: aprobada por el responsable el 2026-12-21 (opción «Por registro») · Un PR. Operaciones solo escritorio (1280 y 1440 px).

## Objetivo

Hasta cuatro personas de Reservas pueden trabajar a la vez en la misma salida: registrar reservas y separaciones, añadir pasajeros, notas, adjuntos, plazos y movimientos de cupo. Hoy cada alta exige la versión de toda la salida (ADR-005). Cuando otra persona guarda algo en esa salida, el siguiente guardado recibe «Otra persona cambió esta salida», el formulario se cierra y se pierde lo escrito.

## Requisitos

| Id | Requisito | Aceptación |
|---|---|---|
| **R1** | Altas sin versión compartida | Registrar una reserva o una separación, añadir un pasajero a una reserva, una nota, un adjunto, un plazo o un movimiento de cupo no exige la versión de la salida ni la de su operación. Las altas sobre una misma salida se ordenan con el bloqueo de fila que ya existe (`lockOperation`) y todas se guardan. |
| **R2** | Cupo comprobado al guardar | El cupo disponible (vigente − vendidos − separados) se calcula dentro de la transacción, después del bloqueo. Si no alcanza, nada se guarda y el formulario sigue abierto, con lo escrito y con el mensaje «Solo quedan N cupos en esta salida» («Solo queda 1 cupo en esta salida» con uno y «No quedan cupos en esta salida» con cero; D2). Nunca se vende ni se separa por encima del cupo vigente. |
| **R3** | Ediciones por registro | Editar o anular una reserva, una separación, un pasajero o un plazo exige solo la versión de ese registro. Un cambio en otra reserva, pasajero o plazo de la misma salida no provoca conflicto. |
| **R4** | Datos compartidos protegidos | Los datos generales de la salida (cupo total, estado operativo, datos de la operación y cierre del plazo aéreo) conservan la versión de la operación o de la salida, como hoy. |
| **R5** | Conflicto sin perder lo escrito | Si dos personas editan el mismo registro, la segunda recibe el aviso «Otra persona cambió esta reserva» (o «este pasajero», «este plazo», «esta salida»), el formulario sigue abierto con lo que escribió y se marcan los campos que la otra persona cambió. Puede volver a guardar, y entonces se aplican sus valores sobre la versión actual, o cancelar. Lo mismo vale para el mensaje de cupo de R2. |
| **R6** | Pantalla al día | Tras cada guardado, propio o rechazado, la salida muestra los datos actuales (cupos, reservas, notas, adjuntos y plazos) sin recargar la página a mano. |
| **R7** | Sin cambios de permisos ni auditoría | Cada alta y cada edición conserva sus permisos y queda en la auditoría con su autor, como hoy. La versión de la salida sigue subiendo cuando cambia su cupo, para la web pública y la caché. |

## Pruebas obligatorias

- Cuatro altas concurrentes de reservas sobre la misma salida, cada una iniciada con la misma versión leída: con cupo para las cuatro, se guardan las cuatro. Con cupo para tres, se guardan tres y la cuarta recibe «No quedan cupos en esta salida».
- Una nota, un adjunto, un plazo y un movimiento de cupo guardados mientras otra persona registra una reserva en la misma salida: se guardan todos.
- Dos ediciones del mismo pasajero con la misma versión: la primera se guarda y la segunda da conflicto. Dos ediciones de pasajeros distintos de la misma salida: se guardan ambas.
- Un cambio de cupo total con una versión anterior de la operación sigue dando conflicto (R4).
- Interfaz: tras un conflicto o un rechazo por cupo, el editor de reservas sigue abierto con los valores escritos.

## No debe cambiar

- Las reglas de cupo, separaciones, documentos y anulaciones de las specs 025 y 026.
- El Panel de contenidos y sus versiones (ADR-005 sigue vigente para programas y salidas en el Panel).
- Permisos, roles, auditoría y la web pública.

## Decisiones

- **D1 (2026-12-21).** El responsable elige protección por registro frente a avisos de presencia en vivo o «el último guarda». Refina ADR-005 para las altas de Operaciones: se serializan con el bloqueo de fila y no comprueban la versión compartida. Sin dependencias ni migraciones.
- **D2 (2026-12-21).** El aviso de cupo concuerda en número: «No quedan cupos…», «Solo queda 1 cupo…» y «Solo quedan N cupos…».
