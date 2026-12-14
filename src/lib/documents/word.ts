import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";
import { DOCUMENT_LANGUAGE, type ProgramDocument } from "./program";

const headings = { h1: HeadingLevel.HEADING_1, h2: HeadingLevel.HEADING_2, h3: HeadingLevel.HEADING_3 };
const language = { value: DOCUMENT_LANGUAGE };

function runs(text: string) {
  return text.split("\n").map((line, index) => new TextRun({ text: line, break: index ? 1 : undefined, language }));
}

export function renderWord({ title, blocks }: ProgramDocument, checkDeadline: () => void): Promise<Buffer> {
  const children: Paragraph[] = [];
  for (const block of blocks) {
    checkDeadline();
    if (block.role === "list") {
      for (const item of block.items) {
        checkDeadline();
        children.push(new Paragraph({ bullet: { level: 0 }, children: runs(item), widowControl: true }));
      }
    } else {
      const heading = block.role === "p" ? undefined : headings[block.role];
      children.push(new Paragraph({ heading, children: runs(block.text), keepNext: !!heading, widowControl: true }));
    }
  }
  checkDeadline();
  return Packer.toBuffer(new Document({
    title,
    creator: "",
    lastModifiedBy: "",
    styles: {
      default: {
        document: { run: { font: "Arial", color: "222222", size: 22, language }, paragraph: { spacing: { after: 120 } } },
        heading1: { run: { font: "Arial", color: "222222", size: 40, bold: true }, paragraph: { spacing: { before: 100, after: 160 } } },
        heading2: { run: { font: "Arial", color: "222222", size: 30, bold: true }, paragraph: { spacing: { before: 240, after: 100 } } },
        heading3: { run: { font: "Arial", color: "222222", size: 24, bold: true }, paragraph: { spacing: { before: 140, after: 80 } } },
      },
    },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 } } },
      children,
    }],
  }));
}
