# Spec 028 · Dashboard de Operaciones Implementation Plan

> **For agentic workers** Use Superpowers executing-plans task by task. Orca assigns Data and UI separately. Steps use checkboxes for tracking.

**Goal** Mostrar las reservas y sillas de bloqueos y tarifa publicada con desglose por tipo.

**Architecture** Mantener los agregados de inventario basados en las filas de Operaciones y los de reservas en PostgreSQL. Combinar únicamente conteos sumables y separar siempre los cupos, sus porcentajes y sus disponibilidades. La página resuelve los filtros y entrega agregados serializables a los gráficos.

**Tech stack** Next.js 16, React, TypeScript, Drizzle, PostgreSQL, Recharts, Vitest.

**Spec** [028 · Dashboard de Operaciones con bloqueos y tarifa publicada](../../specs/028-dashboard-tarifa-publicada/spec.md)

## Global constraints

- Un PR. Operaciones solo escritorio (1280 y 1440 px). Depende de 025, 026 y 029 (agencias y asesores del catálogo).
- Sin migraciones ni dependencias nuevas. Conserva los permisos, Ventas, Consolidado y las reglas de alertas.
- Conserva la fecha de salida y fecha local de Lima en los agregados actuales. Usa la decisión D2 para Distribución y el corte de los gráficos.
- Ejecuta `npx vitest run <files>` para tests puros y `bash scripts/with-test-db.sh npx vitest run <files> --hookTimeout=60000 --testTimeout=60000` para las pruebas PostgreSQL. Antes del relevo ejecuta `npm run lint && npm run typecheck && npm run dup && npm run knip`.

## Data

### D1 · Filtros, inventario por tipo y Distribución (R1–R6)

**Files** `src/lib/operations/stats.ts`, `src/lib/operations/stats.test.ts`, `src/app/admin/operaciones/_dashboard/format.ts`, `src/app/admin/operaciones/page.tsx` y `src/app/admin/operaciones/page.test.tsx`.

**Interfaces**

```ts
type DashboardType = "todos" | "bloqueo" | "tarifa_publicada";
type DashboardDimension = "aerolinea" | "categoria" | "zona" | "asesor" | "agencia";
type SearchParams = Record<string, string | string[] | undefined>;
type ByType<T> = { bloqueo: T; tarifa_publicada: T };
type TypeCount = ByType<number> & { total: number };
type SeatTotals = {
  current: number; sold: number; held: number; free: number;
  urgent: number; exposed: number; progress: number;
};
type MonthlyPoint = { month: string } & ByType<{ sold: number; available: number }>;
type DistributionCounts = { available: number; sold: number; closed: number; noQuota: number };
type Inventory = {
  seats: ByType<SeatTotals>;
  monthly: MonthlyPoint[];
  distribution: { counts: DistributionCounts; totals: TypeCount };
};

dashboardFilters(params: SearchParams, months: readonly string[]):
  { month: string; type: DashboardType; dimension: DashboardDimension };
countByType(type: DashboardType, bloqueo: number, tarifa_publicada: number): TypeCount;
dashboardInventory(rows: readonly OperationRow[], type: DashboardType): Inventory;
```

`rows` recibe el mes ya aplicado. `distribution.counts` alimenta el gráfico de estados. `distribution.totals` da los conteos visibles por tipo y el total. Una serie mensual ausente en un mes tiene ceros. El filtro por tipo elige los meses con filas operativas de ese tipo. `countByType` devuelve cero para el tipo excluido.

- [ ] Escribe los tests con un bloqueo de 10 sillas, 4 vendidas, 2 separadas y 4 libres, y una tarifa de 9 sillas referenciales, 2 vendidas, 1 separada y 6 libres, dentro de junio. Añade una cerrada y una anulada por tipo y un bloqueo en julio. Para junio, espera `countByType("todos", 4, 2)` igual a `{total: 6, bloqueo: 4, tarifa_publicada: 2}` y separadas `{total: 3, bloqueo: 2, tarifa_publicada: 1}`. Comprueba `progress` de 4/10 y 2/9 y `free` de 4 y 6, respectivamente. Comprueba que las prioridades de tarifa son cero aun si una fila de prueba lleva alerta roja. Compara los valores de Bloqueos con `seatStats(rows)`, `monthlySeats(rows)` y `distribution(blockRows)` actuales sobre el mismo fixture mixto y compara Todos con `distribution(rows)`. En la prueba de página, `{tipo: "desconocido", mes: "2027-04", ver: "agencia"}` produce la misma página que `tipo=todos` con esos filtros, y `tipo=tarifa_publicada` usa sus sillas de abril.
- [ ] Corre `npx vitest run src/lib/operations/stats.test.ts src/app/admin/operaciones/page.test.tsx` y confirma que faltan los agregados o que la página ignora el tipo.
- [ ] Reutiliza `pickMonth` y el selector de dimensión en `dashboardFilters`. Particiona por tipo en `dashboardInventory`. Permite un tipo opcional en `seatStats` y `monthlySeats`, con valor predeterminado `bloqueo` para sus consumidores existentes. Mantén el filtro de estado en ambos tipos. Calcula las prioridades solo en el grupo de bloqueos. Combina los puntos usando el mes como clave y ceros para la serie ausente. Ejecuta `distribution` sobre las filas del filtro, incluidos los estados terminales, y calcula el desglose con los tamaños de las dos particiones visibles.
- [ ] Conecta el modelo en la página. `primaryType = type === "tarifa_publicada" ? type : "bloqueo"` selecciona `seats[primaryType]` para avance y disponibilidad. El render intermedio usa esa serie en el gráfico mensual existente y pasa `distribution.counts` al gráfico de estados. Conserva la consulta y filtros de alertas. Oculta las filas de prioridades en la vista de tarifa publicada.
- [ ] Corre los dos archivos de tests y crea el commit `feat(operations): scope dashboard inventory by departure type`.

