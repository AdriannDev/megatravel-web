import type { ProgramCardImage } from "../../components/programs/program-card";
import type { ProgramJson } from "./export";

// Spec 003 Parte 2 §6: URL contract of the public catalog `/`. Pure, no database: Client Components may import it.

export const CATALOG_PAGE_SIZE = 12;

/** Inclusive day bounds of each duration range (R11). */
export const CATALOG_DURATIONS = { "1-7": [1, 7], "8-14": [8, 14], "15+": [15, Infinity] } as const;
export type CatalogDurationRange = keyof typeof CATALOG_DURATIONS;

const SORTS = ["proxima", "precio_asc", "precio_desc", "duracion_asc"] as const;
export type CatalogSort = (typeof SORTS)[number];

export type CatalogQuery = {
  q: string;
  pais: string | null;
  zona: string | null;
  /** "YYYY-MM" */
  mes: string | null;
  duracion: CatalogDurationRange | null;
  categoria: string | null;
  /** "activas" or the exact label of a promotion active today. */
  promocion: string | null;
  crucero: boolean;
  orden: CatalogSort;
  /** Integer >= 1; the loader caps it at the last page. */
  pagina: number;
};

export type CatalogFacetOptions = {
  countries: string[];
  zones: string[];
  /** "YYYY-MM", ascending. */
  months: string[];
  categories: string[];
  /** Labels of promotions active today. */
  promotions: string[];
  hasCruises: boolean;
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
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const PAGE = /^\d+$/;

/** R11, R18: a filter value the parser accepts; facets offer only these, so no option is dropped on the way back. */
export const isCatalogValue = (value: string) => value !== "" && value === value.trim() && [...value].length <= VALUE_MAX;

const isOneOf = <T extends string>(values: readonly T[], value: string): value is T => (values as readonly string[]).includes(value);

/** R12, R18: validates and bounds every parameter; unknown or malformed values fall back to the neutral option. */
export function parseCatalogParams(raw: RawCatalogParams): CatalogQuery {
  const read = (key: string) => {
    const value = raw[key];
    return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
  };
  const text = (key: string) => {
    const value = read(key);
    return isCatalogValue(value) ? value : null;
  };
  const mes = read("mes");
  const duracion = read("duracion");
  const orden = read("orden");
  const pagina = read("pagina");
  return {
    // Cut by code points and drop lone surrogates, so the same q comes back after URL encoding.
    q: [...read("q").toWellFormed()].slice(0, Q_MAX).join("").trim(),
    pais: text("pais"),
    zona: text("zona"),
    mes: MONTH.test(mes) ? mes : null,
    duracion: isOneOf(Object.keys(CATALOG_DURATIONS) as CatalogDurationRange[], duracion) ? duracion : null,
    categoria: text("categoria"),
    promocion: text("promocion"),
    crucero: ["1", "true"].includes(read("crucero")),
    orden: isOneOf(SORTS, orden) ? orden : "proxima",
    pagina: PAGE.test(pagina) && Number(pagina) >= 1 ? Math.min(Number(pagina), Number.MAX_SAFE_INTEGER) : 1,
  };
}

/**
 * R12, R13: URL of `query` with `changes` applied. Changing anything but `pagina` goes back to page 1. Empty and default
 * values are left out, in a fixed order, so the same query always gives the same URL.
 */
export function buildCatalogHref(query: CatalogQuery, changes: Partial<CatalogQuery> = {}): string {
  const next = { ...query, ...changes };
  if (Object.keys(changes).some((key) => key !== "pagina")) next.pagina = 1;
  const params = new URLSearchParams();
  const put = (key: string, value: string | null | false) => {
    if (value) params.set(key, value);
  };
  put("q", next.q);
  put("pais", next.pais);
  put("zona", next.zona);
  put("mes", next.mes);
  put("duracion", next.duracion);
  put("categoria", next.categoria);
  put("promocion", next.promocion);
  put("crucero", next.crucero && "1");
  put("orden", next.orden !== "proxima" && next.orden);
  put("pagina", next.pagina > 1 && String(next.pagina));
  const search = params.toString();
  return search ? `/?${search}` : "/";
}
