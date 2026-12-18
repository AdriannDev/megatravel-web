import { can } from "../../../../../../../../lib/content/permissions";
import type { FichaViewProps } from "../frame";
import { NotesBoard } from "../notes-board";

/** «Notas e imágenes» (spec 019 §2): the page only renders it with `bookings.view`; writing only with `bookings.write` (UX5). */
export function NotesView({ detail, role }: FichaViewProps) {
  return <NotesBoard detail={detail} canWrite={can("bookings.write", role)} />;
}
