import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { findAll, mountHooks } from "../../../components/programs/detail/hook-harness";
import { PageHeader } from "./page-header";
import { SafeImage } from "./safe-image";
import { STATE_LABELS, StatePill, type PillState } from "./state-pill";
import * as styles from "./styles";

vi.mock("react", { spy: true });
afterEach(() => vi.resetAllMocks());

test("PageHeader renders eyebrow, a focusable h1, description and actions in order", () => {
  const markup = renderToStaticMarkup(
    <PageHeader id="titulo-promociones" eyebrow="Campañas comerciales" title="Promociones" description="Etiquetas públicas"
      actions={<button type="button">Nueva promoción</button>} />,
  );
  expect(markup).toMatch(/Campañas comerciales[^]*<h1 id="titulo-promociones" tabindex="-1"[^>]*>Promociones<\/h1>[^]*Etiquetas públicas[^]*Nueva promoción/);
  expect(markup).not.toContain("Solo lectura");
});

test("PageHeader eyebrow and description reach AA on the canvas (mt-secondary, about 7:1; mt-muted is 4.47:1)", () => {
  const markup = renderToStaticMarkup(<PageHeader eyebrow="Campañas comerciales" title="Promociones" description="Etiquetas públicas" />);
  expect(markup).toMatch(/<p class="[^"]*text-mt-secondary[^"]*">Campañas comerciales<\/p>/);
  expect(markup).toMatch(/<p class="[^"]*text-mt-secondary[^"]*">Etiquetas públicas<\/p>/);
  expect(markup).not.toContain("text-mt-muted");
});

test("PageHeader shows the read-only pill with an icon when the role cannot edit", () => {
  const markup = renderToStaticMarkup(<PageHeader title="Programas" readOnly />);
  expect(markup).toMatch(/<svg[^>]*aria-hidden="true"[^]*Solo lectura/);
});

const states: [PillState, string][] = [
  ["publicado", "Publicado"], ["borrador", "Borrador"], ["retirado", "Retirado"], ["oculto", "Oculto"],
  ["agotada", "Agotada · oculta en la web"], ["cerrada", "Cerrada en Operaciones"],
];

test.each(states)("StatePill %s shows an icon and the text %s, never color alone", (state, label) => {
  const markup = renderToStaticMarkup(<StatePill state={state} />);
  expect(STATE_LABELS[state]).toBe(label);
  expect(markup).toMatch(new RegExp(`<svg[^>]*aria-hidden="true"[^]*${label}`));
  expect(markup).toMatch(/text-xs/);
});

test("each StatePill state has its own icon and colors", () => {
  const markups = states.map(([state]) => renderToStaticMarkup(<StatePill state={state} />).replace(/>[^<]*</g, "><"));
  expect(new Set(markups).size).toBe(states.length);
});

test("SafeImage renders the image lazily with its alt text", () => {
  const markup = renderToStaticMarkup(<SafeImage src="/a.jpg" alt="Atenas" className="size-10" />);
  expect(markup).toMatch(/<img[^>]*src="\/a.jpg"[^>]*alt="Atenas"|<img[^>]*alt="Atenas"[^>]*src="\/a.jpg"/);
  expect(markup).toContain('loading="lazy"');
});

test("SafeImage with an empty alt is decorative: the placeholder exposes no img role", () => {
  const markup = renderToStaticMarkup(<SafeImage alt="" fallbackLabel="—" />);
  expect(markup).not.toContain('role="img"');
  expect(markup).not.toContain("aria-label");
  expect(markup).toMatch(/^<div aria-hidden="true"/);
});

test("SafeImage without a source shows a labelled placeholder with text", () => {
  const markup = renderToStaticMarkup(<SafeImage alt="Portada de Grecia" fallbackLabel="Sin imagen" />);
  expect(markup).not.toContain("<img");
  expect(markup).toMatch(/role="img"[^>]*aria-label="Portada de Grecia"|aria-label="Portada de Grecia"[^>]*role="img"/);
  expect(markup).toContain("Sin imagen");
});

test("SafeImage falls back when the image fails to load and retries when the source changes", () => {
  const harness = mountHooks(SafeImage, { src: "/rota.jpg", alt: "Tour" });
  const image = findAll(harness.tree, (element) => element.type === "img")[0];
  harness.act(() => (image.props.onError as () => void)());
  expect(findAll(harness.tree, (element) => element.type === "img")).toHaveLength(0);
  expect(findAll(harness.render({ src: "/nueva.jpg" }), (element) => element.type === "img")).toHaveLength(1);
});

test("button, field, pill and segmented classes meet the 44 px target and 12 px text", () => {
  for (const name of ["buttonPrimary", "buttonSecondary", "buttonOrange", "buttonDanger", "field", "segmentedItem"] as const) {
    expect(styles[name]).toContain("min-h-11");
  }
  for (const name of ["buttonPrimary", "buttonSecondary", "buttonOrange", "buttonDanger", "field", "pill", "segmentedItem"] as const) {
    expect(styles[name]).toMatch(/\btext-(xs|sm)\b/);
  }
  expect(styles.segmentedItem).toMatch(/aria-(pressed|selected):/);
  expect(styles.buttonPrimary).toContain("bg-mt-blue");
  expect(styles.buttonOrange).toContain("bg-mt-orange");
});
