import { readFileSync } from "node:fs";
import { join } from "node:path";
import PDFDocument from "pdfkit";
import { documentColors, DOCUMENT_LANGUAGE, DocumentTooLarge, MAX_DOCUMENT_BYTES, type DocumentImage, type ProgramDocument } from "./program";

const bodySize = 11;
const textSizes = { h1: 29, h2: 16, h3: 13, day: 13, meta: 10, p: bodySize };
const paragraphGap = 6;
const colors = Object.fromEntries(Object.entries(documentColors).map(([name, hex]) => [name, `#${hex}`]));

function splitCell(pdf: PDFKit.PDFDocument, text: string, width: number, height: number) {
  if (pdf.heightOfString(text, { width }) <= height) return [text];

  // PDFKit can move a row to the next page but truncates a cell taller than a page.
  const parts: string[] = [];
  const characters = Array.from(text);
  let offset = 0;
  while (offset < characters.length) {
    let first = offset + 1;
    let last = Math.min(characters.length, offset + 8192);
    while (first < last) {
      const middle = Math.ceil((first + last) / 2);
      if (pdf.heightOfString(characters.slice(offset, middle).join(""), { width }) <= height) first = middle;
      else last = middle - 1;
    }
    if (first < characters.length) {
      const boundary = characters.slice(offset, first).findLastIndex((char) => /\s/u.test(char));
      if (boundary >= (first - offset) / 2) first = offset + boundary + 1;
    }
    parts.push(characters.slice(offset, first).join(""));
    offset = first;
  }
  return parts;
}

export function renderPdf({ title, blocks }: ProgramDocument, checkDeadline: () => void, image?: DocumentImage): Promise<Buffer> {
  const font = readFileSync(join(process.cwd(), "src/lib/documents/fonts/SourceSans3-Regular.otf"));
  const pdf = new PDFDocument({
    pdfVersion: "1.7",
    size: "A4",
    margin: 48,
    tagged: true,
    lang: DOCUMENT_LANGUAGE,
    displayTitle: true,
    info: { Title: title },
    font: "", // Defer font selection until the embedded font is set below.
  });
  pdf.font(font);

  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let bytes = 0;
    pdf.on("data", (chunk: Buffer) => {
      bytes += chunk.length;
      if (bytes > MAX_DOCUMENT_BYTES) {
        pdf.destroy(new DocumentTooLarge());
        return;
      }
      chunks.push(chunk);
    });
    pdf.once("error", reject);
    pdf.once("end", () => resolve(Buffer.concat(chunks, bytes)));

    try {
      // A single paragraph or list item can span several pages.
      pdf.on("pageAdded", checkDeadline);
      const root = pdf.struct("Document");
      pdf.addStructure(root);
      const left = pdf.page.margins.left;
      const width = pdf.page.width - left - pdf.page.margins.right;
      for (const [index, block] of blocks.entries()) {
        checkDeadline();
        if (block.role === "table") {
          pdf.fontSize(10);
          const options = {
            structParent: root, headerRows: 1, maxWidth: width,
            columnStyles: block.widths.map((percent) => width * percent / 100),
            defaultStyle: { padding: { top: 5, right: 7, bottom: 5, left: 7 }, border: 0.5, borderColor: colors.border },
          };
          const table = pdf.table(options);
          table.row(block.headers.map((text) => ({
            text, type: "TH" as const, scope: "Column", backgroundColor: colors.header, textColor: colors.title,
          })));
          const cellHeight = pdf.page.height - pdf.page.margins.top - pdf.page.margins.bottom - 40;
          for (const [rowIndex, row] of block.rows.entries()) {
            const backgroundColor = rowIndex % 2 ? colors.stripe : "#FFFFFF";
            const cells = row.map((text, column) => splitCell(pdf, text, options.columnStyles[column] - 14, cellHeight));
            const partCount = Math.max(...cells.map((cell) => cell.length));
            for (let part = 0; part < partCount; part++) {
              checkDeadline();
              table.row(cells.map((cell) => ({ text: cell[part] ?? "", backgroundColor, textColor: colors.body })));
            }
          }
          table.end();
          pdf.y += 10;
        } else if (block.role === "list") {
          const list = pdf.struct("L");
          root.add(list);
          pdf.fillColor(colors.body).fontSize(bodySize);
          for (const item of block.items) {
            checkDeadline();
            pdf.list([item], { structParent: list, paragraphGap });
          }
          list.end();
          pdf.y += paragraphGap;
        } else {
          const heading = block.role !== "p" && block.role !== "meta";
          const meta = block.role === "meta";
          const section = block.role === "h2";
          pdf.fontSize(textSizes[block.role]);
          if (heading) {
            const minimumHeight = pdf.heightOfString(block.text) + (blocks[index + 1]?.role === "table" ? 66 : 2 * bodySize + paragraphGap);
            const bottom = pdf.page.height - pdf.page.margins.bottom;
            if (pdf.y > pdf.page.margins.top && pdf.y + minimumHeight > bottom) pdf.addPage();
            if (section && pdf.y > pdf.page.margins.top) pdf.y += 4;
          }
            pdf.fillColor(block.role === "day" ? colors.accent : heading ? colors.title : meta ? colors.secondary : colors.body);
          const structType = heading ? block.role === "day" ? "H3" : block.role.toUpperCase() : "P";
          pdf.text(block.text, { structParent: root, structType });
          if (section) {
            pdf.markContent("Artifact", { type: "Layout" });
            pdf.save().strokeColor(colors.border).lineWidth(0.5).moveTo(left, pdf.y + 2).lineTo(left + width, pdf.y + 2).stroke().restore();
            pdf.endMarkedContent();
          }
          pdf.y += section ? 9 : meta ? 3 : paragraphGap;
          if (meta && blocks[index + 1]?.role !== "meta" && image) {
            const height = width * image.height / image.width;
            if (pdf.y + height + 16 > pdf.page.height - pdf.page.margins.bottom) pdf.addPage();
            pdf.y += 8;
            const figure = pdf.struct("Figure", { alt: image.alt });
            root.add(figure);
            figure.add(pdf.markStructureContent("Figure"));
            pdf.image(image.bytes, left, pdf.y, { width });
            pdf.endMarkedContent();
            figure.end();
            pdf.y += height + 11;
          }
        }
        if (bytes + pdf.readableLength > MAX_DOCUMENT_BYTES) throw new DocumentTooLarge();
      }
      checkDeadline();
      root.end();
      pdf.end();
    } catch (error) {
      pdf.destroy();
      reject(error);
    }
  });
}
