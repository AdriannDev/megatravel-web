"use server";

import { eq } from "drizzle-orm";
import { getDb } from "../../../db/client";
import { programs as programTable } from "../../../db/schema";
import { ForbiddenError, requireRole, verifySession } from "../../../lib/auth/dal";
import { redactDbErrors } from "../../../lib/auth/session";
import { invalidateOnSuccess } from "../../../lib/content/cache";
import { updateQuotas } from "../../../lib/content/batch";
import * as blocks from "../../../lib/content/blocks";
import * as clone from "../../../lib/content/clone";
import { type Action, can, PERMISSIONS } from "../../../lib/content/permissions";
import * as remove from "../../../lib/content/delete";
import * as departures from "../../../lib/content/departures";
import { searchPrograms } from "../../../lib/content/editor";
import * as programs from "../../../lib/content/programs";
import { saveVisualResource } from "../../../lib/media/program-media";

// Errors carry a code. Spec 016 R4 adds a message for publication blocked by Operations.
// DB errors keep only operation + SQLSTATE: Drizzle embeds catalog text and account ids in them (A-01, art. 13).
const FORBIDDEN: programs.ContentError = { error: "forbidden" };

// Same check as assertCan; the call stays literal here because guard.test.ts looks for requireRole in action files.
async function actor(action: Action, ...extra: Action[]) {
  try {
    const { userId, role } = await requireRole(...PERMISSIONS[action]);
    return extra.every((permission) => can(permission, role)) ? userId : null;
  } catch (error) {
    if (error instanceof ForbiddenError) return null;
    throw error;
  }
}

// R8: deleting is not in PERMISSIONS (permissions.ts is out of T6 scope); only the Administrador may delete (RF-27, RF-58).
const administrador = () =>
  requireRole("administrador").then((session) => session.userId, (error: unknown) => {
    if (error instanceof ForbiddenError) return null;
    throw error;
  });

export async function createProgram(data: unknown): Promise<Awaited<ReturnType<typeof programs.createProgram>> | programs.ContentError | { error: "DUPLICATE_CODE" }> {
  const userId = await actor("programs.write");
  if (!userId) return FORBIDDEN;
  const input = programs.parseProgramInput(data, "create");
  return input ? invalidateOnSuccess(redactDbErrors("createProgram", () => programs.createProgram(input, userId))) : programs.VALIDATION;
}

/** Spec 011 R5: saves the first draft and its selected Word blocks in one transaction. */
export async function createProgramFromWordAction(data: unknown, selection: unknown) {
  const userId = await actor("programs.write", ...blocks.wordPermissions(selection));
  if (!userId) return FORBIDDEN;
  return invalidateOnSuccess(redactDbErrors("createProgramFromWord", () => blocks.saveWordDraft(data, selection, userId)));
}

/** Spec 011 R4: returns editor changes to stage, preserving unselected local list kinds. */
export async function prepareWordBlocksAction(selection: unknown, currentLists: unknown = []) {
  const userId = await actor("programs.write", ...blocks.wordPermissions(selection));
  if (!userId) return FORBIDDEN;
  const changes = blocks.prepareWordBlocks(selection, currentLists);
  return changes && (Object.keys(changes.general).length || Object.keys(changes.groups).length || changes.notes || changes.departures)
    ? changes : programs.VALIDATION;
}

