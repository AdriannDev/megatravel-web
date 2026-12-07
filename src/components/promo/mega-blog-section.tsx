import Image from "next/image";
import { formatShortDate, safeHttpsUrl } from "../../lib/content/format";
import type { getMegaBlogPosts } from "../../lib/media/blog";

type MegaBlogPost = Awaited<ReturnType<typeof getMegaBlogPosts>>[number];

export function MegaBlogSection({ posts }: { posts: readonly MegaBlogPost[] }) {
  const articles = posts.flatMap((post) => {
    const href = safeHttpsUrl(post.articleUrl);
    return href ? [{ ...post, href }] : [];
  }).slice(0, 6);

  if (articles.length === 0) return null;

  return (
    <section aria-label="Mega Blog" className="min-w-0 space-y-4 font-sans text-base text-web-ink">
      <h2 className="text-xl font-semibold">Mega Blog</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {articles.map(({ guid, href, title, summary, category, imageUrl, publishedAt }) => {
          const thumbnail = safeHttpsUrl(imageUrl);
          const date = publishedAt?.toISOString().slice(0, 10);

          return (
            <article key={guid} className="grid min-w-0 grid-rows-[auto_1fr] overflow-hidden rounded-lg border border-web-border bg-web-surface wrap-anywhere">
              <div className="relative aspect-video bg-web-surface">
                {thumbnail ? (
                  <Image src={thumbnail} alt={title} fill
                    sizes="(min-width: 1280px) 33vw, (min-width: 768px) 50vw, 100vw" className="object-cover" />
                ) : (
                  <span className="absolute inset-0 grid place-items-center bg-web-brand text-web-on-brand">Sin imagen</span>
                )}
              </div>
              <div className="flex min-w-0 flex-col gap-2 p-4">
                {(category || date) && <p className="flex flex-wrap gap-x-2 text-sm text-web-muted">
                  {category && <span>{category}</span>}
                  {date && <time dateTime={date}>{formatShortDate(date)}</time>}
                </p>}
                <h3 className="text-xl font-semibold">{title}</h3>
                {summary && <p>{summary}</p>}
                <a href={href} rel="noopener noreferrer" aria-label={`Abrir artículo original: ${title}`}
                  className="mt-auto inline-flex min-h-11 min-w-11 items-center self-start text-web-brand underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-web-focus">
                  Abrir artículo original
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
