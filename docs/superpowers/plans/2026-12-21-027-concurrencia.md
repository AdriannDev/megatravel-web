# 027 · Concurrencia en reservas y operaciones

**Objetivo.** Permitir altas simultáneas en una salida y proteger las ediciones sobre el mismo registro.

**Arquitectura.** Drizzle serializa las altas con el bloqueo de la fila de la salida. Las escrituras compuestas validan las versiones de los registros que editan. Los editores React conservan los borradores en memoria y refrescan la ficha tras cada rechazo.

**Stack.** Next.js 16, React, TypeScript, Drizzle, PostgreSQL y Vitest.

**Spec y restricciones.** Implementar R1–R7 de la spec 027. Conservar permisos, auditoría, versiones públicas e invalidación de caché. Sin migraciones ni dependencias nuevas. Ejecutar las pruebas de integración en el PostgreSQL de pruebas.

**Foco de revisión.** El cupo debe calcularse dentro del bloqueo. Una edición compuesta debe validar cada registro modificado y revertirse por completo si alguno falla. El reintento debe usar la versión recién leída y conservar los cambios del operador.

## 1. Serializar altas y validar cupo (R1, R2, R7)

- [ ] Escribir las pruebas de cuatro reservas simultáneas con cupo cuatro y tres en `src/lib/operations/services.test.ts`. Leer la versión inicial desde cuatro conexiones antes de solicitar el bloqueo. Verificar filas persistidas, cupo, auditoría y el mensaje del rechazo.
- [ ] Probar una reserva en paralelo con una nota, un adjunto, un plazo y un movimiento en `src/lib/operations/attachments.test.ts`. Verificar los efectos de cada alta.
- [ ] Ejecutar las pruebas y confirmar el fallo esperado antes del cambio.
- [ ] Ajustar las altas en `src/lib/operations/{bookings,deadlines,notes,attachments,quota}.ts` y actualizar sus consumidores en las acciones, la ruta de adjuntos y la ficha. Repetir las pruebas de integración.
- [ ] Commit `fix(operations): serialize additive writes by departure`.

## 2. Limitar versiones al registro editado (R3, R4, R7)

- [ ] Probar ediciones concurrentes del mismo pasajero y de pasajeros distintos, alta de pasajero junto a edición de reserva, plazos independientes y un ajuste compartido con versión obsoleta. Usar `services.test.ts` y `composite.test.ts`.
- [ ] Ejecutar las pruebas y confirmar el fallo esperado antes del cambio.
- [ ] Ajustar `src/lib/operations/composite.ts` y los servicios de reservas y plazos. Aplicar cada versión al registro editado y conservar la validación de versiones en cambios compartidos y cierre aéreo.
- [ ] Repetir las pruebas de integración y de acciones.
- [ ] Commit `fix(operations): scope version checks to edited records`.

## 3. Conservar borradores y refrescar la ficha (R5, R6)

- [ ] Probar que el editor conserva borradores ante conflicto y falta de cupo, que marca diferencias tras recibir los datos recientes y que reintenta explícitamente con la versión actual.
- [ ] Ejecutar las pruebas de editores y confirmar el fallo esperado.
- [ ] Ajustar `src/app/admin/operaciones/_editors/` y los componentes de ficha bajo `salidas/[id]/[[...vista]]/_ficha/` para enviar campos modificados, conservar los valores iniciales y mostrar diferencias.
- [ ] Repetir las pruebas de interfaz y ejecutar lint, typecheck, dup y knip. Entregar resultados y SHAs al coordinador.
- [ ] Commit `fix(operations): preserve drafts on concurrent changes`.
