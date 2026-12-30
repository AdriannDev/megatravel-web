import type { ProgramCardImage } from "../../components/programs/program-card";
import type { ProgramJson, PublicPromotion } from "./export";

// Spec 003 Parte 2 §6 and spec 013 R4 (api.md §2): URL contract of the public catalog `/`. Pure, no database: Client
// Components may import it.

export const CATALOG_PAGE_SIZE = 12;

const SORTS = ["destacados", "proxima", "precio_asc", "precio_desc", "duracion_asc"] as const;
export type CatalogSort = (typeof SORTS)[number];

const VIEWS = ["tarjetas", "lista"] as const;
export type CatalogView = (typeof VIEWS)[number];

type ProgramTier = NonNullable<ProgramJson["tier"]>;
export const PROGRAM_TIERS = ["estandar", "confort", "plus"] as const satisfies readonly ProgramTier[];

/** `promocion` value for programs with a current «Nuevo» badge (013 R4). */
export const NEW_PROMOTION = "nuevo";
/** `promocion` value for programs with any promotion active today (003). */
export const ACTIVE_PROMOTIONS = "activas";

/**
 * api.md §2: "nuevo" and "activas" are reserved `promocion` values, never a promotion label. Case and surrounding spaces do
 * not matter, so the CMS rejects such labels and the loader ignores any left over.
 */
export const isReservedPromotion = (value: string) =>
  [NEW_PROMOTION, ACTIVE_PROMOTIONS].includes(value.trim().toLowerCase());

/**
 * Multi-select groups: OR within a group, AND between groups. Keys are the URL parameters, in the order of the canonical
 * URL (017 D1).
 */
const CATALOG_LISTS = [
  "zona", "pais", "mes", "aerolinea", "categoria", "promocion", "naviera",
] as const;
export type CatalogListKey = (typeof CATALOG_LISTS)[number];

export function hasCatalogFilters(query: CatalogQuery): boolean {
  return Boolean(query.q || query.crucero || query.desde || query.hasta
    || query.precioMin !== undefined || query.precioMax !== undefined || CATALOG_LISTS.some((key) => query[key].length));
}

export type CatalogQuery = {
  q: string;
  zona: string[];
  pais: string[];
  /** "YYYY-MM" */
  mes: string[];
  /** Entered civil dates, including invalid values for correction. */
  desde?: string;
  hasta?: string;
  /** Inclusive bounds in whole USD. */
  precioMin?: number;
  precioMax?: number;
  aerolinea: string[];
  categoria: ProgramTier[];
  /** "nuevo", "activas" (003), or the id or exact label of a promotion active today. */
  promocion: string[];
  naviera: string[];
  /** 003 URL compatibility only: matches programs with a cruise line. */
  crucero: boolean;
  orden: CatalogSort;
  vista: CatalogView;
  /** Integer >= 1; the loader caps it at the last page. */
  pagina: number;
};

export type CatalogFacetOptions = {
  zones: { name: string; count: number }[];
  countries: string[];
  /** "YYYY-MM", ascending. */
  months: string[];
  airlines: string[];
  tiers: ProgramTier[];
  /** «Nuevo producto», when present, comes first and has no promotion id or design. */
  promotions: ((Pick<PublicPromotion, "id" | "label" | "style" | "design"> & { value: string })
    | { id: null; value: typeof NEW_PROMOTION; label: string; style: "nuevo"; design: null })[];
  cruiseLines: string[];
  price: { min: number; max: number } | null;
};

export type CountryDisplay = { name: string; iso2: string | null };
export type AirlineDisplay = { name: string; iata: string | null; logoUrl: string | null; logoBg: string | null };

export type CatalogPageResult = {
  /** Current page, at most CATALOG_PAGE_SIZE programs. */
  items: ProgramJson[];
  /** Matches after q and filters. */
  total: number;
  /** Published programs with available departures: tells an empty catalog from a search without results (R14). */
  catalogTotal: number;
  /** Effective page after normalization. */
  page: number;
  /** 0 when total is 0. */
  totalPages: number;
  facets: CatalogFacetOptions;
  /** Spec 005 §11.2 (R13): card image of each program of `items` that has one, by MTPE code; never internal UUIDs. */
  cardImages?: Record<number, ProgramCardImage>;
  cardContentPortalUrls?: Record<number, string>;
  cardDepartures?: Record<number, { offer: ProgramJson["departures"][number]; nextDate: string }>;
  rangeErrors?: CatalogRangeErrors;
};

export type CatalogRangeErrors = { desde?: "invalid_date"; hasta?: "invalid_date" | "reversed_range" };

