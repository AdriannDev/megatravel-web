import { labelKey } from "./catalogs";
import type { WordElement } from "./document";
import { wordBlock, type WordPreview } from "./types";

export function conditionCandidate(elements: WordElement[], checkTime: () => void) {
  const data: WordPreview["blocks"]["conditions"]["data"] = [];
  let kind: "requisito" | "condicion" = "requisito";
  for (const element of elements) {
    const rows = Array.isArray(element) ? element : [[element.text]];
    for (const row of rows) {
      checkTime();
      const cells = row.map((cell) => cell.trim().replace(/\s+/g, " ")).filter(Boolean);
      if (!cells.length) continue;
      const heading = labelKey(cells[0]).replace(/:$/, "");
      if (/^requisitos indispensables\b/.test(heading)) {
        kind = "requisito";
      } else if (/^(?:condiciones de pago\b|politicas de cancelacion\b)/.test(heading)) {
        kind = "condicion";
      } else {
        const [first, ...rest] = cells;
        const body = rest.length ? first.replace(/:$/, "") + ": " + rest.join(" ") : first;
        data.push({ kind, body });
      }
    }
  }
  return wordBlock(data, data.length > 0, []);
}
