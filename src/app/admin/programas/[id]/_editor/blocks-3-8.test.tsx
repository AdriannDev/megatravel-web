import { Children, isValidElement, useContext, useId, useRef, useState, useTransition, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { MediaPicker } from "../../../_picker/media-picker";
import { clearDownloadAction, saveProgramMediaSlotAction, setDownloadLinkAction, setProgramDownloadAutoAction } from "../../../medios/actions";
import Block8 from "./block-8";
import Downloads, { formatBytes } from "./downloads";
import Editor, { saveEditor, type BlockEditing } from "./editor";
import { general, emptyProgress } from "./editor-fixtures";
import General from "./general";
import Media from "./media";
import { GallerySlot, SingleSlot, type SlotItem } from "./media-slots";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("react", { spy: true });
vi.mock("../../../_picker/media-picker", () => ({ MediaPicker: vi.fn(() => null) }));
vi.mock("../../../medios/actions", () => ({ saveProgramMediaSlotAction: vi.fn(), setDownloadLinkAction: vi.fn(), clearDownloadAction: vi.fn(), setProgramDownloadAutoAction: vi.fn() }));
vi.mock("../../../_ui/dialog", () => ({ AdminDialog: ({ footer }: { footer: ReactNode }) => footer }));
vi.mock("../../../catalogos/actions", () => ({ upsertCatalogItemAction: vi.fn() }));
vi.mock("../../actions", () => ({ setProgramState: vi.fn(), updateProgram: vi.fn(), saveBlockAction: vi.fn() }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

const photo = (id: string, caption = `Foto ${id}`): SlotItem =>
  ({ mediaAssetId: id, url: `https://media.example.test/${id}.webp`, alt: `Alt ${id}`, title: `Título ${id}`, caption });
const picked = (id: string) => ({ id, title: `Título ${id}`, url: `https://media.example.test/${id}.webp`, kind: "image" as const });

type Props = Record<string, unknown> & { children?: ReactNode; onClick?: () => void };

/** Walks the element tree of a block rendered as a plain function, with React state kept between renders. */
function harness(render: (editing: BlockEditing) => ReactNode) {
  const store: unknown[] = [];
  const refs: { current: unknown }[] = [];
  let cursor = 0;
  let refCursor = 0;
  vi.mocked<(value: unknown) => [unknown, (next: unknown) => void]>(useState).mockImplementation((value) => {
    const slot = cursor++;
    if (!(slot in store)) store[slot] = typeof value === "function" ? value() : value;
    return [store[slot], (next) => { store[slot] = typeof next === "function" ? next(store[slot]) : next; }];
  });
  vi.mocked(useRef).mockImplementation((current) => refs[refCursor++] ??= { current });
  vi.mocked(useId).mockReturnValue("t");
  vi.mocked(useContext).mockReturnValue(null);
  vi.mocked(useTransition).mockReturnValue([false, (run: () => unknown) => { void run(); }]);
  const drafts: NonNullable<Parameters<typeof saveEditor>[5]> = {};
  const commit = vi.fn(async (run: (version: number) => Promise<{ version: number } | { error: string }>) => run(general.version));
  const editing: BlockEditing = {
    blocked: false, failed: undefined,
    stage: (group, write) => { if (write === undefined) delete drafts[group]; else drafts[group] = write; },
    save: (group) => void saveEditor(general.id, general.version, new FormData(), [group], false, drafts),
    isDirty: (group) => Object.hasOwn(drafts, group),
    draft: (group) => drafts[group],
    commit: commit as BlockEditing["commit"],
  };
  const tree = () => {
    cursor = 0;
    refCursor = 0;
    const walk = (node: ReactNode): ReactElement<Props>[] => Children.toArray(node).flatMap((child) => {
      if (!isValidElement<Props>(child)) return [];
      const { type } = child;
      const own = typeof type === "function" && type !== MediaPicker && !String(type).includes("[native code]");
      const inner = own ? (type as (props: Props) => ReactNode)(child.props) : child.props.children;
      return [child, ...walk(inner)];
    });
    return walk(render(editing));
  };
  const named = (name: string) => {
    const found = tree().find(({ props }) => props["aria-label"] === name ||
      Children.toArray(props.children).filter((part) => typeof part === "string").join("") === name);
    if (!found) throw new Error(`Missing: ${name}`);
    return found.props;
  };
  const picker = () => tree().find(({ type }) => type === MediaPicker)?.props as
    { context: string; multi?: boolean; excludeIds?: string[]; onSelect: (items: ReturnType<typeof picked>[]) => void } | undefined;
  return { tree, named, picker, drafts, commit, editing };
}

test("picks one hero image from the programas folder and saves only the hero slot with the version", async () => {
  vi.mocked(saveProgramMediaSlotAction).mockResolvedValue({ version: 8 });
  const { named, picker, drafts, editing } = harness((editing) =>
    <SingleSlot slot="hero" items={[]} editing={editing} label="Imagen principal del detalle" />);

  named("Seleccionar de Biblioteca Visual").onClick?.();
  expect(picker()).toMatchObject({ context: "programas", title: "Elegir imagen principal del programa" });
  expect(picker()?.multi).toBeFalsy();
  picker()?.onSelect([picked("a1")]);

  expect(picker()).toBeUndefined();
  expect(drafts.hero).toEqual({ rows: [{ mediaAssetId: "a1", caption: "Título a1" }] });
  editing.save("hero");
  await vi.waitFor(() => expect(saveProgramMediaSlotAction).toHaveBeenCalledExactlyOnceWith({
    programId: general.id, version: 7, slot: "hero", items: [{ mediaAssetId: "a1", caption: "Título a1" }] }));
});

test("adds gallery photos in multi mode, removes and reorders them with named arrows", () => {
  const { named, picker, drafts, tree } = harness((editing) => <GallerySlot items={[photo("g1"), photo("g2")]} editing={editing} />);

  named("Añadir fotos").onClick?.();
  expect(picker()).toMatchObject({ context: "programas", multi: true, excludeIds: ["g1", "g2"] });
  picker()?.onSelect([picked("g3"), picked("g4")]);
  named("Subir foto 3").onClick?.();
  named("Quitar foto 1").onClick?.();

  expect(drafts.gallery).toEqual({ rows: [{ mediaAssetId: "g3", caption: "Título g3" }, { mediaAssetId: "g2", caption: "Foto g2" },
    { mediaAssetId: "g4", caption: "Título g4" }] });
  const labels = tree().map(({ props }) => props["aria-label"]);
  expect(labels).not.toContain("Subir foto 1");
  expect(labels).not.toContain("Bajar foto 3");
  expect(labels).toContain("Bajar foto 1");
  expect(() => named("Elegir")).not.toThrow();
});

test("R9 the three controls on the middle gallery photo cannot shrink below 44 px", () => {
  const { named } = harness((editing) => <GallerySlot items={[photo("g1"), photo("g2"), photo("g3")]} editing={editing} />);
  for (const action of ["Subir", "Bajar", "Quitar"]) {
    const control = named(`${action} foto 2`);
    expect(control.className).toContain("size-11");
    expect(control.className).toContain("shrink-0");
  }
});

test("a stale version saving the gallery comes back as a conflict on that group", async () => {
  vi.mocked(saveProgramMediaSlotAction).mockResolvedValue({ error: "conflict" });
  const result = await saveEditor(general.id, 7, new FormData(), ["gallery"], false, { gallery: { rows: [{ mediaAssetId: "g1" }] } });

  expect(result).toMatchObject({ version: 7, saved: [], error: "conflict", failed: "gallery" });
});

test("section 1 picks the card image and replaces the 018 placeholder", () => {
  const { named, picker, drafts } = harness((editing) =>
    <SingleSlot slot="card" items={[]} fallback={photo("h1")} editing={editing} label="Imagen de la tarjeta" />);
  named("Seleccionar imagen de la tarjeta").onClick?.();
  expect(picker()).toMatchObject({ context: "programas", title: "Elegir imagen de la tarjeta" });
  picker()?.onSelect([picked("c1")]);
  expect(drafts.card).toEqual({ rows: [{ mediaAssetId: "c1", caption: "Título c1" }] });

  const markup = renderToStaticMarkup(<General data={general} changed={vi.fn()} card={<p>tarjeta</p>} />);
  expect(markup).toContain("<p>tarjeta</p>");
  expect(markup).not.toContain("spec 010");
});

test("uploads a Word file to the downloads route and shows its name, size, Reemplazar and Quitar", async () => {
  const fetch = vi.fn(async () => Response.json({ data: { kind: "word", mode: "upload", url: "https://media.example.test/d.docx",
    fileName: "Peru.docx", bytes: 1_572_864, version: 8 } }, { status: 201 }));
  vi.stubGlobal("fetch", fetch);
  const { tree, named, commit } = harness((editing) => <Downloads programId={general.id} items={{}} editing={editing} />);
  const file = new File(["PK"], "Perú.docx");
  const input = tree().find(({ props }) => props.type === "file" && props["aria-label"] === "Subir Descriptivo Word (.docx)")?.props as
    { onChange: (event: { currentTarget: { files: File[]; value: string } }) => void };

  input.onChange({ currentTarget: { files: [file], value: "C:\\fakepath\\Perú.docx" } });
  await vi.waitFor(() => expect(commit).toHaveResolved());

  const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe(`/api/admin/programas/${general.id}/descargables`);
  const body = init.body as FormData;
  expect([body.get("kind"), body.get("version"), body.get("file")]).toEqual(["word", "7", file]);
  const markup = renderToStaticMarkup(<>{tree().find(({ props }) => props["data-download"] === "word")}</>);
  expect(markup).toContain("Peru.docx");
  expect(markup).toContain(formatBytes(1_572_864));
  expect(() => named("Reemplazar")).not.toThrow();
  expect(() => named("Quitar Descriptivo Word (.docx)")).not.toThrow();
});

test.each([[413, "El archivo supera el límite de 20 MB."], [400, "El archivo no es un PDF válido."],
  [502, "No pudimos guardar el archivo. Inténtalo de nuevo."]])("explains an upload rejected with %i", async (status, message) => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: { code: "X" } }, { status })));
  const { tree, commit } = harness((editing) => <Downloads programId={general.id} items={{}} editing={editing} />);
  const input = tree().find(({ props }) => props["aria-label"] === "Subir Descriptivo PDF")?.props as
    { onChange: (event: { currentTarget: { files: File[]; value: string } }) => void };
  input.onChange({ currentTarget: { files: [new File(["x"], "a.pdf")], value: "" } });
  await vi.waitFor(() => expect(commit).toHaveResolved());

  expect(renderToStaticMarkup(<>{tree()}</>)).toContain(message);
});

