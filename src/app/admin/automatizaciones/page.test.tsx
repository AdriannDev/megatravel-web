import { redirect } from "next/navigation";
import { renderToReadableStream } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { verifySession } from "../../../lib/auth/dal";
import { automationLog, listDepartures, type BoardRow } from "../../../lib/content/board";
import AutomationsPage from "./page";

vi.mock("../../../lib/auth/dal", () => ({ verifySession: vi.fn() }));
vi.mock("../../../lib/content/board", () => ({ automationLog: vi.fn(), listDepartures: vi.fn() }));

const departure: BoardRow = {
  id: "salida", version: 1, date: "2027-03-13", retirementDate: "2027-03-06", retirementLeadDays: 7, state: "publicado",
  priceCondition: "Por persona en habitación doble", priority: 2,
  quota: 12, quotaVisible: true, initialQuota: 12, guaranteed: 12, totalQuota: 12, sold: 0,
  lastSeats: false, lastSeatsSource: null, lastSeatsThreshold: 3, opState: null,
  priceDouble: 1500, pricePrevious: null, promotion: null,
  program: { id: "programa", mtpeCode: 10038, title: "Circuito", zoneId: "zone", zone: "Perú", destination: null, days: 8, nights: 7 },
};
type Log = Awaited<ReturnType<typeof automationLog>>;
const newestQuota: Log["quotas"][number] = {
  id: "q1", departureId: departure.id, changedAt: new Date("2026-12-04T18:00:00Z"), source: "drive",
  date: departure.date, mtpeCode: departure.program.mtpeCode, title: departure.program.title,
  actor: "sheet-sync", oldQuota: 0, newQuota: 12,
};
const earlierQuota: Log["quotas"][number] = {
  ...newestQuota, id: "q2", changedAt: new Date("2026-12-03T18:00:00Z"), source: "manual",
  actor: "Ana", oldQuota: null, newQuota: 0,
};
const newestRetirement: Log["retirements"][number] = {
  id: "r1", entity: "departure", entityId: "retired-departure", mtpeCode: 10039, date: "2026-12-11",
  changedAt: new Date("2026-12-04T05:05:00Z"), actor: "retire-departures", reason: null, title: "Circuito retirado",
};
const earlierRetirement: Log["retirements"][number] = {
  ...newestRetirement, id: "r2", entity: "program", entityId: "retired-program", mtpeCode: 10040, date: null,
  changedAt: new Date("2026-11-15T05:05:00Z"),
};

const page = (salida = departure.id) => AutomationsPage({ searchParams: Promise.resolve({ salida }) });
const html = async () => new Response(await renderToReadableStream(await page())).text();

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-05T12:00:00Z"));
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role: "producto" });
  vi.mocked(listDepartures).mockResolvedValue([departure]);
  vi.mocked(automationLog).mockResolvedValue({
    quotas: [newestQuota, earlierQuota, { ...earlierQuota, id: "q3", departureId: "otra-salida", actor: "Otro proceso" }],
    retirements: [newestRetirement, earlierRetirement,
      { ...earlierRetirement, id: "r3", mtpeCode: 10041, changedAt: new Date("2026-10-01T05:05:00Z") }],
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.resetAllMocks();
});

test("shows the selected departure's quota history and recent automatic retirements, newest first", async () => {
  const markup = await html();
  const quotas = markup.match(/aria-labelledby="historial-cupos"[^]*?<\/section>/)?.[0] ?? "";
  const retirements = markup.match(/aria-labelledby="retiradas-automaticas"[^]*?<\/section>/)?.[0] ?? "";
  expect(quotas).toContain("Historial de cupos");
  expect(quotas).toContain('<option value="salida" selected="">MTPE-10038');
  expect(quotas).toMatch(/<dd>Drive<\/dd>.*<dd>sheet-sync<\/dd>.*<dt>Cupo anterior<\/dt><dd>0<\/dd>.*<dt>Cupo nuevo<\/dt><dd>12<\/dd>/);
  expect(quotas).toMatch(/<dd>Manual<\/dd>.*<dd>Ana<\/dd>.*<dd>Sin informar<\/dd>/);
  expect(quotas).not.toContain("Otro proceso");
  expect(Array.from(quotas.matchAll(/<time[^>]*datetime="([^"]+)"/gi), (match) => match[1]))
    .toEqual([newestQuota, earlierQuota].map(({ changedAt }) => changedAt.toISOString()));
  expect(retirements).toContain("Retiradas automáticas recientes");
  expect(retirements).toMatch(/MTPE-10039.*<time datetime="2026-12-11">Salida del .*MTPE-10040.*<span>Programa<\/span>/i);
  expect(retirements).not.toContain("MTPE-10041");
  expect(Array.from(retirements.matchAll(/<time[^>]*datetime="([^"]+)"/gi), (match) => match[1]))
    .toEqual([newestRetirement.changedAt.toISOString(), newestRetirement.date, earlierRetirement.changedAt.toISOString()]);
});

test.each([
  ["administrador", false], ["producto", false], ["marketing", true], ["ventas", true], ["reservas", true],
] as const)("allows %s to select a departure and view both histories", async (role, readOnly) => {
  vi.mocked(verifySession).mockResolvedValue({ userId: "user", role });
  const markup = await html();

  expect(verifySession).toHaveBeenCalledOnce();
  expect(listDepartures).toHaveBeenCalledExactlyOnceWith({ tab: "todas" });
  expect(automationLog).toHaveBeenCalledOnce();
  expect(markup).toMatch(/<form\b(?=[^>]*action="\/admin\/automatizaciones")(?=[^>]*method="get")/);
  expect(markup).toContain("sheet-sync");
  expect(markup).toContain("MTPE-10039");
  expect(markup.includes("Solo lectura")).toBe(readOnly);
  expect(markup).toMatch(/^<main class="grid min-w-0 gap-5 p-4 pb-12 sm:p-6">/);
});

test("redirects unauthenticated visitors before loading either history", async () => {
  vi.mocked(verifySession).mockImplementationOnce(async () => redirect("/admin/login"));

  await expect(page()).rejects.toHaveProperty("digest", expect.stringContaining(";/admin/login;"));
  expect(listDepartures).not.toHaveBeenCalled();
  expect(automationLog).not.toHaveBeenCalled();
});
