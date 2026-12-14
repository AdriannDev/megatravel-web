import { readFileSync } from "node:fs";
import { join } from "node:path";
import PDFDocument from "pdfkit";
import { DOCUMENT_LANGUAGE, DocumentTooLarge, MAX_DOCUMENT_BYTES, type ProgramDocument } from "./program";

const headingSizes = { h1: 22, h2: 16, h3: 13 };
const bodySize = 11;
const paragraphGap = 6;

export function renderPdf({ title, blocks }: ProgramDocument, checkDeadline: () => void): Promise<Buffer> {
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
      pdf.fillColor("#222222");
      for (const block of blocks) {
        checkDeadline();
        if (block.role === "list") {
          const list = pdf.struct("L");
          root.add(list);
          pdf.fontSize(bodySize);
          for (const item of block.items) {
            checkDeadline();
            pdf.list([item], { structParent: list, paragraphGap });
          }
          list.end();
          pdf.y += paragraphGap;
        } else {
          const heading = block.role !== "p";
          pdf.fontSize(block.role === "p" ? bodySize : headingSizes[block.role]);
          if (heading) {
            const minimumHeight = pdf.heightOfString(block.text) + 2 * bodySize + paragraphGap;
            const bottom = pdf.page.height - pdf.page.margins.bottom;
            if (pdf.y > pdf.page.margins.top && pdf.y + minimumHeight > bottom) pdf.addPage();
          }
          pdf.text(block.text, { structParent: root, structType: block.role.toUpperCase(), paragraphGap });
          pdf.y += paragraphGap;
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
