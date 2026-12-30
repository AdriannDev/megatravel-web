# QA · Spec 028 · Dashboard de Operaciones con bloqueos y tarifa publicada

21 de diciembre de 2026 · `AdriannDev/028-dashboard-tarifa-publicada` · Código probado `fb11a23`. Build de producción de Next.js 16.4.6 con una instancia y PostgreSQL 18 local con datos sintéticos: 81 salidas (63 de bloqueo y 18 de tarifa publicada) con reservas y separaciones en ambos tipos. Escritorio a 1280 y 1440 px. [Spec](spec.md)

**Veredicto · APROBADO CON NOTAS** (P0 0 · P1 0 · P2 0 · P3 1).

| Nivel | Dónde | Observado | Propuesta |
| --- | --- | --- | --- |
| P3 | «Distribución de salidas» | El anillo usa el azul de estado «Disponibles», el mismo tono que identifica a los bloqueos en los demás gráficos. El texto aclara el tipo. | Backlog: valorar un tono neutro para los estados del anillo. |

## Criterios y evidencia

| Criterio | Resultado observado |
| --- | --- |
| R1 · Selector | «Tipo de salida» junto a «Mes de salida»; al elegir «Tarifa publicada» la URL pasa a `?tipo=tarifa_publicada`. `?tipo=xyz&ver=agencia` se comporta como «Todos». Con «Bloqueos», las cifras coinciden con el dashboard anterior sobre los mismos datos (pruebas de regresión). |
| R2 · Cifras sumables | Con «Todos»: vendidas 79 («Bloqueos 73 · Tarifa publicada 6»), separadas 27 (21 · 6), reservas activas 27 (25 · 2), pasajeros por revisar 79 (73 · 6). |
| R3 · Cupo por tipo | «Avance de ventas · Bloqueos» 9,7 % con «Tarifa publicada: 2,8 % (referencial)»; «Sillas disponibles · Bloqueos» 660 con «Tarifa publicada: 204 (referencial)». Nunca se suman. |
| R4 · Prioridades | Con «Todos» dicen «Solo bloqueos»; con «Tarifa publicada», «No aplica a tarifa publicada». |
| R5 · Venta por mes | Cuatro series con color y trama distintos (vendidas y disponibles de cada tipo) y leyenda por tipo. |
| R6 · Distribución | Respeta el selector; con «Todos», «81 salidas · Bloqueos 63 · Tarifa publicada 18» (D2). |
| R7 · Dimensiones | Barras apiladas por tipo y tabla con columnas de bloqueos, tarifa publicada (cupo referencial) y total. |
| R8 · Legible | Tonos `mt-blue` y `mt-orange-ink` (contraste 6,25 y 5,69 sobre blanco) con tramas; cada gráfico mantiene su resumen en texto. Sin desborde a 1280 ni 1440 px en los tres valores del selector. |

## Pruebas y sensores

| Comando | Resultado |
| --- | --- |
| `npx vitest run` sobre los 31 archivos que tocan o importan el código cambiado, con PostgreSQL 18 local | 536/536 |
| `npm run lint && npm run typecheck && npm run dup && npm run knip` | Código 0 |
| `npm run build` | Código 0 |
| Navegador, rol reservas | 13/13 comprobaciones |
