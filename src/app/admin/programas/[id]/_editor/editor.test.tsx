import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { verifySession } from "../../../../../lib/auth/dal";
import { listDepartures, type BoardRow } from "../../../../../lib/content/board";
import { completeness } from "../../../../../lib/content/completeness";
import { formatShortDate } from "../../../../../lib/content/format";
import { getProgramForEditor } from "../../../../../lib/content/editor";
import { getProgramDownloads } from "../../../../../lib/media/downloads";
import { getProgramMediaForEditor } from "../../../../../lib/media/program-media";
import { submitProgram } from "../../_programas/new";
import { cloneProgramAction, saveBlockAction, setProgramState, updateProgram } from "../../actions";
import EditorPage from "../page";
import { errors, refreshCurrentData, saveEditor } from "./editor";
import General, { validateGeneralField } from "./general";

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("../../../salidas/actions", () => ({}));
vi.mock("../../../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../../../lib/content/board", () => ({ listDepartures: vi.fn(async () => []), listPromotions: async () => [] }));
vi.mock("../../../../../lib/content/catalogs", () => ({ listCatalogItems: async () => [] }));
vi.mock("../../../../../lib/content/editor", () => ({ getProgramForEditor: vi.fn() }));
vi.mock("../../../../../lib/media/downloads", () => ({ getProgramDownloads: vi.fn(async () => ({})) }));
vi.mock("../../../../../lib/content/settings", () => ({ getContentSettings: async () => ({ defaultHotelNotes: ["Hoteles similares"],
  defaultRateNotes: [], defaultSupplementNotes: [] }) }));
vi.mock("../../../../../lib/media/banners", () => ({ listBannerMediaOptions: async () => [] }));
vi.mock("../../../../../lib/media/program-media", () => ({ getProgramMediaForEditor: vi.fn(async () => ({ hero: [], card: [], gallery: [], passenger: [], itinerary: [] })) }));
vi.mock("../../../catalogos/actions", () => ({ upsertCatalogItemAction: vi.fn() }));
vi.mock("../../actions", () => ({ cloneProgramAction: vi.fn(),
  saveBlockAction: vi.fn(), setProgramState: vi.fn(), updateProgram: vi.fn() }));
const program = { id: "peru", title: "Circuito Perú", mtpeCode: 10038, version: 7, state: "borrador" as const,
  days: 2, nights: 1, cities: ["Cusco"], origin: null, cruiseLineId: null, destination: "Perú", tier: null,
  airRoute: null, flightLabelTyped: null, bookingUrl: null, descriptionUrl: null, reelUrl: null, reelCaption: null,
  legalNotice: null, relatedSubtitle: null, hotelNotes: [], rateNotes: [], supplementNotes: [], useGlobalConditions: false, embedUrl: null,
  createdAt: new Date(0), updatedAt: new Date(0), createdBy: null, updatedBy: null };
const badge = { newBadgeEnabled: true, newBadgeLabel: "Recién llegado", newBadgeEndsOn: "2028-02-29" };
const general = { ...program, ...badge, flightLabel: null, cruiseLine: null,
  countries: [{ id: "pe", name: "Perú" }], zones: [], cardPromotions: [], airlines: [] };
const progress = completeness({ program: { ...program, ...badge, useGlobalConditions: false }, countries: general.countries,
  departures: [], rates: [], listItems: [], itinerary: [], hotels: [], supplements: [], optionalTours: [], sharedTours: [] });

