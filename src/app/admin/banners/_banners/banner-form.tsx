"use client";

import { ImageIcon, X } from "lucide-react";
import { useEffect, useRef, useState, type ComponentProps, type FormEvent, type ReactNode } from "react";
import { safeHttpsUrl } from "../../../../lib/content/format";
import type { BannerInput, listBannersForAdmin, SlideInput } from "../../../../lib/media/banners";
import { MediaPicker, type PickedImage } from "../../_picker/media-picker";
import { SafeImage } from "../../_ui/safe-image";
import { buttonPrimary, buttonSecondary, field } from "../../_ui/styles";

export type Banner = Awaited<ReturnType<typeof listBannersForAdmin>>[number];
export type BannerFields = Omit<BannerInput, "countdownEndsAt"> & { countdownEndsAt: string | null };
/** Prototype labels (`BannersView.tsx:9`), in its order. */
export const slots = { hero: "Banner hero", fin_catalogo: "Banner de catálogo", fin_catalogo_contador: "Banner con contador",
  rompetrafico: "Rompetráfico", popup: "Popup" } satisfies Record<Banner["slot"], string>;

type Picked = PickedImage | null;
const label = "grid gap-1 text-xs font-bold text-mt-secondary";

function TextField({ label: text, ...props }: ComponentProps<"input"> & { label: ReactNode }) {
  return <label className={label}>{text}<input className={`${field} user-invalid:border-rose-600`} {...props} /></label>;
}

function validateText(input: HTMLInputElement) {
  const value = input.value.trim();
  const invalidLink = value && input.name.endsWith("linkUrl") && (/[\s\u0000-\u001f\u007f]/u.test(value)
    || !(safeHttpsUrl(value) || /^\/(?![/\\])/.test(value)));
  input.setCustomValidity(invalidLink ? "Ingresa un enlace HTTPS o una ruta del sitio."
    : input.name === "alt" && !value ? "Ingresa el nombre del banner." : "");
}

/** Image chosen in the picker; the hidden input carries its id to the form data. */
function ImageField({ name, title, hint, image, wide, onPick, onClear }: {
  name: string; title: string; hint?: string; image: Picked; wide?: boolean; onPick: () => void; onClear?: () => void;
}) {
  return <div className="grid gap-1.5">
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-mt-secondary">
      <span>{title}{hint && <span className="font-normal"> {hint}</span>}</span>
      <button type="button" onClick={onPick} aria-label={`${image ? "Cambiar" : "Elegir"} ${title.toLowerCase()}`}
        className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-mt-blue hover:bg-mt-blue-soft hover:underline">
        <ImageIcon className="size-3.5" aria-hidden="true" />{image ? "Cambiar imagen" : "Elegir de biblioteca"}
      </button>
    </div>
    <input type="hidden" name={name} value={image?.id ?? ""} />
    {(wide || image) && <div className={`flex items-center gap-3 ${wide ? "" : "flex-wrap"}`}>
      <div className={`overflow-hidden rounded-xl border border-mt-border bg-mt-canvas ${wide ? "aspect-16/7 w-full" : "size-20 shrink-0"}`}>
        <SafeImage key={image?.url ?? "none"} src={image?.kind === "video" ? undefined : image?.url ?? undefined} alt={image?.title ?? ""}
          fallbackLabel={image?.kind === "video" ? "Video" : image ? image.title : "Sin imagen"} className="size-full object-cover" />
      </div>
      {image && onClear && <button type="button" onClick={onClear} className="min-h-11 rounded-lg px-2 text-xs font-semibold text-mt-secondary hover:text-rose-700">
        Quitar {title.toLowerCase()}</button>}
    </div>}
  </div>;
}

function initialImages(banner: Banner | null): Record<string, Picked> {
  const from = (id: string | null | undefined, url: string | undefined, title: string, kind: "image" | "video" = "image"): Picked =>
    id ? { id, url: url ?? null, title, kind } : null;
  const images: Record<string, Picked> = {
    mediaAssetId: from(banner?.mediaAssetId, banner?.media?.url, banner?.alt ?? "", banner?.media?.kind),
    mobileMediaAssetId: from(banner?.mobileMediaAssetId, banner?.mobileMedia?.url, banner?.alt ?? ""),
  };
  for (const position of [1, 2, 3]) {
    const slide = banner?.slides.find((entry) => entry.position === position);
    images[`${position}.mediaAssetId`] = from(slide?.mediaAssetId, slide?.media.url, slide?.title ?? `Diapositiva ${position}`);
  }
  return images;
}

