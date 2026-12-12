import { expect, test } from "vitest";
import { type ProgramJson, type ProgramRows, serializeProgram } from "./export";
import { plain } from "./format";

// 2027-03-10 22:00 in Lima is already 2027-03-11 in UTC: "today" must come from settings.timezone (R16).
const clock = { timezone: "America/Lima", now: new Date("2027-03-11T03:00:00Z") };
const departure = (date: string, extra: object = {}) => ({
  id: date, programId: "p", date, retirementLeadDays: 2, priority: null, quota: 10, quotaVisible: true, lastSeats: false, lastSeatsThreshold: null,
  priceDouble: "1899.50", pricePrevious: null, state: "publicado" as const, promotionId: null, quotaReviewedAt: null,
  version: 1, createdAt: clock.now, updatedAt: clock.now, createdBy: null, updatedBy: null, promotion: null, ...extra,
});

const rows = {
  program: {
    mtpeCode: 10001, title: "<b>Europa</b> clásica", days: 14, nights: 13, cities: ["Roma"],
    cruiseLineId: null, flightLabel: null, airRoute: null, bookingUrl: null, descriptionUrl: null, embedUrl: null,
    useGlobalConditions: false, newBadgeEnabled: false, newBadgeLabel: null, newBadgeEndsOn: null,
    hotelNotes: ["Niños < 12"], rateNotes: [], supplementNotes: [],
  },
  zone: "Europa", countries: ["Italia"], categories: [], airlines: [],
  departures: [
    departure("2027-03-11"), // cutoff 2027-03-09: unavailable
    departure("2027-03-12", { priceDouble: "1500.00", quota: 2, lastSeatsThreshold: 3 }), // cutoff today: available
    departure("2027-04-01", { quota: 0 }),
    departure("2027-04-02", { state: "retirado" }),
    departure("2027-05-01", {
      quota: null, quotaVisible: false, pricePrevious: "2100.00",
      promotion: { label: "Verano", color: "#FF0000", style: "cinta", startsOn: "2027-03-10", endsOn: "2027-03-10" },
    }),
  ],
  rates: [{ label: "Doble", amount: "1899.50" }], supplements: [],
  itinerary: [{ day: 1, title: "Llegada", body: "<p>Traslado</p>" }],
  listItems: [{ kind: "incluye", body: "Vuelos" }, { kind: "condicion", body: "No reembolsable" }],
  hotels: [], optionalTours: [{ name: "Capri", body: "Día libre", amount: null }],
} satisfies ProgramRows;

test("R15: only available departures (R3, agency time zone), typed values and derived fields", () => {
  const json = serializeProgram(rows, clock);

  expect(json.departures).toEqual([
    { date: "2027-03-12", returnDate: "2027-03-25", priceDouble: 1500, pricePrevious: null, quota: 2, lastSeats: true, promotion: null },
    {
      date: "2027-05-01", returnDate: "2027-05-14", priceDouble: 1899.5, pricePrevious: 2100, quota: null, lastSeats: false,
      promotion: { label: "Verano", color: "#FF0000", style: "cinta" },
    },
  ]);
  expect(json.fromPrice).toBe(1500);
  expect(json.rates).toEqual([{ label: "Doble", amount: 1899.5 }]);
  expect(json.includes).toEqual(["Vuelos"]);
  expect(json.conditions).toEqual(["No reembolsable"]);
  expect(json.excludes).toEqual([]);
  expect(json.optionalTours).toEqual([{ name: "Capri", body: "Día libre", amount: null }]);
});

test("R15: no value contains HTML", () => {
  const json = serializeProgram(rows, clock);

  expect(JSON.stringify(json)).not.toContain("<");
  expect(json.title).toBe("Europa clásica");
  expect(json.itinerary[0].body).toBe("Traslado");
  expect(json.notes.keepInMind).toBe("Niños \uFF1C 12");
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

type HomeFields = Pick<ProgramJson, "cruiseLine" | "newBadge" | "featuredPriority">;
const homeFields = (json: ProgramJson): HomeFields =>
  ({ cruiseLine: json.cruiseLine, newBadge: json.newBadge, featuredPriority: json.featuredPriority });
const withProgram = (extra: object, more: Partial<ProgramRows> = {}) =>
  ({ ...rows, ...more, program: { ...rows.program, ...extra } }) as ProgramRows;

test("013 R3: cruise line, featured priority and «Nuevo» badge as plain text, null when absent (002/004 shape kept)", () => {
  const badge = { newBadgeEnabled: true, newBadgeLabel: "<b>Estreno</b> 2027", newBadgeEndsOn: "2027-03-10", };

  expect(homeFields(serializeProgram(withProgram(badge, { cruiseLine: "MSC <i>Cruceros</i>", departures: [
    departure("2027-03-11", { priority: 50 }), departure("2027-03-12", { priority: 2 }), departure("2027-04-01", { priority: 8 }),
  ] }), clock))).toStrictEqual({
    cruiseLine: "MSC Cruceros", newBadge: { label: "Estreno 2027", endsOn: "2027-03-10" }, featuredPriority: 8,
  });
  expect(homeFields(serializeProgram(rows, clock))).toStrictEqual({ cruiseLine: null, newBadge: null, featuredPriority: null });
  expect(Object.keys(serializeProgram(rows, clock))).not.toContain("origin");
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