const departure: BoardRow = {
  id: "salida", version: 3, date: "2027-03-13", retirementDate: "2027-02-11", retirementLeadDays: 30, state: "publicado",
  priceCondition: "Por persona en habitación doble", priority: 2, quota: 12, quotaVisible: true, initialQuota: 12, guaranteed: 10, totalQuota: 10, sold: 0,
  lastSeats: false, lastSeatsSource: null, lastSeatsThreshold: 3, opState: null, priceDouble: 1500, pricePrevious: 1700, promotion: null,
  program: { id: program.id, mtpeCode: 10038, title: program.title, zoneId: null, zone: null, destination: null, days: 2, nights: 1 },
};
const loaded = (state: "borrador" | "publicado" = "borrador", useGlobalConditions = false) => ({
  program: { ...program, ...badge, state, useGlobalConditions }, zone: "Perú", cruiseLine: general.cruiseLine, countries: general.countries,
  zones: [], cardPromotions: [], defaultConditions: [], sharedTours: [], airlines: [], departures: [], rates: [], supplements: [], itinerary: [], listItems: [], hotels: [], optionalTours: [], related: [],
});
async function renderPage(role: "administrador" | "producto" | "marketing" | "reservas" | "ventas", seccion?: string, state?: "borrador" | "publicado") {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  vi.mocked(getProgramForEditor).mockResolvedValue(loaded(state, seccion === "related-conditions"));
  vi.mocked(listDepartures).mockResolvedValue([departure]);
  const stream = await renderToReadableStream(<EditorPage params={Promise.resolve({ id: program.id })}
    searchParams={Promise.resolve(seccion ? { seccion } : {})} />);
  await stream.allReady;
  return new Response(stream).text();
}
const section = (html: string, key: string) => html.match(new RegExp(`<section[^>]*data-section="${key}"[^>]*>`))?.[0] ?? "";

test("distinguishes an unassigned draft quota from a sold-out published departure", async () => {
  vi.mocked(listDepartures).mockResolvedValueOnce([{ ...departure, quota: 0, state: "borrador" },
    { ...departure, id: "publicada", quota: 0 }]);
  const html = await renderPage("producto", "departures");
  expect(html.match(/Sin cupo asignado/g)).toHaveLength(1);
  expect(html).toMatch(/Sin cupo asignado.*salida-publicada.*Agotada/);
});

test.each([["marketing", true], ["ventas", false]] as const)("shows read-only itinerary days for %s and gates photo edits", async (role, canEditPhotos) => {
  vi.mocked(getProgramMediaForEditor).mockResolvedValueOnce({
    hero: [], card: [], gallery: [], passenger: [],
    itinerary: [{ mediaAssetId: "foto", url: null, alt: "", title: "Cusco", caption: "Valle Sagrado", position: 0 }],
  });
  const html = await renderPage(role, "itinerary");
  const block = html.match(/data-section="itinerary"[^>]*>[^]*?<\/section>/)?.[0] ?? "";
  expect(block).toContain("Fotos del itinerario");
  expect(block).toContain("Valle Sagrado");
  expect(block).not.toMatch(/<(textarea|select)\b/);
  expect(block).not.toContain("Guardar itinerario");
  expect(block.includes("Añadir desde Biblioteca")).toBe(canEditPhotos);
  expect(block.includes('aria-label="Pie de la foto 1"')).toBe(canEditPhotos);
});

test.each([
  ["administrador", true], ["producto", true], ["marketing", false], ["ventas", false], ["reservas", false],
] as const)("shows saved completeness and actions for %s", async (role, canEdit) => {
  const html = await renderPage(role);
  expect(html).toContain("MTPE-10038");
  expect(html).toMatch(new RegExp(`${progress.ready}(?:<!-- -->)?/(?:<!-- -->)?9(?:<!-- -->)? secciones completas`));
  expect(html).not.toContain("Vista previa");
  expect(html.includes('aria-label="Eliminar Circuito Perú"')).toBe(role === "administrador");
  expect(html.includes("Clonar")).toBe(canEdit);
  expect(html.includes(">Publicar programa<")).toBe(canEdit);
  expect(html.includes('id="editor-general" noValidate=""')).toBe(canEdit);
  // Marketing edits the program media (spec 010 R2), so only Ventas and Reservas are read only.
  expect(html.includes("Solo lectura")).toBe(!canEdit && role !== "marketing");
  expect(html).not.toMatch(/Enlace al descriptivo|Reel del programa|name="(?:descriptionUrl|reelUrl|reelCaption)"/);
  expect(html).not.toContain("Ver ficha pública");
  if (!canEdit) {
    expect(html).toMatch(/Activar distintivo Nuevo<\/dt><dd[^>]*>Sí/);
    expect(html).toMatch(/Texto del distintivo<\/dt><dd[^>]*>Recién llegado/);
    expect(html).toMatch(/Vigente hasta<\/dt><dd[^>]*>2028-02-29/);
    expect(html).toMatch(/Usar plantilla global de Megatravel: <\/span>No/);
  } else {
    const checkbox = html.match(/<input[^>]*\btype="checkbox"[^>]*\bname="newBadgeEnabled"[^>]*>/)?.[0];
    expect(checkbox).toContain('checked=""');
    expect(html).toMatch(/<input[^>]*\btype="hidden"[^>]*\bname="newBadgeEnabled"[^>]*\bvalue="off"/);
    expect(html).toMatch(/<input[^>]*\bmaxLength="30"[^>]*\bplaceholder="NUEVO"[^>]*\bname="newBadgeLabel"[^>]*\bvalue="Recién llegado"/);
    expect(html).toMatch(/<input[^>]*\btype="date"[^>]*\bname="newBadgeEndsOn"[^>]*\bvalue="2028-02-29"/);
    expect(html).toMatch(/<input[^>]*\btype="checkbox"[^>]*\bname="useGlobalConditions"/);
  }
});

