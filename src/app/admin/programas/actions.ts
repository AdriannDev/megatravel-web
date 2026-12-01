"use server";

import { ForbiddenError, requireRole } from "../../../lib/auth/dal";
import { type Action, PERMISSIONS } from "../../../lib/content/permissions";
import * as programs from "../../../lib/content/programs";

// Errors are codes, never UI text (spec 002 §9): { error: "conflict" | "forbidden" | "validation" }.
const FORBIDDEN: programs.ContentError = { error: "forbidden" };

// Same check as assertCan; the call stays literal here because guard.test.ts looks for requireRole in action files.
async function actor(action: Action) {
  try {
    return (await requireRole(...PERMISSIONS[action])).userId;
  } catch (error) {
    if (error instanceof ForbiddenError) return null;
    throw error;
  }
}

export async function createProgram(data: unknown) {
  const userId = await actor("programs.write");
  if (!userId) return FORBIDDEN;
  const input = programs.parseProgramInput(data, "create");
  return input ? programs.createProgram(input, userId) : programs.VALIDATION;
}

export async function updateProgram(id: unknown, version: unknown, data: unknown) {
  const userId = await actor("programs.write");
  if (!userId) return FORBIDDEN;
  const input = programs.parseProgramInput(data, "update");
  if (!programs.isId(id) || !programs.isVersion(version) || !input) return programs.VALIDATION;
  return programs.updateProgram(id, version, input, userId);
}

export async function setProgramState(id: unknown, state: unknown, reason: unknown) {
  const userId = await actor("programs.state");
  if (!userId) return FORBIDDEN;
  const manual = programs.MANUAL_STATES.find((candidate) => candidate === state);
  const why = typeof reason === "string" ? reason.trim() : "";
  if (!programs.isId(id) || !manual || !why) return programs.VALIDATION;
  return programs.setProgramState(id, manual, why, userId);
}
