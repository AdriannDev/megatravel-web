import { formatTitle } from "../../content/title-case";
import { wordIssue, type WordCatalogs, type WordGeneral, type WordHotel, type WordIssue } from "./types";

export const labelKey = (value: string) => value.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase().replace(/\s+/g, " ");

type Named = { id: string; name: string };

function index<T extends Named>(values: T[], checkTime: () => void, alias?: (value: T) => string | null | undefined) {
  const results = new Map<string, T[]>();
  for (const value of values) {
    checkTime();
    const extra = alias?.(value);
    for (const key of new Set([labelKey(value.name), ...(extra ? [labelKey(extra)] : [])])) {
      const matches = results.get(key) ?? [];
      matches.push(value);
      results.set(key, matches);
    }
  }
  return results;
}

function resolveName<T extends Named>(
  table: Map<string, T[]>, name: string, issues: WordIssue[], field: string, row?: number,
) {
  const matches = table.get(labelKey(name));
  if (matches?.length === 1) return matches[0];
  const code = matches?.length ? "catalog_ambiguous" : "catalog_missing";
  if (row !== undefined) issues.push(wordIssue(code, field, row));
  else {
    const existing = issues.find((issue) => issue.code === code && issue.field === field);
    if (!existing) issues.push({ ...wordIssue(code, field), detail: name });
    else existing.detail = [...new Set([...(existing.detail?.split(", ") ?? []), name])].join(", ");
  }
  return undefined;
}

function cityIndex(countries: WordCatalogs["countries"], checkTime: () => void) {
  const cities = new Map<string, Named[]>();
  for (const country of countries) {
    const seen = new Set<string>();
    for (const name of country.cities) {
      checkTime();
      const key = labelKey(name);
      if (seen.has(key)) continue;
      seen.add(key);
      const matches = cities.get(key) ?? [];
      matches.push({ name, id: country.id });
      cities.set(key, matches);
    }
  }
  return cities;
}

export function wordCatalogReferences(catalogs: WordCatalogs, checkTime: () => void) {
  checkTime();
  const countries = index(catalogs.countries, checkTime, (country) => country.iso2);
  const airlines = index(catalogs.airlines, checkTime, (airline) => airline.iata);
  const categories = index(catalogs.hotelCategories, checkTime);
  const allCities = cityIndex(catalogs.countries, checkTime);
  const countryById = new Map(catalogs.countries.map((country) => [country.id, country]));
  const citiesByCountry = new Map<string, Map<string, Named[]>>();
  return {
    general(data: WordGeneral, issues: WordIssue[], sourceCities = data.cities) {
      const countryMatches = data.countries?.map((name) => resolveName(countries, name, issues, "countries"));
      const airlineMatches = data.airlines?.map((name) => resolveName(airlines, name, issues, "airlines"));
      const resolvedCountries = countryMatches?.filter((country) => country !== undefined);
      const resolvedAirlines = airlineMatches?.filter((airline) => airline !== undefined);
      if (resolvedCountries?.length) {
        data.countryIds = [...new Set(resolvedCountries.map(({ id }) => id))];
        data.countries = data.countries?.map((name, position) => countryMatches?.[position]?.name ?? name);
      }
      if (resolvedAirlines?.length) {
        data.airlineIds = [...new Set(resolvedAirlines.map(({ id }) => id))];
        data.airlines = data.airlines?.map((name, position) => airlineMatches?.[position]?.name ?? name);
      }
      if (sourceCities) {
        const cities = resolvedCountries?.length && resolvedCountries.length === data.countries?.length ?
          cityIndex([...new Map(resolvedCountries.map((country) => [country.id, country])).values()], checkTime) : allCities;
        data.cities = sourceCities.map((name) => formatTitle(resolveName(cities, name, issues, "cities")?.name ?? name));
      }
    },
    hotel(data: WordHotel, issues: WordIssue[], row: number) {
      const city = /^([^(]+?)(\s*\(.*\))?$/.exec(data.city);
      const name = city?.[1] ?? data.city;
      const suffix = city?.[2] ?? "";
      const likelyCountries = allCities.get(labelKey(name));
      const country = data.country
        ? resolveName(countries, data.country, issues, "country", row)
        : likelyCountries?.length === 1 ? countryById.get(likelyCountries[0].id) : undefined;
      if (country) {
        data.countryId = country.id;
        data.country = country.name;
        const cities = citiesByCountry.get(country.id) ?? cityIndex([country], checkTime);
        citiesByCountry.set(country.id, cities);
        const match = resolveName(cities, name, issues, "city", row);
        if (match) data.city = match.name + suffix;
      }
      const category = data.hotelCategory ? resolveName(categories, data.hotelCategory, issues, "hotelCategory") : undefined;
      if (category) {
        data.hotelCategoryId = category.id;
        data.hotelCategory = category.name;
      }
    },
  };
}