test.each([
  ["administrador", true, true], ["producto", true, true], ["marketing", false, false], ["reservas", false, false], ["ventas", false, false],
] as const)("shows the content sections 4–9 with write controls only to %s", async (role, canEdit, canCreateTour) => {
  const html = await renderPage(role, "related-conditions");
  expect(html.indexOf("Documento completo de condiciones")).toBeGreaterThan(html.indexOf("Aviso legal"));
  expect(html.includes("Modo de Documento completo de condiciones")).toBe(canEdit || role === "marketing");
  expect(html).toContain("Añade condiciones o un aviso legal para generar el PDF");
  expect(section(html, "related-conditions")).not.toContain("hidden");
  const content = html.slice(html.indexOf('data-section="includes"')).replaceAll("<!-- -->", "");
  for (const text of ["El viaje incluye (0)", "Días del viaje (0 días cargados)", "Hoteles previstos", "Tours del catálogo vinculados (0)",
    "Fotos de pasajeros", "Programas relacionados («Sigue explorando»)", "Condiciones del programa", "Aviso legal"]) expect(content).toContain(text);
  expect(content.includes("Pegar y dividir por días")).toBe(canEdit);
  expect(content.includes("Pegar desde Excel")).toBe(canEdit);
  expect(content.match(/>Restaurar plantilla global</g) ?? []).toHaveLength(canEdit ? 4 : 0);
  expect(content.includes("Usar aviso legal global")).toBe(canEdit);
  expect(content.includes('href="/admin/administracion"')).toBe(role === "administrador");
  expect(content).not.toContain("Catálogos › Configuración");
  expect(content.includes("Crear opcional reutilizable")).toBe(canCreateTour);
  expect(content.includes("Automático por zona</button>")).toBe(canEdit);
  expect(/<input[^>]*\bform="editor-general"[^>]*\bname="useGlobalConditions"/.test(content)).toBe(canEdit);
  expect(/<textarea[^>]*\bname="legalNotice"[^>]*\bform="editor-general"|<textarea[^>]*\bform="editor-general"[^>]*\bname="legalNotice"/.test(content)).toBe(canEdit);
  expect(/<(input|textarea|select)\b/.test(content.replace(/<select[^>]*>[^]*?<\/select>/, ""))).toBe(canEdit);
  const general = html.slice(html.indexOf('data-section="general"'), html.indexOf('data-section="departures"'));
  expect(general).not.toContain("Aviso legal");
  expect(general).not.toContain("useGlobalConditions");
});

test("read-only users see resolved public links and the saved mode without write controls", async () => {
  vi.mocked(getProgramDownloads).mockResolvedValueOnce({
    word: { kind: "word", mode: "auto", url: "/programas/10038/descargables/word", available: true, unavailableReason: null },
    pdf: { kind: "pdf", mode: "auto", url: null, available: false, unavailableReason: "not_public" },
    conditions: { kind: "conditions", mode: "auto", url: "/programas/10038/descargables/condiciones", available: true, unavailableReason: null },
  });
  const html = (await renderPage("ventas", "media-resources")).replaceAll("<!-- -->", "");
  expect(getProgramDownloads).toHaveBeenLastCalledWith(program.id, { resolveAvailability: true });
  for (const [name, type] of [["Word", "word"], ["condiciones", "condiciones"]]) {
    expect(html).toContain(`href="/programas/10038/descargables/${type}"`);
    expect(html).toContain(`Probar descarga de ${name}`);
  }
  expect(html).toContain("Disponible en la ficha pública");
  expect(html).toContain("Disponible cuando el programa esté publicado y tenga una salida vigente");
  expect(html).not.toContain("Probar descarga de PDF");
  expect(html).not.toContain("Modo de Descriptivo");
});

