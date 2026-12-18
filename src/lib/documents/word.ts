import {
  BorderStyle, Document, HeadingLevel, ImageRun, Packer, Paragraph, ShadingType, Table, TableCell, TableLayoutType, TableRow, TextRun, WidthType,
} from "docx";
import { documentColors as colors, DOCUMENT_LANGUAGE, type DocumentImage, type ProgramDocument } from "./program";

const headings = { h1: HeadingLevel.HEADING_1, h2: HeadingLevel.HEADING_2, h3: HeadingLevel.HEADING_3, day: HeadingLevel.HEADING_3 };
const language = { value: DOCUMENT_LANGUAGE };
const pageWidth = 11906;
const pageMargin = 960;
const contentWidth = pageWidth - 2 * pageMargin;
const rule = { style: BorderStyle.SINGLE, size: 4, color: colors.border } as const;

function runs(text: string, format?: { color: string; bold?: boolean; size?: number }) {
  return text.split("\n").map((line, index) => new TextRun({ ...format, text: line, break: index ? 1 : undefined, language }));
}

export function renderWord({ title, blocks }: ProgramDocument, checkDeadline: () => void, image?: DocumentImage): Promise<Buffer> {
  const children: (Paragraph | Table)[] = [];
  for (const [index, block] of blocks.entries()) {
    checkDeadline();
    if (block.role === "table") {
      const columnWidths = block.widths.map((percent) => Math.round(contentWidth * percent / 100));
      columnWidths[columnWidths.length - 1] += contentWidth - columnWidths.reduce((sum, width) => sum + width, 0);
      const rows = [block.headers, ...block.rows].map((row, rowIndex) => {
        checkDeadline();
        const header = rowIndex === 0;
        return new TableRow({
          tableHeader: header || undefined, cantSplit: header || undefined,
          children: row.map((value, column) => new TableCell({
            width: { size: columnWidths[column], type: WidthType.DXA },
            shading: { type: ShadingType.CLEAR, fill: header ? colors.header : rowIndex % 2 === 0 ? colors.stripe : "FFFFFF" },
            children: [new Paragraph({
              spacing: { after: 0 }, keepNext: header, widowControl: true,
              children: runs(value, { color: header ? colors.title : colors.body, bold: header, size: 20 }),
            })],
          })),
        });
      });
      children.push(new Table({
        rows, columnWidths, layout: TableLayoutType.FIXED, width: { size: contentWidth, type: WidthType.DXA },
        margins: { top: 100, right: 140, bottom: 100, left: 140 },
        borders: { top: rule, bottom: rule, left: rule, right: rule, insideHorizontal: rule, insideVertical: rule },
      }));
    } else if (block.role === "list") {
      for (const item of block.items) {
        checkDeadline();
        children.push(new Paragraph({ bullet: { level: 0 }, children: runs(item), widowControl: true }));
      }
    } else {
      const { role } = block;
      const meta = role === "meta";
      const heading = role === "p" || meta ? undefined : headings[role];
      const format = meta ? { color: colors.secondary, size: 20 } : block.role === "day" ? { color: colors.accent, bold: true } : undefined;
      children.push(new Paragraph({
        heading, children: runs(block.text, format), keepNext: !!heading || meta, widowControl: true,
        ...(meta ? { spacing: { after: 70 } } : {}),
        ...(block.role === "h2" ? { border: { bottom: { ...rule, space: 4 } } } : {}),
      }));
      if (meta && blocks[index + 1]?.role !== "meta" && image) {
        const width = Math.floor(contentWidth / 15);
        children.push(new Paragraph({
          spacing: { before: 180, after: 220 },
          children: [new ImageRun({
            type: "jpg", data: image.bytes, transformation: { width, height: Math.round(width * image.height / image.width) },
            altText: { name: "Imagen principal", title: "Imagen principal", description: image.alt },
          })],
        }));
      }
    }
  }
  checkDeadline();
  return Packer.toBuffer(new Document({
    title,
    creator: "",
    lastModifiedBy: "",
    styles: {
      default: {
        document: { run: { font: "Arial", color: colors.body, size: 22, language }, paragraph: { spacing: { after: 120 } } },
        heading1: { run: { font: "Arial", color: colors.title, size: 56, bold: true }, paragraph: { spacing: { before: 100, after: 150 } } },
        heading2: { run: { font: "Arial", color: colors.title, size: 30, bold: true }, paragraph: { spacing: { before: 250, after: 140 } } },
        heading3: { run: { font: "Arial", color: colors.title, size: 24, bold: true }, paragraph: { spacing: { before: 140, after: 80 } } },
      },
    },
    sections: [{
      properties: { page: { size: { width: pageWidth, height: 16838 }, margin: { top: pageMargin, right: pageMargin, bottom: pageMargin, left: pageMargin } } },
      children,
    }],
  }));
}
