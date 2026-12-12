import { renderToReadableStream, renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { verifySession } from "../../../../../lib/auth/dal";
import { completeness } from "../../../../../lib/content/completeness";
import { getProgramForEditor } from "../../../../../lib/content/editor";
import { submitProgram } from "../../_programas/new";
import { cloneProgramAction, saveBlockAction, setProgramState, updateProgram } from "../../actions";
import EditorPage from "../page";
import { errors, refreshCurrentData, saveEditor } from "./editor";
import General, { validateGeneralField } from "./general";

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("../../../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../../../lib/content/board", () => ({ listDepartures: async () => [], listPromotions: async () => [] }));
vi.mock("../../../../../lib/content/catalogs", () => ({ listCatalogItems: async () => [] }));
vi.mock("../../../../../lib/content/editor", () => ({ getProgramForEditor: vi.fn() }));
vi.mock("../../actions", () => ({ cloneProgramAction: vi.fn(),
  saveBlockAction: vi.fn(), setProgramState: vi.fn(), updateProgram: vi.fn() }));
const program = { id: "peru", title: "Circuito Perú", mtpeCode: 10038, version: 7, state: "borrador" as const,
  days: 2, nights: 1, cities: ["Cusco"], origin: null, cruiseLineId: null, destinationId: null, categoryId: null,
  airRoute: null, flightLabel: null, bookingUrl: null, descriptionUrl: null, reelUrl: null, reelCaption: null,
  legalNotice: null, relatedSubtitle: null, hotelNotes: [], rateNotes: [], supplementNotes: [], useGlobalConditions: false, embedUrl: null,
  createdAt: new Date(0), updatedAt: new Date(0), createdBy: null, updatedBy: null };
const badge = { newBadgeEnabled: true, newBadgeLabel: "Recién llegado", newBadgeEndsOn: "2028-02-29" };
const general = { ...program, ...badge, destination: "Perú", category: null, cruiseLine: null,
  countries: [{ id: "pe", name: "Perú" }], zones: [], cardPromotions: [], airlines: [] };
const progress = completeness({ program: { ...program, ...badge, useGlobalConditions: false }, countries: general.countries,
  departures: [], rates: [], listItems: [], itinerary: [], hotels: [], supplements: [], optionalTours: [], sharedTours: [] });

test.each([
  ["administrador", true], ["producto", true], ["marketing", false], ["ventas", false], ["reservas", false],
] as const)("shows saved completeness and actions for %s", async (role, canEdit) => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  vi.mocked(getProgramForEditor).mockResolvedValue({
    program: { ...program, ...badge }, zone: "Perú", destination: general.destination, category: general.category, cruiseLine: general.cruiseLine, countries: general.countries,
    zones: [], cardPromotions: [], defaultConditions: [], sharedTours: [], airlines: [], departures: [], rates: [], supplements: [], itinerary: [], listItems: [], hotels: [], optionalTours: [], related: [],
  });
  const stream = await renderToReadableStream(<EditorPage params={Promise.resolve({ id: program.id })} />);
  await stream.allReady;
  const html = await new Response(stream).text();
  expect(html).toContain("MTPE-10038");
  expect(html).toMatch(new RegExp(`${progress.ready}(?:<!-- -->)?/9 bloques listos`));
  expect(html).not.toContain("Vista previa");
  expect(html.includes('aria-label="Eliminar Circuito Perú"')).toBe(role === "administrador");
  expect(/<(form|input|button)\b/.test(html)).toBe(canEdit);
  expect(html.includes('id="editor-general" noValidate=""')).toBe(canEdit);
  expect(html).toContain("Se usa también para el enlace «Ver descriptivo» en la portada pública.");
  if (!canEdit) {
    expect(html).toContain("Solo lectura");
    expect(html).toContain("Activar distintivo Nuevo</dt><dd>Sí</dd>");
    expect(html).toContain("Texto del distintivo</dt><dd>Recién llegado</dd>");
    expect(html).toContain("Vigente hasta</dt><dd>2028-02-29</dd>");
    expect(html).toContain("Usar condiciones globales</dt><dd>No</dd>");
  } else {
    const checkbox = html.match(/<input[^>]*\btype="checkbox"[^>]*\bname="newBadgeEnabled"[^>]*>/)?.[0];
    expect(checkbox).toContain('checked=""');
    expect(html).toMatch(/<input[^>]*\btype="hidden"[^>]*\bname="newBadgeEnabled"[^>]*\bvalue="off"/);
    expect(html).toMatch(/<input[^>]*\bmaxLength="30"[^>]*\bplaceholder="NUEVO"[^>]*\bname="newBadgeLabel"[^>]*\bvalue="Recién llegado"/);
    expect(html).toMatch(/<input[^>]*\btype="date"[^>]*\bname="newBadgeEndsOn"[^>]*\bvalue="2028-02-29"/);
    expect(html).toMatch(/<input[^>]*\btype="checkbox"[^>]*\bname="useGlobalConditions"/);
    expect(html).toMatch(/<input[^>]*\baria-describedby="help-descriptionUrl"[^>]*\bname="descriptionUrl"/);
  }
});

