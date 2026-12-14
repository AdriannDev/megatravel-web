import { SaxesParser, type SaxesTagNS } from "saxes";
import { WordReadError } from "./package";

const WORD_NAMESPACES = new Set([
  "http://schemas.openxmlformats.org/wordprocessingml/2006/main",
  "http://purl.oclc.org/ooxml/wordprocessingml/main",
]);
const OMIT = new Set(["altChunk", "del", "drawing", "moveFrom", "object", "pict", "tblPr", "tcPr", "txbxContent"]);

type WordParagraph = { text: string; heading: boolean };
export type WordElement = WordParagraph | string[][];

export function wordDocument() {
  const elements: WordElement[] = [];
  const parser = new SaxesParser({ xmlns: true });
  const path: string[] = [];
  let body = false;
  let sawBody = false;
  let omittedAt = 0;
  let table: string[][] | undefined;
  let row: string[] | undefined;
  let cell: string[] | undefined;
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
      case "tbl": table = []; break;
      case "tr": if (table) row = []; break;
      case "tc": if (row) cell = []; break;
      case "p": paragraph = { pieces: [], heading: false }; break;
      case "pStyle": {
        const style = Object.values(tag.attributes).find((attr) => attr.local === "val" && WORD_NAMESPACES.has(attr.uri));
        if (paragraph && /^(?:heading|t[ií]tulo)[\s_-]*[1-9]$/i.test(style?.value ?? "")) paragraph.heading = true;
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
      case "tc":
        if (cell && row) row.push(cell.join("\n"));
        cell = undefined;
        break;
      case "tr":
        if (row && table) table.push(row);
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
