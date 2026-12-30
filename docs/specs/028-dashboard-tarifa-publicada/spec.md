# Spec 028 · Dashboard de Operaciones con bloqueos y tarifa publicada

Estado: aprobada por el responsable el 2026-12-21 · Un PR. Operaciones solo escritorio (1280 y 1440 px). Depende de 025, 026 y 029 (agencias y asesores del catálogo).

## Objetivo

Hoy el dashboard (`/admin/operaciones`) solo cuenta las salidas de **bloqueo**. Las de **tarifa publicada** también tienen reservas, separaciones y pasajeros, pero no aparecen. El responsable quiere una vista global en la que se distingan los dos tipos en cifras, gráficos y textos. El cupo de la tarifa publicada es **referencial**, así que no se mezcla con el cupo real de los bloqueos.

## Requisitos

| Id | Requisito | Aceptación |
|---|---|---|
| **R1** | Selector de tipo | Junto al filtro de mes: «Todos» (por defecto), «Bloqueos» y «Tarifa publicada». Va en la URL (`?tipo=todos\|bloqueo\|tarifa_publicada`) y se combina con `?mes=` y `?ver=`. Un valor desconocido equivale a «Todos». Con «Bloqueos», cada cifra, gráfico y tabla es idéntico al dashboard de hoy. |
| **R2** | Cifras sumables | «Sillas vendidas», «Sillas separadas», «Reservas activas» y «Pasajeros con documentos por revisar»: con «Todos» muestran la suma y debajo «Bloqueos X · Tarifa publicada Y». Con un tipo, solo ese tipo, y el texto de apoyo nombra el tipo. |
| **R3** | Cifras de cupo por tipo | «Avance de ventas» y «Sillas disponibles» nunca suman los dos tipos. Con «Todos», la cifra principal es la de bloqueos, con la etiqueta «Bloqueos», y debajo «Tarifa publicada: N». Con «Tarifa publicada», el texto de apoyo nombra el tipo. **Ajuste 2026-12-21:** los textos de Operaciones ya no usan la palabra «referencial»; las cifras siguen separadas. |
| **R4** | Prioridades solo de bloqueos | «Salidas prioritarias», «Sillas por gestionar» y «Prioridades comerciales» siguen calculándose solo sobre bloqueos, como hoy, y lo dicen en su texto («Solo bloqueos»). Con «Tarifa publicada» muestran «No aplica a tarifa publicada». |
| **R5** | Venta por mes | «Venta de sillas por mes de salida» distingue los dos tipos en cada mes: vendidas y disponibles de bloqueo, y vendidas y disponibles de tarifa publicada, con colores y leyenda distintos. El resumen en texto y el subtítulo nombran los tipos incluidos. |
| **R6** | Distribución | «Distribución de salidas» respeta el selector. Con «Todos», el resumen en texto da el total y el desglose por tipo. |
| **R7** | Sillas por dimensión | Aerolínea, Categoría, Zona, Asesor y Agencia: barras apiladas que distinguen bloqueo y tarifa publicada, y la tabla con columnas por tipo y total. Se conserva el corte de 10 primeros más «Otros», ordenado por el total. |
| **R8** | Legible y accesible | Los colores de los dos tipos salen de los tokens de `globals.css`, con contraste AA y se distinguen también sin color (leyenda y textos). Cada gráfico mantiene su resumen en texto. |

## Pruebas obligatorias

- Datos con bloqueos y tarifas publicadas en el mismo mes: los totales de R2 son la suma exacta y el desglose cuadra. Con «Bloqueos», todas las cifras coinciden con las del dashboard actual sobre los mismos datos.
- El cupo referencial nunca entra en «Avance de ventas» ni en «Sillas disponibles» de bloqueos.
- Salidas cerradas o anuladas se excluyen en ambos tipos, como hoy.
- `?tipo=` desconocido, combinado con `?mes=` y `?ver=`.
- Capturas a 1280 y 1440 px de los tres valores del selector.

## No debe cambiar

- La página de Ventas, el Consolidado, las alertas y sus reglas.
- Permisos: el dashboard lo ven los mismos roles.

## Decisiones

- **D1 (2026-12-21).** El responsable elige «Global con desglose» frente a solo un selector o dos secciones.
- **D2 (2026-12-21).** R6 prevalece sobre R1 en Distribución. «Todos» conserva los conteos actuales. «Bloqueos» y «Tarifa publicada» acotan esos conteos a su tipo. «Cerrados y anulados» permanece en la distribución descriptiva de cada vista. La exclusión de esos estados se aplica a las cifras de sillas y reservas. En R7, el gráfico muestra los 10 primeros y «Otros». La tabla muestra todos los grupos. Ambos se ordenan por vendidas más separadas de los tipos seleccionados.
