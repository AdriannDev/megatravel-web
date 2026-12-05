import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { saveBlockAction, setProgramState, updateProgram } from "../../actions";
import Block4, { visualResource } from "./block-4";
import Block5, { moveDay, reviewItinerary } from "./block-5";
import Block6, { priceAmount, reviewTable } from "./block-6";
import { saveEditor } from "./editor";

vi.mock("../../actions", () => ({ saveBlockAction: vi.fn(), setProgramState: vi.fn(), updateProgram: vi.fn() }));
beforeEach(() => vi.resetAllMocks());

const itinerary = [
  { day: 1, title: "Llegada a Cusco", body: "Recogida en el aeropuerto" },
  { day: 3, title: "Valle Sagrado", body: "Visita a Pisac" },
];
const hotels = [{ country: "Perú", city: "Cusco", hotel: "Casa Andina", hotelCategory: "4 estrellas" }];
const rates = [{ label: "Habitación doble", amount: 99.5 }];

test("keeps original itinerary line numbers and swaps days without changing their numbering", () => {
  const pasted = "Circuito\r\nDÍA 1: Llegada a Cusco\r\nRecogida en el aeropuerto\r\n\r\nDía 3 - Valle Sagrado\r\nVisita a Pisac\r\nDía 367";
  expect(reviewItinerary(pasted)).toEqual({
    rows: [{ line: 2, row: itinerary[0] }, { line: 5, row: itinerary[1] }],
    invalid: [{ line: 1, text: "Circuito" }, { line: 7, text: "Día 367" }],
  });
  expect(moveDay(itinerary, 0, 1)).toEqual([{ ...itinerary[1], day: 1 }, { ...itinerary[0], day: 3 }]);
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

test("shares the returned version between block and scalar saves before publishing", async () => {
  vi.mocked(saveBlockAction).mockResolvedValueOnce({ version: 8 }).mockResolvedValueOnce({ version: 10 });
  vi.mocked(updateProgram).mockResolvedValueOnce({ version: 9 }).mockResolvedValueOnce({ version: 11 });
  vi.mocked(setProgramState).mockResolvedValueOnce({ version: 12 });
  const dirty = ["itinerary", "embedUrl", "rates", "notesKeepInMind"] as const;
  const drafts = { itinerary: { rows: itinerary }, embedUrl: { value: null }, rates: { rows: rates }, notesKeepInMind: { value: "" } };
  const result = await saveEditor("programa", 7, new FormData(), [...dirty], true, drafts);
  expect(saveBlockAction).toHaveBeenNthCalledWith(1, "programa", 7, "itinerary", itinerary);
  expect(updateProgram).toHaveBeenNthCalledWith(1, "programa", 8, { embedUrl: null });
  expect(saveBlockAction).toHaveBeenNthCalledWith(2, "programa", 9, "rates", rates);
  expect(updateProgram).toHaveBeenNthCalledWith(2, "programa", 10, { notesKeepInMind: "" });
  expect(setProgramState).toHaveBeenCalledWith("programa", "publicado", "Publicación desde el CMS");
  expect(updateProgram).toHaveBeenCalledBefore(vi.mocked(setProgramState));
  expect(result).toEqual({ saved: dirty, version: 12 });
});

test.each(["conflict", "validation"] as const)("keeps the unsaved block and stops publication on %s", async (error) => {
  vi.mocked(saveBlockAction).mockResolvedValueOnce({ version: 8 }).mockResolvedValueOnce({ error: "conflict" });
  const result = await saveEditor("programa", 7, new FormData(), ["hotels", "rates", "embedUrl"], true, {
    hotels: { rows: hotels }, rates: error === "validation" ? null : { rows: rates }, embedUrl: { value: null },
  });
  expect(result).toEqual({ version: 8, saved: ["hotels"], failed: "rates", error });
  expect(saveBlockAction).toHaveBeenCalledTimes(error === "validation" ? 1 : 2);
  expect(updateProgram).not.toHaveBeenCalled();
  expect(setProgramState).not.toHaveBeenCalled();
});

test("shows saved block content without write controls in read-only mode", () => {
  const markup = renderToStaticMarkup(<>
    <Block4 data={{ items: [{ kind: "incluye", body: "Traslados" }], embedUrl: null }} />
    <Block5 itinerary={itinerary} />
    <Block6 data={{ hotels, rates: [{ label: "Habitación doble", amount: "99.50" }], supplements: [],
      notes: "Consulta la disponibilidad", categories: ["4 estrellas"] }} />
  </>);
  for (const text of ["Traslados", "Llegada a Cusco", "Casa Andina", "99.50", "Consulta la disponibilidad"]) expect(markup).toContain(text);
  expect(markup).not.toMatch(/<(button|input|select|textarea)\b/);
});
