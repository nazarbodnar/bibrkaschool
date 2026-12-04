import Image from "next/image";
import Link from "next/link";
import { Search } from "lucide-react";
import { db } from "@/lib/db";

export const metadata = { title: "Новини", description: "Новини та події Бібрського ліцею." };

export default async function NewsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const params = await searchParams;
  const query = params.q?.trim().slice(0, 100) || "";
  const category = params.category?.slice(0, 100) || "";
  const now = new Date();
  const where = {
    AND: [
      { OR: [
        { status: "PUBLISHED", publishedAt: { lte: now } },
        { status: "SCHEDULED", scheduledAt: { lte: now } },
      ] },
      ...(category ? [{ category }] : []),
      ...(query ? [{ OR: [{ title: { contains: query } }, { excerpt: { contains: query } }, { body: { contains: query } }] }] : []),
    ],
  };
  const [posts, categories] = await Promise.all([
    db.newsPost.findMany({ where, orderBy: { publishedAt: "desc" }, take: 60 }),
    db.newsPost.findMany({
      where: { OR: [
        { status: "PUBLISHED", publishedAt: { lte: now } },
        { status: "SCHEDULED", scheduledAt: { lte: now } },
      ] },
      distinct: ["category"],
      select: { category: true },
    }),
  ]);

  return (
    <main className="inner-page">
      <section className="inner-hero"><p className="eyebrow">ЖИТТЯ ЛІЦЕЮ</p><h1>Новини та <em>історії</em></h1><p>Події, ініціативи та досягнення спільноти.</p></section>
      <section className="section-wrap inner-content">
        <form className="filter-bar">
          <label className="search-field"><Search size={17} /><input name="q" defaultValue={query} placeholder="Пошук новин" aria-label="Пошук новин" /></label>
          <select name="category" defaultValue={category} aria-label="Категорія новини"><option value="">Усі категорії</option>{categories.map(({ category: item }) => <option key={item} value={item}>{item}</option>)}</select>
          <button className="button button-dark" type="submit">Знайти</button>
        </form>
        {posts.length ? (
          <div className="news-grid news-grid-archive">
            {posts.map((post, index) => (
              <Link className="news-card" href={`/news/${post.slug}`} key={post.id}>
                <div className={`news-card-image image-tone-${index % 3}`}>
                  {post.coverUrl ? <Image src={post.coverUrl} alt="" fill sizes="(max-width: 760px) 100vw, 33vw" /> : <span className="news-card-mark">Б</span>}
                  <span className="news-category">{post.category}</span>
                </div>
                <div className="news-card-meta"><time>{post.publishedAt?.toLocaleDateString("uk-UA") || ""}</time><span>ЧИТАТИ ↗</span></div>
                <h2>{post.title}</h2><p>{post.excerpt}</p>
              </Link>
            ))}
          </div>
        ) : <div className="empty-state public-empty"><h2>Матеріалів не знайдено</h2><p>{query || category ? "Спробуйте змінити пошуковий запит або категорію." : "Новини з’являться тут після публікації адміністрацією."}</p></div>}
      </section>
    </main>
  );
}
