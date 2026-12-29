# Spec 023 · Importación del Word con el formato interno

Estado: aprobada por el responsable el 2026-12-16 · Amplía R4 de la [011](../011-importacion/spec.md). Mantiene el lector del [ADR-011](../../arquitectura/adr/ADR-011-importacion-word.md). Sin migraciones ni dependencias nuevas.

## Objetivo

Que el Word con el que Producto prepara cada programa rellene la ficha casi completa. Hoy solo se reconocen el código y el itinerario, porque los rótulos del documento real difieren de los previstos. La revisión y la selección por bloque antes de guardar se conservan.

## Requisitos

| Id | Requisito | Aceptación |
|---|---|---|
| **R1** | Secciones del documento | Reconoce los rótulos del formato interno con o sin dos puntos, tabulación, letra «I» inicial o mayúsculas: países, ciudades, salidas, «El viaje incluye», «El viaje no incluye», itinerario, tarifas especiales, visitas y excursiones, excursiones opcionales, hoteles previstos y requisitos. También admite «El precio incluye», «El precio no incluye», «Salida» y las variantes de «Hoteles» y «Destino» en las tablas (2026-12-29). Un rótulo sin el valor en la misma línea toma el párrafo siguiente. Los documentos que ya se leían se siguen leyendo igual. |
| **R2** | Datos generales | Código, título de la línea siguiente al código, días y noches de la cabecera, países y ciudades sin punto final. El título conserva los códigos entre paréntesis, por ejemplo «(SEL)». El destino queda vacío. |
| **R3** | Vuelo | Si «Incluye» ofrece un boleto aéreo desde el origen, propone «Vuelo incluido», la ruta, la ciudad de origen y la aerolínea del catálogo que se nombre. Los vuelos internos no cuentan. |
| **R4** | Duración distinta | Se usan los días de la cabecera. Si difieren de los días del itinerario o de la fecha de retorno, se avisa con ambos valores y se puede importar. |
| **R5** | Itinerario | Cada día lleva solo su texto. Termina en «Notas importantes», «Notas» o en la sección siguiente. Los rótulos repetidos dentro de las condiciones, como «Itinerario» u «Hoteles», no añaden contenido. Acepta «DAY» y el número pegado al título. Si un número de día se repite y el siguiente confirma el salto, lo corrige y avisa (2026-12-29). |
| **R6** | Tarifas | De la tabla de precios por fecha propone una tarifa por habitación con su importe más bajo: doble, triple, sencilla y niño con su rango de edad. «Doble / Triple» crea dos filas. Una habitación sin columna no se crea. Respeta las celdas combinadas y lee las tablas por categoría sin fechas. Si la tabla pone precio a cada hotel, propone una tarifa «Doble · hotel» por hotel con su importe más bajo (2026-12-29). |
| **R7** | Suplementos | Propone las diferencias de cada habitación frente a su tarifa más baja. Agrupa en una fila las habitaciones con la misma diferencia, con el formato «Hab. Doble/Triple» y el importe, de menor a mayor. Las filas de suplemento del documento se añaden con su nombre y su importe por habitación. Si hay diferencias por fecha, incluye la nota de que los suplementos se suman en algunas fechas de salida. |
| **R8** | Notas de tarifas | Las aclaraciones al pie de la tabla pasan a «Ten en cuenta» de tarifas. |
| **R9** | Salidas | Cada fila con fecha propone una salida en borrador con su precio en doble. El documento no trae el cupo: la persona lo escribe al importar, uno para todas o por fecha, de 0 a 9999 (2026-12-28). Lo demás se completa en el Panel. Una fecha que ya existe en el programa no se duplica ni se modifica, y se indica si su precio difiere. |
| **R10** | Año de las salidas | La primera fecha toma el año de su próxima ocurrencia. Las demás siguen el orden de la tabla, y cuando una fecha es igual o anterior a la previa se pasa al año siguiente. La revisión muestra cada fecha con su año y avisa del cambio de año. Si la lista de salidas y la tabla no coinciden, manda la tabla y se avisa. |
| **R11** | Tours opcionales | Cada fila propone un tour con título, descripción y precio, incluidos los paquetes. Las fechas del título se conservan. Una fila con dos precios crea dos tours, y el texto que acompaña a un precio se añade a su título. Si el nombre ocupa varias filas de precio, se repite en cada una. La descripción es opcional (2026-12-29). |
| **R12** | Hoteles sin país | Importa ciudad, hotel y categoría sin exigir el país. Si la ciudad pertenece a un único país del catálogo, lo propone. Si no, queda vacío y se puede guardar así. El editor y el progreso señalan los hoteles sin país, y la ficha pública no muestra un hueco con texto erróneo. Los hoteles que solo aparecen en la tabla de precios se proponen si el documento no trae lista de hoteles, con aviso cuando falte la ciudad (2026-12-29). |
| **R13** | Requisitos y condiciones | Bloque aparte con los requisitos y los plazos de pago y cancelación. El texto legal general y la cobertura del seguro no se importan. |
| **R14** | Revisión | El diálogo muestra los bloques nuevos (suplementos, salidas, tours, requisitos y condiciones) con el mismo nivel de confianza, comparación y selección. Todos empiezan sin marcar. Funciona en un programa nuevo y en uno existente. |
| **R15** | Permisos | Tarifas, suplementos, hoteles y salidas respetan los permisos actuales de cada dato. Un rol sin permiso no recibe ni guarda esos bloques. |

## Decisiones

El precio en doble se importa como parte de la salida con `departures.write`. El permiso `rates.write` rige los bloques de tarifas, suplementos, notas de precio y hoteles.

## No debe cambiar

Esquema de base de datos, importaciones CSV salvo la escritura correcta de los nombres con apóstrofo en el título (por ejemplo, «Xi’an»), límites y seguridad de la lectura, documentos Word y PDF generados, promociones, medios y salidas ya creadas.

## Verificación

- Documento sintético con la estructura del formato interno y datos inventados, con expectativas por bloque. Cubre dos columnas o una para las fechas, «Doble / Triple», tabla sin triple ni niño, cambio de año y dos precios en un tour.
- Contraste privado con tres documentos reales fuera del repositorio. Solo se registran recuentos.
- CMS a 1280 y 1440 px, en programa nuevo y existente, con los roles Producto y Marketing.
- El responsable revisa las capturas antes del PR.