### D2 · Reservas y documentos por tipo (R1, R2, R4, R7)

**Files** `src/lib/operations/booking-stats.ts`, `src/lib/operations/booking-stats.test.ts`, `src/app/admin/operaciones/page.tsx` y `src/app/admin/operaciones/page.test.tsx`.

**Interfaces**

```ts
type Group = { key: string; label: string; sold: number; held: number; bookings: number };
type BookingStats = {
  advisors: Group[]; agencies: Group[]; activeBookings: number;
  heldSeats: number; documentsToReview: number;
};

bookingStats({ month, type }: { month?: string; type?: "bloqueo" | "tarifa_publicada" }):
  Promise<BookingStats>;
```

La página consulta los dos tipos en paralelo para Todos y solo el tipo elegido en las otras vistas. Expone `TypeCount` para cada cifra acumulable con `countByType`: `sold`, `held`, `activeBookings` y `documentsToReview`. Se obtienen `sold` y `held` del inventario, las otras dos cifras del agregado de reservas. Cada consulta produce las listas de asesor y agencia indexadas por sus ID existentes.

- [ ] Extiende el fixture PostgreSQL con una reserva de tarifa y separación activa de 2 sillas en junio vinculadas al mismo asesor y agencia que los bloqueos. Crea una reserva con pasajero activo en una tarifa cerrada y en otra anulada, y una separación anulada en la tarifa activa. Comprueba que la consulta de tarifa devuelve una reserva, dos sillas separadas, un pasajero por revisar y una fila por cada agrupación con `{sold: 1, held: 2, bookings: 1}`. El resultado exacto esperado de bloqueos en el fixture existente sigue cubriendo sus cifras y grupos. Comprueba el filtro por mes también en tarifa.
- [ ] Amplía el test de página con ambos tipos activos en abril. Espera cifras de Bloqueos y Tarifa publicada respetando el filtro y sus sumas exactas en Todos, incluyendo reservas y documentos.
- [ ] Corre `bash scripts/with-test-db.sh npx vitest run src/lib/operations/booking-stats.test.ts --hookTimeout=60000 --testTimeout=60000` y `npx vitest run src/app/admin/operaciones/page.test.tsx`. Confirma el fallo esperado con la condición fija de bloqueo.
- [ ] Cambia la condición SQL a `eq(departureOperations.type, type)` con `type = "bloqueo"` como predeterminado. Conserva la lógica de pasajeros, documentos, separaciones, estado y fecha. Carga los resultados requeridos en la página y pasa sus sumas como valores principales del render intermedio.
- [ ] Corre ambos comandos de tests y crea el commit `feat(operations): count dashboard bookings by departure type`.

### D3 · Dimensiones por tipo y corte del gráfico (R1, R7)

**Files** `src/lib/operations/stats.ts`, `src/lib/operations/stats.test.ts`, `src/app/admin/operaciones/page.tsx`, `src/app/admin/operaciones/_dashboard/dimension-panel.tsx` y `src/app/admin/operaciones/_dashboard/dimension-panel.test.tsx`.

**Interfaces**

```ts
type SeatGroup = {
  key: string; label: string; sold: number; held: number;
  current: number; available: number; progress: number;
};
type DashboardGroup = {
  key: string; label: string; sold: number; held: number;
  bloqueo: SeatGroup | Group | null;
  tarifa_publicada: SeatGroup | Group | null;
};

dashboardGroups(groups: ByType<readonly (SeatGroup | Group)[]>, type: DashboardType):
  { chart: DashboardGroup[]; table: DashboardGroup[] };
```

