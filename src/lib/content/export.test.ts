import { expect, test } from "vitest";
import { type ProgramRows, serializeProgram } from "./export";
import { plain } from "./format";

// 2027-03-10 22:00 in Lima is already 2027-03-11 in UTC: "today" must come from settings.timezone (R16).
const clock = { timezone: "America/Lima", now: new Date("2027-03-11T03:00:00Z") };
const departure = (date: string, extra: object = {}) => ({
  id: "b8d9c1fa-70aa-4a06-aeba-a5fa7fec9c8a", programId: "p", date, priceCondition: "Por persona", retirementLeadDays: 2, priority: null, quota: 10, quotaVisible: true, lastSeats: false, lastSeatsThreshold: null,
  priceDouble: "1899.50", pricePrevious: null, state: "publicado" as const, promotionId: null,
  version: 1, createdAt: clock.now, updatedAt: clock.now, createdBy: null, updatedBy: null, promotion: null, ...extra,
});

const rows = {
  program: {
    mtpeCode: 10001, title: "<b>Europa</b> clásica", days: 14, nights: 13, cities: ["Roma"],
    destination: "Roma", tier: null, flightLabelTyped: null, airRoute: null, bookingUrl: null, descriptionUrl: null, embedUrl: null,
    useGlobalConditions: false, newBadgeEnabled: false, newBadgeLabel: null, newBadgeEndsOn: null,
    hotelNotes: ["Niños < 12"], rateNotes: ["<b>En USD</b>"], supplementNotes: ["Equipaje"],
    origin: "Lima", reelUrl: "https://example.com/reel", reelCaption: "<b>Conoce</b> Roma",
    legalNotice: null, relatedSubtitle: "Viajes <i>similares</i>",
  },
  zones: ["Europa", "Mediterráneo"],
  countries: ["Italia"], airlines: [], cruiseLine: null,
  defaultConditions: ["Condición global"], defaultLegalNotice: "Aviso <b>global</b>",
  cardPromotions: [
    { id: "oferta", label: "Oferta <b>especial</b>", color: "#112233", style: "cinta", design: "semana_santa", startsOn: null, endsOn: null },
  ],
  departures: [
    departure("2027-03-11"), // cutoff 2027-03-09: unavailable
    departure("2027-03-12", { priceDouble: "1500.00", priority: 4, quota: 2, lastSeatsThreshold: 3 }), // cutoff today: available
    departure("2027-04-01", { quota: 0 }),
    departure("2027-04-02", { state: "retirado" }),
    departure("2027-05-01", {
      quota: 17, quotaVisible: false, pricePrevious: "2100.00",
      promotion: { id: "verano", label: "Verano", color: "#FF0000", style: "estandar", design: "fiestas_patrias", startsOn: "2027-03-10", endsOn: "2027-03-10" },
    }),
  ],
  rates: [{ label: "Doble", amount: "1899.50" }], supplements: [],
  itinerary: [{ day: 1, title: "Llegada", body: "<p>Traslado</p>" }],
  listItems: [{ kind: "incluye", body: "Vuelos" }, { kind: "condicion", body: "No reembolsable" }],
  hotels: [], optionalTours: [{ name: "Capri", body: "Día libre", amount: null }],
} satisfies ProgramRows;

test("015 R5: serializes the exact public contract on the retirement day in Lima", () => {
  expect(serializeProgram(rows, clock)).toStrictEqual({
    code: 10001, title: "Europa clásica", days: 14, nights: 13, zones: ["Europa", "Mediterráneo"],
    destination: "Roma", tier: null, origin: "Lima", countries: ["Italia"], airlines: [], cities: ["Roma"],
    flightLabel: null, airRoute: null, bookingUrl: null, descriptionUrl: null, embedUrl: null,
    reel: { url: "https://example.com/reel", caption: "Conoce Roma" },
    fromPrice: 1500, cruiseLine: null, newBadge: null, cornerPromotion: null,
    departures: [
      { date: "2027-03-12", returnDate: "2027-03-25", priceDouble: 1500, pricePrevious: null, quota: 2, lastSeats: true,
        priceCondition: "Por persona", priority: 4, retirementDate: "2027-03-10", promotion: null },
      { date: "2027-05-01", returnDate: "2027-05-14", priceDouble: 1899.5, pricePrevious: 2100, quota: null, lastSeats: false,
        priceCondition: "Por persona", priority: null, retirementDate: "2027-04-29",
        promotion: { id: "verano", label: "Verano", color: "#FF0000", style: "estandar", design: "fiestas_patrias" } },
    ],
    rates: [{ label: "Doble", amount: 1899.5 }], supplements: [], itinerary: [{ day: 1, title: "Llegada", body: "Traslado" }],
    includes: ["Vuelos"], excludes: [], requirements: [], conditions: ["No reembolsable"], hotels: [],
    optionalTours: [{ name: "Capri", body: "Día libre", amount: null }],
    hotelNotes: ["Niños \uFF1C 12"], rateNotes: ["En USD"], supplementNotes: ["Equipaje"],
    legalNotice: "Aviso global", relatedSubtitle: "Viajes similares",
    cardPromotions: [{ id: "oferta", label: "Oferta especial", color: "#112233", style: "estandar", design: "semana_santa" }],
  });
});