test.each([
  ["administrador", { edit: true, quota: true, remove: true }], ["producto", { edit: true, quota: true, remove: false }],
  ["reservas", { edit: false, quota: true, remove: false }], ["marketing", { edit: false, quota: false, remove: false }],
  ["ventas", { edit: false, quota: false, remove: false }],
] as const)("shows the departures grid controls allowed to %s", async (role, allowed) => {
  const html = await renderPage(role, "departures");
  const name = `MTPE-10038, ${formatShortDate(departure.date)}`;
  expect(section(html, "departures")).not.toContain("hidden");
  expect(section(html, "general")).toContain("hidden");
  expect(html).toContain('aria-label="Tabla de salidas del programa"');
  for (const column of ["Condición", "Prioridad", "Días ret."]) expect(html).toContain(`>${column}</th>`);
  expect(html).not.toContain(">Origen</th>");
  expect(html.includes(`aria-label="Editar Disponibles, ${name}"`)).toBe(allowed.quota);
  expect(html.includes(`aria-label="Editar Precio USD, ${name}"`)).toBe(allowed.edit);
  expect(html.includes(`aria-label="Editar Condición, ${name}"`)).toBe(allowed.edit);
  expect(html.includes("Añadir salida rápida")).toBe(allowed.edit);
  expect(html.includes(`aria-label="Quitar salida ${name}"`)).toBe(allowed.remove);
});

test("opens the section of ?seccion=, falls back to general and links the public page once published", async () => {
  const media = await renderPage("producto", "media-resources", "publicado");
  expect(section(media, "media-resources")).not.toContain("hidden");
  expect(media).toMatch(/<a[^>]*aria-current="page"[^>]*href="\?seccion=media-resources"|<a[^>]*href="\?seccion=media-resources"[^>]*aria-current="page"/);
  expect(media).toContain('href="/programas/10038"');
  expect(media).toContain(">Retirar<");
  expect(media).not.toContain(">Publicar programa<");
  expect(media).toContain("Guardar cambios");
  const unknown = await renderPage("producto", "otra");
  expect(section(unknown, "general")).not.toContain("hidden");
  for (const group of ["Datos comerciales", "Contenido del viaje", "Contenido complementario"]) expect(unknown).toContain(`label="${group}"`);
});

test("offers an empty program tier by default and selects the saved tier in the editor", async () => {
  const empty = await renderPage("producto");
  expect(empty).toMatch(/Categoría<select[^>]*name="tier"[^>]*><option value="" selected="">Sin categoría<\/option>/);
  const data = loaded();
  vi.mocked(getProgramForEditor).mockResolvedValueOnce({ ...data, program: { ...data.program, tier: "confort" } });
  const html = await renderPage("producto");
  expect(html).toContain('<option value="estandar">Estándar</option><option value="confort" selected="">Confort</option><option value="plus">Plus</option>');
});

test("shows the default badge label for an enabled badge without a saved label", () => {
  const html = renderToStaticMarkup(<General data={{ ...general, newBadgeLabel: null }} />);
  expect(html).toMatch(/Texto del distintivo<\/dt><dd[^>]*>NUEVO/);
});

test("saves the booking link and conditions without touching legacy links", async () => {
  const data = new FormData();
  const fields = { title: program.title, days: "2", nights: "1", bookingUrl: "https://example.org/reserva",
    destination: "", flightLabel: "", tier: "", legalNotice: "Aviso local",
    relatedSubtitle: "Más viajes por Perú", useGlobalConditions: "off" };
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  vi.mocked(updateProgram).mockClear().mockResolvedValueOnce({ version: 8 });
  await saveEditor(program.id, 7, data, ["general"], false);
  expect(updateProgram).toHaveBeenCalledWith(program.id, 7, { ...fields, days: 2, nights: 1, cities: [],
    destination: null, flightLabel: null, tier: null, useGlobalConditions: false });
});

