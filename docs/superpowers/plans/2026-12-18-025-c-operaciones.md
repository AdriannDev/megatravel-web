# 025 C · Ajustes de Operaciones y cupo total · Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Consolidado más limpio y a medida de cada usuario, cupo total correcto en el Panel y entrada directa de Reservas y Ventas a Operaciones (R5 a R9).

**Architecture:**
- R8 corrige `updateQuotas` para que el número sea el cupo vigente: delta = objetivo − vigente.
- R6 añade `tier` a `OperationRow`.
- R7 guarda las columnas opcionales en una columna de `users`, con su acción de servidor.
- R9 redirige por rol en el login y en `proxy.ts`.
- La UI quita el icono y dos columnas, cierra los desplegables al hacer clic fuera, añade «Categoría» y renombra el campo de cupo.

**Tech Stack:** Drizzle + PostgreSQL 18, Next.js 16 (proxy, Server Actions), React 19, Vitest.

**Spec:** `docs/specs/025-ajustes-ficha-operaciones-reservas/spec.md` (R5 a R9).

## Global Constraints

- **Rama base:** esta rama sale del backend del PR B (`97a3271`, migración 0018). La nueva migración es la **0019**, generada con drizzle-kit, con su rollback en `drizzle/rollback/` según el patrón de 0016.
- **Sin dependencias** ni cambios de lockfile. Panel y Operaciones solo en escritorio (1280/1440).
- **Permisos:** los de escritura no cambian. Ventas sigue sin poder registrar reservas.
- **Historial:** el texto de los movimientos antiguos no cambia.

## Review Focus

- Cupo total menor que los vendidos: rechazo con mensaje claro («El cupo total no puede ser menor que los vendidos (N)»), sin movimiento.
- Edición en lote con salidas de vendidos distintos: cada una queda con el mismo cupo total y su movimiento propio. Si alguna no puede, se rechaza todo el lote.
- Columnas guardadas que ya no existen («initial», «public») o ids inventados: se ignoran al leer y se rechazan al guardar.
- Rol Reservas o Ventas que abre `/admin`, `/admin/programas/...` o `/admin/configuracion`: va a `/admin/operaciones`. Las rutas de `/admin/operaciones/...`, `cambiar-contrasena`, el cierre de sesión y las peticiones que no son GET no cambian.
- Salida sin operación (sin `departure_operations`): el Panel se comporta como hoy o muestra un error claro, sin escribir movimientos.

---

### Task 1 (backend)

**Files:**
- Modify: `src/lib/content/batch.ts:40-60` (`updateQuotas`): delta = `quota - current`, con `current` de `quotaBalance` (`src/lib/operations/quota.ts:27-35`). Error de validación con código propio si `quota < sold`.
- Modify: la consulta de filas del Panel (la que alimenta `row.quota` y `row.guaranteed` en `src/app/admin/_inicio/`): exponer `totalQuota` (vigente) y `sold` por salida.
- Modify: `src/lib/operations/rows.ts:19-51,92-95`: `OperationRow.tier: "estandar" | "confort" | "plus" | null`.
- Modify: `src/db/schema.ts` (`users`): `consolidatedColumns text[] NOT NULL DEFAULT '{}'`. Migración `0019` y rollback.
- Create: acción `saveConsolidatedColumnsAction(columns: string[])` junto a la página del consolidado, más su lectura en la página. Valida contra los ids opcionales de `COLUMNS` (`consolidado/_consolidado/model.ts`), quitando `initial` y `public` (R5).
- Modify: `src/app/admin/login/actions.ts:43`: con rol `reservas` o `ventas`, redirige a `/admin/operaciones`.
- Modify: `src/proxy.ts:47-60`: para GET y HEAD de `/admin` fuera de `/admin/operaciones`, `/admin/login`, `cambiar-contrasena` y `logout`, con rol `reservas` o `ventas`, redirige a `/admin/operaciones`. La sesión de `validateSessionToken` ya trae `role` (`src/lib/auth/session.ts:43`).
- Tests: `batch.test.ts` (o el de `updateQuotas`), `rows.test.ts`, test de la acción de columnas, `proxy.test.ts`, test del login, `schema.test.ts` (rollback 0019).