const isCivilDate = (value: string) => {
  if (value.length !== 10 || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

export function catalogRangeErrors({ desde, hasta }: Pick<CatalogQuery, "desde" | "hasta">): CatalogRangeErrors | undefined {
  const errors: CatalogRangeErrors = {};
  if (desde && !isCivilDate(desde)) errors.desde = "invalid_date";
  if (hasta && !isCivilDate(hasta)) errors.hasta = "invalid_date";
  if (errors.desde || errors.hasta) return errors;
  if (desde && hasta && desde > hasta) return { hasta: "reversed_range" };
}

/** Shape of Next.js `searchParams`. */
export type RawCatalogParams = Record<string, string | string[] | undefined>;

const Q_MAX = 120;
const VALUE_MAX = 80;
const LIST_MAX = 20;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const PAGE = /^\d+$/;

/** R11, R18: a filter value the parser accepts; facets offer only these, so no option is dropped on the way back. */
export const isCatalogValue = (value: string) => value !== "" && value === value.trim() && [...value].length <= VALUE_MAX;

const isOneOf = <T extends string>(values: readonly T[], value: string): value is T => (values as readonly string[]).includes(value);

/** R12, R18 (003) and 013 R4: validates and bounds every parameter; malformed values are dropped one by one. */
export function parseCatalogParams(raw: RawCatalogParams): CatalogQuery {
  const all = (key: string) => {
    const value = raw[key];
    return (Array.isArray(value) ? value : value === undefined ? [] : [value]).map((item) => item.trim());
  };
  const read = (key: string) => all(key)[0] ?? "";
  const list = (key: CatalogListKey) =>
    [...new Set(all(key).filter(key === "mes" ? (value) => MONTH.test(value) : isCatalogValue))].slice(0, LIST_MAX);
  const price = (key: "precio_min" | "precio_max") => {
    const value = read(key);
    return /^[0-9]{1,7}$/.test(value) ? Number(value) : undefined;
  };
  const orden = read("orden");
  const vista = read("vista");
  const pagina = read("pagina");
  const desde = (Array.isArray(raw.desde) ? raw.desde[0] : raw.desde)?.toWellFormed();
  const hasta = (Array.isArray(raw.hasta) ? raw.hasta[0] : raw.hasta)?.toWellFormed();
  let precioMin = price("precio_min");
  let precioMax = price("precio_max");
  if (precioMin !== undefined && precioMax !== undefined && precioMin > precioMax) {
    [precioMin, precioMax] = [precioMax, precioMin];
  }
  return {
    // Cut by code points and drop lone surrogates, so the same q comes back after URL encoding.
    q: [...read("q").toWellFormed()].slice(0, Q_MAX).join("").trim(),
    zona: list("zona"),
    pais: list("pais"),
    mes: list("mes"),
    ...(desde ? { desde } : {}),
    ...(hasta ? { hasta } : {}),
    ...(precioMin === undefined ? {} : { precioMin }),
    ...(precioMax === undefined ? {} : { precioMax }),
    aerolinea: list("aerolinea"),
    categoria: [...new Set(all("categoria").filter((value) => isOneOf(PROGRAM_TIERS, value)))],
    promocion: list("promocion"),
    naviera: list("naviera"),
    crucero: ["1", "true"].includes(read("crucero")),
    orden: isOneOf(SORTS, orden) ? orden : "destacados",
    vista: isOneOf(VIEWS, vista) ? vista : "tarjetas",
    pagina: PAGE.test(pagina) && Number(pagina) >= 1 ? Math.min(Number(pagina), Number.MAX_SAFE_INTEGER) : 1,
  };
}

/**
 * R12, R13: URL of `query` with `changes` applied. Changing anything but `pagina` or `vista` goes back to page 1. Empty and
 * default values are left out, in a fixed order, so the same query always gives the same URL.
 */
export function buildCatalogHref(query: CatalogQuery, changes: Partial<CatalogQuery> = {}): string {
  const next = { ...query, ...changes };
  if (Object.keys(changes).some((key) => key !== "pagina" && key !== "vista")) next.pagina = 1;
  const params = new URLSearchParams();
  const put = (key: string, value: string | null | false) => {
    if (value) params.set(key, value);
  };
  put("q", next.q);
  for (const key of CATALOG_LISTS) {
    for (const value of next[key]) params.append(key, value);
  }
  put("desde", next.desde ?? null);
  put("hasta", next.hasta ?? null);
  put("precio_min", next.precioMin?.toString() ?? null);
  put("precio_max", next.precioMax?.toString() ?? null);
  put("crucero", next.crucero && "1");
  put("orden", next.orden !== "destacados" && next.orden);
  put("vista", next.vista !== "tarjetas" && next.vista);
  put("pagina", next.pagina > 1 && String(next.pagina));
  const search = params.toString();
  return search ? `/?${search}` : "/";
}