test("links accept only HTTPS, social content offers only Enlace and documents enable Auto CMS", async () => {
  vi.mocked(setDownloadLinkAction).mockResolvedValue({ version: 8, kind: "social", mode: "link", url: "https://drive.example.test/kit",
    fileName: null, bytes: null });
  const { tree, named } = harness((editing) => <Downloads programId={general.id} items={{}} editing={editing} />);
  const card = (kind: string) => renderToStaticMarkup(<>{tree().find(({ props }) => props["data-download"] === kind)}</>);
  const link = () => tree().find(({ props }) => props["aria-label"] === "Enlace de Contenido para redes")?.props as
    { onChange: (event: { currentTarget: { value: string } }) => void };

  for (const kind of ["word", "pdf"]) {
    expect(card(kind)).toMatch(/<button(?![^>]*disabled)[^>]*>Automático/);
    expect(card(kind)).toContain(">Subir archivo");
  }
  expect(card("social")).not.toContain("Automático");
  expect(card("social")).not.toContain(">Subir");
  expect(card("social")).toContain("También es el destino de «Descargar descriptivo» en la tarjeta del catálogo.");

  link().onChange({ currentTarget: { value: "http://drive.example.test/kit" } });
  named("Guardar enlace de Contenido para redes").onClick?.();
  expect(setDownloadLinkAction).not.toHaveBeenCalled();
  expect(card("social")).toContain("Introduce un enlace que empiece por https://");

  link().onChange({ currentTarget: { value: "https://drive.example.test/kit" } });
  named("Guardar enlace de Contenido para redes").onClick?.();
  await vi.waitFor(() => expect(setDownloadLinkAction).toHaveBeenCalledExactlyOnceWith({ programId: general.id, version: 7, kind: "social",
    url: "https://drive.example.test/kit" }));
});

