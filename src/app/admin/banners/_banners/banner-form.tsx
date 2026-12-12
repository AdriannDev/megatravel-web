"use client";

import { useEffect, useRef, useState, useTransition, type ComponentProps, type FormEvent } from "react";
import { safeHttpsUrl } from "../../../../lib/content/format";
import type { BannerInput, listBannersForAdmin, SlideInput } from "../../../../lib/media/banners";

export type Banner = Awaited<ReturnType<typeof listBannersForAdmin>>[number];
export type MediaOption = { id: string; title: string; kind: "image" | "video" };
export type BannerFields = Omit<BannerInput, "position" | "countdownEndsAt"> & { countdownEndsAt: string | null };
export const slots = { hero: "Hero", rompetrafico: "Rompetráfico", fin_catalogo: "Fin del catálogo",
  fin_catalogo_contador: "Fin del catálogo con contador", popup: "Popup" } satisfies Record<Banner["slot"], string>;
export const control = "min-h-11 min-w-11 rounded-lg border border-cms-border bg-cms-surface px-2 text-cms-ink user-invalid:border-cms-danger focus-visible:outline-2 focus-visible:outline-cms-focus disabled:opacity-60";

function TextField({ label, ...props }: ComponentProps<"input"> & { label: string }) {
  return <label className="grid gap-1">{label}<input className={control} {...props} /></label>;
}

function MediaSelect({ label, options, ...props }: ComponentProps<"select"> & { label: string; options: MediaOption[] }) {
  return <label className="grid gap-1">{label}<select className={control} {...props}>
    <option value="">{props.required ? "Selecciona un medio" : "Sin medio"}</option>
    {options.map(({ id, title, kind }) => <option key={id} value={id}>{title} ({kind === "image" ? "Imagen" : "Video"})</option>)}
  </select></label>;
}

function validateText(field: HTMLInputElement) {
  const value = field.value.trim();
  const invalidLink = value && field.name.endsWith("linkUrl") && (/[\s\u0000-\u001f\u007f]/u.test(value)
    || !(safeHttpsUrl(value) || /^\/(?![/\\])/.test(value)));
  field.setCustomValidity(invalidLink ? "Ingresa un enlace HTTPS o una ruta del sitio."
    : field.name === "alt" && !value ? "Ingresa el texto alternativo." : "");
}

