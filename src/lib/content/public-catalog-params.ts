import type { ProgramCardImage } from "../../components/programs/program-card";
import type { ProgramJson, PromotionStyle } from "./export";
import { addDays } from "./time";

// Spec 003 Parte 2 §6 and spec 013 R4 (api.md §2): URL contract of the public catalog `/`. Pure, no database: Client
// Components may import it.

export const CATALOG_PAGE_SIZE = 12;

/** Inclusive day bounds of each duration range (R11). */
export const CATALOG_DURATIONS = { "1-7": [1, 7], "8-14": [8, 14], "15+": [15, Infinity] } as const;
export type CatalogDurationRange = keyof typeof CATALOG_DURATIONS;

const SORTS = ["destacados", "proxima", "precio_asc", "precio_desc", "duracion_asc"] as const;
export type CatalogSort = (typeof SORTS)[number];

const VIEWS = ["tarjetas", "lista"] as const;
export type CatalogView = (typeof VIEWS)[number];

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
 * URL; the groups of 003 keep their relative order so their URLs come back unchanged.
 */
const CATALOG_LISTS = [
  "pais", "zona", "mes", "duracion", "categoria", "promocion", "categoria_hotel", "aerolinea", "naviera", "destino",
] as const;
export type CatalogListKey = (typeof CATALOG_LISTS)[number];

export type CatalogQuery = {
  q: string;
  /** "YYYY-MM-DD", inclusive, over available departures. */
  desde: string | null;
  hasta: string | null;
  pais: string[];
  zona: string[];
  /** "YYYY-MM" */
  mes: string[];
  duracion: CatalogDurationRange[];
  /** 003 URL compatibility only: matches `program.category`. */
  categoria: string[];
  /** "nuevo", "activas" (003) or the exact label of a promotion active today. */
  promocion: string[];
  /** `program.hotels[].category`. */
  categoria_hotel: string[];
  aerolinea: string[];
  naviera: string[];
  destino: string[];
  /** 003 URL compatibility only: matches programs with a cruise line. */
  crucero: boolean;
  orden: CatalogSort;
  vista: CatalogView;
  /** Integer >= 1; the loader caps it at the last page. */
  pagina: number;
};

export type CatalogFacetOptions = {
  countries: string[];
  zones: { name: string; count: number }[];
  hotelCategories: string[];
  airlines: string[];
  /** Starts with `{ value: "nuevo", label: "Nuevo producto", style: "nuevo" }` when a program has a current «Nuevo» badge. */
  promotions: { value: string; label: string; style: PromotionStyle | "nuevo" }[];
  /** "YYYY-MM", ascending. */
  months: string[];
  durations: CatalogDurationRange[];
  cruiseLines: string[];
  /** Unique cities, sorted in Spanish. */
  destinations: string[];
};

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
};

/** Shape of Next.js `searchParams`. */
export type RawCatalogParams = Record<string, string | string[] | undefined>;

const Q_MAX = 120;
const VALUE_MAX = 80;
const LIST_MAX = 20;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const PAGE = /^\d+$/;

/** R11, R18: a filter value the parser accepts; facets offer only these, so no option is dropped on the way back. */
export const isCatalogValue = (value: string) => value !== "" && value === value.trim() && [...value].length <= VALUE_MAX;

const isOneOf = <T extends string>(values: readonly T[], value: string): value is T => (values as readonly string[]).includes(value);
const isDuration = (value: string): value is CatalogDurationRange => Object.hasOwn(CATALOG_DURATIONS, value);
const isDate = (value: string) => DATE.test(value) && addDays(value, 0) === value;

const VALID: Record<CatalogListKey, (value: string) => boolean> = {
  pais: isCatalogValue, zona: isCatalogValue, categoria: isCatalogValue, promocion: isCatalogValue,
  categoria_hotel: isCatalogValue, aerolinea: isCatalogValue, naviera: isCatalogValue, destino: isCatalogValue,
  mes: (value) => MONTH.test(value), duracion: isDuration,
};

/** R12, R18 (003) and 013 R4: validates and bounds every parameter; malformed values are dropped one by one. */
export function parseCatalogParams(raw: RawCatalogParams): CatalogQuery {
  const all = (key: string) => {
    const value = raw[key];
    return (Array.isArray(value) ? value : value === undefined ? [] : [value]).map((item) => item.trim());
  };
  const read = (key: string) => all(key)[0] ?? "";
  const list = <K extends CatalogListKey>(key: K) =>
    [...new Set(all(key).filter(VALID[key]))].slice(0, LIST_MAX) as CatalogQuery[K];
  const date = (key: string) => (isDate(read(key)) ? read(key) : null);
  const orden = read("orden");
  const vista = read("vista");
  const pagina = read("pagina");
  return {
    // Cut by code points and drop lone surrogates, so the same q comes back after URL encoding.
    q: [...read("q").toWellFormed()].slice(0, Q_MAX).join("").trim(),
    desde: date("desde"),
    hasta: date("hasta"),
    pais: list("pais"),
    zona: list("zona"),
    mes: list("mes"),
    duracion: list("duracion"),
    categoria: list("categoria"),
    promocion: list("promocion"),
    categoria_hotel: list("categoria_hotel"),
    aerolinea: list("aerolinea"),
    naviera: list("naviera"),
    destino: list("destino"),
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
  put("desde", next.desde);
  put("hasta", next.hasta);
  for (const key of CATALOG_LISTS) {
    for (const value of next[key]) params.append(key, value);
  }
  put("crucero", next.crucero && "1");
  put("orden", next.orden !== "destacados" && next.orden);
  put("vista", next.vista !== "tarjetas" && next.vista);
  put("pagina", next.pagina > 1 && String(next.pagina));
  const search = params.toString();
  return search ? `/?${search}` : "/";
}