test("removes a saved download with its version", async () => {
  vi.mocked(clearDownloadAction).mockResolvedValue({ version: 8 });
  const pdf = { kind: "pdf", mode: "link", url: "https://drive.example.test/p.pdf", fileName: null, bytes: null } as const;
  const { named, tree } = harness((editing) => <Downloads programId={general.id} editing={editing} items={{ pdf }} />);

  named("Quitar Descriptivo PDF").onClick?.();
  expect(clearDownloadAction).not.toHaveBeenCalled();
  expect(named("Cancelar")["data-initial-focus"]).toBe(true);
  named("Confirmar retirada").onClick?.();
  await vi.waitFor(() => expect(clearDownloadAction).toHaveBeenCalledExactlyOnceWith({ programId: general.id, version: 7, kind: "pdf" }));
  await vi.waitFor(() =>
    expect(renderToStaticMarkup(<>{tree().find(({ props }) => props["data-download"] === "pdf")}</>)).not.toContain("drive.example.test"));
});

test("passenger photos come from the Pasajeros folder with the title as default caption, editable and ordered", () => {
  const { named, picker, drafts, tree } = harness((editing) => <Block8 items={[photo("p1", "Machu Picchu")]} editing={editing} />);

  named("Añadir desde Biblioteca (Pasajeros)").onClick?.();
  expect(picker()).toMatchObject({ context: "pasajeros", multi: true, excludeIds: ["p1"], title: "Elegir fotos de Experiencias de Pasajeros" });
  picker()?.onSelect([picked("p2")]);
  const caption = tree().find(({ props }) => props["aria-label"] === "Pie de la foto 2")?.props as
    { maxLength: number; onChange: (event: { currentTarget: { value: string } }) => void };
  expect(caption.maxLength).toBe(160);
  caption.onChange({ currentTarget: { value: "Grupo en Cusco" } });
  named("Subir foto 2").onClick?.();

  expect(drafts.passenger).toEqual({ rows: [{ mediaAssetId: "p2", caption: "Grupo en Cusco" }, { mediaAssetId: "p1", caption: "Machu Picchu" }] });
});

