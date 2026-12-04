// Spec 009 R15 (RF-66). Pure: no server imports, so the editor uses it in the browser before saving.
// Nothing here is saved; lines that are not understood come back in `invalid` (1-based line number) for the editor to flag.

export type InvalidLine = { line: number; text: string };
export type PastedDay = { day: number; title: string; body: string };

// «Día 1», «DÍA 2:», «dia 3 -», …; the rest of the header line is the day title.
const DAY_HEADER = /^\s*d[ií]a\s+(\d+)\s*[:.\-–—]?\s*(.*)$/iu;

const lines = (text: string) => text.replace(/\r\n?/g, "\n").split("\n");

/** Splits pasted itinerary text into days by their «Día N» headers; lines outside a valid 1..366 day are invalid. */
export function splitItinerary(text: string): { days: PastedDay[]; invalid: InvalidLine[] } {
  const days: (PastedDay & { lines: string[] })[] = [];
  const invalid: InvalidLine[] = [];
  let current: (PastedDay & { lines: string[] }) | null = null;
  lines(text).forEach((raw, index) => {
    const header = DAY_HEADER.exec(raw);
    if (header) {
      const day = Number(header[1]);
      if (day >= 1 && day <= 366) {
        current = { day, title: header[2].trim(), body: "", lines: [] };
        days.push(current);
      } else {
        current = null;
        invalid.push({ line: index + 1, text: raw });
      }
    } else if (current) current.lines.push(raw.trim());
    else if (raw.trim()) invalid.push({ line: index + 1, text: raw });
  });
  return { days: days.map(({ lines: body, ...day }) => ({ ...day, body: body.join("\n").trim() })), invalid };
}

/**
 * Turns a table pasted from Excel into rows of trimmed cells. The separator is a tab if any line has one,
 * else `;` if any line has one, else `,`. Blank lines are skipped. A line whose cell count differs from
 * `columns` (default: the first non-blank line's count) or that has an empty cell is invalid.
 */
export function parseTable(text: string, columns?: number): { rows: string[][]; invalid: InvalidLine[] } {
  const all = lines(text);
  const separator = ["\t", ";", ","].find((candidate) => all.some((line) => line.includes(candidate))) ?? "\t";
  const rows: string[][] = [];
  const invalid: InvalidLine[] = [];
  let expected = columns;
  all.forEach((raw, index) => {
    if (!raw.trim()) return;
    const cells = raw.split(separator).map((cell) => cell.trim());
    expected ??= cells.length;
    if (cells.length === expected && cells.every(Boolean)) rows.push(cells);
    else invalid.push({ line: index + 1, text: raw });
  });
  return { rows, invalid };
}
