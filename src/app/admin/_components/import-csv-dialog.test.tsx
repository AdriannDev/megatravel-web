import { afterEach, expect, test, vi } from "vitest";
import { byName, findAll, mountHooks, queryByName, textOf, type Element } from "../../../components/programs/detail/hook-harness";
import { ImportCsvDialog } from "./import-csv-dialog";

vi.mock("react", { spy: true });
const { refresh } = vi.hoisted(() => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

const upload = vi.fn<typeof fetch>();
const file = new File(["mtpe;titulo"], "viajes.csv");
const counts = { create: 0, update: 1, error: 0, unchanged: 0, publishedUpdates: 1 };
const row = { line: 3, key: "abc", action: "update", published: true, errors: [],
  fields: { mtpe: 20501, fecha_salida: "2028-10-01", precio_doble: 285 }, previous: { precio_doble: 315 } };
const preview = { data: { dataset: "departures", counts, rows: [row], proof: "signed" } };
const click = (button: Element) => (button.props.onClick as () => Promise<void>)();

function openImport(dataset: "programs" | "departures" = "departures") {
  vi.stubGlobal("fetch", upload);
  const onClose = vi.fn();
  const ui = mountHooks(ImportCsvDialog, { dataset, onClose }, undefined, ["CsvReview", "CsvTable"]);
  const button = (name: string) => byName(ui.tree, name, "button");
  const select = (picked: File) => ui.act(() => {
    const input = findAll(ui.tree, (el) => el.type === "input")[0];
    (input.props.onChange as (e: unknown) => void)({ currentTarget: { files: [picked] } });
  });
  async function request(label: string, body: object, status = 200) {
    upload.mockResolvedValueOnce(Response.json(body, { status }));
    await click(button(label));
    ui.render();
  }
  return { ui, button, select, request, onClose };
}

afterEach(() => { vi.resetAllMocks(); vi.unstubAllGlobals(); });

test("UX3: reject invalid files before uploading", () => {
  const { ui, button, select } = openImport();
  select(new File(["otro"], "lista.xlsx"));
  expect(textOf(ui.tree)).toContain("Elige un solo archivo CSV");
  select(new File([new Uint8Array(1048577)], "grande.csv"));
  expect(textOf(ui.tree)).toContain("Elige un CSV de hasta 1 MiB");
  expect(button("Previsualizar").props.disabled).toBeTruthy();
  expect(upload).not.toHaveBeenCalled();
});

test("UX3–4: an error blocks the whole batch and identifies the row, field and correction", async () => {
  const { ui, button, select, request } = openImport();
  expect(button("Previsualizar").props.disabled).toBeTruthy();
  select(file);
  const bad = { ...row, line: 4, action: "error", errors: [{ column: "cupo_inicial", message: "Edita el cupo en Operaciones" }] };
  await request("Previsualizar", { data: { counts: { ...counts, error: 1 }, rows: [row, bad], proof: null } });
  expect(textOf(ui.tree)).toContain("Corrige el CSV y vuelve a previsualizar");
  expect(textOf(ui.tree)).toMatch(/4.*cupo_inicial.*Edita el cupo en Operaciones/);
  expect(button("Aplicar importación").props.disabled).toBeTruthy();
  expect(upload).toHaveBeenCalledTimes(1);
});

test("UX4: review previous and proposed values, submit once and recover from an expired proof", async () => {
  const { ui, button, select, request } = openImport();
  select(file);
  await request("Previsualizar", { data: { ...preview.data, rows: [{ ...row, id: "salida-1", version: 3 }] } });
  expect(textOf(ui.tree)).toMatch(/ID salida-1 · Versión 3/);
  expect(findAll(ui.tree, (el) => el.type === "summary")).toHaveLength(0);
  expect(textOf(ui.tree)).toMatch(/315.*285/);
  expect(textOf(ui.tree)).toMatch(/1 salida publicada/);
  const apply = button("Aplicar importación");
  expect(apply.props.disabled).toBeFalsy();
  upload.mockResolvedValueOnce(Response.json({ error: { code: "INVALID_PREVIEW", message: "Vuelve a previsualizar." } }, { status: 409 }));
  await Promise.all([click(apply), click(apply)]);
  ui.render();
  expect(upload).toHaveBeenCalledTimes(2);
  expect(upload.mock.calls[1][0]).toBe("/api/admin/importaciones/csv");
  expect(Object.fromEntries(upload.mock.calls[1][1]?.body as FormData)).toEqual({
    file, dataset: "departures", phase: "confirm", proof: "signed",
  });
  expect(textOf(ui.tree)).toContain(file.name);
  expect(queryByName(ui.tree, "Aplicar importación", "button")).toBeUndefined();
  await request("Volver a previsualizar", preview);
  select(new File(["otro"], "nuevo.csv"));
  expect(queryByName(ui.tree, "Aplicar importación", "button")).toBeUndefined();
  expect(refresh).not.toHaveBeenCalled();
});

test("UX4: dropped files, file diagnostics and a preview without changes", async () => {
  const { ui, button, request } = openImport();
  const drop = findAll(ui.tree, (el) => !!el.props.onDrop)[0];
  ui.act(() => (drop.props.onDrop as (e: unknown) => void)({ preventDefault: vi.fn(), dataTransfer: { files: [file] } }));
  await request("Previsualizar", { error: { line: 2, message: "Revisa las comillas." } }, 400);
  expect(textOf(ui.tree)).toMatch(/2.*Revisa las comillas/);
  await request("Volver a previsualizar", { data: { counts: { ...counts, update: 0, unchanged: 1, publishedUpdates: 0 },
    rows: [{ ...row, action: "unchanged" }], proof: null } });
  expect(button("Aplicar importación").props.disabled).toBeTruthy();
});

test("UX5: programs show a link to each created draft and refresh the filtered list", async () => {
  const { ui, button, select, request, onClose } = openImport("programs");
  expect(button("Descargar plantilla vacía")).toBeDefined();
  select(file);
  await request("Previsualizar", { error: { line: 1, message: "La columna categoria fue retirada." } }, 400);
  expect(textOf(ui.tree)).toContain("La columna categoria fue retirada");
  expect(button("Descargar plantilla actual")).toBeDefined();
  const draft = { line: 2, key: "MTPE-20501", action: "create", errors: [], fields: { mtpe: 20501, titulo: "Ruta Sur", destino: "LA PAZ" } };
  const data = { dataset: "programs", counts: { ...counts, create: 1, update: 0, publishedUpdates: 0 }, rows: [draft] };
  await request("Volver a previsualizar", { data: { ...data, proof: "ok" } });
  expect(textOf(ui.tree)).toMatch(/Ruta Sur.*Destino.*LA PAZ/);
  await request("Aplicar importación", { data: { ...data, rows: [{ ...draft, state: "borrador", href: "/admin/programas/1" }] } });
  expect(byName(ui.tree, /Abrir borrador/, "a").props.href).toBe("/admin/programas/1");
  expect(textOf(ui.tree)).toMatch(/20501.*borrador/i);
  expect(refresh).toHaveBeenCalledOnce();
  await click(button("Volver al listado"));
  expect(onClose).toHaveBeenCalledOnce();
});