/** Spec 011 R4: saves an editor group after explicitly confirming any public effect. */
export async function saveWordProgramGroupAction(id: unknown, version: unknown, group: unknown, data: unknown, confirmPublicEffect: unknown = false) {
  const known = blocks.isWordGroup(group) ? group : null;
  const note = group === "rateNotes" || group === "supplementNotes";
  const general = group === "general" ? programs.parseProgramInput(data, "update") : null;
  const hasPriceNotes = general && ["hotelNotes", "rateNotes", "supplementNotes"].some((key) => Object.hasOwn(general, key));
  const userId = await actor("programs.write", note || hasPriceNotes ? "rates.write" : known ? blocks.blockAction(known) : "programs.write");
  if (!userId) return FORBIDDEN;
  if (!programs.isId(id) || !programs.isVersion(version) || typeof confirmPublicEffect !== "boolean") return programs.VALIDATION;

  const programId = id.toLowerCase();
  const fields = note ? programs.parseProgramInput({ [group]: data }, "update") : general;
  const rows = known ? blocks.parseWordGroupRows(known, data) : null;
  const write = fields ? () => programs.updateProgram(programId, version, fields, userId)
    : known && rows ? () => blocks.saveBlock(programId, version, known, rows, userId) : null;
  if (!write) return programs.VALIDATION;

  return invalidateOnSuccess(redactDbErrors("saveWordProgramGroup", async () => {
    const [current] = await getDb().select({ state: programTable.state, version: programTable.version })
      .from(programTable).where(eq(programTable.id, programId));
    if (!current || current.version !== version) return { error: "conflict" } as const;
    if (current.state === "publicado" && !confirmPublicEffect) return { error: "confirmation_required" } as const;
    // State transitions also increment the version checked by the group write.
    return write();
  }));
}

/** Word departures start as drafts, outside the published catalog. */
export async function saveWordDeparturesAction(id: unknown, version: unknown, data: unknown) {
  const userId = await actor("programs.write", "departures.write");
  if (!userId) return FORBIDDEN;
  const rows = departures.parseWordDepartures(data);
  if (!programs.isId(id) || !programs.isVersion(version) || !rows) return programs.VALIDATION;
  return redactDbErrors("saveWordDepartures", () => departures.saveWordDepartures(id.toLowerCase(), version, rows, userId));
}

export async function updateProgram(id: unknown, version: unknown, data: unknown) {
  const userId = await actor("programs.write");
  if (!userId) return FORBIDDEN;
  const input = programs.parseProgramInput(data, "update");
  if (!programs.isId(id) || !programs.isVersion(version) || !input) return programs.VALIDATION;
  return invalidateOnSuccess(redactDbErrors("updateProgram", () => programs.updateProgram(id, version, input, userId)));
}

export async function saveVisualResourceAction(id: unknown, version: unknown, data: unknown) {
  const userId = await actor("programs.write", "program_media.write");
  if (!userId) return FORBIDDEN;
  if (!programs.isId(id) || !programs.isVersion(version)) return programs.VALIDATION;
  return invalidateOnSuccess(redactDbErrors("saveVisualResource", () => saveVisualResource(id, version, data, userId)));
}

export async function restoreProgramTemplateAction(id: unknown, version: unknown, target: unknown) {
  const validTarget = programs.isTemplateTarget(target) ? target : null;
  const userId = await actor(validTarget ? programs.templateAction(validTarget) : "programs.write");
  if (!userId) return FORBIDDEN;
  if (!programs.isId(id) || !programs.isVersion(version) || !validTarget) return programs.VALIDATION;
  return invalidateOnSuccess(redactDbErrors("restoreProgramTemplate", () =>
    programs.restoreProgramTemplate(id, version, validTarget, userId)));
}

/**
 * Spec 009 R10, R17, R19: replaces all rows of `block` (see blocks.ts for the row shapes) if `version` is current.
 * rates, supplements and hotels need `rates.write`; the rest `programs.write`. An unknown block is `validation`.
 */
export async function saveBlockAction(programId: unknown, version: unknown, block: unknown, rows: unknown) {
  const known = blocks.isBlock(block) ? block : null;
  const userId = await actor(known ? blocks.blockAction(known) : "programs.write");
  if (!userId) return FORBIDDEN;
  const parsed = known && blocks.parseBlockRows(known, rows);
  if (!known || !parsed || !programs.isId(programId) || !programs.isVersion(version)) return programs.VALIDATION;
  return invalidateOnSuccess(redactDbErrors("saveBlock", () => blocks.saveBlock(programId.toLowerCase(), version, known, parsed, userId)));
}

