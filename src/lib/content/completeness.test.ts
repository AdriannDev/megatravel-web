import { expect, test } from "vitest";
import { completeness, type CompletenessInput } from "./completeness";

// Spec 005 R4: blocks 3 and 8 follow `media`; without it the 009 result is unchanged.
const full: CompletenessInput = {
  program: { title: "Roma clásica", days: 6, nights: 5, cities: ["Roma"], useGlobalConditions: false },
  zones: ["eu"], rates: [{}], itinerary: [{}], listItems: [{ kind: "incluye" }, { kind: "condicion" }], departures: [{ state: "publicado" }], countries: [{}],
};

test("without media, blocks 3 and 8 stay false as in 009", () => {
  expect(completeness(full)).toEqual({ blocks: [true, true, false, true, true, true, true, false, true], ready: 7 });
});

test.each([
  [{ hasPrimaryOrGallery: true, hasPassengerPhotos: true }, [true, true], 9],
  [{ hasPrimaryOrGallery: true, hasPassengerPhotos: false }, [true, false], 8],
  [{ hasPrimaryOrGallery: false, hasPassengerPhotos: true }, [false, true], 8],
  [{ hasPrimaryOrGallery: false, hasPassengerPhotos: false }, [false, false], 7],
])("media %o → blocks 3 and 8 %o, %i/9", (media, [block3, block8], ready) => {
  const { blocks, ready: count } = completeness({ ...full, media });
  expect([blocks[2], blocks[7], count]).toEqual([block3, block8, ready]);
});
