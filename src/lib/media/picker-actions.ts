"use server";

import { listPickerMedia } from "./picker";

export async function listPickerMediaAction(context: unknown, filters: unknown = {}) {
  return listPickerMedia(context, filters);
}