**Interfaces:**
- Produces:
  - `OperationRow.tier`.
  - Fila del Panel con `totalQuota: number` y `sold: number`.
  - `saveConsolidatedColumnsAction(columns: string[]): Promise<{ ok: true } | { error: "VALIDATION_ERROR" | "FORBIDDEN" }>`.
  - La página del consolidado pasa `initialColumns: ColumnId[]` al componente `Consolidated`.
  - `COLUMNS` sin `initial` ni `public`, con `{ id: "tier", label: "Categoría" }` fija, después de «Programa».

- [ ] **Step 1: Tests que fallan.**
  - Cupo 9, 2 vendidos, objetivo 16 → vigente 16, disponible 14, movimiento +7 «ampliacion». Objetivo 1 con 2 vendidos → error de validación, sin movimiento.
  - En lote, la misma regla por salida.
  - `tier` en la fila.
  - Guardar y leer columnas por usuario: otro usuario no las ve, y los ids desconocidos se rechazan.
  - Redirecciones del proxy y del login por rol.
  - Rollback de 0019.
- [ ] **Step 2:** comprobar que fallan.
- [ ] **Step 3:** implementar. Generar la migración con `npx drizzle-kit generate --name=consolidated_columns` y escribir el rollback a mano.
- [ ] **Step 4:** comprobar que pasan.
- [ ] **Step 5: Commit** `feat(operations): total quota, category, saved columns and role landing`

### Task 2 (UI)

**Files:**
- Modify: `src/app/admin/operaciones/consolidado/_consolidado/stock.tsx:21`: quitar el icono del avión con fondo azul y su hueco.
- Modify: `consolidado/_consolidado/consolidated.tsx:106` (estado inicial desde `initialColumns`; cada cambio llama a la acción y conserva la selección si falla, con aviso) y `:188-211`: los `<details>` «Columnas» y «Más filtros» se cierran con clic fuera y con Esc, y el foco vuelve al `summary`.
- Modify: el celda de categoría muestra «Estándar», «Confort», «Plus» o «—».
- Modify: `src/app/admin/_inicio/edicion.tsx:189-235` (`QuotaDialog`):
  - El campo pasa a llamarse «Cupo total» y empieza con `totalQuota`.
  - La ayuda queda así: «Vendidos: N · Disponibles: M · Garantizadas: G».
  - En lote, la etiqueta es «Nuevo cupo total (…)».
  - Los encabezados «Cupos» de `salidas.tsx:160` y `programas/[id]/_editor/departures.tsx:87` pasan a «Disponibles», porque siguen mostrando el disponible.
- Modify: `src/app/admin/_shell/navigation.ts`: «Volver al Panel» no aparece para Reservas ni Ventas (usar `navigationFor` con un permiso o con el rol que ya llega del servidor).
- Tests: `consolidated.test.tsx`, `model.test.ts`, test de `QuotaDialog` o `page.test.tsx` (`:180-181` hoy espera «Cupos disponibles»), `shell.test.tsx`.

- [ ] **Step 1: Tests que fallan.**
  - Sin icono.
  - El menú «Columnas» no ofrece «Cupo inicial» ni «Vista web».
  - Clic fuera y Esc cierran.
  - «Categoría» visible siempre.
  - Las columnas iniciales salen de la prop.
  - Marcar una columna llama a la acción.
  - «Cupo total» empieza con el vigente.
  - Sin «Volver al Panel» para Reservas.
- [ ] **Step 2:** comprobar que fallan.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** comprobar que pasan.
- [ ] **Step 5: Commit** `feat(operations): tidy the consolidated view and keep each user's columns`

### Verificación final

- `bash scripts/with-test-db.sh npx vitest run <tests tocados> --hookTimeout=60000 --testTimeout=60000` → código 0.
- `npm run lint && npm run typecheck && npm run dup && npm run knip` → código 0.
- Capturas en `megatravel-auditoria/025/c/`:
  - Consolidado a 1280: con el menú «Columnas» abierto y después de recargar con una columna marcada.
  - Diálogo «Cupo total».
  - Entrada como Reservas.
