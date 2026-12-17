import type { WordElement } from "./document";
import { amount, otherCurrency, tableRows, usd } from "./tables";
import { wordBlock, wordIssue, type WordIssue, type WordPreview } from "./types";

const columns = {
  name: /^(?:excursion|detalle|tour)$/,
  body: /^des?cripcion(?: (?:del servicio|de servicios))?$/,
  price: /^(?:(?:precio )?(?:por )?pax\.?|precio)$/,
};
const taggedPrice = new RegExp(usd.source + "\\s*\\$?\\s*([\\d.,]+)", "gi");

function tourPrices(text: string) {
  const clean = text.replace(/\*+/g, "").replace(/\s+/g, " ").trim();
  const matches = [...clean.matchAll(taggedPrice)];
  if (!matches.length) {
    const value = otherCurrency.test(clean) ? undefined : amount(clean);
    return value === undefined ? [] : [{ amount: value, qualifier: "" }];
  }
  return matches.flatMap((match, i) => {
    const value = amount(match[1]);
    const following = clean.slice(match.index + match[0].length, matches[i + 1]?.index).trim();
    const leading = i === 0 ? clean.slice(0, match.index).trim() : "";
    const qualifier = [leading, following].filter(Boolean).join(" ").replace(/^[\s:–—-]+|[\s:–—-]+$/g, "");
    return value === undefined ? [] : [{ amount: value, qualifier }];
  });
}

export function tourCandidate(elements: WordElement[], checkTime: () => void) {
  const data: WordPreview["blocks"]["tours"]["data"] = [];
  const issues: WordIssue[] = [];
  let row = 0;
  for (const element of elements) {
    if (!Array.isArray(element)) continue;
    for (const { fields } of tableRows(element, columns, checkTime)) {
      row++;
      const name = fields.name.replace(/\s+/g, " ");
      const body = fields.body;
      const prices = tourPrices(fields.price);
      if (!prices.length) {
        data.push({ name, body, amount: null });
        issues.push(wordIssue(fields.price ? "invalid" : "missing", "amount", row));
        continue;
      }
      for (const { amount, qualifier } of prices) {
        data.push({ name: qualifier ? name + " (" + qualifier + ")" : name, body, amount });
      }
    }
  }
  return wordBlock(data, data.length > 0, issues);
}
