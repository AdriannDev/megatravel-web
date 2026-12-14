import { CheckCircle2, ExternalLink, TriangleAlert } from "lucide-react";
import { verifySession } from "../../../lib/auth/dal";
import { safeHttpsUrl } from "../../../lib/content/format";
import { can } from "../../../lib/content/permissions";
import { getMegaBlogPosts, getMegaBlogStatus } from "../../../lib/media/blog";
import { PageHeader } from "../_ui/page-header";
import { SafeImage } from "../_ui/safe-image";
import { SyncButton } from "./_blog/sync-button";

export const instant = false;

// UX8: es-PE in America/Lima. Posts are stored at noon UTC, so their calendar day is the same in Lima.
const parts = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-PE", { timeZone: "America/Lima", ...options });
const day = parts({ day: "2-digit", month: "short", year: "numeric" });
const time = parts({ hour: "2-digit", minute: "2-digit" });
const isoDay = parts({ year: "numeric", month: "2-digit", day: "2-digit" });
// Prototype `formatCompactDate`: «06 dic 2026».
const dayLabel = (date: Date) => day.format(date).replace(".", "");
const stamp = (date: Date) => `${dayLabel(date)}, ${time.format(date)}`;
const isoDate = (date: Date) => isoDay.format(date).split("/").reverse().join("-");

export default async function MegaBlogPage() {
  const { role } = await verifySession();
  const canSync = can("blog.sync", role);
  const [{ lastRun, lastOkAt }, posts] = await Promise.all([getMegaBlogStatus(), getMegaBlogPosts()]);
  const failed = lastRun?.status === "error" ? lastRun.ranAt : null;

  return (
    <main className="grid gap-5 p-4 pb-12 sm:p-6">
      <PageHeader eyebrow="Contenido de portada" title="Mega Blog" id="titulo-mega-blog" readOnly={!canSync}
        actions={canSync && <SyncButton />}
        description={<>La portada usa los seis artículos más recientes del{" "}
          <a className="font-semibold text-mt-blue underline-offset-2 hover:underline" href="https://www.megatravel.pe/es/blog"
            target="_blank" rel="noreferrer">blog oficial de Mega Travel</a>.</>} />

      <section aria-label="Estado de la sincronización"
        className="grid gap-2 rounded-2xl border border-[#c7daf7] bg-mt-blue-soft p-4 text-xs text-mt-blue">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="size-4 text-emerald-700" aria-hidden="true" />
            Última sincronización:{" "}
            <strong>{lastOkAt ? <time dateTime={lastOkAt.toISOString()}>{stamp(lastOkAt)}</time> : "Nunca"}</strong>
          </p>
          <span>{posts.length === 1 ? "1 artículo" : `${posts.length} artículos`}</span>
        </div>
        {failed && (
          <p className="flex items-center gap-2 font-semibold text-mt-alert-amber-ink">
            <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
            {`La última sincronización falló el ${stamp(failed)}. Se mantienen los artículos anteriores.`}
          </p>
        )}
      </section>

      {posts.length === 0 ? (
        <p className="rounded-2xl border border-mt-border bg-white p-5 text-sm text-mt-secondary">Aún no hay artículos sincronizados.</p>
      ) : (
        <ul aria-label="Artículos de portada" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => {
            const href = safeHttpsUrl(post.articleUrl);
            return (
              <li key={post.guid} className="flex">
                <article className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-mt-border bg-white">
                  <SafeImage src={post.imageUrl ?? undefined} alt={post.title} className="aspect-video w-full object-cover" />
                  <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs font-bold">
                        <span className="text-mt-orange-ink uppercase">{post.category}</span>
                        <time className="text-mt-muted" dateTime={post.publishedAt ? isoDate(post.publishedAt) : undefined}>
                          {post.publishedAt ? dayLabel(post.publishedAt) : "—"}
                        </time>
                      </div>
                      <h2 className="mt-1 font-heading text-sm leading-snug font-bold text-mt-ink">{post.title}</h2>
                    </div>
                    {href && (
                      <a href={href} target="_blank" rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center gap-1 self-start text-xs font-bold text-mt-blue hover:underline">
                        Leer artículo
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
