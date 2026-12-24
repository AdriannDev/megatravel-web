import { ArrowDown, ArrowUp, X } from "lucide-react";
import { useState } from "react";
import { field } from "../../../_ui/styles";

const icon = "grid min-h-11 min-w-11 place-items-center rounded-lg text-mt-secondary hover:bg-mt-blue-soft hover:text-mt-blue disabled:opacity-40";

export type Selection = { id: string; name: string };

/** Ordered list of catalog entries (zones, card promotions, shared tours): chips with arrows to reorder and ✕ to remove. */
export default function OrderedSelection({ label, selected, options, name, changed, blocked }: {
  label: string; selected: Selection[]; options: Selection[]; name?: string; changed: (ids: string[]) => void; blocked?: boolean;
}) {
  const [ids, setIds] = useState(() => selected.map(({ id }) => id));
  const catalog = new Map([...selected, ...options].map((item) => [item.id, item.name]));
  const update = (next: string[]) => { setIds(next); changed(next); };
  return <fieldset disabled={blocked} className="grid min-w-0 gap-2">
    <legend className="mb-2 text-xs font-bold text-mt-secondary">{label}</legend>
    {!!ids.length && <ol className="flex flex-wrap gap-2">{ids.map((id, index) => <li key={id}
      className="inline-flex items-center rounded-lg border border-mt-border-strong bg-mt-blue-soft ps-3 text-xs font-semibold text-mt-ink">
      {name && <input type="hidden" name={name} value={id} />}
      <span className="me-1">{catalog.get(id)}</span>
      {([-1, 1] as const).map((offset) => {
        const action = offset < 0 ? "Subir" : "Bajar";
        const Icon = offset < 0 ? ArrowUp : ArrowDown;
        return <button key={offset} type="button" className={icon} aria-label={`${action} ${catalog.get(id)}`}
          disabled={index + offset < 0 || index + offset >= ids.length} onClick={() => {
            const next = [...ids];
            [next[index], next[index + offset]] = [next[index + offset], next[index]];
            update(next);
          }}><Icon className="size-3.5" aria-hidden="true" /></button>;
      })}
      <button type="button" className={`${icon} hover:text-rose-700`} aria-label={`Quitar ${catalog.get(id)}`}
        onClick={() => update(ids.filter((entry) => entry !== id))}><X className="size-3.5" aria-hidden="true" /></button>
    </li>)}</ol>}
    <label className="grid max-w-sm gap-1.5 text-xs font-bold text-mt-secondary">Añadir a {label.toLowerCase()}
      <select className={field} value="" onChange={({ currentTarget }) => {
        if (currentTarget.value) update([...ids, currentTarget.value]);
      }}>
        <option value="">Seleccionar</option>
        {options.filter(({ id }) => !ids.includes(id)).map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  </fieldset>;
}