`sold` y `held` son los totales de los tipos seleccionados. En asesor y agencia, el total de reservas es la suma de `bookings` en los dos grupos cuando están presentes. Conserva `current`, `available` y `progress` exclusivamente dentro del tipo correspondiente. `null` significa que el grupo carece de filas de ese tipo. El consumidor intermedio de `DimensionPanel` recibe `{dimension, month, type, groups}`, donde `groups` es el resultado de `dashboardGroups`.

- [ ] Prueba las tres dimensiones de inventario con el fixture mixto. Para Bloqueos compara los grupos de tabla con `seatsBy(rows, dimension)` y los del gráfico con `topWithOthers(seatsBy(rows, dimension), 10)`. Para Todos, espera un solo grupo por ID cuando ambos tipos lo comparten, orden por `sold + held`, y sin mezcla de cupos. Usa un fixture de 12 grupos de reservas con una agencia o asesor compartido. Comprueba `table.length === 12`, `chart.length === 11` y los subtotales por tipo de la fila «Otros».
- [ ] Corre `npx vitest run src/lib/operations/stats.test.ts src/app/admin/operaciones/_dashboard/dimension-panel.test.tsx src/app/admin/operaciones/page.test.tsx` y confirma el fallo del contrato nuevo.
- [ ] Añade el tipo opcional a `seatsBy`, predeterminado a bloqueo. Une las listas por clave, conserva ambos grupos originales e incrementa los totales sumables. Ordena con `compareSeatGroups`. Usa `topWithOthers` para sumar por separado cada tipo de los grupos restantes y reserva una clave de «Otros» que no colisione. La tabla siempre usa la lista completa. Conecta los cinco orígenes en la página. En el render intermedio, proyecta los datos del tipo principal en los componentes existentes.
- [ ] Corre los tres archivos de tests y crea el commit `feat(operations): group dashboard seats by departure type`.

## UI

### U1 · Selector, tarjetas y prioridades (R1–R4)

**Files** `src/app/admin/operaciones/page.tsx`, `src/app/admin/operaciones/page.test.tsx`, `src/app/admin/operaciones/_dashboard/month-filter.tsx` y un selector de tipo en `src/app/admin/operaciones/_dashboard/type-filter.tsx`.

**Consumes** `{ month, type, dimension }`, `months: string[]`, `seats: ByType<SeatTotals>`, `sold, held, activeBookings, documentsToReview: TypeCount` y `priorities: AlertItem[]` en el orden de alertas vigente.

- [ ] Añade tests que comprueben selección, valores visibles, texto por tipo, prioridades en tarifa y conservación de `mes`, `tipo` y `ver`. Cubre que el enlace de documentos conserve el permiso de cada rol.
- [ ] Reutiliza el estilo de `MonthFilter` para elegir `todos`, `bloqueo` y `tarifa_publicada`. Actualiza una clave por vez con `new URLSearchParams(searchParams.toString())` y `router.replace` sin scroll. Cada enlace de dimensión conserva `tipo` y `mes` al cambiar `ver`.
- [ ] Muestra `count.total` en las cuatro tarjetas sumables. En Todos, muestra «Bloqueos X · Tarifa publicada Y» con las otras dos propiedades. Con un tipo, nómbralo en el texto de apoyo. Para avance y disponibles usa `seats[primaryType]`. En Todos, etiqueta el principal «Bloqueos» y añade la cifra de `seats.tarifa_publicada` con «(referencial)» usando `formatPct` para el avance. Con tarifa publicada, marca ambas cifras como referenciales.
- [ ] Marca las dos tarjetas y el panel de prioridades «Solo bloqueos» en Bloqueos y Todos. En tarifa, muestra «No aplica a tarifa publicada» en lugar de la cifra o la tabla de prioridades. Conserva el enlace y orden de alertas de las vistas con bloqueos.
- [ ] Corre `npx vitest run src/app/admin/operaciones/page.test.tsx` y crea el commit `feat(operations): add departure type controls and dashboard cards`.

### U2 · Gráficos mensuales y Distribución (R5, R6, R8)

**Files** `src/app/admin/operaciones/page.tsx`, `src/app/admin/operaciones/_dashboard/chart-panels.tsx`, `src/app/admin/operaciones/_dashboard/charts.tsx`, `src/app/admin/operaciones/_dashboard/charts.test.tsx`, `src/app/admin/operaciones/page.test.tsx` y `src/app/globals.css` si hacen falta tokens.

**Consumes** `type: DashboardType`, `monthly: MonthlyPoint[]`, `distribution: { counts: DistributionCounts; totals: TypeCount }`.

