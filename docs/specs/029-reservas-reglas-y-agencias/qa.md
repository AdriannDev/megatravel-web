# QA · Spec 029 · Reglas de campos y listas de agencias y asesores

21 de diciembre de 2026 · `AdriannDev/029-reservas-reglas-agencias` · Código probado `840787c`. Build de producción de Next.js 16.4.6 con una instancia y PostgreSQL 18 local con datos sintéticos. Escritorio a 1280 y 1440 px. Develop y producción usan PostgreSQL 18.7, compatible con las funciones de la migración 0021. [Spec](spec.md)

**Veredicto · APROBADO CON NOTAS** (P0 0 · P1 0 · P2 0 · P3 1).

| Nivel | Dónde | Observado | Propuesta |
| --- | --- | --- | --- |
| P3 | Catálogos, pestañas «Agencias» y «Asesores» | No muestran el contador que tienen las demás pestañas; el número sí aparece dentro de la página. | Backlog: añadir el contador a las dos pestañas. |

## Criterios y evidencia

| Criterio | Resultado observado |
| --- | --- |
| R1 · Obligatorios | Al guardar una reserva vacía aparecen «Selecciona una agencia.», «Selecciona un asesor.», «Ingresa el N.º ID.», «Ingresa el nombre y apellido.» y «Selecciona el tipo de documento.», cada uno junto a su campo. La separación sigue pidiendo solo agencia y sillas. |
| R2 · Formatos | Pruebas de borde en formulario y servidor: N.º ID de 1 a 20 dígitos, DNI de 8, CE de 9 a 12 y pasaporte de 6 a 12 letras o números, nombres solo con letras. En navegador, «Juan Pérez 2» se rechaza. |
| R3 · Ayuda al escribir | En navegador, «12a3-4» en N.º ID queda «1234» y el DNI admite solo 8 dígitos. El foco va al primer campo con error y el diálogo no se cierra. |
| R4 · Servidor | Las acciones rechazan datos inválidos aunque no vengan del formulario (pruebas de acciones y servicios). |
| R5, R6 · Agencias | «  agencia   súr » ofrece «AGENCIA SUR» y no la opción de crear. Dos altas simultáneas de la misma agencia nueva dejan una sola fila (prueba con transacciones reales). |
| R7 · Asesores | «maría  lópez» ofrece «Crear asesor nuevo: MARÍA LÓPEZ»; al elegirla se crea, queda seleccionada y la reserva se guarda. |
| R8 · Catálogos | Con el rol administrador, unir «AGENCIA DEL NORTE» en «AGENCIA NORTE» muestra el aviso de traslado y la duplicada desaparece; «Asesores» lista «MARÍA LÓPEZ». Renombrar y unir quedan auditados. |
| R9 · Datos existentes | La migración 0021 unifica variantes, enlaza las reservas, conserva los textos originales y su reversión deja el esquema anterior (pruebas de migración). |
| R10 · Dashboard | La dimensión Agencia y Asesor agrupa por la lista con el nombre en mayúsculas; tras unir queda una sola fila. |

## Pruebas y sensores

| Comando | Resultado |
| --- | --- |
| `npx vitest run` sobre los 68 archivos que tocan o importan el código cambiado, con PostgreSQL 18 local | 1.334/1.335; el fallo de `schema.test.ts` (columnas nuevas no listadas) se corrigió en `840787c` y su repetición dio 109/109 |
| `npm run lint && npm run typecheck && npm run dup && npm run knip` | Código 0, sin duplicados |
| `npm run build` | Código 0 |
| Navegador (reservas y administrador) | 18/18 comprobaciones |