test("shows the default badge label for an enabled badge without a saved label", () => {
  const html = renderToStaticMarkup(<General data={{ ...general, newBadgeLabel: null }} />);
  expect(html).toContain("Texto del distintivo</dt><dd>NUEVO</dd>");
});

test("saves prototype program links and the conditions override", async () => {
  const data = new FormData();
  const fields = { title: program.title, days: "2", nights: "1", bookingUrl: "https://example.org/reserva",
    descriptionUrl: "https://example.org/descriptivo", reelUrl: "https://example.org/reel", reelCaption: "Viaja a Cusco",
    destinationId: "", categoryId: "", legalNotice: "Aviso local",
    relatedSubtitle: "Más viajes por Perú", useGlobalConditions: "off" };
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  vi.mocked(updateProgram).mockClear().mockResolvedValueOnce({ version: 8 });
  await saveEditor(program.id, 7, data, ["general"], false);
  expect(updateProgram).toHaveBeenCalledWith(program.id, 7, { ...fields, days: 2, nights: 1, cities: [],
    destinationId: null, categoryId: null, useGlobalConditions: false });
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
  expect(setProgramState).toHaveBeenCalledExactlyOnceWith(program.id, "publicado", "Publicación desde el CMS");
  const result = await saveEditor(program.id, 9, data, ["countries", "airlines"], true);
  expect(result).toEqual({ version: 9, saved: [], error: "conflict" });
  expect(errors[result.error!]).toBe("Los datos cambiaron. Revisa la versión actual antes de guardar");
  expect(saveBlockAction).toHaveBeenCalledTimes(4);
  expect(setProgramState).toHaveBeenCalledOnce();
});

test("clears optional fields and preserves the current version when the general update conflicts", async () => {
  const data = new FormData();
  for (const [key, value] of Object.entries({ title: program.title, days: "2", nights: "1",
    newBadgeEnabled: "off", newBadgeLabel: " ", newBadgeEndsOn: "", reelCaption: "" })) data.set(key, value);
  vi.mocked(updateProgram).mockClear().mockResolvedValueOnce({ error: "conflict" });
  expect(await saveEditor(program.id, program.version, data, ["general"], false))
    .toMatchObject({ version: program.version, saved: [], error: "conflict" });
  expect(updateProgram).toHaveBeenCalledExactlyOnceWith(program.id, program.version, {
    title: program.title, days: 2, nights: 1, cities: [], newBadgeEnabled: false,
    newBadgeLabel: null, newBadgeEndsOn: null, reelCaption: null,
  });
});

test("validates the badge and reel URL before saving", async () => {
  const data = new FormData();
  for (const [key, value] of Object.entries({ title: program.title, days: "2", nights: "1",
    newBadgeLabel: "A".repeat(31), newBadgeEndsOn: "2100-02-29", reelUrl: "http://unsafe.example.org" })) data.set(key, value);
  vi.mocked(updateProgram).mockClear();
  const result = await saveEditor(program.id, program.version, data, ["general"], false);
  expect(result).toMatchObject({ error: "validation", fieldErrors: {
    newBadgeLabel: "Usa como máximo 30 caracteres", newBadgeEndsOn: "Introduce una fecha válida entre 2000 y 2100",
    reelUrl: "Introduce un enlace HTTPS válido",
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