test("passengers without photos show the prototype empty copy", () => {
  expect(renderToStaticMarkup(<Block8 items={[]} />)).toContain("Aún no hay fotos de pasajeros asignadas. Haz clic en «Añadir desde Biblioteca».");
});

test("read-only roles see the images, captions and downloads without controls", () => {
  const media = { hero: [photo("h1")], card: [], gallery: [photo("g1"), photo("g2")], passenger: [photo("p1", "Pie de pasajero")] };
  const downloads = { social: { kind: "social" as const, mode: "link" as const, url: "https://drive.example.test/kit", fileName: null, bytes: null } };
  const markup = renderToStaticMarkup(<>
    <Media media={media} downloads={downloads} programId={general.id} />
    <Block8 items={media.passenger} />
  </>);

  for (const value of ["h1.webp", "g2.webp", "Galería secundaria (2 fotos)", "Pie de pasajero", "https://drive.example.test/kit", "Recursos descargables"])
    expect(markup).toContain(value);
  expect(markup).not.toMatch(/<(input|select|textarea)\b/);
  expect(markup).not.toContain("<button");
});

test("Auto CMS keeps the saved link until confirmation and preserves the selection on conflict", async () => {
  vi.mocked(setProgramDownloadAutoAction).mockResolvedValue({ error: "conflict" });
  const { tree, named, commit } = harness((editing) => <Downloads programId={general.id} editing={editing}
    items={{ word: { kind: "word", mode: "link", url: "https://example.test/viaje", fileName: null, bytes: null } }} />);
  const card = () => renderToStaticMarkup(<>{tree().find(({ props }) => props["data-download"] === "word")}</>);
  named("Automático").onClick?.();
  expect(card()).toContain("Se genera al descargar con los datos publicados del programa");
  expect(card()).toContain("Guardado: Enlace");
  named("Volver a automático").onClick?.();
  expect(commit).not.toHaveBeenCalled();
  named("Cancelar").onClick?.();
  named("Volver a automático").onClick?.();
  named("Confirmar sustitución").onClick?.();
  expect(card()).toContain("Guardando…");
  await vi.waitFor(() => expect(commit).toHaveResolved());
  expect(setProgramDownloadAutoAction).toHaveBeenCalledExactlyOnceWith(general.id, 7, "word");
  expect(card()).toContain("Los datos cambiaron");
  expect(card()).toContain("Guardado: Enlace");
  expect(card()).toContain("Volver a automático");
});

test("Marketing edits sections 1, 3 and 8 media while the rest of the editor stays read-only", () => {
  const markup = renderToStaticMarkup(<Editor general={general} canEdit={false} canEditMedia canDelete={false} catalogs={{}}
    progress={emptyProgress} section="media-resources" content={{ tours: { saved: [], catalog: [], shared: [] }, related: { programs: [] },
      includes: { items: [], embedUrl: null, defaultConditions: [], useGlobalConditions: false }, itinerary: [],
      prices: { hotels: [], rates: [], supplements: [], hotelNotes: [], rateNotes: [], supplementNotes: [], categories: [] },
      media: { hero: [], card: [], gallery: [], passenger: [] }, downloads: {} }}>{null}</Editor>);

  for (const text of ["Seleccionar de Biblioteca Visual", "Añadir fotos", "Seleccionar imagen de la tarjeta", "Añadir desde Biblioteca (Pasajeros)"])
    expect(markup).toContain(text);
  expect(markup).not.toContain("Publicar programa");
  expect(markup).not.toContain('id="editor-general"');
});