/** «Configurar Banner» side panel (prototype `BannersView.tsx:165-380`): mount it to open it. */
export default function BannerForm({ banner, positionFor, pending, error, onSave, onCancel }: {
  banner: Banner | null; positionFor: (slot: Banner["slot"]) => number; pending: boolean; error: string;
  onSave: (data: BannerFields, publish: boolean) => void; onCancel: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [slot, setSlot] = useState<Banner["slot"]>(banner?.slot ?? "hero");
  const [position, setPosition] = useState(banner?.position ?? positionFor("hero"));
  const [format, setFormat] = useState(banner?.popupFormat ?? "texto");
  const [kind, setKind] = useState(banner?.popupKind ?? "promocion");
  const [enabled, setEnabled] = useState(banner?.countdownEnabled ?? false);
  const [startsOn, setStartsOn] = useState(banner?.startsOn ?? "");
  const [endsOn, setEndsOn] = useState(banner?.endsOn ?? "");
  const [images, setImages] = useState(() => initialImages(banner));
  const [picking, setPicking] = useState<{ name: string; title: string; videos: boolean }>();
  const [missing, setMissing] = useState("");
  const popup = slot === "popup";
  const textPopup = popup && format === "texto";
  const carousel = popup && format === "carrusel";
  const countdownSlot = slot === "fin_catalogo_contador";
  const editorial = textPopup || slot === "fin_catalogo" || countdownSlot;
  const countdown = enabled && countdownSlot;

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const trigger = document.activeElement as HTMLElement | null;
    if (!element.open) element.showModal();
    heading.current?.focus();
    return () => {
      element.close();
      if (trigger?.isConnected) trigger.focus();
    };
  }, []);

  const pick = (name: string, title: string, videos = false) => () => setPicking({ name, title, videos });
  const clear = (name: string) => () => setImages((current) => ({ ...current, [name]: null }));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    form.querySelectorAll<HTMLInputElement>('input[name="alt"], input[name$="linkUrl"]').forEach(validateText);
    if (pending || !form.reportValidity()) return;
    const required = carousel ? [1, 2, 3].map((n) => `${n}.mediaAssetId`) : textPopup ? [] : ["mediaAssetId"];
    const absent = required.find((name) => !images[name]);
    const videoInImagePopup = popup && format === "solo_imagen" && images.mediaAssetId?.kind === "video";
    setMissing(absent ? carousel ? "Elige la imagen de cada diapositiva." : "Elige la imagen de escritorio."
      : videoInImagePopup ? "El popup «Solo imagen» necesita una imagen, no un video." : "");
    if (absent || videoInImagePopup) return;
    const data = new FormData(form);
    const text = (name: string) => String(data.get(name) ?? "").trim() || null;
    const instant = text("countdownEndsAt");
    const slides: SlideInput[] = carousel ? [1, 2, 3].map((n) => ({
      mediaAssetId: images[`${n}.mediaAssetId`]!.id, eyebrow: text(`${n}.eyebrow`), title: text(`${n}.title`),
      message: text(`${n}.message`), linkUrl: text(`${n}.linkUrl`), buttonLabel: text(`${n}.buttonLabel`),
    })) : [];
    onSave({ slot, alt: text("alt")!, title: text("title"), subtitle: text("subtitle"), linkUrl: text("linkUrl"),
      mediaAssetId: carousel ? null : images.mediaAssetId?.id ?? null, mobileMediaAssetId: carousel ? null : images.mobileMediaAssetId?.id ?? null,
      eyebrow: editorial ? text("eyebrow") : null, buttonLabel: editorial ? text("buttonLabel") : null,
      countdownEnabled: countdown, countdownEndsAt: countdown && instant ? instant : null,
      popupFormat: popup ? format : null, popupKind: textPopup ? kind : null,
      popupFrequency: popup ? text("popupFrequency") as BannerInput["popupFrequency"] : null,
      popupDelaySeconds: popup ? Number(data.get("popupDelaySeconds")) : null, startsOn: text("startsOn"), endsOn: text("endsOn"),
      position: Math.max(1, Math.trunc(position) || 1), slides,
    }, data.get("publish") === "on");
  }

  return <dialog ref={dialog} aria-labelledby="configurar-banner" onCancel={(event) => {
    // A nested picker dialog cancels itself; its event bubbles here through React and must not close the panel.
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    if (!pending) onCancel();
  }}
    className="ms-auto me-0 my-0 h-dvh max-h-dvh w-full max-w-lg overflow-hidden border-l border-mt-border bg-white p-0 text-mt-ink shadow-2xl backdrop:bg-slate-900/50">
    <form onSubmit={submit} className="flex h-full flex-col"
      onBlur={(event) => { if (event.target instanceof HTMLInputElement && event.target.type === "text") validateText(event.target); }}
      onInput={(event) => { if (event.target instanceof HTMLInputElement && event.target.type === "text") validateText(event.target); }}>
      <header className="flex items-center justify-between gap-3 border-b border-mt-border py-2 ps-6 pe-3">
        <h2 id="configurar-banner" ref={heading} tabIndex={-1} className="py-2 font-heading text-base font-extrabold text-mt-ink">
          {banner ? "Configurar Banner" : "Nuevo Banner"}</h2>
        <button type="button" aria-label="Cerrar" disabled={pending} onClick={onCancel}
          className="grid min-h-11 min-w-11 place-items-center rounded-lg text-mt-muted hover:bg-mt-canvas hover:text-mt-ink">
          <X className="size-5" aria-hidden="true" />
        </button>
      </header>
      <fieldset disabled={pending} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-6">
        <TextField label="Nombre / Texto alternativo" name="alt" required maxLength={160} defaultValue={banner?.alt} />
        <div className="grid grid-cols-2 gap-3">
          <label className={label}>Ubicación
            <select className={field} value={slot} onChange={(event) => {
              const next = event.currentTarget.value as Banner["slot"];
              setSlot(next);
              if (!banner || next !== banner.slot) setPosition(banner && next === banner.slot ? banner.position : positionFor(next));
            }}>
              {Object.entries(slots).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
            </select>
          </label>
          <TextField label="Orden" type="number" min={1} step={1} required value={position}
            onChange={(event) => setPosition(event.currentTarget.valueAsNumber)} />
        </div>
        {countdownSlot && <div className="space-y-2.5 rounded-xl border border-orange-200 bg-mt-orange-soft p-3.5">
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-xs font-bold text-mt-orange-ink">
            <input type="checkbox" className="size-4 accent-mt-orange-ink" checked={enabled} onChange={(event) => setEnabled(event.currentTarget.checked)} />
            Mostrar contador regresivo sobre el banner
          </label>
          {countdown && <TextField label="Fin del contador (hora de Lima)" name="countdownEndsAt" type="datetime-local" step="60"
            max="9999-12-31T23:59" required defaultValue={banner?.countdownEndsAt?.slice(0, 16) ?? ""} />}
        </div>}
        {popup && <div className="space-y-3 rounded-xl border border-mt-border bg-mt-canvas p-3.5">
          <label className={label}>Formato de Popup
            <select className={field} value={format} onChange={(event) => setFormat(event.currentTarget.value as typeof format)}>
              <option value="texto">Imagen con texto</option><option value="solo_imagen">Solo imagen</option><option value="carrusel">Carrusel (3 diapositivas)</option>
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            {textPopup && <label className={label}>Tipo
              <select className={field} value={kind} onChange={(event) => setKind(event.currentTarget.value as typeof kind)}>
                <option value="promocion">Promoción</option><option value="noticia">Noticia</option>
              </select>
            </label>}
            <label className={label}>Frecuencia
              <select className={field} name="popupFrequency" defaultValue={banner?.popupFrequency ?? "sesion"}>
                <option value="sesion">Una vez por sesión</option><option value="diaria">Una vez al día</option>
              </select>
            </label>
            <TextField label="Espera (segundos)" name="popupDelaySeconds" type="number" required min={0} max={60} defaultValue={banner?.popupDelaySeconds ?? 2} />
          </div>
        </div>}
        <TextField label={popup ? "Título del popup" : "Título (opcional)"} name="title" maxLength={160} defaultValue={banner?.title ?? ""} />
        <TextField label="Mensaje" name="subtitle" maxLength={240} defaultValue={banner?.subtitle ?? ""} />
        {editorial && <div className="grid grid-cols-2 gap-3">
          <TextField label="Etiqueta superior" name="eyebrow" maxLength={60} defaultValue={banner?.eyebrow ?? ""} />
          <TextField label="Texto del botón" name="buttonLabel" maxLength={40} defaultValue={banner?.buttonLabel ?? "Conocer más"} />
        </div>}
        {!carousel && <>
          <ImageField name="mediaAssetId" title="Imagen de escritorio" hint={popup && format === "solo_imagen" ? undefined : textPopup ? "(opcional, imagen o video)" : "(imagen o video)"} wide image={images.mediaAssetId}
            onPick={pick("mediaAssetId", "Elegir imagen o video de banner", !(popup && format === "solo_imagen"))} onClear={textPopup ? clear("mediaAssetId") : undefined} />
          <ImageField name="mobileMediaAssetId" title="Imagen para móvil" image={images.mobileMediaAssetId}
            hint={slot === "hero" ? "(opcional) Sin esta imagen, el banner no se muestra en teléfonos de hasta 760 px." : "(opcional)"}
            onPick={pick("mobileMediaAssetId", "Elegir imagen móvil de banner")} onClear={clear("mobileMediaAssetId")} />
        </>}
        {carousel && [1, 2, 3].map((n) => {
          const slide = banner?.slides.find((entry) => entry.position === n);
          return <fieldset key={n} className="space-y-3 rounded-xl border border-mt-border p-3.5">
            <legend className="px-1 text-xs font-bold text-mt-ink">Diapositiva {n}</legend>
            <ImageField name={`${n}.mediaAssetId`} title={`Imagen de la diapositiva ${n}`} wide image={images[`${n}.mediaAssetId`]}
              onPick={pick(`${n}.mediaAssetId`, `Elegir imagen de la diapositiva ${n}`)} />
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Etiqueta superior" name={`${n}.eyebrow`} maxLength={60} defaultValue={slide?.eyebrow ?? ""} />
              <TextField label="Texto del botón" name={`${n}.buttonLabel`} maxLength={40} defaultValue={slide?.buttonLabel ?? ""} />
            </div>
            <TextField label="Título" name={`${n}.title`} maxLength={160} defaultValue={slide?.title ?? ""} />
            <TextField label="Mensaje" name={`${n}.message`} maxLength={240} defaultValue={slide?.message ?? ""} />
            <TextField label="Enlace destino (HTTPS)" name={`${n}.linkUrl`} defaultValue={slide?.linkUrl ?? ""} />
          </fieldset>;
        })}
        <TextField label="Enlace destino (HTTPS)" name="linkUrl" placeholder="https://bloqueosmegatravel.pe/..." defaultValue={banner?.linkUrl ?? ""} />
        <div className="grid grid-cols-2 gap-3">
          <TextField label="Visible desde" type="date" name="startsOn" max="9999-12-31" value={startsOn} onChange={(event) => setStartsOn(event.currentTarget.value)} />
          <TextField label="Visible hasta" type="date" name="endsOn" min={startsOn || undefined} max="9999-12-31" value={endsOn}
            onChange={(event) => setEndsOn(event.currentTarget.value)} />
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-xs font-bold text-mt-secondary">
          <input type="checkbox" name="publish" className="size-4 accent-mt-blue" defaultChecked={banner?.state === "publicado"} />
          Mostrar en la ubicación seleccionada
        </label>
        {(missing || error) && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">{missing || error}</p>}
      </fieldset>
      <footer className="flex justify-end gap-2 border-t border-mt-border bg-mt-canvas px-6 py-3">
        <button type="button" className={buttonSecondary} disabled={pending} onClick={onCancel}>Cancelar</button>
        <button type="submit" className={buttonPrimary} disabled={pending}>{pending ? "Guardando…" : "Guardar Banner"}</button>
      </footer>
    </form>
    {picking && <MediaPicker context="banners" title={picking.title} videos={picking.videos} onClose={() => setPicking(undefined)}
      onSelect={(image) => setImages((current) => ({ ...current, [picking.name]: image }))} />}
  </dialog>;
}
