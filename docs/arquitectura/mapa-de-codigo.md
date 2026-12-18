# Mapa de código

Dónde va cada tipo de cosa. Corto a propósito: el índice detallado es el grafo de codebase-memory (`search_graph`). Se actualiza en cada spec que crea una zona nueva.

| Tipo de código | Carpeta | Ejemplo existente |
|---|---|---|
| Componentes de UI reutilizables de programas | `src/components/programs/` | `src/components/programs/program-card.tsx` |
| Componentes públicos de promoción que reciben los banners activos por props | `src/components/promo/` | `src/components/promo/home-hero-banner.tsx`, `src/components/promo/promo-banner-strip.tsx`, `src/components/promo/promo-popup.tsx` |
| Marco público compartido: cabecera, contenido y pie | `src/components/public/` | `src/components/public/site-shell.tsx` |
| Portada pública compuesta en servidor y controles del catálogo con GET nativo y diálogo móvil progresivo | `src/app/`, `src/components/programs/` | `src/app/page.tsx`, `src/components/programs/catalog-filters.tsx` |
| Páginas / rutas | `src/app/**` (App Router: `page.tsx`, `layout.tsx`) | `src/app/page.tsx`, `src/app/admin/page.tsx`, `src/app/layout.tsx` |
| Acceso a datos | `src/db/` (esquema Drizzle y cliente); migraciones SQL generadas en `drizzle/` | `src/db/schema.ts`, `src/db/client.ts`, `drizzle/0000_users_sessions.sql` |
| Autenticación | `src/lib/auth/` (solo servidor: nunca se importa desde un módulo `"use client"`) | `src/lib/auth/session.ts`, `src/lib/auth/password.ts`, `src/lib/auth/dal.ts` |
| Utilidades puras de formato de programas | `src/lib/content/` | `src/lib/content/format.ts` |
| Biblioteca de medios, promoción y lecturas públicas | `src/lib/media/` | `src/lib/media/banners.ts`, `src/lib/media/rules.ts` |
| Catálogo público: cargador cacheado (solo servidor) y contrato de URL puro (cliente y servidor) | `src/lib/content/` | `src/lib/content/public-catalog.ts`, `src/lib/content/public-catalog-params.ts` |
| [Tipos compartidos] | | |
| Tests | Junto al módulo: `*.test.ts(x)` | `src/app/page.test.tsx`, `src/app/admin/page.test.tsx` |

## Reglas de ubicación
- Si una utilidad la usa un solo módulo, vive junto a ese módulo; pasa a la carpeta compartida al tercer uso.
- No se crean carpetas `utils2`, `helpers-new` ni similares: se extiende la existente.
