# ADR-009 · Gráficos con `recharts`

- Estado: **aceptado** (responsable, 2026-12-13, con la spec 019)
- Fecha: 2026-12-13 · Revisar en: al pedir nuevas estadísticas de Operaciones o al actualizar la versión

## Decisión
Adoptar **`recharts@3.11.3`** (licencia MIT) como única librería de gráficos de Operaciones, con versión exacta en `package.json`, más **`react-is@19.3.0`** como dependencia directa, porque `recharts` lo declara como peer y su versión debe coincidir con la de `react` (19.3.0). Los gráficos se importan solo en componentes cliente de Operaciones.

## Motivo
- El prototipo (referencia visual, diseño 2026-12-11 §2) dibuja el Dashboard de Operaciones con `recharts@3.11.3` (`operaciones-next/package-lock.json`): barras «Venta de sillas por mes de salida» con leyenda que oculta series y anillo «Distribución de salidas» con segmento seleccionable. La misma versión da gráficos idénticos.
- El responsable prevé más estadísticas (vendidas por aerolínea, por asesor, por agencia). `recharts` cubre barras, líneas, áreas y anillos con un API de componentes React, y los datos ya existen en el modelo (016).
- Alternativas evaluadas (2026-12-13):
  - Apache ECharts: pensada para 10.000–100.000+ puntos en Canvas o WebGL; aquí hay cientos de salidas, y su API es de configuración, no de componentes.
  - Nivo: aporta tipos de gráfico poco comunes; para barras y anillos no mejora a `recharts`.
  - visx: primitivas de bajo nivel sobre D3; exige programar a mano ejes, leyendas y tooltips.
  - SVG propio: sin dependencia, pero tooltip, leyenda y selección a mano, y cada estadística nueva cuesta más.

## Coste
- 10 dependencias transitivas (`@reduxjs/toolkit`, `react-redux`, `immer`, `reselect`, `victory-vendor`, `es-toolkit`, `decimal.js-light`, `eventemitter3`, `tiny-invariant`, `use-sync-external-store`). Paquete de 8,9 MB descomprimido; solo se empaqueta en las rutas cliente que lo importan (Dashboard de Operaciones).
- `react-is` debe subir de versión junto con `react`.

## Cómo revertir
Sustituir los componentes de gráfico por SVG propio y quitar las dependencias con `npm uninstall recharts react-is`.

## Fuentes (consultadas el 2026-12-13)
- Registro npm, `npm view recharts version license peerDependencies dependencies`: https://www.npmjs.com/package/recharts
- README de recharts 3.11.3 (requisito de `react-is`): https://unpkg.com/recharts@3.11.3/README.md
- Comparativas: https://blog.logrocket.com/top-5-react-chart-libraries/ · https://tanstack.com/charts/v1/docs/comparison
