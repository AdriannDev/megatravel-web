import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { ProgramActionBar } from "./action-bar";
import { trackPublicEvent } from "../public/ga4-analytics";
import { DetailDialog } from "./detail/dialog";
import { byName, findAll, mountHooks, queryByName, textOf } from "./detail/hook-harness";

vi.mock("react", { spy: true });
vi.mock("../public/ga4-analytics", () => ({ trackPublicEvent: vi.fn() }));
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const title = "Turquía & Grecia";
const shareUrl = "https://example.com/programas/10038?canal=web";

function setup({ writeText = vi.fn(async () => {}), share }: { writeText?: () => Promise<void>; share?: (data: ShareData) => Promise<void> } = {}) {
  vi.useFakeTimers();
  vi.stubGlobal("navigator", { clipboard: { writeText }, ...(share ? { share } : {}) });
  const harness = mountHooks(ProgramActionBar, { title, shareUrl });
  const status = () => textOf(findAll(harness.tree, (element) => element.props.role === "status")[0]).trim();
  const dialog = () => findAll(harness.tree, (element) => element.type === DetailDialog)[0];
  const press = async (name: string) => {
    await (byName(harness.tree, name, "button").props.onClick as () => Promise<void>)();
    harness.render();
  };
  return { harness, status, dialog, press, writeText };
}

test("offers copy and share with icons and hides pending downloads by default", () => {
  const markup = renderToStaticMarkup(<ProgramActionBar title={title} shareUrl={shareUrl} />);
  for (const label of ["Copiar enlace", "Compartir"]) expect(markup).toMatch(new RegExp(`<button[^>]*><svg[^>]*aria-hidden="true"[^>]*>.*?</svg>${label}</button>`));
  expect(markup).not.toMatch(/disabled=""|Word|PDF/);
  expect(markup).toMatch(/class="[^"]*print:hidden/);
});

test.each([null, "javascript:alert(1)", "https://example.com/admin/programas/10038/vista-previa"])(
  "disables copy and share without a public address (%s)", (url) => {
    const markup = renderToStaticMarkup(<ProgramActionBar title={title} shareUrl={url} />);
    expect(markup.match(/disabled=""/g)).toHaveLength(2);
    expect(markup).toContain("Este programa aún no tiene un enlace público para compartir");
  },
);

test("renders valid downloads and, on request, disabled pending ones", () => {
  const downloads = { wordUrl: "https://cdn.example.com/itinerario.docx", pdfUrl: "data:application/pdf,abc" };
  const markup = renderToStaticMarkup(<ProgramActionBar title={title} shareUrl={shareUrl} downloads={downloads} />);
  expect(markup).toContain('data-download="word"');
  expect(markup).toMatch(/href="https:\/\/cdn\.example\.com\/itinerario\.docx"[^>]*download=""[^>]*>.*Descargar Word/);
  expect(markup).not.toMatch(/PDF|Contenido para redes/);
  const pending = renderToStaticMarkup(<ProgramActionBar title={title} shareUrl={shareUrl} downloads={downloads} showPendingActions />);
  expect(pending.match(/disabled=""/g)).toHaveLength(2);
  expect(pending).toContain("Disponible próximamente");
  expect(pending).not.toContain(downloads.pdfUrl);
});

test("keeps the configured PDF and social link before the existing actions", () => {
  const downloads = { pdfUrl: "https://example.org/archivo", socialContentUrl: "https://example.org/redes" };
  const html = renderToStaticMarkup(<ProgramActionBar title={title} shareUrl={shareUrl} downloads={downloads} />);
  expect(html).toContain('data-download="pdf"');
  expect(html).toContain('data-download="social"');
  expect(html).toMatch(/href="https:\/\/example.org\/archivo".*Descargar PDF.*href="https:\/\/example.org\/redes".*Contenido para redes.*Copiar enlace.*Compartir/);
});

test("opens generated and configured resources in new tabs with one accessible notice each", () => {
  const downloads = { wordUrl: "/programas/10038/descargables/word", pdfUrl: "/programas/10038/descargables/pdf", socialContentUrl: "https://example.org/redes" };
  const html = renderToStaticMarkup(<ProgramActionBar code={10038} title={title} downloads={downloads} />);
  for (const url of Object.values(downloads)) {
    const anchor = html.split('href="' + url + '"')[1].split("</a>")[0];
    expect(anchor).toContain('target="_blank" rel="noopener noreferrer"');
    expect(anchor.match(/pestaña nueva/g)).toHaveLength(1);
    expect(anchor).not.toContain(" download=");
  }
});

test("rejects arbitrary relative paths, protocol-relative URLs and internal social links", () => {
  const downloads = { wordUrl: "/admin", pdfUrl: "//example.org/file", socialContentUrl: "/programas/10038/descargables/pdf" };
  const html = renderToStaticMarkup(<ProgramActionBar title={title} shareUrl={shareUrl} downloads={downloads} />);
  expect(html).not.toContain("href=");
});

test("leaves printing to the browser", () => {
  const harness = mountHooks(ProgramActionBar, { title, shareUrl });
  expect(queryByName(harness.tree, "Imprimir", "button")).toBeFalsy();
});

test("copies the public link and shows a toast for 3.2 s", async () => {
  const { press, status, writeText, harness } = setup();
  await press("Copiar enlace");
  expect(trackPublicEvent).toHaveBeenCalledExactlyOnceWith({ name: "share_click", method: "copy" });
  expect(writeText).toHaveBeenCalledWith(shareUrl);
  expect(status()).toBe("Enlace copiado");
  harness.act(() => vi.advanceTimersByTime(3200));
  expect(status()).toBe("");
});

test("shows the link in a dialog when the clipboard fails", async () => {
  const { press, dialog, harness } = setup({ writeText: vi.fn(async () => { throw new Error("denied"); }) });
  await press("Copiar enlace");
  expect(dialog().props).toMatchObject({ title: "Compartir programa", subtitle: title, size: "compact" });
  const [field] = findAll(dialog().props.children, (element) => element.type === "input");
  expect(field.props).toMatchObject({ readOnly: true, value: shareUrl, "data-initial-focus": true });
  harness.act(() => (dialog().props.onClose as () => void)());
  expect(dialog()).toBeUndefined();
});

test("uses the native share sheet when available", async () => {
  const share = vi.fn(async () => {});
  const { press, writeText, status } = setup({ share });
  await press("Compartir");
  expect(share).toHaveBeenCalledWith({ title, url: shareUrl });
  expect(writeText).not.toHaveBeenCalled();
  expect(status()).toBe("");
});

test("does nothing when the share sheet is dismissed and copies when sharing fails", async () => {
  const abort = Object.assign(new Error("cancel"), { name: "AbortError" });
  const dismissed = setup({ share: vi.fn(async () => { throw abort; }) });
  await dismissed.press("Compartir");
  expect(dismissed.writeText).not.toHaveBeenCalled();

  const failing = setup({ share: vi.fn(async () => { throw new Error("NotAllowed"); }) });
  await failing.press("Compartir");
  expect(vi.mocked(trackPublicEvent).mock.calls).toEqual([
    [{ name: "share_click", method: "native" }], [{ name: "share_click", method: "native" }],
  ]);
  expect(failing.writeText).toHaveBeenCalledWith(shareUrl);
  expect(failing.status()).toBe("Enlace copiado");
});

test("copies the link when the browser cannot share", async () => {
  const { press, writeText, status } = setup();
  await press("Compartir");
  expect(writeText).toHaveBeenCalledWith(shareUrl);
  expect(status()).toBe("Enlace copiado");
});
