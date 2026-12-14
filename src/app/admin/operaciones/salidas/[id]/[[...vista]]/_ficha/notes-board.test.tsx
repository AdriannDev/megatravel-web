import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { byName, findAll, mountHooks } from "../../../../../../../components/programs/detail/hook-harness";
import type { DepartureDetail } from "../../../../../../../lib/operations/detail";
import { useToast } from "../../../../../_ui/toast";
import { alertText, named, submitForm, typeInto } from "../../../../_editors/form-harness";
import { operationRow } from "../../../../consolidado/_consolidado/test-row";
import { addNoteAction } from "../actions";
import { NotesBoard } from "./notes-board";

vi.mock("../actions", () => ({ addNoteAction: vi.fn() }));
vi.mock("react", { spy: true });
vi.mock("../../../../../_ui/toast", () => ({ useToast: vi.fn() }));
const router = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
const { refresh } = router;

const toast = vi.fn();
const request = vi.fn<typeof fetch>();
const detail = { row: operationRow({ departureId: "dep-9", operationVersion: 7 }), notes: [], attachments: [], attachmentsUnavailable: false, movements: [], deadlines: [] } as unknown as DepartureDetail;
const image = (name: string, type: string, size = 1000) => Object.defineProperty(new File([new Uint8Array(1)], name, { type }), "size", { value: size });

