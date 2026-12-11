# ADR-008 · Almacenamiento privado para adjuntos de Operaciones

- Estado: **propuesto** (con la spec 016) · pendiente de aprobación del responsable
- Fecha: 2026-12-11 · Revisar en: spec 019 o si el volumen de adjuntos supera 5 GB

## Decisión
Guardar las imágenes de Operaciones (pasaportes, vouchers, documentos de pasajeros) en un **bucket R2 privado y separado** del de medios públicos, usando el `@aws-sdk/client-s3` y `@aws-sdk/s3-request-presigner` ya aprobados (ADR-001, ADR-006), sin dependencias nuevas:
- Subida desde el servidor (Server Action) tras validar tipo y tamaño y reescalar con `sharp` (ADR-006) a 1280 px JPEG.
- Lectura solo con **URL GET firmada de ≤ 300 s**, generada en el servidor para usuarios con `bookings.view`.
- Credenciales propias del bucket privado (variables `R2_PRIVATE_*`), distintas de las del bucket público.

## Motivo
- El diseño (§7) exige que los datos de pasajeros nunca estén en el bucket público, que hoy sirve objetos sin control de acceso (`src/lib/media/storage.ts`).
- Un prefijo dentro del bucket público no basta: el dominio público expone cualquier clave.
- Alternativa descartada: guardar las imágenes en PostgreSQL (`bytea`). Evita infraestructura nueva, pero hace crecer la BD de la única instancia y sus backups diarios con binarios.

## Coste
- Un bucket y un juego de credenciales más que administrar; el backup bajo demanda de medios (`ops/media-backup`) no lo cubre y se amplía en la spec 016 o se documenta como pendiente.

## Cómo revertir
Cambiar la implementación de `src/lib/operations/attachments.ts` (único punto de acceso) y migrar los objetos.
