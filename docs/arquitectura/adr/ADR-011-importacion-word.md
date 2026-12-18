# ADR-011 · Lectura de Word para importación

- Estado: **Aceptado** por el responsable el 2026-12-14 (opción A, spec 011 D8). Versiones verificadas ese día con `npm view`: fflate 0.8.4 (MIT, 836 063 bytes, ya presente como transitiva de docx y pdfkit) y saxes 6.0.0 (ISC, 163 774 bytes, Node ≥12.22.7).
- Fecha: 2026-12-14 · Revisar en: al fijar las versiones para 011 o cambiar el formato de Word o runtime.

## Decisión

Usar `fflate@0.8.4` y `saxes@6.0.0` como dependencias directas de versión exacta. Leer solo las partes OOXML necesarias en un Route Handler Node.js 24 de Next.js 16. Mapear párrafos, listas y filas de tabla a los bloques revisables de [011](../../specs/011-importacion/spec.md). Se instalan con el gestor de paquetes en la tarea de lectura de Word de 011.

## Motivo

- El `docx@9.16.2` instalado para [006](ADR-010-generacion-documentos.md) cubre generación y modificación de plantillas. Su API de salida y parcheo no ofrece la extracción acotada de párrafos y celdas que requiere 011. Incluye `fflate` como dependencia transitiva. Declarar el lector usado por el importador evita depender de cómo npm organice ese árbol. [Registro npm de docx](https://registry.npmjs.org/docx/9.16.2) · [Repositorio de docx](https://github.com/dolanmiu/docx).
- La lectura requiere mantener el orden de párrafos y celdas y omitir relaciones externas, macros y archivos incrustados. Imponer los límites de B4 durante la lectura. Emitir texto y valores para el editor y conservar únicamente el contenido que el operador guarde.

| Opción | Licencia y peso descomprimido | Compatibilidad con el servidor | Mantenimiento y alcance |
|---|---|---|---|
| A · `fflate@0.8.4` + `saxes@6.0.0` | MIT e ISC, respectivamente. 836 063 y 163 774 bytes de paquetes directos. `saxes` añade `xmlchars`. | `fflate` publica entradas Node para ESM y CommonJS y tipos propios. `saxes` publica tipos, CommonJS y declara Node ≥12.22.7. Integración con Node 24 y el empaquetado de Next 16 pendiente de prueba. | `fflate` tiene publicación reciente y lectura ZIP incremental. `saxes` tiene publicación estable desde mayo de 2022 y API de eventos XML con namespaces. Permite medir la salida descomprimida por partes y conservar las tablas. El mapeo del formato de Producto queda en código propio. [Registro de fflate](https://registry.npmjs.org/fflate/0.8.4) · [API de fflate](https://github.com/101arrowz/fflate#readme) · [Registro de saxes](https://registry.npmjs.org/saxes/6.0.0) · [API de saxes](https://github.com/lddubeau/saxes#readme). |
| B · `mammoth@1.13.1` | BSD-2-Clause, 1 672 817 bytes de paquete directo, más transitivas (incluido JSZip). | Publica entrada Node CommonJS, tipos y declara Node ≥12. Acepta un búfer. Integración con Node 24 y el empaquetado de Next 16 pendiente de prueba. | Publicación reciente. La extracción de texto pierde la estructura necesaria de tablas. La conversión HTML conserva tablas, con trabajo adicional para limitar el ZIP antes de la conversión y extraer valores del HTML sin renderizarlo. El acceso a archivos externos está deshabilitado por defecto. [Registro de Mammoth](https://registry.npmjs.org/mammoth/1.13.1) · [API y seguridad de Mammoth](https://github.com/mwilliamson/mammoth.js#security). |

La opción A da control de los límites de lectura y acceso estructurado a las tablas antes de mapear los bloques. La B reutiliza reglas de conversión DOCX a HTML y suma una etapa hasta llegar a los datos del editor.

## Coste

- A suma 999 837 bytes descomprimidos en paquetes directos según `dist.unpackedSize` de npm. El incremento del artefacto de despliegue se verificará tras resolver transitivas del lockfile existente. Mantener las importaciones en módulos de servidor. [Runtime de rutas de Next.js](https://nextjs.org/docs/app/api-reference/file-conventions/route-segment-config#runtime).
- Probar límites de entrada y de descompresión real, exclusión de partes, tildes, filas de tabla y archivos incompletos. Verificar `npm ci`, tipos, `next build` y lectura de un documento sintético con el artefacto de despliegue en Node 24. Contrastar el mapeo con muestras privadas según R6 antes de usar el flujo en la carga.
- Para CSV se propone un analizador interno del formato acotado de D1, con pruebas de comillas, separador, saltos de línea y límites. Esa parte prescinde de un paquete nuevo.

## Cómo revertir

Retirar la entrada «Importar Word» y su ruta, y quitar sus dependencias directas con el gestor de paquetes. Conservar los programas ya guardados y los recursos generados por 006. El esquema no requiere rollback.

## Fuentes (consultadas el 2026-12-14)

- Metadatos npm de las versiones enlazadas (licencia, `engines`, `dist.unpackedSize`, entradas, tipos y dependencias), contrastados con `npm view`.
- Documentación oficial enlazada de fflate, saxes, Mammoth y Next.js. La prueba de compatibilidad del artefacto queda pendiente de la implementación.