/** Spec 009 R12, R19, R21: clones a program into `borrador` with the user-supplied MTPE code (`MTPE-10038` or `10038`). */
export async function cloneProgramAction(id: unknown, mtpeCode: unknown) {
  const userId = await actor("programs.write");
  if (!userId) return FORBIDDEN;
  const code = clone.parseMtpeCode(mtpeCode);
  if (!programs.isId(id) || code === null) return programs.VALIDATION;
  return invalidateOnSuccess(redactDbErrors("cloneProgram", () => clone.cloneProgram(id.toLowerCase(), code, userId)));
}

export async function setProgramState(id: unknown, state: unknown, reason: unknown) {
  const userId = await actor("programs.state");
  if (!userId) return FORBIDDEN;
  const manual = programs.MANUAL_STATES.find((candidate) => candidate === state);
  const why = typeof reason === "string" ? reason.trim() : "";
  if (!programs.isId(id) || !manual || !why) return programs.VALIDATION;
  return invalidateOnSuccess(redactDbErrors("setProgramState", () => programs.setProgramState(id, manual, why, userId)));
}

export async function createDeparture(programId: unknown, data: unknown) {
  const userId = await actor("departures.write");
  if (!userId) return FORBIDDEN;
  const input = departures.parseDepartureInput(data, "create");
  if (!programs.isId(programId) || !input) return programs.VALIDATION;
  return invalidateOnSuccess(redactDbErrors("createDeparture", () => departures.createDeparture(programId, input, userId)));
}

export async function updateDeparture(id: unknown, version: unknown, data: unknown) {
  const userId = await actor("departures.write");
  if (!userId) return FORBIDDEN;
  const input = departures.parseDepartureInput(data, "update");
  if (!programs.isId(id) || !programs.isVersion(version) || !input) return programs.VALIDATION;
  return invalidateOnSuccess(redactDbErrors("updateDeparture", () => departures.updateDeparture(id, version, input, userId)));
}

/** Spec 016 R4: adjust available quota and record the reason in Operations. */
export async function updateQuota(id: unknown, version: unknown, quota: unknown, reason: unknown) {
  const userId = await actor("operations.movements");
  if (!userId) return FORBIDDEN;
  if (!programs.isId(id) || !programs.isVersion(version)) return programs.VALIDATION;
  const result = await invalidateOnSuccess(redactDbErrors("updateQuota", () =>
    updateQuotas([{ id: id.toLowerCase(), version }], quota, reason, undefined, userId)));
  return "error" in result ? result : { version: result.departures[0].version };
}

export async function setDepartureState(id: unknown, state: unknown, reason: unknown) {
  const userId = await actor("departures.state");
  if (!userId) return FORBIDDEN;
  const target = programs.MANUAL_STATES.find((candidate) => candidate === state);
  if (!programs.isId(id) || !target || typeof reason !== "string" || !reason.trim()) return programs.VALIDATION;
  return invalidateOnSuccess(redactDbErrors("setDepartureState", () => departures.setDepartureState(id, target, reason.trim(), userId)));
}

/** R8 step 1: Administrador only; returns the cascade count without deleting. */
export async function previewDelete(entity: unknown, id: unknown) {
  const userId = await administrador();
  if (!userId) return FORBIDDEN;
  if (!remove.isEntity(entity) || !programs.isId(id)) return programs.VALIDATION;
  return redactDbErrors("previewDelete", () => remove.previewDelete(entity, id, userId));
}

/** R8 step 2: `confirmation` is the `{ counts, token }` this admin got from previewDelete; if stale or foreign, `conflict`. */
export async function confirmDelete(entity: unknown, id: unknown, confirmation: unknown) {
  const userId = await administrador();
  if (!userId) return FORBIDDEN;
  const parsed = remove.parseConfirmation(confirmation);
  if (!remove.isEntity(entity) || !programs.isId(id) || !parsed) return programs.VALIDATION;
  return invalidateOnSuccess(redactDbErrors("confirmDelete", () => remove.confirmDelete(entity, id, parsed, userId)));
}

export async function searchProgramsAction(query: string) {
  await verifySession();
  return typeof query === "string" && query.trim()
    ? redactDbErrors("searchPrograms", () => searchPrograms(query))
    : [];
}
