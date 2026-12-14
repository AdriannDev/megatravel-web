import { Ticket } from "lucide-react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import type { AlertItem } from "../../../../lib/operations/alert-list";
import { AlertLevelBadge, alertLevels, remainingLabel } from "./alert-level";
import { AlertTable } from "./alert-table";
import { Metric } from "./metric";
import { Panel } from "./panel";

const alert = (overrides: Partial<AlertItem> = {}): AlertItem => ({
  key: "dep-1:dl-1:red",
  departureId: "dep-1",
  mtpe: "MTPE-0101",
  programName: "Turquía Clásica",
  date: "2027-03-10",
  label: "Devolución parcial",
  dueOn: "2027-01-05",
  level: "red",
  daysLeft: 12,
  sold: 14,
  guaranteed: 30,
  available: 16,
  programType: "bloqueo",
  read: false,
  ...overrides,
});

test("UX2 Metric shows label, value, detail and its tone icon", () => {
  const html = renderToStaticMarkup(<Metric label="Cupo inicial" value={30} detail="Bloqueo" icon={Ticket} tone="green" />);
  expect(html).toMatch(/Cupo inicial.*data-tone="green".*<svg[^>]*aria-hidden="true"/);
  expect(html).toMatch(/<strong[^>]*>30<\/strong>.*Bloqueo/);
});

test("UX2 Panel renders a titled section with optional subtitle and actions", () => {
  const html = renderToStaticMarkup(
    <Panel title="Plazos por salida" subtitle="3 plazos" actions={<a href="/x">Ver todas</a>}><p>Cuerpo</p></Panel>,
  );
  expect(html).toMatch(/^<section[^>]*aria-labelledby="([^"]+)".*<h2 id="\1"[^>]*>Plazos por salida<\/h2>/);
  expect(html).toMatch(/3 plazos.*href="\/x"[^>]*>Ver todas.*<p>Cuerpo<\/p>/);
});

test.each([
  ["black", -3, "Negra", "Venció hace 3 días"],
  ["black", -1, "Negra", "Venció hace 1 día"],
  ["red", 0, "Roja", "Vence hoy"],
  ["amber", 1, "Ámbar", "En 1 día"],
  ["gray", 90, "Gris", "En 90 días"],
] as const)("UX3 %s with %i days reads «%s · %s», never color alone", (level, days, label, remaining) => {
  expect(remainingLabel(days)).toBe(remaining);
  const html = renderToStaticMarkup(<AlertLevelBadge level={level} daysLeft={days} />);
  expect(html).toContain(`data-alert-level="${level}"`);
  expect(html).toContain(`bg-mt-alert-${level} text-mt-alert-${level}-ink`);
  expect(html).toMatch(new RegExp(`<strong[^>]*>${label}</strong>.*${remaining}`));
});

test("UX3 a missing deadline reads «Sin fecha límite» with no remaining days", () => {
  const html = renderToStaticMarkup(<AlertLevelBadge level="missing" daysLeft={null} />);
  expect(html).toContain("Sin fecha límite");
  expect(html).not.toMatch(/En \d|Venció/);
  expect(alertLevels.missing.action).toBe("Completar el plazo");
});

test("AlertTable lists the prototype columns with a link to the departure deadlines", () => {
  const html = renderToStaticMarkup(<AlertTable rows={[alert()]} />);
  const headers = [...html.matchAll(/<th scope="col"[^>]*>(.*?)<\/th>/g)].map(([, text]) => text);
  expect(headers).toEqual([
    "Programa / salida", "Tipo de programa", "Fecha límite", "Alerta",
    "Sillas vendidas", "Sillas garantizadas", "Sillas disponibles", "Gestión",
  ]);
  expect(html).toMatch(/role="region"[^>]*aria-label="Alertas por plazo"[^>]*tabindex="0"|tabindex="0"[^>]*role="region"[^>]*aria-label="Alertas por plazo"/);
  expect(html).toMatch(/href="\/admin\/operaciones\/salidas\/dep-1\/plazos"[^>]*>Turquía Clásica<\/a>/);
  expect(html).toContain(">MTPE-0101 · 10 mar. 2027<");
  expect(html).not.toContain("MTPE MTPE");
  expect(html).toMatch(/Bloqueo.*5 ene. 2027.*Devolución parcial.*Roja.*En 12 días.*>14<.*>30<.*>16<.*Revisar devolución o reducción/);
});

test("UX7 the AlertTable program link covers its whole cell as a 44 px target without changing its look", () => {
  const html = renderToStaticMarkup(<AlertTable rows={[alert()]} />);
  expect(html).toMatch(/<td class="[^"]*\brelative\b[^"]*"><a [^>]*class="[^"]*before:absolute before:inset-0[^"]*"[^>]*>Turquía Clásica<\/a>/);
});

test("AlertTable shows «T/L aéreo por definir» without a due date and honours limit", () => {
  const rows = [alert({ key: "a", dueOn: null, level: "missing", daysLeft: null, label: "T/L aéreo" }), alert({ key: "b" }), alert({ key: "c" })];
  const html = renderToStaticMarkup(<AlertTable rows={rows} limit={2} />);
  expect(html.match(/<tr/g)).toHaveLength(3);
  expect(html).toMatch(/—.*T\/L aéreo por definir/);
});

test("AlertTable shows the empty message without rows", () => {
  expect(renderToStaticMarkup(<AlertTable rows={[]} />)).toContain("Sin plazos para mostrar en esta vista.");
});