- [ ] Prueba cuatro leyendas en Todos, dos en cada vista individual, alternancia accesible en la leyenda y el resumen mensual por tipo. Prueba el resumen de Distribución para los cuatro estados y el desglose de Todos.
- [ ] Pasa los puntos sin proyectar. Configura `dataKey` de Recharts como `"bloqueo.sold"`, `"bloqueo.available"`, `"tarifa_publicada.sold"` y `"tarifa_publicada.available"`, con barras distinguibles y leyendas que nombren tipo y medida. Etiqueta disponibilidad de tarifa como referencial. Conserva `next/dynamic`, la reserva de altura y el texto por mes y tipo. Usa colores de `globals.css`, con contraste AA. Los nombres y marcas de leyenda distinguen las series además del color.
- [ ] Pasa `distribution.counts` al gráfico actual y `distribution.totals` al panel. Conserva sus cuatro estados y añade el desglose de tipos al texto de Todos. Actualiza subtítulos, resumen y vacío conforme a los tipos incluidos.
- [ ] Corre `npx vitest run src/app/admin/operaciones/_dashboard/charts.test.tsx src/app/admin/operaciones/page.test.tsx` y crea el commit `feat(operations): distinguish departure types in dashboard charts`.

### U3 · Gráfico y tabla por dimensión (R7, R8)

**Files** `src/app/admin/operaciones/_dashboard/dimension-panel.tsx`, `src/app/admin/operaciones/_dashboard/dimension-panel.test.tsx` y `src/app/admin/operaciones/page.test.tsx`.

**Consumes** `{ dimension: DashboardDimension, month: string, type: DashboardType, groups: { chart: DashboardGroup[]; table: DashboardGroup[] } }`. En cada punto `group.bloqueo?.sold` y `group.tarifa_publicada?.sold` son las vendidas de cada tipo. Igual para `held`, con cero para una serie ausente. `group.sold` y `group.held` son totales. Solo los grupos de inventario tienen `current`, `available` y `progress`. Solo asesor y agencia tienen `bookings`.

- [ ] Prueba que 12 grupos generan 11 barras y 12 filas completas, que los encabezados distinguen los tipos y que los totales de vendidas y separadas cuadran. Prueba las columnas de inventario y reservas, la navegación persistente del tipo y el resumen textual.
- [ ] Usa `groups.chart` para las barras apiladas con series por tipo, leyenda y resumen textual. En Todos, presenta columnas por tipo y total para las medidas sumables. Conserva los campos de cupo solo por tipo, con identificación referencial. En Bloqueos conserva los valores y columnas actuales. En Tarifa publicada identifica el tipo y el cupo referencial. Usa `groups.table` para todas las filas del mes. Los tokens de color son los mismos de U2.
- [ ] Corre `npx vitest run src/app/admin/operaciones/_dashboard/dimension-panel.test.tsx src/app/admin/operaciones/page.test.tsx` y crea el commit `feat(operations): show departure type breakdown by dimension`.

### U4 · Verificación de escritorio (R1–R8)

- [ ] En la aplicación local con datos mixtos, captura el dashboard en `1280` y `1440` para `?tipo=todos`, `?tipo=bloqueo` y `?tipo=tarifa_publicada` con el mismo mes y dimensión. Usa el navegador integrado de Codex. Adjunta las seis capturas al relevo de UI.
- [ ] En ambas anchuras, confirma que las leyendas son legibles, los controles funcionan por teclado y los estados de lectura conservan contraste AA y un equivalente textual. Cambia tipo, mes y dimensión sucesivamente y confirma que se mantienen las otras dos claves. Repite con `tipo=desconocido`. Contrasta Bloqueos contra la referencia de D1–D3.
- [ ] Corre los tests afectados y los sensores del repositorio y registra conteos y códigos de salida.

## Cobertura obligatoria

| Evidencia | Tareas |
|---|---|
| R1 · Selector, composición y equivalencia de Bloqueos | D1, D2, D3, U1, U4 |
| R2 · Totales sumables y desglose exacto en el mismo mes | D1, D2, U1 |
| R3 · Cupo referencial fuera de avance y disponibilidad de bloqueos | D1, U1 |
| R4 · Prioridades de bloqueos y estado de tarifa | D1, U1 |
| R5 · Venta por mes con cuatro series | D1, U2 |
| R6 · Distribución filtrada y texto con desglose | D1, U2 |
| R7 · Sillas por las cinco dimensiones y corte de gráfico | D2, D3, U3 |
| R8 · Tokens, contraste, leyendas y resúmenes textuales | U2, U3, U4 |
| Cerradas/anuladas de ambos tipos excluidas de las cifras operativas | D1, D2, D3 |
| Tipo desconocido combinado con mes y dimensión | D1, U1, U4 |
| Seis capturas de los tres valores a 1280 y 1440 px | U4 |
