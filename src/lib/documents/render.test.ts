import { inflateRawSync, inflateSync } from "node:zlib";
import PDFDocument from "pdfkit";
import sharp from "sharp";
import { afterEach, expect, test, vi } from "vitest";
import { MAX_DOCUMENT_BYTES, projectProgramDocument } from "./program";
import { sampleProgram } from "./program-fixture";
import { renderProgramDocument } from "./render";

function entry(zip: Buffer, name: string): string {
  // Packer writes the entry sizes in the ZIP central directory.
  const end = zip.lastIndexOf(Buffer.from("504b0506", "hex"));
  let offset = zip.readUInt32LE(end + 16);
  const entries = zip.readUInt16LE(end + 10);
  for (let index = 0; index < entries; index++) {
    const nameSize = zip.readUInt16LE(offset + 28);
    const filename = zip.toString("utf8", offset + 46, offset + 46 + nameSize);
    if (name === filename) {
      const size = zip.readUInt32LE(offset + 20);
      const local = zip.readUInt32LE(offset + 42);
      const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
      const data = zip.subarray(start, start + size);
      return (zip.readUInt16LE(offset + 10) === 8 ? inflateRawSync(data) : data).toString("utf8");
    }
    offset += 46 + nameSize + zip.readUInt16LE(offset + 30) + zip.readUInt16LE(offset + 32);
  }
  throw new Error(`Missing DOCX entry ${name}`);
}

function expectOrdered(text: string, fragments: string[]) {
  let end = 0;
  for (const fragment of fragments) {
    const start = text.indexOf(fragment, end);
    expect(start, `ordered fragment "${fragment}"`).toBeGreaterThanOrEqual(end);
    end = start + fragment.length;
  }
}

function pdfTextCalls() {
  const text = vi.spyOn(PDFDocument.prototype, "text");
  const list = vi.spyOn(PDFDocument.prototype, "list");
  // Keep the order between PDFKit's two native writing APIs.
  return () => [
    ...text.mock.calls.map(([value], i) => ({ value, order: text.mock.invocationCallOrder[i] })),
    ...list.mock.calls.map(([value], i) => ({
      value: Array.isArray(value) ? value.join("\n") : String(value),
      order: list.mock.invocationCallOrder[i],
    })),
  ].sort((a, b) => a.order - b.order).map(({ value }) => value).join("\n");
}

const noDeadline = () => {};
const privateText = /mega\s*travel|logo\.png|\/admin\/|#fa6620|retirementDate|quota/i;
const galleryPhoto = { url: "https://media.example/galeria.jpg", alt: "Vista de la cordillera" };

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

test("los descriptivos incrustan una sola foto de la galería y cuatro tablas accesibles", async () => {
  const jpeg = await sharp({ create: { width: 2400, height: 1400, channels: 3, background: "#46677c" } }).jpeg().toBuffer();
  vi.stubGlobal("fetch", vi.fn(async () => new Response(new Uint8Array(jpeg))));
  const document = projectProgramDocument(sampleProgram, "word");
  const word = await renderProgramDocument(document, "word", noDeadline, galleryPhoto);
  const pdf = await renderProgramDocument(document, "pdf", noDeadline, galleryPhoto);

  expect(word.byteLength).toBeLessThan(MAX_DOCUMENT_BYTES);
  expect(pdf.byteLength).toBeLessThan(MAX_DOCUMENT_BYTES);
  const xml = entry(word, "word/document.xml");
  expect(xml.match(/<w:tbl>/g)).toHaveLength(4);
  expect(xml.match(/<w:tblHeader\b/g)).toHaveLength(4);
  expect(xml.match(/<w:drawing>/g)).toHaveLength(1);
  expect(xml).toContain('descr="Vista de la cordillera"');
  expectOrdered(xml, ["Cusco · Andes · Perú · Pisac", "<w:drawing>", "Itinerario", "<w:tbl>", "Precio doble", "Estado", "Antes: USD 1,450"]);
  expect(xml).not.toMatch(privateText);

  const bytes = pdf.toString("latin1");
  expect(bytes.match(/\/Subtype \/Image\n/g)).toHaveLength(1);
  expect(bytes).toContain("/Width 1200");
  expect(bytes).toContain("/S /Figure\n");
  expect(bytes).toContain("/Alt (Vista de la cordillera)");
  expect(bytes.match(/\/S \/Table\n/g)).toHaveLength(4);
  expect(bytes.match(/\/S \/TH\n/g)).toHaveLength(11);
  expect(bytes.match(/\/S \/TD\n/g)).toHaveLength(11);
  expect(bytes).toContain("/Scope /Column");
});

test("un error de almacenamiento conserva el Word y la tabla", async () => {
  const fetch = vi.fn().mockRejectedValue(new Error("Almacenamiento no disponible"));
  vi.stubGlobal("fetch", fetch);
  const document = projectProgramDocument(sampleProgram, "word");
  const xml = entry(await renderProgramDocument(document, "word", noDeadline, galleryPhoto), "word/document.xml");
  expect(fetch).toHaveBeenCalledOnce();
  expect(xml).not.toContain("<w:drawing>");
  expect(xml).toContain("<w:tbl>");
});

