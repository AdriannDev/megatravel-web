import { labelKey } from "./catalogs";
import type { WordElement } from "./document";
import { wordBlock, type WordPreview } from "./types";

export function conditionCandidate(elements: WordElement[], checkTime: () => void) {
  const data: WordPreview["blocks"]["conditions"]["data"] = [];
  let kind: "requisito" | "condicion" = "requisito";
  let pendingLabel: (typeof data)[number] | undefined;
  for (const element of elements) {
    const isTable = Array.isArray(element);
    const isHeading = !isTable && element.heading;
    const rows = isTable ? element : [[element.text]];
    for (const row of rows) {
      checkTime();
      const cells = row.map((cell) => cell.trim().replace(/\s+/g, " ")).filter(Boolean);
      if (!cells.length) continue;
      const [first, ...rest] = cells;
      const heading = labelKey(first);
      const headingKind = /^requisitos indispensables\b/.test(heading) ? "requisito"
        : /^(?:condiciones de pagos?|politicas de cancelacion)\b/.test(heading) ? "condicion" : undefined;
      if (headingKind) {
        kind = headingKind;
        pendingLabel = undefined;
        continue;
      }
      const body = rest.length ? first.replace(/:$/, "") + ": " + rest.join(" ") : first;
      const singleLine = !rest.length && !isHeading;
      const endsWithColon = body.endsWith(":");
      const shortLabel = singleLine && endsWithColon && body.length <= 50;
      if (pendingLabel && singleLine && !endsWithColon) {
        pendingLabel.body += " " + body;
        pendingLabel = undefined;
        continue;
      }
      const entry = { kind, body };
      data.push(entry);
      pendingLabel = shortLabel ? entry : undefined;
    }
  }
  return wordBlock(data, data.length > 0, []);
}
