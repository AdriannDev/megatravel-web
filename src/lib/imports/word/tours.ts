import type { WordElement } from "./document";
import { amount, otherCurrency, tableRows, usd } from "./tables";
import { wordBlock, wordIssue, type WordIssue, type WordPreview } from "./types";

const columns = {
  name: /^(?:excursion|detalle|tour|nombre)$/,
  body: /^des?cripcion(?: (?:del servicio|de servicios))?$/,
  price: /^(?:(?:precio )?(?:por )?pax\.?|precio|tarifa por persona)$/,
};
const taggedPrice = new RegExp(usd.source + "\\s*\\$?\\s*([\\d.,]+)", "gi");
const untaggedPrice = /^(?:(adultos?|niñ[oa]s?)\s+)?(\$?\s*\d[\d.,]*)(?:\s+(adultos?|niñ[oa]s?))?$/i;
const priceSeparator = /\n|(?<!\bS)(?:\/(?!\d)|(?<!\d)\/)/i;
const joinedPrices = new RegExp(taggedPrice.source + "(?=/\\d[\\d.,]*\\s+(?:adultos?|niñ[oa]s?)\\b)", "gi");
const numericQualifier = /^\d[\d.,]*\s+(?:años?|d[ií]as?|noches?|mes(?:es)?|pasajeros?|personas?|pax)\b/i;

function tourPrices(text: string) {
  const prices: { amount: number; qualifier: string }[] = [];
  let leading = "";
  let review = false;
  // Keep slashes inside dates unless the numbers have explicit price context.
  for (const part of text.replace(joinedPrices, "$& ").split(priceSeparator)) {
    const clean = part.replace(/\*+/g, "").replace(/\s+/g, " ").trim();
    if (!clean) continue;
    const matches = [...clean.matchAll(taggedPrice)];
    if (!matches.length) {
      const bare = otherCurrency.test(clean) ? null : untaggedPrice.exec(clean);
      const value = bare ? amount(bare[2]) : undefined;
      if (bare && value !== undefined) {
        prices.push({ amount: value, qualifier: [leading, bare[1], bare[3]].filter(Boolean).join(" ") });
        leading = "";
      } else {
        const previous = prices.at(-1);
        if (previous) previous.qualifier = [previous.qualifier, clean].filter(Boolean).join(" ");
        else leading = [leading, clean].filter(Boolean).join(" ");
        if (/^\d[\d.,]*\s+/.test(clean) && !numericQualifier.test(clean)) review = true;
      }
      continue;
    }
    for (const [i, match] of matches.entries()) {
      const value = amount(match[1]);
      const next = matches[i + 1];
      const following = clean.slice(match.index + match[0].length, next?.index).trim();
      if (next && !/^[\p{Pd}−]+$/u.test(following) || /^\/\d/.test(following)) review = true;
      if (value === undefined) {
        review = true;
        continue;
      }
      const before = i === 0 ? clean.slice(0, match.index).trim() : "";
      const qualifier = [leading, before, next ? "" : following].filter(Boolean).join(" ").replace(/^[\s:\p{Pd}−]+|[\s:\p{Pd}−]+$/gu, "");
      prices.push({ amount: value, qualifier });
      leading = "";
    }
  }
  return { prices: review ? prices.slice(0, 1) : prices, review };
}

export function tourCandidate(elements: WordElement[], checkTime: () => void) {
  const data: WordPreview["blocks"]["tours"]["data"] = [];
  const issues: WordIssue[] = [];
  let row = 0;
  for (const element of elements) {
    if (!Array.isArray(element)) continue;
    for (const { fields } of tableRows(element, columns, checkTime, ["body"], ["name", "body"])) {
      row++;
      const name = fields.name.replace(/\s+/g, " ");
      if (!name) continue;
      const body = fields.body;
      const { prices, review } = tourPrices(fields.price);
      if (!prices.length) {
        data.push({ name, body, amount: null });
        issues.push(wordIssue(fields.price ? "invalid" : "missing", "amount", row));
        continue;
      }
      if (review) issues.push(wordIssue("tour_price_review", "amount", row));
      for (const { amount, qualifier } of prices) {
        const suffix = !qualifier || (qualifier.startsWith("(") && qualifier.endsWith(")")) ? qualifier : `(${qualifier})`;
        data.push({ name: suffix ? `${name} ${suffix}` : name, body, amount });
      }
    }
  }
  return wordBlock(data, data.length > 0, issues);
}
