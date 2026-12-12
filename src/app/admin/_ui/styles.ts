/**
 * Class constants of the CMS kit (spec 018 UX2, prototype `cms-prototipo/src/components/**`).
 *
 * Only classes: the semantics stay with each screen (`<button>`, `<a>`, `role=tab`, `aria-pressed`).
 * Every interactive class reaches the 44 px target (`min-h-11`) and keeps text at 12 px or more (UX7, brechas C14).
 *
 * - `buttonPrimary`: blue action («Guardar», «Nuevo programa»).
 * - `buttonSecondary`: white with border («Cancelar», «Exportar CSV»).
 * - `buttonOrange`: orange call to action («Alta rápida»).
 * - `buttonDanger`: destructive confirmation («Eliminar»).
 * - `field`: `<input>`, `<select>` and `<textarea>`.
 * - `pill`: static label (counters, tags). Combine with a color, e.g. `${pill} bg-mt-blue-soft text-mt-blue`.
 * - `segmented` + `segmentedItem`: group of toggles or tabs; the active item is marked with
 *   `aria-pressed="true"` (toggles) or `aria-selected="true"` (`role=tab`).
 */

const button = "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50";

export const buttonPrimary = `${button} bg-mt-blue text-white shadow-xs hover:bg-mt-blue-dark`;
export const buttonSecondary = `${button} border border-mt-border-strong bg-white text-mt-secondary hover:bg-mt-canvas`;
export const buttonOrange = `${button} bg-mt-orange text-mt-ink-strong shadow-xs hover:bg-mt-orange-hover`;
export const buttonDanger = `${button} bg-rose-700 text-white hover:bg-rose-800`;

export const field = "min-h-11 w-full rounded-xl border border-mt-border-strong bg-white px-3 py-2 text-sm text-mt-ink placeholder:text-mt-muted focus:border-mt-blue";

export const pill = "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold whitespace-nowrap";

export const segmented = "inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1";
export const segmentedItem = "inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-xs font-bold text-mt-secondary transition-colors cursor-pointer hover:bg-mt-blue-soft aria-pressed:bg-white aria-pressed:text-mt-blue aria-pressed:shadow-xs aria-selected:bg-mt-blue aria-selected:text-white aria-selected:shadow-xs";
