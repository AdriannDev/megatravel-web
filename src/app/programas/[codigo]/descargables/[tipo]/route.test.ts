import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sampleProgram } from "../../../../../lib/documents/program-fixture";
import { GET } from "./route";

const { source, published, render, where, media } = vi.hoisted(() => ({
  source: vi.fn(), published: vi.fn(), render: vi.fn(), where: vi.fn(), media: vi.fn(),
}));

vi.mock("../../../../../lib/content/export", () => ({
  getAutomaticDocumentSource: source, getPublishedProgramJson: published,
}));
vi.mock("../../../../../lib/documents/render", () => ({ renderProgramDocument: render }));
vi.mock("../../../../../db/client", () => ({ getDb: () => ({ select: () => ({ from: () => ({ where }) }) }) }));
vi.mock("../../../../../lib/media/program-media", () => ({ getProgramMedia: media }));

const galleryPhoto = { url: "https://media.example/primera.jpg", alt: "Vista de prueba" };

function get(tipo = "pdf", codigo = "1234") {
  return GET(new Request("https://programas.example/"), { params: Promise.resolve({ codigo, tipo }) });
}

async function expectError(response: Response, status: number, href: string) {
  expect(response.status).toBe(status);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
  expect(response.headers.get("content-disposition")).toBeNull();
  expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  const html = await response.text();
  expect(html).toContain('lang="es-PE"');
  expect(html).toContain("<title>No pudimos generar el documento</title>");
  expect(html).toContain("<h1>No pudimos generar el documento</h1>");
  const label = href === "/" ? "Volver al catálogo" : "Volver al programa";
  expect(html).toContain(`<a href="${href}">${label}</a>`);
  return html;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "info").mockImplementation(() => {});
  source.mockResolvedValue({ program: sampleProgram, programVersion: 3 });
  render.mockResolvedValue(Buffer.from("complete attachment"));
  where.mockResolvedValue([{ id: "programa-de-prueba" }]);
  media.mockResolvedValue({ media: { gallery: [] } });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("descarga automática", () => {
  it("usa la primera foto de galería y omite los medios en condiciones", async () => {
    media.mockResolvedValue({ media: {
      heroImage: { url: "https://media.example/portada.jpg", alt: "Portada" },
      gallery: [galleryPhoto, { url: "https://media.example/segunda.jpg", alt: "Segunda" }],
    } });
    expect((await get()).status).toBe(200);
    expect(render).toHaveBeenLastCalledWith(expect.any(Object), "pdf", expect.any(Function), galleryPhoto);
    media.mockClear();
    expect((await get("condiciones")).status).toBe(200);
    expect(media).not.toHaveBeenCalled();
  });

  it("devuelve 409 cuando cambia la imagen principal durante el render", async () => {
    media.mockResolvedValueOnce({ media: { gallery: [galleryPhoto] } })
      .mockResolvedValueOnce({ media: { gallery: [{ ...galleryPhoto, alt: "Descripción actualizada" }] } });
    await expectError(await get(), 409, "/programas/1234");
  });

  it.each([
    ["word", "word", "descriptivo.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
    ["pdf", "pdf", "descriptivo.pdf", "application/pdf"],
    ["condiciones", "conditions", "condiciones.pdf", "application/pdf"],
  ])("entrega %s como adjunto vigente", async (type, kind, filename, mime) => {
    const result = await get(type);
    expect(result.status).toBe(200);
    expect(result.headers.get("content-type")).toBe(mime);
    expect(result.headers.get("content-disposition")).toBe(`attachment; filename="MTPE-1234-${filename}"`);
    expect(result.headers.get("cache-control")).toBe("no-store");
    expect(result.headers.get("x-content-type-options")).toBe("nosniff");
    expect(await result.text()).toBe("complete attachment");
    expect(source.mock.calls).toEqual([[1234, kind], [1234, kind]]);
    expect(console.info).toHaveBeenCalledWith("automatic_document", { format: type, status: 200, durationMs: expect.any(Number) });
  });

  it("rechaza parámetros inválidos sin interpolarlos en el HTML", async () => {
    const html = await expectError(await get("pdf", '1234"><script>'), 404, "/");
    expect(html).not.toContain("<script>");
    await expectError(await get("html"), 404, "/");
    expect(source).not.toHaveBeenCalled();
    expect(render).not.toHaveBeenCalled();
  });

  it("comprueba elegibilidad antes de renderizar", async () => {
    source.mockResolvedValue(null);
    published.mockResolvedValue({ ...sampleProgram, departures: [] });
    await expectError(await get(), 404, "/");
    expect(render).not.toHaveBeenCalled();
  });

  it.each([null, sampleProgram])("vuelve a comprobar elegibilidad y modo después de renderizar", async (program) => {
    source.mockResolvedValueOnce({ program: sampleProgram, programVersion: 3 }).mockResolvedValueOnce(null);
    published.mockResolvedValue(program);
    await expectError(await get(), 404, program ? "/programas/1234" : "/");
    expect(render).toHaveBeenCalledOnce();
  });

  it.each([
    ["condiciones", { legalNotice: "Plantilla global actualizada" }],
    ["pdf", { departures: [{ ...sampleProgram.departures[0], priceDouble: 999 }] }],
  ])("solicita reintento al cambiar la proyección de %s sin incrementar la versión", async (type, change) => {
    source.mockResolvedValueOnce({ program: sampleProgram, programVersion: 3 })
      .mockResolvedValueOnce({ program: { ...sampleProgram, ...change }, programVersion: 3 });
    const html = await expectError(await get(type), 409, "/programas/1234");
    expect(html).toContain(`href="/programas/1234/descargables/${type}"`);
  });

  it("acepta una nueva versión con el mismo contenido efectivo", async () => {
    source.mockResolvedValueOnce({ program: sampleProgram, programVersion: 3 })
      .mockResolvedValueOnce({ program: { ...sampleProgram, bookingUrl: null }, programVersion: 4 });
    expect((await get()).status).toBe(200);
  });

  it("rechaza una proyección de más de 256 KiB en UTF-8", async () => {
    source.mockResolvedValue({ program: { ...sampleProgram, conditions: ["á".repeat(128 * 1024)] }, programVersion: 3 });
    await expectError(await get(), 422, "/programas/1234");
    expect(render).not.toHaveBeenCalled();
  });

  it("acepta 2 MiB y rechaza un byte adicional", async () => {
    render.mockResolvedValueOnce(Buffer.alloc(2 * 1024 * 1024))
      .mockResolvedValueOnce(Buffer.alloc(2 * 1024 * 1024 + 1));
    expect((await get()).status).toBe(200);
    await expectError(await get(), 422, "/programas/1234");
  });

  it("devuelve un error legible y registra solo el resultado cuando falla el renderer", async () => {
    render.mockRejectedValue(new Error("https://secreto.example/"));
    await expectError(await get(), 500, "/programas/1234");
    expect(console.info).toHaveBeenCalledWith("automatic_document", { format: "pdf", status: 500, durationMs: expect.any(Number) });
  });

  it("limita a dos renderizados y conserva los cupos hasta que termine el trabajo", async () => {
    vi.useFakeTimers();
    const work = Promise.withResolvers<Buffer>();
    render.mockReturnValue(work.promise);
    const first = get();
    const second = get();
    await vi.advanceTimersByTimeAsync(0);
    expect(render).toHaveBeenCalledTimes(2);

    const saturated = await get();
    expect(saturated.headers.get("retry-after")).toBe("5");
    await expectError(saturated, 503, "/programas/1234");
    await vi.advanceTimersByTimeAsync(4999);
    let firstFinished = false;
    void first.then(() => { firstFinished = true; });
    await vi.advanceTimersByTimeAsync(0);
    expect(firstFinished).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    const expired = await first;
    expect(expired.headers.get("retry-after")).toBe("5");
    expect(await expectError(expired, 503, "/programas/1234")).toContain("Reintentar");
    await expectError(await second, 503, "/programas/1234");
    await expectError(await get(), 503, "/programas/1234");

    work.resolve(Buffer.from("late attachment"));
    await vi.advanceTimersByTimeAsync(0);
    expect(render).toHaveBeenCalledTimes(2);
    expect((await get()).status).toBe(200);
  });

  it("aplica el mismo plazo a la lectura inicial y no empieza trabajo vencido", async () => {
    vi.useFakeTimers();
    const work = Promise.withResolvers<{ program: typeof sampleProgram; programVersion: number }>();
    source.mockReturnValueOnce(work.promise);
    const response = get();
    await vi.advanceTimersByTimeAsync(5000);
    await expectError(await response, 503, "/");
    work.resolve({ program: sampleProgram, programVersion: 3 });
    await vi.advanceTimersByTimeAsync(0);
    expect(render).not.toHaveBeenCalled();
  });
});