export default function BannerForm({ banner, options, pending, error, onUpload, onSave, onCancel }: {
  banner: Banner | null; options: MediaOption[]; pending: boolean; error: string;
  onUpload: (asset: MediaOption) => void; onSave: (data: BannerFields) => void; onCancel: () => void;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);
  const [slot, setSlot] = useState(banner?.slot ?? "hero");
  const [format, setFormat] = useState(banner?.popupFormat ?? "texto");
  const [kind, setKind] = useState(banner?.popupKind ?? "promocion");
  const [enabled, setEnabled] = useState(banner?.countdownEnabled ?? false);
  const [endsOn, setEndsOn] = useState(banner?.endsOn ?? "");
  const [startsOn, setStartsOn] = useState(banner?.startsOn ?? "");
  const [selected, setSelected] = useState(banner?.mediaAssetId ?? "");
  const [uploadError, setUploadError] = useState("");
  const [uploading, startUpload] = useTransition();
  const popup = slot === "popup";
  const textPopup = popup && format === "texto";
  const carousel = popup && format === "carrusel";
  const countdownSlot = slot === "fin_catalogo_contador";
  const editorial = textPopup || slot === "fin_catalogo" || countdownSlot;
  const countdown = enabled && countdownSlot;
  const images = options.filter(({ kind }) => kind === "image");
  const mainOptions = popup && format === "solo_imagen" ? images : options;

  function upload(file: File) {
    const data = new FormData();
    data.set("file", file);
    data.set("folder", "banners");
    data.set("title", file.name.slice(0, 160));
    setUploadError("");
    startUpload(async () => {
      try {
        const response = await fetch("/api/admin/medios/imagen", { method: "POST", body: data });
        if (!response.ok) throw new Error("upload");
        const { data: { id, title } } = await response.json() as { data: Pick<MediaOption, "id" | "title"> };
        onUpload({ id, title, kind: "image" });
        setSelected(id);
      } catch {
        setUploadError("No se pudo subir la imagen. Selecciónala para reintentar.");
      }
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    form.querySelectorAll<HTMLInputElement>('input[name="alt"], input[name$="linkUrl"]').forEach(validateText);
    if (pending || uploading || !form.reportValidity()) return;
    const data = new FormData(form);
    const text = (name: string) => String(data.get(name) ?? "").trim() || null;
    const instant = text("countdownEndsAt");
    const slides: SlideInput[] = carousel ? [1, 2, 3].map((position) => ({
      mediaAssetId: text(`${position}.mediaAssetId`)!, eyebrow: text(`${position}.eyebrow`), title: text(`${position}.title`),
      message: text(`${position}.message`), linkUrl: text(`${position}.linkUrl`), buttonLabel: text(`${position}.buttonLabel`),
    })) : [];
    onSave({ slot, alt: text("alt")!, title: text("title"), subtitle: text("subtitle"), linkUrl: text("linkUrl"),
      mediaAssetId: text("mediaAssetId"), mobileMediaAssetId: text("mobileMediaAssetId"), eyebrow: text("eyebrow"), buttonLabel: text("buttonLabel"),
      countdownEnabled: countdown, countdownEndsAt: countdown && instant ? new Date(`${instant}Z`).toISOString() : null,
      popupFormat: popup ? format : null, popupKind: textPopup ? kind : null,
      popupFrequency: popup ? text("popupFrequency") as BannerInput["popupFrequency"] : null,
      popupDelaySeconds: popup ? Number(data.get("popupDelaySeconds")) : null, startsOn: text("startsOn"), endsOn: text("endsOn"), slides,
    });
  }

  return <form className="grid gap-3 rounded-lg border border-cms-border p-4" onSubmit={submit}
    onBlur={(event) => { if (event.target instanceof HTMLInputElement && event.target.type === "text") validateText(event.target); }}
    onInput={(event) => { if (event.target instanceof HTMLInputElement && event.target.type === "text") validateText(event.target); }}>
    <h2 ref={title} tabIndex={-1} className="text-lg font-semibold">{banner ? "Editar banner" : "Crear banner"}</h2>
    <fieldset disabled={pending || uploading} className="grid gap-3 sm:grid-cols-2">
      <label className="grid gap-1">Ubicación<select className={control} value={slot} onChange={(e) => setSlot(e.target.value as Banner["slot"])}>
        {Object.entries(slots).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      <TextField label="Texto alternativo (nombre del banner)" name="alt" required maxLength={160} defaultValue={banner?.alt} />
      <TextField label="Título (opcional)" name="title" maxLength={160} defaultValue={banner?.title ?? undefined} />
      <TextField label="Mensaje" name="subtitle" maxLength={240} defaultValue={banner?.subtitle ?? ""} />
      <TextField label="Enlace" name="linkUrl" defaultValue={banner?.linkUrl ?? ""} />
      {popup && <>
        <label className="grid gap-1">Formato<select className={control} value={format} onChange={(e) => setFormat(e.target.value as typeof format)}>
          <option value="texto">Texto</option><option value="solo_imagen">Solo imagen</option><option value="carrusel">Carrusel (3 diapositivas)</option>
        </select></label>
        {textPopup && <label className="grid gap-1">Tipo<select className={control} value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
          <option value="promocion">Promoción</option><option value="noticia">Noticia</option>
        </select></label>}
        <label className="grid gap-1">Frecuencia<select className={control} name="popupFrequency" defaultValue={banner?.popupFrequency ?? "sesion"}>
          <option value="sesion">Por sesión</option><option value="diaria">Diaria</option>
        </select></label>
        <TextField label="Espera (segundos)" name="popupDelaySeconds" type="number" required min={0} max={60} defaultValue={banner?.popupDelaySeconds ?? 2} />
      </>}
      {!carousel && <>
        <MediaSelect label="Medio principal" name="mediaAssetId" required={!textPopup} options={mainOptions}
          value={mainOptions.some(({ id }) => id === selected) ? selected : ""} onChange={(e) => setSelected(e.target.value)} />
        <MediaSelect label="Arte móvil" name="mobileMediaAssetId" options={images} defaultValue={banner?.mobileMediaAssetId ?? ""} />
      </>}
      <TextField label="Subir imagen a la biblioteca" type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (file) upload(file);
      }} />
      {editorial && <>
        <TextField label="Etiqueta superior" name="eyebrow" maxLength={60} defaultValue={banner?.eyebrow ?? ""} />
        <TextField label="Texto del botón" name="buttonLabel" maxLength={40} defaultValue={banner?.buttonLabel ?? ""} />
      </>}
      <TextField label="Inicio de vigencia" type="date" name="startsOn" max="9999-12-31" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} />
      <TextField label="Fin de vigencia" type="date" name="endsOn" min={startsOn || undefined} max="9999-12-31" value={endsOn} onChange={(e) => setEndsOn(e.target.value)} />
      {countdownSlot && <label className="flex min-h-11 items-center gap-2">
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />Activar cuenta regresiva
      </label>}
      {countdown && <TextField label="Fin de la cuenta regresiva (UTC)" name="countdownEndsAt" type="datetime-local" step="0.001"
        max="9999-12-31T23:59:59.999" required={!endsOn} defaultValue={banner?.countdownEndsAt?.toISOString().slice(0, -1) ?? ""} />}
      {carousel && [1, 2, 3].map((position) => {
        const slide = banner?.slides.find((entry) => entry.position === position);
        return <fieldset key={position} className="grid gap-2 rounded-lg border border-cms-border p-3">
          <legend>Diapositiva {position}</legend>
          <MediaSelect label="Imagen" name={`${position}.mediaAssetId`} options={images} required defaultValue={slide?.mediaAssetId ?? ""} />
          <TextField label="Etiqueta superior" name={`${position}.eyebrow`} maxLength={60} defaultValue={slide?.eyebrow ?? ""} />
          <TextField label="Título" name={`${position}.title`} maxLength={160} defaultValue={slide?.title ?? ""} />
          <TextField label="Mensaje" name={`${position}.message`} maxLength={240} defaultValue={slide?.message ?? ""} />
          <TextField label="Enlace" name={`${position}.linkUrl`} defaultValue={slide?.linkUrl ?? ""} />
          <TextField label="Texto del botón" name={`${position}.buttonLabel`} maxLength={40} defaultValue={slide?.buttonLabel ?? ""} />
        </fieldset>;
      })}
    </fieldset>
    {uploadError && <p role="alert" className="text-cms-danger">{uploadError}</p>}
    {error && <p role="alert" className="text-cms-danger">{error}</p>}
    <div className="flex flex-wrap gap-2">
      <button className={control} disabled={pending || uploading}>{pending ? "Guardando…" : "Guardar banner"}</button>
      <button className={control} type="button" disabled={pending || uploading} onClick={onCancel}>Cancelar</button>
      {uploading && <p role="status">Subiendo imagen…</p>}
    </div>
  </form>;
}
