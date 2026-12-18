# ADR-013 · Banderas de países por ISO2

**Estado:** aceptado por el responsable el 2026-12-15 · **Fecha:** 2026-12-15

**Contexto:** [spec 021, R4](../../specs/021-ajustes-ficha-catalogo-cms/spec.md) · RF-67.

## Contexto

El país ya tiene `iso2` y un campo optativo `flagKey`. La ficha puede mostrar una bandera cargada previamente o un emoji. Catálogos usa el código para identificar países y almacena logos de aerolíneas en `logo_key`. El responsable pidió que cada bandera se obtenga automáticamente por ISO2 y se sirva como SVG propio. La carga de logos permanece en la Biblioteca Visual.

## Opciones

Fuentes consultadas el 2026-12-15. Los tamaños corresponden al SVG de Perú en el visor de GitHub, antes de compresión, y sirven como muestra. Medir el subconjunto definitivo previo a integrarlo.

| Opción | Licencia y tamaño | Cobertura comprobada y servicio |
|---|---|---|
| **A · flag-icons, SVG 4:3** | MIT. Muestra PE de 186 bytes. [Licencia](https://github.com/lipis/flag-icons/blob/main/LICENSE), [SVG PE](https://github.com/lipis/flag-icons/blob/main/flags/4x3/pe.svg). | Directorio de banderas nacionales y territorios. Ejemplos de fixtures ISO válidos del repo: AR, CL, GR, IT, PE y TR. Copiar el subconjunto necesario y la licencia bajo `public/flags/`, con revisión del commit de origen. [Directorio 4:3](https://github.com/lipis/flag-icons/tree/main/flags/4x3). |
| **B · Circle Flags** | MIT. Muestra PE de 308 bytes. [Licencia](https://github.com/HatScripts/circle-flags/blob/gh-pages/LICENSE.md), [SVG PE](https://github.com/HatScripts/circle-flags/blob/gh-pages/flags/pe.svg). | Banderas nacionales con recorte circular y banderas adicionales. Cobertura comprobada para AR, CL, GR, IT, PE y TR. Copiar el subconjunto y la licencia bajo la misma ruta. [Repositorio](https://github.com/HatScripts/circle-flags), [SVG TR](https://github.com/HatScripts/circle-flags/blob/gh-pages/flags/tr.svg). |
| **C · Emoji actual** | Sin SVG propio ni bytes adicionales de imagen. | Disponible según el sistema y la fuente. El repositorio no controla el dibujo ni la representación. |

En los fixtures aparecen también códigos inventados de importación y países sin código. El nombre es el fallback previsto. La cobertura de los países cargados en `develop` todavía requiere un inventario de solo lectura de códigos distintos después de 011. Cruzar el inventario con el directorio fijado y reportar faltantes antes de desplegar. El inventario no condiciona la visualización de nombres.

## Decisión

Elegir A. Versionar los 249 SVG rectangulares 4:3 de países y territorios ISO 3166-1 alpha-2 marcados con `iso: true` en [flag-icons, commit be7326a](https://github.com/lipis/flag-icons/tree/be7326a805e1b9fbcc0afcce17cbe4fc5782ec57), con la licencia MIT y el origen en `public/flags/`. El inventario de `develop` solo contiene Brasil. Al completar los 58 borradores, Producto podrá incorporar los demás países sin esperar otro despliegue para ver su bandera.

Validar el ISO2 y normalizarlo a minúsculas contra el inventario local. Servir sin recorte, con dimensiones fijas, caché estática y carga diferida de baja prioridad. Evitar solicitudes para códigos sin archivo y mantener el nombre cuando una imagen no cargue.

El campo histórico `flagKey` y sus objetos pueden quedar almacenados para recuperación editorial. La previsualización y el sitio usan el ISO2 local como fuente. Los logos de aerolínea mantienen su flujo de subida y lectura de R2 por `logo_key`.

## Consecuencias

- Los 249 SVG suman 1.656.428 bytes sin comprimir, además de la licencia y el origen. No se añade ninguna dependencia. El navegador solo solicita las imágenes de los códigos que se muestran.
- Si falta el código o es incorrecto, basta con completar el ISO2 en Catálogos. Cuando cambie el estándar, actualizar juntos los archivos, el inventario y la prueba de seguridad y cobertura.
- Revisar nombres, contenido SVG, licencia, tamaño total y de los ejemplos, ausencia de URLs externas y resultado visual en los cuatro anchos antes de aprobar.
