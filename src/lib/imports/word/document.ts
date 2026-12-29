import { SaxesParser, type SaxesTagNS } from "saxes";
import { WordReadError } from "./package";

const WORD_NAMESPACES = new Set([
  "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
  "http://purl.oclc.org/ooxml/wordprocessingml/main",
]);
const OMIT = new Set(["altChunk", "del", "drawing", "moveFrom", "object", "pict", "tblPr", "tcPrChange", "trPrChange", "txbxContent"]);
const MAX_GRID_COLUMNS = 63;

type GridCell = { text: string; span: number };
type WordRow = string[] & { merged?: Map<number, GridCell> };

type WordParagraph = { text: string; heading: boolean };
export type WordElement = WordParagraph | WordRow[];

function wordAttribute(tag: SaxesTagNS) {
  return Object.values(tag.attributes).find((attr) => attr.local === "val" && WORD_NAMESPACES.has(attr.uri))?.value;
}

function gridWidth(tag: SaxesTagNS, fallback: number) {
  const value = Number(wordAttribute(tag));
  if (!Number.isInteger(value) || value < 0) return fallback;
  if (value > MAX_GRID_COLUMNS) throw new WordReadError("xml_limit");
  return value;
}

export function wordDocument() {
  const elements: WordElement[] = [];
  const parser = new SaxesParser({ xmlns: true });
  const path: string[] = [];
  let body = false;
  let sawBody = false;
  let omittedAt = 0;
  let table: WordRow[] | undefined;
  let row: WordRow | undefined;
  let previousMerges = new Map<number, GridCell>();
  let cell: string[] | undefined;
  let span = 1;
  let merge: "restart" | "continue" | undefined;
  let paragraph: { pieces: string[]; heading: boolean } | undefined;
  const addText = (text: string) => {
    if (!omittedAt && path.at(-1) === "t") paragraph?.pieces.push(text);
  };

  const open = (tag: SaxesTagNS) => {
    const local = WORD_NAMESPACES.has(tag.uri) ? tag.local : "";
    path.push(local);
    const depth = path.length;
    if (depth > 128) throw new WordReadError("xml_limit");
    if (depth === 1 && local !== "document") throw new WordReadError("invalid_document");
    if (depth === 2 && local === "body") {
      if (sawBody) throw new WordReadError("invalid_document");
      sawBody = body = true;
      return;
    }
    if (!body || omittedAt) return;
    // An embedded or nested table is not a row of the program's top-level table.
    if (OMIT.has(local) || (local === "tbl" && table)) {
      omittedAt = depth;
      return;
    }
    switch (local) {
      case "tbl":
        table = [];
        previousMerges = new Map();
        break;
      case "tr": if (table) row = []; break;
      case "tc":
        if (row) cell = [];
        span = 1;
        merge = undefined;
        break;
      case "gridBefore":
        if (row && path.at(-2) === "trPr") row.push(...Array<string>(gridWidth(tag, 0)).fill(""));
        break;
      case "gridSpan":
        if (cell && path.at(-2) === "tcPr") span = gridWidth(tag, 1) || 1;
        break;
      case "vMerge":
        if (cell && path.at(-2) === "tcPr") merge = wordAttribute(tag) === "restart" ? "restart" : "continue";
        break;
      case "p": paragraph = { pieces: [], heading: false }; break;
      case "pStyle": {
        if (paragraph && /^(?:heading|t[ií]tulo)[\s_-]*[1-9]$/i.test(wordAttribute(tag) ?? "")) paragraph.heading = true;
        break;
      }
      case "tab": paragraph?.pieces.push("\t"); break;
      case "br":
      case "cr": paragraph?.pieces.push("\n"); break;
    }
  };
  const close = () => {
    const depth = path.length;
    const local = path.pop();
    if (omittedAt) {
      if (omittedAt === depth) omittedAt = 0;
      return;
    }
    if (!body) return;
    switch (local) {
      case "body": if (depth === 2) body = false; break;
      case "p":
        if (paragraph) {
          const text = paragraph.pieces.join("").trim();
          if (text && cell) cell.push(text);
          else if (text && !table) elements.push({ text, heading: paragraph.heading });
          paragraph = undefined;
        }
        break;
      case "tc": {
        if (cell && row) {
          const column = row.length;
          const text = cell.join("\n");
          const previous = previousMerges.get(column);
          if (merge === "restart") (row.merged ??= new Map()).set(column, { text, span });
          else if (merge === "continue" && previous?.span === span) (row.merged ??= new Map()).set(column, previous);
          row.push(merge === "continue" ? "" : text, ...Array<string>(span - 1).fill(""));
        }
        cell = undefined;
        break;
      }
      case "tr":
        if (row && table) {
          previousMerges = row.merged ?? new Map();
          table.push(row);
        }
        row = undefined;
        break;
      case "tbl":
        if (table?.length) elements.push(table);
        table = undefined;
        break;
    }
  };
  parser.on("opentag", open);
  parser.on("closetag", close);
  parser.on("text", addText);
  parser.on("cdata", addText);
  parser.on("end", () => { if (!sawBody) throw new WordReadError("invalid_document"); });
  return { elements, parser };
}