test("publishes after updating the pending blocks with consecutive versions and stops on conflict", async () => {
  const data = new FormData();
  data.set("title", "Otro título");
  data.set("days", "2");
  data.set("nights", "0");
  data.append("newBadgeEnabled", "off");
  data.append("newBadgeEnabled", "on");
  data.set("newBadgeLabel", `  ${badge.newBadgeLabel}  `);
  data.set("newBadgeEndsOn", badge.newBadgeEndsOn);
  data.append("countries", "pe");
  data.append("zones", "secondary");
  data.append("zones", "primary");
  data.append("cardPromotions", "promo");
  vi.mocked(updateProgram).mockResolvedValueOnce({ version: 8 });
  vi.mocked(saveBlockAction).mockResolvedValueOnce({ version: 9 }).mockResolvedValueOnce({ version: 10 }).mockResolvedValueOnce({ version: 11 })
    .mockResolvedValueOnce({ error: "conflict" });
  await saveEditor(program.id, 7, data, ["general", "countries", "zones", "cardPromotions"], true);
  expect(updateProgram).toHaveBeenCalledWith(program.id, 7, { title: "Otro título", days: 2, nights: 0, cities: [], ...badge });
  expect(saveBlockAction).toHaveBeenNthCalledWith(3, program.id, 10, "countries", ["pe"]);
  expect(saveBlockAction).toHaveBeenNthCalledWith(1, program.id, 8, "zones", ["secondary", "primary"]);
  expect(saveBlockAction).toHaveBeenNthCalledWith(2, program.id, 9, "cardPromotions", ["promo"]);
  expect(updateProgram).toHaveBeenCalledBefore(vi.mocked(saveBlockAction));
  expect(saveBlockAction).toHaveBeenCalledBefore(vi.mocked(setProgramState));
  expect(setProgramState).toHaveBeenCalledExactlyOnceWith(program.id, "publicado", "Publicación desde el Panel");
  const result = await saveEditor(program.id, 9, data, ["countries", "airlines"], true);
  expect(result).toEqual({ version: 9, saved: [], error: "conflict" });
  expect(errors[result.error!]).toBe("Los datos cambiaron. Revisa la versión actual antes de guardar");
  expect(saveBlockAction).toHaveBeenCalledTimes(4);
  expect(setProgramState).toHaveBeenCalledOnce();
});

test("clears optional fields and preserves the current version when the general update conflicts", async () => {
  const data = new FormData();
  for (const [key, value] of Object.entries({ title: program.title, days: "2", nights: "1",
    newBadgeEnabled: "off", newBadgeLabel: " ", newBadgeEndsOn: "" })) data.set(key, value);
  vi.mocked(updateProgram).mockClear().mockResolvedValueOnce({ error: "conflict" });
  expect(await saveEditor(program.id, program.version, data, ["general"], false))
    .toMatchObject({ version: program.version, saved: [], error: "conflict" });
  expect(updateProgram).toHaveBeenCalledExactlyOnceWith(program.id, program.version, {
    title: program.title, days: 2, nights: 1, cities: [], newBadgeEnabled: false,
    newBadgeLabel: null, newBadgeEndsOn: null,
  });
});

test("validates the badge and booking URL before saving", async () => {
  const data = new FormData();
  for (const [key, value] of Object.entries({ title: program.title, days: "2", nights: "1",
    newBadgeLabel: "A".repeat(31), newBadgeEndsOn: "2100-02-29", bookingUrl: "http://unsafe.example.org" })) data.set(key, value);
  vi.mocked(updateProgram).mockClear();
  const result = await saveEditor(program.id, program.version, data, ["general"], false);
  expect(result).toMatchObject({ error: "validation", fieldErrors: {
    newBadgeLabel: "Usa como máximo 30 caracteres", newBadgeEndsOn: "Introduce una fecha válida entre 2000 y 2100",
    bookingUrl: "Introduce un enlace HTTPS válido",
  } });
  expect(validateGeneralField("newBadgeEndsOn", "2101-01-01")).toBeDefined();
  expect(validateGeneralField("bookingUrl", "javascript:alert(1)")).toBeDefined();
  expect(validateGeneralField("newBadgeEndsOn", "", true)).toBe("Introduce un valor válido");
  expect(updateProgram).not.toHaveBeenCalled();
});

