"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import type { BoardRow } from "../../../lib/content/board";
import { formatMtpe, parseMtpe } from "../../../lib/content/mtpe";
import { MAX_RETIREMENT_LEAD_DAYS, retirementDate } from "../../../lib/content/rules";
import { addDays } from "../../../lib/content/time";
import { searchProgramsAction } from "../programas/actions";
import { createDeparturesAction } from "../salidas/actions";
import { control, errors, modal, secondary } from "./edicion";
type Program = { mtpeCode: number };
const defaultPriceCondition = "Por persona en habitación doble";

export function QuickAdd({ program }: { program?: Program }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter(), title = useId();
  const initialCode = program ? formatMtpe(program.mtpeCode) : "";
  const [mtpe, setMtpe] = useState(initialCode), [dates, setDates] = useState([""]);
  const [lookup, setLookup] = useState<{ code: number; found?: boolean; error?: string }>();
  const [message, setMessage] = useState(""), [status, setStatus] = useState("");
  const [leadDays, setLeadDays] = useState("30");
  const [pending, start] = useTransition();
  const code = parseMtpe(mtpe), match = lookup?.code === code ? lookup : undefined;
  const found = code !== null && (code === program?.mtpeCode || match?.found);
  const days = leadDays === "" ? NaN : Number(leadDays);
  useEffect(() => {
    if (code === null || code === program?.mtpeCode) return;
    let active = true;
    void searchProgramsAction(formatMtpe(code)).then((results) => {
      if (active) setLookup({ code, found: results.some((program) => program.mtpeCode === code) });
    }).catch(() => { if (active) setLookup({ code, error: "No se pudo cargar el programa" }); });
    return () => { active = false; };
  }, [code, program?.mtpeCode]);

  function submit(form: HTMLFormElement, publish: boolean) {
    if (pending || message === errors.connection) return;
    if (!dates.some(Boolean)) { setMessage("Añade una fecha de salida"); return; }
    if (!form.reportValidity()) return;
    if (code === null || !found) return setMessage(code === null ? "Introduce un código MTPE válido"
      : match ? match.error ?? "No se encontró el programa" : "Cargando programa");
    const data = new FormData(form);
    const number = (field: string) => data.get(field) ? Number(data.get(field)) : null;
    const priceCondition = String(data.get("priceCondition") ?? "").trim();
    if (!priceCondition) return setMessage("Introduce una condición de precio");
    start(async () => {
      try {
        const fields = { priceDouble: number("priceDouble"), pricePrevious: number("pricePrevious"), quota: number("quota"), quotaVisible: true,
          retirementLeadDays: days, priceCondition, priority: number("priority") };
        const result = await createDeparturesAction(code, dates, fields, publish);
        if ("error" in result) { setMessage(errors[result.error]); return; }
        dialog.current?.close(); router.refresh();
        setStatus(`${result.departures.length} salidas ${publish ? "publicadas" : "creadas en borrador"}`);
      } catch { setMessage(errors.connection); }
    });
  }

  return <div><button type="button" className={secondary} onClick={() => dialog.current?.showModal()}>Añadir salida rápida</button>
    <dialog ref={dialog} className={modal} aria-labelledby={title} onCancel={(event) => { if (pending) event.preventDefault(); }}
      onClose={(event) => { event.currentTarget.querySelector("form")?.reset(); setMtpe(initialCode); setDates([""]); setLeadDays("30"); setMessage(""); }}>
      <form className="grid gap-2" noValidate onSubmit={(event) => {
        event.preventDefault(); submit(event.currentTarget, (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value") === "publish");
      }}>
        <h2 id={title} className="text-xl font-semibold">Añadir salida rápida</h2>
        <label className="grid gap-2">Programa por MTPE<input className={control} placeholder="MTPE-10038" value={mtpe} required
          onChange={(event) => setMtpe(event.target.value)} /></label>
        {[["priceDouble", "Precio doble"], ["pricePrevious", "Precio anterior (opcional)"]].map(([name, label]) =>
          <label key={name} className="grid gap-2">{label}<input className={control} name={name} type="number" min="0" max="99999999.99" step="0.01" required={name === "priceDouble"} /></label>)}
        <label className="grid gap-2">Cupo inicial<input className={control} name="quota" type="number" min="0" max="9999" required /></label>
        <label className="grid gap-2">Condición de precio<input className={control} name="priceCondition"
          defaultValue={defaultPriceCondition} pattern=".*\S.*" required /></label>
        <label className="grid gap-2">Prioridad en Destacados (opcional)<input className={control} name="priority"
          type="number" min="1" max="2147483647" /></label>
        <label className="grid gap-2">Días de anticipación para el retiro<input className={control} name="retirementLeadDays"
          type="number" min={0} max={MAX_RETIREMENT_LEAD_DAYS} value={leadDays} required onChange={(event) => setLeadDays(event.target.value)} /></label>
        {dates.map((date, index) => <div key={index} className="grid gap-2">
          <label className="grid gap-2">Fecha de salida {index + 1}<input type="date" className={control} required value={date}
            onChange={(event) => setDates(dates.map((value, i) => i === index ? event.target.value : value))} /></label>
          {Number.isInteger(days) && days >= 0 && days <= MAX_RETIREMENT_LEAD_DAYS && date.length === 10 &&
            <p>Retiro: {retirementDate({ date, retirementLeadDays: days })}</p>}
          <button type="button" className={secondary} onClick={() => setDates(dates.filter((_, i) => index !== i))}>Quitar fecha</button>
        </div>)}
        <button type="button" className={secondary} onClick={() => setDates([...dates, ""])}>Añadir otra fecha</button>
        {message && <p role="alert" className="text-cms-danger">{message}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={secondary} disabled={pending} onClick={() => dialog.current?.close()}>Cancelar</button>
          <button type="submit" className={secondary} disabled={pending || message === errors.connection}>{pending ? "Guardando…" : "Guardar en borrador"}</button>
          <button type="submit" value="publish" className={`${control} bg-cms-primary text-cms-on-primary`} disabled={pending || message === errors.connection}>Publicar salidas</button>
        </div>
      </form>
    </dialog><p role="status">{status}</p></div>;
}

export function DuplicateDeparture({ row, name }: { row: BoardRow; name?: string }) {
  const { program, priceDouble, pricePrevious, initialQuota, quotaVisible, lastSeatsSource, retirementLeadDays, priceCondition, priority } = row;
  const date = addDays(row.date, 14), router = useRouter();
  const [result, setResult] = useState<{ draft?: string; error?: string }>({});
  const [pending, start] = useTransition();
  return <div className="min-w-0 wrap-anywhere">
    <button type="button" aria-label={name && `Duplicar ${name}`} className={secondary} disabled={pending || Boolean(result.draft) || result.error === errors.connection}
      onClick={() => start(async () => {
        try {
          const result = await createDeparturesAction(program.mtpeCode, [date], { priceDouble, pricePrevious, quota: initialQuota, quotaVisible,
            lastSeats: lastSeatsSource === "forced",
            retirementLeadDays, priceCondition, priority }, false);
          if ("error" in result) setResult({ error: errors[result.error] });
          else { setResult({ draft: result.departures[0].id }); router.refresh(); }
        } catch { setResult({ error: errors.connection }); }
      })}>{pending ? "Guardando…" : "Duplicar"}</button>
    {result.error && <p role="alert" className="text-cms-danger">{result.error}</p>}
    <p role="status">{result.draft && <>Borrador para {date} · <Link className="underline" href={`/admin/programas/${program.id}#salida-${result.draft}`}>Ver borrador</Link></>}</p>
  </div>;
}
