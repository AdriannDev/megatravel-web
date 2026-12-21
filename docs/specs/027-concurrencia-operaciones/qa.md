# QA · Spec 027 · Varias personas trabajando a la vez en una salida

21 de diciembre de 2026 · `AdriannDev/027-concurrencia-reservas` · Código probado `9508d09` (navegador y pruebas con base de datos) y `30b6151` (aviso de cupo, D2). Build de producción de Next.js 16.4.6 con una instancia y PostgreSQL 18 local con datos sintéticos. Escritorio a 1280 y 1440 px. [Spec](spec.md)

**Veredicto · APROBADO** (P0 0 · P1 0 · P2 0 · P3 0). El aviso «Solo quedan 1 cupos», visto en la revisión, se corrigió en `30b6151` (D2).

## Criterios y evidencia

| Criterio | Resultado observado |
| --- | --- |
| R1 · Altas sin versión compartida | Cuatro altas concurrentes con la misma versión leída: con cupo para cuatro se guardan las cuatro. Nota, adjunto, plazo y movimiento de cupo guardados mientras otra persona registra una reserva: se guardan todos. En navegador, dos notas añadidas a la vez por dos sesiones: ambas guardadas, sin avisos de conflicto. |
| R2 · Cupo al guardar | Con cupo para tres, se guardan tres y la cuarta recibe «No quedan cupos en esta salida». En navegador, salida de 4 cupos: Ana separa 3; Beto intenta 2 y recibe «Solo queda 1 cupo en esta salida» con el formulario abierto y «Agencia Sur» conservado; después guarda 1 y la salida muestra las dos separaciones. |
| R3 · Ediciones por registro | Dos ediciones del mismo pasajero con la misma versión: la segunda da conflicto. Pasajeros distintos de la misma salida: se guardan ambos. |
| R4 · Datos compartidos | Un cambio de cupo total con una versión anterior de la operación sigue dando conflicto. Los movimientos de origen Panel conservan la versión. |
| R5 · Conflicto sin perder lo escrito | Tras un conflicto o un rechazo por cupo, el editor de reservas sigue abierto con los valores escritos (pruebas de interfaz y navegador). |
| R6 · Pantalla al día | Tras guardar o tras un rechazo, la salida muestra cupos, separaciones y notas actuales sin recargar. |
| R7 · Permisos y auditoría | Sin cambios de permisos; cada alta queda auditada con su autor; la versión de la salida sube cuando cambia su cupo. |

## Pruebas y sensores

| Comando | Resultado |
| --- | --- |
| `npx vitest run` sobre los 65 archivos que tocan o importan el código cambiado, con PostgreSQL 18 (`9508d09`) | 1.158/1.158 |
| `npm test` con PostgreSQL 18 (`30b6151`) | 2.923 pasadas y 1 omitida, 167 archivos |
| `npm run lint && npm run typecheck && npm run dup && npm run knip` | Código 0, sin duplicados |
| `npm run build` | Código 0 |
| Navegador, dos sesiones del rol reservas | Todo correcto (cupo, formulario conservado, dos separaciones, dos notas simultáneas) |