beforeEach(() => {
  vi.mocked(useToast).mockReturnValue({ toast, dismiss: vi.fn() });
  vi.mocked(addNoteAction).mockResolvedValue({ ok: true, operationVersion: 8 });
  request.mockImplementation(async (_url, init) => {
    const form = init?.body as FormData;
    return Response.json({ ok: true, version: Number(form.get("version")) + 1 }, { status: 201 });
  });
  vi.stubGlobal("fetch", request);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

const mount = () => mountHooks(NotesBoard, { detail, canWrite: true }, undefined, ["Gallery"]);
type Harness = ReturnType<typeof mount>;
const settle = async (harness: Harness) => {
  for (let tick = 0; tick < 5; tick++) await new Promise((resolve) => setTimeout(resolve, 0));
  return harness.render();
};
const saveNote = (harness: Harness, text: string) => {
  typeInto(harness, "note", text);
  return submitForm(harness);
};
const choose = async (harness: Harness, files: File[]) => {
  const input = { files, value: "picked" };
  harness.act(() => (named(harness.tree, "images").props.onChange as (event: unknown) => unknown)({ currentTarget: input }));
  const tree = await settle(harness);
  return { tree, input };
};

test("a blank note is not sent", async () => {
  const tree = await saveNote(mount(), "   ");
  expect(alertText(tree)).toContain("Escribe una nota antes de guardarla.");
  expect(addNoteAction).not.toHaveBeenCalled();
});

test("«Guardar nota» sends the note with departure_operations.version, clears the field and refreshes", async () => {
  const harness = mount();
  const tree = await saveNote(harness, "  Confirmar triples  ");
  expect(addNoteAction).toHaveBeenCalledExactlyOnceWith({ departureId: "dep-9", version: 7, body: "Confirmar triples" });
  expect(named(tree, "note").props.value).toBe("");
  expect(toast).toHaveBeenCalledWith("Nota guardada.");
  expect(refresh).toHaveBeenCalledOnce();
});

test("R4 a stale note shows the conflict toast and refreshes, keeping the text", async () => {
  vi.mocked(addNoteAction).mockResolvedValue({ error: "conflict" });
  const tree = await saveNote(mount(), "Confirmar triples");
  expect(toast).toHaveBeenCalledWith("Otra persona cambió esta salida. Se cargaron los datos actuales.", "warning");
  expect(refresh).toHaveBeenCalledOnce();
  expect(named(tree, "note").props.value).toBe("Confirmar triples");
});

test.each([
  ["a PDF", image("doc.pdf", "application/pdf")],
  ["a GIF", image("anim.gif", "image/gif")],
  ["a file over 5 MB", image("big.jpg", "image/jpeg", 5 * 1024 * 1024 + 1)],
])("R7 %s is rejected before uploading anything", async (_, file) => {
  const { tree, input } = await choose(mount(), [image("ok.png", "image/png"), file]);
  expect(alertText(tree)).toContain("Selecciona imágenes JPG, PNG o WebP de hasta 5 MB.");
  expect(request).not.toHaveBeenCalled();
  expect(input.value).toBe("");
});

test("R7 images upload one by one, chaining departure_operations.version", async () => {
  const harness = mount();
  const { input } = await choose(harness, [image("a.jpg", "image/jpeg"), image("b.webp", "image/webp", 5 * 1024 * 1024)]);
  const sent = request.mock.calls.map(([, init]) => {
    const form = init?.body as FormData;
    return [form.get("departureId"), form.get("version"), (form.get("file") as File).name];
  });
  expect(sent).toEqual([["dep-9", "7", "a.jpg"], ["dep-9", "8", "b.webp"]]);
  expect(toast).toHaveBeenCalledWith("Imágenes adjuntadas.");
  expect(refresh).toHaveBeenCalledOnce();
  expect(input.value).toBe("");
  await saveNote(harness, "Después de subir");
  expect(addNoteAction).toHaveBeenCalledWith({ departureId: "dep-9", version: 9, body: "Después de subir" });
});

test("R7 posts the file as multipart to the Operations attachment route", async () => {
  const response = Promise.withResolvers<Response>();
  request.mockReturnValueOnce(response.promise);
  const harness = mount();
  const file = image("a.png", "image/png");
  const { tree } = await choose(harness, [file]);
  expect(named(tree, "images").props.disabled).toBe(true);
  expect(request).toHaveBeenCalledExactlyOnceWith("/api/admin/operaciones/adjuntos", { method: "POST", body: expect.any(FormData) });
  const form = request.mock.calls[0][1]?.body as FormData;
  expect([form.get("departureId"), form.get("version"), form.get("file")]).toEqual(["dep-9", "7", file]);
  response.resolve(Response.json({ ok: true, version: 8 }, { status: 201 }));
  expect(named(await settle(harness), "images").props.disabled).toBe(false);
  expect(toast).toHaveBeenCalledWith("Imagen adjuntada.");
});

test("R4 an upload conflict stops, shows the toast and refreshes", async () => {
  request.mockResolvedValue(Response.json({ error: "conflict" }, { status: 409 }));
  await choose(mount(), [image("a.jpg", "image/jpeg"), image("b.jpg", "image/jpeg")]);
  expect(request).toHaveBeenCalledOnce();
  expect(toast).toHaveBeenCalledWith("Otra persona cambió esta salida. Se cargaron los datos actuales.", "warning");
  expect(refresh).toHaveBeenCalledOnce();
});

test("an image the server cannot process is reported in place", async () => {
  request.mockResolvedValue(Response.json({ error: "validation" }, { status: 400 }));
  const { tree } = await choose(mount(), [image("a.jpg", "image/jpeg")]);
  expect(alertText(tree)).toContain("No pudimos procesar a.jpg. Usa una imagen JPG, PNG o WebP de hasta 5 MB.");
});

test("a thumbnail opens the signed image in a dialog", () => {
  const withImage = { ...detail, attachments: [{ id: "img-1", name: "rooming.jpg", url: "https://signed.example/r.jpg" }] } as unknown as DepartureDetail;
  const harness = mountHooks(NotesBoard, { detail: withImage, canWrite: false }, undefined, ["Gallery"]);
  const tree = harness.act(() => (byName(harness.tree, /rooming\.jpg/, "button").props.onClick as () => void)());
  const [dialog] = findAll(tree, (element) => element.props.title === "rooming.jpg" && "onClose" in element.props);
  expect(dialog).toBeDefined();
  expect(findAll(dialog, (element) => element.props.src === "https://signed.example/r.jpg")).toHaveLength(1);
});
