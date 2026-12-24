# QA · Spec 020 · API de programas para terceros

18 de diciembre de 2026 · `AdriannDev/020-api-programas` · Código probado `7ba3105`. Build de producción de Next.js 16.4.6 con una instancia y PostgreSQL 18 local. Datos sintéticos: 300 programas públicos con 20 salidas cada uno, más un borrador, uno sin salidas, uno agotado y uno vencido. [Spec](spec.md) · [Contrato](api.md)

**Veredicto · APROBADO CON NOTAS** (P0 0 · P1 0 · P2 1 · P3 0).

| Nivel | Dónde | Observado | Propuesta |
| --- | --- | --- | --- |
| P2 | Instantánea compartida del catálogo, `todayIn` en `src/lib/content/time.ts`. Anterior a esta spec. | Con 300 programas, la primera solicitud tras caducar la caché de 60 s tarda entre 5,2 y 6,2 s. Las consultas terminan en unos 0,5 s. El resto es cálculo: cada renovación crea unos 12.260 `Intl.DateTimeFormat`. La web pública usa la misma instantánea. | Reutilizar el formateador por zona horaria. En una prueba con el mismo build, la renovación bajó de 5,8–6,0 s a 1,7–1,8 s. El archivo está fuera del alcance de la 020 y va en un cambio aparte. **Corregido el 19 de diciembre de 2026:** 12.260 llamadas a `todayIn` pasan de unos 2.550 ms a 130 ms, con 24.484 resultados iguales a los anteriores en nueve zonas horarias. |

## Criterios y evidencia

| Criterio | Resultado observado |
| --- | --- |
| R1 · Acceso | `401` con `WWW-Authenticate` sin clave, con clave errónea, malformada o `Basic`. `403` con `Origin`, sin cabeceras CORS. Los rechazos no consultan la base de datos. |
| R1 · Límites | 120 solicitudes válidas por ventana, compartidas entre las dos claves y las dos rutas, y 60 inválidas en un presupuesto aparte. Después, `429` con `Retry-After`. Al cumplirse el plazo se vuelve a atender. |
| R1 · Rotación y configuración | Con dos claves, ambas obtienen `200`. Al retirar la anterior, `401` para ella y `200` para la nueva. Con clave inválida u origen público no HTTPS, `503` en ambas rutas. |
| R2 · Listado | 50 filas por defecto. Recorrido de 300 programas en orden y sin repetir. Filtro inclusivo con zonas horarias equivalentes. `400` en 13 entradas inválidas y en un cursor usado con otro límite. `409 CATALOG_CHANGED` al continuar tras una retirada. |
| R3 · Detalle | Claves exactas en el detalle completo y en las diez secciones. `404` para borrador, sin salidas, agotado, vencido, inexistente y códigos con otro formato. Sin identificadores internos ni fotos de pasajeros. Canónica con el origen configurado. |
| R3 · Sincronización | Un programa retirado pasó a `404` a los 62,7 s y un pie de foto cambiado sin nueva marca de fecha produjo otro ETag a los 62,8 s, con sondeo cada 3 s y caché de 60 s. |
| R4 · Revalidación | `304` con el ETag débil, el fuerte, una lista y `*` en ambas rutas. Un programa no elegible da `404` aunque se envíe `If-None-Match`. `HEAD` aplica los mismos controles y `POST` no se admite. |
| R5 · Registros | 627 registros leídos campo a campo. Solo contienen plantilla de ruta, estado, duración y resultado. No aparecen claves, parámetros ni códigos MTPE. |
| API 002 | `GET /api/programas/<codigo>` conserva su respuesta pública. |

## Rendimiento (R5)

Cien solicitudes por ruta, un cliente, con los cargadores calientes. Tiempos medidos en el cliente local.

| Medida | Objetivo | Resultado |
| --- | --- | --- |
| Listado de 100 filas, p95 | ≤ 150 ms | 119,1 ms (mediana 60,2) |
| Listado de 100 filas, tamaño | ≤ 64 KiB | 23.855 bytes |
| Detalle completo, p95 | ≤ 250 ms | 125,1 ms (mediana 67,1) |
| Consultas en caliente | 0 | 0 en ambas rutas |
| Consultas adicionales del detalle en frío | ≤ 6 | 6 |
| Ráfaga de 100 solicitudes rechazadas, p95 | Informativo | 10,9 ms |
| Conciliación de 100 fichas distintas, p95 | Informativo | 141 ms |

## Pruebas y sensores

| Comprobación | Resultado |
| --- | --- |
| Vitest con base de datos: archivos nuevos, API 002 y catálogo público | 131 de 131 en 7 archivos |
| `lint`, `typecheck`, `dup`, `knip` y `build` | Código 0 |

## No verificado

- El entorno `develop` de Railway. Responderá `503` hasta configurar `NEXT_PUBLIC_SITE_URL` y `PROGRAMS_API_TOKEN`. Queda por comprobar allí el acceso por HTTPS y el drenaje de registros.
- La integración con el servidor real del consumidor.
