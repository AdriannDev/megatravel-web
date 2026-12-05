import { Children, isValidElement, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { ProgramActionBar } from "./action-bar";

vi.mock("react", { spy: true });

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

const title = "Turquía & Grecia (MTPE-10038)";
const shareUrl = "https://example.com/programas/10038?canal=web&zona=europa";

test("opens a panel with the four share options and encodes their destinations", () => {
  vi.mocked(useState).mockReturnValueOnce([true, vi.fn()]);
  const html = renderToStaticMarkup(<ProgramActionBar title={title} shareUrl={shareUrl} />);
  const encoded = encodeURIComponent(shareUrl);
  expect(html).toContain('aria-expanded="true"');
  expect(html.match(/>Copiar enlace<\/button>/g)).toHaveLength(2);
  expect(html).toContain(`href="https://wa.me/?text=${encoded}"`);
  expect(html).toContain(`href="mailto:?subject=${encodeURIComponent(title)}&amp;body=${encoded}"`);
  expect(html).toContain(`href="https://www.facebook.com/sharer/sharer.php?u=${encoded}"`);
  expect(html).toContain('rel="noopener noreferrer"');
});

test.each([null, "javascript:alert(1)", "https://example.com/admin/programas/10038/vista-previa"])(
  "disables share and copy when the public address is unavailable (%s)", (url) => {
    const html = renderToStaticMarkup(<ProgramActionBar title={title} shareUrl={url} />);
    expect(html.match(/disabled=""/g)).toHaveLength(2);
    expect(html).toContain("Este programa aún no tiene un enlace público para compartir");
    expect(html).not.toContain("wa.me");
  },
);

test("renders valid downloads and optionally shows disabled pending downloads", () => {
  const downloads = { wordUrl: "https://cdn.example.com/itinerario.docx", pdfUrl: "data:application/pdf,abc" };
  const html = renderToStaticMarkup(<ProgramActionBar title={title} shareUrl={shareUrl} downloads={downloads} />);
  expect(html).toContain(`href="${downloads.wordUrl}" download="">Word`);
  expect(html).not.toContain(">PDF<");
  expect(html).not.toContain("Contenido para redes");
  const pending = renderToStaticMarkup(
    <ProgramActionBar title={title} shareUrl={shareUrl} downloads={downloads} showPendingActions />,
  );
  expect(pending.match(/disabled=""/g)).toHaveLength(2);
  expect(pending.match(/Disponible próximamente/g)).toHaveLength(1);
  const pendingId = pending.match(/<p id="([^"]+)"[^>]*>Disponible próximamente<\/p>/)?.[1];
  expect(pendingId).toBeDefined();
  expect(pending).toContain(`aria-describedby="${pendingId}">PDF</button>`);
  expect(pending).toContain(`aria-describedby="${pendingId}">Contenido para redes</button>`);
  expect(pending).not.toContain(downloads.pdfUrl);
});

type Control = { children?: ReactNode; onClick?: () => void | Promise<void> };

function button(node: ReactNode, label: string): Control | undefined {
  for (const child of Children.toArray(node)) {
    if (!isValidElement<Control>(child)) continue;
    if (child.type === "button" && child.props.children === label) return child.props;
    const found = button(child.props.children, label);
    if (found) return found;
  }
}

test("closes the share panel with Escape and returns focus to Compartir", () => {
  const setExpanded = vi.fn();
  const focusShare = vi.fn();
  const focusFirstOption = vi.fn();
  const stopPropagation = vi.fn();
  vi.mocked(useId).mockReturnValue("actions");
  vi.mocked(useState).mockReturnValueOnce([true, setExpanded]).mockReturnValueOnce([null, vi.fn()]);
  vi.mocked(useRef)
    .mockReturnValueOnce({ current: { focus: focusShare } })
    .mockReturnValueOnce({ current: { focus: focusFirstOption } })
    .mockReturnValueOnce({ current: null });
  vi.mocked(useEffect).mockImplementation((effect) => { effect(); });

  const panel = ProgramActionBar({ title, shareUrl });
  expect(focusFirstOption).toHaveBeenCalledOnce();
  panel.props.onKeyDown({ key: "Escape", stopPropagation });

  expect(stopPropagation).toHaveBeenCalledOnce();
  expect(setExpanded).toHaveBeenCalledExactlyOnceWith(false);
  expect(focusShare).toHaveBeenCalledOnce();
});

test.each([true, false])("prints and reports the clipboard result (%s)", async (copied) => {
  const print = vi.fn();
  const writeText = copied ? vi.fn().mockResolvedValue(undefined) : vi.fn().mockRejectedValue(new Error());
  vi.stubGlobal("window", { print });
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  const setCopy = vi.fn();
  vi.mocked(useEffect).mockImplementation(() => {});
  vi.mocked(useId).mockReturnValue("actions");
  vi.mocked(useRef).mockImplementation((current) => ({ current }));
  vi.mocked(useState).mockReturnValueOnce([false, vi.fn()]).mockReturnValueOnce([null, setCopy]);

  const tree = ProgramActionBar({ title, shareUrl });
  button(tree, "Imprimir")?.onClick?.();
  await button(tree, "Copiar enlace")?.onClick?.();
  expect(print).toHaveBeenCalledOnce();
  expect(writeText).toHaveBeenCalledWith(shareUrl);
  expect(setCopy).toHaveBeenLastCalledWith({ url: shareUrl, copied });

  vi.mocked(useState).mockReturnValueOnce([false, vi.fn()]).mockReturnValueOnce([{ url: shareUrl, copied }, vi.fn()]);
  const html = renderToStaticMarkup(<ProgramActionBar title={title} shareUrl={shareUrl} />);
  expect(html).toContain('role="status"');
  expect(html).toContain(copied ? "Enlace copiado" : "No se pudo copiar. Selecciona y copia el enlace");
  if (!copied) expect(html).toContain('readOnly=""');
});
