# Spec 029 · Reglas de campos y listas de agencias y asesores en Reservas

Estado: aprobada por el responsable el 2026-12-21 · Un PR, sobre la 027. Operaciones solo escritorio (1280 y 1440 px).

## Objetivo

En el formulario de reservas casi todos los campos aceptan cualquier texto, y agencia y asesor son texto libre. Así se cuelan datos mal escritos y la misma agencia aparece varias veces en el dashboard («Agencia Sur», «AGENCIA SUR», «agencia sur»). El responsable quiere reglas por campo, más campos obligatorios y listas de agencias y asesores que crezcan sin duplicados.

## Requisitos

| Id | Requisito | Aceptación |
|---|---|---|
| **R1** | Obligatorios de la reserva | Para guardar una **reserva** (al crearla, editarla o completar una separación) son obligatorios: Agencia, Asesor, N.º ID y, por cada pasajero, Nombre y apellido, tipo de documento y número de documento. Debe haber al menos un pasajero. La **separación** sigue pidiendo solo agencia y sillas, como en la 025. |
| **R2** | Formato por campo | N.º ID: solo números, de 1 a 20 dígitos. DNI: exactamente 8 dígitos. Carnet de extranjería: 9 a 12 letras o números. Pasaporte: 6 a 12 letras o números. Nombre y apellido, Asesor y Ciudad de la agencia: letras (con tildes y ñ), espacios, apóstrofo, punto y guion. Sillas a separar: entero de 1 a 9999 (como hoy). |
| **R3** | Ayuda al escribir | Los campos numéricos abren el teclado numérico y no admiten otros caracteres. Documento y pasaporte se pasan a mayúsculas y sin espacios al escribir. El límite de longitud se aplica al escribir. Cada error aparece junto a su campo, en español, y el formulario no se cierra ni pierde lo escrito (como en la 027). |
| **R4** | Mismas reglas en el servidor | El servidor aplica R1 y R2 y rechaza lo que no cumpla, aunque la petición no venga del formulario. |
| **R5** | Lista de agencias | Agencia se elige de una lista con búsqueda mientras se escribe. Si el texto no coincide con ninguna, aparece «Crear agencia nueva: NOMBRE» y, al elegirla, se crea y queda seleccionada. Cualquiera que pueda registrar reservas puede crear agencias. |
| **R6** | Sin duplicados | Los nombres se guardan y se muestran en MAYÚSCULAS, sin espacios al inicio o al final ni espacios dobles. Dos nombres que solo difieren en mayúsculas, tildes o espacios son la misma agencia: al escribir «agencia súr» se ofrece «AGENCIA SUR» y no se permite crear otra. |
| **R7** | Lista de asesores | Asesor funciona igual que agencia (R5 y R6), con su propia lista global. |
| **R8** | Catálogos | En Catálogos aparecen «Agencias» y «Asesores». Un administrador puede corregir un nombre (se refleja en todas las reservas) y unir un duplicado con otro (sus reservas pasan al que queda y el duplicado desaparece). Ambas acciones quedan en la auditoría. |
| **R9** | Datos existentes | Una migración crea las dos listas a partir de las reservas actuales, unificando variantes según R6, y enlaza cada reserva con su agencia y su asesor. Las reservas sin asesor quedan sin asesor hasta su siguiente edición. Nada se borra; las columnas de texto actuales se retiran en una migración posterior. |
| **R10** | Dashboard | La dimensión Agencia y Asesor del dashboard agrupa por la lista, con el nombre en mayúsculas. |

## Pruebas obligatorias

- Cada regla de R2 con un valor válido y con los inválidos de borde (DNI de 7 y 9 dígitos, N.º ID con letra, nombre con número), en el formulario y en el servidor.
- Crear «agencia sur» con «AGENCIA SUR» existente: no crea otra y selecciona la existente. Lo mismo con tildes y espacios.
- Dos personas crean a la vez la misma agencia nueva: queda una sola y ambas reservas la usan.
- Unir dos agencias: las reservas pasan a la que queda y el dashboard muestra una sola fila.
- Migración sobre datos con variantes: el número de agencias resultante y los enlaces son correctos; la reversión deja todo como antes.
- Editar una reserva antigua que no cumple las reglas: no guarda hasta corregirla y muestra qué falta.

## No debe cambiar

- Reglas de cupo, separaciones, anulaciones y concurrencia de 025, 026 y 027.
- Permisos de roles, salvo crear agencias y asesores desde el formulario (R5, R7).

## Decisiones

- **D1 (2026-12-21).** Nombres en mayúsculas; asesores con el mismo trato que agencias; N.º ID solo números. Lo elige el responsable.
- **D2 (2026-12-21).** Formatos de CE y pasaporte y longitud del N.º ID (R2): propuestos por el orquestador y aprobados con la spec.
