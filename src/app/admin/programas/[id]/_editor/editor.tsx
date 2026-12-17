"use client";

import { ArrowLeft, CheckCircle2, ExternalLink, FileText, Save, Undo2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import type { Block } from "../../../../../lib/content/blocks";
import type { Completeness } from "../../../../../lib/content/completeness";
import { formatMtpe } from "../../../../../lib/content/mtpe";
import DeleteProgram from "../../_programas/delete";
import NewProgram from "../../_programas/new";
import { RetireDialog, report } from "../../../_inicio/edicion";
import { AdminDialog } from "../../../_ui/dialog";
import { StatePill } from "../../../_ui/state-pill";
import { buttonPrimary, buttonSecondary } from "../../../_ui/styles";
import type { DownloadKind, getProgramDownloads } from "../../../../../lib/media/downloads";
import { DownloadContext } from "./downloads";
import { saveProgramMediaSlotAction } from "../../../medios/actions";
import { prepareWordBlocksAction, restoreProgramTemplateAction, saveBlockAction, saveVisualResourceAction, saveWordDeparturesAction, saveWordProgramGroupAction, setProgramState, updateProgram } from "../../actions";
import WordDialog, { type WordFile, type WordSelection } from "./word-dialog";
import { departureSummary } from "./word-preview";
import Block4, { type IncludesData, type VisualDraft, type VisualItem, linkErrors } from "./block-4";
import Block5 from "./block-5";
import Block6, { type PricesData } from "./block-6";
import Block7, { type ToursData } from "./block-7";
import Block8 from "./block-8";
import Block9, { type RelatedData } from "./block-9";
import General, { collections, orderedCollections, validateGeneral, validateGeneralField, type Catalogs, type GeneralData, type GeneralErrors } from "./general";
import Media, { NO_MEDIA } from "./media";
import { MEDIA_SLOTS, SingleSlot, type MediaSlot, type ProgramMediaSlots, type SlotItem } from "./media-slots";
import { SECTIONS, SectionCard, SectionNav, isSectionKey, sectionHref, type SectionKey } from "./sections";
import type { PastedDay } from "../../../../../lib/content/paste";
export const errors = { ...linkErrors, conflict: "Los datos cambiaron. Revisa la versión actual antes de guardar",
  confirmation_required: "Confirma los cambios que aparecerán en la ficha pública.",
  forbidden: "Tu rol no permite realizar esta acción", validation: "Revisa los campos indicados antes de guardar",
  connection: "No pudimos confirmar el guardado. Revisa los datos actuales antes de reintentar" };
type GeneralGroup = "general" | (typeof collections | typeof orderedCollections)[number][0];
const groups: GeneralGroup[] = ["general", ...[...orderedCollections, ...collections].map(([key]) => key)];
type ProgramField = "embedUrl" | "hotelNotes" | "rateNotes" | "supplementNotes";
type DraftGroup = Exclude<Block, GeneralGroup> | ProgramField | MediaSlot;
type Group = GeneralGroup | DraftGroup;
type GeneralTemplate = "conditions" | "legalNotice";
export type TemplateTarget = Exclude<ProgramField, "embedUrl"> | GeneralTemplate;
const saveGroup = (group: Group | GeneralTemplate) => group === "conditions" || group === "legalNotice" ? "general" : group;
type Write = VisualDraft | { rows: unknown[] } | { value: string | string[] | null };
type Drafts = Partial<Record<DraftGroup, Write | null>>;
export type BlockEditing = {
  blocked: boolean;
  failed: DraftGroup | undefined;
  stage: (group: DraftGroup, write: Write | null | undefined) => void;
  save: (group: Group) => void;
  isDirty: (group: Group | GeneralTemplate) => boolean;
  restore?: (target: TemplateTarget) => Promise<boolean>;
  /** The staged write of a group, so two sections sharing one group (lists: 4 and 9) build on each other's edits. */
  draft: (group: DraftGroup) => Write | null | undefined;
  /** A write saved at once (downloads, spec 010 D13): `run` gets the current version; success advances it and refreshes. */
  commit?: <T extends { version: number }>(run: (version: number) => Promise<T | { error: string }>) => Promise<T | { error: string }>;
};
type Content = { includes: IncludesData; itinerary: PastedDay[]; itineraryPhotos?: SlotItem[]; prices: PricesData; tours: ToursData; related: RelatedData;
  departures?: WordSelection["departures"];
  media?: ProgramMediaSlots & { visual?: VisualItem[] }; downloads?: Awaited<ReturnType<typeof getProgramDownloads>> };
const positions: Partial<Record<DraftGroup, number>> = {
  lists: 3, embedUrl: 3, itinerary: 4, itineraryPhotos: 4, hotels: 5, rates: 5, supplements: 5, hotelNotes: 5, rateNotes: 5, supplementNotes: 5,
  tours: 6, sharedTours: 6, related: 8, card: 0, hero: 2, gallery: 2, passenger: 7,
};
const isMediaSlot = (group: string): group is MediaSlot => MEDIA_SLOTS.some((slot) => slot === group);

/** Rebuild only the sections that have to be remounted, including their unrelated local edits. */
function wordSnapshot(general: GeneralData, content: Content, catalogs: Catalogs, form: HTMLFormElement, drafts: Drafts):
  { general: GeneralData; content: Content } {
  const data = new FormData(form);
  const selected = [...collections, ...orderedCollections].map(([key]) => [key, data.getAll(key).map((id) =>
    catalogs[key]?.find((item) => item.id === id) ?? general[key].find((item) => item.id === id)).filter(Boolean)]);
  const fields: GeneralData = { ...general, ...Object.fromEntries(data), ...Object.fromEntries(selected),
    cities: data.getAll("cities").map(String), newBadgeEnabled: data.getAll("newBadgeEnabled").includes("on"),
    useGlobalConditions: data.getAll("useGlobalConditions").includes("on") };
  const includes = { ...content.includes };
  if (drafts.lists && "rows" in drafts.lists) includes.items = drafts.lists.rows as IncludesData["items"];
  if (drafts.embedUrl && "visual" in drafts.embedUrl) {
    const { visual, asset } = drafts.embedUrl;
    includes.embedUrl = visual.mode === "link" ? visual.url : visual.mode === "video" ? asset?.url ?? null : null;
  }
  const prices = { ...content.prices };
  for (const key of ["hotelNotes", "rateNotes", "supplementNotes"] as const) {
    const draft = drafts[key];
    if (draft && "value" in draft) prices[key] = draft.value as string[];
  }
  // Incomplete table rows are staged as null. Keep the actual cell text, including in-progress amounts.
  for (const key of ["hotels", "rates", "supplements"] as const) {
    if (drafts[key] === undefined) continue;
    const rows = Array.from(document.querySelectorAll(`[data-editor-group="${key}"] tbody tr`), (row) =>
      Array.from(row.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input,select"), (cell) => cell.value));
    if (key === "hotels") prices.hotels = rows.map(([country, city, hotel, hotelCategory]) => ({ country, city, hotel, hotelCategory }));
    else prices[key] = rows.map(([label, amount]) => ({ label, amount }));
  }
  const tours = { ...content.tours };
  if (drafts.tours && "rows" in drafts.tours) {
    const rows = drafts.tours.rows as NonNullable<WordSelection["tours"]>;
    tours.saved = rows.map(({ name, body, amount }) => ({ name, body, amount: amount == null ? null : String(amount) }));
  } else if (drafts.tours === null) {
    tours.saved = Array.from(document.querySelectorAll('[data-editor-group="tours"] li'), (row) => {
      const [name, amount] = row.querySelectorAll("input");
      return { name: name.value, amount: amount.value || null, body: row.querySelector("textarea")!.value };
    });
  }
  if (drafts.sharedTours && "rows" in drafts.sharedTours) {
    const catalog = new Map([...tours.catalog, ...tours.shared].map((tour) => [tour.id, tour]));
    tours.shared = (drafts.sharedTours.rows as string[]).flatMap((id) => catalog.get(id) ?? []);
  }
  let itinerary = content.itinerary;
  if (drafts.itinerary && "rows" in drafts.itinerary) itinerary = drafts.itinerary.rows as PastedDay[];
  if (drafts.itinerary === null) itinerary = Array.from(document.querySelectorAll('[data-editor-group="itinerary"] > fieldset'), (row) => ({
    day: Number(row.querySelector("legend")?.textContent.split(" ").at(-1)), title: row.querySelector("input")!.value, body: row.querySelector("textarea")!.value,
  }));
  let media = content.media;
  if (drafts.card && "rows" in drafts.card) {
    const image = document.querySelector<HTMLImageElement>('[data-editor-group="card"] img');
    const rows = drafts.card.rows as Pick<ProgramMediaSlots["card"][number], "mediaAssetId" | "caption">[];
    media = { ...(media ?? NO_MEDIA), card: rows.map((item) => ({ ...item, url: image?.src ?? null, title: item.caption, alt: image?.alt ?? item.caption })) };
  }
  return { general: fields, content: { ...content, includes, itinerary, prices, tours, media } };
}

function wordComparison({ general, content }: ReturnType<typeof wordSnapshot>) {
  const { mtpeCode, title, days, nights, destination, cities, countries, airlines, airRoute, flightLabel, origin, useGlobalConditions } = general;
  const { prices, tours, departures } = content;
  const list = <K extends "incluye" | "no_incluye" | "requisito" | "condicion">(kind: K) =>
    content.includes.items.filter((item) => item.kind === kind).map(({ body }) => ({ kind, body }));
  return {
    general: { mtpeCode, title, days, nights, cities, countries: countries.map(({ name }) => name), airlines: airlines.map(({ name }) => name),
      destination: destination ?? undefined, airRoute: airRoute ?? undefined, flightLabel: flightLabel ?? undefined, origin: origin ?? undefined },
    includes: list("incluye"), excludes: list("no_incluye"), itinerary: content.itinerary,
    hotels: prices.hotels, rates: prices.rates, supplements: prices.supplements, departures,
    tours: [...tours.saved, ...tours.shared], useGlobalConditions, conditions: [...list("requisito"), ...list("condicion")],
    notes: [...prices.rateNotes.map((body) => ({ kind: "tarifa" as const, body })),
      ...prices.supplementNotes.map((body) => ({ kind: "suplemento" as const, body }))],
  };
}

/** «Tarjeta de la portada» image (spec 010 D9), shown over the hero image while it has none. */
function CardSlot({ media = NO_MEDIA, editing }: { media?: ProgramMediaSlots; editing?: BlockEditing }) {
  return <SingleSlot slot="card" items={media.card} fallback={media.hero[0]} label="Imagen de la tarjeta" editing={editing} />;
}

function ContentBlock({ content, position, owner, editing, general, changed, canConfigure, canEditMedia, mediaEditing, daysKey, active, importedConditions }: {
  content: Content; position: number; owner: string; editing?: BlockEditing; general: GeneralData;
  changed?: (target?: GeneralTemplate) => void; canConfigure?: boolean; canEditMedia?: boolean; mediaEditing?: BlockEditing; daysKey?: number; active?: boolean; importedConditions?: string[];
}) {
  if (position === 3) return <Block4 title={general.title} active={active} data={content.includes} visual={content.media?.visual?.[0]} media={content.media} editing={editing} canEditMedia={canEditMedia} />;
  if (position === 4) return <Block5 itinerary={content.itinerary} photos={content.itineraryPhotos} editing={editing} mediaEditing={mediaEditing} daysKey={daysKey} />;
  if (position === 5) return <Block6 data={content.prices} editing={editing} />;
  if (position === 6) return <Block7 data={content.tours} editing={editing} />;
  if (position === 7) return <Block8 items={(content.media ?? NO_MEDIA).passenger} editing={editing} />;
  if (position === 2) return <Media media={content.media} programId={owner} />;
  if (position === 0) return <General data={general} card={<CardSlot media={content.media} />} />;
  return <Block9 importedConditions={importedConditions} data={content.related} includes={content.includes} general={general} owner={owner} editing={editing} changed={changed} canConfigure={canConfigure} />;
}

export function refreshCurrentData(open: boolean, refresh: () => void) {
  if (!open) refresh();
}

export async function saveEditor(id: string, version: number, data: FormData, dirty: Group[], publish: boolean, drafts: Drafts = {}, badInputs: string[] = [],
  wordGroups: Group[] = [], confirmed = false, pendingDepartures?: WordSelection["departures"]) {
  const saved: Group[] = [];
  if (dirty.includes("general")) {
    const fieldErrors = validateGeneral(data, badInputs);
    if (Object.keys(fieldErrors).length) return { version, saved, error: "validation" as const, fieldErrors };
  }
  const fields = Array.from(data).filter(([key]) => key !== "cities" && !groups.some((block) => block === key));
  const general = Object.fromEntries(fields.map(([key, value]) => {
    if (key === "newBadgeEnabled" || key === "useGlobalConditions") return [key, data.getAll(key).includes("on")];
    const text = String(value).trim();
    const numeric = key === "days" || key === "nights";
    return [key, numeric && text ? Number(text) : text || null];
  }));
  let departures: Extract<Awaited<ReturnType<typeof saveWordDeparturesAction>>, { created: number }> | undefined;
  let active: DraftGroup | undefined;
  try {
    for (const group of groups.filter((group) => dirty.includes(group))) {
      const values = { ...general, cities: data.getAll("cities").map((value) => String(value).trim()).filter(Boolean) };
      const result = await (wordGroups.includes(group) ?
        saveWordProgramGroupAction(id, version, group, group === "general" ? values : data.getAll(group), confirmed) :
        group === "general" ? updateProgram(id, version, values) : saveBlockAction(id, version, group, data.getAll(group)));
      if ("error" in result) {
        const invalidCruise = result.error === "validation" && group === "general" && general.cruiseLineId;
        return { version, saved, error: result.error, fieldErrors: invalidCruise ? { cruiseLineId: "Elige una naviera disponible" } : undefined };
      }
      version = result.version;
      saved.push(group);
    }
    for (const group of Object.keys(drafts) as DraftGroup[]) {
      if (!dirty.includes(group)) continue;
      active = group;
      const draft = drafts[group];
      if (!draft) return { version, saved, error: "validation" as const, failed: group };
      const result = await ("visual" in draft ? saveVisualResourceAction(id, version, draft.visual) :
        wordGroups.includes(group) ?
        saveWordProgramGroupAction(id, version, group, "rows" in draft ? draft.rows : draft.value, confirmed) :
        isMediaSlot(group) && "rows" in draft ?
        saveProgramMediaSlotAction({ programId: id, version, slot: group === "itineraryPhotos" ? "itinerary" : group, items: draft.rows }) :
        "rows" in draft ? saveBlockAction(id, version, group, draft.rows) :
        updateProgram(id, version, { [group]: draft.value }));
      if ("error" in result) return { version, saved, error: result.error, failed: group };
      version = result.version;
      saved.push(group);
    }
    active = undefined;
    if (pendingDepartures?.length) {
      const result = await saveWordDeparturesAction(id, version, pendingDepartures);
      if ("error" in result) return { version, saved, error: result.error };
      departures = result;
      version = result.version;
    }
    if (!publish) return { version, saved, departures };
    const result = await setProgramState(id, "publicado", "Publicación desde el CMS");
    return "error" in result ? { version, saved, error: result.error, departures } : { version: result.version, saved, departures };
  } catch {
    return { version, saved, error: "connection" as const, failed: active, departures };
  }
}

export type Progress = Pick<Completeness, "sections" | "percentage" | "ready">;
const outline = "rounded-xl border border-mt-border bg-white";

/**
 * Program editor frame (spec 018 §2, brechas §1.3): sticky header with state and completeness, grouped section menu and
 * one visible section at a time (`?seccion=<key>`, keys in `sections.tsx`). Hidden sections stay mounted so the general form
 * keeps unsaved fields while the user moves between sections; saving stays sequential with `version` (`saveEditor`).
 */
export default function Editor({ general, canEdit, canEditMedia = canEdit, canDelete, progress, catalogs, content, section, children }: {
  general: GeneralData; canEdit: boolean; canDelete: boolean; progress: Progress; catalogs: Catalogs; content?: Content;
  section?: string; children: ReactNode;
  /** Marketing edits media and documents independently of program text. */
  canEditMedia?: boolean;
}) {
  const canWrite = canEdit || canEditMedia;
  const { id, title, mtpeCode, state } = general;
  const router = useRouter();
  const version = useRef(general.version);
  const drafts = useRef<Drafts>({});
  const saving = useRef(false);
  const [dirty, setDirty] = useState<(Group | GeneralTemplate)[]>([]);
  const [unsavedDownloads, setUnsavedDownloads] = useState<DownloadKind[]>([]);
  const [pendingDepartures, setPendingDepartures] = useState<WordSelection["departures"]>();
  const departureCount = pendingDepartures?.length ?? 0;
  const unsaved = dirty.length > 0 || unsavedDownloads.length > 0 || departureCount > 0;
  const [downloadConflict, setDownloadConflict] = useState<DownloadKind>();
  const [error, setError] = useState<keyof typeof errors>();
  const [fieldErrors, setFieldErrors] = useState<GeneralErrors>({});
  const [failed, setFailed] = useState<DraftGroup>();
  const [status, setStatus] = useState("");
  const [reset, setReset] = useState(general.version);
  const [reviewing, setReviewing] = useState<ReturnType<typeof wordSnapshot>>();
  const [staged, setStaged] = useState<ReturnType<typeof wordSnapshot> & { keys: number[]; importedConditions?: string[] }>();
  const [wordFile, setWordFile] = useState<WordFile>();
  const [wordGroups, setWordGroups] = useState<Group[]>([]);
  const [confirmation, setConfirmation] = useState<{ target?: Group | "publish" }>();
  const [active, setActive] = useState<SectionKey>(isSectionKey(section) ? section : "general");
  const [leaving, setLeaving] = useState(false);
  const [retiring, setRetiring] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const focusField = useRef<string>(undefined);
  const destination = useRef("");
  const [pending, start] = useTransition();
  const [refreshing, startRefresh] = useTransition();
  const review = error === "conflict" || error === "connection";
  const mark = (group: Group | GeneralTemplate) => setDirty((previous) => previous.includes(group) ? previous : [...previous, group]);
  const go = (key: SectionKey, focus: boolean) => {
    setActive(key);
    if (new URLSearchParams(location.search).get("seccion") !== key) history.pushState(null, "", `${location.pathname}${sectionHref(key)}`);
    if (focus) requestAnimationFrame(() => document.getElementById(`seccion-${key}`)?.focus());
  };
  useEffect(() => {
    const scope = new AbortController();
    window.addEventListener("popstate", () => {
      const key = new URLSearchParams(location.search).get("seccion");
      setActive(isSectionKey(key) ? key : "general");
    }, { signal: scope.signal });
    return () => scope.abort();
  }, []);
  useEffect(() => {
    const name = focusField.current;
    if (pending) return;
    if (name) {
      document.querySelector<HTMLElement>(`#editor-general [name="${name}"], [form="editor-general"][name="${name}"]`)?.focus();
      focusField.current = undefined;
    } else if (failed && (error === "validation" || error === "invalid_embed_url" || error === "full_link_required")) {
      const group = document.querySelector<HTMLElement>(`[data-editor-group="${failed}"]`);
      (group?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? group)?.focus();
    }
  }, [pending, fieldErrors, failed, error]);
  useEffect(() => {
    if (!unsaved || !canWrite) return;
    const scope = new AbortController();
    const follow = (event: MouseEvent) => {
      const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.origin !== location.origin || link.target || link.hasAttribute("download") || event.defaultPrevented || event.button ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.pathname === location.pathname) return;
      event.preventDefault();
      destination.current = `${link.pathname}${link.search}${link.hash}`;
      setLeaving(true);
    };
    window.addEventListener("beforeunload", (event) => event.preventDefault(), { signal: scope.signal });
    document.addEventListener("click", follow, { capture: true, signal: scope.signal });
    return () => scope.abort();
  }, [unsaved, canWrite]);
  async function stageWord(selection: WordSelection, file: WordFile) {
    if (!reviewing) return errors.validation;
    const changes = await prepareWordBlocksAction(selection, reviewing.content.includes.items);
    if ("error" in changes) return errors[changes.error];
    const next = { ...reviewing.general, ...changes.general } as GeneralData;
    const { groups } = changes;
    const applied: Group[] = [];
    if (Object.keys(changes.general).length) applied.push("general");
    for (const [key] of collections) {
      const ids = groups[key];
      if (!ids) continue;
      Object.assign(next, { [key]: catalogs[key]?.filter(({ id }) => ids.includes(id)) ?? [] });
      applied.push(key);
    }
    const { includes, prices, itinerary, tours } = reviewing.content;
    const sections = { ...reviewing.content,
      includes: { ...includes, items: (groups.lists ?? includes.items) as IncludesData["items"] },
      itinerary: selection.itinerary ?? itinerary,
      tours: { ...tours, saved: selection.tours?.map(({ name, body, amount }) =>
        ({ name, body, amount: amount == null ? null : String(amount) })) ?? tours.saved },
      prices: { ...prices, ...changes.notes, hotels: selection.hotels ?? prices.hotels,
        supplements: selection.supplements?.map(({ label, amount }) => ({ label, amount: String(amount) })) ?? prices.supplements,
        rates: selection.rates?.map(({ label, amount }) => ({ label, amount: String(amount) })) ?? prices.rates },
    };
    for (const key of ["lists", "itinerary", "hotels", "rates", "supplements", "tours"] as const) {
      const rows = groups[key];
      if (!rows) continue;
      drafts.current[key] = { rows };
      applied.push(key);
    }
    for (const key of ["rateNotes", "supplementNotes"] as const) {
      const value = changes.notes?.[key];
      if (!value) continue;
      drafts.current[key] = { value };
      applied.push(key);
    }
    applied.forEach(mark);
    const keys = SECTIONS.map((_, index) => (staged?.keys[index] ?? 0) +
      Number(applied.some((key) => (positions[key as DraftGroup] ?? 0) === index)));
    const conditions = selection.conditions?.filter(({ kind }) => kind === "condicion").map(({ body }) => body);
    setStaged({ general: next, content: sections, keys, importedConditions: conditions?.length ? conditions : staged?.importedConditions });
    if (changes.departures) setPendingDepartures(changes.departures);
    setWordGroups([...new Set([...wordGroups, ...applied])]);
    setWordFile(file);
    setReviewing(undefined);
    setError(undefined);
    setStatus("");
    setFieldErrors((previous) => Object.fromEntries(Object.entries(previous).filter(([key]) => !Object.hasOwn(changes.general, key))));
  }
  const submit = (target?: Group | "publish", confirmed = false) => {
    const formElement = form.current;
    if ((!formElement && canEdit) || saving.current || review || !canWrite) return;
    const data = formElement ? new FormData(formElement) : new FormData();
    const badInputs: string[] = [];
    for (const [name, value] of data) {
      if (value !== "") continue;
      const field = formElement?.elements.namedItem(name);
      if (field instanceof HTMLInputElement && field.validity.badInput) badInputs.push(name);
    }
    const publish = target === "publish";
    const requested = dirty.map(saveGroup).filter((group) => !target || publish || group === target);
    if (!confirmed && (state === "publicado" || error === "confirmation_required") && requested.some((group) => wordGroups.includes(group))) {
      setConfirmation({ target });
      return;
    }
    saving.current = true;
    start(async () => {
      const result = await saveEditor(id, version.current, data, requested, publish, drafts.current, badInputs, wordGroups, confirmed,
        !target || publish ? pendingDepartures : undefined);
      if (result.departures) setPendingDepartures(undefined);
      version.current = result.version;
      const remaining = wordGroups.filter((group) => !result.saved.includes(group));
      setWordGroups(remaining);
      if (!remaining.length && (!departureCount || result.departures)) setWordFile(undefined);
      if (result.error === "confirmation_required") setConfirmation({ target });
      for (const group of result.saved) if (Object.hasOwn(drafts.current, group)) delete drafts.current[group as DraftGroup];
      setDirty((previous) => previous.filter((group) => !result.saved.includes(saveGroup(group))));
      const firstField = Object.keys(result.fieldErrors ?? {})[0];
      focusField.current = firstField;
      if (firstField) setActive("general");
      const failedPosition = result.failed ? positions[result.failed] : undefined;
      if (failedPosition !== undefined && (result.error === "validation" || result.failed === "embedUrl")) setActive(SECTIONS[failedPosition].key);
      if (result.fieldErrors || result.saved.includes("general")) setFieldErrors(result.fieldErrors ?? {});
      setError(result.error);
      setFailed(result.failed);
      const published = publish && !result.error;
      setStatus(result.departures
        ? `${published ? "Programa publicado. " : ""}${departureSummary(result.departures)}`
        : result.error ? "" : published ? "Programa publicado" : "Cambios guardados");
      if (result.departures || ((result.saved.length || !result.error || result.error === "forbidden" || result.fieldErrors?.cruiseLineId) &&
        result.error !== "conflict" && result.error !== "connection")) router.refresh();
      saving.current = false;
    });
  };
  const editing: BlockEditing | undefined = canWrite ? {
    blocked: review || refreshing,
    failed,
    stage(group, write) {
      if (saving.current || review) return;
      if (write === undefined) {
        delete drafts.current[group];
        setDirty((previous) => previous.filter((entry) => entry !== group));
        return;
      }
      drafts.current[group] = write;
      mark(group);
    },
    save: submit,
    isDirty: (group) => dirty.includes(group) || (group === "general" && dirty.some((entry) => saveGroup(entry) === "general")),
    async restore(target) {
      if (!canEdit || !editing?.commit) return false;
      const result = await editing.commit((current) => restoreProgramTemplateAction(id, current, target));
      if ("error" in result) {
        setStatus("");
        setFailed(target === "conditions" || target === "legalNotice" ? "related" : target);
        if (result.error === "validation" || result.error === "forbidden") setError(result.error);
        return false;
      }
      setError(undefined);
      setFailed(undefined);
      setStatus(target === "legalNotice" ? "Aviso legal global activado" : "Plantilla global restaurada");
      if (target === "conditions" || target === "legalNotice") setDirty((previous) => previous.filter((entry) => entry !== target));
      return true;
    },
    draft: (group) => drafts.current[group],
    async commit(run) {
      if (saving.current || review) return { error: "connection" };
      saving.current = true;
      const result = await run(version.current).catch(() => ({ error: "connection" as const }));
      saving.current = false;
      if ("error" in result) {
        if (result.error === "conflict" || result.error === "connection") setError(result.error);
        return result;
      }
      version.current = result.version;
      setStatus("Cambios guardados");
      startRefresh(() => router.refresh());
      return result;
    },
  } : undefined;
  const mediaEditing = canEditMedia ? editing : undefined;
  const card = <CardSlot media={staged && dirty.includes("card") ? staged.content.media : content?.media} editing={mediaEditing} />;
  const recoveryPosition = downloadConflict ? (downloadConflict === "conditions" ? 8 : 2) : failed ? positions[failed] : undefined;
  const complete = progress.ready === SECTIONS.length;
  const note = pending ? "Guardando…" : refreshing ? "Cargando" : [unsaved ? "Cambios sin guardar" : "", status].filter(Boolean).join(" · ");
  return <div className="grid min-w-0 gap-6 pb-16">
    {reviewing && <WordDialog current={wordComparison(reviewing)} dirty={unsaved} initial={wordFile}
      onClose={() => setReviewing(undefined)} onApply={stageWord} />}
    {confirmation && <AdminDialog alert title="¿Guardar los cambios en la ficha pública?"
      description={`${formatMtpe(mtpeCode)} ya está publicado. Al guardar, los cambios de los bloques seleccionados serán visibles para los visitantes.`}
      onClose={() => setConfirmation(undefined)} footer={<>
        <button type="button" className={buttonSecondary} data-initial-focus onClick={() => setConfirmation(undefined)}>Cancelar</button>
        <button type="button" className={buttonPrimary} onClick={() => { setConfirmation(undefined); submit(confirmation.target, true); }}>Guardar cambios</button>
      </>} />}
    {leaving && <AdminDialog title="¿Salir sin guardar los cambios?" description="Los cambios sin guardar de esta ficha se perderán."
      onClose={() => setLeaving(false)} footer={<>
        <button type="button" data-initial-focus className={buttonSecondary} onClick={() => setLeaving(false)}>Seguir editando</button>
        <button type="button" className={buttonPrimary} onClick={() => { setLeaving(false); setDirty([]); setPendingDepartures(undefined); setUnsavedDownloads([]); router.push(destination.current); }}>Salir sin guardar</button>
      </>} />}
    {retiring && <RetireDialog title="Retirar programa" description={`${formatMtpe(mtpeCode)} · ${title}`} busy={pending}
      close={() => setRetiring(false)} save={(reason) => start(async () => {
        const result = await setProgramState(id, "retirado", reason).catch(() => ({ error: "connection" }));
        if (report(result, () => router.refresh(), "Programa retirado")) setRetiring(false);
      })} />}
    <header className="-mx-4 grid gap-3 border-b border-mt-border bg-white/95 px-4 py-3.5 shadow-xs backdrop-blur md:sticky md:top-16 md:z-20 sm:-mx-6 sm:px-6 lg:flex lg:flex-wrap lg:items-center lg:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <Link href="/admin/programas" aria-label="Volver a programas"
          className={`${outline} grid min-h-11 min-w-11 shrink-0 place-items-center text-mt-secondary transition-colors hover:bg-mt-canvas hover:text-mt-blue`}>
          <ArrowLeft className="size-4" aria-hidden="true" /></Link>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-mt-blue px-2 py-0.5 font-mono text-xs font-bold text-white">{formatMtpe(mtpeCode)}</span>
            <h1 tabIndex={-1} className="font-heading text-base font-extrabold wrap-anywhere text-mt-ink sm:text-lg">{title}</h1>
            <StatePill state={state} />
            {!canWrite && <span className="rounded-full border border-mt-border-strong bg-white px-2.5 py-0.5 text-xs font-bold text-mt-secondary">Solo lectura</span>}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <div className="h-1.5 w-36 overflow-hidden rounded-full bg-mt-border" role="progressbar" aria-label="Secciones completas"
              aria-valuemin={0} aria-valuemax={SECTIONS.length} aria-valuenow={progress.ready}>
              <div className={`h-full rounded-full ${complete ? "bg-emerald-500" : "bg-mt-orange"}`} style={{ width: `${progress.percentage}%` }} />
            </div>
            <span className="text-xs font-bold text-mt-muted">{progress.ready}/{SECTIONS.length} secciones completas</span>
            {canWrite && <span role="status" className="text-xs font-semibold text-mt-orange-ink">{note}</span>}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {state === "publicado" && <a href={`/programas/${mtpeCode}`}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-mt-border bg-white px-3 text-xs font-bold text-mt-blue transition-colors hover:bg-mt-blue-soft">
          <ExternalLink className="size-3.5" aria-hidden="true" />Ver ficha pública</a>}
        {canEdit && <fieldset disabled={pending} className="contents">
          {content && <button type="button" className={buttonSecondary} disabled={review || refreshing}
            onClick={() => setReviewing(wordSnapshot(general, content, catalogs, form.current!, drafts.current))}>
            <FileText className="size-4" aria-hidden="true" />Importar Word</button>}
          <span className={outline}><NewProgram cloneId={id} returnHref="/admin/programas" /></span>
          {canDelete && <span className="rounded-xl border border-rose-200 bg-white"><DeleteProgram program={general} returnHref="/admin/programas" /></span>}
          {state === "publicado" && <button type="button" className={buttonSecondary} onClick={() => setRetiring(true)}>
            <Undo2 className="size-3.5" aria-hidden="true" />Retirar</button>}
          <button form="editor-general" className={state === "publicado" ? buttonPrimary : buttonSecondary} disabled={review || (!dirty.length && !departureCount)}>
            <Save className="size-3.5" aria-hidden="true" />{state === "borrador" ? "Guardar borrador" : "Guardar cambios"}</button>
          {state !== "publicado" && <button form="editor-general" name="group" value="publish" disabled={review} className={buttonPrimary}>
            <CheckCircle2 className="size-3.5" aria-hidden="true" />Publicar programa</button>}
        </fieldset>}
      </div>
      {error && <p role="alert" className="basis-full rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700">{errors[error]}</p>}
      {review && <details className="min-w-0 basis-full" key={failed}><summary className={`${buttonSecondary} w-fit list-none`} onClick={(event) =>
        refreshCurrentData(event.currentTarget.closest("details")?.open ?? false, () => startRefresh(() => router.refresh()))
      }>{downloadConflict ? "Recargar versión actual" : "Ver datos actuales"}</summary>
        <div className="mt-3 grid max-h-[60vh] gap-3 overflow-auto rounded-2xl border border-mt-border bg-white p-4">
          {refreshing ? <p role="status">Cargando</p> : recoveryPosition !== undefined && content ?
            <DownloadContext value={{ items: content.downloads }}>
              <ContentBlock content={content} position={recoveryPosition} owner={id} general={general} />
            </DownloadContext> : <General data={general} card={<CardSlot media={content?.media} />} />}
          {dirty.length + unsavedDownloads.length > 0 && <p>Al volver a editar se perderán los cambios sin guardar de esta ficha.</p>}
          {departureCount > 0 && <p>Se conservarán las salidas pendientes del Word.</p>}
          <button type="button" disabled={pending || refreshing} className={`${buttonPrimary} justify-self-start`} onClick={(event) => {
            event.currentTarget.closest("details")?.removeAttribute("open");
            version.current = general.version; drafts.current = {}; setDirty([]); setFieldErrors({});
            setStaged(undefined);
            setWordGroups([]);
            if (content && wordFile && wordGroups.length) setReviewing({ general, content });
            setDownloadConflict(undefined); setUnsavedDownloads([]);
            setError(undefined); setFailed(undefined); setReset(reset + 1);
            go(SECTIONS[recoveryPosition ?? 0].key, true);
          }}>Volver a editar</button>
        </div>
      </details>}
    </header>
    <div className="grid min-w-0 items-start gap-6 lg:grid-cols-12">
      <div className="lg:col-span-3"><SectionNav active={active} sections={progress.sections} go={go} /></div>
      <DownloadContext value={{ items: content?.downloads, editing: mediaEditing, conflict: setDownloadConflict,
        changed: (kind, changed) => setUnsavedDownloads((previous) => [...previous.filter((entry) => entry !== kind), ...(changed ? [kind] : [])]) }}>
      <div className="grid min-w-0 gap-5 lg:col-span-9">{SECTIONS.map(({ key }, position) => <SectionCard key={key} sectionKey={key} hidden={key !== active}>
        {key === "general" && (canEdit ? <form id="editor-general" ref={form} key={reset} noValidate onBlur={(event) => {
          const field = event.target;
          if (field instanceof HTMLInputElement) {
            const error = validateGeneralField(field.name, field.value, field.validity.badInput);
            if (error || fieldErrors[field.name]) setFieldErrors((previous) => ({ ...previous, [field.name]: error }));
          }
        }} onChange={(event) => {
          const name = (event.target as Element).getAttribute("name");
          if (!name) return;
          if (fieldErrors[name]) setFieldErrors((previous) => ({ ...previous, [name]: undefined }));
          mark(groups.find((group) => group === name) ?? "general");
        }} onSubmit={(event) => {
          event.preventDefault();
          const target = ((event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value;
          submit((target || undefined) as Group | "publish" | undefined);
        }}>
          <fieldset key={staged?.keys[0] ?? 0} disabled={pending} className="grid min-w-0 gap-4"><General data={staged?.general ?? general} catalogs={catalogs} blocked={review}
            errors={fieldErrors} changed={() => mark("general")} changedCollection={mark} card={card} /></fieldset>
        </form> : <General data={general} card={card} />)}
          {key === "departures" && <>
            {departureCount > 0 && <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-mt-blue-soft p-3 text-sm text-mt-ink">
              <p role="status">{departureCount === 1 ? "1 salida pendiente del Word. Al guardar se creará en borrador y sin cupo." :
                `${departureCount} salidas pendientes del Word. Al guardar se crearán en borrador y sin cupo.`}</p>
              <button type="button" className={buttonSecondary} disabled={pending} onClick={() => {
                setPendingDepartures(undefined);
                if (!wordGroups.length) setWordFile(undefined);
              }}>Descartar salidas pendientes</button>
            </div>}
            {children}
          </>}
        {key === "media-resources" && <fieldset key={reset} disabled={pending} className="grid min-w-0 gap-4">
          <Media media={content?.media} programId={id} editing={mediaEditing} /></fieldset>}
        {content && position >= 3 && (canEdit || ((key === "itinerary" || key === "passengers" || key === "related-conditions") && canEditMedia) ?
          <fieldset key={`${reset}-${key === "itinerary" ? 0 : staged?.keys[position] ?? 0}`} disabled={pending} className="grid min-w-0 gap-4">
            <ContentBlock active={key === active} content={staged && position <= 6 ? staged.content : content} position={position} owner={id} editing={canEdit || key === "passengers" ? editing : undefined} general={general} canConfigure={canDelete} canEditMedia={canEditMedia}
              importedConditions={staged?.importedConditions} mediaEditing={mediaEditing} daysKey={staged?.keys[4]} changed={(target) => mark(target ?? "general")} />
          </fieldset> : <ContentBlock active={key === active} content={content} position={position} owner={id} general={general} />)}
      </SectionCard>)}</div>
      </DownloadContext>
    </div>
  </div>;
}
