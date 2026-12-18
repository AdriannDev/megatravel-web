import { emptyProgress, general } from "./editor-fixtures";
import { Children, isValidElement, useEffect, useRef, useState, useTransition, type ComponentPropsWithRef, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { findAll, mountHooks } from "../../../../../components/programs/detail/hook-harness";
import { saveBlockAction, saveVisualResourceAction, setProgramState, updateProgram } from "../../actions";
import { saveProgramMediaSlotAction } from "../../../medios/actions";
import Block4, { visualResource } from "./block-4";
import Block5, * as itineraryComponents from "./block-5";
import Block6, { priceAmount, reviewTable } from "./block-6";
import Editor, { saveEditor } from "./editor";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("react", { spy: true });
vi.mock("../../actions", () => ({ saveBlockAction: vi.fn(), saveVisualResourceAction: vi.fn(), setProgramState: vi.fn(), updateProgram: vi.fn() }));
vi.mock("../../../medios/actions", () => ({ saveProgramMediaSlotAction: vi.fn() }));
beforeEach(() => vi.resetAllMocks());
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const itinerary = [
  { day: 1, title: "Llegada a Cusco", body: "Recogida en el aeropuerto" },
  { day: 3, title: "Valle Sagrado", body: "Visita a Pisac" },
];
const hotels = [{ country: "Perú", city: "Cusco", hotel: "Casa Andina", hotelCategory: "4 estrellas" }];
const rates = [{ label: "Habitación doble", amount: 99.5 }];

type FormProps = ComponentPropsWithRef<"form">;
function editorForm(node: ReactNode): FormProps | undefined {
  for (const child of Children.toArray(node)) {
    if (!isValidElement<FormProps>(child)) continue;
    if (child.type === "form" && child.props.id === "editor-general") return child.props;
    const form = editorForm(child.props.children);
    if (form) return form;
  }
}

test("keeps original itinerary line numbers and swaps days without changing their numbering", () => {
  const pasted = "Circuito\r\nDÍA 1: Llegada a Cusco\r\nRecogida en el aeropuerto\r\n\r\nDía 3 - Valle Sagrado\r\nVisita a Pisac\r\nDía 367";
  expect(itineraryComponents.reviewItinerary(pasted)).toEqual({
    rows: [{ line: 2, row: itinerary[0] }, { line: 5, row: itinerary[1] }],
    invalid: [{ line: 1, text: "Circuito" }, { line: 7, text: "Día 367" }],
  });
  expect(itineraryComponents.moveDay(itinerary, 0, 1)).toEqual([{ ...itinerary[1], day: 1 }, { ...itinerary[0], day: 3 }]);
  expect(itinerary[0].title).toBe("Llegada a Cusco");
});

test.each(["\t", ";", ","])("reviews Excel rows with separator %j and retains invalid line numbers", (separator) => {
  const text = [Object.values(hotels[0]).join(separator), "", "Fila incompleta"].join("\n");
  expect(reviewTable(text, ["country", "city", "hotel", "hotelCategory"])).toEqual({
    rows: [{ line: 1, row: hotels[0] }], invalid: [{ line: 3, text: "Fila incompleta" }],
  });
});

test("normalizes prices to the server amount range and decimal precision", () => {
  expect(priceAmount(" 99,50 ")).toBe(99.5);
  expect(priceAmount("0")).toBe(0);
  expect(priceAmount("99999999.99")).toBe(99999999.99);
  for (const value of ["", "-1", "1e2", "1.001", "100000000"]) expect(priceAmount(value)).toBeNull();
});

test("builds visual previews from a supported source and rejects unsafe URLs", () => {
  expect(visualResource("https://youtu.be/xyz")).toEqual({ mode: "Video", preview: "https://www.youtube-nocookie.com/embed/xyz" });
  expect(visualResource("https://www.instagram.com/reel/abc/")).toEqual({ mode: "Red social", preview: "https://www.instagram.com/reel/abc/embed/" });
  expect(visualResource("https://cdn.example.com/viaje.mp4")).toMatchObject({ mode: "Video", mp4: true });
  for (const url of ["javascript:alert(1)", "http://youtu.be/xyz", "https://youtu.be.evil.test/xyz", "https://user@youtu.be/xyz"]) {
    expect(visualResource(url)).toBeUndefined();
  }
});

test.each(["full_link_required", "invalid_embed_url", "conflict", "forbidden"] as const)("keeps the pending resource on %s", async (error) => {
  const visual = { mode: "link" as const, url: "https://vm.tiktok.com/abc" };
  vi.mocked(saveVisualResourceAction).mockResolvedValueOnce({ error });
  const result = await saveEditor("programa", 7, new FormData(), ["embedUrl"], true, { embedUrl: { visual } });
  expect(result).toEqual({ version: 7, saved: [], failed: "embedUrl", error });
  expect(setProgramState).not.toHaveBeenCalled();
});

test("previews links only after consent and identifies shortened URLs in the editor", () => {
  const editing = { blocked: false, isDirty: () => true, stage: vi.fn(), save: vi.fn(), draft: vi.fn(), failed: "embedUrl" as const };
  const render = (embedUrl: string) => renderToStaticMarkup(<Block4 data={{ items: [], defaultConditions: [], useGlobalConditions: false, embedUrl }} editing={editing} />);
  const html = render("https://youtu.be/xyz");
  expect(html).toMatch(/Ocultar.*Imagen.*Video subido.*Enlace/);
  expect(html).toContain("Ver video de YouTube");
  expect(html).not.toContain("<iframe");
  expect(render("https://vm.tiktok.com/abc")).toMatch(/aria-invalid="true".*enlace completo/);
});

test("previews the first gallery photo after the main cover fails and then tries the card", () => {
  const slot = (name: string) => ({ mediaAssetId: name, url: "https://media.example/" + name, alt: "", title: name, caption: "" });
  const ui = mountHooks(Block4, {
    data: { items: [], defaultConditions: [], useGlobalConditions: false, embedUrl: "https://instagram.com/reel/abc" },
    media: { hero: [slot("hero.jpg")], gallery: [slot("first.jpg")], card: [slot("card.jpg")], passenger: [] },
  }, undefined, ["ResourceEditor", "VisualResource"]);
  for (const name of ["hero.jpg", "first.jpg", "card.jpg"]) {
    const cover = findAll(ui.tree, (el) => typeof el.props.src === "string")[0];
    expect(cover.props.src).toBe(slot(name).url);
    ui.act(cover.props.onError as () => void);
  }
  ui.unmount();
});

test("previews the saved photo behind a link without fetching the player", () => {
  const data = { items: [], defaultConditions: [], useGlobalConditions: false, embedUrl: "https://youtu.be/xyz" };
  const visual = { kind: "image" as const, url: "https://media.example/visual.jpg", mediaAssetId: "asset", alt: "", title: "Foto", caption: "" };
  const editing = { blocked: false, failed: undefined, isDirty: () => false, stage: vi.fn(), save: vi.fn(), draft: vi.fn() };
  const html = renderToStaticMarkup(<Block4 title="Viaje a Lima" data={data} visual={visual} editing={editing} />);
  expect(html).toContain("Portada (opcional)");
  expect(html).toContain("Cambiar portada");
  expect(html).toContain("Quitar portada");
  expect(html).toContain("Viaje a Lima");
  editing.draft.mockReturnValue({ visual: { mode: "link", url: data.embedUrl, mediaAssetId: null } });
  const removed = renderToStaticMarkup(<Block4 data={data} visual={visual} editing={editing} />);
  expect(removed).not.toContain(encodeURIComponent(visual.url));
  expect(removed).toContain("maxresdefault.jpg");
  expect(html).toContain(encodeURIComponent(visual.url));
  expect(html).toContain("Se conectará con YouTube");
  expect(html).not.toContain("<iframe");
});

test.each(["image", "video"] as const)("saves the selected %s without sending preview data to the action", async (mode) => {
  const visual = { mode, mediaAssetId: "asset" };
  const asset = { id: "asset", kind: mode, title: "Valle del Colca", url: "https://cdn.example.com/colca.mp4" };
  vi.mocked(saveVisualResourceAction).mockResolvedValueOnce({ version: 8, embedUrl: mode === "video" ? asset.url : null });
  const result = await saveEditor("programa", 7, new FormData(), ["embedUrl"], false, { embedUrl: { visual, asset } });
  expect(saveVisualResourceAction).toHaveBeenCalledExactlyOnceWith("programa", 7, visual);
  expect(result).toEqual({ saved: ["embedUrl"], version: 8 });
});

test("preserves a draft but unmounts its preview outside section 4", () => {
  const data = { items: [], defaultConditions: [], useGlobalConditions: false, embedUrl: null };
  const editing = { blocked: false, isDirty: () => true, stage: vi.fn(), save: vi.fn(), failed: undefined,
    draft: () => ({ visual: { mode: "link" as const, url: "https://vimeo.com/123" } }) };
  const html = renderToStaticMarkup(<Block4 data={data} editing={editing} active={false} />);
  expect(html).toContain('value="https://vimeo.com/123"');
  expect(html).not.toContain("Ver video de Vimeo");
});

test("shares the returned version between block and scalar saves before publishing", async () => {
  vi.mocked(saveBlockAction).mockResolvedValueOnce({ version: 8 }).mockResolvedValueOnce({ version: 10 });
  vi.mocked(saveVisualResourceAction).mockResolvedValueOnce({ version: 9, embedUrl: null });
  vi.mocked(updateProgram).mockResolvedValueOnce({ version: 11 });
  vi.mocked(setProgramState).mockResolvedValueOnce({ version: 12 });
  const dirty = ["itinerary", "embedUrl", "rates", "hotelNotes"] as const;
  const drafts = { itinerary: { rows: itinerary }, embedUrl: { visual: { mode: "hidden" as const } }, rates: { rows: rates }, hotelNotes: { value: [] } };
  const result = await saveEditor("programa", 7, new FormData(), [...dirty], true, drafts);
  expect(saveBlockAction).toHaveBeenNthCalledWith(1, "programa", 7, "itinerary", itinerary);
  expect(saveVisualResourceAction).toHaveBeenCalledWith("programa", 8, { mode: "hidden" });
  expect(saveBlockAction).toHaveBeenNthCalledWith(2, "programa", 9, "rates", rates);
  expect(updateProgram).toHaveBeenNthCalledWith(1, "programa", 10, { hotelNotes: [] });
  expect(setProgramState).toHaveBeenCalledWith("programa", "publicado", "Publicación desde el Panel");
  expect(updateProgram).toHaveBeenCalledBefore(vi.mocked(setProgramState));
  expect(result).toEqual({ saved: dirty, version: 12 });
});

test.each(["conflict", "validation"] as const)("keeps the unsaved block and stops publication on %s", async (error) => {
  vi.mocked(saveBlockAction).mockResolvedValueOnce({ version: 8 }).mockResolvedValueOnce({ error: "conflict" });
  const result = await saveEditor("programa", 7, new FormData(), ["hotels", "rates", "embedUrl"], true, {
    hotels: { rows: hotels }, rates: error === "validation" ? null : { rows: rates }, embedUrl: { visual: { mode: "hidden" as const } },
  });
  expect(result).toEqual({ version: 8, saved: ["hotels"], failed: "rates", error });
  expect(saveBlockAction).toHaveBeenCalledTimes(error === "validation" ? 1 : 2);
  expect(updateProgram).not.toHaveBeenCalled();
  expect(setProgramState).not.toHaveBeenCalled();
});

test("refreshes the editor when its first write is forbidden", async () => {
  const data = new FormData();
  data.set("title", general.title);
  data.set("days", String(general.days));
  data.set("nights", String(general.nights));
  vi.stubGlobal("FormData", class { constructor() { return data; } });
  vi.mocked(updateProgram).mockResolvedValueOnce({ error: "forbidden" });
  vi.mocked(useEffect).mockImplementation(() => {});
  vi.mocked(useRef).mockImplementation((current) => ({ current }));
  vi.mocked<(initial: unknown) => [unknown, (next: unknown) => void]>(useState)
    .mockImplementation((initial) => [initial, vi.fn()]).mockReturnValueOnce([["general"], vi.fn()]);
  const start = vi.fn((run: Parameters<ReturnType<typeof useTransition>[1]>[0]) => run());
  vi.mocked(useTransition).mockReturnValue([false, start]);

  const tree = Editor({ general, canEdit: true, canDelete: false, catalogs: {}, progress: emptyProgress, children: null });
  const form = editorForm(tree);
  if (!form?.onSubmit || !form.ref || typeof form.ref === "function") throw new Error("Missing editor form");
  form.ref.current = {} as HTMLFormElement;
  form.onSubmit({ preventDefault: vi.fn(), nativeEvent: { submitter: null } } as unknown as Parameters<typeof form.onSubmit>[0]);
  await start.mock.results[0]?.value;

  expect(updateProgram).toHaveBeenCalledExactlyOnceWith(general.id, general.version,
    { title: general.title, days: general.days, nights: general.nights, cities: [] });
  expect(refresh).toHaveBeenCalledOnce();
});

test("counts missing countries without invalidating otherwise complete hotel rows", () => {
  const dialog = vi.spyOn(itineraryComponents, "PasteDialog");
  const editing = { blocked: false, failed: undefined, stage: vi.fn(), save: vi.fn(), isDirty: () => false, draft: () => undefined };
  const row = { ...hotels[0], country: "" };
  const markup = renderToStaticMarkup(<Block6 data={{ hotels: [row, ...hotels, row], rates: [], supplements: [],
    hotelNotes: [], rateNotes: [], supplementNotes: [], categories: [row.hotelCategory] }} editing={editing} />);
  expect(markup).toContain("2 hoteles sin país");
  expect(markup.match(/Falta el país/g)).toHaveLength(2);
  for (const value of [hotels[0].country, hotels[0].city, hotels[0].hotel]) {
    expect(markup).toContain(`title="${value}"`);
  }
  const [paste] = dialog.mock.calls[0];
  expect(paste.invalid(row, 0, [row])).toBe(false);
  expect(paste.invalid({ ...row, city: "" }, 0, [row])).toBe(true);
});

test("shows hotel category options and rejects a pasted category outside the catalog", () => {
  const dialog = vi.spyOn(itineraryComponents, "PasteDialog");
  const editing = { blocked: false, failed: undefined, stage: vi.fn(), save: vi.fn(), isDirty: () => false, draft: () => undefined };
  const markup = renderToStaticMarkup(<Block6
    data={{ hotels, rates: [], supplements: [], hotelNotes: [], rateNotes: [], supplementNotes: [], categories: ["4 estrellas", "5 estrellas"] }} editing={editing} />);
  expect(markup.match(/<select[^>]*>.*?<\/select>/)?.[0]).toMatch(/<option[^>]*>4 estrellas<\/option><option[^>]*>5 estrellas<\/option>/);

  const [paste] = dialog.mock.calls[0];
  const text = "Perú\tCusco\tHotel Ejemplo\tCategoría ajena";
  vi.mocked(useState).mockReturnValueOnce([text, vi.fn()]).mockReturnValueOnce([paste.parse(text), vi.fn()]).mockReturnValueOnce([true, vi.fn()]);
  const preview = renderToStaticMarkup(<itineraryComponents.PasteDialog {...paste} />);
  expect(preview).toContain("Elige una categoría del catálogo");
  expect(preview).toMatch(/<button[^>]+disabled=""[^>]*>Usar filas<\/button>/);
});

test("shows the current saved itinerary when a read-only view already has local state", () => {
  vi.mocked(useState).mockReturnValueOnce([itinerary.map((row, key) => ({ ...row, key })), vi.fn()]);
  const markup = renderToStaticMarkup(<Block5 itinerary={[{ day: 1, title: "Salida actualizada", body: "Traslado al hotel" }]} />);
  expect(markup).toContain("Salida actualizada");
  expect(markup).not.toContain("Llegada a Cusco");
});

test("saves itinerary days and photos through separate actions with consecutive versions", async () => {
  const items = [{ mediaAssetId: "foto", caption: "Cusco" }];
  vi.mocked(saveBlockAction).mockResolvedValueOnce({ version: 8 });
  vi.mocked(saveProgramMediaSlotAction).mockResolvedValueOnce({ version: 9 });
  const dirty = ["itinerary", "itineraryPhotos"] as const;
  const result = await saveEditor("programa", 7, new FormData(), [...dirty], false, {
    itinerary: { rows: itinerary }, itineraryPhotos: { rows: items },
  });
  expect(saveBlockAction).toHaveBeenCalledExactlyOnceWith("programa", 7, "itinerary", itinerary);
  expect(saveProgramMediaSlotAction).toHaveBeenCalledExactlyOnceWith({ programId: "programa", version: 8, slot: "itinerary", items });
  expect(result).toEqual({ version: 9, saved: dirty });
});

test("shows saved block content without write controls in read-only mode", () => {
  const markup = renderToStaticMarkup(<>
    <Block4 data={{ items: [{ kind: "incluye", body: "Traslados" }, { kind: "condicion", body: "Pago anticipado" }],
      defaultConditions: ["Sujeto a disponibilidad"], useGlobalConditions: true, embedUrl: null }} />
    <Block5 itinerary={itinerary} />
    <Block6 data={{ hotels, rates: [{ label: "Habitación doble", amount: "99.50" }], supplements: [],
      hotelNotes: ["Consulta la disponibilidad"], rateNotes: ["Tarifa referencial"], supplementNotes: ["Sujeto a temporada"], categories: ["4 estrellas"] }} />
  </>);
  for (const text of ["Traslados", "El viaje incluye (1)", "Llegada a Cusco", "Casa Andina", "USD 99.50", "Tabla de hoteles previstos",
    "Consulta la disponibilidad", "Tarifa referencial", "Sujeto a temporada", "Fotos del itinerario (0 fotos)"]) expect(markup).toContain(text);
  for (const text of ["Pago anticipado", "Sujeto a disponibilidad"]) expect(markup).not.toContain(text);
  expect(markup).not.toMatch(/<(button|input|select|textarea)\b/);
});