test("024 R10: chooses the first active Flash Sale before Triple Incentivo for the card corner", () => {
  const base = { ...rows.cardPromotions[0], label: "Campaña" };
  const triple = { ...base, id: "triple", style: "triple_incentivo" };
  const flash = { ...base, id: "flash", style: "flash_sale" };
  const json = (...promotions: object[]) => serializeProgram({ ...rows,
    departures: promotions.map((promotion, index) => departure(`2027-03-${12 + index}`, { promotion })),
  }, clock);
  expect(json(triple, flash, { ...flash, id: "flash-2" }).cornerPromotion).toMatchObject({ id: "flash", style: "flash_sale" });
  expect(json(triple, { ...flash, endsOn: "2027-03-09" }).cornerPromotion).toMatchObject({ id: "triple", style: "triple_incentivo" });
  expect(json(base).cornerPromotion).toBeNull();
});

test("015 R5: selects global conditions and prefers the program legal notice", () => {
  const json = serializeProgram(withProgram({ useGlobalConditions: true, legalNotice: "<p>Aviso propio</p>" }), clock);
  expect(json.conditions).toStrictEqual(["Condición global"]);
  expect(json.legalNotice).toBe("Aviso propio");
});

test("R15: no value contains HTML", () => {
  const json = serializeProgram(rows, clock);

  expect(JSON.stringify(json)).not.toContain("<");
  expect(json.title).toBe("Europa clásica");
  expect(json.itinerary[0].body).toBe("Traslado");
  expect(plain("a <script>x</script> <!-- c --> < b")).toBe("a x  \uFF1C b");
  expect(plain("Edad < 12 o > 65")).toBe("Edad \uFF1C 12 o > 65");
  expect(plain("1<2 y 3>2; <b>ok</b>")).toBe("1\uFF1C2 y 3>2; ok");
  expect(plain(`<abbr title="Edad < 12">Menores</abbr> <a href='x>y'>z</a>`)).toBe("Menores z");
});

test("R14: an expired promotion is not exported; no available departure gives fromPrice null (R4)", () => {
  const later = { ...clock, now: new Date("2027-04-15T15:00:00Z") };
  const json = serializeProgram(rows, later);

  expect(json.departures.map((d) => [d.date, d.promotion])).toEqual([["2027-05-01", null]]);
  expect(serializeProgram({ ...rows, departures: [] }, clock).fromPrice).toBeNull();
});

const withProgram = (extra: Partial<ProgramRows["program"]>): ProgramRows =>
  ({ ...rows, program: { ...rows.program, ...extra } });

test("024 R8: exposes the program tier in the public payload", () => {
  expect(serializeProgram(withProgram({ tier: "plus" }), clock)).toHaveProperty("tier", "plus");
});

test("013 R3: «Nuevo» lasts through endsOn in the agency time zone, defaults to NUEVO and is null when disabled or expired", () => {
  const badge = (extra: object, at = clock) => serializeProgram(withProgram({ newBadgeEnabled: true, ...extra }), at).newBadge;
  // 2027-03-11 03:00 UTC is still 2027-03-10 in Lima.
  expect(badge({ newBadgeLabel: null, newBadgeEndsOn: "2027-03-10" })).toStrictEqual({ label: "NUEVO", endsOn: "2027-03-10" });
  expect(badge({ newBadgeLabel: " <i></i> ", newBadgeEndsOn: null })).toStrictEqual({ label: "NUEVO", endsOn: null });
  expect(badge({ newBadgeLabel: "Nuevo", newBadgeEndsOn: "2027-03-10" }, { ...clock, now: new Date("2027-03-11T05:00:00Z") })).toBeNull();
  expect(serializeProgram(withProgram({ newBadgeEnabled: false, newBadgeLabel: "Nuevo", newBadgeEndsOn: null }), clock).newBadge)
    .toBeNull();
});