test("refreshes the server data each time the recovery panel opens", () => {
  const refresh = vi.fn();
  refreshCurrentData(false, refresh);
  expect(refresh).toHaveBeenCalledOnce();
  refreshCurrentData(true, refresh);
  expect(refresh).toHaveBeenCalledOnce();
  refreshCurrentData(false, refresh);
  expect(refresh).toHaveBeenCalledTimes(2);
});

test("keeps the validation alert and points to the unavailable cruise line", async () => {
  const cruise = { cruiseLineId: "a67703aa-160d-4e77-b69c-8227c4e3a7ac" };
  const data = new FormData();
  for (const [key, value] of Object.entries({ ...cruise, title: program.title, days: "2", nights: "0" })) data.set(key, value);
  vi.mocked(updateProgram).mockResolvedValueOnce({ error: "validation" });
  const result = await saveEditor(program.id, 9, data, ["general"], false);
  expect(result).toMatchObject({ error: "validation", fieldErrors: { cruiseLineId: "Elige una naviera disponible" } });
  expect(errors[result.error!]).toBe("Revisa los campos indicados antes de guardar");
});

test("validates required fields on blur and prevents saving blank nights", async () => {
  const data = new FormData();
  data.set("title", " ");
  data.set("days", "0");
  data.set("nights", "");
  data.set("cruiseLineId", "a67703aa-160d-4e77-b69c-8227c4e3a7ac");
  vi.mocked(updateProgram).mockClear();
  const result = await saveEditor(program.id, 7, data, ["general"], true);
  expect(result.error).toBe("validation");
  expect(Object.keys(result.fieldErrors ?? {})).toEqual(["title", "days", "nights"]);
  expect(result.fieldErrors).toHaveProperty("nights", validateGeneralField("nights", ""));
  const html = renderToStaticMarkup(<General data={general} changed={vi.fn()} errors={result.fieldErrors} />);
  const nights = html.match(/<input[^>]*\bname="nights"[^>]*>/)?.[0];
  expect(nights).toContain('aria-invalid="true"');
  expect(nights).toContain('aria-describedby="error-nights"');
  expect(html).toMatch(/<span id="error-nights"[^>]*>Completa este campo<\/span>/);
  expect(updateProgram).not.toHaveBeenCalled();
});

test("validates both spellings of the clone code and keeps duplicates in place", async () => {
  const navigate = vi.fn();
  const data = new FormData();
  const submit = (code: string) => { data.set("mtpeCode", code); return submitProgram(data, navigate, program.id); };
  expect(await submit("")).toMatchObject({ message: "Completa este campo" });
  expect(await submit("MTPE-X")).toMatchObject({ message: "Introduce un código MTPE válido" });
  expect(cloneProgramAction).not.toHaveBeenCalled();
  vi.mocked<(id: string, code: number) => Promise<unknown>>(cloneProgramAction).mockResolvedValueOnce({ error: "DUPLICATE_CODE" });
  expect(await submit("MTPE-20001")).toMatchObject({ message: "El código MTPE ya existe. Introduce otro código" });
  expect(navigate).not.toHaveBeenCalled();
  vi.mocked(cloneProgramAction).mockResolvedValueOnce({ id: "clon", mtpeCode: 20001, version: 1 });
  await submit("20001");
  expect(vi.mocked(cloneProgramAction).mock.calls).toEqual([[program.id, 20001], [program.id, 20001]]);
  expect(navigate).toHaveBeenCalledExactlyOnceWith("/admin/programas/clon");
});

test("measures sections 3 and 8 in the header with the hero, gallery and passenger photos (spec 010 B6)", async () => {
  const photo = (id: string) => ({ mediaAssetId: id, url: null, alt: id, title: id, caption: id, position: 0 });
  vi.mocked(getProgramMediaForEditor).mockResolvedValueOnce({ hero: [photo("h")], card: [], gallery: [photo("g1"), photo("g2")], passenger: [photo("p")], itinerary: [] });
  const html = await renderPage("marketing", "media-resources");

  expect(html).toMatch(/Galería, video y archivos<span class="sr-only">, <!-- -->completa/);
  expect(html).toMatch(/Experiencias de pasajeros<span class="sr-only">, <!-- -->parcial/);
  expect(html).toContain("Seleccionar de Biblioteca Visual");
});
