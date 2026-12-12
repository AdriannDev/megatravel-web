import { useState } from "react";

const control = "min-h-11 min-w-11 rounded-lg border border-cms-border px-2 focus-visible:outline-2 focus-visible:outline-cms-focus";

export type Selection = { id: string; name: string };

export default function OrderedSelection({ label, selected, options, name, changed, blocked }: {
  label: string; selected: Selection[]; options: Selection[]; name?: string; changed: (ids: string[]) => void; blocked?: boolean;
}) {
  const [ids, setIds] = useState(() => selected.map(({ id }) => id));
  const catalog = new Map([...selected, ...options].map((item) => [item.id, item.name]));
  const update = (next: string[]) => { setIds(next); changed(next); };
  return <fieldset disabled={blocked} className="grid min-w-0 gap-2">
    <legend className="font-semibold">{label}</legend>
    {!!ids.length && <ol className="grid gap-2">{ids.map((id, index) => <li key={id} className="flex flex-wrap items-center gap-2">
      {name && <input type="hidden" name={name} value={id} />}
      <span>{catalog.get(id)}</span>
      {([-1, 1] as const).map((offset) => {
        const action = offset < 0 ? "Subir" : "Bajar";
        return <button key={offset} type="button" className={control} aria-label={`${action} ${catalog.get(id)}`}
          disabled={index + offset < 0 || index + offset >= ids.length} onClick={() => {
            const next = [...ids];
            [next[index], next[index + offset]] = [next[index + offset], next[index]];
            update(next);
          }}>{action}</button>;
      })}
      <button type="button" className={control} aria-label={`Quitar ${catalog.get(id)}`}
        onClick={() => update(ids.filter((entry) => entry !== id))}>Quitar</button>
    </li>)}</ol>}
    <label className="grid gap-2">Añadir a {label.toLowerCase()}
      <select className={`${control} w-full bg-cms-surface`} value="" onChange={({ currentTarget }) => {
        if (currentTarget.value) update([...ids, currentTarget.value]);
      }}>
        <option value="">Seleccionar</option>
        {options.filter(({ id }) => !ids.includes(id)).map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select>
    </label>
  </fieldset>;
}
