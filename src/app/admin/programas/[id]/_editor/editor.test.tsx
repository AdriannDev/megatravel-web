import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { completeness } from "../../../../../lib/content/completeness";
import { submitProgram } from "../../_programas/new";
import { cloneProgramAction, saveBlockAction, setProgramState, updateProgram } from "../../actions";
import Editor, { errors, saveEditor } from "./editor";

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("../../actions", () => ({ cloneProgramAction: vi.fn(),
  saveBlockAction: vi.fn(), setProgramState: vi.fn(), updateProgram: vi.fn() }));
const program = { id: "peru", title: "Circuito Perú", mtpeCode: 10038, version: 7, state: "borrador" as const,
  days: 2, nights: 1, cities: ["Cusco"], zone: "Perú", zoneId: "zone", origin: null, cruiseLine: null, cruiseLineId: null,
  airRoute: null, flightLabel: null, featuredLabel: null, meganetUrl: null, cafeUrl: null, notesConditions: "" };
const general = { ...program, countries: [{ id: "pe", name: "Perú" }], categories: [], airlines: [] };
const progress = completeness({ program, countries: general.countries, departures: [], rates: [], listItems: [], itinerary: [] });

test.each(["administrador", "producto", "marketing"] as const)("shows saved completeness and actions for %s", (role) => {
  const html = renderToStaticMarkup(<Editor general={general} role={role} progress={progress} catalogs={[]}><p>Sin datos</p></Editor>);
  expect(html).toContain("MTPE-10038");
  expect(html).toContain(`${progress.ready}/9 bloques listos`);
  expect(html.includes('aria-label="Eliminar Circuito Perú"')).toBe(role === "administrador");
  expect(/<(form|input|button)\b/.test(html)).toBe(role !== "marketing");
});

test("publishes after updating the pending blocks with consecutive versions and stops on conflict", async () => {
  const data = new FormData();
  data.set("title", "Otro título");
  data.append("countries", "pe");
  vi.mocked(updateProgram).mockResolvedValueOnce({ version: 8 }).mockResolvedValueOnce({ error: "validation" });
  vi.mocked(saveBlockAction).mockResolvedValueOnce({ version: 9 }).mockResolvedValueOnce({ error: "conflict" });
  await saveEditor(program.id, 7, data, ["general", "countries"], true);
  expect(updateProgram).toHaveBeenCalledWith(program.id, 7, { title: "Otro título", cities: [] });
  expect(saveBlockAction).toHaveBeenCalledWith(program.id, 8, "countries", ["pe"]);
  expect(updateProgram).toHaveBeenCalledBefore(vi.mocked(saveBlockAction));
  expect(saveBlockAction).toHaveBeenCalledBefore(vi.mocked(setProgramState));
  expect(setProgramState).toHaveBeenCalledExactlyOnceWith(program.id, "publicado", "Publicación desde el CMS");
  const result = await saveEditor(program.id, 9, data, ["countries", "airlines"], true);
  expect(result).toEqual({ version: 9, saved: [], error: "conflict" });
  expect(errors[result.error!]).toBe("Los datos cambiaron. Revisa la versión actual antes de guardar");
  expect(saveBlockAction).toHaveBeenCalledTimes(2);
  expect(setProgramState).toHaveBeenCalledOnce();
  data.set("cruiseLineId", "naviera");
  expect(await saveEditor(program.id, 9, data, ["general"], false)).toMatchObject({ error: "cruiseLine" });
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
