import { expect, test } from "vitest";
import { completeness, type CompletenessInput } from "./completeness";

const full: CompletenessInput = {
  program: { mtpeCode: 10001, title: "Roma clásica", days: 6, cities: ["Roma"], useGlobalConditions: false },
  countries: [{}], departures: [{ state: "publicado" }],
  listItems: ["incluye", "incluye", "incluye", "no_incluye", "no_incluye", "condicion"].map((kind) => ({ kind })) as CompletenessInput["listItems"],
  itinerary: [{}, {}, {}], hotels: [{ country: "Perú" }], rates: [{}], supplements: [], optionalTours: [], sharedTours: [{}],
};

test("018 B4: the seven implemented sections can reach complete, for 78%", () => {
  expect(completeness(full)).toEqual({
    sections: { general: "complete", departures: "complete", "media-resources": "empty", includes: "complete",
      itinerary: "complete", tables: "complete", optionals: "complete", passengers: "empty", "related-conditions": "complete" },
    blocks: [true, true, false, true, true, true, true, false, true], ready: 7, percentage: 78,
  });
});

test("018 B4: partially populated sections follow the prototype thresholds", () => {
  const result = completeness({
    ...full, countries: [], departures: [{ state: "retirado" }], listItems: [{ kind: "no_incluye" }], itinerary: [{}, {}],
    hotels: [], rates: [], supplements: [{}], optionalTours: [{}], sharedTours: [],
  });
  expect(result.sections).toMatchObject({ general: "partial", departures: "partial", includes: "partial", itinerary: "partial",
    tables: "partial", optionals: "complete", "related-conditions": "partial" });
  expect(result).toMatchObject({ ready: 1, percentage: 11 });
});

test("023 R12: a hotel without a country keeps the prices section partial", () => {
  expect(completeness({ ...full, hotels: [...full.hotels, { country: "" }] }).sections.tables).toBe("partial");
});

test("018 B4: an empty program can inherit global conditions and automatic related programs", () => {
  const result = completeness({
    program: { mtpeCode: 0, title: "", days: 0, cities: [], useGlobalConditions: true },
    countries: [], departures: [], listItems: [], itinerary: [], hotels: [], rates: [], supplements: [], optionalTours: [], sharedTours: [],
  });
  expect(result.sections).toMatchObject({ general: "empty", departures: "empty", includes: "empty", itinerary: "empty",
    tables: "empty", optionals: "empty", "related-conditions": "complete" });
});

test.each([
  [false, false, 2, 0, "empty", "empty"],
  [false, true, 0, 1, "partial", "partial"],
  [true, false, 1, 1, "partial", "partial"],
  [true, false, 2, 2, "complete", "complete"],
] as const)("010 B6: hero=%s reel=%s gallery=%i passengers=%i", (hero, reel, gallery, passengers, resources, photos) => {
  const input = { ...full, program: { ...full.program, reelUrl: reel ? "https://example.com/reel" : null }, media: { hero, gallery, passengers } };
  expect(completeness(input).sections).toMatchObject({ "media-resources": resources, passengers: photos });
});