test("una descarga de imagen lenta se cancela a los 1,5 s y el PDF sale sin foto", async () => {
  vi.useFakeTimers();
  const fetch = vi.fn<typeof globalThis.fetch>(() => new Promise<Response>(() => {}));
  vi.stubGlobal("fetch", fetch);
  const document = projectProgramDocument(sampleProgram, "pdf");
  const render = renderProgramDocument(document, "pdf", noDeadline, galleryPhoto);
  await vi.advanceTimersByTimeAsync(1500);
  expect(fetch.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
  const pdf = (await render).toString("latin1");
  expect(pdf).not.toContain("/Subtype /Image");
  expect(pdf).toContain("/S /Table\n");
});

test("las tablas multipágina repiten sus cabeceras y conservan las celdas largas", async () => {
  const pdfText = pdfTextCalls();
  const lastHotel = `${"Nombre extenso del hotel en la montaña ".repeat(2)} 24`;
  const program = {
    ...sampleProgram,
    departures: Array.from({ length: 25 }, (_, index) => ({ ...sampleProgram.departures[0], priceCondition: `Condición ${index + 1}` })),
    hotels: Array.from({ length: 24 }, () => ({ ...sampleProgram.hotels[0], hotel: lastHotel })),
    rates: [{ ...sampleProgram.rates[0], label: `${"Descripción de la habitación familiar.\n".repeat(90)}Fin de la descripción.` }],
  };
  const document = projectProgramDocument(program, "pdf");
  const pdf = (await renderProgramDocument(document, "pdf", noDeadline)).toString("latin1");
  expect(pdf).toMatch(/\/Count [2-9]\d*/);
  expect((pdfText().match(/Precio doble/g) ?? []).length).toBeGreaterThan(1);
  expect((pdfText().match(/^Categoría$/gm) ?? []).length).toBeGreaterThan(1);
  expect(pdfText()).toContain("Condición 25");
  expect(pdfText()).toContain(lastHotel);
  expect((pdfText().match(/^Precio$/gm) ?? []).length).toBeGreaterThan(2);
  expect(pdfText()).toContain("Fin de la descripción.");
});

test("los elementos etiquetados conservan su color tras los saltos de página", async () => {
  const pdf = (await renderProgramDocument({
    title: "Paginación",
    blocks: [
      { role: "p", text: Array(49).fill("Párrafo previo.").join("\n") },
      { role: "h2", text: "Hoteles" },
      { role: "table", widths: [100], headers: ["Hotel"], rows: Array.from({ length: 32 }, (_, index) => [`Hotel ${index + 1}`]) },
      { role: "p", text: Array(65).fill("Párrafo largo.").join("\n") },
      { role: "list", items: Array.from({ length: 65 }, (_, index) => `Viñeta ${index + 1}`) },
    ],
  }, "pdf", noDeadline)).toString("latin1");
  const pages = Array.from(pdf.matchAll(/\/Contents (\d+) 0 R/g), ([, reference]) => {
    const object = pdf.indexOf(`\n${reference} 0 obj\n`);
    const stream = pdf.indexOf("\nstream\n", object);
    const length = Number(pdf.slice(object, stream).match(/\/Length (\d+)/)?.[1]);
    const start = stream + "\nstream\n".length;
    return inflateSync(Buffer.from(pdf.slice(start, start + length), "latin1")).toString();
  });
  const blue = `${[6, 59, 128].map((channel) => channel / 255).join(" ")} scn\n`;
  const body = `${Array(3).fill(34 / 255).join(" ")} scn\n`;

  expectOrdered(pages[1].split("\nEMC\n", 1)[0], [blue, "/H2 <<\n/MCID 0\n>> BDC", " TJ\n"]);
  expectOrdered(pages[2], ["/Type /Pagination", blue, " TJ\n", "/TD <<", body, " TJ\n"]);
  expectOrdered(pages[3], ["/P <<", body, " TJ\n"]);
  expectOrdered(pages[4], [body, "/Lbl <<", "\nf\n", "/LBody <<", " TJ\n"]);
  for (const tag of ["H2", "TH", "TD", "P", "Lbl", "LBody"]) expect(pdf).toContain(`/S /${tag}\n`);
});

test("DOCX y PDF comparten el descriptivo público en el orden de D1", async () => {
  const renderedPdfText = pdfTextCalls();
  const projected = projectProgramDocument(sampleProgram, "word");
  expect(projectProgramDocument(sampleProgram, "pdf")).toEqual(projected);
  const [word, pdf] = await Promise.all([
    renderProgramDocument(projected, "word", noDeadline),
    renderProgramDocument(projected, "pdf", noDeadline),
  ]);

  const xml = entry(word, "word/document.xml");
  const wordText = xml.replace(/<[^>]+>/g, "\n");
  const expected = [
    "Perú en otoño", "MTPE-1234", "5 días / 4 noches", "Cusco · Andes · Perú · Pisac",
    "Itinerario", "Día 1 · Llegada a Cusco", "Recepción en el aeropuerto.", "Traslado al hotel.",
    "Incluye", "Desayuno", "No incluye", "Gastos personales", "Requisitos", "Identificación vigente",
    "Salidas vigentes", "12 oct. 2030", "16 oct. 2030", "USD 1,299.50", "Por persona en habitación doble",
    "Hoteles", "Portal de los Andes", "Alojamiento o similar", "Tarifas", "Habitación triple",
    "Precios por persona", "Suplementos", "Habitación individual", "Sujeto a confirmación",
    "Tours opcionales", "Visita al valle", "Visita guiada a Pisac.", "USD 89.50",
    "Condiciones", ...sampleProgram.conditions,
  ];
  for (const text of [wordText, renderedPdfText()]) {
    expectOrdered(text, expected);
    expect(text).not.toMatch(privateText);
    expect(text).not.toContain(sampleProgram.legalNotice);
  }
  expect(xml).toContain('<w:pStyle w:val="Heading1"/>');
  expect(xml).toContain('<w:pStyle w:val="Heading2"/>');
  expect(xml).toContain('<w:pStyle w:val="Heading3"/>');
  expect(xml).toContain("<w:numPr>");
  expect(xml).toContain('<w:lang w:val="es-PE"/>');
  expect(entry(word, "word/numbering.xml")).toContain('w:val="bullet"');
  const core = entry(word, "docProps/core.xml");
  expect(core).toContain("<dc:title>Descriptivo de viaje</dc:title>");
  expect(core).not.toMatch(privateText);
  expect(entry(word, "word/_rels/document.xml.rels")).not.toMatch(/image|hyperlink/i);

  const pdfBytes = pdf.toString("latin1");
  expect(pdfBytes).toMatch(/^%PDF-1\.7/);
  expect(pdfBytes).toContain("(Descriptivo de viaje)");
  expect(pdfBytes).toContain("/Lang (es-PE)");
  expect(pdfBytes).toContain("/Marked true");
  expect(pdfBytes).toContain("/StructTreeRoot");
  for (const tag of ["Document", "H1", "H2", "H3", "P", "L", "LI", "LBody"]) {
    expect(pdfBytes).toContain(`/S /${tag}\n`);
  }
  expect(pdfBytes).toMatch(/\/FontFile[23]/);
  expect(pdfBytes).toContain("/ToUnicode");
  expect(pdfBytes).not.toMatch(privateText);
});

test("PDF de condiciones completo y multipágina, con aviso y acentos", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const renderedPdfText = pdfTextCalls();
  const long = `Sección extensa. ${"La información se confirmará según la disponibilidad de la excursión. ".repeat(200)} Última línea.`;
  const conditions = projectProgramDocument({ ...sampleProgram, conditions: [...sampleProgram.conditions, long] }, "conditions");
  const pdf = (await renderProgramDocument(conditions, "conditions", noDeadline, galleryPhoto)).toString("latin1");
  expect(fetch).not.toHaveBeenCalled();
  expect(pdf).toMatch(/\/Count [2-9]\d*/);
  expect(pdf).toContain("(Condiciones del programa)");
  expect(pdf.match(/\/S \/LI\n/g)).toHaveLength(5);
  const rendered = renderedPdfText();
  expectOrdered(rendered, [
    "Condiciones", "Perú en otoño", "MTPE-1234", ...sampleProgram.conditions, "Sección extensa.",
    "Última línea.", "Aviso legal", sampleProgram.legalNotice!,
  ]);
  expect(rendered).not.toMatch(/Itinerario|USD|Hotel/i);
  expect(rendered).not.toMatch(privateText);
});

test("el descriptivo multipágina conserva el último día y omite secciones vacías", async () => {
  const program = {
    ...sampleProgram,
    itinerary: Array.from({ length: 12 }, (_, index) => ({
      day: index + 1, title: `Visita ${index + 1}`, body: "Caminata por un sendero de montaña. ".repeat(50),
    })),
    hotels: [], hotelNotes: [" "], optionalTours: [],
  };
  const document = projectProgramDocument(program, "pdf");
  const [word, pdf] = await Promise.all([
    renderProgramDocument(document, "word", noDeadline),
    renderProgramDocument(document, "pdf", noDeadline),
  ]);
  expect(pdf.toString("latin1")).toMatch(/\/Count [2-9]\d*/);
  const xml = entry(word, "word/document.xml");
  expect(xml).toContain("Día 12 · Visita 12");
  expect(xml.match(/Caminata por un sendero de montaña\./g)).toHaveLength(600);
  expect(xml).not.toMatch(/Hoteles|Tours opcionales/);
});
